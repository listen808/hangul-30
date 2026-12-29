# 0.38.1 打包产物语音缺失修复

> 对应版本：`0.38.1`（versionCode 70）。承接 `docs/49-open-source-release-and-brand-kit.md`。

## 问题根因

四包内的音频文件数量本身是完整的（`audio/` 与 `app/web/audio` 文件一致），问题在前端播放文本与 `audioMap` / 音频文件之间存在覆盖缺口：

| 位置 | 修复前缺失 | 原因 |
| --- | --- | --- |
| 数字与时间页（`#/numbers`） | 45 条 | `numbers.yaml` 没有生成音频，也没有映射进 `audioMap` |
| 方法课（发音 / 造句 / 表达） | 105 条 | 方法课静态词句与动态组合（造句、包装纸、助词、易混音、螺旋、句型包、礼貌层级）没有音频映射 |
| 词卡背面「♪ 例句」 | 200 条 | 260 条 `example_kr` 只命中了 60 条场景句音频，其余 200 条无离线音频，按钮却无条件渲染 |
| 新手村第 11 课听辨 | 1 条 | `치킨` 未命中任何既有音频 |

`app.js` 的 `playOne` 找不到 `C.audioMap[text]` 时回退系统 TTS；桌面/安卓没有韩语语音包时点击即提示「这条暂无离线音频」。

## 修复内容

- 生成 493 条新音频：
  - `audio/vocab-ex/{wordId}.mp3`：260 条词卡例句；
  - `audio/numbers/{native,sino,tens,big,counter,time,sample}-NN.mp3`：77 条数字/量词/时间词/例句；
  - `audio/method/{builder,wrap,particle,pquiz,triplet-*,spiral,pack,reg}-*.mp3`：155 条方法课文本（覆盖 3×4 造句全部组合、8×5 动词词尾、助词例句与 6 题、18 音节 + 18 词、螺旋演示、4 个主题包 33 条、3×3 礼貌层级）；
  - `audio/tori/village-quiz-v11-2.mp3`：`치킨`。
- `scripts/build.mjs`：扩展 `mapDisplayAudio` 映射与 `--strict-audio` 门禁，新增 `vocabExamples / numbers / method / village` 分桶统计；`stats` 输出对应计数与缺失总数。
- `scripts/make-audio.py`：同步新增上述四类生成任务，可重复运行补缺；仍使用 `ko-KR-SunHiNeural`，`audio/manifest.json` 记录全部 2466 条。
- `app/web/app.js`：新增 `hasOfflineAudio(text)`；数字格与例句、方法课（造句、包装纸、助词例句、助词测验、易混音、螺旋、句型包、礼貌层级）、词卡例句按映射存在性渲染按钮，无音频时展示静态文本/占位，避免死按钮。
- 版本升至 `0.38.1`（`package.json` / `app.js` / `android/app/build.gradle` / `installer/hangul30.iss` / README / bug 模板）。

## 验证

- `node scripts/build.mjs --strict-audio`：展示句缺失 0；`audioMap` 1807 条，全部映射文件存在；`stats`：词卡例句 260、数字 77、方法课 155、新手村 1；引用音频文件 2044 个 / 29.2 MB。
- 无头浏览器巡检 160 个路由：`routes with missing 0 / missing entries 0`。
- `npm run test:srs`：FSRS 模拟通过（387 卡 / 30 天 / 1644 次评分）。
- `npm run verify:interaction`：PASS 153 / 153。
- 音频许可边界不变：新增 493 条同样为 Edge TTS 合成音，仅本地个人使用，不提交、不上传 GitHub；公开仓库仍可通过 `npm run build` 构建前端但默认无这批 MP3，正式本地打包必须通过 `--strict-audio`。