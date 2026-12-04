# Builds the submission file samira-tesan-m335.zip for module 335.
#
# Contents:
#   wheres-that-repo.zip   fresh git clone (with .git, without node_modules), zipped
#   wheres-that.apk        Android app (debug build)
#   dokumentation.pdf      or docs/dokumentation.md if no PDF exists yet
#
# Usage (from the project folder):
#   powershell -ExecutionPolicy Bypass -File scripts/make-submission.ps1          # uses the existing APK
#   powershell -ExecutionPolicy Bypass -File scripts/make-submission.ps1 -BuildApk
#
# Only committed files end up in the repository ZIP: commit your changes first.

param(
  [switch]$BuildApk,
  [string]$OutDir = (Join-Path $PSScriptRoot '..\..\abgabe')
)

$ErrorActionPreference = 'Stop'
# Compress-Archive skips hidden folders such as .git, so .NET's ZipFile is used instead
Add-Type -AssemblyName System.IO.Compression.FileSystem
$project = Resolve-Path (Join-Path $PSScriptRoot '..')
$name = 'samira-tesan-m335'

if (git -C $project status --porcelain) {
  Write-Warning 'There are uncommitted changes. They will NOT be in the repository ZIP.'
}

if ($BuildApk) {
  Push-Location $project
  npm run build
  npx cap sync android
  Push-Location android
  if (-not $env:JAVA_HOME) { $env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr' }
  .\gradlew.bat assembleDebug
  Pop-Location
  Pop-Location
}

$apk = Join-Path $project 'android\app\build\outputs\apk\debug\app-debug.apk'
if (-not (Test-Path $apk)) { throw 'No APK found. Run the script with -BuildApk.' }

# 1. Fresh clone outside the project
$work = Join-Path ([IO.Path]::GetTempPath()) "$name-$(Get-Date -Format yyyyMMddHHmmss)"
$stage = Join-Path $work $name
New-Item -ItemType Directory -Force $stage | Out-Null
git clone --quiet $project (Join-Path $work 'wheres-that')

# 2. Zip the clone (includes .git)
[IO.Compression.ZipFile]::CreateFromDirectory((Join-Path $work 'wheres-that'), (Join-Path $stage 'wheres-that-repo.zip'), 'Optimal', $true)

# 3. APK and documentation
Copy-Item $apk (Join-Path $stage 'wheres-that.apk')
$pdf = Join-Path $project 'docs\dokumentation.pdf'
if (Test-Path $pdf) {
  Copy-Item $pdf (Join-Path $stage 'dokumentation.pdf')
} else {
  Write-Warning 'docs/dokumentation.pdf not found: adding docs/dokumentation.md instead.'
  Copy-Item (Join-Path $project 'docs\dokumentation.md') (Join-Path $stage 'dokumentation.md')
}

# 4. Final ZIP
New-Item -ItemType Directory -Force $OutDir | Out-Null
$zip = Join-Path (Resolve-Path $OutDir) "$name.zip"
if (Test-Path $zip) { Remove-Item $zip }
[IO.Compression.ZipFile]::CreateFromDirectory($stage, $zip, 'Optimal', $false)
Remove-Item -Recurse -Force $work

Write-Host "Done: $zip"
