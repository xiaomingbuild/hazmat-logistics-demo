// Eight demo roles (PRD section 3). `scope` limits which records a role sees;
// `home` is the page opened when the role is selected.

export const ROLES = [
  {id: 'R1', name: '市领导 / 交通局领导', persona: '局长', scope: 'city', home: 'dispatch'},
  {id: 'R2', name: '交通局管理员', persona: '运输科科长', scope: 'city', home: 'archives'},
  {id: 'R3', name: '危运管理服务中心坐席', persona: '中心值班员', scope: 'hazmat', home: 'monitor'},
  {id: 'R4', name: '公安交管用户', persona: '交警支队民警', scope: 'authorized', home: 'joint'},
  {id: 'R5', name: '应急管理用户', persona: '应急局值班员', scope: 'authorized', home: 'joint'},
  {id: 'R6', name: '园区门岗 / 装卸管理员', persona: '启明开发区门岗', scope: 'park', home: 'park'},
  {id: 'R7', name: '运输企业管理员', persona: '驿岚危运 安全经理', scope: 'enterprise', home: 'waybills'},
  {id: 'R8', name: '驾驶员（模拟手机）', persona: '驾驶员 马某军', scope: 'self', home: 'driver'},
];

export const roleById = id => ROLES.find(r => r.id === id) || ROLES[0];

// The enterprise and driver the R7 / R8 personas belong to. Seed data creates
// these records with the same ids.
export const PERSONA = {enterpriseId: 'E02', driverId: 'D001'};
