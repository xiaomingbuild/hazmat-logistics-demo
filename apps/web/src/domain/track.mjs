// Track replay: the travelled part of the reported route with a time on every
// point, alert points along it, a deviation segment when the vehicle left the
// reported route, and a query for any time period of the trip.
import {pointAlong, routeById} from './geo.mjs';
import {addMinutes, minutesBetween} from './time.mjs';

const OPEN = new Set(['待处置', '处置中']);
const SAMPLES = 40;
export {KM_PER_UNIT} from './projection.mjs';
import {KM_PER_UNIT} from './projection.mjs';
const lengthOf = points =>
  points.slice(1).reduce((n, [x, y], i) => n + Math.hypot(x - points[i][0], y - points[i][1]), 0);

// Typical cruising speed when the vehicle reports none (offline, stopped).
const CRUISE_KMH = 55;

// The track ends now, or when the terminal went offline (it stops there); the
// start is worked back from the distance driven at the vehicle's speed.
function tripWindow(state, vehicle, km) {
  const until = vehicle.terminal.online ? state.now : vehicle.terminal.offlineSince || state.now;
  const kmh = vehicle.speed > 20 ? vehicle.speed : CRUISE_KMH;
  return {from: addMinutes(until, -Math.max(5, Math.round((km / kmh) * 60))), until};
}

export function buildTrack(state, vehicle) {
  const route = routeById(vehicle.routeId);
  if (!route || !['在途', '离线'].includes(vehicle.state)) return null;
  const end = Math.max(0.05, vehicle.progress);
  const travelled = [];
  for (let i = 0; i <= SAMPLES; i++) {
    const p = pointAlong(route.points, (end * i) / SAMPLES);
    travelled.push([p.x, p.y]);
  }
  const {from, until} = tripWindow(state, vehicle, lengthOf(travelled) * KM_PER_UNIT);
  const span = minutesBetween(from, until);
  const times = travelled.map((_, i) => addMinutes(from, Math.round((span * i) / SAMPLES)));
  const today = state.now.slice(0, 10);
  // An alarm sits where the vehicle was at its time; older ones are spread along.
  const fraction = (a, i, n) => {
    const m = minutesBetween(from, a.time);
    return m >= 0 && m <= span ? m / span : (i + 1) / (n + 1);
  };
  const alarms = state.alarms
    .filter(a => a.vehicleId === vehicle.id && a.time.startsWith(today))
    .slice(0, 6)
    .map((a, i, list) => {
      const f = fraction(a, i, list.length);
      const at = pointAlong(route.points, end * f);
      return {
        id: a.id,
        x: at.x,
        y: at.y,
        at: f,
        time: a.time >= from && a.time <= until ? a.time : times[Math.round(f * SAMPLES)],
        type: a.type,
        label: `${a.type} · ${a.desc}`,
        open: OPEN.has(a.status),
      };
    });
  const deviated = alarms.find(a => a.type === '偏离路线');
  return {
    routeName: route.name,
    from,
    until,
    offline: !vehicle.terminal.online,
    travelled,
    times,
    alarms,
    deviation: deviated ? detour(route, end * deviated.at) : [],
  };
}

// A short loop off the reported route around the deviation point.
function detour(route, t) {
  const a = pointAlong(route.points, Math.max(0, t - 0.06));
  const b = pointAlong(route.points, Math.min(1, t + 0.06));
  const mid = pointAlong(route.points, t);
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const off = 26;
  return [
    [a.x, a.y],
    [mid.x - (dy / len) * off, mid.y + (dx / len) * off],
    [b.x, b.y],
  ];
}

// Position of the replay cursor (0..1 of the travelled part).
export function cursorAt(track, f) {
  const i = Math.min(track.travelled.length - 1, Math.round(f * (track.travelled.length - 1)));
  const [x, y] = track.travelled[i];
  return {x, y};
}

// The part of the track between two times, with distance and average speed.
export function trackSegment(track, fromIso, toIso) {
  const keep = track.times.map((t, i) => (t >= fromIso && t <= toIso ? i : -1)).filter(i => i >= 0);
  const travelled = keep.map(i => track.travelled[i]);
  const km = Math.round(lengthOf(travelled) * KM_PER_UNIT);
  const minutes = keep.length > 1 ? minutesBetween(track.times[keep[0]], track.times[keep.at(-1)]) : 0;
  return {
    travelled,
    alarms: track.alarms.filter(a => a.time >= fromIso && a.time <= toIso),
    km,
    minutes,
    avgSpeed: minutes ? Math.round(km / (minutes / 60)) : 0,
  };
}
