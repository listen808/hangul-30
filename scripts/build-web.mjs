#!/usr/bin/env node
// 把 data/content.bundle.json、styles.css、app.js 内联成一个可双击打开的 index.html。
// 目的：file:// 下不能 fetch 本地 JSON，Web 内核必须先自包含，之后 Tauri / Capacitor 直接复用。

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const WEB = path.join(ROOT, 'app', 'web')
const BUNDLE = path.join(ROOT, 'data', 'content.bundle.json')
const AUDIO = path.join(ROOT, 'audio')
const WEB_AUDIO = path.join(WEB, 'audio')

if (!fs.existsSync(BUNDLE)) {
  console.error('缺少 data/content.bundle.json，请先运行 node scripts/build.mjs')
  process.exit(1)
}

const template = fs.readFileSync(path.join(WEB, 'index.template.html'), 'utf8')
const css = fs.readFileSync(path.join(WEB, 'styles.css'), 'utf8')
const app = fs.readFileSync(path.join(WEB, 'app.js'), 'utf8')
const fontB64 = fs.readFileSync(path.join(WEB, 'fonts', 'NotoSerifKR-h30.woff2')).toString('base64')
const faviconB64 = fs.readFileSync(path.join(WEB, 'favicon.svg')).toString('base64')
if (!template.includes('__FAVICON_B64__')) {
  console.error('index.template.html 缺少 favicon 占位符 __FAVICON_B64__')
  process.exit(1)
}
if (!css.includes('__H30_FONT_B64__')) {
  console.error('styles.css 缺少字体占位符 __H30_FONT_B64__')
  process.exit(1)
}
const fsrs = fs.readFileSync(path.join(ROOT, 'node_modules', 'ts-fsrs', 'dist', 'index.umd.js'), 'utf8')
  .replace(/<\/script/gi, '<\\/script')
const sqljs = fs.readFileSync(path.join(ROOT, 'node_modules', 'sql.js', 'dist', 'sql-wasm.js'), 'utf8')
  .replace(/<\/script/gi, '<\\/script')
const sqlwasm = fs.readFileSync(path.join(ROOT, 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm')).toString('base64')
const tip = fs.readFileSync(path.join(WEB, 'tip-layer.js'), 'utf8')
const bundle = JSON.parse(fs.readFileSync(BUNDLE, 'utf8'))

const json = JSON.stringify(bundle)
  .replace(/</g, '\\u003c')
  .replace(/\u2028/g, '\\u2028')
  .replace(/\u2029/g, '\\u2029')

function inject(text, marker, value) {
  return text.split(marker).join(value)
}

let out = inject(template, '/*__CSS__*/', css.replace('__H30_FONT_B64__', fontB64))
out = inject(out, '__FAVICON_B64__', faviconB64)
out = inject(out, '/*__CONTENT__*/', json)
out = inject(out, '/*__FSRS__*/', fsrs)
out = inject(out, '/*__SQLJS__*/', sqljs)
out = inject(out, '/*__SQLJSWASM__*/', sqlwasm)
out = inject(out, '/*__TIP__*/', tip)
out = inject(out, '/*__APP__*/', app)

const target = path.join(WEB, 'index.html')

fs.rmSync(WEB_AUDIO, { recursive: true, force: true })
for (const entry of fs.readdirSync(AUDIO, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue
  fs.cpSync(path.join(AUDIO, entry.name), path.join(WEB_AUDIO, entry.name), { recursive: true })
}
if (fs.existsSync(path.join(AUDIO, 'manifest.json'))) {
  fs.mkdirSync(WEB_AUDIO, { recursive: true })
  fs.cpSync(path.join(AUDIO, 'manifest.json'), path.join(WEB_AUDIO, 'manifest.json'))
}

fs.writeFileSync(target, out, 'utf8')

const kb = Math.round(Buffer.byteLength(out) / 1024)
console.log(`— Web 内核 —
内联内容 ${bundle.cards.length} 卡 / ${bundle.phrases.scenes.reduce((n, s) => n + s.items.length, 0)} 句
写出 ${path.relative(ROOT, target)}（${kb} KB，可离线双击打开）`)
