# 0.23.3 UI 打磨与真机验证（2026-12-07）

本次只做存量前端打磨：不加功能、不改课程与内容结构，沿用 `unslop` 的练习册方向与 `oil-ui` 轻路径。暖纸、墨色、单一朱红批注色、Noto Sans SC + Noto Serif KR、14/10 圆角、44px 触控目标与 68px 底栏均保留。

## 一、落盘改动

- **进度起笔**：`fillWidth(n)` 让所有进度条在 `n > 0` 时至少显示 3px；顶部总进度改用未取整比例，`1/387` 不再是空轨道，并补 `aria-valuetext`。
- **页面来路**：`render()` 按导航关系给出 `page-in` / `page-back` / `page-tab` / `page-first`。前进从右 14px、返回从左 12px，一级 tab 只淡入；导航改用 `history.pushState`，避免 WebView 把 `location.hash` 误判为 `popstate`。
- **一级页不显示顶栏返回**：`topbar` 只在非一级页或带参数详情页显示 `top-back`。底部“字母 / 卡片 / 场景 / 跟读 / 进度”进入根页不再出现重复返回箭头，进入字母详情、测验等子页才出现。
- **统一按压**：按钮、图标钮、chip、自评、播放、quick、计划块、字母格、tab 统一 160ms 色变与 90ms 下沉 1px；当前 tab 不沉，禁用项明确降透明。
- **播放态**：`speak` / `speakLetter` 支持结束回调；播放按钮临时加红边、暖纸底与一次性外扩环，不再无限呼吸。
- **SRS 卡片**：卡片新入 220ms 轻落，翻面 180ms 轻抬；判分后正确项绿底、错选项红底、其余降为 34%，反馈盒统一 180ms 上浮淡入。
- **ASR 等待**：从两行 12px 小字改为状态点 + 主标题 + 说明；识别中、已听清、没听清三种状态，保留“最多约 18 秒”和“可自判”文案。
- **自评历史口径**：本次未录但存在历史自评时显示“○ 本次未录”，提示“这是上次自评，已保留；重录后可更新”，未录时点击自评给 toast，不再无提示改写历史。
- **可达性与窄屏**：自评、场景 chips、字母格、语法替换 chips 补选中语义；`max-width: 370px` 下自评按钮 40px、gap 归零，320 宽不横向溢出。
- **检查点空态**：无记录时显示“待测”，不再用长破折号 + 空 meter 看起来像两条下划线。
- **动效边界**：删除循环闪烁与循环脉冲；保留全局 `prefers-reduced-motion`，页面动效只动 `transform` / `opacity`。

## 二、验证

- 浏览器：Edge CDP，390×844 与 320×844，覆盖今日、字母表、字母详情、场景、跟读、拼读自测、语法、进度、卡片、最小对立、quiz 反馈、播放态。
- 真机：OnePlus `PLQ110` / Android 17 / 427×941 CSS。完整版与轻量版均 `versionCode 39` 覆盖安装 `Success`，学习数据保留。
- 真机确认：今日页 `1/388` 顶部有红笔起点；底部字母 tab 进入 `#/letters` 时 `topbar` 无 `has-back`、无 `top-back`；字母详情 `page-in` 且有返回；顶栏返回后 `page-back`；最小对立答对后正确项绿底、其余降透明；SRS 卡片翻面与自评按钮层级正常；跟读页显示“本次未录”与历史自评说明；未录点击自评出现“重录后可更新这次自评”toast。
- 构建：`npm run build:web`（387 卡 / 230 句 / 1015 音频条目，缺失 0）→ `npx cap sync android` → `assembleWithVoskDebug assembleNoVoskDebug` → `BUILD SUCCESSFUL`。
- APK：两版均 `versionCode 39`；`zipalign -c -P 16 -v 4` 通过；完整版仍含 `assets/vosk-model-small-ko-0.22.zip`，与 0.23.2 条目数一致。
- Windows：安装包静默安装 exit=0，1,012 个 MP3，`index.html` 1,628,226 bytes / `8e87ddfc...a3411a`，卸载 exit=0、目录清空；便携 ZIP 1,018 项且 `testzip()` 通过。
- Web 内核：1,628,226 bytes / `8E87DDFCC102DC4864DDC2A03E3F626D9AB39A561507A842FAFFEB8808A3411A`。

## 三、四包

| 文件 | 大小（byte） | SHA256 |
| --- | --- | --- |
| `Hangul30-0.23.3-android-with-vosk.apk` | 144,164,878 | `68d7fc86e1992fe253a49d67794ecf484a207e0f5b25b2910788863d56e5c693` |
| `Hangul30-0.23.3-android-lite.apk` | 18,582,178 | `b02ac2f53aae7fff294bacf335ed3d71b7ad847e4c6e327dd2d353793a0b6cf7` |
| `Hangul30-0.23.3-windows-setup.exe` | 10,690,798 | `b5052ce97013443ae36d9a7b4b297a28e90ab5ad7d2da5367e69f141ee58135a` |
| `Hangul30-0.23.3-windows-portable.zip` | 9,212,946 | `8a252da53d48258c5958f4d309bb7e86e9d74b34fb56f6cb1822c3f591e0ee04` |

## 四、边界

- 页面转场只核对类名、方向与截图，没有逐帧录屏评估手感。
- ASR 等待态未用真人韩语实际走完麦克风链路；仍沿用 0.23.2 的 Vosk 识别结果。
- Android 今日页 `1/388` 与 Windows `1/387` 差一张，来源是 Android 本机测试时导入的自制卡，不是课程内容差异。
- 轻量版做启动与今日页回归，未逐路由；Windows 只做安装/卸载与文件哈希，不做全路由。
- 未派独立第二评审者。
