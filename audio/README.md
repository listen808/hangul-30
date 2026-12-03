# audio 目录说明

实际产物（本地生成，不提交 MP3）：

| 子目录 | 内容 | 生成方式 |
| --- | --- | --- |
| `letters/` | 40 音字母名 + 首个例词（如「기역. 가.」） | Edge TTS 占位，发布前必须换真人 |
| `phonology/` | 20 条音变例词的实际发音 | Edge TTS 占位 |
| `vocab/` | 170 个词 | Edge TTS 占位 |
| `phrases/` | 150 句场景句，`<scene>-NN.mp3` | Edge TTS 占位 |

`audio/manifest.json` 由脚本生成，记录每条的路径、文本、音色、合成标记与许可说明。MP3 已在 `.gitignore` 里，不随仓库分发；`manifest.json` 提交，便于追溯。

生成命令（需先 `npm run build` 产出 `data/content.bundle.json`）：

```powershell
& "$env:LOCALAPPDATA\Programs\Python\Python314\python.exe" scripts\make-audio.py
# 重生成全部：加 --force
```

脚本会跳过已有且大于 1 KB 的文件，可断点续跑。音色 `ko-KR-SunHiNeural`，语速 `-5%`。

合规边界：Edge TTS 产物仅作个人离线学习与开发占位，**不作为发布版资产**。正式发布前，40 个字母与最小对立对必须换真人录音；词汇、句型、场景句可保留合成音或换授权音库。最小对立对尚未生成，见 `docs/06-open-resources.md`。
