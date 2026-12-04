// Chart data for the dispatch screen beyond the loop: today's alerts by level and
// by type, and today's work orders. Everything from the live demo state.
import {LEVELS} from './alerts.mjs';

const todayOf = state => state.now.slice(0, 10);
const HANDLED = new Set(['已处置', '已归档']);

// Alerts today per level (each with its own wording), and how they were handled.
export function alertLevelsToday(state) {
  const today = todayOf(state);
  const alarms = state.alarms.filter(a => a.time.startsWith(today));
  const orders = state.orders.filter(o => o.createdAt.startsWith(today));
  return {
    levels: [1, 2, 3].map(level => ({
      level,
      name: LEVELS[level].name,
      label: LEVELS[level].label,
      count: alarms.filter(a => a.level === level).length,
    })),
    total: alarms.length,
    handled: alarms.filter(a => HANDLED.has(a.status)).length,
    orders: orders.length,
    ordersClosed: orders.filter(o => o.status === '已归档').length,
  };
}

// Alert types today, largest first; beyond `top` they are summed as 其他.
export function alarmTypesToday(state, top = 5) {
  const today = todayOf(state);
  const counts = new Map();
  for (const a of state.alarms.filter(x => x.time.startsWith(today))) counts.set(a.type, (counts.get(a.type) || 0) + 1);
  const sorted = [...counts].sort((a, b) => b[1] - a[1]).map(([name, value]) => ({name, value}));
  const rest = sorted.slice(top).reduce((s, x) => s + x.value, 0);
  return rest ? [...sorted.slice(0, top), {name: '其他', value: rest}] : sorted;
}
