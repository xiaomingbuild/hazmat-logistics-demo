// "重置主线": removes the mainline waybill and everything it produced, and puts
// the mainline vehicle and driver back, without touching the rest of the demo.
import {MAINLINE_DRIVER, MAINLINE_VEHICLE} from './mainline-input.mjs';
import {PLACES} from './geo.mjs';

export function resetMainline(state) {
  const ids = new Set(
    state.waybills.filter(w => w.vehicleId === MAINLINE_VEHICLE && w.driverId === MAINLINE_DRIVER).map(w => w.id),
  );
  const tickets = state.tickets.filter(t => ids.has(t.waybillId));
  for (const t of tickets) {
    const arm = state.park.arms.find(a => a.id === t.armId);
    if (arm) arm.status = '空闲';
  }
  const ticketIds = new Set(tickets.map(t => t.id));
  const alarmIds = new Set(state.alarms.filter(a => ids.has(a.waybillId)).map(a => a.id));
  const enterprise = state.enterprises.find(e => e.id === 'E02');
  if (state.waybills.some(w => ids.has(w.id) && w.evaluation) && enterprise) {
    enterprise.completedTrips = Math.max(0, (enterprise.completedTrips || 0) - 1);
    enterprise.cleanTrips = Math.max(0, (enterprise.cleanTrips || 0) - 1);
  }
  state.waybills = state.waybills.filter(w => !ids.has(w.id));
  state.tickets = state.tickets.filter(t => !ticketIds.has(t.id));
  state.queue = state.queue.filter(q => !ids.has(q.waybillId));
  state.gateRecords = state.gateRecords.filter(g => !ids.has(g.waybillId));
  state.inspections = state.inspections.filter(i => !ids.has(i.waybillId));
  state.alarms = state.alarms.filter(a => !alarmIds.has(a.id));
  state.orders = state.orders.filter(o => !alarmIds.has(o.alarmId));
  state.credit.ledger = state.credit.ledger.filter(l => !ids.has(l.sourceId));
  state.voiceLogs = state.voiceLogs.filter(v => v.driverId !== MAINLINE_DRIVER);
  const vehicle = state.vehicles.find(v => v.id === MAINLINE_VEHICLE);
  Object.assign(vehicle, {
    state: '停车',
    routeId: null,
    progress: 0,
    speed: 0,
    pos: {x: PLACES.park.x - 24, y: PLACES.park.y + 26},
  });
  state.people.find(p => p.id === MAINLINE_DRIVER).continuousDrivingMin = 0;
  state.mainline = {waybillId: null, step: 0};
  return ids.size;
}
