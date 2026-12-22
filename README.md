<p align="center">
  <b>English</b> ·
  <a href="README.tr.md">Türkçe</a>
</p>

<img alt="Mercek — Native Windows 11 and Linux photo & video gallery with 2.5x optical loupe" src="docs/readme/cover.png" width="100%">

<h1 align="center">Mercek</h1>

<p align="center">
  <b>A fast, native photo &amp; video gallery, player, and crop/trim studio for Windows 11 and Linux.</b><br>
  Open any file from your file manager and glide through every photo and video in the folder with <kbd>←</kbd> <kbd>→</kbd>, <kbd>Space</kbd>, <kbd>C</kbd>, and <kbd>Z</kbd>.<br>
  Built with Rust, Tauri v2, WebView2 (Windows), and WebKitGTK (Linux).
</p>

<table align="center">
  <tr>
    <td align="center" width="25%"><h3>~12 MB</h3>single native binary (Win)<br><sub>Tauri v2 · Rust + WebView2 / WebKitGTK</sub></td>
    <td align="center" width="25%"><h3>Photos + Videos</h3>one continuous folder sequence<br><sub>10 image &amp; 6 video formats</sub></td>
    <td align="center" width="25%"><h3>Lossless Trim</h3>instant FFmpeg stream-copy<br><sub>plus crop &amp; format export</sub></td>
    <td align="center" width="25%"><h3>OS Integration</h3>Windows HKCU · Linux .desktop<br><sub>AppImage &amp; .deb with MIME types</sub></td>
  </tr>
</table>

<p align="center">
  <a href="https://github.com/sinandmrc7/mercek/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/sinandmrc7/mercek?label=release&labelColor=232326&color=3d3d44"></a>
  <a href="https://github.com/sinandmrc7/mercek/actions/workflows/ci.yml"><img alt="CI status" src="https://github.com/sinandmrc7/mercek/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Windows 11 x64" src="https://img.shields.io/badge/Windows_11-x64-3d3d44?labelColor=232326">
  <img alt="Linux x86_64 Beta" src="https://img.shields.io/badge/Linux-x86__64_(Beta)-3d3d44?labelColor=232326">
  <a href="LICENSE"><img alt="GPL-3.0 license" src="https://img.shields.io/badge/license-GPL--3.0-3d3d44?labelColor=232326"></a>
</p>

<p align="center">
  <a href="https://github.com/sinandmrc7/mercek/releases/latest"><img alt="Download for Windows" src="https://img.shields.io/badge/Download_for_Windows-232326?style=for-the-badge&logo=windows11&logoColor=white"></a>
  <a href="https://github.com/sinandmrc7/mercek/releases/latest"><img alt="Download for Linux (Beta)" src="https://img.shields.io/badge/Download_for_Linux_(Beta)-232326?style=for-the-badge&logo=linux&logoColor=white"></a>
  <a href="https://sinandmrc7.github.io/mercek/"><img alt="Project Website" src="https://img.shields.io/badge/Website-3d3d44?style=for-the-badge"></a>
</p>

> [!NOTE]
> **Unsigned binary notice:** Windows release executables are not signed with an EV code-signing certificate yet. Windows SmartScreen may show *"Windows protected your PC"* on first launch — click **More info → Run anyway**, or inspect the source and build locally with `Derle_ve_Ac.bat`.

> [!TIP]
> **Optional FFmpeg:** Photos and standard video playback work out of the box. Install FFmpeg (`winget install Gyan.FFmpeg` on Windows, `sudo apt install ffmpeg` on Debian/Ubuntu) to unlock video thumbnails, detailed `ffprobe` codec/FPS metadata, and in-app video trimming, cropping, and format export.

---

## Why Mercek?

Windows Photos makes browsing a mixed folder of screenshots, camera photos, and clips feel sluggish, splits editing into separate screens, and lacks a quiet, keyboard-first workflow. Mercek was built to replace that friction with one cohesive tool:

- **Mixed folders without mode switching:** Photos and videos stay in one natural-sorted sequence. Open a single file from File Explorer and step cleanly across the entire folder.
- **Instant single-instance handoff:** Double-clicking another file in Explorer passes the path to the running Mercek window over a local nonce-authenticated socket instead of spawning duplicate windows.
- **Quiet Achromatic Liquid Glass:** Translucent floating controls adapt subtly to the brightness of the active media, with a frameless Windows 11 titlebar and native window controls.
- **Built-in crop & trim studio:** Rotate, flip, crop photos or videos with a 3×3 rule-of-thirds overlay, trim clips with live progress, and export to modern formats without opening a heavy NLE.

---

## Features

### Gallery & Navigation
- **Unified folder scan** with natural numeric sorting (`img_2` before `img_10`), type filters (All / Photos / Videos), and instant grid search (`Ctrl+F`).
- **Grid view (`G`) & bottom filmstrip (`T`)** with cached disk thumbnails (`%LOCALAPPDATA%\mercek\thumbs`), **live folder watch** (notifies when new files arrive), and **recent 5 folders** history.
- **Session multi-select & batch actions:** Hover or `Ctrl`/`Shift`-click cards in Grid (`P` to pick in viewer, `Ctrl+A` to select all) to batch move, copy, trash, or open **2-Photo Compare (`K`)**.
- **Slideshow (`S`)**, always-on-top pin, native fullscreen (`F11`), inline safe rename (`F2`), Recycle Bin delete (`Delete`), and **Undo Delete (`Ctrl+Z`)**.

### Photo Viewer & Optical Loupe
- Smooth **zoom & pan**, quick fit-to-window (`F` / `0`) and 1:1 pixel inspection (`1`).
- Non-destructive preview transforms: rotate `90°` (`R` / `Shift+R`) and flip horizontally/vertically (`H` / `V`) before saving.
- **Optical Loupe (`Z` hold):** Inspect fine detail at `2.0×`–`6.0×` (scroll wheel adjusts magnification live) with precision crosshair ticks, live **`#HEX` pixel readout**, and left-click color copy.
- **2-Photo Compare (`K`):** Side-by-side or split-curtain comparison with synced zoom & pan, swap (`X`), mode toggle (`Tab`/`Space`), and inline delete per pane.
- **One-key clipboard copy (`Ctrl+C`)** for both photos and paused video frames.

### Video Player & Hover Frame Preview
- Custom async **`mercek://` range-streaming protocol** (2 MiB chunk-capped HTTP `206 Partial Content`) for smooth local scrubbing on large files.
- **VLC-style mouse-wheel volume (`±5%`):** Scroll over any video to adjust volume with a floating HUD (enabled by default; toggleable in the `⋯` menu).
- **Dynamic aspect-ratio scrub preview:** Hovering the timeline renders a crisp live frame thumbnail sized dynamically for portrait (`9:16`), square (`1:1`), or widescreen (`16:9`) videos.
- Frame-by-frame stepping (`,` / `.`), `±5s` jumps (`J` / `L` or `Shift+←` / `→`), loop toggle (`O`), playback speed control, and **Save Current Frame as PNG (`Shift+S`)**.

### Built-in Crop & Trim Studio (`C`)
- **Photo crop & export:** Interactive 8-handle 3×3 crop box with aspect presets (`Free`, `Original`, `16:9`, `9:16`, `4:3`, `1:1`, `4:5`), baked rotation/flips, and `Ctrl+Shift+S` Save As.
- **Video trimmer, spatial crop & mute:** Dual-handle 10-frame filmstrip timeline with `I` / `O` in-out shortcuts, optional **Remove Audio (`-an`)** toggle, lossless `-c copy` stream cutting, or automatic `libx264` / `libvpx-vp9` encoding with even-pixel crop rounding.
- **Live FFmpeg progress & cancel:** Real-time progress bar inside the editor dock and top-center status pill with one-click **Cancel**, keeping the video canvas visible throughout.

### Quiet Achromatic Liquid Glass
- **Adaptive floating controls:** Translucent surfaces respond to media luminance, keeping the stage clean while putting Zoom, Rotate, Crop, Copy, Save As, **Delete (`Trash`)**, and **Settings (`Ctrl+,`)** one click away.
- **In-app Settings (`Ctrl+,`):** Manage Windows Default Apps registration (with moved-folder detection), switch **live TR/EN interface language** (`auto`/`tr`/`en`), toggle mouse-wheel volume, and inspect FFmpeg availability with a one-click install command copy.
- **Bottom-left media metadata badge:** Displays `FORMAT · WIDTH × HEIGHT · SIZE` at a glance and opens the full Info drawer (`I`) with built-in zero-dependency **EXIF metadata** (JPEG/WebP camera, lens, ISO, shutter, aperture, date).

---

## Supported Formats

| Category | Extensions |
| :--- | :--- |
| **View Images** | `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.bmp`, `.avif`, `.svg`, `.ico`, `.jfif` |
| **View Videos** | `.mp4`, `.webm`, `.mov`, `.m4v`, `.mkv`, `.ogv` |
| **Export Images** | `.png`, `.jpg` / `.jpeg` / `.jfif`, `.webp`, `.bmp`, `.tiff` / `.tif`, `.gif`, `.ico` |
| **Export Videos** | `.mp4`, `.mov`, `.m4v`, `.mkv` (lossless copy or H.264/AAC), `.webm` (VP9/Opus), `.gif` (palette-optimized 15 fps) |

---

## Keyboard Shortcuts

| Context | Key | Action |
| :--- | :--- | :--- |
| **Navigation** | `←` / `→` | Previous / next item in folder |
| | `Home` / `End` | Jump to first / last item |
| | `G` / `T` / `I` | Toggle Grid / Filmstrip / Info drawer |
| | `Ctrl+F` | Search current folder (opens Grid) |
| | `Ctrl+O` / `Ctrl+Shift+O` | Open file / Open folder |
| | `F5` / `F11` | Refresh folder / Toggle fullscreen |
| **Photo & Stage** | `R` / `Shift+R` | Rotate 90° clockwise / counter-clockwise |
| | `H` / `V` | Flip horizontal / vertical |
| | `F` / `0` / `1` | Fit to window / Actual size (`100%`) |
| | `Z` (hold) + Wheel | Optical loupe (`2.0×`–`6.0×`) |
| | `S` | Toggle slideshow |
| **Video** | `Space` | Play / Pause |
| | `Wheel` | Adjust volume (`±5%`, toggleable in `⋯`) |
| | `J` / `L` or `Shift+←` / `→` | Seek `-5s` / `+5s` |
| | `,` / `.` | Step previous / next frame |
| | `M` / `O` | Mute / Loop |
| | `Shift+S` | Save current frame as PNG |
| **Edit & Files** | `C` | Open Crop / Video Trim studio |
| | `I` / `O` (in trim mode) | Set trim In / Out point from playhead |
| | `Ctrl+C` | Copy image or current video frame to clipboard |
| | `Ctrl+Shift+S` | Save As / Export |
| | `Ctrl+Shift+C` | Copy full file path |
| | `P` / `K` | Pick/unpick for session / 2-photo Compare |
| | `F2` / `Delete` / `Ctrl+Z` | Rename / Move to Recycle Bin / Undo Delete |
| | `Ctrl+,` | Open in-app Settings (Language, Default Apps, Wheel Audio, FFmpeg) |
| | `?` / `F1` / `Esc` | Shortcuts sheet / Close active overlay |

---

## Installation

### 1. Windows 11 (Installer & Portable)
1. **Recommended Setup Installer:** Download `Mercek-v0.3.0-windows-x64-setup.exe` from the [Latest Release](https://github.com/sinandmrc7/mercek/releases/latest) page and run it.
   - Installs cleanly into `%LOCALAPPDATA%\Mercek` (no admin rights required) with Start Menu & Desktop shortcuts and clean uninstallation.
   - Automatically registers Mercek under `HKCU` and prompts to open Windows 11 Default Apps so you can associate image/video extensions immediately.
2. **Portable ZIP (Optional):** Prefer zero installation? Download `Mercek-v0.3.0-windows-x64-portable.zip`, extract, and run `mercek.exe` directly.
3. **In-app Settings (`Ctrl+,`):** Open the Settings gear icon anytime to register/update your moved executable path, unregister Windows Default Apps, toggle mouse-wheel video volume, or check FFmpeg status.

### 2. Linux x86_64 (Beta — AppImage & .deb)
1. Download either the portable AppImage or Debian/Ubuntu package from [Latest Release](https://github.com/sinandmrc7/mercek/releases/latest):
   ```bash
   # Portable AppImage (bundles GStreamer media plugins)
   chmod +x Mercek-v0.3.0-linux-x86_64.AppImage
   ./Mercek-v0.3.0-linux-x86_64.AppImage

   # Debian / Ubuntu (.deb with .desktop entry & MIME file associations)
   sudo apt install ./Mercek-v0.3.0-linux-amd64.deb
   ```
2. **Optional Linux tools for full parity:**
   - **FFmpeg** (video thumbnails, `ffprobe` metadata, trim/crop): `sudo apt install ffmpeg`
   - **Clipboard copy (`Ctrl+C`):** `sudo apt install wl-clipboard` (Wayland) or `sudo apt install xclip` (X11)
   - **`.deb` video codecs:** Ensure `gstreamer1.0-plugins-good`, `gstreamer1.0-plugins-bad`, and `gstreamer1.0-libav` are installed if MP4/H.264 playback requires codecs on your distro (the AppImage bundles them automatically).

### 3. Build from Source
**Prerequisites:**
- **All platforms:** [Rust](https://rustup.rs/) (stable) + [Node.js](https://nodejs.org/) 22+
- **Windows 11:** Microsoft Edge WebView2 Runtime (preinstalled on Windows 11)
- **Ubuntu / Debian:**
  ```bash
  sudo apt install libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf xdg-utils
  ```

```bash
git clone https://github.com/sinandmrc7/mercek.git
cd mercek
npm install
npx tauri build
```
On Windows, you can run `Derle_ve_Ac.bat` instead to run Cargo tests, build the release binary, update your installed `%LOCALAPPDATA%\Mercek\mercek.exe` (Setup) or `%LOCALAPPDATA%\Programs\Mercek\mercek.exe` binary if present, and launch the app.

---

## Architecture & Security

- **Custom `mercek://` protocol (`src-tauri/src/protocol.rs`):** Streams local media asynchronously with strict HTTP byte-range bounds (max 2 MiB per chunk) and disk-cached thumbnails (`%LOCALAPPDATA%\mercek\thumbs` on Windows, `$XDG_CACHE_HOME/mercek/thumbs` on Linux) without copying files into memory.
- **Canonical path containment (`src-tauri/src/media.rs`):** Every `/media`, `/thumb`, rename, trash, move/copy source, and FFmpeg export source path is canonicalized and verified against `AllowedRoots` (folders opened by the user) and an extension allowlist.
- **Single-instance IPC (`src-tauri/src/single_instance.rs`):** Loopback TCP server guarded by an OS-generated cryptographically random hex nonce (`getrandom`; `%LOCALAPPDATA%\mercek\instance.lock` on Windows; `$XDG_RUNTIME_DIR/mercek/instance.lock` with `0600` permissions on Linux).
- **Zero telemetry:** No analytics, no background network calls, and no external crash reporting.

---

## Contributing & License

Issues and pull requests are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md), [CHANGELOG.md](CHANGELOG.md), and [SECURITY.md](SECURITY.md). Before submitting a PR, please ensure:
```powershell
npm run build
cargo test --manifest-path src-tauri/Cargo.toml
```

Mercek is free, copyleft software released under the [GNU General Public License v3.0](LICENSE).
