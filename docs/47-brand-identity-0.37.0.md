# 0.37.0 品牌识别系统 v2.0：从「暖纸练习册」到可复用品牌资产

> 2026-12-29 · 个人非商用项目 · 对标学习 `torikorean.com`（兔莉韩语），只借鉴产品定位与设计思路，不搬运其角色、插画、文案或界面素材。

## 一、研究判断

对标 `torikorean.com` 与语言学习品类后，看到三条拥挤的主路线：

1. **造世界**：3D 毛绒角色、紫色童话小镇、90 天日记剧情，用情感陪伴占位；
2. **造游戏**：连续打卡、多色奖章、宝箱、排行榜；
3. **造承诺**：30 天流利、AI 陪聊、海量课程。

本项目不跟随这三条路。`한글 30` 的差异化位置是 **「30 天离线韩文练习册」**：安静、克制、可完成；品牌感来自暖纸、韩文衬线、朱红「30」日印、朱批短线与 30 格稿纸，不依赖吉祥物或场景插画。品牌主张定为：

- 中文：**一天一页，30 天开口。**
- 韩文辅线：**하루 한 장, 30일의 한글.**
- 承诺边界：**30 天能读、能开口，不承诺流利。**

色彩比例固定为 **纸 70 / 墨 25 / 朱 5**；语气像练习册边上的批注，不卖萌、不说教、不催打卡。

## 二、品牌资产

新增 `brand/` 目录，全部为可独立使用的 SVG：

| 资产 | 说明 |
| --- | --- |
| `brand/logo-lockup.svg` | 主横版标识：`한글` 衬线字标 + 朱红「30」方印（−2°、内细线）+ 朱批短线；文字已转路径，不依赖系统字体 |
| `brand/logo-lockup-ink.svg` | 单色版：墨色字标 + 墨色方印（30 与内圈纸色镂空）+ 墨色短线 |
| `brand/seal-30.svg` | 独立的「30」日印，64×64 |
| `brand/mark-hangul30.svg` | 图形标记：几何 ㅎ + 朱红短线（128×128） |
| `brand/app-icon.svg` | 应用图标：暖纸圆角方底 + 内细线 + ㅎ（512×512） |
| `brand/day-grid-30.svg` | 30 格稿纸母题：5×6，前 29 格墨线、最后一格朱红（200×238） |

配套文档：

- `docs/brand-board.html`：品牌识别手册（8 章：研究判断 / 标识系统 / 色彩 / 字体 / 图形母题 / 应用 / 语气边界 / 规范摘要），封面与内页均为纸面版式，加载本地 `NotoSerifKR-h30.woff2`。
- `docs/brand-guidelines.md`：升级到 **v2.0**，重写定位、标识构造与变体、印章/短线/30 格规则、色彩比例、字体与数字、应用页眉/favicon/启动骨架/Android 图标/启动图、语气对照、单一事实源与交付清单。
- `DESIGN.md`：新增「品牌资产」章节，修正沿用的版心/字号/内边距口径（16px、clamp 28–34px、`--panel-pad 16px`）。

标识资产由脚本生成并可复现：

- `scripts/make-brand-svg.py`：从内置 Noto Serif KR 子集按 wght 600/700 实例化并转路径，生成 `logo-lockup*.svg` 与 `seal-30.svg`；标识不再依赖系统 Georgia 或外部字体。
- `scripts/make-icons.py`：用 Pillow + 同一字体子集绘制 Android 图标与启动图，同时生成 `ui-shots/brand-preview/` 本地验收预览。

## 三、落地到应用

### 1. Web / 应用页眉

- `app/web/app.js` 品牌头改为 `.brand > .mark > .word + .stamp + .brand-stroke`。
- `app/web/styles.css`：字标 21px / 600，日印 22×22px、圆角 3px、内嵌 1px 纸色细线、−2°、落印 1px 阴影；右侧短线 14×2px；`.sub` 在顶栏仍隐藏；≤370px 降为 19px / 20px / 12×2px；带返回键时左侧留白 64px（原 60px，避免 320 宽下贴住返回键）。
- 启动骨架 `.boot-shell .boot-brand` 同步为 28px 字标 + 27px 日印 + 18×2.5px 短线。
- `app/web/favicon.svg`：64 视图暖纸圆角方底 + ㅎ；`index.template.html` 使用 `__FAVICON_B64__` 占位符，`scripts/build-web.mjs` 构建时内联为 data URI，`file://` 打开、Windows 包与 APK 单文件内核均无额外请求、无丢失（实测 `requestfailed` 0）。

### 2. Android 图标与启动图

- **传统图标** `ic_launcher.png`：暖纸圆角 22% 方底 + 3.125% 内缩细线 + 70% 画布 ㅎ 标记。
- **圆形图标** `ic_launcher_round.png`：圆形纸底 + 内细线 + 同一标记。
- **自适应前景** `ic_launcher_foreground.png`：透明底，仅 ㅎ + 朱红短线（86% 画布、透明圈孔）；`values/ic_launcher_background.xml` 改为 `#F4EFE5`。
- **11 张启动图**：竖屏 5 张（320×480 → 1280×1920）垂直居中排列「ㅎ → 字标 → 承诺句 → 30 格」；横屏 5 张（480×320 → 1920×1280）+ `drawable/splash.png` 采用「左侧标记 + 右侧字标/承诺句/30 格」；纸底 `#F4EFE5`，无英文副标。
- `scripts/release.ps1` 的 Windows 载荷同步复制 `favicon.svg`（与内联 favicon 双保险）。
- **0.37.1 修订**：图标统一以 128×128 设计画板居中（`draw_mark` 原按 67/66.5 求墨迹中心导致横向左偏 3 格；`app-icon.svg` 原 `translate(76 74)` 不居中），修正记录见 `docs/48-icon-centering-0.37.1.md`。

## 四、验证

- 品牌手册 `oil-ui` shoot.mjs：1440×900、1440×900 全页、390×844 三档截图通过；无控制台错误、无横向溢出、无坏图；上一轮的对比度低、10px 以下小字、嵌套框过多均已清零，页码统一为 01/08–08/08。
- 应用页眉实测：1280 / 390 / 320 宽均无横向溢出或 pageerror；320 宽带返回键时品牌 x=64、返回键 right=56（8px 间距）；`document.fonts.check('16px "Hangul Serif"')` 为 `true`；favicon 0 失败请求。
- 构建与内容：`node --check app/web/app.js`、`npm run check`、`npm run build:web`、`npm run test:srs` 全部通过。
- 交互回归：`npm run verify:interaction` **153 / 153 通过**（桌面 + 手机）。
- 打包：`pwsh -File scripts/release.ps1 -Version 0.37.0` 成功；`apksigner verify` 通过，两版 APK 内置 `assets/public/index.html` 与源文件 SHA256 一致；`assets/public/favicon.svg` 存在。
- 说明：未派独立子 Agent 做品牌评审；本机无 Android 真机 / 模拟器，未做真机系统栏与启动图实机走查，仅用生成的 PNG 预览与 Android 构建校验。

## 五、版本与产物

- 版本：`0.37.0` / Android `versionCode 67`；同步 `package.json`、`package-lock.json`、`android/app/build.gradle`、`installer/hangul30.iss`、`app/web/app.js` `.h30`。
- Web 内核：`app/web/index.html` 2,853,746 bytes / `9cab7c59f57ea7f7ccd09ffecbbdd2d371caf7ce9054f244bf432580a5acd904`。
- 四包（`dist/`，SHA256 见 `dist/SHA256SUMS-0.37.0.txt`）：

| 文件 | 字节 | SHA256 |
| --- | ---: | --- |
| `Hangul30-0.37.0-android-lite.apk` | 37,059,952 | `318549cc44c67f081cdfa4daa0578bca8a9b6e4de27d6f25f1d3ea6864e25a15` |
| `Hangul30-0.37.0-android-with-vosk.apk` | 162,639,648 | `16268209eec70bb6a12cb3dbaa640391ebd608e51ea7d022708558e039d0f1fe` |
| `Hangul30-0.37.0-windows-portable.zip` | 22,028,098 | `2690eb8b93f8e8d40b92a3187f808807bfb67f6390ff1c430dbd060154990029` |
| `Hangul30-0.37.0-windows-setup.exe` | 21,631,623 | `6d47d62a7328c60fc2ed2639c83e6ecc049daad84c7fd418b521203ac57e9223` |

## 六、交付与后续

- 品牌手册：`docs/brand-board.html`（可直接浏览器打开评审）。
- 品牌规范：`docs/brand-guidelines.md` v2.0；实现约束：`DESIGN.md`。
- 可复用资产：`brand/*.svg`；Android 资源：`android/app/src/main/res/`。
- 后续若新增韩文品牌文案或字标字符，需重新执行 `python scripts/make-brand-svg.py` 与 `python scripts/make-icons.py`；新增韩文学习内容则同步更新 `NotoSerifKR-h30.woff2` 子集。

---

## 七、0.38.0 品牌资产 v2.1 增补（2026-12-29）

- **SVG 套件（13 个）**：横版 `logo-lockup` / `-ink` / `-reverse`、上下组合 `logo-stacked` / `-ink` / `-reverse`、`mark-hangul30` / `-reverse`、`seal-30`、`app-icon`、`day-grid-30` 等；深底朱红短线用 `#D95C45`。
- **导出资产（`brand/exports/`，26 个）**：应用图标 16–1024 PNG、圆形 256/512、`app-icon.ico`、`favicon.ico`、`favicon-16/32/48.png`、`apple-touch-icon.png`（180）、`github-avatar.png`（1024）、`github-social-preview.png`（1280×640）、`readme-hero.png`（1600×600）、`logo-lockup.png` / `-ink` / `-reverse`（1600 宽透明）、`brand-mark-1024/512/256.png`。
- **规范与索引**：`docs/brand-guidelines.md` 升至 v2.1；`docs/brand-board.html` 升至 v2.1（新增上下组合、深底反白规范、GitHub 头像与社交预览展示）；新增 `brand/README.md`、`brand/brand-tokens.json`、`TRADEMARK.md`。
- **应用与发布**：`app/web/` 新增 `favicon.ico` / `favicon-32.png` / `apple-touch-icon.png` / `icon-192.png` 并在模板引用；`installer/hangul30.iss` 统一使用 `app.ico`；`scripts/release.ps1` 复制 `app.ico` 与图标位图到 Windows 载荷；`brand/exports/app-icon.ico` 由 `python scripts/export-brand-assets.py` 生成。