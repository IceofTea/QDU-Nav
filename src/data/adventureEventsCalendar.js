/**
 * 青大模拟器 · 完整版「真实时间线」事件
 * ---------------------------------------------------------------------------
 * 这些事件按入学年级 + 学期换算出的公历年份触发，不依赖随机抽取。
 * 2022 年 12 月提前放假、期末推迟到 2023 年 2 月开学后，是 2019–2022 级
 * 共同经历的一段特殊学期。2025 年 9 月 7566 台空调进宿舍：2021 级大四时
 * 听说要装、毕业才装上，留校研究生能享受；2022–2025 级按在校时间触发。
 * 文本按校园记忆做了虚构化处理。
 */

export const DETAIL_CALENDAR_EVENTS = [
  {
    id: 'nostalgia_early_holiday', stage: [1, 3, 5, 7], month: [4], weight: 20,
    tags: ['nostalgia', 'study', 'calendar'], egg: true,
    req: { yearMin: 2019, yearMax: 2022, calendarYear: 2022 },
    title: '提前放假',
    text: '12 月中旬，学校通知提前放假。期末考试推迟到 2023 年 2 月，寒假开学后再考。宿舍楼里先是一阵欢呼，随后大家开始算：书还没复习完，行李先收拾了。',
    choices: [
      { t: '把书带回家，寒假按计划复习', e: { study: 6, mind: 2 }, money: -30, f: 'holiday_study', note: '你塞了半箱书回家，寒假每天在书桌前打卡。' },
      { t: '先痛快玩，开学再突击', e: { mind: 2, study: -3 }, f: 'holiday_fun', note: '你把书塞进行李箱最底层，回家先睡了两天。' },
      { t: '拉同学组队，寒假互相打卡', e: { study: 5, social: 2 }, money: -45, f: 'holiday_group', note: '你们拉了个打卡群，每天互相发学习截图。' }
    ]
  },
  {
    id: 'nostalgia_makeup_exam', stage: [2, 4, 6, 8], weight: 20,
    tags: ['nostalgia', 'study', 'calendar'], egg: true,
    req: { yearMin: 2019, yearMax: 2022, calendarYear: 2023 },
    title: '寒假开学后的期末',
    text: '推迟的期末考试在开学第一周补上。寒假复习的和没复习的，坐在同一间考场里。卷子发下来，你发现第一道大题就是寒假前老师划的重点。',
    choices: [
      { t: '按寒假计划答完，稳住了', e: { study: 5, mind: 2 }, money: -30, f: 'exam_pass', note: '你答得很顺，出考场时有种捡回一学期的感觉。' },
      { t: '寒假没怎么看，硬着头皮写', e: { study: -1, mind: -3, anxiety: 2, body: 1 }, f: 'exam_unprepared', note: '你写完最后一个字就交了卷。成绩按平时分和卷面正常结算，能不能过要看这学期期末。' },
      { t: '考完就去找老师问范围 / 答疑', e: { study: 2, social: 2, mind: -1 }, f: 'ask_teacher', note: '老师给你划了范围，还提醒你下学期别再拖到考前。' }
    ]
  },
  {
    id: 'nostalgia_ac_wait', stage: [7], month: [1], weight: 20,
    tags: ['nostalgia', 'calendar'], egg: true,
    req: { yearMin: 2021, yearMax: 2021, calendarYear: 2024 },
    title: '听说要装空调了',
    text: '2024 年秋天，宿舍群里传开一张截图：学校要给学生宿舍装空调，7566 台，覆盖所有楼栋。你们算了算工期，有人说「大四下学期应该能吹上」，有人说「别高兴太早，毕业前能装完就不错」。',
    choices: [
      { t: '认真填了空调安装问卷', e: { social: 2, mind: 2, study: -1 }, f: 'ac_wish', note: '你在问卷里写了「希望毕业前能吹上」，提交后盯着页面看了很久。' },
      { t: '和室友打赌毕业前能不能装上', e: { social: 2, mind: 2, study: -1 }, f: 'ac_bet', note: '你们赌了一顿烧烤，输的人请客。' },
      { t: '觉得跟自己没关系，继续写论文', e: { study: 5, mind: -2 }, f: 'ac_calm', note: '你把群消息划掉，继续改论文。' }
    ]
  },
  {
    id: 'nostalgia_ac_grad', stage: [8], month: [2], weight: 20,
    tags: ['nostalgia', 'calendar'], egg: true,
    req: { yearMin: 2021, yearMax: 2021, calendarYear: 2025 },
    title: '毕业前没等到的空调',
    text: '2025 年春天，施工队进了隔壁楼栋，你们楼排在暑假之后。毕业照拍完那天，你路过堆在楼下的空调外机，室友说：「等九月装好，我们已经不在了。」',
    choices: [
      { t: '去后勤问问能不能提前装', e: { social: 2, experience: 3, mind: -2 }, f: 'ac_ask', note: '后勤老师说工期排好了，改不了。你道了谢，心里有点空。' },
      { t: '和室友在空调外机旁拍张合影', e: { social: 2, experience: 3 }, money: -60, f: 'ac_photo', note: '照片里你们笑得很大声，配文：「2021 级，空调绝缘体。」' },
      { t: '把期待留给九月，安心毕业', e: { mind: 2, study: 2 }, money: -45, f: 'ac_letgo', note: '你想，反正以后回校还能吹到。' }
    ]
  },
  {
    id: 'nostalgia_ac', stage: [7], month: [1], weight: 20,
    tags: ['nostalgia', 'calendar'], egg: true,
    req: { yearMin: 2022, yearMax: 2022, calendarYear: 2025 },
    title: '空调进宿舍',
    text: '2025 年 9 月，施工队进了宿舍楼，7566 台空调陆续装进学生宿舍。师傅扛着外机在墙上打孔，宿舍群从早上就开始沸腾：「我们这栋什么时候装？」「以后是不是可以不开风扇了？」',
    choices: [
      { t: '帮师傅递工具、清理现场', e: { social: 2, skill: 2, mind: -1 }, f: 'ac_helper', note: '师傅夸你懂事，还教你怎么清洗滤网。' },
      { t: '在宿舍群里直播安装进度', e: { social: 2, mind: 2, study: -1 }, f: 'ac_reporter', note: '你的直播被隔壁宿舍转发了，连毕业的学长都来问「真的装上了？」' },
      { t: '拍一条视频，记下这个夏天', e: { experience: 3, mind: 2 }, money: -60, f: 'ac_recorder', note: '视频最后，你把镜头对准新装的空调，配文：「2025，青大宿舍进入空调时代。」' }
    ]
  },
  {
    id: 'now_ac', stage: [1, 3, 5, 7], month: [1], weight: 20,
    tags: ['now', 'calendar'], egg: false,
    req: { yearMin: 2023, calendarYear: 2025 },
    title: '空调自由',
    text: '2025 年，学校完成了 7566 台空调安装，学生宿舍实现空调全覆盖。你在宿舍里按下遥控器，冷风吹出来，室友感叹：「伟大的空调已降临他忠诚的青大。」',
    choices: [
      { t: '把温度调到 26 度，节能', e: { mind: 2, body: 3, anxiety: 1 }, f: 'ac_26', note: '你们裹着被子吹空调，觉得大学生活圆满了。' },
      { t: '邀请隔壁宿舍来蹭空调', e: { social: 2, mind: 2, study: -1 }, f: 'ac_host', note: '六个人挤在宿舍里打牌，像过年。' }
    ]
  },
  {
    id: 'covid_2020_online', stage: [2], month: [1], weight: 30,
    tags: ['nostalgia', 'covid', 'calendar', 'study'], egg: true,
    req: { yearMin: 2019, yearMax: 2019, calendarYear: 2020 },
    title: '停课不停学',
    text: '2020 年 2 月，开学时间一推再推。学校通知「停课不停学」，2 月 17 日开始线上教学。你家的书桌成了课桌，班群每天统计打卡，老师在屏幕那头问「能听到吗」。',
    choices: [
      { t: '按课表上课，笔记照记', e: { study: 5, mind: 1 }, money: -60, f: 'covid_online_focus', note: '你把电脑架高，坐姿比在学校还端正。' },
      { t: '挂机签到，继续睡', e: { study: -3, mind: 2 }, f: 'covid_online_sleep', note: '你睡到下课，签到链接差点过期。' },
      { t: '帮同学代签，卖个人情', e: { social: 2, anxiety: 3 }, f: 'covid_online_help', note: '你帮三个人签了到，老师说「怎么都是同一个 IP」。' }
    ]
  },
  {
    id: 'covid_2020_home', stage: [2], month: [2], weight: 30,
    tags: ['nostalgia', 'covid', 'calendar', 'life'], egg: true,
    req: { yearMin: 2019, yearMax: 2019, calendarYear: 2020 },
    title: '宅家早八',
    text: '宅家第 8 周，早八的闹钟响了。你打开腾讯会议，老师的声音卡成电音。妈妈在门外喊「先吃饭」，你盯着屏幕上的共享文档，不知道自己到底在不在上课。',
    choices: [
      { t: '起床开摄像头，认真听', e: { study: 2, body: 1, mind: -1 }, f: 'covid_home_focus', note: '你成了少数开着摄像头的人，老师点名都先叫你。' },
      { t: '关麦继续躺，反正不点名', e: { study: -2, mind: 2, anxiety: -2 }, f: 'covid_home_lie', note: '你听着听着又睡着了，醒来时已经下课，意外地睡了个好觉。' },
      { t: '边听课边帮家里干活', e: { body: 3, mind: 2, study: -1 }, f: 'covid_home_chore', note: '你一边择菜一边听完了半节课，妈妈说你懂事多了。' }
    ]
  },
  {
    id: 'covid_2020_return', stage: [2], month: [3], weight: 30,
    tags: ['nostalgia', 'covid', 'calendar', 'choice'], egg: true,
    req: { yearMin: 2019, yearMax: 2019, calendarYear: 2020 },
    title: '不返校的春季学期',
    text: '5 月，学校通知：非毕业年级本学期不返校，继续线上教学；只有毕业年级和必须做实验的研究生分批返校。宿舍群安静了一会儿，有人发了一句：「那我们这学期就在家过完了？」你看着窗外，第一次觉得「大一下」这三个字有点不真实。',
    choices: [
      { t: '按课表上网课，把学分稳住', e: { study: 5, mind: 2 }, money: -45, f: 'covid_return_online', note: '你把电脑架高，每天按时进会议，笔记记得比在学校还全。' },
      { t: '报名社区防疫志愿者', e: { social: 2, experience: 3, body: -2, anxiety: 2 }, vol: 4, f: 'covid_return_volunteer', note: '你在小区门口测体温、登记，认识了几个以前从没说过话的邻居。' },
      { t: '提前复习，准备开学考试', e: { study: 6, anxiety: 2, mind: 1 }, f: 'covid_return_review', note: '你把下学期的教材翻了一遍，虽然不知道什么时候能回学校。' }
    ]
  },
  {
    id: 'covid_2020_final', stage: [2], month: [4], weight: 30,
    tags: ['nostalgia', 'covid', 'calendar', 'exam'], egg: true,
    req: { yearMin: 2019, yearMax: 2019, calendarYear: 2020 },
    title: '2020 春 · 线上期末',
    text: '期末改成线上。有人开卷，有人双机位，有人提前把重点贴在屏幕边上。老师反复强调「诚信考试」，群里却流传着各种「不会被发现」的办法。',
    choices: [
      { t: '按规矩考，会多少写多少', e: { study: 5, mind: 2 }, money: -45, f: 'covid_final_honest', note: '你答得不算完美，但交卷时心里很踏实。' },
      { t: '把资料放在手边，赌没人看', e: { study: 2, anxiety: 4, experience: 2 }, f: 'covid_final_risk', note: '你整场都在瞟屏幕边缘，考完手心全是汗。不过你第一次知道线上考试原来有这么多门道。' },
      { t: '和同学组队复习，互相提问', e: { study: 2, social: 2 }, money: -45, f: 'covid_final_group', note: '你们开着语音互相抽背，比一个人复习效率高多了。' }
    ]
  },
  {
    id: 'covid_2020_fall', stage: [1, 3], month: [1], weight: 30,
    tags: ['nostalgia', 'covid', 'calendar', 'life'], egg: true,
    req: { yearMin: 2019, yearMax: 2020, calendarYear: 2020 },
    title: '非必要不出校',
    text: '2020 年 9 月，校门只开一个，进出要审批，外卖送到栅栏边。辅导员在群里说「非必要不出校」，底下有人回「收到」，有人发了一个叹气的表情。',
    choices: [
      { t: '遵守规定，把生活圈缩到校园', e: { study: 2, mind: -1 }, money: -30, f: 'covid_fall_obey', note: '你把活动范围缩到宿舍、食堂、教学楼，三点一线。' },
      { t: '翻墙出去吃顿烧烤', e: { social: 2, mind: 2, anxiety: 3 }, money: -60, f: 'covid_fall_sneak', note: '你们从操场边的缺口钻出去，回来时心跳得很快。' },
      { t: '报名校内防疫志愿者', e: { social: 2, experience: 2, body: -1 }, vol: 3, f: 'covid_fall_volunteer', note: '你戴着红袖标在食堂门口测温，认识了半个学院的人。' }
    ]
  },
  {
    id: 'covid_2020_nucleic', stage: [1, 3], month: [2], weight: 30,
    tags: ['nostalgia', 'covid', 'calendar', 'event'], egg: true,
    req: { yearMin: 2019, yearMax: 2020, calendarYear: 2020 },
    title: '全城核酸',
    text: '2020 年 10 月，青岛出现疫情，全市 5 天完成千万人核酸检测。学校连夜组织，操场排起长队，喇叭喊「保持一米距离」，队伍从体育馆一直排到剑湖边。',
    choices: [
      { t: '报名志愿者，维持队伍秩序', e: { social: 2, body: -2, experience: 2 }, vol: 4, f: 'covid_captain', note: '你从傍晚站到凌晨，嗓子喊哑了，但队伍一直没乱。' },
      { t: '排完队赶紧回宿舍', e: { mind: -2, study: 1 }, money: -45, f: 'covid_nucleic_done', note: '你排了一个半小时，棉签在喉咙里转了两圈，眼泪差点出来。好在排队时背了几个单词。' },
      { t: '给排队的同学送热水', e: { social: 2, mind: 2 }, money: -30, f: 'covid_nucleic_water', note: '你拎着暖壶在队伍里穿行，有人说「这比男朋友靠谱」。' }
    ]
  },
  {
    id: 'covid_2020_wall', stage: [1, 3], month: [3], weight: 30,
    tags: ['nostalgia', 'covid', 'calendar', 'life'], egg: true,
    req: { yearMin: 2019, yearMax: 2020, calendarYear: 2020 },
    title: '外卖墙',
    text: '封校第 N 天，外卖墙成了校园最热闹的地方。保安在旁边喊「快点拿」，有人隔着栅栏和外卖小哥对暗号，还有人举着手机直播「青大外卖墙」。',
    choices: [
      { t: '帮室友一起带饭', e: { social: 2, body: 1, mind: -1 }, f: 'covid_wall_group', note: '你拎着六份饭穿过操场，像送外卖的。' },
      { t: '在宿舍研究电煮锅', e: { skill: 2, mind: 2, anxiety: 2 }, f: 'covid_wall_cook', note: '你煮了一锅面，宿管阿姨在门外敲了敲，你赶紧把锅藏进柜子。' },
      { t: '算了，去食堂吃', e: { body: 1, mind: 2 }, money: -20, f: 'covid_wall_canteen', note: '食堂人不多，你坐在窗边，一个人安安静静吃完了一顿饭。' }
    ]
  },
  {
    id: 'covid_2021_vaccine', stage: [2, 4], month: [2], weight: 28,
    tags: ['nostalgia', 'covid', 'calendar', 'body'], egg: true,
    req: { yearMin: 2019, yearMax: 2020, calendarYear: 2021 },
    title: '一起苗苗苗',
    text: '2021 年春天，学校组织集中接种新冠疫苗。体育馆排起长队，有人怕疼，有人拍照发朋友圈，医生说「回去多喝水，别剧烈运动」。',
    choices: [
      { t: '排队接种，打完观察半小时', e: { body: -1, mind: 2, anxiety: -1 }, f: 'covid_vaccine_yes', note: '你按着棉签走出体育馆，胳膊酸了两天。' },
      { t: '当志愿者，引导同学填表', e: { social: 2, body: -2, experience: 2 }, vol: 3, f: 'covid_vaccine_vol', note: '你把同一句话说了两百遍，回宿舍倒头就睡。' },
      { t: '犹豫了半天，没打', e: { anxiety: 2, mind: -1, body: 3 }, f: 'covid_vaccine_no', note: '你看着同学发的手臂照片，心里有点后悔。不过省下的时间，你补了一个长长的午觉。' }
    ]
  },
  {
    id: 'covid_2021_freshman', stage: [1], month: [1], weight: 28,
    tags: ['nostalgia', 'covid', 'calendar', 'life'], egg: true,
    req: { yearMin: 2021, yearMax: 2021, calendarYear: 2021 },
    title: '扫码入学',
    text: '2021 年 9 月，你拖着行李进校。校门口扫码、测温、查核酸，家长只能送到门口。学长举着牌子喊「新生这边走」，声音盖过了行李箱的轮子声。',
    choices: [
      { t: '跟着流程走，先把手续办完', e: { mind: 2, experience: 1 }, money: -45, f: 'covid_freshman_flow', note: '你半小时就办完了报到，比想象中顺利。' },
      { t: '和爸妈在校门口合影', e: { mind: 2, social: 2, study: -1 }, f: 'covid_freshman_photo', note: '照片里你笑得有点拘谨，爸妈站在身后，行李堆了一地。' },
      { t: '抱怨流程太麻烦', e: { mind: -1, anxiety: 2, social: 2, experience: 1 }, f: 'covid_freshman_complain', note: '你嘟囔了一路，旁边一个新生也跟着吐槽，你们就这么认识了。流程你也算摸熟了。' }
    ]
  },
  {
    id: 'covid_2022_spring', stage: [2, 4, 6], month: [1], weight: 30,
    tags: ['nostalgia', 'covid', 'calendar', 'event'], egg: true,
    req: { yearMin: 2019, yearMax: 2021, calendarYear: 2022 },
    title: '3 月的封校通知',
    text: '2022 年 3 月，莱西出现疫情。学校连夜通知封校，线下课改线上，图书馆闭馆，快递暂停。宿舍群里不断弹出「别慌」，但没人真的不慌。',
    choices: [
      { t: '囤好物资，安心上网课', e: { study: 2, mind: -1 }, money: -100, f: 'covid_2022_stock', note: '你买了泡面、纸巾和常用药，把书桌收拾出来当课桌。' },
      { t: '报名防疫志愿者', e: { social: 2, body: -3, experience: 2 }, vol: 4, f: 'covid_captain', note: '你负责给隔离宿舍送饭，防护服里的衣服湿了又干。' },
      { t: '抢票想回家', e: { anxiety: 5, mind: -2, experience: 2 }, money: -200, f: 'covid_2022_flee', note: '你刷了一晚上票，最后发现离校也要审批。倒是把离校流程摸得一清二楚。' }
    ]
  },
  {
    id: 'covid_2022_lockdown', stage: [2, 4, 6], month: [2], weight: 30,
    tags: ['nostalgia', 'covid', 'calendar', 'life'], egg: true,
    req: { yearMin: 2019, yearMax: 2021, calendarYear: 2022 },
    title: '封校第 30 天',
    text: '封校第 30 天。每天核酸、抗原自测、食堂打包回宿舍。有人在操场跑步，有人在阳台唱歌，有人开始数楼下开了几朵花。你发现自己已经很久没出过校门。',
    choices: [
      { t: '每天操场跑三公里', e: { body: 3, mind: 2, study: -1 }, f: 'covid_2022_run', note: '你绕着操场一圈一圈跑，把烦躁都跑掉了。' },
      { t: '在宿舍跟着视频健身', e: { body: 3, skill: 2 }, money: -30, f: 'covid_2022_fit', note: '你和室友跟着视频跳操，楼下上来敲了两次门。' },
      { t: '躺着刷手机，等解封', e: { mind: -3, anxiety: 4, body: 1, experience: 2 }, f: 'covid_2022_wait', note: '你刷到别人出去玩的照片，心里更闷了。不过你倒是把各种校园防疫段子看了个遍。' }
    ]
  },
  {
    id: 'covid_2022_unlock', stage: [2, 4, 6], month: [3], weight: 30,
    tags: ['nostalgia', 'covid', 'calendar', 'event'], egg: true,
    req: { yearMin: 2019, yearMax: 2021, calendarYear: 2022 },
    title: '5 月 17 日，解封',
    text: '5 月 17 日，学校通知解封。封了将近两个月的校门重新打开，学生持证进出。晚上，你和室友走出校门，街上的灯亮得有点不真实，有人站在路边深吸了一口气。',
    choices: [
      { t: '去吃一顿火锅', e: { social: 2, mind: 3 }, money: -120, f: 'covid_2022_hotpot', note: '你们吃到宿舍快关门，谁都没提封校这三个月。' },
      { t: '去海边吹风', e: { mind: 3, body: 3 }, money: -45, f: 'covid_2022_sea', note: '你在海边站了很久，觉得风都是甜的。' },
      { t: '先给家里打个电话', e: { mind: 2, social: 2, study: -1 }, f: 'covid_2022_call', note: '妈妈在电话那头说「解封就好」，你听见她松了口气。' }
    ]
  },
  {
    id: 'covid_2022_final', stage: [2, 4, 6], month: [4], weight: 28,
    tags: ['nostalgia', 'covid', 'calendar', 'exam'], egg: true,
    req: { yearMin: 2019, yearMax: 2021, calendarYear: 2022 },
    title: '解封后的期末',
    text: '解封后的期末周，图书馆重新开放，座位要靠抢。封校期间落下的实验课要补，老师把考试范围又划了一遍，说「这学期大家都不容易」。',
    choices: [
      { t: '泡图书馆，把落下的补上', e: { study: 5, body: -2 }, f: 'covid_2022_library', note: '你连续去了七天图书馆，闭馆音乐成了你的闹钟。' },
      { t: '找同学借封校期间的笔记', e: { study: 2, social: 2, mind: -1 }, f: 'covid_2022_notes', note: '你借到一本记得密密麻麻的笔记，像捡到了宝。' },
      { t: '先玩两天，反正都解封了', e: { mind: 2, study: -3 }, f: 'covid_2022_play', note: '你和室友去台东逛到很晚，回来才想起还有考试。' }
    ]
  },
  {
    id: 'covid_2022_freshman', stage: [1], month: [1], weight: 28,
    tags: ['nostalgia', 'covid', 'calendar', 'life'], egg: true,
    req: { yearMin: 2022, yearMax: 2022, calendarYear: 2022 },
    title: '2022 级报到',
    text: '2022 年 9 月，你入学了。报到流程比想象中长：扫码、测温、核酸、行李消杀。家长只能送到校门口，你一个人拖着箱子走进校园，学长在远处喊「这边」。',
    choices: [
      { t: '自己把行李搬上六楼', e: { body: -3, mind: 2, experience: 2 }, f: 'covid_2022_move', note: '你歇了三次才搬完，胳膊第二天抬不起来。' },
      { t: '找学长帮忙', e: { social: 2, mind: 2 }, money: -30, f: 'covid_2022_help', note: '学长一口气帮你拎了两个箱子，你记住了他的宿舍号。' },
      { t: '在校门口和爸妈多站一会儿', e: { mind: 2, study: -1 }, f: 'covid_2022_bye', note: '你看着他们的车走远，才转身走进校门。' }
    ]
  },
  {
    id: 'night_run_2022', stage: [1, 3, 5, 7], month: [4], weight: 60,
    tags: ['nostalgia', 'calendar', 'social', 'mind'], egg: true,
    req: { yearMin: 2019, yearMax: 2022, calendarYear: 2022 },
    title: '12 月 4 日的操场',
    text: '12 月 4 日，晚上九点多，宿舍群里忽然有人发了一句：「操场好多的人。」你拉开窗帘，操场方向亮着一片手机灯光，隐约能听见有人在喊，但隔着风，听不清喊什么。室友已经穿上外套，回头问你：「去不去？」',
    choices: [
      { t: '穿上外套，去操场看看', e: { mind: 7, social: 5, anxiety: -3, experience: 5, body: -1 }, nightRun: 'join', f: 'night_run_join', note: '你站在人群外圈，听清了那几句诉求：提前放假，开学再考试。没有人组织，也没有人喊口号，大家只是绕着跑道走。后来老师出面，说学校会认真研究，让大家先回宿舍。第二天，提前放假的通知就下来了。' },
      { t: '不去，在宿舍阳台上远远看着', e: { mind: 3, anxiety: 1, experience: 2, body: 1, study: 1 }, nightRun: 'watch', f: 'night_run_watch', note: '你站在阳台上，看见操场的人越来越多，又慢慢散开。你不知道那晚具体发生了什么，只记得宿舍楼里很多人凌晨才睡。' },
      { t: '不去，早点洗漱睡觉', e: { mind: 1, body: 2, anxiety: -1, study: 1, social: -1 }, nightRun: 'skip', f: 'night_run_skip', note: '你不知道那晚发生了什么，只记得辅导员连夜开腾讯会议找班委们开会，第二天通知放假了。' }
    ]
  }
]
