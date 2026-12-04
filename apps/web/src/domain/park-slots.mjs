// Park booking board: hourly slots with a capacity, rebooking a waybill to
// another slot, and the hazmat parking lot next to the park.
import {PLACES} from './geo.mjs';

// The park works around the clock; bookings are by the hour.
export const SLOT_FIRST = 0;
export const SLOT_LAST = 23;
// Six loading arms at roughly 30 minutes per vehicle: about twelve entries an hour.
export const SLOT_CAPACITY = 12;
export const PARKING_SPACES = 60;

const hourOf = iso => Number(iso.slice(11, 13));

export function slotBoard(state) {
  const today = state.now.slice(0, 10);
  const booked = state.waybills.filter(w => w.appointment?.time.startsWith(today) && w.status !== '已作废');
  const slots = [];
  for (let h = SLOT_FIRST; h <= SLOT_LAST; h++) {
    const list = booked.filter(w => hourOf(w.appointment.time) === h);
    slots.push({
      hour: h,
      capacity: SLOT_CAPACITY,
      booked: list,
      past: h < hourOf(state.now),
      full: list.length >= SLOT_CAPACITY,
    });
  }
  return slots;
}

export function rebook(state, wb, hour) {
  if (!wb.appointment) throw new Error('该运单没有园区预约');
  if (wb.parkEntry) throw new Error('车辆已入园，不能改约');
  if (hour < hourOf(state.now)) throw new Error('不能改约到已过去的时段');
  const slot = slotBoard(state).find(s => s.hour === hour);
  if (!slot || slot.full) throw new Error(`${hour}:00 时段已约满`);
  const from = wb.appointment.time.slice(11, 16);
  wb.appointment = {...wb.appointment, time: `${state.now.slice(0, 10)}T${String(hour).padStart(2, '0')}:00:00`};
  wb.timeline.push({
    status: wb.status,
    time: state.now,
    note: `园区预约改约：${from} → ${String(hour).padStart(2, '0')}:00`,
  });
  return wb.appointment;
}

// Vehicles waiting in the queue or parked by the park occupy the hazmat lot.
export function parkingLot(state) {
  const near = state.vehicles.filter(
    v => v.state === '停车' && v.pos && Math.hypot(v.pos.x - PLACES.park.x, v.pos.y - PLACES.park.y) < 40,
  );
  const queued = state.queue.filter(q => q.status === '排队中').length;
  const occupied = Math.min(PARKING_SPACES, near.length + queued);
  return {spaces: PARKING_SPACES, occupied, free: PARKING_SPACES - occupied, plates: near.map(v => v.plate)};
}
