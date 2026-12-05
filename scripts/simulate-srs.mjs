#!/usr/bin/env node
// FSRS 30 天模拟：从内容构建产物读取卡量，每天按到期队列复习一次。
// 用于验证 M3 的三件事：同卡同日不重复到期、Good 间隔不回退、评分次数可复现。
import { readFileSync } from 'node:fs'
import { fsrs, createEmptyCard, Rating } from 'ts-fsrs'

const engine = fsrs({
  request_retention: 0.9,
  maximum_interval: 60,
  enable_fuzz: false,
  enable_short_term: false,
  learning_steps: [],
  relearning_steps: []
})

const DAYS = 30
const bundle = JSON.parse(readFileSync(new URL('../data/content.bundle.json', import.meta.url), 'utf8'))
const COUNT = bundle.cards.length
if (!Number.isInteger(COUNT) || COUNT < 1) throw new Error('content.bundle.json 没有可用卡片')
const ratings = [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy]
const cards = Array.from({ length: COUNT }, (_, i) => ({
  id: i,
  card: createEmptyCard(new Date('2026-12-01T08:00:00+08:00')),
  lastGoodDay: -1,
  maxGoodInterval: 0
}))

let reviews = 0
let again = 0
const start = new Date('2026-12-01T08:00:00+08:00')

for (let day = 0; day < DAYS; day++) {
  const now = new Date(start.getTime() + day * 86400000)
  for (const item of cards) {
    const due = item.card.due.getTime()
    // 当天 08:00 到期才复习；同一天只进入队列一次
    if (due > now.getTime()) continue
    const rating = day < 3 ? Rating.Good : ratings[(day + item.id) % ratings.length]
    const next = engine.repeat(item.card, now)[rating].card
    reviews++
    if (rating === Rating.Again) again++

    if (rating === Rating.Good) {
      if (item.maxGoodInterval > 0 && next.scheduled_days < item.maxGoodInterval) {
        throw new Error(`Good 间隔回退：卡 ${item.id} 第 ${day + 1} 天，${item.maxGoodInterval} → ${next.scheduled_days}`)
      }
      item.maxGoodInterval = Math.max(item.maxGoodInterval, next.scheduled_days)
    } else if (rating === Rating.Again) {
      item.maxGoodInterval = 0
    }

    if (next.due.getTime() <= now.getTime()) {
      throw new Error(`同卡同日重复到期：卡 ${item.id} 第 ${day + 1} 天，due=${next.due.toISOString()}`)
    }
    item.card = next
  }
}

const mature = cards.filter((c) => c.card.state === 2 && c.card.scheduled_days >= 21).length
const avgInterval = cards.reduce((n, c) => n + c.card.scheduled_days, 0) / COUNT
console.log(`FSRS 模拟通过：${COUNT} 卡 / ${DAYS} 天 / ${reviews} 次评分`)
console.log(`Again ${again} 次（${(again / reviews * 100).toFixed(1)}%），成熟卡 ${mature}，平均间隔 ${avgInterval.toFixed(1)} 天`)
