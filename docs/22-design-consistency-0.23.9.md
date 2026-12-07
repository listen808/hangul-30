# 0.23.9 前端一致性修复

日期：2026-12-07
范围：按 0.23.8 前端一致性审计的 P1 / P2 / P3 逐项落地，覆盖对比度、Toast 无障碍、设计 token、韩文字体、数字格、触控目标、skip link/表单标签、桌面宽屏导航、motion 与文案；版本升到 0.23.9，四包重打。

## 1. P1

- **上手页选中项副标题**：`styles.css` 增加 `.onboard-goals .btn.primary small { color: var(--on-ink-muted); }`，新增 `--on-ink-muted:#d6cfc1`。对 `--ink #211f1a` 实测 10.63:1；390 截图“日常”可读。
- **热力图最高档**：新增 `--gold-strong:#966827`，`.heat-box.h4` 改为 `background/border var(--gold-strong); color var(--on-solid)`。白字对 `#966827` 实测 4.88:1，保留金色语义。
- **Toast**：`app.js` 的 `ensureToast()` 创建唯一持久节点 `#toast`，带 `role="status"`、`aria-live="polite"`、`aria-atomic="true"`；启动时调用一次。DOM 实测 `nodes=1`、`atomic=true`。

## 2. 设计 token

- 删除最旧的第一套 `:root`，只保留一套 canonical root（`styles.css:1091`）；第三套 motion root 合并进 canonical root。
- 新增语义 token：`--on-solid / --on-ink-muted / --muted-strong / --ink-press / --control-off / --accent-wash / --ok-* / --bad-* / --grade-* / --soft / --r-2 / --topbar-glass / --shadow-lg`。
- `:root` 外十六进制色值机械检查 0（按 root 行范围 1091–1160 计数）。
- 删除旧 `.block` 的 `border-left:4px`、`border-radius:0 12px 12px 0`、`nth-child(2/3)` 三色边条。
- `index.template.html:6` theme-color 改为 `#f4efe5`，与 `--bg` 一致。
- `impeccable detect` 复跑：`side-tab` 与 `border-accent-on-rounded` 归零；仅剩 `trace-pad` 的双轴描红格背景 1 条 advisory，这是字母描红功能本身，保留。

## 3. 韩文字体

- 下载 Noto Serif KR 变量字体，按 `data/content.bundle.json + app.js + index.template.html` 的实际字符子集化：695 字符 / 535 个 Hangul，woff2 234,456 bytes。
- 新增 `app/web/fonts/NotoSerifKR-h30.woff2`；`styles.css` 增加 `@font-face`，`--font-kr` 首选 `"Hangul Serif"`。
- `scripts/build-web.mjs` 读取 woff2 并 base64 注入 CSS；`app/web/index.html` 从 1,724,418 bytes 增至 2,040,890 bytes，字体已内联。
- 390 实测 `font-family` 首个为 `"Hangul Serif"`、`document.fonts.status="loaded"`、`document.fonts.check("16px \"Hangul Serif\"")=true`。
- 字体许可：`app/web/fonts/OFL.txt`，并已追加到 `THIRD_PARTY_NOTICES.md`。
- 字体是静态子集；新增未收录的韩文音节后需重新生成子集，否则回退系统字体。

## 4. 数字格与触控

- `.numcell` 右 padding 从 28px 降到 24/22/9，`.numcell b` 加 `white-space:nowrap`；箭头从 border 三角改为 `clip-path`。
- `@media(max-width:560px)` 数字格 3 列；`@media(max-width:340px)` 2 列。
- 390：67 个数字格，`grid-template-columns` 3 列，0 个换行；320：2 列，0 个换行；`하나/다섯/지난주` 不再纵向拆行。
- 320 实测：`.plan-check` 44×44；`.score` 20 个全部 44×44；`.pb-btn` 3 个全部 44×44。
- `.trace-foot .btn` 与 skip link 也补到 `var(--touch)`。

## 5. Shell / 无障碍

- `app.js` 全局注入 `<a class="skip-link" href="#main">跳到主要内容</a>`；`main` 加 `id="main" tabindex="-1"`；`main:focus` 不画额外框。
- 390 首屏按一次 `Tab`：焦点落在 skip link，`top=8`、`height=44`、`transform=translateY(0)`、`:focus-visible=true`，截图可见。
- 局域网码第一个 textarea 前新增可见 `<label class="lanlabel" for="lanCode">邀请码 · 粘贴到这里</label>`；应答码 label 加 `for="lanCode"`；只读邀请码 textarea 加 `id="lanOfferCode"` 与 `aria-label="邀请码"`。
- 数字页例句播放按钮加 `aria-label="播放例句 <韩文>"`。
- `prefers-reduced-motion: reduce` 实测：进度条 `transition-duration=0s`、页面 `animation-name=none`；普通模式进度条 `0.26s`。
- 进度动画统一为 `transform: scaleX()`：goal、vc-track、onboard progress；删除全局 0.001ms 动画覆盖，只停具体装饰动画。

## 6. 桌面宽屏

- `@media(min-width:980px)`：`#app` 三列 `168px minmax(0,760px) 168px`，居中；主列 760px。
- topbar 跨全宽，`topbar-inner` max 1096；`tabbar` 变左侧固定 rail：148px、top 88px、`left:max(12px, calc((100vw - 1096px)/2))`、竖向 6 项；底部导航不再出现。
- 播放条 `bottom:24px`，body 不再预留底栏。
- 1024 实测：rail 148px、`position=fixed`、main 688px、`left=168`、player `bottom=24px`、`body=client=1024`。
- 1100×760 与 1024×768 的 today/stats/letters 截图通过；rail 四角完整，不再贴屏幕边缘。

## 7. 文案

- `https://...` 两处 placeholder 改为 `https://…`。
- 今日快捷入口“结营测试”改为“结营综合测试”，与 final 页标题一致。

## 8. 验证

- `node --check app/web/app.js` 通过。
- `npm run check` 通过：387 卡 / 230 句 / 音频 1015 条 / 缺失 0。
- `npm run test:srs` 通过：387 卡 / 30 天 / 1644 次评分；Again 11.7%，成熟卡 291，平均间隔 36.3 天。
- `npm run build:web` 通过：`app/web/index.html` 2,040,890 bytes，SHA256 `8465C621106859DB547B15E6C6AE7AB2D8771E7B0A45E1B502AE43A612E230F1`，无 `__H30_FONT_B64__` 占位符。
- 21 路由 DOM 审计：390×844、320×720、1024×768 均为 0 runtime error、0 横向溢出、0 低对比度、0 小触控目标；仅 `today` 的 16 个 `quick` 与 `review` 的 3 个 `chip` 被审计脚本按 `innerText` 误判为空名，实际可见快捷按钮 22 个均有文案。
- `impeccable detect` 仅 1 条 `trace-pad` advisory；`impeccable context` 已能读取 `PRODUCT.md` 与 `DESIGN.md`。
- 四包验证见第 9 节。

## 9. 四包

| 文件 | 大小 (byte) | SHA256 |
|---|---:|---|
| `dist/Hangul30-0.23.9-android-with-vosk.apk` | 144,705,838 | `09bae125e393a2f6382d8c57895ebd86e8e35fa748da32b7661a198785d3de62` |
| `dist/Hangul30-0.23.9-android-lite.apk` | 19,126,466 | `ba8550411ca1e0580df6aa67808b7adb722cbecc0ea4c9ece48b8d8903b23419` |
| `dist/Hangul30-0.23.9-windows-setup.exe` | 10,946,628 | `6777e5beab2c0808bc6a57ede54e5b010727258750230722dd46ad24383414cc` |
| `dist/Hangul30-0.23.9-windows-portable.zip` | 9,456,106 | `7e6d2c8aec3fbd0276625efaf6c17b4d2211726e4b66db6a8ac7c1a6bfcb49b1` |
| `dist/index.html` | 2,040,890 | `8465c621106859db547b15e6c6ae7ab2d8771e7b0a45e1b502ae43a612e230f1` |

- Android 完整版 `com.hangul30.app`：`versionCode 45` / `versionName 0.23.9`；`adb install -r` 返回 `Success`。包内 `assets/public/index.html` 2,040,890 bytes、1,012 MP3、4 个 `libvosk.so`、1 个模型 zip、2 个字体文件。
- Android 轻量版 `com.hangul30.app.novosk`：`versionCode 45` / `versionName 0.23.9-novosk`；1,012 MP3、0 个 `libvosk.so`、0 个模型。
- Windows setup：产品版本 `0.23.9`；`/VERYSILENT` 安装到临时目录 exit=0，1012 MP3、index 2,040,890 bytes；卸载 exit=0、目录清空。
- Windows 便携 ZIP：1012 MP3、index 2,040,890 bytes，解压后 index SHA256 与源构建一致。
- `dist/SHA256SUMS-0.23.9.txt` 已生成。

## 10. 边界

- 0.23.9 完整版 APK 已安装并核到 `versionCode 45`，但设备处于锁屏状态，未做页面截图；Android 21 路由逐条复跑仍未做。
- Windows 壳仍是 Edge `--app` + `file://`；release 仍用 debug 签名。
- 字体子集只覆盖当前内容；新增韩文音节需要重跑子集。
- TalkBack 实际朗读、Toast 实际播报、系统语音识别、跨真机局域网直传仍需现场实跑。
- `trace-pad` 的双轴网格是描红功能，不作为装饰背景删除。
