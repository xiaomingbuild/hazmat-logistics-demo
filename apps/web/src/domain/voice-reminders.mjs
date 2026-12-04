// Segment voice reminders: fixed reminder points on the schematic, and the
// vehicles that have passed one today (the reminder was sent to the cab).
import {pointAlong, routeById} from './geo.mjs';
import {addMinutes} from './time.mjs';

export const REMINDER_TYPES = [
  {key: 'accident', name: '前方事故多发路段', text: '前方进入事故多发路段，请减速慢行，保持车距。'},
  {key: 'crowd', name: '前方人员密集区', text: '前方进入人员密集区域，请小心驾驶。'},
  {key: 'bend', name: '前方急弯陡坡', text: '前方急弯陡坡，请提前减速。'},
  {key: 'ramp', name: '前方高速匝道口', text: '前方高速匝道口，请注意并线车辆。'},
];

// Each point sits on a reported route at a fraction of its length.
export const REMINDER_POINTS = [
  {id: 'P1', type: 'accident', routeId: 'R-W', at: 0.45, name: '启明—西区段'},
  {id: 'P2', type: 'accident', routeId: 'R-S', at: 0.6, name: '新区—南区段'},
  {id: 'P3', type: 'crowd', routeId: 'R-S', at: 0.35, name: '新区城区'},
  {id: 'P4', type: 'crowd', routeId: 'R-E-S', at: 0.85, name: '东区城区入口'},
  {id: 'P5', type: 'bend', routeId: 'R-E-S', at: 0.4, name: '绕城南线山口'},
  {id: 'P6', type: 'ramp', routeId: 'R-W', at: 0.9, name: '西区西匝道'},
];

export const typeOf = key => REMINDER_TYPES.find(t => t.key === key);

export function reminderPoints() {
  return REMINDER_POINTS.map(p => ({
    ...p,
    ...pointAlong(routeById(p.routeId).points, p.at),
    label: typeOf(p.type).name,
  }));
}

// Vehicles past a point on their route received its reminder; the send time is
// estimated from how far past the point they are (about 90 minutes per route).
export function sentReminders(state) {
  const out = [];
  for (const v of state.vehicles.filter(x => x.state === '在途')) {
    for (const p of REMINDER_POINTS.filter(x => x.routeId === v.routeId && v.progress > x.at)) {
      const minutesAgo = Math.round((v.progress - p.at) * 90);
      out.push({
        id: `${v.id}-${p.id}`,
        plate: v.plate,
        company: state.enterprises.find(e => e.id === v.enterpriseId)?.short || '区外车辆',
        point: p.name,
        type: typeOf(p.type).name,
        time: addMinutes(state.now, -minutesAgo),
        speed: v.speed,
      });
    }
  }
  return out.sort((a, b) => (a.time < b.time ? 1 : -1));
}
