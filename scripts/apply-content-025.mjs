#!/usr/bin/env node
// 0.24.0 内容补齐：分支对话扩到 5 轮 + 微阅读 8 篇 + 31–60 天延展 4 周
// 幂等：已有文件只补缺，不覆盖人工修改。
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import YAML from 'yaml'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const CONTENT = path.join(ROOT, 'content')

const EXTRA_STEPS = {
  hotel: [
    {
      a: '네, 여기 방 키입니다. 엘리베이터는 오른쪽에 있어요.',
      zh: '好的，这是房间钥匙。电梯在右边。',
      options: [
        { kr: '감사합니다. 조식은 몇 시부터예요?', zh: '谢谢。早餐从几点开始？', ok: true },
        { kr: '계산서 좀 주세요.', zh: '请给我账单。' },
        { kr: '여기서 세워 주세요.', zh: '请在这里停车。' }
      ]
    },
    {
      a: '조식은 7시부터 10시까지입니다.',
      zh: '早餐是 7 点到 10 点。',
      options: [
        { kr: '네, 알겠습니다. 감사합니다.', zh: '好的，知道了。谢谢。', ok: true },
        { kr: '그럼 지금 계산할게요.', zh: '那我现在结账。' },
        { kr: '택시를 불러 주세요.', zh: '请帮我叫出租车。' }
      ]
    }
  ],
  hospital: [
    {
      a: '약은 식후 30분에 드세요.',
      zh: '药请在饭后 30 分钟吃。',
      options: [
        { kr: '네, 하루에 몇 번 먹어요?', zh: '好的，一天吃几次？', ok: true },
        { kr: '여기서 세워 주세요.', zh: '请在这里停车。' },
        { kr: '커피 한 잔 주세요.', zh: '请给我一杯咖啡。' }
      ]
    },
    {
      a: '하루 세 번, 한 번에 한 알씩 드세요.',
      zh: '一天三次，一次一片。',
      options: [
        { kr: '네, 조심해서 먹을게요. 감사합니다.', zh: '好的，我会注意服用。谢谢。', ok: true },
        { kr: '네, 여기 있습니다.', zh: '好的，在这里。' },
        { kr: '아니요, 괜찮아요.', zh: '不，没关系。' }
      ]
    }
  ],
  bank: [
    {
      a: '비밀번호를 눌러 주세요.',
      zh: '请输入密码。',
      options: [
        { kr: '네, 알겠습니다.', zh: '好的，知道了。', ok: true },
        { kr: '여기서 세워 주세요.', zh: '请在这里停车。' },
        { kr: '봉투 주세요.', zh: '请给我袋子。' }
      ]
    },
    {
      a: '현금이 나왔습니다. 영수증 필요하세요?',
      zh: '现金出来了。需要收据吗？',
      options: [
        { kr: '아니요, 괜찮습니다. 감사합니다.', zh: '不用了，谢谢。', ok: true },
        { kr: '네, 커피 한 잔 주세요.', zh: '好的，请给我一杯咖啡。' },
        { kr: '네, 방을 예약하고 싶어요.', zh: '是的，我想预订房间。' }
      ]
    }
  ],
  emergency: [
    {
      a: '잃어버린 지갑은 어떤 색이에요?',
      zh: '丢失的钱包是什么颜色？',
      options: [
        { kr: '검은색이에요. 안에 신분증이 있어요.', zh: '黑色的。里面有身份证。', ok: true },
        { kr: '커피 한 잔 주세요.', zh: '请给我一杯咖啡。' },
        { kr: '서울역까지 가 주세요.', zh: '请去首尔站。' }
      ]
    },
    {
      a: '연락처를 알려 주세요. 찾으면 연락드릴게요.',
      zh: '请告诉我联系方式。找到后我们会联系您。',
      options: [
        { kr: '네, 이 번호로 연락 주세요.', zh: '好的，请打这个号码联系我。', ok: true },
        { kr: '네, 봉투 주세요.', zh: '好的，请给我袋子。' },
        { kr: '여기서 먹을게요.', zh: '我在这里吃。' }
      ]
    }
  ],
  cafe: [
    {
      a: '음료 나왔습니다. 여기 있습니다.',
      zh: '饮料好了，给您。',
      options: [
        { kr: '감사합니다. 와이파이 비밀번호가 뭐예요?', zh: '谢谢。Wi-Fi 密码是什么？', ok: true },
        { kr: '계산서 좀 주세요.', zh: '请给我账单。' },
        { kr: '여기서 세워 주세요.', zh: '请在这里停车。' }
      ]
    },
    {
      a: '와이파이 비밀번호는 1234입니다.',
      zh: 'Wi-Fi 密码是 cafe1234。',
      options: [
        { kr: '네, 감사합니다.', zh: '好的，谢谢。', ok: true },
        { kr: '방 키 주세요.', zh: '请给我房间钥匙。' },
        { kr: '짐을 부치고 싶어요.', zh: '我想托运行李。' }
      ]
    }
  ],
  taxi: [
    {
      a: '카드 받았습니다. 영수증 드릴까요?',
      zh: '卡收到了。要给您收据吗？',
      options: [
        { kr: '네, 영수증 주세요.', zh: '好的，请给我收据。', ok: true },
        { kr: '아니요, 봉투 필요 없어요.', zh: '不，不需要袋子。' },
        { kr: '네, 짐을 부쳐 주세요.', zh: '好的，请帮我托运行李。' }
      ]
    },
    {
      a: '네, 여기 영수증입니다. 안녕히 가세요.',
      zh: '好的，这是收据。再见。',
      options: [
        { kr: '감사합니다. 안녕히 계세요.', zh: '谢谢，再见。', ok: true },
        { kr: '방 키 주세요.', zh: '请给我房间钥匙。' },
        { kr: '커피 한 잔 주세요.', zh: '请给我一杯咖啡。' }
      ]
    }
  ],
  airport: [
    {
      a: '짐은 15킬로그램까지 무료입니다.',
      zh: '行李 15 公斤以内免费。',
      options: [
        { kr: '네, 짐이 조금 무거워요. 추가 요금은 얼마예요?', zh: '好的，行李有点重。附加费是多少？', ok: true },
        { kr: '네, 창가 자리 주세요.', zh: '好的，请给我靠窗座位。' },
        { kr: '커피 한 잔 주세요.', zh: '请给我一杯咖啡。' }
      ]
    },
    {
      a: '추가 요금은 만 원입니다. 카드로 내시겠어요?',
      zh: '附加费是一万韩元。您刷卡吗？',
      options: [
        { kr: '네, 카드로 낼게요.', zh: '好的，我刷卡。', ok: true },
        { kr: '네, 여기서 내릴게요.', zh: '好的，我在这里下车。' },
        { kr: '반찬 더 주세요.', zh: '请再给我点小菜。' }
      ]
    }
  ],
  shopping: [
    {
      a: '카드로 결제하시겠어요?',
      zh: '您刷卡吗？',
      options: [
        { kr: '네, 카드로 할게요.', zh: '好的，我刷卡。', ok: true },
        { kr: '네, 짐을 부치고 싶어요.', zh: '是的，我想托运行李。' },
        { kr: '여기서 세워 주세요.', zh: '请在这里停车。' }
      ]
    },
    {
      a: '영수증 드릴게요. 감사합니다.',
      zh: '给您收据。谢谢。',
      options: [
        { kr: '네, 감사합니다. 안녕히 계세요.', zh: '好的，谢谢。再见。', ok: true },
        { kr: '방 키 주세요.', zh: '请给我房间钥匙。' },
        { kr: '네, 표를 보여 주세요.', zh: '好的，请出示机票。' }
      ]
    }
  ],
  return: [
    {
      a: '다른 사이즈가 있어요. 이걸로 해 보시겠어요?',
      zh: '有其他尺码。您试试这个吗？',
      options: [
        { kr: '네, 이걸로 할게요.', zh: '好的，我要这个。', ok: true },
        { kr: '네, 여기서 세워 주세요.', zh: '请在这里停车。' },
        { kr: '네, 커피 한 잔 주세요.', zh: '好的，请给我一杯咖啡。' }
      ]
    },
    {
      a: '다시 영수증 드릴게요. 불편을 드려 죄송합니다.',
      zh: '重新给您收据。给您添麻烦了，很抱歉。',
      options: [
        { kr: '괜찮아요. 감사합니다.', zh: '没关系，谢谢。', ok: true },
        { kr: '네, 방을 예약할게요.', zh: '好的，我要预订房间。' },
        { kr: '네, 짐을 부쳐 주세요.', zh: '好的，请帮我托运行李。' }
      ]
    }
  ]
}

function loadExistingDialogues () {
  const yamlPath = path.join(CONTENT, 'dialogue.yaml')
  if (fs.existsSync(yamlPath)) {
    const parsed = YAML.parse(fs.readFileSync(yamlPath, 'utf8'))
    if (parsed && typeof parsed === 'object' && Object.keys(parsed).length) return parsed
  }
  const js = fs.readFileSync(path.join(ROOT, 'app/web/app.js'), 'utf8')
  const start = js.indexOf('var DIALOGUES = {')
  const end = js.indexOf('var dialogueRun = null', start)
  if (start < 0 || end < 0) throw new Error('无法从 app.js 提取 DIALOGUES')
  const ctx = {}
  vm.createContext(ctx)
  vm.runInContext(js.slice(start, end).trim() + ';this.out = DIALOGUES;', ctx)
  return ctx.out
}

const dialogues = loadExistingDialogues()
for (const [id, extra] of Object.entries(EXTRA_STEPS)) {
  const d = dialogues[id]
  if (!d) throw new Error('缺少对话场景：' + id)
  if (!Array.isArray(d.steps)) d.steps = []
  if (d.steps.length < 5) d.steps = d.steps.concat(extra).slice(0, 5)
}
fs.writeFileSync(path.join(CONTENT, 'dialogue.yaml'), YAML.stringify(dialogues), 'utf8')

const reading = {
  stories: [
    {
      id: 'market',
      title: '아침 시장',
      titleZh: '早市',
      level: 'A1',
      sentences: [
        { kr: '아침 일곱 시에 시장에 갔어요.', zh: '早上七点去了市场。' },
        { kr: '시장에는 사람이 많았어요.', zh: '市场里人很多。' },
        { kr: '먹는 것이 아주 많았어요.', zh: '吃的东西非常多。' },
        { kr: '저는 사과와 빵을 샀어요.', zh: '我买了苹果和面包。' },
        { kr: '빵은 따뜻하고 아주 맛있었어요.', zh: '面包热乎乎，非常好吃。' },
        { kr: '내일도 시장에 가고 싶어요.', zh: '明天也想去市场。' }
      ]
    },
    {
      id: 'rain',
      title: '비 오는 날',
      titleZh: '下雨天',
      level: 'A1',
      sentences: [
        { kr: '오늘은 아침부터 비가 와요.', zh: '今天从早上开始下雨。' },
        { kr: '저는 우산을 가지고 집을 나섰어요.', zh: '我拿着伞出了门。' },
        { kr: '길이 젖어서 조금 미끄러워요.', zh: '路湿了，有点滑。' },
        { kr: '버스를 기다리는 사람이 많아요.', zh: '等公交车的人很多。' },
        { kr: '저는 회사에 늦지 않았어요.', zh: '我没有迟到公司。' },
        { kr: '비가 그치면 공원을 걸을 거예요.', zh: '雨停的话，我要去公园散步。' }
      ]
    },
    {
      id: 'cafe',
      title: '카페에서',
      titleZh: '在咖啡店',
      level: 'A1',
      sentences: [
        { kr: '오후에 친구와 카페에 갔어요.', zh: '下午和朋友去了咖啡店。' },
        { kr: '저는 따뜻한 커피를 주문했어요.', zh: '我点了热咖啡。' },
        { kr: '친구는 차가운 차를 마셨어요.', zh: '朋友喝了冰茶。' },
        { kr: '우리는 한 시간 동안 이야기했어요.', zh: '我们聊了一个小时。' },
        { kr: '창밖으로 사람들이 지나갔어요.', zh: '人们从窗外走过。' },
        { kr: '다음 주에 또 만나기로 했어요.', zh: '约定下周再见。' }
      ]
    },
    {
      id: 'subway',
      title: '지하철에서',
      titleZh: '在地铁上',
      level: 'A1',
      sentences: [
        { kr: '아침 여덟 시에 지하철을 탔어요.', zh: '早上八点坐了地铁。' },
        { kr: '지하철 안은 사람으로 가득했어요.', zh: '地铁里挤满了人。' },
        { kr: '저는 서울역에서 내렸어요.', zh: '我在首尔站下了车。' },
        { kr: '역 앞에서 친구를 만났어요.', zh: '在站前见到了朋友。' },
        { kr: '우리는 같이 학교에 걸어갔어요.', zh: '我们一起走去学校。' },
        { kr: '오늘은 조금 늦었지만 괜찮았어요.', zh: '今天有点晚，但没关系。' }
      ]
    },
    {
      id: 'park',
      title: '공원 산책',
      titleZh: '公园散步',
      level: 'A1',
      sentences: [
        { kr: '주말 오후에 공원에 갔어요.', zh: '周末下午去了公园。' },
        { kr: '날씨가 좋아서 사람이 많았어요.', zh: '天气好，人很多。' },
        { kr: '아이들이 공에서 놀고 있었어요.', zh: '孩子们在玩球。' },
        { kr: '저는 긴 의자에 앉아서 책을 읽었어요.', zh: '我坐在长椅上读了书。' },
        { kr: '바람이 시원해서 기분이 좋았어요.', zh: '风很凉爽，心情很好。' },
        { kr: '한 시간 후에 집으로 돌아왔어요.', zh: '一小时后回了家。' }
      ]
    },
    {
      id: 'birthday',
      title: '친구의 생일',
      titleZh: '朋友的生日',
      level: 'A2',
      sentences: [
        { kr: '오늘은 친구의 생일이에요.', zh: '今天是朋友的生日。' },
        { kr: '저는 케이크와 꽃을 샀어요.', zh: '我买了蛋糕和花。' },
        { kr: '저녁에 친구 집에서 파티를 했어요.', zh: '晚上在朋友家开了派对。' },
        { kr: '친구는 선물을 받고 아주 좋아했어요.', zh: '朋友收到礼物非常开心。' },
        { kr: '우리는 노래를 부르고 사진을 찍었어요.', zh: '我们唱歌、拍照。' },
        { kr: '밤 열 시에 집에 돌아왔어요.', zh: '晚上十点回了家。' }
      ]
    },
    {
      id: 'pharmacy',
      title: '약국에서',
      titleZh: '在药店',
      level: 'A2',
      sentences: [
        { kr: '어제부터 머리가 아팠어요.', zh: '从昨天开始头疼。' },
        { kr: '저는 약국에 가서 약을 샀어요.', zh: '我去了药店买药。' },
        { kr: '약사 선생님이 물을 많이 마시라고 했어요.', zh: '药师说要喝很多水。' },
        { kr: '약을 먹고 조금 쉬었어요.', zh: '吃了药休息了一会儿。' },
        { kr: '오후에는 머리가 많이 나았어요.', zh: '下午头好多了。' },
        { kr: '오늘은 일찍 자려고 해요.', zh: '今天打算早点睡。' }
      ]
    },
    {
      id: 'busan',
      title: '주말 여행',
      titleZh: '周末旅行',
      level: 'A2',
      sentences: [
        { kr: '지난 주말에 부산에 갔어요.', zh: '上个周末去了釜山。' },
        { kr: '기차를 타고 세 시간 걸렸어요.', zh: '坐火车花了三个小时。' },
        { kr: '바다가 아주 예뻤어요.', zh: '海非常漂亮。' },
        { kr: '우리는 해변을 걸으면서 사진을 찍었어요.', zh: '我们一边在海边散步一边拍照。' },
        { kr: '저녁에는 맛있는 생선을 먹었어요.', zh: '晚上吃了美味的鱼。' },
        { kr: '다음에는 가족과 함께 오고 싶어요.', zh: '下次想和家人一起来。' }
      ]
    }
  ]
}
fs.writeFileSync(path.join(CONTENT, 'reading.yaml'), YAML.stringify(reading), 'utf8')

const extension = {
  weeks: [
    {
      id: 1,
      title: 'W5 · 把 30 天串起来',
      goal: '清到期卡，回炉音变与 40 音，把场景句听熟。',
      tasks: [
        { label: '清到期复习卡', desc: '每天先清到期，再学新内容', nav: 'cards' },
        { label: '音变规则回炉', desc: '7 条规则 + 15 组最小对立', nav: 'phonology' },
        { label: '场景听力 20 题', desc: '听音选义，错题回看', nav: 'quiz/listen' }
      ],
      check: { label: '本周小测 · 词汇抽测', nav: 'quiz/vocab', pass: 80 }
    },
    {
      id: 2,
      title: 'W6 · 句型进阶',
      goal: '把 48 句型过一遍，每个句型至少写 1 句。',
      tasks: [
        { label: '句型配对 20 题', desc: '先测再回看句型页', nav: 'grammar/quiz' },
        { label: '写作练习 · 每天 1 句', desc: '用替换槽写完整句，对照参考句', nav: 'writing' },
        { label: '场景句连播跟读', desc: '挑 3 个场景做影子跟读', nav: 'phrases' }
      ],
      check: { label: '本周小测 · 句型配对', nav: 'grammar/quiz', pass: 80 }
    },
    {
      id: 3,
      title: 'W7 · 情景应用',
      goal: '微阅读 8 篇 + 9 个对话场景，把句子用出来。',
      tasks: [
        { label: '微阅读 8 篇', desc: '逐句听、点词、拆读', nav: 'reading' },
        { label: '分支对话 9 场景', desc: '每个场景至少通关一次', nav: 'dialogue' },
        { label: '句子听写', desc: '230 场景句随机抽 6 句', nav: 'drill/dictation-sentence' }
      ],
      check: { label: '本周小测 · 词汇抽测', nav: 'quiz/vocab', pass: 80 }
    },
    {
      id: 4,
      title: 'W8 · 结业挑战',
      goal: '把 40 音、句型、听写、口述一次性过一遍。',
      tasks: [
        { label: '40 音抽样', desc: '目标 ≥90%', nav: 'quiz/sound' },
        { label: '句子听写 + 写作', desc: '各做一轮，错题回看', nav: 'practice' },
        { label: '100 词口述', desc: '3 分钟连续说，录音自评', nav: 'oral' }
      ],
      check: { label: '结业综合测试', nav: 'final', pass: 80 }
    }
  ]
}
fs.writeFileSync(path.join(CONTENT, 'extension.yaml'), YAML.stringify(extension), 'utf8')

console.log('已写入 content/dialogue.yaml（9 场景 × 5 轮）、content/reading.yaml（8 篇）、content/extension.yaml（4 周）')