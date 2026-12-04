// Rules and indicator configuration (C3): edit → simulate impact → publish with a
// version record. Publishing records the version; it takes effect from the next
// day, so the running demo keeps its current results.
import {THRESHOLDS} from './credit.mjs';
import {CONTINUOUS_DRIVING_MARGIN_MIN} from './catalog.mjs';
import {nextId} from './lookup.mjs';

function codeWith(score, t) {
  if (score >= t.red) return '红';
  return score >= t.yellow ? '黄' : '绿';
}

// How many drivers / vehicles would change code under new thresholds.
export function simulateThresholds(state, kind, next) {
  const list = kind === 'vehicle' ? state.vehicles : state.people.filter(p => p.role === '驾驶员');
  const current = THRESHOLDS[kind];
  const changed = list
    .map(s => ({id: s.id, name: s.name || s.plate, from: codeWith(s.score, current), to: codeWith(s.score, next)}))
    .filter(x => x.from !== x.to);
  const count = code => list.filter(s => codeWith(s.score, next) === code).length;
  return {changed, after: {绿: count('绿'), 黄: count('黄'), 红: count('红')}};
}

// Drivers the issuance gate would stop (A13) with a new continuous-driving limit.
export function simulateDrivingLimit(state, hours) {
  const limit = hours * 60 - CONTINUOUS_DRIVING_MARGIN_MIN;
  const drivers = state.people.filter(p => p.role === '驾驶员' && p.continuousDrivingMin >= limit);
  return {blocked: drivers.length, sample: drivers.slice(0, 5).map(d => d.name)};
}

export function versions(state) {
  state.ruleVersions ||= [
    {
      id: 'V1.0',
      time: '2026-10-01T09:00:00',
      item: '初始规则与信用指标',
      change: '按动管办法默认值与示例市首版 6 / 8 / 20 项指标',
      status: '已发布',
      by: '运输科',
    },
  ];
  return state.ruleVersions;
}

export function publishRule(state, {item, change, impact}) {
  if (!change?.trim()) throw new Error('请写明修改内容');
  const list = versions(state);
  const number = `V1.${list.length}`;
  const version = {
    id: number,
    time: state.now,
    item,
    change,
    impact: impact || '',
    status: '已发布（次日 0 时生效）',
    by: '运输科',
    ref: nextId(state, 'GZ'),
  };
  list.unshift(version);
  return version;
}
