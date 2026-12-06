<!-- @模块：src/components/adventure/DetailGame.vue —— 青大奇遇记 · 详细版 -->
<script setup>
/**
 * 详细版：8 学期 / 14 专业 / 8 个入学年级 / 84 个事件池 / 46 个结局。
 * - 与简单版存档完全独立，随时可切回简单版
 * - 自动保存 + 手动存档槽；结局册合并简单版计算解锁进度
 * - 修改器阈值：累计 6 个结局解锁，12 个显示提示，20 个解锁普通结局，30 个全解锁
 */
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import {
  DETAIL_MAJORS, DETAIL_YEARS, DETAIL_STAGES, DETAIL_TOTAL_STAGES,
  DETAIL_ATTRS, majorById, yearById, phdLabel, masterLabel, phdEligible
} from '../../data/adventureMajors.js'
import { drawSemesterEvents, redrawRandomEvents, eventById } from '../../data/adventureEvents.js'
import {
  DETAIL_ENDINGS, DETAIL_ENDING_GROUPS, DETAIL_EGG_TITLES,
  detailEndingById, resolveDetailEnding, DETAIL_EXTENDED_ROUTES, resolveExtendedEnding
} from '../../data/adventureDetailEndings.js'
import { DETAIL_LEGENDS } from '../../data/adventureEventsLegends.js'
import { getJson, setJson } from '../../utils/safeStorage.js'
import { ADV_ENDINGS } from '../../data/adventure.js'

const emit = defineEmits(['back'])

const STATE_KEY = 'qdu_adv_detail_v1'
const SLOT_KEY = 'qdu_adv_detail_slot_v1'
const META_KEY = 'qdu_adv_detail_meta_v1'
const CLASSIC_KEY = 'qdu_adv_endings_v1'
const TOTAL_ENDINGS = ADV_ENDINGS.length + DETAIL_ENDINGS.length

const MOD_FLAGS = [
  { flag: 'research', label: '科研经历' },
  { flag: 'intern_bigco', label: '大厂实习' },
  { flag: 'route_baoyan', label: '保研' },
  { flag: 'route_kaoyan_self', label: '考研本校' },
  { flag: 'route_kaoyan_out', label: '考研外校' },
  { flag: 'teacher_cert', label: '教资' },
  { flag: 'gongkao_home', label: '考公' },
  { flag: 'startup_seed', label: '创业种子' },
  { flag: 'media_creator', label: '自媒体' },
  { flag: 'love', label: '恋爱' },
  { flag: 'army', label: '参军' },
  { flag: 'volunteer_teach', label: '支教' },
  { flag: 'duck_friend', label: '剑湖鸭王' },
  { flag: 'cat_friend', label: '校园猫' },
  { flag: 'foodie', label: '食堂常客' },
  { flag: 'map_master', label: '活地图' },
  { flag: 'library_music', label: '闭馆音乐' },
  { flag: 'covid_captain', label: '核酸队长' },
  { flag: 'ac_helper', label: '空调守护者' },
  { flag: 'typhoon_chaser', label: '台风逆行' },
  { flag: 'lucky_fish', label: '锦鲤' }
]

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, Number(n) || 0))
}

function newAttrs(major) {
  const a = { study: 40, social: 40, body: 40, mind: 50, skill: 40 }
  for (const k of Object.keys(major?.bonus || {})) a[k] = clamp(a[k] + major.bonus[k], 0, 100)
  return a
}

function defaultState() {
  return {
    version: 1,
    phase: 'config',
    majorId: 'cs',
    year: 2022,
    stage: 1,
    attrs: { study: 40, social: 40, body: 40, mind: 50, skill: 40 },
    money: 1000,
    research: 0,
    flags: [],
    seen: [],
    log: [],
    queue: [],
    currentIndex: 0,
    resultNote: '',
    pending: null,
    endingId: '',
    extendedRoute: '',
    extendedStage: 0,
    extendedLog: [],
    started: false
  }
}

function defaultMeta() {
  return { endings: [], legends: [], runs: 0 }
}

function loadMeta() {
  const saved = getJson(META_KEY, {})
  const base = defaultMeta()
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return base
  return {
    ...base,
    ...saved,
    endings: Array.isArray(saved.endings) ? saved.endings : [],
    legends: Array.isArray(saved.legends) ? saved.legends : []
  }
}

function loadState() {
  const base = defaultState()
  const saved = getJson(STATE_KEY, null)
  if (!saved || typeof saved !== 'object') return base
  return {
    ...base,
    ...saved,
    attrs: { ...base.attrs, ...(saved.attrs || {}) },
    flags: Array.isArray(saved.flags) ? saved.flags : [],
    seen: Array.isArray(saved.seen) ? saved.seen : [],
    log: Array.isArray(saved.log) ? saved.log : [],
    queue: Array.isArray(saved.queue) ? saved.queue : [],
    extendedLog: Array.isArray(saved.extendedLog) ? saved.extendedLog : []
  }
}

const state = ref(loadState())
const phase = ref(state.value.phase || 'config')
const meta = ref(loadMeta())
const classicEndings = ref(Array.isArray(getJson(CLASSIC_KEY, [])) ? getJson(CLASSIC_KEY, []) : [])
const selectedMajor = ref(state.value.majorId || 'cs')
const selectedYear = ref(state.value.year || 2022)
const bookGroup = ref('graduate')
const bookReturn = ref('play')
const showModifier = ref(false)
const showRestart = ref(false)
const slotExists = ref(false)
const tip = ref('')
let tipTimer = null

const major = computed(() => majorById(state.value.majorId))
const year = computed(() => yearById(state.value.year))
const stageCfg = computed(() => DETAIL_STAGES[state.value.stage - 1] || DETAIL_STAGES[0])
const progress = computed(() => {
  const inner = state.value.queue.length ? state.value.currentIndex / state.value.queue.length : 0
  return Math.min(100, Math.round(((state.value.stage - 1 + inner) / DETAIL_TOTAL_STAGES) * 100))
})
const currentEvent = computed(() => eventById(state.value.queue[state.value.currentIndex]))
const semesterLog = computed(() => state.value.log.filter((l) => l.stage === state.value.stage))
const selectedMajorData = computed(() => majorById(selectedMajor.value))
const selectedYearData = computed(() => yearById(selectedYear.value))
const hasProgress = computed(() => state.value.started && state.value.queue.length > 0)
const endingData = computed(() => detailEndingById(state.value.endingId) || detailEndingById('end_ordinary'))
const eggTitles = computed(() => DETAIL_EGG_TITLES.filter((x) => state.value.flags.includes(x.flag)))
const canExtend = computed(() => ['end_baoyan', 'end_kaoyan_self', 'end_academic', 'end_phd_self'].includes(state.value.endingId))
const extendRoute = computed(() => state.value.endingId === 'end_phd_self' ? 'phd' : 'grad')
const extendData = computed(() => DETAIL_EXTENDED_ROUTES[state.value.extendedRoute] || null)
const extendStageData = computed(() => extendData.value?.stages?.[state.value.extendedStage] || null)
const bookList = computed(() => DETAIL_ENDINGS.filter((e) => e.group === bookGroup.value))
const bookTabs = computed(() => [
  ...DETAIL_ENDING_GROUPS.map((g) => ({
    ...g,
    count: DETAIL_ENDINGS.filter((e) => e.group === g.id).length
  })),
  { id: 'legend', label: '校园传说', count: DETAIL_LEGENDS.length }
])
const totalUnlocked = computed(() => {
  const set = new Set([...(classicEndings.value || []), ...(meta.value.endings || [])])
  return set.size
})
const modifierUnlocked = computed(() => totalUnlocked.value >= 6)
const hintsUnlocked = computed(() => totalUnlocked.value >= 12)
const unlockNormalUnlocked = computed(() => totalUnlocked.value >= 20)
const unlockAllUnlocked = computed(() => totalUnlocked.value >= 30)

function save() {
  state.value.phase = phase.value === 'book' ? (bookReturn.value || 'play') : phase.value
  setJson(STATE_KEY, state.value)
}
function setPhase(p) {
  phase.value = p
  state.value.phase = p
  save()
}
function setTip(t) {
  tip.value = t
  clearTimeout(tipTimer)
  tipTimer = setTimeout(() => { tip.value = '' }, 1800)
}

function recordEnding(id) {
  if (!id) return
  const list = meta.value.endings || []
  if (!list.includes(id)) meta.value.endings = list.concat([id])
  meta.value.runs = (meta.value.runs || 0) + 1
  setJson(META_KEY, meta.value)
}

function buildQueue() {
  state.value.queue = drawSemesterEvents({
    stage: state.value.stage,
    majorId: state.value.majorId,
    year: state.value.year,
    flags: state.value.flags,
    attrs: state.value.attrs,
    seen: state.value.seen
  })
  state.value.currentIndex = 0
  state.value.resultNote = ''
  state.value.pending = null
  save()
}

function startNew() {
  const m = majorById(selectedMajor.value)
  state.value = {
    ...defaultState(),
    phase: 'play',
    majorId: m.id,
    year: Number(selectedYear.value),
    attrs: newAttrs(m),
    started: true
  }
  phase.value = 'play'
  buildQueue()
}

function continueGame() {
  if (!state.value.queue.length && state.value.stage <= DETAIL_TOTAL_STAGES) buildQueue()
  setPhase(['review', 'ending', 'extend', 'extendEnding'].includes(state.value.phase) ? state.value.phase : 'play')
}

function choose(i) {
  const e = currentEvent.value
  if (!e || state.value.resultNote) return
  const c = e.choices[i]
  if (!c) return
  const attrs = { ...state.value.attrs }
  const delta = {}
  let research = Number(c.research) || 0
  for (const k of Object.keys(c.e || {})) {
    if (k === 'research') {
      research += Number(c.e[k]) || 0
      continue
    }
    if (k === 'money') continue
    const before = Number(attrs[k]) || 0
    attrs[k] = clamp(before + Number(c.e[k]), 0, 100)
    delta[k] = attrs[k] - before
  }
  state.value.attrs = attrs
  const money = Number(c.money) || 0
  if (money) state.value.money = Math.max(0, state.value.money + money)
  if (research) state.value.research = clamp(state.value.research + research, 0, 100)
  const flags = state.value.flags.slice()
  if (c.f && !flags.includes(c.f)) flags.push(c.f)
  state.value.flags = flags
  if ((e.tags || []).includes('legend')) {
    const legends = meta.value.legends || []
    if (!legends.includes(e.id)) {
      meta.value.legends = legends.concat([e.id])
      setJson(META_KEY, meta.value)
    }
  }
  if (c.badEnd) {
    state.value.endingId = c.badEnd
    recordEnding(c.badEnd)
  }
  if (!state.value.seen.includes(e.id)) state.value.seen = state.value.seen.concat([e.id])
  state.value.log = state.value.log.concat([{
    stage: state.value.stage,
    eventId: e.id,
    title: e.title,
    choice: c.t,
    note: c.note,
    delta
  }])
  state.value.resultNote = c.note
  state.value.pending = { delta, money, research }
  if (c.badEnd) state.value.pending.badEnd = c.badEnd
  save()
}

function nextEvent() {
  if (state.value.pending?.badEnd) {
    setPhase('ending')
    return
  }
  if (state.value.currentIndex + 1 < state.value.queue.length) {
    state.value.currentIndex++
    state.value.resultNote = ''
    state.value.pending = null
    save()
  } else {
    setPhase('review')
  }
}

function finishSemester() {
  if (state.value.stage >= DETAIL_TOTAL_STAGES) {
    const id = resolveDetailEnding(state.value)
    state.value.endingId = id
    recordEnding(id)
    setPhase('ending')
    return
  }
  state.value.stage++
  setPhase('play')
  buildQueue()
}

function startExtended() {
  if (!canExtend.value) return
  state.value.extendedRoute = extendRoute.value
  state.value.extendedStage = 0
  state.value.extendedLog = []
  setPhase('extend')
}

function chooseExtend(i) {
  const stage = extendStageData.value
  if (!stage) return
  const c = stage.choices[i]
  if (!c) return
  const attrs = { ...state.value.attrs }
  const delta = {}
  let research = Number(c.research) || 0
  for (const k of Object.keys(c.e || {})) {
    if (k === 'research') {
      research += Number(c.e[k]) || 0
      continue
    }
    if (k === 'money') continue
    const before = Number(attrs[k]) || 0
    attrs[k] = clamp(before + Number(c.e[k]), 0, 100)
    delta[k] = attrs[k] - before
  }
  state.value.attrs = attrs
  if (c.money) state.value.money = Math.max(0, state.value.money + Number(c.money))
  if (research) state.value.research = clamp(state.value.research + research, 0, 100)
  const flags = state.value.flags.slice()
  if (c.f && !flags.includes(c.f)) flags.push(c.f)
  state.value.flags = flags
  state.value.extendedLog = state.value.extendedLog.concat([{
    title: stage.title,
    choice: c.t,
    note: c.note,
    delta
  }])
  state.value.extendedStage++
  if (state.value.extendedStage >= extendData.value.stages.length) {
    const id = resolveExtendedEnding(state.value.extendedRoute, state.value)
    state.value.endingId = id
    recordEnding(id)
    setPhase('extendEnding')
  } else {
    save()
  }
}

function openBook(from) {
  bookReturn.value = from || 'play'
  setPhase('book')
}
function closeBook() {
  setPhase(bookReturn.value)
}

function restart() {
  const m = state.value.majorId
  const y = state.value.year
  state.value = { ...defaultState(), majorId: m, year: y }
  selectedMajor.value = m
  selectedYear.value = y
  phase.value = 'config'
  showRestart.value = false
  save()
}

function manualSave() {
  setJson(SLOT_KEY, state.value)
  slotExists.value = true
  setTip('已存档到本机')
}
function loadSlot() {
  const saved = getJson(SLOT_KEY, null)
  if (!saved || !saved.majorId) { setTip('没有可读取的存档'); return }
  state.value = Object.assign(defaultState(), saved, {
    attrs: { ...defaultState().attrs, ...(saved.attrs || {}) },
    flags: Array.isArray(saved.flags) ? saved.flags : [],
    seen: Array.isArray(saved.seen) ? saved.seen : [],
    log: Array.isArray(saved.log) ? saved.log : [],
    queue: Array.isArray(saved.queue) ? saved.queue : []
  })
  phase.value = state.value.phase || 'play'
  if (phase.value === 'play' && !state.value.queue.length) buildQueue()
  save()
  setTip('已读取存档')
}

function modAttr(k, d) {
  state.value.attrs[k] = clamp((state.value.attrs[k] || 0) + d, 0, 100)
  save()
}
function modMoney(d) {
  state.value.money = Math.max(0, state.value.money + d)
  save()
}
function modResearch(d) {
  state.value.research = clamp(state.value.research + d, 0, 100)
  save()
}
function addFlag(flag) {
  if (flag === 'research') {
    modResearch(5)
    setTip('科研 +5')
    return
  }
  if (!state.value.flags.includes(flag)) state.value.flags = state.value.flags.concat([flag])
  save()
  setTip('已添加：' + flag)
}
function skipEvent() {
  const e = currentEvent.value
  if (e && !state.value.seen.includes(e.id)) {
    state.value.seen = state.value.seen.concat([e.id])
  }
  nextEvent()
  showModifier.value = false
}
function redraw() {
  if (state.value.pending?.badEnd) {
    setPhase('ending')
    showModifier.value = false
    return
  }
  state.value.queue = redrawRandomEvents({
    stage: state.value.stage,
    majorId: state.value.majorId,
    year: state.value.year,
    flags: state.value.flags,
    attrs: state.value.attrs,
    seen: state.value.seen
  }, state.value.queue)
  state.value.currentIndex = 0
  state.value.resultNote = ''
  state.value.pending = null
  save()
  showModifier.value = false
  setTip('已重抽随机事件')
}
function jumpStage() {
  if (state.value.pending?.badEnd) {
    setPhase('ending')
    showModifier.value = false
    return
  }
  if (state.value.stage >= DETAIL_TOTAL_STAGES) {
    finishSemester()
  } else {
    state.value.stage++
    buildQueue()
  }
  showModifier.value = false
}
function unlockNormal() {
  if (!unlockNormalUnlocked.value) return
  const ids = DETAIL_ENDINGS.filter((e) => e.group === 'graduate' || e.group === 'extended').map((e) => e.id)
  meta.value.endings = Array.from(new Set([...(meta.value.endings || []), ...ids]))
  setJson(META_KEY, meta.value)
  setTip('已解锁全部普通结局')
}
function unlockAll() {
  if (!unlockAllUnlocked.value) return
  meta.value.endings = DETAIL_ENDINGS.map((e) => e.id)
  setJson(META_KEY, meta.value)
  setTip('已解锁全部结局')
}

function deltaText(delta) {
  const labels = { study: '学业', social: '社交', body: '体力', mind: '心态', skill: '技能' }
  return Object.keys(delta || {})
    .filter((k) => delta[k])
    .map((k) => labels[k] + (delta[k] > 0 ? ' +' : ' ') + delta[k])
    .join(' · ')
}
function pendingText(p) {
  if (!p) return ''
  const parts = []
  const d = deltaText(p.delta)
  if (d) parts.push(d)
  if (p.money) parts.push('金钱 ' + (p.money > 0 ? '+' : '') + p.money)
  if (p.research) parts.push('科研 +' + p.research)
  return parts.join(' · ')
}

async function shareEnding() {
  const e = endingData.value
  const text = '我在《青大奇遇记·详细版》解锁了「' + e.title + '」\n' +
    major.value.name + ' · ' + year.value.label + '\n' +
    '学业 ' + state.value.attrs.study + ' · 社交 ' + state.value.attrs.social +
    ' · 体力 ' + state.value.attrs.body + ' · 心态 ' + state.value.attrs.mind +
    ' · 专业 ' + state.value.attrs.skill + '\n来青大导航游戏角，把四年读得更细一点。'
  try {
    if (navigator.share) {
      await navigator.share({ title: '青大奇遇记 · ' + e.title, text })
      return
    }
  } catch {
    return
  }
  try {
    await navigator.clipboard.writeText(text)
    setTip('已复制，去分享吧')
  } catch {
    setTip('复制失败，请手动截图')
  }
}

onMounted(() => {
  slotExists.value = !!getJson(SLOT_KEY, null)
  if (phase.value === 'play' && !state.value.queue.length && state.value.stage <= DETAIL_TOTAL_STAGES) {
    buildQueue()
  }
})
onBeforeUnmount(() => {
  clearTimeout(tipTimer)
  save()
})
</script>

<template>
  <div class="detail-root">
    <div class="view-top">
      <button class="back-btn" @click="emit('back')">← 回简单版</button>
      <div class="view-title">青大奇遇记 · 详细版</div>
      <div class="view-sub">{{ major.name }} · {{ year.label }} · {{ stageCfg.label }}</div>
    </div>

    <div v-if="tip" class="detail-tip">{{ tip }}</div>

    <!-- 配置 -->
    <template v-if="phase === 'config'">
      <div class="detail-hero">
        <div class="dh-badge">详细版</div>
        <div class="dh-title">把四年读得更细一点</div>
        <div class="dh-sub">8 学期 · 14 专业 · 8 个入学年级 · {{ DETAIL_ENDINGS.length }} 个详细版结局 · {{ DETAIL_LEGENDS.length }} 条校园传说 · 每学期 4 个事件</div>
        <div class="dh-note">比简单版更庞大：专业差异、随机事件、怀旧年级、校园传说与错误结局、考研本校 / 读博本校 / 本校任教延长路线。进度自动保存，也可手动存档；传说事件的危险选项会提前结束本局，结局照样收进图鉴。</div>
      </div>

      <div class="detail-sec">选择专业</div>
      <div class="major-grid">
        <button
          v-for="m in DETAIL_MAJORS"
          :key="m.id"
          class="major-card"
          :class="{ active: selectedMajor === m.id }"
          @click="selectedMajor = m.id"
        >
          <b>{{ m.name }}</b>
          <span>{{ m.college }}</span>
          <small>{{ m.campus }}</small>
          <em>{{ phdLabel(m) }}</em>
        </button>
      </div>
      <div class="major-detail">
        <div class="md-head">
          <b>{{ selectedMajorData.name }}</b>
          <span class="tag">{{ selectedMajorData.tags.join(' · ') }}</span>
        </div>
        <p>{{ selectedMajorData.desc }}</p>
        <p class="muted">🏫 {{ selectedMajorData.campus }} · {{ phdLabel(selectedMajorData) }}</p>
        <p class="muted">🎓 {{ masterLabel(selectedMajorData) }}</p>
        <p class="muted">{{ selectedMajorData.phdNote }}</p>
      </div>

      <div class="detail-sec">
        选择入学年级
        <span v-if="selectedYearData.nostalgia" class="tag warn">怀旧版</span>
      </div>
      <div class="year-row">
        <button
          v-for="y in DETAIL_YEARS"
          :key="y.id"
          class="year-btn"
          :class="{ active: selectedYear === y.id }"
          @click="selectedYear = y.id"
        >
          {{ y.label }}
        </button>
      </div>
      <div class="year-note">
        <b>{{ selectedYearData.span }}</b> · {{ selectedYearData.note }}
      </div>

      <div class="detail-actions">
        <button class="btn accent" @click="startNew">开始详细版</button>
        <button v-if="hasProgress" class="btn" @click="continueGame">继续上次进度</button>
        <button v-if="slotExists" class="btn ghost" @click="loadSlot">读取手动存档</button>
        <button class="btn ghost" @click="openBook('config')">结局册 / 校园传说</button>
        <button class="btn ghost" @click="emit('back')">回简单版</button>
      </div>
      <div class="detail-foot">详细版与简单版存档独立；结局册解锁进度合并计算。</div>
    </template>

    <!-- 游戏 -->
    <template v-else-if="phase === 'play'">
      <div class="detail-progress"><i :style="{ width: progress + '%' }"></i></div>
      <div class="detail-hud">
        <span>{{ stageCfg.label }} · 第 {{ state.stage }}/8 学期</span>
        <span>💰 {{ state.money }} · 🔬 {{ state.research }}</span>
      </div>
      <div class="detail-attrs">
        <div v-for="a in DETAIL_ATTRS" :key="a.k" class="da-row">
          <span class="da-ico">{{ a.e }}</span>
          <span class="da-name">{{ a.n }}</span>
          <span class="da-track"><i :style="{ width: state.attrs[a.k] + '%', background: a.c }"></i></span>
          <b>{{ state.attrs[a.k] }}</b>
        </div>
      </div>

      <div v-if="currentEvent" class="event-card">
        <div class="ec-tag">
          {{ stageCfg.label }}
          <span v-if="currentEvent.tags?.includes('legend')" class="tag danger">传说</span>
          <span v-else-if="currentEvent.tags?.includes('nostalgia')" class="tag warn">怀旧</span>
          <span v-else-if="currentEvent.tags?.includes('egg')" class="tag gold">彩蛋</span>
        </div>
        <div class="ec-title">{{ currentEvent.title }}</div>
        <div class="ec-text">{{ currentEvent.text }}</div>

        <div v-if="state.resultNote" class="ec-result">
          <div class="ec-note">{{ state.resultNote }}</div>
          <div v-if="pendingText(state.pending)" class="ec-delta">{{ pendingText(state.pending) }}</div>
          <button class="btn accent" style="width:100%;margin-top:12px;" @click="nextEvent">继续</button>
        </div>
        <div v-else class="ec-choices">
          <button v-for="(c, i) in currentEvent.choices" :key="i" class="ec-choice" @click="choose(i)">
            <span class="ec-no">{{ i + 1 }}</span>
            <span class="ec-t">{{ c.t }}</span>
            <span class="ec-go">›</span>
          </button>
        </div>
      </div>
      <div v-else class="event-card">
        <div class="ec-title">事件加载失败</div>
        <div class="ec-text">这一页好像被海风吹走了。</div>
        <button class="btn accent" style="width:100%;margin-top:12px;" @click="nextEvent">跳过</button>
      </div>

      <div class="detail-toolbar">
        <button class="btn ghost" @click="manualSave">存档</button>
        <button class="btn ghost" @click="openBook('play')">结局册</button>
        <button class="btn ghost" @click="showModifier = true">修改器</button>
        <button class="btn ghost" @click="showRestart = true">重开</button>
        <button class="btn ghost" @click="emit('back')">回简单版</button>
      </div>
    </template>

    <!-- 学期小结 -->
    <template v-else-if="phase === 'review'">
      <div class="review-hero">
        <div class="rh-emoji">🗓️</div>
        <div class="rh-title">{{ stageCfg.label }}结束</div>
        <div class="rh-sub">这一学期，你做了 {{ semesterLog.length }} 个选择。</div>
      </div>
      <div class="review-list">
        <div v-for="(l, i) in semesterLog" :key="i" class="review-item">
          <b>{{ l.title }}</b>
          <span>{{ l.choice }}</span>
          <small>{{ l.note }}</small>
        </div>
      </div>
      <div class="review-attrs">
        <span>💰 {{ state.money }}</span>
        <span>🔬 {{ state.research }}</span>
        <span v-for="a in DETAIL_ATTRS" :key="a.k">{{ a.e }} {{ state.attrs[a.k] }}</span>
      </div>
      <button class="btn accent" style="width:100%;margin-top:14px;" @click="finishSemester">
        {{ state.stage >= 8 ? '毕业结算' : '进入下一学期' }}
      </button>
      <div class="detail-toolbar">
        <button class="btn ghost" @click="manualSave">存档</button>
        <button class="btn ghost" @click="openBook('review')">结局册</button>
        <button class="btn ghost" @click="showModifier = true">修改器</button>
      </div>
    </template>

    <!-- 结局 -->
    <template v-else-if="phase === 'ending' || phase === 'extendEnding'">
      <div class="ending-hero">
        <div class="eh-emoji">{{ endingData.emoji }}</div>
        <div class="eh-label">{{ phase === 'extendEnding' ? '延长路线结局' : endingData.group === 'bad' ? '错误结局' : '毕业结局' }}</div>
        <div class="eh-title">{{ endingData.title }}</div>
        <div class="eh-desc">{{ endingData.desc }}</div>
      </div>
      <div v-if="endingData.group === 'bad'" class="detail-foot">故事停在了{{ stageCfg.label }}。这不是毕业，是你在大学里踩的一个坑，结局册已经记下了。</div>
      <div class="ending-stats">
        <div><b>{{ major.name }}</b><span>专业</span></div>
        <div><b>{{ year.label }}</b><span>年级</span></div>
        <div><b>{{ state.attrs.study }}</b><span>学业</span></div>
        <div><b>{{ state.attrs.social }}</b><span>社交</span></div>
        <div><b>{{ state.attrs.body }}</b><span>体力</span></div>
        <div><b>{{ state.attrs.mind }}</b><span>心态</span></div>
        <div><b>{{ state.attrs.skill }}</b><span>技能</span></div>
        <div><b>{{ state.research }}</b><span>科研</span></div>
      </div>
      <div v-if="eggTitles.length" class="ending-eggs">
        <div class="ee-title">本轮彩蛋称号</div>
        <div class="ee-list">
          <span v-for="e in eggTitles" :key="e.flag">{{ e.emoji }} {{ e.title }}</span>
        </div>
      </div>
      <div class="ending-actions">
        <button v-if="canExtend && phase === 'ending'" class="btn accent" @click="startExtended">
          继续走：{{ extendRoute === 'phd' ? '本校读博' : '本校读研' }}
        </button>
        <button class="btn" @click="shareEnding">分享结局</button>
        <button class="btn ghost" @click="openBook('ending')">结局册</button>
        <button class="btn ghost" @click="showModifier = true">修改器</button>
        <button class="btn ghost" @click="restart">再玩一次</button>
        <button class="btn ghost" @click="emit('back')">回简单版</button>
      </div>
      <div class="detail-foot">已解锁 {{ totalUnlocked }} / {{ TOTAL_ENDINGS }} 个结局（含简单版 {{ ADV_ENDINGS.length }} 个）</div>
    </template>

    <!-- 延长路线 -->
    <template v-else-if="phase === 'extend'">
      <div class="extend-hero">
        <div class="eh-emoji">{{ extendData.emoji }}</div>
        <div class="eh-label">延长路线</div>
        <div class="eh-title">{{ extendData.title }}</div>
        <div class="eh-desc">{{ extendData.desc }}</div>
      </div>
      <div v-if="extendStageData" class="event-card">
        <div class="ec-tag">{{ extendData.title }} · {{ state.extendedStage + 1 }}/{{ extendData.stages.length }}</div>
        <div class="ec-title">{{ extendStageData.title }}</div>
        <div class="ec-text">{{ extendStageData.text }}</div>
        <div class="ec-choices">
          <button v-for="(c, i) in extendStageData.choices" :key="i" class="ec-choice" @click="chooseExtend(i)">
            <span class="ec-no">{{ i + 1 }}</span>
            <span class="ec-t">{{ c.t }}</span>
            <span class="ec-go">›</span>
          </button>
        </div>
        <div v-if="extendStageData.choices.some((c) => c.f === 'ext_phd') && !phdEligible(major)" class="detail-foot" style="text-align:left;">
          提示：{{ major.name }}本校没有博士点，选择「继续读博（本校）」会走外校读博分支。
        </div>
      </div>
      <div class="detail-foot">延长路线会继续累加属性与科研，最终结局单独收录进结局册。</div>
    </template>

    <!-- 结局册 -->
    <template v-else-if="phase === 'book'">
      <div class="book-head">
        <div>
          <b>结局册</b>
          <span v-if="bookGroup === 'legend'">{{ (meta.legends || []).length }} / {{ DETAIL_LEGENDS.length }} 条校园传说</span>
          <span v-else>{{ totalUnlocked }} / {{ TOTAL_ENDINGS }}（含简单版 {{ ADV_ENDINGS.length }} 个）</span>
        </div>
        <button class="btn ghost" @click="closeBook">返回</button>
      </div>
      <div class="book-tabs">
        <button
          v-for="g in bookTabs"
          :key="g.id"
          class="book-tab"
          :class="{ active: bookGroup === g.id }"
          @click="bookGroup = g.id"
        >
          {{ g.label }} · {{ g.count }}
        </button>
      </div>
      <div v-if="bookGroup === 'legend'" class="book-grid">
        <div
          v-for="l in DETAIL_LEGENDS"
          :key="l.id"
          class="book-item"
          :class="{ got: (meta.legends || []).includes(l.id) }"
        >
          <div class="bi-head">
            <span class="bi-emoji">{{ (meta.legends || []).includes(l.id) ? l.emoji : '❓' }}</span>
            <b>{{ (meta.legends || []).includes(l.id) ? l.title : '???' }}</b>
          </div>
          <p v-if="(meta.legends || []).includes(l.id)">{{ l.desc }}</p>
          <p v-else class="bi-hint">{{ hintsUnlocked ? l.hint : '继续游玩解锁（12 个结局后显示线索）' }}</p>
        </div>
      </div>
      <div v-else class="book-grid">
        <div
          v-for="e in bookList"
          :key="e.id"
          class="book-item"
          :class="{ got: meta.endings.includes(e.id) }"
        >
          <div class="bi-head">
            <span class="bi-emoji">{{ meta.endings.includes(e.id) ? e.emoji : '🔒' }}</span>
            <b>{{ meta.endings.includes(e.id) ? e.title : '???' }}</b>
          </div>
          <p v-if="meta.endings.includes(e.id)">{{ e.desc }}</p>
          <p v-else class="bi-hint">{{ hintsUnlocked ? e.hint : '继续游玩解锁（12 个结局后显示提示）' }}</p>
        </div>
      </div>
      <div class="book-note">
        修改器：累计 6 个解锁 · 20 个解锁普通结局 · 30 个解锁全部结局
        <br>「校园传说」按目击事件收录，不要求走到毕业。
      </div>
    </template>

    <!-- 修改器 -->
    <div v-if="showModifier" class="overlay" @click.self="showModifier = false">
      <div class="mod-card">
        <div class="mod-head">
          <b>命运修改器</b>
          <span>{{ totalUnlocked }} / {{ TOTAL_ENDINGS }} 结局</span>
        </div>
        <div v-if="!modifierUnlocked" class="mod-locked">
          再解锁 {{ 6 - totalUnlocked }} 个结局即可使用修改器。
          <div class="mod-progress"><i :style="{ width: Math.min(100, totalUnlocked / 6 * 100) + '%' }"></i></div>
        </div>
        <template v-else>
          <div class="mod-attrs">
            <div v-for="a in DETAIL_ATTRS" :key="a.k" class="mod-attr">
              <button @click="modAttr(a.k, -5)">−</button>
              <span>{{ a.e }} {{ a.n }} <b>{{ state.attrs[a.k] }}</b></span>
              <button @click="modAttr(a.k, 5)">＋</button>
            </div>
          </div>
          <div class="mod-row">
            <button @click="modMoney(500)">💰 金钱 +500</button>
            <button @click="modResearch(5)">🔬 科研 +5</button>
          </div>
          <div class="mod-flags">
            <button v-for="f in MOD_FLAGS" :key="f.flag" @click="addFlag(f.flag)">{{ f.label }}</button>
          </div>
          <div class="mod-row">
            <button @click="skipEvent">跳过当前事件</button>
            <button @click="redraw">重抽随机事件</button>
            <button @click="jumpStage">跳到下一学期</button>
          </div>
          <div class="mod-row">
            <button v-if="unlockNormalUnlocked" class="danger" @click="unlockNormal">解锁全部普通结局</button>
            <button v-if="unlockAllUnlocked" class="danger" @click="unlockAll">解锁全部结局</button>
          </div>
          <div class="mod-note">修改器只影响详细版本机存档与结局册，不改动简单版进度。</div>
        </template>
        <button class="btn" style="width:100%;margin-top:12px;" @click="showModifier = false">关闭</button>
      </div>
    </div>

    <!-- 重开确认 -->
    <div v-if="showRestart" class="overlay" @click.self="showRestart = false">
      <div class="mod-card" style="max-width:340px;">
        <div class="mod-head"><b>重新开始详细版</b></div>
        <p class="mod-note" style="margin-top:10px;">当前进度会清空，已解锁结局保留。确定吗？</p>
        <div class="mod-row" style="margin-top:14px;">
          <button class="btn ghost" @click="showRestart = false">取消</button>
          <button class="btn accent" @click="restart">重新开始</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.detail-root { padding-bottom: 8px; }
.detail-tip {
  position: fixed;
  left: 50%;
  bottom: 86px;
  transform: translateX(-50%);
  z-index: 80;
  padding: 8px 16px;
  border-radius: 999px;
  background: rgba(17, 24, 39, 0.9);
  color: #fff;
  font-size: 12px;
  white-space: nowrap;
}
.detail-hero {
  padding: 22px 20px;
  border-radius: 18px;
  background: linear-gradient(150deg, #0b3a75, #1b66c9 55%, #38bdf8);
  color: #fff;
}
.dh-badge {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.35);
  font-size: 10px;
  letter-spacing: 2px;
}
.dh-title { margin-top: 8px; font-size: 23px; font-weight: 900; }
.dh-sub { margin-top: 6px; font-size: 12px; opacity: 0.9; }
.dh-note { margin-top: 10px; font-size: 12px; line-height: 1.8; opacity: 0.9; }
.detail-sec { margin: 18px 0 9px; font-size: 14px; font-weight: 800; display: flex; align-items: center; gap: 8px; }
.major-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.major-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  padding: 10px 11px;
  border-radius: 11px;
  border: 1px solid var(--border);
  background: var(--card);
  color: var(--text);
  font-family: inherit;
  text-align: left;
  cursor: pointer;
}
.major-card b { font-size: 13px; }
.major-card span { font-size: 10px; color: var(--text-light); }
.major-card small { font-size: 10px; color: var(--text-sub); line-height: 1.4; }
.major-card em { margin-top: 2px; font-size: 9px; font-style: normal; color: var(--primary); }
.major-card.active { border-color: var(--primary); background: var(--primary-soft); box-shadow: 0 0 0 1px var(--primary); }
.major-detail { margin-top: 10px; padding: 13px 14px; border-radius: 12px; background: var(--soft-fg); border: 1px solid var(--border); }
.md-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
.md-head b { font-size: 14px; }
.major-detail p { margin: 7px 0 0; font-size: 12px; line-height: 1.8; color: var(--text-sub); }
.tag { font-size: 9px; padding: 2px 7px; border-radius: 999px; background: var(--primary-soft); color: var(--primary); font-weight: 700; }
.tag.warn { background: #fef3c7; color: #92400e; }
.tag.gold { background: #fef3c7; color: #92400e; }
.tag.danger { background: #fee2e2; color: #991b1b; }
.year-row { display: flex; flex-wrap: wrap; gap: 6px; }
.year-btn { padding: 7px 11px; border-radius: 9px; border: 1px solid var(--border); background: var(--card); color: var(--text); font-family: inherit; font-size: 12px; cursor: pointer; }
.year-btn.active { background: var(--primary); border-color: var(--primary); color: #fff; font-weight: 700; }
.year-note { margin-top: 8px; padding: 10px 12px; border-radius: 10px; background: var(--soft-fg); border: 1px solid var(--border); font-size: 11px; line-height: 1.8; color: var(--text-sub); }
.detail-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.detail-actions .btn { flex: 1; min-width: 120px; }
.detail-foot { padding: 14px 6px 4px; text-align: center; font-size: 11px; color: var(--text-light); line-height: 1.8; }
.detail-progress { height: 6px; border-radius: 6px; background: var(--bar); overflow: hidden; margin-top: 2px; }
.detail-progress i { display: block; height: 100%; border-radius: 6px; background: linear-gradient(90deg, #1b66c9, #38bdf8); transition: width 0.25s; }
.detail-hud { display: flex; justify-content: space-between; gap: 8px; margin-top: 7px; font-size: 11px; color: var(--text-light); }
.detail-attrs { margin-top: 8px; padding: 12px 13px; border-radius: 12px; background: var(--card); border: 1px solid var(--border); display: flex; flex-direction: column; gap: 7px; }
.da-row { display: grid; grid-template-columns: 20px 34px 1fr 26px; align-items: center; gap: 7px; }
.da-ico { font-size: 13px; }
.da-name { font-size: 11px; color: var(--text-sub); }
.da-track { height: 6px; border-radius: 999px; background: var(--bar); overflow: hidden; }
.da-track i { display: block; height: 100%; border-radius: 999px; transition: width 0.3s; }
.da-row b { font-size: 12px; text-align: right; }
.event-card { margin-top: 11px; padding: 17px; border-radius: 15px; background: var(--card); border: 1px solid var(--border); }
.ec-tag { font-size: 10px; color: var(--primary); font-weight: 800; letter-spacing: 1px; display: flex; align-items: center; gap: 6px; }
.ec-title { margin-top: 5px; font-size: 19px; font-weight: 900; }
.ec-text { margin-top: 9px; font-size: 13px; line-height: 1.95; color: var(--text-sub); white-space: pre-wrap; }
.ec-choices { display: flex; flex-direction: column; gap: 8px; margin-top: 13px; }
.ec-choice {
  display: flex; align-items: center; gap: 10px; width: 100%; padding: 12px 13px;
  border-radius: 11px; border: 1px solid var(--border); background: var(--soft-fg);
  color: var(--text); font-family: inherit; font-size: 13px; text-align: left; cursor: pointer;
}
.ec-choice:hover { border-color: var(--primary); }
.ec-no { flex: 0 0 24px; height: 24px; border-radius: 50%; background: var(--primary-soft); color: var(--primary); font-size: 11px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; }
.ec-t { flex: 1; line-height: 1.5; }
.ec-go { color: var(--text-light); font-size: 17px; }
.ec-result { margin-top: 13px; padding-top: 12px; border-top: 1px dashed var(--border); }
.ec-note { font-size: 13px; line-height: 1.8; color: var(--text); }
.ec-delta { margin-top: 6px; font-size: 11px; color: var(--primary); font-weight: 700; }
.detail-toolbar { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 11px; }
.detail-toolbar .btn { flex: 1; min-width: 72px; padding: 8px 6px; font-size: 11px; }
.review-hero { padding: 22px; border-radius: 16px; text-align: center; background: linear-gradient(160deg, var(--primary-soft), var(--soft-fg)); border: 1px solid var(--border); }
.rh-emoji { font-size: 34px; }
.rh-title { margin-top: 5px; font-size: 20px; font-weight: 900; }
.rh-sub { margin-top: 4px; font-size: 12px; color: var(--text-sub); }
.review-list { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
.review-item { padding: 11px 13px; border-radius: 11px; background: var(--card); border: 1px solid var(--border); display: flex; flex-direction: column; gap: 3px; }
.review-item b { font-size: 13px; }
.review-item span { font-size: 12px; color: var(--primary); }
.review-item small { font-size: 11px; color: var(--text-sub); line-height: 1.6; }
.review-attrs { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; font-size: 11px; color: var(--text-sub); }
.ending-hero { padding: 26px 20px; border-radius: 18px; text-align: center; background: linear-gradient(160deg, var(--primary-soft), var(--soft-fg)); border: 1px solid var(--border); }
.eh-emoji { font-size: 48px; line-height: 1.1; }
.eh-label { margin-top: 6px; font-size: 10px; letter-spacing: 2px; color: var(--primary); font-weight: 800; }
.eh-title { margin-top: 4px; font-size: 23px; font-weight: 900; }
.eh-desc { margin-top: 11px; font-size: 13px; line-height: 1.95; color: var(--text-sub); text-align: left; }
.ending-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; margin-top: 12px; }
.ending-stats > div { padding: 9px 4px; border-radius: 10px; background: var(--soft-fg); border: 1px solid var(--border); text-align: center; }
.ending-stats b { display: block; font-size: 14px; color: var(--primary); line-height: 1.3; }
.ending-stats span { font-size: 9px; color: var(--text-light); }
.ending-eggs { margin-top: 12px; padding: 13px; border-radius: 12px; background: #fffbeb; border: 1px solid #fde68a; }
.ee-title { font-size: 12px; font-weight: 800; color: #92400e; }
.ee-list { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 7px; }
.ee-list span { font-size: 10px; padding: 3px 8px; border-radius: 999px; background: #fef3c7; color: #92400e; }
.ending-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 13px; }
.ending-actions .btn { flex: 1; min-width: 120px; }
.extend-hero { padding: 22px 20px; border-radius: 16px; text-align: center; background: linear-gradient(160deg, #ecfdf5, var(--soft-fg)); border: 1px solid var(--border); }
.book-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.book-head b { font-size: 18px; }
.book-head span { display: block; margin-top: 3px; font-size: 11px; color: var(--text-light); }
.book-tabs { display: flex; gap: 6px; margin-top: 12px; flex-wrap: wrap; }
.book-tab { padding: 7px 11px; border-radius: 999px; border: 1px solid var(--border); background: var(--card); color: var(--text-sub); font-family: inherit; font-size: 11px; cursor: pointer; }
.book-tab.active { background: var(--primary); border-color: var(--primary); color: #fff; font-weight: 700; }
.book-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; margin-top: 12px; }
.book-item { padding: 12px; border-radius: 12px; background: var(--card); border: 1px solid var(--border); opacity: 0.62; }
.book-item.got { opacity: 1; border-color: var(--primary); background: var(--soft-fg); }
.bi-head { display: flex; align-items: center; gap: 7px; }
.bi-emoji { font-size: 20px; }
.bi-head b { font-size: 12px; }
.book-item p { margin: 7px 0 0; font-size: 11px; line-height: 1.7; color: var(--text-sub); }
.book-item .bi-hint { color: var(--text-light); }
.book-note { padding: 14px 6px 4px; text-align: center; font-size: 10px; color: var(--text-light); line-height: 1.8; }
.overlay { position: fixed; inset: 0; z-index: 70; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(6, 20, 40, 0.55); backdrop-filter: blur(3px); overflow-y: auto; }
.mod-card { width: 100%; max-width: 420px; max-height: 86vh; overflow-y: auto; padding: 18px; border-radius: 16px; background: var(--card); box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3); }
.mod-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.mod-head b { font-size: 16px; }
.mod-head span { font-size: 10px; color: var(--text-light); }
.mod-locked { margin-top: 12px; font-size: 12px; line-height: 1.8; color: var(--text-sub); }
.mod-progress { height: 6px; border-radius: 999px; background: var(--bar); overflow: hidden; margin-top: 8px; }
.mod-progress i { display: block; height: 100%; background: var(--primary); }
.mod-attrs { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px; margin-top: 12px; }
.mod-attr { display: flex; align-items: center; justify-content: space-between; gap: 4px; padding: 6px 7px; border-radius: 9px; background: var(--soft-fg); }
.mod-attr span { font-size: 10px; color: var(--text-sub); }
.mod-attr b { color: var(--text); }
.mod-attr button { width: 24px; height: 24px; border-radius: 7px; border: 1px solid var(--border); background: var(--card); color: var(--text); cursor: pointer; }
.mod-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 9px; }
.mod-row button, .mod-flags button { padding: 6px 9px; border-radius: 8px; border: 1px solid var(--border); background: var(--soft-fg); color: var(--text); font-family: inherit; font-size: 10px; cursor: pointer; }
.mod-row button.danger { background: #fef2f2; border-color: #fecaca; color: #b91c1c; }
.mod-flags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 9px; }
.mod-note { margin-top: 10px; font-size: 10px; line-height: 1.7; color: var(--text-light); }
@media (max-width: 360px) {
  .major-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ending-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .detail-toolbar .btn { min-width: 60px; }
}
</style>
