(function () {
  'use strict'

  var C = window.__CONTENT__
  var app = document.getElementById('app')
  if (!C || !app) {
    if (app) app.innerHTML = '<div style="padding:40px;font:16px sans-serif">内容包缺失：请先运行 npm run build:web</div>'
    return
  }

  var CARDS = C.cards
  var PATTERN_COUNT = C.grammar.patterns.length
  var PLAN = C.plan.days
  var MS = 86400000
  var KEY = 'hangul30.state.v1'
  var SESSION_KEY = 'hangul30.session.v2'
  var LAST_SESSION_KEY = 'hangul30.last-session.v2'
  var pendingImportMode = 'replace'
  var DECK = {
    'hangul.letters': '字母',
    'phonology.rules': '音变',
    'phonology.finals': '收音',
    'grammar.pattern': '句型',
    'vocab.core': '词汇',
    'vocab.false-friend': '易混词',
    custom: '自制卡'
  }
  var CLASS_ZH = {
    plain: '松音', tense: '紧音', aspirated: '送气音', 'nasal-liquid': '鼻音 / 流音',
    basic: '基本元音', 'y-series': 'ㅑ 系元音', 'w-series': 'ㅘ 系元音', compound: '复合元音'
  }
  var POS_ZH = {
    n: '名词', v: '动词', adj: '形容词', adv: '副词', num: '数词',
    pron: '代词', phrase: '短语', det: '冠形词'
  }
  var SPEAK_DIMS = [
    { k: 'fluency', label: '流利度', hint: '卡顿 / 语速' },
    { k: 'linking', label: '连音', hint: '连读 / 收尾' },
    { k: 'intonation', label: '语调', hint: '起伏 / 句尾' },
    { k: 'accuracy', label: '准确度', hint: '发音 / 收音' }
  ]
  var F = window.FSRS
  var engine = F ? F.fsrs({
    request_retention: 0.9,
    maximum_interval: 60,
    enable_fuzz: false,
    enable_short_term: false,
    learning_steps: [],
    relearning_steps: []
  }) : null
  var NAV = [
    ['today', '今日', 'today'],
    ['cards', '卡片', 'cards'],
    ['letters', '字母', 'letters'],
    ['phrases', '场景', 'phrases'],
    ['speak', '跟读', 'speak'],
    ['stats', '进度', 'stats']
  ]
  var ICONS = {
    today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
    cards: '<rect x="4" y="7" width="12" height="14" rx="2"/><path d="M8 7V4h12v12h-4"/><path d="M7 12h6M7 16h4"/>',
    letters: '<path d="M4 5.5C6.5 4.5 9 4.5 12 6.5v13c-3-2-4.5-2-8-1V5.5z"/><path d="M20 5.5C17.5 4.5 15 4.5 12 6.5v13c3-2 4.5-2 8-1V5.5z"/>',
    phrases: '<path d="M4 5h16v10H9l-5 4V5z"/><path d="M8 9h8M8 12h5"/>',
    speak: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>',
    stats: '<path d="M4 20V10M9 20V4M14 20V13M19 20V7"/>',
    check: '<circle cx="12" cy="13" r="7"/><path d="M12 9v4l3 2M9 2h6"/>',
    review: '<path d="M4 10a8 8 0 1 1 2.3 6.7"/><path d="M4 4v6h6"/>',
    final: '<path d="M5 3v18M5 4h11l-2 4 2 4H5"/>',
    spell: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/><path d="M11 7h2a2 2 0 0 1 2 2v2"/>',
    grammar: '<path d="M5 7h5v6H5V7zM5 7c0 6-1 8-3 9M15 7h4v6h-4V7zM15 7c0 6-1 8-3 9"/>',
    phonology: '<path d="M2 12h3l2-5 3 10 3-7 2 2h5"/>',
    numbers: '<path d="M9 3 7 21M17 3l-2 18M4 9h16M3 15h16"/>',
    sound: '<path d="M4 12h2M8 8v8M12 5v14M16 9v6M20 11v2"/>',
    play: '<path d="M9 6v12l10-6-10-6z"/>',
    vocab: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 9h6M9 13h4"/>',
    passive: '<path d="M2 12s4-6 10-6 10 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/>',
    listen: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="13" width="4" height="7" rx="1.6"/><rect x="17" y="13" width="4" height="7" rx="1.6"/>',
    pairs: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
    dialogue: '<path d="M3 4h12v8H7l-4 3V4z"/><path d="M10 12h11v7h-3l-3 3v-3h-5v-7z"/>',
    intro: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
    library: '<path d="M6 3h12v18l-6-4-6 4V3z"/>',
    method: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5 13 13l-4.5 2.5L11 11z"/>'
  }

  var CP_DAYS = [7, 14, 21, 30]
  var WEEK_BUDGET = [79, 96, 104, 36]
  var navReturn = null
  // 今日三段计划分别落到具体页面；顺序为 新内容 / 开口产出 / 复习重点
  var PLAN_LINKS = {
    1: ['letters', 'check', 'quiz/sound'],
    2: ['letters', 'quiz/pairs', 'letters'],
    3: ['letters', 'speak', 'letters'],
    4: ['letters', 'quiz/pairs', 'quiz/pairs'],
    5: ['letters', 'quiz/finals', 'letters'],
    6: ['phonology', 'phonology', 'quiz/finals'],
    7: ['phonology', 'quiz/pairs', 'cards'],
    8: ['phrases', 'intro', 'quiz/sound'],
    9: ['numbers', 'numbers', 'numbers'],
    10: ['cards', 'speak', 'numbers'],
    11: ['phrases', 'phrases', 'phrases'],
    12: ['phrases', 'phrases', 'phrases'],
    13: ['phrases', 'phrases', 'phrases'],
    14: ['dialogue', 'dialogue', 'phrases'],
    15: ['grammar', 'grammar', 'quiz/vocab'],
    16: ['grammar', 'grammar', 'grammar'],
    17: ['grammar', 'grammar', 'grammar'],
    18: ['grammar', 'grammar', 'grammar'],
    19: ['grammar', 'grammar', 'grammar'],
    20: ['grammar', 'grammar', 'grammar'],
    21: ['grammar', 'grammar', 'grammar'],
    22: ['intro', 'intro', 'cards'],
    23: ['speak', 'speak', 'intro'],
    24: ['dialogue', 'dialogue', 'phrases'],
    25: ['dialogue', 'dialogue', 'dialogue'],
    26: ['dialogue', 'intro', 'grammar'],
    27: ['dialogue', 'dialogue', 'phrases'],
    28: ['review', 'review', 'review'],
    29: ['intro', 'intro', 'intro'],
    30: ['final', 'oral', 'final']
  }
  var RATING_NAME = { again: '忘记', hard: '模糊', good: '记住', easy: '简单' }
  var JAMO_CHO = ['ㄱ','ㄲ','ㄴ','ㄷ','ㄸ','ㄹ','ㅁ','ㅂ','ㅃ','ㅅ','ㅆ','ㅇ','ㅈ','ㅉ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ']
  var JAMO_JUNG = ['ㅏ','ㅐ','ㅑ','ㅒ','ㅓ','ㅔ','ㅕ','ㅖ','ㅗ','ㅘ','ㅙ','ㅚ','ㅛ','ㅜ','ㅝ','ㅞ','ㅟ','ㅠ','ㅡ','ㅢ','ㅣ']
  var JAMO_JONG = ['', 'ㄱ','ㄲ','ㄳ','ㄴ','ㄵ','ㄶ','ㄷ','ㄹ','ㄺ','ㄻ','ㄼ','ㄽ','ㄾ','ㄿ','ㅀ','ㅁ','ㅂ','ㅄ','ㅅ','ㅆ','ㅇ','ㅈ','ㅊ','ㅋ','ㅌ','ㅍ','ㅎ']
  var CHECK_WORDS = []
  ;(C.phonology && C.phonology.rules || []).forEach(function (rule) {
    (rule.examples || []).forEach(function (e) {
      CHECK_WORDS.push({ kr: e.written, zh: e.zh, pronounced: e.pronounced, rule: rule.id })
    })
  })
  var SPELL_WORDS = CHECK_WORDS.filter(function (w) {
    return w.kr && w.kr.length >= 2 && w.kr.length <= 4 &&
      !!(C.audioMap && (C.audioMap[w.pronounced] || C.audioMap[w.kr]))
  })
  var PHONO_ITEMS = []
  ;(C.phonology && C.phonology.rules || []).forEach(function (rule) {
    (rule.examples || []).forEach(function (e, i) {
      PHONO_ITEMS.push({
        rule: rule.id, ruleName: rule.name, written: e.written, pronounced: e.pronounced, zh: e.zh,
        idx: i
      })
    })
  })
  var FINAL_ITEMS = []
  ;(C.phonology && C.phonology.finalSounds || []).forEach(function (f) {
    if (!f.example) return
    FINAL_ITEMS.push({
      final: f.id, letter: f.letter, sound: f.sound, family: f.family, title: f.title, tip: f.tip,
      written: f.example.kr, zh: f.example.zh, audio: f.audio,
      label: f.letter + ' ' + f.sound
    })
  })
  var FINAL_WORDS = (C.phonology && C.phonology.finalWords) || []
  var MINIMAL_PAIRS = (C.phonology && C.phonology.minimalPairs) || []
  var METHOD = C.method || null
  var NUMBERS = C.numbers || null
  var PASSIVE = (C.passive && C.passive.words) || []
  var INTRO_SCENE = (C.phrases.scenes || []).filter(function (s) { return s.id === 'intro' })[0] || null
  function hasOfflineAudio(text) { return !!(text && C.audioMap && C.audioMap[text]) }
  var CURRICULUM = C.curriculum || { levels: [], units: [], textbooks: [], irregulars: [] }
  var WRITINGLAB = C.writinglab || { tasks: [] }
  var EXAM = C.exam || { sets: [] }
  var EXTRAS = C.extras || { culture: [], hanja: [] }
  var COURSE_LEVELS = CURRICULUM.levels || []
  var COURSE_UNITS = CURRICULUM.units || []
  var WRITING_TASKS = WRITINGLAB.tasks || []
  var EXAM_SETS = EXAM.sets || []
  function courseUnitsOf(level) { return COURSE_UNITS.filter(function (u) { return u.level === level }).sort(function (a, b) { return a.order - b.order }) }
  function courseUnitById(id) { return COURSE_UNITS.filter(function (u) { return u.id === id })[0] || null }
  function courseLevelById(id) { return COURSE_LEVELS.filter(function (l) { return l.id === id })[0] || COURSE_LEVELS[0] || { id: 'L1', title: 'L1 · 入门' } }
  function courseUnitDone(id) { return !!(state.course && state.course.done && state.course.done[id]) }
  function courseUnitsDone(level) { return courseUnitsOf(level).filter(function (u) { return courseUnitDone(u.id) }).length }
  function nextCourseUnit(levelId) {
    var lv = levelId || (state.course && state.course.level) || 'L1'
    var list = courseUnitsOf(lv)
    var found = list.filter(function (u) { return !courseUnitDone(u.id) })[0]
    if (found) return found
    var li = COURSE_LEVELS.findIndex(function (l) { return l.id === lv })
    if (li >= 0 && li < COURSE_LEVELS.length - 1) {
      var nextLv = COURSE_LEVELS[li + 1].id
      return courseUnitsOf(nextLv).filter(function (u) { return !courseUnitDone(u.id) })[0] || null
    }
    return null
  }
  function grammarPointList() {
    var out = []
    ;((C.grammar && C.grammar.patterns) || []).forEach(function (p) {
      out.push({ id: 'pat-' + p.id, level: 'L1–L2', point: p.pattern || p.title || '', zh: p.zh || p.meaning || '', exampleKr: (p.examples && p.examples[0] && (p.examples[0].kr || p.examples[0])) || '', exampleZh: '', source: '核心句型', unitId: '' })
    })
    COURSE_UNITS.forEach(function (u) {
      ;(u.grammar || []).forEach(function (g) {
        out.push({ id: g.id, level: u.level, point: g.point, zh: g.zh, exampleKr: g.exampleKr, exampleZh: g.exampleZh, formula: g.formula, tip: g.tip, source: u.title, unitId: u.id })
      })
    })
    return out
  }
  var GRAMMAR_ALL = grammarPointList()
  function vocabLevelList() {
    var out = []
    var seen = {}
    ;(C.vocab && C.vocab.words || []).forEach(function (w) {
      var k = w.kr
      if (!k || seen[k]) return
      seen[k] = 1
      out.push({ kr: w.kr, zh: w.zh, pos: w.pos || 'n', level: '入门主线', day: w.day || 0 })
    })
    COURSE_UNITS.forEach(function (u) {
      ;(u.vocab || []).forEach(function (v) {
        if (seen[v.kr]) return
        seen[v.kr] = 1
        out.push({ kr: v.kr, zh: v.zh, pos: v.pos || 'n', level: u.level, unit: u.id, unitTitle: u.title })
      })
    })
    return out
  }
  var VOCAB_LEVEL_ALL = vocabLevelList()
  var LAB_UI = { examSet: '', examAns: {}, examDone: false, examStart: 0, examLimitMin: 0, placementAns: {}, placementIdx: 0, placementMode: false, unitPick: {}, courseQ: '' }

  /* ---------- 状态 ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n }
  function dateKey(d) {
    d = d || new Date()
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate())
  }
  function dateKeyOfDay(n) {
    var base = state && state.startDate ? new Date(state.startDate + 'T00:00:00') : new Date()
    var d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + (Math.max(1, Number(n) || 1) - 1))
    return dateKey(d)
  }
  function normalizeReviewLog(raw) {
    var out = {}
    if (!raw || typeof raw !== 'object') return out
    Object.keys(raw).filter(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k) }).sort().slice(-30).forEach(function (k) {
      var arr = Array.isArray(raw[k]) ? raw[k] : []
      out[k] = arr.filter(function (e) {
        return e && typeof e === 'object' && typeof e.id === 'string' && e.id &&
          typeof e.at === 'string' && RATING_NAME[e.q]
      }).slice(-200).map(function (e) {
        return { id: e.id, at: e.at, q: e.q, new: e.new ? 1 : 0, due: e.due ? 1 : 0 }
      })
    })
    return out
  }
  function normalizeSearchRecent(arr) {
    if (!Array.isArray(arr)) return []
    var out = [], seen = {}
    arr.forEach(function (x) {
      var v = String(x == null ? '' : x).replace(/\s+/g, ' ').trim().slice(0, 60)
      if (!v) return
      var low = v.toLowerCase()
      if (seen[low]) return
      seen[low] = 1
      out.push(v)
    })
    return out.slice(0, 6)
  }

  function defaultState() {
    return {
      startDate: dateKey(),
      onboardedAt: null,
      lastBackupAt: null,
      lastBackupPrompt: null,
      searchRecent: [],
      seen: {},
      log: {},
      reviewLog: {},
      settings: { newLimit: 14, showZh: true, shadowRate: 0.8, dailyGoal: 15, reminderOn: true, reviewCap: 60, playerRate: 1, playerLoop: false },
      ui: { letterTab: 'consonant', phraseRole: 'off', reviewWrong: false, lastLetter: '' },
      letters: { seen: {}, traceBest: {} },
      planDone: {},
      dueServed: {},
      aheadDate: null,
      freezeDays: {},
      lastFreezeAt: null,
      mistakes: [],
      drills: { runs: [], last: {} },
      speak: { count: 0, scene: 'greeting', idx: 0, ratings: {}, heard: {}, lastAt: null },
      check: { runs: [], last: null },
      checkpoints: {},
      quizzes: {},
      final: { runs: [], last: null },
      oral: { attempts: [], last: null },
      dialogue: { best: {}, runs: [], ratings: {} },
      journal: { notes: {}, taken: {}, savedAt: {} },
      writing: { drafts: {}, runs: [] },
      wordbook: [],
      reading: { read: {}, last: null, progress: {}, quiz: {} },
      radio: { heard: {} },
      extension: { done: {}, manual: {} },
      typing: { runs: [], last: null, passed: {} },
      grammar: { practiced: {}, correct: {}, wrong: {}, quizRuns: [], quizLast: null },
      spell: { cho: 'ㄱ', jung: 'ㅏ', jong: '', out: '', runs: [], last: null },
      phonology: { runs: [], last: null, listenRuns: [], listenLast: null, finalRuns: [], finalLast: null },
      method: { gates: {} },
      intro: { attempts: [] },
      library: { refs: [], drafts: [] },
      recordings: [],
      customCards: [],
      village: { lessons: {}, listenLog: [], listenBest: {}, confusion: {}, last: null },
      grammarLab: { fav: {}, wrong: [], last: null },
      studio: { log: [], translate: {}, imitate: {}, topics: {}, oral: {}, retell: {}, skits: {}, voicebox: {}, arcadeBest: 0, typeRuns: [] },
      wordpacks: { viewed: {}, spell: {}, quiz: {}, stats: {} },
      dict: { recent: [], fav: {} },
      readingPlus: { done: {}, quiz: {}, fav: [] },
      myArticles: { items: [] },
      radioDaily: { heard: {}, fav: {}, added: {}, lastDate: '', streak: 0, lastListen: '' },
      day90: { done: {} },
      planSteps: { days: {} },
      ngplus: { mode: '', runs: [] },
      course: { level: 'L1', unit: '', done: {}, quiz: {}, lastUnit: '' },
      writingLab: { drafts: {}, results: {}, checks: {}, selected: 'w-01' },
      exam: { runs: [], best: {} },
      placement: { last: null, history: [] }
    }
  }
    function normalizePartCore(s, d) {
    return {
    startDate: typeof s.startDate === 'string' ? s.startDate : d.startDate,
    onboardedAt: typeof s.onboardedAt === 'string' && s.onboardedAt ? s.onboardedAt
        : (s.seen && typeof s.seen === 'object' && Object.keys(s.seen).length ? 'legacy' : null),
    lastBackupAt: typeof s.lastBackupAt === 'string' ? s.lastBackupAt : null,
    lastBackupPrompt: typeof s.lastBackupPrompt === 'string' ? s.lastBackupPrompt : null,
    searchRecent: normalizeSearchRecent(s.searchRecent),
    seen: s.seen && typeof s.seen === 'object' ? s.seen : {},
    log: s.log && typeof s.log === 'object' ? s.log : {},
    reviewLog: normalizeReviewLog(s.reviewLog),
    settings: {
        newLimit: Math.max(4, Math.min(30, Number(s.settings && s.settings.newLimit) || d.settings.newLimit)),
        showZh: s.settings && s.settings.showZh === false ? false : true,
        shadowRate: Number(s.settings && s.settings.shadowRate) === 1 ? 1 : 0.8,
        dailyGoal: [10, 15, 20, 30].indexOf(Number(s.settings && s.settings.dailyGoal)) >= 0 ? Number(s.settings.dailyGoal) : d.settings.dailyGoal,
        reminderOn: s.settings && s.settings.reminderOn === false ? false : true,
        reviewCap: [40, 60, 90, 120].indexOf(Number(s.settings && s.settings.reviewCap)) >= 0 ? Number(s.settings.reviewCap) : d.settings.reviewCap,
        playerRate: [0.75, 1, 1.25].indexOf(Number(s.settings && s.settings.playerRate)) >= 0 ? Number(s.settings.playerRate) : d.settings.playerRate,
        playerLoop: !!(s.settings && s.settings.playerLoop)
      }
    }
  }

  function normalizePartPlan(s, d) {
    return {
    planDone: (function () {
        var out = {}, raw = s.planDone && typeof s.planDone === 'object' ? s.planDone : {}
        Object.keys(raw).filter(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k) }).sort().slice(-60).forEach(function (k) {
          var arr = Array.isArray(raw[k]) ? raw[k] : []
          out[k] = [!!arr[0], !!arr[1], !!arr[2]]
        })
        return out
      })(),
    dueServed: (function () {
        var out = {}, raw = s.dueServed && typeof s.dueServed === 'object' ? s.dueServed : {}
        Object.keys(raw).filter(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k) }).sort().slice(-60).forEach(function (k) {
          var ids = {}, arr = Array.isArray(raw[k]) ? raw[k] : []
          out[k] = arr.filter(function (id) {
            if (typeof id !== 'string' || !id || ids[id]) return false
            ids[id] = true
            return true
          }).slice(-200)
        })
        return out
      })(),
    aheadDate: typeof s.aheadDate === 'string' ? s.aheadDate : null,
    freezeDays: (function () {
        var out = {}, raw = s.freezeDays && typeof s.freezeDays === 'object' ? s.freezeDays : {}
        Object.keys(raw).filter(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k) && raw[k] }).sort().slice(-60).forEach(function (k) { out[k] = true })
        return out
      })(),
    lastFreezeAt: typeof s.lastFreezeAt === 'string' ? s.lastFreezeAt : null,
    mistakes: (function () {
        var raw = Array.isArray(s.mistakes) ? s.mistakes : [], seen = {}, out = []
        raw.forEach(function (m) {
          if (!m || typeof m !== 'object' || !m.mode || !m.target) return
          var key = String(m.mode) + '|' + String(m.target) + '|' + String(m.answer || '')
          if (seen[key]) return
          seen[key] = true
          out.push({
            key: key,
            mode: String(m.mode).slice(0, 24),
            target: String(m.target).slice(0, 120),
            prompt: typeof m.prompt === 'string' ? m.prompt.slice(0, 220) : '',
            answer: String(m.answer || '').slice(0, 160),
            choice: String(m.choice || '').slice(0, 160),
            zh: typeof m.zh === 'string' ? m.zh.slice(0, 220) : '',
            audio: typeof m.audio === 'string' ? m.audio.slice(0, 160) : '',
            at: typeof m.at === 'string' ? m.at : '',
            count: Math.max(1, Number(m.count) || 1)
          })
        })
        return out.slice(-80)
      })(),
    ui: {
        letterTab: s.ui && s.ui.letterTab === 'vowel' ? 'vowel' : 'consonant',
        phraseRole: s.ui && ['A', 'B'].indexOf(s.ui.phraseRole) >= 0 ? s.ui.phraseRole : 'off',
        reviewWrong: !!(s.ui && s.ui.reviewWrong),
        lastLetter: s.ui && typeof s.ui.lastLetter === 'string' ? s.ui.lastLetter : '',
        decodeScene: s.ui && typeof s.ui.decodeScene === 'string' ? s.ui.decodeScene : '',
        decodeIdx: Math.max(0, Number(s.ui && s.ui.decodeIdx) || 0)
      }
    }
  }

  function normalizePartLettersSpeak(s, d) {
    return {
    letters: {
        seen: s.letters && s.letters.seen && typeof s.letters.seen === 'object' ? s.letters.seen : {},
        traceBest: s.letters && s.letters.traceBest && typeof s.letters.traceBest === 'object' ? s.letters.traceBest : {}
      },
    speak: {
        count: Math.max(0, Number(s.speak && s.speak.count) || 0),
        scene: s.speak && typeof s.speak.scene === 'string' ? s.speak.scene : 'greeting',
        idx: Math.max(0, Number(s.speak && s.speak.idx) || 0),
        ratings: s.speak && s.speak.ratings && typeof s.speak.ratings === 'object' ? s.speak.ratings : {},
        heard: s.speak && s.speak.heard && typeof s.speak.heard === 'object' ? s.speak.heard : {},
        lastAt: s.speak && typeof s.speak.lastAt === 'string' ? s.speak.lastAt : null
      },
    check: {
        runs: s.check && Array.isArray(s.check.runs) ? s.check.runs.slice(-12) : [],
        last: s.check && s.check.last && typeof s.check.last === 'object' ? s.check.last : null
      },
    checkpoints: s.checkpoints && typeof s.checkpoints === 'object' ? s.checkpoints : {},
    quizzes: s.quizzes && typeof s.quizzes === 'object' ? s.quizzes : {},
    final: {
        runs: s.final && Array.isArray(s.final.runs) ? s.final.runs.slice(-6) : [],
        last: s.final && s.final.last && typeof s.final.last === 'object' ? s.final.last : null
      },
    oral: {
        attempts: s.oral && Array.isArray(s.oral.attempts) ? s.oral.attempts.slice(-6) : [],
        last: s.oral && s.oral.last && typeof s.oral.last === 'object' ? s.oral.last : null
      }
    }
  }

  function normalizePartDialogueWrite(s, d) {
    return {
    dialogue: {
        best: s.dialogue && s.dialogue.best && typeof s.dialogue.best === 'object' ? s.dialogue.best : {},
        runs: s.dialogue && Array.isArray(s.dialogue.runs) ? s.dialogue.runs.slice(-12) : [],
        ratings: s.dialogue && s.dialogue.ratings && typeof s.dialogue.ratings === 'object' ? s.dialogue.ratings : {}
      },
    journal: {
        notes: s.journal && s.journal.notes && typeof s.journal.notes === 'object' ? s.journal.notes : {},
        taken: s.journal && s.journal.taken && typeof s.journal.taken === 'object' ? s.journal.taken : {},
        savedAt: s.journal && s.journal.savedAt && typeof s.journal.savedAt === 'object' ? s.journal.savedAt : {}
      },
    writing: {
        drafts: s.writing && s.writing.drafts && typeof s.writing.drafts === 'object' && !Array.isArray(s.writing.drafts) ? s.writing.drafts : {},
        runs: s.writing && Array.isArray(s.writing.runs) ? s.writing.runs.slice(-20) : []
      },
    wordbook: (Array.isArray(s.wordbook) ? s.wordbook : []).filter(function (w) {
        return w && typeof w === 'object' && typeof w.kr === 'string' && w.kr
      }).slice(-300),
    reading: {
        read: s.reading && s.reading.read && typeof s.reading.read === 'object' ? s.reading.read : {},
        last: s.reading && typeof s.reading.last === 'string' ? s.reading.last : null,
        progress: s.reading && s.reading.progress && typeof s.reading.progress === 'object' ? s.reading.progress : {},
        quiz: s.reading && s.reading.quiz && typeof s.reading.quiz === 'object' ? s.reading.quiz : {}
      }
    }
  }

  function normalizePartRadioGrammar(s, d) {
    return {
    radio: {
        heard: (function () {
          var out = {}, raw = s.radio && s.radio.heard && typeof s.radio.heard === 'object' ? s.radio.heard : {}
          Object.keys(raw).slice(0, 20).forEach(function (k) {
            var arr = Array.isArray(raw[k]) ? raw[k] : []
            out[k] = arr.map(Number).filter(function (n, i, a) { return isFinite(n) && n >= 0 && n < 20 && a.indexOf(n) === i }).sort(function (a, b) { return a - b })
          })
          return out
        })()
      },
    extension: {
        done: s.extension && s.extension.done && typeof s.extension.done === 'object' ? s.extension.done : {},
        manual: s.extension && s.extension.manual && typeof s.extension.manual === 'object' ? s.extension.manual : {}
      },
    typing: {
        runs: s.typing && Array.isArray(s.typing.runs) ? s.typing.runs.slice(-12) : [],
        last: s.typing && s.typing.last && typeof s.typing.last === 'object' ? s.typing.last : null,
        passed: s.typing && s.typing.passed && typeof s.typing.passed === 'object' ? s.typing.passed : {}
      },
    grammar: {
        practiced: s.grammar && s.grammar.practiced && typeof s.grammar.practiced === 'object' ? s.grammar.practiced : {},
        correct: s.grammar && s.grammar.correct && typeof s.grammar.correct === 'object' ? s.grammar.correct : {},
        wrong: s.grammar && s.grammar.wrong && typeof s.grammar.wrong === 'object' ? s.grammar.wrong : {},
        quizRuns: s.grammar && Array.isArray(s.grammar.quizRuns) ? s.grammar.quizRuns.slice(-12) : [],
        quizLast: s.grammar && s.grammar.quizLast && typeof s.grammar.quizLast === 'object' ? s.grammar.quizLast : null
      },
    spell: {
        cho: s.spell && JAMO_CHO.indexOf(s.spell.cho) >= 0 ? s.spell.cho : 'ㄱ',
        jung: s.spell && JAMO_JUNG.indexOf(s.spell.jung) >= 0 ? s.spell.jung : 'ㅏ',
        jong: s.spell && JAMO_JONG.indexOf(s.spell.jong) >= 0 ? s.spell.jong : '',
        out: s.spell && typeof s.spell.out === 'string' ? s.spell.out.slice(0, 80) : '',
        runs: s.spell && Array.isArray(s.spell.runs) ? s.spell.runs.slice(-12) : [],
        last: s.spell && s.spell.last && typeof s.spell.last === 'object' ? s.spell.last : null
      }
    }
  }

  function normalizePartPhonologyMethod(s, d) {
    return {
    phonology: {
        runs: s.phonology && Array.isArray(s.phonology.runs) ? s.phonology.runs.slice(-12) : [],
        last: s.phonology && s.phonology.last && typeof s.phonology.last === 'object' ? s.phonology.last : null,
        listenRuns: s.phonology && Array.isArray(s.phonology.listenRuns) ? s.phonology.listenRuns.slice(-12) : [],
        listenLast: s.phonology && s.phonology.listenLast && typeof s.phonology.listenLast === 'object' ? s.phonology.listenLast : null,
        finalRuns: s.phonology && Array.isArray(s.phonology.finalRuns) ? s.phonology.finalRuns.slice(-12) : [],
        finalLast: s.phonology && s.phonology.finalLast && typeof s.phonology.finalLast === 'object' ? s.phonology.finalLast : null
      },
    method: (function () {
        var out = {}
        var raw = s.method && s.method.gates && typeof s.method.gates === 'object' ? s.method.gates : {}
        Object.keys(raw).forEach(function (id) {
          var g = raw[id]
          if (!g || typeof g !== 'object') return
          var best = Math.max(0, Math.min(5, Math.floor(Number(g.best) || 0)))
          out[id] = { best: best, passed: !!g.passed, at: typeof g.at === 'string' ? g.at : '' }
        })
        return { gates: out }
      })()
    }
  }

  function normalizePartIntroLibrary(s, d) {
    return {
    intro: {
        attempts: s.intro && Array.isArray(s.intro.attempts) ? s.intro.attempts.slice(-4) : []
      },
    library: {
        refs: (s.library && Array.isArray(s.library.refs) ? s.library.refs : []).filter(function (r) {
          return r && typeof r === 'object' && typeof r.id === 'string'
        }).slice(0, 100).map(function (r) {
          return {
            id: r.id,
            platform: ['douyin', 'bilibili', 'other'].indexOf(r.platform) >= 0 ? r.platform : 'other',
            creator: typeof r.creator === 'string' ? r.creator : '',
            url: typeof r.url === 'string' ? r.url : '',
            title: typeof r.title === 'string' ? r.title : '',
            learned: (Array.isArray(r.learned) ? r.learned : String(r.learned || '').split('\n')).slice(0, 3).map(function (x) { return String(x || '').trim() }),
            tag: ['发音', '语法', '口语', '场景'].indexOf(r.tag) >= 0 ? r.tag : '发音',
            day: Math.max(1, Math.min(30, Number(r.day) || 1)),
            createdAt: typeof r.createdAt === 'string' ? r.createdAt : '',
            updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : ''
          }
        }),
        drafts: (s.library && Array.isArray(s.library.drafts) ? s.library.drafts : []).filter(function (x) {
          return x && typeof x === 'object' && typeof x.id === 'string'
        }).slice(0, 100).map(function (x) {
          return {
            id: x.id,
            refId: typeof x.refId === 'string' ? x.refId : '',
            front: typeof x.front === 'string' ? x.front : '',
            back: typeof x.back === 'string' ? x.back : '',
            createdAt: typeof x.createdAt === 'string' ? x.createdAt : ''
          }
        })
      },
    customCards: (Array.isArray(s.customCards) ? s.customCards : []).filter(function (c) {
        return c && typeof c === 'object' && typeof c.id === 'string' && typeof c.front === 'string' && c.front
      }).slice(0, 100).map(function (c) {
        return {
          id: c.id,
          front: c.front.slice(0, 200),
          back: typeof c.back === 'string' ? c.back.slice(0, 800) : '',
          source: typeof c.source === 'string' ? c.source : '',
          refId: typeof c.refId === 'string' ? c.refId : '',
          day: Math.max(1, Math.min(30, Number(c.day) || 1)),
          createdAt: typeof c.createdAt === 'string' ? c.createdAt : ''
        }
      })
    }
  }

  function normalizePartDrillsRecordings(s, d) {
    return {
    drills: {
        runs: s.drills && Array.isArray(s.drills.runs) ? s.drills.runs.slice(-20) : [],
        last: s.drills && s.drills.last && typeof s.drills.last === 'object' ? s.drills.last : {}
      },
    recordings: (Array.isArray(s.recordings) ? s.recordings : []).filter(function (c) {
        return c && typeof c === 'object' && typeof c.id === 'string'
      }).slice(-200).map(function (c) {
        return {
          id: c.id,
          task: typeof c.task === 'string' ? c.task : '',
          kind: typeof c.kind === 'string' ? c.kind : '',
          kr: typeof c.kr === 'string' ? c.kr.slice(0, 200) : '',
          scene: typeof c.scene === 'string' ? c.scene : '',
          createdAt: typeof c.createdAt === 'string' ? c.createdAt : '',
          duration: Math.max(0, Number(c.duration) || 0)
        }
      })
    }
  }

function normalizePartStudio(s, d) {
    function obj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {} }
    var v = obj(s.village), gl = obj(s.grammarLab), st = obj(s.studio), wp = obj(s.wordpacks)
    var dc = obj(s.dict), rp = obj(s.readingPlus), ma = obj(s.myArticles), rd = obj(s.radioDaily)
    var d90 = obj(s.day90), ps = obj(s.planSteps), ng = obj(s.ngplus)
    return {
      village: {
        lessons: obj(v.lessons), listenLog: Array.isArray(v.listenLog) ? v.listenLog.slice(-12) : [],
        listenBest: obj(v.listenBest), confusion: obj(v.confusion), last: v.last && typeof v.last === 'object' ? v.last : null
      },
      grammarLab: {
        fav: obj(gl.fav), wrong: Array.isArray(gl.wrong) ? gl.wrong.slice(-60) : [],
        last: gl.last && typeof gl.last === 'object' ? gl.last : null
      },
      studio: {
        log: Array.isArray(st.log) ? st.log.slice(-120) : [],
        translate: obj(st.translate), imitate: obj(st.imitate), topics: obj(st.topics),
        oral: obj(st.oral), retell: obj(st.retell), skits: obj(st.skits), voicebox: obj(st.voicebox),
        arcadeBest: Math.max(0, Number(st.arcadeBest) || 0),
        typeRuns: Array.isArray(st.typeRuns) ? st.typeRuns.slice(-20) : []
      },
      wordpacks: { viewed: obj(wp.viewed), spell: obj(wp.spell), quiz: obj(wp.quiz), stats: obj(wp.stats) },
      dict: { recent: Array.isArray(dc.recent) ? dc.recent.slice(0, 12) : [], fav: obj(dc.fav) },
      readingPlus: { done: obj(rp.done), quiz: obj(rp.quiz), fav: Array.isArray(rp.fav) ? rp.fav.slice(-100) : [] },
      myArticles: {
        items: Array.isArray(ma.items) ? ma.items.slice(-30).filter(function (x) { return x && typeof x === 'object' && x.id && (Array.isArray(x.lines) || Array.isArray(x.sentences)) }).map(function (x) {
          return { id: String(x.id), title: String(x.title || '我的文章'), lines: Array.isArray(x.lines) ? x.lines.slice(0, 80) : x.sentences.slice(0, 80), createdAt: x.createdAt || '' }
        }) : []
      },
      radioDaily: { heard: obj(rd.heard), fav: obj(rd.fav), added: obj(rd.added), lastDate: typeof rd.lastDate === 'string' ? rd.lastDate : '', streak: Math.max(0, Number(rd.streak) || 0), lastListen: typeof rd.lastListen === 'string' ? rd.lastListen : '' },
      day90: { done: obj(d90.done) },
      planSteps: { days: obj(ps.days) },
      ngplus: { mode: typeof ng.mode === 'string' ? ng.mode : '', runs: Array.isArray(ng.runs) ? ng.runs.slice(-20) : [] },
      course: {
        level: ['L1', 'L2', 'L3', 'L4', 'L5', 'L6'].indexOf(obj(s.course).level) >= 0 ? obj(s.course).level : 'L1',
        unit: typeof obj(s.course).unit === 'string' ? obj(s.course).unit : '',
        done: obj(obj(s.course).done),
        quiz: obj(obj(s.course).quiz),
        lastUnit: typeof obj(s.course).lastUnit === 'string' ? obj(s.course).lastUnit : ''
      },
      writingLab: {
        drafts: obj(obj(s.writingLab).drafts),
        results: obj(obj(s.writingLab).results),
        checks: obj(obj(s.writingLab).checks),
        selected: typeof obj(s.writingLab).selected === 'string' && obj(s.writingLab).selected ? obj(s.writingLab).selected : 'w-01'
      },
      exam: {
        runs: Array.isArray(obj(s.exam).runs) ? obj(s.exam).runs.slice(-20) : [],
        best: obj(obj(s.exam).best)
      },
      placement: {
        last: obj(s.placement).last && typeof obj(s.placement).last === 'object' ? obj(s.placement).last : null,
        history: Array.isArray(obj(s.placement).history) ? obj(s.placement).history.slice(-10) : []
      }
    }
  }

function normalize(s) {
    var d = defaultState()
    s = s && typeof s === 'object' ? s : {}
    return Object.assign(normalizePartCore(s, d), normalizePartPlan(s, d), normalizePartLettersSpeak(s, d), normalizePartDialogueWrite(s, d), normalizePartRadioGrammar(s, d), normalizePartPhonologyMethod(s, d), normalizePartIntroLibrary(s, d), normalizePartDrillsRecordings(s, d), normalizePartStudio(s, d))
  }
  function loadState() {
    var raw = null
    try { raw = localStorage.getItem(KEY) } catch (e) {}
    if (!raw && window.H30Db && typeof H30Db.loadProgress === 'function') {
      try { raw = H30Db.loadProgress() } catch (e2) {}
    }
    try {
      return raw ? normalize(JSON.parse(raw)) : defaultState()
    } catch (e) {
      return defaultState()
    }
  }
  var state = loadState()
  ;(function migrateLegacySearchRecent() {
    var raw = null
    try { raw = localStorage.getItem('hangul30.search-recent.v1') } catch (e) {}
    if (!raw) return
    var legacy = []
    try { legacy = JSON.parse(raw) } catch (e2) {}
    if (Array.isArray(legacy) && legacy.length) {
      state.searchRecent = normalizeSearchRecent((state.searchRecent || []).concat(legacy))
      try { localStorage.setItem(KEY, JSON.stringify(state)) } catch (e3) {}
    }
    try { localStorage.removeItem('hangul30.search-recent.v1') } catch (e4) {}
  })()
  if (window.H30Db && typeof H30Db.saveProgress === 'function') {
    try { H30Db.saveProgress(JSON.stringify(state)) } catch (e) {}
  }
  var session = null
  var lastSession = null
  var checkRun = null
  var checkTimer = null
  var checkItemStart = 0
  var checkAsr = null
  var checkAsrTimer = null
  var asrProbe = null
  var grammarPick = null
  var grammarQuiz = null
  var spellQuiz = null
  var phonoQuiz = null
  var drillRun = null
  var dictHint = 'first'
  var dictDraft = ''
  var phonoAutoKey = ''
  var introDeadline = 0
  var lan = null
  var lastRender = { name: null, param: null, key: null }
  // 每个页面离开时记住滚动位置、展开的 details 和横向条位置；返回时原样恢复
  var pageMemory = {}
  // 方法课的页内实验状态（三关自测另存 state.method.gates）
  var methodUI = { subj: 0, obj: 0, verb: 0, form: 0, particleQ: 0, particleAns: null, regCase: 0, regLevel: 0, pack: 0, run: null }
  // 方法课可折叠章节：记住用户展开/收起选择（窄屏默认只展开第一节）
  var methodFoldOpen = {}
  // 转场来路只认「这次导航动作」，render() 消费一次即清空；
  // 不再用全局布尔等下一次渲染来读，避免一次没渲染就把后续切换全染成返回。
  var pendingBack = false
  // 0.30.0：浏览器 history.state（h30Pos）是唯一历史时间线；histByPos 只是本页已创建条目的索引。
  // 不再维护第二套 navStack，避免浏览器返回与应用内返回互相弹回。
  var histPos = 0
  var histByPos = {}
  var histReturnByPos = {}
  var bypassNextPos = null
  var revertingPop = false
  var popBusy = false
  var popQueued = null
  var backBusy = null
  var searchQuery = ''
  var pageScrollTimer = null
  try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual' } catch (e) {}

  function customCardViews() {
    return (state.customCards || []).map(function (c) {
      return {
        id: c.id,
        deck: 'custom',
        day: c.day,
        prompt: c.front,
        answer: { zh: c.back },
        source: c.source,
        refId: c.refId,
        custom: true
      }
    })
  }
  function allCards() { return CARDS.concat(customCardViews()) }
  function totalCards() { return allCards().length }
  function customCardCount() { return (state.customCards || []).length }

  function saveSessionSnapshot() {
    try {
      if (!session || !session.queue) { localStorage.removeItem(SESSION_KEY); return }
      localStorage.setItem(SESSION_KEY, JSON.stringify({
        date: dateKey(),
        queue: session.queue.map(function (c) { return c.id }),
        idx: session.idx,
        reviewed: session.reviewed,
        results: (session.results || []).slice(-40)
      }))
    } catch (e) {}
  }
  function saveLastSessionSnapshot() {
    try {
      if (!lastSession || !lastSession.queue) { localStorage.removeItem(LAST_SESSION_KEY); return }
      localStorage.setItem(LAST_SESSION_KEY, JSON.stringify({
        date: lastSession.date,
        queue: lastSession.queue.map(function (c) { return c.id }),
        idx: lastSession.idx,
        reviewed: lastSession.reviewed,
        results: (lastSession.results || []).slice(-40)
      }))
    } catch (e) {}
  }
  function clearLastSession() {
    lastSession = null
    try { localStorage.removeItem(LAST_SESSION_KEY) } catch (e) {}
  }
  function loadLastSessionSnapshot() {
    try {
      var raw = localStorage.getItem(LAST_SESSION_KEY)
      if (!raw) return
      var s = JSON.parse(raw)
      if (!s || s.date !== dateKey() || !Array.isArray(s.queue) || s.idx >= s.queue.length) {
        localStorage.removeItem(LAST_SESSION_KEY)
        return
      }
      var byId = {}
      allCards().forEach(function (c) { byId[c.id] = c })
      var queue = s.queue.map(function (id) { return byId[id] }).filter(Boolean)
      if (!queue.length) { localStorage.removeItem(LAST_SESSION_KEY); return }
      var idx = Math.max(0, Number(s.idx) || 0)
      if (idx >= queue.length) idx = queue.length - 1
      lastSession = {
        date: dateKey(),
        queue: queue,
        idx: idx,
        reviewed: Number(s.reviewed) || 0,
        results: Array.isArray(s.results) ? s.results : []
      }
    } catch (e) {}
  }
  function loadSessionSnapshot() {
    try {
      var raw = localStorage.getItem(SESSION_KEY)
      if (!raw) return
      var s = JSON.parse(raw)
      if (!s || s.date !== dateKey() || !Array.isArray(s.queue) || s.idx >= s.queue.length) { localStorage.removeItem(SESSION_KEY); return }
      var byId = {}
      allCards().forEach(function (c) { byId[c.id] = c })
      var queue = s.queue.map(function (id) { return byId[id] }).filter(Boolean)
      if (!queue.length || s.idx >= queue.length) { localStorage.removeItem(SESSION_KEY); return }
      session = { queue: queue, idx: Math.max(0, Number(s.idx) || 0), flipped: false, reviewed: Number(s.reviewed) || 0, results: Array.isArray(s.results) ? s.results : [] }
    } catch (e) {}
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch (e) {}
    if (window.H30Db && typeof H30Db.saveProgress === 'function') {
      try { H30Db.saveProgress(JSON.stringify(state)) } catch (e2) {}
    }
    queueDesktopDb()
  }
  function dbCounts() {
    if (window.H30Db && typeof H30Db.tableCounts === 'function') {
      try {
        var v = JSON.parse(H30Db.tableCounts())
        return v && !v.error ? v : null
      } catch (e) { return null }
    }
    return desktopDbReady ? desktopCounts : null
  }
  function runDbSelfTest() {
    if (window.H30Db && typeof H30Db.selftest === 'function') {
      try {
        var v = JSON.parse(H30Db.selftest())
        dbSelfTest = v && !v.error ? v : { ok: false, error: (v && v.error) || 'SQLite 自检失败' }
      } catch (e) { dbSelfTest = { ok: false, error: String(e && e.message ? e.message : e) } }
      return
    }
    if (desktopDbReady && desktopCounts) {
      dbSelfTest = { ok: true, writeRead: true, tables: 7, progressBytes: desktopCounts.progressBytes, engine: 'sql.js' }
    }
  }
  function restoreFromDbIfNeeded() {
    try {
      if (localStorage.getItem(KEY)) return
      if (!window.H30Db || typeof H30Db.loadProgress !== 'function') return
      var raw = H30Db.loadProgress()
      if (!raw) return
      state = normalize(JSON.parse(raw))
      save()
      render()
      toast('已从 SQLite 恢复本机进度')
    } catch (e) {}
  }

  /* ---------- 桌面 SQLite：sql.js + IndexedDB 存库文件 ---------- */
  var desktopDb = null
  var desktopDbReady = false
  var desktopDbTimer = null
  var desktopCounts = null
  var desktopDbError = ''
  var dbSelfTest = null
  var DESKTOP_DB_NAME = 'hangul30.sqlite'

  function base64Bytes(b64) {
    var bin = atob(String(b64 || ''))
    var bytes = new Uint8Array(bin.length)
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return bytes
  }
  function desktopIdb(mode, value) {
    return new Promise(function (resolve, reject) {
      if (!('indexedDB' in window)) { reject(new Error('no-indexeddb')); return }
      var req = indexedDB.open(DESKTOP_DB_NAME, 1)
      req.onupgradeneeded = function () {
        if (!req.result.objectStoreNames.contains('files')) req.result.createObjectStore('files')
      }
      req.onerror = function () { reject(req.error || new Error('idb-open-failed')) }
      req.onsuccess = function () {
        var db = req.result
        try {
          var tx = db.transaction('files', mode === 'put' ? 'readwrite' : 'readonly')
          var store = tx.objectStore('files')
          var op = mode === 'put' ? store.put(value, 'db') : store.get('db')
          op.onsuccess = function () { resolve(op.result) }
          op.onerror = function () { reject(op.error || new Error('idb-op-failed')) }
          tx.oncomplete = function () { db.close() }
        } catch (e) { try { db.close() } catch (e2) {}; reject(e) }
      }
    })
  }
  function desktopSchema(db) {
    db.run('CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY, value TEXT)')
    db.run('CREATE TABLE IF NOT EXISTS card_state(card_id TEXT PRIMARY KEY, state TEXT, due TEXT, stability REAL, difficulty REAL, reps INTEGER, lapses INTEGER, last_review TEXT)')
    db.run('CREATE TABLE IF NOT EXISTS session(date TEXT PRIMARY KEY, minutes INTEGER, new_cards INTEGER, reviews INTEGER, speaking INTEGER, device TEXT)')
    db.run('CREATE TABLE IF NOT EXISTS checkpoint(key TEXT PRIMARY KEY, value REAL, note TEXT, created_at TEXT)')
    db.run('CREATE TABLE IF NOT EXISTS mistake(card_id TEXT PRIMARY KEY, count INTEGER, last TEXT)')
    db.run('CREATE TABLE IF NOT EXISTS recording(id TEXT PRIMARY KEY, task TEXT, path TEXT, duration REAL, score_fluency INTEGER, score_linking INTEGER, score_intonation INTEGER, score_accuracy INTEGER, created_at TEXT)')
    db.run('CREATE TABLE IF NOT EXISTS external_ref(id TEXT PRIMARY KEY, platform TEXT, creator TEXT, url TEXT, title TEXT, learned TEXT, tag TEXT, day INTEGER, created_at TEXT)')
  }
  function syncDesktopDb() {
    if (!desktopDb) return
    try {
      var db = desktopDb
      ;['card_state', 'session', 'checkpoint', 'mistake', 'recording', 'external_ref'].forEach(function (t) {
        db.run('DELETE FROM ' + t)
      })
      var seen = state.seen || {}
      Object.keys(seen).forEach(function (id) {
        var s = seen[id]
        if (!s) return
        db.run('INSERT OR REPLACE INTO card_state(card_id,state,due,stability,difficulty,reps,lapses,last_review) VALUES(?,?,?,?,?,?,?,?)', [
          id, ['new', 'learning', 'review', 'relearning'][Number(s.state) || 0] || 'review', String(s.due || ''),
          Number(s.stability) || 0, Number(s.difficulty) || 0, Number(s.reps) || 0, Number(s.lapses) || 0, String(s.last_review || '')
        ])
        if ((Number(s.lapses) || 0) > 0) {
          db.run('INSERT OR REPLACE INTO mistake(card_id,count,last) VALUES(?,?,?)', [id, Number(s.lapses) || 0, String(s.last_review || '')])
        }
      })
      var log = state.log || {}
      Object.keys(log).forEach(function (date) {
        var l = log[date] || {}
        db.run('INSERT OR REPLACE INTO session(date,minutes,new_cards,reviews,speaking,device) VALUES(?,?,?,?,?,?)', [date, 0, Number(l.new) || 0, Number(l.n) || 0, 0, 'windows'])
      })
      var cps = state.checkpoints || {}
      Object.keys(cps).forEach(function (k) {
        var cp = cps[k] || {}
        var read = cp.read || {}
        db.run('INSERT OR REPLACE INTO checkpoint(key,value,note,created_at) VALUES(?,?,?,?)', ['D' + k, Number(read.accuracy) || Number(cp.rateAvg) || 0, JSON.stringify(cp), String(cp.at || '')])
      })
      ;((state.library && state.library.refs) || []).forEach(function (r) {
        if (!r || !r.id) return
        db.run('INSERT OR REPLACE INTO external_ref(id,platform,creator,url,title,learned,tag,day,created_at) VALUES(?,?,?,?,?,?,?,?,?)', [
          String(r.id), String(r.platform || ''), String(r.creator || ''), String(r.url || ''), String(r.title || ''),
          Array.isArray(r.learned) ? r.learned.join('\n') : String(r.learned || ''), String(r.tag || ''), Number(r.day) || 1, String(r.createdAt || '')
        ])
      })
      ;((state.intro && state.intro.attempts) || []).forEach(function (a) {
        if (!a || !a.id) return
        db.run('INSERT OR REPLACE INTO recording(id,task,path,duration,score_fluency,score_linking,score_intonation,score_accuracy,created_at) VALUES(?,?,?,?,?,?,?,?,?)', [
          String(a.id), String(a.task || ''), '', Number(a.duration) || 0, null, null, null, null, String(a.at || '')
        ])
      })
      db.run('INSERT OR REPLACE INTO meta(key,value) VALUES(?,?)', ['progress_json', JSON.stringify(state)])
      db.run('INSERT OR REPLACE INTO meta(key,value) VALUES(?,?)', ['schema', '1'])
      db.run('INSERT OR REPLACE INTO meta(key,value) VALUES(?,?)', ['updatedAt', new Date().toISOString()])
      var counts = { schema: 1 }
      ;['meta', 'card_state', 'session', 'checkpoint', 'mistake', 'recording', 'external_ref'].forEach(function (t) {
        var r = db.exec('SELECT COUNT(*) FROM ' + t)
        counts[t] = r && r[0] && r[0].values && r[0].values[0] ? Number(r[0].values[0][0]) : 0
      })
      counts.progressBytes = JSON.stringify(state).length
      desktopCounts = counts
      desktopDbError = ''
      dbSelfTest = { ok: true, writeRead: true, tables: 7, progressBytes: counts.progressBytes, engine: 'sql.js' }
      desktopIdb('put', db.export()).catch(function () {})
    } catch (e) {
      desktopDbError = String(e && e.message ? e.message : e)
    }
  }
  function queueDesktopDb() {
    if (!desktopDbReady) return
    if (desktopDbTimer) clearTimeout(desktopDbTimer)
    desktopDbTimer = setTimeout(syncDesktopDb, 350)
  }
  function initDesktopDb() {
    if (window.H30Db || !window.initSqlJs || !window.__SQLJSWASM__) return Promise.resolve()
    return desktopIdb('get').catch(function () { return null }).then(function (bytes) {
      var wasm = base64Bytes(window.__SQLJSWASM__)
      return window.initSqlJs({ wasmBinary: wasm }).then(function (SQL) {
        desktopDb = bytes && bytes.byteLength ? new SQL.Database(new Uint8Array(bytes)) : new SQL.Database()
        desktopSchema(desktopDb)
        var raw = null
        try {
          var r = desktopDb.exec("SELECT value FROM meta WHERE key='progress_json'")
          raw = r && r[0] && r[0].values && r[0].values[0] ? String(r[0].values[0][0]) : ''
        } catch (e) {}
        if (!localStorage.getItem(KEY) && raw) {
          try { state = normalize(JSON.parse(raw)) } catch (e2) {}
        }
        desktopDbReady = true
        syncDesktopDb()
        if (raw && !localStorage.getItem(KEY)) {
          try { localStorage.setItem(KEY, JSON.stringify(state)) } catch (e3) {}
          render()
        }
      })
    }).catch(function (e) { desktopDbError = String(e && e.message ? e.message : e) })
  }

  /* ---------- FSRS ---------- */
  function asDate(v, fallback) {
    var d = v instanceof Date ? v : new Date(v)
    return isNaN(d.getTime()) ? fallback : d
  }
  function fsrsCard(raw) {
    if (!F) return null
    var now = new Date()
    if (!raw) return F.createEmptyCard(now)
    if (raw.stability == null) {
      // 旧版固定间隔状态：把 interval 当作初始 stability，保留到期日
      var last = asDate(raw.last, now)
      var c = F.createEmptyCard(last)
      c.due = asDate(raw.due, now)
      c.stability = Math.max(0.01, Number(raw.interval) || 0.01)
      c.difficulty = 5
      c.scheduled_days = Math.max(0, Math.round(Number(raw.interval) || 0))
      c.reps = Math.max(0, Number(raw.reps) || 0)
      c.lapses = Math.max(0, Number(raw.lapses) || 0)
      c.state = c.reps ? 2 : 1
      c.last_review = last
      return c
    }
    return {
      due: asDate(raw.due, now),
      stability: Number(raw.stability) || 0.01,
      difficulty: Number(raw.difficulty) || 5,
      elapsed_days: Math.max(0, Number(raw.elapsed_days) || 0),
      scheduled_days: Math.max(0, Number(raw.scheduled_days) || 0),
      reps: Math.max(0, Number(raw.reps) || 0),
      lapses: Math.max(0, Number(raw.lapses) || 0),
      learning_steps: Math.max(0, Number(raw.learning_steps) || 0),
      state: Number(raw.state) || 0,
      last_review: asDate(raw.last_review, now)
    }
  }
  function saveFsrs(card) {
    return {
      due: card.due.toISOString(),
      stability: card.stability,
      difficulty: card.difficulty,
      elapsed_days: card.elapsed_days,
      scheduled_days: card.scheduled_days,
      reps: card.reps,
      lapses: card.lapses,
      learning_steps: card.learning_steps || 0,
      state: card.state,
      last_review: card.last_review.toISOString()
    }
  }
  function humanGap(ms) {
    if (ms <= 0) return '现在'
    var mins = ms / 60000
    if (mins < 60) return Math.max(1, Math.round(mins)) + ' 分钟'
    var days = ms / MS
    if (days < 1.5) return '1 天'
    if (days < 30) return Math.round(days) + ' 天'
    return Math.round(days / 30) + ' 个月'
  }
  function preview(raw) {
    if (!engine) return { again: '明天', hard: '约 2 天', good: '约 3 天', easy: '约 8 天' }
    try {
      var now = new Date()
      var log = engine.repeat(fsrsCard(raw), now)
      return {
        again: humanGap(log[F.Rating.Again].card.due - now),
        hard: humanGap(log[F.Rating.Hard].card.due - now),
        good: humanGap(log[F.Rating.Good].card.due - now),
        easy: humanGap(log[F.Rating.Easy].card.due - now)
      }
    } catch (e) {
      return { again: '明天', hard: '约 2 天', good: '约 3 天', easy: '约 8 天' }
    }
  }

  function rawStudyDay() {
    var start = new Date(state.startDate + 'T00:00:00')
    var now = new Date()
    now.setHours(0, 0, 0, 0)
    var diff = Math.floor((now.getTime() - start.getTime()) / MS)
    if (!isFinite(diff)) return 1
    return Math.max(1, diff + 1)
  }

  function dayIndex() {
    return Math.min(30, rawStudyDay())
  }

  function weekOfDay(day) {
    day = Math.max(1, Math.min(30, Number(day) || 1))
    return day <= 7 ? 1 : day <= 14 ? 2 : day <= 21 ? 3 : 4
  }

  function dayFromDateKey(k) {
    var start = new Date(state.startDate + 'T00:00:00')
    var d = new Date(k + 'T00:00:00')
    if (!isFinite(start.getTime()) || !isFinite(d.getTime())) return 1
    return Math.max(1, Math.min(30, Math.floor((d.getTime() - start.getTime()) / MS) + 1))
  }

  function weekNewCount(week) {
    return Object.keys(state.log || {}).reduce(function (n, k) {
      if (weekOfDay(dayFromDateKey(k)) !== week) return n
      return n + Math.max(0, (Number(state.log[k] && state.log[k].new) || 0) - (Number(state.log[k] && state.log[k].customNew) || 0))
    }, 0)
  }

  function allowedNew(day) {
    var week = weekOfDay(day || dayIndex())
    var cap = WEEK_BUDGET[week - 1] - weekNewCount(week)
    var base = Number(state.settings.newLimit) || 14
    var limit = (day || dayIndex()) === 6 ? Math.max(base, 20) : base
    return Math.max(0, Math.min(limit, cap))
  }

  function learnCount() {
    var ids = {}
    allCards().forEach(function (c) { ids[c.id] = true })
    return Object.keys(state.seen).filter(function (id) { return ids[id] }).length
  }

  function dueForecast(days) {
    var out = []
    var base = new Date()
    base.setHours(0, 0, 0, 0)
    for (var i = 0; i < days; i++) {
      var d = new Date(base.getTime() + i * MS)
      var key = dateKey(d)
      var count = 0
      if (i === 0) count = dueList().length
      else {
        allCards().forEach(function (c) {
          var s = state.seen[c.id]
          if (!s || !s.due) return
          var due = new Date(s.due)
          if (isFinite(due.getTime()) && dateKey(due) === key) count++
        })
      }
      out.push({ key: key, date: d, count: count, label: i === 0 ? '今天' : 'D' + (i + 1) })
    }
    return out
  }

  function leechList() {
    return allCards().filter(function (c) {
      var s = state.seen[c.id]
      return !!s && Number(s.lapses) >= 2
    }).sort(function (a, b) {
      return Number(state.seen[b.id].lapses) - Number(state.seen[a.id].lapses)
    })
  }

  function dueList() {
    var now = Date.now()
    return allCards().filter(function (c) {
      var s = state.seen[c.id]
      if (!s || !s.due) return false
      var due = s.due instanceof Date ? s.due.getTime() : new Date(s.due).getTime()
      return isFinite(due) && due <= now
    }).sort(function (a, b) {
      function dueOf(c) {
        var s = state.seen[c.id]
        var due = s && s.due
        return due instanceof Date ? due.getTime() : new Date(due).getTime()
      }
      return dueOf(a) - dueOf(b)
    })
  }

  function reviewCap() {
    return [40, 60, 90, 120].indexOf(Number(state.settings.reviewCap)) >= 0 ? Number(state.settings.reviewCap) : 60
  }
  function dueServedFor(date) {
    var k = date || dateKey()
    var raw = state.dueServed && state.dueServed[k]
    if (Array.isArray(raw)) return raw
    if (k !== dateKey()) return []
    var seen = {}, out = []
    reviewEventsFor(k).forEach(function (e) {
      if (e && e.id && !e.new && e.due && !seen[e.id]) {
        seen[e.id] = true
        out.push(e.id)
      }
    })
    return out
  }
  function dueServedIds() {
    var ids = {}
    dueServedFor(dateKey()).forEach(function (id) { ids[id] = true })
    return ids
  }
  function dueRemainingToday() {
    return Math.max(0, reviewCap() - dueServedFor(dateKey()).length)
  }
  function dueForSession() {
    var served = dueServedIds()
    return dueList().filter(function (c) { return !served[c.id] }).slice(0, dueRemainingToday())
  }
  function dueOverCap() {
    var served = dueServedIds()
    var unserved = dueList().filter(function (c) { return !served[c.id] }).length
    return Math.max(0, unserved - dueRemainingToday())
  }
  function dueUnservedTotal() {
    var served = dueServedIds()
    return dueList().filter(function (c) { return !served[c.id] }).length
  }
  function markDueServed(id) {
    if (!id) return
    var k = dateKey()
    var arr = dueServedFor(k).slice()
    if (arr.indexOf(id) < 0) arr.push(id)
    if (!state.dueServed || typeof state.dueServed !== 'object') state.dueServed = {}
    state.dueServed[k] = arr.slice(-200)
    var keys = Object.keys(state.dueServed).sort()
    while (keys.length > 60) delete state.dueServed[keys.shift()]
  }

  function studyDay() {
    var day = dayIndex()
    if (state.aheadDate === dateKey() && day < 30) return day + 1
    return day
  }

  function nextDayCards() {
    var day = dayIndex()
    if (day >= 30) return []
    return allCards().filter(function (c) { return c.day === day + 1 && !state.seen[c.id] })
  }

  function newList(day) {
    return allCards().filter(function (c) { return c.day <= day && !state.seen[c.id] })
      .sort(function (a, b) {
        var ca = a.deck === 'custom' ? 0 : 1, cb = b.deck === 'custom' ? 0 : 1
        return ca - cb || a.day - b.day
      })
  }
  function courseNewList(day) {
    return newList(day).filter(function (c) { return c.deck !== 'custom' })
  }
  function customNewList(day) {
    return newList(day).filter(function (c) { return c.deck === 'custom' })
  }

  function todayReviewCount() {
    var l = state.log[dateKey()]
    return l ? l.n || 0 : 0
  }

  function totalReviews() {
    return Object.keys(state.log).reduce(function (n, k) { return n + (state.log[k].n || 0) }, 0)
  }

  function hasStudyDay(d) {
    var k = dateKey(d)
    return !!((state.log[k] && state.log[k].n) || state.freezeDays[k])
  }
  function backupAgeDays() {
    if (!state.lastBackupAt) return null
    var t = new Date(state.lastBackupAt).getTime()
    return isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / MS)) : null
  }
  function backupDue() {
    var age = backupAgeDays()
    if (age == null) return learnCount() >= 5
    return age >= 7
  }
  function markBackup() {
    state.lastBackupAt = new Date().toISOString()
    save()
  }
  function backupText() {
    var age = backupAgeDays()
    if (age == null) return '还没有导出过备份'
    return age === 0 ? '今天已备份' : '上次备份 ' + age + ' 天前'
  }

  function calcStreak() {
    var n = 0
    var d = new Date()
    d.setHours(0, 0, 0, 0)
    if (!hasStudyDay(d)) d.setDate(d.getDate() - 1)
    while (hasStudyDay(d)) {
      n++
      d.setDate(d.getDate() - 1)
    }
    return n
  }

  function yesterdayDate() {
    var d = new Date()
    d.setHours(0, 0, 0, 0)
    d.setDate(d.getDate() - 1)
    return d
  }

  function freezeAvailable() {
    var y = yesterdayDate()
    if (hasStudyDay(y)) return false
    if (!state.lastFreezeAt) return true
    var last = new Date(state.lastFreezeAt)
    if (!isFinite(last.getTime())) return true
    return (Date.now() - last.getTime()) >= 7 * MS
  }

  function freezeStreak() {
    if (!freezeAvailable()) {
      toast(state.lastFreezeAt ? '本周的补签已经用过' : '昨天已有学习记录，不需要补签')
      return
    }
    var y = yesterdayDate()
    state.freezeDays[dateKey(y)] = true
    state.lastFreezeAt = new Date().toISOString()
    save()
    toast('已补签昨天，连续天数接上了')
    render()
  }

  function rateSummary() {
    var sum = 0, n = 0, tasks = 0, total = 0
    C.phrases.scenes.forEach(function (s) { total += s.items.length })
    Object.keys(state.speak.ratings || {}).forEach(function (task) {
      var r = state.speak.ratings[task] || {}, hit = false
      SPEAK_DIMS.forEach(function (d) {
        var v = Number(r[d.k]) || 0
        if (v >= 1 && v <= 5) { sum += v; n++; hit = true }
      })
      if (hit) tasks++
    })
    return { avg: n ? sum / n : null, rated: tasks, total: total, n: n }
  }

  function checkpointRows() {
    return CP_DAYS.map(function (day) {
      var cp = state.checkpoints && state.checkpoints[day]
      return { day: day, cp: cp && typeof cp === 'object' ? cp : null }
    })
  }

  function saveCheckpoint(day, read) {
    if (CP_DAYS.indexOf(day) < 0) return null
    var chosen = read || (state.check.last && state.check.last.day === day ? state.check.last : null)
    if (!chosen) { toast('今天还没有拼读自测，先做一次自测'); return null }
    var rate = rateSummary()
    var cp = {
      day: day,
      at: new Date().toISOString(),
      read: chosen,
      rateAvg: rate.avg,
      rated: rate.rated,
      speakCount: state.speak.count,
      clips: clipCache.length
    }
    if (!state.checkpoints || typeof state.checkpoints !== 'object') state.checkpoints = {}
    state.checkpoints[day] = cp
    save()
    return cp
  }

  /* 拼读自测：把音节拆成字母，用于统计最弱音 */
  function jamoOf(text) {
    var out = []
    String(text || '').split('').forEach(function (ch) {
      var code = ch.charCodeAt(0)
      if (code < 0xAC00 || code > 0xD7A3) return
      var i = code - 0xAC00
      out.push(JAMO_CHO[Math.floor(i / 588)])
      out.push(JAMO_JUNG[Math.floor((i % 588) / 28)])
      var jong = JAMO_JONG[i % 28]
      if (jong) out.push(jong)
    })
    return out
  }

  var JONG_REP = {
    'ㄲ': 'ㄱ', 'ㅋ': 'ㄱ', 'ㅅ': 'ㄷ', 'ㅆ': 'ㄷ', 'ㅈ': 'ㄷ', 'ㅊ': 'ㄷ', 'ㅌ': 'ㄷ', 'ㅎ': 'ㄷ',
    'ㅍ': 'ㅂ', 'ㄵ': 'ㄴ', 'ㄶ': 'ㄴ', 'ㄻ': 'ㅁ', 'ㅄ': 'ㅂ', 'ㄺ': 'ㄹ', 'ㄼ': 'ㄹ',
    'ㄽ': 'ㄹ', 'ㄾ': 'ㄹ', 'ㄿ': 'ㄹ', 'ㅀ': 'ㄹ'
  }
  function repJong(jong) { return JONG_REP[jong] || jong || '' }
  function composeSyllable(cho, jung, jong) {
    var ci = JAMO_CHO.indexOf(cho)
    var ji = JAMO_JUNG.indexOf(jung)
    var ki = JAMO_JONG.indexOf(jong || '')
    if (ci < 0 || ji < 0 || ki < 0) return ''
    return String.fromCharCode(0xAC00 + ci * 588 + ji * 28 + ki)
  }

  function weakestFromMarks(marks) {
    var score = {}
    marks.forEach(function (m) {
      if (m.correct && !m.slow) return
      var weight = m.correct ? 1 : 2
      jamoOf(m.kr).forEach(function (j) { score[j] = (score[j] || 0) + weight })
    })
    return Object.keys(score).sort(function (a, b) { return score[b] - score[a] }).slice(0, 5)
      .map(function (j) { return { jamo: j, n: score[j] } })
  }

  function summarizeCheck(run) {
    var marks = run.marks || []
    var correct = marks.filter(function (m) { return m.correct }).length
    var slow = marks.filter(function (m) { return m.slow }).length
    var ms = marks.reduce(function (n, m) { return n + (Number(m.ms) || 0) }, 0)
    return {
      at: new Date().toISOString(),
      day: dayIndex(),
      total: marks.length,
      correct: correct,
      slow: slow,
      avgMs: marks.length ? Math.round(ms / marks.length) : 0,
      accuracy: marks.length ? Math.round(correct / marks.length * 100) : 0,
      weakest: weakestFromMarks(marks)
    }
  }

  function shuffle(list) {
    var a = list.slice()
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1))
      var t = a[i]; a[i] = a[j]; a[j] = t
    }
    return a
  }

  function bumpLog(again, isNew, isCustom) {
    var k = dateKey()
    if (!state.log[k]) state.log[k] = { n: 0, again: 0, new: 0 }
    state.log[k].n++
    if (again) state.log[k].again++
    if (isNew) {
      state.log[k].new = (state.log[k].new || 0) + 1
      if (isCustom) state.log[k].customNew = (state.log[k].customNew || 0) + 1
    }
  }

  function reviewEventsFor(date) {
    var arr = state.reviewLog && state.reviewLog[date]
    return Array.isArray(arr) ? arr : []
  }

  function recordReview(c, q, wasNew, wasDue) {
    if (!c || !c.id || !RATING_NAME[q]) return
    if (!state.reviewLog || typeof state.reviewLog !== 'object') state.reviewLog = {}
    var k = dateKey()
    var arr = reviewEventsFor(k).slice()
    arr.push({ id: c.id, at: new Date().toISOString(), q: q, new: wasNew ? 1 : 0, due: wasDue ? 1 : 0 })
    state.reviewLog[k] = arr.slice(-200)
    var keys = Object.keys(state.reviewLog).sort()
    while (keys.length > 30) delete state.reviewLog[keys.shift()]
  }

  function rowsFromEvents(events) {
    var cards = allCards()
    var byId = {}
    cards.forEach(function (c) { byId[c.id] = c })
    var map = {}
    ;(events || []).forEach(function (e) {
      if (!e || !e.id || !byId[e.id] || !RATING_NAME[e.q]) return
      var row = map[e.id]
      if (!row) {
        row = map[e.id] = {
          card: byId[e.id], attempts: 0, ratings: { again: 0, hard: 0, good: 0, easy: 0 },
          firstAt: e.at, lastAt: e.at, q: e.q, new: false
        }
      }
      row.attempts++
      row.ratings[e.q] = (row.ratings[e.q] || 0) + 1
      if (!row.firstAt || e.at < row.firstAt) row.firstAt = e.at
      if (!row.lastAt || e.at >= row.lastAt) { row.lastAt = e.at; row.q = e.q }
      if (e.new) row.new = true
    })
    return Object.keys(map).map(function (id) { return map[id] })
      .sort(function (a, b) { return String(a.firstAt).localeCompare(String(b.firstAt)) })
  }

  function reviewRowsFor(date) { return rowsFromEvents(reviewEventsFor(date)) }
  function isWrongReviewRow(r) {
    return Number(r.ratings.again) > 0 || Number((state.seen[r.card.id] || {}).lapses) >= 2
  }

  function sessionRecapRows() {
    var results = (session && session.results) || []
    return rowsFromEvents(results.map(function (r) {
      return { id: r.id, at: r.at, q: r.q, new: r.wasNew ? 1 : 0 }
    }))
  }

  function qName(q) { return RATING_NAME[q] || q }
  function cardQuickAnswer(c) {
    var a = c.answer || {}
    if (c.deck === 'hangul.letters') {
      var raw = String(a.zh || '')
      var label = CLASS_ZH[raw.split(' / ')[0]] || raw.split(' / ')[0]
      var rep = raw.split('代表音 ')[1]
      return label + (rep ? ' · 代表音 ' + rep : '')
    }
    if (c.deck === 'phonology.rules') return String(a.pronounced || '') + (a.zh ? ' · ' + a.zh : '')
    if (c.deck === 'grammar.pattern') return String(a.pattern || a.formula || '')
    if (c.deck === 'custom') return String(a.zh || '').replace(/\s+/g, ' ').slice(0, 60)
    return String(a.zh || '')
  }
  function reviewItemHTML(row) {
    var c = row.card
    var koreanPrompt = /[\uAC00-\uD7A3]/.test(String(c.prompt || '')) ? ' korean' : ''
    var hint = cardQuickAnswer(c)
    var meta = deckName(c) + (row.new ? ' · 新学' : '') + (row.attempts > 1 ? ' · ' + row.attempts + ' 次' : '')
    return '<details class="review-item">' +
      '<summary><span class="review-main"><span class="review-prompt' + koreanPrompt + '">' + esc(c.prompt) + '</span>' +
        '<span class="review-sub">' + esc(meta) + '</span>' +
        (hint ? '<span class="review-hint">' + esc(hint) + '</span>' : '') + '</span>' +
        '<span class="qbadge q-' + esc(row.q) + '">' + esc(qName(row.q)) + '</span></summary>' +
      '<div class="review-answer">' + cardBack(c) + '</div>' +
      '</details>'
  }

  function reviewView(dateParam) {
    var date = /^\d{4}-\d{2}-\d{2}$/.test(dateParam || '') ? dateParam : dateKey()
    var isToday = date === dateKey()
    var allRows = reviewRowsFor(date)
    var wrongOnly = !!state.ui.reviewWrong
    var rows = wrongOnly ? allRows.filter(isWrongReviewRow) : allRows
    var events = reviewEventsFor(date)
    var groups = {}
    rows.forEach(function (row) {
      var key = row.card.deck
      if (!groups[key]) groups[key] = { name: deckName(row.card), rows: [] }
      groups[key].rows.push(row)
    })
    var qCount = { again: 0, hard: 0, good: 0, easy: 0 }
    var validIds = {}
    rows.forEach(function (row) { validIds[row.card.id] = true })
    events.forEach(function (e) { if (validIds[e.id] && qCount[e.q] != null) qCount[e.q]++ })
    var eventCount = qCount.again + qCount.hard + qCount.good + qCount.easy
    var newCount = rows.filter(function (r) { return r.new }).length
    var day = dayFromDateKey(date)
    var days = []
    for (var di = 0; di < 30; di++) {
      var dk = dateKey(new Date(Date.now() - di * MS))
      var dObj = new Date(dk + 'T00:00:00')
      var label = di === 0 ? '今天' : di === 1 ? '昨天' : di === 2 ? '前天' : (dObj.getMonth() + 1) + '/' + dObj.getDate()
      days.push({ k: dk, label: label })
    }
    var dateChip = function (k, label, full) {
      return '<button type="button" class="chip' + (k === date ? ' on' : '') + '" data-action="review-day" data-date="' + k + '" title="' + esc(full || k) + '" aria-pressed="' + (k === date) + '">' + label + '</button>'
    }
    var groupHtml = Object.keys(groups).map(function (key) {
      var g = groups[key]
      return '<section class="review-group"><div class="between"><h2>' + esc(g.name) + '</h2>' +
        '<span class="chip">' + g.rows.length + ' 张</span></div>' +
        '<div class="review-list">' + g.rows.map(reviewItemHTML).join('') + '</div></section>'
    }).join('')
    var resumeLeft = isToday && lastSession && lastSession.date === date
      ? Math.max(0, lastSession.queue.length - lastSession.idx)
      : 0
    var legacyCount = state.log && state.log[date] ? Number(state.log[date].n) || 0 : 0
    var fallback = !allRows.length && legacyCount
      ? '<div class="soft" style="margin-top:var(--sp-4)">' +
          '<h3>这天有 ' + legacyCount + ' 次评分，但没有逐卡明细</h3>' +
          '<p class="small muted" style="margin-top:var(--sp-2)">逐卡回顾从 0.18.0 开始记录。之前的记录只保留每天总数，无法还原具体卡片。</p>' +
        '</div>'
      : ''
    var filterEmpty = wrongOnly && allRows.length && !rows.length
      ? '<div class="soft empty" style="margin-top:var(--sp-4)"><div class="empty-icon">' + icon('review') + '</div>' +
          '<h2 style="margin-top:var(--sp-2)">这天没有忘记/错题卡</h2>' +
          '<p class="muted small" style="margin:8px 0 16px">这天有 ' + allRows.length + ' 张逐卡记录，但都不符合当前筛选。关掉筛选可以看全部。</p>' +
          '<button class="btn ghost" data-action="review-filter">看全部记录</button></div>'
      : ''
    var empty = !allRows.length && !legacyCount
      ? '<div class="soft empty" style="margin-top:var(--sp-4)"><div class="empty-icon">' + icon('review') + '</div>' +
          '<h2 style="margin-top:var(--sp-2)">' + (isToday ? '今天还没有学习记录' : '这天没有逐卡记录') + '</h2>' +
          '<p class="muted small" style="margin:8px 0 16px">' + (isToday ? '完成一轮间隔复习后，这里会按卡片列出你刚学的内容，点开就能看答案、听发音。' : '可以回到今天继续学习，或选择其他日期。') + '</p>' +
          '<button class="btn primary" data-nav="today">回今日</button></div>'
      : ''
    return '<div class="page">' +
      pageHead({
        back: '今日',
        eyebrow: 'Review · D' + day,
        title: isToday ? '今日回顾' : '学习回顾',
        desc: rows.length ? '点开任意一张看完整答案；答错的卡会标出来。'
          : allRows.length ? '当前筛选没有符合条件的卡，可以关掉筛选看全部。' : '这里按天保存最近 30 天的逐卡记录。',
        right: '<span class="chip">' + esc(date) + '</span>'
      }) +
      '<div class="review-daybar" aria-label="选择回顾日期">' + days.map(function (x) { return dateChip(x.k, x.label, x.k) }).join('') + '</div>' +
      '<div class="row wrap" style="margin:8px 0 0">' +
        '<button type="button" class="chip' + (wrongOnly ? ' on' : '') + '" data-action="review-filter" aria-pressed="' + (wrongOnly ? 'true' : 'false') + '">只看忘记/错题</button>' +
        '<span class="tiny muted">D28 错题本：忘记过，或累计遗忘 ≥2 次的卡</span>' +
      '</div>' +
      '<p class="tiny muted" style="margin:4px 0 0">左右滑动日期条，可以看更早的记录。</p>' +
      (rows.length
        ? '<div class="statgrid review-stats">' +
            '<div class="stat"><div class="n">' + rows.length + '</div><div class="k">' + (isToday ? '今天碰过' : '这天碰过') + '</div></div>' +
            '<div class="stat"><div class="n">' + eventCount + '</div><div class="k">评分次数</div></div>' +
            '<div class="stat"><div class="n">' + newCount + '</div><div class="k">其中新学</div></div>' +
          '</div>' +
          '<div class="example-chips review-qchips">' +
            '<span class="qbadge q-again">忘记 ' + qCount.again + '</span>' +
            '<span class="qbadge q-hard">模糊 ' + qCount.hard + '</span>' +
            '<span class="qbadge q-good">记住 ' + qCount.good + '</span>' +
            '<span class="qbadge q-easy">简单 ' + qCount.easy + '</span>' +
          '</div>'
        : '') +
      groupHtml + fallback + filterEmpty + empty +
      (rows.length
        ? '<div class="actions review-actions">' +
          (resumeLeft ? '<button class="btn primary" data-action="review-resume">继续刚才那一轮 · 剩 ' + resumeLeft + ' 张</button>' : '') +
          '<button class="btn ' + (resumeLeft ? 'ghost' : 'primary') + '" data-action="review-practice" data-date="' + esc(date) + '">再练一遍这些卡</button>' +
          '</div>'
        : '') +
      '<div class="footer-note">回顾只读，不会改变复习进度；点“再练一遍”才会重新评分。逐卡记录只在本机，随 .h30 备份一起走。</div>' +
      '</div>'
  }

  function practiceReview(date) {
    var rows = reviewRowsFor(date)
    if (state.ui.reviewWrong) rows = rows.filter(isWrongReviewRow)
    if (!rows.length) { toast('这天没有可复习的卡片'); return }
    var once = {}
    var queue = rows.map(function (r) { return r.card }).filter(function (c) {
      if (!c || once[c.id]) return false
      once[c.id] = true
      return true
    })
    clearLastSession()
    session = { queue: queue, idx: 0, flipped: false, reviewed: 0, results: [] }
    saveSessionSnapshot()
    navUser('cards')
  }

  function resumeLastSession() {
    if (!lastSession || lastSession.idx >= lastSession.queue.length) {
      clearLastSession()
      toast('刚才那一轮已经结束')
      render()
      return
    }
    session = {
      queue: lastSession.queue.slice(),
      idx: lastSession.idx,
      flipped: false,
      reviewed: lastSession.reviewed,
      results: lastSession.results.slice()
    }
    clearLastSession()
    saveSessionSnapshot()
    navUser('cards')
  }


  /* ---------- 语音 ---------- */
  var synth = 'speechSynthesis' in window ? window.speechSynthesis : null
  var nativeTtsPending = null
  var koVoice = null
  var speechToken = 0

  function nativeTts() {
    return window.H30TTS || null
  }

  function nativeTtsState() {
    var tts = nativeTts()
    if (!tts || typeof tts.available !== 'function') return 'none'
    try {
      var s = String(tts.available())
      return s === 'yes' ? 'yes' : s === 'loading' ? 'loading' : 'no'
    } catch (e) { return 'no' }
  }

  function ttsReady() {
    if (synth && koVoice) return true
    return nativeTtsState() === 'yes'
  }

  window.H30TtsReady = function (ok) {
    if (typeof state !== 'undefined' && state && route && route().name === 'stats') render()
  }

  window.H30TtsDone = function (id) {
    var p = nativeTtsPending
    if (p && id && p.id !== id) return
    nativeTtsPending = null
    if (p && p.cb) p.cb()
  }

  function pickVoice() {
    if (!synth) return
    try {
      var voices = synth.getVoices() || []
      koVoice = voices.filter(function (v) { return /^ko/i.test(v.lang || '') })[0] || null
    } catch (e) { koVoice = null }
  }
  if (synth) {
    pickVoice()
    if (synth.addEventListener) synth.addEventListener('voiceschanged', pickVoice)
    else synth.onvoiceschanged = pickVoice
  }

  function utter(text, rate) {
    var u = new SpeechSynthesisUtterance(String(text).replace(/[“”"]/g, ''))
    u.lang = 'ko-KR'
    u.rate = Number(rate) || 0.88
    if (koVoice) u.voice = koVoice
    return u
  }

  var currentAudio = null
  var playerLabel = ''
  function playerBarHTML() {
    return '<div id="playerBar" class="playerbar" hidden aria-live="polite">' +
      '<span class="pb-dot" aria-hidden="true"></span>' +
      '<span id="pbLabel" class="pb-label">播放</span>' +
      '<button type="button" class="pb-btn" data-action="player-rate" aria-label="切换播放速度">1.0x</button>' +
      '<button type="button" class="pb-btn" data-action="player-loop" aria-label="循环播放">↻</button>' +
      '<button type="button" class="pb-btn" data-action="player-stop" aria-label="停止播放">■</button>' +
      '</div>'
  }
  function updatePlayerBar() {
    var bar = document.getElementById('playerBar')
    if (!bar) return
    bar.hidden = !currentAudio
    if (!currentAudio) return
    var lab = document.getElementById('pbLabel')
    if (lab) lab.textContent = playerLabel || '播放'
    var rateBtn = bar.querySelector('[data-action="player-rate"]')
    if (rateBtn) {
      var pr = Number(state.settings.playerRate) || 1
      rateBtn.textContent = (pr === 1 ? '1.0' : String(pr)) + 'x'
    }
    var loopBtn = bar.querySelector('[data-action="player-loop"]')
    if (loopBtn) loopBtn.classList.toggle('on', !!state.settings.playerLoop)
  }
  function startPlayer(label, a, explicitRate) {
    playerLabel = String(label || '播放')
    if (a) {
      if (!explicitRate) {
        try { a.playbackRate = Number(state.settings.playerRate) || 1 } catch (e) {}
      }
      a.loop = !!state.settings.playerLoop
    }
    updatePlayerBar()
  }
  function hidePlayer() {
    playerLabel = ''
    var bar = document.getElementById('playerBar')
    if (bar) bar.hidden = true
  }
  function stopPlayer() {
    stopSpeech()
    hidePlayer()
  }
  function stopSpeech() {
    speechToken++
    if (synth) synth.cancel()
    var tts = nativeTts()
    if (tts) { try { tts.stop() } catch (e) {} }
    nativeTtsPending = null
    if (currentAudio) {
      currentAudio.onended = null
      currentAudio.onerror = null
      try { currentAudio.pause() } catch (e) {}
      currentAudio = null
    }
    hidePlayer()
    Array.prototype.forEach.call(document.querySelectorAll('.is-speaking'), function (el) { el.classList.remove('is-speaking') })
  }
    function speakTTSWithEnd(text, onEnd, rate) {
    if (synth) {
      var u = utter(text, rate)
      u.onend = onEnd
      synth.speak(u)
      return
    }
    var tts = nativeTts()
    if (tts) {
      var id = ''
      try { id = String(tts.speak(String(text).replace(/[“”"]/g, ''), Number(rate) || 0.9)) } catch (e) {}
      if (id && id.charAt(0) !== '!') {
        nativeTtsPending = { id: id, cb: onEnd }
      } else {
        nativeTtsPending = null
        setTimeout(onEnd, 80)
      }
      return
    }
    onEnd()
  }

  function playOne(text, onEnd, token, rate, srcOverride) {
    var src = srcOverride || (C.audioMap && C.audioMap[text])
    if (!src || !window.Audio) { speakTTSWithEnd(text, onEnd, rate); return }
    var a = new Audio(src)
    currentAudio = a
    if (rate) {
      try { a.playbackRate = rate } catch (e) {}
    }
    var settled = false
    function finish() {
      if (settled) return
      settled = true
      if (currentAudio === a) { currentAudio = null; hidePlayer() }
      onEnd()
    }
    a.onended = finish
    a.onerror = function () {
      if (settled) return
      settled = true
      if (currentAudio === a) { currentAudio = null; hidePlayer() }
      if (token === speechToken) speakTTSWithEnd(text, onEnd, rate)
      else onEnd()
    }
    var p = a.play()
    startPlayer(text, a, rate)
    if (p && p.catch) p.catch(function () {
      if (settled) return
      settled = true
      if (currentAudio === a) { currentAudio = null; hidePlayer() }
      if (token === speechToken) speakTTSWithEnd(text, onEnd, rate)
      else onEnd()
    })
  }

  // 直接播一个音频文件（绕口令慢速轨用；不经 audioMap）
  function playFile(path, label) {
    if (!path) return false
    stopSpeech()
    playOne(label || '', function () {}, speechToken, null, path)
    return true
  }

  function speak(text, voice, onDone) {
    stopSpeech()
    var token = speechToken
    var src = voice === 'B' && C.audioBMap ? C.audioBMap[text] : null
    if (voice === 'B' && !src) toast('B 音轨未打包，先播放 A 音')
    var hasAudio = src || (C.audioMap && C.audioMap[text])
    if (!hasAudio && !ttsReady()) {
      var ts = nativeTtsState()
      toast(ts === 'loading'
        ? '系统韩语语音正在初始化，请稍后再试'
        : nativeTts() ? '没有离线音频，系统韩语语音也未安装' : '这条暂无离线音频，系统也没有韩语语音包')
      if (onDone) setTimeout(onDone, 0)
      return false
    }
    playOne(text, function () { if (onDone) onDone() }, token, 0, src)
    return true
  }

  function speakLetter(letter, voice, onDone) {
    return speak(letter, voice, onDone)
  }

  function playSequence(texts, rate, gap, onIndex) {
    stopSpeech()
    var token = speechToken
    var between = gap == null ? 280 : gap
    function next(i) {
      if (token !== speechToken || i >= texts.length) return
      if (onIndex) { try { onIndex(i) } catch (e) {} }
      playOne(texts[i], function () {
        if (token !== speechToken) return
        setTimeout(function () { if (token === speechToken) next(i + 1) }, between)
      }, token, rate)
    }
    next(0)
  }

  function playUrl(url, onEnd, label) {
    if (!window.Audio) { if (onEnd) onEnd(); return }
    var a = new Audio(url)
    currentAudio = a
    a.onended = function () {
      if (currentAudio === a) { currentAudio = null; hidePlayer() }
      if (onEnd) onEnd()
    }
    a.onerror = function () {
      if (currentAudio === a) { currentAudio = null; hidePlayer() }
      if (onEnd) onEnd()
    }
    var p = a.play()
    startPlayer(label || '录音回放', a)
    if (p && p.catch) p.catch(function () {
      if (currentAudio === a) { currentAudio = null; hidePlayer() }
      if (onEnd) onEnd()
    })
  }

  /* ---------- 录音 ---------- */
  var recorder = null
  var recStream = null
  var recChunks = []
  var recUrl = null
  var recTask = null
  var recDuration = 0
  var recording = false
  var recStart = 0
  var recMeta = null
  var recTimer = null
  var recGen = 0

  /* 录音库：IndexedDB，仅本机 */
  var clipCache = []
  var clipTotal = 0
  var clipDbPromise = null
  function clipDb() {
    if (!('indexedDB' in window)) return Promise.reject(new Error('no-indexeddb'))
    if (!clipDbPromise) {
      clipDbPromise = new Promise(function (resolve, reject) {
        var req = indexedDB.open('hangul30.recordings', 1)
        req.onupgradeneeded = function () {
          var db = req.result
          if (!db.objectStoreNames.contains('clips')) db.createObjectStore('clips', { keyPath: 'id' })
        }
        req.onsuccess = function () { resolve(req.result) }
        req.onerror = function () { reject(req.error || new Error('idb-open-failed')) }
      })
    }
    return clipDbPromise
  }
  function clipTx(mode, fn) {
    return clipDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('clips', mode)
        var store = tx.objectStore('clips')
        var req = fn(store)
        tx.oncomplete = function () { resolve(req ? req.result : undefined) }
        tx.onerror = function () { reject(tx.error || new Error('idb-tx-failed')) }
      })
    })
  }
  function clipPut(clip) { return clipTx('readwrite', function (s) { return s.put(clip) }) }
  function clipPutMany(clips) {
    return clipTx('readwrite', function (s) {
      for (var i = 0; i < clips.length; i++) s.put(clips[i])
    })
  }
  function clipGet(id) { return clipTx('readonly', function (s) { return s.get(id) }) }
  function clipDelete(id) { return clipTx('readwrite', function (s) { return s.delete(id) }) }
  function clipClear() { return clipTx('readwrite', function (s) { return s.clear() }) }
  function clipAll() {
    return clipTx('readonly', function (s) { return s.getAll() }).then(function (all) {
      return (all || []).sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)) })
    })
  }
    function refreshClips() {
    return clipAll().then(function (all) {
      clipTotal = all.length
      clipCache = all.slice(0, 30)
      var meta = all.map(function (c) {
        return {
          id: c.id,
          task: c.task || '',
          kind: c.kind || '',
          kr: c.kr || '',
          scene: c.scene || '',
          createdAt: c.createdAt || '',
          duration: Number(c.duration) || 0
        }
      })
      if (JSON.stringify(meta) !== JSON.stringify(state.recordings || [])) {
        state.recordings = meta
        save()
      }
      return clipCache
    }).catch(function () { return clipCache })
  }
  function playClip(id) {
    clipGet(id).then(function (c) {
      if (!c || !c.blob) { toast('这条录音已不存在'); return }
      stopSpeech()
      var url = URL.createObjectURL(c.blob)
      playUrl(url, function () { URL.revokeObjectURL(url) }, '我的录音')
    })
  }
  function deleteClip(id) {
    clipDelete(id).then(refreshClips).then(function () {
      if (route().name === 'stats') render()
      toast('已删除')
    }).catch(function () { toast('删除失败') })
  }

  function recSupported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder)
  }
  function stopRecStream() {
    if (recStream) {
      recStream.getTracks().forEach(function (t) { try { t.stop() } catch (e) {} })
      recStream = null
    }
  }
  function resetRecording() {
    recGen++
    if (recTimer) { clearInterval(recTimer); recTimer = null }
    if (recorder) {
      recorder.onstop = null
      recorder.onerror = null
      recorder.ondataavailable = null
      if (recorder.state !== 'inactive') {
        try { recorder.stop() } catch (e) {}
      }
    }
    recorder = null
    stopRecStream()
    if (recUrl) { URL.revokeObjectURL(recUrl); recUrl = null }
    recTask = null
    recDuration = 0
    recording = false
  }
  function showRecTime() {
    if (!recording) return
    if (recMeta && (recMeta.kind === 'intro' || recMeta.kind === 'oral')) {
      var clock = document.getElementById(recMeta.kind === 'oral' ? 'oralClock' : 'introClock')
      if (!clock) return
      var left = Math.max(0, Math.ceil((introDeadline - Date.now()) / 1000))
      clock.textContent = Math.floor(left / 60) + ':' + pad(left % 60)
      clock.className = 'intro-clock' + (left <= 10 ? ' late' : '')
      if (left <= 0) { introDeadline = 0; stopRecording() }
      return
    }
    var el = document.getElementById('recStatus')
    if (!el) return
    var sec = Math.floor((Date.now() - recStart) / 1000)
    el.textContent = '录音中 ' + Math.floor(sec / 60) + ':' + pad(sec % 60) + ' · 再点一次停止'
  }
  async function startRecording(task, meta) {
    if (!recSupported()) { toast('这个环境不能录音，请用 Edge 或安卓 App'); return }
    stopSpeech()
    resetRecording()
    var startGen = recGen
    var startRoute = route().name + '/' + (route().param || '')
    try {
      recStream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch (e) {
      var name = e && e.name
      toast(name === 'NotAllowedError' ? '麦克风被拒绝，请在系统设置里允许' : name === 'NotFoundError' ? '没有检测到麦克风' : '打不开麦克风：' + (e.message || name))
      return
    }
    if (startGen !== recGen || startRoute !== route().name + '/' + (route().param || '')) {
      stopRecStream()
      return
    }
    recChunks = []
    var mime = ''
    try {
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) mime = 'audio/webm;codecs=opus'
      else if (MediaRecorder.isTypeSupported('audio/mp4')) mime = 'audio/mp4'
    } catch (e) {}
    try {
      recorder = mime ? new MediaRecorder(recStream, { mimeType: mime }) : new MediaRecorder(recStream)
    } catch (e) {
      toast('录音器初始化失败：' + (e.message || e.name))
      stopRecStream()
      return
    }
    recTask = task
    recDuration = 0
    recording = true
    recStart = Date.now()
    recMeta = Object.assign({ task: task }, meta || {})
    introDeadline = recMeta.kind === 'intro' ? recStart + 60000 : recMeta.kind === 'oral' ? recStart + 180000 : 0
    if (!meta) {
      try {
        var scene = C.phrases.scenes.filter(function (s) { return s.id === state.speak.scene })[0]
        if (scene && scene.items[state.speak.idx]) recMeta.kr = scene.items[state.speak.idx].kr
      } catch (e) {}
    }
    var gen = ++recGen
    recorder.ondataavailable = function (e) { if (e.data && e.data.size) recChunks.push(e.data) }
    recorder.onerror = function () { if (gen !== recGen) return; toast('录音中断，请重试'); recording = false; stopRecStream(); render() }
    recorder.onstop = function () {
      if (gen !== recGen) return
      recording = false
      introDeadline = 0
      if (recTimer) { clearInterval(recTimer); recTimer = null }
      stopRecStream()
      var blob = new Blob(recChunks, { type: (recorder && recorder.mimeType) || 'audio/webm' })
      recorder = null
      if (blob.size < 1000) { toast('没录到声音，检查麦克风权限'); render(); return }
      if (recUrl) URL.revokeObjectURL(recUrl)
      recUrl = URL.createObjectURL(blob)
      recDuration = Math.max(0.5, (Date.now() - recStart) / 1000)
      var meta = recMeta || { task: task }
      var clipId = meta.task + '-' + Date.now()
      var clipAt = new Date().toISOString()
      var clipMeta = {
        id: clipId,
        task: meta.task,
        kind: meta.kind || 'speak',
        kr: meta.kr || '',
        scene: meta.scene || state.speak.scene,
        createdAt: clipAt,
        duration: recDuration
      }
      state.recordings = (state.recordings || []).concat([clipMeta]).slice(-200)
      if (meta.kind !== 'intro' && meta.kind !== 'oral' && meta.kind !== 'dialogue') state.speak.count++
      state.speak.lastAt = clipAt
      if (meta.kind === 'intro') {
        state.intro.attempts = (state.intro.attempts || []).concat([{
          id: clipId, at: clipAt, duration: recDuration,
          task: meta.task, label: meta.label || '自介'
        }]).slice(-4)
      } else if (meta.kind === 'oral') {
        var oa = {
          id: clipId, at: clipAt, duration: recDuration,
          task: meta.task, label: meta.label || '100 词口述', score: 0
        }
        state.oral.attempts = (state.oral.attempts || []).concat([oa]).slice(-6)
        state.oral.last = oa
      }
      save()
      clipPut({
        id: clipId,
        task: meta.task,
        kind: meta.kind || 'speak',
        scene: meta.scene || state.speak.scene,
        kr: meta.kr || '',
        createdAt: clipAt,
        duration: recDuration,
        mime: blob.type || 'audio/webm',
        blob: blob
      }).then(function () {
        return refreshClips()
      }).catch(function () {
        toast('录音库写入失败，录音只在本次可用')
      })
      render()
    }
    recorder.start()
    render()
    recTimer = setInterval(showRecTime, 500)
  }
  function stopRecording() {
    if (recorder && recorder.state !== 'inactive') {
      try { recorder.stop() } catch (e) { recording = false; stopRecStream(); render() }
    }
  }
  function playMine() {
    if (!recUrl) return
    stopSpeech()
    playUrl(recUrl)
  }
  function playAB(text) {
    if (!recUrl) return
    stopSpeech()
    var token = speechToken
    playOne(text, function () {
      if (token !== speechToken) return
      setTimeout(function () { if (token === speechToken) playUrl(recUrl) }, 350)
    }, token)
  }

  /* ---------- 工具 ---------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  }
  function korean(s) { return '<span class="korean">' + esc(s) + '</span>' }
  function decodeHref(kr, zh, tag, ctx) {
    try {
      var o = { kr: String(kr || ''), zh: String(zh || ''), tag: String(tag || '') }
      if (ctx && ctx.k) o.ctx = ctx
      return 'decode/' + encodeURIComponent(JSON.stringify(o))
    } catch (e) { return 'decode' }
  }
  function decodeCtxList(ctx) {
    if (!ctx || !ctx.k) return null
    var kind = String(ctx.k)
    if (kind === 'reading') {
      var story = ((C.reading && C.reading.stories) || []).filter(function (s) { return s.id === ctx.id })[0]
      if (!story) return null
      return { label: '微阅读 · ' + story.title, items: (story.sentences || []).map(function (x) { return { kr: x.kr, zh: x.zh } }) }
    }
    if (kind === 'dialogue' || kind === 'dialogue-ok') {
      var d = (C.dialogue || {})[ctx.id]
      if (!d) return null
      var items = []
      ;(d.steps || []).forEach(function (st) {
        if (kind === 'dialogue') { items.push({ kr: st.a, zh: st.zh }); return }
        var ok = (st.options || []).filter(function (o) { return o.ok })[0]
        if (ok) items.push({ kr: ok.kr, zh: ok.zh })
      })
      return { label: (kind === 'dialogue' ? '对话 A · ' : '对话回应 · ') + d.title, items: items }
    }
    if (kind === 'grammar') {
      var p = ((C.grammar && C.grammar.patterns) || []).filter(function (x) { return x.id === ctx.id })[0]
      if (!p) return null
      return { label: '句型 · ' + p.pattern, items: (p.examples || []).map(function (x) { return { kr: x.kr, zh: x.zh } }) }
    }
    if (kind === 'scene') {
      var sc = ((C.phrases && C.phrases.scenes) || []).filter(function (s) { return s.id === ctx.id })[0]
      if (!sc) return null
      return { label: '场景 · ' + sc.zh, items: (sc.items || []).map(function (x) { return { kr: x.kr, zh: x.zh } }) }
    }
    return null
  }
  function icon(name, cls) {
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || ICONS.today) + '</svg>'
  }
  function deckName(c) { return DECK[c.deck] || c.deck }
  // 自绘 SVG 小贴纸：不依赖外部图片，原创几何图形，用在徽章 / 收藏册 / 手账 / 阅读
  function stickerSvg(kind, seed, theme) {
    var n = Math.abs(Number(seed) || 0)
    var pal = ['#e8a87c', '#7fa99b', '#c38d9e', '#e2b04a', '#7d9cc0', '#b08968']
    var c = pal[n % pal.length]
    var c2 = pal[(n + 2) % pal.length]
    var inner = ''
    if (kind === 'story') {
      var key = String(theme || '')
      var hs = 0
      for (var qi = 0; qi < key.length; qi++) hs = (hs * 31 + key.charCodeAt(qi)) % 997
      c = pal[hs % pal.length]
      c2 = pal[(hs + 2) % pal.length]
      if (key === 'market') {
        inner = '<path d="M12 27h40l-5 23H17z" fill="' + c + '" stroke="#4a3f35" stroke-width="1.6" stroke-linejoin="round"/>' +
          '<path d="M22 28c0-9 4-14 10-14s10 5 10 14" fill="none" stroke="' + c2 + '" stroke-width="3" stroke-linecap="round"/>' +
          '<path d="M25 34v9M32 34v9M39 34v9" stroke="#fff6ea" stroke-width="2" stroke-linecap="round"/>'
      } else if (key === 'rain') {
        inner = '<path d="M8 31c4-13 15-19 24-19s20 6 24 19z" fill="' + c + '" stroke="#4a3f35" stroke-width="1.6" stroke-linejoin="round"/>' +
          '<path d="M32 30v18c0 4 3 6 6 6s5-2 5-5" fill="none" stroke="' + c2 + '" stroke-width="3" stroke-linecap="round"/>' +
          '<path d="M18 44l-2 5M24 48l-2 5M46 44l-2 5" stroke="' + c + '" stroke-width="2.4" stroke-linecap="round"/>'
      } else if (key === 'cafe') {
        inner = '<path d="M14 25h29v13a10 10 0 0 1-10 10H24a10 10 0 0 1-10-10z" fill="' + c + '" stroke="#4a3f35" stroke-width="1.6"/>' +
          '<path d="M43 29h5a6 6 0 0 1 0 12h-5" fill="none" stroke="' + c2 + '" stroke-width="3"/>' +
          '<path d="M24 19c-3-4 3-5 0-9M33 19c-3-4 3-5 0-9" fill="none" stroke="' + c2 + '" stroke-width="2.4" stroke-linecap="round"/>' +
          '<path d="M16 52h34" stroke="' + c + '" stroke-width="3" stroke-linecap="round"/>'
      } else if (key === 'subway') {
        inner = '<rect x="13" y="10" width="38" height="36" rx="8" fill="' + c + '" stroke="#4a3f35" stroke-width="1.6"/>' +
          '<rect x="19" y="16" width="11" height="10" rx="2" fill="#fff6ea"/><rect x="34" y="16" width="11" height="10" rx="2" fill="#fff6ea"/>' +
          '<circle cx="22" cy="52" r="4" fill="#4a3f35"/><circle cx="42" cy="52" r="4" fill="#4a3f35"/>' +
          '<path d="M22 38h20" stroke="' + c2 + '" stroke-width="3" stroke-linecap="round"/>'
      } else if (key === 'park') {
        inner = '<rect x="29" y="34" width="6" height="20" rx="2" fill="#b08968"/>' +
          '<circle cx="32" cy="24" r="14" fill="' + c + '" opacity=".9"/><circle cx="21" cy="31" r="8" fill="' + c + '" opacity=".85"/><circle cx="43" cy="31" r="8" fill="' + c + '" opacity=".85"/>' +
          '<circle cx="27" cy="20" r="2.2" fill="#fff6ea"/><circle cx="37" cy="24" r="2.2" fill="' + c2 + '"/>'
      } else if (key === 'birthday') {
        inner = '<rect x="12" y="33" width="40" height="20" rx="5" fill="' + c + '" stroke="#4a3f35" stroke-width="1.6"/>' +
          '<rect x="16" y="25" width="32" height="10" rx="4" fill="#fff6ea" stroke="' + c + '" stroke-width="2"/>' +
          '<rect x="30" y="13" width="4" height="12" rx="1" fill="' + c2 + '"/><circle cx="32" cy="11" r="3" fill="#e2b04a"/>' +
          '<path d="M18 42h28" stroke="#fff6ea" stroke-width="2.2" stroke-dasharray="3 4"/>'
      } else if (key === 'pharmacy') {
        inner = '<rect x="12" y="12" width="40" height="40" rx="10" fill="#fff6ea" stroke="' + c + '" stroke-width="3"/>' +
          '<path d="M27 19h10v8h8v10h-8v8H27v-8h-8V27h8z" fill="' + c + '" stroke="' + c2 + '" stroke-width="1.2"/>'
      } else if (key === 'busan') {
        inner = '<circle cx="44" cy="18" r="8" fill="' + c + '"/>' +
          '<path d="M8 37c6-6 12-6 18 0s12 6 18 0 12-6 18 0" fill="none" stroke="' + c + '" stroke-width="4" stroke-linecap="round"/>' +
          '<path d="M8 48c6-6 12-6 18 0s12 6 18 0 12-6 18 0" fill="none" stroke="' + c2 + '" stroke-width="3" stroke-linecap="round" opacity=".85"/>'
      } else {
        inner = '<circle cx="32" cy="32" r="24" fill="' + c + '" opacity=".18"/><circle cx="32" cy="24" r="11" fill="' + c + '" opacity=".9"/><circle cx="27.5" cy="22" r="2" fill="#fff6ea"/><circle cx="36.5" cy="22" r="2" fill="#fff6ea"/>'
      }
    } else if (kind === 'badge') {
      inner = '<path d="M32 9l6.5 14.2 15.5 2.1-11.3 10.8 2.8 15.4L32 43.8 18.5 51.5l2.8-15.4L10 25.3l15.5-2.1z" fill="' + c + '" stroke="#4a3f35" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<circle cx="32" cy="30" r="5.5" fill="#fff6ea" opacity=".9"/>'
    } else if (kind === 'journal') {
      inner = '<rect x="9" y="12" width="46" height="42" rx="6" fill="#fff6ea" stroke="' + c + '" stroke-width="2.5"/>' +
        '<circle cx="44" cy="22" r="8" fill="' + c + '" opacity=".85"/>' +
        '<path d="M16 30h22M16 37h26M16 44h18" stroke="' + c2 + '" stroke-width="2.6" stroke-linecap="round"/>'
    } else {
      inner = '<circle cx="32" cy="32" r="24" fill="' + c + '" opacity=".18"/>' +
        '<circle cx="32" cy="24" r="11" fill="' + c + '" opacity=".9"/>' +
        '<path d="M20 33c4-4 8-4 12 0s8 4 12 0" fill="none" stroke="' + c2 + '" stroke-width="2.6" stroke-linecap="round"/>' +
        '<circle cx="27.5" cy="22" r="2" fill="#fff6ea"/><circle cx="36.5" cy="22" r="2" fill="#fff6ea"/>'
    }
    return '<svg class="sticker-svg ' + esc(kind || 'scene') + '" viewBox="0 0 64 64" aria-hidden="true" focusable="false">' + inner + '</svg>'
  }
  function posName(p) { return POS_ZH[p] || p || '' }

  var toastTimer = null
  function ensureToast() {
    var el = document.getElementById('toast')
    if (!el) {
      el = document.createElement('div')
      el.id = 'toast'
      el.className = 'toast'
      el.setAttribute('role', 'status')
      el.setAttribute('aria-live', 'polite')
      el.setAttribute('aria-atomic', 'true')
      document.body.appendChild(el)
    }
    return el
  }
  function toast(msg) {
    var el = ensureToast()
    el.textContent = msg
    el.classList.add('show')
    clearTimeout(toastTimer)
    toastTimer = setTimeout(function () { el.classList.remove('show') }, 2200)
  }

  // 站内确认卡：替掉 window.confirm（系统弹窗会冻结页面，样式也不受控）
  var askEl = null
  var askResolve = null
  var askReturnFocus = null
  function ensureAsk() {
    if (askEl) return askEl
    askEl = document.createElement('div')
    askEl.className = 'ask'
    askEl.hidden = true
    askEl.innerHTML =
      '<div class="ask-card" role="dialog" aria-modal="true" aria-describedby="askMsg">' +
      '<p class="ask-msg" id="askMsg"></p>' +
      '<div class="ask-acts"><button type="button" class="ask-no">取消</button>' +
      '<button type="button" class="ask-yes">确定</button></div></div>'
    document.body.appendChild(askEl)
    askEl.querySelector('.ask-no').addEventListener('click', function () { closeAsk(false) })
    askEl.querySelector('.ask-yes').addEventListener('click', function () { closeAsk(true) })
    askEl.addEventListener('mousedown', function (e) {
      if (e.target === askEl) closeAsk(false)
    })
    document.addEventListener('keydown', function (e) {
      if (!askEl || askEl.hidden) return
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeAsk(false) }
      else if (e.key === 'Enter') {
        // 焦点在按钮上时交给按钮自己响应（Enter 在“取消”上就该取消）；
        // 只有焦点落在卡片空白处时才默认确认。
        var ae = document.activeElement
        if (!ae || !/^(BUTTON|A)$/.test(ae.tagName)) { e.preventDefault(); e.stopImmediatePropagation(); closeAsk(true) }
      }
      else if (e.key === 'Tab') {
        // 两个按钮之间转圈，别让 Tab 跑到后面的页面里
        e.stopImmediatePropagation()
        var btns = askEl.querySelectorAll('button')
        var first = btns[0]
        var last = btns[btns.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    })
    return askEl
  }
  function closeAsk(ok) {
    if (!askEl || askEl.hidden) return
    askEl.hidden = true
    var res = askResolve
    var back = askReturnFocus
    askResolve = null
    askReturnFocus = null
    if (res) res(ok)
    // 关掉后把焦点送回触发它的那个按钮，键盘用户不会掉到页面顶部
    if (back && back.isConnected) { try { back.focus() } catch (e) {} }
  }
  function ask(msg) {
    // 弹窗打开期间不覆盖前一次的 resolver，避免连点返回/双击链接让前一个 Promise 永不结束。
    if (askEl && !askEl.hidden) return Promise.resolve(false)
    ensureAsk()
    askReturnFocus = document.activeElement
    askEl.querySelector('.ask-msg').textContent = msg
    askEl.hidden = false
    setTimeout(function () { askEl.querySelector('.ask-yes').focus() }, 0)
    return new Promise(function (res) { askResolve = res })
  }


  // 进度从 0 起步时也给一条可见的红笔起点，避免“1/388 却像没开始”
  function fillWidth(pct) {
    var n = Math.max(0, Math.min(100, Number(pct) || 0))
    return n > 0 ? 'max(3px, ' + n + '%)' : '0'
  }

  function capturePageMemory() {
    var mem = { y: window.scrollY, details: [], strips: [] }
    var details = document.querySelectorAll('details')
    Array.prototype.forEach.call(details, function (d, i) {
      if (d.open) mem.details.push(i)
    })
    var strips = document.querySelectorAll('.chiprow, .datebar, .scene-strip, .scenechips, .letter-grid, .phono-grid')
    Array.prototype.forEach.call(strips, function (s, i) {
      if (s.scrollLeft > 1) mem.strips.push({ i: i, left: s.scrollLeft })
    })
    return mem
  }

  function restorePageMemory(mem) {
    if (!mem) return false
    var details = document.querySelectorAll('details')
    Array.prototype.forEach.call(details, function (d, i) {
      if (mem.details && mem.details.indexOf(i) >= 0) d.open = true
    })
    var strips = document.querySelectorAll('.chiprow, .datebar, .scene-strip, .scenechips, .letter-grid, .phono-grid')
    ;(mem.strips || []).forEach(function (s) {
      if (strips[s.i]) strips[s.i].scrollLeft = s.left
    })
    var target = mem.y || 0
    function applyScroll() {
      var maxY = Math.max(0, document.body.scrollHeight - window.innerHeight)
      window.scrollTo(0, Math.min(target, maxY))
    }
    applyScroll()
    requestAnimationFrame(applyScroll)
    if (pageScrollTimer) clearTimeout(pageScrollTimer)
    pageScrollTimer = setTimeout(applyScroll, 240)
    return true
  }

  var KNOWN_ROUTE_NAMES = [
    'today', 'cards', 'letters', 'phrases', 'speak', 'stats', 'review', 'practice', 'drill',
    'check', 'spell', 'grammar', 'phonology', 'intro', 'library', 'numbers', 'quiz', 'final',
    'oral', 'dialogue', 'radio', 'map', 'method', 'decode', 'typing', 'journal', 'writing',
    'wordbook', 'reading', 'post30', 'search', 'start',
    'village', 'grammarlab', 'studio', 'wordpacks', 'dictionary', 'skits', 'typeclub', 'challenge',
    'course', 'placement', 'grammarcat', 'vocabcat', 'writinglab', 'exam', 'culture', 'textbooks'
  ]

  function isNavName(name) {
    for (var i = 0; i < NAV.length; i++) if (NAV[i][0] === name) return true
    return false
  }

  function decodeParamSafe(s) {
    try { return decodeURIComponent(s) } catch (e) { return s }
  }

  // 兼容 data-nav="page/param" 与分开传入 (name, param)：统一拆成标准路由，斜杠只在第一个处分割。
  function parseRouteTarget(rawName, param) {
    var name = String(rawName || 'today').trim()
    if (name.indexOf('#/') === 0) name = name.slice(2)
    else if (name.indexOf('#') === 0) name = name.slice(1)
    if ((param === undefined || param === null || param === '') && name.indexOf('/') >= 0) {
      var idx = name.indexOf('/')
      var rest = name.slice(idx + 1)
      param = rest ? decodeParamSafe(rest) : null
      name = name.slice(0, idx)
    }
    name = name || 'today'
    param = (param === undefined || param === null || param === '') ? null : String(param)
    return { name: name, param: param }
  }

  function routeFromHash(hash) {
    var h = String(hash || '')
    if (h.indexOf('#/') !== 0) return null
    var raw = h.slice(2)
    var slash = raw.indexOf('/')
    var name = slash >= 0 ? raw.slice(0, slash) : raw
    var param = slash >= 0 && raw.slice(slash + 1) ? decodeParamSafe(raw.slice(slash + 1)) : null
    if (KNOWN_ROUTE_NAMES.indexOf(name) < 0) return { name: 'today', param: null, invalidName: name }
    return { name: name, param: param }
  }

  function formatRouteHash(name, param) {
    var t = parseRouteTarget(name, param)
    return '#/' + t.name + (t.param !== null ? '/' + encodeURIComponent(t.param) : '')
  }

  function currentRouteHash() {
    var r = routeFromHash(location.hash)
    if (r && !r.invalidName) return location.hash
    if (r && r.invalidName) return '#/today'
    if (lastRender.name) return formatRouteHash(lastRender.name, lastRender.param)
    return '#/today'
  }

  function route() {
    var r = routeFromHash(location.hash)
    if (r) return { name: r.name, param: r.param }
    // 非路由锚点（如 #main）不再被当成页面名；保持当前已渲染页面。
    if (lastRender.name) return { name: lastRender.name, param: lastRender.param }
    return { name: 'today', param: null }
  }

  function canonicalParentRoute(r) {
    if (!r || !r.name) return null
    if (r.name === 'letters' && r.param) return { name: 'letters', param: null }
    if (r.name === 'cards' && r.param) return { name: 'cards', param: null }
    if (isNavName(r.name)) return null
    if (r.name === 'drill') return { name: 'practice', param: null }
    if (r.name === 'quiz') {
      var pm = r.param || ''
      return { name: quizParent(pm), param: null }
    }
    if (r.name === 'grammar' && r.param === 'quiz') return { name: 'grammar', param: null }
    if (r.name === 'library' && r.param) return { name: 'library', param: null }
    if (r.name === 'dialogue' && r.param) return { name: 'dialogue', param: null }
    if (r.name === 'radio' && r.param) return { name: 'radio', param: null }
    if (r.name === 'journal' && r.param) return { name: 'journal', param: null }
    if (r.name === 'reading' && r.param) return { name: 'reading', param: null }
    if (r.name === 'wordpacks' && r.param) return { name: 'wordpacks', param: null }
    if (r.name === 'skits' && r.param) return { name: 'skits', param: null }
    if (r.name === 'course' && r.param) return { name: 'course', param: null }
    if (r.name === 'writinglab' && r.param) return { name: 'writinglab', param: null }
    if (r.name === 'exam' && r.param) return { name: 'exam', param: null }
    if (r.name === 'grammarcat' && r.param) return { name: 'grammarcat', param: null }
    if (r.name === 'vocabcat' && r.param) return { name: 'vocabcat', param: null }
    if (r.name === 'culture' && r.param) return { name: 'culture', param: null }
    if (r.name === 'oral') return { name: 'final', param: null }
    return { name: 'today', param: null }
  }

  // 参数切换属于「同层页内选择」还是「跨层级」：
  // - 筛选 / 分类 tab（场景、方法课、规则、写作、回顾日期、句型选择）：replaceState，不压历史、不出子页返回；
  // - 详情页之间换同类项（字母之间、手账历史日之间、阅读上下篇、拆读上下句）：replaceState；
  // - 列表/根页 → 详情：pushState，浏览器/系统返回能回到列表。
  function isSelectParamChange(fromR, toR) {
    if (!fromR || !toR || fromR.name !== toR.name) return false
    var n = toR.name
    if (n === 'phrases' || n === 'method' || n === 'phonology' || n === 'writing' || n === 'review' || n === 'decode') return true
    if (n === 'grammarcat' || n === 'vocabcat' || n === 'culture') return true
    if (n === 'grammar') return fromR.param !== 'quiz' && toR.param !== 'quiz'
    if (n === 'letters' || n === 'reading' || n === 'wordpacks' || n === 'skits' || n === 'writinglab' || n === 'course') return fromR.param !== null && toR.param !== null
    if (n === 'journal') return true
    return false
  }


  // 层级深度用于转场方向：底部标签根页为 0，其余沿 canonicalParentRoute 逐级累加。
  function pageDepth(r) {
    var depth = 0
    var cur = r
    var seen = {}
    while (cur && depth < 6) {
      var key = cur.name + '|' + (cur.param || '')
      if (seen[key]) break
      seen[key] = 1
      var p = canonicalParentRoute(cur)
      if (!p) break
      depth++
      cur = p
    }
    return depth
  }

    function initHistory() {
    var st = history.state || {}
    histPos = typeof st.h30Pos === 'number' ? st.h30Pos : 0
    var h = currentRouteHash()
    try { history.replaceState({ h30: h, h30Pos: histPos, h30Return: st.h30Return || null }, '', h) } catch (e) {}
    histByPos[histPos] = h
    histReturnByPos[histPos] = st.h30Return || null
    navReturn = histReturnByPos[histPos] || null
  }

  function pruneForwardHist() {
    Object.keys(histByPos).forEach(function (k) {
      if (Number(k) > histPos) { delete histByPos[k]; delete histReturnByPos[k] }
    })
  }

  function findEarlierPos(hash) {
    var best = -1
    Object.keys(histByPos).forEach(function (k) {
      var p = Number(k)
      if (p < histPos && histByPos[k] === hash && p > best) best = p
    })
    return best
  }

  function goHistoryTo(targetPos) {
    if (targetPos === histPos || targetPos < 0) return false
    bypassNextPos = targetPos
    try { history.go(targetPos - histPos); return true } catch (e) { bypassNextPos = null; return false }
  }

  function backNavTarget(t) {
    if (!t) return
    backNav(t.name, t.param)
  }

  // 明确写出的返回目标必须真的到达目标（例如字母详情“字母表”不能回到场景）：
  // 目标已在更早的浏览器历史里就 history.go 回去，否则 replace 当前条目，绝不 push 出「回列表又返回详情」的环。
  function backNav(name, param) {
    var t = parseRouteTarget(name, param)
    if (KNOWN_ROUTE_NAMES.indexOf(t.name) < 0) t = { name: 'today', param: null }
    var hash = formatRouteHash(t.name, t.param)
    var earlier = findEarlierPos(hash)
    if (earlier >= 0) {
      pendingBack = true
      if (goHistoryTo(earlier)) return
      pendingBack = false
    }
    if (location.hash === hash) {
      navReturn = null
      render(true)
      return
    }
    goRoute(t.name, t.param, { replace: true, returnTo: null })
  }

  // 上下文返回（无明确目标文案、来源拆读、硬件/系统返回）：优先回浏览器上一页，再退到默认父级。
  function historyBack(fallbackName, fallbackParam) {
    if (histByPos[histPos - 1]) {
      pendingBack = true
      if (goHistoryTo(histPos - 1)) return
      pendingBack = false
    }
    var fb = fallbackName ? parseRouteTarget(fallbackName, fallbackParam) : { name: 'today', param: null }
    backNav(fb.name, fb.param)
  }

  var swapDir = ''
  function requestSwap(dir) { swapDir = dir === 'next' || dir === 'prev' ? dir : 'in' }
  function sceneSwapDir(fromId, toId) {
    var list = C.phrases.scenes
    var from = -1
    var to = -1
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === fromId) from = i
      if (list[i].id === toId) to = i
    }
    if (from < 0 || to < 0 || from === to) return 'in'
    return to > from ? 'next' : 'prev'
  }

  // 仅场景 tab 参数不改变底部一级层级；其余子页即使参数是页内筛选，也仍是今日下面的子页。
  var IN_PAGE_PARAM = { phrases: 1 }

  function hasContextReturn(r) {
    if (!r || !navReturn) return false
    if (navReturn === 'start' && r.name !== 'start') return true
    if (navReturn === 'search' && r.name !== 'search') return true
    return false
  }

  function contextBackSpec(r) {
    if (!hasContextReturn(r)) return null
    if (navReturn === 'start') return { label: '3 分钟上手', target: 'start' }
    if (navReturn === 'search') return { label: '搜索结果', target: 'search' }
    return null
  }

  function activeTabFor(r) {
    if (!r || !r.name) return null
    if (r.name === 'letters' || r.name === 'cards' || r.name === 'phrases' || r.name === 'speak' || r.name === 'today' || r.name === 'stats') return r.name
    return null
  }

  function isSelectOnlyRoute(r) {
    return !!(r && IN_PAGE_PARAM[r.name])
  }

  function isSubPage(r) {
    var cardSession = !!r && r.name === 'cards' && session && session.queue && session.idx < session.queue.length
    if (!r) return false
    if (hasContextReturn(r)) return true
    if (cardSession) return false
    if (isSelectOnlyRoute(r)) return false
    if (r.name === 'cards' || r.name === 'letters') return !!r.param
    if (isNavName(r.name)) return false
    return true
  }

  function goRoute(name, param, opts) {
    opts = opts || {}
    var cur = route()
    var target = parseRouteTarget(name, param)
    if (KNOWN_ROUTE_NAMES.indexOf(target.name) < 0) target = { name: 'today', param: null }
    var sameName = cur.name === target.name
    var returnVal = opts.returnTo !== undefined ? (opts.returnTo || null) : (sameName ? navReturn : null)
    navReturn = returnVal
    if (target.name !== 'speak' && target.name !== 'intro' && target.name !== 'oral' && target.name !== 'dialogue' && target.name !== 'studio' && target.name !== 'skits') resetRecording()
    var hash = formatRouteHash(target.name, target.param)
    if (location.hash === hash) { render(!!opts.forceTop); return }
    var replace = opts.replace === true || (!opts.forcePush && isSelectParamChange(cur, target))
    try {
      if (replace) {
        try { history.replaceState({ h30: hash, h30Pos: histPos, h30Return: returnVal }, '', hash) } catch (e2) { history.replaceState(null, '', hash) }
        histByPos[histPos] = hash
        histReturnByPos[histPos] = returnVal
        render()
      } else {
        pruneForwardHist()
        var nextPos = histPos + 1
        try { history.pushState({ h30: hash, h30Pos: nextPos, h30Return: returnVal }, '', hash) } catch (e3) { location.hash = hash; return }
        histPos = nextPos
        histByPos[histPos] = hash
        histReturnByPos[histPos] = returnVal
        render()
      }
    } catch (e) {
      location.hash = hash
    }
  }

  /* 唯一离开守卫：底部标签/data-nav 链接、应用内返回（doAppBack）、浏览器前进后退（handleNativePop）共用。
     两阶段执行——先串行做完所有确认询问（任一取消立即原样返回 false，不清理任何状态），全部通过后再统一清理会话与录音。 */
  async function guardSessionLeave(cur, toR) {
    toR = toR || {}
    var leavesExact = cur.name !== toR.name || (cur.param || null) !== (toR.param || null)
    var stayOnSub = function (name, param) { return toR.name === name && (param === undefined || toR.param === param) }

    if (leavesExact && hasUnsavedForm(cur) && !(await ask('表单还没保存，离开会丢弃这次填写。继续离开？'))) return false
    if (leavesExact && (recording || (cur.name === 'oral' && recUrl)) && !(await ask('这段录音还没保存，离开会丢失。继续离开？'))) return false

    var cleanCheck = !!(cur.name === 'check' && toR.name !== 'check' && checkRun)
    if (cleanCheck && !checkRun.done && !(await ask('退出这次拼读自测？已答的题不会保存。'))) return false

    var cleanSpell = !!(cur.name === 'spell' && toR.name !== 'spell' && spellQuiz)
    if (cleanSpell && !spellQuiz.done && !(await ask('退出这次盲拼？已答的题不会保存。'))) return false

    var cleanGrammar = !!(grammarQuiz && cur.name === 'grammar' && !(toR.name === 'grammar' && toR.param === 'quiz' && cur.param === 'quiz') && (cur.param === 'quiz' || toR.name !== 'grammar'))
    if (cleanGrammar && !grammarQuiz.done && !(await ask('退出句意配对？已答的题不会保存。'))) return false

    var cleanQuiz = !!(cur.name === 'quiz' && !stayOnSub('quiz') && quizRun)
    if (cleanQuiz && !quizRun.done && !(await ask('退出这次测验？已答的题不会保存。'))) return false

    var cleanPhono = !!(cur.name === 'phonology' && toR.name !== 'phonology' && phonoQuiz)
    if (cleanPhono && !phonoQuiz.done && !(await ask('退出这次音变自测？已答的题不会保存。'))) return false

    // 专项训练：已完成或仅预览未作答直接清；答过题但未完成统一确认后清掉，不再后台残留或静默丢题
    var cleanDrill = !!(cur.name === 'drill' && drillRun && (toR.name !== 'drill' || (toR.param || null) !== (cur.param || null)))
    if (cleanDrill && !drillRun.done && (drillRun.marks.length || drillRun.feedback)) {
      if (!(await ask('退出这次练习？已答的题不会保存。'))) return false
    }

    var cleanDialogue = !!(cur.name === 'dialogue' && dialogueRun && (toR.name !== 'dialogue' || (toR.param || null) !== (cur.param || null)))
    if (cleanDialogue && !dialogueRun.done) {
      if (!(await ask('退出这段对话？进度不会保存。'))) return false
    }

    var placeSc = cur.name === 'placement' ? placementScore() : null
    var cleanPlacement = !!(cur.name === 'placement' && toR.name !== 'placement' && LAB_UI.placementAns && Object.keys(LAB_UI.placementAns).length && placeSc.answered < placeSc.total)
    if (cleanPlacement && !(await ask('退出这次分级测试？已答的题不会保存。'))) return false

    var sameExamRun = cur.name === 'exam' && toR.name === 'exam' && (toR.param || null) === (cur.param || null)
    var leaveExamRun = !!(cur.name === 'exam' && cur.param && !sameExamRun)
    var examAnswered = Object.keys(LAB_UI.examAns || {}).length
    if (leaveExamRun && LAB_UI.examStart && !LAB_UI.examDone && examAnswered && !(await ask('退出这次模拟考？已答的题不会保存，计时将停止。'))) return false

    // ---- 第二阶段：离开已获允许，统一清理状态（SRS 轮次自动暂存快照，不弹窗） ----
    if (cur.name === 'cards' && session && !stayOnSub('cards')) {
      if (session.queue && session.idx >= session.queue.length) {
        session = null
        clearLastSession()
      } else {
        if (stashSession()) toast('已保存这一轮，回来可以接着学')
        else session = null
      }
    }
    if (cleanCheck) checkRun = null
    if (cleanSpell) spellQuiz = null
    if (cleanGrammar) grammarQuiz = null
    if (cleanQuiz) quizRun = null
    if (cleanPhono) phonoQuiz = null
    if (cleanDrill) drillRun = null
    if (cleanDialogue) { dialogueRun = null; persistDialogueRun() }
    if (cur.name === 'placement' && toR.name !== 'placement') LAB_UI.placementAns = {}
    if (leaveExamRun) {
      stopExamTimer()
      LAB_UI.examSet = ''; LAB_UI.examAns = {}; LAB_UI.examDone = false; LAB_UI.examStart = 0; LAB_UI.examResult = null
    }
    resetRecording()
    return true
  }

  function navUser(name, param, returnTo, opts) {
    var t = parseRouteTarget(name, param)
    if (KNOWN_ROUTE_NAMES.indexOf(t.name) < 0) t = { name: 'today', param: null }
    var o = opts || {}
    var toReturn = o.fromTab ? null : (returnTo || null)
    return guardSessionLeave(route(), t).then(function (ok) {
      if (!ok) return false
      flushDrafts()
      hkbCommit()
      goRoute(t.name, t.param, { returnTo: toReturn, forcePush: !!o.forcePush })
      return true
    })
  }

  function stashSession() {
    var hadReviews = !!(session && session.results && session.results.length)
    if (hadReviews && session.idx < session.queue.length) {
      lastSession = {
        date: dateKey(),
        queue: session.queue.slice(),
        idx: session.idx,
        reviewed: session.reviewed,
        results: session.results.slice()
      }
      saveLastSessionSnapshot()
    } else {
      clearLastSession()
    }
    session = null
    try { localStorage.removeItem(SESSION_KEY) } catch (e) {}
    return hadReviews
  }

  function endSession() {
    var hadReviews = stashSession()
    backNav(hadReviews ? 'review' : 'cards')
  }

  function hasUnsavedForm(currentRoute) {
    var r = currentRoute || route()
    var val = function (id) { var e = document.getElementById(id); return e ? e.value.trim() : '' }
    if (r.name === 'cards' && r.param) {
      if (r.param === 'new') return !!(val('cardFront') || val('cardBack') || val('cardSource'))
      var c = (state.customCards || []).filter(function (x) { return x.id === r.param })[0]
      if (!c) return false
      return val('cardFront') !== String(c.front || '') || val('cardBack') !== String(c.back || '') || val('cardSource') !== String(c.source || '')
    }
    if (r.name === 'library' && r.param) {
      if (r.param === 'new') return !!(val('libTitle') || val('libUrl') || val('libL1') || val('libL2') || val('libL3'))
      var ref = (state.library.refs || []).filter(function (x) { return x.id === r.param })[0]
      if (!ref) return false
      var now = [val('libTitle'), val('libUrl'), val('libCreator'), val('libPlatform'), val('libTag'), val('libL1'), val('libL2'), val('libL3'), val('libDay')].join('\n')
      var old = [ref.title, ref.url, ref.creator, ref.platform || 'douyin', ref.tag || '发音', learnedOf(ref)[0] || '', learnedOf(ref)[1] || '', learnedOf(ref)[2] || '', String(ref.day || '')].join('\n')
      return now !== old
    }
    return false
  }

  function finishAppBack(cb) {
    flushDrafts()
    hkbCommit()
    cb()
  }

  function appBack(target, useHistory) {
    if (backBusy) return backBusy
    backBusy = doAppBack(target, useHistory).then(function (v) { backBusy = null; return v }, function (e) { backBusy = null; throw e })
    return backBusy
  }

  async function doAppBack(target, useHistory) {
    var r = route()
    var hasExplicit = !!target
    var exTarget = hasExplicit ? parseRouteTarget(target, null) : null
    if (r.name === 'letters') stopSpeech()

    // 1. 弹层优先于页面返回
    if (askEl && !askEl.hidden) { if (!hasExplicit) closeAsk(false); return }
    if (document.querySelector('.picker.open')) { closePickers(); return }

    // 2. 页内临时覆盖状态：系统返回逐层剥开；明确写名的页内返回（如生词本/打字练习）也先退状态。
    var peelInPage = !hasExplicit || (exTarget.name === r.name && !useHistory)
    if (r.name === 'wordbook' && wbQuiz && peelInPage) {
      wbQuiz = null; render(true); return
    }
    if (r.name === 'practice' && mistakeRedo && peelInPage) {
      mistakeRedo = null; render(true); return
    }
    if (r.name === 'typing' && typingRun && (peelInPage || exTarget.name === 'typing')) {
      finishAppBack(function () {
        if (typingTimer) { clearTimeout(typingTimer); typingTimer = null }
        typingRun = null
        render(true)
      })
      return
    }
    if (r.name === 'method' && methodUI.run && !hasExplicit) {
      methodUI.run = null; render(); methodScrollTo('#method-gates'); return
    }
    if (r.name === 'phonology' && phonoQuiz && (peelInPage || (exTarget.name === 'phonology'))) {
      if (!phonoQuiz.done && !(await ask('退出这次音变自测？已答的题不会保存。'))) return
      finishAppBack(function () { phonoQuiz = null; render(true) })
      return
    }

    // 3. 新手引导第 2/3 步：系统返回（Esc / 硬件返回 / 无目标返回）先退回上一引导步，第 1 步再结束引导
    if (r.name === 'start' && !hasExplicit) {
      if (onboardStep > 0) { onboardStep--; render(true); return }
      finishOnboarding(true); return
    }

    // 4. 离开守卫与链接跳转、浏览器 Back 共用同一套确认与清理；先记住返回前页内会话标志用于确定原位落点
    var preFlags = {
      cardsSession: !!(r.name === 'cards' && session),
      checkRun: !!(r.name === 'check' && checkRun && !checkRun.done),
      spellQuiz: !!(r.name === 'spell' && spellQuiz),
      grammarQuiz: !!(r.name === 'grammar' && (r.param === 'quiz' || grammarQuiz)),
      quizRun: !!(r.name === 'quiz' && quizRun && !quizRun.done),
      dialogueRun: !!(r.name === 'dialogue' && dialogueRun)
    }
    var toR = hasExplicit ? exTarget : routeFromHash(histByPos[histPos - 1]) || canonicalParentRoute(r)
    if (!(await guardSessionLeave(r, toR || undefined))) return

    // 5. 常规落点：明确目标严格去文案对应目标；无目标按原页会话归宿或真实历史/上下文/父级回退
    finishAppBack(function () {
      if (hasExplicit) {
        if (useHistory) historyBack(exTarget.name, exTarget.param)
        else backNavTarget(exTarget)
        return
      }
      if (preFlags.cardsSession) { historyBack('cards'); return }
      if (preFlags.checkRun) { historyBack('today'); return }
      if (preFlags.spellQuiz || preFlags.dialogueRun) { render(true); return }
      if (preFlags.grammarQuiz) { backNav('grammar'); return }
      if (preFlags.quizRun) { backNav(navReturn || quizParent(r.param)); return }
      if (useHistory) {
        historyBack(r.name === 'decode' ? 'phrases' : 'today')
        return
      }
      if (hasContextReturn(r)) { backNav(contextBackSpec(r).target); return }
      var parentR = canonicalParentRoute(r)
      if (isNavName(r.name) || !parentR) {
        if (r.name !== 'today') backNav('today')
        else render(true)
        return
      }
      if (r.name === 'letters' || r.name === 'reading' || r.name === 'journal' || r.name === 'dialogue' || r.name === 'radio') historyBack(parentR.name, parentR.param)
      else backNav(parentR.name, parentR.param)
    })
  }

  // 原生浏览器 Back / Forward（popstate）：在重绘前检查 DOM 中的脏表单与未结束测验；取消则退回原历史位置。
  async function handleNativePop(evState, destHash) {
    if (popBusy) { popQueued = { state: evState, hash: destHash }; return }
    popBusy = true
    var fromR = { name: lastRender.name || 'today', param: lastRender.param }
    var toR = routeFromHash(destHash) || { name: 'today', param: null }
    var destPos = evState && typeof evState.h30Pos === 'number' ? evState.h30Pos : null
    var destReturn = evState && Object.prototype.hasOwnProperty.call(evState, 'h30Return') ? (evState.h30Return || null) : null
    // 与 data-nav 链接跳转、应用内返回按钮/Esc 共用同一个离开守卫
    var ok = await guardSessionLeave(fromR, toR)

    if (!ok) {
      // DOM 仍是原页面，只把地址和历史位置退回去；下一次 popstate 由 revertingPop 直接消费。
      popQueued = null
      revertingPop = true
      try {
        if (destPos !== null) history.go(histPos - destPos)
        else history.forward()
      } catch (e) { revertingPop = false; location.hash = formatRouteHash(fromR.name, fromR.param) }
      popBusy = false
      return
    }

    flushDrafts()
    hkbCommit()
    histPos = destPos
    histByPos[histPos] = destHash
    histReturnByPos[histPos] = destReturn
    navReturn = destReturn
    render()
    popBusy = false
    if (popQueued) { var q = popQueued; popQueued = null; handleNativePop(q.state, q.hash) }
  }

  // location.hash 直接赋值产生的未标记条目：同步认领为时间线的下一条位置并落盘当前草稿，绝不与异步 popstate 处理交叉改写 histByPos。
  function adoptHashEntry(destHash) {
    if (!destHash || destHash.indexOf('#/') !== 0) return
    flushDrafts()
    hkbCommit()
    var nextPos = histPos + 1
    pruneForwardHist()
    try { history.replaceState({ h30: destHash, h30Pos: nextPos, h30Return: null }, '', destHash) } catch (e) {}
    histPos = nextPos
    histByPos[histPos] = destHash
    histReturnByPos[histPos] = null
    navReturn = null
    render()
  }

  /* ---------- D7 拼读自测 ---------- */
  function stopCheckClock() {
    if (checkTimer) { clearInterval(checkTimer); checkTimer = null }
  }

  function tickCheckClock() {
    var el = document.getElementById('checkClock')
    if (!el || !checkItemStart) return
    var elapsed = Date.now() - checkItemStart
    var left = 3000 - elapsed
    if (left > 0) {
      el.textContent = (left / 1000).toFixed(1) + ' 秒'
      el.className = 'check-clock'
    } else {
      el.textContent = '超时 · 仍可判'
      el.className = 'check-clock late'
    }
  }

  function startCheckClock() {
    if (!checkItemStart) checkItemStart = Date.now()
    stopCheckClock()
    tickCheckClock()
    checkTimer = setInterval(tickCheckClock, 100)
  }

  function startCheck() {
    checkRun = {
      items: shuffle(CHECK_WORDS).slice(0, 20),
      idx: 0,
      marks: [],
      done: false,
      result: null
    }
    checkAsr = null
    if (checkAsrTimer) { clearTimeout(checkAsrTimer); checkAsrTimer = null }
    checkItemStart = 0
    render()
  }

  function normKo(s) {
    return String(s || '').replace(/[^가-힣]/g, '')
  }

  var desktopRec = null

  function speechSupported() {
    return !!(window.H30Speech || window.SpeechRecognition || window.webkitSpeechRecognition)
  }

  function speechEngine() {
    try {
      if (window.H30Speech && typeof H30Speech.engine === 'function') return String(H30Speech.engine() || '')
    } catch (e) {}
    return speechSupported() ? 'browser' : 'none'
  }

  function speechReady() {
    if (window.H30Speech && typeof H30Speech.available === 'function') {
      try { return H30Speech.available() === 'yes' } catch (e) {}
    }
    return speechSupported()
  }

  function speechStart(lang) {
    if (window.H30Speech && typeof H30Speech.start === 'function') return H30Speech.start(lang || 'ko-KR')
    var Ctor = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Ctor) return 'unavailable'
    if (desktopRec) {
      try { desktopRec.abort() } catch (e) {}
      desktopRec = null
    }
    try {
      var rec = new Ctor()
      desktopRec = rec
      rec.lang = lang || 'ko-KR'
      rec.continuous = false
      rec.interimResults = false
      rec.maxAlternatives = 3
      rec.onresult = function (ev) {
        var alts = []
        var text = ''
        try {
          var res = ev.results[0]
          if (res && res[0]) text = String(res[0].transcript || '').trim()
          for (var i = 0; i < (res ? res.length : 0) && i < 3; i++) {
            var a = String(res[i].transcript || '').trim()
            if (a && alts.indexOf(a) < 0) alts.push(a)
          }
        } catch (e) {}
        desktopRec = null
        try { window.H30SpeechResult({ ok: !!text, text: text, alternatives: alts }) } catch (e2) {}
      }
      rec.onerror = function (ev) {
        var code = String((ev && ev.error) || 'error')
        desktopRec = null
        try {
          window.H30SpeechResult({
            ok: false,
            error: code === 'not-allowed' || code === 'service-not-allowed' ? '麦克风权限未开启' :
              code === 'no-speech' ? '没有听到声音' : '识别失败：' + code
          })
        } catch (e) {}
      }
      rec.onend = function () { if (desktopRec === rec) desktopRec = null }
      rec.start()
      return 'started'
    } catch (e) {
      desktopRec = null
      return 'unavailable'
    }
  }

  function testAsr() {
    if (!speechReady()) { toast(window.H30Speech ? '这个安装包没有可用的语音识别服务' : '这台设备没有系统语音识别'); return }
    asrProbe = { text: '', error: '', listening: true, note: '正在启动识别…', at: new Date().toISOString() }
    render()
    var status = speechStart('ko-KR')
    if (status === 'permission') {
      asrProbe.note = '等待麦克风授权…请在系统弹窗中选「允许」'
      toast('请在系统弹窗中允许麦克风，授权后会自动开始')
      render()
      return
    }
    if (status === 'unavailable') { asrProbe = null; toast('系统没有韩语识别服务'); render(); return }
    if (status === 'busy') { asrProbe = null; toast('还在识别上一句'); render(); return }
    if (status === 'started' && window.H30SpeechStatus) window.H30SpeechStatus('system')
    toast('请说一句韩语，例如 안녕하세요')
  }

  function clearCheckAsrWait() {
    if (checkAsrTimer) { clearTimeout(checkAsrTimer); checkAsrTimer = null }
  }

  function armCheckAsrTimeout(ms) {
    clearCheckAsrWait()
    checkAsrTimer = setTimeout(function () {
      checkAsrTimer = null
      if (!checkRun || checkRun.done || !checkAsr || !checkAsr.pending) return
      checkAsr = { text: '', error: '识别超时，可点上面的「读对了 / 读错了」继续' }
      render()
    }, ms)
  }

  function startCheckAsr() {
    if (!checkRun || checkRun.done) return
    if (!speechReady()) {
      toast(window.H30Speech ? '这个安装包没有可用的语音识别，继续用自判' : '这台设备没有系统语音识别，继续用自判')
      return
    }
    clearCheckAsrWait()
    var item = checkRun.items[checkRun.idx]
    if (!item) return
    checkAsr = { pending: true, text: '', error: '' }
    render()
    var status = speechStart('ko-KR')
    if (status === 'permission') {
      checkAsr = { pending: true, text: '', error: '', note: '等待麦克风授权…请在系统弹窗中选「允许」' }
      armCheckAsrTimeout(30000)
      toast('请在系统弹窗中允许麦克风，授权后会自动开始')
      render()
      return
    }
    if (status === 'unavailable') {
      checkAsr = null
      toast('系统没有韩语识别服务，继续自判')
      render()
      return
    }
    if (status === 'busy') {
      checkAsr = null
      toast('还在识别上一句')
      render()
      return
    }
    armCheckAsrTimeout(18000)
    toast('请读：' + item.kr)
  }

  window.H30SpeechStatus = function (phase) {
    if (checkAsr && checkAsr.pending) {
      if (phase === 'loading') {
        checkAsr.note = '正在加载内置韩语模型，首次约需 30–60 秒，请不要退出…'
        armCheckAsrTimeout(90000)
        render()
      } else if (phase === 'listening' || phase === 'system') {
        checkAsr.note = ''
        armCheckAsrTimeout(18000)
        render()
      } else if (phase === 'done') {
        clearCheckAsrWait()
      }
    }
    if (!asrProbe) return
    var note = phase === 'loading' ? '正在加载内置韩语模型，首次约需 30–60 秒，请不要退出…'
      : phase === 'listening' ? '正在听…请说一句韩语，例如 안녕하세요'
      : phase === 'system' ? '正在使用系统语音识别…'
      : '正在识别…'
    asrProbe.listening = phase !== 'done'
    asrProbe.note = note
    var el = document.getElementById('asrNote')
    if (el) el.textContent = note
    var btn = document.querySelector('[data-action="asr-test"]')
    if (btn) { btn.disabled = asrProbe.listening; btn.textContent = asrProbe.listening ? '识别中…' : '测试' }
  }

  window.H30SpeechResult = function (r) {
    if (asrProbe) {
      asrProbe = {
        text: r && r.text ? String(r.text) : '',
        error: r && r.error ? String(r.error) : (r && r.text ? '' : '没有听清'),
        at: new Date().toISOString()
      }
      render()
      return
    }
    if (!checkRun || checkRun.done || !r) return
    var item = checkRun.items[checkRun.idx]
    if (!item) return
    var heard = String(r.text || '').trim()
    clearCheckAsrWait()
    if (r.ok && heard) {
      var a = normKo(heard), b = normKo(item.kr)
      if (a === b || (b && a.indexOf(b) >= 0)) {
        checkAsr = null
        toast('识别为「' + heard + '」，判读对')
        markCheck(true)
        return
      }
      checkAsr = { text: heard, alternatives: r.alternatives || [] }
    } else {
      checkAsr = { text: '', error: r.error || '没有听清' }
    }
    render()
  }

  function markCheck(correct) {
    if (!checkRun || checkRun.done || checkRun.idx >= checkRun.items.length) return
    var item = checkRun.items[checkRun.idx]
    var ms = checkItemStart ? Date.now() - checkItemStart : 3000
    checkRun.marks.push({ kr: item.kr, correct: !!correct, slow: ms > 3000, ms: ms })
    checkRun.idx++
    checkItemStart = 0
    checkAsr = null
    clearCheckAsrWait()
    if (checkRun.idx >= checkRun.items.length) finishCheck()
    render()
  }

  function finishCheck() {
    stopCheckClock()
    var result = summarizeCheck(checkRun)
    checkRun.result = result
    checkRun.done = true
    state.check.runs = (state.check.runs || []).concat([result]).slice(-12)
    state.check.last = result
    save()
    if (CP_DAYS.indexOf(result.day) >= 0) {
      saveCheckpoint(result.day, result)
      toast('已记录 D' + result.day + ' 检查点')
    }
  }

  /* ---------- 顶栏 / 底栏 ---------- */
  // 顶栏是否需要返回键：标签页以外的页面，以及带参的详情页
  function topbarHTML() {
    return '<header class="topbar"><div class="topbar-inner">' +
      '<button type="button" class="top-back" data-action="app-back" aria-label="返回" hidden><span aria-hidden="true">←</span></button>' +
      '<div class="brand"><span class="mark"><span class="word">한글</span><b class="stamp">30</b><i class="brand-stroke" aria-hidden="true"></i></span><span class="sub">FULL COURSE · 全阶段</span></div>' +
      '<div class="top-progress" role="progressbar" aria-label="学习进度" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0" aria-valuetext="0 / 0 张"><div class="bar"><i></i></div><span></span></div>' +
      '</div></header>'
  }

  // 顶栏只更新数值与返回键可见性，不整体重建：
  // 进度条才能“长过去”，品牌字和计数器也不会每次渲染闪一下。
  function syncTopbar(r) {
    var sub = isSubPage(r)
    var h = chrome.header
    h.classList.toggle('has-back', sub)
    chrome.back.hidden = !sub
    if (!sub) chrome.back.classList.remove('is-hidden')
    var learned = learnCount()
    var total = totalCards()
    // 用未取整的比例给进度条：1/387 取整后是 0%，但红笔起点仍应可见
    chrome.fill.style.width = fillWidth(learned / total * 100)
    chrome.progress.setAttribute('aria-valuemax', total)
    chrome.progress.setAttribute('aria-valuenow', learned)
    chrome.progress.setAttribute('aria-valuetext', learned + ' / ' + total + ' 张')
    chrome.count.textContent = learned + '/' + total
  }

  function updateTopBack() {
    var btn = document.querySelector('.top-back')
    if (!btn || btn.hidden) return
    var link = document.querySelector('.back-link')
    if (!link) { btn.classList.remove('is-hidden'); return }
    btn.classList.toggle('is-hidden', link.getBoundingClientRect().bottom > 72)
  }

  function tabbarHTML() {
    return '<nav class="tabbar" aria-label="主导航"><div class="tabbar-inner">' +
      NAV.map(function (n) {
        return '<button type="button" class="tab" data-nav="' + n[0] + '">' +
          '<span class="g">' + icon(n[2]) + '</span><span>' + n[1] + '</span></button>'
      }).join('') +
      '</div></nav>'
  }

  // 外壳（跳到主内容 / 顶栏 / main / 底栏 / 播放条）只建一次，之后只换 main 里的内容。
  // 底栏和顶栏不重建，切换标签时高亮是过渡过去的，不是整块闪一下。
  var chrome = null
  function ensureChrome() {
    if (chrome && chrome.main.isConnected) return chrome
    app.innerHTML =
      '<a class="skip-link" href="#main">跳到主要内容</a>' +
      topbarHTML() +
      '<main id="main" class="shell" tabindex="-1"></main>' +
      tabbarHTML() + playerBarHTML() +
      '<div id="routeLive" class="sr-only" role="status" aria-live="polite"></div>'
    chrome = {
      header: app.querySelector('.topbar'),
      back: app.querySelector('.top-back'),
      progress: app.querySelector('.top-progress'),
      fill: app.querySelector('.top-progress .bar i'),
      count: app.querySelector('.top-progress span'),
      main: app.querySelector('main'),
      tabbar: app.querySelector('.tabbar'),
      live: app.querySelector('#routeLive')
    }
    initTypographyObserver()
    var boot = document.getElementById('bootShell')
    if (boot) { boot.classList.add('boot-out'); setTimeout(function () { if (boot.parentNode) boot.parentNode.removeChild(boot) }, 260) }
    return chrome
  }

  function syncTabbar(active) {
    var on = active && NAV.some(function (n) { return n[0] === active }) ? active : null
    var tabs = chrome.tabbar.querySelectorAll('.tab')
    for (var i = 0; i < tabs.length; i++) {
      var is = on !== null && tabs[i].getAttribute('data-nav') === on
      tabs[i].classList.toggle('on', is)
      if (is) tabs[i].setAttribute('aria-current', 'page')
      else tabs[i].removeAttribute('aria-current')
    }
  }

  /* 点右侧场景后，激活 chip 要跟着出现在可视区，而不是横条回到最左。
     和页面动效同一节奏：滑动用 --dur-3 的时长感，减弱动效时直接定位。 */
  function revealActiveSceneChip() {
    var boxes = document.querySelectorAll('.scenechips, .letterstrip')
    for (var i = 0; i < boxes.length; i++) revealChipIn(boxes[i])
  }
  function revealChipIn(box) {
    if (!box) return
    var chip = box.querySelector('.chip.on')
    if (!chip) return
    var br = box.getBoundingClientRect()
    var cr = chip.getBoundingClientRect()
    if (cr.left >= br.left + 6 && cr.right <= br.right - 6) { syncStripFade(box); return }
    var target = Math.max(0, box.scrollLeft + (cr.left - br.left) - (br.width - cr.width) / 2)
    var calm = false
    // 字母条每换一次字母都会重建，跟着做平滑滚动反而像在被推着走；直接定位。
    if (box.classList && box.classList.contains('letterstrip')) calm = true
    else try { calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch (e) {}
    try { box.scrollTo({ left: target, behavior: calm ? 'auto' : 'smooth' }) } catch (e) { box.scrollLeft = target }
    syncStripFade(box)
  }

  // 横条滚进去之后才加左淡出；回到最左就去掉
  function syncStripFade(el) {
    if (!el) return
    if (el.scrollLeft > 4) el.setAttribute('data-fade-left', '')
    else el.removeAttribute('data-fade-left')
  }

  // 从详情回到字母表：把刚才看的那一格带回视野并轻轻闪一下，
  // 免得连着翻了十几个字母、回来还对着一屏不认识的格子找自己刚才在哪。
  function revealLetterCell() {
    var cell = document.querySelector('.letter-grid .letter-cell.on, .letter-grid .letter-cell.last')
    if (!cell) return
    var r = cell.getBoundingClientRect()
    if (r.top < 8 || r.bottom > window.innerHeight - 8) {
      try { cell.scrollIntoView({ block: 'center', behavior: 'auto' }) } catch (e) { try { cell.scrollIntoView() } catch (e2) {} }
    }
    cell.classList.add('is-flash')
    setTimeout(function () { if (cell.classList) cell.classList.remove('is-flash') }, 900)
  }

  // 页头返回文案与目标保持一致：写的是哪一页，就回到哪一页；上下文返回（搜索结果/上手）统一改写两处。
  var BACK_LABEL_TARGET = {
    '今日': 'today', '今日手账': 'journal', '今日卡片': 'cards', '规则页': 'phonology', '学习素材': 'library',
    '练习中心': 'practice', '生词本': 'wordbook', '微阅读': 'reading', '精听电台': 'radio',
    '分支对话': 'dialogue', '结营测试': 'final', '字母表': 'letters', '打字': 'typing', '打字练习': 'typing',
    '音变规则': 'phonology', '场景句': 'phrases', '搜索结果': 'search', '3 分钟上手': 'start',
    '48 句型': 'grammar', '词包': 'wordpacks', '短剧台词': 'skits', '语法练习室': 'grammarlab',
    '全阶段课程': 'course', 'TOPIK 模拟考': 'exam', '分级测试': 'placement', '语法库': 'grammarcat',
    '分级词库': 'vocabcat', '写作实验室': 'writinglab', '文化与汉字词': 'culture', '教材对标': 'textbooks'
  }
  function pageHead(o) {
    o = o || {}
    var label = o.back || ''
    var backTarget = o.backTarget || BACK_LABEL_TARGET[label] || (label === PATTERN_COUNT + ' 句型' ? 'grammar' : '')
    var backHistory = !!o.backHistory
    var cb = o.ignoreContext ? null : contextBackSpec(route())
    if (cb) {
      label = cb.label
      backTarget = cb.target
      backHistory = false
    }
    return '<header class="page-head">' +
      (label ? '<button type="button" class="back-link" data-action="app-back"' +
        (backTarget ? ' data-back-target="' + esc(backTarget) + '"' : '') +
        (backHistory ? ' data-back-history="1"' : '') + '>' +
        '<span aria-hidden="true">←</span>' + esc(label) + '</button>' : '') +
      '<div class="page-head-copy">' +
        '<div class="eyebrow">' + esc(o.eyebrow) + '</div>' +
        '<div class="page-head-title"><h1>' + esc(o.title) + '</h1>' +
          (o.right ? '<div class="page-head-side">' + o.right + '</div>' : '') +
        '</div>' +
        (o.desc ? '<p class="lede">' + esc(o.desc) + '</p>' : '') +
      '</div></header>'
  }

  /* 0.41.0 全站统一分区标题：编号 + 标题 + 右侧说明，与进度页/数字页同一结构 */
  function zoneHead(no, title, sub) {
    return '<div class="zone-head">' +
      (no ? '<span class="zone-no">' + esc(no) + '</span>' : '') +
      '<h2>' + esc(title) + '</h2>' +
      (sub ? '<span class="zone-sub">' + esc(sub) + '</span>' : '') +
    '</div>'
  }

  /* 0.23.7 自绘下拉：触发器 + 纸色面板，替代系统 select 弹窗 */
  function picker(id, aria, items, value) {
    var current = items.filter(function (x) { return String(x.value) === String(value) })[0] || items[0]
    return '<div class="picker" data-picker>' +
      '<button type="button" class="picker-btn" data-action="picker-toggle" aria-haspopup="listbox" aria-expanded="false" aria-label="' + esc(aria) + '">' +
        '<span class="picker-value">' + esc(current.label) + '</span><span class="picker-caret" aria-hidden="true">⌄</span>' +
      '</button>' +
      '<input type="hidden" id="' + esc(id) + '" value="' + esc(current.value) + '">' +
      '<div class="picker-panel" role="listbox" aria-label="' + esc(aria) + '" hidden>' +
        items.map(function (x) {
          var on = String(x.value) === String(current.value)
          return '<button type="button" class="picker-option' + (on ? ' on' : '') + '" role="option" data-action="picker-choose" data-picker-value="' + esc(x.value) + '" aria-selected="' + (on ? 'true' : 'false') + '">' + esc(x.label) + '</button>'
        }).join('') +
      '</div></div>'
  }

  function closePickers(except) {
    var list = document.querySelectorAll('.picker.open')
    for (var i = 0; i < list.length; i++) {
      var p = list[i]
      if (p === except) continue
      p.classList.remove('open', 'up')
      var btn = p.querySelector('.picker-btn')
      var panel = p.querySelector('.picker-panel')
      if (btn) btn.setAttribute('aria-expanded', 'false')
      if (panel) { panel.hidden = true; panel.style.maxHeight = '' }
    }
  }

  function placePicker(p) {
    var btn = p.querySelector('.picker-btn')
    var panel = p.querySelector('.picker-panel')
    if (!btn || !panel) return
    p.classList.remove('up')
    panel.style.maxHeight = 'none'
    var natural = panel.scrollHeight
    var br = btn.getBoundingClientRect()
    var topbar = document.querySelector('.topbar')
    var topLimit = (topbar ? topbar.getBoundingClientRect().bottom : 0) + 6
    var dock = document.querySelector('.tabbar')
    var vh = (window.visualViewport && visualViewport.height) || innerHeight
    var bottomLimit = vh - 6
    if (dock && getComputedStyle(dock).visibility !== 'hidden') bottomLimit = dock.getBoundingClientRect().top - 6
    var roomDown = Math.max(0, bottomLimit - br.bottom - 6)
    var roomUp = Math.max(0, br.top - topLimit - 6)
    var up = roomDown < natural && roomUp > roomDown
    var room = up ? roomUp : roomDown
    panel.style.maxHeight = Math.max(120, Math.min(natural, room)) + 'px'
    if (up) p.classList.add('up')
    var on = panel.querySelector('.picker-option.on')
    if (on) panel.scrollTop = Math.max(0, on.offsetTop - (panel.clientHeight - on.offsetHeight) / 2)
  }

  function setPickerValue(id, value) {
    var input = document.getElementById(id)
    if (!input) return false
    var p = input.closest('.picker')
    if (!p) return false
    var matched = null
    var options = p.querySelectorAll('.picker-option')
    for (var i = 0; i < options.length; i++) {
      var on = options[i].dataset.pickerValue === String(value)
      options[i].classList.toggle('on', on)
      options[i].setAttribute('aria-selected', on ? 'true' : 'false')
      if (on) matched = options[i]
    }
    if (!matched) return false
    input.value = String(value)
    var label = p.querySelector('.picker-value')
    if (label) label.textContent = matched.textContent
    return true
  }

  function planDoneFor(key) {
    var arr = state.planDone[key]
    return arr && arr.length ? [!!arr[0], !!arr[1], !!arr[2]] : [false, false, false]
  }

  function togglePlanDone(i) {
    var key = dateKey()
    var arr = planDoneFor(key).slice()
    arr[i] = !arr[i]
    state.planDone[key] = arr
    if (!state.journal.taken) state.journal.taken = {}
    var todayN = dayIndex()
    if (arr.filter(Boolean).length >= 3) state.journal.taken[todayN] = 1
    else delete state.journal.taken[todayN]
    save()
    render()
  }

  /* ---------- 今日 ---------- */
  function todayView() {
    var day = dayIndex()
    var rawDay = rawStudyDay()
    var study = studyDay()
    var aheadOn = study !== day
    var p = PLAN[Math.min(day, 30) - 1]
    var planLinks = PLAN_LINKS[p.day] || ['cards', 'speak', 'review']
    var planDone = planDoneFor(dateKey())
    var planCount = planDone.filter(Boolean).length
    var learned = learnCount()
    var dueTotal = dueUnservedTotal()
    var due = dueForSession().length
    var courseFresh = courseNewList(study)
    var customFresh = customNewList(study)
    var fresh = courseFresh.length + customFresh.length
    var limit = allowedNew(study)
    var week = weekOfDay(day)
    var weekUsed = weekNewCount(week)
    var streak = calcStreak()
    var todayLog = state.log[dateKey()] || {}
    var todayDone = Number(todayLog.n) || 0
    var todayNew = Number(todayLog.new) || 0
    var cappedFresh = Math.min(courseFresh.length, limit) + customFresh.length
    var todo = due + cappedFresh
    var activeSession = !!(session && session.queue && session.idx < session.queue.length)
    var activeLeft = activeSession ? Math.max(0, session.queue.length - session.idx) : 0
    var goal = state.settings.dailyGoal
    var doneLabel = dueTotal ? '今日复习上限已到 · 剩余 ' + dueTotal + ' 张顺延明天'
      : todayDone >= goal ? '今日评分目标已达成'
      : '今日新卡与到期已清 · 评分目标 ' + todayDone + '/' + goal
    var startLabel = activeSession ? '继续学习 · ' + activeLeft + ' 项'
      : todo ? (todayDone ? '继续学习 · ' + todo + ' 项' : '开始今日学习') : doneLabel
    var goalPct = goal ? Math.min(100, todayDone / goal * 100) : 0
    var reminderOn = state.settings.reminderOn && todayDone < goal && new Date().getHours() >= 18
    var dayCourse = courseNewList(day)
    var dayLeft = Math.min(dayCourse.length, allowedNew(day)) + customNewList(day).length
    var nextCards = nextDayCards()
    var aheadReady = !aheadOn && day < 30 && nextCards.length && dayLeft === 0 && allowedNew(day + 1) > 0
    var todayPattern = (((C.grammar && C.grammar.patterns) || []).filter(function (x) { return x.id === writingDefaultPatternId() })[0]) || (((C.grammar && C.grammar.patterns) || [])[0]) || null
    var todayStories = (C.reading && C.reading.stories) || []
    var todayStory = todayStories.length ? todayStories[(day - 1) % todayStories.length] : null
    var moreGroups = [
      {
        title: '全阶段课程', items: [
          { nav: 'course', ic: 'library', t: '分级课程', d: COURSE_LEVELS.length + ' 级 · ' + COURSE_UNITS.length + ' 单元 · 教材主线' },
          { nav: 'placement', ic: 'check', t: '分级测试', d: '12 题定位起点 · 预测等级' },
          { nav: 'grammarcat', ic: 'grammar', t: '语法库', d: GRAMMAR_ALL.length + ' 个语法点 · 句型 + 课程语法 · 分类速查' },
          { nav: 'vocabcat', ic: 'vocab', t: '分级词库', d: VOCAB_LEVEL_ALL.length + ' 词 · 等级筛选 · 一键生词本' },
          { nav: 'writinglab', ic: 'spell', t: '写作实验室', d: WRITING_TASKS.length + ' 任务 · 字数统计 · TOPIK 51–54' },
          { nav: 'exam', ic: 'final', t: 'TOPIK 模拟考', d: EXAM_SETS.length + ' 套原创卷 · 计时 · 等级预测' },
          { nav: 'culture', ic: 'intro', t: '文化与汉字词', d: (EXTRAS.culture || []).length + ' 文化 + ' + (EXTRAS.hanja || []).length + ' 汉字词' },
          { nav: 'textbooks', ic: 'library', t: '教材对标', d: '延世/首尔大/西江/标准/世宗' }
        ]
      },
      {
        title: '发音与输入', items: [
          { nav: 'letters', ic: 'letters', t: '字母表', d: '40 音 + 口型 + 例词' },
          { nav: 'village', ic: 'letters', t: '40 音新手村', d: '12 课主线 · 6 类听辨 · 4 组易混' },
          { nav: 'spell', ic: 'spell', t: '拼块与盲拼', d: '三选择拼块 · 软键盘 · 盲拼' },
          { nav: 'phonology', ic: 'phonology', t: '音变规则', d: '7 规则 · 32 例 · 15 组对立' },
          { nav: 'numbers', ic: 'numbers', t: '数字 / 时间', d: '两套数词 · 量词 · 报时间价格' },
          { nav: 'typing', ic: 'spell', t: '韩语打字', d: '2-set 键盘 · 拼出单词 · 看正确率' },
          { nav: 'typeclub', ic: 'spell', t: '打字闯关', d: '5 关 + 60 秒街机' }
        ]
      },
      {
        title: '语法与写作', items: [
          { nav: 'grammar', ic: 'grammar', t: PATTERN_COUNT + ' 句型', d: '5 例句 + ' + (PATTERN_COUNT * 3) + ' 槽 · 全量配对' },
          { nav: 'grammarlab', ic: 'grammar', t: '语法练习室', d: '6 章 · 易错点 · 错题/收藏' },
          { nav: 'writing', ic: 'grammar', t: '写作练习', d: '48 句型 · 选词写句 · 草稿自动保存' },
          { nav: 'studio', ic: 'speak', t: '输出练习室', d: '7 类输出 · 本地校验与自评' },
          { nav: 'decode', ic: 'phrases', t: '逐层拆读', d: '整句 → 词 → 音节 → 字母 · 点词查义' }
        ]
      },
      {
        title: '词汇与阅读', items: [
          { nav: 'wordpacks', ic: 'vocab', t: '主题词包', d: '12 词包 · 36 活用表达 · 生词本拼写' },
          { nav: 'dictionary', ic: 'review', t: '韩语词典', d: '本机词条 · 首字母 · 拆读收藏' },
          { nav: 'reading', ic: 'library', t: '分级阅读', d: '基础 8 + 分级 12 + 我的文章' },
          { nav: 'wordbook', ic: 'vocab', t: '生词本', d: (state.wordbook || []).length + ' 词 · 乱序闪卡 / 一键转卡' }
        ]
      },
      {
        title: '听说与情景', items: [
          { nav: 'speak', ic: 'speak', t: '跟读录音', d: '原声 / 我的，AB 对比' },
          { nav: 'dialogue', ic: 'dialogue', t: '分支对话', d: Object.keys(DIALOGUES).length + ' 场景 · 回应录音自评' },
          { nav: 'radio', ic: 'listen', t: '精听电台', d: Object.keys(DIALOGUES).length + ' 场景 · 盲听 / 逐句 / 连听' },
          { nav: 'radio/daily', ic: 'listen', t: '每日电台', d: '1–3 分钟三档 · 往期 7 天' },
          { nav: 'skits', ic: 'dialogue', t: '短剧台词卡', d: '4 段 90 秒 · 跟读录音' },
          { nav: 'intro', ic: 'intro', t: '1 分钟自介', d: '60 秒 · 录音 · 自评' }
        ]
      },
      {
        title: '计划与挑战', items: [
          { nav: 'post30', ic: 'final', t: '30 天后延展', d: '31–90 天 · 12 周路线' },
          { nav: 'challenge', ic: 'final', t: '二周目挑战', d: '贴纸墙 · 毕业卡 · 三种严模式' },
          { nav: 'map', ic: 'intro', t: '学习地图', d: '全部入口 · 进度总览 · 下一步' }
        ]
      },
      {
        title: '测验与工具', items: [
          { nav: 'check', ic: 'check', t: '拼读自测', d: '20 词 · 3 秒 · 最弱 5 音' },
          { nav: 'review', ic: 'review', t: '学习回顾', d: '逐卡答案 · 最近 30 天 · 错题筛选' },
          { nav: 'quiz/sound', ic: 'sound', t: '40 音抽样', d: '从 40 音里抽 20 题' },
          { nav: 'quiz/vocab', ic: 'vocab', t: '词汇抽测', d: C.stats.words + ' 词 · 韩→中 20 题' },
          { nav: 'quiz/passive', ic: 'passive', t: '只读词认义', d: C.stats.passive + ' 个只读词 · 不计入复习进度' },
          { nav: 'quiz/listen', ic: 'listen', t: '场景听力', d: C.stats.phrases + ' 句 · 听音选义 20 题' },
          { nav: 'quiz/pairs', ic: 'pairs', t: '最小对立', d: '15 组 · 听音选词' },
          { nav: 'final', ic: 'final', t: day >= 28 ? 'D30 结营' : '结营综合测试', d: '六项综合 + 100 词口述' },
          { nav: 'search', ic: 'review', t: '搜索本机', d: '课程 · 语法 · 写作 · 模考 · 词汇' },
          { nav: 'library', ic: 'library', t: '学习素材', d: '来源链接 · 卡片草稿' },
          { nav: 'start', ic: 'intro', t: '3 分钟上手', d: '目标 · 三件事 · 开始' }
        ]
      }
    ]
    var moreCount = moreGroups.reduce(function (n, g) { return n + g.items.length }, 0)
    var planRows = [
      { k: '新内容 · 20 分钟', v: p.input, go: '去学', link: planLinks[0] },
      { k: '开口产出 · 12 分钟', v: p.output, go: '去练', link: planLinks[1] },
      { k: '复习重点 · 10 分钟', v: p.review, go: '去复习', link: planLinks[2] }
    ]

    var dots = ''
    for (var d = 1; d <= 30; d++) {
      var ds = CARDS.filter(function (c) { return c.day === d })
      var done = ds.length > 0 && ds.every(function (c) { return state.seen[c.id] })
      var cls = 'dot' + (done ? ' done' : '') + (d === day ? ' now' : '')
      dots += '<span class="' + cls + '" title="D' + d + '"></span>'
    }

    return '<div class="page today-page">' +
      '<div class="today-top">' +
      '<header class="page-head today-head">' +
        '<div class="between"><span class="eyebrow">' + (rawDay > 30 ? '持续学习 · 第 ' + rawDay + ' 天' : '第 ' + rawDay + ' 天 · 今日计划') + (aheadOn ? ' · 已提前 D' + study : '') + '</span>' +
          '<span class="chip">已勾 ' + planCount + '/3</span></div>' +
        '<div class="page-head-title"><div class="page-head-copy">' +
          (rawDay > 30
            ? '<div class="dayline"><span class="num">' + rawDay + '</span><span class="of">全阶段</span><span class="weektag">长期学习 · 按 6 级课程进阶</span></div>'
            : '<div class="dayline"><span class="num">' + rawDay + '</span><span class="of">/ 30</span>' +
              '<span class="weektag">W' + p.week + ' · ' + esc(C.plan.weeks[p.week - 1].zh) + '</span></div>') +
          '<h1>' + (rawDay > 30 ? '全阶段课程 · 继续进阶' : esc(p.title)) + '</h1>' +
        '</div></div>' +
        '<p class="lede">' + (rawDay > 30 ? '30 天入门主线已完成，接下来按分级课程继续学习，不再受天数上限限制。' : esc(C.plan.weeks[p.week - 1].goal)) + '</p>' +
        '<div class="example-chips" style="margin-top:var(--sp-3)">' + (rawDay > 30 ? '<span class="chip">已学卡 ' + learned + ' 张</span>' : '<span class="chip">本周课程新卡 ' + weekUsed + ' / ' + WEEK_BUDGET[week - 1] + '</span>') +
          (aheadOn ? '<span class="chip">已提前解锁 D' + study + '</span>' : '') + '</div>' +
      '</header>' +
      '<section class="hero">' +
        '<div class="statgrid">' +
          '<div class="stat"><div class="n">' + cappedFresh + '</div><div class="k">待学新卡' + (courseFresh.length > limit ? ' · 共 ' + fresh : '') + '</div></div>' +
          '<div class="stat"><div class="n">' + due + '</div><div class="k">到期复习' + (dueTotal > due ? ' · 共 ' + dueTotal : '') + '</div></div>' +
          '<div class="stat"><div class="n">' + streak + '</div><div class="k">连续天数</div></div>' +
        '</div>' +
        '<div class="goalline"><span>今日已评</span><div class="bar"><i style="transform:scaleX(' + Math.max(0, Math.min(1, goalPct / 100)) + ')"></i></div><span class="goalnum">' + todayDone + '/' + goal + ' 次</span></div>' +
        '<div class="actions">' +
          (activeSession ? '<button class="btn primary" data-nav="cards">' + startLabel + '</button>'
            : todo ? '<button class="btn primary" data-action="start">' + startLabel + '</button>'
            : '<div class="done-note">' + doneLabel + '</div>') +
          '<button class="btn ghost" data-action="go-phrases">练场景句</button>' +
          (aheadReady ? '<button class="btn ghost" data-action="ahead-start">提前学 D' + (day + 1) + ' · ' + nextCards.length + ' 张</button>' : '') +
          (aheadOn ? '<button class="btn ghost" data-action="ahead-reset">回到第 ' + day + ' 天</button>' : '') +
        '</div>' +
        '<div class="today-meta"><span>新学 <b>' + todayNew + '</b> 张</span><span>补签昨天 <b>' + (state.freezeDays[dateKey(yesterdayDate())] ? '已补签' : '可用') + '</b></span></div>' +
        (reminderOn ? '<button type="button" class="reminder-note" data-nav="practice"><span><b>今天还差 ' + Math.max(0, goal - todayDone) + ' 次评分</b><small>做 5 分钟就够，练习中心已备好短组。</small></span><span aria-hidden="true">→</span></button>' : '') +
        (backupDue() ? '<button type="button" class="backup-note" data-action="export-bundle"><span><b>' + backupText() + '</b><small>换机或重装前，导出 .h30 把进度和录音一起带走。</small></span><span aria-hidden="true">导出 →</span></button>' : '') +
        (todayDone ? '<button type="button" class="review-cta" data-nav="review"><span>今天学了什么？</span><b>看今日回顾 →</b></button>' : '') +
      '</section>' +
      '</div>' +
      courseTodayCard() +
      '<div class="between plan-head zone-head"><h2>' + (rawDay > 30 ? '30 天入门计划（已解锁，可回看）' : '今日三段计划') + '</h2><span class="small muted">' + planCount + '/3 已勾</span></div>' +
      '<div class="blocks" data-return="today">' +
        planRows.map(function (row, i) {
          return '<div class="block plan-row' + (planDone[i] ? ' is-done' : '') + '">' +
            '<button type="button" class="plan-nav" data-nav="' + row.link + '">' +
              '<span class="plan-copy"><span class="k">' + esc(row.k) + '</span><span class="v">' + esc(row.v) + '</span></span>' +
              '<span class="plan-go">' + esc(row.go) + '<span aria-hidden="true">→</span></span>' +
            '</button>' +
            '<button type="button" class="plan-check" data-action="plan-toggle" data-plan="' + i + '" aria-pressed="' + (planDone[i] ? 'true' : 'false') + '" aria-label="标记第 ' + (i + 1) + ' 段计划为已勾">' + (planDone[i] ? '✓' : '') + '</button>' +
          '</div>'
        }).join('') +
      '</div>' +
      (function () {
        var td = dateKey()
        var days = state.planSteps.days || (state.planSteps.days = {})
        var ps = days[td] && typeof days[td] === 'object' ? days[td] : {}
        var defs = [
          { k: 'story', t: '剧情一句话', d: '用今天学的词写一句韩语小剧情' },
          { k: 'words', t: '3 个新词', d: '间隔复习卡里学 3 个新词', nav: 'cards' },
          { k: 'dialogue', t: '1 段对话', d: '分支对话练 1 个场景', nav: 'dialogue' },
          { k: 'grammar', t: '1 个语法', d: '语法练习室做 1 组', nav: 'grammarlab' },
          { k: 'expr', t: '1 条表达', d: '词包/表达里看 1 条活用', nav: 'wordpacks' },
          { k: 'review', t: '回顾 1 句', d: '回看今日一句或错题本', nav: 'review' }
        ]
        var doneN = defs.filter(function (x) { return x.k === 'story' ? !!(ps.story && ps.story.trim()) : !!ps[x.k] }).length
        return '<details class="soft tor-today6"><summary class="tor-today6-sum"><span><b>今日 6 步微计划</b> <span class="small muted">· ' + doneN + ' / 6 已完成</span></span><span class="small muted">' + (ps.radio ? '每日电台已加入' : '展开挑选') + '</span></summary>' +
          '<div class="tor-stepgrid">' + defs.map(function (st) {
            var done = st.k === 'story' ? !!(ps.story && ps.story.trim()) : !!ps[st.k]
            if (st.k === 'story') {
              return '<div class="tor-step tor-step-story' + (done ? ' ok' : '') + '"><div class="tor-step-h"><b>' + st.t + '</b><span class="small muted">' + st.d + '</span></div>' +
                '<input id="torTodayStory" class="drill-input tor-input small" type="text" value="' + torEsc(ps.story || '') + '" placeholder="例：오늘은 친구와 커피를 마셨어요.">' +
                '<button type="button" class="btn ghost small" data-action="tor-today-story-save">' + (done ? '已保存 ✓' : '保存这句') + '</button></div>'
            }
            return '<div class="tor-step' + (done ? ' ok' : '') + '"><div class="tor-step-h"><b>' + st.t + '</b><span class="small muted">' + st.d + '</span></div>' +
              '<div class="row wrap" style="margin-top:6px"><button type="button" class="btn ghost small" data-nav="' + st.nav + '">去完成 →</button>' +
              '<button type="button" class="chip' + (done ? ' on' : '') + '" data-action="tor-today-tick" data-step="' + st.k + '" aria-pressed="' + (done ? 'true' : 'false') + '">' + (done ? '✓ 完成' : '标记完成') + '</button></div></div>'
          }).join('') + '</div>' +
          '<div class="row wrap" style="margin-top:var(--sp-2)"><button class="btn ghost small" data-nav="radio/daily">去听每日电台</button></div>' +
          '<p class="small muted" style="margin-top:var(--sp-2)">没有硬性顺序：选一个最容易启动的步骤先做，6 步都完成即为今日打勾。</p></details>'
      })() +
      (function () {
        var tk = p && p.takeaway
        if (!tk) return ''
        var taken = planCount >= 3
        var hasTkAudio = !!(C.audioMap && C.audioMap[tk.kr])
        return '<section class="takeaway-card' + (taken ? ' is-taken' : '') + '">' +
          '<div class="between"><div class="takeaway-copy">' +
            '<div class="eyebrow">今日一句 · D' + day + '</div>' +
            '<div class="takeaway-kr korean">' + esc(tk.kr) + '</div>' +
            '<div class="small muted">' + esc(tk.zh) + '</div>' +
          '</div>' +
          (hasTkAudio ? '<button class="play big" data-say="' + esc(tk.kr) + '" aria-label="播放今日一句">♪</button>' : '') +
          '</div>' +
          '<div class="takeaway-foot">' +
            '<span class="takeaway-stamp">' + (taken ? '今日已盖章 · D' + day : '勾完三段计划 · 盖今日章') + '</span>' +
            '<span class="row"><button class="btn ghost small" data-nav="' + esc(decodeHref(tk.kr, tk.zh, '今日一句')) + '">拆开读懂</button><button class="btn ghost small" data-nav="journal">今日手账</button><button class="btn ghost small" data-nav="speak">跟读这句</button></span>' +
          '</div>' +
        '</section>'
      })() +
      '<section class="weekstrip"><div class="between zone-head"><h2>30 天卡片覆盖</h2><span class="small muted">已学 ' + learned + ' 张</span></div>' +
        '<div class="dots">' + dots + '</div><div class="small muted" style="margin-top:var(--sp-2)">点 = 当天课程卡至少评过一次</div></section>' +
      '<div class="between zone-head quick-head"><h2>常用入口</h2><span class="small muted">按今日进度推荐</span></div>' +
      '<div class="quickgrid main-quick" data-return="today">' +
        '<button class="quick wide" data-nav="cards"><div class="t">' + icon('cards') + '<span>间隔复习卡</span></div><div class="d">到期复习 + 今日新卡</div></button>' +
        (todayPattern ? '<button class="quick" data-nav="writing/' + esc(todayPattern.id) + '"><div class="t">' + icon('grammar') + '<span>今日写作 · D' + todayPattern.day + '</span></div><div class="d">' + esc(todayPattern.pattern) + ' · 选词写一句</div></button>' : '') +
        (todayStory ? '<button class="quick" data-nav="reading/' + esc(todayStory.id) + '"><div class="t">' + icon('library') + '<span>今日微阅读</span></div><div class="d">' + esc(todayStory.titleZh) + ' · ' + todayStory.sentences.length + ' 句</div></button>' : '') +
        '<button class="quick" data-nav="journal"><div class="t">' + icon('review') + '<span>今日手账</span></div><div class="d">3 个词 · 今日一句 · 写一句</div></button>' +
        '<button class="quick" data-nav="phrases"><div class="t">' + icon('phrases') + '<span>' + C.phrases.scenes.length + ' 个场景</span></div><div class="d">' + C.stats.phrases + ' 句，可跟读连播</div></button>' +
        '<button class="quick" data-nav="method"><div class="t">' + icon('method') + '<span>方法课</span></div><div class="d">三关自测 · 包装纸 · 助词 · 句型包</div></button>' +
        '<button class="quick" data-nav="practice"><div class="t">' + icon('review') + '<span>练习中心</span></div><div class="d">错题 · 薄弱卡 · 5/10/20 分钟</div></button>' +
      '</div>' +
      '<details class="more-tools">' +
        '<summary>更多专项练习<span class="count">' + moreCount + ' 项 · ' + moreGroups.length + ' 类</span></summary>' +
        moreGroups.map(function (g) {
          return '<div class="more-group"><h3>' + esc(g.title) + '</h3><div class="quickgrid" data-return="today">' +
            g.items.map(function (it) {
              return '<button class="quick" data-nav="' + esc(it.nav) + '"><div class="t">' + icon(it.ic) + '<span>' + esc(it.t) + '</span></div><div class="d">' + esc(it.d) + '</div></button>'
            }).join('') + '</div></div>'
        }).join('') +
      '</details>' +
      '<div class="footer-note">单词卡用间隔复习（FSRS 6）调度：目标留存 90%，忘记 / 模糊 / 记住三档，最长间隔 60 天。旧版固定间隔记录会在首次评分时自动迁移。' +
        '<br>每天 30–60 分钟就够，允许休息 1–2 天再继续；先练嘴，再练耳。' +
        '<br>键盘：空格翻面 · 1–4 评分 · Ctrl/⌘K 搜索 · Esc 返回。</div>' +
      '</div>'
  }

  /* ---------- 卡片 ---------- */
  function startSession() {
    var day = studyDay()
    var due = dueForSession()
    var allowed = allowedNew(day)
    var course = courseNewList(day).slice(0, allowed)
    var custom = customNewList(day)
    var fresh = custom.concat(course)
    var dueLeftTotal = dueUnservedTotal()
    if (!due.length && !fresh.length) {
      if (dueLeftTotal) toast('今日复习上限已到，剩余 ' + dueLeftTotal + ' 张顺延明天')
      else if (courseNewList(day).length) toast('本周新卡已到 ' + WEEK_BUDGET[weekOfDay(day) - 1] + ' 张上限，先复习到期卡')
      else toast('今天没有待学卡片，去场景页练口语吧')
      return
    }
    if (!due.length && dueLeftTotal && fresh.length) toast('今日复习上限已到，先学新卡；剩余 ' + dueLeftTotal + ' 张明天再排')
    if (due.length && dueOverCap()) toast('今天到期 ' + dueLeftTotal + ' 张，按每日上限先排 ' + due.length + ' 张，其余顺延明天')
    session = { queue: due.concat(fresh), idx: 0, flipped: false, reviewed: 0, results: [] }
    clearLastSession()
    saveSessionSnapshot()
    navUser('cards')
  }

  function cardFront(c) {
    var promptClass = c.deck === 'grammar.pattern' ? 'prompt smallprompt' : 'prompt'
    var hint = c.deck === 'grammar.pattern' ? '用韩语说出这个句型'
      : c.deck === 'hangul.letters' ? '读出这个字母，并说出代表音'
      : c.deck === 'phonology.rules' ? '实际怎么读？'
      : c.deck === 'phonology.finals' ? '这个词的收音属于哪一类？'
      : c.deck === 'custom' ? '先在心里回想答案，再翻面'
      : '中文意思是什么？'
    var hasKr = /[\uAC00-\uD7A3]/.test(String(c.prompt || ''))
    return '<div class="front">' +
      '<div class="' + promptClass + (c.deck === 'grammar.pattern' ? '' : c.deck === 'custom' ? '' : ' korean') + '">' + esc(c.prompt) + '</div>' +
      '<div class="hint">' + hint + '</div>' +
      ((c.deck === 'vocab.core' || c.deck === 'vocab.false-friend' || c.deck === 'hangul.letters' || c.deck === 'phonology.rules' || c.deck === 'phonology.finals' || (c.deck === 'custom' && hasKr))
        ? '<button class="btn small ghost" data-say="' + esc(c.prompt) + '">♪ 听发音</button>' : '') +
      '</div>'
  }

  function examplesHTML(list, withZh) {
    if (!list || !list.length) return ''
    return '<ul class="examples">' + list.map(function (ex) {
      if (withZh) {
        return '<li><span class="k korean">' + esc(ex.kr) + '</span><span class="z">' + esc(ex.zh) + '</span>' +
          '<button class="icon-btn" data-say="' + esc(ex.kr) + '" aria-label="播放">♪</button></li>'
      }
      return '<li><span class="k korean">' + esc(ex) + '</span>' +
        '<button class="icon-btn" data-say="' + esc(ex) + '" aria-label="播放">♪</button></li>'
    }).join('') + '</ul>'
  }

  function cardBack(c) {
    var a = c.answer || {}
    if (c.deck === 'hangul.letters') {
      return '<div class="back">' +
        '<div class="answer-kr korean">' + esc(c.prompt) + '</div>' +
        '<div class="answer-zh">' + esc(CLASS_ZH[a.zh.split(' / ')[0]] || a.zh.split(' / ')[0]) +
          '<span class="small muted"> · 代表音 ' + esc(a.zh.split('代表音 ')[1] || '-') + '</span></div>' +
        (a.articulation ? '<div class="formula" style="margin-top:var(--sp-2)">' + esc(a.articulation) + '</div>' : '') +
        (a.memory ? '<div class="formula" style="margin-top:var(--sp-2)"><b>记法：</b>' + esc(a.memory.anchor) + ' · ' + esc(a.memory.anchor_note || '') + '</div>' +
          '<div class="tiny muted" style="margin-top:4px">' + esc(a.memory.shape || '') + '</div>' : '') +
        (a.medial ? '<div class="tiny muted" style="margin-top:4px"><b>词中：</b>' + esc(a.medial.sound) + '。' + esc(a.medial.note) + '</div>' : '') +
        '<div class="example-chips">' + (a.examples || []).map(function (w) {
          return '<button class="chip" data-say="' + esc(w) + '">' + esc(w) + ' ♪</button>'
        }).join('') + '</div>' +
        '</div>'
    }
    if (c.deck === 'phonology.finals') {
      return '<div class="back">' +
        '<div class="answer-kr korean">' + esc(c.prompt) + '</div>' +
        '<div class="answer-zh">' + esc(a.zh) + ' · 收音 ' + esc(a.final) + ' [' + esc(a.sound) + ']</div>' +
        '<div class="formula">' + esc(a.letter) + ' 代表音 · ' + esc(a.tip || '') + '</div>' +
        '<div class="example-chips"><button class="chip" data-say="' + esc(c.prompt) + '">♪ 听发音</button></div>' +
        '</div>'
    }
    if (c.deck === 'phonology.rules') {
      return '<div class="back">' +
        '<div class="answer-kr korean">' + esc(a.pronounced) + '</div>' +
        '<div class="answer-zh">' + esc(a.zh) + '</div>' +
        '<div class="formula">' + esc(a.rule || '') + ' · 写法 ' + esc(c.prompt) + '</div>' +
        '<div class="example-chips"><button class="chip" data-say="' + esc(a.pronounced) + '">♪ 听实际发音</button></div>' +
        '</div>'
    }
    if (c.deck === 'grammar.pattern') {
      return '<div class="back">' +
        '<div class="answer-kr">' + korean(a.pattern || '') + '</div>' +
        '<div class="formula">' + esc(a.formula || '') + '</div>' +
        examplesHTML(a.examples || [], true) +
        '</div>'
    }
    if (c.deck === 'custom') {
      return '<div class="back">' +
        '<div class="answer-zh" style="white-space:pre-wrap">' + esc(a.zh || '') + '</div>' +
        (c.source && /^https?:\/\//i.test(c.source) ? '<div class="formula small">来源：<a href="' + esc(c.source) + '" target="_blank" rel="noopener noreferrer">' + esc(hostOf(c.source)) + '</a></div>' : '') +
        '</div>'
    }
    return '<div class="back">' +
      '<div class="answer-zh">' + esc(a.zh) + '</div>' +
      '<div class="row wrap" style="margin-top:var(--sp-2)"><span class="chip">' + esc(posName(a.pos)) + '</span></div>' +
      (a.example_kr ? '<div class="formula">' + korean(a.example_kr) + '<div class="small muted">' + esc(a.example_zh || '') + '</div>' +
        (C.audioMap && C.audioMap[a.example_kr] ? '<button class="chip" style="margin-top:var(--sp-2)" data-say="' + esc(a.example_kr) + '">♪ 例句</button>' : '<div class="tiny muted" style="margin-top:var(--sp-2)">离线例句音频未随包提供</div>') + '</div>' : '') +
      '</div>'
  }

  function cardsView(param) {
    if (param === 'new') return cardFormView(null, true)
    if (param) {
      var editCard = (state.customCards || []).filter(function (c) { return c.id === param })[0]
      if (editCard) return cardFormView(editCard, false)
    }
    if (!session) {
      var day = studyDay()
      var actualDay = dayIndex()
      var aheadOn = day !== actualDay
      var dueTotal = dueUnservedTotal()
      var due = dueForSession().length
      var dueLeft = dueOverCap()
      var courseFresh = courseNewList(day)
      var customFresh = customNewList(day)
      var limit = allowedNew(day)
      var offeredFresh = Math.min(courseFresh.length, limit) + customFresh.length
      var invalidParam = param && param !== 'new' && !(state.customCards || []).some(function (c) { return c.id === param })
      var week = weekOfDay(day)
      var learned = learnCount()
      var own = state.customCards || []
      var todo = due + offeredFresh
      var ownRows = own.map(function (c) {
        var seen = state.seen[c.id]
        return '<div class="lib-card">' +
          '<div class="between"><span class="chip">自制卡</span><span class="tiny muted">D' + c.day + (seen ? ' · 已学' : ' · 未学') + '</span></div>' +
          '<div class="k" style="margin-top:var(--sp-2)">' + esc(c.front) + '</div>' +
          '<div class="small muted" style="margin-top:var(--sp-1);white-space:pre-wrap">' + esc(c.back).slice(0, 120) + '</div>' +
          '<div class="row wrap" style="margin-top:var(--sp-2)">' +
            '<button class="btn small ghost" data-action="card-edit" data-id="' + esc(c.id) + '">编辑</button>' +
            '<button class="btn small ghost" data-action="card-del" data-id="' + esc(c.id) + '">删除</button>' +
          '</div></div>'
      }).join('')
      return '<div class="page">' +
        pageHead({
          eyebrow: '间隔复习 · 第 ' + actualDay + ' 天' + (aheadOn ? ' · 提前 D' + day : ''),
          title: '今日卡片',
          desc: '已学 ' + learned + ' / ' + totalCards() + '；本周课程新卡 ' + weekNewCount(week) + ' / ' + WEEK_BUDGET[week - 1] + '。'
        }) +
        (invalidParam ? '<p class="tiny muted" style="margin:0 0 12px">没有找到这张卡片，已显示卡片列表。</p>' : '') +
        '<section class="soft empty">' +
          '<div class="empty-icon">' + icon('cards') + '</div>' +
          '<h2 style="margin-top:var(--sp-2)">' + due + ' 张到期' + (dueLeft ? '（共 ' + dueTotal + '，顺延 ' + dueLeft + '）' : '') + ' · ' + offeredFresh + ' 张新卡</h2>' +
          '<p class="muted small" style="margin:8px 0 16px">今日还可排最多 ' + due + ' 张到期，再排最多 ' + limit + ' 张课程新卡；自制卡全部排在前面。每日复习上限 ' + reviewCap() + ' 张，可在进度页调整。</p>' +
          (todo ?
            '<button class="btn primary" data-action="start">开始这一轮</button>' +
            '<div style="margin-top:var(--sp-3)"><button class="btn ghost small" data-action="card-new">＋ 自制卡片</button></div>'
            :
            '<p class="muted small" style="margin:0 0 12px">' + (dueTotal ? '今日复习上限已到，剩余 ' + dueTotal + ' 张顺延明天。' : '今天没有待学卡片，明天再来；也可以先写一张自制卡。') + '</p>' +
            '<button class="btn primary" data-action="card-new" style="width:100%">＋ 自制卡片</button>'
          ) +
        '</section>' +
        (own.length ? '<section class="soft" style="margin-top:var(--sp-4)">' +
          '<div class="between"><h2>自制卡片</h2><span class="chip">' + own.length + ' 张</span></div>' +
          '<p class="small muted" style="margin:8px 0 0">自己写的卡会进入同一套间隔复习，并在新卡队列里优先出现。来自学习素材的草稿可一键转成自制卡。</p>' +
          '<div class="lib-list">' + ownRows + '</div>' +
        '</section>' : '') +
        '<div class="footer-note">队列先排到期复习，再排新卡；自制卡排在新卡最前。忘记的卡按间隔复习排到下一次到期；所有间隔只存在本机。</div>' +
        '</div>'
    }

    if (session.idx >= session.queue.length) {
      var recapRows = sessionRecapRows()
      var recapNew = recapRows.filter(function (r) { return r.new }).length
      var recapAgain = recapRows.filter(function (r) { return r.q === 'again' }).length
      var recapList = recapRows.slice(0, 6).map(reviewItemHTML).join('')
      var nextDue = dueForSession().length
      var nextDay = studyDay()
      var nextFresh = Math.min(courseNewList(nextDay).length, allowedNew(nextDay)) + customNewList(nextDay).length
      var nextCount = nextDue + nextFresh
      return '<div class="page">' +
        pageHead({
          back: '今日',
          eyebrow: 'Session complete · D' + dayIndex(),
          title: '这一轮完成',
          desc: '评了 ' + session.reviewed + ' 次；今天累计 ' + todayReviewCount() + ' 次。下面是这一轮碰到的内容，点开就能看答案。'
        }) +
        '<div class="statgrid">' +
          '<div class="stat"><div class="n">' + recapRows.length + '</div><div class="k">这一轮卡片</div></div>' +
          '<div class="stat"><div class="n">' + recapNew + '</div><div class="k">其中新学</div></div>' +
          '<div class="stat"><div class="n">' + recapAgain + '</div><div class="k">标了忘记</div></div>' +
        '</div>' +
        '<section class="soft" style="margin-top:var(--sp-4)">' +
          '<div class="between"><h2>这一轮学了什么</h2><span class="chip">' + recapRows.length + ' 张</span></div>' +
          '<div class="review-list recap-list">' + recapList + '</div>' +
          (recapRows.length > 6 ? '<p class="tiny muted" style="margin-top:var(--sp-2)">还有 ' + (recapRows.length - 6) + ' 张，去今日回顾看全部。</p>' : '') +
        '</section>' +
        '<div class="actions" style="margin-top:var(--sp-4)"><button class="btn primary" data-nav="review">看今日回顾</button>' +
          (nextCount
            ? '<button class="btn ghost" data-action="start">再来一轮 · ' + nextCount + ' 项</button>'
            : '<button class="btn ghost" data-action="go-phrases">去练场景句</button>') + '</div>' +
        '</div>'
    }

    var c = session.queue[session.idx]
    var pct = Math.round(session.idx / session.queue.length * 100)
    var pv = preview(state.seen[c.id])
    return '<div class="page">' +
      '<h1 class="sr-only">卡片学习 · 第 ' + (session.idx + 1) + ' / ' + session.queue.length + ' 张</h1>' +
      '<div class="sessionbar"><button type="button" class="back-link session-exit" data-action="card-exit"><span aria-hidden="true">←</span>结束</button>' +
        '<span>' + (session.idx + 1) + ' / ' + session.queue.length + '</span>' +
        '<div class="bar"><i style="width:' + fillWidth(pct) + '"></i></div>' +
        '<span>D' + c.day + '</span></div>' +
      '<section class="card flash srs' + (session.flipped ? ' is-flipped' : '') + '">' +
        '<div class="meta"><span class="chip">' + deckName(c) + '</span></div>' +
        (session.flipped ? cardBack(c) : cardFront(c)) +
        (session.flipped
          ? '<div class="gradebar">' +
              '<button class="btn again" data-grade="again">忘记<span class="sub">' + pv.again + '</span></button>' +
              '<button class="btn" data-grade="hard">模糊<span class="sub">' + pv.hard + '</span></button>' +
              '<button class="btn good" data-grade="good">记住<span class="sub">' + pv.good + '</span></button>' +
              '<button class="btn easy" data-grade="easy">简单<span class="sub">' + pv.easy + '</span></button>' +
            '</div>'
          : '<div class="flipbar"><button class="btn primary" style="flex:1" data-action="flip">显示答案</button></div>') +
      '</section>' +
      '<div class="kbdhint">空格翻面 · 1 忘记 · 2 模糊 · 3 记住 · 4 简单</div>' +
      '</div>'
  }

  function grade(q) {
    if (!session || session.idx >= session.queue.length) return
    var c = session.queue[session.idx]
    var now = new Date()
    var wasNew = !state.seen[c.id]
    var beforeDue = state.seen[c.id] && state.seen[c.id].due
    var wasDue = !wasNew && beforeDue && isFinite(new Date(beforeDue).getTime()) && new Date(beforeDue).getTime() <= now.getTime()
    if (engine) {
      var rating = q === 'again' ? F.Rating.Again : q === 'hard' ? F.Rating.Hard : q === 'easy' ? F.Rating.Easy : F.Rating.Good
      try {
        state.seen[c.id] = saveFsrs(engine.repeat(fsrsCard(state.seen[c.id]), now)[rating].card)
      } catch (e) {
        toast('调度出错，已保留原进度')
        return
      }
    } else {
      var s = state.seen[c.id] || { reps: 0, interval: 0, lapses: 0 }
      if (q === 'again') {
        s.interval = 0
        s.lapses = (s.lapses || 0) + 1
        session.queue.push(c)
      } else if (q === 'hard') {
        s.interval = s.reps > 0 && s.interval > 0 ? Math.max(0.5, s.interval * 1.2) : 1
      } else {
        s.interval = s.reps > 0 && s.interval > 0 ? Math.min(45, s.interval * 2.2) : 1
      }
      s.reps = (s.reps || 0) + 1
      s.last = Date.now()
      s.due = Date.now() + Math.max(0.0069, s.interval) * MS
      state.seen[c.id] = s
    }
    bumpLog(q === 'again', wasNew, !!c.custom)
    recordReview(c, q, wasNew, wasDue)
    if (wasDue) markDueServed(c.id)
    if (!session.results) session.results = []
    session.results.push({ id: c.id, q: q, wasNew: wasNew, at: new Date().toISOString() })
    session.reviewed++
    session.idx++
    session.flipped = false
    saveSessionSnapshot()
    save()
    render()
  }

  function cardFormView(card, isNew) {
    var editing = !!card && !isNew
    return '<div class="page">' +
      pageHead({
        back: '今日卡片',
        eyebrow: 'Cards · 自制',
        title: editing ? '编辑卡片' : '新建卡片',
        desc: '正面写提问，背面写答案；保存后进入同一套间隔复习，新卡队列优先出现。'
      }) +
      '<section class="soft">' +
        '<label class="field"><span>正面（提问 / 韩语 / 中文）</span>' +
          '<textarea id="cardFront" rows="3" maxlength="200" placeholder="例：한국어 的发音是？">' + esc(editing ? card.front : '') + '</textarea></label>' +
        '<label class="field"><span>背面（答案 / 解释 / 3 条收获）</span>' +
          '<textarea id="cardBack" rows="5" maxlength="800" placeholder="例：한구거；ㄱ 在词中间连读到下一个元音。">' + esc(editing ? card.back : '') + '</textarea></label>' +
        '<label class="field"><span>来源链接（选填）</span>' +
          '<input id="cardSource" type="url" maxlength="500" placeholder="https://…" value="' + esc(editing ? card.source : '') + '"></label>' +
        '<button class="btn primary" style="margin-top:var(--sp-4);width:100%" data-action="card-save">保存卡片</button>' +
      '</section>' +
      '<div class="footer-note">卡片只在本机；随 .h30 备份一起走。删除卡片不会影响原始内容包里的 ' + totalCards() + ' 张卡。</div>' +
      '</div>'
  }

  function saveCardForm() {
    var get = function (id) { var e = document.getElementById(id); return e ? e.value.trim() : '' }
    var front = get('cardFront'), back = get('cardBack'), source = get('cardSource')
    if (!front || !back) { toast('正面和背面都要写'); return }
    if (source && !/^https?:\/\//i.test(source)) source = 'https://' + source
    var param = route().param
    var old = param && param !== 'new'
      ? (state.customCards || []).filter(function (c) { return c.id === param })[0]
      : null
    var now = new Date().toISOString()
    var card = {
      id: old ? old.id : 'card-' + Date.now(),
      front: front.slice(0, 200),
      back: back.slice(0, 800),
      source: source.slice(0, 500),
      refId: old ? old.refId : '',
      day: old ? old.day : dayIndex(),
      createdAt: old ? old.createdAt : now
    }
    if (old) {
      state.customCards = state.customCards.map(function (c) { return c.id === old.id ? card : c })
    } else {
      state.customCards = [card].concat(state.customCards || []).slice(0, 100)
    }
    save()
    session = null
    toast(old ? '卡片已更新' : '卡片已加入新卡队列')
    backNav('cards')
  }

  async function deleteCustomCard(id) {
    var card = (state.customCards || []).filter(function (c) { return c.id === id })[0]
    if (!card) return
    if (!(await ask('删除自制卡「' + card.front + '」？'))) return
    state.customCards = (state.customCards || []).filter(function (c) { return c.id !== id })
    delete state.seen[id]
    save(); toast('自制卡已删除'); backNav('cards')
  }

  function draftToCard(id) {
    var d = (state.library.drafts || []).filter(function (x) { return x.id === id })[0]
    if (!d) return
    var old = (state.customCards || []).filter(function (c) { return c.refId && c.refId === d.refId })[0]
    var card = {
      id: old ? old.id : 'card-' + Date.now(),
      front: d.front,
      back: d.back,
      source: old ? old.source : (state.library.refs.filter(function (r) { return r.id === d.refId })[0] || {}).url || '',
      refId: d.refId,
      day: old ? old.day : dayIndex(),
      createdAt: old ? old.createdAt : new Date().toISOString()
    }
    state.customCards = old
      ? state.customCards.map(function (c) { return c.id === old.id ? card : c })
      : [card].concat(state.customCards || []).slice(0, 100)
    state.library.drafts = state.library.drafts.filter(function (x) { return x.id !== id })
    save()
    toast(old ? '草稿已更新到自制卡' : '草稿已转为自制卡，进入新卡队列')
    backNav('cards')
  }

  /* ---------- D7 拼读自测 ---------- */
  function checkView() {
    var asrReady = speechReady()
    var asrHint = speechEngine() === 'vosk'
      ? '完整版内置 Vosk 韩语模型，离线判分；手机系统语音也可选。'
      : window.H30Speech
        ? '轻量版不内置 Vosk，用手机系统语音识别；是否离线取决于手机是否装了韩语离线包。'
        : '桌面用系统语音识别，是否有韩语语音取决于系统；识别不可用时仍靠自判。'
    if (!checkRun) {
      var last = state.check.last
      var lastHtml = last
        ? '<div class="soft" style="margin-top:var(--sp-3)">' +
            '<div class="between"><h3>最近一次</h3><span class="tiny muted">' + esc(String(last.at).slice(0, 10)) + '</span></div>' +
            '<div class="statgrid" style="margin-top:var(--sp-2)">' +
              '<div class="stat"><div class="n">' + last.accuracy + '%</div><div class="k">正确率</div></div>' +
              '<div class="stat"><div class="n">' + last.correct + '/' + last.total + '</div><div class="k">读对</div></div>' +
              '<div class="stat"><div class="n">' + (last.avgMs / 1000).toFixed(1) + 's</div><div class="k">平均用时</div></div>' +
            '</div>' +
            (last.weakest && last.weakest.length
              ? '<div class="example-chips">' + last.weakest.map(function (w) { return '<span class="chip">' + esc(w.jamo) + ' ×' + w.n + '</span>' }).join('') + '</div>'
              : '<p class="small muted" style="margin-top:var(--sp-2)">上次没有明显弱音。</p>') +
          '</div>'
        : ''
      return '<div class="page">' +
        pageHead({
          back: '今日',
          eyebrow: 'Read test · 20 words',
          title: '拼读自测',
          desc: '20 个双音节以上例词，逐词读出声。每词 3 秒计时；超过 3 秒记「慢」，读对仍算对。'
        }) +
        '<section class="soft">' +
          '<div class="statchips"><span class="chip">20 词</span><span class="chip">3 秒 / 词</span><span class="chip">自判对错</span></div>' +
          '<p class="small muted" style="margin-top:var(--sp-3)">题目来自 D5–D6 的 20 个音变例词（如 한국어 → 한구거）。这是「看字读出声」的检查，不是听力题。识别可用时可点「语音判分」：' + esc(asrHint) + '</p>' +
          '<button class="btn primary" style="margin-top:var(--sp-3);width:100%" data-action="start-check">开始 20 词</button>' +
        '</section>' +
        lastHtml +
        '<div class="footer-note">D7 / D14 / D21 / D30 完成测试时，会自动写入检查点；其他日期只进历史，不写检查点。</div>' +
        '</div>'
    }

    if (checkRun.done && checkRun.result) {
      var r = checkRun.result
      var rows = checkRun.marks.map(function (m, i) {
        return '<div class="check-row">' +
          '<span class="n">' + (i + 1) + '</span>' +
          '<span class="k korean">' + esc(m.kr) + '</span>' +
          '<span class="' + (m.correct ? 'ok' : 'bad') + '">' + (m.correct ? '读对' : '读错') + '</span>' +
          '<span class="tiny muted">' + (m.ms / 1000).toFixed(1) + 's' + (m.slow ? ' · 慢' : '') + '</span>' +
          '</div>'
      }).join('')
      return '<div class="page">' +
        pageHead({
          back: '今日',
          eyebrow: 'Result · D' + r.day,
          title: r.accuracy + '% 正确',
          desc: '读对 ' + r.correct + '/' + r.total + ' · 平均 ' + (r.avgMs / 1000).toFixed(1) + ' 秒 · 慢 ' + r.slow + ' 个'
        }) +
        '<section class="soft">' +
          '<h2>最弱 5 音</h2>' +
          (r.weakest.length
            ? '<div class="example-chips">' + r.weakest.map(function (w) { return '<span class="chip">' + esc(w.jamo) + ' ×' + w.n + '</span>' }).join('') + '</div>' +
              '<p class="small muted" style="margin-top:var(--sp-2)">错词里的字母按错误 ×2、慢 ×1 计分。</p>'
            : '<p class="small muted" style="margin-top:var(--sp-2)">没有明显弱音，下一轮可以加词。</p>') +
        '</section>' +
        '<section class="soft" style="margin-top:var(--sp-3)">' +
          '<div class="between"><h2>逐词记录</h2><span class="tiny muted">' + esc(String(r.at).slice(0, 10)) + '</span></div>' +
          '<div class="check-list">' + rows + '</div>' +
        '</section>' +
        '<div class="actions">' +
          '<button class="btn primary" data-action="start-check">再测一次</button>' +
        '</div>' +
        '</div>'
    }

    var item = checkRun.items[checkRun.idx]
    var pct = Math.round(checkRun.idx / checkRun.items.length * 100)
    return '<div class="page">' +
      pageHead({
        back: '今日',
        eyebrow: 'Read test · 20 words',
        title: '拼读自测',
        desc: '先读出声，再判断；不要看中文。超时仍可判对，只计入「慢」。'
      }) +
      '<div class="sessionbar"><span>' + (checkRun.idx + 1) + ' / ' + checkRun.items.length + '</span>' +
        '<div class="bar"><i style="width:' + fillWidth(pct) + '"></i></div>' +
        '<span>D7 拼读</span></div>' +
      '<section class="card flash">' +
        '<div class="meta"><span class="chip">看字读出声</span><span class="check-clock" id="checkClock">3.0 秒</span></div>' +
        '<div class="front">' +
          '<div class="prompt korean check-word">' + esc(item.kr) + '</div>' +
          '<div class="hint">先读出来，再判断；不要看中文</div>' +
        '</div>' +
        '<div class="check-actions">' +
          '<button class="btn primary" data-action="check-good">读对了</button>' +
          '<button class="btn ghost" data-action="check-bad" style="color:var(--accent)">读错了</button>' +
        '</div>' +
        (asrReady ? '<button class="btn ghost small" style="width:100%;margin-top:var(--sp-3)" data-action="check-asr">语音判分</button>' : '') +
        (checkAsr ? '<div class="asrwait ' + (checkAsr.pending ? 'is-listening' : checkAsr.text ? 'is-heard' : 'is-miss') + '" style="margin-top:var(--sp-3)" aria-live="polite">' +
          '<span class="asr-dot" aria-hidden="true"></span>' +
          '<div><b>' + (checkAsr.pending ? '正在识别' : checkAsr.text ? '识别为「' + esc(checkAsr.text) + '」' : '没听清：' + esc(checkAsr.error || '')) + '</b>' +
          '<p>' + (checkAsr.pending ? (checkAsr.note || '最多约 18 秒；没有结果也可以直接自判') : '识别可能有误差；确认自己读对就点上面的「读对了」，否则点「读错了」') + '</p></div>' +
        '</div>' : '') +
      '</section>' +
      '<div class="kbdhint">超过 3 秒仍可判对，只计入「慢」；点按钮后立即进入下一词。</div>' +
      '</div>'
  }

  /* ---------- 字母 ---------- */
  function mouthClass(letter) {
    var id = letter.id
    if (letter.kind === 'consonant') {
      if ('ㅁㅂㅍㅃ'.indexOf(id) >= 0) return 'bilabial'
      if ('ㄴㄷㅌㄸㄹ'.indexOf(id) >= 0) return 'alveolar'
      if ('ㅅㅆㅈㅊㅉ'.indexOf(id) >= 0) return 'palatal'
      if ('ㄱㅋㄲㅇㅎ'.indexOf(id) >= 0) return 'velar'
    }
    if ('ㅗㅛㅜㅠㅡ'.indexOf(id) >= 0) return 'round'
    if ('ㅏㅑㅓㅕㅐㅔㅒㅖㅣ'.indexOf(id) >= 0) return 'spread'
    return 'open'
  }
  function mouthLabel(kind) {
    return ({
      bilabial: '双唇闭合再放开，气流从口腔出',
      alveolar: '舌尖抵上齿龈，舌位靠前',
      palatal: '舌面前部抬起，接近硬腭',
      velar: '舌根抬起，靠近软腭',
      round: '双唇收圆，口腔开度小',
      spread: '嘴角向两边展开，舌位靠前',
      open: '口腔自然打开，舌位低'
    })[kind] || '口腔自然打开'
  }
  function mouthSVG(letter) {
    var kind = mouthClass(letter)
    return '<div class="mouth-stage m-' + kind + '" aria-hidden="true">' +
      '<svg viewBox="0 0 180 120" class="mouth-svg">' +
        '<path class="mouth-face" d="M10 28 C30 8, 76 8, 96 26 L118 52 C128 66, 124 94, 108 104 C86 118, 42 114, 22 94 C10 82, 8 52, 10 28 Z"/>' +
        '<path class="mouth-lip mouth-lip-top" d="M66 48 C78 40, 94 40, 108 48"/>' +
        '<path class="mouth-lip mouth-lip-bottom" d="M66 64 C80 74, 94 74, 108 64"/>' +
        '<path class="mouth-tongue" d="M54 82 C68 68, 94 68, 112 80 C102 92, 74 96, 54 82"/>' +
        '<circle class="mouth-air" cx="34" cy="58" r="3"/>' +
      '</svg></div>' +
      '<p class="tiny muted mouth-tip">' + esc(mouthLabel(kind)) + '</p>'
  }

  var tracePad = null
  var traceCtx = null
  var traceCanvas = null
  var traceDrawing = false
  var traceLast = null
  var traceStrokes = []
  var traceLetter = ''
  var traceMask = null
  var traceReplayRaf = 0
  var traceDpr = 1
  var traceEndHandler = null
  var traceIdleTimer = 0
  // 字形覆盖面：把同一个字形按画布尺寸画进离屏 canvas，得到「哪些像素属于字形」。
  // 用户画完后拿墨迹跟它比，得到覆盖率（描到多少）与越界率（画出去多少）。
  function traceGlyphMask(letter, w, h) {
    var gw = Math.max(1, Math.round(w))
    var gh = Math.max(1, Math.round(h))
    var c = document.createElement('canvas')
    c.width = gw; c.height = gh
    var g = c.getContext('2d')
    var ghost = tracePad ? tracePad.querySelector('.trace-ghost') : null
    var cs = ghost ? getComputedStyle(ghost) : null
    var font = cs ? (cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily) : ('600 120px serif')
    g.fillStyle = '#000'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = font
    g.fillText(letter, gw / 2, gh / 2)
    var data = g.getImageData(0, 0, gw, gh).data
    var mask = new Uint8Array(gw * gh)
    for (var i = 0, p = 3; i < mask.length; i++, p += 4) mask[i] = data[p] > 40 ? 1 : 0
    // 容错 5px：手指描偏一点不算完全没描到
    var dilated = new Uint8Array(gw * gh)
    for (var y = 0; y < gh; y++) {
      for (var x = 0; x < gw; x++) {
        if (!mask[y * gw + x]) continue
        for (var dy = -5; dy <= 5; dy++) {
          for (var dx = -5; dx <= 5; dx++) {
            var ny = y + dy, nx = x + dx
            if (dy * dy + dx * dx > 25) continue
            if (ny >= 0 && ny < gh && nx >= 0 && nx < gw) dilated[ny * gw + nx] = 1
          }
        }
      }
    }
    var count = 0
    for (var k = 0; k < mask.length; k++) count += mask[k]
    return { w: gw, h: gh, mask: mask, dilated: dilated, count: count }
  }
  function traceInkStats() {
    if (!traceCanvas || !traceMask) return null
    var w = traceMask.w, h = traceMask.h
    var tmp = document.createElement('canvas')
    tmp.width = w; tmp.height = h
    var g = tmp.getContext('2d')
    g.drawImage(traceCanvas, 0, 0, w, h)
    var data = g.getImageData(0, 0, w, h).data
    var ink = 0, inside = 0
    var inkMask = new Uint8Array(w * h)
    for (var i = 0, p = 3; i < w * h; i++, p += 4) {
      if (data[p] < 30) continue
      ink++
      inkMask[i] = 1
      if (traceMask.dilated[i]) inside++
    }
    if (!ink || !traceMask.count) return { ink: ink, inside: inside, recall: 0, precision: 0, score: 0 }
    // 墨迹本身只有 7px，字形笔画有 18–26px；直接拿「落在字形里的墨迹 / 整个字形面积」算覆盖率，
    // 就算完全照描也只有三四成，永远到不了高分。这里把墨迹按半径 10px 膨胀再算覆盖率，
    // 等于「描准中心线、两侧留一点余量」，正常描一遍才可能拿到 85 以上。
    var inkWide = new Uint8Array(w * h)
    for (var y = 0; y < h; y++) {
      for (var x = 0; x < w; x++) {
        if (!inkMask[y * w + x]) continue
        for (var dy = -10; dy <= 10; dy++) {
          for (var dx = -10; dx <= 10; dx++) {
            if (dx * dx + dy * dy > 100) continue
            var ny = y + dy, nx = x + dx
            if (ny >= 0 && ny < h && nx >= 0 && nx < w) inkWide[ny * w + nx] = 1
          }
        }
      }
    }
    var glyphInk = 0
    for (var q = 0; q < w * h; q++) {
      if (traceMask.mask[q] && inkWide[q]) glyphInk++
    }
    var recall = Math.min(1, glyphInk / traceMask.count)
    var precision = Math.min(1, inside / ink)
    // 覆盖率占七成、越界占三成：描全比描准更重要，画出去的只扣一点
    var score = Math.round(Math.max(0, recall * 70 + precision * 30))
    return { ink: ink, inside: inside, recall: recall, precision: precision, score: score }
  }
  function traceGrade(score, stats) {
    if (stats && stats.ink < 24) return '太轻了'
    if (stats && stats.recall < 0.3) return '偏出字形'
    // 描一半（如 ㄱ 只描横）大约 65，完整描一遍 90+；门槛按这个刻度定
    return score >= 88 ? '很像' : score >= 74 ? '还行' : score >= 55 ? '再描一遍' : '太轻了'
  }
  function traceScoreHTML(score, stats) {
    // 清空后回到这一支，必须保留 id，否则下一次抬手找不到节点、再也不评分
    if (score == null) return '<span class="trace-score idle" id="traceScore">描完自动评分</span>'
    return '<span class="trace-score" id="traceScore" data-score="' + score + '"><b>' + score + '%</b> ' + traceGrade(score, stats) + '</span>'
  }
  function paintTraceScore() {
    var el = document.getElementById('traceScore')
    if (!el) return
    var s = traceStrokes.length ? traceInkStats() : null
    el.outerHTML = traceScoreHTML(s ? s.score : null, s)
    if (!s) return
    var best = Number(state.letters.traceBest[traceLetter] || 0)
    if (s.score > best) {
      state.letters.traceBest[traceLetter] = s.score
      save()
      var bEl = document.getElementById('traceBest')
      if (bEl) bEl.textContent = '最佳 ' + s.score + '%'
    }
    var liveEl = document.getElementById('routeLive')
    if (liveEl) liveEl.textContent = '描红 ' + s.score + '%，' + traceGrade(s.score, s)
  }
  function setupLetterTrace(letter) {
    tracePad = document.getElementById('tracePad')
    traceCanvas = document.getElementById('traceCanvas')
    if (!tracePad || !traceCanvas) return
    traceLetter = letter
    if (traceIdleTimer) { clearTimeout(traceIdleTimer); traceIdleTimer = 0 }
    traceDrawing = false
    traceLast = null
    traceStrokes = []
    traceCtx = traceCanvas.getContext('2d')
    traceDpr = Math.min(2, window.devicePixelRatio || 1)
    function fit() {
      var r = tracePad.getBoundingClientRect()
      var w = Math.max(1, r.width)
      var h = Math.max(1, r.height)
      traceCanvas.width = Math.round(w * traceDpr)
      traceCanvas.height = Math.round(h * traceDpr)
      traceCtx.setTransform(traceDpr, 0, 0, traceDpr, 0, 0)
      traceCtx.lineCap = 'round'
      traceCtx.lineJoin = 'round'
      traceCtx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#8f2f25'
      traceCtx.lineWidth = 7
      traceCtx.globalAlpha = 0.78
      traceMask = traceGlyphMask(letter, w, h)
      tracePad.dataset.letter = letter
    }
    fit()
    function point(e) {
      var r = traceCanvas.getBoundingClientRect()
      return { x: e.clientX - r.left, y: e.clientY - r.top }
    }
    function clearPad() {
      traceCtx.clearRect(0, 0, traceCanvas.width / traceDpr, traceCanvas.height / traceDpr)
    }
    function armIdle() {
      // 抬笔事件在个别真机上会丢（指针捕获被系统收走）：手指按住不动 1.2 秒就当作写完。
      // 取 1.2 秒而不是 0.4 秒，是为了不把「写到一半想一下」的手指截成两笔。
      if (traceIdleTimer) clearTimeout(traceIdleTimer)
      traceIdleTimer = setTimeout(function () {
        traceIdleTimer = 0
        if (traceDrawing) endStroke()
      }, 1200)
    }
    canvasOn(traceCanvas, 'pointerdown', function (e) {
      if (traceReplayRaf) { cancelAnimationFrame(traceReplayRaf); traceReplayRaf = 0 }
      // 上一笔没收到抬笔就又开始画：先把上一笔结算掉，避免整段丢掉
      if (traceDrawing) endStroke()
      e.preventDefault()
      traceDrawing = true
      traceLast = point(e)
      traceStrokes.push([traceLast])
      try { traceCanvas.setPointerCapture(e.pointerId) } catch (err) {}
      traceCtx.beginPath()
      traceCtx.moveTo(traceLast.x, traceLast.y)
      traceCtx.lineTo(traceLast.x + 0.1, traceLast.y + 0.1)
      traceCtx.stroke()
      armIdle()
    })
    canvasOn(traceCanvas, 'pointermove', function (e) {
      if (!traceDrawing) {
        // 停笔超时被结算后手指又继续动（触摸没有 hover，buttons 仍是按下状态）：
        // 接成新的一笔继续画，别把后半截丢掉
        if (!(e.pointerType === 'touch' || e.buttons)) return
        traceDrawing = true
        traceLast = point(e)
        traceStrokes.push([traceLast])
      }
      e.preventDefault()
      var p = point(e)
      var stroke = traceStrokes[traceStrokes.length - 1]
      if (stroke) stroke.push(p)
      traceCtx.beginPath()
      traceCtx.moveTo(traceLast.x, traceLast.y)
      traceCtx.lineTo(p.x, p.y)
      traceCtx.stroke()
      traceLast = p
      armIdle()
    })
    function endStroke() {
      if (traceIdleTimer) { clearTimeout(traceIdleTimer); traceIdleTimer = 0 }
      if (!traceDrawing) return
      traceDrawing = false
      traceLast = null
      if (traceStrokes.length) paintTraceScore()
    }
    // 抬笔统一在 window 上收：真机上按钮/画布边缘滑出也还能收尾；
    // 不用 pointerleave，手指划过边界时不会把一笔截成两段。
    if (traceEndHandler) {
      window.removeEventListener('pointerup', traceEndHandler, true)
      window.removeEventListener('pointercancel', traceEndHandler, true)
    }
    traceEndHandler = endStroke
    window.addEventListener('pointerup', traceEndHandler, true)
    window.addEventListener('pointercancel', traceEndHandler, true)
    canvasOn(traceCanvas, 'pointerleave', function (e) {
      // 指针捕获失效时的兜底：确实离开画布且没有按压了才收尾
      if (e.buttons === 0) endStroke()
    })
    canvasOn(traceCanvas, 'lostpointercapture', function () { endStroke() })
    canvasOn(traceCanvas, 'dblclick', function () { clearLetterTrace() })
    window.__h30Trace = {
      clear: function () {
        if (traceIdleTimer) { clearTimeout(traceIdleTimer); traceIdleTimer = 0 }
        traceDrawing = false
        traceLast = null
        traceStrokes = []
        clearPad()
        paintTraceScore()
      },
      resize: fit,
      grade: function () { if (traceDrawing) endStroke(); paintTraceScore() },
      replay: function () {
        if (!traceStrokes.length) { toast('先描一遍，才有回放'); return }
        if (traceReplayRaf) cancelAnimationFrame(traceReplayRaf)
        clearPad()
        traceCtx.save()
        traceCtx.globalAlpha = 0.55
        var si = 0, pi = 1
        var started = 0
        function step(now) {
          if (!started) started = now
          // 按时间片推进，长笔画也不拖沓：每帧最多画 12 段
          var budget = 12
          while (budget-- > 0) {
            var stroke = traceStrokes[si]
            if (!stroke) { traceCtx.restore(); traceReplayRaf = 0; return }
            if (pi >= stroke.length) { si++; pi = 1; continue }
            traceCtx.beginPath()
            traceCtx.moveTo(stroke[pi - 1].x, stroke[pi - 1].y)
            traceCtx.lineTo(stroke[pi].x, stroke[pi].y)
            traceCtx.stroke()
            pi++
          }
          // 回放完保留淡一点的痕迹，方便跟字形对照
          traceReplayRaf = requestAnimationFrame(step)
        }
        traceReplayRaf = requestAnimationFrame(step)
      }
    }
  }
  function canvasOn(el, type, fn) {
    el.addEventListener(type, fn, type === 'pointermove' || type === 'pointerdown' ? { passive: false } : undefined)
  }
  function clearLetterTrace() {
    if (window.__h30Trace) window.__h30Trace.clear()
  }
  function replayLetterTrace() {
    if (window.__h30Trace && window.__h30Trace.replay) window.__h30Trace.replay()
  }
  // 记一次「看过」：只在换字或首次进入时写，避免每次重绘都落盘
    function markLetterSeen(id) {
    if (!id) return
    var now = Date.now()
    var last = Number(state.letters.seen[id] || 0)
    if (last && now - last < 30000) return
    state.letters.seen[id] = now
    save()
  }
  function letterMastery() {
    var seq = C.letters || []
    var seen = 0, traced = 0, bestSum = 0, bestN = 0
    seq.forEach(function (l) {
      if (state.letters.seen[l.id]) seen++
      var b = Number(state.letters.traceBest[l.id] || 0)
      if (b > 0) { traced++; bestSum += b; bestN++ }
    })
    return { total: seq.length, seen: seen, traced: traced, avgTrace: bestN ? Math.round(bestSum / bestN) : 0 }
  }

  function firstSyllableJamo(ch) {
    var code = String(ch).charCodeAt(0)
    if (code < 0xAC00 || code > 0xD7A3) return null
    var i = code - 0xAC00
    var out = [JAMO_CHO[Math.floor(i / 588)], JAMO_JUNG[Math.floor((i % 588) / 28)]]
    var jong = JAMO_JONG[i % 28]
    if (jong) out.push(jong)
    return out
  }
  // 一音五词：按首音节的初声（辅音）或中声（元音）筛词库，取最短的 5 个。
  function wordSetFor(l) {
    var pool = []
    var seen = {}
    function push(w) {
      if (!w || !w.kr || seen[w.kr]) return
      var j = firstSyllableJamo(w.kr.charAt(0))
      if (!j) return
      if (l.kind === 'consonant' ? j[0] !== l.id : j[1] !== l.id) return
      seen[w.kr] = 1
      pool.push({ kr: w.kr, zh: w.zh || '', jamo: j.join(' + '), n: String(w.kr).length })
    }
    ;(C.vocab.words || []).forEach(push)
    ;(C.passive.words || []).forEach(push)
    pool.sort(function (a, b) { return a.n - b.n || (a.kr < b.kr ? -1 : 1) })
    return pool.slice(0, 5)
  }

  /* 字母连看：顺序与字母表格的读法一致（组内按内容表原始顺序），首尾相接。
     详情页的上一个 / 下一个、键盘 ← →、左右滑动、字母条跳转都走这一份序列，
     方向也由它决定，切过去不会出现「内容从右边来、人却在最后一个」的错位。 */
  var LETTER_GROUPS = {
    consonant: ['plain', 'tense', 'aspirated', 'nasal-liquid'],
    vowel: ['basic', 'y-series', 'w-series', 'compound']
  }
  function letterSequence(kind) {
    var order = LETTER_GROUPS[kind] || []
    var out = []
    ;(C.letters || []).forEach(function (l) {
      if (!l || l.kind !== kind) return
      var gi = order.indexOf(l.class)
      out.push({ l: l, g: gi < 0 ? 99 : gi })
    })
    out.sort(function (a, b) { return a.g - b.g })
    return out.map(function (x) { return x.l })
  }
  function letterNeighbor(id, dir) {
    var l = C.letters.filter(function (x) { return x.id === id })[0]
    if (!l) return null
    var seq = letterSequence(l.kind)
    var i = seq.findIndex(function (x) { return x.id === id })
    if (i < 0 || !seq.length) return null
    return seq[(i + (dir === 'prev' ? -1 : 1) + seq.length) % seq.length]
  }
  // 换字母走内容层 swap，方向按索引前后；首尾相接时「最后一个 → 第一个」算往后
  function letterSwapDir(fromId, toId) {
    var l = C.letters.filter(function (x) { return x.id === fromId })[0]
    if (!l) return 'in'
    var seq = letterSequence(l.kind)
    var a = seq.findIndex(function (x) { return x.id === fromId })
    var b = seq.findIndex(function (x) { return x.id === toId })
    if (a < 0 || b < 0 || a === b) return 'in'
    return b > a ? 'next' : 'prev'
  }
  function bumpHaptic(ms) {
    try { if (navigator.vibrate) navigator.vibrate(ms || 6) } catch (e) {}
  }
  // 详情页里换字母的唯一入口：按钮、键盘、滑动都走这里，方向、记录、触感一致
  function goLetter(id, dir) {
    if (!id || !C.letters.some(function (x) { return x.id === id })) return
    stopSpeech()
    var from = route().name === 'letters' ? route().param || '' : ''
    if (from && dir) {
      var a = C.letters.filter(function (x) { return x.id === from })[0]
      var b = C.letters.filter(function (x) { return x.id === id })[0]
      if (a && b && a.kind === b.kind) {
        var sq = letterSequence(a.kind)
        var i = sq.findIndex(function (x) { return x.id === from })
        var j = sq.findIndex(function (x) { return x.id === id })
        // 首尾相接的时候说一句，免得以为跳错了
        if (j === 0 && i === sq.length - 1) toast('已经到最后一个，循环回 ' + id)
        else if (j === sq.length - 1 && i === 0) toast('已经到第一个，循环回 ' + id)
      }
    }
    requestSwap(dir || letterSwapDir(from, id))
    state.ui.lastLetter = id
    save()
    navUser('letters', id)
  }

  function lettersView(selected) {
    var tab = state.ui.letterTab
    var list = C.letters.filter(function (l) { return tab === 'consonant' ? l.kind === 'consonant' : l.kind === 'vowel' })
    var sel = selected ? C.letters.filter(function (l) { return l.id === selected })[0] : null
    // 直接打开某个字母（搜索、深链）时，返回列表要落在它所在的辅音 / 元音页
    if (sel) { state.ui.letterTab = sel.kind === 'vowel' ? 'vowel' : 'consonant'; markLetterSeen(sel.id) }

    function cellOf(l) {
      var on = !!(sel && sel.id === l.id)
      var last = !sel && state.ui.lastLetter === l.id
      return '<button class="letter-cell' + (on ? ' on' : '') + (last ? ' last' : '') + '" data-action="letter" data-letter="' + esc(l.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="字母 ' + esc(l.id) + (last ? '，上次看到' : '') + '">' +
        '<span class="l">' + esc(l.id) + '</span><span class="r">' + esc(l.romanization || '') + '</span></button>'
    }
    var groupOrder = tab === 'consonant'
      ? ['plain', 'tense', 'aspirated', 'nasal-liquid']
      : ['basic', 'y-series', 'w-series', 'compound']
    var grid = groupOrder.map(function (cls) {
      var rows = list.filter(function (l) { return l.class === cls })
      if (!rows.length) return ''
      return '<div class="letter-group"><div class="letter-group-head"><h3>' + esc(CLASS_ZH[cls] || cls) + '</h3>' +
        '<span class="tiny muted">' + rows.length + ' 个</span></div>' +
        '<div class="letter-grid">' + rows.map(cellOf).join('') + '</div></div>'
    }).join('')

    var invalid = selected && !sel
    var memCard = ''
    if (sel && sel.memory) {
      var mem = sel.memory
      memCard = '<div class="memory-card">' +
        '<div class="between"><h3>记法</h3><span class="chip">' + (mem.anchor_type === 'word' ? '高频词锚' : '口诀锚') + '</span></div>' +
        '<div class="mem-anchor"><span class="a' + (mem.anchor_type === 'word' ? ' korean' : '') + '">' + esc(mem.anchor) + '</span>' +
          '<span class="tiny muted">' + esc(mem.anchor_note || '') + '</span></div>' +
        '<div class="mem-row"><b>字形</b><span>' + esc(mem.shape || '') + '</span></div>' +
        (sel.medial_note ? '<div class="mem-row"><b>词首 / 词中</b><span>' + esc(sel.medial_note) + '</span></div>' : '') +
        (sel.drill ? '<div class="mem-row"><b>练法</b><span>' + esc(sel.drill) + '</span></div>' : '') +
        '<p class="tiny muted" style="margin:var(--sp-2) 0 0">口诀只用来记单个字母；拼成音节以后读韩文原字，不看汉字。</p>' +
        '</div>'
    }
    var wordSet = sel ? wordSetFor(sel) : []
    var wordSetHTML = sel
      ? '<div class="wordset">' +
          '<div class="between"><h3>一音五词</h3><span class="chip">' + (wordSet.length >= 3 ? wordSet.length + ' 词' : '例词兜底') + '</span></div>' +
          (wordSet.length >= 3
            ? wordSet.map(function (w) {
                return '<div class="wordset-row"><div><div class="k korean">' + esc(w.kr) + '</div>' +
                  '<div class="tiny muted">' + esc(w.jamo) + (w.zh ? ' · ' + esc(w.zh) : '') + '</div></div>' +
                  '<button class="icon-btn" data-say="' + esc(w.kr) + '" aria-label="播放">♪</button></div>'
              }).join('')
            : '<p class="small muted">词库里以这个音开头的词还不到 3 个，先读上面的例词。</p>') +
          '<p class="tiny muted" style="margin:var(--sp-2) 0 0">同一个音带一串词，是韩国小孩的记法：先记音，再记词，不先记中文。</p>' +
        '</div>'
      : ''
    var seq = sel ? letterSequence(sel.kind) : []
    var pos = sel ? seq.findIndex(function (l) { return l.id === sel.id }) : -1
    var prevL = sel && seq.length ? seq[(pos - 1 + seq.length) % seq.length] : null
    var nextL = sel && seq.length ? seq[(pos + 1) % seq.length] : null
    var letterStrip = sel
      ? '<nav class="scenechips letterstrip" aria-label="字母快速跳转">' +
          seq.map(function (l) {
            return '<button type="button" class="chip letter-chip' + (l.id === sel.id ? ' on' : '') + '" data-action="letter" data-letter="' + esc(l.id) + '" aria-pressed="' + (l.id === sel.id ? 'true' : 'false') + '" aria-label="字母 ' + esc(l.id) + '，' + esc(l.romanization || '') + '；长按试听">' +
              '<span class="g korean" aria-hidden="true">' + esc(l.id) + '</span><span class="r" aria-hidden="true">' + esc(l.romanization || '') + '</span></button>'
          }).join('') +
        '</nav>'
      : ''
    var stripMeter = sel
      ? '<span class="strip-meter" aria-hidden="true"><i style="width:' + ((pos + 1) / seq.length * 100).toFixed(2) + '%"></i></span>'
      : ''
    var letterNav = sel
      ? '<div class="letternav" data-swap>' +
          '<button type="button" class="lnav-arrow" data-action="letter" data-letter="' + esc(prevL.id) + '" data-dir="prev" aria-label="上一个字母 ' + esc(prevL.id) + '"><span aria-hidden="true">←</span></button>' +
          letterStrip +
          stripMeter +
          '<button type="button" class="lnav-arrow" data-action="letter" data-letter="' + esc(nextL.id) + '" data-dir="next" aria-label="下一个字母 ' + esc(nextL.id) + '"><span aria-hidden="true">→</span></button>' +
        '</div>'
      : ''
    var handoff = sel && pos === seq.length - 1
      ? '<div class="kind-handoff"><span>' + (sel.kind === 'consonant' ? '辅音 19 个看完了' : '元音 21 个看完了') + '</span>' +
          '<button type="button" class="chip" data-action="letter-kind" data-kind="' + (sel.kind === 'consonant' ? 'vowel' : 'consonant') + '">' +
            '接着看' + (sel.kind === 'consonant' ? '元音' : '辅音') + ' <b class="korean">' + esc(letterSequence(sel.kind === 'consonant' ? 'vowel' : 'consonant')[0].id) + '</b> <span aria-hidden="true">→</span></button></div>'
      : ''
    var letterPager = sel
      ? '<div class="letterpager" data-swap>' +
          '<button type="button" class="pager-btn prev" data-action="letter" data-letter="' + esc(prevL.id) + '" data-dir="prev" aria-label="上一个字母 ' + esc(prevL.id) + '">' +
            '<span class="pager-dir" aria-hidden="true">←</span>' +
            '<span class="pager-copy"><b class="pager-glyph korean" aria-hidden="true">' + esc(prevL.id) + '</b><span class="pager-lbl">上一个</span></span>' +
          '</button>' +
          '<div class="pager-mid"><b>第 ' + (pos + 1) + ' / ' + seq.length + '</b><span class="tiny muted">' + (pos === seq.length - 1 ? '下一个回到 ' + esc(nextL.id) : '还剩 ' + (seq.length - pos - 1) + ' 个') + '</span></div>' +
          '<button type="button" class="pager-btn next" data-action="letter" data-letter="' + esc(nextL.id) + '" data-dir="next" aria-label="下一个字母 ' + esc(nextL.id) + '">' +
            '<span class="pager-copy"><b class="pager-glyph korean" aria-hidden="true">' + esc(nextL.id) + '</b><span class="pager-lbl">下一个</span></span>' +
            '<span class="pager-dir" aria-hidden="true">→</span>' +
          '</button>' +
        '</div>' +
        handoff +
        '<div class="pager-foot"><button type="button" class="btn ghost small" data-action="app-back" data-back-target="letters">← 回到字母表</button>' +
          '<div class="pager-actions">' +
            '<button type="button" class="btn ghost small" data-action="letter-playall">▶ 连播 ' + seq.length + '</button>' +
            '<button type="button" class="btn ghost small" data-action="letter-kind" data-kind="' + (sel.kind === 'consonant' ? 'vowel' : 'consonant') + '">' + (sel.kind === 'consonant' ? '看元音' : '看辅音') + '</button>' +
            '<span class="tiny muted">' + esc(CLASS_ZH[sel.class] || sel.class) + ' · 第 ' + (pos + 1) + ' 个</span>' +
          '</div></div>'
      : ''
    var detail = ''
    if (invalid) {
      detail = '<section class="soft empty-state"><h2>没有这个字母</h2><p class="muted">链接里的字母不在 40 音表里，已显示全部。</p><button class="btn small" data-nav="letters">看全部字母</button></section>'
    } else if (sel) {
      detail = '<section class="soft letter-detail" id="letterDetail" data-swap aria-labelledby="letterDetailTitle">' +
        '<h2 class="sr-only" id="letterDetailTitle">发音与例词</h2>' +
        '<div class="between"><button type="button" class="big korean big-letter" data-letter-audio="' + esc(sel.id) + '" data-voice="A" aria-label="播放字母 ' + esc(sel.id) + ' 的发音">' + esc(sel.id) + '</button>' +
          '<div class="example-chips" style="margin:0">' +
            '<button class="chip" data-letter-audio="' + esc(sel.id) + '" data-voice="A" aria-label="播放字母 A 女声">♪ A<span class="vlabel"> 女声</span></button>' +
            (C.audioBMap && C.audioBMap[sel.id] ? '<button class="chip" data-letter-audio="' + esc(sel.id) + '" data-voice="B" aria-label="播放字母 B 男声">♪ B<span class="vlabel"> 男声</span></button>' : '') +
          '</div></div>' +
        '<div class="letter-hint">点字母听音</div>' +
        '<div class="meta"><span class="chip">' + (sel.kind === 'consonant' ? '辅音' : '元音') + '</span>' +
          '<span class="chip">' + esc(CLASS_ZH[sel.class] || sel.class) + '</span>' +
          '<span class="chip">第 ' + (pos + 1) + ' / ' + seq.length + '</span>' +
          '<span class="chip">罗马字 ' + esc(sel.romanization || '-') + '</span>' +
          (sel.final_sound ? '<span class="chip">代表音 ' + esc(sel.final_sound) + '</span>' : '') +
          '<span class="chip">' + esc(sel.stroke_count) + ' 画</span></div>' +
        '<div class="formula" style="margin-top:var(--sp-3)"><b>口型 / 舌位：</b>' + esc(sel.articulation || '待补') + '</div>' +
        memCard +
        '<div class="mouth-card">' +
          '<div class="between"><h3>侧面口型</h3><span class="tiny muted">线条示意 · 不是解剖图</span></div>' +
          mouthSVG(sel) +
        '</div>' +
        '<div class="trace-card">' +
          '<div class="between"><h3>描红</h3><span class="trace-head-tools">' +
            '<button type="button" class="btn ghost small" data-action="trace-grade">判分</button>' +
            '<button type="button" class="btn ghost small" data-action="trace-clear">清空</button>' +
          '</span></div>' +
          '<div class="trace-pad" id="tracePad" data-letter="' + esc(sel.id) + '">' +
            '<span class="trace-ghost korean" aria-hidden="true">' + esc(sel.id) + '</span>' +
            '<canvas id="traceCanvas" aria-label="描红画布，在浅色字形上描一遍，抬手或停笔即评分"></canvas>' +
          '</div>' +
          '<div class="trace-foot">' + traceScoreHTML(null) +
            '<span class="trace-tools">' +
              '<button type="button" class="btn ghost small" data-action="trace-replay">看回放</button>' +
              '<button type="button" class="btn ghost small" data-action="trace-guide">隐藏外框</button>' +
            '</span></div>' +
          '<div class="trace-bestline"><span class="tiny muted">抬手或停笔 1.2 秒自动判分（覆盖率 + 越界率）· 不保存笔迹</span>' +
            '<span class="tiny muted" id="traceBest">' + (state.letters.traceBest[sel.id] ? '最佳 ' + state.letters.traceBest[sel.id] + '%' : '') + '</span></div>' +
        '</div>' +
        '<div class="example-chips">' + (sel.examples || []).map(function (w) {
          return '<button class="chip" data-say="' + esc(w) + '">' + esc(w) + ' ♪</button>'
        }).join('') + '</div>' +
        wordSetHTML +
        '<div class="footer-note">A/B 为两条' + (sel.audio_source === 'tts' ? '离线合成音轨，A 女声、B 男声，读音相同；真人录音尚未替换。' : '音轨：A 为真人录音（读字母名），B 为离线合成男声；读音相同、音色不同。') + '描红只做重合度评分，笔顺数字为教学常用值、逐笔路径待逐字复核；字母条长按可先听一句再决定进不进。</div>' +
        letterPager +
        '</section>'
    }

    var lastL = !selected && state.ui.lastLetter
      ? C.letters.filter(function (l) { return l.id === state.ui.lastLetter })[0]
      : null
    var mastery = letterMastery()
    var resumeRow = lastL
      ? '<div class="resume-row"><span class="tiny muted">上次看到</span>' +
          '<button type="button" class="chip" data-action="letter" data-letter="' + esc(lastL.id) + '">' +
            '<span class="korean">' + esc(lastL.id) + '</span> · ' + esc(lastL.romanization || '') + ' <span aria-hidden="true">继续 →</span></button>' +
          '<span class="tiny muted">·已看 ' + mastery.seen + ' / ' + mastery.total + (mastery.avgTrace ? ' · 描红均分 ' + mastery.avgTrace + '%' : '') + '</span></div>'
      : (mastery.seen
        ? '<div class="resume-row"><span class="tiny muted">40 音已看 ' + mastery.seen + ' / ' + mastery.total + (mastery.avgTrace ? ' · 描红均分 ' + mastery.avgTrace + '%' : '') + '</span></div>'
        : '')

    return '<div class="page">' +
      pageHead({
        back: selected ? '字母表' : '',
        eyebrow: 'Hangul · 40 音',
        title: sel ? '字母 ' + sel.id : '字母表',
        desc: sel ? '点字母听音。上一个 / 下一个可连续看，首尾相接；手机左右滑、桌面 ← → 也能换。' : '先认字形，再记发音：松音 5、紧音 5、送气音 5、鼻音 / 流音 4。点开一个字母看口诀、字形联想与一音五词。'
      }) +
      (sel ? letterNav : '') +
      (sel || invalid ? detail :
        ('<div class="segmented">' +
          '<button type="button" class="' + (tab === 'consonant' ? 'on' : '') + '" data-action="letter-tab" data-kind="consonant" aria-pressed="' + (tab === 'consonant' ? 'true' : 'false') + '">辅音 19</button>' +
          '<button type="button" class="' + (tab === 'vowel' ? 'on' : '') + '" data-action="letter-tab" data-kind="vowel" aria-pressed="' + (tab === 'vowel' ? 'true' : 'false') + '">元音 21</button>' +
        '</div>' +
        resumeRow +
        '<div class="letter-groups" data-swap>' + grid + '</div>' +
        '<div class="method-inline"><span class="small muted">40 音看过一轮后，去方法课练「三支施工队 + 三关自测」。</span><button type="button" class="btn ghost small" data-nav="method/sound">去方法课 · 发音 →</button></div>' +
        '<p class="footer-note">按发音分四组记：松音 5、紧音 5、送气音 5、鼻音 / 流音 4。口诀只用来记单个字母；拼成音节、进到词和句子里，一律读韩文原字，不要用汉字标音。</p>')) +
      '</div>'
  }

  /* ---------- 拼块 / 软键盘 / 盲拼 ---------- */
  function spellKeys(kind, list, selected, emptyLabel) {
    return list.map(function (j) {
      return '<button class="chip' + (selected === j ? ' on' : '') + '" data-action="spell-jamo" data-kind="' + kind + '" data-jamo="' + esc(j) + '">' +
        (j ? esc(j) : esc(emptyLabel || '无')) + '</button>'
    }).join('')
  }

  function startSpellQuiz() {
    var items = shuffle(SPELL_WORDS).slice(0, 10)
    spellQuiz = { items: items, idx: 0, marks: [], done: false, feedback: null, result: null }
    state.spell.out = ''
    save()
    goRoute('spell', null, { returnTo: null })
  }

  function spellSubmit() {
    if (!spellQuiz || spellQuiz.done || spellQuiz.feedback) return
    var q = spellQuiz.items[spellQuiz.idx]
    if (!q) return
    var typed = String(state.spell.out || '').replace(/\s/g, '')
    if (!typed) { toast('先用软键盘拼一个音节'); return }
    spellQuiz.feedback = { typed: typed, ok: typed === q.kr, answer: q.kr }
    render()
  }

  function spellNext() {
    if (!spellQuiz || spellQuiz.done) return
    var q = spellQuiz.items[spellQuiz.idx]
    var fb = spellQuiz.feedback
    if (!q || !fb) return
    spellQuiz.marks.push({ answer: q.kr, zh: q.zh, typed: fb.typed, ok: fb.ok })
    spellQuiz.feedback = null
    spellQuiz.idx++
    state.spell.out = ''
    if (spellQuiz.idx >= spellQuiz.items.length) {
      var correct = spellQuiz.marks.filter(function (m) { return m.ok }).length
      spellQuiz.result = {
        at: new Date().toISOString(), day: dayIndex(), total: spellQuiz.marks.length,
        correct: correct, accuracy: spellQuiz.marks.length ? Math.round(correct / spellQuiz.marks.length * 100) : 0,
        marks: spellQuiz.marks.slice()
      }
      spellQuiz.done = true
      state.spell.runs = (state.spell.runs || []).concat([spellQuiz.result]).slice(-12)
      state.spell.last = spellQuiz.result
    }
    save()
    render()
  }

  function spellView() {
    var st = state.spell
    var block = composeSyllable(st.cho, st.jung, st.jong)
    var rep = composeSyllable(st.cho, st.jung, repJong(st.jong))
    var finalChanged = !!st.jong && repJong(st.jong) !== st.jong
    var out = String(st.out || '')

    var generator =
      '<section class="soft" >' +
        '<div class="between"><h2>拼块生成器</h2><span class="chip">초성 + 중성 + 종성</span></div>' +
        '<div class="between" style="margin-top:var(--sp-3);align-items:flex-end">' +
          '<div class="big korean" style="font-size:64px;line-height:1">' + (block || '—') + '</div>' +
          '<div class="small" style="text-align:right">' +
            '<div>写法 <span class="k korean">' + esc(block || '—') + '</span></div>' +
            '<div class="muted">实际读音 <span class="k korean">' + esc(rep || '—') + '</span>' + (finalChanged ? '（终声 ' + esc(st.jong) + ' → ' + esc(repJong(st.jong)) + '）' : '') + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="tiny muted" style="margin-top:var(--sp-3)">初声 19</div>' +
        '<div class="spell-row">' + spellKeys('cho', JAMO_CHO, st.cho) + '</div>' +
        '<div class="tiny muted">中声 21</div>' +
        '<div class="spell-row">' + spellKeys('jung', JAMO_JUNG, st.jung) + '</div>' +
        '<div class="tiny muted">终声 27 + 无</div>' +
        '<div class="spell-row">' + spellKeys('jong', JAMO_JONG, st.jong, '无') + '</div>' +
        (block ? '<div style="margin-top:var(--sp-2)"><button class="btn small" data-say="' + esc(block) + '">♪ 听拼块</button></div>' : '') +
      '</section>'

    var keyboard =
      '<section class="soft" style="margin-top:var(--sp-4)">' +
        '<div class="between"><h2>软键盘输出</h2><span class="chip">' + out.replace(/\s/g, '').length + ' 个音节</span></div>' +
        '<div class="formula korean" style="font-size:26px;min-height:44px">' + (out ? esc(out) : '<span class="muted" style="font-family:inherit;font-size:14px">点上面的字母，再按下面的「＋ 加入音节」</span>') + '</div>' +
        '<div class="btnrow" style="margin-top:var(--sp-3)">' +
          '<button class="btn small primary" data-action="spell-commit">＋ 加入音节</button>' +
          '<button class="btn small ghost" data-action="spell-space">空格</button>' +
          '<button class="btn small ghost" data-action="spell-back">⌫ 回退</button>' +
          '<button class="btn small ghost" data-action="spell-clear">清空输出</button>' +
        '</div>' +
        '<p class="tiny muted" style="margin-top:var(--sp-2)">先选初声、中声、终声，预览会实时合成一个韩文音节；按「＋ 加入音节」才写入输出。桌面和手机都不依赖系统韩语输入法。</p>' +
      '</section>'

    var blind = ''
    if (!spellQuiz) {
      blind = '<section class="soft" style="margin-top:var(--sp-4)">' +
        '<div class="between"><h2>盲拼听写</h2><span class="chip">' + SPELL_WORDS.length + ' 个例词</span></div>' +
        '<p class="small muted" style="margin:8px 0 12px">听一个词的读音，用上面的软键盘拼出它的写法。10 题，提交后判分；错题会列出正确写法。不看原文，先听再拼。</p>' +
        '<button class="btn primary" style="width:100%" data-action="spell-quiz-start">开始 10 题</button>' +
      '</section>'
    } else if (spellQuiz.done) {
      var r = spellQuiz.result || { correct: 0, total: 10, accuracy: 0, marks: [] }
      var wrong = (r.marks || []).filter(function (m) { return !m.ok })
      blind = '<section class="soft" style="margin-top:var(--sp-4)">' +
        '<h2>盲拼结果</h2>' +
        '<div class="statgrid" style="margin-top:var(--sp-3)">' +
          '<div class="stat"><div class="n">' + r.accuracy + '%</div><div class="k">正确率</div></div>' +
          '<div class="stat"><div class="n">' + r.correct + '/' + r.total + '</div><div class="k">拼对</div></div>' +
        '</div>' +
        (wrong.length ? '<h3 style="margin-top:var(--sp-4)">错题</h3>' + wrong.map(function (m) {
          return '<div class="phono-error"><span class="k korean">' + esc(m.answer) + '</span><span>你拼 ' + esc(m.typed || '—') + ' · ' + esc(m.zh || '') + '</span></div>'
        }).join('') : '<p class="small muted" style="margin-top:var(--sp-3)">全对，没有错题。</p>') +
        '<div class="row wrap" style="margin-top:var(--sp-4)"><button class="btn primary" data-action="spell-quiz-start">再测 10 题</button>' +
        '<button class="btn ghost" data-nav="letters">回字母表</button></div>' +
      '</section>'
    } else {
      var q = spellQuiz.items[spellQuiz.idx]
      var fb = spellQuiz.feedback
      blind = '<section class="soft" style="margin-top:var(--sp-4)">' +
        '<div class="between"><h2>盲拼听写</h2><span class="chip">' + (spellQuiz.idx + 1) + ' / ' + spellQuiz.items.length + '</span></div>' +
        (q ? '<p class="small muted" style="margin:8px 0 12px">先按「再听一遍」，然后拼出你听到的词。题目不显示韩文。</p>' +
          '<button class="btn" data-say="' + esc(q.pronounced) + '">♪ 再听一遍</button>' +
          '<div class="formula korean" style="margin-top:var(--sp-3);font-size:24px">' + (out ? esc(out) : '（还没拼）') + '</div>' +
          (fb
            ? '<div class="phono-error feedback-choice ' + (fb.ok ? 'ok' : 'bad') + '" style="margin-top:var(--sp-3)"><span class="k korean">' + (fb.ok ? '✓ ' : '✗ ') + esc(fb.answer) + '</span><span>' + (fb.ok ? '拼对了' : '你拼的是 ' + esc(fb.typed)) + '</span></div>' +
              '<button class="btn primary" style="margin-top:var(--sp-3)" data-action="spell-next">' + (spellQuiz.idx + 1 >= spellQuiz.items.length ? '看结果' : '下一题') + '</button>'
            : '<button class="btn primary" style="margin-top:var(--sp-3)" data-action="spell-submit">提交这一题</button>') +
          '<button class="btn ghost" style="margin-top:var(--sp-2)" data-action="spell-quiz-start">重新开始</button>'
          : '') +
      '</section>'
    }

    return '<div class="page">' +
      pageHead({
        back: '今日',
        eyebrow: 'Hangul · 拼块 / 盲拼',
        title: '拼块与盲拼',
        desc: '三种初声中声终声实时合成音节；内置软键盘不依赖系统韩语输入法。盲拼题只听音、不看原文。'
      }) +
      generator + keyboard + blind +
      '<div class="footer-note">拼块合成使用 Unicode 한글 音节公式；终声不是代表音时，会同时显示实际读音。盲拼题来自音变例词（已有离线音频），判分只比写法。</div>' +
      '</div>'
  }

  /* ---------- 36 句型 ---------- */
  function patternPracticeCount(id) {
    return Object.keys(state.grammar.practiced || {}).filter(function (k) {
      return k.indexOf(id + ':') === 0
    }).length
  }

  function startGrammarQuiz(all) {
    var patterns = C.grammar.patterns
    var pool = all ? patterns : shuffle(patterns).slice(0, 20)
    var items = pool.map(function (p) {
      var ex = (p.examples || [])[0]
      if (!ex) return null
      var pool = shuffle(patterns.filter(function (x) {
        return x.id !== p.id && (x.examples || [])[0]
      })).slice(0, 2).map(function (x) { return x.examples[0].kr })
      return {
        id: p.id, pattern: p.pattern, zh: ex.zh, answer: ex.kr,
        options: shuffle([ex.kr].concat(pool))
      }
    }).filter(Boolean)
    grammarQuiz = { items: items, all: !!all, idx: 0, marks: [], done: false, result: null, feedback: null }
    goRoute('grammar', 'quiz', { returnTo: null })
  }

  function grammarQuizAnswer(choice) {
    if (!grammarQuiz || grammarQuiz.done || grammarQuiz.feedback) return
    var q = grammarQuiz.items[grammarQuiz.idx]
    if (!q) return
    grammarQuiz.feedback = { choice: choice, ok: choice === q.answer }
    if (choice !== q.answer) recordMistake('grammar', { id: q.id, target: q.pattern, prompt: q.zh, answer: q.answer, choice: choice, zh: q.zh }, choice)
    render()
  }

  function grammarQuizNext() {
    if (!grammarQuiz || grammarQuiz.done) return
    var q = grammarQuiz.items[grammarQuiz.idx]
    var fb = grammarQuiz.feedback
    if (!q || !fb) return
    grammarQuiz.marks.push({ id: q.id, pattern: q.pattern, zh: q.zh, answer: q.answer, choice: fb.choice, ok: fb.ok })
    grammarQuiz.feedback = null
    grammarQuiz.idx++
    if (grammarQuiz.idx >= grammarQuiz.items.length) {
      var correct = grammarQuiz.marks.filter(function (m) { return m.ok }).length
      grammarQuiz.result = {
        at: new Date().toISOString(), day: dayIndex(), total: grammarQuiz.marks.length,
        correct: correct, accuracy: grammarQuiz.marks.length ? Math.round(correct / grammarQuiz.marks.length * 100) : 0,
        marks: grammarQuiz.marks.slice()
      }
      grammarQuiz.done = true
      state.grammar.quizRuns = (state.grammar.quizRuns || []).concat([grammarQuiz.result]).slice(-12)
      state.grammar.quizLast = grammarQuiz.result
      save()
    }
    render()
  }

  function grammarQuizView() {
    if (!grammarQuiz) {
      return '<div class="page">' +
        pageHead({
          back: PATTERN_COUNT + ' 句型',
          eyebrow: 'Grammar quiz · 20 items',
          title: '句意配对',
          desc: '看中文，从 3 句韩语里选出意思正确的一句。默认随机 20 题，也可从句型页启动全量 ' + PATTERN_COUNT + ' 题；自动判分，补上「口头自评」看不到的漏洞。'
        }) +
        '<section class="soft">' +
          '<button class="btn primary" style="width:100%" data-action="grammar-quiz-start">开始 20 题</button>' +
        '</section>' +
        '<p class="footer-note">答完写进本机历史，不覆盖句型替换的自评记录。</p>' +
        '</div>'
    }
    if (grammarQuiz.done && grammarQuiz.result) {
      var r = grammarQuiz.result
      var wrong = r.marks.filter(function (m) { return !m.ok })
      var rows = r.marks.map(function (m, i) {
        return '<div class="check-row"><span class="n">' + (i + 1) + '</span>' +
          '<span class="k korean">' + esc(m.answer) + '</span>' +
          '<span class="' + (m.ok ? 'ok' : 'bad') + '">' + (m.ok ? '对' : '错') + '</span>' +
          '<span class="tiny muted">' + esc(m.pattern) + '</span></div>'
      }).join('')
      return '<div class="page">' +
        pageHead({
          back: PATTERN_COUNT + ' 句型',
          eyebrow: 'Grammar result · D' + r.day,
          title: r.accuracy + '% 正确',
          desc: r.correct + '/' + r.total + ' 句配对正确'
        }) +
        '<section class="soft"><h2>错题</h2>' +
          (wrong.length ? wrong.map(function (m) {
            return '<div class="phono-error"><span class="k korean">' + esc(m.answer) + '</span><span>' +
              esc(m.pattern) + ' · ' + esc(m.zh) + '</span></div>'
          }).join('') : '<p class="small muted">全对。</p>') +
        '</section>' +
        '<section class="soft" style="margin-top:var(--sp-3)"><h2>逐题</h2><div class="check-list scroll-thin">' + rows + '</div></section>' +
        '<div class="actions"><button class="btn primary" data-action="grammar-quiz-start"' + (grammarQuiz.all ? ' data-all="1"' : '') + '>再测一次</button></div>' +
        '</div>'
    }
    var q = grammarQuiz.items[grammarQuiz.idx]
    var fb = grammarQuiz.feedback
    var opts = q.options.map(function (o) {
      var cls = 'btn small'
      if (fb) {
        if (o === q.answer) cls += ' is-correct'
        else if (o === fb.choice) cls += ' is-wrong'
        else cls += ' is-dim'
      } else cls += ' ghost'
      return '<button class="' + cls + '" style="width:100%;text-align:left;margin-top:var(--sp-2)" data-action="grammar-quiz-answer" data-value="' + esc(o) + '"' +
        (fb ? ' disabled' : '') + '>' + esc(o) + '</button>'
    }).join('')
    return '<div class="page">' +
      pageHead({
        back: PATTERN_COUNT + ' 句型',
        eyebrow: 'Grammar quiz · ' + grammarQuiz.items.length + ' items',
        title: '句意配对',
        desc: '每题只判一次；答完立刻看正确答案。'
      }) +
      '<div class="sessionbar"><span>' + (grammarQuiz.idx + 1) + ' / ' + grammarQuiz.items.length + '</span>' +
        '<div class="bar"><i style="width:' + fillWidth(Math.round(grammarQuiz.idx / grammarQuiz.items.length * 100)) + '"></i></div>' +
        '<span>D' + dayIndex() + '</span></div>' +
      '<section class="card flash"><div class="meta"><span class="chip">看中文选韩语</span><span class="chip">' + esc(q.pattern) + '</span></div>' +
        '<div class="front"><div class="prompt" style="font-size:20px">' + esc(q.zh) + '</div>' +
        '<div class="hint">哪一句韩语的意思正确？</div></div>' +
        '<div style="margin-top:var(--sp-3)">' + opts + '</div>' +
        (fb ? '<div class="practice-box feedback ' + (fb.ok ? 'ok' : 'bad') + '" style="margin-top:var(--sp-3);padding:12px">' +
          '<div class="' + (fb.ok ? 'ok' : 'bad') + '"><b>' + (fb.ok ? '回答正确' : '应选：' + esc(q.answer)) + '</b></div>' +
          (!fb.ok ? '<p class="tiny" style="margin:8px 0 0">这是「' + esc(q.pattern) + '」句型；中文「' + esc(q.zh) + '」对应的语序和助词别换。把整句跟读一遍再下一题。</p>' : '') +
          '<button class="btn primary small" style="margin-top:var(--sp-2)" data-action="grammar-quiz-next">下一题</button></div>' : '') +
      '</section>' +
      '</div>'
  }

  function grammarView(selected) {
    if (selected === 'quiz') return grammarQuizView()
    var patterns = C.grammar.patterns
    var p = patterns.filter(function (x) { return x.id === selected })[0] || patterns[0]
    var picked = grammarPick && grammarPick.pattern === p.id ? grammarPick.word : null
    var done = patternPracticeCount(p.id)
    var totalDone = Object.keys(state.grammar.practiced || {}).length
    var quizLast = state.grammar.quizLast

    var list = patterns.map(function (x) {
      var n = patternPracticeCount(x.id)
      return '<button class="chip' + (x.id === p.id ? ' on' : '') + '" data-action="grammar-pattern" data-pattern="' + esc(x.id) + '">' +
        '<span class="korean">' + esc(x.pattern) + '</span><span class="tiny">D' + x.day + (n ? ' · ' + n + '/3' : '') + '</span></button>'
    }).join('')

    var examples = (p.examples || []).map(function (ex, i) {
      return '<li><span class="tiny muted">' + (i + 1) + '</span><span class="k korean">' + esc(ex.kr) + '</span>' +
        '<span class="z">' + esc(ex.zh) + '</span>' +
        '<span class="row tight"><button type="button" class="chip" data-nav="' + esc(decodeHref(ex.kr, ex.zh, p.pattern, { k: 'grammar', id: p.id, i: i })) + '">拆读</button>' +
        '<button class="icon-btn" data-say="' + esc(ex.kr) + '" aria-label="播放">♪</button></span></li>'
    }).join('')

    var subs = (p.substitutions || []).map(function (w) {
      var key = p.id + ':' + w
      return '<button class="chip' + (state.grammar.practiced[key] ? ' on' : '') + '" data-action="grammar-pick" data-pattern="' + esc(p.id) + '" data-word="' + esc(w) + '" aria-pressed="' + (state.grammar.practiced[key] ? 'true' : 'false') + '">' + esc(w) + '</button>'
    }).join('')

    var practice = picked
      ? '<div class="practice-box">' +
          '<div class="eyebrow">替换练习 · 自评</div>' +
          '<div class="practice-line">把 <b class="korean">' + esc(picked) + '</b> 套进公式，完整说一句。</div>' +
          '<div class="formula">' + esc(p.formula) + '</div>' +
          '<div class="row wrap" style="margin-top:var(--sp-3)">' +
            '<button class="btn small primary" data-action="grammar-mark" data-pattern="' + esc(p.id) + '" data-word="' + esc(picked) + '" data-ok="1">说对了</button>' +
            '<button class="btn small ghost" data-action="grammar-mark" data-pattern="' + esc(p.id) + '" data-word="' + esc(picked) + '" data-ok="0">还不熟</button>' +
          '</div>' +
          '<p class="tiny muted" style="margin-top:var(--sp-2)">不自动判分：先按公式口头替换，再点自评。「说对了」记正确，「还不熟」记错误；已练次数只表示碰过。</p>' +
        '</div>'
      : '<p class="small muted" style="margin-top:var(--sp-3)">点上面一个替换词，开始 3 次口头替换。先做「按公式换词」，不做自由造句。</p>'

    var registerHTML = ''
    if (p.register) {
      var regRows = [
        { key: 'formal', tag: '正式 · 합니다체' },
        { key: 'polite', tag: '礼貌 · 해요체' },
        { key: 'casual', tag: '半语 · 반말' }
      ].map(function (row) {
        var kr = p.register[row.key] || ''
        return '<div class="register-row ' + row.key + '">' +
          '<span class="register-tag">' + row.tag + '</span>' +
          '<span class="register-kr korean">' + esc(kr) + '</span>' +
          '<span class="row tight"><button type="button" class="chip" data-nav="' + esc(decodeHref(kr, p.register.note || p.zh, p.pattern + ' · ' + row.tag)) + '">拆读</button>' +
          '<button class="icon-btn" data-say="' + esc(kr) + '" aria-label="播放' + row.tag + '">♪</button></span>' +
        '</div>'
      }).join('')
      registerHTML = '<h3 style="margin-top:var(--sp-4)">语体三档</h3>' +
        '<div class="register-grid">' + regRows + '</div>' +
        (p.register.note ? '<p class="tiny muted" style="margin-top:var(--sp-2)">' + esc(p.register.note) + '</p>' : '') +
        '<p class="tiny muted" style="margin-top:var(--sp-2)">正式体用于书面、广播、致辞；礼貌体是日常对陌生人或长辈的默认说法；半语只对亲密朋友或晚辈。通常只换句尾，助词和连接词尾不变。</p>'
    }

    return '<div class="page">' +
      pageHead({
        back: '今日',
        eyebrow: 'Grammar · ' + PATTERN_COUNT + ' patterns',
        title: PATTERN_COUNT + ' 句型',
        desc: '每个句型 5 个例句 + 3 个替换槽。先看懂公式，再点替换词口头造句；进度见右上。',
        right: '<span class="chip">已练 ' + totalDone + '/' + (patterns.length * 3) + '</span>'
      }) +
      '<section class="soft">' +
        '<div class="between"><div><div class="eyebrow">Grammar quiz</div><h2 style="margin-top:var(--sp-1)">句意配对</h2></div>' +
          '<span class="chip">' + (quizLast ? '最近 ' + quizLast.accuracy + '%' : '未测') + '</span></div>' +
        '<p class="small muted" style="margin:8px 0 0">默认随机 20 题；全量模式 ' + PATTERN_COUNT + ' 题，一轮覆盖所有句型。自动判分，不覆盖替换自评。</p>' +
        '<div class="row wrap" style="margin-top:var(--sp-3)"><button class="btn primary small" data-action="grammar-quiz-start">开始 20 题</button>' +
        '<button class="btn ghost small" data-action="grammar-quiz-start" data-all="1">全量 ' + PATTERN_COUNT + ' 题</button></div>' +
      '</section>' +
      '<div class="scenechips pattern-strip">' + list + '</div>' +
      '<p class="tiny muted" style="margin:8px 0 0">左右滑动看全部 ' + patterns.length + ' 个句型</p>' +
      '<section class="soft" style="margin-top:var(--sp-4)">' +
        '<div class="between"><div>' +
          '<div class="eyebrow">D' + p.day + ' · ' + esc(p.function) + '</div>' +
          '<h2 class="korean" style="margin-top:var(--sp-1)">' + esc(p.pattern) + '</h2>' +
          '<div class="muted">' + esc(p.zh) + '</div>' +
        '</div><span class="chip">已练 ' + done + '/3</span></div>' +
        '<div class="formula">' + esc(p.formula) + '</div>' +
        registerHTML +
        '<h3 style="margin-top:var(--sp-4)">替换槽</h3>' +
        '<div class="example-chips">' + subs + '</div>' +
        practice +
        '<h3 style="margin-top:var(--sp-4)">5 个例句</h3>' +
        '<ul class="examples grammar-examples">' + examples + '</ul>' +
      '</section>' +
      '<div class="method-inline"><span class="small muted">方法课用 8 个动词演示「包装纸 -다」，再用 6 道题分清 은/는、이/가、을/를。</span><button type="button" class="btn ghost small" data-nav="method/sentence">去方法课 · 造句 →</button></div>' +
      '<div class="footer-note">替换词来自本机内置的句型替换表；动词给的是词典形，练的时候要按公式变形，不是原样照读。</div>' +
      '</div>'
  }

  /* ---------- 音变 ---------- */
  function phonoOptions(item, mode) {
    if (mode === 'final') {
      return shuffle(FINAL_ITEMS.map(function (f) { return f.label }))
    }
    var rule = C.phonology.rules.filter(function (r) { return r.id === item.rule })[0]
    var pool = (rule && rule.examples || [])
    if (mode === 'listen') {
      return shuffle([item.written].concat(pool.map(function (e) { return e.written })
        .filter(function (w) { return w !== item.written }).slice(0, 2)))
    }
    return shuffle([item.pronounced].concat(pool.map(function (e) { return e.pronounced })
      .filter(function (p) { return p !== item.pronounced }).slice(0, 2)))
  }

  function startPhonoQuiz(mode) {
    var modeValue = mode === 'listen' ? 'listen' : mode === 'final' ? 'final' : 'read'
    var source = modeValue === 'final' ? FINAL_ITEMS : PHONO_ITEMS
    phonoQuiz = {
      mode: modeValue,
      items: shuffle(source).map(function (q) {
        var copy = modeValue === 'final'
          ? {
              final: q.final, letter: q.letter, sound: q.sound, family: q.family,
              ruleName: q.title, written: q.written, pronounced: q.written, zh: q.zh, label: q.label
            }
          : { rule: q.rule, ruleName: q.ruleName, written: q.written, pronounced: q.pronounced, zh: q.zh }
        copy.options = phonoOptions(copy, modeValue)
        return copy
      }),
      idx: 0,
      marks: [],
      done: false,
      result: null
    }
    phonoAutoKey = ''
    render()
  }

  function finishPhonoQuiz() {
    var marks = phonoQuiz.marks
    var correct = marks.filter(function (m) { return m.ok }).length
    var errors = marks.filter(function (m) { return !m.ok }).map(function (m) {
      return { written: m.written, pronounced: m.pronounced, choice: m.choice, expected: m.expected, zh: m.zh, rule: m.ruleName }
    })
    var result = {
      at: new Date().toISOString(), day: dayIndex(), mode: phonoQuiz.mode,
      total: marks.length, correct: correct,
      accuracy: marks.length ? Math.round(correct / marks.length * 100) : 0,
      errors: errors
    }
    phonoQuiz.result = result
    phonoQuiz.done = true
    if (phonoQuiz.mode === 'listen') {
      state.phonology.listenRuns = (state.phonology.listenRuns || []).concat([result]).slice(-12)
      state.phonology.listenLast = result
    } else if (phonoQuiz.mode === 'final') {
      state.phonology.finalRuns = (state.phonology.finalRuns || []).concat([result]).slice(-12)
      state.phonology.finalLast = result
    } else {
      state.phonology.runs = (state.phonology.runs || []).concat([result]).slice(-12)
      state.phonology.last = result
    }
    save()
  }

  function phonoAnswer(choice) {
    if (!phonoQuiz || phonoQuiz.done) return
    var q = phonoQuiz.items[phonoQuiz.idx]
    var expected = phonoQuiz.mode === 'final' ? q.label : phonoQuiz.mode === 'listen' ? q.written : q.pronounced
    var ok = choice === expected
    if (!ok) {
      recordMistake('phono-' + phonoQuiz.mode, {
        id: q.written, target: q.written, prompt: q.zh, answer: expected, choice: choice, zh: q.zh, audio: q.pronounced || q.written
      }, choice)
    }
    phonoQuiz.marks.push({
      written: q.written, pronounced: q.pronounced, choice: choice,
      zh: q.zh, rule: q.ruleName,
      expected: expected,
      ok: ok
    })
    phonoQuiz.idx++
    if (phonoQuiz.idx >= phonoQuiz.items.length) finishPhonoQuiz()
    render()
  }

  function phonologyView(selected) {
    if (phonoQuiz) {
      if (phonoQuiz.done && phonoQuiz.result) {
        var r = phonoQuiz.result
        var isListen = r.mode === 'listen'
        var isFinal = r.mode === 'final'
        var errRows = r.errors.map(function (e) {
          var expected = isFinal ? e.expected : isListen ? e.written : e.pronounced
          return '<div class="phono-error"><span class="k korean">' + esc(e.written) + '</span>' +
            '<span>' + (isFinal ? '应选 ' : isListen ? '应选 ' : '应读 ') + '<b>' + esc(expected) + '</b> · 你选 ' + esc(e.choice) + '</span>' +
            '<span class="tiny muted">' + esc(e.rule) + '</span></div>'
        }).join('')
        return '<div class="page">' +
          pageHead({
            back: '音变规则',
            eyebrow: 'Phonology ' + (isFinal ? 'final sounds' : isListen ? 'listening' : 'reading') + ' · ' + r.total,
            title: r.accuracy + '% 正确',
            desc: r.total + (isFinal ? ' 个代表音中 ' : ' 例中 ') + r.correct + (isFinal ? ' 个选对。' : ' 例选对。') +
              (isFinal ? '本轮是词 → 收音；错题会列出正确类别。' : isListen ? '本轮是听音选写法；错题会列出正确拼写。' : '本轮是看写法选读音；错题会列出应读形式。')
          }) +
          '<section class="soft">' +
            '<h2>错题</h2>' +
            (errRows || '<p class="small muted" style="margin-top:var(--sp-2)">全对，没有错题。</p>') +
          '</section>' +
          '<div class="actions">' +
            '<button class="btn primary" data-action="start-phonology" data-mode="' + (isFinal ? 'final' : isListen ? 'listen' : 'read') + '">再测一次</button>' +
          '</div>' +
          '</div>'
      }
      var q = phonoQuiz.items[phonoQuiz.idx]
      var listen = phonoQuiz.mode === 'listen'
      var finalMode = phonoQuiz.mode === 'final'
      var pct = Math.round(phonoQuiz.idx / phonoQuiz.items.length * 100)
      return '<div class="page">' +
        pageHead({
          back: '规则页',
          eyebrow: 'Phonology · ' + (finalMode ? 'final sounds' : listen ? 'listening' : 'reading'),
          title: finalMode ? '7 代表音' : listen ? '听音选写法' : '看字选读音',
          desc: finalMode ? '判断尾音属于哪一类；选完立即进入下一题。' : listen ? '先听再看选项；没听清就点圆钮重播。' : '按音变规则判断，不靠背答案。'
        }) +
        '<div class="sessionbar"><span>' + (phonoQuiz.idx + 1) + ' / ' + phonoQuiz.items.length + '</span>' +
          '<div class="bar"><i style="width:' + fillWidth(pct) + '"></i></div><span>' + esc(q.ruleName) + '</span></div>' +
        '<section class="card flash">' +
          '<div class="meta"><span class="chip">' + (finalMode ? '词 → 选收音' : listen ? '听音 → 选写法' : '写法 → 实际发音') + '</span><span class="tiny muted">' + esc(q.ruleName) + '</span></div>' +
          (listen
            ? '<div class="front listenfront">' +
                '<button class="listenbtn" data-say="' + esc(q.pronounced) + '" aria-label="再听一遍">♪</button>' +
                '<div class="hint">听发音，选出正确的韩语写法；不显示原文。</div>' +
                '<div class="tiny muted" style="margin-top:var(--sp-1)">' + esc(q.zh) + '</div>' +
              '</div>'
            : finalMode
              ? '<div class="front finalfront">' +
                  '<div class="prompt korean check-word">' + esc(q.written) + '</div>' +
                  '<div class="hint">' + esc(q.zh) + ' · 这个词的收音是哪一类？</div>' +
                  '<button class="btn small" data-say="' + esc(q.written) + '">♪ 再听一遍</button>' +
                '</div>'
              : '<div class="front">' +
                  '<div class="prompt korean check-word">' + esc(q.written) + '</div>' +
                  '<div class="hint">' + esc(q.zh) + ' · 实际怎么读？</div>' +
                '</div>') +
          '<div class="phono-options' + (finalMode ? ' final-options' : '') + '">' + q.options.map(function (p) {
            return '<button class="btn ghost' + (listen ? ' korean' : '') + '" data-action="phono-answer" data-choice="' + esc(p) + '">' + esc(p) + '</button>'
          }).join('') + '</div>' +
        '</section>' +
        '<div class="kbdhint">' + (finalMode ? '7 类收音：k / n / t / l / m / p / ng；先听尾音，再看选项。' : listen ? '先听再看选项；没听清就点圆钮重播。' : '按音变规则判断，不靠背答案；选完立即进入下一题。') + '</div>' +
        '</div>'
    }

    var rules = C.phonology.rules
    var ruleInvalid = selected && !rules.some(function (x) { return x.id === selected })
    var rule = rules.filter(function (x) { return x.id === selected })[0] || rules[0]
    var last = state.phonology.last
    var lastListen = state.phonology.listenLast
    var lastFinal = state.phonology.finalLast
    var best20 = Math.max(last ? last.accuracy : 0, lastListen ? lastListen.accuracy : 0)
    var phonoPass = !!(lastFinal && best20 && lastFinal.accuracy >= 80 && best20 >= 80)
    var finalTiles = (C.phonology.finalSounds || []).map(function (f) {
      return '<button class="final-tile" data-say="' + esc(f.example.kr) + '">' +
        '<span class="k korean">' + esc(f.letter) + '</span>' +
        '<span class="final-sound">' + esc(f.sound) + '</span>' +
        '<em class="korean">' + esc(f.example.kr) + '</em>' +
        '<span class="tiny muted">' + esc(f.example.zh) + '</span>' +
        '</button>'
    }).join('')
    var chips = rules.map(function (x) {
      return '<button type="button" class="chip' + (x.id === rule.id ? ' on' : '') + '" data-action="phonology-rule" data-rule="' + esc(x.id) + '" aria-pressed="' + (x.id === rule.id ? 'true' : 'false') + '">' +
        esc(x.name) + '<span class="tiny">' + x.examples.length + ' 例</span></button>'
    }).join('')
    var rows = (rule.examples || []).map(function (e, i) {
      return '<div class="phono-row">' +
        '<span class="n">' + (i + 1) + '</span>' +
        '<div><div class="k korean">' + esc(e.written) + '</div><div class="tiny muted">' + esc(e.zh) + '</div></div>' +
        '<span class="arrow">→</span>' +
        '<div class="p korean">' + esc(e.pronounced) + '</div>' +
        '<button class="icon-btn" data-say="' + esc(e.written) + '" aria-label="播放">♪</button>' +
        '</div>'
    }).join('')

    return '<div class="page">' +
      pageHead({
        back: '今日',
        eyebrow: 'Phonology · 7 rules',
        title: '音变规则',
        desc: '先看「写法 → 实际发音」，再按规则读。7 条规则共 32 例；每题都能点 ♪ 听实际读音。',
        right: '<span class="chip">32 例</span>'
      }) +
      '<section class="soft analogy">' +
        '<div class="between"><div><h3>先找感觉：中文本来也连读</h3><p class="tiny muted" style="margin:4px 0 0">连读不是韩语新发明的规则</p></div><span class="chip">读一遍就懂</span></div>' +
        '<p class="small" style="margin:var(--sp-2) 0 0">中文说「天啊」，写成两个字，念快了自然变成「天哪」；韩语的连读是同一个动作——前一个字的尾音，顺手搬到下一个字的开头。</p>' +
        '<p class="small" style="margin:var(--sp-1) 0 0">先用母语的感觉对一遍，再往下看 7 条规则。规则是给已经读顺的耳朵补的名分，不是拿来背的。</p>' +
      '</section>' +
      '<div class="scenechips">' + chips + '</div>' +
      '<p class="tiny muted" style="margin:8px 0 0">左右滑动看全部 ' + rules.length + ' 条规则</p>' +
      (ruleInvalid ? '<p class="tiny muted" style="margin:8px 0 0">没有这条规则，已显示第一条。</p>' : '') +
      '<section class="soft" style="margin-top:var(--sp-4)">' +
        '<div class="between"><h2>' + esc(rule.name) + '</h2><span class="chip">' + esc(rule.trigger) + '</span></div>' +
        '<div class="formula">' + esc(rule.formula) + '</div>' +
        '<p class="small muted" style="margin:8px 0 0">' + esc(rule.tip) + '</p>' +
        '<div class="phono-list">' + rows + '</div>' +
      '</section>' +
      '<section class="soft" style="margin-top:var(--sp-3)">' +
        '<div class="between"><div><h2>7 代表音</h2><p class="small muted" style="margin:4px 0 0">받침 的实际听感只有 7 类；点一个听例词。</p></div>' +
          '<span class="chip">7 类</span></div>' +
        '<div class="final-grid">' + finalTiles + '</div>' +
        '<div class="phono-mode" style="margin-top:var(--sp-3)">' +
          '<div class="phono-mode-row"><div><b>词 → 选收音</b><div class="tiny muted">看一个词，判断尾音属于哪一类；7 题</div></div>' +
            '<span class="tiny muted">' + (lastFinal ? lastFinal.accuracy + '%' : '未测') + '</span>' +
            '<button class="btn small" data-action="start-phonology" data-mode="final">' + (lastFinal ? '再测' : '开始') + '</button></div>' +
        '</div>' +
        '<div class="row wrap" style="margin-top:var(--sp-3)">' +
          '<button class="btn ghost small" data-nav="quiz/finals">30 个收音词 · 自动判分</button>' +
          '<button class="btn ghost small" data-nav="quiz/pairs">15 组最小对立 · 听音选词</button>' +
        '</div>' +
      '</section>' +
      '<section class="soft" style="margin-top:var(--sp-3)">' +
        '<div class="phono-mode">' +
          '<div class="phono-mode-row"><div><b>看字选读音</b><div class="tiny muted">写法 → 实际发音</div></div>' +
            '<span class="tiny muted">' + (last ? last.accuracy + '%' : '未测') + '</span>' +
            '<button class="btn primary small" data-action="start-phonology" data-mode="read">' + (last ? '再测' : '开始') + '</button></div>' +
          '<div class="phono-mode-row"><div><b>听音选写法</b><div class="tiny muted">只播声音 → 选出正确拼写</div></div>' +
            '<span class="tiny muted">' + (lastListen ? lastListen.accuracy + '%' : '未测') + '</span>' +
            '<button class="btn small" data-action="start-phonology" data-mode="listen">' + (lastListen ? '再测' : '开始') + '</button></div>' +
        '</div>' +
      '</section>' +
      '<div class="method-inline"><span class="small muted">双收音连读、ㅎ 规则和收音三关自测，在方法课里按「先收住 → 再搬走 → 最后变」练。</span><button type="button" class="btn ghost small" data-nav="method/sound">去方法课 · 发音 →</button></div>' +
      '<div class="footer-note">音变不是加规则，而是读到条件反射；7 条规则按频率排序，遇到例外再记。' +
        (last ? '<br>看字选音最近：' + last.accuracy + '%（' + last.correct + '/' + last.total + '），' + esc(String(last.at).slice(0, 10)) : '') +
        (lastListen ? '<br>听音选写法最近：' + lastListen.accuracy + '%（' + lastListen.correct + '/' + lastListen.total + '），' + esc(String(lastListen.at).slice(0, 10)) : '') +
        (lastFinal ? '<br>7 代表音最近：' + lastFinal.accuracy + '%（' + lastFinal.correct + '/' + lastFinal.total + '），' + esc(String(lastFinal.at).slice(0, 10)) : '') +
        '<br>结营线（7 代表音与 20 例各 ≥80%）：' + (phonoPass ? '已达标' : (lastFinal && best20 ? '未达标' : '未测')) +
      '</div>' +
      '</div>'
  }

  /* ---------- 1 分钟自介 ---------- */
  function introView() {
    var items = INTRO_SCENE ? INTRO_SCENE.items : []
    var attempts = state.intro.attempts || []
    var recReady = !!(recUrl && recMeta && recMeta.kind === 'intro')
    var canRec = recSupported()
    var label = recording ? '■ 停止并保存' : recReady ? '↺ 重录一次' : '● 开始 60 秒自介'
    var latest = attempts.slice(-1)[0]
    var prev = attempts.slice(-2)[0]

    var script = items.map(function (it, i) {
      return '<div class="intro-line"><span class="n">' + pad(i + 1) + '</span>' +
        '<div><div class="k korean">' + esc(it.kr) + '</div><div class="tiny muted">' + esc(it.zh) + '</div></div>' +
        '<button class="icon-btn" data-say="' + esc(it.kr) + '" aria-label="播放">♪</button></div>'
    }).join('')

    var attemptRows = attempts.slice().reverse().map(function (a, i) {
      return '<div class="attempt-row"><span class="n">' + (attempts.length - i) + '</span>' +
        '<span class="k">' + esc(a.label || a.task || '自介') + ' · ' + Number(a.duration || 0).toFixed(1) + ' 秒</span>' +
        '<button class="icon-btn" data-action="play-clip" data-id="' + esc(a.id) + '" aria-label="播放">♪</button></div>'
    }).join('')

    var compare = attempts.length >= 2
      ? '<div class="compare-box"><div class="eyebrow">最近两次对比</div>' +
          '<div class="between"><span>' + esc(prev.label || '上一次') + '</span><b>' + Number(prev.duration || 0).toFixed(1) + ' 秒</b></div>' +
          '<div class="between"><span>' + esc(latest.label || '最近一次') + '</span><b>' + Number(latest.duration || 0).toFixed(1) + ' 秒</b></div>' +
          '<div class="row wrap" style="margin-top:var(--sp-2)">' +
            '<button class="btn small ghost" data-action="play-clip" data-id="' + esc(prev.id) + '">▶ 听旧的</button>' +
            '<button class="btn small" data-action="play-clip" data-id="' + esc(latest.id) + '">▶ 听新的</button>' +
          '</div>' +
          '<p class="tiny muted" style="margin-top:var(--sp-2)">先听一遍旧的，再听新的；只比较流利度和停顿，不比较口音。</p>' +
        '</div>'
      : '<p class="small muted" style="margin-top:var(--sp-2)">录两次后，这里会出现时长与播放对比。D26 录一次、D29 再录一次。</p>'

    return '<div class="page">' +
      pageHead({
        back: '今日',
        eyebrow: 'Speaking · 1 minute',
        title: '1 分钟自介',
        desc: '照着 15 句模板连续说 60 秒；卡住就跳过，不回头改。录完保存到本机录音库，D26 / D29 各录一次做对比。',
        right: '<span class="chip">' + (attempts.length ? '已录 ' + attempts.length + ' 次' : '未录') + '</span>'
      }) +
      '<section class="soft intro-recorder">' +
        '<div class="between"><span class="chip">60 秒</span><span class="' + (recording ? 'intro-clock' : 'intro-clock idle') + '" id="introClock">' + (recording ? '1:00' : latest ? Number(latest.duration || 0).toFixed(1) + ' 秒' : '1:00') + '</span></div>' +
        '<div class="row wrap" style="margin-top:var(--sp-3)">' +
          '<button class="btn primary" data-action="intro-record">' + label + '</button>' +
          (recReady ? '<button class="btn ghost" data-action="play-intro">▶ 听我的</button>' : '') +
        '</div>' +
        '<div class="recstatus">' + (recording ? '录音中，到 0:00 会自动停；也可以手动停。' : recReady ? '已录 ' + recDuration.toFixed(1) + ' 秒，可以回放。' : canRec ? '点开始后允许麦克风；录音只存在本机。' : '当前环境不支持录音，请用 Edge 或安卓 App。') + '</div>' +
      '</section>' +
      '<section class="soft" style="margin-top:var(--sp-3)">' +
        '<div class="between"><h2>15 句模板</h2><button class="btn small ghost" data-action="play-intro-script">▶ 连播</button></div>' +
        '<div class="intro-script scroll-thin">' + script + '</div>' +
      '</section>' +
      '<section class="soft" style="margin-top:var(--sp-3)">' +
        '<div class="between"><h2>我的自介</h2><span class="tiny muted">只存本机</span></div>' +
        compare +
        (attemptRows ? '<div class="attempt-list">' + attemptRows + '</div>' : '') +
      '</section>' +
      '<div class="footer-note">验收口径：1 分钟内能连续说完，不是每句都像播音。先保证不停，再修发音。</div>' +
      '</div>'
  }

  /* ---------- 学习素材 ---------- */
  var LIB_PLATFORMS = [
    { id: 'douyin', zh: '抖音' },
    { id: 'bilibili', zh: 'B 站' },
    { id: 'other', zh: '其他' }
  ]
  var LIB_TAGS = ['发音', '语法', '口语', '场景']

  function platformZh(id) {
    var p = LIB_PLATFORMS.filter(function (x) { return x.id === id })[0]
    return p ? p.zh : '其他'
  }
  function hostOf(url) {
    return String(url || '').replace(/^https?:\/\//i, '').replace(/\/.*$/, '')
  }
  function learnedOf(r) {
    return (r.learned || []).map(function (x) { return String(x || '').trim() }).filter(Boolean)
  }

  function libraryFormView(ref, isNew) {
    var r = ref || { title: '', url: '', creator: '', platform: 'douyin', tag: '发音', day: dayIndex(), learned: ['', '', ''] }
    var opts = function (arr, cur, valueKey, labelKey) {
      return arr.map(function (x) {
        var v = valueKey ? x[valueKey] : x
        var label = labelKey ? x[labelKey] : x
        return '<option value="' + esc(String(v)) + '"' + (String(cur) === String(v) ? ' selected' : '') + '>' + esc(String(label)) + '</option>'
      }).join('')
    }
    var learned = (r.learned || []).concat(['', '', '']).slice(0, 3)
    return '<div class="page">' +
      pageHead({
        back: '学习素材',
        eyebrow: 'Library · 外部素材',
        title: isNew ? '新增素材' : '编辑素材',
        desc: '只存链接和笔记，不缓存视频或音频。3 条收获用自己的话写，之后可一键转成卡片草稿。',
        right: '<button class="btn small ghost" data-action="lib-save">保存</button>'
      }) +
      '<section class="soft">' +
        '<label class="field"><span>标题</span><input id="libTitle" value="' + esc(r.title || '') + '" placeholder="例如：Candy 第 3 讲 收音" maxlength="80"></label>' +
        '<label class="field"><span>链接</span><input id="libUrl" value="' + esc(r.url || '') + '" placeholder="https://…" inputmode="url"></label>' +
        '<div class="field-row">' +
          '<div class="field"><span>平台</span>' + picker('libPlatform', '平台', LIB_PLATFORMS.map(function (x) { return { value: x.id, label: x.zh } }), r.platform || 'other') + '</div>' +
          '<div class="field"><span>标签</span>' + picker('libTag', '标签', LIB_TAGS.map(function (x) { return { value: x, label: x } }), r.tag || '发音') + '</div>' +
        '</div>' +
        '<div class="field-row">' +
          '<label class="field"><span>博主</span><input id="libCreator" value="' + esc(r.creator || '') + '" placeholder="朴老师 / Candy"></label>' +
          '<label class="field"><span>对应天数</span><input id="libDay" type="number" min="1" max="30" value="' + Number(r.day || dayIndex()) + '"></label>' +
        '</div>' +
        '<label class="field"><span>收获 1</span><textarea id="libL1" rows="2" maxlength="200">' + esc(learned[0]) + '</textarea></label>' +
        '<label class="field"><span>收获 2</span><textarea id="libL2" rows="2" maxlength="200">' + esc(learned[1]) + '</textarea></label>' +
        '<label class="field"><span>收获 3</span><textarea id="libL3" rows="2" maxlength="200">' + esc(learned[2]) + '</textarea></label>' +
        '<div class="row wrap" style="margin-top:var(--sp-2)">' +
          '<button class="btn primary" data-action="lib-save">' + (isNew ? '保存素材' : '保存修改') + '</button>' +
        '</div>' +
      '</section>' +
      '</div>'
  }

  function libraryView(param) {
    var refs = state.library.refs || []
    if (param === 'new') return libraryFormView(null, true)
    if (param) {
      var edit = refs.filter(function (r) { return r.id === param })[0]
      if (edit) return libraryFormView(edit, false)
    }
    var drafts = state.library.drafts || []
    var invalidLib = param && param !== 'new' && !refs.some(function (r) { return r.id === param })
    var rows = refs.map(function (r) {
      var learned = learnedOf(r)
      var draft = drafts.filter(function (d) { return d.refId === r.id })[0]
      var link = /^https?:\/\//i.test(r.url || '')
        ? '<a class="btn small ghost" href="' + esc(r.url) + '" target="_blank" rel="noopener noreferrer">打开链接</a>'
        : '<span class="tiny muted">' + esc(r.url || '无链接') + '</span>'
      return '<div class="lib-card">' +
        '<div class="between"><div class="row wrap">' +
          '<span class="chip">' + esc(platformZh(r.platform)) + '</span>' +
          '<span class="tiny">' + esc(r.creator || '未填博主') + ' · D' + Number(r.day || 0) + '</span>' +
          '<span class="tag">' + esc(r.tag || '') + '</span>' +
        '</div><span class="tiny muted">' + esc(String(r.updatedAt || r.createdAt || '').slice(0, 10)) + '</span></div>' +
        '<h2 style="margin-top:var(--sp-2)">' + esc(r.title || hostOf(r.url) || '未命名') + '</h2>' +
        (learned.length ? '<ol class="lib-learned">' + learned.map(function (x) { return '<li>' + esc(x) + '</li>' }).join('') + '</ol>' : '<p class="tiny muted" style="margin-top:var(--sp-2)">还没有写收获。</p>') +
        '<div class="row wrap" style="margin-top:var(--sp-3)">' + link +
          '<button class="btn small ghost" data-action="lib-edit" data-id="' + esc(r.id) + '">编辑</button>' +
          '<button class="btn small" data-action="lib-draft" data-id="' + esc(r.id) + '">' + (draft ? '更新卡片草稿' : '转卡片草稿') + '</button>' +
          '<button class="btn small ghost" data-action="lib-del" data-id="' + esc(r.id) + '">删除</button>' +
        '</div>' +
      '</div>'
    }).join('')
    var draftRows = drafts.map(function (d) {
      return '<div class="draft-card"><div class="between"><span class="eyebrow">卡片草稿</span>' +
        '<span class="row"><button class="btn small" data-action="lib-card" data-id="' + esc(d.id) + '">转为卡片</button>' +
        '<button class="btn small ghost" data-action="lib-draft-del" data-id="' + esc(d.id) + '">删除</button></span></div>' +
        '<div class="k" style="margin-top:var(--sp-2)">' + esc(d.front) + '</div>' +
        '<div class="small muted" style="margin-top:var(--sp-1);white-space:pre-wrap">' + esc(d.back) + '</div></div>'
    }).join('')
    return '<div class="page">' +
      pageHead({
        back: '今日',
        eyebrow: 'Library · 本机',
        title: '学习素材',
        desc: '记录从 EZ韩语_朴老师、Candy 老师或其他来源学到的一个点：链接 + 3 条收获 + 标签。只存链接和笔记，不缓存视频。',
        right: '<span class="chip">' + refs.length + ' 条</span>'
      }) +
      (invalidLib ? '<p class="tiny muted" style="margin:0 0 12px">没有找到这条素材，已显示列表。</p>' : '') +
      '<button class="btn primary lib-new" data-action="lib-new">＋ 新增一条素材</button>' +
      (refs.length ? '<div class="lib-list">' + rows + '</div>' : '<div class="soft empty" style="margin-top:var(--sp-4)"><div class="empty-icon">' + icon('library') + '</div><h2 style="margin-top:var(--sp-2)">还没有素材</h2><p class="muted small" style="margin:8px 0 0">第一次可以记下今天看的一集：标题、链接、3 条收获。</p></div>') +
      (drafts.length ? '<section class="soft" style="margin-top:var(--sp-4)"><div class="between"><h2>卡片草稿</h2><span class="tiny muted">' + drafts.length + ' 条 · 不自动进入复习</span></div>' + draftRows + '</section>' : '') +
      '<div class="footer-note">素材只在本机，随 .h30 一起备份；卡片草稿只是文本，点「转为卡片」后才会进入复习。</div>' +
      '</div>'
  }

  function saveLibForm() {
    var get = function (id) { var e = document.getElementById(id); return e ? e.value.trim() : '' }
    var title = get('libTitle'), url = get('libUrl'), creator = get('libCreator')
    var learned = [get('libL1'), get('libL2'), get('libL3')]
    if (!title && !url && !learned.join('')) { toast('至少写标题、链接或一条收获'); return }
    if (url && !/^https?:\/\//i.test(url)) url = 'https://' + url
    var platform = get('libPlatform') || 'other'
    var host = hostOf(url)
    if (/bilibili\.com$/i.test(host) && platform === 'douyin') platform = 'bilibili'
    if (/douyin\.com$/i.test(host) && platform === 'bilibili') platform = 'douyin'
    var day = Math.max(1, Math.min(30, Number(get('libDay')) || dayIndex()))
    var now = new Date().toISOString()
    var param = route().param
    var old = param && param !== 'new' ? state.library.refs.filter(function (r) { return r.id === param })[0] : null
    var ref = {
      id: old ? old.id : 'ref-' + Date.now(),
      platform: platform,
      creator: creator,
      url: url,
      title: title || hostOf(url),
      learned: learned,
      tag: get('libTag') || '发音',
      day: day,
      createdAt: old ? old.createdAt : now,
      updatedAt: now
    }
    if (old) {
      state.library.refs = state.library.refs.map(function (r) { return r.id === old.id ? ref : r })
    } else {
      state.library.refs = [ref].concat(state.library.refs || []).slice(0, 100)
    }
    save()
    toast(old ? '素材已更新' : '素材已保存')
    backNav('library')
  }

  function makeLibDraft(id) {
    var ref = (state.library.refs || []).filter(function (r) { return r.id === id })[0]
    if (!ref) return
    var learned = learnedOf(ref)
    var front = ref.title || learned[0] || hostOf(ref.url) || '未命名'
    var back = learned.join('\n') + (ref.url ? '\n来源：' + ref.url : '')
    var did = 'draft-' + ref.id
    var old = (state.library.drafts || []).filter(function (d) { return d.id === did })[0]
    var draft = {
      id: did, refId: ref.id, front: front, back: back,
      createdAt: old ? old.createdAt : new Date().toISOString()
    }
    state.library.drafts = [draft].concat((state.library.drafts || []).filter(function (d) { return d.id !== did })).slice(0, 100)
    save()
    toast(old ? '卡片草稿已更新' : '已生成卡片草稿（不自动进入复习）')
    render()
  }

  async function deleteLib(id) {
    var ref = (state.library.refs || []).filter(function (r) { return r.id === id })[0]
    if (!ref) return
    if (!(await ask('删除素材「' + (ref.title || hostOf(ref.url) || '未命名') + '」？'))) return
    state.library.refs = state.library.refs.filter(function (r) { return r.id !== id })
    state.library.drafts = (state.library.drafts || []).filter(function (d) { return d.refId !== id })
    save(); toast('素材已删除'); render()
  }

  /* ---------- 场景 ---------- */
  function phrasesView(selected) {
    var scenes = C.phrases.scenes
    var sceneInvalid = selected && !scenes.some(function (s) { return s.id === selected })
    var scene = scenes.filter(function (s) { return s.id === selected })[0] || scenes[0]
    var showZh = state.settings.showZh
    var role = state.ui.phraseRole || 'off'
    var phraseCount = scenes.reduce(function (n, s) { return n + s.items.length }, 0)

    var chips = scenes.map(function (s) {
      return '<button type="button" class="chip' + (s.id === scene.id ? ' on' : '') + '" data-action="scene" data-scene="' + esc(s.id) + '" aria-pressed="' + (s.id === scene.id ? 'true' : 'false') + '">' +
        esc(s.zh) + '<span class="tiny">D' + s.day + '</span></button>'
    }).join('')

    var items = scene.items.map(function (it, i) {
      var side = i % 2 === 0 ? 'A' : 'B'
      var task = scene.id + '-' + pad(i + 1)
      var body = '<div><div class="kr">' + esc(it.kr) + '</div>' +
        (showZh ? '<div class="zh">' + esc(it.zh) + '</div>' : '') + '</div>' +
        '<span class="row tight"><button class="chip phrase-decode" data-nav="' + esc(decodeHref(it.kr, it.zh, scene.zh, { k: 'scene', id: scene.id, i: i })) + '" aria-label="拆读这句">拆读</button>' +
        '<button class="play" data-say="' + esc(it.kr) + '" data-voice="' + side + '" data-hear="' + esc(task) + '" aria-label="播放">♪</button></span>'
      if (role !== 'off' && side !== role) {
        return '<details class="phrase fold" data-phrase-idx="' + i + '"><summary><span class="role ' + side + '">' + side + '</span>' +
          '对方台词 · 点开对照</summary><div class="foldbody">' +
          '<span class="role ' + side + '">' + side + '</span>' + body + '</div></details>'
      }
      return '<div class="phrase" data-phrase-idx="' + i + '"><span class="role ' + side + '">' + side + '</span>' + body + '</div>'
    }).join('')

    var roleBtns = ['off', 'A', 'B'].map(function (r) {
      var label = r === 'off' ? '自由看' : '演 ' + r
      return '<button type="button" class="chip' + (role === r ? ' on' : '') + '" data-action="phrase-role" data-role="' + r + '" aria-pressed="' + (role === r ? 'true' : 'false') + '">' + label + '</button>'
    }).join('')

    return '<div class="page">' +
      pageHead({
        eyebrow: 'Phrases · ' + phraseCount,
        title: '场景句',
        desc: '按场景听、跟读、分角色练。A/B 按句子顺序交替，点 ♪ 可逐句播放；连播时会跟着当前句高亮。',
        right: '<span class="row"><button class="btn small ghost" data-nav="decode">逐层拆读</button><button class="btn small ghost" data-action="toggle-zh">' + (showZh ? '隐藏中文' : '显示中文') + '</button></span>'
      }) +
      '<div class="scene-tools"><div class="scenechips">' + chips + '</div>' +
      '<p class="tiny muted scene-hint">左右滑动看全部 ' + C.phrases.scenes.length + ' 个场景</p></div>' +
      (sceneInvalid ? '<p class="tiny muted" style="margin:8px 0 0">没有这个场景，已显示第一个场景。</p>' : '') +
      '<div class="between scene-lead" data-swap style="margin-top:var(--sp-4)"><span class="chip">' + esc(scene.zh) + ' · ' + scene.items.length + ' 句</span>' +
        '<button class="btn small" data-action="play-scene" data-scene="' + esc(scene.id) + '">▶ 连播</button></div>' +
      '<div class="role-line" style="margin-top:var(--sp-3)"><span class="tiny muted">角色练习：你只演一边</span><span class="row">' + roleBtns + '</span></div>' +
      (role !== 'off'
        ? '<p class="tiny muted" style="margin-top:var(--sp-2)">你演 ' + role + '：' + role + ' 的台词直接显示，另一边的台词折叠；点开可偷看或核对。A/B 按句子顺序交替。</p>'
        : '<p class="tiny muted" style="margin-top:var(--sp-2)">自由看模式显示全部句子；选「演 A / 演 B」会隐藏对方台词。</p>') +
      '<div class="phrase-list" data-swap>' + items + '</div>' +
      '<div class="footer-note">先听懂再开口：每句点一次 ♪，跟读两遍；连播用来做影子跟读。角色模式适合两个人分句练，也适合一个人自问自答。</div>' +
      '</div>'
  }

  /* ---------- 跟读 ---------- */
  var nativeDurCache = {}
  function audioDuration(src) {
    if (!src) return Promise.resolve(0)
    if (nativeDurCache[src] != null) return Promise.resolve(nativeDurCache[src])
    return new Promise(function (resolve) {
      var a = new Audio(src)
      var done = false
      function finish(v) {
        if (done) return
        done = true
        nativeDurCache[src] = Number(v) || 0
        resolve(nativeDurCache[src])
      }
      a.onloadedmetadata = function () { finish(a.duration) }
      a.onerror = function () { finish(0) }
      setTimeout(function () { finish(a.duration || 0) }, 2200)
      try { a.load() } catch (e) { finish(0) }
    })
  }
  function paintVoiceCompare() {
    var box = document.getElementById('voiceCompare')
    if (!box) return
    var text = box.dataset.text || ''
    var mine = Number(box.dataset.mine) || 0
    var src = C.audioMap && C.audioMap[text]
    var nb = document.getElementById('vcNativeBar')
    var mb = document.getElementById('vcMineBar')
    var nd = document.getElementById('vcNativeDur')
    var md = document.getElementById('vcMineDur')
    var note = document.getElementById('vcNote')
    if (!src) {
      if (note) note.textContent = '这句没有离线原声音轨，暂时无法比较时长；可直接用「听原声」跟读。'
      return
    }
    if (nd) nd.textContent = '…'
    audioDuration(src).then(function (native) {
      if (!document.getElementById('voiceCompare')) return
      if (!native) {
        if (note) note.textContent = '原声音轨读取失败，暂时无法比较时长。'
        return
      }
      if (nd) nd.textContent = native.toFixed(1) + 's'
      if (md) md.textContent = mine ? mine.toFixed(1) + 's' : '—'
      var max = Math.max(native, mine, 0.5)
      if (nb) nb.style.transform = 'scaleX(' + Math.max(0.06, Math.min(1, native / max)) + ')'
      if (mb) mb.style.transform = 'scaleX(' + (mine ? Math.max(0.06, Math.min(1, mine / max)) : 0) + ')'
      if (!mine) {
        if (note) note.textContent = '先录一遍，才能比较节奏。'
        return
      }
      var diff = mine - native
      var close = Math.max(0, Math.round(100 - Math.abs(diff) / native * 100))
      var tip = Math.abs(diff) <= 0.25 ? '节奏接近，继续保持句尾长度。'
        : diff > 0 ? '你比原声慢 ' + diff.toFixed(1) + ' 秒；先跟住节奏，再抠每个音。'
        : '你比原声快 ' + Math.abs(diff).toFixed(1) + ' 秒；注意不要吞句尾。'
      if (note) note.textContent = '节奏接近度 ' + close + '% · ' + tip
    })
  }
  // 跟读三步闸门：听过这一句才解锁录音；只改 DOM，不整页重绘。
  function markHeard(task) {
    if (!state.speak.heard) state.speak.heard = {}
    if (state.speak.heard[task]) return
    state.speak.heard[task] = 1
    save()
    var steps = document.getElementById('speakSteps')
    if (steps) {
      steps.dataset.step = '2'
      var items = steps.querySelectorAll('[data-step-item]')
      for (var i = 0; i < items.length; i++) {
        var n = Number(items[i].dataset.stepItem)
        items[i].classList.remove('on')
        if (n === 1) items[i].classList.add('done')
        if (n === 2) items[i].classList.add('on')
      }
    }
    var recBtn = document.getElementById('recBtn')
    if (recBtn) { recBtn.disabled = false; recBtn.classList.remove('is-gated') }
    var gate = document.getElementById('recGate')
    if (gate) gate.textContent = '② 可以录了：完整说一遍，卡住也不要停。'
  }

  function speakView() {
    var scenes = C.phrases.scenes
    var scene = scenes.filter(function (s) { return s.id === state.speak.scene })[0] || scenes[0]
    if (state.speak.scene !== scene.id) { state.speak.scene = scene.id; state.speak.idx = 0; save() }
    var idx = Math.max(0, Math.min(scene.items.length - 1, Number(state.speak.idx) || 0))
    if (idx !== state.speak.idx) { state.speak.idx = idx; save() }
    var item = scene.items[idx]
    var task = scene.id + '-' + pad(idx + 1)
    var rating = state.speak.ratings[task] || {}
    var hasRating = SPEAK_DIMS.some(function (d) { return Number(rating[d.k]) > 0 })
    var recReady = !!(recUrl && recTask === task)
    var canRec = recSupported()
    var label = recording ? '■ 停止录音' : recReady ? '↺ 重录' : '● 开始录音'
    var heardMap = state.speak.heard || {}
    var heard = !!heardMap[task]
    var step = recReady ? 3 : heard ? 2 : 1
    var status = recording
      ? '录音中 · 再点一次停止'
      : recReady ? '已录 ' + recDuration.toFixed(1) + ' 秒，可以回放对比' : canRec ? '未录音' : '当前环境不支持录音'

    var chips = scenes.map(function (s) {
      return '<button class="chip' + (s.id === scene.id ? ' on' : '') + '" data-action="speak-scene" data-scene="' + esc(s.id) + '" aria-pressed="' + (s.id === scene.id ? 'true' : 'false') + '">' +
        esc(s.zh) + '<span class="tiny">D' + s.day + '</span></button>'
    }).join('')

    var list = scene.items.map(function (it, i) {
      return '<button class="speak-item' + (i === idx ? ' on' : '') + '" data-action="speak-pick" data-idx="' + i + '" aria-current="' + (i === idx ? 'true' : 'false') + '">' +
        '<span class="n">' + pad(i + 1) + '</span><span class="k korean">' + esc(it.kr) + '</span></button>'
    }).join('')

    function scoreButtons(dim, dimLabel) {
      var val = Number(rating[dim]) || 0
      return '<div class="scorebar" role="group" aria-label="' + esc(dimLabel) + ' 自评">' + [1, 2, 3, 4, 5].map(function (n) {
        return '<button class="score' + (val === n ? ' on' : '') + '" data-action="rate" data-task="' + esc(task) + '" data-dim="' + dim + '" data-score="' + n + '" aria-label="' + esc(dimLabel) + ' ' + n + ' 分" aria-pressed="' + (val === n ? 'true' : 'false') + '">' + n + '</button>'
      }).join('') + '</div>'
    }

    var ratingHint = recReady
      ? '1 很卡 · 3 能跟上 · 5 接近原声。自评只记录，不计入复习进度。'
      : canRec && hasRating
        ? '这是上次自评，已保留；重录后可更新。自评只记录，不计入复习进度。'
        : canRec
          ? '先录一遍，再点 1–5 自评；未录音时分数不会保存。'
          : '当前环境不支持录音；可以直接 1–5 自评，只记录，不计入复习进度。'

    return '<div class="page">' +
      pageHead({
        eyebrow: 'Speak · 输出训练',
        title: '跟读与录音',
        desc: '先听原声，再录一遍，AB 对比。自评只做记录，不计入复习进度。'
      }) +
      '<div class="scene-tools"><div class="scenechips">' + chips + '</div>' +
      '<p class="tiny muted scene-hint">左右滑动看全部 ' + scenes.length + ' 个场景</p></div>' +
      '<section class="soft speakcard" data-swap style="margin-top:var(--sp-4)">' +
        '<div class="between"><span class="chip">' + esc(scene.zh) + ' · ' + (idx + 1) + '/' + scene.items.length + ' · D' + scene.day + '</span>' +
          '<span class="tiny">' + (recReady ? '● 已录' : hasRating ? '○ 本次未录' : '○ 未录') + '</span></div>' +
        '<div class="big korean" style="margin-top:var(--sp-4)">' + esc(item.kr) + '</div>' +
        '<div class="muted" style="margin-top:var(--sp-1)">' + esc(item.zh) + '</div>' +
        '<ol class="steps" id="speakSteps" data-step="' + step + '">' +
          '<li data-step-item="1" class="' + (step === 1 ? 'on' : 'done') + '"><b>①</b><span>盲听原声</span></li>' +
          '<li data-step-item="2" class="' + (step === 2 ? 'on' : step > 2 ? 'done' : '') + '"><b>②</b><span>录一遍</span></li>' +
          '<li data-step-item="3" class="' + (step === 3 ? 'on' : '') + '"><b>③</b><span>AB 对比</span></li>' +
        '</ol>' +
        '<div class="speak-actions" style="margin-top:var(--sp-3)">' +
          '<button class="btn" data-say="' + esc(item.kr) + '" data-hear="' + esc(task) + '">▶ 听原声</button>' +
          '<button class="btn primary' + (heard || recReady ? '' : ' is-gated') + '" id="recBtn" data-action="record" data-task="' + esc(task) + '"' + (heard || recReady ? '' : ' disabled') + '>' + label + '</button>' +
          '<button class="btn ghost" data-action="play-mine"' + (recReady ? '' : ' disabled') + '>▶ 听我的</button>' +
          '<button class="btn ghost" data-action="ab" data-text="' + esc(item.kr) + '"' + (recReady ? '' : ' disabled') + '>原声 → 我的</button>' +
        '</div>' +
        '<div id="recGate" class="tiny muted" style="margin-top:var(--sp-1)">' + (heard ? '② 可以录了：完整说一遍，卡住也不要停。' : '① 先点「听原声」，听完一遍录音键才会解锁。') + '</div>' +
        '<div id="recStatus" class="recstatus">' + esc(status) + '</div>' +
        '<div class="tiny muted" style="margin-top:var(--sp-1)">' + ratingHint + '</div>' +
        '<div class="ratings">' +
          SPEAK_DIMS.map(function (d) {
            return '<div class="rating-row"><span title="' + esc(d.hint) + '">' + d.label + '</span>' + scoreButtons(d.k, d.label) + '</div>'
          }).join('') +
        '</div>' +
        '<div id="voiceCompare" class="voice-compare" data-text="' + esc(item.kr) + '" data-mine="' + (recReady ? recDuration.toFixed(2) : '0') + '">' +
          '<div class="between"><h2>原声 / 我的</h2><span class="tiny muted">按录音时长比较节奏</span></div>' +
          '<div class="vc-row"><span>原声</span><div class="vc-track"><i id="vcNativeBar"></i></div><b id="vcNativeDur">—</b></div>' +
          '<div class="vc-row"><span>我的</span><div class="vc-track mine"><i id="vcMineBar"></i></div><b id="vcMineDur">' + (recReady ? recDuration.toFixed(1) + 's' : '—') + '</b></div>' +
          '<p id="vcNote" class="tiny muted">' + (recReady ? '正在读取原声时长…' : '先录一遍，才能比较节奏。') + '</p>' +
          '<button type="button" class="btn ghost small" data-action="voice-measure" style="margin-top:var(--sp-1)">重新测量</button>' +
        '</div>' +
      '</section>' +
      '<section class="soft shadowbox" style="margin-top:var(--sp-3)">' +
        '<div class="between"><div><h2>影子跟读</h2><div class="tiny muted">原声不停，滞后 1–2 词复述</div></div>' +
          '<div class="row">' +
            '<button type="button" class="chip' + (state.settings.shadowRate === 0.8 ? ' on' : '') + '" data-action="shadow-rate" data-rate="0.8" aria-pressed="' + (state.settings.shadowRate === 0.8 ? 'true' : 'false') + '">0.8x</button>' +
            '<button type="button" class="chip' + (state.settings.shadowRate === 1 ? ' on' : '') + '" data-action="shadow-rate" data-rate="1" aria-pressed="' + (state.settings.shadowRate === 1 ? 'true' : 'false') + '">1.0x</button>' +
          '</div></div>' +
        '<p class="small muted" style="margin:8px 0 0">从当前句开始，连续播到本场景最后一句；不逐句暂停。先跟上节奏，再回头抠发音。</p>' +
        '<div class="btnrow" style="margin-top:var(--sp-3)">' +
          '<button class="btn primary" data-action="shadow-play">▶ ' + state.settings.shadowRate.toFixed(1) + 'x 影子跟读</button>' +
          '<button class="btn ghost" data-action="stop-audio">■ 停</button>' +
        '</div>' +
      '</section>' +
      '<div class="btnrow" style="margin-top:var(--sp-3)">' +
        '<button class="btn ghost small" data-action="speak-step" data-step="-1"' + (idx <= 0 ? ' disabled' : '') + '>← 上一句</button>' +
        '<button class="btn ghost small" data-action="speak-step" data-step="1"' + (idx >= scene.items.length - 1 ? ' disabled' : '') + '>下一句 →</button>' +
      '</div>' +
      '<div class="between zone-head speak-list-head"><h2>本场景句子</h2><span class="small muted">' + scene.items.length + ' 句 · 点任意句切换</span></div>' +
      '<div class="speak-list scroll-thin" data-swap>' + list + '</div>' +
      '<div class="footer-note">录音保存在本机 IndexedDB，展示最近 30 条；普通进度 JSON 不含录音，导出 .h30 才会把录音一起打包。在「进度 → 录音库」可回放或删除。</div>' +
      '</div>'
  }

  /* ---------- 练习中心 ---------- */
  var DRILL_META = {
    dictation: { title: '听写', desc: '听实际读音，写出韩语；可以看提示或直接听答案。', count: 6 },
    'dictation-sentence': { title: '句子听写', desc: '听场景句，写出完整韩语；可重听，按词数提示长度。', count: 6 },
    cloze: { title: '句子填空', desc: '从场景句里挖掉一个词，选出正确的那一个。', count: 6 },
    order: { title: '语序排序', desc: '把打散的词按正确语序排成一句话。', count: 6 },
    'listen-letter': { title: '听音选字', desc: '只听字母音，从四个字形里选。', count: 8 }
  }
  function phrasePool() {
    var out = []
    ;(C.phrases.scenes || []).forEach(function (s) {
      (s.items || []).forEach(function (it) {
        if (it && it.kr && it.zh) out.push({ scene: s.id, kr: it.kr, zh: it.zh, day: s.day })
      })
    })
    return out
  }
  function normalizeKr(s) {
    return String(s || '').replace(/\s+/g, '').replace(/[.,!?~“”"'’]/g, '')
  }
  function buildDrill(mode) {
    if (mode === 'dictation') {
      return shuffle(SPELL_WORDS).slice(0, DRILL_META[mode].count).map(function (w, i) {
        return { id: 'dic-' + i, target: w.kr, answer: w.kr, audio: w.pronounced || w.kr, zh: w.zh, pronounced: w.pronounced || w.kr }
      })
    }
    if (mode === 'dictation-sentence') {
      var spool = phrasePool().filter(function (p) {
        var t = p.kr.split(/\s+/).filter(Boolean)
        return t.length >= 2 && t.length <= 9 && C.audioMap && C.audioMap[p.kr]
      })
      return shuffle(spool).slice(0, DRILL_META[mode].count).map(function (p, i) {
        var toks = p.kr.split(/\s+/).filter(Boolean)
        return { id: 'sent-' + i, target: p.kr, answer: p.kr, audio: p.kr, zh: p.zh, words: toks.length, first: toks[0] || '' }
      })
    }
    if (mode === 'cloze') {
      var pool = phrasePool().filter(function (p) {
        var t = p.kr.split(/\s+/).filter(Boolean)
        return t.length >= 3 && t.length <= 8
      })
      return shuffle(pool).slice(0, DRILL_META[mode].count).map(function (p, i) {
        var tokens = p.kr.split(/\s+/).filter(Boolean)
        var blank = 1 + Math.floor(Math.random() * (tokens.length - 1))
        var answer = tokens[blank]
        var others = tokens.filter(function (t) { return t !== answer })
        var options = shuffle([answer].concat(shuffle(others).slice(0, 3)))
        return {
          id: 'clz-' + i, target: p.kr, answer: answer, audio: p.kr, zh: p.zh,
          before: tokens.slice(0, blank).join(' '), after: tokens.slice(blank + 1).join(' '),
          options: options
        }
      })
    }
    if (mode === 'order') {
      var opool = phrasePool().filter(function (p) {
        var t = p.kr.split(/\s+/).filter(Boolean)
        return t.length >= 3 && t.length <= 7
      })
      return shuffle(opool).slice(0, DRILL_META[mode].count).map(function (p, i) {
        var tokens = p.kr.split(/\s+/).filter(Boolean)
        return {
          id: 'ord-' + i, target: p.kr, answer: p.kr, audio: p.kr, zh: p.zh,
          tokens: tokens, bank: shuffle(tokens.map(function (t, j) { return { t: t, i: j } }))
        }
      })
    }
    if (mode === 'listen-letter') {
      var letters = C.letters.filter(function (l) { return C.audioMap && C.audioMap[l.id] })
      return shuffle(letters).slice(0, DRILL_META[mode].count).map(function (l, i) {
        var same = letters.filter(function (x) { return x.kind === l.kind && x.id !== l.id })
        var opts = shuffle([l.id].concat(shuffle(same).slice(0, 3).map(function (x) { return x.id })))
        return {
          id: 'ltr-' + i, target: l.id, answer: l.id, audio: l.id,
          zh: (l.kind === 'consonant' ? '辅音' : '元音') + ' · ' + (l.romanization || ''),
          options: opts
        }
      })
    }
    return []
  }
  function startDrill(mode, count) {
    if (!DRILL_META[mode]) { toast('没有这个题型'); return }
    drillRun = { mode: mode, items: buildDrill(mode).slice(0, count || DRILL_META[mode].count), idx: 0, feedback: null, picked: [], marks: [], done: false }
    dictHint = 'first'
    dictDraft = ''
    drillAutoKey = ''
    navUser('drill', mode)
  }
  function currentDrill() {
    return drillRun && drillRun.items[drillRun.idx] ? drillRun.items[drillRun.idx] : null
  }
  function drillFeedback(ok, choice) {
    if (!drillRun || drillRun.feedback) return
    var q = currentDrill()
    if (!q) return
    if (!ok) recordMistake('drill-' + drillRun.mode, q, choice)
    drillRun.feedback = { ok: !!ok, choice: String(choice || '') }
    save()
    render()
  }
  function drillSubmitDictation() {
    var q = currentDrill()
    if (!q || !drillRun || drillRun.feedback) return
    var el = document.getElementById('dictationInput')
    var typed = el ? el.value : ''
    if (!String(typed || '').trim()) { toast('先写一个答案，或点「再听一遍」'); return }
    drillFeedback(normalizeKr(typed) === normalizeKr(q.answer), typed)
  }
  function drillPickChoice(choice) {
    var q = currentDrill()
    if (!q || !drillRun || drillRun.feedback) return
    drillFeedback(String(choice) === String(q.answer), choice)
  }
  function drillPickToken(i) {
    if (!drillRun || drillRun.feedback) return
    var q = currentDrill()
    if (!q || !q.bank) return
    var n = Number(i)
    if (drillRun.picked.indexOf(n) >= 0) return
    drillRun.picked.push(n)
    render()
  }
  function drillUndoToken() {
    if (!drillRun || drillRun.feedback) return
    drillRun.picked.pop()
    render()
  }
  function drillSubmitOrder() {
    var q = currentDrill()
    if (!q || !drillRun || drillRun.feedback) return
    if (!drillRun.picked.length) { toast('先点词块排序'); return }
    var made = drillRun.picked.map(function (i) { return q.bank[i] ? q.bank[i].t : '' }).join(' ')
    drillFeedback(normalizeKr(made) === normalizeKr(q.answer), made)
  }
  function drillNext() {
    if (!drillRun || !drillRun.feedback) return
    var q = currentDrill()
    drillRun.marks.push({ target: q.target, ok: drillRun.feedback.ok, choice: drillRun.feedback.choice, answer: q.answer })
    drillRun.feedback = null
    drillRun.picked = []
    drillRun.idx++
    dictHint = 'first'
    dictDraft = ''
    if (drillRun.idx >= drillRun.items.length) {
      var correct = drillRun.marks.filter(function (m) { return m.ok }).length
      var result = {
        at: new Date().toISOString(),
        mode: drillRun.mode,
        total: drillRun.marks.length,
        correct: correct,
        accuracy: drillRun.marks.length ? Math.round(correct / drillRun.marks.length * 100) : 0,
        marks: drillRun.marks.slice()
      }
      drillRun.result = result
      drillRun.done = true
      state.drills.runs = (state.drills.runs || []).concat([result]).slice(-20)
      state.drills.last[drillRun.mode] = result
      save()
    } else {
      drillAutoKey = ''
    }
    render()
  }
  function drillView(mode) {
    var meta = DRILL_META[mode]
    if (!meta) {
      return '<div class="page">' + pageHead({ back: '练习中心', eyebrow: 'Drill', title: '没有这个题型', desc: '从练习中心选一个题型。' }) +
        '<section class="soft empty-state"><p class="muted">这个题型不存在。</p><button class="btn" data-nav="practice">回练习中心</button></section></div>'
    }
    if (!drillRun || drillRun.mode !== mode) {
      var last = state.drills.last && state.drills.last[mode]
      return '<div class="page">' +
        pageHead({ back: '练习中心', eyebrow: 'Drill · ' + meta.title, title: meta.title, desc: meta.desc }) +
        '<section class="soft practice-card">' +
          '<h2>' + esc(meta.title) + '</h2>' +
          '<p class="muted small" style="margin:8px 0 16px">' + esc(meta.desc) + ' 每组 ' + meta.count + ' 题，不计入复习进度。</p>' +
          '<button class="btn primary" style="width:100%" data-action="drill-start" data-mode="' + mode + '">开始 ' + meta.count + ' 题</button>' +
        '</section>' +
        (last ? '<section class="soft" style="margin-top:var(--sp-4)"><div class="between"><h2>上次结果</h2><span class="chip">' + last.accuracy + '%</span></div>' +
          '<p class="muted small">' + last.correct + ' / ' + last.total + ' · ' + String(last.at).slice(0, 10) + '</p></section>' : '') +
        '<div class="footer-note">题型只练本机内容；错题会进练习中心的「最近错题」。</div></div>'
    }
    if (drillRun.done) {
      var res = drillRun.result || {}
      var wrong = (res.marks || []).filter(function (m) { return !m.ok }).slice(0, 4)
      return '<div class="page">' +
        pageHead({ back: '练习中心', eyebrow: 'Drill · ' + meta.title, title: '这组完成', desc: meta.title + ' 结果只在本机。' }) +
        '<section class="soft practice-card"><div class="result-head"><div class="big">' + (res.accuracy || 0) + '%</div><div><b>' + (res.correct || 0) + ' / ' + (res.total || 0) + '</b><p class="tiny muted">正确率</p></div></div>' +
        (wrong.length ? '<div class="mistake-list">' + wrong.map(function (m) {
          return '<div class="mistake-row"><div class="mistake-copy"><div class="k korean">' + esc(m.answer) + '</div><div class="tiny muted">你答 ' + esc(m.choice || '—') + '</div></div><span class="chip">错</span></div>'
        }).join('') + '</div>' : '<p class="muted small">全对，继续保持。</p>') +
        '<div class="btnrow" style="margin-top:var(--sp-4)"><button class="btn primary" data-action="drill-start" data-mode="' + mode + '">再练一组</button><button class="btn ghost" data-action="drill-menu" data-mode="' + mode + '">换题型</button></div></section></div>'
    }
    var q = currentDrill()
    var pct = Math.round(drillRun.idx / drillRun.items.length * 100)
    var prompt = ''
    if (q) {
      if (mode === 'dictation' || mode === 'dictation-sentence') {
        var hLevel = dictHint || 'first'
        var hintTxt = ''
        if (mode === 'dictation-sentence') {
          if (hLevel === 'full') hintTxt = '提示：共 ' + q.words + ' 个词，第一个词是 ' + esc(q.first) + '；中文：' + esc(q.zh)
          else if (hLevel === 'first') hintTxt = '提示：共 ' + q.words + ' 个词，第一个词是 ' + esc(q.first)
          else hintTxt = '提示：仅听录音，写出完整韩语（' + q.words + ' 个词）'
        } else {
          if (hLevel === 'full') hintTxt = '提示：' + esc(q.zh || '') + (q.pronounced && q.pronounced !== q.answer ? ' · 实际读法 ' + esc(q.pronounced) : '')
          else if (hLevel === 'first') hintTxt = '提示：共 1 个词' + (q.first ? '，开头是 ' + esc(q.first) : '')
          else hintTxt = '提示：仅听读音，写出韩语'
        }
        prompt = '<div class="drill-listen"><button class="btn primary" data-say="' + esc(q.audio) + '">▶ 听读音</button>' +
          '<span class="tiny muted">' + (mode === 'dictation-sentence' ? '听整句，写完整韩语（' + q.words + ' 个词）' : '听实际读法，写韩语') + '</span></div>' +
          '<div class="example-chips dict-hints" role="group" aria-label="听写提示档位">' + [['full', '中文+首词'], ['first', '仅首词'], ['audio', '仅听']].map(function (x) {
            return '<button type="button" class="chip' + (hLevel === x[0] ? ' on' : '') + '" data-action="dict-hint" data-level="' + x[0] + '" aria-pressed="' + (hLevel === x[0] ? 'true' : 'false') + '">' + x[1] + '</button>'
          }).join('') + '</div>' +
          '<label class="sr-only" for="dictationInput">听写答案</label>' +
          '<input id="dictationInput" class="drill-input korean" value="' + esc(dictDraft) + '" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="在这里写韩语">' +
          '<div class="row wrap" style="margin-top:var(--sp-2)"><button class="btn ghost small" data-action="hkb-toggle" data-for="dictationInput">⌨ 韩语屏幕键盘</button></div>' + hkbHtml('dictationInput') +
          '<div class="drill-hint">' + hintTxt + '</div>' +
          '<button class="btn primary" style="width:100%;margin-top:var(--sp-3)" data-action="drill-dictation-submit">提交</button>'
      } else if (mode === 'cloze') {
        prompt = '<div class="drill-sentence korean">' + esc(q.before) + ' <span class="blank">____</span> ' + esc(q.after) + '</div>' +
          '<div class="drill-options">' + q.options.map(function (o) {
            return '<button class="btn ghost korean" data-action="drill-choice" data-choice="' + esc(o) + '">' + esc(o) + '</button>'
          }).join('') + '</div>' +
          '<div class="drill-hint">原句：' + esc(q.zh) + '</div>'
      } else if (mode === 'order') {
        var bank = q.bank.map(function (b, i) {
          var used = drillRun.picked.indexOf(i) >= 0
          return '<button class="chip' + (used ? ' is-used' : '') + '" data-action="drill-token" data-index="' + i + '"' + (used ? ' disabled' : '') + '>' + esc(b.t) + '</button>'
        }).join('')
        var picked = drillRun.picked.map(function (i) { return q.bank[i] ? q.bank[i].t : '' }).join(' ')
        prompt = '<div class="drill-order-line korean">' + (picked ? esc(picked) : '<span class="muted">按顺序点下面的词块</span>') + '</div>' +
          '<div class="drill-bank">' + bank + '</div>' +
          '<div class="btnrow" style="margin-top:var(--sp-2)"><button class="btn ghost small" data-action="drill-undo">← 退一个</button>' +
          '<button class="btn primary small" data-action="drill-order-submit">提交语序</button></div>' +
          '<div class="drill-hint">中文：' + esc(q.zh) + '</div>'
      } else if (mode === 'listen-letter') {
        prompt = '<div class="drill-listen"><button class="btn primary" data-say="' + esc(q.audio) + '">▶ 听字母音</button><span class="tiny muted">只听声音，选字形</span></div>' +
          '<div class="drill-letter-options">' + q.options.map(function (o) {
            return '<button class="btn ghost korean drill-letter" data-action="drill-choice" data-choice="' + esc(o) + '">' + esc(o) + '</button>'
          }).join('') + '</div>'
      }
    }
    var fb = drillRun.feedback
    var fbHtml = ''
    if (fb) {
      var explain = (mode === 'dictation' || mode === 'dictation-sentence') ? '正确写法：' + esc(q.answer) + (q.pronounced && q.pronounced !== q.answer ? ' · 实际读 ' + esc(q.pronounced) : '') + (q.zh ? ' · ' + esc(q.zh) : '')
        : mode === 'cloze' ? '完整句：' + esc(q.before) + ' ' + esc(q.answer) + ' ' + esc(q.after) + ' · ' + esc(q.zh)
        : mode === 'order' ? '正确语序：' + esc(q.answer) + ' · ' + esc(q.zh)
        : '正确字母：' + esc(q.answer) + ' · ' + esc(q.zh)
      fbHtml = '<div class="quizfb ' + (fb.ok ? 'ok' : 'bad') + '" style="margin-top:var(--sp-3)"><b>' + (fb.ok ? '答对了' : '再看一眼') + '</b>' +
        '<p>' + explain + '</p>' +
        (fb.ok ? '' : ((mode === 'dictation' || mode === 'dictation-sentence') ? '<button class="btn small primary" data-action="drill-retry-same" data-mode="' + mode + '">↺ 重听重写本题</button>' : '') +
          '<button class="btn small ghost" data-action="drill-retry" data-mode="' + mode + '">再练 2 题</button>') +
        '<button class="btn primary small" style="margin-top:var(--sp-2);width:100%" data-action="drill-next">' + (drillRun.idx + 1 >= drillRun.items.length ? '看结果' : '下一题') + '</button></div>'
    }
    return '<div class="page">' +
      pageHead({ back: '练习中心', eyebrow: 'Drill · ' + meta.title, title: meta.title, desc: meta.desc }) +
      '<div class="sessionbar"><span>' + (drillRun.idx + 1) + ' / ' + drillRun.items.length + '</span><div class="bar"><i style="width:' + pct + '%"></i></div><span>' + esc(meta.title) + '</span></div>' +
      '<section class="card flash drill-card">' +
        '<div class="meta"><span class="chip">' + esc(meta.title) + '</span><span class="chip">不计复习进度</span></div>' +
        prompt + fbHtml +
      '</section></div>'
  }

  function mistakeModeLabel(mode) {
    if (mode === 'grammar') return '句意配对'
    if (/^phono/.test(String(mode))) return '音变自测'
    if (/^drill-/.test(String(mode))) {
      var dm = DRILL_META[String(mode).replace('drill-', '')]
      return dm ? dm.title : '专项练习'
    }
    var meta = QUIZ_META[mode]
    return meta ? meta.title : String(mode || '练习')
  }

  function startPracticeBurst(mins) {
    var n = mins <= 5 ? 8 : mins <= 10 ? 16 : 32
    var due = dueForSession()
    var dueIds = {}
    due.forEach(function (c) { dueIds[c.id] = true })
    var queue = due.concat(leechList().filter(function (c) { return !dueIds[c.id] })).slice(0, n)
    if (!queue.length) {
      toast('没有到期或薄弱卡；先学一组新卡，或去练场景句')
      return
    }
    if (due.length && dueOverCap()) toast('到期超过每日上限，今天先做 ' + queue.length + ' 张，其余顺延明天')
    session = { queue: queue, idx: 0, flipped: false, reviewed: 0, results: [] }
    clearLastSession()
    saveSessionSnapshot()
    navUser('cards')
  }

  var mistakeRedo = null
  function startMistakeRedo() {
    var list = (state.mistakes || []).filter(function (m) { return m && m.answer })
    if (mistakeFilter !== 'all') list = list.filter(function (m) { return m.mode === mistakeFilter })
    if (!list.length) { toast('没有可重做的错题'); return }
    mistakeRedo = { items: list.slice(), idx: 0, fb: null, correct: 0, done: false }
    render()
  }
  function mistakeRedoOptions(m, all) {
    var opts = [m.answer]
    if (m.choice && m.choice !== m.answer) opts.push(m.choice)
    var pool = []
    ;(all || []).forEach(function (x) {
      if (x.mode === m.mode && x.answer && opts.indexOf(x.answer) < 0 && pool.indexOf(x.answer) < 0) pool.push(x.answer)
    })
    pool = shuffle(pool).slice(0, 2)
    opts = opts.concat(pool)
    if (opts.length < 2) return []
    return shuffle(opts)
  }
  function mistakeRedoView() {
    var run = mistakeRedo
    var total = run.items.length
    if (run.done) {
      return '<div class="page">' +
        pageHead({ back: '练习中心', eyebrow: 'Mistakes · 错题重做', title: '这轮错题重做完成', desc: '连续答对 2 次的原题会自动归档；答错的题保留在最近错题里。' }) +
        '<section class="soft practice-card"><div class="result-head"><div class="big">' + run.correct + ' / ' + total + '</div><div><b>本轮答对</b><p class="tiny muted">原题队列</p></div></div>' +
        '<div class="row wrap" style="margin-top:var(--sp-3)"><button class="btn primary small" data-action="mistake-redo-exit">回练习中心</button>' +
        ((state.mistakes || []).length ? '<button class="btn ghost small" data-action="mistake-redo">再重做还在的错题</button>' : '<span class="chip">最近错题已清空</span>') + '</div></section></div>'
    }
    var m = run.items[run.idx]
    if (!m) { run.done = true; return mistakeRedoView() }
    var opts = mistakeRedoOptions(m, state.mistakes || [])
    var fb = run.fb
    var promptBg = ''
    if (m.audio && C.audioMap && C.audioMap[m.audio]) promptBg += '<button class="btn ghost small" data-say="' + esc(m.audio) + '">♪ 听原题音频</button>'
    if (m.prompt) promptBg += '<p class="small" style="margin:10px 0 0">' + esc(m.prompt) + '</p>'
    var answerArea = ''
    if (fb) {
      answerArea = '<div class="practice-box writing-result" style="margin-top:var(--sp-3)">' +
        '<b>' + (fb.ok ? '答对了' : '答错了') + '</b>' + (fb.archived ? ' · 已连续答对 2 次，归档' : '') +
        '<div class="small" style="margin-top:6px">正确答案：<b class="korean">' + esc(m.answer) + '</b></div>' +
        (m.zh ? '<div class="tiny muted">' + esc(m.zh) + '</div>' : '') +
        '<button class="btn primary small" style="margin-top:var(--sp-3)" data-action="mistake-redo-next">' + (run.idx + 1 >= total ? '看结果' : '下一题') + '</button></div>'
    } else if (opts.length >= 2) {
      answerArea = '<div class="example-chips" style="margin-top:var(--sp-3)">' + opts.map(function (o) {
        return '<button type="button" class="chip" data-action="mistake-redo-pick" data-val="' + esc(o) + '">' + esc(o) + '</button>'
      }).join('') + '</div>'
    } else {
      answerArea = '<div class="row wrap" style="margin-top:var(--sp-3)"><input id="mistakeRedoInput" class="drill-input" style="flex:1;min-width:180px" autocomplete="off" placeholder="写出原题的正确答案"><button class="btn primary small" data-action="mistake-redo-submit">对答案</button></div>'
    }
    return '<div class="page">' +
      pageHead({ back: '练习中心', eyebrow: 'Mistakes · 原题重练', title: mistakeModeLabel(m.mode), desc: '第 ' + (run.idx + 1) + ' / ' + total + ' 题 · 当前已答对 ' + run.correct + ' · 连续答对 2 次归档' }) +
      '<div class="sessionbar"><span>' + (run.idx + 1) + ' / ' + total + '</span><div class="bar"><i style="width:' + Math.round(run.idx / total * 100) + '%"></i></div><span>错题重做</span></div>' +
      '<section class="card flash drill-card">' +
        '<div class="meta"><span class="chip">' + esc(mistakeModeLabel(m.mode)) + '</span><span class="chip">错题重做</span></div>' +
        '<div class="drill-target korean" style="font-size:26px;font-weight:700;margin:12px 0 6px">' + esc(m.target || m.prompt || '原题') + '</div>' +
        (m.zh ? '<div class="small muted">' + esc(m.zh) + '</div>' : '') +
        promptBg + answerArea +
        '<div class="row wrap" style="margin-top:var(--sp-3)"><button class="btn ghost small" data-action="mistake-redo-exit">退出重做</button></div>' +
      '</section></div>'
  }
  function finishMistakeRedo(ok, picked) {
    var run = mistakeRedo
    if (!run || run.fb) return
    var m = run.items[run.idx]
    if (!m) return
    var archived = false
    if (ok) {
      run.correct++
      var live = (state.mistakes || []).filter(function (x) { return x.key === m.key })[0]
      if (live) {
        live.streak = (Number(live.streak) || 0) + 1
        if (live.streak >= 2) {
          state.mistakes = (state.mistakes || []).filter(function (x) { return x.key !== m.key })
          archived = true
        }
      }
      if (archived) toast('连续答对 2 次，这道错题已归档')
    } else {
      var liveWrong = (state.mistakes || []).filter(function (x) { return x.key === m.key })[0]
      if (liveWrong) liveWrong.streak = 0
    }
    run.fb = { ok: !!ok, picked: String(picked || ''), archived: archived }
    save(); render()
  }

  function practiceView() {
    if (mistakeRedo) return mistakeRedoView()
    var dueTotal = dueUnservedTotal()
    var dueToday = dueForSession().length
    var cap = reviewCap()
    var carry = dueOverCap()
    var leeches = leechList()
    var forecast = dueForecast(7)
    var maxForecast = Math.max(1, Math.max.apply(null, forecast.map(function (x) { return x.count })))
    var allMistakes = state.mistakes || []
    var mistakeModes = []
    allMistakes.forEach(function (m) { if (mistakeModes.indexOf(m.mode) < 0) mistakeModes.push(m.mode) })
    if (mistakeFilter !== 'all' && mistakeModes.indexOf(mistakeFilter) < 0) mistakeFilter = 'all'
    var filteredMistakes = mistakeFilter === 'all' ? allMistakes : allMistakes.filter(function (m) { return m.mode === mistakeFilter })
    var mistakes = filteredMistakes.slice(-10).reverse()
    var mistakeFilterChips = ['all'].concat(mistakeModes).map(function (mode) {
      var n = mode === 'all' ? allMistakes.length : allMistakes.filter(function (m) { return m.mode === mode }).length
      return '<button type="button" class="chip' + (mistakeFilter === mode ? ' on' : '') + '" data-action="mistake-filter" data-mode="' + esc(mode) + '" aria-pressed="' + (mistakeFilter === mode ? 'true' : 'false') + '">' + esc(mode === 'all' ? '全部' : mistakeModeLabel(mode)) + ' ' + n + '</button>'
    }).join('')
    var forecastRows = forecast.map(function (x) {
      return '<div class="load-col"><span class="load-bar"><i style="height:' + Math.round(Math.max(2, x.count / maxForecast * 56)) + 'px"></i></span>' +
        '<b>' + x.count + '</b><small>' + x.label + '</small></div>'
    }).join('')
    var mistakeRows = mistakes.map(function (m) {
      return '<div class="mistake-row">' +
        '<div class="mistake-copy"><div class="k korean">' + esc(m.target) + '</div>' +
          '<div class="small muted">' + esc(mistakeModeLabel(m.mode)) + ' · 你选 ' + esc(m.choice || '—') + ' · 正确 ' + esc(m.answer) + '</div>' +
          (m.zh ? '<div class="tiny muted">' + esc(m.zh) + '</div>' : '') +
        '</div>' +
        '<span class="row tight"><span class="chip">' + (m.count > 1 ? '×' + m.count : '错') + (m.streak ? ' · 已连对 ' + m.streak + '/2' : '') + '</span>' +
        (m.audio ? '<button class="icon-btn" data-say="' + esc(m.audio) + '" aria-label="播放">♪</button>' : '') +
        '<button class="icon-btn" data-action="mistake-remove" data-key="' + esc(m.key) + '" aria-label="移除这条错题">✕</button></span>' +
      '</div>'
    }).join('')
    var mistakeSection = '<section class="soft" style="margin-top:var(--sp-4)">' +
      '<div class="between"><h2>最近错题</h2><span class="small muted">' + allMistakes.length + ' 条' + (mistakeFilter !== 'all' ? ' · 当前 ' + filteredMistakes.length + ' 条' : '') + '</span></div>' +
      (allMistakes.length ? '<div class="example-chips" style="margin-top:var(--sp-2)">' + mistakeFilterChips + '</div>' +
        '<div class="row wrap" style="margin-top:var(--sp-3)">' +
          '<button class="btn primary small" data-action="mistake-redo">重做这些错题（' + filteredMistakes.length + '）</button>' +
          '<button class="btn ghost small" data-action="mistake-clear">清空错题</button>' +
          '<span class="tiny muted">按原题队列重练；连续答对 2 次归档，答错重新计数</span>' +
        '</div>' : '') +
      (mistakeRows || '<p class="muted small" style="margin:8px 0 0">测验或专项练习里的错题会自动收进这里；点「重做这些错题」按原题队列重练。</p>') +
      (allMistakes.length ? '<p class="tiny muted">单条可用 ✕ 移除；只在本机保存。</p>' : '') +
    '</section>'
    var leechRows = leeches.slice(0, 6).map(function (c) {
      return '<div class="mistake-row"><div class="mistake-copy"><div class="k' + (c.deck === 'hangul.letters' ? ' korean' : '') + '">' + esc(c.prompt) + '</div>' +
        '<div class="tiny muted">忘记 ' + Number(state.seen[c.id].lapses) + ' 次 · 下次 ' + esc(String(state.seen[c.id].due || '').slice(0, 10)) + '</div></div>' +
        '<span class="chip">薄弱</span></div>'
    }).join('')
    var twisters = (C.tongue && C.tongue.items) || []
    var tongueRows = twisters.map(function (t) {
      return '<div class="twister"><div class="between"><div><b class="korean">' + esc(t.kr) + '</b>' +
        '<div class="small muted">' + esc(t.zh) + ' · ' + esc(t.focus) + '</div></div>' +
        '<span class="chip">L' + esc(t.level) + '</span></div>' +
        (t.tip ? '<div class="tiny muted" style="margin-top:4px">' + esc(t.tip) + '</div>' : '') +
        '<div class="row wrap" style="margin-top:var(--sp-1)">' +
          '<button class="btn ghost small" data-say="' + esc(t.kr) + '">♪ 正常速度</button>' +
          (t.slowReady ? '<button class="btn ghost small" data-file="' + esc(t.audio_slow) + '" data-label="' + esc(t.kr) + ' · 慢速">♪ 慢速</button>' : '') +
        '</div></div>'
    }).join('')
    return '<div class="page">' +
      pageHead({
        back: '今日',
        eyebrow: 'Practice · 本机',
        title: '练习中心',
        desc: '只排到期和反复错的卡；到点就停，不把复习拖成负担。',
        right: '<span class="chip">到期 ' + dueTotal + ' · 可排 ' + dueToday + ' / 上限 ' + cap + '</span>'
      }) +
      '<section class="soft practice-card">' +
        '<div class="between"><h2>按时间组卷</h2><span class="small muted">每张约 40 秒</span></div>' +
        '<div class="practice-actions">' +
          '<button class="btn primary" data-action="practice-start" data-min="5">5 分钟<small>8 张</small></button>' +
          '<button class="btn ghost" data-action="practice-start" data-min="10">10 分钟<small>16 张</small></button>' +
          '<button class="btn ghost" data-action="practice-start" data-min="20">20 分钟<small>32 张</small></button>' +
        '</div>' +
        '<p class="tiny muted">优先到期卡，再补忘记 2 次以上的薄弱卡；不加入新卡。' +
          (carry ? '今天到期 ' + dueTotal + ' 张，超过每日上限 ' + cap + ' 张，已顺延 ' + carry + ' 张到明天。' : '') + '</p>' +
      '</section>' +
      mistakeSection +
      '<section class="soft" style="margin-top:var(--sp-4)">' +
        '<div class="between"><h2>专项题型</h2><span class="small muted">不计复习进度</span></div>' +
        '<div class="drill-grid">' +
          Object.keys(DRILL_META).map(function (k) {
            var d = DRILL_META[k]
            return '<button class="btn ghost" data-action="drill-start" data-mode="' + k + '">' + esc(d.title) + '<small>' + d.count + ' 题</small></button>'
          }).join('') +
        '</div>' +
        '<p class="tiny muted">听写、填空、排序、听音选字；每组约 2–4 分钟，错题自动收进下方。</p>' +
      '</section>' +
      '<section class="soft" style="margin-top:var(--sp-4)">' +
        '<div class="between"><h2>40 音收官 · 绕口令</h2><span class="small muted">' + twisters.length + ' 条</span></div>' +
        '<p class="tiny muted" style="margin:var(--sp-1) 0 0">三条按难度排：先跟正常速度各三遍，再回慢速逐字纠正。哪句读不顺，就回字母页看对应的口型与记法。</p>' +
        '<div style="margin-top:var(--sp-2)">' + tongueRows + '</div>' +
      '</section>' +
      '<section class="soft" style="margin-top:var(--sp-4)">' +
        '<div class="between"><h2>未来 7 天复习负载</h2><span class="small muted">今天 ' + dueTotal + ' 张</span></div>' +
        '<div class="load-chart">' + forecastRows + '</div>' +
        '<p class="tiny muted">到期量突然抬高时，先做 5 分钟短组，不要一次清空。</p>' +
      '</section>' +
      '<section class="soft" style="margin-top:var(--sp-4)">' +
        '<div class="between"><h2>薄弱卡</h2><span class="small muted">' + leeches.length + ' 张</span></div>' +
        (leechRows || '<p class="muted small" style="margin:8px 0 0">还没有反复忘记的卡。</p>') +
      '</section>' +
      '<div class="footer-note">练习中心不替代新课：先勾完今日三段计划，再用它补漏洞。错题区固定在最上方专项之前，做完测验回来先清错题。</div>' +
      '</div>'
  }

  /* ---------- 今日手账 / 写作 / 生词本 / 微阅读 / 30 天后延展 ---------- */
  var mistakeFilter = 'all'
  var writingPattern = null
  var writingPick = null
  var writingText = ''
  var writingFilter = 'week'
  var writingDraftTimer = null
  var journalSaveTimer = null
  function flushJournalDraft() {
    var el = document.getElementById('journalNote')
    if (!el) return
    if (journalSaveTimer) { clearTimeout(journalSaveTimer); journalSaveTimer = null }
    var jd = el.dataset.date || dateKey()
    var val = String(el.value || '')
    var curVal = (state.journal.notes && state.journal.notes[jd]) || ''
    if (val === curVal) return
    if (!state.journal.notes) state.journal.notes = {}
    if (!state.journal.savedAt || typeof state.journal.savedAt !== 'object') state.journal.savedAt = {}
    if (val.trim()) { state.journal.notes[jd] = val; state.journal.savedAt[jd] = new Date().toISOString() }
    else { delete state.journal.notes[jd]; delete state.journal.savedAt[jd] }
    save()
  }
  function flushDrafts() {
    flushJournalDraft()
    flushWritingDraft()
    flushWritingLabDraft()
  }
  var wbQuiz = null

  function journalTodayWords(day) {
    var out = [], seen = {}
    function push(c, isNew) {
      var kr = c.prompt
      if (!kr || seen[kr]) return
      seen[kr] = 1
      out.push({ kr: kr, zh: (c.answer && c.answer.zh) || '', audio: !!(C.audioMap && C.audioMap[kr]), isNew: !!isNew })
    }
    ;(CARDS || []).filter(function (c) { return c.day === day && /^vocab/.test(c.deck || '') }).forEach(function (c) { push(c, true) })
    if (out.length < 3) {
      ;(CARDS || []).filter(function (c) { return /^vocab/.test(c.deck || '') && c.day < day }).forEach(function (c) { if (out.length < 3) push(c, false) })
    }
    return out.slice(0, 3)
  }

  function journalView(dayParam) {
    var todayN = dayIndex()
    var req = Number(dayParam)
    var day = req >= 1 && req <= 30 ? Math.min(req, todayN) : todayN
    var isToday = day === todayN
    var dk = dateKeyOfDay(day)
    var p = PLAN[day - 1] || {}
    var planDone = planDoneFor(dk)
    var doneCount = planDone.filter(Boolean).length
    var words = journalTodayWords(day)
    var dlgKeys = Object.keys(DIALOGUES)
    var dlgKey = dlgKeys.length ? dlgKeys[(day - 1) % dlgKeys.length] : ''
    var dlg = DIALOGUES[dlgKey]
    var notes = state.journal.notes || {}
    var saveMap = state.journal.savedAt && typeof state.journal.savedAt === 'object' ? state.journal.savedAt : {}
    var note = notes[dk] || ''
    var savedAt = saveMap[dk] || ''
    var taken = !!((state.journal.taken || {})[day])
    // 今日盖章只由「三段计划 3/3」决定；历史日期沿用已写入的盖章记录
    if (isToday) taken = doneCount >= 3
    var dots = ''
    for (var d = 1; d <= 30; d++) {
      var ddk = dateKeyOfDay(d)
      var hasNote = !!notes[ddk]
      var stamped = d === todayN ? (doneCount >= 3) : !!((state.journal.taken || {})[d])
      var dcls = 'dot' + (stamped ? ' done' : '') + (d === day ? ' now' : '')
      if (d <= todayN) {
        dots += '<button type="button" class="dot jdot' + (stamped ? ' done' : '') + (d === day ? ' now' : '') + (hasNote ? ' has-note' : '') + '" data-nav="journal/' + d + '" aria-label="第 ' + d + ' 天' + (stamped ? '，已盖章' : '') + (hasNote ? '，有笔记' : '') + '" title="D' + d + (hasNote ? ' · 有笔记' : '') + '">' + (hasNote ? '✎' : d) + '</button>'
      } else {
        dots += '<span class="' + dcls + '" title="D' + d + ' 未解锁" aria-hidden="true"></span>'
      }
    }
    var hasKb = true
    return '<div class="page journal-page">' +
      pageHead({ back: isToday ? '今日' : '今日手账', eyebrow: 'Journal · 第 ' + day + ' 天' + (isToday ? ' · 今天' : ' · 历史'), title: isToday ? '今日手账' : '手账 · D' + day, desc: isToday ? '今日 3 个词、今日一句、一段对话和一句自己写的话；三段计划 3/3 才盖章。' : '回看或补写第 ' + day + ' 天的手账；笔记自动保存在本机，不会改变当天的盖章。', right: '<span class="chip">' + (taken ? '已盖章 · D' + day : (isToday ? doneCount + '/3 计划' : '未盖章')) + '</span>' }) +
      '<section class="soft journal-head">' +
        '<div class="between"><div><div class="eyebrow">' + esc(p.title || '') + '</div><div class="small muted">' + esc((C.plan.weeks[p.week - 1] || {}).goal || '') + '</div></div>' + stickerSvg('journal', day) + '</div>' +
        '<div class="example-chips" style="margin-top:var(--sp-3)"><span class="chip">新内容 · ' + esc(p.input || '') + '</span><span class="chip">开口 · ' + esc(p.output || '') + '</span></div>' +
      '</section>' +
      '<section class="soft" style="margin-top:var(--sp-3)"><div class="between"><h2>' + (isToday ? '今日 3 个词' : '当天 3 个词') + '</h2><span class="tiny muted">今日新词优先，不足从已学词补位；点词卡拆读</span></div>' +
        (words.length ? '<div class="journal-words">' + words.map(function (w) {
          return '<div class="journal-word"><button class="jword-main" data-nav="' + esc(decodeHref(w.kr, w.zh, '今日手账')) + '"><b class="korean">' + esc(w.kr) + '</b><span>' + esc(w.zh) + (w.isNew ? '' : ' · 复习') + '</span></button>' +
            '<span class="row tight">' + (w.audio ? '<button class="icon-btn" data-say="' + esc(w.kr) + '" aria-label="播放">♪</button>' : '') + wordbookStar(w.kr, w.zh) + '</span></div>'
        }).join('') + '</div>' : '<p class="small muted">这一天没有词汇卡，去场景句里找 3 个词收进生词本。</p>') +
      '</section>' +
      (p.takeaway ? '<section class="takeaway-card' + (taken ? ' is-taken' : '') + '" style="margin-top:var(--sp-3)"><div class="between"><div><div class="eyebrow">今日一句 · D' + day + '</div><div class="takeaway-kr korean">' + esc(p.takeaway.kr) + '</div><div class="small muted">' + esc(p.takeaway.zh) + '</div></div>' +
        '<span class="row tight">' + (C.audioMap && C.audioMap[p.takeaway.kr] ? '<button class="play" data-say="' + esc(p.takeaway.kr) + '" aria-label="播放">♪</button>' : '') + '<button class="btn ghost small" data-nav="' + esc(decodeHref(p.takeaway.kr, p.takeaway.zh, '今日手账')) + '">拆读</button></span></div>' +
        '<div class="takeaway-foot"><span class="takeaway-stamp">' + (taken ? '已盖章 · D' + day : (isToday ? '勾完三段计划 · 盖今日章' : '当天未完成三段计划')) + '</span><button class="btn ghost small" data-nav="speak">跟读</button></div></section>' : '') +
      (dlg ? '<section class="soft" style="margin-top:var(--sp-3)"><div class="between"><div><div class="eyebrow">当天对话</div><h3 style="margin-top:2px">' + esc(dlg.title) + '</h3><div class="tiny muted">' + dlg.steps.length + ' 轮 · 跟着说一遍</div></div><button class="btn primary small" data-nav="dialogue/' + esc(dlgKey) + '">去对话</button></div></section>' : '') +
      '<section class="soft" style="margin-top:var(--sp-3)"><div class="between"><h2>手账笔记</h2><span class="tiny muted">自动保存 · 只在本机</span></div>' +
        '<p class="small muted" style="margin:8px 0">用当天学到的句型或场景句，写一句你想说的话；输入时自动保存，也可以手动保存。</p>' +
        '<label class="sr-only" for="journalNote">手账笔记：自己写一句</label>' +
        '<textarea id="journalNote" class="drill-input journal-note" data-date="' + esc(dk) + '" data-day="' + day + '" rows="3" placeholder="예: 저는 오늘 커피를 마셨어요.">' + esc(note) + '</textarea>' +
        (hasKb ? '<div class="row wrap" style="margin-top:var(--sp-2)"><button class="btn ghost small" data-action="hkb-toggle" data-for="journalNote">⌨ 韩语屏幕键盘</button></div>' + hkbHtml('journalNote') : '') +
        '<div class="row wrap" style="margin-top:var(--sp-2)"><button class="btn primary small" data-action="journal-save" data-date="' + esc(dk) + '" data-day="' + day + '">保存这条笔记</button><button class="btn ghost small" data-nav="writing/' + esc(writingDefaultPatternId()) + '">去写作练习</button>' +
          '<span class="tiny muted" id="journalSaveState">' + (note ? '已保存' + (savedAt ? ' ' + esc(String(savedAt).slice(11, 16)) : '') : '还没写 · 输入时自动保存') + '</span></div>' +
      '</section>' +
      '<section class="weekstrip" style="margin-top:var(--sp-3)"><div class="between"><h2>30 天手账</h2><span class="small muted">已盖 ' + Object.keys(state.journal.taken || {}).filter(function (k) { return state.journal.taken[k] }).length + ' / 30 · 点日期回看</span></div><div class="dots jdots">' + dots + '</div></section>' +
      '<div class="footer-note">手账只在本机保存；换机前导出 .h30 一起带走。点已过的日期可回看或补写笔记，盖章只由当天三段计划 3/3 决定。</div>' +
      '</div>'
  }

  function writingDefaultPatternId() {
    var pats = (C.grammar && C.grammar.patterns) || []
    if (!pats.length) return ''
    var day = dayIndex()
    var exact = pats.filter(function (x) { return x.day === day })[0]
    if (exact) return exact.id
    var upto = pats.filter(function (x) { return x.day <= day })
    return (upto.length ? upto[upto.length - 1] : pats[0]).id
  }
  function writingDraftOf(id) {
    var d = state.writing && state.writing.drafts
    return d && typeof d === 'object' && !Array.isArray(d) && typeof d[id] === 'string' ? d[id] : ''
  }
  function saveWritingDraftSoon() {
    if (writingDraftTimer) clearTimeout(writingDraftTimer)
    writingDraftTimer = setTimeout(function () {
      writingDraftTimer = null
      if (!writingPattern) return
      if (!state.writing.drafts || typeof state.writing.drafts !== 'object' || Array.isArray(state.writing.drafts)) state.writing.drafts = {}
      if (writingText) state.writing.drafts[writingPattern] = writingText
      else delete state.writing.drafts[writingPattern]
      save()
    }, 350)
  }
  function flushWritingDraft() {
    if (writingDraftTimer) { clearTimeout(writingDraftTimer); writingDraftTimer = null }
    var el = document.getElementById('writingInput')
    if (!el || !writingPattern) return
    writingText = el.value
    if (!state.writing.drafts || typeof state.writing.drafts !== 'object' || Array.isArray(state.writing.drafts)) state.writing.drafts = {}
    if (writingText) state.writing.drafts[writingPattern] = writingText
    else delete state.writing.drafts[writingPattern]
    save()
  }
  function captureWritingInput() {
    var el = document.getElementById('writingInput')
    if (el) writingText = el.value
    return writingText
  }

  function writingView(patternId) {
    var patterns = (C.grammar && C.grammar.patterns) || []
    if (!patterns.length) return '<div class="page">' + pageHead({ back: '练习中心', title: '写作练习', desc: '句库为空。' }) + '</div>'
    var day = dayIndex()
    var want = patternId || writingPattern || writingDefaultPatternId()
    var p = patterns.filter(function (x) { return x.id === want })[0] || patterns.filter(function (x) { return x.id === writingDefaultPatternId() })[0] || patterns[0]
    if (writingPattern !== p.id) {
      writingPattern = p.id
      writingPick = null
      writingText = writingDraftOf(p.id)
    }
    var picked = writingPick
    var last = (state.writing.runs || []).filter(function (r) { return r.pattern === p.id }).slice(-1)[0]
    var wkStart = Math.floor((day - 1) / 7) * 7 + 1
    var wkEnd = wkStart + 6
    var learnedN = patterns.filter(function (x) { return x.day <= day }).length
    var weekN = patterns.filter(function (x) { return x.day >= wkStart && x.day <= wkEnd }).length
    var filters = [
      { k: 'week', label: '本周 ' + weekN },
      { k: 'learned', label: '已学 ' + learnedN },
      { k: 'all', label: '全部 ' + patterns.length }
    ]
    var filterBar = filters.map(function (f) {
      return '<button type="button" class="chip' + (writingFilter === f.k ? ' on' : '') + '" data-action="writing-filter" data-filter="' + f.k + '" aria-pressed="' + (writingFilter === f.k ? 'true' : 'false') + '">' + esc(f.label) + '</button>'
    }).join('')
    var list = patterns.filter(function (x) {
      if (writingFilter === 'all') return true
      if (writingFilter === 'learned') return x.day <= day
      return x.day >= wkStart && x.day <= wkEnd
    })
    if (!list.some(function (x) { return x.id === p.id })) list = [p].concat(list)
    var patChips = list.map(function (x) {
      return '<button type="button" class="chip' + (x.id === p.id ? ' on' : '') + '" data-action="writing-pattern" data-pattern="' + esc(x.id) + '" aria-pressed="' + (x.id === p.id ? 'true' : 'false') + '">' + esc(x.pattern) + '<span class="tiny">D' + x.day + '</span></button>'
    }).join('')
    var subs = (p.substitutions || []).map(function (w) {
      return '<button type="button" class="chip' + (picked === w ? ' on' : '') + '" data-action="writing-pick" data-word="' + esc(w) + '" aria-pressed="' + (picked === w ? 'true' : 'false') + '">' + esc(w) + '</button>'
    }).join('')
    var refs = (p.examples || []).map(function (ex, ei) {
      return '<li><span class="k korean">' + esc(ex.kr) + '</span><span class="z">' + esc(ex.zh) + '</span>' +
        '<span class="row tight"><button class="chip" data-nav="' + esc(decodeHref(ex.kr, ex.zh, p.pattern, { k: 'grammar', id: p.id, i: ei })) + '">拆读</button>' +
        '<button class="icon-btn" data-say="' + esc(ex.kr) + '" aria-label="播放">♪</button></span></li>'
    }).join('')
    var history = (state.writing.runs || []).filter(function (r) { return r.pattern === p.id }).slice(-4).reverse().map(function (r) {
      return '<div class="mistake-row"><div class="mistake-copy"><div class="k korean">' + esc(r.text) + '</div><div class="tiny muted">' + esc(String(r.at).slice(0, 16).replace('T', ' ')) + (r.ok ? ' · 句子里已出现替换词' : ' · 句子里还没出现替换词') + '</div></div><span class="chip">' + (r.ok ? '已含词' : '再对照') + '</span></div>'
    }).join('')
    return '<div class="page writing-page">' +
      pageHead({ back: '今日', eyebrow: 'Writing · 句型造句', title: '写作练习', desc: '选一个替换词，套进公式写完整句；草稿自动保存；本地只检查是否用上替换词，不是语法评分。', right: '<span class="chip">' + patterns.length + ' 句型</span>' }) +
      '<div class="writing-picker">' +
        '<div class="row wrap writing-filter">' + filterBar + '</div>' +
        '<div class="scenechips" id="writingPatternStrip" aria-label="句型列表">' + patChips + '</div>' +
      '</div>' +
      '<section class="soft writing-editor" style="margin-top:var(--sp-3)">' +
        '<div class="between"><div><div class="eyebrow">D' + p.day + ' · ' + esc(p.zh) + '</div><h2 class="korean" style="margin-top:2px">' + esc(p.pattern) + '</h2></div><span class="chip">' + esc(p.function || '') + '</span></div>' +
        '<div class="formula">' + esc(p.formula) + '</div>' +
        '<h3 style="margin-top:var(--sp-4)">选一个替换词</h3>' +
        '<div class="example-chips">' + subs + '</div>' +
        '<p class="tiny muted" style="margin-top:var(--sp-2)">' + (picked ? '已选 <b class="korean">' + esc(picked) + '</b>：把它写进句子里，按公式变形成完整一句。' : '先点一个替换词，再在下面写句子；切句型会保留草稿。') + '</p>' +
        '<label class="sr-only" for="writingInput">写一句韩语</label>' +
        '<textarea id="writingInput" class="drill-input journal-note" data-pattern="' + esc(p.id) + '" rows="3" placeholder="把想说的话写成一句韩语……">' + esc(writingText) + '</textarea>' +
        '<div class="row wrap" style="margin-top:var(--sp-2)"><button class="btn ghost small" data-action="hkb-toggle" data-for="writingInput">⌨ 韩语屏幕键盘</button></div>' + hkbHtml('writingInput') +
        '<div class="row wrap" style="margin-top:var(--sp-2)"><button class="btn primary small" data-action="writing-submit">提交这一句</button><button class="btn ghost small" data-action="writing-clear">清空草稿</button>' +
          (last ? '<span class="tiny muted">上次：' + (last.ok ? '已包含替换词' : '还没出现替换词') + '</span>' : '') + '</div>' +
        (last ? '<div class="practice-box writing-result" style="margin-top:var(--sp-3)"><b>' + (last.ok ? '检查：句子里已包含所选替换词' : '检查：句子里还没出现所选替换词') + '</b><p class="small">你写：<span class="korean">' + esc(last.text) + '</span></p><p class="tiny muted">这只是「文本里是否出现替换词」的本地检查，不代表语法正确；请对照下面 5 个参考句再读一遍、改一改。</p></div>' : '') +
      '</section>' +
      '<section class="soft writing-refs" style="margin-top:var(--sp-3)"><div class="between"><h2>参考句</h2><span class="tiny muted">点 ♪ 听，点拆读看词</span></div><ul class="examples grammar-examples">' + refs + '</ul></section>' +
      (history ? '<section class="soft writing-history" style="margin-top:var(--sp-3)"><div class="between"><h2>最近写的</h2><span class="tiny muted">' + (state.writing.runs || []).filter(function (r) { return r.pattern === p.id }).length + ' 条</span></div>' + history + '</section>' : '') +
      '<div class="footer-note">写作草稿和记录只保存在本机；切句型不丢草稿。一次只显示本周句型，可切到已学或全部。</div>' +
      '</div>'
  }

  function wordbookView() {
    var list = state.wordbook || []
    var wbGradeText = { know: '认识', fuzzy: '模糊', unknown: '不认识' }
    if (wbQuiz) {
      if (wbQuiz.done) {
        var st = wbQuiz.stats || { know: 0, fuzzy: 0, unknown: 0 }
        return '<div class="page">' +
          pageHead({ back: '生词本', eyebrow: 'Wordbook · 闪卡', title: '这一轮过完了', desc: '按三档标记：认识 / 模糊 / 不认识；乱序出卡，避免按列表顺序背。' }) +
          '<section class="soft practice-card"><div class="result-head"><div class="big">' + (st.know || 0) + '</div><div><b>认识</b><p class="tiny muted">共 ' + wbQuiz.order.length + ' 张</p></div></div>' +
          '<div class="row wrap" style="margin-top:var(--sp-3)"><span class="chip">模糊 ' + (st.fuzzy || 0) + '</span><span class="chip">不认识 ' + (st.unknown || 0) + '</span></div>' +
          '<div class="row wrap" style="margin-top:var(--sp-3)">' +
            ((wbQuiz.weak || []).length ? '<button class="btn primary small" data-action="wordbook-quiz-weak">再练模糊/不认识（' + wbQuiz.weak.length + '）</button>' : '') +
            '<button class="btn ghost small" data-action="wordbook-quiz-start">再来一轮（乱序全部）</button>' +
            '<button class="btn ghost small" data-action="wordbook-quiz-exit">回生词本</button>' +
          '</div></section></div>'
      }
      var order = wbQuiz.order || []
      var wb = list[order[wbQuiz.idx]]
      if (!wb) { wbQuiz = null; return wordbookView() }
      return '<div class="page">' +
        pageHead({ back: '生词本', eyebrow: 'Wordbook · 闪卡', title: '生词本自测', desc: '看韩语回想中文，翻面后按「认识 / 模糊 / 不认识」标记；下一张继续。' }) +
        '<div class="sessionbar"><span>' + (wbQuiz.idx + 1) + ' / ' + order.length + '</span><div class="bar"><i style="width:' + fillWidth(Math.round((wbQuiz.idx + 1) / order.length * 100)) + '%"></i></div><span>生词本</span></div>' +
        '<section class="card flash"><div class="meta"><span class="chip">生词本</span><span class="chip">' + (wbQuiz.reveal ? '已翻面 · 请标记' : '先回想') + '</span></div>' +
          '<div class="prompt korean">' + esc(wb.kr) + '</div>' +
          (wbQuiz.reveal ? '<div class="hint" style="font-size:18px;margin-top:var(--sp-3)">' + esc(wb.zh || '（未填释义）') + '</div>' : '') +
          '<div class="row wrap" style="margin-top:var(--sp-4)">' +
            (wb.audio !== false && C.audioMap && C.audioMap[wb.kr] ? '<button class="btn ghost small" data-say="' + esc(wb.kr) + '">♪ 听发音</button>' : '') +
            (!wbQuiz.reveal ? '<button class="btn primary small" data-action="wordbook-reveal">翻面看释义</button>' : '') +
            '<button class="btn ghost small" data-action="wordbook-quiz-exit">退出</button>' +
          '</div>' +
          (wbQuiz.reveal ? '<div class="wb-grade-row" role="group" aria-label="回忆程度">' +
            '<button class="btn primary small" data-action="wordbook-grade" data-wb-grade="know">✓ 认识</button>' +
            '<button class="btn ghost small" data-action="wordbook-grade" data-wb-grade="fuzzy">~ 模糊</button>' +
            '<button class="btn ghost small" data-action="wordbook-grade" data-wb-grade="unknown">✕ 不认识</button>' +
          '</div>' : '') +
        '</section></div>'
    }
    var rows = list.slice().reverse().map(function (w) {
      return '<div class="journal-word"><button class="jword-main" data-nav="' + esc(decodeHref(w.kr, w.zh, '生词本')) + '"><b class="korean">' + esc(w.kr) + '</b><span>' + esc(w.zh || '点开查义') + '</span></button>' +
        '<span class="row tight">' + (C.audioMap && C.audioMap[w.kr] ? '<button class="icon-btn" data-say="' + esc(w.kr) + '" aria-label="播放">♪</button>' : '') +
        '<button class="icon-btn" data-action="wordbook-to-card" data-kr="' + esc(w.kr) + '" aria-label="转成自定义卡片" title="转成自定义卡片">＋</button>' +
        '<button class="icon-btn" data-action="wordbook-del" data-kr="' + esc(w.kr) + '" aria-label="移出生词本">×</button></span></div>'
    }).join('')
    var cardCount = (state.customCards || []).filter(function (c) { return /^wordbook:/.test(String(c.refId || '')) }).length
    return '<div class="page">' +
      pageHead({ back: '今日', eyebrow: 'Wordbook · 本机', title: '生词本', desc: '从拆读、场景句、搜索和手账里点 ☆ 收藏的词；只在本机，不联网。', right: '<span class="chip">' + list.length + ' 词</span>' }) +
      (list.length
        ? '<div class="row wrap" style="margin:0 0 var(--sp-3)"><button class="btn primary small" data-action="wordbook-quiz-start">开始闪卡自测（乱序·三档）</button>' +
          '<button class="btn ghost small" data-action="wordbook-all-cards">一键转自定义卡片（' + list.length + ' 词' + (cardCount ? ' · 已有 ' + cardCount + ' 张' : '') + '）</button>' +
          '<button class="btn ghost small" data-nav="typing">去打字练习</button><button class="btn ghost small" data-nav="cards">去卡片复习</button></div>' +
          '<div class="journal-words">' + rows + '</div>'
        : '<section class="soft empty-state"><h2>还没有生词</h2><p class="muted small">在拆读里点词查义后点「☆ 收进生词本」，或在搜索词汇时点 ☆。</p><div class="row wrap"><button class="btn primary small" data-nav="decode">去拆读</button><button class="btn ghost small" data-nav="search">去搜索</button></div></section>') +
      '<div class="footer-note">闪卡自测乱序出卡、三档标记（认识 / 模糊 / 不认识），不写入 SRS 进度；需要复习调度可一键转成自定义卡片（已转过的词不会重复添加）。</div>' +
      '</div>'
  }

  var readingZhHidden = true
  function readingProgress(storyId) {
    var all = state.reading.progress && typeof state.reading.progress === 'object' ? state.reading.progress : {}
    var x = all[storyId] && typeof all[storyId] === 'object' ? all[storyId] : {}
    return { heard: x.heard && typeof x.heard === 'object' ? x.heard : {}, decoded: x.decoded && typeof x.decoded === 'object' ? x.decoded : {} }
  }
  function readingMark(storyId, idx, type) {
    if (!storyId || !state.reading) return
    if (!state.reading.progress || typeof state.reading.progress !== 'object') state.reading.progress = {}
    if (!state.reading.progress[storyId]) state.reading.progress[storyId] = { heard: {}, decoded: {} }
    var p = state.reading.progress[storyId]
    if (!p.heard) p.heard = {}
    if (!p.decoded) p.decoded = {}
    if (type === 'decoded') p.decoded[String(idx)] = 1
    else p.heard[String(idx)] = 1
    save()
  }
  function readingQuizData(story, stories) {
    var sents = (story && story.sentences) || []
    if (!sents.length) return null
    var qi = sents.length - 1
    var line = sents[qi]
    var opts = [line.zh]
    var pool = []
    ;(stories || []).forEach(function (s) {
      (s.sentences || []).forEach(function (x) {
        if (x.zh && x.zh !== line.zh && pool.indexOf(x.zh) < 0) pool.push(x.zh)
      })
    })
    var seed = String(story.id || '').length + sents.length
    for (var k = 0; opts.length < 3 && k < pool.length; k++) {
      var cand = pool[(seed + k * 3) % pool.length]
      if (opts.indexOf(cand) < 0) opts.push(cand)
    }
    var rot = seed % opts.length
    opts = opts.slice(rot).concat(opts.slice(0, rot))
    return { qi: qi, line: line, options: opts, answer: line.zh }
  }

  /* ---------- 0.35.0 分级阅读 12 篇 + 我的文章 ---------- */
  var TOR_RP_LEVELS = ['入门', '初级', '进阶', '中高级', '高级', '精通']
  function torReadingPlusArticles() { return torArr((torData().readingPlus || {}).articles) }
  function torReadingDispatch(storyId, stories) {
    var arts = torReadingPlusArticles()
    var mine = torArr(state.myArticles.items)
    if (storyId) {
      var art = arts.filter(function (a) { return a.id === storyId })[0]
      if (art) return torPlusArticleView(art)
      var m = mine.filter(function (x) { return x.id === storyId })[0]
      if (m) return torMyArticleView(m)
      var st = stories.filter(function (s) { return s.id === storyId })[0]
      if (st) return null
      return '<div class="page">' + pageHead({ back: '阅读拓展', title: '没有这篇阅读', desc: '链接里的文章不存在。' }) + '<button class="btn primary" data-nav="reading">回阅读列表</button></div>'
    }
    return torReadingListView(stories, arts, mine)
  }
  function torReadingListView(stories, arts, mine) {
    var tab = TOR_UI.readTab || 'graded'
    var donePlus = arts.filter(function (a) { return state.readingPlus.done[a.id] }).length
    var doneBase = stories.filter(function (s) { return state.reading.read[s.id] }).length
    var tabs = '<div class="tor-tabs tor-tabs-wrap">' +
      '<button type="button" class="chip' + (tab === 'graded' ? ' on' : '') + '" data-action="tor-read-tab" data-tab="graded">分级阅读 · ' + (stories.length + arts.length) + '</button>' +
      '<button type="button" class="chip' + (tab === 'mine' ? ' on' : '') + '" data-action="tor-read-tab" data-tab="mine">我的文章' + (mine.length ? ' · ' + mine.length : '') + '</button>' +
      '<button type="button" class="chip' + (tab === 'fav' ? ' on' : '') + '" data-action="tor-read-tab" data-tab="fav">收藏句子 · ' + torArr(state.readingPlus.fav).length + '</button></div>'
    var body = ''
    if (tab === 'mine') {
      var myDraftTitle = TOR_UI.myArticleTitle || '', myDraftText = TOR_UI.myArticleDraft || ''
      body = '<section class="soft tor-card"><div class="eyebrow">我的文章</div><h2 style="margin-top:2px">粘贴或导入 txt，自动切句</h2>' +
        '<p class="small muted" style="margin:8px 0 0">适合放自己读过的短文、课文或歌词；按换行和句末标点自动切句，逐句可朗读（有离线音轨的句子）和拆读，只存本机。</p>' +
        '<label class="sr-only" for="torMyArticleTitle">文章标题</label><input id="torMyArticleTitle" class="drill-input tor-input" type="text" value="' + torEsc(myDraftTitle) + '" placeholder="文章标题（可不填）">' +
        '<label class="sr-only" for="torMyArticleInput">文章正文</label><textarea id="torMyArticleInput" class="drill-input tor-textarea" rows="5" placeholder="粘贴韩语文章，或选一个 .txt 文件…">' + torEsc(myDraftText) + '</textarea>' +
        '<div class="row wrap" style="margin-top:var(--sp-2)"><input id="torMyArticleFile" type="file" accept=".txt,text/plain" data-native-hidden hidden class="tor-file"><label class="btn ghost small" for="torMyArticleFile">选择 .txt 文件</label><span class="small muted">仅本地读取 .txt（UTF-8）</span></div>' +
        '<button type="button" class="btn primary small" data-action="tor-myarticle-add" style="margin-top:var(--sp-2)">保存并切句</button></section>' +
        (mine.length ? '<div class="tor-mylist">' + mine.map(function (m) {
          var read = !!state.readingPlus.done[m.id]
          return '<div class="tor-myitem"><button type="button" class="tor-myopen" data-nav="reading/' + torEsc(m.id) + '"><b>' + torEsc(m.title) + '</b><span>' + torEsc((m.lines || [])[0] || '') + '…</span><small class="muted">' + (m.lines || []).length + ' 句 · ' + (read ? '已读' : '未读') + '</small></button>' +
            '<button type="button" class="icon-btn" data-action="tor-myarticle-del" data-id="' + torEsc(m.id) + '" aria-label="删除我的文章">×</button></div>'
        }).join('') + '</div>' : '<p class="small muted" style="margin-top:var(--sp-3)">还没有导入文章。</p>')
    } else if (tab === 'fav') {
      var favs = torArr(state.readingPlus.fav)
      body = favs.length ? '<div class="tor-sentfavs">' + favs.map(function (f, fi) {
        return '<div class="tor-sentfav"><div><span class="korean">' + torEsc(f.kr) + '</span><div class="small muted">' + torEsc(f.zh || '') + ' · <span class="small">' + torEsc(f.src || '') + '</span></div></div>' +
          '<span class="row tight">' + (C.audioMap && C.audioMap[f.kr] ? '<button class="icon-btn" data-say="' + torEsc(f.kr) + '">♪</button>' : '') +
          '<button class="icon-btn" data-action="tor-rp-fav-del" data-i="' + fi + '" aria-label="取消收藏句子">×</button></span></div>'
      }).join('') + '</div>' : '<p class="small muted" style="margin-top:var(--sp-3)">还没有收藏句子；在分级阅读里点句子右侧 ☆ 收藏。</p>'
    } else {
      var lv = TOR_UI.readLevel || 'all'
      var levels = [['all', '全部 ' + (stories.length + arts.length)], ['base', '基础 ' + stories.length]].concat(TOR_RP_LEVELS.map(function (x) {
        return [x, x + ' ' + arts.filter(function (a) { return a.level === x }).length]
      }))
      var cards = []
      if (lv === 'all' || lv === 'base') {
        stories.forEach(function (s, i) {
          var read = !!state.reading.read[s.id]
          cards.push('<button class="quick reading-card' + (read ? ' is-read' : '') + '" data-nav="reading/' + esc(s.id) + '"><div class="t">' + stickerSvg('story', i, s.id) + '<span class="korean">' + esc(s.title) + '</span></div><div class="d">基础 · ' + esc(s.level) + ' · ' + s.sentences.length + ' 句 · ' + (read ? '已读' : '未读') + '</div></button>')
        })
      }
      if (lv === 'all' || lv !== 'base') {
        arts.filter(function (a) { return lv === 'all' || a.level === lv }).forEach(function (a) {
          var done = !!state.readingPlus.done[a.id]
          var qz = state.readingPlus.quiz && state.readingPlus.quiz[a.id]
          cards.push('<button type="button" class="quick reading-card' + (done ? ' is-read' : '') + '" data-nav="reading/' + torEsc(a.id) + '"><div class="t"><span class="korean">' + torEsc(a.title) + '</span></div><div class="d">' + torEsc(a.level) + ' · ' + torEsc(a.titleZh) + ' · ' + a.sentences.length + ' 句 · ' + (done ? '已读' : '未读') + (qz && qz.ok ? ' · 已答对' : '') + '</div></button>')
        })
      }
      body = '<div class="between" style="margin-top:var(--sp-2)"><span class="small muted">基础 ' + doneBase + '/' + stories.length + ' · 分级 ' + donePlus + '/' + arts.length + '（每篇 4–6 句 · 2 题）</span></div>' +
        '<div class="tor-tabs tor-tabs-wrap tor-level-tabs" style="margin-top:var(--sp-2)">' + levels.map(function (x) {
          return '<button type="button" class="chip' + (lv === x[0] ? ' on' : '') + '" data-action="tor-read-level" data-level="' + torEsc(x[0]) + '">' + torEsc(x[1]) + '</button>'
        }).join('') + '</div>' +
        (cards.length ? '<div class="quickgrid reading-list tor-two" style="margin-top:var(--sp-2)">' + cards.join('') + '</div>' : '<p class="small muted" style="margin-top:var(--sp-3)">这个难度暂时没有文章。</p>')
    }
    return '<div class="page reading-page">' +
      pageHead({ back: '今日', eyebrow: 'Reading · 分级阅读', title: '阅读拓展', desc: '基础 8 篇 + 分级 12 篇（入门 → 精通，每篇 2 题）+ 我的文章，逐句听、点词、拆读、收藏句子。', right: '<span class="chip">' + (doneBase + donePlus) + ' / ' + (stories.length + arts.length) + '</span>' }) +
      tabs + '<div style="margin-top:var(--sp-3)">' + body + '</div>' +
      '<details class="soft tor-guide-fold" style="margin-top:var(--sp-3)"><summary>阅读方法：先盲听整篇，再逐句听、点词、拆读，最后做 2 题</summary><p class="small muted" style="margin:var(--sp-2) 0 0">按难度挑一篇，先盲听整篇，再逐句点 ♪ 和拆读，最后做 2 道理解题；也可以导入自己的韩语文章。想查词可去词典。<button type="button" class="btn ghost small" data-nav="dictionary">去词典</button></p></details>' +
      '<div class="footer-note">分级阅读 12 篇与题目为自写原创、音频随包离线；我的文章只存本机，不做翻译和 AI 讲解。</div></div>'
  }
  function torPlusArticleView(a) {
    var done = !!state.readingPlus.done[a.id]
    var qz = (state.readingPlus.quiz && state.readingPlus.quiz[a.id]) || {}
    var quizRes = qz.answers || {}
    var hidden = readingZhHidden
    var linesHtml = a.sentences.map(function (line, i) {
      var fkey = a.id + '|' + i
      var faved = torArr(state.readingPlus.fav).some(function (f) { return f.kr === line.kr && f.zh === line.zh })
      var openWords = TOR_UI.readWordsFor === fkey
      var wordRow = ''
      if (openWords) {
        var toks = String(line.kr || '').split(/\s+/).filter(Boolean)
        wordRow = '<div class="tor-wordchips">' + toks.map(function (w) {
          var clean = w.replace(/[.,!?~"'“”‘’()]/g, '')
          return '<button type="button" class="chip korean" data-action="tor-rp-word" data-word="' + torEsc(clean) + '" data-aid="' + torEsc(a.id) + '" data-i="' + i + '">' + torEsc(w) + '</button>'
        }).join('') + '</div>'
        if (TOR_UI.readWord && TOR_UI.readWord.aid === a.id && TOR_UI.readWord.i === i) {
          var wd = TOR_UI.readWord
          wordRow += '<div class="practice-box tor-wordbox"><b class="korean">' + torEsc(wd.kr) + '</b> <span>' + torEsc(wd.zh) + '</span>' +
            '<div class="row wrap" style="margin-top:var(--sp-2)">' + (C.audioMap && C.audioMap[wd.kr] ? '<button class="btn ghost small" data-say="' + torEsc(wd.kr) + '">♪ 听词</button>' : '') +
            '<button class="btn ghost small" data-nav="' + torEsc(decodeHref(wd.kr, wd.zh, a.title)) + '">拆读</button>' +
            '<button class="btn ghost small" data-nav="dictionary">去词典</button></div></div>'
        }
      }
      return '<div class="reading-line">' +
        '<span class="reading-n" aria-label="第 ' + (i + 1) + ' 句">' + (i + 1) + '</span>' +
        '<div class="reading-copy"><div class="korean reading-kr">' + torEsc(line.kr) + '</div>' +
        '<div class="small muted reading-zh' + (hidden ? ' is-hidden' : '') + '">' + torEsc(line.zh) + '</div>' + wordRow + '</div>' +
        '<div class="reading-actions">' + (C.audioMap && C.audioMap[line.kr] ? '<button class="icon-btn" data-say="' + torEsc(line.kr) + '" aria-label="播放第 ' + (i + 1) + ' 句">♪</button>' : '') +
        '<button type="button" class="chip" data-action="tor-rp-words" data-key="' + torEsc(fkey) + '">词</button>' +
        '<button type="button" class="icon-btn" data-action="tor-rp-sent-fav" data-aid="' + torEsc(a.id) + '" data-i="' + i + '" aria-pressed="' + (faved ? 'true' : 'false') + '" aria-label="收藏句子">' + (faved ? '★' : '☆') + '</button>' +
        '<button type="button" class="chip" data-nav="' + torEsc(decodeHref(line.kr, line.zh, a.title, { k: 'reading', id: a.id, i: i })) + '">拆读</button></div></div>'
    }).join('')
    var quizHtml = '<section class="soft tor-card" style="margin-top:var(--sp-3)"><div class="between"><h2>读懂了吗 · ' + a.quiz.length + ' 题</h2>' +
      '<span class="chip">' + (qz.ok ? '已答对' : '未全对') + '</span></div>' +
      a.quiz.map(function (q, qi) {
        var picked = quizRes[String(qi)] || null
        var qok = picked === q.answer
        return '<div class="tor-quiz-item"><div class="small" style="font-weight:600">' + (qi + 1) + '. ' + torEsc(q.q) + '</div>' +
          '<div class="reading-quiz-opts">' + q.options.map(function (opt) {
            var cls = 'chip' + (picked === opt ? (qok ? ' on' : ' wrong') : '')
            return '<button type="button" class="' + cls + '" data-action="tor-rp-quiz" data-aid="' + torEsc(a.id) + '" data-qi="' + qi + '" data-choice="' + torEsc(opt) + '">' + torEsc(opt) + '</button>'
          }).join('') + '</div>' +
          (picked ? '<p class="tiny ' + (qok ? '' : 'muted') + '" style="margin:6px 0 0">' + (qok ? '✓ 答对了。' : '✗ 正确答案：' + torEsc(q.answer)) + ' ' + torEsc(q.explain || '') + '</p>' : '') +
        '</div>'
      }).join('') + '</section>'
    var lines = a.sentences.map(function (s) { return s.kr })
    return '<div class="page reading-page">' +
      pageHead({ back: '阅读拓展', eyebrow: 'Reading · ' + torEsc(a.level) + ' · ' + a.sentences.length + ' 句', title: a.title, desc: a.titleZh + ' · 主题：' + torEsc(a.topic || '综合'), right: '<span class="chip">' + (done ? '已读' : '未读') + '</span>' }) +
      '<div class="reading-toolbar">' +
        '<button class="btn primary small" data-action="tor-rp-playall" data-aid="' + torEsc(a.id) + '">▶ 整篇连播</button>' +
        '<button class="btn ghost small" data-action="reading-zh-toggle" aria-pressed="' + (hidden ? 'true' : 'false') + '">' + (hidden ? '中文已隐藏 · 点按显示' : '中文显示中 · 点按隐藏') + '</button>' +
        '<button class="btn ' + (done ? 'ghost' : 'primary') + ' small" data-action="tor-rp-done" data-aid="' + torEsc(a.id) + '">' + (done ? '✓ 已读，再读一遍' : '读完了，标记已读') + '</button>' +
      '</div>' +
      '<section class="soft reading-lines"' + (hidden ? ' data-zh-hidden="1"' : '') + '>' + linesHtml + '</section>' +
      quizHtml + torGuide('分级阅读用法', '每篇 4–6 句，按「听整篇 → 逐句听/点词/拆读 → 做 2 题 → 标记已读」走。', ['先点整篇连播听一遍', '点句子右侧「词」可逐个点词查义，☆ 收藏好句', '做完 2 道理解题，点标记已读'], '下一篇同类', 'reading') +
      '<div class="footer-note">文章为项目自写原创；句子音频随包离线（audio/reading/' + torEsc(a.id) + '-NN.mp3）；「词」释义取自本机词典，未收录词会提示去词典。</div></div>'
  }
  function torMyArticleView(m) {
    var done = !!state.readingPlus.done[m.id]
    var hidden = readingZhHidden
    var linesHtml = (m.lines || []).map(function (ln, i) {
      return '<div class="reading-line"><span class="reading-n">' + (i + 1) + '</span>' +
        '<div class="reading-copy"><div class="korean reading-kr">' + torEsc(ln) + '</div><div class="small muted reading-zh' + (hidden ? ' is-hidden' : '') + '">（无内置译文）</div></div>' +
        '<div class="reading-actions">' + (C.audioMap && C.audioMap[ln] ? '<button class="icon-btn" data-say="' + torEsc(ln) + '" aria-label="播放">♪</button>' : '') +
        '<button type="button" class="icon-btn" data-action="tor-rp-sent-fav" data-aid="' + torEsc(m.id) + '" data-i="' + i + '" aria-label="收藏句子">☆</button>' +
        '<button type="button" class="chip" data-nav="' + torEsc(decodeHref(ln, '', m.title, { k: 'my', id: m.id, i: i })) + '">拆读</button></div></div>'
    }).join('')
    return '<div class="page reading-page">' +
      pageHead({ back: '我的文章', eyebrow: 'Reading · 我的文章 · ' + (m.lines || []).length + ' 句', title: m.title, desc: '你自己导入的韩语短文；本地切句，逐句拆读与收藏。', right: '<span class="chip">' + (done ? '已读' : '未读') + '</span>' }) +
      '<div class="reading-toolbar"><button class="btn ghost small" data-action="reading-zh-toggle">' + (hidden ? '显示译文占位' : '隐藏译文占位') + '</button>' +
      '<button class="btn ' + (done ? 'ghost' : 'primary') + ' small" data-action="tor-rp-done" data-aid="' + torEsc(m.id) + '">' + (done ? '✓ 已读' : '读完了，标记已读') + '</button></div>' +
      '<section class="soft reading-lines">' + linesHtml + '</section>' +
      '<div class="footer-note">我的文章只存本机，不做翻译；无离线音轨的句子只能拆读，有收录的句子可点 ♪ 听。</div></div>'
  }

  function readingView(storyId) {
    var stories = (C.reading && C.reading.stories) || []
    var torRead = torReadingDispatch(storyId, stories)
    if (torRead !== null) return torRead
    if (!stories.length) return '<div class="page">' + pageHead({ back: '今日', title: '微阅读', desc: '阅读内容为空。' }) + '</div>'
    var story = stories.filter(function (s) { return s.id === storyId })[0]
    if (!story) {
      return '<div class="page reading-page">' +
        pageHead({ back: '今日', eyebrow: 'Reading · 微阅读', title: '微阅读', desc: '8 篇 6 句短故事：逐句听、点词拆读、读完整篇；不是阅读器，只做短句输入。', right: '<span class="chip">' + stories.filter(function (s) { return state.reading.read[s.id] }).length + ' / ' + stories.length + ' 已读</span>' }) +
        '<div class="quickgrid reading-list">' + stories.map(function (s, i) {
          var read = !!state.reading.read[s.id]
          var prog = readingProgress(s.id)
          var heardN = Object.keys(prog.heard || {}).length
          var qz = state.reading.quiz && state.reading.quiz[s.id]
          return '<button class="quick reading-card' + (read ? ' is-read' : '') + '" data-nav="reading/' + esc(s.id) + '"><div class="t">' + stickerSvg('story', i, s.id) + '<span class="korean">' + esc(s.title) + '</span></div><div class="d">' + esc(s.titleZh) + ' · ' + esc(s.level) + ' · ' + s.sentences.length + ' 句 · ' + (read ? '已读' : '未读') + (qz && qz.ok ? ' · 已答对' : '') + (heardN ? ' · 已听 ' + heardN + '/' + s.sentences.length : '') + '</div></button>'
        }).join('') + '</div>' +
        '<div class="footer-note">每篇 6 句 A1–A2 短文，句子音频已离线内置；默认先隐中文，点「显示中文」可对照；读的时候先听，再拆，再答题。</div>' +
        '</div>'
    }
    var idx = stories.indexOf(story)
    var prev = stories[(idx - 1 + stories.length) % stories.length]
    var next = stories[(idx + 1) % stories.length]
    var read = !!state.reading.read[story.id]
    var prog = readingProgress(story.id)
    var quiz = readingQuizData(story, stories)
    var qz = (state.reading.quiz || {})[story.id] || null
    var linesHtml = story.sentences.map(function (line, i) {
      var heard = !!prog.heard[String(i)]
      var decoded = !!prog.decoded[String(i)]
      return '<div class="reading-line' + (heard ? ' is-heard' : '') + (decoded ? ' is-decoded' : '') + '" data-read-idx="' + esc(story.id) + '-' + i + '">' +
        '<span class="reading-n" aria-label="第 ' + (i + 1) + ' 句' + (heard ? '，已听' : '') + (decoded ? '，已拆读' : '') + '">' + (heard ? '✓' : (i + 1)) + '</span>' +
        '<div class="reading-copy"><div class="korean reading-kr">' + esc(line.kr) + '</div><div class="small muted reading-zh' + (readingZhHidden ? ' is-hidden' : '') + '">' + esc(line.zh) + '</div></div>' +
        '<div class="reading-actions">' + (C.audioMap && C.audioMap[line.kr] ? '<button class="icon-btn" data-say="' + esc(line.kr) + '" data-read-hear="' + esc(story.id) + '|' + i + '" aria-label="播放第 ' + (i + 1) + ' 句">♪</button>' : '') +
        '<button class="chip" data-nav="' + esc(decodeHref(line.kr, line.zh, story.title, { k: 'reading', id: story.id, i: i })) + '" data-read-decode="' + esc(story.id) + '|' + i + '">拆读</button></div></div>'
    }).join('')
    var quizHtml = ''
    if (quiz) {
      var answered = qz && qz.choice
      var ok = qz && qz.ok
      quizHtml = '<section class="soft reading-quiz" style="margin-top:var(--sp-3)">' +
        '<div class="between"><h2>读懂了吗 · 1 题</h2><span class="chip">' + (ok ? '已答对' : (answered ? '再想想' : '未作答')) + '</span></div>' +
        '<p class="small" style="margin:10px 0"><b class="korean">「' + esc(quiz.line.kr) + '」</b> 是什么意思？</p>' +
        '<div class="reading-quiz-opts">' + quiz.options.map(function (opt) {
          var on = answered && qz.choice === opt
          var cls = 'chip' + (on ? (ok ? ' on' : ' wrong') : '')
          return '<button type="button" class="' + cls + '" data-action="reading-quiz" data-id="' + esc(story.id) + '" data-choice="' + esc(opt) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(opt) + '</button>'
        }).join('') + '</div>' +
        (ok ? '<p class="small" style="margin:10px 0 0;color:var(--green)">答对了：这句话的意思就是「' + esc(quiz.answer) + '」。</p>' : (answered ? '<p class="small" style="margin:10px 0 0">还没对，点「显示中文」回看最后一句，再选一次。</p>' : '')) +
        '</section>'
    }
    return '<div class="page reading-page">' +
      pageHead({ back: '微阅读', eyebrow: 'Reading · ' + esc(story.level) + ' · ' + (idx + 1) + ' / ' + stories.length, title: story.title, desc: story.titleZh + ' · 共 ' + story.sentences.length + ' 句 · 已听 ' + Object.keys(prog.heard || {}).length + '/' + story.sentences.length, right: '<span class="chip">' + (read ? '已读' : '未读') + '</span>' }) +
      '<div class="reading-toolbar">' +
        '<button class="btn primary small" data-action="play-reading" data-id="' + esc(story.id) + '">▶ 整篇连播</button>' +
        '<button class="btn ghost small" data-action="reading-zh-toggle" aria-pressed="' + (readingZhHidden ? 'true' : 'false') + '">' + (readingZhHidden ? '中文已隐藏 · 点按显示' : '中文显示中 · 点按隐藏') + '</button>' +
        '<button class="btn ' + (read ? 'ghost' : 'primary') + ' small" data-action="reading-done" data-id="' + esc(story.id) + '">' + (read ? '✓ 已读，再读一遍' : '读完了，标记已读') + '</button>' +
        '<button class="btn ghost small" data-nav="reading/' + esc(prev.id) + '">← 上一篇</button>' +
        '<button class="btn ghost small" data-nav="reading/' + esc(next.id) + '">下一篇 →</button>' +
      '</div>' +
      '<section class="soft reading-lines"' + (readingZhHidden ? ' data-zh-hidden="1"' : '') + '>' + linesHtml + '</section>' +
      quizHtml +
      '<div class="footer-note">点每句的 ♪ 听原声（听过句号会打 ✓），点「拆读」进入逐词/音节/字母四层拆解并记录已拆读；默认先隐中文，点「显示中文」再对照。读完整篇可在上方标记已读。</div>' +
      '</div>'
  }

  function extEvidence(nav) {
    var k = String(nav || '')
    var q = state.quizzes || {}
    var passQuiz = function (m, min) {
      var r = q[m]
      if (!r) return false
      var acc = Number(r.accuracy != null ? r.accuracy : r.score)
      return isNaN(acc) ? !!r : acc >= (min || 0)
    }
    if (k === 'cards') {
      var today = state.reviewLog && state.reviewLog[dateKey()]
      return Array.isArray(today) && today.length > 0
    }
    if (k === 'phonology') return !!(state.phonology && (state.phonology.last || state.phonology.listenLast || state.phonology.finalLast))
    if (k === 'quiz/listen') return !!(state.phonology && (state.phonology.listenLast || passQuiz('listen')))
    if (k === 'quiz/vocab') return passQuiz('vocab', 80)
    if (k === 'grammar/quiz') return !!(state.grammar && ((state.grammar.quizRuns || []).length || state.grammar.quizLast))
    if (k === 'writing') return !!(state.writing && (state.writing.runs || []).length)
    if (k === 'phrases') return !!(state.speak && Object.keys(state.speak.heard || {}).length >= 3)
    if (k === 'reading') return Object.keys(state.reading.read || {}).length >= 8
    if (k === 'dialogue') {
      var keys = Object.keys(C.dialogue || {})
      return keys.length > 0 && keys.every(function (id) { return Number(state.dialogue.best[id] || 0) >= ((C.dialogue[id].steps || []).length) })
    }
    if (k === 'drill/dictation-sentence') return !!(state.drills && (state.drills.runs || []).some(function (r) { return r && (r.mode === 'dictation-sentence' || r.kind === 'dictation-sentence') }))
    if (k === 'quiz/sound') return !!q.sound
    if (k === 'practice') return !!(state.writing && (state.writing.runs || []).length && state.drills && (state.drills.runs || []).some(function (r) { return r && r.mode === 'dictation-sentence' }))
    if (k === 'oral') return !!(state.oral && (state.oral.last || (state.oral.attempts || []).length))
    if (k === 'final') return !!(state.final && (state.final.last || (state.final.runs || []).length))
    return false
  }
  function extTaskDone(key, nav) {
    var manual = state.extension && state.extension.manual && typeof state.extension.manual === 'object' ? state.extension.manual : null
    if (manual && Object.prototype.hasOwnProperty.call(manual, key)) return !!manual[key]
    var legacy = state.extension && state.extension.done && typeof state.extension.done === 'object' ? state.extension.done : {}
    if (Object.prototype.hasOwnProperty.call(legacy, key)) return !!legacy[key]
    return extEvidence(nav)
  }
  function extIsManual(key) {
    var manual = state.extension && state.extension.manual && typeof state.extension.manual === 'object' ? state.extension.manual : {}
    return Object.prototype.hasOwnProperty.call(manual, key)
  }
  function torDay90List() {
    var themes = ['点餐与咖啡', '问路与交通', '购物与付款', '看病与买药', '租房与家务', '聚会与社交', '旅行与计划', '复习与输出', '综合冲刺与毕业']
    var cmds = [
      ['听 1 期每日电台并跟读 3 句', 'radio/daily'],
      ['学 1 个主题词包并拼写 5 个词', 'wordpacks'],
      ['完成 1 段分支对话', 'dialogue'],
      ['输出练习室做 1 题翻译或听后复述', 'studio'],
      ['练 1 段短剧跟读录音', 'skits'],
      ['回看 1 条错题或今日一句', 'review'],
      ['语法练习室做 1 组题', 'grammarlab']
    ]
    var out = []
    for (var d = 31; d <= 90; d++) {
      var wi = Math.floor((d - 31) / 7)
      var c = cmds[(d - 31) % 7]
      out.push({ day: d, week: 5 + wi, theme: themes[Math.min(themes.length - 1, wi)], cmd: c[0], nav: c[1] })
    }
    return out
  }
  function torDay90Html() {
    var list = torDay90List()
    var done = state.day90.done || {}
    var doneN = list.filter(function (x) { return !!done[String(x.day)] }).length
    var curDay = Math.max(31, Math.min(90, dayIndex()))
    var curWeek = dayIndex() >= 31 ? Math.min(13, 5 + Math.floor((curDay - 31) / 7)) : 0
    var weeks = {}
    list.forEach(function (x) { (weeks[x.week] = weeks[x.week] || []).push(x) })
    var blocks = Object.keys(weeks).map(function (wk) {
      var arr = weeks[wk]
      var wDone = arr.filter(function (x) { return !!done[String(x.day)] }).length
      var isCur = Number(wk) === curWeek
      return '<details class="soft ext-week' + (wDone === arr.length ? ' is-done' : '') + (isCur ? ' is-current' : '') + '"' + (isCur ? ' open' : '') + ' style="margin-top:var(--sp-3)">' +
        '<summary class="ext-summary"><div><div class="eyebrow">W' + wk + ' · 第 ' + arr[0].day + '–' + arr[arr.length - 1].day + ' 天' + (isCur ? ' · 当前' : '') + '</div><h2 style="margin-top:2px">' + torEsc(arr[0].theme) + '</h2><p class="small muted">每天 1 个轻任务，约 5–10 分钟；跟着生活场景滚动复习。</p></div>' +
        '<div class="ext-sum-right"><span class="chip">' + wDone + ' / ' + arr.length + '</span></div></summary>' +
        '<div class="ext-tasks">' + arr.map(function (x) {
          var on = !!done[String(x.day)]
          return '<div class="ext-row' + (on ? ' is-done' : '') + '"><button type="button" class="ext-check" data-action="tor-day90-toggle" data-day="' + x.day + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="标记第 ' + x.day + ' 天完成">' + (on ? '✓' : '') + '</button>' +
            '<button type="button" class="ext-main" data-nav="' + torEsc(x.nav) + '"><b>D' + x.day + ' · ' + torEsc(x.theme) + '</b><span>' + torEsc(x.cmd) + '</span></button></div>'
        }).join('') + '</div></details>'
    }).join('')
    return '<section style="margin-top:var(--sp-5)"><div class="between zone-head"><h2>31–90 天 · 60 天轻剧情线</h2><span class="chip">' + doneN + ' / 60 天</span></div>' +
      '<p class="small muted" style="margin:0 0 var(--sp-2)">9 周生活主题，每天只做 1 个 5–10 分钟的小任务；完成后去二周目页看贴纸墙与毕业卡。</p>' +
      blocks + '</section>'
  }

  function post30View() {
    var weeks = (C.extension && C.extension.weeks) || []
    var total = 0, done = 0
    weeks.forEach(function (w) {
      total += w.tasks.length + 1
      w.tasks.forEach(function (t, i) { if (extTaskDone('w' + w.id + '-t' + i, t.nav)) done++ })
      if (extTaskDone('w' + w.id + '-check', w.check.nav)) done++
    })
    var curWeek = Math.max(1, Math.min(weeks.length || 1, Math.floor(Math.max(0, dayIndex() - 30) / 7) + 1))
    return '<div class="page extension-page">' +
      pageHead({ back: '今日', eyebrow: 'Post-30 · 31–90 天', title: '30 天后延展', desc: '前 4 周复习回炉 → 句型进阶 → 情景应用 → 结业挑战，再接 31–90 天 60 天轻剧情线。默认展开当前周，完成对应模块会自动回写勾选。', right: '<span class="chip">' + done + ' / ' + total + '</span>' }) +
      (weeks.map(function (w, wi) {
        var wdone = 0, wtotal = w.tasks.length + 1
        w.tasks.forEach(function (t, i) { if (extTaskDone('w' + w.id + '-t' + i, t.nav)) wdone++ })
        if (extTaskDone('w' + w.id + '-check', w.check.nav)) wdone++
        var isCur = w.id === curWeek
        return '<details class="soft ext-week' + (wdone === wtotal ? ' is-done' : '') + (isCur ? ' is-current' : '') + '"' + (isCur ? ' open' : '') + ' style="margin-top:var(--sp-3)">' +
          '<summary class="ext-summary"><div><div class="eyebrow">W' + w.id + ' · 第 ' + ((w.id - 1) * 7 + 1) + '–' + (w.id * 7) + ' 天' + (isCur ? ' · 本周' : '') + '</div><h2 style="margin-top:2px">' + esc(w.title) + '</h2><p class="small muted">' + esc(w.goal) + '</p></div>' +
          '<div class="ext-sum-right">' + stickerSvg('badge', wi + 3) + '<span class="chip">' + wdone + ' / ' + wtotal + '</span></div></summary>' +
          '<div class="ext-tasks">' +
            w.tasks.map(function (t, i) {
              var key = 'w' + w.id + '-t' + i
              var on = extTaskDone(key, t.nav)
              var auto = on && !extIsManual(key)
              return '<div class="ext-row' + (on ? ' is-done' : '') + '"><button type="button" class="ext-check" data-action="ext-toggle" data-key="' + key + '" data-nav="' + esc(t.nav) + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="标记完成：' + esc(t.label) + '">' + (on ? '✓' : '') + '</button>' +
                '<button class="ext-main" data-nav="' + esc(t.nav) + '"><b>' + esc(t.label) + (auto ? ' <span class="chip tiny">自动完成</span>' : '') + '</b><span>' + esc(t.desc || '') + '</span></button></div>'
            }).join('') +
            '<div class="ext-row ext-checkrow' + (extTaskDone('w' + w.id + '-check', w.check.nav) ? ' is-done' : '') + '"><button type="button" class="ext-check" data-action="ext-toggle" data-key="w' + w.id + '-check" data-nav="' + esc(w.check.nav) + '" aria-pressed="' + (extTaskDone('w' + w.id + '-check', w.check.nav) ? 'true' : 'false') + '" aria-label="标记本周小测完成">' + (extTaskDone('w' + w.id + '-check', w.check.nav) ? '✓' : '') + '</button>' +
              '<button class="ext-main" data-nav="' + esc(w.check.nav) + '"><b>' + esc(w.check.label) + '</b><span>目标正确率 ≥ ' + esc(String(w.check.pass)) + '%</span></button></div>' +
          '</div>' +
          '<div class="tiny muted" style="margin-top:var(--sp-2)">本周进度 ' + wdone + ' / ' + wtotal + (isCur ? ' · 当前周' : '') + '</div>' +
        '</details>'
      }).join('')) +
      torDay90Html() +
      '<details class="soft tor-guide-fold" style="margin-top:var(--sp-3)"><summary>延展方法：本周路线自动展开，完成对应模块自动回写勾选，也可手动点</summary><p class="small muted" style="margin:var(--sp-2) 0 0">前 4 周继续巩固，31–90 天每天只做 1 个小任务；不追求强度，追求每天碰一下韩语。想集中练习可去 <button type="button" class="btn ghost small" data-nav="challenge">二周目挑战</button></p></details>' +
      '<div class="row wrap" style="margin-top:var(--sp-4)"><button type="button" class="btn primary small" data-nav="challenge">二周目与毕业页 · 贴纸墙 / 毕业卡 →</button><button type="button" class="btn ghost small" data-nav="studio">去输出练习室</button></div>' +
      '<div class="footer-note">延展路线复用本机已有卡片、场景、句型、对话、微阅读和测验；完成对应模块会自动打勾（标注「自动完成」），手动点勾可覆盖；之后仍按 SRS 继续复习到期卡。</div>' +
      '</div>'
  }

  /* ---------- 本机检索 ---------- */
  function searchIndex() {
    var out = [];
    (C.letters || []).forEach(function (l) {
      out.push({ kind: 'letter', name: 'letters', param: l.id, title: l.id, sub: (l.kind === 'consonant' ? '辅音' : '元音') + ' · ' + (l.romanization || '') + ' · ' + (l.articulation || ''), say: l.id });
    });
    (C.phrases.scenes || []).forEach(function (s) {
      (s.items || []).forEach(function (it) {
        out.push({ kind: 'phrase', name: 'phrases', param: s.id, title: it.kr, sub: s.zh + ' · ' + it.zh, say: it.kr });
      });
    });
    ((C.grammar && C.grammar.patterns) || []).forEach(function (p) {
      out.push({ kind: 'grammar', name: 'grammar', param: p.id, title: p.pattern, sub: 'D' + p.day + ' · ' + p.zh + ' · ' + (p.formula || ''), say: p.examples && p.examples[0] ? (p.examples[0].kr || p.examples[0]) : '' });
      (p.examples || []).slice(0, 2).forEach(function (ex) {
        out.push({ kind: 'grammar', name: 'grammar', param: p.id, title: ex.kr, sub: p.zh + ' · ' + ex.zh, say: ex.kr });
      });
    });
    VOCAB_LEVEL_ALL.forEach(function (w) {
      out.push({ kind: 'vocab', name: '', param: '', title: w.kr, sub: w.zh + (w.level ? ' · ' + w.level : ''), zh: w.zh, say: w.kr });
    });
    COURSE_UNITS.forEach(function (u) {
      out.push({ kind: 'course', name: 'course', param: u.id, title: u.title, sub: u.level + ' · ' + u.titleKr + ' · 第 ' + u.order + ' 单元 · 语法 ' + u.grammar.length + ' · 词汇 ' + u.vocab.length, say: '' });
    });
    GRAMMAR_ALL.forEach(function (g) {
      if (g.source === '核心句型' || String(g.id).indexOf('pat-') === 0) return;
      out.push({ kind: 'grammarpoint', name: 'grammarcat', param: 'g:' + g.id, title: g.point, sub: g.zh + (g.formula ? ' · ' + g.formula : '') + ' · ' + g.level + ' · ' + (g.source || ''), say: g.exampleKr || '' });
    });
    WRITING_TASKS.forEach(function (t) {
      out.push({ kind: 'writing', name: 'writinglab', param: t.id, title: t.title, sub: t.level + ' · ' + t.type + ' · ' + t.prompt, say: '' });
    });
    EXAM_SETS.forEach(function (s) {
      out.push({ kind: 'exam', name: 'exam', param: s.id, title: s.title, sub: s.levelRange + ' · ' + s.durationMin + ' 分钟 · ' + s.desc, say: '' });
    });
    (EXTRAS.culture || []).forEach(function (c) {
      out.push({ kind: 'culture', name: 'culture', param: '', title: c.title, sub: (c.kr || '') + ' · ' + (c.level || '') + ' · ' + (c.text || ''), say: '' });
    });
    (EXTRAS.hanja || []).forEach(function (h) {
      out.push({ kind: 'hanja', name: 'culture', param: 'hanja', title: h.char + ' ' + h.reading, sub: h.meaning + ' · ' + (h.examples || []).join(' / '), say: (h.examples && h.examples[0]) || '' });
    });
    (CURRICULUM.textbooks || []).forEach(function (b) {
      out.push({ kind: 'textbook', name: 'textbooks', param: '', title: b.name, sub: [b.author, b.feature, b.fit, b.map].filter(Boolean).join(' · '), say: '' });
    });
    out.push({ kind: 'placement', name: 'placement', param: '', title: '分级测试', sub: '12 题 · L1–L6 · 定位建议起点', say: '' });
    (state.library.refs || []).forEach(function (r) {
      out.push({ kind: 'library', name: 'library', param: r.id, title: r.title || r.url, sub: (r.creator || '') + ' · ' + (r.tag || ''), say: '' });
    });
    return out
  }
  var SEARCH_KIND_LABELS = {
    letter: '字母', phrase: '场景', grammar: '句型', library: '素材', course: '课程',
    grammarpoint: '语法', writing: '写作', exam: '模考', culture: '文化', hanja: '汉字词',
    textbook: '教材', placement: '测试'
  }
  function recentSearches() {
    return normalizeSearchRecent(state.searchRecent)
  }
  function rememberSearch(q) {
    var arr = normalizeSearchRecent([q])
    if (!arr.length) return
    state.searchRecent = normalizeSearchRecent(arr.concat(state.searchRecent || []))
    save()
  }
  function clearRecentSearches() {
    if (!state.searchRecent || !state.searchRecent.length) return
    state.searchRecent = []
    save()
  }
  function searchHomeHtml() {
    var recent = recentSearches()
    var recentHtml = recent.length
      ? '<section class="zone search-recent"><div class="zone-head"><h2>最近搜索</h2><button type="button" class="btn ghost small search-recent-clear" data-action="search-clear-recent">清空</button></div><div class="search-recent-chips">' +
        recent.map(function (x) {
          return '<button type="button" class="chip search-recent-chip" data-action="search-recent" data-q="' + esc(x) + '">' + esc(x) + '</button>'
        }).join('') + '</div></section>'
      : ''
    var quickItems = [
      { nav: 'course', t: '全阶段课程 · ' + COURSE_LEVELS.length + ' 级', d: COURSE_UNITS.length + ' 单元，教材主线长期学习' },
      { nav: 'exam', t: 'TOPIK 模拟考 · ' + EXAM_SETS.length + ' 套', d: '限时计时、自动判分与等级预测' },
      { nav: 'letters', t: '字母表 · 40 音', d: '看形状、听 A/B、描红' },
      { nav: 'phrases', t: '场景句 · ' + C.phrases.scenes.length + ' 场景', d: C.stats.phrases + ' 句，可跟读连播' },
      { nav: 'grammar', t: PATTERN_COUNT + ' 句型', d: '替换词 + 三档语体，能听能拆读' },
      { nav: 'journal', t: '今日手账', d: '3 个词 · 今日一句 · 写一句' },
      { nav: 'reading', t: '微阅读', d: ((C.reading && C.reading.stories) || []).length + ' 篇 A1–A2 短故事' },
      { nav: 'map', t: '学习地图', d: '不知道学什么，就从这里选下一步' }
    ]
    return '<div class="search-home">' +
      '<p class="tiny muted search-empty-tip">输入关键词开始；中文和韩语都能搜。按回车或点开结果后，会记进「最近搜索」。</p>' +
      recentHtml +
      '<section class="zone search-quick-zone"><div class="zone-head"><h2>常用入口</h2><span class="zone-sub">或直接从这些页面开始</span></div>' +
      '<div class="search-quick-grid">' +
      quickItems.map(function (it) {
        return '<button type="button" class="search-quick" data-nav="' + esc(it.nav) + '"><span class="sq-t">' + esc(it.t) + '</span><span class="sq-d">' + esc(it.d) + '</span><span class="sq-arrow" aria-hidden="true">→</span></button>'
      }).join('') +
      '</div></section></div>'
  }
  function searchRows(q) {
    var query = String(q || '').trim().toLowerCase()
    if (!query) return ''
    var hits = searchIndex().filter(function (x) {
      return (x.title + ' ' + x.sub).toLowerCase().indexOf(query) >= 0
    }).slice(0, 40)
    if (!hits.length) return '<p class="muted small" style="margin-top:var(--sp-4)">没有找到「' + esc(q) + '」。试试字母、韩语词或中文意思。</p>'
    return '<div class="search-list">' + hits.map(function (x) {
      var main = x.kind === 'vocab'
        ? '<button class="search-row" data-nav="' + esc(decodeHref(x.title, x.zh || x.sub, '词汇')) + '" data-return="search"><span class="search-kind">词汇</span><b class="korean">' + esc(x.title) + '</b><small>' + esc(x.sub) + '</small></button>'
        : x.name
        ? '<button class="search-row" data-action="search-open" data-name="' + esc(x.name) + '" data-param="' + esc(x.param || '') + '"><span class="search-kind">' + esc(SEARCH_KIND_LABELS[x.kind] || '内容') + '</span><b class="' + (/[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(x.title) ? 'korean' : '') + '">' + esc(x.title) + '</b><small>' + esc(x.sub) + '</small></button>'
        : '<div class="search-row is-static"><span class="search-kind">词汇</span><b class="korean">' + esc(x.title) + '</b><small>' + esc(x.sub) + '</small></div>'
      return main + (x.say ? '<button class="icon-btn search-say" data-say="' + esc(x.say) + '" aria-label="播放">♪</button>' : '') + (x.kind === 'vocab' ? wordbookStar(x.title, x.zh || x.sub, 'search-say') : '')
    }).join('') + '</div>'
  }
  function searchView() {
    var q = searchQuery
    return '<div class="page">' +
      pageHead({ back: '今日', eyebrow: 'Search · 本机', title: '搜索', desc: '搜字母、场景句、句型、课程、语法、词汇、写作、模考、文化与教材；只查这台设备里的内容。' }) +
      '<label class="sr-only" for="searchInput">搜索本机内容</label>' +
      '<input id="searchInput" class="drill-input search-input" type="search" autocomplete="off" value="' + esc(q) + '" placeholder="输入 ㄱ、안녕、或者「是……」">' +
      '<div id="searchResults" class="search-results" role="status" aria-live="polite">' + (q.trim() ? searchRows(q) : searchHomeHtml()) + '</div>' +
      '</div>'
  }

  /* ---------- 3 分钟上手 ---------- */
  var onboardStep = 0
  function startView() {
    var step = Math.max(0, Math.min(2, onboardStep))
    var body = ''
    if (step === 0) {
      body = '<section class="soft onboard-card"><div class="onboard-num">01 / 03</div><h2>每天练多少？</h2>' +
        '<p class="muted small">先选一个能坚持的量；之后可在进度页改。默认每天 15 次评分、14 张课程新卡。</p>' +
        '<div class="onboard-goals">' + [10, 15, 20, 30].map(function (n) {
          return '<button type="button" class="btn ' + (state.settings.dailyGoal === n ? 'primary' : 'ghost') + '" data-action="onboard-goal" data-goal="' + n + '">' + n + ' 次<small>' + (n <= 10 ? '轻量' : n <= 15 ? '日常' : n <= 20 ? '加强' : '冲刺') + '</small></button>'
        }).join('') + '</div>' +
        '<p class="tiny muted">目标只统计当天评分次数，不追 XP，也不做排行榜。</p></div>'
    } else if (step === 1) {
      body = '<section class="soft onboard-card"><div class="onboard-num">02 / 03</div><h2>3 分钟能做完的三件事</h2>' +
        '<div class="onboard-list">' +
          '<button class="onboard-row" data-nav="letters" data-return="start"><b>① 认 5 个字母</b><span>看形状、听 A/B、描一遍</span><span aria-hidden="true">→</span></button>' +
          '<button class="onboard-row" data-nav="phrases" data-return="start"><b>② 听 3 句场景</b><span>先听整句，再看中文</span><span aria-hidden="true">→</span></button>' +
          '<button class="onboard-row" data-nav="speak" data-return="start"><b>③ 录一句跟读</b><span>原声 → 我的，听节奏差</span><span aria-hidden="true">→</span></button>' +
        '</div>' +
        '<p class="tiny muted">三件事不强制按顺序；先做一件也算开始。</p></div>'
    } else {
      body = '<section class="soft onboard-card"><div class="onboard-num">03 / 03</div><h2>从今天这一轮开始</h2>' +
        '<p class="muted small">你会先看到到期复习，再看到今日新卡。忘记的卡会按间隔复习排回来；答错会自动收进错题。</p>' +
        '<div class="onboard-summary"><span>每日评分目标</span><b>' + state.settings.dailyGoal + ' 次</b><span>课程新卡上限</span><b>' + state.settings.newLimit + ' 张</b><span>到期复习上限</span><b>' + reviewCap() + ' 张</b></div>' +
        '<button class="btn primary" style="width:100%;margin-top:var(--sp-4)" data-action="onboard-finish">开始第 1 天</button>' +
        '<p class="tiny muted">进度只在本机；换机前记得导出 .h30。</p></div>'
    }
    return '<div class="page">' +
      pageHead({ back: step > 0 ? '上一步' : '今日', eyebrow: 'Onboarding · 3 分钟', title: '先跑通一遍', desc: '不铺设定，不选难度；三分钟知道每天怎么用。' }) +
      '<div class="onboard-progress"><i style="transform:scaleX(' + ((step + 1) / 3) + ')"></i></div>' +
      body +
      '<div class="btnrow" style="margin-top:var(--sp-4)">' +
        (step > 0 ? '<button class="btn ghost" data-action="onboard-back">← 上一步</button>' : '<button class="btn ghost" data-action="onboard-skip">先跳过</button>') +
        (step < 2 ? '<button class="btn primary" data-action="onboard-next">下一步</button>' : '') +
      '</div>' +
      '<p class="tiny muted" style="text-align:center;margin-top:var(--sp-3)">后续都能在「进度」里调整；没有账号、没有云同步。</p>' +
      '</div>'
  }
  function finishOnboarding(skip) {
    state.onboardedAt = new Date().toISOString()
    if (!state.startDate) state.startDate = dateKey()
    save()
    onboardStep = 0
    toast(skip ? '已跳过上手，之后可随时回看' : '上手完成，开始第 1 天')
    // replace 当前引导历史条目：完成/跳过进入今日后再按 Back 不会退回引导页
    goRoute('today', null, { replace: true, returnTo: null })
  }

  /* ---------- 进度 ---------- */
  /* ---------- 0.26.0 精听电台 / 学习地图（离线应用体验） ---------- */
  var radioState = { scene: null, idx: 0, hideKr: true, showZh: false }

  function radioLines(sceneId) {
    var d = DIALOGUES[sceneId]
    if (!d) return []
    var out = []
    ;(d.steps || []).forEach(function (step, i) {
      out.push({ who: 'A', kr: step.a, zh: step.zh || '', step: i })
      var ok = (step.options || []).filter(function (o) { return o.ok })[0]
      if (ok) out.push({ who: 'B', kr: ok.kr, zh: ok.zh || '', step: i })
    })
    return out
  }

  function radioHeardCount(sceneId) {
    return ((state.radio.heard || {})[sceneId] || []).length
  }

  function radioMark(sceneId, idx) {
    if (!sceneId || !isFinite(Number(idx))) return
    var n = Number(idx)
    if (!state.radio.heard) state.radio.heard = {}
    var arr = state.radio.heard[sceneId] || []
    if (arr.indexOf(n) < 0) {
      arr.push(n)
      arr.sort(function (a, b) { return a - b })
      state.radio.heard[sceneId] = arr
      save()
    }
  }

  function torHash(s) {
    var h = 0
    s = String(s || '')
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
    return Math.abs(h)
  }
  function torRadioDailyPlan(dateStr, level) {
    var keys = Object.keys(DIALOGUES || {}).sort()
    if (!keys.length) return null
    var h = torHash(dateStr + '|daily')
    var sceneId = keys[h % keys.length]
    var lines = radioLines(sceneId)
    var n = level === 'lite' ? 4 : (level === 'full' ? lines.length : 8)
    n = Math.max(2, Math.min(lines.length, n))
    var start = h % Math.max(1, lines.length)
    var picked = []
    for (var i = 0; i < n; i++) picked.push(lines[(start + i) % lines.length])
    return { date: dateStr, sceneId: sceneId, title: (DIALOGUES[sceneId] && DIALOGUES[sceneId].title) || sceneId, scene: (DIALOGUES[sceneId] && DIALOGUES[sceneId].scene) || '场景对话', level: level, lines: picked }
  }
  function torRadioDailyView() {
    var offset = Number(TOR_UI.radioDayOffset) || 0
    var dateStr = torDateOffset(-offset)
    var level = TOR_UI.radioLevel || 'normal'
    var plan = torRadioDailyPlan(dateStr, level)
    if (!plan) return '<div class="page">' + pageHead({ back: '精听电台', title: '每日电台', desc: '还没有对话内容。' }) + '</div>'
    var key = dateStr + '|' + plan.sceneId + '|' + level
    var rd = state.radioDaily
    if (!rd.heard) rd.heard = {}
    if (!rd.fav) rd.fav = {}
    if (!rd.added) rd.added = {}
    var heard = !!rd.heard[key]
    var faved = !!rd.fav[plan.sceneId]
    var added = !!rd.added[dateStr]
    var blind = TOR_UI.radioBlind !== false
    var showZh = !!TOR_UI.radioZh
    var levels = [['lite', '1 分钟轻听', 4], ['normal', '2 分钟常听', 8], ['full', '3 分钟完整', plan.lines.length]]
    var linesHtml = plan.lines.map(function (ln, i) {
      return '<div class="tor-radioline' + (blind ? ' is-blind' : '') + '">' +
        '<span class="tor-radion">' + (i + 1) + '</span>' +
        '<div class="tor-radiocopy"><div class="korean tor-radiokr">' + (blind ? '●●●' : torEsc(ln.kr)) + '</div>' +
        (showZh ? '<div class="small muted">' + torEsc(ln.zh || '') + '</div>' : '') + '</div>' +
        '<span class="row tight">' + (C.audioMap && C.audioMap[ln.kr] ? '<button class="icon-btn" data-say="' + torEsc(ln.kr) + '" data-radio-daily-say="' + i + '" aria-label="播放第 ' + (i + 1) + ' 句">♪</button>' : '') + '</span></div>'
    }).join('')
    var past = ''
    for (var p = 1; p <= 7; p++) {
      var pd = torDateOffset(-p)
      var pp = torRadioDailyPlan(pd, level)
      if (!pp) continue
      var pk = pd + '|' + pp.sceneId + '|' + level
      past += '<button type="button" class="chip' + (rd.heard[pk] ? ' on' : '') + '" data-action="tor-radio-offset" data-offset="' + p + '">' + pd.slice(5) + ' · ' + torEsc(pp.title) + (rd.heard[pk] ? ' ✓' : '') + '</button>'
    }
    return '<div class="page radio-page">' +
      pageHead({ back: '精听电台', eyebrow: 'Radio · 每日电台' + (offset ? ' · 往期' : ' · 今日'), title: offset ? dateStr + ' 往期' : '每日电台', desc: '每天按日期固定抽 1 个场景，生成 1 / 2 / 3 分钟三档精听；支持盲听、逐句、整段连播，可收藏和加入今日计划。', right: '<span class="chip">连续 ' + (rd.streak || 0) + ' 天</span>' }) +
      '<section class="soft tor-card"><div class="between"><div><div class="eyebrow">' + torEsc(dateStr) + ' · ' + torEsc(plan.scene) + '</div><h2 style="margin-top:2px"><span class="korean">' + torEsc(plan.title) + '</span></h2></div>' +
      '<button type="button" class="icon-btn" data-action="tor-radio-fav" data-scene="' + torEsc(plan.sceneId) + '" aria-pressed="' + (faved ? 'true' : 'false') + '">' + (faved ? '★' : '☆') + '</button></div>' +
      '<div class="tor-three-grid" style="margin-top:var(--sp-2)">' + levels.map(function (lv) {
        return '<button type="button" class="chip' + (level === lv[0] ? ' on' : '') + '" data-action="tor-radio-level" data-level="' + lv[0] + '">' + lv[1] + ' · ' + Math.min(lv[2], radioLines(plan.sceneId).length) + ' 句</button>'
      }).join('') + '</div>' +
      '<div class="row wrap" style="margin-top:var(--sp-3)">' +
        '<button type="button" class="btn primary small" data-action="tor-radio-playall">▶ 整段连播</button>' +
        '<button type="button" class="btn ghost small" data-action="tor-radio-blind">' + (blind ? '显示原文' : '回到盲听') + '</button>' +
        '<button type="button" class="btn ghost small" data-action="tor-radio-zh">' + (showZh ? '隐藏中文' : '显示中文') + '</button>' +
        '<button type="button" class="btn ' + (heard ? 'ghost' : 'primary') + ' small" data-action="tor-radio-done">' + (heard ? '✓ 今日已收听' : '听完了，记一次') + '</button>' +
        '<button type="button" class="btn ghost small" data-action="tor-radio-add"' + (added ? ' disabled' : '') + '>' + (added ? '已加入今日计划' : '加入今日计划') + '</button>' +
      '</div></section>' +
      '<div class="tor-radiolines" style="margin-top:var(--sp-3)">' + linesHtml + '</div>' +
      '<section class="soft" style="margin-top:var(--sp-3)"><div class="between"><h3 style="margin:0">往期 7 天</h3><span class="small muted">点日期切回往期</span></div>' +
      '<div class="tor-tabs tor-tabs-wrap" style="margin-top:var(--sp-2)">' + (offset ? '<button type="button" class="chip" data-action="tor-radio-offset" data-offset="0">回今日</button>' : '') + past + '</div></section>' +
      '<details class="soft tor-guide-fold" style="margin-top:var(--sp-3)"><summary>每日电台方法：先盲听整段，再逐句听，最后开原文对照</summary><p class="small muted" style="margin:var(--sp-2) 0 0">每天来听 1–3 分钟，听完点「听完了」记录连续天数，可加入今日计划。</p></details>' +
      '<div class="footer-note">每日电台在本机按日期从 15 个场景中稳定抽取并截取句子，不联网、不生成新音频；音频全部来自随包离线对话音轨。</div></div>'
  }

  function radioView(sceneId) {
    if (sceneId === 'daily') return torRadioDailyView()
    var keys = Object.keys(DIALOGUES || {})
    if (!keys.length) return '<div class="page">' + pageHead({ back: '今日', title: '精听电台', desc: '对话内容为空。' }) + '</div>'
    var totalHeard = 0
    var totalLines = 0
    keys.forEach(function (id) {
      var n = radioLines(id).length
      totalLines += n
      totalHeard += Math.min(n, radioHeardCount(id))
    })
    if (!sceneId || !DIALOGUES[sceneId]) {
      return '<div class="page radio-page">' +
        pageHead({ back: '今日', eyebrow: 'Radio · 精听电台', title: '精听电台', desc: '把 ' + keys.length + ' 段场景对话当精听材料：先盲听整体，再逐句对照，最后整段连听。音频全部随包离线内置。', right: '<span class="chip">已听 ' + totalHeard + ' / ' + totalLines + ' 句</span>' }) +
        torGuide('精听电台', '每天先听「每日电台」1–3 分钟，再按场景逐个精听。', ['顶部点「进入每日电台」', '先盲听整段，再逐句听', '最后回列表按场景巩固'], '进入每日电台', 'radio/daily') +
        '<button type="button" class="quick tor-daily-entry" data-nav="radio/daily"><span class="radio-copy"><span class="t">每日电台 · 今日 1–3 分钟</span><span class="d">按日期固定抽场景 · 三档时长 · 连续 ' + (state.radioDaily.streak || 0) + ' 天 · 往期 7 天</span></span><span class="chip">进入 →</span></button>' +
        '<div class="quickgrid radio-list" data-return="today">' + keys.map(function (id, i) {
          var d = DIALOGUES[id]
          var ln = radioLines(id).length
          var hc = radioHeardCount(id)
          return '<button class="quick radio-card' + (hc >= ln ? ' is-done' : '') + '" data-nav="radio/' + esc(id) + '" data-radio-scene="' + esc(id) + '">' +
            '<span class="radio-no" aria-hidden="true">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span>' +
            '<span class="radio-copy"><span class="t"><span class="korean">' + esc(d.title || id) + '</span></span>' +
            '<span class="d">' + esc(d.scene || '场景对话') + ' · ' + ln + ' 句 · 已听 ' + hc + '/' + ln + '</span>' +
            '<span class="radio-meter" aria-hidden="true"><i style="width:' + (ln ? Math.round(hc / ln * 100) : 0) + '%"></i></span></span>' +
            '</button>'
        }).join('') + '</div>' +
        '<div class="footer-note">精听不是背语法：第一遍先不看字，只听语气、停顿和连读；第二遍逐句对照原文；最后整段连听，把声音和意思接起来。</div>' +
        '</div>'
    }
    if (radioState.scene !== sceneId) radioState = { scene: sceneId, idx: 0, hideKr: true, showZh: false }
    var d = DIALOGUES[sceneId]
    var lines = radioLines(sceneId)
    if (!lines.length) return '<div class="page">' + pageHead({ back: '精听电台', title: d.title || sceneId, desc: '这个场景还没有句子。' }) + '</div>'
    radioState.idx = Math.max(0, Math.min(lines.length - 1, Number(radioState.idx) || 0))
    var idx = radioState.idx
    var line = lines[idx]
    var hc = radioHeardCount(sceneId)
    var heard = ((state.radio.heard || {})[sceneId] || [])
    var dots = lines.map(function (ln, i) {
      return '<button type="button" class="radio-dot' + (i === idx ? ' now' : '') + (heard.indexOf(i) >= 0 ? ' heard' : '') + '" data-action="radio-jump" data-idx="' + i + '" aria-label="第 ' + (i + 1) + ' 句' + (heard.indexOf(i) >= 0 ? '，已听' : '') + '" aria-pressed="' + (i === idx ? 'true' : 'false') + '">' + (heard.indexOf(i) >= 0 ? '✓' : (i + 1)) + '</button>'
    }).join('')
    var script = lines.map(function (ln, i) {
      return '<button type="button" class="radio-script-row' + (i === idx ? ' now' : '') + (heard.indexOf(i) >= 0 ? ' heard' : '') + '" data-action="radio-jump" data-idx="' + i + '">' +
        '<span class="radio-script-n">' + (i + 1) + '</span>' +
        '<span class="radio-script-copy"><b>' + (ln.who === 'A' ? '对方' : '回应') + '</b> <span class="korean">' + esc(ln.kr) + '</span><small>' + esc(ln.zh) + '</small></span>' +
        '</button>'
    }).join('')
    var hasAudio = !!(C.audioMap && C.audioMap[line.kr])
    return '<div class="page radio-page">' +
      pageHead({
        back: '精听电台',
        eyebrow: 'Radio · ' + (d.scene || '场景对话'),
        title: d.title || sceneId,
        desc: '盲听整体 → 逐句对照 → 整段连听；听过的句子会记进本机进度。',
        right: '<span class="chip" id="radioHeardCount">已听 ' + hc + ' / ' + lines.length + ' 句</span>'
      }) +
      '<section class="soft radio-stage">' +
        '<div class="between"><span class="chip">第 ' + (idx + 1) + ' / ' + lines.length + ' 句 · ' + (line.who === 'A' ? '对方' : '回应') + '</span>' +
          '<span class="chip">' + (radioState.hideKr ? '盲听模式' : (radioState.showZh ? '原文 + 中文' : '原文模式')) + '</span></div>' +
        '<div class="radio-kr' + (radioState.hideKr ? ' radio-blind' : ' korean') + '">' + (radioState.hideKr ? '♪ 盲听中' : esc(line.kr)) + '</div>' +
        (radioState.hideKr
          ? '<p class="small muted radio-tip">先不看字，点「播放本句」或「整段连听」；听完再点「显示原文」对照。</p>'
          : (radioState.showZh ? '<p class="radio-zh">' + esc(line.zh) + '</p>' : '<p class="small muted radio-tip">中文已隐藏，先试着自己听出意思。</p>')) +
        '<div class="radio-controls">' +
          (hasAudio ? '<button type="button" class="btn primary" data-say="' + esc(line.kr) + '" data-radio-hear="' + esc(sceneId) + '|' + idx + '" aria-label="播放当前句">♪ 播放本句</button>' : '') +
          '<button type="button" class="btn" data-action="radio-play-all">▶ 整段连听</button>' +
          '<button type="button" class="btn ghost" data-action="radio-toggle-kr">' + (radioState.hideKr ? '显示原文' : '收起原文') + '</button>' +
          (!radioState.hideKr ? '<button type="button" class="btn ghost" data-action="radio-toggle-zh">' + (radioState.showZh ? '隐藏中文' : '显示中文') + '</button>' : '') +
        '</div>' +
        '<div class="row tight radio-nav">' +
          '<button type="button" class="btn ghost small" data-action="radio-prev"' + (idx <= 0 ? ' disabled' : '') + '>← 上一句</button>' +
          '<button type="button" class="btn ghost small" data-action="radio-restart">↺ 从第 1 句盲听</button>' +
          '<button type="button" class="btn ghost small" data-action="radio-next"' + (idx >= lines.length - 1 ? ' disabled' : '') + '>下一句 →</button>' +
        '</div>' +
        '<div class="radio-dots" aria-label="句子进度">' + dots + '</div>' +
      '</section>' +
      '<details class="soft radio-script" style="margin-top:var(--sp-4)"><summary>原文脚本 · 点击句子跳转</summary><div class="radio-script-list">' + script + '</div></details>' +
      '<div class="footer-note">想开口练？听完后去「分支对话」把整段场景走一遍，再回来整段连听检验耳朵。</div>' +
      '</div>'
  }

  function methodGatesPassed() {
    if (!METHOD || !METHOD.gates || !state.method || !state.method.gates) return 0
    return METHOD.gates.filter(function (g) { return state.method.gates[g.id] && state.method.gates[g.id].passed }).length
  }
  function methodScrollTo(sel) {
    setTimeout(function () {
      var el = document.querySelector(sel)
      if (!el) return
      var top = el.getBoundingClientRect().top + window.scrollY - 76
      window.scrollTo(0, Math.max(0, top))
    }, 30)
  }

  /* ---------- 方法课：把朴老师 32 条教学归纳成 10 个可交互模块 ---------- */
  function methodTabSoundHtml(ctx) {
    var body = ''
    var finalById = ctx.finalById, savedGates = ctx.savedGates, gatesPassed = ctx.gatesPassed
      /* 1. 发音部位 · 三支施工队 */
      var teamsHTML = METHOD.articulation.map(function (team, ti) {
        var sounds = team.sounds.map(function (s) {
          var fs = finalById[s.finalId] || {}
          var ex = fs.example || {}
          return '<div class="team-sound">' +
            '<div class="between"><button type="button" class="sound-letter korean" data-letter-audio="' + esc(s.letter) + '" data-voice="A" aria-label="播放 ' + esc(s.letter) + ' 的发音">' + esc(s.letter) + ' <span class="sound-play">♪</span></button>' +
              '<span class="role-tag">' + esc(s.kind) + ' · ' + esc(s.role) + '</span></div>' +
            '<div class="small team-tip">' + esc(s.tip) + '</div>' +
            (ex.kr ? '<button type="button" class="example-link" data-say="' + esc(ex.kr) + '"><span class="korean">' + esc(ex.kr) + '</span> ' + esc(ex.zh) + ' <span class="sound-play">♪</span></button>' : '') +
            '</div>'
        }).join('')
        return '<article class="team-card">' +
          '<div class="between"><h3><span class="method-dot">' + (ti + 1) + '</span>' + esc(team.team) + '</h3><span class="chip">' + esc(team.place) + '</span></div>' +
          '<p class="small muted team-check">' + esc(team.check) + '</p>' +
          '<div class="team-sounds">' + sounds + '</div>' +
          '</article>'
      }).join('')

      /* 2. 三关自测 */
      var gateHTML = ''
      if (methodUI.run) {
        var run = methodUI.run
        var gate = METHOD.gates[run.gate] || METHOD.gates[0]
        if (!run.done) {
          var q = gate.questions[run.q]
          var picked = run.picked
          var opts = q.options.map(function (opt, oi) {
            var cls = 'gate-opt'
            if (picked !== null) {
              if (oi === q.answer) cls += ' is-right'
              else if (oi === picked) cls += ' is-wrong'
            }
            return '<button type="button" class="' + cls + '" data-action="method-gate-pick" data-idx="' + oi + '"' +
              (picked !== null ? ' disabled' : '') + ' aria-pressed="' + (picked === oi ? 'true' : 'false') + '">' +
              '<span class="gate-opt-letter">' + String.fromCharCode(65 + oi) + '</span><span>' + esc(opt) + '</span></button>'
          }).join('')
          var fb = ''
          if (picked !== null) {
            var ok = picked === q.answer
            fb = '<div class="gate-feedback ' + (ok ? 'is-right' : 'is-wrong') + '">' +
              '<div class="between"><b>' + (ok ? '答对了' : '再想一步') + '</b>' +
                '<span class="tiny muted">正确答案：' + String.fromCharCode(65 + q.answer) + '</span></div>' +
              '<p class="small">' + esc(q.why) + '</p>' +
              '<button type="button" class="btn primary small" data-action="method-gate-next">' +
                (run.q < gate.questions.length - 1 ? '下一题 →' : '看结果 →') + '</button></div>'
          }
          gateHTML = '<div class="gate-run soft">' +
            '<div class="between"><span class="eyebrow">' + esc(gate.title) + '</span><span class="chip">第 ' + (run.q + 1) + ' / ' + gate.questions.length + ' 题</span></div>' +
            '<div class="method-progress" aria-hidden="true"><i style="width:' + Math.round(run.q / gate.questions.length * 100) + '%"></i></div>' +
            '<div class="gate-q">' + esc(q.prompt) + '</div>' +
            '<div class="gate-options">' + opts + '</div>' + fb +
            '<div class="between gate-run-foot"><span class="tiny muted">本关门槛：5 题答对 ' + gate.pass + ' 题</span>' +
              '<button type="button" class="chip" data-action="method-gate-close">退出本关</button></div>' +
            '</div>'
        } else {
          var passed = run.correct >= gate.pass
          var nextIdx = run.gate + 1
          gateHTML = '<div class="gate-run gate-done soft">' +
            '<div class="eyebrow">' + esc(gate.title) + ' · 结果</div>' +
            '<div class="gate-score"><b>' + run.correct + '</b><span>/ ' + gate.questions.length + ' 题正确</span></div>' +
            '<p class="small">' + esc(passed ? '通过：' + gate.desc : '还差一点：先回「' + gate.nextLabel + '」复习，再回来重测；不需要一次硬背。') + '</p>' +
            '<div class="actions">' +
              (passed && nextIdx < METHOD.gates.length ? '<button type="button" class="btn primary small" data-action="method-gate-open" data-gate="' + nextIdx + '">进入第 ' + (nextIdx + 1) + ' 关 →</button>' : '') +
              (!passed ? '<button type="button" class="btn primary small" data-action="method-gate-open" data-gate="' + run.gate + '">再测一次</button>' : '') +
              '<button type="button" class="btn ghost small" data-nav="' + esc(gate.next) + '">' + esc(gate.nextLabel) + '</button>' +
              '<button type="button" class="btn ghost small" data-action="method-gate-close">返回三关总览</button>' +
            '</div></div>'
        }
      } else {
        gateHTML = '<div class="gate-list">' + METHOD.gates.map(function (g, gi) {
          var rec = savedGates[g.id]
          var statusTxt = rec && rec.passed ? '已通过 · 最佳 ' + rec.best + ' / 5' : rec ? '最佳 ' + rec.best + ' / 5 · 可再测' : '还没测'
          return '<article class="gate-card' + (rec && rec.passed ? ' is-pass' : '') + '">' +
            '<div class="between"><h3>' + esc(g.title) + '</h3><span class="chip">' + statusTxt + '</span></div>' +
            '<p class="small muted">' + esc(g.desc) + '</p>' +
            '<div class="between"><span class="tiny muted">门槛：5 题答对 ' + g.pass + ' 题</span>' +
              '<button type="button" class="btn small" data-action="method-gate-open" data-gate="' + gi + '">' + (rec ? '再测一次' : '开始这一关') + ' →</button></div>' +
            '</article>'
        }).join('') + '</div>'
        if (gatesPassed === METHOD.gates.length) {
          gateHTML += '<div class="method-callout is-good"><b>三关全部通过</b><span class="small muted">可以开始背词、学语法了：去 48 句型看「积木 + 零件」。</span>' +
            '<button type="button" class="btn small" data-nav="grammar">去 48 句型 →</button></div>'
        }
      }

      /* 6. 易混音三连 */
      var tripletsHTML = METHOD.triplets.map(function (tp) {
        return '<article class="triplet-card">' +
          '<div class="between"><h3>' + esc(tp.title) + '</h3><span class="tiny muted">' + tp.items.length + ' 个音</span></div>' +
          '<p class="small muted">' + esc(tp.tip) + '</p>' +
          '<div class="triplet-sounds">' + tp.items.map(function (it) {
            return '<div class="triplet-item">' +
              '<button type="button" class="triplet-letter korean" data-letter-audio="' + esc(it.letter) + '" data-voice="A" aria-label="播放 ' + esc(it.letter) + '">' + esc(it.letter) + ' <span class="sound-play">♪</span></button>' +
              '<div><b class="small">' + esc(it.role) + '</b><div class="tiny muted">' + esc(it.tip) + '</div></div></div>'
          }).join('') + '</div>' +
          '<div class="chiprow triplet-syllables">' + (tp.syllables || []).map(function (sy) {
            return hasOfflineAudio(sy) ? '<button type="button" class="chip chip-btn" data-say="' + esc(sy) + '">' + esc(sy) + ' ♪</button>' : '<span class="chip">' + esc(sy) + '</span>'
          }).join('') + '</div>' +
          '<div class="triplet-words">' + (tp.words || []).map(function (w) {
            return hasOfflineAudio(w.kr) ? '<button type="button" class="triplet-word" data-say="' + esc(w.kr) + '"><span class="korean">' + esc(w.kr) + '</span><span class="tiny muted">' + esc(w.zh) + '</span> ♪</button>' : '<span class="triplet-word"><span class="korean">' + esc(w.kr) + '</span><span class="tiny muted">' + esc(w.zh) + '</span></span>'
          }).join('') + '</div>' +
          '</article>'
      }).join('')

      /* 7. 螺旋复习 */
      var spiralHTML = METHOD.spiral.steps.map(function (s) {
        return '<div class="spiral-step">' +
          '<span class="spiral-n">' + s.step + '</span>' +
          '<div class="spiral-copy"><h3>' + esc(s.title) + '</h3><p class="small muted">' + esc(s.desc) + '</p>' +
            '<button type="button" class="btn ghost small" data-nav="' + esc(s.action) + '">' + esc(s.actionLabel) + ' →</button></div>' +
          '</div>'
      }).join('')
      var spiralDemo = METHOD.spiral.demo.map(function (d) {
        var wBtn = hasOfflineAudio(d.written) ? '<button type="button" class="chip chip-btn" data-say="' + esc(d.written) + '">' + esc(d.written) + ' ♪</button>' : '<span class="chip">' + esc(d.written) + '</span>'
        var pBtn = hasOfflineAudio(d.pronounced) ? '<button type="button" class="chip chip-btn is-on" data-say="' + esc(d.pronounced) + '">' + esc(d.pronounced) + ' ♪</button>' : '<span class="chip is-on">' + esc(d.pronounced) + '</span>'
        return '<div class="spiral-demo-row">' +
          '<div class="spiral-demo-words">' + wBtn +
            '<span class="muted" aria-hidden="true">→</span>' + pBtn + '</div>' +
          '<div class="small muted">' + esc(d.split + ' · ' + d.why) + '</div></div>'
      }).join('')

      var narrowMethod = false
      try { narrowMethod = window.matchMedia('(max-width: 640px)').matches } catch (eFold) {}
      function foldOpen(key, force) {
        if (force) return true
        return typeof methodFoldOpen[key] === 'boolean' ? methodFoldOpen[key] : (!narrowMethod || key === 'sound-teams')
      }
      function foldHead(num, title, meta) {
        return '<summary class="between method-sec-sum"><h2><span class="method-n">' + num + '</span>' + title + '</h2>' +
          '<span class="tiny muted">' + meta + ' <span class="method-fold-ico" aria-hidden="true"></span></span></summary>'
      }
      body = '<div class="method-tab-body" data-swap="1">' +
        '<div class="method-lead"><b>先练嘴，再练耳</b><span>字 → 词 → 句：发音是固定的，先看部位和嘴型，再跟读。</span></div>' +
        '<details class="method-sec method-fold" data-msec="sound-teams"' + (foldOpen('sound-teams') ? ' open' : '') + '>' +
          foldHead(1, '发音部位 · 三支施工队', '7 个代表音') +
          '<div class="method-sec-body">' +
            '<p class="small muted method-sec-desc">27 个收音不用逐个背，按双唇、舌尖、舌根三队归到 7 个代表音；先分「堵死 / 鼻音」。</p>' +
            '<div class="team-grid">' + teamsHTML + '</div>' +
            '<ul class="method-notes">' + METHOD.articulationNotes.map(function (n) { return '<li>' + esc(n) + '</li>' }).join('') + '</ul>' +
          '</div>' +
        '</details>' +
        '<details class="method-sec method-fold" id="method-gates" data-msec="sound-gates"' + (foldOpen('sound-gates', !!methodUI.run) ? ' open' : '') + '>' +
          foldHead(2, '三关自测', '已过 ' + gatesPassed + ' / 3 关') +
          '<div class="method-sec-body">' +
            '<p class="small muted method-sec-desc">见字能拼 → 收音与双收音 → 连读与音变。按门槛分流，不必一次全测。</p>' +
            gateHTML +
          '</div>' +
        '</details>' +
        '<details class="method-sec method-fold" data-msec="sound-triplets"' + (foldOpen('sound-triplets') ? ' open' : '') + '>' +
          foldHead(6, '易混音 · 最小组对比', '送气 / 松 / 紧 · 元音') +
          '<div class="method-sec-body">' +
            '<p class="small muted method-sec-desc">先慢速对比同部位的三档，再带入元音拼读；元音 ㅐ/ㅔ、ㅒ/ㅖ 口语近同，但拼写不能混。</p>' +
            '<div class="triplet-grid">' + tripletsHTML + '</div>' +
            '<div class="method-more"><span class="small muted">已内置 15 组最小对立，可继续做听音选词。</span><button type="button" class="btn ghost small" data-nav="quiz/pairs">去最小对立听辨 →</button></div>' +
          '</div>' +
        '</details>' +
        '<details class="method-sec method-fold" data-msec="sound-spiral"' + (foldOpen('sound-spiral') ? ' open' : '') + '>' +
          foldHead(7, '螺旋复习 · 收音 → 连读 → 音变', '4 步') +
          '<div class="method-sec-body">' +
            '<p class="small muted method-sec-desc">不要求背规则；先分别读两个字，再快速连读，剩下靠例词积累。</p>' +
            '<div class="spiral-list">' + spiralHTML + '</div>' +
            '<div class="spiral-demos soft"><div class="eyebrow">连读 / 音变拆步</div>' + spiralDemo + '</div>' +
          '</div>' +
        '</details>' +
        '</div>'
    return body
  }

  function methodTabSentenceHtml(ctx) {
    var body = ''
      /* 3. 字 → 词 → 句 */
      var subj = METHOD.builder.subjects[methodUI.subj] || METHOD.builder.subjects[0]
      var obj = METHOD.builder.objects[methodUI.obj] || METHOD.builder.objects[0]
      var subjKr = subj.kr + subj.topic
      var objKr = obj.kr + obj.particle
      var sentence = subjKr + ' ' + objKr + ' ' + obj.verb
      var subjChips = METHOD.builder.subjects.map(function (s, i) {
        return '<button type="button" class="chip chip-btn' + (i === methodUI.subj ? ' is-on' : '') + '" data-action="method-builder-subj" data-i="' + i + '" aria-pressed="' + (i === methodUI.subj ? 'true' : 'false') + '"><span class="korean">' + esc(s.kr) + '</span> · ' + esc(s.zh) + '</button>'
      }).join('')
      var objChips = METHOD.builder.objects.map(function (o, i) {
        return '<button type="button" class="chip chip-btn' + (i === methodUI.obj ? ' is-on' : '') + '" data-action="method-builder-obj" data-i="' + i + '" aria-pressed="' + (i === methodUI.obj ? 'true' : 'false') + '"><span class="korean">' + esc(o.kr) + '</span> · ' + esc(o.zh) + '</button>'
      }).join('')
      var builderHTML = '<section class="method-sec">' +
        '<div class="between"><h2><span class="method-n">3</span>字 → 词 → 句 · 主宾谓造句</h2><span class="tiny muted">选主语 + 宾语</span></div>' +
        '<p class="small muted method-sec-desc">' + esc(METHOD.builder.tip) + '</p>' +
        '<div class="builder-board soft">' +
          '<div class="builder-pick"><span class="builder-label">主语</span><div class="chiprow">' + subjChips + '</div></div>' +
          '<div class="builder-pick"><span class="builder-label">宾语</span><div class="chiprow">' + objChips + '</div></div>' +
          '<div class="word-order" aria-label="韩语语序">' +
            '<div class="word-token token-subj"><span class="tok-tag">主语</span><b class="korean">' + esc(subjKr) + '</b></div>' +
            '<div class="word-token token-obj"><span class="tok-tag">宾语</span><b class="korean">' + esc(objKr) + '</b></div>' +
            '<div class="word-token token-verb"><span class="tok-tag">动词</span><b class="korean">' + esc(obj.verb) + '</b></div>' +
          '</div>' +
          '<div class="builder-compare">' +
            '<div><span class="tiny muted">中文语序 · 主谓宾</span><div class="builder-cn">' + esc(subj.zh) + ' <i>+</i> ' + esc(obj.verbZh) + ' <i>+</i> ' + esc(obj.zh) + '</div></div>' +
            '<div class="builder-arrow" aria-hidden="true">→</div>' +
            '<div><span class="tiny muted">韩语语序 · 主宾谓</span><div class="korean builder-kr">' + esc(sentence) + '</div></div>' +
          '</div>' +
          '<div class="between builder-foot">' + (hasOfflineAudio(sentence) ? '<button type="button" class="btn small" data-say="' + esc(sentence) + '">♪ 听整句</button>' : '<span class="btn small is-disabled" aria-disabled="true">离线音频未随包提供</span>') +
            '<span class="tiny muted">' + esc(subj.note + ' · ' + obj.note) + '</span></div>' +
        '</div>' +
        '<div class="method-callout"><b>名词是积木</b><span class="small muted">积木后面贴助词：은/는 提话题、이/가 聚焦主语、을/를 标宾语。下一步把动词的词干和词尾拆开。</span></div>' +
        '</section>'

      /* 4. 包装纸实验室 */
      var verb = METHOD.wrapper.verbs[methodUI.verb] || METHOD.wrapper.verbs[0]
      var ending = METHOD.wrapper.endings[methodUI.form] || METHOD.wrapper.endings[0]
      var form = verb.forms[methodUI.form] || verb.forms[0]
      var verbChips = METHOD.wrapper.verbs.map(function (v, i) {
        return '<button type="button" class="chip chip-btn' + (i === methodUI.verb ? ' is-on' : '') + '" data-action="method-wrap-verb" data-i="' + i + '" aria-pressed="' + (i === methodUI.verb ? 'true' : 'false') + '"><span class="korean">' + esc(v.dict) + '</span> · ' + esc(v.zh) + '</button>'
      }).join('')
      var endingChips = METHOD.wrapper.endings.map(function (e, i) {
        return '<button type="button" class="chip chip-btn' + (i === methodUI.form ? ' is-on' : '') + '" data-action="method-wrap-form" data-i="' + i + '" aria-pressed="' + (i === methodUI.form ? 'true' : 'false') + '">' + esc(e.label) + '</button>'
      }).join('')
      var wrapperHTML = '<section class="method-sec">' +
        '<div class="between"><h2><span class="method-n">4</span>包装纸实验室 · 词干 + 词尾</h2><span class="tiny muted">8 动词 × 5 词尾</span></div>' +
        '<p class="small muted method-sec-desc">' + esc(METHOD.wrapper.tip) + '</p>' +
        '<div class="wrapper-lab soft">' +
          '<div class="wrap-pick"><span class="builder-label">选动词原形</span><div class="chiprow">' + verbChips + '</div></div>' +
          '<div class="wrap-pick"><span class="builder-label">换上词尾</span><div class="chiprow">' + endingChips + '</div></div>' +
          '<div class="wrap-peel">' +
            '<div class="peel-original"><span class="tiny muted">原形</span><span class="korean">' + esc(verb.stem) + '<em class="peel-paper">' + esc(verb.dict.slice(verb.stem.length)) + '</em></span><span class="peel-label">包装纸 ' + esc(verb.dict.slice(verb.stem.length)) + '</span></div>' +
            '<div class="peel-arrow" aria-hidden="true">↓ 撕掉包装纸</div>' +
            '<div class="peel-stem"><span class="tiny muted">词干</span><b class="korean">' + esc(verb.stem) + '</b></div>' +
          '</div>' +
          '<div class="wrap-build">' +
            '<span class="wrap-piece korean">' + esc(verb.stem) + '</span><span class="wrap-op">+</span>' +
            '<span class="wrap-piece is-ending">' + esc(ending.ending) + '</span><span class="wrap-op">→</span>' +
            (hasOfflineAudio(form.form) ? '<button type="button" class="wrap-result korean" data-say="' + esc(form.form) + '">' + esc(form.form) + ' <span class="sound-play">♪</span></button>' : '<span class="wrap-result korean">' + esc(form.form) + '</span>') +
          '</div>' +
          '<div class="wrap-note"><span class="small">' + esc(form.zh) + '</span><span class="tiny muted">' + esc(form.note) + '</span></div>' +
        '</div>' +
        '</section>'

      /* 5. 助词对比实验室 */
      var pcards = METHOD.particles.cards.map(function (c) {
        return '<article class="particle-card">' +
          '<div class="between"><h3 class="korean">' + esc(c.particle) + '</h3><span class="chip">' + esc(c.tag) + '</span></div>' +
          '<p class="tiny muted">' + esc(c.focus + ' · ' + c.tip) + '</p>' +
          c.examples.map(function (ex) {
            return '<div class="particle-ex"><div class="between">' + (hasOfflineAudio(ex.kr) ? '<button type="button" class="korean particle-ex-kr" data-say="' + esc(ex.kr) + '">' + esc(ex.kr) + ' <span class="sound-play">♪</span></button>' : '<span class="korean particle-ex-kr">' + esc(ex.kr) + '</span>') + '</div>' +
              '<div class="small muted">' + esc(ex.zh) + ' · ' + esc(ex.note) + '</div></div>'
          }).join('') +
          '</article>'
      }).join('')
      var pqList = METHOD.particles.quiz
      var pq = pqList[methodUI.particleQ] || pqList[0]
      var pa = methodUI.particleAns
      var popts = pq.options.map(function (opt, i) {
        return '<button type="button" class="chip chip-btn korean' + (pa === i ? (i === pq.options.indexOf(pq.answer) ? ' is-on' : ' is-off') : '') + '" data-action="method-particle-pick" data-i="' + i + '"' + (pa !== null ? ' disabled' : '') + '>' + esc(opt) + '</button>'
      }).join('')
      var pfeedback = ''
      if (pa !== null) {
        var pcorrect = pq.options[pa] === pq.answer
        pfeedback = '<div class="particle-feedback ' + (pcorrect ? 'is-right' : 'is-wrong') + '">' +
          '<div class="between"><b>' + (pcorrect ? '答对了' : '再想一步') + '</b>' + (hasOfflineAudio(pq.sentence) ? '<button type="button" class="chip chip-btn" data-say="' + esc(pq.sentence) + '">♪ 听整句</button>' : '') + '</div>' +
          '<div class="korean particle-full">' + esc(pq.sentence) + '</div>' +
          '<p class="small muted">' + esc(pq.why) + '</p>' +
          '<button type="button" class="btn primary small" data-action="method-particle-next">' + (methodUI.particleQ < pqList.length - 1 ? '下一题 →' : '重新开始') + '</button>' +
          '</div>'
      }
      var particleHTML = '<section class="method-sec">' +
        '<div class="between"><h2><span class="method-n">5</span>助词对比 · 贴身份标签</h2><span class="tiny muted">은/는 · 이/가 · 을/를</span></div>' +
        '<p class="small muted method-sec-desc">' + esc(METHOD.particles.intro) + '</p>' +
        '<div class="particle-grid">' + pcards + '</div>' +
        '<div class="particle-quiz soft">' +
          '<div class="between"><span class="eyebrow">助词小测</span><span class="chip">第 ' + (methodUI.particleQ + 1) + ' / ' + pqList.length + ' 题</span></div>' +
          '<p class="particle-context">' + esc(pq.context) + '</p>' +
          '<div class="particle-sentence"><span class="korean">' + esc(pq.before) + '</span><span class="particle-blank' + (pa === null ? '' : (pq.options[pa] === pq.answer ? ' is-right' : ' is-wrong')) + '">' + esc(pa === null ? '?' : pq.options[pa]) + '</span><span class="korean">' + esc(pq.after) + '</span></div>' +
          '<div class="chiprow particle-opts">' + popts + '</div>' + pfeedback +
        '</div>' +
        '</section>'

      body = '<div class="method-tab-body" data-swap="1">' +
        '<div class="method-lead"><b>积木 + 零件</b><span>名词直接当积木；动词原形带「-다」包装纸，拆出词干再换词尾；助词贴在名词后面标身份。</span></div>' +
        builderHTML + wrapperHTML + particleHTML +
        '</div>'
    return body
  }

  function methodTabSpeakHtml(ctx) {
    var body = ''
      /* 8. 生活主题句型包 */
      var pack = METHOD.packs[methodUI.pack] || METHOD.packs[0]
      var packTabs = METHOD.packs.map(function (p, i) {
        return '<button type="button" class="chip chip-btn' + (i === methodUI.pack ? ' is-on' : '') + '" data-action="method-pack" data-i="' + i + '" aria-pressed="' + (i === methodUI.pack ? 'true' : 'false') + '">' + esc(p.title) + '</button>'
      }).join('')
      var packList = pack.items.map(function (it, i) {
        var key = it.key && it.key.trim() !== it.kr ? '<span class="pack-key">' + esc(it.key.trim()) + '</span>' : ''
        return '<div class="pack-row">' +
          '<span class="pack-n">' + (i + 1) + '</span>' +
          '<div class="pack-copy"><div class="korean pack-kr">' + esc(it.kr) + '</div><div class="small muted">' + esc(it.zh) + '</div>' + key + '</div>' +
          (hasOfflineAudio(it.kr) ? '<button type="button" class="play" data-say="' + esc(it.kr) + '" aria-label="播放 ' + esc(it.kr) + '">♪</button>' : '<span class="play is-muted" aria-hidden="true">–</span>') +
          '</div>'
      }).join('')
      var packsHTML = '<section class="method-sec">' +
        '<div class="between"><h2><span class="method-n">8</span>生活主题句型包</h2><span class="tiny muted">' + pack.items.length + ' 条</span></div>' +
        '<p class="small muted method-sec-desc">把发音落到词与句：-고 싶어요 10 句、네 六种语境、두 10 词、星期跟读。</p>' +
        '<div class="chiprow pack-tabs">' + packTabs + '</div>' +
        '<div class="pack-panel soft"><div class="between"><h3>' + esc(pack.title) + '</h3><span class="chip">' + pack.items.length + ' 条</span></div>' +
          '<p class="small muted">' + esc(pack.tip) + '</p>' +
          '<div class="pack-list">' + packList + '</div></div>' +
        '<div class="method-more"><span class="small muted">数词两套体系与时间表达在数字页；句型例句在 48 句型。</span>' +
          '<span class="row"><button type="button" class="btn ghost small" data-nav="numbers">数字 / 时间 →</button><button type="button" class="btn ghost small" data-nav="grammar">48 句型 →</button></span></div>' +
        '</section>'

      /* 9. 敬语层级 */
      var regCase = METHOD.register.cases[methodUI.regCase] || METHOD.register.cases[0]
      var regLevel = regCase.forms[methodUI.regLevel] || regCase.forms[0]
      var regCaseChips = METHOD.register.cases.map(function (c, i) {
        return '<button type="button" class="chip chip-btn' + (i === methodUI.regCase ? ' is-on' : '') + '" data-action="method-reg-case" data-i="' + i + '" aria-pressed="' + (i === methodUI.regCase ? 'true' : 'false') + '">' + esc(c.zh) + '</button>'
      }).join('')
      var regLevelChips = regCase.forms.map(function (f, i) {
        return '<button type="button" class="chip chip-btn' + (i === methodUI.regLevel ? ' is-on' : '') + '" data-action="method-reg-level" data-i="' + i + '" aria-pressed="' + (i === methodUI.regLevel ? 'true' : 'false') + '">' + esc(f.label) + '</button>'
      }).join('')
      var regRows = regCase.forms.map(function (f, i) {
        return '<button type="button" class="reg-row' + (i === methodUI.regLevel ? ' is-on' : '') + '" data-action="method-reg-level" data-i="' + i + '">' +
          '<span class="tiny muted">' + esc(f.label) + ' · ' + esc(f.ending) + '</span><span class="korean">' + esc(f.form) + '</span></button>'
      }).join('')
      var registerHTML = '<section class="method-sec">' +
        '<div class="between"><h2><span class="method-n">9</span>口语礼貌层级</h2><span class="tiny muted">同句三档切换</span></div>' +
        '<p class="small muted method-sec-desc">' + esc(METHOD.register.tip) + '</p>' +
        '<div class="reg-lab soft">' +
          '<div class="wrap-pick"><span class="builder-label">选一句话</span><div class="chiprow">' + regCaseChips + '</div></div>' +
          '<div class="wrap-pick"><span class="builder-label">选礼貌层级</span><div class="chiprow">' + regLevelChips + '</div></div>' +
          '<div class="reg-result">' +
            '<div class="between"><span class="eyebrow">' + esc(regCase.zh + ' · ' + regLevel.label) + '</span><span class="chip">' + esc(regLevel.ending) + '</span></div>' +
            '<div class="reg-form korean">' + esc(regLevel.form) + '</div>' +
            '<div class="small muted">' + esc(regLevel.when) + '</div>' +
            '<div class="actions">' + (hasOfflineAudio(regLevel.form) ? '<button type="button" class="btn small" data-say="' + esc(regLevel.form) + '">♪ 听这句</button>' : '') +
              '<button type="button" class="btn ghost small" data-nav="grammar">去 48 句型看语体例句 →</button></div>' +
          '</div>' +
          '<div class="reg-compare">' + regRows + '</div>' +
        '</div>' +
        '</section>'

      body = '<div class="method-tab-body" data-swap="1">' +
        '<div class="method-lead"><b>把话说到位</b><span>同一句话按场合换包装：日常礼貌最安全，正式敬语更庄重，半语只留给朋友和同龄人。</span></div>' +
        packsHTML + registerHTML +
        '</div>'
    return body
  }

  function methodTabRhythmHtml(ctx) {
    var body = ''
    var gatesPassed = ctx.gatesPassed
      /* 10. 学习节奏与阶段自检 */
      var tipsHTML = METHOD.rhythm.tips.map(function (t, i) {
        return '<article class="rhythm-tip soft"><span class="method-dot">' + (i + 1) + '</span><div><h3>' + esc(t.title) + '</h3><p class="small muted">' + esc(t.body) + '</p></div></article>'
      }).join('')
      var paceHTML = METHOD.rhythm.pace.map(function (p) {
        return '<div class="pace-card"><div class="tiny muted">' + esc(p.k) + '</div><div class="pace-v">' + esc(p.v) + '</div><div class="tiny muted">' + esc(p.d) + '</div></div>'
      }).join('')
      var cpHTML = METHOD.rhythm.checkpoints.map(function (cp, i) {
        return '<div class="checkpoint-row">' +
          '<span class="method-dot">' + (i + 1) + '</span>' +
          '<div class="checkpoint-copy"><b>' + esc(cp.title) + '</b><div class="small muted">' + esc(cp.desc) + '</div></div>' +
          '<button type="button" class="btn ghost small" data-nav="' + esc(cp.nav) + '">' + esc(cp.label) + ' →</button>' +
          '</div>'
      }).join('')
      body = '<div class="method-tab-body" data-swap="1">' +
        '<div class="method-lead"><b>每天 30–60 分钟就够</b><span>持续开口比每周突击更有效；允许休息 1–2 天再回来，不把打卡变成焦虑。</span></div>' +
        '<section class="method-sec">' +
          '<div class="between"><h2><span class="method-n">10</span>学习节奏 · 温和坚持</h2><span class="tiny muted">不设过重负担</span></div>' +
          '<div class="rhythm-tips">' + tipsHTML + '</div>' +
          '<div class="pace-grid">' + paceHTML + '</div>' +
          '<div class="soft rhythm-gate-status"><div class="between"><div><b>方法课自检进度</b><div class="small muted">三关已过 ' + gatesPassed + ' / 3 关 · 阶段自检比只看天数更有用</div></div>' +
            '<button type="button" class="btn small" data-nav="method/sound">去三关自测 →</button></div></div>' +
        '</section>' +
        '<section class="method-sec">' +
          '<div class="between"><h2>阶段自检</h2><span class="tiny muted">4 个阶段</span></div>' +
          '<p class="small muted method-sec-desc">先学透 40 音 + 第一册；当天内容尽量当天说出来一次。</p>' +
          '<div class="checkpoint-list">' + cpHTML + '</div>' +
        '</section>' +
        '<div class="footer-note">方法课 10 项：发音三队 · 三关自测 · 字词句 · 包装纸 · 助词对比 · 易混音 · 螺旋复习 · 句型包 · 礼貌层级 · 学习节奏。</div>' +
        '</div>'
    return body
  }

  function methodView(param) {
    if (!METHOD) {
      return '<div class="page method-page">' + pageHead({ back: '今日', eyebrow: 'Method · 方法课', title: '方法课', desc: '方法课内容尚未随包构建。' }) +
        '<div class="soft card"><p class="small muted">请先运行 npm run build 生成内容包，再重新打开页面。</p></div></div>'
    }
    var TABS = [
      { id: 'sound', lab: '发音', sub: '三队 · 三关 · 易混音 · 螺旋' },
      { id: 'sentence', lab: '造句', sub: '字词句 · 包装纸 · 助词' },
      { id: 'speak', lab: '表达', sub: '句型包 · 礼貌层级' },
      { id: 'rhythm', lab: '节奏', sub: '每天 30–60 分钟 · 阶段自检' }
    ]
    var tab = TABS.some(function (t) { return t.id === param }) ? param : 'sound'
    var finalById = {}, savedGates = (state.method && state.method.gates) || {}
    ;((C.phonology && C.phonology.finalSounds) || []).forEach(function (f) { finalById[f.id] = f })
    var gatesPassed = METHOD.gates.filter(function (g) { return savedGates[g.id] && savedGates[g.id].passed }).length
    var ctx = { finalById: finalById, savedGates: savedGates, gatesPassed: gatesPassed }
    var body = tab === 'sound' ? methodTabSoundHtml(ctx) : tab === 'sentence' ? methodTabSentenceHtml(ctx) : tab === 'speak' ? methodTabSpeakHtml(ctx) : methodTabRhythmHtml(ctx)
    var tabsHTML = '<nav class="method-tabs" aria-label="方法课分类">' + TABS.map(function (t) {
      var on = t.id === tab
      return '<button type="button" class="method-tab' + (on ? ' is-on' : '') + '" data-nav="method/' + t.id + '" aria-current="' + (on ? 'page' : 'false') + '">' +
        '<b>' + esc(t.lab) + '</b><span>' + esc(t.sub) + '</span></button>'
    }).join('') + '</nav>'

    return '<div class="page method-page">' +
      pageHead({
        back: '今日',
        eyebrow: 'Method · 方法课',
        title: '方法课',
        desc: '把 EZ韩语_朴老师 32 条教学归纳成 10 个可交互练习：发音部位、三关自测、字词句、包装纸、助词对比、易混音、螺旋复习、句型包、礼貌层级与学习节奏。',
        right: '<span class="chip">三关 ' + gatesPassed + ' / 3</span>'
      }) +
      tabsHTML + body +
      '</div>'
  }

  function mapView() {
    var learned = learnCount()
    var totalCardN = totalCards()
    var lm = letterMastery()
    var stories = (C.reading && C.reading.stories) || []
    var readN = stories.filter(function (s) { return !!state.reading.read[s.id] }).length
    var dlgKeys = Object.keys(DIALOGUES || {})
    var dlgDone = dlgKeys.filter(function (k) { return Number(state.dialogue.best[k] || 0) >= (DIALOGUES[k].steps || []).length }).length
    var radioTotal = 0
    var radioHeard = 0
    dlgKeys.forEach(function (id) {
      var n = radioLines(id).length
      radioTotal += n
      radioHeard += Math.min(n, radioHeardCount(id))
    })
    var speakHeard = Object.keys(state.speak.heard || {}).length
    var phraseTotal = C.stats.phrases || 0
    var typingPassed = Object.keys(state.typing.passed || {}).length
    var writingN = (state.writing.runs || []).length
    var journalN = Object.keys(state.journal.notes || {}).length
    var grammarSlots = Object.keys(state.grammar.practiced || {}).length
    var grammarTotal = (C.grammar && C.grammar.patterns ? C.grammar.patterns.length * 3 : 48 * 3)
    var mapDoneUnits = COURSE_UNITS.filter(function (u) { return courseUnitDone(u.id) }).length
    var mapWlDone = WRITING_TASKS.filter(function (t) {
      return (state.writingLab.drafts && String(state.writingLab.drafts[t.id] || '').trim()) || (state.writingLab.results && state.writingLab.results[t.id])
    }).length
    var mapExamN = (state.exam && state.exam.runs) ? state.exam.runs.length : 0
    var mapPlace = state.placement && state.placement.last
    var stages = [
      {
        title: '全阶段课程 · 6 级主线', desc: '从 L1 到 L6，教材主线与专项训练。', items: [
          { nav: 'course', ic: 'library', t: '全阶段课程', d: COURSE_LEVELS.length + ' 级 · ' + COURSE_UNITS.length + ' 单元 · 教材主线', prog: '已完成 ' + mapDoneUnits + ' / ' + COURSE_UNITS.length + ' 单元', pct: COURSE_UNITS.length ? mapDoneUnits / COURSE_UNITS.length * 100 : 0 },
          { nav: 'placement', ic: 'check', t: '分级测试', d: '12 题 · L1–L6 · 定位起点', prog: mapPlace ? '上次 ' + mapPlace.correct + '/' + mapPlace.total + ' · ' + (mapPlace.label || mapPlace.level) : '还没测', pct: null },
          { nav: 'grammarcat', ic: 'grammar', t: '语法库', d: GRAMMAR_ALL.length + ' 个语法点 · 按等级筛选 · 不规则变活' },
          { nav: 'vocabcat', ic: 'vocab', t: '分级词库', d: VOCAB_LEVEL_ALL.length + ' 词 · 发音 · 一键加入生词本', prog: '生词本 ' + (state.wordbook || []).length + ' 词', pct: null },
          { nav: 'writinglab', ic: 'spell', t: '写作实验室', d: WRITING_TASKS.length + ' 个任务 · TOPIK 51–54 · 草稿自动保存', prog: '已写 ' + mapWlDone + ' / ' + WRITING_TASKS.length + ' 个任务', pct: WRITING_TASKS.length ? mapWlDone / WRITING_TASKS.length * 100 : 0 },
          { nav: 'exam', ic: 'final', t: 'TOPIK 模拟考', d: EXAM_SETS.length + ' 套原创卷 · 限时计时 · 自动判分', prog: mapExamN ? '已考 ' + mapExamN + ' 次' : '还没考', pct: null },
          { nav: 'culture', ic: 'intro', t: '文化与汉字词', d: ((EXTRAS.culture || []).length) + ' 篇文化 · ' + ((EXTRAS.hanja || []).length) + ' 个汉字词根' },
          { nav: 'textbooks', ic: 'library', t: '教材对标', d: (CURRICULUM.textbooks || []).length + ' 套主流教材结构参考' }
        ]
      },
      {
        title: '从零开始', desc: '先看懂字、拼出音、打出来。', items: [
          { nav: 'start', ic: 'intro', t: '3 分钟上手', d: '目标 · 三件事 · 从哪开始' },
          { nav: 'letters', ic: 'letters', t: '40 音字母表', d: '元音 / 辅音 / 收音 + 口型例词', prog: lm.seen + ' / ' + lm.total + ' 已看', pct: lm.total ? lm.seen / lm.total * 100 : 0 },
          { nav: 'village', ic: 'letters', t: '40 音新手村', d: '12 课主线 · 6 类听辨 · 4 组易混', prog: '分 12 小步走', pct: null },
          { nav: 'spell', ic: 'spell', t: '拼块与盲拼', d: '三选择拼块 · 软键盘 · 盲拼', prog: '已跑 ' + (state.spell.runs || []).length + ' 轮', pct: null },
          { nav: 'phonology', ic: 'phonology', t: '音变规则', d: '7 规则 · 例词 · 听辨对立', prog: '已测 ' + ((state.phonology.runs || []).length + (state.phonology.listenRuns || []).length) + ' 轮', pct: null },
          { nav: 'numbers', ic: 'numbers', t: '数字 / 时间', d: '两套数词 · 量词 · 报时间价格' },
          { nav: 'typing', ic: 'spell', t: '韩语打字', d: '2-set 键盘 · 拼出单词 · 正确率', prog: '已通过 ' + typingPassed + ' 词', pct: Math.min(100, typingPassed / 20 * 100) },
          { nav: 'typeclub', ic: 'spell', t: '打字闯关', d: '5 关 + 60 秒街机', prog: '键位 → 段落', pct: null }
        ]
      },
      {
        title: '方法课 · 把韩语搭起来', desc: '用朴老师的方法，把字 → 词 → 句串成一条路。', items: [
          { nav: 'method/sound', ic: 'method', t: '发音三队 · 三关自测', d: '7 代表音 · 3 关 15 题 · 7 组易混音', prog: '已过 ' + methodGatesPassed() + ' / 3 关', pct: null },
          { nav: 'method/sentence', ic: 'grammar', t: '字词句 · 包装纸 · 助词', d: '主宾谓造句 · 8 动词 × 5 词尾 · 6 题对比', prog: '把积木拼成句子', pct: null },
          { nav: 'method/speak', ic: 'phrases', t: '生活句型包 · 礼貌层级', d: '-고 싶어 10 句 · 네 6 语境 · 두 10 词', prog: '同句三档切换', pct: null },
          { nav: 'method/rhythm', ic: 'review', t: '学习节奏 · 阶段自检', d: '每天 30–60 分钟 · 允许休息 1–2 天', prog: '4 个阶段', pct: null }
        ]
      },
      {
        title: '每天的主线', desc: '把新卡、手账和练习串成 30 天节奏。', items: [
          { nav: 'cards', ic: 'cards', t: '间隔复习卡', d: '到期复习 + 今日新卡 · FSRS', prog: learned + ' / ' + totalCardN + ' 已学', pct: totalCardN ? learned / totalCardN * 100 : 0 },
          { nav: 'journal', ic: 'review', t: '今日手账', d: '3 个词 · 今日一句 · 自动保存', prog: journalN + ' 天有笔记', pct: Math.min(100, journalN / 30 * 100) },
          { nav: 'practice', ic: 'review', t: '练习中心', d: '错题重做 · 5/10/20 分钟短组', prog: (state.mistakes || []).length + ' 道待重做', pct: null },
          { nav: 'post30', ic: 'final', t: '30 天后延展', d: '31–90 天 · 60 天轻剧情线', prog: '已勾 ' + Object.keys(state.extension.manual || {}).length + ' 项', pct: null },
          { nav: 'final', ic: 'final', t: '结营综合测试', d: '六项综合 + 100 词口述', prog: state.final && state.final.last ? '最近 ' + state.final.last.score + ' 分' : '还没测', pct: null }
        ]
      },
      {
        title: '把韩语用起来', desc: '听、说、读、写、拆、查，全部围绕真实场景。', items: [
          { nav: 'phrases', ic: 'phrases', t: '场景句', d: '场景分类 · 跟读 · 整组连播', prog: speakHeard + ' / ' + phraseTotal + ' 已听', pct: phraseTotal ? speakHeard / phraseTotal * 100 : 0 },
          { nav: 'dialogue', ic: 'dialogue', t: '分支对话', d: dlgKeys.length + ' 场景 · 回应录音自评', prog: dlgDone + ' / ' + dlgKeys.length + ' 走完', pct: dlgKeys.length ? dlgDone / dlgKeys.length * 100 : 0 },
          { nav: 'radio', ic: 'listen', t: '精听电台', d: '15 场景 · 盲听 / 逐句 / 连听', prog: radioHeard + ' / ' + radioTotal + ' 句已听', pct: radioTotal ? radioHeard / radioTotal * 100 : 0 },
          { nav: 'radio/daily', ic: 'listen', t: '每日电台', d: '1–3 分钟三档 · 往期 7 天' },
          { nav: 'skits', ic: 'dialogue', t: '短剧台词卡', d: '4 段 90 秒 · 跟读录音' },
          { nav: 'studio', ic: 'speak', t: '输出练习室', d: '7 类输出 · 本地校验与自评' },
          { nav: 'grammarlab', ic: 'grammar', t: '语法练习室', d: '6 章 · 易错点 · 错题/收藏' },
          { nav: 'decode', ic: 'phrases', t: '逐层拆读', d: '整句 → 词 → 音节 → 字母', prog: '支持来源上下句', pct: null },
          { nav: 'writing', ic: 'grammar', t: '写作练习', d: '48 句型 · 草稿按句型保存', prog: '已写 ' + writingN + ' 次 · ' + grammarSlots + '/' + grammarTotal + ' 槽', pct: grammarTotal ? grammarSlots / grammarTotal * 100 : 0 },
          { nav: 'reading', ic: 'library', t: '阅读拓展', d: '基础 8 + 分级 12 + 我的文章', prog: readN + ' / ' + stories.length + ' 基础篇读完', pct: stories.length ? readN / stories.length * 100 : 0 },
          { nav: 'wordpacks', ic: 'vocab', t: '主题词包', d: '12 词包 · 36 活用表达 · 生词本拼写' },
          { nav: 'dictionary', ic: 'review', t: '韩语词典', d: '本机词条 · 首字母 · 拆读收藏' }
        ]
      },
      {
        title: '回看与收藏', desc: '把学过的东西找回来、收进去、带走。', items: [
          { nav: 'review', ic: 'review', t: '学习回顾', d: '逐卡答案 · 最近 30 天 · 错题筛选' },
          { nav: 'wordbook', ic: 'vocab', t: '生词本', d: '乱序三档 · 模糊再练 · 转自定义卡片', prog: (state.wordbook || []).length + ' 词已收', pct: null },
          { nav: 'speak', ic: 'speak', t: '跟读录音', d: '原声 / 我的 · AB 对比 · 自评' },
          { nav: 'challenge', ic: 'final', t: '二周目挑战', d: '贴纸墙 · 毕业卡 · 三种严模式' },
          { nav: 'search', ic: 'review', t: '搜索本机', d: '课程 · 语法 · 写作 · 模考 · 词汇' },
          { nav: 'library', ic: 'library', t: '学习素材', d: '来源链接 · 卡片草稿', prog: (state.library.refs || []).length + ' 条素材', pct: null },
          { nav: 'stats', ic: 'stats', t: '进度与徽章', d: '图鉴 · 贴纸收藏 · 周报 · 备份', prog: '本机数据', pct: null }
        ]
      }
    ]
    function mapCard(it) {
      var hasBar = typeof it.pct === 'number'
      return '<button type="button" class="quick map-card" data-nav="' + esc(it.nav) + '">' +
        '<div class="t">' + icon(it.ic) + '<span>' + esc(it.t) + '</span></div>' +
        '<div class="d">' + esc(it.d) + '</div>' +
        (hasBar ? '<div class="map-track"><i style="width:' + Math.max(0, Math.min(100, Math.round(it.pct))) + '%"></i></div>' : '') +
        (it.prog ? '<div class="map-prog">' + esc(it.prog) + '</div>' : '') +
        '</button>'
    }
    return '<div class="page map-page">' +
      pageHead({ back: '今日', eyebrow: 'Guide · 学习地图', title: '学习地图', desc: '按「从零开始 → 方法课 → 每天主线 → 用起来 → 回看收藏」看清 30 天里所有入口，以及下一步该去哪。' }) +
      '<div class="statrow map-stats">' +
        '<div class="soft stat"><div class="n">' + learned + '</div><div class="k">已学卡 / ' + totalCardN + '</div></div>' +
        '<div class="soft stat"><div class="n">' + lm.seen + '/' + lm.total + '</div><div class="k">40 音看过</div></div>' +
        '<div class="soft stat"><div class="n">' + readN + '/' + stories.length + '</div><div class="k">微阅读读完</div></div>' +
        '<div class="soft stat"><div class="n">' + radioHeard + '/' + radioTotal + '</div><div class="k">电台已听句</div></div>' +
      '</div>' +
      stages.map(function (st, si) {
        return '<section class="map-stage zone"><div class="between zone-head"><h2><span class="map-step">' + (si + 1) + '</span>' + esc(st.title) + '</h2><span class="tiny muted">' + st.items.length + ' 个入口</span></div>' +
          '<p class="small muted map-stage-desc">' + esc(st.desc) + '</p>' +
          '<div class="quickgrid map-grid">' + st.items.map(mapCard).join('') + '</div></section>'
      }).join('') +
      '<div class="footer-note">这张地图只做导航，不新增打卡负担；每张卡片的进度都直接从本机已有学习记录算出。</div>' +
      '</div>'
  }

      function statsOverviewHtml(vm) {
    var learned = vm.learned, pct = vm.pct, reviews = vm.reviews, streak = vm.streak
    return '<div class="page stats-page">' +
      pageHead({
        eyebrow: 'Progress · 本机',
        title: '进度与数据',
        desc: '所有记录只在这台设备；导出 .h30 可把进度和录音一起带走。'
      }) +
      '<div class="stats-quick" role="group" aria-label="进度页分区快速定位"><button type="button" class="btn ghost small" data-action="stats-jump" data-target="statsSettingsSec">学习设置</button><button type="button" class="btn ghost small" data-action="stats-jump" data-target="statsBackupSec">备份恢复</button><button type="button" class="btn ghost small" data-action="stats-jump" data-target="statsMetricsFold">成绩明细</button></div>' +
      '<div class="statrow">' +
      '<div class="soft stat"><div class="n">' +
      learned +
      '</div><div class="k">已学卡片 / ' +
      totalCards() +
      '</div></div>' +
      '<div class="soft stat"><div class="n">' +
      pct +
      '%</div><div class="k">覆盖率</div></div>' +
      '<div class="soft stat"><div class="n">' +
      reviews +
      '</div><div class="k">累计评分次数</div></div>' +
      '<div class="soft stat"><div class="n">' +
      streak +
      '</div><div class="k">连续学习天数</div></div>' +
      '</div>'
  }

  function statsMasteryHtml(vm) {
    var lm = vm.lm, masteryChips = vm.masteryChips, firstUnseen = vm.firstUnseen
    return '<section class="zone stats-zone">' +
      '<div class="zone-head"><span class="zone-no">01</span><h2>学习进度</h2><span class="zone-sub">40 音掌握与新增模块</span></div>' +
      '<section class="soft">' +
      '<div class="between"><h2>40 音掌握</h2><span class="chip">' +
      lm.seen +
      ' / ' +
      lm.total +
      '</span></div>' +
      '<div class="mastery-track"><i style="width:' +
      (lm.total ? Math.round(lm.seen / lm.total * 100) : 0) +
      '%"></i></div>' +
      '<div class="report-row"><span>看过（进过详情页）</span><b>' +
      lm.seen +
      ' / ' +
      lm.total +
      '</b></div>' +
      '<div class="report-row"><span>描过红</span><b>' +
      lm.traced +
      ' 个' +
      (lm.avgTrace ? ' · 均分 ' + lm.avgTrace + '%' : '') +
      '</b></div>' +
      (masteryChips ? '<div class="chip-row" style="margin-top:var(--sp-2)"><span class="small muted">描红偏弱</span>' + masteryChips + '</div>' : '') +
      '<div class="pager-foot" style="margin-top:var(--sp-3)">' +
      (firstUnseen
            ? '<button type="button" class="btn small" data-action="letter" data-letter="' + esc(firstUnseen.id) + '">从没看的 ' + esc(firstUnseen.id) + ' 开始</button>'
            : '<span class="small muted">40 音都看过了，回到字母表挑一个复习。</span>') +
      '<button type="button" class="btn ghost small" data-nav="letters">字母表</button>' +
      '</div>' +
      '<p class="small muted" style="margin-top:var(--sp-2)">「看过」是打开过字母详情；描红分按覆盖率与越界率算，<65% 的字母会出现在上面，方便回去再描一遍。</p>' +
      '</section>' +
      fullStageProgressHtml() +
      torProgressHtml() +
      '</section>'
  }

  function fullStageProgressHtml() {
    var doneUnits = COURSE_UNITS.filter(function (u) { return courseUnitDone(u.id) }).length
    var curLv = courseLevelById(state.course && state.course.level)
    var wl = state.writingLab || {}
    var tasksWithWork = WRITING_TASKS.filter(function (t) {
      return (wl.drafts && String(wl.drafts[t.id] || '').trim()) || (wl.results && wl.results[t.id])
    }).length
    var tasksPassed = WRITING_TASKS.filter(function (t) { return wl.results && wl.results[t.id] && wl.results[t.id].inRange }).length
    var examRuns = (state.exam && state.exam.runs) || []
    var bestObj = (state.exam && state.exam.best) || {}
    var bestSummary = Object.keys(bestObj).map(function (k) {
      var b = bestObj[k]
      return b ? b.score + '/' + b.total : ''
    }).filter(Boolean).join(' · ')
    var placement = state.placement && state.placement.last
    return '<section class="soft fullstage-progress" style="margin-top:var(--sp-4)">' +
      '<div class="between"><h2>全阶段课程与专项</h2><span class="chip">' + doneUnits + ' / ' + COURSE_UNITS.length + ' 单元</span></div>' +
      '<div class="report-row"><span>当前主线</span><b>' + esc(curLv.title) + (curLv.topik ? ' · ' + esc(curLv.topik) : '') + '</b></div>' +
      '<div class="report-row"><span>课程单元完成</span><b>' + doneUnits + ' / ' + COURSE_UNITS.length + ' 单元</b></div>' +
      '<div class="report-row"><span>分级测试</span><b>' + (placement ? '最近 ' + placement.correct + '/' + placement.total + ' · ' + esc(placement.label || placement.level || '已测') : '还没测') + '</b></div>' +
      '<div class="report-row"><span>写作实验室</span><b>' + tasksWithWork + ' / ' + WRITING_TASKS.length + ' 个任务已写 · 达标 ' + tasksPassed + '</b></div>' +
      '<div class="report-row"><span>TOPIK 模拟考</span><b>' + (examRuns.length ? '已考 ' + examRuns.length + ' 次 · 最佳 ' + esc(bestSummary || '—') : '还没考') + '</b></div>' +
      '<div class="row wrap" style="margin-top:var(--sp-3)"><button type="button" class="btn ghost small" data-nav="course">继续全阶段课程</button><button type="button" class="btn ghost small" data-nav="placement">分级测试</button><button type="button" class="btn ghost small" data-nav="writinglab">写作实验室</button><button type="button" class="btn ghost small" data-nav="exam">TOPIK 模拟考</button></div>' +
      '</section>'
  }

  function statsCollectionHtml(vm) {
    var badgeGot = vm.badgeGot, badges = vm.badges, badgeRows = vm.badgeRows, heardMapForCollect = vm.heardMapForCollect, collectRows = vm.collectRows, storyGotN = vm.storyGotN, storyStickerRows = vm.storyStickerRows
    var sceneGot = C.phrases.scenes.filter(function (sc) { return sc.items.some(function (it, j) { return !!heardMapForCollect[sc.id + '-' + pad(j + 1)] }) }).length
    return '<section class="zone stats-zone">' +
      '<div class="zone-head"><span class="zone-no">02</span><h2>收藏与成就</h2><span class="zone-sub">30 天图鉴 · 场景收藏册 · 故事贴纸馆</span></div>' +
      '<details class="soft stats-collect">' +
      '<summary class="stats-collect-sum"><span><b>已点亮 ' + (badgeGot + sceneGot + storyGotN) + ' 项</b><span class="small muted"> · 图鉴 ' + badgeGot + '/' + badges.length + ' · 场景 ' + sceneGot + '/' + C.phrases.scenes.length + ' · 贴纸 ' + storyGotN + '/' + ((C.reading && C.reading.stories) || []).length + '</span></span><span class="small muted">展开查看</span></summary>' +
      '<div class="stats-collect-body">' +
      '<div class="between"><h2>30 天图鉴</h2><span class="chip">' +
      badgeGot +
      ' / ' +
      badges.length +
      ' 枚</span></div>' +
      '<p class="small muted" style="margin:4px 0 8px">按本机学习记录自动点亮；灰色是还没达成的下一枚。</p>' +
      '<div class="badge-grid">' +
      badgeRows +
      '</div>' +
      '<div class="between stats-subhead" style="margin-top:var(--sp-4)"><h3>场景收藏册</h3><span class="small muted">' +
      sceneGot +
      ' / ' +
      C.phrases.scenes.length +
      '</span></div>' +
      '<p class="small muted" style="margin:4px 0 8px">在「场景句」点 ♪ 或「连播」听过一句，就收录对应场景；整组听完盖「全收」。点卡片直接去练。</p>' +
      '<div class="collect-grid">' +
      collectRows +
      '</div>' +
      '<div class="between stats-subhead" style="margin-top:var(--sp-4)"><h3>故事贴纸馆</h3><span class="small muted">' +
      storyGotN +
      ' / ' +
      ((C.reading && C.reading.stories) || []).length +
      '</span></div>' +
      '<p class="small muted" style="margin:4px 0 8px">读完一篇微阅读，就收录对应主题贴纸；点贴纸直接回到那篇故事。</p>' +
      '<div class="collect-grid story-sticker-grid">' +
      storyStickerRows +
      '</div>' +
      '</div></details>'
      '</section>'
  }

  function statsCheckpointWeeklyHtml(vm) {
    var cpChart = vm.cpChart, cpRecord = vm.cpRecord, heatItems = vm.heatItems, weekReviews = vm.weekReviews, weekNewTotal = vm.weekNewTotal, letterLearned = vm.letterLearned, allLetterCards = vm.allLetterCards, weakLetterText = vm.weakLetterText, weeklyForecast = vm.weeklyForecast, weeklyForecastRows = vm.weeklyForecastRows
    return '<section class="zone stats-zone">' +
      '<div class="zone-head"><span class="zone-no">03</span><h2>检查与周报</h2><span class="zone-sub">检查点 · 最近 7 天学情</span></div>' +
      '<section class="soft">' +
      '<h2>检查点</h2>' +
      '<div class="cp-grid">' +
      cpChart +
      '</div>' +
      (cpRecord || '') +
      '<p class="tiny muted" style="margin-top:var(--sp-2)">拼读正确率来自 20 词自测；自评来自四维跟读。检查点当天完成拼读测试会自动记录，也可以手动记录最近一次测试。</p>' +
      '</section>' +
      '<section class="soft weekly-report" style="margin-top:var(--sp-4)">' +
      '<div class="between"><h2>学情周报</h2><span class="chip">最近 7 天</span></div>' +
      '<div class="heat-grid">' +
      heatItems.join('') +
      '</div>' +
      '<div class="report-row"><span>本周评分 / 新学</span><b>' +
      weekReviews +
      ' 次 · ' +
      weekNewTotal +
      ' 张</b></div>' +
      '<div class="report-row"><span>已学字母</span><b>' +
      letterLearned +
      ' / ' +
      allLetterCards.length +
      '</b><span class="tiny muted">薄弱：' +
      esc(weakLetterText) +
      '</span></div>' +
      '<div class="report-row"><span>未来 7 天到期</span><b>' +
      weeklyForecast.reduce(function (n, x) { return n + x.count }, 0) +
      ' 张</b></div>' +
      '<div class="load-chart compact">' +
      weeklyForecastRows +
      '</div>' +
      '<p class="tiny muted">热力图显示最近 7 天评分次数（含新学）；「保」是补签日。已学字母只统计 40 音卡片（至少评分过一次）。</p>' +
      '</section>'
      '</section>'
  }

  function statsSettingsHtml(vm) {
    var started = vm.started, tts = vm.tts, fixedAudio = vm.fixedAudio, audioBytes = vm.audioBytes, asrEngine = vm.asrEngine, asrText = vm.asrText, asrReady = vm.asrReady
    return '<section class="zone stats-zone">' +
      '<div class="zone-head"><span class="zone-no">04</span><h2>设置与数据</h2><span class="zone-sub">学习节奏 · 成绩明细 · 备份与恢复</span></div>' +
      '<section class="soft" id="statsSettingsSec">' +
      '<div class="between"><h2>学习设置</h2><span class="tiny muted">常改项</span></div>' +
      '<div class="setting"><span class="setting-label">课程新卡每日上限<span class="setting-note">D6 至少 20 · 受周预算限制</span></span>' +
      picker('newLimit', '课程新卡每日上限', [6, 8, 10, 12, 14, 16, 18].map(function (n) {
            return { value: n, label: n + ' 张' }
          }), state.settings.newLimit) +
      '</div>' +
      '<div class="setting"><span class="setting-label">每日评分目标<span class="setting-note">新学与复习都计入</span></span>' +
      picker('dailyGoal', '每日评分目标次数', [10, 15, 20, 30].map(function (n) {
            return { value: n, label: n + ' 次' }
          }), state.settings.dailyGoal) +
      '</div>' +
      '<div class="setting"><span class="setting-label">每日复习上限<span class="setting-note">超出顺延明天</span></span>' +
      picker('reviewCap', '每日复习上限', [40, 60, 90, 120].map(function (n) {
            return { value: n, label: n + ' 张' }
          }), reviewCap()) +
      '</div>' +
      '<div class="setting"><span>本地提醒 <span class="tiny muted">打开应用时提示</span></span>' +
      '<button type="button" class="btn small toggle-switch" data-action="toggle-reminder" role="switch" aria-checked="' +
      (state.settings.reminderOn ? 'true' : 'false') +
      '" aria-label="本地提醒，当前' +
      (state.settings.reminderOn ? '已开启' : '已关闭') +
      '"><span class="switch-track" aria-hidden="true"><i></i></span><span>' +
      (state.settings.reminderOn ? '已开启' : '已关闭') +
      '</span></button></div>' +
      '<div class="setting"><span class="setting-label">连续天数保护<span class="setting-note">补签昨天</span></span><span class="muted small">' +
      (state.freezeDays[dateKey(yesterdayDate())] ? '昨天已补签' : hasStudyDay(yesterdayDate()) ? '昨天已有记录' : freezeAvailable() ? '可补签 1 次' : '本周已补签') +
      (freezeAvailable() ? ' <button type="button" class="btn ghost small" data-action="freeze-streak">补签昨天</button>' : '') +
      '</span></div>' +
      '<div class="setting"><span>场景页显示中文</span>' +
      '<button type="button" class="btn small toggle-switch" data-action="toggle-zh" role="switch" aria-checked="' +
      (state.settings.showZh ? 'true' : 'false') +
      '" aria-label="场景页显示中文，当前' +
      (state.settings.showZh ? '已开启' : '已关闭') +
      '"><span class="switch-track" aria-hidden="true"><i></i></span><span>' +
      (state.settings.showZh ? '已开启' : '已关闭') +
      '</span></button></div>' +
      '<div class="setting"><span>开始日期</span><span class="muted small">' +
      esc(started) +
      ' · 第 ' +
      dayIndex() +
      ' 天</span></div>' +
      '<div class="setting"><span>语音</span><span class="muted small">' +
      tts +
      '</span></div>' +
      '<div class="setting"><span>离线音频</span><span class="muted small">' +
      fixedAudio +
      ' 条' +
      (audioBytes ? ' · 约 ' + (audioBytes / 1048576).toFixed(1) + ' MB' : '') +
      ' · 随包内置，不可清理</span></div>' +
      (window.H30Speech ? '<div class="setting"><span>安装包</span><span class="muted small">' + (asrEngine === 'vosk' ? '完整版 · 含 Vosk 离线模型' : '轻量版 · 不含 Vosk 模型') + '</span></div>' : '') +
      '<div class="setting"><span>语音识别</span><span class="muted small">' +
      esc(asrText) +
      (asrReady ? ' · <button type="button" class="btn ghost small" data-action="asr-test"' + (asrProbe && asrProbe.listening ? ' disabled' : '') + '>' + (asrProbe && asrProbe.listening ? '识别中…' : '测试') + '</button>' : '') +
      '</span></div>' +
      (asrProbe ? '<div class="asrline" aria-live="polite">' + (asrProbe.listening ? '<span class="pulse"></span>' : '') +
          '<span id="asrNote">' + esc(asrProbe.listening ? (asrProbe.note || '正在听…请说一句韩语') : (asrProbe.text ? '识别为「' + asrProbe.text + '」' : '没听清：' + (asrProbe.error || ''))) + '</span></div>' : '') +
      '</section>'
  }

  function statsMetricsFoldHtml(vm) {
    var due = vm.due, dueToday = vm.dueToday, rateAvg = vm.rateAvg, rate = vm.rate, grammarDone = vm.grammarDone
    return '<details class="soft fold-panel" id="statsMetricsFold" style="margin-top:var(--sp-4)"><summary>各项测验成绩与数据明细 · 23 项</summary>' +
      '<div class="setting"><span>到期复习</span><span class="muted small">' +
      due +
      ' 张 · 今日可排 ' +
      dueToday +
      ' 张 · 上限 ' +
      reviewCap() +
      (dueOverCap() ? ' · 顺延 ' + dueOverCap() : '') +
      '</span></div>' +
      '<div class="setting"><span>跟读录音</span><span class="muted small">' +
      state.speak.count +
      ' 次' +
      (state.speak.lastAt ? ' · 最近 ' + esc(state.speak.lastAt.slice(0, 10)) : '') +
      '</span></div>' +
      '<div class="setting"><span>跟读自评</span><span class="muted small">均分 ' +
      rateAvg +
      ' · 已评 ' +
      rate.rated +
      '/' +
      rate.total +
      ' 句</span></div>' +
      '<div class="setting"><span>句型替换</span><span class="muted small">已练 ' +
      grammarDone +
      '/' +
      C.grammar.patterns.length * 3 +
      ' 槽位</span></div>' +
      '<div class="setting"><span>句意配对</span><span class="muted small">' +
      (state.grammar.quizLast ? '最近 ' + state.grammar.quizLast.accuracy + '% · ' + state.grammar.quizLast.correct + '/' + state.grammar.quizLast.total : '还没测') +
      '</span></div>' +
      '<div class="setting"><span>40 音抽样（20 题）</span><span class="muted small">' +
      (state.quizzes.sound ? state.quizzes.sound.correct + '/' + state.quizzes.sound.total + ' · ' + state.quizzes.sound.accuracy + '%' : '还没测') +
      '</span></div>' +
      '<div class="setting"><span>最小对立</span><span class="muted small">' +
      (state.quizzes.pairs ? state.quizzes.pairs.correct + '/' + state.quizzes.pairs.total + ' · ' + state.quizzes.pairs.accuracy + '%' : '还没测') +
      '</span></div>' +
      '<div class="setting"><span>词汇抽测</span><span class="muted small">' +
      (state.quizzes.vocab ? state.quizzes.vocab.correct + '/' + state.quizzes.vocab.total + ' · ' + state.quizzes.vocab.accuracy + '%' : '还没测') +
      '</span></div>' +
      '<div class="setting"><span>只读词认义</span><span class="muted small">' +
      (state.quizzes.passive ? state.quizzes.passive.correct + '/' + state.quizzes.passive.total + ' · ' + state.quizzes.passive.accuracy + '%' : '还没测') +
      '</span></div>' +
      '<div class="setting"><span>场景听力</span><span class="muted small">' +
      (state.quizzes.listen ? state.quizzes.listen.correct + '/' + state.quizzes.listen.total + ' · ' + state.quizzes.listen.accuracy + '%' : '还没测') +
      '</span></div>' +
      '<div class="setting"><span>100 词口述</span><span class="muted small">' +
      (state.oral.last ? Math.round(state.oral.last.duration) + ' 秒 · ' + (state.oral.last.score ? state.oral.last.score + '/5' : '未自评') : '还没录') +
      '</span></div>' +
      '<div class="setting"><span>拼读自测</span><span class="muted small">' +
      (state.check.last ? '最近 ' + state.check.last.accuracy + '% · ' + state.check.last.total + ' 词' + (state.check.last.slow ? ' · 慢 ' + state.check.last.slow : '') : '还没测') +
      '</span></div>' +
      '<div class="setting"><span>音变自测</span><span class="muted small">' +
      (state.phonology.last ? '看字选音 ' + state.phonology.last.accuracy + '% · ' + state.phonology.last.total + ' 例' : '看字选音未测') +
      (state.phonology.listenLast ? ' · 听音选写 ' + state.phonology.listenLast.accuracy + '%' : ' · 听音选写未测') +
      (state.phonology.finalLast ? ' · 7 代表音 ' + state.phonology.finalLast.accuracy + '%' : ' · 7 代表音未测') +
      '</span></div>' +
      '<div class="setting"><span>1 分钟自介</span><span class="muted small">' +
      (state.intro.attempts.length ? '已录 ' + state.intro.attempts.length + ' 次 · 最近 ' + Number(state.intro.attempts[state.intro.attempts.length - 1].duration || 0).toFixed(1) + ' 秒' : '还没录') +
      '</span></div>' +
      '<div class="setting"><span>全阶段课程</span><span class="muted small">' +
      COURSE_UNITS.filter(function (u) { return courseUnitDone(u.id) }).length +
      ' / ' + COURSE_UNITS.length + ' 单元 · 当前 ' + esc(courseLevelById(state.course && state.course.level).title) +
      '</span></div>' +
      '<div class="setting"><span>分级测试</span><span class="muted small">' +
      (state.placement && state.placement.last ? '最近 ' + state.placement.last.correct + '/' + state.placement.last.total + ' · ' + esc(state.placement.last.label || state.placement.last.level || '已测') + ' · 历史 ' + ((state.placement.history || []).length) + ' 次' : '还没测') +
      '</span></div>' +
      '<div class="setting"><span>写作实验室</span><span class="muted small">' +
      WRITING_TASKS.filter(function (t) { return (state.writingLab.drafts && String(state.writingLab.drafts[t.id] || '').trim()) || (state.writingLab.results && state.writingLab.results[t.id]) }).length +
      ' / ' + WRITING_TASKS.length + ' 个任务已写 · 达标 ' +
      WRITING_TASKS.filter(function (t) { return state.writingLab.results && state.writingLab.results[t.id] && state.writingLab.results[t.id].inRange }).length +
      '</span></div>' +
      '<div class="setting"><span>TOPIK 模拟考</span><span class="muted small">' +
      ((state.exam && state.exam.runs && state.exam.runs.length) ? '已考 ' + state.exam.runs.length + ' 次 · 最佳 ' + esc(Object.keys(state.exam.best || {}).map(function (k) { var b = state.exam.best[k]; return b ? b.score + '/' + b.total : '' }).filter(Boolean).join(' · ') || '—') : '还没考') +
      '</span></div>' +
      '<div class="setting"><span>学习素材</span><span class="muted small">' +
      state.library.refs.length +
      ' 条 · ' +
      state.library.drafts.length +
      ' 条卡片草稿</span></div>' +
      '<div class="setting"><span>自制卡片</span><span class="muted small">' +
      customCardCount() +
      ' 张 · 已进入复习队列</span></div>' +
      '<div class="setting"><span>录音库</span><span class="muted small">' +
      clipTotal +
      ' 条 · 仅本机</span></div>' +
      '<div class="setting"><span>数据层</span><span class="muted small">' +
      (function () {
          if (desktopDbError) return 'SQLite 初始化失败 · ' + esc(desktopDbError)
          var db = dbCounts()
          if (!db) return '浏览器 localStorage · SQLite 正在初始化'
          var engine = window.H30Db ? '安卓 SQLite' : '本机 SQLite（sql.js）'
          return engine + ' 七表 · 卡 ' + db.card_state + ' / 会话 ' + db.session + ' / 检查点 ' + db.checkpoint + ' / 录音 ' + db.recording
        })() +
      '</span></div>' +
      '<div class="setting"><span>SQLite 自检</span><span class="muted small">' +
      (dbSelfTest ? (dbSelfTest.ok ? '写入/读取通过 · ' + (dbSelfTest.tables || 7) + ' 表 · ' + (dbSelfTest.progressBytes || 0) + ' 字节' : '失败 · ' + esc(dbSelfTest.error || '未知')) : '等待自检') +
      '</span></div>' +
      '</details>'
  }

  function statsRecordingsHtml(vm) {
    var clipRows = vm.clipRows
    return '<details class="soft fold-panel" id="statsClipsFold" style="margin-top:var(--sp-4)"><summary>录音库 · ' + clipTotal + ' 条（点击展开）</summary>' +
      '<p class="muted small" style="margin:4px 0 12px">只存在这台设备的 IndexedDB，共 ' +
      clipTotal +
      ' 条，展示最近 ' +
      Math.min(30, clipTotal) +
      ' 条；不上传。普通 JSON 不含录音，.h30 备份会一起打包最新 200 条。</p>' +
      (clipRows ? '<div class="clip-list">' + clipRows + '</div>' : '<p class="muted small">还没有保存的录音，去「跟读」录一句。</p>') +
      (clipCache.length ? '<button class="btn ghost small" data-action="clear-clips" style="margin-top:var(--sp-3);color:var(--accent)">清空录音库</button>' : '') +
      '</details>'
  }

  function statsBackupHtml(vm) {
    var pre = vm.pre
    return '<section class="soft" id="statsBackupSec" style="margin-top:var(--sp-4)">' +
      '<h2>备份与恢复</h2>' +
      '<p class="muted small" style="margin:4px 0 8px">' +
      esc(backupText()) +
      (backupDue() ? ' · <b style="color:var(--accent)">建议现在导出</b>' : '') +
      '</p>' +
      '<p class="muted small" style="margin:4px 0 12px">进度存在本机（安卓同时镜像到 SQLite 七表），录音存在 IndexedDB。换机或重装前导出 <b>.h30</b>，进度与录音一起带走；只备份进度可用 JSON。安卓会打开系统「保存到文件」，选好位置并写入后才算完成。</p>' +
      '<div class="btnrow">' +
      '<button class="btn" data-action="export-bundle">导出 .h30</button>' +
      '<button class="btn ghost" data-action="export">仅导出 JSON</button>' +
      '<button class="btn ghost" data-action="import">覆盖导入</button>' +
      '<button class="btn ghost" data-action="import-merge">合并导入</button>' +
      '<button class="btn ghost" data-action="reset" style="color:var(--accent)">重置全部学习进度</button>' +
      '</div>' +
      '<input data-native-hidden type="file" id="importFile" accept="*/*" style="display:none">' +
      (pre ? '<p class="tiny muted" style="margin-top:var(--sp-3)">导入前自动备份（仅进度，不含录音）：' + esc(String(pre.at).slice(0, 19).replace('T', ' ')) + ' · <button class="btn ghost small" data-action="restore-preimport">恢复导入前进度</button></p>' : '') +
      '</section>'
  }

  function statsLanFoldHtml(vm) {
    return '<details class="soft fold-panel" id="statsLanFold" style="margin-top:var(--sp-4)"><summary>局域网直传（同 Wi-Fi 免服务器换机）</summary>' +
      '<h2>局域网直传</h2>' +
      '<p class="muted small" style="margin:4px 0 12px">两台设备连同一个 Wi-Fi，不经过服务器。发起方生成邀请码；接收方粘贴后生成应答码；发起方回填应答码，连上后自动传进度和录音。</p>' +
      lanPanel() +
      '</details>'
      '</section>'
  }

  function statsFooterHtml(vm) {
    var phraseCount = vm.phraseCount
    return '<div class="footer-note">' +
      '间隔复习用 FSRS 6 调度：目标留存 90%，忘记 / 模糊 / 记住三档，最长间隔 60 天；旧版固定间隔记录在首次评分时迁移。' +
      '<br>音频：全部卡片、场景句、句型例句、语体三档、对话与微阅读已固定为离线 MP3（字母 40 音为个人非商用真人录音，其余为离线合成音）；缺的用系统语音兜底。' +
      '<br>内容版本 ' +
      esc(C.builtAt.slice(0, 10)) +
      ' · ' +
      totalCards() +
      ' 卡 · ' +
      phraseCount +
      ' 句' +
      '</div>' +
      '</div>'
  }

  function torProgressHtml() {
    var d = torDashboard()
    var lessons = torArr((torData().village || {}).lessons)
    var lessonDone = lessons.filter(function (l) {
      var rec = state.village.lessons[l.id]
      return rec && rec.correct && Object.keys(rec.correct).length >= l.quiz.length
    }).length
    var rpTotal = torReadingPlusArticles().length
    var rpDone = torReadingPlusArticles().filter(function (a) { return state.readingPlus.done[a.id] }).length
    var packTotal = torArr(torData().vocabPacks).length
    var packViewed = torArr(torData().vocabPacks).filter(function (p) { return Object.keys(state.wordpacks.viewed[p.id] || {}).length > 0 }).length
    var wbSpellBest = state.wordpacks.stats.wbSpellBest
    var ngPass = (state.ngplus.runs || []).filter(function (r) { return r && r.pass }).length
    var radioStreak = state.radioDaily.streak || 0
    return '<details class="soft tor-progress" style="margin-top:var(--sp-4)"><summary class="tor-progress-sum"><span><b>新增模块进度与仪表盘</b><span class="small muted"> · 连续 ' + d.streak + ' 天 · 近 7 天 ' + d.last7 + ' 次 · 电台 ' + radioStreak + ' 天</span></span><span class="small muted">展开</span></summary>' +
      '<div class="statgrid" style="margin-top:var(--sp-3)">' +
        '<div class="stat"><div class="n">' + d.streak + '</div><div class="k">连续学习天数</div></div>' +
        '<div class="stat"><div class="n">' + (d.dictAcc == null ? '—' : d.dictAcc + '%') + '</div><div class="k">听写正确率</div></div>' +
        '<div class="stat"><div class="n">' + (d.typeBest || '—') + '</div><div class="k">最佳打字速度</div></div>' +
        '<div class="stat"><div class="n">' + d.writing + '</div><div class="k">写作累计字数</div></div>' +
        '<div class="stat"><div class="n">' + radioStreak + '</div><div class="k">每日电台连续</div></div>' +
      '</div>' +
      '<div class="tor-prog-rows">' +
        '<div class="tor-prog-row"><span>40 音新手村</span><div class="bar"><i style="width:' + (lessons.length ? Math.round(lessonDone / lessons.length * 100) : 0) + '%"></i></div><b>' + lessonDone + ' / ' + lessons.length + ' 课</b></div>' +
        '<div class="tor-prog-row"><span>语法练习室</span><div class="bar"><i style="width:' + fillWidth(Math.min(100, (state.studio.log || []).filter(function (x) { return x && x.kind === 'grammarLab' }).reduce(function (n, x) { return n + (Number(x.n) || 0) }, 0) * 10)) + '%"></i></div><b>错题 ' + (state.grammarLab.wrong || []).length + ' · 收藏 ' + Object.keys(state.grammarLab.fav || {}).filter(function (k) { return state.grammarLab.fav[k] }).length + '</b></div>' +
        '<div class="tor-prog-row"><span>分级阅读</span><div class="bar"><i style="width:' + (rpTotal ? Math.round(rpDone / rpTotal * 100) : 0) + '%"></i></div><b>' + rpDone + ' / ' + rpTotal + ' 篇</b></div>' +
        '<div class="tor-prog-row"><span>主题词包</span><div class="bar"><i style="width:' + (packTotal ? Math.round(packViewed / packTotal * 100) : 0) + '%"></i></div><b>' + packViewed + ' / ' + packTotal + ' 包' + (wbSpellBest != null ? ' · 生词拼写 ' + wbSpellBest + '%' : '') + '</b></div>' +
        '<div class="tor-prog-row"><span>二周目挑战</span><div class="bar"><i style="width:' + Math.min(100, ngPass * 20) + '%"></i></div><b>通过 ' + ngPass + ' 次</b></div>' +
      '</div>' +
      '<div class="row wrap" style="margin-top:var(--sp-3)"><button type="button" class="btn ghost small" data-nav="village">新手村</button><button type="button" class="btn ghost small" data-nav="grammarlab">语法练习室</button><button type="button" class="btn ghost small" data-nav="studio">输出练习室</button><button type="button" class="btn ghost small" data-nav="wordpacks">词包</button><button type="button" class="btn ghost small" data-nav="challenge">二周目</button></div>' +
    '</details>'
  }

  function statsView() {
var learned = learnCount()
    var due = dueUnservedTotal()
    var dueToday = dueForSession().length
    var reviews = totalReviews()
    var streak = calcStreak()
    var started = state.startDate
    var fixedAudio = (C.stats && (C.stats.audioFiles || C.stats.audio)) || Object.keys(C.audioMap || {}).length
    var audioBytes = Number(C.stats && C.stats.audioBytes) || 0
    var audioSizeTxt = audioBytes ? ' / 约 ' + (audioBytes / 1048576).toFixed(1) + ' MB' : ''
    var tts = fixedAudio ? ('离线音频 ' + fixedAudio + ' 条' + audioSizeTxt + '；缺的用' + (ttsReady() ? '系统语音' : '系统语音（未就绪）')) : (ttsReady() ? '韩语语音已就绪' : nativeTts() ? '系统韩语语音未就绪' : '这台设备没有语音播放')
    var asrEngine = speechEngine()
    var asrReady = speechReady()
    var asrText = asrEngine === 'vosk' ? '完整版 · 内置 Vosk 离线模型，系统语音可选'
      : asrEngine === 'system' ? (window.H30Speech ? '轻量版 · 系统语音识别，不含 Vosk 模型' : 'Edge 系统语音识别 · 可能需联网')
      : asrEngine === 'browser' ? 'Edge 系统语音识别 · 可能需联网'
      : window.H30Speech ? '这个安装包没有可用的识别服务' : '这台设备不可用'
    var pctRaw = learned / totalCards() * 100
    var pct = pctRaw > 0 && pctRaw < 10 ? pctRaw.toFixed(1) : Math.round(pctRaw)
    var clipRows = clipCache.slice(0, 30).map(function (c) {
      return '<div class="clip-row">' +
        '<div><div class="k korean">' + esc(c.kr || c.task) + '</div>' +
          '<div class="tiny">' + esc(String(c.createdAt).slice(0, 10)) + ' · ' + Number(c.duration || 0).toFixed(1) + ' 秒</div></div>' +
        '<button class="icon-btn" data-action="play-clip" data-id="' + esc(c.id) + '" aria-label="播放">♪</button>' +
        '<button class="icon-btn" data-action="delete-clip" data-id="' + esc(c.id) + '" aria-label="删除">×</button>' +
      '</div>'
    }).join('')
    var rate = rateSummary()
    var pre = preimportInfo()
    var rateAvg = rate.avg ? rate.avg.toFixed(1) : '—'
    var grammarDone = Object.keys(state.grammar.practiced || {}).length
    var phraseCount = C.phrases.scenes.reduce(function (n, s) { return n + s.items.length }, 0)
    var cpRows = checkpointRows()
    var cpToday = dayIndex()
    var cpRecord = CP_DAYS.indexOf(cpToday) >= 0 && !(state.checkpoints && state.checkpoints[cpToday])
      ? '<div class="cp-actions"><span class="cp-action-note">今天 D' + cpToday + ' 检查点还没有记录</span><button type="button" class="btn small ghost cp-record" data-action="checkpoint" data-day="' + cpToday + '">记录 D' + cpToday + '</button></div>'
      : ''
    var cpChart = cpRows.map(function (x) {
      var cp = x.cp
      var val = cp && cp.read ? cp.read.accuracy : null
      var rateTxt = cp && cp.rated ? '自评 ' + cp.rateAvg : ''
      var action = cp ? '<span class="cp-state">已记录</span>' : ''
      var hasVal = val != null
      var valText = hasVal ? val + '%' : cp ? '—' : '待测'
      return '<div class="cp-tile' + (hasVal ? ' has' : '') + '">' +
        '<span class="cp-day">D' + x.day + '</span>' +
        '<strong' + (hasVal ? '' : ' class="cp-empty"') + '>' + valText + '</strong>' +
        (hasVal ? '<div class="cp-meter"><i style="width:' + val + '%"></i></div>' : '') +
        '<div class="cp-foot">' + action + (rateTxt ? '<span class="cp-rate">' + esc(rateTxt) + '</span>' : '') + '</div>' +
      '</div>'
    }).join('')
    var heatBase = new Date()
    heatBase.setHours(0, 0, 0, 0)
    var heatItems = []
    var weekReviews = 0
    var weekNewTotal = 0
    for (var hi = 6; hi >= 0; hi--) {
      var hd = new Date(heatBase.getTime() - hi * MS)
      var hk = dateKey(hd)
      var hl = state.log[hk] || {}
      var hn = Number(hl.n) || 0
      var hnew = Number(hl.new) || 0
      weekReviews += hn
      weekNewTotal += hnew
      var hcls = state.freezeDays[hk] ? 'frozen' : hn >= 18 ? 'h4' : hn >= 9 ? 'h3' : hn > 0 ? 'h2' : 'h1'
      heatItems.push('<div class="heat-day"><span class="heat-box ' + hcls + '" title="' + hk + ' · ' + hn + ' 次评分 · ' + hnew + ' 张新卡">' +
        (state.freezeDays[hk] ? '保' : hn ? hn : '·') + '</span><small>' + ['日', '一', '二', '三', '四', '五', '六'][hd.getDay()] + '</small></div>')
    }
    var allLetterCards = CARDS.filter(function (c) { return c.deck === 'hangul.letters' })
    var lm = letterMastery()
    var firstUnseen = (C.letters || []).filter(function (l) { return !state.letters.seen[l.id] })[0]
    var weakTrace = (C.letters || []).filter(function (l) {
      var b = Number(state.letters.traceBest[l.id] || 0)
      return b > 0 && b < 65
    }).slice(0, 6)
    var masteryChips = weakTrace.map(function (l) {
      return '<button type="button" class="chip" data-action="letter" data-letter="' + esc(l.id) + '">' +
        '<span class="korean">' + esc(l.id) + '</span> ' + Number(state.letters.traceBest[l.id] || 0) + '%</button>'
    }).join('')
    var letterLearned = allLetterCards.filter(function (c) { return state.seen[c.id] }).length
    var weakLetterCards = allLetterCards.filter(function (c) {
      var s = state.seen[c.id]
      return s && Number(s.lapses) >= 2
    }).slice(0, 6)
    var weakLetterText = weakLetterCards.length
      ? weakLetterCards.map(function (c) { return c.prompt }).join(' / ')
      : '暂无反复忘记'
    var weeklyForecast = dueForecast(7)
    var weeklyMax = Math.max(1, Math.max.apply(null, weeklyForecast.map(function (x) { return x.count })))
    var weeklyForecastRows = weeklyForecast.map(function (x) {
      return '<div class="load-col"><span class="load-bar"><i style="height:' + Math.round(Math.max(2, x.count / weeklyMax * 46)) + 'px"></i></span><b>' + x.count + '</b><small>' + x.label + '</small></div>'
    }).join('')
    var heardCount = Object.keys(state.speak.heard || {}).length
    var dlgKeys = Object.keys(DIALOGUES)
    var dlgDone = dlgKeys.filter(function (k) { return Number(state.dialogue.best[k] || 0) >= DIALOGUES[k].steps.length }).length
    var quizKinds = ['sound', 'vocab', 'passive', 'listen', 'pairs'].filter(function (k) { return state.quizzes && state.quizzes[k] }).length
    var badges = [
      { icon: '启', name: '启程', desc: '开始 30 天', got: !!state.onboardedAt || learned > 0 || lm.seen > 0 },
      { icon: '40', name: '看全 40 音', desc: lm.seen + ' / ' + lm.total, got: lm.total > 0 && lm.seen >= lm.total },
      { icon: '描', name: '描红全通', desc: lm.traced + ' / ' + lm.total, got: lm.total > 0 && lm.traced >= lm.total },
      { icon: '3', name: '连学 3 天', desc: '连续 ' + streak + ' 天', got: streak >= 3 },
      { icon: '7', name: '连学 7 天', desc: '连续 ' + streak + ' 天', got: streak >= 7 },
      { icon: '15', name: '连学 15 天', desc: '连续 ' + streak + ' 天', got: streak >= 15 },
      { icon: '30', name: '连学 30 天', desc: '连续 ' + streak + ' 天', got: streak >= 30 },
      { icon: '百', name: '百卡入门', desc: learned + ' / 100', got: learned >= 100 },
      { icon: '250', name: '二百五', desc: learned + ' / 250', got: learned >= 250 },
      { icon: '文', name: '句型练手', desc: grammarDone + ' / 12 槽', got: grammarDone >= 12 },
      { icon: '声', name: '开口 10 次', desc: (state.speak.count || 0) + ' / 10', got: (state.speak.count || 0) >= 10 },
      { icon: '耳', name: '听过 30 句', desc: heardCount + ' / 30', got: heardCount >= 30 },
      { icon: '拼', name: '拼读 90%', desc: state.check.last ? '最近 ' + state.check.last.accuracy + '%' : '还没测', got: !!(state.check.last && state.check.last.accuracy >= 90) },
      { icon: '测', name: '测验全碰', desc: quizKinds + ' / 5 类', got: quizKinds >= 5 },
      { icon: '话', name: '对话通关', desc: dlgDone + ' / ' + dlgKeys.length + ' 场景', got: dlgKeys.length > 0 && dlgDone >= dlgKeys.length },
      { icon: '打', name: '打字 90%', desc: state.typing.last ? '最近 ' + state.typing.last.accuracy + '%' : '还没打', got: !!(state.typing.last && state.typing.last.accuracy >= 90) }
    ]
    var badgeGot = badges.filter(function (b) { return b.got }).length
    var badgeRows = badges.map(function (b, bi) {
      return '<div class="badge' + (b.got ? ' got' : '') + '">' + (b.got ? '<span class="badge-seal">' + stickerSvg('badge', bi) + '<span class="badge-glyph" aria-hidden="true">' + esc(b.icon) + '</span></span>' : '<span class="badge-medal" aria-hidden="true">' + esc(b.icon) + '</span>') + '<b>' + esc(b.name) + '</b><small>' + esc(b.desc) + '</small></div>'
    }).join('')
    var heardMapForCollect = state.speak.heard || {}
    var collectRows = C.phrases.scenes.map(function (sc, si) {
      var heardN = sc.items.filter(function (it, j) { return !!heardMapForCollect[sc.id + '-' + pad(j + 1)] }).length
      var gotSc = heardN > 0
      var fullSc = heardN >= sc.items.length
      return '<button type="button" class="collect-card' + (gotSc ? ' got' : '') + (fullSc ? ' full' : '') + '" data-action="collect-scene" data-scene="' + esc(sc.id) + '">' +
        (gotSc ? stickerSvg('scene', si) : '<span class="collect-no">' + (si + 1) + '</span>') +
        '<b>' + esc(sc.zh) + '</b>' +
        '<small>' + (fullSc ? '全收 ' + heardN + '/' + sc.items.length : gotSc ? '已收 ' + heardN + '/' + sc.items.length : '未收') + '</small>' +
      '</button>'
    }).join('')
    var storyStickerRows = ((C.reading && C.reading.stories) || []).map(function (st, si) {
      var got = !!state.reading.read[st.id]
      return '<button type="button" class="collect-card story-sticker-card' + (got ? ' got' : '') + '" data-nav="reading/' + esc(st.id) + '" aria-label="' + esc(st.titleZh) + (got ? '，已读' : '，未读') + '">' +
        stickerSvg('story', si, st.id) +
        '<b>' + esc(st.titleZh) + '</b>' +
        '<small>' + (got ? '已读 · 已收录' : '未读 · 去读') + '</small>' +
      '</button>'
    }).join('')
    var storyGotN = ((C.reading && C.reading.stories) || []).filter(function (st) { return !!state.reading.read[st.id] }).length

    
    var vm = {learned: learned, due: due, dueToday: dueToday, reviews: reviews, streak: streak, started: started, fixedAudio: fixedAudio, audioBytes: audioBytes, audioSizeTxt: audioSizeTxt, tts: tts, asrEngine: asrEngine, asrReady: asrReady, asrText: asrText, pctRaw: pctRaw, pct: pct, clipRows: clipRows, rate: rate, pre: pre, rateAvg: rateAvg, grammarDone: grammarDone, phraseCount: phraseCount, cpRows: cpRows, cpChart: cpChart, cpRecord: cpRecord, heatBase: heatBase, heatItems: heatItems, weekReviews: weekReviews, weekNewTotal: weekNewTotal, allLetterCards: allLetterCards, lm: lm, firstUnseen: firstUnseen, weakTrace: weakTrace, masteryChips: masteryChips, letterLearned: letterLearned, weakLetterCards: weakLetterCards, weakLetterText: weakLetterText, weeklyForecast: weeklyForecast, weeklyMax: weeklyMax, weeklyForecastRows: weeklyForecastRows, heardCount: heardCount, dlgKeys: dlgKeys, dlgDone: dlgDone, quizKinds: quizKinds, badges: badges, badgeGot: badgeGot, badgeRows: badgeRows, heardMapForCollect: heardMapForCollect, collectRows: collectRows, storyStickerRows: storyStickerRows, storyGotN: storyGotN}
    return [statsOverviewHtml, statsMasteryHtml, statsCollectionHtml, statsCheckpointWeeklyHtml, statsSettingsHtml, statsMetricsFoldHtml, statsRecordingsHtml, statsBackupHtml, statsLanFoldHtml, statsFooterHtml].map(function (fn) { return fn(vm) }).join('')
  }

  /* ---------- 外部动作 ---------- */
  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader()
      r.onload = function () {
        var s = String(r.result)
        resolve(s.slice(s.indexOf(',') + 1))
      }
      r.onerror = function () { reject(r.error || new Error('read-blob-failed')) }
      r.readAsDataURL(blob)
    })
  }
  function base64ToBlob(b64, mime) {
    var bin = atob(b64)
    var bytes = new Uint8Array(bin.length)
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return new Blob([bytes], { type: mime || 'audio/webm' })
  }
  var PREIMPORT_KEY = 'hangul30.preimport'
  function checksumOf(text) {
    var h = 2166136261
    var s = String(text || '')
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i)
      h = (h * 16777619) >>> 0
    }
    return ('00000000' + h.toString(16)).slice(-8)
  }
  function bundleChecksum(progress, recordings) {
    return checksumOf(JSON.stringify({ progress: progress, recordings: recordings }))
  }
  function savePreImport() {
    try {
      localStorage.setItem(PREIMPORT_KEY, JSON.stringify({ at: new Date().toISOString(), progress: state }))
    } catch (e) {}
  }
  function preimportInfo() {
    try {
      var raw = localStorage.getItem(PREIMPORT_KEY)
      if (!raw) return null
      var obj = JSON.parse(raw)
      return obj && obj.progress && obj.at ? obj : null
    } catch (e) { return null }
  }
  async function restorePreImport() {
    var pre = preimportInfo()
    if (!pre) { toast('没有导入前备份'); return }
    if (!(await ask('用 ' + String(pre.at).slice(0, 19).replace('T', ' ') + ' 的导入前进度覆盖当前进度？'))) return
    state = normalize(pre.progress)
    session = null
    clearLastSession()
    checkRun = null
    grammarPick = null
    grammarQuiz = null
    phonoQuiz = null
    spellQuiz = null
    quizRun = null
    dialogueRun = null
    try { localStorage.removeItem(SESSION_KEY) } catch (e) {}
    save()
    toast('已恢复导入前进度')
    render(true)
  }

  function buildBundle() {
    return clipAll().then(function (all) {
      var kept = all.slice(0, 200)
      return Promise.all(kept.map(function (c) {
        return blobToBase64(c.blob).then(function (data) {
          return {
            id: c.id, task: c.task, scene: c.scene, kr: c.kr,
            createdAt: c.createdAt, duration: c.duration, mime: c.mime, data: data
          }
        })
      })).then(function (recordings) {
        return {
          format: 'hangul30.h30',
          version: 2,
          schemaVersion: 2,
          app: '0.40.0',
          exportedAt: new Date().toISOString(),
          checksum: bundleChecksum(state, recordings),
          progress: state,
          recordings: recordings,
          recordingsTotal: all.length,
          note: 'schemaVersion=2，录音最多 200 条（保留最新）；导入支持覆盖或合并。'
        }
      })
    })
  }
  function downloadBlob(blob, name) {
    var a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = name
    document.body.appendChild(a)
    a.click()
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove() }, 15000)
  }
  var nativeBackupPending = null
  window.H30BackupDone = function (ok) {
    var cb = nativeBackupPending
    nativeBackupPending = null
    if (cb) cb(!!ok)
  }
  function deliverBlob(blob, name, mime, nativeMsg, onDone) {
    var native = window.H30Native
    if (native && typeof native.saveBackup === 'function') {
      blobToBase64(blob).then(function (data) {
        nativeBackupPending = function (ok) {
          if (ok) {
            toast(nativeMsg || '备份已保存')
            if (onDone) onDone()
          } else {
            toast('已取消导出，备份提醒保留')
          }
        }
        try {
          native.saveBackup(name, data, mime || 'application/octet-stream')
        } catch (e) {
          nativeBackupPending = null
          downloadBlob(blob, name)
          toast('已开始下载')
          if (onDone) onDone()
        }
      }).catch(function () {
        nativeBackupPending = null
        downloadBlob(blob, name)
        toast('已开始下载')
        if (onDone) onDone()
      })
      return
    }
    downloadBlob(blob, name)
    toast('已开始下载')
    if (onDone) onDone()
  }
  function exportState() {
    deliverBlob(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }), 'hangul30-progress-' + dateKey() + '.json', 'application/json', '进度已导出', function () {
      markBackup()
      render()
    })
  }
  function exportBundle() {
    toast('正在打包录音…')
    buildBundle().then(function (bundle) {
      var extra = Number(bundle.recordingsTotal || 0) > bundle.recordings.length
        ? '（共 ' + bundle.recordingsTotal + ' 条，备份最新 ' + bundle.recordings.length + ' 条）' : ''
      deliverBlob(new Blob([JSON.stringify(bundle)], { type: 'application/json' }), 'hangul30-backup-' + dateKey() + '.h30', 'application/json', '已导出 ' + bundle.recordings.length + ' 条录音' + extra, function () {
        markBackup()
        render()
      })
    }).catch(function (e) {
      toast('打包失败：' + (e && e.message ? e.message : '未知错误'))
    })
  }

  function mergeReviewLog(a, b) {
    var out = {}
    ;[a, b].forEach(function (src) {
      if (!src || typeof src !== 'object' || Array.isArray(src)) return
      Object.keys(src).forEach(function (date) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Array.isArray(src[date])) return
        if (!out[date]) out[date] = []
        src[date].forEach(function (e) {
          if (!e || typeof e !== 'object' || !e.id || !e.at) return
          var dup = out[date].some(function (x) { return x.id === e.id && x.at === e.at })
          if (!dup) out[date].push({ id: e.id, at: e.at, q: e.q, new: e.new ? 1 : 0 })
        })
      })
    })
    return out
  }
    function mergeSeenAndLogs(out, incoming) {
    out.startDate = [out.startDate, incoming.startDate].filter(Boolean).sort()[0] || out.startDate
var seen = out.seen || {}
Object.keys(incoming.seen || {}).forEach(function (id) {
      var a = seen[id], b = incoming.seen[id]
      if (!a) { seen[id] = b; return }
      if (!b) return
      var newer = Number(b.last || 0) > Number(a.last || 0)
      seen[id] = newer ? b : a
      if (Number(b.reps || 0) > Number(seen[id].reps || 0)) seen[id].reps = b.reps
    })
out.seen = seen
var log = out.log || {}
Object.keys(incoming.log || {}).forEach(function (k) {
      var a = log[k] || {}, b = incoming.log[k] || {}
      log[k] = {
        new: Math.max(Number(a.new || 0), Number(b.new || 0)),
        reviews: Math.max(Number(a.reviews || 0), Number(b.reviews || 0)),
        again: Math.max(Number(a.again || 0), Number(b.again || 0))
      }
    })
out.log = log
out.reviewLog = mergeReviewLog(out.reviewLog, incoming.reviewLog)
  }

  function mergeGrammarAndLibrary(out, incoming) {
var g = out.grammar || {}
var gi = incoming.grammar || {}
g.practiced = Object.assign({}, gi.practiced || {}, g.practiced || {})
g.correct = Math.max(Number(g.correct || 0), Number(gi.correct || 0))
g.wrong = Math.max(Number(g.wrong || 0), Number(gi.wrong || 0))
if (gi.quizLast && (!g.quizLast || String(gi.quizLast.at || '') > String(g.quizLast.at || ''))) g.quizLast = gi.quizLast
out.grammar = g
out.customCards = (out.customCards || []).concat(incoming.customCards || []).filter(function (c, i, arr) {
      return arr.findIndex(function (x) { return x.id === c.id }) === i
    })
out.library = out.library || { refs: [], drafts: [] }
    ;
['refs', 'drafts'].forEach(function (k) {
      var arr = (out.library[k] || []).concat((incoming.library && incoming.library[k]) || [])
      var ids = {}
      out.library[k] = arr.filter(function (x) {
        var id = x.id || JSON.stringify(x)
        if (ids[id]) return false
        ids[id] = true
        return true
      })
    })
  }

  function mergeIntroAndOral(out, incoming) {
out.intro = out.intro || { attempts: [] }
var intros = (out.intro.attempts || []).concat((incoming.intro && incoming.intro.attempts) || [])
var iid = {}
out.intro.attempts = intros.filter(function (x) {
      if (iid[x.id]) return false
      iid[x.id] = true
      return true
    }).slice(-4)
out.oral = out.oral || { attempts: [], last: null }
var orals = (out.oral.attempts || []).concat((incoming.oral && incoming.oral.attempts) || [])
var oid = {}
out.oral.attempts = orals.filter(function (x) {
      if (oid[x.id]) return false
      oid[x.id] = true
      return true
    }).slice(-6)
out.oral.last = out.oral.attempts[out.oral.attempts.length - 1] || out.oral.last || null
  }

  function mergeCheckpointsAndQuizzes(out, incoming) {
var cp = out.checkpoints || {}
Object.keys(incoming.checkpoints || {}).forEach(function (d) {
      if (!cp[d] || String(incoming.checkpoints[d].at || '') > String(cp[d].at || '')) cp[d] = incoming.checkpoints[d]
    })
out.checkpoints = cp
    ;
['quizzes', 'phonology'].forEach(function (k) {
      var merged = out[k] || {}
      var inc = incoming[k] || {}
      Object.keys(inc).forEach(function (key) {
        var a = merged[key], b = inc[key]
        if (!a || (b && String(b.at || b.lastAt || '') > String(a.at || a.lastAt || ''))) merged[key] = b
      })
      out[k] = merged
    })
  }

  function mergeSpeakAndDialogue(out, incoming) {
out.speak = out.speak || { count: 0, ratings: {} }
out.speak.count = Math.max(Number(out.speak.count || 0), Number((incoming.speak && incoming.speak.count) || 0))
out.speak.lastAt = [out.speak.lastAt, incoming.speak && incoming.speak.lastAt].filter(Boolean).sort().pop() || out.speak.lastAt
out.speak.ratings = Object.assign({}, (incoming.speak && incoming.speak.ratings) || {}, out.speak.ratings || {})
out.dialogue = out.dialogue || { best: {}, runs: [] }
var inDialogue = incoming.dialogue || {}
Object.keys(inDialogue.best || {}).forEach(function (k) {
      out.dialogue.best[k] = Math.max(Number(out.dialogue.best[k] || 0), Number(inDialogue.best[k] || 0))
    })
out.dialogue.runs = (out.dialogue.runs || []).concat(inDialogue.runs || []).slice(-12)
  }

  function mergeFinalCheckSpell(out, incoming) {
out.final = out.final || { runs: [], last: null }
out.final.runs = (out.final.runs || []).concat((incoming.final && incoming.final.runs) || []).slice(-6)
out.final.last = out.final.runs[out.final.runs.length - 1] || out.final.last || null
out.check = out.check || { runs: [], last: null }
var inCheck = incoming.check || {}
out.check.runs = (out.check.runs || []).concat(inCheck.runs || []).filter(function (r, i, arr) {
      return arr.findIndex(function (x) { return x && r && x.at === r.at && x.total === r.total && x.accuracy === r.accuracy }) === i
    }).slice(-20)
if (inCheck.last && (!out.check.last || String(inCheck.last.at || '') > String(out.check.last.at || ''))) out.check.last = inCheck.last
out.spell = out.spell || { cho: 'ㄱ', jung: 'ㅏ', jong: '', out: '', runs: [], last: null }
var inSpell = incoming.spell || {}
out.spell.runs = (out.spell.runs || []).concat(inSpell.runs || []).filter(function (r, i, arr) {
      return arr.findIndex(function (x) { return x && r && x.at === r.at && x.total === r.total && x.accuracy === r.accuracy }) === i
    }).slice(-20)
if (inSpell.last && (!out.spell.last || String(inSpell.last.at || '') > String(out.spell.last.at || ''))) out.spell.last = inSpell.last
  }

  function mergeCourseAndLabs(out, incoming) {
    var inc = incoming || {}
    var oc = out.course = out.course || { level: 'L1', unit: '', done: {}, quiz: {}, lastUnit: '' }
    var ic = inc.course || {}
    var courseOrder = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6']
    var done = Object.assign({}, ic.done || {}, oc.done || {})
    Object.keys(done).forEach(function (k) { done[k] = !!done[k] })
    oc.done = done
    var quiz = {}
    Object.keys(ic.quiz || {}).forEach(function (uid) { quiz[uid] = Object.assign({}, ic.quiz[uid] || {}) })
    Object.keys(oc.quiz || {}).forEach(function (uid) { quiz[uid] = Object.assign({}, quiz[uid] || {}, oc.quiz[uid] || {}) })
    oc.quiz = quiz
    if (!oc.unit && ic.unit) oc.unit = ic.unit
    if (!oc.lastUnit && ic.lastUnit) oc.lastUnit = ic.lastUnit
    var lvIdx = Math.max(courseOrder.indexOf(oc.level), courseOrder.indexOf(ic.level))
    if (lvIdx >= 0) oc.level = courseOrder[lvIdx]

    var ow = out.writingLab = out.writingLab || { drafts: {}, results: {}, checks: {}, selected: 'w-01' }
    var iw = inc.writingLab || {}
    var drafts = Object.assign({}, iw.drafts || {})
    Object.keys(ow.drafts || {}).forEach(function (k) {
      if (String(ow.drafts[k] || '').trim() !== '') drafts[k] = ow.drafts[k]
      else if (!(k in drafts)) drafts[k] = ow.drafts[k]
    })
    ow.drafts = drafts
    var results = Object.assign({}, iw.results || {})
    Object.keys(ow.results || {}).forEach(function (k) {
      var cur = ow.results[k], old = results[k]
      if (!old || !cur || String(cur.at || '') >= String(old.at || '')) results[k] = cur
    })
    ow.results = results
    var checks = {}
    Object.keys(iw.checks || {}).forEach(function (k) { checks[k] = Object.assign({}, iw.checks[k] || {}) })
    Object.keys(ow.checks || {}).forEach(function (k) { checks[k] = Object.assign({}, checks[k] || {}, ow.checks[k] || {}) })
    ow.checks = checks
    if (!ow.selected && iw.selected) ow.selected = iw.selected

    var oe = out.exam = out.exam || { runs: [], best: {} }
    var ie = inc.exam || {}
    var seenRuns = {}
    oe.runs = (oe.runs || []).concat(ie.runs || []).filter(function (r) {
      if (!r || typeof r !== 'object') return false
      var key = [r.at || '', r.setId || '', r.score || 0, r.total || 0].join('|')
      if (seenRuns[key]) return false
      seenRuns[key] = 1
      return true
    }).slice(-20)
    var best = Object.assign({}, ie.best || {})
    Object.keys(oe.best || {}).forEach(function (k) {
      var cur = oe.best[k], old = best[k]
      if (!old) { best[k] = cur; return }
      if (!cur) return
      var cs = Number(cur.score) || 0, os = Number(old.score) || 0
      if (cs > os || (cs === os && String(cur.at || '') >= String(old.at || ''))) best[k] = cur
    })
    oe.best = best

    var op = out.placement = out.placement || { last: null, history: [] }
    var ip = inc.placement || {}
    var seenPlace = {}
    var placeHist = (op.history || []).concat(ip.history || []).filter(function (h) {
      if (!h || typeof h !== 'object') return false
      var key = [h.at || '', h.correct || 0, h.total || 0, h.level || ''].join('|')
      if (seenPlace[key]) return false
      seenPlace[key] = 1
      return true
    }).sort(function (a, b) { return String(a.at || '').localeCompare(String(b.at || '')) }).slice(-10)
    var placeLast = [op.last, ip.last].filter(function (x) { return x && typeof x === 'object' }).sort(function (a, b) { return String(a.at || '').localeCompare(String(b.at || '')) }).pop() || null
    if (placeLast) {
      var lkey = [placeLast.at || '', placeLast.correct || 0, placeLast.total || 0, placeLast.level || ''].join('|')
      if (!placeHist.some(function (h) { return [h.at || '', h.correct || 0, h.total || 0, h.level || ''].join('|') === lkey })) placeHist = placeHist.concat([placeLast]).slice(-10)
    }
    op.history = placeHist
    op.last = placeLast

    var wb = (out.wordbook || []).concat(inc.wordbook || []).filter(function (w) { return w && typeof w === 'object' && w.kr })
    var seenWb = {}
    out.wordbook = wb.filter(function (w) {
      if (seenWb[w.kr]) return false
      seenWb[w.kr] = 1
      return true
    })
  }

  function mergeProgress(base, incoming) {
    var out = JSON.parse(JSON.stringify(base))
    mergeSeenAndLogs(out, incoming)
    mergeGrammarAndLibrary(out, incoming)
    mergeIntroAndOral(out, incoming)
    mergeCheckpointsAndQuizzes(out, incoming)
    mergeSpeakAndDialogue(out, incoming)
    mergeFinalCheckSpell(out, incoming)
    mergeCourseAndLabs(out, incoming)
    out.searchRecent = normalizeSearchRecent((incoming.searchRecent || []).concat(out.searchRecent || []))
    return normalize(out)
  }

  function applyBundle(obj, sourceLabel, mode) {
    var bundle = obj && obj.format === 'hangul30.h30'
    var payload = bundle ? obj.progress : obj
    if (!payload || typeof payload.startDate !== 'string' || typeof payload.seen !== 'object') throw new Error('bad file')
    if (bundle && obj.schemaVersion && Number(obj.schemaVersion) > 2) throw new Error('version')
    if (bundle && obj.checksum && obj.checksum !== bundleChecksum(obj.progress, obj.recordings || [])) throw new Error('checksum')
    var clips = []
    if (bundle) {
      if (!Array.isArray(obj.recordings)) throw new Error('bad recordings')
      if (obj.recordings.length > 500) throw new Error('too many recordings')
      clips = obj.recordings.map(function (r) {
        if (!r || !r.id || !r.data) throw new Error('bad recording')
        return {
          id: String(r.id), task: String(r.task || ''), scene: String(r.scene || ''),
          kr: String(r.kr || ''), createdAt: String(r.createdAt || ''),
          duration: Number(r.duration || 0), mime: String(r.mime || 'audio/webm'),
          blob: base64ToBlob(String(r.data), String(r.mime || 'audio/webm'))
        }
      })
    }
    savePreImport()
    state = mode === 'merge' ? mergeProgress(state, payload) : normalize(payload)
    session = null
    clearLastSession()
    if (recording || recStream || recUrl) resetRecording()
    checkRun = null
    grammarPick = null
    grammarQuiz = null
    phonoQuiz = null
    spellQuiz = null
    quizRun = null
    dialogueRun = null
    try { localStorage.removeItem(SESSION_KEY) } catch (e) {}
    save()
    if (bundle) {
      var chain = mode === 'merge' ? Promise.resolve() : clipClear()
      chain.then(function () {
        return clips.length ? clipPutMany(clips) : null
      }).then(function () {
        return refreshClips()
      }).then(function () {
        toast('已' + (mode === 'merge' ? '合并' : '从') + sourceLabel + '导入进度' +
          (clips.length ? '与 ' + clips.length + ' 条录音' : (mode === 'merge' ? '' : '，旧录音已清空')))
        render()
      }).catch(function () {
        toast('进度已导入，录音恢复失败')
        render()
      })
    } else {
      toast('已' + (mode === 'merge' ? '合并' : '从') + sourceLabel + '导入进度')
      render()
    }
  }

  function importState(file, mode) {
    if (!file) return
    if (!file.size) { toast('导入失败：' + file.name + ' 是空文件'); return }
    toast('正在读取 ' + file.name + '…')
    var reader = new FileReader()
    reader.onload = function () {
      try {
        var raw = String(reader.result).replace(/^\uFEFF/, '').trim()
        applyBundle(JSON.parse(raw), '文件', mode)
      } catch (e) {
        var reason = e && e.message === 'checksum' ? '备份校验和不匹配，文件可能被修改或损坏'
          : e && e.message === 'bad recordings' ? '录音清单损坏'
          : e && e.message === 'version' ? '备份版本过新（schemaVersion > 2）'
          : '不是有效备份'
        toast('导入失败：' + reason + '（' + file.name + '，' + Math.round(file.size / 1024) + ' KB）')
      }
    }
    reader.onerror = function () {
      toast('导入失败：读取 ' + file.name + ' 失败')
    }
    reader.readAsText(file)
  }

  /* ---------- 局域网直传：无服务器 WebRTC，手动交换一次邀请码 ---------- */
  function lanStatus(text) {
    if (lan) lan.status = text
    var el = document.getElementById('lanStatus')
    if (el) {
      el.textContent = text
      el.dataset.tone = /失败|无效|错误|损坏/.test(text) ? 'bad'
        : /已接收|已发送|已连接/.test(text) ? 'ok' : 'idle'
    }
  }
  function lanReset() {
    if (lan) {
      if (lan.timer) { clearTimeout(lan.timer); lan.timer = null }
      try { if (lan.dc) lan.dc.close() } catch (e) {}
      try { if (lan.pc) lan.pc.close() } catch (e2) {}
    }
    lan = null
  }
  function lanClearTimer() {
    if (lan && lan.timer) { clearTimeout(lan.timer); lan.timer = null }
  }
  function lanWait(ms, msg) {
    if (!lan) return
    lanClearTimer()
    lan.timer = setTimeout(function () {
      if (!lan || lan.phase === 'done' || lan.phase === 'error') return
      lan.phase = 'error'
      lanStatus(msg)
      render()
    }, ms)
  }
  function lanWatch(pc) {
    pc.onconnectionstatechange = function () {
      if (!lan || lan.phase === 'done' || lan.phase === 'error') return
      if (pc.connectionState === 'failed') {
        lanClearTimer()
        lan.phase = 'error'
        lanStatus('连接失败：两台设备可能不在同一 Wi-Fi，或网络拦截了直连')
        render()
      }
    }
  }
  function lanSendText(dc, text) {
    var chunk = 12000
    if (text.length <= chunk) { dc.send(text); return Promise.resolve() }
    var total = Math.ceil(text.length / chunk)
    return new Promise(function (resolve, reject) {
      var i = 0
      function next() {
        if (i >= total) { resolve(); return }
        var part = text.slice(i * chunk, (i + 1) * chunk)
        try {
          dc.send(JSON.stringify({ format: 'hangul30.lan2', i: i, n: total, data: part }))
        } catch (e) { reject(e); return }
        i++
        setTimeout(next, dc.bufferedAmount > 262144 ? 50 : 0)
      }
      next()
    })
  }
  function lanEncode(desc) {
    var payload = JSON.stringify({ format: 'hangul30.lan1', sdp: desc.sdp })
    return btoa(unescape(encodeURIComponent(payload)))
  }
  function lanDecode(text) {
    var raw = String(text || '').replace(/\s+/g, '')
    if (!raw) throw new Error('empty')
    var obj = JSON.parse(decodeURIComponent(escape(atob(raw))))
    if (!obj || obj.format !== 'hangul30.lan1' || typeof obj.sdp !== 'string') throw new Error('bad code')
    return obj.sdp
  }
  function lanPeer() {
    if (!window.RTCPeerConnection) throw new Error('这台设备不支持 WebRTC')
    return new RTCPeerConnection({ iceServers: [] })
  }
  function lanGather(pc) {
    return new Promise(function (resolve) {
      if (pc.iceGatheringState === 'complete') { resolve(); return }
      var done = false
      function finish() {
        if (done) return
        done = true
        pc.removeEventListener('icegatheringstatechange', onChange)
        resolve()
      }
      function onChange() { if (pc.iceGatheringState === 'complete') finish() }
      pc.addEventListener('icegatheringstatechange', onChange)
      setTimeout(finish, 4500)
    })
  }
  function lanReadCode() {
    var box = document.getElementById('lanCode')
    return box ? box.value : ''
  }
  function lanMakeOffer() {
    lanReset()
    try {
      var pc = lanPeer()
      lan = { role: 'offer', phase: 'offer', pc: pc, dc: null, code: '', status: '正在生成邀请码…' }
      lanWatch(pc)
      render()
      var dc = pc.createDataChannel('h30')
      lan.dc = dc
      dc.onopen = function () {
        if (!lan || lan.pc !== pc) return
        lanClearTimer()
        lan.phase = 'offer-sent'
        lanStatus('已连接，正在打包并发送…')
        buildBundle().then(function (bundle) {
          return lanSendText(dc, JSON.stringify(bundle)).then(function () {
            lanStatus('已发送 ' + bundle.recordings.length + ' 条录音；对方写入后即可关闭')
            var el = document.getElementById('lanStatus')
            if (el) el.dataset.tone = 'ok'
            render()
          })
        }).catch(function (e) {
          lanStatus('发送失败：' + (e && e.message ? e.message : '未知错误'))
          var el2 = document.getElementById('lanStatus')
          if (el2) el2.dataset.tone = 'bad'
          render()
        })
      }
      dc.onclose = function () {
        lanClearTimer()
        if (lan) lan.phase = 'done'
        lanStatus('连接已关闭')
      }
      dc.onerror = function () {
        if (lan && lan.phase !== 'done') {
          lan.phase = 'error'
          lanStatus('连接出错：请重新生成邀请码再试')
          render()
        }
      }
      pc.createOffer().then(function (offer) { return pc.setLocalDescription(offer) })
        .then(function () { return lanGather(pc) })
        .then(function () {
          lan.code = lanEncode(pc.localDescription)
          lan.phase = 'offer-code'
          lan.status = '邀请码已生成：复制给另一台；收到应答码后粘贴到下面，再点「完成连接」'
          render()
        })
        .catch(function (e) {
          if (lan) { lan.phase = 'error'; lan.status = '生成失败：' + (e && e.message ? e.message : '未知错误') }
          render()
        })
    } catch (e) {
      toast('直传不可用：' + (e && e.message ? e.message : '未知错误'))
    }
  }
  function lanAccept() {
    var offerSdp
    try { offerSdp = lanDecode(lanReadCode()) } catch (e) { toast('邀请码无效，请完整粘贴'); return }
    lanReset()
    try {
      var pc = lanPeer()
      lan = { role: 'answer', phase: 'answer', pc: pc, dc: null, code: '', status: '正在生成应答码…' }
      lanWatch(pc)
      render()
      pc.ondatachannel = function (ev) {
        var dc = ev.channel
        lan.dc = dc
        dc.onopen = function () {
          if (!lan || lan.pc !== pc) return
          lanClearTimer()
          lanStatus('已连接，等待对方发送…')
          lanWait(25000, '等待对方发送超时：请确认发起方仍在本页，且两台设备在同一 Wi-Fi')
        }
        dc.onmessage = function (msg) {
          if (!lan || lan.pc !== pc) return
          try {
            var text = String(msg.data)
            var packet = JSON.parse(text)
            if (packet && packet.format === 'hangul30.lan2') {
              if (!lan.rx || lan.rx.n !== Number(packet.n)) lan.rx = { n: Number(packet.n), parts: [], got: 0 }
              var idx = Number(packet.i)
              if (idx >= 0 && idx < lan.rx.n && !lan.rx.parts[idx]) {
                lan.rx.parts[idx] = String(packet.data || '')
                lan.rx.got++
              }
              if (lan.rx.got < lan.rx.n) { lanStatus('正在接收 ' + lan.rx.got + '/' + lan.rx.n + ' 段…'); return }
              text = lan.rx.parts.join('')
              packet = JSON.parse(text)
            }
            lanClearTimer()
            lan.phase = 'done'
            applyBundle(packet, '局域网')
            lanStatus('已接收并导入，可以关闭了')
            var el = document.getElementById('lanStatus')
            if (el) el.dataset.tone = 'ok'
          } catch (e2) {
            lan.phase = 'error'
            lanStatus('接收失败：' + (e2 && e2.message === 'checksum' ? '校验和不匹配' : '数据损坏'))
          }
        }
      }
      pc.setRemoteDescription({ type: 'offer', sdp: offerSdp })
        .then(function () { return pc.createAnswer() })
        .then(function (answer) { return pc.setLocalDescription(answer) })
        .then(function () { return lanGather(pc) })
        .then(function () {
          lan.code = lanEncode(pc.localDescription)
          lan.phase = 'answer-code'
          lan.status = '应答码已生成：复制回发起方，并保持此页打开'
          render()
        })
        .catch(function (e) {
          if (lan) { lan.phase = 'error'; lan.status = '生成失败：' + (e && e.message ? e.message : '未知错误') }
          render()
        })
    } catch (e) {
      toast('直传不可用：' + (e && e.message ? e.message : '未知错误'))
    }
  }
  function lanConnect() {
    if (!lan || lan.role !== 'offer' || !lan.pc) { toast('请先在本机发起直传'); return }
    var answerSdp
    try { answerSdp = lanDecode(lanReadCode()) } catch (e) { toast('应答码无效，请完整粘贴'); return }
    lan.phase = 'offer-connect'
    lanStatus('正在建立连接…')
    lanWait(15000, '连接超时：两台设备可能不在同一 Wi-Fi，或网络拦截了直连')
    lan.pc.setRemoteDescription({ type: 'answer', sdp: answerSdp })
      .then(function () { lan.phase = 'offer-connecting'; render() })
      .catch(function (e) {
        lanClearTimer()
        lan.phase = 'offer-code'
        lanStatus('连接失败：' + (e && e.message ? e.message : '未知错误'))
        var el = document.getElementById('lanStatus')
        if (el) el.dataset.tone = 'bad'
        render()
      })
  }
  function lanCopy() {
    var text = lan && lan.code ? lan.code : lanReadCode()
    if (!text) { toast('还没有可复制的直传码'); return }
    function fallback() {
      var box = document.getElementById('lanCode')
      if (!box) return
      box.value = text
      box.focus()
      box.select()
      try {
        var ok = document.execCommand('copy')
        toast(ok ? '已复制' : '请长按文本框复制')
      } catch (e) { toast('请长按文本框复制') }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { toast('已复制') }).catch(fallback)
    } else fallback()
  }
    function lanPanel() {
    var phase = lan ? lan.phase : 'idle'
    var code = lan && lan.code ? lan.code : ''
    var status = lan ? esc(lan.status || '') : ''
    var steps = '<div class="lansteps">' +
      '<div class="lanstep' + (phase === 'idle' ? ' on' : '') + '"><b>1 选身份</b>发起方 / 接收方</div>' +
      '<div class="lanstep' + (/offer-code|answer|answer-code/.test(phase) ? ' on' : '') + '"><b>2 换一次码</b>邀请码 → 应答码</div>' +
      '<div class="lanstep' + (/offer-connecting|offer-sent|done/.test(phase) ? ' on' : '') + '"><b>3 自动传</b>接收方先备份再导入</div>' +
      '</div>'

    if (!lan) {
      return steps +
        '<div class="lanrole">' +
          '<div class="lanrole-box"><b>我是发起方</b><p>本机已有进度。生成邀请码给对方，收到应答码后回填。</p>' +
            '<button type="button" class="btn primary" data-action="lan-offer">发起直传</button></div>' +
          '<div class="lanrole-box"><b>我是接收方</b><p>先把对方发来的邀请码粘贴到下面。</p>' +
            '<label class="lanlabel" for="lanCode"><b>邀请码</b> · 粘贴到这里</label><textarea id="lanCode" class="lancode" rows="3" spellcheck="false" placeholder="粘贴对方的邀请码"></textarea>' +
            '<button type="button" class="btn" data-action="lan-accept">接收并生成应答码</button></div>' +
        '</div>' +
        '<p class="tiny muted" style="margin-top:var(--sp-2)">两台设备连同一个 Wi-Fi。只交换这两段码，不经过服务器，也不上传云端。</p>'
    }

    if (phase === 'offer') {
      return steps + '<p class="lanstatus" id="lanStatus">正在生成邀请码，通常 2–5 秒…</p>' +
        '<div class="row wrap"><button type="button" class="btn ghost" data-action="lan-cancel">取消</button></div>'
    }

    if (phase === 'offer-code') {
      return steps +
        '<label class="lanlabel" for="lanOfferCode"><b>邀请码</b> · 复制给接收方</label>' +
        '<textarea id="lanOfferCode" class="lancode" rows="3" readonly aria-label="邀请码">' + esc(code) + '</textarea>' +
        '<div class="row wrap" style="margin-top:var(--sp-2)"><button type="button" class="btn" data-action="lan-copy">复制邀请码</button></div>' +
        '<label class="lanlabel" for="lanCode" style="margin-top:var(--sp-3)"><b>应答码</b> · 对方生成后粘贴到这里</label>' +
        '<textarea id="lanCode" class="lancode" rows="3" spellcheck="false" placeholder="粘贴对方的应答码"></textarea>' +
        '<div class="row wrap" style="margin-top:var(--sp-2)">' +
          '<button type="button" class="btn primary" data-action="lan-connect">完成连接</button>' +
          '<button type="button" class="btn ghost" data-action="lan-cancel">取消</button>' +
        '</div>' +
        '<p class="lanstatus" id="lanStatus">' + status + '</p>'
    }

    if (phase === 'offer-connect' || phase === 'offer-connecting') {
      return steps + '<p class="lanstatus" id="lanStatus">正在建立连接…保持两台设备在同一 Wi-Fi，页面不要关。</p>' +
        '<div class="row wrap"><button type="button" class="btn ghost" data-action="lan-cancel">取消</button></div>'
    }

    if (phase === 'offer-sent') {
      return steps + '<p class="lanstatus" id="lanStatus" data-tone="ok">' + status + '</p>' +
        '<div class="row wrap"><button type="button" class="btn" data-action="lan-cancel">完成</button></div>'
    }

    if (phase === 'answer') {
      return steps + '<p class="lanstatus" id="lanStatus">正在生成应答码，通常 2–5 秒…</p>' +
        '<div class="row wrap"><button type="button" class="btn ghost" data-action="lan-cancel">取消</button></div>'
    }

    if (phase === 'answer-code') {
      return steps +
        '<label class="lanlabel"><b>应答码</b> · 复制回发起方</label>' +
        '<textarea id="lanCode" class="lancode" rows="3" readonly>' + esc(code) + '</textarea>' +
        '<div class="row wrap" style="margin-top:var(--sp-2)">' +
          '<button type="button" class="btn primary" data-action="lan-copy">复制应答码</button>' +
          '<button type="button" class="btn ghost" data-action="lan-cancel">取消</button>' +
        '</div>' +
        '<p class="lanstatus" id="lanStatus">' + status + '</p>' +
        '<p class="tiny muted" style="margin-top:var(--sp-2)">复制后保持此页打开；发起方连上后会自动发送并导入。</p>'
    }

    if (phase === 'done') {
      return steps + '<p class="lanstatus" id="lanStatus" data-tone="ok">' + (status || '直传已结束') + '</p>' +
        '<div class="row wrap"><button type="button" class="btn" data-action="lan-cancel">完成</button></div>'
    }

    return steps + '<p class="lanstatus" id="lanStatus" data-tone="bad">' + (status || '直传失败') + '</p>' +
      '<div class="row wrap"><button type="button" class="btn ghost" data-action="lan-cancel">关闭并重来</button></div>'
  }

  /* ---------- 通用测验：40 音 / 最小对立 / 词汇 / 听力 / 收音词 ---------- */
  var quizRun = null
  var quizAutoKey = ''
  var drillAutoKey = ''
  var QUIZ_META = {
    sound: { title: '40 音抽样', eyebrow: 'Sound sample', desc: '听一个字母，从同一组里选出正确字母；从 40 音里抽 20 题，每题 1 个目标字母。', total: 20 },
    pairs: { title: '最小对立', eyebrow: 'Minimal pairs', desc: '听一个词，从两个最小对立词里选出来；重点分辨松/紧/送气与元音。', total: 15 },
    vocab: { title: '词汇抽测', eyebrow: 'Vocab', desc: '韩语词 → 中文义，四选一；从主动词库随机抽题。', total: 20 },
    passive: { title: '只读词认义', eyebrow: 'Passive vocab', desc: '从只读词库随机抽题，只做认义抽测，不计入复习进度。', total: 20 },
    listen: { title: '场景听力', eyebrow: 'Listening', desc: '听场景句，选正确中文意思；从场景句库随机抽题。', total: 20 },
    finals: { title: '30 个收音词', eyebrow: 'Final sounds', desc: '听词，判断收音属于 7 类中的哪一类；覆盖全部代表音。', total: 30 }
  }
  var QUIZ_PARENT = {
    sound: ['phonology', '音变规则'],
    pairs: ['phonology', '音变规则'],
    finals: ['phonology', '音变规则'],
    vocab: ['cards', '今日卡片'],
    passive: ['cards', '今日卡片'],
    listen: ['phrases', '场景句']
  }
  function quizParent(mode) { return (QUIZ_PARENT[mode] || ['today', '今日'])[0] }
  function quizBackLabel(mode) { return (QUIZ_PARENT[mode] || ['today', '今日'])[1] }

  var SOUND_GROUPS = [
    ['ㄱ', 'ㄲ'], ['ㄴ', 'ㄹ'], ['ㅁ', 'ㅂ'], ['ㅃ', 'ㅍ'], ['ㅅ', 'ㅆ'], ['ㅇ', 'ㅎ'],
    ['ㅈ', 'ㅉ'], ['ㅊ', 'ㅋ'], ['ㄷ', 'ㄸ', 'ㅌ'],
    ['ㅏ', 'ㅑ'], ['ㅓ', 'ㅕ'], ['ㅗ', 'ㅛ'], ['ㅜ', 'ㅠ'], ['ㅐ', 'ㅔ'],
    ['ㅒ', 'ㅖ'], ['ㅘ', 'ㅙ'], ['ㅚ', 'ㅟ'], ['ㅝ', 'ㅞ'], ['ㅡ', 'ㅣ', 'ㅢ']
  ]

  function optionsFrom(correct, pool, n) {
    var others = []
    pool.forEach(function (x) { if (x !== correct && others.indexOf(x) < 0) others.push(x) })
    return shuffle([correct].concat(shuffle(others).slice(0, n - 1)))
  }

  function buildQuiz(mode) {
    if (mode === 'sound') {
      var groups = SOUND_GROUPS.concat([['ㄱ', 'ㅋ']])
      return groups.map(function (g, i) {
        var target = g[Math.floor(Math.random() * g.length)]
        return { id: 'snd-' + (i + 1), target: target, prompt: '听到的是哪个字母？', options: shuffle(g.slice()), answer: target, audio: target, zh: '字母音' }
      })
    }
    if (mode === 'pairs') {
      return shuffle(MINIMAL_PAIRS).map(function (p) {
        var target = Math.random() < 0.5 ? p.a : p.b
        var other = target === p.a ? p.b : p.a
        return {
          id: p.id, target: target.kr, prompt: '听到的是哪个词？',
          options: shuffle([p.a.kr, p.b.kr]), answer: target.kr,
          audio: target.kr, zh: target.zh + ' / ' + other.zh
        }
      })
    }
    if (mode === 'vocab') {
      var words = shuffle(C.vocab.words).slice(0, 20)
      return words.map(function (w) {
        var pool = C.vocab.words.filter(function (x) { return x.zh !== w.zh }).map(function (x) { return x.zh })
        return {
          id: w.id, target: w.kr, prompt: '这个韩语词是什么意思？',
          options: optionsFrom(w.zh, pool, 4), answer: w.zh, audio: w.kr, zh: w.kr
        }
      })
    }
    if (mode === 'listen') {
      var phrases = []
      ;(C.phrases.scenes || []).forEach(function (s) {
        (s.items || []).forEach(function (it) { phrases.push({ scene: s.id, kr: it.kr, zh: it.zh }) })
      })
      return shuffle(phrases).slice(0, 20).map(function (it, i) {
        var pool = phrases.filter(function (x) { return x.zh !== it.zh }).map(function (x) { return x.zh })
        return {
          id: 'lis-' + (i + 1), target: it.kr, prompt: '这句话是什么意思？',
          options: optionsFrom(it.zh, pool, 3), answer: it.zh, audio: it.kr, zh: ''
        }
      })
    }
    if (mode === 'passive') {
      var ps = shuffle(PASSIVE).slice(0, 20)
      return ps.map(function (w) {
        var pool = PASSIVE.filter(function (x) { return x.zh !== w.zh }).map(function (x) { return x.zh })
        return {
          id: w.id, target: w.kr, prompt: '这个只读词是什么意思？',
          options: optionsFrom(w.zh, pool, 4), answer: w.zh, audio: w.kr, zh: w.kr
        }
      })
    }
    if (mode === 'finals') {
      return FINAL_WORDS.map(function (f) {
        return {
          id: f.kr, target: f.kr, prompt: '这个词的收音是哪一类？',
          options: shuffle(['k', 'n', 't', 'l', 'm', 'p', 'ng']), answer: f.final,
          audio: f.kr, zh: f.zh
        }
      })
    }
    return []
  }

  function recordMistake(mode, q, choice) {
    if (!q || !q.target) return
    var key = String(mode) + '|' + String(q.target) + '|' + String(q.answer || '')
    var list = state.mistakes || []
    var hit = null
    list.forEach(function (m) { if (m.key === key) hit = m })
    if (hit) {
      hit.count = (Number(hit.count) || 1) + 1
      hit.choice = String(choice || '')
      hit.at = new Date().toISOString()
    } else {
      list.push({
        key: key, mode: String(mode), target: String(q.target),
        prompt: String(q.prompt || ''), answer: String(q.answer || ''),
        choice: String(choice || ''), zh: String(q.zh || ''),
        audio: String(q.audio || ''), at: new Date().toISOString(), count: 1
      })
    }
    state.mistakes = list.slice(-80)
    save()
  }

  function explainQuizError(mode, q, choice) {
    if (mode === 'sound') {
      var letter = (C.letters || []).filter(function (l) { return l.id === q.answer })[0]
      if (letter) {
        return '「' + q.answer + '」是' + (letter.kind === 'consonant' ? '辅音' : '元音') +
          ' · ' + (CLASS_ZH[letter.class] || letter.class) + '，罗马字 ' + (letter.romanization || '—') +
          '。' + (letter.articulation || '') + (choice ? ' 你选的「' + choice + '」属于另一组，先听两遍再选。' : '')
      }
    }
    if (mode === 'pairs') {
      var pair = (MINIMAL_PAIRS || []).filter(function (p) { return p.id === q.id })[0]
      if (pair) {
        return '这组最小对立：' + pair.a.kr + '（' + pair.a.zh + '） / ' + pair.b.kr + '（' + pair.b.zh + '）。' +
          (pair.tip || '差别在松/紧/送气或元音开口；先把两个词各听一遍，再跟读。')
      }
    }
    if (mode === 'vocab' || mode === 'passive') {
      var word = ((mode === 'passive' ? PASSIVE : C.vocab.words) || []).filter(function (w) { return w.id === q.id })[0]
      if (word) return '「' + word.kr + '」是 ' + word.zh + (word.pos ? '（' + posName(word.pos) + '）' : '') + '。' +
        (word.example_kr ? '例句：' + word.example_kr + ' · ' + (word.example_zh || '') : '把词放回句子里再记一遍。')
    }
    if (mode === 'listen') {
      var found = null
      ;(C.phrases.scenes || []).some(function (s) {
        return (s.items || []).some(function (it) { if (it.kr === q.target) { found = { scene: s, item: it }; return true } return false })
      })
      if (found) return '这句在「' + (found.scene.zh || found.scene.title || found.scene.id) + '」场景：' +
        found.item.kr + ' = ' + found.item.zh + '。先不看中文听一遍，再跟读。'
    }
    if (mode === 'finals') {
      var fw = (FINAL_WORDS || []).filter(function (f) { return f.kr === q.target })[0]
      if (fw) return '「' + fw.kr + '」收音是 ' + fw.final + ' 类，意思是 ' + fw.zh + '。收音只记 7 类代表音，不要按字面逐个读。'
    }
    return '正确答案是「' + (q.answer || '') + '」；你选的是「' + (choice || '') + '」。先听一遍正确音频，再进入下一题。'
  }

  function startQuiz(mode, count) {
    var meta = QUIZ_META[mode]
    if (!meta) return
    var items = buildQuiz(mode)
    if (!items.length) { toast('这个测验还没有内容'); return }
    if (count) items = items.slice(0, Math.max(1, Number(count) || 2))
    quizRun = { mode: mode, items: items, idx: 0, marks: [], done: false, result: null, feedback: null }
    quizAutoKey = ''
    goRoute('quiz', mode, { returnTo: navReturn })
  }

  function quizAnswer(choice) {
    if (!quizRun || quizRun.done || quizRun.feedback) return
    var q = quizRun.items[quizRun.idx]
    if (!q) return
    var ok = choice === q.answer
    quizRun.feedback = { choice: choice, ok: ok }
    if (!ok) recordMistake(quizRun.mode, q, choice)
    render()
  }

  function quizNext() {
    if (!quizRun || quizRun.done) return
    var q = quizRun.items[quizRun.idx]
    var fb = quizRun.feedback
    if (!q || !fb) return
    quizRun.marks.push({ id: q.id, target: q.target, prompt: q.prompt, answer: q.answer, choice: fb.choice, ok: fb.ok, zh: q.zh })
    quizRun.feedback = null
    quizRun.idx++
    if (quizRun.idx >= quizRun.items.length) {
      var correct = quizRun.marks.filter(function (m) { return m.ok }).length
      quizRun.result = {
        at: new Date().toISOString(), day: dayIndex(), mode: quizRun.mode,
        total: quizRun.marks.length, correct: correct,
        accuracy: quizRun.marks.length ? Math.round(correct / quizRun.marks.length * 100) : 0,
        errors: quizRun.marks.filter(function (m) { return !m.ok }).slice(0, 20)
      }
      quizRun.done = true
      state.quizzes[quizRun.mode] = quizRun.result
      save()
    }
    render()
  }

  function quizView(mode) {
    var meta = QUIZ_META[mode]
    if (!meta) return todayView()
    var last = state.quizzes[mode]
    if (!quizRun || quizRun.mode !== mode) {
      return '<div class="page">' +
        pageHead({
          back: quizBackLabel(mode),
          eyebrow: meta.eyebrow,
          title: meta.title,
          desc: meta.desc,
          right: '<span class="chip">' + (last ? '最近 ' + last.accuracy + '%' : '未测') + '</span>'
        }) +
        '<section class="soft" >' +
          '<div class="fact"><b>' + esc(String(meta.total)) + '</b><span>题 / 轮</span></div><p class="small muted">自动判分，结果只在本机。</p>' +
          (last ? '<div class="example-chips"><span class="chip">上次 ' + esc(String(last.at).slice(0, 10)) + '</span></div>' : '') +
          '<div class="actions" style="margin-top:var(--sp-4)"><button class="btn primary" data-action="quiz-start" data-mode="' + mode + '">开始测验</button></div>' +
        '</section>' +
        '<div class="footer-note">' + (mode === 'sound' ? '20 题抽样，每题 1 个目标字母；答错会列出正确字母。' : mode === 'pairs' ? '全部组都考；错题会列出两个词的释义。' : mode === 'vocab' ? '从主动词库随机抽题；不是只读词表。' : mode === 'listen' ? '音频来自场景 A 音轨，离线可听。' : '收音词来自本机内置的 30 词收音表。') + '</div>' +
        '</div>'
    }
    if (quizRun.done && quizRun.result) {
      var r = quizRun.result
      var errors = r.errors.map(function (e) {
        return '<div class="phono-error"><span class="k korean">' + esc(e.target) + '</span><span>应选 <b>' + esc(e.answer) + '</b> · 你选 ' + esc(e.choice) + '</span></div>'
      }).join('')
      return '<div class="page">' +
        pageHead({ back: quizBackLabel(mode), eyebrow: meta.eyebrow, title: r.accuracy + '% 正确', desc: r.total + ' 题中 ' + r.correct + ' 题正确。' }) +
        '<section class="soft"><h2>错题</h2>' + (errors || '<p class="small muted">全对，没有错题。</p>') + '</section>' +
        '<div class="actions"><button class="btn primary" data-action="quiz-start" data-mode="' + mode + '">再测一次</button>' +
        '<button class="btn ghost" data-nav="' + quizParent(mode) + '">回到练习</button></div>' +
        '</div>'
    }
    var q = quizRun.items[quizRun.idx]
    var pct = Math.round(quizRun.idx / quizRun.items.length * 100)
    var fb = quizRun.feedback
    var explain = fb && !fb.ok ? explainQuizError(mode, q, fb.choice) : ''
    var hadAudio = mode === 'sound' || mode === 'pairs' || mode === 'listen' || mode === 'finals'
    return '<div class="page">' +
      pageHead({ back: quizBackLabel(mode), eyebrow: meta.eyebrow, title: meta.title, desc: hadAudio ? '先听再选；没听清可以重复点圆钮。' : '看韩语选中文；选完立即判分。' }) +
      '<div class="sessionbar"><span>' + (quizRun.idx + 1) + ' / ' + quizRun.items.length + '</span><div class="bar"><i style="width:' + fillWidth(pct) + '"></i></div><span>' + pct + '%</span></div>' +
      '<section class="card flash">' +
        '<div class="front">' +
          (hadAudio ? '<button class="listenbtn" data-say="' + esc(q.audio || q.target) + '" aria-label="播放">♪</button>' : '<div class="prompt korean">' + esc(q.target) + '</div>') +
          '<div class="hint">' + esc(q.prompt) + (q.zh && mode !== 'sound' ? ' · ' + esc(q.zh) : '') + '</div>' +
        '</div>' +
        '<div class="quiz-options">' + q.options.map(function (p) {
          var cls = 'btn ghost' + (mode === 'sound' || mode === 'pairs' ? ' korean' : '')
          if (fb) {
            if (p === q.answer) cls += ' is-correct'
            else if (p === fb.choice) cls += ' is-wrong'
            else cls += ' is-dim'
          }
          return '<button class="' + cls + '" data-action="quiz-answer" data-choice="' + esc(p) + '"' + (fb ? ' disabled' : '') + '>' + esc(p) + '</button>'
        }).join('') + '</div>' +
        (fb
          ? '<div class="practice-box feedback ' + (fb.ok ? 'ok' : 'bad') + '" style="margin-top:var(--sp-3)">' +
            '<div class="feedback-copy"><b>' + (fb.ok ? '✓ 正确' : '✗ 正确答案：' + esc(q.answer)) + '</b>' +
              (explain ? '<p>' + esc(explain) + '</p>' : '') + '</div>' +
            '<div class="row wrap" style="margin-top:var(--sp-2)">' +
              '<button class="btn primary small" data-action="quiz-next">下一题</button>' +
              (!fb.ok ? '<button class="btn ghost small" data-action="quiz-retry" data-mode="' + esc(mode) + '">再练 2 题</button>' : '') +
            '</div></div>'
          : '') +
      '</section>' +
      '</div>'
  }

  function finalView() {
    var quizzes = state.quizzes || {}
    var grammarLast = state.grammar.quizLast
    var oralLast = state.oral.last
    var items = [
      { nav: 'quiz/sound', title: '40 音抽样', got: quizzes.sound ? quizzes.sound.correct + '/20' : '未测', acc: quizzes.sound ? quizzes.sound.accuracy : -1, need: 90 },
      { nav: 'quiz/pairs', title: '最小对立', got: quizzes.pairs ? quizzes.pairs.correct + '/15' : '未测', acc: quizzes.pairs ? quizzes.pairs.accuracy : -1, need: 80 },
      { nav: 'quiz/vocab', title: '主动词抽测', got: quizzes.vocab ? quizzes.vocab.correct + '/20' : '未测', acc: quizzes.vocab ? quizzes.vocab.accuracy : -1, need: 80 },
      { nav: 'quiz/listen', title: '场景听力', got: quizzes.listen ? quizzes.listen.correct + '/20' : '未测', acc: quizzes.listen ? quizzes.listen.accuracy : -1, need: 80 },
      { nav: 'grammar', title: '句型配对', got: grammarLast ? grammarLast.correct + '/' + grammarLast.total : '未测', acc: grammarLast ? grammarLast.accuracy : -1, need: 80 },
      { nav: 'oral', title: '100 词口述', got: oralLast ? (oralLast.score ? oralLast.score + '/5 · ' + Math.round(oralLast.duration) + ' 秒' : Math.round(oralLast.duration) + ' 秒') : '未测', acc: oralLast && oralLast.score ? oralLast.score * 20 : -1, need: 60 }
    ]
    var passed = items.filter(function (x) { return x.acc >= x.need }).length
    return '<div class="page">' +
      pageHead({ back: '今日', eyebrow: 'D30 · Final check', title: '结营综合测试', desc: '六项独立评分；每项可单独重测，不再只看拼读和录音次数。' }) +
      '<section class="soft" ><div class="statgrid"><div class="stat"><div class="n">' + passed + '</div><div class="k">达标项</div></div><div class="stat"><div class="n">6</div><div class="k">总项</div></div><div class="stat"><div class="n">' + (state.final.runs || []).length + '</div><div class="k">完成轮次</div></div></div></section>' +
      '<div class="quickgrid" style="margin-top:var(--sp-4)">' + items.map(function (x) {
        return '<button class="quick" data-nav="' + esc(x.nav) + '"><div class="t">' + esc(x.title) + '</div><div class="d">' + esc(x.got) + ' · 线 ' + x.need + '%</div></button>'
      }).join('') + '</div>' +
      '<div class="footer-note">达标线：40 音 ≥90%，其余 ≥80%；口述按 5 分自评折算（≥60% 即 3/5）。这不是自动发音评分，录音用于自评与回放。</div>' +
      (items.every(function (x) { return x.acc >= 0 }) ? '<div class="actions"><button class="btn primary" data-action="final-record">记录本次结营结果</button></div>' : '<div class="footer-note">六项都测过之后，可以记录一次结营结果。</div>') +
      '</div>'
  }

  function oralWords() {
    var words = C.vocab.words.slice()
    var seed = dayIndex()
    var out = []
    for (var i = 0; i < 100; i++) {
      seed = (seed * 1103515245 + 12345) % 2147483648
      out.push(words[seed % words.length])
    }
    var uniq = []
    out.forEach(function (w) { if (uniq.indexOf(w.kr) < 0) uniq.push(w.kr) })
    for (var j = 0; uniq.length < 100 && j < words.length; j++) if (uniq.indexOf(words[j].kr) < 0) uniq.push(words[j].kr)
    return uniq.slice(0, 100)
  }

  function oralView() {
    var list = oralWords()
    var recReady = !!(recUrl && recMeta && recMeta.kind === 'oral')
    var attempts = state.oral.attempts || []
    var last = state.oral.last
    var label = recording ? '■ 停止并保存' : recReady ? '↺ 重录一次' : '● 开始 3 分钟口述'
    return '<div class="page">' +
      pageHead({ back: '结营测试', eyebrow: 'D30 · 100 words', title: '100 词口述', desc: '随机 100 个主动词，3 分钟连续说；说不出来就跳过，先保证不断线。' }) +
      '<section class="soft" >' +
        '<div class="between"><h2>录音</h2><span class="chip">' + (recording ? '计时中' : '3 分钟上限') + '</span></div>' +
        '<p class="small muted" style="margin:8px 0 12px">录音只在本机保存；停止后回放一次，再按 1–5 分自评。</p>' +
        '<div class="actions"><button class="btn primary" data-action="oral-record">' + label + '</button>' +
        (recReady ? '<button class="btn ghost" data-action="play-mine">▶ 回放我的</button>' : '') + '</div>' +
        (recording ? '<p class="tiny muted" id="oralClock" style="margin-top:var(--sp-2)">3:00</p>' : '') +
        (recReady ? '<div class="example-chips" style="margin-top:var(--sp-3)">' + [1, 2, 3, 4, 5].map(function (n) {
          return '<button class="chip" data-action="oral-rate" data-score="' + n + '">' + n + ' 分</button>'
        }).join('') + '</div>' : '') +
      '</section>' +
      '<section class="soft oral-words" style="margin-top:var(--sp-4)">' +
        '<div class="between"><h2>词表</h2><span class="tiny muted">按顺序念，卡住就跳过</span></div>' +
        '<div class="oral-wordlist">' + list.map(function (w) { return '<span class="oral-word korean">' + esc(w) + '</span>' }).join('') + '</div>' +
      '</section>' +
      (last ? '<div class="footer-note">最近一次：' + Math.round(last.duration) + ' 秒 · ' + (last.score ? last.score + '/5' : '未自评') + ' · ' + esc(String(last.at).slice(0, 16).replace('T', ' ')) + '</div>' : '') +
      '<div class="footer-note">已保存录音 ' + attempts.length + ' 次。这个页面不调用云端 ASR；安卓完整版仍可在跟读页用系统/Vosk 识别。</div>' +
      '</div>'
  }

  function numbersView() {
    var n = NUMBERS || {}
    function grid(rows, label) {
      return '<div class="numgrid">' + (rows || []).map(function (x) {
        var inner = '<b>' + esc(x.kr) + '</b><span>' + esc(label ? label(x) : (x.zh || (x.n != null ? x.n : ''))) + '</span>'
        return hasOfflineAudio(x.kr)
          ? '<button type="button" class="numcell" data-say="' + esc(x.kr) + '" aria-label="播放 ' + esc(x.kr) + '">' + inner + '</button>'
          : '<div class="numcell">' + inner + '</div>'
      }).join('') + '</div>'
    }
    return '<div class="page numbers-page">' +
      pageHead({ back: '今日', eyebrow: 'Numbers · Time · Counters', title: '数字与时间', desc: '固有数词 1–10、汉字数词 1–10、整十、大数、量词、时间词和 10 个例句。数字格点一下就会发音。' }) +
      '<section class="zone"><div class="zone-head"><span class="zone-no">01</span><h2>数词</h2><span class="zone-sub">两套 1–10 · 整十 · 大数 · 点格发音</span></div><div class="zone-grid">' +
        '<section class="soft"><div class="between"><h2>固有数词</h2><span class="tiny muted">1–10 · 量词/年龄/小时</span></div>' + grid(n.native, function (x) { return String(x.n) }) + '</section>' +
        '<section class="soft"><div class="between"><h2>汉字数词</h2><span class="tiny muted">1–10 · 钱/日期/分钟</span></div>' + grid(n.sino, function (x) { return String(x.n) }) + '</section>' +
        '<section class="soft"><div class="between"><h2>整十</h2><span class="tiny muted">10–90</span></div>' + grid(n.tens, function (x) { return String(x.n) }) + '</section>' +
        '<section class="soft"><div class="between"><h2>大数</h2><span class="tiny muted">百 · 千 · 万</span></div>' + grid(n.big, function (x) { return String(x.n) }) + '</section>' +
      '</div></section>' +
      '<section class="zone"><div class="zone-head"><span class="zone-no">02</span><h2>量词与时间</h2><span class="zone-sub">点格发音 · 常配合数词使用</span></div><div class="zone-grid">' +
        '<section class="soft"><div class="between"><h2>量词</h2><span class="tiny muted">' + (n.counters || []).length + ' 个</span></div>' + grid(n.counters, function (x) { return x.zh + ' · ' + x.system }) + '</section>' +
        '<section class="soft"><div class="between"><h2>时间词</h2><span class="tiny muted">' + (n.time_words || []).length + ' 个</span></div>' + grid(n.time_words, function (x) { return x.zh }) + '</section>' +
      '</div></section>' +
      '<section class="zone"><div class="zone-head"><span class="zone-no">03</span><h2>例句</h2><span class="zone-sub">10 句 · 点 ♪ 听读</span></div>' +
        '<section class="soft">' + (n.samples || []).map(function (x) {
          return '<div class="numline">' + (hasOfflineAudio(x.kr)
            ? '<button class="listenbtn" data-say="' + esc(x.kr) + '" aria-label="播放例句 ' + esc(x.kr) + '">♪</button>'
            : '<span class="listenbtn is-muted" aria-hidden="true">–</span>') + '<div><b class="korean">' + esc(x.kr) + '</b><div class="tiny muted">' + esc(x.zh) + '</div></div></div>'
        }).join('') + '</section></section>' +
      '<div class="method-inline"><span class="small muted">星期跟读、-고 싶어 10 句和 네 六种语境，收在方法课「表达」里。</span><button type="button" class="btn ghost small" data-nav="method/speak">去方法课 · 表达 →</button></div>' +
      '<div class="footer-note">数字没有单独做测验；先在 D7 前把两套 1–10 和 12 个量词读顺，再在句型里替换价格/时间。</div>' +
      '</div>'
  }

  /* ---------- 分支对话：A 说一句，你选 B 的回应 ---------- */
  var DIALOGUES = C.dialogue || {}
    var dialogueRun = null
  var DIALOGUE_RUN_KEY = 'hangul30.dialogue.active.v1'
  var DIALOGUE_RATE_LABELS = { 1: '很卡', 2: '断续', 3: '能跟上', 4: '基本顺', 5: '很自然' }
  function dialogueRateLabel(n) { return DIALOGUE_RATE_LABELS[Number(n)] || '' }
  function dialogueSceneRate(sceneId) {
    var map = (state.dialogue && state.dialogue.ratings) || {}
    var vals = []
    Object.keys(map).forEach(function (k) {
      if (k.indexOf(sceneId + ':') === 0) {
        var v = Number(map[k]) || 0
        if (v >= 1 && v <= 5) vals.push(v)
      }
    })
    if (!vals.length) return null
    var sum = vals.reduce(function (a, b) { return a + b }, 0)
    var avg = sum / vals.length
    return { avg: avg, n: vals.length, label: dialogueRateLabel(Math.round(avg)) }
  }
  function persistDialogueRun() {
    try {
      if (dialogueRun && !dialogueRun.done) sessionStorage.setItem(DIALOGUE_RUN_KEY, JSON.stringify(dialogueRun))
      else sessionStorage.removeItem(DIALOGUE_RUN_KEY)
    } catch (e) {}
  }
  function restoreDialogueRun() {
    if (dialogueRun) return
    try {
      var raw = sessionStorage.getItem(DIALOGUE_RUN_KEY)
      if (!raw) return
      var x = JSON.parse(raw)
      if (x && x.scene && DIALOGUES[x.scene] && !x.done && x.idx >= 0 && x.idx < DIALOGUES[x.scene].steps.length) dialogueRun = x
    } catch (e) {}
  }

  function torDialoguePreview(d) {
    var pv = d && d.preview && typeof d.preview === 'object' ? d.preview : {}
    var words = Array.isArray(pv.words) && pv.words.length ? pv.words : String((d && d.scene) || '').split(/[、，,/\s]+/).filter(Boolean).slice(0, 4)
    var patterns = Array.isArray(pv.patterns) ? pv.patterns : []
    var culture = pv.culture || '日常场景对话：先听 A 的语气，再从三个回应里选最贴合的一句；注意敬语与场合。'
    return {
      difficulty: (d && d.difficulty) || '日常',
      role: (d && d.role) || 'A 先说 / B 回应',
      words: words,
      patterns: patterns,
      culture: culture
    }
  }
  function torDialoguePreviewHtml(d) {
    var pv = torDialoguePreview(d)
    return '<section class="soft tor-card" style="margin-bottom:var(--sp-3)"><div class="between"><div><div class="eyebrow">场景预习</div><h2 style="margin-top:2px">先看角色、关键词和文化提示</h2></div>' +
      '<span class="chip">' + torEsc(pv.difficulty) + '</span></div>' +
      '<p class="small muted" style="margin:8px 0 0">角色：' + torEsc(pv.role) + '</p>' +
      '<div class="example-chips" style="margin-top:var(--sp-2)">' + pv.words.map(function (w) {
        return '<span class="chip korean">' + torEsc(w) + '</span>'
      }).join('') + '</div>' +
      (pv.patterns.length ? '<div class="example-chips" style="margin-top:4px">' + pv.patterns.map(function (p) { return '<span class="chip">' + torEsc(p) + '</span>' }).join('') + '</div>' : '') +
      '<div class="practice-box" style="margin-top:var(--sp-3)"><b>文化 / 场合提示</b><p class="small" style="margin:var(--sp-1) 0 0">' + torEsc(pv.culture) + '</p></div></section>'
  }
  function torDailyCallRounds(dateStr) {
    var patterns = ((C.grammar && C.grammar.patterns) || []).filter(function (p) { return p && p.examples && p.examples.length })
    if (!patterns.length) return []
    var used = {}, out = []
    for (var i = 0; out.length < 3 && i < 30; i++) {
      var h = torHash(dateStr + '|call|' + i)
      var p = patterns[h % patterns.length]
      if (!p || used[p.id]) continue
      used[p.id] = 1
      var ex = p.examples[h % p.examples.length]
      out.push({ pid: p.id, pattern: p.pattern, kr: ex.kr, zh: ex.zh })
    }
    return out
  }
  function torDailyCallView() {
    var dateStr = dateKey()
    var vb = state.studio.voicebox || (state.studio.voicebox = {})
    if (!TOR_UI.call || TOR_UI.call.date !== dateStr) {
      TOR_UI.call = { date: dateStr, rounds: torDailyCallRounds(dateStr), idx: 0, revealed: {}, done: !!vb.call }
    }
    var call = TOR_UI.call
    if (!call.rounds.length) return '<div class="page">' + pageHead({ back: '分支对话', title: '每日复习来电', desc: '句型库为空，无法生成来电。' }) + '</div>'
    if (call.done) {
      return '<div class="page">' + pageHead({ back: '分支对话', eyebrow: 'Dialogue · Daily Call', title: '今日来电已接听', desc: '3 个句型复习完成。明天会按日期换一批句型；也可以重听一遍脚本。' }) +
        '<section class="soft tor-card"><h2>今日复习的 3 个句型</h2><div class="tor-quiz-list" style="margin-top:var(--sp-2)">' + call.rounds.map(function (r) {
          return '<div class="tor-quiz-item"><b class="korean">' + torEsc(r.pattern) + '</b><div class="small korean" style="margin-top:4px">' + torEsc(r.kr) + '</div><div class="tiny muted">' + torEsc(r.zh) + '</div></div>'
        }).join('') + '</div><div class="row wrap" style="margin-top:var(--sp-3)"><button class="btn ghost small" data-action="tor-call-restart">重听一遍</button><button class="btn ghost small" data-nav="dialogue">回分支对话</button></div></section></div>'
    }
    var r = call.rounds[call.idx]
    var shown = !!call.revealed[call.idx]
    return '<div class="page">' +
      pageHead({ back: '分支对话', eyebrow: 'Dialogue · 每日 3 分钟来电 · ' + (call.idx + 1) + ' / ' + call.rounds.length, title: '📞 复习来电', desc: '每天按日期抽 3 个句型，模拟 3 分钟电话复习：先自己说，再听示范。', right: '<span class="chip">' + torEsc(r.pid) + '</span>' }) +
      torGuide('每日 3 分钟复习来电', '脚本化：每天抽 3 个句型，你看到中文先口头回答，再听示范并进入下一轮。', ['看中文提示，先自己说一句', '点「听示范」核对句型与例句', '三轮结束自动记一次练习'], '回分支对话', 'dialogue') +
      '<section class="card flash"><div class="meta"><span class="chip">来电第 ' + (call.idx + 1) + ' / ' + call.rounds.length + ' 轮</span><span class="tiny muted">句型 ' + torEsc(r.pattern) + '</span></div>' +
        '<div class="prompt" style="font-size:22px">' + torEsc(r.zh) + '</div>' +
        '<div class="hint">提示：用「' + torEsc(r.pattern) + '」说一句</div>' +
        '<div class="row wrap" style="margin-top:var(--sp-3)">' +
          '<button type="button" class="btn primary small" data-action="tor-call-play">' + (shown ? '▶ 再听示范' : '▶ 听示范（显示并播放）') + '</button>' +
          (shown ? '<button type="button" class="btn ghost small" data-action="tor-call-next">' + (call.idx >= call.rounds.length - 1 ? '完成来电 ✓' : '下一轮 →') + '</button>' : '') +
          '<button type="button" class="btn ghost small" data-nav="dialogue">挂断</button>' +
        '</div>' +
        (shown ? '<div class="practice-box" style="margin-top:var(--sp-3)"><b>示范：</b><span class="korean">' + torEsc(r.kr) + '</span><div class="tiny muted" style="margin-top:4px">' + torEsc(r.zh) + '</div>' +
          '<div class="row wrap" style="margin-top:var(--sp-2)"><button type="button" class="btn ghost small" data-nav="' + torEsc(decodeHref(r.kr, r.zh, '每日来电')) + '">拆读这句</button></div></div>' : '') +
      '</section>' +
      '<div class="footer-note">来电脚本由本机 48 句型按日期稳定抽取，不联网、不录音、不模拟 AI 对话。</div></div>'
  }

  function dialogueView(sceneId) {
    if (sceneId === 'call') return torDailyCallView()
    var d = DIALOGUES[sceneId]
    if (!d) {
      return '<div class="page">' +
        pageHead({ back: '今日', eyebrow: 'Dialogue · Branching', title: '分支对话', desc: 'A 说一句，你从三个回应里选最合适的一句；选错会提示，不扣分但会记录。' }) +
        '<button type="button" class="quick tor-daily-entry" data-nav="dialogue/call"><span class="radio-copy"><span class="t">每日 3 分钟复习来电</span><span class="d">按日期抽 3 个学过的句型 · 先说后听示范 · 每天 3 分钟</span></span><span class="chip">接听 →</span></button>' +
        '<div class="quickgrid tor-two tor-dialogue-list">' + Object.keys(DIALOGUES).map(function (k, ki) {
          var x = DIALOGUES[k]; var best = state.dialogue.best[k]
          var rate = dialogueSceneRate(k)
          var diff = x.difficulty || (ki < 9 ? '入门' : '初级')
          return '<button type="button" class="quick" data-nav="dialogue/' + k + '"><div class="t">' + esc(x.title) + '</div><div class="d">' + esc(diff) + ' · ' + x.steps.length + ' 轮 · ' + (best ? '最佳 ' + best + '/' + x.steps.length : '未完成') + (rate ? ' · 自评 ' + rate.avg.toFixed(1) + ' 分' : ' · 未自评') + '</div></button>'
        }).join('') + '</div>' +
        '<details class="soft tor-guide-fold" style="margin-top:var(--sp-3)"><summary>分支对话方法：先看场景预习卡，再开始对话；每天可接听一次 3 分钟复习来电</summary><p class="small muted" style="margin:var(--sp-2) 0 0">点场景进入，先看预习卡；每轮听 A 后选回应，选对再跟读录音并 1–5 自评。</p></details>' +
        '<div class="footer-note">对话文本按 ' + Object.keys(DIALOGUES).length + ' 个场景编写，覆盖酒店、医院、银行、求助、咖啡、打车、机场、购物、退换；每个场景 5 轮，A 台词与选项均有离线音轨。自评 1–5 分：1 很卡 / 2 断续 / 3 能跟上 / 4 基本顺 / 5 很自然。</div>' +
        '</div>'
    }
    restoreDialogueRun()
    if (!dialogueRun || dialogueRun.scene !== sceneId) {
      var best = state.dialogue.best[sceneId]
      var sceneRate = dialogueSceneRate(sceneId)
      return '<div class="page">' +
        pageHead({ back: '分支对话', eyebrow: 'Dialogue · ' + d.steps.length + ' turns', title: d.title, desc: '先听 A 的话，再选你的回应；选对后跟读正确回应并录音自评。', right: '<span class="chip">' + (best ? '最佳 ' + best + '/' + d.steps.length : '未完成') + (sceneRate ? ' · 自评 ' + sceneRate.avg.toFixed(1) : '') + '</span>' }) +
        torDialoguePreviewHtml(d) +
        '<section class="soft" ><div class="fact"><b>' + d.steps.length + '</b><span>轮 · 一问一答</span></div><p class="small muted">选错可重选，最后按一次选对计分；每轮选对后可跟读正确回应、录音并 1–5 自评。</p>' +
        '<div class="actions" style="margin-top:var(--sp-4)"><button class="btn primary" data-action="dialogue-start" data-scene="' + sceneId + '">开始对话</button>' +
        '<button class="btn ghost" data-nav="phrases">去练场景句</button></div></section>' +
        '<div class="footer-note">场景关键词：' + esc(d.scene) + '。所有句子都在 ' + C.stats.phrases + ' 句场景库内可找到同义表达。</div>' +
        '</div>'
    }
    if (dialogueRun.done) {
      return '<div class="page">' +
        pageHead({ back: '分支对话', eyebrow: 'Dialogue · Result', title: dialogueRun.score + ' / ' + d.steps.length + ' 一次选对', desc: '错选 ' + dialogueRun.wrong + ' 次。' }) +
        '<section class="soft"><h2>回放你的选择</h2>' + dialogueRun.log.map(function (x, i) {
          return '<div class="phono-error"><span class="k">' + (i + 1) + '</span><span>' + esc(x.a) + ' → <b>' + esc(x.choice) + '</b>' + (x.wrong ? '（错 ' + x.wrong + ' 次）' : '') + '</span></div>'
        }).join('') + '</section>' +
        '<div class="actions"><button class="btn primary" data-action="dialogue-start" data-scene="' + sceneId + '">再来一次</button><button class="btn ghost" data-nav="dialogue">换场景</button></div>' +
        '</div>'
    }
    var step = d.steps[dialogueRun.idx]
    var okOpt = step.options.filter(function (o) { return o.ok })[0]
    var dTask = 'dialogue-' + sceneId + '-' + dialogueRun.idx + '-resp'
    var recReady = !!(recUrl && recMeta && recMeta.kind === 'dialogue' && recMeta.task === dTask)
    var dRate = state.dialogue.ratings[sceneId + ':' + dialogueRun.idx] || 0
    var recSection = ''
    if (dialogueRun.feedback && dialogueRun.feedback.ok && okOpt) {
      recSection = '<section class="soft dialogue-rec" id="dialogueRec" style="margin-top:var(--sp-3)">' +
        '<div class="between"><h3>跟读正确回应 · 录音自评</h3><span class="chip">' + (recording ? '录音中' : recReady ? '可回放' : '未录音') + '</span></div>' +
        '<div class="korean" style="font-size:18px;font-weight:700;margin:8px 0 4px">' + esc(okOpt.kr) + '</div>' +
        '<p class="small muted" style="margin:4px 0 10px">对象是答对的回应「' + esc(okOpt.kr) + '」：先听正确回应，再完整说一遍；停止后可回放，并按 1–5 自评。</p>' +
        '<div class="row wrap">' +
          '<button class="btn ghost small" data-say="' + esc(okOpt.kr) + '">♪ 听正确回应</button>' +
          '<button class="btn ' + (recording ? 'primary' : 'ghost') + ' small" data-action="dialogue-rec" data-scene="' + sceneId + '">' + (recording ? '■ 停止录音' : recReady ? '↺ 重录' : '● 开始录音') + '</button>' +
          (recReady ? '<button class="btn ghost small" data-action="play-mine">▶ 回放我的</button>' : '') +
          '<span class="tiny muted">' + (recSupported() ? '录音只在本机保存' : '当前环境不支持录音，可直接自评') + '</span>' +
        '</div>' +
        '<div class="row wrap rating-anchor" style="margin-top:var(--sp-3)"><span class="tiny muted">自评</span>' + [1, 2, 3, 4, 5].map(function (n) {
          return '<button class="score rate-anchor-btn' + (dRate === n ? ' on' : '') + '" data-action="dialogue-rate" data-scene="' + sceneId + '" data-step="' + dialogueRun.idx + '" data-score="' + n + '" aria-label="自评 ' + n + ' 分 · ' + dialogueRateLabel(n) + '" aria-pressed="' + (dRate === n ? 'true' : 'false') + '"><b>' + n + '</b><small>' + dialogueRateLabel(n) + '</small></button>'
        }).join('') + '</div>' +
      '</section>'
    }
    return '<div class="page">' +
      pageHead({ back: '分支对话', eyebrow: 'Dialogue · Turn ' + (dialogueRun.idx + 1) + ' / ' + d.steps.length, title: d.title, desc: 'A 说：' + step.zh }) +
      '<div class="sessionbar"><span>' + (dialogueRun.idx + 1) + ' / ' + d.steps.length + '</span><div class="bar"><i style="width:' + fillWidth(Math.round((dialogueRun.idx + 1) / d.steps.length * 100)) + '"></i></div><span>' + Math.round((dialogueRun.idx + 1) / d.steps.length * 100) + '%</span></div>' +
      '<section class="soft dialogue-a"><div class="between"><div class="tiny muted">A</div><span class="row"><button class="btn ghost small" data-nav="' + esc(decodeHref(step.a, step.zh, d.title, { k: 'dialogue', id: sceneId, i: dialogueRun.idx })) + '">拆读这句</button><button class="listenbtn" data-say="' + esc(step.a) + '" aria-label="播放 A">♪</button></span></div><div class="korean bigline">' + esc(step.a) + '</div></section>' +
      '<p class="small muted" style="margin:12px 0 8px">你要怎么回应？</p>' +
      '<div class="quickgrid one">' + step.options.map(function (o, i) {
        return '<button class="quick" data-action="dialogue-answer" data-i="' + i + '"' + (dialogueRun.feedback && dialogueRun.feedback.ok ? ' disabled' : '') + '><div class="t korean">' + esc(o.kr) + '</div><div class="d">' + esc(o.zh) + '</div></button>'
      }).join('') + '</div>' +
      (dialogueRun.feedback ? '<div class="practice-box feedback ' + (dialogueRun.feedback.ok ? 'ok' : 'bad') + '" style="margin-top:var(--sp-3)"><b>' + (dialogueRun.feedback.ok ? '✓ 合适' : '✗ 这个回应不贴合场景，再选一次') + '</b>' +
        (dialogueRun.feedback.ok && okOpt ? '<div class="row wrap" style="margin-top:var(--sp-2)"><button class="btn ghost small" data-say="' + esc(okOpt.kr) + '">♪ 听正确回应</button><button class="btn ghost small" data-nav="' + esc(decodeHref(okOpt.kr, okOpt.zh, d.title, { k: 'dialogue-ok', id: sceneId, i: dialogueRun.idx })) + '">拆读回应</button><button class="btn primary small" data-action="dialogue-next">下一轮</button></div>' : '') +
        '</div>' : '') +
      recSection +
      '<div class="footer-note">一次选对计 1 分；错选会记录，但可以继续选到对为止。选中后录音对象是「答对的回应」，不再录 A 句；对话句与回应都接入拆读与离线音频。</div>' +
      '</div>'
  }

  function startDialogue(sceneId) {
    var d = DIALOGUES[sceneId]
    if (!d) return
    dialogueRun = { scene: sceneId, idx: 0, score: 0, wrong: 0, log: [], done: false, feedback: null }
    persistDialogueRun()
    navUser('dialogue', sceneId)
  }

  function answerDialogue(i) {
    if (!dialogueRun || dialogueRun.done || (dialogueRun.feedback && dialogueRun.feedback.ok)) return
    var d = DIALOGUES[dialogueRun.scene]
    var step = d.steps[dialogueRun.idx]
    var o = step.options[i]
    if (!o) return
    var row = null
    for (var li = dialogueRun.log.length - 1; li >= 0; li--) {
      if (dialogueRun.log[li].a === step.a) { row = dialogueRun.log[li]; break }
    }
    if (o.ok) {
      dialogueRun.score++
      dialogueRun.feedback = { ok: true }
      if (row) row.choice = o.kr
      else dialogueRun.log.push({ a: step.a, choice: o.kr, wrong: 0 })
    } else {
      dialogueRun.wrong++
      dialogueRun.feedback = { ok: false }
      if (row) { row.choice = o.kr; row.wrong++ }
      else dialogueRun.log.push({ a: step.a, choice: o.kr, wrong: 1 })
    }
    persistDialogueRun()
    render()
    if (o.ok) setTimeout(function () {
      var el = document.getElementById('dialogueRec')
      if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }, 60)
  }

  function nextDialogue() {
    if (!dialogueRun || !dialogueRun.feedback || !dialogueRun.feedback.ok) return
    dialogueRun.feedback = null
    dialogueRun.idx++
    if (dialogueRun.idx >= DIALOGUES[dialogueRun.scene].steps.length) {
      dialogueRun.done = true
      var best = state.dialogue.best[dialogueRun.scene] || 0
      state.dialogue.best[dialogueRun.scene] = Math.max(best, dialogueRun.score)
      state.dialogue.runs = (state.dialogue.runs || []).concat([{ scene: dialogueRun.scene, score: dialogueRun.score, wrong: dialogueRun.wrong, at: new Date().toISOString() }]).slice(-12)
      save()
    }
    persistDialogueRun()
    render()
  }

  /* ---------- 逐层拆读：整句 → 词 → 音节 → 字母 ---------- */
  var DECODE_DICT = null
  var decodeObserver = null
  var decodeHighlightTimer = null
  // 内置常用口语词补充表：覆盖场景句里变位后的动词/形容词、数词、量词与专有名词
  var DECODE_EXTRA = {
    '걸려요': '需要（时间）· 걸리다', '싶어요': '想（-고 싶어요）', '한국어': '韩语', '뭐': '什么',
    '좋아해요': '喜欢（좋아하다）', '세': '三（固有数词，接量词）', '봐요': '看（보다）', '표': '票',
    '짐': '行李', '잃어버렸어요': '弄丢了（잃어버리다）', '왕리': '王丽（人名）', '말해': '说（말하다）',
    '지금': '现在', '아홉': '九（固有数词）', '시작해요': '开始（시작하다）', '스물두': '二十二（固有数词）',
    '계산해': '结账、计算（계산하다）', '가까워요': '近（가깝다）', '얼마나': '多久、多少', '십': '十（汉字数词）',
    '분': '分（时间单位）', '쯤': '大约、左右', '다른': '别的、其他', '좀': '稍微、一点', '호선': '号线（地铁）',
    '갈': '要去的（가다 定语形）', '고맙습니다': '谢谢（고맙다）', '서울': '首尔', '배워요': '学（배우다）',
    '한': '一（冠形词）', '출발해요': '出发（출발하다）', '저쪽': '那边', '제': '我的（저의 缩写）',
    '와이파이': 'Wi-Fi', '비밀번호': '密码', '바꿔': '换（바꾸다）', '아팠어요': '疼了（아프다）', '여권': '护照',
    '보여': '给看、出示（보이다）', '불러': '叫、召唤（부르다）', '여기서': '在这里（여기 + 에서）', '포장해': '打包（포장하다）',
    '안': '不（否定副词）', '만': '万（汉字数词）；也作助词「只」', '만나서': '见面后（만나다 + 아서）', '반가워요': '很高兴（반갑다）',
    '어느': '哪个', '하루에': '一天（하루 + 에）', '일곱': '七（固有数词）', '열한': '十一（固有数词）', '마셔요': '喝（마시다）',
    '쉬어요': '休息（쉬다）', '매워요': '辣（맵다）', '내려요': '下车（내리다）', '오천': '五千（汉字数词）', '잠시만': '请稍等一会儿',
    '기다려': '等（기다리다）', '어서': '快、赶紧（어서 오세요 欢迎光临）', '뭐가': '什么（뭐 + 가）', '잠깐만': '等一下',
    '이천': '两千（汉字数词）', '할게요': '我来做（하다 + ㄹ게요）', '먹었습니다': '吃了（먹다 过去正式体）', '안녕히': '安宁地（参见 안녕히 가세요）',
    '실례합니다': '失礼了、打扰一下', '서울역': '首尔站', '쭉': '一直、径直', '갈아타세요': '请换乘（갈아타다）', '이십': '二十（汉字数词）',
    '걸어서': '步行（걷다 + 어서）', '금방': '马上、很快', '씨세요': '…女士吗？（씨 + 이세요）', '맞아요': '对、没错（맞다）',
    '통화': '通话', '만날': '要见面的（만나다 定语形）', '어때요': '怎么样（어떻다）', '앞에서': '在前面（앞 + 에서）',
    '알겠어요': '明白了（알다）', '전화할게요': '我会打电话（전화하다）', '끊을게요': '我挂了（끊다）', '마실래요': '要喝吗（마시다 + ㄹ래요）',
    '배우고': '学（배우다 + 고）', '왜': '为什么', '사고': '买（사다 + 고）', '서울행': '去首尔的（행）', '장': '张（量词）',
    '언제': '什么时候', '맡길': '要寄存的（맡기다）', '맡기세요': '请寄存（맡기다）', '저쪽이에요': '在那边',
    '도와주셔서': '谢谢您帮忙（돕다 + 아 주시다）', '왔어요': '来了（오다 过去时）', '한국어가': '韩语（+主格）', '어려워요': '难（어렵다）',
    '그래도': '尽管如此', '열심히': '努力地', '공부할': '要学习的（공부하다）', '부탁드립니다': '拜托了、麻烦您',
    '성함': '贵姓、姓名（敬语）', '어떻게': '怎么、如何', '남았어요': '剩下（남다 过去时）', '이틀': '两天',
    '묵을': '要住的（묵다 定语形）', '수건': '毛巾', '체크아웃해요': '退房（체크아웃하다）', '맡아': '保管（맡다）',
    '계산서': '账单', '아파요': '疼（아프다）', '아프고': '疼而且（아프다 + 고）', '언제부터': '从什么时候', '하루': '一天',
    '먹으세요': '请吃（먹다 + 으세요）', '감기약': '感冒药', '식후에': '饭后', '아프면': '如果疼（아프다 + 면）',
    '환전하고': '换钱（환전하다 + 고）', '환율': '汇率', '송금해': '汇款（송금하다）', '계좌': '账户', '알려': '告诉（알리다）',
    '만들': '制作（만들다 定语形）', '편지': '信', '보내고': '寄、发送（보내다 + 고）', '택배': '快递', '보내려고': '打算寄（보내다 + 려고）',
    '도와주세요': '请帮我（돕다 + 아 주세요）', '경찰서': '警察局', '찾아': '寻找（찾다）', '대사관': '大使馆',
    '연락하고': '联系（연락하다 + 고）', '타고': '乘坐（타다 + 고）', '서울역까지': '到首尔站', '요금': '费用、车费', '세워': '停（세우다）',
    '계산할': '要结账的（계산하다）', '막혀요': '堵（막히다）', '내려': '下车（내리다）', '잔': '杯（量词）',
    '따뜻한': '热的（따뜻하다）', '얼음': '冰', '빼': '去掉、减（빼다）', '디카페인': '低因（咖啡）', '케이크': '蛋糕',
    '먹을게요': '我要吃（먹다 + ㄹ게요）', '결제할게요': '我来付款（결제하다）', '잠깐': '一会儿', '앉아도': '坐下也可以（앉다 + 아도）',
    '체크인': '值机、入住', '카운터': '柜台', '중국행': '飞中国的', '비행기': '飞机', '어디서': '在哪里（어디 + 에서）',
    '여권과': '护照和（여권 + 과）', '창가': '窗边', '자리': '座位', '부치고': '托运（부치다 + 고）', '게이트': '登机口',
    '연착됐어요': '延误了（연착되다）', '입국장': '入境大厅', '환전소': '兑换处', '공항버스': '机场巴士', '환불하고': '退款（환불하다）',
    '필요해요': '需要（필요하다）', '마음에': '心里、中意（마음 + 에）', '들어요': '满意、喜欢（마음에 들어요）', '이게': '这个（이것 + 이）',
    '깨졌어요': '碎了、坏了（깨지다）', '환불': '退款', '교환할': '要换货的（교환하다）', '사장님': '老板（敬语）',
    '환불은': '退款（+主题）', '받을게요': '我会收下、领取（받다）'
  }

  function decodeDict() {
    if (DECODE_DICT) return DECODE_DICT
    var dict = {}
    function add(kr, zh) {
      if (!kr || !zh) return
      if (!dict[kr]) dict[kr] = zh
    }
    Object.keys(DECODE_EXTRA).forEach(function (k) { add(k, DECODE_EXTRA[k]) })
    ;(((C.passive && C.passive.words) || [])).forEach(function (w) { add(w.kr, w.zh) })
    ;(((C.vocab && C.vocab.words) || [])).forEach(function (w) { add(w.kr, w.zh) })
    ;(((C.letters) || [])).forEach(function (l) {
      (l.examples || []).forEach(function (ex) { add(ex, '例词 · ' + l.id + ' ' + (l.romanization || '')) })
    })
    ;(((C.grammar && C.grammar.patterns) || [])).forEach(function (p) {
      ;(p.examples || []).forEach(function (ex) { add(ex.kr, ex.zh) })
    })
    ;(((C.dialogue && Object.keys(C.dialogue)) || [])).forEach(function (id) {
      var d = C.dialogue[id]
      ;(d.steps || []).forEach(function (st) {
        add(st.a, st.zh)
        ;(st.options || []).forEach(function (o) { add(o.kr, o.zh) })
      })
    })
    ;(((C.reading && C.reading.stories) || [])).forEach(function (s) {
      ;(s.sentences || []).forEach(function (line) { add(line.kr, line.zh) })
    })
    ;((PLAN || [])).forEach(function (d) { if (d.takeaway && d.takeaway.kr) add(d.takeaway.kr, d.takeaway.zh) })
    DECODE_DICT = dict
    return dict
  }

  function decodeLookup(raw) {
    var dict = decodeDict()
    var w = String(raw || '').replace(/[^가-힣A-Za-z0-9]/g, '')
    if (!w) return null
    if (dict[w]) return { kr: w, zh: dict[w], exact: true }
    var tails = ['이에요', '예요', '이었어요', '했어요', '해요', '어요', '아요', '세요', '으로', '에서', '에게', '한테', '부터', '까지', '쯤', '은', '는', '이', '가', '을', '를', '에', '로', '와', '과', '도', '만', '의', '야', '요', '고', '서', '면', '게', '지', '네', '죠']
    for (var t = 0; t < 3; t++) {
      var cut = null
      for (var i = 0; i < tails.length; i++) {
        var tail = tails[i]
        if (w.length > tail.length && w.slice(-tail.length) === tail) { cut = w.slice(0, -tail.length); break }
      }
      if (!cut) break
      if (dict[cut]) return { kr: cut, zh: dict[cut], exact: false, from: w }
      w = cut
    }
    // 词干/合成词兜底：找词表里最长的前缀（如 사과를 → 사과）
    var best = null
    Object.keys(dict).forEach(function (k) {
      if (k.length >= 2 && k.length < w.length && w.indexOf(k) === 0 && (!best || k.length > best.length)) best = k
    })
    if (best) return { kr: best, zh: dict[best], exact: false, partial: true, from: raw }
    return null
  }

  function decodeTokens(kr) {
    return String(kr || '').split(/\s+/).filter(Boolean).map(function (raw) {
      var core = raw.replace(/^[^가-힣A-Za-z0-9]+|[^가-힣A-Za-z0-9]+$/g, '')
      return { raw: raw, core: core, info: decodeLookup(core) }
    })
  }

  function decodeSyllables(kr) {
    var out = []
    String(kr || '').split('').forEach(function (ch) {
      var code = ch.charCodeAt(0)
      if (code < 0xAC00 || code > 0xD7A3) { out.push({ ch: ch, none: true }); return }
      var i = code - 0xAC00
      var cho = JAMO_CHO[Math.floor(i / 588)]
      var jung = JAMO_JUNG[Math.floor((i % 588) / 28)]
      var jong = JAMO_JONG[i % 28]
      out.push({ ch: ch, cho: cho, jung: jung, jong: jong || '', rep: jong ? repJong(jong) : '' })
    })
    return out
  }

  function decodeLetterMap() {
    var m = {}
    ;(C.letters || []).forEach(function (l) { m[l.id] = l })
    return m
  }

  function decodeCurrent() {
    var r = route()
    if (r.name === 'decode' && r.param) {
      try {
        var o = JSON.parse(r.param)
        if (o && o.kr) {
          var ctx = o.ctx && o.ctx.k ? o.ctx : null
          var ctxList = decodeCtxList(ctx)
          var ci = ctx ? Math.max(0, Number(ctx.i) || 0) : 0
          if (ctxList && ctxList.items.length) ci = Math.min(ctxList.items.length - 1, ci)
          var curItem = ctxList && ctxList.items[ci] ? ctxList.items[ci] : { kr: String(o.kr), zh: String(o.zh || '') }
          return { custom: true, scene: null, idx: ci, item: { kr: String(curItem.kr || o.kr), zh: String(curItem.zh || o.zh || '') }, tag: String(o.tag || '句子拆读'), ctx: ctx, ctxList: ctxList, ctxIdx: ci }
        }
      } catch (e) {}
    }
    var scenes = C.phrases.scenes || []
    if (!scenes.length) return null
    var scene = scenes.filter(function (s) { return s.id === state.ui.decodeScene })[0] || scenes[0]
    var idx = Math.max(0, Math.min(scene.items.length - 1, Number(state.ui.decodeIdx) || 0))
    return { custom: false, scene: scene, idx: idx, item: scene.items[idx], tag: '' }
  }

  // 拆读返回信息：有结构化来源（微阅读、对话、句型、场景）明确回来源详情；搜索词汇等回搜索；其余回真实上一页。
  function decodeBackSpec(cur) {
    if (!cur) return { label: '场景句', target: 'phrases' }
    if (!cur.custom) {
      if (navReturn === 'today') return { label: '今日', target: 'today' }
      return { label: '场景句', target: 'phrases' }
    }
    var cb = contextBackSpec(route())
    if (cb) return cb
    if (cur.ctx && cur.ctx.id) {
      var ck = String(cur.ctx.k || '')
      if (ck === 'reading') return { label: '阅读原句', backTarget: 'reading/' + cur.ctx.id, backHistory: true }
      if (ck === 'dialogue' || ck === 'dialogue-ok') return { label: '对话原句', backTarget: 'dialogue/' + cur.ctx.id, backHistory: true }
      if (ck === 'grammar') return { label: PATTERN_COUNT + ' 句型', backTarget: 'grammar/' + cur.ctx.id, backHistory: true }
      if (ck === 'scene') return { label: '场景句', backTarget: 'phrases/' + cur.ctx.id, backHistory: true }
    }
    return { label: '上一页', backHistory: true }
  }

  function torDecodeHistory() {
    var vb = state.studio.voicebox || (state.studio.voicebox = {})
    if (!Array.isArray(vb.decodeHistory)) vb.decodeHistory = []
    return vb.decodeHistory
  }
  function torDecodeTopHtml() {
    var hist = torDecodeHistory()
    var draft = TOR_UI.decodeDraft || ''
    return '<details class="soft tor-card tor-guide-fold tor-decode-free" style="margin-bottom:var(--sp-3)"><summary>自由拆句 · 粘贴或输入任意韩语句子</summary>' +
      '<p class="small muted" style="margin:8px 0 0">粘贴任何韩语句子逐层拆读；输入中文时只在场景句与 48 句型库里找对应韩语，不做机器翻译。</p>' +
      '<label class="sr-only" for="torDecodeInput">要拆读的句子</label>' +
      '<textarea id="torDecodeInput" class="drill-input tor-textarea" rows="2" placeholder="例：오늘은 친구와 커피를 마셨어요.">' + torEsc(draft) + '</textarea>' +
      '<div class="row wrap" style="margin-top:var(--sp-2)"><button type="button" class="btn primary small" data-action="tor-decode-go">拆读这句</button>' +
      (hist.length ? '<button type="button" class="btn ghost small" data-action="tor-decode-history-clear">清空历史</button>' : '') + '</div>' +
      (hist.length ? '<div class="tor-tabs tor-tabs-wrap" style="margin-top:var(--sp-2)">' + hist.slice(0, 8).map(function (h, hi) {
        return '<button type="button" class="chip korean" data-action="tor-decode-history" data-kr="' + torEsc(h.kr) + '" data-zh="' + torEsc(h.zh || '') + '">' + torEsc(h.kr.length > 18 ? h.kr.slice(0, 17) + '…' : h.kr) + '</button>'
      }).join('') + '</div>' : '') +
    '</details>'
  }
  function torDecodeQuizData(cur, tokens, sylls) {
    var item = cur.item
    var qs = []
    var zhPool = []
    ;((C.phrases && C.phrases.scenes) || []).forEach(function (s) {
      (s.items || []).forEach(function (it) { if (it.zh && zhPool.indexOf(it.zh) < 0) zhPool.push(it.zh) })
    })
    if (item.zh) qs.push({ q: '这句话的意思是？', answer: item.zh, options: torOptions(item.zh, zhPool.concat([item.zh]), 4), explain: item.zh })
    var infos = []
    tokens.forEach(function (t) { if (t.info && t.info.zh && infos.indexOf(t.info.zh) < 0) infos.push(t.info.zh) })
    if (infos.length) {
      var tok = tokens.filter(function (t) { return t.info && t.info.zh })[0]
      if (tok) qs.push({ q: '句中「' + tok.raw + '」更接近哪个意思？', answer: tok.info.zh, options: torOptions(tok.info.zh, infos, 4), explain: tok.raw + ' · ' + tok.info.zh })
    }
    var syChars = []
    sylls.forEach(function (s) { if (!s.none && s.ch && syChars.indexOf(s.ch) < 0) syChars.push(s.ch) })
    if (syChars.length >= 2) {
      var first = syChars[0]
      var extra = ['가', '나', '다', '라', '마', '바', '사', '아', '커', '피']
      qs.push({ q: '这句话的第一个音节是？', answer: first, options: torOptions(first, syChars.concat(extra), 4), explain: '首音节 ' + first })
    }
    return qs.slice(0, 3)
  }
  function torDecodeQuizHtml(cur, tokens, sylls) {
    var qs = torDecodeQuizData(cur, tokens, sylls)
    if (!qs.length) return ''
    var key = cur.item.kr
    if (!TOR_UI.decodeQuiz || TOR_UI.decodeQuiz.key !== key) TOR_UI.decodeQuiz = { key: key, picks: {} }
    var picks = TOR_UI.decodeQuiz.picks
    var okN = 0
    var html = qs.map(function (q, qi) {
      var picked = picks[String(qi)]
      if (picked === q.answer) okN++
      return '<div class="tor-quiz-item"><div class="small" style="font-weight:600">' + (qi + 1) + '. ' + torEsc(q.q) + '</div>' +
        '<div class="reading-quiz-opts">' + q.options.map(function (opt) {
          var cls = 'chip' + (picked === opt ? (opt === q.answer ? ' on' : ' wrong') : '')
          return '<button type="button" class="' + cls + '" data-action="tor-decode-quiz" data-qi="' + qi + '" data-choice="' + torEsc(opt) + '">' + torEsc(opt) + '</button>'
        }).join('') + '</div>' +
        (picked ? '<p class="tiny muted" style="margin:6px 0 0">' + (picked === q.answer ? '✓ 答对了。' : '✗ 正确答案：' + torEsc(q.answer)) + ' ' + torEsc(q.explain || '') + '</p>' : '') +
      '</div>'
    }).join('')
    return '<section class="soft tor-card" style="margin-top:var(--sp-3)"><div class="between"><h2>拆完巩固 · ' + qs.length + ' 题</h2><span class="chip">' + okN + ' / ' + qs.length + ' 对</span></div>' + html + '</section>'
  }

  function decodeView() {
    var cur = decodeCurrent()
    if (!cur) return '<div class="page">' + pageHead({ back: '场景句', eyebrow: 'Decode', title: '拆读', desc: '场景句为空。' }) + '</div>'
    var scenes = C.phrases.scenes
    var scene = cur.scene
    var item = cur.item
    var tokens = decodeTokens(item.kr)
    var sylls = decodeSyllables(item.kr)
    var lmap = decodeLetterMap()
    var isCustom = !!cur.custom

    var sceneChips = isCustom ? '' : scenes.map(function (s) {
      return '<button type="button" class="chip' + (s.id === scene.id ? ' on' : '') + '" data-action="decode-scene" data-scene="' + esc(s.id) + '">' + esc(s.zh) + '<span class="tiny">D' + s.day + '</span></button>'
    }).join('')
    var sentenceChips = isCustom ? '' : scene.items.map(function (it, i) {
      return '<button type="button" class="chip' + (i === cur.idx ? ' on' : '') + '" data-action="decode-sentence" data-i="' + i + '">' + esc(it.kr.length > 16 ? it.kr.slice(0, 15) + '…' : it.kr) + '</button>'
    }).join('')
    var customLead = isCustom
      ? (function () {
          var nav = ''
          if (cur.ctx && cur.ctxList && cur.ctxList.items.length) {
            var ci = cur.ctxIdx || 0
            var itemsC = cur.ctxList.items
            var pv = ci > 0 ? itemsC[ci - 1] : null
            var nx = ci < itemsC.length - 1 ? itemsC[ci + 1] : null
            var mk = function (x, at) {
              return x ? '<button class="btn ghost small" data-nav="' + esc(decodeHref(x.kr, x.zh, cur.ctxList.label, { k: cur.ctx.k, id: cur.ctx.id, i: at })) + '">' : '<button class="btn ghost small" disabled aria-disabled="true">'
            }
            nav = '<div class="row wrap" style="margin-top:var(--sp-2)">' +
              mk(pv, ci - 1) + '← 上一句' + (pv ? '</button>' : '</button>') +
              '<span class="chip">' + (ci + 1) + ' / ' + itemsC.length + '</span>' +
              mk(nx, ci + 1) + '下一句 →' + (nx ? '</button>' : '</button>') +
              '</div>'
          }
          var srcChip = cur.ctxList ? cur.ctxList.label : cur.tag
          return '<div class="between wrap" style="margin-top:var(--sp-3)"><span class="chip">来源 · ' + esc(srcChip) + '</span><button class="btn ghost small" data-nav="phrases">去场景句</button></div>' + nav
        })()
      : ''

    var sentenceWords = tokens.map(function (t, i) {
      return '<button type="button" class="decode-word" data-action="decode-word" data-idx="' + i + '">' + esc(t.raw) + '</button>'
    }).join(' ')

    var wordList = tokens.map(function (t, i) {
      return '<li><button type="button" class="decode-wordchip" data-action="decode-word" data-idx="' + i + '">' +
        '<b class="korean">' + esc(t.raw) + '</b>' +
        '<span>' + (t.info ? esc(t.info.zh) + (t.info.exact === false ? ' · 原形 ' + esc(t.info.kr) : '') : '点一下查义') + '</span>' +
        '</button></li>'
    }).join('')

    var syllHtml = sylls.map(function (s) {
      if (s.none) return '<span class="decode-syll punct">' + esc(s.ch) + '</span>'
      var lCho = lmap[s.cho] || {}, lJung = lmap[s.jung] || {}, lJong = lmap[s.rep] || {}
      var choTxt = '初 · ' + (lCho.romanization || lCho.initial_sound || '')
      var jungTxt = '中 · ' + (lJung.romanization || lJung.medial_sound || '')
      var jongTxt = s.jong ? '终 · ' + (lJong.final_sound || lJong.romanization || '') : '无收音'
      var reading = (lCho.initial_sound || '') + (lJung.romanization || '') + (s.jong ? (lJong.final_sound || '') : '')
      return '<div class="decode-syll">' +
        '<div class="decode-syll-ch korean">' + esc(s.ch) + '</div>' +
        '<div class="decode-jamos">' +
          '<span class="decode-jamo cho"><b class="korean">' + esc(s.cho) + '</b><small>' + esc(choTxt) + '</small></span>' +
          '<span class="decode-jamo jung"><b class="korean">' + esc(s.jung) + '</b><small>' + esc(jungTxt) + '</small></span>' +
          '<span class="decode-jamo jong' + (s.jong ? '' : ' none') + '"><b class="korean">' + esc(s.jong || '—') + '</b><small>' + esc(jongTxt) + '</small></span>' +
          (s.jong && s.rep !== s.jong ? '<span class="decode-rep">收音代表音 ' + esc(s.rep) + '</span>' : '') +
        '</div>' +
        '<div class="decode-roman">≈ [' + esc(reading || '·') + ']</div>' +
      '</div>'
    }).join('')

    var dBack = decodeBackSpec(cur)
    return '<div class="page decode-page">' +
      pageHead({
        back: dBack.label,
        backTarget: dBack.backTarget || '',
        backHistory: !!dBack.backHistory,
        ignoreContext: true,
        eyebrow: 'Decode · 逐层拆读',
        title: '拆读',
        desc: '一句韩语拆四层：整句 → 词 → 音节 → 字母。点词查义，朗读时词会跟着声音亮起来。',
        right: ''
      }) +
      torDecodeTopHtml() +
      '<div class="scenechips is-scrollable">' + sceneChips + '</div>' +
      (isCustom ? '' : '<p class="small muted" style="margin:4px 0 4px">左右滑动选场景 · 共 ' + scenes.length + ' 个</p>' +
      '<div class="tor-tabs tor-tabs-wrap decode-sentences">' + sentenceChips + '</div>') +
      customLead +
      (isCustom ? '' : '<div class="between" style="margin-top:var(--sp-3)">' +
        '<span class="chip">第 ' + (cur.idx + 1) + ' / ' + scene.items.length + ' 句</span>' +
        '<span class="row"><button class="btn ghost small" data-action="decode-move" data-step="-1" aria-label="上一句">← 上一句</button>' +
        '<button class="btn ghost small" data-action="decode-move" data-step="1" aria-label="下一句">下一句 →</button></span>' +
      '</div>') +
      '<section class="soft decode-layer" data-layer="1" style="margin-top:var(--sp-3)">' +
        '<div class="eyebrow">① 整句 · 听声音跟着词走</div>' +
        '<div class="decode-sentence korean" id="decodeSentence">' + sentenceWords + '</div>' +
        '<div class="row wrap" style="margin-top:var(--sp-3)">' +
          '<button class="btn primary small" data-action="decode-play">▶ 整句朗读</button>' +
          '<span class="small muted">' + esc(item.zh) + '</span>' +
        '</div>' +
      '</section>' +
      '<section class="soft decode-layer" data-layer="2">' +
        '<div class="eyebrow">② 拆词 · 点词查义</div>' +
        '<ul class="decode-wordlist">' + wordList + '</ul>' +
        '<div class="decode-lookup" id="decodeLookup" aria-live="polite">点整句或列表里的词，这里显示释义、原形和发音。</div>' +
      '</section>' +
      '<section class="soft decode-layer" data-layer="3">' +
        '<div class="eyebrow">③ 拆音节 · 初 / 中 / 终</div>' +
        '<div class="decode-sylls">' + syllHtml + '</div>' +
        '<p class="small muted" style="margin-top:var(--sp-2)">每个韩文音节 = 初声辅音 + 中声元音 +（可选）收音辅音。收音只有 7 个代表音，写法与读音不同时上面会标出代表音。</p>' +
      '</section>' +
      '<section class="soft decode-layer" data-layer="4">' +
        '<div class="eyebrow">④ 带走</div>' +
        '<p class="small" style="margin:8px 0 0">再听一遍，试着看着拆好的音节把整句读完整；然后去「场景句」或「跟读」把声音录下来对比。</p>' +
        '<div class="row wrap" style="margin-top:var(--sp-3)">' +
          '<button class="btn primary small" data-action="decode-play">▶ 再听一遍</button>' +
          '<button class="btn ghost small" data-nav="speak">去跟读</button>' +
          '<button class="btn ghost small" data-nav="dictionary">去词典查词</button>' +
        '</div>' +
      '</section>' +
      torDecodeQuizHtml(cur, tokens, sylls) +
      '<div class="footer-note">拆读只在本机完成：词义来自内置词表、对话、阅读与例句，不做逐词机翻；查不到的词会提示按音节读。也可从场景句、句型例句、对话和手账句一键进入拆读。</div>' +
      '</div>'
  }

  function decodeClearHighlight() {
    if (decodeHighlightTimer) { clearInterval(decodeHighlightTimer); decodeHighlightTimer = null }
    Array.prototype.forEach.call(document.querySelectorAll('.decode-word.is-speaking'), function (el) { el.classList.remove('is-speaking') })
  }

  function setupDecode() {
    if (decodeObserver) { try { decodeObserver.disconnect() } catch (e) {} decodeObserver = null }
    var layers = document.querySelectorAll('.decode-layer')
    if (!layers.length) return
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce || typeof IntersectionObserver === 'undefined') {
      Array.prototype.forEach.call(layers, function (el) { el.classList.add('in') })
      return
    }
    decodeObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); decodeObserver.unobserve(en.target) }
      })
    }, { threshold: 0.12 })
    Array.prototype.forEach.call(layers, function (el) { decodeObserver.observe(el) })
    // 首屏第一层立刻显示
    layers[0].classList.add('in')
  }

  function wordbookHas(kr) {
    return (state.wordbook || []).some(function (w) { return w.kr === kr })
  }
  function wordbookStar(kr, zh, cls) {
    var has = wordbookHas(kr)
    return '<button class="icon-btn' + (cls ? ' ' + cls : '') + '" data-action="wordbook-add" data-kr="' + esc(kr) + '" data-zh="' + esc(zh || '') + '" aria-pressed="' + (has ? 'true' : 'false') + '" aria-label="' + (has ? '从生词本移除' : '收进生词本') + '">' + (has ? '★' : '☆') + '</button>'
  }
  function wordbookToggle(kr, zh) {
    kr = String(kr || '').trim()
    if (!kr) return false
    if (wordbookHas(kr)) {
      state.wordbook = state.wordbook.filter(function (w) { return w.kr !== kr })
      save()
      return false
    }
    state.wordbook = (state.wordbook || []).concat([{ kr: kr, zh: String(zh || ''), at: new Date().toISOString() }]).slice(-300)
    save()
    return true
  }

  function showDecodeLookup(idx) {
    var cur = decodeCurrent()
    if (!cur) return
    var tokens = decodeTokens(cur.item.kr)
    var t = tokens[idx]
    if (!t) return
    var box = document.getElementById('decodeLookup')
    if (!box) return
    Array.prototype.forEach.call(document.querySelectorAll('.decode-word.on, .decode-wordchip.on'), function (el) { el.classList.remove('on') })
    Array.prototype.forEach.call(document.querySelectorAll('[data-action="decode-word"][data-idx="' + idx + '"]'), function (el) { el.classList.add('on') })
    var info = t.info
    var sayKr = info && info.kr ? info.kr : t.core
    var hasWordAudio = !!(C.audioMap && C.audioMap[sayKr])
    var hasPhraseAudio = !!(C.audioMap && C.audioMap[cur.item.kr])
    box.innerHTML = '<div class="between"><div>' +
      '<b class="korean" style="font-size:22px">' + esc(t.raw) + '</b>' +
      (info
        ? '<div class="small muted">' + esc(info.zh) + (info.exact === false ? ' · 原形 ' + esc(info.kr) : '') + '</div>'
        : '<div class="small muted">词库里没收录这个词；先按音节拆开读，再整句听一遍。</div>') +
      '</div><span class="row">' +
      (hasWordAudio ? '<button class="play" data-say="' + esc(sayKr) + '" aria-label="播放这个词">♪</button>' : '') +
      (hasPhraseAudio ? '<button class="btn ghost small" data-action="decode-play">听整句</button>' : '') +
      '<button class="btn ghost small" data-action="wordbook-add" data-kr="' + esc(sayKr) + '" data-zh="' + esc(info ? info.zh : '') + '">' + (wordbookHas(sayKr) ? '★ 已在生词本' : '☆ 收进生词本') + '</button>' +
      '</span></div>' +
      '<div class="tiny muted" style="margin-top:6px">' + tokens.length + ' 个词 · 第 ' + (idx + 1) + ' 个</div>'
  }

  function decodePlay() {
    var cur = decodeCurrent()
    if (!cur) return
    var text = cur.item.kr
    decodeClearHighlight()
    var ok = speak(text, 'A', function () { decodeClearHighlight() })
    if (!ok) return
    var words = Array.prototype.slice.call(document.querySelectorAll('#decodeSentence .decode-word'))
    if (!words.length) return
    var weights = words.map(function (el) { return Math.max(1, jamoOf(el.textContent).length) })
    var total = weights.reduce(function (a, b) { return a + b }, 0)
    var start = Date.now()
    audioDuration((C.audioMap && C.audioMap[text]) || '').then(function (dur) {
      var ms = dur && dur > 0.4 ? dur * 1000 : Math.max(900, total * 240)
      function paint() {
        if (!document.getElementById('decodeSentence') || route().name !== 'decode') { decodeClearHighlight(); return }
        var ratio = Math.min(0.999, Math.max(0, (Date.now() - start) / ms))
        var acc = 0, active = 0
        for (var i = 0; i < weights.length; i++) {
          acc += weights[i] / total
          active = i
          if (ratio <= acc) break
        }
        for (var j = 0; j < words.length; j++) words[j].classList.toggle('is-speaking', j === active)
        if (Date.now() - start > ms + 180) decodeClearHighlight()
      }
      paint()
      if (decodeHighlightTimer) clearInterval(decodeHighlightTimer)
      decodeHighlightTimer = setInterval(paint, 60)
    })
  }

  /* ---------- 韩语打字：2-set 键盘 ---------- */
  var TYPING_ROWS = [
    [['ㅂ', 'q'], ['ㅈ', 'w'], ['ㄷ', 'e'], ['ㄱ', 'r'], ['ㅅ', 't']],
    [['ㅃ', 'Q'], ['ㅉ', 'W'], ['ㄸ', 'E'], ['ㄲ', 'R'], ['ㅆ', 'T']],
    [['ㅁ', 'a'], ['ㄴ', 's'], ['ㅇ', 'd'], ['ㄹ', 'f'], ['ㅎ', 'g']],
    [['ㅋ', 'z'], ['ㅌ', 'x'], ['ㅊ', 'c'], ['ㅍ', 'v']],
    [['ㅏ', 'k'], ['ㅓ', 'j'], ['ㅗ', 'h'], ['ㅜ', 'n'], ['ㅡ', 'm'], ['ㅣ', 'l']],
    [['ㅐ', 'o'], ['ㅔ', 'p'], ['ㅑ', 'i'], ['ㅕ', 'u'], ['ㅛ', 'y'], ['ㅠ', 'b'], ['ㅒ', 'O'], ['ㅖ', 'P']]
  ]
  var TYPING_KEYMAP = {}
  TYPING_ROWS.forEach(function (row) { row.forEach(function (k) { TYPING_KEYMAP[k[1]] = k[0] }) })
  var TYPING_VOWEL_JOIN = {
    'ㅗㅏ': 'ㅘ', 'ㅗㅐ': 'ㅙ', 'ㅗㅣ': 'ㅚ', 'ㅜㅓ': 'ㅝ', 'ㅜㅔ': 'ㅞ', 'ㅜㅣ': 'ㅟ', 'ㅡㅣ': 'ㅢ'
  }
  var TYPING_JONG_SPLIT = {
    'ㄳ': ['ㄱ', 'ㅅ'], 'ㄵ': ['ㄴ', 'ㅈ'], 'ㄶ': ['ㄴ', 'ㅎ'], 'ㄺ': ['ㄹ', 'ㄱ'], 'ㄻ': ['ㄹ', 'ㅁ'],
    'ㄼ': ['ㄹ', 'ㅂ'], 'ㄽ': ['ㄹ', 'ㅅ'], 'ㄾ': ['ㄹ', 'ㅌ'], 'ㄿ': ['ㄹ', 'ㅍ'], 'ㅀ': ['ㄹ', 'ㅎ'], 'ㅄ': ['ㅂ', 'ㅅ']
  }
  var TYPING_JONG_JOIN = {
    'ㄱㅅ': 'ㄳ', 'ㄴㅈ': 'ㄵ', 'ㄴㅎ': 'ㄶ', 'ㄹㄱ': 'ㄺ', 'ㄹㅁ': 'ㄻ',
    'ㄹㅂ': 'ㄼ', 'ㄹㅅ': 'ㄽ', 'ㄹㅌ': 'ㄾ', 'ㄹㅍ': 'ㄿ', 'ㄹㅎ': 'ㅀ', 'ㅂㅅ': 'ㅄ'
  }
  var TYPING_DOUBLE = { 'ㄱ': 'ㄲ', 'ㄷ': 'ㄸ', 'ㅂ': 'ㅃ', 'ㅅ': 'ㅆ', 'ㅈ': 'ㅉ' }
  var typingRun = null
  var typingTimer = null

  function typingPool() {
    return ((C.vocab && C.vocab.words) || []).filter(function (w) {
      return w && w.kr && C.audioMap && C.audioMap[w.kr] && /^[가-힣]{2,4}$/.test(w.kr)
    })
  }

  function typingCompose(keys) {
    var out = '', cho = -1, jung = -1, jong = -1
    function flush() {
      if (cho >= 0 && jung >= 0) out += composeSyllable(JAMO_CHO[cho], JAMO_JUNG[jung], jong >= 0 ? JAMO_JONG[jong] : '')
      else if (cho >= 0) out += JAMO_CHO[cho]
      cho = -1; jung = -1; jong = -1
    }
    for (var i = 0; i < keys.length; i++) {
      var j = keys[i]
      var ci = JAMO_CHO.indexOf(j)
      var vi = JAMO_JUNG.indexOf(j)
      if (ci >= 0) {
        if (cho < 0) { cho = ci }
        else if (jung < 0) {
          var dbl = TYPING_DOUBLE[JAMO_CHO[cho]]
          if (dbl && dbl === j) cho = ci
          else { flush(); cho = ci }
        } else if (jong < 0 && JAMO_JONG.indexOf(j) >= 0) { jong = JAMO_JONG.indexOf(j) }
        else if (jong >= 0 && TYPING_JONG_JOIN[JAMO_JONG[jong] + j]) { jong = JAMO_JONG.indexOf(TYPING_JONG_JOIN[JAMO_JONG[jong] + j]) }
        else { flush(); cho = ci }
      } else if (vi >= 0) {
        if (cho >= 0 && jung < 0) { jung = vi }
        else if (cho >= 0 && jung >= 0 && jong < 0) {
          var joined = TYPING_VOWEL_JOIN[JAMO_JUNG[jung] + j]
          if (joined) jung = JAMO_JUNG.indexOf(joined)
          else { flush(); cho = JAMO_CHO.indexOf('ㅇ'); jung = vi }
        } else if (jong >= 0) {
          var curJong = JAMO_JONG[jong]
          var pair = TYPING_JONG_SPLIT[curJong]
          var moveCho = pair ? pair[1] : curJong
          jong = pair ? JAMO_JONG.indexOf(pair[0]) : -1
          flush()
          cho = JAMO_CHO.indexOf(moveCho)
          if (cho < 0) cho = JAMO_CHO.indexOf('ㅇ')
          jung = vi
        } else { cho = JAMO_CHO.indexOf('ㅇ'); jung = vi }
      }
    }
    flush()
    return out
  }

  /* 0.25.0 通用韩语屏幕键盘：写作 / 手账 / 句子听写共用一套 2-set 键位，直接把拼好的韩文写进当前输入框 */
  var HKB_FIELDS = { writingInput: 1, journalNote: 1, dictationInput: 1 }
  var hkbTargetId = ''
  var hkbOpenId = ''
  var hkbKeys = []
  var hkbBase = ''
  var hkbInternal = false
  var hkbTimer = null
  function hkbRowsHtml() {
    return TYPING_ROWS.map(function (row) {
      return '<div class="typing-kb-row">' + row.map(function (k) {
        return '<button type="button" class="typing-key korean" data-action="hkb-key" data-jamo="' + esc(k[0]) + '"><b>' + esc(k[0]) + '</b><small>' + esc(k[1]) + '</small></button>'
      }).join('') + '</div>'
    }).join('')
  }
  function hkbHtml(forId) {
    return '<div class="h30-kbd" id="hkbPanel-' + esc(forId) + '" data-for="' + esc(forId) + '"' + (hkbOpenId === forId ? '' : ' hidden') + ' onmousedown="return false" role="group" aria-label="韩语屏幕键盘">' +
      '<div class="h30-kbd-head"><span class="tiny muted">2-set 韩语键盘 · 点键帽输入</span><button type="button" class="btn ghost small" data-action="hkb-hide">收起</button></div>' +
      hkbRowsHtml() +
      '<div class="typing-kb-row typing-kb-tools">' +
        '<button type="button" class="typing-tool" data-action="hkb-space">空格</button>' +
        '<button type="button" class="typing-tool" data-action="hkb-back">⌫ 退格</button>' +
      '</div>' +
    '</div>'
  }
  function hkbCommit() {
    var el = hkbTargetId ? document.getElementById(hkbTargetId) : null
    if (el) hkbBase = el.value
    hkbKeys = []
  }
  function hkbSyncUi() {
    Array.prototype.forEach.call(document.querySelectorAll('.h30-kbd'), function (p) { p.hidden = p.dataset.for !== hkbOpenId })
    Array.prototype.forEach.call(document.querySelectorAll('[data-action="hkb-toggle"]'), function (b) {
      b.setAttribute('aria-expanded', b.dataset.for === hkbOpenId ? 'true' : 'false')
      b.setAttribute('aria-controls', 'hkbPanel-' + b.dataset.for)
    })
  }
  function hkbOpenFor(id) {
    if (!HKB_FIELDS[id]) return
    if (hkbTargetId && hkbTargetId !== id) hkbCommit()
    var el = document.getElementById(id)
    if (!el) return
    if (hkbTargetId !== id) {
      hkbTargetId = id
      hkbBase = el.value
      hkbKeys = []
    }
    hkbOpenId = id
    hkbSyncUi()
  }
  function hkbCloseFor(id) {
    hkbCommit()
    if (!id || hkbOpenId === id) hkbOpenId = ''
    hkbSyncUi()
  }
  function hkbFind() {
    var el = hkbTargetId ? document.getElementById(hkbTargetId) : null
    if (el) return el
    var panel = document.querySelector('.h30-kbd:not([hidden])')
    if (!panel) return null
    hkbTargetId = panel.dataset.for
    el = document.getElementById(hkbTargetId)
    if (el) { hkbBase = el.value; hkbKeys = [] }
    return el
  }
  function hkbApply() {
    var el = hkbFind()
    if (!el) return
    el.value = hkbBase + typingCompose(hkbKeys)
    try { el.setSelectionRange(el.value.length, el.value.length) } catch (e) {}
    hkbInternal = true
    el.dispatchEvent(new Event('input', { bubbles: true }))
    hkbInternal = false
  }
  function hkbKey(jamo) {
    var el = hkbFind()
    if (!el) return
    hkbKeys.push(jamo)
    hkbApply()
  }
  function hkbSpace() {
    var el = hkbFind()
    if (!el) return
    hkbBase = hkbBase + typingCompose(hkbKeys) + ' '
    hkbKeys = []
    hkbApply()
  }
  function hkbBack() {
    var el = hkbFind()
    if (!el) return
    if (hkbKeys.length) {
      hkbKeys.pop()
      hkbApply()
      return
    }
    var chars = Array.from(hkbBase)
    if (chars.length) chars.pop()
    hkbBase = chars.join('')
    hkbApply()
  }

  function startTypingRun() {
    if (typingTimer) { clearTimeout(typingTimer); typingTimer = null }
    var pool = typingPool()
    if (!pool.length) { toast('词库为空'); return }
    var passed = state.typing.passed || {}
    var fresh = shuffle(pool.filter(function (w) { return !passed[w.kr] }))
    var review = shuffle(pool.filter(function (w) { return !!passed[w.kr] }))
    var items = fresh.concat(review).slice(0, 10)
    typingRun = { items: items, idx: 0, keys: [], done: false, feedback: null, wrongFlag: false, startedAt: Date.now(), results: [] }
    render(true)
  }

  function typingNext() {
    if (typingTimer) { clearTimeout(typingTimer); typingTimer = null }
    if (!typingRun) return
    var run = typingRun
    run.idx++
    run.keys = []
    run.feedback = null
    run.wrongFlag = false
    if (run.idx >= run.items.length) {
      run.done = true
      var results = run.results || []
      var correct = results.filter(function (r) { return r.ok && r.firstTry }).length
      var total = run.items.length
      var seconds = Math.max(1, Math.round((Date.now() - run.startedAt) / 1000))
      var summary = { at: new Date().toISOString(), total: total, correct: correct, accuracy: total ? Math.round(correct / total * 100) : 0, seconds: seconds }
      state.typing.runs = (state.typing.runs || []).concat([summary]).slice(-12)
      state.typing.last = summary
      save()
      render(true)
      return
    }
    render()
  }

  function typingEvaluate() {
    if (!typingRun || typingRun.done || typingRun.feedback === 'ok') return
    var item = typingRun.items[typingRun.idx]
    var input = typingCompose(typingRun.keys)
    if (input === item.kr) {
      var firstTry = !typingRun.wrongFlag
      typingRun.results.push({ kr: item.kr, ok: true, firstTry: firstTry })
      state.typing.passed[item.kr] = (Number(state.typing.passed[item.kr]) || 0) + 1
      typingRun.feedback = 'ok'
      save()
      var runRef = typingRun
      if (typingTimer) clearTimeout(typingTimer)
      typingTimer = setTimeout(function () { typingTimer = null; if (typingRun === runRef && runRef.feedback === 'ok') typingNext() }, 650)
      render()
    } else {
      typingRun.wrongFlag = true
      typingRun.feedback = 'bad'
      render()
    }
  }

  function typingKey(jamo) {
    if (!typingRun || typingRun.done || typingRun.feedback === 'ok') return
    typingRun.keys.push(jamo)
    var item = typingRun.items[typingRun.idx]
    var input = typingCompose(typingRun.keys)
    if (input.length >= item.kr.length) typingEvaluate()
    else { typingRun.feedback = null; render() }
  }

  function typingBack() {
    if (!typingRun || typingRun.done || typingRun.feedback === 'ok') return
    if (!typingRun.keys.length) return
    typingRun.keys.pop()
    typingRun.feedback = null
    render()
  }

  function typingView() {
    var pool = typingPool()
    if (!typingRun || typingRun.done) {
      var done = typingRun && typingRun.done ? typingRun : null
      var last = state.typing.last
      var results = done ? (done.results || []) : []
      var correct = results.filter(function (r) { return r.ok && r.firstTry }).length
      var weakList = results.filter(function (r) { return r.ok && !r.firstTry }).map(function (r) { return r.kr }).join(' / ')
      var passCount = Object.keys(state.typing.passed || {}).length
      var head = done
        ? pageHead({ back: '打字练习', eyebrow: 'Typing · Result', title: (done.items.length ? Math.round(correct / done.items.length * 100) : 0) + '% 一次打对', desc: '这一轮 ' + correct + ' / ' + done.items.length + ' 个词一次打对；用时 ' + Math.max(1, Math.round((Date.now() - done.startedAt) / 1000)) + ' 秒（估算）。' })
        : pageHead({ back: '今日', eyebrow: 'Typing · 2-set', title: '韩语打字', desc: '按 2-set 键盘把听到/看到的韩语单词打出来；同一键位和电脑韩文输入法一致。' })
      return '<div class="page typing-page">' + head +
        '<section class="soft typing-intro">' +
          '<div class="statgrid">' +
            '<div class="stat"><div class="n">' + pool.length + '</div><div class="k">可打词库</div></div>' +
            '<div class="stat"><div class="n">' + passCount + '</div><div class="k">已打对过的词</div></div>' +
            '<div class="stat"><div class="n">' + (last ? last.accuracy + '%' : '—') + '</div><div class="k">最近一次</div></div>' +
          '</div>' +
          (done ? '<p class="small" style="margin-top:var(--sp-3)">' + (weakList ? '不是一次打对的词：<b class="korean">' + esc(weakList) + '</b>' : '全部一次打对，漂亮。') + '</p>' : '') +
          '<div class="typing-layout">' +
            '<div><b>辅音</b><span>ㅂ=q ㅈ=w ㄷ=e ㄱ=r ㅅ=t</span><span>ㅁ=a ㄴ=s ㅇ=d ㄹ=f ㅎ=g</span><span>ㅋ=z ㅌ=x ㅊ=c ㅍ=v</span><span>紧音：Shift 或连按两次（ㄱㄱ=ㄲ）</span></div>' +
            '<div><b>元音</b><span>ㅏ=k ㅓ=j ㅗ=h ㅜ=n ㅡ=m ㅣ=l</span><span>ㅐ=o ㅔ=p ㅑ=i ㅕ=u ㅛ=y ㅠ=b</span><span>复合元音按顺序连按：ㅗ+ㅐ=ㅙ，ㅜ+ㅓ=ㅝ</span></div>' +
          '</div>' +
          '<div class="row wrap" style="margin-top:var(--sp-4)">' +
            '<button class="btn primary" data-action="typing-start">开始打字 · 10 词</button>' +
            '<button class="btn ghost" data-nav="today">回今日</button>' +
          '</div>' +
          '<p class="tiny muted" style="margin-top:var(--sp-3)">也可以用电脑键盘直接打：字母键按 2-set 映射；退格删一个字母笔画，回车检查。</p>' +
        '</section>' +
        '<div class="footer-note">只练拼写键位，不联网、不记录击键内容；打对的词会记在本机进度里。</div>' +
        '</div>'
    }
    var run = typingRun
    var item = run.items[run.idx]
    var input = typingCompose(run.keys)
    var targetChars = item.kr.split('')
    var targetHtml = targetChars.map(function (ch, i) {
      var cls = i < input.length ? (input[i] === ch ? 'ok' : 'bad') : 'pending'
      if (run.feedback === 'ok') cls = 'ok'
      return '<span class="typing-ch ' + cls + '">' + esc(ch) + '</span>'
    }).join('')
    var doneCount = run.results.filter(function (r) { return r.ok && r.firstTry }).length
    var kbRows = TYPING_ROWS.map(function (row) {
      return '<div class="typing-kb-row">' + row.map(function (k) {
        return '<button type="button" class="typing-key korean" data-action="typing-key" data-jamo="' + k[0] + '"><b>' + k[0] + '</b><small>' + k[1] + '</small></button>'
      }).join('') + '</div>'
    }).join('')
    return '<div class="page typing-page">' +
      pageHead({
        back: '打字练习',
        eyebrow: 'Typing · ' + (run.idx + 1) + ' / ' + run.items.length,
        title: '韩语打字',
        desc: '按提示把单词打出来。一次打对计入正确率；打错可以退格重来。',
        right: '<span class="chip">一次打对 ' + doneCount + '</span>'
      }) +
      '<section class="soft typing-card">' +
        '<div class="between"><span class="tiny muted">第 ' + (run.idx + 1) + ' / ' + run.items.length + ' 词 · ' + item.kr.length + ' 个音节</span>' +
          '<button class="play" data-say="' + esc(item.kr) + '" aria-label="听单词发音">♪</button></div>' +
        '<div class="typing-zh">' + esc(item.zh) + '</div>' +
        '<div class="typing-target korean" aria-label="目标单词">' + targetHtml + '</div>' +
        '<div class="typing-input-line"><span class="tiny muted">你打的</span><span class="typing-typed korean">' + (input ? esc(input) : '—') + '</span></div>' +
        (run.feedback === 'ok' ? '<div class="practice-box feedback ok" style="margin-top:var(--sp-2)"><b>✓ 正确</b> 下一词马上来…</div>' : '') +
        (run.feedback === 'bad' ? '<div class="practice-box feedback bad" style="margin-top:var(--sp-2)"><b>✗ 还不对</b> 对照目标，退格改一改再试。</div>' : '') +
      '</section>' +
      '<section class="typing-pad" aria-label="2-set 韩文键盘">' + kbRows +
        '<div class="typing-kb-row typing-kb-tools">' +
          '<button type="button" class="typing-tool" data-action="typing-back">⌫ 退格</button>' +
          '<button type="button" class="typing-tool" data-action="typing-submit">检查 / 下一词</button>' +
          '<button type="button" class="typing-tool ghost" data-action="typing-skip">跳过这个词</button>' +
        '</div>' +
      '</section>' +
      '<div class="footer-note">键帽下方小字是对应电脑键位；复合元音（ㅘ ㅙ ㅚ ㅝ ㅞ ㅟ ㅢ）与双收音按顺序连按即可。Esc 退出。</div>' +
      '</div>'
  }

  /* ============================================================
     0.35.0 对照兔莉韩语补齐：新手村 / 语法练习室 / 输出练习室 /
     主题词包与词典 / 分级阅读 / 每日电台 / 短剧 / 打字闯关 / 二周目
     ============================================================ */
  var TOR_UI = {
    villageLesson: '', villageAns: null, listenRun: null, listenBestPick: null,
    glabChapter: '', glabPattern: '', glabRun: null,
    studioMode: 'translate', translateIdx: 0, translateDraft: '', translateResult: null,
    imitateIdx: 0, imitateDraft: '', topicIdx: 0, topicDraft: '', oralIdx: 0, oralReveal: {},
    retellIdx: 0, retellReveal: {},
    packMode: 'learn', flashIdx: 0, flashReveal: false, packSpell: null, packQuiz: null,
    wbSpell: null, exprCat: 'idioms', photoData: '', photoKr: '', photoZh: '',
    dictQuery: '', dictInitial: '', dictTheme: '', dictOpen: '',
    readTab: 'graded', readWordsFor: '', readWord: null,
    radioDate: '', radioLevel: '', radioBlind: true, radioZh: false,
    day90Day: 0, call: null, callPick: null,
    typeRun: null, arcade: null, challenge: null, decodeQuizPick: null
  }

  function torData() { return C.tori && typeof C.tori === 'object' ? C.tori : {} }
  function torObj(x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {} }
  function torArr(x) { return Array.isArray(x) ? x : [] }
  function torNorm(s) {
    return String(s || '').toLowerCase().replace(/[\s.,!?~"'“”‘’()\[\]{}:;·…\-]/g, '')
  }
  function torEsc(s) { return esc(String(s == null ? '' : s)) }

  function torPractice(kind, n) {
    var d = dateKey()
    if (!state.studio.log) state.studio.log = []
    var arr = state.studio.log, found = null
    for (var i = arr.length - 1; i >= 0; i--) {
      if (arr[i] && arr[i].d === d && arr[i].kind === kind) { found = arr[i]; break }
    }
    if (found) found.n = (Number(found.n) || 0) + (n || 1)
    else arr.push({ d: d, kind: kind, n: n || 1 })
    if (arr.length > 120) arr.splice(0, arr.length - 120)
    save()
  }

  function torDateOffset(offset) {
    var dt = new Date()
    dt.setHours(12, 0, 0, 0)
    dt.setDate(dt.getDate() + offset)
    var m = dt.getMonth() + 1, d = dt.getDate()
    return dt.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d
  }

  function torDashboard() {
    var last7 = 0, i, d, log = state.studio.log || []
    var days = {}
    for (i = 0; i < 7; i++) days[torDateOffset(-i)] = true
    log.forEach(function (x) { if (x && days[x.d]) last7 += Number(x.n) || 0 })
    Object.keys(days).forEach(function (k) {
      var lg = state.log[k]
      if (lg && Number(lg.n)) last7 += Number(lg.n)
    })
    var streak = 0, started = false
    for (i = 0; i < 60; i++) {
      var dd = torDateOffset(-i)
      var has = !!(state.log[dd] && Number(state.log[dd].n) > 0) || !!(state.reviewLog[dd] && state.reviewLog[dd].length) ||
        log.some(function (x) { return x && x.d === dd }) ||
        !!(state.journal.notes && state.journal.notes[dd])
      if (!has && i === 0 && !started) continue
      if (!has) break
      started = true
      streak++
    }
    var dictAcc = null
    var runs = state.drills.runs || []
    for (i = runs.length - 1; i >= 0; i--) {
      var r = runs[i]
      if (!r) continue
      if (String(r.mode || r.kind || '').indexOf('dictation') >= 0) {
        if (typeof r.accuracy === 'number') dictAcc = r.accuracy
        else if (r.total) dictAcc = Math.round((Number(r.correct) || 0) / r.total * 100)
        if (dictAcc != null) break
      }
    }
    if (dictAcc == null && state.drills.last) {
      Object.keys(state.drills.last).forEach(function (k) {
        var x = state.drills.last[k]
        if (dictAcc == null && x && String(k).indexOf('dictation') >= 0 && typeof x.accuracy === 'number') dictAcc = x.accuracy
      })
    }
    var typeBest = 0
    ;(state.typing.runs || []).forEach(function (r) {
      if (r && r.seconds && r.total) {
        var cpm = Math.round(Number(r.total) * 2 / Math.max(1, r.seconds) * 60)
        if (cpm > typeBest) typeBest = cpm
      }
    })
    ;(state.studio.typeRuns || []).forEach(function (r) {
      if (r && Number(r.cpm) > typeBest) typeBest = Number(r.cpm)
    })
    var writing = 0
    Object.keys(state.studio.topics || {}).forEach(function (k) {
      var x = state.studio.topics[k]
      if (x) writing += Number(x.chars) || 0
    })
    Object.keys(state.studio.imitate || {}).forEach(function (k) {
      var x = state.studio.imitate[k]
      if (x) writing += Number(x.chars) || 0
    })
    return { last7: last7, streak: streak, dictAcc: dictAcc, typeBest: typeBest, writing: writing }
  }

  function torGuide(title, desc, steps, navLabel, nav) {
    return '<details class="soft tor-guide"><summary>使用指南 · ' + torEsc(title) + '</summary>' +
      '<p class="small muted" style="margin:var(--sp-2) 0 0">' + torEsc(desc) + '</p>' +
      '<ol class="small tor-guide-steps">' + (steps || []).map(function (s) { return '<li>' + torEsc(s) + '</li>' }).join('') + '</ol>' +
      (nav ? '<button type="button" class="btn ghost small" data-nav="' + torEsc(nav) + '">' + torEsc(navLabel || '开始') + ' →</button>' : '') +
      '</details>'
  }

  /* ---------- 40 音新手村 + 听辨专项 ---------- */
  function torListenModes() {
    return [
      { id: 'vowel', title: '听音选元音', desc: '10 个元音听音辨认' },
      { id: 'syllable', title: '音节听辨', desc: '最小对立词辨音' },
      { id: 'final', title: '收音听辨', desc: '词 → 7 类代表音' },
      { id: 'double', title: '双收音', desc: '双收音词听音选读音' },
      { id: 'rule', title: '音变练习', desc: '音变例词听音选写法' },
      { id: 'mixed', title: '混合听辨', desc: '五类混合抽 10 题' }
    ]
  }
  function torOptions(answer, pool, n) {
    var opts = [answer], sh = shuffle(pool.filter(function (x) { return x !== answer }))
    for (var i = 0; i < sh.length && opts.length < (n || 4); i++) opts.push(sh[i])
    return shuffle(opts)
  }
  function torBuildListen(mode, groupId) {
    var items = [], v = torData().village || {}
    var letters = C.letters || []
    var vowels = letters.filter(function (l) { return l.kind === 'vowel' }).map(function (l) { return l.id })
    var pairs = ((C.phonology && C.phonology.minimalPairs) || [])
    var finalWords = ((C.phonology && C.phonology.finalWords) || [])
    var finalLabels = ((C.phonology && C.phonology.finalSounds) || []).map(function (f) { return f.sound })
    var phono = PHONO_ITEMS || []
    function buildOne(m) {
      if (m === 'vowel') {
        return shuffle(vowels).slice(0, 10).map(function (vid) {
          return { tag: '听音选元音', say: vid, answer: vid, options: torOptions(vid, vowels, 4), zh: '', hint: '先听再选字母' }
        })
      }
      if (m === 'syllable') {
        var allkr = []
        pairs.forEach(function (p) { allkr.push(p.a.kr, p.b.kr) })
        return shuffle(pairs).slice(0, 10).map(function (p) {
          var pick = Math.random() < 0.5 ? p.a : p.b
          var other = pick === p.a ? p.b : p.a
          var opts = [pick.kr, other.kr], extra = shuffle(allkr.filter(function (x) { return x !== pick.kr && x !== other.kr }))
          for (var i = 0; i < extra.length && opts.length < 4; i++) opts.push(extra[i])
          return { tag: '音节听辨', say: pick.kr, answer: pick.kr, options: shuffle(opts), zh: pick.zh, hint: '听音选写法' }
        })
      }
      if (m === 'final') {
        return shuffle(finalWords).slice(0, 10).map(function (f) {
          return { tag: '收音听辨', say: f.kr, answer: f.final, options: shuffle(finalLabels.slice()), zh: f.zh, hint: '选出收音代表音' }
        })
      }
      if (m === 'double') {
        return shuffle(v.doubleFinal || []).slice(0, 8).map(function (f) {
          return { tag: '双收音', say: f.kr, answer: f.pronounced, options: shuffle((f.options || []).slice()), zh: f.zh, hint: '听音选实际读音' }
        })
      }
      if (m === 'rule') {
        return shuffle(phono).slice(0, 10).map(function (q) {
          var pool = phono.map(function (x) { return x.written })
          return { tag: '音变练习', say: q.written, answer: q.written, options: torOptions(q.written, pool, 4), zh: q.zh, hint: '听实际读音，选写法' }
        })
      }
      return []
    }
    if (mode === 'mixed') {
      ['vowel', 'syllable', 'final', 'double', 'rule'].forEach(function (m) {
        items = items.concat(buildOne(m).slice(0, 2))
      })
      items = shuffle(items).slice(0, 10)
    } else if (mode === 'confusion') {
      var g = (v.confusion || []).filter(function (x) { return x.id === groupId })[0]
      if (g) {
        var pool = g.items.map(function (it) { return it.kr })
        items = shuffle(g.items.map(function (it) {
          return { tag: g.title, say: it.kr, answer: it.kr, options: torOptions(it.kr, pool, 4), zh: it.zh, hint: '听音选词' }
        }))
      }
    } else {
      items = buildOne(mode)
    }
    return items
  }
  function torVillageStartListen(mode, groupId) {
    var items = torBuildListen(mode, groupId || '')
    if (!items.length) { toast('这一组暂时没有题目'); return }
    TOR_UI.listenRun = { mode: mode, groupId: groupId || '', items: items, idx: 0, picked: null, ok: null, marks: [], done: false }
    render()
  }
  function torVillageAnswer(lessonId, qi, choice) {
    var lessons = torArr((torData().village || {}).lessons)
    var l = lessons.filter(function (x) { return x.id === lessonId })[0]
    if (!l) return
    var q = l.quiz[qi]
    if (!q) return
    var ok = choice === q.answer
    TOR_UI.villageAns = { lesson: lessonId, qi: qi, choice: choice, ok: ok }
    if (ok) {
      var rec = state.village.lessons[lessonId] && typeof state.village.lessons[lessonId] === 'object' ? state.village.lessons[lessonId] : { correct: {} }
      if (!rec.correct) rec.correct = {}
      rec.correct[String(qi)] = true
      rec.at = new Date().toISOString()
      state.village.lessons[lessonId] = rec
      if (Object.keys(rec.correct).length >= l.quiz.length) {
        state.village.last = { lesson: lessonId, at: rec.at }
        torPractice('village', 1)
      }
      save()
    }
    render()
  }
  function torVillageListenAnswer(choice) {
    var run = TOR_UI.listenRun
    if (!run || run.done || run.picked != null) return
    var q = run.items[run.idx]
    run.picked = choice
    run.ok = choice === q.answer
    run.marks.push({ ok: run.ok, answer: q.answer, choice: choice, say: q.say, tag: q.tag })
    if (!run.ok) {
      try { recordMistake('listen-' + run.mode, { id: q.say, target: q.say, prompt: q.tag, answer: q.answer, choice: choice, zh: q.zh || '', audio: q.say }, choice) } catch (e) {}
    }
    render()
  }
  function torVillageListenNext() {
    var run = TOR_UI.listenRun
    if (!run || run.picked == null || run.done) return
    run.idx++
    run.picked = null
    run.ok = null
    if (run.idx >= run.items.length) {
      run.done = true
      var correct = run.marks.filter(function (m) { return m.ok }).length
      var result = { at: new Date().toISOString(), mode: run.mode, groupId: run.groupId || '', total: run.marks.length, correct: correct, accuracy: run.marks.length ? Math.round(correct / run.marks.length * 100) : 0 }
      state.village.listenLog = (state.village.listenLog || []).concat([result]).slice(-12)
      var key = run.mode + (run.groupId ? ':' + run.groupId : '')
      var best = state.village.listenBest[key] || 0
      state.village.listenBest[key] = Math.max(best, result.accuracy)
      state.village.last = result
      torPractice('listen', 1)
      save()
    }
    render()
  }

  function villageView(lessonParam) {
    var v = torData().village || {}
    var lessons = torArr(v.lessons)
    var confusion = torArr(v.confusion)
    var run = TOR_UI.listenRun
    if (run) {
      if (run.done) {
        var r = run.marks
        var correct = r.filter(function (m) { return m.ok }).length
        var acc = r.length ? Math.round(correct / r.length * 100) : 0
        var errRows = r.filter(function (m) { return !m.ok }).map(function (m) {
          return '<div class="phono-error"><span class="k korean">' + torEsc(m.say) + '</span><span>应选 <b class="korean">' + torEsc(m.answer) + '</b> · 你选 ' + torEsc(m.choice) + '</span><span class="tiny muted">' + torEsc(m.tag) + '</span></div>'
        }).join('')
        return '<div class="page">' + pageHead({ back: '40 音新手村', eyebrow: 'Village · 听辨结果', title: acc + '% 正确', desc: '本轮 ' + correct + ' / ' + r.length + ' 题选对；错题会列出应选与你的选择。' }) +
          '<section class="soft"><h2>错题</h2>' + (errRows || '<p class="small muted" style="margin-top:var(--sp-2)">全对，听得很准。</p>') + '</section>' +
          '<div class="row wrap" style="margin-top:var(--sp-3)"><button class="btn primary" data-action="tor-listen-restart">再测一遍</button><button class="btn ghost" data-action="tor-listen-close">回新手村</button></div></div>'
      }
      var q = run.items[run.idx]
      var pct = Math.round(run.idx / run.items.length * 100)
      var answered = run.picked != null
      return '<div class="page">' +
        pageHead({ back: '40 音新手村', eyebrow: 'Village · ' + torEsc(q.tag), title: q.tag, desc: q.hint || '先听再看选项；选完立即判分。' }) +
        '<div class="sessionbar"><span>' + (run.idx + 1) + ' / ' + run.items.length + '</span><div class="bar"><i style="width:' + fillWidth(pct) + '%"></i></div><span>' + torEsc(q.tag) + '</span></div>' +
        '<section class="card flash"><div class="meta"><span class="chip">' + torEsc(q.tag) + '</span><span class="tiny muted">' + torEsc(q.hint || '') + '</span></div>' +
          '<div class="front listenfront"><button class="listenbtn" data-say="' + torEsc(q.say) + '" aria-label="再听一遍">♪</button>' +
          '<div class="hint">先听声音，再选答案' + (q.zh ? ' · ' + torEsc(q.zh) : '') + '</div></div>' +
          '<div class="phono-options">' + q.options.map(function (opt) {
            var cls = 'btn ghost'
            if (answered) {
              if (opt === q.answer) cls += ' ok'
              else if (opt === run.picked) cls += ' bad'
            }
            return '<button type="button" class="' + cls + ' korean" data-action="tor-listen-answer" data-choice="' + torEsc(opt) + '"' + (answered ? ' disabled' : '') + '>' + torEsc(opt) + '</button>'
          }).join('') + '</div>' +
          (answered ? '<div class="practice-box feedback ' + (run.ok ? 'ok' : 'bad') + '" style="margin-top:var(--sp-3)"><b>' + (run.ok ? '✓ 正确' : '✗ 再听一次') + '</b> 正确答案：<span class="korean">' + torEsc(q.answer) + '</span>' +
            '<div style="margin-top:var(--sp-2)"><button type="button" class="btn primary small" data-action="tor-listen-next">' + (run.idx >= run.items.length - 1 ? '看结果 →' : '下一题 →') + '</button></div></div>' : '') +
        '</section></div>'
    }
    var activeId = lessonParam && lessons.some(function (l) { return l.id === lessonParam }) ? lessonParam : (TOR_UI.villageLesson || (lessons[0] && lessons[0].id))
    var active = lessons.filter(function (l) { return l.id === activeId })[0] || lessons[0]
    if (TOR_UI.villageLesson !== activeId) TOR_UI.villageLesson = activeId
    var doneCount = lessons.filter(function (l) {
      var rec = state.village.lessons[l.id]
      return rec && rec.correct && Object.keys(rec.correct).length >= l.quiz.length
    }).length
    var activeRec = state.village.lessons[active.id] && state.village.lessons[active.id].correct || {}
    var ans = TOR_UI.villageAns && TOR_UI.villageAns.lesson === active.id ? TOR_UI.villageAns : null
    var lessonHtml = '<section class="soft tor-card">' +
      '<div class="between"><div><div class="eyebrow">第 ' + active.day + ' 课 · ' + torEsc(active.focus) + '</div><h2 style="margin-top:var(--sp-1)">' + torEsc(active.title) + '</h2></div><span class="chip">' + (Object.keys(activeRec).length >= active.quiz.length ? '已通关' : '进行中') + '</span></div>' +
      '<p class="small" style="margin:var(--sp-2) 0 0">' + torEsc(active.tip) + '</p>' +
      '<div class="example-chips">' + torArr(active.letters).map(function (ch) {
        return '<button type="button" class="chip korean" data-letter-audio="' + torEsc(ch) + '" data-voice="A">' + torEsc(ch) + ' ♪</button>'
      }).join('') + '</div>' +
      '<div class="formula"><b>今天怎么练：</b>' + torEsc(active.drill) + '</div>' +
      '<h3 style="margin-top:var(--sp-4)">本课听辨 · ' + active.quiz.length + ' 题</h3>' +
      '<div class="tor-quiz-list">' + active.quiz.map(function (q, qi) {
        var chosen = ans && ans.qi === qi ? ans.choice : null
        var qok = ans && ans.qi === qi ? ans.ok : null
        var solved = !!activeRec[String(qi)]
        return '<div class="tor-quiz-item">' +
          '<div class="between"><button type="button" class="btn ghost small" data-say="' + torEsc(q.say) + '">♪ 听第 ' + (qi + 1) + ' 题</button>' +
          '<span class="tiny muted">' + (solved ? '✓ 已答对' : torEsc(q.zh || '')) + '</span></div>' +
          '<div class="row wrap" style="margin-top:var(--sp-2)">' + q.options.map(function (opt) {
            var cls = 'chip' + (chosen === opt ? (qok ? ' on' : ' wrong') : '')
            return '<button type="button" class="' + cls + ' korean" data-action="tor-village-answer" data-lesson="' + torEsc(active.id) + '" data-qi="' + qi + '" data-choice="' + torEsc(opt) + '">' + torEsc(opt) + '</button>'
          }).join('') + '</div>' +
          (chosen ? '<p class="tiny muted" style="margin:var(--sp-2) 0 0">' + (qok ? '答对了：' + torEsc(q.say) + ' 就是这个音。' : '再听一次：正确答案是 ' + torEsc(q.answer) + '。') + '</p>' : '') +
        '</div>'
      }).join('') + '</div>' +
      '<div class="row wrap" style="margin-top:var(--sp-3)"><button type="button" class="btn ghost small" data-nav="letters">去字母表看口型</button><button type="button" class="btn ghost small" data-nav="method/sound">去方法课 · 发音</button></div>' +
    '</section>'
    var confusionHtml = '<section class="soft" style="margin-top:var(--sp-4)"><div class="between"><div><div class="eyebrow">易混对辨听</div><h2 style="margin-top:2px">4 组容易听混的元音</h2></div><span class="chip">' + confusion.length + ' 组</span></div>' +
      '<div class="quickgrid tor-two">' + confusion.map(function (g) {
        var best = state.village.listenBest['confusion:' + g.id]
        return '<button type="button" class="quick" data-action="tor-listen-start" data-mode="confusion" data-group="' + torEsc(g.id) + '"><div class="t korean">' + torEsc(g.title) + '</div><div class="d">' + torEsc(g.tip) + (best ? ' · 最佳 ' + best + '%' : '') + '</div></button>'
      }).join('') + '</div></section>'
    var listenHtml = '<section class="soft" style="margin-top:var(--sp-4)"><div class="between"><div><div class="eyebrow">听辨专项</div><h2 style="margin-top:2px">6 类听力小测</h2></div><span class="chip">即时判分</span></div>' +
      '<div class="quickgrid tor-two">' + torListenModes().map(function (m) {
        var best = state.village.listenBest[m.id]
        return '<button type="button" class="quick" data-action="tor-listen-start" data-mode="' + m.id + '"><div class="t">' + torEsc(m.title) + '</div><div class="d">' + torEsc(m.desc) + (best ? ' · 最佳 ' + best + '%' : '') + '</div></button>'
      }).join('') + '</div></section>'
    return '<div class="page">' +
      pageHead({ back: '今日', eyebrow: 'Village · 40 音新手村', title: '40 音新手村', desc: '12 课主线：每课 3–7 个字母 + 拼读提示 + 听辨；通关后再做 4 组易混对和 6 类听辨专项。', right: '<span class="chip">' + doneCount + ' / ' + lessons.length + ' 课</span>' }) +
      '<div class="tor-tabs tor-tabs-wrap" style="margin-top:var(--sp-2)">' + lessons.map(function (l) {
        var rec = state.village.lessons[l.id]
        var done = rec && rec.correct && Object.keys(rec.correct).length >= l.quiz.length
        return '<button type="button" class="chip' + (l.id === active.id ? ' on' : '') + '" data-action="tor-village-open" data-lesson="' + torEsc(l.id) + '">第 ' + l.day + ' 课 ' + torEsc(l.title) + (done ? ' ✓' : '') + '</button>'
      }).join('') + '</div>' +
      '<div style="margin-top:var(--sp-3)">' + lessonHtml + '</div>' + confusionHtml + listenHtml +
      '<details class="soft tor-guide-fold" style="margin-top:var(--sp-3)"><summary>新手村方法：先听本课字母跟读，再做本课 3 道听辨，全部答对自动通关</summary><p class="small muted" style="margin:var(--sp-2) 0 0">把 40 音拆成 12 小步，每次只碰几个字母；通关后播「易混对辨听」和 6 类听辨专项巩固。想去字母表看口型可点 <button type="button" class="btn ghost small" data-nav="letters">字母表</button></p></details>' +
      '<div class="footer-note">12 课覆盖 40 音与基础拼读；课程文字与题目为项目自写原创，音频使用随包离线音轨；不复制 torikorean 的题目与文案。</div></div>'
  }

  /* ---------- 语法章节与练习室 ---------- */
  function torGrammarPatterns() { return ((C.grammar && C.grammar.patterns) || []) }
  function torGlibStart(mode) {
    var gp = torData().grammarPlus || {}
    var lab = torArr(gp.lab)
    var chapter = TOR_UI.glabChapter || ((gp.chapters && gp.chapters[0] && gp.chapters[0].id) || '')
    var items = []
    if (mode === 'wrong') items = shuffle((state.grammarLab.wrong || []).slice())
    else if (mode === 'exam') items = shuffle(lab.filter(function (q) { return q.chapter === chapter }))
    else if (mode === 'all') items = shuffle(lab.slice())
    else items = shuffle(lab.slice()).slice(0, 10)
    if (!items.length) { toast(mode === 'wrong' ? '还没有错题，先做一轮练习' : '这一章暂时没有题目'); return }
    TOR_UI.glabRun = { mode: mode, items: items, idx: 0, picked: null, orderPicked: [], orderPool: mode === 'order' ? [] : (function () {
      var q = items[0]
      return q && q.type === 'order' ? shuffle((q.tokens || []).slice()) : []
    })(), ok: null, marks: [], done: false }
    TOR_UI.glabFeedback = null
    render()
  }
  function torGlibCheckOrder() {
    var run = TOR_UI.glabRun
    if (!run || run.done || run.ok != null) return
    var q = run.items[run.idx]
    if (!q || q.type !== 'order') return
    var built = (run.orderPicked || []).join(' ')
    var ok = torNorm(built) === torNorm(q.answer)
    run.ok = ok
    run.picked = built
    run.marks.push({ id: q.id, ok: ok })
    if (!ok) {
      if (!state.grammarLab.wrong.some(function (x) { return x && x.id === q.id })) state.grammarLab.wrong.push(q)
      state.grammarLab.wrong = state.grammarLab.wrong.slice(-60)
    } else {
      if (run.mode === 'wrong') state.grammarLab.wrong = state.grammarLab.wrong.filter(function (x) { return x && x.id !== q.id })
      try { recordMistake && 0 } catch (e) {}
    }
    save()
    render()
  }
  function torGlibPick(choice) {
    var run = TOR_UI.glabRun
    if (!run || run.done || run.ok != null) return
    var q = run.items[run.idx]
    if (!q) return
    var ok = choice === q.answer
    run.ok = ok
    run.picked = choice
    run.marks.push({ id: q.id, ok: ok })
    if (!ok) {
      if (!state.grammarLab.wrong.some(function (x) { return x && x.id === q.id })) state.grammarLab.wrong.push(q)
      state.grammarLab.wrong = state.grammarLab.wrong.slice(-60)
      try { recordMistake('grammarLab', { id: q.id, target: q.prompt, prompt: q.prompt, answer: q.answer, choice: choice, zh: '' }, choice) } catch (e2) {}
    } else {
      if (run.mode === 'wrong') state.grammarLab.wrong = state.grammarLab.wrong.filter(function (x) { return x && x.id !== q.id })
      try { if (q.patternId) state.grammarLab.fav && 0 } catch (e3) {}
    }
    save()
    torPractice('grammarLab', 1)
    render()
  }
  function torGlibNext() {
    var run = TOR_UI.glabRun
    if (!run || run.ok == null || run.done) return
    run.idx++
    run.picked = null
    run.ok = null
    run.orderPicked = []
    var q = run.items[run.idx]
    run.orderPool = q && q.type === 'order' ? shuffle((q.tokens || []).slice()) : []
    if (run.idx >= run.items.length) {
      run.done = true
      var correct = run.marks.filter(function (m) { return m.ok }).length
      var res = { at: new Date().toISOString(), mode: run.mode, total: run.marks.length, correct: correct, accuracy: run.marks.length ? Math.round(correct / run.marks.length * 100) : 0 }
      state.grammarLab.last = res
      torPractice('grammarLabRun', 1)
      save()
    }
    render()
  }

  function grammarlabView() {
    var gp = torData().grammarPlus || {}
    var chapters = torArr(gp.chapters)
    var patterns = torGrammarPatterns()
    var run = TOR_UI.glabRun
    if (run) {
      if (run.done) {
        var last = state.grammarLab.last || { total: run.marks.length, correct: 0, accuracy: 0, mode: run.mode }
        var wrongRows = run.marks.filter(function (m) { return !m.ok }).map(function (m) {
          var q = run.items.filter(function (x) { return x.id === m.id })[0] || {}
          return '<div class="phono-error"><span class="k">' + torEsc(q.id) + '</span><span>' + torEsc(q.prompt) + ' · 应选/应填 <b>' + torEsc(q.answer) + '</b></span><span class="tiny muted">' + torEsc(q.explain || '') + '</span></div>'
        }).join('')
        return '<div class="page">' + pageHead({ back: '语法练习室', eyebrow: 'Grammar Lab · 结果', title: last.accuracy + '% 正确', desc: '本轮 ' + last.correct + ' / ' + last.total + ' 题正确；错题已进入错题本。' }) +
          '<section class="soft"><h2>错题回顾</h2>' + (wrongRows || '<p class="small muted" style="margin-top:var(--sp-2)">全对，没有错题。</p>') + '</section>' +
          '<div class="row wrap" style="margin-top:var(--sp-3)"><button class="btn primary" data-action="tor-glab-start" data-mode="random">再来 10 题</button>' +
          (state.grammarLab.wrong.length ? '<button class="btn ghost" data-action="tor-glab-start" data-mode="wrong">错题重练（' + state.grammarLab.wrong.length + '）</button>' : '') +
          '<button class="btn ghost" data-action="tor-glab-close">回语法练习室</button></div></div>'
      }
      var q = run.items[run.idx]
      var pct = Math.round(run.idx / run.items.length * 100)
      var answered = run.ok != null
      var body = ''
      if (q.type === 'order') {
        var built = (run.orderPicked || []).join(' ')
        body = '<div class="formula">' + torEsc(q.prompt) + '</div>' +
          '<div class="tor-order-built korean" aria-live="polite">' + (built ? torEsc(built) : '点下面的词，按顺序拼成句子') + '</div>' +
          '<div class="row wrap" style="margin-top:var(--sp-2)">' + (run.orderPool || []).map(function (tok, ti) {
            return '<button type="button" class="chip korean" data-action="tor-glab-token" data-i="' + ti + '"' + (answered ? ' disabled' : '') + '>' + torEsc(tok) + '</button>'
          }).join('') + '</div>' +
          (!answered ? '<div class="row wrap" style="margin-top:var(--sp-3)"><button class="btn primary small" data-action="tor-glab-check">检查答案</button><button class="btn ghost small" data-action="tor-glab-clear">清空重排</button></div>' : '')
      } else {
        body = '<div class="formula">' + torEsc(q.prompt) + '</div>' +
          '<div class="tor-options">' + (q.options || []).map(function (opt) {
            var cls = 'btn ghost'
            if (answered) {
              if (opt === q.answer) cls += ' ok'
              else if (opt === run.picked) cls += ' bad'
            }
            return '<button type="button" class="' + cls + '" data-action="tor-glab-pick" data-choice="' + torEsc(opt) + '"' + (answered ? ' disabled' : '') + '>' + torEsc(opt) + '</button>'
          }).join('') + '</div>'
      }
      var fb = answered
        ? '<div class="practice-box feedback ' + (run.ok ? 'ok' : 'bad') + '" style="margin-top:var(--sp-3)"><b>' + (run.ok ? '✓ 答对了' : '✗ 正确答案：' + torEsc(q.answer)) + '</b><p class="small" style="margin:var(--sp-1) 0 0">' + torEsc(q.explain || '') + '</p>' +
          '<div style="margin-top:var(--sp-2)"><button type="button" class="btn primary small" data-action="tor-glab-next">' + (run.idx >= run.items.length - 1 ? '看结果 →' : '下一题 →') + '</button></div></div>'
        : ''
      return '<div class="page">' + pageHead({ back: '语法练习室', eyebrow: 'Grammar Lab · ' + (q.chapter || '') + ' · ' + (run.idx + 1) + ' / ' + run.items.length, title: q.type === 'order' ? '句型排序' : (q.type === 'choice' ? '句型选择' : '语法填空'), desc: run.mode === 'wrong' ? '错题重练：答对后从错题本移除。' : '本地自动判分；答错的题会自动进入错题本。' }) +
        '<div class="sessionbar"><span>' + (run.idx + 1) + ' / ' + run.items.length + '</span><div class="bar"><i style="width:' + fillWidth(pct) + '%"></i></div><span>' + torEsc(run.mode) + '</span></div>' +
        '<section class="card flash"><div class="meta"><span class="chip">' + (q.patternId ? '句型 ' + torEsc(q.patternId) : '综合') + '</span><span class="tiny muted">' + (q.type === 'order' ? '按顺序点词' : '单选') + '</span></div>' + body + fb + '</section></div>'
    }
    var chapter = TOR_UI.glabChapter || (chapters[0] && chapters[0].id) || ''
    if (!TOR_UI.glabChapter) TOR_UI.glabChapter = chapter
    var ch = chapters.filter(function (c) { return c.id === chapter })[0] || chapters[0] || { ids: [], pitfalls: [], title: '', subtitle: '' }
    var chPatterns = patterns.filter(function (p) { return (ch.ids || []).indexOf(p.id) >= 0 })
    var tips = gp.tips || {}
    var activePid = TOR_UI.glabPattern && chPatterns.some(function (p) { return p.id === TOR_UI.glabPattern }) ? TOR_UI.glabPattern : ''
    var activeP = chPatterns.filter(function (p) { return p.id === activePid })[0] || null
    var favCount = Object.keys(state.grammarLab.fav || {}).filter(function (k) { return state.grammarLab.fav[k] }).length
    var patternCards = chPatterns.map(function (p) {
      var fav = !!(state.grammarLab.fav && state.grammarLab.fav[p.id])
      var on = activeP && activeP.id === p.id
      return '<div class="tor-gpattern' + (on ? ' on' : '') + '"><button type="button" class="tor-gmain" data-action="tor-glab-pattern" data-pattern="' + torEsc(p.id) + '"><b class="korean">' + torEsc(p.pattern) + '</b><span>' + torEsc(p.zh) + '</span></button>' +
        '<button type="button" class="icon-btn" data-action="tor-glab-fav" data-pid="' + torEsc(p.id) + '" aria-pressed="' + (fav ? 'true' : 'false') + '" aria-label="收藏句型">' + (fav ? '★' : '☆') + '</button></div>'
    }).join('')
    var detail = ''
    if (activeP) {
      detail = '<section class="soft tor-card"><div class="between"><div><span class="chip">' + torEsc(activeP.id) + ' · D' + activeP.day + '</span>' +
        '<h2 class="korean" style="margin:var(--sp-2) 0 2px">' + torEsc(activeP.pattern) + '</h2><div class="muted">' + torEsc(activeP.zh) + '</div></div>' +
        '<button type="button" class="btn ghost small" data-nav="grammar/' + torEsc(activeP.id) + '">完整 5 例 →</button></div>' +
        '<div class="formula">' + torEsc(activeP.formula) + '</div>' +
        '<div class="practice-box" style="margin-top:var(--sp-3)"><b>易错点</b><p class="small" style="margin:var(--sp-1) 0 0">' + torEsc(tips[activeP.id] || '先看公式和替换槽，注意词干有无收音，再套语尾。') + '</p></div>' +
        '<div class="example-chips">' + (activeP.examples || []).slice(0, 2).map(function (ex) {
          return '<button type="button" class="chip korean" data-say="' + torEsc(ex.kr) + '">' + torEsc(ex.kr) + ' ♪</button>'
        }).join('') + '</div>' +
        '<div class="tiny muted" style="margin-top:var(--sp-2)">' + torEsc((activeP.examples || [])[0] ? activeP.examples[0].zh : '') + '</div></section>'
    }
    var pitfalls = (ch.pitfalls || []).map(function (x) { return '<li>' + torEsc(x) + '</li>' }).join('')
    var labCount = torArr(gp.lab).filter(function (q) { return q.chapter === chapter }).length
    var wrongCount = (state.grammarLab.wrong || []).length
    var last = state.grammarLab.last
    return '<div class="page">' +
      pageHead({ back: '今日', eyebrow: 'Grammar Lab · 章节化', title: '语法练习室', desc: '48 个句型按 6 章重排，每章配易错点；随机练、章节考点练、错题重练和收藏句型都在这里。', right: '<span class="chip">' + (last ? '最近 ' + last.accuracy + '%' : '未测') + '</span>' }) +
      '<section class="soft"><div class="between"><div><div class="eyebrow">练习室</div><h2 style="margin-top:2px">语法练习</h2></div><span class="chip">错题 ' + wrongCount + ' · 收藏 ' + favCount + '</span></div>' +
        '<p class="small muted" style="margin:8px 0 0">随机 10 题 · 本章考点 ' + labCount + ' 题 · 错题重练 ' + wrongCount + ' 题；题型含语法填空、句型选择和排序。</p>' +
        '<div class="row wrap" style="margin-top:var(--sp-3)"><button class="btn primary small" data-action="tor-glab-start" data-mode="random">随机 10 题</button>' +
        '<button class="btn ghost small" data-action="tor-glab-start" data-mode="exam">本章考点 ' + labCount + ' 题</button>' +
        '<button class="btn ghost small" data-action="tor-glab-start" data-mode="wrong"' + (wrongCount ? '' : ' disabled') + '>错题重练 ' + wrongCount + '</button>' +
        '<button class="btn ghost small" data-action="tor-glab-favs">★ 收藏句型</button></div></section>' +
      '<div class="tor-tabs tor-tabs-wrap" style="margin-top:var(--sp-3)">' + chapters.map(function (c) {
        return '<button type="button" class="chip' + (c.id === chapter ? ' on' : '') + '" data-action="tor-glab-chapter" data-ch="' + torEsc(c.id) + '">' + torEsc(c.title) + '</button>'
      }).join('') + '</div>' +
      '<section class="soft tor-card" style="margin-top:var(--sp-3)"><div class="eyebrow">' + torEsc(ch.title) + '</div><h2 style="margin-top:2px">' + torEsc(ch.subtitle) + '</h2>' +
        '<details class="tor-pitfall-fold" style="margin-top:var(--sp-2)"><summary>本章易错点</summary><ul class="small tor-ul">' + pitfalls + '</ul></details>' +
        '<h3 style="margin-top:var(--sp-3)">本章 8 个句型 <span class="small muted">· 点句型展开详情</span></h3><div class="tor-gpattern-list">' + patternCards + '</div></section>' +
      detail +
      (function () {
        if (!favCount) return ''
        var favPs = patterns.filter(function (p) { return state.grammarLab.fav && state.grammarLab.fav[p.id] })
        return '<details class="soft tor-card"><summary>★ 我收藏的句型（' + favPs.length + '）</summary><div class="tor-gpattern-list" style="margin-top:var(--sp-2)">' + favPs.map(function (p) {
          return '<div class="tor-gpattern"><button type="button" class="tor-gmain" data-nav="grammar/' + torEsc(p.id) + '"><b class="korean">' + torEsc(p.pattern) + '</b><span>' + torEsc(p.zh) + '</span></button><button type="button" class="icon-btn" data-action="tor-glab-fav" data-pid="' + torEsc(p.id) + '">★</button></div>'
        }).join('') + '</div></details>'
      })() +
      '<details class="soft tor-guide-fold" style="margin-top:var(--sp-3)"><summary>语法练习室方法：先用章节卡把句型串起来，再刷题</summary><p class="small muted" style="margin:var(--sp-2) 0 0">点一个章节看本章句型和易错点；点句型看公式、例句与易错点，星标收藏；每题都有解析，答错自动收进错题本。</p></details>' +
      '<div class="footer-note">句型仍沿用原有 48 条；练习室题目为自写原创，答案为本地比对，不搬运 torikorean 或教材题库。</div></div>'
  }

  /* ---------- 综合练习室：输出 6 类 + 仪表盘 ---------- */
  function torStudioTabs() {
    return [
      { id: 'translate', title: '翻译句子' }, { id: 'imitate', title: '仿写' }, { id: 'topics', title: '话题写作' },
      { id: 'oral', title: '看中文说' }, { id: 'retell', title: '听后复述' },
      { id: 'typing', title: '打字闯关' }, { id: 'skits', title: '短剧台词' }
    ]
  }
  function torStudioLogLine() {
    return '<div class="row wrap" style="margin-top:var(--sp-2)"><button class="btn ghost small" data-nav="typing">原打字页</button><button class="btn ghost small" data-nav="typeclub">去打字闯关</button><button class="btn ghost small" data-nav="skits">去短剧台词</button><button class="btn ghost small" data-nav="challenge">二周目挑战</button></div>'
  }
  function studioView() {
    var st = torData().studio || {}
    var tab = TOR_UI.studioMode || 'translate'
    var dash = torDashboard()
    var tabsHtml = '<div class="tor-tabs tor-tabs-wrap">' + torStudioTabs().map(function (t) {
      var on = (tab === 'typing' && (t.id === 'typing' || t.id === 'typing')) || (tab === 'skits' && t.id === 'skits') || tab === t.id
      return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-action="tor-studio-tab" data-tab="' + t.id + '">' + torEsc(t.title) + '</button>'
    }).join('') + '</div>'
    var dashHtml = '<div class="tor-dashline" aria-label="输出练习仪表盘">' +
      '<span><b>' + dash.streak + '</b> 天连续</span>' +
      '<span>近 7 天 <b>' + dash.last7 + '</b> 次</span>' +
      '<span>听写 <b>' + (dash.dictAcc == null ? '—' : dash.dictAcc + '%') + '</b></span>' +
      '<span>打字 <b>' + (dash.typeBest ? dash.typeBest : '—') + '</b> 字/分</span>' +
      '<span>写作 <b>' + dash.writing + '</b> 字</span></div>'
    var body = ''
    if (tab === 'translate') {
      var list = torArr(st.translate)
      if (!list.length) list = []
      if (!list.length) { body = '<p class="muted">暂无翻译题</p>' }
      else {
        var idx = Math.max(0, Math.min(list.length - 1, TOR_UI.translateIdx || 0))
        var it = list[idx]
        var saved = state.studio.translate[it.id]
        var res = TOR_UI.translateResult && TOR_UI.translateResult.id === it.id ? TOR_UI.translateResult : saved
        var draft = TOR_UI.translateDraft || (saved && saved.input) || ''
        body = '<section class="soft tor-card"><div class="between"><span class="chip">第 ' + (idx + 1) + ' / ' + list.length + ' 题 · 中 → 韩</span><button class="btn ghost small" data-action="tor-translate-prev">← 上一题</button></div>' +
          '<div class="formula">' + torEsc(it.zh) + '</div>' +
          '<label class="sr-only" for="torTranslateInput">写下韩语翻译</label>' +
          '<textarea id="torTranslateInput" class="drill-input tor-textarea" rows="3" placeholder="用韩语写出你的翻译…">' + torEsc(draft) + '</textarea>' +
          '<div class="row wrap" style="margin-top:var(--sp-2)"><button class="btn primary small" data-action="tor-translate-check">本地检查并对照</button><button class="btn ghost small" data-action="tor-translate-next">下一题 →</button></div>' +
          (res ? '<div class="practice-box feedback ' + (res.ok ? 'ok' : 'bad') + '" style="margin-top:var(--sp-3)"><b>' + (res.ok ? '关键词基本齐全' : '关键词还没写全') + '（本地只查关键词，不评分语法）</b>' +
            '<p class="small" style="margin:var(--sp-1) 0 0">命中关键词：' + (res.hits && res.hits.length ? torEsc(res.hits.join(' / ')) : '无') + '</p>' +
            '<p class="small" style="margin:var(--sp-2) 0 0">参考答案：<b class="korean">' + torEsc(it.answer) + '</b></p>' +
            '<p class="tiny muted" style="margin:var(--sp-1) 0 0">提示：' + torEsc(it.tip || '') + '；请自己对照语序和助词。</p></div>' : '') +
        '</section>'
      }
    } else if (tab === 'imitate') {
      var ilist = torArr(st.imitate)
      var ii = Math.max(0, Math.min(ilist.length - 1, TOR_UI.imitateIdx || 0))
      var it2 = ilist[ii]
      if (it2) {
        var savedI = state.studio.imitate[it2.id]
        var draftI = TOR_UI.imitateDraft || (savedI && savedI.text) || ''
        body = '<section class="soft tor-card"><div class="between"><span class="chip">第 ' + (ii + 1) + ' / ' + ilist.length + ' 题 · 仿写</span><button class="btn ghost small" data-action="tor-imitate-prev">← 上一题</button></div>' +
          '<div class="formula">' + torEsc(it2.prompt) + '</div><p class="small muted" style="margin:var(--sp-2) 0 0">提示：' + torEsc(it2.hint) + '</p>' +
          '<textarea id="torImitateInput" class="drill-input tor-textarea" rows="3" placeholder="写一句你自己的韩语…">' + torEsc(draftI) + '</textarea>' +
          '<div class="row wrap" style="margin-top:var(--sp-2)"><button class="btn primary small" data-action="tor-imitate-save">保存并看参考</button><button class="btn ghost small" data-action="tor-imitate-next">下一题 →</button></div>' +
          (savedI ? '<div class="practice-box" style="margin-top:var(--sp-3)"><b>我的仿写</b><p class="korean" style="margin:var(--sp-1) 0 0">' + torEsc(savedI.text) + '</p><p class="small muted" style="margin:var(--sp-2) 0 0">参考：<span class="korean">' + torEsc(it2.sample) + '</span></p>' +
            '<div class="row wrap" style="margin-top:var(--sp-2)"><span class="tiny muted">自评</span>' + [1, 2, 3, 4, 5].map(function (n) {
              return '<button type="button" class="chip' + (savedI.score === n ? ' on' : '') + '" data-action="tor-imitate-rate" data-score="' + n + '">' + n + ' 分</button>'
            }).join('') + '</div></div>' : '') +
        '</section>'
      }
    } else if (tab === 'topics') {
      var tlist = torArr(st.topics)
      var ti = Math.max(0, Math.min(tlist.length - 1, TOR_UI.topicIdx || 0))
      var tp = tlist[ti]
      if (tp) {
        var savedT = state.studio.topics[tp.id]
        var draftT = TOR_UI.topicDraft || (savedT && savedT.text) || ''
        body = '<section class="soft tor-card"><div class="between"><span class="chip">话题 ' + (ti + 1) + ' / ' + tlist.length + '</span><button class="btn ghost small" data-action="tor-topic-prev">← 上一题</button></div>' +
          '<h2 style="margin:var(--sp-1) 0 0">' + torEsc(tp.title) + '</h2>' +
          '<ul class="small tor-ul">' + (tp.prompts || []).map(function (p) { return '<li>' + torEsc(p) + '</li>' }).join('') + '</ul>' +
          '<textarea id="torTopicInput" class="drill-input tor-textarea" rows="5" placeholder="围绕提示写 3–5 句韩语…">' + torEsc(draftT) + '</textarea>' +
          '<div class="row wrap" style="margin-top:var(--sp-2)"><button class="btn primary small" data-action="tor-topic-save">保存统计</button><button class="btn ghost small" data-action="tor-topic-next">下一题 →</button></div>' +
          (savedT ? '<div class="practice-box" style="margin-top:var(--sp-3)"><b>已保存 · ' + savedT.chars + ' 字 / ' + savedT.sentences + ' 句</b><p class="small" style="margin:var(--sp-2) 0 0">参考范文：<span class="korean">' + torEsc(tp.sample) + '</span></p></div>' :
            '<details class="soft" style="margin-top:var(--sp-3)"><summary>保存后看参考范文</summary><p class="small korean" style="margin-top:var(--sp-2)">' + torEsc(tp.sample) + '</p></details>') +
        '</section>'
      }
    } else if (tab === 'oral') {
      var olist = torArr(st.oral)
      var oi = Math.max(0, Math.min(olist.length - 1, TOR_UI.oralIdx || 0))
      var ot = olist[oi]
      if (ot) {
        var savedO = state.studio.oral[ot.id]
        var revealO = !!TOR_UI.oralReveal[ot.id] || !!savedO
        var taskO = 'tor-oral-' + ot.id
        var recO = !!(recUrl && recMeta && recMeta.task === taskO)
        body = '<section class="soft tor-card"><div class="between"><span class="chip">看中文说 · ' + (oi + 1) + ' / ' + olist.length + '</span><button class="btn ghost small" data-action="tor-oral-prev">← 上一题</button></div>' +
          '<div class="formula">' + torEsc(ot.zh) + '</div>' +
          '<p class="small muted" style="margin:var(--sp-2) 0 0">先自己说一遍并录音，再点「看参考」对照；录音只存在本机。</p>' +
          '<div class="row wrap" style="margin-top:var(--sp-3)">' +
            '<button type="button" class="btn ' + (recording ? 'primary' : 'ghost') + ' small" data-action="tor-oral-rec" data-id="' + torEsc(ot.id) + '">' + (recording ? '■ 停止录音' : recO ? '↺ 重录' : '● 开始录音') + '</button>' +
            (recO ? '<button type="button" class="btn ghost small" data-action="play-mine">▶ 回放我的</button>' : '') +
            (!revealO ? '<button type="button" class="btn ghost small" data-action="tor-oral-reveal" data-id="' + torEsc(ot.id) + '">看参考</button>' : '') +
            '<button type="button" class="btn ghost small" data-action="tor-oral-next">下一题 →</button>' +
          '</div>' + (recording && recMeta && recMeta.task === taskO ? '<span id="recStatus" class="tiny muted">录音中…</span>' : '') +
          (revealO ? '<div class="practice-box" style="margin-top:var(--sp-3)"><b class="korean">' + torEsc(ot.kr) + '</b>' +
            '<div class="row wrap" style="margin-top:var(--sp-2)"><button type="button" class="btn ghost small" data-say="' + torEsc(ot.kr) + '">♪ 听参考</button>' +
            '<button type="button" class="btn ghost small" data-nav="' + torEsc(decodeHref(ot.kr, ot.zh, '看中文说')) + '">拆读</button></div>' +
            '<p class="tiny muted" style="margin-top:var(--sp-2)">' + torEsc(ot.tip || '') + '</p>' +
            '<div class="row wrap" style="margin-top:var(--sp-2)"><span class="tiny muted">自评</span>' + [1, 2, 3, 4, 5].map(function (n) {
              return '<button type="button" class="chip' + (savedO && savedO.score === n ? ' on' : '') + '" data-action="tor-oral-rate" data-id="' + torEsc(ot.id) + '" data-score="' + n + '">' + n + ' 分</button>'
            }).join('') + '</div></div>' : '') +
        '</section>'
      }
    } else if (tab === 'retell') {
      var rlist = torArr(st.retell)
      var ri = Math.max(0, Math.min(rlist.length - 1, TOR_UI.retellIdx || 0))
      var rt = rlist[ri]
      if (rt) {
        var savedR = state.studio.retell[rt.id]
        var revealR = !!TOR_UI.retellReveal[rt.id] || !!savedR
        var taskR = 'tor-retell-' + rt.id
        var recR = !!(recUrl && recMeta && recMeta.task === taskR)
        body = '<section class="soft tor-card"><div class="between"><span class="chip">听后复述 · ' + (ri + 1) + ' / ' + rlist.length + '</span><button class="btn ghost small" data-action="tor-retell-prev">← 上一题</button></div>' +
          '<h2 style="margin:var(--sp-1) 0 0">' + torEsc(rt.title) + '</h2>' +
          '<div class="row wrap" style="margin-top:var(--sp-2)"><button type="button" class="btn primary small" data-action="tor-retell-playall" data-id="' + torEsc(rt.id) + '">▶ 听整段（' + rt.lines.length + ' 句）</button>' +
          (rt.lines || []).map(function (ln, li) { return '<button type="button" class="btn ghost small" data-say="' + torEsc(ln) + '">♪ ' + (li + 1) + '</button>' }).join('') + '</div>' +
          '<p class="small muted" style="margin:var(--sp-2) 0 0">听 2–3 句短音频，再用韩语复述大意；然后对照原文和要点。</p>' +
          '<div class="row wrap" style="margin-top:var(--sp-3)">' +
            '<button type="button" class="btn ' + (recording ? 'primary' : 'ghost') + ' small" data-action="tor-retell-rec" data-id="' + torEsc(rt.id) + '">' + (recording ? '■ 停止录音' : recR ? '↺ 重录' : '● 开始复述录音') + '</button>' +
            (recR ? '<button type="button" class="btn ghost small" data-action="play-mine">▶ 回放我的</button>' : '') +
            '<button type="button" class="btn ghost small" data-action="tor-retell-reveal" data-id="' + torEsc(rt.id) + '">' + (revealR ? '已对照' : '对照原文与要点') + '</button>' +
            '<button type="button" class="btn ghost small" data-action="tor-retell-next">下一题 →</button>' +
          '</div>' + (recording && recMeta && recMeta.task === taskR ? '<span id="recStatus" class="tiny muted">录音中…</span>' : '') +
          (revealR ? '<div class="practice-box" style="margin-top:var(--sp-3)">' + (rt.lines || []).map(function (ln, li) {
            return '<div class="row wrap" style="margin-top:4px"><button type="button" class="chip korean" data-say="' + torEsc(ln) + '">' + torEsc(ln) + '</button></div>'
          }).join('') + '<p class="small" style="margin:var(--sp-2) 0 0">' + torEsc(rt.zh) + '</p>' +
            '<p class="small muted" style="margin:var(--sp-2) 0 0">要点：' + torEsc((rt.points || []).join(' / ')) + '</p>' +
            '<div class="row wrap" style="margin-top:var(--sp-2)"><span class="tiny muted">自评</span>' + [1, 2, 3, 4, 5].map(function (n) {
              return '<button type="button" class="chip' + (savedR && savedR.score === n ? ' on' : '') + '" data-action="tor-retell-rate" data-id="' + torEsc(rt.id) + '" data-score="' + n + '">' + n + ' 分</button>'
            }).join('') + '</div></div>' : '') +
        '</section>'
      }
    } else if (tab === 'typing') {
      body = '<section class="soft tor-card"><h2>打字 5 关 + 主题打字 + 打我的词句</h2><p class="small muted">键位闯关（字母 → 音节 → 单词 → 短句 → 段落）、主题打字和打我的词句都在独立闯关页；保留原打字页的 10 词练习。</p>' + torStudioLogLine() + '</section>'
    } else if (tab === 'skits') {
      var skits = torArr((torData().skits || {}).scenes)
      body = '<section class="soft tor-card"><h2>90 秒短剧台词卡</h2><p class="small muted">' + skits.length + ' 段原创短剧，每段 6 句：逐句精听、跟读录音、看台词解析。</p>' +
        '<div class="quickgrid tor-two">' + skits.map(function (s) {
          var done = state.studio.skits && state.studio.skits[s.id]
          return '<button type="button" class="quick" data-nav="skits/' + torEsc(s.id) + '"><div class="t korean">' + torEsc(s.title) + '</div><div class="d">' + torEsc(s.zh) + ' · ' + s.lines.length + ' 句' + (done ? ' · 已练' : '') + '</div></button>'
        }).join('') + '</div></section>'
    }
    return '<div class="page">' +
      pageHead({ back: '今日', eyebrow: 'Studio · 输出练习室', title: '输出练习室', desc: '翻译、仿写、话题写作、看中文说、听后复述、打字闯关、短剧台词——7 个输出入口，本地校验与自评，不伪装 AI 评分。', right: '<span class="chip">' + dash.streak + ' 天连续</span>' }) +
      tabsHtml + '<div style="margin-top:var(--sp-2)">' + dashHtml + '</div>' + '<div style="margin-top:var(--sp-3)">' + body + '</div>' +
      '<details class="soft tor-guide-fold" style="margin-top:var(--sp-3)"><summary>输出练习方法：先看数据选弱项，每次只做一个题型</summary><p class="small muted" style="margin:var(--sp-2) 0 0">本地检查只核对关键词与字数，语法请对照参考自评；看中文说 / 听后复述录音后回放并 1–5 自评；话题写作写 3–5 句保存，统计字数与句数。</p></details>' +
      '<div class="footer-note">所有输出练习只在本机保存，不联网、不上传录音；翻译/写作检查是本地关键词与字数提示，不是 AI 批改。</div></div>'
  }

  /* ---------- 词汇：主题词包 / 活用表达 / 词典 ---------- */
  var TOR_PACK_CACHE = {}
  function torVocabWords() { return ((C.vocab && C.vocab.words) || []) }
  function torPackWords(pack) {
    if (!pack) return []
    if (TOR_PACK_CACHE[pack.id]) return TOR_PACK_CACHE[pack.id]
    var keys = pack.keys || [], used = {}, out = []
    torVocabWords().forEach(function (w) {
      if (out.length >= 16) return
      var hit = keys.some(function (k) { return String(w.zh || '').indexOf(k) >= 0 || String(w.kr || '').indexOf(k) >= 0 })
      if (hit && !used[w.kr]) { used[w.kr] = 1; out.push(w) }
    })
    if (out.length < 10) {
      torVocabWords().forEach(function (w) {
        if (out.length >= 12) return
        if (!used[w.kr]) { used[w.kr] = 1; out.push(w) }
      })
    }
    out = out.slice(0, 18)
    TOR_PACK_CACHE[pack.id] = out
    return out
  }
  function torExprFlat() {
    var ex = torData().expressions || {}
    var cats = [['idioms', '惯用语'], ['slang', '网络流行语'], ['loanwords', '外来词']]
    var out = []
    cats.forEach(function (c) {
      torArr(ex[c[0]]).forEach(function (e) { out.push(Object.assign({ cat: c[0], catZh: c[1] }, e)) })
    })
    return out
  }
  function torDictEntries() {
    var out = [], seen = {}
    function add(e) {
      if (!e || !e.kr) return
      var key = e.kr + '|' + (e.zh || '')
      if (seen[key]) return
      seen[key] = 1
      out.push(e)
    }
    torVocabWords().forEach(function (w) {
      add({ kr: w.kr, zh: w.zh, pos: w.pos, day: w.day, example_kr: w.example_kr || '', example_zh: w.example_zh || '', src: '词汇' })
    })
    torArr((C.passive && C.passive.words) || []).forEach(function (w) {
      add({ kr: w.kr, zh: w.zh, pos: w.pos, example_kr: '', example_zh: '', src: '只读词' })
    })
    torExprFlat().forEach(function (e) {
      add({ kr: e.kr, zh: e.zh, pos: '表达', example_kr: e.example_kr, example_zh: e.example_zh, note: e.note, src: e.catZh })
    })
    torArr(state.customCards).forEach(function (c) {
      if (c && c.front) add({ kr: c.front, zh: c.back || '', pos: '自建', example_kr: '', example_zh: '', src: '自定义词卡' })
    })
    return out
  }
  function torInitialOf(kr) {
    var ch = String(kr || '').charAt(0)
    var code = ch.charCodeAt(0)
    if (code < 0xAC00 || code > 0xD7A3) return '#'
    var idx = Math.floor((code - 0xAC00) / 588)
    return ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'][idx] || '#'
  }
  function torDictHasFilter() {
    var q = String(TOR_UI.dictQuery || '').trim()
    return !!(q || TOR_UI.dictInitial || (TOR_UI.dictTheme && TOR_UI.dictTheme !== 'all'))
  }
  function torDictSearch(q) {
    TOR_UI.dictQuery = q
    TOR_UI.dictLimit = 20
  }
  function torDictRowsHtml() {
    var q = String(TOR_UI.dictQuery || '').trim().toLowerCase()
    var entries = torDictEntries().filter(function (e) {
      if (TOR_UI.dictInitial && torInitialOf(e.kr) !== TOR_UI.dictInitial) return false
      if (TOR_UI.dictTheme && TOR_UI.dictTheme !== 'all') {
        if (TOR_UI.dictTheme === 'vocab' && e.src !== '词汇') return false
        if (TOR_UI.dictTheme === 'expr' && e.src !== '惯用语' && e.src !== '网络流行语' && e.src !== '外来词') return false
        if (TOR_UI.dictTheme === 'passive' && e.src !== '只读词') return false
        if (TOR_UI.dictTheme === 'custom' && e.src !== '自定义词卡') return false
      }
      if (!q) return true
      return (e.kr + ' ' + e.zh).toLowerCase().indexOf(q) >= 0
    })
    if (!torDictHasFilter()) {
      var tips = ['안녕하세요', '감사합니다', '커피', '화장실', '얼마예요', '맛있어요', '지하철', '도와주세요']
      return '<div class="soft tor-dict-empty"><b>输入关键词查词，或点一个常用词</b>' +
        '<p class="small muted" style="margin:6px 0 0">支持韩语或中文；也可以点上方首字母或来源筛选。共 ' + torDictEntries().length + ' 个本机词条。</p>' +
        '<div class="tor-tabs tor-tabs-wrap" style="margin-top:var(--sp-2)">' + tips.map(function (w) {
          return '<button type="button" class="chip korean" data-action="tor-dict-suggest" data-q="' + torEsc(w) + '">' + torEsc(w) + '</button>'
        }).join('') + '</div></div>'
    }
    if (!entries.length) return '<p class="muted small" style="margin-top:var(--sp-3)">没有匹配的词；换个关键词或清空筛选。</p>'
    var limit = Math.max(20, Number(TOR_UI.dictLimit) || 20)
    var shown = entries.slice(0, limit)
    var rows = shown.map(function (e) {
      var fav = !!(state.dict.fav && state.dict.fav[e.kr])
      var open = TOR_UI.dictOpen === (e.kr + '|' + e.zh)
      var hasAudio = !!(C.audioMap && C.audioMap[e.kr])
      return '<div class="tor-dict-row' + (open ? ' on' : '') + '">' +
        '<div class="tor-dict-main"><button type="button" class="tor-dict-open" data-action="tor-dict-open" data-key="' + torEsc(e.kr + '|' + e.zh) + '"><b class="korean">' + torEsc(e.kr) + '</b><span>' + torEsc(e.zh) + ' <small class="muted">· ' + torEsc(e.src) + (e.pos && POS_ZH && POS_ZH[e.pos] ? ' · ' + esc(POS_ZH[e.pos]) : '') + '</small></span></button>' +
          '<span class="row tight">' + (hasAudio ? '<button type="button" class="icon-btn" data-say="' + torEsc(e.kr) + '" aria-label="播放">♪</button>' : '') +
          '<button type="button" class="icon-btn" data-action="tor-dict-fav" data-kr="' + torEsc(e.kr) + '" aria-pressed="' + (fav ? 'true' : 'false') + '">' + (fav ? '★' : '☆') + '</button>' +
          wordbookStar(e.kr, e.zh, '') + '</span></div>' +
        (open ? '<div class="tor-dict-detail"><div class="small">释义：' + torEsc(e.zh) + '</div>' +
          (e.example_kr ? '<div class="small" style="margin-top:4px"><span class="korean">' + torEsc(e.example_kr) + '</span> · ' + torEsc(e.example_zh || '') + '</div>' : '') +
          (e.note ? '<div class="small muted" style="margin-top:4px">' + torEsc(e.note) + '</div>' : '') +
          '<div class="row wrap" style="margin-top:var(--sp-2)"><button type="button" class="btn ghost small" data-nav="' + torEsc(decodeHref(e.kr, e.zh, '词典')) + '">拆读</button>' +
          (e.example_kr && C.audioMap && C.audioMap[e.example_kr] ? '<button type="button" class="icon-btn" data-say="' + torEsc(e.example_kr) + '">♪</button>' : '') +
          '<span class="small muted">首字母 ' + torEsc(torInitialOf(e.kr)) + '</span></div></div>' : '') +
      '</div>'
    }).join('')
    var more = entries.length > limit
      ? '<div class="tor-dict-foot"><span class="small muted">已显示 ' + shown.length + ' / ' + entries.length + ' 条</span><button type="button" class="btn ghost small" data-action="tor-dict-more">显示更多（再 ' + Math.min(20, entries.length - limit) + ' 条）</button></div>'
      : '<p class="small muted" style="margin-top:var(--sp-2)">共 ' + entries.length + ' 条，已全部显示。</p>'
    return '<div class="between tor-dict-count"><span class="small muted">匹配 ' + entries.length + ' 条 · 显示 ' + shown.length + ' 条</span>' +
      '<button type="button" class="btn ghost small" data-action="tor-dict-clear">清除筛选</button></div>' +
      '<div class="tor-dict-list">' + rows + '</div>' + more
  }
  function dictionaryView() {
    var entries = torDictEntries()
    var initials = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']
    var recent = Array.isArray(state.dict.recent) ? state.dict.recent : []
    var themes = [['all', '全部'], ['vocab', '词汇'], ['expr', '活用表达'], ['passive', '只读词'], ['custom', '自定义']]
    return '<div class="page">' +
      pageHead({ back: '今日', eyebrow: 'Dictionary · 本机词典', title: '韩语词典', desc: '搜索 ' + entries.length + ' 个本机词条：发音、释义、例句、拆读、收藏与生词本；按首字母或来源筛选。', right: '<span class="chip">' + entries.length + ' 词条</span>' }) +
      '<div class="row wrap tor-dict-search"><label class="sr-only" for="dictInput">搜索词典</label>' +
        '<input id="dictInput" class="drill-input search-input" type="search" autocomplete="off" value="' + torEsc(TOR_UI.dictQuery) + '" placeholder="搜 안녕 / 咖啡 / 釜山">' +
        '<button type="button" class="btn primary small" data-action="tor-dict-commit">搜索</button></div>' +
      (recent.length ? '<div class="tor-tabs tor-tabs-wrap" style="margin-top:var(--sp-2)">' + recent.slice(0, 6).map(function (x) {
        return '<button type="button" class="chip" data-action="tor-dict-recent" data-q="' + torEsc(x) + '">最近 · ' + torEsc(x) + '</button>'
      }).join('') + '</div>' : '') +
      '<div class="tor-tabs tor-tabs-wrap" style="margin-top:var(--sp-2)">' + themes.map(function (t) {
        return '<button type="button" class="chip' + (TOR_UI.dictTheme === t[0] || (!TOR_UI.dictTheme && t[0] === 'all') ? ' on' : '') + '" data-action="tor-dict-theme" data-theme="' + t[0] + '">' + t[1] + '</button>'
      }).join('') + '</div>' +
      '<div class="tor-tabs tor-tabs-wrap tor-initials" style="margin-top:var(--sp-2)">' + initials.map(function (c) {
        return '<button type="button" class="chip' + (TOR_UI.dictInitial === c ? ' on' : '') + '" data-action="tor-dict-initial" data-val="' + c + '">' + c + '</button>'
      }).join('') + '</div>' +
      '<div id="dictResults" role="status" aria-live="polite" style="margin-top:var(--sp-3)">' + torDictRowsHtml() + '</div>' +
      '<div class="footer-note">词典词条来自本机词汇、只读词、活用表达与自定义词卡，不联网查词、不做机器翻译；点「拆读」可看音节与字母层。</div></div>'
  }

  /* ---------- 主题词包 / 活用表达 / 生词本拼写 ---------- */
  function torWbSpellStart() {
    var wb = shuffle((state.wordbook || []).slice()).slice(0, 10)
    if (!wb.length) { toast('生词本还是空的，先收藏几个词'); return }
    TOR_UI.wbSpell = { items: wb, idx: 0, input: '', checked: false, ok: null, correct: 0, done: false }
    render()
  }
  function torPackSpellInit() {
    TOR_UI.packSpell = { idx: 0, input: '', checked: false, ok: null, correct: 0, done: false }
  }
  function torPackQuizInit() {
    TOR_UI.packQuiz = { idx: 0, options: [], answer: '', picked: null, correct: 0, done: false }
  }
  function torPackQuizPrepare(packId) {
    var pack = torArr(torData().vocabPacks).filter(function (p) { return p.id === packId })[0]
    var words = torPackWords(pack)
    var q = TOR_UI.packQuiz
    if (!q || !words.length) return
    if (q.idx >= words.length) {
      q.done = true
      var acc = words.length ? Math.round(q.correct / q.idx * 100) : 0
      var prev = state.wordpacks.quiz[packId] && state.wordpacks.quiz[packId].best || 0
      state.wordpacks.quiz[packId] = { best: Math.max(prev, acc), last: acc, at: new Date().toISOString() }
      torPractice('wordpackQuiz', 1)
      save()
      return
    }
    var w = words[q.idx]
    var pool = words.map(function (x) { return x.kr }).filter(function (x) { return x !== w.kr })
    q.options = shuffle([w.kr].concat(shuffle(pool).slice(0, 3)))
    q.answer = w.kr
    q.picked = null
    q.zh = w.zh
    q.kr = w.kr
  }
  function wordpacksView(packId) {
    var packs = torArr(torData().vocabPacks)
    var pack = packId ? packs.filter(function (p) { return p.id === packId })[0] : null
    if (packId && !pack) {
      return '<div class="page">' + pageHead({ back: '词包', title: '没有这个词包', desc: '链接里的词包不存在，已回到词包列表。' }) + '<button class="btn primary" data-nav="wordpacks">回词包列表</button></div>'
    }
    if (pack) {
      var words = torPackWords(pack)
      var viewed = state.wordpacks.viewed[pack.id] || {}
      var mode = TOR_UI.packMode || 'learn'
      var tabs = [['learn', '学习'], ['flash', '闪卡'], ['spell', '拼写'], ['review', '复习']]
      var savedSpell = state.wordpacks.spell[pack.id], savedQuiz = state.wordpacks.quiz[pack.id]
      var body = ''
      if (mode === 'flash') {
        var fi = Math.max(0, Math.min(words.length - 1, TOR_UI.flashIdx || 0))
        var fw = words[fi]
        body = '<section class="card flash"><div class="meta"><span class="chip">闪卡 ' + (fi + 1) + ' / ' + words.length + '</span><span class="tiny muted">' + torEsc(fw.kr) + '</span></div>' +
          '<div class="prompt korean">' + torEsc(fw.kr) + '</div>' +
          (TOR_UI.flashReveal ? '<div class="hint" style="font-size:18px;margin-top:var(--sp-3)">' + torEsc(fw.zh) + (fw.example_kr ? '<div class="small korean" style="margin-top:var(--sp-2)">' + torEsc(fw.example_kr) + '</div><div class="tiny muted">' + torEsc(fw.example_zh || '') + '</div>' : '') + '</div>' : '') +
          '<div class="row wrap" style="margin-top:var(--sp-4)"><button type="button" class="btn ghost small" data-say="' + torEsc(fw.kr) + '">♪ 听发音</button>' +
          (!TOR_UI.flashReveal ? '<button type="button" class="btn primary small" data-action="tor-pack-flash-reveal">翻面看释义</button>' : '<button type="button" class="btn ghost small" data-action="tor-pack-flash-prev">← 上一张</button><button type="button" class="btn primary small" data-action="tor-pack-flash-next">下一张 →</button>') +
          '</div></section>'
      } else if (mode === 'spell') {
        if (!TOR_UI.packSpell || TOR_UI.packSpell.pack !== pack.id) { TOR_UI.packSpell = { pack: pack.id, idx: 0, input: '', checked: false, ok: null, correct: 0, done: false }; TOR_UI.packSpell.pack = pack.id }
        var ps = TOR_UI.packSpell
        if (ps.done) {
          var accS = words.length ? Math.round(ps.correct / words.length * 100) : 0
          body = '<section class="soft tor-card"><h2>拼写完成 · ' + accS + '%</h2><p class="small muted">一次写对 ' + ps.correct + ' / ' + words.length + ' 个词；记录已写入词包进度。</p>' +
            '<div class="row wrap" style="margin-top:var(--sp-3)"><button class="btn primary small" data-action="tor-pack-spell-restart" data-pack="' + torEsc(pack.id) + '">再拼一轮</button><button class="btn ghost small" data-action="tor-pack-mode" data-mode="learn">回学习</button></div></section>'
        } else {
          var sw = words[Math.max(0, Math.min(words.length - 1, ps.idx))]
          body = '<section class="soft tor-card"><div class="between"><span class="chip">拼写 ' + (ps.idx + 1) + ' / ' + words.length + '</span><span class="tiny muted">看中文写韩语</span></div>' +
            '<div class="formula">' + torEsc(sw.zh) + '</div>' +
            '<input id="torSpellInput" class="drill-input tor-input" type="text" autocomplete="off" value="' + torEsc(ps.input) + '" placeholder="在这里写韩语…">' +
            '<div class="row wrap" style="margin-top:var(--sp-2)"><button class="btn primary small" data-action="tor-pack-spell-check">检查</button>' +
            (ps.checked && !ps.ok ? '<button class="btn ghost small" data-action="tor-pack-spell-skip">看答案并跳过</button>' : '') + '</div>' +
            (ps.checked ? '<div class="practice-box feedback ' + (ps.ok ? 'ok' : 'bad') + '" style="margin-top:var(--sp-3)"><b>' + (ps.ok ? '✓ 写对了' : '✗ 正确写法：' + torEsc(sw.kr)) + '</b>' +
              '<div class="row wrap" style="margin-top:var(--sp-2)"><button type="button" class="btn ghost small" data-say="' + torEsc(sw.kr) + '">♪ 听一下</button>' +
              (ps.ok ? '<button type="button" class="btn primary small" data-action="tor-pack-spell-next">下一词 →</button>' : '') + '</div></div>' : '') +
          '</section>'
        }
      } else if (mode === 'review') {
        if (!TOR_UI.packQuiz || TOR_UI.packQuiz.pack !== pack.id) { TOR_UI.packQuiz = { pack: pack.id, idx: 0, options: [], answer: '', picked: null, correct: 0, done: false }; TOR_UI.packQuiz.pack = pack.id; torPackQuizPrepare(pack.id); TOR_UI.packQuiz.pack = pack.id }
        var pq = TOR_UI.packQuiz
        if (pq.done) {
          var accQ = words.length ? Math.round(pq.correct / pq.idx * 100) : 0
          body = '<section class="soft tor-card"><h2>复习完成 · ' + accQ + '%</h2><p class="small muted">答对 ' + pq.correct + ' / ' + words.length + ' 题；最好成绩已保存。</p>' +
            '<div class="row wrap" style="margin-top:var(--sp-3)"><button class="btn primary small" data-action="tor-pack-quiz-restart" data-pack="' + torEsc(pack.id) + '">再来一轮</button><button class="btn ghost small" data-action="tor-pack-mode" data-mode="flash">去闪卡</button></div></section>'
        } else {
          var rw = words[pq.idx]
          body = '<section class="soft tor-card"><div class="between"><span class="chip">复习 ' + (pq.idx + 1) + ' / ' + words.length + '</span><span class="tiny muted">看中文选韩语</span></div>' +
            '<div class="formula">' + torEsc(pq.zh || (rw && rw.zh) || '') + '</div>' +
            '<div class="tor-options">' + (pq.options || []).map(function (opt) {
              var cls = 'btn ghost korean'
              if (pq.picked != null) {
                if (opt === pq.answer) cls += ' ok'
                else if (opt === pq.picked) cls += ' bad'
              }
              return '<button type="button" class="' + cls + '" data-action="tor-pack-quiz-pick" data-choice="' + torEsc(opt) + '"' + (pq.picked != null ? ' disabled' : '') + '>' + torEsc(opt) + '</button>'
            }).join('') + '</div>' +
            (pq.picked != null ? '<div class="practice-box feedback ' + (pq.picked === pq.answer ? 'ok' : 'bad') + '" style="margin-top:var(--sp-3)"><b>' + (pq.picked === pq.answer ? '✓ 正确' : '✗ 正确：' + torEsc(pq.answer)) + '</b><div style="margin-top:var(--sp-2)"><button type="button" class="btn primary small" data-action="tor-pack-quiz-next">下一题 →</button></div></div>' : '') +
          '</section>'
        }
      } else {
        var vcount = Object.keys(viewed).length
        body = '<section class="soft tor-card"><div class="between"><span class="chip">学习 · ' + words.length + ' 词</span><span class="chip">已标记 ' + vcount + ' / ' + words.length + '</span></div>' +
          '<div class="tor-wordlist">' + words.map(function (w, wi) {
            var has = !!viewed[w.kr]
            return '<div class="tor-wordrow' + (has ? ' is-done' : '') + '"><div class="tor-wordmain"><b class="korean">' + torEsc(w.kr) + '</b><span>' + torEsc(w.zh) + '</span>' +
              (w.example_kr ? '<small class="muted"><span class="korean">' + torEsc(w.example_kr) + '</span> · ' + torEsc(w.example_zh || '') + '</small>' : '') + '</div>' +
              '<span class="row tight">' + (C.audioMap && C.audioMap[w.kr] ? '<button type="button" class="icon-btn" data-say="' + torEsc(w.kr) + '" aria-label="播放">♪</button>' : '') +
              '<button type="button" class="icon-btn" data-action="tor-pack-known" data-pack="' + torEsc(pack.id) + '" data-kr="' + torEsc(w.kr) + '" aria-label="标记认识">' + (has ? '✓' : '○') + '</button>' +
              wordbookStar(w.kr, w.zh, '') + '</span></div>'
          }).join('') + '</div></section>'
      }
      return '<div class="page">' +
        pageHead({ back: '词包', eyebrow: 'Wordpack · ' + torEsc(pack.title), title: torEsc(pack.title), desc: torEsc(pack.desc) + ' · ' + words.length + ' 词，可学 / 闪卡 / 拼写 / 复习。' + (savedSpell ? ' 拼写最佳 ' + savedSpell.best + '%' : '') + (savedQuiz ? ' · 复习最佳 ' + savedQuiz.best + '%' : '') }) +
        '<div class="tor-tabs tor-tabs-wrap">' + tabs.map(function (t) {
          return '<button type="button" class="chip' + (mode === t[0] ? ' on' : '') + '" data-action="tor-pack-mode" data-mode="' + t[0] + '">' + t[1] + '</button>'
        }).join('') + '<button type="button" class="chip" data-nav="dictionary">查词典</button></div>' +
        '<div style="margin-top:var(--sp-3)">' + body + '</div>' +
        '<div class="footer-note">词包从本机 260 个主动词按主题自动归组（最多 18 词），不搬运 torikorean 词表；学习进度与拼写成绩只存本机。</div></div>'
    }
    // 词包首页
    var packTab = TOR_UI.packTab || 'packs'
    var totalViewed = 0
    packs.forEach(function (p) { totalViewed += Object.keys(state.wordpacks.viewed[p.id] || {}).length })
    var wbSpellHtml = ''
    if (TOR_UI.wbSpell) {
      var ws = TOR_UI.wbSpell
      if (ws.done) {
        var accW = ws.items.length ? Math.round(ws.correct / ws.items.length * 100) : 0
        wbSpellHtml = '<section class="soft tor-card"><div class="between"><h2>生词本拼写完成 · ' + accW + '%</h2><span class="chip">' + ws.correct + ' / ' + ws.items.length + '</span></div>' +
          '<div class="row wrap" style="margin-top:var(--sp-3)"><button class="btn primary small" data-action="tor-wb-spell-start">再来一轮</button><button class="btn ghost small" data-action="tor-wb-spell-exit">退出</button></div></section>'
      } else {
        var ww = ws.items[ws.idx]
        wbSpellHtml = '<section class="soft tor-card"><div class="between"><span class="chip">生词本拼写 ' + (ws.idx + 1) + ' / ' + ws.items.length + '</span><button class="btn ghost small" data-action="tor-wb-spell-exit">退出</button></div>' +
          '<div class="formula">' + torEsc(ww.zh || '（无释义）') + '</div>' +
          '<input id="torWbSpellInput" class="drill-input tor-input" type="text" autocomplete="off" value="' + torEsc(ws.input) + '" placeholder="写出韩语…">' +
          '<div class="row wrap" style="margin-top:var(--sp-2)"><button class="btn primary small" data-action="tor-wb-spell-check">检查</button></div>' +
          (ws.checked ? '<div class="practice-box feedback ' + (ws.ok ? 'ok' : 'bad') + '" style="margin-top:var(--sp-2)"><b>' + (ws.ok ? '✓ 正确' : '✗ 正确答案：' + torEsc(ww.kr)) + '</b><div style="margin-top:var(--sp-2)"><button class="btn primary small" data-action="tor-wb-spell-next">下一词 →</button></div></div>' : '') +
        '</section>'
      }
    }
    var expr = torExprFlat()
    var catTabs = [['idioms', '惯用语'], ['slang', '网络流行语'], ['loanwords', '外来词']]
    var cat = TOR_UI.exprCat || 'idioms'
    var exprHtml = '<section class="soft tor-card"><div class="between"><div><div class="eyebrow">活用表达</div><h2 style="margin-top:2px">' + torEsc((catTabs.filter(function (c) { return c[0] === cat })[0] || ['', ''])[1]) + ' · ' + expr.filter(function (e) { return e.cat === cat }).length + ' 条</h2></div><button class="btn ghost small" data-nav="dictionary">去词典 →</button></div>' +
      '<div class="tor-tabs tor-tabs-wrap" style="margin-top:var(--sp-2)">' + catTabs.map(function (c) {
        return '<button type="button" class="chip' + (cat === c[0] ? ' on' : '') + '" data-action="tor-expr-cat" data-cat="' + c[0] + '">' + c[1] + '</button>'
      }).join('') + '</div>' +
      '<div class="tor-expr-list">' + expr.filter(function (e) { return e.cat === cat }).map(function (e) {
        return '<div class="tor-expr-row"><div><b class="korean">' + torEsc(e.kr) + '</b><span class="small"> · ' + torEsc(e.zh) + '</span>' +
          '<div class="small korean" style="margin-top:2px">' + torEsc(e.example_kr) + '</div><div class="small muted">' + torEsc(e.example_zh) + ' · ' + torEsc(e.note || '') + '</div></div>' +
          '<span class="row tight">' + (C.audioMap && C.audioMap[e.kr] ? '<button class="icon-btn" data-say="' + torEsc(e.kr) + '" aria-label="播放表达">♪</button>' : '') +
          (C.audioMap && C.audioMap[e.example_kr] ? '<button class="icon-btn" data-say="' + torEsc(e.example_kr) + '" aria-label="播放例句">▸♪</button>' : '') +
          wordbookStar(e.kr, e.zh, '') + '</span></div>'
      }).join('') + '</div></section>'
    var spellHtml = wbSpellHtml || '<section class="soft tor-card"><div class="between"><div><div class="eyebrow">生词本</div><h2 style="margin-top:2px">拼写测试</h2></div><span class="chip">' + (state.wordbook || []).length + ' 词</span></div>' +
      '<p class="small muted" style="margin:8px 0 0">从生词本抽最多 10 个词，看中文写韩语；最好成绩：' + (state.wordpacks.stats.wbSpellBest != null ? state.wordpacks.stats.wbSpellBest + '%' : '—') + '。</p>' +
      '<div class="row wrap" style="margin-top:var(--sp-2)"><button class="btn primary small" data-action="tor-wb-spell-start"' + ((state.wordbook || []).length ? '' : ' disabled') + '>开始生词本拼写</button><button class="btn ghost small" data-nav="wordbook">回生词本</button></div></section>'
    var photoHtml = '<section class="soft tor-card"><div class="between"><div><div class="eyebrow">拍照做词卡</div><h2 style="margin-top:2px">选图 + 手动填词</h2></div><span class="chip">不接图像识别</span></div>' +
      '<p class="small muted" style="margin:8px 0 0">选一张照片做视觉记忆，韩语和中文由你自己填；图片只在本次显示，词卡文字会保存到自定义卡片。</p>' +
      '<input id="torPhotoInput" type="file" accept="image/*" data-native-hidden hidden class="tor-file"><label class="btn ghost small" for="torPhotoInput">选择照片</label>' +
      (TOR_UI.photoData ? '<img src="' + TOR_UI.photoData + '" alt="已选照片预览" class="tor-photo-preview">' : '') +
      '<div class="row wrap" style="margin-top:var(--sp-2)"><input id="torPhotoKr" class="drill-input tor-input" type="text" value="' + torEsc(TOR_UI.photoKr) + '" placeholder="韩语词，如 커피">' +
      '<input id="torPhotoZh" class="drill-input tor-input" type="text" value="' + torEsc(TOR_UI.photoZh) + '" placeholder="中文释义，如 咖啡"></div>' +
      '<button class="btn primary small" data-action="tor-photo-save" style="margin-top:var(--sp-2)">保存成自定义词卡</button>' +
    '</section>'
    var packTabs = [
      ['packs', '主题词包 ' + packs.length], ['expr', '活用表达 ' + expr.length],
      ['spell', '生词本拼写'], ['photo', '拍照词卡']
    ]
    var packBody = ''
    if (packTab === 'expr') packBody = exprHtml
    else if (packTab === 'spell') packBody = spellHtml
    else if (packTab === 'photo') packBody = photoHtml
    else {
      packBody = '<div class="quickgrid tor-two">' + packs.map(function (p) {
        var ws = torPackWords(p)
        var vn = Object.keys(state.wordpacks.viewed[p.id] || {}).length
        var sp = state.wordpacks.spell[p.id], qz = state.wordpacks.quiz[p.id]
        return '<button type="button" class="quick tor-pack-card" data-nav="wordpacks/' + torEsc(p.id) + '"><div class="t korean">' + torEsc(p.title) + '</div>' +
          '<div class="d tor-pack-desc">' + torEsc(p.desc) + '</div>' +
          '<div class="tor-pack-meta"><span>' + ws.length + ' 词 · 已标记 ' + vn + (sp ? ' · 拼写 ' + sp.best + '%' : '') + (qz ? ' · 复习 ' + qz.best + '%' : '') + '</span><span>进入 →</span></div></button>'
      }).join('') + '</div>' +
      '<p class="small muted" style="margin-top:var(--sp-2)">按生活主题挑一包，进入后按 学习 → 闪卡 → 拼写 → 复习 顺序走。</p>'
    }
    return '<div class="page">' +
      pageHead({ back: '今日', eyebrow: 'Wordpacks · 主题词包', title: '主题词包', desc: '12 个生活主题词包 + 36 条活用表达 + 词典 + 生词本拼写测试；每个词包可学、闪卡、拼写、复习。', right: '<span class="chip">已标记 ' + totalViewed + ' 词</span>' }) +
      '<div class="tor-tabs tor-tabs-wrap">' + packTabs.map(function (t) {
        return '<button type="button" class="chip' + (packTab === t[0] ? ' on' : '') + '" data-action="tor-pack-tab" data-tab="' + t[0] + '">' + t[1] + '</button>'
      }).join('') + '</div>' +
      '<div style="margin-top:var(--sp-3)">' + packBody + '</div>' +
      '<div class="footer-note">主题词包由本机词汇按主题自动归组；活用表达 36 条为自写原创，配离线合成音与例句；拍照做词卡不联网、不识别图片。</div></div>'
  }

  /* ---------- 90 秒短剧台词卡 ---------- */
  function skitsView(sceneId) {
    var scenes = torArr((torData().skits || {}).scenes)
    var s = sceneId ? scenes.filter(function (x) { return x.id === sceneId })[0] : null
    if (sceneId && !s) return '<div class="page">' + pageHead({ back: '短剧台词', title: '没有这段短剧', desc: '链接里的短剧不存在。' }) + '<button class="btn primary" data-nav="skits">回短剧列表</button></div>'
    if (!s) {
      return '<div class="page">' +
        pageHead({ back: '输出练习室', eyebrow: 'Skits · 90 秒短剧', title: '短剧台词卡', desc: '4 段原创 90 秒生活短剧，每段 6 句对白：逐句精听、跟读录音、看台词解析与句型提示。', right: '<span class="chip">' + scenes.length + ' 段</span>' }) +
        torGuide('短剧台词卡', '一段短剧只有 6 句，适合一次练完：先听整段，再逐句跟读录音，最后看每句的用法提示。', ['点开一段短剧', '点「整段连播」听一遍，再逐句听并跟读', '跟读录音后回放，最后标记已练'], '去输出练习室', 'studio') +
        '<div class="quickgrid tor-two">' + scenes.map(function (x) {
          var done = state.studio.skits && state.studio.skits[x.id]
          return '<button type="button" class="quick' + (done ? ' is-read' : '') + '" data-nav="skits/' + torEsc(x.id) + '"><div class="t korean">' + torEsc(x.title) + '</div><div class="d">' + torEsc(x.zh) + ' · ' + x.lines.length + ' 句 · 90 秒 · ' + (done ? '已练' : '未练') + '</div></button>'
        }).join('') + '</div>' +
        '<div class="footer-note">短剧对白与用法提示为 0.35.0 自写原创，不搬运 torikorean 或影视台词；音频随包离线合成。</div></div>'
    }
    var showNote = TOR_UI.skitNote !== false
    var done = state.studio.skits && state.studio.skits[s.id]
    var taskId = 'tor-skit-' + s.id
    var recHere = !!(recUrl && recMeta && recMeta.task === taskId)
    var all = s.lines.map(function (l) { return l.kr })
    return '<div class="page">' +
      pageHead({ back: '短剧台词', eyebrow: 'Skits · 90 秒 · ' + s.lines.length + ' 句', title: s.title, desc: s.zh + ' · 逐句听、跟读录音、看用法提示。', right: '<span class="chip">' + (done ? '已练' : '未练') + '</span>' }) +
      '<div class="reading-toolbar">' +
        '<button type="button" class="btn primary small" data-action="tor-skit-playall" data-id="' + torEsc(s.id) + '">▶ 整段连播</button>' +
        '<button type="button" class="btn ghost small" data-action="tor-skit-note">' + (showNote ? '隐藏用法提示' : '显示用法提示') + '</button>' +
        '<button type="button" class="btn ' + (recording ? 'primary' : 'ghost') + ' small" data-action="tor-skit-rec" data-id="' + torEsc(s.id) + '">' + (recording ? '■ 停止跟读录音' : recHere ? '↺ 重录跟读' : '● 跟读录音') + '</button>' +
        (recHere ? '<button type="button" class="btn ghost small" data-action="play-mine">▶ 回放我的</button>' : '') +
        '<button type="button" class="btn ' + (done ? 'ghost' : 'primary') + ' small" data-action="tor-skit-done" data-id="' + torEsc(s.id) + '">' + (done ? '✓ 已练，再练一遍' : '标记已练') + '</button>' +
      '</div>' + (recording && recMeta && recMeta.task === taskId ? '<span id="recStatus" class="tiny muted">录音中…（跟读台词，只存本机）</span>' : '') +
      '<section class="soft reading-lines" style="margin-top:var(--sp-3)">' + s.lines.map(function (l, i) {
        return '<div class="reading-line"><span class="reading-n">' + torEsc(l.who || (i % 2 ? 'B' : 'A')) + '</span>' +
          '<div class="reading-copy"><div class="korean reading-kr">' + torEsc(l.kr) + '</div><div class="small muted">' + torEsc(l.zh) + '</div>' +
          (showNote && l.note ? '<div class="tiny muted" style="margin-top:2px">💡 ' + torEsc(l.note) + '</div>' : '') + '</div>' +
          '<div class="reading-actions">' + (C.audioMap && C.audioMap[l.kr] ? '<button class="icon-btn" data-say="' + torEsc(l.kr) + '" aria-label="播放第 ' + (i + 1) + ' 句">♪</button>' : '') +
          '<button type="button" class="chip" data-nav="' + torEsc(decodeHref(l.kr, l.zh, s.title)) + '">拆读</button></div></div>'
      }).join('') + '</section>' +
      torGuide('90 秒短剧怎么练', '每段 6 句，完整念一遍约 90 秒；先听、再跟读、再看提示。', ['点「整段连播」听节奏', '逐句点 ♪ 模仿语调', '打开跟读录音读一遍并回放对比'], '去听后复述', 'studio') +
      '<div class="footer-note">台词与中文为自写原创；录音只保存在本机，不上传。整段连播使用随包离线音轨（' + all.length + ' 句）。</div></div>'
  }

  /* ---------- 打字 5 关 / 主题打字 / 60 秒街机 ---------- */
  var torTypeTimer = null
  var torChalTimer = null
  function torTypeItems(level) {
    var pool = typingPool()
    if (level === 1) {
      var letters = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅎ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅊ', 'ㅏ', 'ㅓ', 'ㅗ', 'ㅜ', 'ㅡ', 'ㅣ']
      return shuffle(letters).slice(0, 10).map(function (ch) { return { kr: ch, zh: '字母 · ' + ch } })
    }
    if (level === 2) {
      var syl = ['가', '나', '다', '라', '마', '바', '사', '아', '자', '차', '카', '타', '파', '하', '고', '구', '기', '노', '누', '니', '도', '두', '모', '무', '보', '부']
      return shuffle(syl).slice(0, 10).map(function (ch) { return { kr: ch, zh: '音节 · ' + ch } })
    }
    if (level === 3) {
      return shuffle(pool).slice(0, 8).map(function (w) { return { kr: w.kr, zh: w.zh } })
    }
    if (level === 4) {
      var phrases = [
        ['안녕하세요', '你好'], ['감사합니다', '谢谢'], ['잘 먹겠습니다', '我开动了'], ['사랑해요', '我爱你'],
        ['괜찮아요', '没关系'], ['죄송합니다', '对不起'], ['오늘 날씨가 좋아요', '今天天气好'], ['만나서 반가워요', '很高兴见到你']
      ]
      return shuffle(phrases).map(function (p) { return { kr: p[0], zh: p[1] } })
    }
    var paras = [
      ['오늘은 날씨가 좋아요 그리고 기분이 좋아요', '今天天气好，心情也好'],
      ['저는 아침에 커피를 마셔요 그리고 학교에 가요', '我早上喝咖啡，然后去学校'],
      ['주말에 친구와 영화를 봐요 그리고 같이 저녁을 먹어요', '周末和朋友看电影，然后一起吃晚饭']
    ]
    return paras.map(function (p) { return { kr: p[0], zh: p[1] } })
  }
  function torTypeCompose(keys) {
    var parts = [], cur = []
    for (var i = 0; i < keys.length; i++) {
      if (keys[i] === ' ') { parts.push(typingCompose(cur)); cur = [] }
      else cur.push(keys[i])
    }
    parts.push(typingCompose(cur))
    return parts.join(' ')
  }
  function torTypeStopTimer() {
    if (torTypeTimer) { clearInterval(torTypeTimer); torTypeTimer = null }
  }
  function torTypeFinish() {
    var run = TOR_UI.typeRun
    if (!run || run.done && run._saved) return
    torTypeStopTimer()
    run.done = true
    if (run._saved) return
    run._saved = true
    var secs = Math.max(1, Math.round((Date.now() - run.startedAt) / 1000))
    var chars = 0
    ;(run.results || []).forEach(function (r) { chars += String(r.kr || '').length })
    var okN = (run.results || []).filter(function (r) { return r.ok }).length
    var cpm = Math.round(chars / secs * 60)
    var acc = run.results && run.results.length ? Math.round(okN / run.results.length * 100) : 0
    run.cpm = cpm
    run.accuracy = acc
    state.studio.typeRuns = (state.studio.typeRuns || []).concat([{ at: new Date().toISOString(), level: run.level, arcade: !!run.arcade, cpm: cpm, accuracy: acc, seconds: secs, items: (run.results || []).length }]).slice(-20)
    if (run.arcade && cpm > (state.studio.arcadeBest || 0)) state.studio.arcadeBest = cpm
    torPractice(run.arcade ? 'arcade' : 'typeclub', 1)
    save()
    render()
  }
  function torTypeTimerStart(run) {
    torTypeStopTimer()
    torTypeTimer = setInterval(function () {
      if (!TOR_UI.typeRun || TOR_UI.typeRun !== run || run.done) { torTypeStopTimer(); return }
      var el = document.getElementById('torArcadeTimer')
      if (el && run.endAt) el.textContent = Math.max(0, Math.ceil((run.endAt - Date.now()) / 1000)) + ' 秒'
      if (run.endAt && Date.now() >= run.endAt) torTypeFinish()
    }, 300)
  }
  function torTypeClubStart(level, arcade) {
    var items = arcade ? shuffle(typingPool()).slice(0, 30) : torTypeItems(Number(level) || 1)
    if (!items.length) { toast('词库为空，先学习词汇'); return }
    if (!arcade) items = items.map(function (w) { return { kr: w.kr, zh: w.zh } })
    var now = Date.now()
    TOR_UI.typeRun = { level: Number(level) || 1, arcade: !!arcade, items: items, idx: 0, keys: [], results: [], feedback: null, done: false, startedAt: now, endAt: arcade ? now + 60000 : 0, _saved: false }
    torTypeTimerStart(TOR_UI.typeRun)
    render()
  }
  function torTypeNext() {
    var run = TOR_UI.typeRun
    if (!run || run.done) return
    run.idx++
    run.keys = []
    run.feedback = null
    if (run.arcade && Date.now() >= run.endAt) { torTypeFinish(); return }
    if (run.idx >= run.items.length) { torTypeFinish(); return }
    render()
  }
  function torTypeEvaluate() {
    var run = TOR_UI.typeRun
    if (!run || run.done) return
    var item = run.items[run.idx]
    if (!item) return
    var input = torTypeCompose(run.keys)
    if (input.length < item.kr.length) { run.feedback = 'bad'; render(); return }
    var ok = input === item.kr
    if (ok) {
      run.feedback = 'ok'
      run.results.push({ kr: item.kr, ok: true })
      var stamp = run
      setTimeout(function () { if (TOR_UI.typeRun === stamp && !stamp.done) torTypeNext() }, 320)
      render()
    } else {
      run.feedback = 'bad'
      run.results.push({ kr: item.kr, ok: false, wrong: input })
      render()
    }
  }
  function torTypeKey(jamo) {
    var run = TOR_UI.typeRun
    if (!run || run.done || run.feedback === 'ok') return
    run.keys.push(jamo)
    var item = run.items[run.idx]
    var input = torTypeCompose(run.keys)
    if (input.length >= item.kr.length) torTypeEvaluate()
    else { run.feedback = null; render() }
  }
  function torTypeBack() {
    var run = TOR_UI.typeRun
    if (!run || run.done || run.feedback === 'ok') return
    if (!run.keys.length) return
    run.keys.pop(); run.feedback = null; render()
  }
  function torTypeSkip() {
    var run = TOR_UI.typeRun
    if (!run || run.done) return
    if (!run.arcade) run.results.push({ kr: run.items[run.idx].kr, ok: false, skipped: true })
    torTypeNext()
  }
  function typeclubView() {
    var run = TOR_UI.typeRun
    var best = state.studio.arcadeBest || 0
    if (run) {
      if (run.done) {
        return '<div class="page typing-page">' +
          pageHead({ back: '打字闯关', eyebrow: 'Typing Club · ' + (run.arcade ? '60 秒街机' : '第 ' + run.level + ' 关') + ' · 结果', title: (run.arcade ? '60 秒得分' : '本关完成'), desc: '正确率 ' + (run.accuracy || 0) + '% · 速度 ' + (run.cpm || 0) + ' 字/分 · 完成 ' + ((run.results || []).length) + ' 项。' }) +
          '<section class="soft tor-card"><div class="statgrid">' +
            '<div class="stat"><div class="n">' + (run.accuracy || 0) + '%</div><div class="k">正确率</div></div>' +
            '<div class="stat"><div class="n">' + (run.cpm || 0) + '</div><div class="k">字/分钟</div></div>' +
            '<div class="stat"><div class="n">' + ((run.results || []).filter(function (r) { return r.ok }).length) + '</div><div class="k">打对</div></div>' +
            '<div class="stat"><div class="n">' + best + '</div><div class="k">街机最佳</div></div>' +
          '</div>' +
          '<div class="row wrap" style="margin-top:var(--sp-3)">' +
            '<button type="button" class="btn primary small" data-action="tor-type-start" data-level="' + (run.level || 1) + '">再来一次</button>' +
            '<button type="button" class="btn ghost small" data-action="tor-arcade-start">60 秒街机</button>' +
            '<button type="button" class="btn ghost small" data-action="tor-type-exit">回打字闯关</button>' +
          '</div></section>' +
          '<div class="footer-note">打字数据只存本机最近 20 次；速度按「打过字符数 / 用时」估算。</div></div>'
      }
      var item = run.items[run.idx]
      var input = torTypeCompose(run.keys)
      var tchars = item.kr.split('')
      var targetHtml = tchars.map(function (ch, i) {
        var cls = i < input.length ? (input[i] === ch ? 'ok' : 'bad') : 'pending'
        if (run.feedback === 'ok') cls = 'ok'
        return '<span class="typing-ch ' + cls + '">' + torEsc(ch) + '</span>'
      }).join('')
      var kbRows = TYPING_ROWS.map(function (row) {
        return '<div class="typing-kb-row">' + row.map(function (k) {
          return '<button type="button" class="typing-key korean" data-action="tor-type-key" data-jamo="' + torEsc(k[0]) + '"><b>' + torEsc(k[0]) + '</b><small>' + torEsc(k[1]) + '</small></button>'
        }).join('') + '</div>'
      }).join('')
      return '<div class="page typing-page">' +
        pageHead({ back: '打字闯关', eyebrow: run.arcade ? 'Arcade · 60 秒' : 'Typing Club · 第 ' + run.level + ' 关 · ' + (run.idx + 1) + ' / ' + run.items.length, title: run.arcade ? '60 秒打字街机' : '打字闯关', desc: run.arcade ? '限时 60 秒，尽量多打对词；打对立即进下一个词。' : '按 2-set 键位把屏幕上的内容打出来；打满自动判断，可退格重来。', right: run.arcade ? '<span class="chip" id="torArcadeTimer">' + Math.max(0, Math.ceil((run.endAt - Date.now()) / 1000)) + ' 秒</span>' : '<span class="chip">' + run.idx + ' / ' + run.items.length + '</span>' }) +
        '<section class="soft typing-card">' +
          '<div class="between"><span class="tiny muted">' + (run.arcade ? '已打对 ' + (run.results || []).filter(function (r) { return r.ok }).length + ' 个' : '第 ' + (run.idx + 1) + ' / ' + run.items.length + ' 项 · ' + item.kr.length + ' 字符') + '</span>' +
          (C.audioMap && C.audioMap[item.kr] ? '<button class="play" data-say="' + torEsc(item.kr) + '" aria-label="听发音">♪</button>' : '') + '</div>' +
          '<div class="typing-zh">' + torEsc(item.zh) + '</div>' +
          '<div class="typing-target korean" aria-label="目标文本">' + targetHtml + '</div>' +
          '<div class="typing-input-line"><span class="tiny muted">你打的</span><span class="typing-typed korean">' + (input ? torEsc(input) : '—') + '</span></div>' +
          (run.feedback === 'ok' ? '<div class="practice-box feedback ok" style="margin-top:var(--sp-2)"><b>✓ 正确</b> 马上下一项…</div>' : '') +
          (run.feedback === 'bad' ? '<div class="practice-box feedback bad" style="margin-top:var(--sp-2)"><b>✗ 还不对</b> 对照目标，退格改一改再试。' + (run.arcade ? ' <button class="btn ghost small" data-action="tor-type-skip">跳过</button>' : '') + '</div>' : '') +
        '</section>' +
        '<section class="typing-pad" aria-label="2-set 韩文键盘">' + kbRows +
          '<div class="typing-kb-row typing-kb-tools">' +
            '<button type="button" class="typing-tool" data-action="tor-type-space">空格</button>' +
            '<button type="button" class="typing-tool" data-action="tor-type-back">⌫ 退格</button>' +
            '<button type="button" class="typing-tool" data-action="tor-type-skip">跳过</button>' +
            '<button type="button" class="typing-tool ghost" data-action="tor-type-submit">检查</button>' +
          '</div>' +
        '</section>' +
        '<div class="row wrap" style="margin-top:var(--sp-2)"><button type="button" class="btn ghost small" data-action="tor-type-exit">← 退出当前关</button></div>' +
        '<div class="footer-note">键帽下方小字是对应电脑键位；复合元音与双收音按顺序连按。60 秒街机使用听过的词汇池随机出词，成绩写入仪表盘。</div></div>'
    }
    var levels = [
      [1, '第 1 关 · 字母', '单个辅音 / 元音键位热身'],
      [2, '第 2 关 · 音节', '简单音节拼合'],
      [3, '第 3 关 · 单词', '本机词汇池随机 8 词'],
      [4, '第 4 关 · 短句', '常用短句，含空格'],
      [5, '第 5 关 · 段落', '两小句连打，练节奏']
    ]
    var passed = {}
    ;(state.studio.typeRuns || []).forEach(function (r) { if (!r.arcade && r.accuracy >= 80) passed[r.level] = true })
    var recent = (state.studio.typeRuns || []).slice(-5).reverse()
    return '<div class="page typing-page">' +
      pageHead({ back: '输出练习室', eyebrow: 'Typing Club · 5 关 + 街机', title: '打字闯关', desc: '从字母到段落 5 关键盘闯关，外加 60 秒打字街机；成绩进入输出练习仪表盘。', right: '<span class="chip">街机最佳 ' + best + '</span>' }) +
      torGuide('打字闯关', '第一次先把屏幕键盘和 2-set 键位记熟，再挑战 60 秒街机。', ['按 1 → 5 关顺序打，每关 ≥80% 算通过', '每关都有屏幕键盘，也可以用电脑键盘直接输入', '想冲速度就开 60 秒街机，成绩会记录'], '去原打字页', 'typing') +
      '<section class="soft tor-card"><div class="quickgrid tor-two">' + levels.map(function (lv) {
        return '<button type="button" class="quick' + (passed[lv[0]] ? ' is-read' : '') + '" data-action="tor-type-start" data-level="' + lv[0] + '"><div class="t">' + lv[1] + (passed[lv[0]] ? ' ✓' : '') + '</div><div class="d">' + lv[2] + '</div></button>'
      }).join('') + '</div>' +
      '<div class="row wrap" style="margin-top:var(--sp-3)"><button type="button" class="btn primary small" data-action="tor-arcade-start">▶ 开始 60 秒打字街机</button><button type="button" class="btn ghost small" data-nav="typing">原打字页 10 词</button></div></section>' +
      (recent.length ? '<section class="soft tor-card" style="margin-top:var(--sp-3)"><h3 style="margin:0">最近打字记录</h3><div class="tor-sentfavs" style="margin-top:var(--sp-2)">' + recent.map(function (r) {
        return '<div class="tor-sentfav"><div><b>' + (r.arcade ? '60 秒街机' : '第 ' + r.level + ' 关') + '</b> <span class="small muted">' + r.cpm + ' 字/分 · ' + r.accuracy + '% · ' + r.items + ' 项</span></div><span class="tiny muted">' + torEsc(String(r.at || '').slice(5, 16).replace('T', ' ')) + '</span></div>'
      }).join('') + '</div></section>' : '') +
      '<div class="footer-note">所有打字只在本机进行；题目来自本机字母表与词汇池，不联网、不上传击键内容。</div></div>'
  }

  /* ---------- 30 天贴纸墙 / 毕业卡 / 二周目挑战 ---------- */
  function torChalStopTimer() { if (torChalTimer) { clearInterval(torChalTimer); torChalTimer = null } }
  function torChalStart(mode) {
    var lab = torArr((torData().grammarPlus || {}).lab)
    var items = shuffle(lab.slice()).slice(0, 10).map(function (q) { return Object.assign({}, q) })
    if (!items.length) { toast('没有题目'); return }
    var run = { mode: mode || 'perfect', items: items, idx: 0, picked: null, ok: null, orderPicked: [], orderPool: items[0] && items[0].type === 'order' ? shuffle((items[0].tokens || []).slice()) : [], marks: [], done: false, startedAt: Date.now(), endAt: mode === 'timed' ? Date.now() + 120000 : 0, passed: false, _saved: false }
    TOR_UI.challenge = run
    torChalStopTimer()
    if (mode === 'timed') {
      torChalTimer = setInterval(function () {
        if (!TOR_UI.challenge || TOR_UI.challenge !== run || run.done) { torChalStopTimer(); return }
        var el = document.getElementById('torChalTimer')
        if (el) el.textContent = Math.max(0, Math.ceil((run.endAt - Date.now()) / 1000)) + ' 秒'
        if (Date.now() >= run.endAt) torChalFinish(false)
      }, 400)
    }
    render()
  }
  function torChalFinish(timeout) {
    var run = TOR_UI.challenge
    if (!run || run.done) return
    torChalStopTimer()
    run.done = true
    var correct = (run.marks || []).filter(function (m) { return m.ok }).length
    var total = run.items.length
    if (run.mode === 'perfect') run.passed = !timeout && correct === total
    else if (run.mode === 'timed') run.passed = !timeout && (run.marks || []).length === total
    else run.passed = !timeout && correct >= Math.ceil(total * 0.8)
    run.accuracy = total ? Math.round(correct / total * 100) : 0
    if (!run._saved) {
      run._saved = true
      state.ngplus.mode = run.mode
      state.ngplus.runs = (state.ngplus.runs || []).concat([{ mode: run.mode, score: correct, total: total, pass: run.passed, at: new Date().toISOString() }]).slice(-20)
      torPractice('challenge', 1)
      save()
    }
    render()
  }
  function torChalAdvance() {
    var run = TOR_UI.challenge
    if (!run || run.done) return
    run.idx++
    run.picked = null
    run.ok = null
    run.orderPicked = []
    var q = run.items[run.idx]
    run.orderPool = q && q.type === 'order' ? shuffle((q.tokens || []).slice()) : []
    if (run.idx >= run.items.length) {
      if (run.mode === 'timed') torChalStopTimer()
      run.done = false
      torChalFinish(false)
      return
    }
    render()
  }
  function torChalPick(choice) {
    var run = TOR_UI.challenge
    if (!run || run.done || run.ok != null) return
    var q = run.items[run.idx]
    if (!q) return
    var ok = choice === q.answer
    run.picked = choice
    run.ok = ok
    run.marks.push({ id: q.id, ok: ok })
    render()
  }
  function torChalOrderCheck() {
    var run = TOR_UI.challenge
    if (!run || run.done || run.ok != null) return
    var q = run.items[run.idx]
    if (!q || q.type !== 'order') return
    var ok = torNorm((run.orderPicked || []).join(' ')) === torNorm(q.answer)
    run.ok = ok
    run.picked = (run.orderPicked || []).join(' ')
    run.marks.push({ id: q.id, ok: ok })
    render()
  }
  function challengeView() {
    var run = TOR_UI.challenge
    var totalRuns = (state.ngplus.runs || []).length
    if (run) {
      if (run.done) {
        var wrong = (run.marks || []).filter(function (m) { return !m.ok }).map(function (m) {
          var q = run.items.filter(function (x) { return x.id === m.id })[0] || {}
          return '<div class="phono-error"><span class="k">' + torEsc(q.id) + '</span><span>' + torEsc(q.prompt) + ' · 答案 <b>' + torEsc(q.answer) + '</b></span><span class="tiny muted">' + torEsc(q.explain || '') + '</span></div>'
        }).join('')
        return '<div class="page">' +
          pageHead({ back: '二周目挑战', eyebrow: 'Ng+ · ' + run.mode + ' · 结果', title: run.passed ? '挑战通过' : '这次没过', desc: '正确率 ' + run.accuracy + '% · 答对 ' + run.marks.filter(function (m) { return m.ok }).length + ' / ' + run.items.length + (run.mode === 'perfect' ? ' · 全对模式必须 10/10' : (run.mode === 'timed' ? ' · 限时 120 秒内完成' : ' · 无提示模式 ≥80%')) }) +
          '<section class="soft tor-card"><h2>' + (run.passed ? '🏅 通过 ' + (run.mode === 'perfect' ? '全对' : (run.mode === 'timed' ? '限时' : '无提示')) + '挑战' : '错题回顾') + '</h2>' +
          (run.mode === 'nohint' && wrong ? '<div class="tor-quiz-list" style="margin-top:var(--sp-2)">' + wrong + '</div>' : (wrong ? '<div class="tor-quiz-list" style="margin-top:var(--sp-2)">' + wrong + '</div>' : '<p class="small muted" style="margin-top:var(--sp-2)">全部答对，没有错题。</p>')) +
          '<div class="row wrap" style="margin-top:var(--sp-3)"><button class="btn primary small" data-action="tor-chal-start" data-mode="' + torEsc(run.mode) + '">再来一次</button><button class="btn ghost small" data-action="tor-chal-exit">回挑战页</button></div></section></div>'
      }
      var q = run.items[run.idx]
      var answered = run.ok != null
      var body = ''
      if (q.type === 'order') {
        body = '<div class="formula">' + torEsc(q.prompt) + '</div>' +
          '<div class="tor-order-built korean">' + ((run.orderPicked || []).join(' ') || '点词排序') + '</div>' +
          '<div class="row wrap" style="margin-top:var(--sp-2)">' + (run.orderPool || []).map(function (tok, ti) {
            return '<button type="button" class="chip korean" data-action="tor-chal-token" data-i="' + ti + '"' + (answered ? ' disabled' : '') + '>' + torEsc(tok) + '</button>'
          }).join('') + '</div>' +
          (!answered ? '<div class="row wrap" style="margin-top:var(--sp-3)"><button class="btn primary small" data-action="tor-chal-check">检查</button><button class="btn ghost small" data-action="tor-chal-clear">清空</button></div>' : '')
      } else {
        body = '<div class="formula">' + torEsc(q.prompt) + '</div><div class="tor-options">' + (q.options || []).map(function (opt) {
          var cls = 'btn ghost'
          if (answered) { if (opt === q.answer) cls += ' ok'; else if (opt === run.picked) cls += ' bad' }
          return '<button type="button" class="' + cls + '" data-action="tor-chal-pick" data-choice="' + torEsc(opt) + '"' + (answered ? ' disabled' : '') + '>' + torEsc(opt) + '</button>'
        }).join('') + '</div>'
      }
      var fb = answered ? '<div class="practice-box feedback ' + (run.ok ? 'ok' : 'bad') + '" style="margin-top:var(--sp-3)"><b>' + (run.ok ? '✓ 正确' : '✗ 答案：' + torEsc(q.answer)) + '</b>' +
        (run.mode === 'nohint' ? '' : '<p class="small" style="margin:var(--sp-1) 0 0">' + torEsc(q.explain || '') + '</p>') +
        '<div style="margin-top:var(--sp-2)"><button class="btn primary small" data-action="tor-chal-next">' + (run.idx >= run.items.length - 1 ? '结算 →' : '下一题 →') + '</button></div></div>' : ''
      return '<div class="page">' +
        pageHead({ back: '二周目挑战', eyebrow: 'Ng+ · ' + (run.mode === 'perfect' ? '全对模式' : run.mode === 'timed' ? '限时模式' : '无提示模式') + ' · ' + (run.idx + 1) + ' / ' + run.items.length, title: '二周目挑战', desc: run.mode === 'perfect' ? '10 题必须全对才算通过。' : run.mode === 'timed' ? '120 秒内完成 10 题。' : '10 题隐藏解析，答完再回顾，≥80% 通过。', right: run.mode === 'timed' ? '<span class="chip" id="torChalTimer">' + Math.max(0, Math.ceil((run.endAt - Date.now()) / 1000)) + ' 秒</span>' : '<span class="chip">' + run.idx + ' / ' + run.items.length + '</span>' }) +
        '<div class="sessionbar"><span>' + (run.idx + 1) + ' / ' + run.items.length + '</span><div class="bar"><i style="width:' + fillWidth(Math.round(run.idx / run.items.length * 100)) + '%"></i></div><span>' + torEsc(run.mode) + '</span></div>' +
        '<section class="card flash"><div class="meta"><span class="chip">' + (q.chapter || '综合') + '</span></div>' + body + fb + '</section></div>'
    }
    var logKeys = Object.keys(state.log || {}).filter(function (k) { return state.log[k] && Number(state.log[k].n) > 0 })
    var stickerN = Math.min(30, logKeys.length)
    var day = dayIndex()
    var grad = day >= 30 || stickerN >= 30
    var cells = ''
    for (var i = 1; i <= 30; i++) {
      var on = i <= stickerN
      cells += '<div class="tor-sticker' + (on ? ' on' : '') + '" aria-label="第 ' + i + ' 天' + (on ? ' 已打卡' : ' 未打卡') + '">' + (on ? '★' : i) + '</div>'
    }
    var modes = [
      ['perfect', '全对模式', '10 题必须全部答对才算通过'],
      ['timed', '限时模式', '120 秒内做完 10 题'],
      ['nohint', '无提示模式', '答题时不显示解析，答完再回顾，≥80% 通过']
    ]
    return '<div class="page">' +
      pageHead({ back: '今日', eyebrow: 'Challenge · 二周目与毕业', title: '二周目挑战', desc: '30 天贴纸墙、毕业卡，以及全对 / 限时 / 无提示三种二周目挑战。', right: '<span class="chip">已打卡 ' + stickerN + ' / 30</span>' }) +
      '<section class="soft tor-card"><div class="between"><div><div class="eyebrow">30 天贴纸墙</div><h2 style="margin-top:2px">' + (grad ? '🎓 已获得毕业卡' : '每天学完点亮一枚贴纸') + '</h2></div><span class="chip">' + stickerN + ' / 30 天</span></div>' +
        '<div class="tor-stickergrid">' + cells + '</div>' +
        (grad ? '<div class="tor-gradcard"><b>30 天韩语入门 · 毕业卡</b><span>已连续打卡 ' + stickerN + ' 天 · 完成 ' + day + ' 天主线</span></div>' : '') +
      '</section>' +
      '<section class="soft tor-card" style="margin-top:var(--sp-3)"><div class="between"><div><div class="eyebrow">二周目</div><h2 style="margin-top:2px">3 种更严模式</h2></div><span class="chip">' + totalRuns + ' 次记录</span></div>' +
        '<div class="tor-mode-list" style="margin-top:var(--sp-2)">' + modes.map(function (m) {
          var last = (state.ngplus.runs || []).filter(function (r) { return r.mode === m[0] }).slice(-1)[0]
          return '<button type="button" class="quick" data-action="tor-chal-start" data-mode="' + m[0] + '"><div class="t">' + m[1] + (last && last.pass ? ' ✓' : '') + '<span class="chip">开始 →</span></div><div class="d">' + m[2] + (last ? ' · 最近 ' + last.score + '/' + last.total + (last.pass ? ' 通过' : ' 未过') : '') + '</div></button>'
        }).join('') + '</div></section>' +
      ((state.ngplus.runs || []).length ? '<section class="soft" style="margin-top:var(--sp-3)"><h3 style="margin:0">挑战记录</h3><div class="tor-sentfavs" style="margin-top:var(--sp-2)">' + (state.ngplus.runs || []).slice(-8).reverse().map(function (r) {
        return '<div class="tor-sentfav"><div><b>' + torEsc(r.mode) + '</b> <span class="small muted">' + r.score + '/' + r.total + ' · ' + (r.pass ? '通过' : '未过') + '</span></div><span class="small muted">' + torEsc(String(r.at || '').slice(5, 16).replace('T', ' ')) + '</span></div>'
      }).join('') + '</div></section>' : '') +
      '<details class="soft tor-guide-fold" style="margin-top:var(--sp-3)"><summary>二周目方法：用三种更严格模式重刷语法与阅读题，不用重新学</summary><p class="small muted" style="margin:var(--sp-2) 0 0">完成 30 天主路线后开启；选一种模式开始 10 题挑战，通过后记录会保留在挑战记录里。想看延展路线可点 <button type="button" class="btn ghost small" data-nav="post30">30 天后延展</button></p></details>' +
      '<div class="footer-note">贴纸墙按本机有练习记录的天数点亮（最多 30 枚）；二周目题目来自自写语法练习库。</div></div>'
  }

  /* ---------- 0.40.0 全阶段课程 / 写作 / 模考 / 文化 ---------- */
  function courseTodayCard() {
    var lv = courseLevelById(state.course && state.course.level)
    var list = courseUnitsOf(lv.id)
    var done = list.filter(function (u) { return courseUnitDone(u.id) }).length
    var next = nextCourseUnit(lv.id)
    var pct = list.length ? Math.round(done / list.length * 100) : 0
    return '<section class="card course-today">' +
      '<div class="between course-today-head"><div class="course-today-copy"><span class="eyebrow">全阶段课程 · 不再限于 30 天</span>' +
        '<h2>' + esc(lv.title) + ' · ' + esc(lv.topik) + '</h2>' +
        '<p class="small muted">' + esc(lv.summary) + '</p></div>' +
        '<button type="button" class="btn ghost small" data-nav="placement">分级测试</button></div>' +
      '<div class="goalline course-today-goal"><span>' + esc(lv.id) + ' 进度</span><div class="bar"><i style="transform:scaleX(' + Math.max(0, Math.min(1, pct / 100)) + ')"></i></div><span class="goalnum">' + done + '/' + list.length + ' 单元</span></div>' +
      '<div class="course-today-actions">' +
        (next ? '<button type="button" class="btn primary course-today-main" data-nav="course/' + esc(next.id) + '">' + (done ? '继续下一单元' : '开始第一单元') + ' · ' + esc(next.title) + '</button>' : '<button type="button" class="btn primary course-today-main" data-nav="course">查看全部课程</button>') +
        '<button type="button" class="btn ghost" data-nav="course">6 级课程总览</button>' +
        '<button type="button" class="btn ghost" data-nav="exam">TOPIK 模拟考</button>' +
        '<button type="button" class="btn ghost" data-nav="writinglab">写作实验室</button>' +
      '</div>' +
      '<div class="course-today-links">' +
        '<button type="button" class="btn ghost small" data-nav="grammarcat">语法库 ' + GRAMMAR_ALL.length + '</button>' +
        '<button type="button" class="btn ghost small" data-nav="vocabcat">分级词库 ' + VOCAB_LEVEL_ALL.length + '</button>' +
        '<button type="button" class="btn ghost small" data-nav="culture">文化与汉字词</button>' +
        '<button type="button" class="btn ghost small" data-nav="textbooks">教材对标</button>' +
      '</div>' +
      '<p class="small muted course-today-note">30 天主线仍保留在下方，可随时回看；长期学习按 6 级课程继续推进。</p>' +
    '</section>'
  }

  function courseView(param) {
    if (param) return courseUnitView(param)
    var curLv = (state.course && state.course.level) || 'L1'
    return '<div class="page course-page">' +
      pageHead({ back: '今日', title: '全阶段课程', eyebrow: '6 级 · 24 单元 · 教材对标', desc: '从 40 音入门到 TOPIK 6 级。内容为项目原创，按主流教材知识点与等级结构组织，不复制教材原文与题目。' }) +
      '<section class="zone">' + zoneHead('01', '我的起点', '当前主线与快捷入口') +
        '<div class="soft course-intro">' +
          '<div class="row wrap course-intro-actions"><button type="button" class="btn primary" data-nav="placement">先做分级测试</button><button type="button" class="btn ghost" data-nav="textbooks">看教材对标</button><button type="button" class="btn ghost" data-nav="exam">去模拟考</button></div>' +
          '<p class="small muted course-intro-note">当前主线：' + esc(courseLevelById(curLv).title) + ' · 已完成 ' + COURSE_UNITS.filter(function (u) { return courseUnitDone(u.id) }).length + ' / ' + COURSE_UNITS.length + ' 单元</p>' +
        '</div>' +
      '</section>' +
      '<section class="zone">' + zoneHead('02', '六级课程', '6 个等级 · 24 个单元') +
        COURSE_LEVELS.map(function (lv) {
          var list = courseUnitsOf(lv.id)
          var done = list.filter(function (u) { return courseUnitDone(u.id) }).length
          var isCur = lv.id === curLv
          return '<section class="soft course-level' + (isCur ? ' is-current' : '') + '">' +
            '<div class="between course-level-head"><div class="course-level-copy"><span class="eyebrow">' + esc(lv.id) + ' · ' + esc(lv.topik) + ' · 目标 ' + lv.vocabTarget + ' 词 / ' + lv.grammarTarget + ' 语法</span>' +
              '<h2 class="course-level-title">' + esc(lv.title) + ' <span class="korean small muted">' + esc(lv.titleKr) + '</span></h2>' +
              '<p class="small muted course-level-desc">' + esc(lv.summary) + '</p>' +
              '<p class="small muted course-level-books">教材：' + esc(lv.books) + '</p></div>' +
              '<span class="chip">' + done + '/' + list.length + ' 单元</span></div>' +
            '<div class="course-unit-grid">' + list.map(function (u) {
              var d = courseUnitDone(u.id)
              return '<button type="button" class="course-unit' + (d ? ' is-done' : '') + '" data-nav="course/' + esc(u.id) + '">' +
                '<span class="cu-order">' + u.order + '</span><span class="cu-copy"><b>' + esc(u.title) + '</b><span class="korean small muted">' + esc(u.titleKr) + '</span><span class="small muted">' + u.grammar.length + ' 语法 · ' + u.vocab.length + ' 词</span></span>' +
                '<span class="cu-state">' + (d ? '✓' : '→') + '</span></button>'
            }).join('') + '</div></section>'
        }).join('') +
      '</section>' +
      '<p class="footer-note">全阶段课程为长期主线，不设总天数上限；30 天主线保留为 L1 入门加速路径。</p></div>'
  }

  function courseUnitView(unitId) {
    var u = courseUnitById(unitId)
    if (!u) return '<div class="page">' + pageHead({ back: '全阶段课程', backTarget: 'course', title: '没有这个单元', desc: '链接中的课程单元不存在。' }) + '<button class="btn primary" data-nav="course">回课程列表</button></div>'
    var lv = courseLevelById(u.level)
    if (!state.course.quiz || typeof state.course.quiz !== 'object') state.course.quiz = {}
    var picks = state.course.quiz[u.id] || {}
    var answered = u.quiz.filter(function (_, i) { return picks[i] !== undefined }).length
    var correct = u.quiz.filter(function (qz, i) { return picks[i] === qz.answer }).length
    if (state.course.unit !== u.id || state.course.lastUnit !== u.id) {
      state.course.unit = u.id
      state.course.lastUnit = u.id
      save()
    }
    var done = courseUnitDone(u.id)
    var next = nextCourseUnit(u.level)
    return '<div class="page course-unit-page">' +
      pageHead({ back: '全阶段课程', backTarget: 'course', title: u.title, eyebrow: u.level + ' · 第 ' + u.order + ' 单元 · ' + u.topik, desc: u.titleKr + ' · 教材参考：' + (u.books || []).join(' / ') }) +
      '<div class="row wrap course-unit-meta"><span class="chip">' + esc(lv.title) + '</span><span class="chip">语法 ' + u.grammar.length + '</span><span class="chip">词汇 ' + u.vocab.length + '</span><span class="chip">测验 ' + u.quiz.length + ' 题</span>' + (done ? '<span class="chip on">已完成 ✓</span>' : '') + '</div>' +
      '<section class="zone">' + zoneHead('01', '本课导学', '学习目标与完成标记') +
        '<section class="soft course-goals"><h2>学习目标</h2><ul class="goal-list">' + (u.goals || []).map(function (g) { return '<li>' + esc(g) + '</li>' }).join('') + '</ul></section>' +
      '</section>' +
      '<section class="zone">' + zoneHead('02', '词汇与语法', u.vocab.length + ' 词 · ' + u.grammar.length + ' 语法') +
        '<section class="soft course-vocab"><div class="between course-panel-head"><h2>本课词汇</h2><span class="small muted">点击加入生词本</span></div><div class="course-word-grid">' +
          u.vocab.map(function (v) {
            var inWb = (state.wordbook || []).some(function (w) { return w && w.kr === v.kr })
            return '<div class="course-word"><div class="course-word-copy"><b class="korean">' + esc(v.kr) + '</b> <span class="small muted">' + esc(POS_ZH[v.pos] || v.pos || '') + '</span><div class="small">' + esc(v.zh) + '</div></div>' +
              '<div class="row course-word-actions"><button type="button" class="icon-btn" data-say="' + esc(v.kr) + '" aria-label="播放发音">♪</button>' +
              '<button type="button" class="chip' + (inWb ? ' on' : '') + '" data-action="vocab-add" data-kr="' + esc(v.kr) + '" data-zh="' + esc(v.zh) + '">' + (inWb ? '已在生词本' : '+ 生词本') + '</button></div></div>'
          }).join('') + '</div></section>' +
        '<section class="soft course-section course-grammar-panel"><div class="between course-panel-head"><h2>语法点</h2><span class="small muted">' + u.grammar.length + ' 条 · 点 ♪ 听例句</span></div>' + u.grammar.map(function (g) {
          return '<article class="course-grammar" id="gram-' + esc(g.id) + '"><div class="between course-grammar-head"><h3 class="korean">' + esc(g.point) + '</h3><span class="chip">' + esc(g.id) + '</span></div>' +
            '<div class="small muted course-grammar-note">' + esc(g.zh) + ' · ' + esc(g.formula) + '</div>' +
            '<div class="example-line course-grammar-example"><span class="korean">' + esc(g.exampleKr) + '</span>' + sayBtn(g.exampleKr) + '<div class="small muted">' + esc(g.exampleZh) + '</div></div>' +
            (g.tip ? '<p class="small muted course-grammar-tip">提示：' + esc(g.tip) + '</p>' : '') + '</article>'
        }).join('') + '</section>' +
      '</section>' +
      '<section class="zone">' + zoneHead('03', '对话与精读', '角色对话 · 精读 · 文化') +
        '<section class="soft course-dialogue"><h2>对话 · ' + esc(u.dialogue.title) + '</h2>' + u.dialogue.lines.map(function (l) {
          return '<div class="course-line"><span class="who">' + esc(l.who) + '</span><div class="course-line-copy"><div class="korean">' + esc(l.kr) + ' ' + sayBtn(l.kr) + '</div><div class="small muted">' + esc(l.zh) + '</div></div></div>'
        }).join('') + '</section>' +
        '<section class="soft course-reading"><h2>精读 · ' + esc(u.reading.title) + '</h2>' + u.reading.lines.map(function (l) {
          return '<div class="course-line"><div class="course-line-copy"><div class="korean">' + esc(l.kr) + ' ' + sayBtn(l.kr) + '</div><div class="small muted">' + esc(l.zh) + '</div></div></div>'
        }).join('') + '</section>' +
        '<section class="soft course-culture"><h2>文化小贴士 · ' + esc(u.culture.title) + '</h2><p class="small">' + esc(u.culture.text) + '</p></section>' +
      '</section>' +
      '<section class="zone">' + zoneHead('04', '写作与测验', '本课写作 · ' + u.quiz.length + ' 题测验') +
        '<section class="soft course-writing"><div class="between course-panel-head"><h2>本课写作</h2><button type="button" class="btn ghost small" data-nav="writinglab">打开写作实验室 →</button></div><p class="small course-writing-prompt"><b>' + esc(u.writing.title) + '</b>：' + esc(u.writing.prompt) + '</p>' +
          '<details class="wlab-guide"><summary>参考示例（可对照，不必照抄）</summary><div class="wlab-guide-body"><p class="small korean">' + esc(u.writing.sample) + '</p></div></details></section>' +
        '<section class="soft course-quiz"><div class="between course-panel-head"><h2>单元测验</h2><span class="small muted">' + answered + '/' + u.quiz.length + ' 已答 · 答对 ' + correct + '</span></div>' +
          u.quiz.map(function (qz, qi) {
            var pick = picks[qi]
            return '<div class="course-q"><div class="q-title">' + (qi + 1) + '. ' + esc(qz.q) + '</div><div class="row wrap course-q-options">' +
              qz.options.map(function (opt, oi) {
                var cls = 'quiz-opt'
                if (pick !== undefined) cls += oi === qz.answer ? ' is-right' : (oi === pick ? ' is-wrong' : '')
                return '<button type="button" class="' + cls + '" data-action="unit-quiz-pick" data-unit="' + esc(u.id) + '" data-qi="' + qi + '" data-oi="' + oi + '">' + esc(opt) + '</button>'
              }).join('') + '</div>' +
              (pick !== undefined ? '<div class="small course-q-feedback ' + (pick === qz.answer ? 'ok-text' : 'err-text') + '">' + (pick === qz.answer ? '✓ ' : '✗ ') + esc(qz.explain) + '</div>' : '') + '</div>'
          }).join('') +
          '<div class="row wrap section-actions"><button type="button" class="btn ' + (done ? 'ghost' : 'primary') + '" data-action="course-done" data-unit="' + esc(u.id) + '" aria-pressed="' + (done ? 'true' : 'false') + '">' + (done ? '已完成 ✓ · 点击取消' : '标记本单元已完成') + '</button>' +
          (next && next.id !== u.id ? '<button type="button" class="btn ghost" data-nav="course/' + esc(next.id) + '">下一单元 →</button>' : '') + '</div></section>' +
      '</section>' +
      '</div>'
  }

  function sayBtn(text) {
    if (!text) return ''
    return '<button type="button" class="icon-btn" data-say="' + esc(text) + '" aria-label="播放发音">♪</button>'
  }

  function placementQuestions() {
    var out = []
    COURSE_LEVELS.forEach(function (lv) {
      var units = courseUnitsOf(lv.id)
      units.slice(0, 2).forEach(function (u) {
        var qz = (u.quiz || [])[0]
        if (qz) out.push({ id: u.id + '-p', level: lv.id, unitId: u.id, q: qz.q, options: qz.options, answer: qz.answer, explain: qz.explain })
      })
    })
    return out
  }
  function placementScore() {
    var qs = placementQuestions()
    var ans = LAB_UI.placementAns || {}
    var answered = qs.filter(function (x) { return ans[x.id] !== undefined }).length
    var correct = qs.filter(function (x) { return ans[x.id] === x.answer }).length
    return { total: qs.length, answered: answered, correct: correct }
  }
  function placementLevel(correct, total) {
    var pct = total ? correct / total : 0
    if (pct >= 0.85) return { id: 'L5', label: 'L5–L6 · 高级', note: '可直接从 L5 高级课程开始，重点补写作与学术表达。' }
    if (pct >= 0.65) return { id: 'L4', label: 'L4 · 中级下', note: '建议从 L4 开始，巩固间接引语与新闻阅读。' }
    if (pct >= 0.45) return { id: 'L3', label: 'L3 · 中级上', note: '建议从 L3 开始，先补连接词尾与社会话题词汇。' }
    if (pct >= 0.25) return { id: 'L2', label: 'L2 · 初级', note: '建议从 L2 开始，巩固时态、原因与条件表达。' }
    return { id: 'L1', label: 'L1 · 入门', note: '建议从 L1 入门课程开始，配合 40 音与音变规则打基础。' }
  }

  function placementView() {
    var qs = placementQuestions()
    var ans = LAB_UI.placementAns || {}
    var sc = placementScore()
    var finished = sc.answered >= sc.total
    var rec = placementLevel(sc.correct, sc.total)
    var last = state.placement && state.placement.last
    var hist = (state.placement && state.placement.history) || []
    var lastLevel = last && last.level ? courseLevelById(last.level) : null
    var histRows = hist.slice(-5).reverse().map(function (h) {
      return '<div class="report-row"><span>' + esc(String(h.at || '').slice(0, 16).replace('T', ' ')) + '</span><b>答对 ' + h.correct + '/' + h.total + ' · ' + esc(h.label || (h.level || '')) + '</b></div>'
    }).join('')
    return '<div class="page placement-page">' +
      pageHead({ back: '今日', backTarget: 'today', title: '分级测试', eyebrow: '12 题 · 约 6 分钟', desc: '覆盖 L1–L6 的语法、词汇与表达；答完给出建议起点与课程入口。结果只保存在本机。' }) +
      '<section class="zone">' + zoneHead('01', '测试进度', finished ? '已完成 · 可重新测试' : (last ? '上次结果 · 可重新测试' : '已答 ' + sc.answered + ' / ' + sc.total)) +
        '<section class="soft placement-top"><div class="between placement-top-row"><div><b>' + (finished ? '本次已答 ' : '本次进度 ') + sc.answered + '/' + sc.total + '</b><span class="small muted"> · 答对 ' + sc.correct + '</span></div>' +
          '<button type="button" class="btn ghost small" data-action="placement-reset">重新测试</button></div>' +
          (finished ? '<div class="placement-result"><h2>建议起点：' + esc(rec.label) + '</h2><p class="small">' + esc(rec.note) + '</p><div class="row wrap placement-result-actions"><button type="button" class="btn primary" data-action="placement-apply" data-level="' + esc(rec.id) + '">设为我的当前等级</button><button type="button" class="btn ghost" data-nav="course">查看课程</button></div></div>'
            : last ? '<div class="placement-result placement-result-last"><div class="between placement-result-head"><h2>上次结果：' + esc(last.label || last.level || '已测') + '</h2><span class="chip">' + esc(String(last.at || '').slice(0, 10)) + '</span></div><p class="small">答对 ' + last.correct + ' / ' + last.total + ' 题' + (lastLevel ? ' · 建议起点 ' + esc(lastLevel.title) : '') + '</p><div class="row wrap placement-result-actions"><button type="button" class="btn ghost small" data-action="placement-apply" data-level="' + esc(last.level || 'L1') + '">设为当前等级</button><button type="button" class="btn ghost small" data-nav="course">查看课程</button></div></div><p class="small muted placement-hint">下方可重新作答；点击「重新测试」会清空本次作答，但保留上面的历史结果。</p>'
            : '<p class="small muted placement-hint">逐题作答，答完后自动出现建议起点；也可以随时去 <button type="button" class="linklike" data-nav="course">课程总览</button> 自己选。</p>') +
          (hist.length > 1 ? '<details class="placement-history"><summary>历史测试记录 · ' + hist.length + ' 次</summary><div class="placement-history-body">' + histRows + '</div></details>' : '') +
        '</section>' +
      '</section>' +
      '<section class="zone">' + zoneHead('02', '测试题目', qs.length + ' 题 · L1–L6') +
        '<div class="placement-list">' + qs.map(function (qz, i) {
          var pick = ans[qz.id]
          return '<section class="soft placement-q"><div class="between placement-q-head"><span class="chip">' + esc(qz.level) + '</span><span class="small muted">第 ' + (i + 1) + ' / ' + qs.length + ' 题</span></div>' +
            '<div class="q-title">' + esc(qz.q) + '</div><div class="row wrap placement-q-options">' +
            qz.options.map(function (opt, oi) {
              var cls = 'quiz-opt'
              if (pick !== undefined) cls += oi === qz.answer ? ' is-right' : (oi === pick ? ' is-wrong' : '')
              return '<button type="button" class="' + cls + '" data-action="placement-pick" data-id="' + esc(qz.id) + '" data-oi="' + oi + '"' + (finished ? ' disabled' : '') + '>' + esc(opt) + '</button>'
            }).join('') + '</div>' +
            (pick !== undefined ? '<div class="small placement-q-feedback ' + (pick === qz.answer ? 'ok-text' : 'err-text') + '">' + (pick === qz.answer ? '✓ ' : '✗ ') + esc(qz.explain) + '</div>' : '') + '</section>'
        }).join('') + '</div>' +
      '</section>' +
      '</div>'
  }

  function grammarcatView(param) {
    var levels = ['全部', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6']
    var focus = null
    if (param && String(param).indexOf('g:') === 0) {
      var focusId = String(param).slice(2)
      focus = GRAMMAR_ALL.filter(function (g) { return g.id === focusId })[0] || null
    }
    var cur = focus ? '' : (param && param !== '全部' ? param : '全部')
    if (!focus && levels.indexOf(cur) < 0) cur = '全部'
    var list = focus ? [focus] : GRAMMAR_ALL.filter(function (g) { return cur === '全部' || g.level === cur || (cur === 'L1' && g.level === 'L1–L2') || (cur === 'L2' && g.level === 'L1–L2') })
    var irregulars = CURRICULUM.irregulars || []
    return '<div class="page grammarcat-page">' +
      pageHead({ back: focus ? '语法库' : '今日', backTarget: focus ? 'grammarcat' : 'today', title: '语法库', eyebrow: '核心句型 + 课程语法 + 不规则变活', desc: '共 ' + GRAMMAR_ALL.length + ' 个语法点（48 句型 + ' + COURSE_UNITS.reduce(function (n, u) { return n + u.grammar.length }, 0) + ' 课程语法），可按等级筛选，点例句可播放。' }) +
      (focus
        ? '<div class="row wrap grammarcat-focus-bar"><button type="button" class="btn ghost small" data-nav="grammarcat">← 查看全部语法</button><span class="small muted">来自搜索的语法条目</span></div>'
        : '<div class="scenechips grammarcat-filter">' + levels.map(function (x) {
            return '<button type="button" class="chip' + (x === cur ? ' on' : '') + '" data-nav="' + (x === '全部' ? 'grammarcat' : 'grammarcat/' + x) + '">' + x + '</button>'
          }).join('') + '</div>') +
      '<p class="small muted filter-summary">' + (focus ? '语法条目 · ' + esc(focus.point) : '筛选：' + esc(cur) + ' · ' + list.length + ' 条') + '</p>' +
      '<section class="zone">' + zoneHead('01', focus ? '语法详情' : '语法条目', focus ? (focus.level) + ' · ' + (focus.source || '课程') : list.length + ' 条 · ' + cur) +
        (list.length ? '<div class="soft grammar-lib">' + list.map(function (g) {
          return '<article class="grammar-row" id="' + esc(g.id) + '"><div class="between grammar-row-head"><h3 class="korean">' + esc(g.point) + '</h3><span class="chip">' + esc(g.level) + '</span></div>' +
            '<div class="small muted">' + esc(g.zh || '') + (g.formula ? ' · ' + esc(g.formula) : '') + '</div>' +
            (g.exampleKr ? '<div class="example-line grammar-row-example"><span class="korean">' + esc(g.exampleKr) + '</span>' + sayBtn(g.exampleKr) + (g.exampleZh ? '<span class="small muted">' + esc(g.exampleZh) + '</span>' : '') + '</div>' : '') +
            (g.tip ? '<p class="small muted grammar-row-tip">' + esc(g.tip) + '</p>' : '') +
            '<div class="small muted grammar-row-source">来源：' + esc(g.source || '课程') + (g.unitId ? ' · <button type="button" class="linklike" data-nav="course/' + esc(g.unitId) + '">去单元</button>' : '') + '</div></article>'
        }).join('') + '</div>' : '<div class="soft empty"><p class="muted">该等级暂无语法条目。</p></div>') +
      '</section>' +
      (!focus ? '<section class="zone">' + zoneHead('02', '不规则变活全表', irregulars.length + ' 类') +
        '<section class="soft irregular-box">' + irregulars.map(function (ir) {
          return '<details class="irregular-item"><summary><b>' + esc(ir.title) + '</b> <span class="small muted">' + esc(ir.rule) + '</span></summary>' +
            '<div class="row wrap irregular-examples">' + ir.examples.map(function (ex) {
              return '<span class="irregular-chip"><span class="korean">' + esc(ex.base) + ' → ' + esc(ex.conj) + '</span> <span class="muted">' + esc(ex.zh) + '</span></span>'
            }).join('') + '</div></details>'
        }).join('') + '</section>' +
      '</section>' : '') +
      '</div>'
  }

  function vocabcatView(param) {
    var levels = ['全部', '入门主线', 'L1', 'L2', 'L3', 'L4', 'L5', 'L6']
    var cur = param || '全部'
    if (levels.indexOf(cur) < 0) cur = '全部'
    var list = VOCAB_LEVEL_ALL.filter(function (w) { return cur === '全部' || w.level === cur })
    var wbCount = (state.wordbook || []).length
    var shown = list.slice(0, 400)
    return '<div class="page vocabcat-page">' +
      pageHead({ back: '今日', title: '分级词库', eyebrow: '主线词 + 24 单元词 · 共 ' + VOCAB_LEVEL_ALL.length + ' 词', desc: '按等级筛选，点 ♪ 听发音，一键加入生词本。目标：L1–L2 约 1500 词、L3–L4 约 3500 词、L5–L6 约 6000+ 词；当前版本先覆盖课程核心词。' }) +
      '<div class="scenechips vocabcat-filter">' + levels.map(function (x) {
        return '<button type="button" class="chip' + (x === cur ? ' on' : '') + '" data-nav="' + (x === '全部' ? 'vocabcat' : 'vocabcat/' + encodeURIComponent(x)) + '">' + esc(x) + '</button>'
      }).join('') + '</div>' +
      '<div class="between vocab-toolbar"><span class="small muted">' + esc(cur) + ' · ' + list.length + ' 词' + (list.length > shown.length ? '（显示前 400）' : '') + '</span><button type="button" class="btn ghost small" data-nav="wordbook">生词本 ' + wbCount + '</button></div>' +
      '<section class="zone">' + zoneHead('01', '分级词条', shown.length + ' / ' + list.length + ' 词') +
        '<div class="soft vocab-lib"><div class="vocab-lib-grid">' + shown.map(function (w) {
          var inWb = (state.wordbook || []).some(function (x) { return x && x.kr === w.kr })
          return '<div class="vocab-row"><div class="vocab-row-copy"><b class="korean">' + esc(w.kr) + '</b> <span class="small muted">' + esc(POS_ZH[w.pos] || w.pos || '') + '</span><div class="small">' + esc(w.zh) + '</div></div>' +
            '<div class="row vocab-row-actions">' + sayBtn(w.kr) + '<button type="button" class="chip vocab-add-btn' + (inWb ? ' on' : '') + '" data-action="vocab-add" data-kr="' + esc(w.kr) + '" data-zh="' + esc(w.zh) + '" aria-label="' + (inWb ? '移出生词本' : '加入生词本') + '">' + (inWb ? '✓' : '+ 生词本') + '</button></div></div>'
        }).join('') + '</div></div>' +
      '</section>' +
      '</div>'
  }

  var wlabSaveTimer = null
  function flushWritingLabDraft(markResult) {
    var ta = document.getElementById('wlabInput')
    if (!ta || !state.writingLab) return false
    var tid = state.writingLab.selected || ''
    var task = WRITING_TASKS.filter(function (t) { return t.id === tid })[0]
    if (!task) return false
    if (!state.writingLab.drafts || typeof state.writingLab.drafts !== 'object') state.writingLab.drafts = {}
    var val = ta.value
    var changed = state.writingLab.drafts[tid] !== val
    if (changed) state.writingLab.drafts[tid] = val
    if (markResult) {
      if (!state.writingLab.results || typeof state.writingLab.results !== 'object') state.writingLab.results = {}
      var total = val.replace(/\s/g, '').length
      state.writingLab.results[tid] = { total: total, withSpace: val.length, inRange: total >= task.minChars && total <= task.maxChars, at: new Date().toISOString() }
      changed = true
    }
    if (wlabSaveTimer) { clearTimeout(wlabSaveTimer); wlabSaveTimer = null; changed = true }
    if (changed) save()
    return changed
  }
  function updateWritingLabCounter(val) {
    var tid = state.writingLab && state.writingLab.selected
    var task = WRITING_TASKS.filter(function (t) { return t.id === tid })[0]
    if (!task) return
    var text = String(val == null ? '' : val)
    var total = text.replace(/\s/g, '').length
    var inRange = total >= task.minChars && total <= task.maxChars
    var cnt = document.getElementById('wlabCount')
    if (cnt) { cnt.textContent = String(total); cnt.className = inRange ? 'ok-text' : '' }
    var sp = document.getElementById('wlabCountSpace')
    if (sp) sp.textContent = String(text.length)
  }
  function writingLabView(taskId) {
    var sel = taskId || (state.writingLab && state.writingLab.selected) || 'w-01'
    var task = WRITING_TASKS.filter(function (t) { return t.id === sel })[0] || WRITING_TASKS[0]
    if (!task) return '<div class="page">' + pageHead({ back: '今日', backTarget: 'today', title: '写作实验室', desc: '写作任务尚未加载。' }) + '</div>'
    if (state.writingLab.selected !== task.id) {
      state.writingLab.selected = task.id
      save()
    }
    var draft = (state.writingLab.drafts && state.writingLab.drafts[task.id]) || ''
    var res = state.writingLab.results && state.writingLab.results[task.id]
    var chk = (state.writingLab.checks && state.writingLab.checks[task.id]) || {}
    var total = draft.replace(/\s/g, '').length
    var withSpace = draft.length
    var inRange = total >= task.minChars && total <= task.maxChars
    var nextTask = WRITING_TASKS.filter(function (t) { return t.level === task.level && t.id > task.id })[0]
    return '<div class="page writinglab-page">' +
      pageHead({ back: '今日', backTarget: 'today', title: '写作实验室', eyebrow: '句子扩写 → 段落 → 邮件通知 → 图表 → TOPIK 54', desc: WRITING_TASKS.length + ' 个原创任务，覆盖 TOPIK II 51–54 题型。写作只保存在本机，不自动上传。' }) +
      '<div class="scenechips wlab-levels">' + ['L1','L2','L3','L4','L5','L6'].map(function (lv) {
        var active = task.level === lv
        return '<button type="button" class="chip' + (active ? ' on' : '') + '" data-action="wlab-cycle" data-level="' + lv + '">' + lv + '</button>'
      }).join('') + '</div>' +
      '<section class="zone">' + zoneHead('01', '当前任务', task.level + ' · ' + task.type) +
        '<section class="soft wlab-task"><div class="between wlab-head"><div><span class="eyebrow">' + esc(task.level) + ' · ' + esc(task.type) + '</span><h2>' + esc(task.title) + '</h2></div><span class="chip">' + task.minChars + '–' + task.maxChars + ' 字</span></div>' +
          '<p class="wlab-prompt korean">' + esc(task.prompt) + '</p>' +
          '<details class="wlab-guide"><summary>写作指导与提纲</summary><div class="wlab-guide-body"><p class="small">' + esc(task.guide) + '</p><ul class="small">' + (task.tips || []).map(function (t) { return '<li>' + esc(t) + '</li>' }).join('') + '</ul></div></details>' +
          '<label class="field-label small muted" for="wlabInput">你的作文</label><textarea id="wlabInput" class="drill-input wlab-input korean" rows="9" placeholder="在这里写韩语作文……">' + esc(draft) + '</textarea>' +
          '<div class="between wlab-bar"><span class="small">字数（不含空格）：<b id="wlabCount" class="' + (inRange ? 'ok-text' : '') + '">' + total + '</b> / 含空格 <span id="wlabCountSpace">' + withSpace + '</span> · 目标 ' + task.minChars + '–' + task.maxChars + ' · 草稿自动保存</span>' +
            '<button type="button" class="btn primary small" data-action="wlab-save" data-task="' + esc(task.id) + '">保存并统计</button></div>' +
          (res ? '<div class="small muted wlab-saved">上次保存：' + esc(String(res.at || '').slice(0, 16).replace('T', ' ')) + ' · ' + res.total + ' 字' + (res.inRange ? ' · 达标 ✓' : ' · 未达标') + '</div>' : '') +
          '<div class="row wrap section-actions"><button type="button" class="btn ghost small" data-action="wlab-sample" data-task="' + esc(task.id) + '">' + (LAB_UI.showSample === task.id ? '收起范文/提纲' : '查看范文/提纲') + '</button>' +
            (nextTask ? '<button type="button" class="btn ghost small" data-action="wlab-next" data-level="' + esc(task.level) + '" data-id="' + esc(task.id) + '">同等级下一题 →</button>' : '') + '</div>' +
          (LAB_UI.showSample === task.id ? '<div class="wlab-sample"><b>参考范文 / 提纲</b><p class="small korean">' + esc(task.sample) + '</p></div>' : '') +
          '<div class="wlab-checks">' + (task.checklist || []).map(function (c, i) {
            return '<label class="wlab-check"><input type="checkbox" data-wlab-check="' + esc(task.id) + '" data-ci="' + i + '"' + (chk[i] ? ' checked' : '') + '> <span>' + esc(c) + '</span></label>'
          }).join('') + '</div></section>' +
      '</section>' +
      '<section class="zone">' + zoneHead('02', '任务列表', '按等级 · 共 ' + WRITING_TASKS.length + ' 题') +
        '<section class="soft wlab-panel"><div class="wlab-list">' + WRITING_TASKS.map(function (t) {
          var savedDraft = (state.writingLab.drafts && state.writingLab.drafts[t.id]) || ''
          var savedRes = state.writingLab.results && state.writingLab.results[t.id]
          var savedTxt = savedRes ? ' · 已保存 ' + savedRes.total + ' 字' + (savedRes.inRange ? ' 达标' : '') : (savedDraft ? ' · 草稿' : '')
          return '<button type="button" class="course-unit' + (t.id === task.id ? ' is-done' : '') + '" data-nav="writinglab/' + esc(t.id) + '"><span class="cu-order">' + esc(t.level.replace('L', '')) + '</span><span class="cu-copy"><b>' + esc(t.title) + '</b><span class="small muted">' + esc(t.type) + ' · ' + t.minChars + '–' + t.maxChars + ' 字' + savedTxt + '</span></span><span class="cu-state">→</span></button>'
        }).join('') + '</div></section>' +
      '</section>' +
      '</div>'
  }

  function examLevelText(set, score, total) {
    var pct = total ? score / total : 0
    if (set.id.indexOf('topik1') === 0) return pct >= 0.7 ? 'TOPIK I 2 级水平' : (pct >= 0.4 ? 'TOPIK I 1 级水平' : '入门夯实阶段')
    if (pct >= 0.85) return 'TOPIK II 5–6 级潜力'
    if (pct >= 0.65) return 'TOPIK II 4 级水平'
    if (pct >= 0.4) return 'TOPIK II 3 级水平'
    return 'TOPIK II 冲刺 3 级'
  }
  var examTickTimer = null
  function examFormatRemaining(sec) {
    var s = Math.max(0, Math.floor(Number(sec) || 0))
    return pad(Math.floor(s / 60)) + ':' + pad(s % 60)
  }
  function examRemainingSec(set) {
    if (!set || !LAB_UI.examStart) return Number(set && set.durationMin ? set.durationMin * 60 : 0)
    return Math.max(0, Number(set.durationMin || 0) * 60 - Math.floor((Date.now() - LAB_UI.examStart) / 1000))
  }
  function examRemainingLabel(set) {
    var remain = examRemainingSec(set)
    return remain > 0 ? '剩余 ' + examFormatRemaining(remain) : '时间到 · 正在自动交卷…'
  }
  function stopExamTimer() {
    if (examTickTimer) { clearInterval(examTickTimer); examTickTimer = null }
  }
  function syncExamTimer() {
    stopExamTimer()
    var r = route()
    if (r.name !== 'exam' || !r.param || !LAB_UI.examStart || LAB_UI.examDone) return
    var set = EXAM_SETS.filter(function (s) { return s.id === r.param })[0]
    if (!set) return
    function tick() {
      if (!LAB_UI.examStart || LAB_UI.examDone) { stopExamTimer(); return }
      var remain = examRemainingSec(set)
      var el = document.getElementById('examTimer')
      if (el) el.textContent = examRemainingLabel(set)
      if (remain <= 0) {
        stopExamTimer()
        submitExam(set.id, { timeout: true })
      }
    }
    tick()
    examTickTimer = setInterval(tick, 1000)
  }
  function submitExam(setId, opts) {
    if (LAB_UI.examDone) return false
    var set = EXAM_SETS.filter(function (s) { return s.id === setId })[0]
    if (!set) return false
    var ans = LAB_UI.examAns || {}
    var score = 0, total = 0, bySection = [], weak = []
    ;(set.sections || []).forEach(function (sec) {
      var c = 0, n = 0
      ;(sec.questions || []).forEach(function (qq) {
        n++; total++
        if (ans[qq.id] === qq.answer) { c++; score++ }
        else if (qq.unitId && weak.indexOf(qq.unitId) < 0) weak.push(qq.unitId)
      })
      bySection.push({ title: sec.title, correct: c, total: n })
    })
    var elapsed = LAB_UI.examStart ? Math.max(0, Math.round((Date.now() - LAB_UI.examStart) / 1000)) : 0
    var levelText = examLevelText(set, score, total)
    var result = { setId: set.id, setTitle: set.title, score: score, total: total, bySection: bySection, weak: weak.slice(0, 5), levelText: levelText, elapsedSec: elapsed, at: new Date().toISOString(), timeout: !!(opts && opts.timeout) }
    LAB_UI.examDone = true
    LAB_UI.examResult = result
    state.exam.runs = (state.exam.runs || []).concat([result]).slice(-20)
    var prevBest = state.exam.best[set.id]
    if (!prevBest || score > prevBest.score) state.exam.best[set.id] = { score: score, total: total, at: result.at }
    save()
    if (result.timeout) toast('考试时间到，已自动交卷')
    render()
    return true
  }
  function examView(setId) {
    if (!setId) {
      var runs = state.exam.runs || []
      return '<div class="page exam-page">' +
        pageHead({ back: '今日', title: 'TOPIK 模拟考', eyebrow: EXAM_SETS.length + ' 套原创模拟卷', desc: '题型对标 TOPIK I / TOPIK II，题目与听力录音均为项目原创；本机自动判分、记录薄弱项并给出等级预测。' }) +
        '<section class="zone">' + zoneHead('01', '模拟卷', EXAM_SETS.length + ' 套原创卷') +
          '<div class="exam-list">' + EXAM_SETS.map(function (s) {
            var best = state.exam.best && state.exam.best[s.id]
            var totalQ = (s.sections || []).reduce(function (n, sec) { return n + (sec.questions || []).length }, 0)
            return '<section class="soft exam-set-card"><div class="between exam-card-head"><div><span class="eyebrow">' + esc(s.levelRange) + ' · 限时 ' + s.durationMin + ' 分钟</span><h2>' + esc(s.title) + '</h2></div>' + (best ? '<span class="chip on">最佳 ' + best.score + '/' + best.total + '</span>' : '') + '</div>' +
              '<p class="small muted exam-card-desc">' + esc(s.desc) + '</p>' +
              '<div class="row wrap exam-meta"><span class="chip">' + totalQ + ' 题</span>' + (s.writingTasks && s.writingTasks.length ? '<span class="chip">写作 ' + s.writingTasks.length + ' 题</span>' : '') + '<span class="chip">自动判分</span></div>' +
              '<div class="row wrap section-actions"><button type="button" class="btn primary" data-nav="exam/' + esc(s.id) + '">进入模拟卷</button></div></section>'
          }).join('') + '</div>' +
        '</section>' +
        (runs.length ? '<section class="zone">' + zoneHead('02', '最近成绩', '最近 ' + Math.min(5, runs.length) + ' 次') +
          '<div class="soft exam-recent">' + runs.slice(-5).reverse().map(function (r) {
            return '<div class="between report-row"><span>' + esc(String(r.at || '').slice(0, 16).replace('T', ' ')) + ' · ' + esc(r.setTitle || r.setId) + '</span><b>' + r.score + ' / ' + r.total + ' · ' + esc(r.levelText || '') + '</b></div>'
          }).join('') + '</div>' +
        '</section>' : '') +
        '</div>'
    }
    var set = EXAM_SETS.filter(function (s) { return s.id === setId })[0]
    if (!set) return '<div class="page">' + pageHead({ back: 'TOPIK 模拟考', backTarget: 'exam', title: '没有这套模拟卷', desc: '链接中的模拟卷不存在。' }) + '<button class="btn primary" data-nav="exam">回模拟考列表</button></div>'
    if (LAB_UI.examSet !== set.id) { LAB_UI.examSet = set.id; LAB_UI.examAns = {}; LAB_UI.examDone = false; LAB_UI.examStart = 0 }
    var ans = LAB_UI.examAns || {}
    var allQ = []
    ;(set.sections || []).forEach(function (sec) { (sec.questions || []).forEach(function (qq) { allQ.push(Object.assign({ section: sec.title }, qq)) }) })
    var answered = allQ.filter(function (qq) { return ans[qq.id] !== undefined }).length
    var lastRun = (state.exam.runs || []).filter(function (r) { return r.setId === set.id }).slice(-1)[0]
    var result = LAB_UI.examDone ? LAB_UI.examResult : null
    var zoneSeq = 0
    function nextZoneNo() { zoneSeq++; return ('0' + zoneSeq).slice(-2) }
    return '<div class="page exam-run-page">' +
      pageHead({ back: 'TOPIK 模拟考', backTarget: 'exam', title: set.title, eyebrow: set.levelRange + ' · 限时 ' + set.durationMin + ' 分钟', desc: set.desc }) +
      '<section class="soft exam-bar"><div class="between exam-bar-row"><span class="small">已答 <b>' + answered + '</b> / ' + allQ.length + ' 题</span>' +
        '<div class="row wrap exam-bar-actions">' + (!LAB_UI.examStart && !LAB_UI.examDone ? '<button type="button" class="btn primary small" data-action="exam-start">开始计时</button>' : '') +
        '<button type="button" class="btn ghost small" data-action="exam-reset" data-set="' + esc(set.id) + '">重置本卷</button>' +
        (answered === allQ.length && !LAB_UI.examDone ? '<button type="button" class="btn primary small" data-action="exam-submit" data-set="' + esc(set.id) + '">交卷判分</button>' : '') + '</div></div>' +
        (LAB_UI.examStart && !LAB_UI.examDone ? '<div class="small muted exam-timer-note"><span id="examTimer" class="exam-timer" role="timer">' + esc(examRemainingLabel(set)) + '</span> · 限时 ' + set.durationMin + ' 分钟 · 到点自动交卷</div>' : '') +
        (lastRun && !LAB_UI.examDone ? '<div class="small muted exam-timer-note">上次成绩：' + lastRun.score + '/' + lastRun.total + ' · ' + esc(lastRun.levelText || '') + '</div>' : '') +
      '</section>' +
      (result ? '<section class="zone">' + zoneHead(nextZoneNo(), '本卷成绩', '自动判分') +
        '<section class="soft exam-result"><h2>成绩：' + result.score + ' / ' + result.total + '（' + Math.round(result.score / result.total * 100) + '%）</h2><p class="exam-level"><b>等级预测：' + esc(result.levelText) + '</b></p>' +
        '<p class="small muted">用时 ' + Math.round((result.elapsedSec || 0) / 60) + ' 分 ' + ((result.elapsedSec || 0) % 60) + ' 秒</p>' +
        '<div class="exam-analysis">' + result.bySection.map(function (x) { return '<span class="chip">' + esc(x.title) + '：' + x.correct + '/' + x.total + '</span>' }).join('') + '</div>' +
        (result.weak && result.weak.length ? '<p class="small">薄弱单元：' + result.weak.map(function (id) { return '<button type="button" class="linklike" data-nav="course/' + esc(id) + '">' + esc((courseUnitById(id) || {}).title || id) + '</button>' }).join('、') + '</p>' : '') +
        '<div class="row wrap section-actions"><button type="button" class="btn primary" data-nav="exam">返回模拟考</button>' + ((set.writingTasks || []).length ? '<button type="button" class="btn ghost" data-nav="writinglab/' + esc(set.writingTasks[0]) + '">去写本次作文</button>' : '') + '</div></section>' +
      '</section>' : '') +
      (set.writingTasks && set.writingTasks.length ? '<section class="zone">' + zoneHead(nextZoneNo(), '写作任务', set.writingTasks.length + ' 题') +
        '<section class="soft exam-writing"><div class="row wrap exam-writing-actions">' + set.writingTasks.map(function (tid) {
          var t = WRITING_TASKS.filter(function (x) { return x.id === tid })[0]
          return t ? '<button type="button" class="btn ghost small" data-nav="writinglab/' + esc(tid) + '">' + esc(t.title) + ' →</button>' : ''
        }).join('') + '</div></section>' +
      '</section>' : '') +
      (set.sections || []).map(function (sec) {
        return '<section class="zone exam-section">' + zoneHead(nextZoneNo(), sec.title, (sec.questions || []).length + ' 题') +
          '<div class="exam-q-list">' + (sec.questions || []).map(function (qq, qi) {
            var pick = ans[qq.id]
            var showResult = LAB_UI.examDone || pick !== undefined
            return '<section class="soft exam-q" id="q-' + esc(qq.id) + '"><div class="between exam-q-head"><span class="small muted">第 ' + (qi + 1) + ' 题</span>' + (LAB_UI.examDone ? '<span class="chip">' + esc((courseUnitById(qq.unitId) || {}).title || '') + '</span>' : '') + '</div>' +
              (qq.script ? '<div class="exam-script"><span class="small muted">听力文本（离线环境可朗读）：</span> <span class="korean">' + esc(qq.script) + '</span> ' + sayBtn(qq.script) + '</div>' : '') +
              '<div class="q-title">' + esc(qq.prompt) + '</div><div class="row wrap exam-q-options">' +
              qq.options.map(function (opt, oi) {
                var cls = 'quiz-opt'
                if (showResult) cls += oi === qq.answer ? ' is-right' : (oi === pick ? ' is-wrong' : '')
                return '<button type="button" class="' + cls + '" data-action="exam-pick" data-qid="' + esc(qq.id) + '" data-oi="' + oi + '"' + (LAB_UI.examDone ? ' disabled' : '') + '>' + esc(opt) + '</button>'
              }).join('') + '</div>' +
              (showResult ? '<div class="small exam-q-feedback ' + (pick === undefined ? 'muted' : pick === qq.answer ? 'ok-text' : 'err-text') + '">' + (pick === undefined ? '未作答 · ' : pick === qq.answer ? '✓ ' : '✗ ') + esc(qq.explain) + '</div>' : '') + '</section>'
          }).join('') + '</div>' +
        '</section>'
      }).join('') +
      '</div>'
  }

  function cultureView(param) {
    var tab = param === 'hanja' ? 'hanja' : 'culture'
    var cultures = EXTRAS.culture || []
    var hanja = EXTRAS.hanja || []
    return '<div class="page culture-page">' +
      pageHead({ back: '今日', title: '文化与汉字词', eyebrow: '韩国社会 · 汉字词系统', desc: '每单元文化延伸为课程补充；汉字词表帮助建立“看见汉字就能猜词”的能力。' }) +
      '<div class="scenechips culture-tabs"><button type="button" class="chip' + (tab === 'culture' ? ' on' : '') + '" data-nav="culture">文化专题 ' + cultures.length + '</button><button type="button" class="chip' + (tab === 'hanja' ? ' on' : '') + '" data-nav="culture/hanja">汉字词 ' + hanja.length + '</button></div>' +
      '<section class="zone">' + zoneHead('01', tab === 'hanja' ? '汉字词' : '文化专题', tab === 'hanja' ? hanja.length + ' 字 · 高频词根与例词' : cultures.length + ' 篇 · 韩国社会与文化') +
        (tab === 'hanja'
          ? '<div class="soft culture-panel"><div class="hanja-grid">' + hanja.map(function (h) {
              return '<div class="hanja-card"><div class="hanja-char">' + esc(h.char) + '</div><div class="hanja-copy"><b>' + esc(h.reading) + '</b> <span class="small muted">' + esc(h.meaning) + '</span><div class="small korean hanja-examples">' + h.examples.map(function (e) { return esc(e) + ' ' + sayBtn(e) }).join(' · ') + '</div></div></div>'
            }).join('') + '</div></div>'
          : '<div class="soft culture-list">' + cultures.map(function (c) {
              return '<article class="culture-item"><span class="eyebrow culture-level">' + esc(c.level) + '</span><h2>' + esc(c.title) + ' <span class="korean small muted">' + esc(c.kr) + '</span></h2><p class="small">' + esc(c.text) + '</p></article>'
            }).join('') + '</div>') +
      '</section>' +
      '</div>'
  }

  function textbooksView() {
    var books = CURRICULUM.textbooks || []
    return '<div class="page textbooks-page">' +
      pageHead({ back: '今日', title: '教材对标', eyebrow: '主流韩语教材结构参考', desc: '本应用只对标教材的等级体系与知识点，不复制任何教材原文、题目、插图或音频。' }) +
      '<section class="zone">' + zoneHead('01', '教材对标', books.length + ' 套主流教材') +
        '<div class="soft book-list">' + books.map(function (b) {
          return '<article class="book-card"><div class="between book-head"><div class="book-copy"><h2>' + esc(b.name) + '</h2><span class="small muted">' + esc(b.author) + '</span></div><span class="chip">' + esc(b.levels) + '</span></div>' +
            '<p class="small book-line"><b>特点：</b>' + esc(b.feature) + '</p>' +
            '<p class="small book-line"><b>适合：</b>' + esc(b.fit) + '</p>' +
            '<p class="small muted book-line"><b>课程映射：</b>' + esc(b.map) + '</p></article>'
        }).join('') + '</div>' +
      '</section>' +
      '<section class="zone">' + zoneHead('02', '等级词汇 / 语法目标', 'L1–L6') +
        '<section class="soft level-targets">' + COURSE_LEVELS.map(function (lv) {
          return '<div class="setting"><span class="setting-label">' + esc(lv.title) + '（' + esc(lv.topik) + '）</span><span>' + lv.vocabTarget + ' 词 · ' + lv.grammarTarget + ' 语法</span></div>'
        }).join('') + '<p class="small muted level-target-note">当前已上线：核心句型 48 + 课程语法 ' + COURSE_UNITS.reduce(function (n, u) { return n + u.grammar.length }, 0) + '，主线词 + 课程词 ' + VOCAB_LEVEL_ALL.length + '；后续版本继续向完整分级词库与语法库扩充。</p></section>' +
      '</section>' +
      '</div>'
  }

  async function handleClickActionsCourse(t, action, e) {
    if (action === 'course-level') {
      var lv = t.dataset.level
      if (lv) { state.course.level = lv; save(); render() }
      return true
    }
    if (action === 'course-done') {
      var uid = t.dataset.unit
      if (uid) {
        var unit = courseUnitById(uid)
        if (state.course.done[uid]) {
          delete state.course.done[uid]
          toast('已取消本单元完成标记')
          save(); render()
          return true
        }
        state.course.done[uid] = true
        state.course.lastUnit = uid
        if (unit) {
          var curLevel = courseLevelById(state.course.level)
          if (curLevel.id === unit.level) {
            var lvUnits = courseUnitsOf(curLevel.id)
            var lvDone = lvUnits.length && lvUnits.every(function (x) { return courseUnitDone(x.id) })
            var lvIdx = COURSE_LEVELS.findIndex(function (l) { return l.id === curLevel.id })
            if (lvDone && lvIdx >= 0 && lvIdx < COURSE_LEVELS.length - 1) state.course.level = COURSE_LEVELS[lvIdx + 1].id
          }
        }
        var next = nextCourseUnit(unit ? unit.level : state.course.level)
        toast(next ? '单元已完成，下一站：' + next.title : '单元已完成，全部课程已通关')
        save(); render()
      }
      return true
    }
    if (action === 'vocab-add') {
      var kr = t.dataset.kr || '', zh = t.dataset.zh || ''
      if (kr) {
        var wb = state.wordbook || (state.wordbook = [])
        var idx = wb.findIndex(function (w) { return w && w.kr === kr })
        if (idx >= 0) wb.splice(idx, 1)
        else wb.push({ kr: kr, zh: zh, addedAt: new Date().toISOString() })
        save(); render()
      }
      return true
    }
    if (action === 'unit-quiz-pick') {
      var unitId = t.dataset.unit, qi = Number(t.dataset.qi), oi = Number(t.dataset.oi)
      if (!state.course.quiz || typeof state.course.quiz !== 'object') state.course.quiz = {}
      if (!state.course.quiz[unitId] || typeof state.course.quiz[unitId] !== 'object') state.course.quiz[unitId] = {}
      state.course.quiz[unitId][qi] = oi
      var uq = courseUnitById(unitId)
      var uqPicks = state.course.quiz[unitId]
      if (uq && uq.quiz.every(function (qz, i) { return uqPicks[i] === qz.answer })) toast('本课测验全部答对')
      save(); render()
      return true
    }
    if (action === 'placement-pick') {
      var psNow = placementScore()
      if (psNow.answered >= psNow.total) return true
      var id = t.dataset.id, poi = Number(t.dataset.oi)
      LAB_UI.placementAns[id] = poi
      var ps = placementScore()
      if (ps.answered >= ps.total) {
        var rec = placementLevel(ps.correct, ps.total)
        var record = { at: new Date().toISOString(), correct: ps.correct, total: ps.total, level: rec.id, label: rec.label }
        state.placement.last = record
        state.placement.history = (state.placement.history || []).concat([record]).slice(-10)
        save()
      }
      render()
      return true
    }
    if (action === 'placement-reset') {
      LAB_UI.placementAns = {}
      render(true)
      return true
    }
    if (action === 'placement-apply') {
      var level = t.dataset.level || 'L1'
      state.course.level = level
      save(); toast('当前等级已设为 ' + courseLevelById(level).title); render()
      return true
    }
    if (action === 'wlab-cycle') {
      flushWritingLabDraft()
      var lv2 = t.dataset.level
      var first = WRITING_TASKS.filter(function (x) { return x.level === lv2 })[0]
      if (first) navUser('writinglab/' + first.id)
      return true
    }
    if (action === 'wlab-next') {
      flushWritingLabDraft()
      var dl = t.dataset.level, did = t.dataset.id
      var nxt = WRITING_TASKS.filter(function (x) { return x.level === dl && x.id > did })[0]
      if (nxt) navUser('writinglab/' + nxt.id)
      return true
    }
    if (action === 'wlab-save') {
      var tid = t.dataset.task
      var ta = document.getElementById('wlabInput')
      var val = ta ? ta.value : ''
      var task = WRITING_TASKS.filter(function (x) { return x.id === tid })[0]
      if (!task) return true
      state.writingLab.selected = tid
      state.writingLab.drafts[tid] = val
      var total = val.replace(/\s/g, '').length
      var inRange = total >= task.minChars && total <= task.maxChars
      state.writingLab.results[tid] = { total: total, withSpace: val.length, inRange: inRange, at: new Date().toISOString() }
      save(); toast(inRange ? '已保存 · 字数达标' : '已保存 · 字数 ' + total + '，目标 ' + task.minChars + '–' + task.maxChars); render()
      return true
    }
    if (action === 'wlab-sample') {
      var sid = t.dataset.task
      flushWritingLabDraft()
      LAB_UI.showSample = LAB_UI.showSample === sid ? '' : sid
      render()
      return true
    }
    if (action === 'exam-reset') {
      LAB_UI.examAns = {}; LAB_UI.examDone = false; LAB_UI.examStart = 0; LAB_UI.examResult = null
      render()
      return true
    }
    if (action === 'exam-start') {
      LAB_UI.examStart = Date.now()
      render()
      return true
    }
    if (action === 'exam-pick') {
      if (LAB_UI.examDone) return true
      LAB_UI.examAns[t.dataset.qid] = Number(t.dataset.oi)
      if (!LAB_UI.examStart) LAB_UI.examStart = Date.now()
      render()
      return true
    }
    if (action === 'exam-submit') {
      submitExam(t.dataset.set, { timeout: false })
      return true
    }
    return false
  }

  /* ---------- 渲染 ---------- */
    var ROUTE_VIEW_MAP = {
    "letters": function (r) { return lettersView(r.param) },
    "spell": function (r) { return spellView() },
    "cards": function (r) { return cardsView(r.param) },
    "phrases": function (r) { return phrasesView(r.param) },
    "speak": function (r) { return speakView() },
    "check": function (r) { return checkView() },
    "grammar": function (r) { return grammarView(r.param) },
    "phonology": function (r) { return phonologyView(r.param) },
    "intro": function (r) { return introView() },
    "library": function (r) { return libraryView(r.param) },
    "stats": function (r) { return statsView() },
    "review": function (r) { return reviewView(r.param) },
    "practice": function (r) { return practiceView() },
    "drill": function (r) { return drillView(r.param) },
    "start": function (r) { return startView() },
    "search": function (r) { return searchView() },
    "numbers": function (r) { return numbersView() },
    "quiz": function (r) { return quizView(r.param) },
    "final": function (r) { return finalView() },
    "oral": function (r) { return oralView() },
    "dialogue": function (r) { return dialogueView(r.param) },
    "radio": function (r) { return radioView(r.param) },
    "map": function (r) { return mapView() },
    "method": function (r) { return methodView(r.param) },
    "decode": function (r) { return decodeView() },
    "typing": function (r) { return typingView() },
    "journal": function (r) { return journalView(r.param) },
    "writing": function (r) { return writingView(r.param) },
    "wordbook": function (r) { return wordbookView() },
    "reading": function (r) { return readingView(r.param) },
    "post30": function (r) { return post30View() },
    "village": function (r) { return villageView(r.param) },
    "grammarlab": function (r) { return grammarlabView() },
    "studio": function (r) { return studioView(r.param) },
    "wordpacks": function (r) { return wordpacksView(r.param) },
    "dictionary": function (r) { return dictionaryView() },
    "skits": function (r) { return skitsView(r.param) },
    "typeclub": function (r) { return typeclubView() },
    "challenge": function (r) { return challengeView(r.param) },
    "course": function (r) { return courseView(r.param) },
    "placement": function (r) { return placementView() },
    "grammarcat": function (r) { return grammarcatView(r.param) },
    "vocabcat": function (r) { return vocabcatView(r.param) },
    "writinglab": function (r) { return writingLabView(r.param) },
    "exam": function (r) { return examView(r.param) },
    "culture": function (r) { return cultureView(r.param) },
    "textbooks": function (r) { return textbooksView() }
  }
  function renderViewHtml(r) { return (ROUTE_VIEW_MAP[r.name] || function () { return todayView() })(r) }

  function syncBackButtonFromHead(r, c) {
    var headBack = c.main.querySelector('.page-head .back-link[data-action="app-back"]')
    var cbTop = contextBackSpec(r)
    if (headBack && headBack.dataset.backTarget) c.back.dataset.backTarget = headBack.dataset.backTarget
    else if (!headBack && cbTop) c.back.dataset.backTarget = cbTop.target
    else delete c.back.dataset.backTarget
    if (headBack && headBack.dataset.backHistory === '1') c.back.dataset.backHistory = '1'
    else delete c.back.dataset.backHistory
    var topBackText = headBack ? headBack.textContent.replace('←', '').trim() : (cbTop ? cbTop.label : '')
    c.back.setAttribute('aria-label', topBackText ? '返回：' + topBackText : '返回')
  }

  function announceRouteForRender(r, c, samePage, swap) {
    if (!samePage) {
      var h1 = c.main.querySelector('h1')
      var title = h1 ? h1.textContent.replace(/\s+/g, ' ').trim() : ''
      if (!title) {
        for (var ni = 0; ni < NAV.length; ni++) if (NAV[ni][0] === r.name) title = NAV[ni][1]
      }
      if (title) c.live.textContent = title
      if (title) { try { document.title = title + ' · 한글 30' } catch (eT) {} }
    } else if (swap) {
      // 页内换场景 / 换字母：标题没变，读屏要听到的是「换到了哪一个」
      if (r.name === 'letters' && r.param) {
        var lseq = letterSequence((C.letters.filter(function (x) { return x.id === r.param })[0] || { kind: 'consonant' }).kind)
        var lpos = lseq.findIndex(function (x) { return x.id === r.param })
        c.live.textContent = '字母 ' + r.param + '，第 ' + (lpos + 1) + ' / ' + lseq.length + ' 个'
      } else {
        var onChip = c.main.querySelector('.scenechips .chip.on')
        if (onChip) c.live.textContent = onChip.textContent.replace(/\s+/g, ' ').trim()
      }
    }
    if (currentAudio) setTimeout(updatePlayerBar, 0)
  }

  function restoreScrollAfterRender(r, mem, y, samePage, inPageSwap, forceTop) {
    if (inPageSwap && !forceTop) {
      var swapMaxY = Math.max(0, document.body.scrollHeight - window.innerHeight)
      window.scrollTo(0, Math.min(y, swapMaxY))
    } else if (forceTop) window.scrollTo(0, 0)
    else if (!restorePageMemory(mem)) {
      if (samePage) {
        var maxY = Math.max(0, document.body.scrollHeight - window.innerHeight)
        window.scrollTo(0, Math.min(y, maxY))
      } else window.scrollTo(0, 0)
    }
    if (forceTop && r.name === 'letters' && r.param) {
      var letterDetail = document.getElementById('letterDetail')
      if (letterDetail) {
        var dRect = letterDetail.getBoundingClientRect()
        if (dRect.top > window.innerHeight - 180) {
          window.scrollTo(0, Math.max(0, dRect.top + window.scrollY - 72))
        }
      }
    }
  }

  function postRenderPageHooks(r, motion) {
    if (r.name === 'check' && checkRun && !checkRun.done) startCheckClock()
    syncExamTimer()
    if (r.name !== 'decode') {
      if (decodeHighlightTimer) { clearInterval(decodeHighlightTimer); decodeHighlightTimer = null }
      if (decodeObserver) { try { decodeObserver.disconnect() } catch (e) {} decodeObserver = null }
    }
    if (r.name !== 'typing' && typingTimer) { clearTimeout(typingTimer); typingTimer = null }
    if (r.name === 'decode') setTimeout(setupDecode, 0)
    if (r.name === 'letters' && r.param) setTimeout(function () { setupLetterTrace(r.param) }, 0)
    if (r.name === 'letters' && !r.param) setTimeout(revealLetterCell, 0)
    if (r.name === 'speak') setTimeout(paintVoiceCompare, 0)
    if (r.name === 'search') setTimeout(function () {
      var si = document.getElementById('searchInput')
      if (!si) return
      if (motion !== 'back') si.focus()
    }, 0)
  }

  function autoSpeakAfterRender(r) {
    if (r.name === 'phonology' && phonoQuiz && !phonoQuiz.done && (phonoQuiz.mode === 'listen' || phonoQuiz.mode === 'final')) {
      var qkey = String(phonoQuiz.idx)
      if (phonoAutoKey !== qkey) {
        phonoAutoKey = qkey
        var pq = phonoQuiz.items[phonoQuiz.idx]
        if (pq) speak(phonoQuiz.mode === 'final' ? pq.written : pq.pronounced)
      }
    }
    if (r.name === 'dialogue' && dialogueRun && !dialogueRun.done && !dialogueRun.feedback) {
      var dkey = dialogueRun.scene + ':' + dialogueRun.idx
      if (quizAutoKey !== dkey) {
        quizAutoKey = dkey
        var dstep = DIALOGUES[dialogueRun.scene].steps[dialogueRun.idx]
        if (dstep) speak(dstep.a)
      }
    }
    if (r.name === 'quiz' && quizRun && !quizRun.done && ['sound', 'pairs', 'listen', 'finals'].indexOf(quizRun.mode) >= 0 && !quizRun.feedback) {
      var zkey = quizRun.mode + ':' + quizRun.idx
      if (quizAutoKey !== zkey) {
        quizAutoKey = zkey
        var zq = quizRun.items[quizRun.idx]
        if (zq) speak(zq.audio || zq.target)
      }
    }
    if (r.name === 'drill' && drillRun && !drillRun.done && !drillRun.feedback && (drillRun.mode === 'dictation' || drillRun.mode === 'dictation-sentence' || drillRun.mode === 'listen-letter')) {
      var dkey2 = drillRun.mode + ':' + drillRun.idx
      if (drillAutoKey !== dkey2) {
        drillAutoKey = dkey2
        var dq = drillRun.items[drillRun.idx]
        if (dq) speak(dq.audio || dq.target)
      }
    }
  }

  function enhanceScrollRails(root) {
    if (!root) return
    Array.prototype.forEach.call(root.querySelectorAll('.scenechips'), function (el) {
      var scrollable = el.scrollWidth > el.clientWidth + 4
      el.classList.toggle('is-scrollable', scrollable)
      if (scrollable) {
        el.setAttribute('title', '左右滑动查看更多')
        if (!el._railWheel) {
          el._railWheel = true
          el.addEventListener('wheel', function (ev) {
            if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX) && el.scrollWidth > el.clientWidth + 4) {
              el.scrollLeft += ev.deltaY
              ev.preventDefault()
            }
          }, { passive: false })
        }
      }
    })
  }
  /* ---------- 0.43.0 语义换行：按词语与特殊组合包裹不可断行单元 ----------
     浏览器默认会给中文逐字断行、给韩语逐音节断行，容易出现「间隔复 / 习」「일어나 / 요.」
     这类把完整词语拆开、末行只剩一个孤字的情况。这里在渲染后用 Intl.Segmenter
     把中文词、韩语词（韩语助词已随词根成块）、数字+量词、英文缩写分别包成行内
     不可断单元 <x-w>，词与词之间仍保留正常折行机会；配合 CSS 的 text-wrap:
     balance / pretty，每行长度会自动均衡，且不改变 textContent 与交互事件。 */
  var _semZh = null, _semKo = null, _semObs = null
  var SEM_PREFIX = '第每各共全不可再并或及和与从到为按对向于以把被让给用在有无非很最更还也都就只才已未先均仅刚将正总常'
  var SEM_SUFFIX = '的了着过吗呢吧啊呀地得们化性者员家学点处式型感度率量法力心体位级版期次层面边里中上下内外前后'
  var SEM_PUNCT = /^[.,!?;:…~〜)\]】」』》”’]+$/
  var SEM_CJK = /[\u3000-\u303F\u3400-\u9FFF\uF900-\uFAFF\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F\uFF00-\uFFEF]/
  var SEM_ATOM = /^(?:(?:https?:\/\/|www\.)[^\s，。；、）)】」』》]+|(?:EPS-TOPIK|TOPIK|HSK|JLPT)\s+(?:I{1,3}|IV|\d+(?:\s*级)?)|第\s*\d+(?:[.,:：\-–—~\/]\d+)*(?:\s*(?:个月|分钟|小时|秒钟|秒|分|个|张|句|条|级|单元|天|周|月|年|次|音|词|篇|套|题|页|位|名|岁|人|种|类|组|项|门|届|期|成|遍|轮|关|章|节|课|步|倍|层|部|册|本|件|台|款|%|％|개|명|분|시간|일|월|년|회|번|권|장|쪽|층|원|점))?|\d+(?:[.,:：\-–—~\/]\d+)*(?:\s*(?:个月|分钟|小时|秒钟|秒|分|个|张|句|条|级|单元|天|周|月|年|次|音|词|篇|套|题|页|位|名|岁|人|种|类|组|项|门|届|期|成|遍|轮|关|章|节|课|步|倍|层|部|册|本|件|台|款|%|％|개|명|분|시간|일|월|년|회|번|권|장|쪽|층|원|점))?|[A-Za-z]\s*[–—~-]\s*[A-Za-z](?![A-Za-z])|[A-Za-z0-9_]+(?:[.\-_/+][A-Za-z0-9_]+)*(?:[%％])?)/
  function semSegmenter(lang) {
    if (!window.Intl || !Intl.Segmenter) return null
    try {
      if (lang === 'ko') return _semKo || (_semKo = new Intl.Segmenter('ko', { granularity: 'word' }))
      return _semZh || (_semZh = new Intl.Segmenter('zh-Hans', { granularity: 'word' }))
    } catch (e) { return null }
  }
  function semPush(out, s, wrap) {
    if (!s) return
    if (wrap) {
      // 超长词（例如没有空格的整句）不强行 nowrap，交给 overflow-wrap 兜底，避免横向溢出
      if (s.length > 12 && /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(s)) wrap = false
      if (s.length > 24) wrap = false
    }
    var last = out[out.length - 1]
    if (!wrap && last && !last.wrap) { last.s += s; return }
    out.push({ s: s, wrap: !!wrap })
  }
  function semSegmentRun(run, isKo, out) {
    var seg = semSegmenter(isKo ? 'ko' : 'zh')
    if (!seg) { semPush(out, run, false); return }
    var raw = Array.from(seg.segment(run))
    var arr = raw.map(function (x) { return { s: x.segment, w: !!x.isWordLike, start: x.index, end: x.index + x.segment.length } })
    if (!isKo) {
      // 中文按词切分后，把虚词/单字与相邻词合并：避免「全 / 阶段」「知识 / 点」这种把词拆碎
      var changed = true, guard = 0
      while (changed && guard++ < 64) {
        changed = false
        for (var i = 0; i < arr.length - 1; i++) {
          var a = arr[i], b = arr[i + 1]
          if (!a.w || !b.w || a.end !== b.start) continue
          var merge = false
          var isPre = function (s) {
            if (!s || s.length > 2) return false
            for (var q = 0; q < s.length; q++) if (SEM_PREFIX.indexOf(s.charAt(q)) < 0) return false
            return true
          }
          var aPre = isPre(a.s)
          var bPre = isPre(b.s)
          var bSuf = b.s.length === 1 && SEM_SUFFIX.indexOf(b.s) >= 0
          if (aPre && a.s.length + b.s.length <= 4) merge = true
          else if (bSuf && a.s.length + b.s.length <= 5) merge = true
          else if (a.s.length === 1 && !aPre && a.s.length + b.s.length <= 4) merge = true
          // 单字虚词（为/在/从/和…）向后跟中心词合并，不能粘到前一个词尾
          else if (b.s.length === 1 && !bPre && a.s.length <= 3) merge = true
          if (merge) {
            arr.splice(i, 2, { s: a.s + b.s, w: true, start: a.start, end: b.end })
            changed = true
            break
          }
        }
      }
    }
    for (var k = 0; k < arr.length; k++) {
      var it = arr[k]
      if (!it.w) {
        var last = out[out.length - 1]
        // 韩语词尾标点跟着前一个词，不把「.」「!」甩到下一行开头
        if (isKo && last && last.wrap && SEM_PUNCT.test(it.s)) { last.s += it.s; continue }
        semPush(out, it.s, false)
      } else semPush(out, it.s, true)
    }
  }
  function semTokens(text) {
    var out = [], i = 0
    while (i < text.length) {
      var rest = text.slice(i)
      var m = SEM_ATOM.exec(rest)
      if (m && m[0]) { semPush(out, m[0], true); i += m[0].length; continue }
      var ch = text.charAt(i)
      if (SEM_CJK.test(ch)) {
        var j = i + 1
        while (j < text.length && SEM_CJK.test(text.charAt(j))) j++
        var run = text.slice(i, j)
        var isKo = /[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(run)
        semSegmentRun(run, isKo, out)
        i = j
        continue
      }
      var last = out[out.length - 1]
      // 英文句点/问号等闭合标点跟随前一个语义组，避免标点被单独推到下一行
      if (/^[.,!?;:…)\]】」』》”’]$/.test(ch) && last && last.wrap) { last.s += ch; i++; continue }
      if (last && !last.wrap) last.s += ch
      else out.push({ s: ch, wrap: false })
      i++
    }
    // 极端兜底：任何切分都不允许增删原字符
    var joined = out.map(function (x) { return x.s }).join('')
    return joined === text ? out : [{ s: text, wrap: false }]
  }
  function semEnhanceNode(node) {
    if (!node || node.nodeType !== 3) return
    var text = node.nodeValue
    if (!text || text.length < 2) return
    if (!/[\u3400-\u9FFF\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(text)) return
    if (text.indexOf('\n') >= 0) return
    var parent = node.parentNode
    if (!parent || parent.nodeType !== 1) return
    if (parent.closest && parent.closest('x-w,script,style,noscript,textarea,input,select,option,code,pre,svg,math,[contenteditable="true"],[contenteditable=""],.sr-only,[data-no-semantic]')) return
    try {
      var cs = window.getComputedStyle(parent)
      if (cs && (cs.whiteSpace === 'nowrap' || cs.whiteSpace === 'pre')) return
      // flex / grid 容器里的直接文本会各自成为 flex/grid item，包成多个 <x-w> 会被拆成多列多行；
      // 这类容器本身已有自己的排布规则，不再插入语义分组。
      if (cs && /(flex|grid)/.test(cs.display || '')) return
    } catch (e0) {}
    var parts = semTokens(text)
    var any = false
    for (var i = 0; i < parts.length; i++) if (parts[i].wrap) { any = true; break }
    if (!any) return
    var frag = document.createDocumentFragment()
    for (var k = 0; k < parts.length; k++) {
      if (parts[k].wrap) {
        var w = document.createElement('x-w')
        w.textContent = parts[k].s
        frag.appendChild(w)
      } else frag.appendChild(document.createTextNode(parts[k].s))
    }
    parent.replaceChild(frag, node)
  }
  function semObserve() {
    if (!_semObs || !chrome || !chrome.main) return
    _semObs.observe(chrome.main, { childList: true, subtree: true, characterData: true })
    _semObs.takeRecords()
  }
  function enhanceTypography(root) {
    if (!root) return
    if (_semObs) _semObs.disconnect()
    try {
      if (root.nodeType === 3) semEnhanceNode(root)
      else if (root.nodeType === 1 && !(root.closest && root.closest('x-w'))) {
        var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null)
        var list = [], n
        while ((n = walker.nextNode())) list.push(n)
        for (var i = 0; i < list.length; i++) semEnhanceNode(list[i])
      }
    } finally {
      semObserve()
    }
  }
  function initTypographyObserver() {
    if (!window.MutationObserver || !chrome || !chrome.main) return
    if (_semObs) _semObs.disconnect()
    _semObs = new MutationObserver(function (muts) {
      if (!chrome || !chrome.main) return
      var targets = []
      for (var i = 0; i < muts.length; i++) {
        var mu = muts[i]
        if (mu.type === 'characterData') {
          var t = mu.target
          if (t && t.parentNode && !(t.parentNode.closest && t.parentNode.closest('x-w'))) targets.push(t)
        } else {
          for (var j = 0; j < mu.addedNodes.length; j++) {
            var a = mu.addedNodes[j]
            if (a.nodeType === 1 && a.tagName === 'X-W') continue
            if (a.parentNode && a.parentNode.closest && a.parentNode.closest('x-w')) continue
            targets.push(a)
          }
        }
      }
      if (!targets.length) return
      if (_semObs) _semObs.disconnect()
      try {
        for (var k = 0; k < targets.length; k++) {
          if (!targets[k].isConnected) continue
          if (targets[k].nodeType === 3) semEnhanceNode(targets[k])
          else enhanceTypography(targets[k])
        }
      } finally {
        semObserve()
      }
    })
    semObserve()
  }
  function render(forceTop) {
    var expectedHash = currentRouteHash()
    if (location.hash !== expectedHash) {
      try { history.replaceState({ h30: expectedHash, h30Pos: histPos, h30Return: navReturn || null }, '', expectedHash) } catch (e0) {}
    }
    histByPos[histPos] = expectedHash
    var r = route()
    var incomingKey = expectedHash
    if (lastRender.key && lastRender.name) pageMemory[lastRender.key] = capturePageMemory()
    var mem = pageMemory[incomingKey]
    var y = window.scrollY
    var samePage = lastRender.name === r.name && lastRender.param === (r.param || null)
    var inPageSwap = !!lastRender.name && lastRender.name === r.name && !samePage && isSelectParamChange({ name: lastRender.name, param: lastRender.param }, r)
    var motion = ''
    if (!lastRender.name) motion = 'first'
    else if (!samePage && !inPageSwap) {
      // 显式动作（应用内返回）优先；其余一律按层级差定方向，
      // 系统返回 / 深链 / 点标签走同一套规则，不会各说各话。
      if (pendingBack) motion = 'back'
      else {
        var fromDepth = pageDepth(lastRender)
        var toDepth = pageDepth(r)
        motion = toDepth > fromDepth ? 'in' : toDepth < fromDepth ? 'back' : 'tab'
      }
    }
    var swap = swapDir || (inPageSwap ? 'in' : '')
    swapDir = ''
    pendingBack = false
    if (lastRender.name && lastRender.name !== r.name && (recording || recStream || recUrl)) resetRecording()
    else if (r.name !== 'speak' && r.name !== 'intro' && r.name !== 'oral' && r.name !== 'dialogue' && r.name !== 'studio' && r.name !== 'skits' && (recording || recStream || recUrl)) resetRecording()
    if (r.name !== 'speak' && r.name !== 'intro' && r.name !== 'oral' && r.name !== 'radio' && r.name !== 'studio' && r.name !== 'skits') stopSpeech()
    if (r.name !== 'check') stopCheckClock()
    var view = renderViewHtml(r)
    var c = ensureChrome()
    syncTopbar(r)
    c.main.className = 'shell'
    c.main.setAttribute('data-route', r.name)
    c.main.innerHTML = view.replace(/♪/g, icon('play', 'icon-inline'))
    enhanceTypography(c.main)
    enhanceScrollRails(c.main)
    hkbSyncUi()
    syncBackButtonFromHead(r, c)
    if (swap) {
      var swaps = c.main.querySelectorAll('[data-swap]')
      for (var si = 0; si < swaps.length; si++) swaps[si].classList.add('swap-' + swap)
    }
    if (motion) {
      // 类名相同（比如连着切两个标签）也要重放入场：先清掉、让浏览器认一次样式，再挂回去
      void c.main.offsetWidth
      c.main.classList.add('page-' + motion)
    }
    syncTabbar(activeTabFor(r))
    announceRouteForRender(r, c, samePage, swap)
    if (currentAudio) setTimeout(updatePlayerBar, 0)
    lastRender = { name: r.name, param: r.param || null, key: incomingKey }
    restoreScrollAfterRender(r, mem, y, samePage, inPageSwap, forceTop)
    postRenderPageHooks(r, motion)
    requestAnimationFrame(function () { revealActiveSceneChip(); updateTopBack() })
    autoSpeakAfterRender(r)
  }

  /* ---------- 事件 ---------- */
    /* 覆盖动作（保持原顺序）：radio-prev, radio-next, radio-jump, radio-toggle-kr, radio-toggle-zh, radio-restart, radio-play-all, hkb-toggle, hkb-hide, hkb-key, hkb-space, hkb-back, picker-toggle, picker-choose */
  async function handleClickActionsRadio(t, action, e) {
    if (action === 'radio-prev' || action === 'radio-next' || action === 'radio-jump') {
      var rscene = route().param
      if (!rscene || !DIALOGUES[rscene]) return true
      stopSpeech()
      var rlines = radioLines(rscene)
      var ridx = radioState.idx
      if (action === 'radio-jump') ridx = Number(t.dataset.idx) || 0
      else ridx += action === 'radio-next' ? 1 : -1
      radioState.idx = Math.max(0, Math.min(rlines.length - 1, ridx))
      render()
      return true
    }
    if (action === 'radio-toggle-kr') { radioState.hideKr = !radioState.hideKr; render(); return true }
    if (action === 'radio-toggle-zh') { radioState.showZh = !radioState.showZh; render(); return true }
    if (action === 'radio-restart') {
      stopSpeech()
      radioState.idx = 0
      radioState.hideKr = true
      radioState.showZh = false
      render(true)
      return true
    }
    if (action === 'radio-play-all') {
      var pscene = route().param
      var plines = radioLines(pscene || '')
      if (!plines.length) return true
      var prate = state.settings.playerRate || 1
      playSequence(plines.map(function (x) { return x.kr }), prate, 420, function (i) {
        radioMark(pscene, i)
        if (route().name === 'radio' && route().param === pscene) {
          radioState.idx = i
          render()
        }
      })
      return true
    }
    if (action === 'hkb-toggle') {
      var hfid = t.dataset.for
      if (!HKB_FIELDS[hfid]) return true
      if (hkbOpenId !== hfid) {
        hkbOpenFor(hfid)
        var hcode = document.getElementById(hfid)
        if (hcode) hcode.focus()
      } else hkbCloseFor(hfid)
      return true
    }
    if (action === 'hkb-hide') {
      hkbCloseFor(t.closest('.h30-kbd') && t.closest('.h30-kbd').dataset.for)
      return true
    }
    if (action === 'hkb-key') { hkbKey(t.dataset.jamo); return true }
    if (action === 'hkb-space') { hkbSpace(); return true }
    if (action === 'hkb-back') { hkbBack(); return true }
    if (action === 'picker-toggle') {
      var pick = t.closest('.picker')
      if (!pick) return true
      var opening = !pick.classList.contains('open')
      closePickers(pick)
      pick.classList.toggle('open', opening)
      var pp = pick.querySelector('.picker-panel')
      if (pp) pp.hidden = !opening
      t.setAttribute('aria-expanded', opening ? 'true' : 'false')
      if (opening) placePicker(pick)
      return true
    }
    if (action === 'picker-choose') {
      var pick2 = t.closest('.picker')
      if (!pick2) return true
      var hidden = pick2.querySelector('input[type="hidden"]')
      if (!hidden) return true
      if (setPickerValue(hidden.id, t.dataset.pickerValue)) {
        closePickers()
        hidden.dispatchEvent(new Event('change', { bubbles: true }))
      }
      return true
    }
    return false
  }

  /* 覆盖动作（保持原顺序）：search-open, onboard-goal, onboard-next, onboard-back, onboard-finish, onboard-skip, app-back, trace-clear, trace-guide, start, plan-toggle, method-gate-open */
  async function handleClickActionsOnboard(t, action, e) {
    if (action === 'search-open') {
      rememberSearch(searchQuery)
      if (t.dataset.name) navUser(t.dataset.name, t.dataset.param || null, 'search')
      return true
    }
    if (action === 'search-recent') {
      searchQuery = t.dataset.q || ''
      var sri = document.getElementById('searchInput')
      var srb = document.getElementById('searchResults')
      if (sri) { sri.value = searchQuery; try { sri.focus() } catch (e2) {} }
      if (srb) srb.innerHTML = searchRows(searchQuery)
      return true
    }
    if (action === 'search-clear-recent') {
      clearRecentSearches()
      var srb2 = document.getElementById('searchResults')
      if (srb2) srb2.innerHTML = searchHomeHtml()
      return true
    }
    if (action === 'onboard-goal') {
      var og = Number(t.dataset.goal)
      if ([10, 15, 20, 30].indexOf(og) >= 0) state.settings.dailyGoal = og
      save(); render(); return true
    }
    if (action === 'onboard-next') { onboardStep = Math.min(2, onboardStep + 1); render(); return true }
    if (action === 'onboard-back') { onboardStep = Math.max(0, onboardStep - 1); render(); return true }
    if (action === 'onboard-finish') { finishOnboarding(false); return true }
    if (action === 'onboard-skip') { finishOnboarding(true); return true }
    if (action === 'app-back') { appBack(t.dataset.backTarget || '', t.dataset.backHistory === '1'); return true }
    if (action === 'trace-clear') { clearLetterTrace(); return true }
    if (action === 'trace-guide') {
      var tp = document.getElementById('tracePad')
      if (tp) {
        tp.classList.toggle('hide-ghost')
        t.textContent = tp.classList.contains('hide-ghost') ? '显示外框' : '隐藏外框'
      }
      return true
    }
    if (action === 'start') { startSession(); return true }
    if (action === 'plan-toggle') { togglePlanDone(Number(t.dataset.plan)); return true }
    if (action === 'method-gate-open') {
      var mgi = Number(t.dataset.gate) || 0
      if (!METHOD || !METHOD.gates || !METHOD.gates[mgi]) return true
      stopSpeech()
      methodUI.run = { gate: mgi, q: 0, picked: null, correct: 0, done: false }
      render()
      methodScrollTo('.gate-run')
      return true
    }
    return false
  }

  /* 覆盖动作（保持原顺序）：method-gate-pick, method-gate-next, method-gate-close, method-builder-subj, method-builder-obj, method-wrap-verb, method-wrap-form, method-particle-pick, method-particle-next, method-reg-case, method-reg-level, method-pack */
  async function handleClickActionsMethod(t, action, e) {
    if (action === 'method-gate-pick') {
      var mrun = methodUI.run
      if (!mrun || mrun.done || mrun.picked !== null || !METHOD || !METHOD.gates) return true
      var mgate = METHOD.gates[mrun.gate]
      var mq = mgate && mgate.questions[mrun.q]
      var midx = Number(t.dataset.idx)
      if (!mq || !(midx >= 0 && midx < mq.options.length)) return true
      mrun.picked = midx
      if (midx === mq.answer) mrun.correct++
      render()
      return true
    }
    if (action === 'method-gate-next') {
      var mrun2 = methodUI.run
      if (!mrun2 || mrun2.done || mrun2.picked === null || !METHOD || !METHOD.gates) return true
      var mgate2 = METHOD.gates[mrun2.gate]
      if (!mgate2) return true
      if (mrun2.q < mgate2.questions.length - 1) {
        mrun2.q++
        mrun2.picked = null
        render()
        methodScrollTo('.gate-run')
      } else {
        mrun2.done = true
        state.method = state.method || { gates: {} }
        state.method.gates = state.method.gates || {}
        var mprev = state.method.gates[mgate2.id] || { best: 0, passed: false }
        var mbest = Math.max(Number(mprev.best) || 0, mrun2.correct)
        var mpass = !!mprev.passed || mrun2.correct >= mgate2.pass
        state.method.gates[mgate2.id] = { best: mbest, passed: mpass, at: new Date().toISOString() }
        save()
        render()
        methodScrollTo('.gate-run')
        toast(mrun2.correct >= mgate2.pass ? '通过：' + mrun2.correct + ' / ' + mgate2.questions.length + ' 题' : '最佳 ' + mbest + ' / ' + mgate2.questions.length + '，先回 ' + mgate2.nextLabel + ' 复习')
      }
      return true
    }
    if (action === 'method-gate-close') { methodUI.run = null; render(); methodScrollTo('#method-gates'); return true }
    if (action === 'method-builder-subj') { methodUI.subj = Math.max(0, Number(t.dataset.i) || 0); render(); return true }
    if (action === 'method-builder-obj') { methodUI.obj = Math.max(0, Number(t.dataset.i) || 0); render(); return true }
    if (action === 'method-wrap-verb') { methodUI.verb = Math.max(0, Number(t.dataset.i) || 0); render(); return true }
    if (action === 'method-wrap-form') { methodUI.form = Math.max(0, Number(t.dataset.i) || 0); render(); return true }
    if (action === 'method-particle-pick') {
      if (methodUI.particleAns !== null) return true
      var pqs = (METHOD && METHOD.particles && METHOD.particles.quiz) || []
      var pqi = methodUI.particleQ
      var pidx = Number(t.dataset.i)
      if (!pqs[pqi] || !(pidx >= 0 && pidx < pqs[pqi].options.length)) return true
      methodUI.particleAns = pidx
      render()
      return true
    }
    if (action === 'method-particle-next') {
      var plist = (METHOD && METHOD.particles && METHOD.particles.quiz) || []
      methodUI.particleAns = null
      methodUI.particleQ = (methodUI.particleQ + 1) % Math.max(1, plist.length)
      render()
      return true
    }
    if (action === 'method-reg-case') { methodUI.regCase = Math.max(0, Number(t.dataset.i) || 0); render(); return true }
    if (action === 'method-reg-level') { methodUI.regLevel = Math.max(0, Number(t.dataset.i) || 0); render(); return true }
    if (action === 'method-pack') { methodUI.pack = Math.max(0, Number(t.dataset.i) || 0); render(); return true }
    return false
  }

  /* 覆盖动作（保持原顺序）：ahead-start, ahead-reset, practice-start, drill-start, drill-menu, drill-dictation-submit, dict-hint, drill-choice, drill-token, drill-undo, drill-order-submit, drill-next */
  async function handleClickActionsDrill(t, action, e) {
    if (action === 'ahead-start') {
      if (dayIndex() >= 30) { toast('已经是第 30 天'); return true }
      state.aheadDate = dateKey()
      save()
      toast('已解锁第 ' + (dayIndex() + 1) + ' 天新卡；只提前一天')
      startSession()
      return true
    }
    if (action === 'ahead-reset') {
      state.aheadDate = null
      save()
      render()
      return true
    }
    if (action === 'practice-start') { startPracticeBurst(Number(t.dataset.min) || 5); return true }
    if (action === 'drill-start') { startDrill(t.dataset.mode, Number(t.dataset.count) || 0); return true }
    if (action === 'drill-menu') { drillRun = null; navUser('practice'); return true }
    if (action === 'drill-dictation-submit') { drillSubmitDictation(); return true }
    if (action === 'dict-hint') { dictHint = t.dataset.level || 'first'; render(); return true }
    if (action === 'drill-choice') { drillPickChoice(t.dataset.choice); return true }
    if (action === 'drill-token') { drillPickToken(Number(t.dataset.index)); return true }
    if (action === 'drill-undo') { drillUndoToken(); return true }
    if (action === 'drill-order-submit') { drillSubmitOrder(); return true }
    if (action === 'drill-next') { drillNext(); return true }
    return false
  }

  /* 覆盖动作（保持原顺序）：drill-retry, drill-retry-same, freeze-streak, toggle-reminder, restore-preimport, lan-offer, lan-accept, lan-connect, lan-copy, lan-cancel, card-new, card-edit */
  async function handleClickActionsLan(t, action, e) {
    if (action === 'drill-retry') {
      var dmode = t.dataset.mode
      drillRun = null
      startDrill(dmode, 2)
      return true
    }
    if (action === 'drill-retry-same') {
      if (!drillRun) return true
      drillRun.feedback = null
      dictDraft = ''
      var rq = currentDrill()
      render()
      if (rq) {
        var ra = rq.audio || rq.target || rq.answer
        if (ra) speak(ra)
      }
      var ri = document.getElementById('dictationInput')
      if (ri) ri.focus()
      return true
    }
    if (action === 'freeze-streak') { freezeStreak(); return true }
    if (action === 'toggle-reminder') {
      state.settings.reminderOn = !state.settings.reminderOn
      save(); render(); return true
    }
    if (action === 'restore-preimport') { restorePreImport(); return true }
    if (action === 'lan-offer') { lanMakeOffer(); return true }
    if (action === 'lan-accept') { lanAccept(); return true }
    if (action === 'lan-connect') { lanConnect(); return true }
    if (action === 'lan-copy') { lanCopy(); return true }
    if (action === 'lan-cancel') { lanReset(); toast('已取消直传'); render(); return true }
    if (action === 'card-new') { session = null; navUser('cards', 'new'); return true }
    if (action === 'card-edit') { session = null; navUser('cards', t.dataset.id); return true }
    return false
  }

  /* 覆盖动作（保持原顺序）：card-save, card-del, card-exit, review-day, review-practice, review-filter, review-resume, start-check, check-good, check-bad, check-asr, asr-test */
  async function handleClickActionsReview(t, action, e) {
    if (action === 'card-save') { saveCardForm(); return true }
    if (action === 'card-del') { deleteCustomCard(t.dataset.id); return true }
    if (action === 'card-exit') {
      endSession()
      return true
    }
    if (action === 'review-day') {
      navUser('review', t.dataset.date === dateKey() ? null : t.dataset.date)
      return true
    }
    if (action === 'review-practice') { practiceReview(t.dataset.date || dateKey()); return true }
    if (action === 'review-filter') { state.ui.reviewWrong = !state.ui.reviewWrong; save(); render(); return true }
    if (action === 'review-resume') { resumeLastSession(); return true }
    if (action === 'start-check') { startCheck(); return true }
    if (action === 'check-good') { markCheck(true); return true }
    if (action === 'check-bad') { markCheck(false); return true }
    if (action === 'check-asr') { startCheckAsr(); return true }
    if (action === 'asr-test') { testAsr(); return true }
    return false
  }

  /* 覆盖动作（保持原顺序）：grammar-pattern, grammar-quiz-start, final-record, quiz-start, quiz-answer, quiz-next, quiz-retry, journal-save, writing-pattern, writing-pick, writing-filter, writing-clear */
  async function handleClickActionsQuiz(t, action, e) {
    if (action === 'grammar-pattern') {
      grammarPick = null
      navUser('grammar', t.dataset.pattern); return true
    }
    if (action === 'grammar-quiz-start') {
      startGrammarQuiz(!!t.dataset.all); return true
    }
    if (action === 'final-record') {
      var qz = state.quizzes || {}
      var gl = state.grammar.quizLast
      var ol = state.oral.last
      var hits = [
        !!(qz.sound && qz.sound.accuracy >= 90),
        !!(qz.pairs && qz.pairs.accuracy >= 80),
        !!(qz.vocab && qz.vocab.accuracy >= 80),
        !!(qz.listen && qz.listen.accuracy >= 80),
        !!(gl && gl.accuracy >= 80),
        !!(ol && ol.score >= 3)
      ].filter(Boolean).length
      var run = { at: new Date().toISOString(), passed: hits, total: 6 }
      state.final.runs = (state.final.runs || []).concat([run]).slice(-6)
      state.final.last = run
      save()
      toast('已记录：' + hits + '/6 项达标')
      render(); return true
    }
    if (action === 'quiz-start') { startQuiz(t.dataset.mode); return true }
    if (action === 'quiz-answer') { quizAnswer(t.dataset.choice); return true }
    if (action === 'quiz-next') { quizNext(); return true }
    if (action === 'quiz-retry') { startQuiz(t.dataset.mode, 2); return true }
    if (action === 'journal-save') {
      var jn = document.getElementById('journalNote')
      var jv = jn ? jn.value.trim() : ''
      var jday = Number(t.dataset.day) || dayIndex()
      var jdk = t.dataset.date || dateKeyOfDay(jday)
      if (!jv) { toast('先写一句再保存，手账会更有用'); return true }
      if (!state.journal.notes) state.journal.notes = {}
      if (!state.journal.savedAt || typeof state.journal.savedAt !== 'object') state.journal.savedAt = {}
      state.journal.notes[jdk] = jv
      state.journal.savedAt[jdk] = new Date().toISOString()
      save()
      toast('已保存第 ' + jday + ' 天手账笔记（盖章仍由当天三段计划 3/3 决定）')
      render(); return true
    }
    if (action === 'writing-pattern') {
      captureWritingInput()
      flushWritingDraft()
      hkbCommit()
      var nextWritingId = t.dataset.pattern
      if (nextWritingId && nextWritingId !== writingPattern) {
        writingPattern = nextWritingId
        writingPick = null
        writingText = writingDraftOf(writingPattern)
      }
      hkbOpenId = ''
      save()
      goRoute('writing', writingPattern, { replace: true, returnTo: navReturn })
      return true
    }
    if (action === 'writing-pick') {
      captureWritingInput()
      writingPick = t.dataset.word
      render(); return true
    }
    if (action === 'writing-filter') {
      captureWritingInput()
      if (writingPattern) {
        if (!state.writing.drafts || typeof state.writing.drafts !== 'object' || Array.isArray(state.writing.drafts)) state.writing.drafts = {}
        if (writingText) state.writing.drafts[writingPattern] = writingText
        else delete state.writing.drafts[writingPattern]
      }
      writingFilter = t.dataset.filter || 'week'
      save(); render(); return true
    }
    if (action === 'writing-clear') {
      writingText = ''
      if (writingPattern && state.writing && state.writing.drafts && typeof state.writing.drafts === 'object') delete state.writing.drafts[writingPattern]
      save(); toast('已清空当前句型草稿'); render(); return true
    }
    return false
  }

  /* 覆盖动作（保持原顺序）：writing-submit, wordbook-add, wordbook-del, wordbook-to-card, wordbook-all-cards, wordbook-quiz-start, wordbook-quiz-weak, wordbook-reveal, wordbook-grade, wordbook-next, wordbook-quiz-exit, reading-done */
  async function handleClickActionsWordbook(t, action, e) {
    if (action === 'writing-submit') {
      var win = document.getElementById('writingInput')
      var wtext = win ? win.value.trim() : ''
      if (!wtext) { toast('先写一句韩语'); return true }
      var pats = (C.grammar && C.grammar.patterns) || []
      var cp = pats.filter(function (x) { return x.id === writingPattern })[0] || pats.filter(function (x) { return x.id === writingDefaultPatternId() })[0] || pats[0]
      writingPattern = cp.id
      var used = writingPick ? wtext.indexOf(writingPick) >= 0 : (cp.substitutions || []).some(function (w) { return wtext.indexOf(w) >= 0 })
      var ok = used && normalizeKr(wtext).length >= 2
      var run = { pattern: cp.id, word: writingPick || '', text: wtext, ok: ok, at: new Date().toISOString() }
      if (!state.writing.drafts || typeof state.writing.drafts !== 'object' || Array.isArray(state.writing.drafts)) state.writing.drafts = {}
      state.writing.drafts[cp.id] = wtext
      state.writing.runs = (state.writing.runs || []).concat([run]).slice(-20)
      save()
      writingText = wtext
      toast(ok ? '已保存：句子里已包含所选替换词' : '已保存：句子里还没出现所选替换词')
      render(); return true
    }
    if (action === 'wordbook-add') {
      var added = wordbookToggle(t.dataset.kr, t.dataset.zh)
      toast(added ? '已收进生词本' : '已从生词本移除')
      Array.prototype.forEach.call(document.querySelectorAll('[data-action="wordbook-add"]'), function (el) {
        if (el.dataset.kr !== t.dataset.kr) return
        var has = wordbookHas(el.dataset.kr)
        el.setAttribute('aria-pressed', has ? 'true' : 'false')
        el.setAttribute('aria-label', has ? '从生词本移除' : '收进生词本')
        if (el.classList.contains('icon-btn')) el.textContent = has ? '★' : '☆'
        else el.textContent = has ? '★ 已在生词本' : '☆ 收进生词本'
      })
      return true
    }
    if (action === 'wordbook-del') {
      state.wordbook = (state.wordbook || []).filter(function (w) { return w.kr !== t.dataset.kr })
      save(); toast('已移出生词本'); render(); return true
    }
    if (action === 'wordbook-to-card') {
      var wk = String(t.dataset.kr || '')
      var ww = (state.wordbook || []).filter(function (w) { return w.kr === wk })[0]
      if (!ww) return true
      var ref = 'wordbook:' + ww.kr
      if ((state.customCards || []).some(function (c) { return c.refId === ref })) { toast('这个词已经转成卡片了'); return true }
      state.customCards = [{ id: 'card-' + Date.now() + '-' + Math.floor(Math.random() * 1000), front: ww.kr, back: ww.zh || '（待补释义）', source: '生词本', refId: ref, day: dayIndex(), createdAt: new Date().toISOString() }].concat(state.customCards || []).slice(0, 100)
      save(); toast('已转成自定义卡片'); render(); return true
    }
    if (action === 'wordbook-all-cards') {
      var wbList = state.wordbook || []
      var have = {}
      ;(state.customCards || []).forEach(function (c) { if (c.refId) have[c.refId] = 1 })
      var addN = 0
      var fresh = []
      wbList.forEach(function (w) {
        var rf = 'wordbook:' + w.kr
        if (have[rf]) return
        var room = 100 - ((state.customCards || []).length + fresh.length)
        if (room <= 0) return
        have[rf] = 1
        fresh.push({ id: 'card-' + Date.now() + '-' + addN, front: w.kr, back: w.zh || '（待补释义）', source: '生词本', refId: rf, day: dayIndex(), createdAt: new Date().toISOString() })
        addN++
      })
      if (!addN) { toast('这些词都已经有自定义卡片了'); return true }
      state.customCards = fresh.concat(state.customCards || []).slice(0, 100)
      save(); toast('已转成 ' + addN + ' 张自定义卡片' + ((state.customCards || []).length >= 100 ? '（上限 100 张）' : '')); render(); return true
    }
    if (action === 'wordbook-quiz-start') {
      var wbl = state.wordbook || []
      if (!wbl.length) { toast('生词本还是空的'); return true }
      wbQuiz = { order: shuffle(wbl.map(function (_, i) { return i })), idx: 0, reveal: false, stats: { know: 0, fuzzy: 0, unknown: 0 }, weak: [], done: false }
      render(); return true
    }
    if (action === 'wordbook-quiz-weak') {
      if (!wbQuiz || !(wbQuiz.weak || []).length) { toast('这一轮没有模糊/不认识的词'); return true }
      var weakIdx = wbQuiz.weak.slice()
      wbQuiz = { order: shuffle(weakIdx), idx: 0, reveal: false, stats: { know: 0, fuzzy: 0, unknown: 0 }, weak: [], done: false }
      render(); return true
    }
    if (action === 'wordbook-reveal') { if (wbQuiz) wbQuiz.reveal = true; render(); return true }
    if (action === 'wordbook-grade') {
      if (!wbQuiz || wbQuiz.done) return true
      var g = String(t.dataset.wbGrade || '')
      if (['know', 'fuzzy', 'unknown'].indexOf(g) < 0) return true
      wbQuiz.stats = wbQuiz.stats || { know: 0, fuzzy: 0, unknown: 0 }
      wbQuiz.stats[g] = (wbQuiz.stats[g] || 0) + 1
      if (g !== 'know' && wbQuiz.order[wbQuiz.idx] != null) wbQuiz.weak = (wbQuiz.weak || []).concat([wbQuiz.order[wbQuiz.idx]])
      wbQuiz.idx++
      wbQuiz.reveal = false
      if (wbQuiz.idx >= wbQuiz.order.length) wbQuiz.done = true
      render(); return true
    }
    if (action === 'wordbook-next') {
      if (wbQuiz && !wbQuiz.done) {
        wbQuiz.idx++; wbQuiz.reveal = false
        if (wbQuiz.idx >= wbQuiz.order.length) wbQuiz.done = true
      }
      render(); return true
    }
    if (action === 'wordbook-quiz-exit') { wbQuiz = null; render(); return true }
    if (action === 'reading-done') {
      var rid = t.dataset.id
      if (!state.reading.read) state.reading.read = {}
      state.reading.read[rid] = new Date().toISOString()
      state.reading.last = rid
      save(); toast('已标记读完'); render(); return true
    }
    return false
  }

  /* 覆盖动作（保持原顺序）：reading-zh-toggle, reading-quiz, play-reading, ext-toggle, mistake-filter, mistake-redo, mistake-remove, mistake-redo-pick, mistake-redo-submit, mistake-redo-next, mistake-redo-exit, mistake-clear */
  async function handleClickActionsMistake(t, action, e) {
    if (action === 'reading-zh-toggle') {
      readingZhHidden = !readingZhHidden
      render(); return true
    }
    if (action === 'reading-quiz') {
      var qid = t.dataset.id
      var storyQ = ((C.reading && C.reading.stories) || []).filter(function (s) { return s.id === qid })[0]
      if (!storyQ) return true
      var quizzes = ((C.reading && C.reading.stories) || [])
      var qd = readingQuizData(storyQ, quizzes)
      if (!qd) return true
      var choiceQ = String(t.dataset.choice || '')
      var okQ = choiceQ === qd.answer
      if (!state.reading.quiz) state.reading.quiz = {}
      state.reading.quiz[qid] = { choice: choiceQ, ok: okQ, at: new Date().toISOString() }
      save(); if (okQ) toast('答对了'); render(); return true
    }
    if (action === 'play-reading') {
      var rst = ((C.reading && C.reading.stories) || []).filter(function (s) { return s.id === t.dataset.id })[0]
      if (rst) {
        var rSid = rst.id
        playSequence(rst.sentences.map(function (x) { return x.kr }), 1, 380, function (idx) {
          readingMark(rSid, idx, 'heard')
          var lineEl = document.querySelector('.reading-line[data-read-idx="' + rSid + '-' + idx + '"]')
          if (lineEl) {
            lineEl.classList.add('is-heard')
            var nEl = lineEl.querySelector('.reading-n')
            if (nEl) nEl.textContent = '✓'
          }
        })
      }
      return true
    }
    if (action === 'ext-toggle') {
      var ek = t.dataset.key
      var curExt = extTaskDone(ek, t.dataset.nav)
      if (!state.extension.manual) state.extension.manual = {}
      state.extension.manual[ek] = curExt ? 0 : 1
      if (!state.extension.done) state.extension.done = {}
      if (curExt) delete state.extension.done[ek]
      else state.extension.done[ek] = 1
      save(); render(); return true
    }
    if (action === 'mistake-filter') { mistakeFilter = t.dataset.mode || 'all'; render(); return true }
    if (action === 'mistake-redo') { startMistakeRedo(); return true }
    if (action === 'mistake-remove') {
      var mkey = t.dataset.key
      state.mistakes = (state.mistakes || []).filter(function (x) { return x.key !== mkey })
      save(); toast('已移除这条错题'); render(); return true
    }
    if (action === 'mistake-redo-pick') { finishMistakeRedo(String(t.dataset.val) === String((mistakeRedo && mistakeRedo.items[mistakeRedo.idx] || {}).answer || ''), t.dataset.val); return true }
    if (action === 'mistake-redo-submit') {
      var mEl = document.getElementById('mistakeRedoInput')
      var mm2 = mistakeRedo && mistakeRedo.items[mistakeRedo.idx]
      if (!mm2) return true
      var typedM = mEl ? mEl.value : ''
      if (!String(typedM || '').trim()) { toast('先写出答案'); return true }
      finishMistakeRedo(normalizeKr(typedM) === normalizeKr(mm2.answer) || String(typedM).trim() === String(mm2.answer).trim(), typedM)
      return true
    }
    if (action === 'mistake-redo-next') { if (mistakeRedo) { mistakeRedo.fb = null; mistakeRedo.idx++; if (mistakeRedo.idx >= mistakeRedo.items.length) mistakeRedo.done = true; render() } return true }
    if (action === 'mistake-redo-exit') { mistakeRedo = null; render(); return true }
    if (action === 'mistake-clear') {
      if (!(state.mistakes || []).length) return true
      if (await ask('清空全部错题？清空后不能恢复。')) {
        state.mistakes = []
        mistakeFilter = 'all'
        mistakeRedo = null
        save(); toast('错题已清空'); render()
      }
      return true
    }
    return false
  }

  /* 覆盖动作（保持原顺序）：dialogue-start, dialogue-answer, dialogue-next, dialogue-rec, dialogue-rate, oral-record, oral-rate, grammar-quiz-answer, grammar-quiz-next, grammar-pick, grammar-mark, spell-jamo */
  async function handleClickActionsDialogue(t, action, e) {
    if (action === 'dialogue-start') { startDialogue(t.dataset.scene); return true }
    if (action === 'dialogue-answer') { answerDialogue(Number(t.dataset.i)); return true }
    if (action === 'dialogue-next') { nextDialogue(); return true }
    if (action === 'dialogue-rec') {
      if (recording) stopRecording()
      else {
        var dr = DIALOGUES[t.dataset.scene]
        var dstep = dr && dialogueRun && dr.steps[dialogueRun.idx]
        var dOk = dstep && (dstep.options || []).filter(function (o) { return o.ok })[0]
        if (!dOk) { toast('先选出正确回应，再录这句回应'); return true }
        var dTask = 'dialogue-' + t.dataset.scene + '-' + dialogueRun.idx + '-resp'
        startRecording(dTask, { kind: 'dialogue', kr: dOk.kr, scene: t.dataset.scene, task: dTask, step: dialogueRun.idx })
      }
      return true
    }
    if (action === 'dialogue-rate') {
      if (!state.dialogue.ratings) state.dialogue.ratings = {}
      state.dialogue.ratings[t.dataset.scene + ':' + t.dataset.step] = Number(t.dataset.score) || 0
      save(); render(); return true
    }
    if (action === 'oral-record') {
      if (recording) stopRecording()
      else {
        if (recUrl && recMeta && recMeta.kind === 'oral') resetRecording()
        startRecording('oral-100', { kind: 'oral', label: '100 词口述' })
      }
      return true
    }
    if (action === 'oral-rate') {
      var oscore = Number(t.dataset.score) || 0
      if (!state.oral.attempts.length) { toast('先录一段口述'); return true }
      var olast = state.oral.attempts[state.oral.attempts.length - 1]
      olast.score = oscore
      state.oral.last = olast
      save()
      toast('已记录口述自评 ' + oscore + '/5')
      render(); return true
    }
    if (action === 'grammar-quiz-answer') {
      grammarQuizAnswer(t.dataset.value); return true
    }
    if (action === 'grammar-quiz-next') {
      grammarQuizNext(); return true
    }
    if (action === 'grammar-pick') {
      grammarPick = { pattern: t.dataset.pattern, word: t.dataset.word }
      render(); return true
    }
    if (action === 'grammar-mark') {
      var gkey = t.dataset.pattern + ':' + t.dataset.word
      state.grammar.practiced[gkey] = (Number(state.grammar.practiced[gkey]) || 0) + 1
      if (t.dataset.ok === '1') state.grammar.correct[gkey] = (Number(state.grammar.correct[gkey]) || 0) + 1
      else state.grammar.wrong[gkey] = (Number(state.grammar.wrong[gkey]) || 0) + 1
      grammarPick = null
      save()
      toast(t.dataset.ok === '1' ? '已记录：说对了' : '已记录：还不熟，下次再练')
      render(); return true
    }
    if (action === 'spell-jamo') {
      var kind = t.dataset.kind
      if (kind === 'cho') state.spell.cho = t.dataset.jamo
      else if (kind === 'jung') state.spell.jung = t.dataset.jamo
      else if (kind === 'jong') state.spell.jong = t.dataset.jamo
      save(); render(); return true
    }
    return false
  }

  /* 覆盖动作（保持原顺序）：spell-commit, spell-space, spell-back, spell-clear, spell-quiz-start, spell-submit, spell-next, phonology-rule, shadow-rate, shadow-play, stop-audio, player-stop */
  async function handleClickActionsSpell(t, action, e) {
    if (action === 'spell-commit') {
      var blk = composeSyllable(state.spell.cho, state.spell.jung, state.spell.jong)
      if (!blk) { toast('这个组合不成立'); return true }
      state.spell.out = (state.spell.out + blk).slice(0, 80)
      save(); render(); return true
    }
    if (action === 'spell-space') {
      if (state.spell.out && !/\s$/.test(state.spell.out)) state.spell.out += ' '
      save(); render(); return true
    }
    if (action === 'spell-back') {
      state.spell.out = String(state.spell.out || '').slice(0, -1)
      save(); render(); return true
    }
    if (action === 'spell-clear') {
      state.spell.out = ''
      save(); render(); return true
    }
    if (action === 'spell-quiz-start') { startSpellQuiz(); return true }
    if (action === 'spell-submit') { spellSubmit(); return true }
    if (action === 'spell-next') { spellNext(); return true }
    if (action === 'phonology-rule') {
      phonoQuiz = null
      navUser('phonology', t.dataset.rule); return true
    }
    if (action === 'shadow-rate') {
      state.settings.shadowRate = t.dataset.rate === '1' ? 1 : 0.8
      save(); stopSpeech(); render(); return true
    }
    if (action === 'shadow-play') {
      var shScene = C.phrases.scenes.filter(function (s) { return s.id === state.speak.scene })[0]
      if (!shScene) return true
      var shItems = shScene.items.slice(Math.max(0, state.speak.idx))
      playSequence(shItems.map(function (it) { return it.kr }), state.settings.shadowRate, 120)
      toast(state.settings.shadowRate.toFixed(1) + 'x 影子跟读 · ' + shItems.length + ' 句')
      return true
    }
    if (action === 'stop-audio') { stopSpeech(); toast('已停止播放'); return true }
    if (action === 'player-stop') { stopPlayer(); return true }
    return false
  }

  /* 覆盖动作（保持原顺序）：player-rate, player-loop, voice-measure, lib-new, lib-edit, lib-save, lib-del, lib-draft, lib-card, lib-draft-del, start-phonology, phono-answer */
  async function handleClickActionsLib(t, action, e) {
    if (action === 'player-rate') {
      var rates = [0.75, 1, 1.25]
      var ri = rates.indexOf(Number(state.settings.playerRate))
      state.settings.playerRate = rates[(ri + 1) % rates.length]
      if (currentAudio) {
        try { currentAudio.playbackRate = state.settings.playerRate } catch (e) {}
      }
      save(); updatePlayerBar(); return true
    }
    if (action === 'player-loop') {
      state.settings.playerLoop = !state.settings.playerLoop
      if (currentAudio) currentAudio.loop = state.settings.playerLoop
      save(); updatePlayerBar(); return true
    }
    if (action === 'voice-measure') { paintVoiceCompare(); return true }
    if (action === 'lib-new') { navUser('library', 'new'); return true }
    if (action === 'lib-edit') { navUser('library', t.dataset.id); return true }
    if (action === 'lib-save') { saveLibForm(); return true }
    if (action === 'lib-del') { deleteLib(t.dataset.id); return true }
    if (action === 'lib-draft') { makeLibDraft(t.dataset.id); return true }
    if (action === 'lib-card') { draftToCard(t.dataset.id); return true }
    if (action === 'lib-draft-del') {
      state.library.drafts = (state.library.drafts || []).filter(function (d) { return d.id !== t.dataset.id })
      save(); toast('草稿已删除'); render(); return true
    }
    if (action === 'start-phonology') { startPhonoQuiz(t.dataset.mode); return true }
    if (action === 'phono-answer') { phonoAnswer(t.dataset.choice); return true }
    return false
  }

  /* 覆盖动作（保持原顺序）：intro-record, play-intro, play-intro-script, checkpoint, flip, letter, letter-kind, letter-playall, trace-replay, trace-grade, letter-tab, scene */
  async function handleClickActionsLetter(t, action, e) {
    if (action === 'intro-record') {
      if (recording) stopRecording()
      else startRecording('intro-' + dateKey() + '-' + Date.now(), { kind: 'intro', label: 'D' + dayIndex() + ' 自介', kr: '1 分钟自介', scene: 'intro' })
      return true
    }
    if (action === 'play-intro') { playMine(); return true }
    if (action === 'play-intro-script') {
      if (INTRO_SCENE) playSequence(INTRO_SCENE.items.map(function (it) { return it.kr }))
      return true
    }
    if (action === 'checkpoint') {
      if (!state.check.last) { toast('先做一次拼读自测，再记录检查点'); return true }
      var cpSaved = saveCheckpoint(Number(t.dataset.day))
      if (!cpSaved) return true
      toast('已记录 D' + t.dataset.day + ' 检查点')
      render(); return true
    }
    if (action === 'flip') { if (session) { session.flipped = true; render() } return true }
    if (action === 'letter') {
      if (letterPressFired) { letterPressFired = false; return true }
      goLetter(t.dataset.letter, t.dataset.dir || '')
      return true
    }
    if (action === 'letter-kind') {
      stopSpeech()
      var kindTo = t.dataset.kind === 'vowel' ? 'vowel' : 'consonant'
      var seqKind = letterSequence(kindTo)
      if (!seqKind.length) return true
      var lastOfKind = C.letters.filter(function (l) { return l.id === state.ui.lastLetter && l.kind === kindTo })[0]
      goLetter(lastOfKind ? lastOfKind.id : seqKind[0].id, '')
      return true
    }
    if (action === 'letter-playall') {
      var srAll = route()
      if (srAll.name !== 'letters' || !srAll.param) return true
      var curL = C.letters.filter(function (l) { return l.id === srAll.param })[0]
      if (!curL) return true
      var seqAll = letterSequence(curL.kind)
      stopSpeech()
      playSequence(seqAll.map(function (l) { return l.id }), 1, 420)
      toast('连播 ' + seqAll.length + ' 个字母，点任意字母或返回可停')
      return true
    }
    if (action === 'trace-replay') { replayLetterTrace(); return true }
    if (action === 'trace-grade') {
      if (!traceStrokes.length) { toast('先在浅色字形上描一笔，再判分'); return true }
      if (window.__h30Trace && window.__h30Trace.grade) window.__h30Trace.grade()
      bumpHaptic(4)
      return true
    }
    if (action === 'letter-tab') {
      state.ui.letterTab = t.dataset.kind === 'vowel' ? 'vowel' : 'consonant'
      requestSwap('in')
      save(); render(); return true
    }
    if (action === 'scene') {
      var sceneNow = route().param || C.phrases.scenes[0].id
      requestSwap(sceneSwapDir(sceneNow, t.dataset.scene))
      navUser('phrases', t.dataset.scene); return true
    }
    return false
  }

  /* 覆盖动作（保持原顺序）：phrase-role, speak-scene, speak-pick, speak-step, record, play-mine, ab, play-clip, delete-clip, clear-clips, rate, toggle-zh */
  async function handleClickActionsSpeak(t, action, e) {
    if (action === 'phrase-role') {
      state.ui.phraseRole = ['A', 'B'].indexOf(t.dataset.role) >= 0 ? t.dataset.role : 'off'
      save(); render(); return true
    }
    if (action === 'speak-scene') {
      resetRecording()
      requestSwap(sceneSwapDir(state.speak.scene, t.dataset.scene))
      state.speak.scene = t.dataset.scene
      state.speak.idx = 0
      save(); render(); return true
    }
    if (action === 'speak-pick') {
      resetRecording()
      state.speak.idx = Math.max(0, Number(t.dataset.idx) || 0)
      save(); render(); return true
    }
    if (action === 'speak-step') {
      resetRecording()
      var sc = C.phrases.scenes.filter(function (s) { return s.id === state.speak.scene })[0] || C.phrases.scenes[0]
      var last = Math.max(0, (sc && sc.items ? sc.items.length : 1) - 1)
      state.speak.idx = Math.max(0, Math.min(last, state.speak.idx + (Number(t.dataset.step) || 0)))
      save(); render(); return true
    }
    if (action === 'record') {
      if (recording) stopRecording()
      else startRecording(t.dataset.task)
      return true
    }
    if (action === 'play-mine') { playMine(); return true }
    if (action === 'ab') { playAB(t.dataset.text); return true }
    if (action === 'play-clip') { playClip(t.dataset.id); return true }
    if (action === 'delete-clip') { deleteClip(t.dataset.id); return true }
    if (action === 'clear-clips') {
      if (await ask('删除全部已保存录音？此操作不可撤销。')) {
        clipClear().then(refreshClips).then(function () { render(); toast('录音库已清空') })
      }
      return true
    }
    if (action === 'rate') {
      var task = t.dataset.task
      if (recSupported() && !(recUrl && recTask === task)) {
        toast(state.speak.ratings[task] ? '重录后可更新这次自评' : '先录一遍，再给这次跟读打分')
        return true
      }
      if (!state.speak.ratings[task]) state.speak.ratings[task] = {}
      state.speak.ratings[task][t.dataset.dim] = Number(t.dataset.score) || 0
      state.speak.lastAt = new Date().toISOString()
      save(); render(); return true
    }
    if (action === 'toggle-zh') { state.settings.showZh = !state.settings.showZh; save(); render(); return true }
    return false
  }

  /* 0.35.0 对照兔莉补齐：集中动作处理 */
  function torVal(id) {
    var el = document.getElementById(id)
    return el && typeof el.value === 'string' ? el.value : ''
  }
  function torSplitSentences(text) {
    var out = []
    String(text || '').replace(/\r/g, '').split(/\n+/).forEach(function (line) {
      var arr = line.match(/[^.!?。！？]+[.!?。！？]?/g) || []
      arr.forEach(function (s) { s = String(s).trim(); if (s) out.push(s) })
    })
    return out.slice(0, 80)
  }
  async function handleClickActionsTori(t, action, e) {
    if (!action || action.indexOf('tor-') !== 0) return false
    // 新手村
    if (action === 'tor-village-open') { TOR_UI.villageLesson = t.dataset.lesson || ''; TOR_UI.villageAns = null; render(); return true }
    if (action === 'tor-village-answer') { torVillageAnswer(t.dataset.lesson, Number(t.dataset.qi) || 0, t.dataset.choice || ''); return true }
    if (action === 'tor-listen-start') {
      torVillageStartListen(t.dataset.mode || 'vowel', t.dataset.group || '')
      var lr = TOR_UI.listenRun
      if (lr && lr.items[0]) setTimeout(function () { speak(lr.items[0].say) }, 120)
      return true
    }
    if (action === 'tor-listen-answer') { torVillageListenAnswer(t.dataset.choice || ''); return true }
    if (action === 'tor-listen-next') {
      var lrn = TOR_UI.listenRun
      var nextIdx = lrn ? lrn.idx + 1 : 0
      torVillageListenNext()
      var lr2 = TOR_UI.listenRun
      if (lr2 && !lr2.done && lr2.items[nextIdx]) setTimeout(function () { speak(lr2.items[nextIdx].say) }, 120)
      return true
    }
    if (action === 'tor-listen-restart') {
      var old = TOR_UI.listenRun
      var m = old ? old.mode : 'vowel', g = old ? old.groupId : ''
      torVillageStartListen(m, g)
      return true
    }
    if (action === 'tor-listen-close') { TOR_UI.listenRun = null; render(); return true }
    // 语法练习室
    if (action === 'tor-glab-start') { torGlibStart(t.dataset.mode || 'random'); return true }
    if (action === 'tor-glab-close') { TOR_UI.glabRun = null; render(); return true }
    if (action === 'tor-glab-chapter') { TOR_UI.glabChapter = t.dataset.ch || ''; TOR_UI.glabPattern = ''; render(); return true }
    if (action === 'tor-glab-pattern') { var gpId = t.dataset.pattern || ''; TOR_UI.glabPattern = TOR_UI.glabPattern === gpId ? '' : gpId; render(); return true }
    if (action === 'tor-glab-fav') {
      var pid = t.dataset.pid || ''
      if (pid) {
        state.grammarLab.fav[pid] = !state.grammarLab.fav[pid]
        if (!state.grammarLab.fav[pid]) delete state.grammarLab.fav[pid]
        save(); render()
      }
      return true
    }
    if (action === 'tor-glab-favs') {
      var favPs = torGrammarPatterns().filter(function (p) { return state.grammarLab.fav && state.grammarLab.fav[p.id] })
      if (!favPs.length) { toast('还没有收藏句型，先在章节里点 ☆'); return true }
      TOR_UI.glabPattern = favPs[0].id
      var chapter = torArr((torData().grammarPlus || {}).chapters).filter(function (c) { return (c.ids || []).indexOf(TOR_UI.glabPattern) >= 0 })[0]
      if (chapter) TOR_UI.glabChapter = chapter.id
      render(); return true
    }
    if (action === 'tor-glab-pick') { torGlibPick(t.dataset.choice || ''); return true }
    if (action === 'tor-glab-check') { torGlibCheckOrder(); return true }
    if (action === 'tor-glab-clear') {
      var grun = TOR_UI.glabRun
      if (!grun || grun.done) return true
      var gq = grun.items[grun.idx]
      grun.orderPicked = []
      grun.orderPool = gq ? shuffle((gq.tokens || []).slice()) : []
      render(); return true
    }
    if (action === 'tor-glab-token') {
      var gr = TOR_UI.glabRun
      if (!gr || gr.done || gr.ok != null) return true
      var ti = Number(t.dataset.i)
      if (!gr.orderPool || !gr.orderPool[ti]) return true
      gr.orderPicked = gr.orderPicked || []
      gr.orderPicked.push(gr.orderPool[ti])
      gr.orderPool.splice(ti, 1)
      render(); return true
    }
    if (action === 'tor-glab-next') { torGlibNext(); return true }
    // 输出练习室
    if (action === 'tor-studio-tab') { TOR_UI.studioMode = t.dataset.tab || 'translate'; render(); return true }
    if (action === 'tor-translate-prev' || action === 'tor-translate-next') {
      var trList = torArr((torData().studio || {}).translate)
      var step = action === 'tor-translate-next' ? 1 : -1
      TOR_UI.translateIdx = Math.max(0, Math.min(trList.length - 1, (TOR_UI.translateIdx || 0) + step))
      TOR_UI.translateDraft = ''
      TOR_UI.translateResult = null
      render(); return true
    }
    if (action === 'tor-translate-check') {
      var tl = torArr((torData().studio || {}).translate)
      var tit = tl[TOR_UI.translateIdx || 0]
      if (!tit) return true
      var input = torVal('torTranslateInput') || TOR_UI.translateDraft || ''
      TOR_UI.translateDraft = input
      if (!input.trim()) { toast('先写下你的韩语翻译'); return true }
      var norm = torNorm(input)
      var kws = tit.keywords || []
      var hits = kws.filter(function (k) { return norm.indexOf(torNorm(k)) >= 0 })
      var ok = kws.length ? hits.length >= Math.max(1, Math.ceil(kws.length * 0.8)) : true
      var rec = { input: input, hits: hits, ok: ok, score: kws.length ? Math.round(hits.length / kws.length * 100) : 100, at: new Date().toISOString() }
      state.studio.translate[tit.id] = rec
      TOR_UI.translateResult = Object.assign({ id: tit.id }, rec)
      torPractice('translate', 1)
      save(); render(); return true
    }
    if (action === 'tor-imitate-prev' || action === 'tor-imitate-next') {
      var il = torArr((torData().studio || {}).imitate)
      TOR_UI.imitateIdx = Math.max(0, Math.min(il.length - 1, (TOR_UI.imitateIdx || 0) + (action === 'tor-imitate-next' ? 1 : -1)))
      TOR_UI.imitateDraft = ''
      render(); return true
    }
    if (action === 'tor-imitate-save') {
      var il2 = torArr((torData().studio || {}).imitate)
      var ii = il2[TOR_UI.imitateIdx || 0]
      if (!ii) return true
      var txt = (torVal('torImitateInput') || TOR_UI.imitateDraft || '').trim()
      if (!txt) { toast('先写一句你的仿写'); return true }
      var prevI = state.studio.imitate[ii.id] || {}
      state.studio.imitate[ii.id] = { text: txt, chars: txt.replace(/\s/g, '').length, score: prevI.score || 0, at: new Date().toISOString() }
      torPractice('imitate', 1)
      save(); render(); return true
    }
    if (action === 'tor-imitate-rate') {
      var il3 = torArr((torData().studio || {}).imitate)
      var ii3 = il3[TOR_UI.imitateIdx || 0]
      if (!ii3) return true
      var curI = state.studio.imitate[ii3.id] || { text: '', at: new Date().toISOString() }
      curI.score = Number(t.dataset.score) || 0
      state.studio.imitate[ii3.id] = curI
      save(); render(); return true
    }
    if (action === 'tor-topic-prev' || action === 'tor-topic-next') {
      var tl2 = torArr((torData().studio || {}).topics)
      TOR_UI.topicIdx = Math.max(0, Math.min(tl2.length - 1, (TOR_UI.topicIdx || 0) + (action === 'tor-topic-next' ? 1 : -1)))
      TOR_UI.topicDraft = ''
      render(); return true
    }
    if (action === 'tor-topic-save') {
      var tl3 = torArr((torData().studio || {}).topics)
      var tp = tl3[TOR_UI.topicIdx || 0]
      if (!tp) return true
      var tx = (torVal('torTopicInput') || TOR_UI.topicDraft || '').trim()
      if (!tx) { toast('先写几句再保存'); return true }
      state.studio.topics[tp.id] = { text: tx, chars: tx.replace(/\s/g, '').length, sentences: torSplitSentences(tx).length, at: new Date().toISOString() }
      torPractice('topic', 1)
      save(); render(); return true
    }
    if (action === 'tor-oral-prev' || action === 'tor-oral-next') {
      var ol = torArr((torData().studio || {}).oral)
      TOR_UI.oralIdx = Math.max(0, Math.min(ol.length - 1, (TOR_UI.oralIdx || 0) + (action === 'tor-oral-next' ? 1 : -1)))
      render(); return true
    }
    if (action === 'tor-oral-reveal') {
      TOR_UI.oralReveal[t.dataset.id || ''] = true
      var olr = torArr((torData().studio || {}).oral).filter(function (x) { return x.id === t.dataset.id })[0]
      if (olr && !state.studio.oral[olr.id]) { state.studio.oral[olr.id] = { at: new Date().toISOString(), score: 0 }; save() }
      render(); return true
    }
    if (action === 'tor-oral-rate') {
      var oid = t.dataset.id || ''
      var prevO = state.studio.oral[oid] || { at: new Date().toISOString() }
      prevO.score = Number(t.dataset.score) || 0
      state.studio.oral[oid] = prevO
      torPractice('oral', 1)
      save(); render(); return true
    }
    if (action === 'tor-oral-rec' || action === 'tor-retell-rec' || action === 'tor-skit-rec') {
      if (recording) { stopRecording(); return true }
      var id2 = t.dataset.id || ''
      var isOral = action === 'tor-oral-rec'
      var isSkit = action === 'tor-skit-rec'
      var task = isSkit ? ('tor-skit-' + id2) : (isOral ? ('tor-oral-' + id2) : ('tor-retell-' + id2))
      var label = isSkit ? '短剧跟读' : (isOral ? '看中文说' : '听后复述')
      startRecording(task, { kind: 'studio', task: task, kr: label, label: label })
      return true
    }
    if (action === 'tor-retell-prev' || action === 'tor-retell-next') {
      var rl = torArr((torData().studio || {}).retell)
      TOR_UI.retellIdx = Math.max(0, Math.min(rl.length - 1, (TOR_UI.retellIdx || 0) + (action === 'tor-retell-next' ? 1 : -1)))
      render(); return true
    }
    if (action === 'tor-retell-playall') {
      var rl2 = torArr((torData().studio || {}).retell).filter(function (x) { return x.id === t.dataset.id })[0]
      if (rl2) { var rlines = rl2.lines || []; if (rlines.length) playSequence(rlines); else toast('暂无句子') }
      return true
    }
    if (action === 'tor-retell-reveal') {
      var rid = t.dataset.id || ''
      TOR_UI.retellReveal[rid] = true
      if (!state.studio.retell[rid]) { state.studio.retell[rid] = { at: new Date().toISOString(), score: 0 }; save() }
      render(); return true
    }
    if (action === 'tor-retell-rate') {
      var rid2 = t.dataset.id || ''
      var prevR = state.studio.retell[rid2] || { at: new Date().toISOString() }
      prevR.score = Number(t.dataset.score) || 0
      state.studio.retell[rid2] = prevR
      torPractice('retell', 1)
      save(); render(); return true
    }
    // 词包
    if (action === 'tor-pack-mode') {
      TOR_UI.packMode = t.dataset.mode || 'learn'
      if (TOR_UI.packMode === 'flash') { TOR_UI.flashIdx = 0; TOR_UI.flashReveal = false }
      render(); return true
    }
    if (action === 'tor-pack-flash-reveal') { TOR_UI.flashReveal = true; render(); return true }
    if (action === 'tor-pack-flash-prev' || action === 'tor-pack-flash-next') {
      var packId2 = route().param || ''
      var pack2 = torArr(torData().vocabPacks).filter(function (p) { return p.id === packId2 })[0]
      var words2 = torPackWords(pack2)
      TOR_UI.flashIdx = Math.max(0, Math.min(Math.max(0, words2.length - 1), (TOR_UI.flashIdx || 0) + (action === 'tor-pack-flash-next' ? 1 : -1)))
      TOR_UI.flashReveal = false
      render(); return true
    }
    if (action === 'tor-pack-known') {
      var pk = t.dataset.pack || '', kk = t.dataset.kr || ''
      if (pk && kk) {
        if (!state.wordpacks.viewed[pk]) state.wordpacks.viewed[pk] = {}
        if (state.wordpacks.viewed[pk][kk]) delete state.wordpacks.viewed[pk][kk]
        else state.wordpacks.viewed[pk][kk] = true
        torPractice('wordpackLearn', 1)
        save(); render()
      }
      return true
    }
    if (action === 'tor-pack-spell-restart') {
      var spk = t.dataset.pack || route().param || ''
      TOR_UI.packSpell = { pack: spk, idx: 0, input: '', checked: false, ok: null, correct: 0, done: false }
      render(); return true
    }
    if (action === 'tor-pack-spell-check') {
      var sps = TOR_UI.packSpell
      var spPack = torArr(torData().vocabPacks).filter(function (p) { return p.id === route().param })[0]
      var spWords = torPackWords(spPack)
      if (!sps || sps.done) return true
      var spW = spWords[sps.idx]
      if (!spW) return true
      var spIn = torVal('torSpellInput')
      if (spIn !== undefined && spIn !== '') sps.input = spIn
      if (!String(sps.input || '').trim()) { toast('先写出韩语'); return true }
      if (sps.checked) return true
      sps.checked = true
      sps.ok = torNorm(sps.input) === torNorm(spW.kr)
      if (sps.ok) sps.correct++
      render(); return true
    }
    if (action === 'tor-pack-spell-skip') {
      var sps2 = TOR_UI.packSpell
      if (!sps2 || sps2.done) return true
      sps2.idx++
      sps2.input = ''; sps2.checked = false; sps2.ok = null
      var spPack2 = torArr(torData().vocabPacks).filter(function (p) { return p.id === route().param })[0]
      var spWords2 = torPackWords(spPack2)
      if (sps2.idx >= spWords2.length) {
        sps2.done = true
        var accS = spWords2.length ? Math.round(sps2.correct / spWords2.length * 100) : 0
        var prevSp = state.wordpacks.spell[spPack2.id] && state.wordpacks.spell[spPack2.id].best || 0
        state.wordpacks.spell[spPack2.id] = { best: Math.max(prevSp, accS), last: accS, at: new Date().toISOString() }
        torPractice('wordpackSpell', 1)
        save()
      }
      render(); return true
    }
    if (action === 'tor-pack-spell-next') {
      var sps3 = TOR_UI.packSpell
      if (!sps3 || sps3.done || !sps3.checked || !sps3.ok) return true
      sps3.idx++
      sps3.input = ''; sps3.checked = false; sps3.ok = null
      var spPack3 = torArr(torData().vocabPacks).filter(function (p) { return p.id === route().param })[0]
      var spWords3 = torPackWords(spPack3)
      if (sps3.idx >= spWords3.length) {
        sps3.done = true
        var accS2 = spWords3.length ? Math.round(sps3.correct / spWords3.length * 100) : 0
        var prevSp2 = state.wordpacks.spell[spPack3.id] && state.wordpacks.spell[spPack3.id].best || 0
        state.wordpacks.spell[spPack3.id] = { best: Math.max(prevSp2, accS2), last: accS2, at: new Date().toISOString() }
        torPractice('wordpackSpell', 1)
        save()
      }
      render(); return true
    }
    if (action === 'tor-pack-quiz-restart') {
      var qpk = t.dataset.pack || route().param || ''
      TOR_UI.packQuiz = { pack: qpk, idx: 0, options: [], answer: '', picked: null, correct: 0, done: false }
      torPackQuizPrepare(qpk); TOR_UI.packQuiz.pack = qpk
      render(); return true
    }
    if (action === 'tor-pack-quiz-pick') {
      var pq2 = TOR_UI.packQuiz
      if (!pq2 || pq2.done || pq2.picked != null) return true
      pq2.picked = t.dataset.choice || ''
      if (pq2.picked === pq2.answer) pq2.correct++
      render(); return true
    }
    if (action === 'tor-pack-quiz-next') {
      var pq3 = TOR_UI.packQuiz
      if (!pq3 || pq3.done || pq3.picked == null) return true
      var qpk2 = route().param || pq3.pack || ''
      pq3.idx++
      torPackQuizPrepare(qpk2); pq3.pack = qpk2
      render(); return true
    }
    if (action === 'tor-expr-cat') { TOR_UI.exprCat = t.dataset.cat || 'idioms'; render(); return true }
    // 生词本拼写
    if (action === 'tor-wb-spell-start') { torWbSpellStart(); return true }
    if (action === 'tor-wb-spell-exit') { TOR_UI.wbSpell = null; render(); return true }
    if (action === 'tor-wb-spell-check') {
      var ws = TOR_UI.wbSpell
      if (!ws || ws.done || ws.checked) return true
      var wIn = torVal('torWbSpellInput')
      if (wIn !== undefined && wIn !== '') ws.input = wIn
      if (!String(ws.input || '').trim()) { toast('先写出韩语'); return true }
      var wItem = ws.items[ws.idx]
      ws.checked = true
      ws.ok = torNorm(ws.input) === torNorm(wItem.kr)
      if (ws.ok) ws.correct++
      render(); return true
    }
    if (action === 'tor-wb-spell-next') {
      var ws2 = TOR_UI.wbSpell
      if (!ws2 || ws2.done || !ws2.checked) return true
      ws2.idx++
      ws2.input = ''; ws2.checked = false; ws2.ok = null
      if (ws2.idx >= ws2.items.length) {
        ws2.done = true
        var accW = ws2.items.length ? Math.round(ws2.correct / ws2.items.length * 100) : 0
        state.wordpacks.stats.wbSpellBest = Math.max(state.wordpacks.stats.wbSpellBest || 0, accW)
        torPractice('wbSpell', 1)
        save()
      }
      render(); return true
    }
    if (action === 'tor-photo-save') {
      var pkr = (torVal('torPhotoKr') || TOR_UI.photoKr || '').trim()
      var pzh = (torVal('torPhotoZh') || TOR_UI.photoZh || '').trim()
      if (!pkr) { toast('先填韩语词'); return true }
      var card = { id: 'photo-' + Date.now(), front: pkr, back: pzh, source: '拍照词卡', refId: '', day: dayIndex(), createdAt: new Date().toISOString() }
      state.customCards = (state.customCards || []).concat([card]).slice(-200)
      TOR_UI.photoData = ''; TOR_UI.photoKr = ''; TOR_UI.photoZh = ''
      save(); toast('已保存成自定义词卡'); render(); return true
    }
    // 词典
    if (action === 'tor-dict-commit') {
      var qVal = torVal('dictInput')
      TOR_UI.dictQuery = qVal
      TOR_UI.dictLimit = 20
      if (qVal.trim()) {
        var recs = [qVal.trim()].concat((state.dict.recent || []).filter(function (x) { return x !== qVal.trim() })).slice(0, 12)
        state.dict.recent = recs
        save()
      }
      render(); return true
    }
    if (action === 'tor-dict-suggest') { torDictSearch(t.dataset.q || ''); render(); return true }
    if (action === 'tor-dict-more') { TOR_UI.dictLimit = Math.max(20, Number(TOR_UI.dictLimit) || 20) + 20; render(); return true }
    if (action === 'tor-dict-clear') {
      TOR_UI.dictQuery = ''; TOR_UI.dictInitial = ''; TOR_UI.dictTheme = 'all'; TOR_UI.dictOpen = ''; TOR_UI.dictLimit = 20
      render(); return true
    }
    if (action === 'tor-dict-recent') { torDictSearch(t.dataset.q || ''); render(); return true }
    if (action === 'tor-dict-theme') { TOR_UI.dictTheme = t.dataset.theme || 'all'; TOR_UI.dictLimit = 20; render(); return true }
    if (action === 'tor-dict-initial') {
      TOR_UI.dictInitial = TOR_UI.dictInitial === (t.dataset.val || '') ? '' : (t.dataset.val || '')
      TOR_UI.dictLimit = 20
      render(); return true
    }
    if (action === 'tor-dict-open') {
      var dkey = t.dataset.key || ''
      TOR_UI.dictOpen = TOR_UI.dictOpen === dkey ? '' : dkey
      render(); return true
    }
    if (action === 'tor-dict-fav') {
      var fk = t.dataset.kr || ''
      if (fk) {
        state.dict.fav[fk] = !state.dict.fav[fk]
        if (!state.dict.fav[fk]) delete state.dict.fav[fk]
        save(); render()
      }
      return true
    }
    // 分级阅读 / 我的文章
    if (action === 'tor-read-tab') { TOR_UI.readTab = t.dataset.tab || 'graded'; TOR_UI.readWordsFor = ''; TOR_UI.readWord = null; render(); return true }
    if (action === 'tor-read-level') { TOR_UI.readLevel = t.dataset.level || 'all'; render(); return true }
    if (action === 'tor-pack-tab') { TOR_UI.packTab = t.dataset.tab || 'packs'; render(); return true }
    if (action === 'tor-rp-playall') {
      var aid = t.dataset.aid || ''
      var art = torReadingPlusArticles().filter(function (a) { return a.id === aid })[0]
      if (art) {
        var arr = art.sentences.map(function (s) { return s.kr })
        if (arr.length) playSequence(arr)
      } else {
        var mArt = torArr(state.myArticles.items).filter(function (m) { return m.id === aid })[0]
        if (mArt && mArt.lines && mArt.lines.length) playSequence(mArt.lines)
      }
      return true
    }
    if (action === 'tor-rp-done') {
      var aid2 = t.dataset.aid || ''
      if (aid2) {
        state.readingPlus.done[aid2] = true
        torPractice('readingPlus', 1)
        save(); render()
      }
      return true
    }
    if (action === 'tor-rp-quiz') {
      var aid3 = t.dataset.aid || '', qi = String(Number(t.dataset.qi) || 0)
      var art3 = torReadingPlusArticles().filter(function (a) { return a.id === aid3 })[0]
      if (!art3) return true
      if (!state.readingPlus.quiz[aid3]) state.readingPlus.quiz[aid3] = { answers: {}, ok: false, at: '' }
      var qzRec = state.readingPlus.quiz[aid3]
      if (!qzRec.answers) qzRec.answers = {}
      qzRec.answers[qi] = t.dataset.choice || ''
      var allOk = art3.quiz.every(function (q, i) { return qzRec.answers[String(i)] === q.answer })
      if (allOk && !qzRec.ok) { qzRec.ok = true; torPractice('readingPlusQuiz', 1) }
      qzRec.at = new Date().toISOString()
      save(); render(); return true
    }
    if (action === 'tor-rp-words') {
      var ky = t.dataset.key || ''
      TOR_UI.readWordsFor = TOR_UI.readWordsFor === ky ? '' : ky
      TOR_UI.readWord = null
      render(); return true
    }
    if (action === 'tor-rp-word') {
      var wd = t.dataset.word || ''
      var foundW = torDictEntries().filter(function (x) { return x.kr === wd })[0]
      TOR_UI.readWord = { kr: wd, zh: foundW ? foundW.zh : '本机词典暂未收录，可点拆读或去词典查', aid: t.dataset.aid || '', i: Number(t.dataset.i) || 0 }
      render(); return true
    }
    if (action === 'tor-rp-sent-fav') {
      var aid4 = t.dataset.aid || '', si = Number(t.dataset.i) || 0
      var art4 = torReadingPlusArticles().filter(function (a) { return a.id === aid4 })[0]
      var m4 = torArr(state.myArticles.items).filter(function (x) { return x.id === aid4 })[0]
      var lineK = '', lineZ = '', srcTitle = ''
      if (art4 && art4.sentences[si]) { lineK = art4.sentences[si].kr; lineZ = art4.sentences[si].zh; srcTitle = art4.title }
      else if (m4 && m4.lines && m4.lines[si]) { lineK = m4.lines[si]; lineZ = ''; srcTitle = m4.title }
      if (!lineK) return true
      var favs = torArr(state.readingPlus.fav)
      var idxF = -1
      for (var fi = 0; fi < favs.length; fi++) if (favs[fi].kr === lineK && favs[fi].zh === lineZ) { idxF = fi; break }
      if (idxF >= 0) favs.splice(idxF, 1)
      else favs.push({ kr: lineK, zh: lineZ, src: srcTitle, at: new Date().toISOString() })
      state.readingPlus.fav = favs.slice(-100)
      save(); render(); return true
    }
    if (action === 'tor-rp-fav-del') {
      var fi2 = Number(t.dataset.i)
      var favs2 = torArr(state.readingPlus.fav)
      if (fi2 >= 0 && fi2 < favs2.length) {
        favs2.splice(fi2, 1)
        state.readingPlus.fav = favs2
        save(); render()
      }
      return true
    }
    if (action === 'tor-myarticle-add') {
      var title = (torVal('torMyArticleTitle') || TOR_UI.myArticleTitle || '').trim()
      var body = (torVal('torMyArticleInput') || TOR_UI.myArticleDraft || '').trim()
      if (!body) { toast('先粘贴或导入韩语文章'); return true }
      var lines = torSplitSentences(body)
      if (!lines.length) { toast('没有切出句子'); return true }
      var item = { id: 'my-' + Date.now(), title: title || ('我的文章 ' + dateKey()), lines: lines, createdAt: new Date().toISOString() }
      state.myArticles.items = torArr(state.myArticles.items).concat([item]).slice(-30)
      TOR_UI.myArticleTitle = ''; TOR_UI.myArticleDraft = ''
      save(); toast('已保存 ' + lines.length + ' 句'); render(); return true
    }
    if (action === 'tor-myarticle-del') {
      var mid = t.dataset.id || ''
      if (await ask('删除这篇「我的文章」？只删本机这份导入文本。')) {
        state.myArticles.items = torArr(state.myArticles.items).filter(function (x) { return x.id !== mid })
        save(); render()
      }
      return true
    }
    // 每日电台
    if (action === 'tor-radio-level') { TOR_UI.radioLevel = t.dataset.level || 'normal'; render(); return true }
    if (action === 'tor-radio-offset') { TOR_UI.radioDayOffset = Number(t.dataset.offset) || 0; render(); return true }
    if (action === 'tor-radio-playall') {
      var roff = Number(TOR_UI.radioDayOffset) || 0
      var rplan = torRadioDailyPlan(torDateOffset(-roff), TOR_UI.radioLevel || 'normal')
      if (rplan) playSequence(rplan.lines.map(function (x) { return x.kr }))
      return true
    }
    if (action === 'tor-radio-blind') { TOR_UI.radioBlind = TOR_UI.radioBlind === false ? true : false; render(); return true }
    if (action === 'tor-radio-zh') { TOR_UI.radioZh = !TOR_UI.radioZh; render(); return true }
    if (action === 'tor-radio-done') {
      var roff2 = Number(TOR_UI.radioDayOffset) || 0
      var rdate = torDateOffset(-roff2)
      var rplan2 = torRadioDailyPlan(rdate, TOR_UI.radioLevel || 'normal')
      if (!rplan2) return true
      var rkey = rdate + '|' + rplan2.sceneId + '|' + (TOR_UI.radioLevel || 'normal')
      var rd2 = state.radioDaily
      if (!rd2.heard) rd2.heard = {}
      if (!rd2.heard[rkey]) {
        rd2.heard[rkey] = true
        var today2 = dateKey(), yest2 = torDateOffset(-1)
        if (rdate === today2) {
          if (rd2.lastListen !== today2) {
            rd2.streak = rd2.lastListen === yest2 ? (Number(rd2.streak) || 0) + 1 : 1
            rd2.lastListen = today2
          }
          rd2.lastDate = today2
        }
        torPractice('radio', 1)
        save()
      }
      render(); return true
    }
    if (action === 'tor-radio-add') {
      var td2 = dateKey()
      var days2 = state.planSteps.days || (state.planSteps.days = {})
      if (!days2[td2] || typeof days2[td2] !== 'object') days2[td2] = {}
      days2[td2].radio = true
      state.radioDaily.added[td2] = true
      torPractice('radioAdd', 1)
      save(); render(); return true
    }
    if (action === 'tor-radio-fav') {
      var scid = t.dataset.scene || ''
      if (scid) {
        state.radioDaily.fav[scid] = !state.radioDaily.fav[scid]
        if (!state.radioDaily.fav[scid]) delete state.radioDaily.fav[scid]
        save(); render()
      }
      return true
    }
    // 短剧
    if (action === 'tor-skit-playall') {
      var sid2 = t.dataset.id || ''
      var sk2 = torArr((torData().skits || {}).scenes).filter(function (s) { return s.id === sid2 })[0]
      if (sk2) playSequence(sk2.lines.map(function (l) { return l.kr }))
      return true
    }
    if (action === 'tor-skit-note') { TOR_UI.skitNote = TOR_UI.skitNote === false ? true : false; render(); return true }
    if (action === 'tor-skit-done') {
      var sid3 = t.dataset.id || ''
      if (sid3) {
        state.studio.skits[sid3] = { at: new Date().toISOString() }
        torPractice('skits', 1)
        save(); render()
      }
      return true
    }
    // 打字闯关
    if (action === 'tor-type-start') { torTypeClubStart(Number(t.dataset.level) || 1, false); return true }
    if (action === 'tor-arcade-start') { torTypeClubStart(3, true); return true }
    if (action === 'tor-type-key') { torTypeKey(t.dataset.jamo || ''); return true }
    if (action === 'tor-type-space') { torTypeKey(' '); return true }
    if (action === 'tor-type-back') { torTypeBack(); return true }
    if (action === 'tor-type-skip') { torTypeSkip(); return true }
    if (action === 'tor-type-submit') {
      var trun = TOR_UI.typeRun
      if (!trun || trun.done) return true
      if (trun.feedback === 'ok') torTypeNext()
      else torTypeEvaluate()
      return true
    }
    if (action === 'tor-type-exit') {
      torTypeStopTimer()
      TOR_UI.typeRun = null
      render(); return true
    }
    // 二周目挑战
    if (action === 'tor-chal-start') { torChalStart(t.dataset.mode || 'perfect'); return true }
    if (action === 'tor-chal-pick') { torChalPick(t.dataset.choice || ''); return true }
    if (action === 'tor-chal-check') { torChalOrderCheck(); return true }
    if (action === 'tor-chal-token') {
      var cr = TOR_UI.challenge
      if (!cr || cr.done || cr.ok != null) return true
      var cti = Number(t.dataset.i)
      if (!cr.orderPool || !cr.orderPool[cti]) return true
      cr.orderPicked = cr.orderPicked || []
      cr.orderPicked.push(cr.orderPool[cti])
      cr.orderPool.splice(cti, 1)
      render(); return true
    }
    if (action === 'tor-chal-clear') {
      var cr2 = TOR_UI.challenge
      if (!cr2 || cr2.done) return true
      var cq2 = cr2.items[cr2.idx]
      cr2.orderPicked = []
      cr2.orderPool = cq2 ? shuffle((cq2.tokens || []).slice()) : []
      render(); return true
    }
    if (action === 'tor-chal-next') {
      var cr3 = TOR_UI.challenge
      if (!cr3 || cr3.done || cr3.ok == null) return true
      torChalAdvance(); return true
    }
    if (action === 'tor-chal-exit') { torChalStopTimer(); TOR_UI.challenge = null; render(); return true }
    // 今日 6 步 / 31–90 天
    if (action === 'tor-today-story-save') {
      var td3 = dateKey()
      var days3 = state.planSteps.days || (state.planSteps.days = {})
      if (!days3[td3] || typeof days3[td3] !== 'object') days3[td3] = {}
      var story = (torVal('torTodayStory') || '').trim()
      if (!story) { toast('先写一句韩语小剧情'); return true }
      var wasNew = !days3[td3].story
      days3[td3].story = story
      if (wasNew) torPractice('todayStory', 1)
      save(); render(); return true
    }
    if (action === 'tor-today-tick') {
      var td4 = dateKey(), stepK = t.dataset.step || ''
      var days4 = state.planSteps.days || (state.planSteps.days = {})
      if (!days4[td4] || typeof days4[td4] !== 'object') days4[td4] = {}
      if (days4[td4][stepK]) delete days4[td4][stepK]
      else { days4[td4][stepK] = true; torPractice('todayStep', 1) }
      save(); render(); return true
    }
    if (action === 'tor-day90-toggle') {
      var dd = String(Number(t.dataset.day) || 0)
      if (dd && dd !== '0') {
        if (state.day90.done[dd]) delete state.day90.done[dd]
        else { state.day90.done[dd] = true; torPractice('day90', 1) }
        save(); render()
      }
      return true
    }
    // 拆读自由输入与小测
    if (action === 'tor-decode-go') {
      var raw = (torVal('torDecodeInput') || TOR_UI.decodeDraft || '').trim()
      if (!raw) { toast('先输入或粘贴一句话'); return true }
      var hasHangul = /[\uAC00-\uD7A3]/.test(raw)
      var kr = raw, zh = ''
      if (!hasHangul) {
        var hit = null
        ;((C.phrases && C.phrases.scenes) || []).forEach(function (s) {
          if (hit) return
          ;(s.items || []).forEach(function (it) { if (!hit && (it.zh.indexOf(raw) >= 0 || raw.indexOf(it.zh) >= 0)) hit = it })
        })
        if (!hit) {
          ;((C.grammar && C.grammar.patterns) || []).forEach(function (p) {
            if (hit) return
            if (p.zh.indexOf(raw) >= 0 || raw.indexOf(p.zh) >= 0) hit = { kr: (p.examples && p.examples[0] && p.examples[0].kr) || '', zh: p.zh }
          })
        }
        if (!hit) { toast('中文转韩语仅支持本机短语/句型库，没匹配到；请直接输入韩语'); return true }
        kr = hit.kr; zh = hit.zh || ''
      } else {
        var dictNow = decodeDict()
        zh = dictNow[kr] || ''
        if (!zh) {
          var srcHit = null
          ;((C.phrases && C.phrases.scenes) || []).forEach(function (s) {
            if (srcHit) return
            ;(s.items || []).forEach(function (it) { if (!srcHit && it.kr === kr) srcHit = it })
          })
          if (srcHit) zh = srcHit.zh || ''
        }
      }
      var hist = torDecodeHistory()
      hist.unshift({ kr: kr, zh: zh, at: new Date().toISOString() })
      state.studio.voicebox.decodeHistory = hist.slice(0, 12)
      TOR_UI.decodeDraft = ''
      TOR_UI.decodeQuiz = null
      save()
      navUser(decodeHref(kr, zh, '自由拆句'))
      return true
    }
    if (action === 'tor-decode-history') {
      var hkr = t.dataset.kr || '', hzh = t.dataset.zh || ''
      TOR_UI.decodeQuiz = null
      navUser(decodeHref(hkr, hzh, '自由拆句'))
      return true
    }
    if (action === 'tor-decode-history-clear') {
      state.studio.voicebox.decodeHistory = []
      save(); render(); return true
    }
    if (action === 'tor-decode-quiz') {
      var dqi = String(Number(t.dataset.qi) || 0)
      if (!TOR_UI.decodeQuiz) return true
      TOR_UI.decodeQuiz.picks[dqi] = t.dataset.choice || ''
      render(); return true
    }
    // 对话每日来电
    if (action === 'tor-call-play') {
      var call = TOR_UI.call
      if (!call || call.done) return true
      var crr = call.rounds[call.idx]
      if (!crr) return true
      call.revealed[call.idx] = true
      render()
      var krSay = crr.kr
      setTimeout(function () { speak(krSay) }, 80)
      return true
    }
    if (action === 'tor-call-next') {
      var call2 = TOR_UI.call
      if (!call2 || call2.done) return true
      if (call2.idx < call2.rounds.length - 1) { call2.idx++; call2.revealed[call2.idx] = false; render() }
      else {
        call2.done = true
        state.studio.voicebox.call = { date: call2.date, done: true, at: new Date().toISOString() }
        torPractice('call', 1)
        save(); render()
      }
      return true
    }
    if (action === 'tor-call-restart') {
      var dnow = dateKey()
      TOR_UI.call = { date: dnow, rounds: torDailyCallRounds(dnow), idx: 0, revealed: {}, done: false }
      render(); return true
    }
    return false
  }

  /* 覆盖动作（保持原顺序）：go-phrases, decode-scene, decode-sentence, decode-move, decode-word, decode-play, typing-start, typing-key, typing-back, typing-submit, typing-skip, collect-scene */
  async function handleClickActionsDecode(t, action, e) {
    if (action === 'go-phrases') { navUser('phrases'); return true }
    if (action === 'decode-scene') {
      stopSpeech()
      state.ui.decodeScene = t.dataset.scene || ''
      state.ui.decodeIdx = 0
      save(); render(); return true
    }
    if (action === 'decode-sentence') {
      stopSpeech()
      state.ui.decodeIdx = Math.max(0, Number(t.dataset.i) || 0)
      save(); render(); return true
    }
    if (action === 'decode-move') {
      var dcur = decodeCurrent()
      if (!dcur) return true
      stopSpeech()
      state.ui.decodeScene = dcur.scene.id
      state.ui.decodeIdx = Math.max(0, Math.min(dcur.scene.items.length - 1, dcur.idx + (Number(t.dataset.step) || 0)))
      save(); render(); return true
    }
    if (action === 'decode-word') { showDecodeLookup(Number(t.dataset.idx) || 0); return true }
    if (action === 'decode-play') { decodePlay(); return true }
    if (action === 'typing-start') { startTypingRun(); return true }
    if (action === 'typing-key') { typingKey(t.dataset.jamo); return true }
    if (action === 'typing-back') { typingBack(); return true }
    if (action === 'typing-submit') {
      if (!typingRun || typingRun.done) return true
      if (typingRun.feedback === 'ok') typingNext()
      else if (typingRun.items[typingRun.idx] && typingCompose(typingRun.keys).length >= typingRun.items[typingRun.idx].kr.length) typingEvaluate()
      else toast('还没打满这个词')
      return true
    }
    if (action === 'typing-skip') {
      if (!typingRun || typingRun.done) return true
      if (typingTimer) { clearTimeout(typingTimer); typingTimer = null }
      typingRun.results.push({ kr: typingRun.items[typingRun.idx].kr, ok: false, firstTry: false })
      typingRun.feedback = null
      typingNext(); return true
    }
    if (action === 'collect-scene') { navUser('phrases', t.dataset.scene); return true }
    return false
  }

  /* 覆盖动作（保持原顺序）：play-scene, export, export-bundle, import, import-merge, reset */
  async function handleClickActionsExport(t, action, e) {
    if (action === 'play-scene') {
      var scene = C.phrases.scenes.filter(function (s) { return s.id === t.dataset.scene })[0]
      if (scene) {
        var sceneIdPlay = scene.id
        playSequence(scene.items.map(function (it) { return it.kr }), null, null, function (i) {
          var curPhraseRoute = route()
          if (curPhraseRoute.name !== 'phrases') return
          var phraseNodes = document.querySelectorAll('.phrase-list [data-phrase-idx]')
          Array.prototype.forEach.call(phraseNodes, function (el, j) { el.classList.toggle('is-speaking', j === i) })
          if (scene.items[i]) markHeard(sceneIdPlay + '-' + pad(i + 1))
        })
      }
      return true
    }
    if (action === 'export') { exportState(); return true }
    if (action === 'export-bundle') { exportBundle(); return true }
    if (action === 'import') { pendingImportMode = 'replace'; var f = document.getElementById('importFile'); if (f) f.click(); return true }
    if (action === 'import-merge') {
      pendingImportMode = 'merge'
      var fm = document.getElementById('importFile')
      if (fm) fm.click()
      return true
    }
    if (action === 'reset') {
      if (await ask('清空全部学习进度、测验结果、写作草稿与录音，从今天重新开始全阶段课程？此操作不可撤销。')) {
        state = defaultState()
        session = null
        clearLastSession()
        if (recording || recStream || recUrl) resetRecording()
        checkRun = null
        grammarPick = null
        grammarQuiz = null
        phonoQuiz = null
        spellQuiz = null
        quizRun = null
        drillRun = null
        dialogueRun = null
        persistDialogueRun()
        typingRun = null
        if (typingTimer) { clearTimeout(typingTimer); typingTimer = null }
        if (wlabSaveTimer) { clearTimeout(wlabSaveTimer); wlabSaveTimer = null }
        stopExamTimer()
        LAB_UI.examSet = ''; LAB_UI.examAns = {}; LAB_UI.examDone = false; LAB_UI.examStart = 0; LAB_UI.examResult = null
        LAB_UI.placementAns = {}; LAB_UI.unitPick = {}; LAB_UI.showSample = ''
        try { localStorage.removeItem(SESSION_KEY) } catch (e) {}
        introDeadline = 0
        clipCache = []
        clipTotal = 0
        clipClear().catch(function () {})
        save()
        toast('已重置全部学习进度')
        render(true)
      }
    }
    return false
  }

    app.addEventListener('click', async function (e) {
    var skip = e.target.closest && e.target.closest('.skip-link')
    if (skip) {
      // 不让 href="#main" 改写路由 hash；只移动焦点并滚到主内容。
      e.preventDefault()
      var mainEl = document.getElementById('main')
      if (mainEl) {
        try { mainEl.focus({ preventScroll: true }) } catch (e2) { mainEl.focus() }
        mainEl.scrollIntoView({ block: 'start' })
      }
      return
    }
    if (!e.target.closest('.picker')) closePickers()
    var t = e.target.closest('[data-nav],[data-action],[data-grade],[data-say],[data-letter-audio],[data-file]')
    if (!t) return

    if (t.dataset.nav) {
      if (t.closest('#searchResults')) rememberSearch(searchQuery)
      if (t.dataset.readDecode) {
        var rdec = String(t.dataset.readDecode).split('|')
        if (rdec[0]) readingMark(rdec[0], rdec[1], 'decoded')
      }
      var backTo = t.dataset.return || ''
      if (!backTo) {
        var returnScope = t.closest('[data-return]')
        if (returnScope) backTo = returnScope.dataset.return || ''
      }
      var isTab = t.classList.contains('tab')
      var explicitParam = t.dataset.param !== undefined ? t.dataset.param : null
      navUser(t.dataset.nav, explicitParam, backTo || null, { fromTab: isTab })
      return
    }
    if (t.dataset.grade) { grade(t.dataset.grade); return }
    if (t.dataset.say) {
      var sayBtn = t
      var sayPhrase = sayBtn.closest('.phrase')
      var speaking = speak(t.dataset.say, t.dataset.voice, function () {
        sayBtn.classList.remove('is-speaking')
        if (sayPhrase) sayPhrase.classList.remove('is-speaking')
      })
      if (speaking) {
        sayBtn.classList.add('is-speaking')
        if (sayPhrase) sayPhrase.classList.add('is-speaking')
      }
      if (t.dataset.hear) markHeard(t.dataset.hear)
      if (t.dataset.radioHear) {
        var rr = String(t.dataset.radioHear).split('|')
        if (rr[0]) {
          radioMark(rr[0], rr[1])
          var rc = document.getElementById('radioHeardCount')
          if (rc) rc.textContent = '已听 ' + radioHeardCount(rr[0]) + ' / ' + radioLines(rr[0]).length + ' 句'
          var rd = document.querySelector('[data-action="radio-jump"][data-idx="' + Number(rr[1]) + '"]')
          if (rd) { rd.classList.add('heard'); rd.textContent = '✓' }
        }
      }
      if (t.dataset.readHear) {
        var rh = String(t.dataset.readHear).split('|')
        if (rh[0]) {
          readingMark(rh[0], rh[1], 'heard')
          var rline = sayBtn.closest('.reading-line')
          if (rline) {
            rline.classList.add('is-heard')
            var rn = rline.querySelector('.reading-n')
            if (rn) rn.textContent = '✓'
          }
        }
      }
      return
    }
    if (t.dataset.file) {
      playFile(t.dataset.file, t.dataset.label || '')
      return
    }
    if (t.dataset.letterAudio) {
      var letterBtn = t
      var letterSpeaking = speakLetter(t.dataset.letterAudio, t.dataset.voice || 'A', function () { letterBtn.classList.remove('is-speaking') })
      if (letterSpeaking) letterBtn.classList.add('is-speaking')
      return
    }

    var action = t.dataset.action
    if (action === 'stats-jump') {
      var sjEl = t.dataset.target ? document.getElementById(t.dataset.target) : null
      if (sjEl) {
        if (sjEl.tagName === 'DETAILS') sjEl.open = true
        sjEl.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
      return
    }
    if (await handleClickActionsCourse(t, action, e)) return
    if (await handleClickActionsTori(t, action, e)) return
    if (await handleClickActionsRadio(t, action, e)) return
    if (await handleClickActionsOnboard(t, action, e)) return
    if (await handleClickActionsMethod(t, action, e)) return
    if (await handleClickActionsDrill(t, action, e)) return
    if (await handleClickActionsLan(t, action, e)) return
    if (await handleClickActionsReview(t, action, e)) return
    if (await handleClickActionsQuiz(t, action, e)) return
    if (await handleClickActionsWordbook(t, action, e)) return
    if (await handleClickActionsMistake(t, action, e)) return
    if (await handleClickActionsDialogue(t, action, e)) return
    if (await handleClickActionsSpell(t, action, e)) return
    if (await handleClickActionsLib(t, action, e)) return
    if (await handleClickActionsLetter(t, action, e)) return
    if (await handleClickActionsSpeak(t, action, e)) return
    if (await handleClickActionsDecode(t, action, e)) return
    if (await handleClickActionsExport(t, action, e)) return
  })

  app.addEventListener('input', function (e) {
    var tid = e.target && e.target.id
    if (tid === 'searchInput') {
      searchQuery = e.target.value
      var box = document.getElementById('searchResults')
      if (box) box.innerHTML = searchQuery.trim() ? searchRows(searchQuery) : searchHomeHtml()
      return
    }
    if (tid === 'writingInput') {
      writingText = e.target.value
      if (!hkbInternal) { hkbTargetId = tid; hkbBase = e.target.value; hkbKeys = [] }
      saveWritingDraftSoon()
      return
    }
    if (tid === 'wlabInput') {
      if (state.writingLab && state.writingLab.selected) {
        if (!state.writingLab.drafts || typeof state.writingLab.drafts !== 'object') state.writingLab.drafts = {}
        state.writingLab.drafts[state.writingLab.selected] = e.target.value
        updateWritingLabCounter(e.target.value)
        if (wlabSaveTimer) clearTimeout(wlabSaveTimer)
        wlabSaveTimer = setTimeout(function () { wlabSaveTimer = null; save() }, 400)
      }
      return
    }
    if (tid === 'journalNote') {
      if (!hkbInternal) { hkbTargetId = tid; hkbBase = e.target.value; hkbKeys = [] }
      var jVal = e.target.value
      var jDate = e.target.dataset.date || dateKey()
      var jDay = Number(e.target.dataset.day) || dayIndex()
      var jState = document.getElementById('journalSaveState')
      if (jState) jState.textContent = '正在保存…'
      if (journalSaveTimer) clearTimeout(journalSaveTimer)
      journalSaveTimer = setTimeout(function () {
        journalSaveTimer = null
        if (!state.journal.notes) state.journal.notes = {}
        if (!state.journal.savedAt || typeof state.journal.savedAt !== 'object') state.journal.savedAt = {}
        if (jVal.trim()) {
          state.journal.notes[jDate] = jVal
          state.journal.savedAt[jDate] = new Date().toISOString()
        } else {
          delete state.journal.notes[jDate]
          delete state.journal.savedAt[jDate]
        }
        save()
        var stEl = document.getElementById('journalSaveState')
        if (stEl) stEl.textContent = jVal.trim() ? '已自动保存 ' + new Date().toTimeString().slice(0, 5) : '已清空 · 输入时自动保存'
      }, 450)
      return
    }
    if (tid === 'dictationInput') {
      dictDraft = e.target.value || ''
      if (!hkbInternal) { hkbTargetId = tid; hkbBase = e.target.value; hkbKeys = [] }
      return
    }
    if (tid === 'torTranslateInput') { TOR_UI.translateDraft = e.target.value || ''; return }
    if (tid === 'torImitateInput') { TOR_UI.imitateDraft = e.target.value || ''; return }
    if (tid === 'torTopicInput') { TOR_UI.topicDraft = e.target.value || ''; return }
    if (tid === 'torSpellInput') { if (TOR_UI.packSpell) TOR_UI.packSpell.input = e.target.value || ''; return }
    if (tid === 'torWbSpellInput') { if (TOR_UI.wbSpell) TOR_UI.wbSpell.input = e.target.value || ''; return }
    if (tid === 'torMyArticleTitle') { TOR_UI.myArticleTitle = e.target.value || ''; return }
    if (tid === 'torMyArticleInput') { TOR_UI.myArticleDraft = e.target.value || ''; return }
    if (tid === 'torDecodeInput') { TOR_UI.decodeDraft = e.target.value || ''; return }
    if (tid === 'torPhotoKr') { TOR_UI.photoKr = e.target.value || ''; return }
    if (tid === 'torPhotoZh') { TOR_UI.photoZh = e.target.value || ''; return }
    if (tid === 'dictInput') {
      TOR_UI.dictQuery = e.target.value || ''
      TOR_UI.dictLimit = 20
      var dbox = document.getElementById('dictResults')
      if (dbox) dbox.innerHTML = torDictRowsHtml()
      return
    }
  })
  app.addEventListener('focusin', function (e) {
    var fid = e.target && e.target.id
    // 只有键盘已显式展开时才同步目标输入框；普通聚焦不再自动弹出屏幕键盘，避免与系统输入法叠两层。
    if (fid && HKB_FIELDS[fid] && hkbOpenId === fid) {
      hkbTargetId = fid
      var el = document.getElementById(fid)
      if (el) hkbBase = el.value
      hkbKeys = []
    }
  })
  window.addEventListener('beforeunload', function () {
    var jn = document.getElementById('journalNote')
    if (jn) {
      try {
        var jd = jn.dataset.date || dateKey()
        if (!state.journal.notes) state.journal.notes = {}
        if (!state.journal.savedAt || typeof state.journal.savedAt !== 'object') state.journal.savedAt = {}
        if (jn.value.trim()) { state.journal.notes[jd] = jn.value; state.journal.savedAt[jd] = new Date().toISOString() }
        else { delete state.journal.notes[jd]; delete state.journal.savedAt[jd] }
      } catch (err) {}
    }
    if (writingPattern) {
      var wi = document.getElementById('writingInput')
      if (wi) {
        if (!state.writing.drafts || typeof state.writing.drafts !== 'object' || Array.isArray(state.writing.drafts)) state.writing.drafts = {}
        if (wi.value) state.writing.drafts[writingPattern] = wi.value
        else delete state.writing.drafts[writingPattern]
      }
    }
    flushWritingLabDraft()
    save()
  })

  app.addEventListener('change', function (e) {
    if (e.target && e.target.dataset && e.target.dataset.wlabCheck) {
      var wtid = e.target.dataset.wlabCheck
      var wci = Number(e.target.dataset.ci)
      if (state.writingLab) {
        if (!state.writingLab.checks || typeof state.writingLab.checks !== 'object') state.writingLab.checks = {}
        if (!state.writingLab.checks[wtid] || typeof state.writingLab.checks[wtid] !== 'object') state.writingLab.checks[wtid] = {}
        state.writingLab.checks[wtid][wci] = !!e.target.checked
        save()
      }
      return
    }
    if (e.target.id === 'newLimit') {
      state.settings.newLimit = Math.max(4, Math.min(30, Number(e.target.value) || 14))
      save(); render()
    }
    if (e.target.id === 'dailyGoal') {
      state.settings.dailyGoal = [10, 15, 20, 30].indexOf(Number(e.target.value)) >= 0 ? Number(e.target.value) : 15
      save(); render()
    }
    if (e.target.id === 'reviewCap') {
      state.settings.reviewCap = [40, 60, 90, 120].indexOf(Number(e.target.value)) >= 0 ? Number(e.target.value) : 60
      save(); render()
    }
    if (e.target.id === 'libUrl') {
      var host = hostOf(e.target.value)
      if (/bilibili\.com$/i.test(host)) setPickerValue('libPlatform', 'bilibili')
      if (/douyin\.com$/i.test(host)) setPickerValue('libPlatform', 'douyin')
    }
    if (e.target.id === 'importFile' && e.target.files && e.target.files[0]) {
      importState(e.target.files[0], pendingImportMode)
      e.target.value = ''
    }
    if (e.target.id === 'torPhotoInput' && e.target.files && e.target.files[0]) {
      var pfile = e.target.files[0]
      var pr = new FileReader()
      pr.onload = function () { TOR_UI.photoData = String(pr.result || ''); render() }
      pr.readAsDataURL(pfile)
      e.target.value = ''
    }
    if (e.target.id === 'torMyArticleFile' && e.target.files && e.target.files[0]) {
      var mfile = e.target.files[0]
      var mr = new FileReader()
      mr.onload = function () {
        TOR_UI.myArticleDraft = String(mr.result || '')
        if (!TOR_UI.myArticleTitle) TOR_UI.myArticleTitle = String(mfile.name || '').replace(/\.txt$/i, '')
        render()
      }
      mr.readAsText(mfile)
      e.target.value = ''
    }
  })

  window.addEventListener('scroll', function (e) {
    if (e.target && e.target.closest && e.target.closest('.picker-panel')) return
    if (document.querySelector('.picker.open')) closePickers()
  }, { capture: true, passive: true })
  window.addEventListener('resize', function () {
    if (document.querySelector('.picker.open')) closePickers()
  })
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.picker')) closePickers()
  })

    function handleStudyModeKeydown(e, er2) {
    if (er2.name === 'letters' && er2.param && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      var kbT = e.target
      if (kbT && (kbT.tagName === 'INPUT' || kbT.tagName === 'TEXTAREA' || kbT.tagName === 'SELECT' || kbT.isContentEditable)) return true
      var kbDir = e.key === 'ArrowRight' ? 'next' : 'prev'
      var kbL = letterNeighbor(er2.param, kbDir)
      if (!kbL) return true
      e.preventDefault()
      bumpHaptic(5)
      goLetter(kbL.id, kbDir)
      return true
    }
    if (er2.name === 'drill' && drillRun && !drillRun.done) {
      if (e.key === 'Enter') {
        e.preventDefault()
        if (drillRun.feedback) drillNext()
        else if (drillRun.mode === 'order') drillSubmitOrder()
        else drillSubmitDictation()
        return true
      }
      if (!drillRun.feedback && /^[1-4]$/.test(e.key)) {
        var dch = document.querySelectorAll('[data-action="drill-choice"]')[Number(e.key) - 1]
        if (dch) dch.click()
      }
      return true
    }
    if (er2.name === 'quiz' && quizRun && !quizRun.done) {
      if (e.key === 'Enter' && quizRun.feedback) {
        e.preventDefault(); quizNext(); return true
      }
      if (/^[1-4]$/.test(e.key) && !quizRun.feedback) {
        var qch = document.querySelectorAll('[data-action="quiz-answer"]')[Number(e.key) - 1]
        if (qch) qch.click()
      }
      return true
    }
    if (er2.name === 'grammar' && grammarQuiz && !grammarQuiz.done) {
      if (e.key === 'Enter' && grammarQuiz.feedback) {
        e.preventDefault()
        var gnext = document.querySelector('[data-action="grammar-quiz-next"]')
        if (gnext) gnext.click()
        return true
      }
      if (/^[1-4]$/.test(e.key) && !grammarQuiz.feedback) {
        var gch = document.querySelectorAll('[data-action="grammar-quiz-answer"]')[Number(e.key) - 1]
        if (gch) gch.click()
      }
      return true
    }
    if (er2.name === 'phonology' && phonoQuiz && !phonoQuiz.done && /^[1-4]$/.test(e.key)) {
      var pch = document.querySelectorAll('[data-action="phono-answer"]')[Number(e.key) - 1]
      if (pch) pch.click()
      return true
    }
    if (er2.name === 'typing' && typingRun && !typingRun.done) {
      if (e.key === 'Backspace') { e.preventDefault(); typingBack(); return true }
      if (e.key === 'Enter') {
        e.preventDefault()
        var tsub = document.querySelector('[data-action="typing-submit"]')
        if (tsub) tsub.click()
        return true
      }
      var tj = TYPING_KEYMAP[e.key]
      if (tj) { e.preventDefault(); typingKey(tj); return true }
      return true
    }
    if (route().name !== 'cards' || !session || session.idx >= session.queue.length) return true
    var ktag = e.target && e.target.tagName
    var onInteractive = ktag === 'BUTTON' || ktag === 'A' || ktag === 'INPUT' || ktag === 'TEXTAREA' || ktag === 'SELECT'
    if (e.code === 'Space' && !onInteractive) {
      e.preventDefault()
      if (!session.flipped) { session.flipped = true; render() }
      return true
    }
    if (!session.flipped || onInteractive) return true
    if (e.key === '1') grade('again')
    if (e.key === '2') grade('hard')
    if (e.key === '3') grade('good')
    if (e.key === '4') grade('easy')
    return false
  }

document.addEventListener('keydown', function (e) {
    var askOpen = !!(askEl && !askEl.hidden)
    if (askOpen) {
      // Escape / Enter / Tab 由 ensureAsk 的焦点陷阱统一处理；其余按键阻止默认行为，防止背景滚动或快捷键穿透。
      if (e.key !== 'Escape' && e.key !== 'Enter' && e.key !== 'Tab') e.preventDefault()
      return
    }
    if (e.isComposing || e.keyCode === 229) return

    if (e.key === 'Enter' && e.target && e.target.id === 'searchInput') {
      e.preventDefault()
      var sq = String(e.target.value || '').trim()
      if (sq) {
        searchQuery = sq
        rememberSearch(sq)
        var sEnterBox = document.getElementById('searchResults')
        if (sEnterBox) sEnterBox.innerHTML = searchRows(sq)
      }
      return
    }

    // 自绘下拉键盘：按钮上方向键展开，面板内上下循环移动。
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target && e.target.classList && e.target.classList.contains('picker-btn')) {
      var pbPicker = e.target.closest('.picker')
      if (pbPicker && !pbPicker.classList.contains('open')) {
        e.preventDefault(); e.target.click()
        setTimeout(function () {
          var opt = pbPicker.querySelector('.picker-option.on') || pbPicker.querySelector('.picker-option')
          if (opt) opt.focus()
        }, 0)
        return
      }
    }
    var openPick = document.querySelector('.picker.open')
    if (openPick && openPick.contains(e.target)) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        var popts = openPick.querySelectorAll('.picker-option:not(:disabled)')
        if (popts.length) {
          var curIdx = Array.prototype.indexOf.call(popts, document.activeElement)
          var nextIdx = e.key === 'ArrowDown' ? (curIdx + 1) % popts.length : (curIdx <= 0 ? popts.length - 1 : curIdx - 1)
          e.preventDefault(); popts[nextIdx].focus()
        }
        return
      }
    }

    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
      e.preventDefault()
      if (route().name !== 'search') navUser('search')
      else {
        var sFocus = document.getElementById('searchInput')
        if (sFocus) { try { sFocus.focus(); if (sFocus.select) sFocus.select() } catch (eK) {} }
      }
      return
    }
    if (e.key === 'Escape') {
      if (e.target && e.target.id === 'searchInput' && e.target.value) {
        e.preventDefault()
        e.target.value = ''
        searchQuery = ''
        var sEscBox = document.getElementById('searchResults')
        if (sEscBox) sEscBox.innerHTML = searchHomeHtml()
        return
      }
      if (document.querySelector('.picker.open')) {
        var pickerBtn = document.querySelector('.picker.open .picker-btn')
        closePickers()
        if (pickerBtn) pickerBtn.focus()
        e.preventDefault()
        return
      }
      var er = route()
      var hasPeelable = (er.name === 'wordbook' && wbQuiz) || (er.name === 'practice' && mistakeRedo) ||
        (er.name === 'typing' && typingRun) || (er.name === 'method' && methodUI.run) || (er.name === 'phonology' && phonoQuiz)
      if (hasPeelable || er.name !== 'today' || hasContextReturn(er)) {
        // 一级非今日标签根页不绑 Esc（不误把浏览中的用户踢回今日）；其余子页/页内态按 Esc 返回。
        if (isNavName(er.name) && !hasPeelable && !hasContextReturn(er) && !(er.name === 'cards' && session)) return
        e.preventDefault()
        appBack()
      }
      return
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return
    var er2 = route()
    handleStudyModeKeydown(e, er2)
  })
  document.addEventListener('toggle', function (e) {
    var d = e.target
    if (d && d.classList && d.classList.contains('method-fold') && d.dataset && d.dataset.msec) methodFoldOpen[d.dataset.msec] = !!d.open
  }, true)

  // Android 硬件返回 / 预测性返回：先关弹层与页内态；只有今日一级根页且无上下文来源时交回原生退出。
  window.h30HandleBack = function () {
    if (askEl && !askEl.hidden) { closeAsk(false); return true }
    if (document.querySelector('.picker.open')) { closePickers(); return true }
    var r = route()
    var hasPeelable = (r.name === 'wordbook' && wbQuiz) || (r.name === 'practice' && mistakeRedo) ||
      (r.name === 'typing' && typingRun) || (r.name === 'method' && methodUI.run) || (r.name === 'phonology' && phonoQuiz) ||
      (r.name === 'cards' && session)
    if (r.name === 'today' && !r.param && !hasContextReturn(r) && !hasPeelable) return false
    appBack()
    return true
  }

  // 浏览器 Back/Forward、手势返回：统一在 popstate 同步处理；hashchange 仅作无 popstate 环境的兜底。
  window.addEventListener('hashchange', function () {
    if (revertingPop || bypassNextPos !== null) return
    if (!location.hash || location.hash.indexOf('#/') !== 0) return
    if (location.hash !== lastRender.key) adoptHashEntry(location.hash)
  })
  window.addEventListener('popstate', function (e) {
    if (revertingPop) {
      revertingPop = false
      popBusy = false
      popQueued = null
      bypassNextPos = null
      try {
        var curSt = Object.assign({}, history.state || {}, { h30: location.hash })
        if (typeof curSt.h30Pos !== 'number') curSt.h30Pos = histPos
        history.replaceState(curSt, '', location.hash)
      } catch (e0) {}
      return
    }
    var destHash = location.hash || '#/today'
    if (destHash.indexOf('#/') !== 0) return // 忽略非路由锚点 hash 穿越
    var destPos = e.state && typeof e.state.h30Pos === 'number' ? e.state.h30Pos : null
    if (bypassNextPos !== null) {
      if (destPos !== bypassNextPos) return
      bypassNextPos = null
      popBusy = false
      popQueued = null
      histPos = destPos
      histByPos[histPos] = destHash
      navReturn = (e.state && e.state.h30Return) || null
      histReturnByPos[histPos] = navReturn
      if (lastRender.key !== destHash) render()
      return
    }
    if (destPos === null) {
      // 外部 location.hash 导航创建的条目（或跨出本应用标记范围的历史条目）：认领为本时间线新位置。
      adoptHashEntry(destHash)
      return
    }
    if (destPos === histPos && location.hash === lastRender.key) return
    handleNativePop(e.state || null, destHash)
  })
  window.addEventListener('scroll', updateTopBack, { passive: true })
  window.addEventListener('resize', updateTopBack)
  // 横向 chip 条滚动时同步左淡出（冒泡到 window，用捕获拿子元素滚动）
  window.addEventListener('scroll', function (e) {
    var t = e.target
    if (t && t.classList && t.classList.contains('scenechips')) syncStripFade(t)
  }, { capture: true, passive: true })

  initHistory()
  loadSessionSnapshot()
  loadLastSessionSnapshot()
  refreshClips().then(function () {
    if (route().name === 'stats') render()
  }).catch(function () {})
  ensureToast()
  render()
  if (!state.onboardedAt && route().name === 'today' && !Object.keys(state.seen).length) {
    goRoute('start', null, { forcePush: true, returnTo: null })
  }
  setTimeout(function () {
    restoreFromDbIfNeeded()
    runDbSelfTest()
    if (route().name === 'stats') render()
  }, 500)
  /* 0.23.6 键盘态只隐藏固定底栏，不让它跟着视口上下跑 */
  ;(function watchKeyboardDock() {
    var vv = window.visualViewport
    if (!vv) return
    var baseH = vv.height
    var isOpen = false
    var blurTimer = 0
    function isEditable(el) {
      if (!el) return false
      var tag = String(el.tagName || '').toUpperCase()
      return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || !!el.isContentEditable
    }
    function setOpen(open) {
      if (isOpen === open) return
      isOpen = open
      document.body.classList.toggle('kb-open', open)
    }
    function sync() {
      if (isOpen && vv.height >= baseH - 40) setOpen(false)
      else if (isEditable(document.activeElement) && vv.height < baseH - 80) setOpen(true)
      else if (!isEditable(document.activeElement) && vv.height >= baseH - 40) setOpen(false)
      if (!isOpen && !isEditable(document.activeElement)) baseH = vv.height
    }
    document.addEventListener('focusin', function (e) {
      if (!isEditable(e.target)) return
      clearTimeout(blurTimer)
      if (!isOpen) baseH = vv.height
      setTimeout(sync, 280)
    }, true)
    document.addEventListener('focusout', function (e) {
      if (!isEditable(e.target)) return
      clearTimeout(blurTimer)
      blurTimer = setTimeout(function () {
        if (!isEditable(document.activeElement)) {
          setOpen(false)
          baseH = vv.height
        }
      }, 260)
    }, true)
    vv.addEventListener('resize', sync)
    vv.addEventListener('scroll', sync)
    window.addEventListener('orientationchange', function () {
      setOpen(false)
      baseH = vv.height
    }, true)
  })()

  /* 手机上左右滑换字母：只在字母详情、单指、明显横向、且不是从按钮 / 描红画布上起手时才认。
     竖直滚动、描红落笔、点按都不受影响。 */
  var letterSwipe = null
  // 字母条长按试听：按 480ms 只出声不跳转；抬手后这次点击不再进详情。
  var letterPressTimer = 0
  var letterPressChip = null
  var letterPressFired = false
  var letterPressFrom = null
  function clearLetterPress() {
    if (letterPressTimer) { clearTimeout(letterPressTimer); letterPressTimer = 0 }
    letterPressChip = null
    letterPressFrom = null
  }
  document.addEventListener('pointerdown', function (e) {
    var chip = e.target && e.target.closest ? e.target.closest('.letterstrip .letter-chip') : null
    if (!chip) return
    letterPressFired = false
    letterPressChip = chip
    letterPressFrom = { x: e.clientX, y: e.clientY }
    letterPressTimer = setTimeout(function () {
      letterPressTimer = 0
      var id = chip.dataset ? chip.dataset.letter : ''
      if (!id) return
      letterPressFired = true
      bumpHaptic(4)
      speakLetter(id, 'A')
      toast('试听 ' + id + '；松手不会跳转')
    }, 480)
  }, true)
  document.addEventListener('pointermove', function (e) {
    if (!letterPressFrom || !letterPressTimer) return
    if (Math.abs(e.clientX - letterPressFrom.x) > 12 || Math.abs(e.clientY - letterPressFrom.y) > 12) clearLetterPress()
  }, true)
  document.addEventListener('pointerup', function () { clearLetterPress() }, true)
  document.addEventListener('pointercancel', function () { clearLetterPress() }, true)
  document.addEventListener('contextmenu', function (e) {
    if (e.target && e.target.closest && e.target.closest('.letterstrip .letter-chip')) e.preventDefault()
  }, true)
  document.addEventListener('touchstart', function (e) {
    letterSwipe = null
    var sr = route()
    if (sr.name !== 'letters' || !sr.param) return
    if (!e.touches || e.touches.length !== 1) return
    var tg = e.target
    if (!tg || !tg.closest) return
    if (tg.closest('.trace-pad') || tg.closest('canvas') || tg.closest('button') ||
        tg.closest('input') || tg.closest('textarea') || tg.closest('.picker')) return
    if (!tg.closest('#letterDetail')) return
    var p = e.touches[0]
    letterSwipe = { x: p.clientX, y: p.clientY, t: Date.now() }
  }, { passive: true })
  document.addEventListener('touchend', function (e) {
    if (!letterSwipe) return
    var s = letterSwipe
    letterSwipe = null
    var p = e.changedTouches && e.changedTouches[0]
    if (!p) return
    var dx = p.clientX - s.x
    var dy = p.clientY - s.y
    if (Date.now() - s.t > 900) return
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.6) return
    var sr = route()
    if (sr.name !== 'letters' || !sr.param) return
    var dir = dx < 0 ? 'next' : 'prev'
    var nb = letterNeighbor(sr.param, dir)
    if (!nb) return
    bumpHaptic(8)
    goLetter(nb.id, dir)
  }, { passive: true })
  document.addEventListener('touchcancel', function () { letterSwipe = null }, { passive: true })

  initDesktopDb().then(function () {
    if (route().name === 'stats') render()
  }).catch(function () {})
})()
/* 原生 title 交给我们自己的提示层（见 tip-layer.js，构建时内联到 index.html） */

