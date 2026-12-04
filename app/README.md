# app · 共用 Web 内核

M2 的第一块：一个不依赖框架、可离线双击运行的单页学习器。Windows 与 Android 共用这同一个 `index.html`，不写两套界面。

```
app/
└── web/
    ├── index.template.html   # 页面壳，三个占位符
    ├── styles.css            # 响应式：390px 手机单列 / 720px+ 桌面
    ├── app.js                # 路由、今日计划、FSRS、字母、场景、进度、音频播放
    ├── audio/                # 构建时从仓库 audio/ 复制，380 条 MP3
    └── index.html            # 构建产物（内联内容 + CSS + JS，可离线打开）

android/                      # Capacitor 8 壳，webDir 指向 app/web
capacitor.config.json
```

## 当前已实现

- **今日**：按开始日期算第 N 天，读取 `content/plan.yaml` 显示三块任务；30 天进度点；待学、到期、连续天数。
- **卡片**：字母 / 音变 / 句型 / 词汇共 260 张；先复习到期，再按日上限取新卡；四档评分（忘记 / 模糊 / 记住 / 简单），ts-fsrs 6（MIT）、目标留存 90%、最长 60 天；旧版固定间隔记录首次评分时迁移。
- **字母**：19 辅音 / 21 元音分组，点开看罗马字、代表音、例词。
- **场景**：12 个场景 150 句，逐句发音、整段连播、中文可隐藏。
- **跟读**：按场景选句，听原声 → MediaRecorder 录音 → 听我的 → 原声/我的 AB 对比；自评四维（流利度、连音、语调、准确度，1–5 分）。录音写入本机 IndexedDB（展示最近 30 条），自评写入进度 JSON，不进 SRS。
- **进度**：本机 localStorage；新卡上限可调；导出 `.h30`（含录音）或仅进度 JSON，导入自动合并录音；重置 30 天；录音库可回放/删除。
- **语音**：优先播放 `audio/` 下的离线 MP3（字母、音变、词汇、场景句），缺文件或播放失败才退回 `speechSynthesis` 的 ko-KR 系统音；场景连播逐句串接。

## 构建

```powershell
npm run build:web        # 生成 app/web/index.html
npm run build:android    # build:web + cap sync + gradlew assembleDebug
```

`build-web.mjs` 把 `data/content.bundle.json` 内联进 HTML，解决 `file://` 不能 `fetch` 本地 JSON 的问题。任何内容改动后重跑一次即可。

Android 构建需要 `JAVA_HOME` 指向 JDK 21、`ANDROID_HOME` 指向 SDK；本机 AGP 自带 aapt2 启动失败，`android/gradle.properties` 已用 `android.aapt2FromMavenOverride` 指向 Build-Tools 36 的 aapt2。

## 还没做

- Tauri 2 桌面壳与 Windows 安装包；当前 Windows 用 `dist/windows/Hangul30.bat` 的 Edge 应用窗口模式。
- FSRS 已接（M3），剩下 SQLite 与周预算硬约束；字母判分 C1–C8、录音持久化与四维自评已接（M5）、真机验收。
- 音频已接（M4，380 条合成音）；40 个字母音与最小对立对仍需真人重录；Android WebView 的 MP3 解码与 `speechSynthesis` 兜底需真机复测。
- 录音已接（M5 四维版）：安卓已声明 `RECORD_AUDIO`，Capacitor 的 `BridgeWebChromeClient` 会自动申请运行时权限；真机麦克风与录音格式尚未验证。录音存 IndexedDB；进度页可导出 `.h30`（进度 + 录音 base64）并完整导入，普通 JSON 只含进度。
- 平台适配层：现在直接用 localStorage 与浏览器下载；Android WebView 的 blob 下载可能不落盘，`.h30` 在安卓上的保存/分享入口仍需原生 adapter（M6）。
