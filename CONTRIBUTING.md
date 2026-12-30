# Contributing to Mercek

Thank you for helping improve Mercek! Contributions, bug reports, and focused pull requests are welcome.

## Prerequisites

- **All platforms:** [Rust](https://rustup.rs/) (stable) and [Node.js](https://nodejs.org/) 22+
- **Windows 11:** Microsoft Edge WebView2 Runtime (preinstalled on Windows 11)
- **Ubuntu / Debian:**
  ```bash
  sudo apt install libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf xdg-utils ffmpeg
  ```
- **Windows, once after cloning:** `powershell -ExecutionPolicy Bypass -File scripts/fetch-ffmpeg.ps1`. It downloads the FFmpeg build that ships with Mercek; the Windows build stops without it. The video tests use the `ffmpeg` on your `PATH`, so add `src-tauri/vendor/ffmpeg` there if you have none.

## Local Setup & Verification

```bash
git clone https://github.com/sinandmrc7/mercek.git
cd mercek
npm install
npm run tauri dev
```

Before opening a pull request, run these checks (works in Windows PowerShell 5.1, PowerShell 7+, and bash):

```powershell
npm run build
cargo test --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
```

## Guidelines

- **Design principles:** Keep the main media viewer stage clean and keyboard-first (no unnecessary permanent buttons), and maintain zero telemetry (no analytics, no crash reporting, and no network calls beyond the version check and user-requested updates).
- **Keep changes focused:** One clear fix or feature per pull request.
- **Documentation & localization:** Update `README.md`, `README.tr.md`, `docs/`, and `src/i18n.ts` when changing user-facing features or shortcuts.
- **Dependencies:** Avoid adding new crates or npm packages when standard APIs or existing dependencies suffice.

## License

By contributing to Mercek, you agree that your contributions will be licensed under the [GNU General Public License v3.0](LICENSE) (`GPL-3.0-only`).
