# app 目录说明（占位）

M2 起在此实现双端共用的界面与逻辑，当前为空。

```
app/
├── src/
│   ├── pages/       # index / hangul / phonology / review / cards / phrases / grammar / speak / progress / settings
│   ├── core/        # 计划拼装、FSRS、拼读判定、录音状态机
│   ├── platform/    # adapter：storage / files / mic / share
│   └── styles/
├── assets/          # 字体（Pretendard）、图标、音频
└── platforms/
    ├── windows/     # Tauri 2 壳
    └── android/     # Capacitor 8 壳
```

硬规则：`src/` 内不出现平台判断，差异只在 `platform/` 的实现里。
