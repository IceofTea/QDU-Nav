/**
 * 青大模拟器 · 校园生活扩展事件
 * ---------------------------------------------------------------------------
 * 卖校园卡 / 卖被褥、四六级报名、宿舍作息与冲突、刮刮乐、法定假日去向、
 * 2022-12-04 浮山西院操场夜跑、2022 级延迟军训。
 * 这些事件由 adventureEvents.js 合并进随机池或固定月份。
 */

export const DETAIL_CAMPUS_EVENTS = [
  /* ---------------- 新生生意 ---------------- */
  {
    id: 'cal_sell_card', stage: [3, 5, 7, 9], month: [1], weight: 9,
    tags: ['monthly', 'money', 'social', 'life'],
    title: '校门口的手机卡',
    text: '九月，新生拖着箱子从校门口进来。几个“学长”支起小桌，桌上摆着运营商的新生手机卡：办一张返 80，卖一张赚 120。有人把二维码举到你面前：「学弟，帮个忙，就差三张。」你看了看自己这个月的生活费。',
    choices: [
      { t: '跟着卖卡，一中午赚 180', e: { social: 2, anxiety: 3 }, money: 180, f: 'card_seller', seller: 'card', note: '你站在太阳底下扫了一中午码，赚到钱的那一刻挺开心，回宿舍却不太想说话。' },
      { t: '只帮新生指路，不碰卡', e: { social: 2, mind: 2, study: -1 }, f: 'card_helper', note: '你帮两个新生找到了宿舍楼，他们说了好几声谢谢。' },
      { t: '提醒新生别急着办卡', e: { mind: 2, social: 2, body: -1 }, f: 'card_report', note: '你告诉新生先去营业厅问清楚套餐。旁边的“学长”瞪了你一眼，你假装没看见。' }
    ]
  },
  {
    id: 'cal_sell_quilt', stage: [3, 5, 7, 9], month: [1], weight: 8,
    tags: ['monthly', 'money', 'body', 'life'],
    title: '被褥生意',
    text: '新生报到那几天，校外的被褥摊把货车直接开到了路口。一床进价 60，卖给新生 160，说是“学校指定”。有人拉你一起干，负责在宿舍楼下接货、搬上楼。你摸了摸自己那床用了两年的被子。',
    choices: [
      { t: '进十床，卖完赚 320', e: { body: -3, mind: -4, anxiety: 4 }, money: 320, f: 'quilt_seller', seller: 'quilt', note: '你在楼下站了两天，搬被子搬到手臂发酸。钱是赚到了，但有个新生问你“学长，这真是学校发的吗”，你没敢看他的眼睛。' },
      { t: '只帮忙搬货，赚 80', e: { body: -2, social: 2 }, money: 80, f: 'quilt_helper', note: '你搬了十几床被子上楼，赚了点辛苦钱，晚上倒头就睡。' },
      { t: '不参与，提醒新生去正规商店', e: { mind: 2, social: 2, anxiety: 1 }, money: 0, f: 'quilt_smart', note: '你带一个新生去了学校超市，他买完被子说：“学长你人真好。”' }
    ]
  },

  /* ---------------- 四六级 ---------------- */
  {
    id: 'cet_signup', stage: [2, 3, 4, 5, 6, 7, 8], month: [1], weight: 24,
    repeatable: true, req: { notSemester: [[2019, 2]] }, tags: ['monthly', 'study', 'exam', 'cet'],
    title: '四六级报名',
    text: '班级群弹出四六级报名通知：报名费 32 元，考场分浮山和金家岭两个校区，名额有限，先到先得。群里瞬间刷了几十条消息：「金家岭四级还有吗？」「浮山六级谁抢到了？」你打开报名页面，登录框转了很久。',
    choices: [
      { t: '报四级，先把这个证拿下', e: { study: 3, anxiety: 1 }, cet: 'cet4', note: '你盯着报名页面，手心有点出汗。' },
      { t: '报六级，冲一次高分', e: { study: 4, anxiety: 2 }, cet: 'cet6', note: '你翻出上次四级的成绩单，决定再试一次。' },
      { t: '这次不报，先把专业课稳住', e: { study: 2, mind: 2 }, f: 'cet_skip', note: '你关掉报名页面，把时间留给了专业课。' }
    ]
  },

  /* ---------------- 宿舍作息与冲突 ---------------- */
  {
    id: 'dorm_plan', stage: [1, 2, 3, 4, 5, 6, 7, 8], month: [1], weight: 30,
    repeatable: true, tags: ['monthly', 'life', 'social', 'dorm'],
    title: '新学期的作息表',
    text: '开学第一周，宿舍四个人难得坐下来开了个“卧谈会”。有人要考研，想十一点熄灯；有人打游戏，凌晨一点还在语音；有人早睡浅眠，翻个身都能醒。大家看着你，等你先表态。',
    choices: [
      { t: '早睡早起，十一点前上床', e: { body: 3, mind: 2, study: 2, social: -2 }, dormPlan: 'early', f: 'dorm_early', note: '你把闹钟调到六点半，室友说“你坚持不了一周”，你决定试试。' },
      { t: '正常作息，十二点左右睡', e: { body: 1, mind: 1, study: 1, social: 2, anxiety: 1 }, dormPlan: 'normal', f: 'dorm_normal', note: '你们约好十二点后戴耳机、关大灯，至少表面达成了和平。' },
      { t: '晚睡党，一点后才是我的时间', e: { skill: 3, study: 2, body: -2, anxiety: 2 }, dormPlan: 'late', f: 'dorm_late', note: '夜里安静，你写代码、刷题、看视频，效率高得让自己心虚。' }
    ]
  },
  {
    id: 'dorm_conflict_early', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 11,
    repeatable: true, req: { dormPlan: ['early'] }, tags: ['monthly', 'life', 'social', 'dorm'],
    title: '凌晨一点的键盘声',
    text: '你十一点上了床，翻到十二点半还没睡着。对面床的室友戴着耳机打游戏，键盘敲得噼里啪啦，偶尔还压低声音喊一句「上上上」。你盯着天花板，听见自己的心跳越来越响。',
    choices: [
      { t: '掀开床帘，好好说一次', e: { social: 3, mind: 2, anxiety: -1, body: -1 }, dormMood: 4, f: 'dorm_talk', note: '你尽量平静地说完，室友愣了一下，把键盘换成了静音款。第二天他还给你带了杯豆浆。' },
      { t: '忍不住吵一架', e: { social: -3, mind: 3, anxiety: 5, body: -2 }, dormMood: -12, f: 'dorm_fight', note: '那口气是出了，但你们声音越来越大，最后全宿舍都醒了。第二天谁也没理谁，宿舍安静得可怕。' },
      { t: '戴上耳塞，忍到天亮', e: { social: 1, mind: -2, anxiety: 3, body: -2, study: 1 }, dormMood: -5, f: 'dorm_endure', note: '你没撕破脸，戴上耳塞，还是能听见键盘声。索性把明天的预习看了，第二天上课困得直点头。' },
      { t: '去找辅导员调宿舍', e: { social: -2, anxiety: -2, mind: 1, body: 1, study: 1 }, dormMood: 2, f: 'dorm_counselor', note: '辅导员没有立刻同意调宿，但把四个人叫去聊了一次。回到宿舍，键盘声确实小了一点，你也终于睡了个整觉。' }
    ]
  },
  {
    id: 'dorm_conflict_late', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 10,
    repeatable: true, req: { dormPlan: ['late'] }, tags: ['monthly', 'life', 'social', 'dorm'],
    title: '被早睡室友敲墙',
    text: '凌晨一点，你正打到关键一局，耳机里队友喊得正凶。隔壁床的室友翻了个身，床板响了一声；过了一会儿，他伸手敲了敲床沿：「哥们，能不能小点声？明天早八。」你看了看屏幕，又看了看他。',
    choices: [
      { t: '关掉语音，把声音压到最低', e: { social: 2, mind: 1, anxiety: -1, body: -1 }, dormMood: 4, f: 'dorm_quiet', note: '你把游戏静音，打字跟队友说「宿舍有人睡了」。那一局输了，但你睡得很踏实。' },
      { t: '嘴上答应，继续打到两点', e: { mind: 2, social: -3, anxiety: 3, body: -2 }, dormMood: -9, f: 'dorm_ignore', note: '你嘴上说「马上马上」，又开了一局。第二天室友没跟你说话。' },
      { t: '搬去楼道打完这一把', e: { body: -3, mind: 2, skill: 2, social: 1 }, dormMood: 2, f: 'dorm_hallway', note: '楼道里信号不好，你蹲在墙角打完，居然还赢了。回宿舍时手脚冰凉，但心里有点爽。' },
      { t: '点份夜宵，请室友一起吃', e: { social: 4, mind: 2, body: 1 }, money: -35, dormMood: 6, f: 'dorm_snack', note: '一份炸串把两个人拉回了同一张桌子。室友说「下次别打了」，你说「尽量」。' }
    ]
  },

  /* ---------------- 彩票 ---------------- */
  {
    id: 'lottery_scratch', stage: [1, 2, 3, 4, 5, 6, 7, 8], month: [2, 3, 4], weight: 9,
    repeatable: true, tags: ['monthly', 'money', 'social', 'life'],
    title: '楼下彩票店的刮刮乐',
    text: '室友从楼下彩票店回来，手里举着一张刮刮乐：「中了二十！走走走，再买一张。」店里挂着一排红红绿绿的刮刮乐，十元、二十元、五十元都有。老板说：「学生啊，娱乐为主，别上头。」',
    choices: [
      { t: '不买，站旁边看他们刮', e: { mind: 2, social: 1 }, f: 'lottery_watch', note: '队友刮了三张，中了十块，笑得像捡了钱。你算了算概率，决定把钱留给晚饭。' },
      { t: '来一张 10 块的', e: { mind: 1, experience: 1 }, money: -10, lottery: 10, f: 'lottery_10', note: '你刮开第一张，手指停在最后一个数字上。' },
      { t: '来一张 20 块的', e: { mind: 2, anxiety: 1, experience: 1 }, money: -20, lottery: 20, f: 'lottery_20', note: '你挑了张印着“好运十倍”的，老板说这张卖得最好。' },
      { t: '来一张 50 块的，搏一把', e: { mind: 2, anxiety: 2, experience: 2 }, money: -50, lottery: 50, f: 'lottery_50', note: '你扫码付了五十，室友吹了声口哨。你刮得很慢，像在拆一个不太敢打开的盲盒。' }
    ]
  },

  /* ---------------- 法定假日：回家 / 留青 ---------------- */
  {
    id: 'cal_holiday_trip', stage: [2, 4, 6, 8], month: [2], weight: 22,
    repeatable: true, tags: ['monthly', 'life', 'tourism', 'money'],
    title: '小长假到了',
    text: '清明连着周末，四月的青岛开始变绿。宿舍群里分成三派：回家的、留青玩的、在图书馆补作业的。你打开 12306，又看了看收藏夹里没去过的那些地方。',
    choices: [
      { t: '回家，吃几天家里的饭', e: { mind: 5, body: 3, social: 2, study: -1 }, homeTrip: true, f: 'holiday_home', note: '你拖着箱子回到家，桌上已经摆好了你爱吃的菜。' },
      { t: '留在青岛，去一个没去过的地方', e: { mind: 2, experience: 2 }, travelPicker: true, f: 'holiday_travel', note: '你没有赶火车，而是跳上了一班开往海边的公交。' },
      { t: '留在学校，把作业和觉补回来', e: { study: 5, body: 3, mind: -1 }, f: 'holiday_stay', note: '你在空了大半的宿舍里睡了两个懒觉，下午去图书馆坐了会儿。' }
    ]
  },

  /* ---------------- 2022-12-04 浮山西院夜跑：见 adventureEventsCalendar.js ---------------- */

  /* ---------------- 只学习不休息的反噬 ---------------- */
  {
    id: 'burnout_warning', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 18,
    repeatable: true, req: { min: { study: 78, anxiety: 70 } },
    tags: ['monthly', 'mind', 'study', 'burnout'],
    title: '书桌前的空白',
    text: '你在图书馆坐了一整天，书翻到同一页已经是第三遍。字都认识，连起来却什么都进不去。手机屏幕亮了又暗，你忽然发现自己一下午没跟人说过话。桌上的咖啡凉了，窗外的天也黑了。',
    choices: [
      { t: '合上书，去操场跑三圈', e: { mind: 3, anxiety: -8, body: -2, study: -1 }, f: 'burnout_run', note: '跑到第二圈时你还在想没背完的那章，跑完第三圈，终于能喘匀气了。' },
      { t: '找朋友吃顿夜宵，把话说完', e: { social: 2, mind: 3, anxiety: -5 }, money: -60, f: 'burnout_talk', note: '朋友没劝你努力，只说「你已经很紧了」。那顿饭吃完，你第一次觉得明天还能过。' },
      { t: '再撑一晚，把这一章刷完', e: { study: 5, anxiety: 6, mind: -5, body: -3 }, f: 'burnout_push', note: '你撑到闭馆，确实把那一章看完了。回宿舍的路上，心跳得比脚步还快。' }
    ]
  }
]

/** 2022 级延迟军训：2023 年 7 月初，大一下的暑假小学期。 */
export const MILITARY_2022_EVENT = {
  id: 'cal_military_2022', stage: [2], month: [5], weight: 80,
  tags: ['monthly', 'body', 'calendar', 'military'],
  req: { intake: [2022] },
  title: '迟到一年的军训',
  text: '2023 年 7 月，大一已经结束，别人拖着箱子回家，你们却被通知回校补军训。金家岭西院操场的塑胶跑道被晒得发软，教官说：「去年欠下的，今年补上。」站了十分钟军姿，汗顺着下巴往下滴，你听见旁边有人小声骂了一句。',
  choices: [
    { t: '认真站完，反正躲不过', e: { body: -5, mind: 2, social: 2 }, comp: 2, f: 'military_2022_hard', note: '汇演那天，你们连拿了名次。教官敬礼的时候，你忽然觉得这身迷彩也没那么难看。' },
    { t: '能偷懒就偷懒，保住小命', e: { body: 1, mind: 2, anxiety: 2, social: -1 }, f: 'military_2022_slack', note: '你学会了在帽檐下闭眼，也学会了躲教官的视线。七月的太阳，能少晒一分钟是一分钟。' },
    { t: '去后勤组，搬水拍照', e: { social: 2, skill: 2, body: -2 }, comp: 1, f: 'military_2022_logistics', note: '你拍的照片被学院公众号选中，标题写着「迟到的军训，不迟到的青春」。' }
  ]
}
