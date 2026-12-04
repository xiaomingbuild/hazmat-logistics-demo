// Execution record of the differentiated measures: for every yellow / red code
// and medium / high risk enterprise, each measure with who carried it out and
// the evidence (gate interceptions, reminders, training, inspections). Measures
// that need a person (约谈、限期整改) are registered by the bureau.
import {measuresFor, TRAINING_DAYS} from './credit.mjs';
import {nextId} from './lookup.mjs';

export const MANUAL = ['约谈提醒', '限期整改'];
// Most severe first: red codes and high-risk enterprises lead the record.
const SEVERITY = ['红码', '高风险', '黄码', '中风险'];
const ISSUE_BLOCK = (state, key, id) =>
  state.waybills.filter(w => w[key] === id && w.gate?.items.some(i => i.code === 'A08' && !i.pass)).length;
const PARK_BLOCK = (state, key, id) => state.gateRecords.filter(g => g[key] === id && g.redCode).length;

function since(state, kind, id) {
  return state.credit.ledger.find(l => l.kind === kind && l.subjectId === id)?.time || null;
}

function personEvidence(state, d, measure) {
  if (measure.startsWith('推送提醒')) {
    const n = state.voiceLogs.filter(v => v.driverId === d.id).length;
    return ['已执行', '系统', n ? `司机端提醒 ${n} 条` : '码色变化时推送司机端（模拟）'];
  }
  if (measure.startsWith('限制承接')) return ['持续生效', '签发闸门', '签发时校验介质，黄码不可承接高风险介质'];
  if (measure.startsWith('停止上岗')) {
    const text = `签发拦截 ${ISSUE_BLOCK(state, 'driverId', d.id)} 单 · 园区拦截 ${PARK_BLOCK(state, 'driverId', d.id)} 次`;
    return [d.status === '停止上岗' ? '持续生效' : '已解除', '签发闸门 / 园区门禁', text];
  }
  if (d.training) return ['执行中', '驾驶员', `线上培训第 ${d.training.daysDone} / ${TRAINING_DAYS} 天`];
  return ['待执行', '驾驶员', '尚未开始恢复培训'];
}

function vehicleEvidence(state, v, measure) {
  if (measure.startsWith('推送提醒')) return ['已执行', '系统', '码色变化时推送企业（模拟）'];
  if (measure.startsWith('限制承接')) return ['持续生效', '签发闸门', '签发时校验介质'];
  if (measure.startsWith('禁止进入'))
    return ['持续生效', '园区门禁', `园区拦截 ${PARK_BLOCK(state, 'vehicleId', v.id)} 次`];
  return ['持续生效', '签发闸门', `签发拦截 ${ISSUE_BLOCK(state, 'vehicleId', v.id)} 单`];
}

function enterpriseEvidence(state, e, measure) {
  const done = (state.measureActions || []).find(a => a.subjectId === e.id && a.measure === measure);
  if (MANUAL.includes(measure)) return done ? ['已执行', '交通局', done.note] : ['待执行', '交通局', '待登记'];
  if (measure === '纳入会商议题') {
    const task = (state.jointTasks || []).find(t => t.targetId === e.id);
    return ['已执行', '系统', task ? `已派发联合执法 ${task.id}（${task.status}）` : '已列入会商议题一'];
  }
  if (measure === '常规检查频次') return ['持续生效', '交通局', '按常规计划检查'];
  const tasks = (state.inspectionTasks || []).filter(t => t.enterpriseId === e.id);
  if (!tasks.length) return ['待执行', '交通局', '月度评定后生成检查任务'];
  const n = tasks.filter(t => t.status === '已检查').length;
  return [n === tasks.length ? '已执行' : '执行中', '交通局', `检查任务 ${tasks.length} 项，已完成 ${n} 项`];
}

const row = (subject, kind, code, measure, time, [status, executor, evidence]) => ({
  key: `${subject.id}:${measure}`,
  kind,
  subjectId: subject.id,
  name: subject.short || subject.name || subject.plate,
  code,
  measure,
  since: time,
  status,
  executor,
  evidence,
});

export function measureRecords(state) {
  const rows = [];
  for (const d of state.people.filter(p => p.role === '驾驶员' && p.code !== '绿'))
    for (const m of measuresFor('driver', d.code))
      rows.push(row(d, '驾驶员', `${d.code}码`, m, since(state, 'driver', d.id), personEvidence(state, d, m)));
  for (const v of state.vehicles.filter(x => x.code !== '绿'))
    for (const m of measuresFor('vehicle', v.code))
      rows.push(row(v, '车辆', `${v.code}码`, m, since(state, 'vehicle', v.id), vehicleEvidence(state, v, m)));
  for (const e of state.enterprises.filter(x => x.risk !== '低'))
    for (const m of measuresFor('enterprise', e.risk))
      rows.push(row(e, '企业', `${e.risk}风险`, m, state.monthlyReview?.time || null, enterpriseEvidence(state, e, m)));
  return rows.sort((a, b) => SEVERITY.indexOf(a.code) - SEVERITY.indexOf(b.code));
}

export function recordMeasure(state, {subjectId, measure, note}) {
  if (!MANUAL.includes(measure)) throw new Error('该措施由系统自动执行');
  if (!note?.trim()) throw new Error('请填写执行情况');
  state.measureActions ||= [];
  const action = {id: nextId(state, 'CS'), subjectId, measure, note: note.trim(), time: state.now};
  state.measureActions.push(action);
  return action;
}
