# 0.37.1 品牌图标居中修订：让 ㅎ 回到画板中心

> 2026-12-29 · 个人非商用项目 · 修正 0.37.0 交付后反馈的「图标内容都不居中」。

## 一、问题与实测

0.37.0 的 Android 图标与启动图由 `scripts/make-icons.py` 生成，`draw_mark()` 原先按「墨迹包围盒中心 (67, 66.5)」反推 128 网格左上角：

```python
x0 = cx - 67.0 * k
y0 = cy - 66.5 * k
```

但标记墨迹的实际水平范围是 `38..90`（中心 64，左右各 38），因此所有用到 `draw_mark()` 的图都整体左偏 3 格：

| 资产 | 修正前四边留白 L / T / R / B | 问题 |
| --- | --- | --- |
| `app-icon-512.png` / `ic_launcher*.png` | 175 / 140 / 191 / 140 | 横向左移 8px（右侧多 16px） |
| `foreground-432.png`（自适应前景） | 132 / 96 / 149 / 95 | 横向左移 8.5px |
| `brand/app-icon.svg` | `translate(76 74) scale(2.8)` | 水平基本居中，纵向低 4.2px |
| `app/web/favicon.svg` | `translate(9.5 9.25) scale(.35)` | 轻微偏左下 |

视觉上 ㅎ 墨色重心偏上、朱红短线在下，原先只按上下留白相等（140/140）排布也显得头重脚轻；SVG 与 Pillow 两套图标还用了两套不同的定位规则。

## 二、修正方案

统一以 **128×128 设计画板中心**为对齐基准，不再按墨迹包围盒二次求中心：

- 画板内 ㅎ 水平范围 38..90，左右各留 38 格，天然对称；
- 竖向上留白 25、下留白 20，整体下移 2.5 格，用来补偿朱红短线作为下划线的视觉重量（与 `brand/mark-hangul30.svg` 原始画板留白一致）；
- `scripts/make-icons.py` 的 `draw_mark()` 改为：

```python
k = box / 128.0
x0 = cx - 64.0 * k
y0 = cy - 64.0 * k
```

- `brand/app-icon.svg` 改为 `translate(76.8 76.8) scale(2.8)`（`(512 − 128×2.8) / 2 = 76.8`）；
- `app/web/favicon.svg` 改为 `translate(9.6 9.6) scale(.35)`（`(64 − 128×0.35) / 2 = 9.6`）；
- 启动图保持原有构图，仅继承同一画板对齐规则，竖屏标记与字标共同中轴对齐。

`docs/brand-guidelines.md`（2.3、6.3）与 `DESIGN.md` 补充了居中对齐规则，明确禁止再按墨迹包围盒重算中心。

## 三、验证

- **像素实测**（阈值 alpha>160 且为墨色/朱红）：
  - 512 应用图标与圆形图标：`L/T/R/B = 183 / 147 / 183 / 133`，左右差 0，中心纵向下沉 7px；
  - 432 自适应前景：`141 / 103 / 140 / 88`，左右差 1px（抗锯齿），中心纵向下沉 7.5px；
  - 五档密度传统/圆形/自适应图标（48 → 432px）：左右差 ≤1px；上 25 / 下 20 留白随密度等比缩小。
- **SVG / 构建**：`brand/app-icon.svg` 画板精确居中；重建后 `app/web/index.html` 为 2,839,477 bytes / `8c9a1c0408278546f640508de10ea3e7b284b78115f411f351dbfbaabefb80ce`，内联 favicon data URI 已含 `translate(9.6 9.6)`；`app: '0.37.1'`。
- **回归**：`node --check app/web/app.js`、`npm run check`、`npm run test:srs`（387 卡 / 30 天）、`npm run build:web`、`npm run verify:interaction` **153 / 153** 通过。
- **品牌手册**：`oil-ui` shoot 1440×900、1440×900 全页、390×844 三档无控制台错误、横向溢出或坏图；应用章节大/小图标与手机启动示意目视居中。手册沿用既有版式，本节仅改动图标资产本身。
- **打包**：`pwsh -File scripts/release.ps1 -Version 0.37.1` 成功；两版 APK 均通过 `apksigner verify`，内置 `assets/public/index.html` SHA256 与源一致，`assets/public/favicon.svg` 已更新，`res/mipmap-xxxhdpi-v4/ic_launcher_foreground.png` 哈希与源文件一致。

## 四、版本与产物

- 版本：`0.37.1` / Android `versionCode 68`；同步 `package.json`、`package-lock.json`、`android/app/build.gradle`、`installer/hangul30.iss`、`app/web/app.js` `.h30`。
- 四包（`dist/`，SHA256 见 `dist/SHA256SUMS-0.37.1.txt`）：

| 文件 | 字节 | SHA256 |
| --- | ---: | --- |
| `Hangul30-0.37.1-android-lite.apk` | 37,055,616 | `0994ec84865f35c76d1e78c4fffb56b34967595f520180d0729cf56fde8fd325` |
| `Hangul30-0.37.1-android-with-vosk.apk` | 162,635,312 | `bd61c4fa57fa40f2f66d4c8b7a4d5268c0cc54dfa307f29c5533c544f15be4ae` |
| `Hangul30-0.37.1-windows-portable.zip` | 22,027,324 | `23d2f82329725795ccc5f7cd3cdaaa47622361a326535e2257f792588235e499` |
| `Hangul30-0.37.1-windows-setup.exe` | 21,631,309 | `4b1a41e407a67bf0592c6daba8f3249b737c3f3204b0d9c8034d693a8d9fbfa7` |

## 五、遗留说明

- 本机无 Android 真机/模拟器，未做桌面启动器实际裁切（圆形/圆角方形/胶囊等 OEM 遮罩）与冷启动实机走查；已按 108dp 画布与 66dp 安全区检查几何范围，并输出 PNG 预览核对。
- 品牌手册截图里 `.applications` 局部截图检查出现既有「图形母题章节分块加框」提示（非本轮改动、非图标问题）；全页 1440 / 390 标准 shoot 通过，无错误/溢出/坏图。
