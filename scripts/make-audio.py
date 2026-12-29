#!/usr/bin/env python3
"""生成离线韩语音频：230 张卡 + 150 句场景 + 40 字母 B 音 + 150 句 B 音。
语音：Microsoft Edge TTS ko-KR-SunHiNeural / ko-KR-InJoonNeural（合成音，个人离线使用）。
产物不提交；audio/manifest.json 记录文本、路径与合成标记。
"""
import asyncio, json, re, sys
from pathlib import Path
import edge_tts

ROOT = Path(__file__).resolve().parent.parent
BUNDLE = ROOT / "data" / "content.bundle.json"
OUT = ROOT
VOICE = "ko-KR-SunHiNeural"
VOICE_B = "ko-KR-InJoonNeural"
RATE = "-5%"
CONCURRENCY = 4

LETTER_NAMES = {
    "ㄱ": "기역", "ㄲ": "쌍기역", "ㄴ": "니은", "ㄷ": "디귿", "ㄸ": "쌍디귿",
    "ㄹ": "리을", "ㅁ": "미음", "ㅂ": "비읍", "ㅃ": "쌍비읍", "ㅅ": "시옷",
    "ㅆ": "쌍시옷", "ㅇ": "이응", "ㅈ": "지읒", "ㅉ": "쌍지읒", "ㅊ": "치읓",
    "ㅋ": "키읔", "ㅌ": "티읕", "ㅍ": "피읖", "ㅎ": "히읗",
    "ㅏ": "아", "ㅐ": "애", "ㅑ": "야", "ㅒ": "얘", "ㅓ": "어", "ㅔ": "에",
    "ㅕ": "여", "ㅖ": "예", "ㅗ": "오", "ㅘ": "와", "ㅙ": "왜", "ㅚ": "외",
    "ㅛ": "요", "ㅜ": "우", "ㅝ": "워", "ㅞ": "웨", "ㅟ": "위", "ㅡ": "으",
    "ㅢ": "의", "ㅣ": "이"
}

bundle = json.loads(BUNDLE.read_text(encoding="utf-8"))
jobs = []

for card in bundle["cards"]:
    audio = card.get("audio")
    if not audio:
        continue
    if card["deck"] == "hangul.letters":
        name = LETTER_NAMES.get(card["prompt"], card["prompt"])
        examples = (card.get("answer") or {}).get("examples") or []
        text = name + (". " + examples[0] + "." if examples else ".")
    elif card["deck"] == "phonology.rules":
        text = (card.get("answer") or {}).get("pronounced") or card["prompt"]
    else:
        text = card["prompt"]
    jobs.append((audio, text, card["id"], VOICE))
    if card["deck"] == "hangul.letters":
        jobs.append((f"audio/letters-b/{card['prompt']}.mp3", text, f"{card['id']}-b", VOICE_B))

for l in bundle.get("letters", []):
    for i, (kr, rel) in enumerate(zip(l.get("examples", []), l.get("examples_audio", []))):
        jobs.append((rel, kr, f"example-{l['id']}-{i + 1}", VOICE))

for scene in bundle["phrases"]["scenes"]:
    for i, item in enumerate(scene["items"], 1):
        jobs.append((f"audio/phrases/{scene['id']}-{i:02d}.mp3", item["kr"], f"{scene['id']}-{i:02d}", VOICE))
        jobs.append((f"audio/phrases-b/{scene['id']}-{i:02d}.mp3", item["kr"], f"{scene['id']}-{i:02d}-b", VOICE_B))

for f in bundle.get("phonology", {}).get("finalSounds", []):
    if f.get("audio") and f.get("example"):
        jobs.append((f["audio"], f["example"]["kr"], f"final-{f['id']}", VOICE))

for f in bundle.get("phonology", {}).get("finalWords", []):
    if f.get("audio") and f.get("kr"):
        jobs.append((f["audio"], f["kr"], f"final-word-{f['final']}-{f['kr']}", VOICE))

for p in bundle.get("phonology", {}).get("minimalPairs", []):
    if p.get("a", {}).get("audio"):
        jobs.append((p["a"]["audio"], p["a"]["kr"], f"pair-{p['id']}-a", VOICE))
    if p.get("b", {}).get("audio"):
        jobs.append((p["b"]["audio"], p["b"]["kr"], f"pair-{p['id']}-b", VOICE_B))

# 40 音收官绕口令：正常速度与 -30% 慢速各一条
for t in bundle.get("tongue", {}).get("items", []):
    if t.get("audio"):
        jobs.append((t["audio"], t["kr"], f"tongue-{t['id']}", VOICE, RATE))
    if t.get("audio_slow"):
        jobs.append((t["audio_slow"], t["kr"], f"tongue-{t['id']}-slow", VOICE, "-30%"))

# 0.24.0：句型例句 / 语体三档 / 对话 A 与选项 / 微阅读
for p in bundle.get("grammar", {}).get("patterns", []):
    for i, ex in enumerate(p.get("examples", []), 1):
        jobs.append((f"audio/grammar/ex-{p['id']}-{i:02d}.mp3", ex["kr"], f"grammar-ex-{p['id']}-{i:02d}", VOICE))
    reg = p.get("register") or {}
    for key in ("formal", "polite", "casual"):
        if reg.get(key):
            jobs.append((f"audio/grammar/reg-{p['id']}-{key}.mp3", reg[key], f"grammar-reg-{p['id']}-{key}", VOICE))

for did, d in (bundle.get("dialogue") or {}).items():
    for i, st in enumerate(d.get("steps", []), 1):
        if st.get("a"):
            jobs.append((f"audio/dialogue/{did}-{i:02d}-a.mp3", st["a"], f"dialogue-{did}-{i:02d}-a", VOICE))
        for j, opt in enumerate(st.get("options", []), 1):
            if opt.get("kr"):
                jobs.append((f"audio/dialogue/{did}-{i:02d}-o{j}.mp3", opt["kr"], f"dialogue-{did}-{i:02d}-o{j}", VOICE))

for s in (bundle.get("reading") or {}).get("stories", []):
    for i, line in enumerate(s.get("sentences", []), 1):
        jobs.append((f"audio/reading/{s['id']}-{i:02d}.mp3", line["kr"], f"reading-{s['id']}-{i:02d}", VOICE))

# 0.35.0 tori：分级阅读 / 活用表达 / 易混对 / 输出练习 / 短剧台词
tori = bundle.get("tori") or {}
for a in ((tori.get("readingPlus") or {}).get("articles") or []):
    for i, line in enumerate(a.get("sentences", []), 1):
        jobs.append((f"audio/reading/{a['id']}-{i:02d}.mp3", line["kr"], f"reading-{a['id']}-{i:02d}", VOICE))
expr = tori.get("expressions") or {}
for key in ("idioms", "slang", "loanwords"):
    for e in expr.get(key, []):
        jobs.append((f"audio/tori/exp-{e['id']}.mp3", e["kr"], f"tori-exp-{e['id']}", VOICE))
        jobs.append((f"audio/tori/exp-{e['id']}-ex.mp3", e["example_kr"], f"tori-exp-{e['id']}-ex", VOICE))
for g in ((tori.get("village") or {}).get("confusion") or []):
    for i, it in enumerate(g.get("items", []), 1):
        jobs.append((f"audio/tori/conf-{g['id']}-{i}.mp3", it["kr"], f"tori-conf-{g['id']}-{i}", VOICE))
for it in ((tori.get("village") or {}).get("doubleFinal") or []):
    jobs.append((f"audio/tori/double-{it['kr']}.mp3", it["kr"], f"tori-double-{it['kr']}", VOICE))
studio = tori.get("studio") or {}
for it in studio.get("oral", []):
    jobs.append((f"audio/tori/studio-oral-{it['id']}.mp3", it["kr"], f"tori-oral-{it['id']}", VOICE))
for it in studio.get("retell", []):
    for i, line in enumerate(it.get("lines", []), 1):
        jobs.append((f"audio/tori/studio-retell-{it['id']}-{i}.mp3", line, f"tori-retell-{it['id']}-{i}", VOICE))
for s in ((tori.get("skits") or {}).get("scenes") or []):
    for i, ln in enumerate(s.get("lines", []), 1):
        jobs.append((f"audio/tori/skits-{s['id']}-{i}.mp3", ln["kr"], f"tori-skits-{s['id']}-{i}", VOICE))

# 0.38.1：词卡例句 / 数字与时间 / 方法课交互组合 / 新手村听辨
for wi, w in enumerate(bundle.get("vocab", {}).get("words", []), 1):
    if w.get("example_kr"):
        wid = re.sub(r"[^a-zA-Z0-9_-]", "", str(w.get("id") or f"w{wi:03d}"))
        jobs.append((f"audio/vocab-ex/{wid}.mp3", w["example_kr"], f"vocab-ex-{wid}", VOICE))

nums = bundle.get("numbers") or {}
for key in ("native", "sino", "tens", "big", "counters", "time_words", "samples"):
    for i, x in enumerate(nums.get(key) or [], 1):
        if x.get("kr"):
            rel_key = {"counters": "counter", "time_words": "time", "samples": "sample"}.get(key, key)
            jobs.append((f"audio/numbers/{rel_key}-{i:02d}.mp3", x["kr"], f"num-{rel_key}-{i:02d}", VOICE))

method = bundle.get("method") or {}
for si, subj in enumerate((method.get("builder") or {}).get("subjects") or [], 1):
    for oi, obj in enumerate((method.get("builder") or {}).get("objects") or [], 1):
        sentence = f"{subj['kr']}{subj['topic']} {obj['kr']}{obj['particle']} {obj['verb']}"
        jobs.append((f"audio/method/builder-{si}-{oi}.mp3", sentence, f"method-builder-{si}-{oi}", VOICE))
for vi, verb in enumerate((method.get("wrapper") or {}).get("verbs") or [], 1):
    for fi, form in enumerate(verb.get("forms") or [], 1):
        jobs.append((f"audio/method/wrap-{vi}-{fi}.mp3", form["form"], f"method-wrap-{vi}-{fi}", VOICE))
for ci, card in enumerate((method.get("particles") or {}).get("cards") or [], 1):
    for ei, ex in enumerate(card.get("examples") or [], 1):
        jobs.append((f"audio/method/particle-{ci}-{ei}.mp3", ex["kr"], f"method-particle-{ci}-{ei}", VOICE))
for qi, q in enumerate((method.get("particles") or {}).get("quiz") or [], 1):
    jobs.append((f"audio/method/pquiz-{qi}.mp3", q["sentence"], f"method-pquiz-{qi}", VOICE))
for ti, tp in enumerate(method.get("triplets") or [], 1):
    for si, sy in enumerate(tp.get("syllables") or [], 1):
        jobs.append((f"audio/method/triplet-syl-{ti}-{si}.mp3", sy, f"method-triplet-syl-{ti}-{si}", VOICE))
    for wi, w in enumerate(tp.get("words") or [], 1):
        jobs.append((f"audio/method/triplet-word-{ti}-{wi}.mp3", w["kr"], f"method-triplet-word-{ti}-{wi}", VOICE))
for di, d in enumerate((method.get("spiral") or {}).get("demo") or [], 1):
    jobs.append((f"audio/method/spiral-{di}-w.mp3", d["written"], f"method-spiral-{di}-w", VOICE))
    jobs.append((f"audio/method/spiral-{di}-p.mp3", d["pronounced"], f"method-spiral-{di}-p", VOICE))
for pack in method.get("packs") or []:
    for ii, it in enumerate(pack.get("items") or [], 1):
        jobs.append((f"audio/method/pack-{pack['id']}-{ii}.mp3", it["kr"], f"method-pack-{pack['id']}-{ii}", VOICE))
for ci, case in enumerate((method.get("register") or {}).get("cases") or [], 1):
    for fi, form in enumerate(case.get("forms") or [], 1):
        jobs.append((f"audio/method/reg-{ci}-{fi}.mp3", form["form"], f"method-reg-{ci}-{fi}", VOICE))

audio_map = bundle.get("audioMap") or {}
seen_course = set()

def add_course(rel, text, key):
    if not text or text in audio_map or text in seen_course:
        return
    seen_course.add(text)
    jobs.append((rel, text, key, VOICE))

for u in (bundle.get("curriculum") or {}).get("units", []):
    for i, v in enumerate(u.get("vocab", []), 1):
        add_course(f"audio/course/vocab-{u['id']}-{i}.mp3", v.get("kr"), f"course-vocab-{u['id']}-{i}")
    for g in u.get("grammar", []):
        add_course(f"audio/course/gram-{g['id']}.mp3", g.get("exampleKr"), f"course-gram-{g['id']}")
    for i, l in enumerate((u.get("dialogue") or {}).get("lines", []), 1):
        add_course(f"audio/course/dia-{u['id']}-{i}.mp3", l.get("kr"), f"course-dia-{u['id']}-{i}")
    for i, l in enumerate((u.get("reading") or {}).get("lines", []), 1):
        add_course(f"audio/course/read-{u['id']}-{i}.mp3", l.get("kr"), f"course-read-{u['id']}-{i}")
for s in (bundle.get("exam") or {}).get("sets", []):
    for sec in s.get("sections", []):
        for q in sec.get("questions", []):
            if q.get("script"):
                add_course(f"audio/course/exam-{s['id']}-{q['id']}.mp3", q["script"], f"course-exam-{s['id']}-{q['id']}")
for h in (bundle.get("extras") or {}).get("hanja", []):
    for i, ex in enumerate(h.get("examples", []), 1):
        add_course(f"audio/course/hanja-{h['reading']}-{i}.mp3", ex, f"course-hanja-{h['reading']}-{i}")
for lesson in ((tori.get("village") or {}).get("lessons") or []):
    for qi, q in enumerate(lesson.get("quiz") or [], 1):
        say = q.get("say")
        if not say:
            continue
        rel = f"audio/tori/village-quiz-{lesson['id']}-{qi}.mp3"
        if say not in audio_map or audio_map.get(say) == rel:
            jobs.append((rel, say, f"village-quiz-{lesson['id']}-{qi}", VOICE))

sem = asyncio.Semaphore(CONCURRENCY)
done = 0
failed = []

async def synth(rel, text, key, voice, rate=RATE):
    global done
    path = OUT / rel
    if path.exists() and path.stat().st_size > 1000 and "--force" not in sys.argv:
        done += 1
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    async with sem:
        for attempt in range(3):
            try:
                await edge_tts.Communicate(text, voice, rate=rate).save(str(path))
                if path.stat().st_size > 1000:
                    done += 1
                    if done % 20 == 0:
                        print(f"{done}/{len(jobs)}  {rel}", flush=True)
                    return
            except Exception as e:
                if attempt == 2:
                    failed.append((key, str(e)))
                await asyncio.sleep(1.5)

async def main():
    await asyncio.gather(*(synth(*job) for job in jobs))
    manifest = {
        "voices": {"A": VOICE, "B": VOICE_B},
        "rate": RATE,
        "synthetic": True,
        "license": "Microsoft Edge TTS 合成音，仅个人离线学习；不随仓库分发，发布前用自录音替换字母音。",
        "generatedAt": __import__("datetime").datetime.now().astimezone().isoformat(timespec="seconds"),
        "items": [{"path": j[0], "text": j[1], "key": j[2], "voice": j[3],
                   "rate": (j[4] if len(j) > 4 else RATE)} for j in jobs]
    }
    (ROOT / "audio" / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"完成 {len(jobs) - len(failed)}/{len(jobs)}，失败 {len(failed)}")
    for f in failed[:5]:
        print("失败", f)
    raise SystemExit(1 if failed else 0)

asyncio.run(main())

