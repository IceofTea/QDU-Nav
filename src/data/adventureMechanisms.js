/**
 * 青大模拟器 · 机制事件（去重体系之外的固定流程）
 * ---------------------------------------------------------------------------
 * 这些事件由抽取器按存档状态注入，不进入随机池：
 * - 四六级报名 / 查分；补考；驾照报名 / 假期练车；
 * - 毕业典礼抽票与结果；考研出分 / 复试 / 调剂；推免结果；
 * - 社交月聚餐与刮刮乐（由预算「社交月」100% 联动触发）。
 * 机制事件带 mechanic: true，不受「每个事件只看一次」的随机去重限制，
 * 但各自都有状态字段保证不会无条件重复。
 */

export const MECHANISM_EVENTS = [
  {
    id: 'm_cet_signup', mechanic: true, stage: [2, 3, 4, 5, 6, 7, 8, 9, 10], month: [1], weight: 30,
    tags: ['monthly', 'study', 'exam', 'cet'], random: false,
    title: '四六级报名',
    text: '班级群弹出四六级报名通知：报名费 32 元，考场分浮山和金家岭两个校区，名额有限，先到先得。四级和六级可以同时报，但两个都报意味着这学期要多背一倍单词、多请一次假去考试，体力得自己扛。你打开报名页面，登录框转了很久。',
    choices: [
      { t: '四级和六级一起报，这学期拼了', cetPack: ['cet4', 'cet6'], e: { study: 3, body: -2, anxiety: 2 }, note: '你盯着报名页面，把两个级别都勾上了。手心有点出汗。' },
      { t: '只报四级', cetPack: ['cet4'], e: { study: 2 }, note: '你只勾了四级：先把基础证拿下。' },
      { t: '只报六级，冲一次高分', cetPack: ['cet6'], e: { study: 2 }, note: '你翻出四级成绩单，决定向六级发起冲锋。' },
      { t: '这次不报，先把专业课稳住', e: { study: 2, mind: 1, anxiety: 1 }, f: 'cet_skip', note: '你关掉报名页面，把时间留给了专业课。晚上室友在背单词，你戴上耳机，还是听见了「abandon」。' }
    ]
  },
  {
    id: 'm_cet_score', mechanic: true, stage: [2, 3, 4, 5, 6, 7, 8, 9, 10], month: [5], weight: 30,
    tags: ['vacation', 'study', 'exam', 'cet'], random: false,
    title: '四六级查分',
    text: '查分通道今天上午九点开放。你昨晚把准考证号输进了备忘录，早上醒来第一件事就是摸手机。群里已经有人开始报分，有人欢呼，有人沉默，还有人把查询页面截图发出来说「系统是不是算错了」。',
    choices: [
      { t: '深吸一口气，自己点开查分页面', cetReveal: 'calm', e: { study: 1, mind: 2, anxiety: 2 }, note: '你点开页面，加载圈转了半分钟。' },
      { t: '拉上室友一起看，有人壮胆', cetReveal: 'roommate', e: { social: 2, mind: 1, anxiety: 1 }, note: '室友把椅子挪过来，两个人凑在一块屏幕前。分数出来那一刻，他先喊了一声，你才敢看。' },
      { t: '先给家里打个电话，再慢慢查', cetReveal: 'family', e: { mind: 1, experience: 1, anxiety: 1 }, family: 2, note: '妈妈在电话那头说：「考多少都行，别给自己太大压力。」' }
    ]
  },
  {
    id: 'm_makeup_exam', mechanic: true, stage: [2, 3, 4, 5, 6, 7, 8, 9, 10], month: [1], weight: 30,
    tags: ['monthly', 'study', 'exam', 'makeup'], random: false,
    title: '开学补考',
    text: '教务处把补考安排发到了群里：开学第二周，老教学楼，闭卷。你翻出上学期那本已经卷边的教材，发现画过的重点还在，但公式已经想不起怎么推。寝室里还有两个人也要补考，一个已经开始通宵，一个还在说「不急」。',
    choices: [
      { t: '认真复习一周，把例题重做一遍', makeupPlan: 'serious', e: { study: 3, body: -2, anxiety: 1 }, money: -50, f: 'makeup_serious', note: '你花钱打印了往年题和笔记，在图书馆坐了一周。' },
      { t: '找老师划重点，向同学借笔记', makeupPlan: 'teacher', e: { social: 2, study: 1, anxiety: 1 }, f: 'makeup_teacher', note: '你鼓起勇气去了办公室，老师叹了口气，还是给你划了范围。' },
      { t: '裸考，能过就过', makeupPlan: 'bare', e: { mind: 1, study: -1 }, f: 'makeup_bare', note: '你只翻了翻目录，把希望交给了平时分和运气。' }
    ]
  },
  {
    id: 'm_license_start', mechanic: true, stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], month: [5], weight: 30,
    tags: ['vacation', 'license', 'money'], random: false,
    title: '驾校报名',
    text: '假期回家，爸妈说：「趁有空把驾照考了吧，以后工作就没时间了。」驾校报名费 3200，包含科目一到科目四的培训和首次考试，补考另收 80。报名只在假期里收一次；你看了看自己的存款，又看了看训练场里晒得黝黑的学员。',
    choices: [
      { t: '让家里先垫上，工作后还', licenseStart: 'family', e: { social: 1, experience: 1, anxiety: 1 }, f: 'license_enrolled', note: '爸妈转了 3200 元报名费，说「好好学，别半途而废」。补考费得你自己出。' },
      { t: '用自己的存款报名', licenseStart: 'self', e: { mind: 3, skill: 1, anxiety: -1 }, money: -3200, needMoney: 3200, f: 'license_enrolled', note: '你刷完卡，余额一下少了一截，但心里很确定。补考费得自己想办法。' },
      { t: '再等等，等工作以后再说', e: { mind: 1, study: 1, anxiety: 1 }, f: 'license_wait', note: '你把驾校传单折好放进抽屉，想着「下次一定」。晚上刷到同学晒驾照，你把抽屉又关紧了一点。' }
    ]
  },
  {
    id: 'm_license_practice', mechanic: true, stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], month: [5], weight: 30,
    tags: ['vacation', 'license', 'study', 'body'], random: false,
    title: '假期练车',
    text: '驾校群里发来排车表：寒假名额少，最多约 2 科；暑假时间长，最多能一次约 4 科。一次性约多科能少跑几趟，但连续考试很耗精力，挂一科要另交 80 元补考，还要等下一次排考。你看着日历，决定这次约几科。',
    choices: [
      { t: '约 1 科，稳扎稳打', licenseBatch: 1, e: { body: -1, skill: 1, anxiety: 1 }, note: '你只约了一科，把剩下的时间留给假期本身。' },
      { t: '约 2 科，集中突击', licenseBatch: 2, e: { body: -2, study: 1, skill: 1, anxiety: 2 }, note: '你约了两科，连续几天的训练排得满满当当。' },
      { t: '约 3 科，暑假冲进度', licenseBatch: 3, e: { body: -4, study: 2, skill: 2, anxiety: 3 }, note: '你一口气约了三科，教练都多看了你一眼。' },
      { t: '约 4 科，争取拿证', licenseBatch: 4, e: { body: -6, mind: -1, anxiety: 4, study: 3, skill: 2 }, note: '你决定四科一起约：这个假期要么拿证，要么脱层皮。' },
      { t: '这个假期先不练，歇一歇', licenseBatch: 0, e: { body: 2, mind: 2, anxiety: 1 }, f: 'license_delay', note: '你把题库 APP 往后挪了一页，决定先休息。假期过半，教练在群里问「还来不来」，你回了句「下个假期」。' }
    ]
  },
  {
    id: 'm_grad_ticket_draw', mechanic: true, stage: [8, 10], month: [3], weight: 30,
    tags: ['monthly', 'social', 'calendar', 'graduation'], random: false,
    title: '毕业典礼门票',
    text: '学院通知：毕业典礼在体育馆举行，场地座位有限，毕业生按学号抽签入场。班群里立刻热闹起来：有人已经开始求锦鲤，有人说「抽不上就在宿舍看直播，还不用晒太阳」，还有人打听能不能把名额转给爸妈。抽签通道今晚关闭。',
    choices: [
      { t: '实名抽签，等结果', gradDraw: 'join', e: { social: 2, mind: 1, anxiety: 1 }, f: 'grad_draw_join', note: '你把学号填进抽签系统，页面显示：等待公示。' },
      { t: '不抽了，到时候看直播', gradDraw: 'skip', e: { mind: 2, social: -1 }, f: 'grad_draw_skip', note: '你决定不凑这个热闹。宿舍的空调、外卖和直播，听起来也很毕业季。只是室友抽中后，兴奋地试了一晚上学士服。' }
    ]
  },
  {
    id: 'm_grad_ticket_follow', mechanic: true, stage: [8, 10], month: [4], weight: 30,
    tags: ['monthly', 'social', 'calendar', 'graduation'], random: false,
    title: '毕业典礼·结果',
    text: '毕业典礼在下周。抽签结果已经公示，班级群里有人欢喜有人叹气。你看着手机里的结果，开始盘算典礼那天怎么安排。',
    choices: [
      { t: '自己穿上学士服，去现场参加典礼', gradFollow: 'attend', e: { mind: 4, social: 2, body: -1 }, note: '你决定亲自去现场。' },
      { t: '把名额送给爸妈 / 朋友，让他们来看看', gradFollow: 'gift', e: { social: 3, mind: 2, experience: -1 }, note: '你决定把这个名额留给重要的人。典礼那天，你在场外帮他们拍照，隔着体育馆的门听里面唱校歌。' },
      { t: '把名额转给同学，收一点感谢费', gradFollow: 'sell', e: { mind: 1, experience: 1, anxiety: 1 }, money: 300, note: '你把名额转了出去。' },
      { t: '找同学求一张多余的票 / 买一张', gradFollow: 'buy', e: { mind: 2, experience: 2, anxiety: 2 }, money: -350, needMoney: 350, note: '你决定想办法进场。' },
      { t: '问问有没有同学能带我进场', gradFollow: 'friend', e: { social: 3, mind: 2, experience: 1, anxiety: 1 }, note: '你决定找朋友碰碰运气。' },
      { t: '不去现场了，在宿舍看直播', gradFollow: 'live', e: { mind: 2, body: 1, social: -1 }, note: '你决定在宿舍看直播。镜头扫过观众席时，你在屏幕里找熟悉的脸，没找到自己。' }
    ]
  },
  {
    id: 'm_kaoyan_score', mechanic: true, stage: [7, 9], month: [5], weight: 30,
    tags: ['vacation', 'study', 'exam', 'kaoyan'], random: false,
    title: '考研出分',
    text: '研招网今天出分。你昨晚没怎么睡好，手机屏幕亮了又暗。群里的消息已经从「几点出」变成了「出了出了」，有人在晒分，有人在问调剂。分数线还要过一阵才公布，但你自己心里大概有数。',
    choices: [
      { t: '一个人关上门，自己查', kaoyanReveal: 'calm', e: { study: 1, mind: 2, anxiety: 2 }, note: '你关上门，深呼吸，输入了准考证号。' },
      { t: '拉上室友一起查，有人壮胆', kaoyanReveal: 'roommate', e: { social: 2, mind: 1, anxiety: 1 }, note: '室友搬了个凳子坐过来，比你还紧张。页面加载出来时，他先看见了总分，倒吸一口气。' },
      { t: '先给家里打电话，再一起查', kaoyanReveal: 'family', e: { mind: 1, experience: 1, anxiety: 1 }, family: 3, note: '你拨通了家里的电话，听见妈妈在那头说：「不管多少，先吃饭。」' }
    ]
  },
  {
    id: 'm_kaoyan_retest', mechanic: true, stage: [8, 10], month: [1], weight: 30,
    tags: ['monthly', 'study', 'exam', 'kaoyan'], random: false,
    title: '考研复试',
    text: '初试成绩过线了，复试通知发到了邮箱。复试占比不低，英语口语、专业课问答、综合素质，每一项都可能翻盘。有人天天泡在实验室，有人给导师发了七封邮件，还有人把复试书翻了三遍。',
    choices: [
      { t: '给导师发邮件，争取印象分', kaoyanRetest: 'mentor', e: { social: 2, study: 2, anxiety: 1 }, note: '你改了五遍邮件，点下发送的那一刻手心全是汗。' },
      { t: '按复试大纲刷题，稳扎稳打', kaoyanRetest: 'drill', e: { study: 3, body: -2, anxiety: 1 }, note: '你把专业课和英语口语拆成每天的任务，按表推进。' },
      { t: '找同学模拟面试，练表达', kaoyanRetest: 'mock', e: { skill: 2, mind: 2, study: 1, body: -1 }, note: '你们互相扮演考官，把最难回答的问题过了好几遍。' }
    ]
  },
  {
    id: 'm_kaoyan_adjust', mechanic: true, stage: [8, 10], month: [2], weight: 30,
    tags: ['monthly', 'study', 'future', 'kaoyan'], random: false,
    title: '调剂与春招',
    text: '复试结果出来后，有人上岸，有人落榜。调剂系统开着，B 区院校、冷门方向、非全日制都在招人；春招的宣讲会也挤满了人。你坐在宿舍桌前，颐和园路没有海，青岛的海却在窗外。你得为接下来的一年做个决定。',
    choices: [
      { t: '积极填调剂系统，有书读就行', kaoyanAdjust: 'adjust', e: { experience: 2, anxiety: 2, mind: -1 }, note: '你打开调剂系统，开始一所一所地填志愿。' },
      { t: '转春招，先找份工作', kaoyanAdjust: 'spring', e: { skill: 2, social: 2, mind: 1, study: -2 }, note: '你把考研资料收进箱子，重新打开招聘网站。' },
      { t: '二战，再给自己一年', kaoyanAdjust: 'second', e: { study: 3, mind: -2, anxiety: 3 }, note: '你把书重新摊开，在日历上圈下了下一年的初试日期。' }
    ]
  },
  {
    id: 'm_baoyan_result', mechanic: true, stage: [7], month: [1, 2], weight: 30,
    tags: ['monthly', 'study', 'research', 'baoyan'], random: false,
    title: '推免名单公示',
    text: '九月，学院公示了推免资格名单和综合成绩排名。保研看的不只是绩点：综测、科研、竞赛、学生工作、有无挂科，都算在里面。有人从大一开始就在攒这些，也有人到大三才发现差了一截。你站在公告栏前，从后往前找自己的名字。',
    choices: [
      { t: '冲外校 / 中科院，夏令营已经投了', baoyanTarget: 'out', e: { study: 1, social: 2, mind: 1, anxiety: 2 }, note: '你把目标写在了申请系统里。' },
      { t: '稳本校，跟熟悉的导师继续做', baoyanTarget: 'self', e: { study: 1, social: 1, mind: 2, anxiety: 1 }, note: '你决定把本校作为第一选择。' },
      { t: '争取直博本校，一条路走到底', baoyanTarget: 'phd_self', e: { study: 2, research: 2, anxiety: 1 }, note: '你向导师表达了直博的意愿。' }
    ]
  },
  {
    id: 'm_baoyan_fallback', mechanic: true, stage: [7], month: [3], weight: 30,
    tags: ['monthly', 'study', 'future'], random: false,
    title: '推免之后',
    text: '推免名单里没有你。保研群里一片恭喜，你却盯着「差 0.3 分」那行字看了很久。大四上已经过去一半，考研报名刚刚截止，秋招还在进行，辅导员说：「现在决定还来得及。」',
    choices: [
      { t: '临时转考研，拼这最后两个月', baoyanFallback: 'kaoyan', e: { study: 2, mind: -2, anxiety: 3 }, note: '你买了政治和英语真题，把倒计时贴在了床头。' },
      { t: '转秋招，简历还来得及改', baoyanFallback: 'job', e: { skill: 2, social: 1, mind: 1, study: -2 }, note: '你把简历里的绩点往前挪了一行，开始海投。' },
      { t: '不折腾了，先准备毕业', baoyanFallback: 'ordinary', e: { mind: 2, experience: 1, anxiety: 1 }, note: '你接受了这个结果，把重心放回了课程和毕业设计。只是半夜醒来，还是会想起「差 0.3 分」那行字。' }
    ]
  },
  {
    id: 'm_civil_exam', mechanic: true, stage: [8, 10], month: [1], weight: 30,
    tags: ['monthly', 'study', 'social', 'future'], random: false,
    title: '省考笔试',
    text: '省考笔试在三月。青岛的岗位竞争比高得吓人，老家的岗位则安稳很多。父母说「回来考个编制挺好」，朋友说「青岛多好啊，周末还能看海」。你看着报名系统里还没提交的确认键，得选一个。',
    choices: [
      { t: '报青岛的岗位，冲一把', civilMode: 'qingdao', e: { study: 2, anxiety: 2 }, f: 'civil_qingdao_apply', note: '你报了青岛的岗位，行测和申论堆满了桌面。' },
      { t: '报老家的岗位，稳一点', civilMode: 'home', e: { study: 1, mind: 2, social: -1 }, f: 'civil_home_apply', note: '你选了老家的岗位，父母在电话里高兴了很久。' },
      { t: '不考了，去企业', civilMode: 'skip', e: { skill: 2, social: 1, anxiety: 1 }, f: 'civil_skip', note: '你把考公资料收起来，重新改了简历。' }
    ]
  }
]

/* ============================================================
   居家学期（2018 级大二下 / 2019 级大一下 · 2020 春）
   ============================================================ */
export const DETAIL_HOME_EVENTS = [
  {
    id: 'm_home_online', home: true, stage: [2, 4], month: [1], weight: 30,
    tags: ['home', 'covid', 'calendar', 'study', 'nostalgia'],
    title: '居家网课第一周',
    text: '开学不返校，课表原封不动地搬到了屏幕上。你家的餐桌成了课桌，背后的电视声、厨房声和楼下装修声轮流抢麦。老师在屏幕那头问「能听到吗」，聊天框里齐刷刷飘过「能」。',
    choices: [
      { t: '坐直身子，按课表认真听', e: { study: 2, mind: 1 }, money: -60, f: 'home_online_focus', note: '你把笔记工工整整抄在本子上，比在学校时还认真。' },
      { t: '开着会议挂机，回被窝补觉', e: { mind: 2, body: 3, study: -2 }, f: 'home_online_sleep', note: '你睡到自然醒，醒来时老师正在布置作业，群里全是「收到」。' },
      { t: '一边听课一边帮家里择菜', e: { body: 3, social: 2, study: -1 }, f: 'home_online_chore', note: '你戴着耳机择完一筐韭菜，妈妈说你比在学校时懂事多了。' }
    ]
  },
  {
    id: 'm_home_family', home: true, stage: [2, 4], month: [2], weight: 28,
    tags: ['home', 'covid', 'family', 'life'],
    title: '和爸妈朝夕相处',
    text: '自从上大学以后，你很久没有和爸妈连续待在一起这么久了。第一周还挺温馨，第三周开始，妈妈嫌你起床晚，爸爸嫌你开着门吹空调，你嫌他们看电视太大声。',
    choices: [
      { t: '主动洗碗，顺便陪他们看会儿电视', e: { social: 2, mind: 2, study: -1 }, f: 'home_family_dish', note: '你一边洗一边听妈妈讲楼下新开的超市，发现她其实只是想找人说说话。' },
      { t: '关上房门，戴上耳机，各过各的', e: { study: 2, mind: 1, social: -1 }, f: 'home_family_door', note: '你躲进房间写完作业，出来时桌上留着一盘切好的水果。' },
      { t: '和爸妈认真聊一次未来打算', e: { mind: 2, experience: 2 }, money: -45, f: 'home_family_talk', note: '爸爸没有替你做决定，只说「你想清楚就行，家里支持你」。' }
    ]
  },
  {
    id: 'm_home_sport', home: true, stage: [2, 4], month: [3], weight: 26,
    tags: ['home', 'covid', 'body', 'life'],
    title: '小区里的运动场',
    text: '在家待久了，身体先提出了抗议。小区楼下只有几台健身器材和一条绕花坛的路，你翻出高中时的运动鞋，发现鞋底已经有点开胶。',
    choices: [
      { t: '每天傍晚绕小区跑三圈', e: { body: 3, mind: 2, study: -1 }, f: 'home_sport_run', note: '你戴着口罩跑了几天，后来发现小区里跑步的人居然不少。' },
      { t: '跟着视频在客厅做操', e: { body: 3, mind: 2, study: -1 }, f: 'home_sport_video', note: '你跳了半小时，楼下邻居在业主群里问「谁家在装修」。' },
      { t: '帮家里大扫除，也算运动', e: { body: 3, social: 2, mind: -1 }, f: 'home_sport_clean', note: '你擦了所有窗户，妈妈检查完满意地说「今天太阳打西边出来了」。' }
    ]
  },
  {
    id: 'm_home_final', home: true, stage: [2, 4], month: [4], weight: 30,
    req: { notSemester: [[2019, 2]] },
    tags: ['home', 'covid', 'calendar', 'exam', 'nostalgia'],
    title: '线上期末',
    text: '期末改成线上。有人开卷，有人双机位，有人提前把重点贴在屏幕边上。老师反复强调「诚信考试」，群里却流传着各种「不会被发现」的办法。',
    choices: [
      { t: '按规矩考，会多少写多少', e: { study: 2, mind: 2 }, money: -45, f: 'home_final_honest', note: '你答得不算完美，但交卷时心里很踏实。' },
      { t: '把资料放在手边，赌没人看', e: { study: 1, anxiety: 4, experience: 2 }, f: 'home_final_risk', note: '你整场都在瞟屏幕边缘，考完手心全是汗。' },
      { t: '和同学开语音组队复习', e: { study: 2, social: 2 }, money: -45, f: 'home_final_group', note: '你们互相抽背，比一个人对着屏幕效率高多了。' }
    ]
  },
  {
    id: 'fl_home_wifi', home: true, flavor: true, stage: [2, 4], weight: 28,
    tags: ['flavor', 'home', 'covid', 'fun'],
    title: '家里的网又卡了',
    text: '老师讲到重点那一页，你的画面突然卡住，声音变成电音，然后提示「网络连接已断开」。你举着手机在客厅里找信号，像在找风水宝地。',
    choices: [{ t: '「学校能不能把网费打到我家来？」', e: { mind: 2, experience: 1, study: 1, social: -1 }, f: 'home_wifi', note: '你最后在阳台找到了满格信号，蹲着小板凳听完了那节课。' }]
  },
  {
    id: 'fl_home_meal', home: true, flavor: true, stage: [2, 4], weight: 28,
    tags: ['flavor', 'home', 'family', 'food'],
    title: '妈妈喊你吃饭',
    text: '十一点半，厨房传来切菜声。十二点整，妈妈在客厅喊：「吃饭了！再不出来菜凉了！」你摘下耳机，发现一上午只上了两节课，却好像上了很久。',
    choices: [{ t: '赶紧出来，把碗筷摆好', e: { body: 2, social: 2, mind: 2, study: -1 }, f: 'home_meal', note: '餐桌上有你最爱吃的菜，你吃了两碗饭。' }]
  },
  {
    id: 'fl_home_sun', home: true, flavor: true, stage: [2, 4], weight: 24,
    tags: ['flavor', 'home', 'mind', 'life'],
    title: '阳台上的太阳',
    text: '下午没课，你把椅子搬到阳台，晒着太阳背书。楼下的花开了，远处有人在遛狗，你忽然觉得这段不能出门的日子，也偷偷给了你一些很慢的时间。',
    choices: [{ t: '闭上眼睛，晒十分钟太阳', e: { mind: 3, body: 1, anxiety: -1, study: -1 }, f: 'home_sun', note: '你睁开眼睛，觉得心里的褶皱被晒平了一点。' }]
  }
]

/* ============================================================
   社交月：聚餐变体（每次社交月必出，不重样）
   ============================================================ */
export const DETAIL_PARTY_EVENTS = [
  {
    id: 'mech_party_bbq', party: true, stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], weight: 20,
    tags: ['monthly', 'social', 'party', 'money', 'food'],
    title: '宿舍群的大坑烧烤',
    text: '周五下午，宿舍群弹出一条消息：「大坑，去不去？」下面很快跟了七个「去」。有人已经翻出团购券，有人问能不能带家属，还有人 @ 你：「你上次不是说想试试那家烤五花？」你看了眼余额，又看了眼群里的接龙。',
    choices: [
      { t: '接龙，AA 吃个痛快', e: { social: 2, mind: 2, body: 1, study: -1 }, money: -90, f: 'party_bbq_all', note: '你们点了三盘肉、两盘韭菜和一箱汽水，吃到宿舍快关门。回程路上，有人还在讨论下一顿。' },
      { t: '只点两串坐坐，主要是聊天', e: { social: 2, mind: 2, body: -1 }, money: -25, f: 'party_bbq_light', note: '你坐在角落听大家聊实习和考研，偶尔插两句话。结账时，你那份刚好是一杯奶茶的钱。' },
      { t: '主动去隔壁桌打个招呼，认识新朋友', e: { social: 2, experience: 2, anxiety: 2, mind: -1 }, money: -60, f: 'party_bbq_new', note: '隔壁是自动化学院的几个人，你们从天气聊到专业，居然还挺投缘。回宿舍后你才发现，自己忘了加微信。' }
    ]
  },
  {
    id: 'mech_party_taidong', party: true, stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], weight: 20,
    tags: ['monthly', 'social', 'party', 'money', 'food'],
    title: '台东夜市小分队',
    text: '社交月，群里说去台东夜市。烤鱿鱼、野馄饨、臭豆腐、炸串，一条街从头吃到尾。人均不算贵，但一路吃下来，钱包还是肉眼可见地瘪了一点。',
    choices: [
      { t: '跟着大家吃完整条街', e: { social: 2, mind: 2, experience: 2, study: -1 }, money: -110, f: 'party_taidong_all', note: '你们从傍晚吃到路灯亮透，每个人手里都拎着没吃完的烤串。' },
      { t: '控制预算，只吃两样', e: { social: 2, mind: 2, body: 1 }, money: -45, f: 'party_taidong_light', note: '你选了一份野馄饨和一份烤冷面，站在路边吃得很满足。' },
      { t: '帮大家拍照，顺便练技术', e: { social: 2, mind: 2 }, money: -30, f: 'party_taidong_photo', note: '你拍了一组夜市照片，后来被朋友拿去当了朋友圈封面。' }
    ]
  },
  {
    id: 'mech_party_dorm_hotpot', party: true, stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], weight: 20,
    tags: ['monthly', 'social', 'party', 'money', 'dorm'],
    title: '宿舍小火锅',
    text: '外面的饭店要排队，宿舍群里有人提议：干脆在宿舍煮火锅。食材去门口超市买，电磁炉和小锅凑一凑，人均比外面便宜不少。只是香味可能有点张扬。',
    choices: [
      { t: '一起买菜、洗菜、涮肉', e: { social: 2, mind: 2 }, money: -45, f: 'party_hotpot_share', note: '六个人围着两口小锅，菜刚熟就没影了。你们笑得很开心。' },
      { t: '负责去买菜，做后勤', e: { social: 2, mind: 2, body: -1 }, money: -30, f: 'party_hotpot_buy', note: '你骑共享单车去超市搬了一袋菜回来，室友说你是后勤部长。' },
      { t: '担心查寝，提议还是去食堂三楼', e: { social: 2, study: -1, mind: 2 }, money: -35, f: 'party_hotpot_canteen', note: '你们端着餐盘在食堂三楼拼了一张长桌，味道一般，但聊到了很晚。' }
    ]
  },
  {
    id: 'mech_party_coffee', party: true, stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], weight: 20,
    tags: ['monthly', 'social', 'party', 'money', 'study'],
    title: '咖啡馆小组局',
    text: '社交月，这次大家约在学校旁边的咖啡馆讨论课程项目。有人带了电脑，有人带了桌游，还有人拍着胸脯说「今天我请」。你算了算一杯咖啡的价格，心里在想这算是社交还是学习。',
    choices: [
      { t: '点一杯拿铁，认真讨论项目', e: { study: 2, social: 2 }, money: -35, f: 'party_cafe_study', note: '你们把项目分工写在了餐巾纸上，居然真的讨论出了结果。' },
      { t: '点最便宜的美式，主要是来聊天', e: { social: 2, mind: 2 }, money: -18, f: 'party_cafe_chat', note: '你听大家聊了一下午的八卦和实习，咖啡续了两杯热水。' },
      { t: '抢着把单买了，刷一波好感', e: { social: 2, experience: 1, mind: -1 }, money: -120, f: 'party_cafe_treat', note: '室友们欢呼着说下次一定请你，至于下次是什么时候，没人知道。' }
    ]
  },
  {
    id: 'mech_party_karaoke', party: true, stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], weight: 20,
    tags: ['monthly', 'social', 'party', 'money'],
    title: 'KTV 通宵局',
    text: '社交月的保留节目：KTV。群里说订个小包，唱到凌晨。有人已经点好了歌单，从周杰伦排到五月天，还有人撺掇你也上去唱一首。',
    choices: [
      { t: '上去唱一首拿手的，把气氛炒热', e: { social: 2, mind: 2, experience: 1, body: -2 }, money: -70, f: 'party_ktv_sing', note: '你唱到副歌时全屋子都跟着吼，麦克风差点被抢走。' },
      { t: '坐在角落帮大家点歌、切果盘', e: { social: 2, mind: 2 }, money: -50, f: 'party_ktv_dj', note: '你成了今晚的 DJ，每个人想唱什么第一个都来问你。' },
      { t: '待一会儿就提前回宿舍睡觉', e: { social: 1, body: 2 }, money: -40, f: 'party_ktv_early', note: '你提前撤了，回宿舍洗完澡躺下时，还能听见自己耳朵里的回声。' }
    ]
  },
  {
    id: 'mech_party_seaside', party: true, stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], weight: 20,
    tags: ['monthly', 'social', 'party', 'money', 'tourism'],
    title: '海边野餐',
    text: '社交月，大家说别老在食堂和饭店转，去海边野餐吧。有人带野餐垫，有人带零食，你被分配去超市买水果和饮料。海风很大，塑料袋得抓稳。',
    choices: [
      { t: '认真采购，买了水果和饮料', e: { social: 2, mind: 2, body: 1 }, money: -55, f: 'party_sea_buy', note: '你拎着两大袋东西走到海边，大家像迎接英雄一样把你围住。' },
      { t: '把任务交给别人，自己带个音箱', e: { social: 2, mind: 2 }, money: -20, f: 'party_sea_music', note: '你带的蓝牙音箱成了全场焦点，从民谣放到了 disco。' },
      { t: '捡了一下午贝壳，顺便聊人生', e: { social: 2, mind: 2, study: -1, experience: 1 }, money: -25, f: 'party_sea_talk', note: '你们坐在防波堤上，从毕业去向聊到高中暗恋的人，潮水涨了又退。' }
    ]
  }
]

/* ============================================================
   社交月联动：刮刮乐变体（每次社交月必出，不重样）
   ============================================================ */
export const DETAIL_LOTTERY_EVENTS = [
  {
    id: 'mech_lottery_10', lotteryEvent: true, stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], weight: 20,
    tags: ['monthly', 'money', 'social', 'life', 'lottery'],
    title: '聚餐后的刮刮乐',
    text: '聚餐散场，路过楼下彩票店。室友举着刚刮开的纸片喊：「中了二十！走走走，再买一张。」店里挂着一排红红绿绿的刮刮乐，老板笑着说：「学生啊，娱乐为主，别上头。」',
    choices: [
      { t: '不买，站旁边看他们刮', e: { mind: 2, social: 1 }, money: -30, f: 'lottery_watch_1', note: '你算了算概率，决定把剩下的钱留着明天吃早饭。' },
      { t: '来一张 10 块的，图个乐', e: { mind: 1, experience: 1, social: 1 }, money: -10, lottery: 10, f: 'lottery_10_1', note: '你刮开第一张，手指停在最后一个数字上。' },
      { t: '来两张 10 块的，手气不能输', e: { mind: 1, experience: 2, social: 1 }, money: -20, lottery: 20, f: 'lottery_10_2', note: '你挑了张印着「好运十倍」的，老板说这张卖得最好。' }
    ]
  },
  {
    id: 'mech_lottery_20', lotteryEvent: true, stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], weight: 20,
    tags: ['monthly', 'money', 'social', 'life', 'lottery'],
    title: '彩票店的手气',
    text: '聚餐结束得早，大家拐进彩票店吹空调。有人刮中了 50 块，当场被起哄请客；有人连刮五张只回了 10 块本。老板递给你一张 20 元的，说：「这张编号不错。」',
    choices: [
      { t: '不买，只当围观群众', e: { mind: 2, study: 1 }, money: -45, f: 'lottery_watch_2', note: '你站在旁边看别人花钱买心跳，觉得自己赚了。' },
      { t: '来一张 20 块的', e: { mind: 1, experience: 2, social: 1 }, money: -20, lottery: 20, f: 'lottery_20_1', note: '你接过那张编号不错的，沿着边缘慢慢刮开涂层。' },
      { t: '来一张 50 块的，搏一把', e: { mind: 2, anxiety: 2, experience: 1 }, money: -50, lottery: 50, f: 'lottery_20_50', note: '你扫码付了五十，室友吹了声口哨。' }
    ]
  },
  {
    id: 'mech_lottery_50', lotteryEvent: true, stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], weight: 20,
    tags: ['monthly', 'money', 'social', 'life', 'lottery'],
    title: '刮刮乐上头夜',
    text: '聚餐完有人在群里提议去买刮刮乐。今晚大家手气好像不错，已经有人中了 100。彩票店门口，你看着柜台里那排 50 元面值的，有点心动。',
    choices: [
      { t: '只看不买，理性围观', e: { mind: 2, social: 1 }, money: -45, f: 'lottery_watch_3', note: '你提醒室友见好就收，结果被他反驳「财运正旺」。' },
      { t: '来一张 20 块的试试水', e: { mind: 1, experience: 1, social: 1 }, money: -20, lottery: 20, f: 'lottery_50_20', note: '你拿了一张 20 元的，刮得很慢。' },
      { t: '来一张 50 块的', e: { mind: 2, anxiety: 2, experience: 2 }, money: -50, lottery: 50, f: 'lottery_50_1', note: '你付了钱，把纸片转到背面，才敢开始刮。' }
    ]
  },
  {
    id: 'mech_lottery_5', lotteryEvent: true, stage: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], weight: 20,
    tags: ['monthly', 'money', 'social', 'life', 'lottery'],
    title: '五块钱的快乐',
    text: '聚餐回来路过彩票店，室友说：「来张五块的呗，买不了吃亏。」你摸了摸口袋里的零钱，觉得今晚的快乐额度好像还够。',
    choices: [
      { t: '不买，回宿舍早点睡', e: { body: 3, mind: 1 }, money: -60, f: 'lottery_watch_4', note: '你摆摆手先回了宿舍，洗漱完躺在床上，觉得也挺好。' },
      { t: '来一张 10 块的', e: { mind: 1, social: 1, experience: 1 }, money: -10, lottery: 10, f: 'lottery_5_10', note: '你挑了一张图案最顺眼的，站在门口就刮了起来。' },
      { t: '来一张 20 块的，凑个整', e: { mind: 1, experience: 2, social: 1 }, money: -20, lottery: 20, f: 'lottery_5_20', note: '老板说 20 的中奖率高一点，你也不知道是不是真的。' }
    ]
  }
]

