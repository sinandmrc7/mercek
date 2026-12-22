# Security Policy

## Supported Versions

| Version | Supported |
| :--- | :--- |
| `0.3.x` | Yes |
| `< 0.3.0` | No |

Security fixes are shipped on the latest `0.3.x` release line.

## Reporting a Vulnerability

Please **do not** report security vulnerabilities through public GitHub issues.

Use GitHub Private Vulnerability Reporting instead:
- https://github.com/sinandmrc7/mercek/security/advisories/new

Include as much detail as helpful:
- Mercek version and operating system (Windows 11 or Linux distribution + Wayland/X11)
- Steps to reproduce or a minimal proof of concept
- Impact assessment (what an attacker could read, modify, or execute)

You should receive an acknowledgment as soon as the maintainer reviews the advisory. Please allow reasonable time for a fix and release before public disclosure.

## Security Scope

Areas of primary interest for Mercek:
- **Path containment (`src-tauri/src/media.rs`):** Bypassing `AllowedRoots` or extension allowlists on `/media`, `/thumb`, rename, trash, move/copy, or export source paths.
- **Single-instance IPC (`src-tauri/src/single_instance.rs`):** Local loopback TCP protocol authentication, lockfile permissions, and argument handling.
- **External command invocation (`src-tauri/src/editor.rs`, `thumbs.rs`, `lib.rs`):** Argument/command injection or unsafe handling of `ffmpeg`, `ffprobe`, clipboard helpers, or file-manager reveal calls.
- **WebView isolation (`src-tauri/tauri.conf.json`):** CSP bypasses, XSS, or unintended IPC command exposure.
- **Windows installer & registry (`src-tauri/windows/hooks.nsh`, `default_apps.rs`):** Unsafe `HKCU` registration or path quoting issues.
