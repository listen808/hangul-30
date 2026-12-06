# 0.23.6 原生修复与交互打磨

日期：2026-12-07
范围：Android 原生壳、底部 dock、软键盘、备份 / TTS / ASR 桥，以及配套 Web 交互。课程内容、音频与品牌视觉不变。

## 一、底栏抖动：根因与修复

旧规则在宽度 ≥720px 时把 `.tabbar` 改成 `position: sticky`，它仍参与普通文档流。短页面里 sticky 元素停在内容末尾，而不是视口底部，所以切页时底栏会随页面高度上下跳。

- 1100×760 实测：today 顶 691、search 顶 351、start 顶 660。
- 改为 `position: fixed` 后，桌面端做成居中浮动 dock：宽 `min(760px, calc(100% - 40px))`，`bottom: 14px`，16px 圆角，淡阴影；移动端保持全宽贴底。
- 修复后 1100×760：today / search / start 均为 `top 676 / bottom 746 / left 170 / right 930`。
- 390×844：today / search 均为 `top 775 / bottom 844`。320×720：today / search / stats / speak 均为 `top 651 / bottom 720`，无横向溢出。

另外两处会造成「看起来在抖」的问题一并处理：

- 0.23.3 的覆盖规则把底栏背景改回 `rgba(255,253,247,.96)`，内容会透出来。现改回不透明 `var(--paper)`。
- 原 tab 按下有 `translateY(1px)`，激活后又回 `none`，形成 1px 纵向位移。现只保留背景色与图标透明度反馈，不做纵向位移。

合成层方面，`.tabbar` 与 `.playerbar` 去掉了 `backdrop-filter: blur(...)`，避免滚动或键盘变化时反复重绘；底栏增加 `translateZ(0)`、`backface-visibility: hidden`、`contain: layout paint`。播放条底距按固定 dock 重新计算：移动端与 dock 间距 7px，桌面端 8px，不再压住 dock。

## 二、软键盘与视口

`app.js` 末尾新增 `watchKeyboardDock()`：记录聚焦前的 `visualViewport.height`，键盘弹起时给 `body` 加 `kb-open`。CSS 对 `.tabbar`、`.playerbar`、`.toast` 使用 `opacity: 0; visibility: hidden; pointer-events: none`，隐藏而不是让固定栏跟着缩小的视口跑。

真机 427×941 CSS 视口：搜索框聚焦后 dock 完全消失，页面正常缩短；按返回键收起键盘后 dock 回到 `top 855.5`，无残留、无重影。

`AndroidManifest.xml` 的 Activity 补 `android:windowSoftInputMode="adjustResize"`，让 WebView 随键盘缩放；application 补 `android:enableOnBackInvokedCallback="true"`，保留预测式返回。

## 三、Android 系统栏与启动主题

- `MainActivity.applySystemBars()` 同时使用 legacy `SYSTEM_UI_FLAG_LIGHT_STATUS_BAR/NAVIGATION_BAR` 与 `WindowInsetsControllerCompat`，并在 `onWindowFocusChanged(true)` 重施，避免被 Capacitor 或系统恢复成白色图标。
- 状态栏与导航栏底色设为纸色 `#FFFDF6`；WebView 背景同色，关闭 overscroll。
- `styles.xml` 的 `AppTheme.NoActionBarLaunch` 补 `postSplashScreenTheme`、纸色 splash；`AppTheme.NoActionBar` 补 `forceDarkAllowed=false` 与浅色系统栏。
- 真机截图确认状态栏图标由白色变为深色。

## 四、原生桥

### 备份

`BackupBridge` 改为系统 `ACTION_CREATE_DOCUMENT` 另存为：

1. 先把进度 JSON 写入缓存文件；
2. 用户选择目标位置后复制到目标 `Uri`；
3. 成功 / 取消都回传 `H30BackupDone(true/false)`；
4. `ACTION_SEND` 只作为没有文件选择器时的兜底。

JS 侧 `deliverBlob` 不再一打开选择器就 `markBackup()`，而是等 `H30BackupDone` 成功后才记录备份时间。取消时提示「已取消导出，备份提醒保留」。

真机实测：取消后 `lastBackupAt` 仍为 `null`；保存后变为 `2026-12-06T21:27:43.696Z`，文件实际写到 `/storage/emulated/0/ 我的文件/hangul30-progress-2026-12-07.json`。

### TTS

`TtsBridge` 增加 `currentId`：`speak` 记录 utteranceId，`stop()` 向 Web 回传当前 ID 的 `H30TtsDone`，并新增 `shutdown()` 释放引擎。JS 的 `H30TtsDone(id)` 只结束匹配 ID 的 pending，`nativeTtsPending` 改为 `{id, cb}`，避免旧朗读结束误关新播放条。

CDP 实测：`speak("안녕하세요")` 返回 `h30-1`，250ms 后 `stop()`，1.2 秒内收到 `H30TtsDone("h30-1")`。

### ASR / 麦克风权限

两个 flavor 的 `SpeechBridge` 都把权限判断前置并集中，保存 `pendingLang` 与 `awaitingPermission`：

- 授权成功后 `onPermissionResult` 自动 `startNow(pendingLang)`，不再要求用户点第二次；
- 拒绝时回传中文「麦克风权限未开启」；
- Vosk 分支走同一权限入口；
- `MainActivity` 转发 `onRequestPermissionsResult`，并在 `onDestroy` 释放识别器。

JS 侧收到 `permission` 时不再清空 `asrProbe/checkAsr`，而是保留等待态并提示「授权后会自动开始」，给 30 秒等待窗口；授权后由原生 `H30SpeechStatus('system')` 接续。

真机点「语音判分」后直接进入「正在识别」加载态，无需再点第二次。本次设备麦克风已是授予态，未复现拒绝分支。

## 五、生命周期

`MainActivity` 持有 `BackupBridge / SpeechBridge / TtsBridge` 实例；`onDestroy` 中调用 `speechBridge.shutdown()`、`ttsBridge.shutdown()`，并注销预测式返回回调，避免 WebView JS 接口长期持有 Activity。`H30Db` 与识别器同样在销毁时释放。

## 六、回归与产物

- Web：`npm run build:web` 通过，387 卡 / 230 句 / 1015 条音频 / 缺失 0。
- 桌面 1100×760、390×844、320×720 关键路由确认 dock 固定、无横向溢出。
- 真机 OnePlus `PLQ110` / Android 17：完整版覆盖安装 `Success`；系统栏、底栏、键盘、备份、TTS 回调均已验证。
- APK 两包 `zipalign -c -P 16 4` 均为 `Verification successful`；签名仍为 Android Debug 证书。
- Windows 便携 ZIP 1,014 项、其中 1,012 个 MP3，逐项读取无损坏。
- Web 内核：1,712,059 bytes / SHA256 `999E006C27470EAC0E5F31C610F369A6A166039713E4B305498A01B1A9EE1ABE`。

四包（大小 byte / SHA256）：

- 完整版 APK：144,943,371 / `7F55190423DE9383E46AB219BF85B071CF5A2857224DABF4338E79F190D78E11`
- 轻量版 APK：19,337,993 / `FBBC75691EC10E3850EA5AF30DD47A1B964D23DAAC0B5314C2D5ABAADBB50994`
- Windows 安装包：10,702,822 / `0CA42FB45DE6434D0C730997EEA05EF86E8533317FF2F7EF6400916DD8A661CB`
- Windows 便携 ZIP：9,215,559 / `7A43925BBDFE9594D8E46A3F1A27CA80A7F9B248CB813897A4228C6F0C06A474`

## 七、边界

- Windows 壳仍是 Edge `--app` + `file://`，本轮没有重做 Win32 / Tauri 原生层。
- 未做权限拒绝分支的真机实测；未用真人韩语走完 20 词判分。
- 未做逐帧动效录屏与完整 WCAG / axe 审计。
- 仍未接系统通知 / 后台提醒；release 仍沿用 debug 签名。
