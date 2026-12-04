// Joint supervision (D1-M6): consultation topics, violation clues pushed to the
// police with feedback, emergency events with nearby resources.
import {EMERGENCY_RESOURCES, vehiclePoint} from './geo.mjs';
import {isOverdue} from './alerts.mjs';
import {nextId, vehicleById} from './lookup.mjs';

const POLICE_TYPES = new Set(['超速', '疲劳', '分心', '偏离路线']);

// Legal basis shown with each clue type (quoted articles are in the AI Q&A).
export const CLUE_BASIS = {
  超速: '《中华人民共和国道路交通安全法》第四十二条',
  疲劳: '《中华人民共和国道路交通安全法》第二十二条第二款',
  分心: '《中华人民共和国道路交通安全法实施条例》第六十二条',
  偏离路线: '《危险化学品安全管理条例》第四十九条（限制通行区域）',
};

export function clueCandidates(state) {
  return state.alarms.filter(a => POLICE_TYPES.has(a.type) && a.level >= 2);
}

export function clueOf(state, alarmId) {
  return (state.clues || []).find(c => c.alarmId === alarmId);
}

export function pushClue(state, alarmId) {
  state.clues ||= [];
  if (clueOf(state, alarmId)) throw new Error('该线索已推送');
  const alarm = state.alarms.find(a => a.id === alarmId);
  const clue = {
    id: nextId(state, 'XS'),
    alarmId,
    plate: alarm.plate,
    type: alarm.type,
    basis: CLUE_BASIS[alarm.type],
    pushedAt: state.now,
    status: '已推送',
    result: '',
  };
  state.clues.unshift(clue);
  return clue;
}

// The police system's reply, simulated.
export function receiveClueFeedback(state, clueId) {
  const clue = (state.clues || []).find(c => c.id === clueId);
  if (clue?.status !== '已推送') throw new Error('线索不在待回传状态');
  Object.assign(clue, {
    status: '已回传',
    result: '已核查，依法作出处罚并记入驾驶人违法记录（模拟回传）',
    returnedAt: state.now,
  });
  return clue;
}

// Topics for the regular consultation, generated from the data.
export function consultationTopics(state, history) {
  const counts = new Map();
  for (const a of history.alarms.filter(x => x.level >= 2)) counts.set(a.vehicleId, (counts.get(a.vehicleId) || 0) + 1);
  const repeat = [...counts]
    .filter(([, n]) => n >= 3)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([id, n]) => ({id, plate: vehicleById(state, id)?.plate, count: n}));
  return {
    highRisk: state.enterprises.filter(e => e.risk === '高'),
    repeat,
    openOrders: state.orders.filter(o => o.status !== '已归档' && (isOverdue(o, state.now) || o.level >= 2)),
  };
}

export function nearestResources(state, vehicleId, n = 3) {
  const p = vehiclePoint(vehicleById(state, vehicleId));
  return EMERGENCY_RESOURCES.map(r => ({...r, distance: Math.round(Math.hypot(r.x - p.x, r.y - p.y) / 6)}))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, n);
}

export const EMERGENCY_STEPS = ['已上报', '资源调度', '现场处置', '处置完毕'];

export function reportEmergency(state, alarmId) {
  state.emergencies ||= [];
  if (state.emergencies.some(e => e.alarmId === alarmId)) throw new Error('该事件已上报');
  const alarm = state.alarms.find(a => a.id === alarmId);
  const event = {
    id: nextId(state, 'YJ'),
    alarmId,
    plate: alarm.plate,
    type: alarm.type,
    vehicleId: alarm.vehicleId,
    resources: nearestResources(state, alarm.vehicleId),
    step: 0,
    log: [{time: state.now, text: '应急事件上报，推送应急管理部门'}],
  };
  state.emergencies.unshift(event);
  return event;
}

export function advanceEmergency(state, eventId) {
  const event = (state.emergencies || []).find(e => e.id === eventId);
  if (!event || event.step >= EMERGENCY_STEPS.length - 1) throw new Error('事件已处置完毕');
  event.step += 1;
  const text = {
    1: `调度 ${event.resources.map(r => r.name).join('、')}`,
    2: '救援力量到场，警戒疏散',
    3: '处置完毕，现场恢复',
  }[event.step];
  event.log.push({time: state.now, text});
  return event;
}
