mod default_apps;
mod editor;
mod media;
mod protocol;
mod single_instance;
mod thumbs;

use editor::{
    export_edited_image, export_edited_video, generate_video_strip, rename_media_file,
    ExportCancelState, ImageEditRequest, VideoEditRequest, VideoStripPayload,
};

use media::{
    classify_extension, mime_for_path, scan_folder, strip_verbatim_prefix, AllowedRoots,
    FolderPayload, MediaDetails, MediaKind,
};
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::UNIX_EPOCH;
use tauri::State;
use tokio::sync::Semaphore;

struct AppState {
    allowed_roots: AllowedRoots,
    thumb_sem: Arc<Semaphore>,
    initial_target: Mutex<Option<String>>,
    export_cancel: ExportCancelState,
}

#[tauri::command]
fn get_protocol_origin() -> String {
    if cfg!(windows) {
        "http://mercek.localhost".to_string()
    } else {
        "mercek://localhost".to_string()
    }
}

#[tauri::command]
fn get_initial_target(state: State<'_, AppState>) -> Option<String> {
    state
        .initial_target
        .lock()
        .ok()
        .and_then(|mut guard| guard.take())
}

fn normalize_cli_target(raw: &str) -> String {
    if raw.starts_with("file://") {
        if let Ok(parsed) = url::Url::parse(raw) {
            if let Ok(pb) = parsed.to_file_path() {
                return pb.to_string_lossy().into_owned();
            }
        }
    }
    raw.to_string()
}

#[tauri::command]
fn open_path(
    path: String,
    sort: Option<String>,
    state: State<'_, AppState>,
) -> Result<FolderPayload, String> {
    let sort_mode = sort.as_deref().unwrap_or("name");
    let normalized = normalize_cli_target(&path);
    scan_folder(Path::new(&normalized), sort_mode, &state.allowed_roots)
}

#[tauri::command]
async fn get_media_details(
    path: String,
    state: State<'_, AppState>,
) -> Result<MediaDetails, String> {
    let file_path = PathBuf::from(&path);
    if !state.allowed_roots.is_path_allowed(&file_path) {
        return Err("Bu dosyaya erişim izni yok".to_string());
    }

    let meta = fs::metadata(&file_path)
        .map_err(|e| format!("Dosya bilgisi okunamadı: {}", e))?;
    let modified_ms = meta
        .modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);

    let (kind, ext) = classify_extension(&file_path)
        .ok_or_else(|| "Desteklenmeyen dosya türü".to_string())?;
    let mime = mime_for_path(&file_path).to_string();
    let clean = strip_verbatim_prefix(&file_path);
    let name = clean
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_default();

    let (mut width, mut height, mut duration_secs, mut codec, mut fps) =
        (None, None, None, None, None);

    if kind == MediaKind::Image && ext != "svg" {
        if let Ok(dim) = imagesize::size(&file_path) {
            width = Some(dim.width as u32);
            height = Some(dim.height as u32);
        }
    } else if kind == MediaKind::Video {
        let vm = thumbs::probe_video_meta(&file_path).await;
        width = vm.width;
        height = vm.height;
        duration_secs = vm.duration_secs;
        codec = vm.codec;
        fps = vm.fps;
    }

    Ok(MediaDetails {
        path: clean.to_string_lossy().into_owned(),
        name,
        kind,
        mime,
        size: meta.len(),
        modified_ms,
        width,
        height,
        duration_secs,
        codec,
        fps,
    })
}

#[tauri::command]
async fn probe_video_durations(
    paths: Vec<String>,
    state: State<'_, AppState>,
) -> Result<HashMap<String, f64>, String> {
    let mut handles = Vec::new();
    for p in paths {
        let pb = PathBuf::from(&p);
        if !state.allowed_roots.is_path_allowed(&pb) {
            continue;
        }
        let sem = state.thumb_sem.clone();
        handles.push(tokio::spawn(async move {
            let Ok(_permit) = sem.acquire_owned().await else {
                return (p, None);
            };
            let meta = thumbs::probe_video_meta(&pb).await;
            (p, meta.duration_secs)
        }));
    }

    let mut out = HashMap::new();
    for h in handles {
        if let Ok((p, Some(dur))) = h.await {
            out.insert(p, dur);
        }
    }
    Ok(out)
}

#[tauri::command]
fn move_to_trash(path: String, state: State<'_, AppState>) -> Result<(), String> {
    let pb = PathBuf::from(&path);
    if !state.allowed_roots.is_path_allowed(&pb) {
        return Err("Bu dosyayı silme izni yok".to_string());
    }
    trash::delete(&pb).map_err(|e| format!("Geri Dönüşüm Kutusu'na taşınamadı: {}", e))
}

#[tauri::command]
fn reveal_in_explorer(path: String, state: State<'_, AppState>) -> Result<(), String> {
    let pb = PathBuf::from(&path);
    if !state.allowed_roots.is_path_allowed(&pb) {
        return Err("Bu konuma erişim izni yok".to_string());
    }
    let clean = strip_verbatim_prefix(&pb);

    #[cfg(windows)]
    {
        std::process::Command::new("explorer.exe")
            .arg(format!("/select,{}", clean.display()))
            .spawn()
            .map_err(|e| format!("Gezgin açılamadı: {}", e))?;
    }
    #[cfg(target_os = "linux")]
    {
        let uri_ok = url::Url::from_file_path(&clean).ok().is_some_and(|u| {
            std::process::Command::new("dbus-send")
                .args([
                    "--session",
                    "--dest=org.freedesktop.FileManager1",
                    "--type=method_call",
                    "/org/freedesktop/FileManager1",
                    "org.freedesktop.FileManager1.ShowItems",
                    &format!("array:string:{}", u),
                    "string:",
                ])
                .stdin(std::process::Stdio::null())
                .stdout(std::process::Stdio::null())
                .stderr(std::process::Stdio::null())
                .status()
                .is_ok_and(|s| s.success())
        });
        if !uri_ok {
            let parent = clean.parent().unwrap_or(&clean);
            std::process::Command::new("xdg-open")
                .arg(parent)
                .stdin(std::process::Stdio::null())
                .stdout(std::process::Stdio::null())
                .stderr(std::process::Stdio::null())
                .spawn()
                .map_err(|e| format!("Dosya yöneticisi açılamadı: {}", e))?;
        }
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .args(["-R"])
            .arg(&clean)
            .spawn()
            .map_err(|e| format!("Finder açılamadı: {}", e))?;
    }
    #[cfg(not(any(windows, target_os = "linux", target_os = "macos")))]
    {
        let _ = clean;
    }
    Ok(())
}

#[tauri::command]
fn open_external(
    app: tauri::AppHandle,
    path: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    use tauri_plugin_opener::OpenerExt;

    let pb = PathBuf::from(&path);
    if !state.allowed_roots.is_path_allowed(&pb) {
        return Err("Bu dosyayı açma izni yok".to_string());
    }
    let clean = strip_verbatim_prefix(&pb);
    app.opener()
        .open_path(clean.to_string_lossy().as_ref(), None::<&str>)
        .map_err(|e| format!("Harici oynatıcı açılamadı: {}", e))
}

fn sanitize_suffix(raw: &str) -> String {
    let cleaned: String = raw
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '-')
        .take(32)
        .collect();
    if cleaned.is_empty() {
        "kare".to_string()
    } else {
        cleaned
    }
}

#[cfg(target_os = "linux")]
async fn pipe_clipboard_tool(program: &str, args: &[&str], png_bytes: &[u8]) -> bool {
    use tokio::io::AsyncWriteExt;

    let mut cmd = tokio::process::Command::new(program);
    cmd.args(args)
        .stdin(std::process::Stdio::piped())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null());

    let Ok(mut child) = cmd.spawn() else {
        return false;
    };
    if let Some(mut stdin) = child.stdin.take() {
        if stdin.write_all(png_bytes).await.is_err() {
            let _ = child.kill().await;
            return false;
        }
        let _ = stdin.shutdown().await;
    }
    matches!(child.wait().await, Ok(status) if status.success())
}

#[tauri::command]
async fn copy_png_to_clipboard(png_bytes: Vec<u8>) -> Result<(), String> {
    if png_bytes.is_empty() {
        return Err("Boş görüntü kopyalanamaz".to_string());
    }

    #[cfg(windows)]
    {
        let tmp = std::env::temp_dir().join(format!("mercek_clip_{}.png", std::process::id()));
        tokio::fs::write(&tmp, &png_bytes)
            .await
            .map_err(|e| format!("Geçici pano dosyası yazılamadı: {}", e))?;

        const CREATE_NO_WINDOW: u32 = 0x08000000;
        let mut cmd = tokio::process::Command::new("powershell.exe");
        cmd.args([
            "-NoProfile",
            "-STA",
            "-Command",
            "Add-Type -AssemblyName System.Windows.Forms,System.Drawing; $img = [Drawing.Image]::FromFile($env:MERCEK_CLIP); try { [Windows.Forms.Clipboard]::SetImage($img) } finally { $img.Dispose() }",
        ])
        .env("MERCEK_CLIP", &tmp)
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::piped())
        .creation_flags(CREATE_NO_WINDOW);

        let res = match cmd.output().await {
            Ok(out) if out.status.success() => Ok(()),
            Ok(out) => Err(format!(
                "Panoya kopyalama başarısız: {}",
                String::from_utf8_lossy(&out.stderr).trim()
            )),
            Err(e) => Err(format!("PowerShell pano hatası: {}", e)),
        };
        let _ = tokio::fs::remove_file(&tmp).await;
        res
    }

    #[cfg(target_os = "linux")]
    {
        let is_wayland = std::env::var_os("WAYLAND_DISPLAY").is_some_and(|v| !v.is_empty());
        if is_wayland && pipe_clipboard_tool("wl-copy", &["--type", "image/png"], &png_bytes).await
        {
            return Ok(());
        }
        if pipe_clipboard_tool("xclip", &["-selection", "clipboard", "-t", "image/png"], &png_bytes)
            .await
        {
            return Ok(());
        }
        Err("Linux panoya kopyalama için wl-copy (Wayland) veya xclip (X11) gerekli".to_string())
    }

    #[cfg(not(any(windows, target_os = "linux")))]
    {
        let _ = png_bytes;
        Err("Bu platformda pano yedeği desteklenmiyor".to_string())
    }
}

#[tauri::command]
async fn save_frame_png(
    source_path: String,
    suffix: String,
    png_bytes: Vec<u8>,
    state: State<'_, AppState>,
) -> Result<String, String> {
    if png_bytes.is_empty() {
        return Err("Boş kare kaydedilemez".to_string());
    }
    let pb = PathBuf::from(&source_path);
    if !state.allowed_roots.is_path_allowed(&pb) {
        return Err("Bu klasöre yazma izni yok".to_string());
    }
    let clean = strip_verbatim_prefix(&pb);
    let parent = clean
        .parent()
        .ok_or_else(|| "Hedef klasör bulunamadı".to_string())?;
    let stem = clean
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or("mercek");
    let safe_suffix = sanitize_suffix(&suffix);

    let mut candidate = parent.join(format!("{}_{}.png", stem, safe_suffix));
    let mut counter = 1u32;
    while candidate.exists() && counter < 1000 {
        candidate = parent.join(format!("{}_{}_{}.png", stem, safe_suffix, counter));
        counter += 1;
    }

    tokio::fs::write(&candidate, &png_bytes)
        .await
        .map_err(|e| format!("Kare kaydedilemedi: {}", e))?;

    Ok(candidate
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| "kare.png".to_string()))
}

#[tauri::command]
async fn export_image(req: ImageEditRequest, state: State<'_, AppState>) -> Result<String, String> {
    let roots = state.allowed_roots.clone();
    tokio::task::spawn_blocking(move || export_edited_image(req, &roots))
        .await
        .map_err(|e| format!("Görsel işleme hatası: {}", e))?
}

#[tauri::command]
async fn export_video(
    app: tauri::AppHandle,
    req: VideoEditRequest,
    state: State<'_, AppState>,
) -> Result<String, String> {
    export_edited_video(req, &state.allowed_roots, Some((&app, &state.export_cancel))).await
}

#[tauri::command]
fn cancel_export(state: State<'_, AppState>) {
    state.export_cancel.cancel();
}

#[tauri::command]
async fn get_video_strip(
    path: String,
    cols: Option<u32>,
    state: State<'_, AppState>,
) -> Result<VideoStripPayload, String> {
    generate_video_strip(Path::new(&path), cols.unwrap_or(10), &state.allowed_roots).await
}

#[tauri::command]
fn rename_file(
    path: String,
    new_name: String,
    state: State<'_, AppState>,
) -> Result<String, String> {
    rename_media_file(Path::new(&path), &new_name, &state.allowed_roots)
}

#[tauri::command]
fn get_default_app_status() -> default_apps::DefaultAppStatus {
    default_apps::get_status()
}

#[tauri::command]
fn register_default_app() -> Result<String, String> {
    default_apps::register_and_open_settings()
}

#[tauri::command]
fn unregister_default_app() -> Result<(), String> {
    default_apps::unregister()
}

#[tauri::command]
fn check_ffmpeg_available() -> bool {
    let mut cmd = std::process::Command::new("ffmpeg");
    cmd.arg("-version")
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        cmd.creation_flags(0x08000000);
    }
    cmd.status().is_ok_and(|s| s.success())
}

#[cfg(test)]
mod lib_tests {
    use super::{normalize_cli_target, sanitize_suffix};

    #[test]
    fn sanitize_suffix_strips_unsafe_chars() {
        assert_eq!(sanitize_suffix("00m14s"), "00m14s");
        assert_eq!(sanitize_suffix("../evil?name"), "evilname");
        assert_eq!(sanitize_suffix("///"), "kare");
    }

    #[test]
    fn normalize_cli_target_handles_plain_and_file_uris() {
        assert_eq!(normalize_cli_target("/tmp/photo.png"), "/tmp/photo.png");
        #[cfg(windows)]
        let parsed = normalize_cli_target("file:///C:/tmp/my%20photos/pic.png");
        #[cfg(not(windows))]
        let parsed = normalize_cli_target("file:///tmp/my%20photos/pic.png");
        assert!(parsed.ends_with("pic.png") && parsed.contains("my photos"));
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let initial_arg = std::env::args()
        .skip(1)
        .find(|a| !a.starts_with('-'))
        .map(|a| normalize_cli_target(&a));
    if single_instance::try_forward_to_existing(initial_arg.as_deref()) {
        return;
    }

    let allowed_roots = AllowedRoots::new();
    let thumb_sem = Arc::new(Semaphore::new(4));

    let protocol_roots = allowed_roots.clone();
    let protocol_sem = thumb_sem.clone();

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            single_instance::start_ipc_server(app.handle().clone());
            Ok(())
        })
        .manage(AppState {
            allowed_roots,
            thumb_sem,
            initial_target: Mutex::new(initial_arg),
            export_cancel: ExportCancelState::default(),
        })
        .register_asynchronous_uri_scheme_protocol("mercek", move |_ctx, request, responder| {
            let roots = protocol_roots.clone();
            let sem = protocol_sem.clone();
            tauri::async_runtime::spawn(async move {
                let response = protocol::handle_protocol_request(request, roots, sem).await;
                responder.respond(response);
            });
        })
        .invoke_handler(tauri::generate_handler![
            get_protocol_origin,
            get_initial_target,
            open_path,
            get_media_details,
            probe_video_durations,
            move_to_trash,
            reveal_in_explorer,
            open_external,
            copy_png_to_clipboard,
            save_frame_png,
            export_image,
            export_video,
            cancel_export,
            get_video_strip,
            rename_file,
            get_default_app_status,
            register_default_app,
            unregister_default_app,
            check_ffmpeg_available
        ])
        .run(tauri::generate_context!())
        .expect("Mercek başlatılırken hata oluştu");
}
