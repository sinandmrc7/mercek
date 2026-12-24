use sha2::{Digest, Sha256};
use std::fs;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{SocketAddr, TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager};

const IPC_TIMEOUT: Duration = Duration::from_millis(250);

fn lock_file_path() -> PathBuf {
    #[cfg(windows)]
    let base = std::env::var_os("LOCALAPPDATA")
        .filter(|v| !v.is_empty())
        .map(PathBuf::from)
        .unwrap_or_else(std::env::temp_dir);

    #[cfg(not(windows))]
    let base = std::env::var_os("XDG_RUNTIME_DIR")
        .filter(|v| !v.is_empty())
        .map(PathBuf::from)
        .or_else(|| {
            std::env::var_os("XDG_CACHE_HOME")
                .filter(|v| !v.is_empty())
                .map(PathBuf::from)
        })
        .or_else(|| {
            std::env::var_os("HOME")
                .filter(|v| !v.is_empty())
                .map(|h| PathBuf::from(h).join(".cache"))
        })
        .unwrap_or_else(std::env::temp_dir);

    base.join("mercek").join("instance.lock")
}

fn generate_nonce() -> String {
    let mut bytes = [0u8; 16];
    if getrandom::fill(&mut bytes).is_ok() {
        return bytes.iter().map(|b| format!("{:02x}", b)).collect();
    }
    let nanos = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let mut hasher = Sha256::new();
    hasher.update(std::process::id().to_le_bytes());
    hasher.update(nanos.to_le_bytes());
    let digest = hasher.finalize();
    digest[..16].iter().map(|b| format!("{:02x}", b)).collect()
}

fn read_lock_info(lock_path: &Path) -> Option<(u16, String)> {
    let content = fs::read_to_string(lock_path).ok()?;
    let mut lines = content.lines();
    let port: u16 = lines.next()?.trim().parse().ok()?;
    let nonce = lines.next()?.trim().to_string();
    if nonce.is_empty() {
        return None;
    }
    Some((port, nonce))
}

pub fn forward_to_port(port: u16, nonce: &str, target: Option<&str>) -> bool {
    let addr = SocketAddr::from(([127, 0, 0, 1], port));
    let Ok(mut stream) = TcpStream::connect_timeout(&addr, IPC_TIMEOUT) else {
        return false;
    };
    let _ = stream.set_read_timeout(Some(IPC_TIMEOUT));
    let _ = stream.set_write_timeout(Some(IPC_TIMEOUT));

    let clean_target = target.unwrap_or("").replace(['\r', '\n'], "");
    let payload = format!("{}\t{}\n", nonce, clean_target);
    if stream.write_all(payload.as_bytes()).is_err() {
        return false;
    }

    let mut ack = [0u8; 2];
    stream.read_exact(&mut ack).is_ok() && &ack == b"OK"
}

pub fn try_forward_to_existing(target: Option<&str>) -> bool {
    let lock_path = lock_file_path();
    let Some((port, nonce)) = read_lock_info(&lock_path) else {
        return false;
    };
    forward_to_port(port, &nonce, target)
}

/// Bu sürecin kilidini kaldırır; güncelleme sonrası açılan yeni süreç bağımsız başlar.
pub fn release_lock() {
    let _ = fs::remove_file(lock_file_path());
}

fn handle_ipc_client(stream: TcpStream, expected_nonce: &str, app_handle: &AppHandle) {
    let _ = stream.set_read_timeout(Some(IPC_TIMEOUT));
    let _ = stream.set_write_timeout(Some(IPC_TIMEOUT));

    let mut reader = BufReader::new(stream);
    let mut line = String::new();
    if reader.read_line(&mut line).is_err() {
        return;
    }

    let trimmed = line.trim_end_matches(['\r', '\n']);
    let Some((nonce, target)) = trimmed.split_once('\t') else {
        return;
    };
    if nonce != expected_nonce {
        return;
    }

    let mut stream = reader.into_inner();
    let _ = stream.write_all(b"OK");
    let _ = stream.flush();

    if let Some(win) = app_handle.get_webview_window("main") {
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
    }

    if !target.is_empty() {
        let _ = app_handle.emit("mercek://open-path", target.to_string());
    }
}

pub fn start_ipc_server(app_handle: AppHandle) {
    let Ok(listener) = TcpListener::bind("127.0.0.1:0") else {
        return;
    };
    let Ok(local_addr) = listener.local_addr() else {
        return;
    };

    let nonce = generate_nonce();
    let lock_path = lock_file_path();
    if let Some(parent) = lock_path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    let _ = fs::write(&lock_path, format!("{}\n{}\n", local_addr.port(), nonce));
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let _ = fs::set_permissions(&lock_path, fs::Permissions::from_mode(0o600));
    }

    std::thread::spawn(move || {
        for conn in listener.incoming().flatten() {
            handle_ipc_client(conn, &nonce, &app_handle);
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ipc_roundtrip_accepts_valid_nonce_and_rejects_invalid() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        let expected_nonce = "abc123nonce";

        let handle = std::thread::spawn(move || {
            for conn in listener.incoming().take(2).flatten() {
                let mut reader = BufReader::new(conn);
                let mut line = String::new();
                reader.read_line(&mut line).unwrap();
                let (nonce, target) = line.trim_end_matches(['\r', '\n']).split_once('\t').unwrap();
                if nonce == expected_nonce {
                    let mut s = reader.into_inner();
                    let _ = s.write_all(b"OK");
                    assert_eq!(target, r"C:\Resimler\test.jpg");
                }
            }
        });

        assert!(!forward_to_port(port, "wrong-nonce", Some(r"C:\Resimler\test.jpg")));
        assert!(forward_to_port(port, expected_nonce, Some(r"C:\Resimler\test.jpg")));
        handle.join().unwrap();
    }
}
