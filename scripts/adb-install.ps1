# 真机验收：装轻量包、启动、抓首屏截图与崩溃日志。
# 用法：pwsh -File scripts\adb-install.ps1 [-Apk dist\Hangul30-0.23.14-android-lite.apk]
param(
  [string]$Apk = ''
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root
$adb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'
if (-not (Test-Path $adb)) { Write-Host "找不到 adb：$adb" -ForegroundColor Red; exit 1 }

$devices = (& $adb devices) | Select-String 'device$'
if (-not $devices) {
  Write-Host '没有连接的设备。' -ForegroundColor Yellow
  Write-Host '1) 手机开「开发者选项 → USB 调试」，数据线连电脑，允许这台电脑调试'
  Write-Host '2) 重新跑本脚本；或 adb connect <手机IP>:<端口>（无线调试）'
  Write-Host '3) 没设备时按 docs\27-letter-nav-0.23.14.md 的手动清单在手机上过一遍'
  exit 2
}

if (-not $Apk) {
  $Apk = Get-ChildItem dist\Hangul30-*-android-lite.apk | Sort-Object LastWriteTime | Select-Object -Last 1 -ExpandProperty FullName
}
if (-not (Test-Path $Apk)) { Write-Host "没找到 APK：$Apk" -ForegroundColor Red; exit 1 }
Write-Host "安装 $Apk"

& $adb install -r $Apk
if ($LASTEXITCODE -ne 0) { Write-Host '安装失败（签名不一致时先卸载旧版：adb uninstall com.hangul30.app.novosk）' -ForegroundColor Red; exit 1 }

& $adb logcat -c
& $adb shell am force-stop com.hangul30.app.novosk
& $adb shell monkey -p com.hangul30.app.novosk -c android.intent.category.LAUNCHER 1 | Out-Null
Start-Sleep -Seconds 6

$shot = Join-Path $env:TEMP ('h30-device-' + (Get-Date -Format 'HHmmss') + '.png')
& $adb exec-out screencap -p > $shot
Write-Host "首屏截图：$shot"

Start-Sleep -Seconds 2
$errors = & $adb logcat -d -t 300 | Select-String 'FATAL EXCEPTION|AndroidRuntime|chromium.*Uncaught|Capacitor/Console.*Error'
if ($errors) {
  Write-Host "`n发现错误日志：" -ForegroundColor Red
  $errors | ForEach-Object { Write-Host $_.Line }
  exit 1
}
Write-Host "`n启动无崩溃。手动过一遍：字母表 → 点 ㄱ → ←/→ 循环 → 长按字母条试听 → 描红评分 → 进度页「40 音掌握」。" -ForegroundColor Green
