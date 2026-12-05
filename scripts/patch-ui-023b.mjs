import fs from 'node:fs'
const p = 'app/web/app.js'
let s = fs.readFileSync(p, 'utf8')
function rep(a, b, label) {
  if (!s.includes(a)) throw new Error('没有找到：' + label)
  s = s.split(a).join(b)
}
rep(`back: '36 句型'`, `back: PATTERN_COUNT + ' 句型'`, 'grammar back')
rep(`eyebrow: 'Grammar · 36 patterns'`, `eyebrow: 'Grammar · ' + PATTERN_COUNT + ' patterns'`, 'grammar eyebrow')
rep(`title: '36 句型'`, `title: PATTERN_COUNT + ' 句型'`, 'grammar title')
rep('全量 36 题', `全量 ' + PATTERN_COUNT + ' 题`, 'grammar all text')
rep('全量模式 36 题', `全量模式 ' + PATTERN_COUNT + ' 题`, 'grammar all desc')
rep(`已练 ' + totalDone + '/108</span>'`, `已练 ' + totalDone + '/' + (patterns.length * 3) + '</span>'`, 'grammar total')
rep('所有句子都在 190 句场景库内', `所有句子都在 ' + C.stats.phrases + ' 句场景库内`, 'phrase footer')
fs.writeFileSync(p, s, 'utf8')
console.log('grammar labels patched')
