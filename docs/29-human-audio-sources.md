# 真人韩语音源调研（40 音）· 2026-12-07

> **2026-12-29 开源发布修订**：项目转为 MIT 开源后，从 torikorean 下载音频的导入脚本已从仓库移除；本地 `audio/letters-human/*.mp3`（以及本文件记录的来源）**不得随开源发行物分发**。正式 40 音真人录音必须使用 `tools/record-letters.html` 自录（`scripts/import-letter-audio.mjs`）或取得版权方书面授权。历史版本中「个人非商用」的音频仅保留在作者本地环境。详见 [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md)。

## 2026-12-28 更新：40 音已补全（个人非商用，0.23.16）

- 来源：torikorean（兔莉韩语）公开静态音档 `https://torikorean.com/audio/phonetics/`，共 40 条：
  - 19 辅音 `c-01..c-19.mp3` → 读**字母名称**（기역 니은 … 쌍지읒）
  - 21 元音 `v-01..v-21.mp3` → 读字母本身（아 야 어 … 의）
- 落盘：`audio/letters-human/<字母>.mp3`（40/40），清单见 `audio/letters-human/manifest.json`；导入脚本 `scripts/import-torikorean-letters.mjs`（`--force` 可重下）。
- 格式：MP3 44.1 kHz，192 kbps（紧音 5 条 128 kbps），单条 0.55–1.83 秒，合计约 34.5 秒。
- 接入：`content/hangul.yaml` 40 条 `audio_source: human`；`scripts/build.mjs` 优先取 `audio/letters-human/`，卡片 `a-<字母>` 与 `audioMap[<字母>]` 全部指向真人音（`answer.audio_source = human`）；构建报告「音频 1021 条，缺失 0」。
- 口径差异：这 40 条只读「字母名 / 字母本音」，**不含例字**；例字仍走 `audio/letter-examples/`（113 条）。B 轨 `audio/letters-b/` 仍是离线合成男声，未替换。
- 许可：音频版权归 torikorean 作者所有，站点无开源/商用许可；**仅限个人非商用学习**，`.gitignore` 已忽略 `*.mp3`，不进仓库；对外分发前须换自录（本文件方案 A）或取得作者书面授权。

## 结论先说

公开许可、能直接商用的「40 音真人整包」**没有**。能找到的干净真人素材只覆盖辅音起音，字母名和 21 个元音都没有成套来源。

- 已落地：18 个辅音起音，CC0，母语者，48 kHz 单声道，0.07–0.16 秒，放在 `tools/human-audio/consonant-cc0/`。
- 缺：ㅇ（初声本来静音）、19 个字母名、21 个元音（含 11 个复合元音）。
- 建议：40 条还是用 `tools/record-letters.html` 请一位母语者录，10 分钟能录完；音色统一、许可自己持有，`scripts/build.mjs` 已经真人音优先。

## 候选与许可

| 来源 | 内容 | 许可 | 覆盖 | 判断 |
| --- | --- | --- | --- | --- |
| Lingua Libre / 호로조（Jeebeen） | 530 条韩语单词录音，含 18 个辅音起音裁片 | CC0 1.0 | 18 辅音起音，无字母名、无元音 | **可直接用**，质量最好 |
| `eric-prog998/hangul40-cn` | 上述裁片的成品 WAV + 提取脚本 | 代码 MIT，音频 CC0 1.0 | 18 个 WAV | 已取用，见 `tools/human-audio/` |
| JKim / Wikimedia Commons | `Korean vowels.ogg` 12.1 秒、10 个基础元音；`Giyuk.ogg` 16.8 秒、ㄱ 的名称与例词 | CC BY-SA 3.0 | 10 个基础元音 + 1 个辅音示例 | 只够参考；ShareAlike 会约束音频衍生物，2008 年录制、44.1 kHz |
| Mozilla Common Voice（韩语） | 众包真人句子 | CC0 1.0 | 句子级 | 拆不出单音，适合词句例音 |
| Zeroth-Korean（OpenSLR 40） | 51.6 小时、105 人、22,263 句 | CC BY 4.0 | 句子级 | 同上 |
| KSS（Korean Single Speaker Speech） | 12,853 句、单人女声、录音室 | CC BY-NC-SA 4.0 | 句子级 | 非商用、ShareAlike，不能商用分发 |
| Kaggle `phryxia/korean-male-vowel` | 21 个元音音素 WAV，自称 CC0 | CC0（页面标注） | 21 元音 | 页面当前 404 / 需登录，**不能作为交付依赖** |

排除项：Anki「Hangeul (Korean Alphabet)」40 音卡组（页面无许可声明）、`mormsbee91/hangul-review`（无 LICENSE）、`haepoo/hangul-audio`（全部 TTS）。这些都不能当开源素材再分发。

## 为什么不能东拼西凑

1. **音色不统一**：辅音是男声、元音是 2008 年另一支麦克风，学习页 A/B 对比会立刻露馅。
2. **许可会传染**：CC BY-SA 3.0 的音频裁片必须继续 BY-SA，和 CC0 混在一起要在应用里做分级声明，维护成本高。
3. **字母名 ≠ 起音**：`기역` 是名称，`ㄱ` 的起音是 0.1 秒的爆发/摩擦，不能互相替代；应用现在的文案是「기역. 가.」，换成起音会文不对声。
4. **ㅇ 没有音**：初声 ㅇ 是静音，做不出「真人 ㅇ」。

## 建议路径

**A. 自录 40 条（推荐）**

1. 打开 `tools/record-letters.html`（file:// 下麦克风被拦就起个本地静态服务）。
2. 每条读「字母名 + 一个例字」，例如 `기역, 가` / `아, 아`，0.6–1.5 秒，保留自然停顿。
3. 导出 `letter-voice.json`，跑 `node scripts/import-letter-audio.mjs`，写到 `audio/letters-human/<id>.wav`。
4. `node scripts/build.mjs` 自动优先真人音（manifest 会标 `audio_source: human`）。

**B. 先用 18 个 CC0 起音做「听起音」参考**

不替换主音频，只在录制或审听时对照。`tools/human-audio/manifest.csv` 有 id、字母、时长、许可。

**C. 元音兜底**

JKim 的 10 个基础元音可以当参考，但文件没有标顺序，必须先人工听审再切分；复合元音 ㅒ/ㅖ/ㅘ/ㅙ/ㅚ/ㅝ/ㅞ/ㅟ/ㅢ 仍然缺。

## 验收口径

- 40/40 条，命名与 `letters` id 一致；缺一条都会回落 TTS，构建日志会显示 `human` 数量。
- 48 kHz、单声道、无爆音、无直流；首尾各留 50–100 ms 静音。
- 字母名与例字口型一致；同一说话人、同一麦克风、同一房间。
- 听完 40 条再做四包；`npm run check` 的音频缺失数应为 0。

## 链接

- Lingua Libre 说话人分类：<https://commons.wikimedia.org/wiki/Category:Lingua_Libre_pronunciation_by_호로조>
- 裁片来源与许可说明：<https://github.com/eric-prog998/hangul40-cn/blob/main/HUMAN_CONSONANT_AUDIO.md>
- JKim 元音：<https://commons.wikimedia.org/wiki/File:Korean_vowels.ogg>
- JKim ㄱ 示例：<https://commons.wikimedia.org/wiki/File:Giyuk.ogg>
- Common Voice：<https://commonvoice.mozilla.org/ko/datasets>
- Zeroth-Korean：<https://openslr.org/40/>
- KSS：<https://www.kaggle.com/datasets/bryanpark/korean-single-speaker-speech-dataset>
