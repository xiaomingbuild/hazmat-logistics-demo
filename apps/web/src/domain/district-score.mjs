// County assessment scores (考核指标): five indicators of 20 points each, scored
// per district from the vehicles, alerts and waybills in the demo data.
import {allTrips} from './indicators.mjs';

export const SCORE_ITEMS = [
  {key: 'online', name: '车辆上线率', max: 20},
  {key: 'track', name: '轨迹完整率', max: 20},
  {key: 'handled', name: '报警处置率', max: 20},
  {key: 'timely', name: '处置及时率（30 分钟内）', max: 20},
  {key: 'violation', name: '违章率控制', max: 20},
];

const round = n => Math.round(n * 100) / 100;

function rawMetrics(state, history, district) {
  const ents = new Set(state.enterprises.filter(e => e.district === district).map(e => e.id));
  const vehicles = state.vehicles.filter(v => ents.has(v.enterpriseId));
  const alarms = history.alarms.filter(a => a.district === district);
  const trips = allTrips(state, history).filter(t => t.district === district);
  const offline = alarms.filter(a => a.type === '离线').length;
  const violations = alarms.filter(a => a.level >= 2).length;
  return {
    online: vehicles.length ? vehicles.filter(v => v.terminal.online).length / vehicles.length : 1,
    track: trips.length ? Math.max(0, 1 - offline / trips.length) : 1,
    handled: alarms.length ? alarms.filter(a => a.closed).length / alarms.length : 1,
    timely: alarms.length ? alarms.filter(a => a.handledMin <= 30).length / alarms.length : 1,
    violationRate: trips.length ? (violations / trips.length) * 100 : 0,
  };
}

// Violation rate scores full marks at or below 5 per 100 waybills and falls
// linearly to zero at 25.
const violationScore = rate => Math.max(0, Math.min(1, (25 - rate) / 20));

export function districtScores(state, history) {
  return state.districts
    .map(district => {
      const m = rawMetrics(state, history, district);
      const parts = {
        online: round(m.online * 20),
        track: round(m.track * 20),
        handled: round(m.handled * 20),
        timely: round(m.timely * 20),
        violation: round(violationScore(m.violationRate) * 20),
      };
      const total = round(Object.values(parts).reduce((s, n) => s + n, 0));
      return {district, parts, total};
    })
    .sort((a, b) => b.total - a.total);
}
