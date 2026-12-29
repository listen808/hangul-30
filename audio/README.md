# audio 目录说明

本地生成的音频产物目录。**所有 `*.mp3` / `*.wav` 均被 `.gitignore` 排除，不随仓库分发**；新 clone 可先无音频构建与浏览界面。

## 目录与来源

| 子目录 | 内容 | 生成方式 |
| --- | --- | --- |
| `letters-human/` | 40 音真人字母名（如「기역. 가.」） | 必须是自录 WAV（`tools/record-letters.html` → `scripts/import-letter-audio.mjs`）或取得书面授权的音源；**禁止放入 torikorean 音频** |
| `letters/`、`letters-b/` | 40 音合成音 A/B 轨（占位） | `scripts/make-audio.py`（Edge TTS，仅本地开发占位） |
| `letter-examples/` | 40 音例词 | `scripts/make-audio.py`（占位） |
| `phonology/`、`pairs/`、`finals/`、`tongue/` | 音变、最小对立、收音、绕口令 | `scripts/make-audio.py`（占位） |
| `vocab/`、`phrases/`、`phrases-b/`、`grammar/`、`dialogue/`、`reading/`、`tori/` | 词汇、场景句、句型例句/语体、对话、阅读、拓展练习 | `scripts/make-audio.py`（占位或本地生成） |

`audio/manifest.json` 与 `audio/letters-human/manifest.json` 是本地生成清单，已加入 `.gitignore`，不再提交。

## 生成命令

```powershell
# 1) 生成内容包
node scripts/build.mjs
# 2) 生成占位音频（需 Python 包 edge_tts；可断点续跑，--force 全量重生成）
python scripts/make-audio.py
# 3) 自录 40 音（推荐替代方案）
#    打开 tools/record-letters.html 录音 → 导出 letter-voice.json
node scripts/import-letter-audio.mjs
```

## 许可边界（重要）

- **Edge TTS 合成音频**（`ko-KR-SunHiNeural` / `ko-KR-InJoonNeural`）仅作个人离线学习与开发占位，**不作为发布版资产**，不得随公开二进制/安装包再分发。
- **torikorean.com 40 音音频**版权归对方作者所有，无开源/商用许可；早期个人构建的下载脚本已从仓库移除，本地文件也不得进入公开发行物。
- 18 个 CC0 辅音起音来自 Lingua Libre（见 `tools/human-audio/ATTRIBUTION.md`），可用于发布。
- 正式二进制发布前完成音频替换，并运行：

```powershell
python scripts/audit-audio-license.py
```

详细说明见 [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md)。