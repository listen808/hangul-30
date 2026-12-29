# 0.31.0 使用交互逻辑、离开守卫统一与代码复杂度安全收口

> 日期：2026-12-29 ｜ 范围：Web 内核（Windows 桌面 / Android WebView 共用 `app/web/app.js` 与 `styles.css`）、交互回归门禁与双端四包
> 边界：个人非商用学习工具。本轮采用**安全收口档**：不改 `localStorage` schema（`hangul30.state.v1`）、不改 SRS 会话快照契约（`hangul30.session.v2` / `hangul30.last-session.v2`）、不改 `.h30` / JSON 导入导出格式（仅导出包内的 `app` 版本字段随版本变为 `0.31.0`）、不改页面 `data-action` / `data-nav` 语义、不改原生桥 `window.h30HandleBack` 布尔语义与 Android `MainActivity`；保持单文件单 IIFE、ES5 `var` + 字符串拼接风格，不引入 ES Modules 或额外运行时依赖。

## 1. 本轮要回答的两个问题

用户在 0.30.0 路由/层级治理完成后继续追问：**「全面检查使用交互逻辑，层级合理性」** 与 **「全面检查使用交互逻辑，复杂度」**。与 0.30.0 聚焦「路由与历史时间线」不同，0.31.0 聚焦两件事：

1. **使用过程中的状态一致性与返回语义**：学到一半离开某个学习会话（SRS 卡片、专项练习、分支对话、新手引导），三条离开路径（页内返回/应用内返回、底部 tab、浏览器 Back / Android 硬件返回）行为是否一致？离开后状态是保存了还是丢了，回来会不会莫名其妙复活？信息层级上有没有把技术细节和统计明细直接堆给普通用户？
2. **单文件代码的圈复杂度与可维护性**：`app/web/app.js` 约 1.1 万行单 IIFE，核心大函数圈复杂度（CC）和体量是否已超出门禁可维护边界？能否在不动任何对外契约的前提下把超大型函数安全拆开？

## 2. 审计方法（先测量再动手）

- **AST 精确测量**：用 `acorn`（`ecmaVersion: 2022`）解析完整 AST，统计函数行数（LOC）与圈复杂度（CC 口径：`if`、`for`、`while`、`do while`、`catch`、三元 `?:`、带 test 的 `switch case`、短路逻辑 `&&` / `||` / `??` 各 +1，嵌套函数不计入外层函数）。
- **真实旅程实测**：Playwright 驱动 Chrome 分别走 SRS 卡片中途离开、drill 答题后离开、对话中途浏览器 Back、新手引导 Esc/硬件返回/完成后 Back、进度页内容盘点，记录 DOM 与 localStorage/sessionStorage 的真实变化（而非只看源码猜测）。
- **改前基线锁定**：以 0.30.0 已提交版本 `HEAD`（commit `b98655a`）作为对照，后续所有渲染与等价测试均直接对比 `git show HEAD:...` 的原始函数与原版 `index.html`。

### 2.1 改前代码复杂度 Top 5（核心回调与函数）

| 函数 / 监听器 | 改前行数 | 改前 CC | 主要成因 |
| --- | --- | --- | --- |
| 主 `click` 事件回调 | 913 | 517 | 单条 `if (action === '...')` 长链串了 188 个动作分支，全部挤在一个函数体 |
| `normalize`（导入/启动脏数据归一化） | 246 | 225 | 40+ 个顶层字段的类型兜底、嵌套三元与 `||` 默认值全写在一个对象字面量里 |
| `render` | 181 | 152 | 31 路路由嵌套三元 + 重绘后焦点/滚动/自动朗读/键盘/定时器 hooks 混在一起 |
| `statsView` | 277 | 138 | 数据计算 + 9 个大段 HTML 拼接（含 19 行测验/存储明细硬塞进设置卡） |
| `keydown` 主监听器 | 140 | 119 | 弹窗拦截、Ctrl+K、Esc、字母左右键、卡片翻面与 1–4 评分快捷键全堆一处 |

此外 `mergeProgress`（跨设备进度合并）达 103 行 / CC 118，`methodView` 达 389 行 / CC 78；离开确认逻辑更是同时散落在 `guardUserLeave`（链接与底部 tab）、`doAppBack`（应用内返回）、`handleNativePop`（浏览器/硬件返回）**三套各自维护、规则互不一致的代码**里。

## 3. 交互逻辑与层级审计发现及修复（全部落地，不只出报告）

### 3.1 建立全应用唯一的离开守卫 `guardSessionLeave(cur, toR)`

**根因**：三条离开通道各写一套判断——底部 tab / `data-nav` 链接走旧 `guardUserLeave`，应用内返回走 `doAppBack` 内联判断，浏览器 Back 走 `handleNativePop` 内联判断。结果同一学习会话从不同按钮离开，后果完全不同。

**两阶段事务式守卫设计**（返回 `Promise<boolean>`）：

- **第一阶段（只问不动）**：串行执行所有需要用户确认的 `ask(msg)` 弹窗（复用 0.30.0 的防并发覆盖机制）。**只要任何一次确认被用户取消，立即 `return false`，此前绝不清除任何 run / session / 草稿**。避免「第一个弹窗确认了已清掉拼写测验，第二个弹窗点取消却回不去」的半破坏状态。
- **第二阶段（统一清理）**：所有确认都通过后，一次性清空所有已确认的测验/练习/对话状态并调用 `resetRecording()` 停止与复位录音，再返回 `true` 放行导航。
- **三条通道统一接入**：
  - `navUser`（所有页内按钮/卡片 `data-nav`、底部 tab 点击）：先 `guardSessionLeave(route(), t)` 通过后再执行跳转。
  - `handleNativePop`（浏览器 Back / Android 系统返回）：先 `await guardSessionLeave(fromR, toR)`；取消时沿用 0.30.0 的 `revertingPop` + `history.go(histPos - destPos)` 精确回退到原历史位置（不新增脏历史条目），通过后沿用原有 `flushDrafts`、`hkbCommit` 与 `histPos` 同步。
  - `doAppBack`（顶栏返回、页内「← 上一步」、Esc、硬件返回桥）：先剥离页内临时浮层（保持原优先级），再调 `guardSessionLeave(r, toR)`。并用守卫调用**前**抓取的 `preFlags`（`cardsSession` / `checkRun` / `spellQuiz` / `grammarQuiz` / `quizRun` / `dialogueRun`）保留 0.30.0 原本的无目标返回落点（如拼写/对话原位重绘、语法测验回 `backNav('grammar')`、quiz 回 `navReturn || quizParent(...)`、卡片 `historyBack('cards')`、自测 `historyBack('today')`、显式目标严格走 `backNavTarget(exTarget)`）。

**统一后的规则矩阵**：

| 活跃状态 / 页面 | 未作答/纯预览 | 已作答或中途进度 | 离开确认后清理动作 | 页内返回的特殊保留 |
| --- | --- | --- | --- | --- |
| 未保存表单（`hasUnsavedForm`） | — | 弹窗确认 | 离开即丢弃未存内容 | 与原 0.30.0 `leavesExact` 目标判定一致 |
| 录音中 / 跟读录音结果（`recUrl`） | — | 弹窗确认 | `resetRecording()` | 原位取消录音剥离浮层优先 |
| 自测 `checkRun` / 拼写 `spellQuiz` / 语法 `grammarQuiz` / 词汇测验 `quizRun` | 未完成弹确认 | 弹确认「进度不保存」 | 确认后对应 run 置 `null` | 保留 0.30.0 各自的原位/父页落点 |
| 音变测试 `phonoQuiz` | 离开音变页且未完成时确认 | 离开音变页且未完成时确认 | 置 `null` | 在音变页内按返回键仍原位剥离 `phonoQuiz` 并 `render(true)`（0.30.0 原交互不变） |
| **专项练习 `drillRun`**（本轮补齐） | **未作答且未看解析：不弹窗，直接离开并清空 `drillRun`** | **`!done && (marks.length || feedback)` 弹「退出这次练习？已答的题不会保存。」** | **确认后或预览离开统一 `drillRun = null`，杜绝下次进入同题型突然复活半途题** | 三条路径同一规则 |
| **分支对话 `dialogueRun`**（本轮补齐浏览器 Back） | 已完成 `done` 不弹窗直接清 | 未完成弹「退出这段对话？进度不会保存。」 | **确认后 `dialogueRun = null` 并 `persistDialogueRun()` 清除 `sessionStorage` 持久化** | 浏览器 Back 与应用内返回现在完全一致 |
| **SRS 卡片会话 `session`**（本轮补齐） | 未评任何卡：`stashSession()` 只清内存与活动快照，不生成空续学快照 | **不弹窗打断**；未评完则 `stashSession()` 写入 `lastSession` 快照并 `toast('已保存这一轮，回来可以接着学')`；若已全部评完则直接 `session = null; clearLastSession()` | **统一清掉内存 `session` 与 `SESSION_KEY`，卡片页恢复为干净开始入口；今日页出现可续学的快照进度** | 不再出现「中途切底部 tab，点回卡片 tab 突然从第 2 张继续」的错愕感 |

> 修复前后实测对比（Playwright 真旅程）：
> - **SRS 卡片中途离开**：改前仅页内「结束」按钮走 `stashSession()`，浏览器 Back 和底部 tab 直接丢弃快照、把半途 `session` 留在内存里；改后 `appback` / 底部 tab / 浏览器 Back 三条路径 100% 落快照并清活动会话。
> - **drill 已答离开**：改前三条路径全部静默离开且保留 `drillRun`（下次进入突然跳回半途）；改后已答三条路径均先弹确认，取消原样保留，确认后彻底清空，未作答预览离开不打扰也不残留。
> - **分支对话浏览器 Back**：改前不弹窗、把 `dialogueRun` 留在 `sessionStorage`；改后与「退出这段对话」按钮一致弹确认并在确认后清除。

### 3.2 新手引导返回层级与完成后的历史落点

- **改前问题 1**：第 2、3 步按 Esc 或 Android 硬件返回（`h30HandleBack` → 无参 `appBack`）直接退出引导；而页面底部明明有「← 上一步」，页头却写着「今日」。
- **改前问题 2**：点「开始第 1 天」或「先跳过」走 `finishOnboarding` → `navUser('today')`（push 新历史条目），随后按浏览器 Back 会退回 `#/start` 新手引导页（尽管已标记完成）。
- **改后**：
  - `startView` 页头 `back` 改为 `step > 0 ? '上一步' : '今日'`。因为 `BACK_LABEL_TARGET` 中没有「上一步」映射，第 2/3 步 `.back-link` 不带 `data-back-target`，点击与顶栏 `.top-back`、Esc、硬件返回统一走无目标 `appBack`。
  - `doAppBack` 新增无显式目标的分支：`r.name === 'start' && !hasExplicit` 时，若 `onboardStep > 0` 则 `onboardStep--` 并 `render(true)` 退回上一引导步，否则执行 `finishOnboarding(true)` 跳过引导。第 1 步按返回则自然进入今日页并视为跳过引导，符合操作预期。
  - `finishOnboarding` 末尾改为 `goRoute('today', null, { replace: true, returnTo: null })`：用替换当前历史条目的方式进入 `#/today`，完成后按浏览器 Back 不再回 `#/start`。

### 3.3 进度与数据页（`#/stats`）信息层级减负

**实测基线（手机 390×844）**：原页面高 **7.66 屏**、59 个按钮；「设置」卡里前 8 行是真设置，后面紧接着 **19 行测验成绩/数据层明细**（到期复习、跟读录音、句型替换、SQLite 自检等），页底直接露出「录音库」技术说明与 WebRTC「接收并生成应答码」等局域网直传技术按钮。

**改后信息架构**（保持原有全部内容可到达，不删任何功能）：

1. **概览 + 快捷定位条（`.stats-quick`）**：在页头下方新增「学习设置 / 备份恢复 / 成绩明细」3 个快捷按钮（`data-action="stats-jump"`，目标分别为 `statsSettingsSec`、`statsBackupSec`、`statsMetricsFold`）。点击时若目标是 `<details>` 自动 `open = true`，并平滑滚动定位（`scroll-margin-top: 88px` 避免被吸顶顶栏遮挡）。
2. **学习设置卡（`#statsSettingsSec`）**：只保留真正的设置与设备能力——课程新卡上限、每日评分目标、每日复习上限、本地提醒、连续天数保护（补签）、场景页显示中文、开始日期、语音、离线音频、安装包信息、语音识别与 ASR 测试行。标题改为「学习设置」并加「常改项」角标。
3. **成绩与数据明细折叠区（`#statsMetricsFold`，默认收起）**：收纳从设置卡里分离出的 **19 行**成绩与存储指标（到期复习、跟读录音、句型替换、SQLite 自检等），summary 明示「各项测验成绩与数据明细 · 19 项」。实测折叠内 `.setting` 行数恰为 19。
4. **录音库折叠区（`#statsClipsFold`，默认收起）**：summary 动态显示「录音库 · N 条（点击展开）」，展开后保留全部录音列表与清空按钮。
5. **备份与恢复（`#statsBackupSec`）**：作为用户核心诉求保持默认可见，不折叠。
6. **局域网直传折叠区（`#statsLanFold`，默认收起）**：把 WebRTC 邀请码/应答码技术面板默认收起，避免普通进度查看被工程级面板干扰。

**改后实测（手机 390×844）**：页高从 **7.66 屏降到 5.73 屏**（下降约 25%），3 个折叠区默认全部关闭，学习设置卡内不再混入「到期复习」等明细，快捷定位点击后能自动展开成绩明细折叠区，与 0.30.0 原版相比主区按钮 `data-action` **零丢失**。

### 3.4 死代码清理

通过 AST 作用域级引用扫描复核零引用后，删除 4 个历史遗留死函数：
- `speakTTS`（外部实际调用的是 `speakTTSWithEnd`）
- `clipList`
- `syncHistState`
- `lanCodeBox`

保留仍在使用的 `clipAll`（`refreshClips` 调用）、`watchKeyboardDock`（IIFE 立即执行）等。**CSS 类本轮未删除**：审计中出现的 `m-*` / `page-*` / `swap-*` 等类名存在运行时动态拼接命名的可能，静态零匹配不足以证明运行时不用，宁留不误删。

## 4. 复杂度安全收口（不动对外契约、不改行为语义）

所有拆分都在**同一个 IIFE 内部**进行（函数声明在同一作用域提升，直接引用外层 `state`、`C`、`esc` 等），只是把原来挤在一起的语句块按内聚边界移进独立命名函数并显式传参，调用顺序与原代码严格一致。

### 4.1 拆分对照表（统一 acorn CC 口径实测）

| 函数 / 模块 | 改前（0.30.0） | 改后（0.31.0） | 拆分方式 |
| --- | --- | --- | --- |
| 主 `click` 回调 | 913 行 / CC 517 | **105 行 / CC 55** | 保留前 12 条公共属性读取（`t`、`data-nav`、`data-grade`、`data-say`、`data-file`、`data-letterAudio`、`action`、`stats-jump`），其余 183 个顶层 action `if` 按源码连续顺序均分 **16 个** `async function handleClickActions*(t, action, e)`；非嵌套回调的 `return` 转 `return true`，末尾 `return false`；主回调按原顺序 `if (await handleClickActions...(t, action, e)) return` |
| `normalize` | 246 行 / CC 225 | **5 行 / CC 3** | 保留 `defaultState()` 与 `s` 兜底对象后，按连续业务域拆为 8 个纯子构建器 `normalizePartCore`、`PartPlan`、`PartLettersSpeak`、`PartDialogueWrite`、`PartRadioGrammar`、`PartPhonologyMethod`、`PartIntroLibrary`、`PartDrillsRecordings`，主函数按原键顺序 `Object.assign(...)` |
| `render` | 181 行 / CC 152 | **57 行 / CC 41** | 31 路嵌套路由三元改为 `ROUTE_VIEW_MAP` 映射表 + `renderViewHtml(r)`（未知路由兜底 `todayView()`）；抽出 `syncBackButtonFromHead`、`announceRouteForRender`、`restoreScrollAfterRender`、`postRenderPageHooks`、`autoSpeakAfterRender`，保持 `lastRender` 更新与 `requestAnimationFrame` 调用时点不变 |
| `statsView` | 277 行 / CC 138 | **141 行 / CC 82** | 主函数只做数据计算并组装 `vm`，HTML 组装分派给 10 个同层子函数 `statsOverviewHtml` / `Mastery` / `Collection` / `CheckpointWeekly` / `Settings` / `MetricsFold` / `Recordings` / `Backup` / `LanFold` / `Footer` |
| `methodView` | 389 行 / CC 78 | **34 行 / CC 13** | 保留空态守卫、tab 解析、`finalById` / `savedGates` / `gatesPassed` 上下文与 tab 导航条组装；4 个 tab 内容拆为 `methodTabSoundHtml`、`methodTabSentenceHtml`、`methodTabSpeakHtml`、`methodTabRhythmHtml` |
| `keydown` 主监听器 | 140 行 / CC 119 | **62 行 / CC 53** | 保留弹窗拦截、输入法组合键、picker 键盘、Ctrl+K 搜索与 Escape；字母方向键、卡片 Space/1–4 评分等 8 段抽出为同步函数 `handleStudyModeKeydown(e, er2)`（81 行 / CC 67） |
| `mergeProgress` | 103 行 / CC 118 | **10 行 / CC 1** | 拆为 6 个域合并子函数：`mergeSeenAndLogs`、`mergeGrammarAndLibrary`、`mergeIntroAndOral`、`mergeCheckpointsAndQuizzes`、`mergeSpeakAndDialogue`、`mergeFinalCheckSpell`，最后统一 `return normalize(out)` |
| 离开守卫 | `guardUserLeave`（23 行 / CC 33）+ `doAppBack` 内联 + `handleNativePop` 内联三套漂移 | **唯一 `guardSessionLeave`（54 行 / CC 73）** | 两阶段「先确认、后清理」事务模型；`handleNativePop` 自身从 53 行 CC 45 降到 32 行 CC 13；`doAppBack` 从 135 行 CC 85 降到 80 行 CC 65 |

**16 个 click 子处理器覆盖核对**：拆分前用 AST 校验 183 个顶层 action `if` 之间除参数 `t`、`action`、`e` 与外层 IIFE 变量外**零跨块局部 `var` 依赖**、`action` 无重赋值；拆分后用 AST 提取 `action === '...'` 集合对比，改前 188 个 action、改后 189 个（含新增 `stats-jump`），**遗漏集合为空**（未删除任何已有 action 分支，仅新增 `stats-jump` 并把分支原样移入对应子函数）。16 个子处理器依次命名为 `handleClickActionsRadio`、`Onboard`、`Method`、`Drill`、`Lan`、`Review`、`Quiz`、`Wordbook`、`Mistake`、`Dialogue`、`Spell`、`Lib`、`Letter`、`Speak`、`Decode`、`Export`（名字取自段内最高频 action 前缀）。

### 4.2 整体复杂度结论

- **具名函数 CC > 100：改前 6 个（含 `mergeProgress` 118）→ 改后 0 个**。当前全文件唯一的 CC>100 节点是覆盖整个 1.1 万行 IIFE 的外层包装函数本身（CC 汇总了顶层语句）。具名函数最高 CC 为 **82**（`lettersView` 与 `statsView`，主要是数据字段三元与状态筛选条件）。
- **具名函数 LOC > 200：全部归零**。当前最长具名函数为 `todayView`（190 行 / CC 52），其次 `lettersView`（182 行 / CC 82）、`phonologyView`（153 行 / CC 55）。原 389 行的 `methodView` 与 277 行的 `statsView` 均已收进百行量级。
- **代码总量说明**：单文件从 11,027 行变为 11,351 行（约 +324 行，含后续小修补），增加的部分是 16 个 click 子函数头/尾部 `return false`、各子函数参数解构 `var` 声明与函数注释，属于显式作用域接口的正常开销，换来的是所有具名函数均可独立阅读与定位。

## 5. 拆分过程中发现并彻底解决的自动化生成缺陷（工程自省与等价验证）

本轮大规模语句块迁移使用了 AST 辅助脚本，门禁与等价测试**实际拦截并帮助我们彻底修复了 3 个脚本生成错误**，这也验证了为什么「拆分后必须做随机等价测试 + 原版 DOM 对比 + 全量回归」缺一不可：

1. **`methodView` 拆分误把 `if (!METHOD)` 空态守卫选入 tab 块**：提取 test 字符串中的引号内容时得到 `undefined`，在 IIFE 顶层生成了名为 `function undefined(ctx)` 的函数声明。非严格模式下函数声明提升把 IIFE 内的标识符 `undefined` 绑定成了函数对象，导致全局 `=== undefined` 比较失效。被回归测试首轮（斜杠导航落 `#/today`、`#/letters/undefined`）当场拦截后，从干净备份精确按 `tab === 'sound'|'sentence'|'speak'|'rhythm'` 正则匹配 4 个块重做，并用 AST 全文件扫描确认不存在任何名为 `undefined` 的绑定。
2. **`stats` 拼接链扁平化丢失外层括号**：作者原代码写的是 `(cond ? a : b)`，但 acorn 节点的 `start..end` 区间**不包含外层括号**，直接切片重拼后 `+` 优先级高于 `?:`，把学习设置卡整段返回值截成了三元结果字符串。修复方式是对所有 AST 类型为 `ConditionalExpression` / `LogicalExpression` 的顶层拼接操作数强制补回括号 `(...)`，重新生成 10 个子函数，并与 0.30.0 原版在浏览器中对比全部区块文本与按钮集合确认一致。
3. **`mergeProgress` 分组起点跳过 `startDate` 行**：第一组从 `var seen =` 开始切，漏掉了它正上方的 `out.startDate = ...` 合并语句。随机双源合并等价测试首轮报 62/200 差异，精准定位并补回该行后，**200/200 随机输入 0 差异**。

## 6. 行为等价性与回归验证矩阵

| 验证项 | 方法 | 结果 |
| --- | --- | --- |
| 内容构建一致性门禁 | `npm run check`（`node scripts/build.mjs --check`） | 通过：字母 40/40、句型 48/48、主动词 260/260、卡片 387/387、音频 1633 条、离线音频 1439 个缺失 0 |
| SRS 调度模拟 | `npm run test:srs` | 通过：387 卡 / 30 天 / 1644 次评分，Again 193 次（11.7%），成熟卡 291，平均间隔 36.3 天 |
| Web 内核构建 | `npm run build:web` | 通过，生成单文件离线 `app/web/index.html` |
| 双视口交互回归（含 0.31.0 新增断言） | `node scripts/verify-interaction.cjs`（即 `npm run verify:interaction`） | **127 / 127 通过**，运行期 **0 pageerror、0 非资源 console error** |
| `normalize` 新旧等价 | 在 Node `vm` 沙箱加载真实内容包，分别跑原版与新版 `normalize`，喂入 200 组带随机嵌套/错误类型/负数的脏 state | **200 / 200 输出 `JSON.stringify` 逐字节相等** |
| `mergeProgress` 新旧等价 | 同输入双源随机进度合并 200 组对比 `JSON.stringify` | **200 / 200 逐字节相等** |
| 方法课四 tab 渲染保真 | 用 Playwright 对比 0.30.0 原版 `index.html` 与新版 `#/method/{sound,sentence,speak,rhythm}` | 四个 tab 正文文本长度分别均为 **2485 / 1304 / 933 / 866**，逐字节一致，0 运行期错误 |
| stats 功能完整性 | 对比原版与新版 stats 页所有 `data-action` 集合、明细行数、设置项内容 | 原版按钮 action **0 丢失**；19 行明细完整；学习设置核心设置齐全且无明细混入 |
| 新手引导与守卫旅程 | 固化进 `scripts/verify-interaction.cjs` 第 13–18 节（双视口运行） | SRS 三条离开路径落快照不残留、drill 确认/取消/预览三分支与浏览器 Back、对话浏览器 Back 确认清理、引导 Esc/`h30HandleBack` 退上一步与完成后 Back 不回 `#/start`、stats 折叠与快捷定位全部通过 |
| 手机端关键页截图 | 自动输出到 `dist/verify-0.31.0/`（含 today、字母详情、拆读、写作、stats） | 已生成供人工抽查 |

> 关于测试口径的说明：AST 零引用扫描脚本若把 `ROUTE_VIEW_MAP` 对象字面量的 key（如 `spell`、`check`、`grammar`）误当函数名统计引用，会报出假「零引用」——这些 key 是路由映射属性而非函数名，相关视图函数均已被 `ROUTE_VIEW_MAP` 引用，**不能据此删代码**。本轮所有死代码删除均只针对确认无任何引用的 4 个函数。

## 7. 版本与双端四包

- **版本**：`0.31.0` / Android `versionCode 61`（`versionNameSuffix "-novosk"` 轻量包后缀规则不变）。同步位置：`package.json`、`package-lock.json`（2 处）、`android/app/build.gradle`（`versionCode`/`versionName`）、`installer/hangul30.iss`（`MyAppVersion`/`OutputBaseFilename`）、`app/web/app.js`（导出包 `app: '0.31.0'`）。
- **打包门禁**（`scripts/release.ps1 -Version 0.31.0`）：版本三处一致性校验 → `build-web` → `cap copy android` → JDK21 `assembleWithVoskDebug` + `assembleNoVoskDebug` → apksigner 签名验证与 APK 内 index.html 与源文件同 SHA256 校验 → Inno Setup 安装包（占用自动重试）→ 便携 ZIP → `dist/SHA256SUMS-0.31.0.txt`。
- **Web 内核 `index.html`**：2,510,056 bytes，SHA256 `61b390f814728d6f450c701a8aa2f419e789cfc9d65421d2e0f979dd64316cbd`
- **四包产物与 SHA256**（真实值取自 `dist/SHA256SUMS-0.31.0.txt`）：

| 产物 | 文件名 | 字节数 | SHA256 |
| --- | --- | --- | --- |
| Android 轻量版 APK（不含 Vosk 模型） | Hangul30-0.31.0-android-lite.apk | 30,373,949 | `6dd8972ff75e4488ae477a08e3777ca30208f67180e98ed899410dc5b3589181` |
| Android 完整版 APK（含 Vosk 离线模型） | Hangul30-0.31.0-android-with-vosk.apk | 155,953,949 | `3901e4de5120e9accc86f9ff2e01ad3a309fe6139f4ca73453e73c27f0647cd5` |
| Windows 便携版 ZIP | Hangul30-0.31.0-windows-portable.zip | 17,450,226 | `31d64c472cab9e246599aa5fc7faa2d10cc9137d503bd945b975686e87ca9b90` |
| Windows 安装包（Inno Setup） | Hangul30-0.31.0-windows-setup.exe | 17,706,791 | `63f75668bb306f37b3ea308024eac807db67ed22e6999fbbe31f9b864e3c8706` |

## 8. 遗留边界说明（如实列出）

1. **Android 硬件手势返回在真机上的行为**：逻辑层通过 `window.h30HandleBack()` 与浏览器 Back 在桌面/手机视口 Playwright 中做了等价验证，且 `MainActivity.java` 未改动（沿用 0.30.0 先收软键盘再调 `h30HandleBack` 的实现），但本轮未在实体安卓手机上重跑硬件手势回归。
2. **剩余中等复杂度函数**：`lettersView`（182 行 / CC 82）与 `statsView` 主函数（141 行 / CC 82，主要是数据准备三元）虽远低于改前的 152–517 CC，但尚未继续按字母题型细分。属于可后续再演进的优化点，不影响正确性。
3. **CSS 死类保守保留**：因存在动态拼接类名风险，本轮未清理疑似零引用的 CSS 规则，体积影响极小（KB 级以内）。
4. **仓库远端状态**：本轮与 0.30.0 的提交均在本地完成，未执行 `git push`。
