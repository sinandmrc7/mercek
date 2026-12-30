//! Uygulama içi güncelleme.
//!
//! Yeni bir crate eklemeden, işletim sisteminin kendi `curl` ve `tar` araçlarıyla çalışır:
//! GitHub'daki son sürüm okunur, paket HTTPS ile indirilir, `SHA256SUMS.txt` ile doğrulanır
//! ve çalışan dosya yerinde değiştirilir. Arayüzden adres kabul edilmez; adres her seferinde
//! burada GitHub'dan yeniden okunur.

use serde::Serialize;
use sha2::{Digest, Sha256};
use std::fs;
use std::io::Read;
use std::path::{Path, PathBuf};
use std::process::Stdio;
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;
use tauri::{AppHandle, Emitter};

const RELEASE_API: &str = "https://api.github.com/repos/sinandmrc7/mercek/releases/latest";
const RELEASE_PAGE: &str = "https://github.com/sinandmrc7/mercek/releases/latest";
const DOWNLOAD_PREFIX: &str = "https://github.com/sinandmrc7/mercek/releases/download/";
const SUMS_NAME: &str = "SHA256SUMS.txt";
/// Güncelleme sonrası yeniden başlatılan sürüme verilen işaret.
pub const AFTER_UPDATE_FLAG: &str = "--after-update";

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x08000000;

static INSTALLING: AtomicBool = AtomicBool::new(false);

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInfo {
    pub current: String,
    pub latest: String,
    pub available: bool,
    /// Bu kurulum yerinde güncellenebiliyor mu (`false` ise indirme sayfası açılır).
    pub can_install: bool,
    pub size: u64,
    pub notes: String,
    pub page_url: String,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct UpdateProgress {
    percent: f64,
    stage: &'static str,
}

#[derive(Debug, Clone, PartialEq)]
struct Asset {
    name: String,
    url: String,
    size: u64,
}

#[derive(Debug, Clone)]
struct Release {
    version: String,
    notes: String,
    assets: Vec<Asset>,
}

fn parse_version(raw: &str) -> Option<(u32, u32, u32)> {
    let core = raw.trim().trim_start_matches(['v', 'V']);
    let mut parts = core.split('.');
    let version = (
        parts.next()?.parse().ok()?,
        parts.next()?.parse().ok()?,
        parts.next()?.parse().ok()?,
    );
    parts.next().is_none().then_some(version)
}

fn is_newer(latest: &str, current: &str) -> bool {
    match (parse_version(latest), parse_version(current)) {
        (Some(l), Some(c)) => l > c,
        _ => false,
    }
}

fn parse_release(body: &[u8]) -> Option<Release> {
    let json: serde_json::Value = serde_json::from_slice(body).ok()?;
    let tag = json.get("tag_name")?.as_str()?;
    parse_version(tag)?;
    let assets = json
        .get("assets")?
        .as_array()?
        .iter()
        .filter_map(|a| {
            Some(Asset {
                name: a.get("name")?.as_str()?.to_string(),
                url: a.get("browser_download_url")?.as_str()?.to_string(),
                size: a.get("size")?.as_u64()?,
            })
        })
        .filter(|a| a.url.starts_with(DOWNLOAD_PREFIX))
        .collect();
    Some(Release {
        version: tag.trim_start_matches(['v', 'V']).to_string(),
        notes: json
            .get("body")
            .and_then(|b| b.as_str())
            .map(extract_notes)
            .unwrap_or_default(),
        assets,
    })
}

/// Sürüm notundan yalnız "What's New" bölümünü alır; indirme talimatları uygulamada gereksiz.
fn extract_notes(body: &str) -> String {
    let start = body.find("### What's New").map(|i| {
        let rest = &body[i..];
        i + rest.find('\n').map_or(rest.len(), |n| n + 1)
    });
    let section = match start {
        Some(i) => &body[i..],
        None => body,
    };
    let end = section
        .find("\n### Downloads")
        .or_else(|| section.find("\n## "))
        .unwrap_or(section.len());
    section[..end].trim().chars().take(4000).collect()
}

fn expected_hash(sums: &str, file_name: &str) -> Option<String> {
    sums.lines().find_map(|line| {
        let (hash, name) = line.trim().split_once(char::is_whitespace)?;
        let matches = name.trim_start().trim_start_matches('*') == file_name;
        (matches && hash.len() == 64 && hash.chars().all(|c| c.is_ascii_hexdigit()))
            .then(|| hash.to_ascii_lowercase())
    })
}

fn file_sha256(path: &Path) -> std::io::Result<String> {
    let mut file = fs::File::open(path)?;
    let mut hasher = Sha256::new();
    let mut buf = vec![0u8; 256 * 1024];
    loop {
        let n = file.read(&mut buf)?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(hasher.finalize().iter().map(|b| format!("{:02x}", b)).collect())
}

/// Yerinde değiştirilecek dosya: Windows'ta çalışan `.exe`, Linux'ta AppImage.
/// `.deb` kurulumları paket yöneticisine ait olduğundan `None` döner.
fn install_target() -> Option<PathBuf> {
    #[cfg(windows)]
    {
        std::env::current_exe().ok()
    }
    #[cfg(target_os = "linux")]
    {
        std::env::var_os("APPIMAGE")
            .filter(|v| !v.is_empty())
            .map(PathBuf::from)
            .filter(|p| p.is_file())
    }
    #[cfg(not(any(windows, target_os = "linux")))]
    {
        None
    }
}

fn asset_suffix() -> &'static str {
    if cfg!(windows) {
        "-windows-x64-portable.zip"
    } else {
        "-linux-x86_64.AppImage"
    }
}

fn pick_asset(release: &Release, suffix: &str) -> Option<Asset> {
    release.assets.iter().find(|a| a.name.ends_with(suffix)).cloned()
}

fn system_tool(name: &str) -> PathBuf {
    #[cfg(windows)]
    {
        let root = std::env::var_os("SystemRoot")
            .map(PathBuf::from)
            .unwrap_or_else(|| PathBuf::from(r"C:\Windows"));
        root.join("System32").join(format!("{}.exe", name))
    }
    #[cfg(not(windows))]
    {
        PathBuf::from(name)
    }
}

fn curl_command(url: &str, max_secs: u32) -> tokio::process::Command {
    let mut cmd = tokio::process::Command::new(system_tool("curl"));
    cmd.args([
        "-fsSL",
        "--proto",
        "=https",
        "--proto-redir",
        "=https",
        "--connect-timeout",
        "10",
        "--max-time",
    ])
    .arg(max_secs.to_string())
    .args(["-A", "Mercek-Updater"])
    .arg(url)
    .stdin(Stdio::null())
    .stderr(Stdio::null())
    .kill_on_drop(true);
    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);
    cmd
}

async fn fetch_bytes(url: &str) -> Result<Vec<u8>, String> {
    let out = curl_command(url, 20)
        .output()
        .await
        .map_err(|_| "network".to_string())?;
    if out.status.success() && !out.stdout.is_empty() {
        Ok(out.stdout)
    } else {
        Err("network".to_string())
    }
}

async fn fetch_release() -> Result<Release, String> {
    let body = fetch_bytes(RELEASE_API).await?;
    parse_release(&body).ok_or_else(|| "network".to_string())
}

pub async fn check(current: &str) -> Result<UpdateInfo, String> {
    let release = fetch_release().await?;
    let asset = pick_asset(&release, asset_suffix());
    Ok(UpdateInfo {
        current: current.to_string(),
        available: is_newer(&release.version, current),
        can_install: asset.is_some() && install_target().is_some(),
        size: asset.map(|a| a.size).unwrap_or(0),
        latest: release.version,
        notes: release.notes,
        page_url: RELEASE_PAGE.to_string(),
    })
}

struct InstallGuard;

impl Drop for InstallGuard {
    fn drop(&mut self) {
        INSTALLING.store(false, Ordering::SeqCst);
    }
}

struct StagingDir(PathBuf);

impl Drop for StagingDir {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

fn emit(app: &AppHandle, percent: f64, stage: &'static str) {
    let _ = app.emit("mercek://update-progress", UpdateProgress { percent, stage });
}

async fn download(app: &AppHandle, asset: &Asset, dest: &Path) -> Result<(), String> {
    let mut child = curl_command(&asset.url, 900)
        .arg("-o")
        .arg(dest)
        .stdout(Stdio::null())
        .spawn()
        .map_err(|_| "network".to_string())?;
    let total = asset.size.max(1) as f64;
    loop {
        match tokio::time::timeout(Duration::from_millis(120), child.wait()).await {
            Ok(Ok(status)) if status.success() => return Ok(()),
            Ok(_) => return Err("network".to_string()),
            Err(_) => {
                let got = fs::metadata(dest).map(|m| m.len()).unwrap_or(0) as f64;
                emit(app, (got / total * 100.0).min(99.0), "download");
            }
        }
    }
}

/// İndirilen paketten çalıştırılabilir dosyayı hazırlar.
async fn unpack(package: &Path, staging: &Path) -> Result<PathBuf, String> {
    #[cfg(windows)]
    {
        let mut cmd = tokio::process::Command::new(system_tool("tar"));
        cmd.arg("-xf")
            .arg(package)
            .arg("-C")
            .arg(staging)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .creation_flags(CREATE_NO_WINDOW);
        let ok = cmd.status().await.is_ok_and(|s| s.success());
        let exe = staging.join("mercek.exe");
        if ok && has_magic(&exe, b"MZ") {
            Ok(exe)
        } else {
            Err("package".to_string())
        }
    }
    #[cfg(not(windows))]
    {
        let _ = staging;
        if !has_magic(package, b"\x7fELF") {
            return Err("package".to_string());
        }
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            fs::set_permissions(package, fs::Permissions::from_mode(0o755))
                .map_err(|_| "readonly".to_string())?;
        }
        Ok(package.to_path_buf())
    }
}

fn has_magic(path: &Path, magic: &[u8]) -> bool {
    let mut head = vec![0u8; magic.len()];
    fs::File::open(path)
        .and_then(|mut f| f.read_exact(&mut head))
        .is_ok_and(|_| head == magic)
}

fn backup_path(target: &Path) -> PathBuf {
    let mut name = target.file_name().unwrap_or_default().to_os_string();
    name.push(".old");
    target.with_file_name(name)
}

/// Eski dosyayı kenara alıp yenisini koyar; yenisi konamazsa eskisini geri getirir.
/// Windows çalışan bir `.exe` dosyasının silinmesine izin vermez ama adını değiştirmeye verir.
fn swap_in_place(new_file: &Path, target: &Path) -> Result<(), String> {
    let backup = backup_path(target);
    let _ = fs::remove_file(&backup);
    fs::rename(target, &backup).map_err(|_| "readonly".to_string())?;
    if fs::rename(new_file, target).is_err() {
        let _ = fs::rename(&backup, target);
        return Err("readonly".to_string());
    }
    Ok(())
}

/// Paketle gelen FFmpeg dosyalarını `mercek.exe` yanındaki klasöre koyar.
#[cfg(windows)]
fn install_bundled_ffmpeg(staging: &Path, target: &Path) -> Result<(), String> {
    let source = staging.join(crate::tools::BUNDLED_DIR);
    let Ok(entries) = fs::read_dir(&source) else {
        return Ok(());
    };
    let dest = target.with_file_name(crate::tools::BUNDLED_DIR);
    fs::create_dir_all(&dest).map_err(|_| "readonly".to_string())?;
    for entry in entries.flatten() {
        let file = dest.join(entry.file_name());
        if file.exists() {
            swap_in_place(&entry.path(), &file)?;
        } else {
            fs::rename(entry.path(), &file).map_err(|_| "readonly".to_string())?;
        }
    }
    Ok(())
}

/// Bu kurulumda önceki güncellemeden kalabilecek yedekler.
fn leftover_backups(target: &Path) -> Vec<PathBuf> {
    let mut found = vec![backup_path(target)];
    if let Ok(entries) = fs::read_dir(target.with_file_name(crate::tools::BUNDLED_DIR)) {
        found.extend(
            entries
                .flatten()
                .map(|e| e.path())
                .filter(|p| p.extension().is_some_and(|e| e == "old")),
        );
    }
    found.retain(|p| p.is_file());
    found
}

/// Kurulum sihirbazıyla kurulduysa Windows'un "Yüklü uygulamalar" listesindeki sürümü tazeler.
#[cfg(windows)]
fn sync_uninstall_version(target: &Path, version: &str) {
    use std::os::windows::process::CommandExt;
    const KEY: &str = r"HKCU\Software\Microsoft\Windows\CurrentVersion\Uninstall\Mercek";
    let Some(dir) = target.parent().map(|d| d.to_string_lossy().to_lowercase()) else {
        return;
    };
    let reg = system_tool("reg");
    let owns_install = std::process::Command::new(&reg)
        .args(["query", KEY, "/v", "InstallLocation"])
        .creation_flags(CREATE_NO_WINDOW)
        .output()
        .is_ok_and(|o| {
            o.status.success()
                && String::from_utf8_lossy(&o.stdout).lines().any(|line| {
                    line.split_once("REG_SZ")
                        .is_some_and(|(_, v)| v.trim().trim_matches('"').to_lowercase() == dir)
                })
        });
    if owns_install {
        let _ = std::process::Command::new(&reg)
            .args(["add", KEY, "/v", "DisplayVersion", "/t", "REG_SZ", "/d", version, "/f"])
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .creation_flags(CREATE_NO_WINDOW)
            .status();
    }
}

/// Son sürümü indirir, doğrular ve yerine koyar. Başarılıysa yeniden başlatılacak dosyayı döner.
pub async fn install(app: &AppHandle, current: &str) -> Result<PathBuf, String> {
    if INSTALLING.swap(true, Ordering::SeqCst) {
        return Err("busy".to_string());
    }
    let _guard = InstallGuard;

    let target = install_target().ok_or_else(|| "unsupported".to_string())?;
    let release = fetch_release().await?;
    if !is_newer(&release.version, current) {
        return Err("uptodate".to_string());
    }
    let asset = pick_asset(&release, asset_suffix()).ok_or_else(|| "unsupported".to_string())?;
    let sums_asset = pick_asset(&release, SUMS_NAME).ok_or_else(|| "checksum".to_string())?;

    // Aynı diskte hazırlanır ki son adım tek bir yeniden adlandırma olsun.
    let parent = target.parent().ok_or_else(|| "readonly".to_string())?;
    let staging = StagingDir(parent.join(format!(".mercek-update-{}", std::process::id())));
    fs::create_dir_all(&staging.0).map_err(|_| "readonly".to_string())?;

    emit(app, 0.0, "download");
    let sums = String::from_utf8(fetch_bytes(&sums_asset.url).await?)
        .map_err(|_| "checksum".to_string())?;
    let wanted = expected_hash(&sums, &asset.name).ok_or_else(|| "checksum".to_string())?;

    let package = staging.0.join("package");
    download(app, &asset, &package).await?;

    emit(app, 100.0, "verify");
    let hash_path = package.clone();
    let actual = tokio::task::spawn_blocking(move || file_sha256(&hash_path))
        .await
        .ok()
        .and_then(Result::ok)
        .ok_or_else(|| "checksum".to_string())?;
    if actual != wanted {
        return Err("checksum".to_string());
    }

    let new_file = unpack(&package, &staging.0).await?;
    emit(app, 100.0, "install");
    // Önce FFmpeg: burada bir sorun çıkarsa çalışan sürüm yerinde kalır.
    #[cfg(windows)]
    install_bundled_ffmpeg(&staging.0, &target)?;
    swap_in_place(&new_file, &target)?;
    #[cfg(windows)]
    sync_uninstall_version(&target, &release.version);
    Ok(target)
}

/// Yeni sürümü, varsa aynı dosya açık olacak biçimde başlatır.
pub fn relaunch(target: &Path, reopen: Option<&str>) -> Result<(), String> {
    let mut cmd = std::process::Command::new(target);
    cmd.arg(AFTER_UPDATE_FLAG);
    if let Some(path) = reopen.filter(|p| !p.is_empty() && !p.starts_with('-')) {
        cmd.arg(path);
    }
    cmd.stdin(Stdio::null()).stdout(Stdio::null()).stderr(Stdio::null());
    cmd.spawn().map(|_| ()).map_err(|_| "restart".to_string())
}

/// Önceki güncellemeden kalan yedeği siler. Eski süreç kapanana kadar kısa süre dener.
pub fn cleanup_after_update() {
    let Some(target) = install_target() else {
        return;
    };
    let mut backups = leftover_backups(&target);
    if backups.is_empty() {
        return;
    }
    std::thread::spawn(move || {
        for _ in 0..20 {
            backups.retain(|p| fs::remove_file(p).is_err());
            if backups.is_empty() {
                return;
            }
            std::thread::sleep(Duration::from_millis(500));
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn versions_compare_numerically() {
        assert!(is_newer("v0.10.0", "0.9.9"));
        assert!(is_newer("0.4.0", "0.3.0"));
        assert!(!is_newer("0.3.0", "0.3.0"));
        assert!(!is_newer("0.2.9", "0.3.0"));
        assert!(!is_newer("nightly", "0.3.0"));
        assert!(!is_newer("1.0.0-beta", "0.3.0"));
    }

    #[test]
    fn release_json_keeps_only_own_https_assets() {
        let body = br#"{
          "tag_name": "v0.4.0",
          "body": "Mercek\n### What's New\n- Updater\n\n### Downloads\n- zip",
          "assets": [
            {"name":"Mercek-v0.4.0-windows-x64-portable.zip","size":10,
             "browser_download_url":"https://github.com/sinandmrc7/mercek/releases/download/v0.4.0/a.zip"},
            {"name":"evil-windows-x64-portable.zip","size":10,
             "browser_download_url":"https://example.com/evil.zip"}
          ]
        }"#;
        let release = parse_release(body).unwrap();
        assert_eq!(release.version, "0.4.0");
        assert_eq!(release.notes, "- Updater");
        assert_eq!(release.assets.len(), 1);
        assert!(pick_asset(&release, "-windows-x64-portable.zip").is_some());
        assert!(pick_asset(&release, "-linux-x86_64.AppImage").is_none());
    }

    #[test]
    fn checksum_line_must_match_exact_file_name() {
        let a = "a".repeat(64);
        let sums = format!("{a}  Mercek.zip\n{}  Mercek.zip.sig\n", "b".repeat(64));
        assert_eq!(expected_hash(&sums, "Mercek.zip"), Some(a));
        assert_eq!(expected_hash(&sums, "cek.zip"), None);
        assert_eq!(expected_hash("abc  Mercek.zip", "Mercek.zip"), None);
    }

    #[test]
    fn swap_replaces_file_and_rolls_back_on_failure() {
        let dir = std::env::temp_dir().join("mercek_test_updater_swap");
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        let target = dir.join("mercek.exe");
        let fresh = dir.join("fresh.exe");
        fs::write(&target, b"old").unwrap();
        fs::write(&fresh, b"new").unwrap();

        swap_in_place(&fresh, &target).unwrap();
        assert_eq!(fs::read(&target).unwrap(), b"new");
        assert_eq!(fs::read(backup_path(&target)).unwrap(), b"old");

        assert!(swap_in_place(&dir.join("missing.exe"), &target).is_err());
        assert_eq!(fs::read(&target).unwrap(), b"new");
        let _ = fs::remove_dir_all(&dir);
    }

    #[cfg(windows)]
    #[test]
    fn update_package_brings_ffmpeg_along() {
        let root = std::env::temp_dir().join("mercek_test_updater_ffmpeg");
        let _ = fs::remove_dir_all(&root);
        let (pack, staging, app) = (root.join("pack"), root.join("staging"), root.join("app"));
        for dir in [pack.join("ffmpeg"), staging.clone(), app.clone()] {
            fs::create_dir_all(dir).unwrap();
        }
        fs::write(pack.join("mercek.exe"), b"MZ new").unwrap();
        fs::write(pack.join("ffmpeg/ffmpeg.exe"), b"MZ ffmpeg").unwrap();
        let package = root.join("package.zip");
        let zipped = std::process::Command::new(system_tool("tar"))
            .args(["-a", "-cf"])
            .arg(&package)
            .arg("-C")
            .arg(&pack)
            .args(["mercek.exe", "ffmpeg"])
            .status()
            .unwrap();
        assert!(zipped.success());
        let rt = tokio::runtime::Runtime::new().unwrap();
        let target = app.join("mercek.exe");
        fs::write(&target, b"old").unwrap();

        // İlk turda klasör yok, ikincide eskisinin yerine geçer ve yedeği temizlenebilir kalır.
        for backups in [0, 1] {
            let exe = rt.block_on(unpack(&package, &staging)).unwrap();
            assert_eq!(fs::read(&exe).unwrap(), b"MZ new");
            install_bundled_ffmpeg(&staging, &target).unwrap();
            assert_eq!(fs::read(app.join("ffmpeg/ffmpeg.exe")).unwrap(), b"MZ ffmpeg");
            assert_eq!(leftover_backups(&target).len(), backups);
        }
        let _ = fs::remove_dir_all(&root);
    }
}
