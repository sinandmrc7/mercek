# Changelog

All notable changes to Mercek are documented in this file.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.4.2] - Unreleased

### Changed
- Windows packages now include FFmpeg, so trimming and cropping video work without installing anything. The download is larger because of it.
- In-app updates also bring FFmpeg along from this version on.

### Fixed
- Saving a trimmed video on a computer without FFmpeg only said "program not found". Mercek now says what is missing and how to fix it.

### Notes
- Updating from 0.4.1 or earlier inside the app replaces only `mercek.exe`. If you have no FFmpeg on your computer, install 0.4.2 once with the setup file.

## [0.4.1] - 2026-12-24

### Fixed
- Video thumbnails and durations in Grid and the filmstrip no longer depend on FFmpeg alone. If FFmpeg is missing or cannot read a file, Mercek takes the frame with its own player.
- FFmpeg is also found in the usual WinGet, Scoop and Chocolatey folders when it is not on `PATH`.
- A file whose preview cannot be made shows a plain placeholder instead of a broken image with its name printed over the card.

## [0.4.0] - 2026-12-24

### Added
- **In-app updates:** Settings → Updates downloads the new version from GitHub, checks it against `SHA256SUMS.txt`, replaces the program and reopens the file you were looking at. If a step fails, the version you had stays in place. The `.deb` package opens the download page instead.
- **Daily version check:** Mercek reads the latest version number from GitHub once a day. It can be turned off in Settings.
- **Near-duplicates:** A new "Similar" filter in Grid groups burst shots and resized copies. The largest file in each group stays out of the selection.
- **Trim to a size:** Save a video copy that stays under 10, 16, 25 or 50 MB. Resolution is lowered only when needed.
- **Photo colours:** The Info panel shows six main colours; click one to copy it.
- **Resume:** Videos longer than a minute continue where you left them, with a button to start over.

### Fixed
- "Save Copy" no longer overwrites a copy you saved earlier; it adds a number to the name.
- Export paths on Linux used the wrong separator in some cases.
- The filmstrip could push the whole window sideways while scrolling to the active file.
- Video progress labels were always in Turkish, even with the interface in English.

### Notes
- 0.3.0 and earlier have no updater: install 0.4.0 once by hand, later versions arrive from inside the app.

## [0.3.0] - 2026-12-20

### Added
- **Session multi-select & batch actions:** Select multiple items in Grid (`Ctrl`/`Shift`-click, hover checkboxes, `Ctrl+A`) or pick the active item while viewing (`P`), with a floating glass bar for batch Move, Copy, Move to Recycle Bin, and Compare.
- **2-Photo Compare (`K`):** Side-by-side and draggable split-curtain (`%2–%98`, double-click divider to center) comparison with synchronized zoom and pan, swap (`X`), mode toggle (`Tab`/`Space`), and inline delete per pane.
- **Undo Delete (`Ctrl+Z`):** Restore recently trashed items from the Recycle Bin via shortcut or the toast notification button.
- **Live folder watching:** Background folder monitor (`1800 ms`) notifies when files arrive or change without manual `F5` refreshes.
- **Recent folders:** Quick access to the 5 most recently opened folders on the empty start screen and in the `⋯` menu.
- **Live TR/EN interface language:** Automatic system-language detection with instant switching (`auto` / `tr` / `en`) in **Settings (`Ctrl+,`)**.
- **Built-in EXIF metadata (`I`):** Zero-dependency JPEG, WebP, and TIFF EXIF reader displaying camera, lens, ISO, shutter speed, aperture, and capture date in the Info drawer.
- **Optical loupe `#HEX` color picker (`Z`):** Live center-pixel `#HEX` readout inside the magnifying loupe with left-click clipboard copy.
- **Video Mute Audio (`-an`):** Option inside the video trim/crop studio (`C`) to export clips without an audio track.

### Changed
- **8 UI/UX polish refinements:** Active viewfinder corner brackets distinct from multi-select, loupe optical ticks and separator, `16px` L-shaped crop handles with rule-of-thirds guides while dragging, `5` labels inside `±5s` seek icons, split-curtain grip indicator, luminance hysteresis with smooth `200 ms` glass transitions, typographic counter hierarchy, and selectable monospace paths in the Info drawer.
- **New application icon:** Precision Optical Lens icon across Windows and Linux bundles, plus refreshed `docs/` landing page assets.

### Fixed
- Added `cargo:rerun-if-changed` entries for Windows icon assets in `src-tauri/build.rs` so incremental release builds embed updated icons reliably.

## [0.2.2] - 2026-12-13

### Added
- **Windows NSIS Setup installer (`currentUser`):** Clean per-user installation into `%LOCALAPPDATA%\Mercek` with Start Menu and Desktop shortcuts, automatic `HKCU` registration, and optional Windows Default Apps prompt.
- **In-app Settings (`Ctrl+,`):** Manage Windows Default Apps registration (with moved-executable path detection), toggle mouse-wheel video volume, and check FFmpeg availability with one-click install command copy.

### Removed
- Removed standalone external registration PowerShell scripts in favor of native NSIS hooks and in-app Settings.

## [0.2.1] - 2026-12-12

### Added
- **In-app Windows `HKCU` Default Apps registration** with `SHChangeNotify` refresh.
- **VLC-style mouse-wheel video volume (`±5%`)** with floating HUD (toggleable in `⋯`).
- **Bottom-left media badge** (`FORMAT · WIDTH × HEIGHT · SIZE`) and dock Recycle Bin button.
- **GitHub Pages showcase (`docs/`)** and verified README cover graphic.

## [0.2.0] - 2026-12-12

### Added
- **Linux x86_64 (Beta) support:** XDG cache/runtime paths with `0600` lockfile permissions, `file://` URI normalization, `dbus-send`/`xdg-open` reveal, `wl-copy`/`xclip` clipboard integration, AppImage (`bundleMediaFramework`) and `.deb` packages with MIME file associations.
- **GitHub Actions CI & automated Releases:** Cross-platform `windows-latest` and `ubuntu-22.04` build/test matrix and tag-triggered release packaging with `SHA256SUMS.txt`.
- **Dual-language docs:** English `README.md` and Turkish `README.tr.md`.

## [0.1.0] - 2026-12-12

### Added
- Initial public release of Mercek under GPL-3.0: unified mixed photo & video folder browsing, async chunked `mercek://` HTTP 206 streaming, cached thumbnails, optical loupe (`Z`), crop/trim FFmpeg studio (`C`) with live progress and cancel, Grid (`G`), Filmstrip (`T`), Info drawer (`I`), single-instance handoff, inline rename (`F2`), slideshow (`S`), and Save As (`Ctrl+Shift+S`).
