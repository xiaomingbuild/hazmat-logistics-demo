// Settling an alert once its work order passes review: the alert counts against
// the driver's (or vehicle's) score and the enterprise's indicators.
import {adjustEnterprise, applyScore, POINTS} from './credit.mjs';
import {ALARM_INDICATOR, LEVELS, reviewOrder} from './alerts.mjs';

// Fatigue weighs more on the enterprise's "fatigue alerts handled" indicator.
const ENTERPRISE_DEDUCTION = {疲劳: 2};

export function settleAlarm(state, alarm) {
  const indicator = ALARM_INDICATOR[alarm.type];
  if (!indicator || alarm.settled) return null;
  alarm.settled = true;
  const reason = `${indicator}记分（${LEVELS[alarm.level].name}预警处置归档）`;
  const subject = alarm.driverId ? {kind: 'driver', id: alarm.driverId} : {kind: 'vehicle', id: alarm.vehicleId};
  const entry = applyScore(state, {
    ...subject,
    delta: POINTS[indicator],
    reason,
    sourceType: '报警',
    sourceId: alarm.id,
  });
  if (alarm.enterpriseId) {
    adjustEnterprise(state, {
      id: alarm.enterpriseId,
      delta: -(ENTERPRISE_DEDUCTION[alarm.type] || 1),
      reason: `${alarm.type}报警处置归档：企业相关指标扣分`,
      sourceType: '报警',
      sourceId: alarm.id,
    });
  }
  if (state.scenarios.B?.alarmId === alarm.id) state.scenarios.B.stage = 3;
  return entry;
}

// Review used by the pages: a pass archives the order and settles its alert.
export function reviewAndSettle(state, order, pass, comment, by) {
  reviewOrder(state, order, pass, comment, by);
  if (!pass) return order;
  const alarm = state.alarms.find(a => a.id === order.alarmId);
  if (alarm) settleAlarm(state, alarm);
  return order;
}
