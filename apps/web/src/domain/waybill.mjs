// Electronic waybill: auto-filled fields and the state machine (PRD section 7).
import {mediumById} from './catalog.mjs';
import {routeById} from './geo.mjs';

export const WAYBILL_STATUSES = [
  '草稿',
  '待签发',
  '已签发',
  '装货中',
  '在途',
  '已卸货',
  '已归档',
  '已作废',
  '签发失败',
];

export const WAYBILL_FLOW = {
  草稿: ['待签发', '已作废'],
  待签发: ['已签发', '签发失败', '已作废'],
  签发失败: ['待签发', '已作废'],
  // A change of vehicle or driver after issuance sends the waybill back through the gate.
  已签发: ['装货中', '已作废', '待签发'],
  装货中: ['在途'],
  在途: ['已卸货'],
  已卸货: ['已归档'],
  已归档: [],
  已作废: [],
};

// A waybill is "valid" for park entry and ticket creation once it is issued and
// not yet finished (rule B06: no valid waybill, no loading).
export const VALID_FOR_LOADING = ['已签发', '装货中'];
export const ACTIVE = ['已签发', '装货中', '在途'];

export const canTransition = (from, to) => (WAYBILL_FLOW[from] || []).includes(to);

export function transition(state, wb, to, note = '') {
  if (!canTransition(wb.status, to)) throw new Error(`运单当前为「${wb.status}」，不能转为「${to}」`);
  wb.status = to;
  wb.timeline.push({status: to, time: state.now, note});
  return wb;
}

// Required fields a user must choose; everything else is filled from archives.
export const REQUIRED_INPUT = {
  shipper: '托运人',
  consignee: '收货人',
  mediumId: '危险货物',
  quantity: '数量',
  vehicleId: '牵引车',
  driverId: '驾驶员',
  escortMode: '押运方式',
  routeId: '报备路线',
  type: '运单类型',
};

export function missingFields(input) {
  const missing = Object.entries(REQUIRED_INPUT).filter(
    ([k]) => input[k] === undefined || input[k] === null || input[k] === '',
  );
  if (input.escortMode === '随车押运员' && !input.escortId) missing.push(['escortId', '押运员']);
  return missing.map(([, label]) => label);
}

// "能自动采的一律不让人填": everything derivable from the chosen vehicle, driver
// and medium comes from the archives.
export function autoFields(state, input) {
  const vehicle = state.vehicles.find(v => v.id === input.vehicleId);
  const tank = vehicle && state.tanks.find(t => t.id === vehicle.tankId);
  const medium = mediumById(input.mediumId);
  const enterprise = vehicle && state.enterprises.find(e => e.id === vehicle.enterpriseId);
  const route = routeById(input.routeId);
  return {
    enterpriseId: vehicle?.enterpriseId || null,
    carrier: enterprise?.name || vehicle?.extEnterprise || '',
    plate: vehicle?.plate || '',
    trailerPlate: vehicle?.trailerPlate || '',
    tankId: tank?.id || null,
    tankNo: tank?.no || '',
    mediumName: medium?.name || '',
    un: medium?.un || '',
    cls: medium?.cls || '',
    packaging: '罐式',
    eEscortNo: input.escortMode === '电子押运' ? enterprise?.eEscortNo || '' : '',
    loadPlace: '启明开发区',
    unloadPlace: input.consignee ? input.unloadPlace || '' : '',
    routeName: route?.name || '',
  };
}

export function nextWaybillNo(state) {
  state.seq.YD = (state.seq.YD || 0) + 1;
  return `YD${state.now.slice(0, 10).replaceAll('-', '')}${String(state.seq.YD).padStart(4, '0')}`;
}

// Creates a waybill. `submit` saves it straight to 待签发 (mainline step ②);
// otherwise it stays a draft.
export function createWaybill(state, input, {submit = false} = {}) {
  if (submit) {
    const missing = missingFields(input);
    if (missing.length) throw new Error(`请补全：${missing.join('、')}`);
  }
  const no = nextWaybillNo(state);
  const wb = {
    id: no,
    no,
    createdAt: state.now,
    status: '草稿',
    loaderId: 'L1',
    loadTime: state.now,
    escortId: null,
    ...input,
    ...autoFields(state, input),
    timeline: [{status: '草稿', time: state.now, note: '企业建单，档案字段自动带出'}],
    gate: null,
    appointment: null,
    ticketId: null,
    alarmIds: [],
    orderIds: [],
  };
  state.waybills.unshift(wb);
  if (submit) transition(state, wb, '待签发', '保存并提交签发');
  return wb;
}

// Editing is allowed before issuance; a failed issuance can be corrected and
// resubmitted.
export function updateWaybill(state, wb, input) {
  if (!['草稿', '签发失败', '待签发'].includes(wb.status)) throw new Error('已签发的运单不能修改');
  Object.assign(wb, input, autoFields(state, {...wb, ...input}));
  if (wb.status === '签发失败') transition(state, wb, '待签发', '修改后重新提交');
  return wb;
}

export function voidWaybill(state, wb, reason) {
  if (!reason) throw new Error('请填写作废原因');
  transition(state, wb, '已作废', reason);
  wb.voidReason = reason;
  return wb;
}

// The ten-step chain shown on the waybill timeline; returns the index of the last
// step this waybill has reached.
export const CHAIN = ['下单', '建任务', '签发闸门', '门禁', '装卸', '出场', '在途', '卸货归档', '评价', '回边'];
export function chainIndex(wb) {
  const has = s => wb.timeline.some(t => t.status === s);
  if (wb.status === '已归档') return wb.evaluated ? 8 : 7;
  if (has('已卸货')) return 7;
  if (wb.status === '在途') return 6;
  if (wb.exitedAt) return 5;
  if (wb.status === '装货中') return 4;
  if (wb.parkEntry) return 3;
  if (wb.status === '已签发') return 2;
  if (wb.status === '待签发' || wb.status === '签发失败') return 1;
  return 0;
}
