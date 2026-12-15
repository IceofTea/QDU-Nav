/**
 * 青大模拟器 · 家乡、校区、四六级与毕业去向
 * ---------------------------------------------------------------------------
 * 1. 家乡决定每次法定假日回家的火车票价（青岛出发高铁二等座近似价）；
 * 2. 校区决定四六级考点交通费，以及 2022-12-04 夜跑要不要花 20 元进城；
 * 3. 毕业去向按路线、专业、学业、技能、阅历、科研、四六级与实习综合计算，
 *    起薪参考青岛大学本科 / 硕士毕业生的现实区间，不把「大厂」当默认答案。
 */
import { majorById } from './adventureMajors.js'

export const HOMETOWNS = [
  { id: 'default', label: '默认（不设定）', fare: 200, region: '默认', note: '按中等距离估算，寒暑假回家够用。' },
  { id: 'qingdao', label: '青岛本地', fare: 0, region: '青岛', note: '周末坐公交或地铁就能回家，省下的车费可以多吃几顿食堂。' },
  { id: 'jinan', label: '济南', fare: 120, region: '鲁中' },
  { id: 'zibo', label: '淄博', fare: 90, region: '鲁中' },
  { id: 'zaozhuang', label: '枣庄', fare: 160, region: '鲁南' },
  { id: 'dongying', label: '东营', fare: 100, region: '鲁北' },
  { id: 'yantai', label: '烟台', fare: 70, region: '胶东' },
  { id: 'weifang', label: '潍坊', fare: 60, region: '鲁中' },
  { id: 'jining', label: '济宁', fare: 150, region: '鲁南' },
  { id: 'taian', label: '泰安', fare: 140, region: '鲁中' },
  { id: 'weihai', label: '威海', fare: 80, region: '胶东' },
  { id: 'rizhao', label: '日照', fare: 50, region: '鲁南' },
  { id: 'linyi', label: '临沂', fare: 120, region: '鲁南' },
  { id: 'dezhou', label: '德州', fare: 130, region: '鲁北' },
  { id: 'liaocheng', label: '聊城', fare: 160, region: '鲁西' },
  { id: 'binzhou', label: '滨州', fare: 110, region: '鲁北' },
  { id: 'heze', label: '菏泽', fare: 180, region: '鲁西南' },
  { id: 'laiwu', label: '莱芜', fare: 100, region: '鲁中', note: '其实，你早就是一个济南人了。' },
  { id: 'outside', label: '外省', fare: 600, region: '外省', note: '高铁来回一千多，只有寒暑假才舍得回。' }
]

export const HOMETOWN_MAP = {}
for (const h of HOMETOWNS) HOMETOWN_MAP[h.id] = h

export function hometownById(id) {
  return HOMETOWN_MAP[id] || HOMETOWN_MAP.default
}

export function hometownFare(id) {
  return Number(hometownById(id).fare) || 0
}

/** 当前所在校区：大部分专业大一在金家岭，大二起搬浮山；临床一直在浮山。 */
export function campusOf(state) {
  const major = majorById(state?.majorId)
  const campus = String(major?.campus || '')
  if (Number(state?.stage) <= 2 && campus.includes('金家岭')) return '金家岭'
  return '浮山'
}

/* ============================================================
   四六级
   ============================================================ */

export const CET_FEE = 32
export const CET_PASS = 425
export const CET_TRANSPORT = 6

/** 抢考位成功率：四级浮山好抢、金家岭难抢；六级反过来。 */
export const CET_SEAT_RATE = {
  cet4: { 浮山: 0.85, 金家岭: 0.42 },
  cet6: { 浮山: 0.45, 金家岭: 0.88 }
}

export function cetLevelLabel(level) {
  return level === 'cet6' ? '六级' : '四级'
}

/**
 * 四六级分数模型（预估和实考共用，保证「查分前的预估区间」与真实结果一致）。
 * 四级：学业 76 左右约 460 分（通过率约 75%）；六级：同水平约 420 分（通过率约 45%）。
 * 想上 550+，需要高学业 + 好状态 + 一点运气；低学业裸考会稳定低于 425。
 */
const CET_MODEL = {
  cet4: { base: 225, factor: 2.9, swing: 65 },
  cet6: { base: 155, factor: 3.3, swing: 72 }
}

function cetExpectedRaw(state, level) {
  const model = CET_MODEL[level] || CET_MODEL.cet4
  const study = Number(state?.attrs?.study) || 0
  const body = Number(state?.attrs?.body) || 0
  const anxiety = Number(state?.attrs?.anxiety) || 0
  const health = (body - 50) * 0.4 + (50 - anxiety) * 0.3
  return model.base + study * model.factor + health
}

/** 模拟一次四六级成绩。学业越高越稳，但仍有随机波动。 */
export function rollCetScore(state, level) {
  const model = CET_MODEL[level] || CET_MODEL.cet4
  const raw = cetExpectedRaw(state, level) + (Math.random() * 2 - 1) * model.swing
  return Math.max(200, Math.min(710, Math.round(raw)))
}

export function cetPassed(score) {
  return Number(score) >= CET_PASS
}

/** 六级通过后，下一学期不能报名；隔一个学期才能刷分。 */
export function cet6Locked(state) {
  const cet = state?.cet || {}
  if (!cet.cet6PassStage) return false
  return Number(state.stage) === Number(cet.cet6PassStage) + 1
}

export function cet6CanSign(state) {
  const cet = state?.cet || {}
  if (!cetPassed(cet.cet4)) return false
  return !cet6Locked(state)
}

/** 四六级在结局页 / 榜单里的短标签。 */
export function cetSummary(cet) {
  const c = cet || {}
  const parts = []
  if (c.cet4) parts.push('四级 ' + c.cet4)
  if (c.cet6) parts.push('六级 ' + c.cet6)
  return parts.join(' · ')
}

/** 四六级成绩预估：给玩家透明的预期区间与过线概率（抢考位前就能看到）。 */
export function cetEstimate(state, level) {
  const model = CET_MODEL[level] || CET_MODEL.cet4
  const swing = model.swing
  const expected = Math.round(cetExpectedRaw(state, level))
  const low = Math.max(200, Math.min(710, Math.round(expected - swing)))
  const high = Math.max(200, Math.min(710, Math.round(expected + swing)))
  const need = CET_PASS - expected
  let chance = 1 - (need + swing) / (2 * swing)
  chance = Math.max(0.03, Math.min(0.97, chance))
  return { expected, low, high, chance: Math.round(chance * 100), swing }
}

/** 已过线后再报名就是「刷分」；否则是「首考」。 */
export function cetIsRetake(state, level) {
  const cet = state?.cet || {}
  return cetPassed(level === 'cet6' ? cet.cet6 : cet.cet4)
}

/* ============================================================
   推免 / 考研 / 考公的结算模型（透明、可解释、有随机性）
   ============================================================ */

function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

/** 考研复习积累分（0–100）：由学业、科研、体力和备考选择共同决定。 */
export function kaoyanPrepScore(state) {
  const a = state?.attrs || {}
  const flags = state?.flags || []
  const has = (x) => flags.includes(x)
  const study = Number(a.study) || 0
  const research = Number(state?.research) || 0
  const body = Number(a.body) || 0
  const mind = Number(a.mind) || 0
  const anxiety = Number(a.anxiety) || 0
  let prep = 16 + study * 0.46 + research * 0.14
  if (has('prep_kaoyan')) prep += 6
  if (has('kaoyan_confirmed')) prep += 3
  if (has('kaoyan_class')) prep += 6
  if (has('kaoyan_self_study')) prep += 3
  if (has('exam_finish')) prep += 3
  if (has('exam_calm')) prep += 1
  if (has('kaoyan_backup')) prep -= 3
  if (has('kaoyan_steady')) prep += 3
  if (has('study_partner')) prep += 2
  if (has('kaoyan_refuel')) prep += 1
  if (has('s3_exam_focus')) prep += 3
  if (has('burnout') || has('muster_copy')) prep -= 6
  if (body >= 60) prep += 2
  else if (body < 40) prep -= 4
  if (mind >= 65) prep += 2
  else if (mind < 45) prep -= 4
  if (anxiety >= 70) prep -= 4
  return Math.max(0, Math.min(100, Math.round(prep)))
}

/** 考研分数线：本校 / 外校、专业热度各自不同（游戏内参考，不是真实线）。 */
export function kaoyanLineFor(state) {
  const major = majorById(state?.majorId)
  const route = state?.route || 'kaoyan_self'
  let line = route === 'kaoyan_self' ? 312 : 326
  if (major?.id === 'clinical') line += 12
  if (route === 'kaoyan_out' && ['cs', 'econ', 'law', 'english'].includes(major?.id)) line += 8
  if (route === 'kaoyan_self' && ['cs', 'clinical', 'econ', 'law'].includes(major?.id)) line += 6
  return line
}

/**
 * 考研初试分数：政治 100 + 英语 100 + 数学/专业课一 150 + 专业课二 150 = 500。
 * 学业越高、准备越充分，分数越高；仍有随机波动；单科不过线也算失败。
 * 单科参考线：政治/英语 50，数学/专业课 65。
 */
export function rollKaoyanResult(state) {
  const a = state?.attrs || {}
  const study = Number(a.study) || 0
  const research = Number(state?.research) || 0
  const prep = kaoyanPrepScore(state)
  const cet = state?.cet || {}
  const englishBonus = (Number(cet.cet6) >= 500 ? 8 : Number(cet.cet6) >= 425 ? 5 : 0) +
    (Number(cet.cet4) >= 500 ? 4 : Number(cet.cet4) >= 425 ? 2 : 0)
  const politics = Math.max(25, Math.min(88, Math.round(35 + prep * 0.34 + randInt(-6, 6))))
  const english = Math.max(25, Math.min(92, Math.round(30 + prep * 0.28 + study * 0.18 + englishBonus + randInt(-8, 8))))
  const math = Math.max(20, Math.min(142, Math.round(30 + prep * 0.66 + study * 0.24 + randInt(-14, 14))))
  const majorPaper = Math.max(20, Math.min(142, Math.round(33 + prep * 0.58 + study * 0.24 + research * 0.12 + randInt(-14, 14))))
  const total = politics + english + math + majorPaper
  const line = kaoyanLineFor(state)
  const single = politics >= 50 && english >= 50 && math >= 65 && majorPaper >= 65
  const totalPass = total >= line
  return {
    politics, english, math, majorPaper, total, line,
    singlePass: single, totalPass, passed: single && totalPass,
    prep
  }
}

/** 考研复试：初试占 60%，复试占 40%；复试表现受学业、科研、社交、四六级与准备方式影响。 */
export function rollKaoyanRetest(state, mode = 'drill') {
  const a = state?.attrs || {}
  const study = Number(a.study) || 0
  const social = Number(a.social) || 0
  const research = Number(state?.research) || 0
  const cet = state?.cet || {}
  const cetBonus = Number(cet.cet6) >= 500 ? 5 : Number(cet.cet6) >= 425 ? 3 : 0
  const modeBonus = mode === 'mentor' ? 5 : mode === 'drill' ? 5 : 4
  const retest = Math.max(30, Math.min(96, Math.round(32 + study * 0.20 + research * 0.22 + social * 0.08 + cetBonus + modeBonus + randInt(-10, 10))))
  const initial = state?.kaoyan?.result || { total: 0, line: kaoyanLineFor(state) }
  const totalPct = Math.round(((Number(initial.total) || 0) / 5) * 0.6 + retest * 0.4)
  const cutoff = state?.route === 'kaoyan_out' ? 73 : 70
  return { retest, totalPct, cutoff, admitted: totalPct >= cutoff }
}

/** 保研资格：学业、前几学期综测均值、科研、竞赛/论文加分，且没有未清挂科。 */
export function evaluateBaoyan(state) {
  const a = state?.attrs || {}
  const flags = state?.flags || []
  const has = (x) => flags.includes(x)
  const study = Number(a.study) || 0
  const hist = Array.isArray(state?.compHistory)
    ? state.compHistory.map((x) => Number(x)).filter((x) => Number.isFinite(x) && x > 0)
    : []
  const comp = hist.length
    ? Math.round(hist.reduce((x, y) => x + y, 0) / hist.length)
    : Number(state?.comprehensive) || 0
  const research = Number(state?.research) || 0
  const pending = Array.isArray(state?.makeupPending) ? state.makeupPending : []
  const unresolved = pending.filter((x) => !x.passed).length || Number(state?.unresolvedFailed) || 0
  const reasons = []
  if (unresolved > 0) reasons.push('有未通过的挂科/补考')
  if (study < 80) reasons.push('学业未到 80（当前 ' + Math.round(study) + '）')
  if (comp < 71) reasons.push('综测均值未到 71（当前 ' + Math.round(comp) + '，取前几学期综测平均）')
  if (research < 30) reasons.push('科研未到 30（当前 ' + Math.round(research) + '）')
  if (!has('competition') && !has('comp_contest') && !has('contest_join') && research < 45) {
    reasons.push('缺少竞赛/科研亮点')
  }
  const bonus = (has('competition') ? 3 : 0) + (has('paper_revision') || has('paper_writer') ? 2 : 0)
  const score = Math.round(study * 0.5 + comp * 0.3 + research * 0.5 + bonus * 4)
  return { qualified: reasons.length === 0, reasons, score, study, comp, research, terms: hist.length }
}

/** 考公笔试：青岛岗竞争大，老家岗相对稳；学业与社交都影响结果。 */
export function rollCivilExam(state, mode) {
  const a = state?.attrs || {}
  const study = Number(a.study) || 0
  const social = Number(a.social) || 0
  if (mode === 'skip') return { passed: false, skipped: true, note: '你没有参加省考。' }
  const qingdao = mode === 'qingdao'
  const chance = Math.max(0.05, Math.min(0.9, (qingdao ? 0.24 : 0.42) + (study - 60) * 0.006 + (social - 55) * 0.004))
  const passed = Math.random() < chance
  return {
    passed,
    skipped: false,
    mode,
    chance: Math.round(chance * 100),
    note: passed
      ? (qingdao ? '笔试过线，进了青岛岗位的面试名单。' : '笔试过线，老家的岗位向你伸出了手。')
      : (qingdao ? '青岛岗位竞争太激烈，差了几分进面。' : '老家岗位也没进面，你开始考虑企业春招。')
  }
}

/* ============================================================
   毕业去向与起薪
   ============================================================ */

const MAJOR_BASE = {
  cs: 1.18,
  electrical: 1.08,
  auto: 1.04,
  clinical: 0.88,
  law: 0.92,
  econ: 0.98,
  chinese: 0.82,
  english: 0.86,
  math: 1.0,
  material: 0.96,
  pharm: 0.9,
  textile: 0.86,
  edu: 0.8,
  music: 0.76
}

const ROUTE_LABEL = {
  baoyan: '保研',
  kaoyan_self: '考研本校',
  kaoyan_out: '考研外校',
  job: '就业 / 考公',
  chill: '普通就业 · 生活优先',
  give_up: '随波逐流'
}

export function inferRoute(flags) {
  const has = (f) => (flags || []).includes(f)
  if (has('route_baoyan')) return 'baoyan'
  if (has('route_kaoyan_self')) return 'kaoyan_self'
  if (has('route_kaoyan_out')) return 'kaoyan_out'
  if (has('route_chill') || has('give_up')) return 'chill'
  if (has('route_job')) return 'job'
  return 'job'
}

export function routeLabel(route) {
  return ROUTE_LABEL[route] || '尚未确定'
}

function clampSalary(n) {
  return Math.max(3200, Math.round(n / 100) * 100)
}

function salaryTier(n) {
  if (n >= 15000) return { id: 'ss', label: 'SS · 极少数', color: '#f59e0b', note: '在青大本届毕业生里属于极少数，别拿它当默认预期。' }
  if (n >= 10000) return { id: 's', label: 'S · 头部', color: '#f97316', note: '专业能力、实习和面试都站住了，才有这个档位。' }
  if (n >= 7000) return { id: 'a', label: 'A · 中上', color: '#22c55e', note: '在青岛本地算不错的起点，通常需要一段像样的实习。' }
  if (n >= 5200) return { id: 'b', label: 'B · 平均', color: '#3b82f6', note: '大多数青大本科毕业生的现实区间，稳定但不夸张。' }
  return { id: 'c', label: 'C · 起步', color: '#94a3b8', note: '先站住脚，再慢慢涨。第一份工作不是终点。' }
}

/**
 * 计算毕业去向。返回：
 * { route, path, city, salary, tier, desc, gradTier, company }
 * 工资为税前月薪（元），按 2024–2025 届青岛大学毕业生常见区间估算。
 */
export function resolveCareerOutcome(state) {
  const a = state?.attrs || {}
  const flags = state?.flags || []
  const has = (f) => flags.includes(f)
  const major = majorById(state?.majorId)
  const majorName = major?.name || '本科'
  const base = MAJOR_BASE[state?.majorId] || 0.9
  const study = Number(a.study) || 0
  const skill = Number(a.skill) || 0
  const exp = Number(a.experience) || 0
  const research = Number(state?.research) || 0
  const social = Number(a.social) || 0
  const mind = Number(a.mind) || 0
  const cet = state?.cet || {}
  const cet6 = Number(cet.cet6) || 0
  const cet4 = Number(cet.cet4) || 0
  const route = state?.route || inferRoute(flags)
  const endingId = state?.endingId || ''
  const ky = state?.kaoyan || {}
  const by = state?.baoyan || {}
  const civil = state?.civil || {}
  const job = state?.job || {}
  const kyResult = ky.result || null
  const kyScore = kyResult ? Number(kyResult.total) || 0 : 0
  const byScore = Number(by.score) || 0

  const cetBonus = (cet6 >= 550 ? 900 : cet6 >= 500 ? 600 : cet6 >= 425 ? 300 : 0) +
    (cet4 >= 550 ? 200 : cet4 >= 500 ? 100 : 0)

  // 极少数的大厂 offer：专业能力、实习、面试都站住了，或者通过秋招/春招拿到大厂意向。
  const bigcoFlag = has('bigco_offer') || job.company === '大厂' || job.source === '大厂转正'
  if (bigcoFlag && job.offer && (route === 'job' || route === 'chill' || route === 'give_up')) {
    const top = skill >= 88 && exp >= 80 && study >= 72 && has('interview_ace')
    const salary = clampSalary((top ? 13000 : 10200) + Math.max(0, skill - 75) * 150 +
      Math.max(0, exp - 65) * 100 + (cet6 >= 500 ? 500 : 0))
    return {
      route, path: '一线城市 · 互联网 / 科技公司', city: '北京 / 上海 / 深圳 / 杭州',
      salary, tier: salaryTier(salary), gradTier: '', company: '大厂',
      kaoyanScore: kyScore, baoyanScore: byScore,
      desc: top
        ? '你拿到的是本届极少数的大厂 offer。高薪背后是加班、租房和不确定，别把它当成唯一正确的答案。'
        : '你拿到了大厂 offer。高薪背后是加班、租房和不确定，别把它当成唯一正确的答案。'
    }
  }

  // 保研：只认真正获得的推免资格
  if (route === 'baoyan' && by.qualified) {
    const tierId = by.tier || by.target || 'self'
    let tier = tierId === 'phd_self' ? '本校直博' : tierId === 'out' ? '外校 / 中科院' : '本校'
    if (endingId === 'end_phd_out') tier = '外校直博'
    if (endingId === 'end_phd_self') tier = '本校直博'
    const path = tier === '本校直博' ? '直博 · 青岛大学'
      : tier === '外校直博' ? '直博 · 外校 / 科研院所'
        : tier === '外校 / 中科院' ? '推免研究生 · 外校 / 中科院'
          : '推免研究生 · 本校'
    const city = (tier === '本校' || tier === '本校直博') ? '青岛' : '济南 / 北京 / 上海'
    let salary = 6200 * base + (tier === '外校 / 中科院' || tier === '外校直博' ? 1500 : tier === '本校直博' ? 900 : 400)
    salary += (skill - 50) * 22 + (exp - 40) * 14 + (research - 40) * 14 + cetBonus
    salary = clampSalary(salary)
    return {
      route, path, city,
      salary, tier: salaryTier(salary), gradTier: tier,
      company: tier === '本校直博' || tier === '外校直博' ? '博士' : '硕士',
      kaoyanScore: 0, baoyanScore: byScore,
      desc: '保研不是终点。你比同龄人早半年确定了方向，也多出两三年去证明自己适合做研究。'
    }
  }

  // 考研：读初试 → 复试 / 调剂 / 二战 / 春招的真实结果
  if (route === 'kaoyan_self' || route === 'kaoyan_out') {
    if (ky.admitted) {
      let tier
      let path
      let city
      if (ky.adjusted) {
        tier = '调剂院校'
        path = '硕士研究生 · 调剂录取（B 区 / 冷门方向）'
        city = 'B 区 / 线上复试'
      } else if (route === 'kaoyan_self') {
        tier = '本校'
        path = '硕士研究生 · 青岛大学'
        city = '青岛'
      } else {
        tier = study >= 85 && research >= 55 ? '985' : study >= 75 ? '211 / 双一流' : '外校'
        path = '硕士研究生 · ' + tier
        city = '济南 / 北京 / 上海'
      }
      if (endingId === 'end_phd_out') {
        tier = '外校直博'
        path = '直博 · 外校 / 科研院所'
        city = '北京 / 上海'
      }
      let salary = 6400 * base + (tier === '985' ? 1500 : tier === '外校直博' ? 1400 : tier === '211 / 双一流' ? 800 : tier === '本校' ? 300 : tier === '调剂院校' ? -100 : 180)
      salary += (skill - 50) * 22 + (exp - 40) * 14 + cetBonus
      salary = clampSalary(salary)
      return {
        route, path, city,
        salary, tier: salaryTier(salary), gradTier: tier,
        company: tier === '外校直博' ? '博士' : '硕士',
        kaoyanScore: kyScore, baoyanScore: 0,
        desc: ky.adjusted
          ? '一志愿没进复试，你在调剂系统里守到了最后。学校不算理想，但总算还有书读，路还长。'
          : '考研把时间换成了学历。三年后你会发现，决定薪资的不只是学校名字，还有你在这三年里真正做过什么。'
      }
    }
    if (ky.second) {
      const salary = 3600
      return {
        route, path: '二战考研 · 暂未就业', city: '青岛（租房备考）',
        salary: 0, tier: { id: 'c', label: 'C · 起步', color: '#94a3b8', note: '先站住脚，再慢慢涨。第一份工作不是终点。' },
        gradTier: '', company: '备考中',
        kaoyanScore: kyScore, baoyanScore: 0,
        desc: '你把书重新摊开，决定再给自己一年。这一年没有收入，房租和自习室座位都要算进成本；但至少这一次，你知道自己差在哪里。'
      }
    }
    if (!job.offer) {
      const salary = clampSalary(4300 * base + (skill - 50) * 14 + (exp - 40) * 8 + Math.max(0, study - 60) * 4 + cetBonus)
      const reasons = []
      if (kyResult && !kyResult.singlePass) reasons.push('单科未过线')
      if (kyResult && !kyResult.totalPass) reasons.push('总分 ' + kyScore + ' 未到参考线 ' + (kyResult.line || kaoyanLineFor(state)))
      return {
        route, path: '考研未上岸 · 本科就业 / 春招', city: '青岛 / 济南',
        salary, tier: salaryTier(salary), gradTier: '', company: '本科就业',
        kaoyanScore: kyScore, baoyanScore: 0,
        desc: '初试' + (reasons.length ? '（' + reasons.join('、') + '）' : '结果不理想') + '，你收起考研资料，拿着本科简历去赶春招。这次没考上，不代表路走错了。'
      }
    }
    // 考研失败后通过春招拿到了 offer：继续走就业去向，但保留考研分
  }

  // 医学规培
  if (state?.majorId === 'clinical' && (has('clinical_resident') || has('clinical_big_hospital') || has('clinical_home_hospital'))) {
    let salary = 3800 + (study - 60) * 8 + (skill - 50) * 10 + (exp - 40) * 6
    salary = clampSalary(salary)
    return {
      route, path: '医院规培 · 临床医学', city: has('clinical_home_hospital') ? '老家 / 山东' : '青岛',
      salary, tier: salaryTier(salary), gradTier: '', company: '医院',
      kaoyanScore: kyScore, baoyanScore: byScore,
      desc: '规培这几年钱不多，夜班不少。你选了一条慢热的路，真正涨薪要等主治之后。'
    }
  }

  // 考公 / 教师 / 电网 / 普通就业
  const civilPassed = !!civil.passed || has('civil_pass')
  let path = '青岛 · 民营企业'
  let city = '青岛'
  let salary = 4200 * base
  let company = '民企'

  if (civilPassed) {
    path = '山东 · 公务员 / 事业编'
    city = civil.mode === 'qingdao' ? '青岛' : '青岛 / 老家'
    salary = 4900 + (study - 55) * 6 + (social - 60) * 5
    company = '体制内'
  } else if (has('teacher_cert') || (state?.majorId === 'edu' && has('edu_teacher'))) {
    path = '青岛 / 山东 · 中小学教师'
    salary = 4800 + (study - 55) * 5 + (social - 55) * 4
    company = '学校'
  } else if ((state?.majorId === 'electrical' || state?.majorId === 'auto') && has('electrical_grid')) {
    path = '山东 · 国家电网'
    salary = 5600 + (study - 60) * 8 + (skill - 60) * 8
    company = '国企'
  } else if (job.offer) {
    const label = job.company || '秋招企业'
    if (label.includes('大厂')) {
      path = '一线城市 · 互联网 / 科技公司'; city = '北京 / 上海 / 深圳 / 杭州'; company = '大厂'
      salary = 9800 + (skill - 70) * 110 + (exp - 55) * 80
    } else if (has('job_local') || job.source === '本地招聘' || job.source === '秋招补投') {
      path = '青岛 · 本地企业'
      salary = 4500 * base + (skill - 50) * 18 + (exp - 40) * 12
      company = label === '秋招企业' ? '本地企业' : label
    } else {
      path = '青岛 / 济南 · 中型企业'
      salary = 4600 * base + (skill - 50) * 20 + (exp - 40) * 14
      company = label === '秋招企业' ? '中型企业' : label
      if (job.source) path += '（' + job.source + '）'
    }
  } else if (has('job_local')) {
    path = '青岛 · 本地企业'
    salary = 4500 * base + (skill - 50) * 18 + (exp - 40) * 12
    company = '本地企业'
  } else if (has('job_bigco') || has('job_hunt') || has('job_offer')) {
    path = '青岛 / 济南 · 中型企业'
    salary = 4600 * base + (skill - 50) * 20 + (exp - 40) * 14
    company = '中型企业'
  } else {
    salary = 4200 * base + (skill - 50) * 16 + (exp - 40) * 10
  }

  salary += (study - 60) * 7 + cetBonus + (has('interview_ace') ? 400 : 0)
  if (route === 'chill' || has('give_up')) salary = salary * 0.88
  if (mind < 35) salary -= 200
  salary = clampSalary(salary)

  let desc = route === 'chill' || has('give_up')
    ? '你没有把四年过成一场军备竞赛。工作普通、工资普通，但你还有时间和力气去过自己的生活。'
    : '这是一份普通但真实的起点。青岛的房租、通勤和食堂记忆会一起跟着你，第一年先学会站稳。'
  if (route === 'baoyan' && !by.qualified) {
    desc = '推免资格没有拿到' + (by.reasons?.length ? '（' + by.reasons.join('；') + '）' : '') + '。你赶上秋招 / 春招的尾巴，先站上一个普通但真实的起点。'
  } else if ((route === 'kaoyan_self' || route === 'kaoyan_out') && kyScore) {
    desc = '考研初试 ' + kyScore + ' 分，最终没有进拟录取名单。你转而投春招，先站上一个普通但真实的起点。'
  }

  return {
    route, path, city, salary, tier: salaryTier(salary), gradTier: '', company,
    kaoyanScore: kyScore, baoyanScore: byScore,
    desc
  }
}
