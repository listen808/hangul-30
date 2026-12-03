# 同类项目调研：别人做到哪一步了

> 目的：确认 `hangul-30` 是不是在重复造轮子；哪些能直接借，哪些只能看，哪些必须自己做。
> 调研时间：2026-12 上旬。星数、许可、功能以当时页面为准，接入前复核。

---

## 一、结论先说

1. **没有完全同款。** 市面上没有「发音优先 + 30 天固定计划 + 中文讲解 + 全离线 Windows/安卓双端 + 内容许可干净」这五项同时成立的产品。最接近的三个各缺一半：HanGeul 缺计划和中文，Kimchi Reader 缺发音课和免费，KanaDojo 是日语。
2. **需求被验证了，而且很明确。** HanGeul 的自我介绍第一句就是「日语学习者有一个很好的 SRS + 打字应用，韩语学习者没有对等的东西」——这跟我们 `docs/01` 的判断一致：韩语工具要么娱乐化很浅，要么强大但配置门槛高。
3. **不要 fork 任何现成产品。** 许可（AGPL/GPL）与目标（通用阅读器）都不匹配。正确姿势是「借四个零件」：打包配置、SRS 引擎、Jamo 处理、语法对照数据。
4. **差异化只有一处能站住**：把「30 天、每天 45 分钟、开口为止」做成产品本身，而不是做又一个背单词库。凡是往「5000 词大词库」方向走，就会撞上 HanGeul 和 Kimchi，且做不过。

---

## 二、韩语专用产品（闭源，用来验证需求与划边界）

| 项目 | 是什么 | 关键能力 | 许可 | 对我们的价值 |
| --- | --- | --- | --- | --- |
| **HanGeul**（hangeul.app） | 打字优先的韩语词汇课，60 级、5,000+ 词、TOPIK 5 覆盖，Level 0 是完整字母课 | 内置韩语键盘、每个答案必须打出来、错了指出**具体哪个字母**错、原生音频、SRS | 闭源商业，Level 0–3 免费 | **最像我们的产品**。它证明「字母课 + 打字产出 + SRS」可行；也说明它没做 30 天计划、没做中文讲解、没做双端离线 |
| **Kimchi Reader**（kimchi-reader.app） | 沉浸式韩语阅读/看剧工具，弹窗词典 + 词汇追踪 + 挖句 | krdict/stdict/hanja 三合一词典、350,000+ 视频按你的词汇量排序、Anki 导出、安卓 + iOS、1,000+ 付费用户 | 闭源付费（All Rights Reserved） | **证明 krdict + 频率分级这条路是对的**（我们在 `06` 里已经选了同一套）；它的语法数据仓库反而开源，见 §4 |
| **Noeul**（noeul.app） | 韩语阅读 App，免费，按级别分级的公版故事库 | 点击查词、汉字词根、逐句朗读、单词渐隐记忆 | 闭源免费 | 阅读端的体验参考；说明「读完就淡出」比红绿卡片更轻 |
| **Jamo Korean / Hangul App / jamo** | 字母专项 App，40 音、音节合成器、手写笔顺 | 组合器（选辅音+元音+收音实时合成）、笔顺动画、母语者音频 | 闭源商业 | **拼读器（M2）的交互参考**：合成器 + 盲测 + 手写，三件套是标配 |
| **Hangul Tactica** | 叙事化字母课，22 章 + 8 场考核 | 剧情推进、五种练习模式、按错误推荐复习 | 闭源商业 | 说明「字母课也能做成 22 章」；我们不做叙事，但可借「按错误推荐下一练」 |

**看出来的空位**：这些产品都假设你已经决定「长期学韩语」。没有人服务「我只想用 30 天，把发音和开口拿下，然后决定要不要继续」的人。这正是我们的定位。

---

## 三、通用开源项目（能力可借，代码别抄）

| 项目 | 是什么 | 技术栈 | 许可 | 韩语支持 | 能借什么 |
| --- | --- | --- | --- | --- | --- |
| **OpenKoto**（hikariming/OpenKoto） | 内容驱动的 AI 阅读器，导入网页/PDF/EPUB/Word，实时翻译、查词、语法解析 | **Tauri + React + Rust**，Windows 包 267 MB，覆盖 Win/Mac/Linux/iOS/Android | **Apache-2.0** | 100+ 语言含韩语，但没有韩语专用课程 | **和我们的技术选型几乎一样**。可参考它的 Tauri 配置、跨端目录结构、本地存储与打包产物组织；Apache-2.0 允许商用与改作，只需保留声明 |
| **Lute v3**（LuteOrg/lute-v3） | 阅读式学习：导入文本，标记词的状态，按状态复习 | Python + Flask，1,626 星 | **MIT** | 任意语言可用，按空格/词典分词，无韩语专用处理 | 可参考「term 状态机（新/学习中/已知）+ 阅读进度」的数据模型，比纯 SRS 更贴合真实阅读 |
| **LinguaCafe**（simjanos-dev/LinguaCafe） | 自托管阅读 + 词汇 + 复习，27 种语言，可推 Anki | Vue，Docker 四服务（web/MySQL/Redis/tokenizer），1,436 星 | **GPL-3.0** | 列了韩语，深度取决于词典 | 只做参考：GPL 不利于将来分发，且它是服务端架构，与我们的离线单机相反 |
| **Anki / AnkiDroid** | 通用 SRS 客户端 | Rust 核心 + 各端壳 | **AGPL-3.0 / GPL-3.0** | 通用 | 只借**调度算法**，不借代码：见下一行的 fsrs-rs |
| **fsrs-rs**（open-spaced-repetition/fsrs-rs，crate `fsrs` 7.0.0） | FSRS 的 Rust 实现，含参数训练与调度 | Rust | **BSD-3-Clause** | 语言无关 | **直接依赖**。我们的 Tauri 内核就是 Rust，`cargo add fsrs` 即可，省掉自己写调度器 |
| **LibreLingo** | 社区版 Duolingo，课程用 YAML 写，导出 JSON 给前端 | Svelte + Python 工具链 | **AGPL-3.0** | 课程以社区贡献为主，韩语覆盖不确定 | 只借**课程即数据**的 schema 思路（YAML→JSON→前端），不抄代码 |
| **KanaDojo** | 日语假名/汉字训练器，极简、可定制、多种练习模式 | Next.js，3,922 星 | **AGPL-3.0** | 日语 | **形态最像 40 音训练器**：分组、模式切换、streak。交互可学，代码不能抄（网络传染型 copyleft） |
| **Yomitan / asbplayer** | 浏览器弹窗词典 / 字幕挖句 | 浏览器扩展 | GPL-3.0 / 开源（许可待核） | 韩语可用但词典要自己配 | W4 听力与「从剧里挖句子」的流程参考，不接进主程序 |

> 许可提醒：AGPL/GPL 的项目（LibreLingo、KanaDojo、LinguaCafe、Anki）**只能读代码学思路**。一旦把它们的代码并进 `app/`，整个应用就得同协议开源，这跟「本地私有仓、将来可能只给自己用」不冲突，但会堵死以后分发的可能。Apache/MIT/BSD 的（OpenKoto、Lute、fsrs-rs）才可以放心借。

---

## 四、组件与数据（真正能省时间的地方）

| 资源 | 许可 | 用途 | 判断 |
| --- | --- | --- | --- |
| **fsrs-rs**（crate `fsrs`） | BSD-3-Clause | SRS 调度 + 参数优化 | **采用**，替换原计划的自研调度 |
| **python-jamo**（jdongian/python-jamo） | Apache-2.0 | 音节 ↔ 字母分解/合成，做拼读器与笔顺映射 | **采用**（Python 侧生成数据）或移植同样逻辑到 TS |
| **hangulx**（npm） / **jamo**（npm） | MIT | 前端直接做字母分解、组合、键盘映射 | 优先选一个，避免自己写 Unicode 合成 |
| **kimchi-grammar**（Alaanor/kimchi-grammar） | **CC-BY 4.0** | 语法点 YAML：`noun은/는 vs 이/가 vs 을/를`、`에게/한테/께`、`만/뿐/밖에` 等对照 | **可复用**，正好补我们 W3 的「30 句型」和易混点；需署名 |
| **krdict API** | 공공누리 1유형 | 词义/例句/中文翻译/分级 | 已在 `06` 采用 |
| **OpenKoto 的 Tauri 配置** | Apache-2.0 | 双端打包、权限声明、更新策略 | 作为 `05-platforms.md` 的对照实现 |

`kimchi-grammar` 值得单独说：它把「易混语法点」做成对照式 YAML，每条几百字节，含例句与解释，且明确 CC-BY 4.0、欢迎外部复用。我们 30 天里最容易讲不清的就是 `은/는` 与 `이/가`、`에` 与 `에서`，这批数据能直接当「讲解骨架」，例句再自己改写成中文母语者能懂的版本。

---

## 五、五个维度对比：空位在哪

| 能力 | HanGeul | Kimchi | Noeul | OpenKoto | Lute | KanaDojo | **hangul-30** |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 40 音系统课 | ✅ 完整 | ❌ 假定你会读 | ❌ | ❌ | ❌ | 假名版 ✅ | ✅ W1 七天 |
| 固定 30 天计划 | ❌ 60 级自定进度 | ❌ 内容驱动 | ❌ | ❌ | ❌ | ❌ | ✅ 逐日 |
| 中文讲解 | ❌ 英文 | 英/韩词典 | ❌ | 可 AI 翻 | ❌ | ❌ | ✅ 原生中文 |
| 离线双端 | 仅移动端 | 需联网/订阅 | 移动端 | ✅ Win/Mac/Linux/iOS/Android | 自托管 | Web | ✅ Win + 安卓 |
| 内容许可干净 | 闭源内容 | 闭源内容 | 公版故事 | 用户自导入 | 用户自导入 | 自有 | ✅ 全开放素材 |

结论：**单点能力都有人做过，组合没人做。** 我们不是在造新品类，是在把已有零件装成一个「30 天能跑完」的东西。

---

## 六、决策：借什么，不做什么

**借四件**
1. `fsrs-rs` 当调度内核（BSD-3，Rust 原生）。
2. `hangulx` 或 `python-jamo` 做字母分解/合成，拼读器不再手写 Unicode 逻辑。
3. `kimchi-grammar` 的 YAML 结构 + 易混点清单，改写成中文讲解。
4. `OpenKoto` 的 Tauri 双端工程结构，对照 `05-platforms.md` 校验配置项。

**不做三件**
1. 不做 5,000 词大词库——那是 HanGeul 的战场，我们只做 200 主动 + 400 被动。
2. 不做阅读器/看剧工具——那是 Kimchi 和 Noeul 的战场，我们只在 W4 用「影子跟读 + 自录」。
3. 不做通用多语言——只服务中文母语者学韩语，所有文案、讲解、错误提示都为这一件事优化。

**如果只想「最快用起来」而不是「做一个工具」**：Anki（FSRS 内置）+ 一个现成 40 音 App + Kimchi 试用 7 天，一周就能搭起来。但这条路没有「第几天该干什么」和「中文讲解」，也就没有我们要的东西。所以结论是**自建，但只建计划与发音，不建内容库**。

---

## 七、参考链接

| 项目 | 链接 |
| --- | --- |
| HanGeul | https://hangeul.app/about |
| Kimchi Reader | https://kimchi-reader.app/ |
| Kimchi 语法数据（CC-BY 4.0） | https://github.com/Alaanor/kimchi-grammar |
| Noeul | https://noeul.app/index.html |
| OpenKoto | https://github.com/hikariming/OpenKoto ；https://www.openkoto.com/docs |
| Lute v3 | https://github.com/LuteOrg/lute-v3 |
| LinguaCafe | https://github.com/simjanos-dev/LinguaCafe |
| Anki | https://github.com/ankitects/anki |
| fsrs-rs | https://github.com/open-spaced-repetition/fsrs-rs |
| LibreLingo | https://github.com/kantord/LibreLingo |
| KanaDojo | https://github.com/lingdojo/kana-dojo |
| python-jamo | https://github.com/jdongian/python-jamo |
| hangulx (npm) | https://www.npmjs.com/package/hangulx |
| Yomitan | https://github.com/yomitan/yomitan |
| asbplayer | https://docs.asbplayer.dev/ |
