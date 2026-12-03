# 开源资料清单（可直接接入 hangul-30）

> 目的：为 M1–M4 备齐「词、句、音、字、图标」，每一份都写清**从哪来、许可如何、能拿它做什么、不能做什么**。
> 访问与实测时间：2026-12 上旬。许可会变，接入前以资源页原文为准；本文件记录结论，不替代许可原文。

---

## 一、一句话结论

30 天课程真正需要的外部资料只有五类，全部有可用的开放来源：

| 缺口 | 选谁 | 许可 | 结论 |
| --- | --- | --- | --- |
| 200 主动词 + 400 被动词的**释义、例句、分级** | 韩国国立国语院「한국어기초사전」Open API | 공공누리 第1유형（出处标注，允许商用与改作） | **首选**，字段完整，含中文翻译与初/中/高分级 |
| 词的**出场顺序** | hermitdave/FrequencyWords（ko_50k） | 内容 CC BY-SA 4.0 | 只做排序参考，**不能当词表直接用** |
| 单词 / 例句的**音频** | 自录 40 音 + Piper 本地 TTS + Lingua Libre 补充 | 混合（见 §2） | 自录解决对立对，TTS 解决量 |
| **韩文 UI 字体** | Pretendard | SIL OFL 1.1 | 可商用、可嵌入、可改 |
| **开放教材做结构参照** | Beginning Korean 1 / YSK 系列 | CC BY-NC | 只读顺序，不搬课文 |

一句话记住边界：**词义和例句可以用官方开放 API，音频不能用别人的课程音轨，紧音/送气/收音的听辨只能自录。**

---

## 二、音频：三条路线与推荐配比

这是整个项目最容易踩坑的地方。开放语音库几乎都是「整句朗读」，拿不到干净的单音；而 40 音恰恰需要单音与最小对立对。

| 路线 | 具体资源 | 能解决什么 | 短板 | 建议占比 |
| --- | --- | --- | --- | --- |
| A. 自录 | 手机或电脑自带麦克风，安静房间 | 40 个字母音 + 40 组最小对立对（ㅂ/ㅃ/ㅍ、ㄷ/ㄸ/ㅌ、ㅈ/ㅉ/ㅊ、ㅅ/ㅆ、ㄱ/ㄲ/ㅋ）+ 7 个收音 | 需要本人录音，30–40 分钟一次性投入 | **字母与对立对 100% 用 A** |
| B. 本地 TTS | Piper + `ko_KR-kss-medium` | 170 张词卡 + 例句、150 句的批量音频，可随时重生成 | 紧音/送气区分不牢，语调偏平 | 词汇与句子约 90% 用 B |
| C. 开放语料 | Lingua Libre、Common Voice、KSS | 真人示范、听辨题素材、语调参考 | 覆盖零散、需逐条核验许可、要切分对齐 | 补充与抽检，不超过 10% |

**为什么不用 Zeroth 的 52 小时**：那是新闻朗读，且是整句，要取单词得做强制对齐，成本高于收益。它的真正价值是**发音词典（lexicon）与语言模型**，可用来校验 g2pk2 生成的发音，不入音频。

**为什么 KSS 只能做长句示范**：12,853 条单女声录音室音频，音质最好，但许可是 CC BY-NC-SA 4.0，**明确禁止商用**；一旦将来把安装包发给别人，就越界了。自用可以，随包分发不行。

### 各资源细则

| 资源 | 内容与规模 | 许可 | 能做什么 | 不能做什么 |
| --- | --- | --- | --- | --- |
| **Lingua Libre** | 韩语约 1,024 条录音 / 1,011 个唯一词 / 8 位说话人 | 平台默认 CC BY-SA 4.0，**逐文件不同**（有 CC0，也有 CC BY-SA） | 挑选高频词做真人示范、做「多说话人」听力变体 | 不能假定整批同许可；不能用于紧音对立对教学（无最小对立设计） |
| **Mozilla Common Voice** | 韩语在列，CC0；23.0 起只经 Mozilla Data Collective 分发 | CC0 | 做听辨噪声题、口音多样性；可商用 | 句子级，取不出单音；需自己切分 |
| **Zeroth-Korean**（OpenSLR SLR40 / HF `Bingsu/zeroth-korean`） | 训练 51.6 h（22,263 句 / 105 人）+ 测试 1.2 h；**含 lexicon、LM、morfessor** | CC BY 4.0 | 取发音词典校验、做 G2P 回归测试 | 新闻域、整句；2.68 GiB 下载，不适合进安装包 |
| **KSS**（HF `Bingsu/KSS_Dataset`） | 12,853 文件 / 12 h+，单女声，44.1 kHz | CC BY-NC-SA 4.0 | 长句、语调、连读示范（自用） | 任何商用；随包分发给他人 |
| **Tatoeba 音频** | 韩语句子 + 部分真人录音 | 文本 CC BY 2.0 FR；**音频逐条许可不同**（可能含 NC 或不可外用） | 句子素材、少量真人句音 | 不能整批打包；必须按 `sentences_with_audio` 逐条核对 |
| **krdict 发音字段** | 只有谚文标音（`pronunciation`），无音频 | 随 API | 生成「写法 → 实际读法」对照 | 别指望它给音频 |

> 结论：**音频不要「找一个大库全包」**，而是「自录 80 条关键音 + TTS 批量生成 + 少量真人补充」，这样许可最干净、质量最可控。

---

## 三、词表与词典

### 3.1 krdict Open API（首选，整个内容层的地基）

- 地址：https://krdict.korean.go.kr/api/search（检索）、https://krdict.korean.go.kr/api/view（词条详情）
- 文档（中文）：https://krdict.korean.go.kr/chn/openApi/openApiInfo
- 数据门户：https://www.data.go.kr/data/15040738/openapi.do
- 许可：공공누리 第1유형（출처표시）——**允许商用、允许改作，只需标注出处**；政策原文 https://www.korean.go.kr/front/nuri/pageView.do?mkn=3&page_id=P000189
- 配额：每日 50,000 次（够把 500 词 × 详情全量拉一遍还有富余）
- 关键字段：`word`、`pronunciation`、`pos`、`sense`（释义）、`translation`（含中文，`trans_lang=11`）、`example`（例句）、`word_grade`（초급/중급/고급）、`link`
- 用法：按 `word_grade=초급` + 词频排序，直接产出「200 主动词 + 400 被动词」的候选池；释义与例句自带，只需自己重写讲解与练习，**例句可引用但必须标注出处**。
- 注意：需要先申请 API Key（32 位十六进制），返回 XML，需自己转 JSON。

### 3.2 FrequencyWords（排序参考，不能当词表）

- 仓库：https://github.com/hermitdave/FrequencyWords
- 文件：`content/2018/ko/ko_50k.txt`，50,000 行，695 KB（已实测下载，见 §7）
- 许可：代码 MIT，**内容 CC BY-SA 4.0**（源自 OpenSubtitles 2018 字幕）
- 实测前 20 行：`내가 39801 / 그 35563 / 난 35163 / 내 33774 / 안 32915 / 수 32814 …`
- 结论：**全是口语变形、代词、助词碎片**（내가、거야、있어），直接当词表会教出一堆错形。正确用法只有两个：
  1. 给 krdict 的初級词打「日常出现频率」分，用于 30 天内排序；
  2. 做「伪朋友/高频口头禅」专题的候选来源。
- 若要清洗：先做词形还原（g2pk2 或 mecab-ko），再与 krdict 表头做交集，映射不上的丢弃。官方帮助页给过清理与切分命令：https://lingualibre.org/wiki/Help:How_to_create_a_frequency_list%3F

### 3.3 其他

| 资源 | 许可 | 判断 |
| --- | --- | --- |
| Wiktionary 韩语词条 | CC BY-SA 4.0 | 可用，但释义质量不如 krdict，只做补充 |
| **kengdic** | 仓库**未标注许可**（第三方索引标注 "No license specified"） | **不采用**，法律状态不明 |
| GitHub 上的 TOPIK 词表仓库 | 多数无 LICENSE 或来源不明 | 不采用；需要分级词表就用 krdict 的 `word_grade` |
| 韩语形态素分析器（mecab-ko / khaiii） | 各自许可不同（GPL/Apache 混杂） | 仅本地清洗用，不塞进 App 依赖 |
| **kimchi-grammar**（Alaanor/kimchi-grammar） | **CC-BY 4.0** | 易混语法点对照 YAML（은/는 vs 이/가、에게/한테/께、만/뿐/밖에），可作 W3 讲解骨架，需署名 |

---

## 四、句子语料

| 资源 | 许可 | 用途 | 红线 |
| --- | --- | --- | --- |
| krdict 例句 | 同上（1유형） | 150 场景句的**参考原型**，自己改写 | 引用需标出处；不要整段照抄当作自写 |
| Tatoeba 文本 | CC BY 2.0 FR | 找「韩–中」句对的思路参考 | 需署名；不能声称原创 |
| **모두의 말뭉치**（国立国语院语料库） | 实名注册 + 申请审批（约 5 个工作日，30 天内最多 3 次下载），**仅限申报用途，不得转让，公开结果需事先批准** | 只能自己私下做统计分析 | **绝不能入仓、不能打包、不能出现在示例数据里** |
| **AI Hub 韩语数据集** | 同类限制（申请制、禁止再分发） | 同上 | 同上 |
| StyleKQC | CC BY-SA 4.0 | 30,000 条命令句，可做「命令/请求」句型变体 | 域偏 AI 助手，语气不日常，需改写 |

判断标准很简单：**要打包进安装包的内容，只能来自 CC0 / CC BY / 공공누리1유형；申请制语料一律出局。**

---

## 五、TTS：唯一能「离线批量造音频」的路

| 组件 | 许可 | 说明 |
| --- | --- | --- |
| **Piper**（`rhasspy/piper`） | 代码 MIT | 本地离线、CPU 可跑、命令行批量合成，Windows 有预编译包 |
| **`ko_KR-kss-medium`** voice | **CC BY-NC-SA 4.0** | 官方 voice 库中的韩语条目，训练自 KSS；音质自然，但**非商用 + 同协议** |
| **piper-plus** | MIT | Python 封装，含韩语支持，便于脚本化 |
| **g2pk2** | Apache-2.0（以 piper-plus 依赖声明为准，接入前复核） | 韩语 G2P：把표기转成实际发音，自动生成「写法 vs 读法」对照 |

- voice 库：https://huggingface.co/rhasspy/piper-voices
- 许可评测（第三方，含逐 voice 许可表）：https://loudness.ai/research/piper-tts-voices-ranked/

**许可怎么算**：生成出来的 wav 保守视为衍生作品 → 需署名 + 以 CC BY-NC-SA 4.0 提供 + 不得商用。对「本地自用、只自己听」完全够用；**如果哪天要把安装包发给朋友，必须换成自录或换成可商用 voice**，这条写进 `docs/04-sources.md` 的红线里。

**工程建议**：音频不进 Git（`audio/` 只存 manifest 与自录源文件），TTS 产物在构建时生成并随包。这样既能重生成，也不把 60 MB 二进制塞进版本库。

---

## 六、字体与图标

| 资源 | 许可 | 用途 | 注意 |
| --- | --- | --- | --- |
| **Pretendard** | SIL OFL 1.1（https://raw.githubusercontent.com/orioncactus/pretendard/v1.3.9/LICENSE） | 韩文 UI 主字体，한글 字形比 Noto 更紧凑 | OFL 要求保留许可文件；**修改版不得使用保留字体名** |
| Noto Sans KR | OFL 1.1 | 缺字回退 | 体积大，做子集 |
| **Lucide** 图标 | MIT（ISC 系） | 播放、录音、复习、进度图标 | 保留版权声明 |
| Fontsource | — | 按需取 Pretendard 子集，免自己裁 | 只做分发渠道 |

Android 端注意：韩文字体不要依赖系统字体（各厂商定制差异大），字体随包。

---

## 七、实测记录（避免下次重复踩）

| 检查项 | 结果 |
| --- | --- |
| `raw.githubusercontent.com` 直连 | **失败**（SSL 连接建立不了，curl code 35） |
| `cdn.jsdelivr.net` | 失败（000） |
| `fastly.jsdelivr.net` | **成功 200，695,053 bytes** |
| `gcore.jsdelivr.net` | 成功 200，695,053 bytes |
| 下载结果 | `content/raw/ko_50k.txt`，50,000 行，与上游一致 |
| krdict API | 未实测（缺 API Key）；字段结构以官方中文文档为准 |
| 모두의 말뭉치 | FAQ 页可读，无直接下载入口，只能走申请 |

**可用镜像命令（已验证）**：

```powershell
curl.exe -L -o content/raw/ko_50k.txt `
  "https://fastly.jsdelivr.net/gh/hermitdave/FrequencyWords@master/content/2018/ko/ko_50k.txt"
```

若镜像也挂，回退到 `https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/ko/ko_50k.txt` 并挂代理。

---

## 八、M1 最小可用清单（只拿这些，别贪）

| # | 取什么 | 体积 | 落到哪 | 做什么用 |
| --- | --- | --- | --- | --- |
| 1 | `ko_50k.txt` | 695 KB | `content/raw/`（已就位） | 给 krdict 初級词排频 |
| 2 | krdict 500 词详情（XML→JSON） | < 5 MB | `content/raw/krdict-beginner.json` | 释义 / 例句 / 中文翻译 / 分级 |
| 3 | `ko_KR-kss-medium` onnx + config | 约 60 MB（构建时取，不入库） | `audio/tts/`（.gitignore） | 批量生成词与句音频 |
| 4 | Pretendard 子集（woff2） | 1–3 MB | `app/assets/fonts/` | 双端 UI |
| 5 | Lucide 选定图标（SVG） | < 100 KB | `app/assets/icons/` | 界面 |
| 6 | 自录 40 音 + 40 对立对 | 约 5 MB | `audio/recordings/` | 发音与听辨题库 |
| 7 | `audio/manifest.yaml` | 几 KB | `audio/` | 每条音频的来源/许可/是否合成 |

合计需压进 **45 MB 以内**（预算与分解见 `03` 第九节；音频 33MB + 壳 12MB + 字体 3MB 已接近上限，超了先降音频码率）。

---

## 九、三条许可红线（写进校验脚本）

1. **NC 不出包**：任何标注 NC 的资源（KSS、Piper 韩语 voice、Beginning Korean）只能本地自用；一旦分发安装包，先替换。
2. **SA 会传染**：CC BY-SA 4.0 的音频/文本若被改作并分发，同目录衍生需同协议；为省事，`audio/` 按来源分目录，别混装。
3. **每条音频都要能回答四个问题**：作者是谁、原始链接、什么许可、改了什么。答不出的音频不进 manifest，也就进不了 App。

署名模板（写进 `audio/README.md` 与关于页）：

```
“<资源名>” by <作者/机构>, <原始链接>, <许可名+版本>, <是否修改>。
```

---

## 十、M1 的三个动作（下一步就能开工）

1. **申请 krdict Key**，写 `scripts/fetch-krdict.mjs`：按 `word_grade=초급` 拉 500 词 → 输出 `content/raw/krdict-beginner.json`（含中文释义、例句、发音标音）。
2. **排序与筛选**：用 `ko_50k.txt` 给这 500 词打频次分，人工过一遍，定出 200 主动词 + 400 被动词的最终表（写进 `content/cards.yaml`）。
3. **音频流水线**：`scripts/gen-audio.mjs`（Piper 生成 + manifest 记录 + 缺音频校验），同时按 `audio/record-checklist.md` 自录 80 条关键音。

做完这三步，`content/` 与 `audio/` 就能支撑 M2 拼读器与 M3 SRS，且每一份素材的许可都可追溯。

---

## 十一、参考链接总表

| 类别 | 链接 |
| --- | --- |
| krdict API 文档（中文） | https://krdict.korean.go.kr/chn/openApi/openApiInfo |
| krdict 数据门户 | https://www.data.go.kr/data/15040738/openapi.do |
| 国立国语院版权政策 | https://www.korean.go.kr/front/nuri/pageView.do?mkn=3&page_id=P000189 |
| FrequencyWords | https://github.com/hermitdave/FrequencyWords |
| Lingua Libre 画廊 | https://lingualibre.org/gallery/ |
| Lingua Libre 频率表帮助 | https://lingualibre.org/wiki/Help:How_to_create_a_frequency_list%3F |
| Common Voice 数据集 | https://commonvoice.mozilla.org/datasets |
| Common Voice FAQ | https://commonvoice.mozilla.org/cjk/faq |
| Zeroth（OpenSLR） | https://openslr.org/40/ |
| Zeroth（HF 卡） | https://huggingface.co/datasets/Bingsu/zeroth-korean |
| KSS（HF） | https://huggingface.co/datasets/Bingsu/KSS_Dataset |
| Tatoeba 下载 | https://tatoeba.org/en/downloads |
| Tatoeba 许可说明 | https://en.wiki.tatoeba.org/articles/show/using-the-tatoeba-corpus |
| 모두의 말뭉치 | https://corpus.korean.go.kr/ |
| Piper | https://github.com/rhasspy/piper |
| Piper voices | https://huggingface.co/rhasspy/piper-voices |
| Piper voice 许可评测 | https://loudness.ai/research/piper-tts-voices-ranked/ |
| piper-plus | https://pypi.org/project/piper-plus/1.11.0/ |
| Pretendard 许可 | https://raw.githubusercontent.com/orioncactus/pretendard/v1.3.9/LICENSE |
| Beginning Korean 1 | https://open.umn.edu/opentextbooks/textbooks/beginning-korean-1 |
| YSK 系列（Penn） | https://web.sas.upenn.edu/ys-korean/about/ |
| YSK（WashU Pressbooks） | https://wustl.pressbooks.pub/koreanfirstlevel1/ |

---

## 十二、核验状态表（哪些已核、哪些还得回原页）

| 资源 | 状态 | 依据 | 待办 |
| --- | --- | --- | --- |
| krdict 许可（공공누리 1유형） | 已核 | 官方中文 API 文档 + 版权政策页 | 申请 Key 后核对字段名与配额 |
| krdict 字段（word_grade / translation） | 部分核 | 文档字段说明 | 拉一条真实 XML 响应验证 |
| FrequencyWords 许可 | 已核 | 仓库 README + 实际下载 50,000 行 | 无 |
| Lingua Libre 平台默认许可 | 已核 | 平台说明 | 抽样文件页（已见 CC0 与 CC BY-SA 各一例），批量前逐条过 |
| Common Voice 许可 | 已核 | 数据集页与 FAQ | 确认当前分发入口（Data Collective） |
| Zeroth-Korean 许可与规模 | 已核 | HF 数据集卡 | 只取 lexicon，不下载 2.68 GiB 音频 |
| KSS 许可 | 已核 | HF 数据集卡（CC BY-NC-SA 4.0） | 无（仅自用，不随包） |
| Piper 代码许可 | 已核 | 仓库 LICENSE（MIT） | 无 |
| Piper `ko_KR-kss-medium` 权重许可 | 部分核 | 第三方评测 + voices 目录 | 打开 voice 的 MODEL_CARD 原文确认 |
| Pretendard 许可 | 已核 | v1.3.9 LICENSE（OFL 1.1） | 打包时附 LICENSE |
| kimchi-grammar | 已核 | 仓库 LICENSE（CC-BY 4.0） | 引用时署名 |
| 教材 OER（Beginning Korean 1 / YSK） | 已核 | Open Textbook Library 条目 | 只看结构，不复制正文 |
| kengdic | 已核（无许可） | 仓库无 LICENSE | 不采用 |

---

## 十三、许可兼容矩阵（能不能混着装进一个包）

| 你的用途 | CC0 | CC BY | CC BY-SA | CC BY-NC(-SA) | OFL | MIT / Apache / BSD | 공공누리 1유형 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 本地自用（不分发） | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| 随包发给朋友（非商用） | ✅ | ✅ 需署名 | ✅ 需署名 + 衍生同协议 | ✅ 需署名 + 非商用 + 同协议 | ✅ 附许可、改名 | ✅ 保留声明 | ✅ 标出处 |
| 商用或售卖 | ✅ | ✅ 需署名 | ✅ 可商用，但衍生须同协议 | ❌ | ✅ 保留字体名规则 | ✅ | ✅ 标出处 |
| 修改后公开 | ✅ | ✅ 标注修改 | ✅ 同协议 | ✅ 非商用 + 同协议 | ✅ 改名 | ✅ 标注修改 | ✅ 标注修改 |

**混装规则**：一个目录里同时有 CC BY-SA 与 CC BY-NC 的音频时，整包按**最严**执行（NC-SA）。所以 `audio/` 必须按来源分目录：`self/`、`tts/`、`cc0/`、`cc-by-sa/`，各自独立 manifest，避免「一条 NC 污染整包」。

**三条判定口诀**：
1. NC 的只能自用，出包前必须换。
2. SA 的会传染同目录衍生，别和别的许可混放。
3. 每条音频都要能说出作者、链接、许可、改了什么。

---

## 十四、音频流水线（脚本级顺序）

```
1. 自录     record-checklist.md 逐条录：40 音 + 40 组对立对（约 35 分钟）
2. 归一化   ffmpeg -i in.wav -ac 1 -ar 44100 -b:a 64k out.mp3（自录保留 wav 源）
3. TTS      piper --model ko_KR-kss-medium.onnx --output_file out.wav < text.txt
4. 校验     时长偏差 ≤15%、采样率 44.1k、无静音段 >0.5s
5. manifest 写 license / source / synthetic / card_id（缺 license 直接失败）
6. 抽查     每天抽 10 条人耳过一遍，重点听紧音/送气/连音
```

`scripts/gen-audio.mjs` 只做三件事：读 `content/cards.yaml` 找缺音频的卡、调 Piper 生成、写 manifest。**不联网、不调用任何在线 TTS**，保证可重跑、可审计。
