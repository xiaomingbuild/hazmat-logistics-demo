// Supervision notices (督办通知): each morning the centre spot-checks yesterday's
// key problems per vehicle, sends them to counties and enterprises in one click,
// and tracks how each county and enterprise handled them.
import {addDays, dateOf} from './time.mjs';

const TYPES = ['超速', '疲劳', '分心', '离线'];
const ISSUE = {超速: '超速', 疲劳: '疲劳驾驶', 分心: '分心驾驶', 离线: '轨迹不完整（终端离线）'};

const md = date => `${Number(date.slice(5, 7))}月${Number(date.slice(8, 10))}日`;

// Yesterday's key problems, one row per vehicle.
export function spotChecks(state, history, date = dateOf(addDays(state.now, -1))) {
  const byVehicle = new Map();
  for (const a of history.alarms.filter(x => x.date === date && TYPES.includes(x.type) && x.enterpriseId)) {
    if (!byVehicle.has(a.vehicleId)) byVehicle.set(a.vehicleId, []);
    byVehicle.get(a.vehicleId).push(a);
  }
  const sent = state.supervision?.[date];
  return [...byVehicle]
    .map(([vehicleId, list]) => {
      const v = state.vehicles.find(x => x.id === vehicleId);
      const e = state.enterprises.find(x => x.id === v.enterpriseId);
      const counts = TYPES.map(t => [t, list.filter(a => a.type === t).length]).filter(([, n]) => n);
      return {
        id: `${date}-${vehicleId}`,
        plate: v.plate,
        company: e.name,
        district: e.district,
        checkTime: `${date}T00:00:00`,
        issue: counts.map(([t, n]) => `${md(date)}${ISSUE[t]} ${n} 次`).join('；'),
        status: sent ? '已下发' : '未下发',
        sentAt: sent?.time || null,
        closed: list.every(a => a.closed),
      };
    })
    .sort((a, b) => a.district.localeCompare(b.district));
}

export function dispatchSpotChecks(state, history) {
  const date = dateOf(addDays(state.now, -1));
  const items = spotChecks(state, history, date);
  if (!items.length) throw new Error('昨日无重点问题');
  if (state.supervision?.[date]) throw new Error('今日重点问题已下发');
  state.supervision = {...(state.supervision || {}), [date]: {time: state.now, count: items.length}};
  return items.length;
}

// Daily feedback files: earlier days are already sent; yesterday's appears once
// it has been dispatched today.
export function feedbackFiles(state, history, days = 8) {
  const files = [];
  for (let d = 2; d <= days; d++) {
    const date = dateOf(addDays(state.now, -d));
    files.push({
      date,
      name: `${date}重点问题反馈`,
      sentAt: `${dateOf(addDays(date, 1))}T15:${String(10 + d).padStart(2, '0')}:00`,
    });
  }
  const yesterday = dateOf(addDays(state.now, -1));
  const sent = state.supervision?.[yesterday];
  if (sent) files.unshift({date: yesterday, name: `${yesterday}重点问题反馈`, sentAt: sent.time});
  return files;
}

// How a day's problems were handled, by district or by enterprise.
export function fileSummary(state, history, date, by) {
  const groups = new Map();
  for (const item of spotChecks(state, history, date)) {
    const key = by === 'district' ? item.district : item.company;
    const g = groups.get(key) || {name: key, total: 0, closed: 0};
    g.total += 1;
    g.closed += item.closed ? 1 : 0;
    groups.set(key, g);
  }
  return [...groups.values()]
    .map(g => ({...g, rate: Math.round((g.closed / g.total) * 100)}))
    .sort((a, b) => b.total - a.total);
}
