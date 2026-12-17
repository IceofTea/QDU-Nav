/**
 * 青大模拟器 · 开局暑假（高考结束 → 录取 → 开学）
 * ---------------------------------------------------------------------------
 * 1. 配置页只选性别 / 入学年级 / 家乡；其余全部放进「高考后暑假」；
 * 2. 2020 级高考因疫情推迟到 7 月 10 日结束，其余年级按 6 月 10 日；
 * 3. 分数先显示「？？？」，玩家只选 1 个真想读的专业，再揭晓分数；
 *    不设平行志愿、不调剂，分数只决定「稳录 / 压线 / 差几分 / 捡漏」的开局心态；
 * 4. 生活费档位、助学贷款、新生群、暑假安排、毕业方向、开学准备都在暑假里选。
 *
 * 分数依据（2020 年山东新高考第一年，3+3 不分文理）：
 * - 山东省教育招生考试院：2020 山东普通类一段线 449、特殊类型招生控制线 532；
 * - 青岛大学本科招生信息网《青岛大学2020年山东省普通类常规批录取情况》(2020-08-21)：
 *   山东普通类计划 3677 人，最高分 647（参考位次 5376，出自临床医学 5+3 一体化，
 *   该专业最低分 615 / 位次 17773），最低分 566（位次 60041，纺织类）；
 * - 分专业最低分与位次取自青岛大学 2020 年山东分专业录取公开统计（见各专业行注释）。
 * 2020 年部分专业按大类招生，游戏取对应大类最低分；2021 年起分数线有浮动，
 * 游戏统一用「2020 年山东参考线」作为志愿参考（就像填志愿时看往年数据）。
 */
import { majorById } from './adventureMajors.js'

export const OPENING_CASH = 1500

/** 2020 年山东普通类常规批 · 青岛大学各专业（类）最低录取分。 */
export const MAJOR_ADMISSION_LINES = {
  cs: 587,         // 计算机类（计算机科学与技术、信息安全、物联网工程）587，位次 37677
  clinical: 604,   // 临床医学（五年制）604，位次 24354（5+3 一体化最低 615，位次 17773）
  law: 587,        // 法学 587，位次 37677
  econ: 578,       // 经济学类 578，位次 46631
  electrical: 584, // 电气工程及其自动化 584，位次 40517
  math: 580,       // 数学类 580，位次 44579
  auto: 580,       // 自动化 580，位次 44579
  pharm: 584,      // 药学 584，位次 40517
  english: 597,    // 英语 597，位次 29302
  chinese: 586,    // 汉语言文学 586，位次 38627
  material: 574,   // 材料类 574，位次 50872
  edu: 553,        // 小学教育：2020 普通类未单列，取省属公费师范生最低 553，位次 77418
  textile: 566,    // 纺织类 566，位次 60041（青大 2020 山东普通类最低分）
  music: 409       // 音乐学（理论方向）文化最低 409，专业最低 75.07；艺术类综合分录取
}

/** 2020 年山东对应最低位次（普通类）；艺术类不按普通类位次，记 0。 */
export const MAJOR_ADMISSION_RANKS = {
  cs: 37677,
  clinical: 24354,
  law: 37677,
  econ: 46631,
  electrical: 40517,
  math: 44579,
  auto: 44579,
  pharm: 40517,
  english: 29302,
  chinese: 38627,
  material: 50872,
  edu: 77418,
  textile: 60041,
  music: 0
}

/** 2020 年实际招生专业（类）名称，用于录取页说明。 */
export const MAJOR_ADMISSION_NAMES = {
  cs: '计算机类（计算机科学与技术、信息安全、物联网工程）',
  clinical: '临床医学（五年制）',
  law: '法学',
  econ: '经济学类',
  electrical: '电气工程及其自动化',
  math: '数学类',
  auto: '自动化',
  pharm: '药学',
  english: '英语',
  chinese: '汉语言文学',
  material: '材料类',
  edu: '小学教育（省属公费师范生）',
  textile: '纺织类',
  music: '音乐学（理论方向，文化线）'
}

/** 艺术类走综合分/专业成绩，分数与位次不套用普通类口径。 */
export const MAJOR_ADMISSION_ART = { music: true }

/** 2020 山东新高考公共参考数据。 */
export const GAOKAO_2020 = {
  year: 2020,
  province: '山东',
  mode: '夏季高考 · 综合改革（3+3，不分文理）',
  firstLine: 449,
  specialLine: 532,
  artCultureLine: 314,
  qduMin: 566,
  qduMinRank: 60041,
  qduMax: 647,
  qduMaxRank: 5376,
  qdu5plus3Line: 615,
  qdu5plus3Rank: 17773,
  qduMaxNote: '最高分 647 出自临床医学（5+3 一体化），该专业最低 615（位次 17773）',
  source: '青岛大学本科招生信息网 2020-08-21'
}

/** 2020 山东一分一段（部分锚点，分数降序 / 累计位次）；用于把分数换算成全省位次。 */
const RANK_ANCHORS_2020 = [
  [650, 4680], [647, 5376], [640, 7270], [630, 10776], [620, 15164],
  [615, 17773], [610, 20628], [608, 21845], [607, 22419], [604, 24354],
  [603, 24984], [600, 27082], [599, 27808], [597, 29302], [594, 31720],
  [592, 33299], [589, 35860], [587, 37677], [586, 38627], [585, 39575],
  [584, 40517], [583, 41499], [582, 42513], [580, 44579], [578, 46631],
  [577, 47662], [574, 50872], [570, 55330], [569, 56503], [566, 60041],
  [560, 67749], [556, 73215], [554, 75979], [550, 81768], [535, 105659],
  [532, 110794], [449, 272673]
]

/** 分数 → 2020 山东综合改革全省位次（线性插值）；低于一段线返回 0。 */
export function scoreRank2020(score) {
  const s = Math.max(150, Math.min(750, Number(score) || 0))
  if (s < 449) return 0
  const top = RANK_ANCHORS_2020[0]
  if (s >= top[0]) return Math.max(1, Math.round(top[1] - (s - top[0]) * 300))
  for (let i = 0; i < RANK_ANCHORS_2020.length - 1; i++) {
    const hi = RANK_ANCHORS_2020[i]
    const lo = RANK_ANCHORS_2020[i + 1]
    if (s <= hi[0] && s >= lo[0]) {
      const t = (hi[0] - s) / (hi[0] - lo[0])
      return Math.round(hi[1] + (lo[1] - hi[1]) * t)
    }
  }
  return RANK_ANCHORS_2020[RANK_ANCHORS_2020.length - 1][1]
}

export function admissionLineOf(major) {
  if (!major) return 560
  return Number(MAJOR_ADMISSION_LINES[major.id] ?? 560)
}

export function admissionRankOf(majorOrId) {
  const id = typeof majorOrId === 'string' ? majorOrId : majorOrId?.id
  return Number(MAJOR_ADMISSION_RANKS[id] || 0)
}

export function admissionNameOf(majorOrId) {
  const id = typeof majorOrId === 'string' ? majorOrId : majorOrId?.id
  return MAJOR_ADMISSION_NAMES[id] || ''
}

export function isArtAdmission(majorOrId) {
  const id = typeof majorOrId === 'string' ? majorOrId : majorOrId?.id
  return !!MAJOR_ADMISSION_ART[id]
}

/**
 * 高考出分：分数围绕你选的专业 2020 年山东参考线上下浮动。
 * 多数落在线上 0~25 分，也可能压线、低几分或捡漏（-12~+30）。
 * 玩家先选专业、后看分，所以分数不决定能不能进，只决定开局心态。
 */
export function rollGaokaoScore(majorId) {
  const line = Number(MAJOR_ADMISSION_LINES[majorId] ?? 560)
  const swing = Math.round(-12 + Math.random() * 42)
  return Math.max(380, Math.min(680, line + swing))
}

export function admissionGap(score, majorId) {
  return (Number(score) || 0) - Number(MAJOR_ADMISSION_LINES[majorId] ?? 560)
}

/** 分数与专业线的相对位置。不调剂，只影响开局心态和一点属性。 */
export function admissionVerdict(score, majorId) {
  const gap = admissionGap(score, majorId)
  if (gap >= 14) {
    return {
      id: 'safe', label: '稳录', tone: 'safe', gap,
      e: { mind: 2, study: 1, anxiety: -1, social: -1 },
      line: '你的分数高出这个专业 2020 年在山东的最低线一大截，录取短信来得很早。亲戚问起来，你妈说话的声音都比平时大一点。'
    }
  }
  if (gap >= 0) {
    return {
      id: 'match', label: '压线进', tone: 'match', gap,
      e: { study: 2, anxiety: 1, mind: -1 },
      line: '分数刚好压在 2020 年这个专业在山东的最低线上。你查了三遍录取结果，才确认那个专业后面写的是「拟录取」。'
    }
  }
  if (gap >= -6) {
    return {
      id: 'close', label: '差几分，还是进了', tone: 'close', gap,
      e: { study: 2, anxiety: 2, mind: -1 },
      line: '你比 2020 年参考线低了几分。今年这个专业在山东的投档线略降，你还是有惊无险地进了。'
    }
  }
  return {
    id: 'lucky', label: '捡漏进', tone: 'lucky', gap,
    e: { study: 3, anxiety: 3, mind: -2 },
    line: '比 2020 年参考线低了一截，家里已经开始劝你「看看别的学校」。最后录取结果出来，今年这个专业在山东的排位比往年松了一些，你居然真的被接住了。'
  }
}

export const GAOKAO_REACTIONS = [
  '查分页面转了三圈才出来。你深吸一口气，把手机拿远了一点，又拿近了一点。',
  '出分那天，家里的 Wi-Fi 像故意和你作对，刷新了五次才看见那串数字。',
  '你妈比你先看到分数，先在客厅里喊了一声，你才慢吞吞地从房间走出来。',
  '分数出来的那一刻，你脑子里先闪过的不是分数，是高三教室后墙上的倒计时。',
  '你一边看分数一边算排名，算完之后把手机扣在桌上，沉默了三秒。',
  '2020 年是山东新高考第一年，不分文理。查分页面先让你确认选科，再跳出总分。',
  '7 月 26 日下午，山东的查分通道开了。你盯着屏幕，先看到一段延迟，才看到那串数字。'
]

/** 录取通知评语：只写你和这个专业正式对上眼的那一刻。 */
export function admissionJoke(major, score, verdict) {
  const name = major?.name || '这个专业'
  const gap = Math.abs(Number(verdict?.gap) || 0)
  if (verdict?.id === 'safe') {
    return '录取通知书到得比同学都早。你把它放在桌上，看了很久，才想起来给班主任发消息：「老师，我录到' + name + '了。」'
  }
  if (verdict?.id === 'match') {
    return '压线进' + name + '，属于查分那天最不敢想、选专业时又最想赌一把的结果。你把录取页面截了图，存进一个叫「以后」的相册。'
  }
  if (verdict?.id === 'close') {
    return '比 2020 年参考线低了 ' + gap + ' 分，你本来已经做好去复读班试听的准备。最后录取结果出来，招生办只回了一句：今年线降了。你盯着屏幕，半天没说出话。'
  }
  return '差 ' + gap + ' 分还能进' + name + '，你一度怀疑是不是系统出了问题。后来你才听说，今年这个专业在山东的计划比往年多放了几个名额。你决定不追问，先把通知书收好。'
}

/**
 * 开学前的毕业大方向：只定一个「先往哪边走」的意向，
 * 不是终身合同。之后学期里的事件仍然可以改路线，但开局会带一点惯性。
 */
export const STARTUP_DIRECTIONS = [
  {
    id: 'baoyan', label: '冲保研', emoji: '🏅',
    desc: '从大一开始盯绩点、综测和科研。前期累一点，但选择权会更多。',
    e: { study: 2, anxiety: 1, body: -1, social: -1 },
    route: 'baoyan', f: 'intent_baoyan',
    note: '你把「保研」两个字写在便签上，贴在书桌前。爸妈没多问，只说「别把自己逼太紧」。'
  },
  {
    id: 'kaoyan', label: '考研', emoji: '📖',
    desc: '把专业课和英语的基础打牢，大三再决定考本校还是外校。',
    e: { study: 2, social: -1, mind: -1 },
    route: 'kaoyan_self', f: 'intent_kaoyan',
    note: '你下载了一个倒计时 App，把目标日期设成三年后的 12 月。那一刻你觉得它很远，后来才知道会很快。'
  },
  {
    id: 'job', label: '就业', emoji: '💼',
    desc: '早点攒项目、实习和简历。成绩不用拉满，但得有拿得出手的东西。',
    e: { skill: 2, study: -1, social: 1 },
    route: 'job', f: 'intent_job',
    note: '你在新生群里问「什么时候能开始实习」，学长回：「先活过军训再说。」你把这句玩笑记了下来。'
  },
  {
    id: 'gongkao', label: '考公 / 编制', emoji: '🏛️',
    desc: '学生工作、志愿时长和表达能力的权重会更高，专业课也别落下。',
    e: { social: 2, skill: 1, study: -1 },
    route: 'job', f: 'intent_gongkao',
    note: '家里饭桌上第一次聊起「稳定」两个字。你没有反驳，也没有立刻答应，只把考公资料加进了收藏夹。'
  },
  {
    id: 'undecided', label: '还没想好', emoji: '🌫️',
    desc: '先不给自己上锁。多试几件事，等大二再定也来得及。',
    e: { mind: 2, anxiety: -1, experience: 1, study: -1 },
    route: '', f: 'intent_undecided',
    note: '亲戚问毕业想干什么，你说「还没想好」。这句话说出口时有点心虚。'
  }
]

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
  { id: 'lurk', label: '潜水看群，先把群成员翻一遍', e: { experience: 1, mind: 1, social: -1 }, f: 'newbie_lurk', note: '你翻完了五百条聊天记录，总结出三条情报：哪个食堂好吃、哪栋楼没空调、学长卖卡不能信。只是开学后，群里没人认得你的头像。' },
  { id: 'chat', label: '热情水群，混个脸熟', e: { social: 2, experience: 1, study: -1 }, f: 'newbie_chat', note: '你发了三张表情包，被同专业的同学认了出来。代价是那个下午的单词计划又往后挪了一页。' },
  { id: 'ask', label: '认真提问：宿舍能带电脑吗？', e: { study: 1, experience: 1, social: -1 }, f: 'newbie_ask', note: '群里七个人同时回复你，其中五个答案互相矛盾。最后你决定信那个说要买插排的，也被顺带调侃了一句「新来的吧」。' },
  { id: 'sell', label: '差点被学长拉去卖手机卡', e: { experience: 2, anxiety: 1, mind: -1 }, f: 'newbie_card', note: '幸好你多问了一句，没交押金。你把那个「学长」的聊天记录截图保存，决定开学后提醒室友。' }
]

/** 暑假安排（开局） */
export const SUMMER_PLANS = [
  {
    id: 'rest',
    label: '在家躺平，把高三欠的觉补回来',
    e: { mind: 3, body: 2, study: -1, social: -1 },
    money: 0,
    f: 'summer_rest',
    note: '你睡到自然醒，追完了两部剧，偶尔帮家里下楼拿快递。开学时你精神很好，只是高中同学群里的聚会照片，你一张都没出现在里面。'
  },
  {
    id: 'work',
    label: '打一份暑假工，自己赚生活费',
    e: { body: -2, experience: 2, social: 1, study: -1 },
    money: 1800,
    f: 'summer_work',
    note: '你在奶茶店站了一个多月，学会了做二十种饮料，也学会了看见顾客催单时保持微笑。回家倒头就睡，书一页没翻。'
  },
  {
    id: 'travel',
    label: '和高中同学出去玩一趟',
    e: { experience: 3, social: 2, mind: 3, body: -1, study: -1 },
    money: -800,
    needMoney: 0,
    f: 'summer_travel',
    note: '你们住青旅、坐夜车，在另一座城市的花销单上第一次自己签字。回来时行李箱多了一堆纪念品，预习计划一个字没动。'
  },
  {
    id: 'study',
    label: '提前看看大一课程 / 学点技能',
    e: { study: 2, skill: 2, social: -1, mind: -1 },
    money: -150,
    f: 'summer_study',
    note: '你买了本高数和英语四级词汇，虽然只看了三分之一，但开学时确实比同学熟一点。同学约的两次聚会，你都推了。'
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
    e: { experience: 1, mind: 1, social: 1, study: -1 },
    money: 0,
    f: 'second_hand',
    note: '你花五十块买了个二手台灯，还从学长手里继承了半箱衣架。大学生活的开端，是学会用最少的钱把东西置办齐。只是那本缺了页的旧教材，后来让你在第一章多花了点时间。'
  }
]
