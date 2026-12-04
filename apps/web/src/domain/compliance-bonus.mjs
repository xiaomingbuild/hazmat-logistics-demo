// Dynamic bonus ("不是只扣不加"): a driver or vehicle with points that has gone
// COMPLIANCE_BONUS.days without a violation gets points back. The count restarts
// after every violation and after every bonus. Runs once a day.
import {COMPLIANCE_BONUS, applyComplianceBonus} from './credit.mjs';
import {addDays, daysBetween} from './time.mjs';

const today = state => state.now.slice(0, 10);

// Latest date that restarts the count: a deduction, a bonus, or a level-2+ alarm.
function lastMark(state, history, kind, id) {
  const key = kind === 'driver' ? 'driverId' : 'vehicleId';
  const dates = [
    ...state.credit.ledger.filter(l => l.kind === kind && l.subjectId === id).map(l => l.time.slice(0, 10)),
    ...history.alarms.filter(a => a[key] === id && a.level >= 2).map(a => a.date),
  ];
  return dates.sort().at(-1) || null;
}

export function bonusProgress(state, history) {
  const start = addDays(today(state), -COMPLIANCE_BONUS.days).slice(0, 10);
  const subjects = [
    ...state.people.filter(p => p.role === '驾驶员' && p.score > 0).map(p => ({kind: 'driver', s: p, name: p.name})),
    ...state.vehicles.filter(v => v.local && v.score > 0).map(v => ({kind: 'vehicle', s: v, name: v.plate})),
  ];
  return subjects
    .map(({kind, s, name}) => {
      const mark = lastMark(state, history, kind, s.id);
      const clean = daysBetween(mark && mark > start ? mark : start, today(state));
      return {key: `${kind}:${s.id}`, kind, id: s.id, name, code: s.code, score: s.score, lastMark: mark, clean};
    })
    .map(r => ({...r, eligible: r.clean >= COMPLIANCE_BONUS.days}))
    .sort((a, b) => b.clean - a.clean || b.score - a.score);
}

export function runComplianceBonus(state, history) {
  if (state.bonusRun?.date === today(state)) throw new Error('今日已完成动态加分评估');
  const entries = bonusProgress(state, history)
    .filter(r => r.eligible)
    .map(r => applyComplianceBonus(state, r.kind, r.id))
    .filter(Boolean);
  state.bonusRun = {
    date: today(state),
    time: state.now,
    count: entries.length,
    codeChanged: entries.filter(e => e.codeBefore !== e.codeAfter).length,
  };
  return entries;
}
