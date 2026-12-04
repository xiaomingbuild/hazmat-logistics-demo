// Offline vehicles: terminal offline time, whether a waybill is running (the
// riskiest case), and the follow-up: notify the enterprise, then mark restored.
import {addMinutes, minutesBetween} from './time.mjs';
import {enterpriseName} from './lookup.mjs';

const ACTIVE = ['已签发', '装货中', '在途'];
export const DURATION_BUCKETS = [
  {key: 'short', label: '1 小时内', max: 60},
  {key: 'mid', label: '1–6 小时', max: 360},
  {key: 'long', label: '6 小时以上', max: Infinity},
];

// Seeded vehicles carry no offline time; derive a stable one from the id.
export function offlineSince(state, v) {
  if (v.terminal.offlineSince) return v.terminal.offlineSince;
  return addMinutes(state.now, -(25 + ((Number(v.id.slice(1)) * 97) % 540)));
}

export function offlineVehicles(state) {
  return state.vehicles
    .filter(v => !v.terminal.online)
    .map(v => {
      const since = offlineSince(state, v);
      const minutes = minutesBetween(since, state.now);
      const waybill = state.waybills.find(w => w.vehicleId === v.id && ACTIVE.includes(w.status));
      return {
        id: v.id,
        plate: v.plate,
        local: v.local,
        enterprise: enterpriseName(state, v.enterpriseId, v.extEnterprise),
        since,
        minutes,
        bucket: DURATION_BUCKETS.find(b => minutes < b.max).key,
        waybillId: waybill?.id || null,
        video: v.video.online,
        followUp: v.terminal.followUp || null,
      };
    })
    .sort((a, b) => Number(!!b.waybillId) - Number(!!a.waybillId) || b.minutes - a.minutes);
}

export function offlineSummary(rows) {
  return {
    total: rows.length,
    withWaybill: rows.filter(r => r.waybillId).length,
    notified: rows.filter(r => r.followUp).length,
    buckets: DURATION_BUCKETS.map(b => ({...b, count: rows.filter(r => r.bucket === b.key).length})),
  };
}

const vehicle = (state, id) => state.vehicles.find(v => v.id === id);

export function notifyOffline(state, id) {
  const v = vehicle(state, id);
  if (v.terminal.online) throw new Error('车辆终端已在线');
  if (v.terminal.followUp) throw new Error('已通知企业，等待恢复');
  v.terminal = {...v.terminal, offlineSince: offlineSince(state, v), followUp: {notifiedAt: state.now}};
  return v.terminal.followUp;
}

// The enterprise reports the terminal fixed; the vehicle shows as parked again.
export function restoreOnline(state, id) {
  const v = vehicle(state, id);
  if (v.terminal.online) throw new Error('车辆终端已在线');
  v.terminal = {online: true, restoredAt: state.now};
  if (v.state === '离线') v.state = '停车';
  return v;
}
