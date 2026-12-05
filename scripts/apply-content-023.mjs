#!/usr/bin/env node
// 0.23.0 内容覆盖扩展：主动词 200→260、句型 36→48、场景 16→20。
// 只写 content/*.yaml；构建、音频与打包仍走既有脚本。
import fs from 'node:fs'
import path from 'node:path'
import YAML from 'yaml'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CONTENT = path.join(ROOT, 'content')

function load(name) {
  return YAML.parse(fs.readFileSync(path.join(CONTENT, name), 'utf8'))
}
function save(name, value) {
  fs.writeFileSync(path.join(CONTENT, name), YAML.stringify(value, { lineWidth: 0 }), 'utf8')
}

const vocab = load('vocab.yaml')
const newWords = [
  // 职业与身份（D8）
  { id: 'v-0201', kr: '선생님', zh: '老师', pos: 'n', day: 8, example_kr: '선생님은 한국 사람이에요.', example_zh: '老师是韩国人。' },
  { id: 'v-0202', kr: '의사', zh: '医生', pos: 'n', day: 8, example_kr: '의사가 친절해요.', example_zh: '医生很亲切。' },
  { id: 'v-0203', kr: '간호사', zh: '护士', pos: 'n', day: 8, example_kr: '간호사에게 물어보세요.', example_zh: '请问护士。' },

  // 生活地点（D12）
  { id: 'v-0204', kr: '지하철역', zh: '地铁站', pos: 'n', day: 12, example_kr: '지하철역이 가까워요.', example_zh: '地铁站很近。' },
  { id: 'v-0205', kr: '공원', zh: '公园', pos: 'n', day: 12, example_kr: '공원에서 산책해요.', example_zh: '在公园散步。' },
  { id: 'v-0206', kr: '도서관', zh: '图书馆', pos: 'n', day: 12, example_kr: '도서관에 가요.', example_zh: '去图书馆。' },
  { id: 'v-0207', kr: '편의점', zh: '便利店', pos: 'n', day: 12, example_kr: '편의점에서 물을 사요.', example_zh: '在便利店买水。' },
  { id: 'v-0208', kr: '약국', zh: '药店', pos: 'n', day: 12, example_kr: '약국이 어디에 있어요?', example_zh: '药店在哪里？' },

  // 衣服与颜色（D13）
  { id: 'v-0209', kr: '옷', zh: '衣服', pos: 'n', day: 13, example_kr: '옷이 예뻐요.', example_zh: '衣服很漂亮。' },
  { id: 'v-0210', kr: '셔츠', zh: '衬衫', pos: 'n', day: 13, example_kr: '흰 셔츠를 사요.', example_zh: '买白衬衫。' },
  { id: 'v-0211', kr: '바지', zh: '裤子', pos: 'n', day: 13, example_kr: '이 바지가 커요.', example_zh: '这条裤子很大。' },
  { id: 'v-0212', kr: '치마', zh: '裙子', pos: 'n', day: 13, example_kr: '치마를 입어요.', example_zh: '穿裙子。' },
  { id: 'v-0213', kr: '신발', zh: '鞋子', pos: 'n', day: 13, example_kr: '신발이 편해요.', example_zh: '鞋子很舒服。' },
  { id: 'v-0214', kr: '모자', zh: '帽子', pos: 'n', day: 13, example_kr: '모자를 써요.', example_zh: '戴帽子。' },
  { id: 'v-0215', kr: '빨간색', zh: '红色', pos: 'n', day: 13, example_kr: '빨간색으로 주세요.', example_zh: '请给我红色。' },
  { id: 'v-0216', kr: '파란색', zh: '蓝色', pos: 'n', day: 13, example_kr: '파란색이 좋아요.', example_zh: '蓝色好。' },
  { id: 'v-0217', kr: '노란색', zh: '黄色', pos: 'n', day: 13, example_kr: '노란색은 없어요.', example_zh: '没有黄色。' },
  { id: 'v-0218', kr: '검은색', zh: '黑色', pos: 'n', day: 13, example_kr: '검은색 가방을 봐요.', example_zh: '看黑色包。' },
  { id: 'v-0219', kr: '흰색', zh: '白色', pos: 'n', day: 13, example_kr: '흰색 셔츠가 있어요?', example_zh: '有白衬衫吗？' },

  // 家庭与亲属称谓（D15）
  { id: 'v-0220', kr: '할머니', zh: '奶奶', pos: 'n', day: 15, example_kr: '할머니가 집에 계세요.', example_zh: '奶奶在家。' },
  { id: 'v-0221', kr: '할아버지', zh: '爷爷', pos: 'n', day: 15, example_kr: '할아버지와 같이 살아요.', example_zh: '和爷爷一起住。' },
  { id: 'v-0222', kr: '부모님', zh: '父母', pos: 'n', day: 15, example_kr: '부모님은 중국에 계세요.', example_zh: '父母在中国。' },
  { id: 'v-0223', kr: '형', zh: '哥哥（男生称呼）', pos: 'n', day: 15, example_kr: '형이 회사에 가요.', example_zh: '哥哥去公司。' },
  { id: 'v-0224', kr: '오빠', zh: '哥哥（女生称呼）', pos: 'n', day: 15, example_kr: '오빠가 커요.', example_zh: '哥哥个子高。' },
  { id: 'v-0225', kr: '언니', zh: '姐姐（女生称呼）', pos: 'n', day: 15, example_kr: '언니는 의사예요.', example_zh: '姐姐是医生。' },
  { id: 'v-0226', kr: '누나', zh: '姐姐（男生称呼）', pos: 'n', day: 15, example_kr: '누나가 노래를 해요.', example_zh: '姐姐唱歌。' },
  { id: 'v-0227', kr: '아들', zh: '儿子', pos: 'n', day: 15, example_kr: '아들이 학교에 가요.', example_zh: '儿子去学校。' },
  { id: 'v-0228', kr: '딸', zh: '女儿', pos: 'n', day: 15, example_kr: '딸이 예뻐요.', example_zh: '女儿漂亮。' },

  // 情绪与程度副词（D17）
  { id: 'v-0229', kr: '기쁘다', zh: '高兴', pos: 'adj', day: 17, example_kr: '오늘 기뻐요.', example_zh: '今天很高兴。' },
  { id: 'v-0230', kr: '슬프다', zh: '悲伤', pos: 'adj', day: 17, example_kr: '영화가 슬퍼요.', example_zh: '电影很悲伤。' },
  { id: 'v-0231', kr: '화나다', zh: '生气', pos: 'v', day: 17, example_kr: '친구가 화나요.', example_zh: '朋友生气了。' },
  { id: 'v-0232', kr: '조금', zh: '一点、稍微', pos: 'adv', day: 17, example_kr: '조금 매워요.', example_zh: '有点辣。' },
  { id: 'v-0233', kr: '많이', zh: '很多、经常', pos: 'adv', day: 17, example_kr: '많이 먹어요.', example_zh: '吃很多。' },
  { id: 'v-0234', kr: '아주', zh: '非常', pos: 'adv', day: 17, example_kr: '아주 좋아요.', example_zh: '非常好。' },
  { id: 'v-0235', kr: '잘', zh: '好、擅长', pos: 'adv', day: 17, example_kr: '한국어를 잘해요.', example_zh: '韩语说得好。' },
  { id: 'v-0236', kr: '빨리', zh: '快、赶快', pos: 'adv', day: 17, example_kr: '빨리 와 주세요.', example_zh: '请快来。' },
  { id: 'v-0237', kr: '같이', zh: '一起', pos: 'adv', day: 17, example_kr: '같이 가요.', example_zh: '一起去。' },
  { id: 'v-0238', kr: '혼자', zh: '独自', pos: 'adv', day: 17, example_kr: '혼자 공부해요.', example_zh: '一个人学习。' },

  // 天气与自然（D18）
  { id: 'v-0239', kr: '비', zh: '雨', pos: 'n', day: 18, example_kr: '비가 와요.', example_zh: '下雨。' },
  { id: 'v-0240', kr: '눈', zh: '雪', pos: 'n', day: 18, example_kr: '눈이 와요.', example_zh: '下雪。' },
  { id: 'v-0241', kr: '바람', zh: '风', pos: 'n', day: 18, example_kr: '바람이 세요.', example_zh: '风很大。' },
  { id: 'v-0242', kr: '구름', zh: '云', pos: 'n', day: 18, example_kr: '구름이 많아요.', example_zh: '云很多。' },
  { id: 'v-0243', kr: '해', zh: '太阳', pos: 'n', day: 18, example_kr: '해가 좋아요.', example_zh: '阳光好。' },
  { id: 'v-0244', kr: '맑다', zh: '晴朗', pos: 'adj', day: 18, example_kr: '날씨가 맑아요.', example_zh: '天气晴朗。' },
  { id: 'v-0245', kr: '흐리다', zh: '阴', pos: 'adj', day: 18, example_kr: '하늘이 흐려요.', example_zh: '天阴。' },
  { id: 'v-0246', kr: '따뜻하다', zh: '温暖', pos: 'adj', day: 18, example_kr: '오늘 따뜻해요.', example_zh: '今天暖和。' },
  { id: 'v-0247', kr: '시원하다', zh: '凉爽', pos: 'adj', day: 18, example_kr: '바람이 시원해요.', example_zh: '风很凉爽。' },
  { id: 'v-0248', kr: '계절', zh: '季节', pos: 'n', day: 18, example_kr: '어느 계절을 좋아해요?', example_zh: '喜欢哪个季节？' },

  // 身体与健康（D19）
  { id: 'v-0249', kr: '몸', zh: '身体', pos: 'n', day: 19, example_kr: '몸이 안 좋아요.', example_zh: '身体不舒服。' },
  { id: 'v-0250', kr: '머리', zh: '头', pos: 'n', day: 19, example_kr: '머리가 아파요.', example_zh: '头疼。' },
  { id: 'v-0251', kr: '코', zh: '鼻子', pos: 'n', day: 19, example_kr: '코가 아파요.', example_zh: '鼻子疼。' },
  { id: 'v-0252', kr: '입', zh: '嘴', pos: 'n', day: 19, example_kr: '입이 아파요.', example_zh: '嘴疼。' },
  { id: 'v-0253', kr: '귀', zh: '耳朵', pos: 'n', day: 19, example_kr: '귀가 아파요.', example_zh: '耳朵疼。' },
  { id: 'v-0254', kr: '목', zh: '脖子、喉咙', pos: 'n', day: 19, example_kr: '목이 아파요.', example_zh: '喉咙疼。' },
  { id: 'v-0255', kr: '배', zh: '肚子', pos: 'n', day: 19, example_kr: '배가 아파요.', example_zh: '肚子疼。' },
  { id: 'v-0256', kr: '손', zh: '手', pos: 'n', day: 19, example_kr: '손이 아파요.', example_zh: '手疼。' },
  { id: 'v-0257', kr: '발', zh: '脚', pos: 'n', day: 19, example_kr: '발이 아파요.', example_zh: '脚疼。' },
  { id: 'v-0258', kr: '다리', zh: '腿', pos: 'n', day: 19, example_kr: '다리가 아파요.', example_zh: '腿疼。' },
  { id: 'v-0259', kr: '치아', zh: '牙齿', pos: 'n', day: 19, example_kr: '치아가 아파요.', example_zh: '牙疼。' },
  { id: 'v-0260', kr: '어깨', zh: '肩膀', pos: 'n', day: 19, example_kr: '어깨가 아파요.', example_zh: '肩膀疼。' }
]
if (vocab.words.length === 200) vocab.words.push(...newWords)
else if (vocab.words.length !== 260) throw new Error(`vocab 预期 200 或 260，实际 ${vocab.words.length}`)
save('vocab.yaml', vocab)

const grammar = load('grammar.yaml')
const newPatterns = [
  {
    id: 'g-37', pattern: '-(으)시-', zh: '敬语：您/长辈做……', function: '主体敬语', day: 15,
    formula: '动词/形容词词干 + -(으)시- + -아/어요；主语常用 께서',
    examples: [
      { kr: '선생님께서 오세요.', zh: '老师来。' },
      { kr: '할머니께서 쉬세요.', zh: '奶奶休息。' },
      { kr: '아버지께서 회사에 가세요.', zh: '爸爸去公司。' },
      { kr: '어머니께서 요리하세요.', zh: '妈妈做菜。' },
      { kr: '사장님께서 말씀하세요.', zh: '老板说话。' }
    ],
    substitutions: ['선생님', '할머니', '아버지']
  },
  {
    id: 'g-38', pattern: '보다', zh: '比……', function: '比较', day: 15,
    formula: 'A + 이/가 + B + 보다 + 形容词/动词',
    examples: [
      { kr: '오늘이 어제보다 따뜻해요.', zh: '今天比昨天暖和。' },
      { kr: '지하철이 버스보다 빨라요.', zh: '地铁比公交快。' },
      { kr: '이게 저것보다 싸요.', zh: '这个比那个便宜。' },
      { kr: '한국어가 영어보다 어려워요.', zh: '韩语比英语难。' },
      { kr: '제 동생이 저보다 커요.', zh: '我弟弟比我高。' }
    ],
    substitutions: ['지하철', '오늘', '이거']
  },
  {
    id: 'g-39', pattern: '-(으)ㄴ/는', zh: '……的（名词修饰）', function: '名词修饰', day: 16,
    formula: '动词词干 + -는 + 名词；形容词词干 + -(으)ㄴ + 名词；过去 + -(으)ㄴ',
    examples: [
      { kr: '지금 먹는 음식이 뭐예요?', zh: '现在吃的食物是什么？' },
      { kr: '예쁜 옷을 사요.', zh: '买漂亮的衣服。' },
      { kr: '어제 본 영화가 재미있어요.', zh: '昨天看的电影很有趣。' },
      { kr: '한국에서 사는 친구가 있어요.', zh: '有住在韩国的朋友。' },
      { kr: '매운 음식을 잘 먹어요.', zh: '很能吃辣的食物。' }
    ],
    substitutions: ['예쁜', '매운', '어제 본']
  },
  {
    id: 'g-40', pattern: '만', zh: '只……', function: '限定', day: 16,
    formula: '名词 + 만；时间/数量后也可加 만',
    examples: [
      { kr: '물만 주세요.', zh: '只要水。' },
      { kr: '오늘만 쉬어요.', zh: '只今天休息。' },
      { kr: '저만 알아요.', zh: '只有我知道。' },
      { kr: '이거만 있어요.', zh: '只有这个。' },
      { kr: '10분만 기다려 주세요.', zh: '请只等十分钟。' }
    ],
    substitutions: ['물', '오늘', '이거']
  },
  {
    id: 'g-41', pattern: '-(으)러', zh: '去做……', function: '目的', day: 17,
    formula: '动词词干 + -(으)러 + 가다/오다',
    examples: [
      { kr: '밥을 먹으러 가요.', zh: '去吃饭。' },
      { kr: '친구를 만나러 와요.', zh: '来见朋友。' },
      { kr: '책을 사러 서점에 가요.', zh: '去书店买书。' },
      { kr: '커피를 마시러 카페에 가요.', zh: '去咖啡店喝咖啡。' },
      { kr: '약을 사러 약국에 가요.', zh: '去药店买药。' }
    ],
    substitutions: ['밥', '친구', '책']
  },
  {
    id: 'g-42', pattern: '-아/어 보다', zh: '尝试做……', function: '尝试', day: 17,
    formula: '动词词干 + -아/어 보다（过去 -아/어 봤어요）',
    examples: [
      { kr: '김치를 먹어 봤어요.', zh: '尝过泡菜。' },
      { kr: '한국에 가 봤어요?', zh: '去过韩国吗？' },
      { kr: '이 옷을 입어 보세요.', zh: '试试这件衣服。' },
      { kr: '다시 들어 보세요.', zh: '再听一遍。' },
      { kr: '천천히 말해 보세요.', zh: '试着慢慢说。' }
    ],
    substitutions: ['김치', '이 옷', '다시']
  },
  {
    id: 'g-43', pattern: '-(으)려고', zh: '打算……', function: '意图', day: 18,
    formula: '动词词干 + -(으)려고 + 하다/가다/오다',
    examples: [
      { kr: '한국어를 배우려고 해요.', zh: '打算学韩语。' },
      { kr: '내일 친구를 만나려고 해요.', zh: '打算明天见朋友。' },
      { kr: '집에 가려고요.', zh: '打算回家。' },
      { kr: '뭐 하려고요?', zh: '打算做什么？' },
      { kr: '돈을 찾으려고 은행에 가요.', zh: '打算取钱去银行。' }
    ],
    substitutions: ['한국어', '친구', '집']
  },
  {
    id: 'g-44', pattern: '부터/까지', zh: '从……到……', function: '范围', day: 18,
    formula: '名词 + 부터（从）…… 名词 + 까지（到）',
    examples: [
      { kr: '아홉 시부터 다섯 시까지 일해요.', zh: '从九点工作到五点。' },
      { kr: '월요일부터 금요일까지 공부해요.', zh: '从周一到周五学习。' },
      { kr: '여기부터 저기까지 걸어요.', zh: '从这里走到那里。' },
      { kr: '아침부터 저녁까지 바빠요.', zh: '从早忙到晚。' },
      { kr: '몇 시부터 몇 시까지예요?', zh: '从几点到几点？' }
    ],
    substitutions: ['아홉 시', '월요일', '여기']
  },
  {
    id: 'g-45', pattern: '처럼', zh: '像……一样', function: '比喻/相似', day: 19,
    formula: '名词 + 처럼 + 形容词/动词',
    examples: [
      { kr: '이 사람은 배우처럼 예뻐요.', zh: '这个人像演员一样漂亮。' },
      { kr: '아이처럼 웃어요.', zh: '像孩子一样笑。' },
      { kr: '겨울처럼 추워요.', zh: '像冬天一样冷。' },
      { kr: '선생님처럼 말해 보세요.', zh: '试着像老师那样说。' },
      { kr: '친구처럼 한국어를 잘하고 싶어요.', zh: '想像朋友一样韩语说得好。' }
    ],
    substitutions: ['배우', '아이', '선생님']
  },
  {
    id: 'g-46', pattern: '-(으)ㄹ게요', zh: '我来……（承诺）', function: '意志/承诺', day: 19,
    formula: '动词词干 + -(으)ㄹ게요（主语多为 저/제가）',
    examples: [
      { kr: '제가 할게요.', zh: '我来做。' },
      { kr: '내일 전화할게요.', zh: '明天我打电话。' },
      { kr: '여기서 기다릴게요.', zh: '我在这里等。' },
      { kr: '제가 먼저 갈게요.', zh: '我先走。' },
      { kr: '다시 말씀드릴게요.', zh: '我再说明一次。' }
    ],
    substitutions: ['전화', '기다리', '먼저 가']
  },
  {
    id: 'g-47', pattern: '-(으)ㄹ래요?', zh: '要……吗？（征求意愿）', function: '意愿提问', day: 20,
    formula: '动词词干 + -(으)ㄹ래요?（回答 -(으)ㄹ래요）',
    examples: [
      { kr: '같이 갈래요?', zh: '要一起去吗？' },
      { kr: '뭐 먹을래요?', zh: '想吃什么？' },
      { kr: '커피 마실래요?', zh: '要喝咖啡吗？' },
      { kr: '여기서 기다릴래요?', zh: '要在这里等吗？' },
      { kr: '내일 만날래요?', zh: '要明天见吗？' }
    ],
    substitutions: ['같이 가', '커피', '내일 만나']
  },
  {
    id: 'g-48', pattern: '-네요', zh: '……啊（感叹/发现）', function: '感叹', day: 20,
    formula: '动词/形容词词干 + -네요（发现或感叹，不用于正式报告）',
    examples: [
      { kr: '날씨가 좋네요.', zh: '天气真好啊。' },
      { kr: '생각보다 빠르네요.', zh: '比想象得快啊。' },
      { kr: '여기 사람이 많네요.', zh: '这里人真多啊。' },
      { kr: '한국어를 잘하시네요.', zh: '您韩语说得真好啊。' },
      { kr: '벌써 도착했네요.', zh: '已经到了啊。' }
    ],
    substitutions: ['날씨', '사람', '벌써']
  }
]
if (grammar.patterns.length === 36) grammar.patterns.push(...newPatterns)
else if (grammar.patterns.length !== 48) throw new Error(`grammar 预期 36 或 48，实际 ${grammar.patterns.length}`)
save('grammar.yaml', grammar)

const phrases = load('phrases.yaml')
const newScenes = [
  {
    id: 'taxi', zh: '打车与下车', day: 12, items: [
      { id: 'p-taxi-01', kr: '택시를 타고 가요.', zh: '打车去。' },
      { id: 'p-taxi-02', kr: '어디까지 가세요?', zh: '您到哪里？' },
      { id: 'p-taxi-03', kr: '서울역까지 가 주세요.', zh: '请去首尔站。' },
      { id: 'p-taxi-04', kr: '요금이 얼마예요?', zh: '车费多少钱？' },
      { id: 'p-taxi-05', kr: '여기서 세워 주세요.', zh: '请在这里停。' },
      { id: 'p-taxi-06', kr: '카드로 계산할 수 있어요?', zh: '可以刷卡吗？' },
      { id: 'p-taxi-07', kr: '영수증을 주세요.', zh: '请给我收据。' },
      { id: 'p-taxi-08', kr: '길이 막혀요.', zh: '堵车。' },
      { id: 'p-taxi-09', kr: '여기에서 내려 주세요.', zh: '请让我在这里下车。' },
      { id: 'p-taxi-10', kr: '십 분쯤 걸려요.', zh: '大约十分钟。' }
    ]
  },
  {
    id: 'cafe', zh: '咖啡店点单', day: 13, items: [
      { id: 'p-cafe-01', kr: '커피 한 잔 주세요.', zh: '请给我一杯咖啡。' },
      { id: 'p-cafe-02', kr: '따뜻한 거로 주세요.', zh: '请给我热的。' },
      { id: 'p-cafe-03', kr: '얼음은 빼 주세요.', zh: '请去掉冰。' },
      { id: 'p-cafe-04', kr: '디카페인 있어요?', zh: '有低因咖啡吗？' },
      { id: 'p-cafe-05', kr: '케이크도 주세요.', zh: '也请给我蛋糕。' },
      { id: 'p-cafe-06', kr: '여기서 먹을게요.', zh: '我在这里吃。' },
      { id: 'p-cafe-07', kr: '포장해 주세요.', zh: '请打包。' },
      { id: 'p-cafe-08', kr: '와이파이 비밀번호가 뭐예요?', zh: 'Wi-Fi 密码是什么？' },
      { id: 'p-cafe-09', kr: '카드로 결제할게요.', zh: '我刷卡。' },
      { id: 'p-cafe-10', kr: '잠깐 앉아도 돼요?', zh: '可以坐一会儿吗？' }
    ]
  },
  {
    id: 'airport', zh: '机场值机与到达', day: 26, items: [
      { id: 'p-air-01', kr: '체크인 카운터가 어디예요?', zh: '值机柜台在哪里？' },
      { id: 'p-air-02', kr: '중국행 비행기는 어디서 타요?', zh: '飞中国的飞机在哪里登机？' },
      { id: 'p-air-03', kr: '여권과 표를 보여 주세요.', zh: '请出示护照和机票。' },
      { id: 'p-air-04', kr: '창가 자리로 주세요.', zh: '请给我靠窗座位。' },
      { id: 'p-air-05', kr: '짐을 부치고 싶어요.', zh: '我想托运行李。' },
      { id: 'p-air-06', kr: '몇 번 게이트예요?', zh: '几号登机口？' },
      { id: 'p-air-07', kr: '비행기가 연착됐어요.', zh: '飞机延误了。' },
      { id: 'p-air-08', kr: '입국장이 어디에 있어요?', zh: '入境大厅在哪里？' },
      { id: 'p-air-09', kr: '환전소가 있어요?', zh: '有兑换处吗？' },
      { id: 'p-air-10', kr: '공항버스는 어디에서 타요?', zh: '机场巴士在哪里坐？' }
    ]
  },
  {
    id: 'return', zh: '退换与投诉', day: 27, items: [
      { id: 'p-return-01', kr: '이거 다른 사이즈로 바꿔 주세요.', zh: '请给我换另一个尺码。' },
      { id: 'p-return-02', kr: '이 옷을 환불하고 싶어요.', zh: '我想退这件衣服。' },
      { id: 'p-return-03', kr: '영수증이 필요해요.', zh: '需要收据。' },
      { id: 'p-return-04', kr: '색이 마음에 안 들어요.', zh: '颜色不满意。' },
      { id: 'p-return-05', kr: '이게 깨졌어요.', zh: '这个碎了。' },
      { id: 'p-return-06', kr: '환불이 안 돼요?', zh: '不能退款吗？' },
      { id: 'p-return-07', kr: '교환할 수 있어요?', zh: '可以换吗？' },
      { id: 'p-return-08', kr: '다시 포장해 주세요.', zh: '请重新包装。' },
      { id: 'p-return-09', kr: '사장님을 불러 주세요.', zh: '请叫老板。' },
      { id: 'p-return-10', kr: '환불은 카드로 받을게요.', zh: '退款我退到卡里。' }
    ]
  }
]
if (phrases.scenes.length === 16) phrases.scenes.push(...newScenes)
else if (phrases.scenes.length !== 20) throw new Error(`scenes 预期 16 或 20，实际 ${phrases.scenes.length}`)
save('phrases.yaml', phrases)

console.log(`vocab ${vocab.words.length}, grammar ${grammar.patterns.length}, scenes ${phrases.scenes.length}, phrases ${phrases.scenes.reduce((n, s) => n + s.items.length, 0)}`)
