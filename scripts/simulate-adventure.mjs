/**
 * 青大模拟器 · 全流程模拟与不变量检查
 * 用法：node scripts/simulate-adventure.mjs [--quick]
 *
 * 以数据层引擎模拟多专业 / 多年级 / 多路线从大一到大四（临床大五）的完整流程，并核对：
 * - 一次性事件（含快讯 / 假期 / 时代 / 校园事件）同一存档不重复；
 * - 结局与锁定路线 / 推免 / 考研 / 考公 / 签约结果一致；
 * - 经济与属性数值（满值率、赤字率、事件数量分布）；
 * - 怀旧时间线（2019 级大一下居家网课、2022 年 5 月封校→解封顺序）；
 * - 大四（临床大五）没有暑假、毕业抽票 / 毕业照进入流程；
 * - 四六级报名→查分→刷分、驾照报名只扣一次、补考、推免 / 考研 / 考公链路；
 * - 社交月必然触发聚餐与刮刮乐；居家学期不混入到校事件。
 */
import { build } from 'esbuild'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.cwd()
const quick = process.argv.includes('--quick')
const outdir = mkdtempSync(join(tmpdir(), 'qdu-adventure-sim-'))

async function bundle(entry, name) {
  const outfile = join(outdir, name)
  await build({ entryPoints: [resolve(root, entry)], bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'error' })
  return import(pathToFileURL(outfile).href)
}

const [ev, mo, en, ca, su, tr, mj] = await Promise.all([
  bundle('src/data/adventureEvents.js', 'events.mjs'),
  bundle('src/data/adventureMonths.js', 'months.mjs'),
  bundle('src/data/adventureDetailEndings.js', 'endings.mjs'),
  bundle('src/data/adventureCareer.js', 'career.mjs'),
  bundle('src/data/adventureStartup.js', 'startup.mjs'),
  bundle('src/data/adventureTravelSpots.js', 'travel.mjs'),
  bundle('src/data/adventureMajors.js', 'majors.mjs')
])

/* ---------------- 与 DetailGame 对齐的数值引擎 ---------------- */
const clamp = (n, a, b) => Math.max(a, Math.min(b, n))
const ATTR_KEYS = ['study', 'social', 'body', 'mind', 'skill', 'experience', 'anxiety']
const ROUTE_FLAGS = ['route_baoyan', 'route_kaoyan_self', 'route_kaoyan_out', 'route_job', 'route_chill', 'give_up']
const ROUTE_FLAG_MAP = { baoyan: 'route_baoyan', kaoyan_self: 'route_kaoyan_self', kaoyan_out: 'route_kaoyan_out', job: 'route_job', chill: 'route_chill', give_up: 'give_up' }

function effectStep(k, raw, before) {
  const n = Number(raw) || 0
  if (!n) return 0
  if (k === 'anxiety') return Math.round(n)
  if (n > 0) {
    const factor = before >= 85 ? 0.25 : before >= 70 ? 0.5 : before >= 55 ? 0.75 : 1
    const rawStep = n * factor
    return before >= 85 ? Math.floor(rawStep) : Math.round(rawStep)
  }
  return -Math.max(1, Math.round(Math.abs(n)))
}
function applyEffects(s, eff) {
  const delta = {}
  let research = 0
  for (const k of Object.keys(eff || {})) {
    if (k === 'money') continue
    if (k === 'research') { research += Math.round(Number(eff[k]) || 0); continue }
    if (!(k in s.attrs)) continue
    const before = s.attrs[k]
    const step = effectStep(k, eff[k], before)
    s.attrs[k] = clamp(before + step, 0, 100)
    delta[k] = (delta[k] || 0) + (s.attrs[k] - before)
  }
  if (research) s.research = clamp(s.research + research, 0, 100)
  return { delta, research }
}
function addFlag(s, f) { if (f && !s.flags.includes(f)) s.flags.push(f) }
function setRoute(s, route) {
  s.route = route
  s.flags = s.flags.filter((f) => !ROUTE_FLAGS.includes(f))
  if (ROUTE_FLAG_MAP[route]) s.flags.push(ROUTE_FLAG_MAP[route])
}
function shiftAttr(s, k, v) { s.attrs[k] = clamp((Number(s.attrs[k]) || 0) + v, 0, 100) }

/* ---------------- 默认状态 ---------------- */
const defaultCet = () => ({ cet4: 0, cet6: 0, cet4PassStage: 0, cet6PassStage: 0, attempts: 0, signupStage: 0, pending: [], lastReveal: null })
const defaultGrad = () => ({ active: false, stage: 'draw', ticket: '', result: '', title: '', detail: '', risk: false, drawDone: false, drawJoin: false, won: null, followDone: false, follow: '' })

function newState({ year, majorId, route, loan, hometown = 'qingdao', tier = 'normal' }) {
  const major = mj.majorById(majorId)
  const attrs = { study: 40, social: 40, body: 40, mind: 50, skill: 40, experience: 10, anxiety: 20 }
  for (const k of Object.keys(major?.bonus || {})) attrs[k] = clamp(attrs[k] + major.bonus[k], 0, 100)
  return {
    version: 3, phase: 'budget', majorId, year, gender: 'male', stage: 1, month: 1, absMonth: 1,
    attrs, money: su.OPENING_CASH, research: 0, flags: [], seen: [], log: [], ledger: [],
    monthSettledFor: null, budgetNote: '', restNote: '', monthSettleNotes: [],
    queue: [], currentIndex: 0, resultNote: '', pending: null, quiz: null,
    hometown, route: '', dormPlan: 'normal', dormMood: 70, familyScore: 60, gradPhoto: null,
    romance: { met: false, level: 0, stage: 0, note: '' },
    takeoutVigilance: 0, lastBudget: '', cookMonths: 0, cookSaved: 0,
    cet: defaultCet(), cetPicker: null, travelSpots: [], travelPick: null,
    lotteryBuys: 0, lotteryWins: 0, lotteryBest: 0, partyCount: 0, lotteryPointer: 0,
    endingId: '', graduation: defaultGrad(), extendedRoute: '', extendedStage: 0, extendedLog: [],
    license: { step: 0, passed: false, fails: 0, enrolled: false, fundedBy: '' },
    loan: !!loan, loanDebt: 0, allowanceTier: tier,
    startup: { step: 'done' }, completedStartup: true,
    comprehensive: 40, volunteerHours: 0, scholarships: [], termScholarship: null, yearScholarship: null,
    scholarshipReason: '', yearScholarshipReason: '', termExam: null, compBreakdown: null, compHistory: [], lastVolunteer: 0,
    rewardsSettled: false, dormCookMonths: 0, dormRaids: 0,
    makeupPending: [], unresolvedFailed: 0, retakeCount: 0, termFailed: 0, examNoise: 0, attendance: 75,
    baoyan: { done: false, qualified: false, target: '', tier: '', reasons: [], score: 0, fallbackDone: false, fallback: '' },
    kaoyan: { examTaken: false, scoreReady: false, result: null, retestDone: false, admitted: false, adjusted: false, adjustDone: false, quit: false, second: false, retest: null, fallback: '', adjustNote: '' },
    civil: { done: false, mode: '', passed: false, skipped: false, chance: 0, note: '' },
    job: { offer: false, company: '', source: '', salary: 0 },
    started: true, modUsed: false, _targetRoute: route
  }
}

/* ---------------- 预算 / 月份 / 学期 ---------------- */
const budgetExtra = (s) => {
  const meta = mo.monthMeta(s)
  const loanMonth = Number(s.stage) % 2 === 1 && Number(s.month) === 1 && !meta.isVacation && !meta.isFinalTerm
  const loan = !!s.loan && loanMonth
  return {
    startup: mo.startupBonusFor(s),
    loanIn: loan ? mo.ECONOMY.loanPerYear : 0,
    tuition: loan ? mo.ECONOMY.tuition : 0,
    dorm: loan ? mo.ECONOMY.dormFee : 0
  }
}

function planNet(s, plan) {
  const b = budgetExtra(s)
  return mo.allowanceFor(s) + b.startup + b.loanIn + (Number(plan.income) || 0) + (Number(plan.saving) || 0)
    - b.tuition - b.dorm - mo.fixedCostFor(s) - (Number(plan.cost) || 0)
}

function chooseBudget(s) {
  const plans = mo.budgetPlansFor(s)
  const prefOrder = ['balanced', 'social', 'fitness', 'study', 'takeout', 'home_regular', 'home_help', 'parttime', 'home_slack', 'home', 'thrifty']
  const socialDue = s.lastBudget !== 'social' && !mo.monthMeta(s).isVacation && s.absMonth % 5 === 3
  const ordered = plans.slice().sort((a, b2) => {
    const score = (p) => {
      let v = prefOrder.indexOf(p.id)
      if (v < 0) v = 50
      if (p.id === 'social' && !socialDue) v += 30
      if (p.id === 'social' && socialDue) v -= 30
      if (p.id === 'home_regular' && s.stage === 2 && s.year === 2019) v -= 30
      return v
    }
    return score(a) - score(b2)
  })
  let plan = ordered.find((p) => (Number(s.money) || 0) + planNet(s, p) >= 0)
  if (!plan) plan = plans.reduce((best, p) => (planNet(s, p) > planNet(s, best) ? p : best), plans[0])
  const b = budgetExtra(s)
  const allowance = mo.allowanceFor(s), fixed = mo.fixedCostFor(s)
  const income = Number(plan.income) || 0, saving = Number(plan.saving) || 0
  const spend = Math.max(0, (Number(plan.cost) || 0) - saving)
  const net = allowance + b.startup + b.loanIn + income - b.tuition - b.dorm - fixed - spend
  s.money = Math.max(0, s.money + net)
  if (b.loanIn) s.loanDebt += mo.ECONOMY.loanPerYear
  const { delta, research } = applyEffects(s, plan.e || {})
  addFlag(s, plan.f)
  s.ledger.push({ stage: s.stage, month: s.month, planId: plan.id, title: plan.title, emoji: plan.emoji, allowance, startup: b.startup, loanIn: b.loanIn, tuition: b.tuition, dorm: b.dorm, fixed, income, spend, misc: 0, net, delta, research, note: plan.note })
  s.lastBudget = plan.id
  return plan
}

function settleMonthEnd(s) {
  const key = s.stage * 100 + s.month
  if (s.monthSettledFor === key) return
  const money = Number(s.money) || 0
  if (money < 800) { shiftAttr(s, 'anxiety', 3); shiftAttr(s, 'mind', -1) }
  else if (money >= 12000) {
    shiftAttr(s, 'anxiety', -2)
    const cut = Math.min(100, Math.max(0, Math.floor(money)))
    if (cut > 0) {
      s.money = Math.max(0, s.money - cut)
      const l = s.ledger.find((x) => x.stage === s.stage && x.month === s.month)
      if (l) { l.misc = (Number(l.misc) || 0) + cut; l.net = (Number(l.net) || 0) - cut }
    }
  } else if (money >= 6000) shiftAttr(s, 'anxiety', -1)
  for (const k of ['study', 'social', 'skill', 'experience', 'mind']) {
    const v = s.attrs[k]
    const d = (k === 'social' || k === 'mind')
      ? (v >= 75 ? -4 : v >= 65 ? -2 : v >= 55 ? -1 : 0)
      : (v >= 70 ? -2 : v >= 60 ? -1 : 0)
    if (d) s.attrs[k] = clamp(v + d, 0, 100)
  }
  if (!['fitness', 'home'].includes(s.lastBudget)) {
    const body = s.attrs.body
    const bd = body >= 70 ? -2 : body >= 60 ? -1 : 0
    if (bd) s.attrs.body = clamp(body + bd, 0, 100)
  }
  const anx = s.attrs.anxiety
  if (anx >= 80) s.attrs.mind = clamp(s.attrs.mind - 2, 0, 100)
  else if (anx >= 70) s.attrs.mind = clamp(s.attrs.mind - 1, 0, 100)
  s.monthSettledFor = key
}

function finishMonth(s, ctx) {
  settleMonthEnd(s)
  const meta = mo.monthMeta(s)
  if (s.month < meta.maxMonth) {
    s.month += 1
    s.absMonth = (s.stage - 1) * mo.MONTHS_PER_TERM + s.month
    return 'next-month'
  }
  if (!s.rewardsSettled) { settleSemesterRewards(s, ctx); s.rewardsSettled = true }
  return 'review'
}

function settleSemesterRewards(s, ctx) {
  const stage = s.stage
  const noise = Math.round((Math.random() * 2 - 1) * 6)
  s.examNoise = noise
  const exam = mo.examScoreFor(s)
  const rank = mo.examRankFor(exam)
  const failedCourses = exam < 60 ? (exam < 50 ? 2 : 1) : 0
  const gpa = exam >= 60 ? Math.max(0, Math.min(5, (exam - 50) / 10)) : 0
  s.termFailed = failedCourses
  s.termExam = { score: exam, gpa: gpa.toFixed(1), rank: rank.label, note: rank.note, noise, failedCourses }
  ctx.termScores.push(exam)
  ctx.monthlyExamAudit(exam)
  if (failedCourses > 0) {
    addFlag(s, 'failed_course')
    s.unresolvedFailed += failedCourses
    const names = ['专业基础课', '专业必修课']
    for (let i = 0; i < failedCourses; i++) {
      s.makeupPending.push({ id: 'mk_' + stage + '_' + i + '_' + Math.floor(Math.random() * 1e6), name: names[i], dueStage: stage + 1, term: stage, passed: false, done: false })
    }
  }
  const checkVolunteer = stage % 2 === 0
  const comp = mo.semesterCompAfter(s, checkVolunteer, exam)
  s.compBreakdown = mo.compBreakdown(s, checkVolunteer, exam)
  if (ctx.route === 'baoyan') ctx.diag.compSamples.push({ stage, comp, ...s.compBreakdown })
  s.comprehensive = comp
  s.compHistory = (Array.isArray(s.compHistory) ? s.compHistory : []).concat([comp])
  s.lastVolunteer = Number(s.volunteerHours) || 0
  let term = null
  if (failedCourses === 0) term = mo.TERM_SCHOLARSHIPS.find((x) => exam >= x.minScore && comp >= x.minComp) || null
  s.termScholarship = term ? { id: term.id, name: term.name, amount: term.amount } : null
  if (term) {
    s.money += term.amount
    s.scholarships.push({ stage, kind: '学期', id: term.id, amount: term.amount })
    ctx.counters.termScholarships += 1
  }
  let year = null
  if (stage % 2 === 0) {
    const national = mo.YEAR_SCHOLARSHIPS.find((x) => x.id === 'national')
    const inspire = mo.YEAR_SCHOLARSHIPS.find((x) => x.id === 'inspire')
    const grant = mo.YEAR_SCHOLARSHIPS.find((x) => x.id === 'grant')
    const unresolved = s.unresolvedFailed
    if (s.loan) {
      if (exam >= national.minScore && comp >= national.minComp && failedCourses === 0 && unresolved === 0) year = national
      else if (exam >= inspire.minScore && comp >= inspire.minComp && unresolved === 0) year = inspire
      else year = grant
    } else if (exam >= national.minScore && comp >= national.minComp && failedCourses === 0 && unresolved === 0) year = national
    s.volunteerHours = 0
  }
  s.yearScholarship = year ? { id: year.id, name: year.name, amount: year.amount } : null
  if (year) {
    s.money += year.amount
    s.scholarships.push({ stage, kind: '学年', id: year.id, amount: year.amount })
    ctx.counters.yearScholarships += 1
  }
}

function finishSemester(s, ctx) {
  const attrs = s.attrs
  const totalStages = mj.totalStagesFor(s.majorId)
  const lastStage = s.stage >= totalStages
  if (!lastStage && attrs.anxiety >= 85 && attrs.mind < 30) {
    if (s.stage === 1) { s.endingId = 'end_suspension'; return 'ended' }
    attrs.mind = clamp(attrs.mind - 8, 0, 100)
    attrs.anxiety = clamp(attrs.anxiety - 18, 0, 100)
    s.comprehensive = clamp(s.comprehensive - 3, 0, 100)
    addFlag(s, 'forced_rest')
  }
  if (lastStage) {
    if (attrs.anxiety >= 80) attrs.mind = clamp(attrs.mind - 6, 0, 100)
    s.endingId = en.resolveDetailEnding(s)
    return 'ended'
  }
  if (attrs.mind >= 72 && attrs.anxiety > 0) attrs.anxiety = clamp(attrs.anxiety - 4, 0, 100)
  if (attrs.anxiety >= 80) {
    attrs.mind = clamp(attrs.mind - 6, 0, 100)
    attrs.anxiety = clamp(attrs.anxiety - 8, 0, 100)
  }
  s.stage += 1
  s.month = 1
  s.absMonth = (s.stage - 1) * mo.MONTHS_PER_TERM + 1
  s.termFailed = 0
  s.termExam = null
  s.compBreakdown = null
  s.termScholarship = null
  s.yearScholarship = null
  s.rewardsSettled = false
  return 'next-stage'
}

/* ---------------- 选项阻塞 / 评分 / 结算 ---------------- */
function gradHasTicket(s) { const g = s.graduation || {}; return !!(g.drawJoin && g.won) }
function isLockdownState(s) {
  if (!s.year) return false
  const cd = ev.calendarDateOf(s)
  if (cd.year !== 2022 || cd.month < 3 || cd.month > 5) return false
  return !(s.seen || []).includes('covid_2022_unlock')
}
function blockedReason(s, c) {
  if (isLockdownState(s) && (c.homeTrip || c.travelPicker)) return 'lockdown'
  if (c.cookPlan && !s.flags.includes('cook_device')) return 'no-cook'
  if (c.cetPack) {
    if (Array.isArray(c.cetPack) && c.cetPack.includes('cet6')) {
      if (!ca.cetPassed(s.cet?.cet4)) return 'cet6-locked4'
      if (ca.cet6Locked(s)) return 'cet6-locked'
    }
    if (Number(s.cet?.signupStage) === Number(s.stage)) return 'cet-signed'
  }
  if (c.licenseBatch != null && Number(c.licenseBatch) > 0) {
    const maxB = mo.licenseMaxBatch(s)
    if (Number(s.month) === 5 && Number(c.licenseBatch) > maxB) return 'license-max'
  }
  if (c.gradFollow) {
    const hasTicket = gradHasTicket(s)
    if (['attend', 'gift', 'sell'].includes(c.gradFollow) && !hasTicket) return 'no-ticket'
    if (c.gradFollow === 'buy' && hasTicket) return 'has-ticket'
    if (c.gradFollow === 'friend' && hasTicket) return 'has-ticket'
    if (c.gradFollow === 'buy' && s.money < 350) return 'poor'
  }
  const need = Number(c.needMoney || 0)
  if (need > 0 && s.money < need) return 'needMoney'
  const m = Number(c.money || 0)
  if (m < 0 && s.money + m < 0) return 'poor'
  return ''
}

const ROUTE_WEIGHTS = {
  baoyan: { study: 2.2, research: 2.0, social: 0.7, skill: 0.7, body: 0.4, mind: 0.6, experience: 0.3, anxiety: -0.8 },
  kaoyan_self: { study: 2.2, research: 1.1, social: 0.3, skill: 0.3, body: 0.4, mind: 0.6, experience: 0.2, anxiety: -0.8 },
  kaoyan_out: { study: 2.2, research: 1.1, social: 0.3, skill: 0.3, body: 0.4, mind: 0.6, experience: 0.2, anxiety: -0.8 },
  job: { study: 0.9, research: 0.4, social: 1.3, skill: 2.0, body: 0.6, mind: 0.7, experience: 1.0, anxiety: -0.6 },
  chill: { study: 0.1, research: 0, social: 1.0, skill: 0.6, body: 1.2, mind: 1.8, experience: 0.9, anxiety: -1.6 },
  give_up: { study: -0.3, research: 0, social: 0.5, skill: 0.3, body: 0.8, mind: 1.0, experience: 0.5, anxiety: -0.5 }
}

function choiceScore(s, e, c, ctx) {
  const route = s.route || ctx.route
  const w = ROUTE_WEIGHTS[route] || ROUTE_WEIGHTS.job
  let score = 0
  for (const k of Object.keys(c.e || {})) {
    if (!(k in w)) continue
    const v = effectStep(k, c.e[k], s.attrs[k])
    score += v * w[k]
  }
  if (c.research) score += c.research * 0.5 * 0.6
  if (c.money) score += (c.money > 0 ? 1 : 0.4) * Math.sqrt(Math.abs(c.money)) * 0.08
  if (c.comp) score += c.comp * 0.15
  if (c.vol) score += c.vol * (route === 'baoyan' ? 1.2 : 0.15)
  if (route === 'baoyan') {
    if (c.research) score += c.research * 0.4
    if (['competition', 'paper_revision', 'paper_writer', 'paper_lower', 'thesis_good', 'comp_review_full'].includes(c.f)) score += 14
  }
  if (c.cetPack) {
    const packs = c.cetPack || []
    const ok4 = ca.cetPassed(s.cet.cet4)
    if (packs.length > 1) {
      const ok = ok4 && !ca.cetPassed(s.cet.cet6) && !ca.cet6Locked(s)
      // 双报是有体力/焦虑代价的选择，模拟器只在约 20% 的局面选择双报，保证路径被覆盖又不拖垮体质
      score += ok ? (Math.random() < 0.2 ? 14 : -20) : -20
    } else {
      const want4 = !ok4 && packs.includes('cet4')
      const want6 = ok4 && !ca.cetPassed(s.cet.cet6) && packs.includes('cet6')
      score += (want4 || want6) ? 12 : -20
    }
  }
  if (c.cetReveal) score += 8
  if (c.route) score += (c.route === route) ? 80 : -200
  if (c.licenseStart) score += 6
  if (c.licenseBatch != null) {
    if (s.license?.passed) score -= 10
    else score += (c.licenseBatch === 0 ? 2 : 4 + Number(c.licenseBatch) * 0.5)
  }
  if (c.makeupPlan) score += 12 + (c.makeupPlan === 'serious' ? 3 : c.makeupPlan === 'teacher' ? 2 : -2)
  if (c.baoyanTarget) score += 15
  if (c.baoyanFallback) score += 15 + (route.startsWith('kaoyan') && c.baoyanFallback === 'kaoyan' ? 12 : 0) + (route === 'job' && c.baoyanFallback === 'job' ? 12 : 0)
  if (c.kaoyanExamStart) score += route.startsWith('kaoyan') ? 30 : -5
  if (c.kaoyanQuit) score -= 50
  if (c.kaoyanReveal) score += 20
  if (c.kaoyanRetest) score += 20
  if (c.kaoyanAdjust) {
    score += 15
    if (c.kaoyanAdjust === 'adjust') score += 4
    else if (c.kaoyanAdjust === 'spring') score += 3
    else if (c.kaoyanAdjust === 'second') score += 2
    if (c.kaoyanAdjust === 'second' && route === 'chill') score -= 5
    // 调剂 / 春招 / 二战三条后续在人口中各占一部分，加随机扰动保证都能被覆盖
    score += Math.random() * 16
  }
  if (c.civilMode) score += 15 + (c.civilMode === 'home' ? 2 : c.civilMode === 'qingdao' ? (route === 'job' ? 1 : -2) : 0)
  if (c.gradDraw) score += 15
  if (c.gradFollow) score += 12 + ((c.gradFollow === 'attend' && gradHasTicket(s)) ? 5 : 0)
  if (c.travelPicker) score += 8
  if (c.quiz || c.interview) score += route === 'job' ? 6 : 2
  if (c.badEnd) score -= 1000
  if (c.f === 'civil_track') score += route === 'job' ? 13 : 4
  if (c.f === 'intern_bigco' && route === 'job') score += 5
  if (c.f === 'bigco_offer' && route === 'job') score += 6
  if ((c.f === 'prep_baoyan' || c.f === 'prep_kaoyan' || c.f === 'prep_job') && route === 'baoyan' && c.f === 'prep_baoyan') score += 5
  if (c.f === 'prep_kaoyan' && route.startsWith('kaoyan')) score += 5
  if (c.f === 'prep_job' && route === 'job') score += 5
  if (c.f === 'failed_course' || c.f === 'skip_grad') score -= 8
  return score + Math.random() * 0.8
}

function pickTravelSpot(s) {
  const list = tr.drawTravelSpots(s.travelSpots)
  // 优先没去过的、可负担的、高等级的（drawTravelSpots 已按未去在前 S→A→B→C 排序）
  const owned = new Set(s.travelSpots)
  const fresh = list.filter((sp) => !owned.has(sp.id) && s.money >= sp.cost)
  if (fresh.length) return { spot: fresh[0], revisit: false }
  const revisit = list.find((sp) => s.money >= sp.cost)
  return revisit ? { spot: revisit, revisit: true } : null
}

function chooseForEvent(s, e, ctx) {
  let best = null
  for (let i = 0; i < (e.choices || []).length; i++) {
    const c = e.choices[i]
    if (c.badEnd) continue
    if (c.route && c.route !== (s.route || ctx.route)) continue
    if (blockedReason(s, c)) continue
    if (c.cetPack) {
      const packs = c.cetPack || []
      if (packs.length > 0) {
        if (packs.length === 2) {
          if (!ca.cetPassed(s.cet.cet4) || ca.cetPassed(s.cet.cet6) || ca.cet6Locked(s)) continue
        } else {
          if (packs[0] === 'cet4' && ca.cetPassed(s.cet.cet4)) continue
          if (packs[0] === 'cet6' && (!ca.cetPassed(s.cet.cet4) || ca.cetPassed(s.cet.cet6))) continue
        }
      }
    }
    let spotPick = null
    if (c.travelPicker) {
      spotPick = pickTravelSpot(s)
      if (!spotPick) continue
    }
    const sc = choiceScore(s, e, c, ctx)
    if (!best || sc > best.sc) best = { c, i, sc, spotPick }
  }
  if (best) return best
  // 兜底：选第一个不被机制阻塞且不是 badEnd 的选项
  for (let i = 0; i < (e.choices || []).length; i++) {
    const c = e.choices[i]
    if (!c.badEnd) return { c, i, spotPick: c.travelPicker ? pickTravelSpot(s) : null }
  }
  return { c: (e.choices || [])[0], i: 0, spotPick: null }
}

function licenseBatchSim(s, batch, maxAllowed) {
  const lic = { step: 0, passed: false, fails: 0, enrolled: true, fundedBy: '', ...(s.license || {}) }
  const requested = Math.max(0, Number(batch) || 0)
  const remaining = Math.max(0, 4 - (Number(lic.step) || 0))
  const actual = Math.min(requested, remaining, maxAllowed || 4)
  if (!actual) { s.license = lic; return { actual: 0, passedCount: 0, flunk: 0, fee: 0 } }
  const a = s.attrs
  const p = clamp(0.72 + a.skill * 0.0025 + a.body * 0.002 + a.study * 0.0012 - a.anxiety * 0.003 + (lic.fundedBy === 'self' ? 0.02 : 0), 0.22, 0.95)
  let passedCount = 0, flunk = 0
  for (let i = 0; i < actual; i++) { if (Math.random() < p) passedCount++; else flunk++ }
  lic.step = Math.min(4, (Number(lic.step) || 0) + passedCount)
  lic.fails = (Number(lic.fails) || 0) + flunk
  if (flunk) {
    shiftAttr(s, 'anxiety', flunk * 3)
    if (flunk >= 2) shiftAttr(s, 'mind', -1)
  }
  if (lic.step >= 4) { lic.passed = true; lic.step = 4; addFlag(s, 'license_done') }
  s.license = lic
  const fee = flunk ? Math.min(flunk * 80, Math.max(0, s.money)) : 0
  return { actual, passedCount, flunk, fee }
}

function applyChoice(s, e, pick, ctx) {
  const idx = pick.i
  const baseC = e.choices[idx]
  let c = baseC
  let spot = null, revisit = false
  if (pick.spotPick) {
    spot = pick.spotPick.spot
    revisit = !!pick.spotPick.revisit
    const eff = revisit ? tr.revisitEffects(spot.e) : { ...(spot.e || {}) }
    c = { ...c, travelPicker: false, money: -Math.abs(Number(spot.cost) || 0), e: eff, note: spot.note, f: 'travel_' + spot.id }
  }
  if (c.homeTrip) {
    const paid = Math.round(ca.hometownFare(s.hometown) * 2 * (c.homeFareScale == null ? 1 : Number(c.homeFareScale)))
    c = { ...c, money: (Number(c.money) || 0) - paid }
  }
  if (c.nightRun === 'join' && ca.campusOf(s) === '金家岭') c = { ...c, money: (Number(c.money) || 0) - 20 }

  const { delta } = applyEffects(s, c.e || {})
  let totalMoney = Number(c.money) || 0
  const addRes = (Number(c.research) || 0) * 0.5
  if (addRes) s.research = clamp(s.research + Math.round(addRes), 0, 100)
  if (c.comp) s.comprehensive = clamp(s.comprehensive + Number(c.comp), 0, 100)
  if (c.vol) s.volunteerHours = (Number(s.volunteerHours) || 0) + Number(c.vol)
  addFlag(s, c.f)
  if (c.removeFlag) s.flags = s.flags.filter((x) => !(Array.isArray(c.removeFlag) ? c.removeFlag : [c.removeFlag]).includes(x))
  if (e.party) s.partyCount += 1
  if (e.lotteryEvent) s.lotteryPointer += 1
  if (c.dormPlan) s.dormPlan = c.dormPlan
  if (c.dormMood) s.dormMood = clamp(s.dormMood + Number(c.dormMood), 0, 100)
  if (c.family) s.familyScore = clamp(s.familyScore + Number(c.family), 0, 100)
  if (c.homeTrip) s.familyScore = clamp(s.familyScore + 3, 0, 100)
  if (c.takeoutVigilance) s.takeoutVigilance = Math.min(9, s.takeoutVigilance + Number(c.takeoutVigilance))
  if (c.romance) {
    const cur = s.romance || { met: false, level: 0, stage: 0, note: '' }
    const delta = Number(c.romance) || 0
    s.romance = {
      ...cur,
      met: cur.met || delta > 0,
      level: clamp((Number(cur.level) || 0) + delta, 0, 6),
      stage: s.stage,
      note: c.romanceNote || cur.note || ''
    }
    if (delta > 0) ctx.counters.romanceEvents += 1
    if (s.romance.met && !cur.met) ctx.counters.romanceMet += 1
  }
  if (c.gradPhoto) {
    s.gradPhoto = { choice: c.gradPhoto, stage: s.stage }
    if (s.romance?.met && Number(s.romance.level) >= 4) ctx.counters.romancePartner += 1
  }
  if (c.cookDevice) { if (s.cookMonths > 0) {} }
  if (c.cookConfiscate) { s.flags = s.flags.filter((x) => x !== 'cook_device'); addFlag(s, 'cook_caught') }
  if (c.nightRun === 'join') s.volunteerHours += 2
  if (c.route) setRoute(s, c.route)

  // 小游戏（家教试讲 / 专业面试）：按答对 3/4 估算；面试答对 ≥2 道拿到 offer（与 DetailGame 一致）
  if (c.quiz || c.interview) {
    const base = Number(c.money) || 0
    const isInterview = Boolean(c.interview)
    const rateFactor = isInterview ? 0.3 + 0.7 * 0.75 : 0.4 + 0.6 * 0.75
    const finalMoney = Math.round((base * rateFactor) / 10) * 10
    totalMoney = finalMoney
    if (isInterview) {
      shiftAttr(s, 'mind', 2); shiftAttr(s, 'anxiety', -1); shiftAttr(s, 'skill', 1); shiftAttr(s, 'experience', 2)
      s.job = {
        ...(s.job || {}),
        offer: true,
        company: s.job?.company || (s.majorId === 'clinical' ? '医院 / 医疗单位' : '秋招企业'),
        source: s.job?.source || '秋招面试'
      }
      ctx.counters.jobOffers += 1
    }
  }

  // 刮刮乐
  if (c.lottery) {
    const cost = Number(c.lottery) || 0
    const table = cost >= 50
      ? [{ p: 0.0005, prize: 50000 }, { p: 0.004, prize: 5000 }, { p: 0.35, prize: 50 }]
      : cost >= 20 ? [{ p: 0.0003, prize: 50000 }, { p: 0.012, prize: 500 }, { p: 0.30, prize: 20 }]
        : [{ p: 0.0002, prize: 50000 }, { p: 0.02, prize: 100 }, { p: 0.28, prize: 10 }]
    let prize = 0, roll = Math.random()
    for (const row of table) { if (roll < row.p) { prize = row.prize; break } roll -= row.p }
    s.lotteryBuys += 1
    if (prize > 0) { s.lotteryWins += 1; s.lotteryBest = Math.max(s.lotteryBest, prize); totalMoney += prize; shiftAttr(s, 'mind', prize >= 50000 ? 20 : prize >= 500 ? 8 : 3); shiftAttr(s, 'anxiety', prize >= 50000 ? -10 : -1) }
    else if (s.lotteryBuys <= 5) shiftAttr(s, 'mind', -2)
  }

  if (s.flags.includes('bigco_offer') && !s.job.offer) s.job = { ...s.job, offer: true, company: s.job.company || '大厂', source: s.job.source || '大厂转正' }

  if (c.licenseStart) {
    s.license = { ...(s.license || {}), enrolled: true, fundedBy: c.licenseStart }
  }
  if (c.licenseBatch != null) {
    const res = licenseBatchSim(s, c.licenseBatch, mo.licenseMaxBatch(s))
    totalMoney -= res.fee
    ctx.counters.licenseBatches += 1
    if (s.license.passed) ctx.counters.licenseDone += 1
  }

  if (c.makeupPlan) {
    const due = s.makeupPending.filter((x) => !x.done && Number(x.dueStage) <= s.stage)
    if (due.length) {
      const a = s.attrs
      const baseP = c.makeupPlan === 'serious' ? 0.84 : c.makeupPlan === 'teacher' ? 0.72 : 0.36
      const planBonus = c.makeupPlan === 'teacher' ? (a.social - 50) * 0.003 : 0
      const p = clamp(baseP + (a.study - 50) * 0.004 + (a.body - 50) * 0.002 + planBonus - Math.max(0, a.anxiety - 50) * 0.004, 0.08, 0.97)
      let passedCount = 0, failedCount = 0
      for (const x of s.makeupPending) {
        if (x.done || Number(x.dueStage) > s.stage) continue
        const pass = Math.random() < p
        x.done = true; x.passed = pass; x.makeupStage = s.stage
        if (pass) passedCount++; else failedCount++
      }
      if (passedCount) { s.unresolvedFailed = Math.max(0, s.unresolvedFailed - passedCount); addFlag(s, 'makeup_pass'); shiftAttr(s, 'mind', 2); shiftAttr(s, 'anxiety', -2) }
      if (failedCount) {
        addFlag(s, 'retake_course')
        s.retakeCount += failedCount
        const fee = Math.min(failedCount * 200, Math.max(0, s.money + 50))
        totalMoney -= fee
        shiftAttr(s, 'mind', -3); shiftAttr(s, 'anxiety', 4)
      }
      if (!failedCount) s.flags = s.flags.filter((x) => x !== 'failed_course')
      ctx.counters.makeups += 1
    }
  }

  if (c.baoyanTarget) {
    const evb = ca.evaluateBaoyan(s)
    let tier = c.baoyanTarget
    if (evb.qualified && tier === 'phd_self' && !mj.phdEligible(mj.majorById(s.majorId))) tier = 'self'
    s.baoyan = { done: true, qualified: evb.qualified, target: tier, tier: evb.qualified ? tier : '', reasons: evb.reasons || [], score: evb.score, fallbackDone: false, fallback: '' }
    ctx.diag.baoyan.push({ qualified: evb.qualified, reasons: evb.reasons || [], study: s.attrs.study, comp: s.comprehensive, research: s.research, score: evb.score })
    if (evb.qualified) { shiftAttr(s, 'mind', 4); shiftAttr(s, 'anxiety', -3); ctx.counters.baoyanQualified += 1 }
    else { shiftAttr(s, 'mind', -4); shiftAttr(s, 'anxiety', 3) }
  }
  if (c.baoyanFallback) {
    const fb = c.baoyanFallback
    s.baoyan = { ...(s.baoyan || {}), fallbackDone: true, fallback: fb }
    if (fb === 'kaoyan') {
      setRoute(s, 'kaoyan_self')
      s.kaoyan = { examTaken: false, scoreReady: false, result: null, retestDone: false, admitted: false, adjusted: false, adjustDone: false, quit: false, second: false, retest: null, fallback: '', adjustNote: '' }
    } else if (fb === 'job') {
      setRoute(s, 'job')
      s.job = { ...(s.job || {}), offer: true, company: s.job?.company || '青岛 · 本地企业', source: '秋招补投' }
      ctx.counters.jobOffers += 1
    } else {
      setRoute(s, 'chill')
    }
  }

  if (c.kaoyanExamStart) {
    if (s.route === 'kaoyan_self' || s.route === 'kaoyan_out') {
      const result = ca.rollKaoyanResult(s)
      s.kaoyan = { examTaken: true, scoreReady: false, result, quit: false, retestDone: false, admitted: false, adjusted: false, adjustDone: false, second: false, retest: null, fallback: '', adjustNote: '' }
      ctx.counters.kaoyanExams += 1
      ctx.diag.kaoyan.push({ total: result.total, line: result.line, singlePass: result.singlePass, totalPass: result.totalPass, politics: result.politics, english: result.english, math: result.math, majorPaper: result.majorPaper, prep: result.prep, route: s.route, study: s.attrs.study })
    }
  }
  if (c.kaoyanQuit) {
    s.kaoyan = { ...(s.kaoyan || {}), quit: true }
    if (s.route === 'kaoyan_self' || s.route === 'kaoyan_out') setRoute(s, 'job')
  }
  if (c.kaoyanReveal) {
    const ky = { ...(s.kaoyan || {}) }
    if (ky.examTaken && !ky.scoreReady) {
      const result = ky.result || ca.rollKaoyanResult(s)
      ky.result = result; ky.scoreReady = true
      s.kaoyan = ky
      if (result.passed) { shiftAttr(s, 'mind', 3); shiftAttr(s, 'anxiety', -3); ctx.counters.kaoyanPass += 1 }
      else { shiftAttr(s, 'mind', -4); shiftAttr(s, 'anxiety', 4) }
    }
  }
  if (c.kaoyanRetest) {
    const ky = { ...(s.kaoyan || {}) }
    const res = ca.rollKaoyanRetest(s, c.kaoyanRetest)
    ky.retestDone = true; ky.retest = res
    ctx.diag.kaoyanRetest = ctx.diag.kaoyanRetest || []
    ctx.diag.kaoyanRetest.push({ totalPct: res.totalPct, retest: res.retest, admitted: res.admitted, cutoff: res.cutoff })
    if (res.admitted) { ky.admitted = true; shiftAttr(s, 'mind', 4); shiftAttr(s, 'anxiety', -3); ctx.counters.kaoyanAdmitted += 1 }
    else { shiftAttr(s, 'mind', -2); shiftAttr(s, 'anxiety', 3) }
    s.kaoyan = ky
  }
  if (c.kaoyanAdjust) {
    const ky = { ...(s.kaoyan || {}), adjustDone: true }
    if (c.kaoyanAdjust === 'adjust') {
      const r = ky.result || { total: 0, line: ca.kaoyanLineFor(s) }
      const gap = Math.max(0, Number(r.line || 0) - Number(r.total || 0))
      const chance = clamp(0.22 + (s.attrs.study - 60) * 0.005 + (s.attrs.mind - 50) * 0.004 + (Number(r.total) >= Number(r.line) ? 0.15 : 0) - gap * 0.01, 0.08, 0.8)
      if (Math.random() < chance) { ky.admitted = true; ky.adjusted = true; ky.adjustNote = '调剂录取（B 区 / 冷门方向）'; shiftAttr(s, 'mind', 3); shiftAttr(s, 'anxiety', -2); ctx.counters.kaoyanAdjusted += 1 }
      else { ky.adjustNote = '调剂未成功'; shiftAttr(s, 'mind', -3); shiftAttr(s, 'anxiety', 3) }
    } else if (c.kaoyanAdjust === 'spring') {
      ky.fallback = 'spring'
      setRoute(s, 'job')
      s.job = { ...(s.job || {}), offer: true, company: s.job?.company || '青岛 / 济南 · 中型企业', source: '春招' }
      ctx.counters.jobOffers += 1
    } else {
      ky.second = true
      ctx.counters.kaoyanSecond += 1
    }
    s.kaoyan = ky
  }

  if (c.civilMode) {
    const res = ca.rollCivilExam(s, c.civilMode)
    s.civil = { ...res, done: true }
    if (c.civilMode === 'qingdao') addFlag(s, 'gongkao_qingdao')
    if (c.civilMode === 'home') addFlag(s, 'gongkao_home')
    if (res.skipped) shiftAttr(s, 'mind', 1)
    else if (res.passed) { addFlag(s, 'civil_pass'); shiftAttr(s, 'mind', 3); shiftAttr(s, 'anxiety', -2); ctx.counters.civilPass += 1 }
    else { shiftAttr(s, 'mind', -2); shiftAttr(s, 'anxiety', 2) }
    ctx.counters.civilExams += 1
  }

  if (c.gradDraw) {
    const g = { ...(s.graduation || defaultGrad()), active: true, drawDone: true }
    if (c.gradDraw === 'join') {
      const won = Math.random() < 1 / 3
      g.drawJoin = true; g.won = won; g.ticket = won ? 'won' : 'lost'; g.stage = won ? 'won' : 'lost'
      g.title = won ? '🎉 中签了' : '😮‍💨 没中签'
      g.detail = won ? '你抽中了毕业典礼的门票。' : '1/3 的概率没有落在你头上。'
    } else {
      g.drawJoin = false; g.won = false; g.ticket = 'skip'; g.stage = 'skipped'; g.title = '📺 没参加抽签'; g.detail = '你决定不凑抽签的热闹。'
    }
    s.graduation = g
  }
  if (c.gradFollow) {
    const g = { ...(s.graduation || defaultGrad()), active: true }
    const social = s.attrs.social
    let risk = false, title = '', detail = '', result = c.gradFollow
    if (!gradHasTicket(s) && ['attend', 'gift', 'sell'].includes(c.gradFollow)) { ctx.errors.push('gradFollow: ' + c.gradFollow + ' without ticket'); return }
    if (gradHasTicket(s) && ['buy', 'friend'].includes(c.gradFollow)) { ctx.errors.push('gradFollow: ' + c.gradFollow + ' with ticket'); return }
    if (c.gradFollow === 'attend') { addFlag(s, 'grad_ceremony'); title = '🎓 毕业典礼见证者'; detail = '你穿着学位服走进体育馆。' }
    else if (c.gradFollow === 'gift') { addFlag(s, 'grad_ticket_gift'); title = '🎁 把名额送给了重要的人'; detail = '你把票给了爸妈 / 朋友。' }
    else if (c.gradFollow === 'sell') {
      addFlag(s, 'grad_ticket_seller')
      risk = Math.random() < (social >= 75 ? 0 : social >= 60 ? 0.15 : 0.4)
      if (risk) { shiftAttr(s, 'social', -6); addFlag(s, 'grad_exposed'); result = 'sell_risk'; title = '😅 卖票被挂上了校园墙'; detail = '票转了 300 元，但聊天记录被截了图。' }
      else { title = '🤝 把名额转给了同学'; detail = '票转了 300 元。' }
    } else if (c.gradFollow === 'buy') {
      risk = Math.random() < (social >= 75 ? 0.05 : social >= 60 ? 0.15 : 0.35)
      if (risk) { addFlag(s, 'grad_fake_ticket'); result = 'fake'; title = '😅 买到假票'; detail = '你站在体育馆外听完了一首校歌。' }
      else { addFlag(s, 'grad_ceremony'); addFlag(s, 'grad_ticket_buyer'); title = '🎓 花钱进了场'; detail = '你买到一张票，位置不算好，但能看清台上。' }
    } else if (c.gradFollow === 'friend') {
      if (social >= 60) { addFlag(s, 'grad_ceremony'); addFlag(s, 'grad_friend_bring'); title = '🎉 蹭到了朋友的票'; detail = '朋友把你带进了场。' }
      else { addFlag(s, 'grad_live'); result = 'friend_fail'; risk = true; title = '😅 没找到能带人的朋友'; detail = '最后你回到宿舍看直播。' }
    } else { addFlag(s, 'grad_live'); title = '📺 宿舍直播毕业典礼'; detail = '你买了炸鸡和可乐，和室友围在电脑前看直播。' }
    s.graduation = { ...g, followDone: true, follow: c.gradFollow, stage: 'done', result, title, detail, risk }
    ctx.counters.gradFollow += 1
  }

  // 四六级报名
  if (c.cetPack) {
    const packs = Array.isArray(c.cetPack) ? c.cetPack.slice() : []
    if (packs.length > 1) ctx.counters.cetDualSignups = (ctx.counters.cetDualSignups || 0) + 1
    const cet = { ...(s.cet || defaultCet()) }
    cet.signupStage = s.stage
    cet.pending = Array.isArray(cet.pending) ? cet.pending.slice() : []
    let feeTotal = 0, failCount = 0, okCount = 0
    for (const level of packs) {
      const here = ca.campusOf(s)
      const campus = here === '浮山' ? '浮山' : '金家岭'
      const rate = ca.CET_SEAT_RATE[level]?.[campus] ?? 0.5
      const got = Math.random() < rate
      const transport = 0
      const fee = ca.CET_FEE + transport
      if (got) {
        okCount++; feeTotal += fee
        cet.pending.push({ level, dueStage: s.stage, campus, transport, fee, retake: ca.cetIsRetake(s, level), signupStage: s.stage, done: false })
        ctx.counters.cetSignups += 1
      } else failCount++
    }
    if (failCount) {
      applyEffects(s, { mind: -2 * failCount, anxiety: 3 * failCount, study: -1 * failCount })
      ctx.counters.cetSeatFails += failCount
    }
    cet.attempts += okCount
    totalMoney -= feeTotal
    s.cet = cet
  }
  // 四六级查分
  if (c.cetReveal) {
    const cet = { ...(s.cet || defaultCet()) }
    const pending = Array.isArray(cet.pending) ? cet.pending.slice() : []
    const due = pending.filter((p) => !p.done && Number(p.dueStage) <= s.stage)
    if (due.length) {
      let passNew = 0, failCount = 0, improved = 0
      for (const p of due) {
        const old = Number(cet[p.level]) || 0
        const score = ca.rollCetScore(s, p.level)
        const pass = ca.cetPassed(score)
        ctx.diag.cet.push({ level: p.level, score, pass, old, retake: !!p.retake })
        const best = Math.max(old, score)
        if (pass) {
          passNew++
          if (old < ca.CET_PASS || score >= old) { if (p.level === 'cet4') cet.cet4PassStage = s.stage; else { cet.cet6PassStage = s.stage; addFlag(s, 'cet6_pass'); if (old < 500 && score >= 500) addFlag(s, 'cet6_500') } }
          if (p.level === 'cet4') addFlag(s, 'cet4_pass')
        } else failCount++
        if (old > 0 && score > old) improved++
        cet[p.level] = best
        p.done = true
      }
      cet.pending = pending
      cet.lastReveal = { stage: s.stage, results: due.length }
      s.cet = cet
      if (passNew > 0) { shiftAttr(s, 'mind', 2 * passNew); shiftAttr(s, 'anxiety', -2 * passNew); ctx.counters.cetPass += passNew }
      if (failCount > 0) { shiftAttr(s, 'mind', -3 * failCount); shiftAttr(s, 'anxiety', 4 * failCount) }
      ctx.counters.cetReveals += 1
    }
  }

  // 记账 / 日志 / 一次性标记
  if (totalMoney) s.money = Math.max(0, s.money + totalMoney)
  if (!e.mechanic) { const sk = ev.eventSeenKey(e, s); if (!s.seen.includes(sk)) s.seen.push(sk) }
  s.log.push({ stage: s.stage, month: s.month, eventId: e.id, choice: idx, money: totalMoney })
  if (c.badEnd && Number(s.stage) === 1) { s.endingId = c.badEnd; return 'ended' }
}

/* ---------------- 单局模拟 ---------------- */
function simulateRun(cfg) {
  const s = newState(cfg)
  const counters = {
    termScholarships: 0, yearScholarships: 0, licenseBatches: 0, licenseDone: 0, makeups: 0,
    baoyanQualified: 0, kaoyanExams: 0, kaoyanPass: 0, kaoyanAdmitted: 0, kaoyanAdjusted: 0, kaoyanSecond: 0,
    jobOffers: 0, civilExams: 0, civilPass: 0, gradFollow: 0, cetSignups: 0, cetSeatFails: 0, cetPass: 0, cetReveals: 0, cetDualSignups: 0,
    romanceEvents: 0, romanceMet: 0, romancePartner: 0
  }
  const ctx = { route: cfg.route, counters, errors: [], termScores: [], monthlyExamAudit: () => {}, diag: { baoyan: [], cet: [], kaoyan: [], compSamples: [] } }
  const stats = {
    dupEvents: [], unknownEvents: [], queueSizes: [], mechCounts: {}, maxAttr: {}, homeTermEvents: [], timeline: {},
    partyMonths: [], lotteryMonths: [], finalAttrs: null, months: 0, badEndAt: 0, gradFollow: 0,
    winterChecks: 0, winterMissing: 0, winterOrderBad: 0
  }
  let guard = 0
  let ended = false
  while (!ended && guard < 80) {
    guard++
    const meta = mo.monthMeta(s)
    // 抽取并检查重复
    chooseBudget(s)
    const queue = ev.drawMonthEvents(s)
    stats.queueSizes.push(queue.length)
    if (s.month === 5 && s.stage % 2 === 1) {
      stats.winterChecks += 1
      const home = queue.indexOf('vac_winter_home')
      const newYear = queue.indexOf('vac_new_year')
      const relatives = queue.indexOf('vac_relatives')
      if ((home >= 0) !== (newYear >= 0)) stats.winterMissing += 1
      const seq = [home, newYear, relatives].filter((i) => i >= 0)
      for (let i = 1; i < seq.length; i++) if (seq[i] < seq[i - 1]) stats.winterOrderBad += 1
      if (home >= 0 && newYear >= 0 && home > newYear) stats.winterOrderBad += 1
    }
    const seenKeysInRun = new Set(s.seen)
    for (const id of queue) {
      const e = ev.eventById(id)
      if (!e) { stats.unknownEvents.push(id); continue }
      if (e.mechanic) stats.mechCounts[id] = (stats.mechCounts[id] || 0) + 1
      if (e.party) stats.partyMonths.push(s.absMonth)
      if (e.lotteryEvent) stats.lotteryMonths.push(s.absMonth)
      // 聚餐 / 刮刮乐是社交月按次数轮换的机制事件，按设计可反复出现，不参与一次性去重
      if (!e.mechanic && !e.party && !e.lotteryEvent) {
        const seenKey = ev.eventSeenKey(e, s)
        if (seenKeysInRun.has(seenKey)) stats.dupEvents.push({ id, stage: s.stage, month: s.month })
        seenKeysInRun.add(seenKey)
      }
      if (s.lastBudget === 'social') {
        // 社交月必须同时有聚餐和刮刮乐；在队列抽取后检查
      }
      // 居家学期：不应混入到校事件（允许 home 标记 / 机制补考 / 居家 flavor）
      if (mo.isHomeClassTerm(s)) {
        const ok = e.home || e.mechanic || (e.tags || []).includes('home') || id.startsWith('m_') || id === 'm_makeup_exam' || (e.tags || []).includes('nostalgia') || id === 'fl_campus_muster'
        if (!ok) stats.homeTermEvents.push({ id, stage: s.stage, month: s.month })
      }
      // 2022 年 5 月顺序检查
      if (Number(s.year) >= 2019 && Number(s.year) <= 2021) {
        const cd = ev.calendarDateOf(s)
        if (cd.year === 2022 && cd.month === 5) {
          if (!stats.timeline.mayOrder) stats.timeline.mayOrder = queue.slice()
        }
      }
      // 处理事件
      const pick = chooseForEvent(s, e, ctx)
      if (pick && pick.c) {
        const res = applyChoice(s, e, pick, ctx)
        if (res === 'ended') { ended = true; break }
      } else if (!e.mechanic) {
        const sk = ev.eventSeenKey(e, s)
        if (!s.seen.includes(sk)) s.seen.push(sk)
      }
      if (s.lastBudget === 'social') { /* checked below */ }
    }
    if (s.lastBudget === 'social') {
      stats.timeline.socialChecked = (stats.timeline.socialChecked || 0) + 1
      const hasParty = queue.some((id) => (ev.eventById(id)?.party))
      const hasLot = queue.some((id) => (ev.eventById(id)?.lotteryEvent))
      if (!hasParty || !hasLot) ctx.errors.push(`social month ${s.absMonth} missing party/lottery (party=${hasParty}, lot=${hasLot})`)
    }
    if (ended) { if (s.stage === 1) stats.badEndAt = 1; break }
    stats.months += 1
    // 月末属性采样
    for (const k of ATTR_KEYS) {
      stats.finalAttrs = stats.finalAttrs || {}
      stats.finalAttrs[k] = { max: Math.max((stats.finalAttrs[k]?.max ?? 0), s.attrs[k]), hits100: (stats.finalAttrs[k]?.hits100 || 0) + (s.attrs[k] >= 100 ? 1 : 0), sum: (stats.finalAttrs[k]?.sum || 0) + s.attrs[k], n: (stats.finalAttrs[k]?.n || 0) + 1 }
    }
    // 学期检查：最后学期 maxMonth 必须为 4（无暑假），总月数
    if (s.stage === mj.totalStagesFor(s.majorId) && meta.maxMonth !== 4) ctx.errors.push(`last stage maxMonth=${meta.maxMonth}`)
    const phase = finishMonth(s, ctx)
    if (phase === 'next-month') continue
    const st = finishSemester(s, ctx)
    if (st === 'ended') {
      if (!s.endingId) ctx.errors.push('ended without endingId')
      ended = true
      s.graduation && stats.gradFollow + (s.graduation.followDone ? 1 : 0)
    }
  }
  if (!ended) ctx.errors.push('simulation did not finish within guard')
  const endingId = s.endingId || en.resolveDetailEnding(s)
  if (!en.DETAIL_ENDING_IDS.includes(endingId)) ctx.errors.push('unknown ending ' + endingId)
  return { state: s, ctx, stats, endingId }
}

/* ---------------- 全局统计 ---------------- */
const ALL_MAJORS = mj.DETAIL_MAJORS.map((m) => m.id)
const YEARS = [0, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025]
const ROUTES = ['baoyan', 'kaoyan_self', 'kaoyan_out', 'job', 'chill', 'give_up']
const runs = []
const errors = []
const routeEnding = {}
const endingCount = {}
const mechCounts = {}
let dupTotal = 0, queueTotal = 0, queueMax = 0, queueMonths = 0
let attrSamples = 0, attr100 = 0
const attrHits = {}
const mayOrderChecks = []
const homeTermBad = []
const winterBad = { checks: 0, missing: 0, order: 0 }
const timeline176 = []
let socialMonths = 0, socialBad = 0
const diag = { baoyan: [], cet: [], kaoyan: [], kaoyanRetest: [], termScores: [], researchEnd: [], compSamples: [], attrsEnd: { study: [], social: [], body: [], mind: [], skill: [], experience: [], anxiety: [] }, compEnd: [] }

const quickMajors = ['cs', 'clinical', 'law', 'textile', 'electrical', 'music', 'edu']
const quickYears = [0, 2019, 2020, 2021, 2022, 2023]
const majorList = quick ? quickMajors : ALL_MAJORS
const yearList = quick ? quickYears : YEARS
const routeList = ROUTES

for (const majorId of majorList) {
  for (const year of yearList) {
    for (const route of routeList) {
      const loan = (Number(year) + majorId.length + route.length) % 3 === 0
      const cfg = { year, majorId, route, loan, hometown: 'qingdao', tier: 'normal' }
      const r = simulateRun(cfg)
      runs.push({ cfg, endingId: r.endingId, state: r.state, stats: r.stats, ctx: r.ctx, counters: r.ctx.counters })
      for (const e of r.ctx.errors) errors.push(`[${majorId}/${year}/${route}] ${e}`)
      const key = r.state.route || route
      routeEnding[key] = routeEnding[key] || {}
      routeEnding[key][r.endingId] = (routeEnding[key][r.endingId] || 0) + 1
      endingCount[r.endingId] = (endingCount[r.endingId] || 0) + 1
      for (const [k, v] of Object.entries(r.ctx.counters)) mechCounts[k] = (mechCounts[k] || 0) + v
      for (const [id, n] of Object.entries(r.stats.mechCounts)) mechCounts['event:' + id] = (mechCounts['event:' + id] || 0) + n
      dupTotal += r.stats.dupEvents.length
      if (r.stats.dupEvents.length) errors.push(`[${majorId}/${year}/${route}] duplicate events: ` + r.stats.dupEvents.slice(0, 3).map((d) => d.id).join(','))
      queueTotal += r.stats.queueSizes.reduce((a, b) => a + b, 0)
      queueMonths += r.stats.queueSizes.length
      queueMax = Math.max(queueMax, ...r.stats.queueSizes)
      if (r.stats.homeTermEvents.length) homeTermBad.push(`[${majorId}/${year}] home term has on-campus events: ` + r.stats.homeTermEvents.slice(0, 4).map((x) => x.id).join(','))
      if (Array.isArray(r.stats.timeline.mayOrder)) mayOrderChecks.push({ year, majorId, route, list: r.stats.timeline.mayOrder })
      winterBad.checks += r.stats.winterChecks || 0
      winterBad.missing += r.stats.winterMissing || 0
      winterBad.order += r.stats.winterOrderBad || 0
      diag.baoyan.push(...r.ctx.diag.baoyan)
      diag.cet.push(...r.ctx.diag.cet)
      diag.kaoyan.push(...r.ctx.diag.kaoyan)
      if (r.ctx.diag.kaoyanRetest) diag.kaoyanRetest.push(...r.ctx.diag.kaoyanRetest)
      diag.termScores.push(...r.ctx.termScores)
      diag.compSamples.push(...r.ctx.diag.compSamples)
      diag.researchEnd.push(r.state.research || 0)
      diag.compEnd.push(r.state.comprehensive || 0)
      for (const k of ATTR_KEYS) diag.attrsEnd[k].push(r.state.attrs[k])
      if (r.stats.finalAttrs) {
        for (const k of ATTR_KEYS) {
          const f = r.stats.finalAttrs[k]
          attrSamples += f.n
          attr100 += f.hits100
          attrHits[k] = (attrHits[k] || 0) + f.hits100
        }
      }
      // 路线与结局一致性检查
      checkRouteEnding(cfg, r, errors)
      // 社交月检查
      socialMonths += r.stats.timeline.socialChecked || 0
      if (r.stats.timeline.socialChecked) {
        // 检查错误数
      }
    }
  }
}

function checkRouteEnding(cfg, r, errs) {
  const route = r.state.route || cfg.route
  const id = r.endingId
  const bad = ['end_dropout', 'end_suspension', 'end_delay']
  if (bad.includes(id)) return
  if (id === 'end_atlas' || id === 'end_legend') return
  const by = r.state.baoyan || {}
  const ky = r.state.kaoyan || {}
  // 路线与结局强联动：慢生活 / 随波逐流不得出现升学或高门槛职业结局；就业路线不得出现升学结局
  const careerEndings = ['end_baoyan', 'end_academic', 'end_phd_self', 'end_phd_out', 'end_kaoyan_self', 'end_kaoyan_out', 'end_med_master', 'end_textile_postgrad', 'end_bigco', 'end_ai_engineer', 'end_grid', 'end_doctor', 'end_med_public', 'end_lawyer', 'end_teacher', 'end_civil', 'end_textile_civil', 'end_engineer', 'end_artist', 'end_pharm', 'end_media', 'end_startup', 'end_tieba_baron']
  const gradEndings = ['end_baoyan', 'end_academic', 'end_phd_self', 'end_phd_out', 'end_kaoyan_self', 'end_kaoyan_out', 'end_med_master', 'end_textile_postgrad']
  if (route === 'chill' || route === 'give_up') {
    if (careerEndings.includes(id)) errs.push(`[${cfg.majorId}/${cfg.year}/${cfg.route}] final route ${route} got career ending ${id}`)
  }
  if (route === 'job' && gradEndings.includes(id)) errs.push(`[${cfg.majorId}/${cfg.year}/${cfg.route}] final route job got grad ending ${id}`)
  const jobCareerEndings = careerEndings.filter((x) => !gradEndings.includes(x))
  if ((route === 'kaoyan_self' || route === 'kaoyan_out') && jobCareerEndings.includes(id)) errs.push(`[${cfg.majorId}/${cfg.year}/${cfg.route}] final route ${route} got career ending ${id}`)
  if (route === 'baoyan' && careerEndings.includes(id) && !gradEndings.includes(id)) errs.push(`[${cfg.majorId}/${cfg.year}/${cfg.route}] final route baoyan got job ending ${id}`)
  // 学术之星只属于真正拿到推免资格的保研路线
  if (id === 'end_academic' && !(r.state.route === 'baoyan' && by.qualified)) {
    errs.push(`[${cfg.majorId}/${cfg.year}/${cfg.route}] end_academic without qualified baoyan (route=${r.state.route})`)
  }
  if (cfg.route === 'baoyan') {
    // 保研路线：若拿到资格，最终应为 end_baoyan / end_phd_* / end_academic；否则允许 fallback 的就业/考研结局
    if (by.fallbackDone && by.fallback === 'kaoyan') {
      // 可转入考研结局
    } else if (by.qualified) {
      if (!['end_baoyan', 'end_phd_self', 'end_phd_out', 'end_academic'].includes(id)) {
        errs.push(`[${cfg.majorId}/${cfg.year}/baoyan] qualified but ending=${id}`)
      }
    }
  }
  if (cfg.route === 'kaoyan_self' || cfg.route === 'kaoyan_out') {
    if (r.state.route === cfg.route) {
      const admittedEndings = ['end_kaoyan_self', 'end_kaoyan_out', 'end_med_master', 'end_textile_postgrad', 'end_phd_out']
      if (ky.admitted && !admittedEndings.includes(id)) {
        // 有专项就业彩蛋（如 bigco/agent/tieba 等）也优先于录取？按 resolveDetailEnding 顺序：考研 admitted 直接在路线分支返回 specific/end_kaoyan_*，不落入彩蛋
        errs.push(`[${cfg.majorId}/${cfg.year}/${cfg.route}] kaoyan admitted but ending=${id}`)
      }
      if (!ky.admitted && ['end_kaoyan_self', 'end_kaoyan_out', 'end_med_master', 'end_textile_postgrad'].includes(id)) {
        errs.push(`[${cfg.majorId}/${cfg.year}/${cfg.route}] kaoyan NOT admitted but ending=${id}`)
      }
    }
  }
  if (cfg.route === 'baoyan' && r.state.route === 'baoyan' && by.qualified && by.fallbackDone === false) { /* ok */ }
}

/* ---------------- 开局暑假 / 旅游 / 家乡 / 数据检查 ---------------- */
// 开局暑假：14 专业都能被录取（直接够线或调剂），joke 不暴露专业 id
const startupAudit = { lines: Object.keys(su.MAJOR_ADMISSION_LINES || {}).length, majors: 0, safe: 0, match: 0, close: 0, lucky: 0, idLeak: [] }
const majorIds = Object.keys(su.MAJOR_ADMISSION_LINES)
for (const id of majorIds) {
  const line = Number(su.MAJOR_ADMISSION_LINES[id])
  const art = !!(su.isArtAdmission && su.isArtAdmission(id))
  // 2020 真实口径：普通类各专业最低 553–604，音乐学艺术类文化线 409
  if (!Number.isFinite(line) || line < (art ? 390 : 545) || line > (art ? 430 : 615)) errors.push('gaokao line out of real 2020 range: ' + id + ' ' + line)
  const rank = su.admissionRankOf ? su.admissionRankOf(id) : 0
  if (!art && !(rank > 0)) errors.push('missing real rank: ' + id)
  if (art && rank !== 0) errors.push('art major should not carry ordinary rank: ' + id)
  if (!su.admissionNameOf || !su.admissionNameOf(id)) errors.push('missing 2020 admission name: ' + id)
  for (let t = 0; t < 200; t++) {
    const score = su.rollGaokaoScore(id)
    if (score < line - 12 || score > line + 30) errors.push('gaokao score out of real swing: ' + id + ' ' + score + ' (line ' + line + ')')
    const verdict = su.admissionVerdict(score, id)
    if (!['safe', 'match', 'close', 'lucky'].includes(verdict.id)) {
      errors.push('unknown admission verdict: ' + verdict.id)
      continue
    }
    const m = mj.majorById(id)
    if (!m) { errors.push('unknown major: ' + id); continue }
    if (!startupAudit[verdict.id] && startupAudit[verdict.id] !== 0) startupAudit[verdict.id] = 0
    startupAudit[verdict.id]++
    const joke = su.admissionJoke(m, score, verdict)
    if (joke.includes(id) || /「[a-z]+」/.test(joke)) startupAudit.idLeak.push(joke.slice(0, 60))
  }
  startupAudit.majors++
}
// 每个专业参考线都应在 2020 真实区间；开局只选一个专业，不再有调剂
for (const id of majorIds) {
  const line1 = su.admissionLineOf(mj.majorById(id))
  const art = !!(su.isArtAdmission && su.isArtAdmission(id))
  if (typeof line1 !== 'number' || line1 < (art ? 390 : 545) || line1 > (art ? 430 : 615)) errors.push('missing / invalid line for ' + id)
}
// 毕业方向必须有增有减，不能出现全加选项
if (!Array.isArray(su.STARTUP_DIRECTIONS) || su.STARTUP_DIRECTIONS.length < 4) {
  errors.push('STARTUP_DIRECTIONS missing or too few')
} else {
  for (const d of su.STARTUP_DIRECTIONS) {
    const vals = Object.values(d.e || {}).map(Number)
    if (!vals.some((v) => v > 0) || !vals.some((v) => v < 0)) errors.push('startup direction lacks tradeoff: ' + d.id)
  }
}
// 家乡票价：山东 16 地市 + 外省，票价体现差异
const hs = ca.HOMETOWNS
if (hs.length < 19) errors.push('hometowns fewer than expected: ' + hs.length)
const fares = new Set(hs.map((h) => h.fare))
if (fares.size < 6) errors.push('hometown fares lack variation')

// 旅游：drawTravelSpots 返回全部、未去在前、去过置底；重复收益约 35%；tier 全 S/A/B/C
const spotCount = tr.TRAVEL_SPOTS.length
const allSpots = tr.drawTravelSpots([])
if (allSpots.length !== spotCount) errors.push('drawTravelSpots did not return all spots: ' + allSpots.length)
const ownedHalf = tr.TRAVEL_SPOTS.slice(0, 5).map((s) => s.id)
const ordered = tr.drawTravelSpots(ownedHalf)
const firstOwnedIdx = ordered.findIndex((s) => ownedHalf.includes(s.id))
if (firstOwnedIdx !== spotCount - 5) errors.push('drawTravelSpots owned not pushed to bottom: ' + firstOwnedIdx)
const tierCounts = {}
for (const s of tr.TRAVEL_SPOTS) { if (!s.tier || !tr.TRAVEL_TIERS[s.tier]) errors.push('travel spot missing tier: ' + s.id); tierCounts[s.tier] = (tierCounts[s.tier] || 0) + 1 }
for (const t of ['S', 'A', 'B', 'C']) if (!tierCounts[t]) errors.push('no travel tier ' + t)
for (const s of tr.TRAVEL_SPOTS) {
  const rv = tr.revisitEffects(s)
  for (const k of Object.keys(s.e || {})) {
    if (s.e[k] > 0 && (rv[k] < 1 || rv[k] > s.e[k])) errors.push('revisit effect invalid: ' + s.id + ' ' + k)
    if (s.e[k] < 0 && rv[k] !== s.e[k]) errors.push('revisit negative not preserved: ' + s.id + ' ' + k)
  }
}

// 居家学期：2019 级 stage 2 必须识别为居家（3–7 月网课），2018 级 stage 4；2020 级不是居家
const homeChecks = []
for (const [year, stage, expect] of [[2019, 2, true], [2018, 4, true], [2019, 4, false], [2020, 2, false], [2021, 2, false]]) {
  const s = newState({ year, majorId: 'cs', route: 'job', loan: false })
  s.stage = stage; s.month = 1
  const got = mo.isHomeClassTerm(s)
  homeChecks.push({ year, stage, got, expect })
  if (got !== expect) errors.push(`home term mismatch ${year} stage${stage}: got ${got}`)
}
// 大四无暑假：普通 8 学期总 39 月，最后学期 4 个月；临床 10 学期总 49 月
for (const [majorId, stages, total] of [['cs', 8, 39], ['clinical', 10, 49]]) {
  const totalStages = mj.totalStagesFor(majorId)
  if (totalStages !== stages) errors.push(`stages mismatch ${majorId}: ${totalStages}`)
  if (mo.totalMonthsFor(stages) !== total) errors.push(`totalMonths mismatch ${majorId}: ${mo.totalMonthsFor(stages)}`)
  const s = newState({ year: 2021, majorId, route: 'job', loan: false })
  s.stage = totalStages; s.month = 1
  const meta = mo.monthMeta(s)
  if (meta.maxMonth !== 4) errors.push(`last term maxMonth ${majorId}: ${meta.maxMonth}`)
  if (meta.isVacation) errors.push(`last term marked vacation ${majorId}`)
  s.stage = totalStages; s.month = 4
  const last = mo.monthMeta(s)
  if (!/6\s*月/.test(last.label || '')) errors.push(`last month label not June ${majorId}: ${last.label}`)
}

// 2022 五月封校 → 解封顺序检查（模拟中已记录 5 月完整队列）
let mayOk = 0, mayUnlockMissing = 0, mayOrderBad = 0
const maySamples = []
for (const check of mayOrderChecks) {
  const q = check.list
  const ui = q.indexOf('covid_2022_unlock')
  if (ui < 0) { mayUnlockMissing++; errors.push(`2022-05 missing unlock (${check.year}/${check.majorId}/${check.route}): ${q.join(',')}`); continue }
  if (q.includes('covid_2022_final')) { mayOrderBad++; errors.push(`2022-06 final event appears in May (${check.year}/${check.majorId})`) }
  for (const id of q) {
    if (/^fl_mayday_/.test(id) && q.indexOf(id) > ui) { mayOrderBad++; errors.push(`mayday event after unlock (${check.year}/${check.majorId}): ${id}`) }
  }
  mayOk++
  if (maySamples.length < 3) maySamples.push({ year: check.year, majorId: check.majorId, route: check.route, q })
}

// 汇总
const avgQueue = queueTotal / Math.max(1, queueMonths)
const totalRuns = runs.length
if (winterBad.missing) errors.push(`寒假缺抢票/年夜饭：${winterBad.missing}/${winterBad.checks}`)
if (winterBad.order) errors.push(`寒假事件顺序错误：${winterBad.order}/${winterBad.checks}`)
const badEndings = runs.filter((r) => ['end_dropout', 'end_suspension', 'end_delay'].includes(r.endingId)).length
const grades = { S: 0, A: 0, B: 0, C: 0 }

console.log('=== 青大模拟器全流程模拟 ===')
console.log(`模式: ${quick ? 'quick' : 'full'} · 局数: ${totalRuns} · 专业 ${majorList.length} × 年级 ${yearList.length} × 路线 ${routeList.length}`)
console.log(`错误/不变量: ${errors.length}`)
for (const e of errors.slice(0, 25)) console.log('  ✗ ' + e)
console.log(`重复一次性事件: ${dupTotal}`)
console.log(`事件数/月: 平均 ${avgQueue.toFixed(2)} · 最大 ${queueMax}`)
console.log(`属性满值采样: ${attr100}/${attrSamples} = ${(attr100 / attrSamples * 100).toFixed(2)}% · 分项: ${JSON.stringify(attrHits)}`)
console.log(`坏结局（退学/休学/延毕）: ${badEndings}/${totalRuns} = ${(badEndings / totalRuns * 100).toFixed(1)}%`)
console.log('结局分布:')
for (const [id, n] of Object.entries(endingCount).sort((a, b) => b[1] - a[1])) console.log(`  ${id}: ${n} (${(n / totalRuns * 100).toFixed(1)}%)`)
console.log('最终路线 → 结局（前 6）:')
for (const r of ROUTES) {
  const m = routeEnding[r] || {}
  const top = Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id, n]) => `${id}:${n}`).join('  ')
  console.log(`  ${r}: ${top}`)
}
console.log('机制与结果计数:', JSON.stringify(mechCounts))
console.log(`社交月: ${socialMonths} · 聚餐+刮刮乐缺失: ${socialBad}`)
console.log(`居家学期不变量违规: ${homeTermBad.length}${homeTermBad.length ? ' → ' + homeTermBad.slice(0, 3).join(' ; ') : ''}`)
console.log(`居家学期判定: ${JSON.stringify(homeChecks)}`)
console.log(`2022 年 5 月顺序: 校验 ${mayOk} 局 · 缺 unlock ${mayUnlockMissing} · 顺序错 ${mayOrderBad}`)
console.log(`寒假顺序: 校验 ${winterBad.checks} 次 · 缺抢票/年夜饭 ${winterBad.missing} · 顺序错 ${winterBad.order}`)
for (const s of maySamples) console.log(`  sample ${s.year}/${s.majorId}/${s.route}: ${s.q.join(' | ')}`)
console.log(`开局录取审计: ${JSON.stringify(startupAudit)}`)
console.log(`旅游分级: ${JSON.stringify(tierCounts)} · 景点总数 ${spotCount}`)

const avg = (a) => a.length ? (a.reduce((x, y) => x + y, 0) / a.length) : 0
const dist = (a, f) => { const o = {}; for (const x of a) { const k = f(x); o[k] = (o[k] || 0) + 1 } return o }
console.log('--- 诊断 ---')
console.log('期末分数: 平均 ' + avg(diag.termScores).toFixed(1) + ' · 分布 ' + JSON.stringify(dist(diag.termScores, (x) => x >= 90 ? '90+' : x >= 82 ? '82-89' : x >= 75 ? '75-81' : x >= 68 ? '68-74' : x >= 60 ? '60-67' : '<60')))
console.log('期末结束时属性均值: ' + JSON.stringify(Object.fromEntries(ATTR_KEYS.map((k) => [k, +avg(diag.attrsEnd[k]).toFixed(1)]))) + ' · 科研均值 ' + avg(diag.researchEnd).toFixed(1) + ' · 综测均值 ' + avg(diag.compEnd).toFixed(1))
const by = diag.baoyan
console.log('推免评估 ' + by.length + ' 次 · 通过 ' + by.filter((x) => x.qualified).length + ' · 未过原因 ' + JSON.stringify(dist(by.filter((x) => !x.qualified).flatMap((x) => x.reasons), (r) => r.split('（')[0].replace(/（.*$/, ''))))
if (by.length) console.log('  推免未过样例: ' + JSON.stringify(by.find((x) => !x.qualified)))
if (diag.compSamples.length) {
  const cs = diag.compSamples
  console.log('保研路线综测明细(学期采样 ' + cs.length + '): ' + JSON.stringify({
    raw: +avg(cs.map((x) => x.raw)).toFixed(1), exam: +avg(cs.map((x) => x.exam)).toFixed(1),
    study: +avg(cs.map((x) => x.study)).toFixed(1), moral: +avg(cs.map((x) => x.moral)).toFixed(1),
    sport: +avg(cs.map((x) => x.sport)).toFixed(1), aesthetic: +avg(cs.map((x) => x.aesthetic)).toFixed(1),
    bonus: +avg(cs.map((x) => x.bonus)).toFixed(1), penalty: +avg(cs.map((x) => x.penalty)).toFixed(1),
    hours: +avg(cs.map((x) => x.hours)).toFixed(1)
  }))
}
const cet4 = diag.cet.filter((x) => x.level === 'cet4'), cet6 = diag.cet.filter((x) => x.level === 'cet6')
console.log('四级: ' + cet4.length + ' 次 · 通过率 ' + (cet4.length ? (cet4.filter((x) => x.pass).length / cet4.length * 100).toFixed(1) : 0) + '% · 均分 ' + avg(cet4.map((x) => x.score)).toFixed(1) + ' · 分数分布 ' + JSON.stringify(dist(cet4.map((x) => x.score), (x) => x >= 550 ? '550+' : x >= 500 ? '500-549' : x >= 425 ? '425-499' : '<425')))
console.log('六级: ' + cet6.length + ' 次 · 通过率 ' + (cet6.length ? (cet6.filter((x) => x.pass).length / cet6.length * 100).toFixed(1) : 0) + '% · 均分 ' + avg(cet6.map((x) => x.score)).toFixed(1) + ' · 分数分布 ' + JSON.stringify(dist(cet6.map((x) => x.score), (x) => x >= 550 ? '550+' : x >= 500 ? '500-549' : x >= 425 ? '425-499' : '<425')))
const kk = diag.kaoyan
const kaoyanPassRate = (arr) => arr.length ? (arr.filter((x) => x.singlePass && x.totalPass).length / arr.length * 100).toFixed(1) : 0
const selfK = kk.filter((x) => x.route === 'kaoyan_self'), outK = kk.filter((x) => x.route === 'kaoyan_out')
console.log('考研初试: 共 ' + kk.length + ' 次 · 过线 ' + kaoyanPassRate(kk) + '% · 均分 ' + avg(kk.map((x) => x.total)).toFixed(1) + ' · 单科挂 ' + kk.filter((x) => !x.singlePass).length)
console.log('  本校 ' + selfK.length + ' 次 过线 ' + kaoyanPassRate(selfK) + '% 均分 ' + avg(selfK.map((x) => x.total)).toFixed(1) + ' (单科均 ' + avg(selfK.map((x) => x.politics)).toFixed(0) + '/' + avg(selfK.map((x) => x.english)).toFixed(0) + '/' + avg(selfK.map((x) => x.math)).toFixed(0) + '/' + avg(selfK.map((x) => x.majorPaper)).toFixed(0) + ')')
console.log('  外校 ' + outK.length + ' 次 过线 ' + kaoyanPassRate(outK) + '% 均分 ' + avg(outK.map((x) => x.total)).toFixed(1))
const kr = diag.kaoyanRetest || []
console.log('考研复试: ' + kr.length + ' 次 · 录取率 ' + (kr.length ? (kr.filter((x) => x.admitted).length / kr.length * 100).toFixed(1) : 0) + '% · 综合均分 ' + avg(kr.map((x) => x.totalPct)).toFixed(1))
console.log('推免样例: ' + JSON.stringify(by.slice(0, 3)))
console.log('考研样例(本校认真): ' + JSON.stringify(selfK.slice(0, 3)))

rmSync(outdir, { recursive: true, force: true })
process.exit(errors.length ? 1 : 0)
