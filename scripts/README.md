# scripts 目录说明（占位）

M1 起在此放三个脚本，当前为空。

| 脚本 | 职责 |
| --- | --- |
| `build.mjs` | 校验 `content/*.yaml`，产出 `data/content.bundle.json` 与 `schema.snapshot.json` |
| `audio.mjs` | 生成音频清单、检查缺失文件、统计体积、写 `audio/manifest.yaml` |
| `release.mjs` | 双端打包：`tauri build` + `gradlew assembleRelease`，统一版本号 |

约定：脚本零依赖优先；必须依赖时锁版本并在 `package.json` 注释用途。
