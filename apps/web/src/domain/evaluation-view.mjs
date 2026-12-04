// Performance evaluation views (P-10): districts, enterprises, focus groups
// (long distance, night driving), violation hours and credit ranking.
import {allTrips} from './indicators.mjs';

const isViolation = a => a.level >= 2;
const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

function summarise(trips, alarms) {
  const v = alarms.filter(isViolation);
  const closed = alarms.filter(a => a.closed !== false);
  return {
    trips: trips.length,
    alarms: alarms.length,
    violations: v.length,
    rate: trips.length ? round((v.length / trips.length) * 100, 2) : 0,
    handledRate: alarms.length ? round((closed.length / alarms.length) * 100) : 100,
    avgHandleMin: alarms.length ? Math.round(alarms.reduce((s, a) => s + (a.handledMin || 0), 0) / alarms.length) : 0,
  };
}

// The whole city over the period, for the summary tiles.
export function cityTotals(state, history) {
  return {
    ...summarise(allTrips(state, history), history.alarms),
    highRisk: state.enterprises.filter(e => e.risk === '高').length,
    enterprises: state.enterprises.length,
  };
}

export function byDistrict(state, history) {
  const trips = allTrips(state, history);
  return state.districts
    .map(d => ({
      key: d,
      name: d,
      ...summarise(
        trips.filter(t => t.district === d),
        history.alarms.filter(a => a.district === d),
      ),
    }))
    .sort((a, b) => a.rate - b.rate);
}

export function byEnterprise(state, history) {
  const trips = allTrips(state, history);
  return state.enterprises
    .map(e => ({
      key: e.id,
      name: e.short,
      district: e.district,
      risk: e.risk,
      riskScore: e.riskScore,
      ...summarise(
        trips.filter(t => t.enterpriseId === e.id),
        history.alarms.filter(a => a.enterpriseId === e.id),
      ),
    }))
    .sort((a, b) => b.rate - a.rate);
}

// Long-distance and night trips, and the alerts raised at night.
export function focusGroups(history) {
  const trips = history.waybills;
  const night = trips.filter(t => t.night);
  const long = trips.filter(t => t.longDistance);
  const nightAlarms = history.alarms.filter(a => a.hour >= 22 || a.hour < 6);
  return [
    {
      key: 'long',
      name: '长距离运输（单程 > 300 公里）',
      trips: long.length,
      share: round((long.length / trips.length) * 100),
    },
    {
      key: 'night',
      name: '夜间行驶（22 时—次日 6 时）',
      trips: night.length,
      share: round((night.length / trips.length) * 100),
      alarms: nightAlarms.length,
      alarmShare: round((nightAlarms.length / history.alarms.length) * 100),
    },
  ];
}

export function hourDistribution(history) {
  const hours = Array.from({length: 24}, (_, h) => ({key: String(h), label: `${h}时`, value: 0}));
  for (const a of history.alarms.filter(isViolation)) hours[a.hour].value += 1;
  return hours;
}

export function creditRanking(state) {
  const enterprises = [...state.enterprises].sort((a, b) => b.riskScore - a.riskScore);
  const drivers = state.people.filter(p => p.role === '驾驶员').sort((a, b) => b.score - a.score);
  return {best: enterprises.slice(0, 5), worst: enterprises.slice(-5).reverse(), drivers: drivers.slice(0, 8)};
}
