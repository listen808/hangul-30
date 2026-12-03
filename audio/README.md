# audio 目录说明

命名与 `content/cards.yaml` / `phrases.yaml` 的 id 对齐：`audio/<deck>/<id>.mp3`。

| 子目录 | 内容 | 录制方式 |
| --- | --- | --- |
| `letters/` | 40 音单音、拼块示例 | 真人优先；缺则 TTS 占位并标 `synthetic` |
| `minimal-pairs/` | 달/탈/딸、거/고、보/포/뽀 等听辨组 | **必须真人**，TTS 不可替代 |
| `vocab/` | 单词 + 例句 | 真人录音，男声为主 |
| `phrases/` | 场景句 A/B 两个音色 | 真人录音，A/B 分轨 |
| `shadowing/` | 影子跟读段落（30–60 秒） | 引用公开音频（只本地缓存，不入库） |

`audio/manifest.yaml` 记录：文件、来源（自录/授权/TTS）、许可类型、时长、采样率。没有 manifest 条目的文件一律不得进仓库。
