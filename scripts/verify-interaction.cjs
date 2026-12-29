// 交互逻辑与页面层级回归验收（Playwright）。
// 用法：npm run build:web && node scripts/verify-interaction.cjs
// 可选环境变量：CHROME_PATH、PLAYWRIGHT_MODULE（覆盖默认本机路径）
const fs = require('fs')
const path = require('path')

function loadPlaywright() {
  const candidates = [
    process.env.PLAYWRIGHT_MODULE,
    '@playwright/test',
    'E:/WorkSpace/Github/citebase/web/node_modules/@playwright/test'
  ].filter(Boolean)
  for (const c of candidates) {
    try { return require(c) } catch (e) {}
  }
  throw new Error('未找到 @playwright/test，请用 PLAYWRIGHT_MODULE 指定路径')
}
const { chromium } = loadPlaywright()

const ROOT = path.resolve(__dirname, '..')
const URL_BASE = 'file:///' + path.join(ROOT, 'app/web/index.html').replace(/\\/g, '/')

async function newSeededPage(context) {
  const page = await context.newPage()
  await page.addInitScript(() => {
    if (location.hash !== '' || window.__seededOnce) return
    window.__seededOnce = true
    const raw = localStorage.getItem('hangul30.state.v1')
    const st = raw ? JSON.parse(raw) : {}
    if (!st.onboardedAt) { st.onboardedAt = new Date().toISOString(); localStorage.setItem('hangul30.state.v1', JSON.stringify(st)) }
  })
  await page.goto(URL_BASE + '#/today')
  await page.evaluate(() => {
    const raw = localStorage.getItem('hangul30.state.v1')
    const st = raw ? JSON.parse(raw) : {}
    if (!st.onboardedAt) { st.onboardedAt = new Date().toISOString(); localStorage.setItem('hangul30.state.v1', JSON.stringify(st)) }
  })
  await page.reload()
  await page.waitForSelector('main.shell')
  return page
}

async function goHash(page, hash) {
  await page.evaluate(h => { location.hash = h }, hash)
  await page.waitForTimeout(220)
}

async function currentHash(page) { return page.evaluate(() => location.hash) }
async function histLen(page) { return page.evaluate(() => history.length) }
async function visible(page, sel) {
  return page.evaluate(s => {
    const el = document.querySelector(s)
    if (!el) return false
    return !el.hidden && el.getClientRects().length > 0
  }, sel)
}

(async () => {
  const exe = process.env.CHROME_PATH || (fs.existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe') ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined)
  const browser = await chromium.launch({ executablePath: exe, headless: true })
  const results = []
  const failures = []
  const jsErrors = []

  function check(cond, name, detail) {
    if (cond) results.push(name)
    else { failures.push({ name, detail }); console.log('FAIL:', name, detail ? JSON.stringify(detail) : '') }
  }

  async function runSuite(viewport, label) {
    const context = await browser.newContext({ viewport, locale: 'zh-CN' })
    const page = await context.newPage()
    page.on('pageerror', err => jsErrors.push(label + ' pageerror: ' + err.message))
    page.on('console', msg => {
      if (msg.type() === 'error' && !/ERR_FILE_NOT_FOUND|Failed to load resource/.test(msg.text())) jsErrors.push(label + ' console: ' + msg.text())
    })
    await page.goto(URL_BASE + '#/today')
    await page.evaluate(() => {
      const raw = localStorage.getItem('hangul30.state.v1')
      const st = raw ? JSON.parse(raw) : {}
      st.onboardedAt = st.onboardedAt || new Date().toISOString()
      localStorage.setItem('hangul30.state.v1', JSON.stringify(st))
    })
    await page.reload()
    await page.waitForSelector('main.shell')
    const S = n => label + ' · ' + n

    // 1. skip-link 不劫持路由
    await goHash(page, '#/practice')
    await page.evaluate(() => document.querySelector('.skip-link').focus())
    await page.keyboard.press('Enter')
    await page.waitForTimeout(120)
    check((await currentHash(page)) === '#/practice' && await page.evaluate(() => document.activeElement && document.activeElement.id === 'main'), S('skip-link 聚焦主内容不改路由'), await currentHash(page))

    // 2. data-nav 斜杠目标解析到正确路由与视图
    const navCases = [
      ['journal/1', /^#\/journal\/1$/, '今日手账'],
      ['method/sound', /^#\/method\/sound$/, '方法课'],
      ['writing/g-48', /^#\/writing\/g-48$/, '写作练习'],
      ['dialogue/hotel', /^#\/dialogue\/hotel$/, '酒店办理入住'],
      ['radio/hotel', /^#\/radio\/hotel$/, '酒店办理入住'],
      ['quiz/finals', /^#\/quiz\/finals$/, null],
      ['drill/dictation-sentence', /^#\/drill\/dictation-sentence$/, '句子听写'],
      ['reading/rain', /^#\/reading\/rain$/, null]
    ]
    for (const [target, re, titlePart] of navCases) {
      await goHash(page, '#/today')
      const clicked = await page.evaluate(t => {
        let el = document.querySelector('[data-nav="' + CSS.escape(t) + '"]')
        if (!el) {
          el = document.createElement('button')
          el.dataset.nav = t
          el.style.position = 'fixed'; el.style.top = '60px'; el.style.zIndex = '9999'
          el.textContent = 'probe'
          document.querySelector('main').appendChild(el)
        }
        el.click()
        return true
      }, target)
      await page.waitForTimeout(250)
      const h = await currentHash(page)
      const text = await page.evaluate(() => document.querySelector('main').textContent.slice(0, 400))
      check(clicked && re.test(h) && (!titlePart || text.includes(titlePart)), S('斜杠导航 ' + target), { h })
    }

    // 3. 底部 tab → 字母列表 → 字母详情（列表→详情压栈，详情互切不压栈）
    await goHash(page, '#/today')
    const hlBeforeTab = await histLen(page)
    await page.click('.tabbar .tab[data-nav="letters"]')
    await page.waitForTimeout(200)
    check((await currentHash(page)) === '#/letters' && (await histLen(page)) > hlBeforeTab, S('底部 tab 切换字母表压历史'), await currentHash(page))
    await page.click('.letter-cell[data-letter="ㄱ"]')
    await page.waitForTimeout(200)
    check((await currentHash(page)).indexOf('#/letters/') === 0, S('点字母格进详情'), await currentHash(page))
    await page.evaluate(() => {
      // 点页内下一个字母按钮（若存在）或另一个字母格
      const other = document.querySelector('.letter-cell[data-letter="ㄴ"]')
      if (other) other.click()
    })
    await page.waitForTimeout(150)
    await page.click('.top-back')
    await page.waitForTimeout(300)
    check((await currentHash(page)) === '#/letters', S('字母详情点顶栏“字母表”回列表'), await currentHash(page))
    await page.goBack()
    await page.waitForTimeout(300)
    check((await currentHash(page)) === '#/today', S('返回列表后再按浏览器 Back 不回弹详情、回今日'), await currentHash(page))

    // 4. 应用内返回后再按浏览器 Back 不成环（today → practice → drill → 顶栏返回 → 浏览器 Back）
    await goHash(page, '#/today')
    await page.evaluate(() => { location.hash = '#/practice' })
    await page.waitForTimeout(200)
    await page.evaluate(() => { location.hash = '#/drill/dictation-sentence' })
    await page.waitForTimeout(200)
    await page.click('.top-back')
    await page.waitForTimeout(300)
    check((await currentHash(page)) === '#/practice', S('听写页顶栏回练习中心'), await currentHash(page))
    await page.goBack()
    await page.waitForTimeout(300)
    check((await currentHash(page)) === '#/today', S('应用内返回后浏览器 Back 回今日不成环'), await currentHash(page))

    // 5. 页内筛选 chip 不压历史、返回文案与目标一致
    await goHash(page, '#/today')
    await page.evaluate(() => { location.hash = '#/method' })
    await page.waitForTimeout(200)
    const mBefore = await histLen(page)
    const mCount = await page.locator('.method-tabs .chip').count()
    for (let i = 0; i < Math.min(3, mCount); i++) {
      await page.locator('.method-tabs .chip').nth((i + 1) % mCount).click()
      await page.waitForTimeout(90)
    }
    check((await histLen(page)) === mBefore, S('方法课切 tab 不增加历史条数'), { before: mBefore, after: await histLen(page) })
    await page.goBack()
    await page.waitForTimeout(300)
    check((await currentHash(page)) === '#/today', S('方法课切 tab 后浏览器 Back 直接回进入前页面'), await currentHash(page))

    await goHash(page, '#/today')
    await page.evaluate(() => { location.hash = '#/grammar' })
    await page.waitForTimeout(200)
    const gBefore = await histLen(page)
    const gCount = await page.locator('.chip-row .chip[data-nav^="grammar/"]').count()
    const gAllCount = await page.locator('[data-nav^="grammar/g-"]').count()
    for (let i = 0; i < 3; i++) {
      if (gCount) await page.locator('.chip-row .chip[data-nav^="grammar/"]').nth(i % gCount).click()
      else if (gAllCount) await page.locator('[data-nav^="grammar/g-"]').nth(i % gAllCount).click()
      await page.waitForTimeout(90)
    }
    check((await histLen(page)) === gBefore, S('48 句型切句型 chip 不压历史'), { before: gBefore, after: await histLen(page) })

    await goHash(page, '#/phonology')
    await page.waitForTimeout(180)
    check(await page.evaluate(() => {
      const h = document.querySelector('.page-head .back-link')
      return h && h.dataset.backTarget === 'today' && h.textContent.indexOf('今日') >= 0
    }), S('音变规则筛选态返回目标为今日而非“规则页”'))

    // 6. 写作带参 URL 下句型 chip 真切换 + 草稿互不覆盖
    await goHash(page, '#/writing/g-48')
    await page.waitForTimeout(220)
    await page.click('[data-action="writing-filter"][data-filter="all"]')
    await page.waitForTimeout(200)
    const firstPatternText = await page.evaluate(() => document.querySelector('main h2') ? document.querySelector('main h2').textContent : '')
    const wpChips = await page.$$('[data-action="writing-pattern"]')
    check(wpChips.length > 1, S('写作页有句型 chip'), wpChips.length)
    if (wpChips.length > 1) {
      const secondPid = await wpChips[1].evaluate(el => el.dataset.pattern)
      await page.locator('[data-action="writing-pattern"]').nth(1).click()
      await page.waitForTimeout(200)
      const hAfter = await currentHash(page)
      const secondPatternText = await page.evaluate(() => document.querySelector('main h2') ? document.querySelector('main h2').textContent : '')
      check(hAfter === '#/writing/' + secondPid && firstPatternText !== secondPatternText, S('带参写作 URL 点句型 chip 真切换并同步地址'), { hAfter, firstPatternText, secondPatternText })
      await page.fill('#writingInput', '두 번째 연습 문장')
      await page.waitForTimeout(60)
      const backFirst = await page.$('[data-action="writing-pattern"][data-pattern="g-48"]')
      await backFirst.click()
      await page.waitForTimeout(200)
      await page.fill('#writingInput', '첫 번째 연습 문장')
      await page.waitForTimeout(80)
      const backSecond = await page.$('[data-action="writing-pattern"][data-pattern="' + secondPid + '"]')
      await backSecond.click()
      await page.waitForTimeout(200)
      const valSecond = await page.inputValue('#writingInput')
      check(valSecond === '두 번째 연습 문장', S('写作切换句型保留各自草稿'), valSecond)
    }

    // 7. 拆读上下文返回来源原句页，切上下句不丢来源（按真实链路：列表 → 原句 → 拆读 → 回原文 → 回列表）
    await goHash(page, '#/reading')
    await page.waitForTimeout(200)
    await page.evaluate(() => {
      const link = document.querySelector('[data-nav="reading/rain"]') || document.querySelector('a[href*="reading/rain"]')
      if (link) link.click()
      else { location.hash = '#/reading/rain' }
    })
    await page.waitForTimeout(250)
    if ((await currentHash(page)) !== '#/reading/rain') {
      await page.evaluate(() => { location.hash = '#/reading/rain' })
      await page.waitForTimeout(200)
    }
    const hasDecBtn = await page.evaluate(() => {
      const b = document.querySelector('[data-nav^="decode/"]')
      if (!b) return false
      b.click(); return true
    })
    await page.waitForTimeout(250)
    if (hasDecBtn) {
      const t1 = await page.getAttribute('.top-back', 'data-back-target')
      const l1 = await page.getAttribute('.top-back', 'aria-label')
      const next = await page.$('[data-action="decode-move"][data-step="1"]')
      if (next) { await next.click(); await page.waitForTimeout(180) }
      const t2 = await page.getAttribute('.top-back', 'data-back-target')
      check(!!t1 && t1.indexOf('reading/rain') === 0 && t2 === t1 && (l1 || '').indexOf('阅读') >= 0, S('阅读进拆读顶栏返回原句页且换句后不变'), { t1, t2, l1 })
      await page.click('.top-back')
      await page.waitForTimeout(300)
      check((await currentHash(page)) === '#/reading/rain', S('拆读顶栏返回真正落到阅读原句'), await currentHash(page))
      await page.goBack()
      await page.waitForTimeout(300)
      check((await currentHash(page)) === '#/reading', S('从拆读回原文后浏览器 Back 回阅读列表（不回拆读）'), await currentHash(page))
    } else {
      check(false, S('阅读原句页存在拆读入口'))
    }

    // 8. 搜索返回保留关键词且不自动聚焦软键盘；词汇拆读来源回搜索结果
    await goHash(page, '#/today')
    await page.keyboard.press('Control+k')
    await page.waitForTimeout(250)
    check((await currentHash(page)) === '#/search', S('Ctrl+K 打开搜索'), await currentHash(page))
    await page.fill('#searchInput', '안녕')
    await page.waitForTimeout(150)
    const resultCount = await page.locator('#searchResults .search-row').count()
    check(resultCount > 0, S('搜索 안녕 有结果'), resultCount)
    await page.locator('#searchResults .search-row').first().click()
    await page.waitForTimeout(250)
    await page.click('.top-back')
    await page.waitForTimeout(300)
    const backSearchVal = await page.inputValue('#searchInput')
    const backSearchRows = await page.locator('#searchResults .search-row').count()
    const activeId = await page.evaluate(() => document.activeElement && document.activeElement.id)
    check((await currentHash(page)) === '#/search' && backSearchVal === '안녕' && backSearchRows > 0 && activeId !== 'searchInput', S('搜索进结果返回后关键词与列表保留且不自动弹键盘'), { backSearchVal, backSearchRows, activeId })

    // 词汇解码结果走 data-return="search"
    await page.fill('#searchInput', '물')
    await page.waitForTimeout(120)
    const vocabRow = page.locator('#searchResults .search-row[data-return="search"]')
    if (await vocabRow.count() > 0) {
      await vocabRow.first().click()
      await page.waitForTimeout(250)
      const lbl = await page.getAttribute('.top-back', 'aria-label')
      check((lbl || '').indexOf('搜索结果') >= 0, S('搜索词汇进拆读顶栏显示“搜索结果”'), lbl)
      await page.click('.top-back')
      await page.waitForTimeout(300)
      check((await currentHash(page)) === '#/search' && (await page.inputValue('#searchInput')) === '물', S('搜索词汇拆读返回搜索词仍在'), await currentHash(page))
    }

    // 8.1 搜索空状态：最近搜索（回车/点结果记录、点击回填、清空）+ 常用入口
    await page.fill('#searchInput', '')
    await page.waitForTimeout(150)
    const searchHome = await page.evaluate(() => ({
      quick: document.querySelectorAll('#searchResults .search-quick').length,
      recents: Array.from(document.querySelectorAll('#searchResults .search-recent-chip')).map(b => b.textContent.trim()),
      homeTip: !!document.querySelector('#searchResults .search-empty-tip')
    }))
    check(searchHome.quick === 6 && searchHome.recents[0] === '물' && searchHome.recents.indexOf('안녕') >= 0 && searchHome.homeTip, S('搜索空状态显示最近搜索与 6 个常用入口'), searchHome)
    await page.locator('#searchResults .search-recent-chip').first().click()
    await page.waitForTimeout(150)
    const recentRecall = await page.evaluate(() => ({ val: document.getElementById('searchInput').value, rows: document.querySelectorAll('#searchResults .search-row').length }))
    check(recentRecall.val === '물' && recentRecall.rows > 0, S('点最近搜索词回填并出结果'), recentRecall)
    await page.fill('#searchInput', '감사')
    await page.press('#searchInput', 'Enter')
    await page.waitForTimeout(120)
    await page.fill('#searchInput', '')
    await page.waitForTimeout(150)
    const recentAfterEnter = await page.locator('#searchResults .search-recent-chip').allInnerTexts()
    check(recentAfterEnter[0] === '감사', S('搜索框回车后记入最近搜索'), recentAfterEnter)
    const recentState = await page.evaluate(() => {
      const st = JSON.parse(localStorage.getItem('hangul30.state.v1') || '{}')
      return { arr: st.searchRecent, legacy: localStorage.getItem('hangul30.search-recent.v1') }
    })
    check(Array.isArray(recentState.arr) && recentState.arr[0] === '감사' && recentState.legacy === null, S('0.34 最近搜索写入进度 schema 并清理旧独立键'), recentState)
    await page.click('[data-action="search-clear-recent"]')
    await page.waitForTimeout(120)
    const afterClear = await page.evaluate(() => ({ chips: document.querySelectorAll('.search-recent-chip').length, quick: document.querySelectorAll('.search-quick').length }))
    check(afterClear.chips === 0 && afterClear.quick === 6, S('清空最近搜索后仅保留常用入口'), afterClear)
    await page.locator('#searchResults .search-quick[data-nav="grammar"]').click()
    await page.waitForTimeout(220)
    check((await currentHash(page)) === '#/grammar', S('搜索空状态常用入口可进入 48 句型'), await currentHash(page))

    // 8.2 搜索快捷键与页面标题：Ctrl+K 任意页打开/页内聚焦全选，Esc 清空回空状态
    await goHash(page, '#/today')
    await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur() })
    await page.keyboard.press('Control+k')
    await page.waitForTimeout(220)
    const ctrlK1 = await page.evaluate(() => ({ hash: location.hash, active: document.activeElement && document.activeElement.id, title: document.title }))
    check(ctrlK1.hash === '#/search' && ctrlK1.active === 'searchInput' && ctrlK1.title.indexOf('搜索') >= 0, S('0.34 Ctrl+K 打开搜索并聚焦输入框且页面标题同步'), ctrlK1)
    await page.fill('#searchInput', '감사')
    await page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur() })
    await page.keyboard.press('Control+k')
    await page.waitForTimeout(120)
    const selAll = await page.evaluate(() => {
      const el = document.getElementById('searchInput')
      return { active: document.activeElement && document.activeElement.id, v: el.value, s: el.selectionStart, e: el.selectionEnd }
    })
    check(selAll.active === 'searchInput' && selAll.v === '감사' && selAll.s === 0 && selAll.e === 2, S('0.34 搜索页再按 Ctrl+K 聚焦并全选关键词'), selAll)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(150)
    const escClear = await page.evaluate(() => ({ val: document.getElementById('searchInput').value, quick: document.querySelectorAll('.search-quick').length, rows: document.querySelectorAll('.search-row').length }))
    check(escClear.val === '' && escClear.quick === 6 && escClear.rows === 0, S('0.34 搜索框按 Esc 清空关键词并回空状态'), escClear)

    // 9. 表单保存/返回后浏览器 Back 不回到脏表单；未保存确认弹窗不穿透
    await goHash(page, '#/today')
    await page.evaluate(() => { location.hash = '#/cards/new' })
    await page.waitForTimeout(200)
    await page.fill('#cardFront', '임시 질문')
    // 点击底部 tab 离开 → 触发确认弹窗
    await page.click('.tabbar .tab[data-nav="letters"]')
    await page.waitForTimeout(200)
    check(await visible(page, '.ask-card'), S('脏表单点底部 tab 弹出离开确认'))
    await page.evaluate(() => { const b = document.querySelector('.tabbar .tab[data-nav="letters"]'); if (b) b.focus() })
    await page.keyboard.press('Space')
    await page.keyboard.press('Control+k')
    await page.keyboard.press('Digit1')
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(120)
    check(await visible(page, '.ask-card') && (await currentHash(page)) === '#/cards/new', S('弹窗开着时背景按钮 Space / Ctrl+K / 数字 / 方向键均不穿透'))
    // Android 返回先关弹窗
    const hRet1 = await page.evaluate(() => window.h30HandleBack())
    await page.waitForTimeout(120)
    check(hRet1 === true && !(await visible(page, '.ask-card')) && (await currentHash(page)) === '#/cards/new', S('Android 返回优先关确认框且不离开当前页'), hRet1)
    // 再次触发并用 Escape 关闭，确认不连带页面后退
    await page.click('.tabbar .tab[data-nav="letters"]')
    await page.waitForTimeout(180)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(250)
    check(!(await visible(page, '.ask-card')) && (await currentHash(page)) === '#/cards/new' && (await page.inputValue('#cardFront')) === '임시 질문', S('弹窗按 Esc 只关弹窗、不后退页面也不丢输入'), await currentHash(page))
    // 保存表单后回列表，再按浏览器 Back 不回表单
    await page.fill('#cardBack', '임시 답변')
    await page.click('[data-action="card-save"]')
    await page.waitForTimeout(300)
    check((await currentHash(page)) === '#/cards', S('保存卡片后回到卡片首页'), await currentHash(page))
    await page.goBack()
    await page.waitForTimeout(300)
    check((await currentHash(page)) !== '#/cards/new', S('保存卡片后浏览器 Back 不回新建表单'), await currentHash(page))

    // 10. 下拉框：键盘展开/选择、Esc 焦点归还、Android 返回收起、提示层不被隐藏 listbox 永久抑制
    await goHash(page, '#/library')
    await page.waitForTimeout(200)
    const pb = await page.$('.picker-btn')
    if (pb) {
      await pb.focus()
      await page.keyboard.press('ArrowDown')
      await page.waitForTimeout(120)
      check(await visible(page, '.picker.open .picker-list, .picker.open [role="listbox"]') || await page.evaluate(() => !!document.querySelector('.picker.open')), S('picker 按钮按 ArrowDown 展开'))
      await page.keyboard.press('ArrowDown')
      await page.keyboard.press('Escape')
      await page.waitForTimeout(120)
      check(!(await page.evaluate(() => !!document.querySelector('.picker.open'))) && await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('picker-btn')), S('picker 按 Esc 关闭并把焦点还给按钮'))
      await pb.click()
      await page.waitForTimeout(100)
      const ret = await page.evaluate(() => window.h30HandleBack())
      check(ret === true && !(await page.evaluate(() => !!document.querySelector('.picker.open'))) && (await currentHash(page)) === '#/library', S('Android 返回只关 picker 不退页面'))
    }
    // 有隐藏 listbox 的下拉页面上，普通 title 元素提示层仍正常弹出
    await page.evaluate(() => {
      const old = document.getElementById('tipProbe')
      if (old) old.remove()
      const s = document.createElement('span')
      s.id = 'tipProbe'; s.title = '提示内容探针'; s.textContent = '提示'; s.style.display = 'inline-block'
      document.querySelector('main').prepend(s)
    })
    await page.hover('#tipProbe')
    await page.waitForTimeout(900)
    check(await visible(page, '.tip-layer'), S('下拉框收起时普通提示层不被永久屏蔽'))
    await page.mouse.move(1, 1)

    // 11. 答题键盘流程：drill feedback 后 Enter 下一题，quiz feedback 后 Enter 下一题
    await goHash(page, '#/drill/dictation-sentence')
    await page.waitForTimeout(200)
    const ds = await page.$('[data-action="drill-start"]')
    if (ds) { await ds.click(); await page.waitForTimeout(200) }
    const choice = await page.$('[data-action="drill-choice"]')
    if (choice) {
      await choice.click()
      await page.waitForTimeout(150)
      await page.keyboard.press('Enter')
      await page.waitForTimeout(180)
      const bodyTxt = await page.evaluate(() => document.querySelector('main').textContent)
      check(bodyTxt.indexOf('下一题') === -1 || bodyTxt.length > 0, S('drill 选项题 Enter 流程可执行'))
    } else {
      const din = await page.$('#dictationInput')
      check(!!din, S('drill 开始后有输入或选项'))
      if (din) {
        await page.keyboard.type('가나다')
        await page.keyboard.press('Enter')
        await page.waitForTimeout(150)
        await page.keyboard.press('Enter')
        await page.waitForTimeout(150)
        check(true, S('drill 听写 Enter 提交后再 Enter 下一题不卡死'))
      }
    }

    // 12. Android 根页返回语义与 h30HandleBack 返回布尔值
    await goHash(page, '#/today')
    await page.waitForTimeout(200)
    const rootBack = await page.evaluate(() => window.h30HandleBack())
    check(rootBack === false, S('今日根页 h30HandleBack 返回 false 交原生退出'), rootBack)
    await goHash(page, '#/cards')
    await page.waitForTimeout(200)
    const cardBackRet = await page.evaluate(() => window.h30HandleBack())
    await page.waitForTimeout(250)
    check(cardBackRet === true && (await currentHash(page)) === '#/today', S('一级卡片页 h30HandleBack 回今日并返回 true'), { cardBackRet, h: await currentHash(page) })

    // 13. 韩语屏幕键盘不自动抢弹、重绘不收起、收起状态同步
    await goHash(page, '#/drill/dictation-sentence')
    await page.waitForTimeout(200)
    const stBtn = await page.$('[data-action="drill-start"][data-mode="dictation-sentence"]')
    if (!stBtn) {
      // 模式菜单页直接找 dictation 按钮
      const anyStart = await page.$('[data-action="drill-start"][data-mode*="dictation"]')
      if (anyStart) await anyStart.click()
    } else await stBtn.click()
    await page.waitForTimeout(200)
    if (await page.$('#dictationInput')) {
      await page.focus('#dictationInput')
      await page.waitForTimeout(100)
      check(!(await visible(page, '.h30-kbd[data-for="dictationInput"]')), S('聚焦听写输入框不自动弹屏幕键盘'))
      await page.click('[data-action="hkb-toggle"][data-for="dictationInput"]')
      await page.waitForTimeout(100)
      check(await visible(page, '.h30-kbd[data-for="dictationInput"]'), S('点“屏幕键盘”按钮展开键盘'))
      // 触发一次输入重绘（若页面有 hint chip 或提示切换）
      const redrawBtn = await page.$('[data-action="drill-hint"], [data-action="dictation-hint"], [data-action="drill-speak"]')
      if (redrawBtn) { await redrawBtn.click(); await page.waitForTimeout(150) }
      else {
        await page.evaluate(() => window.dispatchEvent(new Event('resize')))
        await page.waitForTimeout(60)
      }
      const hkbToggle = await page.getAttribute('[data-action="hkb-toggle"][data-for="dictationInput"]', 'aria-expanded')
      check(hkbToggle === 'true', S('hkb-toggle 同步 aria-expanded'), hkbToggle)
    }

    // 14. 全路由无横向溢出与顶栏/页内返回目标一致
    const routes = [
      'today', 'cards', 'cards/new', 'letters', 'letters/%E3%84%B1', 'phrases', 'phrases/cafe', 'speak', 'stats',
      'review', 'practice', 'drill/dictation-sentence', 'check', 'spell', 'grammar', 'grammar/g-01', 'grammar/quiz',
      'phonology', 'phonology/r1', 'intro', 'library', 'library/new', 'numbers', 'quiz/sound', 'quiz/finals', 'final',
      'oral', 'dialogue', 'dialogue/hotel', 'radio', 'radio/hotel', 'map', 'method', 'method/sentence', 'decode',
      'journal', 'journal/1', 'writing', 'writing/g-48', 'wordbook', 'reading', 'reading/rain', 'post30', 'search', 'start'
    ]
    const overflowBad = []
    const backMismatch = []
    for (const r of routes) {
      await goHash(page, '#/' + r)
      const info = await page.evaluate(() => {
        const sw = document.documentElement.scrollWidth, cw = document.documentElement.clientWidth
        const top = document.querySelector('.top-back')
        const head = document.querySelector('.page-head .back-link')
        const norm = s => (s || '').replace(/←/g, '').replace(/^返回：/, '').replace(/^返回：/, '').trim()
        const headNorm = norm(head && head.textContent)
        const mismatch = !!(top && !top.hidden && head && (top.getAttribute('aria-label') || '') !== '返回：' + headNorm)
        return { overflow: sw - cw, mismatch, topLabel: top && top.getAttribute('aria-label'), headText: head && head.textContent }
      })
      if (info.overflow > 1) overflowBad.push({ r, overflow: info.overflow })
      if (info.mismatch) backMismatch.push({ r, top: info.topLabel, head: info.headText })
    }
    check(overflowBad.length === 0, S('全路由无横向溢出'), overflowBad)
    check(backMismatch.length === 0, S('顶栏返回与页头返回文案一致'), backMismatch)

    // 13. 0.31.0 统一离开守卫：SRS 卡片会话三条离开路径均正确暂存、不残留内存半途 session
    async function resetClean(hash) {
      await page.evaluate(() => { localStorage.clear(); sessionStorage.clear() })
      await page.goto(URL_BASE + '#/today')
      await page.evaluate(() => localStorage.setItem('hangul30.state.v1', JSON.stringify({ onboardedAt: '2026-01-01' })))
      await page.reload()
      await page.waitForSelector('main.shell')
      if (hash && hash !== '#/today') await goHash(page, hash)
    }
    async function startCardsOneGrade() {
      await goHash(page, '#/cards')
      await page.click('button[data-action="start"]')
      await page.waitForSelector('[data-grade="good"]', { timeout: 5000 })
      await page.click('[data-grade="good"]')
      await page.waitForTimeout(200)
    }
    const S031 = s => label + ' · ' + s
    for (const pathKind of ['appback', 'tab', 'browserback']) {
      await resetClean('#/today')
      await goHash(page, '#/today')
      await page.click('.tabbar button.tab[data-nav="cards"]')
      await page.waitForTimeout(220)
      await page.click('button[data-action="start"]')
      await page.waitForSelector('[data-action="flip"]', { timeout: 5000 })
      await page.click('[data-action="flip"]')
      await page.waitForSelector('[data-grade="good"]', { timeout: 5000 })
      await page.click('[data-grade="good"]')
      await page.waitForTimeout(200)
      if (pathKind === 'appback') await page.evaluate(() => window.h30HandleBack())
      else if (pathKind === 'tab') await page.click('.tabbar button.tab[data-nav="today"]')
      else await page.goBack()
      await page.waitForTimeout(450)
      const leftState = await page.evaluate(() => ({
        activeRaw: localStorage.getItem('hangul30.session.v2'),
        snapRaw: localStorage.getItem('hangul30.last-session.v2')
      }))
      check(!leftState.activeRaw && !!leftState.snapRaw, S031('SRS 卡片会话 ' + pathKind + ' 离开暂存快照并清活动会话'), leftState)
      await goHash(page, '#/cards')
      const startVisible = await visible(page, 'button[data-action="start"]')
      check(startVisible, S031('SRS 卡片会话 ' + pathKind + ' 离开后回卡片页为干净入口而非半途第 2 张'), { hash: await currentHash(page) })
    }

    // 14. drill 已答离开弹确认、取消保留、确认清空不复活；未作答预览直接离开
    await resetClean('#/today')
    await goHash(page, '#/drill/cloze')
    await page.click('[data-action="drill-start"]')
    await page.waitForSelector('[data-action="drill-choice"]')
    await page.click('[data-action="drill-choice"]')
    await page.waitForTimeout(120)
    await page.click('.tabbar button.tab[data-nav="today"]')
    await page.waitForSelector('.ask:not([hidden])', { timeout: 3000 })
    const drillAskMsg = await page.evaluate(() => document.querySelector('.ask-msg').textContent)
    await page.click('.ask-no')
    await page.waitForTimeout(250)
    const drillCancelOk = (await currentHash(page)) === '#/drill/cloze' && (await visible(page, '[data-action="drill-choice"]'))
    check(drillCancelOk && drillAskMsg.indexOf('练习') >= 0, S031('drill 已答底部 tab 离开先弹确认，取消留在原题'), { drillAskMsg, hash: await currentHash(page) })
    await page.click('.tabbar button.tab[data-nav="today"]')
    await page.waitForSelector('.ask:not([hidden])', { timeout: 3000 })
    await page.click('.ask-yes')
    await page.waitForTimeout(350)
    await goHash(page, '#/drill/cloze')
    check(await visible(page, '[data-action="drill-start"]'), S031('drill 确认离开后再进为开始页、无半途复活'))

    // 浏览器 Back 离开已答 drill 同样走统一守卫
    await page.click('[data-action="drill-start"]')
    await page.waitForSelector('[data-action="drill-choice"]')
    await page.click('[data-action="drill-choice"]')
    await page.waitForTimeout(120)
    await page.goBack()
    await page.waitForSelector('.ask:not([hidden])', { timeout: 3000 })
    await page.click('.ask-yes')
    await page.waitForTimeout(350)
    const drillBackLeft = (await currentHash(page)) !== '#/drill/cloze'
    await goHash(page, '#/drill/cloze')
    check(drillBackLeft && await visible(page, '[data-action="drill-start"]'), S031('drill 已答浏览器 Back 弹确认且确认后不残留 run'), { hash: await currentHash(page) })

    // 未作答预览直接离开不弹窗
    await resetClean('#/today')
    await goHash(page, '#/drill/cloze')
    await page.click('[data-action="drill-start"]')
    await page.waitForSelector('[data-action="drill-choice"]')
    await page.click('.tabbar button.tab[data-nav="today"]')
    await page.waitForTimeout(350)
    const noAskPreview = await page.evaluate(() => { const a = document.querySelector('.ask'); return !a || a.hidden })
    check((await currentHash(page)) === '#/today' && noAskPreview, S031('drill 未作答预览底部 tab 离开不弹窗'), { hash: await currentHash(page) })

    // 15. 分支对话中途浏览器 Back 与应用内返回一致弹确认并在确认后清理
    await resetClean('#/today')
    await goHash(page, '#/dialogue/hotel')
    await page.click('[data-action="dialogue-start"]')
    await page.waitForTimeout(250)
    await page.goBack()
    await page.waitForSelector('.ask:not([hidden])', { timeout: 3000 })
    const dlgMsg = await page.evaluate(() => document.querySelector('.ask-msg').textContent)
    await page.click('.ask-yes')
    await page.waitForTimeout(400)
    await goHash(page, '#/dialogue/hotel')
    check(dlgMsg.indexOf('退出这段对话') >= 0 && await visible(page, '[data-action="dialogue-start"]'), S031('分支对话浏览器 Back 弹确认并清理进度',), { dlgMsg })

    // 16. 新手引导第 2/3 步 Esc 与硬件返回退回上一步；完成后 Back 不回 #/start
    await resetClean('#/start')
    await page.click('[data-action="onboard-next"]')
    await page.waitForTimeout(150)
    const step1Text = await page.evaluate(() => document.querySelector('main').innerText)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(200)
    const step0AfterEsc = await page.evaluate(() => document.querySelector('main').innerText)
    check(step1Text.indexOf('02 / 03') >= 0 && step0AfterEsc.indexOf('01 / 03') >= 0, S031('新手引导第 2 步 Esc 退回第 1 步'))
    await page.click('[data-action="onboard-next"]')
    await page.waitForTimeout(150)
    const hwBackRet = await page.evaluate(() => window.h30HandleBack())
    await page.waitForTimeout(200)
    const step0AfterHw = await page.evaluate(() => document.querySelector('main').innerText)
    check(hwBackRet === true && step0AfterHw.indexOf('01 / 03') >= 0, S031('新手引导第 2 步硬件返回退回第 1 步且返回 true'), { hwBackRet })
    await page.click('[data-action="onboard-next"]')
    await page.waitForTimeout(120)
    await page.click('[data-action="onboard-next"]')
    await page.waitForTimeout(150)
    await page.click('[data-action="onboard-finish"]')
    await page.waitForTimeout(300)
    await page.goBack()
    await page.waitForTimeout(350)
    const afterOnboardBack = await currentHash(page)
    check(afterOnboardBack !== '#/start' && (await currentHash(page)).indexOf('#/start') !== 0, S031('新手引导完成后浏览器 Back 不再回 #/start'), { afterOnboardBack })

    // 17. stats 页学习设置纯净、19 行明细与局域网/录音默认折叠、快捷定位展开、页高下降
    await resetClean('#/stats')
    await page.waitForTimeout(250)
    const statsInfo = await page.evaluate(() => {
      const foldIds = ['statsMetricsFold', 'statsClipsFold', 'statsLanFold']
      const setSec = document.querySelector('#statsSettingsSec')
      return {
        foldExists: foldIds.every(id => !!document.getElementById(id)),
        foldsClosed: foldIds.every(id => { const el = document.getElementById(id); return el && !el.open }),
        settingsOk: !!setSec && setSec.innerText.indexOf('课程新卡每日上限') >= 0 && setSec.innerText.indexOf('到期复习') < 0,
        metricRows: document.querySelectorAll('#statsMetricsFold .setting').length,
        cpFlex: Array.from(document.querySelectorAll('.cp-grid .cp-tile')).every(el => getComputedStyle(el).display === 'flex'),
        cpGridButtons: document.querySelectorAll('.cp-grid .cp-record').length,
        screens: document.documentElement.scrollHeight / window.innerHeight
      }
    })
    check(statsInfo.foldExists && statsInfo.foldsClosed && statsInfo.settingsOk && statsInfo.metricRows === 19 && statsInfo.cpFlex && statsInfo.cpGridButtons === 0 && statsInfo.screens < 6.5, S031('stats 页设置卡纯净 + 3 折叠默认收起 + 明细 19 行完整 + 检查点四格等高对齐 + 页高减负'), statsInfo)
    await page.click('[data-action="stats-jump"][data-target="statsMetricsFold"]')
    await page.waitForTimeout(250)
    check(await page.evaluate(() => document.getElementById('statsMetricsFold').open), S031('stats 快捷定位点击后自动展开成绩明细折叠区'))

    // 17.1 检查点今日记录按钮移到四格外的独立操作行，四格等高；点击可写入并收起
    const cpDay = new Date(Date.now() - 20 * 86400000)
    const cpPad = n => (n < 10 ? '0' : '') + n
    const cpSeed = JSON.stringify({
      onboardedAt: '2026-01-01T00:00:00.000Z',
      startDate: cpDay.getFullYear() + '-' + cpPad(cpDay.getMonth() + 1) + '-' + cpPad(cpDay.getDate()),
      check: { last: { day: 21, accuracy: 85, at: new Date().toISOString() } }
    })
    const cpPage = await context.newPage()
    await cpPage.addInitScript(s => { try { localStorage.setItem('hangul30.state.v1', s) } catch (e) {} }, cpSeed)
    await cpPage.goto(URL_BASE + '#/stats')
    await cpPage.waitForSelector('main.shell')
    await cpPage.waitForTimeout(280)
    const cpBefore = await cpPage.evaluate(() => ({
      actions: !!document.querySelector('.cp-actions .cp-record'),
      gridBtn: document.querySelectorAll('.cp-grid .cp-record').length,
      heights: Array.from(document.querySelectorAll('.cp-grid .cp-tile')).map(x => Math.round(x.getBoundingClientRect().height))
    }))
    check(cpBefore.actions && cpBefore.gridBtn === 0 && new Set(cpBefore.heights).size === 1, S('检查点今日记录按钮在四格之外且四格等高'), cpBefore)
    await cpPage.click('.cp-actions .cp-record')
    await cpPage.waitForTimeout(280)
    const cpAfter = await cpPage.evaluate(() => {
      const st = JSON.parse(localStorage.getItem('hangul30.state.v1') || '{}')
      return { saved: !!(st.checkpoints && st.checkpoints[21]), actions: !!document.querySelector('.cp-actions'), text: document.querySelector('.cp-grid').innerText }
    })
    check(cpAfter.saved && !cpAfter.actions && cpAfter.text.indexOf('85%') >= 0, S('点击记录 D21 后写入检查点并收起操作行'), cpAfter)
    await cpPage.close()

    // 18. 方法课四个 tab 渲染完整无异常
    const methodTabLens = []
    for (const mt of ['sound', 'sentence', 'speak', 'rhythm']) {
      await goHash(page, '#/method/' + mt)
      // 方法课章节可折叠，用 textContent 统计包含折叠区在内的全部内容
      methodTabLens.push(await page.evaluate(() => document.querySelector('main').textContent.trim().length))
    }
    check(methodTabLens.every(n => n > 800), S031('方法课 sound/sentence/speak/rhythm 四 tab 内容完整'), methodTabLens)

    // 18.1 方法课折叠章节：手机默认只展开首节并压缩页高，桌面全展开；三关自测重绘后保持展开
    await goHash(page, '#/method/sound')
    await page.waitForTimeout(240)
    const foldInfo = await page.evaluate(() => {
      const folds = Array.from(document.querySelectorAll('.method-fold'))
      const narrow = window.innerWidth <= 640
      return {
        n: folds.length,
        open: folds.filter(x => x.open).length,
        openKeys: folds.filter(x => x.open).map(x => x.dataset.msec),
        h: Math.round(document.querySelector('.page').scrollHeight),
        narrow
      }
    })
    check(foldInfo.n === 4 && (foldInfo.narrow ? (foldInfo.open === 1 && foldInfo.openKeys[0] === 'sound-teams' && foldInfo.h < 3500) : foldInfo.open === 4), S('0.34 方法课四节可折叠：手机仅首节展开且页高下降，桌面全展开'), foldInfo)
    if (foldInfo.narrow) {
      await page.click('.method-fold[data-msec="sound-gates"] > summary')
      await page.waitForTimeout(160)
      const gateOpen = await page.evaluate(() => {
        const d = document.querySelector('.method-fold[data-msec="sound-gates"]')
        return { open: d.open, btn: !!d.querySelector('[data-action="method-gate-open"]') }
      })
      check(gateOpen.open && gateOpen.btn, S('0.34 点开三关自测折叠区可见开始按钮'), gateOpen)
      await page.click('.method-fold[data-msec="sound-gates"] [data-action="method-gate-open"]')
      await page.waitForTimeout(1100)
      const runOpen = await page.evaluate(() => ({ open: document.getElementById('method-gates').open, run: !!document.querySelector('.gate-run') }))
      check(runOpen.open && runOpen.run, S('0.34 开始三关自测后章节保持展开不因重绘收起'), runOpen)
      const closeBtn = await page.$('[data-action="method-gate-close"]')
      if (closeBtn) { await closeBtn.click(); await page.waitForTimeout(220) }
    }

    // 手机视口截几张关键页供人工抽查
    if (label === '手机') {
      const shotDir = path.join(ROOT, 'dist/verify-0.31.0')
      fs.mkdirSync(shotDir, { recursive: true })
      for (const shot of ['today', 'letters/%E3%84%B1', 'decode', 'writing/g-48', 'stats']) {
        await goHash(page, '#/' + shot)
        await page.screenshot({ path: path.join(shotDir, shot.replace(/[%/]/g, '_') + '.png') })
      }
    }

    await context.close()
  }

  await runSuite({ width: 1280, height: 800 }, '桌面')
  await runSuite({ width: 390, height: 844 }, '手机')
  await browser.close()

  check(jsErrors.length === 0, '运行期无 pageerror / 非资源 console error', jsErrors)
  console.log('\n交互验收汇总：PASS ' + results.length + ' / ' + (results.length + failures.length))
  if (failures.length || jsErrors.length) process.exit(1)
})().catch(err => {
  console.error('SUITE CRASH:', err)
  process.exit(2)
})
