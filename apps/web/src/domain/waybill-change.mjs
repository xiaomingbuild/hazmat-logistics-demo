// Changing the vehicle or driver of an issued waybill (改派): allowed before the
// vehicle enters the park; the waybill goes back through the issuance gate and
// the park booking is released.
import {autoFields, transition} from './waybill.mjs';
import {personName} from './lookup.mjs';

export function canChange(wb) {
  return wb.status === '已签发' && !wb.parkEntry;
}

export function changeWaybill(state, wb, {vehicleId, driverId, reason}) {
  if (!canChange(wb)) throw new Error('只有已签发且尚未入园的运单可以变更改派');
  if (!reason?.trim()) throw new Error('请填写变更原因');
  if (vehicleId === wb.vehicleId && driverId === wb.driverId) throw new Error('车辆和驾驶员均未变化');
  const before = {plate: wb.plate, driver: personName(state, wb.driverId)};
  Object.assign(wb, {vehicleId, driverId}, autoFields(state, {...wb, vehicleId, driverId}));
  const after = {plate: wb.plate, driver: personName(state, driverId)};
  wb.changes = [...(wb.changes || []), {time: state.now, before, after, reason}];
  wb.appointment = null;
  wb.gate = null;
  wb.driverSteps = {};
  transition(
    state,
    wb,
    '待签发',
    `变更改派：${before.plate} / ${before.driver} → ${after.plate} / ${after.driver}，须重新签发`,
  );
  return wb;
}
