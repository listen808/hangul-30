# 工具规格与数据契约 v1.1

> 本文定义数据与产品契约；M2/M3 已按此落地 Web 内核与 FSRS 调度，原生壳与 SQLite 仍在后续里程碑。
> 前提：单人使用、本地优先、Windows 桌面 + Android 手机、无后端、无账号、无云同步。
> v1.1 变更：形态从「单页静态站」改为「一套 Web 内核 + 两个原生壳」；Web 内核先用 localStorage，原生壳换 SQLite；音频改为随包分发；新增软键盘与局域网同步。
>
> **当前内容口径（0.23.0）**：40 字母 / 7 规则 / 32 例 / 15 组对立 / 48 句型（144 槽）/ 260 主动词 / 200 只读词 / 20 场景 230 句 / 387 卡 / 1012 个唯一 MP3 / 1015 条音频统计。下文早期章节中的 170/200 词、36 句型、16 场景、315 卡为历史基线；实际校验以 `scripts/build.mjs` 与 `data/content.bundle.json` 为准。

---

## 一、形态决策

| 方案 | 结论 | 理由 |
| --- | --- | --- |
| Web 内核 + Tauri 2（Windows）+ Capacitor 8（Android） | **采用** | 一套界面与逻辑，两个真安装包；录音、文件、SQLite 都有原生能力；不依赖浏览器和网络 |
| 纯 PWA | 备选（降级） | 零工具链，但安卓录音权限与离线音频体验差，Windows 只能「装个网页」 |
| Flutter 单栈 | 备选（重写） | 两端一致性好，但内容管线与网页生态要重做，历史文档与 YAML 契约浪费 |
| Electron + Capacitor | 不采用 | 安装包 100MB 起，为一个背单词工具不值 |

**技术基线**

| 层 | 选型 | 说明 |
| --- | --- | --- |
| 界面 | 原生 ES Modules + CSS，零框架 | 八个页面，不需要 React 的复杂度；后期要加框架也不阻塞 |
| 数据 | YAML → JSON bundle（构建期） | 内容可 diff，运行时只读 |
| 状态 | SQLite（`sqlite3` 语法，两端同构） | 桌面用 `tauri-plugin-sql`，安卓用 `@capacitor-community/sqlite` |
| 音频 | 预生成 mp3 + `<audio>` | 不用在线 TTS，不依赖系统语音包 |
| 录音 | 桌面 `cpal`/WebAudio 兜底；安卓 `MediaRecorder` | 存 app 私有目录，导出时才落用户可见目录 |
| 桌面壳 | Tauri 2（WebView2） | 安装包约 10–15MB；Win10 1803+ 自带 WebView2 的比例已很高 |
| 安卓壳 | Capacitor 8（Gradle） | 产出 APK，`minSdk 26`、`targetSdk 35` |

```
content/*.yaml ──build.mjs──> data/content.bundle.json ──打包──┐
                                                              ├─ Tauri(Windows) ──> .msi/.exe
app/src (HTML/CSS/JS) ────────────────────────────────────────┤
                                                              └─ Capacitor(Android) ──> .apk
进度：SQLite(hangul30.db) + 录音文件（私有目录）
```

---

## 二、页面与职责（标★为桌面主入口，标●为手机主入口）

| 页面 | 路由 | 解决什么问题 | 关键交互 | 端 |
| --- | --- | --- | --- | --- |
| 今日计划 | `/` | 打开就知道今天做什么 | 三块自动拼装、打勾、超时降级提示 | ★● |
| 字母训练 | `/hangul` | 40 音 → 拼块 → 盲拼 | 字母表点读；拼块生成器；听音写한글；3 秒计时 | ★ |
| 音变训练 | `/phonology` | 7 代表音 + 四条音变 | 规则卡 + 写法/实际发音对照 + 听辨选择 | ★● |
| 复习队列 | `/review` | 到期卡与错卡 | 四档评分，键盘 1–4 / 手机滑动手势 | ● |
| 卡片库 | `/cards` | 增删改卡、按 deck 过滤 | 从「今日新内容」生成草稿；伪朋友标记 | ★ |
| 学习台账 | `/library` | 记录在外部博主那里学到的点 | 粘贴链接 + 写 3 条收获 + 打标签；可一键转成卡片草稿 | ★● |
| 场景句 | `/phrases` | 230 句按 20 个场景取用 | 场景切换、A/B 角色、隐藏对方台词 | ●★ |
| 句型 | `/grammar` | 48 句型 + 替换练习 | 公式、5 例句、替换槽点选、cloze | ★ |
| 输出训练 | `/speak` | 开口与自评 | 跟读计时、0.8x 影子跟读、录音回放、四维自评 | ★（手机四维） |
| 进度 | `/progress` | 看见投入与短板 | streak、词量、拼读正确率、检查点曲线、错题 Top 10 | ★● |
| 设置 | `/settings` | 备份、同步、字体大小 | 导出/导入、局域网直传、主题 | ★● |

手机端不做长文讲解页，全部改成「一屏一题」；桌面端不做手势评分。

---

## 三、核心机制

### 1. 今日计划的拼装

```
输入：dayIndex、到期卡、昨日错卡、设备
输出：三个 block
  review = 到期卡（≤200）+ 昨日错卡（≤20）
  new    = curriculum[dayIndex].items（字母组/词表/句型）
  speak  = curriculum[dayIndex].speakTask
整合日 → new 置空，改「清账 + 复述」
缺勤 ≥ 2 天 → 新卡量降 5，先清欠账
手机端 → new 里的「输入型」子项自动替换为「选择型」
```

### 2. SRS 调度

- Web 内核已接入 **ts-fsrs 6**（MIT），目标留存 0.90，最长间隔 60 天，四档评分；原生 SQLite 壳再换 `fsrs-rs`（BSD-3-Clause），两边共用同一套状态字段。
- **首版取舍**：关闭 `1m 10m` 短期学习步。一次会话 45–60 分钟，等 10 分钟再复习会打断流程；`again` 直接排到次日，`hard / good / easy` 分别约 2 / 3 / 8 天起步。
- 新卡仍按**周预算**设计：W1 60、W2 84、W3 86、W4 30，合计 260 张（见 `02` 第八节）。Web 内核当前用每日上限 14 张近似执行；周预算硬约束留到原生 SQLite 壳。
- 评分四档 `again / hard / good / easy`，与 Anki 语义一致，便于将来导出。
- 旧版固定间隔记录（`interval / due / reps`）在首次评分时按 `stability = interval` 迁移，不丢到期日。
- 一卡一知识点；正面只有韩文，罗马音不进卡面；背面 = 中文释义 + 一个例句 + 音频。
- 反向卡只对 200 个主动词开启，用「说出/输入」而非「认出」。

### 3. 拼读器（差异化能力）

- 三段选择：初声 19 / 中声 21 / 终声 27，实时渲染拼块并播放。
- 「写法 vs 实际发音」并列：终声非代表音时自动提示代表音（값 → [갑]）。
- 盲拼听写：播放音节 → 输入한글 → 判分，错三次进错题卡。
  - 桌面：内置**两벌式软键盘**（自绘，不依赖系统韩语输入法），也支持系统 IME。
  - 手机：不要求打字，改成「从 6 个音节块里选出听到的那个」。
- **查缺补漏模式**（对标 EZ韩语朴老师的发音总复习）：跑一遍 40 音快测，按错误率与反应时排出「最弱 5 个」，当天只循环这 5 个，不要求按字母表顺序线性过关。
- 3 秒计时：随机 20 词逐个倒计时，产出「拼读正确率」。

### 4. 判分与错误分类（拼读器的核心）

判分不是「对/错」两态，而是**定位到字母级**——这是从 HanGeul 借来的交互，也是我们和普通背单词 App 的分界。

**归一化**：输入先做 NFKC、去空格、全角转半角，再按 Unicode 规则分解为初声 / 中声 / 终声三段（`가` → `ㄱ · ㅏ · ∅`）。

**比对**：按音节逐位对齐，用带位置权重的编辑距离；每音节三位（初/中/终），允许长度 2–4 音节。

**错误分类法**

| 代码 | 类型 | 示例 | 判定 |
| --- | --- | --- | --- |
| C1 | 松/紧/送气混淆 | 가→까、다→타 | 错 |
| C2 | 元音混淆 | 거→고、크→쿠、배→베 | 错 |
| C3 | 漏终声 | 강→가 | 错 |
| C4 | 终声用了非代表音 | 값 写成 갑（实际读 [갑]） | **通过**，标「标准发音」 |
| C5 | 终声混淆 | 간→감、달→단 | 错 |
| C6 | 音节顺序颠倒 | 나라→라나 | 错 |
| C7 | 非谚文输入（拉丁/汉拼） | ga→가 | 错，并提示「不要用罗马音」 |
| C8 | 词首略送气误判 | 가 听成 카 | 错，进「词首略送气」专项 |

**计分**：全对 = 正确；仅 C4 = 通过（记录为「写法-读法差异」，不进错题）；其余 = 错。反应时单独记录，超过 3 秒记「慢但对」，不影响正确率但计入弱项排序。

**弱项排序**：`score = 错误×2 + 慢×1`，按字母聚合，取 Top 5 作为次日「查缺补漏」内容。

**句型判分**：只校验关键槽位（助词、词尾、语序），并维护一份「可接受变体表」（如 은/는 在对比语境下互换）。语义正确但形式不在表内的答案判「待确认」，不自动通过——避免把错误写法固化成习惯。

**自评分数不进算法**：录音自评只写 `checkpoint`，不参与 SRS 调度，防止主观打分污染间隔。

### 5. 输出训练

- 跟读：逐句播放 → 录音 → AB 对比回放。
- 影子跟读：0.8x / 1.0x 双速，原声不停顿，用户滞后 1–2 词复述。
- 自评量表：四维（流利度、连音、语调、准确度，1–5 分），desktop 与手机同一套（0.6.1 起手机也显示四维）。
- 录音默认保存在浏览器 IndexedDB；导出 `.h30` 时把录音 base64 一并写入，恢复时重新落回 IndexedDB。

> v0.6.4 已实现四维自评、AB 回放、`MediaRecorder` 录音、IndexedDB 持久化（展示最近 30 条，可回放/删除）与 `.h30` 备份恢复。`.h30` 是单文件 JSON 容器：`format/version/app/exportedAt/checksum/progress/recordings[{id,task,scene,kr,createdAt,duration,mime,data}]`；`checksum` 为 0.14.0 新增，旧包可缺省；普通进度 JSON 不含录音。安卓导出通过 `H30Native` 写入缓存并打开系统分享，桌面走浏览器下载；导入文件选择器不限制 MIME，兼容 BOM。SQLite 索引仍未做。
>
> v0.7.0 追加三个状态块：`check{runs,last}` 存 20 词拼读自测结果，`checkpoints{D7,D14,D21,D30}` 存拼读正确率/四维均分/录音次数，`grammar.practiced{pattern:word}` 存 90 个替换槽的练习计数。新增路由 `#/check` 与 `#/grammar`；底栏仍是 6 项，入口放在今日页快捷格。拼读测试用 3 秒倒计时 + 用户自判，不接 ASR；句型替换用“按公式口头换词 + 说对/还不熟自评”，不自动判分。
>
> v0.8.0 追加两个页面与状态块：`phonology{runs,last}` 存 20 例音变自测历史（最近 12 次），`intro{attempts}` 存最近 4 次 1 分钟自介（`id/at/duration/task/label`）。`#/phonology` 分 4 规则展示写法→实际发音，20 题混合出题、三选一自动判分、错题回看；`#/intro` 用 15 句模板 + 60 秒倒计时，到 0 自动停，录音入同一 IndexedDB，最近两次并排看时长、分别播放。两者仍不接 ASR，只提供自查证据；`.h30` 会把新增状态随 progress 一起带走。
>
> v0.9.0 追加 `library{refs,drafts}` 与影子跟读。`#/library` 只存外部素材链接与笔记：平台、博主、链接、标题、3 条收获、标签、对应天数；支持新增/编辑/删除，每条可一键生成/更新卡片草稿，草稿只是文本，不自动进 SRS。`#/speak` 增加 0.8x / 1.0x 影子跟读，从当前句连续播到本场景末句，原声不停顿、不逐句暂停；速度偏好存 `settings.shadowRate`。两者仍全部本地、无网络抓取、无账号。
>
> v0.10.0 追加 `customCards[]` 与 `ui.phraseRole`。`#/cards` 增加自制卡：正面、背面、来源链接，可新增/编辑/删除；卡片以 `deck:'custom'` 并入同一套 FSRS，排在新卡队列最前，删除时同步清掉该卡调度状态。学习台账的草稿可「转为卡片」，同一台账只保留一张对应自制卡，更新草稿会更新已有卡。`#/phrases` 增加角色练习：`ui.phraseRole` 为 `off/A/B`，按句子顺序交替分配 A/B；选 A 或 B 后，己方台词直接显示，对方台词收进可展开的 `<details>`，不丢播放与中文开关。卡片回合增加「结束这一轮」，不必评完才能退出。全部仍只在本机，随 `.h30` 的 `progress` 一起备份。
>
> v0.11.0 给音变自测加第二种模式：`phonology.listenRuns` / `listenLast` 单独存「听音选写法」的最近 12 次与最近结果；`phonology.runs` / `last` 保留「看字选音」。听音模式只播该例的实际发音 MP3，题干不显示韩文，三个选项都是同规则例词的**写法**；答对判定为选中正确写法。进入每题自动播一次，可点圆钮重播；错题回看列出正确拼写、你选的写法与规则。两套模式在原 20 例句库上混排出题，均不联网、不接 ASR。
>
> v0.12.0 补 `phonology.finalSounds[7]` 与 `phonology.finalRuns` / `finalLast`。`#/phonology` 增加「7 代表音」区块：ㄱ k / ㄴ n / ㄷ t / ㄹ l / ㅁ m / ㅂ p / ㅇ ng 七个代表音，各带例词、中文、家族（如 ㄷ·ㅅ·ㅆ·ㅈ·ㅊ·ㅌ·ㅎ 都归 t）与逐词离线音频；点例词直接播放。专项测为「词 → 选收音」7 题，显示一个词，从 7 个代表音中选尾音类别，答对判定 `choice === '<letter> <sound>'`，结果单独存最近 12 次；错题列出正确类别与所选项。页脚按「7 代表音 ≥80% 且 20 例任一模式 ≥80%」计算结营线，三个结果都随 `.h30` 的 `progress` 备份。

### 6. 进度同步（无云）

| 方式 | 适用 | 机制 |
| --- | --- | --- |
| 导出/导入 | 任意 | 生成 `.h30`（v0.6 为 JSON 容器：`progress` + `recordings` base64），另一端点「导入」；M6 可换 zip 容器 |
| 局域网直传（M6 可选） | 同一 WiFi | 0.16 用 WebRTC data channel，手动交换一次邀请码/应答码；无服务器、无临时端口，接收端先备份再覆盖 |

冲突规则：**按 `updatedAt` 取新**，覆盖前把旧库改名 `hangul30.db.bak-<时间>`，永不静默丢失。

---

## 四、数据契约 v1（内容侧）

### 4.1 `content/hangul.yaml`

```yaml
version: 1
letters:
  - id: "ㄱ"
    kind: consonant          # consonant | vowel
    class: plain             # plain | tense | aspirated | initial-aspirated | nasal-liquid | basic | compound
    romanization: "g/k"      # 仅检索用，不进 UI 主展示
    initial_sound: "g"
    final_sound: "k"         # 代表音；元音为 null
    stroke_count: 2
    examples: ["가", "고", "김"]
    confusable_with: ["ㄲ", "ㅋ"]
```

约束：40 个基础字母全覆盖；`final_sound` 只允许 `k n t l m p ng` 七个值；`class` 五组必须齐全（对应 Candy 的辅音五讲）。

### 4.2 `content/phonology.yaml`

```yaml
version: 1
rules:
  - id: "liaison"
    name: "连音"
    priority: 1
    trigger: "终声 + ㅇ开头的音节"
    formula: "받침 移到下一音节初声"
    examples:
      - written: "한국어"
        pronounced: "한구거"
        zh: "韩语"
```

四条主音变（liaison / nasalization / tensification / h-weakening）为 `priority: 1`；ㅢ、ㅈㅉㅊㅅㅆ 特殊规则为 2。

### 4.3 卡片来源（`content/*.yaml` 派生，不手写 `cards.yaml`）

卡片不单独维护：`scripts/build.mjs` 从五份内容源派生 260 张，避免同一词在词表和卡表两处改漏。

| 来源 | 卡片 id | deck | 数量 |
| --- | --- | --- | --- |
| `hangul.yaml` 每个字母 | `a-<字母>` | `hangul.letters` | 40 |
| `phonology.yaml` 每个例词 | `p-<rule>-NN` | `phonology.rules` | 20 |
| `grammar.yaml` 每个句型 | `g-NN` | `grammar.pattern` | 30 |
| `vocab.yaml` 每个词 | `v-NNNN` | `vocab.core` | 170 |

如需单独补卡（例如临时加一条易错对），可放可选文件 `content/cards.yaml`，字段如下，构建时追加并在 id 唯一性检查中一并校验：

```yaml
version: 1
cards:
  - id: "x-001"
    deck: "vocab.core"
    prompt: "먹다"
    answer:
      zh: "吃"
      pos: "verb"
      example_kr: "밥을 먹어요."
      example_zh: "吃饭。"
    tags: ["sov", "해요体", "food"]
```

约束：`prompt` 禁止拉丁字母；词汇卡 `example_kr` 必填；`audio` 缺失时构建警告，运行时退化为「无音频」而不是在线 TTS。句型卡 `audio: null`（由例词/例句音频覆盖，不单独配），其 `answer.examples` 必须保留全部 5 条例句。

### 4.4 `content/phrases.yaml`

```yaml
version: 1
scenes:
  - id: "ordering"
    zh: "点餐"
    day: 11
    items:
      - kr: "이거 주세요."
        zh: "请给我这个。"
        reply: "네, 여기 있어요."
        tags: ["请求", "-아/어 주세요"]
        audio: "audio/phrases/p-ordering-01.mp3"
```

### 4.5 `content/grammar.yaml`

```yaml
version: 1
patterns:
  - id: "g-16"
    pattern: "-이에요/예요"
    zh: "是……"
    function: "判断"
    day: 16
    formula: "名词 + 이에요（有收音）/ 예요（无收音）"
    examples:
      - kr: "저는 학생이에요."
        zh: "我是学生。"
    substitutions: ["학생", "회사원", "중국 사람"]
```

### 4.6 进度库（SQLite `hangul30.db`）

```sql
-- 元信息
CREATE TABLE meta(key TEXT PRIMARY KEY, value TEXT);           -- schema=1, startDate, dayIndex, updatedAt

-- 卡片状态（FSRS 字段）
CREATE TABLE card_state(
  card_id TEXT PRIMARY KEY,
  state TEXT,          -- new | learning | review | relearning
  due TEXT,            -- ISO8601
  stability REAL, difficulty REAL,
  reps INTEGER, lapses INTEGER,
  last_review TEXT
);

-- 每日会话
CREATE TABLE session(
  date TEXT PRIMARY KEY, minutes INTEGER, new_cards INTEGER,
  reviews INTEGER, speaking INTEGER, device TEXT
);

-- 检查点（D7/D14/D21/D30）
CREATE TABLE checkpoint(
  key TEXT PRIMARY KEY, value REAL, note TEXT, created_at TEXT
);

-- 错题
CREATE TABLE mistake(card_id TEXT PRIMARY KEY, count INTEGER, last TEXT);

-- 录音索引
CREATE TABLE recording(
  id TEXT PRIMARY KEY, task TEXT, path TEXT,
  duration REAL, score_fluency INTEGER, score_linking INTEGER,
  score_intonation INTEGER, score_accuracy INTEGER, created_at TEXT
);

-- 外部素材台账（只存链接与笔记，不缓存任何视频/音频）
CREATE TABLE external_ref(
  id TEXT PRIMARY KEY,
  platform TEXT,          -- douyin | bilibili | other
  creator TEXT,           -- EZ韩语_朴老师 / Candy老师
  url TEXT, title TEXT,
  learned TEXT,           -- 3 条收获，换行分隔
  tag TEXT,               -- 发音 | 语法 | 口语 | 场景
  day INTEGER,            -- 对应课程第几天
  created_at TEXT
);
```

迁移规则：`schema` 只增不减；新增字段必须给默认值；迁移脚本按 `schema` 版本顺序执行，失败则回滚并保留 `.bak`。

### 4.7 `audio/manifest.json`（音频的身份证）

实际产物为 JSON（脚本 `scripts/make-audio.py` 生成），全局记录音色与许可，逐条记录路径与文本：

```json
{
  "voice": "ko-KR-SunHiNeural",
  "rate": "-5%",
  "synthetic": true,
  "license": "Edge TTS 合成音，仅个人离线学习；不随仓库分发，发布前替换字母音。",
  "generatedAt": "2026-12-04T20:00:00+08:00",
  "items": [{ "path": "audio/vocab/v-0001.mp3", "text": "사랑", "key": "v-0001" }]
}
```

**当前校验规则**（`build.mjs`）：230 张卡的 `audio` 文件必须存在，150 句场景音按 `<scene>-NN.mp3` 计数；缺失只警告，发布前应升为失败。逐条的 `source / speaker / duration / bitrate` 尚未强制，等真人音替换时再补；`synthetic: true` 的条目不得作为最小对立对或发布版字母音。无 manifest 条目的文件不得进包。

---

## 五、构建与校验

```
node scripts/build.mjs
  1. 读 content/*.yaml
  2. 校验：字母 40 全覆盖、class 五组齐全、final_sound 合法、
          卡总量 260（字母 40 / 音变 20 / 词 170 / 句型 30）、
          卡片 prompt 无拉丁字母、例句非空、id 唯一、audio 文件存在、manifest 许可非空
  3. 输出 data/content.bundle.json（按 deck/scene/pattern 建索引）
  4. 输出 data/schema.snapshot.json（字段快照，供 diff）
  5. 汇总 audio 总大小，超过 35MB 告警（安装包硬门槛 45MB）
```

校验失败即构建失败，不允许「先跑起来再说」。

---

## 六、音频策略（随包分发）

| 场景 | 方案 | 备注 |
| --- | --- | --- |
| 字母、单词、例句 | 预生成 mp3，打进安装包 | 不用在线 TTS；TTS 只用于开发期占位并标 `synthetic` |
| 最小对立对（달/탈/딸 等） | 必须真人 | 三条音变与紧音/送气题同理 |
| 场景句 | 真人录音，男女各一 | 对话需要 A/B 两个音色 |
| 影子跟读 | 30–60 秒片段，引用公开音频只做本地缓存 | 不入仓库，不随包分发 |

体积预算：字母 40 × 2 版本 ≈ 1MB；词 170 ×（词 + 例句）≈ 12MB；句 150 × 2 角色 ≈ 18MB；音变例词 20 ≈ 2MB。合计 33MB 左右，加上壳与字体后需压进 45MB（见第九节）。

`audio/manifest.yaml` 记录：文件、来源（自录/授权/TTS）、许可、时长、采样率。无 manifest 条目不得进包。

---

## 七、里程碑与验收

| 阶段 | 完成定义（DoD） |
| --- | --- |
| M1 数据骨架 | 260 张卡（40 字母 / 20 音变 / 170 词 / 30 句型）+ 150 句 + 40 字母字段 + 4 条音变入库，`build.mjs` 通过 |
| M2 拼读器 | 拼块生成、盲拼听写（含软键盘）、3 秒计时可用，D7 测试能出分 |
| M3 SRS | FSRS 跑通，队列与四档评分可用，SQLite 读写正常，可导出 |
| M4 语料 | 150 句与音频齐备，场景对话模式可用 |
| M5 输出 | 录音、回放、自评量表、进度看板可用，D26/D29 可对比 |
| M6 双端 | Windows 安装包装好即用；APK 装到真机；离线可用；导出包能在两端互导 |

每个里程碑只依赖前一个，不并行铺摊子。

---

## 八、已知风险与降级

| 风险 | 影响 | 降级方案 |
| --- | --- | --- |
| 两条工具链（Rust + JDK/Android SDK） | 环境搭不起来，M6 卡住 | 先出 Windows 版；安卓先用 PWA 顶着，等环境就绪再包壳 |
| WebView2 缺失（老 Win10） | 桌面装完打不开 | 安装包内置 WebView2 bootstrapper，检测后自动装 |
| 安卓系统无韩语输入法 | 盲拼题型不可用 | 手机端改选择题；桌面端用内置软键盘兜底 |
| 录音权限被拒 | 输出模块不可用 | 只保留「跟读计时 + 自评」；录音入口提示去系统设置开启 |
| 两端进度分裂 | 数据不一致 | 导出/导入 + 局域网直传；导入前自动备份 |
| 音频体积失控 | 包过大 | 单词音频 64kbps 单声道；例句只对 200 主动词提供 |

---

## 九、性能与体积预算

| 指标 | 目标 | 测法 | 超限动作 |
| --- | --- | --- | --- |
| 冷启动 | 桌面 ≤ 1.5 s，手机 ≤ 1.2 s | 秒表/`performance.now()`，各 10 次取中位 | 延迟加载非首屏页面与音频索引 |
| 页面切换 | ≤ 300 ms | 手测 + 打点 | 拆包、预渲染三个高频页 |
| 音频起播 | ≤ 100 ms（本地文件） | 打点 | 预解码下一题音频 |
| 内容包 JSON | ≤ 2 MB | `build.mjs` 输出大小 | 拆成 core / phrases 两个包，按需取 |
| Windows 安装包 | **≤ 45 MB** | 产物大小 | 先降音频到 48 kbps，再砍例句音轨 |
| Android APK | **≤ 45 MB** | 产物大小 | 同上；必要时把 W4 场景音轨改为按需下载（仅内网可选） |
| 数据库增长 | ≤ 10 MB/年 | 每月记录 | 归档 90 天前的 `session` 明细 |
| 内存占用 | 桌面 ≤ 200 MB，手机 ≤ 120 MB | 任务管理器 / `adb shell dumpsys meminfo` | 释放已播音频的 blob URL |
| 离线可用度 | 除「局域网同步」外 100% | 飞行模式全流程走一遍 | 任何在线依赖都视为缺陷 |

**体积分解（估算）**：桌面壳 12 MB + 字体 3 MB + 图标 0.1 MB + 音频 33 MB（字母 1 / 词 12 / 句 18 / 音变 2）+ 内容 2 MB ≈ 50 MB，压缩后落进 45 MB 需要把音频降到 48 kbps 或复用同一句的多角色音轨。这条预算在 M1 就要用真实文件核一遍，不能等到 M6。

---

## 十、无障碍与键盘

**软键盘（两벌식）**

- 41 键映射：19 辅音 + 21 元音 + 1 个功能键；Shift 出紧音（ㄲㄸㅃㅆㅉ）与 ㅒㅖ。
- 组合规则：初声 → 中声 → 终声，终声可叠成겹받침；不合法的组合直接置灰，不给「先打错再报错」。
- 组合预览条显示当前拼块（`ㄱ+ㅏ+ㄴ` → `간`），点预览可回退一位。
- 系统 IME 与软键盘二选一，切换在设置里，不在一道题里混用。

**快捷键（桌面）**

| 键 | 作用 |
| --- | --- |
| `1`–`4` | 复习四档评分 |
| `Space` | 播放/暂停当前音频 |
| `R` | 开始/结束录音 |
| `Enter` | 提交答案 |
| `Esc` | 返回上一页 |
| `Ctrl+Z` | 撤回上一题（不撤复习记录） |

**通用**

- 对比度 ≥ 4.5:1；不用颜色单独表意（正确/错误同时给图标与文字）。
- 字号 90%–160% 可调；行距随字号线性增加。
- 「减少动效」开关：关闭翻转、缩放、粒子。
- 音频可无限重播，且不自动跳下一题（听力题必须手动确认）。
- 屏幕阅读器：每题 `aria-label` 同时含韩文与中文；拼块区用 `role="group"` 分组播报。
- 手机触控目标 ≥ 44 dp；评分按钮在单手模式下移到屏幕下半区。

---

## 十一、隐私与数据所有权

| 项 | 约定 |
| --- | --- |
| 网络 | 默认零请求；局域网直传只用 WebRTC host candidate，不连云端、不开端口 |
| 权限 | 只申请麦克风；不读通讯录、位置、外部存储、剪贴板 |
| 数据位置 | 桌面 `%APPDATA%\hangul30\`；安卓 app 私有目录 |
| 删除 | 设置 →「清空进度」二次确认 → 删 `hangul30.db` 与 `recordings/`，不可恢复 |
| 导出 | `.h30` 包只含本人进度与录音，不含任何第三方内容 |
| 遥测 | 不做；崩溃日志仅本地保留 7 天，由用户主动导出 |
| 录音 | 视为个人数据，不上传、不分享、不进仓库 |
| 卸载 | 安卓卸载会删私有目录，安装说明里必须先提示导出 |

---

### 4.8 v0.13.0 实现状态（2026-12-04）

- 30 句型新增「句意配对」20 题：每题给中文，3 个韩语例句选项，自动判分，结果写 `state.grammar.quizRuns` / `quizLast`；不覆盖 `grammar.practiced` 的替换自评。实现位于 `grammarQuizView`、`startGrammarQuiz`、`grammarQuizAnswer`、`grammarQuizNext`。
- Android 新增 SQLite 七表 `hangul30.db`：schema=1；`meta` 存完整 `progress_json`，其余六表按 `seen/log/checkpoints/library/intro` 拆分。Web 端 `save()` 镜像，启动时空 localStorage 可从 SQLite 恢复。
- Android 新增 `H30Speech` 可选系统语音识别，用于拼读自测辅助判分；桌面不暴露入口，离线能力取决于系统韩语离线包。
- Windows 发布形态改为 Inno Setup 安装包 + 便携 ZIP；Tauri 仍不作为当前发布路径。
- 字母与场景句已加 A/B 双音轨（A 女声、B 男声，均为 Edge TTS 合成音）；字母详情可切 A/B，场景句按角色自动播 A/B。仍未满足的设计项：40 字母真人录音、桌面 ASR、真机验收。
### 4.9 v0.14.0 实现状态（2026-12-04）

- 新增 `#/spell`「拼块与盲拼」：初声 19、中声 21、终声 27（含“无”）三排选择；`composeSyllable()` 用 Unicode 公式实时合成，终声非代表音时同时显示实际读音（如 `값` → `갑`）。
- 内置软键盘：预览音节 +「加入音节」+ 空格 + 回退 + 清空；输出存 `state.spell.out`，不依赖系统韩语输入法。
- 盲拼听写：从 `CHECK_WORDS` 中筛出有离线音频的 2–4 音节例词（当前 19 个），每轮随机 10 题；只听音、拼写法，提交后判分并列出错题与正确写法；结果写 `state.spell.runs` / `last`。
- 周新卡预算：`W1–W4 = 60 / 84 / 86 / 30`，`allowedNew()` 取“每日上限”和“本周剩余额度”的较小值；Today、SRS 队列与卡片页都走该函数，达到上限时不再发新卡并提示。
- `.h30` 增加 `checksum`（FNV-1a；覆盖 `progress` + `recordings`）；导入时若校验和不匹配则拒绝。导入前自动把当前进度写入 `hangul30.preimport`，进度页显示备份时间与「恢复导入前进度」；0.13 旧备份无 `checksum`，仍可导入。
- Windows 安装包与便携 ZIP、Android APK 升到 0.14.0；安卓 APK 仍为 debug 包。用户真机已确认 40 字母 A/B 双音轨可播放、.h30 导出与回导正常、跟读录音可用（录音库 1 条、自评均分 3.0）；SQLite/ASR 尚未真机验证。
- 仍未满足：40 字母真人录音、桌面 ASR、桌面 SQLite、局域网直传、安卓 SQLite/ASR 真机验证。

### 4.10 v0.15.0 实现状态（2026-12-04）

- 桌面数据层：`scripts/build-web.mjs` 内联 `sql.js`（MIT）的 `sql-wasm.js` 与 base64 WASM，`initDesktopDb()` 在 IndexedDB 的 `hangul30.sqlite` 中读取/保存数据库字节；启动时建 `meta / card_state / session / checkpoint / mistake / recording / external_ref` 七表，`save()` 后 350ms 去抖镜像当前 `state`。
- 桌面恢复：localStorage 为空时，从 SQLite `meta.progress_json` 恢复 `state` 并回写 localStorage；不需要原生壳，`file://` 离线可用。
- 数据层自检：桌面 `syncDesktopDb()` 写入后立即 `SELECT COUNT(*)` 读回各表，进度页显示「写入/读取通过 · 7 表 · N 字节」；安卓 `H30Db.selftest()` 写随机 nonce 到 `meta` 再读回，返回 `ok/writeRead`，进度页同样显示结果。
- 桌面 ASR：`speechStart()` 优先用安卓 `H30Speech`，否则用 `SpeechRecognition/webkitSpeechRecognition`（`ko-KR`，3 个候选）；拼读自测页出现「系统语音判分」，进度页出现「语音识别 · 测试」。Edge 识别可能联网，取决于系统语音包。
- 安卓 ASR 自检：进度页「语音识别 · 测试」直接调用 `SpeechBridge`，结果只显示转写，不写学习记录。
- 版本：`package.json` / `package-lock.json` 0.15.0；`versionCode 20` / `versionName 0.15.0`；安装包 `Hangul30-0.15.0-windows-setup`。
- 仍未满足（0.16.0 已补局域网直传与安卓 Vosk，见 4.11）：40 字母真人录音。

### 4.11 v0.16.0 实现状态（2026-12-04）

- 局域网直传：进度页新增「局域网直传」区块。`lanMakeOffer()` 建立 `RTCPeerConnection` 与 `h30` data channel，等 ICE 收集完成后把 SDP base64 成邀请码；`lanAccept()` 解析邀请码、生成应答码；`lanConnect()` 用应答码完成连接。连接建立后发送 `.h30` 同构的 `{format,version,app,checksum,progress,recordings}`，接收端复用 `applyBundle()` 的校验、导入前备份与录音入库逻辑。
- 传输约束：`iceServers: []`，同一 Wi-Fi 下走 host candidate，不经过云端；只交换一次邀请码/应答码，不需要账号、服务器或二维码库。数据通道只接收一次 bundle，接收后提示「已接收并导入」。
- 安卓离线 ASR：`SpeechBridge.available()` 先看系统 `SpeechRecognizer`，不可用时看 APK 内置 Vosk 模型。`VoskBridge` 首次识别把 `assets/vosk-model-small-ko-0.22.zip` 解压到应用私有目录，加载 `Model`，用 `AudioRecord` 16 kHz 单声道 PCM 喂 `Recognizer`，最多 12 秒；系统识别报错时自动回退到 Vosk。识别结果仍只回传文本，不写学习记录。
- 模型：`vosk-model-small-ko-0.22`（Apache-2.0，86,914,329 字节，SHA-256 `EEA36124087FED26C59996A4761519458E3BD185E8EA9D9865AD8760C4A1D989`）；APK 内含 `assets/vosk-model-small-ko-0.22.zip`，首次使用解压约 250 MB，`android:largeHeap="true"`。
- 安卓 SQLite 真机：0.15 APK 进度页「SQLite 自检」显示「写入/读取通过 · 7 表 · 1723 字节」，数据层「卡 5 / 会话 1 / 检查点 0 / 录音 0」。
- 版本：`package.json` / `package-lock.json` 0.16.0；`versionCode 21` / `versionName "0.16.0"`；安装包 `Hangul30-0.16.0-windows-setup`；APK `Hangul30-0.16.0-android-debug.apk`（135,902,970 字节）。
- 仍未满足：40 字母真人录音（现有 A/B 仍是 Edge TTS 合成音）。其余学习、备份、SQLite、局域网直传、离线 ASR 链路已闭环。

### 4.12 v0.17.0 交互打磨（2026-12-04）

- 今日页：`todo = 到期复习 + 今日可发新卡`；主按钮按状态显示「开始今日学习 / 继续今日学习 · N 项 / 今日任务已完成」，并新增「今天已评 / 新学 / 剩余」计数。专项 6 项收进 `details.more-tools`，首屏只留 SRS、场景句、跟读、拼读自测四个高频入口。
- 滚动保持：`render(forceTop)` 记录上一次路由与滚动位置；同页评分、录音、设置切换、局域网状态更新后不再 `scrollTo(0,0)`。只有 hash 路由切换才回顶部；选字母后自动滚到 `#letterDetail`。
- 局域网直传向导：`lan.phase` 驱动面板，分为 `idle / offer / offer-code / offer-connecting / offer-sent / answer / answer-code / done / error`。发起方邀请码与应答码输入拆成两个框，避免互相覆盖；接收方应答码只读并给独立复制按钮。状态行 `aria-live`，按成功/失败着色。
- 语音识别反馈：新增 `window.H30SpeechStatus(phase)`，安卓 `VoskBridge` 在模型解压时发 `loading`、开始录音时发 `listening`，系统识别发 `system`；进度页显示「正在加载内置韩语模型，首次约需 30–60 秒」并在识别中禁用测试按钮。
- 无障碍与动效：`:focus-visible` 焦点环、`aria-current="page"` 底栏、`prefers-reduced-motion` 降级；局域网三步条与 560px 以下单列布局。
- 版本：`0.17.0` / `versionCode 22`；包体大小与 SHA-256 见 `docs/05-platforms.md` 第十七节。
- 验证：Edge 390×844 截图检查今日页、折叠区、局域网空态/邀请码态；同页切换设置后 `scrollY` 保持 2087；双标签页完成 1,052 字符邀请码 → 1,052 字符应答码 → 发起方「已发送 0 条录音」/接收方「已接收并导入」。
- 仍未满足：40 字母真人录音；Vosk 真机识别与跨真机直传未现场跑。

### 4.13 v0.18.0 今日回顾（2026-12-04）

- 评分留痕：`state.reviewLog[date]` 追加 `{id, at, q, new}`，每天最多 200 条、只保留最近 14 天；`normalize()` 过滤坏记录，随 `.h30` 备份与 SQLite 镜像一起走。
- 今日页：当天有过评分时，Hero 底部出现「今天学了什么？看今日回顾 · N 次 →」，不再只有「已评 N 张」这个数字。
- 轮次完成：不再只显示「这一轮完成」，新增本轮卡片数 / 新学数 / 标忘记数，以及最多 6 张卡片摘要；摘要直接给出答案预览（如「ㄱ · 松音 · 代表音 k」「ㅁ · 鼻音/流音 · 代表音 m」），点开看完整答案、例句与发音。
- 提前退出：已评过卡再点「结束这一轮」，直接进入今日回顾并提示「下面是今天学过的卡」，不再回到空白卡片页。
- 回顾页 `#/review`：支持今天 / 昨天 / 前天切换，按 deck 分组；每张卡显示评分、是否新学、尝试次数、答案预览；展开后可看完整答案与发音。底部「再练一遍这些卡」把当天卡片重新组队进入 SRS；「回顾只读」不会改变进度。
- 记录边界：0.17 及更早只有每日汇总，没有逐卡明细；回顾页对这类日期显示「这一天有 N 次评分，但没有逐卡明细」，不伪造卡片。
- 版本：`0.18.0` / `versionCode 23`；包体大小与 SHA-256 见 `docs/05-platforms.md` 第十八节。
- 验证：全新状态完成 5 张字母卡，完成页显示 5 张摘要；`#/review` 显示 5 张、5 次评分、5 张新学；展开 `ㄱ` 显示「松音 · 代表音 k」；切到昨天显示空态；「再练一遍」回到 1/5；提前退出进入回顾。13 路由 390×844 无横向溢出、无 JS 异常。

---

## 0.20.0 功能口径（2026-12-04）

- 路由从 13 个扩到 18 个路由名 / 23 个页面状态：原有 13 个 + `#/numbers`、`#/quiz/sound`、`#/quiz/pairs`、`#/quiz/vocab`、`#/quiz/passive`、`#/quiz/listen`、`#/quiz/finals`、`#/final`、`#/oral`、`#/dialogue`（含 4 个场景参数）。
- 内容源从五份扩到八份：新增 `numbers.yaml`、`passive.yaml`；`hangul.yaml`/`phonology.yaml`/`grammar.yaml`/`vocab.yaml`/`phrases.yaml`/`plan.yaml` 全部迁移到 0.20 规模。
- 卡片从 260 张扩到 315 张：字母 40 / 音变 32 / 收音 7 / 主动词 200 / 句型 36；场景句 190 不建卡。
- 测验统一为「一轮 N 题 + 自动判分 + 错题列表 + 重测」；`state.quizzes` 保存最近一次，`state.final` 保存结营六项，`state.oral` 保存 3 分钟口述。
- 备份格式 `hangul30.h30` 升 `version: 2` / `schemaVersion: 2`，导入支持覆盖与合并；旧 `version: 1` 仍可读。
- 版本口径：`package.json 0.20.0`、Android `versionCode 26`、Windows 安装包 `Hangul30-0.20.0-windows-setup.exe`。

## 0.20.1 补丁口径（2026-12-04）

- 字母详情页例词按钮改为优先读 `audioMap` 的离线音；40 字母 120 个例词去重为 113 个音节，新增 `audio/letter-examples/`。
- 无离线音且无系统韩语语音包时，`speak()` 明确提示“这条暂无离线音频，系统也没有韩语语音包”，不再静默。
- 版本口径：`package.json 0.20.1`、Android `versionCode 27`、Windows 安装包 `Hangul30-0.20.1-windows-setup.exe`；唯一 MP3 从 759 增到 872。

## 0.20.4 交互口径（2026-12-05）

- 分支对话选错不锁死，可重试到选对；该轮只按最终正确记 1 次分，错误次数用于回顾。
- 自制卡作为额外新卡，不占课程 `WEEK_BUDGET`；课程新卡用完后仍可学自制卡，D30 后也可进新卡队列。
- 到期卡按最早到期优先；今日/完成页显示 `min(到期总数, 60)`，超过 60 显示总数，会话取前 60。
- 今日页有进行中会话时，主按钮是“继续学习 · 剩 N 项”，不再新建会话覆盖。
- 筛选“只看忘记/错题”后，“再练一遍这些卡”只练筛选后的卡；“当天全部评分但没有逐卡明细”与“筛选 0 条”分开提示。
- 检查点必须有当天自测或显式 read 才写；没有则提示先做自测，不写空记录。
- 回顾摘要保留答案预览，文案改为“点开任意一张看完整答案；答错的卡会标出来”。
- `.h30` 备份录音上限 200 条，按最新优先；超过时导出提示“共 N 条，备份最新 200 条”。覆盖导入清空旧录音；合并导入支持纯 JSON。
- 统计页录音库展示最近 30 条，但总数与文案显示真实总数。
- 场景听力只给中文提示，不在题干泄露韩文原句。
- `quiz/sound` 是 20 题抽样，每题 1 个目标字母，不再声称覆盖 40 字母。
- 无效字母/场景/规则/台账/自制卡 id 显示空态并回列表，不静默。
- 局域网直传大 bundle 使用分片 + 超时/失败回调；复制失败提示长按手动复制。
- 版本口径：`package.json 0.20.4`、Android `versionCode 30`、Windows 安装包 `Hangul30-0.20.4-windows-setup.exe`。

## 0.20.5 交互一致性口径（2026-12-05）

- 二级页顶栏返回统一：带参数或非底栏路由（`cards/new`、`phrases/<scene>`、`grammar/<id>`、`phonology/<id>` 等）都显示顶栏圆返；页内重复返回链接收起。
- 测验返回与“回到练习”统一按模式回落：音变类（`sound/pairs/finals`）回 `phonology`，词汇类（`vocab/passive`）回 `cards`，听力回 `phrases`；不再固定跳 `final`。
- 场景 / 跟读的场景条、音变规则条、句型条加“左右滑动看全部 N 项”提示；不把横向截断误读为只有前几项。
- 数字页每个数字格加 `♪` 图形与“点一下就会发音”说明，并补 `aria-label`。
- 今日页与卡片页的周进度统一写“本周已学新卡 X / Y”，明确是已学数量，不是剩余额度。
- 统计页“场景页显示中文”改成带轨道/滑块的明确开关，补 `role="switch"` / `aria-checked` / `aria-label`。
- 跟读自评前有前置说明：能录音的环境先录再评分，未录音点分不会保存；不支持录音的环境允许直接自评并明确只记录。
- 无效卡片提示改为“没有找到这张卡片”，不再把所有 id 都称作自制卡。
- 版本口径：`package.json 0.20.5`、Android `versionCode 31`、Windows 安装包 `Hangul30-0.20.5-windows-setup.exe`。

## 0.20.6 视觉体系口径（2026-12-05）

- 图标只走一套线性 SVG：24×24 viewBox、1.7px stroke、圆头端点；tab、快捷入口、空态统一，不再用字符充当图标。
- 静态信息与可点控件分形：`span.chip` 是 30px 米色只读标签；`button.chip` 是 44px 可点胶囊。页头状态、日期、未测/未完成、时长上限、条数不得做成按钮外形。
- 数字必须带单位：大数字用 `.fact` 与单位同基线，单位不能掉到下一行小字里。
- 韩文统一 `--font-kr`，中文/数字统一 `--font-ui` 与 `--fs-*`；字母、数字格、口述词、句型标题、答案不再各自回退。
- 表面层级只保留三档：主视觉 `.card` 重边框+硬阴影；次级 `.soft` 细线无阴影；快捷/台账与次级同档，不再混用 2×3 阴影。
- 颜色分工：`--accent` 只表示主操作与当前 tab；`--danger` 只表示错误/超时/错题；`--blue` 只表示易题；`--green` 表示正确/完成。
- 窄屏规则：场景角色行在 320 宽自动分两行，按钮 `white-space:nowrap`；任何页面 390/320 横向溢出必须为 0，可点目标 ≥44dp。
- 长表单：台账新增/编辑在页头提供「保存」，不要求用户滚到表单末尾才能提交；底部主保存仍保留。
- 版本口径：`package.json 0.20.6`、Android `versionCode 32`、Windows 安装包 `Hangul30-0.20.6-windows-setup.exe`。

## 0.20.7 今日计划入口与返回口径（2026-12-05）

- 今日页三段「新内容 / 开口产出 / 复习重点」是可点任务入口，不再是纯摘要；整块点击，右侧写「去学 / 去练 / 去复习」。
- 入口按天映射到具体页面，不把所有天固定到同一页；新内容、产出、复习各自落到当天实际练习或内容页。
- 从今日快捷入口进入一级 tab（卡片、字母、场景、跟读）时，顶栏必须提供返回今日的键；从底栏直接切 tab 时不显示多余返回。
- 测验返回按进入来源优先：从今日进入回今日，从音变页进入回音变页；不能固定回内容分类页。
- 版本口径：`package.json 0.20.7`、Android `versionCode 33`、Windows 安装包 `Hangul30-0.20.7-windows-setup.exe`。
