# Vosk 韩语离线模型

`vosk-model-small-ko-0.22.zip` 是 Android 端离线识别的兜底模型，随 APK 打包，不依赖系统是否安装韩语识别服务。

- 来源：`https://huggingface.co/rhasspy/vosk-models/resolve/main/ko/vosk-model-small-ko-0.22.zip`
- 上游：`https://alphacephei.com/vosk/models`
- 大小：86,914,329 字节
- SHA-256：`EEA36124087FED26C59996A4761519458E3BD185E8EA9D9865AD8760C4A1D989`
- 许可：Apache-2.0

构建时 `android/app/build.gradle` 把本目录作为 assets 源，`VoskBridge.java` 首次识别时把 zip 解压到应用私有目录，再加载 `vosk-model-small-ko-0.22`。
