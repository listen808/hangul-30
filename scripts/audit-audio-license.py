#!/usr/bin/env python3
"""发布前音频许可自检：阻止把受限/占位音频误打进公开二进制。

检查：
- audio/letters-human/*.mp3|m4a 等非自录格式（torikorean 历史音频）存在则失败
- audio/manifest.json 中 synthetic=true 或 license 提到 torikorean / Edge TTS / 个人 则失败
- 检查 app/web/audio/letters-human/ 与 dist/windows/audio/（如存在）同样规则
- 统计 audio/ 下 mp3/wav 数量，便于发布说明

用法：
  python scripts/audit-audio-license.py            # 发现受限/占位音频返回 1
  python scripts/audit-audio-license.py --summary  # 总是返回 0，只输出统计

注意：本脚本只做启发式检查，不能替代人工核对录音来源与授权文件。
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIO_DIRS = [
    ROOT / "audio",
    ROOT / "app" / "web" / "audio",
    ROOT / "dist" / "windows" / "audio",
]
RESTRICTED_EXTS = {".mp3", ".m4a", ".ogg"}  # 自录格式应为 wav（tools/import-letter-audio.mjs）
RESTRICTED_WORDS = ("torikorean", "edge tts", "microsoft edge", "个人", "个人非商用")


def audit_dir(base: Path):
    issues: list[str] = []
    counts = {"mp3": 0, "wav": 0}
    if not base.exists():
        return issues, counts
    for p in base.rglob("*"):
        if not p.is_file():
            continue
        if p.suffix.lower() == ".mp3":
            counts["mp3"] += 1
        elif p.suffix.lower() == ".wav":
            counts["wav"] += 1
    lh = base / "letters-human"
    if lh.exists():
        for p in lh.iterdir():
            if p.is_file() and p.suffix.lower() in RESTRICTED_EXTS:
                issues.append(f"受限 40 音真人音频（非自录格式）：{p.relative_to(ROOT)}")
    manifest = base / "manifest.json"
    if manifest.exists():
        try:
            data = json.loads(manifest.read_text(encoding="utf-8"))
        except Exception as exc:  # noqa: BLE001
            issues.append(f"manifest 无法解析：{manifest.relative_to(ROOT)} ({exc})")
            return issues, counts
        lic = str(data.get("license", "")).lower()
        if data.get("synthetic") is True:
            issues.append(f"manifest 标记为 synthetic（Edge TTS 占位）：{manifest.relative_to(ROOT)}")
        if any(w in lic for w in RESTRICTED_WORDS):
            issues.append(f"manifest 许可说明含受限来源/占位口径：{manifest.relative_to(ROOT)}")
    return issues, counts


def main() -> int:
    summary_only = "--summary" in sys.argv
    all_issues: list[str] = []
    total = {"mp3": 0, "wav": 0}
    for base in AUDIO_DIRS:
        issues, counts = audit_dir(base)
        all_issues.extend(issues)
        total["mp3"] += counts["mp3"]
        total["wav"] += counts["wav"]
        if base.exists():
            print(f"{base.relative_to(ROOT)}: mp3={counts['mp3']} wav={counts['wav']} issues={len(issues)}")
    if all_issues:
        print("\n发现发布阻塞项：")
        for line in sorted(set(all_issues)):
            print(f"  - {line}")
        print("\n公开二进制发行前请替换为自录/CC0/已授权音频；源码仓库发布不受影响。")
        return 0 if summary_only else 1
    print(f"音频许可自检通过：mp3={total['mp3']} wav={total['wav']}，未发现受限/占位音频标记。")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())