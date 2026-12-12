@echo off
setlocal
cd /d "%~dp0"

echo [1/3] Rust birim testleri calistiriliyor...
pushd src-tauri
cargo test
if errorlevel 1 (
    popd
    echo.
    echo HATA: Rust testleri veya crate indirme basarisiz oldu.
    pause
    exit /b 1
)
popd

echo.
echo [2/3] Mercek derleniyor (Tauri v2 release)...
call npx tauri build --no-bundle
if errorlevel 1 (
    echo.
    echo HATA: Mercek derlemesi basarisiz oldu.
    pause
    exit /b 1
)

set "INSTALLED_EXE=%LOCALAPPDATA%\Programs\Mercek\mercek.exe"
if exist "%INSTALLED_EXE%" (
    echo.
    echo Kurulu surum guncelleniyor: %INSTALLED_EXE%
    taskkill /IM mercek.exe /F >nul 2>&1
    timeout /t 1 /nobreak >nul
    copy /Y "%~dp0src-tauri\target\release\mercek.exe" "%INSTALLED_EXE%" >nul
    echo.
    echo [3/3] Mercek baslatiliyor...
    start "" "%INSTALLED_EXE%" %*
    exit /b 0
)

echo.
echo [3/3] Mercek baslatiliyor...
start "" "%~dp0src-tauri\target\release\mercek.exe" %*
exit /b 0
