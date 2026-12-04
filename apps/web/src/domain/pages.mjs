// Page registry: route key, menu group, title and the roles that may open it.
// The UI never shows page codes; `code` exists only to trace pages back to the PRD.

export const GROUPS = [
  {key: 'overview', name: '全局总览'},
  {key: 'before', name: '出车前审核'},
  {key: 'loading', name: '园区装货'},
  {key: 'transit', name: '途中监管'},
  {key: 'evaluate', name: '评价与奖惩'},
  {key: 'joint', name: '部门协同'},
  {key: 'settings', name: '规则与数据'},
  {key: 'driver', name: '司机手机端'},
  {key: 'planned', name: '规划中业务'},
];

const ALL_GOV = ['R1', 'R2'];

// Menu order follows one hazmat shipment: check before departure → load at the
// park → watch on the road → evaluate, and the evaluation feeds the next check.
export const PAGES = [
  {key: 'dispatch', code: 'P-23', group: 'overview', title: '调度大屏', roles: ['R1', 'R2'], dark: true},
  {key: 'cockpit', code: 'P-01', group: 'overview', title: '指挥中心大屏', roles: ['R1', 'R2'], fullscreen: true},
  {key: 'costs', code: 'P-09', group: 'overview', title: '降本成效看板', roles: ['R1', 'R2']},
  {key: 'reports', code: 'P-22', group: 'overview', title: '交账材料', roles: ['R1', 'R2']},
  {key: 'panorama', code: 'P-20', group: 'overview', title: '平台全景', roles: ['R1', 'R2']},
  // Profiles open from names across the site; not a menu entry.
  {key: 'profile', code: 'P-21', group: 'overview', title: '对象画像', roles: ['R1', 'R2', 'R3', 'R7'], hidden: true},

  {key: 'archives', code: 'P-02', group: 'before', title: '企业车辆人员档案', roles: ['R2', 'R7']},
  {key: 'waybills', code: 'P-04', group: 'before', title: '运单签发', roles: ['R2', 'R3', 'R7']},

  {key: 'park', code: 'P-05', group: 'loading', title: '园区入园与装货', roles: ['R2', 'R6']},

  {key: 'monitor', code: 'P-03', group: 'transit', title: '车辆实时监控', roles: ['R2', 'R3', 'R7']},
  {key: 'alerts', code: 'P-07', group: 'transit', title: '报警处置与整改', roles: ['R2', 'R3', 'R4', 'R5', 'R7']},
  {key: 'escort', code: 'P-08', group: 'transit', title: '远程押运（试点）', roles: ['R2', 'R3']},

  {key: 'credit', code: 'P-06', group: 'evaluate', title: '司机车辆信用码', roles: ['R2', 'R3', 'R7']},
  {key: 'evaluation', code: 'P-10', group: 'evaluate', title: '县区企业考评', roles: ['R1', 'R2']},

  {key: 'joint', code: 'P-11', group: 'joint', title: '公安应急联合监管', roles: ['R2', 'R4', 'R5']},

  {key: 'rules', code: 'P-12', group: 'settings', title: '报警与记分规则', roles: ['R2']},
  {key: 'ai', code: 'P-13', group: 'settings', title: '法规问答与 AI 能力', roles: ['R2']},
  {key: 'catalog', code: 'P-14', group: 'settings', title: '数据共享目录', roles: ['R2']},

  {key: 'driver', code: 'P-15', group: 'driver', title: '司机手机端（模拟）', roles: ['R8']},

  {key: 'plan-freight', code: 'P-30', group: 'planned', title: '普通货物运输', roles: ALL_GOV, planned: true},
  {key: 'plan-passenger', code: 'P-31', group: 'planned', title: '客运（两客）', roles: ALL_GOV, planned: true},
  {key: 'plan-coldchain', code: 'P-32', group: 'planned', title: '冷链与特色农产品', roles: ALL_GOV, planned: true},
  {key: 'plan-info', code: 'P-33', group: 'planned', title: '物流公共信息', roles: ALL_GOV, planned: true},
  {key: 'plan-service', code: 'P-34', group: 'planned', title: '企业与司机服务台', roles: ALL_GOV, planned: true},
  {key: 'plan-eco', code: 'P-35', group: 'planned', title: '金融保险等增值服务', roles: ALL_GOV, planned: true},
];

export const pageByKey = key => PAGES.find(p => p.key === key);
export const pageAllowed = (page, roleId) => Boolean(page && page.roles.includes(roleId));
export const pagesForRole = roleId => PAGES.filter(p => pageAllowed(p, roleId));

export function menuForRole(roleId) {
  return GROUPS.map(g => ({
    ...g,
    pages: PAGES.filter(p => p.group === g.key && !p.hidden && pageAllowed(p, roleId)),
  })).filter(g => g.pages.length);
}
