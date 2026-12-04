<script setup>
/** 课程表：我的课表（导入 / 班级保存）+ 全校班级·教室·教师课表查询 */
import { ref, shallowRef, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { apiFetch } from '../api/index.js'
import { loadSnap } from '../api/localCourse.js'
import { loadTimetableMeta, loadTermRows } from '../api/termTimetable.js'
import { normRoom, clsSplit, profOf, parseWeeks, mergeCourseWeeks } from '../utils/course.js'
import { fmtTime } from '../utils/format.js'
import { useI18n } from '../i18n/index.js'
import { setNavContext } from '../stores/navContext.js'
import {
  PERIOD_ROWS,
  periodTimesOf,
  minutesOf,
  semesterStart,
  teachingWeek,
  weekDateRange,
  courseColor,
  courseTint,
  nextBreak,
} from '../data/timetable.js'

const { t, lang } = useI18n()

const emit = defineEmits(['back', 'open'])

const IMPORT_KEY = 'nav_imported_courses'
const MYCLASS_KEY = 'nav_my_class'

const mainTab = ref('mine')
const tab = ref('class')
const kw = ref('')
const myKw = ref('')
const snap = ref(null)
const termRows = shallowRef([])
const loading = ref(true)
const opened = ref(null)
const term = ref('')
const weekFilter = ref('')
const myWeekFilter = ref('')

const imported = ref([])
const myClass = ref(null)
const toast = ref('')

const now = ref(new Date())
let tick = null
onMounted(() => { tick = setInterval(() => { now.value = new Date() }, 1000) })
onUnmounted(() => clearInterval(tick))
const mounted = ref(false)
const gridWrap = ref(null)

const dayNames = computed(() => [t('common.mon'), t('common.tue'), t('common.wed'), t('common.thu'), t('common.fri'), t('common.sat'), t('common.sun')])
const todayWeekday = computed(() => { const d = now.value.getDay(); return d === 0 ? 7 : d })

function readJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback } catch { return fallback }
}
function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* noop */ }
}

function loadMine() {
  const cls = readJSON(MYCLASS_KEY, null)
  myClass.value = cls && Array.isArray(cls.rows) ? cls : null
  const list = readJSON(IMPORT_KEY, [])
  imported.value = Array.isArray(list) ? list : []
}

onMounted(async () => {
  loadMine()
  const mm = await loadTimetableMeta()
  if (mm && mm.semesters && mm.semesters.length) {
    snap.value = mm
    const cur = mm.semesters.find((s) => s.semester === mm.currentSemester) || mm.semesters[0]
    term.value = cur.semester
    const d = await loadTermRows(cur.file)
    termRows.value = d.rows || []
  } else {
    const d = await loadSnap()
    snap.value = d
    termRows.value = d?.rows || []
    term.value = d?.courseTable?.semester || ''
  }
  loading.value = false
  nextTick(() => { mounted.value = true })
  if (window.matchMedia && window.matchMedia('(max-width: 640px)').matches) viewMode.value = 'list'
  if (currentWeek.value && (!myWeeks.value.length || myWeeks.value.includes(currentWeek.value))) {
    myWeekFilter.value = String(currentWeek.value)
  }
})

const semester = computed(() => snap.value?.courseTable?.semester || '')

const semesters = computed(() => {
  const s = snap.value?.courseTables?.map((t) => t.semester) || []
  return s.length ? s : [semester.value]
})

const curRows = computed(() => termRows.value)

const rooms = computed(() => [...new Set(curRows.value.map((r) => r.r && normRoom(r.r)).filter(Boolean))].sort())
const teachers = computed(() => [...new Set(curRows.value.map((r) => r.t).filter(Boolean))])

const sourceName = computed(() => (tab.value === 'class' ? t('timetable.class') : tab.value === 'room' ? t('timetable.classroom') : t('timetable.teacher')))

const singleClasses = computed(() => {
  const set = new Set()
  for (const r of curRows.value) clsSplit(r.cls).forEach((c) => set.add(c))
  return [...set].sort((a, b) => {
    const y = (s) => Number((s.match(/^2\d/) || [0])[0])
    return y(b) - y(a) || a.localeCompare(b, 'zh')
  })
})
const years = computed(() => [...new Set(singleClasses.value.map((c) => (c.match(/^2\d/) || [])[0]).filter(Boolean))].sort().reverse())
const profs = computed(() => {
  const m = {}
  for (const c of singleClasses.value) {
    const p = profOf(c)
    if (p) m[p] = (m[p] || 0) + 1
  }
  return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([p]) => p)
})
const gradeFilter = ref('')
const profFilter = ref('')

const result = computed(() => {
  const k = kw.value.trim()
  if (tab.value === 'class') {
    let list = singleClasses.value
    if (gradeFilter.value) list = list.filter((c) => c.startsWith(gradeFilter.value))
    if (profFilter.value) list = list.filter((c) => profOf(c) === profFilter.value)
    if (k) {
      const pre = list.filter((c) => c.startsWith(k))
      list = pre.length ? pre : list.filter((c) => c.includes(k))
    }
    return list
  }
  const src = tab.value === 'room' ? rooms.value : teachers.value
  return k ? src.filter((x) => x.includes(k)) : src
})

const resultItems = computed(() => result.value.map((name) => ({ name, count: counts.value.get(name) || 0 })))

const PAGE_SIZE = 10
const page = ref(1)
const expandAll = ref(false)
const pageCount = computed(() => Math.max(1, Math.ceil(resultItems.value.length / PAGE_SIZE)))
const shown = computed(() =>
  expandAll.value
    ? resultItems.value
    : resultItems.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE)
)
function toggleExpand() {
  expandAll.value = !expandAll.value
}

const pageNos = computed(() => {
  const total = pageCount.value
  if (expandAll.value || total <= 7) {
    return expandAll.value ? [] : Array.from({ length: total }, (_, i) => i + 1)
  }
  const cur = page.value
  const nums = [...new Set([1, 2, total - 1, total, cur - 1, cur, cur + 1])]
    .filter((p) => p >= 1 && p <= total)
    .sort((a, b) => a - b)
  const out = []
  let prev = 0
  for (const p of nums) {
    if (p - prev > 1) out.push('…')
    out.push(p)
    prev = p
  }
  return out
})
const jumpPage = ref('')
function goPage(n) {
  const num = Math.floor(Number(n))
  if (!Number.isFinite(num)) return
  page.value = Math.max(1, Math.min(pageCount.value, num))
  jumpPage.value = ''
}

watch([kw, gradeFilter, profFilter, tab, term], () => {
  page.value = 1
  expandAll.value = false
})

function switchTab(t) {
  tab.value = t
  gradeFilter.value = ''
  profFilter.value = ''
  page.value = 1
  expandAll.value = false
}

async function switchTerm(t) {
  term.value = t
  kw.value = ''
  gradeFilter.value = ''
  profFilter.value = ''
  opened.value = null
  page.value = 1
  expandAll.value = false
  const mm = snap.value
  const cur = mm?.semesters?.find((s) => s.semester === t)
  if (cur) {
    const d = await loadTermRows(cur.file)
    termRows.value = d.rows || []
  }
}

const counts = computed(() => {
  const rows = curRows.value
  const m = new Map()
  const mode = tab.value
  if (mode === 'class') {
    for (const r of rows) {
      for (const c of clsSplit(r.cls)) m.set(c, (m.get(c) || 0) + 1)
    }
  } else if (mode === 'room') {
    for (const r of rows) {
      const k = normRoom(r.r)
      if (k) m.set(k, (m.get(k) || 0) + 1)
    }
  } else {
    for (const r of rows) if (r.t) m.set(r.t, (m.get(r.t) || 0) + 1)
  }
  return m
})

function coursesOf(obj) {
  const rows = curRows.value
  if (tab.value === 'class') return rows.filter((r) => clsSplit(r.cls).includes(obj))
  if (tab.value === 'room') return rows.filter((r) => normRoom(r.r) === obj)
  return rows.filter((r) => r.t === obj)
}

function open(obj) {
  // 单双周/分段周在总表里是多行，先并成一行完整周次再展示与保存
  const list = mergeCourseWeeks(coursesOf(obj))
  const days = {}
  for (const co of list) {
    if (!days[co.d]) days[co.d] = []
    days[co.d].push(co)
  }
  opened.value = { name: obj, mode: tab.value, count: list.length, days }
  weekFilter.value = ''
  myKw.value = ''
}

const weekOptions = computed(() => {
  if (!opened.value) return []
  const s = new Set()
  for (const d of Object.values(opened.value.days)) for (const co of d) parseWeeks(co.w).forEach((n) => s.add(n))
  return [...s].sort((a, b) => a - b)
})

function inWeek(r, week) {
  const w = Number(week)
  if (!w || !r.w) return true
  return parseWeeks(r.w).has(w)
}

const myRows = computed(() => {
  // 合并同课不同周次段（单双周/分段周），避免后一段被当成重复记录丢掉
  const merged = mergeCourseWeeks([
    ...(myClass.value?.rows || []),
    ...imported.value.map((r) => ({ ...r, w: r.w || '' })),
  ])
  return merged.sort((a, b) => a.d - b.d || a.s - b.s || (a.c < b.c ? -1 : a.c > b.c ? 1 : 0))
})

const mineSemester = computed(() => myClass.value?.term || term.value || semester.value)
const activeSemester = computed(() => mainTab.value === 'mine' ? mineSemester.value : (term.value || semester.value))
const currentWeek = computed(() => teachingWeek(mineSemester.value, now.value))

const myWeeks = computed(() => {
  const s = new Set()
  for (const r of myClass.value?.rows || []) parseWeeks(r.w).forEach((n) => s.add(n))
  return [...s].sort((a, b) => a - b)
})

const activeWeek = computed(() => mainTab.value === 'mine' ? myWeekFilter.value : weekFilter.value)

const myFilteredRows = computed(() => {
  const k = myKw.value.trim()
  return myRows.value.filter((r) => {
    if (!inWeek(r, myWeekFilter.value)) return false
    if (!k) return true
    return [r.c, r.t, r.r, r.cls].some((x) => String(x || '').includes(k))
  })
})

const schoolRows = computed(() => opened.value ? Object.values(opened.value.days).flat() : [])
const schoolVisibleRows = computed(() => schoolRows.value.filter((r) => inWeek(r, weekFilter.value)))

const gridRows = computed(() => mainTab.value === 'mine' ? myFilteredRows.value : schoolVisibleRows.value)

const gridMatrix = computed(() => {
  const m = {}
  for (let d = 1; d <= 7; d++) {
    for (let p = 1; p <= PERIOD_ROWS; p++) {
      m[d + '-' + p] = gridRows.value.find((r) => r.d === d && p >= r.s && p <= r.e) || null
    }
  }
  return m
})
function cell(day, period) { return gridMatrix.value[day + '-' + period] }
function spanOf(co) { return co ? co.e - co.s + 1 : 1 }
function merged(day, period) {
  const co = cell(day, period)
  return co && period > co.s
}
function colorOf(co) { return courseColor(co?.c) }
function tintOf(co) { return courseTint(co?.c) }
function weekText(co) {
  if (!co) return ''
  return co.w ? t('timetable.weekLabel', { n: co.w }) : t('timetable.everyWeek')
}

const timesOfDay = computed(() => periodTimesOf(now.value))
function periodTime(p) {
  const pair = timesOfDay.value[p - 1] || ['', '']
  return { start: pair[0], end: pair[1] }
}
const clockLabel = computed(() => String(now.value.getHours()).padStart(2, '0') + ':' + String(now.value.getMinutes()).padStart(2, '0'))

function dayDateLabel(day) {
  const start = semesterStart(activeSemester.value)
  const wk = Number(activeWeek.value) || currentWeek.value
  if (!start || !wk) return ''
  const d = new Date(start.getTime() + (wk - 1) * 7 * 86400000 + (day - 1) * 86400000)
  return (d.getMonth() + 1) + '.' + d.getDate()
}
function isTodayCol(day) { return day === todayWeekday.value }

const timeLineStyle = computed(() => {
  if (!mounted.value || !gridWrap.value) return null
  if (!activeWeek.value || Number(activeWeek.value) !== currentWeek.value) return null
  const wrap = gridWrap.value
  const table = wrap.querySelector('.tt-table')
  const th = table?.querySelector(`th[data-day="${todayWeekday.value}"]`)
  if (!table || !th) return null
  const tmin = now.value.getHours() * 60 + now.value.getMinutes()
  const times = timesOfDay.value
  const first = minutesOf(times[0][0])
  const last = minutesOf(times[times.length - 1][1])
  if (tmin < first || tmin > last) return null
  const wrapRect = wrap.getBoundingClientRect()
  let top = null
  for (let i = 0; i < times.length; i++) {
    const s = minutesOf(times[i][0])
    const e = minutesOf(times[i][1])
    if (tmin >= s && tmin <= e) {
      const tr = table.querySelector(`tr[data-period="${i + 1}"]`)
      if (tr) {
        const r = tr.getBoundingClientRect()
        top = (r.top - wrapRect.top) + ((tmin - s) / (e - s)) * r.height
      }
      break
    }
  }
  if (top === null) {
    for (let i = times.length - 1; i >= 0; i--) {
      const e = minutesOf(times[i][1])
      if (tmin > e) {
        const tr = table.querySelector(`tr[data-period="${i + 1}"]`)
        if (tr) top = tr.getBoundingClientRect().bottom - wrapRect.top
        break
      }
    }
  }
  if (top === null) return null
  const rect = th.getBoundingClientRect()
  return { top: top + 'px', left: (rect.left - wrapRect.left) + 'px', width: rect.width + 'px' }
})

const todayCourses = computed(() => {
  const wk = currentWeek.value
  return myRows.value.filter((r) => r.d === todayWeekday.value && inWeek(r, wk)).sort((a, b) => a.s - b.s)
})

function weekNoForDate(d) {
  const start = semesterStart(mineSemester.value)
  if (!start) return ''
  const day = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const diff = Math.floor((day - start) / 86400000)
  if (diff < 0) return ''
  return Math.floor(diff / 7) + 1
}

const nextInfo = computed(() => {
  if (!myRows.value.length) return null
  const nowD = now.value
  const nowMin = nowD.getHours() * 60 + nowD.getMinutes()
  for (const co of todayCourses.value) {
    const s = minutesOf(periodTime(co.s).start)
    const e = minutesOf(periodTime(co.e).end)
    if (nowMin >= s && nowMin <= e) {
      return { co, ongoing: true, when: t('timetable.ongoingNow'), meta: dayNames.value[co.d - 1] + ' · ' + t('timetable.period') + ' ' + co.s + '–' + co.e }
    }
  }
  for (let off = 0; off < 14; off++) {
    const d = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate() + off)
    const wd = d.getDay() || 7
    const wk = weekNoForDate(d)
    const list = myRows.value
      .filter((r) => r.d === wd && inWeek(r, wk))
      .map((r) => ({ co: r, start: minutesOf(periodTimesOf(d)[r.s - 1]?.[0] || '23:59') }))
      .filter((x) => off > 0 || x.start > nowMin)
      .sort((a, b) => a.start - b.start)
    if (list.length) {
      const item = list[0]
      const diffMin = off === 0 ? item.start - nowMin : 0
      const when = item.co.d === todayWeekday.value && off === 0
        ? (diffMin >= 60 ? t('timetable.startsInHour', { h: Math.floor(diffMin / 60), m: diffMin % 60 }) : t('timetable.startsInMin', { n: diffMin }))
        : ''
      return { co: item.co, ongoing: false, when, meta: dayNames.value[item.co.d - 1] + ' · ' + t('timetable.period') + ' ' + item.co.s + '–' + item.co.e }
    }
  }
  return null
})

const myCourseCount = computed(() => new Set(myRows.value.map((r) => r.c)).size)
const mySectionCount = computed(() => myRows.value.reduce((s, r) => s + (r.e - r.s + 1), 0))
const myTodayCount = computed(() => todayCourses.value.length)

/** 最近一次官方假期倒计时（校历数据未覆盖时返回 null，不臆测日期） */
const breakInfo = computed(() => {
  const ev = nextBreak(now.value)
  if (!ev) return null
  return {
    name: lang.value === 'en' ? ev.nameEn : ev.name,
    ongoing: ev.ongoing,
    days: ev.days,
    start: ev.start,
  }
})

/** 今日空闲区间：把已排课程占用的节次取反后合并为连续段 */
const todayFreeRanges = computed(() => {
  const busy = new Set()
  for (const co of todayCourses.value) for (let p = co.s; p <= co.e; p++) busy.add(p)
  const out = []
  let from = 0
  for (let p = 1; p <= PERIOD_ROWS; p++) {
    if (!busy.has(p)) { if (!from) from = p }
    else if (from) { out.push([from, p - 1]); from = 0 }
  }
  if (from) out.push([from, PERIOD_ROWS])
  return out
})

const todayFreeText = computed(() => {
  if (!todayCourses.value.length) return t('timetable.freeAllDay')
  const ranges = todayFreeRanges.value
  if (!ranges.length) return t('timetable.freeNone')
  return t('timetable.freeSlots') + ' ' + ranges.map(([a, b]) => (a === b ? a : a + '–' + b)).join('、')
})

function subOf(co) {
  if (mainTab.value === 'mine') return [co.t, co.r].filter(Boolean).join(' · ') || co.cls || ''
  if (opened.value?.mode === 'room') return `${co.cls} · ${co.t}`
  if (opened.value?.mode === 'teacher') return `${co.cls} · ${co.r}`
  return [co.t, co.r].filter(Boolean).join(' · ') || co.cls
}

const viewMode = ref('grid')
const detail = ref(null)
function showCourse(co) { detail.value = co }
const dayLabel = (d) => dayNames.value[d - 1] || t('timetable.nextDayLabel', { day: d })

function dayCourses(d) {
  const list = (mainTab.value === 'mine'
    ? myFilteredRows.value.filter((r) => r.d === d)
    : (opened.value?.days?.[d] || []).filter((r) => inWeek(r, weekFilter.value))
  ).slice().sort((a, b) => a.s - b.s || (a.c < b.c ? -1 : a.c > b.c ? 1 : 0))
  const map = new Map()
  for (const co of list) {
    const k = co.c + '|' + co.s + '|' + co.e
    if (!map.has(k)) map.set(k, { ...co, tList: [], wList: [] })
    const g = map.get(k)
    if (!g.tList.includes(co.t)) g.tList.push(co.t)
    if (!g.wList.includes(co.w)) g.wList.push(co.w)
  }
  return [...map.values()].map((g) => ({ ...g, t: g.tList.join('、'), w: g.wList.filter(Boolean).join('、') }))
}

function clsNote(co) {
  const raw = co.cls
  if (!raw) return ''
  if (mainTab.value !== 'school' || opened.value?.mode !== 'class') return ''
  if (raw === opened.value.name) return ''
  return t('timetable.clsNote') + raw
}

function toastMsg(msg) {
  toast.value = msg
  setTimeout(() => { if (toast.value === msg) toast.value = '' }, 2200)
}

function saveAsMine() {
  if (!opened.value) return
  const data = {
    name: opened.value.name,
    mode: opened.value.mode,
    term: term.value || semester.value,
    rows: Object.values(opened.value.days).flat().map((r) => ({ ...r })),
    savedAt: Date.now(),
  }
  writeJSON(MYCLASS_KEY, data)
  myClass.value = data
  toastMsg(t('timetable.setAsMineDone'))
}

function clearMine() {
  if (!window.confirm(t('timetable.clearMineConfirm'))) return
  try { localStorage.removeItem(MYCLASS_KEY) } catch { /* noop */ }
  myClass.value = null
}

function setMyWeek(w) {
  myWeekFilter.value = w === null ? '' : String(w)
}

const courses = ref(null)
const coursesLoading = ref(true)
async function loadCourses(force) {
  coursesLoading.value = true
  courses.value = await apiFetch('/courses' + (force ? '?force=1' : ''))
  coursesLoading.value = false
}
onMounted(loadCourses)
</script>

<template>
  <div class="view-top">
    <button class="back-btn" @click="emit('back')">← {{ t('common.back').slice(2) }}</button>
    <div class="view-title">{{ t('timetable.title') }}</div>
    <div class="view-sub">{{ mainTab === 'mine' ? t('timetable.mineTab') : t('timetable.schoolTab') }}</div>
  </div>

  <div class="main-tabs">
    <button class="main-tab" :class="{ active: mainTab === 'mine' }" @click="mainTab = 'mine'">📚 {{ t('timetable.mineTab') }}</button>
    <button class="main-tab" :class="{ active: mainTab === 'school' }" @click="mainTab = 'school'">🏫 {{ t('timetable.schoolTab') }}</button>
  </div>

  <template v-if="mainTab === 'mine'">
    <div v-if="!myRows.length" class="panel my-empty">
      <div class="my-empty-icon">🗓</div>
      <div class="my-empty-title">{{ t('timetable.myEmptyTitle') }}</div>
      <div class="my-empty-desc">{{ t('timetable.myEmptyDesc') }}</div>
      <div class="my-empty-actions">
        <button class="btn accent" @click="emit('open', 'importer')">{{ t('timetable.goImporter') }}</button>
        <button class="btn" @click="mainTab = 'school'">{{ t('timetable.goSchool') }}</button>
      </div>
    </div>

    <template v-else>
      <div class="my-hero">
        <div class="my-hero-top">
          <div>
            <div class="my-hero-week">
              <span v-if="currentWeek">{{ t('timetable.weekCurrent', { n: currentWeek }) }}</span>
              <span v-else>{{ t('timetable.mineTab') }}</span>
              <span v-if="currentWeek" class="my-hero-range">{{ weekDateRange(mineSemester, currentWeek) }}</span>
            </div>
            <div class="my-hero-source">
              <span v-if="myClass">{{ t('timetable.myClassFrom', { name: myClass.name }) }}</span>
              <span v-else>{{ t('timetable.importedTag') }}</span>
              <span v-if="myClass" class="my-tag">{{ t('timetable.myClassTag') }}</span>
            </div>
          </div>
          <button v-if="myClass" class="my-clear" @click="clearMine">{{ t('timetable.clearMine') }}</button>
        </div>
        <div class="my-stats">
          <div class="my-stat"><b>{{ myCourseCount }}</b><span>{{ t('timetable.statCourses') }}</span></div>
          <div class="my-stat"><b>{{ myTodayCount }}</b><span>{{ t('timetable.statToday') }}</span></div>
          <div class="my-stat"><b>{{ mySectionCount }}</b><span>{{ t('timetable.statSections') }}</span></div>
        </div>
      </div>

      <div v-if="nextInfo" class="next-card">
        <div class="next-left">
          <div class="next-badge-row">
            <span class="next-badge" :class="{ ongoing: nextInfo.ongoing }">{{ nextInfo.ongoing ? '🟢' : '⏰' }} {{ t('timetable.nextCourse') }}</span>
            <span v-if="nextInfo.when" class="next-countdown">{{ nextInfo.when }}</span>
          </div>
          <div class="next-name">{{ nextInfo.co.c }}</div>
          <div class="next-meta">{{ nextInfo.meta }} <span v-if="nextInfo.co.r">· {{ nextInfo.co.r }}</span></div>
        </div>
        <div class="next-color" :style="{ background: colorOf(nextInfo.co) }"></div>
      </div>
      <div v-else class="next-card empty">
        <span class="next-badge">🎉 {{ t('timetable.noMoreCourses') }}</span>
      </div>

      <div v-if="breakInfo" class="break-tip">
        <span class="break-icon">🏖️</span>
        <span class="break-main">
          {{ breakInfo.ongoing ? t('timetable.breakOngoing', { name: breakInfo.name }) : t('timetable.breakCountdown', { name: breakInfo.name }) }}
          <b>{{ breakInfo.days }}</b> {{ t('timetable.breakDays') }}
        </span>
        <span class="break-date">{{ breakInfo.start }} · {{ t('timetable.breakSource') }}</span>
      </div>

      <div class="today-panel">
        <div class="today-head">
          <span>📌 {{ t('timetable.todayCourses') }}（{{ myTodayCount }}）</span>
          <span v-if="myRows.length" class="today-free">{{ todayFreeText }}</span>
          <span class="today-date">{{ dayNames[todayWeekday - 1] }}</span>
        </div>
        <div v-if="todayCourses.length" class="today-list">
          <button v-for="co in todayCourses" :key="co.c + co.s + co.r" class="today-item" :style="{ borderLeftColor: colorOf(co) }" @click="showCourse(co)">
            <span class="today-time">{{ co.s }}–{{ co.e }}</span>
            <span class="today-info">
              <b>{{ co.c }}</b>
              <span>{{ [co.r, co.t].filter(Boolean).join(' · ') }}</span>
            </span>
          </button>
        </div>
        <div v-else class="today-empty">{{ t('timetable.todayNone') }} 🎈</div>
      </div>

      <div class="panel toolbar-panel">
        <div class="tab-row week-chips" style="flex-wrap:wrap;gap:6px;">
          <button class="tab" :class="{ active: myWeekFilter === '' }" @click="setMyWeek(null)">{{ t('timetable.allWeeks') }}</button>
          <button v-if="currentWeek" class="tab" :class="{ active: myWeekFilter === String(currentWeek) }" @click="setMyWeek(currentWeek)">{{ t('timetable.thisWeek') }}</button>
          <button v-for="w in myWeeks" :key="w" class="tab" :class="{ active: myWeekFilter === String(w) }" @click="setMyWeek(w)">{{ t('timetable.weekLabel', { n: w }) }}</button>
        </div>
        <div class="tab-row" style="flex-wrap:wrap;gap:6px;margin-top:10px;">
          <button class="tab" :class="{ active: viewMode === 'grid' }" @click="viewMode = 'grid'">{{ t('timetable.gridView') }}</button>
          <button class="tab" :class="{ active: viewMode === 'list' }" @click="viewMode = 'list'">{{ t('timetable.listViewBtn') }}</button>
          <input v-model="myKw" class="input my-search" :placeholder="t('timetable.searchMine')" />
        </div>
      </div>

      <div class="panel">
        <div v-if="viewMode === 'grid'" class="tt-grid">
          <div ref="gridWrap" class="tt-table-wrap">
            <table class="tt-table">
              <colgroup><col class="tt-col-period" /><col v-for="i in 7" :key="i" /></colgroup>
              <thead><tr>
                <th class="tt-period-col">{{ t('timetable.period') }}</th>
                <th v-for="(d, i) in dayNames" :key="d" class="tt-weekday-col" :class="{ 'is-today': isTodayCol(i + 1) }" :data-day="i + 1">
                  <div class="tt-weekday-label">{{ d }}</div>
                  <div v-if="dayDateLabel(i + 1)" class="tt-weekday-date">{{ dayDateLabel(i + 1) }}</div>
                </th>
              </tr></thead>
              <tbody>
                <tr v-for="p in PERIOD_ROWS" :key="p" :data-period="p">
                  <td class="tt-period-cell">
                    <div class="tt-period-num">{{ p }}</div>
                    <div class="tt-period-time">{{ periodTime(p).start }}</div>
                    <div class="tt-period-time-end">{{ periodTime(p).end }}</div>
                  </td>
                  <template v-for="(d, i) in dayNames" :key="i">
                    <td v-if="!merged(i + 1, p)" :rowspan="spanOf(cell(i + 1, p))" class="tt-course-cell" :class="{ 'has-course': cell(i + 1, p), 'is-today': isTodayCol(i + 1) }" @click="cell(i + 1, p) && showCourse(cell(i + 1, p))">
                      <div v-if="cell(i + 1, p)" class="tt-course-card" :style="{ borderLeftColor: colorOf(cell(i + 1, p)), background: tintOf(cell(i + 1, p)) }">
                        <div class="tt-course-name">{{ cell(i + 1, p).c }}</div>
                        <div class="tt-course-info">{{ cell(i + 1, p).r }}</div>
                        <div class="tt-course-info">{{ cell(i + 1, p).t }}</div>
                        <div class="tt-course-info muted">{{ weekText(cell(i + 1, p)) }}</div>
                      </div>
                    </td>
                  </template>
                </tr>
              </tbody>
            </table>
            <div v-if="timeLineStyle" class="time-line" :style="timeLineStyle">
              <span class="time-label">{{ clockLabel }}</span>
            </div>
          </div>
        </div>

        <div v-else class="wg-list">
          <div v-for="(d, i) in dayNames" :key="d" class="wg-list-day">
            <div v-if="dayCourses(i + 1).length" class="wg-list-dayname">{{ d }}</div>
            <button v-for="co in dayCourses(i + 1)" :key="co.c + co.s + co.r" class="wg-list-item" @click="showCourse(co)">
              <span class="wg-li-time">{{ co.s }}–{{ co.e }} {{ t('timetable.periodRange') }}</span>
              <span class="wg-li-main">
                <b>{{ co.c }}</b>
                <span class="wg-li-sub">{{ subOf(co) }}</span>
                <span class="wg-li-cls">📌 {{ weekText(co) }}</span>
              </span>
              <span class="wg-li-go">›</span>
            </button>
          </div>
          <p v-if="!myFilteredRows.length" class="muted" style="padding:14px;text-align:center;">{{ t('timetable.noMyCourses') }}</p>
        </div>
      </div>
    </template>
  </template>

  <template v-else>
    <div v-if="loading" class="skeleton-list">
      <div v-for="i in 4" :key="i" class="skeleton-row"><div class="skeleton" style="width: 90%; height: 48px"></div></div>
    </div>

    <template v-else-if="opened">
      <div class="view-top" style="padding-top:0;">
        <button class="back-btn" @click="opened = null">← {{ t('timetable.backQuery') }}</button>
        <div class="view-title">{{ opened.name }}</div>
        <div class="view-sub">{{ sourceName }}{{ t('timetable.courseSchedule') }} · {{ term || semester }} · {{ t('common.all') }} {{ opened.count }} {{ t('timetable.totalCourses') }}</div>
      </div>
      <div class="panel" style="margin-bottom:12px;">
        <div class="muted" style="font-size:12px;margin-bottom:6px;">{{ t('timetable.weekFilterHint') }}</div>
        <div class="tab-row" style="flex-wrap:wrap;gap:6px;">
          <button class="tab" :class="{ active: weekFilter === '' }" @click="weekFilter = ''">{{ t('timetable.allWeeks') }}</button>
          <button v-for="w in weekOptions" :key="w" class="tab" :class="{ active: weekFilter === String(w) }" @click="weekFilter = String(w)">{{ t('timetable.weekLabel', { n: w }) }}</button>
        </div>
        <div class="tab-row" style="flex-wrap:wrap;gap:6px;margin-top:10px;">
          <button class="tab" :class="{ active: viewMode === 'grid' }" @click="viewMode = 'grid'">{{ t('timetable.gridView') }}</button>
          <button class="tab" :class="{ active: viewMode === 'list' }" @click="viewMode = 'list'">{{ t('timetable.listViewBtn') }}</button>
          <button class="tab accent" @click="saveAsMine">{{ t('timetable.setAsMine') }}</button>
        </div>
      </div>
      <div class="panel">
        <div v-if="viewMode === 'grid'" class="tt-grid">
          <div ref="gridWrap" class="tt-table-wrap">
            <table class="tt-table">
              <colgroup><col class="tt-col-period" /><col v-for="i in 7" :key="i" /></colgroup>
              <thead><tr>
                <th class="tt-period-col">{{ t('timetable.period') }}</th>
                <th v-for="(d, i) in dayNames" :key="d" class="tt-weekday-col" :class="{ 'is-today': isTodayCol(i + 1) }" :data-day="i + 1">
                  <div class="tt-weekday-label">{{ d }}</div>
                  <div v-if="dayDateLabel(i + 1)" class="tt-weekday-date">{{ dayDateLabel(i + 1) }}</div>
                </th>
              </tr></thead>
              <tbody>
                <tr v-for="p in PERIOD_ROWS" :key="p" :data-period="p">
                  <td class="tt-period-cell">
                    <div class="tt-period-num">{{ p }}</div>
                    <div class="tt-period-time">{{ periodTime(p).start }}</div>
                    <div class="tt-period-time-end">{{ periodTime(p).end }}</div>
                  </td>
                  <template v-for="(d, i) in dayNames" :key="i">
                    <td v-if="!merged(i + 1, p)" :rowspan="spanOf(cell(i + 1, p))" class="tt-course-cell" :class="{ 'has-course': cell(i + 1, p), 'is-today': isTodayCol(i + 1) }" @click="cell(i + 1, p) && showCourse(cell(i + 1, p))">
                      <div v-if="cell(i + 1, p)" class="tt-course-card" :style="{ borderLeftColor: colorOf(cell(i + 1, p)), background: tintOf(cell(i + 1, p)) }">
                        <div class="tt-course-name">{{ cell(i + 1, p).c }}</div>
                        <div class="tt-course-info">{{ cell(i + 1, p).r }}</div>
                        <div class="tt-course-info">{{ cell(i + 1, p).t }}</div>
                        <div class="tt-course-info muted">{{ weekText(cell(i + 1, p)) }}</div>
                      </div>
                    </td>
                  </template>
                </tr>
              </tbody>
            </table>
            <div v-if="timeLineStyle" class="time-line" :style="timeLineStyle">
              <span class="time-label">{{ clockLabel }}</span>
            </div>
          </div>
        </div>

        <div v-else class="wg-list">
          <div v-for="(d, i) in dayNames" :key="d" class="wg-list-day">
            <div v-if="dayCourses(i + 1).length" class="wg-list-dayname">{{ d }}</div>
            <button v-for="co in dayCourses(i + 1)" :key="co.c + co.s + co.r" class="wg-list-item" @click="showCourse(co)">
              <span class="wg-li-time">{{ co.s }}–{{ co.e }} {{ t('timetable.periodRange') }}</span>
              <span class="wg-li-main">
                <b>{{ co.c }}</b>
                <span class="wg-li-sub">{{ subOf(co) }}</span>
                <span v-if="clsNote(co)" class="wg-li-cls">📌 {{ clsNote(co) }}</span>
              </span>
              <span class="wg-li-go">›</span>
            </button>
          </div>
          <p v-if="!schoolVisibleRows.length" class="muted" style="padding:14px;text-align:center;">{{ t('timetable.noClass') }}</p>
        </div>
      </div>
    </template>

    <template v-else>
      <div class="panel" style="margin-bottom:16px;">
        <div class="source-bar" style="flex-wrap:wrap;">
          <i class="dot live"></i>
          {{ term || semester }} · {{ singleClasses.length }} {{ t('timetable.classCount') }} · {{ rooms.length }} {{ t('timetable.roomCount') }} · {{ teachers.length }} {{ t('timetable.teacherCount') }}
          <span class="sep">·</span>
          <span>{{ t('timetable.dataUpdate') }} {{ snap?.updatedAt ? fmtTime(snap.updatedAt) : '—' }}</span>
        </div>
        <div v-if="semesters.length > 1" class="tab-row" style="margin-top:10px;">
          <button v-for="t in semesters" :key="t" class="tab" :class="{ active: term === t }" @click="switchTerm(t)">{{ t }}</button>
        </div>
        <div class="tab-row" style="margin-top:10px;">
          <button class="tab" :class="{ active: tab === 'class' }" @click="switchTab('class')">{{ t('timetable.classTab') }}</button>
          <button class="tab" :class="{ active: tab === 'room' }" @click="switchTab('room')">{{ t('timetable.roomTab') }}</button>
          <button class="tab" :class="{ active: tab === 'teacher' }" @click="switchTab('teacher')">{{ t('timetable.teacherTab') }}</button>
        </div>
        <div class="input-row" style="margin-top:12px;">
          <input class="input" v-model="kw" :placeholder="t('timetable.searchPlaceholder') + sourceName" @keyup.enter="resultItems[0] && open(resultItems[0].name)" />
        </div>
        <div class="muted" style="font-size:12px;margin-top:6px;">
          {{ t('timetable.searchHint') }}{{ sourceName }}{{ t('timetable.searchHint2') }}
        </div>
        <template v-if="tab === 'class'">
          <div class="tab-row" style="flex-wrap:wrap;gap:6px;margin-top:10px;">
            <button class="tab" :class="{ active: gradeFilter === '' }" @click="gradeFilter = ''">{{ t('timetable.allGrades') }}</button>
            <button v-for="y in years" :key="y" class="tab" :class="{ active: gradeFilter === y }" @click="gradeFilter = y">{{ t('timetable.gradeLabel', { y }) }}</button>
          </div>
          <div class="tab-row" style="flex-wrap:wrap;gap:6px;margin-top:8px;">
            <button class="tab" :class="{ active: profFilter === '' }" @click="profFilter = ''">{{ t('timetable.allProfs') }}</button>
            <button v-for="p in profs" :key="p" class="tab" :class="{ active: profFilter === p }" @click="profFilter = p">{{ p }}</button>
          </div>
        </template>
      </div>

      <div class="panel">
        <div class="muted" style="font-size:12px;margin-bottom:8px;">
          {{ t('timetable.resultCount') }} {{ resultItems.length }} {{ t('timetable.resultCount2') }}{{ sourceName }}（{{ tab === 'class' ? t('timetable.defaultSort') : t('timetable.nameSort') }}），{{ t('timetable.viewSchedule') }}{{ resultItems.length > PAGE_SIZE ? ' · ' + t('timetable.perPage') + ' ' + PAGE_SIZE + ' ' + t('timetable.unitItem') : '' }}
        </div>
        <div class="cal-list">
          <button v-for="it in shown" :key="it.name" class="cal-item" style="width:100%;text-align:left;cursor:pointer;border:none;background:none;font-family:inherit;" @click="open(it.name)">
            <span class="cal-title">{{ it.name }}</span>
            <span class="cal-count">{{ it.count }} {{ t('timetable.courseNum') }}</span>
            <span class="cal-go">{{ t('timetable.viewSchedule') }}</span>
          </button>
          <div v-if="!resultItems.length" class="muted" style="padding:16px;text-align:center;">{{ t('timetable.noMatch') }}{{ sourceName }}{{ t('timetable.tryOther') }}</div>
        </div>
        <div v-if="resultItems.length > PAGE_SIZE" class="pager">
          <button class="tab" :class="{ disabled: page <= 1 || expandAll }" @click="goPage(1)">«</button>
          <button class="tab" :class="{ disabled: page <= 1 || expandAll }" @click="goPage(page - 1)">‹ {{ t('timetable.prevPage') }}</button>
          <template v-for="(p, i) in pageNos" :key="i">
            <span v-if="p === '…'" class="pager-ellipsis">…</span>
            <button v-else class="tab" :class="{ active: page === p && !expandAll }" @click="goPage(p)">{{ p }}</button>
          </template>
          <button class="tab" :class="{ disabled: page >= pageCount || expandAll }" @click="goPage(page + 1)">{{ t('timetable.nextPage') }} ›</button>
          <button class="tab" :class="{ disabled: page >= pageCount || expandAll }" @click="goPage(pageCount)">»</button>
          <span class="pager-jump">
            <input class="input" v-model="jumpPage" type="number" min="1" :max="pageCount" :placeholder="t('timetable.pageInput')" :disabled="expandAll" @keyup.enter="goPage(jumpPage)" />
            <button class="tab" @click="goPage(jumpPage)">{{ t('timetable.pageJump') }}</button>
          </span>
          <button class="tab accent" :class="{ active: expandAll }" @click="toggleExpand">{{ expandAll ? t('timetable.collapseBtn') : t('timetable.expandAllBtn') }}</button>
        </div>
      </div>
    </template>

    <div class="panel" style="margin-bottom:16px;display:flex;align-items:center;gap:14px;flex-wrap:wrap;">
      <div style="flex:1;min-width:200px;">
        <div style="font-weight:700;">{{ t('timetable.officialTitle') }}</div>
        <div class="muted" style="font-size:12px;margin-top:2px;">{{ t('timetable.officialDesc') }}</div>
      </div>
      <a class="btn" href="https://xjw.qdu.edu.cn/jsxsd" target="_blank" rel="noopener" style="text-decoration:none;">{{ t('timetable.goToJwxt') }}</a>
    </div>

    <div class="panel" style="margin-bottom:16px;">
      <div style="display:flex;align-items:center;gap:10px;">
        <div style="flex:1;font-weight:700;">{{ t('timetable.officialCourseTitle') }}</div>
        <button class="refresh-btn" :disabled="coursesLoading" @click="loadCourses(true)">{{ t('timetable.refresh') }}</button>
      </div>
      <div class="source-bar" style="margin-top:6px;">
        <i class="dot" :class="courses?.cached ? 'off' : 'live'"></i>
        {{ t('timetable.source') }}
        <span v-if="courses" class="sep">·</span>
        <span v-if="courses">{{ t('noticeDetail.fetchedAt') }} {{ fmtTime(courses.fetchedAt) }}</span>
      </div>
      <div v-if="coursesLoading" class="skeleton-list" style="margin-top:8px;">
        <div v-for="i in 3" :key="i" class="skeleton-row"><div class="skeleton" style="width:60%;height:16px"></div></div>
      </div>
      <div v-else-if="courses" class="cal-list" style="margin-top:8px;">
        <a v-for="c in courses.items" :key="c.url" class="cal-item" :href="c.url" target="_blank" rel="noopener">
          <span class="cal-title">{{ c.title }}</span>
          <span class="cal-date">{{ c.date }}</span>
          <span class="cal-go">{{ t('timetable.officialPage') }}</span>
        </a>
      </div>
      <div v-else class="muted" style="padding:14px;text-align:center;">{{ t('timetable.officialCourseDesc') }}</div>
    </div>
  </template>

  <div v-if="detail" class="overlay" @click.self="detail = null">
    <div class="overlay-card course-detail">
      <div class="course-detail-head">
        <div class="course-detail-title">{{ detail.c }}</div>
        <button class="overlay-close" @click="detail = null">✕</button>
      </div>
      <div class="course-detail-row"><span>{{ t('timetable.detailTeacher') }}</span><b>{{ detail.t || '—' }}</b></div>
      <div class="course-detail-row"><span>{{ t('timetable.detailClassroom') }}</span><b>{{ detail.r || '—' }}</b></div>
      <div class="course-detail-row"><span>{{ t('timetable.detailClass') }}</span><b>{{ detail.cls || '—' }}</b></div>
      <div class="course-detail-row"><span>{{ t('timetable.detailTime') }}</span><b>{{ dayLabel(detail.d) }} · {{ t('timetable.period') }} {{ detail.s }}–{{ detail.e }}</b></div>
      <div class="course-detail-row"><span>{{ t('timetable.detailWeek') }}</span><b>{{ detail.w ? t('timetable.weekLabel', { n: detail.w }) : t('timetable.everyWeek') }}</b></div>
      <div v-if="detail.campus && detail.campus !== (lang === 'en' ? 'Unlabeled' : '未标注')" class="course-detail-row"><span>{{ t('timetable.detailCampus') }}</span><b>{{ detail.campus }}</b></div>
      <div v-if="detail.cat" class="course-detail-row"><span>{{ t('timetable.detailCategory') }}</span><b>{{ detail.cat }}</b></div>
      <div v-if="detail.credit" class="course-detail-row"><span>{{ t('timetable.detailCredit') }}</span><b>{{ detail.credit }}</b></div>
      <div v-if="detail.r" class="course-detail-actions">
        <button class="btn" style="flex:1;" @click="setNavContext({ room: detail.r }); emit('open', 'classroomNav')">{{ t('timetable.detailNav') || '🧭 教室导航' }}</button>
        <button class="btn" style="flex:1;" @click="emit('open', 'canteen')">{{ t('timetable.detailEat') || '🍜 下课去哪吃' }}</button>
      </div>
      <button class="btn accent" style="width:100%;margin-top:14px;" @click="detail = null">{{ t('timetable.detailOk') }}</button>
    </div>
  </div>

  <div v-if="toast" class="tt-toast">{{ toast }}</div>
</template>

<style scoped>
.main-tabs {
  display: flex;
  gap: 0;
  margin: 0 12px 12px;
  background: var(--soft-fg);
  border-radius: 10px;
  padding: 4px;
}
.main-tab {
  flex: 1;
  padding: 10px 16px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: var(--text-sub);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s;
}
.main-tab:hover { background: var(--card); }
.main-tab.active { background: var(--primary); color: #fff; }

.my-empty {
  text-align: center;
  padding: 40px 20px;
}
.my-empty-icon { font-size: 44px; margin-bottom: 10px; }
.my-empty-title { font-size: 17px; font-weight: 800; margin-bottom: 8px; }
.my-empty-desc { font-size: 13px; color: var(--text-sub); line-height: 1.8; max-width: 460px; margin: 0 auto 18px; }
.my-empty-actions { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; }

.my-hero {
  margin: 0 12px 12px;
  padding: 16px;
  border-radius: 14px;
  background: linear-gradient(135deg, var(--primary) 0%, #0f3a75 100%);
  color: #fff;
  box-shadow: 0 8px 24px rgba(27, 102, 201, 0.22);
}
.my-hero-top { display: flex; align-items: flex-start; gap: 12px; }
.my-hero-week { font-size: 20px; font-weight: 800; display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.my-hero-range { font-size: 12px; font-weight: 500; opacity: 0.85; }
.my-hero-source { font-size: 12px; opacity: 0.85; margin-top: 4px; display: flex; align-items: center; gap: 6px; }
.my-tag { background: rgba(255, 255, 255, 0.18); border-radius: 6px; padding: 1px 6px; }
.my-clear { border: 1px solid rgba(255, 255, 255, 0.35); background: transparent; color: #fff; border-radius: 8px; padding: 5px 10px; font-size: 12px; cursor: pointer; white-space: nowrap; }
.my-stats { display: flex; gap: 22px; margin-top: 14px; }
.my-stat { display: flex; flex-direction: column; }
.my-stat b { font-size: 22px; line-height: 1.1; }
.my-stat span { font-size: 11px; opacity: 0.8; }

.next-card {
  margin: 0 12px 12px;
  background: var(--card);
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 12px 14px;
  display: flex;
  gap: 12px;
  align-items: stretch;
}
.next-card.empty { justify-content: center; align-items: center; color: var(--text-sub); font-size: 13px; }
.next-left { flex: 1; min-width: 0; }
.next-badge-row { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; flex-wrap: wrap; }
.next-badge { font-size: 12px; font-weight: 700; color: var(--primary); background: var(--primary-soft); border-radius: 6px; padding: 2px 7px; }
.next-badge.ongoing { color: #047857; background: #d1fae5; }
.next-countdown { font-size: 12px; font-weight: 700; color: #b45309; }
.next-name { font-size: 15px; font-weight: 800; color: var(--text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.next-meta { font-size: 12px; color: var(--text-sub); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.next-color { width: 5px; border-radius: 4px; flex: 0 0 5px; }

.today-panel { margin: 0 12px 12px; }
.today-head { display: flex; align-items: center; justify-content: space-between; font-size: 13px; font-weight: 800; margin-bottom: 8px; }
.today-date { font-size: 12px; color: var(--text-sub); font-weight: 600; }
.today-list { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; }
.today-item { flex: 0 0 auto; display: flex; gap: 8px; align-items: center; border: 1px solid var(--border); border-left: 4px solid; border-radius: 10px; background: var(--card); padding: 8px 10px; cursor: pointer; font-family: inherit; text-align: left; }
.today-time { font-size: 12px; font-weight: 800; color: var(--primary); }
.today-info { display: flex; flex-direction: column; min-width: 0; }
.today-info b { font-size: 13px; white-space: nowrap; }
.today-info span { font-size: 11px; color: var(--text-sub); white-space: nowrap; }
.today-empty { font-size: 13px; color: var(--text-sub); background: var(--soft-fg); border-radius: 10px; padding: 14px; text-align: center; }
.break-tip { margin: 0 12px 12px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; border: 1px dashed var(--border); border-radius: 12px; background: var(--soft-fg); padding: 8px 12px; font-size: 12px; color: var(--text-sub); }
.break-icon { font-size: 16px; }
.break-main { color: var(--text); font-weight: 600; }
.break-main b { color: var(--primary); font-size: 15px; margin: 0 2px; }
.break-date { margin-left: auto; font-size: 11px; opacity: 0.75; }
.today-free { margin-left: auto; margin-right: 10px; font-size: 11px; font-weight: 600; color: var(--text-sub); background: var(--soft-fg); border-radius: 999px; padding: 2px 8px; }

.toolbar-panel { padding: 12px; }
.my-search { max-width: 220px; margin-left: auto; }

.tt-grid { padding: 0; overflow-x: auto; }
.tt-table-wrap { position: relative; }
.tt-table { width: 100%; border-collapse: collapse; font-size: 11px; table-layout: fixed; }
.tt-col-period { width: 40px; }
.tt-table th { border: none; padding: 0; }
.tt-table thead th { border-bottom: 1px solid var(--border); border-right: 1px solid var(--border); background: var(--soft-fg); font-weight: 700; }
.tt-table thead th:last-child { border-right: none; }
.tt-period-col { width: 40px; background: var(--soft-fg); border-right: 1px solid var(--border); border-bottom: 1px solid var(--border); font-size: 10px; color: var(--text-sub); }
.tt-weekday-col { background: var(--soft-fg); }
.tt-weekday-col.is-today { background: #dbeafe; }
[data-theme="dark"] .tt-weekday-col.is-today { background: #1b3550; }
.tt-weekday-label { padding: 5px 0 0; font-size: 12px; font-weight: 700; }
.tt-weekday-date { font-size: 9px; color: var(--text-sub); padding-bottom: 3px; font-weight: 500; }
.tt-period-cell { background: var(--soft-fg); text-align: center; padding: 4px 2px; vertical-align: middle; border-bottom: 1px solid var(--border); border-right: 1px solid var(--border); }
.tt-period-num { font-weight: 800; font-size: 14px; color: var(--primary); line-height: 1.2; }
.tt-period-time { font-size: 7px; color: var(--text-sub); line-height: 1.1; margin-top: 1px; }
.tt-period-time-end { font-size: 6.5px; color: var(--text-sub); line-height: 1.1; }
.tt-course-cell { padding: 3px; height: 52px; vertical-align: middle; cursor: default; transition: background .15s; }
.tt-course-cell.is-today { background: #eff6ff; }
[data-theme="dark"] .tt-course-cell.is-today { background: rgba(27, 102, 201, 0.08); }
.tt-course-cell.has-course { cursor: pointer; }
.tt-course-cell.has-course:hover { background: var(--primary-soft); }
.tt-course-card { border-left: 3px solid; border-radius: 5px; padding: 4px 6px; height: 100%; box-sizing: border-box; display: flex; flex-direction: column; justify-content: center; gap: 2px; overflow: hidden; }
.tt-course-name { font-weight: 700; font-size: 11px; line-height: 1.3; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tt-course-info { font-size: 9px; color: var(--text-sub); line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.tt-course-info.muted { opacity: .8; }

.time-line { position: absolute; height: 2px; background: #ef4444; z-index: 10; pointer-events: none; }
.time-line::before { content: ''; position: absolute; left: -5px; top: -4px; width: 10px; height: 10px; background: #ef4444; border-radius: 50%; }
.time-label { position: absolute; right: 0; top: 50%; transform: translateY(-50%); background: #ef4444; color: #fff; font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px 0 0 4px; white-space: nowrap; }

.pager { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; align-items: center; }
.pager .tab.disabled { opacity: 0.45; pointer-events: none; }
.pager-ellipsis { color: var(--text-sub); font-size: 13px; padding: 0 2px; user-select: none; }
.pager-jump { display: inline-flex; align-items: center; gap: 6px; }
.pager-jump .input { width: 52px; padding: 5px 8px; text-align: center; }

.wg-list { display: flex; flex-direction: column; gap: 12px; }
.wg-list-day { display: flex; flex-direction: column; gap: 6px; }
.wg-list-dayname { font-size: 13px; font-weight: 800; color: var(--primary); margin-top: 4px; }
.wg-list-item { display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; border: 1px solid var(--border); border-left: 3px solid var(--primary); border-radius: 10px; background: var(--soft); padding: 10px 12px; font-family: inherit; cursor: pointer; transition: 0.15s; }
.wg-list-item:active { background: var(--primary-soft); }
.wg-li-time { flex: 0 0 58px; font-size: 12px; font-weight: 700; color: var(--primary); }
.wg-li-main { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }
.wg-li-main b { font-size: 14px; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wg-li-sub { font-size: 12px; color: var(--text-sub); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wg-li-cls { font-size: 11px; color: #92400e; background: var(--soft-yellow); border-radius: 6px; padding: 1px 6px; align-self: flex-start; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
.wg-li-go { color: var(--text-light); font-size: 16px; }

.overlay { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.5); display: flex; align-items: center; justify-content: center; padding: 20px; z-index: 60; }
.overlay-card { background: var(--card); border-radius: 16px; padding: 18px; width: 100%; max-width: 420px; box-shadow: 0 20px 50px rgba(0, 0, 0, 0.25); }
.course-detail-head { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; }
.course-detail-title { font-size: 16px; font-weight: 800; flex: 1; }
.overlay-close { border: none; background: none; font-size: 16px; cursor: pointer; color: var(--text-sub); }
.course-detail-row { display: flex; gap: 10px; padding: 8px 0; border-bottom: 1px dashed var(--border); font-size: 13px; }
.course-detail-row span { flex: 0 0 52px; color: var(--text-sub); }
.course-detail-row b { flex: 1; color: var(--text); font-weight: 600; word-break: break-all; }
.course-detail-actions { display: flex; gap: 8px; margin-top: 12px; }

.tt-toast { position: fixed; left: 50%; bottom: 32px; transform: translateX(-50%); background: rgba(17, 24, 39, 0.92); color: #fff; font-size: 13px; padding: 9px 16px; border-radius: 999px; z-index: 80; box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2); }

@media (max-width: 640px) {
  .tt-grid { padding: 0; }
  .tt-table { min-width: 620px; }
  .tt-period-col { width: 30px; }
  .tt-col-period { width: 30px; }
  .tt-period-cell { padding: 3px 2px; }
  .tt-period-num { font-size: 12px; }
  .tt-period-time { font-size: 6px; }
  .tt-period-time-end { font-size: 5.5px; }
  .tt-course-cell { height: 48px; padding: 2px; }
  .tt-course-card { padding: 3px 4px; }
  .tt-course-name { font-size: 10px; }
  .tt-course-info { font-size: 8px; }
  .time-line::before { width: 8px; height: 8px; left: -4px; top: -3px; }
  .time-label { font-size: 9px; padding: 1px 4px; }
  .my-stats { gap: 16px; }
  .my-hero-week { font-size: 17px; }
  .my-search { max-width: none; width: 100%; margin-left: 0; }
  .today-item { min-width: 150px; }
  .today-head { flex-wrap: wrap; gap: 4px 8px; }
  .today-free { order: 3; margin-left: 0; margin-right: 0; }
  .today-date { margin-left: auto; }
  .break-date { margin-left: 0; width: 100%; }
  .week-chips { flex-wrap: nowrap !important; overflow-x: auto; padding-bottom: 4px; }
  .week-chips .tab { flex: 0 0 auto; }
}
</style>
