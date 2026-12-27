# Brings this copy of The Ninth Bell up to the latest release. Start it with "Update The Ninth Bell.bat".
#
# It asks GitHub for the latest release, downloads the ZIP, compares it with its published SHA-256, and only then
# replaces the files of the game. The files that were replaced are kept in the folder "Previous version".
# If something goes wrong on the way, they are put back.
#
# Saved games are kept by the browser and not in this folder, so nothing here touches them.
# Files in this folder that are not part of the game are left alone, which is why single files are replaced and not the whole folder.
[CmdletBinding()]
param([string]$Latest = 'https://api.github.com/repos/WeirDave/The-Ninth-Bell/releases/latest') # Another address is used by the tests.

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue' # Windows PowerShell downloads many times slower while it draws the bar.
[Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
$Game = 'The Ninth Bell.html'
$Needed = $Game, 'The Ninth Bell 3D.html', 'Play The Ninth Bell.bat', 'Update The Ninth Bell.bat', 'updater.ps1'
$Here = $PSScriptRoot

# Versions before the updater have no mark in the file. They count as 0.0.0, so that any release is newer.
function Get-GameVersion($folder) {
  $file = Join-Path $folder $Game
  if ((Test-Path -LiteralPath $file) -and ([IO.File]::ReadAllText($file) -match '<meta name="version" content="(\d+\.\d+\.\d+)">')) { return [version]$Matches[1] }
  return [version]'0.0.0'
}

# Nothing in the ZIP may lead out of the folder it is extracted to, or be a link.
function Assert-SafeZip($zip) {
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $archive = [IO.Compression.ZipFile]::OpenRead($zip)
  try {
    foreach ($e in $archive.Entries) {
      $n = $e.FullName -replace '\\', '/'
      if ($n.StartsWith('/') -or $n.Contains(':') -or $n -match '(^|/)\.\.(/|$)') { throw "The ZIP contains an unsafe path: $n" }
      if ((([int64]$e.ExternalAttributes -shr 16) -band 0xF000) -eq 0xA000) { throw "The ZIP contains a link: $n" }
    }
  } finally { $archive.Dispose() }
}

# Get-FileHash and Expand-Archive are missing when Windows PowerShell is started from a newer PowerShell, whose modules it then finds first.
function Get-Sha256($file) {
  $sha = [Security.Cryptography.SHA256]::Create()
  $stream = [IO.File]::OpenRead($file)
  try { return [BitConverter]::ToString($sha.ComputeHash($stream)) -replace '-' } finally { $stream.Dispose(); $sha.Dispose() }
}

function Copy-To($from, $to) {
  $null = New-Item -ItemType Directory -Force -Path (Split-Path -Parent $to)
  Copy-Item -LiteralPath $from -Destination $to -Force
}

$temp = Join-Path ([IO.Path]::GetTempPath()) "TheNinthBell-$([guid]::NewGuid().ToString('N'))"
$changing = $false
try {
  if (-not (Test-Path -LiteralPath (Join-Path $Here $Game))) { throw "`"$Game`" is not in this folder. Extract the whole ZIP first." }

  # A clone is brought up to date by git. It refuses by itself if that would lose work.
  if (Test-Path -LiteralPath (Join-Path $Here '.git')) {
    Write-Host 'This folder is a git clone. Updating it with git...' -ForegroundColor Cyan
    if (-not (Get-Command git -CommandType Application -ErrorAction SilentlyContinue)) { throw 'Git is not installed.' }
    $ErrorActionPreference = 'Continue' # Git reports its progress as if it were errors.
    & git -C $Here pull --ff-only
    $code = $LASTEXITCODE
    $ErrorActionPreference = 'Stop'
    if ($code -ne 0) { throw 'Git could not update this folder.' }
    Write-Host "Done. This is version $(Get-GameVersion $Here)." -ForegroundColor Green
    exit 0
  }

  $have = Get-GameVersion $Here
  Write-Host 'Looking for a new version...' -ForegroundColor Cyan
  $release = Invoke-RestMethod -Uri $Latest -UseBasicParsing
  if ([string]$release.tag_name -notmatch '^v(\d+\.\d+\.\d+)$') { throw 'GitHub gave an answer that cannot be read.' }
  $new = [version]$Matches[1]
  if ($new -le $have) { Write-Host "This is the latest version, $have." -ForegroundColor Green; exit 0 }

  $name = "The-Ninth-Bell-$new.zip"
  $zipUrl = ($release.assets | Where-Object { $_.name -eq $name }).browser_download_url
  $sumUrl = ($release.assets | Where-Object { $_.name -eq "$name.sha256" }).browser_download_url
  if (-not $zipUrl -or -not $sumUrl) { throw "Version $new has no download yet. Try again in a few minutes." }

  Write-Host "Downloading version $new..." -ForegroundColor Cyan
  $null = New-Item -ItemType Directory -Path $temp
  $zip = Join-Path $temp $name
  $sum = Join-Path $temp 'sum.txt'
  Invoke-WebRequest -Uri $zipUrl -OutFile $zip -UseBasicParsing
  Invoke-WebRequest -Uri $sumUrl -OutFile $sum -UseBasicParsing
  if ([IO.File]::ReadAllText($sum) -notmatch '^([0-9a-fA-F]{64})\s') { throw 'The published checksum cannot be read.' }
  if ((Get-Sha256 $zip) -ne $Matches[1]) { throw 'The download is damaged: it does not match its published checksum.' }
  Assert-SafeZip $zip
  $out = Join-Path $temp 'new'
  [IO.Compression.ZipFile]::ExtractToDirectory($zip, $out)
  $from = Join-Path $out 'The Ninth Bell'
  foreach ($f in $Needed) { if (-not (Test-Path -LiteralPath (Join-Path $from $f))) { throw "The download is not complete: `"$f`" is missing." } }
  if ((Get-GameVersion $from) -ne $new) { throw "The download is not version $new." }

  Write-Host 'Installing...' -ForegroundColor Cyan
  $files = @(Get-ChildItem -LiteralPath $from -Recurse -File -Force | ForEach-Object { $_.FullName.Substring($from.Length + 1) })
  $kept = Join-Path $Here 'Previous version'
  $old = @($files | Where-Object { Test-Path -LiteralPath (Join-Path $Here $_) })
  foreach ($f in $old) { Copy-To (Join-Path $Here $f) (Join-Path $kept $f) }
  $changing = $true
  foreach ($f in $files) { Copy-To (Join-Path $from $f) (Join-Path $Here $f) }
  $changing = $false

  Write-Host "Done. The Ninth Bell is now version $new." -ForegroundColor Green
  Write-Host 'The files it replaced are in the folder "Previous version".'
  Write-Host 'Start the game the same way as before. If it is still open, close it first.'
} catch {
  $why = $_.Exception.Message
  Write-Host "The update did not work: $why" -ForegroundColor Red
  $lost = @()
  if ($changing) { foreach ($f in $old) { try { Copy-To (Join-Path $kept $f) (Join-Path $Here $f) } catch { $lost += $f } } }
  if ($lost.Count) { Write-Host "These files could not be put back. Copy them from the folder `"Previous version`": $($lost -join ', ')" -ForegroundColor Red }
  else { Write-Host 'The game is as it was before.' }
  Write-Host 'The latest version can also be downloaded at https://github.com/WeirDave/The-Ninth-Bell/releases/latest'
  exit 1
} finally {
  if (Test-Path -LiteralPath $temp) { Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction SilentlyContinue }
}
