/**
 * 青大模拟器 · 完整版事件池（主线 + 通用随机）
 * ---------------------------------------------------------------------------
 * e=属性变化 / money=金钱 / research=科研 / f=flag / note=选择后的结果文案
 * stage=可出现的学期（1-8）；req 为专业 / 年级 / 属性条件。
 */

export const DETAIL_FIXED_EVENTS = {
  s1_start: {
    id: 's1_start',
    title: '报到那天',
    text: '九月的青岛，海风把录取通知书吹得哗哗响。你拖着行李箱走进青岛大学，校门口排着长队，志愿者举着牌子喊专业名。手机里三条消息：室友问你到哪了，社团在操场摆摊，还有一条提醒你领军训服。',
    choices: [
      { t: '先去宿舍，把行李放下，和室友打个照面', e: { social: 2, mind: 1, body: -1 }, money: -20, f: 'dorm', note: '你推开宿舍门，三个陌生人正互相递水。有人接过你的箱子，说「就等你了」。' },
      { t: '一个人绕校园走一圈，把教学楼和食堂的位置记下来', e: { mind: 2, experience: 2, body: 1, social: -1 }, money: -10, f: 'explorer', note: '你走到腿酸，但第二天上课没问一次路。代价是室友的第一次聚餐，你迟到了半小时。' },
      { t: '去食堂吃第一顿，顺便看看物价', e: { mind: 2, experience: 1, study: -1 }, money: -25, f: 'foodie', note: '你端着餐盘找座位，第一次见识到饭点的战斗力，也记住了哪家窗口会多给半勺。' },
      { t: '找学长学姐问选课、老师和军训的坑', e: { study: 3, social: 1, anxiety: 1 }, money: -10, f: 'mentor', note: '学长给你列了一份「避坑清单」，从哪个老师点名到军训鞋垫买多厚。你如获至宝，也第一次觉得大学的信息差真能换钱。' },
      { t: '先给家里打个电话报平安', e: { mind: 3, social: -1, experience: 1 }, money: -5, f: 'call_home', note: '你妈接起电话先问「吃饭了没」，你爸在旁边说「让他自己说」。挂电话时，你在校门口站了一会儿。' }
    ]
  },
  s1_clubs: {
    id: 's1_clubs',
    title: '百团大绽',
    text: '操场边摆满了社团摊位：辩论社、编程协会、摄影社、篮球社，还有国旗护卫队在招新。学长学姐往你手里塞传单，有人喊：「学弟，加个社团呗，二课分好拿！」',
    choices: [
      { t: '加入辩论社', e: { social: 4, mind: 2, study: -1 }, f: 'club', note: '你在报名表上写下名字，学长说下周就有新生赛。' },
      { t: '加入编程协会', e: { skill: 6, study: 2, social: -1 }, money: -45, f: 'tech', note: '协会群里正在讨论算法题，你默默收藏了。当晚的聚餐，你因为调环境没去。' },
      { t: '只拿传单，去图书馆躲清静', e: { study: 6, mind: 2, social: -1 }, money: -60, f: 'solo', note: '你把传单叠好塞进包里，决定先观察一周。图书馆很安静，安静到你能听见自己翻书。' }
    ]
  },
  s1_final: {
    id: 's1_final',
    title: '期末周',
    text: '第一次期末周来得比想象中快。高数、英语、专业导论堆在桌上，宿舍里有人通宵，有人已经开始摆烂。图书馆的座位早上七点就被占满，湖边的长椅上全是背书的人。',
    choices: [
      { t: '泡图书馆，规律复习', e: { study: 8, body: -4 }, note: '你每天八点出门，闭馆才回，笔记写了厚厚一本。' },
      { t: '和室友通宵突击', e: { study: 5, body: -7, social: 2 }, note: '凌晨三点的宿舍，泡面味和公式一起飘。' },
      { t: '去湖边背书，抓重点', e: { study: 6, mind: 2, body: -1 }, money: -45, note: '湖风把困意吹走，你按重点复习，考试时反而很清醒。' }
    ]
  },
  s1_dorm: {
    id: 's1_dorm',
    title: '宿舍夜谈',
    text: '室友们正围着电脑打游戏，见你回来热情地递上耳机。有人从行李箱里掏出一袋家乡特产，有人已经开始研究大二换校区的事。班群通知：今晚第一次班会，竞选班委。',
    choices: [
      { t: '和室友开黑，先熟起来', e: { social: 3, study: -3, mind: 2 }, f: 'gamer', note: '一局打完，你们已经互相起了外号。' },
      { t: '婉拒，去教室准备班会', e: { study: 5, social: -2 }, f: 'committee', note: '你提前到了教室，把竞选稿写在本子上。' },
      { t: '帮室友修电脑', e: { skill: 3, social: 2, study: -1 }, money: -60, f: 'handy', note: '你重装了系统，室友看你的眼神像看大神。只是那晚的专业导论，你翻了两页就睡着了。' }
    ]
  },
  s2_move: {
    id: 's2_move',
    title: '搬校区',
    req: { major: ['cs', 'material'] },
    text: '大二开学，计科、材料等学院要从金家岭搬去浮山。行李装了一整车，校车沿着香港东路往西开。下车的那一刻，你抬头看见浮山就在身后，学长说：「欢迎来到爬山大学，以后上课先爬坡。」',
    choices: [
      { t: '提前去踩点教学楼', e: { mind: 2, experience: 2 }, money: -30, f: 'trailblazer', note: '你从宿舍走到博文楼，来回两趟，腿已经开始酸。' },
      { t: '先和室友把宿舍收拾好', e: { social: 2, body: -2, mind: 2 }, note: '你们把行李归位，窗外能看见浮山的轮廓。' },
      { t: '坐校车回金家岭再看一眼剑湖', e: { mind: 3, social: 2, body: -1 }, money: -60, f: 'nostalgic', note: '你在剑湖边站了一会儿，和一年前的自己说了声再见。' }
    ]
  },
  s2_major: {
    id: 's2_major',
    title: '专业方向',
    text: '专业分流 / 方向选择摆在面前。热门方向竞争激烈，兴趣方向人少但前景未知。辅导员说：「选之前想清楚，别只看今年什么火。」父母在电话里各有各的建议，宿舍群里也在互相打听。',
    choices: [
      { t: '冲最热门的方向', e: { skill: 5, mind: -3 }, f: 'hot', note: '你咬咬牙递了申请，排名刚好压线。' },
      { t: '选自己真正感兴趣的方向', e: { skill: 3, mind: 3 }, money: -45, f: 'interest', note: '你在志愿表上写下那个让眼睛发亮的名字。' },
      { t: '跟着好朋友选', e: { social: 3, skill: 2 }, money: -30, f: 'friend', note: '你和朋友分到了同一个班，心里踏实不少。' }
    ]
  },
  s2_contest: {
    id: 's2_contest',
    title: '竞赛与实验室',
    text: '专业课老师发来消息：挑战杯缺人，实验室在招本科生，AI 编程马拉松也开始报名。另一边，社团正在筹备校园活动。你算了算时间，发现哪条路都不轻松。',
    choices: [
      { t: '组队参加挑战杯', e: { study: 6, skill: 4, body: -3 }, f: 'competition', note: '你们队在实验室熬了三个通宵，最后拿了省奖。' },
      { t: '进实验室跟老师做项目', e: { study: 5, research: 12, social: -2 }, f: 'research', note: '你第一次读到真正的论文，也第一次知道自己有多菜。' },
      { t: '和朋友把社团活动做成校园品牌', e: { social: 3, skill: 3 }, money: -45, f: 'startup_seed', note: '活动办成了系列，你们开始认真讨论要不要注册个工作室。' }
    ]
  },
  s3_intern: {
    id: 's3_intern',
    title: '实习季',
    text: '大三的秋天，简历还是一片空白。大厂实习、青岛本地企业、留校科研，三条路摆在面前。学长说：「海信、海尔、歌尔每年都来，但竞争也不小。」你看着招聘网站，关掉又打开。',
    choices: [
      { t: '投大厂，去大城市看看', e: { skill: 5, study: 2, body: -4, anxiety: 2 }, money: 1800, f: 'intern_bigco', note: '你挤过早高峰的地铁，也在工位上见过凌晨的灯。' },
      { t: '去青岛本地企业，稳一点', e: { skill: 4, mind: 3, study: -2 }, money: 900, f: 'intern_local', note: '公司离学校不远，你周末还能回浮山吃顿饭。' },
      { t: '留在实验室做科研', e: { study: 6, research: 16, social: -2 }, f: 'research', note: '你开始独立跑实验，第一次体会到「做出东西」的快乐。' }
    ]
  },
  s3_future: {
    id: 's3_future',
    title: '岔路口',
    text: '保研名额、考研自习室、秋招宣讲会同时向你招手。宿舍夜谈的话题从游戏变成了未来，每个人都有些焦虑。图书馆的灯亮到很晚，剑湖和慧湖边的背书声此起彼伏。',
    choices: [
      { t: '冲保研，把绩点拉满', e: { study: 8, research: 7, body: -4 }, f: 'prep_baoyan', note: '你把所有选修课都选成了给分好的，绩点一点点往上爬。' },
      { t: '准备考研，再拼一次', e: { study: 7, mind: -3 }, f: 'prep_kaoyan', note: '你在自习室占了一个固定座位，桌上贴满倒计时。' },
      { t: '直接工作，先养活自己', e: { skill: 4, social: 2, mind: -1 }, f: 'prep_job', note: '你改好简历，开始一场接一场地面试。' }
    ]
  },
  s3_pressure: {
    id: 's3_pressure',
    title: '压力爆表',
    text: '连续几周的连轴转之后，你在某个深夜突然什么都不想做了。手机屏幕亮着，消息一条接一条。窗外是浮山的轮廓，楼下食堂的灯还亮着。',
    choices: [
      { t: '去操场跑几圈', e: { body: -2, mind: 4, anxiety: -6, study: -2 }, f: 'runner', note: '汗水把脑子里的噪音冲淡了，你重新找回节奏。' },
      { t: '找朋友去台东吃夜宵', e: { social: 3, mind: 3, study: -1 }, money: -150, f: 'foodie', note: '朋友没有讲大道理，只请你吃了一顿热乎的野馄饨。' },
      { t: '给自己放个假，去海边走走', e: { mind: 3, study: -4 }, money: -30, f: 'comeback', note: '你没有硬撑，给自己放了个假。回来后反而想清楚了。' },
      { t: '彻底摆烂，什么都不管', e: { study: -20, mind: 2, body: -5, social: -4, anxiety: 8 }, f: 'burnout', note: '你把闹钟关掉，课也不去上。日子变得很轻，也很空。' }
    ]
  },
  s3_choice: {
    id: 's3_choice',
    title: '把路定下来',
    text: '辅导员在班会上让大家填去向意向表。保研、考研、考公、就业、创业，每一条都有人走。你握着笔，忽然意识到：这一次的选择，可能会决定未来几年在哪个城市、和谁一起、过什么样的生活。',
    choices: [
      { t: '保研：留在本校或冲外校', e: { study: 4, research: 4, anxiety: 3 }, route: 'baoyan', f: 'route_baoyan', note: '你把目标写在便签上，贴在了书桌前。' },
      { t: '考研本校：继续留在青岛', e: { study: 6, mind: 2, anxiety: -1, social: -2 }, route: 'kaoyan_self', f: 'route_kaoyan_self', note: '你熟悉这里的老师、食堂和海风，想再留几年。' },
      { t: '考研外校：去更大的城市', e: { study: 6, mind: 3, anxiety: 2 }, route: 'kaoyan_out', f: 'route_kaoyan_out', note: '你收藏了几个外校的招生简章，心里既紧张又期待。' },
      { t: '考公 / 教师编 / 直接工作', e: { social: 5, skill: 4, anxiety: 2 }, route: 'job', f: 'route_job', note: '你开始整理简历，也把考公资料加进了收藏夹。' },
      { t: '摆烂但快乐：不卷了，找份普通工作', e: { mind: 6, anxiety: -6, social: 3, study: -4, skill: -2 }, route: 'chill', f: 'route_chill', note: '你把“必须优秀”四个字从日程本上划掉，第一次觉得呼吸是顺的。' },
      { t: '放弃选择，随波逐流', e: { study: -12, mind: -8, social: -5, anxiety: -5 }, route: 'give_up', f: 'give_up', note: '你把意向表揉成一团。别人都在往前跑，你只想先停下来。那一刻确实轻松，但轻松没有持续太久。' }
    ]
  },
  s4_thesis: {
    id: 's4_thesis',
    title: '毕业设计',
    text: '大四，毕业设计选题发下来。有人抢热门题，有人想水过去，也有人想认真做点能写进简历的东西。导师说：「别选太大的题，能做完比做得漂亮重要。」',
    choices: [
      { t: '认真做一个完整的项目', e: { skill: 6, study: 5, body: -3 }, research: 10, f: 'thesis_good', note: '你从零搭起系统，答辩时老师问了很久，最后点了头。' },
      { t: '选个稳妥题，按时交', e: { study: 2, mind: 2 }, money: -60, note: '你没有折腾，顺利通过，把时间留给了更重要的人。' },
      { t: '换一个自己真正想做的题', e: { skill: 4, mind: 2 }, money: -45, f: 'thesis_own', note: '你做了一个很小众但很有趣的东西，意外拿了好评。' }
    ]
  },
  s4_job: {
    id: 's4_job',
    req: { route: ['job'] },
    title: '秋招季',
    text: '大四上的校园像一个大集市：秋招宣讲、考公报名、留学申请同时进行，考研的人已经搬进了自习室。你既然定了就业方向，就得把简历、面试和毕业设计安排明白。模块里有人已经签了三方，有人还在观望。',
    choices: [
      { t: '猛投名企，先拿 offer', e: { skill: 5, social: 3, anxiety: 2 }, money: 2000, f: 'job_hunt', interview: true, note: '你面了十几家，终于拿到一个还算满意的 offer。' },
      { t: '准备考公 / 教师编，买好资料', e: { study: 5, social: 2 }, money: -30, f: 'civil_track', note: '你把行测和申论资料加进了购物车，也把省考时间写进了日历。' },
      { t: '两手准备，投递和面试都不落', e: { skill: 3, study: 2, social: 2, anxiety: 2 }, money: 800, f: 'job_hunt', interview: true, note: '你白天投简历，晚上改作品集，累但踏实。' }
    ]
  },
  s4_trip: {
    id: 's4_trip',
    title: '毕业旅行',
    text: '论文提交后，宿舍群开始讨论毕业旅行。有人想去石老人看日出，有人想坐公交去台东吃最后一顿夜市，也有人想留在学校，把浮山、剑湖、慧湖没走完的地方走一遍。',
    choices: [
      { t: '和室友去石老人看日出', e: { social: 3, mind: 3, body: -2 }, f: 'trip_sea', note: '凌晨四点的海边，你们冻得发抖，却笑得很大声。' },
      { t: '回家陪父母吃顿饭', e: { mind: 3, social: 2, study: -1 }, f: 'trip_home', note: '妈妈做了一桌菜，爸爸难得没有催你找工作。' },
      { t: '一个人把校园再走一遍', e: { mind: 3 }, money: -30, f: 'trip_solo', note: '你从浮山走到慧湖，把四年的路重新走了一遍。' }
    ]
  },
  s4_grad: {
    id: 's4_grad',
    title: '毕业典礼',
    text: '学位服、鲜花、相机，还有怎么也拍不全的合影。主持人念到你的名字时，你忽然想起四年前拖着行李箱站在校门口的那个下午。海风从远处吹来，带着一点咸味。',
    choices: [
      { t: '上台作为代表发言', e: { social: 3, mind: 2, study: -1 }, f: 'speech', note: '你讲起海风、剑湖和宿舍夜谈，台下有人红了眼眶。' },
      { t: '和重要的人安静合影', e: { social: 2, mind: 3 }, money: -30, f: 'photo', note: '你们没有说太多，只约定以后常联系。' },
      { t: '提前离场，去海边走走', e: { mind: 3, body: 3, study: -1 }, f: 'quiet', note: '你沿着海边走了很久，把四年慢慢放下。' },
      { t: '不想参加，在宿舍睡过去', e: { body: 3, mind: 2, study: -10, social: -6, anxiety: -2 }, f: 'skip_grad', note: '毕业典礼那天，你在宿舍醒来，听见操场传来的音乐。睡是睡够了，但有些场面，错过就是错过。' }
    ]
  }
}

export const DETAIL_RANDOM_EVENTS = [
  {
    id: 'r_wakeup', stage: [1, 2, 3], weight: 3, tags: ['study', 'life'],
    title: '早八',
    text: '闹钟响了第三遍。窗外天刚亮，浮山的坡道在雾里若隐若现。今天第一节是早八，老师会点名。室友还在睡，你看了眼被窝，又看了眼课程群。',
    choices: [
      { t: '爬起来去上课', e: { study: 6, body: -2 }, f: 'early_bird', note: '你踩着铃声进教室，前排还有位置。' },
      { t: '让室友帮忙答到', e: { social: 2, study: -4, mind: -1 }, f: 'sleeper', note: '你睡到自然醒，但一整天都有点心虚。' }
    ]
  },
  {
    id: 'r_canteen', stage: [1, 2, 3, 4], weight: 3, tags: ['life', 'food'],
    title: '水上餐厅',
    text: '中午的水上餐厅排起长队。一楼麻辣烫窗口的阿姨手很稳，三楼又出了新菜：水果炒肉。你端着餐盘，前面的人正在纠结「一食堂麻辣烫还是三食堂吊炉烤肉」。',
    choices: [
      { t: '排队吃三食堂吊炉烤肉', e: { body: 4, mind: 2 }, money: -18, f: 'foodie', note: '烤肉外焦里嫩，你决定原谅这个队伍。' },
      { t: '去三楼挑战黑暗料理', e: { mind: 2, social: 2 }, money: -12, f: 'brave_eater', note: '水果炒肉没有想象中可怕，甚至有点上头。' },
      { t: '711 买个饭团回宿舍', e: { study: 2, money: -8 }, note: '你省下排队时间，回宿舍边吃边看剧。' }
    ]
  },
  {
    id: 'r_jianhu', stage: [1, 2], weight: 2, tags: ['life', 'egg'],
    title: '剑湖的鸭子',
    text: '傍晚的剑湖很安静，几只鸭子摇摇晃晃地上了岸。你手里正好有半块面包，旁边的同学说：「别喂太多，它们已经胖得游不动了。」',
    choices: [
      { t: '偷偷喂一点', e: { mind: 2, social: 2, study: -1 }, f: 'duck_friend', note: '鸭子围过来，你拍了一张很可爱的照片。' },
      { t: '坐在湖边背单词', e: { study: 5, mind: 2, anxiety: 1 }, note: '你把面包收起来，打开单词本，湖风正好。' }
    ]
  },
  {
    id: 'r_library', stage: [1, 2, 3, 4, 5], weight: 3, tags: ['study', 'life'],
    title: '图书馆占座',
    text: '早上七点半，图文中心门口已经排起队。你冲进去，发现靠窗的位置还是被占完了。桌上放着一本书、一个水杯，还有一张纸条：「此座已占，谢谢。」',
    choices: [
      { t: '另找座位，安静坐下', e: { study: 5, mind: 2 }, note: '你在角落找到位置，一坐就是一天。' },
      { t: '把占座书挪开', e: { study: 4, social: -2, experience: 2 }, f: 'seat_fighter', note: '你坐下了，但总觉得背后有人盯着。' },
      { t: '回宿舍效率更高', e: { study: -2, mind: 4 }, note: '你回宿舍打开电脑，结果先刷了半小时视频。' }
    ]
  },
  {
    id: 'r_roommate', stage: [1, 2, 3, 4], weight: 2, tags: ['social', 'life'],
    title: '宿舍矛盾',
    text: '室友的闹钟每天早上六点响，自己却不起；另一个室友的外卖盒堆了三天。你忍了很久，今天终于有点忍不住了。',
    choices: [
      { t: '开个宿舍会，把话说开', e: { social: 6, mind: 4 }, f: 'communicator', note: '大家有点尴尬，但问题真的解决了。' },
      { t: '忍一忍，自己戴上耳塞', e: { mind: -4, study: 3 }, note: '你买了耳塞，宿舍安静了，关系也淡了一点。' },
      { t: '申请换宿舍', e: { mind: 5, social: -4 }, f: 'moved_dorm', note: '新宿舍很安静，但你偶尔还是会想起原来的室友。' }
    ]
  },
  {
    id: 'r_part_time', stage: [1, 2, 3], weight: 2, tags: ['life', 'money'],
    title: '勤工俭学',
    text: '校园群里发了一条勤工俭学招聘：图书馆整理书架，每小时 18 元；另一个是给高中生做家教，一次两小时 150 元。你看了看课表，又看了看余额。',
    choices: [
      { t: '去图书馆整理书架', e: { body: 3, study: 2, mind: -1 }, money: 430, f: 'library_worker', note: '你一边理书一边偷看闲书，赚得不多但很踏实。' },
      { t: '接家教，赚得多一点', e: { skill: 3, social: 2, body: -2 }, money: 600, note: '你讲了一晚上函数，嗓子有点哑。' },
      { t: '不去了，先把学习顾好', e: { study: 5 }, money: -30, note: '你决定这学期先不打工，把绩点稳住。' }
    ]
  },
  {
    id: 'r_exam', stage: [2, 3, 4, 5], weight: 2, tags: ['study'],
    title: '挂科边缘',
    text: '成绩出来，一门专业课 58 分。群里有人说可以找老师查卷，有人说补考更简单。你看着成绩单，脑子里已经开始算重修要交多少钱、会不会影响保研。',
    choices: [
      { t: '找老师查卷，争取平时分', e: { study: 3, social: 3 }, f: 'saved_by_teacher', note: '老师翻了翻平时作业，给你补到了 60 分。' },
      { t: '认真准备补考', e: { study: 6, mind: -3 }, note: '你寒假提前回校，补考终于过了。' },
      { t: '摆烂，等重修', e: { mind: -3, study: -6, anxiety: -3 }, f: 'failed_course', note: '你安慰自己「大学总要挂一次」，关掉成绩页面时确实轻松了几秒，但心里并不轻松。' }
    ]
  },
  {
    id: 'r_makeup', stage: [3, 4, 5, 6, 7], weight: 3, tags: ['study'],
    req: { flag: 'failed_course' },
    title: '补考与重修',
    text: '补考安排在教学周第三周。你翻开那本已经卷边的教材，发现上学期画的重点还在，但公式已经想不起怎么推。室友说：「这次别再挂了。」',
    choices: [
      { t: '认真复习，补考通过', e: { study: 5, mind: 3 }, f: 'makeup_pass', removeFlag: 'failed_course', note: '补考 68 分，你把这门课从培养方案里划掉。' },
      { t: '找同学要重点，低空飘过', e: { study: 3, social: 2 }, f: 'makeup_pass', removeFlag: 'failed_course', note: '你靠同学的重点和一点运气过了，决定以后不再拖。' },
      { t: '继续摆烂，准备重修', e: { study: -5, mind: -5, anxiety: -2 }, money: -200, f: 'failed_course', note: '补考没过，重修费和一学期的课表一起压了下来。你暂时不用再想它，但账单会替你想。' }
    ]
  },
  {
    id: 'r_gpa_warning', stage: [3, 4, 5, 6, 7], weight: 5, tags: ['study'],
    req: { max: { study: 48 } },
    title: '绩点预警',
    text: '教务系统弹出一条绩点预警：再这样下去，保研、评优和部分选修课都会受影响。辅导员在群里点名让相关同学去办公室聊聊。你盯着屏幕，第一次认真算了一遍自己的学分和绩点。',
    choices: [
      { t: '去找辅导员，把问题摊开说', e: { study: 5, mind: 2 }, money: -30, f: 'gpa_rescue', note: '辅导员帮你排了课表，还推了一个学习小组。' },
      { t: '报重修班，把学分补回来', e: { study: 7, body: -3 }, money: -300, f: 'retake_class', note: '你交完重修费，把周末重新排满了课。' },
      { t: '先不管，等下学期再说', e: { study: -6, mind: -5, anxiety: -2 }, f: 'failed_course', note: '你把预警关掉，心里却一直惦记着那个红色感叹号。眼不见为净，只维持了一个下午。' }
    ]
  },
  {
    id: 'r_winter', stage: [1, 2, 3, 4], weight: 2, tags: ['life'],
    title: '青岛初雪',
    text: '青岛下雪了。南方的室友兴奋地冲下楼，北方的室友淡定地说「这点雪算什么」。操场上一群人堆雪人，有人把雪球塞进了你的帽子。',
    choices: [
      { t: '加入雪仗', e: { social: 2, body: 4 }, money: -45, f: 'snow', note: '你被砸了一脸雪，笑到肚子疼。' },
      { t: '拍几张照片发朋友圈', e: { social: 2, mind: 2 }, money: -30, note: '你拍到了雪中的剑湖，点赞很多。' }
    ]
  },
  {
    id: 'r_double11', stage: [1, 2, 3], weight: 2, tags: ['life', 'money'],
    title: '双十一',
    text: '双十一前夜，购物车已经堆了三十多件。宿舍群在拼单，室友说「满 300 减 50，不买就亏了」。你看了看余额，又看了看那双已经放进购物车的鞋。',
    choices: [
      { t: '理性消费，只买需要的', e: { mind: 3 }, money: -100, f: 'frugal', note: '你删掉了大半购物车，只留下日用品。' },
      { t: '凑满减，买下那双球鞋', e: { mind: 5, social: 2, anxiety: 2 }, money: -600, f: 'shopper', note: '快递堆成山，你拆盒拆到手软，月底看账单时又有点后悔。' },
      { t: '关掉购物车，去操场跑两圈', e: { body: -1, mind: 3, study: 2 }, money: 0, f: 'double11_run', note: '你把手机留在宿舍，跑完回来发现购物车也没那么想买了。' }
    ]
  },
  {
    id: 'r_club_leader', stage: [5, 6], weight: 2, tags: ['social'],
    req: { flagAny: ['club', 'club_core'] },
    title: '社团换届：要不要接社长',
    text: '大三了，老社长忙着实习和毕业，把社团这一年的账本和钥匙推到你面前：「你待了两年，社团交给你我放心。」每周的例会、活动审批、拉赞助和招新都压在肩上，你有点心动，也有点犹豫。',
    choices: [
      { t: '接任社长，把社团带完最后一年', e: { social: 3, skill: 2, study: -3, anxiety: 2 }, f: 'club_leader', note: '你成了社长，第一次知道办活动有多琐碎，也第一次发现有人愿意跟着你干。' },
      { t: '婉拒，把时间留给考研 / 找工作', e: { study: 5, mind: 2 }, money: -45, note: '你退到普通成员，偶尔去活动露个脸。' }
    ]
  },
  {
    id: 'r_second_class', stage: [1, 2, 3, 4], weight: 2, tags: ['life', 'study'],
    title: '二课分',
    text: '综测群里发来通知：本学期第二课堂学分还差 0.5 分，可以参加志愿活动、讲座或社团活动补。你翻了翻活动列表，发现周末有一场「青大讲堂」。',
    choices: [
      { t: '报名志愿活动', e: { social: 2, mind: 2 }, money: -60, vol: 2, f: 'volunteer', note: '你在活动现场站了一下午，二课分到手。' },
      { t: '听讲座凑分', e: { study: 2, mind: 2 }, money: -60, note: '讲座内容意外地有意思，你记了两页笔记。' },
      { t: '拖到最后再说', e: { study: 1, mind: -2 }, f: 'procrastinator', note: '你先把课设做完，二课分继续拖着，差点没凑够毕业要求。' }
    ]
  },
  {
    id: 'r_scholarship', stage: [3, 4, 5], weight: 2, tags: ['study', 'money'],
    title: '奖学金',
    text: '奖学金名单公示了。你差一点点就能拿到，前面那个同学加了科创分。班群里有人恭喜，有人沉默。你看着自己的排名，心里有点不服。',
    choices: [
      { t: '明年再冲，先把短板补上', e: { study: 5, mind: 2 }, money: -60, f: 'striver', note: '你把差距写在纸上，决定一项项补。' },
      { t: '找人问清楚加分规则', e: { social: 2, study: 2, mind: -1 }, note: '你弄明白了规则，发现还有不少可操作空间。' },
      { t: '算了，奖学金不是全部', e: { mind: 2, study: -1 }, note: '你请自己吃了顿好的，决定不再内耗。' }
    ]
  },
  {
    id: 'r_transfer', stage: [2, 3], weight: 1, tags: ['study'],
    title: '转专业',
    text: '转专业通知下来了。你现在的专业不算差，但心里一直有个更想去的方向。转专业需要成绩排名、笔试面试，还要补修课程。',
    choices: [
      { t: '报名转专业，试一次', e: { study: 5, mind: 2 }, money: -45, f: 'transfer_try', note: '你交了申请表，开始准备笔试。' },
      { t: '留在原专业，深耕下去', e: { skill: 4, mind: 2 }, money: -60, f: 'stay_major', note: '你决定不再摇摆，把本专业学扎实。' }
    ]
  },
  {
    id: 'r_volunteer', stage: [2, 3, 4, 5], weight: 2, tags: ['social'],
    title: '志愿服务',
    text: '学校招募马拉松志愿者、社区支教和迎新志愿者。你看到「支教」两个字，想起自己小时候也遇到过一位很好的老师。',
    choices: [
      { t: '报名支教', e: { social: 6, mind: 6, body: -2 }, vol: 6, f: 'volunteer_teach', note: '你给孩子们上了一节课，回来很久都没平静。' },
      { t: '做马拉松志愿者', e: { social: 4, body: 4 }, vol: 4, f: 'volunteer', note: '你凌晨四点起床，在补给站递了一上午水。' }
    ]
  },
  {
    id: 'r_typhoon', stage: [2, 3, 4, 5], weight: 1, tags: ['life', 'egg'],
    title: '台风来了',
    text: '台风预警升级，学校通知停课。窗外风大雨急，宿舍群里有人在囤泡面，有人兴奋地拍视频。你看了看阳台上的衣服，又看了看通知。',
    choices: [
      { t: '收衣服、囤水，老实待着', e: { mind: 2, body: 3 }, money: -45, f: 'typhoon_prepared', note: '你窝在宿舍看剧，听着外面的风声。' },
      { t: '冲出去拍台风视频', e: { social: 2, body: -3 }, f: 'typhoon_chaser', note: '你拍到了风雨中的双子楼，差点被吹跑。' }
    ]
  },
  {
    id: 'r_bigco', stage: [5, 6], weight: 2, tags: ['work', 'skill'],
    req: { flag: 'intern_bigco', route: ['job'] },
    title: '大厂转正',
    text: '实习快结束了，mentor 找你谈话：「组里有一个转正名额，你有没有兴趣？」你想到大城市的房租、加班和机会，也想到青岛的海风。',
    choices: [
      { t: '争取转正，留在大城市', e: { skill: 5, money: 3000, body: -4 }, f: 'bigco_offer', note: '你拿到了 return offer，工资不错，房租也很贵。' },
      { t: '回青岛，节奏慢一点', e: { mind: 3, social: 2 }, money: -30, f: 'back_qingdao', note: '你决定回青岛，周末还能回学校吃顿饭。' }
    ]
  },
  {
    id: 'r_baoyan', stage: [5, 6], weight: 2, tags: ['study', 'research'],
    req: { flag: 'prep_baoyan', route: ['baoyan'] },
    title: '夏令营',
    text: '保研夏令营开始报名。你想冲外校，也想留本校。导师说：「你这两年做的项目不错，留本校可以接着做。」外校的夏令营则意味着重新适应一座城市。',
    choices: [
      { t: '冲外校夏令营', e: { study: 5, mind: 2, research: 2 }, money: -30, f: 'summer_camp_out', note: '你投了五所学校，收到了两个入营通知。' },
      { t: '留本校，跟熟悉的导师', e: { research: 10, mind: 2 }, money: -30, f: 'summer_camp_self', note: '你和导师聊了很久，决定留下来。' },
      { t: '两手准备', e: { study: 5, research: 2, experience: 2, mind: -2 }, f: 'summer_camp_both', note: '你一边投外校，一边准备本校面试，两边都多攒了点经验。' }
    ]
  },
  {
    id: 'r_kaoyan', stage: [6, 7], weight: 3, tags: ['study'],
    req: { route: ['kaoyan_self', 'kaoyan_out'] },
    title: '考研自习室',
    text: '自习室里只剩下翻书声和咳嗽声。你的桌上贴着倒计时，水杯里是第三杯咖啡。旁边的人已经连续来了三个月，你们从没说过话，但每天都会互相点头。',
    choices: [
      { t: '按计划继续，稳住节奏', e: { study: 7, body: -3 }, f: 'kaoyan_steady', note: '你没有被打乱，按部就班地刷完了真题。' },
      { t: '找研友互相监督', e: { study: 5, social: 2 }, money: -30, f: 'study_partner', note: '你们开始互相抽背，效率高了不少。' },
      { t: '压力太大，休息两天', e: { mind: 2, study: -2 }, note: '你给自己放了两天假，回来后状态好多了。' }
    ]
  },
  {
    id: 'r_gongkao', stage: [6, 7], weight: 2, tags: ['study', 'social'],
    req: { route: ['job'], flag: 'civil_track' },
    title: '考公报名',
    text: '省考公告出来了。岗位表里，青岛的岗位竞争比高得吓人，老家的岗位则安稳很多。父母说「回来考个编制挺好」，你看着青岛的海，有点舍不得。',
    choices: [
      { t: '冲青岛岗位', e: { study: 5, mind: -2 }, f: 'gongkao_qingdao', note: '你报了青岛的岗位，开始刷行测。' },
      { t: '报老家岗位，稳一点', e: { study: 5, mind: 2 }, money: -30, f: 'gongkao_home', note: '你选了老家的岗位，父母很高兴。' },
      { t: '不考了，去企业', e: { skill: 3, social: 2, mind: -1 }, f: 'no_gongkao', note: '你把考公资料收起来，开始改简历。' }
    ]
  },
  {
    id: 'r_teacher', stage: [5, 6, 7], weight: 2, tags: ['study', 'work'],
    req: { major: ['edu', 'chinese', 'english', 'math', 'music'] },
    title: '教资考试',
    text: '教师资格证笔试临近。你翻着教育知识与能力，发现要背的东西比想象中多。室友说：「当老师稳定，还有寒暑假。」你想到讲台和粉笔，也想到早自习。',
    choices: [
      { t: '认真备考，一次过', e: { study: 6, skill: 3 }, money: -60, f: 'teacher_cert', note: '你一次性过了笔试和面试，拿到教资。' },
      { t: '先考一门，慢慢来', e: { study: 5, mind: 2 }, money: -45, f: 'teacher_cert_part', note: '你过了一门，决定下次再战。' }
    ]
  },
  {
    id: 'r_abroad', stage: [5, 6, 7], weight: 1, tags: ['study', 'money'],
    title: '留学申请',
    text: '留学中介发来消息：你的均分可以冲一下英国 / 澳洲的学校，但雅思还没考，费用也不低。你算了算家里的预算，又看了看外面的世界。',
    choices: [
      { t: '考雅思，冲一把', e: { study: 5, mind: 2 }, needMoney: 3000, money: -3000, f: 'ielts', note: '你报了雅思班，开始每天练口语。' },
      { t: '不出国了，国内也挺好', e: { mind: 2, study: 2, anxiety: 1 }, money: 0, f: 'no_abroad', note: '你关掉中介的聊天窗口，继续准备考研。' }
    ]
  },
  {
    id: 'r_army', stage: [2, 3, 4], weight: 1, tags: ['life', 'body'],
    title: '参军入伍',
    text: '征兵宣传车开进了校园，横幅上写着「携笔从戎」。你看着宣传片里的迷彩和训练场，心里忽然涌起一股说不清的热血。',
    choices: [
      { t: '报名参军', e: { mind: 3, experience: 3, study: -4 }, f: 'army', note: '你通过了体检和政审，准备暂别校园。' },
      { t: '留在学校，好好学习', e: { study: 2, mind: 2 }, money: -60, note: '你拍了张宣传车照片，继续去上晚课。' }
    ]
  },
  {
    id: 'r_job_fair', stage: [7, 8], weight: 2, tags: ['work'], req: { route: ['job'] },
    title: '秋招现场',
    text: '体育馆里挤满了穿正装的学生，每家企业的展位前都排着队。你手里拿着十份简历，转了一圈，发现心仪的岗位都要「有相关实习经验」。',
    choices: [
      { t: '硬着头皮投', e: { social: 2, skill: 2, mind: -2 }, money: 1000, f: 'job_hunt', note: '你投了八家，收到两个面试通知。' },
      { t: '回去补实习经历', e: { skill: 3, study: 2 }, money: -30, note: '你决定先找一份实习，把简历填满。' }
    ]
  },
  {
    id: 'r_city', stage: [7, 8], weight: 2, tags: ['life', 'work'],
    title: '留青还是回家',
    text: '毕业去向基本定了，但城市还没定。青岛有海、有朋友、有熟悉的食堂；老家有父母、有编制、有更低的房价。你站在宿舍阳台上，看着远处的浮山。',
    choices: [
      { t: '留在青岛', e: { social: 2, mind: 2, experience: 1 }, money: -30, f: 'stay_qingdao', note: '你决定留在这座有海的城市，再试几年。' },
      { t: '回家乡发展', e: { mind: 3, social: 2 }, money: -30, f: 'go_home', note: '你买了回家的车票，心里踏实了一点。' }
    ]
  },
  {
    id: 'r_farewell', stage: [8], weight: 2, tags: ['social', 'life'],
    title: '散伙饭',
    text: '宿舍最后一顿散伙饭，桌上摆满了外卖和啤酒。有人笑着说「以后常聚」，有人已经开始哭。你想起四年前第一次推开宿舍门的样子。',
    choices: [
      { t: '挨个敬酒，把话说开', e: { social: 3, mind: 2 }, money: -45, f: 'farewell_talk', note: '你们聊到凌晨，把四年的误会和感谢都说了。' },
      { t: '安静地吃到最后', e: { mind: 2, anxiety: -1 }, money: -45, f: 'farewell_quiet', note: '你没有说太多，但把每个人的样子都记住了。' }
    ]
  },
  {
    id: 'r_defense', stage: [7, 8], weight: 3, tags: ['study'],
    title: '论文答辩',
    text: '答辩前一晚，你把 PPT 改到第七版。导师在群里发了句「别紧张，把做过的东西讲清楚」。你看着密密麻麻的图表，忽然发现四年真的被压缩进了这十几页。',
    choices: [
      { t: '按逻辑重新梳理一遍', e: { study: 4, skill: 3, mind: 3 }, f: 'defense_ready', note: '答辩时老师问的问题你基本都准备到了，结束时导师点了点头。' },
      { t: '通宵改 PPT，赌临场发挥', e: { body: -5, mind: -3, skill: 2, experience: 2 }, f: 'defense_allnight', note: '你顶着黑眼圈讲完，老师笑着说：「内容不错，下次别熬夜。」' },
      { t: '把重点讲清楚，不追求完美', e: { study: 3, mind: 4 }, f: 'defense_calm', note: '你没有堆砌结果，反而把思路讲明白了，答辩顺利通过。' }
    ]
  },
  {
    id: 'r_grad_photo', stage: [8], weight: 3, tags: ['social', 'life'],
    title: '毕业照',
    text: '学位服发下来的那天，校园里到处都是拍照的人。图书馆台阶、湖边的柳树、学院门口的石碑，每一处都要排队。室友说：「再不拍，人就凑不齐了。」',
    choices: [
      { t: '和室友拍一整套搞怪的', e: { social: 6, mind: 5 }, f: 'photo_roommates', note: '你们在湖边跳起来那张，后来成了宿舍群的群头像。' },
      { t: '和社团、球队的朋友合影', e: { social: 5, body: 2, mind: 4 }, f: 'photo_club', note: '你把认识的人都拍了一遍，手机相册多了三百张照片。' },
      { t: '一个人把校园拍一遍', e: { mind: 6, body: 3 }, f: 'photo_solo', note: '你把待过的地方都走了一遍，从宿舍到教学楼，从食堂到操场。' }
    ]
  },
  {
    id: 'r_last_class', stage: [8], weight: 2, tags: ['study', 'life'],
    title: '最后一课',
    text: '毕业前的最后一节课，教室里没坐满。老师没有点名，只把四年的课程串了一遍，最后说：「以后遇到问题，还可以回来问我。」下课铃响的时候，没有人急着走。',
    choices: [
      { t: '认真听完，记下最后一页笔记', e: { study: 2, mind: 2, body: -1 }, f: 'last_class', note: '你把那页笔记夹进书里，决定以后也常回来看看。' },
      { t: '下课去和老师道谢', e: { social: 2, mind: 2, study: -1 }, f: 'thank_teacher', note: '老师愣了一下，然后笑着说：「你这届，我记住了。」' },
      { t: '翘课去海边，看最后一次日落', e: { mind: 3, body: 3, study: -1 }, f: 'last_sunset', note: '海风很大，你坐在礁石上，把这四年想了一遍。' }
    ]
  },
  {
    id: 'r_move_out', stage: [8], weight: 2, tags: ['life', 'social'],
    title: '搬空宿舍',
    text: '四年攒下的东西比想象中多：旧教材、电风扇、没拆封的考研资料、一箱不知道什么时候买的泡面。楼下收废品的阿姨已经等了很久。',
    choices: [
      { t: '把还能用的送给学弟学妹', e: { social: 2, mind: 2, body: -1 }, f: 'give_away', note: '学弟抱着台灯连说谢谢，你忽然有点舍不得这间宿舍。' },
      { t: '卖给收废品的，轻装离校', e: { mind: 2, experience: -1 }, money: 120, f: 'sell_books', note: '一摞书换了 120 元，你拿着钱请室友喝了最后一杯奶茶。看着收废品的三轮车走远，你忽然想起某本教材扉页上写过的名字。' },
      { t: '全部打包寄回家', e: { body: -3, mind: 2, anxiety: -1 }, money: -80, f: 'ship_home', note: '快递站排了很长的队，你把四年的东西一件件寄走。' }
    ]
  },
  {
    id: 'r_media', stage: [3, 4, 5, 6], weight: 2, tags: ['social', 'media'],
    title: '校园自媒体',
    text: '你随手拍的「青大食堂测评」在校园墙火了。有人催更，有人说想看你拍剑湖的鸭子。你看着手机里的素材，犹豫要不要认真做账号。',
    choices: [
      { t: '认真做，每周更新', e: { social: 3, skill: 2, study: -2 }, f: 'media_creator', note: '你的账号慢慢有了几千粉丝，也开始接到小广告。' },
      { t: '偶尔发发，不影响学习', e: { social: 2, mind: 2 }, money: -30, f: 'media_casual', note: '你把拍摄当成放松，没给自己压力。' }
    ]
  }
]
