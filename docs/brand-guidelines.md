# 한글 30 品牌指南 · v2.1

> 更新：2026-12-29 · 适用于 0.38.0 及之后的 Web / Windows / Android 界面、图标、启动图、文档、开源仓库与打包物料。
> 视觉总览见 `docs/brand-board.html`；完整资产索引见 `brand/README.md`；机器可读变量见 `brand/brand-tokens.json`；颜色、圆角、间距、触控等实现值以 `app/web/styles.css` 的 canonical `:root` 为唯一事实源，本文件只定义品牌取舍，不复制一套容易漂移的 token 值。
>
> **v2.1 变更（0.38.0）**：补充英文品牌名与英文主张；新增上下组合、深底反白标识与反白标记；新增完整 PNG/ICO 导出、GitHub 头像/社交预览/README 头图、Windows 安装器图标与网页 touch icon 规范；补充开源仓库与品牌许可边界。

## 1. 研究判断与定位

### 1.1 品类观察

2026-12 对标 `torikorean.com`（兔莉韩语）并横向观察语言学习产品，常见做法集中在三类：

- **造世界**：3D 毛绒角色、紫色童话小镇、90 天日记剧情，用「陪伴」占据情感位置；
- **造游戏**：连续打卡、多色奖章、宝箱、排行榜，用即时反馈推动留存；
- **造承诺**：30 天流利、AI 陪聊、海量课程，用结果承诺降低决策成本。

这些方向都有效，但拥挤且昂贵。相较之下，成年自学者真正缺的常常不是更多内容，而是一张**安静、有序、每天能写完的纸**。

### 1.2 品牌定位

**30 天离线韩文练习册。** 不进入「可爱吉祥物 + 游戏世界」赛道，也不做角色脸与场景插画。品牌感来自暖纸、韩文衬线、朱红印章与批改痕迹。

| 维度 | 한글 30 的选择 |
| --- | --- |
| 定位 | 30 天离线韩文练习册：一天一页，写完就翻页 |
| 承诺 | 30 天能读、能开口；不承诺流利 |
| 性格 | 安静、克制、有笔锋；像练习册边上的批注 |
| 情感载体 | 纸张、字体、印章与批改痕迹，不依赖吉祥物 |
| 记忆资产 | 韩文衬线字标「한글」、朱红「30」日印、ㅎ + 朱笔短线、30 格稿纸 |
| 时间结构 | 30 天 / 每天 45–60 分钟；每天一页，不做无限滚动式内容墙 |

### 1.3 品牌一句话

- 中文名称：**한글 30**（中文语境可写「한글 30 韩文练习册」；不写成「Hangul30 韩语」或「韩语30天」）
- 英文名称：**Hangul 30**（`hangul-30` 仅作仓库/包名与命令行标识）
- 中文主张：**一天一页，30 天开口。**
- 韩文辅线：**하루 한 장, 30일의 한글.**
- 英文主张：**One page a day. Speak in 30.**
- 英文定位：**A 30-day offline Korean workbook**
- 英文承诺边界：**Read and speak in 30 days — not fluency.**
- 长句说明（用于 README、关于页）：一个人、30 天，把韩文字母读到条件反射，再开口。不是考试课，不是词库，也不是打卡游戏。

## 2. 标识系统

### 2.1 构成

| 元件 | 规则 | 资产 |
| --- | --- | --- |
| 字标「한글」 | 韩文衬线，字距收紧；不用无衬线、不用合成斜体 | `brand/logo-lockup.svg` |
| 「30」日印 | 朱红方印，微旋 −2°，内嵌一圈纸色细线；「30」为韩文衬线 700，不做圆角胶囊、不改进度条 | `brand/seal-30.svg` |
| 朱批短线 | 位于日印右侧，是句号也是笔锋；长度不超过印章边长，两端圆头，不画箭头、不发光 | 标识组合内 |
| 图形标记 | 几何「ㅎ」：短竖、横、圈、朱红短线；不加圆底、不加描边、不加投影 | `brand/mark-hangul30.svg` |
| 应用图标 | 暖纸圆角方底 + 内细线 + ㅎ；小尺寸仍可识别 | `brand/app-icon.svg` |
| 30 格稿纸 | 5×6 共 30 格，前 29 格墨线，最后一格朱红 | `brand/day-grid-30.svg` |

主标识的比例基准为 68px 字标：日印 60×60（圆角约 11%，旋转 −2°，内框内缩 4.2、圆角 4.2、1.3 细线、纸色 55% 透明度），字标墨迹到日印留 21，日印到短线留 22，短线 50×5、圆端。所有比例都按字号等比缩放；不要凭感觉改间距。

### 2.2 组合与变体

- **全彩横版（默认）**：墨色字标 + 朱红日印 + 朱红短线；用于暖纸底、`--paper` 卡片底、白色文档底。资产：`brand/logo-lockup.svg`。
- **单色版**：用于单色印刷、盖章、雕刻、低色数场景。字标、印章、短线全部为墨色；印章填充墨色，数字「30」与内圈用纸色镂空。资产：`brand/logo-lockup-ink.svg`。
- **深底反白版**：只用于封面、启动页、海报、深色社交卡等深色纸张。纸色字标 + 纸色印章（印内「30」为墨色）+ 深底朱红 `#D95C45` 短线；不要把原朱红 `#B23A2A` 或反白字标直接放在浅底上。资产：`brand/logo-lockup-reverse.svg`。
- **上下组合标识**：ㅎ 标记在上、横版字标在下，用于 GitHub 头像、竖版封面、贴纸与周边；含全彩/单色/反白三版：`brand/logo-stacked.svg`、`logo-stacked-ink.svg`、`logo-stacked-reverse.svg`。
- **仅图形标记**：用于 favicon、应用图标、自适应图标前景、加载、水印与极小尺寸；不加第二行英文副标。含反白版 `brand/mark-hangul30-reverse.svg`。
- **仅「30」日印**：用于封面角标、结营证书、徽章、章节完成章；不得当作真实学习进度百分比使用。资产：`brand/seal-30.svg`。
- **导出位图**：`brand/exports/` 提供应用图标 16–1024、圆形图标、`app-icon.ico`、`favicon` 系列、`apple-touch-icon.png`、`github-avatar.png`、`github-social-preview.png`、`readme-hero.png` 与透明横版/标记 PNG；由 `scripts/export-brand-assets.py` 生成，不手改。

### 2.3 留白、最小尺寸与禁用

- 独立物料的标识四周留白不少于**一个 30 印章宽度的一半**（按基准 60 单位即约 30 单位）；应用页眉受布局约束保留 ≥ 8px 呼吸空间，不贴边裁切。图形标记以 128×128 设计画板为对齐基准（左右 38/38、上 25 / 下 20），图标与 favicon 居中整块画板，禁止按墨迹包围盒二次求中心。
- 应用内页眉使用 20–22px 字标（当前 21px，≤370 宽为 19px）；横版标识屏幕最小高度 20px，独立物料横版最小宽度 ≥ 180px，标记 ≥ 24px，日印 ≥ 20px；小于 16px 时改用图形标记。
- 页眉只有一个主标识位，不重复放第二个 Logo，不把口号塞进页眉。
- 禁止：拉伸、改色、加渐变、加立体投影、加动物吉祥物、把方印改成圆角胶囊/圆形头像、把短线拉长成进度条、用无衬线重打「한글」、把「30」换字体。
- 印章允许 1px 纸面落印阴影；其余标识元素不加阴影。

### 2.4 源码与资产

- 字标与印章的 SVG 均为**文字转路径**的自包含文件，不依赖系统字体；由 `scripts/make-brand-svg.py` 从 `app/web/fonts/NotoSerifKR-h30.woff2` 生成横版/上下组合/反白/单色与标记，不要手改路径。
- 应用页眉实现位于 `app/web/app.js` 的品牌头模板与 `app/web/styles.css` 的 `.brand` 规则；启动骨架在 `app/web/index.template.html` 与 `.boot-shell`。
- 图标与启动图由 `scripts/make-icons.py` 生成；网页图标为 `app/web/favicon.svg`、`favicon.ico`、`favicon-32.png`、`apple-touch-icon.png` 与 `icon-192.png`（由 `brand/exports/` 复制，随 `app/web/` 一起打包）。
- 品牌位图导出由 `scripts/export-brand-assets.py` 生成到 `brand/exports/`；详细文件清单见 `brand/README.md`。字标轮廓部分来自 Noto Serif KR（OFL 1.1），详见 `THIRD_PARTY_NOTICES.md`。

## 3. 色彩系统

比例原则：**纸 70 / 墨 25 / 朱 5**。朱红是批改笔，不是装饰灯；一页最多一个朱红实底主按钮，不做大面积朱红背景。

| 角色 | Token | 值 | 用法 |
| --- | --- | --- | --- |
| 纸底 | `--bg` | `#F4EFE5` | 页面、窗口、启动图底色；`theme-color`、Android 启动背景同值 |
| 卡片纸 | `--paper` | `#FFFDF7` | 卡片、面板、输入框 |
| 纸面层次 | `--paper-2 / --paper-3 / --paper-hi` | 见 `:root` | 纸面分区与浅底；不要另造暖灰 |
| 墨色 | `--ink` | `#211F1A` | 正文、标题；绝不用纯黑 `#000` |
| 次级墨 | `--muted` | `#6B6356` | 说明、元信息、承诺句辅助文字 |
| 朱红 | `--accent` | `#B23A2A` | 主操作、选中、日印、朱批短线；状态色之外唯一的强调色 |
| 反白朱红 | `accent-reverse` | `#D95C45` | 仅深底反白标识与深色社交卡上的短线；提升深墨底上的可辨性，不用于浅底正文/按钮 |
| 金褐 | `--gold-strong` | `#966827` | 热力图最高档等需要深金底的成就信息 |
| 松绿 | `--green` | `#2F6853` | 正确、完成、达标 |
| 靛蓝 | `--blue` | `#334C80` | 「简单」评级、冷色提示 |
| 警示红 | `--danger` | `#9E3B2B` | 错误、删除、危险操作；与品牌朱红分角色使用 |

- 朱红实底按钮上的文字用 `--accent-ink`（白）；日印内文字用纸白 `#FFFDF7`，不用纯白。
- 状态色只表达状态：正确/错误/完成必须同时有文字或图标，不单靠颜色；金色只用于热力/成就，不做正文色。
- 正文与背景对比度 ≥ 4.5:1，大字号 ≥ 3:1；选中项副标题、禁用态、浅色说明都要按此复核。

## 4. 字体

- **韩文**：`--font-kr` → 内联 `Hangul Serif`（Noto Serif KR 子集，可变字重 200–900），回退 Nanum Myeongjo / Batang / Apple SD Gothic Neo / Malgun Gothic。韩文必须用衬线；字标 600，日印数字 700，正文 500–600，行内不拆词（`word-break: keep-all`）。
- **中文与界面**：`--font-ui` → Noto Sans SC / PingFang SC / Microsoft YaHei / Segoe UI / 系统无衬线。中文与韩文并置时字号相同、基线对齐，不靠加粗制造层级。
- **数字**：交互计数、进度、表格用等宽数字（`font-variant-numeric: tabular-nums`），避免跳动；封面、章节号、日号等编辑性大数字可用韩文衬线数字。品牌印章与标识中的「30」固定用韩文衬线 700，不使用系统 Georgia。
- **字号**：中文正文 15px，说明 13px，辅助字 ≥ 11px；移动端主标题 `--fs-title`；不在关键内容上使用 10px 以下文字。
- **子集维护**：`app/web/fonts/NotoSerifKR-h30.woff2` 是静态子集，只覆盖当前内容实际用到的韩文与数字。新增韩文内容后必须重新生成子集，否则缺字会回退系统字体；`document.fonts.check('16px "Hangul Serif"')` 必须为真。许可为 SIL OFL 1.1，见 `app/web/fonts/OFL.txt` 与 `THIRD_PARTY_NOTICES.md`。

## 5. 30 格稿纸母题

- **结构**：5 列 × 6 行 = 30 格，圆角方格；前 29 格为低对比墨线，最后一格填朱红。它代表「第 30 天写完最后一格」，不是 29/30 的进度条。
- **允许的位置**：封面、启动页底部、结营/证书、贴纸、品牌手册装饰；启动图里放在承诺句下方，低透明度，不抢字标。
- **禁止**：用在任务进度、统计卡片、答题正确率、每日打卡条上；不要按真实完成数动态填色；不要改成 7×4、10×3 等其他格数。
- **配套符号**：朱批短线只做句号/笔锋/重点；日印只做完成与落款，不叠成多枚徽章墙。

## 6. 应用规范

### 6.1 应用页眉

- 结构：`한글` 字标 + 朱红日印 `30` + 朱批短线；DOM 为 `.brand > .mark > .word + .stamp + .brand-stroke`。
- 尺寸：字标 21px / 600–650；日印 22×22px、圆角 3px、内嵌 1px 纸色细线、−2°；短线 14×2px，与日印间距 6px。≤370px 宽时降为 19px / 20px / 12×2px。
- `.sub` 顶栏副标自 0.40.0 起为 `FULL COURSE · 全阶段`（窄屏隐藏，不占位置）；品牌字标保留 `한글` + 朱红“30”日印，“30”作为入门主线起点符号，产品定位为全阶段离线韩语学习系统，不再以 30 天为总期限；页眉保持纸色半透明底与细分隔线，不加彩色底板。
- 顶栏有返回键时仍只显示一个品牌标识；不额外插入第二个 Logo 或宣传语。

### 6.2 Favicon 与启动骨架

- `app/web/favicon.svg`：64 视图，暖纸圆角方底 + 内细线 + ㅎ 与朱红短线；在 16px 仍需辨认出「横、圈、红线」。
- 位图图标：`favicon.ico`（16–256 多尺寸）、`favicon-32.png`、`apple-touch-icon.png`（180×180 满版纸底）、`icon-192.png`；均在 `app/web/` 根目录，并随 Windows 安装包 `dist/windows/` 一并复制。
- `app/web/index.template.html` 使用占位符 `__FAVICON_B64__`，`scripts/build-web.mjs` 构建时把 `app/web/favicon.svg` 内联为 data URI；同时以相对链接引用 `favicon-32.png`、`favicon.ico`、`apple-touch-icon.png`。这样 `file://` 双击、Windows 安装包与 APK 的单文件内核不会丢主图标；移动端添加到主屏时使用 180 图标。
- 启动骨架 `.boot-shell` 使用同一横版锁定：28px 字标 + 27px 日印 + 18×2.5px 短线，纸底不变。

### 6.3 Android 图标

- **居中规则**：ㅎ 标记统一以 128×128 设计画板居中，不按墨迹包围盒重新求中心。画板内水平留白 38/38 对称；上留白 25、下留白 20，2.5 格下移用于补偿朱红短线作为下划线的视觉重量。SVG 应用图标用 `translate(76.8 76.8) scale(2.8)`，favicon 用 `translate(9.6 9.6) scale(.35)`；Android 图标、自适应前景与启动图由 `scripts/make-icons.py` 的 `draw_mark()` 按 `x0 = cx − 64k、y0 = cy − 64k` 绘制（512 预览实测左右留白 183/183，上 147 / 下 133）。
- **传统图标** `ic_launcher.png`：暖纸圆角方底，圆角 22%；内缩 3.125% 的 1px 墨色 8% 细线；ㅎ + 红线标记占画布 70%，按上述规则居中。
- **圆形图标** `ic_launcher_round.png`：圆形纸底 + 同比例内细线 + 同一标记。
- **自适应前景** `ic_launcher_foreground.png`：透明底，仅墨色 ㅎ 与朱红短线，占画布 86%，落在 66dp 安全区内；`values/ic_launcher_background.xml` 固定为 `#F4EFE5`。
- 图标内不放「한글」全文、不放英文副标、不放口号与 30 格；图形标记与启动页保持同一套几何。

### 6.4 启动图

- 固定组成：**ㅎ 标记 → 横版字标（한글 + 30 日印 + 短线）→ 承诺句「一天一页，30 天开口。」→ 30 格稿纸**；背景始终为暖纸 `#F4EFE5`。
- **竖屏**（320×480 → 1280×1920）：垂直居中排列，标记 → 字标 → 承诺 → 30 格，格子在底部低透明度。
- **横屏**（480×320 → 1920×1280）：左侧标记，右侧字标、承诺与 30 格；元素顺序不变，只改构图比例。
- 不出现英文副标、加载百分比、版权小字、渐变或吉祥物；承诺句使用中文无衬线，字号在各密度下不小于 15px。
- 生成脚本：`python scripts/make-icons.py`（会同时重生成 `mipmap-*` 图标、`drawable*/splash.png` 与 `values/ic_launcher_background.xml`）。本地验收图输出到 `ui-shots/brand-preview/`（已忽略，不入库）。

### 6.5 文档、打包与渠道

| 渠道 | 必须一致 |
| --- | --- |
| Web / Windows | 纸底色、衬线韩文、页眉锁定、朱红主操作、左侧导航（宽屏） |
| Windows 安装包 / 快捷方式 | `SetupIconFile` 与 `[Icons] IconFilename` 统一指向 `app-icon.ico`（复制为 `{app}\app.ico`）；卸载入口 `UninstallDisplayIcon` 同图标；不使用 Edge 默认图标 |
| Android | 同一套页面与纸底色；图标/启动图使用 6.3、6.4 规范；系统栏不改成黑底 |
| 品牌手册 / 文档 | 使用 `brand/` 资产与同一套纸/墨/朱；不另造第二套品牌色或第二套 Logo 字体 |
| 开源仓库（GitHub） | 头像用 `brand/exports/github-avatar.png`（满版纸底，适配圆形裁切）；社交预览用 `github-social-preview.png`（1280×640）；README 首屏用 `readme-hero.png`（1600×600）；徽章配色取纸/墨/朱/松绿/靛蓝，不引入第二种强调色 |
| README / 发行包 | 版本、包名、验收口径与 `package.json` 一致；截图/封面套用本指南；公开仓库写明 LICENSE / THIRD_PARTY_NOTICES / TRADEMARK 口径 |

### 6.6 开源发布与社交图

- **GitHub 头像**：`brand/exports/github-avatar.png`（1024×1024，满版纸底，无透明圆角，ㅎ 标记居中；GitHub 会自动裁成圆形，安全区内不裁到横/圈/红线）。不要直接上传圆角方形应用图标，避免圆形裁切后出现白角。
- **GitHub 社交预览 / Open Graph**：`github-social-preview.png`（1280×640）：暖纸底 + 细边框；左侧字标锁定 + 中文主张 + 英文主张；右侧 ㅎ 标记 + 30 格稿纸；底部仓库地址、MIT License、40 音 / 30 天。左对齐版心、四周留白 ≥ 36px；不放二维码、人物或复杂渐变。
- **README 头图**：`readme-hero.png`（1600×600），与社交卡同一构图语言，左字标 + 主张，右 ㅎ + 30 格；底部列出核心规格（40 音 · 30 天 · 387 张卡 · 完全离线）。
- **英文物料**：名称 `Hangul 30`；定位 `A 30-day offline Korean workbook`；主张 `One page a day. Speak in 30.`；承诺边界 `Read and speak in 30 days — not fluency.`。中英混排时中文主张在上、英文主张在下，英文使用无衬线，不与韩文字标争主位。
- **开源许可**：原创代码、内容、文档与品牌资产采用 MIT；字体（OFL 1.1）、Vosk（Apache-2.0）、CC0 素材与未授权音频边界见 `THIRD_PARTY_NOTICES.md`，名称与标识政策见 `TRADEMARK.md`。

## 7. 语气与边界

像练习册边上的批注：第二人称、短句、动词开头，说清「今天做什么、做多久、做完得到什么」。不卖萌、不说教、不催打卡、不承诺流利。

| 这样说 | 不这样说 |
| --- | --- |
| 一天一页，30 天开口。 | 30 天流利说韩语！ |
| 先读 3 个字母，再拼一个词。 | 开启你的韩语学习之旅～ |
| 这题没选对，看看提示再试一次。 | 哎呀答错啦！ |
| 卡片指 SRS 记忆卡；界面容器叫面板/条目。 | 把「卡片」同时当 UI 卡片和记忆卡。 |
| 你已连续 6 天，今天 10 分钟就够。 | 再不学就要掉段位了哦！ |

- 不承诺「流利」「速成」「几天开口说」；固定承诺为「30 天能读、能开口」。
- 错误提示 = 发生了什么 + 下一步；空态给一个可执行动作；不使用责备或幼儿园语气。
- 术语统一：字母 / 音变 / 场景句 / 跟读 / 拼读自测 / 结营综合测试；「卡片」专指 SRS 记忆卡；品牌名写「한글 30」，不写成「Hangul30 韩语」或「韩语30天」。

## 8. 单一事实源与维护

| 内容 | 唯一来源 | 说明 |
| --- | --- | --- |
| 颜色 / 圆角 / 间距 / 触控 / 动效 token | `app/web/styles.css` `:root` | 页面只用 `var(...)`，不硬编码新色 |
| 品牌取舍、标识、语气、检查清单 | `docs/brand-guidelines.md`（本文件） | 修改品牌规则先改这里 |
| 视觉总览与示例 | `docs/brand-board.html` | 供评审与交接，不代替实现 |
| 标识 / 印章 / 标记 / 30 格 SVG | `brand/*.svg` | `logo-lockup*.svg`、`logo-stacked*.svg`、`mark-hangul30*.svg`、`seal-30.svg` 由 `scripts/make-brand-svg.py` 生成 |
| 位图/ICO 导出与社媒图 | `brand/exports/` | 由 `scripts/export-brand-assets.py` 生成；应用图标部分与 `scripts/make-icons.py` 共用几何 |
| 设计变量（供外部/文档） | `brand/brand-tokens.json` | 与 `app/web/styles.css :root` 保持一致；品牌资产索引见 `brand/README.md` |
| 应用页眉与 favicon | `app/web/app.js`、`app/web/styles.css`、`app/web/favicon.svg`、`app/web/favicon.ico` 等、`app/web/index.template.html` | 改完必须 `npm run build:web` 重建 `app/web/index.html` |
| Android 图标 / 启动图 / 启动背景色 | `scripts/make-icons.py` → `android/app/src/main/res/` | 不直接手改 PNG |
| Windows 安装器图标 | `installer/hangul30.iss` + `brand/exports/app-icon.ico` | `scripts/release.ps1` 复制为 `dist/windows/app.ico` |
| 设计实现约束 | `DESIGN.md` | 面向实现者，品牌口径以本文件为准 |

字体或标识比例变化时，依次运行：`python scripts/make-brand-svg.py` → `python scripts/export-brand-assets.py` → `python scripts/make-icons.py` → 重新截取品牌手册与页面核对。

## 9. 交付前检查清单

- [ ] 韩文使用衬线且未回退系统字体：`document.fonts.check('16px "Hangul Serif"')` 为真
- [ ] 页眉只有一个主标识：`한글` + `30` 方印 + 短线；小屏无挤压、无溢出
- [ ] 标识、印章、短线、30 格未出现禁用用法（拉伸、胶囊、进度条、吉祥物、渐变）
- [ ] 页面朱红实底主按钮不超过 1 个；纸/墨/朱比例仍成立
- [ ] 正文对比度 ≥ 4.5:1；大字号 ≥ 3:1；辅助文字 ≥ 11px
- [ ] 触控目标 ≥ 44×44；390 / 320 / 1024 宽无横向溢出
- [ ] favicon 在 16px 仍可辨认；`index.html` 已内联 SVG favicon，且引用 `favicon.ico` / `favicon-32.png` / `apple-touch-icon.png` 与 `file://` 打开无额外请求、无控制台错误
- [ ] `brand/exports/` 的 PNG/ICO 与 SVG 源同步重生成；GitHub 头像/社交预览/README 头图无裁切、无缺字、无重叠
- [ ] Windows 安装器与快捷方式显示 `app.ico`，不使用 Edge 默认图标
- [ ] Android 传统/圆形/自适应图标与全部 `splash.png` 已由脚本重生成，背景色为 `#F4EFE5`
- [ ] 启动图组成完整（ㅎ → 字标 → 承诺句 → 30 格），横竖屏均无裁切、无英文副标
- [ ] 文案不承诺流利、不卖萌、术语与结营页/今日页/README 一致
- [ ] `docs/brand-board.html` 在 1440 与 390 宽下截图无控制台错误、无坏图、无溢出