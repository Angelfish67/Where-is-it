param(
  [switch]$BuildApk,
  [string]$OutDir = (Join-Path $PSScriptRoot '..\..\abgabe')
)

$ErrorActionPreference = 'Stop'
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

$work = Join-Path ([IO.Path]::GetTempPath()) "$name-$(Get-Date -Format yyyyMMddHHmmss)"
$stage = Join-Path $work $name
New-Item -ItemType Directory -Force $stage | Out-Null
git clone --quiet $project (Join-Path $work 'daily-spot')

[IO.Compression.ZipFile]::CreateFromDirectory((Join-Path $work 'daily-spot'), (Join-Path $stage 'daily-spot-repo.zip'), 'Optimal', $true)

Copy-Item $apk (Join-Path $stage 'daily-spot.apk')
$pdf = Join-Path $project 'docs\dokumentation_app.pdf'
$docx = Join-Path $project 'docs\dokumentation_app.docx'
if (Test-Path $pdf) {
  Copy-Item $pdf (Join-Path $stage 'dokumentation.pdf')
} elseif (Test-Path $docx) {
  Write-Warning 'docs/dokumentation_app.pdf not found: adding the Word file instead (export it as PDF in Word).'
  Copy-Item $docx (Join-Path $stage 'dokumentation.docx')
} else {
  throw 'No documentation found in docs/.'
}

New-Item -ItemType Directory -Force $OutDir | Out-Null
$zip = Join-Path (Resolve-Path $OutDir) "$name.zip"
if (Test-Path $zip) { Remove-Item $zip }
[IO.Compression.ZipFile]::CreateFromDirectory($stage, $zip, 'Optimal', $false)
Remove-Item -Recurse -Force $work

Write-Host "Done: $zip"
