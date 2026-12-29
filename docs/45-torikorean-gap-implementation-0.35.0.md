# 0.35.0 对照兔莉韩语（torikorean.com）缺口补齐实施说明

> 个人非商用学习工具；只借鉴公开产品的模块划分、练习流程与交互思路，不搬运其文案、图像、音频、题库或课程内容。全部新增内容均本项目原创编写，音频由本机 Edge TTS 生成并随离线包内置。

## 一、依据与范围

按 `docs/44-torikorean-gap-review-0.34.0.md` 第五节路线，把 P0 / P1 / P2 全部缺口按顺序落到 0.35.0：

- P0：40 音新手村（12 课 + 听辨专项）、语法章节化与语法练习室、综合输出练习室、主题词包 / 活用表达 / 拼写 / 词典、分级阅读扩容与「我的文章」导入。
- P1：每日电台本地日更与往期回看、短剧台词卡、打字闯关、二周目 30 天挑战、31–90 天轻剧情线、今日 6 步、拆读自由输入与小测、对话预习卡与每日 3 分钟复习来电、进度页补齐仪表盘。
- P2：新手使用指南卡、拼写/复习最佳成绩、错题本按 id 去重与上限 60、收藏句型、拍照词卡本地预览、搜索历史、电台/短剧收藏等。

## 二、内容与数据（原创，随包内置）

- `content/tori.yaml`（新增）：
  - `village.lessons` 12 课：每课 `letters/drill/tip` + 3 道听辨题；`village.confusion` 4 组易混对（ㅓ/ㅗ、ㅡ/ㅜ、ㅐ/ㅔ、ㅚ/ㅙ/ㅞ，各 4 词）；`village.doubleFinal` 6 条双收音（닭/값/앉다/많다/읽다/젊다）。
  - `grammarPlus`：6 章（每章 8 个现有句型 `g-01..g-48`、3 条易错点 `pitfalls`）；`tips` 21 条；`lab` 36 题（填空 / 选择 / 排序）。
  - `vocabPacks` 12 个主题词包（按中文关键词从本机 260 主动词自动归组，每包最多 18 词）。
  - `expressions` 3 类活用表达各 12 条：惯用语 `idioms`、网络流行语 `slang`、外来词 `loanwords`。
  - `readingPlus.articles` 12 篇：6 个难度档（入门 / 初级 / 进阶 / 中高级 / 高级 / 精通）各 2 篇，每篇 4–6 句 + 2 道理解题。
  - `studio`：翻译 10 题、仿写 6 题、话题写作 5 题、看中文说 8 题、听后复述 6 题。
  - `skits.scenes` 4 段短剧，每段 6 句（角色 / 韩文 / 中文 / 用法提示）。
- `content/dialogue.yaml`：追加 6 个生活场景（食堂 / 便利店 / 药房 / 租房 / KTV / 电影院），共 15 场景 × 5 轮；新增 `difficulty/role/preview`（生词、句型、文化提示）。
- `scripts/build.mjs`：校验 tori 内容完整性并写入 bundle；统计与构建报告新增 tori 行；新增音频映射并纳入 `strictAudio` 门禁。
- `scripts/make-audio.py`：新增 tori 音频任务；本轮补全 1973 / 1973 条，展示句缺失 0。离线音频文件 1707 个 / 25.1 MB（tori 新增 149 条）。

## 三、前端实现

新增路由与视图（`app/web/app.js`）：

| 路由 | 内容 |
| --- | --- |
| `#/village` | 40 音新手村：12 课新手课 + 4 组易混对 + 6 类听辨专项（元音 / 音节 / 收音 / 双收音 / 音变 / 混合），结果写 `state.village` |
| `#/grammarlab` | 语法练习室：6 章切换、本章 8 句型卡可展开、☆收藏、易错点、随机 10 题 / 本章考点 / 错题重练；错题进 `state.grammarLab.wrong`（去重上限 60） |
| `#/studio` | 输出练习室：仪表盘 + 翻译（关键词匹配判分）/ 仿写 / 话题写作 / 看中文说（录音）/ 听后复述（录音）/ 打字 / 短剧入口；记录写 `state.studio` |
| `#/wordpacks`、`#/wordpacks/<id>` | 12 主题词包：学习 / 闪卡 / 拼写 / 复习四模式；另有 36 条活用表达 3 类切换、生词本拼写测试、拍照词卡（本地 FileReader 预览 + 自定义词卡）；进度写 `state.wordpacks` |
| `#/dictionary` | 韩语词典：合并主动词 / 只读词 / 活用表达 / 自定义词卡；搜索、首字母筛选、来源筛选、最近搜索、收藏、展开详情；写 `state.dict` |
| `#/reading` | 阅读拓展三 tab：分级阅读（原有 8 篇 + 12 篇按 6 档）、我的文章（粘贴文本自动切句 / 导入 .txt）、收藏句子；文章详情支持逐句听、点词查义、☆收藏句、拆读、2 题小测、标记已读 |
| `#/radio/daily` | 每日电台：按日期从 15 场景抽 1 段，三档长度（精简 / 标准 / 完整），盲听 / 显示原文 / 显示中文 / 整段连播 / 记一次 / 收藏 / 加入今日计划；往期 7 天可回看；写 `state.radioDaily` |
| `#/skits`、`#/skits/<id>` | 4 段短剧台词卡：整段连播、用法提示显隐、跟读录音、标记已练；写 `state.studio.skits` |
| `#/typeclub` | 打字闯关 5 关（字母 / 音节 / 单词 / 短句 / 段落）+ 60 秒街机；记录写 `state.studio.typeRuns` 与 `arcadeBest` |
| `#/challenge` | 二周目 30 贴纸墙 + 毕业卡 + 三种挑战模式（完美 / 120 秒限时 / 无提示）；记录写 `state.ngplus.runs` |
| `#/dialogue/call` | 每日 3 分钟复习来电：按日期从 48 句型抽 3 题播放与回看 |

增强既有页面：

- 今日页：插入「今日 6 步」区块（剧情一句话输入 + 单词 / 对话 / 语法 / 表达 / 复习勾选，带电台标记）。更多分组新增「0.35.0 · 兔莉对照补齐」11 项入口。
- 31–90 天延展：插入 60 天折叠清单（8 周主题 + 7 类轮换任务），勾选写 `state.day90.done`。
- 拆读页：新增自由拆句卡片（韩语/中文短句输入，中文转韩语仅匹配本机短语/句型库）+ 历史记录 + 自动生成 2–3 题小测。
- 对话列表与开始页：新增难度显示、预习卡与「每日 3 分钟复习来电」入口。
- 进度页：底部新增默认折叠的「0.35.0 补齐进度」区（连续天数 / 听写正确率 / 最佳打字速度 / 写作字数 / 电台连续 + 5 条模块完成度）；折叠后不增加手机页高，`verify:interaction` 153/153 通过。

状态与返回：`defaultState` / `normalizePartStudio` 新增 `village / grammarLab / studio / wordpacks / dict / readingPlus / myArticles / radioDaily / day90 / planSteps / ngplus`；`KNOWN_ROUTE_NAMES`、`canonicalParentRoute`、`BACK_LABEL_TARGET` 补齐；录音保留白名单加入 studio / skits。

样式：`app/web/styles.css` 追加 `.tor-*` 组件样式（指南卡、双列卡、选项、词表、词典、阅读句子、电台行、6 步格、贴纸墙、进度条等），沿用暖纸练习簿变量与移动端单列规则。

## 四、修复项

- `normalizePartStudio`：`myArticles.items` 改为校验并映射 `lines`（兼容旧 `sentences`）；`typeRuns` 与 `ngplus.runs` 保留上限放宽到 20（与写入一致）。
- 进度页新增内容默认折叠，避免手机页高超出既有验收阈值。
- 音频补全过程中的网络偶发失败已重试清零（1973 / 1973）。

## 五、验收

| 项 | 结果 |
| --- | --- |
| `node --check app\web\app.js` | 通过 |
| `npm run check` | 通过（展示句缺失 0） |
| `npm run build:web` | 通过（内联 387 卡 / 230 句，`app\web\index.html` 2,838,823 bytes / `9a53c2ca…`） |
| `npm run test:srs` | 通过（387 卡 / 30 天 / 1644 次评分） |
| `npm run verify:interaction` | **153 / 153 通过**（桌面 + 手机，0 pageerror） |
| 新增模块 Playwright 冒烟 | 18 路由 0 pageerror；新手村答题、听辨专项、语法随机题、翻译判分、词典搜索、分级阅读题/词、打字按键、二周目开始、词包学/闪卡/拼写/复习四模式、电台记一次、短剧已练、复习来电、自由拆句、今日剧情保存均通过 |

## 六、版本与产物

- 版本：`0.35.0` / Android `versionCode 65`；版本号同步至 `package.json`、`package-lock.json`、`android/app/build.gradle`、`installer/hangul30.iss`、`app/web/app.js` `.h30`。
- 四包（`dist/`，SHA256 见 `dist/SHA256SUMS-0.35.0.txt`）：

| 产物 | 字节 | SHA256 |
| --- | --- | --- |
| `Hangul30-0.35.0-android-lite.apk` | 36,776,417 | `f8c3c64d966747a11135a77e1b9aaa14d994f324d16ee4a84b50a245f055d8b9` |
| `Hangul30-0.35.0-android-with-vosk.apk` | 162,356,109 | `a6cecc40f41dddedafa0cb1cc3db3bdf8fbcb6ba8639b8b142f015028af1a1ae` |
| `Hangul30-0.35.0-windows-portable.zip` | 22,023,874 | `5545af05a9ffa44b009d8552e6e57f18a46d232938162b0a52117e743381d18c` |
| `Hangul30-0.35.0-windows-setup.exe` | 21,628,810 | `d1744214d0badcd8e57044dcfeb80bf70a72032d89d366a91d1357dfbe950b61` |

## 七、边界与未做

- 仍为个人非商用离线单机；不引入账号、社区、云端 AI、专有题库或短剧剧集。
- 中文→韩语自由转写仅覆盖本机短语 / 句型库，不是完整翻译引擎；未命中会明确提示。
- 拍照词卡仅在本机预览与保存自定义词卡，不做 OCR。
- 本机无 Android 真机，未做真机实测；Android 两版 APK 已完成签名与内置内核 SHA 一致性校验。