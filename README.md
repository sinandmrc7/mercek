<p align="center"><b>English</b> · <a href="README.tr.md">Türkçe</a></p>

<p align="center">
  <a href="https://sinandmrc7.github.io/mercek/#film"><img src="docs/readme/film.webp" width="100%" alt="Fifteen seconds of Mercek: loupe, folder browsing, trimming a video to 10 MB, picking out near-duplicates"></a>
</p>

<h1 align="center"><img src="docs/assets/icon-256.png" width="44" align="center" alt=""> Mercek</h1>

<p align="center">
  A photo and video viewer for Windows 11 and Linux.<br>
  Open one file, then walk the whole folder with <kbd>←</kbd> <kbd>→</kbd>.
</p>

<p align="center">
  <a href="https://github.com/sinandmrc7/mercek/releases/latest"><b>Download</b></a> &nbsp;·&nbsp;
  <a href="https://sinandmrc7.github.io/mercek/">Website and film with sound</a> &nbsp;·&nbsp;
  <a href="CHANGELOG.md">What changed</a>
</p>

<p align="center">
  <a href="https://github.com/sinandmrc7/mercek/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/sinandmrc7/mercek?label=release&labelColor=232326&color=3d3d44"></a>
  <a href="https://github.com/sinandmrc7/mercek/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/sinandmrc7/mercek/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="GPL-3.0" src="https://img.shields.io/badge/license-GPL--3.0-3d3d44?labelColor=232326"></a>
</p>

Photos and clips from the same day usually end up in the same folder. Mercek shows them in one sequence, and lets you crop, trim, compare and tidy up without opening another program. It is a native app (Rust + Tauri), the Windows installer is about 3 MB, and your files never leave your computer.

<table>
  <tr>
    <td width="50%"><img src="docs/readme/akis.jpg" alt="One folder, one sequence"><br><b>One folder, one sequence</b><br>Photos and videos side by side, in the order you expect: <code>img_2</code> before <code>img_10</code>.</td>
    <td width="50%"><img src="docs/readme/buyutec.jpg" alt="A loupe on Z"><br><b>A loupe on <kbd>Z</kbd></b><br>Hold it anywhere on a photo. Scroll for 2× to 6×, click to copy the colour under the crosshair.</td>
  </tr>
  <tr>
    <td><img src="docs/readme/kesme.jpg" alt="Trim a clip to fit"><br><b>Trim a clip to fit</b><br>Drag the handles, pick 10, 16, 25 or 50 MB, save a copy. The original stays as it was.</td>
    <td><img src="docs/readme/benzerler.jpg" alt="Find the near-duplicates"><br><b>Find the near-duplicates</b><br>Burst shots and resized copies are grouped. The largest stays out of the selection; you decide what goes.</td>
  </tr>
</table>

Also in there: side-by-side compare (<kbd>K</kbd>), undo for deletes (<kbd>Ctrl</kbd>+<kbd>Z</kbd>), batch move and copy, a colour palette and EXIF details for each photo (<kbd>I</kbd>), video that resumes where you left it, saving a video frame as PNG, slideshow, and an interface in English and Turkish.

## Install

**Windows 11.** Get `…-windows-x64-setup.exe` from the [latest release](https://github.com/sinandmrc7/mercek/releases/latest). No admin rights needed. If you'd rather not install anything, take the portable `.zip`.

> The files are not code-signed yet, so SmartScreen may warn you on first launch: **More info → Run anyway**. Every release ships a `SHA256SUMS.txt` you can check against.

**Linux x86_64 (beta).** From the same page, take the AppImage or the `.deb`:

```bash
chmod +x Mercek-*-linux-x86_64.AppImage && ./Mercek-*-linux-x86_64.AppImage
# or
sudo apt install ./Mercek-*-linux-amd64.deb
```

**FFmpeg** does the video trimming and cropping. The Windows packages include it (the [gyan.dev](https://www.gyan.dev/ffmpeg/builds/) GPL v3 build; its license and source link are in the `ffmpeg` folder), so there is nothing else to install. On Linux: `sudo apt install ffmpeg`; viewing works without it. On Linux, copying to the clipboard also needs `wl-clipboard` (Wayland) or `xclip` (X11).

## Updates

From 0.4.0 on, Mercek can update itself: **Settings → Updates**. It downloads the new version from this repository, checks it against `SHA256SUMS.txt`, swaps the program and reopens the file you were looking at. If anything fails, the version you had stays in place. The `.deb` package opens the download page instead.

Mercek asks GitHub for the latest version number once a day. You can turn that off in the same place.

## Keys worth knowing

| | |
| :--- | :--- |
| <kbd>←</kbd> <kbd>→</kbd> | Previous, next file |
| <kbd>G</kbd> · <kbd>T</kbd> · <kbd>I</kbd> | Grid · filmstrip · file info |
| <kbd>Z</kbd> (hold) | Loupe |
| <kbd>C</kbd> | Crop a photo, trim a video |
| <kbd>P</kbd> · <kbd>K</kbd> | Pick a file · compare two photos |
| <kbd>Space</kbd> · <kbd>,</kbd> <kbd>.</kbd> | Play · step one frame |
| <kbd>Ctrl</kbd>+<kbd>C</kbd> | Copy the photo or the current video frame |
| <kbd>Delete</kbd> · <kbd>Ctrl</kbd>+<kbd>Z</kbd> | Recycle Bin · bring it back |
| <kbd>?</kbd> | All shortcuts, inside the app |

<details>
<summary>All shortcuts</summary>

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

</details>

<details>
<summary>Supported formats</summary>

| Category | Extensions |
| :--- | :--- |
| **View Images** | `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.bmp`, `.avif`, `.svg`, `.ico`, `.jfif` |
| **View Videos** | `.mp4`, `.webm`, `.mov`, `.m4v`, `.mkv`, `.ogv` |
| **Export Images** | `.png`, `.jpg` / `.jpeg` / `.jfif`, `.webp`, `.bmp`, `.tiff` / `.tif`, `.gif`, `.ico` |
| **Export Videos** | `.mp4`, `.mov`, `.m4v`, `.mkv` (lossless copy or H.264/AAC), `.webm` (VP9/Opus), `.gif` (palette-optimized 15 fps) |

</details>

## Build from source

You need [Rust](https://rustup.rs/) (stable) and [Node.js](https://nodejs.org/) 22+. On Ubuntu/Debian, also `libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf xdg-utils`.

```bash
git clone https://github.com/sinandmrc7/mercek.git
cd mercek
npm install
npx tauri build
```

On Windows, `Derle_ve_Ac.bat` runs the tests, builds, and opens the app.

## Privacy and security

There is no telemetry, no account and no crash reporting. The only network request is the version check described above, plus the download when you ask for an update.

<details>
<summary>How it is put together</summary>

- **`mercek://` protocol** ([`protocol.rs`](src-tauri/src/protocol.rs)) streams local media in byte ranges of at most 2 MiB, so large videos seek quickly without being copied into memory.
- **Path checks** ([`media.rs`](src-tauri/src/media.rs)): every read, rename, move, delete and export source is resolved and must sit inside a folder you opened, with an allowed extension.
- **One window** ([`single_instance.rs`](src-tauri/src/single_instance.rs)): opening another file hands it to the running window over a loopback socket guarded by a random token.
- **Updater** ([`updater.rs`](src-tauri/src/updater.rs)) accepts only this repository's release files over HTTPS and verifies their SHA-256. The files are not signed with a separate key.
- **Near-duplicates** ([`similar.rs`](src-tauri/src/similar.rs)) compares a small perceptual hash, colour and proportions, entirely on your machine.

</details>

Bug reports and pull requests are welcome: [CONTRIBUTING](CONTRIBUTING.md) · [SECURITY](SECURITY.md). Mercek is free software under the [GPL-3.0](LICENSE).
