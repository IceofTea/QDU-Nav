/**
 * 青大模拟器 · 校园快讯与时代记忆
 * ---------------------------------------------------------------------------
 * 一类是「快讯」：没有复杂取舍，只有一条评语和一个很小的数值变化，
 * 用来补足每月的生活密度；另一类是真实时间线事件（EDG、海军节、
 * 2022 封校五一、校园集结号、校园跑恢复、外卖商战、黑神话等）。
 *
 * 快讯事件统一带 flavor: true，由 adventureEvents.js 每月额外抽 1 条；
 * 带 month 的时代事件按公历自动挂载，不再手工登记到 stage-month。
 */

export const DETAIL_FLAVOR_EVENTS = [
  /* ---------------- 每月一条：校园快讯 ---------------- */
  {
    id: 'fl_sewer_haoyuan', stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], month: [4], weight: 60,
    tags: ['monthly', 'calendar', 'life', 'fun'],
    req: { calendarYear: 2022, term: 'fall', campus: ['浮山'] },
    title: '浩园下水道，喷了',
    text: '2022 年 12 月 6 日，浩园宿舍区门口的下水道突然往外冒，先是水，后来是别的东西。味道顺着风飘出几十米，路过的同学先捂鼻子，然后不约而同地掏出手机。有人端着刚买的饭站在台阶上看了五分钟，最后说了一句：「要不……先别吃了。」',
    choices: [
      { t: '「下水道都知道上进。」', e: { mind: 2, experience: 1 }, money: -30, f: 'sewer_haoyuan_watch', note: '你和一群人站在安全距离外，把这场面看成了当天的保留节目。回宿舍后，你把视频发进群，配文：「浩园，又在努力。」' }
    ]
  },
  {
    id: 'fl_sewer_jinjialing', stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], weight: 6,
    flavor: true, repeatable: true, tags: ['flavor', 'life', 'fun'],
    req: { campus: ['金家岭'], sinceDate: [2021, 9] },
    title: '二餐门口的那道坡',
    text: '金家岭二餐门口的下水道又冒了。水顺着斜坡往下流，颜色和气味都很有存在感，路过的同学自动分成两列，像在走一条临时河道。有人端着餐盘站在坡顶，沉默了三秒，说：「黄河之水天上来。」',
    choices: [
      { t: '「奔流到海不复回。」', e: { mind: 2, experience: 1 }, money: -30, f: 'sewer_jinjialing_joke', note: '你和陌生人对上了下半句，然后一起绕路。那天的二餐，生意意外地好——大家都改去三楼了。' }
    ]
  },
  {
    id: 'fl_edg_2021', stage: [1, 2, 3, 4, 5, 6, 7, 8], month: [3], weight: 50,
    tags: ['monthly', 'calendar', 'fun', 'social'],
    req: { calendarYear: 2021, term: 'fall' },
    title: 'EDG 夺冠那晚',
    text: '2021 年 11 月 7 日凌晨，宿舍楼先是某一间爆出一声「EDG 牛逼」，接着整栋楼都醒了。有人穿着拖鞋冲到楼道，有人从阳台探出半个身子，还有人把脸盆敲得像锣。宿管阿姨在楼下喊了两句，声音很快被欢呼盖过去。',
    choices: [
      { t: '跟着喊一嗓子，然后被辅导员提醒', e: { mind: 2, social: 2, study: -1 }, money: -45, f: 'edg_night', note: '你喊完才发现嗓子哑了。第二天班群里多了一条「昨晚相关同学注意休息」的通知，没有点名，但大家都懂。' }
    ]
  },
  {
    id: 'fl_mayday_lockdown', stage: [2, 4, 6, 8], month: [3], weight: 60,
    tags: ['monthly', 'calendar', 'life', 'covid'],
    req: { calendarYear: 2022, term: 'spring' },
    title: '五一，但校门还关着',
    text: '2022 年 5 月 1 日，五一假期开始了，但校园还封着。宿舍群里有人转了一张校外空荡荡的马路照片，配文：「青岛，我的青岛。」你打开 12306，又关掉。回家的车票还在，校门却出不去。',
    choices: [
      { t: '在宿舍睡到中午，假装在度假', e: { body: 3, mind: 1, study: -1 }, f: 'mayday_lockdown_sleep', note: '你把窗帘拉上，睡了个昏天黑地。醒来时，室友正在用泡面庆祝五一。' },
      { t: '去操场走一圈，看看校墙外的树', e: { body: 3, mind: 2 }, money: -30, f: 'mayday_lockdown_walk', note: '操场上人不少，大家都隔着一段距离。你看见校墙外的梧桐已经绿了，忽然很想念不用请假就能出去的日子。' },
      { t: '给家里打电话，说今年五一回不去', e: { mind: 2, social: 2, anxiety: -2, study: -1 }, family: 4, f: 'mayday_lockdown_call', note: '妈妈说「回不来就在学校吃好点」，然后给你转了 200 元。你没收，她又发了一遍。' }
    ]
  },
  {
    id: 'fl_mayday_normal', stage: [2, 4, 6, 8], month: [3], weight: 20,
    tags: ['monthly', 'calendar', 'life', 'tourism'],
    req: { notCalendarYear: [2022], notSemester: [[2019, 2]], term: 'spring' },
    title: '五一去哪儿',
    text: '五月的青岛还没有真正热起来，但海边已经有人穿短袖了。宿舍群里有人问「五一回不回家」，下面立刻分成两派：抢票的，和准备留青玩的。你打开 12306，又看了看天气。',
    choices: [
      { t: '回家，吃几天家里的饭', e: { mind: 4, body: 2, social: 2, study: -1 }, homeTrip: true, family: 5, f: 'mayday_home', note: '你拖着箱子回到家，桌上已经摆好了你爱吃的菜。' },
      { t: '留青，去一个还没去过的地方', e: { mind: 3, experience: 2 }, travelPicker: true, f: 'mayday_travel', note: '你没有赶火车，而是跳上了一班开往海边的公交。' },
      { t: '留在学校，把作业和觉补回来', e: { study: 2, body: 3, mind: -1 }, f: 'mayday_stay', note: '空了大半的宿舍很安静，你睡了两个懒觉，下午去图书馆坐了会儿。' }
    ]
  },
  {
    id: 'fl_navy_day', stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], month: [2], weight: 26,
    repeatable: true, tags: ['monthly', 'calendar', 'tourism', 'experience'],
    req: { sinceDate: [2023, 4], term: 'spring' },
    title: '海军节的舰艇开放日',
    text: '四月的青岛，海军节舰艇开放日又来了。预约通道一开，宿舍里四台手机同时刷新，页面卡得像在海里。有人抢到了上午场，有人在群里求转让，还有人已经计划好坐几路公交去码头。',
    choices: [
      { t: '抢票去码头，排队也认了', e: { experience: 3, mind: 2, body: -2 }, money: -30, f: 'navy_day_board', note: '你排了很久的队，登上甲板那一刻，海风把头发吹得乱七八糟。军舰比照片里大得多，你忽然理解了「向海图强」这四个字。' },
      { t: '报名志愿者，在岸边维持秩序', e: { social: 2, experience: 3, body: -2 }, vol: 3, f: 'navy_day_volunteer', note: '你举着引导牌站了一上午，给几百个人指了路。有个小朋友朝你敬了个礼，你下意识站直了。' },
      { t: '不凑热闹，在朋友圈看直播', e: { mind: 2, experience: 1, study: -1 }, f: 'navy_day_online', note: '你躺在床上刷完了别人拍的视频，顺手点了个赞。海风是别人的，被窝是自己的。' }
    ]
  },
  {
    id: 'fl_quarantine_2022', stage: [1, 3, 5, 7], month: [3], weight: 120,
    tags: ['monthly', 'calendar', 'covid', 'life'],
    req: { calendarYear: 2022, term: 'fall', campus: ['浮山'] },
    title: '成为密切接触者',
    text: '2022 年 11 月，你在浮山校区上完课，晚上接到辅导员电话：「你先别动，流调说你和一个阳性病例有时空交集。」半小时后，救护车停在楼下。你拎着一个塑料袋上了车，室友在阳台朝你挥手，表情复杂。',
    choices: [
      { t: '配合隔离，顺便把没睡够的觉补回来', e: { body: 4, mind: 2, anxiety: -2, study: -1 }, money: 200, f: 'quarantine_good', note: '隔离点的饭比食堂好，早中晚准时送到门口。你每天量两次体温，剩下的时间睡觉、看书、看窗外。七天下来，人胖了一点，钱也省了 200。' },
      { t: '担心落下课程，在隔离点继续卷', e: { study: 5, anxiety: 4, mind: -1 }, money: 200, f: 'quarantine_study', note: '你把网课挂在床头，笔记写了一页又一页。饭菜送到时经常凉了，但你觉得自己没掉队。' },
      { t: '偷偷溜出去买瓶可乐', e: { mind: 2, anxiety: 6, social: -2 }, money: 150, comp: -2, f: 'quarantine_escape', note: '你刚走到走廊尽头就被工作人员劝了回去。没出大事，但辅导员在电话里沉默了很久。' }
    ]
  },
  {
    id: 'fl_takeout_war_2025', stage: [2, 4, 6, 8], month: [2, 3], weight: 30,
    tags: ['monthly', 'calendar', 'money', 'food'],
    req: { calendarYear: 2025, term: 'spring' },
    title: '外卖商战，打到宿舍楼下',
    text: '2025 年上半年，外卖平台的补贴战打到了青岛。宿舍群里天天有人发链接：「蜜雪冰城 1 元」「满 20 减 15」「新用户 0 元喝奶茶」。楼下外卖架从一层摆到三层，骑手比学生都多。',
    choices: [
      { t: '薅一杯 1 元蜜雪，快乐一下', e: { mind: 2, study: -1 }, money: -2, f: 'takeout_war_mixue', note: '你花两块钱喝到了人生第一杯冰鲜柠檬水，甜得有点上头。室友说：「这价格，老板是不是疯了？」' },
      { t: '连喝三天，把羊毛薅秃', e: { mind: 2, body: -4, experience: 2, study: -1 }, money: -12, f: 'takeout_war_binge', note: '第三天你看见奶茶店的小票，忽然有点心虚。但优惠券还没用完，你还是点了第四杯。' },
      { t: '不凑热闹，去食堂吃热饭', e: { body: 3, mind: 1, money: 0, study: -1 }, f: 'takeout_war_skip', note: '你端着餐盘从外卖架旁边走过，骑手和学生在风里挤成一团。食堂阿姨说：「还是你会过日子。」' }
    ]
  },
  {
    id: 'fl_black_myth', stage: [2, 4, 6, 8, 10], month: [5], weight: 40,
    tags: ['vacation', 'calendar', 'money', 'fun'],
    req: { calendarYear: 2024, season: 'summer' },
    title: '黑神话：悟空',
    text: '2024 年 8 月 20 日，《黑神话：悟空》发售。宿舍群从早上就开始刷屏，有人请了假，有人提前下好了 120 个 G，还有人翻出了压箱底的旧显卡。你看着商店页面上的「标准版 268 / 豪华版 328」，又看了看自己的余额。',
    choices: [
      { t: '买标准版，当天开玩', e: { mind: 3, experience: 2, anxiety: -1 }, needMoney: 268, money: -268, f: 'blackmyth_standard', note: '你从早上玩到凌晨，被大头虐了十几遍。关掉电脑时，窗外天已经亮了。' },
      { t: '买豪华版，连原声带一起收', e: { mind: 3, experience: 2, anxiety: -2 }, needMoney: 328, money: -328, f: 'blackmyth_deluxe', note: '豪华版多出来的原声带和装备，让你觉得这钱花得不冤。你在宿舍里外放《云宫迅音》，被室友投诉了。' },
      { t: '找盗版，先玩玩再说', e: { mind: 2, anxiety: 4, social: -1 }, f: 'blackmyth_pirate', note: '资源下到一半，弹窗比游戏还多。你折腾了一晚上，最后还是在视频网站看完了别人的通关流程。' },
      { t: '不玩，等打折', e: { study: 2, mind: 1 }, money: -60, f: 'blackmyth_wait', note: '你把游戏加进愿望单，然后打开了期末复习资料。室友说你「没有悟性」，你说「我有学分」。' }
    ]
  },
  {
    id: 'fl_618', stage: [2, 4, 6, 8], month: [4], weight: 24,
    repeatable: true, tags: ['monthly', 'calendar', 'money'],
    req: { sinceDate: [2023, 6], term: 'spring' },
    title: '618',
    text: '六月的宿舍楼道里堆满了快递盒。618 的满减规则比高数还难，室友把购物车发到群里：「帮我凑个单。」你的购物车里躺着耳机、球鞋、洗发水和一台一直没舍得买的平板。',
    choices: [
      { t: '买副新耳机，旧的已经漏音了', e: { mind: 2, anxiety: 1, experience: 2 }, needMoney: 399, money: -399, f: 'shop_618_headphone', note: '耳机到手那天，你第一次听清了歌里的和声。旧耳机被你收进抽屉，没舍得扔。' },
      { t: '买台平板，看网课做笔记', e: { study: 5, mind: 2, anxiety: 2 }, needMoney: 2499, money: -2499, f: 'shop_618_tablet', note: '你终于不用在手机上戳来戳去地看课件了。期末复习时，这块屏幕帮了大忙，也让你更想把它用回本。' },
      { t: '囤日用品，凑满减', e: { mind: 2, experience: 1 }, money: -180, f: 'shop_618_need', note: '纸巾、洗衣液、牙膏堆了半柜子。你算了一下，确实比平时便宜，但也确实占地方。' },
      { t: '买双球鞋，奖励一下自己', e: { social: 2, mind: 2, anxiety: 2 }, needMoney: 599, money: -599, f: 'shop_618_shoes', note: '新鞋上脚的第一天，你绕操场走了两圈。月底看账单时，快乐少了一半。' },
      { t: '关掉购物车，什么都不买', e: { mind: 2, anxiety: -1, social: -1 }, f: 'shop_618_skip', note: '你把想买的东西记在备忘录里，打算等真正需要时再说。购物车清空的那一刻，居然有点轻松。室友在群里喊「还差一个人凑单」，你回了句「你们买吧」。' }
    ]
  },
  {
    id: 'fl_campus_run_return', stage: [1, 3, 5, 7], month: [3], weight: 50,
    tags: ['monthly', 'calendar', 'sports', 'body'],
    req: { calendarYear: 2025, term: 'fall' },
    title: '校园跑，回来了',
    text: '2025 年 11 月，停了三年的校园跑突然恢复。体育老师在课上宣布：「从第九周开始，每学期 30 公里，和体育成绩挂钩。」群里瞬间炸了，有人问「之前跑的算不算」，有人说「谢谢计院」。你打开那个熟悉的 App，发现它还认得你的学号。',
    choices: [
      { t: '老老实实跑完，体重轻了精神也好了', e: { mind: 2, anxiety: -1, study: -1 }, f: 'campus_run_return_run', note: '你沿着操场一圈一圈地跑，耳机里放着三年前常听的歌。跑完腿有点酸，但精神好了不少，你发现自己居然有点期待下一次。' },
      { t: '骑车代跑，被 App 抓了', e: { body: 1, mind: -2, anxiety: 3 }, comp: -2, f: 'campus_run_return_cheat', note: '你骑共享单车刷了两公里，第二天收到「配速异常」的提醒。体育老师没点名，只在群里说：「有些同学，骑得比跑得还慢。」' },
      { t: '先吐槽，再慢慢跑', e: { social: 2, mind: 2, study: -1 }, f: 'campus_run_return_slow', note: '你在群里发了一长串「谢谢计院」，然后认命地换上跑鞋。跑不完没关系，先跑起来。' }
    ]
  },
  {
    id: 'fl_campus_muster', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 9,
    flavor: true, repeatable: true, tags: ['flavor', 'covid', 'life'],
    req: { sinceDate: [2020, 2], beforeDate: [2023, 9] },
    title: '校园集结号，今天填了吗',
    text: '早上七点半，班委在群里连发三条：「校园集结号别忘了填！」「体温、位置、是否在校，都要填！」「十点前截止！」你迷迷糊糊地打开 App，页面转了三圈，昨天填过的信息还停在那里。',
    choices: [
      { t: '认真填完，顺手把班委的提醒置顶', e: { mind: 1, study: -1 }, f: 'muster_honest', note: '你填完体温和位置，截图发到群里。班委回了个「收到」，后面跟着二十几个「收到」。' },
      { t: '复制昨天的，改个日期', e: { mind: 2, anxiety: 2 }, f: 'muster_copy', note: '你两分钟填完，继续睡回笼觉。中午班委私聊你：「今天体温和昨天一模一样，你是恒温动物吗？」' },
      { t: '让室友帮你代填', e: { social: 2, study: -1 }, f: 'muster_roommate', note: '室友一边骂你懒，一边帮你填了。晚上你请他喝了瓶可乐，他说下次收费。' }
    ]
  },
  {
    id: 'fl_cooker', stage: [1, 2, 3, 4, 5, 6], weight: 26,
    tags: ['monthly', 'money', 'life', 'dorm'],
    req: { notFlag: 'cook_device' },
    title: '宿舍楼下的煮蛋器',
    text: '拼多多上一个小煮锅只要 79 元，能煮面、煮蛋、热牛奶。评论区全是「宿舍神器」「宿管来了就藏床底」。你算了算，如果每天晚上自己煮面，一个月能省下一两百。',
    choices: [
      { t: '买一个，今晚就煮番茄鸡蛋面', e: { body: 3, mind: 2, anxiety: 1 }, money: -79, f: 'cook_device', note: '第一锅面卖相一般，但香味把隔壁宿舍都招来了。你把锅藏进衣柜最里面，上面压了两件羽绒服。' },
      { t: '不买，查寝太麻烦', e: { mind: 1 }, f: 'cook_refuse', note: '你把链接存进收藏夹，想着「等毕业再说」。食堂阿姨的勺子依旧很稳。' }
    ]
  },

  /* ---------------- 纯快讯：一键评语 ---------------- */
  {
    id: 'fl_takeout_stolen', stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], weight: 0,
    random: false, repeatable: true, tags: ['monthly', 'life', 'money', 'food'],
    title: '外卖没了',
    text: '你下楼拿外卖，架子上只剩一张被撕掉一半的小票。骑手说放这儿了，商家说已经送达，室友说「刚才好像有人拎走一份黄的」。你站在架子前，肚子和脑子一起空了。',
    choices: [
      { t: '找平台客服，申请退款', e: { mind: -2, anxiety: 2 }, money: 15, takeoutVigilance: 1, f: 'takeout_report', note: '客服让你上传照片、联系骑手、等 24 小时。最后退了一半的钱。你把外卖架拍了张照，决定以后一下楼就盯着。' },
      { t: '认栽，重新点一份', e: { mind: -3, body: -1, experience: 1 }, money: -22, takeoutVigilance: 2, f: 'takeout_accept', note: '你又点了一份，这次备注「请放最里面，谢谢」。等饭的时候，你把外卖架的位置、时间、包装都记了一遍。' },
      { t: '不点了，去食堂吃', e: { mind: 2, body: 2 }, money: -12, takeoutVigilance: 2, f: 'takeout_canteen', note: '你端着餐盘坐在食堂，觉得热饭也挺好。这顿花了 12 元，比再点一份外卖便宜，但那种「被人顺手牵羊」的憋屈，还是过了两天才散。' }
    ]
  },
  {
    id: 'fl_cat_class', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 5,
    flavor: true, repeatable: true, tags: ['flavor', 'fun', 'life'],
    title: '猫在最后一排听课',
    text: '上午的选修课，一只橘猫从后门溜进来，跳到最后一排的空椅子上，端端正正地坐好。老师讲到一半，推了推眼镜：「这位同学，你有在听吗？」猫打了个哈欠，全班笑了。',
    choices: [
      { t: '「它比我来得都早。」', e: { mind: 2, social: 1, study: -1 }, f: 'cat_class', note: '下课的时候，猫已经睡着了。你拍了张照片，后来设成了宿舍群的背景。' }
    ]
  },
  {
    id: 'fl_bathroom_queue', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 5,
    flavor: true, repeatable: true, tags: ['flavor', 'fun', 'life'],
    title: '澡堂排队',
    text: '晚上九点，澡堂门口的队伍拐了两个弯。有人穿着拖鞋刷手机，有人抱着脸盆发呆，还有人刚洗完出来，头发滴着水，像刚从海里捞上来。',
    choices: [
      { t: '「青岛的澡堂，比栈桥人还多。」', e: { mind: 1, body: 1, study: -1 }, f: 'bath_queue', note: '你排了四十分钟，洗了十五分钟。回宿舍时自习室已经关门了，但热水冲掉了一身疲惫。' }
    ]
  },
  {
    id: 'fl_wind', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 5,
    flavor: true, repeatable: true, tags: ['flavor', 'fun', 'life'],
    title: '青岛的妖风',
    text: '中午出门还是晴天，下午下课突然起风。你的伞被吹翻了两次，第三次干脆放弃，抱着书包在风里走。前面一个女生的帽子飞出去，被一个男生追了半条路捡回来。',
    choices: [
      { t: '「青岛的风，会替人做决定。」', e: { mind: 2, experience: 1, study: -1 }, f: 'qingdao_wind', note: '你顶着风走到食堂，头发已经没法看了。但看到那个男生把帽子递回去的时候，你觉得这风也没那么讨厌。' }
    ]
  },
  {
    id: 'fl_canteen_spoon', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 5,
    flavor: true, repeatable: true, tags: ['flavor', 'food', 'fun'],
    title: '食堂阿姨的手',
    text: '你点了一份红烧肉，阿姨的勺子在盆边抖了三下。第一下抖掉两块，第二下抖掉一块，第三下把最后一块也抖回了盆里。你端着盘子，和阿姨对视了一秒。',
    choices: [
      { t: '「阿姨，我今天没惹您吧。」', e: { mind: 1, social: 1 }, f: 'canteen_spoon', note: '阿姨笑了一下，又给你补了一勺汤。你端着盘子走了，觉得这波不亏。' }
    ]
  },
  {
    id: 'fl_library_seat', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 5,
    flavor: true, repeatable: true, tags: ['flavor', 'study', 'fun'],
    title: '图书馆的座位',
    text: '你在图书馆转了三层，终于看到一个空位。走近才发现，桌上放着一本《考研数学》，旁边贴着一张便利贴：「此座已占，人去吃饭，勿动。」你看了看时间，下午两点。',
    choices: [
      { t: '「这饭吃得够久的。」', e: { study: 1, mind: 1, body: -1 }, f: 'library_seat', note: '你转了三层楼，最后在隔壁阅览室找到位置。半小时后，那个座位的主人回来了，手里拎着奶茶和炸鸡。' }
    ]
  },
  {
    id: 'fl_roommate_snore', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 5,
    flavor: true, repeatable: true, tags: ['flavor', 'dorm', 'fun'],
    title: '室友的呼噜',
    text: '凌晨一点，室友的呼噜声准时响起，节奏稳定，像一台老式发动机。你翻了个身，戴上耳塞，声音还是从缝隙里钻进来。另外两个室友已经睡得很香，只有你睁着眼。',
    choices: [
      { t: '「这肺活量，不去跑步可惜了。」', e: { mind: 1, study: -1 }, f: 'roommate_snore', note: '你录了十秒发到宿舍群。第二天早上，室友追着你删录音，你说「已经云备份了」。' }
    ]
  },
  {
    id: 'fl_first_snow', stage: [1, 2, 3, 4, 5, 6, 7, 8], month: [4], weight: 5,
    flavor: true, repeatable: true, tags: ['flavor', 'life', 'fun'],
    req: { term: 'fall' },
    title: '青岛的第一场雪',
    text: '十二月的一个早上，宿舍群里有人发了一张窗外照片：「下雪了。」你拉开窗帘，雪不大，落在剑湖边的树上，像给校园撒了一层薄盐。楼下已经有人跑出去拍照了。',
    choices: [
      { t: '「青岛的雪，意思一下就够了。」', e: { mind: 2, experience: 1, study: -1 }, f: 'first_snow', note: '你下楼踩了几个脚印，手冻得通红。回宿舍后，你泡了杯热牛奶，觉得冬天也没那么难熬。' }
    ]
  },
  {
    id: 'fl_summer_sea', stage: [1, 2, 3, 4, 5, 6, 7, 8], month: [5], weight: 6,
    flavor: true, repeatable: true, season: 'summer', tags: ['flavor', 'tourism', 'fun'],
    title: '夏天的海',
    text: '傍晚，你骑车去海边。太阳还没落，沙滩上全是人，有人放风筝，有人拍照，有人把裤腿卷到膝盖上踩水。你把车停在路边，坐在防波堤上，听了十分钟海浪。',
    choices: [
      { t: '「青岛最贵的，是不要钱的海风。」', e: { mind: 2, experience: 1, study: -1 }, f: 'summer_sea', note: '回学校的路上，你买了个烤鱿鱼。海风、孜然和自行车链条的声音，混成了这个夏天。' }
    ]
  }
]

/** 100% 触发一次的「心动」事件：不放进随机池，由月度抽取按存档时间注入。 */
export const PARTNER_EVENT = {
  id: 'partner_encounter', stage: [1, 2, 3, 4, 5, 6], weight: 0,
  tags: ['monthly', 'life', 'social', 'partner'], random: false,
  title: '一面之缘',
  text: '你在食堂门口看见一个人。她（他）正在低头回消息，头发被风吹到脸侧，抬头的时候刚好和你对上视线。你愣了一秒，对方已经走进人群。你站在原地，手里还端着没吃完的饭。',
  choices: [
    {
      t: '算了，毕竟不认识，就一面之缘',
      e: { mind: -1, experience: 1, anxiety: -1 },
      f: 'partner_missed',
      note: '你走了两步，又回头看了一眼。人已经不在了。晚上躺床上，你想起那一秒的对视，觉得有点可惜，又觉得这样也挺正常。'
    },
    {
      t: '追上去，要个微信',
      e: { mind: -1, social: 1, anxiety: 1 },
      f: 'partner_chase',
      note: '你追了两步，又慢下来。真到了嘴边，那句「同学你好」怎么都说不出口。你回到宿舍，打开这款小游戏，忽然觉得：如果你真敢追上去，大概也不会闲着没事玩这个吧。'
    },
    {
      t: '把这一幕写进备忘录',
      e: { mind: 2, experience: 1, social: -1 },
      f: 'partner_diary',
      note: '你回到宿舍，打开备忘录，写了一句：「今天在食堂门口看见一个人，没敢要微信。」写完看了半天，又补了一句：「但今天天气不错。」'
    }
  ]
}
