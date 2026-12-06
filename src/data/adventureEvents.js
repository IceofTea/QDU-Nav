/**
 * 青大奇遇记 · 详细版事件索引与抽取
 * ---------------------------------------------------------------------------
 * 每学期 2 个固定主线 + 2 个随机事件（优先年级专属，再通用池）。
 * 条件：stage / 专业 / 年级 / flag / 属性下限；彩蛋事件权重低。
 */
import { DETAIL_FIXED_EVENTS, DETAIL_RANDOM_EVENTS } from './adventureEventsCore.js'
import { DETAIL_MAJOR_EVENTS, DETAIL_NOSTALGIA_EVENTS, DETAIL_EGG_EVENTS } from './adventureEventsExtra.js'
import { DETAIL_STAGES, DETAIL_YEARS } from './adventureMajors.js'

export { DETAIL_FIXED_EVENTS }

export const DETAIL_RANDOM_POOL = [
  ...DETAIL_RANDOM_EVENTS,
  ...DETAIL_MAJOR_EVENTS,
  ...DETAIL_NOSTALGIA_EVENTS,
  ...DETAIL_EGG_EVENTS
]

const BY_ID = {}
for (const e of Object.values(DETAIL_FIXED_EVENTS)) BY_ID[e.id] = e
for (const e of DETAIL_RANDOM_POOL) BY_ID[e.id] = e

export function eventById(id) {
  return BY_ID[id] || null
}

export function eventEligible(e, state) {
  if (!e || !state) return false
  if (Array.isArray(e.stage) && !e.stage.includes(state.stage)) return false
  const req = e.req || {}
  if (req.major && !req.major.includes(state.majorId)) return false
  if (req.yearMin != null && Number(state.year) < req.yearMin) return false
  if (req.yearMax != null && Number(state.year) > req.yearMax) return false
  if (req.flag && !(state.flags || []).includes(req.flag)) return false
  if (req.min) {
    for (const k of Object.keys(req.min)) {
      if (Number(state.attrs?.[k] || 0) < req.min[k]) return false
    }
  }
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

/** 从候选池里抽 2 个：优先本年级专属事件，再补通用随机 */
function pickTwoRandom(pool, state) {
  const picked = []
  const exclude = new Set()

  const ownIds = ownYearEventIds(state.year)
  const ownPool = pool.filter((e) => ownIds.has(e.id) && !exclude.has(e.id))
  if (ownPool.length) {
    const e = pickWeighted(ownPool)
    picked.push(e)
    exclude.add(e.id)
  }

  const generalPool = pool.filter(
    (e) => !exclude.has(e.id) && !e.tags.includes('nostalgia') && !e.tags.includes('now')
  )
  while (picked.length < 2 && generalPool.length) {
    const e = pickWeighted(generalPool)
    picked.push(e)
    exclude.add(e.id)
    const i = generalPool.indexOf(e)
    if (i >= 0) generalPool.splice(i, 1)
  }

  // 通用池不够时，用其他怀旧/当下事件兜底
  if (picked.length < 2) {
    const rest = pool.filter((e) => !exclude.has(e.id))
    while (picked.length < 2 && rest.length) {
      const e = pickWeighted(rest)
      picked.push(e)
      exclude.add(e.id)
      const i = rest.indexOf(e)
      if (i >= 0) rest.splice(i, 1)
    }
  }
  return picked
}

/**
 * 生成本学期事件 id 队列。
 * @param {object} state { stage, majorId, year, flags, attrs, seen }
 * @returns {string[]}
 */
export function drawSemesterEvents(state) {
  const stageCfg = DETAIL_STAGES[state.stage - 1] || DETAIL_STAGES[0]
  const fixed = (stageCfg.fixed || []).filter((id) => {
    const e = DETAIL_FIXED_EVENTS[id]
    return e && eventEligible(e, state)
  })

  const pool = DETAIL_RANDOM_POOL.filter(
    (e) => eventEligible(e, state) && !(state.seen || []).includes(e.id)
  )
  const picked = pickTwoRandom(pool, state)
  return fixed.concat(picked.map((e) => e.id))
}

/** 修改器「重抽」：保留固定主线，重抽 2 个随机事件 */
export function redrawRandomEvents(state, currentQueue) {
  const stageCfg = DETAIL_STAGES[state.stage - 1] || DETAIL_STAGES[0]
  const fixed = (stageCfg.fixed || []).filter((id) => DETAIL_FIXED_EVENTS[id])
  const currentRandom = (currentQueue || []).filter((id) => !fixed.includes(id))
  const exclude = new Set([...(state.seen || []), ...currentRandom])
  const pool = DETAIL_RANDOM_POOL.filter(
    (e) => eventEligible(e, state) && !exclude.has(e.id)
  )
  if (!pool.length) return currentQueue
  const picked = pickTwoRandom(pool, state)
  if (picked.length < 2) return currentQueue
  return fixed.concat(picked.map((e) => e.id))
}
