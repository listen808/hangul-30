#!/usr/bin/env node
// 构建与校验：content/*.yaml -> data/content.bundle.json
// 规则见 docs/03-product-spec.md 第五节；任何 error 都会让构建失败。

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import YAML from 'yaml'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CONTENT = path.join(ROOT, 'content')
const DATA = path.join(ROOT, 'data')
const CHECK_ONLY = process.argv.includes('--check')

const BUDGET = {
  letters: 40,
  phonologyRules: 7,
  phonologyExamples: 32,
  finalSounds: 7,
  finalWords: 30,
  minimalPairs: 15,
  grammar: 48,
  vocab: 260,
  phrases: 230,
  scenes: 20,
  passive: 200,
  cards: 387
}

const FINAL_OK = new Set(['k', 'n', 't', 'l', 'm', 'p', 'ng'])
const CLASS_OK = new Set([
  'plain', 'tense', 'aspirated', 'nasal-liquid',
  'basic', 'y-series', 'w-series', 'compound'
])

const errors = []
const warnings = []
const err = (m) => errors.push(m)
const warn = (m) => warnings.push(m)

function readYaml(name) {
  const p = path.join(CONTENT, name)
  if (!fs.existsSync(p)) return null
  try {
    return YAML.parse(fs.readFileSync(p, 'utf8'))
  } catch (e) {
    err(`${name}: YAML 解析失败 — ${e.message}`)
    return null
  }
}

const hangul = readYaml('hangul.yaml')
const phonology = readYaml('phonology.yaml')
const grammar = readYaml('grammar.yaml')
const vocab = readYaml('vocab.yaml')
const phrases = readYaml('phrases.yaml')
const planFile = readYaml('plan.yaml')
const numbersFile = readYaml('numbers.yaml')
const passiveFile = readYaml('passive.yaml')
const cardsFile = readYaml('cards.yaml') // 可选：手写补充卡
const tongueFile = readYaml('tongue.yaml') // 可选：40 音收官绕口令
const dialogueFile = readYaml('dialogue.yaml')
const readingFile = readYaml('reading.yaml')
const extensionFile = readYaml('extension.yaml')
const methodFile = readYaml('method.yaml') // 方法课：朴老师教学法产品化练习
const toriFile = readYaml('tori.yaml') // 0.35.0：对照兔莉补齐的原创内容（新手村/语法室/词包/分级阅读/输出练习/短剧）
const curriculumFile = readYaml('curriculum.yaml') // 0.40.0：全阶段 6 级课程 / 24 单元 / 72 语法 / 240 词 / 教材对标
const writinglabFile = readYaml('writinglab.yaml') // 0.40.0：写作实验室
const examFile = readYaml('exam.yaml') // 0.40.0：TOPIK 风格模拟卷
const extrasFile = readYaml('extras.yaml') // 0.40.0：文化 / 汉字词

// ---------- 字母 ----------
const letters = hangul?.letters ?? []
if (!hangul) warn('hangul.yaml 缺失')
else {
  if (letters.length !== BUDGET.letters) {
    err(`字母数量 ${letters.length}，应为 ${BUDGET.letters}`)
  }
  const ids = new Set()
  for (const l of letters) {
    if (!l.id) err('字母缺少 id')
    if (ids.has(l.id)) err(`字母 id 重复：${l.id}`)
    ids.add(l.id)
    if (!['consonant', 'vowel'].includes(l.kind)) err(`${l.id}: kind 非法`)
    if (!CLASS_OK.has(l.class)) err(`${l.id}: class 非法（${l.class}）`)
    if (l.kind === 'consonant') {
      if (l.final_sound !== null && !FINAL_OK.has(l.final_sound)) {
        err(`${l.id}: final_sound 非法（${l.final_sound}），只能是 7 个代表音或 null`)
      }
    }
    if (!Array.isArray(l.examples) || l.examples.length === 0) err(`${l.id}: examples 为空`)
    if (/[a-zA-Z]/.test(l.examples?.join('') ?? '')) err(`${l.id}: examples 含拉丁字母`)
    if (!Number.isInteger(l.day) || l.day < 1 || l.day > 4) err(`${l.id}: day 应在 1–4`)
    if (!l.articulation) err(`${l.id}: 缺少 articulation 口型提示`)
  }
  const c = letters.filter((l) => l.kind === 'consonant').length
  const v = letters.filter((l) => l.kind === 'vowel').length
  if (c !== 19) err(`辅音数量 ${c}，应为 19`)
  if (v !== 21) err(`元音数量 ${v}，应为 21`)
  for (const [day, want] of [[1, 11], [2, 9], [3, 9], [4, 11]]) {
    const n = letters.filter((l) => l.day === day).length
    if (n !== want) err(`D${day} 字母映数 ${n}，应为 ${want}`)
  }
}

// ---------- 音变 ----------
const rules = phonology?.rules ?? []
const finalSounds = phonology?.final_sounds ?? []
if (!phonology) warn('phonology.yaml 缺失')
else {
  if (rules.length < BUDGET.phonologyRules) {
    err(`音变规则 ${rules.length} 条，至少 ${BUDGET.phonologyRules} 条`)
  }
  if (finalSounds.length !== BUDGET.finalSounds) {
    err(`7 代表音 ${finalSounds.length} 条，应为 ${BUDGET.finalSounds} 条`)
  }
  if (rules.length > BUDGET.phonologyRules) err(`音变规则 ${rules.length} 条，目标 ${BUDGET.phonologyRules} 条`)
  const pairs = phonology.minimal_pairs ?? []
  if (pairs.length !== BUDGET.minimalPairs) err(`最小对立 ${pairs.length} 组，应为 ${BUDGET.minimalPairs} 组`)
  for (const p of pairs) {
    if (!p.id || !p.a?.kr || !p.b?.kr) err(`${p.id ?? '?'}: 最小对立缺少 a/b`)
    if (!p.a?.audio || !p.b?.audio) err(`${p.id ?? '?'}: 最小对立缺少 a/b 音频`)
  }
  const finalWords = phonology.final_words ?? []
  if (finalWords.length !== BUDGET.finalWords) err(`收音练习词 ${finalWords.length}，应为 ${BUDGET.finalWords}`)
  for (const f of finalWords) {
    if (!FINAL_OK.has(f.final) || !f.kr || !f.zh || !f.audio) err(`收音词 ${f.kr ?? '?'}: 字段不全`)
  }
  const fids = new Set()
  for (const f of finalSounds) {
    if (!f.id || !f.letter || !f.sound) err('7 代表音缺少 id/letter/sound')
    if (fids.has(f.id)) err(`7 代表音 id 重复：${f.id}`)
    fids.add(f.id)
    if (!f.example || !f.example.kr || !f.example.zh) err(`${f.id}: 缺少例词`)
    if (!f.audio) err(`${f.id}: 缺少音频路径`)
  }
  let examples = 0
  const ruleIds = new Set()
  for (const r of rules) {
    if (!r.id) err('音变规则缺少 id')
    if (ruleIds.has(r.id)) err(`音变规则 id 重复：${r.id}`)
    ruleIds.add(r.id)
    if (!Array.isArray(r.examples) || r.examples.length < 3) {
      err(`${r.id}: 例子少于 3 条`)
    }
    for (const ex of r.examples ?? []) {
      examples++
      if (!ex.written || !ex.pronounced) err(`${r.id}: 例子缺少 written/pronounced`)
      if (ex.written === ex.pronounced) err(`${r.id}: ${ex.written} 的写法与发音相同`)
      if (!ex.zh) err(`${r.id}: ${ex.written} 缺少中文释义`)
    }
  }
  if (examples !== BUDGET.phonologyExamples) {
    err(`音变例词总数 ${examples}，应为 ${BUDGET.phonologyExamples}`)
  }
}

// ---------- 句型 ----------
const patterns = grammar?.patterns ?? []
if (!grammar) warn('grammar.yaml 缺失')
else {
  if (patterns.length !== BUDGET.grammar) {
    err(`句型数量 ${patterns.length}，应为 ${BUDGET.grammar}`)
  }
  const pids = new Set()
  for (const p of patterns) {
    if (!p.id) err('句型缺少 id')
    if (pids.has(p.id)) err(`句型 id 重复：${p.id}`)
    pids.add(p.id)
    if (!p.pattern || !p.zh || !p.formula) err(`${p.id}: 缺少 pattern/zh/formula`)
    if (!Array.isArray(p.examples) || p.examples.length < 5) {
      err(`${p.id}: 例句少于 5 条`)
    }
    for (const ex of p.examples ?? []) {
      if (!ex.kr || !ex.zh) err(`${p.id}: 例句缺少 kr/zh`)
      if (/[a-zA-Z]/.test(ex.kr ?? '')) err(`${p.id}: 例句含拉丁字母`)
    }
    if (!Number.isInteger(p.day) || p.day < 15 || p.day > 20) err(`${p.id}: day 应在 15–20`)
  }
  for (let d = 15; d <= 20; d++) {
    const n = patterns.filter((p) => p.day === d).length
    if (n !== 8) err(`D${d} 句型 ${n} 条，应为 8 条`)
  }
}

// ---------- 词汇 ----------
const words = vocab?.words ?? []
if (!vocab) warn('vocab.yaml 缺失')
else {
  if (words.length !== BUDGET.vocab) {
    err(`词条数量 ${words.length}，应为 ${BUDGET.vocab}`)
  }
  const ids = new Set()
  const prompts = new Set()
  for (const w of words) {
    if (!w.id) err('词条缺少 id')
    if (ids.has(w.id)) err(`词条 id 重复：${w.id}`)
    ids.add(w.id)
    if (!w.kr || !w.zh) err(`${w.id}: 缺少 kr/zh`)
    if (/[a-zA-Z]/.test(w.kr ?? '')) err(`${w.id}: prompt 含拉丁字母（${w.kr}）`)
    if (prompts.has(w.kr)) err(`词形重复：${w.kr}（同一词不要建两张卡）`)
    prompts.add(w.kr)
    if (!w.pos) err(`${w.id}: 缺少词性`)
    if (typeof w.day !== 'number' || w.day < 8 || w.day > 29) err(`${w.id}: day 应在 8–29`)
  }
  const byDay = (from, to) => words.filter((w) => w.day >= from && w.day <= to).length
  if (byDay(8, 14) !== 115) err(`W2 词量 ${byDay(8, 14)}，应为 115`)
  if (byDay(15, 21) !== 109) err(`W3 词量 ${byDay(15, 21)}，应为 109`)
  if (byDay(22, 29) !== 36) err(`W4 词量 ${byDay(22, 29)}，应为 36`)
  for (let d = 8; d <= 29; d++) {
    if (d === 14 || d === 21) continue // 整合日：0 新词，按设计允许
    if (!words.some((w) => w.day === d)) err(`第 ${d} 天没有词`)
  }
}

// ---------- 场景句 ----------
const scenes = phrases?.scenes ?? []
if (!phrases) warn('phrases.yaml 缺失')
else {
  let count = 0
  const pids = new Set()
  for (const s of scenes) {
    if (!s.id || !s.zh) err('场景缺少 id/zh')
    if (typeof s.day !== 'number' || s.day < 8 || s.day > 29) err(`${s.id}: day 应在 8–29`)
    const items = s.items ?? []
    if (![10, 15].includes(items.length)) err(`${s.id}: 句子 ${items.length} 条，应为 10 或 15`)
    for (const it of items) {
      count++
      if (!it.id) err(`${s.id}: 句子缺少 id`)
      if (pids.has(it.id)) err(`句子 id 重复：${it.id}`)
      pids.add(it.id)
      if (!it.kr || !it.zh) err(`${it.id}: 缺少 kr/zh`)
      if (/[a-zA-Z]/.test(it.kr ?? '')) err(`${it.id}: 句子含拉丁字母`)
      if (it.audio) warn(`音频待生成：${it.audio}`)
    }
  }
  if (count !== BUDGET.phrases) err(`场景句 ${count} 条，应为 ${BUDGET.phrases}`)
  if (scenes.length !== BUDGET.scenes) err(`场景 ${scenes.length} 个，应为 ${BUDGET.scenes}`)
  for (const id of ['hotel', 'hospital', 'bank', 'emergency']) {
    if (!scenes.some((s) => s.id === id)) err(`缺少刚需场景 ${id}`)
  }
}

// ---------- 数字/时间 ----------
const nums = numbersFile
if (!nums) err('numbers.yaml 缺失')
else {
  if ((nums.native ?? []).length !== 10) err('固有数词 1–10 应为 10 条')
  if ((nums.sino ?? []).length !== 10) err('汉字数词 1–10 应为 10 条')
  if ((nums.tens ?? []).length !== 9) err('汉字数词整十 10–90 应为 9 条')
  if ((nums.big ?? []).length < 3) err('100/1,000/10,000 至少 3 条')
  if ((nums.counters ?? []).length < 12) err('量词至少 12 条')
  if ((nums.time_words ?? []).length < 21) err('时间词至少 21 条')
  if ((nums.samples ?? []).length < 10) err('数字时间例句至少 10 条')
}

// ---------- 只读词 200 ----------
const passiveWords = passiveFile?.words ?? []
if (!passiveFile) err('passive.yaml 缺失')
else {
  if (passiveWords.length !== BUDGET.passive) err(`只读词 ${passiveWords.length}，应为 ${BUDGET.passive}`)
  const seen = new Set()
  for (const w of passiveWords) {
    if (!w.id || !w.kr || !w.zh || !w.pos) err(`只读词字段不全：${w.id ?? '?'}`)
    if (seen.has(w.kr)) err(`只读词重复：${w.kr}`)
    seen.add(w.kr)
    if (words.some((a) => a.kr === w.kr)) err(`只读词与主动词重复：${w.kr}`)
  }
}

// ---------- 绕口令 ----------
const twisters = tongueFile?.items ?? []
let tongueAudioReady = 0
const twistersOut = twisters.map((t) => {
  if (!t.id || !t.kr || !t.zh || !t.focus) err(`绕口令字段不全：${t.id ?? '?'}`)
  if (/[a-zA-Z]/.test(t.kr ?? '')) err(`绕口令含拉丁字母：${t.id}`)
  if (!Number.isInteger(t.level) || t.level < 1 || t.level > 3) err(`绕口令 ${t.id}: level 应在 1–3`)
  const slow = t.audio_slow ? fs.existsSync(path.join(ROOT, t.audio_slow)) : false
  if (fs.existsSync(path.join(ROOT, t.audio))) tongueAudioReady++
  if (slow) tongueAudioReady++
  return { ...t, audioReady: fs.existsSync(path.join(ROOT, t.audio)), slowReady: slow }
})

// ---------- 30 天计划 ----------
const planDays = planFile?.days ?? []
const planWeeks = planFile?.weeks ?? []
if (!planFile) warn('plan.yaml 缺失')
else {
  if (planDays.length !== 30) err(`计划天数 ${planDays.length}，应为 30`)
  if (planWeeks.length !== 4) err(`计划周数 ${planWeeks.length}，应为 4`)
  const seenDays = new Set()
  for (const d of planDays) {
    if (!Number.isInteger(d.day) || d.day < 1 || d.day > 30) err(`计划 day 非法：${d.day}`)
    if (seenDays.has(d.day)) err(`计划 day 重复：${d.day}`)
    seenDays.add(d.day)
    if (![1, 2, 3, 4].includes(d.week)) err(`D${d.day}: week 非法`)
    for (const k of ['title', 'input', 'output', 'review']) {
      if (!d[k]) err(`D${d.day}: 缺少 ${k}`)
    }
  }
  for (let d = 1; d <= 30; d++) if (!seenDays.has(d)) err(`计划缺少 D${d}`)
}

// ---------- 字母例词音频 ----------
const exampleAudio = []
const examplePathByWord = new Map()
let exampleSeq = 0
for (const l of letters) {
  l.examples_audio = (l.examples ?? []).map((w) => {
    if (!examplePathByWord.has(w)) {
      exampleSeq += 1
      const rel = `audio/letter-examples/ex-${String(exampleSeq).padStart(3, '0')}.mp3`
      examplePathByWord.set(w, rel)
      exampleAudio.push({ kr: w, audio: rel })
    }
    return examplePathByWord.get(w)
  })
}

// ---------- 派生卡片 ----------
// 真人录音优先：tools 录完导入到 audio/letters-human/ 后，构建自动改用 wav/mp3，
// 包内不再用 TTS 占位；没有真人文件才回落到离线合成音。
const HUMAN_EXT = ['wav', 'mp3', 'm4a', 'ogg']
function humanLetterAudio(id) {
  for (const ext of HUMAN_EXT) {
    const rel = `audio/letters-human/${id}.${ext}`
    if (fs.existsSync(path.join(ROOT, rel))) return rel
  }
  return null
}
const cards = []
for (const l of letters) {
  const human = humanLetterAudio(l.id)
  cards.push({
    id: `a-${l.id}`,
    deck: 'hangul.letters',
    prompt: l.id,
    answer: {
      zh: `${l.class} / 代表音 ${l.final_sound ?? '-'}`,
      examples: l.examples ?? [],
      examples_audio: l.examples_audio ?? [],
      articulation: l.articulation,
      memory: l.memory ?? null,
      medial: l.medial_note ? { sound: l.medial_sound ?? '', note: l.medial_note } : null,
      drill: l.drill ?? null,
      audio_source: human ? 'human' : (l.audio_source || 'tts')
    },
    audio: human ?? `audio/letters/${l.id}.mp3`,
    day: l.day
  })
}
for (const r of rules) {
  ;(r.examples ?? []).forEach((ex, i) => {
    const day = ['liaison', 'nasalization', 'tensification', 'h-weakening'].includes(r.id) ? 6 : 7
    cards.push({
      id: `p-${r.id}-${String(i + 1).padStart(2, '0')}`,
      deck: 'phonology.rules',
      prompt: ex.written,
      answer: { zh: ex.zh, pronounced: ex.pronounced, rule: r.name },
      audio: `audio/phonology/${r.id}-${String(i + 1).padStart(2, '0')}.mp3`,
      day
    })
  })
}
for (const f of finalSounds) {
  cards.push({
    id: `f-${f.id}`,
    deck: 'phonology.finals',
    prompt: f.example.kr,
    answer: { zh: f.example.zh, final: f.id, letter: f.letter, sound: f.sound, tip: f.tip },
    audio: f.audio,
    day: 5
  })
}
for (const p of patterns) {
  cards.push({
    id: p.id,
    deck: 'grammar.pattern',
    prompt: p.zh,
    answer: {
      pattern: p.pattern,
      formula: p.formula,
      substitutions: p.substitutions ?? [],
      examples: p.examples ?? []
    },
    audio: null,
    day: p.day
  })
}
for (const w of words) {
  cards.push({
    id: w.id,
    deck: w.false_friend ? 'vocab.false-friend' : 'vocab.core',
    prompt: w.kr,
    answer: {
      zh: w.zh,
      pos: w.pos,
      example_kr: w.example_kr ?? null,
      example_zh: w.example_zh ?? null
    },
    audio: `audio/vocab/${w.id}.mp3`,
    tags: w.tags ?? [],
    day: w.day
  })
}
for (const c of cardsFile?.cards ?? []) cards.push(c)

const cardIds = new Set()
const cardPrompts = new Map()
// 同一正面跨 deck 是设计内：收音卡问“收音类别”，词汇卡问“中文义”。
const DUP_PROMPT_OK = new Set(['f-m', 'v-0008', 'f-l', 'v-0042', 'f-p', 'v-0043', 'f-n', 'v-0052', 'f-k', 'v-0053', 'f-ng', 'v-0092', 'v-0209', 'v-0237'])
for (const c of cards) {
  if (cardIds.has(c.id)) err(`卡片 id 重复：${c.id}`)
  cardIds.add(c.id)
  if (!Number.isInteger(c.day) || c.day < 1 || c.day > 30) err(`卡片 ${c.id}: day 非法（${c.day}）`)
  if (/[a-zA-Z]/.test(c.prompt ?? '')) err(`卡片 ${c.id}: prompt 含拉丁字母`)
  if (cardPrompts.has(c.prompt)) {
    if (!DUP_PROMPT_OK.has(c.id) && !DUP_PROMPT_OK.has(cardPrompts.get(c.prompt))) {
      warn(`同一正面出现两次：${c.prompt}（${cardPrompts.get(c.prompt)} / ${c.id}），确认是否要合并`)
    }
  } else {
    cardPrompts.set(c.prompt, c.id)
  }
}
if (cards.length !== BUDGET.cards) {
  warn(`卡片总数 ${cards.length}，目标 ${BUDGET.cards}（M1 完成时需补齐）`)
}

// ---------- 分支对话 / 微阅读 / 30 天后延展 ----------
const dialogues = dialogueFile && typeof dialogueFile === 'object' ? dialogueFile : {}
const dialogueIds = Object.keys(dialogues)
if (dialogueIds.length < 9) err(`对话场景 ${dialogueIds.length} 个，至少 9 个`)
for (const id of dialogueIds) {
  const d = dialogues[id]
  if (!d.title || !Array.isArray(d.steps)) { err(`对话 ${id}: 缺少 title/steps`); continue }
  if (d.steps.length < 5) err(`对话 ${id}: 只有 ${d.steps.length} 轮，应为 5 轮`)
  d.steps.forEach((st, i) => {
    if (!st.a || !st.zh) err(`对话 ${id} 第 ${i + 1} 轮缺少 a/zh`)
    if (/[a-zA-Z]/.test(st.a ?? '')) err(`对话 ${id} 第 ${i + 1} 轮 A 台词含拉丁字母`)
    if (!Array.isArray(st.options) || st.options.length !== 3) err(`对话 ${id} 第 ${i + 1} 轮应有 3 个选项`)
    const oks = (st.options ?? []).filter((o) => o.ok)
    if (oks.length !== 1) err(`对话 ${id} 第 ${i + 1} 轮应恰有 1 个正确选项`)
    for (const o of st.options ?? []) {
      if (!o.kr || !o.zh) err(`对话 ${id} 第 ${i + 1} 轮选项缺少 kr/zh`)
      if (/[a-zA-Z]/.test(o.kr ?? '')) err(`对话 ${id} 第 ${i + 1} 轮选项含拉丁字母`)
    }
  })
}
const stories = readingFile?.stories ?? []
if (stories.length < 6) err(`微阅读 ${stories.length} 篇，至少 6 篇`)
const storyIds = new Set()
for (const s of stories) {
  if (!s.id || storyIds.has(s.id)) err(`微阅读 id 缺失或重复：${s.id ?? '?'}`)
  storyIds.add(s.id)
  if (!s.title || !s.titleZh) err(`微阅读 ${s.id ?? '?'}: 缺少标题`)
  if (!Array.isArray(s.sentences) || s.sentences.length < 5) err(`微阅读 ${s.id ?? '?'}: 句子少于 5 句`)
  for (const line of s.sentences ?? []) {
    if (!line.kr || !line.zh) err(`微阅读 ${s.id ?? '?'}: 句子缺少 kr/zh`)
    if (/[a-zA-Z]/.test(line.kr ?? '')) err(`微阅读 ${s.id ?? '?'}: ${line.kr} 含拉丁字母`)
  }
}
const extWeeks = extensionFile?.weeks ?? []
if (extWeeks.length !== 4) err(`30 天后延展 ${extWeeks.length} 周，应为 4 周`)
for (const w of extWeeks) {
  if (!w.title || !Array.isArray(w.tasks) || w.tasks.length < 3) err(`延展 W${w.id ?? '?'}: 缺少 title 或任务少于 3 个`)
  for (const t of w.tasks ?? []) if (!t.label || !t.nav) err(`延展 W${w.id ?? '?'}: 任务缺少 label/nav`)
}

// ---------- 0.35.0 tori 内容（原创补齐） ----------
const toriOut = toriFile && typeof toriFile === 'object' ? toriFile : {}
const toriVillage = toriOut.village ?? {}
const toriVillageLessons = toriVillage.lessons ?? []
const toriConfusion = toriVillage.confusion ?? []
const toriDoubleFinal = toriVillage.doubleFinal ?? []
if (toriDoubleFinal.length < 4) err(`双收音听辨 ${toriDoubleFinal.length} 条，至少 4 条`)
for (const it of toriDoubleFinal) if (!it.kr || !it.zh || !it.pronounced || !Array.isArray(it.options)) err('双收音听辨条目缺少字段')
const toriGrammar = toriOut.grammarPlus ?? {}
const toriGrammarChapters = toriGrammar.chapters ?? []
const toriGrammarLab = toriGrammar.lab ?? []
const toriPacks = toriOut.vocabPacks ?? []
const toriExpr = toriOut.expressions ?? { idioms: [], slang: [], loanwords: [] }
const toriReading = toriOut.readingPlus?.articles ?? []
const toriStudio = toriOut.studio ?? {}
const toriSkits = toriOut.skits?.scenes ?? []
if (toriVillageLessons.length !== 12) err(`新手村课数 ${toriVillageLessons.length}，应为 12`)
for (const l of toriVillageLessons) {
  if (!l.id || !l.title || !Array.isArray(l.letters) || !Array.isArray(l.quiz) || l.quiz.length < 2) err(`新手村 ${l.id ?? '?'} 结构不完整`)
  for (const q of l.quiz ?? []) if (!q.say || !q.answer || !Array.isArray(q.options) || q.options.length < 3) err(`新手村 ${l.id} 题目缺少 say/answer/options`)
}
for (const g of toriConfusion) {
  if (!g.id || !g.title || !Array.isArray(g.items) || g.items.length < 3) err(`易混对辨听 ${g.id ?? '?'} 结构不完整`)
  for (const it of g.items ?? []) if (!it.kr || !it.zh) err(`易混对 ${g.id} 词条缺少 kr/zh`)
}
if (toriGrammarChapters.length !== 6) err(`语法章节 ${toriGrammarChapters.length}，应为 6`)
for (const c of toriGrammarChapters) {
  if (!c.id || !c.title || !Array.isArray(c.ids) || c.ids.length !== 8) err(`语法章节 ${c.id ?? '?'} 应有 8 个句型`)
  for (const id of c.ids ?? []) if (!patterns.some((p) => p.id === id)) err(`语法章节 ${c.id} 引用了不存在的句型 ${id}`)
  if (!Array.isArray(c.pitfalls) || c.pitfalls.length < 2) err(`语法章节 ${c.id} 缺少易错点卡`)
}
if (toriGrammarLab.length < 24) err(`语法练习室题量 ${toriGrammarLab.length}，至少 24`)
for (const q of toriGrammarLab) {
  if (!q.id || !q.chapter || !q.type || !q.prompt || !q.answer) err(`语法练习 ${q.id ?? '?'} 缺少字段`)
  if (q.type !== 'order' && (!Array.isArray(q.options) || q.options.length < 2)) err(`语法练习 ${q.id} 缺少选项`)
  if (q.type === 'order' && (!Array.isArray(q.tokens) || q.tokens.length < 2)) err(`语法排序 ${q.id} 缺少 tokens`)
}
if (toriPacks.length < 12) err(`主题词包 ${toriPacks.length}，至少 12`)
if ((toriExpr.idioms ?? []).length < 12 || (toriExpr.slang ?? []).length < 10 || (toriExpr.loanwords ?? []).length < 12) err('活用表达每类至少 10–12 条')
for (const key of ['idioms', 'slang', 'loanwords']) for (const e of toriExpr[key] ?? []) {
  if (!e.id || !e.kr || !e.zh || !e.example_kr || !e.example_zh) err(`活用表达 ${e.id ?? '?'} 缺少字段`)
}
const toriLevels = new Set(['入门', '初级', '进阶', '中高级', '高级', '精通'])
if (toriReading.length < 12) err(`分级阅读新增 ${toriReading.length} 篇，至少 12`)
for (const a of toriReading) {
  if (!a.id || !a.title || !a.titleZh || !toriLevels.has(a.level)) err(`分级阅读 ${a.id ?? '?'} 标题或难度不合法`)
  if (!Array.isArray(a.sentences) || a.sentences.length < 4 || a.sentences.length > 6) err(`分级阅读 ${a.id} 应为 4–6 句`)
  for (const line of a.sentences ?? []) if (!line.kr || !line.zh || /[a-zA-Z]/.test(line.kr ?? '')) err(`分级阅读 ${a.id} 句子不合法：${line.kr ?? '?'}`)
  if (!Array.isArray(a.quiz) || a.quiz.length < 2) err(`分级阅读 ${a.id} 至少 2 道理解题`)
}
for (const key of ['translate', 'imitate', 'topics', 'oral', 'retell']) {
  if (!Array.isArray(toriStudio[key]) || toriStudio[key].length < 4) err(`输出练习 ${key} 内容不足`)
}
for (const it of toriStudio.translate ?? []) if (!it.zh || !it.answer || !Array.isArray(it.keywords)) err(`翻译题 ${it.id ?? '?'} 缺少字段`)
for (const it of toriStudio.retell ?? []) if (!Array.isArray(it.lines) || it.lines.length < 2 || !Array.isArray(it.points)) err(`听后复述 ${it.id ?? '?'} 缺少 lines/points`)
if (toriSkits.length < 4) err(`短剧台词卡 ${toriSkits.length}，至少 4 段`)
for (const s of toriSkits) {
  if (!s.id || !s.title || !Array.isArray(s.lines) || s.lines.length < 5) err(`短剧 ${s.id ?? '?'} 应为 5 段以上台词`)
  for (const ln of s.lines ?? []) if (!ln.kr || !ln.zh || /[a-zA-Z]/.test(ln.kr ?? '')) err(`短剧 ${s.id} 台词不合法：${ln.kr ?? '?'}`)
}

// ---------- 音频 ----------
let missingAudio = 0
let fixedCardAudio = 0
const audioMap = {}
const audioBMap = {}
for (const t of twistersOut) {
  if (t.audioReady) audioMap[t.kr] = t.audio
}
for (const l of letters) {
  const rel = `audio/letters-b/${l.id}.mp3`
  if (fs.existsSync(path.join(ROOT, rel))) audioBMap[l.id] = rel
}
let fixedExampleAudio = 0
let missingExampleAudio = 0
for (const ex of exampleAudio) {
  if (fs.existsSync(path.join(ROOT, ex.audio))) {
    fixedExampleAudio++
    audioMap[ex.kr] = ex.audio
  } else {
    missingExampleAudio++
  }
}
if (missingExampleAudio) warn(`字母例词音频缺失 ${missingExampleAudio} 条（发布前必须补齐）`)
for (const c of cards) {
  if (!c.audio) continue
  if (!fs.existsSync(path.join(ROOT, c.audio))) {
    missingAudio++
    continue
  }
  fixedCardAudio++
  if (c.deck === 'phonology.rules') {
    audioMap[c.answer?.pronounced ?? c.prompt] = c.audio
    audioMap[c.prompt] = c.audio
  } else {
    audioMap[c.prompt] = c.audio
  }
}
let missingPhraseAudio = 0
let fixedPhraseAudio = 0
let fixedPhraseAudioB = 0
for (const s of scenes) {
  ;(s.items ?? []).forEach((it, i) => {
    const rel = `audio/phrases/${s.id}-${String(i + 1).padStart(2, '0')}.mp3`
    if (fs.existsSync(path.join(ROOT, rel))) {
      audioMap[it.kr] = rel
      fixedPhraseAudio++
      const relB = `audio/phrases-b/${s.id}-${String(i + 1).padStart(2, '0')}.mp3`
      if (fs.existsSync(path.join(ROOT, relB))) {
        audioBMap[it.kr] = relB
        fixedPhraseAudioB++
      }
    } else {
      missingPhraseAudio++
    }
  })
}
if (missingAudio) warn(`卡片音频缺失 ${missingAudio} 条（M4 前允许，发布前必须补齐）`)
if (missingPhraseAudio) warn(`场景音频缺失 ${missingPhraseAudio} 条（M4 前允许）`)

let fixedFinalAudio = 0
const finalSoundsOut = finalSounds.map((f) => {
  if (fs.existsSync(path.join(ROOT, f.audio))) {
    fixedFinalAudio++
    audioMap[f.example.kr] = f.audio
    return { ...f, audioReady: true }
  }
  warn(`7 代表音 ${f.id} 音频缺失：${f.audio}`)
  return { ...f, audioReady: false }
})

let fixedFinalWordAudio = 0
const finalWordsOut = (phonology?.final_words ?? []).map((f) => {
  if (fs.existsSync(path.join(ROOT, f.audio))) {
    fixedFinalWordAudio++
    audioMap[f.kr] = f.audio
    return { ...f, audioReady: true }
  }
  warn(`收音词 ${f.kr} 音频缺失：${f.audio}`)
  return { ...f, audioReady: false }
})

let fixedPairAudio = 0
const pairsOut = (phonology?.minimal_pairs ?? []).map((p) => {
  const a = fs.existsSync(path.join(ROOT, p.a.audio))
  const b = fs.existsSync(path.join(ROOT, p.b.audio))
  if (a) { fixedPairAudio++; audioMap[p.a.kr] = p.a.audio }
  if (b) { fixedPairAudio++; audioMap[p.b.kr] = p.b.audio }
  if (!a || !b) warn(`最小对立 ${p.id} 音频缺失`)
  return { ...p, a: { ...p.a, audioReady: a }, b: { ...p.b, audioReady: b } }
})

// 0.24.0：展示句离线音频全覆盖（句型例句 / 语体三档 / 对话 A 与选项 / 微阅读）
// 0.38.0：开源仓库默认允许缺少本地音频（MP3 不入库，新 clone 可先构建）；
// 正式打包时由 release.ps1 传入 --strict-audio，确保发布包不缺音频。
const strictAudio = process.argv.includes('--strict-audio') || process.env.H30_STRICT_AUDIO === '1'
const displayAudio = { grammarExamples: 0, register: 0, dialogue: 0, reading: 0, tori: 0, vocabExamples: 0, numbers: 0, method: 0, village: 0, total: 0, missing: 0 }
function mapDisplayAudio(text, rel, bucket) {
  displayAudio.total++
  if (fs.existsSync(path.join(ROOT, rel))) {
    audioMap[text] = rel
    displayAudio[bucket]++
  } else {
    displayAudio.missing++
    if (strictAudio) err(`展示句离线音频缺失：${rel}（${text}）`)
  }
}
for (const p of patterns) {
  ;(p.examples ?? []).forEach((ex, i) => {
    mapDisplayAudio(ex.kr, `audio/grammar/ex-${p.id}-${String(i + 1).padStart(2, '0')}.mp3`, 'grammarExamples')
  })
  if (p.register) {
    for (const key of ['formal', 'polite', 'casual']) {
      if (p.register[key]) mapDisplayAudio(p.register[key], `audio/grammar/reg-${p.id}-${key}.mp3`, 'register')
    }
  }
}
for (const id of dialogueIds) {
  const d = dialogues[id]
  ;(d.steps ?? []).forEach((st, i) => {
    const n = String(i + 1).padStart(2, '0')
    if (st.a) mapDisplayAudio(st.a, `audio/dialogue/${id}-${n}-a.mp3`, 'dialogue')
    ;(st.options ?? []).forEach((o, j) => {
      if (o.kr) mapDisplayAudio(o.kr, `audio/dialogue/${id}-${n}-o${j + 1}.mp3`, 'dialogue')
    })
  })
}
for (const s of stories) {
  ;(s.sentences ?? []).forEach((line, i) => {
    mapDisplayAudio(line.kr, `audio/reading/${s.id}-${String(i + 1).padStart(2, '0')}.mp3`, 'reading')
  })
}
// 0.35.0：分级阅读 / 活用表达 / 易混对 / 输出练习 / 短剧台词 离线音频
for (const a of toriReading) {
  ;(a.sentences ?? []).forEach((line, i) => {
    mapDisplayAudio(line.kr, `audio/reading/${a.id}-${String(i + 1).padStart(2, '0')}.mp3`, 'reading')
  })
}
for (const key of ['idioms', 'slang', 'loanwords']) {
  for (const e of toriExpr[key] ?? []) {
    mapDisplayAudio(e.kr, `audio/tori/exp-${e.id}.mp3`, 'tori')
    mapDisplayAudio(e.example_kr, `audio/tori/exp-${e.id}-ex.mp3`, 'tori')
  }
}
for (const g of toriConfusion) {
  ;(g.items ?? []).forEach((it, i) => {
    mapDisplayAudio(it.kr, `audio/tori/conf-${g.id}-${i + 1}.mp3`, 'tori')
  })
}
for (const it of toriDoubleFinal) {
  mapDisplayAudio(it.kr, `audio/tori/double-${it.kr}.mp3`, 'tori')
}
for (const it of toriStudio.oral ?? []) {
  mapDisplayAudio(it.kr, `audio/tori/studio-oral-${it.id}.mp3`, 'tori')
}
for (const it of toriStudio.retell ?? []) {
  ;(it.lines ?? []).forEach((line, i) => {
    mapDisplayAudio(line, `audio/tori/studio-retell-${it.id}-${i + 1}.mp3`, 'tori')
  })
}
for (const s of toriSkits) {
  ;(s.lines ?? []).forEach((ln, i) => {
    mapDisplayAudio(ln.kr, `audio/tori/skits-${s.id}-${i + 1}.mp3`, 'tori')
  })
}
// 0.38.1：词卡例句 / 数字与时间 / 方法课交互组合 / 新手村听辨 离线音频全覆盖
for (const [wi, w] of (words ?? []).entries()) {
  if (w?.example_kr) {
    const wid = String(w.id || `w${String(wi + 1).padStart(3, '0')}`).replace(/[^a-zA-Z0-9_-]/g, '')
    mapDisplayAudio(w.example_kr, `audio/vocab-ex/${wid}.mp3`, 'vocabExamples')
  }
}
const numBuckets = [
  ['native', nums?.native ?? []],
  ['sino', nums?.sino ?? []],
  ['tens', nums?.tens ?? []],
  ['big', nums?.big ?? []],
  ['counter', nums?.counters ?? []],
  ['time', nums?.time_words ?? []],
  ['sample', nums?.samples ?? []],
]
for (const [key, arr] of numBuckets) {
  arr.forEach((x, i) => {
    if (x?.kr) mapDisplayAudio(x.kr, `audio/numbers/${key}-${String(i + 1).padStart(2, '0')}.mp3`, 'numbers')
  })
}
if (methodFile) {
  for (const [si, s] of (methodFile.builder?.subjects ?? []).entries()) {
    for (const [oi, o] of (methodFile.builder?.objects ?? []).entries()) {
      const sentence = `${s.kr}${s.topic} ${o.kr}${o.particle} ${o.verb}`
      mapDisplayAudio(sentence, `audio/method/builder-${si + 1}-${oi + 1}.mp3`, 'method')
    }
  }
  for (const [vi, v] of (methodFile.wrapper?.verbs ?? []).entries()) {
    ;(v.forms ?? []).forEach((f, fi) => {
      mapDisplayAudio(f.form, `audio/method/wrap-${vi + 1}-${fi + 1}.mp3`, 'method')
    })
  }
  for (const [ci, c] of (methodFile.particles?.cards ?? []).entries()) {
    ;(c.examples ?? []).forEach((ex, ei) => {
      mapDisplayAudio(ex.kr, `audio/method/particle-${ci + 1}-${ei + 1}.mp3`, 'method')
    })
  }
  ;(methodFile.particles?.quiz ?? []).forEach((q, qi) => {
    mapDisplayAudio(q.sentence, `audio/method/pquiz-${qi + 1}.mp3`, 'method')
  })
  for (const [ti, tp] of (methodFile.triplets ?? []).entries()) {
    ;(tp.syllables ?? []).forEach((sy, si) => {
      mapDisplayAudio(sy, `audio/method/triplet-syl-${ti + 1}-${si + 1}.mp3`, 'method')
    })
    ;(tp.words ?? []).forEach((w, wi) => {
      mapDisplayAudio(w.kr, `audio/method/triplet-word-${ti + 1}-${wi + 1}.mp3`, 'method')
    })
  }
  ;(methodFile.spiral?.demo ?? []).forEach((d, di) => {
    mapDisplayAudio(d.written, `audio/method/spiral-${di + 1}-w.mp3`, 'method')
    mapDisplayAudio(d.pronounced, `audio/method/spiral-${di + 1}-p.mp3`, 'method')
  })
  for (const p of methodFile.packs ?? []) {
    ;(p.items ?? []).forEach((it, ii) => {
      mapDisplayAudio(it.kr, `audio/method/pack-${p.id}-${ii + 1}.mp3`, 'method')
    })
  }
  for (const [ci, c] of (methodFile.register?.cases ?? []).entries()) {
    ;(c.forms ?? []).forEach((f, fi) => {
      mapDisplayAudio(f.form, `audio/method/reg-${ci + 1}-${fi + 1}.mp3`, 'method')
    })
  }
}
for (const l of toriVillageLessons) {
  ;(l.quiz ?? []).forEach((q, qi) => {
    if (q?.say && !audioMap[q.say]) {
      mapDisplayAudio(q.say, `audio/tori/village-quiz-${l.id}-${qi + 1}.mp3`, 'village')
    }
  })
}
// 0.40.0：全阶段课程 / 模拟卷 / 汉字词 离线音频（已存在音轨的文本不重复映射）
const courseAudio = { vocab: 0, grammar: 0, dialogue: 0, reading: 0, exam: 0, hanja: 0, total: 0, missing: 0 }
function mapCourseAudio(text, rel, bucket) {
  if (!text || audioMap[text]) return
  courseAudio.total++
  if (fs.existsSync(path.join(ROOT, rel))) {
    audioMap[text] = rel
    courseAudio[bucket]++
  } else {
    courseAudio.missing++
    if (strictAudio) err(`0.40.0 离线音频缺失：${rel}（${text}）`)
    else warn(`0.40.0 离线音频缺失：${rel}（${text}）`)
  }
}
for (const u of curriculumFile?.units ?? []) {
  ;(u.vocab ?? []).forEach((v, i) => mapCourseAudio(v.kr, `audio/course/vocab-${u.id}-${i + 1}.mp3`, 'vocab'))
  ;(u.grammar ?? []).forEach((g) => mapCourseAudio(g.exampleKr, `audio/course/gram-${g.id}.mp3`, 'grammar'))
  ;(u.dialogue?.lines ?? []).forEach((l, i) => mapCourseAudio(l.kr, `audio/course/dia-${u.id}-${i + 1}.mp3`, 'dialogue'))
  ;(u.reading?.lines ?? []).forEach((l, i) => mapCourseAudio(l.kr, `audio/course/read-${u.id}-${i + 1}.mp3`, 'reading'))
}
for (const s of examFile?.sets ?? []) {
  ;(s.sections ?? []).forEach((sec) => (sec.questions ?? []).forEach((q) => {
    if (q.script) mapCourseAudio(q.script, `audio/course/exam-${s.id}-${q.id}.mp3`, 'exam')
  }))
}
for (const h of extrasFile?.hanja ?? []) {
  ;(h.examples ?? []).forEach((ex, i) => mapCourseAudio(ex, `audio/course/hanja-${h.reading}-${i + 1}.mp3`, 'hanja'))
}
for (const d of planDays ?? []) {
  const tk = d.takeaway
  if (tk?.kr) {
    if (!audioMap[tk.kr]) {
      // takeaway 音频复用了场景句/卡片音轨；缺失时按展示句严格处理
      if (strictAudio) err(`今日手账离线音频缺失：${tk.kr}`)
      else warn(`今日手账离线音频缺失：${tk.kr}`)
    }
  }
}

// ---------- 方法课校验（0.29.0）----------
const methodData = methodFile
if (!methodFile) err('method.yaml 缺失')
else {
  const art = methodFile.articulation ?? []
  const artSounds = art.flatMap((t) => t.sounds ?? [])
  if (art.length !== 3) err(`method.articulation 应为 3 支施工队，当前 ${art.length}`)
  if (artSounds.length !== 7) err(`method.articulation 应为 7 个代表音，当前 ${artSounds.length}`)
  for (const s of artSounds) {
    if (!finalSoundsOut.some((f) => f.id === s.finalId)) err(`method.articulation 代表音 ${s.letter} 的 finalId=${s.finalId} 不存在`)
  }
  const gates = methodData.gates ?? []
  if (gates.length !== 3) err(`method.gates 应为 3 关，当前 ${gates.length}`)
  for (const g of gates) {
    const qs = g.questions ?? []
    if (qs.length !== 5) err(`method.gates ${g.id} 应为 5 题，当前 ${qs.length}`)
    if (!(g.pass >= 1 && g.pass <= 5)) err(`method.gates ${g.id} pass 越界`)
    for (const [qi, q] of qs.entries()) {
      if (!Array.isArray(q.options) || q.options.length < 2) err(`method.gates ${g.id} 第 ${qi + 1} 题选项不足`)
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= (q.options?.length ?? 0)) err(`method.gates ${g.id} 第 ${qi + 1} 题 answer 越界`)
      if (!q.why || !q.prompt) err(`method.gates ${g.id} 第 ${qi + 1} 题缺少 prompt/why`)
    }
  }
  const wrap = methodData.wrapper ?? {}
  if ((wrap.verbs ?? []).length !== 8) err(`method.wrapper.verbs 应为 8 个动词，当前 ${(wrap.verbs ?? []).length}`)
  if ((wrap.endings ?? []).length !== 5) err(`method.wrapper.endings 应为 5 个词尾，当前 ${(wrap.endings ?? []).length}`)
  for (const v of wrap.verbs ?? []) {
    if ((v.forms ?? []).length !== (wrap.endings ?? []).length) err(`method.wrapper ${v.id} 的词尾数量与 endings 不一致`)
  }
  if ((methodData.builder?.subjects ?? []).length < 3) err('method.builder.subjects 不足 3 个')
  if ((methodData.builder?.objects ?? []).length !== 4) err('method.builder.objects 应为 4 个')
  if ((methodData.particles?.quiz ?? []).length !== 6) err('method.particles.quiz 应为 6 题')
  if ((methodData.triplets ?? []).length !== 7) err(`method.triplets 应为 7 组，当前 ${(methodData.triplets ?? []).length}`)
  if ((methodData.packs ?? []).length !== 4) err('method.packs 应为 4 个主题包')
  if ((methodData.packs ?? []).find((p) => p.id === 'want')?.items?.length !== 10) err('method.packs want 应为 10 句')
  if ((methodData.packs ?? []).find((p) => p.id === 'ne')?.items?.length !== 6) err('method.packs ne 应为 6 种语境')
  if ((methodData.packs ?? []).find((p) => p.id === 'du')?.items?.length !== 10) err('method.packs du 应为 10 词')
  if ((methodData.packs ?? []).find((p) => p.id === 'week')?.items?.length !== 7) err('method.packs week 应为 7 天')
  if ((methodData.register?.cases ?? []).length !== 3) err('method.register.cases 应为 3 组')
  for (const c of methodData.register?.cases ?? []) {
    if ((c.forms ?? []).length !== 3) err(`method.register ${c.id} 应有 3 个层级`)
  }
  if ((methodData.spiral?.steps ?? []).length !== 4) err('method.spiral.steps 应为 4 步')
  if ((methodData.rhythm?.checkpoints ?? []).length !== 4) err('method.rhythm.checkpoints 应为 4 个阶段')
}

// ---------- 0.40.0 全阶段课程 / 写作 / 模考 / 文化 ----------
const curriculum = { levels: [], units: [], textbooks: [], irregulars: [] }
if (curriculumFile) {
  curriculum.levels = curriculumFile.levels ?? []
  curriculum.units = curriculumFile.units ?? []
  curriculum.textbooks = curriculumFile.textbooks ?? []
  curriculum.irregulars = curriculumFile.irregulars ?? []
  if (curriculum.levels.length !== 6) err(`课程等级 ${curriculum.levels.length}，应为 6`)
  if (curriculum.units.length < 24) err(`课程单元 ${curriculum.units.length}，至少 24`)
  const uids = new Set()
  for (const u of curriculum.units) {
    if (!u.id || uids.has(u.id)) err(`课程单元 id 缺失或重复：${u.id}`)
    uids.add(u.id)
    if (!curriculum.levels.some((l) => l.id === u.level)) err(`${u.id}: level 非法（${u.level}）`)
    if (!u.title || !u.titleKr) err(`${u.id}: 缺少标题`)
    if (!Array.isArray(u.vocab) || u.vocab.length < 8) err(`${u.id}: 词汇不足 8 条`)
    if (!Array.isArray(u.grammar) || u.grammar.length < 3) err(`${u.id}: 语法不足 3 条`)
    for (const g of u.grammar ?? []) {
      if (!g.point || !g.exampleKr) err(`${u.id}: 语法缺少 point/exampleKr`)
    }
    if (!u.dialogue?.lines?.length) err(`${u.id}: 缺少对话`)
    if (!u.reading?.lines?.length) err(`${u.id}: 缺少阅读`)
    if (!u.culture?.text) err(`${u.id}: 缺少文化`
    )
    if (!Array.isArray(u.quiz) || u.quiz.length < 2) err(`${u.id}: 单元测验不足 2 题`)
    for (const qz of u.quiz ?? []) {
      if (!Array.isArray(qz.options) || qz.options.length < 2) err(`${u.id}: 测验选项不足`)
      if (!Number.isInteger(qz.answer) || qz.answer < 0 || qz.answer >= (qz.options?.length ?? 0)) err(`${u.id}: 测验 answer 越界`)
    }
  }
  if (curriculum.irregulars.length < 6) err('不规则变活表不足 6 类')
}
const writinglab = writinglabFile && Array.isArray(writinglabFile.tasks) ? writinglabFile : { tasks: [] }
if (writinglab.tasks.length < 10) err(`写作任务 ${writinglab.tasks.length}，至少 10`)
for (const w of writinglab.tasks) {
  if (!w.id || !w.title || !w.prompt) err(`写作任务缺少 id/title/prompt：${w.id ?? '?'}`)
  if (!Number.isInteger(w.minChars) || !Number.isInteger(w.maxChars) || w.minChars > w.maxChars) err(`${w.id}: 字数区间非法`)
}
const exam = examFile && Array.isArray(examFile.sets) ? examFile : { sets: [] }
if (exam.sets.length < 3) err(`模拟卷 ${exam.sets.length}，至少 3 套`)
for (const s of exam.sets) {
  if (!s.id || !s.title) err(`模拟卷缺少 id/title：${s.id ?? '?'}`)
  const qs = (s.sections ?? []).flatMap((x) => x.questions ?? [])
  if (qs.length < 10) err(`${s.id}: 题目不足 10`)
  const qids = new Set()
  for (const qq of qs) {
    if (qids.has(qq.id)) err(`${s.id}: 题目 id 重复 ${qq.id}`)
    qids.add(qq.id)
    if (!Array.isArray(qq.options) || qq.options.length < 2) err(`${qq.id}: 选项不足`)
    if (!Number.isInteger(qq.answer) || qq.answer < 0 || qq.answer >= (qq.options?.length ?? 0)) err(`${qq.id}: answer 越界`)
  }
}
const extras = extrasFile && typeof extrasFile === 'object' ? extrasFile : { culture: [], hanja: [] }
if ((extras.culture ?? []).length < 10) err('文化专题不足 10 篇')
if ((extras.hanja ?? []).length < 20) err('汉字词表不足 20 字')

// ---------- 输出 ----------
const audioFileSet = new Set()
for (const rel of Object.values(audioMap)) if (rel) audioFileSet.add(rel)
for (const rel of Object.values(audioBMap)) if (rel) audioFileSet.add(rel)
let audioBytes = 0
for (const rel of audioFileSet) {
  try { audioBytes += fs.statSync(path.join(ROOT, rel)).size } catch (e) {}
}
const bundle = {
  version: 1,
  builtAt: new Date().toISOString(),
  letters,
  numbers: nums ?? null,
  passive: { words: passiveWords },
  phonology: { rules, finalSounds: finalSoundsOut, finalWords: finalWordsOut, minimalPairs: pairsOut },
  grammar: { patterns },
  vocab: { words },
  phrases: { scenes },
  plan: { weeks: planWeeks, days: planDays },
  tongue: { items: twistersOut },
  dialogue: dialogues,
  reading: { stories },
  extension: { weeks: extWeeks },
  method: methodData ?? null,
  tori: toriOut,
  curriculum,
  writinglab,
  exam,
  extras,
  cards,
  audioMap,
  audioBMap,
  indices: {
    decks: [...new Set(cards.map((c) => c.deck))],
    scenes: scenes.map((s) => s.id),
    days: [...new Set(cards.map((c) => c.day).filter(Boolean))].sort((a, b) => a - b)
  },
  stats: {
    letters: letters.length,
    rules: rules.length,
    patterns: patterns.length,
    words: words.length,
    passive: passiveWords.length,
    phrases: scenes.reduce((n, s) => n + (s.items?.length ?? 0), 0),
    planDays: planDays.length,
    audio: fixedCardAudio + fixedPhraseAudio + fixedFinalAudio + fixedFinalWordAudio + fixedPairAudio + fixedExampleAudio + Object.keys(audioBMap).length + tongueAudioReady + displayAudio.total + courseAudio.total,
    cardAudio: fixedCardAudio,
    phraseAudio: fixedPhraseAudio,
    finalAudio: fixedFinalAudio,
    finalWordAudio: fixedFinalWordAudio,
    pairAudio: fixedPairAudio,
    exampleAudio: fixedExampleAudio,
    tongueAudio: tongueAudioReady,
    letterAudioB: Object.keys(audioBMap).length - fixedPhraseAudioB,
    phraseAudioB: fixedPhraseAudioB,
    grammarExamplesAudio: displayAudio.grammarExamples,
    registerAudio: displayAudio.register,
    dialogueAudio: displayAudio.dialogue,
    readingAudio: displayAudio.reading,
    toriAudio: displayAudio.tori,
    vocabExamplesAudio: displayAudio.vocabExamples,
    numbersAudio: displayAudio.numbers,
    methodAudio: displayAudio.method,
    villageAudio: displayAudio.village,
    courseAudio: courseAudio.total,
    courseAudioBySection: { vocab: courseAudio.vocab, grammar: courseAudio.grammar, dialogue: courseAudio.dialogue, reading: courseAudio.reading, exam: courseAudio.exam, hanja: courseAudio.hanja },
    displayAudio: displayAudio.total,
    courseUnits: curriculum.units.length,
    courseGrammar: curriculum.units.reduce((n, u) => n + (u.grammar?.length ?? 0), 0),
    courseVocab: curriculum.units.reduce((n, u) => n + (u.vocab?.length ?? 0), 0),
    writingTasks: writinglab.tasks.length,
    examQuestions: exam.sets.reduce((n, s) => n + (s.sections ?? []).reduce((m, x) => m + (x.questions?.length ?? 0), 0), 0),
    audioFiles: audioFileSet.size,
    audioBytes,
    cards: cards.length
  }
}

const report = [
  `字母 ${bundle.stats.letters}/40  音变规则 ${bundle.stats.rules}/7  例词 ${rules.reduce((n, r) => n + (r.examples?.length ?? 0), 0)}/32  最小对立 ${pairsOut.length}/15`,
  `句型 ${bundle.stats.patterns}/48  主动词 ${bundle.stats.words}/260  只读词 ${bundle.stats.passive}/200  句 ${bundle.stats.phrases}/230  场景 ${scenes.length}/20`,
  `计划 ${bundle.stats.planDays}/30  卡片 ${bundle.stats.cards}/387  音频 ${bundle.stats.audio} 条（卡 ${bundle.stats.cardAudio} + 句 ${bundle.stats.phraseAudio} + 收音 ${bundle.stats.finalAudio} + 收音词 ${bundle.stats.finalWordAudio} + 对立 ${bundle.stats.pairAudio} + 例词 ${bundle.stats.exampleAudio} + 字母B音 ${bundle.stats.letterAudioB} + 句B音 ${bundle.stats.phraseAudioB} + 句型例句 ${bundle.stats.grammarExamplesAudio} + 语体 ${bundle.stats.registerAudio} + 对话 ${bundle.stats.dialogueAudio} + 阅读 ${bundle.stats.readingAudio} + 词卡例句 ${bundle.stats.vocabExamplesAudio} + 数字 ${bundle.stats.numbersAudio} + 方法课 ${bundle.stats.methodAudio} + 新手村 ${bundle.stats.villageAudio}；展示句缺失 ${displayAudio.missing}）`,
  `对话 ${dialogueIds.length} 场景 × ${dialogueIds.length ? dialogues[dialogueIds[0]].steps.length : 0} 轮  微阅读 ${stories.length} 篇/${stories.reduce((n, s) => n + (s.sentences?.length ?? 0), 0)} 句  延展 ${extWeeks.length} 周`,
  `0.35.0 补齐内容：新手村 ${toriVillageLessons.length} 课 + 易混对 ${toriConfusion.length} 组 + 语法章节 ${toriGrammarChapters.length} 章/练习 ${toriGrammarLab.length} 题 + 主题词包 ${toriPacks.length} 个 + 活用表达 ${(toriExpr.idioms ?? []).length + (toriExpr.slang ?? []).length + (toriExpr.loanwords ?? []).length} 条 + 分级阅读 ${toriReading.length} 篇/${toriReading.reduce((n, a) => n + (a.sentences?.length ?? 0), 0)} 句 + 短剧 ${toriSkits.length} 段（tori 音频 ${displayAudio.tori} 条）`,
  `0.40.0 全阶段内容：等级 ${curriculumFile?.levels?.length ?? 0} 级 · 课程单元 ${curriculumFile?.units?.length ?? 0} 个 · 新增语法 ${(curriculumFile?.units ?? []).reduce((n, u) => n + (u.grammar?.length ?? 0), 0)} 条 · 单元词 ${(curriculumFile?.units ?? []).reduce((n, u) => n + (u.vocab?.length ?? 0), 0)} 个 · 教材对标 ${curriculumFile?.textbooks?.length ?? 0} 套 · 写作任务 ${writinglabFile?.tasks?.length ?? 0} 个 · 模考 ${examFile?.sets?.length ?? 0} 套/${bundle.stats.examQuestions} 题 · 文化 ${(extrasFile?.culture ?? []).length} 篇 · 汉字词 ${(extrasFile?.hanja ?? []).length} 字 · 不规则变活 ${curriculumFile?.irregulars?.length ?? 0} 类 · 课程音频 ${courseAudio.total} 条（缺失 ${courseAudio.missing}）`,
  `离线音频文件 ${bundle.stats.audioFiles} 个 / ${(bundle.stats.audioBytes / 1048576).toFixed(1)} MB（随包内置）`,
  `方法课 ${methodData ? '10 个模块' : '缺失'}：发音三队 7 代表音 · 三关 15 题 · 包装纸 8 动词 × 5 词尾 · 助词 6 题 · 易混音 7 组 · 句型包 4 个`
]
console.log('— 构建报告 —')
report.forEach((l) => console.log(l))

if (warnings.length) {
  console.log(`\n警告 (${warnings.length})`)
  warnings.slice(0, 20).forEach((w) => console.log(`  ! ${w}`))
  if (warnings.length > 20) console.log(`  … 另有 ${warnings.length - 20} 条`)
}
if (errors.length) {
  console.error(`\n错误 (${errors.length})`)
  errors.slice(0, 30).forEach((e) => console.error(`  ✗ ${e}`))
  if (errors.length > 30) console.error(`  … 另有 ${errors.length - 30} 条`)
  process.exit(1)
}

if (CHECK_ONLY) {
  console.log('\n校验通过（未写出文件）')
  process.exit(0)
}

fs.mkdirSync(DATA, { recursive: true })
const out = path.join(DATA, 'content.bundle.json')
fs.writeFileSync(out, JSON.stringify(bundle, null, 2), 'utf8')
fs.writeFileSync(
  path.join(DATA, 'schema.snapshot.json'),
  JSON.stringify(
    {
      version: bundle.version,
      letters: Object.keys(letters[0] ?? {}),
      rule: Object.keys(rules[0] ?? {}),
      pattern: Object.keys(patterns[0] ?? {}),
      word: Object.keys(words[0] ?? {}),
      planDay: Object.keys(planDays[0] ?? {}),
      tongue: Object.keys(twisters[0] ?? {}),
      card: Object.keys(cards[0] ?? {})
    },
    null,
    2
  ),
  'utf8'
)
console.log(`\n写出 ${path.relative(ROOT, out)}（${(fs.statSync(out).size / 1024).toFixed(1)} KB）`)
