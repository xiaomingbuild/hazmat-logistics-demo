// Park gate (third-line check: qualification / code colour / waybill) and the
// waiting queue. Every scan is recorded; a block also raises an alert.
import {PARK} from './catalog.mjs';
import {createAlarm} from './alerts.mjs';
import {certState, minutesBetween} from './time.mjs';
import {nextId, personById, tankById, vehicleByPlate} from './lookup.mjs';

const valid = (expires, now) => certState(expires, now) !== '已过期';

// The waybill a vehicle can enter with: issued, booked to this park, not yet inside.
export function entryWaybill(state, vehicleId) {
  return state.waybills.find(
    w => w.vehicleId === vehicleId && w.status === '已签发' && w.appointment?.park === PARK.name && !w.parkEntry,
  );
}

function codeSummary(vehicle, driver) {
  const person = driver ? `驾驶员${driver.code}码` : '驾驶员未登记（无运单）';
  return `车辆${vehicle.code}码；${person}`;
}

export function scanGate(state, plateInput) {
  const vehicle = vehicleByPlate(state, plateInput || '');
  if (!vehicle) throw new Error(`未识别车牌「${plateInput}」`);
  const wb = entryWaybill(state, vehicle.id);
  const alreadyIn = state.waybills.find(w => w.vehicleId === vehicle.id && w.parkEntry && !w.exitedAt);
  if (alreadyIn && alreadyIn.status !== '已作废') throw new Error(`${vehicle.plate} 已在园内，无需重复核验`);
  // Without a waybill the driver is the one on the vehicle's latest waybill.
  const latest = state.waybills.find(w => w.vehicleId === vehicle.id && w.status !== '草稿');
  const driver = personById(state, (wb || latest)?.driverId);
  const tank = tankById(state, vehicle.tankId);
  const now = state.now;

  const qualificationProblems = [];
  if (!valid(vehicle.licenses.driving.expires, now) || !valid(vehicle.licenses.transport.expires, now)) {
    qualificationProblems.push('车辆证照过期');
  }
  if (!tank || !valid(tank.inspection.expires, now)) qualificationProblems.push('罐体检验过期');
  if (driver && !valid(driver.cert.expires, now)) qualificationProblems.push('驾驶员资格证过期');
  const codeProblems = [];
  if (vehicle.code === '红') codeProblems.push('车辆为红码');
  if (driver?.code === '红') codeProblems.push(`驾驶员 ${driver.name} 为红码`);

  const checks = [
    {
      key: 'qualification',
      name: '资质',
      pass: qualificationProblems.length === 0,
      detail: qualificationProblems.join('；') || '车辆双证、罐检、驾驶员资格有效',
    },
    {
      key: 'code',
      name: '码色',
      pass: codeProblems.length === 0,
      detail: codeProblems.join('；') || codeSummary(vehicle, driver),
    },
    {
      key: 'waybill',
      name: '运单',
      pass: Boolean(wb),
      detail: wb ? `${wb.no} 已签发并预约本园区` : '无已签发且预约本园区的电子运单',
    },
  ];
  const passed = checks.every(c => c.pass);
  const reason = checks
    .filter(c => !c.pass)
    .map(c => `${c.name}：${c.detail}`)
    .join('；');
  const record = {
    id: nextId(state, 'MJ'),
    time: now,
    plate: vehicle.plate,
    vehicleId: vehicle.id,
    waybillId: wb?.id || null,
    driverId: driver?.id || null,
    result: passed ? '放行' : '拦截',
    checks: Object.fromEntries(checks.map(c => [c.key, c.pass])),
    items: checks,
    reason,
    redCode: codeProblems.length > 0,
  };
  state.gateRecords.unshift(record);

  if (passed) {
    wb.parkEntry = {time: now, result: '放行'};
    wb.timeline.push({status: wb.status, time: now, note: '园区门禁三校通过，入园排队'});
    state.queue.unshift({
      id: nextId(state, 'PD'),
      waybillId: wb.id,
      plate: vehicle.plate,
      vehicleId: vehicle.id,
      arrivedAt: now,
      enteredAt: now,
      calledAt: null,
      status: '排队中',
    });
    vehicle.state = '装卸';
  } else {
    // A code-colour block is a level-2 alert (work order to the enterprise).
    const alarm = createAlarm(state, {
      type: '门禁拦截',
      level: record.redCode ? 2 : 1,
      vehicleId: vehicle.id,
      driverId: driver?.id || null,
      waybillId: (wb || latest)?.id || null,
      location: PARK.name,
      desc: `门禁拦截：${reason}`,
      source: '园区门禁',
    });
    record.alarmId = alarm.id;
  }
  return record;
}

export function callNext(state, queueId) {
  const item = state.queue.find(q => q.id === queueId);
  if (item?.status !== '排队中') throw new Error('该车辆不在排队中');
  item.status = '已叫号';
  item.calledAt = state.now;
  return item;
}

export const waitMinutes = (q, now) => minutesBetween(q.arrivedAt, q.calledAt || now);

// Today's average wait from arrival to being called (finished calls only).
export function averageWait(state) {
  const today = state.now.slice(0, 10);
  const called = state.queue.filter(q => q.calledAt && q.arrivedAt.startsWith(today));
  if (!called.length) return null;
  return Math.round(called.reduce((s, q) => s + waitMinutes(q), 0) / called.length);
}
