# Changelog

本项目从 `0.38.0` 起采用开源发布节奏，版本格式为语义化版本。更早的个人开发记录见 `docs/` 下各版本说明与 `docs/05-platforms.md`。

## [0.40.0] — 2026-12-30

### 全阶段升级：不再局限于 30 天

- 产品定位升级为 **全阶段离线韩语学习系统**；保留 `한글 30` 品牌字标与 30 天入门主线，但 30 天不再是总期限，首页与课程按 6 级长期推进。
- 新增 `content/curriculum.yaml`：L1–L6 六级课程、24 个单元（每单元 10 词/3 语法/对话/精读/文化/写作/3 题测验）、9 套教材对标、7 类不规则变活全表；新增课程语法 72 条、课程词汇 240 个（去重后合计词库 451 词）。
- 新增 `content/writinglab.yaml`：11 个原创写作任务，覆盖句子扩写、日记、邮件/通知、TOPIK II 51/52 填空、53 图表描述、54 议论文，带字数目标、提纲与范文。
- 新增 `content/exam.yaml`：3 套原创 TOPIK 风格模拟卷（TOPIK I A/B、TOPIK II A，共 36 题），自动判分、分项分析、薄弱单元定位与等级预测。
- 新增 `content/extras.yaml`：12 篇韩国文化专题 + 24 个高频汉字词根与例词。
- 新增路由：`course` / `course/:unit`、`placement`、`grammarcat`、`vocabcat`、`writinglab` / `:task`、`exam` / `:set`、`culture` / `:hanja`、`textbooks`；今日页新增“全阶段课程”入口卡并移除天数总上限；品牌副标改为 `FULL COURSE · 全阶段`。
- 构建门禁新增 0.40.0 内容校验（等级/单元/语法/词汇/测验/写作任务/模拟卷/文化汉字）；`content/README.md` 同步更新写入规则（不再要求“30 天里哪一天用”，改为“对应等级/单元或使用场景”）。
- 版本升至 `0.40.0`（Android versionCode 71）。详见 `docs/51-full-course-0.40.0.md`。

## [0.38.1] — 2026-12-29

### 修复

- 修复打包产物中数字页、方法课交互组合、词卡背面例句与新手村第 11 课 `치킨` 缺少离线音频的问题：新增 `audio/vocab-ex/`（260 条）、`audio/numbers/`（77 条）、`audio/method/`（155 条）与 `audio/tori/village-quiz-v11-2.mp3`，共 493 条 Edge TTS 合成音，`audioMap` 全部命中且文件存在。
- `scripts/build.mjs` 的 `--strict-audio` 门禁扩展到词卡例句、数字与时间、方法课动态组合（3×4 造句 / 8×5 词尾 / 助词例句与测验 / 易混音 / 螺旋 / 4 个句型包 / 礼貌层级）与新手村听辨文本；`scripts/make-audio.py` 可重复补齐这些音频。
- `app/web/app.js` 为数字格/例句、方法课按钮与词卡例句增加 `C.audioMap` 存在性守卫，无离线音频时不再渲染会提示「暂无离线音频」的死按钮；保留系统韩语 TTS 兜底。
- 回归：无头浏览器 160 路由音频巡检 0 缺失；严格音频构建展示句缺失 0（`audioMap` 1807 条，全部文件存在）；`verify:interaction` 153/153。详见 `docs/50-audio-coverage-0.38.1.md`。

## [0.38.0] — 2026-12-29

### 开源发布准备

- 新增根目录 `LICENSE`（MIT，2026 listen808）与 `TRADEMARK.md`（项目名称/标识使用政策）。
- 重写 `THIRD_PARTY_NOTICES.md`：补全 sql.js、ts-fsrs、Vosk（含 Apache-2.0 全文于 `licenses/Apache-2.0.txt`）、Noto Serif KR OFL、Lingua Libre CC0，并明确 torikorean 音频与 Edge TTS 音频**不随开源仓库分发**、不覆盖 MIT。
- 从版本库移除无许可的 torikorean 音频导入脚本、本地生成的 `audio/manifest.json` 与 `audio/letters-human/manifest.json`、以及仅研究用的 `content/raw/ko_50k.txt`（均加入 `.gitignore`）；`content/hangul.yaml` 的音频说明改为中立口径。
- 新增 `CONTRIBUTING.md`、`CODE_OF_CONDUCT.md`、`SECURITY.md`、`CHANGELOG.md` 与 `.github/`（Issue 模板、PR 模板、CI 工作流）。
- 重写 `README.md` 为开源项目首页，新增 `README.en.md`；更新 `package.json` 元数据、新增 `test` / `brand:build` 脚本。
- `scripts/build.mjs` 默认允许新 clone 缺本地音频时构建；正式打包由 `scripts/release.ps1` 传 `--strict-audio` 强制校验音频完整。
- 清理过期的个人工作树表述与「个人非商用」公开口径；历史研究文档作为归档保留并标注来源边界。

### 完整品牌资产

- 新增横版深底反白（`logo-lockup-reverse.svg`）、上下组合（`logo-stacked*.svg`）与反白标记（`mark-hangul30-reverse.svg`）矢量文件；`scripts/make-brand-svg.py` 可重复生成全部 SVG。
- 新增 `scripts/export-brand-assets.py` 与 `brand/exports/`：应用图标 16–1024、圆形图标、`app-icon.ico`、`favicon.ico`、`apple-touch-icon.png`、GitHub 头像 1024、GitHub 社交预览 1280×640、README 头图 1600×600、透明横版标识与标记 PNG。
- 新增 `brand/README.md`、`brand/brand-tokens.json`，品牌指南升级至 v2.1（补充英文品牌名/主张、完整资产表、社交与开源发布应用规范）。
- Windows 安装包与快捷方式补齐品牌图标（`SetupIconFile`、`IconFilename`、`UninstallDisplayIcon`）；网页外壳新增 favicon PNG/ICO 与 apple-touch-icon 引用。

## [0.37.1] — 2026-12-29

### 修复

- 品牌图标内容居中：`scripts/make-icons.py` 的 `draw_mark()` 改为按 128×128 设计画板中心对齐，修复 ㅎ 标记在 Android 传统/圆形/自适应图标与启动图中左偏 3 格的问题；同步更新 `brand/app-icon.svg`、`app/web/favicon.svg` 并重建图标、启动图、Web 内核与四包。详见 `docs/48-icon-centering-0.37.1.md`。

## [0.37.0] — 2026-12-29

### 新增

- 品牌识别系统 v2.0：定位「30 天离线韩文练习册」，主张「一天一页，30 天开口。」/「하루 한 장, 30일의 한글.」，纸 70 / 墨 25 / 朱 5 色彩比例，韩文衬线字标 + 30 日印 + 朱批短线 + ㅎ 标记 + 30 格稿纸；新增 `brand/` 自包含 SVG、`docs/brand-board.html` 品牌手册与 `docs/brand-guidelines.md`。详见 `docs/47-brand-identity-0.37.0.md`。

## [0.36.0] — 2026-12-28

### 变更

- 全页面布局与信息分区优化：统一标签栏/折叠区/阅读行/触控下限，重整今日页、阅读、词典、词包、输出练习室、语法练习室、每日电台、进度页等分区；双视口 51 路由审计 0 溢出 / 0 过小字号 / 0 过小按钮。详见 `docs/46-layout-partition-0.36.0.md`。

## [0.35.0] — 2026-12-27

### 新增

- 对照 torikorean.com 产品能力补齐差异化功能（全部原创内容）：40 音新手村、语法练习室、输出练习室、12 主题词包、活用表达、韩语词典、分级阅读 12 篇、每日电台、短剧台词卡、二周目贴纸挑战、31–90 天延伸、今日 6 步等；离线音频 1707 个 / 25.1 MB。详见 `docs/45-torikorean-gap-implementation-0.35.0.md`。

## [0.34.0] — 2026-12-26

### 变更

- 搜索最近记录迁入进度 schema；`Ctrl/Cmd+K` 搜索快捷键；方法课发音页折叠优化；Android 预测性返回修复；46 路由可访问性审计。详见 `docs/43-closeout-0.34.0.md`。

## [0.30.0 – 0.33.0] — 2026-12-25

### 修复

- 交互逻辑与页面层级治理：历史栈收敛为单历史时间线，修复返回语义、弹层/表单离开守卫、键盘与提示层冲突；新增 Playwright 交互回归 `npm run verify:interaction`。详见 `docs/39-interaction-hierarchy-fixes-0.30.0.md`、`docs/42-search-empty-checkpoint-0.33.0.md`。

## [0.23.14 – 0.29.0] — 2026-12-24

### 新增

- 暖纸练习册视觉改版；拆读、语体三档、今日手账、韩语打字、图鉴收藏、分支对话、微阅读、写作、句子听写、错题重练、生词本、30 天后延展、精听电台、学习地图、方法课（朴老师教学法）等模块陆续落地。详见 `docs/36-ui-polish-0.28.0.md`、`docs/38-method-course-0.29.0.md`。

## [0.23.16] 及更早 — 2026-12-01 至 2026-12-23

### 新增

- 30 天课程内容与双端学习器（40 音、音变、48 句型、260 主动词 + 200 被动词、场景句、Windows 便携版 + 安装包、Android APK）建立。早期 40 音真人音频为个人学习用途从 torikorean.com 获取，不随开源仓库分发；详见 `docs/29-human-audio-sources.md`。