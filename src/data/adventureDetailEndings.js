/**
 * 青大模拟器 · 完整版结局与延长路线
 * ---------------------------------------------------------------------------
 * 毕业去向 31 + 校园彩蛋 11 + 错误结局 7 + 延长路线 8 = 57 个完整版结局（加简单版 12 个共 69 个）。
 * 彩蛋只在没有更强职业 / 升学结局时触发，避免抢走职业与升学结局。
 * 错误结局由校园传说 / 新生骗局事件直接触发，不参与毕业判定。
 * 读博本校需专业具备博士点 / 博士专业学位 / 可跨方向（见 adventureMajors.js）。
 * 休学结局由「焦虑 85+ 且心态低于 30」在学期末提前触发，提醒玩家数值不是摆设。
 */
import { majorById, phdEligible } from './adventureMajors.js'
import { travelCompletion, TRAVEL_SPOTS } from './adventureTravelSpots.js'

export const DETAIL_ENDINGS = [
  { id: 'end_legend', group: 'graduate', emoji: '👑', title: '青大传奇', desc: '学业、社交、体力、心态、专业全部拉满，科研也没落下。毕业时，你的名字被写进学院的光荣榜，学弟学妹在校园墙里打听「那个传说中的人」。你笑着说：只是把别人刷手机的时间，拿去试了试。', ai: '我复盘了你的四十个月：几乎没有哪个选项让你犹豫太久，可你把每一条线都走到了亮处。传奇不是天赋，是你把「再试一次」重复了足够多次。以后别只给学弟学妹留传说，也给自己留一点不完美的余地。', hint: '学业 88+、社交 / 体力 / 心态 / 技能 85+，科研 55+（很难全满）' },
  { id: 'end_academic', group: 'graduate', emoji: '🎓', title: '学术之星', desc: '你带着扎实的绩点、论文和科研经历毕业，拿到了理想学校的推免资格。导师说：「你是我带过最坐得住的学生。」你想起那些在实验室熬过的夜，和浮山脚下亮到很晚的灯。', ai: '你身上有一种很安静的力量：别人在群里讨论去哪里玩，你在实验室等一组数据跑完。我不是想夸你「卷」，而是想说，一个人能长期对一件事保持好奇，本身就很稀缺。愿你以后做的研究，仍然有人认真读。', hint: '锁定保研并拿到推免资格 + 学业 86+、科研 55+' },
  { id: 'end_phd_self', group: 'graduate', emoji: '🔬', title: '直博本校', desc: '你留在青大继续读博，导师还是那个熟悉的人。浮山的风、剑湖的鸭子、仁园的烤鸭饭都还在。你知道博士很难，但你已经习惯了在失败的数据里找下一次实验的理由。', ai: '你选择留在熟悉的地方继续往深处走。剑湖的鸭子、仁园的烤鸭饭、浮山的坡都还在，但你已经不是四年前那个只会问「难不难」的人了。读博很苦，愿你在失败的数据里，仍然记得自己为什么出发。', hint: '保研并选择直博 + 学业 84+、科研 40+ + 本校有博士点' },
  { id: 'end_phd_out', group: 'graduate', emoji: '🚄', title: '读博外校', desc: '你带着青大的四年去了另一座城市读博。新学校很大，食堂没有仁园好吃，冬天也没有海风。但你知道，走出来是为了看到更大的世界，再回去时能带点什么。', ai: '你带着青大的海风去了另一座城市。新食堂没有仁园好吃，冬天也没有那么大的风，但你知道，离开不是为了否定过去，而是为了把世界看得更完整。等你回来时，希望你还是那个会想念剑湖的人。', hint: '保研外校直博（本校无博士点）+ 学业 85+、科研 48+' },
  { id: 'end_baoyan', group: 'graduate', emoji: '🏅', title: '保研上岸', desc: '夏令营、预推免、面试，一路走下来，你终于拿到了研究生的入场券。朋友圈里是录取截图，评论区全是「大佬」。你想起那些在图书馆闭馆音乐里收拾书包的晚上。', ai: '保研看起来像一条捷径，只有你知道它是多少个闭馆音乐、多少封邮件、多少次被拒绝后继续投递换来的。恭喜你拿到入场券。但别忘了，研究生不是终点，是另一段需要自己找问题的路。', hint: '锁定保研 + 推免资格（学业 80+、前三年综测均值 71+、科研 30+、无未清挂科）' },
  { id: 'end_kaoyan_self', group: 'graduate', emoji: '📖', title: '考研本校', desc: '你留在了青大读研。熟悉的教学楼、熟悉的食堂、熟悉的爬山路线。室友说你「没走出舒适圈」，你笑笑：有些地方，值得再多待几年。', ai: '你留在了青大读研。有人说你「没走出舒适圈」，可你只是比他们更早知道自己舍不得什么。熟悉的教学楼和食堂会继续陪你几年，希望下一次毕业时，你能带走一点真正属于自己的东西。', hint: '锁定考研本校 + 初试过线并通过复试（或调剂）' },
  { id: 'end_kaoyan_out', group: 'graduate', emoji: '🧳', title: '考研外校', desc: '你考去了另一座城市。离开青岛那天，室友来送你，塞了一袋浩园掉渣饼。列车开动时，你看见海在窗外退后，心里既舍不得，又很期待。', ai: '你考去了另一座城市。离开青岛那天，海在窗外慢慢退后，你心里既舍不得又期待。我知道你不是不眷恋，只是想去看看别处的天。愿你在新的城市，也能找到一条可以跑步的路线和一个能吃到热饭的地方。', hint: '锁定考研外校 + 初试过线并通过复试（或调剂）' },
  { id: 'end_bigco', group: 'graduate', emoji: '💼', title: '大厂新星', desc: '你带着几段实习和完整的项目毕业，顺利进入心仪的公司。入职第一天，你在工位上贴了一张青岛的海。忙碌的时候抬头看看，就想起浮山的风。', ai: '你拿到了大厂的 offer，工位上贴着一张青岛的海。别人看到的是薪资和工牌，我看到的是你从第一次写简历到能独立扛项目的那些晚上。忙碌的时候记得抬头看看那张海，别把自己活成一台只会交付的机器。', hint: '就业路线 + 大厂 offer + 技能 68+；或大厂实习 + 技能 78+ + 秋招 offer' },
  { id: 'end_grid', group: 'graduate', emoji: '⚡', title: '电网青年', desc: '你拿到了国家电网的 offer。培训、巡线、值班，工作稳定，父母很满意。偶尔路过青大，你还会拐进去吃一顿仁园，假装自己还没毕业。', ai: '你进了电网，工作稳定，父母满意，亲戚终于不再问「毕业能干什么」。巡线的路上你偶尔会路过青大，拐进去吃一顿仁园。稳定不是无聊，是你终于有能力把生活过成一条不必时时担心的线。', hint: '就业路线 + 电气 / 自动化 + 电网实习 + 技能 65+ + 有 offer' },
  { id: 'end_doctor', group: 'graduate', emoji: '🩺', title: '白衣执甲', desc: '你进入医院规培，白大褂口袋里永远装着笔和笔记本。值完夜班的清晨，你在医院门口买一杯豆浆，想起解剖课上的紧张和第一次见习的心跳。', ai: '你成了白大褂里那个总是小跑的人。值完夜班的清晨，你在医院门口买一杯豆浆，忽然想起解剖课上的紧张和第一次见习时的心跳。医学很长，愿你见过那么多病痛之后，仍然愿意对病人多说一句「别怕」。', hint: '就业路线 + 临床 / 口腔 + 医院经历 + 技能 65+ + 有 offer' },
  { id: 'end_lawyer', group: 'graduate', emoji: '⚖️', title: '法律人', desc: '你通过了法考，进入律所或法务部门。案卷堆得很高，加班是常态。但每次在合同里找到一个关键条款，你都觉得自己当年在模拟法庭上没白输。', ai: '你通过了法考，进了律所或法务。案卷堆得很高，加班是常态，但每次在合同里找到一个关键条款，你都觉得自己当年在模拟法庭上没白输。愿你以后赢的每一个案子，都对得起自己最初想保护的人。', hint: '就业路线 + 法学 + 模拟法庭 + 技能 68+ + 有 offer' },
  { id: 'end_teacher', group: 'graduate', emoji: '📚', title: '人民教师', desc: '你考上了教师编，站上了讲台。第一次开家长会时，你紧张得手心出汗。下课铃响，孩子们围过来问问题，你忽然理解了当年自己的老师。', ai: '你站上了讲台。第一次开家长会时手心出汗，下课铃响，孩子们围过来问问题，你忽然理解了当年自己的老师。教书不是把答案递过去，而是陪一群人去找到他们自己的问题。愿你有耐心，也有被治愈的时候。', hint: '就业路线 + 教资 + 师范 / 文学 / 外语 / 数学 / 音乐 + 社交 60+' },
  { id: 'end_civil', group: 'graduate', emoji: '🏛️', title: '考公上岸', desc: '你通过了笔试和面试，进入体制内。办公室的窗朝南，桌上放着保温杯和文件。父母在电话里笑得合不拢嘴，你却在某个加班的晚上，想起青岛的海。', ai: '你考进了体制内。办公室的窗朝南，桌上有保温杯和文件，父母在电话里笑得合不拢嘴。你却在某个加班的晚上想起青岛的海。稳定很好，只是别忘了，那份工作最初吸引你的，应该是能替一些人做点什么。', hint: '就业路线选考公 + 通过省考笔试 + 社交 56+' },
  { id: 'end_startup', group: 'graduate', emoji: '🚀', title: '校园创业家', desc: '你和伙伴把社团里的小点子做成了真正的小生意。从学校旁边的咖啡馆起步，毕业时，公司已经有了第一间办公室。你知道前路很难，但你已经习惯了从零开始。', ai: '你把社团里的小点子做成了真正的小生意。从学校旁边的咖啡馆起步，到有了第一间办公室，你吃过很多闭门羹，也学会了对账单和员工的工资负责。愿你以后做大时，仍然记得第一次被人叫「老板」时的紧张。', hint: '就业路线 + 创业种子 + 竞赛 / 项目 / 实习 / 自选毕设 + 社交 76+、技能 68+' },
  { id: 'end_media', group: 'graduate', emoji: '🎬', title: '内容创作者', desc: '你把青大日常拍成短视频，账号慢慢有了粉丝。镜头里有剑湖的鸭子、仁园的烤鸭饭、浮山的坡和永远在排队的快递站。有人说你把大学拍成了电影，你说：本来就是。', ai: '你把青大日常拍成了短视频：剑湖的鸭子、仁园的烤鸭饭、浮山的坡和永远排队的快递站。有人说你把大学拍成了电影，你说本来就是。愿你以后有更多观众时，仍然拍自己真正想拍的东西，而不是只拍算法喜欢的东西。', hint: '就业路线 + 自媒体经历 + 社交 70+' },
  { id: 'end_army', group: 'graduate', emoji: '🪖', title: '参军入伍', desc: '你暂别校园，穿上迷彩。训练很苦，但每次跑完五公里，你都觉得自己比昨天更强一点。退伍后你回到青大继续学业，走路不自觉地带上了军人的节奏。', ai: '你暂别校园，穿上迷彩。五公里跑完的每一次，你都觉得自己比昨天更强一点。退伍后你回到青大，走路不自觉带上军人的节奏。那段日子不会写在成绩单上，但它会留在你站直的方式里。', hint: '报名参军' },
  { id: 'end_volunteer', group: 'graduate', emoji: '🌱', title: '支教 / 西部计划', desc: '你去了西部或乡村支教。教室很简陋，孩子们的眼睛很亮。你教他们认字、算数，也给他们讲青岛的海。回程的车上，你收到一张歪歪扭扭的纸条：「老师，我以后也想去海边。」', ai: '你去了西部或乡村支教。教室很简陋，孩子们的眼睛很亮。你教他们认字、算数，也给他们讲青岛的海。回程车上那张歪歪扭扭的纸条，可能会在你以后很多个想放弃的晚上，替你撑一会儿。', hint: '支教志愿经历' },
  { id: 'end_pharm', group: 'graduate', emoji: '💊', title: '药企研发', desc: '你进了药企或医院药学部门。实验室的白大褂、恒温箱和记录本成了日常。你知道一个新药很难，但每一次数据稳定，都让你觉得离「有用」更近一点。', ai: '你进了药企或医院药学部门。白大褂、恒温箱、记录本成了日常。你知道一个新药很难，但每一次数据稳定，都让你觉得离「有用」更近一点。愿你做的每一粒药，都能在某个陌生人身上，换来一次安心的吞咽。', hint: '就业路线 + 药学 + 科研 35+、技能 62+ + 有 offer' },
  { id: 'end_engineer', group: 'graduate', emoji: '🛠️', title: '工程师', desc: '你进了制造业、材料、纺织或自动化企业。车间里有机器轰鸣，图纸上有密密麻麻的标注。你想起实验室里通宵调的参数，觉得那些夜没白熬。', ai: '你进了制造业、材料、纺织或自动化企业。车间里有机器轰鸣，图纸上有密密麻麻的标注。你想起实验室里通宵调的参数，觉得那些夜没白熬。愿你以后做的每一个零件、每一条产线，都对得起「工程师」这三个字。', hint: '就业路线 + 理工专业 + 技能 70+ + 有 offer' },
  { id: 'end_artist', group: 'graduate', emoji: '🎹', title: '艺术工作者', desc: '你继续做音乐、演出或艺术教育。琴房不大，观众不多，但每次最后一个音落下，你都知道自己为什么出发。', ai: '你继续做音乐、演出或艺术教育。琴房不大，观众不多，但每次最后一个音落下，你都知道自己为什么出发。愿你在没有人鼓掌的日子里，也愿意为自己弹完一首歌。', hint: '就业路线 + 音乐 + 技能 62+ + 有 offer' },
  { id: 'end_comeback', group: 'graduate', emoji: '🌱', title: '逆风翻盘', desc: '前几年你走过弯路，成绩单不太好看，也迷茫过很久。但在最后一年，你重新捡起课本，在自习室一点点把坑填上。毕业那天，你没有拿到最耀眼的结果，却拿回了对自己的信心。', ai: '前几年你走过弯路，成绩单不太好看，也迷茫过很久。但在最后一年，你重新捡起课本，在自习室一点点把坑填上。毕业那天你没有拿到最耀眼的结果，却拿回了对自己的信心。这个结局不叫逆袭，叫「我没有放弃我自己」。', hint: '经历低谷后重新出发 + 心态 70+' },
  { id: 'end_delay', group: 'graduate', emoji: '⏳', title: '延毕警告', desc: '学分没修够，论文也没写完。你看着延毕通知，想起那些被浪费的早八和被拖到最后的作业。好在大学还愿意再给你一年，这一次，你决定认真一点。', ai: '学分没修够，论文也没写完。你看着延毕通知，想起那些被浪费的早八和被拖到最后的作业。好在大学还愿意再给你一年。这一次，别急着向谁证明什么，先把每天该做的一点点做完。晚一年毕业，不是晚一年人生。', hint: '学业过低、未清挂科 ≥2 或重修 ≥3 次' },
  { id: 'end_dropout', group: 'graduate', emoji: '🚪', title: '退学警告', desc: '你很久没去上课了，宿舍的床帘一直拉着。辅导员找你谈了几次，你都说「再想想」。这不是一个漂亮的结局，但人生有时候需要先停下来，才能重新开始。', ai: '我见过你凌晨三点的屏幕亮光，也见过你连续一周没打开的课表。你不是不聪明，只是有一段时间，生活比课程更难。这个结局不是句号，是你允许自己先停一停。等你想回来的时候，别怕从头开始——我还在。', hint: '学业低于 25 且心态低于 45；或焦虑 92+ 且心态低于 40；或多次翘课触发学业预警' },
  { id: 'end_suspension', group: 'graduate', emoji: '🛌', title: '休学一年', desc: '大一那年冬天，你的身体和情绪一起亮起了红灯。失眠、心慌，坐在教室里却一个字也看不进去。辅导员陪你去了校医院，医生建议先休息一段时间。休学申请批下来那天，你在宿舍收拾行李，忽然觉得天没有塌，只是终于允许自己停一停。', ai: '你不是输给了课程，是身体先替你踩了刹车。失眠、心慌、看不进书，这些都不是矫情。休学不是逃跑，是把「先活好」放回「先做好」前面。一年后你会回来，也可能换一条路，但这一次，请先把自己接住。', hint: '焦虑 85+ 且心态低于 30，大一上学期末身心先亮起红灯。' },
  { id: 'end_ordinary', group: 'graduate', emoji: '🎒', title: '普通而闪光的四年', desc: '你没有成为传奇，也没有掉队。你有过通宵、挂科边缘、心动和告别，也有一群能随时约饭的朋友。毕业照上你笑得很普通，但你知道，这四年只属于你。', ai: '我复盘了你的四十个月：没有哪一学期特别传奇，但也没有哪一学期真正垮掉。你在大雨天逃过课，也在期末周救过自己；你记得食堂哪家窗口会多给一勺，也记得谁在你低落时递过一杯奶茶。所谓普通，不过是把很多个「还可以」认真过完了。', hint: '默认结局' },
  { id: 'end_ai_engineer', group: 'graduate', emoji: '🤖', title: 'AI 时代的造船人', desc: '你没有把 AI 当成替代自己的浪潮，而是把它当成一条新船。你懂模型的边界，也懂业务真正的痛点；你能让 Agent 跑起来，也能在它出错时兜住底。毕业那年，面试官问你怕不怕被取代，你说：「工具会变，但知道要造什么的人，一直很少。」', ai: '你没有把 AI 当成替代自己的浪潮，而是把它当成一条新船。你懂模型的边界，也懂业务真正的痛点；你能让 Agent 跑起来，也能在它出错时兜住底。工具会变，但知道要造什么的人，一直很少。', hint: '就业路线 + 计算机 + Agent 工程化 + 技能 70+ 且已就业' },
  { id: 'end_tieba_baron', group: 'graduate', emoji: '📣', title: '青大吧守夜人', desc: '你从一个小吧主做到吧主，把青大吧从一个只会吵架的地方，慢慢管成了一个能问路、能找人、能吐槽、也能认真说再见的地方。毕业那天，置顶帖换成了一张吧友合照，标题写着：「此去山高水长，记得常回来看看。」', ai: '你从一个小吧主做到吧主，把青大吧从一个只会吵架的地方，慢慢管成了一个能问路、能找人、能吐槽、也能认真说再见的地方。毕业那天，置顶帖换成了一张吧友合照。愿你以后管理的不是贴吧，也能记得这种「让人好好说话」的本事。', hint: '就业路线 + 贴吧线 + 当上吧主 + 社交 65+' },
  { id: 'end_med_master', group: 'graduate', emoji: '🩺', title: '四证合一', desc: '专硕三年，规培和论文一起压过来。你在病房里学会和家属解释病情，也在凌晨的实验室里改过统计方法。毕业时，执业医师证、规培证、学位证、毕业证都拿到了手。你把白大褂叠好，想起大五第一次独立问诊时发抖的手。', ai: '专硕三年，规培和论文一起压过来。你在病房里学会和家属解释病情，也在凌晨的实验室里改过统计方法。毕业时，四证都拿到了手。你把白大褂叠好，想起大五第一次独立问诊时发抖的手。愿你以后越来越熟练，也别弄丢那点发抖时的敬畏。', hint: '锁定考研并录取 + 临床医学 + 专硕 + 大五轮转 + 学业 70+' },
  { id: 'end_med_public', group: 'graduate', emoji: '🏥', title: '白大褂之外', desc: '你没有留在临床一线，而是去了疾控、卫健委或药企。有人替你惋惜，说五年医学白读了。你没有争辩。后来你参与的一次流调、一份药品说明、一次基层培训，让某个陌生人少走了弯路。你忽然明白，医学的路不止病房一条。', ai: '你没有留在临床一线，而是去了疾控、卫健委或药企。有人替你惋惜，说五年医学白读了。后来你参与的一次流调、一份药品说明、一次基层培训，让某个陌生人少走了弯路。你忽然明白，医学的路不止病房一条。', hint: '临床医学 + 转疾控 / 药企 / 考公' },
  { id: 'end_textile_postgrad', group: 'graduate', emoji: '🧵', title: '把线接下去', desc: '纺织的秋招不算热闹，你决定再读几年。你从纤维、面料做到功能材料，实验台上的样品越堆越多。亲戚问你这个专业是不是「织布的」，你笑着说：「差不多，只是我织的东西，能用在更远的地方。」', ai: '纺织的秋招不算热闹，你决定再读几年。你从纤维、面料做到功能材料，实验台上的样品越堆越多。亲戚问你这个专业是不是「织布的」，你笑着说差不多，只是你织的东西能用在更远的地方。愿你把那根线，接到没人去过的地方。', hint: '锁定考研并录取 + 纺织 + 学业 72+' },
  { id: 'end_textile_civil', group: 'graduate', emoji: '🏛️', title: '经纬里的编制', desc: '你考回了山东的岗位。工作不写诗，也不常提专业，但每次下乡检查企业、审一份产业项目，你都知道一块布是怎么从纤维变成成品的。有人问你后不后悔学纺织，你说：「不后悔，它教会我怎么把一根线接下去。」', ai: '你考回了山东的岗位。工作不写诗，也不常提专业，但每次下乡检查企业、审一份产业项目，你都知道一块布是怎么从纤维变成成品的。有人问你后不后悔学纺织，你说不后悔，它教会你怎么把一根线接下去。', hint: '就业路线 + 纺织 + 考公 / 事业编 + 社交 55+' },

  { id: 'end_duck', group: 'egg', emoji: '🦆', title: '剑湖鸭王', desc: '四年里你喂胖了剑湖一整群鸭子。毕业那天，它们摇摇晃晃地把你送到校门口。学弟学妹说，剑湖有一只鸭子会认人——它只认你。', ai: '四年里你喂胖了剑湖一整群鸭子。毕业那天，它们摇摇晃晃地把你送到校门口。学弟学妹说，剑湖有一只鸭子会认人——它只认你。我本来想提醒你，别把感情放在一群鸭子身上，后来想想，能把感情放出去，也是一件很了不起的事。', hint: '和剑湖的鸭子成为朋友，并普通毕业' },
  { id: 'end_cat', group: 'egg', emoji: '🐱', title: '校园猫守护者', desc: '你手机相册里有一半是校园猫。你给它们起名字、带猫粮、冬天搭纸箱。毕业时，橘猫在快递柜旁等了你三天，好像在说：以后也要好好吃饭。', ai: '你手机相册里有一半是校园猫。你给它们起名字、带猫粮、冬天搭纸箱。毕业时，橘猫在快递柜旁等了你三天，好像在说：以后也要好好吃饭。愿你在外面的世界，也能遇到愿意等你三天的人和猫。', hint: '和校园猫成为朋友，并普通毕业' },
  { id: 'end_food', group: 'egg', emoji: '🍱', title: '食堂终身 VIP', desc: '你成了两个校区食堂的常客：仁园的烤鸭饭、滢园的螺蛳粉、浩园的掉渣饼、莘园大姨的馄饨、水上餐厅的麻辣烫。毕业时你写了一篇《青大食堂测评》，被学弟学妹奉为圣经。', ai: '你吃遍了浮山和金家岭两个校区的食堂：仁园的烤鸭饭、滢园的螺蛳粉、浩园的掉渣饼、莘园大姨的馄饨、水上餐厅的麻辣烫。毕业时你写了一篇《青大食堂测评》，被学弟学妹奉为圣经。你大概不是最会读书的人，但一定是最会把自己喂饱的人。', hint: '食堂常客，并普通毕业' },
  { id: 'end_map', group: 'egg', emoji: '🗺️', title: '青大活地图', desc: '你闭着眼都能在校园里找到路，知道哪条坡最省力、哪间教室空调最足、双子楼哪个入口不迷路。新生问你路，你只说一句：「跟着我走。」', ai: '你闭着眼都能在校园里找到路，知道哪条坡最省力、哪间教室空调最足、双子楼哪个入口不迷路。新生问你路，你只说一句：跟着我走。愿你以后去陌生的城市，也能这么快找到属于自己的路线。', hint: '熟悉校园，并普通毕业' },
  { id: 'end_library', group: 'egg', emoji: '🎵', title: '闭馆音乐收藏家', desc: '你听过图文中心每一首闭馆音乐。十点半，灯一盏盏熄灭，你收拾书包，和那个每天坐在同一位置的同学一起走到门口。你们从没交换名字，但毕业后你还会想起那段旋律。', ai: '你听过图文中心每一首闭馆音乐。十点半，灯一盏盏熄灭，你收拾书包，和那个每天坐在同一位置的同学一起走到门口。你们从没交换名字，但毕业后你还会想起那段旋律。有些人不必认识，也能陪你走过很长一段路。', hint: '常去图书馆，并普通毕业' },
  { id: 'end_covid', group: 'egg', emoji: '😷', title: '核酸队长', desc: '那几年，你当过很多次核酸志愿者。红袖标、喇叭、一米线，成了大学记忆里奇怪又真实的一部分。后来解封了，你把红袖标收进抽屉，再也没戴过。', ai: '那几年，你当过很多次核酸志愿者。红袖标、喇叭、一米线，成了大学记忆里奇怪又真实的一部分。后来解封了，你把红袖标收进抽屉，再也没戴过。那不是一段值得怀念的日子，但那个愿意站出来的你，值得被记住。', hint: '怀旧年级 + 核酸志愿者，并普通毕业' },
  { id: 'end_ac', group: 'egg', emoji: '❄️', title: '空调守护者', desc: '2025 年，7566 台空调装进宿舍。你帮师傅递工具、在群里直播进度、教室友清洗滤网。毕业后你租的房子没有空调，你第一次怀念起宿舍的 26 度。', ai: '2025 年，7566 台空调装进宿舍。你帮师傅递工具、在群里直播进度、教室友清洗滤网。毕业后你租的房子没有空调，你第一次怀念起宿舍的 26 度。有些幸福就是这样，拥有的时候只觉得热，失去以后才知道那是被照顾过的温度。', hint: '参与空调安装，并普通毕业' },
  { id: 'end_typhoon', group: 'egg', emoji: '🌪️', title: '台风逆行者', desc: '台风天你冲出去拍视频，被风吹得站不稳，还坚持录完了双子楼。视频在校园墙火了，评论区一半说「勇士」，一半说「不要命」。你回了一句：青春就这一次。', ai: '台风天你冲出去拍视频，被风吹得站不稳，还坚持录完了双子楼。视频在校园墙火了，评论区一半说勇士，一半说不要命。你回了一句：青春就这一次。我作为 AI 不建议你下次还这样，但我承认，那一帧确实很像青春。', hint: '台风天出去拍视频，并普通毕业' },
  { id: 'end_lucky', group: 'egg', emoji: '🍀', title: '青大锦鲤', desc: '你蒙对过不会的题，抽中过校园墙一等奖，还在食堂遇到过阿姨多打一勺。毕业时室友说：「以后买彩票记得带我们。」你笑着说：运气也是实力的一部分。', ai: '你蒙对过不会的题，抽中过校园墙一等奖，还在食堂遇到过阿姨多打一勺。毕业时室友说：以后买彩票记得带我们。你笑着说运气也是实力的一部分。愿你以后遇到的好运，不只是蒙对，而是有人愿意在你认真时帮你一把。', hint: '触发锦鲤事件，并普通毕业' },
  { id: 'end_traveler', group: 'egg', emoji: '🗺️', title: '青岛旅行家', desc: '中山公园的樱花、石老人的日出、五四广场的灯光、崂山的雾、海军节的舰艇，你都去看过。毕业时你给学弟学妹留了一份《青岛周末出走指南》，扉页写着：大学不只在教室。', ai: '中山公园的樱花、石老人的日出、五四广场的灯光、崂山的雾、海军节的舰艇，你都去看过。毕业时你给学弟学妹留了一份《青岛周末出走指南》，扉页写着：大学不只在教室。愿你去过很多地方之后，仍然对下一站保持好奇。', hint: '阅历 80+、心态 70+，并普通毕业' },
  { id: 'end_atlas', group: 'egg', emoji: '🧭', title: '青岛地图的最后一块', desc: '毕业前，你把图鉴上最后一个地点也走完了。栈桥的海鸥、八大关的梧桐、小麦岛的日落、崂山的雾、台东的烟火、李村的夜市……' + TRAVEL_SPOTS.length + ' 个地点像 ' + TRAVEL_SPOTS.length + ' 枚图钉，把这座你最初只想待四年的城市，钉成了自己的地图。你把图鉴打印出来，送给刚入学的新生，扉页写着：「别只在食堂和教学楼之间走，青岛很大。」', ai: '你把青岛走成了一张自己的地图。栈桥的海鸥、八大关的梧桐、小麦岛的日落、崂山的雾、台东的烟火、李村的夜市——' + TRAVEL_SPOTS.length + ' 个地点不是打卡清单，是你在这座城市里留下的坐标。毕业以后，你也许会因为工作去别的城市，但你知道，想回来的时候，海风还在原来的地方。', hint: '集齐 ' + TRAVEL_SPOTS.length + ' 个青岛旅行地点（优先触发的彩蛋）' },

  { id: 'end_bxs', group: 'bad', emoji: '🚨', title: '小憩之隅的通报', desc: '你成了通报里那个不具名的「某同学」。具体发生了什么，校园墙上的版本越传越离谱；你只记得那晚博学楼的灯很亮，走廊很长。', ai: '你成了通报里那个不具名的「某同学」。具体发生了什么，校园墙上的版本越传越离谱；你只记得那晚博学楼的灯很亮，走廊很长。有些跟头摔得很荒唐，但也不是白摔——至少以后你会知道，晚归之前先看看身边有没有人需要被叫住。', hint: '2021 级工科、大一上、11 月 3 日晚上，去博学楼小憩之隅。' },
  { id: 'end_hongyuan', group: 'bad', emoji: '🌊', title: '泓园漂流记', desc: '你踩着拖鞋走进那片反光的「水」里，三秒后就知道那绝对不是雨水。那天晚上你洗了三遍澡，室友把你的鞋供在了阳台。多年后，泓园下水道仍是你们宿舍的禁词。', ai: '你踩着拖鞋走进那片反光的「水」里，三秒后就知道那绝对不是雨水。那天晚上你洗了三遍澡，室友把你的鞋供在了阳台。多年后，泓园下水道仍是你们宿舍的禁词。这个结局不光荣，但它会成为你们聚会时笑得最大声的那一段。', hint: '泓园暴雨天，别蹚那滩颜色不对的水。' },
  { id: 'end_hotpot', group: 'bad', emoji: '🍲', title: '宿舍火锅事故', desc: '宿管阿姨敲门时，你的火锅刚好沸腾。通报、检讨、消防演练，一样没落下。辅导员说：「你们是我带过最会挑时间煮火锅的一届。」', ai: '宿管阿姨敲门时，你的火锅刚好沸腾。通报、检讨、消防演练，一样没落下。辅导员说你们是他带过最会挑时间煮火锅的一届。锅底的味道我闻不到，但我知道，有些快乐确实需要付出一点代价，只是下次别在宿舍。', hint: '宿舍里那口小电锅，香味太张扬。' },
  { id: 'end_cheat', group: 'bad', emoji: '📝', title: '诚信危机', desc: '监考老师在你旁边停了很久。你手心的公式被汗糊成一片，最后什么都没看清。处分下来那天，你才明白有些捷径其实是最远的路。', ai: '你赌了一次，赌监考老师不会回头。后来你才明白，真正贵的不是处分，是你从此每次被信任时都要先想起那一秒。捷径的尽头，往往站着一个更远的自己。', hint: '考试周有人递来「一起」的邀请。' },
  { id: 'end_scam', group: 'bad', emoji: '📱', title: '刷单陷阱', desc: '99 元之后是 299 元，再之后是「操作失败，需要解冻」。你终于意识到被骗，去派出所做了笔录。回学校的路上，你把反诈宣传单看了很久。', ai: '99 元之后是 299 元，再之后是「操作失败，需要解冻」。你终于意识到被骗，去派出所做了笔录。回学校的路上，你把反诈宣传单看了很久。愿这次教训只收你一点钱，不收回你对世界的信任。', hint: '日入三百、先交押金——你懂的。' },
  { id: 'end_fish', group: 'bad', emoji: '🎣', title: '剑湖垂钓者', desc: '鱼没钓到，检讨先到了。保安把你们带到值班室，学院通报里写着「擅自垂钓」。室友笑了你四年：剑湖的鱼，也是青大的编制。', ai: '鱼没钓到，检讨先到了。保安把你们带到值班室，学院通报里写着「擅自垂钓」。室友笑了你四年：剑湖的鱼，也是青大的编制。这个结局没什么大道理，只有一句：不是所有看起来安静的水面，都允许你下钩。', hint: '剑湖的鱼不能钓，保安的巡逻车会来。' },
  { id: 'end_pen', group: 'bad', emoji: '🖊️', title: '卖笔风波', desc: '你跟着「创业学长」扫楼卖笔，一盒成本 20 元，卖 120 元。第三天，辅导员在群里发了通报：有人冒充学生推销，已移交保卫处。你的名字出现在谈话记录里，创业梦停在了大一。', ai: '你跟着「创业学长」扫楼卖笔，一盒成本 20 元，卖 120 元。第三天，辅导员在群里发了通报：有人冒充学生推销，已移交保卫处。你的名字出现在谈话记录里，创业梦停在了大一。愿你以后创业之前，先学会分辨谁在叫你「学弟」。', hint: '新生宿舍里「支持创业」的笔，可能不是学长。' },

  { id: 'end_grad_self', group: 'extended', emoji: '🎓', title: '本校研究生毕业', desc: '你在青大读完硕士，熟悉得像个老教师。食堂阿姨都认识你，剑湖的鸭子换了几代。毕业时你穿着硕士服在浮山脚下拍照，忽然觉得，这七年过得真快。', ai: '你在青大读完硕士，熟悉得像个老教师。食堂阿姨都认识你，剑湖的鸭子换了几代。毕业时你穿着硕士服在浮山脚下拍照，忽然觉得这七年过得真快。愿你把这份熟悉带走，也把一点陌生留给自己。', hint: '延长路线：本校读研后就业' },
  { id: 'end_phd_done', group: 'extended', emoji: '📜', title: '本校博士毕业', desc: '你在青大拿到博士学位。论文致谢里写了导师、同门、食堂和剑湖。答辩通过那天，你没有想象中激动，只是去仁园吃了一顿烤鸭饭。', ai: '你在青大拿到博士学位。论文致谢里写了导师、同门、食堂和剑湖。答辩通过那天，你没有想象中激动，只是去仁园吃了一顿烤鸭饭。有些终点就是这样，安静得像一个普通的午饭，只有你知道自己走了多久。', hint: '延长路线：本校读博毕业' },
  { id: 'end_professor', group: 'extended', emoji: '👨‍🏫', title: '本校任教', desc: '你留校当了老师。第一次站上讲台，面对和你当年一样迷茫的大一新生，你忽然理解了那些曾经唠叨过你的老师。下课后你去食堂，刷的还是那张旧校园卡。', ai: '你留校当了老师。第一次站上讲台，面对和你当年一样迷茫的大一新生，你忽然理解了那些曾经唠叨过你的老师。下课后你去食堂，刷的还是那张旧校园卡。愿你以后讲给学生的，不只是知识，还有你当年希望有人告诉你的话。', hint: '延长路线：博士 + 科研 60+ + 争取留校' },
  { id: 'end_associate', group: 'extended', emoji: '🏆', title: '副教授', desc: '你熬过了非升即走，评上了副教授。办公室从四人一间变成了两人一间，窗外的浮山还是老样子。你带的学生开始叫你「老师」，你偶尔会想起自己当年喊「老师」的样子。', ai: '你熬过了非升即走，评上了副教授。办公室从四人一间变成两人一间，窗外的浮山还是老样子。你带的学生开始叫你老师，你偶尔会想起自己当年喊老师的样子。愿你在更稳的位置上，仍然愿意替年轻人说一句话。', hint: '延长路线：博士 + 科研 85+ + 论文 + 留校' },
  { id: 'end_postdoc', group: 'extended', emoji: '🧪', title: '博后 / 科研院所', desc: '你去了高校或科研院所做博士后。实验室更大，设备更好，压力也更大。你偶尔回青大开会，路过剑湖时会停下来，看一眼那些无忧无虑的鸭子。', ai: '你去了高校或科研院所做博士后。实验室更大，设备更好，压力也更大。你偶尔回青大开会，路过剑湖时会停下来，看一眼那些无忧无虑的鸭子。愿你在更难的题面前，仍然记得自己第一次对研究产生好奇的那个瞬间。', hint: '延长路线：读博后继续科研' },
  { id: 'end_industry_phd', group: 'extended', emoji: '🏭', title: '博士进企业', desc: '你带着博士学位进了企业研发部门。薪资不错，项目很实。你把论文里的方法做成了产品，第一次觉得「产学研」这三个字离自己这么近。', ai: '你带着博士学位进了企业研发部门。薪资不错，项目很实。你把论文里的方法做成了产品，第一次觉得「产学研」这三个字离自己这么近。愿你以后做的技术，既能写进专利，也能被某个普通人用上。', hint: '延长路线：读博后进企业' },
  { id: 'end_grad_pause', group: 'extended', emoji: '🧳', title: '研途折返', desc: '研二这年，你决定不再把三年读完。不是读不下去，而是你终于承认：这条路和你想要的生活不完全一样。你带着已经学会的东西去找工作，面试时有人问你为什么退学，你说：「我想清楚了，比坚持更难。」', ai: '研二这年，你决定不再把三年读完。不是读不下去，而是你终于承认：这条路和你想要的生活不完全一样。你带着已经学会的东西去找工作，面试时有人问你为什么退学，你说：我想清楚了，比坚持更难。', hint: '延长路线：研一 / 研二选择就此收束' },
  { id: 'end_phd_pause', group: 'extended', emoji: '🚪', title: '博士之外', desc: '博士第三年，你带着硕士学位离开。导师沉默了很久，最后说：「想清楚就好。」你收拾工位时，把那本写满批注的论文放进箱子。有人觉得可惜，你却第一次睡得踏实。人生不是只有把一条路走到底，才算赢。', ai: '博士第三年，你带着硕士学位离开。导师沉默了很久，最后说：想清楚就好。你收拾工位时，把那本写满批注的论文放进箱子。有人觉得可惜，你却第一次睡得踏实。人生不是只有把一条路走到底，才算赢。', hint: '延长路线：博一 / 博二选择就此收束' }
]

export const DETAIL_ENDING_GROUPS = [
  { id: 'graduate', label: '毕业去向' },
  { id: 'egg', label: '校园彩蛋' },
  { id: 'bad', label: '错误结局' },
  { id: 'extended', label: '延长路线' }
]

export const DETAIL_EGG_TITLES = [
  { flag: 'duck_friend', emoji: '🦆', title: '剑湖鸭王' },
  { flag: 'cat_friend', emoji: '🐱', title: '校园猫守护者' },
  { flag: 'aunt_favor', emoji: '🍱', title: '食堂阿姨的偏爱' },
  { flag: 'foodie', emoji: '🍜', title: '食堂常客' },
  { flag: 'map_master', emoji: '🗺️', title: '青大活地图' },
  { flag: 'library_music', emoji: '🎵', title: '闭馆音乐收藏家' },
  { flag: 'covid_captain', emoji: '😷', title: '核酸队长' },
  { flag: 'ac_helper', emoji: '❄️', title: '空调守护者' },
  { flag: 'ac_wish', emoji: '🙏', title: '空调许愿人' },
  { flag: 'ac_photo', emoji: '📸', title: '空调绝缘体' },
  { flag: 'typhoon_chaser', emoji: '🌪️', title: '台风逆行者' },
  { flag: 'lucky_fish', emoji: '🍀', title: '青大锦鲤' },
  { flag: 'club_leader', emoji: '🏆', title: '社团领袖' },
  { flag: 'bxs_avoid', emoji: '🚨', title: '小憩之隅幸存者' },
  { flag: 'hongyuan_detour', emoji: '🚧', title: '泓园绕路王' },
  { flag: 'hongyuan_reporter', emoji: '📷', title: '泓园战地记者' },
  { flag: 'hotpot_sober', emoji: '🧯', title: '宿舍安全员' },
  { flag: 'exam_honest', emoji: '📝', title: '诚信考生' },
  { flag: 'scam_aware', emoji: '🛡️', title: '反诈达人' },
  { flag: 'scam_reporter', emoji: '📢', title: '反诈吹哨人' },
  { flag: 'fish_escape', emoji: '🏃', title: '剑湖跑路王' },
  { flag: 'fish_watcher', emoji: '🎣', title: '剑湖观鱼' },
  { flag: 'holiday_study', emoji: '📚', title: '寒假自律人' },
  { flag: 'holiday_fun', emoji: '🎮', title: '寒假快乐人' },
  { flag: 'holiday_group', emoji: '👥', title: '打卡搭子' },
  { flag: 'travel_atlas', emoji: '🧭', title: '青岛地图收藏家' },  { flag: 'exam_pass', emoji: '✅', title: '推迟期末幸存者' },
  { flag: 'makeup_pass', emoji: '🩹', title: '补考幸存者' },
  { flag: 'failed_course', emoji: '📉', title: '挂科选手' },
  { flag: 'defense_ready', emoji: '🎓', title: '答辩稳了' },
  { flag: 'defense_allnight', emoji: '☕', title: '通宵答辩人' },
  { flag: 'photo_roommates', emoji: '📸', title: '宿舍合影王' },
  { flag: 'last_class', emoji: '📖', title: '最后一课' },
  { flag: 'thank_teacher', emoji: '🙏', title: '谢师恩' },
  { flag: 'last_sunset', emoji: '🌅', title: '海边落日' },
  { flag: 'give_away', emoji: '🎁', title: '毕业传承' },
  { flag: 'sell_books', emoji: '📚', title: '旧书换奶茶' },
  { flag: 'grad_ceremony', emoji: '🎟️', title: '毕业典礼见证者' },
  { flag: 'grad_ticket_seller', emoji: '💸', title: '毕业典礼出票人' },
  { flag: 'grad_ticket_gift', emoji: '🎁', title: '毕业典礼送票人' },
  { flag: 'grad_ticket_buyer', emoji: '🎫', title: '毕业典礼求票人' },
  { flag: 'grad_fake_ticket', emoji: '🚫', title: '假票受害者' },
  { flag: 'grad_exposed', emoji: '😅', title: '校园墙当事人' },
  { flag: 'grad_friend_bring', emoji: '🤝', title: '被朋友带进场' },
  { flag: 'grad_live', emoji: '📺', title: '毕业典礼云观众' },
  { flag: 'run_self', emoji: '🏃', title: '校园跑达人' },
  { flag: 'pen_aware', emoji: '🖊️', title: '反推销达人' },
  { flag: 'quilt_smart', emoji: '🛏️', title: '被子质检员' },
  { flag: 'card_report', emoji: '📱', title: '校园卡守护者' },
  { flag: 'tutor', emoji: '🧑‍🏫', title: '家教老师' },
  { flag: 'student_union', emoji: '🏛️', title: '学生会干事' },
  { flag: 'union_side', emoji: '💼', title: '学生会外快' },
  { flag: 'money_saver', emoji: '🪙', title: '省钱达人' },
  { flag: 'cherry_blossom', emoji: '🌸', title: '樱花限定' },
  { flag: 'navy_day', emoji: '⚓', title: '海军节观众' },
  { flag: 'shilaoren_witness', emoji: '🌊', title: '石老人见证者' },
  { flag: 'laoshan_hike', emoji: '⛰️', title: '崂山登顶' },
  { flag: 'skip_sea', emoji: '🌅', title: '逃课看海' }
]

export const DETAIL_ENDING_IDS = DETAIL_ENDINGS.map((e) => e.id)

export function detailEndingById(id) {
  return DETAIL_ENDINGS.find((e) => e.id === id) || null
}

function pickEgg(flags) {
  const has = (x) => flags.includes(x)
  if (has('duck_friend')) return 'end_duck'
  if (has('cat_friend')) return 'end_cat'
  if (has('aunt_favor') || has('foodie')) return 'end_food'
  if (has('map_master')) return 'end_map'
  if (has('library_music')) return 'end_library'
  if (has('ac_helper') || has('ac_host')) return 'end_ac'
  if (has('typhoon_chaser')) return 'end_typhoon'
  if (has('lucky_fish') || has('lucky_pass')) return 'end_lucky'
  if (has('covid_captain')) return 'end_covid'
  return ''
}

/**
 * 毕业结局判定。
 * @param {object} state { attrs, research, flags, majorId }
 */
export function resolveDetailEnding(state) {
  const a = state.attrs || {}
  const f = state.flags || []
  const research = Number(state.research) || 0
  const major = majorById(state.majorId)
  const has = (x) => f.includes(x)
  const isMajor = (...ids) => ids.includes(major.id)
  const route = state.route || ''
  const pending = Array.isArray(state.makeupPending) ? state.makeupPending : []
  const unresolved = pending.filter((x) => !x.passed).length || Number(state.unresolvedFailed) || 0
  const retakes = Number(state.retakeCount) || 0
  const termFailed = Number(state.termFailed) || 0
  const ky = state.kaoyan || {}
  const by = state.baoyan || {}
  const job = state.job || {}
  const effectiveJob = job.offer || has('job_hunt') || has('job_offer') || has('bigco_offer') || has('job_local') || has('civil_pass')

  // 1) 严重学业 / 身心风险
  if (a.study < 25 && a.mind < 45) return 'end_dropout'
  if (a.anxiety >= 92 && a.mind < 40) return 'end_dropout'
  if (a.anxiety >= 85 && a.mind < 30) return 'end_suspension'
  if (a.study < 35 || unresolved >= 2 || retakes >= 3) return 'end_delay'
  if (a.study < 42 && (termFailed > 0 || unresolved > 0)) return 'end_delay'
  if (a.anxiety >= 80 && a.study < 50) return 'end_delay'

  // 2) 特殊彩蛋（路线优先：传奇 / 图鉴是全成就彩蛋；学术之星只属于真正拿到推免资格的人）
  if (travelCompletion(state.travelSpots) >= 100) return 'end_atlas'
  if (a.study >= 88 && a.social >= 85 && a.body >= 85 && a.mind >= 85 && a.skill >= 85 && research >= 55) {
    return 'end_legend'
  }

  // 3) 保研路线：必须真的拿到推免资格
  if (route === 'baoyan' && by.qualified) {
    if (a.study >= 86 && research >= 55 && unresolved === 0 && retakes === 0) return 'end_academic'
    if (by.tier === 'phd_self' && phdEligible(major) && a.study >= 84 && research >= 40) return 'end_phd_self'
    if (by.tier === 'out' && !phdEligible(major) && a.study >= 85 && research >= 48) return 'end_phd_out'
    return 'end_baoyan'
  }

  // 4) 考研路线：读初试 → 复试 / 调剂结果；没上岸不等于自动变成就业去向
  if (route === 'kaoyan_self' || route === 'kaoyan_out') {
    if (ky.admitted) {
      if (isMajor('textile') && a.study >= 72) return 'end_textile_postgrad'
      if (isMajor('clinical') && has('clinical_master') && a.study >= 70) return 'end_med_master'
      return route === 'kaoyan_self' ? 'end_kaoyan_self' : 'end_kaoyan_out'
    }
    if (ky.second) {
      return a.mind >= 65 && a.study >= 68 ? 'end_comeback' : 'end_ordinary'
    }
    if (has('comeback') && a.mind >= 65 && a.study >= 68) return 'end_comeback'
    if (a.experience >= 80 && a.mind >= 70) return 'end_traveler'
    const egg = pickEgg(f)
    if (egg) return egg
    return 'end_ordinary'
  }

  // 5) 就业 / 考公 / 教师编路线：职业结局只属于明确选择「就业方向」的路线
  if (route === 'job') {
    if (isMajor('cs') && (has('agent_engineer') || has('agent_builder')) && a.skill >= 70 && (effectiveJob || route === 'job')) return 'end_ai_engineer'
    if (isMajor('clinical') && has('clinical_public')) return 'end_med_public'
    if (isMajor('clinical') && (has('anatomy_lover') || has('clinical_resident') || has('hospital_pharm')) && a.skill >= 65 && effectiveJob) return 'end_doctor'
    if ((has('bigco_offer') && a.skill >= 68) || (has('intern_bigco') && a.skill >= 78 && job.offer)) return 'end_bigco'
    if (isMajor('electrical', 'auto') && has('grid_intern') && a.skill >= 65 && job.offer) return 'end_grid'
    if (isMajor('law') && has('moot_court') && a.skill >= 68 && effectiveJob) return 'end_lawyer'
    if (has('teacher_cert') && isMajor('edu', 'chinese', 'english', 'math', 'music') && a.social >= 60) return 'end_teacher'
    if (has('tieba_barowner') && a.social >= 65) return 'end_tieba_baron'
    if (has('civil_pass') && a.social >= 56) return 'end_civil'
    if (isMajor('textile') && has('textile_civil') && a.social >= 55) return 'end_textile_civil'
    if (has('startup_seed') && (has('thesis_own') || has('intern_local') || has('intern_bigco') || has('project_first') || has('competition')) && a.social >= 76 && a.skill >= 68) return 'end_startup'
    if (has('media_creator') && a.social >= 70) return 'end_media'
    if (has('army')) return 'end_army'
    if (has('volunteer_teach')) return 'end_volunteer'
    if (isMajor('pharm') && research >= 35 && a.skill >= 62 && effectiveJob) return 'end_pharm'
    if (isMajor('material', 'textile', 'auto', 'electrical', 'cs') && a.skill >= 70 && effectiveJob) return 'end_engineer'
    if (isMajor('music') && a.skill >= 62 && effectiveJob) return 'end_artist'
    if (has('comeback') && a.mind >= 70) return 'end_comeback'
    if (a.experience >= 80 && a.mind >= 70) return 'end_traveler'
    const egg = pickEgg(f)
    if (egg) return egg
    return 'end_ordinary'
  }

  // 5.5) 慢生活 / 随波逐流：不触发高门槛职业结局，只保留普通、逆风、旅行家（慢生活）、志愿 / 参军与校园彩蛋
  if (route === 'chill' || route === 'give_up') {
    if (has('volunteer_teach')) return 'end_volunteer'
    if (has('army')) return 'end_army'
    if (has('comeback') && a.mind >= 70) return 'end_comeback'
    if (route === 'chill' && a.experience >= 80 && a.mind >= 70) return 'end_traveler'
    const egg = pickEgg(f)
    if (egg) return egg
    return 'end_ordinary'
  }

  // 6) 保研失败且没转路线 / 其他兜底
  if (has('comeback') && a.mind >= 70) return 'end_comeback'
  const egg = pickEgg(f)
  if (egg) return egg
  return 'end_ordinary'
}

/** 延长路线：本校读研 / 本校读博 */
export const DETAIL_EXTENDED_ROUTES = {
  grad: {
    id: 'grad',
    emoji: '🎓',
    title: '本校读研',
    desc: '你留在了青大读研。熟悉的教学楼和食堂还在，但这一次，你要开始真正做研究了。',
    stages: [
      {
        title: '研一 · 进组',
        text: '研究生开学，导师把你拉进课题组群。群里有师兄师姐、横向项目、组会和一堆没读过的论文。你看着工位上的显示器，决定先做点什么。',
        choices: [
          { t: '沉下心读论文，打好基础', e: { study: 5, skill: 4 }, research: 10, f: 'grad_focus', note: '你每周精读两篇论文，慢慢能听懂组会了。' },
          { t: '跟着师兄做横向项目', e: { skill: 5, social: 3 }, money: 800, research: 5, f: 'grad_project', note: '你学会了写文档、对接需求，也知道了甲方的厉害。' },
          { t: '去实习，提前看就业', e: { skill: 4, social: 2 }, money: 1500, f: 'grad_intern', note: '你开始在工作日和实验室之间来回跑。' }
        ]
      },
      {
        title: '研二 · 论文',
        text: '开题、实验、投稿，研究生最忙的一年到了。导师问你：「你是想继续读博，还是毕业工作？」你看着实验数据，心里还没有答案。',
        choices: [
          { t: '冲一篇好论文', e: { study: 4, skill: 5 }, research: 15, f: 'grad_paper', note: '你投出了第一篇论文，开始了漫长的等审稿。' },
          { t: '准备考公 / 考编', e: { study: 4, social: 3 }, f: 'grad_civil', note: '你把行测书放在了实验室抽屉里。' },
          { t: '继续实习，争取转正', e: { skill: 4, social: 3 }, money: 1200, f: 'grad_work', note: '你和主管聊了转正，心里踏实了一点。' }
        ]
      },
      {
        title: '研三 · 去向',
        text: '毕业季到了。读博、就业、考公，三条路摆在面前。导师说：「如果你想读博，我可以推荐。」你想起两年前入学时的自己。',
        choices: [
          { t: '继续读博（本校）', e: { study: 3, skill: 3 }, research: 8, f: 'ext_phd', note: '你决定留下来，把这条路走到底。' },
          { t: '就业，去企业', e: { skill: 4, social: 3 }, money: 3000, f: 'ext_work', note: '你签了 offer，准备开始新的生活。' },
          { t: '考公 / 事业编', e: { study: 4, social: 3 }, f: 'ext_civil', note: '你把毕业论文和行测资料一起装进了书包。' }
        ]
      }
    ]
  },
  phd: {
    id: 'phd',
    emoji: '🔬',
    title: '本校读博',
    desc: '你继续在青大读博。博士的四年比想象中更长，也比想象中更安静。',
    stages: [
      {
        title: '博一 · 方向',
        text: '博士开学，导师给了你一个很大的方向，也给了你一间很小的工位。你看着文献里那些没解决的问题，忽然觉得自己什么都不会。',
        choices: [
          { t: '死磕一个具体问题', e: { study: 5, skill: 4 }, research: 20, f: 'phd_focus', note: '你把问题拆得很小，终于跑通了第一个实验。' },
          { t: '跟组里做大项目', e: { skill: 4, social: 2 }, research: 12, money: 800, f: 'phd_project', note: '你学会了写本子、做汇报，也学会了熬夜。' }
        ]
      },
      {
        title: '博二 · 论文',
        text: '论文被拒了两次。审稿意见写得很长，有一句是「创新性不足」。你盯着屏幕，想把电脑合上。导师说：「再改一版，我陪你。」',
        choices: [
          { t: '认真改，再投一次', e: { study: 4, mind: 3 }, research: 25, f: 'phd_paper', note: '你改到凌晨，第三次投稿终于中了。' },
          { t: '换一个更稳妥的方向', e: { study: 3, skill: 3 }, research: 8, f: 'phd_shift', note: '你调整了方向，进度慢了一点，但心里有底了。' }
        ]
      },
      {
        title: '博三 · 讲台',
        text: '博士快毕业了。留校任教、做博后、去企业，每条路都有人走。你想起自己第一次站上讲台做助教时，台下学生喊的那声「老师」。',
        choices: [
          { t: '争取留校任教', e: { social: 4, study: 3 }, research: 12, f: 'ext_professor', note: '你开始准备试讲和成果材料。' },
          { t: '去做博后，继续科研', e: { study: 3, skill: 3 }, research: 10, f: 'ext_postdoc', note: '你联系了外校的课题组，准备换个环境。' },
          { t: '去企业做研发', e: { skill: 4, social: 3 }, money: 3000, f: 'ext_industry', note: '你把简历投给了几家新能源和半导体公司。' }
        ]
      }
    ]
  }
}

/** 延长路线中途收束：研一/研二或博一/博二选择就此结局 */
export function resolveExtendedEarly(routeId, state) {
  return routeId === 'phd' ? 'end_phd_pause' : 'end_grad_pause'
}

/** 延长路线最终结局 */
export function resolveExtendedEnding(routeId, state) {
  const f = state.flags || []
  const research = Number(state.research) || 0
  const has = (x) => f.includes(x)
  if (routeId === 'phd') {
    if (has('ext_professor') && research >= 85 && has('phd_paper')) return 'end_associate'
    if (has('ext_professor') && research >= 60) return 'end_professor'
    if (has('ext_postdoc')) return 'end_postdoc'
    if (has('ext_industry')) return 'end_industry_phd'
    return 'end_phd_done'
  }
  if (has('ext_civil')) return 'end_civil'
  if (has('ext_phd')) {
    return phdEligible(majorById(state.majorId)) ? 'end_phd_done' : 'end_phd_out'
  }
  return 'end_grad_self'
}
