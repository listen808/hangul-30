#!/usr/bin/env node
// 导入录制台导出的 letter-voice.json：写到 audio/letters-human/<字母>.wav，
// 构建（scripts/build.mjs）会优先用这些真人录音，替换 40 条 TTS 占位。
// 用法：node scripts/import-letter-audio.mjs letter-voice.json
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = process.argv[2]
if (!src) {
  console.error('用法：node scripts/import-letter-audio.mjs letter-voice.json')
  process.exit(1)
}
const payload = JSON.parse(fs.readFileSync(src, 'utf8'))
if (payload.tool !== 'hangul30-letter-voice') {
  console.error('不是录制台导出的文件（tool 字段不符）')
  process.exit(1)
}
const letters = payload.letters || {}
const outDir = path.join(ROOT, 'audio', 'letters-human')
fs.mkdirSync(outDir, { recursive: true })

let written = 0
const ids = []
for (const [id, dataUrl] of Object.entries(letters)) {
  const m = /^data:audio\/wav;base64,(.+)$/.exec(String(dataUrl))
  if (!m) { console.warn(`跳过 ${id}：不是 WAV data URL`); continue }
  fs.writeFileSync(path.join(outDir, `${id}.wav`), Buffer.from(m[1], 'base64'))
  ids.push(id)
  written++
}
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify({
  source: 'record-letters.html',
  importedAt: new Date().toISOString(),
  letters: ids
}, null, 1) + '\n')

console.log(`写入 ${written} 条到 audio/letters-human/，缺 ${40 - written} 条`)
if (written < 40) console.log('缺的字母仍会用 TTS 占位；补齐后再跑一次导入与构建。')
