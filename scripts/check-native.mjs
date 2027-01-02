#!/usr/bin/env node
/**
 * check-native.mjs —— "原生感"扫描（去原生化口径的机器部分）  v2
 *
 * 目的：找出界面里仍由浏览器 / 操作系统默认外观负责的部分。
 * 判据分三类：
 *   A 原生控件：select / file / date / color / range / number / checkbox / radio /
 *              progress / meter / datalist / details / dialog
 *   B 原生反馈：alert / confirm / prompt、title 属性当 tooltip
 *   C 原生渲染：系统字体栈直出、默认滚动条、默认焦点框、默认选中色、自动填充黄底
 *
 * v2 相对 v1 的三处修正（v1 报 955 处，其中大半是误报，报数不可用于验收）：
 *   1. 先按语言把注释抹成等长空格再匹配 —— 注释里写 "<select>" 是在解释为什么不用它；
 *   2. 认 `data-native-hidden` —— 保留原生控件当值容器（隐藏的 input[type=file]、
 *      被自绘下拉接管的 select）必须在标签上标这个属性，扫描器据此算"已接管"；
 *   3. 认整仓级接管 —— 勾选/数字/折叠/弹窗/title 只要有全局自绘规则，全仓算"已接管"，
 *      不再逐元素报。测试文件、i18n 词条、导出模板（生成给别人打开的 HTML）整体跳过。
 *
 * 用法：
 *   node scripts/check-native.mjs [--root=E:\WorkSpace\Github] [--json=out.json] [--repo=citebase]
 * 退出码：默认 0（审计器）；要当门禁用 --gate=N，P0/P1 剩余命中超过 N 处即 exit 1
 * （v2.2 起 gate 只数 P0/P1；P2 提示级随报告打印、不阻断）。
 * 各仓 scripts/check-native.mjs 是本文件的下放副本（P1-6）：ROOT 默认取脚本上级目录，
 * REPOS 收成单仓条目，用法 `node scripts/check-native.mjs --gate=0`。
 *
 * 注意：统计的是"声明处"，不是"渲染结果"。一个 <select> 只靠 CSS 换皮不算接管，
 * 因为展开的选项面板仍由系统绘制 —— 这正是 hangul-30 换自绘下拉的原因。
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, dirname, extname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const args = Object.fromEntries(
  process.argv.slice(2).map(a => {
    const m = a.match(/^--([^=]+)(?:=(.*))?$/)
    return m ? [m[1], m[2] ?? true] : [a, true]
  })
)

const ROOT = args.root || join(dirname(fileURLToPath(import.meta.url)), '..')
const ONLY = args.repo || null
const GATE = args.gate ? Number(args.gate) : null

const REPOS = [
  { name: 'hangul-30', dir: 'app/web', extra: ['app/index.html'] },
]

const EXTS = new Set(['.vue', '.svelte', '.html', '.css', '.scss', '.js', '.mjs', '.ts', '.jsx', '.tsx', '.py'])
const SKIP = new Set([
  'node_modules', 'dist', 'dist-offline', 'dev-dist', 'build', 'target', '.git', 'coverage',
  '.artifacts', '.oil-ui', '.playwright-cli', 'vendor', 'xterm', '__screenshots__', '.ruff_cache',
  '.migrate', '.venv', 'venv', 'test', 'tests', 'e2e', '__tests__', 'android',
])
const SKIP_FILE = /(\.min\.(js|css)|\.map|package-lock\.json|src[/\\]vendor|third[_-]?party|check-native\.mjs)/i
/** 整体跳过：测试与词条里的 alert( 是在造用例/写文案；导出模板里的弹窗是给最终读者看的另一个页面 */
const SKIP_PATH = /(\.test\.|\.spec\.|__tests__|[/\\]locales?[/\\]|[/\\]i18n[/\\]|lib[/\\]export\.js$|[/\\]index\.html$\.bak)/i

/* 规则表 */
const RULES = [
  { id: 'select', level: 'P0', re: /<select[\s>]/g, label: '原生 <select>（弹层由系统绘制）' },
  { id: 'file', level: 'P0', re: /<input[^>]*type\s*=\s*["']?file\b/gi, label: '原生文件选择器' },
  { id: 'date', level: 'P0', re: /<input[^>]*type\s*=\s*["']?(date|time|month|week|datetime-local)\b/gi, label: '原生日期/时间控件' },
  { id: 'color', level: 'P1', re: /<input[^>]*type\s*=\s*["']?color\b/gi, label: '原生取色器' },
  { id: 'range', level: 'P1', re: /<input[^>]*type\s*=\s*["']?range\b/gi, label: '原生滑块轨道' },
  { id: 'number', level: 'P2', re: /<input[^>]*type\s*=\s*["']?number\b/gi, label: '原生数字微调箭头' },
  { id: 'checkbox', level: 'P1', re: /<input[^>]*type\s*=\s*["']?(checkbox|radio)\b/gi, label: '原生勾选/单选（需自绘）' },
  { id: 'progress', level: 'P1', re: /<(progress|meter)[\s>]/g, label: '原生进度/刻度条' },
  { id: 'datalist', level: 'P1', re: /<datalist[\s>]/g, label: '原生 datalist 补全弹层' },
  { id: 'details', level: 'P1', re: /<details[\s>]/g, label: '原生 <details> 三角' },
  { id: 'dialog', level: 'P1', re: /<dialog[\s>]/g, label: '原生 <dialog> 背板/居中' },
  { id: 'alert', level: 'P0', re: /(?<![\w.$])(?:window\.)?(alert|confirm|prompt)\s*\(/g, label: '系统弹窗 alert/confirm/prompt', skipExt: ['.py', '.go'] },
  { id: 'sdialog', level: 'P1', re: /(showOpenFilePicker|showSaveFilePicker|showDirectoryPicker|requestFullscreen|webkitRequestFullscreen)\s*\(/g, label: '系统级文件/全屏对话框' },
  { id: 'title-tip', level: 'P2', re: /(?<![:\w-])title="[^"{]/g, label: 'title 属性当提示（原生 tooltip）', skipExt: ['.py', '.go'] },
  { id: 'tip-layer', level: 'P1', re: /data-tip|TipLayer|installTip|__tipLayerInstalled/g, label: '自绘提示层（命中=已接管）', invert: true },
  { id: 'accent-only', level: 'P1', re: /accent-color\s*:/g, label: '只染色未自绘（原生形状仍在）' },
  { id: 'custom-select', level: 'P1', re: /role="listbox"|aria-haspopup="listbox"|pick-list/g, label: '自绘下拉（命中=已接管）', invert: true },
  { id: 'details-marker', level: 'P1', re: /details-marker|\blist-style\s*:\s*none/g, label: '隐藏原生三角（命中=已接管）', invert: true },
  { id: 'scrollbar', level: 'P1', re: /::-webkit-scrollbar|scrollbar-width\s*:|scrollbar-color\s*:/g, label: '自绘滚动条（命中=已接管）', invert: true },
  { id: 'focus-visible', level: 'P1', re: /:focus-visible|:focus-within/g, label: '焦点样式（命中=已接管）', invert: true },
  { id: 'outline-none', level: 'P0', re: /outline\s*:\s*(none|0)\b/g, label: 'outline 清零（须有替代焦点）' },
  { id: 'selection', level: 'P2', re: /::selection/g, label: '自绘选中色（命中=已接管）', invert: true },
  { id: 'autofill', level: 'P1', re: /-webkit-autofill|:autofill/g, label: '自动填充黄底（命中=已接管）', invert: true },
  { id: 'sysfont', level: 'P2', re: /font-family\s*:[^;{}]*(system-ui|-apple-system|BlinkMacSystemFont|Segoe UI|Microsoft YaHei|PingFang SC|Helvetica Neue|Arial|Roboto|sans-serif)/gi, label: '系统字体栈（中文无自带字体时的正确选择，仅当同屏>3 套才需处理）' },
  { id: 'appearance', level: 'P2', re: /(?:-webkit-|-moz-)?appearance\s*:\s*(auto|menulist|button|checkbox|radio|listbox)/g, label: '显式声明原生外观' },
  { id: 'appearance-none', level: 'P1', re: /(?:-webkit-)?appearance\s*:\s*none/g, label: '已剥原生外观（命中=已接管）', invert: true },
]

/** 元素型规则：命中后看标签本身，带 data-native-hidden 即"保留当值容器" */
const ELEMENT_RULES = new Set(['select', 'file', 'date', 'color', 'range', 'checkbox', 'dialog', 'datalist'])

function walk(dir, out, depth = 0) {
  if (depth > 12) return
  let st
  try { st = statSync(dir) } catch { return }
  // extra 里可能直接给的是文件（如 web/index.html），不是目录
  if (st.isFile()) { if (EXTS.has(extname(dir)) && !SKIP_FILE.test(dir)) out.push(dir); return }
  let entries
  try { entries = readdirSync(dir) } catch { return }
  for (const name of entries) {
    if (SKIP.has(name)) continue
    const fp = join(dir, name)
    let st
    try { st = statSync(fp) } catch { continue }
    if (st.isDirectory()) walk(fp, out, depth + 1)
    else if (EXTS.has(extname(name)) && !SKIP_FILE.test(fp)) out.push(fp)
  }
}

const blank = s => s.replace(/[^\n]/g, ' ')

/** 把注释抹成等长空格：偏移量与行号保持不变，样本仍从原文切 */
function maskComments(text, ext) {
  let out = text
  if (ext === '.css' || ext === '.scss') {
    return out.replace(/\/\*[\s\S]*?\*\//g, m => blank(m))
  }
  if (ext === '.html') {
    out = out.replace(/<!--[\s\S]*?-->/g, m => blank(m))
    out = out.replace(/(^|[^A-Za-z0-9_$"'`\\/])\/\*[\s\S]*?\*\//g, (m, p1) => p1 + blank(m.slice(p1.length)))
    return out
  }
  // js / ts / vue / svelte：块注释 + 行注释（`://` 里的 // 不算）
  // 块注释的 /* 前面不能是标识符字符/引号/斜杠 —— 否则 `accept="image/*"` 这类字符串
  // 会被当成注释开头，把后面整段（含 data-native-hidden）误抹掉（v2.1 修误报）
  out = out.replace(/(^|[^A-Za-z0-9_$"'`\\/])\/\*[\s\S]*?\*\//g, (m, p1) => p1 + blank(m.slice(p1.length)))
  out = out.replace(/(^|[^:\\])\/\/[^\n]*/g, (m, p1) => p1 + blank(m.slice(p1.length)))
  return out
}

function lineOf(text, idx) {
  let n = 1
  for (let i = 0; i < idx; i++) if (text.charCodeAt(i) === 10) n++
  return n
}

/** 整仓级接管：勾选、数字、折叠、弹窗、取色、title 只要有全局自绘规则就整体算"已接管" */
function repoTraits(texts) {
  const all = texts.join('\n')
  return {
    checkbox: /input\[type\s*=\s*["']?checkbox["']?\]\s*[,{][\s\S]{0,600}?appearance\s*:\s*none/.test(all),
    number: /input\[type\s*=\s*["']?number["']?\]\s*[,{][\s\S]{0,400}?appearance\s*:\s*none/.test(all),
    details: /summary\s*::?-webkit-details-marker|summary\s*\{[^}]{0,200}list-style\s*:\s*none/.test(all),
    dialog: /dialog\s*(::backdrop)?\s*\{[^}]{0,300}(border|background|inset)/.test(all),
    title: /installTip\s*\(|__tipLayerInstalled|TipLayer/.test(all),
    color: /brand-color|cp-hue|pick-color/.test(all),
    range: /input\[type\s*=\s*["']?range["']?\]|::-webkit-slider-thumb/.test(all),
    focusRing: /:focus-visible\s*\{[^}]{0,300}outline\s*:\s*2px[^}]{0,120}!important/.test(all),
  }
}

const TRAIT_OF = { checkbox: 'checkbox', number: 'number', details: 'details', dialog: 'dialog', 'title-tip': 'title', color: 'color', range: 'range', 'outline-none': 'focusRing' }

function scanFile(fp, rule, hits, covered) {
  let text
  try { text = readFileSync(fp, 'utf8') } catch { return }
  if (text.length > 4_000_000) return
  if (rule.skipExt && rule.skipExt.includes(extname(fp))) return
  const masked = maskComments(text, extname(fp))
  rule.re.lastIndex = 0
  let m
  while ((m = rule.re.exec(masked))) {
    const idx = m.index
    const line = lineOf(masked, idx)
    const raw = text.slice(Math.max(0, idx - 40), idx + 120).replace(/\s+/g, ' ').trim()
    // 超长行（>600 字符）= 内联进来的第三方压缩代码（如 index.html 里的 sql-wasm / fsrs），
    // 不是本仓手写声明处，跳过（v2.1）
    const ls = masked.lastIndexOf('\n', idx) + 1
    const le = masked.indexOf('\n', idx)
    const lineLen = (le < 0 ? masked.length : le) - ls
    if (lineLen > 600) continue
    // 压缩产物也可能不那么长（fsrs 那段 501 字符）：>300 字符且空白占比 <5% 即视为压缩行
    if (lineLen > 300) {
      const lineText = masked.slice(ls, le < 0 ? masked.length : le)
      const ws = (lineText.match(/\s/g) || []).length
      if (ws / lineLen < 0.05) continue
    }
    // 函数定义（function confirm( / const alert =）不是系统弹窗调用
    if (rule.id === 'alert' && /\b(function|def|const|let|var|async)\s+(alert|confirm|prompt)\b/.test(raw)) continue
    // 应用自己的 API：confirm({ title, message }) / uiAlert(...) / ask(...) 都不是系统弹窗
    if (rule.id === 'alert' && /(alert|confirm|prompt)\s*\(\s*\{/.test(masked.slice(idx, idx + 60))) { covered.push({ file: fp, line, text: raw }); continue }
    // 标签带 data-native-hidden：保留原生控件当值容器，可见部分已自绘
    if (ELEMENT_RULES.has(rule.id)) {
      const tail = masked.slice(idx, idx + 400)
      const tagEnd = tail.indexOf('>')
      const tag = tagEnd >= 0 ? tail.slice(0, tagEnd) : tail
      if (/data-native-hidden/.test(tag)) {
        covered.push({ file: fp, line, text: raw })
        continue
      }
    }
    // outline 清零：同一条规则块里有替代（box-shadow 圈 / focus 时换 border-color），
    // 或者紧跟着的 focus 规则给了替代，都算接管
    if (rule.id === 'outline-none') {
      const open = masked.lastIndexOf('{', idx)
      const close = masked.indexOf('}', idx)
      const block = open >= 0 && close > open ? masked.slice(open, close) : ''
      if (/box-shadow\s*:/.test(block) || /border-color\s*:/.test(block)) { covered.push({ file: fp, line, text: raw }); continue }
      const after = masked.slice(idx, idx + 1600)
      if (/:focus/.test(after) && /box-shadow\s*:/.test(after)) { covered.push({ file: fp, line, text: raw }); continue }
    }
    hits.push({ file: fp, line, text: raw })
    if (hits.length > 400) return
  }
}

const report = []
for (const repo of REPOS) {
  if (ONLY && repo.name !== ONLY) continue
  const files = []
  walk(join(ROOT, repo.dir), files)
  for (const e of repo.extra) walk(join(ROOT, e), files)
  const uniq = [...new Set(files)]
  const texts = []
  for (const fp of uniq) {
    if (SKIP_PATH.test(fp)) continue
    try { texts.push(readFileSync(fp, 'utf8')) } catch { /* ignore */ }
  }
  const traits = repoTraits(texts)

  const byRule = {}
  for (const rule of RULES) {
    const hits = []
    const covered = []
    for (const fp of uniq) {
      if (SKIP_PATH.test(fp)) continue
      scanFile(fp, rule, hits, covered)
    }
    const traitKey = TRAIT_OF[rule.id]
    const byTrait = traitKey && traits[traitKey] && !rule.invert
    if (!hits.length && !covered.length && !byTrait) continue
    byRule[rule.id] = {
      label: rule.label,
      level: rule.level,
      invert: !!rule.invert,
      count: byTrait ? 0 : hits.length,
      files: new Set(hits.map(h => h.file)).size,
      covered: covered.length + (byTrait ? hits.length : 0),
      coveredBy: byTrait ? `整仓自绘（${traitKey}）` : (covered.length ? 'data-native-hidden / 替代焦点' : ''),
      samples: hits.slice(0, 5).map(h => `${relative(ROOT, h.file)}:${h.line}  ${h.text.slice(0, 150)}`),
    }
  }
  report.push({ repo: repo.name, scannedFiles: uniq.length, rules: byRule })
}

const out = { generatedAt: new Date().toISOString(), root: ROOT, report }
if (args.json) writeFileSync(args.json, JSON.stringify(out, null, 2), 'utf8')

for (const r of report) {
  console.log(`\n=== ${r.repo}  (${r.scannedFiles} files)`)
  const rows = Object.entries(r.rules)
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => (a.level < b.level ? -1 : a.level > b.level ? 1 : b.count - a.count))
  if (!rows.length) { console.log('  无命中'); continue }
  for (const v of rows) {
    const flag = v.invert ? '✓' : v.count ? '!' : '✓'
    const cov = v.covered ? `  （已接管 ${v.covered}${v.coveredBy ? '：' + v.coveredBy : ''}）` : ''
    console.log(`  ${flag} [${v.level}] ${v.id.padEnd(15)} ${String(v.count).padStart(4)} 处 / ${String(v.files).padStart(3)} 文件  ${v.label}${cov}`)
    if (!v.invert) for (const s of v.samples.slice(0, 3)) console.log(`      · ${s.slice(0, 170)}`)
  }
}

const total = report.reduce((n, r) => n + Object.entries(r.rules).filter(([, v]) => !v.invert).reduce((m, [, v]) => m + v.count, 0), 0)
// 门禁只锁 P0/P1：P2（sysfont 等）按规则自身口径是"提示级"（中文无自带字体时系统栈是正确选择），
// 随 P2-12 逐仓评估收敛，不阻断门禁（v2.2）。
const strict = report.reduce((n, r) => n + Object.entries(r.rules).filter(([, v]) => !v.invert && v.level !== 'P2').reduce((m, [, v]) => m + v.count, 0), 0)
const handled = report.reduce((n, r) => n + Object.entries(r.rules).reduce((m, [, v]) => m + (v.covered || 0), 0), 0)
console.log(`\n剩余原生向命中 ${total} 处（P0/P1 ${strict} 处、P2 提示级 ${total - strict} 处）；已接管 ${handled} 处（不含 invert 规则的命中）`)
if (GATE !== null && strict > GATE) {
  console.log(`P0/P1 剩余 ${strict} 处超过门禁阈值 ${GATE}，exit 1`)
  process.exit(1)
}
