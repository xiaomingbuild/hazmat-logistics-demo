// Violation analysis for the command centre: violations by enterprise over the
// last days, and the enterprises with the most suspected speeding, fatigue and
// distraction (all alerts of the type count as "suspected").
import {addDays, dateOf} from './time.mjs';

const nameOf = (state, id) => state.enterprises.find(e => e.id === id)?.short || '区外车辆';

export function recentAlarms(state, history, days = 7) {
  const from = dateOf(addDays(state.now, -days));
  return history.alarms.filter(a => a.date >= from && a.enterpriseId);
}

export function violationsByEnterprise(state, history, days = 7) {
  const counts = new Map();
  for (const a of recentAlarms(state, history, days).filter(x => x.level >= 2)) {
    counts.set(a.enterpriseId, (counts.get(a.enterpriseId) || 0) + 1);
  }
  return state.enterprises.map(e => ({key: e.id, label: e.short.replace('危运', ''), value: counts.get(e.id) || 0}));
}

export function topSuspected(state, history, type, n = 5, days = 7) {
  const counts = new Map();
  for (const a of recentAlarms(state, history, days).filter(x => x.type === type)) {
    counts.set(a.enterpriseId, (counts.get(a.enterpriseId) || 0) + 1);
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([id, count], i) => ({rank: i + 1, id, name: nameOf(state, id), count}));
}

export function violationTotals(state, history, days = 7) {
  const today = state.now.slice(0, 10);
  return {
    total: recentAlarms(state, history, days).filter(a => a.level >= 2).length,
    today: state.alarms.filter(a => a.time.startsWith(today) && a.level >= 2).length,
  };
}
