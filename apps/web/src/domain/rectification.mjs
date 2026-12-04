// Rectification ledger and closure sheets (整改销号). Every level-2+ alert
// becomes a work order; an order archived after review is "销号". Live orders
// carry their full record; history orders give the ledger its 30-day depth.
import {ORDER_DUE_MIN, isOverdue} from './alerts.mjs';
import {addMinutes, minutesBetween} from './time.mjs';
import {enterpriseName, vehicleById, personName} from './lookup.mjs';

export const REQUIREMENTS = {
  超速: '对驾驶员开展警示教育，核查企业动态监控落实情况',
  疲劳: '落实驾驶员停车休息，核查排班与连续驾驶时长',
  分心: '对驾驶员开展警示教育，复核智能视频报警',
  偏离路线: '核实偏离原因，责令按报备路线运行',
  离线: '排查定位终端故障，恢复在线并补传轨迹',
  异常停留: '核实停留原因，规范在指定停车点停放',
  介质不匹配: '停止装卸作业，核查罐体适装介质与运单一致',
  证照到期: '停止营运，办理证照年审或换证',
  门禁拦截: '按拦截原因整改后重新预约入园',
  红码车辆入境: '通报车籍地主管部门，引导至指定停车点，红码期间不得在辖区承运',
};
const STATUS = {已归档: '已销号', 待复核: '待复核', 处置中: '整改中', 待派单: '整改中'};

function liveRow(state, o) {
  return {
    id: o.id,
    detail: true,
    level: o.level,
    type: o.type,
    plate: o.plate,
    enterprise: enterpriseName(state, o.enterpriseId, '区外车辆（属地通报）'),
    enterpriseId: o.enterpriseId,
    createdAt: o.createdAt,
    status: STATUS[o.status],
    closedAt: o.closedAt || null,
    overdue: isOverdue(o, state.now),
  };
}

function historyRow(state, a) {
  const createdAt = `${a.date}T${String(a.hour).padStart(2, '0')}:00:00`;
  const due = addMinutes(createdAt, ORDER_DUE_MIN[a.level] || ORDER_DUE_MIN[2]);
  return {
    id: `GD${a.id.slice(2)}`,
    detail: false,
    level: a.level,
    type: a.type,
    plate: vehicleById(state, a.vehicleId)?.plate || '—',
    enterprise: enterpriseName(state, a.enterpriseId, '区外车辆（属地通报）'),
    enterpriseId: a.enterpriseId,
    createdAt,
    status: a.closed ? '已销号' : '整改中',
    closedAt: a.closed ? addMinutes(createdAt, a.handledMin || 60) : null,
    overdue: !a.closed && minutesBetween(due, state.now) > 0,
  };
}

export function rectificationLedger(state, history) {
  const live = state.orders.map(o => liveRow(state, o));
  const past = history.alarms.filter(a => a.level >= 2).map(a => historyRow(state, a));
  return [...live, ...past].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
}

export function ledgerSummary(rows) {
  const closed = rows.filter(r => r.status === '已销号');
  const hours = closed.map(r => minutesBetween(r.createdAt, r.closedAt) / 60);
  return {
    total: rows.length,
    closed: closed.length,
    reviewing: rows.filter(r => r.status === '待复核').length,
    open: rows.filter(r => r.status === '整改中').length,
    overdue: rows.filter(r => r.overdue).length,
    closedRate: rows.length ? Math.round((closed.length / rows.length) * 1000) / 10 : 0,
    avgHours: hours.length ? Math.round((hours.reduce((s, n) => s + n, 0) / hours.length) * 10) / 10 : null,
  };
}

// The closure sheet of one archived live order, in print order.
export function closureSheet(state, orderId) {
  const o = state.orders.find(x => x.id === orderId);
  if (!o) throw new Error('工单不存在');
  if (o.status !== '已归档') throw new Error('工单复核通过归档后才能出具销号单');
  const alarm = state.alarms.find(a => a.id === o.alarmId);
  return {
    no: `XH-${o.id}`,
    title: '危险货物道路运输问题整改销号单',
    fields: [
      ['工单编号', o.id],
      ['问题来源', `${alarm?.source || '平台研判'} · ${o.type}（${o.level === 3 ? '三级' : '二级'}预警）`],
      ['发现时间', alarm?.time || o.createdAt],
      ['问题描述', alarm?.desc || o.type],
      ['发生地点', alarm?.location || '—'],
      ['车辆', o.plate],
      ['驾驶员', o.driverId ? personName(state, o.driverId) : '—'],
      ['责任单位', enterpriseName(state, o.enterpriseId, '区外车辆（属地通报）')],
      ['整改要求', REQUIREMENTS[o.type] || '按预警类型整改'],
      ['整改时限', o.due],
      ['整改情况', o.result || '—'],
      ['复核意见', o.reviewComment || '复核通过'],
      ['销号时间', o.closedAt],
      ['办理用时', `${Math.round((minutesBetween(o.createdAt, o.closedAt) / 60) * 10) / 10} 小时`],
    ],
    process: o.history.map(h => ({time: h.time, text: `${h.by}：${h.action}`})),
    conclusion: '经复核，问题已整改到位，同意销号。',
  };
}
