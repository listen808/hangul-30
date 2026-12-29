# 一键出四包：Web 内核 → Capacitor 同步 → 两版 APK → Windows 安装包 + 便携版 → 校验值。
# 用法：pwsh -File scripts\release.ps1 -Version 0.23.14
param(
  [Parameter(Mandatory = $true)][string]$Version,
  [switch]$SkipAndroid,
  [switch]$SkipWindows
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root
$dist = Join-Path $root 'dist'
$sdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'

function Step($name) { Write-Host "`n== $name ==" -ForegroundColor Cyan }
function Fail($msg) { Write-Host "X $msg" -ForegroundColor Red; exit 1 }

Step '版本一致性'
$pkg = Get-Content package.json -Raw | ConvertFrom-Json
if ($pkg.version -ne $Version) { Fail "package.json 是 $($pkg.version)，脚本要发 $Version；先改版本号再跑" }
$gradle = Get-Content android\app\build.gradle -Raw
if ($gradle -notmatch [regex]::Escape($Version)) { Fail "android/app/build.gradle 里找不到 $Version" }
$iss = Get-Content installer\hangul30.iss -Raw
if ($iss -notmatch [regex]::Escape($Version)) { Fail "installer/hangul30.iss 里找不到 $Version" }
Write-Host "版本 $Version 三处一致"

Step '构建 Web 内核'
node scripts/build.mjs --strict-audio
if ($LASTEXITCODE -ne 0) { Fail 'build.mjs 严格音频构建失败' }
node scripts/build-web.mjs
if ($LASTEXITCODE -ne 0) { Fail 'build-web 失败' }
$webHash = (Get-FileHash app\web\index.html -Algorithm SHA256).Hash.ToLower()
$webSize = (Get-Item app\web\index.html).Length
Write-Host "index.html $webSize bytes  $webHash"

if (-not $SkipAndroid) {
  Step '同步到 Android 工程'
  npx cap copy android
  if ($LASTEXITCODE -ne 0) { Fail 'cap copy 失败' }

  Step 'Gradle 双 flavor（必须 clean，否则包会变大）'
  $env:JAVA_HOME = 'C:\Program Files\Java\jdk-21'
  Push-Location android
  & .\gradlew.bat clean assembleWithVoskDebug assembleNoVoskDebug
  $code = $LASTEXITCODE
  Pop-Location
  if ($code -ne 0) { Fail 'gradle assemble 失败' }

  Step '复制并命名 APK'
  $fullApk = 'dist\Hangul30-' + $Version + '-android-with-vosk.apk'
  $liteApk = 'dist\Hangul30-' + $Version + '-android-lite.apk'
  Copy-Item android\app\build\outputs\apk\withVosk\debug\app-withVosk-debug.apk $fullApk -Force
  Copy-Item android\app\build\outputs\apk\noVosk\debug\app-noVosk-debug.apk $liteApk -Force

  Step 'APK 签名与内置内核'
  $signer = Join-Path $sdk 'build-tools\36.0.0\apksigner.bat'
  foreach ($apk in @($fullApk, $liteApk)) {
    & $signer verify --verbose $apk | Select-Object -First 1
    if ($LASTEXITCODE -ne 0) { Fail "$apk 签名校验失败" }
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $zip = [System.IO.Compression.ZipFile]::OpenRead((Resolve-Path $apk))
    $entry = $zip.Entries | Where-Object { $_.FullName -eq 'assets/public/index.html' }
    $sha = [System.Security.Cryptography.SHA256]::Create()
    $inner = (($sha.ComputeHash($entry.Open()) | ForEach-Object { $_.ToString('x2') }) -join '')
    $zip.Dispose()
    if ($inner -ne $webHash) { Fail "$apk 内置 index 与源文件不一致（$inner）" }
    Write-Host "$apk 签名通过，内置内核与源一致"
  }
}

if (-not $SkipWindows) {
  Step 'Windows 载荷'
  if (-not (Test-Path dist\windows)) { New-Item -ItemType Directory dist\windows | Out-Null }
  Copy-Item app\web\index.html dist\windows\index.html -Force
  Copy-Item app\web\favicon.svg dist\windows\favicon.svg -Force
  Copy-Item brand\exports\app-icon.ico dist\windows\app.ico -Force
  Copy-Item app\web\favicon.ico dist\windows\favicon.ico -Force
  Copy-Item app\web\favicon-32.png dist\windows\favicon-32.png -Force
  Copy-Item app\web\apple-touch-icon.png dist\windows\apple-touch-icon.png -Force
  Copy-Item app\web\icon-192.png dist\windows\icon-192.png -Force
  if (Test-Path dist\windows\audio) { Remove-Item dist\windows\audio -Recurse -Force }
  Copy-Item app\web\audio dist\windows\audio -Recurse -Force

  Step 'Inno Setup'
  $isccCandidates = @(
    (Join-Path $env:LOCALAPPDATA 'Programs\Inno Setup 6\ISCC.exe'),
    (Join-Path $env:LOCALAPPDATA 'Inno Setup 6\ISCC.exe'),
    'C:\Program Files (x86)\Inno Setup 6\ISCC.exe'
  )
  $iscc = $isccCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
  if (-not $iscc) { Fail "找不到 ISCC，试过：$($isccCandidates -join ' / ')" }
  & $iscc installer\hangul30.iss
  if ($LASTEXITCODE -ne 0) { Fail 'ISCC 失败' }
  $setup = 'dist\Hangul30-' + $Version + '-windows-setup.exe'
  if (-not (Test-Path $setup)) { Fail "安装包没生成：$setup" }

  Step '便携版 ZIP'
  $zipOut = 'dist\Hangul30-' + $Version + '-windows-portable.zip'
  if (Test-Path $zipOut) { Remove-Item $zipOut -Force }
  Compress-Archive -Path dist\windows\* -DestinationPath $zipOut -CompressionLevel Optimal
}

Step '校验值'
$sums = foreach ($f in Get-ChildItem dist\Hangul30-$Version-*) {
  "{0}`t{1}`t{2}" -f $f.Name, $f.Length, ((Get-FileHash $f.FullName -Algorithm SHA256).Hash.ToLower())
}
$sums | Set-Content "dist\SHA256SUMS-$Version.txt" -Encoding UTF8
$sums | ForEach-Object { Write-Host $_ }

Write-Host "`n完成：dist\Hangul30-$Version-* 与 SHA256SUMS-$Version.txt" -ForegroundColor Green
