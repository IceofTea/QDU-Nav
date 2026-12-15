/**
 * 青大模拟器 · 开局暑假（高考结束 → 录取 → 开学）
 * ---------------------------------------------------------------------------
 * 1. 配置页只选性别 / 入学年级 / 家乡；其余全部放进「高考后暑假」；
 * 2. 2020 级高考因疫情推迟到 7 月 10 日结束，其余年级按 6 月 10 日；
 * 3. 先出高考分 → 填专业倾向 → 按分数与专业热度录取（可被调剂，带调侃）；
 * 4. 生活费档位、助学贷款、新生群、暑假安排、开学准备都在暑假里选。
 */
import { majorById } from './adventureMajors.js'

export const OPENING_CASH = 1500

/** 各专业在山东的「游戏内录取参考线」（满分 750，仅作叙事，不是真实分数线）。 */
export const MAJOR_ADMISSION_LINES = {
  cs: 622,
  clinical: 614,
  law: 598,
  econ: 592,
  electrical: 588,
  math: 580,
  auto: 576,
  pharm: 570,
  english: 568,
  chinese: 564,
  material: 556,
  edu: 544,
  textile: 536,
  music: 508
}

export function admissionLineOf(major) {
  if (!major) return 560
  return Number(MAJOR_ADMISSION_LINES[major.id] ?? 560)
}

/** 高考出分：游戏里给一个真实但带随机性的区间（530–655）。 */
export function rollGaokaoScore() {
  const r = Math.random()
  const base = 540 + Math.round(r * 104)
  const bonus = Math.random() < 0.12 ? 12 : 0
  return Math.min(668, base + bonus)
}

/**
 * 平行志愿录取模拟：
 * - 按志愿顺序依次比对参考线，够线就投档；
 * - 所有志愿都没够线时，只要服从调剂，就在青大校内调剂到未招满的专业；
 * - 不服从调剂也仍然会被青大录取（玩家设定：固定已考上青大），但文案会更欠揍。
 */
export function resolveAdmission(score, preferenceIds, obeyAdjust = true) {
  const s = Number(score) || 0
  const prefs = (preferenceIds || []).filter(Boolean)
  for (let i = 0; i < prefs.length; i++) {
    const id = prefs[i]
    const line = MAJOR_ADMISSION_LINES[id]
    if (line == null) continue
    if (s >= line) {
      return { majorId: id, adjusted: false, rank: i + 1, line, note: '' }
    }
  }
  // 没够志愿线：校内调剂（优先从冷门专业里找，带一点随机）
  const fallbackOrder = ['textile', 'edu', 'music', 'material', 'chinese', 'pharm', 'english', 'auto', 'math', 'material', 'law', 'econ', 'electrical', 'clinical', 'cs']
  const chosen = new Set(prefs)
  const pool = fallbackOrder.filter((id) => !chosen.has(id))
  const majorId = pool[Math.floor(Math.random() * Math.min(5, pool.length))] || 'textile'
  const firstLine = prefs.length ? (MAJOR_ADMISSION_LINES[prefs[0]] ?? 560) : 580
  return {
    majorId,
    adjusted: true,
    rank: 0,
    line: firstLine,
    obey: !!obeyAdjust,
    gap: Math.max(0, firstLine - s)
  }
}

export const GAOKAO_REACTIONS = [
  '查分页面转了三圈才出来。你深吸一口气，把手机拿远了一点，又拿近了一点。',
  '出分那天，家里的 Wi-Fi 像故意和你作对，刷新了五次才看见那串数字。',
  '你妈比你先看到分数，先在客厅里喊了一声，你才慢吞吞地从房间走出来。',
  '分数出来的那一刻，你脑子里先闪过的不是分数，是高三教室后墙上的倒计时。',
  '你一边看分数一边算排名，算完之后把手机扣在桌上，沉默了三秒。'
]

/** 录取通知的幽默评语 */
export function admissionJoke(prefIds, result, major, score) {
  const firstId = prefIds && prefIds[0]
  const first = firstId ? (majorById(firstId)?.name || firstId) : ''
  if (!result.adjusted) {
    if (result.rank === 1) {
      return '第一志愿投档成功。招生办的短信很短，只有三个字：拟录取。你盯着这三个字看了很久，才想起来给班主任发消息。'
    }
    return '第一志愿差了一点，第二/第三志愿稳稳接住了你。你安慰自己：平行志愿嘛，不丢人。'
  }
  const target = major?.name || '本专业'
  const was = first || '热门专业'
  const gap = result.gap || 0
  const lines = [
    '你的分数离第一志愿的参考线差了 ' + gap + ' 分。系统沉默了一下，把你调剂到了' + target + '。',
    '第一志愿填得很勇敢，分数也很有个性——你被调剂到了' + target + '。',
    '招生办老师看了你的志愿表，说这孩子有梦想，然后把你调剂到了' + target + '。',
    '你盯着 ' + was + ' 看了半天，最后收到了' + target + '的录取通知。人生就是这样，填志愿时以为是选专业，其实是专业选你。'
  ]
  return lines[Math.floor(Math.random() * lines.length)]
}

export const ALLOWANCE_TIERS = [
  {
    id: 'frugal',
    label: '节俭',
    amount: 1200,
    desc: '每月 1200。食堂基本盘够吃，但聚餐、球鞋和说走就走的旅行得先看余额。',
    emoji: '🥣'
  },
  {
    id: 'normal',
    label: '普通',
    amount: 1500,
    desc: '每月 1500。大部分青岛大学生的真实区间：正常吃饭、偶尔社交，月底要算一算。',
    emoji: '🍚'
  },
  {
    id: 'generous',
    label: '宽裕',
    amount: 1900,
    desc: '每月 1900。可以吃得均衡一点、偶尔健身，但也不是想买什么就买什么。',
    emoji: '🍱'
  }
]

/** 新生群 / 水群风味选项 */
export const NEWBIE_GROUP_OPTIONS = [
  { id: 'lurk', label: '潜水看群，先把群成员翻一遍', e: { experience: 1, mind: 1 }, f: 'newbie_lurk', note: '你翻完了五百条聊天记录，总结出三条情报：哪个食堂好吃、哪栋楼没空调、学长卖卡不能信。' },
  { id: 'chat', label: '热情水群，混个脸熟', e: { social: 2, experience: 1 }, f: 'newbie_chat', note: '你发了三张表情包，被同专业的同学认了出来。开学第一天就有人叫你外号。' },
  { id: 'ask', label: '认真提问：宿舍能带电脑吗？', e: { study: 1, experience: 1 }, f: 'newbie_ask', note: '群里七个人同时回复你，其中五个答案互相矛盾。最后你决定信那个说要买插排的。' },
  { id: 'sell', label: '差点被学长拉去卖手机卡', e: { experience: 2, anxiety: 1 }, f: 'newbie_card', note: '幸好你多问了一句，没交押金。你把那个「学长」的聊天记录截图保存，决定开学后提醒室友。' }
]

/** 暑假安排（开局） */
export const SUMMER_PLANS = [
  {
    id: 'rest',
    label: '在家躺平，把高三欠的觉补回来',
    e: { mind: 3, body: 2, study: -1 },
    money: 0,
    f: 'summer_rest',
    note: '你睡到自然醒，追完了两部剧，偶尔帮家里下楼拿快递。开学时你精神很好。'
  },
  {
    id: 'work',
    label: '打一份暑假工，自己赚生活费',
    e: { body: -2, experience: 2, social: 1 },
    money: 1800,
    f: 'summer_work',
    note: '你在奶茶店站了一个多月，学会了做二十种饮料，也学会了看见顾客催单时保持微笑。'
  },
  {
    id: 'travel',
    label: '和高中同学出去玩一趟',
    e: { experience: 3, social: 2, mind: 3, body: -1 },
    money: -800,
    needMoney: 0,
    f: 'summer_travel',
    note: '你们住青旅、坐夜车，在另一座城市的花销单上第一次自己签字。'
  },
  {
    id: 'study',
    label: '提前看看大一课程 / 学点技能',
    e: { study: 2, skill: 2 },
    money: -150,
    f: 'summer_study',
    note: '你买了本高数和英语四级词汇，虽然只看了三分之一，但开学时确实比同学熟一点。'
  }
]

/** 开学准备清单 */
export const PREP_OPTIONS = [
  {
    id: 'basic',
    label: '基础入学报到（被褥、盆、插排）',
    e: { mind: 1 },
    money: -200,
    note: '你在学校超市排了半小时队，买了一床还算厚实的被子和一个插排。'
  },
  {
    id: 'laptop',
    label: '添一台笔记本，顺便买教材',
    e: { study: 2, skill: 2, anxiety: 1 },
    money: -3200,
    f: 'has_laptop',
    note: '你终于有了自己的笔记本电脑。它不玩游戏，但能跑课程软件，也能在期末周成为宿舍的共享资源。'
  },
  {
    id: 'thrifty',
    label: '能省则省，找学长买二手',
    e: { experience: 1, mind: 1, social: 1 },
    money: 0,
    f: 'second_hand',
    note: '你花五十块买了个二手台灯，还从学长手里继承了半箱衣架。大学生活的开端，是学会用最少的钱把东西置办齐。'
  }
]
