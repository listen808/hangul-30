# 한글 30 · 品牌资产包

完整品牌规范见 [`docs/brand-guidelines.md`](../docs/brand-guidelines.md)，视觉总览见 [`docs/brand-board.html`](../docs/brand-board.html)，机器可读设计变量见 [`brand-tokens.json`](./brand-tokens.json)。

## 品牌一句话

- **名称**：한글 30 / Hangul 30
- **定位**：30 天离线韩文练习册 / A 30-day offline Korean workbook
- **中文主张**：一天一页，30 天开口。
- **韩文辅线**：하루 한 장, 30일의 한글.
- **英文主张**：One page a day. Speak in 30.
- **承诺边界**：30 天能读、能开口，不承诺流利。

## 资产索引

### 矢量源文件（SVG，自包含路径）

| 文件 | 用途 |
| --- | --- |
| `app-icon.svg` | 应用图标（暖纸圆角方 + ㅎ + 朱红短线） |
| `logo-lockup.svg` | 横版主标识（한글 + 30 日印 + 朱批短线） |
| `logo-lockup-ink.svg` | 横版单色标识（单色印刷 / 印章） |
| `logo-lockup-reverse.svg` | 横版深底反白标识 |
| `logo-stacked.svg` | 上下组合标识（头像 / 竖版封面 / 周边） |
| `logo-stacked-ink.svg` | 上下组合单色版 |
| `logo-stacked-reverse.svg` | 上下组合深底反白版 |
| `mark-hangul30.svg` | ㅎ 标记（128×128 画板，左右 38/38、上 25 / 下 20） |
| `mark-hangul30-reverse.svg` | ㅎ 标记深底反白版 |
| `seal-30.svg` | 朱红 30 日印（微旋 -2°） |
| `day-grid-30.svg` | 30 格稿纸母题（5×6） |

### 导出位图与图标（`exports/`）

| 文件 | 规格 / 用途 |
| --- | --- |
| `app-icon-1024/512/256/192/128/96/64/48/32/16.png` | 圆角应用图标各尺寸 |
| `app-icon-round-512.png`、`app-icon-round-256.png` | 圆形图标 |
| `apple-touch-icon.png` | 180×180，满版纸底（iOS 自动切圆角） |
| `app-icon.ico`、`favicon.ico` | Windows 多尺寸图标（16–256） |
| `favicon-16/32/48.png` | 位图 favicon |
| `github-avatar.png` | 1024×1024 GitHub / 社媒头像（满版纸底，适配圆形裁切） |
| `github-social-preview.png` | 1280×640 GitHub 社交预览 / Open Graph 分享图 |
| `readme-hero.png` | 1600×600 README 首屏横幅 |
| `logo-lockup.png` / `logo-lockup-ink.png` / `logo-lockup-reverse.png` | 1600 宽透明底横版标识 |
| `brand-mark-1024/512/256.png` | 透明底 ㅎ 标记 |
| `seal-30.svg` 等 | 见上方 SVG 表 |

## 使用底线

1. **画板居中优先**：图标与标记按 128×128 设计画板对齐，禁止按墨迹包围盒重新求中心（会让 ㅎ 左偏 3 格）。
2. **比例**：纸 70 / 墨 25 / 朱 5。朱红只做强调、印章与短线，不做大面积背景；深底使用 `#D95C45` 替代朱红。
3. **清晰区**：标识四周至少留出「一个 30 印章宽度 ÷ 2」的空白；最小尺寸横版 ≥ 180px 宽，标记 ≥ 24px，印章 ≥ 20px。
4. **禁止**：拉伸变形、改色、加投影/渐变/描边、旋转字标、拆散字标与日印比例、把 30 格稿纸当作学习进度条。
5. **字体**：韩文字标与界面韩文使用 `app/web/fonts/NotoSerifKR-h30.woff2`（OFL 1.1）；中文使用系统无衬线字体（PingFang SC / Microsoft YaHei）。
6. **语气**：像一本认真但克制的练习册——短句、具体动作、可验证；不承诺流利、不卖焦虑、不堆吉祥物。

## 重新生成

```powershell
python scripts/make-brand-svg.py        # 重新生成 SVG 矢量识别系统
python scripts/export-brand-assets.py   # 重新导出 PNG / ICO（Windows 下用 Pillow + 微软雅黑）
```

## 许可与署名

品牌资产随项目采用 MIT 许可；`한글 30 / Hangul 30` 名称与标识用于指明项目来源，衍生分发请遵守 [`TRADEMARK.md`](../TRADEMARK.md)。第三方字体、音频、词频数据与组件许可见 [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md)。