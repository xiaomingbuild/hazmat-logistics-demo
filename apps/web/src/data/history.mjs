// Thirty days of history (about 3000 waybills and 1500 alerts) for dashboards.
// It is derived from the master data with a fixed seed instead of being stored,
// so local storage only holds what the demo can change.
import {createRng} from './rng.mjs';
import {TANK_KINDS} from '../domain/catalog.mjs';
import {addDays, dateOf} from '../domain/time.mjs';

export const HISTORY_DAYS = 30;
const TYPES = [
  ['超速', 34],
  ['疲劳', 18],
  ['分心', 14],
  ['偏离路线', 10],
  ['离线', 12],
  ['异常停留', 9],
  ['证照到期', 3],
];

export function buildHistory(state, seed = 7331) {
  const rng = createRng(seed);
  const local = state.vehicles.filter(v => v.local);
  const drivers = state.people.filter(p => p.role === '驾驶员' && p.enterpriseId);
  // Each enterprise's trips are spread over its own drivers.
  const crew = new Map();
  for (const d of drivers) crew.set(d.enterpriseId, [...(crew.get(d.enterpriseId) || []), d]);
  const driverFor = enterpriseId => rng.pick(crew.get(enterpriseId) || drivers).id;
  const entOf = id => state.enterprises.find(e => e.id === id);
  const waybills = [],
    alarms = [];
  for (let day = HISTORY_DAYS; day >= 1; day--) {
    const date = dateOf(addDays(state.now, -day));
    const weekend = [0, 6].includes(new Date(`${date}T00:00:00`).getDay());
    const count = rng.int(weekend ? 78 : 96, weekend ? 92 : 112);
    for (let i = 0; i < count; i++) {
      const v = rng.pick(local);
      const e = entOf(v.enterpriseId);
      const kind = state.tanks.find(t => t.id === v.tankId).kind;
      const hour = rng.weighted([
        [rng.int(6, 18), 78],
        [rng.int(19, 23), 14],
        [rng.int(0, 5), 8],
      ]);
      waybills.push({
        id: `H${date.replaceAll('-', '')}${String(i).padStart(3, '0')}`,
        date,
        hour,
        enterpriseId: e.id,
        district: e.district,
        vehicleId: v.id,
        driverId: driverFor(e.id),
        mediumId: rng.pick(TANK_KINDS[kind].media),
        quantity: rng.int(16, 32),
        escortMode: e.pilot && rng.chance(0.8) ? '电子押运' : '随车押运员',
        night: hour >= 22 || hour < 6,
        longDistance: rng.chance(0.18),
        parkWaitMin: rng.chance(0.7) ? rng.int(12, 75) : null,
      });
    }
    const alarmCount = rng.int(42, 58);
    for (let i = 0; i < alarmCount; i++) {
      const v = rng.pick(state.vehicles);
      const e = v.enterpriseId ? entOf(v.enterpriseId) : null;
      const level = rng.weighted([
        [1, 72],
        [2, 23],
        [3, 5],
      ]);
      alarms.push({
        id: `HA${date.replaceAll('-', '')}${String(i).padStart(3, '0')}`,
        date,
        hour: rng.weighted([
          [rng.int(6, 18), 70],
          [rng.int(19, 23), 18],
          [rng.int(0, 5), 12],
        ]),
        type: rng.weighted(TYPES),
        level,
        vehicleId: v.id,
        driverId: e ? driverFor(e.id) : null,
        enterpriseId: e?.id || null,
        district: e?.district || '区外车辆',
        handledMin: rng.int(3, level === 1 ? 20 : 180),
        closed: rng.chance(0.97),
      });
    }
  }
  return {waybills, alarms};
}
