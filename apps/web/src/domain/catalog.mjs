// Fixed reference data shared by the seed, the rules and the pages.
// Districts are the fictional region's districts (PRD section 8); every
// enterprise, vehicle and person elsewhere is fictional.

export const DISTRICTS = ['中心区', '新区', '东区', '西区', '南区'];

export const PARK = {id: 'QM', name: '启明开发区', district: '新区'};

// UN numbers and classes follow the UN Model Regulations list; emergency notes are
// short demo summaries, not a substitute for the safety data sheet.
export const MEDIA = [
  {
    id: 'methanol',
    name: '甲醇',
    un: 'UN1230',
    cls: '第3类 易燃液体',
    highRisk: false,
    emergency: '远离火源，切断泄漏源；用抗溶性泡沫或干粉灭火；疏散下风向人员。',
  },
  {
    id: 'gasoline',
    name: '汽油',
    un: 'UN1203',
    cls: '第3类 易燃液体',
    highRisk: false,
    emergency: '禁止明火，围堵泄漏液体防止进入下水道；用泡沫、干粉灭火。',
  },
  {
    id: 'diesel',
    name: '柴油',
    un: 'UN1202',
    cls: '第3类 易燃液体',
    highRisk: false,
    emergency: '切断泄漏源，用沙土吸收；用泡沫、干粉或二氧化碳灭火。',
  },
  {
    id: 'lpg',
    name: '液化石油气',
    un: 'UN1075',
    cls: '第2.1项 易燃气体',
    highRisk: true,
    emergency: '立即疏散半径不少于 300 米，禁止一切火源；喷雾状水稀释，不得直接对泄漏口喷水。',
  },
  {
    id: 'ammonia',
    name: '液氨',
    un: 'UN1005',
    cls: '第2.3项 毒性气体',
    highRisk: true,
    emergency: '佩戴正压呼吸器，向上风向疏散；喷雾状水吸收，严禁人员进入泄漏区。',
  },
  {
    id: 'sulfuric',
    name: '硫酸',
    un: 'UN1830',
    cls: '第8类 腐蚀性物质',
    highRisk: false,
    emergency: '穿耐酸防护服，用沙土围堵；禁止用水直接冲击泄漏物。',
  },
  {
    id: 'hydrochloric',
    name: '盐酸',
    un: 'UN1789',
    cls: '第8类 腐蚀性物质',
    highRisk: false,
    emergency: '穿防酸碱服，用石灰或碳酸钠中和；防止进入水体。',
  },
  {
    id: 'coaltar',
    name: '煤焦油',
    un: 'UN1999',
    cls: '第3类 易燃液体',
    highRisk: false,
    emergency: '防止高温烫伤，冷却后用沙土收容；用泡沫、干粉灭火。',
  },
  {
    id: 'benzene',
    name: '苯',
    un: 'UN1114',
    cls: '第3类 易燃液体',
    highRisk: true,
    emergency: '佩戴防毒面具，切断火源；用泡沫覆盖抑制蒸发，疏散下风向人员。',
  },
];

export const mediumById = id => MEDIA.find(m => m.id === id);
export const mediumName = id => mediumById(id)?.name || '—';

// Tank kinds and the media each kind is approved to carry ("适装介质").
export const TANK_KINDS = {
  fuel: {name: '常压罐（成品油）', media: ['gasoline', 'diesel']},
  light: {name: '常压罐（醇类及轻质油）', media: ['methanol', 'gasoline', 'diesel']},
  aromatic: {name: '常压罐（芳烃）', media: ['benzene']},
  lpg: {name: '压力罐（液化气体）', media: ['lpg']},
  ammonia: {name: '压力罐（液氨）', media: ['ammonia']},
  acid: {name: '耐腐蚀罐', media: ['sulfuric', 'hydrochloric']},
  heated: {name: '保温罐', media: ['coaltar']},
};

export const WAYBILL_TYPES = ['一装一卸', '一装多卸', '多装一卸'];
export const ESCORT_MODES = ['随车押运员', '电子押运'];

// Training requirement used by gate item A07 (pre-job and annual, 24 hours each).
export const TRAINING_HOURS_REQUIRED = 24;
// Continuous-driving limit used by gate item A13 (daytime 4 hours) and the
// margin at which the gate treats the driver as "close to the limit".
export const CONTINUOUS_DRIVING_LIMIT_MIN = 240;
export const CONTINUOUS_DRIVING_MARGIN_MIN = 30;

// Five monitoring systems an enterprise must file (动管办法；需求规格 D1-M5-01).
export const INSTITUTIONS = [
  '平台建设与维护制度',
  '终端安装与使用制度',
  '监控人员职责制度',
  '违法信息处理与统计分析制度',
  '其他动态监控管理制度',
];
