// Monthly enterprise risk evaluation: score every enterprise from its own data,
// update the risk level, and create inspection tasks for medium and high risk
// (the "加大检查频次" measure, generated rather than listed by hand).
import {adjustEnterprise, riskForScore} from './credit.mjs';
import {isOverdue} from './alerts.mjs';
import {INSTITUTIONS} from './catalog.mjs';
import {addDays} from './time.mjs';
import {nextId} from './lookup.mjs';
import {requiredMonitors} from './gate.mjs';

const TASKS_BY_RISK = {高: 2, 中: 1, 低: 0};
export const monthKey = state => state.now.slice(0, 7);

// This month: 100 minus deductions, each term shown so it can be explained.
export function scoreEnterprise(state, history, e) {
  const trips = history.waybills.filter(w => w.enterpriseId === e.id).length || 1;
  const violations = history.alarms.filter(a => a.enterpriseId === e.id && a.level >= 2).length;
  const overdue = state.orders.filter(o => o.enterpriseId === e.id && isOverdue(o, state.now)).length;
  const drivers = state.people.filter(p => p.role === '驾驶员' && p.enterpriseId === e.id);
  const red = drivers.filter(d => d.code === '红').length;
  const missing = INSTITUTIONS.filter(n => !e.institutions[n]).length;
  const fleet = state.vehicles.filter(v => v.enterpriseId === e.id).length;
  const monitorShort = e.monitorStaff < requiredMonitors(fleet) ? 15 : 0;
  const terms = [
    ['违章率', Math.round((violations / trips) * 100 * 0.8)],
    ['超期工单', overdue * 3],
    ['红码驾驶员', red * 4],
    ['制度未备案', missing * 6],
    ['监控人员不足', monitorShort],
    ['一票否决待审查', e.pendingReview.length * 12],
  ];
  const month = Math.max(40, 100 - terms.reduce((s, [, n]) => s + n, 0));
  // Last month's result weighs 60%, so one good or bad month moves the level gradually.
  const score = Math.round(e.riskScore * 0.6 + month * 0.4);
  return {score, month, terms};
}

// Preview without changing anything: what the review would decide now.
export function previewReview(state, history) {
  return state.enterprises.map(e => {
    const r = scoreEnterprise(state, history, e);
    return {id: e.id, name: e.short, before: e.risk, after: riskForScore(r.score), ...r};
  });
}

export function runMonthlyReview(state, history) {
  const month = monthKey(state);
  if (state.monthlyReview?.month === month) throw new Error(`${month} 月度评定已执行`);
  const results = [];
  state.inspectionTasks ||= [];
  for (const e of state.enterprises) {
    const {score, month: monthScore, terms} = scoreEnterprise(state, history, e);
    const before = e.risk;
    adjustEnterprise(state, {
      id: e.id,
      delta: score - e.riskScore,
      reason: `${month} 月度评定`,
      sourceType: '月度评定',
      sourceId: month,
    });
    for (let i = 0; i < TASKS_BY_RISK[e.risk]; i++) {
      state.inspectionTasks.unshift({
        id: nextId(state, 'JC'),
        enterpriseId: e.id,
        month,
        reason: `${e.risk}风险企业加大检查频次（本月第 ${i + 1} 次）`,
        due: addDays(state.now, 10 + i * 10).slice(0, 10),
        status: '待检查',
        findings: '',
      });
    }
    results.push({id: e.id, name: e.short, before, after: e.risk, score, month: monthScore, terms});
  }
  const changed = results.filter(r => r.before !== r.after).length;
  state.monthlyReview = {month, time: state.now, changed, results};
  return results;
}

export function recordInspection(state, taskId, findings) {
  const task = (state.inspectionTasks || []).find(t => t.id === taskId);
  if (task?.status !== '待检查') throw new Error('检查任务不在待检查状态');
  if (!findings?.trim()) throw new Error('请填写检查发现');
  Object.assign(task, {status: '已检查', findings, doneAt: state.now});
  return task;
}
