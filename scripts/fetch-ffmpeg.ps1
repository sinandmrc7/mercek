# Downloads the pinned FFmpeg build that ships inside the Windows packages
# into src-tauri/vendor/ffmpeg. Does nothing if that version is already there.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$version = '9.1'
$sha256 = '835b9a733445ba7a56a37a26cf7bde84e2f3ce7da2a8ec984276bb2abb1b922c'
$name = "ffmpeg-$version-essentials_build"
$url = "https://github.com/GyanD/codexffmpeg/releases/download/$version/$name.7z"

$dest = Join-Path (Split-Path $PSScriptRoot -Parent) 'src-tauri\vendor\ffmpeg'
$readme = Join-Path $dest 'README.txt'
if ((Test-Path (Join-Path $dest 'ffmpeg.exe')) -and (Test-Path (Join-Path $dest 'LICENSE.txt')) -and
    (Test-Path $readme) -and (Select-String -Path $readme -SimpleMatch "Version: $version-" -Quiet)) {
  Write-Host "FFmpeg $version is already in $dest"
  exit 0
}

$work = Join-Path ([IO.Path]::GetTempPath()) ("mercek-ffmpeg-" + [guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $work | Out-Null
try {
  $archive = Join-Path $work 'ffmpeg.7z'
  Write-Host "Downloading $url"
  Invoke-WebRequest -Uri $url -OutFile $archive -UseBasicParsing
  $actual = (Get-FileHash $archive -Algorithm SHA256).Hash
  if ($actual -ne $sha256) { throw "SHA-256 mismatch: expected $sha256, got $actual" }

  & "$env:SystemRoot\System32\tar.exe" -xf $archive -C $work "$name/bin/ffmpeg.exe" "$name/LICENSE" "$name/README.txt"
  if ($LASTEXITCODE -ne 0) { throw "Could not extract $archive" }

  New-Item -ItemType Directory -Path $dest -Force | Out-Null
  Copy-Item "$work\$name\bin\ffmpeg.exe" (Join-Path $dest 'ffmpeg.exe') -Force
  Copy-Item "$work\$name\LICENSE" (Join-Path $dest 'LICENSE.txt') -Force
  Copy-Item "$work\$name\README.txt" $readme -Force
  Write-Host "FFmpeg $version is ready in $dest"
} finally {
  Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue
}
