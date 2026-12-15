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
    title: '金家岭报到',
    text: '九月的青岛，海风把录取通知书吹得哗哗响。大一新生先在金家岭校区报到，校门口拖着行李箱的人排成长队。远处是剑湖，学长指着旁边的食堂说：「那就是水上餐厅。」手机里三条消息：室友喊你回宿舍，社团在操场摆摊，还有一条提醒你领军训服。',
    choices: [
      { t: '先去宿舍，认识室友', e: { social: 6, body: 2 }, f: 'roomie', next: 'dorm', note: '你推开宿舍门，三个陌生人正互相递水，像认识了很久。' },
      { t: '绕剑湖走一圈，熟悉校园', e: { mind: 5, body: 5 }, f: 'duck_friend', next: 'walk', note: '剑湖的风把暑气吹散，你还遇到一只敢从人手里抢面包的鸭子。' },
      { t: '去水上餐厅吃第一顿饭', e: { study: 3, social: 3, mind: 2 }, f: 'foodie', next: 'canteen', note: '你端着餐盘找座位，第一次见识到饭点的战斗力。' }
    ]
  },
  canteen: {
    ch: 1,
    title: '水上餐厅',
    text: '水上餐厅的窗口排着长队。你前面的人熟练地点了「一食堂麻辣烫」，后面的学姐在纠结「三食堂吊炉烤肉」。你端着餐盘站在人群里，忽然意识到：大学四年，可能要在这里解决很多顿饭。',
    choices: [
      { t: '拼桌认识新同学', e: { social: 5, mind: 2 }, next: 'dorm', note: '你和两个陌生人拼桌，聊着聊着发现是同一个学院。' },
      { t: '吃完去操场看百团大战', e: { social: 4, body: 5 }, next: 'walk', note: '操场边摆满了社团摊位，学长学姐塞给你一摞传单。' }
    ]
  },
  dorm: {
    ch: 1,
    title: '宿舍夜谈',
    text: '室友们正围着电脑打游戏，见你回来热情地递上耳机。有人从行李箱里掏出一袋家乡特产，有人已经开始研究「大二搬浮山」的路线。班群通知：今晚第一次班会，竞选班委。',
    choices: [
      { t: '和室友开黑，先熟起来', e: { social: 6, study: -3, mind: 2 }, f: 'roomie', next: 'classmeet', note: '一局打完，你们已经互相起了外号。' },
      { t: '婉拒，去教室准备班会', e: { study: 4, social: -2 }, next: 'classmeet', note: '你提前到了教室，把竞选稿写在本子上。' }
    ]
  },
  walk: {
    ch: 1,
    title: '百团大战',
    text: '操场边摆满了社团摊位：辩论社、编程协会、摄影社、篮球社，还有国旗护卫队在招新。学长学姐热情地往你手里塞传单，有人喊：「学弟，加个社团呗，二课分好拿！」',
    choices: [
      { t: '加入辩论社', e: { social: 6, mind: 3 }, f: 'club', next: 'classmeet', note: '你在报名表上写下名字，学长说下周就有新生赛。' },
      { t: '加入编程协会', e: { study: 5, social: 3 }, f: 'tech', next: 'classmeet', note: '协会群里正在讨论算法题，你默默收藏了。' },
      { t: '只拿传单，去图书馆躲清静', e: { mind: 3, study: 3 }, next: 'library', note: '你把传单叠好塞进包里，决定先观察一周。' }
    ]
  },
  library: {
    ch: 1,
    title: '图书馆偶遇',
    text: '金家岭校区的图书馆不大，但自习的人不少。你在书架间遇到一位抱着厚厚专业书的学长，他看你盯着课程表发呆，主动问你是不是新生。窗外能看到剑湖的一角。',
    choices: [
      { t: '请他推荐选课和老师', e: { study: 4, social: 3 }, f: 'mentor', next: 'classmeet', note: '学长给你列了一份「避坑清单」，你如获至宝。' },
      { t: '道谢后自己安静看书', e: { study: 6, mind: 2 }, next: 'classmeet', note: '你借了一本专业导论，在窗边坐到闭馆。' }
    ]
  },
  classmeet: {
    ch: 1,
    title: '第一次班会',
    text: '班主任让大家自我介绍，然后竞选班委。教室里安静得能听见空调声。你发现班里有一半人来自省内，另一半从全国各地赶来，有人已经开始盘算周末去台东怎么走。',
    choices: [
      { t: '上台竞选班长', e: { social: 7, mind: 3 }, f: 'leader', next: 'midterm', note: '你讲完最后一句话，台下响起掌声。' },
      { t: '报名学习委员', e: { study: 5, social: 3 }, f: 'committe', next: 'midterm', note: '你成了老师和同学之间的那座小桥。' },
      { t: '安静旁听，先观察', e: { mind: 4, study: 2 }, next: 'midterm', note: '你把每个人的名字和特点记在本子上。' }
    ]
  },
  midterm: {
    ch: 1,
    title: '期末周',
    text: '第一次期末周来得比想象中快。高数、英语、专业导论堆在桌上，宿舍里有人通宵，有人已经开始摆烂。图书馆的座位早上七点就被占满，剑湖边的长椅上全是背书的人。',
    choices: [
      { t: '泡图书馆，规律复习', e: { study: 9, body: -3, mind: -1 }, next: 'move', note: '你每天八点出门，闭馆才回，笔记写了厚厚一本。' },
      { t: '和室友通宵突击', e: { study: 5, body: -6, social: 3 }, next: 'move', note: '凌晨三点的宿舍，泡面味和公式一起飘。' },
      { t: '去剑湖边背书，抓重点', e: { study: 6, mind: 4 }, f: 'lake_study', next: 'move', note: '湖风把困意吹走，你按重点复习，考试时反而很清醒。' }
    ]
  },
  move: {
    ch: 2,
    title: '搬校区',
    text: '大二开学，计科、物理、材料等学院要从金家岭搬去浮山。行李装了一整车，校车沿着香港东路往西开。下车的那一刻，你抬头看见浮山就在身后，学长说：「欢迎来到爬山大学，以后上课先爬坡。」',
    choices: [
      { t: '提前去踩点教学楼', e: { body: 6, mind: 4, study: 2 }, next: 'sophomore', note: '你从宿舍走到博文楼，来回两趟，腿已经开始酸。' },
      { t: '先和室友把宿舍收拾好', e: { social: 5, body: 3 }, next: 'sophomore', note: '你们把行李归位，窗外能看见浮山的轮廓。' },
      { t: '坐校车回金家岭再看一眼剑湖', e: { mind: 5, social: 2 }, f: 'nostalgic', next: 'sophomore', note: '你在剑湖边站了一会儿，和一年前的自己说了声再见。' }
    ]
  },
  sophomore: {
    ch: 2,
    title: '专业分流',
    text: '专业分流摆在面前。热门方向竞争激烈，兴趣方向人少但前景未知。辅导员说：「选之前想清楚，别只看今年什么火。」父母在电话里各有各的建议，宿舍群里也在互相打听。',
    choices: [
      { t: '冲最热门的专业', e: { study: 7, mind: -3 }, f: 'hot_major', next: 'contest', note: '你咬咬牙递了申请，排名刚好压线。' },
      { t: '选自己真正感兴趣的方向', e: { study: 4, mind: 6 }, f: 'interest', next: 'contest', note: '你在志愿表上写下那个让眼睛发亮的名字。' },
      { t: '跟着好朋友选', e: { social: 5, study: 2 }, next: 'contest', note: '你和朋友分到了同一个班，心里踏实不少。' }
    ]
  },
  contest: {
    ch: 2,
    title: '竞赛与实验室',
    text: '专业课老师发来消息：挑战杯缺人，实验室在招本科生，AI 编程马拉松也开始报名。另一边，社团正在筹备校园活动。你算了算时间，发现哪条路都不轻松。',
    choices: [
      { t: '组队参加挑战杯', e: { study: 7, body: -3, social: 3 }, f: 'contest', next: 'egg', note: '你们队在实验室熬了三个通宵，最后拿了省奖。' },
      { t: '进实验室跟老师做项目', e: { study: 8, social: -2, mind: 2 }, f: 'research', next: 'egg', note: '你第一次读到真正的论文，也第一次知道自己有多菜。' },
      { t: '和朋友把社团活动做成校园品牌', e: { social: 8, study: 2, mind: 3 }, f: 'startup', next: 'egg', note: '活动办成了系列，你们开始认真讨论要不要注册个工作室。' }
    ]
  },
  egg: {
    ch: 2,
    title: '一面之缘（彩蛋）',
    text: '食堂门口，你和一个人对上了视线。你下意识在菜单里找「搭讪」选项，才想起这是一款校园模拟器，不是恋爱养成游戏。对方已经走进人群，只剩你端着餐盘站在原地。',
    choices: [
      { t: '算了，毕竟不认识，就一面之缘', e: { mind: 1, experience: 1, anxiety: -1 }, f: 'partner_egg', next: 'junior', note: '你走了两步，又回头看了一眼。人已经不在了。你想起网上那句话：「大学里最不缺的就是遗憾。」' },
      { t: '追上去要微信？先问问这游戏有没有这个功能', e: { mind: 2, social: 1 }, f: 'partner_egg', next: 'junior', note: '你站在原地点开菜单，发现没有「恋爱系统」。你笑了一下，决定先去吃饭。' },
      { t: '把这一幕写进备忘录', e: { mind: 2, experience: 2 }, f: 'partner_egg', next: 'junior', note: '你回到宿舍，打开备忘录，写了一句：「今天在食堂门口看见一个人，没敢要微信。」写完看了半天，又补了一句：「但今天天气不错。」' }
    ]
  },
  junior: {
    ch: 3,
    title: '实习季',
    text: '大三的秋天，简历还是一片空白。大厂实习、青岛本地企业、留校科研，三条路摆在面前。学长说：「海信、海尔、歌尔每年都来，但竞争也不小。」你看着招聘网站，关掉又打开。',
    choices: [
      { t: '投大厂，去大城市看看', e: { study: 5, social: 4, body: -3 }, f: 'intern', next: 'future', note: '你挤过早高峰的地铁，也在工位上见过凌晨的灯。' },
      { t: '去青岛本地企业，稳一点', e: { study: 3, social: 3, mind: 4 }, f: 'intern', next: 'future', note: '公司离学校不远，你周末还能回浮山吃顿饭。' },
      { t: '留在实验室做科研', e: { study: 8, social: -2 }, f: 'research', next: 'future', note: '你开始独立跑实验，第一次体会到「做出东西」的快乐。' }
    ]
  },
  future: {
    ch: 3,
    title: '岔路口',
    text: '保研名额、考研自习室、秋招宣讲会同时向你招手。宿舍夜谈的话题从游戏变成了未来，每个人都有些焦虑。图书馆的灯亮到很晚，剑湖和慧湖边的背书声此起彼伏。',
    choices: [
      { t: '冲保研，把绩点拉满', e: { study: 9, body: -4, mind: -2 }, f: 'baoyan', next: 'pressure', note: '你把所有选修课都选成了给分好的，绩点一点点往上爬。' },
      { t: '准备考研，再拼一次', e: { study: 7, mind: -3, body: -2 }, f: 'kaoyan', next: 'pressure', note: '你在自习室占了一个固定座位，桌上贴满倒计时。' },
      { t: '直接工作，先养活自己', e: { social: 5, study: 2, mind: 3 }, f: 'job', next: 'pressure', note: '你改好简历，开始一场接一场地面试。' }
    ]
  },
  pressure: {
    ch: 3,
    title: '压力爆表',
    text: '连续几周的连轴转之后，你在某个深夜突然什么都不想做了。手机屏幕亮着，消息一条接一条。窗外是浮山的轮廓，楼下食堂的灯还亮着。',
    choices: [
      { t: '去操场跑几圈', e: { body: 16, mind: 6, study: -2 }, next: 'senior', note: '汗水把脑子里的噪音冲淡了，你重新找回节奏。' },
      { t: '找朋友去台东吃夜宵', e: { social: 6, mind: 7 }, next: 'senior', note: '朋友没有讲大道理，只请你吃了一顿热乎的野馄饨。' },
      { t: '给自己放个假，去海边走走', e: { study: -8, mind: 7, body: 4 }, f: 'comeback', next: 'senior', note: '你没有硬撑，给自己放了个假。回来后反而想清楚了。' }
    ]
  },
  senior: {
    ch: 4,
    title: '毕业设计',
    text: '大四，毕业设计选题发下来。有人抢热门题，有人想水过去，也有人想认真做点能写进简历的东西。导师说：「别选太大的题，能做完比做得漂亮重要。」',
    choices: [
      { t: '认真做一个完整的项目', e: { study: 8, body: -3, mind: 2 }, f: 'thesis_good', next: 'trip', note: '你从零搭起系统，答辩时老师问了很久，最后点了头。' },
      { t: '选个稳妥题，按时交', e: { study: 3, mind: 3 }, next: 'trip', note: '你没有折腾，顺利通过，把时间留给了更重要的人。' },
      { t: '换一个自己真正想做的题', e: { study: 5, mind: 5, social: 2 }, f: 'thesis_own', next: 'trip', note: '你做了一个很小众但很有趣的东西，意外拿了好评。' }
    ]
  },
  trip: {
    ch: 4,
    title: '毕业旅行',
    text: '论文提交后，宿舍群开始讨论毕业旅行。有人想去石老人看日出，有人想坐公交去台东吃最后一顿夜市，也有人想留在学校，把浮山、剑湖、慧湖没走完的地方走一遍。',
    choices: [
      { t: '和室友去石老人看日出', e: { social: 7, mind: 6, body: 8 }, f: 'trip_sea', next: 'graduation', note: '凌晨四点的海边，你们冻得发抖，却笑得很大声。' },
      { t: '回家陪父母吃顿饭', e: { mind: 7, social: 3 }, f: 'trip_home', next: 'graduation', note: '妈妈做了一桌菜，爸爸难得没有催你找工作。' },
      { t: '一个人把校园再走一遍', e: { mind: 8, study: 2 }, f: 'trip_solo', next: 'graduation', note: '你从浮山走到慧湖，把四年的路重新走了一遍。' }
    ]
  },
  graduation: {
    ch: 4,
    title: '毕业典礼',
    text: '学位服、鲜花、相机，还有怎么也拍不全的合影。主持人念到你的名字时，你忽然想起四年前拖着行李箱站在金家岭校门口的那个下午。海风从远处吹来，带着一点咸味。',
    choices: [
      { t: '上台作为代表发言', e: { social: 6, mind: 5 }, next: 'final', note: '你讲起海风、剑湖和宿舍夜谈，台下有人红了眼眶。' },
      { t: '和重要的人安静合影', e: { social: 5, mind: 6 }, next: 'final', note: '你们没有说太多，只约定以后常联系。' },
      { t: '提前离场，去海边走走', e: { mind: 7, body: 2 }, next: 'final', note: '你沿着海边走了很久，把四年慢慢放下。' }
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
    text: '四年里你喂胖了剑湖一整群鸭子。毕业那天，它们摇摇晃晃地把你送到校门口。学弟学妹说，剑湖有一只鸭子会认人——它只认你。你把最后一块面包掰碎，忽然有点舍不得这片湖。'
  },
  end_food: {
    end: true,
    emoji: '🍱',
    title: '食堂终身 VIP',
    text: '你吃遍了仁园、滢园、浩园、莘园和水上餐厅。仁园的烤鸭饭、浩园的掉渣饼、莘园大姨的馄饨，都被你写进了《青大食堂测评》。毕业时，学弟学妹把你的帖子奉为圣经，阿姨还多给你打了一勺。'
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
    started: false,
    done: false,
    ending: ''
  }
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
