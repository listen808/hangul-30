# 0.23.10 页面转场统一与外壳稳定（2026-12-07）

## 问题

0.23.9 的页面动画有四个类、四个时长：

| 类 | 时长 | 位移 | 触发条件 |
| --- | --- | --- | --- |
| `page-first` | 340ms | +10px Y | 冷启动 |
| `page-in` | 300ms | +14px X | 前进 |
| `page-back` | 240ms | −12px X | 返回 |
| `page-tab` | 180ms | 无 | 两边都在底部 NAV |

四个值差一倍以上，节奏上不是一套动作。更关键的是方向判断不可靠：

- `popstate` 只把一个全局布尔 `navBack` 置 true，等下一次 `render()` 来读。任何一次 popstate 没跟渲染，这个 true 就留到后面，把之后的前进也染成返回。
- 前进/平级的判断条件是「两边是否都在 NAV 里且都没有 param」。从子页（如 `#/practice`、`#/numbers`）点底部标签回顶层时，两边不都在 NAV，于是被判成“前进”，从右侧滑入——和用户按返回键回到同一页的动作正好相反。
- 整个 `#app` 每次渲染都重建：顶栏、底栏、播放条跟着重挂。内容在动，导航栏在闪，观感上像两套动画同时发生。

## 改动

### 1. 方向由层级差决定，不再靠全局标志

页面分两层：底部标签页（今日/卡片/字母/场景/跟读/进度）是 0 层，其余（详情、会话、测验、带参页）是 1 层。

```
to > from → page-in     （从右进）
to < from → page-back   （从左进）
to = from → page-tab    （只淡入）
```

- 应用内返回（顶栏返回键、Android 返回、页内 back-link）额外置一次性的 `pendingBack`，渲染时消费即清空。因此“同层返回”（如 `#/quiz/pairs` → `#/quiz`）也是返回方向。
- 系统返回 / 浏览器返回不再写任何标志，`popstate` 监听已删除，统一由 `hashchange` → `render()` 按层级判断。
- 深链、外部跳转、点标签走同一套规则，不存在“同一个目的地两种动画”。

### 2. 一套时长、一条曲线、一个位移

```
--dur-1: 120ms  （按下、hover、微反馈）
--dur-2: 180ms  （开关、展开、状态切换）
--dur-3: 220ms  （页面切换、进度条生长）
--ease-out: cubic-bezier(.22, 1, .36, 1)
--page-shift: 12px
```

四个页面类共用 `--dur-3` 与 `--ease-out`，只有方向和起始透明度不同；`page-first` 改成同样 220ms。组件里散落的 `120ms` / `160ms` / `.18s` / `260ms` / `320ms` / `220ms` 全部换成上面三个令牌，`:root` 之外不再出现裸时长。

### 3. 外壳只建一次

`ensureChrome()` 建一次「跳到主内容 → 顶栏 → main → 底栏 → 播放条 → 路由播报区」，之后每次渲染只：

- `syncTopbar()` 更新进度宽度、计数、返回键显隐（不重建，进度条才能长过去）；
- 换 `main.innerHTML`，按需重放动画（先清类名、强制回流、再挂回去，同类名连切也能重放）；
- `syncTabbar()` 只切 `.on` 与 `aria-current`，底栏不重挂，高亮是过渡过去的。

副作用是底栏不再每页闪一下，`aria-current` 全程唯一，焦点在点击后仍留在原按钮上。

### 4. 顺带收口的前端细节

- 站内确认卡替换 `window.confirm`（含焦点陷阱、Esc / Enter、关闭后焦点归位）。
- 全站 `:focus-visible` 统一一圈朱红焦点环；`main` 作为跳转落点不画环。
- 原生 `title` 由 `tip-layer.js` 接管（480ms 延迟、贴元素、越界翻转、触屏不启用）。
- 数字输入去掉系统微调箭头。
- 路由播报：换页时把新页 `h1` 写进 `role=status` 区域，读屏能听到“换页了”。
- `::selection` 用品牌底色；`color-scheme: light` + `accent-color`；≥980px `scrollbar-gutter: stable`，翻页时版心不左右跳。
- `prefers-reduced-motion: reduce` 增加一条全局兜底，动画/过渡统一压到 1ms、只播一次。

## 实测

### 转场（390×844，CDP 读取 `main` 的 computed style）

| 场景 | animation | 时长 | 首帧 transform | 首帧 opacity |
| --- | --- | --- | --- | --- |
| 今日 → 卡片（标签） | h30-page-tab | 0.22s | none | 0.90 |
| 卡片 → 今日（标签） | h30-page-tab | 0.22s | none | 0.90 |
| 今日 → 卡片新建（进深） | h30-page-in | 0.22s | +12px | 0.88 |
| 卡片新建 → 卡片（返回） | h30-page-back | 0.22s | −12px | 0.88 |
| 字母 → 字母/ㄱ（进深） | h30-page-in | 0.22s | +12px | 0.88 |
| 字母/ㄱ → 字母（返回） | h30-page-back | 0.22s | −12px | 0.88 |
| 冷启动 | h30-page-first | 0.22s | 0 → 0 | 0.88 → 1 |

### 外壳复用

导航前后同一引用：`main` / `.tabbar` / `.topbar` / 进度条填充节点均 `true`；`aria-current` 全程只有 1 个；连点两个标签，两次 `animationName` 都是 `h30-page-tab`（会重放，不是只播一次）。

### 减少动效

`prefers-reduced-motion: reduce` 下：`animation-name=none`，`animation-duration=0s`，`.tab` 的 `transition-duration=0.001s`。

### 三档路由

390×844 / 320×720 / 1024×768 各 21 条路由：0 runtime error、`scrollWidth == clientWidth`（390/320/1024 全部相等）、0 低对比度、0 小触控目标。`today` 的 16 个 `quick` 与 `review` 的 3 个 `chip` 仍是审计脚本按 `innerText` 取名导致的误报，逐个取 `textContent` 均有文案。

### 构建与四包

- `npm run check`：387 卡 / 230 句 / 1015 条音频 / 缺失 0。
- `npm run test:srs`：387 卡 / 30 天 / 1644 次评分，Again 11.7%，成熟卡 291，平均间隔 36.3 天。
- Web 内核：2,057,604 bytes / SHA256 `5884448F92B1BF0311A2CFDB9D3F30E9D69FE0E0DFBFE7FEBB2387355B971870`。
- 完整 APK 144,720,442（versionCode 46 / 0.23.10，1,012 MP3 + 4 个 `libvosk.so`）；轻量 APK 19,141,070（0.23.10-novosk，0 Vosk）；setup 10,951,309；ZIP 9,462,755（1,015 项，1,012 MP3）。两包 zipalign / apksigner 通过；包内 `index.html` 均为 2,057,604 bytes。

## 边界

- Windows 壳仍是 Edge `--app` + `file://`；release 仍为 debug 签名。
- 未做 Android 真机逐条复跑与 TalkBack 实听；语音识别、跨机直传仍需现场验证。
- 组件内局部动效（卡片翻面、题型切换、口型）保留自己的节奏，不并入页面转场；它们不是“换页”，合进来反而会更花。
