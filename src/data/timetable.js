/**
 * @模块路径  src/data/timetable.js
 * @职责      课表展示配置：教务部作息时间、学期教学周起点、课程配色
 * @来源      作息时间来自青岛大学教务处《关于2026年部分节假日期间教学工作及作息时间安排的通知》
 *            （jwc.qdu.edu.cn/info/1009/6459.htm）：5月1日-9月30日春夏作息，10月1日-4月30日秋冬作息。
 */

export const PERIOD_TIMES = {
  spring: [
    ['08:00', '08:50'],
    ['09:00', '09:50'],
    ['10:10', '11:00'],
    ['11:10', '12:00'],
    ['14:00', '14:50'],
    ['15:00', '15:50'],
    ['16:00', '16:50'],
    ['17:00', '17:50'],
    ['19:00', '19:50'],
    ['20:00', '20:50'],
    ['21:00', '21:50'],
  ],
  autumn: [
    ['08:00', '08:50'],
    ['09:00', '09:50'],
    ['10:10', '11:00'],
    ['11:10', '12:00'],
    ['13:30', '14:20'],
    ['14:30', '15:20'],
    ['15:30', '16:20'],
    ['16:30', '17:20'],
    ['18:30', '19:20'],
    ['19:30', '20:20'],
    ['20:30', '21:20'],
  ],
}

export const PERIOD_ROWS = 10

/** 教学周起点：每学年按教务处校历维护，未收录的学期不显示周次日期 */
export const SEMESTER_STARTS = {
  '2026年秋季学期': '2026-09-07',
  '2027年春季学期': '2027-03-08',
}

export function isSpringSeason(date = new Date()) {
  const m = date.getMonth() + 1
  return m >= 5 && m <= 9
}

export function periodTimesOf(date = new Date()) {
  return isSpringSeason(date) ? PERIOD_TIMES.spring : PERIOD_TIMES.autumn
}

export function minutesOf(hhmm) {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

export function semesterStart(semester) {
  const s = SEMESTER_STARTS[semester]
  if (!s) return null
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** 当前教学周（1 起）；不在学期内或无起点数据时返回 0 */
export function teachingWeek(semester, now = new Date()) {
  const start = semesterStart(semester)
  if (!start) return 0
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const diff = Math.floor((day - start) / 86400000)
  if (diff < 0) return 0
  const week = Math.floor(diff / 7) + 1
  return week <= 20 ? week : 0
}

export function weekDateRange(semester, week) {
  const start = semesterStart(semester)
  if (!start || !week) return ''
  const from = new Date(start.getTime() + (week - 1) * 7 * 86400000)
  const to = new Date(from.getTime() + 6 * 86400000)
  const fmt = (d) => `${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
  return fmt(from) + ' – ' + fmt(to)
}

/**
 * 官方校历节点（来源：教务处《青岛大学2026~2027学年校历》
 * https://jwc.qdu.edu.cn/info/1005/6515.htm ，2026 年 4 月编制）。
 * 只收录校历明确写明日期的假期；元旦/清明/劳动/端午以学校当年通知为准，不在此处臆测。
 */
export const ACADEMIC_EVENTS = [
  {
    id: 'winter-2027',
    name: '寒假',
    nameEn: 'Winter Break',
    start: '2027-01-25',
    end: '2027-03-05',
    kind: 'vacation',
  },
  {
    id: 'summer-2027',
    name: '暑假',
    nameEn: 'Summer Break',
    start: '2027-07-26',
    end: '2027-09-03',
    kind: 'vacation',
  },
]

function parseDate(s) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** 最近的官方假期：进行中返回剩余天数，未开始返回倒计时天数；数据未覆盖时返回 null */
export function nextBreak(now = new Date()) {
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const ms = 86400000
  for (const ev of ACADEMIC_EVENTS) {
    const start = parseDate(ev.start)
    const end = parseDate(ev.end)
    if (day >= start && day <= end) {
      return { ...ev, ongoing: true, days: Math.max(0, Math.ceil((end - day) / ms)) }
    }
    if (day < start) {
      return { ...ev, ongoing: false, days: Math.ceil((start - day) / ms) }
    }
  }
  return null
}

export const COURSE_PALETTE = [
  '#1b66c9',
  '#0f766e',
  '#b45309',
  '#7c3aed',
  '#be123c',
  '#0369a1',
  '#4d7c0f',
  '#a16207',
  '#9333ea',
  '#0e7490',
]

export function courseColor(name) {
  const s = String(name || '')
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return COURSE_PALETTE[h % COURSE_PALETTE.length]
}

export function courseTint(name, alpha = 0.12) {
  const hex = courseColor(name)
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}
