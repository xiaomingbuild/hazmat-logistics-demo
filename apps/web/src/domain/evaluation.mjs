// Archiving a waybill evaluates the trip: alerts raised during it count against
// the driver, vehicle and enterprise; a clean trip is recorded as compliant.
import {applyScore} from './credit.mjs';
import {enterpriseById} from './lookup.mjs';
import {transition} from './waybill.mjs';

const OPEN = new Set(['待处置', '处置中']);

export function tripAlarms(state, wb) {
  return state.alarms.filter(a => a.waybillId === wb.id && a.type !== '门禁拦截');
}

export function archiveWaybill(state, wb) {
  if (wb.status !== '已卸货') throw new Error('卸货确认后才能归档');
  const alarms = tripAlarms(state, wb);
  if (alarms.some(a => OPEN.has(a.status))) throw new Error('本单仍有未处置的报警，处置完成后再归档');
  transition(state, wb, '已归档', '运单归档，触发本单评价');
  wb.evaluated = true;
  const clean = alarms.length === 0;
  const note = clean ? '本单无违规' : `本单 ${alarms.length} 条报警已计入记分`;
  for (const [kind, id] of [
    ['driver', wb.driverId],
    ['vehicle', wb.vehicleId],
  ]) {
    applyScore(state, {
      kind,
      id,
      delta: 0,
      reason: `运单 ${wb.no} 评价：${note}`,
      sourceType: '运单评价',
      sourceId: wb.id,
    });
  }
  const enterprise = enterpriseById(state, wb.enterpriseId);
  if (enterprise) {
    enterprise.completedTrips = (enterprise.completedTrips || 0) + 1;
    enterprise.cleanTrips = (enterprise.cleanTrips || 0) + (clean ? 1 : 0);
    enterprise.lastEvaluation = {time: state.now, waybillId: wb.id, note};
  }
  wb.evaluation = {time: state.now, clean, note};
  return wb.evaluation;
}
