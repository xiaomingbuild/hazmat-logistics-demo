// Who sees which alerts and who may act on them.
import {PERSONA} from './roles.mjs';

// Police see traffic-law alerts and red-code vehicles entering (they stop them
// at the checkpoint); emergency sees level 3 and medium mismatches.
const POLICE_TYPES = new Set(['超速', '疲劳', '分心', '偏离路线', '红码车辆入境']);

export function visibleAlarms(state, role) {
  if (role.scope === 'enterprise') return state.alarms.filter(a => a.enterpriseId === PERSONA.enterpriseId);
  if (role.id === 'R4') return state.alarms.filter(a => POLICE_TYPES.has(a.type));
  if (role.id === 'R5') return state.alarms.filter(a => a.level === 3 || a.type === '介质不匹配');
  return state.alarms;
}

export function visibleOrders(state, role) {
  const ids = new Set(visibleAlarms(state, role).map(a => a.id));
  return state.orders.filter(o => ids.has(o.alarmId));
}

// The hazmat service centre dispatches and escalates; the bureau and the centre
// review; the enterprise reports its handling.
export const canDispatch = role => ['R2', 'R3'].includes(role.id);
export const canReview = role => ['R2', 'R3'].includes(role.id);
export const canSubmit = role => role.id === 'R7';
export const readOnlyNote = role =>
  ['R4', 'R5'].includes(role.id) ? '授权数据项只读：处置由危运管理服务中心与属地企业办理' : '';
