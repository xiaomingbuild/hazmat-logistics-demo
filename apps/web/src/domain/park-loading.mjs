// Loading at the park: work ticket bound to a valid waybill (B06), five mandatory
// checks (B01), three-way media comparison (B03), loading, release and exit.
// Every check is written to the inspection record (B02).
import {PARK} from './catalog.mjs';
import {createAlarm} from './alerts.mjs';
import {compareMedia} from './media.mjs';
import {certState} from './time.mjs';
import {transition, VALID_FOR_LOADING, voidWaybill} from './waybill.mjs';
import {voice} from './driver.mjs';
import {enterpriseById, nextId, personById, tankById, ticketById, vehicleById, waybillById} from './lookup.mjs';

export const INTERLOCKS = ['静电溢油', '鹤管归位', '钥匙管理', '气相流量', '快接报警', '人体静电', '语音提示'];

const valid = (expires, now) => certState(expires, now) !== '已过期';

// The arm for a waybill: a free arm carrying the same medium, else the first free arm.
function pickArm(state, mediumId) {
  const free = state.park.arms.filter(a => a.status === '空闲');
  return free.find(a => a.mediumId === mediumId) || free[0] || null;
}

export function createTicket(state, vehicleId) {
  const vehicle = vehicleById(state, vehicleId);
  const wb = state.waybills.find(
    w => w.vehicleId === vehicleId && VALID_FOR_LOADING.includes(w.status) && w.parkEntry && !w.exitedAt,
  );
  if (!wb) throw new Error(`${vehicle?.plate || '该车辆'} 无有效运单，不能生成装卸作业票（无单不作业）`);
  if (wb.ticketId && ticketById(state, wb.ticketId)?.status !== '核验不通过') throw new Error('该运单已有作业票');
  const arm = pickArm(state, wb.mediumId);
  if (!arm) throw new Error('暂无空闲鹤位');
  const ticket = {
    id: nextId(state, 'ZY'),
    waybillId: wb.id,
    vehicleId,
    plate: wb.plate,
    armId: arm.id,
    status: '待核验',
    createdAt: state.now,
    checks: fiveChecks(state, wb),
    confirmed: {},
    media: null,
    interlocks: Object.fromEntries(INTERLOCKS.map(name => [name, '待检'])),
    steps: {},
  };
  arm.status = '已分配';
  state.tickets.unshift(ticket);
  wb.ticketId = ticket.id;
  const queued = state.queue.find(q => q.waybillId === wb.id);
  if (queued && queued.status === '排队中') Object.assign(queued, {status: '已叫号', calledAt: state.now});
  return ticket;
}

// Five mandatory checks, pre-filled from the archives and the scanned tank.
export function fiveChecks(state, wb) {
  const vehicle = vehicleById(state, wb.vehicleId);
  const arrived = tankById(state, vehicle.tankId);
  const driver = personById(state, wb.driverId);
  const escort = wb.escortId ? personById(state, wb.escortId) : null;
  const now = state.now;
  const enterprise = enterpriseById(state, wb.enterpriseId);
  const peopleOk = valid(driver.cert.expires, now) && (!escort || valid(escort.cert.expires, now));
  return [
    {
      key: 'licenses',
      name: '车辆行驶证、道路运输证',
      pass: valid(vehicle.licenses.driving.expires, now) && valid(vehicle.licenses.transport.expires, now),
      detail: `有效期至 ${vehicle.licenses.driving.expires} / ${vehicle.licenses.transport.expires}`,
    },
    {
      key: 'people',
      name: '驾驶员、押运员从业资格',
      pass: peopleOk,
      detail: `${driver.name}${escort ? '、' + escort.name : `（电子押运 ${enterprise?.eEscortNo || ''}）`}`,
    },
    {
      key: 'inspection',
      name: '罐体检验有效期',
      pass: Boolean(arrived && valid(arrived.inspection.expires, now)),
      detail: arrived ? `${arrived.no} 至 ${arrived.inspection.expires}` : '未识别罐体',
    },
    {
      key: 'tank',
      name: '运单登记罐体与到场罐体一致',
      pass: arrived?.id === wb.tankId,
      detail: `运单登记 ${wb.tankNo}；现场扫码 ${arrived?.no || '—'}`,
    },
    {
      key: 'suitable',
      name: '到场罐体适装运单介质',
      pass: Boolean(arrived?.media.includes(wb.mediumId)),
      detail: arrived
        ? `适装：${arrived.media.length} 种，含运单介质：${arrived.media.includes(wb.mediumId) ? '是' : '否'}`
        : '—',
    },
  ];
}

function inspectionRecord(state, ticket, kind, result, detail) {
  state.inspections.unshift({
    id: nextId(state, 'CY'),
    time: state.now,
    ticketId: ticket.id,
    waybillId: ticket.waybillId,
    plate: ticket.plate,
    kind,
    result,
    detail,
    inspector: '启明开发区装卸管理员',
  });
}

// The on-site person confirms each pre-filled item; all confirmed and passing
// moves the ticket to 核验通过, any failure closes it as 核验不通过.
export function confirmChecks(state, ticketId) {
  const ticket = ticketById(state, ticketId);
  if (ticket?.status !== '待核验') throw new Error('作业票不在待核验状态');
  ticket.confirmed = Object.fromEntries(ticket.checks.map(c => [c.key, true]));
  const failed = ticket.checks.filter(c => !c.pass);
  const detail = failed.length ? failed.map(c => c.name).join('、') + ' 不符合' : '五项均符合';
  inspectionRecord(state, ticket, '五必查', failed.length ? '不通过' : '通过', detail);
  return ticket;
}

// Runs the comparison; a mismatch cuts loading, raises an alert with a work
// order, voids the waybill and puts the enterprise under one-vote-veto review.
export function runMediaCompare(state, ticketId) {
  const ticket = ticketById(state, ticketId);
  if (!ticket || !['待核验'].includes(ticket.status)) throw new Error('作业票不在核验阶段');
  if (!Object.keys(ticket.confirmed).length) throw new Error('请先完成五必查确认');
  const wb = waybillById(state, ticket.waybillId);
  const vehicle = vehicleById(state, ticket.vehicleId);
  const arm = state.park.arms.find(a => a.id === ticket.armId);
  ticket.media = compareMedia({
    waybillMedium: wb.mediumId,
    tank: tankById(state, vehicle.tankId),
    armMedium: arm.mediumId,
  });
  const checksOk = ticket.checks.every(c => c.pass);
  inspectionRecord(
    state,
    ticket,
    '介质三方比对',
    ticket.media.ok ? '一致' : '不一致',
    ticket.media.reason || '三方一致',
  );
  if (ticket.media.ok && checksOk) {
    ticket.status = '核验通过';
    return ticket;
  }
  ticket.status = '核验不通过';
  ticket.closedReason = ticket.media.reason || '五必查不符合';
  arm.status = '空闲';
  if (!ticket.media.ok) interceptMismatch(state, ticket, wb, vehicle);
  return ticket;
}

function interceptMismatch(state, ticket, wb, vehicle) {
  ticket.cutOff = true;
  const alarm = createAlarm(state, {
    type: '介质不匹配',
    level: 2,
    vehicleId: vehicle.id,
    driverId: wb.driverId,
    waybillId: wb.id,
    location: PARK.name,
    desc: `装车前介质三方比对不一致：${ticket.media.reason}，已物理切断（模拟）`,
    source: '园区装卸',
  });
  wb.alarmIds.push(alarm.id);
  if (alarm.orderId) wb.orderIds.push(alarm.orderId);
  voidWaybill(state, wb, `介质三方比对不一致（${ticket.media.reason}），运单作废，须重新核对后签发`);
  const enterprise = enterpriseById(state, wb.enterpriseId);
  enterprise?.pendingReview.unshift({
    time: state.now,
    item: '一票否决审查：介质不匹配',
    source: alarm.id,
    detail: `${wb.plate} ${ticket.media.reason}`,
  });
  const queued = state.queue.find(q => q.waybillId === wb.id);
  if (queued) queued.status = '已出场';
}

export function startLoading(state, ticketId) {
  const ticket = ticketById(state, ticketId);
  if (ticket?.status !== '核验通过') throw new Error('五必查与介质三方比对通过后才能开始装车');
  const wb = waybillById(state, ticket.waybillId);
  ticket.status = '装车中';
  ticket.steps.startedAt = state.now;
  ticket.interlocks = Object.fromEntries(INTERLOCKS.map(name => [name, '正常']));
  state.park.arms.find(a => a.id === ticket.armId).status = '作业中';
  transition(state, wb, '装货中', `作业票 ${ticket.id} 开始装车`);
  return ticket;
}

// After loading the arm must be back and the key released before exit.
export function finishStep(state, ticketId, step) {
  const ticket = ticketById(state, ticketId);
  if (ticket?.status !== '装车中') throw new Error('作业票不在装车中');
  const order = ['loadedAt', 'armReturnedAt', 'keyReleasedAt'];
  const index = order.indexOf(step);
  if (index < 0) throw new Error('未知步骤');
  if (order.slice(0, index).some(s => !ticket.steps[s]))
    throw new Error('请按顺序完成：装车完成 → 鹤管归位 → 钥匙释放');
  ticket.steps[step] = state.now;
  return ticket;
}

export function exitPark(state, ticketId) {
  const ticket = ticketById(state, ticketId);
  if (!ticket?.steps.keyReleasedAt) throw new Error('鹤管归位、钥匙释放后才能出场');
  const wb = waybillById(state, ticket.waybillId);
  const vehicle = vehicleById(state, ticket.vehicleId);
  ticket.status = '已完成';
  ticket.steps.exitedAt = state.now;
  state.park.arms.find(a => a.id === ticket.armId).status = '空闲';
  inspectionRecord(state, ticket, '出场确认', '通过', '鹤管归位、钥匙释放，车辆出场');
  wb.exitedAt = state.now;
  transition(state, wb, '在途', '装毕出场，运单转在途');
  const queued = state.queue.find(q => q.waybillId === wb.id);
  if (queued) queued.status = '已出场';
  Object.assign(vehicle, {state: '在途', routeId: wb.routeId, progress: 0.02, speed: 60});
  voice(state, wb.driverId, '已出场，请按报备路线行驶，途经事故多发路段请减速慢行。', '出场播报');
  return ticket;
}
