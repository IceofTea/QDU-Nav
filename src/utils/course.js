/**
 * 课程表数据工具
 * ---------------------------------------------------------------------------
 * 针对课程总表快照（rows）的常见解析函数。
 * 各视图（Timetable）与快照回退层（localCourse）共用，避免重复实现。
 */

/**
 * 归一化教室名：去掉「（智慧）/ (智慧)」标记并去首尾空白。
 * 课程总表中同一物理教室会出现多个带「智慧」的别名，统一后便于匹配。
 * @param {string} r 原始教室名
 * @returns {string} 归一化后的教室名
 */
export const normRoom = (r) => (r || '').replace(/[（(]智慧[)）]/g, '').trim()

/**
 * 拆分「多班合上」的班级串，并把「[01-04]班」这类范围展开成单班。
 * 课程总表的「上课班级」列常为合并串，如
 * 「24临床（5+3）[01-05]班,25体育[01-02]班,25软件03班」。
 * 范围班（如「25软件[01-04]班」）展开为 25软件01班…25软件04班，
 * 使班级列表只出现单班、合班课自动落到每个单班的课表里。
 * @param {string} cls 原始班级串
 * @returns {string[]} 拆分/展开后的单个班级名数组
 */
export const clsSplit = (cls) => {
  const out = []
  for (const s of (cls || '').split(/[,，、]/)) {
    const t = s.trim()
    if (!t) continue
    const m = t.match(/^(.+?)\[(\d{1,2})\s*[-–—]\s*(\d{1,2})\](班)?$/)
    if (m) {
      const [, pre, a, b] = m
      // 起止写反（[05-03]）时按小→大展开：否则循环体一次都不执行，
      // 这门合班课会从**所有**班级的课表里凭空消失。
      const lo = Math.min(+a, +b)
      const hi = Math.max(+a, +b)
      for (let n = lo; n <= hi; n++) out.push(`${pre}${String(n).padStart(2, '0')}班`)
    } else {
      out.push(t)
    }
  }
  return out
}

/**
 * 从班级名提取「专业」关键字（用于分类浏览）。
 * 例：24临床（5+3）[01-05]班 → 临床；25体育[01-02]班 → 体育；24服装01班 → 服装
 * @param {string} cls 单个班级名
 * @returns {string} 专业关键字（可能为空串）
 */
export const profOf = (cls) =>
  cls.replace(/^2\d/, '').replace(/（[^）]*）/g, '').replace(/\[[^\]]*\]/g, '').replace(/\d+班$/, '').replace(/班$/, '').trim()

/**
 * 解析「周次」表达式为集合。
 * 支持形如「1-16」「3,5,7」「1-8,10」的教务处周次写法；
 * 连接符兼容半角 - 、短横 – 、长横 — 与波浪 ~（课表导出里都出现过），
 * 起止写反时按小→大展开，避免把「3-1」当成两个孤立周次。
 * @param {string} w 周次表达式
 * @returns {Set<number>} 包含的具体周次
 */
export const parseWeeks = (w) => {
  const out = new Set()
  for (const m of (w || '').matchAll(/(\d+)\s*(?:[-–—~]\s*(\d+))?/g)) {
    const a = +m[1]
    const b = m[2] ? +m[2] : a
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) out.add(i)
  }
  return out
}

/**
 * 把周次集合压回紧凑表达式（parseWeeks 的逆操作）。
 * 例：{1,2,3,5,7,8} → "1-3,5,7-8"；空集 → ""。
 * @param {Set<number>|number[]} weeks 周次集合
 * @returns {string} 紧凑周次表达式
 */
export const compactWeeks = (weeks) => {
  const arr = [...weeks].filter((n) => Number.isFinite(n)).sort((a, b) => a - b)
  if (!arr.length) return ''
  const out = []
  let start = arr[0]
  let prev = arr[0]
  for (let i = 1; i < arr.length; i++) {
    const n = arr[i]
    if (n === prev) continue
    if (n === prev + 1) { prev = n; continue }
    out.push(start === prev ? String(start) : `${start}-${prev}`)
    start = prev = n
  }
  out.push(start === prev ? String(start) : `${start}-${prev}`)
  return out.join(',')
}

/**
 * 合并「同一门课、同一时间、同一地点、同一教师」的多条周次记录。
 * 课程总表会把单双周/分段周拆成多行（如 1,3,5 与 13,15 两行），
 * 若直接按课程名去重会丢掉后一段，导致「这周明明有课却显示没课」。
 * 这里改为并集周次：任一分段为全周（w 为空）则合并结果也视为全周。
 * @param {Array<object>} rows 原始排课行
 * @returns {Array<object>} 合并后的排课行（保留第一条的其它字段）
 */
export const mergeCourseWeeks = (rows) => {
  const map = new Map()
  for (const r of rows) {
    const key = [r.c, r.d, r.s, r.e, r.r, r.t].join('|')
    const cur = map.get(key)
    if (!cur) {
      map.set(key, { ...r, w: r.w || '', everyWeek: !r.w })
      continue
    }
    if (cur.everyWeek || !r.w) {
      cur.everyWeek = true
      cur.w = ''
      continue
    }
    const weeks = parseWeeks(cur.w)
    parseWeeks(r.w).forEach((n) => weeks.add(n))
    cur.w = compactWeeks(weeks)
  }
  return [...map.values()]
}