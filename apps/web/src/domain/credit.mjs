// Credit engine (C5): scores, code colours, differentiated measures, appeal and
// recovery. Thresholds are demo defaults that the rules page can show; they are an
// assumption in PRD section 11 until the demo city publishes its own.

export const THRESHOLDS = {
  driver: {yellow: 6, red: 12},
  vehicle: {yellow: 6, red: 12},
};
// Enterprise monthly risk from a 100-point evaluation.
export const ENTERPRISE_RISK = {low: 85, medium: 70};
export const TRAINING_DAYS = 3;
export const COMPLIANCE_BONUS = {days: 15, points: 1};

export const INDICATORS = {
  driver: ['超速', '疲劳驾驶', '分心驾驶', '偏离报备路线', '异常停留', '执法违法记录'],
  vehicle: ['超速', '终端离线', '无运单行驶', '违规停放', '偏离报备路线', '视频装置故障', '证照过期运营', '介质不匹配'],
  enterprise: [
    '许可证照有效',
    '五项制度备案',
    '监控人员配备',
    '车辆入网率',
    '车辆上线率',
    '轨迹完整率',
    '超速报警处置率',
    '疲劳报警处置率',
    '工单按期办结率',
    '整改完成率',
    '驾驶员红码占比',
    '车辆红码占比',
    '培训学时达标率',
    '证照到期提醒响应',
    '电子运单使用率',
    '查验记录完整率',
    '隐患自查上报',
    '应急演练记录',
    '投诉举报',
    '一票否决审查（无单运输 / 介质装错 / 较大事故）',
  ],
};

// Points per alarm or enforcement type (deductions are positive numbers).
export const POINTS = {
  超速: 3,
  疲劳驾驶: 3,
  分心驾驶: 2,
  偏离报备路线: 2,
  异常停留: 1,
  执法违法记录: 6,
  终端离线: 2,
  无运单行驶: 6,
  违规停放: 1,
  视频装置故障: 1,
  证照过期运营: 6,
  介质不匹配: 6,
};

export function codeForScore(score, kind = 'driver') {
  const t = THRESHOLDS[kind];
  if (score >= t.red) return '红';
  if (score >= t.yellow) return '黄';
  return '绿';
}

export function riskForScore(score) {
  if (score >= ENTERPRISE_RISK.low) return '低';
  if (score >= ENTERPRISE_RISK.medium) return '中';
  return '高';
}

// Measures are triggered by the code itself, never by a manual list.
export function measuresFor(kind, code) {
  if (kind === 'enterprise') {
    return (
      {
        低: ['常规检查频次'],
        中: ['检查频次提高一档', '约谈提醒'],
        高: ['加大检查频次（每月不少于 2 次）', '纳入会商议题', '限期整改'],
      }[code] || []
    );
  }
  if (code === '绿') return ['无限制'];
  if (code === '黄') return ['推送提醒', '限制承接高风险介质运输（液化石油气、液氨、苯）'];
  return kind === 'driver'
    ? ['停止上岗：运单签发失败、园区禁止入园', `完成 ${TRAINING_DAYS} 天线上培训后方可申请恢复`]
    : ['禁止进入重点化工园区装货', '运单签发失败'];
}

const subjectList = (state, kind) => (kind === 'vehicle' ? state.vehicles : state.people);

export function findSubject(state, kind, id) {
  if (kind === 'enterprise') return state.enterprises.find(e => e.id === id);
  return subjectList(state, kind).find(s => s.id === id);
}

function nextId(state, prefix) {
  state.seq[prefix] = (state.seq[prefix] || 0) + 1;
  return `${prefix}${String(state.seq[prefix]).padStart(4, '0')}`;
}

// Records a score change with its source and recomputes the code. Returns the
// ledger entry, including the code before and after, so callers can explain it.
export function applyScore(state, {kind, id, delta, reason, sourceType, sourceId}) {
  const subject = findSubject(state, kind, id);
  if (!subject) throw new Error('记分对象不存在');
  const before = subject.code;
  subject.score = Math.max(0, subject.score + delta);
  subject.code = codeForScore(subject.score, kind);
  if (kind === 'driver' && subject.code === '红') subject.status = '停止上岗';
  const entry = {
    id: nextId(state, 'CR'),
    kind,
    subjectId: id,
    delta,
    reason,
    sourceType,
    sourceId,
    time: state.now,
    codeBefore: before,
    codeAfter: subject.code,
    scoreAfter: subject.score,
  };
  state.credit.ledger.unshift(entry);
  return entry;
}

// Dynamic bonus: a clean compliance period removes points (never below zero).
export function applyComplianceBonus(state, kind, id) {
  const subject = findSubject(state, kind, id);
  if (!subject || subject.score === 0) return null;
  return applyScore(state, {
    kind,
    id,
    delta: -COMPLIANCE_BONUS.points,
    reason: `连续 ${COMPLIANCE_BONUS.days} 天无违规，动态加分`,
    sourceType: '合规加分',
    sourceId: null,
  });
}

// --- Red-code recovery: training → application → review → restored ---

export function startTraining(state, driverId) {
  const d = findSubject(state, 'driver', driverId);
  if (d?.code !== '红') throw new Error('只有红码驾驶员需要完成恢复培训');
  d.training = {startedAt: state.now, daysDone: 0, required: TRAINING_DAYS};
  return d.training;
}

export function advanceTraining(state, driverId, days = 1) {
  const d = findSubject(state, 'driver', driverId);
  if (!d?.training) throw new Error('尚未开始培训');
  d.training.daysDone = Math.min(d.training.required, d.training.daysDone + days);
  return d.training;
}

export function applyRecovery(state, driverId) {
  const d = findSubject(state, 'driver', driverId);
  if (d?.code !== '红') throw new Error('当前码色无需恢复');
  if (!d.training || d.training.daysDone < d.training.required) throw new Error(`须先完成 ${TRAINING_DAYS} 天线上培训`);
  if (state.credit.recoveries.some(r => r.driverId === driverId && r.status === '待审核'))
    throw new Error('已有待审核的恢复申请');
  const app = {id: nextId(state, 'RA'), driverId, status: '待审核', appliedAt: state.now};
  state.credit.recoveries.unshift(app);
  return app;
}

// Approval restores the driver to yellow (observation) with the score set to the
// yellow floor, so a new violation turns the code red again quickly.
export function reviewRecovery(state, recoveryId, approve, comment = '') {
  const app = state.credit.recoveries.find(r => r.id === recoveryId);
  if (app?.status !== '待审核') throw new Error('恢复申请不在待审核状态');
  app.status = approve ? '已通过' : '已驳回';
  app.reviewedAt = state.now;
  app.comment = comment;
  if (!approve) return app;
  const d = findSubject(state, 'driver', app.driverId);
  const delta = THRESHOLDS.driver.yellow - d.score;
  applyScore(state, {
    kind: 'driver',
    id: d.id,
    delta,
    reason: '完成线上培训，恢复申请审核通过',
    sourceType: '恢复审核',
    sourceId: app.id,
  });
  d.status = '正常上岗';
  d.training = null;
  return app;
}

// --- Appeals: submit → review → result; an upheld appeal reverses the entry ---

export function submitAppeal(state, ledgerId, reason) {
  const entry = state.credit.ledger.find(l => l.id === ledgerId);
  if (!entry || entry.delta <= 0) throw new Error('只能对扣分记录提出申诉');
  if (!reason?.trim()) throw new Error('请填写申诉理由');
  if (state.credit.appeals.some(a => a.ledgerId === ledgerId && a.status === '待审核'))
    throw new Error('该记录已有待审核申诉');
  const appeal = {
    id: nextId(state, 'AP'),
    ledgerId,
    kind: entry.kind,
    subjectId: entry.subjectId,
    reason,
    status: '待审核',
    time: state.now,
  };
  state.credit.appeals.unshift(appeal);
  return appeal;
}

export function reviewAppeal(state, appealId, approve, comment = '') {
  const appeal = state.credit.appeals.find(a => a.id === appealId);
  if (appeal?.status !== '待审核') throw new Error('申诉不在待审核状态');
  appeal.status = approve ? '已通过' : '已驳回';
  appeal.comment = comment;
  if (approve) {
    const entry = state.credit.ledger.find(l => l.id === appeal.ledgerId);
    applyScore(state, {
      kind: entry.kind,
      id: entry.subjectId,
      delta: -entry.delta,
      reason: '申诉成立，撤销原扣分',
      sourceType: '申诉',
      sourceId: appeal.id,
    });
  }
  return appeal;
}

// Enterprise indicators move the monthly 100-point evaluation (higher is better),
// so a deduction is a negative delta here.
export function adjustEnterprise(state, {id, delta, reason, sourceType, sourceId}) {
  const enterprise = findSubject(state, 'enterprise', id);
  if (!enterprise) throw new Error('企业不存在');
  const before = enterprise.risk;
  enterprise.riskScore = Math.max(0, Math.min(100, enterprise.riskScore + delta));
  enterprise.risk = riskForScore(enterprise.riskScore);
  const entry = {
    id: nextId(state, 'CR'),
    kind: 'enterprise',
    subjectId: id,
    delta,
    reason,
    sourceType,
    sourceId,
    time: state.now,
    codeBefore: before,
    codeAfter: enterprise.risk,
    scoreAfter: enterprise.riskScore,
  };
  state.credit.ledger.unshift(entry);
  return entry;
}
