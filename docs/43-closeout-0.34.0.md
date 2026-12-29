# 0.34.0 三项未做项收口（最近搜索 / 方法课折叠 / 原生返回桥）

> 日期：2026-12-29 ｜ 范围：Web 内核（`app/web/app.js`、`styles.css`、重建的 `index.html`）、Android `MainActivity.java` 与双端四包
> 边界：个人非商用。学习业务规则（FSRS、评分、卡片/句型/场景/方法课内容）不变；`hangul30.state.v1` 仍是同一进度对象，新增可选 `searchRecent` 字段并向下兼容；`.h30` 仍为 `schemaVersion 2`；未新增任何图片、音频或动画资源。

## 1. 本轮来源

0.32.0 交付说明列出三条未做项，用户先要求「继续所有都做」完成 0.33.0，随后引用这三条未做项回复「完成」：

1. 未改任何业务逻辑、存储 schema、导入导出、快捷键与原生桥；
2. 未新增图片、音频或动画；未做 Android 真机人工走查与 TalkBack 实测；
3. 方法课手机整页仍最长（6362px），因 10 个模块均为参考型展开内容，未继续压缩。

本轮把能落地的全部收口为 0.34.0；真机与 TalkBack 仍受本机无设备/无模拟器限制。

## 2. 最近搜索进入进度 schema、快捷键与页面标题

- **写入进度 schema**
  - 新增 `normalizeSearchRecent(arr)`：丢弃非数组；每项合并连续空白并去首尾空格、截断到 60 字符；空项丢弃；按 `toLowerCase()` 去重；最多 6 条。
  - `defaultState()` 增加 `searchRecent: []`；`normalizePartCore()` 始终归一化输出 `searchRecent`；旧进度缺少该字段时自动补空数组。
  - `recentSearches()` / `rememberSearch(q)` / `clearRecentSearches()` 改为读写 `state.searchRecent` 并调用 `save()`，删除旧的独立键 `hangul30.search-recent.v1` 运行时读写。
  - 旧键迁移（启动时一次）：若旧键存在则把旧记录规范化后追加到 `state.searchRecent`（当前记录优先），写回进度并移除旧键；旧用户升级后最近搜索不丢。
- **导入导出**
  - `.h30` 的 `progress: state` 与 `checksum` 自然包含 `searchRecent`（`schemaVersion` 保持 2）。
  - 合并导入 `mergeProgress()` 将导入包中的 `searchRecent` 排在当前记录前合并、去重并截断到 6 条。
  - 覆盖导入走 `normalize(payload)`，以备份中的最近搜索为准。
  - 实测：旧键 `["안녕"," 물 ","안녕"]` + 已有 `["물"]` 启动后旧键移除、结果为 `["물","안녕"]`；导出 `.h30` 含 `progress.searchRecent` 与校验和；合并导入 `["물","안녕"]` 与当前 `["감사"]` 得 `["물","안녕","감사"]`；覆盖导入得到备份中的 `["물","안녕"]`。
- **快捷键**
  - 非搜索页按 `Ctrl/Cmd+K` 打开搜索；已在搜索页再按一次会聚焦输入框并全选当前关键词；弹窗打开时仍由焦点陷阱拦截，不穿透。
  - 搜索框聚焦且有内容时按 `Esc`：清空输入并回到搜索空状态（最近搜索 + 常用入口），不再连带后退页面；输入为空时保持原有返回逻辑。
- **页面标题**
  - 路由切换播报同步设置 `document.title = 标题 + ' · 한글 30'`，多标签与读屏可辨识当前页。

## 3. 方法课发音页折叠（手机端默认只展开第一节）

- `methodTabSoundHtml()` 的四个章节从 `<section class="method-sec">` 改为原生 `<details class="method-sec method-fold">` / `<summary>`，键为 `sound-teams` / `sound-gates` / `sound-triplets` / `sound-spiral`，保留 `id="method-gates"` 与全部正文。
- 默认开合：视口 ≤640px 仅第一节（发音部位 · 三支施工队）展开；>640px 全部展开，桌面视觉与原排版一致。
- 用户手动开合记录在内存 `methodFoldOpen`（捕获 `toggle` 事件）；三关自测开始后 `methodUI.run` 存在时强制保持「三关自测」展开，重绘不会把正在做的题收起。
- 手机样式：每个折叠章节为纸面卡片（1px 细线、14px 圆角、纸底、轻阴影），summary 触控高度 ≥44px，右侧圆形 ＋/－ 指示，`:focus-visible` 焦点环；收起只影响参考内容的视觉展开，不删内容。
- 整页高度（空进度示例，390×844 / 844 基准）：

| 视口 | 0.33.0 发音页 | 0.34.0 默认折叠 | 展开三关自测后 | 横向溢出 |
| --- | --- | --- | --- | --- |
| 360×800 | 6443px | **2413px** | 2960px | 0 |
| 390×844 | 6362px | **2321px** | 2849px | 0 |
| 430×932 | 6217px | **2252px** | 2762px | 0 |
| 1440×900 | — | 4303px（四节全展开） | — | 0（-15 为滚动条占位） |

- 390 视口其它页：方法课 sentence 3125px / speak 2489px / rhythm 2074px / 进度页 5351px，均无横向溢出；发音页已不是最长页，当前最长是进度页（状态数据多，0.33 已压到 6.5 屏门禁内）。未折叠其它三个方法课 tab，也没删减任何内容。

## 4. Android 原生返回桥修复

- 问题：`AndroidManifest.xml` 已开启 `android:enableOnBackInvokedCallback="true"`，但 `MainActivity` 只覆写 `onBackPressed()`，Android 13+ 预测性返回下不保证被调用；同时 JS 曾返回字符串 `"false"`，`evaluateJavascript` 回调为带引号的 `"\"false\""`，Java 的 `"false".equals(value)` 永远匹配不到，根页无法按预期退出。
- 修复（`MainActivity.java`）：
  - API 33+ 在 `onCreate` 通过 `getOnBackInvokedDispatcher().registerOnBackInvokedCallback(PRIORITY_DEFAULT, this::handleBack)` 注册统一返回回调。
  - 抽出 `handleBack()`：输入法可见先隐藏输入法 → 否则调用 `window.h30HandleBack` → 回调布尔值 `"false"` 时 `finish()`。
  - JS 改为 `!!window.h30HandleBack()` 返回布尔值（异常时返回 `true`，交给 Web 保留页面）；`onBackPressed()` 统一委托 `handleBack()` 兼容旧系统。
- 验证：Gradle `clean assembleWithVoskDebug assembleNoVoskDebug` 编译通过；两版 APK `apksigner verify` 通过；包内 `assets/public/index.html` 与源 SHA256 一致。**未做运行时真机验证**。

## 5. 可访问性静态审计

- 对 46 个路由按正确 seed 遍历，静态检查可见控件可访问名称、图片 `alt`、重复 `id`、每页 `h1` 数：
  - 0 个按钮/链接/输入控件缺少可访问名称（`library/new` 三个 textarea 的启发式误报实为 `<label class="field"><span>收获 1</span><textarea id="libL1">` 隐式 label，已有名称）；
  - 0 个图片缺少 `alt`；
  - 0 个重复 `id`；
  - 46/46 路由各有且仅有 1 个 `h1`。
- 既有 `skip-link`、`#routeLive` `aria-live` 路由播报、底栏 `aria-label="主导航"` 与 `aria-current="page"` 保持；本轮新增 `document.title` 同步。
- **未做 TalkBack 真机实测**（物理阻塞）。

## 6. 验证结果

| 检查 | 结果 |
| --- | --- |
| `node --check app/web/app.js` | 通过 |
| `npm run check` | 通过（内容资产统计一致） |
| `npm run test:srs` | 通过（387 卡 / 30 天 / 1644 次评分） |
| `npm run build:web` | 通过：`index.html` **2,546,771 bytes** / `e0796cb195ef0f8e3249cee31aa9cd3fc0142197f9f567c1c1905d96e4be7b76` |
| `npm run verify:interaction` | **153/153 通过**（桌面 1280 + 手机 390；新增最近搜索入 schema、Ctrl+K 聚焦全选、Esc 清空、方法课折叠与三关保持展开等断言） |
| 三档折叠走查 | 360 / 390 / 430 发音页默认折叠 0 横向溢出、summary 44px；1440 四节全展开；0 pageerror |
| 版本六处 | `package.json`、`package-lock.json` ×2、`android/app/build.gradle`（`versionCode 64` / `0.34.0`）、`installer/hangul30.iss`、`app/web/app.js` 导出 `app: '0.34.0'` |
| 四包重打 | `scripts/release.ps1 -Version 0.34.0`：两版 APK 签名与内置内核一致，Windows 安装包与便携 ZIP 成功 |

四包与 SHA256（`dist/SHA256SUMS-0.34.0.txt`）：

| 文件 | 字节 | SHA256 |
| --- | --- | --- |
| `Hangul30-0.34.0-android-lite.apk` | 30,394,165 | `0bb2f767757a71547ca9a47408bff9994e3e8023625e5fb28e8823f39bda12e0` |
| `Hangul30-0.34.0-android-with-vosk.apk` | 155,973,861 | `5a8c31cb2546755d89a0834d68d706e1e163f7652e024b2f6d5fb15f56167084` |
| `Hangul30-0.34.0-windows-portable.zip` | 17,457,607 | `fb205c7de2a81defd5defffe13db53f9fa3c49a1a07b77b2214c6de8ae80fca9` |
| `Hangul30-0.34.0-windows-setup.exe` | 17,711,671 | `b00b6450843f51453d3ab2baa31979d7afefb872a847fdc2ebe9588c577aaab9` |

## 7. 证据文件位置

- `ui-shots/after-0.34/m360`、`m390`、`m430`：`method-first.png`、`method-full.png`、`method-gates-open.png`；`d1440/method-full.png`；`report.json`（均被 `.gitignore` 忽略，不入库）。

## 8. 仍未做与边界

1. **Android 真机人工走查与 TalkBack 实测**：`adb devices` 无设备，Android SDK 无 emulator/AVD，无法执行；原生返回桥修复已通过编译与打包校验，但预测性返回运行时行为需真机复核。
2. **未新增图片、音频或动画**：现有视觉资产（自绘 SVG、印章、离线 1439 条音频约 20.0 MB）已覆盖需求，没有为「补齐未做项」堆叠无用重资产。
3. 最近搜索仍只支持整组清空；未做单条删除。

## 9. 接下来可以做

1. 连上 Android 真机后安装 `dist/Hangul30-0.34.0-android-lite.apk` 与 with-vosk 包，实测系统返回键/手势返回（含输入法、弹窗、子页与根页退出）与 TalkBack 朗读。
2. 最近搜索增加单条删除/长按管理。
3. 按需把方法课其它 tab 的长参考块也纳入折叠（当前手机 390 下最长是进度页 5351px）。