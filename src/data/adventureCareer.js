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

/** 模拟一次四六级成绩。学业越高越稳，但仍有随机波动。 */
export function rollCetScore(state, level) {
  const study = Number(state?.attrs?.study) || 0
  const body = Number(state?.attrs?.body) || 0
  const anxiety = Number(state?.attrs?.anxiety) || 0
  const health = (body - 50) * 0.4 + (50 - anxiety) * 0.3
  const base = level === 'cet6' ? 235 : 295
  const factor = level === 'cet6' ? 3.05 : 3.25
  const swing = level === 'cet6' ? 85 : 75
  const raw = base + study * factor + health + (Math.random() * 2 - 1) * swing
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

  const cetBonus = (cet6 >= 550 ? 900 : cet6 >= 500 ? 600 : cet6 >= 425 ? 300 : 0) +
    (cet4 >= 550 ? 200 : cet4 >= 500 ? 100 : 0)

  // 极少数的大厂 offer：专业能力、实习、学业、面试全都在高位。
  const bigco = skill >= 88 && exp >= 80 && study >= 72 &&
    (has('intern_bigco') || has('job_bigco')) && has('interview_ace')
  if (bigco && (route === 'job' || route === 'chill')) {
    const salary = clampSalary(13000 + (skill - 88) * 180 + (exp - 80) * 120 + (cet6 >= 500 ? 500 : 0))
    return {
      route, path: '一线城市 · 互联网 / 科技公司', city: '北京 / 上海 / 深圳 / 杭州',
      salary, tier: salaryTier(salary), gradTier: '', company: '大厂',
      kaoyanScore: 0, baoyanScore: 0,
      desc: '你拿到的是本届极少数的大厂 offer。高薪背后是加班、租房和不确定，别把它当成唯一正确的答案。'
    }
  }

  if (route === 'baoyan') {
    let tier = research >= 60 && study >= 85 ? '985 / 中科院' : research >= 45 ? '211 / 双一流' : '本校'
    if (endingId === 'end_phd_self') tier = '本校直博'
    else if (endingId === 'end_phd_out') tier = '外校直博'
    const baoyanScore = tier === '985 / 中科院' ? 100 : tier === '外校直博' ? 96 : tier === '211 / 双一流' ? 85 : tier === '本校直博' ? 90 : 65
    let salary = 6200 * base + (tier === '985 / 中科院' || tier === '外校直博' ? 1600 : tier === '211 / 双一流' ? 900 : 300)
    salary += (skill - 50) * 24 + (exp - 40) * 16 + (research - 40) * 15 + cetBonus
    salary = clampSalary(salary)
    const path = tier === '本校直博' ? '直博 · 青岛大学' : tier === '外校直博' ? '直博 · 外校 / 科研院所' : '推免研究生 · ' + tier
    const city = tier === '本校' || tier === '本校直博' ? '青岛' : '济南 / 北京 / 上海'
    return {
      route, path, city,
      salary, tier: salaryTier(salary), gradTier: tier, company: tier === '本校直博' || tier === '外校直博' ? '博士' : '硕士',
      kaoyanScore: 0, baoyanScore,
      desc: '保研不是终点。你比同龄人早半年确定了方向，也多出两三年去证明自己适合做研究。'
    }
  }

  if (route === 'kaoyan_self' || route === 'kaoyan_out') {
    let tier = study >= 85 && research >= 55 ? '985' : study >= 75 ? '211 / 双一流' : study >= 65 ? '本校' : '调剂 / 二战'
    if (endingId === 'end_kaoyan_self') tier = '本校'
    if (endingId === 'end_phd_out') tier = '外校直博'
    const kaoyanScore = tier === '985' ? 100 : tier === '外校直博' ? 96 : tier === '211 / 双一流' ? 82 : tier === '本校' ? 62 : 25
    const city = route === 'kaoyan_self' || tier === '本校' ? '青岛' : '外省'
    let salary = 6400 * base + (tier === '985' ? 1500 : tier === '外校直博' ? 1400 : tier === '211 / 双一流' ? 800 : tier === '本校' ? 300 : -400)
    salary += (skill - 50) * 22 + (exp - 40) * 14 + cetBonus
    salary = clampSalary(salary)
    return {
      route, path: (tier === '调剂 / 二战' ? '考研未上岸 · 本科就业' : tier === '外校直博' ? '直博 · 外校 / 科研院所' : '硕士研究生 · ' + tier),
      city, salary, tier: salaryTier(salary), gradTier: tier, company: tier === '调剂 / 二战' ? '本科' : tier === '外校直博' ? '博士' : '硕士',
      kaoyanScore, baoyanScore: 0,
      desc: tier === '调剂 / 二战'
        ? '这次没考上，不代表路走错了。你还有春招、二战或者先工作再读的选择。'
        : '考研把时间换成了学历。三年后你会发现，决定薪资的不只是学校名字，还有你在这三年里真正做过什么。'
    }
  }

  // 医学规培
  if (state?.majorId === 'clinical' && (has('clinical_resident') || has('clinical_big_hospital') || has('clinical_home_hospital'))) {
    let salary = 3800 + (study - 60) * 8 + (skill - 50) * 10 + (exp - 40) * 6
    salary = clampSalary(salary)
    return {
      route, path: '医院规培 · 临床医学', city: has('clinical_home_hospital') ? '老家 / 山东' : '青岛',
      salary, tier: salaryTier(salary), gradTier: '', company: '医院',
      kaoyanScore: 0, baoyanScore: 0,
      desc: '规培这几年钱不多，夜班不少。你选了一条慢热的路，真正涨薪要等主治之后。'
    }
  }

  // 考公 / 教师 / 电网 / 普通就业
  let path = '青岛 · 民营企业'
  let city = '青岛'
  let salary = 4200 * base
  let company = '民企'

  if (has('gongkao_home') || has('route_job') && social >= 72) {
    path = '山东 · 公务员 / 事业编'
    city = '青岛 / 老家'
    salary = 4700 + (study - 55) * 6 + (social - 60) * 5
    company = '体制内'
  } else if (has('teacher_cert') || (state?.majorId === 'edu' && has('edu_teacher'))) {
    path = '青岛 / 山东 · 中小学教师'
    salary = 4800 + (study - 55) * 5 + (social - 55) * 4
    company = '学校'
  } else if ((state?.majorId === 'electrical' || state?.majorId === 'auto') && has('electrical_grid')) {
    path = '山东 · 国家电网'
    salary = 5600 + (study - 60) * 8 + (skill - 60) * 8
    company = '国企'
  } else if (has('job_local')) {
    path = '青岛 · 本地企业'
    salary = 4500 * base + (skill - 50) * 18 + (exp - 40) * 12
    company = '本地企业'
  } else if (has('job_bigco') || has('job_hunt')) {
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

  return {
    route, path, city, salary, tier: salaryTier(salary), gradTier: '', company,
    kaoyanScore: 0, baoyanScore: 0,
    desc: route === 'chill' || has('give_up')
      ? '你没有把四年过成一场军备竞赛。工作普通、工资普通，但你还有时间和力气去过自己的生活。'
      : '这是一份普通但真实的起点。青岛的房租、通勤和食堂记忆会一起跟着你，第一年先学会站稳。'
  }
}
