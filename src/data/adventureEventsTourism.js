/**
 * 青大模拟器 · 完整版「青岛城市探索」随机事件
 * ---------------------------------------------------------------------------
 * 中山公园樱花、五四广场、石老人海蚀柱、海军节、栈桥八大关、崂山、台东夜市。
 * 主要提升心态 / 阅历，消耗生活费；部分事件按学期与真实年份触发。
 */

export const DETAIL_TOURISM_EVENTS = [
  {
    id: 'tour_cherry', stage: [2, 4, 6, 8], month: [1, 2], weight: 5, tags: ['tourism', 'life', 'mind'],
    title: '中山公园的樱花',
    text: '清明前后，中山公园的樱花开了。地铁 3 号线挤满了去看花的人，朋友圈开始被粉色刷屏。室友说：「再不去就谢了。」',
    choices: [
      { t: '坐地铁去看樱花', e: { mind: 7, experience: 5, body: 2 }, money: -40, f: 'cherry_blossom', note: '你在樱花大道走了很久，照片拍了几十张，最后只发了三张。' },
      { t: '避开人流，去八大关走走', e: { mind: 5, social: 3, experience: 4 }, money: -30, f: 'badaguan', note: '八大关的海风比花还舒服。你们在一栋老房子前拍了张合影。' },
      { t: '在图书馆自习，错峰再说', e: { study: 4, mind: 2 }, f: 'cherry_skip', note: '你听着窗外的风声背单词，觉得春天也可以等一等。' }
    ]
  },
  {
    id: 'tour_may_fourth', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 3, tags: ['tourism', 'life', 'mind'],
    title: '五四广场的灯光',
    text: '晚上的五四广场灯火通明，奥帆中心的楼体秀一轮接一轮。海边风很大，拍照的人排到了栏杆边。你忽然想起「五月的风」这个雕塑的名字。',
    choices: [
      { t: '挤到前排看灯光秀', e: { mind: 6, experience: 4, social: 2 }, money: -30, f: 'may_fourth', note: '灯光亮起来的时候，周围人一起「哇」了一声，你也跟着笑了。' },
      { t: '沿着海边走到奥帆中心', e: { body: 4, mind: 6, experience: 5 }, f: 'coast_walk', note: '你们吹着海风走了很久，聊了四年里没来得及聊的事。' },
      { t: '在宿舍赶作业，下次再去', e: { study: 4, anxiety: 1 }, f: 'may_fourth_skip', note: '你听着窗外的风声写完了作业，心里留了一点遗憾。' }
    ]
  },
  {
    id: 'tour_shilaoren', stage: [1, 3, 5, 7], month: [2], weight: 6, tags: ['nostalgia', 'tourism', 'calendar'],
    req: { yearMin: 2019, yearMax: 2022, calendarYear: 2022 },
    title: '石老人海蚀柱',
    text: '2022 年 10 月 3 日凌晨 4 点 10 分左右，石老人海蚀柱坍塌了。你早上醒来，手机里全是那张「老人不见了」的照片。宿舍群沉默了很久，有人说还没去看过。',
    choices: [
      { t: '天亮后去海边看看', e: { mind: 7, experience: 8, body: -2 }, money: -20, f: 'shilaoren_witness', note: '海面上只剩一截基座。你站了很久，觉得有些风景真的等不了。' },
      { t: '把消息转给朋友，约一次海边', e: { social: 4, mind: 5, experience: 3 }, f: 'shilaoren_share', note: '你们约好周末去石老人，哪怕只剩海。' },
      { t: '只在新闻里看过，继续上课', e: { study: 3, mind: 1 }, f: 'shilaoren_news', note: '你划走了新闻。很多年后，你还会想起自己没去过。' }
    ]
  },
  {
    id: 'tour_navy_day', stage: [2, 4, 6, 8], month: [2], weight: 4, tags: ['tourism', 'life', 'social'],
    req: { yearMin: 2022 },
    title: '海军节舰艇开放日',
    text: '4 月下旬，青岛港的舰艇开放日开放预约。宿舍群里有人定了三个闹钟，有人已经在研究参观路线。预约名额几分钟就没了，海风里全是兴奋的讨论。',
    choices: [
      { t: '定闹钟抢预约', e: { social: 3, experience: 7, mind: 5 }, money: -30, f: 'navy_day', note: '你抢到了名额，站在甲板上看海，第一次觉得「海军城」三个字这么具体。' },
      { t: '报名当志愿者', e: { social: 6, experience: 5, body: -2 }, f: 'navy_volunteer', note: '你负责引导游客，忙了一天，但听到了很多舰艇上的故事。' },
      { t: '人太多，下次再去', e: { mind: 1, study: 2 }, f: 'navy_miss', note: '你在朋友圈看完了别人的九宫格，默默点了个赞。' }
    ]
  },
  {
    id: 'tour_zhanqiao', stage: [1, 2, 3, 4], month: [1, 3, 4], weight: 3, tags: ['tourism', 'life', 'mind'],
    title: '栈桥的海鸥',
    text: '冬天的栈桥挤满了喂海鸥的人。你买了一袋面包，刚伸出手，一只海鸥就俯冲下来，把面包叼走了。旁边的游客笑出了声。',
    choices: [
      { t: '继续喂，拍到满意为止', e: { mind: 5, experience: 4, body: 2 }, money: -20, f: 'zhanqiao', note: '你拍到了海鸥停在栏杆上的照片，发朋友圈收获了很多赞。' },
      { t: '沿着海岸走到八大关', e: { mind: 6, social: 3, experience: 4 }, money: -30, f: 'badaguan_walk', note: '你们从栈桥走到八大关，路过很多拍婚纱照的人。' },
      { t: '在附近吃碗馄饨就回', e: { mind: 3, body: 3, experience: 1 }, money: -25, f: 'zhanqiao_food', note: '热馄饨下肚，海风也没那么冷了。' }
    ]
  },
  {
    id: 'tour_laoshan', stage: [3, 4, 5, 6], weight: 2, tags: ['tourism', 'body', 'mind'],
    title: '爬崂山',
    text: '周末，班里组织去崂山。有人想爬完全程，有人只想坐缆车看海。你看了看自己的运动鞋，又看了看天气预报。',
    choices: [
      { t: '和室友一起爬上去', e: { body: -2, mind: 7, experience: 6, social: 3 }, money: -100, f: 'laoshan_hike', note: '登顶的时候雾刚好散开，海和山一起出现在眼前，你们都安静了。' },
      { t: '坐缆车上去，留点体力', e: { mind: 5, experience: 4, body: 1 }, money: -180, f: 'laoshan_cable', note: '缆车从海面上方经过，你拍了一段视频，配乐选了《山海》。' },
      { t: '下次一定，先在宿舍休息', e: { study: 2, mind: 1, anxiety: -1 }, f: 'laoshan_skip', note: '你在宿舍睡到中午，醒来看到群里全是山顶的照片。' }
    ]
  },
  {
    id: 'tour_taidong', stage: [2, 3, 4, 5, 6], weight: 3, tags: ['tourism', 'life', 'social'],
    title: '台东夜市',
    text: '台东的夜市亮到很晚。烤鱿鱼、炸串、锅包肉、酸梅汤，每个摊前都排着队。室友说：「来青岛两年了，还没认真逛过台东。」',
    choices: [
      { t: '从头吃到尾', e: { mind: 6, social: 4, body: 1 }, money: -80, f: 'taidong_food', note: '你们吃到走不动，最后打车回学校，路上还在讨论哪家最好吃。' },
      { t: '只逛不买，感受烟火气', e: { mind: 4, experience: 3 }, money: -10, f: 'taidong_walk', note: '你举着手机拍了很多照片，觉得这座城市终于有了生活气。' },
      { t: '太远了，点个外卖', e: { mind: 2, body: 2 }, money: -30, f: 'taidong_delivery', note: '外卖到了，味道还不错，但总觉得少了点什么。' }
    ]
  }
]
