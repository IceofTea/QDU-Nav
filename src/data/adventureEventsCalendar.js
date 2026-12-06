/**
 * 青大奇遇记 · 详细版「真实时间线」事件
 * ---------------------------------------------------------------------------
 * 这些事件按入学年级 + 学期换算出的公历年份触发，不依赖随机抽取。
 * 2022 年 12 月提前放假、期末推迟到 2023 年 2 月开学后，是 2019–2022 级
 * 共同经历的一段特殊学期；文本按校园记忆做了虚构化处理。
 */

export const DETAIL_CALENDAR_EVENTS = [
  {
    id: 'nostalgia_early_holiday', stage: [1, 3, 5, 7], weight: 20,
    tags: ['nostalgia', 'study', 'calendar'], egg: true,
    req: { yearMin: 2019, yearMax: 2022, calendarYear: 2022 },
    title: '提前放假',
    text: '12 月中旬，学校通知提前放假。期末考试推迟到 2023 年 2 月，寒假开学后再考。宿舍楼里先是一阵欢呼，随后大家开始算：书还没复习完，行李先收拾了。',
    choices: [
      { t: '把书带回家，寒假按计划复习', e: { study: 6, mind: 2 }, f: 'holiday_study', note: '你塞了半箱书回家，寒假每天在书桌前打卡。' },
      { t: '先痛快玩，开学再突击', e: { mind: 4, study: -3 }, f: 'holiday_fun', note: '你把书塞进行李箱最底层，回家先睡了两天。' },
      { t: '拉同学组队，寒假互相打卡', e: { study: 4, social: 3 }, f: 'holiday_group', note: '你们拉了个打卡群，每天互相发学习截图。' }
    ]
  },
  {
    id: 'nostalgia_makeup_exam', stage: [2, 4, 6, 8], weight: 20,
    tags: ['nostalgia', 'study', 'calendar'], egg: true,
    req: { yearMin: 2019, yearMax: 2022, calendarYear: 2023 },
    title: '寒假开学后的期末',
    text: '推迟的期末考试在开学第一周补上。寒假复习的和没复习的，坐在同一间考场里。卷子发下来，你发现第一道大题就是寒假前老师划的重点。',
    choices: [
      { t: '按寒假计划答完，稳住了', e: { study: 5, mind: 3 }, f: 'exam_pass', note: '你答得很顺，出考场时有种捡回一学期的感觉。' },
      { t: '寒假没怎么看，硬着头皮写', e: { study: -2, mind: -4 }, f: 'failed_course', note: '成绩出来，你挂了一门。补考在开学第三周。' },
      { t: '考完就去找老师问补考范围', e: { study: 3, social: 2 }, f: 'makeup_pass', note: '老师给你划了范围，补考低空飘过。' }
    ]
  }
]
