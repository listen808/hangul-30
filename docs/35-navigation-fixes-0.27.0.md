# hangul-30 0.27.0：返回语义与交互一致性修复记录

- 基线：`hangul-30 0.26.0`（commit `53f0588`）
- 触发反馈：「很多功能使用不正确，比如回到字母表，实际回到了场景，很多操作方式，交互逻辑不合理」
- 完成日期：2026-12-29
- 范围：只修返回/导航与状态一致性，不改课程内容、不新增音频、不改变「个人非商用」边界

---

## 一、根因

旧 `appBack()` 是单一无参函数：只要 `navStack` 有上一页就无条件 pop，完全忽略按钮或页头写明的目标。

- 场景 → 字母表（底部 tab）→ 字母详情（`IN_PAGE_SWAP.letters` 用 `replaceState` 不压栈）→ 点「← 回到字母表」时，`navStack` 顶部是 `phrases`，于是回到场景而不是字母表。
- 页头 `back:'生词本' / '微阅读' / '练习中心' / '打字' / '今日'` 与顶栏圆形返回键各走各的：顶栏键没有目标信息，生词本闪卡、阅读详情、专项练习、打字的内部运行态不会先清理。
- 顶栏返回键与页头返回链接语义分裂：`topbar.has-back` 隐藏页内返回链接后，顶栏键丢失目标，只靠历史栈猜。
- `pushState` 跳转后只监听了 `hashchange`，没有监听 `popstate`：浏览器返回键改了地址但页面不重绘。
- 应用内返回也用 `pushState`，会在历史里再插一条记录，再按一次浏览器返回又跳回刚离开的子页。
- 拆读内带上下文上下句切换会压栈，正文「← 返回」只按历史栈退，回到上一句拆读而不是来源页（微阅读/对话/句型/场景）。

---

## 二、0.27.0 修复内容

| # | 问题 | 实现 |
|---|---|---|
| 1 | 「回到字母表」回到场景 | `backNav(name,param)` 只去显式目标，不再 pop 历史；字母详情底部按钮带 `data-back-target="letters"`；字母详情上下一个字母后返回仍是 `#/letters` |
| 2 | 顶栏返回键与页头目标不一致 | 渲染后把 `.page-head .back-link` 的 `data-back-target / data-back-history` 同步到 `.top-back`，并更新 `aria-label`；点顶栏和点页头返回走同一语义 |
| 3 | 返回文案与落地页不一致 | 新增 `BACK_LABEL_TARGET`：今日 / 今日手账 / 今日卡片 / 规则页 / 学习素材 / 练习中心 / 生词本 / 微阅读 / 精听电台 / 分支对话 / 结营测试 / 字母表 / 打字 / 退出 / 音变规则 / 场景句 / `48 句型` 全部映射到对应路由；`pageHead` 输出 `data-back-target` |
| 4 | 页内运行态返回不清理 | `appBack(target,useHistory)` 先行处理：生词本闪卡回列表、错题重做回练习中心、专项练习清 `drillRun` 回练习中心、打字进行中退出本次并清状态、打字结果页回打字介绍页；其他测验/拼读/音变/对话/口述分支保留确认与清理 |
| 5 | 浏览器返回不重绘 | 增加 `window.addEventListener('popstate')`，同步退栈并 `render()`；从场景点字母表 tab 后浏览器返回能回到并重绘场景页 |
| 6 | 应用内返回污染历史 | 新增 `navigate(..., replaceHistory)`，`backNav/historyBack` 使用 `replaceState`，浏览器/安卓再按返回不会跳回刚离开的子页 |
| 7 | 显式返回后历史栈残留 | `backNav` 会删除 `navStack` 中匹配的目标；目标是底部 tab 根页时清空残留来路，避免下一次无目标返回跳到已离开的页 |
| 8 | 拆读上下文返回只回上一句拆读 | 拆读来源「← 返回」按 `ctx.k + ctx.id` 显式回 `reading/:id` / `dialogue/:id` / `grammar/:id` / `phrases/:id`；无结构化来源（手账/生词本等）仍用 `data-back-history` 上下文返回 |
| 9 | 手账历史页返回语义 | `今日手账` 映射到 `journal`；`#/journal/1` 等历史页返回回今日手账；`journal` 带参无目标返回回 `journal` 根页 |
| 10 | 顶部/系统返回兼容 | 安卓硬件返回 `window.h30HandleBack` 与浏览器/键盘返回继续调用 `appBack()`，无目标时走 `historyBack`，无历史才回今日 |

---

## 三、交互审计结果

新增 `verify-027-nav.cjs`（390×844）覆盖并通过：

1. 场景 → 字母表 tab → 字母详情 → 底部「← 回到字母表」= `#/letters`；字母「下一个」后返回仍为 `#/letters`。
2. 浏览器返回：场景 → 字母表 tab → `goBack()` 回 `#/phrases` 且场景页真实重绘。
3. 页头/顶栏返回标签逐页核对 20 条：学习素材、学习素材编辑、48 句型、句型测验、音变规则、微阅读、微阅读详情、精听电台、电台详情、分支对话、对话详情、学习地图、结营测试、今日手账、手账历史、写作、生词本、练习中心、打字、搜索。
4. 生词本闪卡：页头「生词本」回列表并清掉闪卡态。
5. 练习中心 → 专项题型进行中：页头「练习中心」回 `#/practice` 且无残留运行态。
6. 打字进行中：「退出」离开进行页并清 `typingRun`；结果页「打字」回打字介绍页。
7. 微阅读 → 拆读 → 拆读内下一句 → 来源「← 返回」回 `#/reading/rain`（不是上一句拆读）；阅读详情「微阅读」回 `#/reading`。
8. 手账 → 拆读：无结构化来源时「← 返回」回 `#/journal`；页头「今日」回 `#/today`。
9. 进度页故事贴纸 → 阅读详情 → 返回回 `#/reading`（不回进度页）。
10. 320 / 390 / 430 三宽度下 11 条代表性路由横向溢出为 0、pageerror / console error 为 0。

同时确认 `verify-025.cjs`、`verify-026.cjs` 全量回归通过（ERRORS: []）。

---

## 四、版本与四包（0.27.0 / versionCode 57）

- 版本同步：`package.json`、`package-lock.json`、`android/app/build.gradle`、`installer/hangul30.iss`、`buildBundle()` 全部 0.27.0；`versionCode 57`。
- `npm run check` 通过：1633 条音频引用、1439 个离线音频文件 / 20.0 MB、展示句缺失 0；40 字母 / 48 句型 / 387 卡 / 230 句 / 9×5 对话 / 8 篇微阅读 / 4 周延展。
- Web 内核 `app/web/index.html`：2,371,604 bytes，SHA256 `5346ecf61bd2703862bb1081e177daeaea10a70842ed1da55c6aa72ee92fdc1b`。

| 产物 | 大小（bytes） | SHA256 |
|---|---|---|
| `Hangul30-0.27.0-android-lite.apk` | 30,301,517 | `ccd34834038a74c0dd24efbefdb5dff0f541ff119059c822f0e3de7ad00889d1` |
| `Hangul30-0.27.0-android-with-vosk.apk` | 155,880,889 | `bbcac1358e051de3ce2cbfafc2d41214580cd4bd1e49eb1c1ce037a11b8add31` |
| `Hangul30-0.27.0-windows-portable.zip` | 17,416,092 | `43b6db1e84c961111228f1ecbc671761c11df75737c67169ae412155f9975ac1` |
| `Hangul30-0.27.0-windows-setup.exe` | 17,681,480 | `d3972afdd19dba9dbac342ad8c9af94c520cba93a1f9b10abe6bcb7c11a0589e` |

- 两版 APK 签名通过，内置 `assets/public/index.html` 与源文件同 SHA；lite 包内 1670 个 MP3。
- 发布日志：`dist/release-0.27.0.log`；校验文件：`dist/SHA256SUMS-0.27.0.txt`。
- 边界：保持离线单机与个人非商用；未做 Android 真机逐页复跑。