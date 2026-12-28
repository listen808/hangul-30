#!/usr/bin/env node
// 0.24 内容补齐：48 句型「语体三档」+ 30 天「今日带走一句」。
// 用法：node scripts/apply-content-024.mjs
// 幂等：重复跑只覆盖 register / takeaway 字段，不动其它内容。
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import YAML from 'yaml'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const GRAMMAR = path.join(ROOT, 'content', 'grammar.yaml')
const PLAN = path.join(ROOT, 'content', 'plan.yaml')

// 语体三档：formal = 합니다체（正式/书面）、polite = 해요체（日常礼貌）、casual = 반말（朋友/晚辈）
const REGISTER = {
  'g-01': { formal: '저는 학생입니다.', polite: '저는 학생이에요.', casual: '나는 학생이야.', note: '名词谓语句：正式 -입니다，礼貌 -이에요/예요，朋友间 -이야/야。' },
  'g-02': { formal: '물이 있습니다.', polite: '물이 있어요.', casual: '물이 있어.', note: '있/없 的正式体是 있습니다/없습니다。' },
  'g-03': { formal: '이것을 주십시오.', polite: '이거 주세요.', casual: '이거 줘.', note: '正式体里 이거/그거/저거 常写作 이것/그것/저것，-주세요 换 -주십시오 / -줘。' },
  'g-04': { formal: '이것이 무엇입니까?', polite: '이거 뭐예요?', casual: '이거 뭐야?', note: '뭐예요? 是口语礼貌问法；正式体用 무엇입니까?。' },
  'g-05': { formal: '저분이 누구십니까?', polite: '저분이 누구예요?', casual: '저 사람 누구야?', note: '正式体 누구십니까?；对朋友说 저 사람 누구야?。' },
  'g-06': { formal: '화장실이 어디입니까?', polite: '화장실이 어디예요?', casual: '화장실 어디야?', note: '어디예요? 的正式体是 어디입니까?，半语 어디야?。' },
  'g-07': { formal: '저는 중국 사람입니다.', polite: '저는 중국 사람이에요.', casual: '나는 중국 사람이야.', note: '助词 은/는 不变，只换句尾语体；저→나 是降格说法。' },
  'g-08': { formal: '물이 있습니다.', polite: '물이 있어요.', casual: '물이 있어.', note: '이/가 不变，谓语换语体。' },
  'g-09': { formal: '밥을 먹습니다.', polite: '밥을 먹어요.', casual: '밥을 먹어.', note: '을/를 不变，动词换语体。' },
  'g-10': { formal: '아홉 시에 시작합니다.', polite: '아홉 시에 시작해요.', casual: '아홉 시에 시작해.', note: '时间助词 에 不变。' },
  'g-11': { formal: '학교에서 공부합니다.', polite: '학교에서 공부해요.', casual: '학교에서 공부해.', note: '에서 不变，谓语换语体。' },
  'g-12': { formal: '밥을 먹습니다.', polite: '밥을 먹어요.', casual: '밥을 먹어.', note: '现在时三档：陈述 -습니다 / -아요·어요 / -아·어；疑问 -습니까? / -아요·어요? / -아·어?。' },
  'g-13': { formal: '어제 밥을 먹었습니다.', polite: '어제 밥을 먹었어요.', casual: '어제 밥을 먹었어.', note: '过去时三档：-았습니다/었습니다 / -았어요/었어요 / -았어/었어。' },
  'g-14': { formal: '내일 서울에 갈 것입니다.', polite: '내일 서울에 갈 거예요.', casual: '내일 서울에 갈 거야.', note: '正式体 -(으)ㄹ 것입니다（也可 가겠습니다），礼貌 -(으)ㄹ 거예요，半语 -(으)ㄹ 거야。' },
  'g-15': { formal: '지금 밥을 먹고 있습니다.', polite: '지금 밥을 먹고 있어요.', casual: '지금 밥을 먹고 있어.', note: '进行体：-고 있습니다 / -고 있어요 / -고 있어。' },
  'g-16': { formal: '천천히 말하십시오.', polite: '천천히 말하세요.', casual: '천천히 말해.', note: '请求/命令：-십시오 / -세요 / -아·어（半语也可 -아·어라）。' },
  'g-17': { formal: '저는 안 갑니다.', polite: '저는 안 가요.', casual: '나는 안 가.', note: '안 的位置不变，只换句尾。' },
  'g-18': { formal: '저는 가지 않습니다.', polite: '저는 가지 않아요.', casual: '나는 가지 않아.', note: '长否定 -지 않다 三档同变句尾；口语更常说 안 가요/안 가。' },
  'g-19': { formal: '한국어를 할 수 있습니다.', polite: '한국어를 할 수 있어요.', casual: '한국어를 할 수 있어.', note: '可能表达 -(으)ㄹ 수 있다，只变 있다 的语体。' },
  'g-20': { formal: '매운 음식을 못 먹습니다.', polite: '매운 음식을 못 먹어요.', casual: '매운 음식 못 먹어.', note: '못 不变，动词换语体；半语常省 을/를。' },
  'g-21': { formal: '밥을 먹고 커피를 마십니다.', polite: '밥을 먹고 커피를 마셔요.', casual: '밥을 먹고 커피를 마셔.', note: '连接词尾 -고 不变，只换后半句谓语。' },
  'g-22': { formal: '비가 와서 집에 있습니다.', polite: '비가 와서 집에 있어요.', casual: '비가 와서 집에 있어.', note: '原因 -아서/어서 不变；注意不能接命令/劝诱句尾。' },
  'g-23': { formal: '바쁘지만 재미있습니다.', polite: '바쁘지만 재미있어요.', casual: '바쁘지만 재미있어.', note: '转折 -지만 不变，只换句尾。' },
  'g-24': { formal: '비가 오면 안 갑니다.', polite: '비가 오면 안 가요.', casual: '비가 오면 안 가.', note: '条件 -(으)면 不变，只换句尾。' },
  'g-25': { formal: '밥을 먹기 전에 손을 씻습니다.', polite: '밥을 먹기 전에 손을 씻어요.', casual: '밥을 먹기 전에 손을 씻어.', note: '-기 전에 不变，只换句尾。' },
  'g-26': { formal: '한국에 가고 싶습니다.', polite: '한국에 가고 싶어요.', casual: '한국에 가고 싶어.', note: '愿望 -고 싶다：싶습니다 / 싶어요 / 싶어。' },
  'g-27': { formal: '천천히 말씀해 주십시오.', polite: '천천히 말해 주세요.', casual: '천천히 말해 줘.', note: '请求帮助：-아/어 주십시오 / -아/어 주세요 / -아/어 줘；말하다 对长辈用 말씀하다。' },
  'g-28': { formal: '같이 가시겠습니까?', polite: '같이 갈까요?', casual: '같이 갈까?', note: '提议：正式 가시겠습니까?，日常礼貌 -(으)ㄹ까요?，朋友间 -(으)ㄹ까?。' },
  'g-29': { formal: '여기 앉아도 되겠습니까?', polite: '여기 앉아도 돼요?', casual: '여기 앉아도 돼?', note: '许可提问：正式 -아/어도 되겠습니까?，礼貌 -아/어도 돼요?，半语 -아/어도 돼?。' },
  'g-30': { formal: '지금 가야 합니다.', polite: '지금 가야 해요.', casual: '지금 가야 해.', note: '义务 -아/어야 하다：합니다 / 해요 / 해。' },
  'g-31': { formal: '저는 학생이 아닙니다.', polite: '저는 학생이 아니에요.', casual: '나는 학생이 아니야.', note: '否定判断：아닙니다 / 아니에요 / 아니야。' },
  'g-32': { formal: '친구와 함께 갑니다.', polite: '친구와 같이 가요.', casual: '친구하고 같이 가.', note: '并列助词 와/과 偏书面；口语常用 하고，朋友间也说 (이)랑。' },
  'g-33': { formal: '저도 학생입니다.', polite: '저도 학생이에요.', casual: '나도 학생이야.', note: '도 不变，只换句尾与 저/나。' },
  'g-34': { formal: '제 이름은 왕리입니다.', polite: '제 이름은 왕리예요.', casual: '내 이름은 왕리야.', note: '属格 의 口语常缩成 내（나의）/ 제（저의），语体越高越用 제。' },
  'g-35': { formal: '카드로 계산합니다.', polite: '카드로 계산해요.', casual: '카드로 계산해.', note: '手段 -(으)로 不变，只换谓语。' },
  'g-36': { formal: '친구에게 전화합니다.', polite: '친구한테 전화해요.', casual: '친구한테 전화해.', note: '对象助词：书面/正式常用 에게，口语用 한테。' },
  'g-37': { formal: '선생님께서 오십니다.', polite: '선생님께서 오세요.', casual: '선생님께서 오셔.', note: '主语敬语 -(으)시- 与语体无关；即使说半语，主语是长辈也要保留敬语。' },
  'g-38': { formal: '오늘이 어제보다 따뜻합니다.', polite: '오늘이 어제보다 따뜻해요.', casual: '오늘이 어제보다 따뜻해.', note: '比较助词 보다 不变，只换谓语。' },
  'g-39': { formal: '지금 먹는 음식이 무엇입니까?', polite: '지금 먹는 음식이 뭐예요?', casual: '지금 먹는 음식이 뭐야?', note: '名词修饰 -(으)ㄴ/는 不变，只换句尾。' },
  'g-40': { formal: '물만 주십시오.', polite: '물만 주세요.', casual: '물만 줘.', note: '限定助词 만 不变，只换请求句尾。' },
  'g-41': { formal: '밥을 먹으러 갑니다.', polite: '밥을 먹으러 가요.', casual: '밥을 먹으러 가.', note: '目的 -(으)러 不变，只换谓语。' },
  'g-42': { formal: '김치를 먹어 봤습니다.', polite: '김치를 먹어 봤어요.', casual: '김치를 먹어 봤어.', note: '尝试 -아/어 보다 只变 봤다 的语体。' },
  'g-43': { formal: '한국어를 배우려고 합니다.', polite: '한국어를 배우려고 해요.', casual: '한국어를 배우려고 해.', note: '意图 -(으)려고 하다 只变 하다 的语体。' },
  'g-44': { formal: '아홉 시부터 다섯 시까지 일합니다.', polite: '아홉 시부터 다섯 시까지 일해요.', casual: '아홉 시부터 다섯 시까지 일해.', note: '부터/까지 不变，只换谓语。' },
  'g-45': { formal: '이 사람은 배우처럼 예쁩니다.', polite: '이 사람은 배우처럼 예뻐요.', casual: '이 사람은 배우처럼 예뻐.', note: '比喻 처럼 不变，只换句尾。' },
  'g-46': { formal: '제가 하겠습니다.', polite: '제가 할게요.', casual: '내가 할게.', note: '承诺：-(으)ㄹ게요 只用于口语礼貌；正式体换 -겠습니다，半语 -(으)ㄹ게。' },
  'g-47': { formal: '같이 가시겠습니까?', polite: '같이 갈래요?', casual: '같이 갈래?', note: '征求意愿 -(으)ㄹ래요? 是口语礼貌；正式体换 -시겠습니까?，半语 -(으)ㄹ래?。' },
  'g-48': { formal: '날씨가 참 좋군요.', polite: '날씨가 좋네요.', casual: '날씨 좋네.', note: '-네요 属礼貌口语；正式体换 -군요/-습니다，朋友间 -네/-다。' }
}

// 30 天「今日带走一句」：kr 须能在 audioMap 里找到离线音频（D1–D7 是发音周，用单音节/单词）
const TAKEAWAY = {
  1: { kr: '가', zh: 'ㄱ + ㅏ = 가，第一个自己拼出来的音节。' },
  2: { kr: '까', zh: 'ㄲ + ㅏ = 까，紧音要干脆。' },
  3: { kr: '바', zh: 'ㅂ + ㅏ = 바，词首略送气。' },
  4: { kr: '왜', zh: 'ㅗ + ㅐ = 왜，w 行复合元音。' },
  5: { kr: '밥', zh: '收音 ㅂ 收住，读 [p]，不要拖成 바。' },
  6: { kr: '한국어', zh: '连音：한국어 → [한구거]。' },
  7: { kr: '같이', zh: '口盖音化：같이 → [가치]。' },
  8: { kr: '안녕하세요, 저는 왕리예요.', zh: '您好，我是王丽。' },
  9: { kr: '지금 몇 시예요?', zh: '现在几点？' },
  10: { kr: '저는 아침 일곱 시에 일어나요.', zh: '我早上七点起床。' },
  11: { kr: '비빔밥이에요.', zh: '是拌饭。' },
  12: { kr: '화장실이 어디예요?', zh: '洗手间在哪？' },
  13: { kr: '이거 얼마예요?', zh: '这个多少钱？' },
  14: { kr: '택시를 타고 가요.', zh: '打车去。' },
  15: { kr: '저는 중국 사람이에요.', zh: '我是中国人。' },
  16: { kr: '이거 뭐예요?', zh: '这是什么？' },
  17: { kr: '커피 한 잔 주세요.', zh: '请给我一杯咖啡。' },
  18: { kr: '오늘 날씨가 좋아요.', zh: '今天天气好。' },
  19: { kr: '도와주세요!', zh: '请帮帮我！' },
  20: { kr: '주말에 뭐 해요?', zh: '周末做什么？' },
  21: { kr: '이거 주세요.', zh: '请给我这个。' },
  22: { kr: '중국에서 왔어요.', zh: '我从中国来。' },
  23: { kr: '표를 사고 싶어요.', zh: '我想买票。' },
  24: { kr: '예약했어요.', zh: '我预订了。' },
  25: { kr: '서울역이 어디예요?', zh: '首尔站在哪？' },
  26: { kr: '환전하고 싶어요.', zh: '我想换钱。' },
  27: { kr: '이거 다른 사이즈로 바꿔 주세요.', zh: '请给我换另一个尺码。' },
  28: { kr: '친구와 영화를 봐요.', zh: '和朋友看电影。' },
  29: { kr: '만나서 반가워요.', zh: '很高兴见到你。' },
  30: { kr: '감사합니다.', zh: '谢谢。' }
}

const grammarDoc = YAML.parse(fs.readFileSync(GRAMMAR, 'utf8'))
let g = 0
for (const p of grammarDoc.patterns) {
  const r = REGISTER[p.id]
  if (!r) throw new Error(`缺少 ${p.id} 的 register 数据`)
  p.register = { formal: r.formal, polite: r.polite, casual: r.casual, note: r.note }
  g++
}
fs.writeFileSync(GRAMMAR, YAML.stringify(grammarDoc, { lineWidth: 0 }), 'utf8')

const planDoc = YAML.parse(fs.readFileSync(PLAN, 'utf8'))
for (const d of planDoc.days) {
  const t = TAKEAWAY[d.day]
  if (!t) throw new Error(`缺少 D${d.day} 的 takeaway 数据`)
  d.takeaway = { kr: t.kr, zh: t.zh }
}
fs.writeFileSync(PLAN, YAML.stringify(planDoc, { lineWidth: 0 }), 'utf8')

console.log(`已写入：grammar.yaml ${g} 个句型 register；plan.yaml ${planDoc.days.length} 天 takeaway`)