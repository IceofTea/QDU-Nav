/**
 * 青大模拟器 · 完整版「专业线 / 升学就业 / 贴吧线」事件
 * ---------------------------------------------------------------------------
 * 专业事件严格按真实学制与时间线：
 * - 临床医学本科五年（大五临床轮转、规培与考研抉择），totalStagesFor('clinical') = 10；
 * - 计算机 2022 年 11 月 30 日 ChatGPT 发布、2025 年 AI Agent、2026 年 Agent 落地；
 * - 纺织、法学、经济、师范、电气、材料、药学、音乐等按真实就业去向分化。
 * 贴吧线只有开局选择「玩贴吧」后才出现，潜水线与吧务线互斥。
 */

export const DETAIL_PROFESSIONAL_EVENTS = [
  {
    "id": "m_cs_chatgpt",
    "stage": [
      1,
      3,
      5,
      7
    ],
    "weight": 12,
    "tags": [
      "major",
      "study",
      "skill",
      "calendar"
    ],
    "req": {
      "major": [
        "cs"
      ],
      "calendarYear": 2022
    },
    "title": "2022 年 11 月 30 日",
    "text": "你在宿舍刷到一条消息：OpenAI 发布了 ChatGPT。室友把高数作业丢进去，几秒钟就得到了步骤完整的解答。班群里一半人在试，一半人在说「这不就是自动补全」。你盯着屏幕，第一次觉得大学作业的规则可能要变了。",
    "choices": [
      {
        "t": "先拿来写课程作业，省下时间学别的",
        "e": {
          "study": 2,
          "skill": 3,
          "anxiety": 3
        },
        "f": "ai_user",
        "note": "你学会了怎么提问、怎么改答案。作业快了，但你开始担心自己到底学会了多少。"
      },
      {
        "t": "研究它的原理，试着自己复现",
        "e": {
          "study": 5,
          "skill": 3,
          "body": -2
        },
        "f": "ai_research",
        "note": "你翻出 Transformer 的论文，半懂不懂地读了一晚上，却第一次觉得科研离自己很近。"
      },
      {
        "t": "先观望，怕查重和学术诚信",
        "e": {
          "study": 2,
          "mind": 2
        },
        "f": "ai_watch",
        "note": "你没有立刻用，但把它记在了「以后要学」的清单里。",
        "money": -45
      }
    ]
  },
  {
    "id": "m_cs_agent25",
    "stage": [
      1,
      3,
      5,
      7
    ],
    "weight": 10,
    "tags": [
      "major",
      "skill",
      "calendar"
    ],
    "req": {
      "major": [
        "cs"
      ],
      "calendarYear": 2025
    },
    "title": "AI Agent 开始干活了",
    "text": "2025 年，AI Agent 不再只是聊天：它能自己拆任务、查资料、写代码、跑测试，甚至替你整理实验数据。实习群里有人说「以后初级开发要没了」，也有人说「会用 Agent 的人更值钱」。",
    "choices": [
      {
        "t": "搭一个 Agent 做课程项目",
        "e": {
          "skill": 4,
          "study": 2,
          "anxiety": 2
        },
        "f": "agent_builder",
        "note": "你让它自动收集数据、生成图表，答辩时老师问「哪些是你自己写的」，你答得很诚实。"
      },
      {
        "t": "用 Agent 改简历、投实习",
        "e": {
          "social": 2,
          "skill": 3,
          "mind": -1
        },
        "money": 500,
        "f": "agent_job",
        "note": "你拿到了一家公司的实习面试。面试官说：「我们也在用 Agent，但更想看你怎么判断它的结果。」"
      },
      {
        "t": "坚持手写代码，打牢基础",
        "e": {
          "study": 5,
          "mind": 2
        },
        "f": "hand_code",
        "note": "你把 Agent 当参考，不当代写。进度慢一点，但每一行都能讲清楚。",
        "money": -60
      }
    ]
  },
  {
    "id": "m_cs_agent26",
    "stage": [
      6,
      8
    ],
    "weight": 10,
    "tags": [
      "major",
      "work",
      "calendar"
    ],
    "req": {
      "major": [
        "cs"
      ],
      "calendarYear": 2026
    },
    "title": "Agent 进了公司",
    "text": "2026 年秋招，你发现几乎每家公司都在简历里写「熟悉 AI Agent 工作流」。面试题从「手写快排」变成了「如果 Agent 给出的结果错了，你怎么定位和兜底」。你忽然意识到，自己赶上的不是一阵风口，而是一次工作方式的重写。",
    "choices": [
      {
        "t": "把 Agent 工程化写进项目",
        "e": {
          "skill": 5,
          "study": 2,
          "anxiety": 2
        },
        "f": "agent_engineer",
        "note": "你做了一个能自动跑数据、生成报告的小系统，面试时讲了二十分钟。"
      },
      {
        "t": "补底层：模型、数据与评估",
        "e": {
          "study": 6,
          "skill": 3
        },
        "f": "agent_foundation",
        "note": "你开始读模型评估和 RAG 的论文，发现「会用」和「会做好」之间隔着很远。",
        "money": -60
      },
      {
        "t": "转向产品 / 项目 / 考公",
        "e": {
          "social": 2,
          "mind": 2,
          "study": -1
        },
        "f": "agent_product",
        "note": "你不再只盯着代码，开始想「这东西到底给谁用」。"
      }
    ]
  },
  {
    "id": "m_cs_ai_anxiety",
    "stage": [
      3,
      5,
      7
    ],
    "weight": 8,
    "tags": [
      "major",
      "study",
      "calendar"
    ],
    "req": {
      "major": [
        "cs"
      ],
      "yearMin": 2023
    },
    "title": "AI 跑得比你快",
    "text": "你刚把那门课的作业弄懂，群里已经有人用新模型一天做完了三个项目。视频里，演示者对着电脑说一句话，Agent 就开始自己查资料、写代码、跑测试。你关掉视频，盯着自己写了一半的代码，忽然有点喘不过气。",
    "choices": [
      {
        "t": "把焦虑写进计划，每天补两小时",
        "e": {
          "study": 5,
          "skill": 2,
          "anxiety": 2
        },
        "f": "ai_plan",
        "note": "你列了一张很长的清单。焦虑没有消失，但变成了每天能完成的小格子。"
      },
      {
        "t": "找同学组队做项目，互相盯着",
        "e": {
          "social": 2,
          "skill": 3,
          "anxiety": 1
        },
        "f": "ai_team",
        "note": "你们约好每周演示一次。有人一起学，代码报错都没那么可怕了。"
      },
      {
        "t": "先停一停，去海边走走",
        "e": {
          "mind": 2,
          "body": 1
        },
        "f": "ai_pause",
        "note": "你在石老人坐了一下午。海风不会写代码，但能让你重新想清楚为什么要写。",
        "money": -45
      }
    ]
  },
  {
    "id": "m_clinical_rotation",
    "stage": [
      9
    ],
    "weight": 20,
    "random": false,
    "tags": [
      "major",
      "study",
      "body"
    ],
    "req": {
      "major": [
        "clinical"
      ]
    },
    "title": "大五 · 临床轮转",
    "text": "大五整年，你在青大附院轮转：内科查房、外科换药、急诊值夜、儿科听诊。早上七点半到科室，晚上写完病程已经很晚。带教老师说：「课本上的病，到了床边都不一样。」",
    "choices": [
      {
        "t": "认真跟带教，抢着上手",
        "e": {
          "study": 6,
          "skill": 4,
          "body": -4,
          "anxiety": 3
        },
        "f": "clinical_rotation",
        "note": "你第一次独立完成问诊和查体，手有点抖，但带教点了点头。"
      },
      {
        "t": "轮转和考研复习两头抓",
        "e": {
          "study": 5,
          "mind": 2,
          "anxiety": 2
        },
        "f": "clinical_balance",
        "note": "你在值班室背单词，在公交上看专业课，累但没掉队。"
      },
      {
        "t": "先保证睡眠，踏实打卡",
        "e": {
          "body": 3,
          "mind": 2
        },
        "f": "clinical_sleep",
        "note": "你没有逞强。身体撑住了，轮转也顺顺利利走完。",
        "money": -30
      }
    ]
  },
  {
    "id": "m_clinical_match",
    "stage": [
      10
    ],
    "weight": 20,
    "random": false,
    "tags": [
      "major",
      "study",
      "work"
    ],
    "req": {
      "major": [
        "clinical"
      ]
    },
    "title": "大五下 · 规培、考研与就业",
    "text": "毕业前，三条路摆在面前：考研专硕「四证合一」，直接就业后参加规培，或者转去疾控、药企、考公。辅导员说：「医学没有轻松的路，只有你先想清楚哪条能走到底。」",
    "choices": [
      {
        "t": "考研专硕，冲四证合一",
        "e": {
          "study": 5,
          "anxiety": 4
        },
        "f": "clinical_master",
        "note": "你决定再读三年，把规培和硕士一起拿下。"
      },
      {
        "t": "先就业，进医院规培",
        "e": {
          "skill": 4,
          "body": -2
        },
        "money": 300,
        "interview": true,
        "f": "clinical_resident",
        "note": "你签了医院，开始规培。白大褂口袋里的笔，永远不够用。"
      },
      {
        "t": "转疾控 / 药企 / 考公",
        "e": {
          "social": 2,
          "study": 2
        },
        "f": "clinical_public",
        "note": "你不想上临床，但也不想浪费五年。你开始投另一类岗位。",
        "money": -30
      }
    ]
  },
  {
    "id": "m_clinical_night",
    "stage": [
      9
    ],
    "weight": 10,
    "tags": [
      "major",
      "body",
      "mind"
    ],
    "req": {
      "major": [
        "clinical"
      ]
    },
    "title": "大五 · 第一次值夜班",
    "text": "晚上十点，带教老师把呼机交给你：「有事叫我，先自己看看。」凌晨一点，急诊送来一个腹痛的病人；两点，护士站喊你补医嘱；四点，你在值班室的折叠床上刚闭上眼，又被叫醒。",
    "choices": [
      {
        "t": "跟着带教从头处理，记下每一步",
        "e": {
          "study": 5,
          "skill": 3,
          "body": -4,
          "anxiety": 2
        },
        "f": "clinical_night",
        "note": "天亮时你写完病程，手酸得抬不起来，但第一次觉得「医生」两个字离自己很近。"
      },
      {
        "t": "先保证不犯错，按流程请带教",
        "e": {
          "study": 2,
          "skill": 2
        },
        "f": "clinical_safe",
        "note": "你没有逞强。带教说：「知道什么时候叫人，也是本事。」",
        "money": -45
      },
      {
        "t": "找空隙眯一会儿，白天再补",
        "e": {
          "body": 3,
          "mind": 2
        },
        "f": "clinical_rest",
        "note": "你睡得很沉，醒来时天已经亮了。身体撑住了，才有下一班。",
        "money": -45
      }
    ]
  },
  {
    "id": "m_clinical_talk",
    "stage": [
      9
    ],
    "weight": 9,
    "tags": [
      "major",
      "social",
      "mind"
    ],
    "req": {
      "major": [
        "clinical"
      ]
    },
    "title": "家属谈话",
    "text": "一位老人的检查结果不太好。家属围在办公室门口，七嘴八舌地问：「还能治吗？」「要花多少钱？」带教老师让你先试着解释。你张了张嘴，发现课本上的分期和生存率，到了这里都很难说出口。",
    "choices": [
      {
        "t": "尽量把话说清楚，也把希望留住",
        "e": {
          "social": 2,
          "mind": 2,
          "anxiety": 2
        },
        "f": "clinical_talk",
        "note": "你讲得很慢，家属最后说了一句「谢谢医生」。你回到值班室，坐了很久。"
      },
      {
        "t": "请带教老师来说，自己在旁边学",
        "e": {
          "study": 2,
          "social": 2
        },
        "f": "clinical_learn",
        "note": "你记下了老师怎么停顿、怎么看着对方的眼睛。",
        "money": -30
      },
      {
        "t": "先整理资料，避免说错",
        "e": {
          "study": 2,
          "anxiety": 3
        },
        "f": "clinical_data",
        "note": "你把检查单按顺序排好，心里还是有点发虚。"
      }
    ]
  },
  {
    "id": "m_clinical_kaoyan",
    "stage": [
      9
    ],
    "weight": 8,
    "tags": [
      "major",
      "study",
      "money"
    ],
    "req": {
      "major": [
        "clinical"
      ]
    },
    "title": "专硕、学硕与规培",
    "text": "考研报名前，学长在群里发了一长段话：专硕「四证合一」，三年很累但能省时间；学硕偏科研，毕业后还要规培；直接就业也能进医院，但上升空间要看科室。你看着自己的成绩和轮转记录，开始算这笔时间账。",
    "choices": [
      {
        "t": "冲专硕，规培和硕士一起拿下",
        "e": {
          "study": 5,
          "skill": 2,
          "anxiety": 3
        },
        "f": "clinical_master_prep",
        "note": "你把目标科室写在便签上，贴在了值班室柜门里。"
      },
      {
        "t": "读学硕，先把科研做扎实",
        "e": {
          "study": 5,
          "research": 2,
          "anxiety": 2
        },
        "f": "clinical_academic",
        "note": "你开始联系导师，想试试做点真正的研究。"
      },
      {
        "t": "先就业，进医院再规培",
        "e": {
          "skill": 2,
          "social": 2,
          "anxiety": 1
        },
        "money": 300,
        "f": "clinical_job_first",
        "note": "你投了几家医院，觉得先穿上白大褂也不错。"
      }
    ]
  },
  {
    "id": "m_clinical_whitecoat",
    "stage": [
      10
    ],
    "weight": 9,
    "tags": [
      "major",
      "mind",
      "life"
    ],
    "req": {
      "major": [
        "clinical"
      ]
    },
    "title": "白大褂的重量",
    "text": "毕业前，你把白大褂送去洗最后一次。口袋里有没写完的笔、揉皱的便签、一次值夜班留下的咖啡渍。五年很长，长到你已经记不清第一次进解剖楼时的害怕；五年也很短，短到你还没准备好成为一个真正的医生。",
    "choices": [
      {
        "t": "把白大褂叠好，决定继续走下去",
        "e": {
          "mind": 2,
          "study": 2,
          "anxiety": 1
        },
        "f": "clinical_keep",
        "note": "你没有变得无所畏惧，只是愿意带着害怕继续。"
      },
      {
        "t": "给自己留一条别的路",
        "e": {
          "mind": 2,
          "experience": 2,
          "anxiety": -2
        },
        "f": "clinical_other",
        "note": "你开始认真看疾控、药企和考公的岗位，不再觉得那是「逃」。",
        "money": -60
      },
      {
        "t": "和同学吃一顿散伙饭，先不想未来",
        "e": {
          "social": 2,
          "mind": 2,
          "anxiety": -4
        },
        "money": -60,
        "f": "clinical_dinner",
        "note": "你们在烧烤摊上聊到很晚，谁也没提成绩和去向。"
      }
    ]
  },
  {
    "id": "m_clinical_fair",
    "stage": [
      10
    ],
    "weight": 8,
    "tags": [
      "major",
      "work",
      "social"
    ],
    "req": {
      "major": [
        "clinical"
      ]
    },
    "title": "医院春招与规培基地",
    "text": "春季招聘会上，附院、市立医院、区级医院和几家民营医院都摆了展位。规培基地的名额、科室的强弱、编制和合同制，每一项都要问清楚。你拿着简历，在人群里排了很久的队。",
    "choices": [
      {
        "t": "冲附院 / 三甲，先把平台占住",
        "e": {
          "study": 3,
          "skill": 3,
          "anxiety": 3
        },
        "interview": true,
        "f": "clinical_big_hospital",
        "note": "你把简历递过去，对方说「先规培，再看表现」。"
      },
      {
        "t": "回老家医院，离家近一点",
        "e": {
          "social": 4,
          "mind": 3,
          "anxiety": -2,
          "study": -2
        },
        "money": 300,
        "interview": true,
        "f": "clinical_home_hospital",
        "note": "你给家里打了电话，你妈在那头说：「回来挺好。」"
      },
      {
        "t": "看看疾控、药企和卫健委",
        "e": {
          "experience": 3,
          "social": 2
        },
        "f": "clinical_public_try",
        "note": "你第一次认真读那些「不限临床」的岗位要求。",
        "money": -30
      }
    ]
  },
  {
    "id": "m_clinical_thesis",
    "stage": [
      10
    ],
    "weight": 8,
    "tags": [
      "major",
      "study",
      "mind"
    ],
    "req": {
      "major": [
        "clinical"
      ]
    },
    "title": "毕业论文与答辩",
    "text": "白天轮转，晚上改论文。你的数据不算漂亮，统计方法被老师打回来两次。答辩前一周，你在值班室对着电脑改到凌晨，忽然想起大一时连文献检索都不会的自己。",
    "choices": [
      {
        "t": "咬牙改完，把能做的做到最好",
        "e": {
          "study": 5,
          "skill": 2,
          "body": -3,
          "anxiety": 2
        },
        "f": "clinical_thesis",
        "note": "答辩通过那天，你没有特别激动，只是很想睡一觉。"
      },
      {
        "t": "找师兄师姐帮忙，一起过一遍",
        "e": {
          "social": 2,
          "study": 2
        },
        "f": "clinical_thesis_help",
        "note": "有人帮你看格式、改图，你忽然觉得不是一个人在扛。",
        "money": -45
      },
      {
        "t": "先保证身体，延期几天也能接受",
        "e": {
          "body": 4,
          "mind": 2,
          "anxiety": -4,
          "study": -1
        },
        "f": "clinical_thesis_slow",
        "note": "你跟老师申请了延期，睡了一个完整的觉。"
      }
    ]
  },
  {
    "id": "m_textile_job",
    "stage": [
      5,
      6,
      7,
      8
    ],
    "weight": 8,
    "tags": [
      "major",
      "work",
      "money"
    ],
    "req": {
      "major": [
        "textile"
      ]
    },
    "title": "纺织行业的招聘会",
    "text": "秋招会上，纺织企业的摊位前冷冷清清。岗位不少，但工资普遍不高，很多还要倒班。室友说：「要不考研吧，或者考公。」你看着手里的面料样品，想起大一第一次进实验室的好奇。",
    "choices": [
      {
        "t": "考研，往材料 / 服装设计走",
        "e": {
          "study": 5,
          "anxiety": 3
        },
        "f": "textile_grad",
        "note": "你决定再给自己两年，把方向换到更有增长空间的地方。"
      },
      {
        "t": "考公 / 事业编，求稳",
        "e": {
          "social": 2,
          "study": 2,
          "mind": -1
        },
        "f": "textile_civil",
        "note": "你开始刷行测，把专业书收进了柜子。"
      },
      {
        "t": "去纺织厂 / 服装企业实习",
        "e": {
          "skill": 4,
          "body": -2
        },
        "money": 300,
        "interview": true,
        "f": "textile_work",
        "note": "你在车间站了一天，知道了书本上的工艺到了机器上是什么样。"
      },
      {
        "t": "自学电商 / 编程，准备转行",
        "e": {
          "skill": 3,
          "experience": 2,
          "anxiety": 4
        },
        "f": "textile_switch",
        "note": "你开始晚上学数据分析，心里没底，但不想把路走死。"
      }
    ]
  },
  {
    "id": "m_law_bar",
    "stage": [
      5,
      6,
      7,
      8
    ],
    "weight": 8,
    "tags": [
      "major",
      "study"
    ],
    "req": {
      "major": [
        "law"
      ]
    },
    "title": "法考倒计时",
    "text": "法考报名开始，自习室里全是背书的法学生。有人报了全程班，有人买了厚厚的真题，也有人准备先实习再考。你翻着民法总则，觉得每一个字都认识，连在一起就不确定。",
    "choices": [
      {
        "t": "报班系统学，一次上岸",
        "e": {
          "study": 6,
          "anxiety": 3
        },
        "money": -2000,
        "needMoney": 2000,
        "f": "law_bar",
        "note": "你每天跟着课程表走，错题本越来越厚，心里却越来越稳。"
      },
      {
        "t": "自学 + 真题，省钱但费心",
        "e": {
          "study": 5,
          "anxiety": 5
        },
        "f": "law_self",
        "note": "你靠真题和笔记硬啃，偶尔怀疑自己，但没停下。"
      },
      {
        "t": "先去律所实习，边做边考",
        "e": {
          "social": 2,
          "skill": 2,
          "body": -1
        },
        "money": 500,
        "f": "law_intern",
        "note": "你开始整理案卷、旁听庭审，发现法律比课本复杂得多。"
      }
    ]
  },
  {
    "id": "m_econ_bank",
    "stage": [
      5,
      6,
      7
    ],
    "weight": 8,
    "tags": [
      "major",
      "work",
      "money"
    ],
    "req": {
      "major": [
        "econ"
      ]
    },
    "title": "券商、银行与考公",
    "text": "经济学院的就业群里，券商实习、银行秋招、考公选调的消息轮番刷屏。有人说金融行业降薪，有人说银行稳定，也有人说「先去实习看看」。你看着自己的成绩单和证书，开始算哪条路更适合自己。",
    "choices": [
      {
        "t": "冲券商 / 基金实习",
        "e": {
          "skill": 4,
          "social": 3,
          "anxiety": 4
        },
        "money": 800,
        "interview": true,
        "f": "econ_finance",
        "note": "你拿到了实习，也第一次知道凌晨的陆家嘴是什么样。"
      },
      {
        "t": "去银行，求稳定",
        "e": {
          "social": 4,
          "study": 2,
          "anxiety": 2,
          "skill": -1
        },
        "money": 500,
        "interview": true,
        "f": "econ_bank",
        "note": "你开始准备银行笔试，觉得日子有了着落。"
      },
      {
        "t": "考公 / 选调，回山东",
        "e": {
          "study": 5,
          "social": 2,
          "mind": -1
        },
        "f": "econ_civil",
        "note": "你把行测和申论排进了每天的时间表。"
      }
    ]
  },
  {
    "id": "m_chinese_career",
    "stage": [
      5,
      6,
      7
    ],
    "weight": 8,
    "tags": [
      "major",
      "work",
      "study"
    ],
    "req": {
      "major": [
        "chinese"
      ]
    },
    "title": "教师编、媒体与考公",
    "text": "师范方向的同学开始跑教师招聘，非师范的在投媒体和运营。有人劝你考公，说中文专业岗位多；也有人说先去学校实习，看看自己喜不喜欢讲台。",
    "choices": [
      {
        "t": "考教师编，站上讲台",
        "e": {
          "study": 5,
          "social": 2
        },
        "f": "chinese_teacher",
        "note": "你去学校试讲了一节课，下课后有学生围过来问问题。",
        "money": -45
      },
      {
        "t": "去媒体 / 新媒体实习",
        "e": {
          "social": 4,
          "skill": 3,
          "experience": 3,
          "study": -2,
          "body": -1
        },
        "money": 400,
        "interview": true,
        "f": "chinese_media",
        "note": "你写的稿子第一次被十万加转载，署名在最后一行。"
      },
      {
        "t": "考公，图个稳定",
        "e": {
          "study": 5,
          "social": 2,
          "mind": -1
        },
        "f": "chinese_civil",
        "note": "你把申论范文打印出来，贴在了书桌前。"
      }
    ]
  },
  {
    "id": "m_english_trade",
    "stage": [
      5,
      6,
      7
    ],
    "weight": 8,
    "tags": [
      "major",
      "work",
      "social"
    ],
    "req": {
      "major": [
        "english"
      ]
    },
    "title": "外贸、翻译与教师",
    "text": "英语专业的出路比想象中分散：外贸公司、翻译公司、教师编、跨境电商，还有出国。你参加了一场外贸企业的宣讲，HR 说：「语言只是工具，你还得懂点业务。」",
    "choices": [
      {
        "t": "去外贸 / 跨境电商实习",
        "e": {
          "social": 4,
          "skill": 4,
          "experience": 3,
          "study": -2,
          "body": -1
        },
        "money": 500,
        "interview": true,
        "f": "english_trade",
        "note": "你第一次独立跟完一单，知道了报关单和信用证长什么样。"
      },
      {
        "t": "考翻译证，走专业路线",
        "e": {
          "study": 5,
          "skill": 2,
          "anxiety": 3
        },
        "f": "english_translate",
        "note": "你开始每天精读外刊，翻译练习堆了一摞。"
      },
      {
        "t": "考教师编，回中学",
        "e": {
          "study": 5,
          "social": 2
        },
        "f": "english_teacher",
        "note": "你回母校实习，站在当年自己的座位上，感觉很奇怪。",
        "money": -45
      }
    ]
  },
  {
    "id": "m_math_grad",
    "stage": [
      5,
      6,
      7
    ],
    "weight": 8,
    "tags": [
      "major",
      "study",
      "work"
    ],
    "req": {
      "major": [
        "math"
      ]
    },
    "title": "数学的岔路口",
    "text": "数学专业的同学，有人准备考研读基础数学，有人转计算机 / 金融，有人考教师编。老师说：「数学是基础，但基础不等于好找工作，你得选一个应用方向。」",
    "choices": [
      {
        "t": "考研，继续读数学",
        "e": {
          "study": 6,
          "anxiety": 3
        },
        "f": "math_grad",
        "note": "你决定把证明和论文再写三年。"
      },
      {
        "t": "转码 / 数据分析",
        "e": {
          "skill": 5,
          "study": 3,
          "anxiety": 3
        },
        "interview": true,
        "f": "math_code",
        "note": "你开始补编程，发现数学底子确实帮了大忙。"
      },
      {
        "t": "考教师编",
        "e": {
          "study": 2,
          "social": 2
        },
        "f": "math_teacher",
        "note": "你开始刷教综，觉得讲台也是一条稳路。",
        "money": -30
      }
    ]
  },
  {
    "id": "m_material_career",
    "stage": [
      5,
      6,
      7
    ],
    "weight": 8,
    "tags": [
      "major",
      "work",
      "skill"
    ],
    "req": {
      "major": [
        "material"
      ]
    },
    "title": "新能源与半导体",
    "text": "材料学院的招聘会上，新能源电池和半导体企业来得最多。有人说材料是「天坑」，也有人说选对方向就能吃到产业红利。你看着实验室里的样品，想起自己调过的每一组参数。",
    "choices": [
      {
        "t": "去新能源 / 电池企业实习",
        "e": {
          "skill": 5,
          "body": -2
        },
        "money": 500,
        "interview": true,
        "f": "material_battery",
        "note": "你进了电池厂，知道了实验室和产线之间还有多长的路。"
      },
      {
        "t": "考研，往半导体材料走",
        "e": {
          "study": 5,
          "anxiety": 3
        },
        "f": "material_grad",
        "note": "你决定再读三年，把方向押在更有壁垒的领域。"
      },
      {
        "t": "考公 / 质检 / 事业单位",
        "e": {
          "study": 2,
          "social": 2,
          "mind": -1
        },
        "f": "material_civil",
        "note": "你开始看质检和海关的岗位，觉得稳定也不错。"
      }
    ]
  },
  {
    "id": "m_pharm_rd",
    "stage": [
      5,
      6,
      7
    ],
    "weight": 8,
    "tags": [
      "major",
      "work",
      "study"
    ],
    "req": {
      "major": [
        "pharm"
      ]
    },
    "title": "药企、医院与考研",
    "text": "药学毕业生的去向很具体：药企研发 / 生产 / 注册、医院药房、药检所、考研。你参观了一家药企的实验室，看到一排排恒温箱和记录本，忽然觉得「研发」两个字很具体。",
    "choices": [
      {
        "t": "去药企研发 / 注册实习",
        "e": {
          "skill": 4,
          "study": 3,
          "social": -2
        },
        "money": 500,
        "interview": true,
        "f": "pharm_rd",
        "note": "你开始整理申报资料，知道了一个新药要过多少道关。"
      },
      {
        "t": "去医院药房 / 药检所",
        "e": {
          "social": 4,
          "study": 3,
          "body": -1
        },
        "interview": true,
        "f": "pharm_hospital",
        "note": "你跟着药师查房，发现发药只是工作的一小部分。"
      },
      {
        "t": "考研，往药物化学 / 药剂走",
        "e": {
          "study": 7,
          "anxiety": 3
        },
        "f": "pharm_grad",
        "note": "你决定再读几年，把实验做深一点。"
      }
    ]
  },
  {
    "id": "m_electrical_career",
    "stage": [
      5,
      6,
      7
    ],
    "weight": 8,
    "tags": [
      "major",
      "work",
      "skill"
    ],
    "req": {
      "major": [
        "electrical"
      ]
    },
    "title": "国家电网与新能源",
    "text": "电气专业的秋招，国家电网的宣讲会坐满了人。除了电网，还有新能源、储能、轨道交通和智能制造。你看着复习资料上的电路图，想起实验室里通宵调过的保护装置。",
    "choices": [
      {
        "t": "冲国家电网，求稳定",
        "e": {
          "study": 5,
          "social": 2
        },
        "f": "electrical_grid",
        "note": "你开始刷电网真题，目标很明确。",
        "money": -45
      },
      {
        "t": "去新能源 / 储能企业",
        "e": {
          "skill": 5,
          "social": 2,
          "study": -2,
          "body": -1
        },
        "money": 600,
        "interview": true,
        "f": "electrical_energy",
        "note": "你进了一家储能公司，发现现场比实验室危险，也比实验室真实。"
      },
      {
        "t": "考研，往电力电子 / 控制走",
        "e": {
          "study": 5,
          "skill": 2,
          "anxiety": 3
        },
        "f": "electrical_grad",
        "note": "你决定再读三年，把方向做得更深。"
      }
    ]
  },
  {
    "id": "m_edu_teacher",
    "stage": [
      5,
      6,
      7
    ],
    "weight": 8,
    "tags": [
      "major",
      "work",
      "social"
    ],
    "req": {
      "major": [
        "edu"
      ]
    },
    "title": "教师编的独木桥",
    "text": "小学教育专业的同学，大多在准备教师编。岗位有限，竞争激烈，有人考了两次还没上岸。你去小学实习，孩子们围着你叫老师，你忽然觉得这份工作不只是稳定。",
    "choices": [
      {
        "t": "全力考教师编",
        "e": {
          "study": 5,
          "social": 2,
          "anxiety": 3
        },
        "f": "edu_teacher",
        "note": "你每天刷教综和学科知识，模拟上课练到嗓子哑。"
      },
      {
        "t": "去私立学校 / 教培",
        "e": {
          "social": 4,
          "skill": 3,
          "study": -1,
          "body": -1
        },
        "money": 600,
        "interview": true,
        "f": "edu_private",
        "note": "你拿到了一份私立学校的 offer，工资高一点，也更累。"
      },
      {
        "t": "考公 / 事业单位",
        "e": {
          "study": 2,
          "social": 2
        },
        "f": "edu_civil",
        "note": "你开始看教育和文旅系统的岗位。",
        "money": -45
      }
    ]
  },
  {
    "id": "m_music_gig",
    "stage": [
      5,
      6,
      7
    ],
    "weight": 8,
    "tags": [
      "major",
      "work",
      "social"
    ],
    "req": {
      "major": [
        "music"
      ]
    },
    "title": "舞台与琴房",
    "text": "音乐专业的毕业去向，比外人想的更现实：演出、艺考培训、学校音乐老师、自媒体，还有人转行。你刚结束一场小型演出，台下人不多，但掌声很真诚。",
    "choices": [
      {
        "t": "继续演出，走职业音乐人",
        "e": {
          "skill": 3,
          "social": 2,
          "anxiety": 3
        },
        "money": 300,
        "f": "music_gig",
        "note": "你开始接商演和 livehouse，收入不稳定，但每次上台都很清醒。"
      },
      {
        "t": "考教师编 / 艺考培训",
        "e": {
          "study": 2,
          "social": 2,
          "mind": -1
        },
        "f": "music_teacher",
        "note": "你开始带艺考生，发现教别人比自己做更难。"
      },
      {
        "t": "做音乐自媒体",
        "e": {
          "social": 2,
          "skill": 2,
          "study": -1
        },
        "f": "music_media",
        "note": "你把排练和演出剪成视频，慢慢有了自己的观众。"
      }
    ]
  },
  {
    "id": "m_auto_career",
    "stage": [
      5,
      6,
      7
    ],
    "weight": 8,
    "tags": [
      "major",
      "work",
      "skill"
    ],
    "req": {
      "major": [
        "auto"
      ]
    },
    "title": "机器人、电网与智能制造",
    "text": "自动化专业的招聘会，机器人、电网、半导体设备和智能制造企业都来了。你想起实验室里那台调了三个月还没跑稳的小车，忽然觉得「落地」两个字比比赛难得多。",
    "choices": [
      {
        "t": "去机器人 / 智能制造企业",
        "e": {
          "skill": 5,
          "body": -2
        },
        "money": 600,
        "interview": true,
        "f": "auto_robot",
        "note": "你进了产线，知道了实验室 demo 和量产之间隔着多少坑。"
      },
      {
        "t": "考国家电网",
        "e": {
          "study": 5,
          "social": 2
        },
        "f": "auto_grid",
        "note": "你开始准备电网考试，觉得稳定也是一种选择。",
        "money": -45
      },
      {
        "t": "考研，往控制 / 具身智能走",
        "e": {
          "study": 6,
          "anxiety": 3
        },
        "f": "auto_grad",
        "note": "你决定再读三年，押注机器人方向。"
      }
    ]
  },
  {
    "id": "r_zhangxuefeng",
    "stage": [
      2,
      4,
      6,
      8
    ],
    "weight": 18,
    "tags": [
      "life",
      "hot",
      "calendar",
      "social"
    ],
    "req": {
      "calendarYear": 2026,
      "yearMin": 2022
    },
    "title": "2026 年 3 月 24 日",
    "text": "下午，宿舍群忽然安静下来。有人发了一条新闻：张雪峰因心源性猝死去世，41 岁。那个在视频里语速很快、总劝普通家庭孩子「先吃饱饭」的人，停在了这个春天。你想起填志愿那年，家里人围在电脑前，把他的视频看了一遍又一遍。",
    "choices": [
      {
        "t": "把他讲过的专业选择，重新想一遍",
        "e": {
          "experience": 3,
          "study": 2,
          "anxiety": 1
        },
        "f": "zx_memory",
        "note": "你翻出当年的志愿表。有些建议你听进去了，有些路你还是想自己走。"
      },
      {
        "t": "去操场跑一圈，然后给家里打个电话",
        "e": {
          "mind": 2,
          "anxiety": -3
        },
        "f": "zx_call",
        "note": "电话接通，你妈问「吃饭了吗」。你说吃了，忽然不知道该怎么往下说。",
        "money": -30
      },
      {
        "t": "在评论区写一句谢谢，然后关掉手机",
        "e": {
          "mind": 2,
          "social": 2,
          "study": -1
        },
        "f": "zx_thanks",
        "note": "你写：「谢谢您替普通家庭的孩子说了那么多实话。」然后把手机扣在桌上。"
      }
    ]
  },
  {
    "id": "r_kaoyan_prep",
    "stage": [
      5,
      6,
      7
    ],
    "weight": 5,
    "tags": [
      "life",
      "study",
      "money"
    ],
    "req": {
      "yearMin": 2020
    },
    "title": "考研报班与自习室",
    "text": "考研自习室的座位开始紧张。有人报了全程班，有人花几百块买了固定座位，也有人决定自己在宿舍学。你算了一笔账：钱、时间、效率，哪一样都不能少。",
    "choices": [
      {
        "t": "报全程班，跟着老师走",
        "e": {
          "study": 6,
          "anxiety": -2
        },
        "money": -2000,
        "needMoney": 2000,
        "f": "kaoyan_class",
        "note": "你有了固定的课程表，心里踏实了不少。"
      },
      {
        "t": "买自习室固定座位",
        "e": {
          "study": 5,
          "anxiety": -1
        },
        "money": -500,
        "f": "kaoyan_seat",
        "note": "你每天七点到自习室，座位靠窗，能看到浮山的雾。"
      },
      {
        "t": "自己复习，省下报班钱",
        "e": {
          "study": 2,
          "anxiety": 4
        },
        "f": "kaoyan_self",
        "note": "你靠网课和真题自己啃，偶尔会怀疑，但没停下。"
      }
    ]
  },
  {
    "id": "r_civil_prep",
    "stage": [
      5,
      6,
      7
    ],
    "weight": 4,
    "tags": [
      "life",
      "study",
      "social"
    ],
    "req": {
      "yearMin": 2020
    },
    "title": "考公的岔路",
    "text": "国考、省考、选调的公告一轮接一轮。室友在刷行测，另一个室友在准备事业编，还有人说「先考不上就去企业」。你翻着岗位表，发现专业限制比想象中更细。",
    "choices": [
      {
        "t": "报班系统备考",
        "e": {
          "study": 5,
          "social": 2
        },
        "money": -1500,
        "needMoney": 1500,
        "f": "civil_class",
        "note": "你跟着老师学申论，第一次知道「材料」里每一句都有用。"
      },
      {
        "t": "自己刷题，重点冲省考",
        "e": {
          "study": 5,
          "anxiety": 3
        },
        "f": "civil_self",
        "note": "你把历年真题刷了两遍，错题本越来越厚。"
      },
      {
        "t": "先找工作，考公当备选",
        "e": {
          "social": 2,
          "skill": 2,
          "study": -1
        },
        "f": "civil_backup",
        "note": "你开始投简历，把考公资料放在了一边。"
      }
    ]
  },
  {
    "id": "r_dakeng_bbq",
    "stage": [
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8
    ],
    "weight": 4,
    "tags": [
      "life",
      "money",
      "social"
    ],
    "title": "大坑烧烤",
    "text": "晚上十点，室友突然说：「走，去大坑吃烧烤。」几个人穿过夜色，坐在塑料凳上，点了肉串、板筋、烤饼和一大瓶可乐。账单 55 元，人均不贵，但那种热闹很难得。",
    "choices": [
      {
        "t": "去，AA 一顿",
        "e": {
          "social": 2,
          "mind": 2,
          "anxiety": -3
        },
        "money": -55,
        "f": "dakeng_bbq",
        "note": "你们吃到快十二点，回宿舍的路上还在笑。"
      },
      {
        "t": "这次不去，省钱",
        "e": {
          "study": 2,
          "anxiety": 2
        },
        "f": "dakeng_skip",
        "note": "你留在宿舍，听着他们回来的笑声，有一点羡慕。"
      }
    ]
  },
  {
    "id": "r_tieba_join",
    "stage": [
      1
    ],
    "weight": 30,
    "tags": [
      "life",
      "social",
      "tieba"
    ],
    "title": "青大吧",
    "text": "室友在刷青岛大学吧：有人问选课，有人出二手，有人发食堂测评，也有人吵架。他问你要不要注册个号：「大学四年，总得有个地方说说话。」",
    "choices": [
      {
        "t": "注册账号，逛逛青大吧",
        "e": {
          "social": 2,
          "experience": 2,
          "mind": -1
        },
        "f": "tieba_user",
        "note": "你注册了账号，第一次发帖问「青大哪个食堂好吃」，收到十几条回复。"
      },
      {
        "t": "只看不发，当个潜水党",
        "e": {
          "experience": 2,
          "mind": 2
        },
        "f": "tieba_lurker",
        "note": "你默默收藏了几个攻略帖，没让任何人知道。",
        "money": -60
      },
      {
        "t": "不玩贴吧，专心现实生活",
        "e": {
          "study": 2,
          "mind": 2
        },
        "f": "tieba_no",
        "note": "你关掉页面，觉得现实里的朋友已经够了。",
        "money": -45
      }
    ]
  },
  {
    "id": "r_tieba_smallbar",
    "stage": [
      1,
      2,
      3,
      4
    ],
    "weight": 12,
    "repeatable": true,
    "random": false,
    "tags": [
      "tieba",
      "social",
      "life"
    ],
    "req": {
      "flag": "tieba_user",
      "notFlag": "tieba_smallbar"
    },
    "title": "当上小吧主",
    "text": "青大吧招小吧，你抱着试试的心态报了名。几天后，吧主把你拉进吧务群：「以后广告、引战、二手骗子，你看着处理。」你第一次有了「管一块地方」的感觉。",
    "choices": [
      {
        "t": "认真删广告，按吧规处理",
        "e": {
          "social": 2,
          "mind": 2,
          "anxiety": 2
        },
        "f": "tieba_smallbar",
        "note": "你每天巡吧半小时，删了不少广告，也被人私信骂过。"
      },
      {
        "t": "组织吧友做新生答疑",
        "e": {
          "social": 3,
          "experience": 2
        },
        "f": "tieba_smallbar",
        "note": "你整理了一份新生攻略，被吧主置顶了。虽然分工不同，你也算正式进了吧务组。",
        "money": -45
      },
      {
        "t": "只挂名，不太管事",
        "e": {
          "social": -1,
          "mind": 2
        },
        "f": "tieba_idle",
        "note": "你偶尔上线看看，更多时候还是忙自己的事。吧务群里有人 @ 你：「广告又刷屏了，管管？」你回了句「在忙」。"
      }
    ]
  },
  {
    "id": "r_tieba_barowner",
    "stage": [
      5
    ],
    "weight": 10,
    "random": false,
    "tags": [
      "tieba",
      "social",
      "hot"
    ],
    "req": {
      "flag": "tieba_user",
      "flagAny": [
        "tieba_smallbar",
        "tieba_helper"
      ]
    },
    "title": "竞选吧主",
    "text": "吧主毕业了，青大吧开始选新吧主。有人拉票，有人整理吧务记录，也有人在吧里发长文谈「青大吧应该是什么样」。你看着自己当小吧时删过的帖子，犹豫要不要站出来。",
    "choices": [
      {
        "t": "竞选吧主，把吧务做规范",
        "e": {
          "social": 3,
          "anxiety": 3,
          "experience": 3
        },
        "f": "tieba_barowner",
        "note": "你当选了。置顶帖里写着：「欢迎来青大吧，理性发言，互相帮忙。」"
      },
      {
        "t": "支持朋友竞选，自己继续当小吧",
        "e": {
          "social": 2,
          "mind": 2
        },
        "f": "tieba_supporter",
        "note": "你帮朋友拉票、写吧务计划，觉得这样也挺好。",
        "money": -45
      },
      {
        "t": "退出吧务，专心考研 / 就业",
        "e": {
          "study": 5,
          "mind": 2
        },
        "f": "tieba_retire",
        "note": "你把吧务群设成免打扰，把时间还给了自己。",
        "money": -60
      }
    ]
  },
  {
    "id": "r_tieba_scandal",
    "stage": [
      5,
      6,
      7,
      8
    ],
    "weight": 8,
    "tags": [
      "tieba",
      "social",
      "hot"
    ],
    "req": {
      "flag": "tieba_user"
    },
    "title": "学校绯闻与删帖",
    "text": "吧里突然出现一条关于学校某学院老师的爆料帖，几小时内回复过百。有人让你删帖，有人说「吃瓜而已，别当真」，也有人提醒「没有证据的爆料可能伤人」。你看着后台的删除按钮，迟迟没点下去。",
    "choices": [
      {
        "t": "先核实，保留合理讨论，删人身攻击",
        "e": {
          "social": 2,
          "mind": 2,
          "study": -1
        },
        "f": "tieba_moderate",
        "note": "你发了一条吧务说明：可以讨论，不要造谣，不要挂人。帖子活了下来。"
      },
      {
        "t": "直接删帖，避免学校追责",
        "e": {
          "social": -2,
          "anxiety": -2,
          "mind": -1
        },
        "f": "tieba_delete",
        "note": "帖子没了，你也暂时不用担心被追责，但吧里开始质疑吧务「只会删帖」。"
      },
      {
        "t": "保留吃瓜帖，让子弹飞一会儿",
        "e": {
          "social": 2,
          "anxiety": 4
        },
        "f": "tieba_keep",
        "note": "帖子越来越热，你一边吃瓜，一边担心事情失控。"
      }
    ]
  },
  {
    "id": "r_tieba_meetup",
    "stage": [
      2,
      3,
      4,
      5,
      6,
      7,
      8
    ],
    "weight": 7,
    "tags": [
      "tieba",
      "life",
      "money",
      "social"
    ],
    "req": {
      "flag": "tieba_user"
    },
    "title": "吧友线下聚餐",
    "text": "吧里几个常冒泡的 ID 约在线下见面，地点还是大坑烧烤。你有点紧张：网上聊得热闹，现实里会不会尴尬？到了才发现，大家和帖子里差不多，只是少了点表情包。",
    "choices": [
      {
        "t": "去，AA 一顿，认识新朋友",
        "e": {
          "social": 3,
          "mind": 2,
          "anxiety": -3
        },
        "money": -55,
        "f": "tieba_meetup",
        "note": "你们从贴吧八卦聊到考研就业，散场时约好下次再聚。"
      },
      {
        "t": "线上聊就好，不见面",
        "e": {
          "mind": 2,
          "social": 1,
          "study": -1
        },
        "f": "tieba_online",
        "note": "你留在宿舍刷帖，觉得距离也是一种安全感。"
      }
    ]
  },
  {
    "id": "r_tieba_lurker_news",
    "stage": [
      3,
      4,
      5,
      6
    ],
    "weight": 6,
    "tags": [
      "tieba",
      "life",
      "hot"
    ],
    "req": {
      "flag": "tieba_lurker"
    },
    "title": "潜水党的吃瓜时刻",
    "text": "你虽然不发帖，但每天都会刷青大吧。今天吧里在讨论食堂涨价，明天在传某栋宿舍要改造，后天又有人发了一篇很长的毕业感言。你像看连续剧一样，一页页翻过去。",
    "choices": [
      {
        "t": "继续潜水，偶尔点个赞",
        "e": {
          "mind": 2,
          "experience": 2
        },
        "f": "tieba_lurk_keep",
        "note": "你没有留下痕迹，但知道了很多学校里的消息。",
        "money": -30
      },
      {
        "t": "忍不住回了一帖",
        "e": {
          "social": 2,
          "experience": 2,
          "anxiety": 1
        },
        "f": "tieba_first_post",
        "note": "你第一次回复，居然有人接话。你盯着屏幕笑了一下。"
      }
    ]
  }
]
