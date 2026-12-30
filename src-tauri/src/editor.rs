use crate::media::{strip_verbatim_prefix, AllowedRoots};
use crate::thumbs::probe_video_meta;
use image::codecs::jpeg::JpegEncoder;
use image::{DynamicImage, ImageFormat};
use serde::{Deserialize, Serialize};
use std::fs;
use std::io::Cursor;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter};
use tokio::io::{AsyncBufReadExt, BufReader};

#[derive(Debug, Clone, Default)]
pub struct ExportCancelState {
    active_pid: Arc<Mutex<Option<u32>>>,
    cancelled: Arc<AtomicBool>,
}

impl ExportCancelState {
    pub fn reset(&self) {
        self.cancelled.store(false, Ordering::SeqCst);
        if let Ok(mut g) = self.active_pid.lock() {
            *g = None;
        }
    }

    pub fn set_pid(&self, pid: Option<u32>) {
        if let Ok(mut g) = self.active_pid.lock() {
            *g = pid;
        }
    }

    pub fn is_running(&self) -> bool {
        self.active_pid.lock().is_ok_and(|g| g.is_some())
    }

    pub fn is_cancelled(&self) -> bool {
        self.cancelled.load(Ordering::SeqCst)
    }

    pub fn cancel(&self) {
        self.cancelled.store(true, Ordering::SeqCst);
        let pid = self.active_pid.lock().ok().and_then(|mut g| g.take());
        if let Some(p) = pid {
            #[cfg(windows)]
            {
                use std::os::windows::process::CommandExt;
                let _ = std::process::Command::new("taskkill")
                    .args(["/PID", &p.to_string(), "/F"])
                    .stdin(std::process::Stdio::null())
                    .stdout(std::process::Stdio::null())
                    .stderr(std::process::Stdio::null())
                    .creation_flags(CREATE_NO_WINDOW)
                    .spawn();
            }
            #[cfg(not(windows))]
            {
                let _ = std::process::Command::new("kill")
                    .args(["-TERM", &p.to_string()])
                    .stdin(std::process::Stdio::null())
                    .stdout(std::process::Stdio::null())
                    .stderr(std::process::Stdio::null())
                    .spawn();
            }
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportProgress {
    pub percent: f64,
    pub current_secs: f64,
    pub total_secs: f64,
    pub label: String,
}

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x08000000;

#[derive(Debug, Clone, Copy, Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct CropRect {
    pub x: u32,
    pub y: u32,
    pub width: u32,
    pub height: u32,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImageEditRequest {
    pub source_path: String,
    pub output_path: String,
    pub rotate_deg: i32,
    pub flip_h: bool,
    pub flip_v: bool,
    pub crop: Option<CropRect>,
    /// Hedefte aynı adda dosya varsa üzerine yazmak yerine numaralı ad kullan.
    #[serde(default)]
    pub keep_existing: bool,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VideoEditRequest {
    pub source_path: String,
    pub output_path: String,
    pub start_secs: Option<f64>,
    pub end_secs: Option<f64>,
    pub crop: Option<CropRect>,
    pub lossless: bool,
    #[serde(default)]
    pub mute_audio: bool,
    #[serde(default)]
    pub keep_existing: bool,
    /// Çıktının sığması gereken boyut (MB); verilirse iki geçişli kodlanır.
    #[serde(default)]
    pub target_mb: Option<u32>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct VideoStripPayload {
    pub sheet_data_url: String,
    pub cols: u32,
    pub duration_secs: f64,
}

fn image_format_from_ext(ext: &str) -> Option<ImageFormat> {
    match ext {
        "jpg" | "jpeg" | "jfif" => Some(ImageFormat::Jpeg),
        "png" => Some(ImageFormat::Png),
        "webp" => Some(ImageFormat::WebP),
        "bmp" => Some(ImageFormat::Bmp),
        "tif" | "tiff" => Some(ImageFormat::Tiff),
        "gif" => Some(ImageFormat::Gif),
        "ico" => Some(ImageFormat::Ico),
        _ => None,
    }
}

fn same_path_ci(a: &Path, b: &Path) -> bool {
    let sa = strip_verbatim_prefix(a).to_string_lossy().to_ascii_lowercase();
    let sb = strip_verbatim_prefix(b).to_string_lossy().to_ascii_lowercase();
    sa == sb
}

fn apply_image_transforms(
    mut img: DynamicImage,
    rotate_deg: i32,
    flip_h: bool,
    flip_v: bool,
    crop: Option<CropRect>,
) -> DynamicImage {
    let norm_rot = rotate_deg.rem_euclid(360);
    img = match norm_rot {
        90 => img.rotate90(),
        180 => img.rotate180(),
        270 => img.rotate270(),
        _ => img,
    };

    if flip_h {
        img = img.fliph();
    }
    if flip_v {
        img = img.flipv();
    }

    if let Some(c) = crop {
        let iw = img.width();
        let ih = img.height();
        if iw > 0 && ih > 0 {
            let x = c.x.min(iw.saturating_sub(1));
            let y = c.y.min(ih.saturating_sub(1));
            let w = c.width.max(1).min(iw - x);
            let h = c.height.max(1).min(ih - y);
            img = img.crop_imm(x, y, w, h);
        }
    }

    img
}

fn resolve_output_path(raw: &str, keep_existing: bool) -> PathBuf {
    let wanted = PathBuf::from(raw);
    if !keep_existing || !wanted.exists() {
        return wanted;
    }
    let stem = wanted.file_stem().unwrap_or_default().to_string_lossy().into_owned();
    let ext = wanted.extension().unwrap_or_default().to_string_lossy().into_owned();
    (2..10_000)
        .map(|n| wanted.with_file_name(format!("{}_{}.{}", stem, n, ext)))
        .find(|p| !p.exists())
        .unwrap_or(wanted)
}

fn atomic_replace_file(tmp: &Path, dest: &Path) -> Result<(), String> {
    if dest.exists() {
        fs::remove_file(dest).map_err(|e| format!("Hedef dosya güncellenemedi: {}", e))?;
    }
    fs::rename(tmp, dest).map_err(|e| format!("Dosya hedefe taşınamadı: {}", e))
}

pub fn export_edited_image(
    req: ImageEditRequest,
    allowed_roots: &AllowedRoots,
) -> Result<String, String> {
    let src = PathBuf::from(&req.source_path);
    if !allowed_roots.is_path_allowed(&src) {
        return Err("Kaynak dosyaya erişim izni yok".to_string());
    }
    let dst = resolve_output_path(&req.output_path, req.keep_existing);
    let dst_parent = dst
        .parent()
        .ok_or_else(|| "Geçersiz kayıt konumu".to_string())?;
    if !dst_parent.exists() {
        fs::create_dir_all(dst_parent)
            .map_err(|e| format!("Hedef klasör oluşturulamadı: {}", e))?;
    }

    let src_ext = src
        .extension()
        .and_then(|e| e.to_str())
        .map(|s| s.to_ascii_lowercase())
        .unwrap_or_default();
    let dst_ext = dst
        .extension()
        .and_then(|e| e.to_str())
        .map(|s| s.to_ascii_lowercase())
        .unwrap_or_default();

    let norm_rot = ((req.rotate_deg % 360) + 360) % 360;
    let is_identity = norm_rot == 0 && !req.flip_h && !req.flip_v && req.crop.is_none();

    if is_identity && src_ext == dst_ext {
        if !same_path_ci(&src, &dst) {
            fs::copy(&src, &dst).map_err(|e| format!("Dosya kopyalanamadı: {}", e))?;
        }
        let _ = allowed_roots.authorize_dir(dst_parent);
        return Ok(strip_verbatim_prefix(&dst).to_string_lossy().into_owned());
    }

    let fmt = image_format_from_ext(&dst_ext)
        .ok_or_else(|| format!("Desteklenmeyen çıktı biçimi: .{}", dst_ext))?;

    let loaded = image::open(&src).map_err(|e| format!("Görsel açılamadı: {}", e))?;
    let edited = apply_image_transforms(loaded, norm_rot, req.flip_h, req.flip_v, req.crop);

    let tmp = dst_parent.join(format!(
        ".mercek_img_tmp_{}.{}",
        std::process::id(),
        dst_ext
    ));

    let write_res = match fmt {
        ImageFormat::Jpeg => {
            let rgb = edited.to_rgb8();
            let mut out = Vec::new();
            let mut cursor = Cursor::new(&mut out);
            let mut enc = JpegEncoder::new_with_quality(&mut cursor, 92);
            enc.encode(
                rgb.as_raw(),
                rgb.width(),
                rgb.height(),
                image::ExtendedColorType::Rgb8,
            )
            .map_err(|e| format!("JPEG kodlama hatası: {}", e))
            .and_then(|_| fs::write(&tmp, &out).map_err(|e| format!("Yazma hatası: {}", e)))
        }
        _ => edited
            .save_with_format(&tmp, fmt)
            .map_err(|e| format!("Görsel kaydetme hatası: {}", e)),
    };

    if let Err(err) = write_res {
        let _ = fs::remove_file(&tmp);
        return Err(err);
    }

    if let Err(err) = atomic_replace_file(&tmp, &dst) {
        let _ = fs::remove_file(&tmp);
        return Err(err);
    }

    let _ = allowed_roots.authorize_dir(dst_parent);
    Ok(strip_verbatim_prefix(&dst).to_string_lossy().into_owned())
}

fn even_crop_filter(crop: CropRect) -> String {
    let x = (crop.x / 2) * 2;
    let y = (crop.y / 2) * 2;
    let w = ((crop.width / 2) * 2).max(2);
    let h = ((crop.height / 2) * 2).max(2);
    format!("crop={}:{}:{}:{}", w, h, x, y)
}

/// FFmpeg hiç yoksa arayüzün kendi dilinde anlatabilmesi için sabit bir kod döner.
fn spawn_error(e: std::io::Error) -> String {
    if e.kind() == std::io::ErrorKind::NotFound {
        "ffmpeg-missing".to_string()
    } else {
        format!("FFmpeg çalıştırılamadı: {}", e)
    }
}

async fn run_ffmpeg_cmd(args: &[String]) -> Result<(), String> {
    let mut cmd = tokio::process::Command::new(crate::tools::ffmpeg());
    cmd.args(args)
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::piped());

    #[cfg(windows)]
    {
        cmd.creation_flags(CREATE_NO_WINDOW);
    }

    let out = cmd
        .output()
        .await
        .map_err(spawn_error)?;

    if out.status.success() {
        Ok(())
    } else {
        let err_tail = String::from_utf8_lossy(&out.stderr)
            .lines()
            .rev()
            .take(4)
            .collect::<Vec<_>>()
            .into_iter()
            .rev()
            .collect::<Vec<_>>()
            .join(" | ");
        Err(format!("FFmpeg hatası: {}", err_tail))
    }
}

async fn run_ffmpeg_with_progress(
    args: &[String],
    progress_ctx: Option<(&AppHandle, f64, &str, &ExportCancelState)>,
) -> Result<(), String> {
    let Some((app, total_secs, label, cancel_state)) = progress_ctx else {
        return run_ffmpeg_cmd(args).await;
    };

    if cancel_state.is_cancelled() {
        return Err("İşlem iptal edildi".to_string());
    }

    let mut full_args = Vec::with_capacity(args.len() + 3);
    if let Some((first, rest)) = args.split_first() {
        full_args.push(first.clone());
        full_args.push("-progress".to_string());
        full_args.push("pipe:1".to_string());
        full_args.push("-nostats".to_string());
        full_args.extend(rest.iter().cloned());
    }

    let mut cmd = tokio::process::Command::new(crate::tools::ffmpeg());
    cmd.args(&full_args)
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::piped())
        .stderr(std::process::Stdio::piped());

    #[cfg(windows)]
    {
        cmd.creation_flags(CREATE_NO_WINDOW);
    }

    let mut child = cmd
        .spawn()
        .map_err(spawn_error)?;

    cancel_state.set_pid(child.id());

    let _ = app.emit(
        "mercek://export-progress",
        ExportProgress {
            percent: 0.0,
            current_secs: 0.0,
            total_secs,
            label: label.to_string(),
        },
    );

    let stderr_handle = child.stderr.take().map(|err_stream| {
        tokio::spawn(async move {
            let mut lines_out: Vec<String> = Vec::new();
            let mut reader = BufReader::new(err_stream).lines();
            while let Ok(Some(line)) = reader.next_line().await {
                lines_out.push(line);
                if lines_out.len() > 6 {
                    lines_out.remove(0);
                }
            }
            lines_out.join(" | ")
        })
    });

    if let Some(out_stream) = child.stdout.take() {
        let mut reader = BufReader::new(out_stream).lines();
        let mut last_emit = Instant::now() - Duration::from_millis(200);
        let safe_total = total_secs.max(0.1);

        while let Ok(Some(line)) = reader.next_line().await {
            if let Some(raw_us) = line
                .strip_prefix("out_time_us=")
                .or_else(|| line.strip_prefix("out_time_ms="))
            {
                if let Ok(us) = raw_us.trim().parse::<i64>() {
                    if us >= 0 && last_emit.elapsed() >= Duration::from_millis(90) {
                        last_emit = Instant::now();
                        let current_secs = (us as f64) / 1_000_000.0;
                        let percent = (current_secs / safe_total).clamp(0.0, 0.995) * 100.0;
                        let _ = app.emit(
                            "mercek://export-progress",
                            ExportProgress {
                                percent,
                                current_secs,
                                total_secs: safe_total,
                                label: label.to_string(),
                            },
                        );
                    }
                }
            }
        }
    }

    let status = child
        .wait()
        .await
        .map_err(|e| format!("FFmpeg beklenirken hata: {}", e))?;
    cancel_state.set_pid(None);

    let err_tail = match stderr_handle {
        Some(h) => h.await.unwrap_or_default(),
        None => String::new(),
    };

    if cancel_state.is_cancelled() {
        return Err("İşlem iptal edildi".to_string());
    }

    if status.success() {
        let _ = app.emit(
            "mercek://export-progress",
            ExportProgress {
                percent: 100.0,
                current_secs: total_secs,
                total_secs,
                label: label.to_string(),
            },
        );
        Ok(())
    } else {
        Err(format!("FFmpeg hatası: {}", err_tail))
    }
}

struct FitJob<'a> {
    src: &'a Path,
    tmp: &'a Path,
    start: Option<f64>,
    duration: Option<f64>,
    total_secs: f64,
    crop: Option<CropRect>,
    mute_audio: bool,
    target_bytes: u64,
}

#[derive(Debug, PartialEq)]
struct FitPlan {
    video_kbps: u32,
    audio_kbps: u32,
    /// Kısa kenarın üst sınırı; `None` ise çözünürlük korunur.
    max_short_side: Option<u32>,
}

/// Hedef boyut ve süreden bit hızlarını seçer. Kaynağın kendi hızından fazlası istenmez.
fn plan_fit(target_bytes: u64, secs: f64, mute: bool, source_kbps: Option<f64>) -> Option<FitPlan> {
    // %4 pay: kapsayıcı yükü ve kodlayıcının küçük sapması.
    let total_kbps = target_bytes as f64 * 8.0 / 1000.0 / secs.max(0.1) * 0.96;
    let audio_kbps = match (mute, total_kbps) {
        (true, _) => 0,
        (_, t) if t >= 1200.0 => 128,
        (_, t) if t >= 500.0 => 96,
        _ => 48,
    };
    let mut video = total_kbps - f64::from(audio_kbps);
    if video < 90.0 {
        return None;
    }
    if let Some(src) = source_kbps.filter(|s| *s > 0.0) {
        video = video.min((src * 1.15).max(90.0));
    }
    let max_short_side = match video {
        v if v >= 3500.0 => None,
        v if v >= 1800.0 => Some(1080),
        v if v >= 800.0 => Some(720),
        v if v >= 350.0 => Some(480),
        _ => Some(360),
    };
    Some(FitPlan {
        video_kbps: video as u32,
        audio_kbps,
        max_short_side,
    })
}

async fn encode_to_size(
    job: &FitJob<'_>,
    progress_ctx: Option<(&AppHandle, &ExportCancelState)>,
) -> Result<(), String> {
    let is_h264_container = job
        .tmp
        .extension()
        .and_then(|e| e.to_str())
        .is_some_and(|e| matches!(e, "mp4" | "mov" | "m4v" | "mkv"));
    if !is_h264_container {
        return Err("Hedef boyut yalnız MP4, MOV, M4V ve MKV çıktısında kullanılabilir".to_string());
    }

    let full_secs = probe_video_meta(job.src).await.duration_secs;
    let source_kbps = match (fs::metadata(job.src), full_secs) {
        (Ok(m), Some(d)) if d > 0.1 => Some(m.len() as f64 * 8.0 / 1000.0 / d),
        _ => None,
    };
    let mut budget = job.target_bytes;
    let log = std::env::temp_dir().join(format!("mercek_2pass_{}", std::process::id()));
    let log_str = log.to_string_lossy().into_owned();

    let mut result = Err("Video hedef boyuta sığdırılamadı".to_string());
    // Kısa ve hareketli videolar ilk denemede hedefi aşabilir; aşım oranında kısıp yineler.
    for _ in 0..3 {
        let Some(plan) = plan_fit(budget, job.total_secs, job.mute_audio, source_kbps) else {
            result = Err("Video bu boyut için çok uzun; daha kısa kesin ya da boyutu büyütün".to_string());
            break;
        };
        if let Err(e) = run_two_pass(job, &plan, &log_str, progress_ctx).await {
            result = Err(e);
            break;
        }
        let size = fs::metadata(job.tmp).map(|m| m.len()).unwrap_or(u64::MAX);
        if size <= job.target_bytes {
            result = Ok(());
            break;
        }
        budget = (budget as f64 * job.target_bytes as f64 / size as f64 * 0.95) as u64;
    }

    for suffix in ["-0.log", "-0.log.mbtree", "-0.log.temp", "-0.log.mbtree.temp"] {
        let _ = fs::remove_file(format!("{}{}", log_str, suffix));
    }
    result
}

async fn run_two_pass(
    job: &FitJob<'_>,
    plan: &FitPlan,
    log: &str,
    progress_ctx: Option<(&AppHandle, &ExportCancelState)>,
) -> Result<(), String> {
    let mut filters = Vec::new();
    if let Some(c) = job.crop {
        filters.push(even_crop_filter(c));
    }
    filters.push(match plan.max_short_side {
        Some(side) => format!(
            "scale=w='if(gt(iw,ih),-2,min({side},iw))':h='if(gt(iw,ih),min({side},ih),-2)':flags=lanczos,scale='trunc(iw/2)*2':'trunc(ih/2)*2'"
        ),
        None => "scale='trunc(iw/2)*2':'trunc(ih/2)*2'".to_string(),
    });

    let mut base = vec!["-y".to_string()];
    if let Some(s) = job.start {
        base.extend(["-ss".to_string(), format!("{:.3}", s)]);
    }
    if let Some(d) = job.duration {
        base.extend(["-t".to_string(), format!("{:.3}", d)]);
    }
    base.extend(["-i".to_string(), strip_verbatim_prefix(job.src).to_string_lossy().into_owned()]);
    base.extend(["-vf".to_string(), filters.join(",")]);
    base.extend(
        [
            "-c:v", "libx264", "-preset", "medium", "-pix_fmt", "yuv420p", "-b:v",
        ]
        .map(String::from),
    );
    base.push(format!("{}k", plan.video_kbps));
    base.extend(["-passlogfile".to_string(), log.to_string()]);

    for pass in 1..=2 {
        let mut args = base.clone();
        args.extend(["-pass".to_string(), pass.to_string()]);
        if pass == 1 {
            args.extend(["-an", "-f", "null"].map(String::from));
            args.push(if cfg!(windows) { "NUL" } else { "/dev/null" }.to_string());
        } else {
            if job.mute_audio {
                args.push("-an".to_string());
            } else {
                args.extend(["-c:a", "aac", "-ac", "2", "-b:a"].map(String::from));
                args.push(format!("{}k", plan.audio_kbps));
            }
            if job.tmp.extension().is_some_and(|e| e != "mkv") {
                args.extend(["-movflags", "+faststart"].map(String::from));
            }
            args.push(strip_verbatim_prefix(job.tmp).to_string_lossy().into_owned());
        }
        let label = if pass == 1 { "Video inceleniyor" } else { "Video sığdırılıyor" };
        let pctx = progress_ctx.map(|(app, cs)| (app, job.total_secs, label, cs));
        run_ffmpeg_with_progress(&args, pctx).await?;
    }
    Ok(())
}

pub async fn export_edited_video(
    req: VideoEditRequest,
    allowed_roots: &AllowedRoots,
    progress_ctx: Option<(&AppHandle, &ExportCancelState)>,
) -> Result<String, String> {
    let src = PathBuf::from(&req.source_path);
    if !allowed_roots.is_path_allowed(&src) {
        return Err("Kaynak videoya erişim izni yok".to_string());
    }
    let dst = resolve_output_path(&req.output_path, req.keep_existing);
    let dst_parent = dst
        .parent()
        .ok_or_else(|| "Geçersiz kayıt konumu".to_string())?;
    if !dst_parent.exists() {
        fs::create_dir_all(dst_parent)
            .map_err(|e| format!("Hedef klasör oluşturulamadı: {}", e))?;
    }

    let src_ext = src
        .extension()
        .and_then(|e| e.to_str())
        .map(|s| s.to_ascii_lowercase())
        .unwrap_or_default();
    let dst_ext = dst
        .extension()
        .and_then(|e| e.to_str())
        .map(|s| s.to_ascii_lowercase())
        .unwrap_or_else(|| "mp4".to_string());

    let start = req.start_secs.filter(|v| v.is_finite() && *v > 0.01);
    let end = req.end_secs.filter(|v| v.is_finite() && *v > 0.01);
    let duration = match (start, end) {
        (Some(s), Some(e)) if e > s + 0.05 => Some(e - s),
        (None, Some(e)) => Some(e),
        _ => None,
    };

    if start.is_none()
        && end.is_none()
        && req.crop.is_none()
        && !req.mute_audio
        && req.target_mb.is_none()
        && src_ext == dst_ext
    {
        if !same_path_ci(&src, &dst) {
            tokio::fs::copy(&src, &dst)
                .await
                .map_err(|e| format!("Video kopyalanamadı: {}", e))?;
        }
        let _ = allowed_roots.authorize_dir(dst_parent);
        return Ok(strip_verbatim_prefix(&dst).to_string_lossy().into_owned());
    }

    let tmp = dst_parent.join(format!(
        ".mercek_vid_tmp_{}.{}",
        std::process::id(),
        dst_ext
    ));

    let src_str = strip_verbatim_prefix(&src).to_string_lossy().into_owned();
    let tmp_str = strip_verbatim_prefix(&tmp).to_string_lossy().into_owned();

    let total_secs = match duration {
        Some(d) => d,
        None => {
            let meta = probe_video_meta(&src).await;
            let full = meta.duration_secs.unwrap_or(1.0);
            match start {
                Some(s) => (full - s).max(0.1),
                None => full.max(0.1),
            }
        }
    };

    if let Some((_, cs)) = progress_ctx {
        cs.reset();
    }

    let op_label = if req.crop.is_some() {
        "Video kırpılıyor"
    } else if duration.is_some() || start.is_some() {
        "Video kesiliyor"
    } else {
        "Video kaydediliyor"
    };

    if let Some(target_mb) = req.target_mb {
        let job = FitJob {
            src: &src,
            tmp: &tmp,
            start,
            duration,
            total_secs,
            crop: req.crop,
            mute_audio: req.mute_audio,
            target_bytes: u64::from(target_mb) * 1_000_000,
        };
        if let Err(e) = encode_to_size(&job, progress_ctx).await {
            let _ = fs::remove_file(&tmp);
            return Err(e);
        }
    } else if dst_ext == "gif" {
        let mut args = vec!["-y".to_string()];
        if let Some(s) = start {
            args.push("-ss".to_string());
            args.push(format!("{:.3}", s));
        }
        if let Some(d) = duration {
            args.push("-t".to_string());
            args.push(format!("{:.3}", d));
        }
        args.push("-i".to_string());
        args.push(src_str);

        let crop_prefix = req
            .crop
            .map(|c| format!("{},", even_crop_filter(c)))
            .unwrap_or_default();
        args.push("-vf".to_string());
        args.push(format!(
            "{}fps=15,scale='min(720,iw)':-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse",
            crop_prefix
        ));
        args.push(tmp_str);

        let pctx = progress_ctx.map(|(app, cs)| (app, total_secs, op_label, cs));
        if let Err(e) = run_ffmpeg_with_progress(&args, pctx).await {
            let _ = fs::remove_file(&tmp);
            return Err(e);
        }
    } else {
        let can_copy = req.lossless
            && req.crop.is_none()
            && matches!(dst_ext.as_str(), "mp4" | "mkv" | "mov" | "m4v");

        let mut copied_ok = false;
        if can_copy {
            let mut copy_args = vec!["-y".to_string()];
            if let Some(s) = start {
                copy_args.push("-ss".to_string());
                copy_args.push(format!("{:.3}", s));
            }
            if let Some(d) = duration {
                copy_args.push("-t".to_string());
                copy_args.push(format!("{:.3}", d));
            }
            copy_args.push("-i".to_string());
            copy_args.push(src_str.clone());
            if req.mute_audio {
                copy_args.extend(["-c:v".to_string(), "copy".to_string(), "-an".to_string()]);
            } else {
                copy_args.extend(["-c".to_string(), "copy".to_string()]);
            }
            copy_args.extend([
                "-avoid_negative_ts".to_string(),
                "make_zero".to_string(),
            ]);
            if matches!(dst_ext.as_str(), "mp4" | "mov" | "m4v") {
                copy_args.extend(["-movflags".to_string(), "+faststart".to_string()]);
            }
            copy_args.push(tmp_str.clone());

            let pctx = progress_ctx.map(|(app, cs)| (app, total_secs, op_label, cs));
            match run_ffmpeg_with_progress(&copy_args, pctx).await {
                Ok(()) => copied_ok = true,
                Err(e) => {
                    let _ = fs::remove_file(&tmp);
                    if progress_ctx.is_some_and(|(_, cs)| cs.is_cancelled()) {
                        return Err(e);
                    }
                }
            }
        }

        if !copied_ok {
            let mut enc_args = vec!["-y".to_string()];
            if let Some(s) = start {
                enc_args.push("-ss".to_string());
                enc_args.push(format!("{:.3}", s));
            }
            if let Some(d) = duration {
                enc_args.push("-t".to_string());
                enc_args.push(format!("{:.3}", d));
            }
            enc_args.push("-i".to_string());
            enc_args.push(src_str);

            if let Some(c) = req.crop {
                enc_args.push("-vf".to_string());
                enc_args.push(even_crop_filter(c));
            }

            if dst_ext == "webm" {
                enc_args.extend([
                    "-c:v".to_string(),
                    "libvpx-vp9".to_string(),
                    "-crf".to_string(),
                    "28".to_string(),
                    "-b:v".to_string(),
                    "0".to_string(),
                ]);
                if req.mute_audio {
                    enc_args.push("-an".to_string());
                } else {
                    enc_args.extend(["-c:a".to_string(), "libopus".to_string()]);
                }
            } else {
                enc_args.extend([
                    "-c:v".to_string(),
                    "libx264".to_string(),
                    "-crf".to_string(),
                    "18".to_string(),
                    "-preset".to_string(),
                    "fast".to_string(),
                    "-pix_fmt".to_string(),
                    "yuv420p".to_string(),
                ]);
                if req.mute_audio {
                    enc_args.push("-an".to_string());
                } else {
                    enc_args.extend([
                        "-c:a".to_string(),
                        "aac".to_string(),
                        "-b:a".to_string(),
                        "192k".to_string(),
                    ]);
                }
                if matches!(dst_ext.as_str(), "mp4" | "mov" | "m4v") {
                    enc_args.extend(["-movflags".to_string(), "+faststart".to_string()]);
                }
            }
            enc_args.push(tmp_str);

            let pctx = progress_ctx.map(|(app, cs)| (app, total_secs, op_label, cs));
            if let Err(e) = run_ffmpeg_with_progress(&enc_args, pctx).await {
                let _ = fs::remove_file(&tmp);
                return Err(e);
            }
        }
    }

    if let Err(err) = atomic_replace_file(&tmp, &dst) {
        let _ = fs::remove_file(&tmp);
        return Err(err);
    }

    let _ = allowed_roots.authorize_dir(dst_parent);
    Ok(strip_verbatim_prefix(&dst).to_string_lossy().into_owned())
}

fn encode_base64(bytes: &[u8]) -> String {
    const TABLE: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let b0 = chunk[0] as usize;
        let b1 = chunk.get(1).copied().unwrap_or(0) as usize;
        let b2 = chunk.get(2).copied().unwrap_or(0) as usize;

        out.push(TABLE[b0 >> 2] as char);
        out.push(TABLE[((b0 & 0b11) << 4) | (b1 >> 4)] as char);
        if chunk.len() > 1 {
            out.push(TABLE[((b1 & 0b1111) << 2) | (b2 >> 6)] as char);
        } else {
            out.push('=');
        }
        if chunk.len() > 2 {
            out.push(TABLE[b2 & 0b111111] as char);
        } else {
            out.push('=');
        }
    }
    out
}

pub async fn generate_video_strip(
    path: &Path,
    cols: u32,
    allowed_roots: &AllowedRoots,
) -> Result<VideoStripPayload, String> {
    if !allowed_roots.is_path_allowed(path) {
        return Err("Videoya erişim izni yok".to_string());
    }
    let cols = cols.clamp(4, 16);
    let meta = probe_video_meta(path).await;
    let duration_secs = meta.duration_secs.filter(|d| *d > 0.1).unwrap_or(1.0);
    let fps_val = (cols as f64 / duration_secs).max(0.05);

    let tmp = std::env::temp_dir().join(format!("mercek_strip_{}.jpg", std::process::id()));
    let args = vec![
        "-y".to_string(),
        "-i".to_string(),
        strip_verbatim_prefix(path).to_string_lossy().into_owned(),
        "-vf".to_string(),
        format!(
            "fps={:.5},scale=128:-2,tile={}x1",
            fps_val, cols
        ),
        "-frames:v".to_string(),
        "1".to_string(),
        "-q:v".to_string(),
        "5".to_string(),
        tmp.to_string_lossy().into_owned(),
    ];

    let res = run_ffmpeg_cmd(&args).await;
    if let Err(e) = res {
        let _ = fs::remove_file(&tmp);
        return Err(e);
    }

    let bytes = tokio::fs::read(&tmp)
        .await
        .map_err(|e| format!("Şerit okunamadı: {}", e))?;
    let _ = tokio::fs::remove_file(&tmp).await;

    Ok(VideoStripPayload {
        sheet_data_url: format!("data:image/jpeg;base64,{}", encode_base64(&bytes)),
        cols,
        duration_secs,
    })
}

pub fn rename_media_file(
    path: &Path,
    new_name: &str,
    allowed_roots: &AllowedRoots,
) -> Result<String, String> {
    if !allowed_roots.is_path_allowed(path) {
        return Err("Bu dosyayı yeniden adlandırma izni yok".to_string());
    }

    let trimmed = new_name.trim();
    if trimmed.is_empty() {
        return Err("Dosya adı boş olamaz".to_string());
    }
    if trimmed.contains('/')
        || trimmed.contains('\\')
        || trimmed.contains("..")
        || trimmed
            .chars()
            .any(|c| matches!(c, '<' | '>' | ':' | '"' | '|' | '?' | '*'))
    {
        return Err("Geçersiz karakterler içeriyor".to_string());
    }

    let clean = strip_verbatim_prefix(path);
    let parent = clean
        .parent()
        .ok_or_else(|| "Üst klasör bulunamadı".to_string())?;

    let final_name = if Path::new(trimmed).extension().is_some() {
        trimmed.to_string()
    } else if let Some(ext) = clean.extension().and_then(|e| e.to_str()) {
        format!("{}.{}", trimmed, ext)
    } else {
        trimmed.to_string()
    };

    let target = parent.join(&final_name);
    if same_path_ci(&clean, &target) {
        if clean.file_name() == target.file_name() {
            return Ok(clean.to_string_lossy().into_owned());
        }
    } else if target.exists() {
        return Err("Bu isimde bir dosya zaten var".to_string());
    }

    fs::rename(&clean, &target).map_err(|e| format!("Yeniden adlandırılamadı: {}", e))?;
    Ok(strip_verbatim_prefix(&target).to_string_lossy().into_owned())
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::{ImageBuffer, Rgba};

    #[test]
    fn image_export_rotates_and_crops_to_jpg_and_webp() {
        let dir = std::env::temp_dir().join("mercek_test_img_edit");
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();

        let src = dir.join("sample.png");
        let img = ImageBuffer::from_pixel(200, 120, Rgba([220u8, 120, 60, 255]));
        img.save(&src).unwrap();

        let roots = AllowedRoots::new();
        roots.authorize_dir(&dir).unwrap();

        let out_jpg = dir.join("out.jpg");
        let res_jpg = export_edited_image(
            ImageEditRequest {
                source_path: src.to_string_lossy().into_owned(),
                output_path: out_jpg.to_string_lossy().into_owned(),
                rotate_deg: 90,
                flip_h: true,
                flip_v: false,
                crop: Some(CropRect {
                    x: 10,
                    y: 10,
                    width: 60,
                    height: 40,
                }),
                keep_existing: false,
            },
            &roots,
        )
        .unwrap();
        assert!(Path::new(&res_jpg).exists());
        let dim = imagesize::size(&res_jpg).unwrap();
        assert_eq!((dim.width, dim.height), (60, 40));

        let out_webp = dir.join("out.webp");
        let res_webp = export_edited_image(
            ImageEditRequest {
                source_path: src.to_string_lossy().into_owned(),
                output_path: out_webp.to_string_lossy().into_owned(),
                rotate_deg: 0,
                flip_h: false,
                flip_v: false,
                crop: None,
                keep_existing: false,
            },
            &roots,
        )
        .unwrap();
        assert!(Path::new(&res_webp).exists());

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn video_export_trims_and_crops_with_even_dimensions() {
        let rt = tokio::runtime::Runtime::new().unwrap();
        rt.block_on(async {
            let dir = std::env::temp_dir().join("mercek_test_vid_edit");
            let _ = fs::remove_dir_all(&dir);
            fs::create_dir_all(&dir).unwrap();

            let src = dir.join("clip.mp4");
            let gen_args = vec![
                "-y".to_string(),
                "-f".to_string(),
                "lavfi".to_string(),
                "-i".to_string(),
                "testsrc=duration=2.5:size=320x240:rate=24".to_string(),
                "-c:v".to_string(),
                "libx264".to_string(),
                "-pix_fmt".to_string(),
                "yuv420p".to_string(),
                src.to_string_lossy().into_owned(),
            ];
            run_ffmpeg_cmd(&gen_args).await.unwrap();

            let roots = AllowedRoots::new();
            roots.authorize_dir(&dir).unwrap();

            let out_mp4 = dir.join("clip_out.mp4");
            let res = export_edited_video(
                VideoEditRequest {
                    source_path: src.to_string_lossy().into_owned(),
                    output_path: out_mp4.to_string_lossy().into_owned(),
                    start_secs: Some(0.4),
                    end_secs: Some(1.9),
                    crop: Some(CropRect {
                        x: 31,
                        y: 19,
                        width: 161,
                        height: 121,
                    }),
                    lossless: false,
                    mute_audio: false,
                    keep_existing: false,
                    target_mb: None,
                },
                &roots,
                None,
            )
            .await
            .unwrap();

            let meta = probe_video_meta(Path::new(&res)).await;
            assert_eq!(meta.width, Some(160));
            assert_eq!(meta.height, Some(120));
            let dur = meta.duration_secs.unwrap();
            assert!((1.2..=1.8).contains(&dur), "Unexpected duration: {}", dur);

            let _ = fs::remove_dir_all(&dir);
        });
    }

    #[test]
    fn video_export_mute_audio_strips_audio_stream() {
        let rt = tokio::runtime::Runtime::new().unwrap();
        rt.block_on(async {
            let dir = std::env::temp_dir().join("mercek_test_vid_mute");
            let _ = fs::remove_dir_all(&dir);
            fs::create_dir_all(&dir).unwrap();

            let src = dir.join("clip_audio.mp4");
            let gen_args = vec![
                "-y".to_string(),
                "-f".to_string(),
                "lavfi".to_string(),
                "-i".to_string(),
                "testsrc=duration=1.2:size=160x120:rate=24".to_string(),
                "-f".to_string(),
                "lavfi".to_string(),
                "-i".to_string(),
                "sine=frequency=440:duration=1.2".to_string(),
                "-c:v".to_string(),
                "libx264".to_string(),
                "-c:a".to_string(),
                "aac".to_string(),
                "-shortest".to_string(),
                src.to_string_lossy().into_owned(),
            ];
            if run_ffmpeg_cmd(&gen_args).await.is_err() {
                let _ = fs::remove_dir_all(&dir);
                return;
            }

            let roots = AllowedRoots::new();
            roots.authorize_dir(&dir).unwrap();

            let out_mp4 = dir.join("clip_muted.mp4");
            let res = export_edited_video(
                VideoEditRequest {
                    source_path: src.to_string_lossy().into_owned(),
                    output_path: out_mp4.to_string_lossy().into_owned(),
                    start_secs: None,
                    end_secs: None,
                    crop: None,
                    lossless: true,
                    mute_audio: true,
                    keep_existing: false,
                    target_mb: None,
                },
                &roots,
                None,
            )
            .await
            .unwrap();

            let probe = |file: String| async move {
                let mut cmd = tokio::process::Command::new(crate::tools::ffmpeg());
                cmd.args(["-hide_banner", "-i", &file]);
                #[cfg(windows)]
                cmd.creation_flags(CREATE_NO_WINDOW);
                String::from_utf8_lossy(&cmd.output().await.unwrap().stderr).into_owned()
            };
            assert!(probe(src.to_string_lossy().into_owned()).await.contains(": Audio: "));
            let muted = probe(res).await;
            assert!(muted.contains(": Video: "), "{}", muted);
            assert!(!muted.contains(": Audio: "), "Expected no audio stream after mute_audio export");

            let _ = fs::remove_dir_all(&dir);
        });
    }

    #[test]
    fn fit_plan_scales_down_and_rejects_impossible_targets() {
        let roomy = plan_fit(50_000_000, 20.0, false, None).unwrap();
        assert_eq!((roomy.audio_kbps, roomy.max_short_side), (128, None));
        let tight = plan_fit(10_000_000, 120.0, false, None).unwrap();
        assert_eq!((tight.audio_kbps, tight.max_short_side), (96, Some(480)));
        assert!(plan_fit(10_000_000, 3600.0, false, None).is_none());
        // Zaten küçük bir kaynak şişirilmez.
        assert_eq!(plan_fit(50_000_000, 20.0, true, Some(1000.0)).unwrap().video_kbps, 1150);
    }

    #[test]
    fn keep_existing_never_overwrites_an_earlier_copy() {
        let dir = std::env::temp_dir().join("mercek_test_keep_existing");
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        let first = dir.join("clip_kesim.mp4");
        let raw = first.to_string_lossy().into_owned();
        assert_eq!(resolve_output_path(&raw, true), first);
        fs::write(&first, b"1").unwrap();
        assert_eq!(resolve_output_path(&raw, true), dir.join("clip_kesim_2.mp4"));
        fs::write(dir.join("clip_kesim_2.mp4"), b"2").unwrap();
        assert_eq!(resolve_output_path(&raw, true), dir.join("clip_kesim_3.mp4"));
        assert_eq!(resolve_output_path(&raw, false), first);
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn target_size_export_stays_under_the_limit() {
        let rt = tokio::runtime::Runtime::new().unwrap();
        rt.block_on(async {
            let dir = std::env::temp_dir().join("mercek_test_vid_fit");
            let _ = fs::remove_dir_all(&dir);
            fs::create_dir_all(&dir).unwrap();
            let src = dir.join("noisy.mp4");
            // Gürültülü görüntü zor sıkışır; kaynak hedefin çok üstünde olmalı.
            let gen_args: Vec<String> = [
                "-y", "-f", "lavfi", "-i",
                "testsrc2=duration=6:size=1280x720:rate=30,noise=alls=40:allf=t",
                "-f", "lavfi", "-i", "sine=frequency=440:duration=6",
                "-c:v", "libx264", "-preset", "ultrafast", "-crf", "12",
                "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest",
            ]
            .map(String::from)
            .into_iter()
            .chain([src.to_string_lossy().into_owned()])
            .collect();
            run_ffmpeg_cmd(&gen_args).await.unwrap();
            assert!(fs::metadata(&src).unwrap().len() > 4_000_000);

            let roots = AllowedRoots::new();
            roots.authorize_dir(&dir).unwrap();
            let out = export_edited_video(
                VideoEditRequest {
                    source_path: src.to_string_lossy().into_owned(),
                    output_path: dir.join("fit.mp4").to_string_lossy().into_owned(),
                    start_secs: None,
                    end_secs: None,
                    crop: None,
                    lossless: true,
                    mute_audio: false,
                    keep_existing: false,
                    target_mb: Some(1),
                },
                &roots,
                None,
            )
            .await
            .unwrap();
            let size = fs::metadata(&out).unwrap().len();
            assert!(size <= 1_000_000, "{} bytes", size);
            assert!(size > 500_000, "{} bytes", size);
            let secs = probe_video_meta(Path::new(&out)).await.duration_secs.unwrap();
            assert!((5.8..=6.3).contains(&secs), "{} s", secs);
            let _ = fs::remove_dir_all(&dir);
        });
    }

    #[test]
    fn rename_media_validates_and_preserves_extension() {
        let dir = std::env::temp_dir().join("mercek_test_rename");
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();

        let src = dir.join("old.png");
        fs::write(&src, b"png").unwrap();

        let roots = AllowedRoots::new();
        roots.authorize_dir(&dir).unwrap();

        assert!(rename_media_file(&src, "../evil.png", &roots).is_err());
        assert!(rename_media_file(&src, "bad:name.png", &roots).is_err());

        let renamed = rename_media_file(&src, "yeni_ad", &roots).unwrap();
        assert!(renamed.ends_with("yeni_ad.png"));
        assert!(Path::new(&renamed).exists());

        let _ = fs::remove_dir_all(&dir);
    }
}
