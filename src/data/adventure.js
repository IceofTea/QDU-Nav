/**
 * 青大模拟器 · 文字冒险数据
 * ---------------------------------------------------------------------------
 * 来源：QDU 贴吧小应用「游戏角」同款剧情（已在贴吧端验证 8 结局全部可达）。
 * 纯前端数据，无后端依赖；进度与结局册由视图层存本机 localStorage。
 * 属性区间 0-100，选择累计后由 advEndingNode() 判定结局。
 */

export const ADV_ATTRS = [
  { k: 'study', n: '学业', e: '📚', c: '#1b66c9' },
  { k: 'social', n: '社交', e: '🤝', c: '#b45309' },
  { k: 'body', n: '体力', e: '🏃', c: '#0f766e' },
  { k: 'mind', n: '心态', e: '🌤️', c: '#7c3aed' }
]

export const ADV_START = 'start'

export const ADV = {
  start: {
    ch: 1,
    title: '报到那天',
    text: '九月的青岛，海风把录取通知书吹得哗哗响。你拖着行李箱走进青岛大学，校门口排着长队，志愿者举着牌子喊专业名。手机里三条消息：室友问你到哪了，社团在操场摆摊，还有一条提醒你领军训服。',
    choices: [
      { t: '先去宿舍，认识室友', e: { social: 6, body: 2, study: -1 }, f: 'roomie', next: 'dorm', note: '你推开宿舍门，三个陌生人正互相递水，像认识了很久。' },
      { t: '绕校园走一圈，熟悉环境', e: { mind: 5, body: 5, social: -1 }, f: 'duck_friend', next: 'walk', note: '海风把暑气吹散。你绕到剑湖边，几只鸿雁和大白鹅凑过来盯上了你手里的面包，湖面上还有龙舟队在训练。' },
      { t: '去食堂吃第一顿饭', e: { study: 3, social: 3, mind: 2, body: -1 }, f: 'foodie', next: 'canteen', note: '你端着餐盘找座位，第一次见识到饭点的战斗力。' }
    ]
  },
  canteen: {
    ch: 1,
    title: '第一顿饭',
    text: '食堂窗口排着长队。浮山这边有仁园、滢园、莘园、泓园、浏园、浩园，金家岭那边有一餐（水上餐厅）、二餐（风味）、三餐（清真）、四餐。前面的人熟练地点了「仁园烤鸭饭」，后面的学姐在纠结是去「莘园」还是「水上餐厅」。你端着餐盘站在人群里，第一次意识到：大学四年，可能要在这里解决很多顿饭。',
    choices: [
      { t: '拼桌认识新同学', e: { social: 5, mind: 2, study: -1 }, next: 'dorm', note: '你和两个陌生人拼桌，聊着聊着发现是同一个学院。那本本来要看的书，在包里一直没拿出来。' },
      { t: '吃完去操场看百团大战', e: { social: 4, body: 5, study: -1 }, next: 'walk', note: '操场边摆满了社团摊位，学长学姐塞给你一摞传单。你一张都没看懂，但拿得很开心。' }
    ]
  },
  dorm: {
    ch: 1,
    title: '宿舍夜谈',
    text: '室友们正围着电脑打游戏，见你回来热情地递上耳机。有人从行李箱里掏出一袋家乡特产，有人已经开始研究大二换校区的事。班群通知：今晚第一次班会，竞选班委。',
    choices: [
      { t: '和室友开黑，先熟起来', e: { social: 6, study: -3, mind: 2 }, f: 'roomie', next: 'classmeet', note: '一局打完，你们已经互相起了外号。' },
      { t: '婉拒，去教室准备班会', e: { study: 4, social: -2, body: -1 }, next: 'classmeet', note: '你提前到了教室，把竞选稿写在本子上。' }
    ]
  },
  walk: {
    ch: 1,
    title: '百团大战',
    text: '操场边摆满了社团摊位：辩论社、编程协会、摄影社、篮球社，还有国旗护卫队在招新。学长学姐热情地往你手里塞传单，有人喊：「学弟，加个社团呗，二课分好拿！」',
    choices: [
      { t: '加入辩论社', e: { social: 6, mind: 3, study: -1 }, f: 'club', next: 'classmeet', note: '你在报名表上写下名字，学长说下周就有新生赛。' },
      { t: '加入编程协会', e: { study: 5, social: 3, body: -1 }, f: 'tech', next: 'classmeet', note: '协会群里正在讨论算法题，你默默收藏了。当晚的聚餐，你因为调环境没去。' },
      { t: '只拿传单，去图书馆躲清静', e: { mind: 3, study: 3, social: -1 }, next: 'library', note: '你把传单叠好塞进包里，决定先观察一周。' }
    ]
  },
  library: {
    ch: 1,
    title: '图书馆偶遇',
    text: '图书馆的自习区坐得很满。刷脸进馆后要提前预约座位，靠窗那一排永远最先被抢光。你在书架间遇到一位抱着厚厚专业书的学长，他看你盯着课程表发呆，主动问你是不是新生。窗外能看到远处的一角湖面。',
    choices: [
      { t: '请他推荐选课和老师', e: { study: 4, social: 3, body: -1 }, f: 'mentor', next: 'classmeet', note: '学长给你列了一份「避坑清单」，你如获至宝。' },
      { t: '道谢后自己安静看书', e: { study: 6, mind: 2, social: -1 }, next: 'classmeet', note: '你借了一本专业导论，在窗边坐到闭馆。' }
    ]
  },
  classmeet: {
    ch: 1,
    title: '第一次班会',
    text: '班主任让大家自我介绍，然后竞选班委。教室里安静得能听见空调声。你发现班里有一半人来自省内，另一半从全国各地赶来，有人已经开始盘算周末去台东怎么走。',
    choices: [
      { t: '上台竞选班长', e: { social: 7, mind: 3, study: -1 }, f: 'leader', next: 'drill', note: '你讲完最后一句话，台下响起掌声。' },
      { t: '报名学习委员', e: { study: 5, social: 3, body: -1 }, f: 'committe', next: 'drill', note: '你成了老师和同学之间的那座小桥。' },
      { t: '安静旁听，先观察', e: { mind: 4, study: 2, social: -1 }, next: 'drill', note: '你把每个人的名字和特点记在本子上。' }
    ]
  },
  drill: {
    ch: 1,
    title: '军训',
    text: '军训比想象中长。九月的操场晒得发白，教官的口令一遍遍砸下来。第三天，有人开始装病，有人去后勤组搬水，也有人咬牙站到了最后。',
    choices: [
      { t: '认真站军姿，汇演拿名次', e: { body: -4, mind: 3, social: 2, study: -1 }, f: 'drill_hard', next: 'midterm', note: '汇演那天你们连拿了名次，教官第一次笑了。你晒脱了一层皮，也认识了几个别的班的同学。' },
      { t: '去后勤组搬水拍照', e: { social: 3, study: -1, body: 1, mind: -1 }, f: 'drill_crew', next: 'midterm', note: '你拍的照片被学院公众号选中，标题写着「军训场边的另一群新生」。' },
      { t: '装病躲进树荫看书', e: { study: 3, body: 2, social: -2, mind: -1 }, f: 'drill_slip', next: 'midterm', note: '你在树荫下看完了一整章专业导论。后来连里合影，没人想起叫你。' }
    ]
  },
  midterm: {
    ch: 1,
    title: '期末周',
    text: '第一次期末周来得比想象中快。高数、英语、专业导论堆在桌上，宿舍里有人通宵，有人已经开始摆烂。图书馆的座位早上七点就被占满，湖边的长椅上全是背书的人。',
    choices: [
      { t: '泡图书馆，规律复习', e: { study: 9, body: -3, mind: -1 }, next: 'move', note: '你每天八点出门，闭馆才回，笔记写了厚厚一本。' },
      { t: '和室友通宵突击', e: { study: 5, body: -6, social: 3 }, next: 'move', note: '凌晨三点的宿舍，泡面味和公式一起飘。' },
      { t: '去湖边背书，抓重点', e: { study: 6, mind: 4, body: -1 }, f: 'lake_study', next: 'move', note: '湖风把困意吹走，你按重点复习，考试时反而很清醒。' }
    ]
  },
  move: {
    ch: 2,
    title: '大二开学',
    text: '大二开学，有人从金家岭搬到浮山，有人换了宿舍楼，也有人课表从早八排到了晚九。你拖着行李箱在新教学楼间找教室，校车沿着香港东路往西开，学长说：「浮山校区依山而建，以后上课先爬坡，习惯就好。」',
    choices: [
      { t: '提前去踩点教学楼', e: { body: 4, mind: 4, study: 2, social: -1 }, next: 'sophomore', note: '你从宿舍走到教学楼，来回两趟，腿已经开始酸。' },
      { t: '先和室友把宿舍收拾好', e: { social: 5, body: 3, study: -1 }, next: 'sophomore', note: '你们把行李归位，窗外能看见远处的山。' },
      { t: '坐校车回大一校区再看一眼', e: { mind: 5, social: 2, body: -1 }, f: 'nostalgic', next: 'sophomore', note: '你在湖边站了一会儿，和一年前的自己说了声再见。' }
    ]
  },
  sophomore: {
    ch: 2,
    title: '专业分流',
    text: '专业分流摆在面前。热门方向竞争激烈，兴趣方向人少但前景未知。辅导员说：「选之前想清楚，别只看今年什么火。」父母在电话里各有各的建议，宿舍群里也在互相打听。',
    choices: [
      { t: '冲最热门的专业', e: { study: 7, mind: -3 }, f: 'hot_major', next: 'contest', note: '你咬咬牙递了申请，排名刚好压线。' },
      { t: '选自己真正感兴趣的方向', e: { study: 4, mind: 6, social: -1 }, f: 'interest', next: 'contest', note: '你在志愿表上写下那个让眼睛发亮的名字。' },
      { t: '跟着好朋友选', e: { social: 5, study: 2, mind: -1 }, next: 'contest', note: '你和朋友分到了同一个班，心里踏实不少。' }
    ]
  },
  contest: {
    ch: 2,
    title: '竞赛与实验室',
    text: '专业课老师发来消息：挑战杯缺人，实验室在招本科生，AI 编程马拉松也开始报名。另一边，社团正在筹备校园活动。你算了算时间，发现哪条路都不轻松。',
    choices: [
      { t: '组队参加挑战杯', e: { study: 7, body: -3, social: 3 }, f: 'contest', next: 'cet', note: '你们队在实验室熬了三个通宵，最后拿了省奖。' },
      { t: '进实验室跟老师做项目', e: { study: 8, social: -2, mind: 2 }, f: 'research', next: 'cet', note: '你第一次读到真正的论文，也第一次知道自己有多菜。' },
      { t: '和朋友把社团活动做成校园品牌', e: { social: 8, study: 2, mind: 3, body: -2 }, f: 'startup', next: 'cet', note: '活动办成了系列，你们开始认真讨论要不要注册个工作室。' }
    ]
  },
  cet: {
    ch: 2,
    title: '四六级报名',
    text: '四六级报名通知贴在宿舍楼下。报名费 32 元，考场在另一个校区，去一趟要早起。室友已经买了真题，你翻了翻单词书，还停在 abandon。',
    choices: [
      { t: '报名，每天背单词', e: { study: 4, body: -2, social: -1, mind: 1 }, f: 'cet_pass', next: 'egg', note: '你每天早上在食堂背四十分钟单词。查分那天，分数不算高，但刚好过了。' },
      { t: '裸考试试水，反正还有下次', e: { study: 1, mind: -1, social: 1 }, f: 'cet_try', next: 'egg', note: '你连耳机都没调好就进了考场。成绩出来差了二十多分，你决定下次一定好好准备。' },
      { t: '这次不报，先把专业课顾好', e: { study: 1, social: 1, mind: 2, body: -1 }, f: 'cet_skip', next: 'egg', note: '你把报名页面关掉，继续写专业课作业。室友去考试那天，你在图书馆坐了一整天。' }
    ]
  },
  egg: {
    ch: 2,
    title: '一面之缘（彩蛋）',
    text: '食堂门口，你和一个人对上了视线。你下意识在菜单里找「搭讪」选项，才想起这是一款校园模拟器，不是恋爱养成游戏。对方已经走进人群，只剩你端着餐盘站在原地。',
    choices: [
      { t: '算了，毕竟不认识，就一面之缘', e: { mind: 1, social: 1, study: -1 }, f: 'partner_egg', next: 'crush', note: '你走了两步，又回头看了一眼。人已经不在了。你想起网上那句话：「大学里最不缺的就是遗憾。」' },
      { t: '追上去要微信？先问问这游戏有没有这个功能', e: { mind: 2, social: 1, study: -1 }, f: 'partner_egg', next: 'crush', note: '你站在原地点开菜单，发现没有「恋爱系统」。你笑了一下，决定先去吃饭。' },
      { t: '把这一幕写进备忘录', e: { mind: 2, study: 1, social: -1 }, f: 'partner_egg', next: 'crush', note: '你回到宿舍，打开备忘录，写了一句：「今天在食堂门口看见一个人，没敢要微信。」写完看了半天，又补了一句：「但今天天气不错。」' }
    ]
  },
  crush: {
    ch: 2,
    title: '毕业前的关系',
    text: '大三结束前，你发现有个人总在图书馆同一层出现。你们互相占过座，也一起吃过几次食堂。毕业越来越近，对方没有催，你也没有躲。这不是恋爱养成，只是一次要认真回答的选择。',
    choices: [
      { t: '认真在一起，把以后也算进去', e: { mind: 4, social: 2, study: -2 }, f: 'partner', next: 'junior', note: '你们没有发朋友圈，也没有换情侣头像。只是在毕业去向表上，都多看了一眼对方想去的城市。' },
      { t: '保持朋友关系，不给彼此压力', e: { social: 3, mind: 2, study: -1 }, f: 'friend', next: 'junior', note: '你们还是会在图书馆遇见，还是会一起吃饭。有些关系不命名，反而更长久。' },
      { t: '一个人也很好，先把去向定下来', e: { study: 3, mind: 2, social: -2 }, f: 'solo', next: 'junior', note: '你把注意力收回到自己身上。毕业照那天会不会有人来，你决定到时候再说。' }
    ]
  },
  junior: {
    ch: 3,
    title: '实习季',
    text: '大三的秋天，简历还是一片空白。大厂实习、青岛本地企业、留校科研，三条路摆在面前。学长说：「海信、海尔、歌尔每年都来，但竞争也不小。」你看着招聘网站，关掉又打开。',
    choices: [
      { t: '投大厂，去大城市看看', e: { study: 5, social: 4, body: -3 }, f: 'intern', next: 'future', note: '你挤过早高峰的地铁，也在工位上见过凌晨的灯。' },
      { t: '去青岛本地企业，稳一点', e: { study: 3, social: 3, mind: 4, body: -1 }, f: 'intern', next: 'future', note: '公司离学校不远，你周末还能回学校吃顿饭。' },
      { t: '留在实验室做科研', e: { study: 8, social: -2 }, f: 'research', next: 'future', note: '你开始独立跑实验，第一次体会到「做出东西」的快乐。' }
    ]
  },
  future: {
    ch: 3,
    title: '岔路口',
    text: '保研名额、考研自习室、秋招宣讲会同时向你招手。宿舍夜谈的话题从游戏变成了未来，每个人都有些焦虑。图书馆的灯亮到很晚，湖边的背书声此起彼伏。',
    choices: [
      { t: '冲保研，把绩点拉满', e: { study: 9, body: -4, mind: -2 }, f: 'baoyan', next: 'pressure', note: '你把所有选修课都选成了给分好的，绩点一点点往上爬。' },
      { t: '准备考研，再拼一次', e: { study: 7, mind: -3, body: -2 }, f: 'kaoyan', next: 'pressure', note: '你在自习室占了一个固定座位，桌上贴满倒计时。' },
      { t: '直接工作，先养活自己', e: { social: 5, study: 2, mind: 3, body: -1 }, f: 'job', next: 'pressure', note: '你改好简历，开始一场接一场地面试。' }
    ]
  },
  pressure: {
    ch: 3,
    title: '压力爆表',
    text: '连续几周的连轴转之后，你在某个深夜突然什么都不想做了。手机屏幕亮着，消息一条接一条。窗外是山的轮廓，楼下食堂的灯还亮着。',
    choices: [
      { t: '去操场跑几圈', e: { body: 10, mind: 5, study: -2, social: -1 }, next: 'senior', note: '汗水把脑子里的噪音冲淡了，你重新找回节奏。操场上只有你一个人。' },
      { t: '找朋友去台东吃夜宵', e: { social: 6, mind: 7, body: -2, study: -1 }, next: 'senior', note: '朋友没有讲大道理，只请你吃了一顿热乎的野馄饨。回宿舍时已经过了十二点。' },
      { t: '给自己放个假，去海边走走', e: { study: -8, mind: 7, body: 4, social: -2 }, f: 'comeback', next: 'senior', note: '你没有硬撑，给自己放了个假。回来后反而想清楚了。' }
    ]
  },
  senior: {
    ch: 4,
    title: '毕业设计',
    text: '大四，毕业设计选题发下来。有人抢热门题，有人想水过去，也有人想认真做点能写进简历的东西。导师说：「别选太大的题，能做完比做得漂亮重要。」',
    choices: [
      { t: '认真做一个完整的项目', e: { study: 8, body: -3, mind: 2 }, f: 'thesis_good', next: 'trip', note: '你从零搭起系统，答辩时老师问了很久，最后点了头。' },
      { t: '选个稳妥题，按时交', e: { study: 3, mind: 3, social: -1 }, next: 'trip', note: '你没有折腾，顺利通过，把时间留给了更重要的人。' },
      { t: '换一个自己真正想做的题', e: { study: 5, mind: 5, social: 2, body: -2 }, f: 'thesis_own', next: 'trip', note: '你做了一个很小众但很有趣的东西，意外拿了好评。' }
    ]
  },
  trip: {
    ch: 4,
    title: '毕业旅行',
    text: '论文提交后，宿舍群开始讨论毕业旅行。有人想去石老人看日出，有人想坐公交去台东吃最后一顿夜市，也有人想留在学校，把没走完的地方走一遍。',
    choices: [
      { t: '和室友去石老人看日出', e: { social: 7, mind: 6, body: 5, study: -1 }, f: 'trip_sea', next: 'gradphoto', note: '凌晨四点的海边，你们冻得发抖，却笑得很大声。' },
      { t: '回家陪父母吃顿饭', e: { mind: 7, social: 3, study: -1 }, f: 'trip_home', next: 'gradphoto', note: '妈妈做了一桌菜，爸爸难得没有催你找工作。' },
      { t: '一个人把校园再走一遍', e: { mind: 8, study: 2, social: -2 }, f: 'trip_solo', next: 'gradphoto', note: '你把四年的路重新走了一遍。有些地方变了，有些地方一点没变。' }
    ]
  },
  gradphoto: {
    ch: 4,
    title: '毕业照',
    text: '毕业照安排在图书馆门口。你可以在群里发定位，也可以只叫几个人。四年里谁真的会来，今天就能知道。',
    choices: [
      { t: '把室友、朋友、家人都叫来', e: { social: 4, mind: 3, body: -1, study: -1 }, grad: 'all', next: 'graduation', note: '你在群里发了定位，也给家里打了电话。那天来了多少人，要等站到台阶上才知道。' },
      { t: '只叫最亲近的两三个人', e: { mind: 3, social: 1, study: -1 }, grad: 'close', next: 'graduation', note: '你没有惊动太多人，只给几个真正想见的人发了消息。' },
      { t: '一个人拍完就走', e: { mind: -2, study: 2, body: 1 }, grad: 'alone', next: 'graduation', note: '你拍完集体照，没有再多留。人群散得很快，图书馆门口又恢复了平时的样子。' }
    ]
  },
  graduation: {
    ch: 4,
    title: '毕业典礼',
    text: '学位服、鲜花、相机，还有怎么也拍不全的合影。主持人念到你的名字时，你忽然想起四年前拖着行李箱站在校门口的那个下午。海风从远处吹来，带着一点咸味。',
    choices: [
      { t: '上台作为代表发言', e: { social: 6, mind: 5, body: -1 }, next: 'final', note: '你讲起海风、食堂和宿舍夜谈，台下有人红了眼眶。' },
      { t: '和重要的人安静合影', e: { social: 5, mind: 6, body: -1 }, next: 'final', note: '你们没有说太多，只约定以后常联系。' },
      { t: '提前离场，去海边走走', e: { mind: 7, body: 2, social: -2 }, next: 'final', note: '你沿着海边走了很久，把四年慢慢放下。' }
    ]
  },

  end_academic: {
    end: true,
    emoji: '🎓',
    title: '学术之星',
    text: '你带着扎实的绩点和科研经历毕业，拿到了理想学校的推免资格。导师说：「你是我带过最坐得住的学生。」你想起那些在实验室熬过的夜，和浮山脚下亮到很晚的灯。'
  },
  end_bigco: {
    end: true,
    emoji: '💼',
    title: '大厂新星',
    text: '你带着几段实习和完整的项目毕业，顺利进入心仪的公司。入职第一天，你在工位上贴了一张青岛的海。忙碌的时候抬头看看，就想起浮山的风。'
  },
  end_startup: {
    end: true,
    emoji: '🚀',
    title: '校园创业家',
    text: '你和伙伴把社团里的小点子做成了真正的小生意。从学校旁边的咖啡馆起步，毕业时，公司已经有了第一间办公室。你知道前路很难，但你已经习惯了从零开始。'
  },
  end_leader: {
    end: true,
    emoji: '🏆',
    title: '社团领袖',
    text: '四年里你组织了无数场活动，从百团大战到毕业晚会，认识了大半个学校的人。毕业那天，很多人来和你合影。你忽然明白，大学给你的不只是知识，还有一群愿意一起做事的人。'
  },
  end_sport: {
    end: true,
    emoji: '🏃',
    title: '运动健将',
    text: '你把操场跑成了第二个宿舍。体测轻松满分，校运会拿过名次，连毕业旅行都是骑行。你带着一身好体力和好心情离开校园，准备去跑更远的路。'
  },
  end_happy: {
    end: true,
    emoji: '🌤️',
    title: '快乐毕业人',
    text: '你没有被绩点和 offer 绑架，认真上课，也认真生活。毕业时，你的相册里全是仁园的烤鸭饭、台东的夜市、剑湖和慧湖的日落。你说，这四年没有白过。'
  },
  end_comeback: {
    end: true,
    emoji: '🌱',
    title: '逆风翻盘',
    text: '前几年你走过弯路，成绩单不太好看，也迷茫过很久。但在最后一年，你重新捡起课本，在考研自习室一点点把坑填上。毕业那天，你没有拿到最耀眼的结果，却拿回了对自己的信心。'
  },
  end_normal: {
    end: true,
    emoji: '🎒',
    title: '普通而闪光的四年',
    text: '你没有成为传奇，也没有掉队。你有过通宵、挂科边缘、心动和告别，也有一群能随时约饭的朋友。毕业照上你笑得很普通，但你知道，这四年只属于你。'
  },
  end_duck: {
    end: true,
    emoji: '🦆',
    title: '剑湖鸭王',
    text: '四年里你喂熟了剑湖那群鸿雁和大白鹅——大家嘴上还是叫它们「剑湖鸭」。龙舟队在水面划过时，它们会排成一列跟在旁边。毕业那天，它们摇摇晃晃地把你送到湖边，你把最后一块面包掰碎，忽然有点舍不得这片湖。'
  },
  end_food: {
    end: true,
    emoji: '🍱',
    title: '食堂终身 VIP',
    text: '你吃遍了浮山的仁园、滢园、莘园、泓园、浏园、浩园和金家岭的一餐水上餐厅。仁园的烤鸭饭、浩园的掉渣饼、莘园大姨的馄饨，都被你写进了《青大食堂测评》。毕业时，学弟学妹把你的帖子奉为圣经，阿姨还多给你打了一勺。'
  },
  end_self: {
    end: true,
    emoji: '🌱',
    title: '自己也很酷',
    text: '四年里，你没有把青春交给任何一段系统安排的恋爱。你见过食堂门口的一面之缘，也把它写进了备忘录。毕业那天，你一个人拍完照，忽然发现：能和自己好好相处，本身就是一件很酷的事。'
  },
  end_sea: {
    end: true,
    emoji: '🌊',
    title: '海边诗人',
    text: '你把大学过成了一首海边长诗：石老人的日出、小麦岛的日落、台东的夜市、浮山的坡。毕业时你坐在海边，忽然明白青岛给你的不只是四年，还有一种慢下来的能力。'
  }
}

export const ADV_ENDINGS = [
  'end_academic',
  'end_bigco',
  'end_startup',
  'end_leader',
  'end_sport',
  'end_happy',
  'end_comeback',
  'end_normal',
  'end_duck',
  'end_food',
  'end_self',
  'end_sea'
]

export function advDefault() {
  return {
    node: ADV_START,
    attrs: { study: 40, social: 40, body: 40, mind: 50 },
    flags: [],
    log: [],
    grad: '',
    started: false,
    done: false,
    ending: ''
  }
}

/**
 * 毕业照当天谁会来。
 * 简单版没有独立的家人 / 好感度系统，用四年里留下的 flag 和属性做代理：
 * - 家人：只要不是「一个人拍」，家里都会来；选了一个人时，心态足够稳才会等来惊喜。
 * - 室友：开学去过宿舍，或社交不至于太冷。
 * - 朋友：社团 / 班委 / 一起做过事，或社交足够高。
 * - 对象：只在毕业前认真确认过关系时出现。
 */
export function advCompanions(attrs, flags, grad) {
  const a = attrs || {}
  const f = flags || []
  const has = (x) => f.indexOf(x) >= 0
  const social = Number(a.social) || 0
  const mind = Number(a.mind) || 0
  const invited = grad !== 'alone' && grad !== ''
  const out = []
  if (invited || mind >= 80) {
    out.push({
      k: 'parents', emoji: '👨‍👩‍👧', name: '家人',
      text: has('trip_home')
        ? '爸妈提前一天到了青岛。妈妈帮你把学士服的领子翻好，爸爸举着手机拍了很多张。中午他们请你吃了顿饭，点的都是你爱吃的。'
        : '爸妈还是来了。妈妈说你这四年瘦了，爸爸说「挺好，像个大人的样子」。他们没待到晚上，走之前把你的宿舍收拾了一遍。'
    })
  }
  if (invited && (has('roomie') || social >= 55)) {
    out.push({
      k: 'mates', emoji: '🛏️', name: '室友',
      text: social >= 75
        ? '室友们穿着同款学士服挤在一起，有人负责喊口号，有人负责按快门。散场后你们在图书馆门口又拍了一张丑照。'
        : '室友们都来了，站成一排等你。拍完照有人说「以后常聚」，谁都知道这句话不一定算数，但还是都应了。'
    })
  }
  if (invited && (has('club') || has('leader') || has('startup') || social >= 68)) {
    out.push({
      k: 'friends', emoji: '🤝', name: '朋友',
      text: '朋友从别的校区赶来，抱着一束花在台阶下等你。你们合影时才发现，上一次见面还是半年前。'
    })
  }
  if (has('partner')) {
    out.push({
      k: 'partner', emoji: '💗', name: '对象',
      text: 'TA 提前到了，帮你把学士帽扶正。拍完照你们没有急着走，在图书馆门口坐到人群散得差不多。'
    })
  }
  return out
}

export function advGradLead(grad, count) {
  if (grad === 'alone') return count ? '你本来打算一个人拍完就走。结果还是有人记得这一天。' : '你一个人拍完了毕业照。'
  if (grad === 'all') return count >= 3 ? '你在群里发了定位，也给家里打了电话。该来的人都来了。' : '你在群里发了定位，也给家里打了电话。人没有来齐，但来的都是真的想来的。'
  return count >= 2 ? '你只给几个真正想见的人发了消息。他们都来了。' : '你只给几个真正想见的人发了消息。'
}

/** 结局判定：12 种结局均可达，彩蛋结局只在对应经历下触发 */
export function advEndingNode(attrs, flags) {
  const a = attrs || {}
  const f = flags || []
  if (a.study >= 85 && (f.includes('research') || f.includes('baoyan'))) return 'end_academic'
  if ((f.includes('startup') && a.social >= 75) || (a.social >= 85 && a.study >= 55)) return 'end_startup'
  if (f.includes('intern') && a.study >= 68) return 'end_bigco'
  if ((f.includes('comeback') && a.study < 60) || (a.study < 55 && a.mind >= 70)) return 'end_comeback'
  if (a.social >= 80) return 'end_leader'
  if (a.body >= 70) return 'end_sport'
  if (f.includes('partner_egg') && a.mind >= 65) return 'end_self'
  if (f.includes('duck_friend') && a.mind >= 60) return 'end_duck'
  if (f.includes('foodie') && a.body >= 55) return 'end_food'
  if (f.includes('trip_sea') && a.mind >= 70) return 'end_sea'
  if (a.mind >= 80) return 'end_happy'
  return 'end_normal'
}
