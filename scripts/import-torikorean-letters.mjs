#!/usr/bin/env node
// 从 torikorean（兔莉韩语）公开的 40 音静态音档补全 hangul-30 的 40 条字母音：
//   21 元音 → /audio/phonetics/v-01..v-21.mp3（读字母本身：아 야 어 …）
//   19 辅音 → /audio/phonetics/c-01..c-19.mp3（读字母名称：기역 니은 …）
// 写到 audio/letters-human/<字母>.mp3；scripts/build.mjs 会自动优先用这些文件
// （card.answer.audio_source = 'human'，audioMap[字母] 指向 letters-human）。
//
// 用途限定：仅限个人非商用学习。音频版权归 torikorean 作者所有，站点未给开源/商用许可；
// .gitignore 已忽略 *.mp3，这些文件不会进仓库。若要对外分发，请先取得作者授权或改用自录。
//
// 用法：
//   node scripts/import-torikorean-letters.mjs           # 缺的才下，已存在跳过
//   node scripts/import-torikorean-letters.mjs --force   # 全部重下
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = path.join(ROOT, 'audio', 'letters-human')
const BASE = 'https://torikorean.com/audio/phonetics/'
const FORCE = process.argv.includes('--force')

// [hangul-30 字母 id, torikorean 文件, 该文件读的音, kind]
const MAP = [
  ['ㄱ', 'c-01.mp3', '기역', 'consonant'],
  ['ㄴ', 'c-02.mp3', '니은', 'consonant'],
  ['ㄷ', 'c-03.mp3', '디귿', 'consonant'],
  ['ㄹ', 'c-04.mp3', '리을', 'consonant'],
  ['ㅁ', 'c-05.mp3', '미음', 'consonant'],
  ['ㅂ', 'c-06.mp3', '비읍', 'consonant'],
  ['ㅅ', 'c-07.mp3', '시옷', 'consonant'],
  ['ㅇ', 'c-08.mp3', '이응', 'consonant'],
  ['ㅈ', 'c-09.mp3', '지읒', 'consonant'],
  ['ㅊ', 'c-10.mp3', '치읓', 'consonant'],
  ['ㅋ', 'c-11.mp3', '키읔', 'consonant'],
  ['ㅌ', 'c-12.mp3', '티읕', 'consonant'],
  ['ㅍ', 'c-13.mp3', '피읖', 'consonant'],
  ['ㅎ', 'c-14.mp3', '히읗', 'consonant'],
  ['ㄲ', 'c-15.mp3', '쌍기역', 'consonant'],
  ['ㄸ', 'c-16.mp3', '쌍디귿', 'consonant'],
  ['ㅃ', 'c-17.mp3', '쌍비읍', 'consonant'],
  ['ㅆ', 'c-18.mp3', '쌍시옷', 'consonant'],
  ['ㅉ', 'c-19.mp3', '쌍지읒', 'consonant'],
  ['ㅏ', 'v-01.mp3', '아', 'vowel'],
  ['ㅑ', 'v-02.mp3', '야', 'vowel'],
  ['ㅓ', 'v-03.mp3', '어', 'vowel'],
  ['ㅕ', 'v-04.mp3', '여', 'vowel'],
  ['ㅗ', 'v-05.mp3', '오', 'vowel'],
  ['ㅛ', 'v-06.mp3', '요', 'vowel'],
  ['ㅜ', 'v-07.mp3', '우', 'vowel'],
  ['ㅠ', 'v-08.mp3', '유', 'vowel'],
  ['ㅡ', 'v-09.mp3', '으', 'vowel'],
  ['ㅣ', 'v-10.mp3', '이', 'vowel'],
  ['ㅐ', 'v-11.mp3', '애', 'vowel'],
  ['ㅒ', 'v-12.mp3', '얘', 'vowel'],
  ['ㅔ', 'v-13.mp3', '에', 'vowel'],
  ['ㅖ', 'v-14.mp3', '예', 'vowel'],
  ['ㅘ', 'v-15.mp3', '와', 'vowel'],
  ['ㅙ', 'v-16.mp3', '왜', 'vowel'],
  ['ㅚ', 'v-17.mp3', '외', 'vowel'],
  ['ㅝ', 'v-18.mp3', '워', 'vowel'],
  ['ㅞ', 'v-19.mp3', '웨', 'vowel'],
  ['ㅟ', 'v-20.mp3', '위', 'vowel'],
  ['ㅢ', 'v-21.mp3', '의', 'vowel']
]

function looksLikeMp3(buf) {
  if (!buf || buf.length < 4) return false
  if (buf.subarray(0, 3).toString('latin1') === 'ID3') return true
  return buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0
}

async function fetchOne(name) {
  const url = BASE + name
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0', Referer: 'https://torikorean.com/phonetics' } })
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`)
  const buf = Buffer.from(await res.arrayBuffer())
  if (!looksLikeMp3(buf)) throw new Error(`${url} 不像 MP3（${buf.length} B）`)
  return buf
}

fs.mkdirSync(OUT_DIR, { recursive: true })
let downloaded = 0
let skipped = 0
const entries = []
for (const [id, file, say, kind] of MAP) {
  const target = path.join(OUT_DIR, `${id}.mp3`)
  let buf = null
  if (!FORCE && fs.existsSync(target) && fs.statSync(target).size > 512) {
    buf = fs.readFileSync(target)
    skipped++
  } else {
    buf = await fetchOne(file)
    fs.writeFileSync(target, buf)
    downloaded++
    process.stdout.write(`↓ ${id} ← ${file} (${say}, ${buf.length} B)\n`)
  }
  entries.push({ id, file, say, kind, url: BASE + file, bytes: buf.length })
}

fs.writeFileSync(
  path.join(OUT_DIR, 'manifest.json'),
  JSON.stringify(
    {
      source: 'torikorean.com/audio/phonetics（兔莉韩语 40 音静态音档）',
      baseUrl: BASE,
      importedAt: new Date().toISOString(),
      count: entries.length,
      license: '音频版权归 torikorean 作者所有；仅限个人非商用学习，勿再分发。对外分发前请换自录（tools/record-letters.html）或取得作者授权。',
      note: '19 辅音读字母名称（기역…），21 元音读字母本身（아…）；不含例字，例字走 audio/letter-examples。',
      letters: entries
    },
    null,
    2
  ) + '\n'
)

console.log(`完成：下载 ${downloaded} 条，跳过 ${skipped} 条；共 ${entries.length}/40 条 → audio/letters-human/`)
if (entries.length !== 40) {
  console.error(`预期 40 条，实际 ${entries.length} 条`)
  process.exit(1)
}