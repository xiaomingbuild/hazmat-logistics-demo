// Where outside vehicles come from (plate prefix), how many run in the city
// today and their alarms over 30 days, for the "外地车来源分布" view.
const ORIGINS = {
  示A: '示例省 · 省城',
  示B: '示例省 · 北部某市',
  示D: '示例省 · 南部某市',
  示E: '示例省 · 西部某市',
  邻K: '邻省甲 · 某市',
  邻D: '邻省乙 · 某市',
  邻L: '邻省乙 · 另一市',
  邻M: '邻省丙 · 某市',
};
export const originOf = plate => ORIGINS[plate.slice(0, 2)] || `${plate.slice(0, 1)} · 其他`;

export function outsideSources(state, history) {
  const outside = state.vehicles.filter(v => !v.local);
  const alarmsBy = new Map();
  for (const a of history.alarms) alarmsBy.set(a.vehicleId, (alarmsBy.get(a.vehicleId) || 0) + 1);
  const groups = new Map();
  for (const v of outside) {
    const origin = originOf(v.plate);
    const g = groups.get(origin) || {origin, vehicles: 0, moving: 0, alarms: 0, plates: []};
    g.vehicles += 1;
    g.moving += v.state === '在途' ? 1 : 0;
    g.alarms += alarmsBy.get(v.id) || 0;
    g.plates.push(v.plate);
    groups.set(origin, g);
  }
  const rows = [...groups.values()].sort((a, b) => b.vehicles - a.vehicles);
  return {
    rows,
    total: outside.length,
    moving: outside.filter(v => v.state === '在途').length,
    inRegion: rows.filter(r => r.origin.startsWith('示例省')).reduce((n, r) => n + r.vehicles, 0),
  };
}
