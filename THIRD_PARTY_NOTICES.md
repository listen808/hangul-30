# 第三方许可与内容来源

本项目**原创代码、原创学习内容、文档与品牌资产**（除本文件列明的第三方部分外）采用根目录 [`LICENSE`](LICENSE) 的 **MIT License**，版权归 `listen808` 及贡献者所有。

本文件列出所有随仓库分发或影响发行合规的第三方组件、数据与素材。**本文件列明的第三方部分不受 MIT 许可覆盖，各自遵循下列许可。**

## 1. 随仓库分发的第三方组件与素材

| 组件 / 文件 | 位置 | 许可 | 说明 |
| --- | --- | --- | --- |
| sql.js 1.13.0 | 构建时内联进 `app/web/index.html` | MIT | SQLite WASM 构建，版权见下文 |
| ts-fsrs 5.4.2 | 构建时内联进 `app/web/index.html` | MIT | 间隔重复调度，版权见下文 |
| Vosk / vosk-android 0.3.47、vosk-model-small-ko-0.22 | Android 完整版 APK 可选依赖；模型压缩包本地下载、不入库 | Apache-2.0 | 离线韩语语音识别；许可证副本见 `licenses/Apache-2.0.txt` |
| Noto Serif KR（子集 `NotoSerifKR-h30.woff2`） | `app/web/fonts/` | SIL OFL 1.1 | 界面韩文与字标轮廓；完整 OFL 见 `app/web/fonts/OFL.txt` |
| 由 Noto Serif KR 轮廓生成的标识字形 | `brand/logo-lockup*.svg`、`brand/logo-stacked*.svg` 中「한글」路径；`brand/exports/logo-*.png` | SIL OFL 1.1 | 仅字形轮廓部分遵循 OFL 1.1；其余几何与朱红日印/短线为项目原创，按 MIT |
| Lingua Libre 辅音起音录音（18 条） | `tools/human-audio/consonant-cc0.zip`、`manifest.csv` | CC0 1.0 | 录制者 호로조；署名见 `tools/human-audio/ATTRIBUTION.md` |
| Capacitor 8.x（`@capacitor/core` / `android` / `cli`） | Android 工程依赖、APK 运行时 | MIT | 构建与原生桥接 |
| yaml 2.x | 开发依赖 | ISC | 构建期解析 YAML |
| esbuild 0.28.x | 开发依赖 | MIT | 构建期打包 |
| Android Gradle Plugin / Gradle Wrapper / Kotlin | Android 工程构建 | Apache-2.0 | 仅构建工具，不随 Web 源分发 |

> 开发依赖与运行依赖的完整版权声明以 `node_modules/*/LICENSE*` 与 `package-lock.json` 为准；`app/web/index.html` 内联的 sql.js、ts-fsrs 声明见下方全文。

### sql.js 1.13.0

```text
MIT license
===========

Copyright (c) 2017 sql.js authors (see AUTHORS)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

Some portions of the Makefile taken from:
Copyright 2017 Ryusei Yamaguchi

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is furnished
to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### ts-fsrs 5.4.2

```text
MIT License

Copyright (c) 2026 Open Spaced Repetition

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

### Vosk / vosk-android 0.3.47 与 vosk-model-small-ko-0.22

```text
Apache License 2.0 — Copyright 2019 Alpha Cephei Inc.

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.

Model source: https://alphacephei.com/vosk/models
Model mirror: https://huggingface.co/rhasspy/vosk-models
```

完整 Apache License 2.0 文本见仓库 [`licenses/Apache-2.0.txt`](licenses/Apache-2.0.txt)。

### Noto Serif KR（SIL Open Font License 1.1）

Copyright 2012 Google Inc. All Rights Reserved.

本项目使用经 `pyftsubset` 生成的静态子集 `app/web/fonts/NotoSerifKR-h30.woff2`，仅包含界面与字标所需韩文字形。完整 OFL 1.1 文本见 [`app/web/fonts/OFL.txt`](app/web/fonts/OFL.txt)（随 `index.html` 内联字体的分发物一并保留）。

### Lingua Libre 辅音起音（CC0 1.0）

`tools/human-audio/consonant-cc0.zip` 与 `tools/human-audio/manifest.csv` 来自 Lingua Libre 公开录音（录制者 호로조），以 CC0 1.0 公有领域贡献发布；详见 `tools/human-audio/ATTRIBUTION.md`。可自由用于商业或非商业发布。

## 2. 仅作本地开发使用、不随仓库分发的内容

以下内容被 `.gitignore` 排除，**不包含在源码仓库中**，也不在 MIT 许可覆盖范围内：

### 2.1 torikorean.com 40 音真人音频（仅个人学习，不可再分发）

- 历史个人构建曾从 `https://torikorean.com/audio/phonetics/` 获取 40 条字母真人音，版权归 torikorean（兔莉韩语）作者所有，**没有开源或商用许可**。
- 这些音频仅存于本地 `audio/letters-human/`，已被 `.gitignore` 排除；仓库不再包含下载脚本，也不得把这些音频或包含它们的安装包作为开源发行物发布。
- 正式的 40 音真人录音需自行录制（`tools/record-letters.html` + `scripts/import-letter-audio.mjs`）或取得版权方书面授权。

### 2.2 Microsoft Edge TTS 合成音频（仅作本地占位）

- `scripts/make-audio.py` 使用 Edge TTS（`ko-KR-SunHiNeural` / `ko-KR-InJoonNeural`）生成的 MP3 仅用于个人离线学习与开发占位，**不作为发布版资产**；`*.mp3` / `*.wav` 已被 `.gitignore` 排除，不随仓库分发。
- 公开二进制发行前，需将占位音频替换为自录录音、CC0 或取得明确再分发许可的音源，或选择发布不含音频的源码版本。

### 2.3 词频参考表（CC BY-SA 4.0，不作为构建依赖分发）

- `content/raw/ko_50k.txt` 来自 [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords)（基于 OpenSubtitles 语料，CC BY-SA 4.0），仅用于早期选词研究；已从仓库移除并加入 `.gitignore`，构建不依赖该文件。
- 如自行获取并生成衍生词表对外分发，需保留署名并以 CC BY-SA 4.0 相同许可分发衍生数据。

## 3. 对原创内容的声明

- `content/` 下的 40 音、音变、句型、词汇、场景句、阅读、短剧、方法课等学习内容由本项目原创编写；产品思路曾研究 torikorean.com 等语言学习产品，但**不包含其文案、题库、音频、角色、插画或界面素材**。
- `docs/` 中的竞品研究文档仅作事实性记录与设计参考，不代表复制其受版权保护的表达。
- 若发现任何来源标注遗漏，请通过 Issue 联系维护者，我们会及时更正。

## 4. 二进制发行清单（发布前检查）

```text
[ ] 40 音真人录音：自录（tools/record-letters.html）或书面授权，不得使用 torikorean 音频
[ ] 全部展示句音频：自录 / CC0 / 获授权音源；不得包含 Edge TTS 占位音频
[ ] 重新运行 python scripts/audit-audio-license.py（或人工核对音频来源清单）
[ ] THIRD_PARTY_NOTICES.md、TRADEMARK.md、LICENSE、OFL.txt 随发行物附带
[ ] 发布说明标注：音频素材许可以及哪些文件不在 MIT 许可内
```