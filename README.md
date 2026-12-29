# 한글 30 · Hangul 30

![Hangul 30 — 一天一页，30 天开口](brand/exports/readme-hero.png)

[![License: MIT](https://img.shields.io/badge/License-MIT-211f1a?style=flat-square&labelColor=f4efe5)](LICENSE)
![Version](https://img.shields.io/badge/version-0.40.0-b23a2a?style=flat-square)
![Platforms](https://img.shields.io/badge/platform-Windows%20%C2%B7%20Android%20%C2%B7%20Web-334c80?style=flat-square)
![Offline](https://img.shields.io/badge/offline-first-2f6853?style=flat-square)

**全阶段离线韩语学习系统。30 天入门，长期进阶到 TOPIK 6 级。**

> 品牌说明：`한글 30` 保留“30”作为入门主线的起点符号；产品不再局限于 30 天，6 级课程、语法库、分级词库、写作实验室与模拟考可按自己的节奏长期使用。

[English README](README.en.md) · [品牌资产](brand/README.md) · [贡献指南](CONTRIBUTING.md) · [更新记录](CHANGELOG.md)

Hangul 30 是一个本地优先、完全离线的韩语学习工具，跑在 Windows 电脑、Android 手机和任意现代浏览器里。它不卖连续打卡，不做角色养成，也不要求注册账号——先用 30 天主线完成「40 音 → 拼读 → 句型 → 开口」的入门加速，再按 6 级课程（L1–L6，对标 TOPIK 1–6 与主流教材结构）长期进阶。学习进度只保存在你自己的设备上。

## 为什么做它

零基础自学韩语常见的失败不是不努力，而是三件事没定好：

1. 先用罗马音/汉字标音抄近路，没有把 40 音和收音练到条件反射；
2. 每天不知道学什么，计划靠心情，第三周崩盘；
3. 只输入不输出，看懂一点却开不了口。

Hangul 30 把这三件事固化成一份可执行内容和一套同源双端界面：打开就知道今天该复习什么、学什么、开口说什么。**承诺边界：30 天能读、能开口，不承诺流利。**

## 内容与能力

| 模块 | 内容 |
| --- | --- |
| 发音地基 | 40 音（19 辅音 + 21 元音）、7 条音变规则、7 个收音代表音、最小对立与听辨 |
| 全阶段课程（0.40） | 6 级 · 24 单元 · 每单元词汇/语法/对话/精读/文化/写作/测验；分级测试与结业记录；教材对标 9 套 |
| 语法与词库（0.40） | 语法库 120 条（48 核心句型 + 72 课程语法）、不规则变活 7 类；分级词库 451 词（主线 260 + 课程 240 去重） |
| 写作与模考（0.40） | 写作实验室 11 任务（句子扩写→邮件通知→TOPIK 53 图表/54 议论文，字数统计）；TOPIK 模拟考 3 套 36 题，自动判分/薄弱分析/等级预测 |
| 文化与汉字（0.40） | 12 篇韩国社会文化专题 + 24 个高频汉字词根与例词 |
| 每日学习 | 30 天入门主线（可保留为 L1 加速路径）、387 张 SRS 卡片、10 分钟复习 + 20 分钟新内容 + 10 分钟开口 |
| 句型与词汇 | 48 个核心句型（含正式/礼貌/半语三档）、260 个主动词 + 200 个被动词、12 主题词包与活用表达 |
| 场景输出 | 20 个场景 230 句、15 组分支对话、跟读录音自评、写作/听写/翻译练习室、韩语屏幕键盘与打字闯关 |
| 阅读与方法 | 20 篇阅读（8 篇基础 + 12 篇分级）、每日电台、拆读页（句 → 词 → 音节 → 字母）、方法课（10 个模块）、韩语词典 |
| 品牌与体验 | 暖纸练习册视觉、纸 70 / 墨 25 / 朱 5、30 天手账、错题重练、生词本、学习地图、`.h30` 本地备份 |

界面截图（桌面与手机）：

| 今日 | 字母表 | 进度 |
| --- | --- | --- |
| ![今日页](docs/screenshots/today-desktop.png) | ![字母表](docs/screenshots/letters-desktop.png) | ![进度页](docs/screenshots/stats-desktop.png) |

| 手机 · 今日 | 手机 · 阅读 | 手机 · 场景句 |
| --- | --- | --- |
| ![手机今日页](docs/screenshots/today-mobile.png) | ![手机阅读](docs/screenshots/reading-mobile.png) | ![手机场景句](docs/screenshots/phrases-mobile.png) |

## 快速开始

环境要求：**Node.js ≥ 22**。音频文件（`*.mp3` / `*.wav`）不随仓库分发，新 clone 无音频仍可完成构建与浏览；仅涉及发音播放时需要本地生成或自录音频。

```powershell
git clone https://github.com/listen808/hangul-30.git
cd hangul-30
npm ci
npm run check
npm run build:web
```

然后用浏览器打开 `app/web/index.html`（单文件、可离线双击打开）。

```powershell
npm run test:srs              # SRS 调度模拟测试
npm run verify:interaction    # Playwright 交互回归（需本机 Playwright）
```

> **想打包 Windows / Android？** 见 [`docs/05-platforms.md`](docs/05-platforms.md) 与 [`CONTRIBUTING.md`](CONTRIBUTING.md)。本地正式打包命令为 `pwsh -File scripts\release.ps1 -Version 0.40.0`，它会用 `--strict-audio` 校验音频完整。**当前公开仓库不附带含第三方音频的二进制安装包**，原因见下文「许可边界」。

## 仓库结构

```text
hangul-30/
├── app/web/              # 前端源码、字体、图标模板与单文件构建产物 index.html
├── android/              # Capacitor Android 工程（lite / with-vosk 两个 flavor）
├── installer/            # Inno Setup Windows 安装脚本
├── brand/                # 完整品牌 SVG 源文件 + exports/ PNG/ICO 导出 + 设计变量
├── content/              # 原创学习内容 YAML（40 音、句型、词汇、场景、阅读…）
├── docs/                 # 产品/课程/架构/品牌文档 + 品牌手册 brand-board.html
├── scripts/              # 构建、内容校验、音频生成、图标/品牌导出、发布脚本
├── tools/                # 字母录音台、CC0 辅音素材等辅助工具
├── THIRD_PARTY_NOTICES.md / TRADEMARK.md / LICENSE
└── CONTRIBUTING.md / CODE_OF_CONDUCT.md / SECURITY.md / CHANGELOG.md
```

更多文档入口：

- 产品与课程：[`docs/02-curriculum.md`](docs/02-curriculum.md)、[`docs/03-product-spec.md`](docs/03-product-spec.md)
- 平台与构建：[`docs/05-platforms.md`](docs/05-platforms.md)
- 品牌规范：[`docs/brand-guidelines.md`](docs/brand-guidelines.md)（v2.1）、[`docs/brand-board.html`](docs/brand-board.html)、[`brand/README.md`](brand/README.md)
- 开源发布盘点与待办：[`docs/49-open-source-release-and-brand-kit.md`](docs/49-open-source-release-and-brand-kit.md)
- 版本记录：[`CHANGELOG.md`](CHANGELOG.md)

## 品牌

- **名称**：한글 30 / Hangul 30
- **定位**：30 天离线韩文练习册 / A 30-day offline Korean workbook
- **主张**：一天一页，30 天开口。/ 하루 한 장, 30일의 한글. / One page a day. Speak in 30.
- **识别系统**：韩文衬线字标 + 朱红 30 日印 + 朱批短线 + ㅎ 标记 + 30 格稿纸；纸 70 / 墨 25 / 朱 5

品牌 SVG、PNG/ICO、GitHub 头像与社交预览图等完整资产见 [`brand/`](brand/README.md)。

## 许可边界（请先读）

- 本项目**原创代码、原创学习内容、文档与品牌资产**采用 [MIT License](LICENSE)。
- 第三方组件与素材（sql.js、ts-fsrs、Vosk Apache-2.0、Noto Serif KR OFL 1.1、Lingua Libre CC0 等）遵循各自许可，详见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) 与 [`app/web/fonts/OFL.txt`](app/web/fonts/OFL.txt)。
- **不在开源许可内、也不随仓库分发**：
  - 早期个人构建从 torikorean.com 获取的 40 音真人音频（仅个人学习使用，不可再分发；导入脚本已移除）；
  - Microsoft Edge TTS 生成的占位 MP3（仅本地开发占位，不作为发布资产）。
- 因此，**在 40 音与展示句音频替换为自录/CC0/已授权音源之前，公开仓库只发布源码与文档，不发布 `dist/` 安装包**。替换路径见 `audio/README.md` 与 `tools/record-letters.html`，检查清单见 `THIRD_PARTY_NOTICES.md` 第 4 节。
- 项目名称与标识的使用约定见 [`TRADEMARK.md`](TRADEMARK.md)。

## 参与贡献

欢迎 Issue 与 PR！请先阅读 [`CONTRIBUTING.md`](CONTRIBUTING.md) 与 [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md)；安全问题请按 [`SECURITY.md`](SECURITY.md) 私下报告。特别欢迎：

- 自录/开放许可的韩语发音素材与审定
- 内容勘误、示例优化与新的原创练习设计
- Android / Windows 打包与无障碍改进
- 文档翻译（中 / 英 / 韩）

> 本项目是独立开源项目，不隶属于 torikorean.com 或任何第三方产品；早期曾研究其产品流程与设计思路，但仓库不包含其文案、题库、角色、插画或音频素材。
