#!/usr/bin/env node
// 生成 tools/record-letters.html：把 40 个字母（含「读什么」示例）嵌进独立录制页，
// 保证双击就能用，不需要 fetch 本地 JSON。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const bundle = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'content.bundle.json'), 'utf8'))
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'audio', 'manifest.json'), 'utf8'))

const textById = {}
for (const it of manifest.items || []) {
  const m = /^a-(.+)$/.exec(it.key || '')
  if (m && !textById[m[1]]) textById[m[1]] = it.text
}
const letters = (bundle.letters || []).map((l) => {
  const raw = textById[l.id] || l.id
  const say = raw.replace(/\.\s*/g, '，').replace(/，$/, '').trim()
  return { id: l.id, kind: l.kind, roman: l.romanization || '', say }
})

if (letters.length !== 40) {
  console.error(`字母数量 ${letters.length}，应为 40`)
  process.exit(1)
}

const tpl = fs.readFileSync(path.join(ROOT, 'tools', 'record-letters.template.html'), 'utf8')
const out = tpl.replace('/*__LETTERS__*/[]', JSON.stringify(letters, null, 1))
fs.writeFileSync(path.join(ROOT, 'tools', 'record-letters.html'), out)
console.log(`写出 tools/record-letters.html（${letters.length} 个字母，${Math.round(Buffer.byteLength(out) / 1024)} KB）`)
