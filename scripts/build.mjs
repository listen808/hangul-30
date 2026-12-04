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
  phonologyRules: 4,
  phonologyExamples: 20,
  finalSounds: 7,
  grammar: 30,
  vocab: 170,
  phrases: 150,
  cards: 260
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
const cardsFile = readYaml('cards.yaml') // 可选：手写补充卡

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
  }
  const c = letters.filter((l) => l.kind === 'consonant').length
  const v = letters.filter((l) => l.kind === 'vowel').length
  if (c !== 19) err(`辅音数量 ${c}，应为 19`)
  if (v !== 21) err(`元音数量 ${v}，应为 21`)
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
  if (byDay(8, 14) !== 84) err(`W2 词量 ${byDay(8, 14)}，应为 84`)
  if (byDay(15, 21) !== 56) err(`W3 词量 ${byDay(15, 21)}，应为 56`)
  if (byDay(22, 29) !== 30) err(`W4 词量 ${byDay(22, 29)}，应为 30`)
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
}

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

// ---------- 派生卡片 ----------
const cards = []
let consonantIndex = -1
let vowelIndex = -1
for (const l of letters) {
  let day
  if (l.kind === 'consonant') {
    day = 1 + Math.floor(++consonantIndex / 5)
  } else {
    vowelIndex++
    day = 2 + (vowelIndex < 5 ? 0 : vowelIndex < 10 ? 1 : vowelIndex < 15 ? 2 : 3)
  }
  cards.push({
    id: `a-${l.id}`,
    deck: 'hangul.letters',
    prompt: l.id,
    answer: { zh: `${l.class} / 代表音 ${l.final_sound ?? '-'}`, examples: l.examples ?? [] },
    audio: `audio/letters/${l.id}.mp3`,
    day
  })
}
let phonologyIndex = 0
for (const r of rules) {
  ;(r.examples ?? []).forEach((ex, i) => {
    const day = 6 + Math.floor(phonologyIndex / 10)
    phonologyIndex++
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
for (const c of cards) {
  if (cardIds.has(c.id)) err(`卡片 id 重复：${c.id}`)
  cardIds.add(c.id)
  if (!Number.isInteger(c.day) || c.day < 1 || c.day > 30) err(`卡片 ${c.id}: day 非法（${c.day}）`)
  if (/[a-zA-Z]/.test(c.prompt ?? '')) err(`卡片 ${c.id}: prompt 含拉丁字母`)
  if (cardPrompts.has(c.prompt)) {
    warn(`同一正面出现两次：${c.prompt}（${cardPrompts.get(c.prompt)} / ${c.id}），确认是否要合并`)
  } else {
    cardPrompts.set(c.prompt, c.id)
  }
}
if (cards.length !== BUDGET.cards) {
  warn(`卡片总数 ${cards.length}，目标 ${BUDGET.cards}（M1 完成时需补齐）`)
}

// ---------- 音频 ----------
let missingAudio = 0
let fixedCardAudio = 0
const audioMap = {}
const audioBMap = {}
for (const l of letters) {
  const rel = `audio/letters-b/${l.id}.mp3`
  if (fs.existsSync(path.join(ROOT, rel))) audioBMap[l.id] = rel
}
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

// ---------- 输出 ----------
const bundle = {
  version: 1,
  builtAt: new Date().toISOString(),
  letters,
  phonology: { rules, finalSounds: finalSoundsOut },
  grammar: { patterns },
  vocab: { words },
  phrases: { scenes },
  plan: { weeks: planWeeks, days: planDays },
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
    phrases: scenes.reduce((n, s) => n + (s.items?.length ?? 0), 0),
    planDays: planDays.length,
    audio: fixedCardAudio + fixedPhraseAudio + fixedFinalAudio + Object.keys(audioBMap).length,
    cardAudio: fixedCardAudio,
    phraseAudio: fixedPhraseAudio,
    finalAudio: fixedFinalAudio,
    letterAudioB: Object.keys(audioBMap).length - fixedPhraseAudioB,
    phraseAudioB: fixedPhraseAudioB,
    cards: cards.length
  }
}

const report = [
  `字母 ${bundle.stats.letters}/40  音变规则 ${bundle.stats.rules}/4  例词 ${rules.reduce((n, r) => n + (r.examples?.length ?? 0), 0)}/20`,
  `句型 ${bundle.stats.patterns}/30  词 ${bundle.stats.words}/170  句 ${bundle.stats.phrases}/150`,
  `计划 ${bundle.stats.planDays}/30  卡片 ${bundle.stats.cards}/260  音频 ${bundle.stats.audio} 条（卡 ${bundle.stats.cardAudio} + 句 ${bundle.stats.phraseAudio} + 收音 ${bundle.stats.finalAudio} + 字母B音 ${bundle.stats.letterAudioB} + 句B音 ${bundle.stats.phraseAudioB}；缺失 ${missingAudio}）`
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
      card: Object.keys(cards[0] ?? {})
    },
    null,
    2
  ),
  'utf8'
)
console.log(`\n写出 ${path.relative(ROOT, out)}（${(fs.statSync(out).size / 1024).toFixed(1)} KB）`)
