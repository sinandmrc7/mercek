use crate::media::{classify_extension, mime_for_path, MediaKind};
use image::codecs::jpeg::JpegEncoder;
use sha2::{Digest, Sha256};
use std::fs;
use std::io::Cursor;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::UNIX_EPOCH;
use tokio::sync::Semaphore;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x08000000;

#[derive(Debug, Clone, Default)]
pub struct VideoMeta {
    pub duration_secs: Option<f64>,
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub codec: Option<String>,
    pub fps: Option<String>,
}

fn cache_dir() -> PathBuf {
    #[cfg(windows)]
    let base = std::env::var_os("LOCALAPPDATA")
        .filter(|v| !v.is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(std::env::temp_dir);

    #[cfg(not(windows))]
    let base = std::env::var_os("XDG_CACHE_HOME")
        .filter(|v| !v.is_empty())
        .map(PathBuf::from)
        .or_else(|| {
            std::env::var_os("HOME")
                .filter(|v| !v.is_empty())
                .map(|h| PathBuf::from(h).join(".cache"))
        })
        .unwrap_or_else(std::env::temp_dir);

    base.join("mercek").join("thumbs")
}

fn cache_key(path: &Path, mtime_secs: u64, size: u64) -> String {
    let canon = fs::canonicalize(path).unwrap_or_else(|_| path.to_path_buf());
    let mut hasher = Sha256::new();
    hasher.update(canon.to_string_lossy().as_bytes());
    hasher.update(b"|");
    hasher.update(mtime_secs.to_le_bytes());
    hasher.update(size.to_le_bytes());
    let digest = hasher.finalize();
    digest.iter().map(|b| format!("{:02x}", b)).collect()
}

pub async fn get_or_generate_thumb(
    path: PathBuf,
    sem: Arc<Semaphore>,
) -> Result<(Vec<u8>, &'static str), String> {
    let Some((kind, ext)) = classify_extension(&path) else {
        return Err("Desteklenmeyen dosya türü".to_string());
    };

    if kind == MediaKind::Image && (ext == "svg" || ext == "avif") {
        let bytes = tokio::fs::read(&path)
            .await
            .map_err(|e| format!("Görsel okunamadı: {}", e))?;
        return Ok((bytes, mime_for_path(&path)));
    }

    let meta = tokio::fs::metadata(&path)
        .await
        .map_err(|e| format!("Dosya bilgisi alınamadı: {}", e))?;
    let mtime_secs = meta
        .modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_secs())
        .unwrap_or(0);

    let dir = cache_dir();
    let key = cache_key(&path, mtime_secs, meta.len());
    let target = dir.join(format!("{}.jpg", key));

    if let Ok(cached) = tokio::fs::read(&target).await {
        if !cached.is_empty() {
            return Ok((cached, "image/jpeg"));
        }
    }

    let _permit = sem
        .acquire_owned()
        .await
        .map_err(|_| "Önizleme kuyruğu kapandı".to_string())?;

    // Re-check cache after waiting for semaphore
    if let Ok(cached) = tokio::fs::read(&target).await {
        if !cached.is_empty() {
            return Ok((cached, "image/jpeg"));
        }
    }

    tokio::fs::create_dir_all(&dir)
        .await
        .map_err(|e| format!("Önbellek klasörü oluşturulamadı: {}", e))?;

    let tmp = dir.join(format!("{}.{}.tmp", key, std::process::id()));

    match kind {
        MediaKind::Image => {
            let src = path.clone();
            let bytes = tokio::task::spawn_blocking(move || render_image_thumb(&src))
                .await
                .map_err(|e| format!("Görsel işleme hatası: {}", e))??;

            if tokio::fs::write(&tmp, &bytes).await.is_ok() {
                let _ = tokio::fs::rename(&tmp, &target).await;
            }
            Ok((bytes, "image/jpeg"))
        }
        MediaKind::Video => {
            let ok = run_ffmpeg_thumb(&path, &tmp, "00:00:01").await;
            let valid = ok
                && tokio::fs::metadata(&tmp)
                    .await
                    .map(|m| m.len() > 0)
                    .unwrap_or(false);
            if !valid {
                let _ = tokio::fs::remove_file(&tmp).await;
                let retry_ok = run_ffmpeg_thumb(&path, &tmp, "00:00:00").await;
                if !retry_ok {
                    return Err("Video önizlemesi üretilemedi".to_string());
                }
            }

            let bytes = tokio::fs::read(&tmp)
                .await
                .map_err(|e| format!("Video önizleme dosyası okunamadı: {}", e))?;
            if bytes.is_empty() {
                let _ = tokio::fs::remove_file(&tmp).await;
                return Err("Boş video önizlemesi".to_string());
            }
            let _ = tokio::fs::rename(&tmp, &target).await;
            Ok((bytes, "image/jpeg"))
        }
    }
}

fn render_image_thumb(path: &Path) -> Result<Vec<u8>, String> {
    let img = image::open(path).map_err(|e| format!("Görsel açılamadı: {}", e))?;
    let thumb = img.thumbnail(360, 360).to_rgb8();
    let mut out = Vec::new();
    let mut cursor = Cursor::new(&mut out);
    let mut encoder = JpegEncoder::new_with_quality(&mut cursor, 82);
    encoder
        .encode(
            thumb.as_raw(),
            thumb.width(),
            thumb.height(),
            image::ExtendedColorType::Rgb8,
        )
        .map_err(|e| format!("JPEG kodlama hatası: {}", e))?;
    Ok(out)
}

async fn run_ffmpeg_thumb(video_path: &Path, out_path: &Path, seek: &str) -> bool {
    let mut cmd = tokio::process::Command::new(crate::tools::ffmpeg());
    cmd.args(["-y", "-ss", seek, "-i"])
        .arg(video_path)
        .args([
            "-frames:v",
            "1",
            "-vf",
            "scale=360:-2",
            "-f",
            "image2",
            "-q:v",
            "4",
        ])
        .arg(out_path)
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null());

    #[cfg(windows)]
    {
        cmd.creation_flags(CREATE_NO_WINDOW);
    }

    matches!(cmd.status().await, Ok(status) if status.success())
}

pub async fn probe_video_meta(path: &Path) -> VideoMeta {
    let mut cmd = tokio::process::Command::new(crate::tools::ffprobe());
    cmd.args([
        "-v",
        "error",
        "-select_streams",
        "v:0",
        "-show_entries",
        "format=duration:stream=width,height,codec_name,r_frame_rate",
        "-of",
        "json",
    ])
    .arg(path)
    .stdin(std::process::Stdio::null());

    #[cfg(windows)]
    {
        cmd.creation_flags(CREATE_NO_WINDOW);
    }

    let Ok(output) = cmd.output().await else {
        return VideoMeta::default();
    };
    if !output.status.success() {
        return VideoMeta::default();
    }

    let Ok(json) = serde_json::from_slice::<serde_json::Value>(&output.stdout) else {
        return VideoMeta::default();
    };

    let duration_secs = json
        .get("format")
        .and_then(|f| f.get("duration"))
        .and_then(|d| d.as_str())
        .and_then(|s| s.parse::<f64>().ok())
        .filter(|v| v.is_finite() && *v >= 0.0);

    let stream = json
        .get("streams")
        .and_then(|s| s.as_array())
        .and_then(|arr| arr.first());

    let width = stream
        .and_then(|s| s.get("width"))
        .and_then(|v| v.as_u64())
        .map(|v| v as u32);
    let height = stream
        .and_then(|s| s.get("height"))
        .and_then(|v| v.as_u64())
        .map(|v| v as u32);
    let codec = stream
        .and_then(|s| s.get("codec_name"))
        .and_then(|v| v.as_str())
        .map(|s| s.to_ascii_uppercase());

    let fps = stream
        .and_then(|s| s.get("r_frame_rate"))
        .and_then(|v| v.as_str())
        .and_then(|raw| {
            let (num, den) = raw.split_once('/')?;
            let n: f64 = num.parse().ok()?;
            let d: f64 = den.parse().ok()?;
            if d > 0.0 && n > 0.0 {
                let val = n / d;
                if (val - val.round()).abs() < 0.05 {
                    Some(format!("{} fps", val.round() as u32))
                } else {
                    Some(format!("{:.2} fps", val))
                }
            } else {
                None
            }
        });

    VideoMeta {
        duration_secs,
        width,
        height,
        codec,
        fps,
    }
}
