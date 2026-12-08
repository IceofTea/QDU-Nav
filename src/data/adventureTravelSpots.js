/**
 * 青大模拟器 · 青岛旅行图鉴
 * ---------------------------------------------------------------------------
 * 每个存档独立记录 `state.travelSpots`。法定假日、寒暑假选择「留青走走」时
 * 从图鉴里抽 4 个地点，玩家挑一个去；同一地点可以重复去，但只有第一次计入图鉴。
 * 图鉴集齐 18 个地点后，会优先触发「青岛地图的最后一块」彩蛋结局。
 */

export const TRAVEL_GROUPS = [
  { id: 'coast', label: '海岸线', emoji: '🌊' },
  { id: 'oldtown', label: '老城', emoji: '🏛️' },
  { id: 'mountain', label: '山海', emoji: '⛰️' },
  { id: 'night', label: '夜与烟火', emoji: '🌃' },
  { id: 'museum', label: '馆与乐园', emoji: '🎡' }
]

export const TRAVEL_SPOTS = [
  {
    id: 'zhanqiao', name: '栈桥', group: 'coast', cost: 0,
    e: { mind: 3, experience: 3, body: 1 },
    note: '海鸥从你手边掠过去，翅膀带起一阵咸味的风。你沿着回澜阁走了一圈，觉得青岛终于有了具体的形状。',
    desc: '冬天的栈桥属于海鸥。你举着一袋面包站在栏杆边，它们从海面俯冲上来，精准地叼走，又头也不回地飞远。回澜阁的琉璃瓦被海风吹得发亮，你忽然明白，青岛的浪漫不是滤镜，是风真的很大。'
  },
  {
    id: 'badaguan', name: '八大关', group: 'coast', cost: 0,
    e: { mind: 4, experience: 3, body: 2 },
    note: '你们在每条以关隘命名的路上慢慢走，梧桐叶落在肩上，谁都没提下周的考试。',
    desc: '韶关路的碧桃、居庸关路的银杏、临淮关路的海棠，八大关把四季拆成了一条条安静的路。老别墅的院墙里伸出一枝蔷薇，拍婚纱照的人占了半个路口。你从海边一路走到花石楼，觉得这里的時間比别处慢半拍。'
  },
  {
    id: 'mayfourth', name: '五四广场 · 奥帆中心', group: 'coast', cost: 20,
    e: { mind: 4, experience: 4, social: 2 },
    note: '灯光从楼体上一轮轮铺开，海面被染成蓝色。你和人群一起“哇”了一声。',
    desc: '晚上七点半，五四广场的楼体灯光秀准时亮起。红色的“五月的风”在人群头顶旋转，奥帆中心的桅杆一排排伸向天空。你挤在栏杆边，海风把手机吹得发烫。灯光熄掉以后，人群慢慢散开，你才发现自己一直没舍得走。'
  },
  {
    id: 'xiaomai', name: '小麦岛', group: 'coast', cost: 0,
    e: { mind: 5, experience: 4, body: 1 },
    note: '你们坐在草坡上看日落，有人弹吉他，有人放风筝，有人什么都不做。',
    desc: '小麦岛是一个适合把时间浪费掉的地方。草坡上坐着看海的人，礁石边有人拍婚纱照，风把风筝线拉得笔直。日落的时候，整座岛被染成橘色，你忽然想起一句很俗的话：年轻真好。俗，但当时确实是这么想的。'
  },
  {
    id: 'shilaoren', name: '石老人', group: 'coast', cost: 10,
    e: { mind: 5, experience: 4, body: 1 },
    note: '凌晨四点的海边冷得发抖，太阳从海平面跳出来时，你们谁都没说话。',
    desc: '为了看日出，你们四点从宿舍出发。石老人海水浴场的沙滩上已经站了不少人，所有人的镜头都朝着同一个方向。太阳出来得比想象中快，海面一下子亮了。你回头看了看室友，他们的脸被照得发红，像刚跑完步。'
  },
  {
    id: 'goldenbeach', name: '金沙滩', group: 'coast', cost: 60,
    e: { mind: 5, experience: 4, body: 2 },
    note: '沙子细得像面粉，你们光脚跑了一下午，回学校时鞋里还能倒出半斤沙。',
    desc: '金沙滩在西海岸，跨过胶州湾隧道才算真正到了。沙子细软，海水比市区清，夏天的人却一点也不少。你们租了一把遮阳伞，轮流看包、下海、买烤肠。回程的隧道公交上，所有人都睡着了，只有你看着窗外的海。'
  },
  {
    id: 'church', name: '天主教堂', group: 'oldtown', cost: 10,
    e: { mind: 3, experience: 4, social: 1 },
    note: '教堂的钟声响起时，广场上的鸽子一起飞起来。你仰头看了很久。',
    desc: '浙江路的天主教堂是青岛最容易被拍进明信片的地方。红瓦、黄墙、双塔尖，广场上永远有人在拍婚纱照。你花十块钱进去，里面很安静，彩窗把光切成一块一块。出来时钟声响了，鸽子扑棱棱飞过屋顶，你忽然不敢大声说话。'
  },
  {
    id: 'signalhill', name: '信号山', group: 'oldtown', cost: 15,
    e: { mind: 4, experience: 4, body: 1 },
    note: '旋转观景台转了一圈，红瓦绿树、碧海蓝天真的像宣传语里写的那样。',
    desc: '信号山不高，爬上去只要十几分钟。旋转观景台慢慢转，老城的红瓦屋顶一层层铺开，远处是海，近处是教堂的尖顶。你趴在栏杆上找学校的方向，没找到，却看见一只猫在屋顶上晒太阳。那一刻你很想把这个画面存下来。'
  },
  {
    id: 'pichaiyuan', name: '劈柴院', group: 'oldtown', cost: 50,
    e: { mind: 4, experience: 3, body: 1, social: 2 },
    note: '你在人群里挤来挤去，吃了一路，最后被一碗豆腐脑收服。',
    desc: '劈柴院是给游客准备的，但你还是去了。锅贴、豆腐脑、烤鱿鱼、海凉粉，每家店都挂着老照片。巷子很窄，人挤人，油烟和吆喝声混在一起。你端着一碗豆腐脑站在路边，忽然觉得这种热闹也很青岛。'
  },
  {
    id: 'beermuseum', name: '青岛啤酒博物馆', group: 'oldtown', cost: 60,
    e: { mind: 3, experience: 5, skill: 1 },
    note: '原浆只喝了一杯，你就开始觉得青岛话听起来特别亲切。',
    desc: '博物馆在登州路，老厂房改的，一进门就是麦芽的香味。你顺着参观路线看了一遍酿造流程，最后在吧台领了一杯原浆和一包啤酒豆。原浆比瓶装酒浓，喝完后脸有点热。出来时天已经黑了，登州路的路灯一盏盏亮着。'
  },
  {
    id: 'laoshan', name: '崂山巨峰', group: 'mountain', cost: 120,
    e: { mind: 7, experience: 6, body: -2 },
    note: '登顶时雾刚好散开，海和山一起出现，你们累得说不出话，只想笑。',
    desc: '巨峰是崂山最费腿的一条线。台阶一段接一段，走到后半程，每一步都像在跟自己商量。登顶时雾刚好散开，海从云里露出来，山脊一直铺到天边。你们坐在石头上吃面包，谁都没说话，但那种“来都来了”的值得，是真的。'
  },
  {
    id: 'beijiushui', name: '北九水', group: 'mountain', cost: 95,
    e: { mind: 6, experience: 5, body: -1 },
    note: '水声一路跟着你们，走到潮音瀑时，你把手伸进水里，凉得缩了回来。',
    desc: '北九水比巨峰温柔，溪水在石头间绕来绕去，栈道贴着山壁走。夏天来最合适，树荫把太阳挡在外面，水声一路跟着。走到潮音瀑时，水从高处砸下来，雾气扑在脸上。你把手伸进潭水里，凉得立刻缩回来，然后笑了。'
  },
  {
    id: 'langyatai', name: '琅琊台', group: 'mountain', cost: 80,
    e: { mind: 4, experience: 5, body: -1 },
    note: '站在秦始皇曾经站过的地方看海，你忽然觉得历史课本也没那么远。',
    desc: '琅琊台在黄岛，传说秦始皇东巡时来过。台子不高，但视野极好，海从三面铺开，风大得能把帽子吹走。你沿着石阶走到顶端，看见一块刻着“琅琊台”的石头，旁边是举着自拍杆的游客。历史很远，海很近。'
  },
  {
    id: 'taidong', name: '台东夜市', group: 'night', cost: 60,
    e: { mind: 5, experience: 3, social: 3, body: 1 },
    note: '你们从街头吃到街尾，最后蹲在路边分一份烤冷面，笑得像傻子。',
    desc: '台东的夜市是青岛最不需要攻略的地方。烤鱿鱼、炸串、锅包肉、酸梅汤，每家摊前都排着队。你们从街头吃到街尾，手里拎着七八个袋子，最后蹲在路边分一份烤冷面。油滴在鞋上，谁也没在意。回学校的公交上，整个车厢都是烧烤味。'
  },
  {
    id: 'daxuelu', name: '大学路 · 咖啡街', group: 'night', cost: 40,
    e: { mind: 4, experience: 3, social: 1 },
    note: '你在红墙拐角拍了张照，背景里全是排队拍照的人。',
    desc: '大学路的红墙是青岛最著名的拍照背景之一。你到的时候，拐角已经排了一小队人。咖啡街两边全是小店，手冲、甜品、旧书、黑胶。你点了一杯最便宜的美式，坐在窗边看人来人往。那一刻你觉得自己不像游客，像个在这里生活了很久的人。'
  },
  {
    id: 'licun', name: '李村夜市', group: 'night', cost: 30,
    e: { mind: 4, experience: 2, social: 2, body: 1 },
    note: '这是离学校最近的烟火气，你们穿着拖鞋就去了。',
    desc: '李村夜市离学校近，是宿舍临时起意就会去的地方。烤面筋、炸鸡架、炒酸奶、套圈、卖袜子的小摊，什么都有。你们穿着拖鞋和外套，在人群里慢慢挪。回宿舍时手里多了两袋炸串和一盆多肉，谁也想不起来多肉是怎么买的。'
  },
  {
    id: 'navymuseum', name: '海军博物馆', group: 'museum', cost: 0,
    e: { mind: 3, experience: 5, social: 1 },
    note: '站在军舰甲板上，你第一次觉得“海军城”三个字这么具体。',
    desc: '海军博物馆在莱阳路，室内展馆和海上舰艇都可以看。你顺着舷梯爬上退役军舰，甲板被海风吹得发亮，舱室窄得只能侧身过。讲解员说这艘船去过很多地方。你扶着栏杆看远处的海，忽然觉得青岛的“海”不只是风景。'
  },
  {
    id: 'polar', name: '极地海洋世界', group: 'museum', cost: 200,
    e: { mind: 5, experience: 4, social: 2 },
    note: '白鲸隔着玻璃看你，你隔着玻璃看它，谁也没先走。',
    desc: '极地海洋世界不便宜，但你们还是去了。企鹅摇摇晃晃地走，白鲸隔着玻璃转圈，水母在灯光里像一把把透明的小伞。表演开始时，全场的小朋友一起尖叫。你也跟着鼓掌，忽然觉得花两百块买一个下午的开心，也不算亏。'
  }
]

export const TRAVEL_SPOT_MAP = {}
for (const spot of TRAVEL_SPOTS) TRAVEL_SPOT_MAP[spot.id] = spot

export function travelSpotById(id) {
  return TRAVEL_SPOT_MAP[id] || null
}

export function travelGroupById(id) {
  return TRAVEL_GROUPS.find((g) => g.id === id) || null
}

/** 图鉴完成度：只算不重复的地点。 */
export function travelCompletion(spots) {
  const owned = new Set(Array.isArray(spots) ? spots : [])
  return Math.round((owned.size / TRAVEL_SPOTS.length) * 100)
}

/** 抽 n 个地点：优先没去过的，凑不够再用去过的补。 */
export function drawTravelSpots(owned, count = 4) {
  const seen = new Set(Array.isArray(owned) ? owned : [])
  const fresh = TRAVEL_SPOTS.filter((s) => !seen.has(s.id))
  const old = TRAVEL_SPOTS.filter((s) => seen.has(s.id))
  const pick = []
  const take = (pool) => {
    const copy = pool.slice()
    while (copy.length && pick.length < count) {
      const i = Math.floor(Math.random() * copy.length)
      pick.push(copy.splice(i, 1)[0])
    }
  }
  take(fresh)
  if (pick.length < count) take(old)
  return pick
}
