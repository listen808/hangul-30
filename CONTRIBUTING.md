# 贡献指南 · Contributing

感谢你愿意改进 **한글 30 / Hangul 30**。本项目是一个 30 天离线韩文练习册，源码以 MIT 许可开源。提交 Issue / PR 前请先读本指南与 [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md)。

## 1. 开发环境

- **Node.js ≥ 22**（ESM + 原生测试脚本）
- **Git**
- 可选：Python 3.11+（生成音频、图标、品牌导出，需要 Pillow / fontTools / PyYAML）
- 可选：Android SDK + JDK 21（构建 APK）、Inno Setup 6（构建 Windows 安装包）
- 可选：Playwright（`npm run verify:interaction` 交互回归；默认尝试读取本机路径，也可用 `PLAYWRIGHT_MODULE` 指定）

```powershell
npm ci
npm run check        # 校验 content/*.yaml 与生成 data/content.bundle.json
npm run test:srs     # SRS 调度模拟测试
npm run build:web    # 打包为单文件 app/web/index.html
```

直接用浏览器打开 `app/web/index.html` 即可离线试玩。

> **新 clone 没有音频**：`*.mp3` / `*.wav` 不入库，`npm run build` / `build:web` 会带警告但可完成；正式打包使用 `node scripts/build.mjs --strict-audio`（或 `npm run release:win` 所需环境），缺音频会失败。音频生成与许可边界见 [`audio/README.md`](audio/README.md) 与 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。

## 2. 内容贡献规则（重要）

- `content/` 下的学习内容必须**原创**或来自明确允许再分发的开放素材；不得搬运 torikorean 或其他产品的文案、题库、音频、角色、插画、界面素材。
- 新增或修改 YAML 后运行 `npm run check`；内容字段约定见 `docs/03-product-spec.md`。
- 新增第三方素材前，先在 `content/raw/README.md` 或 `tools/` 说明里登记来源与许可，并同步更新 `THIRD_PARTY_NOTICES.md`。NC、需申请、许可不明的素材不要提交。
- 不要提交 `*.mp3`、`*.wav` 占位音（除 `audio/recordings/**/*.wav` 自录源文件）、Edge TTS 产物、torikorean 下载音频、`audio/manifest.json` 等本地生成物；`.gitignore` 已默认排除。

## 3. 代码与界面改动

- 前端是 `app/web/app.js`、`styles.css`、`tip-layer.js` 与 `index.template.html`，构建时内联进 `index.html`；不要直接提交手改的 `app/web/index.html`（应通过 `npm run build:web` 生成）。
- 交互与返回语义改动请遵循 `docs/35-navigation-fixes-0.27.0.md` 与 `docs/39-interaction-hierarchy-fixes-0.30.0.md` 的单历史时间线约定。
- 页面布局与信息分区遵循 `docs/46-layout-partition-0.36.0.md` 与 `docs/brand-guidelines.md`。
- 改动后至少运行：`npm run check`、`npm run test:srs`、`npm run build:web`；涉及交互时运行 `npm run verify:interaction`。
- 不引入不必要的大型依赖；不把用户进度、录音或 token 写入日志/仓库。

## 4. 品牌与文案

- 品牌资产说明见 [`brand/README.md`](brand/README.md)，规范见 [`docs/brand-guidelines.md`](docs/brand-guidelines.md)。
- 修改标识/图标后运行：
  ```powershell
  python scripts/make-brand-svg.py
  python scripts/export-brand-assets.py
  python scripts/make-icons.py
  ```
- 品牌语气：克制、具体、可执行；不承诺流利、不制造焦虑、不堆吉祥物。
- 文案默认中文；面向国际读者的 README 更新请同步 `README.en.md`。

## 5. 提交与 PR

- Commit 信息建议使用 `type(scope): 摘要`，例如 `fix(letters): 回到字母表保持来源筛选`、`docs: 补充音频许可说明`。
- 一个 PR 聚焦一件事；说明改了什么、为什么、如何验证；附截图/录屏（界面改动）或测试输出。
- 不要包含无关格式化、锁文件噪声或本地路径；确保 `git status` 不包含 `dist/`、`ui-shots/`、`audio/*.mp3`。
- 提交即表示你同意以项目 MIT 许可授权你的贡献（第三方素材除外，需明确标注）。

## 6. 发布（维护者）

README 快速开始适合日常使用；正式四包发布走：

```powershell
pwsh -File scripts\release.ps1 -Version 0.38.0
```

发布前必须通过 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) 第 4 节二进制发行清单：**不得在公开二进制中包含 torikorean 音频或 Edge TTS 占位音频**。在完成音频替换前，开源发行只发布源码与文档，不发布当前本地 `dist/` 安装包。