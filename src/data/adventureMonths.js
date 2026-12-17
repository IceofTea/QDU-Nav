/**
 * 青大模拟器 · 月度系统与新增事件
 * ---------------------------------------------------------------------------
 * 1. 每学期拆成 5 个月：9–12 月 + 寒假 / 3–6 月 + 暑假；
 * 2. 每月先领生活费、做本月预算，再进入 2 个叙事事件；
 * 3. 寒假 / 暑假独立成月，承接考驾照、过年、旅行、兼职；
 * 4. 大四（stage 7）出现驾照创新学分认定。
 *
 * 事件字段沿用 adventureEventsCore.js：t/e/money/research/f/note。
 * 新增字段：
 *   licenseStep  —— 选择后推进驾照科目（1–4）
 *   licenseNeed  —— 通过条件，未达到则挂科并保留进度
 *   budget       —— 月度预算选项
 */

import { totalStagesFor } from './adventureMajors.js'

export const MONTHS_PER_TERM = 5

/* ============================================================
   经济参数（青岛 · 2026 年水平，随年级与物价微调）
   ------------------------------------------------------------
   学费 5500/年、住宿费 1000/年（简化口径）：贷款学生由助学贷款代扣，不贷款由家里承担；
   真实口径：青大 2020 年起实行学分制收费，专业注册学费 400–2300 元/年 + 100 元/学分
   （折算年均约 4000–6300 元），住宿费 500/800/1000 元三档；游戏统一按 5500 + 1000 记账；
   生源地信用助学贷款 16000/年：抵扣学费住宿后余 9500 到账，计入贷款负债；
   生活费三档（节俭 1200 / 普通 1500 / 宽裕 1900），贷款学生每月少 300；
   食堂一餐 8–15 元，早餐 3–6 元，月伙食约 1000–1500。
   ============================================================ */
export const ECONOMY = {
  tuition: 5500,
  dormFee: 1000,
  loanPerYear: 16000,
  startup: 1800,
  loanAllowanceCut: 300,
  allowanceTiers: {
    frugal: { id: 'frugal', label: '节俭', amount: 1200 },
    normal: { id: 'normal', label: '普通', amount: 1500 },
    generous: { id: 'generous', label: '宽裕', amount: 1900 }
  },
  allowance: { 1: 1500, 2: 1500, 3: 1500, 4: 1500, 5: 1500 },
  vacationAllowance: { winter: 500, summer: 350 },
  homeAllowance: 400,
  fixedMonthly: { 1: 450, 2: 470, 3: 490, 4: 510, 5: 510 },
  vacationFixed: 80,
  homeFixed: 60,
  lowMoneyLine: 800,
  highMoneyLine: 6000,
  richMoneyLine: 12000
}

/** 学期优秀学生奖学金：每学期末按期末成绩 + 综测 + 无挂科评定。 */
export const TERM_SCHOLARSHIPS = [
  { id: 'term_first', name: '优秀学生一等奖学金', amount: 1000, minScore: 86, minComp: 82 },
  { id: 'term_second', name: '优秀学生二等奖学金', amount: 600, minScore: 79, minComp: 75 },
  { id: 'term_third', name: '优秀学生三等奖学金', amount: 400, minScore: 74, minComp: 70 }
]

/** 学年奖学金：每年春季学期末评定。国家奖学金 / 励志 / 助学金按条件取最高一项。 */
export const YEAR_SCHOLARSHIPS = [
  { id: 'national', name: '国家奖学金', amount: 8000, minScore: 86, minComp: 84 },
  { id: 'inspire', name: '国家励志奖学金', amount: 5000, minScore: 80, minComp: 78, needLoan: true },
  { id: 'grant', name: '国家助学金', amount: 3300, needLoan: true }
]

/** 综测每学期自然增长（保留给旧导入兼容，现在综测按学期重新计算）。 */
export function termCompGain(study) {
  return Math.round((Number(study) || 0) * 0.05)
}

/** 当前学期是否最后学期（大四下 / 大五下）：只有 4 个月，6 月毕业，没有暑假。 */
export function isFinalTerm(state) {
  const stage = Number(state?.stage) || 1
  return stage >= totalStagesFor(state?.majorId)
}

/** 当前学期有几个月：最后学期 4 个月（3–6 月），其余 5 个月。 */
export function maxMonthFor(state) {
  return isFinalTerm(state) ? 4 : MONTHS_PER_TERM
}

/** 居家课堂月份：2019 级大一下、2018 级大二下（2020 春）3–6 月。 */
export function isHomeClassTerm(state) {
  const y = Number(state?.year) || 0
  const s = Number(state?.stage) || 1
  const m = Number(state?.month) || 1
  return ((y === 2019 && s === 2) || (y === 2018 && s === 4)) && m <= 4
}

/**
 * 期末成绩：学业 58% + 平时/出勤 14% + 体力 10% + 心态 8% + 低焦虑 10%，
 * 再加上一次考试波动（state.examNoise，由期末结算时掷出）。
 */
export function examScoreFor(state) {
  const a = state?.attrs || {}
  const study = Number(a.study) || 0
  const body = Number(a.body) || 0
  const mind = Number(a.mind) || 0
  const anxiety = Number(a.anxiety) || 0
  const attendance = Math.max(0, Math.min(100, Number(state?.attendance ?? 75)))
  const noise = Math.max(-6, Math.min(6, Number(state?.examNoise) || 0))
  const raw = study * 0.58 + attendance * 0.14 + body * 0.10 + mind * 0.08 + (100 - anxiety) * 0.10 + noise
  return Math.max(0, Math.min(100, Math.round(raw)))
}

/** 期末成绩对应的专业排名，用于学期小结和评优说明。 */
export function examRankFor(score) {
  const n = Number(score) || 0
  if (n >= 90) return { label: '专业前 5%', tone: 'top', note: '成绩单很漂亮，保研和奖学金都握住了主动权。' }
  if (n >= 82) return { label: '专业前 12%', tone: 'top', note: '稳在前列，再补一点科研或综测就能冲一等。' }
  if (n >= 75) return { label: '专业前 25%', tone: 'good', note: '中上游，离奖学金只差一点综合表现。' }
  if (n >= 68) return { label: '中游', tone: 'mid', note: '不算拔尖，但没有掉队。' }
  if (n >= 60) return { label: '及格边缘', tone: 'pass', note: '刚过线，奖学金基本没戏，先把不及格的科目补上。' }
  return { label: '挂科区', tone: 'risk', note: '没到 60 分，下学期开学要补考。' }
}

/**
 * 综测构成（百分制）：智育 60 + 德育 15 + 体育 8 + 美育与劳动 7 + 加分 10，
 * 再扣挂科 / 违纪 / 志愿不足。每学期重新计算，不看往期积累。
 */
export function compBreakdown(state, checkVolunteer = false, examScore = null) {
  const attrs = state?.attrs || {}
  const exam = examScore == null
    ? examScoreFor(state)
    : Math.max(0, Math.min(100, Number(examScore) || 0))
  const flags = Array.isArray(state?.flags) ? state.flags : []
  const dorm = Number(state?.dormMood) || 70
  const hours = Number(state?.volunteerHours ?? state?.termVolunteer) || 0
  const social = Number(attrs.social) || 0
  const body = Number(attrs.body) || 0

  // 智育 60：期末 90 分即拿满（exam/90 × 60），比直接 exam×60% 更贴近真实综测的「满绩折算」
  const study = Math.round(Math.max(0, Math.min(100, exam)) / 90 * 60)
  // 德育 15：基础分 6（无违纪默认）+ 志愿时长（11 小时左右拿满 9）+ 少量专项加分
  const moral = Math.min(15, 6 + Math.round(Math.max(0, hours) * 0.8)
    + (flags.includes('volunteer_teach') ? 2 : 0)
    + (flags.includes('student_union') ? 1 : 0)
    + (flags.includes('comp_review_help') ? 1 : 0)
    + (flags.includes('night_run_join') ? 1 : 0))
  // 体育 8：体测合格基础 4 分 + 体力 ×5%（最高 4 分）
  const sport = Math.min(8, 4 + Math.round(Math.max(0, body) * 0.05))
  const aesthetic = Math.min(7, Math.round(Math.max(0, social) * 0.04)
    + (dorm >= 80 ? 3 : dorm >= 60 ? 1 : 0))

  let bonus = 0
  const bonusParts = []
  if (flags.includes('competition') || flags.includes('comp_contest') || flags.includes('contest_join')) {
    bonus += 3
    bonusParts.push('竞赛 +3')
  }
  if (flags.includes('paper_revision') || flags.includes('paper_lower') || flags.includes('paper_writer') || flags.includes('thesis_good')) {
    bonus += 2
    bonusParts.push('科研/论文 +2')
  }
  if (flags.includes('comp_union') || flags.includes('student_union')) {
    bonus += 1
    bonusParts.push('学生工作 +1')
  }
  if (flags.includes('comp_sports') || flags.includes('sports_run')) {
    bonus += 1
    bonusParts.push('体育 +1')
  }
  if (hours >= 10) {
    bonus += 3
    bonusParts.push('志愿服务 +3')
  }
  if (flags.includes('comp_review_full')) {
    bonus += 2
    bonusParts.push('综测材料齐全 +2')
  }
  bonus = Math.min(10, bonus)

  const termFailed = Math.max(0, Number(state?.termFailed) || 0)
  let penalty = 0
  const penaltyParts = []
  if (termFailed > 0) {
    const p = Math.min(12, termFailed * 4)
    penalty += p
    penaltyParts.push('挂科 ' + termFailed + ' 门 -' + p)
  } else if (flags.includes('failed_course') && Number(state?.unresolvedFailed) > 0) {
    penalty += 4
    penaltyParts.push('上学期挂科未清 -4')
  }
  if (flags.includes('discipline') || flags.includes('cook_caught') || flags.includes('close_call')) {
    penalty += 4
    penaltyParts.push('通报 / 违纪 -4')
  }
  if (flags.includes('attendance_warning') || flags.includes('skipped_class')) {
    penalty += 2
    penaltyParts.push('考勤预警 -2')
  }
  if (checkVolunteer && hours < 10) {
    penalty += 3
    penaltyParts.push('学年志愿不足 10 小时 -3')
  }

  const raw = Math.max(0, Math.min(100, study + moral + sport + aesthetic + bonus - penalty))
  return {
    exam,
    study,
    moral,
    sport,
    aesthetic,
    bonus,
    penalty,
    raw,
    hours,
    dorm,
    bonusParts,
    penaltyParts
  }
}

/** 学期综测：完全按本学期表现重新计算（不再按往期加权）。 */
export function semesterCompAfter(state, checkVolunteer = false, examScore = null) {
  const now = compBreakdown(state, checkVolunteer, examScore)
  return Math.max(0, Math.min(100, Math.round(now.raw)))
}

export const MONTH_LABELS = {
  fall: ['9 月', '10 月', '11 月', '12 月', '寒假'],
  spring: ['3 月', '4 月', '5 月', '6 月', '暑假']
}

export const MONTH_HINTS = {
  fall: ['开学季', '社团与秋招', '期中与双十一', '期末周', '回家过年'],
  spring: ['返校季', '春游与运动会', '期中与体测', '毕业季', '暑假']
}

/** 当前月份信息：学期内第几个月、是否假期、绝对月份、本学期总月数。 */
export function monthMeta(state) {
  const stage = Number(state?.stage) || 1
  const final = isFinalTerm(state)
  const maxMonth = final ? 4 : MONTHS_PER_TERM
  const month = Math.min(maxMonth, Math.max(1, Number(state?.month) || 1))
  const fall = stage % 2 === 1
  const labels = fall ? MONTH_LABELS.fall : MONTH_LABELS.spring
  const hints = fall ? MONTH_HINTS.fall : MONTH_HINTS.spring
  const isVacation = !final && month === MONTHS_PER_TERM
  let label = labels[month - 1]
  let hint = hints[month - 1]
  if (final && !fall && month === 4) {
    label = '6 月 · 毕业'
    hint = '毕业季'
  }
  if (final && !fall && month === 3) {
    label = '5 月'
    hint = '毕业论文与告别'
  }
  return {
    stage,
    month,
    maxMonth,
    label,
    hint,
    isFinalTerm: final,
    isVacation,
    isWinter: isVacation && fall,
    isSummer: isVacation && !fall,
    absMonth: (stage - 1) * MONTHS_PER_TERM + month,
    totalMonths: null
  }
}

export function totalMonthsFor(totalStages) {
  // 最后学期只有 4 个月（3–6 月），没有暑假
  return Math.max(4, Number(totalStages || 8) * MONTHS_PER_TERM - 1)
}

/** 每月生活费：按开局暑假选定的档位发；贷款学生每月少 300；居家/假期另算。 */
export function allowanceFor(state) {
  const cut = state?.loan ? ECONOMY.loanAllowanceCut : 0
  const meta = monthMeta(state)
  if (isHomeClassTerm(state)) {
    return Math.max(0, ECONOMY.homeAllowance - Math.round(cut / 2))
  }
  if (meta.isVacation) {
    const base = meta.isWinter ? ECONOMY.vacationAllowance.winter : ECONOMY.vacationAllowance.summer
    return Math.max(0, base - Math.round(cut / 2))
  }
  const tier = ECONOMY.allowanceTiers[state?.allowanceTier] || ECONOMY.allowanceTiers.normal
  return Math.max(0, tier.amount - cut)
}

/** 每月固定支出：水电、话费、日用品、校园交通（不含吃饭）。 */
export function fixedCostFor(state) {
  const meta = monthMeta(state)
  if (isHomeClassTerm(state)) return ECONOMY.homeFixed
  if (meta.isVacation) return ECONOMY.vacationFixed
  const stage = Number(state?.stage) || 1
  const year = Math.min(5, Math.ceil(stage / 2))
  return ECONOMY.fixedMonthly[year] || ECONOMY.fixedMonthly[4]
}

/** 大一上开学启动金：被褥、生活用品、教材、军训服。 */
export function startupBonusFor(state) {
  const stage = Number(state?.stage) || 1
  const month = Number(state?.month) || 1
  return stage === 1 && month === 1 && !monthMeta(state).isVacation ? ECONOMY.startup : 0
}

/** 住宿费：不贷款由家里承担，不从每月现金扣；贷款由贷款代扣。这里保留 0 兼容旧调用。 */
export function dormFeeFor(state) {
  return 0
}

/** 每年 9 月助学贷款到账：先扣学费与住宿费，余额进生活费。 */
export function loanArrivalFor(state) {
  const stage = Number(state?.stage) || 1
  const month = Number(state?.month) || 1
  if (!state?.loan || month !== 1 || stage % 2 === 0) return 0
  return ECONOMY.loanPerYear - ECONOMY.tuition - ECONOMY.dormFee
}

/** 非假期：六档基础月度生活方案（低花费一定伴随生活质量或社交的代价）。 */
export const BUDGET_PLANS = [
  {
    id: 'thrifty',
    emoji: '🍚',
    title: '食堂基本盘',
    tag: '省着吃 · 单调',
    cost: 1050,
    e: { body: -1, mind: -1, social: -1 },
    note: '早餐 4 元、午晚各 11 元，一天约 26 元。一荤两素，能吃饱，但连续吃一个月会开始怀疑人生。'
  },
  {
    id: 'takeout',
    emoji: '🥡',
    title: '外卖续命',
    tag: '省事 · 贵',
    cost: 1400,
    e: { body: -1, mind: 2, anxiety: 2, study: 1 },
    note: '早八起不来、食堂排长队，一顿外卖 20–25 元。方便，但月底账单会提醒你，身体也会。'
  },
  {
    id: 'balanced',
    emoji: '🥗',
    title: '均衡饮食',
    tag: '稳',
    cost: 1250,
    e: { body: 2, mind: 1, social: 1, skill: 1 },
    note: '食堂为主，周末和室友吃顿好的；水果、牛奶、鸡蛋也安排上，一个月多花两三百。'
  },
  {
    id: 'fitness',
    emoji: '🏃',
    title: '吃好练好',
    tag: '健康 · 费钱',
    cost: 1550,
    e: { body: 4, mind: 2, social: 1, skill: 1 },
    note: '蛋白质和操场都安排上，健身房月卡也续了。身体是这四年最不容易补的数值。'
  },
  {
    id: 'social',
    emoji: '🍻',
    title: '社交月',
    tag: '社交 · 超支 · 必出聚餐',
    cost: 1800,
    e: { social: 4, mind: 2, anxiety: -1, study: -1, body: -1 },
    note: '聚餐 AA 一次 60–150，奶茶、看电影、给人过生日。关系是花时间，也是花钱。选这个月一定会触发一次聚餐和刮刮乐。'
  },
  {
    id: 'parttime',
    emoji: '💼',
    title: '兼职补贴',
    tag: '赚钱 · 累 · 少学',
    cost: 1150,
    income: 650,
    e: { body: -3, skill: 2, experience: 2, anxiety: 2, study: -1 },
    note: '家教、勤工助学、周末发传单。这个月少玩少学一点，把生活费挣回来，身体和焦虑也会记账。'
  }
]

/** 假期：四档假期方案（不再包含「练车」，驾照只在假期固定事件里报名）。 */
export const VACATION_PLANS = [
  {
    id: 'home',
    emoji: '🏠',
    title: '回家躺平',
    cost: 0,
    e: { mind: 3, body: 3, social: 1, study: -1 },
    note: '睡到自然醒，帮家里买菜做饭，把一学期的疲惫慢慢卸下来。'
  },
  {
    id: 'parttime',
    emoji: '💼',
    title: '留校兼职',
    cost: 150,
    income: 2200,
    e: { body: -4, experience: 5, skill: 2, anxiety: 1 },
    note: '家教、食堂、快递站，哪个缺人去哪个。一个假期下来，第一次觉得钱不好挣。'
  },
  {
    id: 'travel',
    emoji: '🧳',
    title: '和同学旅行',
    cost: 1400,
    e: { experience: 7, social: 5, mind: 4, body: -2, study: -1 },
    note: '坐最便宜的车，住最普通的店，把青岛周边走了个遍。钱包见底，但见识长了一圈。'
  },
  {
    id: 'study',
    emoji: '📚',
    title: '自习 / 技能充电',
    cost: 600,
    e: { skill: 4, study: 3, social: -1, anxiety: 1 },
    note: '别人在玩，你在看书、学软件、准备证书。不一定立刻有用，但开学后会感谢现在的自己。'
  }
]

/** 居家学期（2020 春）：在家上网课，家里管吃住，零花开销自己算。 */
export const HOME_PLANS = [
  {
    id: 'home_regular',
    emoji: '💻',
    title: '按课表上网课',
    tag: '稳',
    cost: 60,
    e: { study: 2, mind: 1 },
    note: '每天按时进会议，作业按时交。网速偶尔卡，但日子还算规律。'
  },
  {
    id: 'home_slack',
    emoji: '🛌',
    title: '挂机签到，能躺就躺',
    tag: '轻松 · 掉学习',
    cost: 40,
    e: { mind: 3, body: 2, study: -2, anxiety: -1 },
    note: '开着会议继续睡，签到链接过期前才点。轻松是真的，开学补考也是真的。'
  },
  {
    id: 'home_help',
    emoji: '🧹',
    title: '帮家里干活 + 社区志愿',
    tag: '顾家 · 攒经历',
    cost: 80,
    e: { social: 3, body: 2, study: -1, experience: 2 },
    note: '买菜、做饭、拖地，偶尔去小区门口当志愿者。爸妈的脸色明显好看了。'
  }
]

export function budgetPlansFor(state) {
  if (isHomeClassTerm(state)) return HOME_PLANS
  if (monthMeta(state).isVacation) return VACATION_PLANS
  const plans = BUDGET_PLANS.slice()
  if ((state?.flags || []).includes('cook_device')) {
    const i = plans.findIndex((p) => p.id === 'takeout')
    const noodle = {
      id: 'noodle',
      emoji: '🍜',
      title: '小锅煮面',
      tag: '省钱 · 违规风险',
      cost: 1050,
      saving: 120,
      risk: 0.12,
      cook: true,
      e: { body: 1, mind: 1, skill: 1, social: -1, anxiety: 1 },
      note: '晚上在宿舍煮一把面、卧个蛋，一个月能比食堂省下 120 元左右。锅藏在衣柜最里面；查寝被翻出来就没收、写检查、扣综测。'
    }
    plans.splice(i >= 0 ? i : plans.length, 0, noodle)
  }
  return plans
}

/* ============================================================
   固定月份事件：把校园大事件钉在具体月份
   ============================================================ */
export const MONTH_SPECIAL_FIXED = {
  '1-1': ['cal_military', 'dorm_plan', 'now_ac', 'cal_midautumn'],
  '1-2': ['cal_national_day', 'r_tieba_smallbar'],
  '1-3': ['cal_welcome_gala', 'cal_double11', 'cal_sports_meet', 'legend_bxs_2021', 'lottery_scratch'],
  '1-4': ['cal_new_year', 'nostalgia_early_holiday'],
  '2-1': ['nostalgia_makeup_exam', 'dorm_plan', 'cet_signup'],
  '2-2': ['r_tieba_smallbar', 'cal_holiday_trip'],
  '2-3': ['cal_sports_meet', 'now_scooter_launch'],
  '2-4': ['cal_zongzi'],
  '2-5': ['cal_military_2022'],
  '3-1': ['cal_freshman_help', 'cal_library_crush', 'dorm_plan', 'cet_signup', 'cal_sell_card', 'cal_midautumn'],
  '3-2': ['r_tieba_smallbar', 'cal_national_day'],
  '3-3': ['cal_sports_meet', 'lottery_scratch', 'cal_double11'],
  '3-4': ['nostalgia_early_holiday'],
  '4-1': ['r_tieba_smallbar', 'nostalgia_makeup_exam', 'dorm_plan', 'cet_signup'],
  '4-2': ['cal_spring_outing', 'cal_holiday_trip'],
  '4-3': ['cal_sports_meet', 'now_scooter_launch'],
  '4-4': ['cal_zongzi'],
  '5-1': ['dorm_plan', 'cet_signup', 'cal_sell_quilt', 'cal_midautumn'],
  '5-2': ['r_tieba_barowner', 'cal_romance_walk', 'cal_national_day'],
  '5-3': ['r_tieba_scandal', 'cal_winter_exam', 'cal_double11'],
  '5-4': ['r_tieba_meetup', 'nostalgia_early_holiday'],
  '6-1': ['nostalgia_makeup_exam', 'dorm_plan', 'cet_signup'],
  '6-2': ['cal_holiday_trip'],
  '6-4': ['cal_zongzi'],
  '7-1': ['now_ac', 'nostalgia_ac', 'cal_romance_confirm', 'dorm_plan', 'cet_signup', 'cal_sell_card', 'cal_midautumn'],
  '7-2': ['cal_national_day'],
  '7-3': ['cal_license_credit', 'cal_license_miss', 'cal_winter_exam', 'cal_double11'],
  '7-4': ['nostalgia_ac_wait', 'nostalgia_early_holiday'],
  '8-1': ['nostalgia_makeup_exam', 'dorm_plan', 'cet_signup'],
  '8-2': ['cal_holiday_trip'],
  '8-3': ['cal_graduation_photo'],
  '8-4': ['cal_graduation_gala', 'cal_zongzi', 'nostalgia_ac_grad'],
  '9-1': ['dorm_plan', 'cal_sell_quilt', 'cal_midautumn'],
  '9-2': ['cal_national_day'],
  '9-3': ['cal_double11'],
  '10-1': ['dorm_plan'],
  '10-3': ['cal_graduation_photo'],
  '10-4': ['cal_graduation_gala', 'cal_zongzi']
}

/* ============================================================
   月度随机事件（普通月份）
   ============================================================ */
export const DETAIL_MONTHLY_EVENTS = [
  {
    id: 'cal_library_crush', stage: [3], month: [1], weight: 30, random: false,
    tags: ['monthly', 'social', 'study', 'life'],
    title: '固定座位',
    text: '大二开学，你在图书馆四楼找到一个靠窗的位置，连续一周都坐那里。第八天，你发现对面也固定坐了同一个人：同样的保温杯，同样的耳机，同样在闭馆前十分钟开始收拾。',
    choices: [
      { t: '写一张纸条，夹在对方常借的那本书里', e: { mind: 2, anxiety: 2, study: -1 }, romance: 1, romanceNote: '你在纸条上写了「你也在准备什么考试吗」，没留名字。第二天，对方在同样的位置放了一杯热豆浆。', f: 'crush_note', note: '你把纸条夹进去时手有点抖。第二天看到那杯豆浆，你在座位上坐了很久才翻开书。' },
      { t: '下次见面点个头，先混个脸熟', e: { social: 1, mind: 1, study: -1 }, romance: 1, romanceNote: '你们开始互相帮忙占座，偶尔一起去食堂。谁也没说破，但闭馆时会默契地等到对方收拾完。', f: 'crush_nod', note: '你点头的那一下有点笨拙。对方笑了一下，把对面的椅子往外挪了挪。' },
      { t: '换个楼层，专心复习', e: { study: 3, mind: -1, social: -1 }, f: 'crush_avoid', note: '你换到了五楼。新座位更安静，只是闭馆音乐响起时，你偶尔会想起四楼那盏总比你晚关的台灯。' },
      { t: '假装没注意，继续刷题', e: { study: 2, anxiety: 1 }, f: 'crush_ignore', note: '你把注意力按回书上。那天的题做得很慢，回宿舍时你才发现自己忘了吃晚饭。' }
    ]
  },
  {
    id: 'cal_romance_walk', stage: [4, 5, 6], month: [2, 3], weight: 12,
    req: { romanceMin: 1 },
    tags: ['monthly', 'social', 'mind', 'life'],
    title: '两个人的自习室',
    text: '你们从图书馆的点头之交，变成了会互相占座的关系。这个月对方问你周末有没有空：海边新开了一家咖啡馆，或者也可以就留在自习室。',
    choices: [
      { t: '去海边走走，回来再补进度', e: { mind: 3, social: 2, study: -2 }, money: -100, romance: 2, f: 'romance_sea', note: '你们在海边走了很久，回来时天已经黑了。那天的书没看完，但你记住了海风把对方头发吹乱的样子。' },
      { t: '一起泡图书馆，各看各的', e: { study: 1, mind: 1, social: 1, body: -1 }, romance: 1, f: 'romance_library', note: '你们面对面坐了一下午，中间只说了三句话。闭馆时，对方把你不小心碰掉的笔捡起来，放回桌上。' },
      { t: '保持距离，先把毕业去向定下来', e: { study: 2, mind: -1, social: -1 }, romance: -1, f: 'romance_distance', note: '你说「最近想先把去向定下来」。对方点点头，没再问。之后你们还是会在图书馆遇见，只是不再互相占座了。' }
    ]
  },
  {
    id: 'cal_romance_confirm', stage: [7, 8], month: [1, 2], weight: 14,
    req: { romanceMin: 2 },
    tags: ['monthly', 'social', 'mind', 'life'],
    title: '要不要说清楚',
    text: '毕业去向基本定了，你们的关系也到了一个不好再装傻的位置。对方没有催，只是在一次晚饭后问：「以后，我们算什么？」',
    choices: [
      { t: '认真在一起，把以后也一起算进去', e: { mind: 3, anxiety: 1, social: 1 }, romance: 2, f: 'romance_confirm', note: '你说得很慢，对方听得很认真。回宿舍的路上，你们第一次牵了手，谁都没提毕业。' },
      { t: '先各自忙毕业，以后再说', e: { study: 2, mind: -1, social: -1 }, romance: -1, f: 'romance_wait', note: '你说「等忙完这阵再说」。对方说「好」，然后低头把碗里的汤喝完了。' },
      { t: '顺其自然，不急着定义', e: { mind: 2, anxiety: -1, social: -1 }, romance: 1, f: 'romance_flow', note: '你们没有给关系起名字。之后还是一起吃饭、一起自习，只是偶尔会在对方看手机时安静下来。' }
    ]
  },
  {
    id: 'cal_welcome_gala', stage: [1], month: [3], weight: 30, tags: ['monthly', 'social', 'calendar', 'gala'],
    title: '迎新晚会',
    text: '军训结束、期中刚过，11 月学校才办迎新晚会。操场搭起了台子，灯光架起来的时候，整个操场都亮了一截。辅导员在群里喊：「还缺一个上台的节目，也缺搬道具的。」室友怂恿你报名，说大学总得有一次站在灯下。',
    choices: [
      { t: '报名上台，唱一首歌', e: { social: 3, mind: 2, anxiety: 4, body: -2 }, comp: 2, f: 'gala_stage', note: '你站在追光里，前两句跑了调，台下还是给了掌声。' },
      { t: '去幕后搬道具、调灯光', e: { social: 2, skill: 3, body: -4 }, comp: 2, f: 'gala_crew', note: '你没上台，但整场晚会的灯都经过你的手，学院公众号还发了你的照片。' },
      { t: '坐在最后一排当观众', e: { mind: 2, social: 2 }, money: -45, f: 'gala_watch', note: '你跟着人群一起喊安可，觉得大学生活真的开始了。' }
    ]
  },
  {
    id: 'cal_midautumn', stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], month: [1], weight: 20, repeatable: true, req: { term: 'fall' }, tags: ['monthly', 'life', 'food', 'calendar'],
    title: '中秋怎么过',
    text: '中秋和国庆挨得很近，宿舍群里讨论要不要回家。有人抢到了票，有人嫌路远。楼下超市的月饼买一送一，阿姨说：「不回家就给自己买块好的。」',
    choices: [
      { t: '回家，吃顿团圆饭', e: { mind: 5, body: 2, social: 2, study: -1 }, homeTrip: true, f: 'midautumn_home', note: '你赶在晚饭前到家，桌上摆着螃蟹和月饼。妈妈说：「回来就好，别买东西。」' },
      { t: '留在青岛，去海边看月亮', e: { mind: 4, experience: 3, body: -1 }, travelPicker: true, f: 'midautumn_travel', note: '你坐公交到海边，月亮从海面升起来，风有点凉，但很值得。' },
      { t: '买月饼，和室友在阳台赏月', e: { social: 2, mind: 2, experience: 2 }, money: -60, f: 'midautumn_room', note: '你们把椅子搬到阳台，月亮被云挡了一半，笑声没停。' },
      { t: '去图书馆，把假期当自习室', e: { study: 5, mind: 2 }, money: -60, f: 'midautumn_study', note: '图书馆几乎没人，你独占了一张靠窗的桌子。' }
    ]
  },
  {
    id: 'cal_national_day', stage: [1, 2, 3, 4, 5, 6, 7, 8, 9], month: [2], weight: 16, repeatable: true, req: { term: 'fall' }, tags: ['monthly', 'life', 'money', 'calendar'],
    title: '国庆七天',
    text: '国庆七天假，宿舍里分成三派：回家、留青、出去旅游。车票已经涨了一轮，台东的民宿也贵得离谱。你打开记账软件，看了看这个月剩下的钱。',
    choices: [
      { t: '回家，吃几天家里的饭', e: { mind: 5, body: 3, social: 2, study: -2 }, homeTrip: true, f: 'national_home', note: '你拖着箱子回到家，桌上已经摆好了你爱吃的菜。' },
      { t: '留在青岛，把没去过的地方走一遍', e: { experience: 6, mind: 4, body: -2 }, travelPicker: true, f: 'national_qingdao', note: '你没有回宿舍，而是跳上了一班开往海边的公交。' },
      { t: '找兼职，七天挣点生活费', e: { experience: 3, body: -4 }, money: 700, f: 'national_work', note: '你在商场做了七天促销，回宿舍倒头就睡。' }
    ]
  },
  {
    id: 'cal_double11', stage: [1, 2, 3, 4, 5, 6, 7, 8, 9], month: [3], weight: 18, repeatable: true, req: { term: 'fall' }, tags: ['monthly', 'money', 'life'],
    title: '双十一',
    text: '零点还没到，宿舍里已经有人把购物车截图发到群里：「帮我看看还差多少满减。」你的购物车里躺着球鞋、外套、纸巾和一本一直没舍得买的专业书。',
    choices: [
      { t: '只囤日用品，凑够满减', e: { mind: 2, experience: 2 }, money: -220, f: 'double11_need', note: '纸巾和洗衣液堆在柜子里，你觉得自己终于会过日子了。' },
      { t: '买下那双看了很久的球鞋', e: { social: 2, mind: 2, anxiety: 2 }, money: -600, needMoney: 600, f: 'double11_shoes', note: '鞋盒打开的一瞬间很开心，月底看账单时又有点心虚。' },
      { t: '换掉卡了三年的手机', e: { mind: 3, experience: 2, study: -1 }, money: -2999, needMoney: 2999, f: 'double11_phone', note: '新手机到手，旧手机里的照片导了整整一晚。你把它擦干净，收进抽屉，没舍得扔。' },
      { t: '关掉购物车，去操场跑两圈', e: { mind: 2, anxiety: -2, study: -1 }, f: 'double11_skip', note: '你把想买的东西记在备忘录里，决定等真正需要时再说。' }
    ]
  },
  {
    id: 'cal_new_year', stage: [1, 2, 3, 4, 5, 6, 7, 8], month: [4], weight: 14, req: { term: 'fall' }, tags: ['monthly', 'social', 'calendar'],
    title: '跨年',
    text: '12 月 31 日，宿舍楼里此起彼伏地喊「新年快乐」。有人去台东倒数，有人在食堂吃火锅，也有人准备在图书馆跨年。手机里弹出家里的消息：「今晚吃什么？」',
    choices: [
      { t: '和室友去台东倒数', e: { social: 3, mind: 2, body: -2 }, money: -150, f: 'newyear_taidong', note: '人潮把你们挤散又挤回来，零点时你们举着奶茶碰杯。' },
      { t: '在宿舍煮火锅，看跨年晚会', e: { social: 2, mind: 2 }, money: -80, f: 'newyear_dorm', note: '电磁炉冒着热气，窗外有人放烟花。你们把新年愿望写在了便利贴上。' },
      { t: '去图书馆，把跨年当成普通一天', e: { study: 6, mind: 1, anxiety: 2 }, f: 'newyear_study', note: '闭馆音乐响起时，你才发现已经跨年了。' }
    ]
  },
  {
    id: 'cal_sports_meet', stage: [1, 2, 3, 4], month: [3], weight: 14, tags: ['monthly', 'body', 'social', 'sports'],
    title: '运动会',
    text: '校运会报名表传到班里，男子 1000 米和 4×100 接力还空着。体委在群里连发三个「救救孩子」。看台上已经开始统计谁负责买水、谁负责拍照。',
    choices: [
      { t: '报 1000 米，认真跑完', e: { body: -3, mind: 2, social: 2 }, f: 'sports_run', note: '最后 200 米你几乎是被加油声推着跑完的，成绩不重要。' },
      { t: '当后勤，搬水、拍照、写稿', e: { social: 2, skill: 2, body: -2 }, f: 'sports_crew', note: '你拍的照片被学院公众号用了，署名那栏写着你的名字。' },
      { t: '在看台当观众，顺便晒太阳', e: { mind: 2, social: 2 }, money: -45, f: 'sports_watch', note: '你裹着外套在看台上坐了一天，晒得脸发红。' }
    ]
  },
  {
    id: 'cal_spring_outing', stage: [1, 2, 3, 4], month: [2], weight: 14, req: { term: 'spring' }, tags: ['monthly', 'tourism', 'money'],
    title: '春天的青岛',
    text: '四月的青岛开始变绿。中山公园的樱花开了，崂山的海风也没那么硬。宿舍群里有人提议周末出去走走，有人说门票和车费加起来够吃一周食堂。',
    choices: [
      { t: '去中山公园看樱花', e: { mind: 2, social: 2, study: -1 }, money: -80, f: 'spring_sakura', note: '你们在樱花树下拍了很多照片，回去路上地铁挤得像罐头。' },
      { t: '爬崂山，走一条没走过的线', e: { body: -2, experience: 4, mind: 2 }, money: -120, f: 'spring_laoshan', note: '山顶风很大，你们把外套借来借去，谁也没喊冷。' },
      { t: '留在学校，把省下的钱存起来', e: { study: 2, mind: 2 }, money: -45, f: 'spring_save', note: '你在图书馆待了一个周末，傍晚去操场走了两圈。' }
    ]
  },
  {
    id: 'cal_roommate_birthday', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 12, req: { notSemester: [[2019, 2]] }, tags: ['monthly', 'social', 'money'],
    title: '室友生日',
    text: '室友生日快到了，宿舍群里偷偷拉了个没有他的小群。有人提议去大坑烧烤，有人说买个蛋糕在宿舍过就行。你看了看这个月的余额，开始算人均。',
    choices: [
      { t: '去大坑烧烤，热闹一场', e: { social: 3, mind: 2, body: -2 }, money: -120, f: 'birthday_bbq', note: '炭火把脸烤得发烫，你们举着汽水喊「生日快乐」。' },
      { t: '买蛋糕，在宿舍简单过', e: { social: 2, mind: 2 }, money: -45, f: 'birthday_cake', note: '蛋糕不大，但蜡烛点起来的时候，宿舍一下就暖了。' },
      { t: '手写一张贺卡，礼轻情意重', e: { social: 2, mind: 2, anxiety: -1, study: -1 }, f: 'birthday_card', note: '你把想说的话写在卡片上，他看完沉默了一下，说这比红包强。' }
    ]
  },
  {
    id: 'cal_family_call', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 12, tags: ['monthly', 'family', 'money'],
    title: '家里的电话',
    text: '晚上十点，家里打来电话。先是问吃没吃饭，再问课多不多，最后绕到「钱够不够花」。你听见背景里电视的声音，忽然想起已经两个月没回家了。',
    choices: [
      { t: '报喜不报忧，说一切都好', e: { mind: 2, social: 2, anxiety: -1 }, money: -45, f: 'family_white', note: '挂了电话，你在阳台站了一会儿，没把最近的压力说出口。' },
      { t: '如实说说最近的忙和累', e: { mind: 2, anxiety: -3, social: 2 }, money: -60, f: 'family_honest', note: '妈妈沉默了几秒，说「别硬撑，实在不行就回家」。' },
      { t: '顺便说生活费有点紧', e: { mind: 2, anxiety: 1 }, money: 500, f: 'family_money', note: '第二天卡里多了 500 元，备注只有两个字：「吃饭」。你盯着那两个字看了很久，把下个月的开支重新算了一遍。' }
    ]
  },
  {
    id: 'cal_phone_broken', stage: [1, 2, 3, 4, 5, 6], weight: 9, tags: ['monthly', 'money', 'life'],
    title: '手机摔了',
    text: '手机从宿舍上铺掉下去，屏幕裂成一张蜘蛛网。还能用，但每次滑动都扎手。维修店说换屏 480，以旧换新要 2600，室友说「贴个膜还能撑」。',
    choices: [
      { t: '换屏，继续用', e: { mind: 2 }, money: -480, f: 'phone_repair', note: '换完屏，手机像新了一半。你把碎屏照片留作纪念。' },
      { t: '咬牙换新机，分期', e: { skill: 2, mind: 2, anxiety: 4 }, needMoney: 2600, money: -2600, f: 'phone_new', note: '新手机很流畅，分期账单也很流畅地跟了你一年。' },
      { t: '先不修，小心点用', e: { experience: 2, mind: -1, study: -1 }, f: 'phone_tape', note: '你用胶带把碎屏边缘粘了一圈，每次解锁都像在拆盲盒。' }
    ]
  },
  {
    id: 'cal_laptop', stage: [2, 3, 4, 5, 6], weight: 8, tags: ['monthly', 'money', 'study'],
    title: '电脑撑不住了',
    text: '专业课开始要跑软件，你的旧电脑风扇响得像要起飞。老师说「配置不够可以借机房」，但机房十点关门。购物车里那台 5000 多的轻薄本已经躺了半个月。',
    choices: [
      { t: '和家里商量，换一台', e: { study: 5, skill: 3 }, needMoney: 5000, money: -5000, f: 'laptop_new', note: '新电脑到手那天，你把它擦了三遍，连键盘膜都贴得整整齐齐。' },
      { t: '去机房，能借就借', e: { study: 2, body: -2, anxiety: 2 }, f: 'laptop_room', note: '你摸清了机房最晚关门的那间，也摸清了管理员阿姨的脾气。' },
      { t: '继续用旧电脑，卡就卡点', e: { study: 2, mind: -2 }, f: 'laptop_old', note: '你学会了关掉所有后台，也学会了在风扇声里专注。' }
    ]
  },
  {
    id: 'cal_part_time_month', stage: [1, 2, 3, 4, 5, 6], weight: 10, tags: ['monthly', 'money', 'work'],
    title: '找点活干',
    text: '这个月开销有点大，你打开兼职群：家教、食堂小时工、快递分拣、展会充场。工资从 15 元一小时到 150 元一次不等。室友说：「别把课旷了就行。」',
    choices: [
      { t: '接家教，周末两小时', e: { study: 3, experience: 3, body: -2 }, money: 450, quiz: 'tutor', f: 'month_tutor', note: '你第一次靠讲题挣钱，学生听懂了比你还开心。' },
      { t: '去食堂小时工，管饭', e: { body: -3, social: 2, experience: 2 }, money: 280, f: 'month_canteen', note: '收盘子收到手酸，但阿姨给你留的鸡腿很大。' },
      { t: '不接，先把课和状态顾好', e: { study: 5, mind: 2 }, money: -45, f: 'month_nojob', note: '你把兼职群设成免打扰，先把这周的作业写完。' }
    ]
  },
  {
    id: 'cal_canteen_price', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 8, tags: ['monthly', 'money', 'food'],
    title: '食堂涨价',
    text: '常吃的窗口换了价签，一荤两素从 12 涨到 15。阿姨说原材料贵了，旁边窗口的麻辣香锅也悄悄少了 20 克。你站在队里，开始重新计算一顿饭的性价比。',
    choices: [
      { t: '换到更便宜的窗口', e: { mind: -1, study: -1 }, money: 60, f: 'canteen_cheap', note: '你摸清了每个窗口的性价比，成了宿舍的「食堂活地图」，这个月也省下一点饭钱。' },
      { t: '该吃吃，身体要紧', e: { body: 3, mind: 2 }, money: -150, f: 'canteen_health', note: '你多花了点钱，但下午上课不再饿得发慌。' },
      { t: '买锅在宿舍自己做', e: { skill: 3, social: 2 }, money: -220, f: 'cook_device', note: '第一锅番茄鸡蛋面卖相一般，香味把隔壁宿舍都招来了。你把锅藏进衣柜最里面，从此每个月都可以选「小锅煮面」。' }
    ]
  },
  {
    id: 'cal_friend_borrow', stage: [1, 2, 3, 4, 5, 6], weight: 8, tags: ['monthly', 'money', 'social'],
    title: '朋友借钱',
    text: '关系不错的朋友发来消息：「最近手头有点紧，能不能先借 500，下个月还你。」你想起来他上个月刚换了新耳机，也想起他帮你带过很多次饭。',
    choices: [
      { t: '借 500，说好还款时间', e: { social: 4, anxiety: 3 }, money: -500, f: 'lend_full', note: '他连着说了三声谢谢。你把还款日期记在了备忘录里。' },
      { t: '借 200，说明自己也不宽裕', e: { social: 2, mind: 2 }, money: -200, f: 'lend_half', note: '他说理解，你心里也松了一点。' },
      { t: '委婉拒绝，请他找家里', e: { mind: 2, social: -2 }, f: 'lend_no', note: '对话框安静了一会儿，他回了个「没事」。' }
    ]
  },
  {
    id: 'cal_game_night', stage: [1, 2, 3, 4], weight: 8, tags: ['monthly', 'social', 'life'],
    title: '宿舍开黑',
    text: '周五晚上，室友们已经连好麦：「就一把，真的就一把。」你桌上还有下周要交的作业，手机里社团群也在催明天的活动。',
    choices: [
      { t: '打一把就睡，说到做到', e: { social: 2, mind: 2, study: -1 }, f: 'game_one', note: '一把打完，你果断关机，室友骂你「不讲武德」。' },
      { t: '通宵上分，年轻就是本钱', e: { social: 3, body: -6, study: -3, mind: 2, experience: 2 }, f: 'game_night', note: '天亮时你们赢了最后一把，第二天早八全员迟到。' },
      { t: '戴上耳机，把作业写完', e: { study: 5, social: -1, mind: 1 }, f: 'game_skip', note: '你在队友的喊声里写完作业，心里有种奇怪的成就感。' }
    ]
  },
  {
    id: 'cal_sea_walk', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 10, tags: ['monthly', 'mind', 'tourism'],
    title: '去海边走走',
    text: '连续几天没睡好，脑子像塞了一团湿棉花。你查了查公交，从学校到石老人只要四十多分钟。海风不要钱，但来回车费和一顿饭要钱。',
    choices: [
      { t: '一个人去看海，什么都不想', e: { mind: 3, anxiety: -6, body: 3 }, money: -30, f: 'sea_alone', note: '你在礁石上坐了很久，回程的公交上睡着了。' },
      { t: '叫上朋友，边走边聊', e: { social: 2, mind: 2, anxiety: -4 }, money: -60, f: 'sea_friend', note: '你们没聊什么正经事，但回去时脚步轻了很多。' },
      { t: '算了，在宿舍睡一觉', e: { body: 4, mind: 2 }, money: -30, f: 'sea_sleep', note: '你拉上窗帘睡到下午，醒来时天已经暗了。' }
    ]
  },
  {
    id: 'cal_scholarship_use', stage: [2, 3, 4, 5, 6, 7], weight: 7, tags: ['monthly', 'money', 'study'], req: { flag: 'scholarship' },
    title: '奖学金到账',
    text: '奖学金到账短信弹出来的时候，你正在食堂排队。金额不算多，但足够买下购物车里躺了很久的东西。室友已经开始起哄：「请客请客！」',
    choices: [
      { t: '存起来，当作下学期的底气', e: { mind: 2, study: -1 }, money: 0, f: 'scholarship_save', note: '你把这笔钱转进另一张卡，决定不到万不得已不动。' },
      { t: '请室友吃一顿，剩下的存着', e: { social: 3, mind: 2 }, money: -260, f: 'scholarship_treat', note: '一顿饭吃得热闹，结账时你没心疼。' },
      { t: '买一台一直想要的设备', e: { skill: 3, mind: 2 }, needMoney: 1200, money: -1200, f: 'scholarship_device', note: '新设备到手，你当晚就把它用在了课程作业上。' }
    ]
  },
  {
    id: 'cal_physical_test', stage: [1, 2, 3, 4], weight: 8, tags: ['monthly', 'body', 'study'],
    title: '体测',
    text: '体测通知下来：1000 米、引体向上、立定跳远，一项都不能少。操场晚上突然多了很多跑步的人，也有人开始打听「代测」的价格。',
    choices: [
      { t: '提前两周练，认真跑', e: { body: -2, mind: 2 }, f: 'fitness_test', note: '体测那天你跑完还能站着，虽然腿抖得像筛子。' },
      { t: '临时抱佛脚，跑前喝红牛', e: { body: 1, mind: -1, anxiety: 3 }, money: -20, f: 'fitness_last', note: '红牛让你暂时精神了，跑完却心跳得厉害，在操场边坐了很久。' },
      { t: '找人代测，花钱省事', e: { body: 3, anxiety: 5, mind: -2 }, money: -200, f: 'fitness_cheat', note: '成绩是假的，但名单公示那天你还是紧张了一整天。' }
    ]
  },
  {
    id: 'cal_library_seat', stage: [1, 2, 3, 4, 5, 6, 7], weight: 7, tags: ['monthly', 'study', 'money'],
    title: '图书馆占座',
    text: '期末周前，图书馆六点半就排起长队。有人用书占座，有人五点就来。你站在门口，手里拎着电脑和一杯豆浆，考虑要不要去付费自习室。',
    choices: [
      { t: '早起排队，抢靠窗的位置', e: { study: 6, body: -3, mind: 2 }, f: 'library_early', note: '你抢到了位置，阳光落在书上，一上午效率很高。' },
      { t: '去付费自习室，花钱买安静', e: { study: 5, mind: 2 }, money: -150, f: 'library_paid', note: '自习室有插座和咖啡，你第一次觉得花钱买环境也值。' },
      { t: '回宿舍学，吵就戴耳机', e: { study: 2, mind: -1 }, f: 'library_dorm', note: '宿舍里键盘声和笑声不断，你学会了在噪音里专注。' }
    ]
  },
  {
    id: 'cal_lost_card', stage: [1, 2, 3, 4], weight: 7, tags: ['monthly', 'money', 'life'],
    title: '校园卡丢了',
    text: '中午打完饭，你摸遍口袋也没找到校园卡。卡里还有两百多，补办要 30 元工本费，还得先去挂失。食堂阿姨说：「先吃，卡的事下午再说。」',
    choices: [
      { t: '先去挂失，再补办', e: { mind: 2, experience: 2 }, money: -30, f: 'card_reissue', note: '补办窗口排了半小时，新卡拿到手时你松了口气。' },
      { t: '在群里问，等好心人捡到', e: { social: 2, anxiety: 3 }, f: 'card_wait', note: '晚上有人加你，说在操场捡到了卡。你买了杯奶茶感谢。' },
      { t: '先借室友的卡用两天', e: { social: 2, mind: -1 }, f: 'card_borrow', note: '室友把卡塞给你，说「别弄丢了就行」。' }
    ]
  },
  {
    id: 'cal_volunteer_month', stage: [1, 2, 3, 4, 5, 6], weight: 7, tags: ['monthly', 'social', 'experience'],
    title: '志愿活动',
    text: '学院群发了志愿活动招募：海边净滩、社区支教、马拉松补给。报名能加志愿时长，也能认识别的学院的人。周末原本打算补觉。',
    choices: [
      { t: '报名净滩，去海边捡垃圾', e: { experience: 3, social: 2 }, money: -30, vol: 4, f: 'volunteer_beach', note: '你们捡了十几袋垃圾，海风把志愿者的旗子吹得猎猎响。' },
      { t: '去社区给孩子辅导作业', e: { experience: 3, social: 2 }, money: -60, vol: 4, f: 'volunteer_teach', note: '一个小女孩把你讲的笑话记在了本子上。' },
      { t: '周末补觉，志愿时长以后再说', e: { body: 4, mind: 2 }, money: -30, f: 'volunteer_skip', note: '你睡到中午，醒来时群里已经在发活动照片了。' }
    ]
  },
  {
    id: 'cal_intern_apply', stage: [3, 4, 5], weight: 9, tags: ['monthly', 'work', 'money'],
    title: '投一份实习',
    text: '招聘网站上，青岛本地实习和大厂远程实习同时开着。前者通勤一小时，后者要求每周至少四天。你看了看课表，又看了看银行卡余额。',
    choices: [
      { t: '投本地实习，先积累经验', e: { skill: 3, experience: 3, body: -2 }, money: 800, f: 'intern_local_month', note: '你开始了学校、公司两头跑的日子，地铁上补觉成了常态。' },
      { t: '冲大厂远程，赌一个履历', e: { skill: 5, study: -2, anxiety: 4 }, money: 1500, f: 'intern_remote_month', note: '你白天上课，晚上开会，凌晨改文档。' },
      { t: '这学期先不实习，把绩点稳住', e: { study: 5, mind: 2 }, money: -60, f: 'intern_wait', note: '你把简历存进草稿箱，决定等寒暑假再说。' }
    ]
  },
  {
    id: 'cal_job_hunt', stage: [7, 8], weight: 16, req: { route: ['job'] }, tags: ['monthly', 'work', 'money'],
    title: '秋招 / 春招',
    text: '招聘会挤满了穿正装的人，手里都拿着打印好的简历。你投了三家：一家大厂、一家青岛本地企业、一家准备考公的岗位。HR 说：「回去等通知。」',
    choices: [
      { t: '海投大厂，先把选择权拿到手', e: { skill: 5, anxiety: 4, social: 2 }, money: 0, f: 'job_bigco', interview: true, note: '你面了五轮，最后拿到一个还不错的 offer。' },
      { t: '签青岛本地企业，离家近一点', e: { mind: 4, social: 2, study: -1 }, money: 1200, f: 'job_local', interview: true, note: '公司离学校不远，你签完三方，给家里打了电话。' },
      { t: '放弃秋招，专心考公 / 考研', e: { study: 6, anxiety: 3 }, f: 'job_giveup', note: '你把西装收回衣柜，重新坐回了自习室。' }
    ]
  },
  {
    id: 'cal_winter_exam', stage: [5, 6, 7], month: [3], random: false, weight: 14, req: { term: 'fall', route: ['kaoyan_self', 'kaoyan_out'] }, tags: ['monthly', 'study', 'money'],
    title: '考研冲刺班',
    text: '考研进入冲刺期，机构在食堂门口发传单：「最后 30 天，押题班 1980。」室友已经报了，说「花钱买个安心」。你翻了翻自己的复习进度，还差一截。',
    choices: [
      { t: '报押题班，最后冲一把', e: { study: 6, anxiety: -2, mind: 2 }, needMoney: 1980, money: -1980, f: 'kaoyan_class', note: '课堂上人挤人，你记了满满一本，心里确实踏实了一点。' },
      { t: '自己按计划复习，不花这个钱', e: { study: 5, mind: 2, anxiety: 2 }, f: 'kaoyan_self_study', note: '你按自己的节奏把真题又刷了一遍。' },
      { t: '压力太大，先休息两天', e: { mind: 2, anxiety: -5, study: -3 }, f: 'kaoyan_rest', note: '你睡了两天好觉，醒来后反而更能坐得住了。' }
    ]
  },
  {
    id: 'cal_graduation_gala', stage: [8, 10], month: [4], random: false, weight: 30, tags: ['monthly', 'social', 'calendar', 'gala'],
    title: '毕业晚会',
    text: '毕业晚会在剧院彩排。有人要唱《凤凰花开的路口》，有人准备了一段四年混剪，还有人在后台补妆。主持人问：「还有谁想上台说两句？」',
    choices: [
      { t: '上台讲一段四年的故事', e: { social: 3, mind: 3, anxiety: 3 }, f: 'grad_gala_speech', note: '你讲到军训和食堂时台下笑了，讲到搬校区时又安静了。' },
      { t: '去后台做视频和场务', e: { skill: 3, social: 2 }, money: -30, f: 'grad_gala_crew', note: '你盯着切换台，把每个学院的节目都接得稳稳的。' },
      { t: '坐在台下，安静看完', e: { mind: 2, social: 2, study: -1 }, f: 'grad_gala_watch', note: '最后一个节目结束时，你跟着全场一起鼓掌，鼓了很久。' }
    ]
  },
  {
    id: 'cal_graduation_photo', stage: [8, 10], month: [3], random: false, weight: 26, tags: ['monthly', 'social', 'calendar'],
    title: '毕业照',
    text: '摄影师在图书馆门口架好机器，班里的人陆续到齐。有人穿了正装，有人还穿着拖鞋。摄影师喊：「看镜头，笑一笑！」你忽然发现，很多人是最后一次这样站在一起。拍完集体照，还有半天时间——你想叫谁来，把这一天过完整？',
    choices: [
      { t: '把爸妈、室友和几个朋友都叫来', e: { social: 6, mind: 5, experience: 3 }, money: -200, family: 8, gradPhoto: 'all', f: 'photo_roommates', note: '你给家里打了电话，又在群里发了定位。那天图书馆门口很热闹，有人帮你整理学士帽，有人举着手机拍了很久。' },
      { t: '和室友、朋友拍完，晚上吃散伙饭', e: { social: 5, mind: 5, body: -1 }, money: -120, gradPhoto: 'friends', f: 'grad_photo_friends', note: '你们把学士帽扔向天空，照片糊了，但每个人都笑得很真。晚上那顿饭吃到很晚，谁也没先走。' },
      { t: '爸妈来不了，自己拍完就回宿舍', e: { mind: -2, social: -2, experience: 1 }, gradPhoto: 'alone', f: 'grad_photo_alone', note: '你拍完集体照，站在人群外面看了一会儿。照片可以补拍，有些人以后却很难再见。' }
    ]
  },
  {
    id: 'cal_license_credit', stage: [7], month: [3], random: false, weight: 40, tags: ['monthly', 'calendar', 'license'],
    req: { flag: 'license_done' },
    title: '驾照创新学分',
    text: '学院通知：大四可以申报创新学分，驾驶证也在认定范围内。你翻出驾校的成绩单和驾驶证照片，想起那些在训练场晒到脱皮的下午。',
    choices: [
      { t: '提交材料，把驾照换成学分', e: { experience: 4, mind: 2, research: 2, study: -1 }, f: 'license_credit', note: '材料审核通过，你的创新学分栏里多了一行。' },
      { t: '帮同学一起整理材料', e: { social: 2, experience: 3, mind: -1 }, f: 'license_credit_help', note: '你拉了个小群，把流程写成文档，帮三个人交上了材料。' },
      { t: '觉得麻烦，先不申报', e: { mind: 1, anxiety: -1, experience: -1 }, f: 'license_credit_skip', note: '你把通知划走，想着「以后再说」，然后又忙起了毕业论文。答辩前整理材料时，你才发现创新学分那一栏还空着。' }
    ]
  },
  {
    id: 'cal_license_miss', stage: [7], month: [3], random: false, weight: 10, tags: ['monthly', 'calendar', 'license'],
    req: { notFlag: 'license_done' },
    title: '创新学分认定',
    text: '学院通知大四申报创新学分。你翻遍材料：竞赛、论文、志愿时长、驾驶证……驾驶证那栏空着，你想起大一寒假说「下次一定去考」。',
    choices: [
      { t: '用竞赛 / 志愿材料顶上', e: { experience: 3, mind: 2, anxiety: 1 }, f: 'credit_other', note: '你把能交的材料都交了上去，勉强凑够。' },
      { t: '现在报名也来不及了，先忙毕业', e: { study: 2, anxiety: 4, mind: -2 }, f: 'credit_miss', note: '你关掉通知，把精力放回毕业设计，心里知道少了一项。' },
      { t: '去问辅导员还有没有补报机会', e: { social: 2, experience: 2 }, money: -30, f: 'credit_ask', note: '辅导员说可以走其他认定，你赶紧把材料补上。' }
    ]
  },
  {
    id: 'cal_freshman_help', stage: [2, 3], month: [1], weight: 12, req: { term: 'fall' }, tags: ['monthly', 'social', 'experience'],
    title: '迎新志愿者',
    text: '新生报到那天，校门口全是行李箱和举牌的志愿者。你想起自己大一报到时，也是被一个学长带着走完流程的。学院群里还在招人。',
    choices: [
      { t: '报名接新生，带他们走流程', e: { social: 3, experience: 3, body: -3 }, f: 'freshman_helper', note: '你一天走了两万步，被好几个新生叫「学长」。' },
      { t: '去社团摊位帮忙招新', e: { social: 2, skill: 2 }, money: -45, f: 'freshman_club', note: '你把社团的宣传单发完了一整摞，嗓子也哑了。' },
      { t: '路过看看，不报名', e: { mind: 2 }, f: 'freshman_skip', note: '你站在树荫下看了一会儿，觉得时间过得真快。' }
    ]
  },
  {
    id: 'cal_military', stage: [1], month: [1, 2], random: false, weight: 40, tags: ['monthly', 'body', 'calendar'],
    req: { notIntake: [2022] },
    title: '军训',
    text: '九月的操场被晒得发白，军训要持续三周。教官的口令一遍遍砸下来：「抬头，收腹，脚跟并拢。」站军姿二十分钟，汗顺着帽檐往下滴。晚上拉歌，隔壁连唱《强军战歌》，你们连不服气地吼回去。',
    choices: [
      { t: '认真站好每一班岗', e: { body: -4, mind: 2, social: 2 }, comp: 2, f: 'military_hard', note: '汇演那天你们连拿了名次，教官第一次笑了。' },
      { t: '能偷懒就偷懒，保住小命', e: { body: 1, mind: 1, anxiety: 3, social: -1 }, f: 'military_slack', note: '你学会了在帽檐下闭眼，也学会了躲教官的视线。' },
      { t: '去后勤组，搬水拍照', e: { social: 2, skill: 2, body: -2 }, comp: 1, f: 'military_logistics', note: '你拍的照片被学院公众号选中，军训成了你的第一个作品。' }
    ]
  },
  {
    id: 'cal_cet4', stage: [1, 2, 3, 4], weight: 14, tags: ['monthly', 'study', 'money'],
    title: '四六级报名',
    text: '四六级报名通知下来，宿舍里有人已经刷完两遍真题，有人连耳机都还没买。报名费不贵，但一次不过就要再等半年。你翻了翻单词书，发现还停在 abandon。',
    choices: [
      { t: '每天背单词，认真准备', e: { study: 5, mind: 2, body: -2 }, money: -50, f: 'cet4_prep', note: '你考了 520 分，查分那天在宿舍叫出了声。' },
      { t: '裸考试试水，反正还有下次', e: { study: 2, experience: 2, anxiety: 3 }, money: -50, f: 'cet4_try', note: '你差了 20 分，决定下次一定好好准备。' },
      { t: '这次不报，先把专业课顾好', e: { study: 3, mind: 2 }, f: 'cet4_skip', note: '你把报名页面关掉，继续写专业课作业。' }
    ]
  },
  {
    id: 'cal_party_apply', stage: [2, 3, 4], weight: 10, tags: ['monthly', 'social', 'study'],
    title: '入党申请',
    text: '辅导员在群里发通知：新一批入党积极分子开始报名。要写申请书、上党课、参加志愿服务，还要成绩达标。室友说：「早点交，后面名额紧。」',
    choices: [
      { t: '认真写申请书，按流程走', e: { study: 2, social: 2 }, money: -45, f: 'party_apply', note: '你上了第一堂党课，笔记写得很工整。' },
      { t: '先观望，等下次再说', e: { mind: 2, anxiety: -1, experience: -1 }, f: 'party_wait', note: '你把通知收藏了，决定先把这学期过完。下学期再看到报名通知时，名额已经少了一半。' },
      { t: '帮同学改申请书，一起交', e: { social: 2, skill: 2 }, money: -45, f: 'party_help', note: '你帮三个人改了格式，大家请你喝了奶茶。' }
    ]
  },
  {
    id: 'cal_dorm_conflict', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 10, tags: ['monthly', 'social', 'mind'],
    title: '宿舍矛盾',
    text: '宿舍的垃圾桶又满了，有人把外卖盒堆在桌上，有人凌晨还在打电话。你忍了几天，终于在某个早上说了一句重话。空气一下子安静下来。',
    choices: [
      { t: '坐下来把规则说清楚', e: { social: 2, mind: 2, anxiety: 2 }, f: 'dorm_rule', note: '你们排了值日表，也约好十二点后戴耳机。' },
      { t: '算了，自己多收拾一点', e: { mind: -3, social: 1, anxiety: -1 }, f: 'dorm_tolerate', note: '你把垃圾拎下楼，心里的账又记了一笔。' },
      { t: '找辅导员申请换宿舍', e: { mind: 2, social: -3 }, f: 'dorm_move', note: '新宿舍很安静，但你和原来的室友渐渐少了联系。' }
    ]
  },
  {
    id: 'cal_exchange', stage: [3, 4], weight: 8, tags: ['monthly', 'study', 'experience'],
    title: '交换生名额',
    text: '学院公告栏贴出交换生项目：去外地高校交换一学期，学费互免，生活费和路费自理。名额不多，绩点和面试都要看。你站在公告栏前，想了很久。',
    choices: [
      { t: '报名，去另一个城市看看', e: { experience: 6, study: 5, anxiety: 3 }, needMoney: 1500, money: -1500, f: 'exchange_out', note: '你在新学校迷了三次路，也认识了几个完全不同的人。' },
      { t: '留在本校，把绩点和项目稳住', e: { study: 5, skill: 2 }, money: -30, f: 'exchange_stay', note: '你把时间投进了实验室，进度比同组快了一截。' },
      { t: '先问家里意见，再做决定', e: { social: 2, mind: 2, study: -1 }, f: 'exchange_ask', note: '爸妈说「你自己想清楚」，你反而更犹豫了。' }
    ]
  },
  {
    id: 'cal_rent_intern', stage: [5, 6], weight: 9, tags: ['monthly', 'work', 'money'],
    title: '实习租房',
    text: '实习通勤要一个半小时，公司在市南，学校在崂山。同事建议你在公司附近租房，单间每月 1800，押一付三。你算了算工资和存款。',
    choices: [
      { t: '租房，把通勤时间省下来', e: { skill: 3, mind: 2 }, needMoney: 5400, money: -5400, f: 'rent_intern', note: '你有了自己的小房间，也第一次知道水电燃气有多贵。' },
      { t: '继续通勤，在地铁上补觉', e: { body: -2, mind: -1, experience: 2 }, money: 0, f: 'commute_intern', note: '你成了地铁早高峰的一部分，耳机里全是网课。' },
      { t: '和同学合租，分摊房租', e: { social: 2, mind: 2 }, needMoney: 2700, money: -2700, f: 'rent_share', note: '你们约好轮流做饭，最后变成了轮流点外卖。' }
    ]
  },
  {
    id: 'cal_graduation_trip', stage: [8, 10], weight: 10, tags: ['monthly', 'tourism', 'money'],
    title: '毕业旅行',
    text: '论文答辩结束，宿舍群里开始讨论毕业旅行。有人想去云南，有人想再去一次海边。你打开相册，发现四年里竟然没有一张全宿舍的合影。',
    choices: [
      { t: '去云南，趁年轻走远一点', e: { experience: 10, social: 6, mind: 6, body: -3 }, needMoney: 2500, money: -2500, f: 'grad_trip_yunnan', note: '你们在洱海边骑车，晚上在民宿打牌到半夜。' },
      { t: '去青岛海边，再走一次来时的路', e: { experience: 6, social: 5, mind: 6 }, money: -400, f: 'grad_trip_qingdao', note: '你们沿着海边走回学校，把四年的路又走了一遍。' },
      { t: '不去了，把钱留着找工作', e: { mind: 2, anxiety: 2 }, f: 'grad_trip_skip', note: '你留在宿舍改简历，听见楼下有人拖着行李箱离开。' }
    ]
  },
  {
    id: 'cal_sick', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 8, tags: ['monthly', 'body', 'money'],
    title: '发烧了',
    text: '半夜被冻醒，量了体温 38.7。校医院夜里只有急诊，室友说明天再去也行。你躺在床上，觉得天花板在转。',
    choices: [
      { t: '去校医院挂急诊', e: { body: 3, mind: 2 }, money: -180, f: 'sick_hospital', note: '医生说是病毒性感冒，开了药，让你多喝水。' },
      { t: '喝热水硬扛一晚，明天再说', e: { body: -4, anxiety: -1 }, f: 'sick_endure', note: '你灌了两杯热水，裹紧被子，至少今晚不用折腾——但烧到了天亮。' },
      { t: '叫室友陪你去，顺便请他吃饭', e: { social: 2, mind: 2 }, money: -120, f: 'sick_friend', note: '室友陪你排了两个小时队，回宿舍时天已经亮了。' }
    ]
  },
  {
    id: 'cal_broke', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 30, tags: ['monthly', 'money', 'life'],
    req: { moneyMax: 500 },
    title: '月底见底',
    text: '距离下个月生活费到账还有六天，余额只剩不到五百。食堂的荤菜窗口突然变得很贵，室友在群里问要不要一起点外卖，你看了看价格，把手机扣在桌上。',
    choices: [
      { t: '连吃几天素菜 + 泡面，硬扛过去', e: { body: -3, experience: 1, anxiety: 2 }, money: 0, f: 'broke_endure', note: '你算着卡里的钱过完了最后几天，也摸清了食堂最顶饱的窗口。' },
      { t: '跟室友借 300，下月还', e: { social: -2, anxiety: 3, mind: 2 }, money: 300, f: 'broke_borrow', note: '室友很爽快地转了钱，你却在备忘录里把还款日期标了三遍。' },
      { t: '去快递站干两天夜班', e: { body: -4, experience: 2, skill: 1 }, money: 260, f: 'broke_parttime', note: '你在快递站搬到凌晨一点，回宿舍时手都在抖，但余额终于没那么难看了。' }
    ]
  },
  {
    id: 'cal_food_health', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 9, tags: ['monthly', 'food', 'body', 'money'],
    title: '胃疼的深夜',
    text: '这个月外卖点得有点多。连续几天重油重辣之后，你半夜被胃疼醒，室友翻出抽屉里的胃药，说：「你最近是不是没怎么吃青菜？」',
    choices: [
      { t: '去校医院看看，顺便调整饮食', e: { body: 3, mind: 2 }, money: -120, f: 'food_doctor', note: '医生说没大问题，让你规律吃饭。你开始认真看食堂的素菜窗口。' },
      { t: '吃室友的胃药扛过去，继续赶作业', e: { body: -4, anxiety: 3, study: 2 }, f: 'food_endure', note: '胃疼断断续续了一周，你终于把外卖软件卸了又装。' },
      { t: '拉着室友去食堂，点一桌青菜', e: { body: 3, social: 2 }, money: -60, f: 'food_green', note: '你们边吃边吐槽食堂，最后把一盘清炒时蔬吃得很干净。' }
    ]
  },
  {
    id: 'cal_save_goal', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 8, tags: ['monthly', 'money', 'life'],
    title: '攒钱目标',
    text: '你给自己定了个攒钱目标：一台新电脑、一次旅行，或者毕业时给爸妈买点东西。这个月的生活费刚够花，存钱意味着要在某些地方省一点。',
    choices: [
      { t: '把目标写在便签上，每月先存 300', e: { mind: 2, anxiety: -2, body: -1 }, money: 0, f: 'save_goal', note: '你在手机银行里开了个“毕业基金”，把这个月的结余单独存起来，看着数字一点点涨，心里很稳。' },
      { t: '该花就花，青春只有一次', e: { mind: 2, social: 2, study: -1 }, money: 0, f: 'spend_now', note: '你和朋友去看了场演出，回来后觉得这个月没白过。' },
      { t: '找个周末兼职，把目标补上', e: { body: -3, experience: 2, skill: 2 }, money: 420, f: 'save_parttime', note: '你用两个周末换回一笔钱，存进去的时候有点小骄傲。' }
    ]
  },
  {
    id: 'vol_community', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 18, repeatable: true, tags: ['monthly', 'volunteer', 'social', 'comp'],
    title: '志愿服务',
    text: '学院青协在群里招志愿者：周末去敬老院陪老人聊天，或者去社区给小孩辅导作业。一次四小时，能盖志愿章，综测也能加分。你看了看周末的安排，犹豫了一下。',
    choices: [
      { t: '去敬老院，陪老人聊一下午', e: { social: 2, mind: 2, body: -2, anxiety: -2 }, vol: 4, comp: 1, f: 'vol_elder', note: '一位奶奶拉着你讲了她年轻时的事，临走还塞给你两个橘子。' },
      { t: '去社区辅导小孩作业', e: { study: 2, social: 2, body: -2 }, vol: 4, comp: 1, f: 'vol_kids', note: '小孩把“已经”写成“己经”，你教了三遍，他终于在作业本上改对了。' },
      { t: '周末想休息，下次再去', e: { mind: 2, body: 3 }, money: -60, f: 'vol_skip', note: '你在宿舍睡到中午，醒来看到群里发的合照，有点羡慕。' }
    ]
  },
  {
    id: 'vol_marathon', stage: [2, 3, 4, 5, 6, 7, 8], weight: 10, repeatable: true, tags: ['monthly', 'volunteer', 'experience', 'comp'],
    title: '马拉松志愿者',
    text: '青岛马拉松招赛会志愿者，凌晨四点集合，负责给选手递水和引导。一天下来很累，但志愿时长按 8 小时算，还能近距离看一次比赛。',
    choices: [
      { t: '报名，凌晨四点起床', e: { body: -5, experience: 3, social: 2 }, vol: 8, comp: 2, money: 80, f: 'vol_marathon_go', note: '你递出去几百杯水，最后自己也跟着人群喊起了加油。' },
      { t: '只报半天，下午回宿舍补觉', e: { body: -2, experience: 2 }, vol: 4, comp: 1, money: 40, f: 'vol_marathon_half', note: '你站了一上午，回宿舍睡了整整一下午。' },
      { t: '太累了，不去了', e: { mind: 2, body: 3, anxiety: 1 }, f: 'vol_marathon_skip', note: '你在被窝里听见室友出门的动静，翻了个身继续睡。' }
    ]
  },
  {
    id: 'tutor_job', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 12, repeatable: true, tags: ['monthly', 'work', 'money', 'study'],
    title: '家教的活',
    text: '学长介绍了一个家教：给初二学生补数学，一次两小时 150 元，地点在李村，来回地铁一个半小时。机构那边也缺人，80 元一小时，但要求固定排班。你算了算时间和路费。',
    choices: [
      { t: '接私人家教，一周两次', e: { study: 2, experience: 3, body: -3, anxiety: 1 }, money: 600, quiz: 'tutor', f: 'tutor_private', note: '你第一次靠自己的知识挣钱，学生妈妈还给你装了一袋水果。' },
      { t: '去机构，排班稳定', e: { skill: 3, experience: 2, body: -4 }, money: 700, quiz: 'tutor', f: 'tutor_agency', note: '机构帮你排满了周末，你连着讲了四节课，嗓子哑了。' },
      { t: '这学期先顾成绩，不接了', e: { study: 5, mind: 2 }, money: -45, f: 'tutor_decline', note: '你把学长的消息置顶了，决定等考完试再说。' }
    ]
  },
  {
    id: 'work_study', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 10, repeatable: true, tags: ['monthly', 'work', 'money', 'comp'],
    title: '勤工助学',
    text: '学校勤工助学岗位招人：图书馆整理书架 18 元/时，学院办公室助管 18 元/时，每周不超过 8 小时。钱不算多，但离宿舍近，还能认识老师。',
    choices: [
      { t: '去图书馆，每周六个小时', e: { study: 2, mind: 2, body: -2 }, money: 430, f: 'work_library', note: '你推着书车穿过一排排书架，偶尔能翻到几本有意思的旧书。' },
      { t: '去学院办公室，帮老师跑腿', e: { social: 2, skill: 2, body: -2 }, comp: 1, money: 360, f: 'work_office', note: '你学会了盖章、排版和接电话，老师说你比上一届靠谱。' },
      { t: '不申请了，把时间留给自己', e: { mind: 2, study: 2 }, money: -45, f: 'work_skip', note: '你把申请表放回抽屉，决定这个学期先把绩点稳住。' }
    ]
  },
  {
    id: 'life_weekend', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 16, repeatable: true, tags: ['monthly', 'life', 'mind', 'study'],
    title: '周末怎么过',
    text: '周六早上，宿舍里三个人各自抱着手机。窗外天气很好，图书馆占座群已经开始排队，台东的夜市也在群里被提起。这个周末没有课，也没有人替你安排。',
    choices: [
      { t: '去图书馆，把落下的课补上', e: { study: 5, body: -2 }, money: -45, f: 'weekend_library', note: '你在图书馆坐到闭馆，出来时天已经黑了，但心里踏实。' },
      { t: '去海边走走，什么都不想', e: { mind: 3, body: 3, anxiety: -4 }, money: -30, f: 'weekend_sea', note: '你在栈桥边坐了很久，海风把脑子里的杂音吹散了一些。' },
      { t: '和室友去台东夜市', e: { social: 2, mind: 2, body: -1 }, money: -90, f: 'weekend_taidong', note: '你们吃了烤鱿鱼和锅贴，回程地铁上还在讨论下一顿吃什么。' },
      { t: '在宿舍躺平，打一天游戏', e: { mind: 2, body: 3, study: -2, anxiety: -2 }, f: 'weekend_dorm', note: '你睡到中午，打了半天游戏，晚上又有点后悔。' }
    ]
  },
  {
    id: 'comp_activity', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 10, tags: ['monthly', 'comp', 'study', 'social'],
    title: '综测加分',
    text: '班群转发了本学期综测加分细则：学科竞赛、学生会任职、文体比赛、志愿服务都能加分。有人已经报了数学建模，有人准备竞选部长。你翻了翻自己的加分项，发现还空着几栏。',
    choices: [
      { t: '报数学建模，冲一次竞赛', e: { study: 5, skill: 2, body: -4, anxiety: 2 }, comp: 3, f: 'comp_contest', note: '你和队友在机房熬了两个通宵，最后交上去的论文有四十多页。' },
      { t: '去学生会，做点学生工作', e: { social: 2, skill: 2, body: -2 }, comp: 2, f: 'comp_union', note: '你负责的活动海报贴满了教学楼，虽然没几个人认真看。' },
      { t: '报个文体比赛，轻松加分', e: { social: 2, body: 3, study: -1 }, comp: 1, f: 'comp_sports', note: '你参加了学院羽毛球赛，第一轮就输了，但加到了分。' },
      { t: '不折腾了，成绩才是硬道理', e: { study: 2, mind: 2 }, money: -30, f: 'comp_skip', note: '你把加分细则关掉，继续做专业课的习题。' }
    ]
  },
  {
    id: 'life_money_save', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 9, repeatable: true, tags: ['monthly', 'money', 'life'],
    title: '省钱日常',
    text: '月底对账时，你发现这个月花得比预想多：奶茶、外卖、几次临时聚餐。室友分享了他的省钱办法：食堂特价窗口、二手书群、自己煮面。你决定试试。',
    choices: [
      { t: '开始记账，每笔都记下来', e: { mind: 2, anxiety: -2, skill: 1, study: -1 }, money: 0, f: 'save_track', note: '你记了半个月，发现自己光奶茶就花了 180 元。' },
      { t: '买二手教材，能省一点是一点', e: { study: 2, mind: 2, body: -1 }, money: 120, f: 'save_usedbook', note: '你在二手群淘到一本几乎全新的专业书，扉页还留着学长的笔记。' },
      { t: '该省省该花花，奶茶还是要喝', e: { mind: 2, social: 2 }, money: -18, f: 'save_tea', note: '你点了杯少糖奶茶，觉得生活还是需要一点甜。' }
    ]
  },
  {
    id: 'dorm_raid', stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], random: false, weight: 0, repeatable: true, tags: ['monthly', 'dorm', 'risk'],
    title: '查寝：衣柜里的锅',
    text: '宿管阿姨和辅导员突然敲门，说是例行检查大功率电器。你衣柜最里面还压着那个小电锅，插头没来得及收。走廊里已经有人被登记了房号。',
    choices: [
      { t: '主动认错，写份检查', e: { mind: -1, anxiety: 1 }, comp: -2, money: -50, cookConfiscate: true, f: 'dorm_raid_apologize', note: '你写了检查，锅被收走，阿姨说毕业再领。辅导员在班群里提醒了一句。' },
      { t: '藏进柜子，说是室友的', e: { anxiety: 3, mind: -2, social: -2 }, comp: -4, f: 'dorm_raid_hide', note: '阿姨翻了两下没找到，但室友看你的眼神有点复杂。锅保住了，宿舍气氛没保住。' },
      { t: '找辅导员求情，保证不再用', e: { social: 2, mind: 1 }, comp: -1, money: -100, cookConfiscate: true, f: 'dorm_raid_plead', note: '辅导员念在初犯，只让你写检查、把锅交上去，没通报。' }
    ]
  },
  {
    id: 'cal_mooncake', stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], month: [1], random: true, repeatable: true, weight: 8, req: { term: 'fall' }, tags: ['monthly', 'calendar', 'food', 'social'],
    title: '中秋月饼',
    text: '学院发中秋月饼，班委在群里喊人去宿舍楼下领。两盒月饼堆在推车上，还要按宿舍分发。有人问能不能代领，有人说自己减肥不吃了。',
    choices: [
      { t: '帮班委搬月饼、挨个宿舍发', e: { body: -2, social: 2, mind: 2 }, comp: 1, f: 'mooncake_help', note: '你搬了两趟，手里多了一盒豆沙月饼，班委说下次评优记得提你。' },
      { t: '去领自己的，和同学聊会儿', e: { social: 2, mind: 2, anxiety: 1 }, f: 'mooncake_own', note: '你领了月饼，在楼下和同学分着吃了一个。' },
      { t: '让室友代领，自己在宿舍学习', e: { study: 2, social: -1 }, f: 'mooncake_skip', note: '室友把月饼放你桌上，你抬头说了句谢谢，又低头写作业。' },
      { t: '把多的月饼分给隔壁宿舍', e: { social: 2, mind: 2, study: -1 }, f: 'mooncake_gift', note: '隔壁宿舍的人愣了一下，说这是他们在青大收到的第一份中秋礼物。' }
    ]
  },
  {
    id: 'cal_zongzi', stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], month: [4], random: false, repeatable: true, weight: 8, req: { term: 'spring' }, tags: ['monthly', 'calendar', 'food', 'social'],
    title: '端午怎么过',
    text: '端午三天假，学校发粽子券，班委统计人数、去后勤领券再分发。宿舍群里有人抢回家的票，有人计划去老城区转转。食堂窗口前排起了队，有人说甜粽才是正统，有人说肉粽才配叫粽子。',
    choices: [
      { t: '回家过端午，吃妈妈包的粽子', e: { mind: 5, body: 2, social: 2, study: -1 }, money: -80, homeTrip: true, f: 'zongzi_home', note: '你到家时粽叶还在锅里冒着热气。妈妈说外面的粽子哪有家里的实在。' },
      { t: '留在青岛，去老城区逛逛', e: { mind: 4, experience: 3, body: -1 }, travelPicker: true, f: 'zongzi_travel', note: '你沿着老城区的坡路慢慢走，买了两个粽子，坐在路边看游客拍照。' },
      { t: '帮班委领券、发券', e: { social: 2, study: -1 }, comp: 1, f: 'zongzi_help', note: '你抱着一摞券跑了两栋楼，最后自己那份差点忘了领。' },
      { t: '领了券，和室友去食堂换粽子', e: { social: 2, mind: 2, study: -1 }, f: 'zongzi_eat', note: '你们甜咸各买了一个，互相尝了一口，谁也没说服谁。' },
      { t: '把券送给没回家的同学', e: { social: 2, mind: 2, study: -1 }, f: 'zongzi_gift', note: '同学说下次请你吃饭，你说不用，记得把粽叶扔对垃圾桶就行。' }
    ]
  },
  {
    id: 'now_scooter_launch', stage: [2, 4], month: [3], weight: 30, random: false, req: { intake: [2022, 2023], sinceDate: [2024, 2], beforeDate: [2024, 9] }, tags: ['monthly', 'now', 'money', 'body'],
    title: '校易行来了',
    text: '2024 年 2 月 26 日，校易行共享电动车正式进入浮山校区。宿舍楼下多了一排绿色的车，扫码就能骑。从宿舍到教学楼要爬一个大坡，走路十五分钟，骑车五分钟。运营方在食堂门口摆摊，学期卡 60 元，单次 1.5 元。',
    choices: [
      { t: '办一张学期卡，坡上见', e: { body: 3, mind: 2, anxiety: -2 }, money: -60, f: 'scooter_pass', note: '你第一次骑车冲上坡，风吹得外套鼓起来，20 分钟的路变成 5 分钟。' },
      { t: '先单次骑，看看值不值', e: { body: 1, mind: 1 }, money: -2, f: 'scooter_try', note: '你只扫了一次，发现停车点离教学楼还有一段路，但确实省力。' },
      { t: '继续走路，顺便锻炼', e: { body: 3, mind: 1 }, money: -45, f: 'scooter_walk', note: '你每天爬坡上课，一个学期下来，体测八百米轻松了不少。' }
    ]
  },
  {
    id: 'now_scooter', stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], month: [1, 2], weight: 10, repeatable: true, req: { calendarYear: [2024, 2025, 2026], sinceDate: [2024, 9] }, tags: ['monthly', 'money', 'body'],
    title: '校易行月卡',
    text: '入秋后，校易行的绿色电动车已经铺满浮山校区。月卡 20 元，学期卡 60 元，单次 1.5 元。早上八点的坡上全是骑车的人，也有人抱怨乱停乱放被保卫处拖走。你算了算这个月的路费和体力。',
    choices: [
      { t: '买张月卡，把坡交给电动车', e: { body: 3, mind: 2, anxiety: -1 }, money: -20, f: 'scooter_month', note: '你买了月卡，早八终于能多睡十分钟，代价是月底少了 20 元。' },
      { t: '需要时单次骑，不办卡', e: { body: 1, experience: 1 }, money: -3, f: 'scooter_single', note: '你只在快迟到时扫一辆，平时还是走路。' },
      { t: '不骑了，走路当锻炼', e: { body: 3, mind: 1, study: -1 }, money: 0, f: 'scooter_walk', note: '你把月卡的钱省下来，每天爬坡，体测成绩反而好看了。代价是早八要提前二十分钟出门，迟到两次之后，你学会了把闹钟往前拨。' }
    ]
  },
  {
    id: 'comp_review', stage: [1, 2, 3, 4, 5, 6, 7, 8], month: [4], weight: 12, repeatable: true, tags: ['monthly', 'comp', 'study'],
    title: '综测评议',
    text: '期末周前，班委在群里发综测材料表：竞赛、志愿、学生工作、文体活动都要附证明。有人连夜翻证书，有人问「献血算不算」，还有人说自己这学期什么都没参加。',
    choices: [
      { t: '认真整理证书和志愿记录', e: { study: 2, mind: -1 }, comp: 3, f: 'comp_review_full', note: '你把证书按时间排好，班委说你的材料最省心，综测也拿满了。' },
      { t: '帮班委核对同学的材料', e: { social: 2, body: -2 }, comp: 2, f: 'comp_review_help', note: '你核对到晚上十点，发现有人把同一张奖状填了两次。' },
      { t: '随便填填，成绩才是硬道理', e: { study: 1, mind: 1, anxiety: 1 }, comp: 0, f: 'comp_review_min', note: '你只填了学业分，活动栏空着。省下的时间看了会儿书，但综测排名公示那天，你发现自己掉出了奖学金圈。' }
    ]
  },
  {
    id: 'cal_textbook', stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], month: [1], random: true, repeatable: true, weight: 30, tags: ['monthly', 'study', 'life', 'calendar'],
    title: '开学第一周：买教材',
    text: '课程表刚定下来，班群就开始统计教材。新书一套 130 元，二手群里学长半价出，电子版在网盘里传得飞快，图书馆也能借到几本。室友翻着购物车说：「高数那种书，买新的也用不了几次。」',
    choices: [
      { t: '买全新教材，笔记从第一页开始', e: { study: 5, mind: 2, anxiety: 1 }, money: -130, f: 'book_new', note: '新书带着油墨味，你在扉页写下名字，决定这学期好好记笔记。' },
      { t: '去二手群淘，扉页还有学长的重点', e: { study: 2, social: 2 }, money: -45, f: 'book_used', note: '你淘到一本画满重点的旧书，学长还在群里说：「那本书帮我考过 85。」' },
      { t: '电子版 + 图书馆借阅，能省则省', e: { study: 1, skill: 2, mind: -1 }, money: 0, f: 'book_digital', note: '你把 PDF 塞进平板，又去图书馆借了两本，书包轻了不少。' },
      { t: '先不买，蹭室友的看', e: { study: -1, social: 1, anxiety: 3 }, money: 0, f: 'book_share', note: '室友没说什么，但每次你借书，他都要先放下手里的事。你开始有点不好意思。' }
    ]
  },
  {
    id: 'cal_final_review', stage: [1, 2, 3, 4, 5, 6, 7, 8], month: [4], weight: 14, repeatable: true, tags: ['monthly', 'study', 'exam', 'life'],
    title: '期末复习资料',
    text: '期末周前，打印店排起了长队。有人抱着学长传下来的「重点」，有人开着二倍速网课，有人在群里问「老师划范围了吗」。你看着桌上没翻几页的书，决定这周怎么过。',
    choices: [
      { t: '打印全套资料，再买杯咖啡', e: { study: 5, mind: -1, body: -1 }, money: -35, f: 'review_print', note: '你把资料按章节排好，咖啡续到第三杯，终于把重点过完一遍。' },
      { t: '找学长要重点，请他吃顿饭', e: { study: 2, social: 2 }, money: -40, f: 'review_senior', note: '学长把当年的笔记发给你，还画了几道「年年考」的题。' },
      { t: '自己整理笔记，慢但扎实', e: { study: 5, body: -3, mind: 1 }, money: 0, f: 'review_self', note: '你花了三个晚上重写笔记，虽然慢，但合上书也能讲出来。' },
      { t: '买份「保过」资料，赌一把', e: { study: 2, anxiety: 5, experience: 1 }, money: -80, f: 'review_gamble', note: '资料封面写着「不过退款」，你翻了两页，发现和课件对不上，但里面确实有几道原题。' }
    ]
  },
  {
    id: 'cal_exam_cheat', stage: [1, 2, 3, 4, 5, 6, 7, 8], month: [4], weight: 28, repeatable: true, req: { notSemester: [[2019, 2]] }, tags: ['monthly', 'exam', 'risk', 'study'],
    title: '考场上递来的小抄',
    text: '期末周最后一科，隔壁宿舍的同学在进考场前塞给你一张缩印小抄：「一起？监考老师在前面看手机。」你摸了摸口袋，又看了看监考老师。',
    choices: [
      { t: '拒绝，自己把重点再过一遍', e: { study: 5, mind: 2, anxiety: -1 }, money: -60, f: 'exam_honest', note: '你把小抄推回去，进考场前在走廊上又翻了一遍笔记。' },
      { t: '带进考场，赌老师不回头', e: { study: -2, anxiety: 8 }, badEnd: 'end_cheat', note: '你把小抄压在试卷下面。监考老师停在你旁边时，你听见自己的心跳。' },
      { t: '帮朋友传答案，讲义气', e: { social: 3, anxiety: 6 }, badEnd: 'end_cheat', note: '你刚把纸条递出去，监考老师的手就按在了桌角。' },
      { t: '举手告诉监考老师', e: { social: -3, study: 2, mind: 2, anxiety: 2 }, f: 'exam_report', note: '老师收走了小抄。朋友没再跟你说话，但你交卷时心里很稳。' }
    ]
  },
  {
    id: 'cal_final_week', stage: [1, 2, 3, 4, 5, 6, 7, 8], month: [4], weight: 18, repeatable: true, tags: ['monthly', 'exam', 'study', 'life'],
    title: '期末周的通宵自习室',
    text: '期末周，图书馆和自习室通宵开放。有人抱着被子占座，有人在走廊背名词解释，有人已经开始收拾行李准备考完就走。你看着还剩三章没看的书。',
    choices: [
      { t: '通宵刷夜，把重点过完', e: { study: 5, body: -4, anxiety: 2 }, f: 'final_allnight', note: '你靠咖啡撑到凌晨四点，第二天考试时手都在抖，但题基本都会。' },
      { t: '按部就班，每天复习两章', e: { study: 5, mind: 2 }, money: -45, f: 'final_steady', note: '你没有熬夜，按计划把书过完，进考场时心里很稳。' },
      { t: '找学长要往年题，押重点', e: { study: 2, social: 2, mind: -1 }, f: 'final_predict', note: '学长给了你一份「年年考」的清单，你发现老师真的很懒。' },
      { t: '考完再说，先和室友吃顿好的', e: { mind: 2, social: 2, study: -3 }, money: -60, f: 'final_treat', note: '你们在烧烤摊坐到很晚，回来时图书馆还亮着灯。' }
    ]
  },
  {
    id: 'cal_skip_class', stage: [1, 2, 3, 4, 5, 6, 7, 8], month: [1, 2, 3], weight: 10, repeatable: true, tags: ['monthly', 'life', 'study', 'risk'],
    title: '早八的雨',
    text: '早八，外面下着雨。群里有人说老师今天点名，有人说「上周也没点」。你躺在床上，闹钟已经响了三遍，室友在门口喊「走不走」。',
    choices: [
      { t: '爬起来，踩点进教室', e: { body: -2, study: 2, mind: -1 }, f: 'attend_class', note: '你湿着裤脚走进教室，老师刚好开始点名。' },
      { t: '继续睡，赌老师不点名', e: { study: -2, mind: 2, anxiety: 2 }, f: 'skipped_class', note: '你睡到自然醒，群里已经有人发了点名名单。' },
      { t: '让室友帮忙答到', e: { social: 2, anxiety: 4 }, f: 'skipped_class', note: '室友帮你应了一声，你却在床上翻来覆去睡不着。' }
    ]
  },
  {
    id: 'cal_roll_call', stage: [1, 2, 3, 4, 5, 6, 7, 8], month: [1, 2, 3, 4], weight: 12, repeatable: true, tags: ['monthly', 'study', 'risk'],
    req: { flag: 'skipped_class' },
    title: '点名名单',
    text: '辅导员在群里发了一张课堂照片，圈出几个空位：「这几位同学下课来办公室。」你的名字在第三个。',
    choices: [
      { t: '主动承认，去办公室解释', e: { study: 1, anxiety: 4, mind: -2 }, removeFlag: 'skipped_class', f: 'attend_own', note: '辅导员没骂你，只让你把落下的笔记补上。' },
      { t: '说那天生病了，补张假条', e: { study: -1, anxiety: 6, mind: 1 }, removeFlag: 'skipped_class', f: 'attendance_warning', note: '假条交上去了，辅导员看了你一眼，没说话。你暂时松了口气。' },
      { t: '不理，继续翘', e: { study: -3, anxiety: 6, mind: 2, experience: 1 }, removeFlag: 'skipped_class', f: 'attendance_warning', note: '你没去办公室。第二天，班群里多了一份考勤通报。你倒是第一次知道通报长什么样。' }
    ]
  },
  {
    id: 'cal_attendance_talk', stage: [1, 2, 3, 4, 5, 6, 7, 8], month: [1, 2, 3, 4], weight: 14, repeatable: true, tags: ['monthly', 'study', 'risk', 'story'],
    req: { flag: 'attendance_warning' },
    title: '辅导员办公室',
    text: '辅导员把你这学期的考勤记录打印出来，红笔圈了三处。「再这样下去，平时分和考试资格都保不住。」他把笔推到你面前，「写个保证吧。」',
    choices: [
      { t: '认真写检讨，保证出勤', e: { study: 2, mind: 2, anxiety: -2, body: -1 }, removeFlag: 'attendance_warning', f: 'attendance_recover', note: '你写了整整两页，最后一周真的全勤。' },
      { t: '找任课老师求情', e: { social: 2, anxiety: 2 }, removeFlag: 'attendance_warning', f: 'attendance_plea', note: '老师说你平时作业还行，给你留了一次机会。' },
      { t: '觉得无所谓，继续逃', e: { study: -4, anxiety: 10, mind: -3 }, badEnd: 'end_dropout', note: '你把保证书揉成一团。学期末，学院发来了学业预警通知。' }
    ]
  }
]

/* ============================================================
   假期事件
   ============================================================ */
export const DETAIL_VACATION_EVENTS = [
  {
    id: 'vac_winter_home', stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], weight: 20, repeatable: true, season: 'winter', order: 8, tags: ['vacation', 'family', 'money'],
    title: '提前十五天抢票',
    text: '离放假还有半个月，辅导员在群里发了校历，春运抢票的闹钟也定了。你爸在电话里说：「别买太晚的，你妈已经开始腌肉了。」你打开 12306，回家的高铁票只剩候补，硬座还有几张。',
    choices: [
      { t: '抢高铁，早点到家', e: { mind: 4, body: 1, study: -1 }, homeTrip: true, homeFareScale: 1, f: 'vac_highspeed', note: '你候补到了票，到家时天还没黑。你妈在小区门口等你，手里还拎着刚买的菜。' },
      { t: '坐硬座，省下的钱给家里买点东西', e: { body: -4, mind: 5, social: 2, study: -1 }, homeTrip: true, homeFareScale: 0.55, f: 'vac_hardseat', note: '你在车上睡睡醒醒，到家时腿麻了，但手里的礼物很沉。你妈说「人回来就行」，还是把礼物拆了很久。' },
      { t: '买晚两天的票，先把实验 / 社团的事收尾', e: { study: 3, social: -1, mind: -1 }, homeTrip: true, homeFareScale: 1, f: 'vac_late_ticket', note: '你晚了三天到家。你妈把留的那份年夜饭菜单又改了一遍，说「回来就好」。' }
    ]
  },
  {
    id: 'vac_new_year', stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], weight: 18, repeatable: true, season: 'winter', order: 18, tags: ['vacation', 'family', 'social'],
    title: '年夜饭',
    text: '到家第三天就是除夕。厨房里油烟机响了一下午，你爸在客厅摆碗筷，你妈嫌他摆得不对。电视里春晚还没开始，亲戚群里已经开始发红包。你刚坐下，二姑就问：「对象呢？」',
    choices: [
      { t: '陪爸妈把年夜饭端上桌，给长辈敬酒', e: { social: 2, mind: 2, body: -2, study: -1 }, f: 'vac_newyear_family', note: '你陪爸妈忙了一下午，饭桌上把能说的都说了，不能说的笑着带过去。你妈给你夹了两次菜。' },
      { t: '饭吃到一半溜出去，和高中同学聚一聚', e: { social: 2, mind: 3, study: -1 }, money: -100, f: 'vac_newyear_friends', note: '你们在奶茶店聊到打烊，发现大家都变了又都没变。回家时你妈把菜给你留在了锅里。' },
      { t: '躲回房间，把考研书 / 论文翻开', e: { study: 5, social: -2, anxiety: 2 }, f: 'vac_newyear_study', note: '窗外的鞭炮声很响，你把耳机音量调大了一点。零点时，你妈敲门叫你出来吃饺子。' }
    ]
  },
  {
    id: 'vac_relatives', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 14, repeatable: true, season: 'winter', order: 26, tags: ['vacation', 'family', 'anxiety'],
    title: '初二走亲戚',
    text: '初二去姥姥家，客厅里坐了两桌人。二姨问你学校是不是 985，三舅问你毕业能不能进体制内，表弟在旁边补了一句「哥/姐你一个月生活费多少」。你妈在厨房喊：「先吃饭，别问了。」',
    choices: [
      { t: '实话实说，把情况讲清楚', e: { mind: 2, social: 2, anxiety: 2, study: -1 }, f: 'vac_relatives_honest', note: '你讲完，桌上安静了两秒，二姨说「挺好挺好」，又给你夹了一块排骨。' },
      { t: '笑着打哈哈，把话题岔开', e: { social: 2, mind: 2, body: -1 }, f: 'vac_relatives_joke', note: '你讲了学校食堂的段子，全桌都笑了。三舅说「这孩子嘴甜」，没再追问。' },
      { t: '低头吃饭，不想解释', e: { mind: -3, anxiety: -1, social: -1 }, f: 'vac_relatives_silent', note: '你把碗里的饭吃完，借口倒水离开了桌子。阳台上很冷，但耳边终于清静了。' }
    ]
  },
  {
    id: 'vac_summer_travel', stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], weight: 14, season: 'summer', tags: ['vacation', 'tourism', 'money'],
    title: '暑假去哪儿',
    text: '暑假有两个月，宿舍群里讨论去哪儿：有人要去成都，有人想环胶东半岛，有人准备留校准备考研。你算了算存款，又看了看车票。',
    choices: [
      { t: '和同学去成都，穷游一周', e: { experience: 5, social: 2, body: -3 }, needMoney: 1200, money: -1200, f: 'vac_chengdu', note: '你们住青旅、吃苍蝇馆子，回来时晒黑了一圈。' },
      { t: '环胶东半岛，去威海和烟台', e: { experience: 4, mind: 2, study: -1 }, money: -600, f: 'vac_jiaodong', note: '海风一路吹过去，你在轮渡上看了日出。' },
      { t: '留在青岛，把没去过的角落走一遍', e: { mind: 3, experience: 3, body: -1 }, travelPicker: true, f: 'vac_qingdao', note: '你留在青岛，把地图上那些一直没去的地方一个个划掉。' },
      { t: '留校，准备考研 / 实习', e: { study: 6, skill: 2, anxiety: 2 }, f: 'vac_summer_study', note: '校园空了一半，你每天在自习室坐到闭馆。' }
    ]
  },
  {
    id: 'vac_part_time', stage: [1, 2, 3, 4, 5, 6], weight: 14, season: 'summer', tags: ['vacation', 'work', 'money'],
    title: '暑假兼职',
    text: '招聘群里的暑假工五花八门：家教、奶茶店、电子厂、展会充场。工资从 3000 到 6000 不等，中介说「包吃包住」，学长提醒你「先看清楚合同」。',
    choices: [
      { t: '去家教机构，教一个月课', e: { study: 4, experience: 4, body: -2 }, money: 3000, quiz: 'tutor', f: 'vac_tutor', note: '你带完一期班，孩子们在结课那天给你写了卡片。' },
      { t: '进厂打工，体验一下生产线', e: { experience: 3, body: -6, mind: -2 }, money: 4500, f: 'vac_factory', note: '流水线的声音在脑子里响了很久，你第一次知道钱有多重。' },
      { t: '不打工，在家陪家人', e: { mind: 2, body: 3, study: -1 }, f: 'vac_family_time', note: '你陪爸妈逛了菜市场，发现他们走路比以前慢了一点。' }
    ]
  },
  {
    id: 'vac_reading', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 10, tags: ['vacation', 'study', 'skill'],
    title: '假期计划表',
    text: '放假前你列了一张计划表：早起、背单词、学软件、跑步。回家后第三天，计划表还贴在墙上，人已经躺在了沙发上。',
    choices: [
      { t: '把计划表捡起来，每天完成一半', e: { study: 5, skill: 2 }, money: -30, f: 'vac_plan_half', note: '你没做到全部，但每天完成一半，开学时状态明显不一样。' },
      { t: '彻底放松，开学再补', e: { mind: 2, body: 3, study: -3 }, f: 'vac_plan_rest', note: '你睡了很多觉，也看了很多剧，觉得这才像放假。' },
      { t: '报个线上课，学一门新技能', e: { skill: 4, study: 2, anxiety: 1 }, money: -300, f: 'vac_plan_course', note: '你学完了课程，做了一个能拿得出手的小项目。' }
    ]
  },
  {
    id: 'vac_friend_reunion', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 10, repeatable: true, tags: ['vacation', 'social', 'money'],
    title: '老同学聚会',
    text: '高中群里组织聚会，地点还是学校门口那家火锅店。有人已经工作了，有人还在读书。你想起高中毕业时写在同学录上的话，觉得有点遥远。',
    choices: [
      { t: '去，和大家聊聊近况', e: { social: 3, mind: 2 }, money: -150, f: 'vac_reunion_go', note: '你们聊到很晚，发现每个人都在自己的路上忙着。' },
      { t: '去，但提前说好 AA', e: { social: 2, mind: 2 }, money: -80, f: 'vac_reunion_aa', note: '没人觉得你小气，反而有人说「这样挺好」。' },
      { t: '不去，在家陪爸妈', e: { mind: 2, social: -1 }, f: 'vac_reunion_skip', note: '你在家吃了一顿很普通的晚饭，觉得也很满足。' }
    ]
  },
  {
    id: 'vac_summer_intern', stage: [2, 3, 4, 5, 6, 7], weight: 12, season: 'summer', tags: ['vacation', 'work', 'skill', 'money'],
    title: '暑期实习',
    text: '学院群里转来几条暑期实习：青岛本地企业、外地大厂、还有老师实验室的暑期助理。实习工资不高，但简历上能多一行。你算了算租房和通勤成本。',
    choices: [
      { t: '去本地企业，住宿舍通勤', e: { skill: 3, experience: 3, body: -2 }, money: 1500, f: 'vac_intern_local', note: '你每天挤公交去上班，第一次知道打卡机有多无情。' },
      { t: '去外地大厂，租房实习', e: { skill: 5, experience: 3, mind: -2 }, money: 2600, f: 'vac_intern_big', note: '你在大城市的写字楼里加了半个月班，也见了世面。' },
      { t: '留校进实验室，跟着老师做项目', e: { research: 10, skill: 2, study: 2 }, money: -45, f: 'vac_intern_lab', note: '实验室的空调很足，你的数据终于跑通了。' }
    ]
  },
  {
    id: 'vac_family_trip', stage: [1, 2, 3, 4, 5, 6], weight: 9, tags: ['vacation', 'family', 'tourism', 'money'],
    title: '和父母旅行',
    text: '爸妈说趁你放假，一家人出去走走。路线从「周边一日游」讨论到「去趟南方」，最后卡在预算和爸爸的腰上。你看着他们发来的攻略，忽然觉得他们也在慢慢变老。',
    choices: [
      { t: '去近郊，轻松走两天', e: { mind: 3, social: 2, study: -1 }, money: -400, f: 'vac_family_near', note: '你们拍了很多合照，爸爸难得没有催你学习。' },
      { t: '去南方，圆妈妈一个心愿', e: { mind: 3, experience: 3, body: -2 }, needMoney: 1800, money: -1800, f: 'vac_family_far', note: '妈妈在景区门口笑得很开心，你偷偷拍了下来。' },
      { t: '不去了，在家做饭陪他们', e: { mind: 2, social: 2 }, money: -30, f: 'vac_family_home', note: '你陪他们逛菜市场、做饭、看电视，日子很慢。' }
    ]
  },
  {
    id: 'vac_hometown', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 8, tags: ['vacation', 'family', 'experience'],
    title: '家乡的变化',
    text: '回家发现楼下的小店换了招牌，高中常去的书店变成了奶茶店。妈妈说隔壁邻居搬走了，爸爸说这条路明年要拓宽。你走在熟悉的街上，觉得它既像记忆里，又不太一样。',
    choices: [
      { t: '约老朋友回去逛逛', e: { social: 2, mind: 2, experience: 2 }, money: -50, f: 'vac_hometown_walk', note: '你们在旧校门口站了很久，保安已经换了人。' },
      { t: '在家陪爸妈整理老照片', e: { mind: 2, social: 2 }, money: -30, f: 'vac_hometown_photo', note: '你翻到自己小时候的照片，妈妈在旁边讲了很多旧事。' },
      { t: '把变化记下来，写进日记', e: { mind: 2, experience: 3 }, money: -60, f: 'vac_hometown_note', note: '你写了很长一段，最后一句是「原来家也会长大」。' }
    ]
  },
  {
    id: 'vac_health', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 9, repeatable: true, tags: ['vacation', 'body', 'mind'],
    title: '假期作息',
    text: '放假第一周，你每天睡到中午，早饭和午饭并成一顿。妈妈开始念叨：「再这么下去，开学怎么起得来？」你看了看镜子里有点浮肿的脸，决定要不要调整。',
    choices: [
      { t: '每天早起跑步，把作息扳回来', e: { body: 3, mind: 2, anxiety: -2 }, money: -60, f: 'vac_health_run', note: '你跑了半个月，开学时居然能自然醒。' },
      { t: '报个健身课，顺便学点饮食', e: { body: 4, mind: 2, skill: 1 }, money: -300, f: 'vac_health_gym', note: '教练教你算了蛋白质和碳水，你第一次认真看食品标签。' },
      { t: '假期就是用来睡的，开学再说', e: { mind: 2, body: -2, study: -2, anxiety: -3 }, f: 'vac_health_sleep', note: '你睡得很爽，开学第一周每天都在补觉。' }
    ]
  },
  {
    id: 'vac_clinical_away', stage: [10], month: [5], weight: 16, season: 'summer', tags: ['vacation', 'medical', 'story'],
    title: '实习医院的夏天',
    text: '大五的暑假，同学们大多已经定了去向。有人提前去规培医院报到，有人在出租屋里准备执业医师考试，还有人开始往医院附近搬家。你站在实习医院的走廊里，忽然意识到，这是最后一个以学生身份度过的夏天。',
    choices: [
      { t: '提前去规培医院熟悉环境', e: { experience: 4, skill: 3, mind: 2 }, f: 'vac_clin_report', note: '你记住了科室的位置和交班流程，带教老师说「来得挺早」。' },
      { t: '留在出租屋准备执业医师考试', e: { study: 6, anxiety: 2 }, f: 'vac_clin_exam', note: '你把内外妇儿的笔记又翻了一遍，书页已经起了毛边。' },
      { t: '和同学吃顿散伙饭，好好告别', e: { social: 5, mind: 4, experience: 2 }, money: -200, f: 'vac_clin_farewell', note: '你们在医院后门的小馆子坐到很晚，谁都没提以后。' }
    ]
  },
  {
    id: 'vac_neighbor', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 12, season: 'summer', order: 12,
    tags: ['vacation', 'home', 'family', 'fun'],
    title: '邻居阿姨的关心',
    text: '下楼拿快递，碰见邻居阿姨。她先问「大学还没开学呢？」，又问你学校是不是 985，最后补了一句「我侄子今年也高考，你们学校多少分能进？」你手里抱着快递，站在楼道里，感觉比期末周还难熬。',
    choices: [
      { t: '耐心解释一遍，顺便帮她找招生简章', e: { mind: -2, social: 1, experience: 1 }, note: '你讲了十分钟，阿姨最后说「还是你们读书人会说话」。你回家喝了一大杯水。' },
      { t: '笑着说「阿姨我先上楼放东西」，转身就跑', e: { mind: -2, body: 1, social: -1 }, note: '你跑得比体测还快。回家后才发现快递拿错了楼层。' },
      { t: '把学校招生公众号推给她，让她自己看', e: { mind: -2, skill: 1, experience: 1 }, note: '阿姨扫了码，说「现在真方便」。你终于脱身，但手机里多了一个每天转发养生文章的联系人。' }
    ]
  }
]

/* ============================================================
   驾照链：寒假 / 暑假推进，每次一科
   ============================================================ */
export const DETAIL_LICENSE_EVENTS = []

/** 假期一次最多能约几科：寒假最多 2 科，暑假最多 4 科；且不超过剩余科目。 */
export function licenseMaxBatch(state) {
  if (Number(state?.month) !== 5) return 0
  const winter = Number(state?.stage) % 2 === 1
  return winter ? 2 : 4
}

/** 剩余未通过科目数。 */
export function licenseRemaining(state) {
  const lic = state?.license || {}
  if (lic.passed) return 0
  return Math.max(0, 4 - (Number(lic.step) || 0))
}

/* ============================================================
   学期主线：每个学期 4 个学术月各一个固定事件
   ------------------------------------------------------------
   与 s1_start / s2_move 等已有主线一起，保证每个月都有“正事”，
   随机事件只负责生活感，不承担主线推进。
   ============================================================ */
export const DETAIL_TERM_STORY_EVENTS = [
  {
    id: 's1b_return', stage: [2], month: [1], random: false, weight: 30, tags: ['story', 'study', 'life'],
    req: { notSemester: [[2019, 2]] },
    title: '大一下返校',
    text: '寒假结束，你拖着箱子回到学校。宿舍里一股潮味，阳台上的绿萝居然还活着。班群在统计补考名单，教务处通知转专业申请下周截止，社团群也在喊换届。新的学期还没正式开始，事情已经排到了月底。',
    choices: [
      { t: '先去教务处问清补考和转专业流程', e: { study: 5, experience: 2, anxiety: 2 }, f: 's1b_clear', note: '你把流程记在备忘录里，发现很多事其实没有想象中那么难。' },
      { t: '和室友大扫除，把宿舍重新布置一遍', e: { social: 2, mind: 2, body: -2 }, f: 's1b_clean', note: '你们扔了三袋垃圾，换了新床帘，宿舍一下亮堂起来。' },
      { t: '去操场跑两圈，把假期作息调回来', e: { mind: 2, anxiety: -1, study: -1 }, f: 's1b_run', note: '跑完第一圈就想放弃，跑完第三圈反而清醒了。' }
    ]
  },
  {
    id: 's1b_spring', stage: [2], month: [2], random: false, weight: 28, tags: ['story', 'study', 'choice'],
    req: { notSemester: [[2019, 2]] },
    title: '转专业申请',
    text: '转专业申请截止前的最后一周，教务系统里那几个热门专业的名额少得可怜。室友在准备辅修，学长说「转专业要趁早，大二就来不及了」。你看着自己的绩点，又看了看本专业的课表，第一次认真想「我到底想学什么」。',
    choices: [
      { t: '冲一次转专业，把材料交上去', e: { study: 5, skill: 2, anxiety: 3 }, f: 'transfer_apply', note: '你熬了两个晚上写申请，交上去的那一刻反而平静了。' },
      { t: '报辅修 / 双学位，给自己多一条路', e: { study: 5, skill: 2 }, money: -600, f: 'minor_apply', note: '周末的课表又满了一格，但你觉得这钱花得值。' },
      { t: '不折腾，把本专业读好', e: { study: 2, mind: 2, anxiety: -2 }, money: -45, f: 'major_stay', note: '你退出了转专业群，把心思收回到眼前的课程上。' }
    ]
  },
  {
    id: 's1b_club', stage: [2], month: [3], random: false, weight: 26, tags: ['story', 'social', 'skill'],
    req: { notSemester: [[2019, 2]] },
    title: '社团留任',
    text: '大一下，社团开始统计下学年的留任名单。学长把活动记录推到你面前：「要不要留下来当部门骨干？社长要等大二、大三才轮得到。」另一边，学生会也在补招干事。你想起这半年搬过的桌子、写过的推文，还有那些一起熬夜的人。',
    choices: [
      { t: '留下来当部门骨干，继续混个脸熟', e: { social: 2, skill: 2, anxiety: 2 }, money: -60, f: 'club_core', note: '你接过了部门的小群，第一次排值班表就排错了两次。' },
      { t: '去学生会，换一个平台试试', e: { social: 2, experience: 2 }, money: -30, f: 'student_union', note: '你被分到活动部，第一份工作是整理一百多张报名表。' },
      { t: '退居二线，把时间留给学习', e: { study: 5, mind: 2 }, money: -30, f: 'club_retire', note: '你把群设成免打扰，晚上第一次在图书馆坐到闭馆。' }
    ]
  },
  {
    id: 's1b_final', stage: [2], month: [4], random: false, weight: 30, tags: ['story', 'study', 'exam'],
    req: { notSemester: [[2019, 2]] },
    title: '大一最后一次期末',
    text: '高数、大物、程序设计堆在同一个考试周。图书馆早上六点半就排起队，剑湖边的长椅上全是背书的人。考完最后一科，宿舍群开始讨论暑假：回家、留青、还是提前准备转专业考试。',
    choices: [
      { t: '全力复习，冲一次奖学金', e: { study: 7, body: -3, anxiety: 2 }, f: 's1b_scholarship', note: '你查完成绩，发现自己离奖学金只差一名，但绩点确实好看。' },
      { t: '稳住及格，把时间留给朋友', e: { study: 2, social: 2 }, money: -30, f: 's1b_balance', note: '你们考完去台东吃了一顿，回来时末班公交已经没了。' },
      { t: '提前准备转专业 / 辅修考试', e: { study: 5, skill: 2, anxiety: 2 }, f: 's1b_prep', note: '别人在收拾行李，你还在自习室刷题，心里有种安静的踏实。' }
    ]
  },
  {
    id: 's2_lab', stage: [3], month: [3], random: false, weight: 26, tags: ['story', 'study', 'research'],
    title: '进实验室',
    text: '专业课老师在课上提了一句：「本科生想进实验室的，可以课后找我。」当天晚上，实验室群里多了十几个新人。另一边，挑战杯和 ACM 校赛也开始报名。你看着自己的课表，发现每周能挤出来的整块时间只有两个下午。',
    choices: [
      { t: '进实验室，从洗烧杯 / 跑数据开始', e: { research: 9, study: 5, social: -2 }, f: 'lab_join', note: '你第一次参加组会，听不懂一半，但把每个术语都记了下来。' },
      { t: '组队打挑战杯 / ACM', e: { skill: 4, study: 5, body: -3 }, f: 'contest_join', note: '你们队在实验室熬到凌晨，最后交上去的作品比预期好。' },
      { t: '先把专业课学好，不急着进组', e: { study: 5, mind: 2 }, money: -45, f: 'lab_wait', note: '你把老师的联系方式存好，决定等基础再扎实一点。' }
    ]
  },
  {
    id: 's2_final', stage: [3], month: [4], random: false, weight: 30, tags: ['story', 'study', 'exam'],
    title: '大二上期末',
    text: '专业课的难度明显上来了，数据结构、电路、有机化学各自占着一座山。宿舍里有人开始通宵，有人已经放弃挣扎。辅导员在群里发保研政策解读，你第一次发现「绩点」这两个字离自己这么近。',
    choices: [
      { t: '泡图书馆，把绩点往上拉', e: { study: 7, body: -3, anxiety: 2 }, f: 's2_final_study', note: '你连续两周八点出门，闭馆才回，笔记写满了一整本。' },
      { t: '和室友互相讲题，效率翻倍', e: { study: 5, social: 2 }, money: -30, f: 's2_final_group', note: '你们把不会的题写在白板上，讲着讲着就都懂了。' },
      { t: '考完就去台东，先放松再说', e: { mind: 2, social: 2 }, money: -120, f: 's2_final_relax', note: '你们在夜市吃到撑，回去的路上还在讨论哪家野馄饨最好吃。' }
    ]
  },
  {
    id: 's2b_return', stage: [4], month: [1], random: false, weight: 28, tags: ['story', 'study', 'cert'],
    title: '大二下开学',
    text: '三月的青岛还在刮冷风，校园里已经挂满了考试报名横幅：四六级、计算机二级、教资、初级会计。室友在群里发了个「证多不压身」的表情包，你看了看自己的简历，确实空得有点心虚。',
    choices: [
      { t: '这学期冲四六级，每天背单词', e: { study: 5, anxiety: 2 }, f: 'cet_prep', note: '你把单词书放在枕头边，睡前刷两组，居然坚持下来了。报名的事等班级通知。' },
      { t: '考计算机二级 / 教资，多一个证', e: { skill: 4, study: 2 }, money: -150, f: 'cert_apply', note: '你报了名，周末开始去上培训班，教室里坐满了人。' },
      { t: '先不考证，把专业课项目做好', e: { skill: 3, study: 2 }, money: -60, f: 'project_first', note: '你把课程项目做成了能演示的东西，老师给了个不错的评价。' }
    ]
  },
  {
    id: 's2b_final', stage: [4], month: [4], random: false, weight: 28, tags: ['story', 'study', 'future'],
    title: '大二结束',
    text: '大二最后一次期末考完，宿舍里开始讨论暑假和未来。有人准备留校做项目，有人已经找好了实习，有人打算回家准备考研。你忽然意识到，大学已经过去一半了。',
    choices: [
      { t: '冲绩点，为保研铺路', e: { study: 6, anxiety: 2 }, f: 'gpa_push', note: '你把成绩单算了三遍，发现再努力一点，保研并不是遥不可及。' },
      { t: '找暑假实习，提前接触职场', e: { skill: 3, experience: 3, mind: -1 }, money: 800, f: 'summer_intern', note: '你第一次穿衬衫去上班，地铁上把实习手册翻了两遍。' },
      { t: '回家陪家人，顺便准备考研', e: { mind: 2, study: 2 }, money: -60, f: 'home_summer', note: '你在家吃了很多顿热饭，也把考研单词重新捡了起来。' }
    ]
  },
  {
    id: 's3_cert', stage: [5], month: [3], random: false, weight: 26, tags: ['story', 'study', 'cert'],
    title: '证书与后路',
    text: '教资、法考、计算机等级、雅思，各种证书的报名通知挤满了群聊。辅导员说：「证书不是万能的，但有时候能让你多一个选择。」另一边，考研倒计时已经不足四百天。',
    choices: [
      { t: '报教资，给自己留条后路', e: { study: 5, social: 2, mind: -1 }, money: -400, f: 'teacher_cert', note: '你开始背教育知识与能力，发现当老师也不是想象中那么容易。' },
      { t: '全力准备考研 / 保研', e: { study: 6, anxiety: 3 }, f: 's3_exam_focus', note: '你把其他群都设成免打扰，桌上只剩专业课和英语。' },
      { t: '考证和实习两手抓', e: { skill: 3, study: 2, body: -2 }, f: 's3_multi', note: '你白天实习，晚上刷题，忙得连游戏都戒了。' }
    ]
  },
  {
    id: 's3_final', stage: [5], month: [4], random: false, weight: 28, tags: ['story', 'study', 'exam'],
    title: '大三上期末',
    text: '大三上的期末周，图书馆的自习室已经变成考研根据地。有人桌上贴着「一战成硕」，有人已经开始投秋招补录。你夹在中间，既想保住绩点，又怕错过别的机会。',
    choices: [
      { t: '期末冲高分，保住绩点', e: { study: 6, body: -3, anxiety: 2 }, f: 's3_final_gpa', note: '你考完最后一科，发现自己的绩点排名又往前挪了一点。' },
      { t: '去听秋招宣讲，摸摸行情', e: { experience: 3, social: 2 }, money: -45, f: 's3_job_talk', note: '你收了一摞宣传册，第一次知道自己的专业能投哪些岗位。' },
      { t: '和导师聊读研 / 就业方向', e: { research: 2, mind: 2, study: 2 }, money: -30, f: 's3_mentor', note: '导师没有替你做决定，但帮你把每条路的代价讲清楚了。' }
    ]
  },
  {
    id: 's3b_return', stage: [6], month: [1], random: false, weight: 28, tags: ['story', 'study', 'future'],
    title: '大三下开学',
    text: '三月的自习室已经坐满了人。考研的占座，保研的准备夏令营材料，找工作的改简历。你站在门口看了一会儿，发现每个人都在往前跑，只有你还没决定往哪跑。',
    choices: [
      { t: '占一个考研座位，开始全天复习', e: { study: 7, anxiety: 3 }, f: 'prep_kaoyan', note: '你把倒计时贴在桌上，从今天开始，每天坐满十个小时。' },
      { t: '准备夏令营 / 保研材料', e: { study: 5, research: 6, social: 2, mind: -1 }, f: 'prep_baoyan', note: '你整理了三年的成绩单和项目经历，发现自己还是做了点东西。' },
      { t: '投春招实习，先拿个保底', e: { skill: 3, experience: 2, study: -1 }, money: 600, f: 'spring_intern', note: '你拿到一个还不错的实习 offer，心里终于有了一点底。' }
    ]
  },
  {
    id: 's3_summer_camp', stage: [6], month: [2], random: false, weight: 26, tags: ['story', 'study', 'research'],
    title: '夏令营申请季',
    text: '各大高校的夏令营通知陆续发布，材料清单长得吓人：成绩单、排名证明、推荐信、个人陈述、获奖证书。保研边缘的人开始焦虑，考研的人则进入了强化期。',
    choices: [
      { t: '海投夏令营，争取一个优营', e: { study: 5, research: 3, anxiety: 3 }, f: 'camp_apply', note: '你投了六所学校，收到三个入营通知，其中一个还是梦校。' },
      { t: '报考研辅导班，系统复习', e: { study: 6, mind: -2 }, needMoney: 1500, money: -1500, f: 'kaoyan_class', note: '你跟着老师的节奏把数学过了一遍，终于不再东一榔头西一棒子。' },
      { t: '两手准备，夏令营和考研都不放', e: { study: 5, experience: 2, anxiety: 4, body: -2 }, f: 'camp_kaoyan', note: '你白天改材料，晚上刷题，累得在图书馆睡着过两次。' }
    ]
  },
  {
    id: 's4_kaoyan', stage: [7], month: [3], random: false, weight: 30, tags: ['story', 'study', 'exam'],
    req: { route: ['kaoyan_self', 'kaoyan_out'] },
    title: '考研冲刺月',
    text: '距离考研初试还有三十天。自习室里的气氛紧得像一根弦，有人开始失眠，有人每天靠咖啡撑着。你已经在报名时确认了目标，现在能做的只有把剩下的日子过扎实。',
    choices: [
      { t: '按自己的计划复习，不被打乱', e: { study: 5, mind: 2 }, money: -30, f: 'kaoyan_self_study', note: '你把别人的进度屏蔽掉，只跟昨天的自己比。' },
      { t: '报押题班，最后冲一把', e: { study: 6, mind: 1, anxiety: -2 }, money: -1980, needMoney: 1980, f: 'kaoyan_class', note: '课堂上人挤人，你记了满满一本，心里确实踏实了一点。' },
      { t: '压力太大，找朋友吃顿夜宵', e: { social: 2, mind: 2, anxiety: -3, study: -1 }, money: -80, f: 'kaoyan_refuel', note: '朋友没讲大道理，只请你吃了一顿热乎的野馄饨。回来路上你觉得又能撑几天了。' },
      { t: '放弃考研，转秋招 / 考公', e: { skill: 3, social: 2, mind: -1 }, route: 'job', f: 'kaoyan_quit', note: '你把考研资料收进箱子，重新打开招聘网站，心里空了一下。' }
    ]
  },
  {
    id: 's4_kaoyan_apply', stage: [7], month: [2], random: false, weight: 30, tags: ['story', 'study', 'exam', 'future'],
    req: { route: ['kaoyan_self', 'kaoyan_out'] },
    title: '考研报名确认',
    text: '研招网报名进入确认阶段。报考点、专业代码、方向、考试科目，每一项都要核对。教室里几个人凑在一起研究招生简章，有人突然发现目标院校今年缩招了。',
    choices: [
      { t: '确认报名，按原计划推进', e: { study: 2, mind: -1 }, f: 'kaoyan_confirmed', note: '你核对了三遍信息，点了确认，又把截图存进了相册。' },
      { t: '一边复习一边改简历，留条后路', e: { skill: 2, study: 2, anxiety: 2 }, f: 'kaoyan_backup', note: '你每周抽一个下午改简历、看招聘信息，心里踏实了一点，也更累了。' },
      { t: '算了，转秋招', e: { skill: 3, social: 1, mind: 1, study: -2 }, route: 'job', f: 'kaoyan_quit', note: '你在确认页面停了一会儿，最后还是关掉了。秋招还没结束，你决定去试试。' }
    ]
  },
  {
    id: 's4_exam', stage: [7], month: [4], random: false, weight: 30, tags: ['story', 'study', 'exam'],
    req: { route: ['kaoyan_self', 'kaoyan_out'] },
    title: '初试那两天',
    text: '考研初试在十二月最后一个周末。考场外站满了人，有人还在翻最后一页笔记，有人抱着保温杯闭目养神。你摸了摸口袋里的准考证，忽然想起三年前自己也是这样走进高考考场的。',
    choices: [
      { t: '全力考完，不留遗憾', e: { study: 4, body: -3, anxiety: 2, mind: 1 }, kaoyanExamStart: true, f: 'exam_finish', note: '最后一科交卷时，你在座位上坐了很久，才慢慢站起来。' },
      { t: '考完一科丢一科，稳住心态', e: { study: 2, mind: 4, anxiety: -3, body: -2, social: -1 }, kaoyanExamStart: true, f: 'exam_calm', note: '你没有对答案，回宿舍倒头就睡，第二天照常进考场。' },
      { t: '中途放弃，转投春招', e: { skill: 3, mind: -1, anxiety: 2 }, kaoyanQuit: true, route: 'job', f: 'exam_quit', note: '你走出考场，给家里打了个电话，说「我想先工作」。' }
    ]
  },
  {
    id: 's4b_return', stage: [8], month: [1], random: false, weight: 28, tags: ['story', 'study', 'future'],
    title: '最后一个学期开学',
    text: '三月返校，这是本科最后一个学期了（临床是最后一个春夏）。宿舍楼下拉着「毕业季」的横幅，考研复试、调剂系统、春招补录、省考、毕业论文同时挤进了日程。你站在校门口，忽然觉得四年过得比想象中快。',
    choices: [
      { t: '先把毕业论文 / 答辩的进度排出来', e: { study: 2, mind: 2 }, money: -60, f: 'thesis_schedule', note: '你给导师发了进度表，把每周要交的东西写进了日历。' },
      { t: '一边等复试 / 录用通知，一边整理求职材料', e: { experience: 2, skill: 2, study: -1 }, f: 'spring_ready', note: '你把简历、成绩单、证书和作品集都整理进了一个文件夹，随时能投。' },
      { t: '和室友吃顿散伙饭，珍惜最后几个月', e: { social: 2, mind: 2, study: -1 }, money: -100, f: 'last_semester_together', note: '你们在学校后门的小馆子坐到很晚，谁都没催谁先走。' }
    ]
  },
  {
    id: 's4_defense', stage: [8], month: [2], random: false, weight: 28, tags: ['story', 'study', 'thesis'],
    title: '论文答辩',
    text: '查重、盲审、答辩，毕业前最后几道关。有人被抽中校外盲审，整层楼都在帮他改格式；有人答辩前一晚还在补实验数据。导师说：「别紧张，把做过的东西讲清楚就行。」',
    choices: [
      { t: '认真改论文，准备答辩', e: { study: 5, skill: 3, body: -2 }, f: 'defense_ready', note: '你把 PPT 改了十几版，答辩时老师问的问题都在准备范围内。' },
      { t: '找导师 / 学长帮忙看格式', e: { social: 2, study: 2 }, money: -30, f: 'defense_help', note: '学长帮你挑出一堆格式错误，你请他喝了杯奶茶。' },
      { t: '心态崩了，先睡两天', e: { mind: 2, anxiety: -2, study: -2 }, f: 'defense_rest', note: '你关掉电脑睡了两天，醒来后反而知道该先改哪里了。' },
      { t: '通宵改 PPT，赌临场发挥', e: { body: -5, mind: -3, skill: 2, experience: 2 }, f: 'defense_allnight', note: '你顶着黑眼圈讲完，老师笑着说：「内容不错，下次别熬夜。」' }
    ]
  },
  {
    id: 'm_rotation2', stage: [9], month: [2], random: false, weight: 30, tags: ['story', 'medical', 'clinical'],
    title: '内科轮转',
    text: '内科病房的走廊永远很忙。你跟着带教老师查房，第一次独立问诊，手心全是汗。病历系统里排着十几个病人，每个名字后面都是一长串检查结果。老师问：「这个病人下一步该做什么检查？」你张了张嘴，没答上来。',
    choices: [
      { t: '认真跟查房，把每个病人的情况记下来', e: { study: 5, skill: 3, body: -3 }, f: 'rotation_internal', note: '你买了个小本子，查房时记得密密麻麻，晚上回去再查指南。' },
      { t: '和带教老师搞好关系，争取多上手', e: { social: 2, skill: 2, study: -1 }, f: 'rotation_mentor', note: '老师开始让你独立做心电图，虽然你贴电极片的手还在抖。' },
      { t: '值完夜班只想睡觉，先保住自己', e: { body: 3, mind: 1, anxiety: -2, study: -1 }, f: 'rotation_rest', note: '你在值班室睡了一下午，醒来时天已经黑了，护士站还在叫你。' }
    ]
  },
  {
    id: 'm_rotation3', stage: [9], month: [3], random: false, weight: 30, tags: ['story', 'medical', 'clinical'],
    title: '急诊夜班',
    text: '急诊轮转的第一个夜班，救护车送来一个车祸伤者。带教老师一边下医嘱一边让你去和家属谈话。走廊里很吵，家属的眼睛红着，你忽然不知道该先说什么。',
    choices: [
      { t: '跟着老师上，边看边记', e: { skill: 3, study: 5, anxiety: 3 }, f: 'rotation_emergency', note: '你第一次看到真正的抢救，回宿舍后很久没睡着。' },
      { t: '主动和家属沟通，学着解释病情', e: { social: 2, mind: 2, anxiety: 2 }, f: 'rotation_talk', note: '你说得很慢，家属一直点头，最后说了句「谢谢医生」。' },
      { t: '退到后面，先保证不出错', e: { mind: 2, anxiety: -2, skill: 1 }, money: -60, f: 'rotation_stepback', note: '你站在老师身后，把每个步骤都记在心里。' }
    ]
  },
  {
    id: 'm_rotation4', stage: [9], month: [4], random: false, weight: 28, tags: ['story', 'medical', 'exam'],
    title: '执医与考研',
    text: '大五上的期末，执医考试、考研、实习三重压力叠在一起。宿舍里有人已经放弃了考研，专心准备规培；有人每天只睡五个小时。你看着书桌上堆成山的资料，第一次觉得「医生」这两个字这么重。',
    choices: [
      { t: '报执医辅导班，先拿证', e: { study: 5, skill: 2 }, needMoney: 1200, money: -1200, f: 'license_medical', note: '你跟着辅导班把操作和理论过了一遍，心里总算有了底。' },
      { t: '全力考研，执医往后放', e: { study: 6, anxiety: 3, research: 3 }, kaoyanExamStart: true, f: 'medical_kaoyan', note: '你把执医资料收进柜子，桌上只剩考研英语和西综。' },
      { t: '按部就班，两边都保', e: { study: 4, body: -3, anxiety: 2 }, kaoyanExamStart: true, f: 'medical_both', note: '你白天实习，晚上看书，累到在公交车上坐过站。' }
    ]
  },
  {
    id: 'm_return', stage: [10], month: [1], random: false, weight: 28, tags: ['story', 'medical', 'future'],
    title: '大五下返校',
    text: '最后一个学期，实习进入收尾。规培报名、考研复试、地市级医院的招聘同时开始。你穿着白大褂在病房走廊里走，忽然意识到这是自己作为学生在这里的最后几个月了。',
    choices: [
      { t: '报规培，争取留在附院', e: { skill: 3, social: 2, research: 2, mind: -1 }, f: 'clinical_rotation', note: '你把规培报名表交上去，心里已经开始想象三年后的自己。' },
      { t: '准备考研复试，继续读书', e: { study: 5, research: 2, anxiety: 2 }, f: 'medical_retest', note: '你在值班室背英文自我介绍，被护士长听见了，她笑着说「加油」。' },
      { t: '去地市级医院看看机会', e: { experience: 3, social: 2, mind: -1 }, f: 'medical_local', note: '你坐高铁去面试，医院的走廊很安静，人事科说「欢迎回家乡」。' }
    ]
  },
  {
    id: 'm_review', stage: [10], month: [2], random: false, weight: 28, tags: ['story', 'medical', 'exam'],
    title: '毕业考试',
    text: '毕业考试、技能考核、论文答辩挤在同一个春天。OSCE 考站里，你要在十分钟内完成问诊、查体、写病历。监考老师坐在旁边，手里的评分表密密麻麻。',
    choices: [
      { t: '认真准备技能考核', e: { skill: 3, study: 5, body: -2 }, f: 'osce_prep', note: '你在模拟人身上练了无数遍，考核时动作终于不再发抖。' },
      { t: '论文优先，先把毕业搞定', e: { study: 5, mind: 2 }, money: -60, f: 'thesis_medical', note: '你熬了几个通宵改论文，查重率终于降到了安全线以下。' },
      { t: '和同学组队练习体格检查', e: { social: 2, mind: 2, study: -1 }, f: 'osce_group', note: '你们互相当模特，把每个查体步骤都练成了肌肉记忆。' }
    ]
  },
  {
    id: 'm_match_prep', stage: [10], month: [3], random: false, weight: 28, tags: ['story', 'medical', 'future'],
    title: '规培与去向',
    text: '规培录取结果、考研结果、医院签约通知陆续出来。宿舍群里有人发喜报，有人沉默。你看着手机里的消息，想起五年前第一次穿上白大褂的自己。',
    choices: [
      { t: '等规培结果，同时准备备选', e: { mind: 2, anxiety: 2, experience: 2 }, f: 'match_wait', note: '你每天刷新系统，直到那个「拟录取」跳出来，才长长地出了口气。' },
      { t: '签地市级医院，先稳定下来', e: { mind: 2, social: 2, study: -1 }, money: 1000, f: 'match_local', note: '你签了家乡的医院，爸妈在电话那头高兴了很久。' },
      { t: '二战考研 / 继续深造', e: { study: 5, anxiety: 3, research: 2 }, f: 'match_again', note: '你把书重新摊开，决定再给自己一年时间。' }
    ]
  }
]


export function licenseStepFor(state) {
  const lic = state?.license || {}
  if (lic.passed) return 5
  const step = Number(lic.step) || 0
  if (!(state.flags || []).includes('license_enrolled')) return 0
  return Math.min(4, step + 1)
}

/** 旧接口保留：新驾照机制由机制事件注入，这里不再返回旧链式事件。 */
export function licenseEventIdFor(state) {
  if (!(state?.flags || []).includes('license_enrolled')) return 'm_license_start'
  if ((state?.license || {}).passed) return ''
  return 'm_license_practice'
}

/** 事件与月份的对应关系（避免 6 月的毕业晚会跑到 9 月）。 */
export const MONTH_BY_ID = {
  cal_welcome_gala: [1],
  cal_midautumn: [1],
  cal_national_day: [1, 2],
  cal_double11: [3],
  cal_new_year: [4],
  cal_sports_meet: [2, 3],
  cal_spring_outing: [2, 3],
  cal_roommate_birthday: [1, 2, 3, 4],
  cal_family_call: [1, 2, 3, 4],
  cal_phone_broken: [1, 2, 3, 4],
  cal_laptop: [1, 2, 3, 4],
  cal_part_time_month: [1, 2, 3, 4],
  cal_canteen_price: [1, 2, 3, 4],
  cal_friend_borrow: [1, 2, 3, 4],
  cal_game_night: [1, 2, 3, 4],
  cal_sea_walk: [1, 2, 3, 4],
  cal_scholarship_use: [1, 2, 3, 4],
  cal_physical_test: [2, 3],
  cal_library_seat: [4],
  cal_lost_card: [1, 2, 3, 4],
  cal_volunteer_month: [1, 2, 3, 4],
  cal_intern_apply: [1, 2, 3, 4],
  cal_job_hunt: [3, 4],
  cal_winter_exam: [3, 4],
  cal_graduation_gala: [4],
  cal_graduation_photo: [3, 4],
  cal_license_credit: [3, 4],
  cal_license_miss: [3, 4],
  cal_freshman_help: [1],
  cal_military: [1],
  cal_cet4: [2, 3],
  cal_party_apply: [1, 2],
  cal_dorm_conflict: [1, 2, 3, 4],
  cal_exchange: [1, 2],
  cal_rent_intern: [1, 2],
  cal_graduation_trip: [3, 4],
  cal_sick: [1, 2, 3, 4],
  cal_broke: [1, 2, 3, 4],
  cal_food_health: [1, 2, 3, 4],
  cal_save_goal: [1, 2, 3, 4],
  s1b_return: [1],
  s1b_spring: [2],
  s1b_club: [3],
  s1b_final: [4],
  s2_lab: [3],
  s2_final: [4],
  s2b_return: [1],
  s2b_final: [4],
  s3_cert: [3],
  s3_final: [4],
  s3b_return: [1],
  s3_summer_camp: [2],
  s4_kaoyan: [3],
  s4_exam: [4],
  s4b_return: [1],
  s4_defense: [2],
  m_rotation2: [2],
  m_rotation3: [3],
  m_rotation4: [4],
  m_return: [1],
  m_review: [2],
  m_match_prep: [3],
  vac_winter_home: [5],
  vac_new_year: [5],
  vac_relatives: [5],
  vac_summer_travel: [5],
  vac_part_time: [5],
  vac_reading: [5],
  vac_friend_reunion: [5],
  vac_summer_intern: [5],
  vac_family_trip: [5],
  vac_hometown: [5],
  vac_health: [5],
}

export function monthMatches(e, month) {
  const allowed = e?.month || MONTH_BY_ID[e?.id]
  return !allowed || allowed.includes(Number(month) || 1)
}

