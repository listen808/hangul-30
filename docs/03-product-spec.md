# 工具规格与数据契约 v1.1

> 本期只定义，不实现。目标是让后面的开发不用做产品决策——打开这份文档就能写代码。
> 前提：单人使用、本地优先、Windows 桌面 + Android 手机、无后端、无账号、无云同步。
> v1.1 变更：形态从「单页静态站」改为「一套 Web 内核 + 两个原生壳」；进度存储从 localStorage 改为 SQLite；音频改为随包分发；新增软键盘与局域网同步。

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
| 场景句 | `/phrases` | 150 句按场景取用 | 场景切换、A/B 角色、隐藏对方台词 | ●★ |
| 句型 | `/grammar` | 30 句型 + 替换练习 | 公式、5 例句、替换槽点选、cloze | ★ |
| 输出训练 | `/speak` | 开口与自评 | 跟读计时、0.8x 影子跟读、录音回放、四维自评 | ★（手机两维） |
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

- FSRS，目标留存 0.90，学习步长 `1m 10m`，重学步长 `10m`，leech 阈值 8。
- 实现直接用 `fsrs-rs`（crate `fsrs`，BSD-3-Clause），不自研调度器；参数用默认权重起步，样本够了再训练。
- 新卡上限 10/日（降级 5/日），复习不封顶。
- 评分四档 `again / hard / good / easy`，与 Anki 语义一致，便于将来导出。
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

### 4. 输出训练

- 跟读：逐句播放 → 录音 → AB 对比回放。
- 影子跟读：0.8x / 1.0x 双速，原声不停顿，用户滞后 1–2 词复述。
- 自评量表：桌面四维（流利度、连音、语调、准确度，1–5 分）；手机两维（流利度、连音）。
- 录音默认保存在 app 私有目录，导出时汇总成一个 `.h30` 包。

### 5. 进度同步（无云）

| 方式 | 适用 | 机制 |
| --- | --- | --- |
| 导出/导入 | 任意 | 生成 `.h30`（zip：`progress.json` + `recordings/`），另一端点「导入」 |
| 局域网直传（M6 可选） | 同一 WiFi | 桌面开一个只绑定内网的临时端口，手机扫码 POST；两端校验时间戳，新者覆盖，旧者自动备份 |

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

### 4.3 `content/cards.yaml`

```yaml
version: 1
decks:
  - id: "hangul.letters"
    zh: "字母"
  - id: "vocab.core"
    zh: "核心词"
  - id: "vocab.false-friend"
    zh: "伪朋友"
  - id: "grammar.pattern"
    zh: "句型"
cards:
  - id: "v-0001"
    deck: "vocab.core"
    prompt: "먹다"
    answer:
      zh: "吃"
      pos: "verb"
      example_kr: "밥을 먹어요."
      example_zh: "吃饭。"
      audio: "audio/vocab/v-0001.mp3"
    tags: ["sov", "해요体", "food"]
    false_friend: false
    active: true
```

约束：`prompt` 禁止拉丁字母；`example_kr` 必填；`audio` 缺失时构建警告，运行时退化为「无音频」而不是在线 TTS。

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

---

## 五、构建与校验

```
node scripts/build.mjs
  1. 读 content/*.yaml
  2. 校验：字母 40 全覆盖、class 五组齐全、final_sound 合法、
          卡片 prompt 无拉丁字母、例句非空、id 唯一、audio 文件存在
  3. 输出 data/content.bundle.json（按 deck/scene/pattern 建索引）
  4. 输出 data/schema.snapshot.json（字段快照，供 diff）
  5. 汇总 audio 总大小，超过 60MB 告警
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

体积预算：字母 40 × 2 版本 ≈ 1MB；词 200 ×（词 + 例句）≈ 12MB；句 150 × 2 角色 ≈ 18MB；音变例词 40 ≈ 2MB。合计 35MB 以内，APK 与桌面安装包都可接受。

`audio/manifest.yaml` 记录：文件、来源（自录/授权/TTS）、许可、时长、采样率。无 manifest 条目不得进包。

---

## 七、里程碑与验收

| 阶段 | 完成定义（DoD） |
| --- | --- |
| M1 数据骨架 | 40 字母 + 7 代表音 + 4 音变 + 200 词 + 60 句 + 30 句型入库，`build.mjs` 通过 |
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
