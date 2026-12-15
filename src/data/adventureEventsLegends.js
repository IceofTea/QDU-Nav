/**
 * 青大模拟器 · 完整版校园传说事件
 * ---------------------------------------------------------------------------
 * 这些事件条件苛刻、带明显暗示，知道梗的玩家一眼就能判断该不该选。
 * 危险选项会直接进入「错误结局」，安全选项会留下传说 flag，收进结局册的
 * 「校园传说」页。所有故事均为校园传闻的虚构化处理，不指向具体个人。
 */

export const DETAIL_LEGEND_EVENTS = [
  {
    id: 'legend_bxs_2021', stage: [1], weight: 100, tags: ['legend', 'bad', 'nostalgia'],
    req: { yearMin: 2021, yearMax: 2021, major: ['cs', 'auto', 'electrical', 'material', 'textile', 'math'] },
    title: '博学楼小憩之隅',
    text: '11 月 3 日，晚上九点。你在博学楼复习高等数学，期中还有一周。群里忽然有人发了句「小憩之隅那边出事了」，几秒后又撤回。室友问你：「还去那个角落背书吗？那儿安静。」',
    choices: [
      { t: '换个亮堂的教室，命要紧', e: { study: 5, mind: 2 }, money: -30, f: 'bxs_avoid', note: '你收拾书包去了另一间教室。第二天听说，昨晚小憩之隅有人被通报了。' },
      { t: '去门口看一眼，不进去', e: { mind: -6, anxiety: 8 }, comp: -6, f: 'bxs_witness', note: '你走到小憩之隅门口，看见辅导员和保安已经在了。第二天学院通报批评，你被叫去写了情况说明。没有更坏的事发生，但那几天你路过博学楼都绕着走。' },
      { t: '绕到后面，翻进去看看', e: { mind: -2, anxiety: 10 }, badEnd: 'end_bxs', f: 'bxs_trespass', note: '你从侧门溜了进去。手电筒的光扫过来时，你才发现自己已经解释不清了。' }
    ]
  },
  {
    id: 'legend_hongyuan', stage: [1, 3, 4, 5], weight: 2, tags: ['legend', 'bad', 'life'],
    req: { yearMin: 2021 },
    title: '泓园的下水道',
    text: '暴雨下了一整夜。早上你下楼，发现泓园宿舍区门口积了一大片水，颜色不太对，味道也不太对。群里有人说「下水道又返水了」，有人已经挽起裤腿准备蹚过去。',
    choices: [
      { t: '绕远路，哪怕迟到', e: { body: 3, mind: 2 }, money: -30, f: 'hongyuan_detour', note: '你绕了一大圈，鞋是干的，课也没迟到。' },
      { t: '蹚过去，就几步路', e: { body: -3, mind: -5 }, badEnd: 'end_hongyuan', note: '你踩进水里，三秒后就知道那不是雨水。' },
      { t: '拍照发群，提醒大家', e: { social: 2, mind: 2 }, money: -30, f: 'hongyuan_reporter', note: '你的照片成了当天的群公告，学弟学妹叫你「泓园战地记者」。' }
    ]
  },
  {
    id: 'legend_hotpot', stage: [1, 2, 3, 4], weight: 2, tags: ['legend', 'bad', 'life'],
    title: '宿舍火锅',
    text: '降温了，室友从床底摸出一个小电锅，说今晚煮火锅。香味顺着门缝飘到走廊，宿管阿姨的脚步声由远及近。',
    choices: [
      { t: '赶紧关火，把锅藏起来', e: { mind: 2, social: 2, study: -1 }, f: 'hotpot_sober', note: '你们手忙脚乱地收拾，阿姨敲门时只看到四个正在学习的人。' },
      { t: '关上门，继续煮', e: { social: 4, body: -2 }, badEnd: 'end_hotpot', note: '门被敲响的时候，火锅刚好沸腾。' }
    ]
  },
  {
    id: 'legend_cheat', stage: [1, 2, 3, 4, 5, 6, 7], weight: 1, tags: ['legend', 'bad', 'study'],
    title: '考试周的小纸条',
    text: '考试周，图书馆座位全满。你复习到凌晨，发现邻座有人在往手心抄公式。他看了你一眼，压低声音说：「明天那门，要不要一起？」',
    choices: [
      { t: '拒绝，回去继续背', e: { study: 5, mind: 2 }, money: -60, f: 'exam_honest', note: '你摇了摇头。第二天考场上，你发现自己背的公式刚好用上了。' },
      { t: '答应，带小抄进考场', e: { study: -3, mind: -5 }, badEnd: 'end_cheat', note: '你把手心攥出了汗。监考老师停在你旁边时，你听见自己的心跳。' }
    ]
  },
  {
    id: 'legend_scam', stage: [1, 2, 3, 4, 5, 6, 7], weight: 1, tags: ['legend', 'bad', 'life'],
    title: '兼职刷单',
    text: '群里有人发兼职广告：「动动手指，日入三百，先交 99 元押金。」头像是个穿西装的年轻人，朋友圈里全是提车照片。你正好缺钱。',
    choices: [
      { t: '搜一下反诈案例', e: { study: 2, mind: 2 }, money: -30, f: 'scam_aware', note: '你搜到了同款话术，顺手在群里提醒了一句。' },
      { t: '举报并退群', e: { social: 2, mind: 2, study: -1 }, f: 'scam_reporter', note: '群很快被封了，你收到一条「谢谢提醒」。' },
      { t: '先交押金试试', e: { mind: -5 }, money: -99, badEnd: 'end_scam', note: '你转过去 99 元，对方又让你交 299 元「激活费」。' }
    ]
  },
  {
    id: 'legend_fish', stage: [1, 2, 3, 4], weight: 1, tags: ['legend', 'bad', 'life'],
    title: '剑湖垂钓',
    text: '傍晚的剑湖边，有人支起了鱼竿。你凑过去看，桶里已经有两条小鱼。保安的巡逻车正从远处慢慢开过来。',
    choices: [
      { t: '收起鱼竿，赶紧走', e: { body: -1, mind: 2, anxiety: -1 }, f: 'fish_escape', note: '你们拎着桶就跑，保安在后面喊了两句，没追。' },
      { t: '继续钓，反正没人管', e: { mind: -4, social: 2 }, badEnd: 'end_fish', note: '保安停在你们旁边，看了看桶，又看了看你们的学生证。' },
      { t: '提醒他们这里不让钓', e: { social: 2, mind: 2, study: -1 }, f: 'fish_watcher', note: '钓鱼的人收了竿，还跟你道了谢。' }
    ]
  }
]

/** 结局册「校园传说」页的条目；id 与事件 id 一致。 */
export const DETAIL_LEGENDS = [
  {
    id: 'legend_bxs_2021', emoji: '🚨', title: '博学楼小憩之隅',
    hint: '2021 级、工科、大一上、11 月 3 日晚上。听说那晚的通报，就知道该绕开哪里；门口看一眼会被通报，翻进去则是另一回事。',
    desc: '你在博学楼撞见了那晚的通报，也明白了有些热闹不能凑。'
  },
  {
    id: 'legend_hongyuan', emoji: '🚧', title: '泓园的下水道',
    hint: '泓园暴雨天，别蹚那滩颜色不对的水。',
    desc: '你见过泓园下水道返水的样子，从此下雨天宁愿绕远路。'
  },
  {
    id: 'legend_hotpot', emoji: '🍲', title: '宿舍火锅',
    hint: '宿舍里那口小电锅，香味太张扬。',
    desc: '你经历过宿管敲门、火锅沸腾的那一秒，也学会了什么叫安全用电。'
  },
  {
    id: 'legend_cheat', emoji: '📝', title: '考试周的小纸条',
    hint: '考试周有人递来「一起」的邀请。',
    desc: '你见过考场里最漫长的几分钟，也知道有些捷径其实是最远的路。'
  },
  {
    id: 'legend_scam', emoji: '📱', title: '兼职刷单',
    hint: '日入三百、先交押金——你懂的。',
    desc: '你见过群里那条「日入三百」的广告，也见过有人真的转了押金。'
  },
  {
    id: 'legend_fish', emoji: '🎣', title: '剑湖垂钓',
    hint: '剑湖的鱼不能钓，保安的巡逻车会来。',
    desc: '你见过剑湖边的鱼竿和巡逻车，知道这片湖里的鱼也是有「编制」的。'
  }
]
