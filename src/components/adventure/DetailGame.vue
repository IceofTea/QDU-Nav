<!-- @模块：src/components/adventure/DetailGame.vue —— 青大奇遇记 · 完整版 -->
<script setup>
/**
 * 完整版：8–10 学期 / 14 专业 / 8 个入学年级 / 120+ 事件池 / 56 个结局。
 * - 与简单版存档完全独立，随时可切回简单版
 * - 自动保存 + 手动存档槽；结局册合并简单版计算解锁进度
 * - 2022 年 12 月提前放假 / 2023 年 2 月推迟期末真实时间线
 * - 挂科 / 绩点预警 / 补考随机事件，属性条实时标注结局线
 * - 临床医学五年制 10 学期；计算机 ChatGPT / AI Agent 真实时间线；贴吧线按开局选择分支
 * - 玩法导览 + 毕业典礼 1/3 抽票 / 买票 / 卖票（不触发错误结局）
 * - 结局页七轴雷达图 + 称号 + 四年侧写；延长路线每阶段可继续或就此结局
 * - 修改器阈值：累计 6 个结局解锁，12 个显示提示，20 个解锁普通结局，30 个全解锁
 */
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import {
  DETAIL_MAJORS, DETAIL_YEARS, DETAIL_STAGES,
  DETAIL_ATTRS, majorById, yearById, phdLabel, masterLabel, phdEligible,
  stagesForMajor, totalStagesFor
} from '../../data/adventureMajors.js'
import { drawSemesterEvents, redrawRandomEvents, eventById } from '../../data/adventureEvents.js'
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

const props = defineProps({
  backLabel: { type: String, default: '回简单版' },
  // 贴吧版没有简单版：分母只算完整版结局，也不合并简单版结局册
  standalone: { type: Boolean, default: false }
})
const emit = defineEmits(['back'])

const STATE_KEY = 'qdu_adv_detail_v1'
const SLOT_KEY = 'qdu_adv_detail_slot_v1'
const META_KEY = 'qdu_adv_detail_meta_v1'
const CLASSIC_KEY = 'qdu_adv_endings_v1'
const TOTAL_ENDINGS = computed(() => props.standalone
  ? DETAIL_ENDINGS.length
  : ADV_ENDINGS.length + DETAIL_ENDINGS.length)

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
    version: 1,
    phase: 'config',
    majorId: 'cs',
    year: 2022,
    gender: 'male',
    stage: 1,
    attrs: { study: 40, social: 40, body: 40, mind: 50, skill: 40, experience: 10, anxiety: 20 },
    money: 1500,
    research: 0,
    flags: [],
    seen: [],
    log: [],
    queue: [],
    currentIndex: 0,
    resultNote: '',
    pending: null,
    endingId: '',
    graduation: defaultGraduation(),
    extendedRoute: '',
    extendedStage: 0,
    extendedLog: [],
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
  return {
    ...base,
    ...saved,
    attrs: { ...base.attrs, ...(saved.attrs || {}) },
    flags: Array.isArray(saved.flags) ? saved.flags : [],
    seen: Array.isArray(saved.seen) ? saved.seen : [],
    log: Array.isArray(saved.log) ? saved.log : [],
    queue: Array.isArray(saved.queue) ? saved.queue : [],
    graduation: { ...defaultGraduation(), ...(saved.graduation || {}) },
    extendedLog: Array.isArray(saved.extendedLog) ? saved.extendedLog : []
  }
}

const state = ref(loadState())
const phase = ref(state.value.phase || 'config')
const meta = ref(loadMeta())
const classicEndings = ref(Array.isArray(getJson(CLASSIC_KEY, [])) ? getJson(CLASSIC_KEY, []) : [])
const selectedMajor = ref(state.value.majorId || 'cs')
const selectedYear = ref(state.value.year || 2022)
const selectedGender = ref(state.value.gender || 'male')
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
  const inner = state.value.queue.length ? state.value.currentIndex / state.value.queue.length : 0
  return Math.min(100, Math.round(((state.value.stage - 1 + inner) / totalStages.value) * 100))
})
const termLabel = computed(() => {
  const y = Number(state.value.year) + Math.floor(state.value.stage / 2)
  return y + ' 年 ' + (state.value.stage % 2 === 1 ? '秋' : '春')
})
const currentEvent = computed(() => eventById(state.value.queue[state.value.currentIndex]))
const eventToneClass = computed(() => {
  const tags = currentEvent.value?.tags || []
  if (tags.includes('legend')) return 'tone-legend'
  if (tags.includes('calendar')) return 'tone-calendar'
  if (tags.includes('tourism')) return 'tone-tour'
  if (tags.includes('nostalgia')) return 'tone-nostalgia'
  if (tags.includes('egg')) return 'tone-egg'
  return 'tone-main'
})
const semesterLog = computed(() => state.value.log.filter((l) => l.stage === state.value.stage))
const selectedMajorData = computed(() => majorById(selectedMajor.value))
const selectedYearData = computed(() => yearById(selectedYear.value))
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
const anxietyWarning = computed(() => {
  const n = Number(state.value.attrs.anxiety) || 0
  if (n >= 80) return '⚠️ 焦虑过高：进入下一阶段时心态 -6，去海边走走、跑跑步或找朋友聊聊。'
  if (n >= 60) return '焦虑偏高：再做几个高压选择，可能会影响心态和毕业判定。'
  return ''
})
const statusBadges = computed(() => {
  const f = state.value.flags || []
  const has = (x) => f.includes(x)
  const out = []
  if (Number(state.value.attrs.anxiety) >= 80) out.push({ label: '😰 高压状态', tone: 'danger' })
  if (has('failed_course')) out.push({ label: '📉 挂科待补考', tone: 'danger' })
  if (Number(state.value.money) < 200) out.push({ label: '💸 生活费紧张', tone: 'danger' })
  if (has('route_baoyan')) out.push({ label: '🏅 保研路线', tone: 'gold' })
  else if (has('route_kaoyan_self') || has('route_kaoyan_out')) out.push({ label: '📖 考研路线', tone: 'gold' })
  if (has('intern_bigco') || has('bigco_offer')) out.push({ label: '💼 大厂实习', tone: 'good' })
  if (has('student_union')) out.push({ label: '🏛️ 学生会', tone: 'good' })
  if (has('tieba_barowner')) out.push({ label: '📣 青大吧吧主', tone: 'gold' })
  else if (has('tieba_smallbar')) out.push({ label: '🛡️ 青大吧小吧', tone: 'good' })
  if (has('agent_engineer') || has('agent_builder')) out.push({ label: '🤖 Agent 实践中', tone: 'good' })
  if (has('clinical_rotation')) out.push({ label: '🩺 大五轮转', tone: 'gold' })
  if (has('tutor')) out.push({ label: '🧑‍🏫 家教中', tone: 'good' })
  if (Number(state.value.attrs.experience) >= 60) out.push({ label: '🧭 青岛通', tone: 'gold' })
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
    ...(props.standalone ? [] : (classicEndings.value || [])),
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
    if (n >= 800) return '宽裕'
    if (n >= 300) return '够用'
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
  if (typeof window !== 'undefined') window.scrollTo(0, 0)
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

function buildQueue() {
  state.value.queue = drawSemesterEvents({
    stage: state.value.stage,
    majorId: state.value.majorId,
    year: state.value.year,
    flags: state.value.flags,
    attrs: state.value.attrs,
    money: state.value.money,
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
    gender: selectedGender.value,
    attrs: newAttrs(m),
    started: true
  }
  phase.value = 'play'
  buildQueue()
}

function continueGame() {
  if (!state.value.queue.length && state.value.stage <= totalStages.value) buildQueue()
  setPhase(['review', 'ending', 'graduation', 'extend', 'extendBreak', 'extendEnding'].includes(state.value.phase) ? state.value.phase : 'play')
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
  if (c.removeFlag) {
    const remove = Array.isArray(c.removeFlag) ? c.removeFlag : [c.removeFlag]
    state.value.flags = flags.filter((x) => !remove.includes(x))
  } else {
    state.value.flags = flags
  }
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
  const attrs = state.value.attrs
  const lastStage = state.value.stage >= totalStages.value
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
  setPhase('play')
  buildQueue()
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
    extendedLog: Array.isArray(saved.extendedLog) ? saved.extendedLog : []
  })
  selectedMajor.value = state.value.majorId || 'cs'
  selectedYear.value = state.value.year || 2022
  selectedGender.value = state.value.gender || 'male'
  phase.value = state.value.phase || 'play'
  if (phase.value === 'play' && !state.value.queue.length) buildQueue()
  save()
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
  state.value.queue = redrawRandomEvents({
    stage: state.value.stage,
    majorId: state.value.majorId,
    year: state.value.year,
    flags: state.value.flags,
    attrs: state.value.attrs,
    money: state.value.money,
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
    buildQueue()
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
  return parts.join(' · ')
}

async function shareEnding() {
  const e = endingData.value
  const gradLine = gradState.value.active && gradState.value.title
    ? '毕业典礼：' + gradState.value.title + '\n'
    : ''
  const text = '我在《青大奇遇记·完整版》解锁了「' + e.title + '」\n' +
    major.value.name + ' · ' + year.value.label + ' · ' + endingBadge.value + '\n' +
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
      window.__QDU_ADV_SHARE__({ title: '青大奇遇记 · ' + e.title, text })
      return
    } catch { /* 宿主不支持时回退到系统分享 */ }
  }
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
  if (typeof window !== 'undefined') window.scrollTo(0, 0)
  if (phase.value === 'play' && !state.value.queue.length && state.value.stage <= totalStages.value) {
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
      <button class="back-btn" @click="emit('back')">← {{ backLabel }}</button>
      <div class="view-title">青大奇遇记 · 完整版</div>
      <div class="view-sub">{{ viewSub }}</div>
    </div>

    <div v-if="tip" class="detail-tip">{{ tip }}</div>

    <!-- 配置 -->
    <template v-if="phase === 'config'">
      <div class="detail-hero">
        <div class="dh-badge">完整版 · 2022 / 2025 双时间线</div>
        <div class="dh-title">把四年读得更细一点</div>
        <div class="dh-sub">8 学期（临床医学 10 学期） · 14 专业 · 8 个入学年级 · {{ DETAIL_ENDINGS.length }} 个完整版结局 · {{ DETAIL_LEGENDS.length }} 条校园传说 · 每学期 4 个事件</div>
        <div class="dh-chips">
          <span>🌊 海风</span>
          <span>🦆 剑湖</span>
          <span>🍜 食堂</span>
          <span>📅 真实时间线</span>
          <span>💬 贴吧线</span>
          <span>🎟️ 毕业典礼</span>
        </div>
        <div class="dh-note">比普通文字冒险更庞大：14 个专业各有专属事件（临床五年制、计算机 AI 时间线、纺织升学考公），开局可选玩不玩贴吧；结局页有七轴雷达图、称号与四年侧写，保研 / 考研本校 / 直博还能继续走研一至研三、博一至博三，每阶段都可以选择继续或就此结局。</div>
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

      <div class="detail-actions">
        <button class="btn accent" @click="startNew">开始完整版</button>
        <button v-if="hasProgress" class="btn" @click="continueGame">继续上次进度</button>
        <button v-if="slotExists" class="btn ghost" @click="loadSlot">读取手动存档</button>
        <button class="btn ghost" @click="openGuide('intro')">玩法导览</button>
        <button class="btn ghost" @click="openBook('config')">结局册 / 校园传说</button>
        <button class="btn ghost" @click="emit('back')">{{ backLabel }}</button>
      </div>
      <div class="detail-foot">完整版进度保存在本机；结局册解锁进度合并计算。</div>
    </template>

    <!-- 游戏 -->
    <template v-else-if="phase === 'play'">
      <div class="detail-progress"><i :style="{ width: progress + '%' }"></i></div>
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
      <div class="detail-hud">
        <span>{{ stageCfg.label }} · {{ termLabel }} · 第 {{ state.stage }}/{{ totalStages }} 学期</span>
        <span>💰 生活费 {{ state.money }} <em>{{ statNote('money', state.money) }}</em> · 🔬 {{ state.research }} <em>{{ statNote('research', state.research) }}</em></span>
      </div>
      <div class="semester-tip"><span>🗺️ {{ semesterAdvice }} · 属性 0–100</span><button class="link-btn" @click="openGuide('attrs')">数值说明</button></div>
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
          <small class="da-note" :style="{ color: a.c }">{{ attrNote(a.k, state.attrs[a.k]) }}</small>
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

      <div v-if="currentEvent" class="event-card" :class="eventToneClass">
        <div class="ec-tag">
          {{ stageCfg.label }}
          <span v-if="currentEvent.tags?.includes('legend')" class="tag danger">传说</span>
          <span v-else-if="currentEvent.tags?.includes('calendar')" class="tag gold">真实时间线</span>
          <span v-else-if="currentEvent.tags?.includes('tourism')" class="tag good">城市</span>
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
        <button class="btn ghost" @click="openGuide('attrs')">导览</button>
        <button class="btn ghost" @click="showModifier = true">修改器</button>
        <button class="btn ghost" @click="showRestart = true">重开</button>
        <button class="btn ghost" @click="emit('back')">{{ backLabel }}</button>
      </div>
    </template>

    <!-- 学期小结 -->
    <template v-else-if="phase === 'review'">
      <div class="review-hero tone-review">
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
        <span>💰 生活费 {{ state.money }}</span>
        <span>🔬 {{ state.research }}</span>
        <span v-for="a in DETAIL_ATTRS" :key="a.k">{{ a.e }} {{ state.attrs[a.k] }}</span>
      </div>
      <div v-if="anxietyWarning" class="review-warning">{{ anxietyWarning }}</div>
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
          <span>🏆 {{ (meta.endings || []).length }} / {{ DETAIL_ENDINGS.length }} 结局</span>
        </div>
      </div>
      <div v-if="endingData.group === 'bad'" class="detail-foot">故事停在了{{ stageCfg.label }}。这不是毕业，是你在大学里踩的一个坑，结局册已经记下了。</div>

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
      <div class="book-head">
        <div>
          <b>结局册</b>
          <span v-if="bookGroup === 'legend'">{{ (meta.legends || []).length }} / {{ DETAIL_LEGENDS.length }} 条校园传说</span>
          <span v-else>{{ totalUnlocked }} / {{ TOTAL_ENDINGS }}</span>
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

    <!-- 玩法导览 -->
    <div v-if="showGuide" class="overlay" @click.self="showGuide = false">
      <div class="guide-card">
        <div class="guide-head">
          <div>
            <b>完整版导览</b>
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
          <div class="mod-note">修改器只影响完整版本机存档与结局册，不改动其他模式进度。</div>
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
        <div class="mod-head"><b>重新开始完整版</b></div>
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
.detail-root { padding-bottom: 84px; }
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
.book-tab { padding: 7px 11px; border-radius: 999px; border: 1px solid var(--border); background: var(--card); color: var(--text-sub); font-family: inherit; font-size: 11px; cursor: pointer; transition: transform 0.18s ease, border-color 0.18s ease; }
.book-tab:hover { transform: translateY(-1px); border-color: var(--primary); }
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

@media (max-width: 360px) {
  .major-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ending-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .detail-toolbar .btn { min-width: 60px; }
  .detail-hud { flex-direction: column; gap: 3px; }
  .detail-hud span:last-child { margin-left: 0; }
  .guide-card { padding: 14px; }
  .guide-head { flex-direction: column; }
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
.eh-meta { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin-top: 14px; }
.eh-meta span { padding: 4px 9px; border-radius: 999px; background: rgba(255, 255, 255, 0.5); border: 1px solid var(--border); font-size: 9px; font-weight: 700; color: var(--text-sub); }
.ending-panel { margin-top: 12px; padding: 14px; border-radius: 15px; background: var(--card); border: 1px solid var(--border); animation: detailRise 0.32s ease both; }
.ep-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
.ep-head > div { display: flex; flex-direction: column; gap: 3px; }
.ep-head b { font-size: 13px; }
.ep-head span { font-size: 9px; color: var(--text-light); }
.ep-tag { flex: none; padding: 3px 8px; border-radius: 999px; background: var(--primary-soft); color: var(--primary); font-size: 9px; font-weight: 800; }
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
@media (max-width: 360px) {
  .ending-hero-xl { padding: 20px 15px; }
  .ending-hero-xl .eh-title { font-size: 22px; }
  .ending-readout { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .gender-row { grid-template-columns: 1fr; }
}
</style>
