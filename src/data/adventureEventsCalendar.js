/**
 * 青大模拟器 · 完整版「真实时间线」事件
 * ---------------------------------------------------------------------------
 * 这些事件按入学年级 + 学期换算出的公历年份触发，不依赖随机抽取。
 * 2022 年 12 月提前放假、期末推迟到 2023 年 2 月开学后，是 2019–2022 级
 * 共同经历的一段特殊学期。2025 年 9 月 7566 台空调进宿舍：2021 级大四时
 * 听说要装、毕业才装上，留校研究生能享受；2022–2025 级按在校时间触发。
 * 文本按校园记忆做了虚构化处理。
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
  },
  {
    id: 'nostalgia_ac_wait', stage: [7], weight: 20,
    tags: ['nostalgia', 'calendar'], egg: true,
    req: { yearMin: 2021, yearMax: 2021, calendarYear: 2024 },
    title: '听说要装空调了',
    text: '2024 年秋天，宿舍群里传开一张截图：学校要给学生宿舍装空调，7566 台，覆盖所有楼栋。你们算了算工期，有人说「大四下学期应该能吹上」，有人说「别高兴太早，毕业前能装完就不错」。',
    choices: [
      { t: '认真填了空调安装问卷', e: { social: 3, mind: 4 }, f: 'ac_wish', note: '你在问卷里写了「希望毕业前能吹上」，提交后盯着页面看了很久。' },
      { t: '和室友打赌毕业前能不能装上', e: { social: 5, mind: 3 }, f: 'ac_bet', note: '你们赌了一顿烧烤，输的人请客。' },
      { t: '觉得跟自己没关系，继续写论文', e: { study: 4, mind: -2 }, f: 'ac_calm', note: '你把群消息划掉，继续改论文。' }
    ]
  },
  {
    id: 'nostalgia_ac_grad', stage: [8], weight: 20,
    tags: ['nostalgia', 'calendar'], egg: true,
    req: { yearMin: 2021, yearMax: 2021, calendarYear: 2025 },
    title: '毕业前没等到的空调',
    text: '2025 年春天，施工队进了隔壁楼栋，你们楼排在暑假之后。毕业照拍完那天，你路过堆在楼下的空调外机，室友说：「等九月装好，我们已经不在了。」',
    choices: [
      { t: '去后勤问问能不能提前装', e: { social: 3, experience: 5, mind: -2 }, f: 'ac_ask', note: '后勤老师说工期排好了，改不了。你道了谢，心里有点空。' },
      { t: '和室友在空调外机旁拍张合影', e: { social: 4, experience: 4, mind: 3 }, f: 'ac_photo', note: '照片里你们笑得很大声，配文：「2021 级，空调绝缘体。」' },
      { t: '把期待留给九月，安心毕业', e: { mind: 4, study: 2 }, f: 'ac_letgo', note: '你想，反正以后回校还能吹到。' }
    ]
  },
  {
    id: 'nostalgia_ac', stage: [7], weight: 20,
    tags: ['nostalgia', 'calendar'], egg: true,
    req: { yearMin: 2022, yearMax: 2022, calendarYear: 2025 },
    title: '空调进宿舍',
    text: '2025 年 9 月，施工队进了宿舍楼，7566 台空调陆续装进学生宿舍。师傅扛着外机在墙上打孔，宿舍群从早上就开始沸腾：「我们这栋什么时候装？」「以后是不是可以不开风扇了？」',
    choices: [
      { t: '帮师傅递工具、清理现场', e: { social: 3, skill: 3, body: -1, experience: 2 }, f: 'ac_helper', note: '师傅夸你懂事，还教你怎么清洗滤网。' },
      { t: '在宿舍群里直播安装进度', e: { social: 5, experience: 2, mind: 3 }, f: 'ac_reporter', note: '你的直播被隔壁宿舍转发了，连毕业的学长都来问「真的装上了？」' },
      { t: '拍一条视频，记下这个夏天', e: { experience: 4, mind: 4 }, f: 'ac_recorder', note: '视频最后，你把镜头对准新装的空调，配文：「2025，青大宿舍进入空调时代。」' }
    ]
  },
  {
    id: 'now_ac', stage: [1, 3, 5, 7], weight: 20,
    tags: ['now', 'calendar'], egg: false,
    req: { yearMin: 2023, calendarYear: 2025 },
    title: '空调自由',
    text: '2025 年，学校完成了 7566 台空调安装，学生宿舍实现空调全覆盖。你在宿舍里按下遥控器，冷风吹出来，室友感叹：「伟大的空调已降临他忠诚的青大。」',
    choices: [
      { t: '把温度调到 26 度，节能', e: { mind: 5, body: 2 }, f: 'ac_26', note: '你们裹着被子吹空调，觉得大学生活圆满了。' },
      { t: '邀请隔壁宿舍来蹭空调', e: { social: 5, mind: 3 }, f: 'ac_host', note: '六个人挤在宿舍里打牌，像过年。' }
    ]
  }
]
