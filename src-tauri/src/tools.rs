//! FFmpeg ve ffprobe'u bulur. Önce PATH'e, sonra Windows'ta yaygın kurulum yerlerine bakılır;
//! uygulama FFmpeg'den önce açılmışsa ya da PATH eksikse de araç bulunur.
#[cfg(windows)]
use std::path::Path;
use std::path::PathBuf;
use std::sync::OnceLock;

pub fn ffmpeg() -> PathBuf {
    static FOUND: OnceLock<PathBuf> = OnceLock::new();
    cached(&FOUND, "ffmpeg")
}

pub fn ffprobe() -> PathBuf {
    static FOUND: OnceLock<PathBuf> = OnceLock::new();
    cached(&FOUND, "ffprobe")
}

/// Yalnız bulunan yol saklanır; araç sonradan kurulursa yeniden başlatmadan görülür.
fn cached(slot: &OnceLock<PathBuf>, name: &str) -> PathBuf {
    if let Some(path) = slot.get() {
        return path.clone();
    }
    let dirs = std::env::var_os("PATH")
        .map(|p| std::env::split_paths(&p).collect::<Vec<_>>())
        .unwrap_or_default();
    match find_in(dirs.into_iter().chain(common_dirs()), name) {
        Some(path) => slot.get_or_init(|| path).clone(),
        None => PathBuf::from(name),
    }
}

fn find_in(dirs: impl Iterator<Item = PathBuf>, name: &str) -> Option<PathBuf> {
    let file = format!("{}{}", name, std::env::consts::EXE_SUFFIX);
    dirs.filter(|d| d.is_absolute())
        .map(|d| d.join(&file))
        .find(|p| p.is_file())
}

#[cfg(windows)]
fn common_dirs() -> Vec<PathBuf> {
    let var = |key: &str| {
        std::env::var_os(key)
            .filter(|v| !v.is_empty())
            .map(PathBuf::from)
    };
    let mut dirs = Vec::new();
    if let Some(local) = var("LOCALAPPDATA") {
        let winget = local.join("Microsoft").join("WinGet");
        dirs.push(winget.join("Links"));
        for package in sub_dirs(&winget.join("Packages")) {
            let is_ffmpeg = package
                .file_name()
                .is_some_and(|n| n.to_string_lossy().to_ascii_lowercase().contains("ffmpeg"));
            if is_ffmpeg {
                dirs.extend(sub_dirs(&package).into_iter().map(|d| d.join("bin")));
            }
        }
    }
    if let Some(home) = var("USERPROFILE") {
        dirs.push(home.join("scoop").join("shims"));
    }
    if let Some(data) = var("ProgramData") {
        dirs.push(data.join("chocolatey").join("bin"));
    }
    if let Some(programs) = var("ProgramFiles") {
        dirs.push(programs.join("ffmpeg").join("bin"));
    }
    dirs
}

#[cfg(not(windows))]
fn common_dirs() -> Vec<PathBuf> {
    ["/usr/bin", "/usr/local/bin"].iter().map(PathBuf::from).collect()
}

#[cfg(windows)]
fn sub_dirs(dir: &Path) -> Vec<PathBuf> {
    std::fs::read_dir(dir)
        .map(|entries| entries.flatten().map(|e| e.path()).filter(|p| p.is_dir()).collect())
        .unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_tool_only_in_absolute_dirs_that_hold_it() {
        let dir = std::env::temp_dir().join(format!("mercek_tools_{}", std::process::id()));
        std::fs::create_dir_all(&dir).unwrap();
        let exe = dir.join(format!("ffmpeg{}", std::env::consts::EXE_SUFFIX));
        std::fs::write(&exe, b"x").unwrap();
        let dirs = || vec![PathBuf::from("."), dir.join("yok"), dir.clone()].into_iter();
        assert_eq!(find_in(dirs(), "ffmpeg"), Some(exe));
        assert_eq!(find_in(dirs(), "ffprobe"), None);
        let _ = std::fs::remove_dir_all(&dir);
    }
}
