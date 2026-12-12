use serde::Serialize;

const EXTENSIONS: &[&str] = &[
    ".jpg", ".jpeg", ".png", ".webp", ".gif", ".bmp", ".avif", ".svg", ".ico", ".jfif", ".mp4",
    ".webm", ".mov", ".m4v", ".mkv", ".ogv",
];

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct DefaultAppStatus {
    pub supported: bool,
    pub registered: bool,
}

fn escape_reg_str(s: &str) -> String {
    s.replace('\\', "\\\\").replace('"', "\\\"")
}

pub fn build_register_reg_script(exe_path: &str) -> String {
    let escaped = escape_reg_str(exe_path);
    let cmd_val = format!("\\\"{}\\\" \\\"%1\\\"", escaped);
    let icon_val = format!("\\\"{}\\\",0", escaped);

    let mut lines = vec![
        "Windows Registry Editor Version 5.00".to_string(),
        String::new(),
        r"[HKEY_CURRENT_USER\Software\Classes\Mercek.Media]".to_string(),
        r#"@="Mercek Medya Dosyasi""#.to_string(),
        String::new(),
        r"[HKEY_CURRENT_USER\Software\Classes\Mercek.Media\DefaultIcon]".to_string(),
        format!(r#"@="{}""#, icon_val),
        String::new(),
        r"[HKEY_CURRENT_USER\Software\Classes\Mercek.Media\shell\open\command]".to_string(),
        format!(r#"@="{}""#, cmd_val),
        String::new(),
        r"[HKEY_CURRENT_USER\Software\Classes\Applications\mercek.exe]".to_string(),
        r#""FriendlyAppName"="Mercek""#.to_string(),
        String::new(),
        r"[HKEY_CURRENT_USER\Software\Classes\Applications\mercek.exe\shell\open\command]"
            .to_string(),
        format!(r#"@="{}""#, cmd_val),
        String::new(),
        r"[HKEY_CURRENT_USER\Software\Classes\Applications\mercek.exe\SupportedTypes]".to_string(),
    ];

    for ext in EXTENSIONS {
        lines.push(format!(r#""{}"="""#, ext));
    }

    lines.extend([
        String::new(),
        r"[HKEY_CURRENT_USER\Software\Mercek\Capabilities]".to_string(),
        r#""ApplicationName"="Mercek""#.to_string(),
        r#""ApplicationDescription"="Ayni klasordeki fotograf ve videolari ok tuslariyla akici acan modern galeri oynaticisi""#.to_string(),
        String::new(),
        r"[HKEY_CURRENT_USER\Software\Mercek\Capabilities\FileAssociations]".to_string(),
    ]);

    for ext in EXTENSIONS {
        lines.push(format!(r#""{}"="Mercek.Media""#, ext));
    }

    for ext in EXTENSIONS {
        lines.push(String::new());
        lines.push(format!(
            r"[HKEY_CURRENT_USER\Software\Classes\{}\OpenWithProgids]",
            ext
        ));
        lines.push(r#""Mercek.Media"="""#.to_string());
    }

    lines.extend([
        String::new(),
        r"[HKEY_CURRENT_USER\Software\RegisteredApplications]".to_string(),
        r#""Mercek"="Software\\Mercek\\Capabilities""#.to_string(),
        String::new(),
    ]);

    lines.join("\r\n")
}

#[cfg(windows)]
mod win_impl {
    use super::{build_register_reg_script, DefaultAppStatus, EXTENSIONS};
    use crate::media::strip_verbatim_prefix;
    use std::fs;
    use std::os::windows::process::CommandExt;
    use std::path::Path;
    use std::process::{Command, Stdio};

    const CREATE_NO_WINDOW: u32 = 0x08000000;
    const SHCNE_ASSOCCHANGED: i32 = 0x0800_0000;

    #[link(name = "shell32")]
    extern "system" {
        fn SHChangeNotify(
            w_event_id: i32,
            u_flags: u32,
            dw_item1: *const std::ffi::c_void,
            dw_item2: *const std::ffi::c_void,
        );
    }

    fn notify_shell_assoc_changed() {
        unsafe {
            SHChangeNotify(SHCNE_ASSOCCHANGED, 0, std::ptr::null(), std::ptr::null());
        }
    }

    fn encode_utf16le_bom(text: &str) -> Vec<u8> {
        let mut bytes = Vec::with_capacity(2 + text.len() * 2);
        bytes.extend_from_slice(&[0xFF, 0xFE]);
        for unit in text.encode_utf16() {
            bytes.extend_from_slice(&unit.to_le_bytes());
        }
        bytes
    }

    fn reg_cmd(args: &[&str]) -> std::io::Result<std::process::Output> {
        Command::new("reg.exe")
            .args(args)
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::piped())
            .creation_flags(CREATE_NO_WINDOW)
            .output()
    }

    pub fn get_status() -> DefaultAppStatus {
        let registered = reg_cmd(&["query", r"HKCU\Software\RegisteredApplications", "/v", "Mercek"])
            .is_ok_and(|o| o.status.success());
        DefaultAppStatus {
            supported: true,
            registered,
        }
    }

    pub fn register_and_open_settings() -> Result<String, String> {
        let raw_exe = std::env::current_exe()
            .map_err(|e| format!("Uygulama yolu okunamadı: {}", e))?;
        let clean_exe = strip_verbatim_prefix(&raw_exe);
        let exe_str = clean_exe.to_string_lossy().into_owned();

        let reg_script = build_register_reg_script(&exe_str);
        let tmp_path = std::env::temp_dir().join(format!("mercek_assoc_{}.reg", std::process::id()));
        write_reg_file(&tmp_path, &reg_script)?;

        let tmp_str = tmp_path.to_string_lossy().into_owned();
        let import_res = reg_cmd(&["import", &tmp_str]);
        let _ = fs::remove_file(&tmp_path);

        match import_res {
            Ok(out) if out.status.success() => {}
            Ok(out) => {
                return Err(format!(
                    "Kayıt defteri yazılamadı: {}",
                    String::from_utf8_lossy(&out.stderr).trim()
                ));
            }
            Err(e) => return Err(format!("reg.exe çalıştırılamadı: {}", e)),
        }

        notify_shell_assoc_changed();

        Command::new("explorer.exe")
            .arg("ms-settings:defaultapps?registeredAppUser=Mercek")
            .stdin(Stdio::null())
            .stdout(Stdio::null())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|e| format!("Windows Varsayılan Uygulamalar açılamadı: {}", e))?;

        Ok(exe_str)
    }

    fn write_reg_file(path: &Path, content: &str) -> Result<(), String> {
        let bytes = encode_utf16le_bom(content);
        fs::write(path, bytes).map_err(|e| format!("Geçici kayıt dosyası yazılamadı: {}", e))
    }

    pub fn unregister() -> Result<(), String> {
        let _ = reg_cmd(&[
            "delete",
            r"HKCU\Software\RegisteredApplications",
            "/v",
            "Mercek",
            "/f",
        ]);
        let _ = reg_cmd(&["delete", r"HKCU\Software\Mercek", "/f"]);
        let _ = reg_cmd(&["delete", r"HKCU\Software\Classes\Mercek.Media", "/f"]);
        let _ = reg_cmd(&[
            "delete",
            r"HKCU\Software\Classes\Applications\mercek.exe",
            "/f",
        ]);
        for ext in EXTENSIONS {
            let key = format!(r"HKCU\Software\Classes\{}\OpenWithProgids", ext);
            let _ = reg_cmd(&["delete", &key, "/v", "Mercek.Media", "/f"]);
        }

        notify_shell_assoc_changed();
        Ok(())
    }
}

pub fn get_status() -> DefaultAppStatus {
    #[cfg(windows)]
    {
        win_impl::get_status()
    }
    #[cfg(not(windows))]
    {
        DefaultAppStatus {
            supported: false,
            registered: false,
        }
    }
}

pub fn register_and_open_settings() -> Result<String, String> {
    #[cfg(windows)]
    {
        win_impl::register_and_open_settings()
    }
    #[cfg(not(windows))]
    {
        Err("Bu özellik yalnızca Windows üzerinde destekleniyor".to_string())
    }
}

pub fn unregister() -> Result<(), String> {
    #[cfg(windows)]
    {
        win_impl::unregister()
    }
    #[cfg(not(windows))]
    {
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::{build_register_reg_script, EXTENSIONS};

    #[test]
    fn reg_script_escapes_exe_path_and_includes_all_extensions() {
        let script = build_register_reg_script(r"C:\Program Files\Mercek\mercek.exe");
        assert!(script.starts_with("Windows Registry Editor Version 5.00\r\n"));
        assert!(script.contains(r#"@="\"C:\\Program Files\\Mercek\\mercek.exe\" \"%1\"""#));
        assert!(script.contains(r#""Mercek"="Software\\Mercek\\Capabilities""#));
        for ext in EXTENSIONS {
            let entry = format!(r#""{}"="Mercek.Media""#, ext);
            assert!(script.contains(&entry), "missing extension {}", ext);
        }
    }
}
