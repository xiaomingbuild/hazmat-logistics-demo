// Fictional name parts. Enterprise trade names are invented two-character
// combinations; people are written as "surname + 某 + one character", the usual
// anonymised form in government case material; plates carry "模" (simulated),
// which no real plate uses.

export const CARRIER_BRANDS = [
  '澄远',
  '驿岚',
  '砾川',
  '衡沙',
  '青榆',
  '鸣塬',
  '苍渠',
  '黎垣',
  '溯峡',
  '禾堡',
  '翊坪',
  '曜滩',
  '岑原',
  '汀垣',
  '渊驿',
  '朴塬',
  '骁渠',
  '瀚垣',
  '沐川',
  '晟塬',
  '屹峡',
  '澜堡',
  '勉原',
  '拓垣',
  '珂川',
  '霁塬',
  '岱渠',
  '峪驿',
  '砺坪',
  '寰滩',
];

export const LOADERS = [
  {id: 'L1', name: '汀岚化工装车站', short: '汀岚化工'},
  {id: 'L2', name: '砾垣能源储运站', short: '砾垣能源'},
];

export const SHIPPERS = ['汀岚化工有限公司', '砾垣能源有限公司', '曜川煤化有限公司', '岑垣新材料有限公司'];

export const CONSIGNEES = [
  {name: '澜峡精细化工有限公司', district: '东区'},
  {name: '禾垣新材料有限公司', district: '中心区'},
  {name: '西塬燃气储配站', district: '西区'},
  {name: '南岚能源加油站', district: '南区'},
  {name: '翊川化工有限公司', district: '新区'},
  {name: '区外收货单位（示例）', district: '区外'},
];

export const SURNAMES = [
  '马',
  '王',
  '李',
  '张',
  '杨',
  '刘',
  '赵',
  '丁',
  '海',
  '田',
  '冯',
  '何',
  '金',
  '罗',
  '苏',
  '白',
  '周',
  '吴',
];
export const GIVEN = [
  '军',
  '涛',
  '斌',
  '强',
  '伟',
  '平',
  '海',
  '峰',
  '明',
  '亮',
  '刚',
  '勇',
  '杰',
  '辉',
  '东',
  '林',
  '波',
  '宁',
  '鹏',
  '成',
];

export const OUTSIDE_PREFIXES = ['邻K', '邻D', '邻M', '示A', '示D'];

export const personName = (surname, given) => `${surname}某${given}`;
export const plate = (prefix, n) => `${prefix}·模${String(n).padStart(4, '0')}`;
export const trailerPlate = (prefix, n) => `${prefix}·模${String(n + 5000).padStart(4, '0')}挂`;
