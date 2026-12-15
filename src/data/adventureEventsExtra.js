/**
 * 青大模拟器 · 完整版事件池（专业专属 / 怀旧 / 彩蛋）
 * ---------------------------------------------------------------------------
 * req.major 限定专业；req.yearMin/yearMax 限定入学年级；
 * egg=true 为隐藏彩蛋事件，触发后写入 flag，参与结局判定。
 */

export const DETAIL_MAJOR_EVENTS = [
  {
    id: 'm_cs_acm', stage: [2, 3, 4], weight: 3, tags: ['major', 'skill'],
    req: { major: ['cs'] },
    title: '蓝桥杯与 ACM',
    text: '算法协会在群里发通知：蓝桥杯报名开始，ACM 校赛也快到了。你看着题单，想起自己高考完那个暑假立下的「要写很多代码」的 flag。',
    choices: [
      { t: '报名冲奖，刷题到闭馆', e: { skill: 5, study: 2, body: -2 }, f: 'acm_award', note: '你在机房刷到闭馆，最后拿了个省奖。' },
      { t: '去围观，感受一下氛围', e: { study: 2, social: 2 }, money: -30, f: 'acm_watch', note: '你看着大佬们敲代码，默默打开了 LeetCode。' }
    ]
  },
  {
    id: 'm_clinical_anatomy', stage: [2, 3], weight: 3, tags: ['major', 'study'],
    req: { major: ['clinical', 'pharm'] },
    title: '解剖课',
    text: '第一次进解剖实验室，福尔马林的味道隔着口罩都能闻到。老师让大家分组辨认结构，同组的同学脸色有点白，你的手也有点抖。',
    choices: [
      { t: '硬着头皮上，认真记结构', e: { study: 6, skill: 4, body: -3 }, f: 'anatomy_lover', note: '你成了组里最靠得住的人，笔记被传阅。' },
      { t: '和组员分工，互相打气', e: { social: 2, skill: 2 }, money: -45, f: 'anatomy_team', note: '你们互相提问，居然把最难的部分啃下来了。' }
    ]
  },
  {
    id: 'm_textile_fabric', stage: [3, 4, 5], weight: 3, tags: ['major', 'skill'],
    req: { major: ['textile'] },
    title: '面料设计',
    text: '纺织服装学院的课程展要交作品。你盯着织机、染料和一堆面料小样，脑子里有一个很大胆的想法，但距离截止只剩一周。',
    choices: [
      { t: '熬夜把想法做出来', e: { skill: 5, body: -4, mind: 2 }, f: 'fabric_work', note: '你在工作室熬了几个晚上，作品被挂在展厅最显眼的位置。' },
      { t: '用现成面料做稳妥款', e: { skill: 2, mind: 2 }, money: -45, note: '作品不算惊艳，但完成度很高。' }
    ]
  },
  {
    id: 'm_auto_robot', stage: [3, 4, 5], weight: 3, tags: ['major', 'skill'],
    req: { major: ['auto', 'electrical'] },
    title: '机器人调试',
    text: '实验室的机器人小车又跑偏了。距离比赛只剩三天，代码看起来没问题，问题可能出在传感器，也可能出在队友昨晚改的那行参数。',
    choices: [
      { t: '通宵排查，死磕到底', e: { skill: 5, body: -5, mind: -2 }, f: 'robot_debug', note: '凌晨四点，小车终于沿着黑线跑完了一圈。' },
      { t: '负责文档和答辩', e: { study: 5, skill: 2 }, money: -30, f: 'robot_doc', note: '你把技术文档写得清清楚楚，答辩加分不少。' }
    ]
  },
  {
    id: 'm_law_moot', stage: [3, 4, 5], weight: 3, tags: ['major', 'social'],
    req: { major: ['law'] },
    title: '模拟法庭',
    text: '学院举办模拟法庭，缺一个被告代理人。你翻了翻案卷，发现争议焦点很绕，但很有意思。室友说：「输了很丢人。」',
    choices: [
      { t: '接下案子，认真准备', e: { social: 3, skill: 4, study: -1 }, f: 'moot_court', note: '你在庭上据理力争，虽然输了，但被老师夸了。' },
      { t: '当书记员，先学流程', e: { study: 5, skill: 2 }, money: -45, note: '你把庭审流程记得滚瓜烂熟。' }
    ]
  },
  {
    id: 'm_econ_stock', stage: [3, 4, 5], weight: 3, tags: ['major', 'money'],
    req: { major: ['econ'] },
    title: '模拟炒股与银行实习',
    text: '经济学院群里同时发了两个通知：模拟炒股大赛和银行暑期实习。一个可能让你亏掉生活费，一个可能让你提前体验朝九晚五。',
    choices: [
      { t: '参加模拟炒股', e: { skill: 3, mind: -3, experience: 2 }, money: 500, f: 'stock', note: '你追涨杀跌，最后居然小赚了一笔。' },
      { t: '去银行实习', e: { skill: 3, social: 2, study: -1 }, money: 800, f: 'bank_intern', note: '你在大堂站了一周，学会了怎么和客户说话。' }
    ]
  },
  {
    id: 'm_chinese_teacher', stage: [3, 4, 5], weight: 3, tags: ['major', 'social'],
    req: { major: ['chinese', 'edu'] },
    title: '讲课比赛',
    text: '师范生讲课比赛开始报名。你抽到的课文是《荷塘月色》，教案改了三版，还是觉得讲不出朱自清的那种安静。',
    choices: [
      { t: '上台讲，把紧张咽下去', e: { social: 3, skill: 3 }, money: -60, f: 'teaching_race', note: '你讲完最后一句话，评委点了点头。' },
      { t: '帮同学改教案', e: { social: 2, study: 2 }, money: -30, f: 'lesson_helper', note: '你帮三个人改了教案，自己对课文也理解更深了。' }
    ]
  },
  {
    id: 'm_english_translate', stage: [3, 4, 5], weight: 3, tags: ['major', 'skill'],
    req: { major: ['english'] },
    title: '翻译比赛',
    text: '外院公告栏贴出翻译比赛海报：口译和笔译两个赛道。你平时口语不错，但一到正式场合就紧张；笔译稳，但费时间。',
    choices: [
      { t: '挑战口译', e: { social: 2, skill: 3, study: -1 }, f: 'interpret', note: '你卡了两次，但最后完整翻完了。' },
      { t: '参加笔译', e: { study: 6, skill: 3, mind: -1 }, f: 'translate', note: '你查了几十个词，译文被老师当范文讲评。' }
    ]
  },
  {
    id: 'm_math_model', stage: [2, 3, 4], weight: 3, tags: ['major', 'study'],
    req: { major: ['math', 'cs', 'econ', 'auto'] },
    title: '数学建模',
    text: '数学建模竞赛开始组队。有人负责建模，有人负责编程，有人负责写作。你看着队友发来的选题，发现题目比想象中难。',
    choices: [
      { t: '通宵建模，死磕论文', e: { study: 7, skill: 4, body: -4 }, f: 'math_model', note: '你们三天睡了不到十小时，最后拿了省奖。' },
      { t: '负责论文排版和摘要', e: { study: 5, skill: 2 }, money: -30, f: 'paper_writer', note: '你把论文排得很漂亮，队友说你是定海神针。' }
    ]
  },
  {
    id: 'm_material_battery', stage: [3, 4, 5], weight: 3, tags: ['major', 'research'],
    req: { major: ['material', 'textile'] },
    title: '电池实验',
    text: '实验室的电池循环测试又失败了。导师说：「再做一组对照，注意手套箱的水氧值。」你看着一排排扣式电池，觉得自己像个流水线工人。',
    choices: [
      { t: '泡实验室，把数据跑出来', e: { research: 9, skill: 4, body: -2 }, f: 'battery_lab', note: '你终于跑出一组漂亮的数据，导师说可以写论文了。' },
      { t: '去企业参观，看看产业线', e: { skill: 2, social: 2 }, money: -45, f: 'material_visit', note: '你第一次看到实验室里的材料变成真正的产品。' }
    ]
  },
  {
    id: 'm_pharm_lab', stage: [3, 4, 5], weight: 3, tags: ['major', 'research'],
    req: { major: ['pharm'] },
    title: '药剂实验',
    text: '药剂学实验要做软膏基质。称量、加热、搅拌，每一步都不能急。隔壁组已经做完了，你的组还在调整乳化温度。',
    choices: [
      { t: '耐心把制剂做稳定', e: { research: 7, skill: 4, mind: -1 }, f: 'pharm_lab', note: '你的软膏细腻均匀，被老师留下来当样品。' },
      { t: '去医院药房见习', e: { social: 2, skill: 2, study: -1 }, f: 'hospital_pharm', note: '你在药房看了一下午处方，发现临床和课本差很多。' }
    ]
  },
  {
    id: 'm_electrical_grid', stage: [3, 4, 5], weight: 3, tags: ['major', 'work'],
    req: { major: ['electrical', 'auto'] },
    title: '电网实习',
    text: '国家电网的实习通知发到学院，名额不多。另一边，电子设计竞赛也在报名。你看着两边的截止时间，陷入了选择。',
    choices: [
      { t: '去供电局实习', e: { skill: 4, social: 2, money: 800 }, money: -45, f: 'grid_intern', note: '你跟着师傅巡线，第一次爬上铁塔。' },
      { t: '参加电子设计竞赛', e: { skill: 5, study: 2, body: -2 }, f: 'electronics', note: '你们的板子拿了奖，你也熬出了黑眼圈。' }
    ]
  },
  {
    id: 'm_edu_pupil', stage: [3, 4, 5], weight: 3, tags: ['major', 'social'],
    req: { major: ['edu', 'chinese', 'english', 'math', 'music'] },
    title: '小学实习',
    text: '教育实习分到一所小学。你第一次站上讲台，下面四十双眼睛齐刷刷看着你。原任课老师坐在最后一排，手里拿着听课本。',
    choices: [
      { t: '主动带班，和孩子们打成一片', e: { social: 3, skill: 3 }, money: -30, f: 'pupil_teacher', note: '下课铃响，孩子们围着你问东问西。' },
      { t: '认真写实习报告', e: { study: 5, skill: 2 }, money: -30, f: 'intern_report', note: '你的报告写得很扎实，老师给了优秀。' }
    ]
  },
  {
    id: 'm_music_concert', stage: [5, 6, 7], weight: 3, tags: ['major', 'social'],
    req: { major: ['music'] },
    title: '毕业音乐会',
    text: '学院要办毕业音乐会，你在独奏和幕后统筹之间犹豫。琴房最近很难抢，演出曲目也还没定。',
    choices: [
      { t: '上台独奏', e: { social: 3, skill: 5, mind: -1 }, f: 'concert', note: '你弹完最后一个音，台下安静了一秒，然后掌声响起。' },
      { t: '做幕后统筹', e: { social: 2, skill: 2, study: -1 }, f: 'stage_manager', note: '你协调了二十多个节目，演出很顺利。' }
    ]
  },
  {
    id: 'm_law_aid', stage: [3, 4, 5, 6], weight: 3, tags: ['major', 'social', 'experience'],
    req: { major: ['law'] },
    title: '社区法律援助',
    text: '学院和街道办合作法律援助，每周半天，帮居民解答劳动纠纷、婚姻家事。带教老师只说一句：「先听，别急着下结论。」',
    choices: [
      { t: '认真接待，把案子跟完', e: { social: 2, skill: 3, body: -2 }, comp: 1, f: 'legal_aid', note: '一位阿姨拉着你的手说谢谢，你第一次觉得法条是有温度的。' },
      { t: '只做文书整理，按时下班', e: { study: 2, skill: 2, mind: -1 }, f: 'legal_aid_doc', note: '你把卷宗归档得整整齐齐，老师说你适合做非诉。' },
      { t: '准备法考，不去援助', e: { study: 5, anxiety: 2 }, f: 'bar_exam_prep', note: '你刷完了一整本真题，心里还是没底。' }
    ]
  },
  {
    id: 'm_econ_research', stage: [3, 4, 5, 6], weight: 3, tags: ['major', 'work', 'money'],
    req: { major: ['econ'] },
    title: '券商行研实习',
    text: '学长内推了一个券商行研实习：整理数据、写日报、跟盘，一天 80 元，但能接触到真正的行业研究。另一边是学院的商业案例比赛，奖金 2000。',
    choices: [
      { t: '去券商，从打杂做起', e: { skill: 3, experience: 3, body: -3 }, money: 800, f: 'econ_research', note: '你写了三十篇日报，终于独立完成了一页深度报告。' },
      { t: '组队打商业案例比赛', e: { social: 2, skill: 3, study: -1 }, money: 500, f: 'econ_case', note: '你们拿了二等奖，奖金平分后请全宿舍吃了顿烧烤。' },
      { t: '专心考证，先把 CPA 过两门', e: { study: 6, anxiety: 2 }, money: -300, f: 'cpa_prep', note: '你报了网课，把周末都排满了。' }
    ]
  },
  {
    id: 'm_material_paper', stage: [5, 6, 7], weight: 3, tags: ['major', 'research'],
    req: { major: ['material', 'pharm'] },
    title: '论文投稿',
    text: '导师把你的实验数据改成了论文初稿，投出去两个月，审稿意见回来了：大修。三个审稿人提了二十多条意见，有一条直指你实验设计的漏洞。',
    choices: [
      { t: '逐条回复，补实验', e: { research: 7, study: 5, body: -3, anxiety: 2 }, f: 'paper_revision', note: '你补了两个月实验，回复写了十几页，终于中了。' },
      { t: '先投一个低一点的期刊', e: { research: 2, study: 2 }, money: -30, f: 'paper_lower', note: '文章发了，虽然分区不高，但毕业够了。' },
      { t: '放一放，先准备考研', e: { study: 5, mind: 1 }, money: -45, f: 'paper_pause', note: '你把审稿意见存进文件夹，决定先顾眼前。' }
    ]
  },
  {
    id: 'm_pharm_gmp', stage: [4, 5, 6], weight: 3, tags: ['major', 'work', 'money'],
    req: { major: ['pharm'] },
    title: '药厂 GMP 实习',
    text: '药厂来学院招 GMP 实习，穿无菌服、记录批号、盯生产线。一天 100 元，包午饭。室友说车间像监狱，老师说这是最真实的制药。',
    choices: [
      { t: '去药厂，把流程走一遍', e: { skill: 3, experience: 3, body: -3 }, money: 600, f: 'gmp_intern', note: '你第一次知道一粒药要经过多少道记录。' },
      { t: '留在实验室跟导师做课题', e: { research: 7, skill: 2, mind: -1 }, f: 'pharm_research', note: '你的课题有了新数据，导师说可以冲一篇好文章。' },
      { t: '去医院药房，准备药师考试', e: { study: 5, social: 2 }, money: -60, f: 'pharm_exam', note: '你背了一整本药理，觉得脑子要炸了。' }
    ]
  },
  {
    id: 'm_textile_expo', stage: [4, 5, 6], weight: 3, tags: ['major', 'work', 'experience'],
    req: { major: ['textile'] },
    title: '面料展会',
    text: '青岛办国际面料展，学院组织学生去参观。展馆里全是纤维、纱线、功能性面料，有企业现场招实习生，也有设计师在找灵感。',
    choices: [
      { t: '一家家问，找实习机会', e: { social: 2, experience: 3, body: -1 }, money: 300, f: 'textile_expo', note: '你加了三个企业 HR 的微信，其中一个约你下周面试。' },
      { t: '认真看展，记下面料趋势', e: { study: 5, skill: 3 }, money: -30, f: 'textile_trend', note: '你拍了两百张照片，回学校做了一份趋势报告。' },
      { t: '去听行业论坛，混个脸熟', e: { social: 2, experience: 2 }, money: -45, f: 'textile_forum', note: '你坐在最后一排，听完了整场论坛。' }
    ]
  }
]

export const DETAIL_NOSTALGIA_EVENTS = [
  {
    id: 'nostalgia_gaokao', stage: [1], weight: 20, tags: ['nostalgia'],
    req: { yearMin: 2020, yearMax: 2020 }, egg: true,
    title: '高考延期',
    text: '你高考那年，考试推迟到了 7 月。教室里的空调嗡嗡响，老师在黑板上写下「多出来的一个月，是机会也是煎熬」。你成了「见证历史」的一届。',
    choices: [
      { t: '稳住心态，多刷一套卷', e: { study: 6, mind: 2 }, money: -60, f: 'gaokao_delay', note: '你把多出来的时间用在了错题本上。' },
      { t: '和同学互相打气', e: { social: 2, mind: 2 }, money: -30, f: 'gaokao_friend', note: '你们在教室后面写满了互相鼓励的话。' }
    ]
  },
  {
    id: 'nostalgia_online', stage: [2, 3, 4], weight: 6, tags: ['nostalgia'],
    req: { yearMin: 2018, yearMax: 2018, calendarYear: [2020] }, egg: true,
    title: '网课签到',
    text: '早八的课改成了线上。你躺在床上打开腾讯会议，老师的声音从手机里传来。签到链接刚发出来，群里就炸了：「谁签了？帮我签一下！」',
    choices: [
      { t: '爬起来认真听课', e: { study: 5, mind: 2, body: -1 }, f: 'online_focus', note: '你坐在书桌前，笔记记得比线下还认真。' },
      { t: '挂机，继续睡', e: { study: -3, mind: 2 }, f: 'online_sleeper', note: '你睡到下课，签到差点错过。' }
    ]
  },
  {
    id: 'nostalgia_cloud', stage: [8], weight: 20, tags: ['nostalgia'],
    req: { yearMin: 2018, yearMax: 2018, calendarYear: [2022] }, egg: true,
    title: '云毕业',
    text: '毕业答辩在线上，毕业照靠 PS，散伙饭变成了视频通话。你穿着学位服坐在家里的电脑前，屏幕那头的老师和同学都有点卡顿。',
    choices: [
      { t: '认真完成线上答辩', e: { study: 5, mind: 2 }, money: -60, f: 'cloud_grad', note: '你对着摄像头讲完了四年，老师说了句「恭喜」。' },
      { t: '和同学约好以后补拍毕业照', e: { social: 2, mind: 2 }, money: -45, f: 'cloud_photo', note: '你们约好十年后回学校，把照片补上。' }
    ]
  },
  {
    id: 'nostalgia_summit', stage: [1], weight: 20, tags: ['nostalgia'],
    req: { yearMin: 2018, yearMax: 2018 }, egg: true,
    title: '上合峰会志愿者',
    text: '上合组织青岛峰会招募志愿者，学校组织培训。你学了礼仪、应急和几句俄语，虽然最后可能只是在场外引导，但还是觉得很光荣。',
    choices: [
      { t: '认真参加培训', e: { social: 2, study: 2 }, money: -30, vol: 6, f: 'summit_volunteer', note: '你拿到了志愿者证书，觉得自己见了世面。' },
      { t: '把机会让给更需要的同学', e: { mind: 2, social: 2, study: -1 }, f: 'summit_pass', note: '你留在学校复习，暑假过得很安静。' }
    ]
  },
  {
    id: 'now_ai', stage: [2, 3, 4, 5], weight: 4, tags: ['now'],
    req: { yearMin: 2023 }, egg: false,
    title: 'AI 进课堂',
    text: '老师第一次在课上提到大模型。有人用 AI 改论文，有人用它写代码，也有人担心自己毕业就失业。你打开对话框，输入了一个问题。',
    choices: [
      { t: '把 AI 当工具，认真学', e: { skill: 4, study: 5, anxiety: 1 }, f: 'ai_user', note: '你用 AI 做了个课程项目，效率高了不少。' },
      { t: '保持警惕，先打好基础', e: { study: 5, mind: 2, body: -1 }, f: 'ai_cautious', note: '你把更多时间花在了课本和手写代码上。' }
    ]
  },
  {
    id: 'now_subway', stage: [2, 3, 4], weight: 3, tags: ['now'],
    req: { yearMin: 2023 }, egg: false,
    title: '地铁进城',
    text: '金家岭附近的地铁站开通后，进城方便了很多。周末你和室友坐地铁去台东，第一次觉得青岛没有想象中那么远。',
    choices: [
      { t: '去台东吃夜市', e: { social: 2, mind: 2 }, money: -80, f: 'taidong', note: '你们从街头吃到街尾，回学校时地铁已经快末班了。' },
      { t: '去石老人看海', e: { mind: 2, body: 3, study: -1 }, f: 'shilaoren', note: '你在地铁上睡了一路，醒来就看见了海。' }
    ]
  },
  {
    id: 'now_dorm_build', stage: [3, 4, 5], weight: 3, tags: ['now'],
    req: { yearMin: 2024 }, egg: false,
    title: '新宿舍工地',
    text: '浮山校区的新宿舍项目开工了，围挡上贴着效果图。路过时你总会多看两眼：独立卫浴、阳台、电梯，像未来的家。',
    choices: [
      { t: '拍张照，期待一下', e: { mind: 2, social: 2, study: -1 }, f: 'dorm_future', note: '你把效果图发到宿舍群，大家开始讨论搬家。' },
      { t: '吐槽现在的宿舍', e: { social: 2, mind: 2, study: -1 }, f: 'dorm_complain', note: '你们数了数现在的缺点，越数越精神。' }
    ]
  },
]

export const DETAIL_EGG_EVENTS = [
  {
    id: 'egg_duck', stage: [1, 2, 3, 4], weight: 1, tags: ['egg'],
    title: '剑湖鸭王',
    text: '你在剑湖边遇到一只特别横的鸭子。它不怕人，甚至敢从你手里抢面包。旁边的同学说：「这只鸭子在这儿好几年了，比我们资格都老。」',
    choices: [
      { t: '给它起个名字，常来喂', e: { mind: 2, social: 2 }, money: -60, f: 'duck_friend', note: '你叫它「剑湖一哥」，它居然会游过来。' },
      { t: '拍照发校园墙', e: { mind: 2, social: 2 }, money: -60, f: 'duck_post', note: '帖子底下全是「求偶遇」。' }
    ]
  },
  {
    id: 'egg_cat', stage: [1, 2, 3, 4, 5], weight: 1, tags: ['egg'],
    title: '校园猫',
    text: '宿舍楼下有一只橘猫，常年蹲在快递柜旁边。它不怕人，但也不让人抱。你手里正好有一根火腿肠。',
    choices: [
      { t: '喂它，顺便撸两下', e: { mind: 2, social: 2 }, money: -30, f: 'cat_friend', note: '它吃完就走了，但第二天又在原地等你。' },
      { t: '拍张照就走', e: { mind: 2, experience: 1 }, money: -45, f: 'cat_photo', note: '你把它设成了手机壁纸。' }
    ]
  },
  {
    id: 'egg_aunt', stage: [1, 2, 3, 4], weight: 1, tags: ['egg'],
    title: '食堂阿姨的手',
    text: '打饭时，阿姨舀了一勺红烧肉，手一抖，又多了两块。她看了你一眼，小声说：「小伙子太瘦了，多吃点。」',
    choices: [
      { t: '连声道谢，把饭吃完', e: { body: 3, mind: 2, study: -1 }, f: 'aunt_favor', note: '你吃得干干净净，阿姨冲你笑了笑。' },
      { t: '把肉分给室友', e: { social: 2 }, money: -30, f: 'aunt_share', note: '室友说你今天是食堂锦鲤。' }
    ]
  },
  {
    id: 'egg_library_music', stage: [2, 3, 4, 5], weight: 1, tags: ['egg'],
    title: '闭馆音乐',
    text: '晚上十点半，图文中心响起闭馆音乐。你收拾书包，发现旁边那个每天坐在同一位置的同学还在写题。你们从没说过话，但此刻一起站了起来。',
    choices: [
      { t: '和他一起走到门口', e: { social: 2, mind: 2 }, money: -60, f: 'library_music', note: '你们聊了几句，发现是同一个学院的。' },
      { t: '戴上耳机，自己走回宿舍', e: { mind: 2, study: 2 }, money: -45, f: 'library_solo', note: '路灯把影子拉得很长，你觉得很安静。' }
    ]
  },
  {
    id: 'egg_twin', stage: [2, 3, 4], weight: 1, tags: ['egg'],
    title: '双子楼迷路',
    text: '你第一次去双子楼办事，绕了两圈都没找到入口。两栋楼长得一模一样，导航在楼里也不太灵。',
    choices: [
      { t: '问路，顺便认识个同学', e: { social: 2, mind: 2 }, money: -60, f: 'twin_lost', note: '对方笑着给你指路，你们后来还一起上了节课。' },
      { t: '自己研究楼层图', e: { skill: 2, mind: 2 }, money: -30, f: 'map_master', note: '你终于找到了，还顺手记住了整栋楼的结构。' }
    ]
  },
  {
    id: 'egg_express', stage: [1, 2, 3, 4, 5], weight: 1, tags: ['egg'],
    title: '快递拿错',
    text: '菜鸟驿站里人很多。你报取件码，阿姨递来一个盒子。回到宿舍拆开，发现里面不是你的东西——是一箱猫粮。',
    choices: [
      { t: '送回驿站，找到主人', e: { social: 2, mind: 2 }, money: -60, f: 'express_honest', note: '猫粮主人是个学姐，她送了你一杯奶茶。' },
      { t: '先拍照发校园墙寻人', e: { social: 2, study: -1 }, f: 'express_post', note: '帖子很快有了回复，失主就住在隔壁楼。' }
    ]
  },
  {
    id: 'egg_wifi', stage: [1, 2, 3, 4, 5], weight: 1, tags: ['egg'],
    title: '校园网断了',
    text: '晚上十一点，宿舍网突然断了。群里瞬间刷屏：「QDU-1X 又炸了？」「我论文还没保存！」有人已经开始开热点，有人淡定地拿出了书。',
    choices: [
      { t: '开热点救急', e: { social: 2, money: -20 }, money: -60, f: 'wifi_hero', note: '你成了全宿舍的英雄，流量也烧得飞快。' },
      { t: '干脆早点睡', e: { body: 4, mind: 2, study: -1 }, f: 'wifi_sleeper', note: '你久违地十一点半就睡了，第二天精神很好。' }
    ]
  },
  {
    id: 'egg_confession', stage: [2, 3, 4, 5], weight: 1, tags: ['egg'],
    title: '操场告白',
    text: '晚上操场有人摆蜡烛告白，围观的人越来越多。你本来是来跑步的，结果被挤在人群里，跟着大家一起起哄。',
    choices: [
      { t: '跟着起哄，喊「在一起」', e: { social: 2, mind: 2, study: -1 }, f: 'confession_watch', note: '女生答应了，人群爆发出欢呼。' },
      { t: '悄悄离开，继续跑步', e: { mind: 2, anxiety: -1 }, money: -45, f: 'confession_runner', note: '你跑完五圈，觉得青春真好。' }
    ]
  },
  {
    id: 'egg_lucky', stage: [2, 3, 4, 5, 6], weight: 1, tags: ['egg'],
    title: '蒙对题',
    text: '考试时遇到一道完全不会的选择题。你盯着 A、B、C、D，凭直觉选了一个。成绩出来，居然对了，而且正好是及格线以上两分。',
    choices: [
      { t: '请室友喝奶茶庆祝', e: { social: 2, mind: 2 }, money: -40, f: 'lucky_pass', note: '室友说你这是「青大锦鲤附体」。' },
      { t: '把运气留到下次', e: { mind: 2 }, f: 'lucky_save', note: '你把这件事写进了日记。' }
    ]
  },
  {
    id: 'egg_fish', stage: [1, 2, 3, 4, 5, 6], weight: 1, tags: ['egg'],
    title: '青大锦鲤',
    text: '校园墙抽奖，你随手转发了一条。第二天中午，你收到私信：「恭喜你抽中了一等奖，请来学生事务大厅领奖。」',
    choices: [
      { t: '去领奖，拍照发朋友圈', e: { social: 2, mind: 2, study: -1 }, money: 200, f: 'lucky_fish', note: '你抱着一箱零食回宿舍，室友全围了上来。' },
      { t: '把奖品分给宿舍', e: { social: 3, mind: 2, study: -1 }, money: 100, f: 'lucky_share', note: '宿舍那天像过年，大家都叫你「锦鲤」。' }
    ]
  }
]
