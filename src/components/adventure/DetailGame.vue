<!-- @模块：src/components/adventure/DetailGame.vue —— 青大模拟器 -->
<script setup>
/**
 * 青大模拟器（v3 重构）
 * - 配置页只选性别 / 入学年级 / 家乡；专业、生活费、贷款、新生群、暑假安排、开学准备都在「高考后暑假」完成
 * - 月度经济 + 属性边际递减 + 月末自然回落；期末 / 综测 / 奖学金 / 补考重修 / 四六级 / 驾照 / 考研推免考公全部状态化
 * - 事件默认一次性（state.seen）；机制事件由状态驱动；路线在大三下锁定，结局与去向强联动
 */
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import {
  DETAIL_MAJORS, DETAIL_YEARS, DETAIL_STAGES,
  DETAIL_ATTRS, majorById, yearById, phdLabel, masterLabel, phdEligible,
  stagesForMajor, totalStagesFor
} from '../../data/adventureMajors.js'
import { drawMonthEvents, redrawRandomEvents, eventById, eventSeenKey } from '../../data/adventureEvents.js'
import {
  monthMeta, totalMonthsFor, allowanceFor, fixedCostFor, budgetPlansFor,
  MONTHS_PER_TERM, licenseStepFor, MONTH_LABELS,
  ECONOMY, TERM_SCHOLARSHIPS, YEAR_SCHOLARSHIPS,
  startupBonusFor, dormFeeFor, loanArrivalFor, semesterCompAfter, compBreakdown,
  examScoreFor, examRankFor, licenseMaxBatch, licenseRemaining, isHomeClassTerm
} from '../../data/adventureMonths.js'
import {
  OPENING_CASH, ALLOWANCE_TIERS, NEWBIE_GROUP_OPTIONS, SUMMER_PLANS, PREP_OPTIONS,
  STARTUP_DIRECTIONS,
  MAJOR_ADMISSION_LINES, admissionLineOf, admissionRankOf, admissionNameOf, isArtAdmission,
  scoreRank2020, GAOKAO_2020,
  rollGaokaoScore, admissionGap, admissionVerdict, admissionJoke,
  GAOKAO_REACTIONS
} from '../../data/adventureStartup.js'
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
  TRAVEL_SPOTS, TRAVEL_GROUPS, TRAVEL_TIERS, travelSpotById, travelGroupById,
  drawTravelSpots, travelCompletion, travelProgress, revisitEffects
} from '../../data/adventureTravelSpots.js'
import {
  HOMETOWNS, hometownById, hometownFare, campusOf,
  CET_FEE, CET_TRANSPORT, CET_SEAT_RATE, CET_PASS,
  cetLevelLabel, rollCetScore, cetPassed, cet6Locked, cetSummary, cetEstimate, cetIsRetake,
  resolveCareerOutcome, routeLabel, inferRoute, evaluateBaoyan, rollKaoyanResult,
  rollKaoyanRetest, kaoyanLineFor, rollCivilExam, kaoyanPrepScore
} from '../../data/adventureCareer.js'

const props = defineProps({
  backLabel: { type: String, default: '回简单版' },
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

const STARTUP_STEPS = [
  { id: 'score', label: '查分选专业', emoji: '📝' },
  { id: 'admission', label: '录取', emoji: '📨' },
  { id: 'allowance', label: '生活费', emoji: '💰' },
  { id: 'loan', label: '助学贷款', emoji: '🏦' },
  { id: 'group', label: '新生群', emoji: '💬' },
  { id: 'summer', label: '暑假安排', emoji: '🏖️' },
  { id: 'direction', label: '毕业方向', emoji: '🧭' },
  { id: 'license', label: '驾照', emoji: '🚗' },
  { id: 'prep', label: '开学准备', emoji: '🎒' }
]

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

const ATTR_LABELS = { study: '学业', social: '社交', body: '体力', mind: '心态', skill: '技能', experience: '阅历', anxiety: '焦虑' }

const COURSE_NAMES = {
  cs: ['高等数学', '数据结构与算法'],
  clinical: ['系统解剖学', '生理学'],
  textile: ['纺织材料学', '工程力学'],
  auto: ['电路原理', '自动控制原理'],
  law: ['民法总论', '刑法分论'],
  econ: ['微观经济学', '计量经济学'],
  chinese: ['中国古代文学', '现代汉语'],
  english: ['综合英语', '英汉翻译'],
  math: ['数学分析', '高等代数'],
  material: ['材料科学基础', '物理化学'],
  pharm: ['药物化学', '药理学'],
  electrical: ['电路', '电机学'],
  edu: ['教育学原理', '儿童发展心理学'],
  music: ['和声学', '中外音乐史']
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, Number(n) || 0))
}

function newAttrs(major) {
  const a = { study: 40, social: 40, body: 40, mind: 50, skill: 40, experience: 10, anxiety: 20 }
  for (const k of Object.keys(major?.bonus || {})) a[k] = clamp(a[k] + major.bonus[k], 0, 100)
  return a
}

function defaultStartup(year = 0) {
  return {
    step: 'score',
    date: Number(year) === 2020 ? '7 月 10 日' : '6 月 10 日',
    score: 0,
    scoreRolled: false,
    scoreReaction: '',
    majorChoice: '',
    admission: null,
    allowanceTier: 'normal',
    loan: false,
    group: null,
    groupNote: '',
    summerPlan: null,
    summerNote: '',
    direction: null,
    directionNote: '',
    license: null,
    licenseNote: '',
    prep: null,
    prepNote: '',
    flash: ''
  }
}

function defaultGraduation() {
  return {
    active: false,
    stage: 'draw',
    ticket: '',
    result: '',
    title: '',
    detail: '',
    risk: false,
    drawDone: false,
    drawJoin: false,
    won: null,
    followDone: false,
    follow: ''
  }
}

function defaultCet() {
  return {
    cet4: 0, cet6: 0, cet4PassStage: 0, cet6PassStage: 0, attempts: 0,
    signupStage: 0, pending: [], lastReveal: null
  }
}

function defaultBaoyan() {
  return { done: false, qualified: false, target: '', tier: '', reasons: [], score: 0, fallbackDone: false, fallback: '' }
}

function defaultKaoyan() {
  return {
    examTaken: false, scoreReady: false, result: null, retestDone: false,
    admitted: false, adjusted: false, adjustDone: false, quit: false, second: false,
    retest: null, fallback: '', adjustNote: ''
  }
}

function defaultCivil() {
  return { done: false, mode: '', passed: false, skipped: false, chance: 0, note: '' }
}

function defaultJob() {
  return { offer: false, company: '', source: '', salary: 0 }
}

function defaultState() {
  return {
    version: 3,
    phase: 'config',
    majorId: 'cs',
    year: 0,
    gender: 'male',
    stage: 1,
    month: 1,
    absMonth: 1,
    attrs: { study: 40, social: 40, body: 40, mind: 50, skill: 40, experience: 10, anxiety: 20 },
    money: OPENING_CASH,
    research: 0,
    flags: [],
    seen: [],
    log: [],
    ledger: [],
    monthStartAttrs: null,
    monthStartMoney: OPENING_CASH,
    monthStartResearch: 0,
    budgetNote: '',
    restNote: '',
    monthSettleNotes: [],
    monthSettledFor: null,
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
    romance: { met: false, level: 0, stage: 0, note: '' },
    gradPhoto: null,
    takeoutVigilance: 0,
    lastBudget: '',
    cookMonths: 0,
    cookSaved: 0,
    cet: defaultCet(),
    cetPicker: null,
    travelSpots: [],
    travelPick: null,
    lotteryBuys: 0,
    lotteryWins: 0,
    lotteryBest: 0,
    partyCount: 0,
    lotteryPointer: 0,
    endingId: '',
    graduation: defaultGraduation(),
    extendedRoute: '',
    extendedStage: 0,
    extendedLog: [],
    license: { step: 0, passed: false, fails: 0, enrolled: false, fundedBy: '' },
    loan: false,
    loanDebt: 0,
    allowanceTier: 'normal',
    startup: defaultStartup(),
    completedStartup: false,
    comprehensive: 40,
    volunteerHours: 0,
    scholarships: [],
    termScholarship: null,
    yearScholarship: null,
    scholarshipReason: '',
    yearScholarshipReason: '',
    termExam: null,
    compBreakdown: null,
    compHistory: [],
    lastVolunteer: 0,
    rewardsSettled: false,
    dormCookMonths: 0,
    dormRaids: 0,
    makeupPending: [],
    unresolvedFailed: 0,
    retakeCount: 0,
    termFailed: 0,
    examNoise: 0,
    attendance: 75,
    baoyan: defaultBaoyan(),
    kaoyan: defaultKaoyan(),
    civil: defaultCivil(),
    job: defaultJob(),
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

function routeFromFlags(flags) {
  const has = (x) => (flags || []).includes(x)
  if (has('route_baoyan')) return 'baoyan'
  if (has('route_kaoyan_self')) return 'kaoyan_self'
  if (has('route_kaoyan_out')) return 'kaoyan_out'
  if (has('give_up')) return 'give_up'
  if (has('route_chill')) return 'chill'
  if (has('route_job')) return 'job'
  return ''
}

function normalizeState(saved) {
  const base = defaultState()
  if (!saved || typeof saved !== 'object') return base
  const version = Number(saved.version) || 0
  if (version < 2) return base
  const out = { ...base, ...saved }
  out.version = 3
  out.attrs = { ...base.attrs, ...(saved.attrs || {}) }
  out.flags = (Array.isArray(saved.flags) ? saved.flags : []).filter((x) => x !== 'love')
  delete out.partner
  delete out.partnerAt
  out.seen = Array.isArray(saved.seen) ? Array.from(new Set(saved.seen.map((x) => String(x).replace(/@y\d+$/, '')))) : []
  out.log = Array.isArray(saved.log) ? saved.log : []
  out.queue = Array.isArray(saved.queue) ? saved.queue.filter((id) => eventById(id)) : []
  out.ledger = Array.isArray(saved.ledger) ? saved.ledger : []
  out.startup = { ...defaultStartup(saved.year), ...(saved.startup && typeof saved.startup === 'object' ? saved.startup : {}) }
  if (!out.startup.majorChoice && Array.isArray(out.startup.prefs) && out.startup.prefs.length) {
    out.startup.majorChoice = out.startup.prefs[0]
  }
  if (!out.startup.majorChoice && out.startup.step !== 'score' && out.majorId) out.startup.majorChoice = out.majorId
  if (out.startup.step === 'prefs') out.startup.step = 'score'
  delete out.startup.prefs
  delete out.startup.obeyAdjust
  out.startup.date = Number(saved.year) === 2020 ? '7 月 10 日' : '6 月 10 日'
  out.graduation = { ...defaultGraduation(), ...(saved.graduation && typeof saved.graduation === 'object' ? saved.graduation : {}) }
  if (saved.phase === 'graduation') out.phase = 'ending'
  out.phase = out.phase === 'graduation' ? 'ending' : out.phase
  out.license = { ...base.license, ...(saved.license && typeof saved.license === 'object' ? saved.license : {}) }
  if ((out.flags || []).includes('license_enrolled')) out.license.enrolled = true
  if (out.license.passed) out.license.step = 4
  out.cet = { ...defaultCet(), ...(saved.cet && typeof saved.cet === 'object' ? saved.cet : {}) }
  out.cet.pending = Array.isArray(saved.cet?.pending) ? saved.cet.pending.filter((x) => x && x.level) : []
  out.cetPicker = saved.cetPicker && Array.isArray(saved.cetPicker.levels) && saved.cetPicker.levels.length ? saved.cetPicker : null
  out.baoyan = { ...defaultBaoyan(), ...(saved.baoyan && typeof saved.baoyan === 'object' ? saved.baoyan : {}) }
  out.kaoyan = { ...defaultKaoyan(), ...(saved.kaoyan && typeof saved.kaoyan === 'object' ? saved.kaoyan : {}) }
  out.civil = { ...defaultCivil(), ...(saved.civil && typeof saved.civil === 'object' ? saved.civil : {}) }
  out.job = { ...defaultJob(), ...(saved.job && typeof saved.job === 'object' ? saved.job : {}) }
  out.makeupPending = Array.isArray(saved.makeupPending) ? saved.makeupPending : []
  out.monthSettleNotes = Array.isArray(saved.monthSettleNotes) ? saved.monthSettleNotes : []
  out.scholarships = Array.isArray(saved.scholarships) ? saved.scholarships : []
  out.travelSpots = Array.isArray(saved.travelSpots) ? saved.travelSpots.filter((x) => travelSpotById(x)) : []
  out.travelPick = saved.travelPick && typeof saved.travelPick === 'object' ? { eventId: saved.travelPick.eventId, choiceIndex: saved.travelPick.choiceIndex } : null
  out.quiz = saved.quiz && Array.isArray(saved.quiz.questions) && saved.quiz.questions.length ? saved.quiz : null
  out.hometown = typeof saved.hometown === 'string' ? saved.hometown : 'default'
  out.route = typeof saved.route === 'string' && saved.route ? saved.route : routeFromFlags(out.flags)
  out.dormPlan = saved.dormPlan || 'normal'
  out.dormMood = saved.dormMood == null ? 70 : clamp(saved.dormMood, 0, 100)
  out.familyScore = saved.familyScore == null ? 60 : clamp(saved.familyScore, 0, 100)
  out.romance = {
    met: false, level: 0, stage: 0, note: '',
    ...(saved.romance && typeof saved.romance === 'object' ? saved.romance : {})
  }
  out.romance.level = clamp(out.romance.level, 0, 6)
  out.romance.stage = Math.max(0, Number(out.romance.stage) || 0)
  out.cookMonths = Math.max(0, Number(saved.cookMonths) || 0)
  out.cookSaved = Math.max(0, Number(saved.cookSaved) || 0)
  out.lotteryBuys = Math.max(0, Number(saved.lotteryBuys) || 0)
  out.lotteryWins = Math.max(0, Number(saved.lotteryWins) || 0)
  out.lotteryBest = Math.max(0, Number(saved.lotteryBest) || 0)
  out.partyCount = Math.max(0, Number(saved.partyCount) || 0)
  out.lotteryPointer = Math.max(0, Number(saved.lotteryPointer) || 0)
  out.loan = !!saved.loan
  out.loanDebt = Number(saved.loanDebt) || 0
  out.allowanceTier = ECONOMY.allowanceTiers[saved.allowanceTier] ? saved.allowanceTier : (ECONOMY.allowanceTiers[out.startup.allowanceTier] ? out.startup.allowanceTier : 'normal')
  if (out.phase === 'config' && saved.started) out.phase = saved.phase
  const safeMonth = monthMeta({ ...out, month: 1 })
  out.month = Math.min(safeMonth.maxMonth, Math.max(1, Number(saved.month) || 1))
  out.absMonth = Number(saved.absMonth) || (((Number(saved.stage) || 1) - 1) * MONTHS_PER_TERM + out.month)
  out.monthStartAttrs = saved.monthStartAttrs || null
  out.monthStartMoney = saved.monthStartMoney == null ? Number(saved.money) || 0 : Number(saved.monthStartMoney)
  out.monthStartResearch = saved.monthStartResearch == null ? Number(saved.research) || 0 : Number(saved.monthStartResearch) || 0
  out.extendedLog = Array.isArray(saved.extendedLog) ? saved.extendedLog : []
  out.gradPhoto = saved.gradPhoto && typeof saved.gradPhoto === 'object' ? saved.gradPhoto : null
  out.comprehensive = Number(saved.comprehensive) || 0
  out.compHistory = Array.isArray(saved.compHistory) ? saved.compHistory.map(Number).filter((x) => Number.isFinite(x) && x > 0) : []
  out.volunteerHours = Number(saved.volunteerHours ?? saved.termVolunteer) || 0
  return out
}

function loadState() {
  return normalizeState(getJson(STATE_KEY, null))
}

const state = ref(loadState())
const phase = ref(state.value.phase || 'config')
const meta = ref(loadMeta())
const classicEndings = ref(Array.isArray(getJson(CLASSIC_KEY, [])) ? getJson(CLASSIC_KEY, []) : [])
const selectedMajor = ref(state.value.majorId || 'cs')
const selectedYear = ref(state.value.year == null ? 0 : state.value.year)
const selectedGender = ref(state.value.gender || 'male')
const selectedLoan = ref(false)
const selectedHometown = ref(state.value.hometown || 'default')
const showLaiwu = ref(false)
const showTravel = ref(false)
const showGenderTip = ref(false)
const showExtendConfirm = ref(false)
const bookGroup = ref('graduate')
const bookReturn = ref('play')
const showModifier = ref(false)
const showRestart = ref(false)
const posterUrl = ref('')
let posterCanvas = null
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
const startup = computed(() => state.value.startup || defaultStartup(state.value.year))
const startupStepIndex = computed(() => Math.max(0, STARTUP_STEPS.findIndex((s) => s.id === startup.value.step)))
const startupStepInfo = computed(() => STARTUP_STEPS[startupStepIndex.value] || STARTUP_STEPS[0])
const startupDateLabel = computed(() => Number(state.value.year) === 2020 ? '7 月 10 日' : '6 月 10 日')
const startupScore = computed(() => Number(startup.value.score) || 0)
const startupAdmission = computed(() => startup.value.admission || null)
const startupScoreRank = computed(() => scoreRank2020(startupScore.value))
const startupLoan = computed(() => !!startup.value.loan)
const startupTier = computed(() => ALLOWANCE_TIERS.find((t) => t.id === startup.value.allowanceTier) || ALLOWANCE_TIERS[1])

const monthInfo = computed(() => monthMeta(state.value))
const totalMonthCount = computed(() => totalMonthsFor(totalStages.value))
const maxMonth = computed(() => monthInfo.value.maxMonth)

function monthLabelFor(stage, month) {
  const st = Number(stage) || 1
  const m = Number(month) || 1
  if (st >= totalStages.value && st % 2 === 0) {
    return ['3 月', '4 月', '5 月', '6 月 · 毕业'][Math.max(0, Math.min(3, m - 1))]
  }
  const labels = st % 2 === 1 ? MONTH_LABELS.fall : MONTH_LABELS.spring
  return labels[m - 1] || (m + ' 月')
}
const termMonths = computed(() => Array.from({ length: maxMonth.value }, (_, i) => i + 1))
const termMonthLabels = computed(() => termMonths.value.map((m) => monthLabelFor(state.value.stage, m)))

function calendarDateOf(state) {
  const y = Number(state?.year) || 0
  const stage = Number(state?.stage) || 1
  const month = Number(state?.month) || 1
  const meta = monthMeta(state)
  if (!y) return { year: 0, month: 0, label: '' }
  if (meta.isVacation) {
    if (meta.isWinter) return { year: y + Math.ceil(stage / 2), month: 1, label: (y + Math.ceil(stage / 2)) + ' 年 1 月 · 寒假' }
    return { year: y + stage / 2, month: 7, label: (y + stage / 2) + ' 年 7 月 · 暑假' }
  }
  const fall = stage % 2 === 1
  const m = fall ? 8 + month : month + 2
  return { year: y + Math.floor(stage / 2), month: m, label: (y + Math.floor(stage / 2)) + ' 年 ' + m + ' 月' }
}
const termLabel = computed(() => {
  const base = state.value.stage % 2 === 1 ? '秋季学期' : '春季学期'
  const cd = calendarDateOf(state.value)
  if (!cd.year) return base + ' · ' + monthInfo.value.label
  return cd.label + (isHomeClassTerm(state.value) ? ' · 居家网课' : '') + ' · ' + stageCfg.value.label
})

const progress = computed(() => {
  const total = totalMonthCount.value || 1
  const inner = state.value.queue.length
    ? Math.min(1, (state.value.currentIndex + (state.value.resultNote ? 0.5 : 0)) / state.value.queue.length)
    : (['month', 'review'].includes(phase.value) ? 1 : 0)
  const abs = Math.max(1, Number(state.value.absMonth) || 1)
  return Math.min(100, Math.round((((abs - 1) + inner) / total) * 100))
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
const familyTuition = computed(() => Math.ceil(totalStages.value / 2) * (ECONOMY.tuition + ECONOMY.dormFee))
const lifetimeFamily = computed(() => OPENING_CASH + (state.value.ledger || []).reduce((s, l) => s + (Number(l.allowance) || 0) + (Number(l.startup) || 0) + (Number(l.income) || 0), 0))
const lifetimeSpend = computed(() => (state.value.ledger || []).reduce((s, l) => s + (Number(l.tuition) || 0) + (Number(l.dorm) || 0) + (Number(l.fixed) || 0) + (Number(l.spend) || 0) + (Number(l.misc) || 0), 0))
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
  const out = DETAIL_ATTRS.map((a) => ({
    ...a,
    diff: (Number(state.value.attrs[a.k]) || 0) - (Number(base[a.k]) || 0)
  })).filter((a) => a.diff !== 0)
  const researchDiff = (Number(state.value.research) || 0) - (Number(state.value.monthStartResearch) || 0)
  if (researchDiff !== 0) out.push({ k: 'research', n: '科研', e: '🔬', diff: researchDiff })
  return out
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
  if (p.research) out.push({ k: 'research', label: '科研', icon: '🔬', value: p.research, tone: p.research > 0 ? 'up' : 'down' })
  if (p.research) out.push({ k: 'research', label: '科研', icon: '🔬', value: p.research, tone: 'up' })
  if (p.comp) out.push({ k: 'comp', label: '综测', icon: '🧮', value: p.comp, tone: 'up' })
  if (p.vol) out.push({ k: 'vol', label: '志愿', icon: '🕒', value: p.vol, tone: 'up', text: '+' + p.vol + ' 小时' })
  if (Array.isArray(p.extra)) {
    for (const x of p.extra) out.push(x)
  }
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
const budgetNow = computed(() => DETAIL_ATTRS.map((a) => ({ ...a, value: Number(state.value.attrs?.[a.k]) || 0 })))
const monthAllowance = computed(() => allowanceFor(state.value))
const monthFixed = computed(() => fixedCostFor(state.value))
const budgetExtra = computed(() => {
  const s = state.value
  const loanMonth = Number(s.stage) % 2 === 1 && Number(s.month) === 1 && !monthInfo.value.isVacation && !monthInfo.value.isFinalTerm
  const loan = !!s.loan && loanMonth
  return {
    startup: startupBonusFor(s),
    loanIn: loan ? ECONOMY.loanPerYear : 0,
    tuition: loan ? ECONOMY.tuition : 0,
    dorm: loan ? ECONOMY.dormFee : 0
  }
})
const monthAvailable = computed(() => monthAllowance.value - monthFixed.value + budgetExtra.value.startup + budgetExtra.value.loanIn - budgetExtra.value.tuition - budgetExtra.value.dorm)
const nextMonthInfo = computed(() => {
  const atTermEnd = Number(state.value.month) >= maxMonth.value
  const nextStage = Number(state.value.stage) + 1
  if (atTermEnd && nextStage > totalStages.value) return { month: maxMonth.value, stage: state.value.stage, label: '毕业结算', end: true }
  const m = atTermEnd ? 1 : Number(state.value.month) + 1
  const stage = atTermEnd ? Math.min(totalStages.value, nextStage) : Number(state.value.stage)
  return { month: m, stage, label: monthLabelFor(stage, m), end: false }
})
const nextMonthLabel = computed(() => {
  if (Number(state.value.month) >= maxMonth.value) {
    return Number(state.value.stage) >= totalStages.value ? '毕业结算' : '学期总结'
  }
  return '进入 ' + monthLabelFor(state.value.stage, Number(state.value.month) + 1)
})
const monthsLeft = computed(() => Math.max(0, totalMonthCount.value - (monthInfo.value.absMonth || 1)))
const nextAllowance = computed(() => allowanceFor({ ...state.value, month: nextMonthInfo.value.month, stage: nextMonthInfo.value.stage }))
const nextFixed = computed(() => fixedCostFor({ ...state.value, month: nextMonthInfo.value.month, stage: nextMonthInfo.value.stage }))
const monthIncome = computed(() => (Number(currentLedger.value?.allowance) || 0) + (Number(currentLedger.value?.startup) || 0) + (Number(currentLedger.value?.loanIn) || 0) + (Number(currentLedger.value?.income) || 0) + Math.max(0, monthEventMoney.value))
const monthExpense = computed(() => (Number(currentLedger.value?.tuition) || 0) + (Number(currentLedger.value?.dorm) || 0) + (Number(currentLedger.value?.fixed) || 0) + (Number(currentLedger.value?.spend) || 0) + (Number(currentLedger.value?.misc) || 0) + Math.max(0, -monthEventMoney.value))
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
  if (m < 800) return { tone: 'danger', text: '💸 存款低于 800 元：月末焦虑 +3、心态 -1' }
  if (m >= 12000) return { tone: 'good', text: '💎 存款 ≥ 12000：月末焦虑 -2，但人情往来支出 100 元' }
  if (m >= 6000) return { tone: 'good', text: '💎 存款 ≥ 6000：月末焦虑 -1' }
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
const routeText = computed(() => routeLabel(state.value.route || routeFromFlags(state.value.flags)))
const routeTip = computed(() => {
  const r = state.value.route || routeFromFlags(state.value.flags)
  if (r === 'baoyan') return '保研线：学业 / 科研 / 综测三手抓，挂科或未清补考会直接失去推免资格。'
  if (r === 'kaoyan_self' || r === 'kaoyan_out') return '考研线：初试看学业、准备与状态，寒假出分后还有复试 / 调剂；焦虑 80+ 会反噬。'
  if (r === 'job') return '就业 / 考公线：技能、实习、面试和四六级是硬通货；选过考公资料还会在毕业学期迎来省考。'
  if (r === 'chill') return '慢生活：守住及格线，把时间还给自己。普通工作也可以过得很好。'
  if (r === 'give_up') return '随波逐流：学业和心态都在掉。先找回一个最小目标，哪怕只是明天去上课。'
  return '路线还没定。大三下（6 月）会填去向意向表，选定后除非明确放弃（如放弃考研转秋招），否则不能随意切换。'
})
const careerOutcome = computed(() => resolveCareerOutcome(state.value))
const travelDoneCount = computed(() => new Set(state.value.travelSpots || []).size)
const travelPercent = computed(() => travelCompletion(state.value.travelSpots))
const travelProgressInfo = computed(() => travelProgress(state.value.travelSpots))
const travelTierStats = computed(() => {
  const owned = new Set(state.value.travelSpots || [])
  return ['S', 'A', 'B', 'C'].map((t) => {
    const list = TRAVEL_SPOTS.filter((s) => s.tier === t)
    return { tier: t, short: (TRAVEL_TIERS[t] || TRAVEL_TIERS.B).short, color: (TRAVEL_TIERS[t] || TRAVEL_TIERS.B).color, done: list.filter((s) => owned.has(s.id)).length, total: list.length }
  })
})
const cetText = computed(() => cetSummary(state.value.cet) || '还没考')
const cetLockText = computed(() => cet6Locked(state.value) ? '六级刚过，这学期不能报名，隔一学期可刷分' : '')
function effectTextFor(e) {
  const parts = []
  for (const k of Object.keys(e || {})) {
    const v = Number(e[k]) || 0
    if (!v) continue
    if (k === 'research') parts.push('科研 ' + (v > 0 ? '+' : '') + v)
    else parts.push((ATTR_LABELS[k] || k) + ' ' + (v > 0 ? '+' : '') + v)
  }
  return parts.join(' · ')
}
const travelPickSpots = computed(() => {
  const owned = new Set(state.value.travelSpots || [])
  return drawTravelSpots(state.value.travelSpots).map((s) => {
    const isOwned = owned.has(s.id)
    const eff = isOwned ? revisitEffects(s.e) : s.e
    return { ...s, owned: isOwned, tierInfo: TRAVEL_TIERS[s.tier] || TRAVEL_TIERS.B, effects: eff, fxText: effectTextFor(eff) }
  })
})
const travelGroupsView = computed(() => {
  const owned = new Set(state.value.travelSpots || [])
  return TRAVEL_GROUPS.map((g) => {
    const spots = TRAVEL_SPOTS.filter((s) => s.group === g.id)
    return {
      ...g,
      total: spots.length,
      done: spots.filter((s) => owned.has(s.id)).length,
      spots: spots.map((s) => ({ ...s, owned: owned.has(s.id), tierInfo: TRAVEL_TIERS[s.tier] || TRAVEL_TIERS.B }))
    }
  })
})
const cetPickerLevel = computed(() => state.value.cetPicker?.levels?.[state.value.cetPicker?.cursor] || 'cet4')
const cetPickerIsRetake = computed(() => {
  const lv = cetPickerLevel.value
  return Number(state.value.cet?.[lv] || 0) >= CET_PASS
})
const cetPickerEstimate = computed(() => cetEstimate(state.value, cetPickerLevel.value))
const cetCampusOptions = computed(() => {
  const level = cetPickerLevel.value
  const rates = CET_SEAT_RATE[level] || {}
  return ['浮山', '金家岭'].map((campus) => {
    const here = currentCampus.value === campus
    return { campus, here, rate: rates[campus] ?? 0.5, transport: here ? 0 : CET_TRANSPORT }
  })
})
const hasProgress = computed(() => {
  const s = state.value
  return s.phase === 'startup' || !!s.started || !!s.completedStartup
})
const endingData = computed(() => detailEndingById(state.value.endingId) || detailEndingById('end_ordinary'))
const eggTitles = computed(() => DETAIL_EGG_TITLES.filter((x) => state.value.flags.includes(x.flag)))
const gradState = computed(() => state.value.graduation || defaultGraduation())
const graduationView = computed(() => {
  const g = gradState.value
  if (!g.active) return { emoji: '🎟️', title: '没有抽签记录', desc: '大四下学期（临床大五下学期）5 月会收到毕业典礼门票抽签事件。' }
  if (g.title) return { emoji: g.risk ? '😅' : (g.followDone ? '🎓' : (g.drawJoin ? (g.won ? '🎉' : '😮‍💨') : '📺')), title: g.title, desc: g.detail || '' }
  if (g.drawDone && !g.followDone) {
    if (!g.drawJoin) return { emoji: '📺', title: '没参加抽签', desc: '你决定不凑抽签的热闹，毕业典礼的事等下一阶段再安排。' }
    return { emoji: g.won ? '🎉' : '😮‍💨', title: g.won ? '中签了' : '没中签', desc: g.won ? '你抽中了毕业典礼的票，典礼前还要决定这张票怎么用。' : '1/3 的概率没有落在你头上，典礼前还可以买票、找朋友带或看直播。' }
  }
  return { emoji: '🎟️', title: '毕业典礼抽票', desc: '毕业典礼座位有限，中签概率约 1/3；无论结果如何，典礼前还有一次安排。' }
})
const acAftermath = computed(() => {
  if (Number(state.value.year) !== 2021) return null
  const e = detailEndingById(state.value.endingId)
  if (!e || !['graduate', 'egg'].includes(e.group)) return null
  const stay = ['end_baoyan', 'end_kaoyan_self', 'end_phy_self', 'end_phd_self'].includes(state.value.endingId)
  if (stay) {
    return { emoji: '❄️', title: '研究生宿舍的空调', text: '2025 年 9 月，你以本校研究生的身份回到青大，宿舍已经装上了空调。你拍给本科室友：「你们没赶上的，我替你们吹了。」' }
  }
  return { emoji: '😤', title: '毕业才装的空调', text: '2025 年 9 月，宿舍装空调的新闻上了热搜。你在群里发：「我们一走就装？」室友回：「精准避开了 2021 级。」' }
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
const researchRatio = computed(() => Math.max(0, Math.min(100, Number(state.value.research) || 0)))
const eventProgress = computed(() => {
  const total = state.value.queue.length || 4
  const done = Math.min(total, state.value.currentIndex + (state.value.resultNote ? 1 : 0))
  return { done, total }
})
const semesterAdvice = computed(() => {
  const s = state.value.stage
  if (s <= 2) return '打基础：学业和技能优先，别让心态掉太快。'
  if (s <= 4) return '定方向：科研、社交、竞赛开始拉开差距。'
  if (s <= 6) return '冲刺期：保研 / 考研 / 实习，科研和学业别断；大三下定路线。'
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
  if ((state.value.makeupPending || []).some((x) => !x.done)) out.push({ label: '📉 挂科待补考', tone: 'danger' })
  if (Number(state.value.money) < 500) out.push({ label: '💸 生活费紧张', tone: 'danger' })
  if (state.value.route === 'baoyan') out.push({ label: '🏅 保研路线', tone: 'gold' })
  else if (state.value.route === 'kaoyan_self' || state.value.route === 'kaoyan_out') out.push({ label: '📖 考研路线', tone: 'gold' })
  else if (state.value.route === 'job') out.push({ label: '💼 就业 / 考公', tone: 'good' })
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
  if (state.value.cet?.cet4PassStage) out.push({ label: '✅ 四级已过', tone: 'good' })
  if (state.value.cet?.cet6PassStage) out.push({ label: '✅ 六级已过', tone: 'good' })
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
    if (who.partner) out.push('毕业照那天，TA 站在人群边上等你。拍完照你们没有马上走，在图书馆门口坐到太阳落下去。')
  }
  return out
})
function gradAttendance(choice) {
  const family = Number(state.value.familyScore) || 60
  const social = Number(state.value.attrs.social) || 0
  const dorm = Number(state.value.dormMood) || 70
  const romance = Number(state.value.romance?.level) || 0
  const partner = !!state.value.romance?.met && romance >= 4
  if (choice === 'all') return { parents: family >= 50, mates: dorm >= 45, friends: social >= 55, partner, family, social, dorm, romance }
  if (choice === 'friends') return { parents: family >= 80, mates: dorm >= 50, friends: social >= 45, partner, family, social, dorm, romance }
  if (choice === 'alone') return { parents: family >= 80, mates: dorm >= 80, friends: false, partner, family, social, dorm, romance }
  return { parents: family >= 65, mates: dorm >= 55, friends: social >= 55, partner, family, social, dorm, romance }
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
    if (who.partner) return '你本来打算一个人拍完就走。TA 还是来了，站在图书馆门口，手里拿着两杯奶茶。你没有问 TA 怎么知道的，只是把学士帽递过去，让 TA 帮你扶正。'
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
      emoji: '👨‍👩‍👧', label: '爸妈',
      text: who.family >= 75
        ? '妈妈帮你把学士服的领子翻好，爸爸站在旁边举着手机，拍了很多张你的单人照。中午他们请你吃了顿饭，点的都是你爱吃的。'
        : '爸妈还是来了。妈妈说你瘦了，爸爸说「挺好，像个大人的样子」。他们没能待到晚上，但走之前把你的宿舍收拾了一遍。'
    })
  }
  if (who.partner) {
    out.push({
      emoji: '💗', label: '对象',
      text: who.romance >= 5
        ? 'TA 提前半小时到，帮你把学士服的褶皱拉平。拍完照，你们没有急着走，在图书馆门口坐到人群散得差不多。'
        : 'TA 抱着一小束花站在台阶下面。你们拍了一张合照，谁都没说「以后」，但都听懂了。'
    })
  }
  if (who.mates) {
    out.push({
      emoji: '🛏️', label: '室友',
      text: who.dorm >= 75
        ? '全宿舍都来了，连平时最爱睡懒觉的那个也起了个大早。你们在图书馆门口拍了一张又一张，最后把学士帽一起扔了上去。'
        : '室友来了两个，还有一个在赶论文。你们没拍太多，但散场时谁也没先走。'
    })
  }
  if (who.friends) {
    out.push({
      emoji: '🍻', label: '朋友',
      text: who.social >= 75
        ? '几个别的学院的朋友也来了，有人抱着一束花，有人拎着奶茶。你们在校园里走了一圈，把以前常去的地方都看了一遍。'
        : '同班同学围过来合影，有人叫你的外号，有人问你以后去哪。你一一回答，忽然觉得这四年没有白过。'
    })
  }
  if (!out.length) {
    out.push({
      emoji: '🎓', label: '你自己',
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
  if (state.value.route) add(routeLabel(state.value.route))
  if (state.value.kaoyan?.result?.total) add('考研 ' + state.value.kaoyan.result.total + ' 分')
  if (state.value.baoyan?.qualified) add('推免资格')
  if (state.value.civil?.passed) add('省考上岸')
  if (f.includes('volunteer_teach')) add('去支教过')
  if (f.includes('competition') || f.includes('comp_contest') || f.includes('contest_join')) add('竞赛拿过奖')
  if (f.includes('paper_revision') || f.includes('paper_lower') || f.includes('paper_writer')) add('写过论文')
  if (f.includes('lottery_jackpot')) add('刮中过五万')
  if (travelDoneCount.value >= 12) add('走遍青岛')
  else if (travelDoneCount.value >= 4) add('去过青岛 ' + travelDoneCount.value + ' 处')
  if (f.includes('cet6_pass')) add('六级上岸')
  else if (f.includes('cet4_pass')) add('四级上岸')
  if (f.includes('cook_caught')) add('被没收过一口锅')
  if ((state.value.makeupPending || []).some((x) => x.passed)) add('补考过了')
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
  if (phase.value === 'config') return '只选年级 / 性别 / 家乡 · 其余在暑假里决定'
  if (phase.value === 'startup') return '高考后的暑假 · ' + startupDateLabel.value + ' 结束 · ' + (startupStepInfo.value?.label || '')
  if (['extend', 'extendBreak', 'extendEnding'].includes(phase.value)) {
    const route = extendData.value
    const stageTitle = extendStageData.value?.title || (route && route.stages && route.stages[state.value.extendedStage - 1]?.title) || ''
    return major.value.name + ' · ' + year.value.label + ' · ' + (route ? route.title : '延长路线') + (stageTitle ? ' · ' + stageTitle : '') + ' · 7 月暑假'
  }
  return major.value.name + ' · ' + year.value.label + ' · ' + stageCfg.value.label + ' · ' + termLabel.value
})
const bookList = computed(() => DETAIL_ENDINGS.filter((e) => e.group === bookGroup.value))
const bookTabs = computed(() => [
  ...DETAIL_ENDING_GROUPS.map((g) => ({ ...g, count: DETAIL_ENDINGS.filter((e) => e.group === g.id).length })),
  { id: 'legend', label: '校园传说', count: DETAIL_LEGENDS.length }
])
const totalUnlocked = computed(() => {
  const set = new Set([...(classicEndings.value || []).map((id) => 'classic:' + id), ...(meta.value.endings || [])])
  return set.size
})
const modifierUnlocked = computed(() => totalUnlocked.value >= 6)
const hintsUnlocked = computed(() => totalUnlocked.value >= 12)
const unlockNormalUnlocked = computed(() => totalUnlocked.value >= 20)
const unlockAllUnlocked = computed(() => totalUnlocked.value >= 30)

const pathResultText = computed(() => {
  const s = state.value
  const route = s.route || ''
  const ky = s.kaoyan || {}
  const by = s.baoyan || {}
  const civil = s.civil || {}
  const job = s.job || {}
  if (route === 'baoyan') {
    if (!by.done) return '推免结果未公布'
    if (by.qualified) return '推免资格已获得：' + (by.tier === 'phd_self' ? '申请本校直博' : by.tier === 'out' ? '申请外校 / 中科院' : '本校硕士')
    const fb = { kaoyan: '临时转考研', job: '转秋招', ordinary: '先准备毕业' }[by.fallback] || '未转线'
    return '未获得推免资格（' + (by.reasons || []).join('；') + '）→ ' + fb
  }
  if (route === 'kaoyan_self' || route === 'kaoyan_out') {
    if (!ky.examTaken) return '没有参加考研初试'
    if (!ky.result) return '初试已考，成绩尚未公布'
    if (!ky.scoreReady) return '初试已考，等寒假查分'
    let t = '初试 ' + ky.result.total + ' / 500（参考线 ' + ky.result.line + '）· ' + (ky.result.passed ? '过线' : '未过线')
    if (ky.admitted) t += ky.adjusted ? ' · 调剂拟录取' : ' · 复试拟录取'
    else if (ky.retestDone) t += ' · 复试未录取'
    else if (ky.adjustDone) t += ' · 已完成调剂 / 春招决策'
    if (ky.second) t += ' · 准备二战'
    if (ky.fallback === 'spring') t += ' · 转春招'
    return t
  }
  if (route === 'job' || route === 'chill' || route === 'give_up') {
    if (civil.done) return '省考：' + (civil.skipped ? '未参加省考' : (civil.passed ? '笔试通过（' + (civil.mode === 'qingdao' ? '青岛岗' : '老家岗') + '）' : '未进面')) + (job.offer ? ' · 已获得就业 offer' : '')
    if (job.offer) return '已获得就业 offer：' + (job.company || '企业')
    return '就业方向：' + routeLabel(route)
  }
  return ''
})

function attrNote(k, v) {
  const n = Number(v) || 0
  if (k === 'study') {
    if (n >= 85) return '学术 / 传奇线'
    if (n >= 80) return '保研线'
    if (n >= 68) return '考研线'
    if (n < 35) return '延毕风险'
    if (n < 50) return '需要补强'
    return '基础尚可'
  }
  if (k === 'social') {
    if (n >= 72) return '创业 / 媒体线'
    if (n >= 70) return '媒体线'
    if (n >= 65) return '社交达人'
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
    if (n >= 70) return '逆风线'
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
    if (n >= 15) return '有科研经历'
    if (n > 0) return '刚进实验室'
    return '还没进实验室'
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
function setRoute(route, opts = {}) {
  if (!route) return false
  const current = state.value.route || ''
  if (current && current !== route && !opts.force) return false
  state.value.route = route
  const flagMap = {
    baoyan: 'route_baoyan', kaoyan_self: 'route_kaoyan_self', kaoyan_out: 'route_kaoyan_out',
    job: 'route_job', chill: 'route_chill', give_up: 'give_up'
  }
  const allRouteFlags = ['route_baoyan', 'route_kaoyan_self', 'route_kaoyan_out', 'route_job', 'route_chill', 'give_up']
  let flags = (state.value.flags || []).filter((f) => !allRouteFlags.includes(f))
  const flag = flagMap[route]
  if (flag) flags.push(flag)
  state.value.flags = flags
  return true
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
  setPhase('ending')
}
function leaveGraduation() {
  setPhase('ending')
}
const canHoldGraduation = computed(() => {
  const id = state.value.endingId
  const e = detailEndingById(id)
  return !!e && ['graduate', 'egg'].includes(e.group) && !['end_delay', 'end_dropout'].includes(id)
})
function save() {
  state.value.phase = phase.value === 'book' ? (bookReturn.value || 'play') : phase.value
  setJson(STATE_KEY, state.value)
  notifyAdventure('save')
}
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
      route: state.value.route || routeFromFlags(state.value.flags),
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
  tipTimer = setTimeout(() => { tip.value = '' }, 2200)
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

/* ============================================================
   数值系统：正向边际递减、负面不打折、软上限
   ============================================================ */
function decayFactor(before) {
  if (before >= 85) return 0.25
  if (before >= 70) return 0.5
  if (before >= 55) return 0.75
  return 1
}
function effectStep(k, raw, before) {
  const n = Number(raw) || 0
  if (!n) return 0
  if (k === 'anxiety') return Math.round(n)
  if (n > 0) {
    const rawStep = n * decayFactor(before)
    // 85+ 的软上限：小数部分直接舍去，避免 +2/+3 的小增益一点点把属性磨到 100
    return before >= 85 ? Math.floor(rawStep) : Math.round(rawStep)
  }
  return -Math.max(1, Math.round(Math.abs(n)))
}
function applyEffects(effects, opts = {}) {
  const attrs = { ...state.value.attrs }
  const delta = {}
  let research = 0
  const posScale = opts.posScale == null ? 1 : Number(opts.posScale)
  const negScale = opts.negScale == null ? 1 : Number(opts.negScale)
  for (const k of Object.keys(effects || {})) {
    if (k === 'research') {
      const r = (Number(effects[k]) || 0) * posScale
      research += r > 0 ? Math.round(r) : Math.round(r)
      continue
    }
    if (k === 'money') continue
    if (!(k in attrs)) continue
    const before = Number(attrs[k]) || 0
    const raw = (Number(effects[k]) || 0) * (Number(effects[k]) > 0 ? posScale : negScale)
    const step = effectStep(k, raw, before)
    attrs[k] = clamp(before + step, 0, 100)
    delta[k] = (delta[k] || 0) + (attrs[k] - before)
  }
  state.value.attrs = attrs
  if (research) state.value.research = clamp(Number(state.value.research || 0) + Math.round(research), 0, 100)
  return { delta, research: Math.round(research) }
}
function shiftAttr(k, v) {
  const before = Number(state.value.attrs[k]) || 0
  state.value.attrs[k] = clamp(before + Number(v || 0), 0, 100)
  return state.value.attrs[k] - before
}
function addChoiceFlag(flag) {
  if (!flag) return
  if (!state.value.flags.includes(flag)) state.value.flags = state.value.flags.concat([flag])
}

/* ============================================================
   开局暑假
   ============================================================ */
function startNew() {
  const y = Number(selectedYear.value)
  const st = defaultStartup(y)
  state.value = {
    ...defaultState(),
    phase: 'startup',
    year: y,
    gender: selectedGender.value,
    hometown: selectedHometown.value,
    money: OPENING_CASH,
    attrs: { ...defaultState().attrs },
    startup: st,
    selectedMajor: ''
  }
  selectedMajor.value = 'cs'
  phase.value = 'startup'
  save()
}
function startupRollScore() {
  startupRevealScore()
}
function startupStepTo(step) {
  state.value.startup.step = step
  state.value.startup.flash = ''
  save()
  if (typeof window !== 'undefined') window.scrollTo(0, 0)
}
function startupChooseMajor(id) {
  if (startup.value.scoreRolled) return
  if (!majorById(id)) return
  state.value.startup.majorChoice = id
  selectedMajor.value = id
  save()
}
function startupLineOf(id) {
  return Number(MAJOR_ADMISSION_LINES[id] ?? 560)
}
function startupRankOf(id) {
  return admissionRankOf(id)
}
function formatRank(n) {
  const v = Number(n) || 0
  if (!v) return ''
  if (v >= 10000) return (v / 10000).toFixed(1).replace(/\.0$/, '') + ' 万'
  return String(v)
}
function startupLineText(id) {
  if (isArtAdmission(id)) {
    return '2020 艺术类文化线 ' + startupLineOf(id) + '（专业分另算）'
  }
  const rank = startupRankOf(id)
  if (id === 'edu') {
    return '2020 山东公费师范最低 ' + startupLineOf(id) + ' 分' + (rank ? ' · 位次 ' + formatRank(rank) : '')
  }
  return '2020 山东最低 ' + startupLineOf(id) + ' 分' + (rank ? ' · 位次 ' + formatRank(rank) : '')
}
/** 专业热度只用于选专业时的星级提示，按 2020 真实录取分排序。 */
function startupMajorHeat(id) {
  const line = startupLineOf(id)
  if (line >= 600) return 5
  if (line >= 585) return 4
  if (line >= 578) return 3
  if (line >= 566) return 2
  return 1
}
function startupRevealScore() {
  if (startup.value.scoreRolled) return
  const id = startup.value.majorChoice
  if (!id) { setTip('先选一个你真想读的专业，再揭晓分数。'); return }
  const m = majorById(id)
  if (!m) return
  const score = rollGaokaoScore(id)
  const verdict = admissionVerdict(score, id)
  state.value.majorId = m.id
  state.value.attrs = newAttrs(m)
  applyEffects(verdict.e || {})
  state.value.startup.score = score
  state.value.startup.scoreRolled = true
  state.value.startup.scoreReaction = GAOKAO_REACTIONS[Math.floor(Math.random() * GAOKAO_REACTIONS.length)]
  state.value.startup.admission = {
    majorId: m.id,
    majorName: m.name,
    college: m.college,
    campus: m.campus,
    desc: m.desc,
    tags: m.tags,
    phdNote: m.phdNote,
    score,
    rank: scoreRank2020(score),
    line: admissionLineOf(id),
    lineRank: admissionRankOf(id),
    lineName: admissionNameOf(id),
    lineLabel: startupLineText(id),
    art: isArtAdmission(id),
    gap: admissionGap(score, id),
    verdict: verdict.id,
    verdictLabel: verdict.label,
    verdictTone: verdict.tone,
    verdictLine: verdict.line,
    joke: admissionJoke(m, score, verdict),
    source: GAOKAO_2020.source
  }
  addChoiceFlag('startup_major_' + m.id)
  state.value.startup.flash = verdict.line
  save()
  if (typeof window !== 'undefined') window.scrollTo(0, 0)
}

function startupChooseTier(tierId) {
  if (!ECONOMY.allowanceTiers[tierId]) return
  state.value.startup.allowanceTier = tierId
  state.value.allowanceTier = tierId
  save()
}
function startupChooseLoan(v) {
  state.value.startup.loan = !!v
  state.value.loan = !!v
  save()
}
function startupApplyOption(opt) {
  if (!opt) return false
  const deltaMoney = Number(opt.money) || 0
  if (deltaMoney < 0 && (Number(state.value.money) || 0) + deltaMoney < 0) {
    setTip('存款不够（需要 ' + Math.abs(deltaMoney) + ' 元）。先选别的安排。')
    return false
  }
  applyEffects(opt.e || {})
  if (deltaMoney) state.value.money = Math.max(0, (Number(state.value.money) || 0) + deltaMoney)
  if (opt.f) addChoiceFlag(opt.f)
  return true
}
function startupChooseGroup(id) {
  const opt = NEWBIE_GROUP_OPTIONS.find((x) => x.id === id)
  if (!opt) return
  if (!startupApplyOption(opt)) return
  state.value.startup.group = id
  state.value.startup.groupNote = opt.note
  state.value.startup.flash = opt.note
  state.value.startup.step = 'summer'
  save()
  if (typeof window !== 'undefined') window.scrollTo(0, 0)
}
function startupChooseSummer(id) {
  const opt = SUMMER_PLANS.find((x) => x.id === id)
  if (!opt) return
  const deltaMoney = Number(opt.money) || 0
  if (deltaMoney < 0 && (Number(state.value.money) || 0) + deltaMoney < 0) {
    setTip('存款不够（需要 ' + Math.abs(deltaMoney) + ' 元）。先选别的安排。')
    return
  }
  applyEffects(opt.e || {})
  if (deltaMoney) state.value.money = Math.max(0, (Number(state.value.money) || 0) + deltaMoney)
  if (opt.f) addChoiceFlag(opt.f)
  state.value.startup.summerPlan = id
  state.value.startup.summerNote = opt.note
  state.value.startup.flash = opt.note
  state.value.startup.step = 'direction'
  save()
  if (typeof window !== 'undefined') window.scrollTo(0, 0)
}
function startupChooseDirection(id) {
  const opt = STARTUP_DIRECTIONS.find((x) => x.id === id)
  if (!opt) return
  if (!startupApplyOption(opt)) return
  if (opt.route) setRoute(opt.route, { force: true })
  state.value.startup.direction = id
  state.value.startup.directionNote = opt.note
  state.value.startup.flash = opt.note
  state.value.startup.step = 'license'
  save()
  if (typeof window !== 'undefined') window.scrollTo(0, 0)
}
function startupLicenseEnroll(kind) {
  const cur = state.value.startup.license
  if (cur && cur.enrolled) return
  if (kind === 'self') {
    if ((Number(state.value.money) || 0) < 3200) { setTip('存款不足 3200 元，选「家里先垫上」或者等以后再说。'); return }
    state.value.money = Math.max(0, Number(state.value.money) - 3200)
  }
  state.value.license = {
    ...(state.value.license || {}),
    enrolled: true,
    fundedBy: kind
  }
  addChoiceFlag('license_enrolled')
  state.value.startup.license = { enrolled: true, fundedBy: kind, batch: null }
  state.value.startup.flash = kind === 'family'
    ? '爸妈转了 3200 元驾校报名费：「好好学，别半途而废。」补考费得你自己出。'
    : '你从存款里刷了 3200 元报名费，余额一下少了一截。'
  save()
}
function startupLicenseSkip() {
  state.value.startup.license = { enrolled: false, fundedBy: '', batch: null }
  state.value.startup.step = 'prep'
  state.value.startup.flash = '驾照可以等寒假或以后假期再报名；最后一个暑假也可以练车。'
  save()
}
function startupLicenseBatch(batch) {
  const licInfo = state.value.startup.license
  if (!licInfo || !licInfo.enrolled) return
  const b = Number(batch) || 0
  const effMap = {
    0: { body: 2, mind: 2 }, 1: { body: -1, skill: 1, anxiety: 1 }, 2: { body: -2, study: 1, skill: 1, anxiety: 2 },
    3: { body: -4, study: 2, skill: 2, anxiety: 3 }, 4: { body: -6, mind: -1, anxiety: 4, study: 3, skill: 2 }
  }
  applyEffects(effMap[b] || {})
  const res = applyLicenseBatch(b, 4)
  if (res.fee) state.value.money = Math.max(0, Number(state.value.money) - res.fee)
  const note = licenseResultNote(res)
  state.value.startup.licenseNote = note
  state.value.startup.license = { ...licInfo, batch: b, actual: res.actual, passedCount: res.passedCount, flunk: res.flunk }
  state.value.startup.flash = note
  state.value.startup.step = 'prep'
  save()
  if (typeof window !== 'undefined') window.scrollTo(0, 0)
}
function startupChoosePrep(id) {
  const opt = PREP_OPTIONS.find((x) => x.id === id)
  if (!opt) return
  if (!startupApplyOption(opt)) return
  state.value.startup.prep = id
  state.value.startup.prepNote = opt.note
  state.value.startup.flash = opt.note
  finishStartup()
}
function finishStartup() {
  const st = state.value.startup
  st.step = 'done'
  state.value.started = true
  state.value.completedStartup = true
  state.value.loan = !!st.loan
  state.value.allowanceTier = st.allowanceTier || 'normal'
  state.value.loanDebt = 0
  state.value.phase = 'budget'
  beginMonth()
  save()
}
function startupRestart() {
  selectedMajor.value = 'cs'
  phase.value = 'config'
  state.value.phase = 'config'
  showRestart.value = false
  save()
}

/* ============================================================
   月份 / 预算 / 事件
   ============================================================ */
function beginMonth() {
  state.value.month = Math.min(maxMonth.value, Math.max(1, Number(state.value.month) || 1))
  state.value.absMonth = (Number(state.value.stage) - 1) * MONTHS_PER_TERM + state.value.month
  state.value.monthStartAttrs = { ...state.value.attrs }
  state.value.monthStartMoney = Number(state.value.money) || 0
  state.value.monthStartResearch = Number(state.value.research) || 0
  state.value.budgetNote = ''
  state.value.monthSettleNotes = []
  state.value.monthSettledFor = null
  state.value.queue = []
  state.value.currentIndex = 0
  state.value.resultNote = ''
  state.value.pending = null
  state.value.rewardsSettled = false
  state.value.travelPick = null
  state.value.cetPicker = null
  setPhase('budget')
}
function continueGame() {
  let p = state.value.phase
  if (p === 'graduation') p = 'ending'
  const valid = ['startup', 'budget', 'play', 'month', 'review', 'ending', 'extend', 'extendBreak', 'extendEnding']
  if (valid.includes(p)) {
    if (p === 'play' && !state.value.queue.length && Number(state.value.stage) <= totalStages.value) beginMonth()
    else setPhase(p)
    return
  }
  if (state.value.started) beginMonth()
  else setPhase('config')
}
function chooseBudget(i) {
  if (phase.value !== 'budget') return
  const plan = monthPlan.value[i]
  if (!plan) return
  state.value.restNote = ''
  const allowance = monthAllowance.value
  const fixed = monthFixed.value
  const b = budgetExtra.value
  const startup = b.startup
  const loanIn = b.loanIn
  const tuition = b.tuition
  const dorm = b.dorm
  const income = Number(plan.income) || 0
  const saving = Number(plan.saving) || 0
  const spend = Math.max(0, (Number(plan.cost) || 0) - saving)
  const net = allowance + startup + loanIn + income - tuition - dorm - fixed - spend
  if ((Number(state.value.money) || 0) + net < 0) {
    setTip('这个月钱不够，换一个方案，或者先动用一点存款。')
    return
  }
  state.value.money = Math.max(0, (Number(state.value.money) || 0) + net)
  if (loanIn) state.value.loanDebt = (Number(state.value.loanDebt) || 0) + ECONOMY.loanPerYear
  const { delta, research } = applyEffects(plan.e || {})
  addChoiceFlag(plan.f)
  state.value.ledger = (state.value.ledger || []).concat([{
    stage: state.value.stage, month: state.value.month, planId: plan.id, title: plan.title, emoji: plan.emoji,
    allowance, startup, loanIn, tuition, dorm, fixed, income, spend, misc: 0, net, delta, research, note: plan.note
  }])
  state.value.budgetNote = plan.emoji + ' ' + plan.title + ' · 本月净变化 ' + (net >= 0 ? '+' : '') + net + ' 元 · ' + plan.note
  state.value.lastBudget = plan.id
  state.value.queue = drawMonthEvents(state.value)
  if (plan.cook) {
    state.value.cookMonths = (Number(state.value.cookMonths) || 0) + 1
    state.value.cookSaved = (Number(state.value.cookSaved) || 0) + 120
    const risk = Math.min(0.55, Number(plan.risk || 0.12) + Math.max(0, state.value.cookMonths - 1) * 0.04)
    if (Math.random() < risk) state.value.queue = state.value.queue.filter((id) => id !== 'dorm_raid').concat(['dorm_raid'])
  }
  if (plan.id === 'takeout') {
    const vigilance = Number(state.value.takeoutVigilance) || 0
    const risk = Math.max(0.06, 0.34 - vigilance * 0.07)
    if (Math.random() < risk) state.value.queue = state.value.queue.filter((id) => id !== 'fl_takeout_stolen').concat(['fl_takeout_stolen'])
  }
  state.value.currentIndex = 0
  state.value.resultNote = ''
  state.value.pending = null
  setPhase('play')
}

/* ============================================================
   机制辅助
   ============================================================ */
function applyLicenseBatch(batch, maxAllowed) {
  const lic = { step: 0, passed: false, fails: 0, enrolled: true, fundedBy: '', ...(state.value.license || {}) }
  const requested = Math.max(0, Number(batch) || 0)
  const remaining = Math.max(0, 4 - (Number(lic.step) || 0))
  const actual = Math.min(requested, remaining, maxAllowed || 4)
  if (!actual) {
    state.value.license = lic
    return { requested, actual: 0, passedCount: 0, flunk: 0, fee: 0, remaining, done: !!lic.passed, prob: 0 }
  }
  const a = state.value.attrs
  const p = clamp(0.72 + (Number(a.skill) || 0) * 0.0025 + (Number(a.body) || 0) * 0.002 + (Number(a.study) || 0) * 0.0012 - (Number(a.anxiety) || 0) * 0.003 + (lic.fundedBy === 'self' ? 0.02 : 0), 0.22, 0.95)
  let passedCount = 0
  let flunk = 0
  for (let i = 0; i < actual; i++) {
    if (Math.random() < p) passedCount++
    else flunk++
  }
  lic.step = Math.min(4, (Number(lic.step) || 0) + passedCount)
  lic.fails = (Number(lic.fails) || 0) + flunk
  if (flunk) {
    shiftAttr('anxiety', flunk * 3)
    if (flunk >= 2) shiftAttr('mind', -1)
  }
  if (lic.step >= 4) {
    lic.passed = true
    lic.step = 4
    addChoiceFlag('license_done')
  }
  state.value.license = lic
  const fee = flunk ? Math.min(flunk * 80, Math.max(0, Number(state.value.money) || 0)) : 0
  return { requested, actual, passedCount, flunk, fee, remaining: Math.max(0, 4 - lic.step), done: lic.passed, prob: Math.round(p * 100) }
}
function licenseResultNote(res) {
  if (!res) return ''
  if (!res.actual) return '这个假期没有练车，把时间留给了别的事。'
  let t = ''
  if (res.requested !== res.actual) t += '你想约 ' + res.requested + ' 科，但最多只能约 ' + res.actual + ' 科。'
  t += '本次约 ' + res.actual + ' 科（每科通过率约 ' + res.prob + '%）：通过 ' + res.passedCount + ' 科'
  if (res.flunk) t += '，挂 ' + res.flunk + ' 科（补考费 ¥' + res.fee + '，焦虑也会上升）'
  t += '。'
  if (res.done) t += ' 驾照四科全部通过，驾照到手！'
  else t += ' 已通过 ' + (4 - res.remaining) + '/4 科，剩余 ' + res.remaining + ' 科。'
  return t
}
function isLockdown(s = state.value) {
  if (!s || !Number(s.year)) return false
  const cd = calendarDateOf(s)
  if (cd.year !== 2022) return false
  if (cd.month < 3 || cd.month > 5) return false
  return !(s.seen || []).includes('covid_2022_unlock') && !(s.flags || []).includes('covid_2022_unlocked')
}
function choiceBlockedReason(c) {
  if (!c) return ''
  if (!Number(state.value.started) && phase.value === 'startup') return ''
  if (isLockdown() && (c.homeTrip || c.travelPicker)) return '2022 年 3–5 月校园封控，这个选项暂时回不去 / 出不了市（5 月 17 日解封后恢复）。'
  if (c.cookPlan && !(state.value.flags || []).includes('cook_device')) return '你还没有买锅。先去触发「宿舍楼下的煮蛋器」事件。'
  if (c.cetPack) {
    if (Array.isArray(c.cetPack) && c.cetPack.includes('cet6')) {
      if (!cetPassed(state.value.cet?.cet4)) return '六级报名需要先通过四级（425 分）。可以先只报四级。'
      if (cet6Locked(state.value)) return '六级刚过，这学期不能报名；隔一个学期再回来刷分。'
    }
    if (Number(state.value.cet?.signupStage) === Number(state.value.stage)) return '这学期已经报过四六级了，不能重复报名。'
  }
  if (c.licenseBatch != null && Number(c.licenseBatch) > 0) {
    const maxB = licenseMaxBatch(state.value)
    if (Number(state.value.month) === 5 && Number(c.licenseBatch) > maxB) {
      return (Number(state.value.stage) % 2 === 1 ? '寒假最多约 2 科' : '暑假最多约 4 科') + '，少约几科或者下次再考。'
    }
  }
  if (c.gradFollow) {
    const g = state.value.graduation || {}
    const hasTicket = !!(g.drawJoin && g.won)
    if (['attend', 'gift', 'sell'].includes(c.gradFollow) && !hasTicket) return '你手里没有中签的票，不能自己入场 / 送人 / 转让。可以考虑买票、找朋友带或看直播。'
    if (c.gradFollow === 'buy' && hasTicket) return '你已经中签有票了，不需要再买票。'
    if (c.gradFollow === 'friend' && hasTicket) return '你已经有票了，可以直接入场、送人或转让。'
    if (c.gradFollow === 'buy' && (Number(state.value.money) || 0) < 350) return '买票需要 350 元，存款不够。'
  }
  return ''
}
function choiceBlocked(c) {
  return !!choiceBlockedReason(c)
}
function choiceAffordable(c) {
  if (!c) return true
  const need = Number(c.needMoney || 0)
  if (need > 0 && (Number(state.value.money) || 0) < need) return false
  const money = Number(c.money || 0)
  if (money >= 0 || c.allowNegative) return true
  return (Number(state.value.money) || 0) + money >= 0
}
function previewStep(k, raw) {
  return effectStep(k, raw, Number(state.value.attrs[k]) || 0)
}
function choiceHint(c) {
  if (!c) return ''
  const parts = []
  for (const k of Object.keys(c.e || {})) {
    if (k === 'money') continue
    if (k === 'research') {
      const n = Math.round((Number(c.e[k]) || 0) * 0.5)
      if (n) parts.push('科研 ' + (n > 0 ? '+' : '') + n)
      continue
    }
    const n = previewStep(k, c.e[k])
    if (!n) continue
    parts.push((ATTR_LABELS[k] || k) + ' ' + (n > 0 ? '+' : '') + n)
  }
  if (c.homeTrip) {
    const fare = hometownFare(state.value.hometown) * 2
    const scale = c.homeFareScale == null ? 1 : Number(c.homeFareScale)
    const paid = Math.round(fare * scale)
    parts.push('回家 · 来回 ¥' + paid + (paid === 0 ? '（本地）' : ''))
  }
  if (c.travelPicker) parts.push('旅行图鉴 · 选一个地方（全部景点可选）')
  if (c.cetPack) {
    const packs = c.cetPack || []
    parts.push('四六级报名 ' + packs.map((x) => cetLevelLabel(x)).join('+') + ' · ¥' + CET_FEE + '/科 · 抢考位只有一次机会')
  }
  if (c.cetReveal) parts.push('四六级查分 · 成绩按学业 / 体力 / 焦虑结算')
  if (c.makeupPlan) parts.push('补考 ' + (c.makeupPlan === 'serious' ? '认真复习' : c.makeupPlan === 'teacher' ? '找老师划重点' : '裸考') + ' · 按方式掷通过率')
  if (c.licenseStart) parts.push('驾校报名 ¥3200 · 只收一次 · 补考 80/科')
  if (c.licenseBatch != null) {
    const maxB = licenseMaxBatch(state.value)
    const remaining = licenseRemaining(state.value)
    if (Number(c.licenseBatch) === 0) parts.push('这个假期不练车')
    else parts.push('本次最多约 ' + Math.max(0, Math.min(maxB, remaining)) + ' 科 · 剩余 ' + remaining + ' 科')
  }
  if (c.gradDraw) parts.push('毕业典礼抽签 · 中签率约 1/3')
  if (c.gradFollow) {
    const g = state.value.graduation || {}
    const hasTicket = !!(g.drawJoin && g.won)
    if (c.gradFollow === 'attend') parts.push(hasTicket ? '凭中签票入场' : '需要中签票')
    if (c.gradFollow === 'gift') parts.push(hasTicket ? '把名额送人 · 社交 +' : '需要中签票')
    if (c.gradFollow === 'sell') parts.push(hasTicket ? '转让名额 +300 元 · 社交低有被挂风险' : '需要中签票')
    if (c.gradFollow === 'buy') parts.push(hasTicket ? '已有票，不用再买' : '买票 350 元 · 社交低有假票风险')
    if (c.gradFollow === 'friend') parts.push(hasTicket ? '已有票，不需要蹭票' : '需社交 60 · 失败改看直播')
    if (c.gradFollow === 'live') parts.push('在宿舍看直播')
  }
  if (c.kaoyanExamStart) parts.push('按当前学业 / 准备 / 状态结算初试 · 寒假出分')
  if (c.kaoyanQuit) parts.push('放弃考研路线，转就业')
  if (c.kaoyanReveal) parts.push('考研查分 · 展示各科分数与参考线')
  if (c.kaoyanRetest) parts.push('考研复试 · 初试 60% + 复试 40%')
  if (c.kaoyanAdjust) parts.push('调剂 / 春招 / 二战')
  if (c.baoyanTarget) parts.push('按学业 / 综测 / 科研 / 挂科评定推免资格')
  if (c.baoyanFallback) parts.push('推免未获得资格 · 系统转线')
  if (c.civilMode) parts.push('省考笔试 · 按岗位竞争比结算')
  if (c.nightRun === 'join') parts.push(currentCampus.value === '金家岭' ? '金家岭 → 浮山 · 交通 20 元' : '就在浮山 · 步行可达')
  if (c.lottery) parts.push('刮刮乐 ' + c.lottery + ' 元 · 小概率中奖')
  if (c.dormPlan) parts.push('本学期作息：' + (c.dormPlan === 'early' ? '早睡' : c.dormPlan === 'late' ? '晚睡' : '正常'))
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
  const br = choiceBlockedReason(c)
  if (br) parts.push(br)
  return parts.join(' · ')
}

function choose(i, opts = {}) {
  const e = currentEvent.value
  if (!e || state.value.resultNote) return
  let c = e.choices[i]
  if (!c) return
  const stage = Number(state.value.stage) || 1
  const eventId = e.id

  // 旅游：用景点数据替换原选项
  if (opts.spot) {
    const spot = opts.spot
    const revisit = !!opts.revisit
    const eff = revisit ? revisitEffects(spot.e) : { ...(spot.e || {}) }
    c = {
      ...c,
      travelPicker: false,
      money: -Math.abs(Number(spot.cost) || 0),
      e: eff,
      note: spot.note + (revisit ? '（重游：正向收益约为首次的 1/3，负向代价照付。）' : ''),
      f: 'travel_' + spot.id,
      travelSpot: spot.id
    }
  }
  const blocked = choiceBlockedReason(c)
  if (blocked) { setTip(blocked); return }
  // 法定假日回家：车费按家乡动态计算（来回）
  if (c.homeTrip) {
    const fare = hometownFare(state.value.hometown) * 2
    const scale = c.homeFareScale == null ? 1 : Number(c.homeFareScale)
    const paid = Math.round(fare * scale)
    c = { ...c, money: (Number(c.money) || 0) - paid, note: c.note + ' 来回车费 ¥' + paid + '（' + hometownById(state.value.hometown).label + '）。' }
  }
  if (c.nightRun === 'join' && currentCampus.value === '金家岭') {
    c = { ...c, money: (Number(c.money) || 0) - 20, note: c.note + ' 你从金家岭打车过去，花了 20 元。' }
  }
  if (c.travelPicker && !state.value.travelPick) {
    state.value.travelPick = { eventId: e.id, choiceIndex: i }
    save()
    return
  }
  // 四六级报名：先打开抢考位弹窗
  if (c.cetPack && !opts.cetSignup) {
    const packs = Array.isArray(c.cetPack) ? c.cetPack.slice() : []
    const cet = state.value.cet || {}
    if (packs.includes('cet6')) {
      if (!cetPassed(cet.cet4)) { setTip('六级报名需要先通过四级（425 分）。可以先只报四级。'); return }
      if (cet6Locked(state.value)) { setTip('六级刚过，这学期不能报名；隔一个学期再回来刷分。'); return }
    }
    if (Number(cet.signupStage) === stage) { setTip('这学期已经报过四六级了，不能重复报名。'); return }
    state.value.cetPicker = { levels: packs, cursor: 0, results: [], choiceIndex: i, eventId: e.id, stage }
    save()
    return
  }
  // 家教试讲 / 专业面试
  if ((c.quiz || c.interview) && !state.value.quiz) {
    const isInterview = Boolean(c.interview)
    state.value.quiz = {
      kind: isInterview ? 'interview' : 'tutor',
      eventId: e.id, choiceIndex: i,
      questions: isInterview ? drawInterviewQuiz(state.value.majorId, 4) : drawTutorQuiz(4),
      index: 0, correct: 0, picked: null, answered: false, bonus: null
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

  const { delta, research } = applyEffects(c.e || {})
  const adjustAttr = (k, v) => {
    const before = Number(state.value.attrs[k]) || 0
    const after = clamp(before + v, 0, 100)
    state.value.attrs[k] = after
    delta[k] = (delta[k] || 0) + (after - before)
  }
  const addChip = (k, icon, label, text, tone = 'up') => extraChips.push({ k: 'ex_' + k, icon, label, text, tone })
  const extraChips = []
  let extraNote = ''
  let totalMoney = Number(c.money) || 0
  let totalResearch = research + Math.round((Number(c.research) || 0) * 0.5)
  if (totalResearch) state.value.research = clamp(Number(state.value.research || 0) + totalResearch, 0, 100)
  const compGain = Number(c.comp) || 0
  if (compGain) state.value.comprehensive = clamp(Number(state.value.comprehensive || 0) + compGain, 0, 100)
  const volGain = Number(c.vol) || 0
  if (volGain) state.value.volunteerHours = (Number(state.value.volunteerHours) || 0) + volGain

  if (c.f) addChoiceFlag(c.f)
  if (c.removeFlag) {
    const remove = Array.isArray(c.removeFlag) ? c.removeFlag : [c.removeFlag]
    state.value.flags = state.value.flags.filter((x) => !remove.includes(x))
  }
  if (e.party) state.value.partyCount = (Number(state.value.partyCount) || 0) + 1
  if (e.lotteryEvent) state.value.lotteryPointer = (Number(state.value.lotteryPointer) || 0) + 1
  if (String(c.f || '').startsWith('dorm_raid')) state.value.dormRaids = (Number(state.value.dormRaids) || 0) + 1
  if (c.dormPlan) state.value.dormPlan = c.dormPlan
  if (c.dormMood) state.value.dormMood = clamp((Number(state.value.dormMood) || 70) + Number(c.dormMood), 0, 100)
  if (c.family) state.value.familyScore = clamp((Number(state.value.familyScore) || 60) + Number(c.family), 0, 100)
  if (c.homeTrip) state.value.familyScore = clamp((Number(state.value.familyScore) || 60) + 3, 0, 100)
  if (c.takeoutVigilance) state.value.takeoutVigilance = Math.min(9, (Number(state.value.takeoutVigilance) || 0) + Number(c.takeoutVigilance))
  if (c.romance) {
    const cur = state.value.romance || { met: false, level: 0, stage: 0, note: '' }
    const delta = Number(c.romance) || 0
    const level = clamp((Number(cur.level) || 0) + delta, 0, 6)
    state.value.romance = {
      ...cur,
      met: cur.met || delta > 0,
      level,
      stage: state.value.stage,
      note: c.romanceNote || cur.note || ''
    }
    addChip('romance', '💗', '关系变化', (delta > 0 ? '+' : '') + delta, delta > 0 ? 'up' : 'down')
  }
  if (c.gradPhoto) {
    state.value.gradPhoto = { choice: c.gradPhoto, stage: state.value.stage, absMonth: state.value.absMonth }
    const who = gradAttendance(c.gradPhoto)
    if (c.gradPhoto === 'all' && !who.parents) { adjustAttr('mind', -2); extraNote += ' 爸妈最终没能来，你在视频里给他们看了图书馆门口的台阶。' }
    if (c.gradPhoto === 'friends' && !who.friends) { adjustAttr('mind', -1); extraNote += ' 约的人没来齐，最后是室友陪你拍完了照。' }
    if (c.gradPhoto === 'all' && who.parents && who.friends && who.mates) { adjustAttr('mind', 2); extraNote += ' 那天该来的人都来了，照片里没有空位。' }
    if (c.gradPhoto === 'alone' && (who.parents || who.mates || who.partner)) extraNote += ' 你以为会是一个人，结果还是有人记得这一天。'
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
  if (c.nightRun === 'join') {
    // 综测以学期重算为准，这里记一次志愿/服务经历
    state.value.volunteerHours = (Number(state.value.volunteerHours) || 0) + 2
  }
  // 路线锁定（有 c.route 的事件都是明确的路线选择 / 退出）
  if (c.route) {
    const changed = setRoute(c.route, { force: true })
    if (changed) extraNote += ' 去向意向已锁定为「' + routeLabel(c.route) + '」。'
  }

  // 小游戏结算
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
    if (isInterview) {
      const allRight = correct === total
      const good = correct >= 3
      const bad = correct <= 1
      adjustAttr('mind', allRight ? 4 : good ? 2 : bad ? -3 : 0)
      adjustAttr('anxiety', allRight ? -3 : good ? -1 : bad ? 5 : 0)
      adjustAttr('skill', allRight ? 2 : good ? 1 : 0)
      adjustAttr('experience', allRight ? 4 : good ? 2 : 1)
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
      if (correct >= 2) {
        state.value.job = {
          ...(state.value.job || defaultJob()),
          offer: true,
          company: state.value.job?.company || (state.value.majorId === 'clinical' ? '医院 / 医疗单位' : '秋招企业'),
          source: state.value.job?.source || '秋招面试'
        }
      }
    } else if (correct === total) {
      adjustAttr('mind', 3); adjustAttr('anxiety', -1)
      quizNote = '四道题全讲对了，家长很满意，按效果结了 ¥' + finalMoney + '。'
    } else if (correct >= 3) {
      adjustAttr('mind', 1)
      quizNote = '答对 ' + correct + '/' + total + ' 题，家长按效果结了 ¥' + finalMoney + '。'
    } else if (correct >= 2) {
      quizNote = '答对 ' + correct + '/' + total + ' 题，家长按效果结了 ¥' + finalMoney + '。'
    } else {
      adjustAttr('mind', -2); adjustAttr('anxiety', 3); adjustAttr('body', -2)
      quizNote = '只答对 ' + correct + '/' + total + ' 题，家长脸色不太好，最后只结了 ¥' + finalMoney + '。'
    }
  }
  totalMoney += quizMoney

  // 刮刮乐（与社交月联动）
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
      totalMoney += prize
      extraNote += prize >= 50000
        ? ' 你刮到最后一个数字，手停住了——五万元。老板凑过来看了三遍，说「你这运气，四年不用打工了」。'
        : ' 中了 ¥' + prize + '。你把奖金截图发到宿舍群，室友说「见者有份」。'
      addChip('lottery', '🎰', '刮刮乐', '+¥' + prize, 'up')
      if (prize >= 50000) addChoiceFlag('lottery_jackpot')
    } else {
      if (firstTimes) adjustAttr('mind', -2)
      extraNote += firstTimes
        ? ' 没中。你把刮开的纸片丢进垃圾桶，心里有点堵，但很快就算了。'
        : ' 又没中。你已经没什么感觉了，老板说「下次好运」。'
    }
  }

  // 大厂转正 / 就业 offer
  if ((state.value.flags || []).includes('bigco_offer')) {
    state.value.job = {
      ...(state.value.job || defaultJob()),
      offer: true,
      company: state.value.job?.company || '大厂',
      source: state.value.job?.source || '大厂转正'
    }
  }

  // 驾照报名
  if (c.licenseStart) {
    const lic = { ...(state.value.license || {}), enrolled: true, fundedBy: c.licenseStart }
    state.value.license = lic
    if (c.licenseStart === 'family') {
      extraNote += ' 爸妈垫付了 3200 元报名费；补考费要你自己出。'
    } else {
      extraNote += ' 3200 元报名费已从存款扣除；接下来每个寒暑假都可以选考几科。'
    }
    addChip('license_enroll', '🚗', '驾校报名', c.licenseStart === 'family' ? '家里垫付 3200' : '已付 3200', 'neutral')
  }
  // 驾照练车 / 考试
  if (c.licenseBatch != null) {
    const maxB = licenseMaxBatch(state.value)
    const res = applyLicenseBatch(c.licenseBatch, maxB)
    totalMoney -= res.fee
    if (res.passedCount) addChip('license_pass', '🚗', '驾照通过', res.passedCount + ' 科', 'up')
    if (res.flunk) addChip('license_fail', '🚗', '挂科补考', res.flunk + ' 科 · ¥' + res.fee, 'down')
    extraNote += ' ' + licenseResultNote(res) + (res.done ? '' : '')
  }

  // 补考
  if (c.makeupPlan) {
    const due = (state.value.makeupPending || []).filter((x) => !x.done && Number(x.dueStage) <= stage)
    if (!due.length) {
      extraNote += ' 这学期开学没有需要补考的科目。'
    } else {
      const a = state.value.attrs
      const baseP = c.makeupPlan === 'serious' ? 0.84 : c.makeupPlan === 'teacher' ? 0.72 : 0.36
      const planBonus = c.makeupPlan === 'teacher' ? ((Number(a.social) || 0) - 50) * 0.003 : 0
      const p = clamp(baseP + ((Number(a.study) || 0) - 50) * 0.004 + ((Number(a.body) || 0) - 50) * 0.002 + planBonus - Math.max(0, (Number(a.anxiety) || 0) - 50) * 0.004, 0.08, 0.97)
      let passedCount = 0
      let failedCount = 0
      const failedNames = []
      const pending = (state.value.makeupPending || []).map((x) => {
        if (x.done || Number(x.dueStage) > stage) return x
        const pass = Math.random() < p
        if (pass) passedCount++
        else { failedCount++; failedNames.push(x.name || '挂科科目') }
        return { ...x, done: true, passed: pass, makeupStage: stage }
      })
      state.value.makeupPending = pending
      if (passedCount) {
        state.value.unresolvedFailed = Math.max(0, (Number(state.value.unresolvedFailed) || 0) - passedCount)
        addChoiceFlag('makeup_pass')
        adjustAttr('mind', 2)
        adjustAttr('anxiety', -2)
      }
      if (failedCount) {
        addChoiceFlag('retake_course')
        state.value.retakeCount = (Number(state.value.retakeCount) || 0) + failedCount
        const fee = Math.min(failedCount * 200, Math.max(0, Number(state.value.money) || 0) + 50)
        totalMoney -= fee
        adjustAttr('mind', -3)
        adjustAttr('anxiety', 4)
        extraNote += ' 补考未通过：' + failedNames.join('、') + '，按重修处理，重修费共 ¥' + fee + '（已计入本月收支），并记入延毕风险。'
      }
      if (!failedCount) state.value.flags = (state.value.flags || []).filter((x) => x !== 'failed_course')
      extraNote += ' 补考结果：' + due.length + ' 门中通过 ' + passedCount + ' 门（本次通过率约 ' + Math.round(p * 100) + '%）。' + (failedCount ? '' : ' 挂科记录已清除。')
      if (passedCount) addChip('makeup', '📚', '补考通过', passedCount + ' 门', 'up')
      if (failedCount) addChip('retake', '📚', '补考未过', failedCount + ' 门 · 重修', 'down')
    }
  }

  // 推免
  if (c.baoyanTarget) {
    const ev = evaluateBaoyan(state.value)
    let tier = c.baoyanTarget
    let qualNote = ''
    if (ev.qualified && tier === 'phd_self' && !phdEligible(major.value)) {
      tier = 'self'
      qualNote = '（本校没有对口博士点，按推免硕士处理）'
    }
    state.value.baoyan = {
      ...(state.value.baoyan || defaultBaoyan()),
      done: true,
      qualified: ev.qualified,
      target: tier,
      tier: ev.qualified ? tier : '',
      reasons: ev.reasons || [],
      score: ev.score,
      fallbackDone: false,
      fallback: ''
    }
    if (ev.qualified) {
      adjustAttr('mind', 4); adjustAttr('anxiety', -3)
      extraNote += ' 推免结果：获得推免资格（综合分 ' + ev.score + '）。目标：' + (tier === 'phd_self' ? '本校直博' : tier === 'out' ? '外校 / 中科院' : '本校硕士') + '。' + qualNote
      addChip('baoyan', '🏅', '推免资格', '已获得', 'up')
    } else {
      adjustAttr('mind', -4); adjustAttr('anxiety', 3)
      extraNote += ' 推免结果：未获得推免资格（综合分 ' + ev.score + '）。原因：' + (ev.reasons || []).join('；') + '。'
      addChip('baoyan_fail', '📉', '推免未获资格', ev.reasons[0] || '未达标', 'down')
    }
  }
  if (c.baoyanFallback) {
    const fb = c.baoyanFallback
    const by = state.value.baoyan || defaultBaoyan()
    state.value.baoyan = { ...by, fallbackDone: true, fallback: fb }
    if (fb === 'kaoyan') {
      setRoute('kaoyan_self', { force: true })
      state.value.kaoyan = { ...(state.value.kaoyan || defaultKaoyan()), examTaken: false, scoreReady: false, result: null, retestDone: false, admitted: false, quit: false }
      extraNote += ' 你临时改走考研本校路线，接下来只能靠最后两个月硬拼。'
    } else if (fb === 'job') {
      setRoute('job', { force: true })
      state.value.job = { ...(state.value.job || defaultJob()), offer: true, company: state.value.job?.company || '青岛 · 本地企业', source: '秋招补投' }
      extraNote += ' 你转投秋招补录，拿到了一份本地企业的 offer。'
    } else {
      setRoute('chill', { force: true })
      extraNote += ' 你接受了结果，把重心放回课程和毕业设计。'
    }
  }

  // 考研
  if (c.kaoyanExamStart) {
    const route = state.value.route
    if (route === 'kaoyan_self' || route === 'kaoyan_out') {
      const result = rollKaoyanResult(state.value)
      state.value.kaoyan = {
        ...(state.value.kaoyan || defaultKaoyan()),
        examTaken: true, scoreReady: false, result, quit: false, retestDone: false, admitted: false, adjusted: false, adjustDone: false, second: false, fallback: '', adjustNote: ''
      }
      extraNote += ' 初试已结束，成绩将在寒假查询（初试总分 500，参考线 ' + result.line + '）。'
      addChip('kaoyan_exam', '📝', '考研初试', '已考完', 'neutral')
    }
  }
  if (c.kaoyanQuit) {
    state.value.kaoyan = { ...(state.value.kaoyan || defaultKaoyan()), quit: true }
    if (state.value.route === 'kaoyan_self' || state.value.route === 'kaoyan_out') setRoute('job', { force: true })
    extraNote += ' 你走出考场 / 报名页面，给家里打了个电话，决定先工作。路线转为就业。'
  }
  if (c.kaoyanReveal) {
    const ky = { ...(state.value.kaoyan || defaultKaoyan()) }
    if (ky.examTaken && !ky.scoreReady) {
      const result = ky.result || rollKaoyanResult(state.value)
      ky.result = result
      ky.scoreReady = true
      ky.admitDecision = result.passed ? '待复试' : '待调剂 / 春招'
      state.value.kaoyan = ky
      if (result.passed) {
        adjustAttr('mind', 3); adjustAttr('anxiety', -3)
        extraNote += ' 初试成绩：政治 ' + result.politics + ' · 英语 ' + result.english + ' · 数学/专业课一 ' + result.math + ' · 专业课二 ' + result.majorPaper + '，总分 ' + result.total + '（参考线 ' + result.line + '）。总分和单科均过线，可以准备复试。'
        addChip('kaoyan', '📖', '初试过线', result.total + ' 分', 'up')
      } else {
        adjustAttr('mind', -4); adjustAttr('anxiety', 4)
        const why = (!result.singlePass && result.totalPass) ? '总分过线但单科未过线' : '总分未过线'
        extraNote += ' 初试成绩：政治 ' + result.politics + ' · 英语 ' + result.english + ' · 数学/专业课一 ' + result.math + ' · 专业课二 ' + result.majorPaper + '，总分 ' + result.total + '（参考线 ' + result.line + '）。' + why + '，接下来只能准备调剂或春招。'
        addChip('kaoyan_fail', '📖', '初试未过线', result.total + ' 分', 'down')
      }
    } else if (ky.scoreReady && ky.result) {
      extraNote += ' 初试成绩已经查过了：总分 ' + ky.result.total + ' / 500（参考线 ' + ky.result.line + '）。'
    }
  }
  if (c.kaoyanRetest) {
    const ky = { ...(state.value.kaoyan || defaultKaoyan()) }
    const res = rollKaoyanRetest(state.value, c.kaoyanRetest)
    ky.retestDone = true
    ky.retest = res
    if (res.admitted) {
      ky.admitted = true
      adjustAttr('mind', 4); adjustAttr('anxiety', -3)
      extraNote += ' 复试成绩 ' + res.retest + '，综合成绩 ' + res.totalPct + '（录取线 ' + res.cutoff + '）→ 拟录取！'
      addChip('kaoyan_admit', '🎉', '复试拟录取', res.totalPct + ' 分', 'up')
    } else {
      adjustAttr('mind', -2); adjustAttr('anxiety', 3)
      extraNote += ' 复试成绩 ' + res.retest + '，综合成绩 ' + res.totalPct + '（录取线 ' + res.cutoff + '）→ 未进入拟录取名单。接下来可以调剂或转春招。'
      addChip('kaoyan_retest_fail', '📉', '复试未录取', res.totalPct + ' 分', 'down')
    }
    state.value.kaoyan = ky
  }
  if (c.kaoyanAdjust) {
    const ky = { ...(state.value.kaoyan || defaultKaoyan()), adjustDone: true }
    if (c.kaoyanAdjust === 'adjust') {
      const r = ky.result || { total: 0, line: kaoyanLineFor(state.value) }
      const gap = Math.max(0, Number(r.line || 0) - Number(r.total || 0))
      const chance = clamp(0.22 + ((Number(state.value.attrs.study) || 0) - 60) * 0.005 + ((Number(state.value.attrs.mind) || 0) - 50) * 0.004 + (Number(r.total) >= Number(r.line) ? 0.15 : 0) - gap * 0.01, 0.08, 0.8)
      if (Math.random() < chance) {
        ky.admitted = true
        ky.adjusted = true
        ky.adjustNote = '调剂录取（B 区 / 冷门方向）'
        adjustAttr('mind', 3); adjustAttr('anxiety', -2)
        extraNote += ' 调剂系统里终于有一所学校发来了复试通知，你最终被调剂录取（概率约 ' + Math.round(chance * 100) + '%）。'
        addChip('kaoyan_adjust', '🎓', '调剂录取', ky.adjustNote, 'up')
      } else {
        ky.adjustNote = '调剂未成功'
        adjustAttr('mind', -3); adjustAttr('anxiety', 3)
        extraNote += ' 调剂系统安静得像没开过，你填的几所学校都没有回音（概率约 ' + Math.round(chance * 100) + '%）。或许只能看春招或二战了。'
        addChip('kaoyan_adjust_fail', '📉', '调剂未成功', '可以看春招', 'down')
      }
    } else if (c.kaoyanAdjust === 'spring') {
      ky.fallback = 'spring'
      setRoute('job', { force: true })
      state.value.job = { ...(state.value.job || defaultJob()), offer: true, company: state.value.job?.company || '青岛 / 济南 · 中型企业', source: '春招' }
      extraNote += ' 你转投春招，拿到了一份本地企业的 offer，去向意向改为「就业」。考研这条路先告一段落。'
      addChip('spring_job', '💼', '春招 offer', '已获得', 'up')
    } else {
      ky.second = true
      extraNote += ' 你把书重新摊开，决定二战。接下来的一年会很辛苦，但这是你自己选的路。'
    }
    state.value.kaoyan = ky
  }

  // 考公
  if (c.civilMode) {
    const res = rollCivilExam(state.value, c.civilMode)
    state.value.civil = { ...res, done: true }
    if (c.civilMode === 'qingdao') addChoiceFlag('gongkao_qingdao')
    if (c.civilMode === 'home') addChoiceFlag('gongkao_home')
    if (res.skipped) {
      adjustAttr('mind', 1)
      extraNote += ' 你放弃了省考，决定去企业。'
    } else if (res.passed) {
      addChoiceFlag('civil_pass')
      adjustAttr('mind', 3); adjustAttr('anxiety', -2)
      extraNote += ' 省考结果：' + res.note + '（笔试通过概率约 ' + res.chance + '%）'
      addChip('civil', '🏛️', '省考笔试', '通过', 'up')
    } else {
      adjustAttr('mind', -2); adjustAttr('anxiety', 2)
      extraNote += ' 省考结果：' + res.note + '（笔试通过概率约 ' + res.chance + '%）'
      addChip('civil_fail', '📉', '省考未进面', '继续春招', 'down')
    }
  }

  // 毕业典礼抽票
  if (c.gradDraw) {
    const g = { ...(state.value.graduation || defaultGraduation()), active: true, drawDone: true }
    if (c.gradDraw === 'join') {
      const won = Math.random() < 1 / 3
      g.drawJoin = true
      g.won = won
      g.ticket = won ? 'won' : 'lost'
      g.stage = won ? 'won' : 'lost'
      g.title = won ? '🎉 中签了' : '😮‍💨 没中签'
      g.detail = won
        ? '你抽中了毕业典礼的门票。典礼前还要决定：自己去、送人，还是转给同学。'
        : '1/3 的概率没有落在你头上。典礼前还可以买票、找朋友带，或者在宿舍看直播。'
      g.result = ''
      extraNote += won ? ' 抽签结果：中签了。毕业典礼前还需要决定这张票怎么用。' : ' 抽签结果：没中签。毕业典礼前还有别的进场办法。'
      addChip('grad_ticket', won ? '🎉' : '😮‍💨', '毕业典礼抽签', won ? '中签' : '没中签', won ? 'up' : 'neutral')
    } else {
      g.drawJoin = false
      g.won = false
      g.ticket = 'skip'
      g.stage = 'skipped'
      g.title = '📺 没参加抽签'
      g.detail = '你决定不凑抽签的热闹，典礼的事到时候再安排。'
      g.result = ''
      extraNote += ' 你没有参加抽签。典礼前仍可以买票、找朋友带，或在宿舍看直播。'
    }
    state.value.graduation = g
  }
  if (c.gradFollow) {
    const g = { ...(state.value.graduation || defaultGraduation()), active: true }
    const social = Number(state.value.attrs.social) || 0
    let risk = false
    let title = ''
    let detail = ''
    let result = c.gradFollow
    let chipTone = 'good'
    if (c.gradFollow === 'attend') {
      addChoiceFlag('grad_ceremony')
      title = '🎓 毕业典礼见证者'
      detail = '你穿着学位服走进体育馆，和全场一起唱校歌。学位帽抛起来的那一刻，你忽然想起四年前拖着行李箱站在校门口的自己。'
    } else if (c.gradFollow === 'gift') {
      addChoiceFlag('grad_ticket_gift')
      title = '🎁 把名额送给了重要的人'
      detail = '你把票给了爸妈 / 朋友。对方在朋友圈发了九宫格，配文「谢谢我的神仙同学」。你点了个赞，觉得这张票比自己去还值。'
    } else if (c.gradFollow === 'sell') {
      addChoiceFlag('grad_ticket_seller')
      risk = Math.random() < (social >= 75 ? 0 : social >= 60 ? 0.15 : 0.4)
      if (risk) {
        adjustAttr('social', -6)
        addChoiceFlag('grad_exposed')
        result = 'sell_risk'
        title = '😅 卖票被挂上了校园墙'
        detail = '票转了 300 元，但聊天记录被截了图。校园墙那条投稿下面，有人说「吃相难看」。你退了群，决定以后这种事只找熟人。'
        chipTone = 'down'
      } else {
        title = '🤝 把名额转给了同学'
        detail = '票转了 300 元，同学连说谢谢。你拿着这笔钱请室友吃了顿烧烤，算是给毕业季加了个菜。'
      }
    } else if (c.gradFollow === 'buy') {
      risk = Math.random() < (social >= 75 ? 0.05 : social >= 60 ? 0.15 : 0.35)
      if (risk) {
        addChoiceFlag('grad_fake_ticket')
        result = 'fake'
        title = '😅 买到假票'
        detail = '你把 350 元转过去，对方发来一张截图就再也没回消息。检票口刷不出信息，你站在体育馆外听完了一首校歌。'
        chipTone = 'down'
      } else {
        addChoiceFlag('grad_ceremony')
        addChoiceFlag('grad_ticket_buyer')
        title = '🎓 花钱进了场'
        detail = '你从同学的同学手里买到一张票，位置不算好，但能看清台上。毕业典礼结束时，你跟着人群慢慢往外走，觉得这 350 元花得挺值。'
      }
    } else if (c.gradFollow === 'friend') {
      if (social >= 60) {
        addChoiceFlag('grad_ceremony')
        addChoiceFlag('grad_friend_bring')
        title = '🎉 蹭到了朋友的票'
        detail = '朋友把你带进了场，还分了你一半荧光棒。你坐在他旁边，听台上念到一个又一个名字，觉得人缘这东西，关键时候真有用。'
      } else {
        addChoiceFlag('grad_live')
        result = 'friend_fail'
        risk = true
        title = '😅 没找到能带人的朋友'
        detail = '你在群里问了一圈，大家都说票不够。最后你回到宿舍，和室友挤在电脑前看直播，顺便把学士服拍照发给了爸妈。'
        chipTone = 'down'
      }
    } else {
      addChoiceFlag('grad_live')
      title = '📺 宿舍直播毕业典礼'
      detail = '你买了炸鸡和可乐，和室友围在电脑前看直播。镜头扫过观众席时，你们一起找认识的人。虽然没有入场，但这场毕业典礼你也没缺席。'
    }
    state.value.graduation = {
      ...g, followDone: true, follow: c.gradFollow, stage: 'done', result, title, detail, risk
    }
    extraNote += ' ' + detail
    addChip('grad_follow', risk ? '😅' : '🎓', '毕业典礼', title.replace(/^[^\s]+\s/, ''), chipTone)
  }

  // 四六级报名结算
  if (c.cetPack && opts.cetSignup && state.value.cetPicker) {
    const picker = state.value.cetPicker
    const cet = { ...(state.value.cet || defaultCet()) }
    cet.signupStage = stage
    cet.pending = Array.isArray(cet.pending) ? cet.pending.slice() : []
    let feeTotal = 0
    let failCount = 0
    let okCount = 0
    const parts = []
    for (const r of picker.results || []) {
      const label = cetLevelLabel(r.level)
      if (r.success) {
        okCount++
        feeTotal += Number(r.fee) || 0
        cet.pending = cet.pending.concat([{
          level: r.level, dueStage: stage, campus: r.campus, transport: Number(r.transport) || 0,
          fee: Number(r.fee) || 0, retake: !!r.retake, signupStage: stage, done: false
        }])
        parts.push(label + '·' + r.campus + '报名成功（¥' + r.fee + '，' + (r.retake ? '刷分' : '首考') + '，成绩在查分月出）')
      } else {
        failCount++
        parts.push(label + '·' + r.campus + '考位没抢到')
      }
    }
    if (failCount) {
      const pen = applyEffects({ mind: -2 * failCount, anxiety: 3 * failCount, study: -1 * failCount })
      for (const k of Object.keys(pen.delta || {})) {
        if (pen.delta[k]) delta[k] = (delta[k] || 0) + pen.delta[k]
      }
    }
    cet.attempts = (Number(cet.attempts) || 0) + okCount
    totalMoney -= feeTotal
    state.value.cet = cet
    state.value.cetPicker = null
    extraNote += ' 报名结果：' + parts.join('；') + '。'
    if (failCount) extraNote += ' 没抢到考位的科目这学期不能再重试，心态和焦虑也受了影响。'
    if (failCount) addChip('cet_fail', '📉', '抢考位失败', failCount + ' 科 · 不可重试', 'down')
    if (okCount) addChip('cet_ok', '📝', '四六级报名', okCount + ' 科 · ¥' + feeTotal, 'neutral')
    if (!picker.results?.length) extraNote += ' 你没有选择任何科目。'
  }
  // 四六级查分
  if (c.cetReveal) {
    const cet = { ...(state.value.cet || defaultCet()) }
    const pending = Array.isArray(cet.pending) ? cet.pending.slice() : []
    const due = pending.filter((p) => !p.done && Number(p.dueStage) <= stage)
    const target = due.length ? due : []
    if (!target.length) {
      extraNote += ' 这学期没有到期的四六级成绩。'
    } else {
      const results = []
      let passNew = 0
      let failCount = 0
      let improved = 0
      for (const p of target) {
        const old = Number(cet[p.level]) || 0
        let score = rollCetScore(state.value, p.level)
        const pass = cetPassed(score)
        let best = old
        if (p.level === 'cet4') {
          best = Math.max(old, score)
          if (pass) {
            passNew++
            if (old < CET_PASS || score >= old) cet.cet4PassStage = stage
            addChoiceFlag('cet4_pass')
          } else failCount++
          if (old > 0 && score > old) improved++
          cet.cet4 = best
        } else {
          best = Math.max(old, score)
          if (pass) {
            passNew++
            if (old < CET_PASS || score >= old) cet.cet6PassStage = stage
            addChoiceFlag('cet6_pass')
            if (old < 500 && score >= 500) addChoiceFlag('cet6_500')
          } else failCount++
          if (old > 0 && score > old) improved++
          cet.cet6 = best
        }
        results.push({ level: p.level, score, best, old, passed: pass, retake: !!p.retake, campus: p.campus, dueStage: p.dueStage })
        p.done = true
        p.doc = true
      }
      cet.pending = pending
      cet.lastReveal = { stage, results }
      state.value.cet = cet
      if (c.cetReveal === 'calm') { adjustAttr('mind', 1); adjustAttr('anxiety', 1) }
      else if (c.cetReveal === 'roommate') adjustAttr('social', 1)
      else adjustAttr('family', 0)
      if (passNew > 0) { adjustAttr('mind', 2 * passNew); adjustAttr('anxiety', -2 * passNew) }
      if (failCount > 0) { adjustAttr('mind', -3 * failCount); adjustAttr('anxiety', 4 * failCount) }
      const lines = results.map((r) => {
        const label = cetLevelLabel(r.level)
        if (r.retake && r.old > 0) {
          return label + '刷分：' + r.score + '（原 ' + r.old + ' → 取最高 ' + r.best + '，' + (r.passed ? '通过' : '未过 425') + '）'
        }
        return label + '：' + r.score + ' / 710（' + (r.passed ? '通过' : '未过 425') + '）'
      })
      extraNote += ' 查分结果：' + lines.join('；') + '。'
      if (passNew) addChip('cet_pass', '✅', '四六级通过', passNew + ' 科', 'up')
      if (failCount) addChip('cet_fail', '📉', '四六级未过', failCount + ' 科', 'down')
      if (improved) addChip('cet_up', '📈', '刷分提高', improved + ' 科', 'up')
    }
  }

  // 挑战 / 传说目击 / 结局
  if ((e.tags || []).includes('legend')) {
    const legends = meta.value.legends || []
    if (!legends.includes(e.id)) {
      meta.value.legends = legends.concat([e.id])
      setJson(META_KEY, meta.value)
    }
  }
  if (c.badEnd && Number(state.value.stage) !== 1) {
    adjustAttr('mind', -6)
    adjustAttr('anxiety', 8)
    state.value.comprehensive = clamp(Number(state.value.comprehensive || 0) - 4, 0, 100)
    addChoiceFlag('close_call')
    extraNote += ' 这次没有走到最坏的那一步：学院给了通报批评，扣了综测，也让你后怕了很久。'
  }
  if (c.badEnd && Number(state.value.stage) === 1) {
    state.value.endingId = c.badEnd
    recordEnding(c.badEnd)
  }
  if (!e.mechanic) {
    const seenKey = eventSeenKey(e, state.value)
    if (seenKey && !(state.value.seen || []).includes(seenKey)) state.value.seen = state.value.seen.concat([seenKey])
  }
  if (totalMoney) state.value.money = Math.max(0, (Number(state.value.money) || 0) + totalMoney)
  const note = ((c.note || '') + (extraNote ? (c.note ? ' ' : '') + extraNote : '') + (quizNote ? ' ' + quizNote : '')).trim()
  state.value.log = (state.value.log || []).concat([{
    stage: state.value.stage, month: state.value.month, absMonth: state.value.absMonth,
    eventId: e.id, title: e.title, choice: c.t, note, delta, money: totalMoney, research: totalResearch
  }])
  state.value.resultNote = note
  state.value.pending = { delta, money: totalMoney, research: totalResearch, comp: compGain, vol: volGain, extra: extraChips }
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
    q.index += 1; q.picked = null; q.answered = false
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
  if ((Number(state.value.money) || 0) < (Number(spot.cost) || 0)) {
    setTip('这个景点需要 ¥' + spot.cost + '，存款不够，换一个或先攒钱。')
    return
  }
  const ownedBefore = Array.isArray(state.value.travelSpots) && state.value.travelSpots.includes(spot.id)
  const owned = Array.isArray(state.value.travelSpots) ? state.value.travelSpots.slice() : []
  if (!ownedBefore) owned.push(spot.id)
  state.value.travelSpots = owned
  const pick = { ...p }
  state.value.travelPick = null
  choose(pick.choiceIndex, { spot, revisit: ownedBefore })
  if (!ownedBefore) {
    state.value.resultNote = (state.value.resultNote || '') + ' 图鉴收录：' + spot.name + '（' + owned.length + '/' + TRAVEL_SPOTS.length + '，还差 ' + Math.max(0, TRAVEL_SPOTS.length - owned.length) + ' 个）。'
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
  const level = p.levels[p.cursor]
  if (!level) return
  const rate = CET_SEAT_RATE[level]?.[campus] ?? 0.5
  const got = Math.random() < rate
  const transport = campus === currentCampus.value ? 0 : CET_TRANSPORT
  const fee = CET_FEE + transport
  const result = { level, campus, success: got, rate, transport, fee }
  if (got) result.retake = cetIsRetake(state.value, level)
  state.value.cetPicker = {
    ...p,
    results: (p.results || []).concat([result]),
    cursor: p.cursor + 1
  }
  if (state.value.cetPicker.cursor >= p.levels.length) {
    choose(p.choiceIndex, { cetSignup: true })
    return
  }
  save()
}
function cancelCetPicker() {
  if (!state.value.cetPicker) return
  if (state.value.cetPicker.cursor > 0 || (state.value.cetPicker.results || []).length) {
    setTip('已经点过抢考位了，这次机会不能重来。')
    return
  }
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
    settleMonthEnd()
    setPhase('month')
  }
}

/* ---------------- 月末 / 学期末结算 ---------------- */
function settleMonthEnd() {
  const s = state.value
  const key = Number(s.stage) * 100 + Number(s.month)
  if (s.monthSettledFor === key) return
  const notes = []
  const money = Number(s.money) || 0
  if (money < 800) {
    shiftAttr('anxiety', 3)
    shiftAttr('mind', -1)
    notes.push('存款低于 800：焦虑 +3、心态 -1')
  } else if (money >= 12000) {
    shiftAttr('anxiety', -2)
    const cut = Math.min(100, Math.max(0, Math.floor(Number(s.money) || 0)))
    if (cut > 0) {
      s.money = Math.max(0, Number(s.money) - cut)
      const idx = (s.ledger || []).findIndex((l) => l.stage === s.stage && l.month === s.month)
      if (idx >= 0) {
        const l = s.ledger[idx]
        s.ledger[idx] = { ...l, misc: (Number(l.misc) || 0) + cut, net: (Number(l.net) || 0) - cut }
      }
      notes.push('存款 ≥ 12000：焦虑 -2，人情往来支出 -' + cut + ' 元')
    } else {
      notes.push('存款 ≥ 12000：焦虑 -2')
    }
  } else if (money >= 6000) {
    shiftAttr('anxiety', -1)
    notes.push('存款 ≥ 6000：焦虑 -1')
  }
  const decay = {}
  for (const k of ['study', 'social', 'skill', 'experience', 'mind']) {
    const v = Number(s.attrs[k]) || 0
    const d = (k === 'social' || k === 'mind')
      ? (v >= 75 ? -4 : v >= 65 ? -2 : v >= 55 ? -1 : 0)
      : (v >= 70 ? -2 : v >= 60 ? -1 : 0)
    if (d) {
      s.attrs[k] = clamp(v + d, 0, 100)
      decay[k] = d
    }
  }
  const body = Number(s.attrs.body) || 0
  const noBodyDecay = ['fitness', 'home'].includes(s.lastBudget)
  const bd = noBodyDecay ? 0 : (body >= 70 ? -2 : body >= 60 ? -1 : 0)
  if (bd) {
    s.attrs.body = clamp(body + bd, 0, 100)
    decay.body = bd
  }
  const animParts = Object.keys(decay).map((k) => (ATTR_LABELS[k] || k) + ' ' + decay[k])
  if (animParts.length) notes.push('月末自然回落：' + animParts.join(' · '))
  const anx = Number(s.attrs.anxiety) || 0
  if (anx >= 80) {
    s.attrs.mind = clamp((Number(s.attrs.mind) || 0) - 2, 0, 100)
    notes.push('高焦虑侵蚀心态 -2')
  } else if (anx >= 70) {
    s.attrs.mind = clamp((Number(s.attrs.mind) || 0) - 1, 0, 100)
    notes.push('焦虑偏高，心态 -1')
  }
  s.monthSettleNotes = notes
  s.monthSettledFor = key
  save()
}

function settleSemesterRewards() {
  const s = state.value
  const stage = Number(s.stage) || 1
  const noise = Math.round((Math.random() * 2 - 1) * 6)
  s.examNoise = noise
  const exam = examScoreFor(s)
  const rank = examRankFor(exam)
  const failedCourses = exam < 60 ? (exam < 50 ? 2 : 1) : 0
  const gpa = exam >= 60 ? Math.max(0, Math.min(5, (exam - 50) / 10)) : 0
  s.termFailed = failedCourses
  s.termExam = {
    score: exam, gpa: gpa.toFixed(1), rank: rank.label, tone: rank.tone,
    note: rank.note + (failedCourses ? ' 本学期挂科 ' + failedCourses + ' 门，下学期开学要补考。' : ''),
    noise, failedCourses, formula: '学业58% + 出勤14% + 体力10% + 心态8% + 低焦虑10% ± 波动'
  }
  if (failedCourses > 0) {
    addChoiceFlag('failed_course')
    s.unresolvedFailed = (Number(s.unresolvedFailed) || 0) + failedCourses
    const names = COURSE_NAMES[s.majorId] || ['专业基础课', '专业必修课']
    const pending = Array.isArray(s.makeupPending) ? s.makeupPending.slice() : []
    for (let i = 0; i < failedCourses; i++) {
      pending.push({
        id: 'mk_' + stage + '_' + i + '_' + Math.floor(Math.random() * 1e6),
        name: names[Math.min(names.length - 1, i)],
        dueStage: stage + 1, term: stage, passed: false, done: false
      })
    }
    s.makeupPending = pending
  }
  const checkVolunteer = stage % 2 === 0
  const comp = semesterCompAfter(s, checkVolunteer, exam)
  s.compBreakdown = compBreakdown(s, checkVolunteer, exam)
  s.comprehensive = comp
  s.compHistory = (Array.isArray(s.compHistory) ? s.compHistory : []).concat([comp])
  s.lastVolunteer = Number(s.volunteerHours) || 0
  // 学期优秀学生奖学金
  let term = null
  let termReason = ''
  if (failedCourses > 0) {
    termReason = '本学期有 ' + failedCourses + ' 门挂科，不符合优秀学生奖学金评选条件。'
  } else {
    term = TERM_SCHOLARSHIPS.find((x) => exam >= x.minScore && comp >= x.minComp) || null
    if (!term) {
      const third = TERM_SCHOLARSHIPS[TERM_SCHOLARSHIPS.length - 1]
      const reasons = []
      if (exam < third.minScore) reasons.push('期末 ' + exam + ' 未到三等线 ' + third.minScore)
      if (comp < third.minComp) reasons.push('综测 ' + comp + ' 未到三等线 ' + third.minComp)
      if (!reasons.length) reasons.push('排名未进入奖学金名额')
      termReason = '未达到优秀学生奖学金线：' + reasons.join('；') + '。'
    }
  }
  s.termScholarship = term ? { id: term.id, name: term.name, amount: term.amount, exam, comp } : null
  s.scholarshipReason = termReason
  if (term) {
    s.money = (Number(s.money) || 0) + term.amount
    s.scholarships = (s.scholarships || []).concat([{ stage, kind: '学期', id: term.id, name: term.name, amount: term.amount }])
  }
  // 学年奖学金 / 助学金
  let year = null
  let yearReason = ''
  if (stage % 2 === 0) {
    const national = YEAR_SCHOLARSHIPS.find((x) => x.id === 'national')
    const inspire = YEAR_SCHOLARSHIPS.find((x) => x.id === 'inspire')
    const grant = YEAR_SCHOLARSHIPS.find((x) => x.id === 'grant')
    const unresolved = Number(s.unresolvedFailed) || 0
    if (s.loan) {
      if (exam >= national.minScore && comp >= national.minComp && failedCourses === 0 && unresolved === 0) year = national
      else if (exam >= inspire.minScore && comp >= inspire.minComp && unresolved === 0) year = inspire
      else {
        year = grant
        yearReason = '国家奖学金 / 励志奖学金未达到成绩或综合条件，按家庭经济困难认定发放国家助学金。'
      }
    } else if (exam >= national.minScore && comp >= national.minComp && failedCourses === 0 && unresolved === 0) {
      year = national
    } else {
      yearReason = '国家奖学金要求学年期末 ≥' + national.minScore + '、综测 ≥' + national.minComp + ' 且无挂科；未申请家庭经济困难认定，不能参评励志 / 助学金。'
    }
  }
  s.yearScholarship = year ? { id: year.id, name: year.name, amount: year.amount, exam, comp } : null
  s.yearScholarshipReason = yearReason
  if (year) {
    s.money = (Number(s.money) || 0) + year.amount
    s.scholarships = (s.scholarships || []).concat([{ stage, kind: '学年', id: year.id, name: year.name, amount: year.amount }])
  }
  if (stage % 2 === 0) s.volunteerHours = 0
  save()
}

function finishMonth() {
  settleMonthEnd()
  if (Number(state.value.month) < maxMonth.value) {
    state.value.month = Number(state.value.month) + 1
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
    if (Number(state.value.stage) === 1) {
      state.value.endingId = 'end_suspension'
      recordEnding('end_suspension')
      setPhase('ending')
      return
    }
    attrs.mind = clamp(Number(attrs.mind) - 8, 0, 100)
    attrs.anxiety = clamp(Number(attrs.anxiety) - 18, 0, 100)
    state.value.comprehensive = clamp(Number(state.value.comprehensive || 0) - 3, 0, 100)
    state.value.restNote = '这学期你几乎撑不住了。辅导员替你申请了两周休整，课程顺延，状态勉强拉了回来；如果再这样下去，毕业会变得很难。'
    addChoiceFlag('forced_rest')
  }
  if (lastStage) {
    if (Number(attrs.anxiety) >= 80) attrs.mind = clamp(Number(attrs.mind) - 6, 0, 100)
    const id = resolveDetailEnding(state.value)
    state.value.endingId = id
    recordEnding(id)
    setPhase('ending')
    save()
    return
  }
  if (Number(attrs.mind) >= 72 && Number(attrs.anxiety) > 0) attrs.anxiety = clamp(Number(attrs.anxiety) - 4, 0, 100)
  if (Number(attrs.anxiety) >= 80) {
    attrs.mind = clamp(Number(attrs.mind) - 6, 0, 100)
    attrs.anxiety = clamp(Number(attrs.anxiety) - 8, 0, 100)
  }
  state.value.stage++
  state.value.month = 1
  state.value.absMonth = (state.value.stage - 1) * MONTHS_PER_TERM + 1
  state.value.termFailed = 0
  state.value.termExam = null
  state.value.compBreakdown = null
  state.value.termScholarship = null
  state.value.yearScholarship = null
  state.value.scholarshipReason = ''
  state.value.yearScholarshipReason = ''
  beginMonth()
}

/* ---------------- 延长路线 ---------------- */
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
    if (k === 'research') { research += Number(c.e[k]) || 0; continue }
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
  state.value.extendedLog = state.value.extendedLog.concat([{ title: stage.title, choice: c.t, note: c.note, delta }])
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
  setPhase(bookReturn.value || 'play')
}
function restart() {
  const y = selectedYear.value
  const g = selectedGender.value
  const h = selectedHometown.value
  state.value = { ...defaultState(), year: Number(y), gender: g, hometown: h }
  selectedMajor.value = 'cs'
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
  state.value = normalizeState(saved)
  selectedMajor.value = state.value.majorId || 'cs'
  selectedYear.value = state.value.year == null ? 0 : state.value.year
  selectedGender.value = state.value.gender || 'male'
  selectedHometown.value = state.value.hometown || 'default'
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
  state.value.money = Math.max(0, (Number(state.value.money) || 0) + d)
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
  state.value.research = clamp(Number(state.value.research || 0) + d, 0, 100)
  save()
}
function addFlag(flag) {
  markMod()
  if (flag === 'research') { modResearch(5); setTip('科研 +5'); return }
  const routeMap = { route_baoyan: 'baoyan', route_kaoyan_self: 'kaoyan_self', route_kaoyan_out: 'kaoyan_out', route_job: 'job', route_chill: 'chill' }
  if (routeMap[flag]) {
    setRoute(routeMap[flag], { force: true })
    save()
    setTip('已锁定路线：' + routeLabel(routeMap[flag]))
    return
  }
  if (!state.value.flags.includes(flag)) state.value.flags = state.value.flags.concat([flag])
  if (flag === 'bigco_offer') {
    state.value.job = { ...(state.value.job || defaultJob()), offer: true, company: '大厂', source: '大厂转正' }
  }
  if (flag === 'license_done') {
    state.value.license = { ...(state.value.license || {}), step: 4, passed: true, enrolled: true }
  }
  save()
  setTip('已添加：' + flag)
}
function skipEvent() {
  const e = currentEvent.value
  if (e?.mechanic) {
    setTip('机制事件不能跳过，请选择一个选项。')
    return
  }
  markMod()
  const skipKey = eventSeenKey(e, state.value)
  if (skipKey && !state.value.seen.includes(skipKey)) state.value.seen = state.value.seen.concat([skipKey])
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
    state.value.termFailed = 0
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
  return Object.keys(delta || {}).filter((k) => delta[k]).map((k) => labels[k] + (delta[k] > 0 ? ' +' : ' ') + delta[k]).join(' · ')
}
function pendingText(p) {
  if (!p) return ''
  const parts = []
  const d = deltaText(p.delta)
  if (d) parts.push(d)
  if (p.money) parts.push('💰 生活费 ' + (p.money > 0 ? '+' : '') + p.money)
  if (p.research) parts.push('🔬 科研 ' + (p.research > 0 ? '+' : '') + p.research)
  return parts.join(' · ')
}
function planEffectChips(plan) {
  if (!plan) return []
  const out = []
  for (const k of Object.keys(plan.e || {})) {
    const n = Number(plan.e[k]) || 0
    if (!n) continue
    out.push({ k, label: (ATTR_LABELS[k] || k) + ' ' + (n > 0 ? '+' : '') + n, tone: k === 'anxiety' ? (n > 0 ? 'down' : 'up') : n > 0 ? 'up' : 'down' })
  }
  return out
}
function planRisk(plan) {
  if (!plan?.risk) return 0
  if (plan.cook) return Math.min(0.55, Number(plan.risk) + Math.max(0, Number(state.value.cookMonths) || 0) * 0.04)
  return Number(plan.risk)
}
function planHint(plan) {
  if (!plan) return ''
  const parts = []
  for (const k of Object.keys(plan.e || {})) {
    const n = Number(plan.e[k]) || 0
    if (n) parts.push((ATTR_LABELS[k] || k) + ' ' + (n > 0 ? '+' : '') + n)
  }
  if (plan.income) parts.push('+' + plan.income + ' 元')
  return parts.join(' · ')
}
function eventCategory(e) {
  const tags = e?.tags || []
  if (tags.includes('mechanic')) return '机制'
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
  if (tags.includes('party')) return '聚餐'
  if (tags.includes('lottery')) return '刮刮乐'
  if (tags.includes('home')) return '居家'
  if (tags.includes('study') || tags.includes('exam') || tags.includes('cet') || tags.includes('kaoyan') || tags.includes('baoyan') || tags.includes('makeup')) return '机制'
  if (tags.includes('money')) return '生活'
  return '校园'
}
function eventMark(e) {
  const t = e?.tags || []
  if (t.includes('legend')) return '传说'
  if (t.includes('gala') || t.includes('license') || t.includes('mechanic')) return '重要'
  if (t.includes('story')) return '主线'
  return ''
}
function monthLabelOf(m, stage) {
  return monthLabelFor(stage || state.value.stage, m)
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
  if (tags.includes('work')) return '💼'
  if (tags.includes('food')) return '🍜'
  if (tags.includes('study') || tags.includes('exam')) return '📚'
  if (tags.includes('body')) return '🏃'
  if (tags.includes('social')) return '🍻'
  if (tags.includes('tourism')) return '🌊'
  if (tags.includes('money')) return '💰'
  if (tags.includes('calendar')) return '📅'
  if (tags.includes('cet')) return '📝'
  if (tags.includes('kaoyan') || tags.includes('baoyan')) return '🎓'
  if (tags.includes('party')) return '🍻'
  if (tags.includes('lottery')) return '🎰'
  return '🎓'
}
const feedbackReady = computed(() => typeof window !== 'undefined' && typeof window.__QDU_ADV_FEEDBACK__ === 'function')
function openFeedback() {
  if (!feedbackReady.value) return
  try {
    window.__QDU_ADV_FEEDBACK__({ source: 'ending', endingId: state.value.endingId, endingTitle: endingData.value.title })
  } catch { /* 宿主未接住时忽略 */ }
}
async function shareEnding() {
  const e = endingData.value
  const gradLine = gradState.value.active && gradState.value.title ? '毕业典礼：' + gradState.value.title + '\n' : ''
  const kwLine = endingKeywords.value.length ? '四年关键词：' + endingKeywords.value.join(' · ') + '\n' : ''
  const photoLine = phase.value === 'ending' && endingData.value.group !== 'bad' && graduationCompanions.value.length
    ? '毕业照：' + graduationCompanions.value.map((p) => p.label).join('、') + '\n' : ''
  const text = '我在《青大模拟器》解锁了「' + e.title + '」\n' +
    major.value.name + ' · ' + year.value.label + ' · ' + endingBadge.value + '\n' +
    kwLine + photoLine +
    '学业 ' + state.value.attrs.study + ' · 社交 ' + state.value.attrs.social +
    ' · 体力 ' + state.value.attrs.body + ' · 心态 ' + state.value.attrs.mind +
    ' · 技能 ' + state.value.attrs.skill + ' · 阅历 ' + state.value.attrs.experience +
    ' · 焦虑 ' + state.value.attrs.anxiety + '\n' +
    '生活费 ' + state.value.money + ' · 科研 ' + state.value.research + '\n' +
    (state.value.modUsed ? '本局使用过修改器，不计入排行榜\n' : '') +
    gradLine + '来青大导航游戏角，把四年读得更细一点。'
  if (typeof window !== 'undefined' && typeof window.__QDU_ADV_SHARE__ === 'function') {
    try {
      window.__QDU_ADV_SHARE__({ title: '青大模拟器 · ' + e.title, text })
      return
    } catch { /* 宿主不支持时回退到系统分享 */ }
  }
  try {
    if (navigator.share) { await navigator.share({ title: '青大模拟器 · ' + e.title, text }); return }
  } catch { return }
  try {
    await navigator.clipboard.writeText(text)
    setTip('已复制，去分享吧')
  } catch { setTip('复制失败，请手动截图') }
}
/* ---------- 结局海报（3:4 · 1080×1440，纯 Canvas，端内外通用） ---------- */
const POSTER_ATTRS = [
  ['study', '学业'], ['social', '社交'], ['body', '体力'], ['mind', '心态'],
  ['skill', '技能'], ['experience', '阅历'], ['anxiety', '焦虑']
]
function endingPosterInfo() {
  const e = endingData.value
  const extend = phase.value === 'extendEnding'
  const bad = e.group === 'bad'
  const label = extend ? '延长路线结局' : bad ? '错误结局' : '毕业结局'
  const parts = [major.value.name, year.value.label]
  if (!bad && phase.value === 'ending' && careerOutcome.value?.path) {
    parts.push('去向：' + careerOutcome.value.path + (careerOutcome.value.salary ? ' · 起薪 ¥' + careerOutcome.value.salary : ''))
  }
  if (!extend && phase.value === 'ending' && !bad && graduationCompanions.value.length) {
    parts.push('毕业照：' + graduationCompanions.value.map((p) => p.label).join('、'))
  }
  const kw = endingKeywords.value.slice(0, 5)
  if (kw.length) parts.push('关键词：' + kw.join(' · '))
  return {
    label, title: e.title || '青大结局', emoji: e.emoji || '🎓',
    desc: e.ai || e.desc || '', badge: endingBadge.value,
    lines: parts.slice(0, 4), attrs: POSTER_ATTRS.map(([k, n]) => ({ n, v: Number(state.value.attrs?.[k]) || 0 }))
  }
}
function posterShareText() {
  const info = endingPosterInfo()
  const lines = ['我在《青大模拟器》解锁了「' + info.title + '」', major.value.name + ' · ' + year.value.label + ' · ' + info.badge]
  if (endingKeywords.value.length) lines.push('四年关键词：' + endingKeywords.value.join(' · '))
  if (info.label === '毕业结局' && careerOutcome.value?.path) {
    lines.push('毕业去向：' + careerOutcome.value.path + (careerOutcome.value.salary ? ' · 起薪 ¥' + careerOutcome.value.salary : ''))
  }
  if (phase.value === 'ending' && endingData.value.group !== 'bad' && graduationCompanions.value.length) {
    lines.push('毕业照：' + graduationCompanions.value.map((p) => p.label).join('、'))
  }
  lines.push('来青大模拟器，把四年读得更细一点。')
  return lines.join('\n')
}
function drawEndingPoster() {
  const W = 1080
  const H = 1440
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  const info = endingPosterInfo()
  const rr = (x, y, w, h, r) => {
    const rad = Math.min(r, w / 2, h / 2)
    ctx.beginPath()
    ctx.moveTo(x + rad, y)
    ctx.arcTo(x + w, y, x + w, y + h, rad)
    ctx.arcTo(x + w, y + h, x, y + h, rad)
    ctx.arcTo(x, y + h, x, y, rad)
    ctx.arcTo(x, y, x + w, y, rad)
    ctx.closePath()
  }
  const wrap = (text, maxW, maxLines) => {
    const rows = []
    let line = ''
    for (const ch of String(text || '')) {
      if (ch === '\n') { rows.push(line); line = ''; if (rows.length >= maxLines) break; continue }
      if (ctx.measureText(line + ch).width > maxW && line) {
        rows.push(line)
        line = ch
        if (rows.length >= maxLines) break
      } else line += ch
    }
    if (line && rows.length < maxLines) rows.push(line)
    if (rows.length === maxLines && String(text || '').length > rows.join('').length + 2) {
      rows[maxLines - 1] = rows[maxLines - 1].slice(0, -1) + '…'
    }
    return rows
  }
  const txt = (text, x, y, size, weight, color, align = 'left') => {
    ctx.font = weight + ' ' + size + 'px "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif'
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.textBaseline = 'alphabetic'
    ctx.fillText(String(text || ''), x, y)
  }
  // 海风深蓝底 + 两枚柔光
  const bg = ctx.createLinearGradient(0, 0, 0, H)
  bg.addColorStop(0, '#082247')
  bg.addColorStop(0.52, '#123c7a')
  bg.addColorStop(1, '#061b36')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)
  ctx.beginPath(); ctx.arc(920, 150, 330, 0, Math.PI * 2); ctx.fillStyle = 'rgba(96,165,250,0.16)'; ctx.fill()
  ctx.beginPath(); ctx.arc(120, 1280, 300, 0, Math.PI * 2); ctx.fillStyle = 'rgba(251,191,36,0.10)'; ctx.fill()
  // 顶部栏目
  txt('青岛大学 · 非官方校园同人', 76, 84, 25, '600', 'rgba(224,242,254,0.78)')
  txt('QDU SIMULATOR', W - 76, 84, 25, '700', 'rgba(147,197,253,0.92)', 'right')
  ctx.fillStyle = 'rgba(255,255,255,0.18)'
  ctx.fillRect(76, 110, W - 152, 2)
  // 结局徽章
  ctx.font = '700 27px "PingFang SC", "Microsoft YaHei", sans-serif'
  const labelW = ctx.measureText(info.label).width + 48
  rr(76, 152, labelW, 54, 27); ctx.fillStyle = 'rgba(96,165,250,0.26)'; ctx.fill()
  txt(info.label, 76 + labelW / 2, 189, 27, '700', '#dbeafe', 'center')
  txt('✨ ' + info.badge, W - 76, 189, 27, '600', 'rgba(253,230,138,0.95)', 'right')
  // emoji + 标题
  txt(info.emoji, W / 2, 386, 136, '400', '#ffffff', 'center')
  ctx.font = '800 78px "PingFang SC", "Microsoft YaHei", sans-serif'
  let titleSize = 78
  while (ctx.measureText(info.title).width > 900 && titleSize > 44) {
    titleSize -= 4
    ctx.font = '800 ' + titleSize + 'px "PingFang SC", "Microsoft YaHei", sans-serif'
  }
  txt(info.title, W / 2, 486, titleSize, '800', '#ffffff', 'center')
  ctx.fillStyle = 'rgba(253,230,138,0.85)'
  ctx.fillRect(W / 2 - 44, 514, 88, 4)
  // 结局描述 / 复盘
  ctx.font = '500 30px "PingFang SC", "Microsoft YaHei", sans-serif'
  const descRows = wrap(info.desc, 912, 5)
  descRows.forEach((row, i) => txt(row, 84, 580 + i * 48, 30, '500', 'rgba(226,239,255,0.9)'))
  // 标签信息行
  let y = 580 + descRows.length * 48 + 26
  info.lines.forEach((s) => {
    ctx.beginPath(); ctx.arc(94, y - 9, 5, 0, Math.PI * 2); ctx.fillStyle = '#fbbf24'; ctx.fill()
    ctx.font = '600 27px "PingFang SC", "Microsoft YaHei", sans-serif'
    let t = s
    while (ctx.measureText(t).width > 880 && t.length > 4) t = t.slice(0, -2)
    if (t !== s) t = t.slice(0, -1) + '…'
    txt(t, 114, y, 27, '600', 'rgba(219,234,254,0.92)')
    y += 42
  })
  // 七维属性格
  const cellW = 120
  const gap = 9
  const startX = (W - (cellW * 7 + gap * 6)) / 2
  const cellY = 1150
  info.attrs.forEach((a, i) => {
    const x = startX + i * (cellW + gap)
    rr(x, cellY, cellW, 90, 18); ctx.fillStyle = 'rgba(255,255,255,0.09)'; ctx.fill()
    txt(a.n, x + cellW / 2, cellY + 34, 22, '600', 'rgba(191,219,254,0.82)', 'center')
    txt(a.v, x + cellW / 2, cellY + 74, 34, '800', '#ffffff', 'center')
  })
  // 底部
  ctx.fillStyle = 'rgba(255,255,255,0.18)'
  ctx.fillRect(76, 1298, W - 152, 2)
  txt('已解锁 ' + totalUnlocked.value + ' / ' + TOTAL_ENDINGS.value + ' 个结局 · 生活费结余 ' + (Number(state.value.money) || 0) + ' 元 · 科研 ' + (Number(state.value.research) || 0), W / 2, 1348, 25, '600', 'rgba(219,234,254,0.85)', 'center')
  txt('来青大模拟器，把四年读得更细一点', W / 2, 1394, 24, '600', 'rgba(253,230,138,0.82)', 'center')
  return canvas
}
function openEndingPoster() {
  if (typeof document === 'undefined') return
  try {
    posterCanvas = drawEndingPoster()
    posterUrl.value = posterCanvas.toDataURL('image/jpeg', 0.92)
  } catch { setTip('海报生成失败，可以直接用「分享结局」') }
}
function closePoster() {
  posterUrl.value = ''
  posterCanvas = null
}
async function savePoster() {
  if (!posterCanvas || !posterUrl.value) return
  if (typeof window !== 'undefined' && typeof window.__QDU_ADV_SAVE_IMAGE__ === 'function') {
    try {
      const ok = await window.__QDU_ADV_SAVE_IMAGE__(posterUrl.value, 'qdu-adventure-ending.jpg')
      if (ok) { setTip('已保存到相册'); return }
    } catch { /* 回退到浏览器下载 */ }
  }
  try {
    const a = document.createElement('a')
    a.href = posterUrl.value
    a.download = 'qdu-adv-ending-' + (state.value.endingId || 'ending') + '.jpg'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTip('已开始下载海报')
  } catch { setTip('保存失败，请长按海报图片保存') }
}
async function copyPosterText() {
  const text = posterShareText()
  try {
    await navigator.clipboard.writeText(text)
    setTip('海报文案已复制')
    return
  } catch { /* 回退 */ }
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.left = '-9999px'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
    setTip('海报文案已复制')
  } catch { setTip('复制失败，请长按海报保存') }
}
async function publishPoster() {
  if (!posterCanvas) return
  const e = endingData.value
  if (typeof window !== 'undefined' && typeof window.__QDU_ADV_PUBLISH_CANVAS__ === 'function') {
    try {
      const ok = await window.__QDU_ADV_PUBLISH_CANVAS__(posterCanvas, {
        title: '【青大模拟器】解锁结局「' + e.title + '」',
        content: posterShareText(),
        url_query: { target_page: 'index' }
      })
      if (ok) { setTip('已打开贴吧发帖页'); return }
    } catch { /* 回退 */ }
  }
  await copyPosterText()
  await savePoster()
}

onMounted(() => {
  isDark.value = document.body.classList.contains('dark')
  slotExists.value = !!getJson(SLOT_KEY, null)
  if (typeof window !== 'undefined') window.scrollTo(0, 0)
  if (phase.value === 'play' && !state.value.queue.length && state.value.stage <= totalStages.value) {
    beginMonth()
  }
  if (phase.value === 'graduation') {
    phase.value = 'ending'
    state.value.phase = 'ending'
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
        <div class="dh-title">四十个月，从报到到毕业</div>
        <div class="dh-sub">{{ DETAIL_ENDINGS.length }} 个完整版结局 + 简单版 {{ ADV_ENDINGS.length }} 个 = 共 {{ TOTAL_ENDINGS }} 个 · {{ DETAIL_LEGENDS.length }} 条校园传说 · 8 学期（临床 10 学期）</div>
        <div class="dh-chips">
          <span>开局暑假</span>
          <span>早八</span>
          <span>封校</span>
          <span>四六级</span>
          <span>考研 / 推免</span>
          <span>毕业照</span>
        </div>
        <div class="dh-note">这里只选性别、入学年级和家乡。开局先过「高考后的暑假」：查分（先显示「？？？」）、只选 1 个想玩专业、揭晓分数并录取、定生活费、考虑助学贷款、水新生群、安排暑假、定毕业方向、决定要不要报驾校、置办开学用品。真正的四年从 9 月开始：每个月先算生活费，再决定把时间花在教室、实验室、球场还是宿舍；疫情、海军节、外卖商战和校园跑恢复会按真实年份找上你；去向在大三下（6 月）锁定，毕业后的路和前期积累、简历、实习与科研强联动。</div>
      </div>

      <button class="guide-cta" @click="openGuide('intro')">
        <b>🧭 第一次玩？先看 30 秒导览</b>
        <span>属性范围 / 结局条件 / 校园传说 / 四六级与考研推免 →</span>
      </button>
      <div class="config-meta">
        🏆 已解锁 {{ totalUnlocked }} / {{ TOTAL_ENDINGS }} 个结局 · 👀 目击 {{ (meta.legends || []).length }} / {{ DETAIL_LEGENDS.length }} 条校园传说
      </div>
      <div class="config-progress"><i :style="{ width: Math.min(100, totalUnlocked / TOTAL_ENDINGS * 100) + '%' }"></i></div>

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
        专业与钱怎么定
        <span class="tag">都在开局暑假里</span>
      </div>
      <div class="gender-note">
        开局固定考上青岛大学，但专业和专业之外的路线都由你定：查分前先选 1 个真想读的专业，分数揭晓后没有平行志愿、没有调剂，你会带着「稳录 / 压线 / 捡漏」的心情走进校门。生活费、助学贷款、新生群、暑假安排、毕业方向和开学准备，也都在这个暑假一步步选。
      </div>

      <div class="detail-actions">
        <button class="btn accent" @click="startNew">开始新的一局 · 进入开局暑假</button>
        <button v-if="hasProgress" class="btn" @click="continueGame">继续上次进度</button>
        <button v-if="slotExists" class="btn ghost" @click="loadSlot">读取手动存档</button>
        <button class="btn ghost" @click="openGuide('intro')">玩法导览</button>
        <button class="btn ghost" @click="openBook('config')">结局册 / 校园传说</button>
        <button class="btn ghost" @click="emit('back')">{{ backLabel }}</button>
      </div>
      <div class="detail-foot">进度保存在本机；结局册解锁进度合并计算。</div>
    </template>

    <!-- 开局暑假 -->
    <template v-else-if="phase === 'startup'">
      <div class="month-top">
        <div>
          <span class="mt-kicker">{{ year.label }} · {{ startupDateLabel }} · 高考结束，暑假开始</span>
          <b class="mt-title">{{ startupStepInfo.emoji }} {{ startupStepInfo.label }}</b>
        </div>
        <span class="mt-count">第 {{ startupStepIndex + 1 }} / {{ STARTUP_STEPS.length }} 步 · 存款 ¥{{ state.money }}</span>
      </div>
      <div class="detail-progress"><i :style="{ width: ((startupStepIndex + 1) / STARTUP_STEPS.length * 100) + '%' }"></i></div>
      <div class="startup-steps">
        <span
          v-for="(s, i) in STARTUP_STEPS"
          :key="s.id"
          class="ss-item"
          :class="{ done: i < startupStepIndex, active: i === startupStepIndex }"
        >
          <i>{{ i < startupStepIndex ? '✓' : (i + 1) }}</i>
          <em>{{ s.label }}</em>
        </span>
      </div>

      <div class="startup-profile">
        <span>👤 {{ selectedGender === 'female' ? '女生' : '男生' }}</span>
        <span>🏫 {{ hometownData?.label || '家乡' }} · 单程 ¥{{ hometownData?.fare ?? 0 }}</span>
        <span>💼 初始资金 ¥{{ state.money }}</span>
      </div>

      <div v-if="startup.flash" class="startup-flash">{{ startup.flash }}</div>

      <!-- 1. 查分 + 选专业 -->
      <div v-if="startup.step === 'score'" class="startup-card">
        <div class="sc-title">📝 查分前，先选一个专业</div>
        <p class="sc-text">查分页面已经打开，但志愿表上只能填一个专业——没有平行志愿，也没有调剂。选一个你真想读四年的，再揭晓分数。</p>
        <div class="gk-context">
          <span>山东 2020 参考：一段线 <b>{{ GAOKAO_2020.firstLine }}</b> · 特控线 <b>{{ GAOKAO_2020.specialLine }}</b></span>
          <span>青大普通类：最低 <b>{{ GAOKAO_2020.qduMin }}</b>（位次 {{ formatRank(GAOKAO_2020.qduMinRank) }}）· 最高 <b>{{ GAOKAO_2020.qduMax }}</b></span>
        </div>
        <div class="startup-score" :class="{ mystery: !startup.scoreRolled }">
          <span>你的高考总分</span>
          <b>{{ startup.scoreRolled ? startupScore : '？？？' }}</b>
          <em>/ 750</em>
        </div>
        <template v-if="!startup.scoreRolled">
          <div class="pref-progress">已选：{{ startup.majorChoice ? majorById(startup.majorChoice)?.name : '还没选' }}</div>
          <div class="pref-grid">
            <button
              v-for="m in DETAIL_MAJORS"
              :key="m.id"
              class="pref-card"
              :class="{ active: startup.majorChoice === m.id }"
              @click="startupChooseMajor(m.id)"
            >
              <b>{{ m.name }}</b>
              <span>{{ m.college }} · {{ m.campus }}</span>
              <em>
                热度 {{ '★'.repeat(startupMajorHeat(m.id)) }}{{ '☆'.repeat(5 - startupMajorHeat(m.id)) }}
                <i class="pref-tags">{{ (m.tags || []).slice(0, 2).join(' / ') }}</i>
              </em>
              <small class="pref-line">{{ startupLineText(m.id) }}</small>
            </button>
          </div>
          <div class="startup-actions">
            <button class="btn accent" :disabled="!startup.majorChoice" @click="startupRevealScore">揭晓分数 →</button>
          </div>
          <p class="sc-hint">参考线是 2020 年山东普通类常规批各专业（类）最低分与位次。分数会在参考线附近浮动（-12 ~ +30），无论高低你都会被这个专业录取；差别在于你带着什么心情走进校门。</p>
        </template>
        <template v-else>
          <div v-if="startupAdmission" class="gk-reveal">
            <span v-if="!startupAdmission.art">2020 山东综合改革 · 全省位次约 <b>{{ formatRank(startupAdmission.rank) }}</b></span>
            <span v-else>艺术类本科文化控制线 {{ GAOKAO_2020.artCultureLine }} · 按综合分录取</span>
            <span>{{ startupAdmission.lineLabel }}</span>
          </div>
          <p class="sc-text">{{ startup.scoreReaction }}</p>
          <div class="sc-hint">你选的是 <b>{{ startupAdmission?.majorName }}</b>（2020 参考：{{ startupAdmission?.lineName }}）。分数已经揭晓，接下来看录取结果。</div>
          <div class="startup-actions">
            <button class="btn accent" @click="startupStepTo('admission')">看录取结果 →</button>
          </div>
        </template>
      </div>

      <!-- 2. 录取 -->
      <div v-else-if="startup.step === 'admission'" class="startup-card">
        <div class="sc-title">📨 录取结果</div>
        <template v-if="startupAdmission">
          <div class="admit-badge" :class="startupAdmission.verdictTone">{{ startupAdmission.verdictLabel }}</div>
          <div class="admit-major">
            <b>{{ startupAdmission.majorName }}</b>
            <span>{{ startupAdmission.college }} · {{ startupAdmission.campus }}</span>
          </div>
          <div class="startup-score">
            <span>高考总分</span>
            <b>{{ startupAdmission.score }}</b>
            <em>/ 750</em>
          </div>
          <div class="gk-reveal">
            <span v-if="!startupAdmission.art">2020 山东位次约 <b>{{ formatRank(startupAdmission.rank) }}</b></span>
            <span v-else>艺术类文化分</span>
            <span>{{ startupAdmission.lineLabel }}</span>
          </div>
          <p class="sc-text muted">参考专业：{{ startupAdmission.lineName }} · 你{{ startupAdmission.gap >= 0 ? '高出' : '低了' }} {{ Math.abs(startupAdmission.gap) }} 分</p>
          <p class="sc-text">{{ startupAdmission.desc }}</p>
          <div class="admit-joke">「{{ startupAdmission.joke }}」</div>
          <div class="sc-hint">{{ startupAdmission.phdNote }}</div>
          <p class="gk-source">数据来源：{{ startupAdmission.source }} · 2020 山东普通类一段线 449 / 特控线 532</p>
          <div class="startup-actions">
            <button class="btn accent" @click="startupStepTo('allowance')">收下录取通知，算算生活费 →</button>
          </div>
        </template>
        <p v-else class="sc-text">还没有录取结果，请先回到上一步揭晓分数。</p>
      </div>

      <!-- 4. 生活费 -->
      <div v-else-if="startup.step === 'allowance'" class="startup-card">
        <div class="sc-title">💰 每月生活费</div>
        <p class="sc-text">爸妈把选择权交给了你：每个月给多少生活费，你说了算。档位越高手头越宽，但家里也会觉得你该过得精打细算一点；档位越低越要算着花。</p>
        <div class="tier-grid">
          <button
            v-for="t in ALLOWANCE_TIERS"
            :key="t.id"
            class="tier-card"
            :class="{ active: startup.allowanceTier === t.id }"
            @click="startupChooseTier(t.id)"
          >
            <b>{{ t.emoji }} {{ t.label }}</b>
            <em>¥{{ t.amount }} / 月</em>
            <span>{{ t.desc }}</span>
          </button>
        </div>
        <div class="sc-hint">当前已选：<b>{{ startupTier.label }} · ¥{{ startupTier.amount }}/月</b>。固定开销（水电、话费、日用品）约 ¥450–510/月，剩下的才是吃饭和社交。</div>
        <div class="startup-actions">
          <button class="btn accent" @click="startupStepTo('loan')">下一步：助学贷款 →</button>
        </div>
      </div>

      <!-- 5. 助学贷款 -->
      <div v-else-if="startup.step === 'loan'" class="startup-card">
        <div class="sc-title">🏦 助学贷款</div>
        <p class="sc-text">生源地信用助学贷款每年最多 16000 元，先代扣学费（5500）和住宿费（1000），余额进你的生活费。代价是：家里每月少给 300 元，毕业时贷款本金要你自己慢慢还。</p>
        <div class="loan-row">
          <button class="loan-card" :class="{ active: !startupLoan }" @click="startupChooseLoan(false)">
            <b>🏠 不申请</b>
            <span>学费 5500/年与住宿费 1000/年由家里直接承担，不扣你的每月现金；毕业无贷款负债。</span>
            <em>手头紧一点，但一身轻</em>
          </button>
          <button class="loan-card" :class="{ active: startupLoan }" @click="startupChooseLoan(true)">
            <b>🏦 申请助学贷款</b>
            <span>每年 16000 到账，先扣学费与住宿费，余额进生活费；每月家里少给 300 元；可参评励志奖学金与助学金。</span>
            <em>大学手头宽裕，毕业慢慢还</em>
          </button>
        </div>
        <div class="sc-hint">当前已选：<b>{{ startupLoan ? '申请助学贷款' : '不申请' }}</b>。贷款本金会在毕业账单里单独列出。</div>
        <div class="startup-actions">
          <button class="btn accent" @click="startupStepTo('group')">下一步：新生群 →</button>
        </div>
      </div>

      <!-- 6. 新生群 -->
      <div v-else-if="startup.step === 'group'" class="startup-card">
        <div class="sc-title">💬 新生群</div>
        <p class="sc-text">录取通知书里夹着新生群二维码。五百人的群里，学长在卖电话卡，学姐在发宿舍照片，有人已经在问「高数难不难」。你决定怎么水群？</p>
        <div class="startup-option-list">
          <button v-for="o in NEWBIE_GROUP_OPTIONS" :key="o.id" class="startup-option" @click="startupChooseGroup(o.id)">
            <b>{{ o.label }}</b>
            <span>{{ effectTextFor(o.e) }}</span>
          </button>
        </div>
      </div>

      <!-- 7. 暑假安排 -->
      <div v-else-if="startup.step === 'summer'" class="startup-card">
        <div class="sc-title">🏖️ 暑假安排</div>
        <p class="sc-text">距离开学还有两个多月。这是你人生里最没有作业的一个暑假——打算怎么花？</p>
        <div class="startup-option-list">
          <button v-for="o in SUMMER_PLANS" :key="o.id" class="startup-option" @click="startupChooseSummer(o.id)">
            <b>{{ o.label }}</b>
            <span>
              {{ effectTextFor(o.e) }}
              <template v-if="o.money > 0"> · 收入 +{{ o.money }} 元</template>
              <template v-else-if="o.money < 0"> · 花费 ¥{{ Math.abs(o.money) }}</template>
              <template v-else> · 不花钱</template>
            </span>
          </button>
        </div>
      </div>

      <!-- 8. 毕业方向 -->
      <div v-else-if="startup.step === 'direction'" class="startup-card">
        <div class="sc-title">🧭 开学前，先定个大概方向</div>
        <p class="sc-text">这不是终身合同。之后每学期都可以改，但早点有一个大概方向，选课、社团和假期安排会更有数。</p>
        <div class="startup-option-list">
          <button v-for="o in STARTUP_DIRECTIONS" :key="o.id" class="startup-option" @click="startupChooseDirection(o.id)">
            <b>{{ o.emoji }} {{ o.label }}</b>
            <span>{{ o.desc }} · {{ effectTextFor(o.e) }}</span>
          </button>
        </div>
        <p class="sc-hint">方向只影响开局属性和默认去向意向，后续事件仍可改；选错不会锁死。</p>
      </div>

      <!-- 9. 驾照 -->
      <div v-else-if="startup.step === 'license'" class="startup-card">
        <div class="sc-title">🚗 驾照：要不要现在报名？</div>
        <template v-if="startup.license && startup.license.enrolled">
          <div class="license-enrolled">
            <b>已报名驾校</b>
            <span>{{ startup.license.fundedBy === 'family' ? '爸妈垫付了 3200 元报名费；补考费要你自己出。' : '你从存款里付了 3200 元报名费；补考费另算。' }}</span>
          </div>
          <p class="sc-text">这个暑假还剩一个多月。你打算考几科？（寒假最多 2 科，暑假最多 4 科；每科都要花体力和精力，挂科还要交补考费重新排队。）</p>
          <div class="license-batches">
            <button v-for="b in [0, 1, 2, 3, 4]" :key="b" class="license-batch" @click="startupLicenseBatch(b)">
              <b>{{ b === 0 ? '先不考，只练车' : '考 ' + b + ' 科' }}</b>
              <span>
                {{ b === 0 ? '体力 +2 · 心态 +2' : b <= 1 ? '体力 -1 · 技能 +1 · 焦虑 +1' : b === 2 ? '体力 -2 · 学业 +1 · 技能 +1 · 焦虑 +2' : b === 3 ? '体力 -4 · 学业 +2 · 技能 +2 · 焦虑 +3' : '体力 -6 · 心态 -1 · 学业 +3 · 技能 +2 · 焦虑 +4' }}
              </span>
            </button>
          </div>
          <div class="startup-actions">
            <button class="btn ghost" @click="startupStepTo('prep')">这个暑假先不考，去开学准备 →</button>
          </div>
        </template>
        <template v-else>
          <p class="sc-text">驾校报名费 3200 元，一次交清。寒假每期最多考 2 科，暑假最多考 4 科，四个科目可以分散在多个假期里完成；也可以等寒假或以后再说。</p>
          <div class="startup-option-list">
            <button class="startup-option" @click="startupLicenseEnroll('family')">
              <b>🏠 让爸妈先垫 3200 元报名</b>
              <span>不动你的存款；补考费要自己出。</span>
            </button>
            <button class="startup-option" :class="{ disabled: state.money < 3200 }" @click="startupLicenseEnroll('self')">
              <b>💳 用自己的存款报名（¥3200）</b>
              <span>{{ state.money >= 3200 ? '存款会直接少 3200 元。' : '存款不足 3200 元（当前 ¥' + state.money + '），先选家里垫付或等以后。' }}</span>
            </button>
            <button class="startup-option" @click="startupLicenseSkip()">
              <b>⏭️ 暂时不报名，等寒假再说</b>
              <span>到寒假后会再收到驾校报名的机制事件，学费不变。</span>
            </button>
          </div>
        </template>
      </div>

      <!-- 9. 开学准备 -->
      <div v-else-if="startup.step === 'prep'" class="startup-card">
        <div class="sc-title">🎒 开学准备</div>
        <p class="sc-text">九月的军训和开学就在眼前。被褥、盆、插排、笔记本、教材……你打算怎么置办？</p>
        <div class="startup-option-list">
          <button v-for="o in PREP_OPTIONS" :key="o.id" class="startup-option" @click="startupChoosePrep(o.id)">
            <b>{{ o.label }}</b>
            <span>
              {{ effectTextFor(o.e) }}
              <template v-if="o.money < 0"> · 花费 ¥{{ Math.abs(o.money) }}</template>
              <template v-else> · 不花钱</template>
            </span>
          </button>
        </div>
        <p class="sc-hint">点选任意一项即完成开局，进入 9 月的第一个月。之后每个月先选生活费方案，再处理当月事件。</p>
      </div>

      <div class="detail-toolbar">
        <button v-if="startup.step === 'allowance'" class="btn ghost" @click="startupStepTo('admission')">← 回看录取</button>
        <button v-else-if="startup.step === 'loan'" class="btn ghost" @click="startupStepTo('allowance')">← 改生活费</button>
        <button class="btn ghost" @click="openBook('startup')">结局册</button>
        <button class="btn ghost" @click="openGuide('intro')">导览</button>
        <button class="btn ghost" @click="startupRestart">重选年级 / 性别 / 家乡</button>
      </div>
    </template>

    <!-- 月度预算 -->
    <template v-else-if="phase === 'budget'">
      <div class="month-top">
        <div>
          <span class="mt-kicker">{{ stageCfg.label }} · {{ monthInfo.label }} · 本学期第 {{ state.month }} / {{ maxMonth }} 月</span>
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
          <span v-if="budgetExtra.loanIn">🏦 助学贷款到账 <em class="up">+{{ budgetExtra.loanIn }}</em></span>
          <span v-if="budgetExtra.tuition">🎓 学费（贷款代扣） <em class="down">-{{ budgetExtra.tuition }}</em></span>
        </div>
        <div v-if="budgetExtra.dorm" class="bh-extras">
          <span>🏠 住宿费 <em class="down">-{{ budgetExtra.dorm }}</em></span>
        </div>
        <p>{{ monthInfo.isVacation ? '假期没有早八，但钱还是要算着花。' : '先安排吃住，再决定这个月怎么过。' }}</p>
        <div class="bh-goal">🎯 {{ monthInfo.isVacation ? '假期目标：休息好，也别忘了推进驾照 / 兼职 / 旅行' : '本月目标：把吃饭、社交和存款安排明白' }}</div>
        <div v-if="!monthInfo.isVacation && state.month === maxMonth" class="bh-goal exam">📚 期末月：期末成绩 = 学业 58% + 出勤 14% + 体力 10% + 心态 8% + 低焦虑 10%（±6 波动），并重算综测决定本学期奖学金档位。</div>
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

      <div class="month-tip">💡 钱要花在刀刃上：食堂一天约 28 元，外卖一顿 20–25 元；每月还有水电、话费、日用品。月末存款低于 800 会焦虑 +3、心态 -1；满 6000 焦虑 -1；满 12000 焦虑 -2，但人情往来会自动花掉 100 元。存款再多，也别忘了：学业 / 技能 / 阅历从 60 起每月自然回落；社交与心态从 55 起回落（55–64 -1、65–74 -2、75+ -4）；体力在非健身 / 居家月回落。</div>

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
        <div><span>本学期</span><b>{{ stageCfg.label }}</b><small>{{ state.month }}/{{ maxMonth }} 月</small></div>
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
      <div class="money-line research-line" :title="'科研 0–100：进实验室 / 竞赛 / 论文才会增长；保研 30+，直博 45+，学术之星 55+；考研复试按科研 ×0.22 计分。'">
        <span class="ml-label">🔬 科研 {{ state.research }}</span>
        <span class="ml-track">
          <i :style="{ width: researchRatio + '%' }"></i>
          <b v-for="t in [30, 45, 55, 85]" :key="t" :style="{ left: t + '%' }" :title="'科研 ' + t + ' 阈值'"></b>
        </span>
        <span class="ml-note">
          {{ statNote('research', state.research) }}
          <em v-if="monthDiffOf('research')" class="da-diff" :class="monthDiffOf('research') > 0 ? 'up' : 'down'">本月 {{ monthDiffOf('research') > 0 ? '+' : '' }}{{ monthDiffOf('research') }}</em>
        </span>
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
          <div v-if="currentLedger.misc && !monthEventMoney"><span>其他支出</span><b class="down">-{{ currentLedger.misc }}</b></div>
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
        <div v-if="(state.monthSettleNotes || []).length" class="ms-settle neutral">
          <span v-for="(n, i) in state.monthSettleNotes" :key="i">· {{ n }}</span>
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
          <span>🕒 本学年志愿 <b>{{ state.lastVolunteer }}</b> / 10 小时</span>
        </div>
      </div>
      <div v-if="state.termExam" class="exam-card" :class="'tone-' + state.termExam.tone">
        <div class="exam-top">
          <div>
            <span>本学期期末成绩</span>
            <b>{{ state.termExam.score }}</b>
            <em>{{ state.termExam.rank }} · 绩点 {{ state.termExam.gpa }}</em>
          </div>
          <div class="exam-formula">学业 58% + 出勤 14% + 体力 10% + 心态 8% + 低焦虑 10%</div>
        </div>
        <p>{{ state.termExam.note }}</p>
        <div class="exam-meta">
          <span>综测 {{ state.comprehensive }}</span>
          <span>志愿 {{ state.lastVolunteer }} h</span>
          <span>评优线：三等 74 / 70 · 二等 79 / 75 · 一等 86 / 82</span>
        </div>
        <div class="exam-meta">
          <span>本学期波动 {{ state.termExam.noise > 0 ? '+' : '' }}{{ state.termExam.noise }}</span>
          <span v-if="state.termFailed">挂科 {{ state.termFailed }} 门 · 下学期开学补考</span>
          <span v-if="state.makeupPending?.some((x) => !x.done)">📉 有 {{ state.makeupPending.filter((x) => !x.done).length }} 门待补考 / 重修</span>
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
        <p>综测每学期按本学期表现重新计算：智育 60（期末 ÷ 90 × 60，期末 90 分拿满）+ 德育 15（基础 6 + 志愿时长 ×0.8，约 11 小时拿满）+ 体育 8（基础 4 + 体力 ×5%）+ 美育劳动 7（社交 ×4% + 宿舍氛围）+ 加分 10（竞赛 3 / 论文 2 / 学生工作 1 / 体育 1 / 志愿满 10 小时 +3 / 综测材料齐全 +2），再扣挂科 / 违纪 / 考勤 / 学年志愿不足 10 小时的分数。推免时取前几学期综测的平均值（需 ≥72）。</p>
      </div>
      <div class="review-scholarship" :class="{ none: !state.termScholarship }">
        <template v-if="state.termScholarship">
          🏅 本学期 {{ state.termScholarship.name }} · +{{ state.termScholarship.amount }} 元已入账
        </template>
        <template v-else>{{ state.scholarshipReason || '本学期未达到优秀学生奖学金线（期末 ≥74 且综测 ≥70 才有三等）' }}</template>
      </div>
      <div v-if="state.yearScholarship" class="review-scholarship year">
        🏆 本学年 {{ state.yearScholarship.name }} · +{{ state.yearScholarship.amount }} 元已入账
      </div>
      <div v-else-if="state.stage % 2 === 0" class="review-scholarship none">
        {{ state.yearScholarshipReason || '本学年未获得国家奖学金 / 励志奖学金。' }}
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
        <span :title="'科研 0–100：进实验室 / 竞赛 / 论文才会增长；保研 30+，直博 45+，学术之星 55+。'">🔬 科研 {{ state.research }} · {{ statNote('research', state.research) }}</span>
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
          <div><b>💼 毕业去向</b><span>按锁定路线、考研 / 推免 / 考公 / 签约结果与四年积累结算</span></div>
          <span class="ep-tag" :style="{ color: careerOutcome.tier.color }">{{ careerOutcome.tier.label }}</span>
        </div>
        <div class="career-grid">
          <div><span>路线</span><b>{{ routeText }}</b><small>{{ state.route ? '锁定方向，不可随意切换' : '按四年选择推断' }}</small></div>
          <div><span>去向</span><b>{{ careerOutcome.path }}</b><small>{{ careerOutcome.city }}</small></div>
          <div><span>起薪</span><b>{{ careerOutcome.salary ? '¥' + careerOutcome.salary : '—' }}</b><small>税前月薪 · {{ careerOutcome.company }}</small></div>
          <div><span>四六级</span><b>{{ cetText }}</b><small>{{ cetLockText || '425 分通过' }}</small></div>
        </div>
        <div v-if="state.route === 'kaoyan_self' || state.route === 'kaoyan_out'" class="career-result-line">
          <span>📖 考研初试 <b>{{ state.kaoyan?.result?.total ?? '—' }}</b> / 500</span>
          <span v-if="state.kaoyan?.result">政治 {{ state.kaoyan.result.politics }} · 英语 {{ state.kaoyan.result.english }} · 数一/专一 {{ state.kaoyan.result.math }} · 专二 {{ state.kaoyan.result.majorPaper }}</span>
          <span v-if="state.kaoyan?.retest">复试 {{ state.kaoyan.retest.retest }} · 综合 {{ state.kaoyan.retest.totalPct }}</span>
          <span v-if="state.kaoyan?.admitted">✅ {{ state.kaoyan.adjusted ? (state.kaoyan.adjustNote || '调剂录取') : '拟录取' }}</span>
          <span v-else-if="state.kaoyan?.second">🔁 二战</span>
          <span v-else-if="state.job?.offer">💼 春招签约：{{ state.job.company }}</span>
          <span v-else>❌ 未上岸</span>
        </div>
        <div v-else-if="state.route === 'baoyan'" class="career-result-line">
          <span>🏅 推免综合分 <b>{{ state.baoyan?.score ?? '—' }}</b></span>
          <span v-if="state.baoyan?.qualified">✅ 推免资格 · {{ state.baoyan.target === 'phd_self' ? '本校直博' : state.baoyan.target === 'out' ? '外校 / 中科院' : '本校硕士' }}</span>
          <span v-else>❌ 未获资格：{{ (state.baoyan?.reasons || []).join('；') || '未达标' }}</span>
          <span v-if="state.job?.offer">💼 秋招 / 春招签约：{{ state.job.company }}</span>
        </div>
        <div v-else-if="state.route === 'job' || state.route === 'chill' || state.route === 'give_up'" class="career-result-line">
          <span v-if="state.job?.offer">💼 已签约：{{ state.job.company }}（{{ state.job.source || '校招' }}）</span>
          <span v-else>📭 未签约，按兜底去向结算</span>
          <span v-if="state.civil?.done">🏛️ 省考：{{ state.civil.skipped ? '放弃' : state.civil.passed ? '笔试通过' : '未进面' }}</span>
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
        <p class="travel-collect-note">
          还差 {{ travelProgressInfo.remaining }} 个集齐全部 {{ travelProgressInfo.total }} 个地点；集齐会触发一张只属于这一局的青岛地图结局。
          <span v-if="travelProgressInfo.remaining > 0">已收录的景点按等级看：{{ travelTierStats.map((t) => t.tier + ' ' + t.done + '/' + t.total).join(' · ') }}。</span>
        </p>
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
        <button v-if="feedbackReady" class="btn" @click="openFeedback">💡 提建议</button>
        <button class="btn" @click="openEndingPoster">🖼️ 生成海报</button>
        <button class="btn" @click="shareEnding">分享结局</button>
        <button class="btn ghost" @click="openBook('ending')">结局册</button>
        <button class="btn ghost" @click="openGuide('graduation')">导览</button>
        <button class="btn ghost" @click="showModifier = true">修改器</button>
        <button class="btn ghost" @click="restart">再玩一次</button>
        <button class="btn ghost" @click="emit('back')">{{ backLabel }}</button>
      </div>
      <div class="detail-foot">已解锁 {{ totalUnlocked }} / {{ TOTAL_ENDINGS }} 个结局</div>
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
        <span :title="'科研 0–100：进实验室 / 竞赛 / 论文才会增长；保研 30+，直博 45+，学术之星 55+。'">🔬 科研 {{ state.research }} · {{ statNote('research', state.research) }}</span>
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
        <span>「校园传说」按目击事件收录，不要求走到毕业。毕业去向由大三下锁定的路线与考研 / 推免 / 考公 / 签约结果共同决定。</span>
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
              <p>七项属性范围都是 0–100，开局约 40–50 并按专业加成；科研 0–100，开局存款 1500。选择后按边际递减结算：正向增益在属性达到 55 / 70 / 85 后分别只按 75% / 50% / 25% 折算（85+ 小数舍去），负面效果不打折。</p>
              <p>每个月结束时：学业、技能、阅历从 60 起自然回落（60–69 减 1、70+ 减 2）；社交与心态从 55 起回落（55–64 减 1、65–74 减 2、75+ 减 4）；体力在非健身 / 居家月按 60 / 70 两档回落；焦虑 70+ 会侵蚀心态（70+ 心态 -1，80+ 心态 -2）；存款低于 800 焦虑 +3、心态 -1，达到 6000 焦虑 -1，达到 12000 焦虑 -2 并自动产生 100 元人情往来支出。同一事件（含随机事件、校园快讯、假期事件、时代事件）在同一个存档里只出现一次；机制事件（四六级、补考、驾照、推免、考研、考公、毕业抽签、社交月聚餐和刮刮乐）由存档状态触发，各自也有防重复条件，聚餐和刮刮乐是社交月的固定联动。</p>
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
              <b>🎟️ 毕业典礼怎么发生</b>
              <p>毕业典礼抽票不是结局后的额外小游戏，而是大四下（临床大五下）5 月的流程事件：先收到抽签邀请，中签率约 1/3；中签后自己入场、送人还是卖票，没中签就买票、找朋友带或在宿舍看直播。6 月还会收到毕业照与典礼回访，这些结果会记在结局页的「毕业典礼」里。社交越高，假票和校园墙风险越低。</p>
              <p>当前进度：{{ graduationView.emoji }} {{ graduationView.title }} · {{ graduationView.desc }}</p>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- 结局海报 -->
    <div v-if="posterUrl" class="overlay" @click.self="closePoster">
      <div class="mod-card poster-card">
        <div class="mod-head"><b>🖼️ 结局海报</b><span>3:4 · 1080×1440</span></div>
        <img :src="posterUrl" class="poster-img" alt="结局海报" />
        <div class="poster-actions">
          <button class="btn accent" @click="savePoster">保存图片</button>
          <button class="btn" @click="publishPoster">发到贴吧</button>
          <button class="btn ghost" @click="copyPosterText">复制文案</button>
          <button class="btn ghost" @click="closePoster">关闭</button>
        </div>
        <p class="poster-note">{{ feedbackReady ? '在贴吧 App 内可保存到相册或直接发帖；端外会下载图片并复制文案。' : '会下载一张 3:4 海报，也可以复制文案分享。' }}</p>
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
        <div class="mod-head"><b>🗺️ 青岛旅行图鉴</b><span>{{ travelProgressInfo.done }} / {{ travelProgressInfo.total }} · {{ travelProgressInfo.percent }}%</span></div>
        <p class="mod-note">每个存档独立收录。法定假日、暑假选择「留在青岛走走」时会展示全部可选景点，由你挑一个：没去过的排在前面（S→A→B→C），去过的置底。同一地点可以反复去，但只收录第一次，重复去的正向收益只剩约 35%，负向代价照付。</p>
        <div class="travel-bar"><i :style="{ width: travelPercent + '%' }"></i></div>
        <p class="travel-remind">{{ travelProgressInfo.remaining > 0 ? '还差 ' + travelProgressInfo.remaining + ' 个集齐全部 ' + travelProgressInfo.total + ' 个地点；集齐后触发青岛地图彩蛋结局。' : '🎉 全部收录完成！青岛地图的最后一块已经收入图鉴。' }}</p>
        <div class="travel-tiers">
          <span v-for="t in travelTierStats" :key="t.tier" class="travel-tier-chip" :style="{ color: t.color, borderColor: t.color }">{{ t.tier }} 级 {{ t.short }} · {{ t.done }}/{{ t.total }}</span>
        </div>
        <div class="travel-groups">
          <div v-for="g in travelGroupsView" :key="g.id" class="travel-group">
            <div class="tg-title"><b>{{ g.emoji }} {{ g.label }}</b><span>{{ g.done }} / {{ g.total }}</span></div>
            <div class="tg-grid">
              <div v-for="s in g.spots" :key="s.id" class="tg-card" :class="{ locked: !s.owned }" :style="s.owned ? { borderColor: s.tierInfo.color } : null">
                <div class="tg-top">
                  <span class="tg-tier" :style="{ color: s.tierInfo.color, background: s.tierInfo.bg }">{{ s.tier }} 级 · {{ s.tierInfo.short }}</span>
                  <span v-if="s.owned" class="tg-owned">✓ 去过</span>
                </div>
                <b>{{ s.name }}</b>
                <span>{{ s.owned ? s.desc : (s.tierInfo.desc + '。还没去过，下方选景点时会排在前面。') }}</span>
                <em>{{ s.owned ? ('图鉴已收录 · 重游收益约 35%' + (s.cost ? ' · 门票 ¥' + s.cost : ' · 免费')) : '未收录 · ' + (s.cost ? '门票 ¥' + s.cost : '免费') }}</em>
              </div>
            </div>
          </div>
        </div>
        <button class="btn ghost" style="width:100%;margin-top:10px;" @click="showTravel = false">合上图鉴</button>
      </div>
    </div>

    <!-- 旅行地点选择 -->
    <div v-if="state.travelPick" class="overlay">
      <div class="mod-card travel-pick-modal">
        <div class="mod-head"><b>今天去哪儿？</b><span>共 {{ travelPickSpots.length }} 个可选 · 未去过在前</span></div>
        <p class="mod-note">每次出行都会列出全部景点：没去过的排前面（S→A→B→C），去过的置底并标「已去过」。第一次去计入图鉴；重复去正向收益只剩约 35%，门票和体力照算。</p>
        <div class="tp-grid">
          <button
            v-for="s in travelPickSpots"
            :key="s.id"
            class="tp-card"
            :class="{ owned: s.owned, unaffordable: (Number(state.money) || 0) < (Number(s.cost) || 0) }"
            :style="{ borderColor: s.tierInfo.color }"
            :disabled="(Number(state.money) || 0) < (Number(s.cost) || 0)"
            @click="chooseTravelSpot(s.id)"
          >
            <span class="tp-badges">
              <em class="tp-tier" :style="{ color: s.tierInfo.color, background: s.tierInfo.bg }">{{ s.tier }} 级 · {{ s.tierInfo.short }}</em>
              <em v-if="s.owned" class="tp-owned">✓ 已去过 · 重复收益</em>
            </span>
            <b>{{ s.name }}</b>
            <span>{{ s.desc }}</span>
            <em>{{ s.cost ? '¥' + s.cost : '免费' }} · {{ travelGroupById(s.group)?.label || '青岛' }} · 预计 {{ s.fxText || '心情变化' }}</em>
          </button>
        </div>
        <button class="btn ghost" style="width:100%;margin-top:10px;" @click="cancelTravelPick">这次不去了</button>
      </div>
    </div>

    <!-- 四六级抢考位（多科逐科选择） -->
    <div v-if="state.cetPicker" class="overlay">
      <div class="mod-card cet-modal">
        <div class="mod-head"><b>四六级抢考位</b><span>{{ state.cetPicker.levels.length }} 科 · 报名费 ¥{{ CET_FEE }}/科</span></div>
        <div v-if="(state.cetPicker.results || []).length" class="cet-res-list">
          <span v-for="(r, ri) in state.cetPicker.results" :key="ri" class="cet-res" :class="r.success ? 'ok' : 'fail'">
            {{ cetLevelLabel(r.level) }} · {{ r.campus }} · {{ r.success ? '抢到' : '失败' }}
          </span>
        </div>
        <template v-if="state.cetPicker.cursor < state.cetPicker.levels.length">
          <p class="mod-note">
            第 {{ state.cetPicker.cursor + 1 }} / {{ state.cetPicker.levels.length }} 科：<b>{{ cetLevelLabel(cetPickerLevel) }}</b>
            <span v-if="cetPickerIsRetake" class="cet-retake-tag">刷分 · 取最高分</span>
            <span v-else class="cet-first-tag">首考</span>
          </p>
          <p class="mod-note">当前状态预估：<b>{{ cetPickerEstimate.low }}–{{ cetPickerEstimate.high }}</b> 分（期望 {{ cetPickerEstimate.expected }}），过 425 线概率约 <b>{{ cetPickerEstimate.chance }}%</b>。成绩与学业、体力、焦虑相关，报名后要到查分月才出结果。</p>
          <p class="mod-note">四级浮山好抢、金家岭难抢；六级反过来。你目前在 <b>{{ currentCampus }}</b>，跨校区要另付交通费 ¥{{ CET_TRANSPORT }}。考位没抢到会降心态、涨焦虑，且这学期不能重试。</p>
          <button v-for="o in cetCampusOptions" :key="o.campus" class="cet-campus" @click="pickCetCampus(o.campus)">
            <b>{{ o.campus }}考位</b>
            <span>预计成功率 {{ Math.round(o.rate * 100) }}% · {{ o.transport ? '跨校区交通 ¥' + o.transport : '就在本校区，无交通费' }} · {{ o.here ? '熟悉的环境' : '要早起赶车' }}</span>
          </button>
          <p v-if="state.cetPicker.cursor > 0" class="mod-note danger">已经点过抢考位了，这次机会不能重来；至少要把剩下的科目点完。</p>
          <button v-else class="btn ghost" style="width:100%;margin-top:8px;" @click="cancelCetPicker">不报了，下次再说</button>
        </template>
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
.research-line { grid-template-columns: auto minmax(0, 1fr) auto; }
.research-line .ml-label { color: #0e7490; }
.research-line .ml-track i { background: linear-gradient(90deg, #0e7490, #22d3ee); }
.research-line .da-diff { margin-left: 3px; font-style: normal; }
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
.poster-card { max-width: 360px; }
.poster-img { display: block; width: 100%; border-radius: 12px; margin-top: 10px; background: #0b2a55; }
.poster-actions { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 10px; }
.poster-actions .btn { flex: 1 1 44%; min-width: 0; padding-left: 8px; padding-right: 8px; }
.poster-note { margin: 9px 0 0; font-size: 10px; line-height: 1.7; color: var(--text-light); }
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
/* ---------- v3: 开局暑假 / 路线结果 / 旅行图鉴分级 / 四六级多科 ---------- */
.startup-steps { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 4px; }
.ss-item { display: flex; align-items: center; gap: 4px; padding: 3px 7px; border-radius: 999px; background: var(--soft-fg); border: 1px solid var(--border); font-size: 10px; color: var(--text-light); }
.ss-item i { width: 16px; height: 16px; border-radius: 50%; display: grid; place-items: center; background: var(--bar); font-size: 9px; font-style: normal; }
.ss-item.active { border-color: var(--primary); color: var(--primary); font-weight: 800; background: var(--primary-soft); }
.ss-item.active i { background: var(--primary); color: #fff; }
.ss-item.done i { background: #22c55e; color: #fff; }
.ss-item em { font-style: normal; }
.startup-profile { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; font-size: 10px; color: var(--text-sub); }
.startup-profile span { padding: 4px 8px; border-radius: 8px; background: var(--soft-fg); border: 1px solid var(--border); }
.startup-flash { margin-top: 10px; padding: 10px 12px; border-radius: 11px; background: #fffbeb; border: 1px solid #fde68a; font-size: 11px; line-height: 1.75; color: #92400e; }
.startup-card { margin-top: 12px; padding: 16px 15px; border-radius: 16px; background: var(--card); border: 1px solid var(--border); box-shadow: 0 6px 18px rgba(27, 102, 201, 0.06); }
.sc-title { font-size: 15px; font-weight: 900; margin-bottom: 8px; }
.sc-text { margin: 8px 0 0; font-size: 12px; line-height: 1.85; color: var(--text-sub); }
.sc-hint { margin-top: 9px; padding: 8px 10px; border-radius: 9px; background: var(--soft-fg); font-size: 10px; line-height: 1.7; color: var(--text-light); }
.startup-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 13px; }
.startup-actions .btn { flex: 1; min-width: 140px; }
.startup-score { display: flex; align-items: baseline; justify-content: center; gap: 6px; margin: 12px 0 2px; padding: 14px 10px; border-radius: 14px; background: linear-gradient(150deg, var(--primary-soft), var(--card)); border: 1px solid var(--border); }
.startup-score span { font-size: 11px; color: var(--text-sub); }
.startup-score b { font-size: 38px; font-weight: 900; color: var(--primary); line-height: 1; }
.startup-score em { font-style: normal; font-size: 11px; color: var(--text-light); }
.pref-progress { margin-top: 8px; font-size: 11px; line-height: 1.7; color: var(--primary); font-weight: 700; }
.pref-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; margin-top: 10px; }
.pref-card { position: relative; display: flex; flex-direction: column; gap: 3px; text-align: left; padding: 9px 10px; border-radius: 11px; border: 1px solid var(--border); background: var(--card); color: var(--text); font-family: inherit; cursor: pointer; }
.pref-card b { font-size: 12.5px; }
.pref-card span { font-size: 9px; color: var(--text-light); }
.pref-card em { margin-top: 3px; font-style: normal; font-size: 9px; color: var(--text-sub); display: flex; align-items: center; justify-content: space-between; gap: 4px; }
.pref-card.active { border-color: var(--primary); background: var(--primary-soft); box-shadow: 0 0 0 1px var(--primary); }
.pref-rank { position: absolute; top: -6px; right: -6px; width: 20px; height: 20px; border-radius: 50%; background: var(--primary); color: #fff; font-size: 10px; font-weight: 900; display: grid; place-items: center; box-shadow: 0 2px 6px rgba(0, 0, 0, .18); }
.pref-bucket { font-style: normal; padding: 1px 6px; border-radius: 999px; font-size: 9px; font-weight: 800; white-space: nowrap; }
.pref-bucket.stable { background: #dcfce7; color: #166534; }
.pref-bucket.reach { background: #dbeafe; color: #1d4ed8; }
.pref-bucket.risk { background: #fef3c7; color: #92400e; }
.pref-bucket.far { background: #fee2e2; color: #991b1b; }
.pref-tags { font-style: normal; color: var(--text-light); font-size: 9px; font-weight: 600; }
.gk-context { display: flex; flex-direction: column; gap: 3px; margin-top: 8px; padding: 8px 10px; border-radius: 10px; background: var(--soft-fg); border: 1px dashed var(--border); font-size: 10px; line-height: 1.65; color: var(--text-sub); }
.gk-context b { color: var(--text); }
.pref-card .pref-line { display: block; margin-top: 2px; font-size: 9px; line-height: 1.45; color: var(--text-light); font-weight: 600; }
.gk-reveal { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
.gk-reveal span { padding: 3px 8px; border-radius: 999px; background: var(--primary-soft); border: 1px solid var(--border); font-size: 10px; line-height: 1.55; color: var(--text-sub); }
.gk-reveal b { color: var(--primary); }
.gk-source { margin: 8px 0 0; font-size: 9px; line-height: 1.6; color: var(--text-light); }
.startup-score.mystery b { color: var(--text-light); font-size: 30px; letter-spacing: 3px; }
.admit-badge { display: inline-block; padding: 3px 10px; border-radius: 999px; background: #dcfce7; color: #166534; font-size: 10px; font-weight: 800; }
.admit-badge.safe { background: #dcfce7; color: #166534; }
.admit-badge.match { background: #dbeafe; color: #1d4ed8; }
.admit-badge.close { background: #fef3c7; color: #92400e; }
.admit-badge.lucky { background: #fee2e2; color: #991b1b; }
.admit-badge.adjusted { background: #fef3c7; color: #92400e; }
.admit-major { margin-top: 10px; }
.admit-major b { display: block; font-size: 20px; font-weight: 900; }
.admit-major span { display: block; margin-top: 3px; font-size: 11px; color: var(--text-sub); }
.admit-joke { margin-top: 10px; padding: 10px 12px; border-radius: 11px; background: var(--soft-fg); border-left: 3px solid var(--accent); font-size: 12px; line-height: 1.85; color: var(--text); }
.tier-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin-top: 10px; }
.tier-card { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 11px 10px; border-radius: 12px; border: 1px solid var(--border); background: var(--card); color: var(--text); font-family: inherit; text-align: left; cursor: pointer; }
.tier-card b { font-size: 12.5px; }
.tier-card em { font-style: normal; font-size: 12px; font-weight: 900; color: var(--primary); }
.tier-card span { font-size: 9.5px; line-height: 1.65; color: var(--text-sub); }
.tier-card.active { border-color: var(--primary); background: var(--primary-soft); box-shadow: 0 0 0 1px var(--primary); }
.startup-option-list { display: flex; flex-direction: column; gap: 7px; margin-top: 10px; }
.startup-option { display: flex; flex-direction: column; gap: 3px; text-align: left; padding: 11px 12px; border-radius: 12px; border: 1px solid var(--border); background: var(--soft-fg); color: var(--text); font-family: inherit; cursor: pointer; }
.startup-option:hover { border-color: var(--primary); }
.startup-option b { font-size: 12.5px; }
.startup-option span { font-size: 10px; line-height: 1.65; color: var(--text-sub); }
.startup-option.disabled { opacity: .6; }
.license-enrolled { margin-top: 10px; padding: 10px 12px; border-radius: 11px; background: var(--primary-soft); border: 1px solid var(--border); }
.license-enrolled b { display: block; font-size: 12.5px; color: var(--primary); }
.license-enrolled span { display: block; margin-top: 3px; font-size: 10.5px; line-height: 1.7; color: var(--text-sub); }
.license-batches { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 7px; margin-top: 10px; }
.license-batch { display: flex; flex-direction: column; gap: 3px; text-align: left; padding: 9px 10px; border-radius: 11px; border: 1px solid var(--border); background: var(--soft-fg); color: var(--text); font-family: inherit; cursor: pointer; }
.license-batch:hover { border-color: var(--primary); }
.license-batch b { font-size: 12px; }
.license-batch span { font-size: 9px; line-height: 1.55; color: var(--text-sub); }

.travel-remind { margin: 8px 0 0; font-size: 10.5px; line-height: 1.7; color: var(--text-sub); }
.travel-tiers { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
.travel-tier-chip { padding: 2px 8px; border-radius: 999px; border: 1px solid; font-size: 9.5px; font-weight: 700; background: var(--card); }
.tg-top { display: flex !important; align-items: center; justify-content: space-between; gap: 5px; margin-bottom: 4px; }
.tg-top .tg-tier { display: inline-block !important; margin: 0 !important; padding: 1px 6px; border-radius: 999px; font-size: 9px !important; font-weight: 800; line-height: 1.6 !important; }
.tg-top .tg-owned { display: inline-block !important; margin: 0 !important; padding: 1px 6px; border-radius: 999px; background: #dcfce7; color: #166534 !important; font-size: 9px !important; font-weight: 800; line-height: 1.6 !important; }
.tp-badges { display: flex !important; flex-wrap: wrap; align-items: center; gap: 4px; margin-bottom: 5px; }
.tp-badges .tp-tier { display: inline-block !important; margin: 0 !important; padding: 1px 6px; border-radius: 999px; font-size: 9px !important; font-weight: 800; line-height: 1.6 !important; }
.tp-badges .tp-owned { display: inline-block !important; margin: 0 !important; padding: 1px 6px; border-radius: 999px; background: #e5e7eb; color: #374151 !important; font-size: 9px !important; font-weight: 700; line-height: 1.6 !important; }
.tp-card.owned { opacity: .82; background: var(--card); }
.tp-card.owned b::after { content: ' · 已去过'; font-size: 9px; color: var(--text-light); font-weight: 500; }
.cet-res-list { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }
.cet-res { padding: 2px 8px; border-radius: 999px; font-size: 9.5px; font-weight: 700; }
.cet-res.ok { background: #dcfce7; color: #166534; }
.cet-res.fail { background: #fee2e2; color: #991b1b; }
.cet-retake-tag { margin-left: 5px; padding: 1px 6px; border-radius: 999px; background: #fef3c7; color: #92400e; font-size: 9px; font-weight: 800; }
.cet-first-tag { margin-left: 5px; padding: 1px 6px; border-radius: 999px; background: var(--primary-soft); color: var(--primary); font-size: 9px; font-weight: 800; }
.cet-modal .mod-note.danger { color: #b91c1c; }
.career-result-line { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.career-result-line span { padding: 4px 9px; border-radius: 8px; background: var(--soft-fg); border: 1px solid var(--border); font-size: 10px; line-height: 1.6; color: var(--text-sub); }
.career-result-line b { color: var(--text); }
.ms-settle.neutral { background: var(--soft-fg); color: var(--text-sub); border-color: var(--border); }
.ms-settle.neutral span { display: block; }
.detail-root button:disabled { opacity: .5; cursor: not-allowed; }
@media (max-width: 520px) {
  .tier-grid { grid-template-columns: 1fr; }
  .startup-steps { gap: 4px; }
  .ss-item em { font-size: 9px; }
  .startup-card { padding: 14px 12px; }
}
</style>
