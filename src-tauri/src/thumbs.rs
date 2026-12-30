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

/// Süre, boyut, kodek ve kare hızını `ffmpeg -i` çıktısından okur; böylece ayrı bir `ffprobe` gerekmez.
pub async fn probe_video_meta(path: &Path) -> VideoMeta {
    let mut cmd = tokio::process::Command::new(crate::tools::ffmpeg());
    cmd.args(["-hide_banner", "-i"])
        .arg(path)
        .stdin(std::process::Stdio::null());

    #[cfg(windows)]
    {
        cmd.creation_flags(CREATE_NO_WINDOW);
    }

    // Çıkış dosyası verilmediği için ffmpeg burada hep hata koduyla biter; bilgi stderr'dedir.
    match cmd.output().await {
        Ok(output) => parse_media_info(&String::from_utf8_lossy(&output.stderr)),
        Err(_) => VideoMeta::default(),
    }
}

fn parse_media_info(info: &str) -> VideoMeta {
    let mut lines = info.lines().map(str::trim_start);
    let duration_secs = lines
        .clone()
        .find_map(|l| l.strip_prefix("Duration: "))
        .and_then(|l| l.split(',').next())
        .and_then(parse_clock);

    let video = lines
        .find(|l| l.starts_with("Stream #") && l.contains(": Video: "))
        .and_then(|l| l.split_once(": Video: "))
        .map(|(_, v)| v)
        .unwrap_or_default();
    let codec = video
        .split([' ', ','])
        .next()
        .filter(|c| !c.is_empty())
        .map(|c| c.to_ascii_uppercase());
    let size = video.split(", ").find_map(|part| {
        let (w, h) = part.split(' ').next()?.split_once('x')?;
        Some((w.parse::<u32>().ok()?, h.parse::<u32>().ok()?))
    });
    let fps = video
        .split(", ")
        .find_map(|part| part.trim().strip_suffix(" fps"))
        .and_then(|v| v.parse::<f64>().ok())
        .filter(|v| *v > 0.0)
        .map(|val| {
            if (val - val.round()).abs() < 0.05 {
                format!("{} fps", val.round() as u32)
            } else {
                format!("{:.2} fps", val)
            }
        });
    let (width, height) = (size.map(|s| s.0), size.map(|s| s.1));

    VideoMeta {
        duration_secs,
        width,
        height,
        codec,
        fps,
    }
}

/// `00:25:44.30` biçimini saniyeye çevirir; `N/A` için `None` döner.
fn parse_clock(raw: &str) -> Option<f64> {
    let mut secs = 0.0;
    for part in raw.trim().split(':') {
        secs = secs * 60.0 + part.parse::<f64>().ok()?;
    }
    Some(secs)
}

#[cfg(test)]
mod media_info_tests {
    use super::*;

    #[test]
    fn reads_media_info_from_ffmpeg_output() {
        let meta = parse_media_info(
            "Input #0, mov,mp4, from 'a, 10x10, 5 fps.mp4':\n  Metadata:\n    title : Duration: 9\n  \
             Duration: 01:25:44.30, start: 0.000000, bitrate: 58 kb/s\n  \
             Stream #0:0[0x1](und): Audio: aac (LC), 48000 Hz, stereo\n  \
             Stream #0:1[0x2](und): Video: h264 (High) (avc1 / 0x31637661), yuv420p(tv, bt709, progressive), \
             1920x1080 [SAR 1:1 DAR 16:9], 43 kb/s, 23.98 fps, 23.98 tbr, 90k tbn (default)\n\
             At least one output file must be specified",
        );
        assert_eq!(meta.duration_secs, Some(5144.3));
        assert_eq!((meta.width, meta.height), (Some(1920), Some(1080)));
        assert_eq!(meta.codec.as_deref(), Some("H264"));
        assert_eq!(meta.fps.as_deref(), Some("24 fps"));

        let live = parse_media_info("  Duration: N/A, start: 0\n  Stream #0:0: Video: vp9, yuv420p, 640x360, 12.5 fps");
        assert_eq!((live.duration_secs, live.width), (None, Some(640)));
        assert_eq!(live.fps.as_deref(), Some("12.50 fps"));
        assert!(parse_media_info("Invalid data").codec.is_none());
    }
}
