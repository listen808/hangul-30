# 双端构建方案：Windows 桌面 + Android 手机

> 结论：一套 Web 内核（HTML/CSS/JS）装进两个原生壳——Windows 用 Tauri 2，Android 用 Capacitor 8。不做两套代码，不为平台写分支逻辑，只在四个适配点分叉：存储、文件、麦克风、分享。
> 仓库只在本机，APK 与安装包都手动侧载，不接应用商店、不做自动更新。

---

## 一、共享内核原则

```
app/
├── web/                 # 当前已落地：无框架单页内核（HTML/CSS/JS）
│   ├── index.template.html
│   ├── styles.css
│   ├── app.js
│   └── index.html       # build-web 内联产物，可直接双击
└── platforms/           # 套壳时才生成
    ├── windows/         # Tauri 2：src-tauri/
    └── android/         # Capacitor 8：android/ Gradle 工程
```

M2 先做 `web/`：今日计划、260 卡 SRS 预览、40 音表、150 句场景、进度导入导出；Tauri / Capacitor 壳在 M2 后半段接上。`web/` 内不出现平台判断，差异后续只落在 storage / files / mic / share 四个适配器。

| 适配点 | Windows 实现 | Android 实现 |
| --- | --- | --- |
| storage | `tauri-plugin-sql`（SQLite 文件在 `%APPDATA%\hangul30\`） | `@capacitor-community/sqlite`（app 私有目录） |
| files | `tauri-plugin-fs` + 系统保存对话框 | `@capacitor/filesystem` + 系统分享 |
| mic | `navigator.mediaDevices`（WebView2）+ 权限桥 | `MediaRecorder` + `RECORD_AUDIO` 权限 |
| share | 复制到剪贴板 / 打开资源管理器 | 系统分享面板（发到微信/文件管理器） |

---

## 二、Windows 端（Tauri 2）

### 环境

| 依赖 | 版本 | 说明 |
| --- | --- | --- |
| Node | 22 LTS | 与当前机器一致 |
| Rust | stable + `x86_64-pc-windows-msvc` | 只需安装一次，之后不写 Rust 代码 |
| MSVC Build Tools | 2022 | Tauri 编译依赖 |
| WebView2 | 系统自带或内置 bootstrapper | Win10 1803+ 多数已有 |

### 关键配置

| 项 | 取值 |
| --- | --- |
| 窗口 | 默认 1100×760，最小 900×640，可缩放 0.9–1.5 |
| 安装包 | NSIS（首选）+ MSI（备用），单文件、可选安装目录 |
| 标识 | `com.hangul30.app` |
| 数据目录 | `%APPDATA%\hangul30\`：`hangul30.db`、`recordings\`、`backup\` |
| 权限 | 只申请麦克风；不申请网络（局域网同步时临时开本地端口） |
| 更新 | 关闭自动更新，版本手动替换安装包 |

### 打包

```
npm install
npm run build:web        # 先产出 app/web/index.html
# 壳工程接上后：
npm run tauri build      # 产出 target/release/bundle/nsis/*.exe 与 msi/*.msi
```

验收：在一台没装 Node、没装 Rust 的干净 Win10 上安装 → 打开 → 断网 → 拼读、录音、导出全部可用。

---

## 三、Android 端（Capacitor 8）

### 环境

| 依赖 | 版本 | 说明 |
| --- | --- | --- |
| JDK | 21 | Gradle 需要 |
| Android SDK | Platform 35 + Build-Tools 35 | 用 Android Studio 或 cmdline-tools |
| Gradle | 由 wrapper 固定 | 不手动升级 |

### 关键配置

| 项 | 取值 |
| --- | --- |
| minSdk / targetSdk | 26 / 35 |
| 屏幕 | 锁定竖屏；适配 360dp 宽的小屏 |
| 权限 | `RECORD_AUDIO`；`INTERNET` + `ACCESS_NETWORK_STATE` 仅在启用局域网同步时需要 |
| 存储 | 全部走 app 私有目录，不申请外部存储权限 |
| 返回键 | 映射为页面返回，根页面二次确认退出 |
| 签名 | 本地 keystore（`.gitignore` 排除），侧载安装，不进制作者签名体系 |

### 打包

```
npx cap sync android
cd app/platforms/android
./gradlew assembleRelease       # 产出 app-release.apk
```

验收：真机（Android 10 与 14 各一台）安装 → 飞行模式 → 复习、听辨、录音、导入导出全部可用。

---

## 四、双端差异清单（必须在实现里显式处理）

| 能力 | 桌面 | 手机 | 处理 |
| --- | --- | --- | --- |
| 한글 输入 | 内置两벌式软键盘 + 系统 IME | 不要求输入 | 手机题型改「选音节块」 |
| 录音 | 桌面可长时间录（1 分钟自介） | 单段 ≤ 60 秒，避免后台被杀 | 分句录，自动拼接 |
| 影子跟读 | 0.8x/1.0x + 逐句循环 | 只保留 0.8x，锁屏不暂停 | 手机用 Wake Lock |
| 长文讲解 | 完整显示 | 折叠成卡片，一屏一题 | 同一份内容，两种渲染 |
| 数据导出 | 存到「文档」目录 | 走系统分享 | 统一 `.h30` 包格式 |
| 提醒 | 系统通知（可选） | 系统通知（可选） | 均需用户授权，不默认开启 |

---

## 五、进度同步（本地、无云）

`.h30` 包结构（v0.6 实际实现，单文件 JSON 容器）：

```
hangul30-backup-2026-12-04.h30
{
  "format": "hangul30.h30",
  "version": 1,
  "app": "0.12.0",
  "exportedAt": "2026-12-04T...",
  "progress": { ... },          // 与 localStorage 同结构
  "recordings": [               // 可选；每条录音 base64 内嵌
    { "id","task","scene","kr","createdAt","duration","mime","data" }
  ]
}
```

M6 若换 SQLite，可改为 zip：`progress.json` + `recordings/` + `manifest.json`（版本、导出时间、校验和）；当前实现优先跨 Windows/Android WebView 可用，不依赖解压库。0.6.2 起安卓导出不再依赖 WebView 的 blob 下载：`BackupBridge` 把 base64 写入应用缓存 `exports/`，再经 FileProvider 打开系统分享面板，由用户选「保存到文件」或发给微信/网盘；桌面仍走浏览器下载。0.6.3 修掉了分享桥在 `JavaBridge` 线程调用 `WebView.getUrl()` 的崩溃，来源校验改为只在本地页面暴露接口。0.6.4 把导入 input 的 `accept` 放宽为 `*/*`，避免安卓文件选择器按 MIME 过滤掉 `.h30`；解析前去除 UTF-8 BOM，并提示空文件/读取失败。

| 方式 | 步骤 | 冲突处理 |
| --- | --- | --- |
| 手动导出/导入 | 桌面导出 `.h30` → 微信/数据线传到手机 → 手机导入 | v0.6：进度覆盖、录音按 id 合并；不做时间比较和自动备份。M6 再加 `exportedAt` 比较与旧库备份 |
| 局域网直传（M6 可选） | 进度页「发起直传」生成邀请码 → 另一台粘贴后生成应答码 → 发起方回填后 WebRTC 直连 | 0.16 已实现；无服务器、无端口，接收端先备份再导入 |

不做的事：账号、云盘、自动合并、多人共用。单人单机工具，同步只是搬运。

---

## 六、测试矩阵（M6 必过）

| 维度 | 用例 |
| --- | --- |
| 系统 | Win10 22H2、Win11 23H2；Android 10、13、16 |
| 屏幕 | 桌面 1280×800 / 1920×1080 / 缩放 125%；手机 360dp、412dp |
| 网络 | 飞行模式全程可用；局域网同步在无外网时可用 |
| 权限 | 拒绝麦克风后仍能复习与拼读；重新授权后录音恢复 |
| 数据 | 导入旧版本库触发迁移；导入损坏包给出明确报错且不覆盖原库 |
| 音频 | 蓝牙耳机切换、静音模式、媒体音量 0 时的提示 |
| 长时 | 手机连续 40 分钟复习不被系统杀；桌面连续 2 小时无内存增长异常 |

---

## 七、工作量与顺序

| 步骤 | 内容 | 预估 |
| --- | --- | --- |
| 1 | 共用内核跑通（浏览器里先用） | 与 M2–M5 合并 |
| 2 | Tauri 壳：窗口、SQLite、文件、录音权限 | 1–2 天 |
| 3 | Windows 安装包 + 干净机验收 | 0.5 天 |
| 4 | Capacitor 壳：竖屏、权限、返回键、分享 | 1–2 天 |
| 5 | APK 签名 + 真机验收 | 0.5 天 |
| 6 | 导出/导入 + 局域网直传 | 1 天 |

环境搭建是最容易卡住的一步：Rust 工具链与 Android SDK 各约 20–40 分钟下载，建议一次装好再做壳。

---

## 八、风险与降级

| 风险 | 表现 | 降级 |
| --- | --- | --- |
| Rust 编译失败（MSVC 缺失） | `tauri build` 报 link.exe 找不到 | 装 VS Build Tools 的「C++ 桌面开发」组件；仍不行就先发 PWA |
| Android SDK 下载慢 | Gradle 首次构建卡在下载 | 配国内镜像；或先只做 Windows |
| WebView2 在旧机器缺失 | 装完白屏 | 安装包带 bootstrapper，检测后静默安装 |
| 手机录音被系统中断 | 来电/锁屏导致录音截断 | 分句录、每句独立文件、失败可重录 |
| 双端字体不一致 | 韩文排版错位 | 打包 Pretendard（SIL OFL）子集，两端同一字体 |
| 侧载被拦截 | 安卓提示「未知来源」 | 安装说明里写清开启路径；不上架、不签名分发 |

---

## 九、发布与维护

- 版本号 `0.x.y`：内容更新不算新版本，只有壳或逻辑变更才升。
- 每次升级前自动备份 `hangul30.db`，保留最近 7 份。
- 卸载不删数据（安卓默认会删私有目录，导出包是唯一保险）。
- 仓库不配 remote；备份 = 整个目录打 zip 存到自己的移动硬盘或私有网盘。

---

## 十、发布前检查清单（M6 逐项打勾，缺一项不发）

**Windows**

1. `npm ci` 干净安装 → `npm run build` → `npm run tauri build` 三步全绿。
2. 在一台**没装 Node / Rust / WebView2** 的干净 Win10 上安装，打开不白屏。
3. 断网后走完：拼读 → 复习 → 录音 → 导出，全部可用。
4. 拒绝麦克风 → 复习与拼读仍可用；重新授权 → 录音恢复。
5. 导出 `.h30` → 在另一台机器导入，进度与录音都在。
6. 安装包 ≤ 45 MB；冷启动 ≤ 1.5 s；连续 2 小时无内存异常增长。

**Android**

1. `npx cap sync android` → `./gradlew assembleRelease` → 签名 APK。
2. 真机 Android 10 / 13 / 16 各一台，侧载安装成功（未知来源提示路径写进说明）。
3. 飞行模式下：复习、听辨、录音、导入/导出全部可用。
4. 返回键、竖屏锁定、360 dp 小屏、刘海/挖孔屏排版正常。
5. 权限拒绝与重新授权两条路径都验证；录音被来电打断后可重录。
6. 卸载前提示导出；APK ≤ 45 MB。

**内容与合规**

1. `node scripts/build.mjs` 校验通过：40 字母、5 组分类、7 代表音、260 张卡、150 句、30 句型。
2. `audio/manifest.yaml` 每条都有 `license` 与署名；无 `synthetic` 混进对立对/字母。
3. 仓库内无第三方课程音视频、教材页、真题；`git status` 干净。
4. `CHANGELOG.md` 记录本次改动；版本号 `0.x.y` 只随壳或逻辑变更递增。
5. 升级安装前自动备份 `hangul30.db`，保留最近 7 份。

---

## 十一、故障排查表（按症状查）

| 症状 | 最可能的原因 | 处理 |
| --- | --- | --- |
| `tauri build` 报 `link.exe not found` | 缺 MSVC C++ 组件 | 装 VS Build Tools 的「使用 C++ 的桌面开发」 |
| 装完白屏 | 缺 WebView2，或资源用了绝对路径 | 内置 bootstrapper；检查 `base` 与相对路径 |
| SQLite 打开失败 | capability 未注册、目录无写权限 | 查 `tauri.conf.json` 的 plugin 权限；确认 `%APPDATA%` 可写 |
| 录音无声 | 权限被拒、采样率不匹配 | 查 `RECORD_AUDIO`；统一 44.1 kHz 单声道 |
| APK 覆盖安装失败 | 签名或 applicationId 冲突 | 先卸载旧版；不要中途改包名 |
| 中文/韩文显示成方框 | 字体子集缺字 | 补 Noto Sans KR 回退，或扩大子集 |
| 音频与动画不同步 | 未预加载下一题 | 提前 1 题 decode；播放前 `await` 就绪 |
| 导入包报错 | schema 版本不匹配或包损坏 | 走迁移脚本；校验 `manifest.checksum`，失败不动原库 |
| Gradle 卡在下载 | 网络被墙 | 配阿里云/腾讯 Maven 镜像；或先只发 Windows |
| 包体超 45 MB | 音频码率过高、误塞 ONNX/FFmpeg | 音频降 48 kbps；剔除非必要依赖；拆非首屏资源 |
| 手机录音被系统杀掉 | 后台限制、锁屏 | 分句录、每句独立文件、加 Wake Lock |

---

## 十二、M2 进展记录（2026-12-04）

- 共享内核落地为 `app/web/`：`index.template.html` + `styles.css` + `app.js`，构建时把内容包、CSS、JS 内联成单个 `index.html`（约 168 KB），`file://` 双击即可用，不依赖 fetch 或本地服务器。
- 页面：今日计划（读 `content/plan.yaml`）、260 卡 SRS 预览、40 音字母表、12 场景 150 句、进度与 JSON 导出/导入。
- 响应式在 390×900 与 760 宽下实测无横向溢出；390 宽时底部五栏、卡片、字母 5 列均正常。
- 调度已换 ts-fsrs 6（目标留存 90%、四档评分、最长 60 天）；语音用 `speechSynthesis` 的 ko-KR，本机已检测到韩语语音。
- **Android 壳已落地**：Capacitor 8.6.3，`webDir` 指向 `app/web`，包名 `com.hangul30.app`，minSdk 24 / target 36，竖屏锁定，应用名「한글 30」；0.3.0 产出 4.3 MB debug APK，带自绘 ㅎ 图标、奶油启动图、状态栏安全区与返回键回退。0.4.0 把 380 条音频随 `cap sync` 打进 `assets/public/audio`，APK 9.1 MB；0.6.1 增加跟读、四维自评、IndexedDB 录音库与 `.h30` 备份恢复，声明 `RECORD_AUDIO` 与 `MODIFY_AUDIO_SETTINGS`，由 Capacitor 的 `BridgeWebChromeClient` 申请运行时权限。0.6.2 在 `MainActivity.onCreate` 注册 `H30Native` JS 接口，`BackupBridge` 用 FileProvider 打开系统分享保存 `.h30`；0.6.3 修复该桥在 JavaBridge 线程调用 WebView 方法导致的崩溃；0.6.4 放宽导入选择器；0.7.0 增加拼读自测、检查点与 30 句型页；0.8.0 增加音变规则页与 1 分钟自介；0.9.0 增加学习台账与影子跟读；0.10.0 增加自制卡片 CRUD、台账草稿一键转卡与场景 A/B 角色折叠；0.11.0 增加音变「听音选写法」纯听辨；0.12.0 增加 7 代表音例词与「词 → 选收音」7 题。`versionCode 17`，`versionName 0.12.0`。本机无模拟器/真机，尚未做安装后完整运行验证。
- **Windows 便携版**：`dist/Hangul30-0.12.0-windows-portable.zip`（3,053,611 bytes，SHA256 前16 `7F61C0D6CBC9DF35`），双击 `Hangul30.bat` 用 Edge 的 `--app` 无边框窗口打开 `index.html`，`audio/` 与 `index.html` 同级；独立 profile 存在同目录，实测窗口标题与页面正常，音频按钮可播放本地 MP3；跟读页首次录音会触发 Edge 麦克风授权，录音写入 IndexedDB 后刷新仍在，进度页可回放/删除并导出 `.h30`。0.12.0 新增 7 代表音与结营线，桌面下载仍走浏览器。
- **0.12.0 包**：Android APK `dist/Hangul30-0.12.0-android-debug.apk` 9,241,040 bytes，SHA256 前16 `7609DFA23C4D22C2`；`versionCode 17` / `versionName 0.12.0`。Windows 便携版 ZIP 3,053,611 bytes，SHA256 前16 `7F61C0D6CBC9DF35`。
- Android 构建踩坑：AGP 8.13 自带 aapt2 在本机启动失败，已在 `android/gradle.properties` 设 `android.aapt2FromMavenOverride` 指向 Build-Tools 36 的 aapt2；Gradle wrapper 下载被证书链拦住，改用本地 Gradle 8.14.3 发行版构建。
- 未做：Tauri 2 原生壳（本机缺 MSVC `link.exe`，无法编译）、SQLite、真人字母音/最小对立对、Android 真机上的音频解码、麦克风、IndexedDB 与分享面板验证。`.h30` 的 Java bridge 已在 Edge 里用桩函数验证参数（JSON 564 字节、含 1 条录音的包 28,444 字节 base64），但 FileProvider 到系统「保存到文件」的最后一跳仍需真机确认。

---

## 十三、0.13.0 原生层与安装包（2026-12-04）

- **Android SQLite 七表**：新增 `android/app/src/main/java/com/hangul30/app/H30Db.java`，实现 `meta / card_state / session / checkpoint / mistake / recording / external_ref` 七张表（schema=1）。Web 内核每次 `save()` 同步一份进度 JSON 到 `meta.progress_json`，并把状态拆进 `card_state`（FSRS 字段）、`session`（日期/新卡/复习）、`checkpoint`、`mistake`（lapses>0）、`recording`（自介录音元数据）、`external_ref`（学习台账）。`loadState()` 在 localStorage 为空时读 SQLite；页面启动 500ms 后还有一次 `restoreFromDbIfNeeded()` 兜底，避免 WebView 注入时序导致漏读。
- **SQLite 验收**：桌面用桩对象验证「save 写入 → localStorage 清空 → reload 从 SQLite 恢复」链路，恢复出 `seen=1` 与 `grammar.quizLast=88`；APK dex 已确认包含 `H30Db`/`H30Db$DbHelper`。真实 Android 数据库读写在真机上尚未运行验证。
- **安卓系统语音判分**：新增 `SpeechBridge.java`，`SpeechRecognizer` + `ko-KR` + `EXTRA_PREFER_OFFLINE`，结果通过 `window.H30SpeechResult` 回传。拼读自测页只在 `window.H30Speech` 存在时显示「系统语音判分」；识别到目标词自动判对，识别错则展示转写文本并让用户手判。离线可用性取决于手机是否安装韩语离线识别包；桌面无此按钮。
- **Windows 安装包**：新增 `installer/hangul30.iss`，用 Inno Setup 6.7.3 编译为 `dist/Hangul30-0.13.0-windows-setup.exe`，安装到 `%LOCALAPPDATA%\Hangul30`，开始菜单/桌面快捷方式直接以 Edge `--app` 打开内置 `index.html`，profile 在 `%LOCALAPPDATA%\Hangul30\profile`。静默安装到临时目录验证：退出码 0、577 个 MP3、`index.html` 含 `phrases-b` 与 A/B 音轨，卸载后目录清空。Tauri 仍未编译，安装包不依赖 Tauri。
- **包体**：APK `dist/Hangul30-0.13.0-android-debug.apk` 12,546,916 bytes，SHA256 `C0B108480DA443AFB326DF26C6097558FED1042E7523BCAF493FEA80CE87A5FA`；`versionCode 18` / `versionName 0.13.0`。Windows 安装包 7,200,523 bytes，SHA256 `C57AFBFBD8F08F2DEDAB75B9A8E8CF44717BB7CCE3C20A878A0EAA37236B76BF`。便携 ZIP 5,335,757 bytes，SHA256 `958540ECFE7A68247365D44A01DBB3BBE774D5DAE22795A758E5E628DBD8DBCD`，577 个 MP3。
- **仍缺**：40 字母真人录音（仍是 Edge TTS 合成音）、Android 真机上的音频/麦克风/IndexedDB/`H30Db` 运行验证（`adb devices` 仍为空）、桌面 ASR。
---

## 十四、0.14.0 拼块/盲拼/预算/备份（2026-12-04）

- **Web 内核**：新增 `#/spell` 与 `spellView`、`startSpellQuiz`、`spellSubmit`、`spellNext`；`state.spell` 存初/中/终声选择与输出、最近 12 轮盲拼。`composeSyllable` 用 Unicode 公式合成，`repJong` 显示代表音。
- **周预算**：`WEEK_BUDGET = [60,84,86,30]`，`weekOfDay` / `dayFromDateKey` / `weekNewCount` / `allowedNew`；Today 显示“本周新卡 x / 预算”，`startSession` 与 `cardsView` 均使用 `allowedNew`。实测把当日 `log.new` 写成 60 后，Today 显示 60/60、待学新卡 0，点开始被拦下并提示“本周新卡已到 60 张上限”。
- **备份**：`.h30` 新增 `checksum`（FNV-1a，8 位十六进制，覆盖 `progress` + `recordings`）；导入校验失败会提示“校验和不匹配”。导入前把当前进度存进 `localStorage` 的 `hangul30.preimport`，进度页可一键「恢复导入前进度」。旧 0.13 备份无校验和，仍可导入。
- **Windows**：安装到 `%LOCALAPPDATA%\Hangul30`，开始菜单/桌面快捷方式仍用 Edge `--app`；静默安装到临时目录验证 exit=0、577 MP3、`index.html` 含 `spell-quiz-start` 与 `bundleChecksum`，卸载后目录清空。
- **Android**：`npx cap sync android` 后 Gradle 构建成功，`versionCode 19` / `versionName 0.14.0`；APK 内含 577 MP3、`H30Db`/`SpeechBridge` 仍在。**用户安卓真机反馈：40 字母 A/B 双音轨均可播放，.h30 导出与回导正常，跟读录音可用（录音库 1 条、跟读自评均分 3.0）。** SQLite 实际读写与系统 ASR 仍未在同一台真机上完整验证。
- **包体**：APK `dist/Hangul30-0.14.0-android-debug.apk` 12,541,102 bytes，SHA256 `5EE5215BAE619E16AB1D6DC1A10CDCF9717E2FBA979177BB5A9EA7DE7E5C2047`。Windows 安装包 `dist/Hangul30-0.14.0-windows-setup.exe` 7,203,424 bytes，SHA256 `872A7AF76D5F57D76DB527EDFA74CFAE7F5CFF8F799F58915D7C49274632A4AA`。便携 ZIP `dist/Hangul30-0.14.0-windows-portable.zip` 5,339,471 bytes，SHA256 `9045F761CFDC8E94D83CF76657CF8D5261CE49AB5F41CDA46C639D5ED7007FD3`，583 entries / 577 MP3 / 无 profile。
- **仍缺**：40 字母真人录音、桌面 ASR、桌面 SQLite、局域网直传、安卓 SQLite/系统 ASR 真机验证。

---

## 十五、0.15.0 桌面 SQLite 与两端 ASR 自检（2026-12-04）

- **桌面 SQLite**：构建时把 `sql.js` 1.13.0 的 `sql-wasm.js` 与 660 KB WASM 以 base64 内联进单文件 `index.html`；启动 `initDesktopDb()` 从 IndexedDB `hangul30.sqlite` 读数据库字节，没有库就新建七表。`save()` 写 localStorage 后 350ms 去抖 `syncDesktopDb()`，把 `seen/log/checkpoints/library/intro` 拆进 `card_state/session/checkpoint/mistake/recording/external_ref`，完整 JSON 放 `meta.progress_json`；localStorage 清空后可从 SQLite 恢复。
- **桌面 SQLite 实测**：Edge `file://` 载入 1,315 KB 单文件，进度页显示「本机 SQLite（sql.js）七表 · 卡 1 / 会话 1」；「SQLite 自检」显示「写入/读取通过 · 7 表 · 2033 字节」。评分后卡数从 1 变 2；清空 localStorage 再 reload，恢复 `seen=1`、`1/260` 与自检通过。
- **桌面 ASR**：`speechStart()` 在无 `H30Speech` 时构造 `SpeechRecognition/webkitSpeechRecognition`，`ko-KR`、`maxAlternatives=3`，结果回传 `H30SpeechResult`；拼读自测页出现「系统语音判分」，进度页显示「Edge 系统语音识别 · 可能需联网 · 测试」。Edge 实测构造器存在，实际识别需麦克风授权。
- **安卓自检**：`H30Db.selftest()` 往 `meta.selftest_nonce` 写时间戳再读回，返回 `ok/writeRead` 与七表行数；`testAsr()` 复用 `SpeechBridge`，转写只显示在进度页，不写学习记录。0.15 APK 真机已点「SQLite 自检」：写入/读取通过、七表、1723 字节；数据层显示卡 5 / 会话 1 / 检查点 0 / 录音 0。用户真机反馈该系统没有韩语识别服务，安卓 ASR 在该机不可用；拼读自测继续用自判。
- **包体**：APK `dist/Hangul30-0.15.0-android-debug.apk` 13,034,038 bytes，SHA256 `93FF96A7E4BF2DDDB62B7D0A2F676130005D82A932766BE3CAC719AE6907AAEA`，`versionCode 20` / `0.15.0`，577 MP3；安装包 7,549,476 bytes，SHA256 `DB1F4F08F01D7198DEB6BC568FB9302517EC4859245C8272E5078977E8AF3590`；便携 ZIP 5,772,024 bytes，SHA256 `AF623F1BD4562431974D7F38594633C602FE6CC01A26321D35908F7905B89513`，583 entries / 577 MP3。
- **安装验证**：静默安装到临时目录 exit=0，577 MP3、`index.html` 1,346,594 bytes，卸载 exit=0 且目录清空。
- **0.15 状态**：40 字母真人录音仍缺；局域网直传与安卓 Vosk 已在 0.16.0 补上（见第十六节）。

## 十六、0.16.0 局域网直传与安卓离线 ASR（2026-12-04）

- **局域网直传**：进度页新增「局域网直传」区块，`lanMakeOffer()` / `lanAccept()` / `lanConnect()` 用 `RTCPeerConnection` + `h30` data channel 手动交换邀请码和应答码。`iceServers: []`，同一 Wi-Fi 下走 host candidate，不经过云端；接收端复用 `applyBundle()`，先校验 checksum、写入导入前备份，再恢复录音。
- **直传实测**：Edge 两个标签页，邀请码 1,052 字符、应答码 1,052 字符；发起方显示「已发送 0 条录音，等待对方写入」，接收方显示「已接收并导入，可以关闭了」，两边无 JS 异常。0 条录音是因为测试环境录音库为空，录音随 bundle 的打包路径与 `.h30` 相同。
- **安卓离线 ASR**：APK 内置 `vosk-model-small-ko-0.22`，`VoskBridge` 首次识别把 `assets/vosk-model-small-ko-0.22.zip` 解到私有目录，`AudioRecord` 16 kHz 单声道 PCM 喂 `Recognizer`，最长 12 秒；`SpeechBridge` 在系统 `SpeechRecognizer` 不可用或报错时自动回退。`android:largeHeap="true"` 给模型约 300 MB 运行内存。
- **包体**：APK `dist/Hangul30-0.16.0-android-debug.apk` 135,902,970 bytes，SHA256 `20349C84F858EADBFA4DEC0552A7B8AD1D014DC2EA3ACB952B1C54AB4D73152D`，`versionCode 21` / `0.16.0`，含 577 MP3、`assets/vosk-model-small-ko-0.22.zip` 86,914,329 bytes、`assets/public/index.html` 1,353,965 bytes。
- **Windows 包**：安装包 `Hangul30-0.16.0-windows-setup.exe` 7,551,314 bytes，SHA256 `5EA618C9DC22D90486B1E09E3072E3336BFD439DB15132795AE58AC132DE2216`；便携 ZIP `Hangul30-0.16.0-windows-portable.zip` 5,774,446 bytes，SHA256 `87E2A72E161A4ED0146925A8E3F654133B1079B4A46603B0E22741C89C42645A`。
- **安装验证**：静默安装到临时目录 exit=0，`index.html` 1,353,965 bytes、577 MP3；卸载 exit=0，目录清空。
- **验证边界**：Vosk 已完成 Java 编译、APK 资产与 native 库检查，尚未在真机上跑一次韩语识别；直传在同机双标签页验证，跨两台真机待现场确认。40 字母真人录音仍未替换。

## 十七、0.17.0 交互打磨（2026-12-04）

- **今日页**：主按钮按 `todo = 到期复习 + 今日可发新卡` 显示「开始今日学习 / 继续今日学习 · N 项 / 今日任务已完成」，下方常驻「今天已评 / 新学 / 剩余」。专项 6 项收进可折叠 `details`，首屏只保留 SRS、场景句、跟读、拼读自测。
- **滚动位置**：`render(forceTop)` 记住上一路由与 `scrollY`；评分、录音、设置切换、局域网状态刷新不再跳回顶部。hash 路由切换才置顶；选字母后自动滚到字母详情（约 `offsetTop - 78`）。
- **局域网向导**：`lan.phase` 分为 idle / offer / offer-code / offer-connecting / offer-sent / answer / answer-code / done / error。发起方邀请码与应答码输入分成两个框；接收方应答码只读并有独立复制按钮；状态行 `aria-live` 按成功/失败着色。
- **ASR 反馈**：`H30SpeechStatus(phase)` 接收 `loading / listening / system`；安卓首次解压模型显示「正在加载内置韩语模型，首次约需 30–60 秒」，识别中禁用测试按钮。
- **无障碍**：`:focus-visible` 焦点环、`aria-current="page"`、`prefers-reduced-motion` 降级、560px 以下局域网单列。
- **实测**：390×844 截图检查今日页 / 折叠区 / 局域网空态与邀请码态；切换设置后 `scrollY` 保持 2087；双标签页 1,052 字符邀请码 → 1,052 字符应答码 → 「已发送 0 条录音」/「已接收并导入」；12 路由渲染无异常；SQLite 自检 7 表 2236 字节。安装包静默安装 / 卸载 exit=0，577 MP3 递归校验。
- **包体**：APK `dist/Hangul30-0.17.0-android-debug.apk` 135,912,418 bytes，SHA256 `88679D0970933F2AA2D61AF8B336A215713182D26B4BE4A16F81D2BE55031701`，`versionCode 22` / `0.17.0`，含 577 MP3、Vosk 模型、4 ABI `libvosk.so`、`assets/public/index.html` 1,364,998 bytes。
- Windows 安装包 `Hangul30-0.17.0-windows-setup.exe` 7,553,476 bytes，SHA256 `961F034FA8D3301ABB21CCEFD82AFCA403EBE04F2FF2F755A71954F12C86E58D`。
- 便携 ZIP `Hangul30-0.17.0-windows-portable.zip` 5,777,142 bytes，SHA256 `E25E8FCD47E571C27D0C6397427F3E3256BED2ED048BFB2366D1BE42686C805F`，583 项 / 577 MP3 / 无 profile。
- **验证边界**：Vosk 真机识别与跨两台真机直传仍未现场跑；40 字母真人录音仍缺。

## 十八、0.18.0 今日回顾（2026-12-04）

- **数据**：`state.reviewLog[date]` 记录 `{id, at, q, new}`，每天最多 200 条，只保留最近 14 天；`normalize()` 过滤无 id / 无评分 / 坏时间的记录，随 `.h30` 和 SQLite `progress_json` 一起走。
- **完成页**：不再只显示「这一轮完成」，增加本轮卡片 / 新学 / 标忘记三个数，以及最多 6 张卡片的答案预览；首屏可直接看出「ㄱ · 松音 · 代表音 k」「ㅁ · 鼻音/流音 · 代表音 m」，点开看完整答案、例句与发音。
- **今日入口**：有评分后 Hero 底部出现「今天学了什么？看今日回顾 · N 次 →」；没有评分时隐藏，不制造空入口。
- **回顾页 `#/review`**：今天 / 昨天 / 前天切换，按 deck 分组；每张卡显示评分、新学标记、尝试次数与答案预览；展开后完整答案。底部「再练一遍这些卡」重新进 SRS，回顾本身只读、不改进度。
- **提前退出**：评过至少一张再「结束这一轮」，直接进今日回顾并提示；没评过则回卡片页。
- **数据边界**：0.17 及更早没有逐卡记录，回顾页对这类日期显示「这一天有 N 次评分，但没有逐卡明细」，不补造卡片。
- **实测**：390×844 全新状态完成 5 张字母卡，完成页 5 张摘要、今日累计 5 次；`#/review` 显示 5 张 / 5 次 / 5 张新学，展开 `ㄱ` 显示「松音 · 代表音 k / 가 고 김」；切昨天显示空态；「再练一遍」回到 `1 / 5`；提前退出进入 `#/review`；13 路由全部渲染，无横向溢出、`window.__err` 为空。
- **包体**：APK `dist/Hangul30-0.18.0-android-debug.apk` 135,315,798 bytes，SHA256 `C01874D56305B6F280FC6AD7F5977BF76C59124ACB97950520345CD765220D9C`，`versionCode 23` / `0.18.0`，含 577 MP3、Vosk 模型 86,914,329 bytes、4 ABI `libvosk.so`、`assets/public/index.html` 1,378,574 bytes。
- Windows 安装包 `Hangul30-0.18.0-windows-setup.exe` 7,556,339 bytes，SHA256 `4D67CF6A6D27D463F2C48ED41F161595BA959A6EE87D3F20414DA1CB5E321631`。
- 便携 ZIP `Hangul30-0.18.0-windows-portable.zip` 5,780,806 bytes，SHA256 `CFFB5A078661173BAC4A1F3F35A7E6C7A7C62ED4BF1B91909452302BFB9273B6`，583 项 / 577 MP3 / 无 profile。
- **安装验证**：静默安装到临时目录 exit=0，`index.html` 1,378,574 bytes、577 MP3；卸载 exit=0，目录清空。
- **验证边界**：Vosk 真机识别与跨两台真机直传仍未现场跑；40 字母真人录音仍缺。

## 十九、0.18.1 双安卓包与交互审计（2026-12-04）

- **构建拆分**：`android/app/build.gradle` 新增 `asr` flavor 维度。`withVosk` 保留 `com.alphacephei:vosk-android:0.3.47` 与 `../vosk` 模型资产；`noVosk` 使用 `applicationIdSuffix ".novosk"`、`versionNameSuffix "-novosk"`，不引入 Vosk 依赖，也不打包模型。
- **源码拆分**：`SpeechBridge.java` / `VoskBridge.java` 移到 `src/withVosk/java/...`；`src/noVosk/java/.../SpeechBridge.java` 提供同名系统识别实现。`MainActivity` 仍只注册 `SpeechBridge`，两端编译通过。
- **应用名**：完整版 `한글 30`（`com.hangul30.app`）；轻量版 `한글 30 Lite`（`com.hangul30.app.novosk`）。两包可并存，数据互不影响。
- **交互修复**：今日常驻“学习回顾”入口；回顾页 14 天日期条；结束本轮保存续学快照；完成页无剩余时禁用“再来一轮”；今日计数改“次”；语音桥新增 `engine()`，进度页能区分完整版 / 轻量版；删除卡不再虚增评分次数；卡片页写明 60 张到期上限。
- **包体**：完整版 `dist/Hangul30-0.18.1-android-with-vosk.apk` 135,929,347 bytes，SHA256 `3D7A8B1CCF6055072E5E28FCE5F464969079E2E7BF1E89C3F417343ED31E95C7`，`versionCode 24` / `0.18.1`，577 MP3、1 个模型 zip、4 ABI `libvosk.so`、`assets/public/index.html` 1,382,662 bytes。
- 轻量版 `dist/Hangul30-0.18.1-android-lite.apk` 13,667,327 bytes，SHA256 `C6C95A9D36386A7663E18EEE36961BE666C061CA97628E542C2B29320D2CDC24`，`versionCode 24` / `0.18.1-novosk`，577 MP3、0 模型、0 `libvosk`。
- **验证边界**：两包只做静态构建与 APK 内容核对，未装真机；轻量版没有 Vosk，不能承诺离线识别。详细交互审计见 `docs/10-interaction-audit.md`。
- Windows 同步重新打包：`dist/Hangul30-0.18.1-windows-setup.exe` 7,557,320 bytes，SHA256 `4DFE98B11B5AC2B2510D0092EAD0152FB562F5C554A8EC0A2210DC7BE2B6A08E`；便携 ZIP `dist/Hangul30-0.18.1-windows-portable.zip` 5,781,981 bytes，SHA256 `D05FB475DE14F82287458C8A19DD4A0CD28AE31CB3F15BF5572C18B7FABD2587`，583 项 / 577 MP3 / 无 profile；静默安装与卸载 exit=0，`index.html` 1,382,662 bytes。

## 二十、0.19.0 全页面视觉与操作一致性（2026-12-04）

- **统一骨架**：13 路由全部走 `pageHead()`，标题、说明、右侧 chip 同一轴；`.page` 顶部 16px、`.soft` 16px 内边距 / 16px 圆角；顶栏品牌固定 60px 起始位，移除 `30 DAYS`，390/320 不再挤。
- **返回**：页面顶部 `← 今日 / ← 字母表 / ← 今日卡片 / ← 学习台账 / ← 30 句型 / ← 规则页`；滚过页头后 sticky 顶栏返回才出现，避免双返回。`appBack()` 覆盖 `spell/check/intro/review/library/grammar/phonology/library-new/cards-new/letters-detail/cards-complete`，录音与测验返回有确认。
- **操作**：空卡片页改为全宽“＋ 自制卡片”；今日完成态改只读“✓ 今日任务已完成”；完成页无剩余改“去练场景句”；回顾/完成页删除重复“回今日”；字母详情不再把页头滚成半行。
- **视觉**：回顾评分标签靠右；统计检查点四格；备份 2×2；跟读/拼块/LAN 按钮等宽；字母选择器自动换行；场景/句型/日期条加右缘渐变；字体/滚动条/textarea 缩放收口。
- **验证**：13 路由 390×844 与 320×568 均无页面级横向溢出；页面返回目标 13/13 正确；滚 600px 顶栏 `top=0` 且点击命中；5 卡主链 5/5 → 3 张结束 → 回顾续学 → 恢复 4/5 → 5/5/0；完成页底部“看今日回顾 / 去练场景句”均 174px。`window.__err` 为空。
- **Web 内核**：`app/web/index.html` 1,390,042 bytes；`data/content.bundle.json` 246,250 bytes；内容 40 字母 / 4 规则 / 20 例词 / 30 句型 / 170 词 / 150 句 / 30 天 / 260 卡 / 577 音频，缺失 0。
- **APK**：完整版 `dist/Hangul30-0.19.0-android-with-vosk.apk` 135,936,314 bytes，SHA256 `62F164EFF16ED36A4C040E0CE4D797FF49CE261D45631E6E3AA1C43D00038F81`，`versionCode 25` / `0.19.0`，`com.hangul30.app`，577 MP3、Vosk 模型、4 ABI `libvosk.so`、`assets/public/index.html` 1,390,042 bytes。
- **轻量版**：`dist/Hangul30-0.19.0-android-lite.apk` 13,674,294 bytes，SHA256 `24B6F0DAE5E7139F875C824A1AFAD67A4730F966AECE907A105DDB4BE2DD61EA`，`versionCode 25` / `0.19.0-novosk`，`com.hangul30.app.novosk`，577 MP3、0 Vosk 条目。
- **Windows**：安装包 `dist/Hangul30-0.19.0-windows-setup.exe` 7,558,677 bytes，SHA256 `3CAA1F8EF66572616612443614E0ECB17A9EFF22DC442205DA3C89AF0275A1AE`；便携 ZIP `dist/Hangul30-0.19.0-windows-portable.zip` 5,785,691 bytes，SHA256 `59D9DFAFA3C491D387F0872161D7F1140AE7C1B05B912148AC7B5467FC526F15`，583 项 / 577 MP3 / 无 profile；静默安装到临时目录 577 MP3、`index.html` 1,390,042 bytes。
- **验证边界**：两包只做静态构建与内容核对，未装真机；Vosk 真机识别、跨两台真机直传未现场跑；40 字母真人录音仍缺。详细审计见 `docs/11-ui-consistency.md`。

## 二十一、0.20.0 教学覆盖面补强（2026-12-04）

- **内容**：40 字母 / 7 音变规则 / 32 例 / 15 组最小对立 / 7 代表音 / 30 收音词 / 36 句型 / 200 主动词 / 200 只读词 / 16 场景 / 190 句 / 30 天 / 315 卡 / 765 音频。
- **Web 内核**：`app/web/index.html` 1,501,905 bytes；`data/content.bundle.json` 348,903 bytes；新增 `#/numbers`、`#/quiz/sound|pairs|vocab|passive|listen|finals`、`#/final`、`#/oral`、`#/dialogue`、`#/dialogue/hotel|hospital|bank|emergency`。
- **完整版 APK**：`dist/Hangul30-0.20.0-android-with-vosk.apk` 138,431,379 bytes，SHA256 `A09D6BCE0216AF42D3146135891BCB2E608BDED5D2AA2A900752B7C05361A651`，`versionCode 26` / `0.20.0`，`com.hangul30.app`，759 MP3、Vosk 模型、4 ABI `libvosk.so`、`assets/public/index.html` 1,501,905 bytes。
- **轻量版 APK**：`dist/Hangul30-0.20.0-android-lite.apk` 16,169,363 bytes，SHA256 `814EFC10C557C49E3A1614B5F3F38BA050938F845988B67C41C87511860179B6`，`versionCode 26` / `0.20.0-novosk`，`com.hangul30.app.novosk`，759 MP3、0 Vosk 条目。
- **Windows 安装包**：`dist/Hangul30-0.20.0-windows-setup.exe` 9,006,900 bytes，SHA256 `3389CB6CFFABD46115D008287D37D6326056681EE5EFA85E99FF8A7D6CA5D4C9`；静默安装到临时目录 exit=0，759 MP3、`index.html` 1,501,905 bytes。
- **Windows 便携 ZIP**：`dist/Hangul30-0.20.0-windows-portable.zip` 7,368,705 bytes，SHA256 `70EEADBE821E17F6AB064DAC0CC31EF29CC5B53B6FD1F51C0A04685E95770418`，765 项 / 759 MP3 / 无 profile。
- **验证边界**：两版 APK 仍只做静态构建与内容核对，未真机安装；Vosk 真机识别、跨真机 LAN 直传未现场跑；40 字母真人录音与 15 组最小对立真人音仍缺。

## 二十二、0.20.1 修复字母例词点击无声（2026-12-04）

- **问题**：字母详情页底部 `가 / 고 / 김` 三个例词按钮只写了 `data-say`，但 0.20.0 的 `audioMap` 没有这三个音节的离线音，安卓 WebView 又没有韩语 TTS 时点击无反馈。
- **修复**：40 字母的 120 个例词去重为 113 个音节，新增 `audio/letter-examples/ex-001..113.mp3`，构建时写入 `audioMap`；没有离线音且系统无韩语语音包时，页面明确提示而不是静默失败。
- **内容**：315 卡 / 872 个唯一 MP3 / 878 条音频统计（279 卡 + 190 句 + 7 代表音 + 30 收音词 + 30 最小对立 + 113 例词 + 39 字母B音 + 190 句B音）；`data/content.bundle.json` 367,546 bytes，`app/web/index.html` 1,516,346 bytes。
- **完整版 APK**：`dist/Hangul30-0.20.1-android-with-vosk.apk` 138,820,106 bytes，SHA256 `FAECEAC1958361B65A95A1E52CA2869EB2FD98863668C31EBD49968737CFF9B9`，`versionCode 27` / `0.20.1`，`com.hangul30.app`，872 MP3、4 `libvosk.so`。
- **轻量版 APK**：`dist/Hangul30-0.20.1-android-lite.apk` 16,558,086 bytes，SHA256 `299A1B14BB57BF899850BFF5698C11BB4058D47C3F42C58F13AAC0ABF8342F4D`，`versionCode 27` / `0.20.1-novosk`，`com.hangul30.app.novosk`，872 MP3、0 Vosk 条目。
- **Windows 安装包**：`dist/Hangul30-0.20.1-windows-setup.exe` 9,474,318 bytes，SHA256 `D29175985A9BCEB0A7930A5CA2C3535254D8801525F8E703691FFA84DE4DD4D9`；静默安装到临时目录 exit=0，872 MP3、`index.html` 1,516,346 bytes。
- **Windows 便携 ZIP**：`dist/Hangul30-0.20.1-windows-portable.zip` 7,875,983 bytes，SHA256 `1AFA00099BDBEDDFF190BE06B0F41B8A047CDB81D2B19EE4484990477EB98C4F`，878 项 / 872 MP3 / 无 profile。
- **验证**：`npm run check` 通过（878 音频、缺失 0）；浏览器点击 `가` 实测播放 `audio/letter-examples/ex-001.mp3`；113 个例词在 `audioMap` 中无缺失。APK 仍只做静态构建与包内核对，未真机安装。

## 二十三、0.20.2 oil-ui 全量修复与四包（2026-12-05）

- **范围**：390×844 30 路由、360×800 14 高密度页、320×700 13 窄屏页；全部 0 页面级横向溢出、0 Runtime exception、0 个 <44dp 可点目标。
- **修复**：触控与对比度达标；字母详情独立详情态；卡片不再泄露内部 ID；拼块去重；统计检查点合并为 4 tile；口述页取消 240px 内层滚动；收音测验 7 选项 2 列；数字页 4 列；今日标题不再拆词；顶栏无返回时不再预留 60px。
- **Web 内核**：`app/web/index.html` 1,522,145 bytes；`data/content.bundle.json` 367,546 bytes；315 卡 / 190 句 / 36 句型 / 872 个唯一 MP3 / 878 条音频统计，缺失 0。
- **完整版 APK**：`dist/Hangul30-0.20.2-android-with-vosk.apk` 138,821,262 bytes，SHA256 `55A43BA61B4616789E720CF2E10B18E77127A4AF2E6DB519FEC9319D23622CD8`，`versionCode 28` / `0.20.2`，`com.hangul30.app`，872 MP3、4 `libvosk.so`，`assets/public/index.html` 1,522,145 bytes。
- **轻量版 APK**：`dist/Hangul30-0.20.2-android-lite.apk` 16,559,246 bytes，SHA256 `AC2AA34E23C71C637FE0BFEACF04E19C7FF11490497F02064A5DFD60D04D7268`，`versionCode 28` / `0.20.2-novosk`，`com.hangul30.app.novosk`，872 MP3、0 Vosk 条目。
- **Windows 安装包**：`dist/Hangul30-0.20.2-windows-setup.exe` 9,474,653 bytes，SHA256 `32EF54A894C8AC622ABE6B0E7D4CD796D9509CB54C19A54BD1FD6BD59D67A85B`；静默安装到临时目录 exit=0，872 MP3、`index.html` 1,522,145 bytes；卸载后目录清空。
- **Windows 便携 ZIP**：`dist/Hangul30-0.20.2-windows-portable.zip` 7,876,629 bytes，SHA256 `4037E2A6FB5D309F2ABA2C71CC1833E6A22D60E4ED6ECD5F8739ECF063E07E5B`，878 项 / 872 MP3 / 无 profile，`index.html` 哈希与源构建一致。
- **验证边界**：四包均做静态构建与包内核对；两版 APK 未真机安装，Android WebView 与 TalkBack 未实跑。40 字母真人录音与 15 组最小对立真人音仍缺。

## 二十四、0.20.3 顶栏返回键修复与四包（2026-12-05）

- **问题**：二级页顶栏为返回键预留 64px，但页内返回链接可见时圆返被隐藏，左上角变成空白；字母详情页最明显。
- **修复**：顶栏圆返始终可见；页内重复的 `.back-link` 收起；卡片会话保留「← 结束」且不预留顶栏空位。
- **Web 内核**：`app/web/index.html` 1,522,362 bytes，SHA256 `1AD717965EC868BA84A3CA096DF453BED4D8CEEF7690406484643A4800437AB4`。
- **完整版 APK**：`dist/Hangul30-0.20.3-android-with-vosk.apk` 138,821,562 bytes，SHA256 `4D505C5811DEF07947BAB8A4D44C43462F2CF89F7D5BCFEA8D9027E33AE7341C`，`versionCode 29` / `0.20.3`，872 MP3、4 `libvosk.so`。
- **轻量版 APK**：`dist/Hangul30-0.20.3-android-lite.apk` 16,559,546 bytes，SHA256 `9B7FA39E713DB97429B2B1E764B65875215EFD656A9AFB783443646BA70E2C5A`，`versionCode 29` / `0.20.3-novosk`，872 MP3、0 Vosk 条目。
- **Windows 安装包**：`dist/Hangul30-0.20.3-windows-setup.exe` 9,474,838 bytes，SHA256 `FF6F4F683AFE0B755CCE257FCEE71071EF0273D3F74085A2F780B3F9A5CF7FFE`；静默安装 exit=0，872 MP3，`index.html` 哈希与源构建一致；卸载后目录清空。
- **Windows 便携 ZIP**：`dist/Hangul30-0.20.3-windows-portable.zip` 7,877,039 bytes，SHA256 `49E1068183BC288BF8E1BA9EEF1F35E7BF81A47F1D702A64F529CF29C95223E0`，878 项 / 872 MP3 / 无 profile。

## 二十五、0.20.4 前端全面审计修复与四包（2026-12-05）

- **范围**：对 `app/web/app.js` 全量交互、状态流转、按钮行为、计数与文案、边界条件做逐项审计；修复 35 类问题，详见 `docs/09-feature-audit.md` 第二十节。
- **Web 内核**：`app/web/index.html` 1,534,493 bytes，SHA256 `EB250CEA541BA89150EDAC2B85BFCED545709586F568D09D7D37BF3E33D4ED0B`；`data/content.bundle.json` 367,546 bytes；315 卡 / 190 句 / 36 句型 / 872 个唯一 MP3 / 878 条音频统计，缺失 0。
- **完整版 APK**：`dist/Hangul30-0.20.4-android-with-vosk.apk` 139,478,809 bytes，SHA256 `FD65ABD39086656C020D9F65080938262EE3DD20F8CD27AC21553F2CE8375648`，`versionCode 30` / `0.20.4`，872 MP3、4 `libvosk.so`，`assets/public/index.html` 1,534,493 bytes / SHA256 `EB250CEA...`。
- **轻量版 APK**：`dist/Hangul30-0.20.4-android-lite.apk` 17,217,025 bytes，SHA256 `0D1DDB470F0DB66ABE289D24BD121F9D89EF0A6F0854BB9FB9A9E239A71E3188`，`versionCode 30` / `0.20.4-novosk`，872 MP3、0 Vosk 条目，`assets/public/index.html` 同 SHA。
- **Windows 安装包**：`dist/Hangul30-0.20.4-windows-setup.exe` 9,476,650 bytes，SHA256 `68810BBCD571CA21BA5B6FA9D33A4C0C0FFF1D05FDE1C4CD9D04A2B3C8003AFC`；静默安装到临时目录成功，872 MP3、`index.html` 1,534,493 bytes / SHA256 `EB250CEA...`。
- **Windows 便携 ZIP**：`dist/Hangul30-0.20.4-windows-portable.zip` 7,879,832 bytes，SHA256 `41832F64599C2B0E415564AD403B9F545B1363EF8B679E956CA7EE743C9DB5D1`，878 项 / 872 MP3 / 无 profile，`index.html` 同 SHA。
- **验证边界**：四包均做静态构建与包内核对；两版 APK 未真机安装，Android WebView / TalkBack / 录音权限 / 系统语音识别未实跑；局域网双机传输未实测。

## 二十六、0.20.5 交互一致性修复与四包（2026-12-05）

- **范围**：全量复查 30 路由的返回路径、可点目标、横向滚动提示、周进度文案、数字格发音线索、设置开关、跟读自评前置条件与无效卡片文案。
- **Web 内核**：`app/web/index.html` 1,537,352 bytes，SHA256 `7583F69CC8D321F7EF960610927F8B1BF7435EDB94FF57C586BAE8208BCD01FC`；`data/content.bundle.json` 367,546 bytes；315 卡 / 190 句 / 36 句型 / 872 个唯一 MP3 / 878 条音频统计，缺失 0。
- **完整版 APK**：`dist/Hangul30-0.20.5-android-with-vosk.apk` 139,481,472 bytes，SHA256 `CB4A96742D40020DD8D1781DF76E1148096DEF88CDA29082315E97D27AEE6311`，`versionCode 31` / `0.20.5`，872 MP3、4 `libvosk.so`，`assets/public/index.html` 1,537,352 bytes / SHA256 `7583F69C...`。
- **轻量版 APK**：`dist/Hangul30-0.20.5-android-lite.apk` 17,219,684 bytes，SHA256 `4CCE68D43F6E8392539ABFC2DB554F00C7B762B33149954477A96EFAF2C6A344`，`versionCode 31` / `0.20.5-novosk`，872 MP3、0 Vosk 条目，`assets/public/index.html` 同 SHA。
- **Windows 安装包**：`dist/Hangul30-0.20.5-windows-setup.exe` 9,477,539 bytes，SHA256 `A3735D828A7ACC1099DDC09E6B03AB6C0A750663B19737A6A20B58348C414920`；静默安装到临时目录 exit=0，872 MP3、`index.html` 1,537,352 bytes / SHA256 `7583F69C...`；卸载后目录清空。
- **Windows 便携 ZIP**：`dist/Hangul30-0.20.5-windows-portable.zip` 7,881,014 bytes，SHA256 `71A3616E2AEEE524E5B0D301C0FDEC0F89327C46D8519D15BE2B1FE9BE21B6BD`，878 项 / 872 MP3 / 无 profile，`index.html` 同 SHA。
- **验证**：`npm run check` 通过；`node --check app/web/app.js` 通过；30 路由 390×844 无横向溢出、0 个 <40px 可见按钮；`cards/new`、`phrases/greeting`、`grammar/g-01` 顶栏返回与 `quiz/sound` 回 `phonology` 实测通过；未录音点评分不落库实测通过。
- **验证边界**：两版 APK 未真机安装；Android WebView / TalkBack / 录音权限 / 系统语音识别未实跑；局域网双机传输未实测。

## 二十七、0.20.6 视觉体系统一与四包（2026-12-05）

- **范围**：30 路由的图标、静态标签/按钮分形、韩文字体、字号与表面 token、语义色、悬空数字、窄屏角色行、设置开关、台账长表单保存入口。
- **Web 内核**：`app/web/index.html` 1,542,276 bytes，SHA256 `73B8E27DA9C0877C7B1C7483CC75FD99FF3301785F77DDF826394681FB89D109`；`data/content.bundle.json` 367,546 bytes；315 卡 / 190 句 / 36 句型 / 872 个唯一 MP3 / 878 条音频统计，缺失 0。
- **完整版 APK**：`dist/Hangul30-0.20.6-android-with-vosk.apk` 138,833,614 bytes，SHA256 `37B05686231AFE6516091097F7E032D369DC0528480D7B6112C50632D765C9B9`，`versionCode 32` / `0.20.6`，872 MP3、4 `libvosk.so`，`assets/public/index.html` 1,542,276 bytes / SHA256 `73B8E27D...`。
- **轻量版 APK**：`dist/Hangul30-0.20.6-android-lite.apk` 16,571,826 bytes，SHA256 `6FE0D6C4236CC64223D5E745A5BCDF14C1C3FDCDC27C262B056E2F8DC546AA1C`，`versionCode 32` / `0.20.6-novosk`，872 MP3、0 Vosk 条目，`assets/public/index.html` 同 SHA。
- **Windows 安装包**：`dist/Hangul30-0.20.6-windows-setup.exe` 9,478,966 bytes，SHA256 `B4CC116EC2637D9B687F7FA6CF10BB3D0D4F1F4298B96106E7BF6FC6F72A1410`；静默安装到临时目录 exit=0，872 MP3、`index.html` 1,542,276 bytes / SHA256 `73B8E27D...`；卸载 exit=0，目录清空。
- **Windows 便携 ZIP**：`dist/Hangul30-0.20.6-windows-portable.zip` 7,883,238 bytes，SHA256 `AE454AF7273766F83055AE6164F998AF3EC8EDB970F96353297076D169F09154`，878 项 / 872 MP3 / 无 profile，`index.html` 同 SHA。
- **验证**：`npm run check` 通过；`npm run test:srs` 通过（315 卡 / 30 天 / 1338 次评分）；`node --check app/web/app.js` 通过；30 路由 390×844 与 320×568 均 0 横向溢出、0 个 <44dp 可见控件；场景角色行、台账页头保存、今日 hero、测验带单位大数字实测通过。
- **验证边界**：两版 APK 未真机安装；Android WebView / TalkBack / 录音权限 / 系统语音识别未实跑；局域网双机传输未实测；本轮无独立第二评审者，按 oil-ui 注明「未独立评审」。

## 二十八、0.20.7 今日计划入口与返回路径（2026-12-05）

- **范围**：今日页三段计划改为可点任务入口；快捷入口进入一级 tab / 测验后的返回来源；`quiz` 退出返回；不涉及课程内容与调度算法。
- **Web 内核**：`app/web/index.html` 1,545,620 bytes，SHA256 `BB8AE7A462F9A0600FAF0E60B499CA13AEC74FD2F29C967EB742641EEF3AD35E`；`data/content.bundle.json` 367,546 bytes；315 卡 / 190 句 / 36 句型 / 872 个唯一 MP3 / 878 条音频统计，缺失 0。
- **完整版 APK**：`dist/Hangul30-0.20.7-android-with-vosk.apk` 138,835,394 bytes，SHA256 `19B818A2B5ACF0D677FE459BF6A0821FB22EE2D4132197FC2F75FBC01A98B7BC`，`versionCode 33` / `0.20.7`，872 MP3、4 `libvosk.so`，`assets/public/index.html` 1,545,620 bytes / SHA256 `BB8AE7A4...`。
- **轻量版 APK**：`dist/Hangul30-0.20.7-android-lite.apk` 16,573,606 bytes，SHA256 `46693E0B4C2EFEE4769C0977FF66C9E610F02A5CEA83DE782F85F30E38A3D87F`，`versionCode 33` / `0.20.7-novosk`，872 MP3、0 Vosk 条目，`assets/public/index.html` 同 SHA。
- **Windows 安装包**：`dist/Hangul30-0.20.7-windows-setup.exe` 9,479,567 bytes，SHA256 `2518604399D708D7252B6299182A112EA98BD4DCA94DDE65F5DFA86586F44D57`；静默安装到临时目录 exit=0，872 MP3、`index.html` 1,545,620 bytes / SHA256 `BB8AE7A4...`；卸载 exit=0，目录清空。
- **Windows 便携 ZIP**：`dist/Hangul30-0.20.7-windows-portable.zip` 7,884,195 bytes，SHA256 `F8EAB1F0AF090CC1D6881CA2FFE8B99BE1A3BE5FD000C4E0B1D3132DFB4E8BA6`，878 项 / 872 MP3 / 无 profile，`index.html` 同 SHA。
- **验证**：`npm run check` 通过；`npm run test:srs` 通过（315 卡 / 30 天 / 1338 次评分）；`node --check app/web/app.js` 通过；30 路由 390×844 无横向溢出、0 异常；320 今日页三段计划 66px 可点、无横向溢出；今日→字母表 / 卡片 / 40 音基线返回均落 `#/today`；音变页→`quiz/pairs` 返回落 `#/phonology`。
- **验证边界**：两版 APK 未真机安装；Android WebView / TalkBack / 录音权限 / 系统语音识别未实跑；局域网双机传输未实测；本轮无独立第二评审者，按 oil-ui 注明「未独立评审」。

## 二十九、0.21.0 unslop 视觉重做与四包（2026-12-06）

- **范围**：30 路由从偏模板的 neo-brutalist 表面改为暖纸写字练习册；暖纸底、黑墨、朱红只标记当前进度和主行动，淡写字格作为签名。去掉全大写英文 eyebrow、800+ 字重堆叠和文本音符。
- **视觉要点**：卡片改 1px 暖灰 hairline、按钮圆角 10、主按钮墨色；hero 改成打开的一页；今日三段计划合并成任务清单；快捷卡首张拉通整行；统计页 2×2 数字；设置行只留底部线；底栏改 quiet surface；`♪` 换成线性播放图标。
- **Web 内核**：`app/web/index.html` 1,562,631 bytes，SHA256 `3770634C551B98DE7EDC4637945650E02E832BD4839A69A037F14BF1C1FA5B3A`；`data/content.bundle.json` 367,546 bytes；315 卡 / 190 句 / 36 句型 / 872 个唯一 MP3 / 878 条音频统计，缺失 0。
- **完整版 APK**：`dist/Hangul30-0.21.0-android-with-vosk.apk` 139,502,811 bytes，SHA256 `589871463AB15487DB7B5C797B91A10BE64C70EF5D68A923A582A44BED67E78E`，`versionCode 34` / `0.21.0`，872 MP3、4 `libvosk.so`。
- **轻量版 APK**：`dist/Hangul30-0.21.0-android-lite.apk` 17,241,019 bytes，SHA256 `D0CFA4176EE2F6FE84074ADB1657FAB299B1C72363488C2258971F94851640AB`，`versionCode 34` / `0.21.0-novosk`，872 MP3、0 Vosk。
- **Windows 安装包**：`dist/Hangul30-0.21.0-windows-setup.exe` 9,481,574 bytes，SHA256 `460D310835266056ADBE0F14B4F568181A521D197F301BDABEA2F69E4433B1AE`；静默安装 exit=0，872 MP3，卸载后目录清空。
- **Windows 便携 ZIP**：`dist/Hangul30-0.21.0-windows-portable.zip` 7,890,336 bytes，SHA256 `886915ABC229AB1F1369F1E1FB3264435F107F3D4720EE41F7A476AA2194A0AB`，878 项 / 872 MP3 / 无 profile。
- **验证边界**：四包未做 Android 真机安装；视觉方向未独立第二评审。

## 三十、0.22.0 交互路径与落点恢复（2026-12-06）

- **问题**：返回只记目标页名，`hashchange` 固定 `render(true)`，返回必跳页顶；整体重写 DOM 会丢 `details` 展开与横向滚动；`navReturn` 是全局字符串，跨层后容易返回错误来源；保存表单后的程序化跳转还会把刚离开的表单压进“上一步”。
- **修复**：新增按 hash 保存的页面记忆（滚动、`details` 展开、横向条位置），返回分帧恢复到准确落点；新增显式用户导航栈，`appBack` 回到真实来源而不是硬编码 `today`；保存/删除后返回列表自动清理栈顶，避免“返回又回到表单”；表单未保存时返回先确认；卡片会话中途返回改为保存续学快照后真正返回上一页，不再强制跳回顾页；跟读当前句索引做上下界收敛；返回加 180ms 短位移过渡，遵循 `prefers-reduced-motion`。
- **Web 内核**：`app/web/index.html` 1,568,067 bytes，SHA256 `F4673BC86CC7418F24EFAC570C5DF824AD5F5E2BE7198C4F8DD03BB7BF623A9D`；`data/content.bundle.json` 367,546 bytes；315 卡 / 190 句 / 36 句型 / 872 个唯一 MP3 / 878 条音频统计，缺失 0。
- **完整版 APK**：`dist/Hangul30-0.22.0-android-with-vosk.apk` 138,848,278 bytes，SHA256 `D95845628E217F63556C486EC3C25B8D60FA1CC0AE31DE32EFEED17726A18542`，`versionCode 35` / `0.22.0`，872 MP3、4 `libvosk.so`，`assets/public/index.html` 同 SHA。
- **轻量版 APK**：`dist/Hangul30-0.22.0-android-lite.apk` 16,586,490 bytes，SHA256 `E2BFFE88653448AC2F192DFCBDE66D72FCB3A774F5B0E06CC51F1264CD821DA0`，`versionCode 35` / `0.22.0-novosk`，872 MP3、0 Vosk，`assets/public/index.html` 同 SHA。
- **Windows 安装包**：`dist/Hangul30-0.22.0-windows-setup.exe` 9,482,862 bytes，SHA256 `734B861552E8A617636C89F0240F7FB494A3D872A2AA093F3D1103BDC1A45AF2`；静默安装 exit=0，872 MP3，`index.html` 同 SHA；卸载 exit=0，目录清空。
- **Windows 便携 ZIP**：`dist/Hangul30-0.22.0-windows-portable.zip` 7,892,177 bytes，SHA256 `3604BA4DE7BEBFF47F24ADA71612F20F61C240CEFECCAC3B8A88C587364A7892`，878 项 / 872 MP3 / 无 profile，`index.html` 同 SHA。
- **验证**：`npm run check` 通过；`npm run test:srs` 通过（315 卡 / 30 天 / 1338 次评分）；30 路由 390×844 复跑 0 横向溢出、0 个 <44px 可见控件、0 无 handler 按钮、0 Runtime exception；320×568 沿用 0.21.0 视觉基线与返回路径回归；今日（滚动 681px + 更多展开）→卡片→返回今日仍为 681px 且展开保持；场景句 545px→详情→返回 545px；今日→卡片→系统返回 681px；今日→36 句型→quiz→返回 36 句型；保存自制卡→卡片→返回今日 500px。四包已做静态与包内核对；两版 APK 仍未真机安装，Android WebView / TalkBack / 录音权限 / 系统语音识别未实跑。


## 三十一、0.23.0 内容扩展与四包重打（2026-12-06）

- **内容**：主动词 200→260、句型 36→48、场景 16→20、句 190→230；387 卡 / 1012 个 MP3 文件（958 个唯一音频哈希） / 1015 条音频统计，缺失 0。新增 `taxi/cafe/airport/return`，D15–D20 每天 8 句型。
- **Web 内核**：`app/web/index.html` 1,612,975 bytes，SHA256 `EBF1D2000DBCF0300A8EA1E7BA7FC6503E63A1C086BD3EACC6FDB606A3916D49`；`data/content.bundle.json` 437,052 bytes，SHA256 `2C0D4C67DB4E29CB1E20B0C46CF26D12CBA2DBDA334915BEFA4AD9511890CB8F`。
- **完整版 APK**：`dist/Hangul30-0.23.0-android-with-vosk.apk` 140,828,918 bytes，SHA256 `EF24D0F8C6F066DBDC95675769C17DBF7A6AEA5C7FE407A72CAB385CEA5330C7`，`versionCode 36` / `0.23.0`，1012 MP3、4 个 `libvosk.so`，`assets/public/index.html` 1,612,975 bytes / SHA256 `EBF1D200...`。
- **轻量版 APK**：`dist/Hangul30-0.23.0-android-lite.apk` 18,567,130 bytes，SHA256 `C707A2623F48D41661A9BE955DFA30330A8FD164E2F0D9A131F1C16DC1490AFB`，`versionCode 36` / `0.23.0-novosk`，1012 MP3、0 Vosk，`assets/public/index.html` 同 SHA。
- **Windows 安装包**：`dist/Hangul30-0.23.0-windows-setup.exe` 10,687,480 bytes，SHA256 `B76C35391477319E4E7E92B8D705DD96759EC27FC7258F14C6C1B1DE72817F3F`；静默安装到临时目录 exit=0，1012 MP3、`index.html` 1,612,975 bytes / SHA256 `EBF1D200...`；卸载 exit=0，目录清空。
- **Windows 便携 ZIP**：`dist/Hangul30-0.23.0-windows-portable.zip` 9,207,054 bytes，SHA256 `774F3F12EFD775706F9C6A9D65E55C94D73B680D4A94D80EF8CC8AA3B9EA0919`，1012 MP3 / 无 profile，`index.html` 同 SHA。
- **验证**：`npm run check` 通过；`npm run test:srs` 通过（改为读内容包，387 卡 / 30 天 / 1644 次评分）；390×844 与 320×568 各 30 路由：0 无 handler、0 个 <44px 可见控件、0 横向溢出、0 Runtime exception；`#/grammar` 显示 48 句型，`#/quiz/vocab` 显示 1/20，`#/phrases/return` 10 句含 A/B 音轨。
- **验证边界**：两版 APK 未真机安装；Android WebView / TalkBack / 录音权限 / 系统语音识别未实跑；真人字母音与最小对立音仍缺；本轮无独立第二评审者，按 oil-ui 注明「未独立评审」。

## 三十二、0.23.1 真机返回修复与 Android 对话框统一（2026-12-06）

- **真机**：OnePlus `PLQ110`，Android 17，物理分辨率 1272×2800，density 560 / override 476；轻量版包名 `com.hangul30.app.novosk`。
- **系统返回修复**：`MainActivity` 在 Android 13+ 用 `OnBackInvokedDispatcher.registerOnBackInvokedCallback` 接管预测式返回，旧版本保留 `onBackPressed`，统一调用 `handleBack()`；`handleBack()` 通过 `evaluateJavascript` 询问 Web 层 `window.h30HandleBack()`，返回 false 时才 `finish()`。
- **Web 返回入口**：`app.js` 新增 `window.h30HandleBack()`：根 `today` 且 `navStack` 为空时返回 false，其余路由调用既有 `appBack()` 并返回 true。保留卡片会话 `stashSession()`、未保存表单确认、录音确认、测验退出确认与二级页返回语义。
- **中文对话框**：新增 `H30WebChromeClient`，覆盖 `onJsAlert` / `onJsConfirm` / `onJsPrompt`，按钮统一为“取消 / 确定 / 知道了”，替换 Capacitor 默认的英文按钮。
- **安装**：`adb install -r dist/Hangul30-0.23.1-android-lite.apk` 返回 `Success`，`versionCode 37` / `versionName 0.23.1-novosk`，覆盖安装保留原有学习数据。
- **真机通过**：今日页（21/387、D3、待学 8）、字母表、`ㄱ` 详情、卡片翻面与评分、场景 230 句与隐藏中文/演 A 演 B、语法 48 句型与 20 题测验、进度页、跟读录音 19.8 秒与回放、自评四维。
- **返回路径**：字母详情按系统返回 → 字母表；字母表 → 今日；今日根页 → 退出应用；语法测验按返回 → 中文“取消 / 确定”确认框；不再从二级页直接退到桌面。
- **音频证据**：字母 A 女、卡片发音、场景句、40 音测验、自己的录音回放均出现 `AudioPlaybackConfiguration ... state:started`，UID 10273 与包名一致。
- **真机触控审计**：427 CSS 宽下跑 21 条主路由，`innerWidth=427`、`scrollWidth=427`，0 横向溢出、0 个小于 43.5 CSS px 的可见按钮。
- **四包**：
  - 完整版 APK：`dist/Hangul30-0.23.1-android-with-vosk.apk` 140,829,190 bytes，SHA256 `baee95a273c499a6d9cd611bb3d43537c170d24cea89eba5985d51b405e1acea`，`versionCode 37` / `0.23.1`，1012 MP3、4 个 `libvosk.so`。
  - 轻量版 APK：`dist/Hangul30-0.23.1-android-lite.apk` 18,583,221 bytes，SHA256 `8706f64ca37f4993bf74eed2bdc1c5b91346b5b34b15ee03a4fbe602df713831`，`versionCode 37` / `0.23.1-novosk`，1012 MP3、0 Vosk。
  - Windows 安装包：`dist/Hangul30-0.23.1-windows-setup.exe` 10,687,680 bytes，SHA256 `3cd414757710783dfae8ba9891db44373f8fbffe9d024e2392539b41dc945804`；静默安装 exit=0，1012 MP3，`index.html` 1,613,228 bytes / SHA256 `5B9466A3...`；卸载 exit=0，目录清空。
  - Windows 便携 ZIP：`dist/Hangul30-0.23.1-windows-portable.zip` 9,207,177 bytes，SHA256 `5e5d14dd2e595c02b91b8d41a4cebe297499708e6bc66809bfa697fcac2b8537`，1012 MP3。
- **校验清单**：`dist/SHA256SUMS-0.23.1.txt`。
- **验证边界**：完整版 APK 未装真机；TalkBack、系统语音识别、跨真机局域网直传仍未实跑；真人字母音与最小对立音仍缺。

## 三十三、0.23.2 三项真机问题修复与 16 KB 对齐（2026-12-06）

- **修复**：拼读自测 Vosk 12.4 秒看门狗 + JS 识别中/18 秒超时；SQLite `recording` 全量镜像（含 speak）；WebView 原生 `H30TTS` 桥，TTS 音频属性改为 `USAGE_MEDIA`，避开 Android 17 的 `STREAM_ACCESSIBILITY` 低音量路由。
- **16 KB**：`vosk-android:0.3.47` → `0.3.75`，JNA 5.18.1；arm64 `libvosk.so` / `libjnidispatch.so` 的 LOAD 段均为 `0x4000`，重装后兼容性弹窗消失。
- **真机**：完整版 `versionCode 38` / `0.23.2` 覆盖安装 `Success`，学习数据保留；拼读静默约 12 秒返回 `empty`，SQLite `recording` 4 行，TTS `available=yes`、`H30TtsDone` 回调、AudioTrack `STREAM_MUSIC` 实际写入 27,507 帧。
- **四包哈希**（大小 byte / SHA256）：
  - 完整版 APK：151,864,033 / `d2bc4024ca4500b80716abe7f8829829c3226d5823f5dceec2d4161ada672aac`
  - 轻量版 APK：19,248,900 / `8fb1f34e1731aab5d0bd063148c5ab94835568df4f49738d5e0a6b846f45ea38`
  - Windows 安装包：10,688,735 / `5ca0cd5e7d22e1ce16271f89f37d45ea68fda05b7ae6563c29a7f85c9cf3ad04`
  - Windows 便携 ZIP：9,208,672 / `7e5fcd4a3f50e2721d4ebc5fbfb348ce502e1f0b20a73f83a16d172127f89fca`
- **Web 内核**：1,618,003 bytes / `d2ffcd7bcf54db42849bb2c45aefb3b1fcc0e0398d2e37ae0c47ee0604cdbc8d`。
- **验证边界**：拼读未验证真实朗读准确率；TTS 未做听感主观确认；轻量版与 Windows 只做启动回归；无独立第二评审者。详见 `docs/14-full-apk-test-0.23.2.md`。

## 三十四、0.23.3 UI 打磨与 16 KB 回归（2026-12-07）

- **范围**：只打磨存量界面，没有新增功能或课程内容。暖纸/墨色/朱红批注、字体、圆角、触控目标与底栏均不变。
- **状态连续性**：顶部 `1/387` 起笔可见；页面转场区分前进、返回、平级 tab；一级 NAV 页不再显示顶栏返回，子页才显示；SRS 卡片与判分选项有独立来路；跟读页历史自评改为“本次未录 / 重录后可更新”口径。
- **动效**：按压统一为 160ms 色变 + 90ms 下沉 1px；播放态一次性外扩环；ASR 等待态三态；SRS 翻面 180ms；保留 `prefers-reduced-motion`，移除循环闪烁与循环脉冲。
- **真机**：OnePlus `PLQ110` / Android 17；完整版与轻量版 `versionCode 39` 均覆盖安装 `Success`，数据保留。真机确认字母 tab 顶栏无返回、字母详情有返回、`page-in` / `page-back` 类名正确。
- **四包哈希**（大小 byte / SHA256）：
  - 完整版 APK：144,164,878 / `68d7fc86e1992fe253a49d67794ecf484a207e0f5b25b2910788863d56e5c693`
  - 轻量版 APK：18,582,178 / `b02ac2f53aae7fff294bacf335ed3d71b7ad847e4c6e327dd2d353793a0b6cf7`
  - Windows 安装包：10,690,798 / `b5052ce97013443ae36d9a7b4b297a28e90ab5ad7d2da5367e69f141ee58135a`
  - Windows 便携 ZIP：9,212,946 / `8a252da53d48258c5958f4d309bb7e86e9d74b34fb56f6cb1822c3f591e0ee04`
- **Web 内核**：1,628,226 bytes / `8E87DDFCC102DC4864DDC2A03E3F626D9AB39A561507A842FAFFEB8808A3411A`；Windows 静默安装 exit=0、1,012 MP3、卸载 exit=0、目录清空；便携 ZIP 1,018 项且 `testzip()` 通过。
- **验证边界**：转场没有逐帧录屏；ASR 等待未用真人韩语实跑；轻量版与 Windows 未逐路由；Android `1/388` 比 Windows `1/387` 多一张本机自制卡。详见 `docs/15-ui-polish-0.23.3.md`。

## 三十五、0.23.4 P0 六项增强（2026-12-07）

- **范围**：只做 P0：今日三段计划 `0/3` 完成态、每日目标/应用内提醒/连续保护、练习中心、提前学下一课、错题解释与同类再练、学情周报。课程、音频、品牌视觉不变。
- **今日页**：顶部 `计划 0/3`，三段各有 44px 勾选；勾选按天存入 `planDone`。每日目标 `10/15/20/30` 张，18:00 后未达标显示应用内提醒；连续保护 7 天一次，可把昨天补成保护日。
- **练习与提前学**：`#/practice` 提供 5/10/20 分钟组卷、到期/薄弱卡、最近错题、7 日负载；今日新卡清零后可提前一天解锁 D N+1，`aheadDate` 只放行一天。
- **错题与周报**：测验答错即时显示类别/口型/例句/场景出处，并可同模式再练 2 题；错题写入本机。进度页新增 7 日热力图、字母掌握、未来 7 天到期。
- **Web 内核**：1,655,404 bytes / SHA256 `03467801DD619571EC91846C3B1C7DB5F4FDCFCB279C60C70B92BD39CD3839A6`。
- **四包哈希**（大小 byte / SHA256）：
  - 完整版 APK：144,181,762 / `72d772ace63c0b60353a5381e1d6e3cb4cc21692a6ccf7184ea0da51e2d26d61`
  - 轻量版 APK：18,599,066 / `959b4704f4c969c1f341742ff28c03b9b43017220645b3026490236ac7c2325c`
  - Windows 安装包：10,692,217 / `d0a4171d94528cb6a25a3c6b52104b7dd23cc89d26c9b9c61081695626f04bc5`
  - Windows 便携 ZIP：9,201,433 / `a764855735b9838d3bbe5d8dfdb624115e433a9dcf520cad944ea4cc504a253a`
- **真机/安装**：完整版与轻量版覆盖安装 `Success`，完整版今日页/练习中心/进度页截图通过；Windows 静默安装 exit=0，`index.html` 与 1,012 MP3 就位。
- **验证边界**：系统通知/后台提醒未接原生桥；Android 与 Windows 包未逐路由回归；P1/P2 未开始。详见 `docs/16-p0-enhancements-0.23.4.md`。

## 三十六、0.23.5 P1/P2 十项增强（2026-12-07）

- **范围**：接 0.23.4 后完成剩余 P1 7–12 与 P2 13–16：字母描红/侧面口型、四类专项题型、语音时长对比、复习上限、全局播放条、3 分钟上手、本机检索、键盘焦点、备份提醒。品牌与课程内容不变。
- **练习**：`#/drill/dictation|cloze|order|listen-letter` 四题型；跟读页原声/我的时长条；复习上限 40/60/90/120 默认 60；全局底栏倍速/循环/停止。
- **上手与检索**：`#/start` 三步；`#/search` 覆盖 40 音/230 句/48 句型/260 词/台账，`Ctrl+K` 打开；结果局部刷新不丢焦点。
- **数据与边界**：字母页有描红外框与侧面线条示意，**没有逐字笔顺路径**，未伪造笔顺动画；语音对比只比时长/节奏，不做波形或基频；未做完整 WCAG/axe。
- **Web 内核**：1,708,674 bytes / SHA256 `33275F16B69FFA02905F3C54369B4222D5A3B570060A9E3B74B074E9FD5FE568`。
- **四包哈希**（大小 byte / SHA256）：
  - 完整版 APK：144,914,510 / `cc48699398aad09d00da5f6ad8ab30be6ef186e0e23ceabba438af6902148099`
  - 轻量版 APK：19,331,810 / `087164bdd325294c82f7ce9800ad4590f64edb1ffe98c21500576a3090fa5330`
  - Windows 安装包：10,702,156 / `92ae11d1686d248d5ca4f345709b160e4f4db2726a6cb10827aac4ea6a8bca3b`
  - Windows 便携 ZIP：9,214,777 / `cf995ce013e23b50b44e8fefaf066504b5a591e717092df54b8d7b551695316c`
- **验证边界**：播放条在 headless 短音频中立即隐藏，真机长音频已可见；ZIP 1,014 项 `testzip()` 通过；Android 两包 zipalign `Verification successful`。详见 `docs/17-p1-p2-enhancements-0.23.5.md`。

## 三十七、0.23.6 原生修复与交互打磨（2026-12-07）

- **底栏**：根因是 ≥720px 的 `position: sticky` 参与文档流，短页面停在内容末尾。改为 `position: fixed`；桌面为居中浮动 dock（`min(760px, calc(100% - 40px))`、`bottom: 14px`），移动端全宽贴底。1100×760 下 today/search/start 统一 `top 676 / bottom 746`；390 下 `top 775 / bottom 844`；320 下 `top 651 / bottom 720`。
- **抖动细节**：底栏背景改回不透明 `var(--paper)`；tab 按下取消 `translateY(1px)`；去掉底栏与播放条的 `backdrop-filter`；播放条与 dock 间距移动 7px、桌面 8px。
- **键盘**：`watchKeyboardDock()` 在键盘弹起时加 `kb-open`，隐藏 dock / 播放条 / toast；真机聚焦搜索框后 dock 消失，收起后原样回到 `top 855.5`。
- **Android 原生**：状态栏 / 导航栏深色图标 + 纸色底，`onWindowFocusChanged` 重施；Manifest `adjustResize` 与预测式返回；启动主题补 `postSplashScreenTheme`、`forceDarkAllowed=false`；备份改 `ACTION_CREATE_DOCUMENT` 回调；TTS `currentId` 与 `stop()` 回调；ASR 权限集中并自动续跑；生命周期释放桥与识别器。
- **真机验证**：OnePlus `PLQ110` / Android 17，完整版覆盖安装 `Success`；状态栏深色、键盘隐藏 / 恢复、备份取消 / 保存、TTS stop 回调均通过；语音判分进入识别加载态，无需二次点击。
- **Web 内核**：1,712,059 bytes / SHA256 `999E006C27470EAC0E5F31C610F369A6A166039713E4B305498A01B1A9EE1ABE`。
- **四包哈希**（大小 byte / SHA256）：
  - 完整版 APK：144,943,371 / `7F55190423DE9383E46AB219BF85B071CF5A2857224DABF4338E79F190D78E11`
  - 轻量版 APK：19,337,993 / `FBBC75691EC10E3850EA5AF30DD47A1B964D23DAAC0B5314C2D5ABAADBB50994`
  - Windows 安装包：10,702,822 / `0CA42FB45DE6434D0C730997EEA05EF86E8533317FF2F7EF6400916DD8A661CB`
  - Windows 便携 ZIP：9,215,559 / `7A43925BBDFE9594D8E46A3F1A27CA80A7F9B248CB813897A4228C6F0C06A474`
- **验证边界**：Windows 壳仍是 Edge `--app` + `file://`；未实测权限拒绝分支与真人韩语 20 词；release 仍用 debug 签名。详见 `docs/18-native-and-interaction-0.23.6.md`。

## 三十八、0.23.7 切页跟随与自绘下拉（2026-12-07）

- **底栏下沉**：根因是 `.shell` 转场横向位移动画造成临时横向溢出，390×844 下 `innerHeight` 在 300ms 内从 844 变成 875，固定底栏跟着掉出屏幕。`html, body` 增加 `overflow-x: hidden; overflow-x: clip;` 双写后，转场 9 帧 `innerHeight` 与 dock bottom 稳定 844；桌面 1100×760 稳定 746，真机 427×941 稳定 941。
- **场景跟随**：新增 `revealActiveSceneChip()`，点击右侧场景后把 `.scenechips .chip.on` 水平居中；390 下第 18 个场景 `scrollLeft=1925`，真机 427 下 `1891.4`，激活项均可见。
- **自绘下拉**：替换台账 `libPlatform` / `libTag` 与设置 `newLimit` / `dailyGoal` / `reviewCap` 共 5 个原生 `select`；保留 hidden input 与 change 事件。面板按顶栏、底栏和 `visualViewport` 自动上下翻转并限制高度，选中项自动滚入视野；点击外部、Esc、页面滚动、resize 关闭，面板内部滚动不关闭。
- **回归**：桌面 390×844 与真机 427×941 各扫 25 条主路由，0 error、0 横向溢出、每页 dock 贴底、`select=0`；320×720 picker 向上展开且无横向溢出。
- **Web 内核**：1,720,125 bytes / SHA256 `9959FE8114A51C00030AF0C2D838E1BBBE8E8DD2AE9BE6A7B7CB2EA1CCD5252C`。
- **四包哈希**（大小 byte / SHA256）：
  - 完整版 APK：144,924,708 / `fd0a1b7655204da8d3d29d196e90b82b709dbd9e1fc31dc0693c64510ba57cd8`
  - 轻量版 APK：19,345,340 / `9c7400963e1f77398c8316397711fa34c933c0ff249a35ea30abf1ec905f3bb2`
  - Windows 安装包：10,704,358 / `4e71a02894a22cea9ed70145018f8c33526fa0441ca73683f53068f41a7f8324`
  - Windows 便携 ZIP：9,217,724 / `e0bee30a63b328e4d58e68ad929128d61db8042fe40659b60d164a7c060f35c1`
- **验证边界**：只逐项复现场景 chip 的「点击不跟随」；Windows 壳仍为 Edge `--app` + `file://`；release 仍用 debug 签名。详见 `docs/19-interaction-followups-0.23.7.md`。

## 三十九、0.23.8 语义口径修复（2026-12-07）

- **每日上限**：`dueServed` 按日记录已服务的到期卡；`dueForSession()` 先排除已服务，再按 `reviewCap()` 剩余额度截断；`reviewCap` 的 90 / 120 不再被 60 截断。`reviewLog` 事件新增 `due` 字段。
- **目标单位**：设置与今日页统一为“每日评分目标 / 今日已评 X/Y 次”；目标只统计评分次数，新学与复习都计入。
- **完成态**：有剩余到期时显示“今日复习上限已到 · 剩余 X 张顺延明天”；目标是达成但还有剩余新卡时显示“今日新卡与到期已清 · 评分目标 X/Y”，不再误写“今日任务已完成”。
- **卡片页**：新卡数与今日页、`startSession()` 队列一致；`todo = due + offeredFresh`；上限文案写明“顺延”。
- **周报与术语**：“本周评分 / 新学”“已学字母”“次评分”；可见 SRS / FSRS 改为“间隔复习”；“学习台账”改为“学习素材”。`bumpLog()` 用 `new` 含全部新卡、`customNew` 单独累计，`weekNewCount()` 排除自制卡。
- **设置页窄屏**：长副注改为独立 `setting-note` 行并允许标题换行；390 与 320 的设置页恢复 `scrollWidth=clientWidth`。
- **验证**：`npm run check` 通过（387 卡 / 1,015 条音频 / 缺失 0）；`npm run test:srs` 通过（387 卡 / 30 天 / 1644 次评分）；桌面 390×844 与 320×720 各 21 路由 0 error、0 横向溢出；100 due / cap 40、cap 90、cap 满、无到期无新卡均按预期显示。
- **Web 内核**：1,724,418 bytes / SHA256 `D9C526D592784066729C295F3993BD4DD3F31BF2142C42E255CB5CF57BFDEDDE`。
- **四包哈希**（大小 byte / SHA256）：
  - 完整版 APK：144,928,565 / `F907CC5CE22420CBA87629032B8AE97903C0BF1EFEA384D5225AFC39F069ADB9`
  - 轻量版 APK：19,349,193 / `40585076896EEB2E14B7D648E765CCF40D1542DE04CBDD3240B4F9B16F51ED64`
  - Windows 安装包：10,705,180 / `857B4D589232A102A05E3E07136F700C7FEB8DA16985FCAAFC91499312AA6645`
  - Windows 便携 ZIP：9,218,732 / `935E335D7B63BB7703BCC487FBD3570B3AC1E317E5644C50645BFC53C9734EBB`
- **验证边界**：未做 Android 25 路由逐条复跑；未做 Windows 交互安装；`dueServed` 只回填带 `due` 字段的新版事件；release 仍用 debug 签名。详见 `docs/21-semantic-fixes-0.23.8.md`。

## 四十、0.23.9 前端一致性修复（2026-12-07）

- **P1**：上手页选中项副标题改用 `--on-ink-muted`（10.63:1）；热力图最高档 `--gold-strong` + 白字（4.88:1）；Toast 改为单一持久 `role=status` / `aria-live=polite` / `aria-atomic=true` 节点。
- **token / 字体**：三套 `:root` 合并为一套；Noto Serif KR 按实际字符子集化（695 字符 / 535 Hangul / 234,456 bytes），由 `build-web.mjs` base64 内联；OFL 见 `app/web/fonts/OFL.txt` 与 `THIRD_PARTY_NOTICES.md`。
- **布局 / 触控**：390 数字格 3 列、320 2 列、0 换行；320 的 plan-check / score / pb-btn 全部 44×44；≥980px 改为 148px 左侧 rail + 760px 主列，底部导航不再出现。
- **无障碍 / 动效**：skip link 首次 Tab 可见且 44px；LAN 表单 label、数字例句 aria 补齐；进度动画改 `transform:scaleX`，reduced-motion 下 `0s` / `animation:none`。
- **Web 内核**：2,040,890 bytes / SHA256 `8465C621106859DB547B15E6C6AE7AB2D8771E7B0A45E1B502AE43A612E230F1`。
- **版本 / 四包**：`package.json` 0.23.9；Android `versionCode 45` / 0.23.9（轻量版 0.23.9-novosk）；Windows setup 0.23.9。完整 APK 144,705,838 / `09bae125...`；轻量 APK 19,126,466 / `ba855041...`；setup 10,946,628 / `6777e5be...`；ZIP 9,456,106 / `7e6d2c8a...`。
- **验证**：390/320/1024 各 21 路由 0 error、0 横向溢出、0 低对比度、0 小触控；完整 APK `adb install -r` Success；Windows setup 静默安装 exit=0、1012 MP3；便携 ZIP 解压 1012 MP3、index 同 SHA。
- **边界**：0.23.9 完整版已安装但设备锁屏，未截页面；Android 21 路由逐条复跑仍未做；release 仍 debug 签名。详见 `docs/22-design-consistency-0.23.9.md`。

## 四十一、0.23.10 页面转场统一与外壳稳定（2026-12-07）

- **方向**：页面分 0 层（六个底部标签）与 1 层（详情 / 会话 / 测验 / 带参页），按层级差决定 `page-in` / `page-back` / `page-tab`；删除 `popstate` 置位的全局布尔，应用内返回改用一次性 `pendingBack`。从子页点底部标签回顶层，现在与按返回键同一方向。
- **节奏**：四个页面类共用 `--dur-3` 220ms 与 `--ease-out`，位移统一 12px；组件里的裸时长（120/160/180/260/320ms、`.18s`）全部收进 `--dur-1/2/3`。
- **外壳**：顶栏、`main`、底栏、播放条、路由播报区只建一次；之后只更新数值与 `main.innerHTML`，同类名转场强制回流重放。底栏不重挂高亮过渡，进度条宽度有过渡。
- **细节**：站内确认卡（焦点陷阱 / Esc / 关闭归位）、全站焦点环、`title` 接管、路由 `aria-live` 播报、`::selection`、`color-scheme`、桌面 `scrollbar-gutter`、reduced-motion 全局兜底。
- **实测**：390 下四类转场均 `0.22s`，方向与首帧位移符合层级；外壳节点跨导航同引用；reduced-motion 下 `animation:none` / `0s`。390/320/1024 各 21 路由 0 error、`scrollWidth == clientWidth`、0 低对比度、0 小触控。
- **版本 / 四包**：`package.json` 0.23.10；Android `versionCode 46` / 0.23.10（轻量版 0.23.10-novosk）；Windows setup 0.23.10。完整 APK 144,720,442 / `06d63854...`；轻量 APK 19,141,070 / `7b65b021...`；setup 10,951,309 / `b39ba458...`；ZIP 9,462,755 / `e5a301ef...`；Web 内核 2,057,604 bytes / `5884448F...`。
- **边界**：未做 Android 真机逐条复跑与 TalkBack 实听；Windows 壳仍为 Edge `--app` + `file://`；release 仍 debug 签名。详见 `docs/23-frontend-motion-0.23.10.md`。

## 四十二、0.23.11 版心与页内动效（2026-12-07）

- **补充**：交付自测又修三处——早期样式里残留的 `.page-head-side{padding-top:2px}` 让有按钮的标题行 46px、没按钮 44px，删旧定义并把三条并入契约段（两页均 121.98/44）；场景 chip 与字母详情改 `replaceState`，页内换参不压历史，返回键行为与跟读页一致；三处 chip 统一 `aria-pressed`。重打时发现增量 gradle 复用旧包体多出约 960KB，改 `clean` 后正常。
- **页内切换**：phrases 的场景参数不再算一层（`isSubPage` / `pageDepth` 对它返回 0），顶栏不再因点场景切进返回态；新增 `IN_PAGE_SWAP`，同名换参只给 `[data-swap]` 内容块挂 `swap-next` / `swap-prev` / `swap-in`，参数与页面级转场完全相同（220ms / `--ease-out` / 12px），方向按场景索引前后。场景页、跟读页、字母详情同一规则。
- **横条**：`.scenechips` 纳入滚动记忆；激活 chip 平滑居中；已滚动时左侧淡出；页内换场景改为播报场景名。
- **版心**：新增 `--sp-1..6`（4/8/12/16/24/32）与 `--lh-title/tight/copy`；`--panel-pad` 收到 16px；视图 144 处内联 `margin-top` 与 33 处内联卡片 `padding` 全部换成令牌或删除；`.page-head-title` 固定 44px 行高；今日页并入 `page-head`；`--fs-title` 单档 `clamp(25px, 6.4vw, 30px)`；`.lede` 去掉 62ch 限宽；`.korean` 按词换行。
- **实测**：21 路由 × 390/1024，页面宽度 350/648、左边缘 20/188 全一致；`h1` 25/29.5 与 30/35.4 各一档；`.lede` 14/23.1；卡片内边距只剩 16；顶层间距 0/4/8/12/16/24。页内 swap 均 220ms、整页无动画、顶栏不位移。390/320/1024 各 0 error / 0 溢出 / 0 低对比度 / 0 小触控。
- **版本 / 四包**：`package.json` 0.23.11；Android `versionCode 47` / 0.23.11（轻量版 0.23.11-novosk）；Windows setup 0.23.11。完整 APK 144,725,602 / `fca3dbb6…`；轻量 APK 19,146,230 / `12ec3ea4…`；setup 10,953,267 / `cc67c79f…`；ZIP 9,464,952 / `b9e735f1…`；Web 内核 2,064,410 bytes。三包内 index.html 与源文件同 SHA。详见 `docs/24-layout-rhythm-0.23.11.md`。
## 四十三、0.23.12 记忆层与跟读闸门（2026-12-07）

- **方法来源**：Candy 系列（四字口诀、身体部位字形联想、词首/词中两读、紧音配高频词、绕口令收官）与 EZ韩语_朴老师（先导→四节→40 音→收音→连读的轨道、「连读靠感觉不靠背」的中文类比）。只取做法，不搬视频与讲义，详见 `docs/25-teaching-methods-0.23.12.md`。
- **数据**：40 个字母全部补 `memory`（`anchor` / `anchor_type` / `anchor_note` / `shape`），36 条口诀锚 + 5 条紧音词锚；ㄱ ㄷ ㅂ ㅈ ㅎ 补 `medial_sound` / `medial_note`，ㅋ ㅌ ㅍ ㅊ 补 `drill`；新增 `content/tongue.yaml` 3 条绕口令（L1 간장 공장 / L2 기린 그림 / L3 경찰청 철창살），各带 zh / focus / tip / audio / audio_slow。卡片总数仍 387，绕口令不进 SRS。
- **界面**：字母表按 `class` 分四组（松音 5 / 紧音 5 / 送气 5 / 鼻流 4），元音按 基本 6 / ㅑ 系 6 / ㅘ 系 6 / 复合 3 分组；字母详情 `.memory-card` 给口诀、字形、词首词中、练法四行 + 一音五词（`firstSyllableJamo` 按首音节初/中声从 460 词筛最短 5 个，显示初声·中声·终声拆解）；抽卡背面同步三行；音变页 `.analogy` 先讲中文连读再上规则；跟读页三步闸门（`#recBtn` 初始 `disabled`，点「听原声」才解锁并推进 `data-step`）；练习中心绕口令段正常 / 慢速双按钮（新增 `playFile()` 直读 mp3，不进 `audioMap`）。
- **音频**：`make-audio.py` 的 `synth()` 支持逐 job 变速，绕口令正常 `-5%`、慢速 `-30%`，manifest 每项带 `rate`；全量 1032/1032 成功、失败 0，落盘 1018 个 MP3。
- **实测**：390 / 320 / 1024 三档截图复核四组、记法卡、一音五词、三步闸门、绕口令、类比块；320 下五格一行无溢出；21 路由 `scrollWidth == clientWidth`、errors 0；版心 350 / 左边缘 20 / 标题 25px·29.5 / 卡片 16px 内边距未破线。
- **版本 / 四包**：`package.json` 0.23.12；Android `versionCode 48` / 0.23.12（轻量版 0.23.12-novosk）；Windows setup 0.23.12。完整 APK 144,903,591 / `96cc9661…`；轻量 APK 19,324,219 / `2063fc5d…`；setup 11,092,529 / `a05afd3f…`；ZIP 9,603,091 / `d3136b7e…`；Web 内核 2,092,282 bytes / `29e83acc…`。两版 APK `apksigner verify` 通过（v2 方案），包内 `assets/public/index.html` 与源文件同 SHA，含 6 条绕口令音轨。
- **口径**：口诀只到单字母层，字母表页脚与每张记法卡都写「拼成音节一律读韩文原字」；全库只用一套口诀（Candy 四字版 + 紧音词锚），不掺「歌德不识字」通行版。
- **边界**：40 条字母音仍为 TTS（`audio_source: tts`）；罕用元音不足 3 个一音五词时回落例词；绕口令只跟读不判分；Android 真机逐条复跑与 TalkBack 实听未做。
## 四十四、0.23.13 字母连看（2026-12-07）

- **顺序**：辅音 松音→紧音→送气→鼻流、元音 基本→ㅑ→ㅘ→复合，组内按内容表；首尾相接（ㅇ→ㄱ、ㅢ→ㅏ），辅音与元音不互相串。详情页按钮、字母条、键盘、滑动共用同一序列与方向函数。
- **界面**：详情页顶部加字母条（19/21 枚，字形 + 罗马字，当前高亮并即时居中）与两侧 ← →；底部加「← ㅎ 上一个 / 第 16 / 19 / 下一个 ㄱ →」与「回到字母表」；meta 行加页码；大字母本身成为播放按钮。
- **手势与键盘**：桌面 ← / → 换字母（输入框内不接管）；手机单指横滑 48px 以上、横向大于纵向 1.6 倍、900ms 内完成才认，从按钮 / 字母条 / 描红画布起手不认；Android 轻震 5–8ms。
- **循环**：到头直接接回另一端，只在跨头尾时给一条轻提示；页内 swap 方向按索引，首尾相接按「往后」。
- **返回**：回字母表时把刚看的格子带回视野并闪一次边框；列表顶部加「上次看到 ㅊ · ch 继续 →」；深链打开元音字母时自动切到元音页。
- **窄屏**：320 下 A/B 音轨收成「♪ A / ♪ B」并排，不再把大字挤成两行。
- **实测**：390/320/1024 各 21 路由 0 error、`scrollWidth == clientWidth`；左滑 ㄱ→ㄷ、纵向滑不动、描红画布不触发；ㅢ 下一个 → ㅏ 并提示；返回后 `.last` 可见且闪一次。
- **版本 / 四包**：`package.json` 0.23.13；Android `versionCode 49` / 0.23.13（轻量版 0.23.13-novosk）；Windows setup 0.23.13。完整 APK 144,913,411 / `dada8828…`；轻量 APK 19,334,039 / `6bfb1c32…`；setup 11,095,438 / `0930cab2…`；ZIP 9,606,981 / `06282a57…`；Web 内核 2,107,658 bytes / `c892f06f…`。两版 APK `apksigner verify` 通过，包内 `assets/public/index.html` 与源文件同 SHA。
- **边界**：手势只在合成事件与模拟下验证；场景 / 句型页未加同类手势，避免与横向 chip 抢；真机逐页复跑仍未做。详见 `docs/26-letter-navigation-0.23.13.md`。
## 四十五、0.23.14 描红闭环与字母掌握（2026-12-07）

- **字母条**：字母条下方加 2px 进度线（当前位置 / 类别总数）；长按任意一枚 480ms 先按 A 音轨试听一句，松手不跳转，位移 >12px 取消；底部分页固定「▶ 连播 19 / 21」「看元音 / 看辅音」，并保留「回到字母表」；末尾一枚显示「辅音 19 个看完了 → 接着看元音」。
- **描红**：按字形 computed font 生成掩码，5px 圆形膨胀做手指容错；得分 = 覆盖率 70% + 越界率 30%，分「太轻了 / 偏出字形 / 再描一遍 / 还行 / 很像」五档并同步读屏；每字母记最佳分（只升不降）、可按笔顺回放、可隐藏外框。字号从 120px（实际字形仅 ~58px 高）放大到 `clamp(190px, 64vw, 260px)`、画布 200px（ㄱ 实测字形 146×121），正常描一遍即可得分。
- **掌握度**：`letters.seen` / `letters.traceBest` 进状态层；进度页新增「40 音掌握」（进度条 + 看过 / 描过红 / 均分，描红 <65% 的字母 chips 直跳详情，「从没看的 X 开始」）；字母表续看行同步显示已看数与描红均分。
- **真人音管线**：`tools/record-letters.html`（`scripts/build-recorder.mjs` 生成，内嵌 40 个字母与「读什么」）+ `scripts/import-letter-audio.mjs` 写 `audio/letters-human/<id>.wav`；`scripts/build.mjs` 改为真人音优先（存在即用，`audio_source: human`），否则回落 TTS 占位。真人录制需人来读，本轮未代录。
- **启动与发布**：`#bootShell` 启动骨架（한글 30 / 正在准备 40 音与离线音频… / 900ms 扫光，壳建好后 260ms 淡出）；`scripts/release.ps1 -Version x.y.z` 一键校验三处版本 → build-web → cap copy → gradle clean 双 flavor → 复制改名 → apksigner + 包内 index SHA 比对 → 刷 dist/windows → ISCC → 便携 zip → SHA256SUMS；`scripts/adb-install.ps1` 负责装包、启动、截图、扫崩溃日志（无设备时退出码 2 并打印手动清单）。
- **实测**：390 / 320 / 430 各 21 路由 0 error、`scrollWidth == clientWidth`；版心契约未破（版心 350 / 左 20 / 卡片 16px）；ㄱ 描横 + 竖两笔 69% 还行、`#traceBest` 69%；把线画到字形外 0% 偏出字形；ㅇ 显示章节衔接，页码「第 19 / 19 / 下一个回到 ㄱ」；320 分页一行放下。
- **版本 / 四包**：`package.json` 0.23.14；Android `versionCode 50` / 0.23.14（轻量版 0.23.14-novosk）；Windows setup 0.23.14。完整 APK 144,926,067 / `2ac6147a…`；轻量 APK 19,346,695 / `18fedfa7…`；setup 11,099,399 / `c0d407be…`；ZIP 9,612,406 / `d9d793cf…`；Web 内核 2,126,361 bytes / `eb043cb5…`。两版 APK `apksigner verify` 通过，包内 `assets/public/index.html` 与源文件同 SHA；便携 ZIP 含 index + 1019 个音频条目。
- **边界**：40 条真人音未录（管线已就绪）；真机逐页复跑无设备；辅音 ↔ 元音仍章内循环 + 手动切类。详见 `docs/27-letter-nav-0.23.14.md`。

## 四十六、0.23.15 描红判分修复（2026-12-07）

- **清空后不再判分**：根因是闲置态分数模板没有 `id="traceScore"`，`paintTraceScore()` 用 `outerHTML` 换回「描完自动评分」时把 id 弄丢，之后 `getElementById` 为 null 直接 return。修法：闲置态自带 id、卡片不再套外层 span；清空时连笔迹 / 计时器 / 笔触一起复位。
- **重复计算**：随 id 修复恢复；每收一笔原位重算，另加标题行「判分」按钮（`trace-grade`），无笔迹时只提示不伪造分数。
- **写完判定**：收笔监听扩到 `pointerup / pointercancel / lostpointercapture`（window capture + 画布双兜）；按住不动 1.2s 自动结算；结算后若仍按压，后续移动接成新笔画；新笔开始前先结算上一笔。
- **评分刻度**：覆盖率改为「墨迹按 10px 膨胀后覆盖多少字形」，避免线宽 7px 对笔画 18–26px 导致满分不可达；分档重定 `≥88 / ≥74 / ≥55`；太轻（墨迹 < 24px）与偏出字形（覆盖 < 30%）单独判定。
- **实测**：半笔 65% 再描一遍；横 + 竖 88% 很像；沿字形 100%；无关横线 13% 偏出字形；清空后第二笔正常出分；不发 pointerup 也结算。390 / 320 / 430 各 21 路由 0 error、`sw == cw`。
- **版本 / 四包**：`package.json` 0.23.15；Android `versionCode 51` / 0.23.15（轻量版 0.23.15-novosk）；Windows setup 0.23.15。完整 APK 144,928,547 / `1911af01…`；轻量 APK 19,349,171 / `5cb9cd2c…`；setup 11,100,387 / `b0789aca…`；ZIP 9,613,461 / `aca88269…`；Web 内核 2,129,792 bytes / `f24e366f…`。两版 APK `apksigner verify` 通过，包内 `assets/public/index.html` 与源文件同 SHA。详见 `docs/28-trace-fix-0.23.15.md`。

## 四十七、0.23.16 40 音真人音补全（2026-12-28，个人非商用）

- **音源**：torikorean（兔莉韩语）公开静态 40 音音档 `https://torikorean.com/audio/phonetics/`；19 辅音 `c-01..c-19`（字母名称 기역…쌍지읒）+ 21 元音 `v-01..v-21`（아…의），MP3 44.1 kHz、192 kbps（紧音 5 条 128 kbps）、0.55–1.83 秒/条、合计约 34.5 秒。
- **导入**：`scripts/import-torikorean-letters.mjs` → `audio/letters-human/<字母>.mp3`（40/40）+ `manifest.json`（逐条来源、读音、字节数、许可说明）；`--force` 可重下。
- **接入**：`content/hangul.yaml` 40 条 `audio_source: human`、`audio_note` 注明来源与个人非商用；`build.mjs` 真人音优先，字母卡 `a-<字母>` 与 `audioMap[<字母>]` 全部指向 `letters-human`；字母页脚注改「A 为真人录音（读字母名），B 为离线合成男声」。
- **边界**：B 轨 `audio/letters-b/` 仍为 TTS；例字走 `audio/letter-examples/`（113 条）；最小对立 15 组仍待真人。音频版权归 torikorean 作者，`*.mp3` 被 `.gitignore` 忽略不入库，仅个人学习使用，对外发布前须换自录或取得授权。
- **版本 / 四包**：`package.json` 0.23.16；Android `versionCode 52` / 0.23.16（轻量版 0.23.16-novosk）；Windows setup 0.23.16。完整 APK 145,737,156 / `6c006437…`；轻量 APK 20,157,784 / `c386022c…`；setup 11,845,688 / `351b0cf7…`；ZIP 10,369,792 / `c42c0cdb…`；Web 内核 2,133,210 bytes / `693b024a…`。两版 APK `apksigner verify` 通过，包内 `assets/public/index.html` 与源文件同 SHA；四包均含 40 个 `audio/letters-human/*.mp3`。详见 `docs/29-human-audio-sources.md`、`docs/30-torikorean-study.md` 5.6。

## 四十八、0.23.17 torikorean P0/P1 差异补齐（2026-12-28，个人非商用）

- **内容**：`scripts/apply-content-024.mjs` 给 `content/grammar.yaml` 48 句型各写 `register:{formal,polite,casual,note}`（正式 합니다체 / 礼貌 해요체 / 半语 반말 + 说明）；`content/plan.yaml` 30 天各写 `takeaway:{kr,zh}`（今日带走一句，30/30 在 `audioMap` 有离线音频）。`npm run check` 通过（48/48 句型、30/30 计划）。
- **拆读页** `#/decode`：整句按词点击 + 点词查义（`DECODE_EXTRA` 补充 160+ 口语变位/数词/量词/专名 + 词表回查；230 句 603 词覆盖 99.5%）→ 音节卡初/中/终拆解 + 代表音 → 四层 `.decode-layer` 用 IntersectionObserver 滚动揭示；朗读按音节权重逐词高亮（`decodePlay`）。入口：今日更多专项、场景句页头、今日手账。
- **语体三档 UI**：句型页公式下新增 `.register-grid` 三行对照与可播放按钮、用法说明。
- **今日手账 · 带走一句**：今日页三段计划下新增 `.takeaway-card`，带原声播放、拆读/跟读入口、三段勾完盖「今日已带走 · Dn」章；今日页更多专项卡数 `moreCount` 18（day≥28 为 17）。
- **随声高亮**：`playSequence(texts, rate, gap, onIndex)` 增加逐句回调；场景句连播当前句 `.phrase.is-speaking` 高亮并写 `speak.heard`；单句 ♪ 同步高亮所在句。`speak.heard` 补进 `normalize` 白名单。
- **韩语打字** `#/typing`：2-set 键位（屏幕键盘 + 电脑键盘映射），支持紧音（Shift 大写 / 连按两次）、复合元音 7 组叠加、双收音 11 组合并、收音遇元音移作下一音节初声、元音遇新元音补 `ㅇ`；词库 210 词（vocab 中有离线音的 2–4 音节词），每轮 10 词，记录 `state.typing{passed,runs,last}`（已进 defaultState/normalize）；`typingCompose` 210 词全量往返测试 210/210。
- **图鉴与收藏册**：进度页新增「30 天图鉴」16 枚徽章与「场景收藏册」20 张场景卡（听一句即收录、整组听完盖全收、点卡直达场景句）。
- **分支对话**：`DIALOGUES` 4 → 9 场景（新增 cafe/taxi/airport/shopping/return），每场景 3 轮 3 选项。
- **实测**：Playwright 本机 Chrome 全路由 0 pageerror / 0 console error；今日手账盖章、拆读点词/朗读高亮、场景句连播高亮、g-01 三档、打字一次打对/退格/自动下一词/刷新持久化、9 场景对话、16 徽章 + 20 收藏卡全部通过；390/320/430 无横向溢出。
- **版本 / 四包**：`package.json` 0.23.17；Android `versionCode 53` / 0.23.17（轻量版 0.23.17-novosk）；Windows setup 0.23.17。Web 内核 2,205,014 bytes / `dcd3559e…`；完整 APK 145,777,892 / `7905d447…`；轻量 APK 20,198,520 / `76fbeddc…`；setup 11,858,862 / `47290911…`；ZIP 10,388,070 / `641b138c…`。两版 APK 签名通过、内置 `assets/public/index.html` 与源文件同 SHA；setup 日志确认 40 个 `audio/letters-human/*.mp3` 仍被打入。

---

## 四十九、0.24.0 torikorean 差异全量补齐（2026-12-28，个人非商用）

- **内容管线**：新增 `scripts/apply-content-025.mjs`（幂等），生成 `content/dialogue.yaml`（9 场景 × 5 轮，每轮 3 选项 1 正确）、`content/reading.yaml`（8 篇 × 6 句 A1–A2 微阅读）、`content/extension.yaml`（4 周 31–60 天延展路线）；`scripts/build.mjs` 校验三者并写入 bundle；`data/content.bundle.json` 538.8 KB。
- **离线音频全覆盖与门禁**：`scripts/make-audio.py` 新增 612 条 edge-tts 合成（句型例句 240 + 语体三档 144 + 对话 A/回应 180 + 微阅读 48）；全库 1633 条引用 / 1670 个 MP3（含 40 条真人字母音）；`strictAudio` 缺任一展示句音频即构建失败，当前展示句缺失 0。
- **前端**：拆读通用化（句型例句/语体/对话/阅读/今日一句/搜索均进 `#/decode/<payload>`，点词最长前缀匹配 + 生词本星标）；新增 `#/journal` 今日手账、`#/writing` 写作、`#/wordbook` 生词本（闪卡自测）、`#/reading` 微阅读、`#/post30` 延展；分支对话 5 轮进度 + 离线音 + 拆读 + 跟读录音 + 1–5 自评；练习中心新增 `dictation-sentence` 句子听写与错题按题型筛选/重练/清空；自绘 SVG 贴纸（`stickerSvg`）用于已得徽章、收藏册、手账、延展周卡、阅读卡片；`styles.css` 追加新组件样式并做 320 适配。
- **工程细节**：`package.json` 0.24.0；`package-lock.json` 0.24.0；Android `versionCode 54` / `versionName 0.24.0`；`installer/hangul30.iss` 0.24.0；`buildBundle()` 的 `app` 版本改 0.24.0；进度页底部音频文案更新为「字母 40 音为个人非商用真人录音，其余为离线合成音」。
- **实测**：`npm run check` 通过（40 字母 / 48 句型 / 387 卡 / 230 句 / 9×5 对话 / 8 篇 48 句 / 4 周延展；音频 1633 条、展示句缺失 0）；Playwright（本机 Chrome）新路由与交互 0 error，390/320/430 无横向溢出。
- **版本 / 四包**：Web 内核 2,291,362 bytes / SHA256 `C9935DA4…`；完整 APK 155,831,553 / `dc629e42…`；轻量 APK 30,252,181 / `d69c0af9…`；setup 17,666,473 / `71d8710f…`；ZIP 17,395,960 / `f9fb3b90…`；两版 APK `assets/public/index.html` 与源文件同 SHA，lite 包内 1670 个 MP3；`dist/SHA256SUMS-0.24.0.txt`。
- **边界**：40 条真人字母音来自 torikorean 公开音档，仅个人非商用、不入库；新增 612 条为 edge-tts 离线合成，对外发布前需自录或取得授权；未做 Android 真机逐条复跑。
---

## 五十、0.25.0 交互合理性全量修复（2026-12-29，个人非商用）

- **依据**：`docs/32-interaction-rationality-0.24.0.md` 的 P0 → P1 → P2 共 14 项；详细逐项实现与验收见 `docs/33-interaction-fixes-0.25.0.md`。
- **P0**：手账 `journal-save` 只写 `journal.notes[date]` 与 `journal.savedAt[date]`，盖章仅由三段计划 3/3 决定（`togglePlanDone` 同步 `taken`）；新增通用 2-set 韩语屏幕键盘（`HKB_FIELDS={writingInput,journalNote,dictationInput}`），写作/手账/句子听写均有开关与面板；写作草稿按 `state.writing.drafts[patternId]` 保留，切句型不丢，反馈改中性「检查：已包含 / 还没出现替换词」，新增本周/已学/全部筛选。
- **P1**：对话录音对象改答对回应 `okOpt.kr`，自评区紧贴反馈并滚动可见，1–5 补文字锚点/场景均分/`sessionStorage` 恢复；手账输入 450ms 防抖自动保存 + `beforeunload` 兜底 + 30 天点阵可点回看补写；延展新增 `extension.manual` 手动覆盖与 `extEvidence(nav)` 模块证据自动打勾，本周 `<details>` 自动展开；错题区移到组卷卡下、新增 `mistakeRedo` 原题队列与单条移除、连对 2 次归档；生词本乱序三档评分 + 模糊/不认识再练 + 转自定义卡片（上限 100、`refId=wordbook:kr`）+ 星标 aria 同步；今日页主快捷 6 项，其余 24 项分四类，写作/阅读按天推荐，统一「今日一句」命名。
- **P2**：已得徽章保留原字符 + `stickerSvg('badge')` 外框；`stickerSvg('story', seed, theme)` 按 8 个故事主题映射自绘 SVG；手账/阅读/延展/拆读词触控补到 ≥44px；阅读默认隐中文、页头工具栏连播、逐句 heard/decoded、每篇 1 道 3 选 1 理解题并落盘；听写三档提示（full/first/audio）+ `dictDraft` 保输入 + 「重听重写本题」；`build.mjs` 统计唯一音频 1439 个 / 20.0 MB，设置页展示占用且注明随包内置不可清理；`decodeHref` 携带 `ctx`，拆读支持来源与同来源上一句/下一句。
- **验收补修**：听写页漏渲染 `hkbHtml('dictationInput')`；生词本评分按钮 `data-grade` 被全局闪卡评分拦截改 `data-wb-grade`；听写切提示重渲染丢输入补 `dictDraft` 回写。
- **工程细节**：`package.json` / `package-lock.json` 0.25.0；Android `versionCode 55` / `versionName 0.25.0`；`installer/hangul30.iss` 0.25.0；`buildBundle()` app 0.25.0。
- **实测**：`npm run check` 通过（40 字母 / 48 句型 / 387 卡 / 230 句 / 9×5 对话 / 8 篇 48 句 / 4 周延展；音频引用 1633 条、展示句缺失 0；离线音频文件 1439 个 / 20.0 MB）；`npm run build:web` 输出 2,344,082 bytes；Playwright 全项通过，320/390/430 共 11 路由横向溢出 0、0 pageerror。
- **版本 / 四包**：Web 内核 2,344,082 bytes / SHA256 `d1e4d8384ca7bc4a49da3e1c8a840f3c3fea8dd0acedd4080b9602ee0cc2a8ef`；完整 APK 155,863,897 / `c2c89e5b…`；轻量 APK 30,284,525 / `f8463f1d…`；setup 17,676,464 / `d658bf43…`；ZIP 17,409,106 / `c17a09b7…`；两版 APK 签名通过、内置 `assets/public/index.html` 与源文件同 SHA，lite 包内 1670 个 MP3；`dist/SHA256SUMS-0.25.0.txt`。
- **边界**：40 条真人字母音仍来自 torikorean 公开音档，仅个人非商用、不入库；其余为 edge-tts 离线合成；未做 Android 真机逐页复跑。

---

## 五十一、0.26.0 App 体验补充（2026-12-29，个人非商用）

- **背景**：`docs/30`、`docs/31`、`docs/32` 已分别完成内容对标与交互修复；`docs/34-app-ideas-0.26.0.md` 复盘 torikorean 学习进度并筛选适合离线单机的 App 想法。
- **精听电台 `#/radio`**：9 个场景对话 × 10 句 = 90 句，复用已有离线音频；默认盲听（只显示「♪ 盲听中」），可切原文/中文、上一句/下一句/跳句/从第 1 句盲听、整段连听；新增 `state.radio.heard` 记录每场景已听句（normalize 去重排序），列表与详情显示进度，刷新保留；折叠原文脚本可点击跳句；圆点/按钮/脚本行触控 ≥44px。
- **学习地图 `#/map`**：4 阶段 23 个入口（从零开始 / 每天的主线 / 把韩语用起来 / 回看与收藏），顶部 4 个总览（已学卡 / 40 音 / 微阅读 / 电台已听句）；有分母的入口显示进度条；全局导航不新增打卡。
- **故事贴纸馆**：进度页「30 天图鉴」内新增 8 篇微阅读主题贴纸，已读点亮、未读灰显，点击回到对应故事，显示已收录 n/8。
- **入口调整**：今日页更多专项由 24 项增至 26 项（电台入「听说与情景」，学习地图入「测验与工具」）；`render`/`appBack`/播放白名单接入 `radio` 与 `map`；`styles.css` 增补电台/地图/贴纸样式与 360px 以下单列。
- **版本**：`package.json` / `package-lock.json`、`android/app/build.gradle`（`versionCode 56` / `versionName 0.26.0`）、`installer/hangul30.iss`、`buildBundle()` 统一 0.26.0。
- **验收**：`npm run check` 通过（音频引用 1633 条 / 1439 文件 / 20.0 MB，缺失 0）；`npm run build:web` 输出 2,366,696 bytes；`verify-026` 全部通过（9 场景/90 句、盲听→原文→中文、已听进度落盘刷新保留、贴纸 8 张 1 亮 7 灰）；`verify-025` 全量回归通过；320/390/430 新页面横向溢出 0、0 pageerror。
- **四包**：Web 内核 `fa48aac1…`；轻量 APK 30,298,089 / `571813c2…`；完整 APK 155,877,461 / `68561ac2…`；setup 17,679,982 / `cd427a15…`；ZIP 17,414,573 / `f07f49b1…`；两版 APK 签名通过、内置 index 同 SHA，lite 含 1670 MP3；`dist/SHA256SUMS-0.26.0.txt`。
- **边界**：仅借鉴 App 产品流程，不搬运 torikorean 文案/图像/音频/题库；音频授权与离线单机边界不变。

---

## 五十二、0.27.0 返回语义与交互一致性修复（2026-12-29，个人非商用）

- **背景**：反馈「回到字母表实际回到场景」「很多操作方式、交互逻辑不合理」；根因是旧 `appBack()` 只看 `navStack` pop、忽略按钮/页头目标，顶栏返回键又丢失目标，浏览器 `popstate` 也未监听。
- **修复**：`backNav` 按显式目标替换跳转并清理 `navStack`；`historyBack` 仅用于无目标上下文返回；`BACK_LABEL_TARGET` 将全部页头标签（含今日手账、48 句型、音变规则、场景句、练习中心、生词本、微阅读、精听电台、分支对话、结营测试、字母表、打字、退出等）映射为路由；渲染后把页头返回目标同步到顶栏圆形返回键与 aria-label；`appBack(target,useHistory)` 先清生词本闪卡/错题重做/专项练习/打字进行中与结果态；支持带参显式目标（如 `reading/rain`）；拆读来源「← 返回」按 `ctx.k + ctx.id` 回微阅读/对话/句型/场景详情。
- **历史与引擎**：`navigate` 增加 `replaceHistory`，应用内返回改用 `replaceState`；新增 `popstate` 监听同步退栈并重绘，浏览器返回能真实回到并重绘上一页；安卓硬件返回与键盘返回保持兼容。
- **验收**：`npm run check` 通过（1633 音频引用 / 1439 文件 / 20.0 MB，缺失 0）；`npm run build:web` 输出 2,371,604 bytes；`verify-027-nav` 全通过（场景→字母表→详情→回到字母表、字母上下一个、浏览器返回重绘、20 条页头返回标签、生词本闪卡、专项练习、打字进行中/结果、阅读拆读切句后回来源、手账拆读、进度贴纸、320/390/430 溢出 0）；`verify-025/026` 全量回归通过、0 pageerror。
- **版本与四包**：0.27.0 / versionCode 57；Web 内核 SHA256 `5346ecf61bd2703862bb1081e177daeaea10a70842ed1da55c6aa72ee92fdc1b`；轻量 APK 30,301,517 / `ccd34834…`；完整 APK 155,880,889 / `bbcac135…`；setup 17,681,480 / `d3972afd…`；ZIP 17,416,092 / `43b6db1e…`；两版 APK 签名通过、内置 index 同 SHA，lite 含 1670 MP3；`dist/SHA256SUMS-0.27.0.txt`。
- **边界**：仅修导航与状态一致性，不改课程内容与音频授权；未做 Android 真机逐页复跑。

---

## 五十三、0.28.0 前端视觉全面美化（2026-12-29，个人非商用）

- **方向**：沿用「暖纸练习簿」：暖纸底、纸白卡、墨色正文，朱红只做批注；签名是顶栏「30」红印章、页头红线、字母格淡田字格与当前项红框；中文无衬线 + `Hangul Serif`。
- **版式与层级**：`#app` 桌面网格改为 `184px + 流式内容 + 184px`、上限 1440px；页面最多 1000px 居中；侧栏 160px 纸卡；今日页 ≥1280px 左右分栏（左标题、右台账）；标题字重收敛到 500，页标题放大到 `clamp(28px,7vw,34px)`；今日日号、今日统计、进度页统计使用韩文衬线数字。
- **组件**：场景条改为下划线索引标签；角色切换改为无边框分段控件；短语播放入口改圆钮；字母格加淡田字格（当前格红框与浅红背景）；电台列表手机单列目录、桌面双列，带 01–09 序号与已听进度线；重画 `listen` 耳机图标；进度页统计保持透明纸面分隔，不继承 `.soft` 卡片壳；移除装饰性渐变与过重阴影。
- **相关文件**：`app/web/styles.css` 追加 0.28.0 样式段并补 `--radius-lg` / `--shadow-paper(-sm)`；`app/web/app.js` 仅改顶栏品牌结构、今日页 `today-page/today-top` 包裹、电台列表项结构与 `listen` 图标；未改路由、返回、学习逻辑与内容。
- **验收**：`npm run check` 通过（1633 音频引用 / 1439 文件 / 20.0 MB，缺失 0）；`npm run build:web` 输出 2,388,144 bytes；`verify-025`、`verify-026`、`verify-027-nav` 全部退出码 0、`ERRORS: []`、溢出 0；390×844 与 1280×900 改前/改后截图对比，无独立子 Agent 评审。
- **版本与四包**：0.28.0 / versionCode 58；Web 内核 SHA256 `6bf4fbf617b31c13684168762e5ae2127c70d086e997a68092ac41c0b3c8b297`；轻量 APK 30,310,429 / `1fe48f0e…`；完整 APK 155,889,801 / `361946c0…`；setup 17,684,110 / `de6d1f63…`；ZIP 17,419,824 / `6d6b9b16…`；两版 APK 签名通过、内置 index 同 SHA，lite 含 1670 MP3；`dist/SHA256SUMS-0.28.0.txt`。
- **边界**：只做视觉与展示结构优化；不搬运 torikorean 版权素材；离线单机与个人非商用边界不变。

---

## 五十四、0.29.0 方法课（2026-12-29，个人非商用）

- **依据**：`docs/37-ez-korean-teacher-notes.md` 对抖音博主「EZ韩语_朴老师」32 条作品归纳的 10 条教学法/产品建议，全部做成独立「方法课」`#/method`（发音 / 造句 / 表达 / 节奏），原创例句，不搬运原视频、图片、音频、题库。
- **内容数据**：新增 `content/method.yaml`；`scripts/build.mjs` 校验 10 个模块并注入 `data/content.bundle.json`：发音三队 7 代表音、三关 15 题（5 对 4 / 5 对 4 / 5 对 2）、主宾谓造句（3 主语 × 4 宾语）、包装纸（8 动词 × 5 词尾）、助词 3 张对比卡 + 6 题、易混音 7 组、螺旋复习 4 步 + 5 个连读/音变拆步例、4 个生活句型包（-고 싶어 10 / 네 6 / 두 10 / 星期 7）、口语礼貌三档（3 句 × 3 档）、学习节奏 4 提示 + 3 段时长 + 4 阶段自检。
- **交互与状态**：`methodView(param)` 渲染 4 tab，`IN_PAGE_SWAP` 切页内内容、`replaceState` 不压历史；三关自测逐题判分并写 `state.method.gates[gateId] = { best, passed, at }`（`normalize` 兼容旧进度并限制 0–5）；结果、切题、退出自动滚回关卡区域；方法课返回走 `backNav('today')`。
- **入口**：今日页主快捷新增「方法课」（main-quick 6 → 7）并加底部温和节奏提示；学习地图新增第 2 阶段「方法课 · 把韩语搭起来」4 卡（地图 5 阶段 27 卡）；字母表、48 句型、音变规则、数字/时间页加 `.method-inline` 虚线入口直达对应 tab。
- **视觉**：`app/web/styles.css` 追加 0.29.0 `method-*` 与 `.method-inline` 样式；沿用暖纸 tokens、单一朱红 accent，无渐变/发光，触控区 ≥44px，hover / active / focus-visible 齐备。
- **音频边界**：发音模块的字母音、7 代表音例词、音变拆步例词复用已有离线 MP3；新增句型包例句与少数未内置音轨词走 `speak()` 系统韩语语音兜底，不新增/不搬运音频文件。
- **验收**：`node --check app/web/app.js` / `npm run check` / `npm run build:web` 通过（方法课 10 模块校验通过，387 卡，展示句缺失 0，音频 1633 条 / 1439 文件 / 20.0 MB）；`smoke-method` 58/58、0 error，390/1280 溢出 0 并截图自查；`verify-025`、`verify-026`、`verify-027-nav` 全通过；未派独立子 Agent 视觉评审。
- **版本与四包**：0.29.0 / versionCode 59；Web 内核 2,474,134 bytes / SHA256 `2348a6dc11026ff86e91c8a358612c8e7e169e373a69f9412d60d517d8f907ea`；轻量 APK 30,352,061 / `14e975e3…`；完整 APK 155,931,433 / `2d595caa…`；便携 ZIP 17,440,608 / `e50ac4da…`；安装包 17,699,226 / `7c450e31…`；两版 APK 签名通过、内置 index 同 SHA；`dist/SHA256SUMS-0.29.0.txt`。详见 `docs/38-method-course-0.29.0.md`。

---

## 五十五、0.30.0 交互逻辑与页面层级全面治理（2026-12-29，个人非商用）

- **起因**：全面检查交互逻辑与层级合理性；审计发现路由斜杠参数未解析、浏览器 `history` 与自建 `navStack` 双轨并行、筛选 chip 误 push 历史、返回文案与目标不一致等结构性问题。
- **导航契约**：删除 `navStack`，浏览器 `history` 作为唯一时间线（`history.state` 记录 `h30` / `h30Pos` / `h30Return`，`histByPos` 精确映射历史位置）；统一 `parseRouteTarget` 解析 `page/param`；区分筛选/互切 `replaceState` 与列表→详情 `pushState`；返回优先级统一为「弹层 → 页内临时态 → 脏表单/活跃测验确认 → 明确文案目标 → 上下文来源（3 分钟上手 / 搜索结果）→ 规范父级 / 今日」。底栏只对 6 个一级标签高亮，工具子页不再假亮「今日」。
- **专项修复**：写作带参 URL 句型 chip 真切换与草稿隔离、跨页前草稿立即落盘（`flushDrafts`）；拆读按结构化上下文返回阅读/对话/句型/场景原句页并移除重复返回按钮；搜索返回保留关键词且不自动弹键盘；`skip-link` 不劫持路由；保存表单/结束会话后不污染浏览器返回；确认框防并发覆盖、`stopImmediatePropagation` 阻断 Esc 连带退页与背景 Space 穿透；答题键盘 Enter 下一题；HKB 不再聚焦自动双弹且重绘保持状态；下拉隐藏 listbox 不再屏蔽 tooltip；Android 原生返回先收系统软键盘，确认框/下拉框打开时先关弹层而非退出 App。
- **验收**：新增常驻脚本 `scripts/verify-interaction.cjs`（`npm run verify:interaction`），桌面 1280×800 与手机 390×844 各 46 项 + 全局 1 项共 **93/93 通过**；`npm run check`、`npm run test:srs`、`npm run build:web` 全通过；44 条路由无横向溢出、顶栏与页头返回文案一致、0 pageerror。
- **版本与四包**：0.30.0 / versionCode 60；Web 内核 2,497,046 bytes / SHA256 `6d0ba9ff300e62eca6071d03dac4ba64d0820c4de90281668d1e5e23fe512c14`；轻量 APK 30,366,637 / `b87223b2…`；完整 APK 155,946,637 / `086f0998…`；便携 ZIP 17,446,941 / `4bdf65b7…`；安装包 17,704,188 / `e02344ae…`；两版 APK 签名通过、内置 index 同 SHA；`dist/SHA256SUMS-0.30.0.txt`。详见 `docs/39-interaction-hierarchy-fixes-0.30.0.md`。

---

## 五十六、0.31.0 使用交互逻辑统一与复杂度安全收口（2026-12-29，个人非商用）

- **起因**：0.30.0 路由与层级治理完成后，继续全面检查使用过程中的交互一致性、页面层级与单文件代码复杂度。
- **统一离开守卫**：新增全应用唯一两阶段事务守卫 `guardSessionLeave`（先确认后清理，取消零破坏），接入 `navUser`（底部 tab / 链接）、`handleNativePop`（浏览器 Back / Android 硬件返回）与 `doAppBack`（顶栏 / 页内返回 / Esc）。修复 SRS 卡片会话从底部 tab 或浏览器 Back 离开时不落快照、半途内存 session 残留复活；drill 已答后离开不确认且 `drillRun` 下次突然复活（现未答预览直接离开不残留，已答确认后清空，取消保留）；分支对话浏览器 Back 不弹窗且留 sessionStorage（现与应用内返回一致确认并清除）。
- **新手引导**：第 2/3 步 Esc / 硬件返回 / 页头返回统一退回上一步，页头文案同步「上一步」；完成或跳过改用 `goRoute('today', null, { replace: true })` 替换当前历史条目，完成后浏览器 Back 不再回 `#/start`。
- **进度页层级减负**：原「设置」卡拆为纯「学习设置」（`#statsSettingsSec`）与默认折叠的「19 行成绩与数据明细」（`#statsMetricsFold`）；录音库（`#statsClipsFold`）与局域网直传 WebRTC 面板（`#statsLanFold`）默认折叠，备份保持可见；页头下新增 3 个快捷定位按钮（`stats-jump` 自动展开目标折叠区并滚动定位）。手机 390×844 页高从 7.66 屏降到 5.73 屏，原版按钮 `data-action` 零丢失。
- **代码复杂度安全收口**：保持单 IIFE、不改存储 schema / 导入导出 / `data-action` / `h30HandleBack` 契约。主 click 回调 913 行 CC 517 → 105 行 CC 55（拆 16 个动作子处理器，覆盖 188→189 action 零遗漏）；`normalize` 246/CC 225 → 5/CC 3（8 个业务域子构建器）；`render` 181/CC 152 → 57/CC 41（`ROUTE_VIEW_MAP` 31 路映射 + 钩子子函数）；`methodView` 389/CC 78 → 34/CC 13（4 个 tab 子函数）；`statsView` 277/CC 138 → 141/CC 82（10 个展示子函数）；`keydown` 140/CC 119 → 62/CC 53；`mergeProgress` 103/CC 118 → 10/CC 1（6 个域子函数）；清理 4 个零引用死函数（`speakTTS`、`clipList`、`syncHistState`、`lanCodeBox`）。具名函数 CC>100 从 6 个降为 0，>200 行函数清零（最长 `todayView` 190 行）。
- **验收**：`npm run check`、`test:srs`、`build:web` 全通过；`normalize` 与 `mergeProgress` 各 200 组随机等价测试逐字节 0 差异；方法课四 tab 正文与 0.30.0 原版文本长度完全一致（2485/1304/933/866）；`scripts/verify-interaction.cjs` 扩展第 13–18 节离开守卫与层级断言，桌面 1280×800 与手机 390×844 共 **127/127 通过**，0 pageerror / 非资源 console error。
- **版本与四包**：0.31.0 / versionCode 61；Web 内核 2,510,056 bytes / SHA256 `61b390f814728d6f450c701a8aa2f419e789cfc9d65421d2e0f979dd64316cbd`；轻量 APK 30373949 / `6dd8972f…`；完整 APK 155953949 / `3901e4de…`；便携 ZIP 17450226 / `31d64c47…`；安装包 17706791 / `63f75668…`；两版 APK 签名通过、内置 index 同 SHA；`dist/SHA256SUMS-0.31.0.txt`。详见 `docs/40-interaction-complexity-0.31.0.md`。

---

## 五十七、0.35.0 对照兔莉韩语缺口补齐（2026-12-29，个人非商用）

- **依据**：`docs/44-torikorean-gap-review-0.34.0.md` 第五节路线；只借鉴模块划分与练习流程，内容全部原创。
- **内容**：新增 `content/tori.yaml`（12 课新手村、4 组易混、6 双收音、6 章语法/36 题/21 易错点、12 主题词包、36 活用表达、12 篇分级阅读、5 类输出题库、4 段短剧）；`content/dialogue.yaml` 追加 6 场景共 15 场景并带难度/角色/预习；`scripts/build.mjs` 与 `scripts/make-audio.py` 增加 tori 校验、映射与音频任务（新增 149 条，展示句缺失 0）。
- **前端**：新增 11 个路由（village / grammarlab / studio / wordpacks / dictionary / skits / typeclub / challenge / radio/daily / dialogue/call 与阅读分级视图），增强今日 6 步、31–90 天、拆读自由输入与小测、对话预习、进度页折叠仪表盘；`styles.css` 追加 `.tor-*` 组件样式。
- **验收**：`npm run check` / `test:srs` / `build:web` 通过；`verify:interaction` **153/153** 通过；新增模块 Playwright 冒烟 0 pageerror。
- **版本与四包**：0.35.0 / versionCode 65；Web 内核 2,838,823 bytes / `9a53c2ca1593f146ecc9731c9d0cc5021b922fab7bc2b10c05794061352057d0`；轻量 APK 36,776,417 / `f8c3c64d…`；完整 APK 162,356,109 / `a6cecc40…`；便携 ZIP 22,023,874 / `5545af05…`；安装包 21,628,810 / `d1744214…`；`dist/SHA256SUMS-0.35.0.txt`。详见 `docs/45-torikorean-gap-implementation-0.35.0.md`。

---

## 五十八、0.36.0 全页面布局与内容分区优化（2026-12-29，个人非商用）

- **问题**：0.35.0 新增页面与长页面存在标签横滑不可发现、同类入口分散、阅读列表基础/分级重复、移动端阅读行按钮挤压、部分辅助字 10px 与手账播放键偏小。
- **方案**：统一 `.tor-tabs` 可换行标签栏与折叠区样式；今日页按 6 主题分组并默认折叠 6 步；阅读合并为 20 篇 + 难度筛选；进度页模块进度与收藏收进折叠；词典引导 + 每页 20 条分页；词包四 tab；输出练习室单行仪表盘；语法练习室默认收起句型；拆读调整顺序并补查词；30 天后扩为 9 周；二周目三列、分支对话列表化；学习地图阶段入口补全；辅助字 ≥11px、手账播放键 ≥40px；修正 `rp-06` 重名篇目。
- **验收**：`node --check` / `npm run check` / `npm run test:srs` / `npm run build:web` / `npm run verify:interaction` **153/153** 通过；双视口（1280×900 / 390×844）51 路由审计 0 横向溢出、每页 1 个 h1、0 可见小字 <11px、0 按钮 <34px、0 pageerror。
- **版本与四包**：0.36.0 / versionCode 66；Web 内核 2,851,436 bytes / `0be1ccd2a84bdf0f592cb29bf2da031b70889390b1a955dcd8b39274a3f66822`；轻量 APK 36,782,717 / `ed390515…`；完整 APK 162,362,409 / `6d7e3071…`；便携 ZIP 22,026,367 / `f2ecb112…`；安装包 21,630,670 / `d1ebb047…`；`dist/SHA256SUMS-0.36.0.txt`。详见 `docs/46-layout-partition-0.36.0.md`。

---

## 五十九、0.37.0 品牌识别系统 v2.0（2026-12-29，个人非商用）

- **研究判断**：对标 `torikorean.com`（兔莉韩语）与语言学习品类，放弃「吉祥物 + 游戏世界」与「30 天流利」承诺；定位「30 天离线韩文练习册」，主张「一天一页，30 天开口。」（`하루 한 장, 30일의 한글.`），色彩比例纸 70 / 墨 25 / 朱 5。
- **资产与文档**：新增 `brand/` 6 个自包含 SVG（`logo-lockup.svg`、`logo-lockup-ink.svg`、`seal-30.svg`、`mark-hangul30.svg`、`app-icon.svg`、`day-grid-30.svg`，文字转路径由 `scripts/make-brand-svg.py` 生成）；`docs/brand-board.html` 8 章品牌手册；`docs/brand-guidelines.md` 升至 v2.0；`DESIGN.md` 增加品牌资产章节并修正版心/字号/内边距口径。
- **应用落地**：`app/web/app.js` 与 `styles.css` 页眉改为「한글 + 22px 朱红 30 日印 + 14×2 朱批短线」，≤370px 降为 19px/20px/12×2，带返回键左侧留白 64px；启动骨架同步；新增 `app/web/favicon.svg` 并由 `scripts/build-web.mjs` 内联为 data URI；`scripts/make-icons.py` 重写，重生成传统/圆形/自适应图标与 11 张竖横屏启动图，背景色 `#F4EFE5`；`scripts/release.ps1` Windows 载荷复制 favicon。
- **验收**：品牌手册 shoot 1440×900 / 全页 / 390×844 无控制台错误、无溢出、无坏图；应用 1280 / 390 / 320 宽无溢出、favicon 0 失败请求、`document.fonts.check('16px "Hangul Serif"')` 为真；`node --check` / `npm run check` / `npm run build:web` / `npm run test:srs` / `npm run verify:interaction` **153/153** 通过；四包 `pwsh -File scripts/release.ps1 -Version 0.37.0` 生成，APK 签名与内置 index 一致。
- **版本与四包**：0.37.0 / versionCode 67；Web 内核 2,853,746 bytes / `9cab7c59f57ea7f7ccd09ffecbbdd2d371caf7ce9054f244bf432580a5acd904`；轻量 APK 37,059,952 / `318549cc…`；完整 APK 162,639,648 / `16268209…`；便携 ZIP 22,028,098 / `2690eb8b…`；安装包 21,631,623 / `6d47d62a…`；`dist/SHA256SUMS-0.37.0.txt`。详见 `docs/47-brand-identity-0.37.0.md`。

---

## 六十、0.37.1 品牌图标居中修订（2026-12-29，个人非商用）

- **问题**：用户反馈品牌图标内容不居中。实测 512 应用图标墨迹四边留白左 175 / 右 191（中心左移 8px），自适应前景 432 左 132 / 右 149（左移 8.5px）；`brand/app-icon.svg` 的 `translate(76 74)` 也把标记放低 4.2px；`favicon.svg` 的 `translate(9.5 9.25)` 轻微偏左下。
- **根因**：`scripts/make-icons.py` 的 `draw_mark()` 用墨迹包围盒中心 `(67, 66.5)` 反推左上角，但标记水平实际范围是 38..90（中心 64），导致所有 Android 图标与启动图横向左偏 3 格；同时把 128 画板原有的上 25 / 下 20 下划线视觉留白抹平。
- **修复**：统一改为以 128×128 设计画板中心对齐（`x0 = cx − 64k、y0 = cy − 64k`）；画板内左右 38/38 对称、上 25 / 下 20 作为朱红短线作下划线的视觉补偿。`brand/app-icon.svg` 改 `translate(76.8 76.8) scale(2.8)`，`app/web/favicon.svg` 改 `translate(9.6 9.6) scale(.35)`；`docs/brand-guidelines.md`、`DESIGN.md` 补充「禁止按墨迹包围盒二次求中心」的规则。
- **重生成与实测**：`python scripts/make-icons.py` 重生成 5 档传统/圆形/自适应图标与 11 张竖横屏启动图并重建背景色；512 应用图标/圆形图标四边留白 183/183、上 147 / 下 133（中心下沉 7px）；432 自适应前景 141/140、上 103 / 88；各密度图标左右差 ≤1px（抗锯齿）。`npm run build:web` 重建 2,839,477 bytes / `8c9a1c0408278546f640508de10ea3e7b284b78115f411f351dbfbaabefb80ce`，favicon data URI 已含新变换。
- **验收**：`node --check` / `npm run check` / `npm run test:srs` / `npm run build:web` / `npm run verify:interaction` **153/153** 通过；品牌手册 `oil-ui` shoot 1440×900 / 全页 / 390×844 无控制台错误、横向溢出或坏图，应用章节图标与手机启动示意居中正常；四包 `pwsh -File scripts/release.ps1 -Version 0.37.1` 生成，APK 签名与内置 index、`assets/public/favicon.svg` 及 `res/mipmap-xxxhdpi-v4/ic_launcher_foreground.png` 一致。
- **版本与四包**：0.37.1 / versionCode 68；轻量 APK 37,055,616 / `0994ec84865f35c76d1e78c4fffb56b34967595f520180d0729cf56fde8fd325`；完整 APK 162,635,312 / `bd61c4fa57fa40f2f66d4c8b7a4d5268c0cc54dfa307f29c5533c544f15be4ae`；便携 ZIP 22,027,324 / `23d2f82329725795ccc5f7cd3cdaaa47622361a326535e2257f792588235e499`；安装包 21,631,309 / `4b1a41e407a67bf0592c6daba8f3249b737c3f3204b0d9c8034d693a8d9fbfa7`；`dist/SHA256SUMS-0.37.1.txt`。详见 `docs/48-icon-centering-0.37.1.md`。

---

## 六十一、0.38.0 开源发布准备与完整品牌资产（2026-12-29）

- **开源合规**：新增 MIT `LICENSE`、`TRADEMARK.md`；重写 `THIRD_PARTY_NOTICES.md` 并附 `licenses/Apache-2.0.txt`；从索引移除 `audio/manifest.json`、`audio/letters-human/manifest.json`、`content/raw/ko_50k.txt`，删除 `scripts/import-torikorean-letters.mjs` 并加入 `.gitignore`；新增 `scripts/audit-audio-license.py` 检测未授权音频；`scripts/build.mjs` 默认非严格音频（`--strict-audio` / `H30_STRICT_AUDIO=1` 才阻塞）；`scripts/release.ps1` 先严格构建 Web 内核再同步 Android / Inno Setup。**torikorean 字母音与 Edge TTS 占位音仅本地使用，不随仓库分发，本地四包不上传 GitHub Releases。**
- **社区与 CI**：新增 `CONTRIBUTING.md`、`CODE_OF_CONDUCT.md`、`SECURITY.md`、`CHANGELOG.md`；`.github/workflows/ci.yml`（Node 22：`npm ci` / `check` / `test:srs` / `node --check` / `build:web`）、Issue 模板、PR 模板、Dependabot；重写 `README.md` 与 `README.en.md`，并生成 `docs/screenshots/` 6 张真实界面截图。
- **品牌 v2.1**：`scripts/make-brand-svg.py` 生成 13 个 SVG（横版/上下组合/单色/反白、ㅎ 标记反白、30 印、应用图标、30 格）；`scripts/export-brand-assets.py` 导出 `brand/exports/` 26 个 PNG/ICO（应用图标 16–1024、圆形 256/512、`app-icon.ico`、`favicon.ico`、`apple-touch-icon.png`、`github-avatar.png`、`github-social-preview.png` 1280×640、`readme-hero.png` 1600×600、三版透明横版 Logo、标记位图）；新增 `brand/README.md`、`brand/brand-tokens.json`；`docs/brand-guidelines.md` 升至 v2.1；`docs/brand-board.html` 升至 v2.1 并补开源应用展示；`app/web/` 增加 `favicon.ico` / `favicon-32.png` / `apple-touch-icon.png` / `icon-192.png`；`installer/hangul30.iss` 统一使用 `app.ico` 作为安装器、卸载项与快捷方式图标。
- **验证**：`npm run check`（387 卡、40 音、展示句缺失 0）、`npm run test:srs`（387 卡 / 30 天 / 1644 次评分）、`node --check app/web/app.js`、`npm run build:web`（2,853,141 bytes / `3fc662d309c79b91d8047ec2379e78c9c41e7739ee63fdf9be18dfb91a5dea98`）、`npm run verify:interaction` **153/153** 通过；干净导出树（0 个 MP3）执行 `npm ci`、`node scripts/build.mjs`（警告 85 条、退出 0）、`node scripts/build-web.mjs`、`npm run test:srs` 均通过；品牌手册 9 页重截无坏图。
- **版本与本地四包（不公开上传）**：0.38.0 / versionCode 69；轻量 APK 37,111,105 / `eb9d306d…`；完整 APK 162,690,801 / `2e31e524…`；便携 ZIP 22,111,926 / `0aa92ce8…`；安装包 21,683,512 / `3301022c…`；`dist/SHA256SUMS-0.38.0.txt`。详见 `docs/49-open-source-release-and-brand-kit.md`。
