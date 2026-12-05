import fs from 'node:fs'
import YAML from 'yaml'

const p = 'content/passive.yaml'
const doc = YAML.parse(fs.readFileSync(p, 'utf8'))
const replacement = {
  'ps-019': ['부부', '夫妻', 'n'],
  'ps-020': ['친척', '亲戚', 'n'],
  'ps-021': ['조카', '侄子/侄女', 'n'],
  'ps-022': ['사촌', '表亲', 'n'],
  'ps-023': ['남편', '丈夫', 'n'],
  'ps-024': ['아내', '妻子', 'n'],
  'ps-025': ['무릎', '膝盖', 'n'],
  'ps-026': ['팔', '胳膊', 'n'],
  'ps-027': ['등', '背', 'n'],
  'ps-035': ['가슴', '胸', 'n'],
  'ps-036': ['혈액', '血液', 'n'],
  'ps-037': ['체온', '体温', 'n'],
  'ps-038': ['증상', '症状', 'n'],
  'ps-039': ['기침', '咳嗽', 'n'],
  'ps-040': ['콧물', '鼻涕', 'n'],
  'ps-041': ['설사', '腹泻', 'n'],
  'ps-042': ['알레르기', '过敏', 'n'],
  'ps-043': ['처방', '处方', 'n'],
  'ps-044': ['진료', '就诊', 'n'],
  'ps-045': ['보험', '保险', 'n'],
  'ps-049': ['응급실', '急诊室', 'n'],
  'ps-050': ['코트', '大衣', 'n'],
  'ps-051': ['원피스', '连衣裙', 'n'],
  'ps-071': ['재킷', '夹克', 'n'],
  'ps-072': ['목도리', '围巾', 'n'],
  'ps-078': ['벨트', '腰带', 'n'],
  'ps-080': ['안개', '雾', 'n'],
  'ps-084': ['폭우', '暴雨', 'n'],
  'ps-093': ['폭설', '暴雪', 'n'],
  'ps-096': ['태풍', '台风', 'n'],
  'ps-097': ['무지개', '彩虹', 'n'],
  'ps-098': ['일기예보', '天气预报', 'n'],
  'ps-145': ['먼저', '先', 'adv'],
  'ps-146': ['나중에', '之后', 'adv'],
  'ps-147': ['아직', '还、尚未', 'adv'],
  'ps-148': ['이미', '已经', 'adv'],
  'ps-152': ['정말', '真的', 'adv'],
  'ps-153': ['꼭', '一定', 'adv'],
  'ps-163': ['그냥', '就、只是', 'adv'],
  'ps-165': ['너무', '太', 'adv'],
  'ps-166': ['요리사', '厨师', 'n'],
  'ps-167': ['경찰', '警察', 'n'],
  'ps-169': ['소방관', '消防员', 'n'],
  'ps-174': ['승무원', '乘务员', 'n']
}
for (const w of doc.words) {
  const r = replacement[w.id]
  if (!r) continue
  w.kr = r[0]
  w.zh = r[1]
  w.pos = r[2]
}
const active = YAML.parse(fs.readFileSync('content/vocab.yaml', 'utf8')).words
const dups = doc.words.filter((w) => active.some((a) => a.kr === w.kr))
if (dups.length) throw new Error('仍有主动词重复：' + dups.map((w) => w.kr).join(','))
fs.writeFileSync(p, YAML.stringify(doc, { lineWidth: 0 }), 'utf8')
console.log('passive 200，替换 ' + Object.keys(replacement).length + ' 条')
