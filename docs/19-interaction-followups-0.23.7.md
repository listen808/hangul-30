# 0.23.7 切页跟随、底栏稳定与自绘下拉

日期：2026-12-07
范围：修复 0.23.6 验收反馈的三项交互问题。课程内容、音频、纸色品牌与 44px 触控标准不变。

## 一、切页时底栏先下沉再弹起

### 复现

390×844 下点击场景 chip 切页，在 `page-in` 转场的前 300ms 采样：

- `window.innerHeight` 从 844 临时变成 875；
- `visualViewport.height` 始终是 844；
- 固定底栏的 `getBoundingClientRect().bottom` 跟着变成 875，看起来先掉出屏幕、转场结束后再弹回 844。

根因不是底栏定位，而是 `.shell` 的横向位移动画产生了临时横向溢出，触发滚动条 / 布局视口在转场瞬间变高。

### 修复

`styles.css` 的 `html, body` 增加：

```css
overflow-x: hidden;
overflow-x: clip;
```

双写是为了兼容旧 WebView：支持 `clip` 的浏览器用 `clip`，不支持的退回 `hidden`。`hidden` 会建立横向滚动容器，`clip` 不建立，因此不会改变布局视口高度。

修复后同一路径 9 帧采样 `innerHeight` 与底栏 bottom 全部为 844；1100×760 桌面全部为 746，真机 427×941 全部为 941。

## 二、场景右侧点击后视觉不跟随

### 复现

点击第 18 个场景 chip 后，激活项已经变成「机场值机与到达 D26」，但 `.scenechips` 的 `scrollLeft` 仍是 0。激活 chip 位于横条之外（left 2051.7，可视区 20–370），所以页面内容换了，横向条看起来没动。

### 修复

新增 `revealActiveSceneChip()`：每次 `render()` 后在 `requestAnimationFrame` 里查找 `.scenechips .chip.on`，只有激活项不完整可见时才把它水平居中，已完整可见时不打扰用户手动滚动。

- 390 宽实测：切到第 18 个后 `scrollLeft=1925`，激活 chip 可见；
- 真机 427 宽：`scrollLeft=1891.4`，激活 chip 中心与横条中心对齐；
- 该函数对所有带 `.scenechips` 的页面生效，不依赖鼠标或触摸事件。

## 三、系统原生下拉改为自绘 picker

原页面有 5 个 `<select>`：学习台账的 `libPlatform`、`libTag`，进度页设置里的 `newLimit`、`dailyGoal`、`reviewCap`。系统弹窗在 Android 与桌面浏览器里样式完全不同，破坏纸色体系。

新增通用 `picker(id, aria, items, value)`：

- 触发器 `.picker-btn`：纸色、细墨线、44px 触控高度，右侧 `⌄`；
- 面板 `.picker-panel`：纸色、墨线、12px 圆角、轻阴影，选项 42px；
- 选中项朱红文字、浅红底、右侧 `✓`；
- 保留隐藏 `<input type="hidden" id="...">`，原有 `get('libPlatform')`、`.value`、`hasUnsavedForm` 读取逻辑不变；
- `setPickerValue(id, value)` 同步 hidden value、触发 label 与选项选中态；
- 台账 URL 自动识别平台改走 `setPickerValue`，label 会同步为「B 站」或「抖音」。

### 面板定位

`placePicker()` 不再固定向下展开，而是同时考虑顶栏、底栏与 `visualViewport`：

1. 面板先按内容自然高度测量；
2. 计算触发器上方与下方可用空间；
3. 优先向下；下方放不下且上方更宽裕时向上翻转；
4. 用内联 `max-height` 限制在可用空间内，选项超出时面板内部滚动；
5. 打开时自动把当前选中项滚进可视区，避免用户只看到列表上半段。

390 桌面设置面板 `[233, 450, 120×304]`，底栏 top 775，面板完整位于底栏上方；真机 427 设置面板 `[270.9, 498.5, 120×304]`，底栏 top 855.5；320×720 向上展开 `[171, 56, 120×276]`，`scrollTop=30`，选中「18 张」可见，`body.scrollWidth=clientWidth=320`。

### 关闭行为

点击外部、Esc、页面滚动、窗口 resize 都会关闭；面板内部滚动不关闭。打开时自动判断下方空间不足则向上翻转。`aria-haspopup`、`aria-expanded`、`role=listbox`、`role=option` 已补。

## 四、回归与产物

- Web：`npm run build:web` 通过，387 卡 / 230 句 / 1,015 条音频 / 缺失 0；Web 内核 1,720,125 bytes / SHA256 `9959FE8114A51C00030AF0C2D838E1BBBE8E8DD2AE9BE6A7B7CB2EA1CCD5252C`。
- 桌面 390×844 扫 25 条主路由：0 runtime error、0 横向溢出、每页底栏 bottom 844、`select` 数量 0。
- 真机 OnePlus `PLQ110` / Android 17：0.23.7 完整版覆盖安装 `Success`（versionCode 43 / versionName 0.23.7）；25 条路由 0 error，每页底栏 bottom 941、`select` 0。
- 场景 chip：390 与真机均确认点击右侧场景后横条跟随、激活项可见。
- 设置 picker：选 18 后 hidden value `18`、label「18 张」，重渲染后保持；台账 picker 选 B 站后 hidden value `bilibili`、label「B 站」，填入抖音链接后自动变 `douyin` / 「抖音」。
- APK 两包 `zipalign -c -P 16 4` 通过，`apksigner verify` 签名仍为 Android Debug 证书。
- Windows 便携 ZIP 1,014 项、其中 1,012 个 MP3，逐项读取无损坏。

四包（大小 byte / SHA256）：

- 完整版 APK：144,924,708 / `fd0a1b7655204da8d3d29d196e90b82b709dbd9e1fc31dc0693c64510ba57cd8`
- 轻量版 APK：19,345,340 / `9c7400963e1f77398c8316397711fa34c933c0ff249a35ea30abf1ec905f3bb2`
- Windows 安装包：10,704,358 / `4e71a02894a22cea9ed70145018f8c33526fa0441ca73683f53068f41a7f8324`
- Windows 便携 ZIP：9,217,724 / `e0bee30a63b328e4d58e68ad929128d61db8042fe40659b60d164a7c060f35c1`

## 五、边界

- 用户所说「很多页面点击切换不跟随」：本轮逐项复现并修复的是场景 chip 横条不跟随；其余 25 条主路由通过切页扫描，未发现内容不切换，但未对每个页面的每个可点项做逐一录屏。
- Windows 壳仍是 Edge `--app` + `file://`，本轮未重做。
- 未做权限拒绝分支与真人韩语 20 词实测；release 仍沿用 debug 签名。
