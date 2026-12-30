@echo off
setlocal
cd /d "%~dp0"

powershell -NoProfile -ExecutionPolicy Bypass -File scripts\fetch-ffmpeg.ps1
if errorlevel 1 (
    echo.
    echo HATA: FFmpeg indirilemedi.
    pause
    exit /b 1
)

echo [1/3] Rust birim testleri calistiriliyor...
cargo test --manifest-path src-tauri/Cargo.toml
if errorlevel 1 (
    echo.
    echo HATA: Rust testleri veya crate indirme basarisiz oldu.
    pause
    exit /b 1
)

echo.
echo [2/3] Mercek derleniyor (Tauri v2 release)...
call npx tauri build --no-bundle
if errorlevel 1 (
    echo.
    echo HATA: Mercek derlemesi basarisiz oldu.
    pause
    exit /b 1
)

set "SETUP_EXE=%LOCALAPPDATA%\Mercek\mercek.exe"
set "LEGACY_EXE=%LOCALAPPDATA%\Programs\Mercek\mercek.exe"
set "LAUNCH_EXE="

if exist "%SETUP_EXE%" (
    taskkill /IM mercek.exe /F >nul 2>&1
    timeout /t 1 /nobreak >nul
    echo.
    echo Kurulu surum guncelleniyor: %SETUP_EXE%
    copy /Y "%~dp0src-tauri\target\release\mercek.exe" "%SETUP_EXE%" >nul
    xcopy /Y /I /Q "%~dp0src-tauri\vendor\ffmpeg" "%LOCALAPPDATA%\Mercek\ffmpeg" >nul
    set "LAUNCH_EXE=%SETUP_EXE%"
)

if exist "%LEGACY_EXE%" (
    if not defined LAUNCH_EXE (
        taskkill /IM mercek.exe /F >nul 2>&1
        timeout /t 1 /nobreak >nul
    )
    echo.
    echo Kurulu surum guncelleniyor: %LEGACY_EXE%
    copy /Y "%~dp0src-tauri\target\release\mercek.exe" "%LEGACY_EXE%" >nul
    xcopy /Y /I /Q "%~dp0src-tauri\vendor\ffmpeg" "%LOCALAPPDATA%\Programs\Mercek\ffmpeg" >nul
    if not defined LAUNCH_EXE set "LAUNCH_EXE=%LEGACY_EXE%"
)

if not defined LAUNCH_EXE set "LAUNCH_EXE=%~dp0src-tauri\target\release\mercek.exe"

echo.
echo [3/3] Mercek baslatiliyor...
start "" "%LAUNCH_EXE%" %*
exit /b 0
