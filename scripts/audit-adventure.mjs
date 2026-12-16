/**
 * 青大模拟器 · 内容与数值审计
 * 用法：node scripts/audit-adventure.mjs [--strict]
 *
 * 检查项：
 * 1. 假期事件季节标注（寒假不得出现暑假事件）
 * 2. 体力文案与效果符号矛盾
 * 3. 纯负面选项
 * 4. 大额扣款是否有存款保护
 * 5. 选项支配关系
 * 6. 事件影响力过弱
 * 7. 57 个结局是否都有 AI 总结
 * 8. 两项以上收益且无任何代价的「白给」选项（机制层旅游 / 车费 / 报名费 / 练车除外）
 */
import { build } from 'esbuild'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const strict = process.argv.includes('--strict')
const outdir = mkdtempSync(join(tmpdir(), 'qdu-adventure-audit-'))
const entryEvents = resolve(root, 'src/data/adventureEvents.js')
const entryMonths = resolve(root, 'src/data/adventureMonths.js')
const entryEndings = resolve(root, 'src/data/adventureDetailEndings.js')

async function bundle(entry, name) {
  const outfile = join(outdir, name)
  await build({ entryPoints: [entry], bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'error' })
  return import(pathToFileURL(outfile).href)
}

const eventsMod = await bundle(entryEvents, 'events.mjs')
const monthsMod = await bundle(entryMonths, 'months.mjs')
const endingsMod = await bundle(entryEndings, 'endings.mjs')

const byId = new Map()
for (const e of Object.values(eventsMod.DETAIL_FIXED_EVENTS)) byId.set(e.id, e)
for (const e of eventsMod.DETAIL_RANDOM_POOL) byId.set(e.id, e)
for (const e of eventsMod.DETAIL_VACATION_POOL) byId.set(e.id, e)
for (const e of monthsMod.DETAIL_LICENSE_EVENTS) byId.set(e.id, e)

const events = [...byId.values()]
const choices = []
for (const e of events) for (const c of e.choices || []) choices.push({ e, c })

const issues = { critical: [], warn: [] }
const add = (level, msg) => issues[level].push(msg)

// 1. 季节
const SUMMER_WORDS = /暑假|暑期|夏天|夏日|盛夏/
const WINTER_WORDS = /寒假|春运|过年|春节|除夕|年夜饭|鞭炮|压岁钱/
for (const e of eventsMod.DETAIL_VACATION_POOL) {
  const text = `${e.title} ${e.text}`
  const hasSummer = SUMMER_WORDS.test(text)
  const hasWinter = WINTER_WORDS.test(text)
  if (hasSummer && e.season !== 'summer') add('critical', `季节缺失：${e.id}《${e.title}》正文是暑假，但 season=${e.season || '未标注'}`)
  if (hasWinter && e.season !== 'winter') add('critical', `季节缺失：${e.id}《${e.title}》正文是寒假，但 season=${e.season || '未标注'}`)
  if (e.season && !['winter', 'summer'].includes(e.season)) add('warn', `season 值异常：${e.id} ${e.season}`)
}

// 2. 体力语义
const DRAIN = /熬夜|通宵|刷夜|硬座|军训|体测|夜班|流水线|发传单|布场|收场|搬道具|彩排|排练|暴走|穷游|大扫除|搬家|爬|跑|赶路/
const REST = /休息|睡觉|躺|补觉|养生|健身|锻炼|吃好|散步|游泳|放松|睡到自然醒/
for (const { e, c } of choices) {
  const body = Number(c.e?.body || 0)
  const text = `${c.t} ${c.note || ''}`
  if (DRAIN.test(text) && body >= 4) add('warn', `体力可疑：${e.id}「${c.t}」body=${body}（文案像消耗）`)
  if (REST.test(text) && body <= -4) add('warn', `体力可疑：${e.id}「${c.t}」body=${body}（文案像恢复）`)
}

// 3. 纯负面 / 4. 高额扣款
const isErrorPath = (c) => Boolean(c.badEnd) || /^(give_up|burnout|failed_course|skip_grad|procrastinator|dropout|cheat|scam|fish|pen_buy)/.test(String(c.f || ''))
for (const { e, c } of choices) {
  const attrs = Object.entries(c.e || {}).filter(([k]) => k !== 'anxiety' && k !== 'money')
  const noPos = attrs.length > 0 && attrs.every(([, v]) => Number(v) <= 0)
  const noBonus = !c.comp && !c.vol && !c.research && !c.badEnd
  if (noPos && Number(c.e?.anxiety || 0) >= 0 && Number(c.money || 0) <= 0 && noBonus && !isErrorPath(c)) {
    add('warn', `纯负面选项：${e.id}「${c.t}」${JSON.stringify(c.e)}`)
  }
  const money = Number(c.money || 0)
  if (money <= -800 && !c.needMoney && !c.allowNegative && !e.req?.moneyMin) {
    add('critical', `大额扣款无保护：${e.id}「${c.t}」money=${money}`)
  }
}

// 5. 支配关系（同事件内钱与属性全面不劣）
// 含 research/comp/vol/badEnd 的选项不参与，避免把剧情分支误判为数值支配。
const POS = ['study', 'social', 'body', 'mind', 'skill', 'experience', 'research', 'comp', 'vol']
const vec = (c) => {
  const v = { money: Number(c.money || 0) }
  for (const k of POS) v[k] = Number(c.e?.[k] || 0)
  v.anxiety = -Number(c.e?.anxiety || 0) // 焦虑越低越好
  return v
}
for (const e of events) {
  const cs = (e.choices || []).filter((c) => !c.badEnd && !c.research && !c.comp && !c.vol)
  for (let i = 0; i < cs.length; i++) {
    for (let j = 0; j < cs.length; j++) {
      if (i === j) continue
      const a = cs[i], b = cs[j]
      if (isErrorPath(b)) continue
      const va = vec(a), vb = vec(b)
      let allGe = true, anyGt = false
      for (const k of Object.keys(va)) {
        if (va[k] < vb[k]) { allGe = false; break }
        if (va[k] > vb[k]) anyGt = true
      }
      if (allGe && anyGt) {
        add('warn', `选项支配：${e.id}「${a.t}」全面优于「${b.t}」`)
        break
      }
    }
  }
}

// 6. 影响力
for (const e of events) {
  const cs = e.choices || []
  if (cs.length < 2) continue
  const avg = cs.reduce((n, c) => n + Object.values(c.e || {}).reduce((a, v) => a + Math.abs(Number(v) || 0), 0), 0) / cs.length
  if (avg < 3) add('warn', `影响力偏弱：${e.id}《${e.title}》平均属性绝对值 ${avg.toFixed(1)}`)
}

// 7. AI 总结
for (const e of endingsMod.DETAIL_ENDINGS) {
  const text = String(e.ai || '').trim()
  if (text.length < 40) add('critical', `AI 总结缺失/过短：${e.id} ${e.title}（${text.length} 字）`)
  if (text.length > 220) add('warn', `AI 总结过长：${e.id} ${text.length} 字`)
}

// 8. 多属性只涨不跌：两项及以上收益且没有任何代价，选择就失去取舍
//    travelPicker（旅游门票 + 体力）、homeTrip（往返车费）、cetPack（报名费）、
//    licenseBatch > 0（练车消耗）属于机制层的确定代价，数据层不重复计。
const BEN = ['study', 'social', 'body', 'mind', 'skill', 'experience']
for (const { e, c } of choices) {
  if (isErrorPath(c) || c.badEnd) continue
  if (c.research || c.comp || c.vol) continue
  if (c.travelPicker || c.homeTrip || c.cetPack) continue
  if (Number(c.licenseBatch) > 0) continue
  let benefit = 0
  let cost = 0
  for (const k of BEN) {
    const v = Number(c.e?.[k] || 0)
    if (v > 0) benefit += 1
    else if (v < 0) cost += 1
  }
  const anx = Number(c.e?.anxiety || 0)
  if (anx < 0) benefit += 1
  else if (anx > 0) cost += 1
  const money = Number(c.money || 0)
  if (money < 0) cost += 1
  else if (money > 0) benefit += 1
  if (benefit >= 2 && cost === 0) add('warn', `多属性只涨不跌：${e.id}「${c.t}」${JSON.stringify(c.e)}${money ? ' money=' + money : ''}`)
}

const total = issues.critical.length + issues.warn.length
console.log(`\n青大模拟器审计：${events.length} 个事件，${choices.length} 个选项，${endingsMod.DETAIL_ENDINGS.length} 个结局`)
console.log(`严重 ${issues.critical.length} 项 / 建议 ${issues.warn.length} 项\n`)
if (issues.critical.length) {
  console.log('== 严重问题 ==')
  for (const m of issues.critical) console.log('-', m)
}
if (issues.warn.length) {
  console.log('\n== 建议检查 ==')
  for (const m of issues.warn.slice(0, 200)) console.log('-', m)
  if (issues.warn.length > 40) console.log(`……另有 ${issues.warn.length - 40} 条，建议逐项复核。`)
}
if (!total) console.log('全部通过。')
rmSync(outdir, { recursive: true, force: true })
if (strict && issues.critical.length) process.exit(1)
