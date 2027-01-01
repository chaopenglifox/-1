/* 小红圈原型 · 人物资料（全部为假数据，仅用于原型演示）
   USERS 按 data.js 里的 seller 名建索引；每个用户严格拆成 public / private 两部分。
   公开主页只拿 public 字段（People.publicView 白名单复制）；private 只有本人「我的」页读取。
   ME = 当前登录用户（昵称「我」），不放进 USERS；发布的服务 / 二手 / 任务用 seller === '我' 关联。 */
const USERS = {
  '周师傅': {
    public: {
      name: '周师傅', av: '周', role: '清洁师傅',
      bio: '做退租和民宿清洁第 6 年，自带全套工具，按退租验收标准逐项清洁。',
      city: 'Waterloo', joined: '2025年3月', doneCount: 38,
      goodTags: [{ t: '干净细致', n: 24 }, { t: '沟通顺畅', n: 19 }, { t: '准时', n: 16 }, { t: '验收一次过', n: 11 }],
      badge: '已实名'
    },
    private: {
      email: 'demo.zhou@xiaohongquan.example', phone: '0400 000 101', balance: 326.5, pendingIncome: 120,
      bankTail: '•••• 1048', idVerified: true, address: 'Waterloo NSW 2017',
      notifySettings: { orders: true, messages: true, promotions: false }
    }
  },
  '李师傅': {
    public: {
      name: '李师傅', av: '李', role: '搬家师傅',
      bio: '有自己的厢货，做上门搬家、家具组装和 IKEA 提货，熟悉悉尼东区和南区。',
      city: 'Zetland', joined: '2025年2月', doneCount: 9,
      goodTags: [{ t: '有力气', n: 5 }, { t: '准时', n: 4 }, { t: '沟通顺畅', n: 3 }],
      badge: '已实名'
    },
    private: {
      email: 'demo.li@xiaohongquan.example', phone: '0400 000 102', balance: 158, pendingIncome: 95,
      bankTail: '•••• 2036', idVerified: true, address: 'Zetland NSW 2017',
      notifySettings: { orders: true, messages: true, promotions: false }
    }
  },
  '赵师傅': {
    public: {
      name: '赵师傅', av: '赵', role: '清洁师傅',
      bio: '专做退租和搬家前后清洁，按中介验收清单逐项检查，工具和药剂自带。',
      city: 'Zetland', joined: '2025年3月', doneCount: 15,
      goodTags: [{ t: '干净细致', n: 8 }, { t: '沟通顺畅', n: 5 }, { t: '准时', n: 4 }],
      badge: '已实名'
    },
    private: {
      email: 'demo.zhao@xiaohongquan.example', phone: '0400 000 103', balance: 204, pendingIncome: 0,
      bankTail: '•••• 3187', idVerified: true, address: 'Zetland NSW 2017',
      notifySettings: { orders: true, messages: false, promotions: false }
    }
  },
  '王师傅': {
    public: {
      name: '王师傅', av: '王', role: '机场接送司机',
      bio: '悉尼机场接送第 5 年，5 座轿车干净舒适，每单含 2 件行李。',
      city: 'Sydney', joined: '2025年1月', doneCount: 12,
      goodTags: [{ t: '准时', n: 6 }, { t: '沟通顺畅', n: 4 }, { t: '车况好', n: 3 }],
      badge: '已实名'
    },
    private: {
      email: 'demo.wang@xiaohongquan.example', phone: '0400 000 104', balance: 142, pendingIncome: 65,
      bankTail: '•••• 4295', idVerified: true, address: 'Sydney NSW 2000',
      notifySettings: { orders: true, messages: true, promotions: false }
    }
  },
  '陈老师': {
    public: {
      name: '陈老师', av: '陈', role: '辅导老师',
      bio: '澳洲注册教师，教初高中数学，也帮新租客用中文讲清租房合同条款。',
      city: 'Chatswood', joined: '2025年2月', doneCount: 26,
      goodTags: [{ t: '讲解清楚', n: 14 }, { t: '耐心负责', n: 10 }, { t: '提分明显', n: 6 }],
      badge: '已实名'
    },
    private: {
      email: 'demo.chen@xiaohongquan.example', phone: '0400 000 105', balance: 418, pendingIncome: 45,
      bankTail: '•••• 5372', idVerified: true, address: 'Chatswood NSW 2067',
      notifySettings: { orders: true, messages: true, promotions: true }
    }
  },
  '刘管家': {
    public: {
      name: '刘管家', av: '刘', role: '生活管家',
      bio: '在悉尼做跑腿和生活代办，取送文件、代买代排队都可以，收费透明。',
      city: 'Sydney', joined: '2025年6月', doneCount: 7,
      goodTags: [{ t: '回复及时', n: 4 }, { t: '办事靠谱', n: 3 }],
      badge: '已实名'
    },
    private: {
      email: 'demo.liu@xiaohongquan.example', phone: '0400 000 106', balance: 73.5, pendingIncome: 0,
      bankTail: '•••• 6408', idVerified: true, address: 'Sydney NSW 2000',
      notifySettings: { orders: true, messages: true, promotions: false }
    }
  },
  '钱师傅': {
    public: {
      name: '钱师傅', av: '钱', role: '接送司机',
      bio: '7 座商务车司机，悉尼机场接送和华人区包车都能接，航班晚点会免费等。',
      city: 'Hurstville', joined: '2025年4月', doneCount: 17,
      goodTags: [{ t: '准时', n: 9 }, { t: '车里整洁', n: 6 }, { t: '帮忙搬行李', n: 5 }],
      badge: '已实名'
    },
    private: {
      email: 'demo.qian@xiaohongquan.example', phone: '0400 000 107', balance: 289, pendingIncome: 95,
      bankTail: '•••• 7514', idVerified: true, address: 'Hurstville NSW 2220',
      notifySettings: { orders: true, messages: false, promotions: false }
    }
  },
  '小周': {
    public: {
      name: '小周', av: '周', role: '找房顾问',
      bio: '在悉尼做租房陪看第 4 年，熟悉 Zetland、Waterloo 一带的房源和合同流程。',
      city: 'Zetland', joined: '2025年3月', doneCount: 13,
      goodTags: [{ t: '熟悉房源', n: 6 }, { t: '办事靠谱', n: 5 }, { t: '守时', n: 4 }]
    },
    private: {
      email: 'demo.xiaozhou@xiaohongquan.example', phone: '0400 000 108', balance: 112, pendingIncome: 60,
      bankTail: '•••• 8620', idVerified: false, address: 'Zetland NSW 2017',
      notifySettings: { orders: true, messages: true, promotions: false }
    }
  },
  '房东Linda': {
    public: {
      name: '房东Linda', av: 'L', role: '房东',
      bio: '住在悉尼东区，自己打理一套 Zetland 两房公寓，希望找到爱干净的租客。',
      city: 'Zetland', joined: '2025年1月', doneCount: 6,
      goodTags: [{ t: '房子干净', n: 4 }, { t: '回复及时', n: 3 }, { t: '好商量', n: 2 }],
      badge: '已实名'
    },
    private: {
      email: 'demo.linda@xiaohongquan.example', phone: '0400 000 109', balance: 1560, pendingIncome: 780,
      bankTail: '•••• 9741', idVerified: true, address: 'Zetland NSW 2017',
      notifySettings: { orders: true, messages: true, promotions: false }
    }
  },
  '房东王': {
    public: {
      name: '房东王', av: '王', role: '房东',
      bio: 'Chatswood 本地房东，出租自家装修过的单间，步行到火车站。',
      city: 'Chatswood', joined: '2025年2月', doneCount: 5,
      goodTags: [{ t: '描述真实', n: 3 }, { t: '沟通顺畅', n: 2 }],
      badge: '已实名'
    },
    private: {
      email: 'demo.wanghouse@xiaohongquan.example', phone: '0400 000 110', balance: 640, pendingIncome: 320,
      bankTail: '•••• 1853', idVerified: true, address: 'Chatswood NSW 2067',
      notifySettings: { orders: true, messages: false, promotions: false }
    }
  },
  '小仓': {
    public: {
      name: '小仓', av: '仓', role: '仓储服务者',
      bio: '提供干净干燥的小件寄存和 Mini 仓储，按月起租，门禁和监控齐全。',
      city: 'Sydney', joined: '2025年7月', doneCount: 24,
      goodTags: [{ t: '存取方便', n: 11 }, { t: '环境干净', n: 9 }, { t: '价格实在', n: 6 }],
      badge: '已实名'
    },
    private: {
      email: 'demo.warehouse@xiaohongquan.example', phone: '0400 000 111', balance: 512, pendingIncome: 95,
      bankTail: '•••• 2964', idVerified: true, address: 'Sydney NSW 2000',
      notifySettings: { orders: true, messages: true, promotions: true }
    }
  },
  'Mia': {
    public: {
      name: 'Mia', av: 'M', role: '宠物照看师',
      bio: '做上门喂猫和宠物照看，也把家里用不上的书桌、教材低价转给需要的人。',
      city: 'Zetland', joined: '2025年2月', doneCount: 21,
      goodTags: [{ t: '爱干净', n: 9 }, { t: '回复及时', n: 7 }, { t: '描述真实', n: 5 }]
    },
    private: {
      email: 'demo.mia@xiaohongquan.example', phone: '0400 000 112', balance: 64, pendingIncome: 30,
      bankTail: '•••• 3075', idVerified: false, address: 'Zetland NSW 2017',
      notifySettings: { orders: true, messages: true, promotions: false }
    }
  },
  '阿杰': {
    public: {
      name: '阿杰', av: '阿', role: '同城帮手',
      bio: '周末帮邻居搬家具、取快递，也偶尔出闲置，Zetland 周边优先。',
      city: 'Zetland', joined: '2025年6月', doneCount: 11,
      goodTags: [{ t: '有力气', n: 6 }, { t: '准时', n: 5 }, { t: '爽快', n: 4 }],
      badge: '已实名'
    },
    private: {
      email: 'demo.jie@xiaohongquan.example', phone: '0400 000 113', balance: 148, pendingIncome: 0,
      bankTail: '•••• 4186', idVerified: true, address: 'Zetland NSW 2017',
      notifySettings: { orders: true, messages: true, promotions: false }
    }
  },
  'Lin': {
    public: {
      name: 'Lin', av: 'L', role: '家教老师',
      bio: '悉尼大学在读，教初中数学，也出一些自用的家具和学习用品。',
      city: 'Campsie', joined: '2025年4月', doneCount: 16,
      goodTags: [{ t: '讲解耐心', n: 9 }, { t: '准时', n: 7 }, { t: '备课认真', n: 5 }],
      badge: '已实名'
    },
    private: {
      email: 'demo.lin@xiaohongquan.example', phone: '0400 000 114', balance: 236, pendingIncome: 90,
      bankTail: '•••• 5297', idVerified: true, address: 'Campsie NSW 2194',
      notifySettings: { orders: true, messages: true, promotions: false }
    }
  },
  'Tom': {
    public: {
      name: 'Tom', av: 'T', role: '兼职司机',
      bio: '有澳洲 full licence，平日在悉尼周边工作，周末接机场接送的活。',
      city: 'Hurstville', joined: '2025年5月', doneCount: 8,
      goodTags: [{ t: '准时', n: 4 }, { t: '车技稳', n: 3 }],
      badge: '已实名'
    },
    private: {
      email: 'demo.tom@xiaohongquan.example', phone: '0400 000 115', balance: 97, pendingIncome: 70,
      bankTail: '•••• 6308', idVerified: true, address: 'Hurstville NSW 2220',
      notifySettings: { orders: true, messages: false, promotions: false }
    }
  },
  'Ann': {
    public: {
      name: 'Ann', av: 'A', role: '同城卖家',
      bio: '喜欢折腾小家电，闲置都擦干净再转手，搬家前低价出。',
      city: 'Burwood', joined: '2025年8月', doneCount: 3,
      goodTags: [{ t: '描述真实', n: 3 }, { t: '爽快', n: 2 }]
    },
    private: {
      email: 'demo.ann@xiaohongquan.example', phone: '0400 000 116', balance: 28, pendingIncome: 0,
      bankTail: '•••• 7419', idVerified: false, address: 'Burwood NSW 2134',
      notifySettings: { orders: true, messages: true, promotions: false }
    }
  },
  '小陈': {
    public: {
      name: '小陈', av: '小', role: '租客',
      bio: '刚搬来悉尼的租客，需要帮忙的事情会发在任务里，完工后会认真确认。',
      city: 'Zetland', joined: '2025年11月', doneCount: 4,
      goodTags: [{ t: '描述清楚', n: 4 }, { t: '沟通顺畅', n: 3 }, { t: '爽快', n: 2 }],
      badge: '已实名'
    },
    private: {
      email: 'demo.xiaochen@xiaohongquan.example', phone: '0400 000 117', balance: 42, pendingIncome: 0,
      bankTail: '•••• 8520', idVerified: true, address: 'Zetland NSW 2017',
      notifySettings: { orders: true, messages: true, promotions: false }
    }
  },
  'Sue': {
    public: {
      name: 'Sue', av: 'S', role: '上班族',
      bio: '平时爱做手工，周末有空帮人组装小家具。',
      city: 'Zetland', joined: '2026年1月', doneCount: 2,
      goodTags: [{ t: '做事利落', n: 2 }, { t: '好沟通', n: 1 }]
    },
    private: {
      email: 'demo.sue@xiaohongquan.example', phone: '0400 000 118', balance: 18, pendingIncome: 50,
      bankTail: '•••• 9631', idVerified: false, address: 'Zetland NSW 2017',
      notifySettings: { orders: true, messages: true, promotions: false }
    }
  }
};

/* 当前登录用户：昵称「我」。只有「我的」私有主页会读 ME.private；公开主页只读 People.publicView 的公开字段。 */
const ME = {
  public: {
    name: '我', av: '我', role: '小红圈用户',
    bio: '在悉尼生活的新移民，平时会找靠谱的本地服务，也会把用不上的东西转给需要的人。',
    city: 'Zetland', joined: '2026年1月', doneCount: 2,
    goodTags: [{ t: '沟通顺畅', n: 2 }, { t: '准时', n: 1 }],
    badge: '已实名'
  },
  private: {
    email: 'me@xiaohongquan.example', phone: '0400 000 000', balance: 86, pendingIncome: 0,
    bankTail: '•••• 4821', idVerified: true, address: 'Zetland NSW 2017',
    notifySettings: { orders: true, messages: true, promotions: false }
  }
};
