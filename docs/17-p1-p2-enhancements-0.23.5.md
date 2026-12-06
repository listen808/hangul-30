# 0.23.5 P1/P2 十项增强记录（2026-12-07）

## 范围

接在 0.23.4 P0 六项之后，本版完成清单里剩余 P1 7–12 与 P2 13–16 共十项。仍是不接账号、不接远端 AI、不引入排行榜/XP 的本机练习册；新增内容只读本地 `content.bundle.json` 与 `state`。

## P1-7 字母描红与侧面口型线条

- 40 音详情新增「侧面口型」卡：按松音/紧音/送气/鼻音/流音/元音画简化侧面线条，标注「线条示意 · 不是解剖图」，气流点只在 `prefers-reduced-motion: no-preference` 下循环。
- 新增「描红」卡：浅色字形 ghost 作底，`#traceCanvas` 支持手指/鼠标按 DPR 绘制，可清空、可隐藏外框。
- **边界**：仓库没有逐字笔顺路径数据，因此没有编造笔顺动画；页脚写明「逐笔路径待逐字复核后加入」。当前只验证描红外框与口型示意。

## P1-9 四类专项题型

- 新路由 `#/drill/<mode>`：听写 `dictation` 6 题、句子填空 `cloze` 6 题、语序排序 `order` 6 题、听音选字 `listen-letter` 8 题。
- 练习中心新增四个专项入口；听写支持输入与「直接听答案」，填空/听音四选一，语序用词块选择/退回/提交。
- 每题反馈给出正确答案、实际读法、中文；错题写入 `state.mistakes`（`drill-*`）并提供「再练 2 题」。结果只记 `state.drills.runs/last`，不写 SRS。
- 修复听音选项曾渲染成 `[object Object]` 的 bug。

## P1-10 语音对比 2.0（轻量版）

- 跟读页新增原声/我的时长条与「节奏接近度」；原声用 `<audio>` metadata 测量并缓存，录音用 `recDuration`。
- 给出「节奏接近 / 慢 X 秒 / 快 X 秒」建议。
- **边界**：只比时长与节奏，不做波形、基频或发音准确度分析。

## P1-11 复习负载控制

- 新增 `settings.reviewCap`：40 / 60 / 90 / 120，默认 60；进度页可改。
- `startSession`、卡片页、练习短组统一走 `dueForSession()`；超上限时提示「其余顺延」，卡片页显示「共 X，顺延 Y」，练习中心显示「到期 X · 上限 Y」。
- 只限制单轮/当日取卡量，不改 FSRS 到期时间；顺延卡仍在后续到期列表。

## P1-12 全局播放条

- 固定底栏 `#playerBar`，位于 tabbar 上方，显示当前标签、倍速 `0.75/1.0/1.25/1.5`、循环、停止；倍速与循环持久化到 `settings.playerRate/playerLoop`。
- 播放结束或失败自动隐藏；真机长音频下可见，headless 短音频常立即结束，不能作为显隐依据。

## P2-13 3 分钟上手

- 新路由 `#/start`：① 选每日目标 10/15/20/30；② 三件事（认 5 字母 / 听 3 句 / 录一句）；③ 汇总并开始第 1 天。
- 首次启动且无学习记录自动进入；完成后写 `state.onboardedAt`。老用户迁移为 `legacy`，不强制重走。

## P2-14 本机检索

- 新路由 `#/search`，`Ctrl/⌘K` 打开；覆盖 40 音、230 场景句、48 句型及例句、260 主动词、学习台账。
- 结果可跳字母/场景/句型/台账；词汇为静态展示并可直接发音。
- 输入事件直接绑定 `#searchInput`，只刷新结果区，不整页 render，避免丢焦点。
- 修复 `searchIndex()` 中 `var out = []` 后缺少分号、下一行 `(...)` 被解析成函数调用的 bug；「안녕」现返回 4 条。

## P2-15 键盘与焦点

- 全局 `:focus-visible` 2px 朱红 outline；`.sr-only` 供读屏文本。
- 快捷键：`Ctrl/⌘K` 搜索、`Esc` 返回、专项/测验/句型/音变数字键选项、听写/排序 `Enter` 提交；卡片保留 `Space` 翻面与 `1–4` 评分。
- **边界**：未做完整 WCAG/axe 审计，只覆盖主要键盘路径与可见焦点。

## P2-16 自动备份提醒

- `state.lastBackupAt/lastBackupPrompt`；从未备份且已学 ≥5 张，或上次备份 ≥7 天时提醒。
- 今日页显示「还没有导出过备份 / 上次备份 X 天前」，点击直接导出 `.h30`；进度页备份区显示状态与「建议现在导出」。
- `exportState` / `exportBundle` 成功后写 `markBackup()` 并刷新。

## 验证

- `node --check app/web/app.js` 通过；`npm run build:web`：387 卡 / 230 句 / 1015 条音频 / 缺失 0；`app/web/index.html` 1,708,674 bytes / SHA256 `33275F16B69FFA02905F3C54369B4222D5A3B570060A9E3B74B074E9FD5FE568`。
- Edge CDP 390×844：25 条主路由（含四个 drill、start、search）扫描 `errs:[] / rej:[] / missing:[] / overflow:[]`；搜索「안녕」4 条；`Ctrl+K` 进搜索、`Esc` 回今日；复习上限选项 40/60/90/120，默认 60；跟读页语音对比存在、原声条 100%。
- Edge CDP 320×720：start、search、四个 drill、字母详情、进度页 `body.scrollWidth = clientWidth = 320`，无横向溢出。
- 真机 OnePlus `PLQ110` / Android 17：完整版 `versionCode 41 / 0.23.5` 覆盖安装 `Success`，数据保留；字母详情描红/口型存在、听写 1/6 输入与答错反馈、播放条可见并可切倍速、3 分钟上手、搜索「안녕」4 条均截图通过；轻量版同样覆盖安装 `Success`。
- 四包：
  - 完整 APK 144,914,510 bytes / `cc48699398aad09d00da5f6ad8ab30be6ef186e0e23ceabba438af6902148099`
  - 轻量 APK 19,331,810 / `087164bdd325294c82f7ce9800ad4590f64edb1ffe98c21500576a3090fa5330`
  - Windows setup 10,702,156 / `92ae11d1686d248d5ca4f345709b160e4f4db2726a6cb10827aac4ea6a8bca3b`
  - 便携 ZIP 9,214,777 / `cf995ce013e23b50b44e8fefaf066504b5a591e717092df54b8d7b551695316c`；1,014 entries，`testzip()` None
  - Android 两包 `zipalign -c -P 16 -v 4` 均 `Verification successful`。
- Windows 静默安装 exit=0；`%LOCALAPPDATA%\Hangul30` 含 1,012 条 MP3，`index.html` 1,708,674 bytes。ZIP 已重建。
- 未验证：逐字笔顺动画（无路径数据）、语音波形/基频、完整 WCAG/axe、系统级通知/后台提醒；播放条在 headless 短音频下会立即隐藏，真机需用长音频复验。

