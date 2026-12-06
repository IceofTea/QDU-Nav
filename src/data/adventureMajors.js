/**
 * 青大模拟器 · 完整版基础数据
 * ---------------------------------------------------------------------------
 * 专业 / 入学年级 / 8 学期结构 / 属性定义。
 * 专业校区与博士点按青岛大学官网、QDU-Wiki 学院页公开信息整理；
 * 游戏内为叙事简化，具体招生与学位授予以当年官方文件为准。
 */

export const DETAIL_ATTRS = [
  { k: 'study', n: '学业', e: '📚', c: '#1b66c9' },
  { k: 'social', n: '社交', e: '🤝', c: '#b45309' },
  { k: 'body', n: '体力', e: '🏃', c: '#0f766e' },
  { k: 'mind', n: '心态', e: '🌤️', c: '#7c3aed' },
  { k: 'skill', n: '技能', e: '🛠️', c: '#b63a46' },
  { k: 'experience', n: '阅历', e: '🧭', c: '#0891b2' },
  { k: 'anxiety', n: '焦虑', e: '😰', c: '#be123c' }
]

export const DETAIL_MAJORS = [
  {
    id: 'cs',
    name: '计算机科学与技术',
    college: '计算机科学技术学院',
    campus: '金家岭（大一）→ 浮山（大二起）',
    phd: 'full',
    master: '计算机科学与技术一级学科硕士 + 电子信息（计算机技术 / 软件工程 / 人工智能）专硕',
    phdNote: '本校有计算机科学与技术一级学科博士点（2025 年起按一级招生），可直博 / 读博；电子信息博士专业学位也覆盖计算机技术、人工智能等方向',
    tags: ['代码', 'AI', '大厂'],
    desc: '图灵班、算法协会、ACM/蓝桥杯；实习去海信、海尔、歌尔，或挤早高峰去大厂。',
    bonus: { study: 2, skill: 8 },
    routes: ['bigco', 'kaoyan_self', 'kaoyan_out', 'startup']
  },
  {
    id: 'clinical',
    name: '临床医学',
    college: '青岛医学院',
    campus: '浮山校区（医学部；部分教学环节在松山）',
    phd: 'pro',
    terms: 10,
    degree: '五年制',
    master: '临床医学一级学科硕士 + 临床医学博士专业学位（专博）',
    phdNote: '本校有临床医学一级学科博士点和临床医学博士专业学位，可读学术型博士或专博；规培与读博要提前规划',
    tags: ['医学', '规培', '附院', '五年制'],
    desc: '解剖、诊断、见习、实习、规培；青大附院与 12 所附属医院是主场。临床医学本科五年，大五整年临床轮转。',
    bonus: { study: 6, body: 2, mind: 2 },
    routes: ['doctor', 'phd_self', 'kaoyan_self']
  },
  {
    id: 'textile',
    name: '纺织工程',
    college: '纺织服装学院',
    campus: '浮山校区',
    phd: 'full',
    master: '纺织科学与工程一级学科硕士 + 材料与化工（纺织工程）专硕',
    phdNote: '本校有纺织科学与工程一级学科博士点，可直博 / 读博',
    tags: ['纺织', '材料', '服装'],
    desc: '青大老牌特色：面料设计、纺织材料、服装周；实验室与工厂实习都不缺。',
    bonus: { body: 2, skill: 6 },
    routes: ['textile', 'phd_self', 'kaoyan_self']
  },
  {
    id: 'auto',
    name: '自动化',
    college: '自动化学院',
    campus: '浮山校区',
    phd: 'related',
    master: '控制科学与工程一级学科硕士 + 电子信息（控制工程）专硕',
    phdNote: '本校无控制科学与工程一级博士点，可跨系统科学（0711）读博；本专业以硕士培养为主',
    tags: ['机器人', '控制', '电网'],
    desc: '机器人、控制、嵌入式；实验室通宵调车，毕业去电网或智能制造。',
    bonus: { study: 2, skill: 6 },
    routes: ['auto', 'grid', 'kaoyan_self']
  },
  {
    id: 'law',
    name: '法学',
    college: '法学院',
    campus: '金家岭校区',
    phd: 'none',
    master: '法学一级学科硕士 + 法律硕士（JM）',
    phdNote: '本校无法学一级学科博士点；可读法律硕士，读博需考外校',
    tags: ['法考', '考公', '律师'],
    desc: '模拟法庭、法律援助、法考；背最厚的书，考最难的试。',
    bonus: { study: 5, social: 4 },
    routes: ['lawyer', 'civil', 'kaoyan_self']
  },
  {
    id: 'econ',
    name: '经济学',
    college: '经济学院',
    campus: '金家岭校区',
    phd: 'full',
    master: '应用经济学一级学科博士点 + 理论经济学一级学科硕士 + 金融 / 应用统计 / 保险专硕',
    phdNote: '本校有应用经济学一级学科博士点，可读博；理论经济学以硕士培养为主',
    tags: ['金融', '银行', '考公'],
    desc: '宏微观、计量、券商银行实习；有人炒股，有人考公，有人继续读。',
    bonus: { study: 3, social: 4 },
    routes: ['civil', 'econ', 'kaoyan_self']
  },
  {
    id: 'chinese',
    name: '汉语言文学',
    college: '文学与新闻传播学院',
    campus: '金家岭校区',
    phd: 'none',
    master: '中国语言文学一级学科硕士 + 学科教学（语文）教育硕士',
    phdNote: '本校无中国语言文学一级学科博士点；可读学科教学（语文）教育硕士，读博需考外校',
    tags: ['师范', '媒体', '考公'],
    desc: '古代文学、现当代、写作；师范方向考编，非师范去媒体或考公。',
    bonus: { study: 4, mind: 4 },
    routes: ['teacher', 'media', 'civil']
  },
  {
    id: 'english',
    name: '英语',
    college: '外语学院',
    campus: '金家岭校区',
    phd: 'none',
    master: '外国语言文学一级学科硕士 + 翻译硕士（MTI）',
    phdNote: '本校无外国语言文学一级学科博士点；可读翻译硕士，读博需考外校',
    tags: ['翻译', '外贸', '教师'],
    desc: '精读、口语、翻译比赛；有人去外贸公司，有人考教师编，有人出国。',
    bonus: { study: 3, social: 5 },
    routes: ['teacher', 'media', 'kaoyan_out']
  },
  {
    id: 'math',
    name: '数学与应用数学',
    college: '数学与统计学院',
    campus: '浮山校区',
    phd: 'full',
    master: '数学一级学科博士点 + 学科教学（数学）教育硕士',
    phdNote: '本校有数学一级学科博士点，可直博 / 读博；师范方向另有学科教学（数学）专硕',
    tags: ['建模', '转码', '教师'],
    desc: '数学分析、高等代数、数学建模；转码、读研、当老师都是常见去向。',
    bonus: { study: 7, mind: 2 },
    routes: ['teacher', 'kaoyan_self', 'bigco']
  },
  {
    id: 'material',
    name: '材料科学与工程',
    college: '材料科学与工程学院',
    campus: '金家岭（大一）→ 浮山（大二起）',
    phd: 'full',
    master: '材料科学与工程一级学科博士点 + 材料与化工专硕',
    phdNote: '本校有材料科学与工程一级学科博士点，可直博 / 读博',
    tags: ['新能源', '半导体', '实验室'],
    desc: '高分子、复合材料、电池；实验室里烧炉子，毕业去新能源或半导体。',
    bonus: { study: 4, skill: 4 },
    routes: ['material', 'phd_self', 'kaoyan_self']
  },
  {
    id: 'pharm',
    name: '药学',
    college: '青岛医学院',
    campus: '浮山校区（医学部；部分教学环节在松山）',
    phd: 'full',
    master: '药学一级学科博士点 + 药学硕士（专硕）',
    phdNote: '本校有药学一级学科博士点（学术型）；另有生物与医药博士专业学位可跨方向',
    tags: ['药企', '医院', '研发'],
    desc: '药物化学、药理学、药剂学；去医院药房、药企研发或继续读。',
    bonus: { study: 5, skill: 3 },
    routes: ['pharm', 'kaoyan_self', 'civil']
  },
  {
    id: 'electrical',
    name: '电气工程及其自动化',
    college: '电气工程学院',
    campus: '金家岭校区（报到；以入学当年安排为准）',
    phd: 'none',
    master: '电气工程一级学科硕士 + 能源动力（电气工程）专硕',
    phdNote: '本校无电气工程一级学科博士点；可读电气工程硕士，读博需考外校',
    tags: ['电网', '电气', '工程'],
    desc: '电路、电机、电力系统；国家电网、发电集团、电气设备企业是主路线。',
    bonus: { body: 2, skill: 6 },
    routes: ['grid', 'kaoyan_out', 'civil']
  },
  {
    id: 'edu',
    name: '小学教育',
    college: '教育科学学院',
    campus: '浮山校区',
    phd: 'none',
    master: '教育学一级学科硕士 + 教育硕士（小学教育）',
    phdNote: '本校无教育学一级学科博士点；可读教育硕士，读博需考外校',
    tags: ['教师编', '师范', '孩子王'],
    desc: '教育学、心理学、教学法；实习进小学，毕业考教师编。',
    bonus: { social: 5, mind: 4 },
    routes: ['teacher', 'civil', 'kaoyan_out']
  },
  {
    id: 'music',
    name: '音乐学',
    college: '艺术学院',
    campus: '浮山校区',
    phd: 'none',
    master: '艺术学一级学科硕士 + 音乐硕士（MFA）',
    phdNote: '本校无音乐类博士点；可读音乐硕士，读博需考外校',
    tags: ['琴房', '演出', '艺术'],
    desc: '琴房、排练厅、毕业音乐会；有人当老师，有人做演出，有人做自媒体。',
    bonus: { social: 4, mind: 5 },
    routes: ['artist', 'teacher', 'media']
  }
]

export const DETAIL_YEARS = [
  {
    id: 0, label: '默认 · 青大版', span: '不限入学年份', nostalgia: false, default: true,
    note: '不绑定具体入学年份：时事、怀旧与年份限定事件较少，但食堂、楼宇、社团、期末、节日、经济、专业线与校园传说照常丰富出现。想体验空调、核酸、校易行等真实时间线，再选具体年级。',
    events: []
  },
  {
    id: 2018, label: '2018 级', span: '2018–2022', nostalgia: true,
    note: '疫情前入学，大二下学期撞上居家网课，毕业季云答辩；上合峰会志愿者是入学前的夏天。',
    events: ['nostalgia_summit', 'nostalgia_online', 'nostalgia_lockdown', 'nostalgia_cloud']
  },
  {
    id: 2019, label: '2019 级', span: '2019–2023', nostalgia: true,
    note: '大一下遇到疫情，核酸、网课、封校、解封全赶上了；毕业时生活已慢慢回正。',
    events: ['nostalgia_nucleic', 'nostalgia_online', 'nostalgia_lockdown', 'nostalgia_unlock', 'tour_shilaoren']
  },
  {
    id: 2020, label: '2020 级', span: '2020–2024', nostalgia: true,
    note: '高考延期一个月，戴着口罩入学；大学前两年和核酸、健康码深度绑定。',
    events: ['nostalgia_gaokao', 'nostalgia_nucleic', 'nostalgia_lockdown', 'nostalgia_unlock', 'tour_shilaoren']
  },
  {
    id: 2021, label: '2021 级', span: '2021–2025', nostalgia: true,
    note: '核酸常态化、封校与解封都经历；大四时听说要装空调，2025 年 9 月正式安装时已经毕业。考研本校留下的研究生才吹上，其他人只能在群里吐槽。',
    events: ['nostalgia_nucleic', 'nostalgia_online', 'nostalgia_unlock', 'nostalgia_ac_wait', 'nostalgia_ac_grad', 'tour_shilaoren']
  },
  {
    id: 2022, label: '2022 级', span: '2022–2026', nostalgia: true,
    note: '入学不久就封校，年末迎来解封；大四上终于等到 7566 台空调装进宿舍。',
    events: ['nostalgia_nucleic', 'nostalgia_lockdown', 'nostalgia_unlock', 'nostalgia_ac', 'tour_shilaoren']
  },
  {
    id: 2023, label: '2023 级', span: '2023–2027', nostalgia: false,
    note: '后疫情入学，社团、实习、比赛全面恢复；大三赶上宿舍空调全覆盖。',
    events: ['now_ai', 'now_subway', 'now_ac']
  },
  {
    id: 2024, label: '2024 级', span: '2024–2028', nostalgia: false,
    note: '新宿舍建设推进，AI 工具进课堂；大二时宿舍装上了空调。',
    events: ['now_ai', 'now_dorm_build', 'now_ac']
  },
  {
    id: 2025, label: '2025 级', span: '2025–2029', nostalgia: false,
    note: '7566 台空调装完，宿舍全覆盖；你入学时，青大已经告别没空调的时代。',
    events: ['now_ai', 'now_ac', 'now_dorm_build']
  }
]

export const DETAIL_STAGES = [
  { i: 1, label: '大一上', short: '大一小上', fixed: ['s1_start', 's1_clubs', 's1_dorm', 's1_final', 'r_tieba_join'] },
  { i: 2, label: '大一下', short: '大一小下', fixed: ['s1b_return', 's1b_spring', 's1b_club', 's1b_final'] },
  { i: 3, label: '大二上', short: '大二小上', fixed: ['s2_move', 's2_major', 's2_lab', 's2_final', 'now_ac'] },
  { i: 4, label: '大二下', short: '大二小下', fixed: ['s2b_return', 's2_contest', 's2_love', 's2b_final'] },
  { i: 5, label: '大三上', short: '大三小上', fixed: ['s3_intern', 's3_future', 's3_cert', 's3_final', 'now_ac'] },
  { i: 6, label: '大三下', short: '大三小下', fixed: ['s3b_return', 's3_summer_camp', 's3_pressure', 's3_choice'] },
  { i: 7, label: '大四上', short: '大四小上', fixed: ['s4_thesis', 's4_job', 's4_kaoyan', 's4_exam'] },
  { i: 8, label: '大四下', short: '大四小下', fixed: ['s4b_return', 's4_defense', 's4_trip', 's4_grad'] },
  { i: 9, label: '大五上', short: '大五上', fixed: ['m_clinical_rotation', 'm_rotation2', 'm_rotation3', 'm_rotation4'] },
  { i: 10, label: '大五下', short: '大五下', fixed: ['m_return', 'm_review', 'm_match_prep', 'm_clinical_match'] }
]

/** 普通专业 8 学期；临床医学本科五年，10 学期。 */
export function totalStagesFor(majorId) {
  return majorById(majorId)?.terms === 10 ? 10 : 8
}

export function stagesForMajor(majorId) {
  return DETAIL_STAGES.slice(0, totalStagesFor(majorId))
}

/** 兼容旧代码的默认值；新逻辑请用 totalStagesFor(majorId)。 */
export const DETAIL_TOTAL_STAGES = 8

export function majorById(id) {
  return DETAIL_MAJORS.find((m) => m.id === id) || DETAIL_MAJORS[0]
}

export function yearById(id) {
  return DETAIL_YEARS.find((y) => y.id === Number(id)) || DETAIL_YEARS[0]
}

/** 专业读博资格：full=有博士点，pro=博士专业学位，related=可跨方向，none=需外校 */
export function phdEligible(major) {
  return !!major && (major.phd === 'full' || major.phd === 'pro' || major.phd === 'related')
}

export function phdLabel(major) {
  if (!major) return ''
  if (major.phd === 'full') return '本校有博士点'
  if (major.phd === 'pro') return '本校有博士专业学位'
  if (major.phd === 'related') return '可跨方向读博'
  return '本校无博士点'
}

export function masterLabel(major) {
  return major?.master || '硕士点信息以当年招生目录为准'
}

/** 硕士点等级：full=一级学科硕士，pro=仅专业学位，none=无 */
export function masterEligible(major) {
  return !!major && !!major.master
}
