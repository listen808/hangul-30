# 0.38.0 开源发布盘点与完整品牌资产

> 2026-12-29 · 迁移自「个人非商用」阶段后的开源发布准备记录。
> 对应版本：`0.38.0`（versionCode 69）。

## 1. 开源发布还缺什么（审计结论）

### 1.1 本次已补齐（仓库侧）

| 项目 | 之前状态 | 0.38.0 处理 |
| --- | --- | --- |
| 项目许可证 | 无 `LICENSE`（公开即保留所有权利） | 新增 MIT `LICENSE`（2026 listen808），代码/原创内容/文档/品牌统一 |
| 第三方声明 | 仅列 4 项，未含字体字标、CC0、CC BY-SA、音频边界 | 重写 `THIRD_PARTY_NOTICES.md`，新增 `licenses/Apache-2.0.txt` |
| 品牌/名称使用政策 | 无 | 新增 `TRADEMARK.md` |
| 贡献与社区文档 | 无 | 新增 `CONTRIBUTING.md`、`CODE_OF_CONDUCT.md`、`SECURITY.md`、`CHANGELOG.md` |
| GitHub 协作配置 | 无 `.github/` | 新增 CI 工作流、Issue 表单、PR 模板、Dependabot |
| README | 49 KB 单段版本史、个人非商用口径、无品牌主视觉/快速开始 | 重写中文 README + 新增 `README.en.md`，含品牌 hero、徽章、截图、快速开始、许可边界 |
| package.json | 无 license/repository/author/engines，描述过时 | 补齐元数据、Node ≥ 22、`test` / `brand:build` 等脚本，版本 0.38.0 |
| 新 clone 构建 | 缺音频会因 strictAudio 失败 | 默认允许缺本地音频构建；`release.ps1` 改传 `--strict-audio` 守发布 |
| 受限/生成文件入库 | torikorean 下载脚本、生成 manifest、CC BY-SA 词频表被 git 跟踪 | 全部移除并加入 `.gitignore`；`content/hangul.yaml` 来源说明改为中立表述 |
| 网页/安装器图标 | 仅 favicon.svg；Windows 安装器/快捷方式无品牌图标 | 新增 favicon ICO/PNG、apple-touch-icon、`app.ico`；安装器与快捷方式指定 `app.ico` |
| 品牌 SVG | 仅 6 个（横版/单色/标记/印章/30格/应用图标） | 新增横版反白、上下组合 3 版、反白标记，共 13 个自包含 SVG |
| 品牌位图导出 | 无 | `brand/exports/` 26 个文件：图标 16–1024、ICO、头像、社交预览、README 头图、透明标识 PNG |
| 品牌文档 | `brand-guidelines.md` v2.0，无资产索引/设计变量 | 升级 v2.1；新增 `brand/README.md`、`brand/brand-tokens.json`；补充英文品牌名与英文主张 |

### 1.2 仍需人工决策 / 执行的发布阻塞项

| 优先级 | 阻塞项 | 当前事实 | 解锁动作 |
| --- | --- | --- | --- |
| **P0** | 40 音真人音频不可公开分发 | 本地 `audio/letters-human/*.mp3` 来自 torikorean.com，版权归对方且无开源/商用许可；**不随仓库**，但本地四包内含 | 用 `tools/record-letters.html` 自录 40 条并 `node scripts/import-letter-audio.mjs` 替换；或取得作者书面授权；或发布不含该音频的版本 |
| **P0** | 展示句音频依赖 Edge TTS 占位 | 本地 `audio/**/*.mp3` 由 `scripts/make-audio.py` 合成；项目自身文档口径为「仅本地占位，不作为发布资产」；**不随仓库**，但本地四包内含 | 替换为自录 / CC0 / 获明确再分发许可音源；或发布「无音频源码 + 本地生成脚本」版本；替换后执行 `python scripts/audit-audio-license.py` 复核 |
| **P0** | 公开二进制发行 | 当前 `dist/Hangul30-0.38.0-*` 仍含上述本地音频，**不得上传到 GitHub Releases / 网盘公开分发** | 完成上面两项后再 `pwsh -File scripts\release.ps1 -Version 0.38.0` 重打并上传；此前只发布源码 |
| **P1** | GitHub 仓库元数据 | 仓库 description 仍为 `hangul-30`，homepage 为空，topics 未设置，社交预览图未上传（GitHub API 需登录态，当前环境无 `gh`） | 在仓库 About 填：Description `한글 30 — 30 天离线韩文练习册 / A 30-day offline Korean workbook (MIT)`；Website 留空或填项目页；Topics `korean hangul language-learning offline srs capacitor`；Social preview 上传 `brand/exports/github-social-preview.png` |
| **P1（进行中）** | 正式 Release / Tag | `v0.38.0` tag 与源码已推送（`d729cfb`）；GitHub Releases 页面尚未创建 | 在 GitHub Releases 基于 `v0.38.0` 创建 Source only Release，说明引用 `CHANGELOG.md` 并注明音频边界；**不要附当前本地四包**，待音频替换后再发首个带二进制版本 |
| **P1（CI 已通过）** | CI 与分支保护 | `.github/workflows/ci.yml` 已在 GitHub 运行通过（run 52510663125）；main 分支保护尚未开启 | 可在 Settings → Branches 开启 main 保护并要求 CI 通过 |
| **P2** | Android 签名 | `release.ps1` 产出 debug 签名 APK（个人使用可接受） | 正式公开 APK 前配置 release keystore 与签名流程，并保管密钥不入库 |
| **P2** | Windows 代码签名 | 安装包未做 Authenticode 签名 | 可选：购买/申请开源代码签名证书后签名 `setup.exe`，减少 SmartScreen 提示 |
| **P2** | 品牌外部渠道 | 资产已备齐，但账号/官网未更新 | 上传 GitHub 头像 `github-avatar.png`、社交预览 `github-social-preview.png`；如需域名/Logo 商标注册再单独办理 |

## 2. 完整品牌交付清单（0.38.0）

### 2.1 矢量标识（`brand/`）

- `logo-lockup.svg` / `logo-lockup-ink.svg` / `logo-lockup-reverse.svg`：横版全彩 / 单色 / 深底反白
- `logo-stacked.svg` / `logo-stacked-ink.svg` / `logo-stacked-reverse.svg`：上下组合三版
- `mark-hangul30.svg` / `mark-hangul30-reverse.svg`：ㅎ 标记
- `seal-30.svg`、`day-grid-30.svg`、`app-icon.svg`

### 2.2 位图与图标（`brand/exports/`）

- 应用图标：16 / 32 / 48 / 64 / 96 / 128 / 192 / 256 / 512 / 1024 PNG；圆形 256 / 512
- Windows / 浏览器：`app-icon.ico`、`favicon.ico`、`favicon-16/32/48.png`、`apple-touch-icon.png`（180）
- 社媒与开源渠道：`github-avatar.png`（1024）、`github-social-preview.png`（1280×640）、`readme-hero.png`（1600×600）
- 透明底标识：`logo-lockup.png` / `logo-lockup-ink.png` / `logo-lockup-reverse.png`（1600 宽）、`brand-mark-1024/512/256.png`

### 2.3 品牌文档与规范

- `brand/README.md`：资产索引、使用底线、重新生成命令、许可
- `brand/brand-tokens.json`：名称、定位、三语主张、色板（含 `accent-reverse #D95C45`）、字体、母题、资产路径
- `docs/brand-guidelines.md` v2.1：新增英文品牌名/主张、上下组合/反白/导出规范、开源仓库与社媒应用、Windows 安装器图标、单一事实源与检查清单
- `TRADEMARK.md`：名称与标识使用政策、衍生项目命名建议、第三方素材边界

### 2.4 应用与打包落地

- `app/web/` 新增 `favicon.ico`、`favicon-32.png`、`apple-touch-icon.png`、`icon-192.png`，模板引用并在 `release.ps1` 复制到 `dist/windows/`
- `installer/hangul30.iss`：`SetupIconFile`、`UninstallDisplayIcon`、`[Icons] IconFilename` 统一为 `app.ico`
- `scripts/release.ps1`：复制 `brand/exports/app-icon.ico` 为 `dist/windows/app.ico`；先执行 `node scripts/build.mjs --strict-audio` 再构建 Web 内核
- `scripts/make-brand-svg.py` 扩展为生成全部 13 个 SVG；新增 `scripts/export-brand-assets.py` 导出 26 个 PNG/ICO
- `package.json` 新增 `brand:svg`、`brand:build`、`icons` 脚本

## 3. 验证记录（0.38.0）

- `python scripts/make-brand-svg.py`、`python scripts/export-brand-assets.py`：通过；品牌位图无重叠/缺字；`github-social-preview.png` 1280×640、`readme-hero.png` 1600×600、`app-icon.ico` 多尺寸。
- `npm run check`、`npm run test:srs`、`node --check app/web/app.js`、`npm run build:web`：通过；Web 内核 2,853,141 bytes / `3fc662d309c79b91d8047ec2379e78c9c41e7739ee63fdf9be18dfb91a5dea98`（音频文件 1707 个 / 25.1 MB）。
- `npm run verify:interaction`：通过（桌面 + 手机 153/153）。
- 新 clone（无任何 MP3）构建验证：以 `git checkout-index --all` 导出暂存树到临时目录（0 个 MP3）执行 `npm ci`（103 包）、`node scripts/build.mjs`（退出 0，警告 85 条音频缺失）、`node scripts/build-web.mjs`（2755274 bytes）、`npm run test:srs` 通过；CI 使用同一路径，并在 `npm run check` 后显式执行 `npm run build` 生成 `data/content.bundle.json` 供 SRS 测试读取。
- `pwsh -File scripts\release.ps1 -Version 0.38.0`：生成四包与 SHA256；`app.ico` 已进入安装器与 Windows 载荷（`dist/windows/app.ico`、便携 ZIP 含 `app.ico` / `favicon.ico`），APK 内置 `index.html` 含 `app: '0.38.0'`。**注意：本地四包仅限个人使用，不公开分发。**
- 本地产物：轻量 APK 37,111,105 / `eb9d306d…`；完整 APK 162,690,801 / `2e31e524…`；便携 ZIP 22,111,926 / `0aa92ce8…`；安装包 21,683,512 / `3301022c…`；`dist/SHA256SUMS-0.38.0.txt`。品牌导出 26 文件与品牌手册 9 页已重截目检。