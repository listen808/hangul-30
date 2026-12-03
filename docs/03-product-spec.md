# 工具规格与数据契约 v1

> 本期只定义，不实现。目标是让后面的开发不用做产品决策——打开这份文档就能写代码。
> 决策前提：单人使用、纯前端、无后端、无账号、跨设备可打开（手机也看得清）。

---

## 一、形态决策

| 选项 | 结论 | 理由 |
| --- | --- | --- |
| 纯静态站 + 本地数据 | **采用** | 零运维、手机能开、内容可 diff、后期能加 CLI |
| 后端 + 账号 | 不采用 | 单人自用，收益为零，成本是持续运维 |
| 桌面 App / 小程序 | 不采用 | 打包与审核成本高，学习工具不需要 |
| 只做 Anki 卡组 | 不采用 | 缺拼读器、句型替换、录音自评这三块核心能力 |

技术基线：原生 HTML/CSS/ES Modules，零框架、零构建（Node 脚本只负责把 `content/*.yaml` 校验并打成 `data/content.bundle.json`）。进度存 `localStorage`，录音 blob 存 `IndexedDB`，支持导出/导入 JSON。

---

## 二、页面与职责

| 页面 | 路由 | 解决什么问题 | 关键交互 |
| --- | --- | --- | --- |
| 今日计划 | `/` | 打开就知道今天做什么 | 自动拼装「复习/新内容/开口」三块，完成打勾，超时提示降级 |
| 字母训练 | `/hangul` | 40 音 → 拼块 → 盲拼 | 字母表点读；拼块生成器（初声中声终声）；听音写한글；3 秒计时拼读 |
| 音变训练 | `/phonology` | 7 代表音 + 三条主音变 | 规则卡 + 例词对照（写法 vs 实际发音）；听辨选择 |
| 复习队列 | `/review` | 到期卡与错卡 | 四档评分（Again/Hard/Good/Easy），键盘 1–4 |
| 卡片库 | `/cards` | 增删改卡、按 deck 过滤 | 一键从「今日新内容」生成卡片草稿；伪朋友标记 |
| 场景句 | `/phrases` | 150 句按场景取用 | 场景切换、角色轮换（A/B）、对话模式隐藏对方台词 |
| 句型 | `/grammar` | 30 句型 + 替换练习 | 句型公式、5 例句、替换槽位点选造句、cloze |
| 输出训练 | `/speak` | 开口与自评 | 跟读计时、影子跟读播放器（0.8x）、录音回放、四维自评 |
| 进度 | `/progress` | 看见投入与短板 | streak、词量、拼读正确率、四次检查点曲线、错题 Top 10 |

页面之间的唯一耦合是 `今日计划`：它读取 `progress.dayIndex` 与课程表，跳转到对应模块。所有页面离线可用（Service Worker 缓存静态资源与 bundle）。

---

## 三、核心机制

### 1. 今日计划的拼装规则

```
输入：dayIndex（第几天）、progress 中的到期卡、昨日错卡
输出：三个 block
  review  = 到期卡（上限 200）+ 昨日错卡（上限 20）
  new     = curriculum[dayIndex].items（字母组/词表/句型）
  speak   = curriculum[dayIndex].speakTask
若 dayIndex 命中整合日 → new 置空，改为「清账 + 复述」
若连续缺勤 ≥ 2 天 → 新卡量降为 5，先清欠账
```

### 2. SRS 调度

- 算法：FSRS（目标留存 0.90，学习步长 `1m 10m`，重学步长 `10m`，leech 阈值 8）。
- 新卡上限：10/日（降级模式 5/日）；复习不封顶。
- 评分四档对应 `again / hard / good / easy`，与 Anki 语义一致，便于将来导出。
- 卡片「一卡一知识点」：正面只有韩文，罗马音不进卡面；背面 = 中文释义 + 一个例句 + 音频。
- 反向卡（中→韩）只对「主动词表」的 200 词开启，且用「说出/输入」而非「认出」。

### 3. 拼读器（差异化能力）

- 三段选择：初声（19）/ 中声（21）/ 终声（27 或空），实时渲染拼块并播放。
- 显示「写法 vs 实际发音」：当终声非代表音时，自动挂出代表音提示（예: 값 → [갑]）。
- 盲拼听写：播放音节 → 输入한글 → 判分；错三次进错题卡。
- 3 秒计时：随机 20 词，逐个显示倒计时，记录超时与错误，产出「拼读正确率」指标。

### 4. 输出训练

- 跟读：逐句播放 → 录音 → AB 对比回放。
- 影子跟读：0.8x / 1.0x 双速，原声不停顿，用户滞后 1–2 词复述。
- 自评量表（四维，1–5 分）：流利度、连音、语调、准确度；分数与录音一起存档，供 D26/D29 对比。
- 每周一次「真实对话」不进入工具，只在计划里生成任务卡与复盘清单。

---

## 四、数据契约 v1

### 4.1 `content/hangul.yaml`

```yaml
version: 1
letters:
  - id: "ㄱ"
    kind: consonant          # consonant | vowel
    class: plain             # plain | tense | aspirated | compound | basic
    romanization: "g/k"      # 仅用于检索，不用于教学展示
    initial_sound: "g"
    final_sound: "k"         # 代表音；元音为 null
    stroke_count: 2
    examples: ["가", "고", "김"]
    confusable_with: ["ㄲ", "ㅋ"]
```

约束：40 个基础字母必须全覆盖；`final_sound` 只允许 `k n t l m p ng` 七个值之一。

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
      - written: "음악"
        pronounced: "으막"
        zh: "音乐"
```

三条主音变（liaison / nasalization / tensification）为 `priority: 1`，其余为 2–3。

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
      audio: "audio/meokda.mp3"
    tags: ["sov", "해요体", "food"]
    false_friend: false
    active: true             # 是否进反向卡
```

约束：`prompt` 内禁止出现拉丁字母；`example_kr` 必填；`audio` 缺失时前端退化为 TTS 并标注「合成音」。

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
        audio: "audio/phrase-ordering-01.mp3"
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

### 4.6 进度（`localStorage` key `hangul30.progress`）

```json
{
  "schema": 1,
  "startDate": "2026-12-05",
  "dayIndex": 3,
  "cards": {
    "v-0001": { "state": "review", "due": "2026-12-09", "stability": 4.2, "difficulty": 5.1, "lapses": 1 }
  },
  "sessions": [
    { "date": "2026-12-07", "minutes": 52, "newCards": 10, "reviews": 38, "speaking": true }
  ],
  "checkpoints": {
    "d7": { "pronAccuracy": 0.91, "note": "ㄷ 组收音不稳" }
  },
  "mistakes": [ { "cardId": "v-0007", "count": 3, "last": "2026-12-07" } ]
}
```

迁移规则：`schema` 只增不减；新增字段必须有默认值；跨版本迁移写在 `data/schema.snapshot.json` 旁边。

---

## 五、构建与校验

```
node scripts/build.mjs
  1. 读取 content/*.yaml
  2. 校验：字母 40 全覆盖、final_sound 合法、卡片无拉丁字母、例句非空、id 唯一
  3. 输出 data/content.bundle.json（按 deck/scene/pattern 分组索引）
  4. 输出 data/schema.snapshot.json（字段快照，供 diff）
```

校验失败即构建失败，不允许「先跑起来再说」。这条是为了防止内容漂移。

---

## 六、音频策略

| 场景 | 方案 | 备注 |
| --- | --- | --- |
| 字母、单词、例句 | 先 TTS 占位，后补真人 | TTS 在紧音/送气/收音上不可靠，必须标注合成音 |
| 最小对立对（달/탈/딸 等） | 必须真人录音 | 三条音变的听辨题同理 |
| 场景句 | 真人录音优先（男女各一） | 对话需要 A/B 两个音色 |
| 影子跟读素材 | 教材/世宗学堂公开音频（按条款引用） | 仅本地缓存，不入库 |

音频资产目录 `audio/<deck>/<id>.mp3`，命名与 `cards.id` 对齐，缺失即构建警告。

---

## 七、里程碑与验收

| 阶段 | 完成定义（DoD） |
| --- | --- |
| M1 数据骨架 | 40 字母 + 7 代表音 + 3 音变 + 200 词 + 60 句 + 30 句型全部入库，`build.mjs` 校验通过 |
| M2 拼读器 | 拼块生成、盲拼听写、3 秒计时可用；D7 测试能在工具内完成并出分 |
| M3 SRS | FSRS 调度跑通，每日队列与四档评分可用，进度可导出 |
| M4 语料 | 150 句、音频齐备，场景对话模式可用 |
| M5 输出 | 录音、回放、自评量表、进度看板可用，D26/D29 能对比 |

每个里程碑只依赖前一个，不并行铺摊子。

---

## 八、已知风险与降级

| 风险 | 影响 | 降级方案 |
| --- | --- | --- |
| TTS 发不准紧音/收音 | 学错音，后期纠正成本高 | 最小对立对强制真人；其余标注合成音 |
| 无云端同步 | 换设备丢进度 | 导出 JSON + 手动导入；每周提醒备份 |
| 手机端输入한글 不便 | 盲拼听写在手机难用 | 手机只保留听辨与选择题，输入题型留给桌面 |
| 内容工作量被低估 | M1 拖期，工具空转 | 先做 W1–W2 的内容（能支撑前 14 天），W3–W4 随用随补 |
| 范围蔓延 | 30 天内加汉字/中高级语法 | 一律进 `docs/` 的「30 天后」，不插队 |
