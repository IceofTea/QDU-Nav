/**
 * 青大模拟器 · 完整版事件索引与抽取
 * ---------------------------------------------------------------------------
 * 学期固定主线按月份铺开；每月再从通用/专业池补 1 个随机生活事件。
 * 条件：stage / 月份 / 专业 / 年级 / flag / 属性下限；彩蛋事件权重低。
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
import {
  DETAIL_MONTHLY_EVENTS,
  DETAIL_VACATION_EVENTS,
  DETAIL_LICENSE_EVENTS,
  DETAIL_TERM_STORY_EVENTS,
  MONTH_SPECIAL_FIXED,
  monthMatches,
  licenseEventIdFor
} from './adventureMonths.js'
import { DETAIL_STAGES, DETAIL_YEARS } from './adventureMajors.js'
import { campusOf } from './adventureCareer.js'

const FIXED_EVENTS = { ...CORE_FIXED_EVENTS }
for (const e of DETAIL_LEGEND_EVENTS) FIXED_EVENTS[e.id] = e
for (const e of DETAIL_CALENDAR_EVENTS) FIXED_EVENTS[e.id] = e
// 专业线里少数事件按学期固定出现（如临床大五轮转、首学期贴吧入口）
for (const e of DETAIL_PROFESSIONAL_EVENTS) FIXED_EVENTS[e.id] = e
// 学期主线：每个学期 4 个学术月各一个固定事件
for (const e of DETAIL_TERM_STORY_EVENTS) FIXED_EVENTS[e.id] = e
// 校园生活扩展：延期军训等条件事件
FIXED_EVENTS[MILITARY_2022_EVENT.id] = MILITARY_2022_EVENT
// 100% 触发一次的心动事件，按存档时间注入
FIXED_EVENTS[PARTNER_EVENT.id] = PARTNER_EVENT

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
  ...DETAIL_MONTHLY_EVENTS,
  ...DETAIL_TERM_STORY_EVENTS
]

export const DETAIL_VACATION_POOL = [...DETAIL_VACATION_EVENTS]
for (const e of DETAIL_LICENSE_EVENTS) e.repeatable = true

const BY_ID = {}
for (const e of Object.values(FIXED_EVENTS)) BY_ID[e.id] = e
for (const e of DETAIL_RANDOM_POOL) BY_ID[e.id] = e
for (const e of DETAIL_VACATION_POOL) BY_ID[e.id] = e
for (const e of DETAIL_LICENSE_EVENTS) BY_ID[e.id] = e
BY_ID[MILITARY_2022_EVENT.id] = MILITARY_2022_EVENT
BY_ID[PARTNER_EVENT.id] = PARTNER_EVENT

export function eventById(id) {
  return BY_ID[id] || null
}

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

function dateNotBefore(date, target) {
  const [y, m] = target
  return date.year > y || (date.year === y && date.month >= m)
}

function dateBefore(date, target) {
  const [y, m] = target
  return date.year < y || (date.year === y && date.month < m)
}

export function eventEligible(e, state) {
  if (!e || !state) return false
  if (Array.isArray(e.stage) && !e.stage.includes(state.stage)) return false
  if (!monthMatches(e, state.month || 1)) return false
  // 2019 级大一下（2020 春）全程在家：寝室、运动会、旅游类事件不触发。
  if (Number(state.year) === 2019 && Number(state.stage) === 2) {
    const homeTags = e.tags || []
    if (homeTags.includes('dorm') || homeTags.includes('sports') || homeTags.includes('tourism')) return false
  }
  if (e.season === 'winter' || e.season === 'summer') {
    const month = Number(state.month) || 1
    const stage = Number(state.stage) || 1
    const winter = month === 5 && stage % 2 === 1
    const summer = month === 5 && stage % 2 === 0
    if (e.season === 'winter' && !winter) return false
    if (e.season === 'summer' && !summer) return false
  }
  const req = e.req || {}
  const flags = state.flags || []
  if (req.term === 'fall' && Number(state.stage) % 2 === 0) return false
  if (req.term === 'spring' && Number(state.stage) % 2 === 1) return false
  if (req.major && !req.major.includes(state.majorId)) return false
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
  // 指定「入学年级 + 学期」排除：用于 2019 级大一下（2020 春）全程在家，
  // 不让需要到校的事件（寝室、运动会、春游、四六级）误触发。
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
  if (req.flag && !flags.includes(req.flag)) return false
  if (req.notFlag && flags.includes(req.notFlag)) return false
  if (req.flagAny && !req.flagAny.some((x) => flags.includes(x))) return false
  if (req.licensePassed && !state.license?.passed) return false
  if (req.licenseEnrolled && !flags.includes('license_enrolled')) return false
  if (req.licenseStep != null && Number(state.license?.step || 0) < req.licenseStep) return false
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

function ownYearEventIds(year) {
  const row = DETAIL_YEARS.find((y) => y.id === Number(year))
  return new Set(row?.events || [])
}

/** 从候选池里抽 count 个：优先本年级专属事件，再补通用随机 */
function pickRandomEvents(pool, state, count) {
  const picked = []
  const exclude = new Set()

  const ownIds = ownYearEventIds(state.year)
  const ownPool = pool.filter((e) => ownIds.has(e.id) && !exclude.has(e.id))
  // 本年级专属事件优先，但只给一半概率：否则通用随机事件（翘课、点名、
  // 期末作弊等）会被专属事件长期挤掉，玩家很难遇到。
  if (ownPool.length && picked.length < count && (count - picked.length > 1 || Math.random() < 0.5)) {
    const e = pickWeighted(ownPool)
    picked.push(e)
    exclude.add(e.id)
  }

  const generalPool = pool.filter(
    (e) => !exclude.has(e.id) && !e.tags.includes('nostalgia') && !e.tags.includes('now')
  )
  while (picked.length < count && generalPool.length) {
    const e = pickWeighted(generalPool)
    picked.push(e)
    exclude.add(e.id)
    const i = generalPool.indexOf(e)
    if (i >= 0) generalPool.splice(i, 1)
  }

  // 通用池不够时，用其他怀旧/当下事件兜底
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

/** 固定事件里可能包含条件性校园传说，剩余名额用随机事件补足到 4 个 */
function fixedForStage(state) {
  const stageCfg = DETAIL_STAGES[state.stage - 1] || DETAIL_STAGES[0]
  return (stageCfg.fixed || []).filter((id) => {
    const e = FIXED_EVENTS[id]
    return e && eventEligible(e, state)
  })
}

/**
 * 随机池被 seen 抽干时的兜底：优先补未经历过的事件，仍不够才允许重复
 * 通用事件；传说 / 错误结局事件永不重复，避免二次误触。
 */
function fallbackRandom(state, fixed, excludeIds, count) {
  if (count <= 0) return []
  const seen = new Set(state.seen || [])
  const exclude = new Set(excludeIds || [])
  const eligible = DETAIL_RANDOM_POOL.filter((e) =>
    eventEligible(e, state) &&
    e.random !== false &&
    !(e.tags || []).includes('legend') &&
    !(e.tags || []).includes('flavor') &&
    !(e.tags || []).includes('vacation') &&
    !(e.tags || []).includes('license') &&
    !fixed.includes(e.id) &&
    !exclude.has(e.id)
  )
  const picked = pickRandomEvents(eligible.filter((e) => !seen.has(e.id)), state, count)
  if (picked.length < count) {
    const used = new Set(picked.map((e) => e.id))
    picked.push(...pickRandomEvents(eligible.filter((e) => !used.has(e.id)), state, count - picked.length))
  }
  return picked
}

/* ============================================================
   月度抽取：固定主线按月份铺开，每月再补 1 个随机生活事件
   ============================================================ */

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
  s2_love: 3,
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
  const seen = new Set(state.seen || [])
  const out = []
  fixedForStage(state).forEach((id, i) => {
    const e = BY_ID[id]
    if (!e) return
    if (monthOfFixed(e, i) === month && (e.repeatable || !seen.has(e.id))) out.push(e)
  })
  const special = MONTH_SPECIAL_FIXED[state.stage + '-' + month] || []
  for (const id of special) {
    const e = BY_ID[id]
    if (!e || (!e.repeatable && seen.has(e.id))) continue
    if (!eventEligible(e, state)) continue
    if (!out.some((x) => x.id === e.id)) out.push(e)
  }
  // 真实时间线事件：带 month 的按入学年级 + 公历 + 月份自动挂载，
  // 避免每个 stage-month 手工登记（疫情、提前放假、空调等）。
  for (const e of DETAIL_CALENDAR_EVENTS) {
    if (!e.month) continue
    if (!eventEligible(e, state)) continue
    if (!out.some((x) => x.id === e.id)) out.push(e)
  }
  // 快讯池里的时代事件（五一、海军节、618、校园跑恢复等）同样按公历挂载；
  // 纯快讯（flavor: true）留给每月固定的一条快讯位。
  for (const e of DETAIL_FLAVOR_EVENTS) {
    if (!e.month || e.flavor) continue
    if (!eventEligible(e, state)) continue
    if (!out.some((x) => x.id === e.id)) out.push(e)
  }
  return out
}

/** 假期事件：驾照链 + 假期固定事件 + 1 个假期生活事件。 */
export function drawVacationEvents(state) {
  const ids = []
  const stage = Number(state.stage) || 1
  const seen = new Set(state.seen || [])
  if (shouldInjectPartner(state)) ids.push(PARTNER_EVENT.id)
  // 假期也有固定事件：2022 级补军训钉在 2023 年 7 月（stage 2 · 暑假）。
  const special = MONTH_SPECIAL_FIXED[stage + '-5'] || []
  for (const id of special) {
    const e = BY_ID[id]
    if (!e || (!e.repeatable && seen.has(e.id))) continue
    if (!eventEligible(e, state)) continue
    if (!ids.includes(e.id)) ids.push(e.id)
  }
  // 假期档期里的时代事件：黑神话发售等。
  for (const e of DETAIL_FLAVOR_EVENTS) {
    if (e.flavor || !e.month || !monthMatches(e, 5)) continue
    if (!eventEligible(e, state)) continue
    if (!e.repeatable && seen.has(e.id)) continue
    if (!ids.includes(e.id)) ids.push(e.id)
  }
  const licId = licenseEventIdFor(state)
  const lic = licId ? BY_ID[licId] : null
  if (lic && eventEligible(lic, state)) ids.push(lic.id)
  const pool = DETAIL_VACATION_POOL.filter((e) =>
    eventEligible(e, state) &&
    e.random !== false &&
    !seen.has(e.id)
  )
  let picked = pickRandomEvents(pool, state, ids.length ? 2 : 3)
  if (!picked.length) {
    // 假期事件池被抽干时允许重复一个，保证每个月都有事发生。
    const all = DETAIL_VACATION_POOL.filter((e) => eventEligible(e, state) && e.random !== false)
    if (all.length) picked = pickRandomEvents(all, state, 1)
  }
  if (!ids.length && !picked.length) ids.push('vac_reading')
  const flavor = drawFlavorEvent(state, ids.concat(picked.map((e) => e.id)))
  return ids.concat(picked.map((e) => e.id), flavor ? [flavor.id] : [])
}

/** 每月一条校园快讯：独立于主线与普通随机，保证每个年级的密度一致。 */
function drawFlavorEvent(state, excludeIds) {
  const seen = new Set(state.seen || [])
  const exclude = new Set(excludeIds || [])
  const pool = DETAIL_FLAVOR_EVENTS.filter((e) =>
    e.flavor === true &&
    eventEligible(e, state) &&
    e.random !== false &&
    !(e.tags || []).includes('partner') &&
    !exclude.has(e.id) &&
    (e.repeatable || !seen.has(e.id))
  )
  if (!pool.length) return null
  return pickWeighted(pool)
}

function shouldInjectPartner(state) {
  const flags = state.flags || []
  if (flags.includes('partner_missed') || flags.includes('partner_chase') || flags.includes('partner_diary')) return false
  const seen = new Set(state.seen || [])
  if (seen.has(PARTNER_EVENT.id)) return false
  const at = Number(state.partnerAt) || 0
  return at > 0 && Number(state.absMonth || 0) >= at
}

/** 生成本月事件 id 队列：固定主线 + 一条校园快讯 + 随机补足到 4 条左右。 */
export function drawMonthEvents(state) {
  if ((Number(state.month) || 1) >= 5) return drawVacationEvents(state)
  const fixed = fixedForMonth(state)
  const fixedIds = fixed.map((e) => e.id)
  if (shouldInjectPartner(state) && !fixedIds.includes(PARTNER_EVENT.id)) {
    fixedIds.unshift(PARTNER_EVENT.id)
  }
  const seen = new Set(state.seen || [])
  const pool = DETAIL_RANDOM_POOL.filter((e) =>
    eventEligible(e, state) &&
    e.random !== false &&
    !(e.tags || []).includes('flavor') &&
    !(e.tags || []).includes('vacation') &&
    !(e.tags || []).includes('license') &&
    !(e.tags || []).includes('partner') &&
    !seen.has(e.id) &&
    !fixedIds.includes(e.id)
  )
  const need = Math.max(0, 3 - fixed.length)
  const picked = pickRandomEvents(pool, state, need)
  if (picked.length < need) {
    picked.push(...fallbackRandom(state, fixedIds, picked.map((e) => e.id), need - picked.length))
  }
  const flavor = drawFlavorEvent(state, fixedIds.concat(picked.map((e) => e.id)))
  return fixedIds.concat(picked.map((e) => e.id), flavor ? [flavor.id] : [])
}

/** 修改器「重抽」：按当前月份重抽，不改变固定主线。 */
export function redrawRandomEvents(state, currentQueue) {
  const current = new Set(currentQueue || [])
  const seen = (state.seen || []).filter((id) => !current.has(id))
  return drawMonthEvents({ ...state, seen })
}
