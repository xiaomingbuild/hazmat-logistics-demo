// Today's operating figures for the command centre (all from the live state, so
// each mainline step moves them).
import {averageWait} from './park-gate.mjs';
import {codeDistribution, riskDistribution} from './credit-view.mjs';

const HANDLED = new Set(['已处置', '已归档']);

export function todayOverview(state) {
  const today = state.now.slice(0, 10);
  const alarms = state.alarms.filter(a => a.time.startsWith(today));
  const online = state.vehicles.filter(v => v.terminal.online).length;
  return {
    vehicles: state.vehicles.length,
    onlineRate: Math.round((online / state.vehicles.length) * 1000) / 10,
    inTransit: state.vehicles.filter(v => v.state === '在途').length,
    waybills: state.waybills.filter(w => w.createdAt.startsWith(today) && w.status !== '草稿').length,
    alarms: alarms.length,
    handledRate: alarms.length
      ? Math.round((alarms.filter(a => HANDLED.has(a.status)).length / alarms.length) * 100)
      : 100,
  };
}

export function codePanels(state) {
  return {
    drivers: codeDistribution(state.people.filter(p => p.role === '驾驶员')),
    vehicles: codeDistribution(state.vehicles),
    risk: riskDistribution(state.enterprises),
  };
}

export function alarmStream(state, limit = 10) {
  const today = state.now.slice(0, 10);
  return state.alarms
    .filter(a => a.time.startsWith(today))
    .sort((a, b) => (a.time < b.time ? 1 : -1))
    .slice(0, limit);
}

export function parkToday(state) {
  const today = state.now.slice(0, 10);
  return {
    entries: state.gateRecords.filter(g => g.time.startsWith(today) && g.result === '放行').length,
    blocked: state.gateRecords.filter(g => g.time.startsWith(today) && g.result === '拦截').length,
    avgWait: averageWait(state),
  };
}

// Waybills and alerts per hour today, up to the demo clock.
export function hourlyToday(state) {
  const today = state.now.slice(0, 10);
  const nowHour = Number(state.now.slice(11, 13));
  const hours = Array.from({length: 24}, (_, h) => ({hour: h, waybills: 0, alarms: 0, future: h > nowHour}));
  for (const w of state.waybills) {
    if (w.createdAt.startsWith(today) && w.status !== '草稿') hours[Number(w.createdAt.slice(11, 13))].waybills += 1;
  }
  for (const a of state.alarms) if (a.time.startsWith(today)) hours[Number(a.time.slice(11, 13))].alarms += 1;
  return hours;
}

// In-transit vehicles and today's alerts by district (outside vehicles grouped).
export function districtToday(state) {
  const today = state.now.slice(0, 10);
  const districtOf = enterpriseId => state.enterprises.find(e => e.id === enterpriseId)?.district || '区外车辆';
  const rows = [...state.districts, '区外车辆'].map(name => ({name, moving: 0, alarms: 0}));
  const row = name => rows.find(r => r.name === name);
  for (const v of state.vehicles.filter(x => x.state === '在途')) row(districtOf(v.enterpriseId)).moving += 1;
  for (const a of state.alarms.filter(x => x.time.startsWith(today))) row(districtOf(a.enterpriseId)).alarms += 1;
  return rows;
}

// Six loading arms and the waiting area, for the park card.
export function parkLive(state) {
  return {
    arms: state.park.arms.map(a => ({id: a.id, status: a.status, medium: a.mediumId})),
    waiting: state.queue.filter(q => q.status === '排队中').map(q => q.plate),
  };
}
