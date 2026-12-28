# 0.30.0 交互逻辑与页面层级全面治理

> 日期：2026-12-29 ｜ 范围：Web 内核（Windows 桌面 / Android WebView 共用）、Android 原生返回桥、提示层与自动化回归门禁
> 边界：个人非商用学习工具，仅修交互、导航、状态与层级，不搬运 torikorean 文案、图像、音频或题库，不改学习数据契约与离线音频资源。

## 1. 为什么重做这一版

用户反馈「全面检查交互逻辑、层级合理性」。先用源码静态审计 + Playwright 基线实测确认根因，而不是头痛医头补单个返回按钮。实测暴露出同一个结构性问题：**浏览器 `history` 与自建 `navStack` 两套历史栈并行，且 `data-nav="page/param"` 斜杠目标未拆分**，导致返回方向、层级深度、筛选状态和真实历史位置互相打架。

## 2. 基线审计确认的问题（全部有实测或代码证据）

| # | 类别 | 根因与实测表现 |
| --- | --- | --- |
| 1 | 斜杠路由目标解析缺陷 | `data-nav="journal/3"`、`"writing/g-48"`、`"decode/<URI JSON>"`、`"drill/dictation-sentence"` 等直接整串传给 `navigate`，`IN_PAGE_SWAP` 与同名判断失效；URL 靠字符串拼接侥幸渲染对，页内替换逻辑全部错判。 |
| 2 | 双轨历史栈互相弹回 | `pushState` 与 `navStack` 并行，`backNav` 用 `replaceState` 改当前地址但 `navStack` 不清对应项，`popstate` 无脑 `navStack.pop()`。实测「今日 → 场景句 → 拆读」点应用内返回再按两次浏览器返回出现回弹错乱；字母列表进详情把列表替换掉，详情页浏览器 Back 直接跳到字母表之前的语法页。 |
| 3 | 页内筛选误升层级 | 方法课 4 个 tab 点两次 `history.length +2`；`grammar/<id>` 句型 chip、`phonology/<ruleId>` 规则 chip、`review/<date>` 日期 chip 每次点击都 push，浏览器 Back 逐个退筛选，页面 h1 还不变。 |
| 4 | 返回文案与真实目标不一致 | 拆读页头固定写「今日」，自定义来源另塞一个隐藏按钮，顶栏只同步固定「今日」，从阅读原句进拆读返回却回今日；`quiz` 活跃时目标算 `quizParent` 但标签写死「音变规则」；`typing` 页头写「退出」却离开打字页。 |
| 5 | 带参写作页句型 chip 假死（P0） | `#/writing/g-48` 打开后点击任何句型 chip，全局 `writingPattern` 改了下一帧又被 URL 参数 `patternId` 覆盖，实测前后 h2 都是 `-네요`，草稿也无法切换。 |
| 6 | 无障碍 skip-link 改路由（P0） | `<a class="skip-link" href="#main">` 被路由解析为路由名 `main`，在 `#/practice` 聚焦按 Enter 后地址变 `#main`，主区变成今日页。 |
| 7 | 表单保存/会话结束污染历史 | 保存自制卡、保存素材、草稿转卡片、`endSession()` 均 push 新页；保存后按浏览器 Back 又回到刚提交的空表单。 |
| 8 | 搜索链路断 | 搜索打开结果返回后输入词丢失、每次重绘 `si.focus()` 弹软键盘；搜索词汇结果用 `decodeHref` 却未带 `data-return="search"`。 |
| 9 | 弹窗与快捷键穿透 | 确认弹窗开着时，Ctrl+K 仍能开搜索、方向键切字母、1–4 评分、Space 触发背景按钮；弹窗本身未处理 `stopImmediatePropagation`，按 Esc 关弹窗后同一事件继续冒泡触发 `appBack` 连带退页；连按两次返回会覆盖 `askResolve` 使前一个 Promise 永不结算。自绘下拉收起时 `role="listbox"` 常驻 DOM 且仅带 `hidden`，提示层 `anyPopup()` 不检查可见性，导致有下拉的页面 tooltip 全灭。 |
| 10 | 答题键盘流程卡点 | `drill` 判分后按 Enter 仍调提交函数（被 guard 拦截）无法进入下一题；`quiz` / `grammar` 判分后按 Enter 无响应；卡片 Space 在焦点位于按钮上时也被全局翻面。 |
| 11 | 韩语屏幕键盘状态不同步 | `focusin` 一聚焦输入框就自动展开屏幕键盘（与系统输入法双弹），但模板每次重绘又输出 `hidden` 把键盘收掉；显隐只改 DOM 不记状态，`aria-expanded` 不同步。 |
| 12 | 原生 Android 返回漏洞 | `MainActivity.onBackPressed` 不先判断系统输入法可见性，软键盘开着按返回会跳路由；`h30HandleBack` 只看 `today && !navStack.length`，今日页开着确认框或下拉框按硬件返回直接退出 App。 |
| 13 | 底栏假高亮 | 25+ 个非底栏独立工具页统一回退高亮「今日」，用户在写作、搜索、方法课时底栏仍亮「今日」。 |

## 3. 新导航契约（0.30.0 起生效）

### 3.1 单一时间线：浏览器 history 是唯一真相

- 删除 `navStack` 与 `suppressNavPush` 双轨结构，不再维护影子栈。
- 每个由应用写入的历史条目都带 `history.state = { h30: hash, h30Pos, h30Return }`：
  - `h30Pos`：本会话时间线的单调位置号，记录到 `histByPos[h30Pos]`，浏览器 Back/Forward 回来后能从 `ev.state.h30Pos` 精确知道真实位置。
  - `h30Return`：该位置绑定的来源上下文（如 `'start'`、`'search'`），前进/后退恢复位置时同步恢复来源，不再靠一个全局易漂移变量猜。
- `popstate` 同步分发：
  - 程序内 `goHistoryTo(targetPos)`（`bypassNextPos`）：直接同步 `histPos` / `navReturn` 并重绘，无确认弹窗。
  - 普通用户 Back/Forward：`handleNativePop` 在重绘前检查脏表单、未结束录音与计时测验；取消时置 `revertingPop` 并 `history.go(histPos - destPos)` 退回原位置，下一次 popstate 只消费不渲染。
  - 非应用标记的条目（如 `location.hash` 赋值新开的 fragment 条目）：`adoptHashEntry` 同步认领为下一条位置并用 `replaceState` 打上 `h30Pos`，不覆盖旧位置映射。
  - `hashchange` 仅在 `location.hash !== lastRender.key` 且非回退中兜底触发，杜绝 `popstate` + `hashchange` 双事件竞态。
- `backNav(name, param)`：明确写名返回。先在更早位置（`pos < histPos`）查目标 hash，命中则 `history.go` 真回历史原位置（不新增条目）；未命中则 `replaceState` 去目标。因此「应用内返回后再按浏览器 Back」**不会弹回刚离开的子页**。
- 列表 → 详情 push（如 `letters` → `letters/ㄱ`）；同层详情互切与筛选 replace（字母互切、句型 chip、方法 tab、场景筛选、音变规则 chip、回顾日期、写作句型、拆读换句均 `replaceState`）。

### 3.2 目标解析与参数模式

- `parseRouteTarget(rawName, param)`：所有入口（`data-nav`、`data-back-target`、内容包 `nav/link/action`、`navUser`、`goRoute`、`backNav`）统一走同一个解析器。支持 `'journal/1'`、`'method/sound'`、`'reading/rain'`、`'decode/<encodeURIComponent(JSON)>'` 斜杠字符串拆分与 `decodeURIComponent` 安全解码，剥离 `#/` 前缀。
- 路由名白名单 `KNOWN_ROUTE_NAMES`（与 `render()` switch 对齐的 36 个有效路由），非法路由名回 `today`；非 `#/` 开头的 hash（`#main` 等锚点）绝不当页面路由处理。
- 参数模式表 `isSelectParamChange(from, to)`：
  - 纯筛选型（`phrases` / `method` / `phonology` / `writing` / `review` / `decode`）与 `grammar` 非 quiz 参数切换：始终 `replaceState`。
  - 详情互切型（`letters` / `reading`）：仅两边 `param !== null` 时 replace，列表 → 详情仍 push。
  - `journal`：日期切换 replace，不压历史。
  - 其余跨页/跨模式（如 `grammar` ↔ `grammar/quiz`）：push。

### 3.3 返回优先级与上下文来源

`doAppBack` 统一按以下顺序判定，返回文案与实际落点共用同一计算结果：

1. **弹层优先**：确认框开着时只关确认框；自绘下拉开着时只关下拉。
2. **页内临时状态剥离**：生词本闪卡自测 `wbQuiz`、练习中心错题重做 `mistakeRedo`、打字进行中/结果 `typingRun`、方法课三关进行态 `methodUI.run`、音变自测 `phonoQuiz`（进行中先确认）先退出回到所在页面，不误退路由。
3. **离开确认**：未保存表单、未保存录音/未导出口述、活跃中的拼读自测/盲拼/句意配对/通用测验/分支对话，确认后才清理状态并跳转。
4. **明确文案目标（`data-back-target`）**：写「字母表」必回 `letters`、写「练习中心」必回 `practice`、写「48 句型」必回 `grammar`；`backNavTarget` 自动解析 `'reading/rain'` 这类带参目标。带 `data-back-history`（如拆读上下文来源）时优先回真实上一历史条目，显式目标作兜底。
5. **上下文来源返回 `contextBackSpec`**：从 3 分钟上手（`navReturn === 'start'`）或搜索结果（`navReturn === 'search'`）进入非来源页时，顶栏与页头自动统一显示「← 3 分钟上手」或「← 搜索结果」，目标分别为 `start` / `search`。
6. **系统返回 / 无文案返回**（Esc、`h30HandleBack` 无弹层分支、键盘返回键）：上下文来源优先；一级标签页（除今日外）回今日；详情页回规范父级 `canonicalParentRoute`（`drill` → `practice`、`quiz` → 科目父页、`grammar/quiz` → `grammar`、`oral` → `final`、带参详情回各自列表、其余子页回 `today`）。纯一级非今日标签根页按 Esc 不强制踢回今日。

### 3.4 底栏高亮与转场

- `activeTabFor(r)` 只对 `today / cards / letters / phrases / speak / stats` 六个一级标签返回高亮，其余独立工具页返回 `null`（底栏不高亮假「今日」）。
- `isSubPage(r)`：卡片复习会话中不升返回、场景根/筛选（`IN_PAGE_PARAM`）不显示子页返回、上下文来源页与带参详情显示返回。
- 页内 `inPageSwap`（同名参数切换）统一保留当前纵向滚动位置（夹紧到新的 `maxY`），不再点底部「下一字母 / 换句型」后跳回页顶；跨层 push 无 `pageMemory` 时回顶部，back/pop 时恢复页面记忆（滚动、`details` 展开、横向 chip 条位置）。

## 4. 各模块交互修复明细

- **写作页**：`writing-pattern` 改为先落当前草稿（`flushWritingDraft` + `hkbCommit`），更新 `writingPattern` 后直接 `goRoute('writing', pattern, { replace: true })` 同步 URL；URL 参数与 chip 选择不再互相覆盖。新增 `flushWritingDraft` / `flushJournalDraft` / `flushDrafts`：所有跨页跳转、返回与原生 popstate 离开前统一立即清除防抖定时器并把当前 DOM 值落盘，避免防抖窗口内丢字。
- **拆读页**：新增 `decodeBackSpec(cur)`，页头直接给出精确 `backTarget`（阅读 `reading/<id>` → 「阅读原句」、对话 `dialogue/<id>` → 「对话原句」、句型 `grammar/<id>` → 「48 句型」、场景 `phrases/<id>` → 「场景句」）并配 `backHistory` 回真实来源；删除页内 `customLead` 重复的「← 返回」按钮，只保留「来源」标签与「去场景句」；无上下文自定义拆读若来自搜索则回「搜索结果」，否则回「上一页」（兜底场景句）。
- **搜索**：`searchQuery` 模块状态持久保存，输入框 `value` 与 `#searchResults` 首屏直接按 `searchQuery` 渲染；返回进入搜索（`motion === 'back'`）不自动 `si.focus()` 弹键盘；词汇结果 `data-nav="decode..."` 补 `data-return="search"`。
- **打字与测验键盘**：打字页顶栏返回统一「打字练习」回打字首页；`drill` 在 `feedback` 存在时 Enter 调 `drillNext()`；`quiz` / `grammar` 在 `feedback` 后按 Enter 触发下一题；卡片 Space 仅在焦点不在按钮/链接/输入控件上时翻面；数字快捷键排除 Ctrl/Meta/Alt 修饰键；忽略 `e.isComposing` 与 `keyCode === 229` 的输入法组合中按键。
- **确认弹窗 `ask`**：并发守卫（已打开时再 `ask()` 直接 resolve `false`，绝不覆盖旧 `askResolve`）；弹窗自带 keydown 对 Escape/Tab/非按钮 Enter 调 `stopImmediatePropagation()`；全局快捷键在弹窗打开期间对非 Escape/Enter/Tab 一律 `preventDefault()` 并 return，背景按钮即使被脚本 focus 按 Space 也不会触发点击；Esc 只关弹窗不连带退页。
- **自绘下拉 picker**：`.picker-btn` 上 ArrowDown/ArrowUp 展开并聚焦当前项；展开态 ArrowUp/ArrowDown 在可用选项间循环移动焦点；Esc 关闭后焦点还给 `.picker-btn`；Android `h30HandleBack` 优先关闭 picker。
- **韩语屏幕键盘（HKB）**：新增 `hkbOpenId` 状态，`hkbHtml` 按状态决定 `hidden`，每次重绘后 `hkbSyncUi()` 同步面板显隐与 toggle 按钮 `aria-expanded`/`aria-controls`；移除输入框 `focusin` 自动弹键盘，仅当键盘已展开时同步目标输入框；切换句型/离开页面重置 `hkbOpenId`。
- **提示层 `tip-layer.js`**：`anyPopup()` 遍历匹配节点，仅当 `!n.hidden && n.getClientRects().length > 0` 才判定浮层打开，恢复带下拉框页面的普通 `title` 提示。
- **Android 原生 `MainActivity.java`**：新增 `ViewTreeObserver.OnGlobalLayoutListener` 比较 decorView 高度差维护 `imeVisible`（阈值 100dp）；`onBackPressed` 先判断软键盘可见，可见则 `InputMethodManager.hideSoftInputFromWindow` 收键盘并 return，不触发 Web 路由返回；键盘关闭后再交 `window.h30HandleBack()`，仅在返回 false 时 `finish()`。`h30HandleBack()` 现在先处理确认框/picker 与页内临时态，纯今日根页（无参数、无上下文来源、无进行态）返回 `false` 交原生退出。

## 5. 自动化回归门禁

新增仓库内脚本 `scripts/verify-interaction.cjs`，并在 `package.json` 注册 `npm run verify:interaction`：

- 直接对 `npm run build:web` 产出的 `app/web/index.html` 通过 `file://` 运行 Chromium（Playwright 路径支持 `PLAYWRIGHT_MODULE` 环境变量，回退本机路径），桌面 `1280×800` 与手机 `390×844` 两套视口各跑一遍。
- 覆盖 **14 组场景断言**（桌面与手机各 46 项 + 全局运行期错误 1 项，合计 **93/93 通过**）：
  - skip-link 不改路由；8 类 `page/param` 斜杠导航落点正确；
  - tab → 列表 → 详情 → 详情互切 → 应用内返回 → 浏览器 Back 无回弹环；
  - 方法课 tab、句型 chip 切换 `history.length` 不变，音变页返回文案与目标一致；
  - 写作 `g-48` 带参 URL 切句型真生效、地址同步、两句型草稿互不覆盖；
  - 阅读列表 → 原句 → 拆读 → 换句 → 顶栏「阅读原句」→ 原句 → 浏览器 Back → 阅读列表全链路精确；
  - Ctrl+K 进搜索 → 输入 안녕 → 点结果 → 返回后关键词与结果保留且不自动 focus；搜索词汇拆读回「搜索结果」且词仍在；
  - 脏表单离开弹确认，弹窗期间背景按钮 Space / Ctrl+K / 数字 / 方向键均不穿透；Android 返回只关弹窗；Esc 关弹窗不退页不丢字；保存卡片后回卡片页且浏览器 Back 不回表单；
  - picker 键盘展开/循环/Esc 还焦点/Android 收起；隐藏 listbox 不屏蔽提示层；
  - drill 与听写键盘流程、打字练习返回文案；Android 根页返回 `false`、一级非今日页回 `today` 并返回 `true`；
  - HKB 不自动弹、手动展开与 `aria-expanded` 同步；44 条全路由（含参数页）在 1280 与 390 下横向溢出均为 0，顶栏与页头返回文案一致，运行期 0 `pageerror` / 非资源 `console.error`。
- 本地验收截图输出在 `dist/verify-0.30.0/`（已被 `.gitignore` 忽略）。

## 6. 门禁与四包产物

- 门禁：`node --check app/web/app.js`、`npm run check`（内容 40 音 / 7 音变 / 48 句型 / 387 卡 / 方法课 10 模块全通过）、`npm run test:srs`（387 卡 30 天 1644 次评分模拟通过）、`npm run build:web`、`npm run verify:interaction`（93/93）全部通过。
- 版本：**0.30.0 / versionCode 60**。同步更新 `package.json`、`package-lock.json`、`android/app/build.gradle`、`installer/hangul30.iss`（含 `OutputBaseFilename`）、`app/web/app.js` 导出包 `app` 字段。
- Web 内核：**2,497,046 bytes**，SHA256 `6d0ba9ff300e62eca6071d03dac4ba64d0820c4de90281668d1e5e23fe512c14`。
- 四包（`dist/`，`SHA256SUMS-0.30.0.txt`，日志 `dist/release-0.30.0.log`）：

| 产物 | 字节数 | SHA256 |
| --- | --- | --- |
| `Hangul30-0.30.0-android-lite.apk` | 30,366,637 | `b87223b29e550b331f55c844c22c102e2d2074ba7127f36da8317b161370dae0` |
| `Hangul30-0.30.0-android-with-vosk.apk` | 155,946,637 | `086f0998b0ed1cbfd72f4eef951cfd2a3f6153201a7f637db9d052eb73fdcc2a` |
| `Hangul30-0.30.0-windows-portable.zip` | 17,446,941 | `4bdf65b7b481be8b69e9485cecc75cba11546b3792e42707857e24eace499df8` |
| `Hangul30-0.30.0-windows-setup.exe` | 17,704,188 | `e02344aec1c1800d2c049b53ff2332ff2ed578762a12011993cfbe31f262796d` |

两版 APK 均通过 `apksigner verify` 且包内 `assets/public/index.html` 与 `app/web/index.html` SHA256 完全一致；Windows 安装包（Inno Setup 6）与便携 ZIP 均已重新生成。
