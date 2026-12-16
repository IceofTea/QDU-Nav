/**
 * 青大模拟器 · 完整版「大学生活」随机事件
 * ---------------------------------------------------------------------------
 * 校园跑、新生推销、校园卡、深夜小广告、家教、学生会外快、生活费见底、逃课。
 * 这些事件围绕「生活费 / 阅历 / 焦虑」设计，让经济系统真正参与选择。
 */

export const DETAIL_STUDENT_LIFE_EVENTS = [
  {
    id: 'r_campus_run', stage: [1, 2, 3, 4], weight: 3, tags: ['life', 'money', 'body'],
    req: { beforeDate: [2022, 9] },
    title: '校园跑',
    text: '体育课要求本学期完成 80 公里校园跑，APP 上的轨迹一圈圈叠在剑湖和操场之间。有人早起绕湖，有人在宿舍摇手机，还有人明码标价：代跑一次 20，包月 300。',
    choices: [
      { t: '早起自己跑，顺便看日出', e: { mind: 2, experience: 2, anxiety: -2 }, money: -60, f: 'run_self', note: '你从剑湖跑到操场，耳机里放着歌，第一次觉得早八也没那么难受。' },
      { t: '花 80 元找人代跑', e: { body: 1, anxiety: 3 }, money: -80, f: 'run_cheat', note: '轨迹是假的，心虚是真的。每次体育课点名你都有点紧张。' },
      { t: '先不跑，期末再说', e: { study: 1, anxiety: 5 }, f: 'run_lazy', note: '你把 APP 通知划掉，决定把问题留给期末的自己。' }
    ]
  },
  {
    id: 'r_pen_scam', stage: [1, 2], weight: 2, tags: ['life', 'money', 'scam'],
    title: '卖笔的“学长”',
    text: '宿舍门被敲响，一个自称「创业实践」的学长拎着一盒中性笔，说自己是勤工俭学，一支 20 元，买一盒支持一下。他胸前的学生证晃了一下，你还没看清照片，他就收回了口袋。',
    choices: [
      { t: '礼貌拒绝，提醒室友别买', e: { mind: 2, social: 2 }, money: -60, f: 'pen_aware', note: '你在宿舍群里发了句「有人上门卖笔别开门」，阿姨回了个大拇指。' },
      { t: '买一盒，支持一下创业', e: { experience: 3, anxiety: 3 }, money: -120, f: 'pen_buy', note: '笔写了两周就断墨。你后来在学校通报里看到，那伙人根本不是学生。' },
      { t: '跟着他一起扫楼卖笔', e: { social: 3, anxiety: 6 }, money: -300, badEnd: 'end_pen', note: '你交了 300 元「拿货费」，第二天辅导员在群里找你。' }
    ]
  },
  {
    id: 'r_quilt_scam', stage: [1, 2], weight: 2, tags: ['life', 'money'],
    title: '宿舍楼下的被子',
    text: '降温前，宿舍楼下摆出一排「学长学姐自用」的被子，说原价 599，新生价 280。标签上的厂名被剪掉了，摸起来有点薄。室友已经准备扫码。',
    choices: [
      { t: '去正规超市买，贵点但放心', e: { mind: 2, experience: 2 }, money: -180, f: 'quilt_smart', note: '你抱着被子回宿舍，虽然不是最便宜，但晚上睡得很踏实。' },
      { t: '和室友拼单，省一点是一点', e: { social: 2, anxiety: 2 }, money: -220, f: 'quilt_group', note: '被子到手才发现尺寸不对，你们四个人盖着一条毯子笑了半天。' },
      { t: '先不买，等双十一', e: { study: 2, anxiety: 3 }, f: 'quilt_wait', note: '你裹着外套睡了几天，终于在双十一等到了半价。' }
    ]
  },
  {
    id: 'r_card_scam', stage: [1, 2], weight: 2, tags: ['life', 'money', 'scam'],
    title: '校园卡推销',
    text: '食堂门口有人拦住你：「学弟，校园卡充 200 送 200，今天最后一天。」他掏出一个没有营业厅标志的二维码，旁边还摆着一摞没拆封的卡。',
    choices: [
      { t: '去官方营业厅问清楚', e: { mind: 2, experience: 2 }, money: -30, f: 'card_report', note: '营业厅说根本没有这个活动。你顺手把二维码发给了保卫处。' },
      { t: '充 200，反正要用', e: { anxiety: 5, experience: 3 }, money: -200, f: 'card_scam', note: '第二天卡就失效了。你看着那个空摊位，第一次知道「校园卡」也有假的。' },
      { t: '转头就走，提醒同学', e: { social: 2, mind: 2, study: -1 }, f: 'card_aware', note: '你在班级群里发了提醒，班长说已经有人上当了。' }
    ]
  },
  {
    id: 'r_night_ad', stage: [1, 2, 3], weight: 1, tags: ['life', 'money', 'scam'],
    title: '门缝里的小广告',
    text: '晚上回宿舍，门缝里塞着一张卡片，印着二维码和「同城上门、学生兼职」几个字。室友看了一眼说：「别扫，十有八九是诈骗。」卡片背面还写着「先交保证金」。',
    choices: [
      { t: '扔进垃圾桶，提醒室友', e: { mind: 2, social: 2, anxiety: -1, study: -1 }, f: 'ad_aware', note: '你把卡片撕碎扔了。后来听说隔壁楼有人被骗了 500 元。' },
      { t: '扫码看看是什么', e: { anxiety: 9, experience: 4 }, money: -500, f: 'ad_scammed', note: '对方让你交 500 元「保证金」，转过去就被拉黑了。你没敢和家里说。' },
      { t: '拍照发给宿管阿姨', e: { social: 3, mind: 2, study: -1 }, f: 'ad_reporter', note: '阿姨在楼群里发了通知，还夸你警惕性高。' }
    ]
  },
  {
    id: 'r_tutor', stage: [2, 3, 4, 5, 6], weight: 3, tags: ['work', 'money', 'study'],
    title: '家教兼职',
    text: '学长介绍了一份家教：给一个初二学生补数学，一次两小时，150 元，地点在李村。你算了一下，一周两次，一个月能挣一千多，但来回地铁要一个半小时。',
    choices: [
      { t: '接下这份家教', e: { study: 3, experience: 3, body: -3, anxiety: 2 }, money: 600, quiz: 'tutor', f: 'tutor', note: '你第一次靠自己的知识挣钱。学生妈妈还给你装了一袋水果。' },
      { t: '先试课一次，再决定', e: { social: 3, experience: 2, study: -1 }, money: 150, quiz: 'tutor', f: 'tutor_try', note: '试课很顺利，但你发现路上太远，决定只接周末。' },
      { t: '不接，先把学习顾好', e: { study: 5, mind: 2 }, money: -45, f: 'tutor_decline', note: '你把时间留给了图书馆，心里有点可惜，但也不后悔。' }
    ]
  },
  {
    id: 'r_union_join', stage: [1, 2], weight: 2, tags: ['social', 'life'],
    title: '学生会招新',
    text: '学生会招新的摊位在食堂门口排了很长的队。有人说能锻炼能力，有人说就是搬桌子写推文，还有人悄悄告诉你：「进了以后，活动经费和外面合作的机会不少。」',
    choices: [
      { t: '报名，从干事做起', e: { social: 3, skill: 2, body: -2, anxiety: 2 }, comp: 2, f: 'student_union', note: '你成了办公室干事，第一次学会写会议纪要、借教室、对接赞助。' },
      { t: '去当普通志愿者', e: { social: 2, experience: 2, study: -1 }, vol: 2, f: 'union_volunteer', note: '你不想被会议占满，但大型活动还是会去帮忙。' },
      { t: '不感兴趣，回去学习', e: { study: 2, mind: 2 }, money: -30, f: 'union_skip', note: '你从人群外绕过去，觉得安静也挺好。' }
    ]
  },
  {
    id: 'r_union_perk', stage: [3, 4, 5, 6], weight: 4, tags: ['social', 'money', 'work'],
    req: { flag: 'student_union' },
    title: '学生会的“外快”',
    text: '活动结束后，赞助商私下找到你：「以后物料走我们这边，给你留 10 个点。」部长暗示这很正常，隔壁部门也有人接私活。你看着报销单，犹豫了。',
    choices: [
      { t: '按规矩走，不碰灰色收入', e: { mind: 2, social: 2 }, money: -30, f: 'union_clean', note: '你把报价单交回办公室。虽然少赚一笔，但睡得踏实。' },
      { t: '接一次私活，补贴生活费', e: { experience: 2, anxiety: 4 }, money: 500, f: 'union_side', note: '你赚了 500 元，也第一次知道「外快」两个字后面跟着多少麻烦。' },
      { t: '把机会让给更缺钱的同学', e: { social: 2, mind: 2, study: -1 }, f: 'union_kind', note: '同学请你喝了杯奶茶，你觉得这份人情比钱更暖。' }
    ]
  },
  {
    id: 'r_money_low', stage: [1, 2, 3, 4, 5, 6, 7, 8], weight: 5, tags: ['life', 'money'],
    req: { moneyMax: 200 },
    title: '生活费见底',
    text: '饭卡余额 36.5 元，花呗还有一周到期。宿舍群里在约火锅，你说自己不饿。手机里妈妈发来消息：「钱还够不够？」你盯着输入框，删了又写。',
    choices: [
      { t: '跟家里说实话', e: { mind: -2, social: 1 }, money: 500, f: 'money_family', note: '妈妈转来 500 元，又发了一句「别省饭钱」。你鼻子有点酸。' },
      { t: '接个周末兼职撑过去', e: { body: -3, study: -2, experience: 3 }, money: 300, f: 'money_parttime', note: '你发了一天传单，回宿舍倒头就睡，但饭卡终于有钱了。' },
      { t: '省吃俭用，熬到月底', e: { anxiety: 5, body: -2 }, money: 100, f: 'money_saver', note: '你连续吃了一周食堂最便宜的窗口，看到肉都觉得亲切。' }
    ]
  },
  {
    id: 'r_skip_class', stage: [2, 3, 4, 5, 6], weight: 2, tags: ['life', 'study', 'tourism'],
    title: '翘课去看海',
    text: '下午是节不太点名的选修课，窗外天气好得过分。室友在小群里发了一张小麦岛的照片：「走不走？」你看了一眼课表，又看了一眼海。',
    choices: [
      { t: '翘课去小麦岛', e: { mind: 3, experience: 4, study: -3, anxiety: -3 }, f: 'skip_sea', note: '你们在海边坐到日落。回来的公交上，你有点心虚，但不后悔。' },
      { t: '去上课，周末再去', e: { study: 5, mind: 2 }, money: -45, f: 'skip_no', note: '你坐在教室里，心飘到了海边。下课后还是去操场走了一圈。' },
      { t: '让室友帮忙答到', e: { anxiety: 4, social: 1 }, money: -50, f: 'skip_cover', note: '老师没点名，但你整节课都在担心。' }
    ]
  }
]
