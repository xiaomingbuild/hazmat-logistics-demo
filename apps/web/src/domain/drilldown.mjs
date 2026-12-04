// Drill-down for indicators: indicator → by district / enterprise / time band →
// the records behind each group.
import {ACCIDENTS} from '../data/baselines.mjs';
import {allTrips, violations} from './indicators.mjs';

export const BANDS = [
  {label: '夜间 0–6 时', from: 0, to: 6},
  {label: '上午 6–12 时', from: 6, to: 12},
  {label: '下午 12–18 时', from: 12, to: 18},
  {label: '晚间 18–24 时', from: 18, to: 24},
];
const bandOf = hour => BANDS.find(b => hour >= b.from && hour < b.to).label;

export const DIMENSIONS = {
  rate: [
    ['district', '按区县'],
    ['enterprise', '按企业'],
    ['band', '按时段'],
  ],
  escort: [
    ['enterprise', '按企业'],
    ['date', '按日期'],
  ],
  accidents: [['district', '按区县']],
  parkWait: [['band', '按时段']],
};

export const dimensionsFor = indicator =>
  DIMENSIONS[['疲劳', '超速'].includes(indicator.drillType) ? 'rate' : indicator.drillType] || [];

function keyFn(state, dim) {
  if (dim === 'enterprise') return r => state.enterprises.find(e => e.id === r.enterpriseId)?.short || '区外车辆';
  if (dim === 'band') return r => bandOf(r.hour);
  if (dim === 'date') return r => r.date;
  return r => r.district;
}

function groupBy(rows, key) {
  const map = new Map();
  for (const r of rows) {
    const k = key(r);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(r);
  }
  return map;
}

const round = n => Math.round(n * 100) / 100;

export function drill(state, history, indicator, dim) {
  const key = keyFn(state, dim);
  const type = indicator.drillType;
  if (type === '疲劳' || type === '超速') {
    const trips = groupBy(allTrips(state, history), key);
    const hits = groupBy(violations(state, history, type), key);
    return [...trips]
      .map(([label, list]) => ({
        label,
        value: round(((hits.get(label)?.length || 0) / list.length) * 100),
        unit: '次/百单',
        note: `${hits.get(label)?.length || 0} 次 / ${list.length} 单`,
        records: hits.get(label) || [],
      }))
      .sort((a, b) => b.value - a.value);
  }
  if (type === 'escort') {
    const trips = groupBy(
      allTrips(state, history).filter(t => t.escortMode === '电子押运'),
      key,
    );
    return [...trips]
      .map(([label, list]) => ({label, value: list.length, unit: '车次', records: list}))
      .sort((a, b) => (dim === 'date' ? a.label.localeCompare(b.label) : b.value - a.value));
  }
  if (type === 'accidents') {
    const groups = groupBy(ACCIDENTS.current, key);
    return [...groups].map(([label, list]) => ({label, value: list.length, unit: '起', records: list}));
  }
  if (type === 'parkWait') {
    const groups = groupBy(
      history.waybills.filter(w => w.parkWaitMin),
      key,
    );
    return BANDS.map(b => groups.get(b.label) || []).map((list, i) => ({
      label: BANDS[i].label,
      unit: '分钟',
      records: list,
      value: list.length ? Math.round(list.reduce((s, w) => s + w.parkWaitMin, 0) / list.length) : null,
    }));
  }
  return [];
}

// Daily series for the trend chart: complete days only. Today's partial figures
// are part of the card totals but would distort a single bar.
export function dailySeries(state, history, indicator) {
  const type = indicator.drillType;
  if (type !== '疲劳' && type !== '超速' && type !== 'escort') return [];
  const trips = groupBy(allTrips(state, history), r => r.date);
  const hits = type === 'escort' ? null : groupBy(violations(state, history, type), r => r.date);
  const today = state.now.slice(0, 10);
  return [...trips]
    .filter(([date]) => date !== today)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, list]) => ({
      key: date,
      label: date.slice(5),
      value:
        type === 'escort'
          ? list.filter(t => t.escortMode === '电子押运').length
          : round(((hits.get(date)?.length || 0) / list.length) * 100),
    }));
}

// Trailing moving average (e.g. 7 days) that smooths a noisy daily series.
export function movingAverage(points, days = 7) {
  return points.map((p, i) => {
    const win = points.slice(Math.max(0, i - days + 1), i + 1);
    return {...p, value: round(win.reduce((s, x) => s + x.value, 0) / win.length)};
  });
}
