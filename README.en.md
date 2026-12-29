# 한글 30 · Hangul 30

![Hangul 30 — One page a day. Speak in 30.](brand/exports/readme-hero.png)

[![License: MIT](https://img.shields.io/badge/License-MIT-211f1a?style=flat-square&labelColor=f4efe5)](LICENSE)
![Version](https://img.shields.io/badge/version-0.40.0-b23a2a?style=flat-square)
![Platforms](https://img.shields.io/badge/platform-Windows%20%C2%B7%20Android%20%C2%B7%20Web-334c80?style=flat-square)
![Offline](https://img.shields.io/badge/offline-first-2f6853?style=flat-square)

**A full-stage offline Korean learning system. Start with the 30-day foundation, then go from L1 to TOPIK 6.**

> Brand note: `한글 30` keeps “30” as the starting symbol of the foundation track. The product is no longer limited to 30 days: the 6-level course, grammar library, graded vocabulary, writing lab and mock exams support long-term study at your own pace.

[简体中文](README.md) · [Brand kit](brand/README.md) · [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

Hangul 30 is a local-first, fully offline Korean learning tool for Windows, Android, and any modern browser. No account, no cloud sync, no streak guilt: the 30-day track is an optional fast start for Hangul letters to speaking, followed by a 6-level course (L1–L6, aligned with TOPIK 1–6 and mainstream textbook structures).

## What it covers

- **Hangul foundations**: 40 letters, 7 pronunciation rules, 7 final-sound representatives, minimal pairs and listening drills.
- **Full-stage course (0.40)**: 6 levels, 24 units, each with vocabulary, grammar, dialogue, intensive reading, culture, writing and quiz; placement test and completion tracking; 9 textbook mappings.
- **Grammar & vocabulary (0.40)**: 120 grammar points (48 core patterns + 72 course points), 7 irregular conjugation tables; 451 graded words (260 core + 240 course words, deduplicated).
- **Writing & mock exams (0.40)**: 11 writing-lab tasks (sentence expansion → emails/notices → TOPIK 53 charts / 54 essays with character counts); 3 original TOPIK-style mock sets (36 questions) with auto-scoring, weak-area analysis and level prediction.
- **Culture & Hanja (0.40)**: 12 Korean society/culture notes + 24 high-frequency Sino-Korean roots and examples.
- **Daily routine**: optional 30-day foundation track, 387 SRS cards, 10 min review + 20 min new content + 10–15 min speaking.
- **Patterns & vocabulary**: 48 core sentence patterns (formal / polite / casual), 260 active + 200 passive words, 12 topic packs.
- **Output practice**: 20 scenes / 230 phrases, 15 branching dialogues, shadowing with self-recording, writing & dictation labs, Korean on-screen keyboard and typing arcade.
- **Reading & methods**: 20 readings (8 foundation + 12 graded), daily listening radio, four-layer sentence decoder, 10-module method course, built-in mini dictionary, wordbook, mistake review and `.h30` local backups.
- **Brand & UI**: warm-paper workbook aesthetic (70% paper / 25% ink / 5% vermilion), 30-day journal, progress map.

| Today (desktop) | Alphabet | Progress |
| --- | --- | --- |
| ![Today](docs/screenshots/today-desktop.png) | ![Letters](docs/screenshots/letters-desktop.png) | ![Stats](docs/screenshots/stats-desktop.png) |

| Today (mobile) | Reading (mobile) | Phrases (mobile) |
| --- | --- | --- |
| ![Today mobile](docs/screenshots/today-mobile.png) | ![Reading mobile](docs/screenshots/reading-mobile.png) | ![Phrases mobile](docs/screenshots/phrases-mobile.png) |

## Quick start

Requirements: **Node.js ≥ 22**. Audio files (`*.mp3` / `*.wav`) are not tracked. A fresh clone builds and runs without them; pronunciation playback requires local audio or your own recordings.

```powershell
git clone https://github.com/listen808/hangul-30.git
cd hangul-30
npm ci
npm run check
npm run build:web
```

Open `app/web/index.html` in a browser — a self-contained offline file.

```powershell
npm run test:srs              # SRS scheduling simulation
npm run verify:interaction    # Playwright interaction regression (needs Playwright)
```

Packaging notes for Windows / Android are in [`docs/05-platforms.md`](docs/05-platforms.md) and [`CONTRIBUTING.md`](CONTRIBUTING.md).

## Repository layout

```text
app/web/        Frontend source, fonts, icons, and built single-file index.html
android/        Capacitor Android project (lite / with-vosk flavors)
installer/      Inno Setup Windows installer script
brand/          Brand SVGs, exported PNG/ICO assets, machine-readable tokens
content/        Original YAML learning content
docs/           Product, curriculum, architecture, and brand documentation
scripts/        Build, validation, audio, brand export, and release scripts
tools/          Letter recording studio and CC0 consonant source material
```

## Brand

- **Name**: 한글 30 / Hangul 30
- **Positioning**: A 30-day offline Korean workbook
- **Tagline**: One page a day. Speak in 30. / 一天一页，30 天开口。/ 하루 한 장, 30일의 한글.
- **Promise boundary**: Read and speak in 30 days — not fluency.

See [`brand/README.md`](brand/README.md), [`docs/brand-guidelines.md`](docs/brand-guidelines.md), and [`docs/brand-board.html`](docs/brand-board.html) for the complete identity system and asset exports.

## Licensing & content boundaries

- **Original code, learning content, docs, and brand assets** are licensed under the [MIT License](LICENSE).
- Third-party components and assets keep their own licenses: sql.js / ts-fsrs (MIT), Vosk (Apache-2.0), Noto Serif KR (OFL 1.1), Lingua Libre consonant clips (CC0). See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) and [`app/web/fonts/OFL.txt`](app/web/fonts/OFL.txt).
- **Not included in the open-source license and not distributed in this repository**:
  - 40 letter recordings from torikorean.com used by early personal builds (personal study only; importer removed);
  - Microsoft Edge TTS placeholder MP3s (local development placeholders only, not release assets).
- Until those audio assets are replaced with self-recorded, CC0, or properly licensed audio, public releases ship **source and docs only** — not the local `dist/` installers. See §4 of `THIRD_PARTY_NOTICES.md` for the release checklist.
- Name and logo usage policy: [`TRADEMARK.md`](TRADEMARK.md).

## Contributing

Issues and PRs are welcome. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) first; report security issues privately per [`SECURITY.md`](SECURITY.md). This is an independent open-source project, not affiliated with torikorean.com or any third-party product.
