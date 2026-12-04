// The three scripted scenarios (PRD section 6). Triggers only prepare data; every
// interception that follows comes from the same rules the pages use.
import {applyScore, POINTS} from './credit.mjs';
import {createAlarm, ensureOrder, escalate} from './alerts.mjs';
import {voice} from './driver.mjs';
import {issue} from './gate.mjs';
import {scanGate} from './park-gate.mjs';
import {createWaybill} from './waybill.mjs';
import {personById, vehicleById, waybillById, nextId} from './lookup.mjs';
import {MAINLINE_INPUT} from './mainline-input.mjs';
import {addMinutes} from './time.mjs';

export const ACTORS = {
  A: {driverId: 'D002', newVehicleId: 'V002', oldWaybillScenario: 'A'},
  B: {driverId: 'D003', vehicleId: 'V006'},
  C: {driverId: 'D004', vehicleId: 'V005', swappedTank: 'T900'},
};

const scenario = (state, key) => (state.scenarios[key] ||= {});

// --- A: red-code driver tries to load ---

export function triggerA(state) {
  const s = scenario(state, 'A');
  if (s.triggeredAt) throw new Error('剧本 A 已触发；如需重演请重置演示数据');
  const {driverId} = ACTORS.A;
  const driver = personById(state, driverId);
  const vehicle = vehicleById(state, ACTORS.A.newVehicleId);
  const events = [
    ['超速', '车速 96 km/h，限速 80 km/h', '超速'],
    ['疲劳', 'DSM 识别连续闭眼、打哈欠', '疲劳驾驶'],
  ];
  for (const [type, desc, indicator] of events) {
    const alarm = createAlarm(state, {type, level: 1, vehicleId: vehicle.id, driverId, desc, source: '车载 DSM'});
    alarm.status = '已归档';
    alarm.history.push({time: state.now, action: '处置完毕并归档，计入驾驶员记分', by: '危运管理服务中心'});
    applyScore(state, {
      kind: 'driver',
      id: driverId,
      delta: POINTS[indicator],
      reason: `${indicator}记分`,
      sourceType: '报警',
      sourceId: alarm.id,
    });
  }
  Object.assign(s, {triggeredAt: state.now, codeAfter: driver.code});
  return driver;
}

// Finished once 杨某斌 is restored and a new waybill with him passes the gate.
export function scenarioAFinished(state) {
  const s = state.scenarios.A;
  if (!s?.triggeredAt) return false;
  return state.waybills.some(w => w.driverId === ACTORS.A.driverId && w.createdAt >= s.triggeredAt && w.gate?.passed);
}

// --- B: fatigue on the road, three-level handling ---

export const B_STAGES = [
  '一级 · 系统语音提醒',
  '二级 · 坐席呼叫司机',
  '三级 · 通知企业 + 推送监管 + 联动应急',
  '处置归档 · 记分与企业指标',
];

export function triggerB(state) {
  const s = scenario(state, 'B');
  if (s.alarmId) throw new Error('剧本 B 已触发；如需重演请重置演示数据');
  const {driverId, vehicleId} = ACTORS.B;
  const wb = state.waybills.find(w => w.vehicleId === vehicleId && w.status === '在途');
  const alarm = createAlarm(state, {
    type: '疲劳',
    level: 1,
    vehicleId,
    driverId,
    waybillId: wb?.id || null,
    desc: 'DSM 识别闭眼、打哈欠（持续 4 秒）',
    location: '启明开发区 → 绕城南线',
    source: '车载 DSM',
  });
  wb?.alarmIds.push(alarm.id);
  voice(state, driverId, '您已疲劳驾驶，请在前方安全地点停车休息。', '一级预警');
  Object.assign(s, {alarmId: alarm.id, stage: 0, triggeredAt: state.now});
  return alarm;
}

// No improvement within the time limit → level 2: the escort seat must call.
export function escalateB(state) {
  const s = state.scenarios.B;
  const alarm = state.alarms.find(a => a.id === s?.alarmId);
  if (!alarm) throw new Error('请先触发剧本 B');
  if (s.stage === 0) {
    escalate(state, alarm, '3 分钟内未改善（演示压缩为数秒）', '预警引擎');
    state.escortCalls.unshift({
      id: nextId(state, 'HJ'),
      alarmId: alarm.id,
      vehicleId: alarm.vehicleId,
      driverId: alarm.driverId,
      createdAt: state.now,
      status: '待处置',
      result: '',
    });
    s.stage = 1;
    return alarm;
  }
  if (s.stage === 1) {
    const call = state.escortCalls.find(c => c.alarmId === alarm.id);
    if (call?.status === '待处置') throw new Error('二级预警须先由坐席呼叫司机并记录结果');
    escalate(state, alarm, '坐席呼叫后仍未改善', '预警引擎');
    const order = ensureOrder(state, alarm);
    const enterprise = state.enterprises.find(e => e.id === alarm.enterpriseId);
    order.history.push({
      time: state.now,
      action: `通知企业安全员（${enterprise?.short}）；推送交通、公安监管；应急资源待命`,
      by: '工单引擎',
    });
    order.notified = ['企业安全员', '交通监管', '公安交管', '应急管理'];
    s.stage = 2;
    return alarm;
  }
  throw new Error('剧本 B 已到三级，请在报警处置页完成派单、处置与复核');
}

export function callDriver(state, alarmId, result) {
  const call = state.escortCalls.find(c => c.alarmId === alarmId && c.status === '待处置');
  if (!call) throw new Error('没有待处置的坐席呼叫');
  if (!result?.trim()) throw new Error('请记录通话结果');
  Object.assign(call, {status: '已处置', result, calledAt: state.now});
  const alarm = state.alarms.find(a => a.id === alarmId);
  alarm.history.push({time: state.now, action: `坐席呼叫司机：${result}`, by: '电子押运坐席'});
  voice(state, call.driverId, '坐席来电：请立即在安全地点停车休息。', '坐席呼叫');
  return call;
}

// --- C: tank swapped after issuance, caught at the three-way comparison ---

export function triggerC(state) {
  const s = scenario(state, 'C');
  if (s.waybillId) throw new Error('剧本 C 已触发；如需重演请重置演示数据');
  const {vehicleId, driverId, swappedTank} = ACTORS.C;
  const wb = createWaybill(state, {...MAINLINE_INPUT, vehicleId, driverId}, {submit: true});
  issue(state, wb);
  if (wb.status !== '已签发') throw new Error('剧本 C 准备失败：运单未通过签发');
  // After issuance the carrier swaps in a fuel-only tank; the waybill still names the old one.
  vehicleById(state, vehicleId).tankId = swappedTank;
  wb.timeline.push({
    status: wb.status,
    time: addMinutes(state.now, 1),
    note: '（剧本设定）签发后承运方更换罐体，运单仍登记原罐体',
  });
  scanGate(state, wb.plate);
  Object.assign(s, {waybillId: wb.id, triggeredAt: state.now});
  return waybillById(state, wb.id);
}

export function scenarioStatus(state) {
  const a = state.scenarios.A,
    b = state.scenarios.B,
    c = state.scenarios.C;
  const cWb = c?.waybillId && waybillById(state, c.waybillId);
  return {
    A: {
      triggered: Boolean(a?.triggeredAt),
      finished: scenarioAFinished(state),
      code: personById(state, ACTORS.A.driverId).code,
    },
    B: {triggered: Boolean(b?.alarmId), stage: b?.stage ?? -1},
    C: {triggered: Boolean(cWb), voided: cWb?.status === '已作废'},
  };
}
