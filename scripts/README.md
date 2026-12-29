# scripts 目录说明

构建与维护脚本。Node 脚本运行在仓库根目录（Node ≥ 22）；Python 脚本用于音频、图标与品牌导出（需按需安装 Pillow / fontTools / PyYAML / edge_tts）。

| 脚本 | 职责 |
| --- | --- |
| `build.mjs` | 校验 `content/*.yaml`，生成 `data/content.bundle.json` 与 `data/schema.snapshot.json`；`--check` 只校验；`--strict-audio` 要求展示句音频齐全（正式打包用） |
| `build-web.mjs` | 把 bundle、CSS、App、字体、favicon 内联成单文件 `app/web/index.html`，并复制 `audio/` 目录到 `app/web/audio/` |
| `simulate-srs.mjs` | SRS 调度模拟测试（`npm run test:srs`） |
| `verify-interaction.cjs` | Playwright 交互与返回语义回归（桌面 + 手机；需本机 Playwright，可用 `PLAYWRIGHT_MODULE` 指定） |
| `make-audio.py` | 用 Edge TTS 生成本地占位音频（个人开发用，**不作为发布资产**） |
| `make-icons.py` | 生成 Android 图标、启动图与背景色 XML |
| `make-brand-svg.py` | 从 Noto Serif KR 子集生成全部品牌 SVG（横版/上下组合/单色/反白/标记/印章） |
| `export-brand-assets.py` | 导出 `brand/exports/` 的 PNG / ICO / GitHub 头像 / 社交预览 / README 头图 |
| `import-letter-audio.mjs` | 导入 `tools/record-letters.html` 的自录 40 音 WAV 到 `audio/letters-human/` |
| `audit-audio-license.py` | 发布前音频许可自检（检测 torikorean 历史音频与 Edge TTS 合成标记） |
| `release.ps1` | Windows 下打四包：严格音频构建 → Capacitor 同步 → lite/with-vosk APK → Windows 便携 ZIP + Inno Setup 安装包 + SHA256 |
| `build-recorder.mjs` | 从 `audio/manifest.json` 生成录音台所需清单（本地工具，manifest 不入库） |
| `apply-content-*.mjs` / `patch-*.mjs` | 历史内容迁移脚本，保留作变更记录；日常构建不需要运行 |

约定：

- 脚本尽量零额外依赖；新增依赖需在 `package.json` 声明用途并锁版本。
- Python 脚本输出路径固定在仓库内相对路径；本机截图输出到 `ui-shots/`（已忽略）。
- 不得提交 `*.mp3` / `*.wav` 占位音、`audio/manifest.json`、`content/raw/ko_50k.txt` 等本地生成或受限文件。