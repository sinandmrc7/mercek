$ErrorActionPreference = 'Stop'

$RepoDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$PortableExe = Join-Path $RepoDir 'mercek.exe'
$BuiltExe = Join-Path $RepoDir 'src-tauri\target\release\mercek.exe'
$SourceExe = if (Test-Path $PortableExe) { $PortableExe } else { $BuiltExe }

if (-not (Test-Path $SourceExe)) {
    Write-Error "mercek.exe bulunamadi ($PortableExe veya $BuiltExe). Release paketinden cikarin ya da once Derle_ve_Ac.bat ile derleyin."
    exit 1
}

$InstallDir = Join-Path $env:LOCALAPPDATA 'Programs\Mercek'
$TargetExe = Join-Path $InstallDir 'mercek.exe'

# Acik Mercek varsa kopyalamadan once kapat
Get-Process -Name 'mercek' -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 300

New-Item -ItemType Directory -Path $InstallDir -Force | Out-Null
Copy-Item -Path $SourceExe -Destination $TargetExe -Force

# Baslat Menusu kisayolu
$StartMenuDir = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'
$ShortcutPath = Join-Path $StartMenuDir 'Mercek.lnk'
$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath = $TargetExe
$Shortcut.WorkingDirectory = $InstallDir
$Shortcut.Description = 'Mercek - Fotograf ve video galeri oynaticisi'
$Shortcut.IconLocation = "$TargetExe,0"
$Shortcut.Save()

$Extensions = @(
    '.jpg', '.jpeg', '.png', '.webp', '.gif', '.bmp', '.avif', '.svg', '.ico', '.jfif',
    '.mp4', '.webm', '.mov', '.m4v', '.mkv', '.ogv'
)

# 1. ProgID: HKCU:\Software\Classes\Mercek.Media
$ProgIdKey = 'HKCU:\Software\Classes\Mercek.Media'
New-Item -Path "$ProgIdKey\DefaultIcon" -Force | Out-Null
New-Item -Path "$ProgIdKey\shell\open\command" -Force | Out-Null
Set-Item -Path $ProgIdKey -Value 'Mercek Medya Dosyasi'
Set-Item -Path "$ProgIdKey\DefaultIcon" -Value "`"$TargetExe`",0"
Set-Item -Path "$ProgIdKey\shell\open\command" -Value "`"$TargetExe`" `"%1`""

# 2. Applications kaydi ("Birlikte Ac" menusu icin)
$AppKey = 'HKCU:\Software\Classes\Applications\mercek.exe'
New-Item -Path "$AppKey\shell\open\command" -Force | Out-Null
New-Item -Path "$AppKey\SupportedTypes" -Force | Out-Null
Set-ItemProperty -Path $AppKey -Name 'FriendlyAppName' -Value 'Mercek' -Type String
Set-Item -Path "$AppKey\shell\open\command" -Value "`"$TargetExe`" `"%1`""

# 3. Capabilities + RegisteredApplications (Windows 11 Varsayilan Uygulamalar sayfasi icin)
$CapKey = 'HKCU:\Software\Mercek\Capabilities'
$AssocKey = "$CapKey\FileAssociations"
New-Item -Path $AssocKey -Force | Out-Null
Set-ItemProperty -Path $CapKey -Name 'ApplicationName' -Value 'Mercek' -Type String
Set-ItemProperty -Path $CapKey -Name 'ApplicationDescription' -Value 'Ayni klasordeki fotograf ve videolari ok tuslariyla akici acan modern galeri oynaticisi' -Type String

foreach ($ext in $Extensions) {
    Set-ItemProperty -Path "$AppKey\SupportedTypes" -Name $ext -Value '' -Type String
    Set-ItemProperty -Path $AssocKey -Name $ext -Value 'Mercek.Media' -Type String

    $OpenWithKey = "HKCU:\Software\Classes\$ext\OpenWithProgids"
    New-Item -Path $OpenWithKey -Force | Out-Null
    Set-ItemProperty -Path $OpenWithKey -Name 'Mercek.Media' -Value '' -Type String
}

$RegAppsKey = 'HKCU:\Software\RegisteredApplications'
New-Item -Path $RegAppsKey -Force | Out-Null
Set-ItemProperty -Path $RegAppsKey -Name 'Mercek' -Value 'Software\Mercek\Capabilities' -Type String

# Explorer kabuk onbellegini tazele
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class MercekShellNative {
    [DllImport("shell32.dll")]
    public static extern void SHChangeNotify(int wEventId, int uFlags, IntPtr dwItem1, IntPtr dwItem2);
}
'@
[MercekShellNative]::SHChangeNotify(0x08000000, 0x0000, [IntPtr]::Zero, [IntPtr]::Zero)

Write-Host "Mercek kuruldu ve Windows 11 Varsayilan Uygulamalar listesine kaydedildi: $TargetExe"
Start-Process 'ms-settings:defaultapps?registeredAppUser=Mercek'
