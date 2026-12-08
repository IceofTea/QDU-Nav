<script setup>
/** 贡献者墙：词云式展示项目贡献者，点击跳转 GitHub 主页
 *  社区代码贡献（含已合入的 Pull Request）都会在此致谢。 */
import { reactive, ref, computed } from 'vue'
import { contributors } from '../data/contributors.js'
import { useI18n } from '../i18n/index.js'

const { t, lang } = useI18n()

const emit = defineEmits(['back'])

/** 版本编年史（数据化渲染：v=版本 tag=里程碑标 d=日期 t=中文 te=英文；按 semver 降序，8 条/页） */
const CHANGELOG = [
  {"v":"v1.17.7","d":"2026-12-08","t":"青大模拟器 v1.1.7：家乡与回家车票（默认 / 青岛 / 山东 16 地市 + 莱芜 / 外省，莱芜彩蛋）、四六级抢考位（32 元，浮山与金家岭概率相反，跨校区 6 元，六级通过后下一学期锁报名）、宿舍作息冲突、10 / 20 / 50 元刮刮乐与极小概率 5 万、18 地点青岛旅行图鉴与「青岛地图的最后一块」彩蛋结局；大三分流新增「摆烂但快乐」，路线写入存档并联动状态栏与月度提示；结局页新增去向 / 城市 / 起薪 / 档位 / 四六级面板，贴吧新增毕业起薪、考研院校、保研去向三榜共 6 榜；修正 2022-12-04 夜跑、2022 级 7 月军训、2019 级大一下全程在家；审计 272 事件 / 781 选项 / 58 结局（+12 经典版 = 70），0 严重问题；Vite 与贴吧单文件 40 个月全流程 0 报错。","te":"QDU Simulator v1.1.7: hometown and home-trip fares (default / Qingdao / 16 Shandong cities plus Laiwu / out-of-province, with a Laiwu easter egg), CET-4/6 seat grabbing (32 yuan, opposite odds at Fushan and Jinjialing, 6 yuan cross-campus transport, and a one-semester sign-up lock after passing CET-6), dorm sleep-schedule conflicts, 10/20/50-yuan scratch cards with a tiny chance of 50,000, and an 18-spot Qingdao travel atlas whose completion unlocks the 'last piece of the Qingdao map' easter-egg ending; the major split adds a 'slack off but stay happy' route stored in the save and reflected in status badges and monthly tips; the ending screen adds destination, city, starting salary, tier and CET panels, and Tieba gains three new leaderboards for starting salary, postgraduate destination and recommendation destination, six in total; fixes the 4 Dec 2022 night run, the July 2023 military training for the 2022 cohort and the fully-at-home sophomore spring of the 2019 cohort; the audit passes 272 events, 781 choices and 58 endings (plus 12 classic, 70 total) with zero severe issues, and both the Vite build and the Tieba single file complete 40 months with zero page errors."},
  {"v":"v1.17.6","d":"2026-12-08","t":"青大模拟器 v1.1.6：秋招 / 春招与专业求职选项接入专业问答小游戏——按所学专业抽 4 道基础选择题（计算机、临床、法学、经济、汉语言、英语、数学、材料、药学、电气、自动化、纺织、小学教育、音乐各 6 道题库），正确率决定签约金档次与面试评价：全对满额并加心态 / 技能 / 阅历，全错只拿 30% 并增加焦虑；选项卡新增「专业面」标记；覆盖通用秋招 / 春招、大四秋招冲刺，以及临床春招、纺织招聘会、券商银行、媒体实习、外贸、转码、新能源、药企 / 医院药房、国家电网、私立学校、智能制造等 15 个求职选项；每题答错显示一句专业解析，中途刷新可恢复答题进度；审计 261 事件 / 743 选项 / 57 结局，0 严重问题；126 个年级 × 专业组合 0 报错、0 溢出。","te":"QDU Simulator v1.1.6: autumn/spring recruitment and major-specific job options now run a professional quiz - four basic questions drawn from the player's major (six questions each for computer science, clinical medicine, law, economics, Chinese, English, maths, materials, pharmacy, electrical, automation, textile, primary education and music), with accuracy deciding the signing-bonus tier and interview rating: a perfect score pays in full and boosts mind, skill and experience, while zero correct answers pays only 30% and raises anxiety; job-choice cards gain a 'major interview' badge; the quiz covers the generic autumn/spring recruitment event, the senior-year job sprint, and 15 job options across clinical spring recruitment, textile fairs, brokerage and banking, media internships, foreign trade, coding transitions, new energy, pharma R&D and hospital pharmacy, the state grid, private schools and smart manufacturing; each wrong answer shows a one-line professional explanation, and refreshing mid-quiz resumes progress; the audit passes 261 events, 743 choices and 57 endings with zero severe issues, and all 126 year-major combinations run with zero errors and zero overflow."},
  {"v":"v1.17.5","d":"2026-12-08","t":"青大模拟器 v1.1.5：家教事件接入 4 道高中数学选择题小游戏，按正确率结算工资并影响体力 / 心态 / 焦虑；经济系统收紧——生活费 1550 / 1650 / 1750、固定开销 430–490、食堂基本盘 1050 起，普通路线 40 个月结余从 2 万+ 降到约 1 万，驾照 / 手机 / 租房需要提前规划；预算页显示全部 7 项属性，「本月 +X」改为「月底结余 / 月底存款」，配置页、结局页与首页统一按 69 个结局统计；修复「迎新志愿者」被固定事件挤掉、「校易行月卡」被 now 标签排除，7 个全收费事件补免费选项；新增法学法律援助、经济券商行研、材料 / 药学论文投稿、药学 GMP、纺织面料展会 5 个专业事件；审计 261 事件 / 743 选项 / 57 结局，0 严重问题；126 个年级 × 专业组合 0 报错、0 溢出。","te":"QDU Simulator v1.1.5: tutoring events now run a four-question high-school maths quiz whose accuracy decides the pay and shifts body, mind and anxiety; the economy is tightened with monthly allowances of 1,550-1,750, fixed costs of 430-490 and a 1,050 yuan basic canteen plan, bringing the 40-month surplus from over 20,000 down to about 10,000 and making driving school, phones and rent real planning decisions; the budget screen shows all seven attributes, monthly net is relabelled as month-end balance and savings, and the config, ending and home screens all count 69 endings; the freshman-help event no longer gets crowded out by fixed events, the 2024 scooter pass is no longer excluded by the now tag, and seven all-paid events gained free options; five new major events cover law legal aid, economics brokerage research, materials/pharmacy paper revision, pharmacy GMP and textile expos; the audit passes 261 events, 743 choices and 57 endings with zero severe issues, and all 126 year-major combinations run with zero errors and zero overflow."},
  {"v":"v1.17.4","d":"2026-12-08","t":"青大模拟器 v1.1.4：补全 2020–2023 疫情时间线——2019 级 2020 春停课不停学、分批返校与线上期末，2020 秋封校、全城核酸与外卖墙，2021 春疫苗；2019–2021 级 2022 年 3 月封校、4 月封校生活、5 月 26 日解封与解封后期末；2021 级扫码入学、2022 级报到。期末考试新增「考场上递来的小抄」四选项，作弊或传答案被抓进入「诚信危机」错误结局；新增「期末周的通宵自习室」；新增「早八的雨」翘课、「点名名单」、「辅导员办公室」出勤链，连续翘课可进入退学警告；修复驾校报名后重复扣考试费的问题，报名费 3200 明确包含首次考试；本年级专属事件不再 100% 挤占随机位。审计 256 事件 / 728 选项 / 57 结局，0 严重问题；2019–2022 级各 40 个月全流程 0 报错。","te":"QDU Simulator v1.1.4: completes the 2020-2023 pandemic timeline - the 2019 cohort lives through 2020 spring online classes, staggered return and online finals, 2020 autumn campus lockdown, city-wide testing and the takeout wall, and 2021 spring vaccination; the 2019-2021 cohorts face the March 2022 lockdown, April lockdown life, the 26 May reopening and post-reopening finals; the 2021 cohort scans in as freshmen and the 2022 cohort arrives under closed-campus management. Finals gain a four-choice exam-cheating event where cheating or passing answers leads to the Integrity Crisis bad ending, plus an all-night study-room event; a new attendance chain covers skipping an 8 a.m. class, the roll-call list and the counsellor's office, with repeated absences leading to the dropout warning; the driving-school fee is fixed so the 3,200 yuan enrolment covers first attempts instead of charging exam fees twice; cohort-specific events no longer crowd out every random slot. The audit passes 256 events, 728 choices and 57 endings with zero severe issues, and all four cohorts complete 40 months with zero page errors."},
  {"v":"v1.17.3","d":"2026-12-06","t":"青大模拟器 v1.1.3：入学年级新增默认「青大版」，不绑定年份，排除时事与怀旧限定事件，保留食堂、楼宇、社团、期末、教材、节日、经济与校园传说；焦虑 85+ 且心态低于 30 会在学期末触发休学结局，完整版结局 56 → 57；每学期开学固定「买教材」（全新 / 二手 / 电子版 / 蹭室友），期末月新增「期末复习资料」，让钱与精力更有取舍；审计 240 事件 / 675 选项 / 57 结局，0 严重问题。","te":"QDU Simulator v1.1.3: adds a default year-free QDU edition that skips dated current-events and nostalgia while keeping canteen, building, club, finals, textbook, festival, economy and campus-legend events; anxiety 85+ with mind below 30 now triggers a one-year leave-of-absence ending at semester end, raising the complete edition to 57 endings; every semester starts with a textbook-choice event (new, second-hand, digital/library, borrow) and finals month gains a revision-material event, giving money and energy real trade-offs; the audit passes 240 events, 675 choices and 57 endings with zero severe issues."},
  {"v":"v1.17.2","d":"2026-12-06","t":"青大模拟器 v1.1.2：新增玩家建议收集入口，首页首屏、游戏内结局页、图鉴结局详情与「我的」页均可打开同一表单；按 Bug 反馈 / 想法点子 / 青大特色事件 / 其他四类收集，特色事件分类直接征集食堂隐藏吃法、楼宇传说、老师口头禅与社团名场面等青大回忆；提交自动带贴吧昵称（可匿名）、关联结局与版本号，联系方式选填，写入建议池并用贴吧 SDK 振动反馈；网络失败保留本机草稿 7 天并可复制去贴吧发帖；修复浅色主按钮可读性与 320px 弹窗按钮溢出。","te":"QDU Simulator v1.1.2: adds a player-feedback entry on the home hero, in-game ending page, ending detail modal and profile page, all opening the same form; feedback is grouped into bugs, ideas, QDU memory events and other, with the memory category inviting canteen secrets, building legends, teacher catchphrases and club moments; submissions carry the Tieba nickname (or anonymous), related ending and version, with optional contact, and are written to the feedback pool with Tieba SDK haptic feedback; failed submissions keep a local draft for seven days and can be copied to a Tieba post; fixes light-theme primary button readability and 320px modal button overflow."},
  {"v":"v1.17.1","d":"2026-12-06","t":"青大模拟器 v1.1.1：寒假与暑假事件彻底隔离，不再串场；驾校报名改为家里垫付或用存款报名，存款不足会拦截大额消费；修正跑步、爬山、军训、搬宿舍等 20 余处体力正负号；普通事件效果倍率提升到 0.8，并重设 33 个「全面占优」选项，让拖延与摆烂也有短期收益和明确代价；预算页显示当前属性，预算卡在 320–430px 单列且金额不被裁切；56 个结局全部新增 80–120 字 AI 总结；新增内容审计脚本，238 事件 / 667 选项 / 56 结局全部通过。","te":"QDU Simulator v1.1.1: winter and summer vacation events are now fully separated; driving-school enrollment is paid by family or savings, with insufficient-funds checks for large purchases; fixed more than 20 stamina sign errors in running, hiking, military training and dorm moves; raised the normal-event effect multiplier to 0.8 and rebalanced 33 dominant choices so procrastination and burnout retain short-term relief but clear costs; the budget page now shows current stats, budget cards stack on 320-430px without clipping amounts, all 56 endings gain an 80-120 character AI recap, and a new content audit script passes 238 events, 667 choices and 56 endings."},
  {"v":"v1.17.0","d":"2026-12-06","t":"青大模拟器 v1.1.0：正式更名并重做大学生活模拟——按月推进 40–50 个月，真实物价与七档生活费预算，助学贷款、学费住宿费、每学期期末成绩与优秀学生奖学金、学年国家奖学金 / 励志 / 助学金、综测与志愿时长；军训固定 9 月、迎新晚会移到 11 月；宿舍自己做饭有查寝风险，中秋发月饼、端午发粽子券由班委分发；2024 年 2 月 26 日起浮山校区校易行月卡 / 学期卡与体力取舍；默认浅色青大蓝，首页、我的与游戏内均可一键切换深浅色并记住选择；配置页、事件卡、预算卡与学期小结统一青大蓝配色并适配 320–430px 移动端。","te":"QDU Simulator v1.1.0: renamed and rebuilt as a month-by-month campus life sim with realistic budgets, student loans, tuition and dorm fees, per-semester final-exam scores and scholarships, national/provincial awards, comprehensive assessment and volunteer hours; military training fixed in September, welcome gala moved to November; dorm cooking now carries inspection risk, Mid-Autumn mooncakes and Dragon Boat zongzi coupons are distributed by class committees; campus e-bikes arrive on 26 February 2024 with monthly/semester passes trading money for stamina; the app defaults to the light QDU blue theme, with one-tap light/dark switching on the home, profile and in-game screens that is remembered; the setup, event, budget and semester-review UI share the QDU blue palette and adapt from 320 to 430px."},
  {"v":"v1.16.0","d":"2026-12-06","t":"青大奇遇记·完整版升级：新增阅历 / 焦虑与生活费经济系统（开局 1500 元），7 项属性条加入结局阈值刻度；新增 10 条校园生活 / 骗局事件（校园跑、卖笔、卖被子、校园卡、招嫖诈骗、家教、学生会外快、缺钱、逃课）与 7 条青岛旅游事件（中山公园樱花、五四广场、栈桥、八大关、崂山、台东、海军节，含 2022 年石老人海蚀柱坍塌）；补齐 2025 年 9 月 7566 台空调真实时间线：2021 级毕业才装上、留校研究生能吹上，2022–2025 级按在校时间正确触发；完整版结局 46 → 48、事件池 92 → 111；「详细版」正式更名「完整版」，简单版入口增加完整版预览；焦虑 90+ 且心态 < 50 退学、80+ 且学业 < 50 延毕。","te":"QDU Adventure Complete Edition upgrade: new experience and anxiety stats plus a living-expense economy (starting at 1,500 yuan), with ending thresholds drawn on all seven stat bars; ten campus-life and scam events (campus run, pen/quilt/campus-card scams, tutoring, student-union side income, money shortages, skipping class) and seven Qingdao travel events (Zhongshan Park cherry blossoms, May Fourth Square, Zhanqiao Pier, Badaguan, Laoshan, Taitung, Navy Day, plus the 2022 Shilaoren sea-stack collapse); the real September 2025 air-conditioning timeline: the 2021 cohort graduated just before installation, stay-on graduate students enjoy it, and 2022-2025 cohorts see it at the right time; Complete Edition endings 46 to 48 and event pool 92 to 111; the former Detail Edition is renamed Complete Edition, the simple-edition entry gains a preview; anxiety 90+ with mind below 50 leads to dropout, 80+ with study below 50 to delayed graduation."},
  {"v":"v1.15.0","d":"2026-12-06","t":"青大奇遇记·真实时间线与毕业典礼：2019–2022 级按真实公历触发 2022 年 12 月提前放假与 2023 年 2 月推迟期末；新增绩点预警 / 补考重修随机事件与每学期 4 事件保底；属性条实时标注结局线，新增 5 页玩法导览；结局后 1/3 抽毕业典礼票，中签可自看 / 送人 / 卖票，未中可买票 / 找朋友带 / 看直播，假票与校园墙风险随社交变化且不触发错误结局；新增 4 条大四事件，事件池 92 个；UI 增加学期时间轴、事件色条与结局主题色。","te":"QDU Adventure real timeline and graduation: students enrolled in 2019-2022 experience the December 2022 early holiday and February 2023 delayed finals; new GPA warning and makeup-exam events plus a four-events-per-semester guarantee; live ending-line labels under each stat and a five-tab guide; after the ending, a 1-in-3 graduation ticket draw with keep-gift-sell and buy-friend-live options, where fake tickets and callout risk scale with social but never trigger a bad ending; four new senior-year events (92 total); UI adds a semester timeline, event color bars and themed endings."},
  {"v":"v1.14.0","d":"2026-12-06","t":"青大奇遇记·校园传说：新增 6 条条件苛刻的传说事件（博学楼小憩之隅、泓园下水道、宿舍火锅、考试周小纸条、兼职刷单、剑湖垂钓）与 6 个错误结局；危险选项提前结束本局，安全选项留下称号；结局册新增错误结局分组与校园传说图鉴，完整版结局增至 46 个、事件池 84 个。","te":"QDU Adventure Campus Legends: six condition-gated legend events and six bad endings; risky choices end the run early, safe choices earn titles; the ending book gains a Bad Endings group and a Campus Legends collection page; the Complete Edition grows to 46 endings and 84 events."},
  {"v":"v1.13.0","d":"2026-12-06","t":"青大奇遇记·完整版：8 学期 × 4 事件、14 个专业、8 个入学年级（2018–2025 怀旧）、40 个完整版结局；专业影响校区 / 硕博点 / 剧情，含 78 个事件、随机抽取、独立存档与手动存档槽；新增考研本校 → 读研 → 读博 → 本校任教 / 副教授 / 博后 / 企业延长路线，以及累计结局解锁的命运修改器；简单版同步扩充到 12 个结局和更多青大梗；专业数据按官方 16 个一级博士点 / 4 类博士专业学位校正。","te":"QDU Adventure Complete Edition: 8 semesters x 4 events, 14 majors, 8 enrollment years (2018-2025 nostalgia), 40 Complete Edition endings; majors affect campus, degree programs and storylines, with 78 events, random draws, separate saves and manual save slots; extended routes from postgraduate study to PhD, faculty, associate professor, postdoc or industry, plus an ending-gated fate modifier; the simple edition grows to 12 endings and more QDU memes; major data corrected against the official 16 first-level doctoral programs and 4 professional doctorate categories."},
  {"v":"v1.12.0","d":"2026-12-05","t":"贴吧独有游戏移植：青大奇遇记（4 章 16 选择 8 结局）、猜楼挑战（每日一题 / 6 次机会 / 逐字提示）、青大 2048（12 级地标合成链）；均本机持久化，适配 320px 与深色模式，无后端依赖。","te":"Ported three Tieba-only games: QDU Adventure (4 chapters, 16 choices, 8 endings), Building Guess (daily puzzle, 6 tries, per-character hints) and QDU 2048 (12-level landmark merge chain); all local-only, 320px and dark-mode ready, no backend."},
  {"v":"v1.11.0","d":"2026-12-05","t":"贴吧小应用云同步与体验优化：云状态按 60KB 分片、签到日历、首屏与错误兜底、320px 适配、分享缩略图。","te":"Tieba mini-app: 60KB-sharded cloud sync, check-in calendar, loading/error fallbacks, 320px fixes and share thumbnail."},
  {"v":"v1.10.0","d":"2026-12-04","t":"贴吧小应用体验增强：首页「此刻」卡片、课表冲突检测、3:4 分享卡片、空教室推荐、摇一摇吃什么、通知未读与数据导入导出。","te":"Tieba mini-app enhancements: Now card, timetable conflict checks, 3:4 share cards, empty-room recommendations, shake-to-pick food, unread notices and data import/export."},
  {"v":"v1.9.0","d":"2026-12-04","t":"贴吧小应用：课表 / 空教室 / 楼宇图鉴 / 校历、校园墙、生活工具、我的 / 收藏 / 积分完整复刻为单文件 H5，接入贴吧登录态、云同步、排行榜与分享。","te":"Tieba mini-app: full single-file H5 replica of timetable, rooms, gallery, calendar, wall, tools and profile, with Tieba login, cloud sync, leaderboards and sharing."},
  {"v":"v1.8.0","d":"2026-12-04","t":"课程表全面升级：我的课表 / 全校课表双主标签，周视图与列表视图、今日课程与下一节倒计时、官方作息与假期倒计时、今日空闲时段；修复单双周分段记录被去重吞掉导致本周有课却显示没课的缺陷；教务处通知/校历/课程总表/贴吧数据全量刷新。","te":"Timetable overhaul: personal & school-wide tabs, weekly grid and list views, today courses, next-class countdown, official period times, break countdown and free-slot hints; fixed odd/even week segments being deduplicated away; refreshed all public data from the academic affairs office."},
  {"v":"v1.7.16","d":"2026-11-05","t":"版本面一致性修复：README 头部与版本表补齐 v1.7.12~1.7.16 五条（曾漂移 5 个版本）。"},
   {"v":"v1.7.15","d":"2026-10-20","t":"版本历史规范化：编年史迁移为数据数组（版本号/日期/「大版本」徽标），semver 降序、8 条/页分页；公告中心补齐大版本与重点更新说明；修复分类页应用名被挤压隐藏（补上缺失的标题容器），移动端改为两列竖版卡片。","te":"Changelog normalized into a data array with dates and milestone badges, semver-sorted with 8-per-page pagination; announcements backfilled for major releases; fixed category tiles hiding app names."},
  {"v":"v1.7.14","d":"2026-10-20","t":"夜间模式徽标修正：底色与边框压暗，品牌字切换鎏金（替代上一版整底换金的方案）。"},
  {"v":"v1.7.13","d":"2026-10-20","t":"修复左上角品牌徽标点击不回首页（内联处理漏写调用括号）；徽标改版为深蓝底白字，夜间模式自动切换鎏金配色。"},
  {"v":"v1.7.12","d":"2026-10-20","t":"首页减负：首页网格只留实用功能并按日频排序，换校向导/移植/演示向页面沉入分类最底「关于」组（搜索仍可达）。"},
  {"v":"v1.7.11","d":"2026-10-19","t":"Agent 新工具：内联计算器（纯算式直出结果）、「帮我做决定」随机抽选、相对时间快速提醒入提醒中心；Ctrl+K/Alt+A 全局唤起；番茄钟/绩点直达意图。"},
  {"v":"v1.7.10","d":"2026-10-18","t":"Agent 智能升级：复合指令拆句执行、时段感知建议、近似意图「猜你想说」、未命中话术本机看板；本地存储键统一中立命名自动迁移。"},
  {"v":"v1.7.1","d":"2026-10-15","t":"备份与恢复：记账数据可导出 JSON 自行保管、清缓存/换设备后导入恢复（追加去重 + 整体替换双模式）；新增预算页真机冒烟 12 项与部署前端单测门禁。"},
  {"v":"v1.7.0","d":"2026-10-15","t":"生活费预算引擎：新增共享统计内核（稳健月均 / 剔除进行中当月 + 跑量外推 / 加权分类占比 / 样本置信度 / 趋势预测 / 订阅体检 / 占比一键配平）；账单导入扩展银行通用流水与独立收入词表。"},
  {"v":"v1.6.21","d":"2026-10-15","t":"账单导入修复：pdfjs 改为按需加载 + 同版本本地 worker，Budget 分包 599KB→127KB。"},
  {"v":"v1.6.20","d":"2026-10-12","t":"冗余精简：徽章计数单一化为前端直连 GitHub，删除网关 gh-count 死路径。"},
  {"v":"v1.6.19","d":"2026-10-12","t":"gh-count 全网评论计数端点：Wiki 徽章显示 GitHub 评论数（本地评论未上线不再显 0）。"},
  {"v":"v1.6.18","d":"2026-10-12","t":"GitHub 评论敏感词巡检：管理员一键扫 Discussions 最新内容命中站内词表，直达处置。"},
  {"v":"v1.6.17","d":"2026-10-11","t":"评论网关：管理员删除评论多级子孙收敛加固（孙级楼中楼不再悬空）。"},
  {"v":"v1.6.16","d":"2026-10-11","t":"评论网关：删除自己的评论 owner 鉴权 API + GET 防盗删过滤（配套 Wiki 评论增强）。"},
  {"v":"v1.6.15","d":"2026-10-11","t":"视觉走查：私信空态一行/洞察柱防挤出/Wiki 卡按钮一行/顶栏短名（真机截图 22 张肉眼审查）。"},
  {"v":"v1.6.14","d":"2026-10-11","t":"复盘修复：gen_kb_nav 逐行解析加固 + 单测周日边界公式修正（24/0）。"},
  {"v":"v1.6.13","d":"2026-10-10","t":"防复发门禁：kb-nav 新鲜度 + i18n 键对等 + COMMUNITY_DATA 测试隔离 + crosscheck/sync-diff 脚本 + 375 全应用扫描。"},
  {"v":"v1.6.12","d":"2026-10-10","t":"智能体知识库重生成（80→104 条）+ QDU-Wiki kb 交叉审计零失效 + faq 出处页名修正。"},
  {"v":"v1.6.11","d":"2026-10-09","t":"不蒜子第三方实时统计：首页「关于本站」访问统计卡新增 busuanzi 实时行（首页浏览/站点浏览/站点访客），按页面路径独立计数，失败优雅降级。"},
  {"v":"v1.6.10","d":"2026-10-09","t":"i18n/E2E/收尾：姊妹仓全应用注册表英文字段 + 浏览器 E2E 脚本 + 树形回复视图切换 + 多草稿箱 UI + RichEditor 进私信。"},
  {"v":"v1.6.9","d":"2026-10-09","t":"智能体高级感：富文本渲染/语音播报/ICS日历+8新工作流；Wiki知识图谱/纠错看板/阅读包/PWA。"},
  {"v":"v1.6.8","d":"2026-10-09","t":"代码治理：草稿统一/洞察去重/统一出口/测试脚手架统一/审计零告警。"},
  {"v":"v1.6.7","d":"2026-10-09","t":"暗门口令先验后开 + 用户面去管理字样 + 裸解析加固 + 定时器清理。"},
  {"v":"v1.6.6","d":"2026-10-09","t":"管理端入口鉴权修复（/admin 绝对路径改 adminUrl）+ 评论区整容由 Wiki 侧承接。"},
  {"v":"v1.6.5","d":"2026-10-09","t":"Supabase 开箱共享：仓库缺省配置 + 云网并集不断存量 + loadPosts 重构。"},
  {"v":"v1.6.4","d":"2026-10-09","t":"技能数据看板 + 帖子详情抽屉 + 发布完整性门禁进CI + Wiki 死链清零。"},
  {"v":"v1.6.3","d":"2026-10-08","t":"管理端线上可用：/admin 跳转垫片进包 + 云端直连模式（看帖删帖）+ console 垫片。"},
  {"v":"v1.6.2","d":"2026-10-08","t":"全局渲染保险：模板运行时错误显式报错盒，不再静默白屏。","te":"Global render guard: template errors show a message box instead of a blank page."},
  {"v":"v1.6.1","d":"2026-10-08","t":"智能体交互升级：上下文追问、主动问候、打字机回复、专属追问 chips；/admin 跳转垫片。","te":"Smarter agent: context follow-ups, proactive greeting, typewriter replies, per-workflow chips; /admin redirect shim."},
  {"v":"v1.6.0","tag":"大版本","d":"2026-10-08","t":"冲奖大版本：找实习/活动报名/报修三工作流、画像推送、招聘板块、对比/飞轮/移植/画像五应用、AI 评论治理。","te":"National-prize push: 3 new agent workflows, profile push, jobs board, compare/flywheel/transplant/profile apps, AI comment governance."},
  {"v":"v1.5.0","tag":"大版本","d":"2026-10-08","t":"在线化大版本：路由懒加载（首屏 3 倍）、网关地址一键切换、数据管家、私信+番茄钟、SSE 退避、Docker/Render 部署物、E2E 场景包 10/10。","te":"Online-ready: lazy routes (3x first load), API base switch, Data Manager, DM + Focus apps, SSE backoff, Docker/Render deploy, E2E scenes 10/10."},
  {"v":"v1.4.1","d":"2026-10-08","t":"技能市场、信任等级徽章、课表导入器、智能体介绍页、草稿保存、AI 帖子摘要。","te":"Skill market, trust levels & badges, course importer, about-agent page, drafts, AI summary."},
  {"v":"v1.4.0","tag":"大版本","d":"2026-10-08","t":"对话式智能体 × 超级论坛：27 工作流一句话办事、BM25 知识层、12 分区论坛、隐秘管理台。","te":"Conversational agent x super forum: 27 workflows, BM25 knowledge, 12-partition forum, hidden console."},
  {"v":"v1.3.24","d":"2026-10-08","t":"换校 bat 启动器 + 网站工坊：表单编辑、样式实时生效、生成 site.js。","te":"Rebrand .bat launcher + site workshop: form editing, live styles, site.js generator."},
  {"v":"v1.3.23","d":"2026-10-08","t":"BM25 知识层、FAQ 30、四白皮书与 27 剧本、冒烟测试与防卡执行器。","te":"BM25 knowledge layer, FAQ 30, four whitepapers & 27 playbooks, smoke tests."},
  {"v":"v1.3.22","d":"2026-10-08","t":"超级论坛（12 分区/悬赏投票资源/积分广告位）+ 三新应用。","te":"Super forum (12 partitions, bounty/vote/resource, points & ads) + 3 new apps."},
  {"v":"v1.3.21","d":"2026-10-07","t":"智能体 v2（三模式/计划卡/计时/命令面板）+ 社区安全治理。","te":"Agent v2 (3 modes, plan cards, timer, command palette) + community security."},
  {"v":"v1.3.20","d":"2026-10-07","t":"智能体首版：对话入口、40+ 意图、13 工作流、评论网关。","te":"Agent first release: chat entry, 40+ intents, 13 workflows, comment gateway."},
  {"v":"v1.3.19","t":"全站新手引导系统：TourOverlay 覆盖层、19 页步骤、localStorage 记忆。","te":"Site-wide onboarding tour: overlay, 19 pages, localStorage memory."},
  {"v":"v1.3.18","d":"2026-08-25","t":"中英文切换：顶部栏一键切换，首页/校历/分类等核心页面全英文，底部导航同步，模块化 i18n 架构（src/i18n/）。","te":"Bilingual toggle: one-click EN/CN switch, core pages fully translated, modular i18n."},
  {"v":"v1.3.17","d":"2026-08-25","t":"校历原图预览：每学年校历本地预览（按钮/下拉/拖动滑动切换 + 丝滑滑动动画），全屏查看器支持缩放平移与键盘翻页，附 PDF 原件直链。","te":"Calendar preview: local image preview per year, fullscreen viewer with zoom/drag/swipe, PDF link."},
  {"v":"v1.3.16","d":"2026-08-24","t":"全局搜索索引：首页/分类页搜索升级为「应用名 + 别名关键词 + 功能点」三层匹配，支持多词组合与命中标签展示。","te":"Global search index: app name + alias keywords + feature points, multi-word matching."},
  {"v":"v1.3.15","d":"2026-08-22","t":"计数服务降耗（轻量接口/数据瘦身/会话节流）与点赞跨浏览器同步修复。","te":"Counter optimization (lightweight API, throttling) + cross-browser like sync fix."},
  {"v":"v1.3.14","d":"2026-08-19","t":"首页公告（部署与安全说明）、顶部栏移动端适配、点赞交互调整。","te":"Homepage announcements, mobile header fixes, like interaction tweaks."},
  {"v":"v1.3.13","d":"2026-08-19","t":"点赞系统：首页/各应用点赞与计数，同本站舆情计数服务。","te":"Like system: per-app likes with counter service."},
  {"v":"v1.3.12","d":"2026-08-19","t":"收支分析增强：结余负半轴、收入构成/收入商户、明细大分类、Excel 分析导出、建行导入增强。","te":"Enhanced analytics: negative balance axis, income breakdown, Excel export, CCB import."},
  {"v":"v1.3.8","tag":"–v1.3.11","d":"2026-08-19","t":"专业版图表、数据/舆情统计页、工具与分类、饼图与折线展示体系优化。","te":"Pro charts, analytics pages, pie/line display system, tool & category optimization."},
  {"v":"v1.3.5","tag":"–v1.3.7","d":"2026-08-19","t":"生活费全面升级：微信/支付宝/建行账单导入、模拟三合一、批量记账、成就墙与彩蛋、默哀模式、专业版。","te":"Budget upgrade: WeChat/Alipay/CCB import, simulator, achievements, pro version."},
  {"v":"v1.3.4","d":"2026-08-18","t":"独立访客统计修正：UV 去重改访客 ID。","te":"Visitor stats fix: UV dedup via visitor ID."},
  {"v":"v1.3.3","d":"2026-08-18","t":"代码质量加固：真实 Bug 修复、公共组件抽取、tieba 对齐手机版。","te":"Code quality: real bug fixes, shared components, Tieba mobile alignment."},
  {"v":"v1.3.2","d":"2026-08-18","t":"深色模式全面修复 + 系列 Bug 修复。","te":"Dark mode fixes + series bug fixes."},
  {"v":"v1.3.1","d":"2026-08-17","t":"校领导测试：35 题多维比对。","te":"Leader test: 35-question multi-dimensional matching."},
  {"v":"v1.3.0","d":"2026-08-17","t":"本站舆情：多维访问统计可视化。","te":"Site analytics: multi-dimensional visit statistics."},
  {"v":"v1.2.1","tag":"–v1.2.10","d":"2026-08-17","t":"系列维护迭代：数据洞察与课表性能、贴吧舆情图表化、校园邮箱、官网改造等。","te":"Maintenance: insights, timetable perf, Tieba charts, campus email, portal revamp, etc."},
  {"v":"v1.2.0","d":"2026-08-17","t":"课程表分页、数据洞察分布科学化、奖学金金额校准、贡献者墙上线。","te":"Timetable pagination, data insights, scholarship calibration, contributors wall."},
  {"v":"v1.1.1","d":"2026-08-17","t":"社区 PR #1（huanuyn）：修复课程接口解析路径、美食轮盘指针偏差。","te":"Community PR #1 (huanuyn): fix course API path & food wheel pointer."},
  {"v":"v1.1.0","d":"2026-08-17","t":"数据链路附带列、贴吧舆情、官网分类等多项功能迭代。","te":"Data pipeline, Tieba sentiment, college portal grouping, and more."}
]
const LOG_PAGE = 8
const logPageIdx = ref(0)
const logPages = computed(() => Math.ceil(CHANGELOG.length / LOG_PAGE))
const logPage = computed(() => CHANGELOG.slice(logPageIdx.value * LOG_PAGE, (logPageIdx.value + 1) * LOG_PAGE))

/** GitHub 头像直链（公开头像无需 API key），避免 github.com 302 链路波动 */
function avatarOf(c) {
  return `https://avatars.githubusercontent.com/${c.login}?size=96`
}

const broken = reactive(new Set())
function markBroken(c) {
  broken.add(c.login)
}

function fontOf(w) {
  return 18 + Math.round(w * 14)
}

function hueOf(i) {
  return 200 + i * 60
}
</script>

<template>
  <div class="view-top">
    <button class="back-btn" @click="emit('back')">{{ t('common.back') }}</button>
    <div class="view-title">{{ t('contributors.title') }}</div>
    <div class="view-sub">{{ t('contributors.subFull') }}</div>
  </div>

  <div class="panel" style="margin-bottom:16px;">
    <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
      <span style="font-size:30px;">🏆</span>
      <div style="flex:1;min-width:200px;">
        <div style="font-weight:700;font-size:14px;">{{ t('contributors.communityTitle') }}</div>
        <div class="muted" style="font-size:12px;margin-top:2px;">
          {{ t('contributors.communityDesc') }}
        </div>
      </div>
    </div>
  </div>

  <div class="cloud panel">
    <a
      v-for="(c, i) in contributors"
      :key="c.name"
      class="cloud-item"
      :href="c.url"
      target="_blank"
      rel="noopener"
      :style="{ fontSize: fontOf(c.weight) + 'px', '--hue': hueOf(i) }"
    >
      <img
        v-if="c.login && !broken.has(c.login)"
        class="cloud-avatar"
        :src="avatarOf(c)"
        alt=""
        referrerpolicy="no-referrer"
        @error="markBroken(c)"
      />
      <span v-else class="cloud-emoji">{{ c.emoji }}</span>
      <span class="cloud-name">{{ c.name }}</span>
      <span class="cloud-role">{{ lang === 'en' && c.roleEn ? c.roleEn : c.role }}</span>
    </a>
  </div>

  <div class="panel" style="margin-top:16px;">
    <div class="section-title" style="margin:0 0 10px;"><span class="bar"></span>{{ t('contributors.community') }}</div>
    <ul class="changelog">
      <li v-for="e in logPage" :key="e.v">
        <b>{{ e.v }}</b><span v-if="e.tag" class="cl-tag">{{ e.tag }}</span><span v-if="e.d" class="cl-date">{{ e.d }}</span> — {{ lang === 'en' && e.te ? e.te : e.t }}
      </li>
    </ul>
    <div class="cl-pager" v-if="logPages > 1">
      <button type="button" class="cl-btn" :disabled="logPageIdx === 0" @click="logPageIdx--">‹ {{ lang === 'en' ? 'Prev' : '上一页' }}</button>
      <span class="cl-info">{{ logPageIdx + 1 }} / {{ logPages }}</span>
      <button type="button" class="cl-btn" :disabled="logPageIdx >= logPages - 1" @click="logPageIdx++">{{ lang === 'en' ? 'Next' : '下一页' }} ›</button>
    </div>
    <p class="muted" style="font-size:12px;margin-top:10px;">
      {{ t('contributors.fullHistory') }} <a href="https://github.com/IceofTea/QDU-Nav/blob/main/README.md" target="_blank" rel="noopener">{{ t('contributors.fullHistoryEnd') }}</a>。
    </p>
    <p class="muted" style="font-size:12px;margin-top:6px;">
      {{ t('contributors.wantJoin') }}
      <a href="https://github.com/IceofTea/QDU-Nav" target="_blank" rel="noopener">QDU-Nav</a>
      {{ t('contributors.wantJoinEnd') }}
    </p>
  </div>
</template>

<style scoped>
.cloud {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 14px;
  padding: 28px 16px;
  min-height: 220px;
}
.cloud-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  max-width: 250px;
  padding: 14px 16px 12px;
  border-radius: 16px;
  color: #fff;
  text-decoration: none;
  background: linear-gradient(135deg, hsl(var(--hue) 65% 45%), hsl(calc(var(--hue) + 30) 65% 60%));
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.14);
  transition: transform 0.18s ease, box-shadow 0.18s ease;
  text-align: center;
}
.cloud-item:hover {
  transform: translateY(-4px) scale(1.05);
  box-shadow: 0 12px 26px rgba(0, 0, 0, 0.2);
}
.cloud-avatar {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.75);
  object-fit: cover;
  flex: none;
}
.cloud-emoji { font-size: 26px; }
.cloud-name {
  font-weight: 800;
  font-size: 15px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 100%;
}
.cloud-role {
  font-size: 11px;
  opacity: 0.95;
  line-height: 1.5;
  white-space: normal;
  max-width: 220px;
  word-break: break-word;
}
.changelog {
  margin: 0;
  padding-left: 20px;
  font-size: 13px;
  line-height: 1.8;
  color: var(--text);
}
.changelog a {
  color: var(--primary, #1b66c9);
}
.cl-tag {
  display: inline-block;
  margin-left: 6px;
  padding: 0 7px;
  font-size: 10px;
  font-weight: 700;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.14);
  color: #d97706;
  vertical-align: 1px;
}
.cl-date { margin-left: 8px; font-size: 11px; color: var(--text-sub); }
.cl-pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed var(--border);
}
.cl-btn {
  padding: 5px 14px;
  font-size: 12.5px;
  font-weight: 600;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--card, #fff);
  color: var(--primary);
  cursor: pointer;
  font-family: inherit;
}
.cl-btn:disabled { opacity: 0.4; cursor: default; }
.cl-btn:not(:disabled):hover { border-color: var(--primary); }
.cl-info { font-size: 12px; color: var(--text-sub); }
</style>