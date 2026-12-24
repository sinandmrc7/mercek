mod default_apps;
mod editor;
mod exif;
mod media;
mod protocol;
mod similar;
mod single_instance;
mod thumbs;
mod tools;
mod updater;

use editor::{
    export_edited_image, export_edited_video, generate_video_strip, rename_media_file,
    ExportCancelState, ImageEditRequest, VideoEditRequest, VideoStripPayload,
};

use media::{
    classify_extension, compute_folder_snapshot, mime_for_path, scan_folder, strip_verbatim_prefix,
    AllowedRoots, FolderPayload, MediaDetails, MediaKind,
};
use serde::Serialize;
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Arc, Mutex};
use std::time::{Duration, UNIX_EPOCH};
use tauri::{Emitter, State};
use tokio::sync::Semaphore;

struct AppState {
    allowed_roots: AllowedRoots,
    thumb_sem: Arc<Semaphore>,
    initial_target: Mutex<Option<String>>,
    export_cancel: ExportCancelState,
    watched_folder: Arc<Mutex<Option<PathBuf>>>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct FolderChangedEvent {
    folder: String,
    added_names: Vec<String>,
    removed_names: Vec<String>,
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

    let (mut width, mut height, mut duration_secs, mut codec, mut fps, mut exif_data) =
        (None, None, None, None, None, None);

    if kind == MediaKind::Image && ext != "svg" {
        if let Ok(dim) = imagesize::size(&file_path) {
            width = Some(dim.width as u32);
            height = Some(dim.height as u32);
        }
        exif_data = exif::read_exif(&file_path);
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
        exif: exif_data,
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
fn trash_files(paths: Vec<String>, state: State<'_, AppState>) -> Result<Vec<String>, String> {
    if paths.is_empty() {
        return Ok(Vec::new());
    }
    let mut valid_paths = Vec::with_capacity(paths.len());
    let mut clean_paths = Vec::with_capacity(paths.len());
    for raw in &paths {
        let pb = PathBuf::from(raw);
        if !state.allowed_roots.is_path_allowed(&pb) {
            return Err("Bu dosyayı silme izni yok".to_string());
        }
        clean_paths.push(strip_verbatim_prefix(&pb).to_string_lossy().into_owned());
        valid_paths.push(pb);
    }
    trash::delete_all(&valid_paths)
        .map_err(|e| format!("Geri Dönüşüm Kutusu'na taşınamadı: {}", e))?;
    Ok(clean_paths)
}

fn same_dir_ci(a: &Path, b: &Path) -> bool {
    let ca = fs::canonicalize(a)
        .map(|p| strip_verbatim_prefix(&p))
        .unwrap_or_else(|_| strip_verbatim_prefix(a));
    let cb = fs::canonicalize(b)
        .map(|p| strip_verbatim_prefix(&p))
        .unwrap_or_else(|_| strip_verbatim_prefix(b));
    if cfg!(windows) {
        ca.to_string_lossy()
            .eq_ignore_ascii_case(&cb.to_string_lossy())
    } else {
        ca == cb
    }
}

fn unique_dest_path(dest_dir: &Path, src: &Path) -> Result<PathBuf, String> {
    let file_name = src
        .file_name()
        .ok_or_else(|| "Geçersiz dosya adı".to_string())?;
    let initial = dest_dir.join(file_name);
    if !initial.exists() {
        return Ok(initial);
    }
    let stem = src
        .file_stem()
        .map(|s| s.to_string_lossy().into_owned())
        .unwrap_or_else(|| "dosya".to_string());
    let ext = src
        .extension()
        .map(|e| e.to_string_lossy().into_owned())
        .unwrap_or_default();

    for i in 1..=9999u32 {
        let candidate_name = if ext.is_empty() {
            format!("{}_{}", stem, i)
        } else {
            format!("{}_{}.{}", stem, i, ext)
        };
        let candidate = dest_dir.join(candidate_name);
        if !candidate.exists() {
            return Ok(candidate);
        }
    }
    Err("Hedef klasörde uygun dosya adı bulunamadı".to_string())
}

fn transfer_files_inner(
    paths: &[String],
    dest_dir: &Path,
    move_files: bool,
    allowed_roots: &AllowedRoots,
) -> Result<Vec<String>, String> {
    if paths.is_empty() {
        return Ok(Vec::new());
    }
    if !dest_dir.is_dir() {
        return Err("Hedef klasör bulunamadı".to_string());
    }

    let mut sources = Vec::with_capacity(paths.len());
    for raw in paths {
        let pb = PathBuf::from(raw);
        if !allowed_roots.is_path_allowed(&pb) {
            return Err("Kaynak dosyaya erişim izni yok".to_string());
        }
        sources.push(pb);
    }

    let mut created = Vec::new();
    for src in sources {
        let Some(src_parent) = src.parent() else {
            continue;
        };
        if same_dir_ci(src_parent, dest_dir) && move_files {
            continue;
        }
        let target = unique_dest_path(dest_dir, &src)?;
        if move_files {
            if fs::rename(&src, &target).is_err() {
                if let Err(e) = fs::copy(&src, &target) {
                    let _ = fs::remove_file(&target);
                    return Err(format!("Dosya taşınamadı: {}", e));
                }
                fs::remove_file(&src)
                    .map_err(|e| format!("Dosya kopyalandı ama kaynak silinemedi: {}", e))?;
            }
        } else if let Err(e) = fs::copy(&src, &target) {
            let _ = fs::remove_file(&target);
            return Err(format!("Dosya kopyalanamadı: {}", e));
        }
        created.push(strip_verbatim_prefix(&target).to_string_lossy().into_owned());
    }

    let _ = allowed_roots.authorize_dir(dest_dir);
    Ok(created)
}

#[tauri::command]
fn transfer_files(
    paths: Vec<String>,
    dest_dir: String,
    mode: String,
    state: State<'_, AppState>,
) -> Result<Vec<String>, String> {
    let move_files = match mode.as_str() {
        "move" => true,
        "copy" => false,
        _ => return Err("Geçersiz aktarım modu".to_string()),
    };
    transfer_files_inner(&paths, Path::new(&dest_dir), move_files, &state.allowed_roots)
}

#[cfg(any(windows, target_os = "linux"))]
fn normalize_restore_key(path: &Path) -> String {
    let clean = strip_verbatim_prefix(path).to_string_lossy().into_owned();
    if cfg!(windows) {
        clean.to_ascii_lowercase()
    } else {
        clean
    }
}

#[tauri::command]
fn restore_from_trash(paths: Vec<String>, state: State<'_, AppState>) -> Result<Vec<String>, String> {
    if paths.is_empty() {
        return Ok(Vec::new());
    }

    let mut target_keys = Vec::with_capacity(paths.len());
    for raw in &paths {
        let pb = PathBuf::from(raw);
        if classify_extension(&pb).is_none() {
            return Err("Desteklenmeyen dosya türü geri yüklenemez".to_string());
        }
        let parent = pb
            .parent()
            .ok_or_else(|| "Üst klasör bulunamadı".to_string())?;
        if !state.allowed_roots.is_dir_allowed(parent) {
            return Err("Bu klasörde geri yükleme izni yok".to_string());
        }
        #[cfg(any(windows, target_os = "linux"))]
        target_keys.push((raw.clone(), normalize_restore_key(&pb)));
    }

    #[cfg(any(windows, target_os = "linux"))]
    {
        let bin_items = trash::os_limited::list()
            .map_err(|e| format!("Geri Dönüşüm Kutusu okunamadı: {}", e))?;

        let mut best_by_key: HashMap<String, trash::TrashItem> = HashMap::new();
        let wanted: HashSet<String> = target_keys.iter().map(|(_, k)| k.clone()).collect();

        for item in bin_items {
            let orig = item.original_path();
            let key = normalize_restore_key(&orig);
            if wanted.contains(&key) {
                let replace = match best_by_key.get(&key) {
                    Some(prev) => item.time_deleted >= prev.time_deleted,
                    None => true,
                };
                if replace {
                    best_by_key.insert(key, item);
                }
            }
        }

        let mut to_restore = Vec::new();
        let mut restored_paths = Vec::new();
        for (_raw, key) in &target_keys {
            if let Some(item) = best_by_key.remove(key) {
                restored_paths.push(strip_verbatim_prefix(&item.original_path()).to_string_lossy().into_owned());
                to_restore.push(item);
            }
        }

        if to_restore.is_empty() {
            return Err("Geri Dönüşüm Kutusu'nda eşleşen dosya bulunamadı".to_string());
        }

        trash::os_limited::restore_all(to_restore)
            .map_err(|e| format!("Dosya geri yüklenemedi: {}", e))?;

        Ok(restored_paths)
    }

    #[cfg(not(any(windows, target_os = "linux")))]
    {
        let _ = target_keys;
        Err("Bu platformda Geri Dönüşüm Kutusu'ndan geri yükleme desteklenmiyor".to_string())
    }
}

#[tauri::command]
fn set_watched_folder(folder: Option<String>, state: State<'_, AppState>) -> Result<(), String> {
    let next = match folder {
        Some(raw) if !raw.trim().is_empty() => {
            let pb = PathBuf::from(&raw);
            if !state.allowed_roots.is_dir_allowed(&pb) {
                return Err("Bu klasörü izleme izni yok".to_string());
            }
            Some(fs::canonicalize(&pb).map_err(|e| format!("Klasör yolu çözülemedi: {}", e))?)
        }
        _ => None,
    };

    if let Ok(mut guard) = state.watched_folder.lock() {
        *guard = next;
    }
    Ok(())
}

#[tauri::command]
fn filter_existing_dirs(paths: Vec<String>) -> Vec<String> {
    paths
        .into_iter()
        .filter(|p| {
            let trimmed = p.trim();
            !trimmed.is_empty() && Path::new(trimmed).is_dir()
        })
        .take(10)
        .collect()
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
    let mut cmd = std::process::Command::new(crate::tools::ffmpeg());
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

#[tauri::command]
async fn check_for_update(app: tauri::AppHandle) -> Result<updater::UpdateInfo, String> {
    updater::check(&app.package_info().version.to_string()).await
}

/// Güncellemeyi kurar ve uygulamayı aynı dosyayla yeniden başlatır.
#[tauri::command]
async fn install_update(
    app: tauri::AppHandle,
    reopen: Option<String>,
    state: State<'_, AppState>,
) -> Result<(), String> {
    if state.export_cancel.is_running() {
        return Err("exporting".to_string());
    }
    let current = app.package_info().version.to_string();
    let target = updater::install(&app, &current).await?;
    // Kilit kalkınca yeni süreç bu pencereye yönlenmek yerine kendi penceresini açar.
    single_instance::release_lock();
    updater::relaunch(&target, reopen.as_deref())?;
    app.exit(0);
    Ok(())
}

/// Klasördeki benzer fotoğrafları gruplar; her grubun ilk öğesi en büyük olandır.
#[tauri::command]
async fn find_similar_photos(
    app: tauri::AppHandle,
    paths: Vec<String>,
    state: State<'_, AppState>,
) -> Result<Vec<Vec<String>>, String> {
    let photos: Vec<PathBuf> = paths
        .into_iter()
        .map(PathBuf::from)
        .filter(|p| {
            state.allowed_roots.is_path_allowed(p)
                && matches!(classify_extension(p), Some((MediaKind::Image, ext)) if ext != "svg" && ext != "avif")
        })
        .collect();
    let total = photos.len();
    let mut prints = Vec::with_capacity(total);
    for chunk in photos.chunks(8) {
        let tasks: Vec<_> = chunk
            .iter()
            .map(|p| tokio::spawn(similar::fingerprint(p.clone(), state.thumb_sem.clone())))
            .collect();
        for task in tasks {
            if let Ok(Some(print)) = task.await {
                prints.push(print);
            }
        }
        let done = prints.len();
        let _ = app.emit("mercek://similar-progress", similar::SimilarProgress { done, total });
    }
    tokio::task::spawn_blocking(move || similar::group_similar(&prints))
        .await
        .map_err(|e| e.to_string())
}

type FolderSnapshot = (PathBuf, Vec<(String, u64, u64)>);

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let initial_arg = std::env::args()
        .skip(1)
        .find(|a| !a.starts_with('-'))
        .map(|a| normalize_cli_target(&a));
    let after_update = std::env::args().any(|a| a == updater::AFTER_UPDATE_FLAG);
    if !after_update && single_instance::try_forward_to_existing(initial_arg.as_deref()) {
        return;
    }
    updater::cleanup_after_update();

    let allowed_roots = AllowedRoots::new();
    let thumb_sem = Arc::new(Semaphore::new(4));
    let watched_folder: Arc<Mutex<Option<PathBuf>>> = Arc::new(Mutex::new(None));
    let watcher_ref = watched_folder.clone();

    let protocol_roots = allowed_roots.clone();
    let protocol_sem = thumb_sem.clone();

    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .setup(move |app| {
            single_instance::start_ipc_server(app.handle().clone());
            let watch_app = app.handle().clone();
            std::thread::spawn(move || {
                let mut last_snapshot: Option<FolderSnapshot> = None;
                loop {
                    std::thread::sleep(Duration::from_millis(1800));
                    let target = watcher_ref.lock().ok().and_then(|g| g.clone());
                    let Some(dir) = target else {
                        last_snapshot = None;
                        continue;
                    };
                    let Ok(snap) = compute_folder_snapshot(&dir) else {
                        continue;
                    };
                    match &last_snapshot {
                        Some((prev_dir, prev_snap)) if prev_dir == &dir => {
                            if prev_snap != &snap {
                                let prev_names: HashSet<&str> =
                                    prev_snap.iter().map(|(n, _, _)| n.as_str()).collect();
                                let cur_names: HashSet<&str> =
                                    snap.iter().map(|(n, _, _)| n.as_str()).collect();
                                let added_names: Vec<String> = snap
                                    .iter()
                                    .filter(|(n, _, _)| !prev_names.contains(n.as_str()))
                                    .map(|(n, _, _)| n.clone())
                                    .collect();
                                let removed_names: Vec<String> = prev_snap
                                    .iter()
                                    .filter(|(n, _, _)| !cur_names.contains(n.as_str()))
                                    .map(|(n, _, _)| n.clone())
                                    .collect();
                                let payload = FolderChangedEvent {
                                    folder: strip_verbatim_prefix(&dir).to_string_lossy().into_owned(),
                                    added_names,
                                    removed_names,
                                };
                                last_snapshot = Some((dir, snap));
                                let _ = watch_app.emit("mercek://folder-changed", payload);
                            }
                        }
                        _ => {
                            last_snapshot = Some((dir, snap));
                        }
                    }
                }
            });
            Ok(())
        })
        .manage(AppState {
            allowed_roots,
            thumb_sem,
            initial_target: Mutex::new(initial_arg),
            export_cancel: ExportCancelState::default(),
            watched_folder,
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
            trash_files,
            transfer_files,
            restore_from_trash,
            set_watched_folder,
            filter_existing_dirs,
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
            check_ffmpeg_available,
            check_for_update,
            install_update,
            find_similar_photos
        ])
        .run(tauri::generate_context!())
        .expect("Mercek başlatılırken hata oluştu");
}

#[cfg(test)]
mod lib_tests {
    use super::{normalize_cli_target, sanitize_suffix, transfer_files_inner, AllowedRoots};
    use std::fs;
    use std::path::Path;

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

    #[test]
    fn transfer_files_handles_copy_conflict_same_dir_move_and_auth() {
        let base = std::env::temp_dir().join("mercek_test_transfer_files");
        let _ = fs::remove_dir_all(&base);
        let src_dir = base.join("src");
        let dst_dir = base.join("dst");
        let outside_dir = base.join("outside");
        fs::create_dir_all(&src_dir).unwrap();
        fs::create_dir_all(&dst_dir).unwrap();
        fs::create_dir_all(&outside_dir).unwrap();

        let a = src_dir.join("photo.png");
        let b = src_dir.join("clip.jpg");
        let out_file = outside_dir.join("secret.png");
        fs::write(&a, b"AAA").unwrap();
        fs::write(&b, b"BBB").unwrap();
        fs::write(&out_file, b"SEC").unwrap();

        let roots = AllowedRoots::new();
        roots.authorize_dir(&src_dir).unwrap();

        // Unauthorized source must be rejected
        assert!(
            transfer_files_inner(
                &[out_file.to_string_lossy().into_owned()],
                &dst_dir,
                false,
                &roots
            )
            .is_err()
        );

        // Moving into same directory is a safe no-op
        let same_moved = transfer_files_inner(
            &[a.to_string_lossy().into_owned()],
            &src_dir,
            true,
            &roots,
        )
        .unwrap();
        assert!(same_moved.is_empty());
        assert!(a.exists());

        // Copy twice into same folder produces collision suffix without overwriting
        let copied_same = transfer_files_inner(
            &[a.to_string_lossy().into_owned()],
            &src_dir,
            false,
            &roots,
        )
        .unwrap();
        assert_eq!(copied_same.len(), 1);
        assert!(copied_same[0].ends_with("photo_1.png"));
        assert!(Path::new(&copied_same[0]).exists());

        // Copy into dst_dir with existing collision
        fs::write(dst_dir.join("photo.png"), b"OLD").unwrap();
        let copied_dst = transfer_files_inner(
            &[a.to_string_lossy().into_owned()],
            &dst_dir,
            false,
            &roots,
        )
        .unwrap();
        assert_eq!(copied_dst.len(), 1);
        assert!(copied_dst[0].ends_with("photo_1.png"));
        assert_eq!(fs::read(dst_dir.join("photo.png")).unwrap(), b"OLD");

        // Move b to dst_dir
        let moved = transfer_files_inner(
            &[b.to_string_lossy().into_owned()],
            &dst_dir,
            true,
            &roots,
        )
        .unwrap();
        assert_eq!(moved.len(), 1);
        assert!(dst_dir.join("clip.jpg").exists());
        assert!(!b.exists());

        let _ = fs::remove_dir_all(&base);
    }
}
