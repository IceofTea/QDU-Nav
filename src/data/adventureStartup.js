/**
 * 青大模拟器 · 开局暑假（高考结束 → 录取 → 开学）
 * ---------------------------------------------------------------------------
 * 1. 配置页只选性别 / 入学年级 / 家乡；其余全部放进「高考后暑假」；
 * 2. 2020 级高考因疫情推迟到 7 月 10 日结束，其余年级按 6 月 10 日；
 * 3. 分数先显示「？？？」，玩家只选 1 个真想读的专业，再揭晓分数；
 *    不设平行志愿、不调剂，分数只决定「稳录 / 压线 / 捡漏」的开局心态；
 * 4. 生活费档位、助学贷款、新生群、暑假安排、毕业方向、开学准备都在暑假里选。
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

/**
 * 高考出分：分数围绕你选的专业参考线上下浮动。
 * 玩家先选专业、后看分，所以分数不再决定「能不能进这个专业」，
 * 只决定你是稳稳录上、压线进来，还是捡了个漏。
 */
export function rollGaokaoScore(majorId) {
  const line = Number(MAJOR_ADMISSION_LINES[majorId] ?? 560)
  // 多数落在线上 0~35 分，偶尔低 20 分左右：有稳录，也有惊险。
  const swing = Math.round(-20 + Math.random() * 58)
  return Math.max(480, Math.min(692, line + swing))
}

export function admissionGap(score, majorId) {
  return (Number(score) || 0) - Number(MAJOR_ADMISSION_LINES[majorId] ?? 560)
}

/** 分数与专业线的相对位置。不调剂，只影响开局心态和一点属性。 */
export function admissionVerdict(score, majorId) {
  const gap = admissionGap(score, majorId)
  if (gap >= 18) {
    return {
      id: 'safe', label: '稳录', tone: 'safe', gap,
      e: { mind: 2, study: 1, anxiety: -1, social: -1 },
      line: '分数高出参考线一截，录取短信来得很早。亲戚问起来，你妈说话的声音都比平时大一点。'
    }
  }
  if (gap >= 0) {
    return {
      id: 'match', label: '压线进', tone: 'match', gap,
      e: { study: 2, anxiety: 1, mind: -1 },
      line: '分数刚好压着参考线。你查了三遍录取结果，才确认那个专业后面写的是「拟录取」。'
    }
  }
  if (gap >= -12) {
    return {
      id: 'close', label: '差一点，还是进了', tone: 'close', gap,
      e: { study: 2, anxiety: 2, mind: -1 },
      line: '你比往年参考线低了几分。今年学校在山东的投档线整体下移，你还是有惊无险地进了这个专业。'
    }
  }
  return {
    id: 'lucky', label: '捡漏进', tone: 'lucky', gap,
    e: { study: 3, anxiety: 3, mind: -2 },
    line: '分数离往年参考线差了一截，家里已经开始劝你「看看别的学校」。最后录取结果出来，你居然真的被这个专业接住了。'
  }
}

export const GAOKAO_REACTIONS = [
  '查分页面转了三圈才出来。你深吸一口气，把手机拿远了一点，又拿近了一点。',
  '出分那天，家里的 Wi-Fi 像故意和你作对，刷新了五次才看见那串数字。',
  '你妈比你先看到分数，先在客厅里喊了一声，你才慢吞吞地从房间走出来。',
  '分数出来的那一刻，你脑子里先闪过的不是分数，是高三教室后墙上的倒计时。',
  '你一边看分数一边算排名，算完之后把手机扣在桌上，沉默了三秒。'
]

/** 录取通知评语：不再提平行志愿和调剂，只写你和这个专业正式对上眼的那一刻。 */
export function admissionJoke(major, score, verdict) {
  const name = major?.name || '这个专业'
  const gap = Math.abs(Number(verdict?.gap) || 0)
  if (verdict?.id === 'safe') {
    return '录取通知书到得比同学都早。你把它放在桌上，看了很久，才想起来给班主任发消息：「老师，我录到' + name + '了。」'
  }
  if (verdict?.id === 'match') {
    return '压线进' + name + '，属于查分那天最不敢想、填志愿时又最想赌一把的结果。你把录取页面截了图，存进一个叫「以后」的相册。'
  }
  if (verdict?.id === 'close') {
    return '比参考线低了 ' + gap + ' 分，你本来已经做好去复读班试听的准备。最后录取结果出来，招生办只回了一句：今年线降了。你盯着屏幕，半天没说出话。'
  }
  return '差 ' + gap + ' 分还能进' + name + '，你一度怀疑是不是系统出了问题。后来你才听说，今年这个专业在山东扩了几个名额。你决定不追问，先把通知书收好。'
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
