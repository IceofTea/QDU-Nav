<!-- @模块：src/components/adventure/DetailGame.vue —— 青大模拟器 -->
<script setup>
/**
 * 青大模拟器：8–10 学期 / 14 专业 / 默认青大版 + 2018–2025 九个入学年级 / 295 事件 / 58 个完整版结局 + 12 个简单版结局。
 * - 与简单版存档完全独立，随时可切回简单版
 * - 自动保存 + 手动存档槽；结局册合并简单版计算解锁进度
 * - 2022 年 12 月提前放假 / 2023 年 2 月推迟期末真实时间线
 * - 挂科 / 绩点预警 / 补考随机事件，属性条实时标注结局线
 * - 临床医学五年制 10 学期；计算机 ChatGPT / AI Agent 真实时间线；贴吧线按开局选择分支
 * - 玩法导览 + 毕业典礼 1/3 抽票 / 买票 / 卖票（不触发错误结局）
 * - 结局页七轴雷达图 + 称号 + 四年侧写；延长路线每阶段可继续或就此结局
 * - 修改器阈值：累计 6 个结局解锁，12 个显示提示，20 个解锁普通结局，30 个全解锁
 * - 家教试讲：4 道高中数学选择题，正确率决定工资与心态 / 体力
 * - 秋招 / 春招专业面：按专业抽 4 道基础题，正确率决定签约金与面试评价
 */
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import {
  DETAIL_MAJORS, DETAIL_YEARS, DETAIL_STAGES,
  DETAIL_ATTRS, majorById, yearById, phdLabel, masterLabel, phdEligible,
  stagesForMajor, totalStagesFor
} from '../../data/adventureMajors.js'
import { drawMonthEvents, redrawRandomEvents, eventById } from '../../data/adventureEvents.js'
import {
  monthMeta, totalMonthsFor, allowanceFor, fixedCostFor, budgetPlansFor,
  MONTHS_PER_TERM, licenseStepFor, MONTH_LABELS,
  ECONOMY, TERM_SCHOLARSHIPS, YEAR_SCHOLARSHIPS,
  startupBonusFor, dormFeeFor, loanArrivalFor, semesterCompAfter, compBreakdown,
  examScoreFor, examRankFor
} from '../../data/adventureMonths.js'
import {
  DETAIL_ENDINGS, DETAIL_ENDING_GROUPS, DETAIL_EGG_TITLES,
  detailEndingById, resolveDetailEnding, DETAIL_EXTENDED_ROUTES, resolveExtendedEnding,
  resolveExtendedEarly
} from '../../data/adventureDetailEndings.js'
import { DETAIL_LEGENDS } from '../../data/adventureEventsLegends.js'
import {
  DETAIL_ATTR_GUIDE, DETAIL_STAT_GUIDE, DETAIL_GUIDE_INTRO,
  DETAIL_ENDING_GUIDE, DETAIL_LEGEND_GUIDE, DETAIL_GRADUATION_GUIDE
} from '../../data/adventureGuide.js'
import { getJson, setJson } from '../../utils/safeStorage.js'
import { ADV_ENDINGS } from '../../data/adventure.js'
import { drawTutorQuiz } from '../../data/adventureTutorQuiz.js'
import { drawInterviewQuiz } from '../../data/adventureInterviewQuiz.js'
import {
  TRAVEL_SPOTS, TRAVEL_GROUPS, travelSpotById, travelGroupById, drawTravelSpots, travelCompletion
} from '../../data/adventureTravelSpots.js'
import {
  HOMETOWNS, hometownById, hometownFare, campusOf,
  CET_FEE, CET_TRANSPORT, CET_SEAT_RATE,
  cetLevelLabel, rollCetScore, cetPassed, cet6Locked, cetSummary,
  resolveCareerOutcome, routeLabel, inferRoute
} from '../../data/adventureCareer.js'

const props = defineProps({
  backLabel: { type: String, default: '回简单版' },
  // 贴吧版没有简单版：分母只算完整版结局，也不合并简单版结局册
  standalone: { type: Boolean, default: false }
})
const emit = defineEmits(['back'])

const THEME_KEY = 'qdu_adv_theme'
const isDark = ref(false)
function toggleTheme() {
  const dark = !document.body.classList.contains('dark')
  document.body.classList.toggle('dark', dark)
  isDark.value = dark
  try { localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light') } catch { /* noop */ }
}

const STATE_KEY = 'qdu_adv_detail_v1'
const SLOT_KEY = 'qdu_adv_detail_slot_v1'
const META_KEY = 'qdu_adv_detail_meta_v1'
const CLASSIC_KEY = 'qdu_adv_endings_v1'
const TOTAL_ENDINGS = computed(() => ADV_ENDINGS.length + DETAIL_ENDINGS.length)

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
  { flag: 'lucky_fish', label: '锦鲤' },
  { flag: 'student_union', label: '学生会' },
  { flag: 'union_side', label: '学生会外快' },
  { flag: 'tutor', label: '家教' },
  { flag: 'failed_course', label: '挂科' },
  { flag: 'bigco_offer', label: '大厂 offer' },
  { flag: 'grid_intern', label: '电网实习' },
  { flag: 'moot_court', label: '模拟法庭' },
  { flag: 'anatomy_lover', label: '解剖课' },
  { flag: 'money_saver', label: '省钱达人' },
  { flag: 'cherry_blossom', label: '樱花限定' },
  { flag: 'navy_day', label: '海军节' },
  { flag: 'shilaoren_witness', label: '石老人' },
  { flag: 'laoshan_hike', label: '崂山登顶' },
  { flag: 'skip_sea', label: '逃课看海' },
  { flag: 'tieba_user', label: '玩贴吧' },
  { flag: 'tieba_smallbar', label: '小吧主' },
  { flag: 'tieba_barowner', label: '吧主' },
  { flag: 'agent_engineer', label: 'Agent 工程化' },
  { flag: 'clinical_master', label: '临床专硕' },
  { flag: 'clinical_public', label: '医学转岗' },
  { flag: 'textile_grad', label: '纺织考研' },
  { flag: 'textile_civil', label: '纺织考公' }
]

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, Number(n) || 0))
}

function newAttrs(major) {
  const a = { study: 40, social: 40, body: 40, mind: 50, skill: 40, experience: 10, anxiety: 20 }
  for (const k of Object.keys(major?.bonus || {})) a[k] = clamp(a[k] + major.bonus[k], 0, 100)
  return a
}

function defaultGraduation() {
  return {
    active: false,
    stage: 'draw',
    ticket: '',
    result: '',
    title: '',
    detail: '',
    risk: false
  }
}

function defaultState() {
  return {
    version: 2,
    phase: 'config',
    majorId: 'cs',
    year: 0,
    gender: 'male',
    stage: 1,
    month: 1,
    absMonth: 1,
    attrs: { study: 40, social: 40, body: 40, mind: 50, skill: 40, experience: 10, anxiety: 20 },
    money: 1500,
    research: 0,
    flags: [],
    seen: [],
    log: [],
    ledger: [],
    monthStartAttrs: null,
    monthStartMoney: 1500,
    budgetNote: '',
    queue: [],
    currentIndex: 0,
    resultNote: '',
    pending: null,
    quiz: null,
    hometown: 'default',
    route: '',
    dormPlan: 'normal',
    dormMood: 70,
    familyScore: 60,
    partner: false,
    partnerAt: 3 + Math.floor(Math.random() * 26),
    gradPhoto: null,
    takeoutVigilance: 0,
    lastBudget: '',
    cookMonths: 0,
    cookSaved: 0,
    cet: { cet4: 0, cet6: 0, cet4PassStage: 0, cet6PassStage: 0, attempts: 0 },
    cetPicker: null,
    travelSpots: [],
    travelPick: null,
    lotteryBuys: 0,
    lotteryWins: 0,
    lotteryBest: 0,
    endingId: '',
    graduation: defaultGraduation(),
    extendedRoute: '',
    extendedStage: 0,
    extendedLog: [],
    license: { step: 0, passed: false, fails: 0 },
    loan: false,
    loanDebt: 0,
    comprehensive: 40,
    volunteerHours: 0,
    scholarships: [],
    termScholarship: null,
    yearScholarship: null,
    termExam: null,
    lastVolunteer: 0,
    rewardsSettled: false,
    dormCookMonths: 0,
    dormRaids: 0,
    started: false,
    modUsed: false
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
  // v1 是按学期推进的旧存档，无法精确映射到月度时间线；只保留图鉴，进度从头开始。
  if (Number(saved.version) < 2) return base
  return {
    ...base,
    ...saved,
    attrs: { ...base.attrs, ...(saved.attrs || {}) },
    flags: Array.isArray(saved.flags) ? saved.flags : [],
    seen: Array.isArray(saved.seen) ? saved.seen : [],
    log: Array.isArray(saved.log) ? saved.log : [],
    queue: Array.isArray(saved.queue) ? saved.queue : [],
    graduation: { ...defaultGraduation(), ...(saved.graduation || {}) },
    license: { step: 0, passed: false, fails: 0, ...(saved.license || {}) },
    ledger: Array.isArray(saved.ledger) ? saved.ledger : [],
    month: Math.min(MONTHS_PER_TERM, Math.max(1, Number(saved.month) || 1)),
    absMonth: Number(saved.absMonth) || ((Number(saved.stage) || 1) - 1) * MONTHS_PER_TERM + (Math.min(MONTHS_PER_TERM, Math.max(1, Number(saved.month) || 1))),
    monthStartAttrs: saved.monthStartAttrs || null,
    monthStartMoney: saved.monthStartMoney == null ? Number(saved.money) || 0 : Number(saved.monthStartMoney),
    extendedLog: Array.isArray(saved.extendedLog) ? saved.extendedLog : [],
    scholarships: Array.isArray(saved.scholarships) ? saved.scholarships : [],
    quiz: saved.quiz && Array.isArray(saved.quiz.questions) && saved.quiz.questions.length ? saved.quiz : null,
    hometown: typeof saved.hometown === 'string' ? saved.hometown : 'default',
    route: typeof saved.route === 'string' ? saved.route : '',
    dormPlan: saved.dormPlan || 'normal',
    dormMood: saved.dormMood == null ? 70 : Math.max(0, Math.min(100, Number(saved.dormMood) || 0)),
    familyScore: saved.familyScore == null ? 60 : Math.max(0, Math.min(100, Number(saved.familyScore) || 0)),
    partner: !!saved.partner,
    partnerAt: saved.partnerAt == null ? 3 + Math.floor(Math.random() * 26) : Number(saved.partnerAt),
    gradPhoto: saved.gradPhoto && typeof saved.gradPhoto === 'object' ? saved.gradPhoto : null,
    takeoutVigilance: Math.max(0, Number(saved.takeoutVigilance) || 0),
    lastBudget: typeof saved.lastBudget === 'string' ? saved.lastBudget : '',
    cookMonths: Math.max(0, Number(saved.cookMonths) || 0),
    cookSaved: Math.max(0, Number(saved.cookSaved) || 0),
    cet: { ...base.cet, ...(saved.cet && typeof saved.cet === 'object' ? saved.cet : {}) },
    cetPicker: saved.cetPicker && typeof saved.cetPicker === 'object' ? saved.cetPicker : null,
    travelSpots: Array.isArray(saved.travelSpots) ? saved.travelSpots.filter((x) => travelSpotById(x)) : [],
    travelPick: saved.travelPick && typeof saved.travelPick === 'object' ? saved.travelPick : null,
    lotteryBuys: Math.max(0, Number(saved.lotteryBuys) || 0),
    lotteryWins: Math.max(0, Number(saved.lotteryWins) || 0),
    lotteryBest: Math.max(0, Number(saved.lotteryBest) || 0),
    loan: !!saved.loan,
    loanDebt: Number(saved.loanDebt) || 0,
    comprehensive: Number(saved.comprehensive) || 40,
    volunteerHours: Number(saved.volunteerHours ?? saved.termVolunteer) || 0
  }
}

const state = ref(loadState())
const phase = ref(state.value.phase || 'config')
const meta = ref(loadMeta())
const classicEndings = ref(Array.isArray(getJson(CLASSIC_KEY, [])) ? getJson(CLASSIC_KEY, []) : [])
const selectedMajor = ref(state.value.majorId || 'cs')
const selectedYear = ref(state.value.year == null ? 0 : state.value.year)
const selectedGender = ref(state.value.gender || 'male')
const selectedLoan = ref(!!state.value.loan)
const selectedHometown = ref(state.value.hometown || 'default')
const showLaiwu = ref(false)
const showTravel = ref(false)
const showGenderTip = ref(false)
const showExtendConfirm = ref(false)
const bookGroup = ref('graduate')
const bookReturn = ref('play')
const showModifier = ref(false)
const showRestart = ref(false)
const slotExists = ref(false)
const showGuide = ref(false)
const guideTab = ref('intro')
const GUIDE_TABS = [
  { id: 'intro', label: '快速上手', icon: '🚀' },
  { id: 'attrs', label: '属性说明', icon: '📊' },
  { id: 'ending', label: '结局条件', icon: '🏆' },
  { id: 'legend', label: '校园传说', icon: '🚨' },
  { id: 'graduation', label: '毕业典礼', icon: '🎟️' }
]
const ATTR_THRESHOLDS = {
  study: [35, 50, 68, 82, 85],
  social: [60, 62, 65, 70, 72],
  body: [60, 85],
  mind: [45, 70, 85],
  skill: [62, 65, 68, 70, 75],
  experience: [30, 60, 80],
  anxiety: [60, 80, 90]
}
const tip = ref('')
let tipTimer = null

const major = computed(() => majorById(state.value.majorId))
const year = computed(() => yearById(state.value.year))
const stages = computed(() => stagesForMajor(state.value.majorId))
const totalStages = computed(() => totalStagesFor(state.value.majorId))
const stageCfg = computed(() => stages.value[state.value.stage - 1] || stages.value[0])
const progress = computed(() => {
  const total = totalStages.value * MONTHS_PER_TERM
  const inner = state.value.queue.length
    ? Math.min(1, (state.value.currentIndex + (state.value.resultNote ? 0.5 : 0)) / state.value.queue.length)
    : (phase.value === 'month' ? 1 : 0)
  const abs = (state.value.stage - 1) * MONTHS_PER_TERM + (state.value.month || 1) - 1
  return Math.min(100, Math.round(((abs + inner) / total) * 100))
})
const monthInfo = computed(() => monthMeta(state.value))
const termLabel = computed(() => {
  const y = Number(state.value.year) || 0
  if (!y) {
    return (state.value.stage % 2 === 1 ? '秋季学期' : '春季学期') + ' · ' + monthInfo.value.label
  }
  return (y + Math.floor(state.value.stage / 2)) + ' 年 ' + (state.value.stage % 2 === 1 ? '秋' : '春') + ' · ' + monthInfo.value.label
})
const currentEvent = computed(() => eventById(state.value.queue[state.value.currentIndex]))
const quizQuestion = computed(() => {
  const q = state.value.quiz
  if (!q || !Array.isArray(q.questions)) return null
  return q.questions[q.index] || null
})
const quizIsInterview = computed(() => state.value.quiz?.kind === 'interview')
const majorName = computed(() => majorById(state.value.majorId)?.name || '本专业')
const eventToneClass = computed(() => {
  const tags = currentEvent.value?.tags || []
  if (tags.includes('legend')) return 'tone-legend'
  if (tags.includes('license')) return 'tone-license'
  if (tags.includes('vacation')) return 'tone-vacation'
  if (tags.includes('gala')) return 'tone-gala'
  if (tags.includes('calendar')) return 'tone-calendar'
  if (tags.includes('tourism')) return 'tone-tour'
  if (tags.includes('nostalgia')) return 'tone-nostalgia'
  if (tags.includes('egg')) return 'tone-egg'
  return 'tone-main'
})
const semesterLog = computed(() => state.value.log.filter((l) => l.stage === state.value.stage))
const semesterLedger = computed(() => (state.value.ledger || []).filter((l) => l.stage === state.value.stage))
const semesterNet = computed(() => {
  const planNet = semesterLedger.value.reduce((s, l) => s + (Number(l.net) || 0), 0)
  const eventNet = semesterLog.value.reduce((s, l) => s + (Number(l.money) || 0), 0)
  return planNet + eventNet
})
const lifetimeMonths = computed(() => (state.value.ledger || []).length)
const lifetimePlanNet = computed(() => (state.value.ledger || []).reduce((s, l) => s + (Number(l.net) || 0), 0))
const lifetimeEventNet = computed(() => (state.value.log || []).reduce((s, l) => s + (Number(l.money) || 0), 0))
const lifetimeScholarship = computed(() => (state.value.scholarships || []).reduce((s, x) => s + (Number(x.amount) || 0), 0))
const lifetimeLoanIn = computed(() => (state.value.ledger || []).reduce((s, l) => s + (Number(l.loanIn) || 0), 0))
const familyTuition = computed(() => Math.ceil(totalStages.value / 2) * ECONOMY.tuition)
const lifetimeFamily = computed(() => 1500 + (state.value.ledger || []).reduce((s, l) => s + (Number(l.allowance) || 0) + (Number(l.startup) || 0) + (Number(l.income) || 0), 0))
const lifetimeSpend = computed(() => (state.value.ledger || []).reduce((s, l) => s + (Number(l.tuition) || 0) + (Number(l.dorm) || 0) + (Number(l.fixed) || 0) + (Number(l.spend) || 0), 0))
const toughestMonth = computed(() => {
  const list = (state.value.ledger || []).map((l) => {
    const log = (state.value.log || []).filter((x) => x.stage === l.stage && (x.month || 1) === l.month)
    const eventNet = log.reduce((s, x) => s + (Number(x.money) || 0), 0)
    return { ...l, monthNet: (Number(l.net) || 0) + eventNet }
  })
  if (!list.length) return null
  return list.reduce((a, b) => (b.monthNet < a.monthNet ? b : a), list[0])
})
const monthLog = computed(() => state.value.log.filter((l) => l.stage === state.value.stage && (l.month || 1) === (state.value.month || 1)))
const currentLedger = computed(() => (state.value.ledger || []).find((l) => l.stage === state.value.stage && l.month === state.value.month) || null)
const monthNet = computed(() => (Number(state.value.money) || 0) - (Number(state.value.monthStartMoney) || 0))
const monthEventMoney = computed(() => monthNet.value - (currentLedger.value?.net || 0))
const monthDelta = computed(() => {
  const base = state.value.monthStartAttrs
  if (!base) return []
  return DETAIL_ATTRS.map((a) => ({
    ...a,
    diff: (Number(state.value.attrs[a.k]) || 0) - (Number(base[a.k]) || 0)
  })).filter((a) => a.diff !== 0)
})
const pendingChips = computed(() => {
  const p = state.value.pending
  if (!p) return []
  const out = []
  for (const k of Object.keys(p.delta || {})) {
    const a = DETAIL_ATTRS.find((x) => x.k === k)
    if (!a || !p.delta[k]) continue
    const good = k === 'anxiety' ? p.delta[k] < 0 : p.delta[k] > 0
    out.push({ k, label: a.n, icon: a.e, value: p.delta[k], tone: good ? 'up' : 'down' })
  }
  if (p.money) out.push({ k: 'money', label: '生活费', icon: '💰', value: p.money, tone: p.money > 0 ? 'up' : 'down', money: true })
  if (p.research) out.push({ k: 'research', label: '科研', icon: '🔬', value: p.research, tone: 'up' })
  if (p.comp) out.push({ k: 'comp', label: '综测', icon: '🧮', value: p.comp, tone: 'up' })
  if (p.vol) out.push({ k: 'vol', label: '志愿', icon: '🕒', value: p.vol, tone: 'up', text: '+' + p.vol + ' 小时' })
  if (p.licensePass) out.push({ k: 'license', label: '驾照通过', icon: '🚗', value: 1, tone: 'up', text: '通过' })
  if (p.licenseFail) out.push({ k: 'licenseFail', label: '驾照挂科', icon: '🚗', value: -1, tone: 'down', text: '挂科' })
  return out
})
const eventResultTone = computed(() => {
  const chips = pendingChips.value
  if (!chips.length) return 'tone-neutral'
  const down = chips.filter((c) => c.tone === 'down').length
  const up = chips.filter((c) => c.tone === 'up').length
  if (down > up) return 'tone-bad'
  if (up > down) return 'tone-good'
  return 'tone-neutral'
})
const monthPlan = computed(() => budgetPlansFor(state.value))
const budgetNow = computed(() => DETAIL_ATTRS
  .map((a) => ({ ...a, value: Number(state.value.attrs?.[a.k]) || 0 })))
const monthAllowance = computed(() => allowanceFor(state.value))
const monthFixed = computed(() => fixedCostFor(state.value))
const budgetExtra = computed(() => {
  const startup = startupBonusFor(state.value)
  const loanIn = state.value.loan && Number(state.value.month) === 1 && Number(state.value.stage) % 2 === 1 ? ECONOMY.loanPerYear : 0
  const tuition = loanIn ? ECONOMY.tuition : 0
  const dorm = loanIn ? ECONOMY.dormFee : dormFeeFor(state.value)
  return { startup, loanIn, tuition, dorm }
})
const monthAvailable = computed(() => monthAllowance.value - monthFixed.value + budgetExtra.value.startup + budgetExtra.value.loanIn - budgetExtra.value.tuition - budgetExtra.value.dorm)
const totalMonthCount = computed(() => totalMonthsFor(totalStages.value))
const termMonths = computed(() => Array.from({ length: MONTHS_PER_TERM }, (_, i) => i + 1))
const termMonthLabels = computed(() => (state.value.stage % 2 === 1 ? MONTH_LABELS.fall : MONTH_LABELS.spring))
const nextMonthLabel = computed(() => {
  if (state.value.month >= MONTHS_PER_TERM) {
    return state.value.stage >= totalStages.value ? '毕业结算' : '学期总结'
  }
  const labels = termMonthLabels.value
  return '进入 ' + (labels[state.value.month] || (state.value.month + 1) + ' 月')
})
const monthsLeft = computed(() => Math.max(0, totalMonthCount.value - (monthInfo.value.absMonth || 1)))
const nextMonthInfo = computed(() => {
  const atTermEnd = state.value.month >= MONTHS_PER_TERM
  const nextStage = state.value.stage + 1
  if (atTermEnd && nextStage > totalStages.value) {
    return { month: MONTHS_PER_TERM, stage: state.value.stage, label: '毕业结算', end: true }
  }
  const m = atTermEnd ? 1 : state.value.month + 1
  const stage = atTermEnd ? Math.min(totalStages.value, nextStage) : state.value.stage
  const labels = stage % 2 === 1 ? MONTH_LABELS.fall : MONTH_LABELS.spring
  return { month: m, stage, label: labels[m - 1], end: false }
})
const nextAllowance = computed(() => allowanceFor({ ...state.value, month: nextMonthInfo.value.month, stage: nextMonthInfo.value.stage }))
const nextFixed = computed(() => fixedCostFor({ ...state.value, month: nextMonthInfo.value.month, stage: nextMonthInfo.value.stage }))
const monthIncome = computed(() => (Number(currentLedger.value?.allowance) || 0) + (Number(currentLedger.value?.startup) || 0) + (Number(currentLedger.value?.loanIn) || 0) + (Number(currentLedger.value?.income) || 0) + Math.max(0, monthEventMoney.value))
const monthExpense = computed(() => (Number(currentLedger.value?.tuition) || 0) + (Number(currentLedger.value?.dorm) || 0) + (Number(currentLedger.value?.fixed) || 0) + (Number(currentLedger.value?.spend) || 0) + Math.max(0, -monthEventMoney.value))
const monthIncomeRatio = computed(() => {
  const total = monthIncome.value + monthExpense.value
  return total ? Math.round((monthIncome.value / total) * 100) : 50
})
function planNet(plan) {
  const b = budgetExtra.value
  return (Number(monthAllowance.value) || 0) + b.startup + b.loanIn + (Number(plan?.income) || 0) + (Number(plan?.saving) || 0)
    - b.tuition - b.dorm - (Number(monthFixed.value) || 0) - (Number(plan?.cost) || 0)
}
function planAfter(plan) {
  return (Number(state.value.money) || 0) + planNet(plan)
}
function planAffordable(plan) {
  return planAfter(plan) >= 0
}
const monthDiffOf = (k) => {
  const item = monthDelta.value.find((a) => a.k === k)
  return item ? item.diff : 0
}
const lastChoice = computed(() => {
  const log = state.value.log || []
  return log.length ? (log[log.length - 1].choice || '') : ''
})
const moneySettleHint = computed(() => {
  const m = Number(state.value.money) || 0
  if (m < 800) return { tone: 'danger', text: '💸 存款低于 800 元：结束本月时焦虑 +3、心态 -1' }
  if (m >= 8000) return { tone: 'good', text: '💎 存款充足：结束本月时焦虑 -1' }
  return null
})
const licenseLabel = computed(() => {
  if (state.value.license?.passed) return '驾照已到手'
  if (!state.value.flags.includes('license_enrolled')) return '还没报名驾校'
  return '驾照科目 ' + Math.min(4, (Number(state.value.license?.step) || 0) + 1) + ' / 4'
})
const selectedMajorData = computed(() => majorById(selectedMajor.value))
const selectedYearData = computed(() => yearById(selectedYear.value))
const hometownData = computed(() => hometownById(selectedHometown.value))
const currentCampus = computed(() => campusOf(state.value))
const routeText = computed(() => {
  const r = state.value.route || inferRoute(state.value.flags)
  return routeLabel(r)
})
const routeTip = computed(() => {
  const r = state.value.route || inferRoute(state.value.flags)
  if (r === 'baoyan') return '保研线：学业 / 科研 / 综测三手抓，但心态低于 40 时先睡一觉，别硬撑。'
  if (r === 'kaoyan_self' || r === 'kaoyan_out') return '考研线：学业是硬指标，焦虑 80+ 会反噬。每周留半天给操场或海边。'
  if (r === 'job') return '就业线：技能、实习、面试和四六级是硬通货；普通实习也能换来一份真实的工作。'
  if (r === 'chill') return '摆烂但快乐：守住及格线，把时间还给自己。普通工作也可以过得很好。'
  if (r === 'give_up') return '随波逐流：学业和心态都在掉。先找回一个最小目标，哪怕只是明天去上课。'
  return '路线还没定。大三上会有人让你填去向意向表，到时候再选。'
})
const careerOutcome = computed(() => resolveCareerOutcome(state.value))
const travelDoneCount = computed(() => new Set(state.value.travelSpots || []).size)
const travelPercent = computed(() => travelCompletion(state.value.travelSpots))
const cetText = computed(() => cetSummary(state.value.cet) || '还没考')
const cetLockText = computed(() => cet6Locked(state.value) ? '六级刚过，这学期不能刷分' : '')
const travelPickSpots = computed(() => {
  const p = state.value.travelPick
  if (!p || !Array.isArray(p.spots)) return []
  return p.spots.map((id) => travelSpotById(id)).filter(Boolean)
})
const travelGroupsView = computed(() => {
  const owned = new Set(state.value.travelSpots || [])
  return TRAVEL_GROUPS.map((g) => {
    const spots = TRAVEL_SPOTS.filter((s) => s.group === g.id)
    return {
      ...g,
      total: spots.length,
      done: spots.filter((s) => owned.has(s.id)).length,
      spots: spots.map((s) => ({ ...s, owned: owned.has(s.id) }))
    }
  })
})
const cetCampusOptions = computed(() => {
  const level = state.value.cetPicker?.level || 'cet4'
  const rates = CET_SEAT_RATE[level] || {}
  return ['浮山', '金家岭'].map((campus) => {
    const here = currentCampus.value === campus
    return {
      campus,
      here,
      rate: rates[campus] ?? 0.5,
      transport: here ? 0 : CET_TRANSPORT
    }
  })
})
const hasProgress = computed(() => state.value.started && state.value.queue.length > 0)
const endingData = computed(() => detailEndingById(state.value.endingId) || detailEndingById('end_ordinary'))
const eggTitles = computed(() => DETAIL_EGG_TITLES.filter((x) => state.value.flags.includes(x.flag)))
const gradState = computed(() => state.value.graduation || defaultGraduation())
const graduationView = computed(() => {
  const g = gradState.value
  if (g.stage === 'won') return { emoji: '🎉', title: '中签了', desc: '你抽中了毕业典礼的票。座位不多，但足够让你在离开前再坐一次。' }
  if (g.stage === 'lost') return { emoji: '😮‍💨', title: '没中签', desc: '1/3 的概率没有落在你头上。没关系，还有买票、找朋友带和宿舍直播。' }
  if (g.stage === 'result' || g.stage === 'done') {
    return { emoji: g.risk ? '😅' : '🎓', title: g.title || '毕业典礼', desc: g.detail || '' }
  }
  return { emoji: '🎟️', title: '毕业典礼抽票', desc: '毕业典礼座位有限，中签概率 1/3。中签可以自己看、送人，或卖给别人；没中签可以买票、找朋友带，或蹲直播。' }
})
const canHoldGraduation = computed(() => {
  const id = state.value.endingId
  const e = detailEndingById(id)
  return !!e && ['graduate', 'egg'].includes(e.group) && !['end_delay', 'end_dropout'].includes(id)
})
const acAftermath = computed(() => {
  if (Number(state.value.year) !== 2021) return null
  const e = detailEndingById(state.value.endingId)
  if (!e || !['graduate', 'egg'].includes(e.group)) return null
  const stay = ['end_baoyan', 'end_kaoyan_self', 'end_phd_self'].includes(state.value.endingId)
  if (stay) {
    return {
      emoji: '❄️',
      title: '研究生宿舍的空调',
      text: '2025 年 9 月，你以本校研究生的身份回到青大，宿舍已经装上了空调。你拍给本科室友：「你们没赶上的，我替你们吹了。」'
    }
  }
  return {
    emoji: '😤',
    title: '毕业才装的空调',
    text: '2025 年 9 月，宿舍装空调的新闻上了热搜。你在群里发：「我们一走就装？」室友回：「精准避开了 2021 级。」'
  }
})
const gradBuyRisk = computed(() => {
  const s = Number(state.value.attrs.social) || 0
  return s >= 75 ? 5 : s >= 60 ? 15 : 35
})
const gradSellRisk = computed(() => {
  const s = Number(state.value.attrs.social) || 0
  return s >= 75 ? 0 : s >= 60 ? 15 : 40
})
const gradTicketPrice = computed(() => ticketPrice(state.value.attrs.social))
const moneyRatio = computed(() => Math.min(100, ((Number(state.value.money) || 0) / 3000) * 100))
const eventProgress = computed(() => {
  const total = state.value.queue.length || 4
  const done = Math.min(total, state.value.currentIndex + (state.value.resultNote ? 1 : 0))
  return { done, total }
})
const semesterAdvice = computed(() => {
  const s = state.value.stage
  if (s <= 2) return '打基础：学业和技能优先，别让心态掉太快。'
  if (s <= 4) return '定方向：科研、社交、竞赛开始拉开差距。'
  if (s <= 6) return '冲刺期：保研 / 考研 / 实习，科研和学业别断。'
  if (s <= 8) return '收尾期：论文、去向和毕业典礼；留一点体力给毕业季。'
  return '大五：轮转、规培与去向同时压过来，先把身体和心态守住。'
})
const compB = computed(() => state.value.compBreakdown || null)
const compRows = computed(() => {
  const b = compB.value
  if (!b) return []
  return [
    { k: 'study', label: '智育 · 期末成绩', value: b.study, max: 60 },
    { k: 'moral', label: '德育 · 志愿与服务', value: b.moral, max: 15 },
    { k: 'sport', label: '体育 · 体测与锻炼', value: b.sport, max: 8 },
    { k: 'aesthetic', label: '美育劳动 · 宿舍与活动', value: b.aesthetic, max: 7 },
    { k: 'bonus', label: '加分 · 竞赛科研', value: b.bonus, max: 10 }
  ]
})
const anxietyWarning = computed(() => {
  const n = Number(state.value.attrs.anxiety) || 0
  const m = Number(state.value.attrs.mind) || 0
  if (n >= 85 && m < 30) return Number(state.value.stage) === 1
    ? '🚨 身心警报：焦虑 85+、心态低于 30，学期末将触发休学结局。现在去海边走走、好好睡一觉，还来得及。'
    : '🚨 身心警报：焦虑 85+、心态低于 30，学期末会强制休整两周，扣心态和综测。现在去海边走走、好好睡一觉，还来得及。'
  if (n >= 85 && m < 40) return '⚠️ 临界状态：焦虑 85+、心态偏低，再扛一个高压选择就可能休学。'
  if (n >= 80) return '⚠️ 焦虑过高：进入下一阶段时心态 -6，去海边走走、跑跑步或找朋友聊聊。'
  if (n >= 60) return '焦虑偏高：再做几个高压选择，可能会影响心态和毕业判定。'
  return ''
})
const statusBadges = computed(() => {
  const f = state.value.flags || []
  const has = (x) => f.includes(x)
  const out = []
  if (Number(state.value.attrs.anxiety) >= 80) out.push({ label: '😰 高压状态', tone: 'danger' })
  if (state.value.route === 'chill') out.push({ label: '🌿 摆烂但快乐', tone: 'good' })
  if (state.value.route === 'give_up') out.push({ label: '🌫️ 随波逐流', tone: 'danger' })
  if (Number(state.value.dormMood) <= 35) out.push({ label: '🏠 宿舍低气压', tone: 'danger' })
  if (has('failed_course')) out.push({ label: '📉 挂科待补考', tone: 'danger' })
  if (Number(state.value.money) < 500) out.push({ label: '💸 生活费紧张', tone: 'danger' })
  if (has('route_baoyan')) out.push({ label: '🏅 保研路线', tone: 'gold' })
  else if (has('route_kaoyan_self') || has('route_kaoyan_out')) out.push({ label: '📖 考研路线', tone: 'gold' })
  else if (state.value.route === 'job' || has('route_job')) out.push({ label: '💼 就业 / 考公', tone: 'good' })
  if (has('intern_bigco') || has('bigco_offer')) out.push({ label: '💼 大厂实习', tone: 'good' })
  if (has('student_union')) out.push({ label: '🏛️ 学生会', tone: 'good' })
  if (has('tieba_barowner')) out.push({ label: '📣 青大吧吧主', tone: 'gold' })
  else if (has('tieba_smallbar')) out.push({ label: '🛡️ 青大吧小吧', tone: 'good' })
  if (has('agent_engineer') || has('agent_builder')) out.push({ label: '🤖 Agent 实践中', tone: 'good' })
  if (has('clinical_rotation')) out.push({ label: '🩺 大五轮转', tone: 'gold' })
  if (has('tutor')) out.push({ label: '🧑‍🏫 家教中', tone: 'good' })
  if (Number(state.value.attrs.experience) >= 60) out.push({ label: '🧭 青岛通', tone: 'gold' })
  if (travelDoneCount.value > 0) out.push({ label: '🗺️ 图鉴 ' + travelDoneCount.value + '/' + TRAVEL_SPOTS.length, tone: 'good' })
  if (cetText.value) out.push({ label: '📝 ' + cetText.value, tone: 'good' })
  if (has('teacher_cert')) out.push({ label: '📚 教资在手', tone: 'good' })
  if (has('love')) out.push({ label: '💞 恋爱中', tone: 'good' })
  if (has('army')) out.push({ label: '🪖 已报名参军', tone: 'good' })
  if (has('volunteer_teach')) out.push({ label: '🌱 支教志愿', tone: 'good' })
  return out.slice(0, 5)
})
const endingReadout = computed(() => {
  const attrs = DETAIL_ATTR_GUIDE.map((a) => ({
    ...a,
    value: Number(state.value.attrs[a.k]) || 0,
    note: attrNote(a.k, state.value.attrs[a.k])
  }))
  const stats = DETAIL_STAT_GUIDE.map((s) => ({
    ...s,
    value: s.k === 'research' ? Number(state.value.research) || 0 : Number(state.value.money) || 0,
    note: statNote(s.k, s.k === 'research' ? state.value.research : state.value.money)
  }))
  return attrs.concat(stats)
})
const RADAR_AXES = [
  { k: 'study', n: '学业', e: '📚' },
  { k: 'social', n: '社交', e: '🤝' },
  { k: 'body', n: '体力', e: '🏃' },
  { k: 'mind', n: '心态', e: '🌤️' },
  { k: 'skill', n: '技能', e: '🛠️' },
  { k: 'experience', n: '阅历', e: '🧭' },
  { k: 'research', n: '科研', e: '🔬' }
]
const RADAR_CX = 120
const RADAR_CY = 116
const RADAR_R = 78
function radarPoint(i, ratio) {
  const ang = -Math.PI / 2 + (Math.PI * 2 * i) / RADAR_AXES.length
  const r = RADAR_R * Math.max(0, Math.min(1, Number(ratio) || 0))
  return [RADAR_CX + Math.cos(ang) * r, RADAR_CY + Math.sin(ang) * r]
}
function ringPoints(ratio) {
  return RADAR_AXES.map((_, i) => radarPoint(i, ratio).map((n) => n.toFixed(1)).join(',')).join(' ')
}
const radarRings = [0.25, 0.5, 0.75, 1].map((r) => ({ r, points: ringPoints(r) }))
const radarAxes = RADAR_AXES.map((_, i) => radarPoint(i, 1))
const radarValues = computed(() => RADAR_AXES.map((a) => {
  if (a.k === 'research') return Number(state.value.research) || 0
  return Number(state.value.attrs[a.k]) || 0
}))
const radarPolygon = computed(() => radarValues.value
  .map((v, i) => radarPoint(i, v / 100).map((n) => n.toFixed(1)).join(','))
  .join(' '))
const radarDots = computed(() => radarValues.value.map((v, i) => {
  const [x, y] = radarPoint(i, v / 100)
  return { x, y }
}))
const radarLabels = RADAR_AXES.map((a, i) => {
  const [x, y] = radarPoint(i, 1.24)
  const anchor = x < RADAR_CX - 8 ? 'end' : x > RADAR_CX + 8 ? 'start' : 'middle'
  return { ...a, x, y, anchor }
})

const MAJOR_EPILOGUE = {
  cs: '你在机房、通宵亮着的显示器和一次次 debug 里，学会了把想法变成能运行的东西。后来你才明白，代码只是手段，真正难的是知道要解决谁的问题。',
  clinical: '你在解剖楼、病房和值班室之间来回，见过凌晨的急诊，也见过家属红着的眼睛。课本上的病到了床边都不一样，这句话你记了很多年。',
  textile: '你摸过一匹匹布，也见过车间里机器的轰鸣。别人问纺织是不是织布，你后来懒得解释，只用做出来的东西回答。',
  auto: '你调过跑不稳的小车，也见过产线上真正的机器人。实验室和工厂之间那段路，你走了很久。',
  law: '你背过厚厚法条，也在模拟法庭上输过。后来你才知道，法律不只是条文，还是一个人怎么被对待。',
  econ: '你学过曲线和模型，也去过银行、券商和招聘会。数字背后是一个个具体的人，这个道理你花了四年才懂。',
  chinese: '你读过很多诗，也写过不少没人看的稿子。后来你站上讲台或走进编辑部，才发现文字真的能改变一点什么。',
  english: '你背过单词，也跟过外贸订单。语言是工具，但你用它认识了一个比课本更大的世界。',
  math: '你证明过很多题，也怀疑过自己。后来你发现，数学给你的不是答案，而是一种把问题拆开的方式。',
  material: '你在实验室里调过参数，也见过产线上的样品。材料是慢功夫，你学会了等，也学会了在失败里找下一次。',
  pharm: '你穿过白大褂，也闻过实验室的味道。一个新药很难，但你知道每一次稳定的数据都算数。',
  electrical: '你画过电路图，也见过真正的高压设备。电看不见，但你知道它经过的每一条线路都不能出错。',
  edu: '你实习时被孩子叫过老师，也第一次体会到讲台有多重。教育不是把答案说出来，是等一个人慢慢长大。',
  music: '你在琴房练过很多遍，也在不大的舞台上谢过幕。掌声不多的时候，你反而更清楚自己为什么还在唱。'
}
const FLAG_ECHOES = [
  { flag: 'tieba_barowner', text: '青大吧的置顶帖里还留着你的名字。你删过广告，也保过一些不该消失的帖子。毕业很多年后，还有新生在那个吧里问：「当年那个吧主呢？」' },
  { flag: 'tieba_smallbar', text: '你当过小吧主，巡吧、删广告、被人私信骂过，也收到过一句「谢谢吧务」。那块小小的屏幕，曾经是你认真守过的地方。' },
  { flag: 'agent_engineer', text: '你做过能自己跑起来的 Agent，也见过它一本正经地犯错。你学会了不迷信工具，也不轻易被浪潮吓住。' },
  { flag: 'clinical_rotation', text: '大五轮转那年，你在值班室吃过冷掉的盒饭，也在清晨的病房里第一次独立问诊。白大褂的口袋里，永远少一支笔。' },
  { flag: 'dakeng_bbq', text: '大坑的塑料凳、肉串和十二点的夜风，后来成了你们宿舍最常提起的一顿饭。那顿烧烤不贵，但很难再凑齐同样的人。' },
  { flag: 'love', text: '你和那个人一起走过台东、石老人和小麦岛，也在食堂排过很多次队。后来你们不一定还在一起，但那段路是真的。' },
  { flag: 'shilaoren_witness', text: '你在石老人看过日出，也在海边吹过很久的风。有些问题没有答案，但海会让你先安静下来。' },
  { flag: 'duck_friend', text: '剑湖的鸭子认得你。毕业那天你去看它们，它们照旧摇摇摆摆地围过来，好像不知道你要走。' },
  { flag: 'cat_friend', text: '校园里的猫记得你。你走之后，还有人接着喂它们，但你喂过的那只，总在快递柜旁边等。' },
  { flag: 'library_music', text: '图文中心的闭馆音乐响过很多次，你收拾书包，和陌生人一起走到门口。那首曲子后来你在别的城市听到，还是会愣一下。' },
  { flag: 'zx_call', text: '2026 年春天，你给家里打过一个很长的电话。你妈没说什么大道理，只问你钱够不够花。' },
  { flag: 'ac_helper', text: '2025 年宿舍装空调那天，你帮师傅递过工具，也在群里直播过进度。后来你租的房子没有空调，你第一次怀念宿舍的 26 度。' }
]
const endingEpilogue = computed(() => {
  const a = state.value.attrs
  const f = state.value.flags || []
  const out = []
  out.push(MAJOR_EPILOGUE[major.value.id] || '四年里，你把自己的路一点点走了出来。')
  const echoes = FLAG_ECHOES.filter((x) => f.includes(x.flag)).slice(0, 3).map((x) => x.text)
  if (echoes.length) out.push(echoes.join(''))
  else out.push('你没有刻意去争什么，也没有把自己弄丢。上课、吃饭、散步、和室友聊天，这些很小的事，拼成了你的四年。')
  const money = Number(state.value.money) || 0
  if (money >= 2000) out.push('毕业时，生活费还剩 ' + money + ' 元。你没有乱花，也没有亏待自己；你知道钱不是目的，但能让人在选择时多一点底气。')
  else if (money >= 800) out.push('毕业时，生活费还剩 ' + money + ' 元。不算多，但足够请室友吃一顿散伙饭，再给自己买一张回家的票。')
  else if (money >= 200) out.push('毕业时，生活费只剩 ' + money + ' 元。你算过很多次账，也学会在食堂窗口前犹豫三秒。日子紧，但你撑过来了。')
  else out.push('毕业时，你几乎没剩下什么钱。可你还是把该吃的饭吃了，该走的路走了。年轻的时候，穷一点不算什么，别把自己弄丢就好。')
  const anxiety = Number(a.anxiety) || 0
  if (anxiety >= 80) out.push('有一段时间，你的焦虑几乎要把人淹没。你硬撑着交完最后一份材料，才允许自己停下来。以后请记得，休息不是认输。')
  else if (anxiety >= 60) out.push('你也曾焦虑到睡不着，后来慢慢学会了把问题拆小、把今天过完。不是所有事都能想清楚，但你可以先走下去。')
  else out.push('你带着还算完整的心态离开。以后会有新的压力，但你已经知道，难受的时候可以去海边走走，也可以给朋友打个电话。')
  if (state.value.gradPhoto) {
    const who = gradAttendance(state.value.gradPhoto.choice)
    if (who.parents && who.mates && who.friends) out.push('毕业照那天，图书馆门口站满了人。你后来翻相册，发现每张照片里都有人在笑，也有人在偷偷擦眼睛。')
    else if (who.parents) out.push('毕业照那天，爸妈站在人群外面看你。你忽然意识到，他们比你更早开始舍不得。')
    else if (who.mates) out.push('毕业照那天，室友帮你把学士帽扶正。你们没说什么煽情的话，只在散场后一起吃了顿饭。')
    else if (who.friends) out.push('毕业照那天，朋友从别的校区赶来，抱着花在图书馆门口等你。你才知道，有些关系不需要天天联系。')
    else out.push('毕业照那天，你一个人拍完了照。人群散得很快，但你还是把那张照片好好收了起来。')
  }
  return out
})
function gradAttendance(choice) {
  const family = Number(state.value.familyScore) || 60
  const social = Number(state.value.attrs.social) || 0
  const dorm = Number(state.value.dormMood) || 70
  const flags = state.value.flags || []
  const lover = !!(state.value.partner || flags.includes('love'))
  if (choice === 'all') {
    return { parents: family >= 50, mates: dorm >= 45, friends: social >= 55, lover, family, social, dorm }
  }
  if (choice === 'friends') {
    return { parents: family >= 80, mates: dorm >= 50, friends: social >= 45, lover, family, social, dorm }
  }
  if (choice === 'alone') {
    return { parents: family >= 80, mates: dorm >= 80, friends: false, lover, family, social, dorm }
  }
  return { parents: family >= 65, mates: dorm >= 55, friends: social >= 55, lover, family, social, dorm }
}

const graduationPhotoLead = computed(() => {
  const choice = state.value.gradPhoto?.choice
  const who = gradAttendance(choice)
  if (choice === 'all') {
    if (!who.parents && who.friends) return '你把能叫的人都叫来了，只是爸妈没能来——路太远，店里也走不开。视频里他们看你拍完了照，你把镜头转向图书馆，说「就是这儿」。'
    if (!who.parents && !who.friends) return '你在群里问了一圈，最后来的人比想象中少。你还是把学士帽扶正，认真拍完了这张照。'
    return '你原本只想拍一张集体照，后来还是把能叫的人都叫来了。图书馆门口的台阶上，书包、花束和学士帽堆了一地。'
  }
  if (choice === 'friends') {
    if (!who.friends) return '你在群里问了一圈，响应的人不多。最后只有室友下来，陪你在图书馆门口拍了几张。'
    return '你没有惊动太多人，只叫了室友和几个走得近的朋友。人不多，但每一个都是你这四年真正说过心里话的人。'
  }
  if (choice === 'alone') {
    if (who.parents || who.mates) return '你本来打算一个人拍完就走。可爸妈还是赶来了，室友也下楼找你，你只好站回去，重新笑了一次。'
    return '你拍完集体照，没有再多留。人群散得很快，图书馆门口又恢复了平时的样子。'
  }
  return '毕业照那天，你没有刻意安排。有人来了，有人没来，日子还是照常往前走。'
})

const graduationCompanions = computed(() => {
  const choice = state.value.gradPhoto?.choice
  const who = gradAttendance(choice)
  const out = []
  if (who.parents) {
    out.push({
      emoji: '👨‍👩‍👧',
      label: '爸妈',
      text: who.family >= 75
        ? '妈妈帮你把学士服的领子翻好，爸爸站在旁边举着手机，拍了很多张你的单人照。中午他们请你吃了顿饭，点的都是你爱吃的。'
        : '爸妈还是来了。妈妈说你瘦了，爸爸说「挺好，像个大人的样子」。他们没能待到晚上，但走之前把你的宿舍收拾了一遍。'
    })
  }
  if (who.mates) {
    out.push({
      emoji: '🛏️',
      label: '室友',
      text: who.dorm >= 75
        ? '全宿舍都来了，连平时最爱睡懒觉的那个也起了个大早。你们在图书馆门口拍了一张又一张，最后把学士帽一起扔了上去。'
        : '室友来了两个，还有一个在赶论文。你们没拍太多，但散场时谁也没先走。'
    })
  }
  if (who.friends) {
    out.push({
      emoji: '🍻',
      label: '朋友',
      text: who.social >= 75
        ? '几个别的学院的朋友也来了，有人抱着一束花，有人拎着奶茶。你们在校园里走了一圈，把以前常去的地方都看了一遍。'
        : '同班同学围过来合影，有人叫你的外号，有人问你以后去哪。你一一回答，忽然觉得这四年没有白过。'
    })
  }
  if (who.lover) {
    out.push({
      emoji: '💞',
      label: '那个人',
      text: '那个人站在树荫下等你。拍完集体照，你们单独拍了一张，谁都没看镜头。后来照片洗出来，你把它夹进了毕业证里。'
    })
  }
  if (!out.length) {
    out.push({
      emoji: '🎓',
      label: '你自己',
      text: '你一个人拍完了照，一个人走回宿舍。路上遇见几个同学，打了招呼，没有多聊。这一天没有想象中热闹，但你知道，路还是要自己走。'
    })
  }
  return out
})

const graduatingPhotoTag = computed(() => {
  const n = graduationCompanions.value.length
  if (n >= 4) return '都来了'
  if (n === 3) return '很热闹'
  if (n === 2) return '有人陪'
  return '一个人'
})

const endingKeywords = computed(() => {
  const f = state.value.flags || []
  const a = state.value.attrs
  const out = []
  const add = (t) => { if (t && !out.includes(t) && out.length < 8) out.push(t) }
  if (f.includes('tieba_barowner')) add('青大吧吧主')
  else if (f.includes('tieba_smallbar')) add('贴吧小吧')
  if (state.value.partner || f.includes('love')) add('认真喜欢过一个人')
  if (f.includes('volunteer_teach')) add('去支教过')
  if (f.includes('competition') || f.includes('comp_contest') || f.includes('contest_join')) add('竞赛拿过奖')
  if (f.includes('paper_revision') || f.includes('paper_lower') || f.includes('paper_writer')) add('写过论文')
  if (f.includes('lottery_jackpot')) add('刮中过五万')
  if (travelDoneCount.value >= 12) add('走遍青岛')
  else if (travelDoneCount.value >= 4) add('去过青岛 ' + travelDoneCount.value + ' 处')
  if (f.includes('cet6_pass')) add('六级上岸')
  else if (f.includes('cet4_pass')) add('四级上岸')
  if (f.includes('cook_caught')) add('被没收过一口锅')
  if (f.includes('failed_course')) add('挂过科')
  if (f.includes('close_call') || f.includes('discipline')) add('被通报过一次')
  if (state.value.loan) add('靠助学贷款读完')
  if (Number(a.study) >= 85) add('图书馆常驻')
  if (Number(a.social) >= 80) add('饭局中心')
  if (Number(a.body) >= 80) add('操场常客')
  if (Number(a.anxiety) >= 70) add('硬扛过来的')
  if (Number(state.value.money) >= 8000) add('攒钱能手')
  return out
})

const endingBadge = computed(() => {
  const a = state.value.attrs
  if (Number(a.anxiety) >= 85) return '绷紧的弦'
  if (Number(a.study) >= 85 && Number(a.skill) >= 75) return '六边形战士'
  if (Number(state.value.money) >= 2000) return '生活管理大师'
  if ((state.value.flags || []).includes('tieba_barowner')) return '青大吧守夜人'
  if (Number(a.experience) >= 70) return '青岛通'
  return '把四年读完的人'
})
const canExtend = computed(() => ['end_baoyan', 'end_kaoyan_self', 'end_academic', 'end_phd_self'].includes(state.value.endingId))
const extendRoute = computed(() => state.value.endingId === 'end_phd_self' ? 'phd' : 'grad')
const extendData = computed(() => DETAIL_EXTENDED_ROUTES[state.value.extendedRoute] || null)
const extendStageData = computed(() => extendData.value?.stages?.[state.value.extendedStage] || null)
const viewSub = computed(() => {
  if (phase.value === 'config') {
    return selectedMajorData.value.name + ' · ' + selectedYearData.value.label + ' · 选择专业与年级'
  }
  if (['extend', 'extendBreak', 'extendEnding'].includes(phase.value)) {
    const route = extendData.value
    const stageTitle = extendStageData.value?.title || (route && route.stages && route.stages[state.value.extendedStage - 1]?.title) || ''
    return major.value.name + ' · ' + year.value.label + ' · ' + (route ? route.title : '延长路线') + (stageTitle ? ' · ' + stageTitle : '')
  }
  return major.value.name + ' · ' + year.value.label + ' · ' + stageCfg.value.label + ' · ' + termLabel.value
})
const bookList = computed(() => DETAIL_ENDINGS.filter((e) => e.group === bookGroup.value))
const bookTabs = computed(() => [
  ...DETAIL_ENDING_GROUPS.map((g) => ({
    ...g,
    count: DETAIL_ENDINGS.filter((e) => e.group === g.id).length
  })),
  { id: 'legend', label: '校园传说', count: DETAIL_LEGENDS.length }
])
const totalUnlocked = computed(() => {
  const set = new Set([
    ...(classicEndings.value || []).map((id) => 'classic:' + id),
    ...(meta.value.endings || [])
  ])
  return set.size
})
const modifierUnlocked = computed(() => totalUnlocked.value >= 6)
const hintsUnlocked = computed(() => totalUnlocked.value >= 12)
const unlockNormalUnlocked = computed(() => totalUnlocked.value >= 20)
const unlockAllUnlocked = computed(() => totalUnlocked.value >= 30)

function attrNote(k, v) {
  const n = Number(v) || 0
  if (k === 'study') {
    if (n >= 85) return '学术 / 传奇线'
    if (n >= 82) return '保研线'
    if (n >= 68) return '考研线'
    if (n < 35) return '延毕风险'
    if (n < 50) return '需要补强'
    return '基础尚可'
  }
  if (k === 'social') {
    if (n >= 72) return '创业 / 媒体线'
    if (n >= 70) return '媒体线'
    if (n >= 65) return '爱情线'
    if (n >= 62) return '考公线'
    if (n >= 60) return '教师线'
    return '人缘积累中'
  }
  if (k === 'body') {
    if (n >= 85) return '传奇线'
    if (n >= 60) return '续航不错'
    return '容易累'
  }
  if (k === 'mind') {
    if (n >= 85) return '传奇线'
    if (n >= 70) return '爱情 / 逆风线'
    if (n < 45) return '退学风险区'
    return '还能扛'
  }
  if (k === 'skill') {
    if (n >= 75) return '大厂线'
    if (n >= 70) return '工程师线'
    if (n >= 68) return '法律人线'
    if (n >= 65) return '电网 / 医生线'
    if (n >= 62) return '艺术 / 药学线'
    return '技能积累中'
  }
  if (k === 'experience') {
    if (n >= 80) return '旅行家线'
    if (n >= 60) return '青岛通'
    if (n >= 30) return '见过一些世面'
    return '校园新人'
  }
  if (k === 'anxiety') {
    if (n >= 90) return '退学风险区'
    if (n >= 80) return '需要立刻休息'
    if (n >= 60) return '偏高'
    if (n >= 30) return '正常压力'
    return '轻松'
  }
  return ''
}

function statNote(k, v) {
  const n = Number(v) || 0
  if (k === 'research') {
    if (n >= 55) return '学术 / 传奇线'
    if (n >= 45) return '直博 / 读博线'
    if (n >= 30) return '保研线'
    return '科研起步'
  }
  if (k === 'money') {
    if (n >= 5000) return '宽裕'
    if (n >= 1000) return '够用'
    return '紧张'
  }
  return ''
}

function guideValue(k) {
  if (k === 'research') return Number(state.value.research) || 0
  if (k === 'money') return Number(state.value.money) || 0
  return Number(state.value.attrs[k]) || 0
}

function bonusText(m) {
  const b = m?.bonus || {}
  const labels = { study: '学业', social: '社交', body: '体力', mind: '心态', skill: '技能' }
  const parts = Object.keys(b).map((k) => labels[k] + ' +' + b[k])
  return parts.length ? parts.join(' · ') : '无额外加成'
}

function openGuide(tab) {
  guideTab.value = tab || 'intro'
  showGuide.value = true
}

function addFlagSilent(flag) {
  if (flag && !state.value.flags.includes(flag)) {
    state.value.flags = state.value.flags.concat([flag])
  }
}

function ticketPrice(social) {
  const s = Math.max(0, Math.min(100, Number(social) || 0))
  return 300 + Math.min(300, Math.round((s * 3) / 10) * 10)
}

function updateGraduation(patch) {
  state.value.graduation = { ...gradState.value, ...patch, active: true }
  save()
}

function openGraduation() {
  if (!canHoldGraduation.value) return
  if (!gradState.value.active) {
    state.value.graduation = { ...defaultGraduation(), active: true }
  }
  setPhase('graduation')
}

function drawGraduationTicket() {
  if (gradState.value.stage !== 'draw') return
  const won = Math.random() < 1 / 3
  state.value.graduation = {
    ...gradState.value,
    stage: won ? 'won' : 'lost',
    ticket: won ? 'won' : 'lost',
    result: '',
    title: '',
    detail: '',
    risk: false
  }
  save()
}

function gradAttend() {
  addFlagSilent('grad_ceremony')
  updateGraduation({
    stage: 'done',
    result: 'attend',
    title: '毕业典礼见证者',
    detail: '你穿着学位服走进体育馆，和全场一起唱校歌。学位帽抛起来的那一刻，你忽然想起四年前在金家岭校门口拖着行李箱的自己。',
    risk: false
  })
}

function gradGift() {
  addFlagSilent('grad_ticket_gift')
  state.value.attrs.social = clamp((Number(state.value.attrs.social) || 0) + 4, 0, 100)
  updateGraduation({
    stage: 'done',
    result: 'gift',
    title: '把票送给了朋友',
    detail: '朋友在朋友圈发了九宫格，配文「谢谢我的神仙同学」。你点了个赞，觉得这张票比自己去还值。',
    risk: false
  })
}

function gradSell() {
  const social = Number(state.value.attrs.social) || 0
  const price = ticketPrice(social)
  state.value.money = Math.max(0, state.value.money + price)
  addFlagSilent('grad_ticket_seller')
  const risk = social >= 75 ? 0 : social >= 60 ? 0.15 : 0.4
  if (Math.random() < risk) {
    state.value.attrs.social = clamp(social - 6, 0, 100)
    addFlagSilent('grad_exposed')
    updateGraduation({
      stage: 'done',
      result: 'sell_risk',
      title: '卖票被挂上了校园墙',
      detail: '票卖了 ' + price + ' 元，但聊天记录被截了图。校园墙那条投稿下面，有人说「吃相难看」。你退了群，决定以后这种事只找熟人。',
      risk: true
    })
    return
  }
  updateGraduation({
    stage: 'done',
    result: 'sell',
    title: '把票出给了学弟',
    detail: '票卖了 ' + price + ' 元，学弟连说谢谢。你拿着这笔钱请室友吃了顿烧烤，算是给毕业季加了个菜。',
    risk: false
  })
}

function gradBuy() {
  if (state.value.money < 200) {
    setTip('钱不够买票，先找朋友带或看直播吧')
    return
  }
  state.value.money -= 200
  const social = Number(state.value.attrs.social) || 0
  const risk = social >= 75 ? 0.05 : social >= 60 ? 0.15 : 0.35
  if (Math.random() < risk) {
    addFlagSilent('grad_fake_ticket')
    updateGraduation({
      stage: 'done',
      result: 'fake',
      title: '买到假票',
      detail: '你把 200 元转过去，对方发来一张截图就再也没回消息。检票口刷不出信息，你站在体育馆外听完了一首校歌。',
      risk: true
    })
    return
  }
  addFlagSilent('grad_ticket_buyer')
  addFlagSilent('grad_ceremony')
  updateGraduation({
    stage: 'done',
    result: 'buy',
    title: '花钱进了场',
    detail: '你从同学的同学手里买到一张票，位置不算好，但能看清台上。毕业典礼结束时，你跟着人群慢慢往外走，觉得这 200 元花得挺值。',
    risk: false
  })
}

function gradFriend() {
  const social = Number(state.value.attrs.social) || 0
  if (social >= 60) {
    addFlagSilent('grad_ceremony')
    addFlagSilent('grad_friend_bring')
    updateGraduation({
      stage: 'done',
      result: 'friend',
      title: '蹭到了朋友的票',
      detail: '朋友把你带进了场，还分了你一半荧光棒。你坐在他旁边，听台上念到一个又一个名字，觉得人缘这东西，关键时候真有用。',
      risk: false
    })
    return
  }
  addFlagSilent('grad_live')
  updateGraduation({
    stage: 'done',
    result: 'friend_fail',
    title: '没找到能带人的朋友',
    detail: '你在群里问了一圈，大家都说票不够。最后你回到宿舍，和室友挤在电脑前看直播，顺便把学士服拍照发给了爸妈。',
    risk: true
  })
}

function gradLive() {
  addFlagSilent('grad_live')
  updateGraduation({
    stage: 'done',
    result: 'live',
    title: '宿舍直播毕业典礼',
    detail: '你买了炸鸡和可乐，和室友围在电脑前看直播。镜头扫过观众席时，你们一起找认识的人。虽然没有入场，但这场毕业典礼你也没缺席。',
    risk: false
  })
}

function leaveGraduation() {
  setPhase('ending')
}

function save() {
  state.value.phase = phase.value === 'book' ? (bookReturn.value || 'play') : phase.value
  setJson(STATE_KEY, state.value)
  notifyAdventure('save')
}

/** 贴吧版/宿主可注入的同步钩子；网页版没有钩子时静默跳过 */
function notifyAdventure(type) {
  try {
    if (typeof window === 'undefined' || typeof window.__QDU_ADV_HOOK__ !== 'function') return
    window.__QDU_ADV_HOOK__(type, {
      endingId: state.value.endingId,
      endingTitle: endingData.value.title,
      majorId: state.value.majorId,
      majorName: major.value.name,
      year: state.value.year,
      stage: state.value.stage,
      attrs: { ...state.value.attrs },
      money: Number(state.value.money) || 0,
      research: Number(state.value.research) || 0,
      flags: (state.value.flags || []).slice(),
      hometown: state.value.hometown || 'default',
      route: state.value.route || inferRoute(state.value.flags),
      cet: { ...(state.value.cet || {}) },
      travelPercent: travelPercent.value,
      travelCount: travelDoneCount.value,
      career: careerOutcome.value,
      modUsed: !!state.value.modUsed || (state.value.flags || []).includes('mod_used'),
      endings: (meta.value.endings || []).slice(),
      legends: (meta.value.legends || []).slice(),
      endingTotal: DETAIL_ENDINGS.length,
      legendTotal: DETAIL_LEGENDS.length,
      at: Date.now()
    })
  } catch { /* 钩子失败不影响游戏 */ }
}
function setPhase(p) {
  phase.value = p
  state.value.phase = p
  save()
  if (typeof window !== 'undefined') {
    window.scrollTo(0, 0)
    // 贴吧独立版把游戏放在 #game-view 里滚动，window 滚动不足以回到顶部。
    try {
      let node = document.querySelector('.detail-root')?.parentElement
      while (node) {
        if (node.scrollTop) node.scrollTop = 0
        node = node.parentElement
      }
    } catch { /* DOM 不存在时忽略 */ }
  }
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
  if (id === 'end_atlas') addFlagSilent('travel_atlas')
  notifyAdventure('ending')
}

function markMod() {
  state.value.modUsed = true
  addFlagSilent('mod_used')
}

function pickGender(g) {
  selectedGender.value = g
  if (g === 'female') showGenderTip.value = true
}

function pickHometown() {
  if (selectedHometown.value === 'laiwu') showLaiwu.value = true
}

function applyEffects(effects, scale = 1) {
  const attrs = { ...state.value.attrs }
  const delta = {}
  let research = 0
  for (const k of Object.keys(effects || {})) {
    if (k === 'research') {
      research += (Number(effects[k]) || 0) * scale
      continue
    }
    if (k === 'money') continue
    if (!(k in attrs)) continue
    const before = Number(attrs[k]) || 0
    const raw = (Number(effects[k]) || 0) * scale
    let step = raw > 0 ? Math.max(1, Math.round(raw)) : raw < 0 ? Math.min(-1, Math.round(raw)) : 0
    // 软上限：高属性继续提升的收益递减，避免一局全 100。
    if (step > 0) {
      if (before >= 90) step = Math.max(1, Math.round(step * 0.25))
      else if (before >= 80) step = Math.max(1, Math.round(step * 0.5))
    }
    attrs[k] = clamp(before + step, 0, 100)
    delta[k] = attrs[k] - before
  }
  state.value.attrs = attrs
  if (research) state.value.research = clamp(Number(state.value.research || 0) + Math.round(research), 0, 100)
  return { delta, research: Math.round(research) }
}

function addChoiceFlag(flag) {
  if (!flag) return
  if (!state.value.flags.includes(flag)) state.value.flags = state.value.flags.concat([flag])
}

function beginMonth() {
  state.value.month = Math.min(MONTHS_PER_TERM, Math.max(1, Number(state.value.month) || 1))
  state.value.absMonth = (state.value.stage - 1) * MONTHS_PER_TERM + state.value.month
  state.value.monthStartAttrs = { ...state.value.attrs }
  state.value.monthStartMoney = Number(state.value.money) || 0
  state.value.budgetNote = ''
  state.value.queue = []
  state.value.currentIndex = 0
  state.value.resultNote = ''
  state.value.pending = null
  state.value.rewardsSettled = false
  setPhase('budget')
}

function startNew() {
  const m = majorById(selectedMajor.value)
  state.value = {
    ...defaultState(),
    phase: 'budget',
    majorId: m.id,
    year: Number(selectedYear.value),
    gender: selectedGender.value,
    loan: !!selectedLoan.value,
    hometown: selectedHometown.value,
    attrs: newAttrs(m),
    started: true,
    month: 1,
    absMonth: 1
  }
  phase.value = 'budget'
  beginMonth()
}

function continueGame() {
  const p = state.value.phase
  const valid = ['budget', 'play', 'month', 'review', 'ending', 'graduation', 'extend', 'extendBreak', 'extendEnding']
  if (valid.includes(p)) {
    if (p === 'play' && !state.value.queue.length && state.value.month <= MONTHS_PER_TERM) beginMonth()
    else setPhase(p)
    return
  }
  if (state.value.started) beginMonth()
  else setPhase('config')
}

/** 月度生活费到账后，先选本月怎么花。 */
function chooseBudget(i) {
  if (state.value.resultNote) return
  const plan = monthPlan.value[i]
  if (!plan) return
  state.value.restNote = ''
  const allowance = monthAllowance.value
  const fixed = monthFixed.value
  const startup = startupBonusFor(state.value)
  const loanIn = state.value.loan && Number(state.value.month) === 1 && Number(state.value.stage) % 2 === 1 ? ECONOMY.loanPerYear : 0
  const tuition = loanIn ? ECONOMY.tuition : 0
  const dorm = loanIn ? ECONOMY.dormFee : dormFeeFor(state.value)
  const income = Number(plan.income) || 0
  const saving = Number(plan.saving) || 0
  const spend = Math.max(0, (Number(plan.cost) || 0) - saving)
  const net = allowance + startup + loanIn + income - tuition - dorm - fixed - spend
  if ((Number(state.value.money) || 0) + net < 0) {
    setTip('这个月钱不够，换一个方案，或者先动用一点存款。')
    return
  }
  state.value.money = Math.max(0, (Number(state.value.money) || 0) + net)
  if (loanIn) {
    state.value.loanDebt = (Number(state.value.loanDebt) || 0) + ECONOMY.loanPerYear
  }
  const { delta, research } = applyEffects(plan.e)
  addChoiceFlag(plan.f)
  state.value.ledger = (state.value.ledger || []).concat([{
    stage: state.value.stage,
    month: state.value.month,
    planId: plan.id,
    title: plan.title,
    emoji: plan.emoji,
    allowance,
    startup,
    loanIn,
    tuition,
    dorm,
    fixed,
    income,
    spend,
    net,
    delta,
    research,
    note: plan.note
  }])
  state.value.budgetNote = plan.emoji + ' ' + plan.title + ' · 本月净变化 ' + (net >= 0 ? '+' : '') + net + ' 元 · ' + plan.note
  state.value.lastBudget = plan.id
  state.value.queue = drawMonthEvents(state.value)
  // 小锅煮面：每月结算一次节省，查寝概率随使用月数上升。
  if (plan.cook) {
    state.value.cookMonths = (Number(state.value.cookMonths) || 0) + 1
    state.value.cookSaved = (Number(state.value.cookSaved) || 0) + 120
    const risk = Math.min(0.55, Number(plan.risk || 0.12) + Math.max(0, state.value.cookMonths - 1) * 0.04)
    if (Math.random() < risk) {
      state.value.queue = state.value.queue.filter((id) => id !== 'dorm_raid').concat(['dorm_raid'])
    }
  }
  // 外卖被偷：选外卖的月份有概率触发；被偷后警惕性上升，后续概率下降。
  if (plan.id === 'takeout') {
    const vigilance = Number(state.value.takeoutVigilance) || 0
    const risk = Math.max(0.06, 0.34 - vigilance * 0.07)
    if (Math.random() < risk) {
      state.value.queue = state.value.queue.filter((id) => id !== 'fl_takeout_stolen').concat(['fl_takeout_stolen'])
    }
  }
  state.value.currentIndex = 0
  state.value.resultNote = ''
  state.value.pending = null
  setPhase('play')
}

function choose(i, opts = {}) {
  const e = currentEvent.value
  if (!e || state.value.resultNote) return
  let c = e.choices[i]
  if (!c) return
  // 旅游图鉴：选完地点后，用景点数据替换原选项再结算。
  if (opts.spot) {
    const spot = opts.spot
    c = {
      ...c,
      travelPicker: false,
      money: -Math.abs(Number(spot.cost) || 0),
      e: { ...(spot.e || {}) },
      note: spot.note,
      f: 'travel_' + spot.id,
      travelSpot: spot.id
    }
  }
  // 四六级：抢到考位后，用成绩单替换原选项再结算。
  if (opts.cetResult) {
    c = { ...c, cet: false, money: -(CET_FEE + (opts.cetResult.transport || 0)), note: opts.cetResult.note, f: 'cet_' + opts.cetResult.level }
  }
  // 封控期间不能回家 / 出市旅行；没有锅不能选煮面方案。
  if (choiceBlocked(c)) {
    setTip(isLockdown() ? '2022 年 3–5 月校园封控，这个假期回不去，也出不了市。' : '你还没有买锅。先去触发「宿舍楼下的煮蛋器」事件。')
    return
  }
  // 法定假日回家：车费按家乡动态计算（来回）。
  if (c.homeTrip) {
    const fare = hometownFare(state.value.hometown) * 2
    const scale = c.homeFareScale == null ? 1 : Number(c.homeFareScale)
    const paid = Math.round(fare * scale)
    c = { ...c, money: -paid, note: c.note + ' 来回车费 ¥' + paid + '（' + hometownById(state.value.hometown).label + '）。' }
  }
  // 夜跑：金家岭去浮山西院要花 20 元交通费。
  if (c.nightRun === 'join' && currentCampus.value === '金家岭') {
    c = { ...c, money: -20, note: c.note + ' 你从金家岭打车过去，花了 20 元。' }
  }
  // 旅游选择弹窗
  if (c.travelPicker && !state.value.travelPick) {
    state.value.travelPick = {
      eventId: e.id,
      choiceIndex: i,
      spots: drawTravelSpots(state.value.travelSpots, 4).map((s) => s.id)
    }
    save()
    return
  }
  // 四六级抢考位弹窗
  if (c.cet && !state.value.cetPicker) {
    const cet = state.value.cet || {}
    if (c.cet === 'cet6') {
      if (!cetPassed(cet.cet4)) {
        setTip('六级需要先通过四级（425 分）。先把四级拿下。')
        return
      }
      if (cet6Locked(state.value)) {
        setTip('六级刚过，这学期不能报名；隔一个学期再回来刷分。')
        return
      }
    }
    state.value.cetPicker = { level: c.cet, eventId: e.id, choiceIndex: i }
    save()
    return
  }
  // 家教试讲 / 专业面试：先进入 4 道选择题的小游戏，答完再结算。
  if ((c.quiz || c.interview) && !state.value.quiz) {
    const isInterview = Boolean(c.interview)
    state.value.quiz = {
      kind: isInterview ? 'interview' : 'tutor',
      eventId: e.id,
      choiceIndex: i,
      questions: isInterview ? drawInterviewQuiz(state.value.majorId, 4) : drawTutorQuiz(4),
      index: 0,
      correct: 0,
      picked: null,
      answered: false,
      bonus: null
    }
    save()
    return
  }
  const need = Number(c.needMoney || 0)
  if (need > 0 && (Number(state.value.money) || 0) < need) {
    setTip('这项选择需要 ' + need + ' 元，你现在的存款不够。先攒钱，或选一个更稳妥的办法。')
    return
  }
  const askMoney = Number(c.money) || 0
  if (askMoney < 0 && !c.allowNegative && (Number(state.value.money) || 0) + askMoney < 0) {
    setTip('这项选择要花 ' + Math.abs(askMoney) + ' 元，你现在的存款不够。先攒钱，或选一个更稳妥的办法。')
    return
  }
  const { delta, research } = applyEffects(c.e, 0.8)
  const adjustAttr = (k, v) => {
    const before = Number(state.value.attrs[k]) || 0
    const after = clamp(before + v, 0, 100)
    state.value.attrs[k] = after
    delta[k] = (delta[k] || 0) + (after - before)
  }
  let eventMoney = Number(c.money) || 0
  let extraNote = ''
  // 彩票：奖金、心态与「买多了就不那么在意」的钝感。
  if (c.lottery) {
    const cost = Number(c.lottery) || 0
    const table = cost >= 50
      ? [{ p: 0.0005, prize: 50000 }, { p: 0.004, prize: 5000 }, { p: 0.35, prize: 50 }]
      : cost >= 20
        ? [{ p: 0.0003, prize: 50000 }, { p: 0.012, prize: 500 }, { p: 0.30, prize: 20 }]
        : [{ p: 0.0002, prize: 50000 }, { p: 0.02, prize: 100 }, { p: 0.28, prize: 10 }]
    let prize = 0
    let roll = Math.random()
    for (const row of table) {
      if (roll < row.p) { prize = row.prize; break }
      roll -= row.p
    }
    const firstTimes = (Number(state.value.lotteryBuys) || 0) < 5
    state.value.lotteryBuys = (Number(state.value.lotteryBuys) || 0) + 1
    if (prize > 0) {
      state.value.lotteryWins = (Number(state.value.lotteryWins) || 0) + 1
      state.value.lotteryBest = Math.max(Number(state.value.lotteryBest) || 0, prize)
      adjustAttr('mind', prize >= 50000 ? 20 : prize >= 500 ? 8 : 3)
      adjustAttr('anxiety', prize >= 50000 ? -10 : -1)
      extraNote = prize >= 50000
        ? '你刮到最后一个数字，手停住了——五万元。老板凑过来看了三遍，说「你这运气，四年不用打工了」。'
        : '中了 ¥' + prize + '。你把奖金截图发到宿舍群，室友说「见者有份」。'
      if (prize >= 50000) state.value.flags = (state.value.flags || []).concat(['lottery_jackpot'])
    } else {
      if (firstTimes) adjustAttr('mind', -2)
      extraNote = firstTimes
        ? '没中。你把刮开的纸片丢进垃圾桶，心里有点堵，但很快就算了。'
        : '又没中。你已经没什么感觉了，老板说「下次好运」。'
    }
    eventMoney = -cost + prize
  }
  // 宿舍作息与冲突：记录本学期作息，氛围值随冲突升降。
  if (c.dormPlan) state.value.dormPlan = c.dormPlan
  if (c.dormMood) state.value.dormMood = clamp((Number(state.value.dormMood) || 70) + Number(c.dormMood), 0, 100)
  // 家庭联系：回家、给家里打电话、节假日选择都会累积，毕业照那天会体现。
  if (c.family) state.value.familyScore = clamp((Number(state.value.familyScore) || 60) + Number(c.family), 0, 100)
  if (c.homeTrip) state.value.familyScore = clamp((Number(state.value.familyScore) || 60) + 3, 0, 100)
  // 外卖警惕性：被偷过一次，后续概率会下降。
  if (c.takeoutVigilance) state.value.takeoutVigilance = Math.min(9, (Number(state.value.takeoutVigilance) || 0) + Number(c.takeoutVigilance))
  // 毕业照方案：真正谁来，要结合家庭、宿舍氛围、社交与恋爱状态。
  if (c.gradPhoto) {
    state.value.gradPhoto = { choice: c.gradPhoto, stage: state.value.stage, absMonth: state.value.absMonth }
    const who = gradAttendance(c.gradPhoto)
    if (c.gradPhoto === 'all' && !who.parents) {
      state.value.attrs.mind = clamp(Number(state.value.attrs.mind) - 2, 0, 100)
      extraNote += ' 爸妈最终没能来，你在视频里给他们看了图书馆门口的台阶。'
    }
    if (c.gradPhoto === 'friends' && !who.friends) {
      state.value.attrs.mind = clamp(Number(state.value.attrs.mind) - 1, 0, 100)
      extraNote += ' 约的人没来齐，最后是室友陪你拍完了照。'
    }
    if (c.gradPhoto === 'all' && who.parents && who.friends && who.mates) {
      state.value.attrs.mind = clamp(Number(state.value.attrs.mind) + 2, 0, 100)
      extraNote += ' 那天该来的人都来了，照片里没有空位。'
    }
    if (c.gradPhoto === 'alone' && (who.parents || who.mates)) {
      extraNote += ' 你以为会是一个人，结果还是有人记得这一天。'
    }
  }
  if (c.cookDevice) {
    state.value.cookMonths = 0
    state.value.cookSaved = 0
  }
  if (c.cookConfiscate) {
    state.value.flags = (state.value.flags || []).filter((x) => x !== 'cook_device')
    addChoiceFlag('cook_caught')
    const saved = Number(state.value.cookSaved) || 0
    if (saved) extraNote += ' 这口锅前后帮你省了约 ' + saved + ' 元，但这次连锅带面都被收走了。'
  }
  // 路线选择：写入 state.route，结局与薪资都读它。
  if (c.route) state.value.route = c.route
  // 夜跑参与者：记一点综测，算是对「站出来」的微小认可。
  if (c.nightRun === 'join') state.value.comprehensive = clamp((Number(state.value.comprehensive) || 30) + 1, 0, 100)
  // 小游戏结算：家教看正确率发工资，专业面看正确率定签约金与面试评价。
  const quiz = state.value.quiz
  let quizMoney = 0
  let quizNote = ''
  if (quiz?.bonus) {
    const { correct, total } = quiz.bonus
    const rate = total ? correct / total : 0
    const baseMoney = Number(c.money) || 0
    const isInterview = quiz.kind === 'interview'
    const rateFactor = isInterview ? 0.3 + 0.7 * rate : 0.4 + 0.6 * rate
    const finalMoney = Math.round((baseMoney * rateFactor) / 10) * 10
    quizMoney = finalMoney - baseMoney
    const adjust = adjustAttr
    if (isInterview) {
      const allRight = correct === total
      const good = correct >= 3
      const bad = correct <= 1
      adjust('mind', allRight ? 4 : good ? 2 : bad ? -3 : 0)
      adjust('anxiety', allRight ? -3 : good ? -1 : bad ? 5 : 0)
      adjust('skill', allRight ? 2 : good ? 1 : 0)
      adjust('experience', allRight ? 4 : good ? 2 : 1)
      if (allRight) {
        quizNote = baseMoney > 0
          ? '四道专业题全部答对，面试官当场聊到了入职时间，签约金按最高档给：¥' + finalMoney + '。'
          : '四道专业题全部答对，面试官当场说会优先推进流程。你把这家记在了名单第一行。'
      } else if (good) {
        quizNote = '四道专业题答对 ' + correct + ' 道，面试整体顺利' + (baseMoney > 0 ? '，签约金 ¥' + finalMoney : '，HR 说这两天给消息') + '。'
      } else if (correct >= 2) {
        quizNote = '答对 ' + correct + ' 道，面试官追问了几个基础概念' + (baseMoney > 0 ? '，最后按中档给了 ¥' + finalMoney : '，最后给了口头意向，让你等正式流程') + '。'
      } else {
        quizNote = '只答对 ' + correct + ' 道，几个基础问题卡了壳' + (baseMoney > 0 ? '，offer 降了一档，签约金只剩 ¥' + finalMoney : '，offer 虽然保住了，但被放进了备选池') + '。回去路上你把简历又改了一遍。'
      }
    } else if (correct === total) {
      adjust('mind', 3)
      adjust('anxiety', -1)
      quizNote = '四道题全讲对了，家长很满意，按效果结了 ¥' + finalMoney + '。'
    } else if (correct >= 3) {
      adjust('mind', 1)
      quizNote = '答对 ' + correct + '/' + total + ' 题，家长按效果结了 ¥' + finalMoney + '。'
    } else if (correct >= 2) {
      quizNote = '答对 ' + correct + '/' + total + ' 题，家长按效果结了 ¥' + finalMoney + '。'
    } else {
      adjust('mind', -2)
      adjust('anxiety', 3)
      adjust('body', -2)
      quizNote = '只答对 ' + correct + '/' + total + ' 题，家长脸色不太好，最后只结了 ¥' + finalMoney + '。'
    }
  }
  let totalResearch = research + Math.round((Number(c.research) || 0) * 0.5)
  if (totalResearch) state.value.research = clamp(Number(state.value.research || 0) + totalResearch, 0, 100)
  const compGain = Number(c.comp) || 0
  if (compGain) state.value.comprehensive = clamp(Number(state.value.comprehensive || 30) + compGain, 0, 100)
  const volGain = Number(c.vol) || 0
  if (volGain) state.value.volunteerHours = (Number(state.value.volunteerHours) || 0) + volGain
  const money = eventMoney
  const totalMoney = money + quizMoney
  if (totalMoney) state.value.money = Math.max(0, Number(state.value.money) + totalMoney)
  if (c.f) addChoiceFlag(c.f)
  if (String(c.f || '').startsWith('dorm_raid')) state.value.dormRaids = (Number(state.value.dormRaids) || 0) + 1
  if (c.removeFlag) {
    const remove = Array.isArray(c.removeFlag) ? c.removeFlag : [c.removeFlag]
    state.value.flags = state.value.flags.filter((x) => !remove.includes(x))
  }
  let licensePass = false
  let licenseFail = false
  let moneyDelta = totalMoney
  if (c.licenseStep) {
    const lic = { step: 0, passed: false, fails: 0, ...(state.value.license || {}) }
    const need = c.licenseNeed || {}
    const pass = Object.keys(need).every((k) => Number(state.value.attrs[k]) >= Number(need[k]))
    if (pass) {
      lic.step = Math.max(Number(lic.step) || 0, Number(c.licenseStep) || 0)
      licensePass = true
      if (lic.step >= 4) {
        lic.passed = true
        addChoiceFlag('license_done')
      }
    } else {
      lic.fails = (Number(lic.fails) || 0) + 1
      licenseFail = true
      state.value.attrs.anxiety = clamp(Number(state.value.attrs.anxiety) + 5, 0, 100)
      state.value.money = Math.max(0, Number(state.value.money) - 80)
      moneyDelta -= 80
    }
    state.value.license = lic
  }
  if ((e.tags || []).includes('legend')) {
    const legends = meta.value.legends || []
    if (!legends.includes(e.id)) {
      meta.value.legends = legends.concat([e.id])
      setJson(META_KEY, meta.value)
    }
  }
  if (c.badEnd && Number(state.value.stage) !== 1) {
    // 用户口径：错误结局集中在大一上，后面的类似失误改成通报 / 扣心态，
    // 不让玩家玩了很久之后被一个随机选项直接送走。
    state.value.attrs.mind = clamp(Number(state.value.attrs.mind) - 6, 0, 100)
    state.value.attrs.anxiety = clamp(Number(state.value.attrs.anxiety) + 8, 0, 100)
    state.value.comprehensive = clamp(Number(state.value.comprehensive || 30) - 4, 0, 100)
    addChoiceFlag('close_call')
    extraNote += ' 这次没有走到最坏的那一步：学院给了通报批评，扣了综测，也让你后怕了很久。'
  }
  if (c.badEnd && Number(state.value.stage) === 1) {
    state.value.endingId = c.badEnd
    recordEnding(c.badEnd)
  }
  if (!e.repeatable && !state.value.seen.includes(e.id)) state.value.seen = state.value.seen.concat([e.id])
  const note = licenseFail
    ? (c.failNote || '考试没通过。你在考场外站了一会儿，教练说下次再约。')
    : ((c.note || '') + (extraNote ? ' ' + extraNote : '') + (quizNote ? ' ' + quizNote : ''))
  state.value.log = state.value.log.concat([{
    stage: state.value.stage,
    month: state.value.month,
    absMonth: state.value.absMonth,
    eventId: e.id,
    title: e.title,
    choice: c.t,
    note,
    delta,
    money: moneyDelta,
    research: totalResearch
  }])
  state.value.resultNote = note
  state.value.pending = { delta, money: moneyDelta, research: totalResearch, comp: compGain, vol: volGain, licensePass, licenseFail }
  if (c.badEnd && Number(state.value.stage) === 1) state.value.pending.badEnd = c.badEnd
  state.value.quiz = null
  state.value.cetPicker = null
  state.value.travelPick = null
  save()
}

function answerQuiz(optIndex) {
  const q = state.value.quiz
  if (!q || q.answered) return
  q.picked = optIndex
  q.answered = true
  if (optIndex === q.questions[q.index].answer) q.correct = (Number(q.correct) || 0) + 1
  save()
}

function quizNext() {
  const q = state.value.quiz
  if (!q) return
  if (q.index + 1 < q.questions.length) {
    q.index += 1
    q.picked = null
    q.answered = false
    save()
    return
  }
  q.bonus = { correct: Number(q.correct) || 0, total: q.questions.length }
  const eventId = q.eventId
  const choiceIndex = q.choiceIndex
  if (currentEvent.value?.id !== eventId) {
    state.value.quiz = null
    save()
    return
  }
  choose(choiceIndex)
}

/* ---------------- 旅游图鉴 / 四六级选校区 ---------------- */
function chooseTravelSpot(spotId) {
  const p = state.value.travelPick
  if (!p) return
  const spot = travelSpotById(spotId)
  if (!spot) return
  const owned = Array.isArray(state.value.travelSpots) ? state.value.travelSpots : []
  const first = !owned.includes(spot.id)
  if (first) state.value.travelSpots = owned.concat([spot.id])
  const pick = { ...p }
  state.value.travelPick = null
  choose(pick.choiceIndex, { spot })
  if (first) {
    state.value.resultNote = (state.value.resultNote || '') + ' 图鉴收录：' + spot.name + '（' + (new Set(state.value.travelSpots).size) + '/' + TRAVEL_SPOTS.length + '）'
    save()
  }
}
function cancelTravelPick() {
  state.value.travelPick = null
  save()
}
function pickCetCampus(campus) {
  const p = state.value.cetPicker
  if (!p) return
  const level = p.level
  const rate = CET_SEAT_RATE[level]?.[campus] ?? 0.5
  const got = Math.random() < rate
  if (!got) {
    state.value.cetPicker = null
    const who = level === 'cet6' ? '六级' : '四级'
    setTip(campus + '的' + who + '名额没抢到。换一个校区，或者下次再试。')
    save()
    return
  }
  const transport = campus === currentCampus.value ? 0 : CET_TRANSPORT
  const fee = CET_FEE + transport
  if ((Number(state.value.money) || 0) < fee) {
    setTip('报名费 ' + CET_FEE + ' 元' + (transport ? ' + 跨校区交通 ' + transport + ' 元' : '') + '，你的存款不够。')
    return
  }
  const score = rollCetScore(state.value, level)
  const passed = cetPassed(score)
  const cet = { ...(state.value.cet || {}) }
  cet.attempts = (Number(cet.attempts) || 0) + 1
  if (level === 'cet4') {
    cet.cet4 = Math.max(Number(cet.cet4) || 0, score)
    if (passed) cet.cet4PassStage = state.value.stage
  } else {
    cet.cet6 = Math.max(Number(cet.cet6) || 0, score)
    if (passed) cet.cet6PassStage = state.value.stage
  }
  state.value.cet = cet
  const label = cetLevelLabel(level)
  const note = label + '成绩 ' + score + ' / 710，' + (passed ? '通过。' : '未过 425。')
    + (level === 'cet6' && passed ? '按规定，下学期不能再报名，隔一个学期才能回来刷分。' : '')
    + (transport ? ' 考点在' + campus + '，你从' + currentCampus.value + '过去，多花了 ' + transport + ' 元交通费。' : '')
  const pick = { ...p }
  state.value.cetPicker = null
  choose(pick.choiceIndex, { cetResult: { level, score, passed, transport, note } })
}
function cancelCetPicker() {
  state.value.cetPicker = null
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
    setPhase('month')
  }
}

/** 学期末评定：综测增长 + 优秀学生奖学金；春季学期再加国家奖学金/励志/助学金。 */
function settleSemesterRewards() {
  const study = Number(state.value.attrs.study) || 0
  const exam = examScoreFor(state.value)
  const rank = examRankFor(exam)
  state.value.termExam = { score: exam, rank: rank.label, tone: rank.tone, note: rank.note }
  const checkVolunteer = Number(state.value.stage) % 2 === 0
  const comp = semesterCompAfter(state.value, checkVolunteer, exam)
  state.value.compBreakdown = compBreakdown(state.value, checkVolunteer, exam)
  state.value.comprehensive = comp
  state.value.lastVolunteer = Number(state.value.volunteerHours) || 0
  const term = TERM_SCHOLARSHIPS.find((s) => exam >= s.minScore && comp >= s.minComp) || null
  state.value.termScholarship = term
    ? { id: term.id, name: term.name, amount: term.amount, study, exam, comp }
    : null
  if (term) {
    state.value.money += term.amount
    state.value.scholarships = (state.value.scholarships || []).concat([{
      stage: state.value.stage, kind: '学期', id: term.id, name: term.name, amount: term.amount
    }])
  }
  let year = null
  if (Number(state.value.stage) % 2 === 0) {
    year = YEAR_SCHOLARSHIPS.find((s) => {
      if (s.needLoan && !state.value.loan) return false
      if (s.minScore != null && exam < s.minScore) return false
      if (s.minComp != null && comp < s.minComp) return false
      return true
    }) || null
  }
  state.value.yearScholarship = year
    ? { id: year.id, name: year.name, amount: year.amount, study, exam, comp }
    : null
  if (year) {
    state.value.money += year.amount
    state.value.scholarships = (state.value.scholarships || []).concat([{
      stage: state.value.stage, kind: '学年', id: year.id, name: year.name, amount: year.amount
    }])
  }
  if (Number(state.value.stage) % 2 === 0) state.value.volunteerHours = 0
}

function finishMonth() {
  // 月末经济结算：存款过少有压力，存款宽裕带来一点心态。
  const money = Number(state.value.money) || 0
  if (money < 800) {
    state.value.attrs.anxiety = clamp(Number(state.value.attrs.anxiety) + 3, 0, 100)
    state.value.attrs.mind = clamp(Number(state.value.attrs.mind) - 1, 0, 100)
  } else if (money >= 8000) {
    state.value.attrs.anxiety = clamp(Number(state.value.attrs.anxiety) - 1, 0, 100)
  }
  if ((Number(state.value.month) || 1) < MONTHS_PER_TERM) {
    state.value.month = (Number(state.value.month) || 1) + 1
    beginMonth()
    return
  }
  if (!state.value.rewardsSettled) {
    settleSemesterRewards()
    state.value.rewardsSettled = true
  }
  setPhase('review')
}

function finishSemester() {
  const attrs = state.value.attrs
  const lastStage = state.value.stage >= totalStages.value
  if (!lastStage && Number(attrs.anxiety) >= 85 && Number(attrs.mind) < 30) {
    // 错误结局只在大一上出现；之后再撑不住，改成强制休整与惩罚，
    // 不让玩家玩了几个学期后被一句话送走。
    if (Number(state.value.stage) === 1) {
      state.value.endingId = 'end_suspension'
      recordEnding('end_suspension')
      setPhase('ending')
      return
    }
    attrs.mind = clamp(Number(attrs.mind) - 8, 0, 100)
    attrs.anxiety = clamp(Number(attrs.anxiety) - 18, 0, 100)
    state.value.comprehensive = clamp(Number(state.value.comprehensive || 30) - 3, 0, 100)
    state.value.restNote = '这学期你几乎撑不住了。辅导员替你申请了两周休整，课程顺延，状态勉强拉了回来；如果再这样下去，毕业会变得很难。'
    addChoiceFlag('forced_rest')
  }
  if (lastStage) {
    // 最后学期保留焦虑原值参与退学 / 延毕判定，只结算高焦虑的心态惩罚。
    if (Number(attrs.anxiety) >= 80) {
      attrs.mind = clamp(Number(attrs.mind) - 6, 0, 100)
    }
    const id = resolveDetailEnding(state.value)
    state.value.endingId = id
    recordEnding(id)
    setPhase('ending')
    return
  }
  if (Number(attrs.mind) >= 75 && Number(attrs.anxiety) > 0) {
    attrs.anxiety = clamp(Number(attrs.anxiety) - 4, 0, 100)
  }
  if (Number(attrs.anxiety) >= 80) {
    attrs.mind = clamp(Number(attrs.mind) - 6, 0, 100)
    attrs.anxiety = clamp(Number(attrs.anxiety) - 8, 0, 100)
  }
  state.value.stage++
  state.value.month = 1
  state.value.absMonth = (state.value.stage - 1) * MONTHS_PER_TERM + 1
  beginMonth()
}

function startExtended() {
  if (!canExtend.value) return
  showExtendConfirm.value = true
}

function confirmExtended() {
  if (!canExtend.value) return
  state.value.extendedRoute = extendRoute.value
  state.value.extendedStage = 0
  state.value.extendedLog = []
  showExtendConfirm.value = false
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
    setPhase('extendBreak')
  }
}

function continueExtended() {
  if (!extendStageData.value) {
    const id = resolveExtendedEnding(state.value.extendedRoute, state.value)
    state.value.endingId = id
    recordEnding(id)
    setPhase('extendEnding')
    return
  }
  setPhase('extend')
}

function settleExtendedEarly() {
  if (!state.value.extendedStage) return
  const id = resolveExtendedEarly(state.value.extendedRoute, state.value)
  state.value.endingId = id
  recordEnding(id)
  setPhase('extendEnding')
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
  const g = state.value.gender || 'male'
  state.value = { ...defaultState(), majorId: m, year: y, gender: g }
  selectedMajor.value = m
  selectedYear.value = y
  selectedGender.value = g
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
    queue: Array.isArray(saved.queue) ? saved.queue : [],
    graduation: { ...defaultGraduation(), ...(saved.graduation || {}) },
    license: { step: 0, passed: false, fails: 0, ...(saved.license || {}) },
    cet: { ...defaultState().cet, ...(saved.cet || {}) },
    travelSpots: Array.isArray(saved.travelSpots) ? saved.travelSpots.filter((x) => travelSpotById(x)) : [],
    dormMood: saved.dormMood == null ? 70 : Math.max(0, Math.min(100, Number(saved.dormMood) || 0)),
    ledger: Array.isArray(saved.ledger) ? saved.ledger : [],
    month: Math.min(MONTHS_PER_TERM, Math.max(1, Number(saved.month) || 1)),
    absMonth: Number(saved.absMonth) || ((Number(saved.stage) || 1) - 1) * MONTHS_PER_TERM + (Number(saved.month) || 1),
    extendedLog: Array.isArray(saved.extendedLog) ? saved.extendedLog : []
  })
  selectedMajor.value = state.value.majorId || 'cs'
  selectedYear.value = state.value.year == null ? 0 : state.value.year
  selectedGender.value = state.value.gender || 'male'
  selectedHometown.value = state.value.hometown || 'default'
  selectedLoan.value = !!state.value.loan
  phase.value = state.value.phase || 'play'
  if (phase.value === 'play' && !state.value.queue.length) beginMonth()
  else save()
  setTip('已读取存档')
}

function modAttr(k, d) {
  markMod()
  state.value.attrs[k] = clamp((state.value.attrs[k] || 0) + d, 0, 100)
  save()
}
function modMoney(d) {
  markMod()
  state.value.money = Math.max(0, state.value.money + d)
  save()
}
function modLottery() {
  markMod()
  state.value.money = Math.max(0, Number(state.value.money) + 50000)
  state.value.lotteryWins = (Number(state.value.lotteryWins) || 0) + 1
  state.value.lotteryBest = 50000
  addFlagSilent('lottery_jackpot')
  setTip('修改器：刮刮乐中 5 万，生活费 +50000')
  save()
}
function modResearch(d) {
  markMod()
  state.value.research = clamp(state.value.research + d, 0, 100)
  save()
}
function addFlag(flag) {
  markMod()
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
  markMod()
  const e = currentEvent.value
  if (e && !state.value.seen.includes(e.id)) {
    state.value.seen = state.value.seen.concat([e.id])
  }
  nextEvent()
  showModifier.value = false
}
function redraw() {
  markMod()
  if (state.value.pending?.badEnd) {
    setPhase('ending')
    showModifier.value = false
    return
  }
  state.value.queue = redrawRandomEvents(state.value, state.value.queue)
  state.value.currentIndex = 0
  state.value.resultNote = ''
  state.value.pending = null
  save()
  showModifier.value = false
  setTip('已重抽本月事件')
}
function jumpStage() {
  markMod()
  if (state.value.pending?.badEnd) {
    setPhase('ending')
    showModifier.value = false
    return
  }
  if (state.value.stage >= totalStages.value) {
    finishSemester()
  } else {
    state.value.stage++
    state.value.month = 1
    state.value.absMonth = (state.value.stage - 1) * MONTHS_PER_TERM + 1
    beginMonth()
  }
  showModifier.value = false
}
function unlockNormal() {
  if (!unlockNormalUnlocked.value) return
  markMod()
  const ids = DETAIL_ENDINGS.filter((e) => e.group === 'graduate' || e.group === 'extended').map((e) => e.id)
  meta.value.endings = Array.from(new Set([...(meta.value.endings || []), ...ids]))
  setJson(META_KEY, meta.value)
  setTip('已解锁全部普通结局')
}
function unlockAll() {
  if (!unlockAllUnlocked.value) return
  markMod()
  meta.value.endings = DETAIL_ENDINGS.map((e) => e.id)
  setJson(META_KEY, meta.value)
  setTip('已解锁全部结局')
}

function deltaText(delta) {
  const labels = { study: '📚 学业', social: '🤝 社交', body: '🏃 体力', mind: '🌤️ 心态', skill: '🛠️ 技能', experience: '🧭 阅历', anxiety: '😰 焦虑' }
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
  if (p.money) parts.push('💰 生活费 ' + (p.money > 0 ? '+' : '') + p.money)
  if (p.research) parts.push('🔬 科研 ' + (p.research > 0 ? '+' : '') + p.research)
  if (p.licensePass) parts.push('🚗 驾照通过')
  if (p.licenseFail) parts.push('🚗 驾照挂科')
  return parts.join(' · ')
}

function isLockdown(s = state.value) {
  if (!s) return false
  const year = Number(s.year) + Math.floor(Number(s.stage) / 2)
  const month = Number(s.stage) % 2 === 1 ? 8 + Number(s.month || 1) : Number(s.month || 1) + 2
  return year === 2022 && month >= 3 && month <= 5
}

function choiceBlocked(c) {
  if (!c) return false
  if (isLockdown() && (c.homeTrip || c.travelPicker)) return true
  if (c.cookPlan && !(state.value.flags || []).includes('cook_device')) return true
  return false
}

function choiceAffordable(c) {
  if (!c) return true
  const need = Number(c.needMoney || 0)
  if (need > 0 && (Number(state.value.money) || 0) < need) return false
  const money = Number(c.money || 0)
  if (money >= 0 || c.allowNegative) return true
  return (Number(state.value.money) || 0) + money >= 0
}

/** 选项下方的轻量预览：让玩家在点之前知道大概会发生什么。 */
function choiceHint(c) {
  if (!c) return ''
  const labels = { study: '学业', social: '社交', body: '体力', mind: '心态', skill: '技能', experience: '阅历', anxiety: '焦虑' }
  const parts = []
  for (const k of Object.keys(c.e || {})) {
    if (k === 'money') continue
    if (k === 'research') {
      const n = Math.round((Number(c.e[k]) || 0) * 0.5)
      if (n) parts.push('科研 ' + (n > 0 ? '+' : '') + n)
      continue
    }
    const raw = (Number(c.e[k]) || 0) * 0.8
    const n = raw > 0 ? Math.max(1, Math.round(raw)) : raw < 0 ? Math.min(-1, Math.round(raw)) : 0
    if (!n) continue
    parts.push((labels[k] || k) + ' ' + (n > 0 ? '+' : '') + n)
  }
  if (c.homeTrip) {
    const fare = hometownFare(state.value.hometown) * 2
    const scale = c.homeFareScale == null ? 1 : Number(c.homeFareScale)
    const paid = Math.round(fare * scale)
    parts.push('回家 · 来回 ¥' + paid + (paid === 0 ? '（本地）' : ''))
  }
  if (c.travelPicker) parts.push('旅行图鉴 · 选一个地方')
  if (choiceBlocked(c)) parts.push(isLockdown() ? '封控期间无法离校' : '需要先有煮面锅')
  if (c.cet) parts.push('报名 ' + CET_FEE + ' 元 · 抢考位')
  if (c.lottery) parts.push('刮刮乐 ' + c.lottery + ' 元 · 小概率中奖')
  if (c.nightRun === 'join') {
    parts.push(currentCampus.value === '金家岭' ? '金家岭 → 浮山 · 交通 20 元' : '就在浮山 · 步行可达')
  }
  if (c.dormPlan) {
    parts.push('本学期作息：' + (c.dormPlan === 'early' ? '早睡' : c.dormPlan === 'late' ? '晚睡' : '正常'))
  }
  if (c.dormMood) parts.push('宿舍氛围 ' + (c.dormMood > 0 ? '+' : '') + c.dormMood)
  if (c.route) parts.push('锁定路线：' + routeLabel(c.route))
  if (c.money && !c.lottery) {
    const rateNote = c.quiz ? '按正确率，最高 ' : c.interview ? '面试定档，最高 ' : ''
    parts.push(rateNote + (c.money > 0 ? '+' : '') + c.money + ' 元')
  }
  if (c.research) {
    const n = Math.round((Number(c.research) || 0) * 0.5)
    if (n) parts.push('科研 ' + (n > 0 ? '+' : '') + n)
  }
  if (c.needMoney) parts.push('需存款 ' + c.needMoney + ' 元')
  if (!choiceAffordable(c)) parts.push('存款不足')
  if (c.licenseStep) parts.push('驾照科目 ' + c.licenseStep)
  return parts.join(' · ')
}

/** 预算卡上的收益预览（拆成小标签，数值一眼可见）。 */
function planEffectChips(plan) {
  if (!plan) return []
  const labels = { study: '学业', social: '社交', body: '体力', mind: '心态', skill: '技能', experience: '阅历', anxiety: '焦虑' }
  const out = []
  for (const k of Object.keys(plan.e || {})) {
    const n = Number(plan.e[k]) || 0
    if (!n) continue
    out.push({
      k,
      label: (labels[k] || k) + ' ' + (n > 0 ? '+' : '') + n,
      tone: k === 'anxiety' ? (n > 0 ? 'down' : 'up') : n > 0 ? 'up' : 'down'
    })
  }
  return out
}

/** 小锅煮面：用越久，被查到的概率越高。 */
function planRisk(plan) {
  if (!plan?.risk) return 0
  if (plan.cook) return Math.min(0.55, Number(plan.risk) + Math.max(0, Number(state.value.cookMonths) || 0) * 0.04)
  return Number(plan.risk)
}

/** 预算卡上的收益预览。 */
function planHint(plan) {
  if (!plan) return ''
  const parts = []
  for (const k of Object.keys(plan.e || {})) {
    const labels = { study: '学业', social: '社交', body: '体力', mind: '心态', skill: '技能', experience: '阅历', anxiety: '焦虑' }
    const n = Number(plan.e[k]) || 0
    if (n) parts.push((labels[k] || k) + ' ' + (n > 0 ? '+' : '') + n)
  }
  if (plan.income) parts.push('+' + plan.income + ' 元')
  return parts.join(' · ')
}

function eventCategory(e) {
  const tags = e?.tags || []
  if (tags.includes('flavor')) return '校园快讯'
  if (tags.includes('legend')) return '校园传说'
  if (tags.includes('license')) return '驾照'
  if (tags.includes('vacation')) return '假期'
  if (tags.includes('gala')) return '晚会'
  if (tags.includes('tieba')) return '贴吧'
  if (tags.includes('medical') || tags.includes('clinical')) return '临床'
  if (tags.includes('calendar')) return '时间线'
  if (tags.includes('tourism')) return '城市'
  if (tags.includes('nostalgia')) return '怀旧'
  if (tags.includes('egg')) return '彩蛋'
  if (tags.includes('money')) return '生活'
  return '校园'
}

function eventMark(e) {
  const t = e?.tags || []
  if (t.includes('legend')) return '传说'
  if (t.includes('gala') || t.includes('license')) return '重要'
  if (t.includes('story')) return '主线'
  return ''
}

function monthLabelOf(m, stage) {
  const st = Number(stage) || Number(state.value.stage) || 1
  const labels = st % 2 === 1 ? MONTH_LABELS.fall : MONTH_LABELS.spring
  return labels[Number(m || 1) - 1] || (Number(m || 1) + ' 月')
}

function stageLabelOf(stage) {
  return stages.value[Number(stage) - 1]?.label || ('第 ' + stage + ' 学期')
}

function eventEmoji(e) {
  const tags = e?.tags || []
  if (tags.includes('flavor')) return '📰'
  if (tags.includes('legend')) return '⚠️'
  if (tags.includes('license')) return '🚗'
  if (tags.includes('vacation')) return '🏖️'
  if (tags.includes('gala')) return '🎉'
  if (tags.includes('tieba')) return '📣'
  if (tags.includes('family')) return '🏠'
  if (tags.includes('love')) return '💞'
  if (tags.includes('work')) return '💼'
  if (tags.includes('food')) return '🍜'
  if (tags.includes('study')) return '📚'
  if (tags.includes('body')) return '🏃'
  if (tags.includes('social')) return '🍻'
  if (tags.includes('tourism')) return '🌊'
  if (tags.includes('money')) return '💰'
  if (tags.includes('calendar')) return '📅'
  return '🎓'
}

const feedbackReady = computed(() =>
  typeof window !== 'undefined' && typeof window.__QDU_ADV_FEEDBACK__ === 'function'
)

function openFeedback() {
  if (!feedbackReady.value) return
  try {
    window.__QDU_ADV_FEEDBACK__({
      source: 'ending',
      endingId: state.value.endingId,
      endingTitle: endingData.value.title
    })
  } catch { /* 宿主未接住时忽略 */ }
}

async function shareEnding() {
  const e = endingData.value
  const gradLine = gradState.value.active && gradState.value.title
    ? '毕业典礼：' + gradState.value.title + '\n'
    : ''
  const kwLine = endingKeywords.value.length
    ? '四年关键词：' + endingKeywords.value.join(' · ') + '\n'
    : ''
  const photoLine = phase.value === 'ending' && endingData.value.group !== 'bad' && graduationCompanions.value.length
    ? '毕业照：' + graduationCompanions.value.map((p) => p.label).join('、') + '\n'
    : ''
  const text = '我在《青大模拟器》解锁了「' + e.title + '」\n' +
    major.value.name + ' · ' + year.value.label + ' · ' + endingBadge.value + '\n' +
    kwLine +
    photoLine +
    '学业 ' + state.value.attrs.study + ' · 社交 ' + state.value.attrs.social +
    ' · 体力 ' + state.value.attrs.body + ' · 心态 ' + state.value.attrs.mind +
    ' · 技能 ' + state.value.attrs.skill + ' · 阅历 ' + state.value.attrs.experience +
    ' · 焦虑 ' + state.value.attrs.anxiety + '\n' +
    '生活费 ' + state.value.money + ' · 科研 ' + state.value.research + '\n' +
    (state.value.modUsed ? '本局使用过修改器，不计入排行榜\n' : '') +
    gradLine +
    '来青大导航游戏角，把四年读得更细一点。'
  if (typeof window !== 'undefined' && typeof window.__QDU_ADV_SHARE__ === 'function') {
    try {
      window.__QDU_ADV_SHARE__({ title: '青大模拟器 · ' + e.title, text })
      return
    } catch { /* 宿主不支持时回退到系统分享 */ }
  }
  try {
    if (navigator.share) {
      await navigator.share({ title: '青大模拟器 · ' + e.title, text })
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
  isDark.value = document.body.classList.contains('dark')
  slotExists.value = !!getJson(SLOT_KEY, null)
  if (typeof window !== 'undefined') window.scrollTo(0, 0)
  if (phase.value === 'play' && !state.value.queue.length && state.value.stage <= totalStages.value) {
    beginMonth()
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
      <button class="back-btn" @click="emit('back')">← {{ backLabel }}</button>
      <button
        v-if="standalone"
        class="view-theme"
        type="button"
        :aria-label="isDark ? '切换到浅色模式' : '切换到深色模式'"
        :title="isDark ? '切换到浅色模式' : '切换到深色模式'"
        @click="toggleTheme"
      >{{ isDark ? '☀️' : '🌙' }}</button>
      <div class="view-title">青大模拟器</div>
      <div class="view-sub">{{ viewSub }}</div>
    </div>

    <div v-if="tip" class="detail-tip">{{ tip }}</div>

    <!-- 配置 -->
    <template v-if="phase === 'config'">
      <div class="detail-hero">
        <div class="dh-badge">青岛大学 · 四年生活模拟</div>
        <div class="dh-title">四十个月，从金家岭到浮山</div>
        <div class="dh-sub">{{ DETAIL_ENDINGS.length }} 个完整版结局 + 简单版 {{ ADV_ENDINGS.length }} 个 = 共 {{ TOTAL_ENDINGS }} 个 · {{ DETAIL_LEGENDS.length }} 条校园传说 · 8 学期（临床 10 学期）</div>
        <div class="dh-chips">
          <span>早八</span>
          <span>封校</span>
          <span>四六级</span>
          <span>毕业照</span>
        </div>
        <div class="dh-note">每个月先算生活费：食堂、外卖还是自己煮；再决定把时间花在教室、实验室、球场还是宿舍。疫情、海军节、外卖商战、黑神话和校园跑恢复会按真实年份找上你；四年后的去向，和毕业照上站着的人，都由这些选择一点点累积而成。</div>
      </div>

      <button class="guide-cta" @click="openGuide('intro')">
        <b>🧭 第一次玩？先看 30 秒导览</b>
        <span>属性范围 / 结局条件 / 校园传说 / 毕业典礼抽票 →</span>
      </button>
      <div class="config-meta">
        🏆 已解锁 {{ totalUnlocked }} / {{ TOTAL_ENDINGS }} 个结局 · 👀 目击 {{ (meta.legends || []).length }} / {{ DETAIL_LEGENDS.length }} 条校园传说
      </div>
      <div class="config-progress"><i :style="{ width: Math.min(100, totalUnlocked / TOTAL_ENDINGS * 100) + '%' }"></i></div>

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
        <span v-if="selectedYearData.default" class="tag">推荐 · 无年份门槛</span>
        <span v-else-if="selectedYearData.nostalgia" class="tag warn">怀旧版</span>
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

      <div class="detail-sec">
        选择性别
        <span class="tag">默认男生 · 不改变任何剧情</span>
      </div>
      <div class="gender-row">
        <button class="gender-btn" :class="{ active: selectedGender === 'male' }" @click="pickGender('male')">
          <b>👦 男生</b><span>默认路线</span>
        </button>
        <button class="gender-btn" :class="{ active: selectedGender === 'female' }" @click="pickGender('female')">
          <b>👧 女生</b><span>同一套剧情</span>
        </button>
      </div>
      <div class="gender-note">性别只记录在存档里，不触发专属支线，也不影响专业、事件、属性与结局。</div>

      <div class="detail-sec">
        选择家乡
        <span class="tag">影响法定假日回家的车费</span>
      </div>
      <div class="hometown-box">
        <select class="hometown-select" v-model="selectedHometown" @change="pickHometown">
          <option v-for="h in HOMETOWNS" :key="h.id" :value="h.id">{{ h.label }} · 单程约 ¥{{ h.fare }}</option>
        </select>
        <div class="hometown-note">
          {{ hometownData.note || ('从' + hometownData.label + '回青岛，单程约 ¥' + hometownData.fare + '，游戏里按往返两倍计。') }}
          <b v-if="hometownData.fare === 0">本地生，周末可以回家吃饭。</b>
        </div>
      </div>

      <div class="detail-sec">
        助学贷款
        <span class="tag">{{ selectedLoan ? '每年 16000 · 毕业时计负债' : '家里承担学费' }}</span>
      </div>
      <div class="loan-row">
        <button class="loan-card" :class="{ active: !selectedLoan }" @click="selectedLoan = false">
          <b>🏠 不申请</b>
          <span>家里承担学费 5500/年与住宿费，每月生活费 1550 起；毕业无负债。</span>
          <em>手头紧一点，但一身轻</em>
        </button>
        <button class="loan-card" :class="{ active: selectedLoan }" @click="selectedLoan = true">
          <b>🏦 申请助学贷款</b>
          <span>生源地贷款 16000/年，先扣学费与住宿费，余额进生活费；每月家里少给 300。</span>
          <em>大学手头宽裕，毕业慢慢还</em>
        </button>
      </div>
      <div class="gender-note">贷款按国家生源地信用助学贷款上限 16000/年计算；毕业账单会显示待还本金。</div>

      <div class="detail-actions">
        <button class="btn accent" @click="startNew">开始新的一局</button>
        <button v-if="hasProgress" class="btn" @click="continueGame">继续上次进度</button>
        <button v-if="slotExists" class="btn ghost" @click="loadSlot">读取手动存档</button>
        <button class="btn ghost" @click="openGuide('intro')">玩法导览</button>
        <button class="btn ghost" @click="openBook('config')">结局册 / 校园传说</button>
        <button class="btn ghost" @click="emit('back')">{{ backLabel }}</button>
      </div>
      <div class="detail-foot">进度保存在本机；结局册解锁进度合并计算。</div>
    </template>

    <!-- 月度预算 -->
    <template v-else-if="phase === 'budget'">
      <div class="month-top">
        <div>
          <span class="mt-kicker">{{ stageCfg.label }} · {{ monthInfo.label }} · 本学期第 {{ state.month }} / 5 月</span>
          <b class="mt-title">{{ monthInfo.hint }}</b>
        </div>
        <span class="mt-count">第 {{ monthInfo.absMonth }} / {{ totalMonthCount }} 月 · 距毕业 {{ monthsLeft }} 月</span>
      </div>
      <div class="detail-progress"><i :style="{ width: progress + '%' }"></i></div>
      <div v-if="state.restNote" class="review-warning rest">{{ state.restNote }}</div>

      <div class="budget-hero">
        <div class="bh-top">
          <span>本月家庭生活费</span>
          <b>+{{ monthAllowance }}</b>
        </div>
        <div class="bh-flow">
          <span>固定开销 <em>-{{ monthFixed }}</em></span>
          <span>可支配 <em>{{ monthAvailable }}</em></span>
          <span>存款 <em>{{ state.money }}</em></span>
        </div>
        <div class="budget-now">
          <span v-for="a in budgetNow" :key="a.k" class="bn-item">
            <i>{{ a.e }}</i>{{ a.n }} <b>{{ a.value }}</b>
          </span>
        </div>
        <div v-if="budgetExtra.startup || budgetExtra.loanIn" class="bh-extras">
          <span v-if="budgetExtra.startup">🎒 开学启动金 <em class="up">+{{ budgetExtra.startup }}</em></span>
          <span v-if="budgetExtra.loanIn">🏦 助学贷款 <em class="up">+{{ budgetExtra.loanIn }}</em></span>
          <span v-if="budgetExtra.tuition">🎓 学费（贷款代扣） <em class="down">-{{ budgetExtra.tuition }}</em></span>
        </div>
        <div v-if="budgetExtra.dorm" class="bh-extras">
          <span>🏠 住宿费 <em class="down">-{{ budgetExtra.dorm }}</em></span>
        </div>
        <p>{{ monthInfo.isVacation ? '假期没有早八，但钱还是要算着花。' : '先安排吃住，再决定这个月怎么过。' }}</p>
        <div class="bh-goal">🎯 {{ monthInfo.isVacation ? '假期目标：休息好，也别忘了推进驾照 / 兼职' : '本月目标：把吃饭、社交和存款安排明白' }}</div>
        <div v-if="!monthInfo.isVacation && state.month === 4" class="bh-goal exam">📚 期末月：期末成绩 = 学业 72% + 体力 14% + 心态 14%，直接决定本学期奖学金档位。</div>
      </div>

      <div class="budget-grid">
        <button
          v-for="(p, i) in monthPlan"
          :key="p.id"
          class="budget-card"
          :class="{ tight: !planAffordable(p), cook: p.cook }"
          @click="chooseBudget(i)"
        >
          <span class="bc-emoji">{{ p.emoji }}</span>
          <span class="bc-main">
            <span class="bc-head">
              <b class="bc-title">{{ p.title }}</b>
              <em v-if="p.tag" class="bc-tag">{{ p.tag }}</em>
            </span>
            <span class="bc-effects">
              <i v-for="chip in planEffectChips(p)" :key="chip.k" class="bc-fx" :class="chip.tone">{{ chip.label }}</i>
              <i v-if="p.income" class="bc-fx up">收入 +{{ p.income }} 元</i>
              <i v-if="p.saving" class="bc-fx up">省下 +{{ p.saving }} 元</i>
            </span>
            <i v-if="p.risk" class="bc-risk">⚠ 每次查寝被翻出概率约 {{ Math.round(planRisk(p) * 100) }}%<template v-if="p.cook && state.cookSaved">（这口锅已帮你省下 {{ state.cookSaved }} 元）</template>，被抓会没收、写检查、扣综测</i>
            <small>{{ p.note }}</small>
          </span>
          <span class="bc-side">
            <em class="bc-price">{{ p.cost ? '伙食 -' + p.cost : '不花钱' }} 元</em>
            <span class="bc-net" :class="planNet(p) >= 0 ? 'up' : 'down'">
              <b>结余 {{ planNet(p) >= 0 ? '+' : '' }}{{ planNet(p) }}</b>
              <em>存款 {{ planAfter(p) }} 元</em>
            </span>
            <span class="bc-state" :class="planAffordable(p) ? 'ok' : 'no'">{{ planAffordable(p) ? '可承担' : '存款不足' }}</span>
          </span>
        </button>
      </div>

      <div class="month-tip">💡 钱要花在刀刃上：食堂一天约 28 元，外卖一顿 20–25 元；每月还有水电、话费、日用品。月末存款低于 800 会焦虑，高于 8000 会缓解焦虑；奖学金按学业和综测评定。</div>

      <div class="detail-toolbar">
        <button class="btn ghost" @click="manualSave">存档</button>
        <button class="btn ghost" @click="openBook('play')">结局册</button>
        <button class="btn ghost" @click="showTravel = true">旅行图鉴</button>
        <button class="btn ghost" @click="openGuide('attrs')">导览</button>
        <button class="btn ghost" @click="showModifier = true">修改器</button>
        <button class="btn ghost" @click="showRestart = true">重开</button>
        <button class="btn ghost" @click="emit('back')">{{ backLabel }}</button>
      </div>
    </template>

    <!-- 游戏 -->
    <template v-else-if="phase === 'play'">
      <div class="month-top">
        <div>
          <span class="mt-kicker">{{ stageCfg.label }} · {{ monthInfo.label }} · 本月第 {{ state.currentIndex + 1 }} 个事件</span>
          <b class="mt-title">{{ monthInfo.hint }}</b>
        </div>
        <span class="mt-count">第 {{ monthInfo.absMonth }} / {{ totalMonthCount }} 月 · 距毕业 {{ monthsLeft }} 月</span>
      </div>
      <div class="detail-progress"><i :style="{ width: progress + '%' }"></i></div>

      <div class="month-dots">
        <span
          v-for="m in termMonths"
          :key="m"
          :class="{ done: m < state.month, active: m === state.month }"
        >
          <i></i>
          <em>{{ termMonthLabels[m - 1] }}</em>
        </span>
      </div>

      <div class="semester-line">
        <div
          v-for="s in stages"
          :key="s.i"
          class="sl-item"
          :class="{ done: s.i < state.stage, active: s.i === state.stage }"
        >
          <i class="sl-dot"></i>
          <span>{{ s.label }}</span>
        </div>
      </div>

      <div class="play-hud">
        <div><span>本学期</span><b>{{ stageCfg.label }}</b><small>{{ state.month }}/5 月</small></div>
        <div><span>生活费</span><b>¥{{ state.money }}</b><small>{{ statNote('money', state.money) }}</small></div>
        <div><span>驾照</span><b>{{ licenseLabel }}</b><small>{{ state.license?.passed ? '可申报创新学分' : '假期可推进' }}</small></div>
      </div>

      <div v-if="state.budgetNote" class="month-plan-note">{{ state.budgetNote }}</div>
      <div class="semester-tip"><span>🗺️ {{ semesterAdvice }} · 属性 0–100</span><button class="link-btn" @click="openGuide('attrs')">数值说明</button></div>

      <div v-if="state.quiz && quizQuestion" class="tutor-quiz">
        <div class="tq-head">
          <span>{{ quizIsInterview ? '💼 秋招 / 春招专业面' : '👩‍🏫 家教试讲' }} · 第 {{ state.quiz.index + 1 }} / {{ state.quiz.questions.length }} 题</span>
          <em>{{ quizIsInterview ? majorName + ' · 答对 ' + state.quiz.correct : '已答对 ' + state.quiz.correct + ' 题' }}</em>
        </div>
        <div class="tq-track">
          <i :style="{ width: ((state.quiz.index + (state.quiz.answered ? 1 : 0)) / state.quiz.questions.length * 100) + '%' }"></i>
        </div>
        <div class="tq-question">{{ quizQuestion.q }}</div>
        <div class="tq-options">
          <button
            v-for="(opt, oi) in quizQuestion.options"
            :key="oi"
            class="tq-option"
            :class="{
              picked: state.quiz.picked === oi,
              right: state.quiz.answered && oi === quizQuestion.answer,
              wrong: state.quiz.answered && state.quiz.picked === oi && oi !== quizQuestion.answer
            }"
            :disabled="state.quiz.answered"
            @click="answerQuiz(oi)"
          >
            <i>{{ ['A', 'B', 'C', 'D'][oi] }}</i>
            <span>{{ opt }}</span>
          </button>
        </div>
        <div v-if="state.quiz.answered" class="tq-feedback" :class="state.quiz.picked === quizQuestion.answer ? 'good' : 'bad'">
          <b>{{ state.quiz.picked === quizQuestion.answer ? '✓ 答对了' : '✗ 答错了' }}</b>
          <p>{{ quizQuestion.tip }}</p>
          <button class="btn accent" style="width:100%;" @click="quizNext">
            {{ state.quiz.index + 1 < state.quiz.questions.length ? '下一题 →' : (quizIsInterview ? '结算这次面试 →' : '结算这次家教工资 →') }}
          </button>
        </div>
      </div>

      <div v-if="!state.quiz" class="event-head">
        <span>{{ currentEvent ? eventCategory(currentEvent) : '校园事件' }}</span>
        <em>本月事件 {{ Math.min(state.queue.length, state.currentIndex + 1) }} / {{ state.queue.length }} · 剩余 {{ Math.max(0, state.queue.length - state.currentIndex - 1) }} 个</em>
      </div>
      <div v-if="!state.quiz && currentEvent" :key="currentEvent.id + '-' + state.currentIndex" class="event-card hoi" :class="[eventToneClass, { 'flavor-card': currentEvent.flavor }]">
        <div class="ec-ribbon">
          <span>{{ eventCategory(currentEvent) }} · {{ monthInfo.label }}<b v-if="eventMark(currentEvent)" class="ec-mark">{{ eventMark(currentEvent) }}</b></span>
          <em>事件 {{ state.currentIndex + 1 }} / {{ state.queue.length }}</em>
        </div>
        <span class="ec-emoji">{{ eventEmoji(currentEvent) }}</span>
        <div class="ec-title">{{ currentEvent.title }}</div>
        <div class="ec-text">{{ currentEvent.text }}</div>

        <div v-if="state.resultNote" class="ec-result" :class="eventResultTone">
          <div class="ec-result-head">
            <span>✓ 选择已生效</span>
            <em>{{ lastChoice }}</em>
          </div>
          <div class="ec-note">{{ state.resultNote }}</div>
          <div v-if="pendingChips.length" class="ec-chips">
            <span v-for="chip in pendingChips" :key="chip.k" class="delta-chip" :class="chip.tone">
              {{ chip.icon }} {{ chip.label }} {{ chip.text || ((chip.value > 0 ? '+' : '') + chip.value) }}
            </span>
          </div>
          <div class="ec-progress-hint">
            {{ state.currentIndex + 1 < state.queue.length ? '本月还有 ' + (state.queue.length - state.currentIndex - 1) + ' 个事件' : '本月事件已全部完成，去看看这个月的账单' }}
          </div>
          <button class="btn accent ec-next-btn" @click="nextEvent">继续 →</button>
        </div>
        <div v-else class="ec-choices">
          <button v-for="(c, i) in currentEvent.choices" :key="i" class="ec-choice" :class="{ unaffordable: !choiceAffordable(c), blocked: choiceBlocked(c) }" @click="choose(i)">
            <span class="ec-no">{{ ['A', 'B', 'C', 'D', 'E'][i] || (i + 1) }}</span>
            <span class="ec-body">
              <span class="ec-t">{{ c.t }}</span>
              <span v-if="c.interview" class="ec-interview-tag">💼 专业面 · {{ majorName }}</span>
              <span v-if="choiceHint(c)" class="ec-hint">{{ choiceHint(c) }}</span>
            </span>
            <span class="ec-go">›</span>
          </button>
        </div>
      </div>
      <div v-else-if="!state.quiz" class="event-card">
        <div class="ec-title">事件加载失败</div>
        <div class="ec-text">这一页好像被海风吹走了。</div>
        <button class="btn accent" style="width:100%;margin-top:12px;" @click="nextEvent">跳过</button>
      </div>

      <div class="detail-attrs">
        <div v-for="a in DETAIL_ATTRS" :key="a.k" class="da-row">
          <span class="da-ico">{{ a.e }}</span>
          <span class="da-name">{{ a.n }}</span>
          <span class="da-track">
            <i :style="{ width: state.attrs[a.k] + '%', background: a.c }"></i>
            <span
              v-for="t in (ATTR_THRESHOLDS[a.k] || [])"
              :key="t"
              class="da-tick"
              :style="{ left: t + '%' }"
              :title="a.n + ' ' + t + ' 阈值'"
            ></span>
          </span>
          <b :style="{ color: a.c }">{{ state.attrs[a.k] }}</b>
          <small class="da-note" :style="{ color: a.c }">
            {{ attrNote(a.k, state.attrs[a.k]) }}
            <em
              v-if="monthDiffOf(a.k)"
              class="da-diff"
              :class="(a.k === 'anxiety' ? monthDiffOf(a.k) < 0 : monthDiffOf(a.k) > 0) ? 'up' : 'down'"
            >本月 {{ monthDiffOf(a.k) > 0 ? '+' : '' }}{{ monthDiffOf(a.k) }}</em>
          </small>
        </div>
      </div>
      <div class="money-line">
        <span class="ml-label">💰 生活费 {{ state.money }}</span>
        <span class="ml-track">
          <i :style="{ width: moneyRatio + '%' }"></i>
          <b v-for="t in [300, 800, 1500, 2500]" :key="t" :style="{ left: t / 30 + '%' }" :title="'生活费 ' + t + ' 阈值'"></b>
        </span>
        <span class="ml-note">{{ statNote('money', state.money) }}</span>
      </div>
      <div v-if="statusBadges.length" class="status-row">
        <span v-for="s in statusBadges" :key="s.label" class="status-badge" :class="s.tone">{{ s.label }}</span>
      </div>
      <div class="route-tip">{{ routeTip }}</div>

      <div class="detail-toolbar">
        <button class="btn ghost" @click="manualSave">存档</button>
        <button class="btn ghost" @click="openBook('play')">结局册</button>
        <button class="btn ghost" @click="showTravel = true">旅行图鉴</button>
        <button class="btn ghost" @click="openGuide('attrs')">导览</button>
        <button class="btn ghost" @click="showModifier = true">修改器</button>
        <button class="btn ghost" @click="showRestart = true">重开</button>
        <button class="btn ghost" @click="emit('back')">{{ backLabel }}</button>
      </div>
    </template>

    <!-- 月结 -->
    <template v-else-if="phase === 'month'">
      <div class="month-top">
        <div>
          <span class="mt-kicker">{{ stageCfg.label }} · {{ monthInfo.label }} · 本月 {{ monthLog.length }} 个选择</span>
          <b class="mt-title">{{ monthInfo.hint }}</b>
        </div>
        <span class="mt-count">第 {{ monthInfo.absMonth }} / {{ totalMonthCount }} 月 · 距毕业 {{ monthsLeft }} 月</span>
      </div>
      <div class="detail-progress"><i :style="{ width: progress + '%' }"></i></div>

      <div class="month-summary">
        <div class="ms-hero">
          <span class="ms-kicker">{{ stageCfg.label }} · {{ monthInfo.label }} · 距毕业 {{ monthsLeft }} 个月</span>
          <h3>{{ monthInfo.isVacation ? '假期结束' : '这个月过完了' }}</h3>
          <p>{{ monthLog.length }} 个选择 · {{ currentLedger ? currentLedger.emoji + ' ' + currentLedger.title : '本月账单' }}</p>
          <div class="ms-hero-bar">
            <span>本月净变化</span>
            <b :class="monthNet >= 0 ? 'up' : 'down'">{{ monthNet >= 0 ? '+' : '' }}{{ monthNet }} 元</b>
          </div>
        </div>

        <div v-if="currentLedger" class="ms-ledger">
          <div><span>家庭生活费</span><b class="up">+{{ currentLedger.allowance }}</b></div>
          <div v-if="currentLedger.startup"><span>开学启动金</span><b class="up">+{{ currentLedger.startup }}</b></div>
          <div v-if="currentLedger.loanIn"><span>助学贷款</span><b class="up">+{{ currentLedger.loanIn }}</b></div>
          <div v-if="currentLedger.tuition"><span>学费（贷款代扣）</span><b class="down">-{{ currentLedger.tuition }}</b></div>
          <div v-if="currentLedger.dorm"><span>住宿费</span><b class="down">-{{ currentLedger.dorm }}</b></div>
          <div><span>固定开销（水电/话费/交通）</span><b class="down">-{{ currentLedger.fixed }}</b></div>
          <div v-if="currentLedger.spend"><span>{{ currentLedger.title }}</span><b class="down">-{{ currentLedger.spend }}</b></div>
          <div v-if="currentLedger.income"><span>兼职收入</span><b class="up">+{{ currentLedger.income }}</b></div>
          <div v-if="monthEventMoney"><span>事件收支</span><b :class="monthEventMoney >= 0 ? 'up' : 'down'">{{ monthEventMoney >= 0 ? '+' : '' }}{{ monthEventMoney }}</b></div>
          <div class="net">
            <span>本月净变化</span>
            <b :class="monthNet >= 0 ? 'up' : 'down'">{{ monthNet >= 0 ? '+' : '' }}{{ monthNet }}</b>
          </div>
        </div>

        <div v-if="currentLedger" class="ms-bars">
          <div class="ms-bar-row">
            <span>收入 {{ monthIncome }}</span>
            <div class="ms-bar"><i class="income" :style="{ width: monthIncomeRatio + '%' }"></i></div>
            <span>支出 {{ monthExpense }}</span>
          </div>
        </div>

        <div class="ms-cash">存款 <b>¥{{ state.money }}</b> <span>· {{ statNote('money', state.money) }}</span></div>

        <div class="ms-delta">
          <span v-for="a in monthDelta" :key="a.k" class="delta-chip" :class="(a.k === 'anxiety' ? a.diff < 0 : a.diff > 0) ? 'up' : 'down'">
            {{ a.e }} {{ a.n }} {{ a.diff > 0 ? '+' : '' }}{{ a.diff }}
          </span>
          <span v-if="!monthDelta.length" class="delta-chip">本月属性没有变化</span>
        </div>

        <div class="ms-log">
          <div v-for="(l, i) in monthLog" :key="i" class="ms-log-item">
            <b>{{ l.title }}</b>
            <span>{{ l.choice }}</span>
            <small>{{ l.note }}</small>
          </div>
        </div>

        <div class="ms-next">
          <span>{{ nextMonthInfo.end ? '接下来' : '下个月' }}</span>
          <b>{{ nextMonthInfo.label }}</b>
          <em v-if="!nextMonthInfo.end">家庭生活费 +{{ nextAllowance }} · 固定开销 -{{ nextFixed }}</em>
          <em v-else>毕业去向与四年账单</em>
        </div>

        <div v-if="moneySettleHint" class="ms-settle" :class="moneySettleHint.tone">{{ moneySettleHint.text }}</div>

        <div v-if="anxietyWarning" class="review-warning">{{ anxietyWarning }}</div>
        <button class="btn accent" style="width:100%;margin-top:14px;" @click="finishMonth">{{ nextMonthLabel }} →</button>
      </div>

      <div class="detail-toolbar">
        <button class="btn ghost" @click="manualSave">存档</button>
        <button class="btn ghost" @click="openBook('month')">结局册</button>
        <button class="btn ghost" @click="openGuide('attrs')">导览</button>
        <button class="btn ghost" @click="showModifier = true">修改器</button>
      </div>
    </template>

    <!-- 学期小结 -->
    <template v-else-if="phase === 'review'">
      <div class="review-hero tone-review">
        <div class="rh-emoji">🗓️</div>
        <div class="rh-title">{{ stageCfg.label }}结束</div>
        <div class="rh-sub">这一学期，你做了 {{ semesterLog.length }} 个选择，过了 {{ semesterLedger.length }} 个月。</div>
        <div class="rh-line">
          <span>💵 本学期净变化 <b :class="semesterNet >= 0 ? 'up' : 'down'">{{ semesterNet >= 0 ? '+' : '' }}{{ semesterNet }} 元</b></span>
          <span>🚗 {{ licenseLabel }}</span>
        </div>
        <div class="rh-line">
          <span>🧮 综测 <b>{{ state.comprehensive }}</b></span>
          <span>🕒 本学年志愿 <b>{{ state.lastVolunteer }}</b> / 20 小时</span>
        </div>
      </div>
      <div v-if="state.termExam" class="exam-card" :class="'tone-' + state.termExam.tone">
        <div class="exam-top">
          <div>
            <span>本学期期末成绩</span>
            <b>{{ state.termExam.score }}</b>
            <em>{{ state.termExam.rank }}</em>
          </div>
          <div class="exam-formula">学业 72% + 体力 14% + 心态 14%</div>
        </div>
        <p>{{ state.termExam.note }}</p>
        <div class="exam-meta">
          <span>综测 {{ state.comprehensive }}</span>
          <span>志愿 {{ state.lastVolunteer }} h</span>
          <span>评优线：三等 65 / 60 · 二等 75 / 70 · 一等 85 / 80</span>
        </div>
      </div>
      <div v-if="compB" class="comp-panel">
        <div class="cp-head">
          <b>🧮 综测构成</b>
          <span>本学期 {{ state.comprehensive }} 分</span>
        </div>
        <div class="cp-rows">
          <div v-for="row in compRows" :key="row.k" class="cp-row">
            <span class="cp-label">{{ row.label }}</span>
            <span class="cp-bar"><i :style="{ width: Math.min(100, row.value / row.max * 100) + '%' }"></i></span>
            <b class="cp-value">{{ row.value }}<small>/{{ row.max }}</small></b>
          </div>
        </div>
        <div class="cp-extra">
          <span>📖 期末 {{ compB.exam }} 分</span>
          <span>🕒 志愿 {{ compB.hours }} h</span>
          <span v-if="compB.bonusParts.length">＋ {{ compB.bonusParts.join(' / ') }}</span>
          <span v-if="compB.penaltyParts.length" class="down">{{ compB.penaltyParts.join(' / ') }}</span>
        </div>
        <p v-if="compB.penalty" class="cp-penalty">总扣分 -{{ compB.penalty }}：{{ compB.penaltyParts.join('；') }}</p>
        <p>综测 = 本学期表现 80% + 以往积累 20%。智育看期末成绩，德育看志愿与服务，体育看体力，美育劳动看社交和宿舍氛围。</p>
      </div>
      <div class="review-scholarship" :class="{ none: !state.termScholarship }">
        <template v-if="state.termScholarship">
          🏅 本学期 {{ state.termScholarship.name }} · +{{ state.termScholarship.amount }} 元已入账
        </template>
        <template v-else>本学期未达到优秀学生奖学金线（期末 {{ state.termExam?.score ?? '—' }} / 综测 {{ state.comprehensive }}；三等线 65 / 60）</template>
      </div>
      <div v-if="state.yearScholarship" class="review-scholarship year">
        🏆 本学年 {{ state.yearScholarship.name }} · +{{ state.yearScholarship.amount }} 元已入账
      </div>
      <div v-else-if="state.stage % 2 === 0 && state.loan" class="review-scholarship none">
        本学年未获得国家奖学金 / 励志奖学金，国家助学金按困难认定另行发放。
      </div>
      <div v-if="semesterLedger.length" class="review-ledger">
        <div v-for="(l, i) in semesterLedger" :key="'sl' + i" class="rl-item">
          <span>{{ l.emoji }} {{ monthLabelOf(l.month, l.stage) }}</span>
          <b>{{ l.title }}</b>
          <em :class="l.net >= 0 ? 'up' : 'down'">{{ l.net >= 0 ? '+' : '' }}{{ l.net }}</em>
        </div>
      </div>
      <div class="review-list">
        <div v-for="(l, i) in semesterLog" :key="i" class="review-item">
          <b>{{ l.title }}</b>
          <span>{{ monthLabelOf(l.month, l.stage) }} · {{ l.choice }}</span>
          <small>{{ l.note }}</small>
        </div>
      </div>
      <div class="review-attrs">
        <span>💰 生活费 {{ state.money }}</span>
        <span>🔬 {{ state.research }}</span>
        <span v-for="a in DETAIL_ATTRS" :key="a.k">{{ a.e }} {{ state.attrs[a.k] }}</span>
      </div>
      <div v-if="anxietyWarning" class="review-warning">{{ anxietyWarning }}</div>
      <div v-if="state.restNote" class="review-warning rest">{{ state.restNote }}</div>
      <button class="btn accent" style="width:100%;margin-top:14px;" @click="finishSemester">
        {{ state.stage >= totalStages ? '毕业结算' : '进入下一学期' }}
      </button>
      <div class="detail-toolbar">
        <button class="btn ghost" @click="manualSave">存档</button>
        <button class="btn ghost" @click="openBook('review')">结局册</button>
        <button class="btn ghost" @click="openGuide('ending')">导览</button>
        <button class="btn ghost" @click="showModifier = true">修改器</button>
      </div>
    </template>

    <!-- 结局 -->
    <template v-else-if="phase === 'ending' || phase === 'extendEnding'">
      <div class="ending-hero ending-hero-xl" :class="'tone-' + endingData.group">
        <div class="eh-top">
          <span class="eh-label">{{ phase === 'extendEnding' ? '延长路线结局' : endingData.group === 'bad' ? '错误结局' : '毕业结局' }}</span>
          <span class="eh-badge">{{ endingBadge }}</span>
        </div>
        <div class="eh-emoji">{{ endingData.emoji }}</div>
        <div class="eh-title">{{ endingData.title }}</div>
        <div class="eh-desc">{{ endingData.desc }}</div>
        <div class="eh-meta">
          <span>{{ major.name }}</span>
          <span>{{ year.label }}</span>
          <span>💰 {{ state.money }} 元结余</span>
          <span>🔬 {{ state.research }} 科研</span>
          <span>🏆 {{ totalUnlocked }} / {{ TOTAL_ENDINGS }} 结局</span>
        </div>
        <div v-if="endingKeywords.length" class="eh-keywords">
          <span v-for="k in endingKeywords" :key="k">{{ k }}</span>
        </div>
      </div>
      <div class="ai-summary">
        <div class="ai-summary-head">
          <span class="ai-dot"></span>
          <b>AI 总结</b>
          <em>基于你这四年的选择生成</em>
        </div>
        <p>{{ endingData.ai || endingData.desc }}</p>
        <div class="ai-summary-foot">不是评分，是一段只属于你的复盘。</div>
      </div>
      <div v-if="endingData.group === 'bad'" class="detail-foot">故事停在了{{ stageCfg.label }}。这不是毕业，是你在大学里踩的一个坑，结局册已经记下了。</div>

      <div v-if="phase === 'ending' && endingData.group !== 'bad'" class="ending-panel career-panel">
        <div class="ep-head">
          <div><b>💼 毕业去向</b><span>按路线、专业、学业、技能、实习与四六级综合估算</span></div>
          <span class="ep-tag" :style="{ color: careerOutcome.tier.color }">{{ careerOutcome.tier.label }}</span>
        </div>
        <div class="career-grid">
          <div><span>路线</span><b>{{ routeText }}</b><small>{{ state.route ? '分流时选定的方向' : '按四年选择推断' }}</small></div>
          <div><span>去向</span><b>{{ careerOutcome.path }}</b><small>{{ careerOutcome.city }}</small></div>
          <div><span>起薪</span><b>¥{{ careerOutcome.salary }}</b><small>税前月薪 · {{ careerOutcome.company }}</small></div>
          <div><span>四六级</span><b>{{ cetText }}</b><small>{{ cetLockText || '425 分通过' }}</small></div>
        </div>
        <p class="career-desc">{{ careerOutcome.desc }}</p>
        <div class="career-note">{{ careerOutcome.tier.note }} 参考：青岛大学本科毕业生平均起薪约 6007 元/月，榜单只看你这一局。</div>
      </div>

      <div v-if="phase === 'ending' && endingData.group !== 'bad'" class="ending-panel grad-photo-panel">
        <div class="ep-head">
          <div><b>📸 毕业照那天</b><span>谁陪你把这天过完</span></div>
          <span class="ep-tag">{{ graduatingPhotoTag }}</span>
        </div>
        <p class="gp-lead">{{ graduationPhotoLead }}</p>
        <div class="gp-people">
          <div v-for="p in graduationCompanions" :key="p.label" class="gp-person">
            <span class="gp-emoji">{{ p.emoji }}</span>
            <div><b>{{ p.label }}</b><p>{{ p.text }}</p></div>
          </div>
        </div>
      </div>

      <div v-if="travelDoneCount" class="ending-panel travel-collect-panel">
        <div class="ep-head">
          <div><b>🗺️ 青岛旅行图鉴</b><span>去了 {{ travelDoneCount }} / {{ TRAVEL_SPOTS.length }} 个地方</span></div>
          <span class="ep-tag">{{ travelPercent }}%</span>
        </div>
        <div class="travel-bar"><i :style="{ width: travelPercent + '%' }"></i></div>
        <p class="travel-collect-note">同一地点可以反复去，但图鉴只收录第一次。集齐 {{ TRAVEL_SPOTS.length }} 个地点，会触发一张只属于这一局的青岛地图结局。</p>
        <button class="btn ghost" style="width:100%;" @click="showTravel = true">翻开旅行图鉴</button>
      </div>

      <div class="ending-panel">
        <div class="ep-head">
          <div><b>🧭 四年侧写</b><span>属性雷达 · 0–100</span></div>
          <span class="ep-tag">{{ endingReadout.length }} 项数据</span>
        </div>
        <div class="radar-wrap">
          <svg class="radar-svg" viewBox="0 0 240 238" role="img" aria-label="学业、社交、体力、心态、技能、阅历、科研七维雷达图">
            <polygon v-for="r in radarRings" :key="'r' + r.r" :points="r.points" class="radar-ring" />
            <line v-for="(p, i) in radarAxes" :key="'a' + i" x1="120" y1="116" :x2="p[0]" :y2="p[1]" class="radar-axis" />
            <polygon :points="radarPolygon" class="radar-value" />
            <circle v-for="(p, i) in radarDots" :key="'d' + i" :cx="p.x" :cy="p.y" r="2.6" class="radar-dot" />
            <text v-for="l in radarLabels" :key="l.k" :x="l.x" :y="l.y" :text-anchor="l.anchor" class="radar-label">{{ l.n }}</text>
          </svg>
          <div class="radar-note">
            <b>这张图不是成绩单。</b>
            <span>它只是把你在青大的四年，折成七个角。</span>
          </div>
        </div>
        <div class="ending-readout">
          <div
            v-for="a in endingReadout"
            :key="a.k"
            class="er-item"
            :class="{ warn: (a.k === 'anxiety' && a.value >= 60) || (a.k === 'money' && a.value < 300) }"
          >
            <span class="er-ico">{{ a.icon || a.e }}</span>
            <b>{{ a.value }}</b>
            <em>{{ a.name }}</em>
            <small>{{ a.note }}</small>
          </div>
        </div>
      </div>

      <div v-if="lifetimeMonths" class="ending-panel money-panel">
        <div class="ep-head">
          <div><b>💰 四年账单</b><span>生活费、预算，和那些突然的支出</span></div>
          <span class="ep-tag">{{ lifetimeMonths }} 个月</span>
        </div>
        <div class="mp-grid">
          <div><span>家庭生活费</span><b class="up">+{{ lifetimeFamily }}</b><small>生活费、开学启动金与兼职</small></div>
          <div v-if="lifetimeLoanIn"><span>助学贷款</span><b class="up">+{{ lifetimeLoanIn }}</b><small>每年 16000，先扣学费住宿</small></div>
          <div v-if="lifetimeScholarship"><span>奖学金</span><b class="up">+{{ lifetimeScholarship }}</b><small>学期优秀奖学金 + 学年评优</small></div>
          <div><span>学费 + 住宿 + 预算</span><b class="down">-{{ lifetimeSpend }}</b><small>吃饭、社交、练车、住宿</small></div>
          <div><span>事件收支</span><b :class="lifetimeEventNet >= 0 ? 'up' : 'down'">{{ lifetimeEventNet >= 0 ? '+' : '' }}{{ lifetimeEventNet }}</b><small>选择带来的额外进出</small></div>
          <div><span>毕业结余</span><b>¥{{ state.money }}</b><small>{{ statNote('money', state.money) }}</small></div>
          <div v-if="state.loanDebt"><span>助学贷款待还</span><b class="down">-{{ state.loanDebt }}</b><small>毕业时本金，工作后慢慢还</small></div>
          <div v-if="!state.loan"><span>家庭承担学费</span><b>{{ familyTuition }}</b><small>每年 {{ ECONOMY.tuition }}，未计入每月现金</small></div>
        </div>
        <div class="mp-foot">
          <span>🚗 {{ licenseLabel }}</span>
          <span v-if="toughestMonth">📉 最紧的一个月：{{ stageLabelOf(toughestMonth.stage) }} · {{ monthLabelOf(toughestMonth.month, toughestMonth.stage) }} {{ toughestMonth.monthNet >= 0 ? '+' : '' }}{{ toughestMonth.monthNet }} 元</span>
        </div>
      </div>

      <div class="ending-panel ending-story">
        <div class="ep-head">
          <div><b>📖 写在离校前</b><span>你的四年，不止一个数字</span></div>
        </div>
        <p v-for="(p, i) in endingEpilogue" :key="'p' + i" :class="{ lead: i === 0 }">{{ p }}</p>
        <div v-if="state.modUsed" class="mod-warning">⚙️ 本局使用过修改器，成绩不会进入排行榜，但仍会收进你的结局册。</div>
      </div>

      <div v-if="eggTitles.length" class="ending-eggs">
        <div class="ee-title">本轮彩蛋称号</div>
        <div class="ee-list">
          <span v-for="e in eggTitles" :key="e.flag">{{ e.emoji }} {{ e.title }}</span>
        </div>
      </div>
      <div v-if="acAftermath" class="ac-aftermath">
        <b>{{ acAftermath.emoji }} {{ acAftermath.title }}</b>
        <p>{{ acAftermath.text }}</p>
      </div>
      <div v-if="gradState.active" class="grad-summary" :class="{ risk: gradState.risk }">
        <b>{{ graduationView.emoji }} {{ graduationView.title }}</b>
        <p>{{ graduationView.desc }}</p>
      </div>
      <div v-if="phase === 'extendEnding' && state.extendedLog.length" class="ending-panel">
        <div class="ep-head">
          <div><b>🎓 延长路线回顾</b><span>{{ extendData ? extendData.title : '本校读研 / 读博' }}</span></div>
        </div>
        <div class="review-list">
          <div v-for="(l, i) in state.extendedLog" :key="'el' + i" class="review-item">
            <b>{{ l.title }}</b>
            <span>{{ l.choice }}</span>
            <small>{{ l.note }}</small>
          </div>
        </div>
      </div>

      <div v-if="canExtend && phase === 'ending'" class="extend-invite">
        <div class="ei-head"><b>🎓 这条路还没走完</b><span>可以继续，也可以就此收下</span></div>
        <p>上面的结局已经收进图鉴。你可以带着它离开，也可以进入{{ extendRoute === 'phd' ? '博一' : '研一' }}，把时间线再往后推三年；每一年都可以选择继续或就此结局。</p>
        <button class="btn accent" @click="startExtended">继续走：{{ extendRoute === 'phd' ? '本校读博' : '本校读研' }}</button>
      </div>

      <div class="ending-actions">
        <button v-if="canHoldGraduation && !gradState.active" class="btn accent" @click="openGraduation">🎟️ 毕业典礼抽票</button>
        <button v-else-if="canHoldGraduation" class="btn" @click="openGraduation">🎟️ 毕业典礼回顾</button>
        <button v-if="feedbackReady" class="btn" @click="openFeedback">💡 提建议</button>
        <button class="btn" @click="shareEnding">分享结局</button>
        <button class="btn ghost" @click="openBook('ending')">结局册</button>
        <button class="btn ghost" @click="openGuide('graduation')">导览</button>
        <button class="btn ghost" @click="showModifier = true">修改器</button>
        <button class="btn ghost" @click="restart">再玩一次</button>
        <button class="btn ghost" @click="emit('back')">{{ backLabel }}</button>
      </div>
      <div class="detail-foot">已解锁 {{ totalUnlocked }} / {{ TOTAL_ENDINGS }} 个结局</div>
    </template>

    <!-- 毕业典礼抽票 -->
    <template v-else-if="phase === 'graduation'">
      <div class="grad-hero tone-grad">
        <div class="gh-emoji">{{ graduationView.emoji }}</div>
        <div class="gh-label">毕业典礼</div>
        <div class="gh-title">{{ graduationView.title }}</div>
        <div class="gh-desc">{{ graduationView.desc }}</div>
      </div>

      <div v-if="gradState.stage === 'draw'" class="grad-card">
        <p>体育馆座位有限，抽签中签概率固定为 <b>1/3</b>。中签可以自己看、送朋友或卖票；没中签可以买票、找朋友带，或回宿舍看直播。</p>
        <p class="muted">你现在的社交是 <b>{{ state.attrs.social }}</b>：买票遇到假票的概率约 {{ gradBuyRisk }}%，卖票被挂校园墙的概率约 {{ gradSellRisk }}%。</p>
        <button class="btn accent" style="width:100%;" @click="drawGraduationTicket">开始抽签</button>
      </div>

      <div v-else-if="gradState.stage === 'won'" class="grad-card">
        <p>🎉 你中签了。票在你手里，怎么处理都行。</p>
        <div class="grad-actions">
          <button class="btn accent" @click="gradAttend">自己入场</button>
          <button class="btn" @click="gradGift">送给朋友</button>
          <button class="btn ghost" @click="gradSell">卖票（约 {{ gradTicketPrice }} 元）</button>
        </div>
        <p class="muted">卖票的钱和社交有关；社交低于 60 时，被挂上校园墙的概率约 {{ gradSellRisk }}%。</p>
      </div>

      <div v-else-if="gradState.stage === 'lost'" class="grad-card">
        <p>😮‍💨 没中签。1/3 的概率这次没有落在你头上，但毕业典礼还有别的进场方式。</p>
        <div class="grad-actions">
          <button class="btn accent" @click="gradBuy">花 200 元买票（假票风险 {{ gradBuyRisk }}%）</button>
          <button class="btn" @click="gradFriend">找朋友带（需社交 60）</button>
          <button class="btn ghost" @click="gradLive">回宿舍看直播</button>
        </div>
        <p class="muted">买票和卖票都可能出小状况，但不会影响你的毕业去向，也不会出现错误结局。</p>
      </div>

      <div v-else class="grad-card">
        <div class="grad-result" :class="{ risk: gradState.risk }">
          <b>{{ gradState.risk ? '😅' : '🎓' }} {{ gradState.title }}</b>
          <p>{{ gradState.detail }}</p>
        </div>
        <div class="grad-actions">
          <button class="btn accent" @click="leaveGraduation">回到结局页</button>
        </div>
        <p class="muted">毕业典礼只是尾声，不会改变已经结算的毕业去向。</p>
      </div>
      <div class="detail-foot">🎟️ 抽签 1/3 · 买票 200 元 · 卖票 300–600 元 · 社交影响假票与校园墙风险</div>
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
      <div v-if="Number(state.year) === 2021" class="detail-foot">❄️ 2025 年 9 月，青大 7566 台空调装进宿舍；2021 级已经毕业，留校读研的同学替大家吹上了。</div>
    </template>

    <!-- 延长路线 · 年度小结：继续或就此结局 -->
    <template v-else-if="phase === 'extendBreak'">
      <div class="extend-hero">
        <div class="eh-emoji">🗓️</div>
        <div class="eh-label">延长路线 · 阶段小结</div>
        <div class="eh-title">{{ extendData ? extendData.stages[state.extendedStage - 1].title : '这一站' }}结束</div>
        <div class="eh-desc">
          你已经走完 {{ state.extendedStage }} / {{ extendData ? extendData.stages.length : 3 }} 个阶段。
          可以继续下一站，也可以就此收下这一段人生；两条路都会被结局册记住。
        </div>
      </div>
      <div v-if="state.extendedLog.length" class="review-list">
        <div class="review-item">
          <b>{{ state.extendedLog[state.extendedLog.length - 1].title }}</b>
          <span>{{ state.extendedLog[state.extendedLog.length - 1].choice }}</span>
          <small>{{ state.extendedLog[state.extendedLog.length - 1].note }}</small>
        </div>
      </div>
      <div class="review-attrs">
        <span>💰 生活费 {{ state.money }}</span>
        <span>🔬 科研 {{ state.research }}</span>
        <span v-for="a in DETAIL_ATTRS" :key="a.k">{{ a.e }} {{ state.attrs[a.k] }}</span>
      </div>
      <div class="extend-break-actions">
        <button v-if="extendData && extendData.stages[state.extendedStage]" class="btn accent" @click="continueExtended">
          继续：{{ extendData.stages[state.extendedStage].title }}
        </button>
        <button class="btn ghost" @click="settleExtendedEarly">就此结局 · 收下这一段</button>
      </div>
      <div class="detail-foot">提前收束会进入「{{ state.extendedRoute === 'phd' ? '博士之外' : '研途折返' }}」结局，不会抹掉已经完成的阶段。</div>
    </template>

    <!-- 结局册 -->
    <template v-else-if="phase === 'book'">
      <div class="book-hero">
        <div class="book-hero-mark">📖</div>
        <div class="book-hero-main">
          <b>结局册</b>
          <p>每一个结局，都是你在青大可能走成的一种人生。没解锁的卡背里，也藏着一条你还没走过的路。</p>
          <div class="book-progress"><i :style="{ width: Math.min(100, totalUnlocked / TOTAL_ENDINGS * 100) + '%' }"></i></div>
          <span class="book-progress-text">{{ totalUnlocked }} / {{ TOTAL_ENDINGS }} 个结局 · 目击 {{ (meta.legends || []).length }} / {{ DETAIL_LEGENDS.length }} 条校园传说</span>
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
          {{ g.label }} <em>{{ g.count }}</em>
        </button>
      </div>
      <div v-if="bookGroup === 'legend'" class="book-grid">
        <div
          v-for="(l, i) in DETAIL_LEGENDS"
          :key="l.id"
          class="book-item"
          :class="{ got: (meta.legends || []).includes(l.id) }"
        >
          <div class="bi-top"><span class="bi-index">NO.{{ String(i + 1).padStart(2, '0') }}</span><span class="bi-group">校园传说</span></div>
          <div class="bi-head">
            <span class="bi-emoji">{{ (meta.legends || []).includes(l.id) ? l.emoji : '❓' }}</span>
            <b>{{ (meta.legends || []).includes(l.id) ? l.title : '未目击' }}</b>
          </div>
          <p v-if="(meta.legends || []).includes(l.id)">{{ l.desc }}</p>
          <p v-else class="bi-hint">{{ hintsUnlocked ? l.hint : '继续游玩解锁（12 个结局后显示线索）' }}</p>
          <div class="bi-foot">{{ (meta.legends || []).includes(l.id) ? '已收录' : '尚未目击' }}</div>
        </div>
      </div>
      <div v-else class="book-grid">
        <div
          v-for="(e, i) in bookList"
          :key="e.id"
          class="book-item"
          :class="{ got: meta.endings.includes(e.id) }"
        >
          <div class="bi-top"><span class="bi-index">NO.{{ String(i + 1).padStart(2, '0') }}</span><span class="bi-group">{{ (bookTabs.find((g) => g.id === e.group) || {}).label || '结局' }}</span></div>
          <div class="bi-head">
            <span class="bi-emoji">{{ meta.endings.includes(e.id) ? e.emoji : '🔒' }}</span>
            <b>{{ meta.endings.includes(e.id) ? e.title : '未解锁' }}</b>
          </div>
          <p v-if="meta.endings.includes(e.id)">{{ e.desc }}</p>
          <p v-else class="bi-hint">{{ hintsUnlocked ? e.hint : '继续游玩解锁（12 个结局后显示提示）' }}</p>
          <div class="bi-foot">{{ meta.endings.includes(e.id) ? '已收录' : '还差一次选择' }}</div>
        </div>
      </div>
      <div class="book-note">
        <b>收集提示</b>
        <span>结局按毕业去向 / 校园彩蛋 / 错误结局 / 延长路线 / 校园传说分组；修改器累计 6 个解锁，20 个解锁普通结局，30 个解锁全部结局。</span>
        <span>「校园传说」按目击事件收录，不要求走到毕业。</span>
      </div>
    </template>

    <!-- 玩法导览 -->
    <div v-if="showGuide" class="overlay" @click.self="showGuide = false">
      <div class="guide-card">
        <div class="guide-head">
          <div>
            <b>青大模拟器导览</b>
            <span>规则、数值范围、结局条件与毕业典礼，都在这里</span>
          </div>
          <button class="btn ghost" @click="showGuide = false">关闭</button>
        </div>
        <div class="guide-tabs">
          <button
            v-for="t in GUIDE_TABS"
            :key="t.id"
            class="guide-tab"
            :class="{ active: guideTab === t.id }"
            @click="guideTab = t.id"
          >
            {{ t.icon }} {{ t.label }}
          </button>
        </div>
        <div class="guide-body">
          <template v-if="guideTab === 'intro'">
            <div v-for="g in DETAIL_GUIDE_INTRO" :key="g.title" class="guide-block">
              <b>{{ g.icon }} {{ g.title }}</b>
              <p>{{ g.text }}</p>
            </div>
          </template>

          <template v-else-if="guideTab === 'attrs'">
            <div class="guide-block">
              <b>📊 数值怎么用</b>
              <p>七项属性范围都是 0–100，开局约 40–50 并按专业加成；科研 0–100，生活费起始 1500 且不为负。选择后马上结算，左上角会显示变化。</p>
            </div>
            <div v-for="a in DETAIL_ATTR_GUIDE.concat(DETAIL_STAT_GUIDE)" :key="a.k" class="guide-block guide-attr">
              <div class="ga-head">
                <b>{{ a.icon }} {{ a.name }}</b>
                <span>{{ a.range }}</span>
                <em>当前 {{ guideValue(a.k) }}</em>
              </div>
              <p class="ga-role">{{ a.role }}</p>
              <p>{{ a.desc }}</p>
              <ul>
                <li v-for="(x, i) in a.effects" :key="i">{{ x }}</li>
              </ul>
            </div>
          </template>

          <template v-else-if="guideTab === 'ending'">
            <div v-for="g in DETAIL_ENDING_GUIDE" :key="g.title" class="guide-block">
              <b>{{ g.title }}</b>
              <p>{{ g.text }}</p>
            </div>
          </template>

          <template v-else-if="guideTab === 'legend'">
            <div class="guide-block">
              <b>🚨 知道梗，就一眼知道该躲</b>
              <p>校园传说只在特定年级、专业、学期或天气出现。危险选项会提前结束本局并收进错误结局册，安全选项会留下称号。</p>
            </div>
            <div v-for="g in DETAIL_LEGEND_GUIDE" :key="g.title" class="guide-block">
              <b>{{ g.title }}</b>
              <p>{{ g.text }}</p>
            </div>
          </template>

          <template v-else>
            <div v-for="g in DETAIL_GRADUATION_GUIDE" :key="g.title" class="guide-block">
              <b>{{ g.title }}</b>
              <p>{{ g.text }}</p>
            </div>
            <div class="guide-block">
              <b>🎟️ 当前概率</b>
              <p>中签概率 1/3；买票假票风险 {{ gradBuyRisk }}%；卖票被挂校园墙风险 {{ gradSellRisk }}%；社交越高，两个风险越低。毕业典礼不会触发错误结局。</p>
            </div>
          </template>
        </div>
      </div>
    </div>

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
            <button @click="modMoney(500)">💰 生活费 +500</button>
            <button @click="modResearch(5)">🔬 科研 +5</button>
            <button @click="modLottery">🎰 刮中 5 万</button>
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
          <div class="mod-note">修改器只影响本机存档与结局册，不改动其他模式进度。</div>
        </template>
        <button class="btn" style="width:100%;margin-top:12px;" @click="showModifier = false">关闭</button>
      </div>
    </div>

    <!-- 性别提醒 -->
    <div v-if="showGenderTip" class="overlay" @click.self="showGenderTip = false">
      <div class="mod-card gender-modal">
        <div class="gm-emoji">🐭</div>
        <div class="mod-head"><b>女生路线</b></div>
        <p class="gm-text">女🐭🐭？意想不到的情况，没设计这个路线，怕影响上桌吃饭的随机事件，麻烦凑合着玩男的吧</p>
        <p class="gm-note">性别只写进存档，不会改变任何专业、事件、属性或结局。选女生也可以完整通关。</p>
        <div class="mod-row">
          <button class="btn ghost" @click="pickGender('male'); showGenderTip = false">还是选男生</button>
          <button class="btn accent" @click="showGenderTip = false">知道了，凑合玩</button>
        </div>
      </div>
    </div>

    <!-- 莱芜彩蛋 -->
    <div v-if="showLaiwu" class="overlay" @click.self="showLaiwu = false">
      <div class="mod-card laiwu-modal">
        <div class="gm-emoji">🗺️</div>
        <div class="mod-head"><b>莱芜</b></div>
        <p class="gm-text">其实，你早就是一个济南人了。</p>
        <p class="gm-note">2019 年莱芜并入济南。你填表时还是会先写“莱芜”，买高铁票时却习惯先买到济南。回家单程约 100 元，游戏里按莱芜算。</p>
        <div class="mod-row"><button class="btn accent" @click="showLaiwu = false">知道了</button></div>
      </div>
    </div>

    <!-- 旅行图鉴 -->
    <div v-if="showTravel" class="overlay" @click.self="showTravel = false">
      <div class="mod-card travel-modal">
        <div class="mod-head"><b>🗺️ 青岛旅行图鉴</b><span>{{ travelDoneCount }} / {{ TRAVEL_SPOTS.length }} · {{ travelPercent }}%</span></div>
        <p class="mod-note">每个存档独立收录。法定假日、暑假选择“留在青岛走走”，会从没去过的地方里抽 4 个；同一地点可以反复去，只收录第一次。</p>
        <div class="travel-bar"><i :style="{ width: travelPercent + '%' }"></i></div>
        <div class="travel-groups">
          <div v-for="g in travelGroupsView" :key="g.id" class="travel-group">
            <div class="tg-title"><b>{{ g.emoji }} {{ g.label }}</b><span>{{ g.done }} / {{ g.total }}</span></div>
            <div class="tg-grid">
              <div v-for="s in g.spots" :key="s.id" class="tg-card" :class="{ locked: !s.owned }">
                <b>{{ s.owned ? s.name : '？？？' }}</b>
                <span>{{ s.owned ? s.desc : '还没去过。去海边、老城、山里或夜市转转，也许下一个抽到的就是它。' }}</span>
                <em v-if="s.owned && s.cost">门票 / 车费 ¥{{ s.cost }}</em>
                <em v-else-if="!s.owned">未收录</em>
              </div>
            </div>
          </div>
        </div>
        <button class="btn ghost" style="width:100%;margin-top:10px;" @click="showTravel = false">合上图鉴</button>
      </div>
    </div>

    <!-- 旅行地点四选一 -->
    <div v-if="state.travelPick" class="overlay">
      <div class="mod-card travel-pick-modal">
        <div class="mod-head"><b>今天去哪儿？</b><span>四选一 · 去了就收录</span></div>
        <p class="mod-note">同一地点可以重复去，但图鉴只记录第一次。没去过的地方会优先出现。</p>
        <div class="tp-grid">
          <button
            v-for="s in travelPickSpots"
            :key="s.id"
            class="tp-card"
            :disabled="(Number(state.money) || 0) < (Number(s.cost) || 0)"
            @click="chooseTravelSpot(s.id)"
          >
            <b>{{ s.name }}</b>
            <span>{{ s.desc }}</span>
            <em>{{ s.cost ? '¥' + s.cost : '免费' }} · {{ travelGroupById(s.group)?.label || '青岛' }}</em>
          </button>
        </div>
        <button class="btn ghost" style="width:100%;margin-top:10px;" @click="cancelTravelPick">这次不去了</button>
      </div>
    </div>

    <!-- 四六级抢考位 -->
    <div v-if="state.cetPicker" class="overlay">
      <div class="mod-card cet-modal">
        <div class="mod-head"><b>{{ state.cetPicker.level === 'cet6' ? '六级' : '四级' }}抢考位</b><span>报名费 ¥{{ CET_FEE }}</span></div>
        <p class="mod-note">四级浮山好抢、金家岭难抢；六级反过来。你目前在 <b>{{ currentCampus }}</b>，跨校区要另付交通费。</p>
        <button v-for="o in cetCampusOptions" :key="o.campus" class="cet-campus" @click="pickCetCampus(o.campus)">
          <b>{{ o.campus }}</b>
          <span>预计成功率 {{ Math.round(o.rate * 100) }}% · {{ o.transport ? '跨校区交通 ¥' + o.transport : '就在本校区，无交通费' }}</span>
        </button>
        <button class="btn ghost" style="width:100%;margin-top:8px;" @click="cancelCetPicker">不报了，下次再说</button>
      </div>
    </div>

    <!-- 延长路线确认 -->
    <div v-if="showExtendConfirm" class="overlay" @click.self="showExtendConfirm = false">
      <div class="mod-card" style="max-width:360px;">
        <div class="mod-head"><b>继续走延长路线？</b></div>
        <p class="mod-note" style="margin-top:10px;">
          当前结局「{{ endingData.title }}」已经收进图鉴。继续会进入{{ extendRoute === 'phd' ? '博一' : '研一' }}，
          本科结局不会被覆盖，延长路线结局会单独收录。
        </p>
        <p class="mod-note">每一学年结束都可以选择继续或就此结局。</p>
        <div class="mod-row" style="margin-top:14px;">
          <button class="btn ghost" @click="showExtendConfirm = false">就此收下</button>
          <button class="btn accent" @click="confirmExtended">继续走</button>
        </div>
      </div>
    </div>

    <!-- 重开确认 -->
    <div v-if="showRestart" class="overlay" @click.self="showRestart = false">
      <div class="mod-card" style="max-width:340px;">
        <div class="mod-head"><b>重新开始这一局</b></div>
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
.detail-root {
  padding-bottom: calc(84px + env(safe-area-inset-bottom, 0px));
  overflow-x: clip;
  --primary: #1b66c9;
  --primary-dark: #144e9c;
  --primary-soft: #e8f0fb;
  --accent: #f59e0b;
  -webkit-tap-highlight-color: transparent;
}
.detail-root button { touch-action: manipulation; }
.detail-root .view-top { position: relative; }
.view-theme {
  position: absolute;
  top: 0;
  right: 0;
  width: 34px;
  height: 34px;
  padding: 0;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--card);
  color: var(--text);
  display: grid;
  place-items: center;
  font-size: 15px;
  line-height: 1;
  cursor: pointer;
  box-shadow: 0 2px 10px rgba(27, 102, 201, 0.08);
}
.view-theme:active { transform: scale(0.94); }
:global(body.dark .detail-root) {
  --primary: #5b9cf0;
  --primary-dark: #3b7fd4;
  --primary-soft: #1d2c44;
}
:global(html[data-theme="dark"] .detail-root) {
  --primary: #5b9cf0;
  --primary-dark: #3b7fd4;
  --primary-soft: #1d2c44;
}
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
.guide-cta { width: 100%; margin-top: 10px; padding: 12px 14px; border-radius: 12px; border: 1px dashed var(--primary); background: var(--primary-soft); color: var(--text); font-family: inherit; text-align: left; cursor: pointer; display: flex; flex-direction: column; gap: 3px; }
.guide-cta b { font-size: 12px; color: var(--primary); }
.guide-cta span { font-size: 10px; color: var(--text-sub); }
.config-meta { margin-top: 8px; font-size: 10px; color: var(--text-light); text-align: center; }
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
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
}
.major-card:hover { transform: translateY(-2px); border-color: var(--primary); box-shadow: 0 6px 16px rgba(27, 102, 201, 0.1); }
.major-card.active { background: linear-gradient(160deg, var(--primary-soft), var(--card)); }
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
.tag.good { background: #ecfdf5; color: #047857; }
.year-row { display: flex; flex-wrap: wrap; gap: 6px; }
.year-btn { padding: 7px 11px; border-radius: 9px; border: 1px solid var(--border); background: var(--card); color: var(--text); font-family: inherit; font-size: 12px; cursor: pointer; transition: transform 0.18s ease, border-color 0.18s ease, background 0.18s ease; }
.year-btn:hover { transform: translateY(-1px); border-color: var(--primary); }
.year-btn.active { background: var(--primary); border-color: var(--primary); color: #fff; font-weight: 700; }
.year-note { margin-top: 8px; padding: 10px 12px; border-radius: 10px; background: var(--soft-fg); border: 1px solid var(--border); font-size: 11px; line-height: 1.8; color: var(--text-sub); }
.detail-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.detail-actions .btn { flex: 1; min-width: 120px; }
.detail-foot { padding: 14px 6px 4px; text-align: center; font-size: 11px; color: var(--text-light); line-height: 1.8; }
.detail-progress { height: 6px; border-radius: 6px; background: var(--bar); overflow: hidden; margin-top: 2px; }
.detail-progress i { display: block; height: 100%; border-radius: 6px; background: linear-gradient(90deg, #1b66c9, #38bdf8); transition: width 0.25s; }
.detail-hud { display: flex; flex-wrap: wrap; justify-content: flex-start; gap: 2px 12px; margin-top: 7px; font-size: 11px; color: var(--text-light); }
.detail-hud span:last-child { margin-left: auto; }
.detail-hud span:first-child { white-space: nowrap; }
.detail-hud em { font-style: normal; color: var(--text-sub); }
.semester-tip { margin-top: 6px; padding: 7px 10px; border-radius: 9px; background: var(--soft-fg); border: 1px solid var(--border); font-size: 10px; color: var(--text-sub); display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
.link-btn { border: none; background: none; color: var(--primary); font-family: inherit; font-size: 10px; cursor: pointer; text-decoration: underline; padding: 0; }
.detail-attrs { margin-top: 8px; padding: 12px 13px; border-radius: 12px; background: var(--card); border: 1px solid var(--border); display: flex; flex-direction: column; gap: 7px; }
.da-row { display: grid; grid-template-columns: 20px 34px 1fr 26px; align-items: center; gap: 7px; row-gap: 1px; }
.da-ico { font-size: 13px; }
.da-name { font-size: 11px; color: var(--text-sub); }
.da-track { position: relative; height: 6px; border-radius: 999px; background: var(--bar); overflow: hidden; }
.da-track i { display: block; height: 100%; border-radius: 999px; transition: width 0.3s; }
.da-tick { position: absolute; top: 0; width: 1px; height: 100%; background: var(--card); opacity: 0.9; transform: translateX(-0.5px); }
.da-row b { font-size: 12px; text-align: right; }
.da-note { grid-column: 2 / -1; font-size: 9px; line-height: 1.4; color: var(--text-light); font-weight: 700; opacity: 0.88; }
.da-diff { display: inline-block; margin-left: 5px; padding: 0 5px; border-radius: 999px; font-style: normal; font-size: 8px; font-weight: 800; }
.da-diff.up { background: rgba(16, 185, 129, 0.12); color: #047857; }
.da-diff.down { background: rgba(239, 68, 68, 0.1); color: #b91c1c; }
.money-line { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 8px; margin-top: 8px; padding: 8px 11px; border-radius: 10px; background: var(--card); border: 1px solid var(--border); }
.ml-label { font-size: 10px; font-weight: 800; color: var(--text-sub); white-space: nowrap; }
.ml-track { position: relative; height: 7px; border-radius: 999px; background: var(--bar); overflow: hidden; }
.ml-track i { display: block; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #f59e0b, #fbbf24); transition: width 0.3s; }
.ml-track b { position: absolute; top: 0; width: 1px; height: 100%; background: var(--card); opacity: 0.9; }
.ml-note { font-size: 9px; color: var(--text-light); white-space: nowrap; }
.review-warning { margin-top: 10px; padding: 9px 11px; border-radius: 9px; background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; font-size: 11px; line-height: 1.7; }
.ac-aftermath { margin-top: 12px; padding: 13px; border-radius: 12px; background: linear-gradient(135deg, rgba(56, 189, 248, 0.12), rgba(245, 158, 11, 0.1)), var(--soft-fg); border: 1px solid var(--border); }
.ac-aftermath b { font-size: 13px; }
.ac-aftermath p { margin: 6px 0 0; font-size: 12px; line-height: 1.8; color: var(--text-sub); }
.status-row { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 7px; }
.status-badge { padding: 3px 8px; border-radius: 999px; font-size: 9px; font-weight: 700; border: 1px solid var(--border); background: var(--soft-fg); color: var(--text-sub); }
.status-badge.danger { background: #fef2f2; border-color: #fecaca; color: #b91c1c; }
.status-badge.gold { background: #fffbeb; border-color: #fde68a; color: #92400e; }
.status-badge.good { background: #ecfdf5; border-color: #a7f3d0; color: #047857; }
.route-tip { margin-top: 8px; padding: 7px 10px; border-radius: 10px; background: var(--primary-soft); border: 1px solid var(--border); font-size: 10px; line-height: 1.65; color: var(--text-sub); }
.event-card { margin-top: 11px; padding: 17px; border-radius: 15px; background: var(--card); border: 1px solid var(--border); }
.event-card.flavor-card { border-left: 3px solid rgba(245, 158, 11, 0.6); background: linear-gradient(150deg, rgba(245, 158, 11, 0.06), var(--card) 42%); }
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
.ec-choice.unaffordable { border-color: rgba(185, 28, 28, 0.28); background: rgba(185, 28, 28, 0.04); }
.ec-choice.unaffordable .ec-t { color: #b91c1c; }
.ec-choice.unaffordable .ec-hint { color: #b91c1c; }
.ec-choice.blocked { border-style: dashed; opacity: 0.66; }
.ec-choice.blocked .ec-t { color: var(--text-light); }
.ec-choice.blocked .ec-hint { color: #92400e; }
.ec-no { flex: 0 0 24px; height: 24px; border-radius: 50%; background: var(--primary-soft); color: var(--primary); font-size: 11px; font-weight: 800; display: inline-flex; align-items: center; justify-content: center; }
.ec-t { flex: 1; line-height: 1.5; }
.ec-go { color: var(--text-light); font-size: 17px; }
.ec-result { margin-top: 13px; padding-top: 12px; border-top: 1px dashed var(--border); }
.ec-note { font-size: 13px; line-height: 1.8; color: var(--text); }
.ec-delta { margin-top: 6px; font-size: 11px; color: var(--primary); font-weight: 700; }
.detail-toolbar { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 11px; }
.detail-toolbar .btn { flex: 1; min-width: 72px; padding: 8px 6px; font-size: 11px; }
.review-hero { padding: 22px; border-radius: 16px; text-align: center; background: linear-gradient(160deg, var(--primary-soft), var(--soft-fg)); border: 1px solid var(--border); }
.exam-card {
  margin-top: 9px;
  padding: 12px 13px;
  border-radius: 13px;
  background: linear-gradient(150deg, rgba(27, 102, 201, 0.09), var(--card));
  border: 1px solid rgba(27, 102, 201, 0.22);
}
.exam-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.exam-top > div:first-child { display: flex; align-items: baseline; gap: 7px; flex-wrap: wrap; }
.exam-top span { font-size: 10px; font-weight: 800; color: var(--text-sub); }
.exam-top b { font-size: 28px; line-height: 1; color: var(--primary); font-variant-numeric: tabular-nums; }
.exam-top em { font-style: normal; padding: 2px 8px; border-radius: 999px; background: var(--primary-soft); color: var(--primary); font-size: 9px; font-weight: 800; }
.exam-formula { flex: none; font-size: 9px; line-height: 1.5; color: var(--text-light); text-align: right; }
.exam-card p { margin: 7px 0 0; font-size: 11px; line-height: 1.75; color: var(--text-sub); }
.exam-meta { display: flex; flex-wrap: wrap; gap: 5px 10px; margin-top: 8px; padding-top: 8px; border-top: 1px dashed var(--border); font-size: 9px; color: var(--text-light); }
.exam-card.tone-top { border-color: rgba(245, 158, 11, 0.45); background: linear-gradient(150deg, rgba(245, 158, 11, 0.12), var(--card)); }
.exam-card.tone-top .exam-top b { color: #b45309; }
.exam-card.tone-top .exam-top em { background: rgba(245, 158, 11, 0.16); color: #b45309; }
.exam-card.tone-risk { border-color: rgba(239, 68, 68, 0.3); background: linear-gradient(150deg, rgba(239, 68, 68, 0.08), var(--card)); }
.exam-card.tone-risk .exam-top b { color: #b91c1c; }
.exam-card.tone-risk .exam-top em { background: rgba(239, 68, 68, 0.12); color: #b91c1c; }
.comp-panel { margin-top: 9px; padding: 12px 13px; border-radius: 13px; background: var(--card); border: 1px solid var(--border); }
.cp-head { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.cp-head b { font-size: 12px; }
.cp-head span { font-size: 10px; font-weight: 800; color: var(--primary); font-variant-numeric: tabular-nums; }
.cp-rows { display: flex; flex-direction: column; gap: 5px; margin-top: 9px; }
.cp-row { display: grid; grid-template-columns: 108px minmax(0, 1fr) 44px; align-items: center; gap: 7px; }
.cp-label { font-size: 9px; color: var(--text-sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.cp-bar { height: 5px; border-radius: 999px; background: var(--bar); overflow: hidden; }
.cp-bar i { display: block; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #38bdf8, #1b66c9); transition: width 0.5s ease; }
.cp-value { font-size: 10px; font-weight: 800; color: var(--text); text-align: right; font-variant-numeric: tabular-nums; }
.cp-value small { font-size: 8px; font-weight: 600; color: var(--text-light); }
.cp-extra { display: flex; flex-wrap: wrap; gap: 4px 10px; margin-top: 9px; padding-top: 8px; border-top: 1px dashed var(--border); font-size: 9px; color: var(--text-light); }
.cp-extra .down { color: #b91c1c; font-weight: 700; }
.cp-penalty { color: #b91c1c !important; }
.comp-panel p { margin: 7px 0 0; font-size: 9px; line-height: 1.7; color: var(--text-light); }
.review-scholarship { margin-top: 9px; padding: 10px 12px; border-radius: 11px; background: #fffbeb; border: 1px solid #fde68a; color: #92400e; font-size: 10px; line-height: 1.7; text-align: center; }
.review-scholarship.year { background: #ecfdf5; border-color: #a7f3d0; color: #047857; }
.review-scholarship.none { background: var(--soft-fg); border-color: var(--border); color: var(--text-light); }
.rh-emoji { font-size: 34px; }
.rh-title { margin-top: 5px; font-size: 20px; font-weight: 900; }
.rh-sub { margin-top: 4px; font-size: 12px; color: var(--text-sub); }
.rh-line { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px 14px; margin-top: 10px; padding-top: 9px; border-top: 1px dashed var(--border); font-size: 11px; color: var(--text-sub); }
.rh-line b.up { color: #047857; }
.rh-line b.down { color: #b91c1c; }
.money-panel .mp-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
.mp-grid > div { padding: 10px 11px; border-radius: 10px; background: var(--soft-fg); border: 1px solid var(--border); }
.mp-grid span { display: block; font-size: 10px; color: var(--text-sub); }
.mp-grid b { display: block; margin-top: 3px; font-size: 17px; font-variant-numeric: tabular-nums; }
.mp-grid b.up { color: #047857; }
.mp-grid b.down { color: #b91c1c; }
.mp-grid small { display: block; margin-top: 2px; font-size: 9px; color: var(--text-light); }
.mp-foot { display: flex; flex-wrap: wrap; gap: 5px 14px; margin-top: 9px; font-size: 10px; color: var(--text-sub); }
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
.book-hero {
  display: grid;
  grid-template-columns: 46px minmax(0, 1fr) auto;
  align-items: start;
  gap: 12px;
  padding: 16px;
  border-radius: 17px;
  background:
    radial-gradient(220px 120px at 100% 0%, rgba(245, 158, 11, 0.14), transparent 70%),
    linear-gradient(150deg, rgba(56, 189, 248, 0.12), var(--soft-fg));
  border: 1px solid var(--border);
}
.book-hero-mark { width: 46px; height: 46px; border-radius: 13px; display: grid; place-items: center; background: var(--card); border: 1px solid var(--border); font-size: 24px; }
.book-hero-main { min-width: 0; }
.book-hero-main b { font-size: 19px; letter-spacing: 0.5px; }
.book-hero-main p { margin: 5px 0 0; font-size: 10px; line-height: 1.75; color: var(--text-sub); }
.book-progress { margin-top: 9px; height: 5px; border-radius: 999px; background: var(--bar); overflow: hidden; }
.book-progress i { display: block; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #38bdf8, #1b66c9, #f59e0b); transition: width 0.5s ease; }
.book-progress-text { display: block; margin-top: 5px; font-size: 9px; color: var(--text-light); }
.book-tabs { display: flex; gap: 6px; margin-top: 12px; flex-wrap: wrap; }
.book-tab { padding: 7px 11px; border-radius: 999px; border: 1px solid var(--border); background: var(--card); color: var(--text-sub); font-family: inherit; font-size: 11px; cursor: pointer; transition: transform 0.18s ease, border-color 0.18s ease; }
.book-tab em { font-style: normal; margin-left: 3px; opacity: 0.62; font-size: 9px; }
.book-tab:hover { transform: translateY(-1px); border-color: var(--primary); }
.book-tab.active { background: var(--primary); border-color: var(--primary); color: #fff; font-weight: 700; }
.book-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(158px, 1fr)); gap: 8px; margin-top: 12px; }
.book-item { display: flex; flex-direction: column; padding: 12px; border-radius: 13px; background: var(--card); border: 1px solid var(--border); opacity: 0.62; min-height: 132px; }
.book-item.got { opacity: 1; border-color: var(--primary); background: var(--soft-fg); }
.bi-top { display: flex; align-items: center; justify-content: space-between; gap: 6px; font-size: 8px; font-weight: 700; letter-spacing: 0.4px; color: var(--text-light); }
.bi-index { font-variant-numeric: tabular-nums; }
.bi-group { padding: 1px 5px; border-radius: 5px; background: var(--primary-soft); color: var(--primary); }
.bi-head { display: flex; align-items: center; gap: 7px; margin-top: 8px; }
.bi-emoji { flex: none; width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; background: var(--soft-fg); border: 1px solid var(--border); font-size: 17px; }
.bi-head b { font-size: 12.5px; line-height: 1.4; overflow-wrap: anywhere; }
.book-item p { margin: 7px 0 0; font-size: 10.5px; line-height: 1.7; color: var(--text-sub); }
.book-item .bi-hint { color: var(--text-light); }
.bi-foot { margin-top: auto; padding-top: 8px; font-size: 8px; font-weight: 700; color: var(--text-light); border-top: 1px dashed var(--border); }
.book-item.got .bi-foot { color: var(--primary); }
.book-note { padding: 14px 6px 4px; font-size: 10px; color: var(--text-light); line-height: 1.8; }
.book-note b { display: block; margin-bottom: 3px; font-size: 11px; color: var(--text-sub); }
.book-note span { display: block; }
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

/* ---------- 毕业去向 / 旅行图鉴 / 四六级 ---------- */
.career-panel { overflow: hidden; }
.career-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 12px; }
.career-grid > div { padding: 11px 12px; border-radius: 12px; background: var(--soft-fg); border: 1px solid var(--border); min-width: 0; }
.career-grid span { display: block; font-size: 10px; color: var(--text-light); margin-bottom: 4px; }
.career-grid b { display: block; font-size: 13px; line-height: 1.45; color: var(--text); word-break: break-word; }
.career-grid small { display: block; margin-top: 4px; font-size: 10px; line-height: 1.55; color: var(--text-sub); }
.career-desc { margin: 12px 0 0; font-size: 11px; line-height: 1.85; color: var(--text-sub); }
.career-note { margin-top: 9px; padding: 9px 11px; border-radius: 10px; background: var(--primary-soft); font-size: 10px; line-height: 1.7; color: var(--text-sub); }
.travel-bar { height: 7px; margin: 11px 0 4px; border-radius: 999px; background: var(--soft-fg); overflow: hidden; border: 1px solid var(--border); }
.travel-bar i { display: block; height: 100%; border-radius: inherit; background: linear-gradient(90deg, #38bdf8, #2563eb); transition: width .3s; }
.travel-collect-note { margin: 8px 0 11px; font-size: 10px; line-height: 1.75; color: var(--text-sub); }
.travel-modal { max-width: 560px; }
.travel-groups { display: flex; flex-direction: column; gap: 14px; margin-top: 12px; }
.tg-title { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-bottom: 7px; }
.tg-title b { font-size: 12px; }
.tg-title span { font-size: 10px; color: var(--text-light); }
.tg-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; }
.tg-card { padding: 9px 10px; border-radius: 11px; background: var(--soft-fg); border: 1px solid var(--border); min-width: 0; }
.tg-card b { display: block; font-size: 12px; margin-bottom: 4px; }
.tg-card span { display: block; font-size: 10px; line-height: 1.65; color: var(--text-sub); }
.tg-card em { display: block; margin-top: 5px; font-size: 9px; font-style: normal; color: var(--text-light); }
.tg-card.locked { opacity: .62; }
.tg-card.locked b { letter-spacing: 1px; }
.travel-pick-modal { max-width: 520px; }
.tp-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 11px; }
.tp-card { text-align: left; padding: 11px 12px; border-radius: 12px; border: 1px solid var(--border); background: var(--soft-fg); color: var(--text); font-family: inherit; cursor: pointer; min-width: 0; }
.tp-card:active { transform: scale(.985); }
.tp-card:disabled { opacity: .45; cursor: not-allowed; }
.tp-card b { display: block; font-size: 12px; margin-bottom: 4px; }
.tp-card span { display: block; font-size: 10px; line-height: 1.6; color: var(--text-sub); }
.tp-card em { display: block; margin-top: 6px; font-size: 9px; font-style: normal; color: var(--text-light); }
.cet-modal { max-width: 380px; }
.cet-campus { display: block; width: 100%; text-align: left; margin-top: 8px; padding: 11px 12px; border-radius: 12px; border: 1px solid var(--border); background: var(--soft-fg); color: var(--text); font-family: inherit; cursor: pointer; }
.cet-campus b { display: block; font-size: 13px; }
.cet-campus span { display: block; margin-top: 3px; font-size: 10px; line-height: 1.6; color: var(--text-sub); }
.laiwu-modal { max-width: 340px; text-align: center; }
@media (max-width: 520px) {
  .tg-grid, .tp-grid, .career-grid { grid-template-columns: 1fr; }
}
.mod-flags { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 9px; }
.mod-note { margin-top: 10px; font-size: 10px; line-height: 1.7; color: var(--text-light); }
.grad-summary { margin-top: 12px; padding: 13px; border-radius: 12px; background: var(--soft-fg); border: 1px solid var(--border); }
.grad-summary.risk { background: #fffbeb; border-color: #fde68a; }
.grad-summary b { font-size: 13px; }
.grad-summary p { margin: 6px 0 0; font-size: 12px; line-height: 1.8; color: var(--text-sub); }
.grad-hero { padding: 24px 20px; border-radius: 18px; text-align: center; background: linear-gradient(160deg, #ecfdf5, var(--soft-fg)); border: 1px solid var(--border); }
.gh-emoji { font-size: 44px; line-height: 1.1; }
.gh-label { margin-top: 6px; font-size: 10px; letter-spacing: 2px; color: var(--primary); font-weight: 800; }
.gh-title { margin-top: 4px; font-size: 22px; font-weight: 900; }
.gh-desc { margin-top: 8px; font-size: 12px; line-height: 1.8; color: var(--text-sub); }
.grad-card { margin-top: 12px; padding: 16px; border-radius: 14px; background: var(--card); border: 1px solid var(--border); }
.grad-card p { margin: 0 0 10px; font-size: 12px; line-height: 1.85; color: var(--text-sub); }
.grad-card p.muted { margin-top: 10px; color: var(--text-light); font-size: 11px; }
.grad-actions { display: flex; flex-direction: column; gap: 8px; }
.grad-actions .btn { width: 100%; }
.grad-result { padding: 13px; border-radius: 11px; background: var(--soft-fg); border: 1px solid var(--border); }
.grad-result.risk { background: #fffbeb; border-color: #fde68a; }
.grad-result b { font-size: 14px; }
.grad-result p { margin: 6px 0 0; font-size: 12px; line-height: 1.8; color: var(--text-sub); }
.grad-result + .grad-actions { margin-top: 12px; }
.guide-card { width: 100%; max-width: 560px; max-height: 86vh; overflow-y: auto; padding: 18px; border-radius: 16px; background: var(--card); box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3); }
.guide-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
.guide-head b { display: block; font-size: 16px; }
.guide-head span { display: block; margin-top: 3px; font-size: 10px; color: var(--text-light); }
.guide-tabs { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.guide-tab { padding: 6px 10px; border-radius: 999px; border: 1px solid var(--border); background: var(--card); color: var(--text-sub); font-family: inherit; font-size: 11px; cursor: pointer; }
.guide-tab.active { background: var(--primary); border-color: var(--primary); color: #fff; font-weight: 700; }
.guide-body { margin-top: 12px; display: flex; flex-direction: column; gap: 8px; }
.guide-block { padding: 12px 13px; border-radius: 11px; background: var(--soft-fg); border: 1px solid var(--border); }
.guide-block b { font-size: 12px; }
.guide-block p { margin: 6px 0 0; font-size: 11px; line-height: 1.8; color: var(--text-sub); }
.guide-block ul { margin: 7px 0 0; padding-left: 16px; }
.guide-block li { font-size: 10px; line-height: 1.75; color: var(--text-sub); }
.ga-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ga-head b { font-size: 13px; }
.ga-head span { font-size: 9px; padding: 1px 6px; border-radius: 999px; background: var(--primary-soft); color: var(--primary); }
.ga-head em { margin-left: auto; font-style: normal; font-size: 10px; font-weight: 700; color: var(--primary); }
.ga-role { color: var(--text) !important; font-weight: 700; }

/* —— 视觉增强：海风、青春与一点毕业季的亮色 —— */
@keyframes detailRise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes detailPop { 0% { transform: scale(0.92); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
.detail-hero {
  position: relative;
  overflow: hidden;
  box-shadow: 0 14px 34px rgba(27, 102, 201, 0.22);
}
.detail-hero::before {
  content: '';
  position: absolute;
  top: -90px;
  right: -60px;
  width: 220px;
  height: 220px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.28), transparent 68%);
}
.detail-hero::after {
  content: '';
  position: absolute;
  left: -25%;
  right: -25%;
  bottom: -58px;
  height: 120px;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(255, 255, 255, 0.2), transparent 68%);
  transform: rotate(-5deg);
}
.detail-hero > * { position: relative; z-index: 1; }
.dh-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
.dh-chips span {
  padding: 3px 9px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.28);
  background: rgba(255, 255, 255, 0.14);
  font-size: 10px;
  line-height: 1.4;
  backdrop-filter: blur(2px);
}
.guide-cta { transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease; }
.guide-cta:hover { transform: translateY(-1px); border-color: var(--accent); box-shadow: 0 8px 20px rgba(27, 102, 201, 0.1); }
.config-progress { height: 5px; margin: 8px 4px 0; border-radius: 999px; background: var(--bar); overflow: hidden; }
.config-progress i { display: block; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #1b66c9, #38bdf8, #f59e0b); transition: width 0.4s ease; }
.semester-line {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  gap: 3px;
  margin-top: 10px;
  padding: 10px 7px;
  border-radius: 12px;
  background: var(--card);
  border: 1px solid var(--border);
}
.sl-item { display: flex; flex-direction: column; align-items: center; gap: 4px; font-size: 8px; line-height: 1.2; color: var(--text-light); white-space: nowrap; }
.sl-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--bar); border: 1px solid var(--border); transition: 0.2s; }
.sl-item.done .sl-dot { background: linear-gradient(135deg, #38bdf8, #1b66c9); border-color: transparent; }
.sl-item.done { color: var(--text-sub); }
.sl-item.active .sl-dot { width: 12px; height: 12px; background: linear-gradient(135deg, #f59e0b, #fb923c); border: 2px solid var(--card); box-shadow: 0 0 0 3px rgba(245, 158, 11, 0.18); }
.sl-item.active { color: var(--text); font-weight: 800; }
.da-track i { box-shadow: 0 0 8px rgba(27, 102, 201, 0.22); }
.da-note { font-weight: 700; opacity: 0.88; }
.status-badge { animation: detailPop 0.25s ease both; }
.event-card {
  position: relative;
  overflow: hidden;
  box-shadow: 0 8px 24px rgba(16, 42, 80, 0.05);
  animation: detailRise 0.32s ease both;
}
.event-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #1b66c9, #38bdf8, #f59e0b);
}
.event-card.tone-calendar { background: linear-gradient(180deg, rgba(245, 158, 11, 0.07), transparent 42%), var(--card); }
.event-card.tone-calendar::before { background: linear-gradient(90deg, #f59e0b, #fbbf24, #38bdf8); }
.event-card.tone-nostalgia { background: linear-gradient(180deg, rgba(139, 92, 246, 0.07), transparent 42%), var(--card); }
.event-card.tone-nostalgia::before { background: linear-gradient(90deg, #8b5cf6, #f472b6); }
.event-card.tone-tour { background: linear-gradient(180deg, rgba(6, 182, 212, 0.08), transparent 42%), var(--card); }
.event-card.tone-tour::before { background: linear-gradient(90deg, #06b6d4, #38bdf8, #f59e0b); }
.event-card.tone-legend { background: linear-gradient(180deg, rgba(239, 68, 68, 0.07), transparent 42%), var(--card); }
.event-card.tone-legend::before { background: linear-gradient(90deg, #dc2626, #f97316); }
.event-card.tone-egg { background: linear-gradient(180deg, rgba(245, 158, 11, 0.08), transparent 42%), var(--card); }
.event-card.tone-egg::before { background: linear-gradient(90deg, #f59e0b, #84cc16); }
.ec-choice { transition: transform 0.18s ease, border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease; }
.ec-choice:hover { transform: translateY(-1px); background: var(--card); box-shadow: 0 6px 16px rgba(27, 102, 201, 0.1); }
.ec-choice:active { transform: scale(0.995); }
.ec-no { border: 1px solid rgba(27, 102, 201, 0.14); }
.detail-root .btn { border-radius: 12px; transition: transform 0.18s ease, box-shadow 0.18s ease, filter 0.18s ease; }
.detail-root .btn:hover { transform: translateY(-1px); }
.detail-root .btn.accent { background: linear-gradient(135deg, #f59e0b, #fb923c); box-shadow: 0 6px 16px rgba(245, 158, 11, 0.22); }
.detail-root .btn.accent:hover { filter: brightness(1.04); box-shadow: 0 8px 20px rgba(245, 158, 11, 0.3); }
.review-hero { position: relative; overflow: hidden; animation: detailRise 0.32s ease both; }
.review-hero::after {
  content: '';
  position: absolute;
  left: -20%;
  right: -20%;
  bottom: -46px;
  height: 90px;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(56, 189, 248, 0.18), transparent 68%);
}
.review-hero > * { position: relative; z-index: 1; }
.ending-hero { position: relative; overflow: hidden; animation: detailRise 0.35s ease both; }
.ending-hero::before {
  content: '';
  position: absolute;
  top: -60px;
  right: -40px;
  width: 160px;
  height: 160px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(56, 189, 248, 0.22), transparent 68%);
}
.ending-hero > * { position: relative; z-index: 1; }
.ending-hero.tone-graduate { background: linear-gradient(160deg, rgba(56, 189, 248, 0.2), rgba(16, 185, 129, 0.1) 60%, var(--soft-fg)); }
.ending-hero.tone-egg { background: linear-gradient(160deg, rgba(245, 158, 11, 0.22), rgba(251, 191, 36, 0.1) 60%, var(--soft-fg)); }
.ending-hero.tone-bad { background: linear-gradient(160deg, rgba(239, 68, 68, 0.18), rgba(244, 63, 94, 0.08) 60%, var(--soft-fg)); }
.ending-hero.tone-extended { background: linear-gradient(160deg, rgba(16, 185, 129, 0.2), rgba(56, 189, 248, 0.08) 60%, var(--soft-fg)); }
.ending-hero.tone-bad .eh-label { color: var(--soft-red-text); }
.ending-hero.tone-egg .eh-label { color: var(--accent); }
.grad-hero { position: relative; overflow: hidden; background: linear-gradient(160deg, rgba(16, 185, 129, 0.18), rgba(245, 158, 11, 0.14) 55%, var(--soft-fg)); animation: detailRise 0.35s ease both; }
.grad-hero::before, .grad-hero::after {
  content: '';
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}
.grad-hero::before {
  top: -70px;
  right: -50px;
  width: 180px;
  height: 180px;
  background: radial-gradient(circle, rgba(245, 158, 11, 0.24), transparent 68%);
}
.grad-hero::after {
  bottom: -80px;
  left: -40px;
  width: 160px;
  height: 160px;
  background: radial-gradient(circle, rgba(16, 185, 129, 0.2), transparent 68%);
}
.grad-hero > * { position: relative; z-index: 1; }
.gh-emoji { animation: detailPop 0.35s ease both; }
.grad-card { animation: detailRise 0.32s ease both; box-shadow: 0 8px 24px rgba(16, 42, 80, 0.05); }
.grad-result.risk { background: linear-gradient(135deg, rgba(245, 158, 11, 0.12), transparent 70%), var(--soft-fg); }
.book-item { transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease; }
.book-item.got:hover { transform: translateY(-2px); box-shadow: 0 8px 20px rgba(27, 102, 201, 0.1); }
.bi-emoji { display: inline-flex; align-items: center; justify-content: center; width: 32px; height: 32px; border-radius: 10px; background: var(--soft-fg); }
.book-item.got .bi-emoji { background: linear-gradient(135deg, rgba(56, 189, 248, 0.16), rgba(245, 158, 11, 0.18)); }
.guide-card { animation: detailRise 0.24s ease both; }
.guide-tab { transition: transform 0.18s ease, background 0.18s ease, box-shadow 0.18s ease; }
.guide-tab:hover { transform: translateY(-1px); }
.guide-tab.active { background: linear-gradient(135deg, #1b66c9, #38bdf8); border-color: transparent; box-shadow: 0 4px 12px rgba(27, 102, 201, 0.18); }
.guide-block { border-left: 3px solid var(--primary); }
.guide-attr { border-left-color: #f59e0b; }
.guide-block:nth-child(even) { background: linear-gradient(135deg, var(--soft-fg), var(--card)); }
@media (prefers-reduced-motion: reduce) {
  .detail-hero, .guide-cta, .config-progress i, .status-badge, .event-card,
  .ec-choice, .detail-root .btn, .review-hero, .ending-hero, .grad-hero,
  .gh-emoji, .grad-card, .book-item, .guide-card, .guide-tab { animation: none; transition: none; }
  .detail-root .btn:hover, .guide-cta:hover, .ec-choice:hover, .book-item.got:hover, .guide-tab:hover { transform: none; }
}

/* ---------- 月度玩法：预算 / 月结 / 事件卡 ---------- */
.month-top {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
  margin-top: 2px;
}
.mt-kicker { display: block; font-size: 10px; letter-spacing: 1.2px; color: var(--text-light); }
.mt-title { display: block; margin-top: 3px; font-size: 20px; letter-spacing: 0.5px; color: var(--text); }
.mt-count {
  flex: none;
  padding: 4px 9px;
  border-radius: 999px;
  background: var(--card);
  border: 1px solid var(--border);
  font-size: 9px;
  font-weight: 800;
  color: var(--text-sub);
  font-variant-numeric: tabular-nums;
  max-width: 52%;
  text-align: right;
  line-height: 1.5;
}
.month-dots {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
  margin-top: 8px;
}
.month-dots span {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 7px 2px 6px;
  border-radius: 9px;
  background: var(--card);
  border: 1px solid var(--border);
  color: var(--text-light);
  font-size: 8px;
  line-height: 1;
}
.month-dots i {
  width: 100%;
  height: 3px;
  border-radius: 999px;
  background: var(--bar);
  overflow: hidden;
}
.month-dots span.done i { background: linear-gradient(90deg, #38bdf8, #1b66c9); }
.month-dots span.active { border-color: rgba(245, 158, 11, 0.4); background: linear-gradient(160deg, rgba(245, 158, 11, 0.13), var(--card)); }
.month-dots span.active i { background: linear-gradient(90deg, #f59e0b, #fb923c); }
.month-dots span.active em { color: var(--text); font-weight: 800; }
.month-dots em { font-style: normal; }

.play-hud {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
  margin-top: 9px;
}
.play-hud > div {
  padding: 9px 10px;
  border-radius: 11px;
  background: var(--card);
  border: 1px solid var(--border);
  min-width: 0;
}
.play-hud span { display: block; font-size: 8px; color: var(--text-light); }
.play-hud b {
  display: block;
  margin-top: 3px;
  font-size: 12px;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-variant-numeric: tabular-nums;
}
.play-hud small { display: block; margin-top: 2px; font-size: 8px; color: var(--text-sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.month-plan-note {
  margin-top: 9px;
  padding: 9px 11px;
  border-radius: 10px;
  background: linear-gradient(135deg, rgba(16, 185, 129, 0.09), rgba(56, 189, 248, 0.06));
  border: 1px solid rgba(16, 185, 129, 0.18);
  font-size: 10px;
  line-height: 1.7;
  color: var(--text-sub);
}

.budget-hero {
  margin-top: 10px;
  padding: 16px;
  border-radius: 16px;
  background:
    radial-gradient(220px 140px at 100% 0%, rgba(245, 158, 11, 0.18), transparent 70%),
    linear-gradient(150deg, rgba(56, 189, 248, 0.13), rgba(16, 185, 129, 0.08) 55%, var(--card));
  border: 1px solid var(--border);
  animation: detailRise 0.3s ease both;
}
.bh-top { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }
.bh-top span { font-size: 12px; color: var(--text-sub); }
.bh-top b { font-size: 27px; line-height: 1; color: #1b66c9; font-variant-numeric: tabular-nums; }
.bh-flow { display: flex; flex-wrap: wrap; gap: 5px 12px; margin-top: 10px; font-size: 9px; color: var(--text-light); }
.bh-flow em { font-style: normal; font-weight: 800; color: var(--text); font-variant-numeric: tabular-nums; }
.budget-now { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
.bn-item {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 3px 7px;
  border-radius: 7px;
  background: var(--soft-fg);
  border: 1px solid var(--border);
  font-size: 9px;
  color: var(--text-sub);
}
.bn-item i { font-style: normal; }
.bn-item b { color: var(--text); font-size: 10px; font-variant-numeric: tabular-nums; }
.bn-item.money { margin-left: auto; }
.bh-extras { display: flex; flex-wrap: wrap; gap: 5px 12px; margin-top: 7px; padding-top: 7px; border-top: 1px dashed rgba(27, 102, 201, 0.18); font-size: 9px; color: var(--text-sub); }
.bh-extras em { font-style: normal; font-weight: 800; font-variant-numeric: tabular-nums; }
.bh-extras em.up { color: #1b66c9; }
.bh-extras em.down { color: #b91c1c; }
.budget-hero p { margin: 9px 0 0; font-size: 10px; line-height: 1.7; color: var(--text-sub); }

.budget-grid { display: flex; flex-direction: column; gap: 8px; margin-top: 10px; }
.budget-card {
  position: relative;
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) 116px;
  grid-template-areas: 'emoji main side';
  align-items: start;
  gap: 8px 11px;
  padding: 13px 14px;
  text-align: left;
  border-radius: 14px;
  border: 1px solid var(--border);
  border-left: 3px solid transparent;
  background: var(--card);
  color: var(--text);
  font-family: inherit;
  cursor: pointer;
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease;
}
.budget-card:hover { transform: translateX(2px); border-color: var(--primary); box-shadow: 0 8px 20px rgba(27, 102, 201, 0.1); }
.budget-card:active { transform: scale(0.995); }
.budget-card.cook { border-left-color: #f59e0b; }
.budget-card.tight { opacity: 0.68; }
.bc-emoji { grid-area: emoji; width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; background: var(--soft-fg); font-size: 22px; }
.bc-main { grid-area: main; min-width: 0; }
.bc-head { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; }
.bc-title { min-width: 0; font-size: 14px; letter-spacing: 0.2px; overflow-wrap: anywhere; }
.bc-effects { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 6px; }
.bc-fx { font-style: normal; padding: 2px 6px; border-radius: 6px; font-size: 9px; font-weight: 800; line-height: 1.4; background: var(--soft-fg); color: var(--text-sub); }
.bc-fx.up { color: #047857; background: rgba(16, 185, 129, 0.1); }
.bc-fx.down { color: #b91c1c; background: rgba(239, 68, 68, 0.08); }
.bc-main small { display: block; margin-top: 6px; font-size: 10px; line-height: 1.65; color: var(--text-light); }
.bc-risk {
  display: block;
  margin-top: 6px;
  padding: 4px 7px;
  border-radius: 7px;
  background: rgba(245, 158, 11, 0.11);
  color: #92400e;
  font-size: 8.5px;
  font-style: normal;
  font-weight: 700;
  line-height: 1.5;
}
.bc-tag {
  display: inline-block;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--primary-soft);
  color: var(--primary);
  font-size: 8px;
  font-style: normal;
  font-weight: 800;
  white-space: nowrap;
}
.bc-side { grid-area: side; display: flex; flex-direction: column; align-items: flex-end; gap: 4px; min-width: 0; }
.bc-price { font-style: normal; font-size: 9px; font-weight: 700; color: var(--soft-red-text); font-variant-numeric: tabular-nums; white-space: nowrap; }
.bc-net {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 1px;
  font-size: 10px;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.bc-net b { font-size: 11px; white-space: nowrap; }
.bc-net em { font-style: normal; font-size: 9px; font-weight: 600; color: var(--text-light); white-space: nowrap; }
.bc-net.up { color: #047857; }
.bc-net.down { color: #b91c1c; }
.bc-state { padding: 2px 7px; border-radius: 999px; font-size: 8px; font-weight: 800; white-space: nowrap; }
.bc-state.ok { color: #047857; background: rgba(16, 185, 129, 0.1); }
.bc-state.no { color: #b91c1c; background: rgba(239, 68, 68, 0.1); }
.month-tip { margin-top: 10px; padding: 10px 12px; border-radius: 10px; background: var(--soft-fg); border: 1px solid var(--border); font-size: 10px; line-height: 1.75; color: var(--text-light); }
.bh-goal { margin-top: 6px; font-size: 9px; line-height: 1.65; color: var(--text-light); }
.bh-goal.exam { margin-top: 8px; padding: 7px 9px; border-radius: 8px; background: rgba(245, 158, 11, 0.1); border: 1px solid rgba(245, 158, 11, 0.28); color: #92400e; font-size: 9.5px; font-weight: 700; }

.event-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin: 13px 2px 0; }
.event-head span { font-size: 10px; font-weight: 800; letter-spacing: 1px; color: var(--primary); }
.event-head em { font-style: normal; font-size: 9px; color: var(--text-light); font-variant-numeric: tabular-nums; }
.tutor-quiz {
  position: relative;
  margin-top: 11px;
  padding: 20px 18px 16px;
  border-radius: 18px;
  background: linear-gradient(160deg, rgba(27, 102, 201, 0.08), transparent 45%), var(--card);
  border: 1px solid var(--border);
  box-shadow: 0 10px 30px rgba(16, 42, 80, 0.06);
  overflow: hidden;
}
.tutor-quiz::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #1b66c9, #38bdf8, #f59e0b);
}
.tq-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 11px; font-weight: 800; color: var(--text-light); flex-wrap: wrap; }
.tq-head em { font-style: normal; color: var(--primary); }
.tq-track { height: 5px; border-radius: 999px; background: var(--border); overflow: hidden; margin: 10px 0 16px; }
.tq-track i { display: block; height: 100%; background: linear-gradient(90deg, #1b66c9, #38bdf8); transition: width 0.25s ease; }
.tq-question { font-size: 18px; line-height: 1.6; font-weight: 900; margin-bottom: 14px; }
.tq-options { display: flex; flex-direction: column; gap: 8px; }
.tq-option {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 12px 13px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--card);
  color: var(--text);
  font-family: inherit;
  font-size: 14px;
  text-align: left;
  cursor: pointer;
  transition: transform 0.18s ease, border-color 0.18s ease, background 0.18s ease;
}
.tq-option i {
  flex: 0 0 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--bg);
  display: flex;
  align-items: center;
  justify-content: center;
  font-style: normal;
  font-size: 11px;
  font-weight: 800;
  color: var(--text-light);
}
.tq-option:hover:not(:disabled) { border-color: var(--primary); transform: translateY(-1px); }
.tq-option.right { border-color: #16a34a; background: rgba(22, 163, 74, 0.08); }
.tq-option.right i { background: #16a34a; color: #fff; }
.tq-option.wrong { border-color: #dc2626; background: rgba(220, 38, 38, 0.07); }
.tq-option.wrong i { background: #dc2626; color: #fff; }
.tq-option:disabled { cursor: default; opacity: 0.9; }
.tq-feedback { margin-top: 14px; padding: 13px; border-radius: 13px; border: 1px solid var(--border); }
.tq-feedback.good { background: rgba(22, 163, 74, 0.07); border-color: rgba(22, 163, 74, 0.28); }
.tq-feedback.bad { background: rgba(220, 38, 38, 0.06); border-color: rgba(220, 38, 38, 0.24); }
.tq-feedback b { font-size: 13px; color: #047857; }
.tq-feedback.bad b { color: #b91c1c; }
.tq-feedback p { margin: 6px 0 12px; font-size: 13px; line-height: 1.75; color: var(--text); }

.event-card.hoi { padding: 20px 18px 16px; border-radius: 18px; box-shadow: 0 10px 30px rgba(16, 42, 80, 0.06); }
.event-card.hoi .ec-title { font-size: 23px; line-height: 1.35; letter-spacing: 0.3px; padding-right: 48px; font-weight: 900; }
.event-card.hoi .ec-text { margin-top: 12px; font-size: 15px; line-height: 1.95; color: var(--text); text-align: justify; text-indent: 2em; }
.ec-ribbon {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 5px 56px 5px 9px;
  border-radius: 999px;
  background: var(--soft-fg);
  border: 1px solid var(--border);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.6px;
  color: var(--text-sub);
}
.ec-ribbon > span { display: inline-flex; align-items: center; gap: 5px; }
.ec-ribbon em { font-style: normal; font-size: 8px; font-weight: 700; color: var(--text-light); letter-spacing: 0; font-variant-numeric: tabular-nums; }
.ec-mark {
  margin-left: 4px;
  padding: 0 5px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.14);
  color: #b45309;
  font-size: 7px;
  font-weight: 900;
  letter-spacing: 0;
}
.ec-ribbon > span::before { content: ''; width: 5px; height: 5px; border-radius: 50%; background: var(--accent, #f59e0b); }
.ec-emoji {
  position: absolute;
  top: 13px;
  right: 14px;
  width: 40px;
  height: 40px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  background: var(--soft-fg);
  border: 1px solid var(--border);
  font-size: 21px;
  line-height: 1;
}
.ec-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
.ec-interview-tag { align-self: flex-start; padding: 2px 7px; border-radius: 999px; background: rgba(27, 102, 201, 0.1); border: 1px solid rgba(27, 102, 201, 0.22); color: var(--primary); font-size: 9px; font-weight: 800; letter-spacing: 0.2px; }
.ec-hint { font-size: 10px; line-height: 1.55; color: var(--text-light); font-variant-numeric: tabular-nums; }
.ec-choice { align-items: center; }
.ec-choice .ec-t { font-size: 14px; line-height: 1.55; }
.ec-chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 11px; }
.delta-chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 5px 10px;
  border-radius: 999px;
  background: var(--soft-fg);
  border: 1px solid var(--border);
  font-size: 10px;
  font-weight: 700;
  line-height: 1.3;
  color: var(--text-sub);
  font-variant-numeric: tabular-nums;
}
.delta-chip.up { background: rgba(16, 185, 129, 0.1); border-color: rgba(16, 185, 129, 0.25); color: #047857; }
.delta-chip.down { background: rgba(239, 68, 68, 0.08); border-color: rgba(239, 68, 68, 0.22); color: #b91c1c; }
.delta-chip { animation: detailPop 0.24s ease both; }

.ec-result {
  margin-top: 14px;
  padding: 14px;
  border-radius: 13px;
  border: 1px solid var(--border);
  background: var(--soft-fg);
  animation: detailRise 0.28s ease both;
}
.ec-result.tone-good { background: linear-gradient(150deg, rgba(16, 185, 129, 0.1), var(--card)); border-color: rgba(16, 185, 129, 0.25); }
.ec-result.tone-bad { background: linear-gradient(150deg, rgba(239, 68, 68, 0.09), var(--card)); border-color: rgba(239, 68, 68, 0.22); }
.ec-result-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-bottom: 8px; }
.ec-result-head span { font-size: 10px; font-weight: 800; letter-spacing: 0.6px; color: #047857; }
.ec-result.tone-bad .ec-result-head span { color: #b91c1c; }
.ec-result-head em { font-style: normal; font-size: 9px; color: var(--text-light); }
.ec-result .ec-note { font-size: 14px; line-height: 1.9; color: var(--text); padding-left: 10px; border-left: 3px solid rgba(16, 185, 129, 0.45); }
.ec-result.tone-bad .ec-note { border-left-color: rgba(239, 68, 68, 0.45); }
.ec-progress-hint { margin-top: 12px; font-size: 10px; color: var(--text-light); text-align: center; }
.ec-next-btn { width: 100%; margin-top: 10px; }
.event-card.tone-vacation::before { background: linear-gradient(90deg, #1b66c9, #38bdf8, #f59e0b); }
.event-card.tone-license::before { background: linear-gradient(90deg, #16a34a, #84cc16, #f59e0b); }
.event-card.tone-gala::before { background: linear-gradient(90deg, #db2777, #f472b6, #f59e0b); }
.event-card.tone-main::before { background: linear-gradient(90deg, #1b66c9, #38bdf8); }

.month-summary { margin-top: 10px; }
.ms-hero {
  position: relative;
  overflow: hidden;
  padding: 18px;
  border-radius: 16px;
  background:
    radial-gradient(200px 120px at 100% 0%, rgba(245, 158, 11, 0.18), transparent 70%),
    linear-gradient(150deg, rgba(56, 189, 248, 0.14), rgba(16, 185, 129, 0.08) 55%, var(--card));
  border: 1px solid var(--border);
  animation: detailRise 0.3s ease both;
}
.ms-kicker { font-size: 9px; letter-spacing: 1.5px; color: var(--text-light); }
.ms-hero h3 { margin: 5px 0 0; font-size: 24px; letter-spacing: 0.3px; }
.ms-hero p { margin: 6px 0 0; font-size: 11px; line-height: 1.7; color: var(--text-sub); }
.ms-hero-bar { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin-top: 12px; padding-top: 10px; border-top: 1px dashed var(--border); font-size: 10px; color: var(--text-sub); }
.ms-hero-bar b { font-size: 21px; font-variant-numeric: tabular-nums; }
.ms-hero-bar b.up { color: #047857; }
.ms-hero-bar b.down { color: #b91c1c; }
.ms-ledger {
  margin-top: 9px;
  border-radius: 14px;
  background: var(--card);
  border: 1px solid var(--border);
  overflow: hidden;
}
.ms-ledger > div {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 10px;
  padding: 10px 13px;
  border-bottom: 1px dashed var(--border);
  font-size: 11px;
  color: var(--text-sub);
}
.ms-ledger > div:last-child { border-bottom: none; }
.ms-ledger b { font-size: 13px; font-variant-numeric: tabular-nums; }
.ms-ledger .net { background: var(--soft-fg); font-weight: 800; color: var(--text); }
.ms-ledger b.up, .rl-item em.up { color: #047857; }
.ms-ledger b.down, .rl-item em.down { color: #b91c1c; }
.ms-bars { margin-top: 9px; padding: 11px 13px; border-radius: 11px; background: var(--card); border: 1px solid var(--border); }
.ms-bar-row { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 8px; font-size: 9px; color: var(--text-light); }
.ms-bar { height: 8px; border-radius: 999px; background: #fee2e2; overflow: hidden; }
.ms-bar i { display: block; height: 100%; border-radius: 999px; background: linear-gradient(90deg, #10b981, #38bdf8); transition: width 0.3s; }
.ms-cash { margin-top: 10px; font-size: 12px; color: var(--text-sub); }
.ms-cash b { font-size: 17px; color: var(--text); font-variant-numeric: tabular-nums; }
.ms-cash span { font-size: 9px; color: var(--text-light); }
.ms-delta { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 9px; }
.ms-log { display: flex; flex-direction: column; gap: 8px; margin-top: 11px; }
.ms-log-item { padding: 11px 13px; border-radius: 11px; background: var(--card); border: 1px solid var(--border); }
.ms-log-item b { display: block; font-size: 13px; }
.ms-log-item span { display: block; margin-top: 2px; font-size: 11px; color: var(--primary); }
.ms-log-item small { display: block; margin-top: 4px; font-size: 10px; line-height: 1.7; color: var(--text-sub); }
.ms-next {
  display: flex;
  align-items: baseline;
  gap: 7px;
  flex-wrap: wrap;
  margin-top: 11px;
  padding: 11px 13px;
  border-radius: 11px;
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.08), rgba(16, 185, 129, 0.06)), var(--soft-fg);
  border: 1px solid var(--border);
  font-size: 10px;
  color: var(--text-sub);
}
.ms-next span { font-size: 9px; color: var(--text-light); }
.ms-next b { font-size: 13px; color: var(--text); }
.ms-next em { font-style: normal; font-size: 9px; color: var(--text-light); margin-left: auto; }
.ms-settle { margin-top: 9px; padding: 9px 11px; border-radius: 10px; font-size: 10px; line-height: 1.7; }
.ms-settle.danger { background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; }
.ms-settle.good { background: #ecfdf5; border: 1px solid #a7f3d0; color: #047857; }

.review-ledger { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 5px; margin-top: 10px; }
.rl-item { padding: 8px 5px; border-radius: 9px; background: var(--card); border: 1px solid var(--border); text-align: center; min-width: 0; }
.rl-item span { display: block; font-size: 8px; color: var(--text-light); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rl-item b { display: block; margin-top: 2px; font-size: 9px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rl-item em { display: block; margin-top: 2px; font-style: normal; font-size: 9px; font-weight: 800; font-variant-numeric: tabular-nums; }

@media (max-width: 520px) {
  .budget-card {
    grid-template-columns: 36px minmax(0, 1fr);
    grid-template-areas:
      'emoji main'
      'side side';
    gap: 8px 10px;
    padding: 12px;
  }
  .bc-emoji { width: 36px; height: 36px; font-size: 20px; }
  .bc-side {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-top: 7px;
    border-top: 1px dashed var(--border);
  }
  .bc-net { align-items: flex-start; }
  .bc-state { margin-left: auto; }
  .bc-main small { font-size: 10.5px; line-height: 1.7; }
  .book-hero { grid-template-columns: 40px minmax(0, 1fr); gap: 10px; padding: 14px; }
  .book-hero-mark { width: 40px; height: 40px; font-size: 20px; }
  .book-hero > .btn { grid-column: 1 / -1; width: 100%; }
  .book-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 360px) {
  .major-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ending-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .detail-toolbar .btn { min-width: 60px; }
  .detail-hud { flex-direction: column; gap: 3px; }
  .detail-hud span:last-child { margin-left: 0; }
  .guide-card { padding: 14px; }
  .guide-head { flex-direction: column; }
  .bc-title { font-size: 13px; }
  .bc-side { flex-wrap: wrap; }
  .play-hud { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .play-hud > div:last-child { grid-column: span 2; }
  .month-dots em { font-size: 7px; }
  .review-ledger { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .event-card.hoi .ec-title { font-size: 20px; }
  .event-card.hoi .ec-text { font-size: 13px; }
}


/* 完整版属性行在右下角，避免全站智能体悬浮球遮挡数值；底部导航仍有智能体入口。 */
:global(.cd-fab) { display: none !important; }

/* ---------- 性别选择 ---------- */
.gender-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 8px; }
.gender-btn { padding: 11px 10px; border-radius: 11px; border: 1px solid var(--border); background: var(--card); color: var(--text); font-family: inherit; cursor: pointer; text-align: left; transition: transform 0.18s ease, border-color 0.18s ease, background 0.18s ease; }
.gender-btn:hover { transform: translateY(-1px); border-color: var(--primary); }
.gender-btn.active { border-color: var(--primary); background: linear-gradient(150deg, var(--primary-soft), var(--card)); box-shadow: 0 0 0 1px var(--primary); }
.gender-btn b { display: block; font-size: 13px; }
.gender-btn span { display: block; margin-top: 3px; font-size: 10px; color: var(--text-light); }
.gender-note { margin-top: 7px; font-size: 10px; line-height: 1.7; color: var(--text-light); }
.loan-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 8px; }
.loan-card { padding: 12px 11px; border-radius: 12px; border: 1px solid var(--border); background: var(--card); color: var(--text); font-family: inherit; cursor: pointer; text-align: left; transition: transform 0.18s ease, border-color 0.18s ease, background 0.18s ease; }
.loan-card:hover { transform: translateY(-1px); border-color: var(--primary); }
.loan-card.active { border-color: var(--primary); background: linear-gradient(150deg, var(--primary-soft), var(--card)); box-shadow: 0 0 0 1px var(--primary); }
.loan-card b { display: block; font-size: 12.5px; }
.loan-card span { display: block; margin-top: 4px; font-size: 10px; line-height: 1.65; color: var(--text-sub); }
.loan-card em { display: block; margin-top: 5px; font-style: normal; font-size: 9px; font-weight: 800; color: var(--primary); }
.gender-modal { max-width: 340px; text-align: center; }
.gm-emoji { font-size: 36px; line-height: 1.1; }
.gm-text { margin: 10px 0 0; padding: 11px 12px; border-radius: 11px; background: var(--soft-fg); border: 1px solid var(--border); font-size: 12px; line-height: 1.85; color: var(--text); text-align: left; }
.gm-note { margin: 9px 0 0; font-size: 10px; line-height: 1.7; color: var(--text-light); }

/* ---------- 结局结算 · 雷达图 ---------- */
.ending-hero-xl { padding: 24px 20px 22px; animation: detailRise 0.35s ease both; }
.eh-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.eh-badge { padding: 3px 9px; border-radius: 999px; background: rgba(255, 255, 255, 0.55); border: 1px solid var(--border); font-size: 9px; font-weight: 800; color: var(--text-sub); }
.ending-hero-xl .eh-emoji { margin-top: 8px; font-size: 54px; }
.ending-hero-xl .eh-title { font-size: 25px; letter-spacing: 0.5px; }
.ending-hero-xl .eh-desc { margin-top: 12px; font-size: 13px; line-height: 2; }
.ai-summary {
  position: relative;
  overflow: hidden;
  margin-top: 12px;
  padding: 15px 16px 13px;
  border-radius: 15px;
  border: 1px solid rgba(27, 102, 201, 0.18);
  background: linear-gradient(150deg, rgba(56, 189, 248, 0.11), rgba(27, 102, 201, 0.06) 55%, var(--card));
}
.ai-summary-head { display: flex; align-items: center; gap: 7px; color: var(--primary); font-size: 10px; }
.ai-summary-head b { font-size: 12px; letter-spacing: 0.5px; }
.ai-summary-head em { margin-left: auto; font-style: normal; font-size: 9px; color: var(--text-light); }
.ai-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--primary);
  box-shadow: 0 0 0 3px rgba(27, 102, 201, 0.12);
  animation: aiPulse 2s ease-in-out infinite;
}
@keyframes aiPulse {
  0%, 100% { box-shadow: 0 0 0 3px rgba(27, 102, 201, 0.12); opacity: 0.85; }
  50% { box-shadow: 0 0 0 6px rgba(27, 102, 201, 0.04); opacity: 1; }
}
.ai-summary p { margin: 10px 0 0; font-size: 12.5px; line-height: 2; color: var(--text); text-align: justify; }
.ai-summary-foot { margin-top: 8px; font-size: 9px; color: var(--text-light); }
.eh-meta { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 14px; }
.eh-meta span { padding: 4px 9px; border-radius: 999px; background: rgba(255, 255, 255, 0.5); border: 1px solid var(--border); font-size: 9px; font-weight: 700; color: var(--text-sub); }
.eh-keywords { display: flex; flex-wrap: wrap; justify-content: center; gap: 5px; margin-top: 9px; }
.eh-keywords span { padding: 3px 8px; border-radius: 7px; background: rgba(27, 102, 201, 0.08); border: 1px dashed rgba(27, 102, 201, 0.28); font-size: 9px; font-weight: 700; color: var(--primary); }
.ending-panel { margin-top: 12px; padding: 14px; border-radius: 15px; background: var(--card); border: 1px solid var(--border); animation: detailRise 0.32s ease both; }
.ep-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
.ep-head > div { display: flex; flex-direction: column; gap: 3px; }
.ep-head b { font-size: 13px; }
.ep-head span { font-size: 9px; color: var(--text-light); }
.ep-tag { flex: none; padding: 3px 8px; border-radius: 999px; background: var(--primary-soft); color: var(--primary); font-size: 9px; font-weight: 800; }
.gp-lead { margin: 10px 0 0; font-size: 11px; line-height: 1.85; color: var(--text-sub); }
.gp-people { display: flex; flex-direction: column; gap: 7px; margin-top: 10px; }
.gp-person { display: flex; gap: 9px; padding: 10px; border-radius: 11px; background: var(--soft-fg); border: 1px solid var(--border); }
.gp-emoji { flex: none; width: 32px; height: 32px; border-radius: 9px; display: grid; place-items: center; background: var(--card); border: 1px solid var(--border); font-size: 17px; }
.gp-person b { display: block; font-size: 11px; }
.gp-person p { margin: 3px 0 0; font-size: 10px; line-height: 1.7; color: var(--text-sub); }
.radar-wrap { display: grid; grid-template-columns: minmax(0, 1fr) 92px; gap: 6px; align-items: center; margin-top: 6px; }
.radar-svg { width: 100%; height: auto; max-height: 250px; overflow: visible; }
.radar-ring { fill: none; stroke: var(--border); stroke-width: 1; }
.radar-axis { stroke: var(--border); stroke-width: 1; }
.radar-value { fill: rgba(27, 102, 201, 0.16); stroke: var(--primary); stroke-width: 2; stroke-linejoin: round; }
.radar-dot { fill: var(--primary); stroke: var(--card); stroke-width: 1; }
.radar-label { font-size: 9px; font-weight: 800; fill: var(--text-sub); }
.radar-note { display: flex; flex-direction: column; gap: 5px; font-size: 9px; line-height: 1.65; color: var(--text-light); }
.radar-note b { font-size: 11px; color: var(--text-sub); }
.ending-readout { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; margin-top: 10px; }
.er-item { padding: 9px 9px 8px; border-radius: 10px; background: var(--soft-fg); border: 1px solid var(--border); display: flex; flex-direction: column; gap: 1px; }
.er-item .er-ico { font-size: 13px; }
.er-item b { font-size: 16px; line-height: 1.25; color: var(--primary); }
.er-item em { font-style: normal; font-size: 9px; font-weight: 700; color: var(--text-sub); }
.er-item small { font-size: 8px; line-height: 1.5; color: var(--text-light); }
.er-item.warn { background: linear-gradient(150deg, rgba(239, 68, 68, 0.09), var(--soft-fg)); border-color: rgba(239, 68, 68, 0.25); }
.er-item.warn b { color: #dc2626; }
.ending-story p { margin: 9px 0 0; font-size: 12px; line-height: 2.05; color: var(--text-sub); text-indent: 2em; }
.ending-story p.lead { margin-top: 8px; color: var(--text); font-weight: 600; text-indent: 0; padding-left: 10px; border-left: 3px solid var(--primary); }
.mod-warning { margin-top: 12px; padding: 9px 11px; border-radius: 10px; background: rgba(245, 158, 11, 0.1); border: 1px solid rgba(245, 158, 11, 0.3); font-size: 10px; line-height: 1.7; color: #b45309; }
.extend-invite { margin-top: 12px; padding: 14px; border-radius: 15px; background: linear-gradient(150deg, rgba(56, 189, 248, 0.12), var(--card)); border: 1px solid var(--border); }
.ei-head { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; }
.ei-head b { font-size: 13px; }
.ei-head span { font-size: 9px; color: var(--text-light); }
.extend-invite p { margin: 7px 0 11px; font-size: 11px; line-height: 1.85; color: var(--text-sub); }
.extend-invite .btn { width: 100%; }
.extend-break-actions { display: flex; flex-direction: column; gap: 8px; margin-top: 14px; }
.extend-break-actions .btn { width: 100%; }

@media (max-width: 420px) {
  .radar-wrap { grid-template-columns: minmax(0, 1fr); }
  .radar-note { flex-direction: row; justify-content: space-between; gap: 10px; }
  .ending-readout { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .eh-badge { display: none; }
}
@media (hover: none) {
  .major-card:hover, .year-btn:hover, .ec-choice:hover, .budget-card:hover,
  .gender-btn:hover, .loan-card:hover, .guide-cta:hover, .book-item.got:hover {
    transform: none;
    border-color: var(--border);
    box-shadow: none;
  }
}
@media (max-width: 430px) {
  .detail-root { padding-bottom: calc(92px + env(safe-area-inset-bottom, 0px)); }
  .detail-hero { padding: 18px 16px; border-radius: 16px; }
  .dh-title { font-size: 21px; }
  .dh-sub { font-size: 11px; line-height: 1.7; }
  .dh-note { font-size: 11px; line-height: 1.78; }
  .detail-sec { margin: 15px 0 8px; font-size: 13px; }
  .major-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
  .major-card { padding: 9px 10px; }
  .major-card b { font-size: 12px; }
  .detail-actions { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 7px; }
  .detail-actions .btn { min-width: 0; width: 100%; }
  .detail-actions .btn.accent { grid-column: 1 / -1; }
  .event-card.hoi { padding: 16px 14px 14px; border-radius: 16px; }
  .event-card.hoi .ec-title { font-size: 20px; padding-right: 44px; }
  .event-card.hoi .ec-text { font-size: 14px; line-height: 1.94; text-indent: 1.6em; }
  .ec-choice { padding: 11px 12px; }
  .ec-choice .ec-t { font-size: 13.5px; }
  .ec-emoji { width: 36px; height: 36px; font-size: 19px; top: 12px; right: 12px; }
  .exam-top { flex-direction: column; gap: 4px; }
  .exam-formula { text-align: left; }
  .month-top { align-items: flex-start; }
  .mt-title { font-size: 22px; }
  .detail-toolbar .btn { min-width: 64px; }
}
@media (max-width: 360px) {
  .detail-hero { padding: 16px 14px; }
  .dh-title { font-size: 19px; }
  .detail-actions { grid-template-columns: 1fr; }
  .detail-actions .btn.accent { grid-column: auto; }
  .event-card.hoi .ec-title { font-size: 18px; }
  .event-card.hoi .ec-text { font-size: 13.5px; }
  .exam-top b { font-size: 24px; }
  .ending-hero-xl { padding: 20px 15px; }
  .ending-hero-xl .eh-title { font-size: 22px; }
  .ending-readout { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .gender-row { grid-template-columns: 1fr; }
  .loan-row { grid-template-columns: 1fr; }
}
</style>
