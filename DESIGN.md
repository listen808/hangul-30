# DESIGN.md — 한글 30 设计系统

本文件面向实现者，说明视觉方向、token 归属与关键页面约束。品牌取舍见 `docs/brand-guidelines.md`；产品范围见 `PRODUCT.md`。

## 单一事实源

- 设计 token 只存在于 `app/web/styles.css` 的 canonical `:root`（约第 1091 行）。
- 不要新建第二套 `:root`，不要在 token 之外写十六进制色值；新增颜色先加语义 token，再引用。
- 页面模板：`app/web/index.template.html`；运行时页面由 `scripts/build-web.mjs` 注入字体并生成 `app/web/index.html`。
- 字体文件：`app/web/fonts/NotoSerifKR-h30.woff2`（OFL 1.1，许可见同目录 `OFL.txt`）。

## 视觉方向

「暖纸写字练习册」：纸底 `--bg`，墨色字 `--ink`，朱红只做笔锋与主操作（纸 70 / 墨 25 / 朱 5）；韩文用衬线，中文与界面数据用无衬线；卡片用 1px 线而不是重阴影分层。品牌主张见 `docs/brand-guidelines.md`：**一天一页，30 天开口。**

不做：纯白 SaaS 卡片墙、玻璃拟态、渐变主按钮、彩色图标、无限循环装饰动画。

## 品牌资产

- 规范与视觉总览：`docs/brand-guidelines.md`（v2.0）、`docs/brand-board.html`。
- 标识 / 印章 / 标记 / 30 格：`brand/*.svg`；`logo-lockup*.svg`、`seal-30.svg` 为文字转路径的自包含 SVG，由 `scripts/make-brand-svg.py` 生成。
- 应用页眉：`app/web/app.js` 品牌头模板 + `app/web/styles.css` `.brand`；结构为 `.brand > .mark > .word + .stamp + .brand-stroke`。favicon 源文件为 `app/web/favicon.svg`，构建时内联为 data URI 进 `index.html`。
- Android 图标与启动图：由 `scripts/make-icons.py` 生成到 `android/app/src/main/res/`；启动背景色 `values/ic_launcher_background.xml` 固定 `#F4EFE5`，不手改 PNG。
- 图标居中：ㅎ 标记以 128×128 设计画板对齐（左右 38/38、上 25 / 下 20，朱红短线作下划线视觉补偿）；`draw_mark()` 用 `x0 = cx − 64k、y0 = cy − 64k`，`brand/app-icon.svg` 用 `translate(76.8 76.8) scale(2.8)`，favicon 用 `translate(9.6 9.6) scale(.35)`；禁止按墨迹包围盒二次求中心。

## 布局

| 断点 | 结构 |
| --- | --- |
| ≤979px | 单列，左右 16px；底部 6 项导航，`--nav-h 68px`；播放条固定底部 |
| ≥980px | `#app` 三列 `168px minmax(0,760px) 168px`；左侧 148px 竖向导航；topbar 跨全宽；无底部导航；播放条 `bottom:24px` |
| ≤560px | 数字格 3 列 |
| ≤340px | 数字格 2 列 |

主列最大 760px；宽屏不把正文拉满，避免阅读行宽过长。安全区用 `env(safe-area-inset-*)`，Android 系统栏不改纸底色。

## 字体与字号

- `--font-ui`：中文/数字无衬线；`--font-kr`：韩文衬线。
- 字号 token：`--fs-title`（clamp 28–34px）、`--fs-section 19px`、`--fs-body 15px`、`--fs-copy 13px`、`--fs-caption 12px`、`--fs-micro 11px`。
- 韩文不使用合成斜体；不靠 letter-spacing 拉宽韩文（字标按品牌规范收紧 −0.04em）。

## 颜色与状态

语义 token 分组：

- 纸面：`--bg / --paper / --paper-2 / --paper-3 / --paper-hi / --soft`
- 墨色：`--ink / --ink-press / --muted / --muted-strong / --on-ink-muted / --on-solid`
- 线：`--line / --line-strong / --control-off`
- 品牌：`--accent / --accent-ink / --accent-wash`
- 状态：`--ok-* / --bad-* / --grade-* / --gold / --gold-strong / --danger / --blue`

规则：

- 正文对比度 ≥ 4.5:1；大字号 ≥ 3:1。
- 朱红实底按钮文字用 `--accent-ink`；深色实底按钮次级文字用 `--on-ink-muted`（对 `--ink` 10.6:1）。
- 热力图最高档用 `--gold-strong` 底 + `--on-solid` 字（4.88:1），不再用浅金配白字。
- 状态色只表达状态；错误/正确不靠颜色单独传达，必须同时有文字或图标。

## 组件约束

- 按钮：主按钮朱红实底；次按钮纸底 + 1px 线；最小高度 44px；按压 90ms。
- 卡片：`--paper` 底、1px `--line`、`--radius 14px`、`--panel-pad 16px`；不使用左侧 4px 彩色边条。
- 数字格：`--r-2` 圆角，右侧 24px 给箭头留位，数值 `white-space:nowrap`；词不拆行。
- 表单：每个输入有可见 label 或 `sr-only` label；错误就地显示；不用 placeholder 代替 label。
- Toast：单一持久 `#toast`，`role="status"`、`aria-live="polite"`、`aria-atomic="true"`；不要每次重建节点。
- 跳转链接：全局第一个可聚焦元素为「跳到主要内容」，`href="#main"`，`main` 有 `id="main" tabindex="-1"`。

## 动效

- 只用 `opacity` 与 `transform`；进度条用 `scaleX`，不用 `width`。
- 页面进入 180–220ms，按压 90ms，`--ease-out`。
- `prefers-reduced-motion: reduce` 下停止装饰动画与平滑滚动；状态变化仍要可读。
- 不做布局属性动画（width/height/top/left/margin）。

## 无障碍

- 每页一个 `h1`；标题层级不跳级。
- 图标按钮必须有 `aria-label`；播放例句按钮名称包含韩文句子。
- 键盘焦点可见；skip link 聚焦时出现在视口内。
- 触控目标 ≥ 44px；横向滚动条只用于场景 chip 等明确可横滑的组件。
- 语言切换/韩文朗读使用 `lang="ko"`。

## 验收

- `npm run build:web` 通过；`app/web/index.html` 无 `__H30_FONT_B64__` 占位符。
- 390 / 320 / 1024 三档 21 路由无横向溢出、无 runtime error、对比度 0 命中、触控目标无命中（skip link 除外）。
- 宽屏左侧导航可见、底部导航隐藏；短页面不被播放条遮挡。
- `prefers-reduced-motion` 下无进度条位移动画。

## 主色登记

- 朱红 `--accent: #B23A2A`（品牌主张与主操作专用），纸 `#F4EFE5`、墨 `#211F1A`，见 `brand/brand-tokens.json`。
- 已登记进 `../../standards/docs/design/repos.json`；改色需同步 brand-tokens、样式 token 与该表。

## 门禁

```powershell
npm run build        # 内容数据校验
npm run build:web    # 生成 app/web/index.html（模板 + 字体注入）
node --check app/web/app.js
node ../standards/scripts/check-native.mjs --repo=hangul-30 --gate=0   # 或仓内 scripts/check-native.mjs --gate=0
```

## 豁免表

| 位置 | 内容 | 理由 |
|---|---|---|
| `app/web/index.html` | 生成的单文件产物（内联压缩第三方代码） | 由 `index.template.html` + `scripts/build-web.mjs` 生成，源码门禁以模板 / `app.js` / `styles.css` 为准；产物里的压缩行由扫描器超长行规则跳过 |
| `app/web/fonts/*.woff2`、`OFL.txt` | 字体与许可 | OFL 1.1 资产，非样式代码 |
| `brand/*.svg` 文字转路径 | 标识自包含 SVG | 转路径是发布要求（不依赖字体），不回退为可编辑文本 |

## 0.38.0 开源发布与品牌资产 v2.1（2026-12-29）

- **品牌单一事实源**：`brand/brand-tokens.json`（色板、主张、字体、母题、资产路径）；视觉规范 `docs/brand-guidelines.md` v2.1 与 `brand/README.md`；品牌手册 `docs/brand-board.html`。
- **色板增补**：深底反白短横用 `accent-reverse: #D95C45`；其余沿用 `bg #F4EFE5`、`paper #FFFDF7`、`ink #211F1A`、`accent #B23A2A`。
- **标识变体**：横版与上下组合各有全彩 / 单色 / 深底反白三版；独立物料四周留白 ≥ 印章宽度一半；深底使用 `logo-*-reverse.svg`，不改印章形状。
- **应用与渠道图标**：`app/web/` 放 `favicon.ico`、`favicon-32.png`、`apple-touch-icon.png`（180）、`icon-192.png`；Windows 安装器、卸载项与快捷方式统一用 `brand/exports/app-icon.ico`（复制为 `app.ico`）；GitHub 头像用 `github-avatar.png`（满版纸底），社交预览用 `github-social-preview.png`（1280×640），README 头图用 `readme-hero.png`（1600×600）。
- **重新生成顺序**：`python scripts/make-brand-svg.py` → `python scripts/export-brand-assets.py`；Android 资源另跑 `python scripts/make-icons.py`；改动后重截 `docs/brand-board*.png` 与 `docs/screenshots/`。
- **开源边界**：MIT 代码许可；本地受限音频（torikorean 字母音、Edge TTS 占位音）不入库、不随 Release 分发；公开构建不要求音频存在，发行前用 `python scripts/audit-audio-license.py` 检查。
