// Platform panorama and the planned business domains (content from the bureau's
// requirement materials; shown as positioning and function lists, no interaction).

export const LAYERS = [
  {
    key: 'users',
    name: '用户层',
    items: ['政府端（交通、公安、应急、市监、农业农村）', '企业端', '司机端', '公众端'],
    phase: '政府端、企业端、司机端一期',
  },
  {key: 'apps', name: '应用层 · 六大业务域', domains: true},
  {
    key: 'platform',
    name: '能力中台',
    items: [
      'C1 主数据',
      'C2 GIS',
      'C3 规则引擎',
      'C4 预警引擎',
      'C5 信用引擎',
      'C6 工单引擎',
      'C7 报表与开放接口',
      'C8 AI 能力',
    ],
    phase: 'C1–C7 一期；C8 仅第一档',
  },
  {
    key: 'data',
    name: '数据底座',
    items: ['主数据库', '运行主题库', '数据目录与共享交换', '数据质量与血缘'],
    phase: '一期',
  },
  {
    key: 'sense',
    name: '感知与接入',
    items: ['北斗终端', '主动安全装置', '视频', '温湿度', '地磅', '道闸', '政务接口', '企业接口'],
    phase: '一期以模拟数据演示',
  },
];

export const CROSS_CUTTING = {name: '运行监测与指挥中心', items: ['驾驶舱', '会商工作台', '应急调度'], phase: '一期'};

export const DOMAINS = [
  {
    key: 'D1',
    name: '运输安全监管',
    phase: '一期',
    note: '核心：危货闭环，普货、两客专项占位',
    page: 'waybills',
    children: [
      {name: '危货运输专项', phase: '一期'},
      {name: '普货运输专项', phase: '规划中', page: 'plan-freight'},
      {name: '客运（两客）专项', phase: '规划中', page: 'plan-passenger'},
    ],
  },
  {key: 'D2', name: '物流公共信息', phase: '规划中', note: '做"查得到"，不做"撮合成交"', page: 'plan-info'},
  {
    key: 'D3',
    name: '综合服务',
    phase: '一期',
    note: '一期仅园区预约通行与电子单证',
    page: 'park',
    children: [
      {name: '园区预约通行 · 电子单证', phase: '一期'},
      {name: '企业与司机服务台', phase: '规划中', page: 'plan-service'},
    ],
  },
  {
    key: 'D4',
    name: '冷链与特色农产品',
    phase: '规划中',
    note: '示例市定位乳制品 + 肉类（虚构）',
    page: 'plan-coldchain',
  },
  {key: 'D5', name: '数据服务与决策', phase: '一期', note: '核心：降本指标看板（年底交账）', page: 'costs'},
  {key: 'D6', name: '增值生态', phase: '远期', note: '供应链金融、保险、车后服务', page: 'plan-eco'},
];

export const AI_TIERS = [
  {
    phase: '已启用',
    name: '第一档 · 成熟即用（一期）',
    items: ['车载 DSM / ADAS / AEB 报警接入', '车牌与危标识别', '语音播报', '法规问答', '边缘—云协同'],
  },
  {
    phase: '二期',
    name: '第二档 · 平台侧建模',
    items: ['风险评分', '异常轨迹', '视频结构化', '监管助手', '文书生成', '申报审核', '轨迹真实性核验'],
  },
  {phase: '远期', name: '第三档 · 预测与优化', items: ['事故预测', '运力预测', '调度优化', '损耗归因']},
];

const f = (name, phase = '二期') => ({name, phase});

export const PLANNED = {
  'plan-freight': {
    title: '普通货物运输专项',
    domain: 'D1 运输安全监管',
    position: '复用危货已建的车辆动态监控内核、规则与工单引擎，把重型货车与牵引车纳入同一套监管，不另建系统。',
    functions: [
      f('重型货车与牵引车台账（对接道路运输政务数据）'),
      f('超限超载线索（对接治超站、地磅、称重检测数据）'),
      f('无运单 / 无资质运输识别'),
      f('货运企业动态监控落实情况考核'),
      f('与道路货运车辆公共平台的数据对接'),
    ],
  },
  'plan-passenger': {
    title: '客运（两客）专项',
    domain: 'D1 运输安全监管',
    position: '班线、包车、旅游客车接入同一监控内核，驾驶时长规则按客运口径单独配置。',
    functions: [
      f('班线客车、包车客车、旅游客车台账与线路管理'),
      f('客运驾驶时长规则监控（24 小时 ≤ 8 小时、日间连续 ≤ 4 小时、夜间连续 ≤ 2 小时）'),
      f('凌晨 2—5 时通行管控与停车休息核查'),
      f('客运站安检与实名制数据接入'),
      f('包车牌管理与非法营运线索'),
      f('恶劣天气与重大节假日专项管控'),
    ],
  },
  'plan-coldchain': {
    title: '冷链与特色农产品',
    domain: 'D4 冷链与特色农产品',
    position:
      '示例市冷链先从乳制品和肉类做起：牛奶冷藏与低温液态奶分拨配送、肉类冷链加工集聚，其他特色农产品放后续（虚构定位）。',
    functions: [
      f('冷链资源台账（冷库、冷藏车、产地集配中心、预冷设施）'),
      f('温湿度在线监测与断链事件识别'),
      f('冷链运单与全程追溯码'),
      f('产地集配作业（对接乳企与养殖场）'),
      f('断链预警与处置（复用预警与工单引擎）'),
      f('接入省级冷链物流公共信息服务平台'),
      f('品类流通损耗统计（接入降本看板）'),
    ],
  },
  'plan-info': {
    title: '物流公共信息',
    domain: 'D2 物流公共信息',
    position: '做"查得到"，不做"撮合成交"：只做信息发布与真实性校验，不介入合同、支付、开票。',
    functions: [
      f('物流资源一张图（园区、场站、冷库、危化品停车场、能源补给点、治超站）'),
      f('市场主体名录（资质、运力、经营范围、信用等级）'),
      f('运力资源池（只展示，不结算）'),
      f('货源与需求发布板（信息发布与真实性校验）'),
      f('通道与多式联运信息'),
      f('与省级网络货运监测、冷链公共信息、联网联控系统的数据交换'),
    ],
  },
  'plan-service': {
    title: '企业与司机服务台',
    domain: 'D3 综合服务',
    position: '让企业和司机愿意打开平台：每个功能都要回答"替企业省了什么"——省时间、省人、省罚款、省跑腿。',
    functions: [
      f('企业服务台：证照导办与进度、到期提醒、信用自查、政策与补贴直达、诉求投诉'),
      f('司机服务台：电子证照包、培训与考试、休息区与服务区导航、政策通知'),
      f('电子回单、电子磅单（一次录入多处复用）'),
      f('社会化监控与电子押运服务订购窗口'),
    ],
  },
  'plan-eco': {
    title: '增值生态',
    domain: 'D6 增值生态',
    position: '依赖真实运单流、轨迹流、结算流积累后才具备条件。一期只预留数据接口，并在数据目录中定义可开放字段。',
    functions: [
      f('供应链金融', '远期'),
      f('运输保险', '远期'),
      f('能源补给', '远期'),
      f('车后服务', '远期'),
      f('新能源车交易', '远期'),
    ],
  },
};
