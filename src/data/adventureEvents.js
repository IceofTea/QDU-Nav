/**
 * 青大奇遇记 · 完整版事件索引与抽取
 * ---------------------------------------------------------------------------
 * 每学期 2 个固定主线 + 2 个随机事件（优先年级专属，再通用池）。
 * 条件：stage / 专业 / 年级 / flag / 属性下限；彩蛋事件权重低。
 */
import { DETAIL_FIXED_EVENTS as CORE_FIXED_EVENTS, DETAIL_RANDOM_EVENTS } from './adventureEventsCore.js'
import { DETAIL_MAJOR_EVENTS, DETAIL_NOSTALGIA_EVENTS, DETAIL_EGG_EVENTS } from './adventureEventsExtra.js'
import { DETAIL_LEGEND_EVENTS } from './adventureEventsLegends.js'
import { DETAIL_CALENDAR_EVENTS } from './adventureEventsCalendar.js'
import { DETAIL_STUDENT_LIFE_EVENTS } from './adventureEventsStudentLife.js'
import { DETAIL_TOURISM_EVENTS } from './adventureEventsTourism.js'
import { DETAIL_PROFESSIONAL_EVENTS } from './adventureEventsProfessional.js'
import { DETAIL_STAGES, DETAIL_YEARS } from './adventureMajors.js'

const FIXED_EVENTS = { ...CORE_FIXED_EVENTS }
for (const e of DETAIL_LEGEND_EVENTS) FIXED_EVENTS[e.id] = e
for (const e of DETAIL_CALENDAR_EVENTS) FIXED_EVENTS[e.id] = e
// 专业线里少数事件按学期固定出现（如临床大五轮转、首学期贴吧入口）
for (const e of DETAIL_PROFESSIONAL_EVENTS) FIXED_EVENTS[e.id] = e

export { FIXED_EVENTS as DETAIL_FIXED_EVENTS }

export const DETAIL_RANDOM_POOL = [
  ...DETAIL_RANDOM_EVENTS,
  ...DETAIL_MAJOR_EVENTS,
  ...DETAIL_NOSTALGIA_EVENTS,
  ...DETAIL_EGG_EVENTS,
  ...DETAIL_LEGEND_EVENTS,
  ...DETAIL_STUDENT_LIFE_EVENTS,
  ...DETAIL_TOURISM_EVENTS,
  ...DETAIL_PROFESSIONAL_EVENTS
]

const BY_ID = {}
for (const e of Object.values(FIXED_EVENTS)) BY_ID[e.id] = e
for (const e of DETAIL_RANDOM_POOL) BY_ID[e.id] = e

export function eventById(id) {
  return BY_ID[id] || null
}

/** 学期换算成公历年份：大一上=入学年，大一下=入学年+1，以此类推。 */
export function calendarYearOf(state) {
  const year = Number(state?.year) || 0
  const stage = Number(state?.stage) || 1
  return year + Math.floor(stage / 2)
}

export function eventEligible(e, state) {
  if (!e || !state) return false
  if (Array.isArray(e.stage) && !e.stage.includes(state.stage)) return false
  const req = e.req || {}
  if (req.major && !req.major.includes(state.majorId)) return false
  if (req.yearMin != null && Number(state.year) < req.yearMin) return false
  if (req.yearMax != null && Number(state.year) > req.yearMax) return false
  if (req.calendarYear != null && calendarYearOf(state) !== req.calendarYear) return false
  if (req.flag && !(state.flags || []).includes(req.flag)) return false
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
  if (ownPool.length && picked.length < count) {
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
    !fixed.includes(e.id) &&
    !exclude.has(e.id) &&
    !(e.tags || []).includes('legend')
  )
  const picked = pickRandomEvents(eligible.filter((e) => !seen.has(e.id)), state, count)
  if (picked.length < count) {
    const used = new Set(picked.map((e) => e.id))
    picked.push(...pickRandomEvents(eligible.filter((e) => !used.has(e.id)), state, count - picked.length))
  }
  return picked
}

function randomCountFor(fixed) {
  // 固定事件可能因真实时间线 / 校园传说增加到 3–4 条；始终保证每学期 4 个事件。
  return Math.max(0, 4 - fixed.length)
}

/**
 * 生成本学期事件 id 队列。
 * @param {object} state { stage, majorId, year, flags, attrs, seen }
 * @returns {string[]}
 */
export function drawSemesterEvents(state) {
  const fixed = fixedForStage(state)
  const pool = DETAIL_RANDOM_POOL.filter(
    (e) => eventEligible(e, state) &&
      !(state.seen || []).includes(e.id) &&
      !fixed.includes(e.id)
  )
  const picked = pickRandomEvents(pool, state, randomCountFor(fixed))
  const need = 4 - fixed.length - picked.length
  if (need > 0) {
    picked.push(...fallbackRandom(state, fixed, picked.map((e) => e.id), need))
  }
  return fixed.concat(picked.map((e) => e.id))
}

/** 修改器「重抽」：保留固定主线与条件传说，重抽随机事件 */
export function redrawRandomEvents(state, currentQueue) {
  const fixed = fixedForStage(state)
  const currentRandom = (currentQueue || []).filter((id) => !fixed.includes(id))
  const exclude = new Set([...(state.seen || []), ...currentRandom])
  const pool = DETAIL_RANDOM_POOL.filter(
    (e) => eventEligible(e, state) && !exclude.has(e.id) && !fixed.includes(e.id)
  )
  const picked = pickRandomEvents(pool, state, randomCountFor(fixed))
  const need = 4 - fixed.length - picked.length
  if (need > 0) {
    picked.push(...fallbackRandom(state, fixed, [...picked.map((e) => e.id), ...currentRandom], need))
  }
  if (!picked.length) return fixed.length ? fixed : currentQueue
  return fixed.concat(picked.map((e) => e.id))
}
