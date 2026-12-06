# 0.23.2 完整版真机回归与四包验证（2026-12-06）

## 结论

0.23.2 修复了 0.23.1 完整版暴露的三项问题，并在真机追加验证 Android 17 的 16 KB 页对齐要求。完整版与轻量版均可覆盖安装，Windows 安装包与便携 ZIP 已重建并做启动验证。

- 拼读自测语音判分：不再无限等待；识别中可见，静默时约 12 秒由看门狗结束并回传 `empty`，页面提示“超时·仍可判”。
- SQLite 录音：`recording` 表保持 4 行，包含 11.321 秒的 `greeting-01` speak 录音、9.956 秒与 60.018 秒的 intro、4.833 秒的口述。
- 系统 TTS：原生桥可用；默认 `USAGE_ASSISTANCE_ACCESSIBILITY` 会落到 `STREAM_ACCESSIBILITY`（当时音量 6/100），改为 `USAGE_MEDIA` 后落到 `STREAM_MUSIC`（55/100），AudioTrack 实际写入 27,507 / 28,859 帧，`H30TtsDone` 正常回调。
- 16 KB 对齐：Vosk 0.3.47 的 `libvosk.so` 为 4 KB 对齐，升级 Vosk 0.3.75 后为 0x4000；JNA 同步升到 5.18.1，`libjnidispatch.so` 也为 0x4000。重装后启动不再出现“16 KB 对齐失败”的兼容性弹窗。

## 环境

- 真机：OnePlus `PLQ110`，Android 17，1272×2800，density 560 / override 476。
- WebView：CSS 427×941，dpr 2.975。
- 包名：完整版 `com.hangul30.app`，轻量版 `com.hangul30.app.novosk`，两者可共存。
- 安装：`adb install -r`，均返回 `Success`，保留原学习数据。
- 完整版 `versionCode 38` / `0.23.2`，最后安装 2026-12-06 14:51:52；轻量版 `versionCode 38` / `0.23.2-novosk`，最后安装 14:54:37。

## 修复 1：拼读自测语音判分

原实现用阻塞 `AudioRecord.read()`，只在下一帧读取后检查 12 秒截止，静默时可能永不退出，JS 也收不到任何状态。

- `VoskBridge.runRecognition()` 增加主线程 `Handler` 看门狗，`postDelayed(deadlineStop, 12400)`；到点置 `running=false` 并 `AudioRecord.stop()` 解阻；`finally` 移除回调；结束前 `emitStatus("done")`。
- `startCheckAsr()` 先设 `checkAsr={pending:true}` 并立即 `render()`，显示“正在识别…最多约 18 秒；没有结果也可以直接自判”。
- `armCheckAsrTimeout(18000)`；`H30SpeechStatus` 在 `loading` 时延到 90 秒并显示“正在加载内置韩语模型…”，`listening` 时恢复 18 秒；`H30SpeechResult` 与 `markCheck` 清理计时器。

真机复测：点击「语音判分」后立即出现识别中卡片；静默约 12 秒返回“没听清：empty”，右上角出现“超时·仍可判”，可直接点读对/读错继续。logcat 中 AudioRecord 正常 stop/release，无 ANR。

## 修复 2：SQLite 漏记跟读录音

原 `H30Db.saveProgress()` 只写 `intro.attempts` 与 `oral.attempts`，speak 录音仅 `state.speak.count++`。

- `defaultState()` 增加 `recordings: []`，`normalize()` 清洗并限 200 条。
- `recorder.onstop` 生成 `clipMeta`，所有录音（含 speak）追加到 `state.recordings`，再 `save()`；`clipPut` 写入 `kind`。
- `refreshClips()` 从 IndexedDB 全量重建；启动、录音后、删除/清空、导入后均调用。
- `H30Db` 在 intro/oral 后遍历 `recordings`，写 `recording` 表（`CONFLICT_REPLACE`）。

真机验证：升级后启动自动迁移原有 4 条录音，SQLite `recording` 从 3 行变 4 行；本次最终包再拉库仍为 4 行：

| id | task | duration |
|---|---|---|
| `greeting-01-1796532436783` | `greeting-01` | 11.321 |
| `intro-2026-12-06-1796532838901-1796532849781` | `intro-...` | 9.956 |
| `oral-100-1796533342873` | `oral-100` | 4.833 |
| `intro-2026-12-06-1796534110672-1796534170908` | `intro-...` | 60.018 |

## 修复 3：WebView 系统语音兜底

WebView 没有 `window.speechSynthesis`，原 `synth` 为 null，无离线 MP3 的文本会误报“系统也没有韩语语音包”。

- 新增 `TtsBridge.java`：`TextToSpeech.OnInitListener`，`setLanguage(Locale.KOREAN)`，暴露 `H30TTS.available()` / `speak(text, rate)` / `stop()`。
- `onDone/onError` 回调 `window.H30TtsDone`；`onInit` 回调 `window.H30TtsReady`。
- `MainActivity` 注入 `H30TTS`；Manifest 增加 `TTS_SERVICE` 的 `<queries>`。
- JS 不缓存 bridge，`nativeTts()` 动态读 `window.H30TTS`；`ttsReady()` / `nativeTtsState()` 支持 `yes/loading/no`；`speakTTSWithEnd` 保存 `nativeTtsPending`，`H30TtsDone` 链式结束；`stopSpeech` 调原生 `stop()`。
- 追加修复音频路由：`TtsBridge.onInit` 调 `setAudioAttributes(USAGE_MEDIA, CONTENT_TYPE_SPEECH)`。Android 17 上 TTS 默认走 `STREAM_ACCESSIBILITY`，实测该流音量只有 6/100，媒体流为 55/100；不改属性时 `available()` 仍为 yes、`speak()` 返回 id，但用户听不到。

真机验证：`H30TTS.available()="yes"`，`speak('안녕하세요')` 返回 `h30-2`，`H30TtsDone` 收到 `h30-2`；AudioFlinger 记录 `com.google.android.tts` 的 `AudioTrack`，`streamType: STREAM_MUSIC`，session 33201，`stop(...): called with 27507 frames delivered`；隔 10 秒再播，session 33241 写入 28,859 帧，系统冻结后能自动 unfreeze。

## 追加：Android 17 16 KB 页对齐

用户截图显示兼容性弹窗：`libjnidispatch.so：未知错误`、`libvosk.so：LOAD 区段未对齐`。

- 根因：`vosk-android:0.3.47` 的 `libvosk.so` 四个 LOAD 段 `p_align=0x1000`；Android 17 的 16 KB 页要求 `p_align>=0x4000`。
- 处理：升级 `withVoskImplementation` 到 `com.alphacephei:vosk-android:0.3.75`（依赖 JNA 5.18.1）。
- 验证：`llvm-readelf -l` 显示 `libvosk.so` 与 `libjnidispatch.so` 的 arm64 LOAD 段全部 `0x4000`；重装并启动完整版，兼容性弹窗不再出现。
- APK 的 `zipalign -c -P 16 -v 4` 通过，所有 `lib/arm64-v8a/*.so` 条目对齐 OK。

## 四包

| 包 | 大小 | SHA256 |
|---|---|---|
| `Hangul30-0.23.2-android-with-vosk.apk` | 151,864,033 | `d2bc4024ca4500b80716abe7f8829829c3226d5823f5dceec2d4161ada672aac` |
| `Hangul30-0.23.2-android-lite.apk` | 19,248,900 | `8fb1f34e1731aab5d0bd063148c5ab94835568df4f49738d5e0a6b846f45ea38` |
| `Hangul30-0.23.2-windows-setup.exe` | 10,688,735 | `5ca0cd5e7d22e1ce16271f89f37d45ea68fda05b7ae6563c29a7f85c9cf3ad04` |
| `Hangul30-0.23.2-windows-portable.zip` | 9,208,672 | `7e5fcd4a3f50e2721d4ebc5fbfb348ce502e1f0b20a73f83a16d172127f89fca` |

- Web 内核：`app/web/index.html` 1,618,003 bytes，SHA256 `d2ffcd7bcf54db42849bb2c45aefb3b1fcc0e0398d2e37ae0c47ee0604cdbc8d`；APK 内 `assets/public/index.html` 同哈希。
- 完整版 APK 含 1012 个唯一 MP3、4 个 `libvosk.so`（arm64/armeabi-v7a/x86/x86_64）；轻量版 1012 MP3、0 Vosk。
- Windows 安装包静默安装 `exit=0` 到 `%LOCALAPPDATA%\Hangul30`，注册表 `DisplayVersion=0.23.2`，1012 MP3；便携 ZIP 解压 1012 MP3，Edge app 窗口从 `file:///.../index.html` 打开到今日页 0/387。
- 校验清单：`dist/SHA256SUMS-0.23.2.txt`。

## 验证边界

- 拼读自测只验证静默超时与 `empty` 回传，未验证真实韩语朗读的识别准确率。
- TTS 只验证 AudioTrack 写入与回调链，未做听感的主观确认；设备侧蓝牙路由/媒体音量仍会影响外放。
- 轻量版只做覆盖安装与今日页启动回归，未重跑全部 18 个一级路由。
- Windows 包只做安装/解压与今日页启动，未重跑完整 30 路由交互矩阵。
- 无独立第二评审者。
