// Figures for one report period, computed exactly like the cost dashboard
// (same trips, same "二级及以上" violations, same baselines), only restricted to
// the period's dates. Reports never carry hand-typed numbers.
import {allTrips, violations} from './indicators.mjs';
import {BASELINES, ESCORT_SAVING} from '../data/baselines.mjs';
import {addDays, daysBetween} from './time.mjs';

const PILOT = new Set(['E01', 'E02']);
const CLOSED = new Set(['已处置', '已归档']);
export const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const pct = (current, base) => (base ? round(((current - base) / base) * 100, 1) : null);
const within = (date, p) => date >= p.from && date <= p.to;

// The platform went live on the first day of the history.
export const launchDate = history => history.waybills.reduce((min, w) => (w.date < min ? w.date : min), '9999');

// All alerts in one shape: history before today, the live list for today.
function allAlarms(state, history) {
  const today = state.now.slice(0, 10);
  const live = state.alarms
    .filter(a => a.time.startsWith(today))
    .map(a => ({...a, date: today, closed: CLOSED.has(a.status), handledMin: null}));
  return [...history.alarms, ...live];
}

function byDistrict(trips, fatigue, speeding) {
  const names = [...new Set(trips.map(t => t.district))].filter(d => d !== '区外车辆').sort();
  return names.map(name => {
    const n = trips.filter(t => t.district === name).length;
    const f = fatigue.filter(v => v.district === name).length;
    const s = speeding.filter(v => v.district === name).length;
    return {name, trips: n, fatigue: f, speeding: s, rate: n ? round(((f + s) / n) * 100) : 0};
  });
}

function byEnterprise(state, trips, fatigue, speeding, min = 20) {
  const ids = [...new Set(trips.map(t => t.enterpriseId))];
  return ids
    .map(id => {
      const n = trips.filter(t => t.enterpriseId === id).length;
      const v = [...fatigue, ...speeding].filter(x => x.enterpriseId === id).length;
      const e = state.enterprises.find(x => x.id === id);
      return {
        id,
        name: e?.short || id,
        district: e?.district || '',
        trips: n,
        violations: v,
        rate: round((v / n) * 100),
      };
    })
    .filter(r => r.trips >= min)
    .sort((a, b) => b.rate - a.rate);
}

export function periodFigures(state, history, period) {
  const trips = allTrips(state, history).filter(t => within(t.date, period));
  const fatigue = violations(state, history, '疲劳').filter(v => within(v.date, period));
  const speeding = violations(state, history, '超速').filter(v => within(v.date, period));
  const alarms = allAlarms(state, history).filter(a => within(a.date, period));
  const serious = alarms.filter(a => a.level >= 2);
  const handled = alarms.filter(a => a.handledMin !== null && a.handledMin !== undefined);
  const days = daysBetween(period.from, period.to) + 1;
  const escortTrips = trips.filter(t => t.escortMode === '电子押运').length;
  const pilotVehicles = state.vehicles.filter(v => PILOT.has(v.enterpriseId)).length;
  const saving = escortTrips * ESCORT_SAVING.perTrip;
  const waits = history.waybills.filter(w => within(w.date, period) && w.parkWaitMin).map(w => w.parkWaitMin);
  const rate = list => (trips.length ? round((list.length / trips.length) * 100) : 0);
  return {
    days,
    trips: trips.length,
    alarms: alarms.length,
    serious: serious.length,
    closedRate: alarms.length ? round((alarms.filter(a => a.closed).length / alarms.length) * 100, 1) : 0,
    avgHandleMin: handled.length ? round(handled.reduce((s, a) => s + a.handledMin, 0) / handled.length, 0) : null,
    fatigue: {count: fatigue.length, rate: rate(fatigue), baseline: BASELINES.fatigueRate.value},
    speeding: {count: speeding.length, rate: rate(speeding), baseline: BASELINES.speedingRate.value},
    escort: {
      trips: escortTrips,
      savingWan: round(saving / 10000),
      perVehicleYear: pilotVehicles ? round(((saving / pilotVehicles / days) * 365) / 10000) : 0,
      vehicles: pilotVehicles,
    },
    parkWait: waits.length ? round(waits.reduce((s, n) => s + n, 0) / waits.length, 0) : null,
    districts: byDistrict(trips, fatigue, speeding),
    enterprises: byEnterprise(state, trips, fatigue, speeding),
    change: {
      fatigue: pct(rate(fatigue), BASELINES.fatigueRate.value),
      speeding: pct(rate(speeding), BASELINES.speedingRate.value),
    },
  };
}

// Report periods available now: each month since launch (to date) and the
// current quarter to date.
export function reportPeriods(state, history) {
  const today = state.now.slice(0, 10);
  const launch = launchDate(history);
  const months = [];
  for (let d = launch.slice(0, 7) + '-01'; d <= today; d = addDays(d, 32).slice(0, 7) + '-01') {
    const end = addDays(addDays(d, 32).slice(0, 7) + '-01', -1).slice(0, 10);
    const from = d < launch ? launch : d;
    const to = end > today ? today : end;
    const [y, m] = d.split('-');
    const note = [
      from !== d ? `${Number(from.slice(8))} 日上线起` : '',
      to !== end ? `截至 ${Number(to.slice(8))} 日` : '',
    ]
      .filter(Boolean)
      .join('，');
    months.push({
      key: `month-${y}-${m}`,
      kind: '月报',
      label: `${y} 年 ${Number(m)} 月${note ? `（${note}）` : ''}`,
      from,
      to,
    });
  }
  const [y, m] = today.split('-').map(Number);
  const q = Math.ceil(m / 3);
  const qStart = `${y}-${String((q - 1) * 3 + 1).padStart(2, '0')}-01`;
  const quarter = {
    key: `quarter-${y}-Q${q}`,
    kind: '季报',
    label: `${y} 年第${'一二三四'[q - 1]}季度（截至 ${Number(today.slice(5, 7))} 月 ${Number(today.slice(8))} 日）`,
    from: qStart < launch ? launch : qStart,
    to: today,
  };
  return [...months.reverse(), quarter];
}
