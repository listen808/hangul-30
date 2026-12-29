# 执行手册：从设计到可用的 27 人日

> 用途：把前面七份文档变成可排期的任务。每个里程碑有产出、完成定义（DoD）、工时与依赖；没有 DoD 的任务不算完成。
> 前提：单人开发、本地仓、无远端、双端侧载。工时是净开发时间，不含环境下载等待。

---

## 一、里程碑总表

| 里程碑 | 目标 | 工时 | 依赖 | 完成定义（DoD） |
| --- | --- | --- | --- | --- |
| **M1 数据骨架** | 内容先于代码 | 3 天 | 无 | 260 张卡 + 150 句 + 30 句型 + 40 字母 + 4 条音变入库；`build.mjs` 全绿；`schema.snapshot.json` 生成 |
| **M2 拼读器** | 差异化能力落地 | 5 天 | M1 | 拼块生成、软键盘、盲拼判分（C1–C8）、3 秒计时、最弱 5 音循环可用；D7 能出正确率 |
| **M3 SRS** | 复习跑起来 | 4 天 | M1 | `fsrs-rs` 接入；队列与四档评分；七张表读写正常；`.h30` 可导出可导入 |
| **M4 语料与音频** | 能听能说 | 5 天 | M1（可与 M2/M3 并行） | 150 句定稿；自录 80 条 + TTS 词句齐备；对话 A/B 双音轨；manifest 校验通过 |
| **M5 输出与看板** | 开口可量化 | 4 天 | M2、M3、M4 | 录音/回放/AB 对比/影子跟读可用；四维（手机也四维）自评；D7/D14/D21/D30 检查点曲线 |
| **M6 双端** | 装到真机 | 6 天 | M5 | Win 安装包干净机可用；APK 三台真机可用；飞行模式全流程；双向导入；包体 ≤45 MB |
| **合计** | — | **27 天** | — | 另加自录音频 0.5 天（已含在 M4） |

**关键路径**：M1 → M2 → M3 → M5 → M6。M4 只依赖 M1，应在 M2 开始后并行插入，否则音频会卡在最后一周。

---

## 二、任务分解

### M1 数据骨架（3 天）

| # | 任务 | 产出 | 工时 |
| --- | --- | --- | --- |
| 1.1 | 申请 krdict Key，拉初級词 500 条（含中文释义、例句、发音标音） | `content/raw/krdict-beginner.json` | 0.5 |
| 1.2 | 用 `ko_50k.txt` 打频次分，人工筛出 200 主动 / 400 被动 | `content/vocab.yaml` | 0.5 |
| 1.3 | 40 字母字段（分类、代表音、例词、易混）+ 4 条音变 20 例 | `content/hangul.yaml`、`phonology.yaml` | 0.5 |
| 1.4 | 260 张卡骨架与 id 规则（40 字母 / 20 音变 / 170 词 / 30 句型） | `content/cards.yaml` | 0.5 |
| 1.5 | 60 句场景 + 30 句型初稿（每句型 5 例） | `content/phrases.yaml`、`grammar.yaml` | 0.5 |
| 1.6 | 校验脚本：40 全覆盖、7 代表音、无拉丁、id 唯一、音频存在 | `scripts/build.mjs` | 0.5 |

**M1 的隐性工作**：字段设计要一次到位，后面改 schema 会连带改 M2 判分与 M3 表结构。宁可多花半天审 `03` 的 4.1–4.5。

### M2 拼读器（5 天）

| # | 任务 | 产出 | 工时 |
| --- | --- | --- | --- |
| 2.1 | 拼块生成器：初 19 / 中 21 / 终 27 实时合成与播放 | `/hangul` 页 | 1 |
| 2.2 | 两벌식软键盘 + 组合规则（非法组合置灰、预览条、回退） | 键盘组件 | 1.5 |
| 2.3 | 判分：归一化、jamo 对齐、C1–C8 分类、弱项排序 | `core/grading` | 1.5 |
| 2.4 | 3 秒计时 + 20 词盲拼 + 正确率产出 | 计时器 + 报告 | 0.5 |
| 2.5 | 查缺补漏模式：最弱 5 音循环，不强制线性 | 模式开关 | 0.5 |

**M2 验收**：人工造 50 组错答（每组覆盖一个错误码），判分必须全部归到正确类别；D7 模拟测试能输出「正确率 / 平均反应时 / 最弱 5 音」。

### M3 SRS（4 天）

| # | 任务 | 产出 | 工时 |
| --- | --- | --- | --- |
| 3.1 | `fsrs-rs` 接入，默认权重，留存 0.90 | 调度模块 | 1 |
| 3.2 | 队列：到期、昨日错卡、按周预算发新卡（60/84/86/30，降级减半） | `/review` 页 | 1 |
| 3.3 | SQLite 七表 + 迁移（schema 只增不减） | `hangul30.db` | 1 |
| 3.4 | `.h30` 导出/导入、校验和、覆盖前备份 | 同步模块 | 1 |

**M3 验收**：造 300 条假卡跑 30 天模拟，间隔曲线单调、无「同卡同日多次到期」；导入损坏包必须报错且不动原库。

### M4 语料与音频（5 天）

| # | 任务 | 产出 | 工时 |
| --- | --- | --- | --- |
| 4.1 | 150 句定稿（配额、句长、生词率按 `02` 第九节） | `phrases.yaml` | 1 |
| 4.2 | 自录 40 音 + 40 组对立对（`record-checklist.md`） | `audio/recordings/` | 0.5 |
| 4.3 | Piper 生成 170 词 + 例句，写 manifest | `audio/tts/` | 1 |
| 4.4 | 对话 A/B 双角色、0.9x / 1.0x 两档 | 语料音轨 | 1 |
| 4.5 | 音变例词 20 + 听辨题库（含 12 组元音对比） | `audio/phonology/` | 1.5 |

**M4 的硬约束**：`synthetic` 不进字母与对立对；每条音频必须有 `license`；自录优先，TTS 只补量。

### M5 输出与看板（4 天）

| # | 任务 | 产出 | 工时 |
| --- | --- | --- | --- |
| 5.1 | 录音状态机：申请权限 → 录 → 停 → 存 → 回放 | `/speak` 页 | 1 |
| 5.2 | AB 对比 + 影子跟读（0.8x / 1.0x） | 播放器 | 1 |
| 5.3 | 四维自评（手机也四维）+ 写 `checkpoint` | 评分组件 | 1 |
| 5.4 | 看板：streak、词量、正确率、检查点曲线、错题 Top 10 | `/progress` | 1 |

### M6 双端（6 天）

| # | 任务 | 产出 | 工时 |
| --- | --- | --- | --- |
| 6.1 | Tauri 壳：窗口、SQLite、文件、麦克风 | `platforms/windows` | 1.5 |
| 6.2 | Win 安装包 + 干净机验收 | `.exe/.msi` | 1 |
| 6.3 | Capacitor 壳：竖屏、权限、返回键、分享 | `platforms/android` | 1.5 |
| 6.4 | APK 签名 + 三台真机验收 | `.apk` | 1 |
| 6.5 | 双向导入 + 局域网直传（可选） | 同步 | 0.5 |
| 6.6 | 包体压到 45 MB、跑完 `05` 的发布清单 | 发布包 | 1 |

---

## 三、每周检查点（对应产品的 D7 / D14 / D21 / D30）

| 时点 | 开发者要看的 | 学习者要交的 | 不达标动作 |
| --- | --- | --- | --- |
| 第 1 周末（D7） | 拼读正确率、最弱 5 音 | 盲拼 20 词 + 读菜单 | 正确率 <90% → D7 顺延，不进 W2 |
| 第 2 周末（D14） | 词卡到期量、6 场景完成度 | 3 场景不看稿对话 | 词量 <100 → 砍 W3 句型到 24 个 |
| 第 3 周末（D21） | 句型替换正确率、日记语序错误 | 10 句日记 | 语序错误 >3 → W4 加 2 天造句 |
| 第 4 周末（D30） | 两次录音对比、150 句抽测 | 结营四项测试 | 自介停顿 >2 → 延长 3 天再结营 |

**原则**：检查点只决定「是否顺延」，不决定「是否加功能」。任何时候都不允许用新功能解决学习问题。

---

## 四、变更控制（三条硬规矩）

1. **30 天内不加功能**。任何新想法写进 `BACKLOG.md`，M6 之后再看。加功能必然挤掉复习时间。
2. **验收标准冻结**。可以降级计划（45 分钟 → 25 分钟 → 5 分钟），不可以降标准；标准一降，30 天就变成「打了个卡」。
3. **内容与代码分离**。内容改版不升版本号、不重新打包壳；代码改版必须跑完整校验。

---

## 五、本仓库「设计阶段完成」的判定

设计阶段不是「写了很多字」，而是「后面的人能照着做，不会卡在决策上」。逐条核对：

| # | 判据 | 对应文档 | 状态 |
| --- | --- | --- | --- |
| 1 | 教学法有取舍依据，且有证据强度分级 | `01` 七、十 | ✅ |
| 2 | 30 天逐日可执行，含降级规则 | `02` 七、六 | ✅ |
| 3 | 词汇、卡片、句子数量能对上账（200/400/260/150） | `02` 八 | ✅ |
| 4 | 页面、机制、数据契约、判分规则可直接写代码 | `03` 二–四 | ✅ |
| 5 | 许可边界清晰，每条素材可追溯 | `04` 十一、`06` 八/十三 | ✅ |
| 6 | 双端方案含环境、配置、打包、验收、排障 | `05` | ✅ |
| 7 | 开源素材有来源、许可、下载方式与核验状态 | `06` | ✅ |
| 8 | 同类项目有对比、有可借零件、有差异化定位 | `07` | ✅ |
| 9 | 里程碑有产出、DoD、工时与依赖 | 本文件 | ✅ |
| 10 | 风险有触发阈值和对应动作 | 本文件六、`03` 八、`05` 八 | ✅ |
| 11 | 关键数字在所有文档中一致（见下表） | 全部 | ✅ |
| 12 | 没有未决的产品决策 | 全部 | ✅ |

**关键数字一致性核对**

| 数字 | 含义 | 出现位置 |
| --- | --- | --- |
| 40 | 基础字母（19 辅音 + 21 元音） | 01/02/03/06 |
| 7 | 收音代表音 | 01/02/03 |
| 4 | 主音变（连音/鼻音化/紧音化/ㅎ 弱化） | 01/02/03 |
| 260 | SRS 卡总量（40+20+170+30） | 02/03 |
| 200 / 400 | 主动词 / 被动词 | 01/02/03 |
| 150 | 场景句（W2 60 + W4 90） | 02/03 |
| 30 | 句型 | 01/02/03 |
| 24 h | 30 天总学时（26×50′ + 30×5′） | 01 |
| 45 MB | 双端安装包上限 | 03/05/07 |
| 27 人日 | M1–M6 估算 | 本文件 |

---

## 六、风险触发条件（量化阈值 → 动作）

| 指标 | 阈值 | 触发后动作 |
| --- | --- | --- |
| 日均复习时长 | >40 分钟连续 3 天 | 新卡降到 5/日，暂停 W3 新句型 |
| 拼读正确率（D7） | <90% | D7 顺延，W1 加 2 天「最弱 5 音」 |
| 判分人工抽检准确率 | <95% | 停 M2，先修错误分类再进 M3 |
| 自录进度 | <20 条/天 | 当天改用 TTS 占位，M4 不阻塞，但发布前必须替换 |
| 包体 | >45 MB | 音频降 48 kbps → 砍例句音轨 → 剔非必要依赖 |
| 冷启动 | >1.5 s | 延迟加载非首屏页与音频索引 |
| 记忆留存（FSRS 实测） | <0.85 | 降新卡、缩短间隔，不改目标留存参数 |
| 连续缺勤 | ≥3 天 | 清欠账、新卡 5/日，一周后恢复 |

---

## 七、设计之后的第一件事

不要从 M2 开始写界面。**先做 M1 的 1.1–1.2**：拿到 500 个初級词、筛出 200 个，你才会知道「30 天到底塞不塞得下」。词表一旦超载，后面所有页面都白做。

顺序建议：`1.1 → 1.2 → 1.3 → 1.6`（先把校验跑通）→ `1.4 → 1.5`（补内容）→ 再进 M2。

---

## 八、M1 完成记录（2026-12-04）

| 项 | 结果 |
| --- | --- |
| 内容源 | `hangul.yaml` 40 / `phonology.yaml` 4 规则 20 例 / `grammar.yaml` 30 句型 150 例句 / `vocab.yaml` 170 词 / `phrases.yaml` 150 句 |
| 派生卡 | 260 张：字母 40 + 音变 20 + 句型 30 + 词汇 170；无重复 id、无重复正面 |
| 场景句 | 12 场景：W2 六场景各 10 句（D8–D13），W4 六场景各 15 句（D24–D29），句子无重复 |
| 词汇分布 | W2 84（14/15/12/15/15/13），W3 56（10/10/9/9/9/9），W4 30（4/4/4/4/4/4/3/3）；D14、D21 为整合日 0 新词 |
| 构建 | `node scripts/build.mjs` 通过，产出 `data/content.bundle.json` 约 195 KB；`--check` 不写文件 |
| 校验覆盖 | 数量、class/final_sound 枚举、例句下限、词形重复、拉丁字母、日分布、卡片 id/正面重复；音频缺失仅警告 |
| 已知缺口 | 230 条音频待 M4；krdict API Key 未申请，170 词释义未与 krdict 对照；字母笔顺值 M2 前人工复核 |

与 1.2 的偏差：原计划从 krdict 500 词筛选，因 API Key 未到位，本期 170 词为人工自建高频表。M2 开始前应用 krdict 做一次词形/释义/词级对照，替换不合词级的条目，不改变 170 总量与日分布。

---

## 九、M3 完成记录（2026-12-04）

- Web 内核接入 **ts-fsrs 6**（MIT），目标留存 0.90、最长间隔 60 天、四档评分；库以 UMD 形式内联进 `index.html`，离线可用。
- 首版关闭 `1m / 10m` 短期学习步：一次会话等 10 分钟会打断流程，`again` 直接排到次日；`hard / good / easy` 新卡起步约 2 / 3 / 8 天。
- 旧版 `interval / due / reps` 记录在首次评分时迁移：`stability = interval`、`state = review`，保留原到期日。
- 队列：先到期复习，再按 `newLimit` 发新卡；单轮最多 60 张到期卡，防止一次打开就背 200 张。
- 验收脚本 `npm run test:srs`：300 卡 / 30 天 / 1275 次评分，四档随机，断言「同卡同日不重复到期」与「Good 间隔不回退」，通过。
- 未做：SQLite 七表、周预算 60/84/86/30 的硬约束、`.h30` 校验和与覆盖前备份——都依赖原生壳，留在 M6。

---

## 十、M4 音频完成记录（2026-12-04）

| 项 | 结果 |
| --- | --- |
| 音频总量 | 577 条 MP3：230 张卡（40 字母 + 20 音变 + 170 词）+ 150 句场景 + 7 代表音 + 40 字母 B 音 + 150 句 B 音 |
| 生成方式 | `scripts/make-audio.py`，Edge TTS A 音 `ko-KR-SunHiNeural`、B 音 `ko-KR-InJoonNeural`，语速 `-5%`；4 并发、3 次重试、断点续跑 |
| 内容策略 | 字母读「字母名 + 首个例词」（如「기역. 가.」）；音变读实际发音；词汇读原形；场景句读整句 |
| 清单 | `audio/manifest.json` 记录 577 条的路径、文本、音色（A/B）、`synthetic=true` 与许可说明；MP3 不入库，清单入库 |
| 构建 | `build.mjs` 检查 230/230 卡 + 150/150 句 + 7/7 代表音，输出 `stats.audio=577`、`audioMap` 与 `audioBMap`；`stats.letterAudioB=40`、`stats.phraseAudioB=150` |
| Web | `build-web.mjs` 将 `audio/` 复制到 `app/web/audio/`；`app.js` 优先播 MP3，失败或缺失才退回 `speechSynthesis`；场景「连播」逐句串接 |
| 验收 | Edge 实测 `new Audio` 返回 `readyState=4`、时长 2.976s；点击字母与场景按钮分别命中 `ㄱ.mp3`、`greeting-01.mp3`；390×900 三页截图无溢出 |
| 合规缺口 | 字母音仍为合成音（现有 A/B 两条合成音轨），发布前必须换真人；最小对立对未生成，听辨训练仍缺；Edge TTS 产物仅个人离线使用，不随仓库分发 |

下一步优先级：① 40 字母 + 5 组最小对立对真人录音（约 30–35 分钟）替换合成音；② 安卓真机验证音频解码、`localStorage`、返回键、SQLite 与 ASR；③ 周预算硬约束、`.h30` 校验和与覆盖前备份。

---

## 十一、M5 跟读完成记录（2026-12-04，四维版 0.6.1）

- 新增 `#/speak` 页面与底栏「跟读」入口：按 12 个场景选句，当前场景逐句列表；上一句/下一句切换。
- 流程：听原声 → `MediaRecorder` 录音 → 停止 → 听我的 → 「原声 → 我的」AB 对比；录音计时显示到秒。
- 自评四维（流利度、连音、语调、准确度，1–5 分），写入 `state.speak.ratings`；进度页显示录音次数与「均分 / 已评句数」；自评不进 SRS。
- 录音写入本机 IndexedDB（`hangul30.recordings`，展示最近 30 条），进度页可回放/删除；不落用户文件夹、不上传。切换场景或离开页面停止并释放当前 Blob URL。
- `.h30` 备份：单文件 JSON 容器，`progress` + `recordings` base64；导入时进度覆盖、录音按 id 合并，>200 条拒绝。普通进度 JSON 仍只含进度。
- 验收：Edge 390×900 页面无横向溢出；`--use-fake-device-for-media-stream` 下录音 1.2 秒成功，`state.speak.count=1`，回放与 AB 按钮启用；四维分别点 4/3/2/5 后 `ratings.greeting-01` 写入 `{fluency:4,linking:3,intonation:2,accuracy:5}`，进度页显示「均分 3.5 · 已评 1/150 句」；刷新后 IndexedDB 仍有 1 条录音。导出 `.h30` 为 21,291 bytes（1 条 15,550-byte 录音），清空录音库后导入，进度页恢复 1 条并提示「已导入进度与 1 条录音」。
- 未做：录音文件索引表、安卓真机麦克风验证、Android WebView 的 `.h30` 保存/分享入口。`.h30` 当前靠浏览器下载，安卓可能不落盘。

下一步优先级调整：真人字母音仍第一；第二是安卓真机验证录音权限、MP3 解码与 `.h30` 保存；第三是 SQLite 七表、`.h30` 校验和与覆盖前备份。

---

## 十二、M6 安卓保存完成记录（2026-12-04，0.6.2 → 0.6.3）

- `MainActivity.onCreate` 向 Capacitor WebView 注册 `H30Native` JS 接口；新增 `BackupBridge.java`，`@JavascriptInterface saveBackup(filename, base64, mime)`。
- 导出路径：JS 把 Blob 转 base64 → `H30Native.saveBackup` → Java 解码写入应用缓存 `cache/exports/` → `FileProvider` 生成 content URI → `ACTION_SEND` 系统分享面板，用户选「保存到文件」、微信或网盘；不再依赖 WebView 的 blob 下载。
- `AndroidManifest.xml` 原有 `${applicationId}.fileprovider` 与 `grantUriPermissions=true` 直接复用；`file_paths.xml` 的 `cache-path` 已覆盖导出目录，无需新增权限。
- 桌面没有 `H30Native`，`deliverBlob` 自动回退浏览器下载；进度 JSON 与 `.h30` 共用同一路径。
- 验收（Edge 桩函数替身）：注入 `H30Native` 后点「仅导出进度 JSON」，收到 `hangul30-progress-2026-12-04.json`、`application/json`、564 字符 base64；点「导出 .h30」收到 `hangul30-backup-2026-12-04.h30`、28,444 字符 base64，解码头为 `{"format":"hangul30.h30"`；提示「已导出 1 条录音：选择保存位置」。
- 编译：`assembleDebug` 成功；仅 `onBackPressed` 的过时 API 警告，不影响。`versionCode 9` / `versionName 0.6.2`。
- **真机反馈（0.6.2）**：安装后点「导出 .h30」提示「备份写入失败：java.lang.Throwable: A WebView method was called on thread 'JavaBridge'」——`BackupBridge` 在 JavaBridge 线程调用了 `WebView.getUrl()`，违反 WebView 单线程约束。
- **0.6.3 修复**：删除分享桥里的 `getUrl()` 来源校验，接口仍只注入 Capacitor 本地 WebView；文件写入与 `startActivity` 不变。`versionCode 10` / `versionName 0.6.3`，APK 9,128,260 bytes。真机未连接，修复后仍需再点一次导出确认。
- **0.6.4 导入修复**：真机反馈「有保存文件，但导入不了导出的文件」。最可能原因是安卓文件选择器按 MIME 过滤，`.h30` 被识别为 `application/octet-stream` 而不在 `application/json` 可选项中。把 `#importFile` 的 `accept` 改为 `*/*`；解析前去掉 UTF-8 BOM；空文件、读取失败、解析失败分别提示，并带上文件名与 KB 大小。`versionCode 11` / `versionName 0.6.4`，APK 9,128,488 bytes。Edge 注入 `.h30`（21,291 bytes，1 条录音）验证：`accept=*/*`，提示「已导入进度与 1 条录音」，IndexedDB 计数恢复为 1。安卓文件选择器是否已显示 `.h30` 仍需真机复测。
- 未做：真机安装、FileProvider 到「保存到文件」的最后一跳、微信接收 `.h30` 后回传导入；仍无模拟器/真机。下一步必须做真机三件套：录音权限、离线 MP3、`.h30` 保存与回导。
- **0.7.0 功能补全**：按 `docs/09` 的 P0 落地三项。新增 `#/check`：从 4 条音变规则的 20 个例词随机抽 20 词，每词 3 秒倒计时，用户自判「读对/读错」，超 3 秒记「慢」但仍可判对；结果写 `state.check.runs`（最近 12 次）与 `state.check.last`，并算正确率、平均用时、最弱 5 音（错 ×2、慢 ×1）。新增 `state.checkpoints`：D7/D14/D21/D30 完成测试自动写入拼读正确率、四维均分、跟读次数；进度页加四列柱状图与检查点列表，也可手动记录最近一次测试。新增 `#/grammar`：30 句型横向选择条、公式、5 例句、3 个替换槽；点替换词进入「按公式口头换词」练习，说对/还不熟都写 `state.grammar.practiced`，统计 90 槽位。`versionCode 12` / `versionName 0.7.0`。Edge 390×900 验证：D7 20 词跑完 75%（15/20，慢 1），检查点写入 D7；句型页 30 选择条、5 例句、替换槽与自评计数均正常。缺口：拼读仍是自判、不是 ASR；句型是口头自评、不是选择/填空自动判分；真人字母音、真机回导、SQLite 未动。
- **0.8.0 P1 补全**：新增 `#/phonology`：4 规则 chip（连音/鼻音化/紧音化/ㅎ 弱化）切换，规则卡展示触发条件、公式、提示，5 条「写法 → 实际发音」逐条播放；20 例混合自测，每题 3 个同规则干扰项，选完立即判分，结果写 `state.phonology.last/runs`（最近 12 次），附错题回看。新增 `#/intro`：`intro` 场景 15 句模板，60 秒倒计时，到 0 自动停；录音写 IndexedDB，`state.intro.attempts` 保留最近 4 次（id/at/duration/task/label），最近两次显示时长并可分别播放。修了 `playSequence` 未定义导致场景「连播」失效的问题，并让自介模板共用连播。今日页快捷入口从 7 个增至 9 个，进度页新增「音变自测」「1 分钟自介」两行。`versionCode 13` / `versionName 0.8.0`。Edge 390×900 验证：音变页 4 规则 20 例、20 题判分跑通（结果 35%，错题 13 条均列出）；自介页 15 句、60 秒计时、录音 2.7 秒/2.0 秒两次，attempts 的 id 与时长正确，两次对比显示 2.7→2.0 秒；今日页 9 个快捷入口。顺带修掉 `startRecording` 自定义 meta 丢失 `task`、导致录音 id 为 `undefined-*` 的问题。缺口仍是纯听辨、ASR、7 代表音专项、真人音与真机验收。
- **0.9.0 P2 起步**：新增 `#/library`：外部素材只存平台、博主、链接、标题、3 条收获、标签、对应天数；支持新增/编辑/删除，每条可一键生成或更新卡片草稿，草稿只存文本、不自动进 SRS；平台按 B 站/抖音链接自动识别，也可手动改。`#/speak` 增加影子跟读：0.8x / 1.0x 速度，从当前句连续播到场景末句，不逐句暂停；音频 MP3 用 `playbackRate`，系统语音用 `utterance.rate` 兜底；速度偏好写 `settings.shadowRate`。离开页面时统一停播。今日页快捷入口增至 10 个，进度页新增「学习台账」行。`versionCode 14` / `versionName 0.9.0`。Edge 390×900 验证：台账新增 `Candy 第3讲 收音`、URL 为 B 站时平台落为 `bilibili`；3 条收获与标签正常；卡片草稿生成后可回看/删除；影子跟读 0.8x/1.0x 切换持久化，点击提示「0.8x 影子跟读 · 10 句」，页面无横向溢出。缺口：卡片草稿没有真正建卡入口；短语页 A/B 角色、卡片 CRUD、真机验收、SQLite 未动。

- **0.10.0 P2 补全**：`#/cards` 增加自制卡片 CRUD：正面、背面、来源链接，可新增/编辑/删除；自制卡以 `deck:'custom'` 并入同一套 FSRS，`allCards()` 统一参与到期/新卡队列，新卡排序把自制卡置顶，删除时同时清掉 `state.seen` 中该卡。学习台账的草稿增加「转为卡片」，同一 `refId` 只保留一张对应自制卡，重复转换走更新；转换后草稿移除。`#/phrases` 增加 A/B 角色练习：`ui.phraseRole` 存 `off/A/B`，按句子顺序交替分配，己方台词直显，对方台词折叠为可展开的 `details`，播放与中文开关保留。卡片回合增加「结束这一轮」。`versionCode 15` / `versionName 0.10.0`。Edge 390×900 验证：角色 A/B 各折叠 5 句、展开正常、无横向溢出；自制卡新增后队列首张即自制卡，编辑/删除、草稿转卡、`.h30` 导出回导（`customCards:1`、`ui.phraseRole:"B"`）均通过。缺口：Android 真机仍未复测。

- **0.11.0 P1 补纯听辨**：音变自测拆成两套模式。看字选音保持原逻辑；听音选写法只播该例的实际发音 MP3，题干不显示韩文，三个选项为同规则例词的写法，答对判定为 `choice === written`。两套结果分别写 `phonology.runs/last` 与 `phonology.listenRuns/listenLast`，各自保留最近 12 次；错题回看按模式显示「应读」或「应选」。每题进入自动播一次，圆钮可重播；`.h30` 随 `progress` 带走两套历史。`versionCode 16` / `versionName 0.11.0`。Edge 390×900 验证：音变页出现两种练法；听音模式首题无韩文题干、3 个同规则写法选项、自动播放；20 题答完写入 `listenLast`（示例 25%），回到规则页显示「听音选写 25%」；看字选音仍正常。缺口：7 代表音专项、Android 真机仍未复测。

- **0.12.0 P1 补 7 代表音**：`content/phonology.yaml` 新增 `final_sounds` 7 条，字段含 `letter/sound/family/title/tip/example/audio`；`build.mjs` 校验 7 条、例词与音频存在，并把这 7 个例词写进 `audioMap`，`stats.audio` 由 380 变 387。`#/phonology` 新增「7 代表音」九宫格：ㄱ k、ㄴ n、ㄷ t、ㄹ l、ㅁ m、ㅂ p、ㅇ ng，各自显示例词（국/계란/옷/물/이름/밥/방）与中文，点一下播离线词音；新增「词 → 选收音」7 题，7 个选项，自动播放题干词音，单独写 `phonology.finalRuns/finalLast`。页脚增加「7 代表音与 20 例各 ≥80%」的结营线判断；错题按「应选 ㄱ k · 你选 ㄷ t」显示。`versionCode 17` / `versionName 0.12.0`。Edge 390×900 验证：7 个 tile 完整、无横向溢出；首题「계란」7 选项、自动播放；全选首项得 0%，按正确类别逐个点得 100%，`finalLast` 写入 `mode:'final'`、`total:7`、`correct:7`；首页显示「7 代表音 100%」与「结营线：未达标」（20 例仍 40%）。音频清单更新为 387/387，失败 0。

---

## 0.13.0 执行记录（2026-12-04）

- **句型自动判分**：`#/grammar` 增加「句意配对」20 题，取自 30 句型首个例句 + 2 个跨句型干扰项；答完写 `grammar.quizRuns/quizLast`，进度页新增一行「句意配对」。Edge 390×900 实测 20 题跑通，结果页、错题回看与再测正常。
- **SQLite 七表**：`H30Db.java` 建 `meta/card_state/session/checkpoint/mistake/recording/external_ref`；`save()` 全量镜像，`loadState()` 和 500ms 兜底 `restoreFromDbIfNeeded()` 可从 SQLite 恢复。桩测试清空 localStorage 后恢复出 `seen=1`、`quizLast=88`；APK dex 确认类存在。
- **安卓 ASR**：`SpeechBridge.java` 接系统 `SpeechRecognizer`，`ko-KR` + 优先离线；拼读页显示「系统语音判分」，识别匹配自动判对，不匹配显示转写并保留手判。未真机运行。
- **Windows 安装包**：`installer/hangul30.iss` 用 Inno Setup 编译 `Hangul30-0.13.0-windows-setup.exe`；静默安装到临时目录验证退出码 0、577 个 MP3、卸载干净。
- **版本/包**：`versionCode 18` / `0.13.0`。APK 12,546,916 bytes / SHA256 `C0B10848…87A5FA`；安装包 7,200,523 bytes / `C57AFBFB…B76BF`；便携 ZIP 5,335,757 bytes / `958540EC…D8DBCD`；577 条 MP3。
- `.h30` 实测导出 151,502 bytes，含 `app:'0.13.0'`、4 条录音、`quizLast=10`；回导后 `quizLast=10` 恢复。
- 字母与场景句已补 A/B 双音轨（Edge TTS A 女/B 男）。仍未做：真人字母录音、桌面 ASR、Android 真机运行验证；`adb devices` 为空。
---

## 0.14.0 执行记录（2026-12-04）

- **拼块生成器**：`#/spell` 新增初声 19 / 中声 21 / 终声 27（含“无”）三排；`composeSyllable()` 用 `0xAC00 + 초*588 + 중*28 + 종` 合成；`repJong()` 把 ㄲ/ㅋ/ㅅ/ㅆ/ㅈ/ㅊ/ㅌ/ㅎ → ㄱ/ㄷ、ㅍ/ㅄ → ㅂ、ㄵ/ㄶ → ㄴ、ㄻ → ㅁ、ㄺ/ㄼ/ㄽ/ㄾ/ㄿ/ㅀ → ㄹ。预览同时显示写法与实际读音。
- **软键盘**：`state.spell.out` 存输出；「＋ 加入音节」写一个合成音节，另有空格、回退、清空。盲拼时先用软键盘拼，提交后与目标词逐字比较。
- **盲拼听写**：`SPELL_WORDS` 从 `CHECK_WORDS` 过滤 2–4 音节且有离线音频的例词（19 个）；每轮 10 题，只播 `pronounced`，不显示韩文；结果写 `spell.runs/last`。Edge 实测：三排按钮 19/21/28 个；ㄴ+ㅓ+ㄴ 预览 `넌`；提交 `넌`、空格后再提交 `넌 넌`、回退为 `넌 `；清空正常；10 题全用 `넌` 提交得 0/10，错题列出 10 个正确写法。
- **周预算**：`allowedNew()` 在 Today、`startSession`、`cardsView` 生效。实测把当日 `log.new` 注入 60，Today 显示「本周新卡 60/60」「剩余可发 0」「待学新卡 · 共 5」「0」，点击开始时被拦下，提示「本周新卡已到 60 张上限，先复习到期卡」，不进入 SRS。
- **备份**：`.h30` 增加 `checksum`（FNV-1a 8 位）；导出实测 `app:'0.14.0'`、`checksum:'f00d91b4'`（无录音、2 KB 包）；同文件回导成功；改坏 `checksum` 后导入被拒，提示「备份校验和不匹配」；导入前写入 `hangul30.preimport`，进度页显示备份时间，「恢复导入前进度」点击后成功。
- **包体**：APK 12,541,102 bytes / `5EE5215B…C2047`，`versionCode 19` / `0.14.0`；安装包 7,203,424 bytes / `872A7AF7…A4AA`；便携 ZIP 5,339,471 bytes / `9045F761…FD3`，583 entries / 577 MP3 / 无 profile。安装包静默安装 exit=0，内含 `spell-quiz-start`、`bundleChecksum`、577 MP3，卸载后目录清空。
- 仍未做：真人字母录音、桌面 ASR、桌面 SQLite、局域网直传、安卓 SQLite/系统 ASR 真机验证（`adb devices` 仍为空）。用户已真机确认 40 字母 A/B 双音轨可播、.h30 导出与回导正常、跟读录音可用（录音库 1 条、自评均分 3.0）。
---

## 0.15.0 执行记录（2026-12-04）

- **桌面 SQLite**：引入 `sql.js@1.13.0`（MIT），`scripts/build-web.mjs` 把 `sql-wasm.js` 与 660 KB WASM 以 base64 内联；`initDesktopDb()` 从 IndexedDB `hangul30.sqlite` 载入库文件，启动建七表；`save()` 后 350ms 去抖 `syncDesktopDb()`，把进度拆进 `card_state/session/checkpoint/mistake/recording/external_ref`，完整 JSON 写 `meta.progress_json`；localStorage 为空时可从 SQLite 恢复。
- **桌面实机测试**：Edge `file://` 打开 `app/web/index.html?v=015db2#/stats`，进度页显示「本机 SQLite（sql.js）七表 · 卡 1 / 会话 1」与「SQLite 自检 · 写入/读取通过 · 7 表 · 2033 字节」；评分后卡数变 2、字节变 2236；清空 localStorage 后 reload，恢复 `seen=1`、`1/260`，再评分 `seen` 保持 1、`log.new=1`。页面无 JS 异常。
- **桌面 ASR**：`speechStart()` 在无 `H30Speech` 时用 `SpeechRecognition/webkitSpeechRecognition`（`ko-KR`，3 候选）；拼读页与进度页出现「系统语音判分 / 语音识别 · 测试」。Edge 中构造器存在；实际识别需要麦克风授权，可能联网，取决于系统语音包。
- **安卓自检**：`H30Db.selftest()` 写 `meta.selftest_nonce` 再读回，返回 `ok/writeRead` 和七表计数；`testAsr()` 直接调 `SpeechBridge`，结果显示在进度页，不写学习记录。0.15 APK 已编译，`versionCode 20` / `0.15.0`，577 MP3；真机 SQLite 自检通过（七表、1723 字节），ASR 因无韩语服务不可用。
- **包体**：APK 13,034,038 bytes / `93FF96A7E4BF2DDDB62B7D0A2F676130005D82A932766BE3CAC719AE6907AAEA`；安装包 7,549,476 bytes / `DB1F4F08F01D7198DEB6BC568FB9302517EC4859245C8272E5078977E8AF3590`；便携 ZIP 5,772,024 bytes / `AF623F1BD4562431974D7F38594633C602FE6CC01A26321D35908F7905B89513`，583 entries / 577 MP3 / 无 profile。
- **安装验证**：静默安装 exit=0，577 MP3、`index.html` 1,346,594 bytes；卸载 exit=0，目录清空。
- 仍未做：真人字母录音、局域网直传；安卓 0.15 的 SQLite 自检已真机通过（七表、1723 字节）；ASR 因该机无韩语识别服务不可用，保留自判。

## 0.16.0 执行记录（2026-12-04）

- **局域网直传**：`app/web/app.js` 新增 `lanMakeOffer()`、`lanAccept()`、`lanConnect()`、`lanCopy()`、`lanReset()`；`RTCPeerConnection` 不配 STUN/TURN，SDP 用 base64 手动交换；接收端走 `applyBundle()`，复用 `.h30` 的 checksum、导入前备份、录音入库与回退。
- **直传实测**：Edge 两个标签页，A 生成 1,052 字符邀请码，B 生成 1,052 字符应答码，A 完成后显示「已发送 0 条录音，等待对方写入」，B 显示「已接收并导入，可以关闭了」；两边 `window.__err` 为空。测试录音库为空，所以是 0 条。
- **安卓离线 ASR**：`android/app/build.gradle` 加 `com.alphacephei:vosk-android:0.3.47` 与 `assets.srcDirs += ['../vosk']`；`VoskBridge.java` 首次识别解压 `vosk-model-small-ko-0.22.zip` 到 `filesDir`，用 `AudioRecord` 16 kHz PCM 喂 `Recognizer`；`SpeechBridge` 在系统服务不可用或识别报错时自动回退，`android:largeHeap="true"`。
- **构建**：`npm run build:web` 通过（260 卡 / 150 句 / 577 音频）；`npx cap sync android` 通过；Gradle `assembleDebug` 通过；APK `versionCode 21` / `0.16.0`，135,902,970 bytes，含模型与 4 个 ABI 的 `libvosk.so`。
- **Windows**：`index.html` 1,353,965 bytes 复制进 `dist/windows`，Inno Setup 6.7.3 编译成功；静默安装 exit=0、577 MP3、卸载 exit=0 目录清空。
- **仍未做**：Vosk 真机识别未实际跑；跨两台真机的直传未现场测；40 字母真人录音仍无素材。

## 0.17.0 执行记录（2026-12-04）

- 目标：不改课程与功能边界，专修每天会碰到的交互摩擦。
- 今日页：`todo` 计数与按钮状态；4 个核心入口 + `details` 折叠 6 项专项；今日已评/新学/剩余常驻。
- 全局：`render(forceTop)` 保留同页 `scrollY`；hash 切换置顶；选字母滚到详情。
- 局域网：`lan.phase` 状态机 + 三步条 + 发起/接收双卡 + 邀请码/应答码分离 + `aria-live` 成功/失败着色。
- ASR：`H30SpeechStatus` 接收 `loading/listening/system`；Vosk 解压与系统识别分别上报；测试按钮识别中禁用。
- 样式：焦点环、`aria-current`、`prefers-reduced-motion`、560px 以下单列。
- 构建：`npm run build:web`（260 卡 / 150 句 / 577 音频）；`npx cap sync android`；Gradle `assembleDebug`；Inno Setup 6.7.3。
- 实测：390×844 截图 3 张；12 路由渲染；`scrollY` 2087 保持；双标签页 LAN 1,052/1,052 码通过；安装/卸载 exit=0 + 577 MP3 递归校验。
- 包体：APK 135,912,418 bytes / `88679D09…`；Setup 7,553,476 / `961F034F…`；ZIP 5,777,142 / `E25E8FCD…`。
- 未完成：真人字母音、Vosk 真机识别、跨真机直传。

## 0.18.0 执行记录（2026-12-04）

- 目标：补“今天学完不知道学了什么、没有回看”的闭环。
- 数据：`state.reviewLog` 按天记 `{id, at, q, new}`，每天 200 条、最近 14 天；`normalizeReviewLog()` 清洗；随 `.h30` 备份。
- 评分：`grade()` 在 `bumpLog()` 后写 `recordReview()`，同时把本轮结果存进 `session.results`。
- 完成页：本轮卡片 / 新学 / 标忘记 + 最多 6 张答案预览；按钮「看今日回顾」。
- 今日页：有评分时显示 `review-cta`；无评分不显示。
- 回顾页：`#/review`，今天/昨天/前天；按 deck 分组；`details` 展开完整答案；「再练一遍」重新组队；只读不改 SRS。
- 提前退出：`card-exit` 有评分时进 `#/review`，无评分回卡片页。
- 构建：`npm run build:web`（260 卡 / 150 句 / 577 音频）；`npx cap sync android`；Gradle `assembleDebug`；Inno Setup 6.7.3。
- 实测：5 张字母卡完成 → 5 张摘要 → 回顾 5 张 / 5 次 / 5 新；`ㄱ` 展开「松音 · 代表音 k」；昨天空态；再练 `1 / 5`；提前退出进回顾；13 路由 390×844 无溢出、无 JS 异常。
- 包体：APK 135,315,798 bytes / `C01874D5…`；Setup 7,556,339 / `4D67CF6A…`；ZIP 5,780,806 / `CFFB5A07…`。
- 未完成：真人字母音、Vosk 真机识别、跨真机直传。

## 0.18.1 执行记录（2026-12-04）

- 目标：安卓拆完整版 / 轻量版两个可并存包，并做一轮交互逻辑审计。
- 构建：`build.gradle` 新增 `asr` flavor；完整版保留 Vosk 依赖与 `../vosk` 资产；轻量版 `applicationIdSuffix ".novosk"`、`versionNameSuffix "-novosk"`，不引 Vosk。
- 源码：`SpeechBridge`/`VoskBridge` 移到 `src/withVosk/java`；`src/noVosk/java` 提供不引用 Vosk 的同名 `SpeechBridge`。
- 交互：今日常驻回顾入口；回顾 14 天日期条；结束本轮保存续学快照；完成页无剩余禁用“再来一轮”；今日计数改“次”；`SpeechBridge.engine()` 让 UI 区分版本；有效事件计数；卡片页写明 60 张到期上限。
- 审计：`docs/10-interaction-audit.md` 记录 13 项发现（9 修复、4 保留/设计边界）。
- 实测：主链 5 张 → 评 3 张 → 结束 → 回顾显示“继续 · 剩 2 张” → 恢复 `4/5` → 评完 `5/5/0`；13 路由无溢出、`__err` 空；14 日期 chip 横向滚动。
- 包体：完整版 135,929,347 bytes / `3D7A8B1C…`；轻量版 13,667,327 bytes / `C6C95A9D…`；均 `versionCode 24`，577 MP3。
- 未完成：两包真机安装、Vosk 真机识别、跨真机直传、session 跨进程持久化。

## 0.19.0 执行记录（2026-12-04）

- 目标：按用户截图与“很多页面样式不统一、视觉没对齐、操作不友好、没有返回”的反馈，全面整改 13 个路由。
- Web：新增 `pageHead`、`appBack`、`endSession`；统一 `.page/.soft/.card` 间距与圆角；新增页面返回与滚动后 sticky 顶栏返回；`topbar` 品牌固定 60px；`tabbar` 次页回退高亮主入口。
- 交互：空卡片页只留全宽“＋ 自制卡片”；今日完成态改只读状态；完成页“今天已清空”改“去练场景句”；字母详情只在详情远离首屏时滚动；录音/测验返回确认。
- 视觉：字母选择器换行；场景/句型/日期条右缘渐变；回顾标签靠右；检查点四格；统计备份 2×2；跟读/拼块/LAN 按钮等宽；textarea 禁缩放。
- 验证：13 路由 390/320 无横向溢出；13 返回目标通过；滚 600px sticky 顶栏返回命中；5 卡主链与完成页底部按钮通过；`window.__err` 空。
- 构建：`npm run build:web` → `npx cap sync android` → Gradle `assembleWithVoskDebug assembleNoVoskDebug`（JDK 21、SDK 36、Gradle 8.14.3）；Inno Setup 6.7.3；便携 ZIP `Compress-Archive`。
- 包体：完整版 135,936,314 bytes / `62F164EF…`；轻量版 13,674,294 / `24B6F0DA…`；Setup 7,558,677 / `3CAA1F8E…`；ZIP 5,785,691 / `59D9DFAF…`。
- 未完成：真机安装、Vosk 真机识别、跨真机直传、真人字母音。

---

## 0.20.0 执行状态（2026-12-04 补记）

- M1 数据骨架：315 卡（40 字母 / 32 音变 / 7 收音 / 200 主动词 / 36 句型），另有 200 只读词不进 SRS。
- M4 语料：16 场景 / 190 句 / 759 个唯一 MP3；7 规则 32 例、15 组最小对立、30 收音词。
- M5 学习闭环：SRS、30 天回顾、六类测验、D30 六项 + 100 词口述、分支对话、覆盖/合并导入。
- 当前仍缺：40 字母真人音、15 组最小对立真人音；APK 未真机安装；Vosk 真机识别未现场跑。

## 0.20.1 热修复（2026-12-04）

- 触发：用户真机截图反馈字母详情底部 `가 / 고 / 김` 点击无反应。
- 修复：40 字母 120 个例词去重为 113 个音节，新增 113 条离线音并写入 `audioMap`；`speak()` 增加无离线音 / 无韩语语音包的明确提示。
- 构建：`npm run check` 878 音频 / 0 缺失；`npm run build:web` 内核 1,516,346 bytes；Android `versionCode 27` / `0.20.1`；Windows 安装包与便携 ZIP 0.20.1。
- 验证：浏览器点击 `가` 实测请求 `audio/letter-examples/ex-001.mp3`；四包内容核对 872 MP3，Windows 静默安装 exit=0。

## 0.20.4 前端审计执行状态（2026-12-05）

- 审计：通读 `app/web/app.js` 全量；Edge CDP 390×844 真实点击；30 个路由入口逐页渲染；每组场景隔离 localStorage / IndexedDB，测试后恢复现场。
- 修复：35 类问题，覆盖导入合并、覆盖清录音、备份截断、分支对话、会话快照、到期排序、回顾筛选/练习、检查点、录音跨页、异步录音竞态、播放失败、XSS、非法路由、返回目标、结营入口、60 卡截断、自制卡预算、测验文案、听力泄露、空态、局域网分片、Android 口述记录、死分支、无效 id、检查点自评、构建重复警告。
- 构建：`node --check` 通过；`npm run build:web` 315 卡 / 190 句 / 36 句型 / 878 音频 / 缺失 0；`npx cap sync android`；Gradle 两 flavor 成功。
- 四包：`dist/Hangul30-0.20.4-*`，APK `versionCode 30`，Windows `0.20.4`；四包内嵌 `index.html` 均为 1,534,493 bytes / SHA256 `EB250CEA...`。
- 回归：30 路由 0 异常；合并 / 覆盖 / checkpoint / 录音库 201 / 筛选 1 行 / 分支对话 / 到期排序 / last-session 专项脚本通过。
- 未完成：Android 真机 WebView / TalkBack / 录音权限 / 系统语音识别、局域网双机、全部 315 卡逐卡、完整 20/30 题、全部 `cards/new` 表单实跑；无独立第二评审者。

## 0.20.5 交互一致性执行状态（2026-12-05）

- 审计：沿 0.20.4 的 30 路由清单，用 Edge CDP 390×844 重新截图与元素盘点；核对返回目标、横向滚动提示、按钮语义、周进度文案与自评前置条件。
- 修复：二级页顶栏返回统一（`cards/new` / `phrases/<scene>` / `grammar/<id>`）、测验按模式回落练习页、场景/规则/句型横向条加滑动提示、数字格加 ♪ 与发音说明、周进度改“本周已学新卡”、中文显示改明确开关、跟读未录音评分不保存并给出前置提示、无效卡片文案改“没有找到这张卡片”。
- 构建：`node --check` 通过；`npm run check` 878 音频 / 0 缺失；`npm run build:web` 315 卡 / 190 句 / 36 句型；`npx cap sync android`；Gradle 两 flavor 成功；Inno Setup 与便携 ZIP 成功。
- 四包：`dist/Hangul30-0.20.5-*`，APK `versionCode 31`，Windows `0.20.5`；四包内嵌 `index.html` 均为 1,537,352 bytes / SHA256 `7583F69C...`；Windows 静默安装 exit=0，872 MP3。
- 回归：30 路由无横向溢出；0 个 <40px 可见按钮；`cards/new` / `phrases/greeting` / `grammar/g-01` 顶栏返回通过；`quiz/sound` 顶栏返回落 `phonology`；未录音点评分不落库。
- 未完成：Android 真机 WebView / TalkBack / 录音权限 / 系统语音识别、局域网双机、全部 315 卡逐卡、完整 20/30 题、全部 `cards/new` 表单实跑；无独立第二评审者。
## 0.23.0 内容覆盖执行状态（2026-12-06）

- 范围：主动词 200→260，句型 36→48，场景 16→20、190→230 句；新增 `taxi/cafe/airport/return`；D15–D20 每天 8 句型；计划同步 W2/W3/W4 目标与 D8/D12/D13/D14/D21/D26/D27 文案。
- 内容管线：44 个主动/被动词冲突通过原位替换只读词解决，不放宽校验；新增词、句型、场景 A/B 音轨全部生成并写入音频映射。
- 构建：`npm run check` 通过（387 卡 / 1015 条音频 / 缺失 0）；`npm run build:web` 通过；`npm run test:srs` 改为读内容包卡量后通过（387 卡 / 1644 次评分）。
- 四包：APK `versionCode 36` / `0.23.0`，Windows 安装包 `0.23.0`；两版 APK 各 1012 MP3，完整版 4 个 `libvosk.so`、轻量版 0 个；Windows 静默安装 exit=0，卸载 exit=0。
- 回归：390×844 与 320×568 各 30 路由，0 横向溢出、0 无 handler、0 个 <44px 可见控件、0 Runtime exception；新增内容链路与 48 句型全量测验实测通过。
- 未完成：Android 真机安装；真人字母音与最小对立音；局域网双机；无独立第二评审者。

## 0.23.1 真机回归修复执行状态（2026-12-06）

- 真机：OnePlus `PLQ110` / Android 17 / 1272×2800，轻量版覆盖安装 `Success`，`versionCode 37` / `0.23.1-novosk`，学习数据保留。
- 修复：Android 13+ 预测式返回接管 + 旧版 `onBackPressed`，统一走 Web `h30HandleBack()`；JS 确认框按钮中文化。
- 通过：今日、字母表与详情、卡片翻面/评分、场景隐藏中文/演 A 演 B、语法 48 句型/20 题测验、进度、麦克风授权、19.8 秒录音与回放、四维自评、离线音频。
- 触控：427 CSS 宽 21 条主路由，0 横向溢出、0 个 <43.5px 可见按钮。
- 四包：两版 APK `versionCode 37` / `0.23.1`；Windows 静默安装 exit=0、1012 MP3，卸载 exit=0、目录清空；`SHA256SUMS-0.23.1.txt` 已生成。
- 未完成：完整版 APK 未装真机；TalkBack、系统语音识别、局域网直传；真人字母音与最小对立音；无独立第二评审者。

## 0.23.2 三项修复与 16 KB 对齐执行状态（2026-12-06）

- 真机：OnePlus `PLQ110` / Android 17；完整版 `versionCode 38` / `0.23.2`、轻量版 `0.23.2-novosk` 均覆盖安装 `Success`，数据保留。
- 修复：拼读自测 Vosk 12.4 秒看门狗与 JS 识别中/18 秒超时；SQLite `recording` 全量镜像；原生 `H30TTS` 桥 + `USAGE_MEDIA` 音频属性；Vosk 0.3.75 / JNA 5.18.1 解决 16 KB 对齐。
- 通过：静默 ASR 约 12 秒返回 `empty`；`recording` 4 行；`available=yes`、`H30TtsDone` 回调、AudioTrack `STREAM_MUSIC` 27,507 帧；16 KB 兼容弹窗消失；两版 APK 启动回归；Windows 安装包/便携包启动回归。
- 四包：完整 APK 151,864,033 bytes、轻量 APK 19,248,900 bytes、setup 10,688,735 bytes、ZIP 9,208,672 bytes；`SHA256SUMS-0.23.2.txt` 已生成。
- 未完成：真实韩语朗读识别准确率、TTS 听感主观确认、轻量版全路由、Windows 全路由；无独立第二评审者。详见 `docs/14-full-apk-test-0.23.2.md`。

## 0.23.3 UI 打磨执行状态（2026-12-07）

- 真机：OnePlus `PLQ110` / Android 17；完整版与轻量版 `versionCode 39` / `0.23.3` 均覆盖安装 `Success`，学习数据保留。
- 通过：顶部 `1/388` 起笔可见；字母 tab 根页顶栏无返回，字母详情 `page-in` 且有返回，返回后 `page-back`；最小对立答对绿底、其余 34% 透明；SRS 翻面与自评按钮正常；跟读页“本次未录”与历史自评说明、未录点击自评 toast；两版 APK 启动，Windows 安装/卸载 exit=0。
- 四包：完整 APK 144,164,878 bytes、轻量 APK 18,582,178 bytes、setup 10,690,798 bytes、ZIP 9,212,946 bytes；`SHA256SUMS-0.23.3.txt` 已生成。
- 验证边界：转场未逐帧录屏；ASR 等待未用真人韩语实跑；轻量版与 Windows 未逐路由；Android 多一张本机自制卡；无独立第二评审者。详见 `docs/15-ui-polish-0.23.3.md`。

## 0.23.4 P0 增强执行状态（2026-12-07）

- 范围：按 16 项清单先完成 P0 六项；不新增课程、不接账号/远端 AI。
- 今日：三段计划 `0/3` 与 44px 勾选；每日目标 `10/15/20/30` 张；18:00 后应用内提醒；连续保护 7 天一次。
- 练习：`#/practice` 5/10/20 分钟组卷、到期/薄弱卡、最近错题、7 日负载；今日新卡清零后可提前一天学 D N+1。
- 反馈：测验错题显示类别/口型/例句/场景出处，并可同模式再练 2 题；错题本写入本机。
- 周报：进度页 7 日热力图、40 音字母掌握、未来 7 天到期。
- 构建：`node --check` 通过；`npm run build:web` 通过（387 卡 / 230 句 / 1015 条音频 / 缺失 0）；Web 内核 1,655,404 bytes / SHA256 `03467801DD619571EC91846C3B1C7DB5F4FDCFCB279C60C70B92BD39CD3839A6`。
- 四包：完整 APK 144,181,762 bytes、轻量 APK 18,599,066 bytes、setup 10,692,217 bytes、ZIP 9,201,433 bytes；完整/轻量覆盖安装 `Success`，Windows 静默安装 exit=0、1,012 MP3；ZIP `testzip()` 通过；`SHA256SUMS-0.23.4.txt` 已生成。
- 回归：27 条主路由无运行时异常/横向溢出；390×844 与 320×720 今日/练习中心/进度页无横向溢出；勾选落库、错题解释、再练 2 题、提前学、连续保护均实测。
- 未完成：系统通知/后台提醒；Android/Windows 包未逐路由；P1/P2 未开始；无独立第二评审者。详见 `docs/16-p0-enhancements-0.23.4.md`。

## 0.23.5 P1/P2 十项增强执行状态（2026-12-07）

- 范围：完成 16 项清单剩余 P1 7–12 与 P2 13–16；不新增课程、不接账号/远端 AI。
- P1：字母详情侧面口型 + 描红画布；听写/填空/排序/听音选字四题型；跟读原声/我的时长对比；复习上限 40/60/90/120 默认 60；全局播放条倍速/循环/停止。
- P2：`#/start` 三步上手、`#/search` 本机检索、`Ctrl+K`/`Esc`/数字键/Enter 键盘路径与 `:focus-visible`、备份 ≥5 张或 7 天提醒。
- 构建：`node --check` 通过；`npm run build:web` 通过（387 卡 / 230 句 / 1015 条音频 / 缺失 0）；Web 内核 1,708,674 bytes / SHA256 `33275F16B69FFA02905F3C54369B4222D5A3B570060A9E3B74B074E9FD5FE568`。
- 四包：完整 APK 144,914,510 bytes、轻量 APK 19,331,810 bytes、setup 10,702,156 bytes、ZIP 9,214,777 bytes；完整/轻量覆盖安装 `Success`（versionCode 41 / 0.23.5），Windows 静默安装 exit=0、1,012 MP3；ZIP 1,014 项 `testzip()` None；`SHA256SUMS-0.23.5.txt` 已生成。
- 回归：390×844 25 条路由（含四个 drill/start/search）`errs/rej/missing/overflow` 全空；320×720 新增页面无横向溢出；真机字母描红/口型、听写反馈、播放条、上手、搜索 4 条均截图通过。
- 未完成/边界：逐字笔顺动画（无路径数据）、语音波形/基频、完整 WCAG/axe；系统通知/后台提醒仍未接原生桥。详见 `docs/17-p1-p2-enhancements-0.23.5.md`。

## 0.23.6 原生修复与交互打磨执行状态（2026-12-07）

- 底栏：定位根因为 ≥720px `position: sticky` 随文档流停在内容末尾；改为 fixed，桌面浮动 dock。1100×760 today/search/start 均 `top 676 / bottom 746`；390 均 `top 775 / bottom 844`；320 均 `top 651 / bottom 720`。
- 抖动细节：底栏改不透明纸色；tab 按下不做 `translateY`；移除底栏/播放条 blur；播放条与 dock 间距 7px（移动）/ 8px（桌面）。
- 键盘：`kb-open` 隐藏固定栏，真机 427×941 聚焦搜索框 dock 消失，收起后回到 `top 855.5`。
- 原生：状态栏深色图标与纸色底；Manifest `adjustResize`、预测式返回；启动主题 `postSplashScreenTheme` / 关闭强制深色；备份 `ACTION_CREATE_DOCUMENT`；TTS stop 回传 ID；ASR 权限自动续跑；`onDestroy` 释放桥。
- 构建：`npm run build:web` 通过（387 卡 / 230 句 / 1015 条音频 / 缺失 0）；Web 内核 1,712,059 bytes / SHA256 `999E006C27470EAC0E5F31C610F369A6A166039713E4B305498A01B1A9EE1ABE`。
- 四包：完整 APK 144,943,371 bytes、轻量 APK 19,337,993 bytes、setup 10,702,822 bytes、ZIP 9,215,559 bytes；完整版真机覆盖安装 `Success`；两包 zipalign 通过；ZIP 1,014 项（1,012 MP3）逐项读取通过；`SHA256SUMS-0.23.6.txt` 已生成。
- 验证：真机状态栏、键盘、备份取消/保存、TTS stop 回调通过；语音判分进入识别加载态，无需二次点击；桌面 1100/390/320 关键路由无溢出。
- 未完成/边界：权限拒绝分支与真人韩语 20 词未实测；Windows 壳未重做；系统通知/后台提醒未接；release 仍为 debug 签名。详见 `docs/18-native-and-interaction-0.23.6.md`。

## 0.23.7 切页跟随、底栏稳定与自绘下拉执行状态（2026-12-07）

- 底栏下沉：转场横向溢出导致 390×844 `innerHeight` 临时 875；`html, body` 写入 `overflow-x: hidden; overflow-x: clip;` 后，9 帧采样 dock bottom 稳定 844；1100×760 稳定 746，真机 427×941 稳定 941。
- 场景跟随：`revealActiveSceneChip()` 在 render 后把激活 chip 居中；390 下 `scrollLeft=1925`，真机 427 下 `1891.4`，第 18 个场景可见。
- 自绘下拉：替换 5 个原生 `select`，保留 hidden input / change 逻辑；面板按顶栏、底栏、`visualViewport` 自适应上下翻转与高度，支持点击外部 / Esc / 页面滚动 / resize 关闭，面板内部滚动不关闭；打开时选中项自动滚入视野。
- 构建：`npm run build:web` 通过（387 卡 / 230 句 / 1,015 条音频 / 缺失 0）；Web 内核 1,720,125 bytes / SHA256 `9959FE8114A51C00030AF0C2D838E1BBBE8E8DD2AE9BE6A7B7CB2EA1CCD5252C`。
- 四包：完整 APK 144,924,708 bytes、轻量 APK 19,345,340 bytes、setup 10,704,358 bytes、ZIP 9,217,724 bytes；完整版真机覆盖安装 `Success`（versionCode 43）；两包 zipalign 与 apksigner 通过；ZIP 1,014 项（1,012 MP3）逐项读取通过；`SHA256SUMS-0.23.7.txt` 已生成。
- 验证：桌面 390 与真机 427 各扫 25 条路由，0 error、0 横向溢出、每页 dock 贴底、`select=0`；320×720 picker 无横向溢出；场景横条与设置/台账 picker 均截图确认。
- 未完成/边界：只逐项复现场景 chip 的点击不跟随；Windows 壳未重做；系统通知/后台提醒未接；release 仍为 debug 签名。详见 `docs/19-interaction-followups-0.23.7.md`。

## 0.23.8 语义口径修复执行状态（2026-12-07）

- 每日上限：`dueServed` 落库已服务的到期卡；`dueForSession()` 按当天剩余额度截断，`reviewCap` 90/120 不再被 60 截断；`reviewLog` 事件新增 `due` 字段。
- 目标与完成态：设置/今日页统一“每日评分目标 / 今日已评 X/Y 次”；有剩余到期显示“上限已到，剩余顺延”，无剩余未达目标显示“今日新卡与到期已清”，不再误写“今日任务已完成”。
- 卡片页：新卡数与今日页、`startSession()` 队列一致；`todo=due+offeredFresh`；周报“本周评分 / 新学”“已学字母”“次评分”；SRS/FSRS 改“间隔复习”，“学习台账”改“学习素材”。
- 设置布局：长副注改独立行并允许标题换行；390/320 设置页 `scrollWidth=clientWidth`，picker 不再被顶出。
- 构建：`npm run check` 通过（387 卡 / 1,015 条音频 / 缺失 0）；`npm run test:srs` 通过（387 卡 / 30 天 / 1644 次评分）；Web 内核 1,724,418 bytes / SHA256 `D9C526D592784066729C295F3993BD4DD3F31BF2142C42E255CB5CF57BFDEDDE`。
- 四包：完整 APK 144,928,565 bytes、轻量 APK 19,349,193 bytes、setup 10,705,180 bytes、ZIP 9,218,732 bytes；完整版真机覆盖安装 `Success`（versionCode 44 / 0.23.8）；ZIP 1,014 项（1,012 MP3），index 同 SHA；`SHA256SUMS-0.23.8.txt` 已生成。
- 验证：桌面 390×844 与 320×720 各 21 路由 0 error、0 横向溢出；100 due / cap 40、cap 90、cap 满、无到期无新卡均按预期显示；真机启动上手页确认“次 / 张”与默认 15/14。
- 未完成/边界：未做 Android 25 路由逐条复跑；未做 Windows 交互安装；`dueServed` 只回填带 `due` 字段的新版事件；release 仍为 debug 签名。详见 `docs/21-semantic-fixes-0.23.8.md`。


## 0.23.9 前端一致性执行状态（2026-12-07）

- 源码：P1 对比度 / Toast live region；单一 token root；Noto Serif KR 子集内联；390 数字格 3 列、320 2 列；320 触控 44px；skip link / LAN label / 例句 aria；≥980px 左侧 rail；进度动画改 transform。
- 构建：`npm run check` 387 卡 / 230 句 / 1015 条音频 / 缺失 0；`npm run test:srs` 387 卡 / 30 天 / 1644 次评分；`npm run build:web` 2,040,890 bytes / SHA256 `8465C621...`。
- 审计：390 / 320 / 1024 各 21 路由 0 error、0 横向溢出、0 低对比度、0 小触控；`impeccable detect` 仅 trace-pad 描红格 1 条 advisory。
- 四包：APK 144,705,838 / 19,126,466；setup 10,946,628；ZIP 9,456,106；完整 APK 真机 install Success（versionCode 45）；setup 静默安装 exit=0、1012 MP3。详见 `docs/22-design-consistency-0.23.9.md`。

## 0.23.10 页面转场统一执行状态（2026-12-07）

- 方向：删 `popstate` 全局布尔，页面按 0 层（六标签）/ 1 层（详情、会话、测验、带参页）的层级差出 `page-in` / `page-back` / `page-tab`；应用内返回用一次性 `pendingBack`。从子页点标签回顶层与按返回键同向。
- 节奏：四类转场统一 `--dur-3` 220ms + `--ease-out` + 12px 位移；组件裸时长收进 `--dur-1/2/3`，全站只剩三档。
- 外壳：顶栏 / main / 底栏 / 播放条 / 播报区只建一次；底栏高亮过渡、进度条宽度过渡、同类名转场强制回流重放。
- 细节：站内确认卡、全站焦点环、`title` 接管、路由 aria-live、`::selection`、`color-scheme`、桌面 `scrollbar-gutter`、reduced-motion 全局兜底。
- 构建：`npm run check` 387 卡 / 230 句 / 1015 条音频 / 缺失 0；`npm run test:srs` 387 卡 / 30 天 / 1644 次评分；Web 内核 2,057,604 bytes / SHA256 `5884448F...`。
- 审计：390 / 320 / 1024 各 21 路由 0 error、`scrollWidth == clientWidth`、0 低对比度、0 小触控；转场四类均 0.22s，首帧位移 ±12px / 0 符合层级。
- 四包：APK 144,720,442 / 19,141,070；setup 10,951,309；ZIP 9,462,755；versionCode 46 / 0.23.10；两包 zipalign + apksigner 通过，包内 index 2,057,604 bytes。详见 `docs/23-frontend-motion-0.23.10.md`。

## 0.23.11 版心与页内动效执行状态（2026-12-07）

- 页内切换：`phrases` 参数降为页内选择（depth 0、无返回键）；`IN_PAGE_SWAP` 让场景页/跟读页/字母详情的换参只走 `[data-swap]` 内容块（220ms / 同曲线 / 12px，方向按索引）；顶栏不再位移，横向 chip 条记忆滚动、平滑居中、左侧淡出。
- 版心：六档间距令牌 + 三档行高令牌 + 卡片 16px 内边距；标题行固定 44px；今日页并入 `page-head`；`--fs-title` 单档；`.lede` 不再限宽；韩语按词换行。
- 构建：`npm run check` 387 卡 / 230 句 / 1015 条音频 / 缺失 0；`npm run test:srs` 387 卡 / 30 天 / 1644 次评分。
- 审计：21 路由 × 390/1024 宽度、左边缘、字阶、行高、卡片内边距一致；390/320/1024 各 0 error、`scrollWidth == clientWidth`、0 低对比度、0 小触控；页内 swap 均 0.22s 且整页无动画。
- 收尾：早期 `.page-head-side` 的 2px 上内边距（46 vs 44）删掉；场景/字母换参改 `replaceState`；三处 chip 补 `aria-pressed`。
- 四包：APK 144,725,602 / 19,146,230；setup 10,953,267；ZIP 9,464,952；Web 内核 2,064,410 bytes；两版 APK apksigner 通过、versionCode 47，三包内 index.html 与源文件同 SHA。`gradlew clean` 后重打（增量包会多出约 960KB）。详见 `docs/24-layout-rhythm-0.23.11.md`。
## 0.23.12 记忆层与跟读闸门执行状态（2026-12-07）

- 记忆层：40 字母 `memory`（口诀 / 高频词锚 + 字形），ㄱㄷㅂㅈㅎ 五个 `medial_*`（词首 / 词中），ㅋㅌㅍㅊ 四个 `drill`（纸片测试）；字母表四组（松音 / 紧音 / 送气 / 鼻流）与元音四组；字母详情记法卡 + 一音五词（首音节筛词 + 三部分拆解）；抽卡背面同步。
- 教学法：音变页中文连读类比引子；跟读页「盲听 → 录音 → AB 对比」三步，未听原声时录音键 `disabled`；练习中心 3 条绕口令 + 正常 / 慢速双音轨（`content/tongue.yaml`）。
- 构建：`npm run check` 40 字母 / 7 规则 / 48 句型 / 260 词 / 200 只读词 / 230 句 / 20 场景 / 30 天 / 387 卡 / 1021 条音频 / 缺失 0；`npm run test:srs` 387 卡 / 30 天 / 1644 次评分。Web 内核 2,092,282 bytes / SHA256 `29e83ACC...`。
- 审计：390 / 320 / 1024 各 0 error、`scrollWidth == clientWidth`、0 横向溢出；版心与字阶未破线；跟读闸门实测 `disabled` true → false、`data-step=2`。
- 四包：APK 144,903,591 / 19,324,219；setup 11,092,529；ZIP 9,603,091；versionCode 48 / 0.23.12；两包 `apksigner` 通过、包内 index 与源文件同 SHA（含 6 条绕口令音轨、1018 个 MP3）。详见 `docs/25-teaching-methods-0.23.12.md`。
## 0.23.13 字母连看执行状态（2026-12-07）

- 导航：`letterSequence(kind)` 统一辅音 / 元音顺序，`letterNeighbor` / `letterSwapDir` 派生上一个下一个与方向；顶部字母条 + 两侧箭头、底部分页、键盘 ← →、手机滑动、Android 轻震共用 `goLetter()` 一个入口。
- 体验：切换落在详情顶部（新字母字形先入眼）；字母条即时居中不缓动；跨头尾给轻提示；读屏播报「字母 X，第 n / m 个」。
- 返回：列表里 `.letter-cell.last` 高亮并闪一次，必要时滚到视野；顶部「上次看到」快捷入口；`state.ui.lastLetter` 随导航保存，旧存档默认空。
- 文案：页头说明改为「点字母听音。上一个 / 下一个可连续看，首尾相接；手机左右滑、桌面 ← → 也能换」；大字下只留「点字母听音」。
- 构建：`npm run check` 40 字母 / 387 卡 / 1021 条音频 / 缺失 0；Web 内核 2,107,658 bytes / SHA256 `c892f06f…`。
- 审计：390 / 320 / 1024 各 0 error、`scrollWidth == clientWidth`、版心与字阶未破线；320 分页行不换行。
- 四包：APK 144,913,411 / 19,334,039；setup 11,095,438；ZIP 9,606,981；versionCode 49 / 0.23.13；两包 apksigner 通过、包内 index 与源同 SHA。详见 `docs/26-letter-navigation-0.23.13.md`。## 0.23.14 描红闭环与字母掌握执行状态（2026-12-07）

- 字母条：进度线、长按试听（480ms，松手不跳转）、辅音↔元音切换、整组连播（420ms 间隔、末尾循环）；页码只在末位提示「下一个回到 X」，不再常驻「首尾循环」。
- 描红：字形掩码 + 5px 膨胀，覆盖率 70 / 越界率 30 打分，五档分级 + 读屏；字形字号 `clamp(190px, 64vw, 260px)`、画布 200px；每字母最佳分、笔顺回放、隐藏外框；收笔改 window capture + 同步评分。
- 掌握度：`letters.seen` / `letters.traceBest`；进度页「40 音掌握」与字母表续看行同步；弱项字母 chips 直跳详情。
- 新增脚本：`tools/record-letters.html`（+ template / `build-recorder.mjs`）、`scripts/import-letter-audio.mjs`、`scripts/release.ps1`、`scripts/adb-install.ps1`；`build.mjs` 真人音优先。
- 构建：`npm run check` 40 字母 / 387 卡 / 1021 条音频 / 缺失 0；Web 内核 2,126,361 bytes / SHA256 `eb043cb5…`。
- 审计：390 / 320 / 430 各 0 error、`scrollWidth == clientWidth`；版心 350 / 左 20 / 卡片 16px 未破线；描红 ㄱ 69%、出界 0%「偏出字形」；ㅇ 章节衔接生效。
- 四包：APK 144,926,067 / 19,346,695；setup 11,099,399；ZIP 9,612,406；versionCode 50 / 0.23.14；两包 apksigner 通过、包内 index 与源同 SHA；一键脚本 `scripts/release.ps1` 首次跑通。详见 `docs/27-letter-nav-0.23.14.md`。

## 0.23.15 描红判分修复执行状态（2026-12-07）

- 评分节点：闲置态 `traceScoreHTML(null)` 自带 `id="traceScore"`，卡片不再用外层 span 包；清空完整复位笔迹、计时器与笔触，清空后可再次判分。
- 收笔：`pointerup / pointercancel / lostpointercapture` 三处兜底；按住 1.2s 无动作自动结算；结算后继续按压自动接笔；新笔开始先结算上一笔。
- 手动结算：描红卡标题行「判分」按钮（`data-action="trace-grade"`），空画布只提示。
- 刻度：覆盖率按墨迹 10px 膨胀后算字形命中；分档 88 / 74 / 55；墨迹 < 24px 判太轻、覆盖 < 30% 判偏出。
- 实测：半笔 65%、完整 88%、沿字形 100%、无关线 13%；清空后第二笔出分；pointercancel 结算有效；390 / 320 / 430 各 21 路由 0 error。
- 构建：Web 内核 2,129,792 bytes / SHA256 `f24e366f…`；`npm run check` 40 字母 / 387 卡 / 1021 条音频 / 缺失 0。
- 四包：APK 144,928,547 / 19,349,171；setup 11,100,387；ZIP 9,613,461；versionCode 51 / 0.23.15；两包 apksigner 通过、包内 index 与源同 SHA。详见 `docs/28-trace-fix-0.23.15.md`。

## 0.23.16 40 音真人音补全执行状态（2026-12-28，个人非商用）

- 导入：`scripts/import-torikorean-letters.mjs` 从 torikorean 40 音静态音档导入 19 辅音字母名 + 21 元音到 `audio/letters-human/`（40/40，44.1 kHz，0.55–1.83 秒/条）。
- 内容：`content/hangul.yaml` 40 条 `audio_source: human`；构建自动优先 `letters-human`，`audioMap[字母]` 全指向真人音；字母页脚注区分「A 真人录音 / B 离线合成男声」。
- 构建：`npm run check` 40 字母 / 387 卡 / 1021 条音频 / 缺失 0；Web 内核 2,133,210 bytes / SHA256 `693b024a…`。
- 四包：APK 145,737,156 / 20,157,784；setup 11,845,688；ZIP 10,369,792；versionCode 52 / 0.23.16；两包 apksigner 通过、包内 index 与源同 SHA；四包均含 40 个 `letters-human` MP3。详见 `docs/30-torikorean-study.md` 5.6。

## 0.23.17 torikorean P0/P1 差异补齐执行状态（2026-12-28，个人非商用）

- 内容：`scripts/apply-content-024.mjs` → `grammar.yaml` 48/48 `register`（正式/礼貌/半语 + note）、`plan.yaml` 30/30 `takeaway`（均有离线音频）；`npm run check` 通过。
- 新页：`#/decode` 逐层拆读（四层滚动揭示、整句/列表点词查义、音节初/中/终+代表音、朗读逐词高亮；内置补充词表使 230 句词覆盖 99.5%）；`#/typing` 韩语打字（2-set 屏幕+电脑键盘、紧音/复合元音/双收音、210 词库、210/210 往返测试、进度持久化）。
- 旧页增强：48 句型语体三档对照与播放；今日页「今日手账 · 带走一句」+ 三段计划盖章；场景句连播/单句随声高亮（`playSequence` onIndex，写 `speak.heard`）；进度页「30 天图鉴」16 枚 + 「场景收藏册」20 张；分支对话 9 场景（新增 cafe/taxi/airport/shopping/return）；`moreCount` 18。
- 状态：`defaultState/normalize` 增 `typing`、`ui.decodeScene/decodeIdx`，补 `speak.heard` 持久化。
- 构建：`npm run build:web` 通过，Web 内核 2,205,014 bytes / SHA256 `dcd3559e…`；`npm run check` 40 字母 / 387 卡 / 1021 条音频 / 缺失 0。
- 实测：Playwright（Chrome）全路由 0 error，390/320/430 无横向溢出；手账/拆读/高亮/三档/打字/对话/图鉴/收藏/刷新持久化全部通过。
- 四包：APK 145,777,892 / 20,198,520；setup 11,858,862；ZIP 10,388,070；versionCode 53 / 0.23.17；两包 apksigner 与包内 index 同 SHA 校验通过。详见 `docs/30-torikorean-study.md` 5.7。

## 0.24.0 torikorean 差异全量补齐执行状态（2026-12-28，个人非商用）

- 内容：`scripts/apply-content-025.mjs` → `dialogue.yaml`（9×5）、`reading.yaml`（8×6）、`extension.yaml`（4 周）；`build.mjs` 校验并写入 bundle；`make-audio.py` 补 612 条离线音频，`npm run check` 严格通过（1633 条音频、展示句缺失 0）。
- 前端：新增 `#/journal`、`#/writing`、`#/wordbook`、`#/reading`、`#/post30`、`dictation-sentence` 句子听写、错题筛选/重练/清空、自定义拆读 `#/decode/<payload>`、对话 5 轮 + 录音自评、自绘 SVG 贴纸；`moreCount` 23。
- 构建：`npm run build:web` 通过，Web 内核 2,291,362 bytes / SHA256 `C9935DA4…`。
- 实测：Playwright 新路由与交互 0 error，390/320/430 无横向溢出。
- 四包：APK 155,831,553 / 30,252,181；setup 17,666,473；ZIP 17,395,960；versionCode 54 / 0.24.0；包内 index 与源同 SHA，lite 含 1670 MP3。详见 `docs/05-platforms.md` 四十九。
## 0.25.0 交互合理性全量修复执行状态（2026-12-29，个人非商用）

- 依据：`docs/32-interaction-rationality-0.24.0.md` 14 项 P0/P1/P2 全部完成，逐项对照与验收表见 `docs/33-interaction-fixes-0.25.0.md`。
- 前端：手账盖章统一 + 自动保存/历史回看；通用韩语屏幕键盘接入写作/手账/听写；写作草稿按句型保留 + 三档筛选 + 中性反馈；对话录音改录答对回应 + 自评锚点/恢复；延展自动证据 + 手动覆盖 + 本周折叠；错题前置 + 原题重做 + 连对 2 次归档；生词本乱序三档 + 转卡 + aria；今日页主快捷 6 项 + 四类分组；阅读隐中文/理解题/heard+decoded；听写三档提示 + 重听重写 + 草稿保留；徽章字符 + 故事主题 SVG；触控 ≥44px；设置页离线音频 1439 条 / 约 20.0 MB；拆读来源上下句。
- 构建：`npm run check` 通过（1633 引用 / 1439 文件 / 20.0 MB，缺失 0）；`npm run build:web` 输出 2,344,082 bytes；Web 内核 SHA256 `d1e4d838…`。
- 实测：Playwright 390×844 逐项断言通过（3 个实现问题在验收中补修）；320/390/430 共 11 路由横向溢出 0、0 pageerror。
- 四包：APK 155,863,897 / 30,284,525；setup 17,676,464；ZIP 17,409,106；versionCode 55 / 0.25.0；两版 APK 签名与包内 index 同 SHA，lite 含 1670 MP3。详见 `docs/05-platforms.md` 五十。

## 0.26.0 App 体验补充执行状态（2026-12-29，个人非商用）

- 复盘：torikorean 公开产品模块已系统对标两轮，在线账号/社区/云端 AI/专有题库与剧集不属于离线单机复制范围；详见 `docs/34-app-ideas-0.26.0.md`。
- 新增：精听电台（`#/radio`，9 场景 90 句，盲听/原文/中文/跳句/整段连听，`state.radio.heard` 持久化）；学习地图（`#/map`，4 阶段 23 入口自动进度）；故事贴纸馆（8 篇微阅读贴纸图鉴）；今日页更多专项 26 项。
- 验收：`npm run check` / `build:web` 通过；`verify-026` 全过 + `verify-025` 全量回归；320/390/430 新页面 0 溢出、0 pageerror。
- 版本与产物：0.26.0 / versionCode 56；Web 内核 2,366,696 bytes / `fa48aac1…`；四包 30,298,089 / 155,877,461 / 17,414,573 / 17,679,982；lite 含 1670 MP3；详见 `docs/05-platforms.md` 五十一与 `docs/34-app-ideas-0.26.0.md`。

## 0.27.0 返回语义与交互一致性修复执行状态（2026-12-29，个人非商用）

- 根因：旧 `appBack()` 只按 `navStack` 历史 pop，忽略按钮/页头目标；顶栏返回键没有目标；`pushState` 后未监听 `popstate`；应用内返回也 pushState 污染历史；拆读来源返回会被内部切句压栈干扰。
- 修复：显式目标 `backNav`（`replaceState` + 清理 `navStack`）；页头标签 `BACK_LABEL_TARGET` 全量映射并同步顶栏返回键；`appBack` 先清生词本闪卡/错题重做/专项练习/打字进行中与结果；浏览器 `popstate` 重绘；拆读来源返回按 ctx 回真实来源页；手账历史页回今日手账。
- 验收：`npm run check` / `build:web` 通过；`verify-027-nav` 全通过 + `verify-025/026` 全量回归通过；320/390/430 溢出 0、0 pageerror。
- 版本与产物：0.27.0 / versionCode 57；Web 内核 2,371,604 bytes / `5346ecf6…`；四包 30,301,517 / 155,880,889 / 17,416,092 / 17,681,480；lite 含 1670 MP3；详见 `docs/05-platforms.md` 五十二与 `docs/35-navigation-fixes-0.27.0.md`。

## 0.28.0 前端视觉全面美化执行状态（2026-12-29，个人非商用）

- 依据：按 `oil-ui` 轻路径与 `unslop` 九轮顺序做存量 UI 精修；方向沿用 0.21.0「暖纸写字练习册」，只改视觉与必要展示结构，不改学习数据与 0.27.0 返回语义。
- 改动：顶栏朱红「30」印章；页头一笔朱红短线；标题/正文收敛 400–500 字重、页标题 `clamp(28px,7vw,34px)`；今日日号/统计/进度页数字改韩文衬线；桌面版心 1440px、160px 纸卡侧栏、今日页 ≥1280px 左右分栏、顶栏进度靠右；场景条改下划线索引标签，角色切换改无边框分段控件，短语播放改圆钮；字母格加淡田字格；电台列表手机单列/桌面双列并带序号与进度线；重画 `listen` 耳机图标；移除装饰性渐变。
- 验收：`npm run check` / `npm run build:web` / `node --check app\web\app.js` 通过；`verify-025/026/027-nav` 全部退出码 0、`ERRORS: []`、溢出 0；390/1280 改前改后截图自查，未派独立子 Agent 评审。
- 版本与产物：0.28.0 / versionCode 58；Web 内核 2,388,144 bytes / `6bf4fbf6…`；四包 30,310,429 / 155,889,801 / 17,419,824 / 17,684,110；lite 含 1670 MP3；详见 `docs/05-platforms.md` 五十三与 `docs/36-ui-polish-0.28.0.md`。

## 0.29.0 方法课执行状态（2026-12-29，个人非商用）

- 依据：`docs/37-ez-korean-teacher-notes.md` 第七节 10 条建议全部落地；只学教学法与产品流程，所有例句与讲解原创编写，不搬运原视频/音频/图片。
- 改动：新增 `content/method.yaml`（10 模块）与 `#/method` 四 tab 方法课（发音三队 7 代表音 + 三关 15 题、主宾谓造句、8×5 包装纸、助词对比 + 6 题、易混音 7 组、螺旋复习 5 拆步例、4 个生活句型包、礼貌三档、节奏提示与阶段自检）；`scripts/build.mjs` 加 10 模块完整性校验；`app/web/app.js` 加 `methodView`、`state.method.gates` 持久化、动作处理、今日主快捷 7 项、地图第 2 阶段（5 阶段 27 卡）、四页 `method-inline` 入口与返回今日；`app/web/styles.css` 追加 `method-*` 样式。
- 验收：`npm run check` / `npm run build:web` / `node --check app\web\app.js` 通过；`smoke-method` 58/58、0 error，390/1280 无横向溢出；`verify-025/026/027-nav` 全部通过；截图自查，未派独立子 Agent 评审。
- 版本与产物：0.29.0 / versionCode 59；Web 内核 2,474,134 bytes / `2348a6dc…`；四包 30,352,061 / 155,931,433 / 17,440,608 / 17,699,226；详见 `docs/05-platforms.md` 五十四与 `docs/38-method-course-0.29.0.md`。

## 0.30.0 交互逻辑与页面层级全面治理执行状态（2026-12-29，个人非商用）

- 依据：全量源码审计 + Playwright 基线实测确认的 13 类交互/层级根因；不改学习数据契约，个人非商用边界不变。
- 改动：导航收敛为浏览器 history 单一时间线（`h30Pos`/`h30Return` 状态标记 + `popstate` 同步分发），统一 `parseRouteTarget` 斜杠路由解析与 `isSelectParamChange` 筛选 replace 规则；返回按「弹层 → 页内临时态 → 确认 → 明确文案 → 上下文来源 → 规范父级」执行；修复写作句型 chip 假死、拆读来源返回、`skip-link` 路由劫持、搜索词丢失与强制聚焦、表单保存历史回环、确认弹窗快捷键穿透与 Esc 连带后退、答题 Enter 下一题、屏幕键盘自动双弹/重绘丢失、下拉隐藏 listbox 屏蔽 tooltip；Android 原生返回先收输入法再调 `h30HandleBack`。
- 验收：`npm run check` / `npm run test:srs` / `npm run build:web` 通过；新增 `npm run verify:interaction` 桌面与手机共 **93/93** 通过、44 路由横向溢出 0、0 pageerror。
- 版本与产物：0.30.0 / versionCode 60；Web 内核 2,497,046 bytes / `6d0ba9ff…`；四包 30,366,637 / 155,946,637 / 17,446,941 / 17,704,188；详见 `docs/05-platforms.md` 五十五与 `docs/39-interaction-hierarchy-fixes-0.30.0.md`。

## 0.31.0 使用交互逻辑与复杂度安全收口执行状态（2026-12-29，个人非商用）

- 依据：全量 AST 圈复杂度测量 + Playwright 学习会话中途离开真旅程实测；安全收口档（不动 localStorage schema、导入导出、data-action/data-nav 与原生桥契约）。
- 改动：唯一两阶段离开守卫 `guardSessionLeave` 统一三条离开通道，补齐 SRS 会话快照暂存、drill 确认与清理、对话浏览器 Back 确认清理；新手引导返回层级与 replace 完成跳转；进度页学习设置与 19 行明细分离、3 个默认折叠区与快捷定位；click/normalize/render/methodView/statsView/keydown/mergeProgress 七处大函数安全拆分与 4 个死函数清理。
- 验收：`npm run check` / `npm run test:srs` / `npm run build:web` 通过；`normalize`/`mergeProgress` 200 组随机等价 0 差异，方法课四 tab 与原版渲染逐字节一致；`npm run verify:interaction` 双视口 **127/127** 通过、0 pageerror；具名函数 CC>100 归零、>200 行归零（最高 CC 82、最长 190 行）。
- 版本与产物：0.31.0 / versionCode 61；Web 内核 2,510,056 bytes / `61b390f8…`；四包 30373949 / 155953949 / 17450226 / 17706791；详见 `docs/05-platforms.md` 五十六与 `docs/40-interaction-complexity-0.31.0.md`。

## 0.38.0 开源发布准备与完整品牌资产执行状态（2026-12-29）

- 状态：完成（开源许可与社区文件、CI、中英文 README 与截图、品牌资产 v2.1、安装器/网页图标、本地四包重打）
- 合规边界：MIT 代码许可；`audio/letters-human/` 40 条 torikorean 字母音与 Edge TTS 占位音仅本地使用，不公开分发；`content/raw/ko_50k.txt` 与音频 manifest 不再跟踪；`scripts/audit-audio-license.py` 用于发行前阻塞检查。
- 验证：`npm run check` / `npm run test:srs` / `node --check app/web/app.js` / `npm run build:web` / `npm run verify:interaction` **153/153** 通过；干净导出树（0 个 MP3）`npm ci` + `build.mjs` + `build-web.mjs` + `test:srs` 通过；品牌手册 9 页重截。
- 版本与本地四包（不公开上传）：0.38.0 / versionCode 69；Web 内核 2,853,141 bytes / `3fc662d3…`；四包 37,111,105 / 162,690,801 / 22,111,926 / 21,683,512；详见 `docs/05-platforms.md` 六十一与 `docs/49-open-source-release-and-brand-kit.md`。

## 0.37.1 品牌图标居中修订执行状态（2026-12-29，个人非商用）

- 状态：完成（统一以 128×128 画板中心对齐，修正横向左偏 8px 与 SVG 图标偏移）
- 修改：`scripts/make-icons.py` `draw_mark()` 改为 `x0 = cx − 64k、y0 = cy − 64k`；`brand/app-icon.svg` `translate(76.8 76.8) scale(2.8)`；`app/web/favicon.svg` `translate(9.6 9.6) scale(.35)`；重生成 15 个图标 PNG 与 11 张启动图，重建 Web 内核与四包；品牌指南/DESIGN 补充画板居中规则。
- 验证：512 图标留白 183/183、上 147 / 下 133；432 自适应前景 141/140；品牌手册重截无错误/溢出/坏图；`node --check` / `npm run check` / `npm run test:srs` / `npm run build:web` / `npm run verify:interaction` 153/153 通过；APK 签名、内置 index 与图标/ favicon 资源一致。
- 版本与产物：0.37.1 / versionCode 68；Web 内核 2,839,477 bytes / `8c9a1c0408278546f640508de10ea3e7b284b78115f411f351dbfbaabefb80ce`；四包 37,055,616 / 162,635,312 / 22,027,324 / 21,631,309；详见 `docs/05-platforms.md` 六十与 `docs/48-icon-centering-0.37.1.md`。

## 0.37.0 品牌识别系统 v2.0 执行状态（2026-12-29，个人非商用）

- 状态：完成（品牌研究、标识/印章/标记/30 格资产、品牌手册、规范 v2.0、应用页眉/favicon/启动骨架、Android 图标与启动图、四包与文档）
- 研究：对标 torikorean.com（兔莉韩语），确定「30 天离线韩文练习册」定位与「一天一页，30 天开口。」主张；不进入角色/游戏化赛道，不承诺流利。
- 资产：`brand/` 6 个自包含 SVG（`scripts/make-brand-svg.py` 转路径）；`docs/brand-board.html`；`docs/brand-guidelines.md` v2.0；`DESIGN.md` 品牌资产章节。
- 应用：页眉锁定、favicon 内联、`.boot-shell` 同步、Android 图标/11 张启动图（`scripts/make-icons.py`）、启动背景 `#F4EFE5`、release 载荷补 favicon。
- 验证：品牌手册 1440/390 shoot 无错误/溢出/坏图；应用 320/390/1280 无溢出、0 pageerror、favicon 0 失败请求；`node --check` / `npm run check` / `npm run build:web` / `npm run test:srs` / `npm run verify:interaction` 153/153 通过；四包 APK 签名与内置 index 一致。
- 版本与产物：0.37.0 / versionCode 67；Web 内核 2,853,746 bytes / `9cab7c59f57ea7f7ccd09ffecbbdd2d371caf7ce9054f244bf432580a5acd904`；四包 37,059,952 / 162,639,648 / 22,028,098 / 21,631,623；详见 `docs/05-platforms.md` 五十九与 `docs/47-brand-identity-0.37.0.md`。

## 0.36.0 全页面布局与内容分区优化执行状态（2026-12-29，个人非商用）

- 状态：完成（全页面布局、内容分区、字号与触控下限、阅读重名篇目修正）
- 验证：`node --check` / `npm run check` / `npm run build:web` / `npm run test:srs` / `npm run verify:interaction` 153/153 通过；双视口 51 路由布局审计 0 溢出 / 0 过小字号 / 0 过小按钮 / 0 pageerror。
- 版本与产物：0.36.0 / versionCode 66；Web 内核 2,851,436 bytes / `0be1ccd2a84bdf0f592cb29bf2da031b70889390b1a955dcd8b39274a3f66822`；四包 36,782,717 / 162,362,409 / 22,026,367 / 21,630,670；详见 `docs/05-platforms.md` 五十八与 `docs/46-layout-partition-0.36.0.md`。

## 0.35.0 对照兔莉韩语缺口补齐执行状态（2026-12-29，个人非商用）

- 依据：`docs/44-torikorean-gap-review-0.34.0.md` 第五节路线；P0/P1/P2 全部按顺序落地，内容原创，不搬运兔莉文案/图像/音频/题库。
- 内容与音频：新增 `content/tori.yaml`；对话扩至 15 场景；`scripts/build.mjs` 增加 tori 校验/映射/报告；`scripts/make-audio.py` 补全 tori 音频，离线音频 1707 个 / 25.1 MB，展示句缺失 0。
- 前端：新增新手村、语法练习室、输出练习室、主题词包/词典、分级阅读 12 篇 + 我的文章、每日电台、短剧、打字闯关、二周目挑战、每日复习来电；增强今日 6 步、31–90 天、拆读、对话预习、进度页折叠仪表盘；新增 `.tor-*` 样式。
- 验收：`node --check app\web\app.js`、`npm run check`、`npm run test:srs`、`npm run build:web` 通过；`npm run verify:interaction` **153/153** 通过；新增模块 Playwright 冒烟 0 pageerror。
- 版本与产物：0.35.0 / versionCode 65；Web 内核 2,838,823 bytes / `9a53c2ca…`；四包 36,776,417 / 162,356,109 / 22,023,874 / 21,628,810；详见 `docs/05-platforms.md` 五十七与 `docs/45-torikorean-gap-implementation-0.35.0.md`。
