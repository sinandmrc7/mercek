use serde::Serialize;
use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::{Arc, RwLock};
use std::time::UNIX_EPOCH;

const IMAGE_EXTS: &[&str] = &[
    "jpg", "jpeg", "png", "webp", "gif", "bmp", "avif", "svg", "ico", "jfif",
];
const VIDEO_EXTS: &[&str] = &["mp4", "webm", "mov", "m4v", "mkv", "ogv"];

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum MediaKind {
    Image,
    Video,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaItem {
    pub path: String,
    pub name: String,
    pub ext: String,
    pub kind: MediaKind,
    pub size: u64,
    pub modified_ms: u64,
    pub width: Option<u32>,
    pub height: Option<u32>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FolderPayload {
    pub folder: String,
    pub items: Vec<MediaItem>,
    pub selected_index: Option<usize>,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MediaDetails {
    pub path: String,
    pub name: String,
    pub kind: MediaKind,
    pub mime: String,
    pub size: u64,
    pub modified_ms: u64,
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub duration_secs: Option<f64>,
    pub codec: Option<String>,
    pub fps: Option<String>,
    pub exif: Option<crate::exif::ExifData>,
}

#[derive(Debug, Clone, Default)]
pub struct AllowedRoots {
    dirs: Arc<RwLock<HashSet<PathBuf>>>,
}

impl AllowedRoots {
    pub fn new() -> Self {
        Self::default()
    }

    pub fn authorize_dir(&self, dir: &Path) -> Result<PathBuf, String> {
        let canon = fs::canonicalize(dir)
            .map_err(|e| format!("Klasör okunamadı ({}): {}", dir.display(), e))?;
        if !canon.is_dir() {
            return Err(format!("Geçerli bir klasör değil: {}", dir.display()));
        }
        let mut guard = self.dirs.write().map_err(|_| "Kilit hatası".to_string())?;
        guard.insert(canon.clone());
        Ok(canon)
    }

    pub fn is_path_allowed(&self, path: &Path) -> bool {
        if classify_extension(path).is_none() {
            return false;
        }
        let Ok(canon) = fs::canonicalize(path) else {
            return false;
        };
        let Ok(guard) = self.dirs.read() else {
            return false;
        };
        guard.iter().any(|root| canon.starts_with(root))
    }

    pub fn is_dir_allowed(&self, dir: &Path) -> bool {
        let Ok(canon) = fs::canonicalize(dir) else {
            return false;
        };
        if !canon.is_dir() {
            return false;
        }
        let Ok(guard) = self.dirs.read() else {
            return false;
        };
        guard.iter().any(|root| canon.starts_with(root))
    }
}

pub fn strip_verbatim_prefix(path: &Path) -> PathBuf {
    let s = path.to_string_lossy();
    if let Some(rest) = s.strip_prefix(r"\\?\UNC\") {
        PathBuf::from(format!(r"\\{}", rest))
    } else if let Some(rest) = s.strip_prefix(r"\\?\") {
        PathBuf::from(rest)
    } else {
        path.to_path_buf()
    }
}

pub fn classify_extension(path: &Path) -> Option<(MediaKind, String)> {
    let ext = path.extension()?.to_str()?.to_ascii_lowercase();
    if IMAGE_EXTS.contains(&ext.as_str()) {
        Some((MediaKind::Image, ext))
    } else if VIDEO_EXTS.contains(&ext.as_str()) {
        Some((MediaKind::Video, ext))
    } else {
        None
    }
}

#[cfg(test)]
pub fn is_supported_media(path: &Path) -> bool {
    classify_extension(path).is_some()
}

pub fn mime_for_path(path: &Path) -> &'static str {
    let ext = path
        .extension()
        .and_then(|e| e.to_str())
        .map(|s| s.to_ascii_lowercase())
        .unwrap_or_default();

    match ext.as_str() {
        "jpg" | "jpeg" | "jfif" => "image/jpeg",
        "png" => "image/png",
        "webp" => "image/webp",
        "gif" => "image/gif",
        "bmp" => "image/bmp",
        "avif" => "image/avif",
        "svg" => "image/svg+xml",
        "ico" => "image/x-icon",
        "mp4" | "m4v" | "mov" => "video/mp4",
        "webm" => "video/webm",
        "mkv" => "video/x-matroska",
        "ogv" => "video/ogg",
        _ => "application/octet-stream",
    }
}

pub fn parse_byte_range(header: &str, file_len: u64, max_chunk: u64) -> Option<(u64, u64)> {
    if file_len == 0 {
        return None;
    }
    let trimmed = header.trim();
    let rest = trimmed.strip_prefix("bytes=")?;
    // Take first range if multiple comma-separated ranges exist
    let first = rest.split(',').next()?.trim();
    let (start_str, end_str) = first.split_once('-')?;

    if start_str.is_empty() {
        // Suffix byte range: bytes=-N
        let suffix_len: u64 = end_str.trim().parse().ok()?;
        if suffix_len == 0 {
            return None;
        }
        let start = file_len.saturating_sub(suffix_len);
        let max_end = start.saturating_add(max_chunk.saturating_sub(1)).min(file_len - 1);
        return Some((start, max_end));
    }

    let start: u64 = start_str.trim().parse().ok()?;
    if start >= file_len {
        return None;
    }

    let requested_end = if end_str.trim().is_empty() {
        file_len - 1
    } else {
        let parsed: u64 = end_str.trim().parse().ok()?;
        if parsed < start {
            return None;
        }
        parsed.min(file_len - 1)
    };

    let capped_end = if max_chunk > 0 {
        requested_end.min(start.saturating_add(max_chunk.saturating_sub(1)))
    } else {
        requested_end
    };

    Some((start, capped_end))
}

pub fn scan_folder(
    target: &Path,
    sort: &str,
    allowed_roots: &AllowedRoots,
) -> Result<FolderPayload, String> {
    if !target.exists() {
        return Err(format!("Hedef bulunamadı: {}", target.display()));
    }

    let (folder_path, selected_target) = if target.is_file() {
        let parent = target
            .parent()
            .ok_or_else(|| "Dosyanın üst klasörü bulunamadı".to_string())?;
        let canon_file = fs::canonicalize(target)
            .map(|p| strip_verbatim_prefix(&p))
            .unwrap_or_else(|_| target.to_path_buf());
        (parent.to_path_buf(), Some(canon_file))
    } else if target.is_dir() {
        (target.to_path_buf(), None)
    } else {
        return Err(format!("Desteklenmeyen hedef: {}", target.display()));
    };

    let canon_dir = allowed_roots.authorize_dir(&folder_path)?;
    let display_dir = strip_verbatim_prefix(&canon_dir);

    let entries = fs::read_dir(&canon_dir)
        .map_err(|e| format!("Klasör içeriği okunamadı: {}", e))?;

    let mut items = Vec::new();
    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        let Some((kind, ext)) = classify_extension(&path) else {
            continue;
        };

        let meta = match entry.metadata() {
            Ok(m) => m,
            Err(_) => continue,
        };

        let modified_ms = meta
            .modified()
            .ok()
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| d.as_millis() as u64)
            .unwrap_or(0);

        let (width, height) = if kind == MediaKind::Image && ext != "svg" {
            match imagesize::size(&path) {
                Ok(dim) => (Some(dim.width as u32), Some(dim.height as u32)),
                Err(_) => (None, None),
            }
        } else {
            (None, None)
        };

        let clean_path = strip_verbatim_prefix(&path);
        let name = clean_path
            .file_name()
            .map(|n| n.to_string_lossy().into_owned())
            .unwrap_or_default();

        items.push(MediaItem {
            path: clean_path.to_string_lossy().into_owned(),
            name,
            ext,
            kind,
            size: meta.len(),
            modified_ms,
            width,
            height,
        });
    }

    sort_items(&mut items, sort);

    let selected_index = selected_target.and_then(|sel| {
        let sel_str = sel.to_string_lossy();
        items
            .iter()
            .position(|item| item.path.eq_ignore_ascii_case(&sel_str))
    });

    Ok(FolderPayload {
        folder: display_dir.to_string_lossy().into_owned(),
        items,
        selected_index,
    })
}

pub fn compute_folder_snapshot(dir: &Path) -> Result<Vec<(String, u64, u64)>, String> {
    let entries = fs::read_dir(dir).map_err(|e| format!("Klasör okunamadı: {}", e))?;
    let mut out = Vec::new();
    for entry in entries.flatten() {
        let path = entry.path();
        if !path.is_file() || classify_extension(&path).is_none() {
            continue;
        }
        let Ok(meta) = entry.metadata() else {
            continue;
        };
        let modified_ms = meta
            .modified()
            .ok()
            .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
            .map(|d| d.as_millis() as u64)
            .unwrap_or(0);
        let name = entry.file_name().to_string_lossy().into_owned();
        out.push((name, meta.len(), modified_ms));
    }
    out.sort_by(|a, b| a.0.cmp(&b.0));
    Ok(out)
}

pub fn sort_items(items: &mut [MediaItem], sort: &str) {
    match sort {
        "date_desc" => items.sort_by(|a, b| {
            b.modified_ms
                .cmp(&a.modified_ms)
                .then_with(|| natord::compare_ignore_case(&a.name, &b.name))
        }),
        "date_asc" => items.sort_by(|a, b| {
            a.modified_ms
                .cmp(&b.modified_ms)
                .then_with(|| natord::compare_ignore_case(&a.name, &b.name))
        }),
        "size_desc" => items.sort_by(|a, b| {
            b.size
                .cmp(&a.size)
                .then_with(|| natord::compare_ignore_case(&a.name, &b.name))
        }),
        _ => items.sort_by(|a, b| natord::compare_ignore_case(&a.name, &b.name)),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn byte_range_caps_open_ended_requests() {
        let max_chunk = 2 * 1024 * 1024;
        let file_len = 50 * 1024 * 1024;
        assert_eq!(
            parse_byte_range("bytes=0-", file_len, max_chunk),
            Some((0, max_chunk - 1))
        );
        assert_eq!(
            parse_byte_range("bytes=1024-", file_len, max_chunk),
            Some((1024, 1024 + max_chunk - 1))
        );
    }

    #[test]
    fn byte_range_respects_explicit_small_and_suffix_ranges() {
        let max_chunk = 2 * 1024 * 1024;
        assert_eq!(parse_byte_range("bytes=10-99", 1000, max_chunk), Some((10, 99)));
        assert_eq!(parse_byte_range("bytes=-200", 1000, max_chunk), Some((800, 999)));
        assert_eq!(parse_byte_range("bytes=1200-", 1000, max_chunk), None);
        assert_eq!(parse_byte_range("bytes=50-10", 1000, max_chunk), None);
    }

    #[test]
    fn supported_extensions_match_images_and_videos() {
        assert_eq!(
            classify_extension(Path::new("foto.JPG")),
            Some((MediaKind::Image, "jpg".to_string()))
        );
        assert_eq!(
            classify_extension(Path::new("klip.mp4")),
            Some((MediaKind::Video, "mp4".to_string()))
        );
        assert!(!is_supported_media(Path::new("belge.pdf")));
    }

    #[test]
    fn natural_sort_orders_numbers_humanly() {
        let mut items = vec![
            MediaItem {
                path: "img10.jpg".into(),
                name: "img10.jpg".into(),
                ext: "jpg".into(),
                kind: MediaKind::Image,
                size: 10,
                modified_ms: 1,
                width: None,
                height: None,
            },
            MediaItem {
                path: "img2.jpg".into(),
                name: "img2.jpg".into(),
                ext: "jpg".into(),
                kind: MediaKind::Image,
                size: 10,
                modified_ms: 1,
                width: None,
                height: None,
            },
            MediaItem {
                path: "img1.jpg".into(),
                name: "img1.jpg".into(),
                ext: "jpg".into(),
                kind: MediaKind::Image,
                size: 10,
                modified_ms: 1,
                width: None,
                height: None,
            },
        ];
        sort_items(&mut items, "name");
        let names: Vec<_> = items.iter().map(|i| i.name.as_str()).collect();
        assert_eq!(names, vec!["img1.jpg", "img2.jpg", "img10.jpg"]);
    }

    #[test]
    fn allowed_roots_containment_blocks_outside_files() {
        let roots = AllowedRoots::new();
        let temp = std::env::temp_dir();
        let allowed_dir = temp.join("mercek_unit_test_allowed");
        let outside_dir = temp.join("mercek_unit_test_outside");
        let _ = fs::create_dir_all(&allowed_dir);
        let _ = fs::create_dir_all(&outside_dir);
        let in_file = allowed_dir.join("a.png");
        let out_file = outside_dir.join("b.png");
        let _ = fs::write(&in_file, b"png");
        let _ = fs::write(&out_file, b"png");

        roots.authorize_dir(&allowed_dir).unwrap();
        assert!(roots.is_path_allowed(&in_file));
        assert!(!roots.is_path_allowed(&out_file));
        assert!(roots.is_dir_allowed(&allowed_dir));
        assert!(!roots.is_dir_allowed(&outside_dir));

        let snap = compute_folder_snapshot(&allowed_dir).unwrap();
        assert_eq!(snap.len(), 1);
        assert_eq!(snap[0].0, "a.png");
        assert_eq!(snap[0].1, 3);

        let _ = fs::remove_dir_all(&allowed_dir);
        let _ = fs::remove_dir_all(&outside_dir);
    }
}
