/**
 * 青大模拟器 · 完整版事件索引与抽取（v2 重构）
 * ---------------------------------------------------------------------------
 * 规则：
 * 1. 同一存档里，普通事件 / 校园快讯 / 假期事件 / 时代事件 / 随机生活事件全部只触发一次；
 *    已触发事件记录在 state.seen（裸事件 id），eventEligible 统一拦截。
 *    旧数据里的 repeatable 字段已废弃：不再按学年重复，避免同一存档反复刷到同一事件。
 * 2. 机制事件（四六级、补考、驾照、聚餐/刮刮乐、毕业抽票、考研/推免/考公）
 *    由状态驱动注入，带 mechanic: true，不受 seen 拦截，但各自有状态字段防重复。
 * 3. 同月事件按 order 排序（如 5 月 1 日封校在前、5 月 17 日解封在后）。
 * 4. 2018 级大二下 / 2019 级大一下（2020 春）居家学期只抽居家白名单事件。
 * 5. 池子抽干时不重复旧事件，宁可少发一条。
 */
import { DETAIL_FIXED_EVENTS as CORE_FIXED_EVENTS, DETAIL_RANDOM_EVENTS } from './adventureEventsCore.js'
import { DETAIL_MAJOR_EVENTS, DETAIL_NOSTALGIA_EVENTS, DETAIL_EGG_EVENTS } from './adventureEventsExtra.js'
import { DETAIL_LEGEND_EVENTS } from './adventureEventsLegends.js'
import { DETAIL_CALENDAR_EVENTS } from './adventureEventsCalendar.js'
import { DETAIL_STUDENT_LIFE_EVENTS } from './adventureEventsStudentLife.js'
import { DETAIL_TOURISM_EVENTS } from './adventureEventsTourism.js'
import { DETAIL_PROFESSIONAL_EVENTS } from './adventureEventsProfessional.js'
import { DETAIL_CAMPUS_EVENTS, MILITARY_2022_EVENT } from './adventureEventsCampus.js'
import { DETAIL_FLAVOR_EVENTS, PARTNER_EVENT } from './adventureEventsFlavor.js'
import { DETAIL_FLAVOR_MORE } from './adventureEventsFlavorMore.js'
import {
  MECHANISM_EVENTS, DETAIL_HOME_EVENTS, DETAIL_PARTY_EVENTS, DETAIL_LOTTERY_EVENTS
} from './adventureMechanisms.js'
import {
  DETAIL_MONTHLY_EVENTS,
  DETAIL_VACATION_EVENTS,
  DETAIL_LICENSE_EVENTS,
  DETAIL_TERM_STORY_EVENTS,
  MONTH_SPECIAL_FIXED,
  monthMatches
} from './adventureMonths.js'
import { DETAIL_STAGES, DETAIL_YEARS, totalStagesFor } from './adventureMajors.js'
import { campusOf, inferRoute, cetPassed, cet6Locked } from './adventureCareer.js'

/** 旧版本里已经被新机制取代 / 与设定冲突的事件：不再进入任何池子。 */
const REMOVED_IDS = new Set([
  'r_exam',
  'r_makeup',
  'cal_cet4',
  'cet_signup',
  'lottery_scratch',
  'vac_license_start',
  'vac_license_1',
  'vac_license_2',
  'vac_license_3',
  'vac_license_4',
  'vac_clinical_away',
  // 与固定 / 日历 / 快讯事件同名同题的重复随机事件：只保留更完整的那一条
  'r_library',
  'r_roommate',
  'r_double11',
  'r_volunteer',
  'r_defense',
  'r_grad_photo',
  'fl_canteen_spoon',
  'cal_graduation_trip'
])

function keep(e) {
  return e && e.id && !REMOVED_IDS.has(e.id)
}

/** 心动彩蛋：不再是「找对象系统」，只作为低权重的第四面墙彩蛋出现一次。 */
const PARTNER_EGG = {
  ...PARTNER_EVENT,
  random: true,
  weight: 1,
  mechanic: false,
  title: '一面之缘（彩蛋）',
  tags: Array.from(new Set([...(PARTNER_EVENT.tags || []).filter((t) => t !== 'flavor'), 'egg']))
}

/* ============================================================
   固定事件表 / 事件总索引
   ============================================================ */
const FIXED_EVENTS = {}
for (const e of Object.values(CORE_FIXED_EVENTS)) if (keep(e)) FIXED_EVENTS[e.id] = e
for (const e of DETAIL_LEGEND_EVENTS) if (keep(e)) FIXED_EVENTS[e.id] = e
for (const e of DETAIL_CALENDAR_EVENTS) if (keep(e)) FIXED_EVENTS[e.id] = e
for (const e of DETAIL_PROFESSIONAL_EVENTS) if (keep(e)) FIXED_EVENTS[e.id] = e
for (const e of DETAIL_TERM_STORY_EVENTS) if (keep(e)) FIXED_EVENTS[e.id] = e
for (const e of MECHANISM_EVENTS) if (keep(e)) FIXED_EVENTS[e.id] = e
for (const e of DETAIL_PARTY_EVENTS) if (keep(e)) FIXED_EVENTS[e.id] = e
for (const e of DETAIL_LOTTERY_EVENTS) if (keep(e)) FIXED_EVENTS[e.id] = e
for (const e of DETAIL_HOME_EVENTS) if (keep(e)) FIXED_EVENTS[e.id] = e
for (const e of DETAIL_LICENSE_EVENTS) if (keep(e)) FIXED_EVENTS[e.id] = e
if (keep(MILITARY_2022_EVENT)) FIXED_EVENTS[MILITARY_2022_EVENT.id] = MILITARY_2022_EVENT
FIXED_EVENTS[PARTNER_EGG.id] = PARTNER_EGG

export { FIXED_EVENTS as DETAIL_FIXED_EVENTS }

export const DETAIL_RANDOM_POOL = [
  ...DETAIL_RANDOM_EVENTS,
  ...DETAIL_MAJOR_EVENTS,
  ...DETAIL_NOSTALGIA_EVENTS,
  ...DETAIL_EGG_EVENTS,
  ...DETAIL_LEGEND_EVENTS,
  ...DETAIL_STUDENT_LIFE_EVENTS,
  ...DETAIL_TOURISM_EVENTS,
  ...DETAIL_PROFESSIONAL_EVENTS,
  ...DETAIL_CAMPUS_EVENTS,
  ...DETAIL_FLAVOR_EVENTS,
  ...DETAIL_FLAVOR_MORE,
  ...DETAIL_MONTHLY_EVENTS,
  ...DETAIL_TERM_STORY_EVENTS,
  PARTNER_EGG
].filter(keep)

export const DETAIL_VACATION_POOL = DETAIL_VACATION_EVENTS.filter(keep)

export const DETAIL_FLAVOR_POOL = [
  ...DETAIL_FLAVOR_EVENTS,
  ...DETAIL_FLAVOR_MORE,
  ...DETAIL_HOME_EVENTS
].filter((e) => keep(e) && e.flavor === true)

export const DETAIL_HOME_POOL = [
  ...DETAIL_HOME_EVENTS,
  ...DETAIL_CALENDAR_EVENTS.filter((e) => /^covid_2020_(online|home|return|final)$/.test(e.id)),
  ...DETAIL_NOSTALGIA_EVENTS.filter((e) => e.id === 'nostalgia_online')
].filter(keep)

const BY_ID = {}
for (const e of Object.values(FIXED_EVENTS)) BY_ID[e.id] = e
for (const e of DETAIL_RANDOM_POOL) if (!BY_ID[e.id]) BY_ID[e.id] = e
for (const e of DETAIL_VACATION_POOL) if (!BY_ID[e.id]) BY_ID[e.id] = e
for (const e of DETAIL_LICENSE_EVENTS) BY_ID[e.id] = e
if (!BY_ID[MILITARY_2022_EVENT.id]) BY_ID[MILITARY_2022_EVENT.id] = MILITARY_2022_EVENT

export function eventById(id) {
  return BY_ID[id] || null
}

/* ============================================================
   日期与居家学期
   ============================================================ */

/** 学期换算成公历年份：大一上=入学年，大一下=入学年+1，以此类推。 */
export function calendarYearOf(state) {
  const year = Number(state?.year) || 0
  const stage = Number(state?.stage) || 1
  return year + Math.floor(stage / 2)
}

/** 学期内月份换算成公历：秋季 9–12 月，春季 3–6 月。 */
export function calendarDateOf(state) {
  const year = Number(state?.year) || 0
  const stage = Number(state?.stage) || 1
  const month = Math.max(1, Math.min(4, Number(state?.month) || 1))
  const fall = stage % 2 === 1
  return {
    year: year + Math.floor(stage / 2),
    month: fall ? 8 + month : month + 2
  }
}

/** 居家学期（2020 春）：2019 级大一下、2018 级大二下。 */
export function isHomeTerm(state) {
  const y = Number(state?.year) || 0
  const s = Number(state?.stage) || 1
  return (y === 2019 && s === 2) || (y === 2018 && s === 4)
}

/** 居家学期的上课月份（寒假/暑假不按居家课堂处理）。 */
export function isHomeClassMonth(state) {
  return isHomeTerm(state) && (Number(state?.month) || 1) < 5
}

const HOME_ALLOWED = new Set([
  ...DETAIL_HOME_POOL.map((e) => e.id),
  'fl_campus_muster'
])

function dateNotBefore(date, target) {
  const [y, m] = target
  return date.year > y || (date.year === y && date.month >= m)
}

function dateBefore(date, target) {
  const [y, m] = target
  return date.year < y || (date.year === y && date.month < m)
}

/* ============================================================
   事件资格判断
   ============================================================ */
/** 事件去重键：非机制事件在一个存档里只触发一次（裸事件 id）。 */
export function eventSeenKey(e) {
  return e && e.id ? e.id : ''
}

export function eventEligible(e, state) {
  if (!e || !state) return false
  if (isHomeClassMonth(state) && !HOME_ALLOWED.has(e.id)) return false
  // 去重：非机制事件一旦触发过就不再出现；机制事件由各自状态字段防重复。
  if (!e.mechanic && Array.isArray(state.seen)) {
    if (state.seen.includes(eventSeenKey(e))) return false
  }
  if (Array.isArray(e.stage) && !e.stage.includes(Number(state.stage))) return false
  if (!monthMatches(e, state.month || 1)) return false
  if (e.season === 'winter' || e.season === 'summer') {
    const month = Number(state.month) || 1
    const stage = Number(state.stage) || 1
    const winter = month === 5 && stage % 2 === 1
    const summer = month === 5 && stage % 2 === 0
    if (e.season === 'winter' && !winter) return false
    if (e.season === 'summer' && !summer) return false
  }
  // 居家事件只在居家学期或寒暑假出现，不能漂到在校月份。
  const curMonth = Number(state.month) || 1
  const onVacation = curMonth >= 5
  if ((e.home || (e.tags || []).includes('home')) && !isHomeTerm(state) && !onVacation) return false
  const req = e.req || {}
  const flags = state.flags || []
  if (req.term === 'fall' && Number(state.stage) % 2 === 0) return false
  if (req.term === 'spring' && Number(state.stage) % 2 === 1) return false
  if (req.major && !req.major.includes(state.majorId)) return false
  if (req.notMajor && req.notMajor.includes(state.majorId)) return false
  if (req.yearMin != null && Number(state.year) < req.yearMin) return false
  if (req.yearMax != null && Number(state.year) > req.yearMax) return false
  if (req.intake != null) {
    const allowed = Array.isArray(req.intake) ? req.intake : [req.intake]
    if (!allowed.includes(Number(state.year))) return false
  }
  if (req.notIntake != null) {
    const blocked = Array.isArray(req.notIntake) ? req.notIntake : [req.notIntake]
    if (blocked.includes(Number(state.year))) return false
  }
  if (req.dormPlan != null) {
    const allowed = Array.isArray(req.dormPlan) ? req.dormPlan : [req.dormPlan]
    if (!allowed.includes(state.dormPlan)) return false
  }
  if (Array.isArray(req.notSemester)) {
    const y = Number(state.year)
    const s = Number(state.stage)
    if (req.notSemester.some((x) => Array.isArray(x) && Number(x[0]) === y && Number(x[1]) === s)) return false
  }
  if (req.sinceDate || req.beforeDate) {
    const date = calendarDateOf(state)
    if (req.sinceDate && !dateNotBefore(date, req.sinceDate)) return false
    if (req.beforeDate && !dateBefore(date, req.beforeDate)) return false
  }
  if (req.calendarYear != null) {
    const cy = calendarYearOf(state)
    const allowed = Array.isArray(req.calendarYear) ? req.calendarYear : [req.calendarYear]
    if (!allowed.includes(cy)) return false
  }
  if (req.notCalendarYear != null) {
    const cy = calendarYearOf(state)
    const blocked = Array.isArray(req.notCalendarYear) ? req.notCalendarYear : [req.notCalendarYear]
    if (blocked.includes(cy)) return false
  }
  if (req.campus != null) {
    const campus = campusOf(state)
    const allowed = Array.isArray(req.campus) ? req.campus : [req.campus]
    if (!allowed.includes(campus)) return false
  }
  if (req.route != null) {
    const route = state.route || inferRoute(flags)
    const allowed = Array.isArray(req.route) ? req.route : [req.route]
    if (!allowed.includes(route)) return false
  }
  if (req.notRoute != null) {
    const route = state.route || inferRoute(flags)
    const blocked = Array.isArray(req.notRoute) ? req.notRoute : [req.notRoute]
    if (blocked.includes(route)) return false
  }
  if (req.flag && !flags.includes(req.flag)) return false
  if (req.notFlag && flags.includes(req.notFlag)) return false
  if (req.flagAny && !req.flagAny.some((x) => flags.includes(x))) return false
  if (req.licensePassed && !state.license?.passed) return false
  if (req.licenseEnrolled && !flags.includes('license_enrolled')) return false
  if (req.licenseStep != null && Number(state.license?.step || 0) < req.licenseStep) return false
  if (req.romanceMin != null && Number(state.romance?.level || 0) < req.romanceMin) return false
  if (req.romanceMet && !state.romance?.met) return false
  if (req.notRomanceMet && state.romance?.met) return false
  if (req.min) {
    for (const k of Object.keys(req.min)) {
      if (Number(state.attrs?.[k] || 0) < req.min[k]) return false
    }
  }
  if (req.max) {
    for (const k of Object.keys(req.max)) {
      if (Number(state.attrs?.[k] || 0) > req.max[k]) return false
    }
  }
  if (req.moneyMin != null && Number(state.money || 0) < req.moneyMin) return false
  if (req.moneyMax != null && Number(state.money || 0) > req.moneyMax) return false
  return true
}

function pickWeighted(list) {
  const total = list.reduce((sum, e) => sum + (Number(e.weight) || 1), 0)
  let r = Math.random() * total
  for (const e of list) {
    r -= Number(e.weight) || 1
    if (r <= 0) return e
  }
  return list[list.length - 1]
}

/** 同月排序：数字小的在前。5.1 封校（501）必须早于 5.17 解封（517）。 */
export function eventOrder(e) {
  if (Number.isFinite(Number(e?.order))) return Number(e.order)
  const id = e?.id || ''
  if (e?.mechanic) {
    if (id === 'm_makeup_exam') return 2
    if (id === 'm_cet_signup') return 12
    if (id === 'm_baoyan_result') return 14
    if (id === 'm_civil_exam') return 18
    if (id === 'm_grad_ticket_draw') return 22
    if (id === 'm_grad_ticket_follow') return 24
    if (id === 'm_kaoyan_retest') return 26
    if (id === 'm_kaoyan_adjust') return 28
    if (id === 'm_license_start') return 20
    if (id === 'm_license_practice') return 22
    if (id === 'm_cet_score') return 30
    if (id === 'm_kaoyan_score') return 32
    if (e?.party) return 60
    if (e?.lotteryEvent) return 64
    return 50
  }
  if (id.startsWith('covid_2022_')) {
    if (id === 'covid_2022_spring') return 460
    if (id === 'covid_2022_lockdown') return 1
    if (id === 'covid_2022_unlock') return 999
    if (id === 'covid_2022_final') return 1000
  }
  if (id === 'fl_mayday_lockdown') return 2
  if (id === 'fl_mayday_normal') return 3
  if (id === 'fl_navy_day' || id === 'tour_navy_day') return 423
  if (id === 'fl_edg_2021') return 507
  if (id === 'fl_sewer_haoyuan') return 506
  if (id === 'night_run_2022') return 504
  if (e?.tags?.includes('party') || e?.party) return 60
  if (e?.lotteryEvent) return 64
  return 50
}

function sortQueue(list) {
  return list
    .map((e, idx) => ({ e, idx }))
    .sort((a, b) => eventOrder(a.e) - eventOrder(b.e) || a.idx - b.idx)
    .map((x) => x.e)
}

function ownYearEventIds(year) {
  const row = DETAIL_YEARS.find((y) => y.id === Number(year))
  return new Set(row?.events || [])
}

/** 从候选池里抽 count 个（全部未触发过）：优先本年级专属事件，再补通用随机。 */
function pickRandomEvents(pool, state, count) {
  const picked = []
  const exclude = new Set()
  const ownIds = ownYearEventIds(state.year)
  const ownPool = pool.filter((e) => ownIds.has(e.id) && !exclude.has(e.id) && !e.tags.includes('nostalgia') && !e.tags.includes('now'))
  if (ownPool.length && picked.length < count && (count - picked.length > 1 || Math.random() < 0.5)) {
    const e = pickWeighted(ownPool)
    picked.push(e)
    exclude.add(e.id)
  }
  const generalPool = pool.filter((e) => !exclude.has(e.id) && !e.tags.includes('nostalgia') && !e.tags.includes('now'))
  while (picked.length < count && generalPool.length) {
    const e = pickWeighted(generalPool)
    picked.push(e)
    exclude.add(e.id)
    const i = generalPool.indexOf(e)
    if (i >= 0) generalPool.splice(i, 1)
  }
  if (picked.length < count) {
    const rest = pool.filter((e) => !exclude.has(e.id))
    while (picked.length < count && rest.length) {
      const e = pickWeighted(rest)
      picked.push(e)
      exclude.add(e.id)
      const i = rest.indexOf(e)
      if (i >= 0) rest.splice(i, 1)
    }
  }
  return picked
}

/* ============================================================
   固定事件抽取
   ============================================================ */
function fixedForStage(state) {
  const stageCfg = DETAIL_STAGES[state.stage - 1] || DETAIL_STAGES[0]
  return (stageCfg.fixed || []).filter((id) => {
    const e = FIXED_EVENTS[id]
    return e && eventEligible(e, state)
  })
}

const FIXED_MONTH = {
  s1_start: 1,
  s1_clubs: 2,
  s1_dorm: 3,
  s1_final: 4,
  r_tieba_join: 1,
  s1b_return: 1,
  s1b_spring: 2,
  s1b_club: 3,
  s1b_final: 4,
  s2_move: 1,
  s2_major: 2,
  s2_lab: 3,
  s2_final: 4,
  s2b_return: 1,
  s2_contest: 2,
  s2b_final: 4,
  s3_intern: 1,
  s3_future: 2,
  s3_cert: 3,
  s3_final: 4,
  s3b_return: 1,
  s3_summer_camp: 2,
  s3_pressure: 3,
  s3_choice: 4,
  s4_thesis: 1,
  s4_kaoyan_apply: 2,
  s4_job: 2,
  s4_kaoyan: 3,
  s4_exam: 4,
  s4b_return: 1,
  s4_defense: 2,
  s4_trip: 3,
  s4_grad: 4,
  m_clinical_rotation: 1,
  m_rotation2: 2,
  m_rotation3: 3,
  m_rotation4: 4,
  m_return: 1,
  m_review: 2,
  m_match_prep: 3,
  m_clinical_match: 4
}

function monthOfFixed(e, idx) {
  if (e.month) return Array.isArray(e.month) ? e.month[0] : e.month
  if (FIXED_MONTH[e.id]) return FIXED_MONTH[e.id]
  if (/(final|exam|makeup|thesis|grad|match|choice)/.test(e.id)) return 4
  if (/trip|contest|pressure|future|job/.test(e.id)) return 3
  return (idx % 4) + 1
}

function fixedForMonth(state) {
  const month = Number(state.month) || 1
  const out = []
  const push = (e) => {
    if (!e) return
    if (out.some((x) => x.id === e.id)) return
    if (!eventEligible(e, state)) return
    out.push(e)
  }
  // 1) 学期主线固定事件（按月份）
  fixedForStage(state).forEach((id, i) => {
    const e = BY_ID[id]
    if (e && monthOfFixed(e, i) === month) push(e)
  })
  // 2) 手工登记的月份固定事件
  const special = MONTH_SPECIAL_FIXED[state.stage + '-' + month] || []
  for (const id of special) push(BY_ID[id])
  // 3) 真实时间线事件（疫情、空调、提前放假、夜跑等）
  for (const e of DETAIL_CALENDAR_EVENTS) {
    if (!e.month) continue
    if (monthMatches(e, month)) push(e)
  }
  // 4) 带 month 的时代事件（EDG、海军节、五一、618、黑神话等）
  for (const e of DETAIL_FLAVOR_EVENTS) {
    if (!e.month || e.flavor) continue
    if (monthMatches(e, month)) push(e)
  }
  return sortQueue(out)
}

/* ============================================================
   机制事件注入
   ============================================================ */
function isFinalStage(state) {
  return Number(state.stage) >= totalStagesFor(state.majorId)
}

function kaoyanRoute(state) {
  const r = state.route || ''
  return r === 'kaoyan_self' || r === 'kaoyan_out'
}

function needsCetSignup(state) {
  if (isHomeClassMonth(state)) return false
  if (Number(state.stage) < 2) return false
  // 最后学期（大四下 / 大五下）只有 3–6 月，没有查分月，不再组织报名
  if (isFinalStage(state)) return false
  const cet = state.cet || {}
  if (Number(cet.signupStage) === Number(state.stage)) return false
  // 刚过六级、这学期禁止刷分；已经过了四级又没过六级禁报期才报
  if (cet6Locked(state) && cetPassed(cet.cet4)) return false
  return true
}

function mechanismsForAcademicMonth(state) {
  const month = Number(state.month) || 1
  const ids = []
  const flags = state.flags || []
  const g = state.graduation || {}
  if (month === 1) {
    if ((state.makeupPending || []).some((x) => !x.done && Number(x.dueStage) <= Number(state.stage))) {
      ids.push('m_makeup_exam')
    }
    if (needsCetSignup(state)) ids.push('m_cet_signup')
    if (state.route === 'baoyan' && Number(state.stage) === 7 && !(state.baoyan || {}).done && month <= 2) {
      ids.push('m_baoyan_result')
    }
  }
  if (state.route === 'baoyan' && Number(state.stage) === 7 && (state.baoyan || {}).done && !(state.baoyan || {}).qualified && !(state.baoyan || {}).fallbackDone && month >= 3) {
    ids.push('m_baoyan_fallback')
  }
  if (kaoyanRoute(state)) {
    const k = state.kaoyan || {}
    if (isFinalStage(state)) {
      if (month <= 2 && k.scoreReady && k.result && k.result.passed && !k.admitted && !k.retestDone) {
        ids.push('m_kaoyan_retest')
      }
      if (k.scoreReady && !k.admitted && !k.adjustDone && !k.quit && ((k.result && !k.result.passed) || k.retestDone)) {
        ids.push('m_kaoyan_adjust')
      }
    }
  }
  if (flags.includes('civil_track') && isFinalStage(state) && month === 1 && !(state.civil || {}).done) {
    ids.push('m_civil_exam')
  }
  if (isFinalStage(state)) {
    if (month === 3 && !g.drawDone) ids.push('m_grad_ticket_draw')
    if (month === 4 && g.drawDone && !g.followDone) ids.push('m_grad_ticket_follow')
  }
  return ids
}

function nextVariant(pool, pointer) {
  if (!pool.length) return null
  const start = Math.abs(Number(pointer) || 0) % pool.length
  return pool[start]
}

/* ============================================================
   校园快讯
   ============================================================ */
function drawFlavorEvent(state, excludeIds, pool = DETAIL_FLAVOR_POOL) {
  const exclude = new Set(excludeIds || [])
  const list = pool.filter((e) =>
    e &&
    e.flavor === true &&
    !(e.tags || []).includes('partner') &&
    !exclude.has(e.id) &&
    eventEligible(e, state)
  )
  if (!list.length) return null
  return pickWeighted(list)
}

/* ============================================================
   居家学期（2020 春）专用抽取
   ============================================================ */
function drawHomeMonthEvents(state) {
  const month = Number(state.month) || 1
  const ids = []
  const entries = []
  const add = (e) => {
    if (!e || ids.includes(e.id)) return
    ids.push(e.id)
    entries.push(e)
  }
  // 1) 当月日历/居家固定事件（eventEligible 的居家白名单保证不会混入到校事件）
  for (const e of fixedForMonth(state)) if (!e.flavor) add(e)
  // 1.5) 居家学期开学补考（2020 春线上补考）：机制事件不进入随机池
  if (month === 1 && (state.makeupPending || []).some((x) => !x.done && Number(x.dueStage) <= Number(state.stage))) {
    add(BY_ID['m_makeup_exam'])
  }
  // 2) 居家专属事件池（一次性，不重复旧事件）
  const pool = DETAIL_HOME_POOL.filter((e) =>
    !e.flavor &&
    eventEligible(e, state) &&
    !ids.includes(e.id)
  )
  const picked = pickRandomEvents(pool, state, Math.max(0, 2 - ids.length))
  for (const e of picked) add(e)
  // 3) 居家快讯（从居家 flavor 池里抽，每月最多 1 条）
  const homeFlavorPool = DETAIL_FLAVOR_POOL.filter((e) => (e.tags || []).includes('home') || e.id === 'fl_campus_muster')
  const flavor = drawFlavorEvent(state, ids, homeFlavorPool)
  const all = sortQueue(entries.concat(flavor ? [flavor] : []))
  return all.map((e) => e.id)
}

/* ============================================================
   月度抽取
   ============================================================ */
function drawRegularMonthEvents(state) {
  const fixed = fixedForMonth(state)
  const fixedIds = fixed.map((e) => e.id)
  const entries = fixed.slice()
  const mechIds = mechanismsForAcademicMonth(state)
  for (const id of mechIds) {
    const e = BY_ID[id]
    if (e && !entries.some((x) => x.id === id)) entries.push(e)
  }
  const excludeIds = new Set(entries.map((e) => e.id))
  const pool = DETAIL_RANDOM_POOL.filter((e) =>
    e.random !== false &&
    !(e.tags || []).includes('flavor') &&
    !(e.tags || []).includes('vacation') &&
    !(e.tags || []).includes('license') &&
    !(e.tags || []).includes('party') &&
    !e.lotteryEvent &&
    !e.party &&
    !e.mechanic &&
    !excludeIds.has(e.id) &&
    eventEligible(e, state)
  )
  const need = Math.max(0, 3 - fixed.length)
  const picked = pickRandomEvents(pool, state, need)
  for (const e of picked) entries.push(e)
  // 校园快讯：每月最多 1 条，一次性
  const flavor = drawFlavorEvent(state, entries.map((e) => e.id))
  if (flavor) entries.push(flavor)
  // 社交月联动：聚餐 + 刮刮乐，必须在同一月出现
  if (state.lastBudget === 'social') {
    const party = nextVariant(DETAIL_PARTY_EVENTS, state.partyCount)
    const lottery = nextVariant(DETAIL_LOTTERY_EVENTS, state.lotteryPointer)
    if (party) entries.push(party)
    if (lottery) entries.push(lottery)
  }
  return sortQueue(entries).map((e) => e.id)
}

/** 假期事件：假期固定/时代事件 + 机制事件（驾照、查分）+ 一次性假期池 + 1 条快讯。 */
export function drawVacationEvents(state) {
  const entries = []
  const ids = new Set()
  const add = (e) => {
    if (!e || ids.has(e.id)) return
    if (!e.mechanic && !eventEligible(e, state)) return
    if (e.mechanic && !isMechanicAllowed(e, state)) return
    ids.add(e.id)
    entries.push(e)
  }
  const stage = Number(state.stage) || 1
  // 寒假先有「提前十五天抢票」，再有「年夜饭 / 走亲戚」，顺序由 order 固定。
  if (stage % 2 === 1) {
    add(BY_ID['vac_winter_home'])
    add(BY_ID['vac_new_year'])
  }
  // 假期也有固定事件：2022 级补军训钉在 2023 年 7 月（stage 2 · 暑假）。
  const special = MONTH_SPECIAL_FIXED[stage + '-5'] || []
  for (const id of special) add(BY_ID[id])
  // 假期档期里的时代事件：黑神话发售（2024 暑假）等。
  for (const e of DETAIL_FLAVOR_EVENTS) {
    if (e.flavor || !e.month || !monthMatches(e, 5)) continue
    add(e)
  }
  // 机制事件：驾照报名 / 练车、四六级查分、考研查分
  add(BY_ID['m_cet_score'])
  add(BY_ID['m_kaoyan_score'])
  if (!isFinalStage(state)) {
    if (!(state.flags || []).includes('license_enrolled') && !state.license?.passed) add(BY_ID['m_license_start'])
    else if (!state.license?.passed) add(BY_ID['m_license_practice'])
  }
  // 假期生活事件：一次性，抽干不重复
  const pool = DETAIL_VACATION_POOL.filter((e) =>
    e.random !== false &&
    !e.tags.includes('flavor') &&
    !e.tags.includes('license') &&
    eventEligible(e, state)
  )
  const want = entries.length >= 2 ? 1 : 2
  const picked = pickRandomEvents(pool, state, want)
  for (const e of picked) add(e)
  // 快讯：假期只抽假期 / 居家类，不能让「食堂阿姨多打一勺」漂到寒假。
  const vacationFlavorPool = DETAIL_FLAVOR_POOL.filter((e) =>
    (e.tags || []).includes('vacation') ||
    (e.tags || []).includes('home') ||
    e.season === 'winter' ||
    e.season === 'summer'
  )
  const flavor = drawFlavorEvent(state, Array.from(ids), vacationFlavorPool)
  if (flavor) entries.push(flavor)
  return sortQueue(entries).map((e) => e.id)
}

function isMechanicAllowed(e, state) {
  if (!e || !e.mechanic) return false
  if (Array.isArray(e.stage) && !e.stage.includes(Number(state.stage))) return false
  switch (e.id) {
    case 'm_cet_score': {
      const pending = (state.cet || {}).pending || []
      return pending.some((p) => !p.done && Number(p.dueStage) <= Number(state.stage))
    }
    case 'm_kaoyan_score': {
      if (!kaoyanRoute(state)) return false
      const k = state.kaoyan || {}
      return !!k.examTaken && !k.scoreReady && !k.quit && Number(state.month) === 5 && Number(state.stage) % 2 === 1
    }
    case 'm_license_start':
      return Number(state.month) === 5 && !isFinalStage(state) && !(state.flags || []).includes('license_enrolled')
    case 'm_license_practice':
      return Number(state.month) === 5 && !isFinalStage(state) && (state.flags || []).includes('license_enrolled') && !state.license?.passed
    default:
      return false
  }
}

/** 生成本月事件 id 队列。 */
export function drawMonthEvents(state) {
  const month = Number(state.month) || 1
  if (month >= 5) return drawVacationEvents(state)
  if (isHomeClassMonth(state)) return drawHomeMonthEvents(state)
  return drawRegularMonthEvents(state)
}

/** 修改器「重抽」：按当前月份重抽。 */
export function redrawRandomEvents(state, currentQueue) {
  const current = new Set(currentQueue || [])
  const seen = (state.seen || []).filter((id) => !current.has(id))
  return drawMonthEvents({ ...state, seen })
}
