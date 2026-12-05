import fs from 'node:fs'
const p = 'app/web/app.js'
let s = fs.readFileSync(p, 'utf8')
function rep(a, b, label) {
  if (!s.includes(a)) throw new Error('没有找到：' + label)
  s = s.split(a).join(b)
}
rep('var CARDS = C.cards', 'var CARDS = C.cards\n  var PATTERN_COUNT = C.grammar.patterns.length', 'PATTERN_COUNT')
rep(`'<span>16 个场景</span>`, `'<span>' + C.phrases.scenes.length + ' 个场景</span>`, 'phrases span')
rep('190 句，可跟读连播', `' + C.stats.phrases + ' 句，可跟读连播`, 'phrases desc')
rep(`'<span>36 句型</span>`, `'<span>' + PATTERN_COUNT + ' 句型</span>`, 'grammar span')
rep('5 例句 + 108 槽', `5 例句 + ' + (PATTERN_COUNT * 3) + ' 槽`, 'grammar desc')
rep('200 词 · 韩→中 20 题', `' + C.stats.words + ' 词 · 韩→中 20 题`, 'vocab desc')
rep('200 个只读词 · 不进 SRS', `' + C.stats.passive + ' 个只读词 · 不进 SRS`, 'passive desc')
rep('190 句 · 听音选义 20 题', `' + C.stats.phrases + ' 句 · 听音选义 20 题`, 'listen desc')
rep(`已练 ' + grammarDone + '/108 槽位`, `已练 ' + grammarDone + '/' + (C.grammar.patterns.length * 3) + ' 槽位`, 'settings grammar')
fs.writeFileSync(p, s, 'utf8')
console.log('quick counts patched')
