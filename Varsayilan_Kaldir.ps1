$ErrorActionPreference = 'Stop'

$InstallDir = Join-Path $env:LOCALAPPDATA 'Programs\Mercek'
$TargetExe = Join-Path $InstallDir 'mercek.exe'
$ShortcutPath = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs\Mercek.lnk'

Get-Process -Name 'mercek' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 300

$Extensions = @(
    '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.avif', '.svg', '.ico', '.jfif',
    '.mp4', '.webm', '.mov', '.m4v', '.mkv', '.ogv'
)

Remove-ItemProperty -Path 'HKCU:\Software\RegisteredApplications' -Name 'Mercek' -ErrorAction SilentlyContinue
Remove-Item -Path 'HKCU:\Software\Mercek' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path 'HKCU:\Software\Classes\Mercek.Media' -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -Path 'HKCU:\Software\Classes\Applications\mercek.exe' -Recurse -Force -ErrorAction SilentlyContinue

foreach ($ext in $Extensions) {
    Remove-ItemProperty -Path "HKCU:\Software\Classes\$ext\OpenWithProgids" -Name 'Mercek.Media' -ErrorAction SilentlyContinue
}

Remove-Item -Path $ShortcutPath -Force -ErrorAction SilentlyContinue
if (Test-Path $TargetExe) {
    Remove-Item -Path $TargetExe -Force -ErrorAction SilentlyContinue
}
if ((Test-Path $InstallDir) -and -not (Get-ChildItem -Path $InstallDir -ErrorAction SilentlyContinue)) {
    Remove-Item -Path $InstallDir -Force -ErrorAction SilentlyContinue
}

Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class MercekShellNative {
    [DllImport("shell32.dll")]
    public static extern void SHChangeNotify(int wEventId, int uFlags, IntPtr dwItem1, IntPtr dwItem2);
}
'@
[MercekShellNative]::SHChangeNotify(0x08000000, 0x0000, [IntPtr]::Zero, [IntPtr]::Zero)

Write-Host "Mercek Windows kayitlari ve kurulu dosya temizlendi."
