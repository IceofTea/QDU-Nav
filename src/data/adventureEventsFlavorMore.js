/**
 * 青大模拟器 · 校园快讯扩充池（≥ 40 条快讯的一部分）
 * ---------------------------------------------------------------------------
 * 统一 flavor: true，由月度抽取器每月最多补 1 条；每个存档只触发一次。
 * 只有一条评语和很小的数值变化，用来补足每月的生活密度。
 */

const S = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
const S8 = [1, 2, 3, 4, 5, 6, 7, 8]

export const DETAIL_FLAVOR_MORE = [
  {
    id: 'flm_zaoba', stage: S, weight: 6, flavor: true, tags: ['flavor', 'life', 'study'],
    title: '早八的电梯',
    text: '七点五十，东西院之间的青大路刚跳成绿灯，教学楼电梯口已经排了二十多个人。电梯门开的一瞬间，所有人同时往前挪了半步，像一场没有裁判的起跑。',
    choices: [{ t: '「算了，爬楼吧，当锻炼。」', e: { body: -1, mind: 2, experience: 1 }, f: 'flm_elevator', note: '你爬到五楼时腿有点软，但赶在老师点名前坐下了。' }]
  },
  {
    id: 'flm_zaocao', stage: S, weight: 5, flavor: true, tags: ['flavor', 'life', 'study'],
    title: '教室的最后一排',
    text: '高数课，前三排空着，最后一排挤得满满当当。老师推了推眼镜：「后面那一排同学，是不是觉得离知识太远了？」',
    choices: [{ t: '默默把椅子往前挪了一排', e: { study: 2, mind: 1, anxiety: 1 }, f: 'flm_seat_front', note: '往前挪了一排之后，黑板上的字变清楚了，但老师每次抬头，你都下意识低头。' }]
  },
  {
    id: 'flm_xunkao', stage: S8, weight: 5, flavor: true, tags: ['flavor', 'study', 'life'],
    title: '突然通知的随堂测',
    text: '老师说「今天我们做个五分钟的小测，不计入总评，就是看看大家掌握得怎么样」。全班沉默了三秒，然后齐刷刷地低头翻书。',
    choices: [{ t: '「不计入总评，但计入心跳。」', e: { study: 2, anxiety: 1, mind: 1 }, f: 'flm_quiz', note: '你连蒙带猜交了卷，下课时发现居然及格了。' }]
  },
  {
    id: 'flm_canteen_queue', stage: S, weight: 5, flavor: true, tags: ['flavor', 'food', 'life'],
    title: '食堂新窗口',
    text: '食堂二楼新开了一个窗口，招牌上写着「网红脆皮鸡饭」，队伍从窗口拐到了楼梯口。旁边老窗口的阿姨隔空喊：「都是饭，有什么区别嘛！」',
    choices: [{ t: '排了二十分钟，尝个鲜', e: { body: 2, mind: 2 }, money: -16, f: 'flm_new_window', note: '味道还行，就是排队时间比吃饭时间长。' }]
  },
  {
    id: 'flm_dorm_check', stage: S8, weight: 5, flavor: true, tags: ['flavor', 'dorm', 'life'],
    title: '宿管查寝',
    text: '晚上十点，走廊里传来宿管阿姨的钥匙串声。室友一个激灵从上铺弹起来，把桌上的充电器和插排飞快地塞进了柜子。',
    choices: [{ t: '「这次是查卫生，不是查电器。」', e: { mind: 2, body: 1, anxiety: 1 }, f: 'flm_dorm_check', note: '阿姨扫了一眼地，说了句「还行」，转身去了隔壁。门关上后，你们才发现插排还热着。' }]
  },
  {
    id: 'flm_kuaidi', stage: S, weight: 5, flavor: true, tags: ['flavor', 'life', 'money'],
    title: '快递站的短信',
    text: '手机弹出短信：「您的包裹已到西院快递大厅（金家岭在西院菜鸟驿站），请尽快领取。」你看着取件码后面那一长串数字，开始回忆自己到底买了什么。',
    choices: [{ t: '「大概是那个说好只买一件的东西。」', e: { mind: 2, experience: 1, body: -1 }, f: 'flm_parcel', note: '取回来发现是两周前凑单买的一包衣架。你抱着箱子爬回六楼，决定下次一定理性消费。' }]
  },
  {
    id: 'flm_duck', stage: [1, 2, 3, 4], weight: 5, flavor: true, tags: ['flavor', 'life', 'fun'],
    title: '剑湖鸭子上岸了',
    text: '剑湖的几只鸿雁和大白鹅排成一队上岸，大摇大摆地穿过小路——大家还是习惯叫它们「剑湖鸭」。路过的学生齐刷刷让出一条道。有人小声说：「这几只比我还有松弛感。」',
    choices: [{ t: '拍张照，配文「今日校园巡逻队」', e: { mind: 2, social: 1, study: -1 }, f: 'flm_duck', note: '照片发到群里，收获十二个赞和一个「又是它们」。你拍完才发现，离上课只剩五分钟。' }]
  },
  {
    id: 'flm_wind2', stage: S, weight: 5, flavor: true, tags: ['flavor', 'life', 'body'],
    title: '刘海集体起飞',
    text: '青岛的风今天格外认真。下课铃一响，走出教学楼的学生像麦浪一样同时被吹向一边，前面几个女生的刘海整齐地竖了起来。',
    choices: [{ t: '「这就是海风给每个人的免费造型。」', e: { mind: 2, body: -1, experience: 1 }, f: 'flm_wind2', note: '你顶着新发型买了杯热豆浆，觉得也还行。' }]
  },
  {
    id: 'flm_run_app', stage: [2, 3, 4, 5, 6, 7, 8], weight: 5, flavor: true, tags: ['flavor', 'body', 'study'],
    title: '校园跑的配速',
    text: '操场上一半人在刷校园跑。有人慢悠悠地走，有人骑着自行车，还有人一边跑一边举着手机拍晚霞。App 在口袋里宣布：「已跑步 1.2 公里。」',
    choices: [{ t: '「至少今天没有白吃那碗面。」', e: { body: 2, mind: 2, study: -1 }, f: 'flm_run', note: '你跑完两圈，在操场边站了一会儿，晚风正好。回宿舍翻开单词书时，已经十一点了。' }]
  },
  {
    id: 'flm_library_close', stage: S8, weight: 5, flavor: true, tags: ['flavor', 'study', 'life'],
    title: '闭馆前的广播',
    text: '十点二十，图书馆广播响起：「请各位同学整理好个人物品，有序离馆。」整栋楼像被按了暂停键，随后是拉椅子、拉拉链和书包带子摩擦的声音。',
    choices: [{ t: '「再写最后一行，就一行。」', e: { study: 2, anxiety: 1, mind: 1 }, f: 'flm_lib_close', note: '你终于在广播第二遍响起前收拾好了书包。' }]
  },
  {
    id: 'flm_group_msg', stage: S, weight: 5, flavor: true, tags: ['flavor', 'social', 'life'],
    title: '班级群的通知',
    text: '班委在群里连发三条通知，最后补了一句「收到请回复」。两分钟内群里排起了长队，三十多条「收到」里夹着一条「收到（迟到了吗）」。',
    choices: [{ t: '「收到。」', e: { mind: 1, social: 1, study: -1 }, f: 'flm_group_recv', note: '你打完「收到」两个字，顺手把群设成了免打扰，又刷了十分钟才放下手机。' }]
  },
  {
    id: 'flm_milk_tea', stage: S, weight: 5, flavor: true, tags: ['flavor', 'food', 'money'],
    title: '奶茶拼单',
    text: '下午三点，群里突然冒出一条：「有没有人拼奶茶？差两杯起送。」你看了看桌上的水杯，又看了看那行字。',
    choices: [{ t: '「我只喝最便宜的那款。」', e: { mind: 2, social: 1 }, money: -12, f: 'flm_tea', note: '你喝到了今天的第一杯奶茶，虽然反复叮嘱了三分糖。' }]
  },
  {
    id: 'flm_shower', stage: [1, 2, 3, 4], weight: 5, flavor: true, tags: ['flavor', 'life', 'dorm'],
    title: '澡堂的热水',
    text: '晚上九点，澡堂门口挂出牌子：「热水供应不足，预计恢复时间未定。」队伍里有人叹气，有人开始计算「今天还要不要洗」。',
    choices: [{ t: '「冷水洗手，也算讲卫生。」', e: { mind: 2, body: -1 }, f: 'flm_shower', note: '你洗了个很快的冷水澡，回宿舍路上风一吹，第二天喉咙有点痒。' }]
  },
  {
    id: 'flm_exam_room', stage: S8, weight: 5, flavor: true, tags: ['flavor', 'study', 'life'],
    title: '考场门口的座位表',
    text: '考场座位表贴出来了，大家围着找自己的名字。有人喊：「我在第一排！」有人笑：「我在最后的角落，风水宝座。」',
    choices: [{ t: '找到自己的名字，拍了张三连', e: { experience: 1, mind: 1, anxiety: 1 }, f: 'flm_exam_seat', note: '你拍了 JPG、PNG 和截图各一份，生怕自己忘记。回到座位才想起来，这门课还有两章没看。' }]
  },
  {
    id: 'flm_friend_call', stage: S, weight: 5, flavor: true, tags: ['flavor', 'social', 'life'],
    title: '老朋友突然来电',
    text: '晚上，高中时最要好的同学打来电话。他在另一座城市读大学，开口第一句是：「你猜我今天食堂吃了啥？」你们聊了四十分钟，从食堂聊到专业，从专业聊到高中。',
    choices: [{ t: '「等放假了，一起回趟母校。」', e: { social: 3, mind: 3, study: -1 }, f: 'flm_old_friend', note: '挂了电话，你翻出高中毕业照，看了很久。抬头时已经过了熄灯时间，明天的早八有点悬。' }]
  },
  {
    id: 'flm_free_meal', stage: S, weight: 5, flavor: true, tags: ['flavor', 'food', 'social'],
    title: '食堂抽奖',
    text: '食堂门口摆了个抽奖箱，消费满 20 可以抽一次。你摸出一张纸条，上面写着：「免费卤蛋一枚。」阿姨笑着说：「恭喜，今天运气不错。」',
    choices: [{ t: '「谢谢阿姨，明天还来。」', e: { mind: 3, social: 1 }, money: -20, f: 'flm_egg', note: '那颗卤蛋你吃得很慢，觉得占了天大的便宜。只是为了凑满 20 元抽奖，你多点的那道菜还剩一半。' }]
  },
  {
    id: 'flm_rain_umbrella', stage: S, weight: 5, flavor: true, tags: ['flavor', 'life', 'social'],
    title: '突然下雨',
    text: '下午四点，天突然黑了下来，雨点砸在窗台上噼里啪啦。教学楼门口站了一排没带伞的人，有人顶着书包冲进雨里，有人打开手机开始叫车。',
    choices: [{ t: '和陌生人共用一把伞走到食堂', e: { social: 2, mind: 2, body: -1 }, f: 'flm_rain', note: '到了食堂，对方说「加个微信吧，下次还你伞」，你说这把伞本来就是你的。' }]
  },
  {
    id: 'flm_bike', stage: S, weight: 5, flavor: true, tags: ['flavor', 'life', 'body'],
    title: '共享单车的车座',
    text: '你扫开一辆共享单车，发现车座是歪的，车筐里躺着一个空奶茶杯。你叹了口气，把奶茶杯扔进垃圾桶，又扫了第二辆。',
    choices: [{ t: '「青岛的山路，骑车是种修行。」', e: { body: 2, mind: 2, experience: 1, study: -1 }, f: 'flm_bike', note: '你骑上坡时站起来蹬，下坡时捏紧刹车，总算安全到达。' }]
  },
  {
    id: 'flm_sunset', stage: S, weight: 4, flavor: true, tags: ['flavor', 'mind', 'tourism'],
    title: '教学楼的晚霞',
    text: '傍晚六点半，你从教室窗户看见天边烧成了一片橘红。整栋楼的学生都在走廊上举着手机，像一场没有约定的集体仪式。',
    choices: [{ t: '放下书，出来看了五分钟', e: { mind: 3, body: 1, study: -1 }, f: 'flm_sunset', note: '那五分钟你什么都没想，只觉得今天还不错。回到座位时，那道题还是不会。' }]
  },
  {
    id: 'flm_rep_meeting', stage: S8, weight: 5, flavor: true, tags: ['flavor', 'social', 'life'],
    title: '班会上的自由发言',
    text: '班会最后，辅导员说：「大家有什么意见和建议，可以提。」教室安静了十秒。终于有人举手：「能不能在宿舍楼下多装几个外卖架？」全班的头同时抬了起来。',
    choices: [{ t: '「这个我也想问很久了。」', e: { social: 2, mind: 1, anxiety: 1 }, f: 'flm_rep_meeting', note: '辅导员认真记在了本子上，说会向学校反映。你坐下后有点后悔，怕他记住你的名字。' }]
  },
  {
    id: 'flm_print_shop', stage: S8, weight: 5, flavor: true, tags: ['flavor', 'study', 'money'],
    title: '打印店的队',
    text: '期末前的打印店，队伍从店里排到了门口。有人一口气打了三百页，有人站在门口翻着刚装订好的资料，嘴里念念有词。',
    choices: [{ t: '把资料双面打印，省点纸也省点钱', e: { study: 2, mind: 1, experience: 1 }, money: -12, f: 'flm_print', note: '你捧着还带着墨香的材料往回走，感觉自己离及格近了一步。' }]
  },
  {
    id: 'flm_sport_test', stage: [1, 2, 3, 4, 5, 6], weight: 5, flavor: true, tags: ['flavor', 'body', 'study'],
    title: '体测前夜',
    text: '群里发来通知：明天上午 1000 米 / 800 米体测。宿舍里有人开始做拉伸，有人找出了跑得最舒服的鞋，还有人问：「能请假吗？」',
    choices: [{ t: '早点睡，明天认真跑', e: { body: 2, mind: 2, anxiety: 1 }, f: 'flm_sport_test', note: '你跑完最后一圈，扶着膝盖喘了很久，但及格了。' }]
  },
  {
    id: 'flm_scholarship_post', stage: S8, weight: 4, flavor: true, tags: ['flavor', 'study', 'money'],
    title: '公示栏',
    text: '公告栏里贴出了上学期的评优名单。你从上往下扫了一遍，认识的人还真不少。旁边两个同学在小声讨论「平时分到底怎么算的」。',
    choices: [{ t: '拍下来，回去研究一下规则', e: { study: 2, experience: 1, anxiety: 1 }, f: 'flm_post_list', note: '你发现很多加分项自己都不知道，决定下学期留意一下。也记住了自己离奖学金差的那 0.3 分。' }]
  },
  {
    id: 'flm_winter_bike', stage: S8, weight: 4, flavor: true, tags: ['flavor', 'life', 'body'],
    title: '冬天骑车',
    text: '十二月的早晨，你的自行车座结了一层白霜。你用手套擦了半天，坐上去的一瞬间还是被冰得一激灵。',
    choices: [{ t: '「下次一定记得套个塑料袋。」', e: { mind: 2, body: -1, experience: 1 }, f: 'flm_winter_bike', note: '你一路缩着脖子骑到教学楼，手肿得像泡过冷水。' }]
  },
  {
    id: 'flm_snack', stage: S, weight: 5, flavor: true, tags: ['flavor', 'food', 'dorm'],
    title: '深夜泡面',
    text: '晚上十一点半，宿舍里飘起一阵红烧牛肉面的味道。另外三个床位陆续传来翻身的声音，然后有人坐了起来：「还有吗？」',
    choices: [{ t: '把面分了，一人一口汤', e: { social: 2, mind: 2, body: 1, study: -1 }, f: 'flm_instant_noodle', note: '你们围着一桶泡面吃了二十分钟，聊到明天要交的作业，同时沉默。' }]
  },
  {
    id: 'flm_lost_wallet', stage: S, weight: 4, flavor: true, tags: ['flavor', 'life', 'social'],
    title: '校园卡去哪了',
    text: '你准备去食堂，摸了半天口袋，校园卡不见了。你把书桌翻了个底朝天，最后在洗衣机旁边找到了它——已经跟着衣服洗了一轮。',
    choices: [{ t: '「还好，卡还能刷。」', e: { mind: 2, experience: 1, anxiety: 1 }, f: 'flm_lost_card', note: '你拿着有点弯的卡去买饭，阿姨看了一眼，说：「下次洗衣服记得掏兜。」你一路都在想，要是卡被刷爆了怎么办。' }]
  },
  {
    id: 'flm_teacher_joke', stage: S, weight: 4, flavor: true, tags: ['flavor', 'study', 'life'],
    title: '老师的冷笑话',
    text: '课堂上老师讲到一个很复杂的公式，顿了顿说：「这个大家不用记，考试也不考。」全班瞬间松了口气。老师接着说：「但它是后面一整章的基础。」',
    choices: [{ t: '默默把笔记翻回来', e: { study: 2, mind: 1, anxiety: 1 }, f: 'flm_teacher_joke', note: '你把那一行重新抄了一遍，觉得自己又被套路了一次。下节课提问，你默默把头低了下去。' }]
  },
  {
    id: 'flm_postgraduate_room', stage: [3, 4, 5, 6, 7, 8], weight: 5, flavor: true, tags: ['flavor', 'study', 'life'],
    title: '自习室的座位',
    text: '自习室靠墙的位置摆着一排考研书，从早放到晚。你问旁边的人：「这里有人吗？」对方头也不抬：「有人，我同学去吃饭了。」三小时后，那排书还在。',
    choices: [{ t: '找管理员阿姨评理', e: { experience: 2, anxiety: 1, social: 1 }, f: 'flm_seat_war', note: '阿姨把书收进了失物招领处，你终于坐下了，心里却有点复杂。' }]
  },
  {
    id: 'flm_phone_low', stage: S, weight: 5, flavor: true, tags: ['flavor', 'life', 'study'],
    title: '电量 1%',
    text: '上课前，你发现手机只剩 1% 的电。你绝望地翻遍书包，终于在夹层里找到一根不知道什么时候塞进去的充电线，但教室最后一排才有插座。',
    choices: [{ t: '冲到最后一排，顺便占了座', e: { study: 2, experience: 1, mind: 1, body: -1 }, f: 'flm_low_battery', note: '你在最后一排充上了电，结果上课听得意外地认真。' }]
  },
  {
    id: 'flm_door_card', stage: S, weight: 4, flavor: true, tags: ['flavor', 'life', 'dorm'],
    title: '忘带钥匙',
    text: '你洗完澡回来，站在宿舍门口，听着里面室友打游戏的声音，摸了摸空荡荡的口袋。手机也没带，你只好开始思考人生。',
    choices: [{ t: '敲了三分钟门，室友终于听见了', e: { mind: 2, experience: 1, body: -1 }, f: 'flm_no_key', note: '室友开门时一脸茫然：「你什么时候出去的？」' }]
  },
  {
    id: 'flm_cold', stage: S, weight: 4, flavor: true, tags: ['flavor', 'body', 'life'],
    title: '换季降温',
    text: '青岛的天气又坐上了过山车：昨天还穿卫衣，今天就想穿羽绒服。你站在衣柜前，看着一柜子的短袖和外套，陷入了沉思。',
    choices: [{ t: '套上外套，出门买杯热豆浆', e: { body: 2, mind: 2 }, money: -4, f: 'flm_cold', note: '你捧着热豆浆走在风里，觉得青岛的秋天脾气很差，但也挺可爱。' }]
  },
  {
    id: 'flm_moon', stage: S, weight: 4, flavor: true, tags: ['flavor', 'life', 'mind'],
    title: '操场看月亮',
    text: '晚上从图书馆出来，有人在操场上喊：「快看月亮！」你抬头，月亮又大又圆，旁边几片云的边缘被照得发亮，操场上的人慢了下来。',
    choices: [{ t: '在草坪上坐了一会儿', e: { mind: 3, body: 1, study: -1 }, f: 'flm_moon', note: '你坐了一会儿，没看手机，只是看着月亮慢慢移动。回宿舍的路上才想起，论文还没改。' }]
  },
  {
    id: 'flm_hotwater', stage: S, weight: 5, flavor: true, tags: ['flavor', 'dorm', 'life'],
    title: '热水器罢工',
    text: '晚上十点，宿舍群突然弹出一条消息：「今日热水检修，恢复时间待定。」你拎着盆站在浴室门口，和隔壁宿舍的同学面面相觑。',
    choices: [{ t: '烧两壶水，简单擦一擦算了', e: { mind: 1, body: -1, experience: 1 }, money: -6, f: 'flm_hotwater', note: '你凑合着洗漱完，决定明天一定早点回来洗澡。' }]
  },
  {
    id: 'flm_aunt_spoon', stage: S, weight: 5, flavor: true, tags: ['flavor', 'food', 'social'],
    title: '阿姨多打的那一勺',
    text: '你端着餐盘走到窗口，阿姨舀起一勺红烧肉，手一抖，又添了半块。「看你瘦的。」她小声说，像怕被旁边的人听见。',
    choices: [{ t: '端着餐盘找了个靠窗的位置', e: { body: 2, mind: 2, social: 1 }, money: -15, f: 'flm_aunt_spoon', note: '你吃得很干净，结账时发现阿姨只刷了素菜的钱。' }]
  },
  {
    id: 'flm_cherry', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 5, flavor: true, tags: ['flavor', 'life', 'mind'],
    title: '樱花开了',
    text: '四月的风一暖，校园里的花树就开了。树下全是举着手机的人，有人举着自拍杆，有人抱着专业课的书在背书，像是两个季节出现在同一张照片里。',
    choices: [{ t: '绕着花树慢慢走一圈', e: { mind: 2, experience: 2 }, money: -20, f: 'flm_cherry', note: '你在树下拍了一张照片，配文只写了两个字：「春天。」' }]
  },
  {
    id: 'flm_pre_defense', stage: S8, weight: 5, flavor: true, tags: ['flavor', 'study', 'life'],
    title: '开题前一周',
    text: '开题前一周，导师在群里发了一句「PPT 发我看看」。你盯着自己那份只有十二页的文档，第一次觉得鼠标滚轮这么沉。',
    choices: [{ t: '熬到凌晨把 PPT 改完', e: { study: 3, anxiety: 2, mind: -1 }, f: 'flm_pre_defense', note: '你改到第三版，导师回复了两个字：「可以。」' }]
  },
  {
    id: 'flm_group_buy', stage: S, weight: 5, flavor: true, tags: ['flavor', 'food', 'dorm'],
    title: '还差十五块起送',
    text: '宿舍群里有人甩了个拼单链接：「还差 15 块起送，谁来凑一单？」十分钟后，群里多出三杯奶茶和一份炸鸡。',
    choices: [{ t: '跟着点了一杯，当今晚的快乐水', e: { mind: 2, body: 1, study: -1 }, money: -18, f: 'flm_group_buy', note: '外卖送到时你才发现，自己桌上还摆着没吃完的晚饭。' }]
  },
  {
    id: 'flm_bus_321', stage: S, weight: 4, flavor: true, tags: ['flavor', 'life', 'tourism'],
    title: '321 路',
    text: '周末的公交挤得像沙丁鱼罐头。你抓着扶手站在过道，车一个急刹，整车厢的人同时朝同一个方向前倾，然后又若无其事地站直。',
    choices: [{ t: '挤到台东，逛了一下午', e: { experience: 2, social: 1, body: -1 }, money: -40, f: 'flm_bus_321', note: '你在台东吃了烤冷面，回来时发誓下次一定错峰出门。' }]
  },
  {
    id: 'flm_card_lost', stage: S, weight: 5, flavor: true, tags: ['flavor', 'life', 'money'],
    title: '校园卡不见了',
    text: '食堂结账时，你翻遍了口袋也没找到校园卡。后面排队的同学探过头来：「前面好了吗？」阿姨说：「先让后面结吧。」你退到一边，脸有点热。',
    choices: [{ t: '去自助机挂失，再补办一张', e: { experience: 2, mind: 1 }, money: -20, f: 'flm_card_lost', note: '新卡到手那一刻，你在背面贴了张便签，提醒自己别再弄丢。' }]
  },
  {
    id: 'flm_washing', stage: S, weight: 5, flavor: true, tags: ['flavor', 'dorm', 'life'],
    title: '洗衣房排队',
    text: '周末晚上，洗衣房四台机器转个不停，门口排着一排装着衣服的脸盆。有人在你前面小声嘀咕：「我这盆从七点放到九点了。」',
    choices: [{ t: '回宿舍手洗，顺便活动一下', e: { body: 1, mind: 1, experience: 1 }, money: -8, f: 'flm_washing', note: '你把衣服搓完晾在阳台，看着一排湿漉漉的衣架，居然有点成就感。' }]
  },
  {
    id: 'flm_pre_class', stage: S8, weight: 5, flavor: true, tags: ['flavor', 'study', 'social'],
    title: '课堂 pre',
    text: '下周轮到你们组做课堂 pre。组群里四个人，只有你在改 PPT；另外三个人分别在「加油」「你辛苦了」「要不我来？」之后没了下文。',
    choices: [{ t: '把演讲稿顺了三遍，硬着头皮上台', e: { study: 2, social: 2, anxiety: 1 }, f: 'flm_pre_class', note: '讲完之后老师点了点头：「你们组这位同学讲得挺清楚。」' }]
  },
  {
    id: 'flm_lab_data', stage: S8, weight: 4, flavor: true, tags: ['flavor', 'study', 'life'],
    title: '曲线又歪了',
    text: '实验跑了三个小时，结果出来时曲线歪得像过山车。师兄看了两秒：「参数是不是又设反了？」你盯着屏幕，决定先深呼吸。',
    choices: [{ t: '从头查参数，再来一遍', e: { study: 2, anxiety: 1, experience: 1 }, research: 2, f: 'flm_lab_data', note: '第三遍终于跑出了能看的线。你把它存了三份，命名交给了命运。' }]
  },
  {
    id: 'flm_old_friend', stage: [2, 3, 4, 5, 6, 7, 8], weight: 4, flavor: true, tags: ['flavor', 'social', 'tourism'],
    title: '高中同学来青岛',
    text: '高中同学突然发消息：「这周末来青岛玩，有空带路吗？」你盯着消息框，脑子里飞速盘算：栈桥、台东、啤酒博物馆，还有自己的钱包。',
    choices: [{ t: '当一天东道主，带他去看海', e: { social: 2, experience: 2, body: -1 }, money: -80, f: 'flm_old_friend', note: '你们在海边走了很久，聊起高中的事，好像中间那几年没发生过。' }]
  },
  {
    id: 'flm_court', stage: S, weight: 5, flavor: true, tags: ['flavor', 'body', 'life'],
    title: '球场又约满了',
    text: '学校球场预约系统每天八点放号。你定好闹钟准时点进去，页面转了两秒，显示：「今日场地已约满。」室友在旁边说：「我就说吧，得提前蹲。」',
    choices: [{ t: '改去操场跑两圈，别辜负晚风', e: { body: 2, mind: 2, study: -1 }, f: 'flm_court', note: '操场上人不少，你跑完两圈，觉得没抢到场地的坏运气也被风吹散了。' }]
  },
  {
    id: 'flm_sunrise', stage: [2, 4, 6, 8], weight: 4, flavor: true, tags: ['flavor', 'tourism', 'mind'],
    title: '凌晨四点的日出',
    text: '凌晨四点，宿舍群里有人发了一句：「有人去看日出吗？」十分钟后，四个人裹着外套站在校门口，脸上都写着「我为什么要答应」。',
    choices: [{ t: '看完日出，在路边摊吃碗热馄饨', e: { mind: 3, experience: 2, body: -1 }, money: -25, f: 'flm_sunrise', note: '太阳从海平面升起来的那一刻，谁都没说话。回去的车上，四个人睡得东倒西歪。' }]
  },
  {
    id: 'flm_new_flag', stage: [1, 3, 5, 7], weight: 5, flavor: true, tags: ['flavor', 'life', 'study'],
    title: '新学期的四个 flag',
    text: '新学期第一周，你买了一个新本子，在第一页写下「早起、背单词、跑步、少熬夜」。写到第四条时，你看了看表，已经十一点半了。',
    choices: [{ t: '合上本子，明天从第一条开始', e: { study: 2, mind: 2, experience: 1 }, money: -10, f: 'flm_new_flag', note: '本子很漂亮。至于能坚持几天，你决定先不想那么远。' }]
  },
  {
    id: 'flm_secondhand', stage: [1, 3, 5, 7], weight: 5, flavor: true, tags: ['flavor', 'study', 'money'],
    title: '跳蚤市场的旧教材',
    text: '开学第一周，教材清单发到群里，十几本书加起来好几百。楼下跳蚤市场，学长摆了个摊：「正版旧书，笔记齐全，半价。」',
    choices: [{ t: '挑了两本笔记最全的旧书', e: { study: 2, experience: 1, mind: 1 }, money: -45, f: 'flm_secondhand', note: '旧书的扉页写着上一个主人的名字，旁边还有一行小字：「加油，这科不难。」' }]
  },
  {
    id: 'flm_vending', stage: S, weight: 4, flavor: true, tags: ['flavor', 'life', 'fun'],
    title: '售货机吞币',
    text: '教学楼下的自动售货机吞了你三块钱，饮料却卡在货道里没掉下来。你拍了拍机器，旁边路过的同学说：「拍左边，用力点，我们这栋楼的都这么干。」',
    choices: [{ t: '照做，饮料真的掉了出来', e: { mind: 2, social: 1, experience: 1 }, money: -3, f: 'flm_vending', note: '你拿着饮料，朝那位陌生同学举了举，对方回了个大拇指。' }]
  },
  {
    id: 'flm_grad_suit', stage: [7, 8, 9, 10], weight: 5, flavor: true, tags: ['flavor', 'social', 'life'],
    title: '学士服租赁',
    text: '毕业季，校门口照相馆挂出横幅：「学士服租赁，毕业照跟拍。」你站在门口看了半天，老板热情地招呼：「同学，提前预定有优惠，还能送一张冲洗。」',
    choices: [{ t: '先租一套，和室友拍一张正经的', e: { social: 2, mind: 3, experience: 1 }, money: -60, f: 'flm_grad_suit', note: '照片洗出来，你们几个人站得笔直，笑得都有点傻。' }]
  },
  {
    id: 'flm_club_fair', stage: [1, 3, 5, 7], weight: 5, flavor: true, tags: ['flavor', 'social', 'life'],
    title: '百团大战',
    text: '九月，大学生活动中心门口摆满了社团摊位：街舞、吉他、辩论、摄影、机器人……每个摊位前都有人在喊：「学弟学妹看看！加群送小礼品！」',
    choices: [{ t: '扫了三个二维码，领了一把扇子', e: { social: 2, experience: 2, study: -1 }, f: 'flm_club_fair', note: '三个群你当晚都设了免打扰，但扇子一直用到了第二年夏天。' }]
  }
]
