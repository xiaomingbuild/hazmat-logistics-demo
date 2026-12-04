// Alerts (C4) and work orders (C6). Level 2 and 3 alerts create a work order
// automatically; the order runs dispatch → enterprise handling → review → archive.
import {addMinutes, minutesBetween} from './time.mjs';

export const ALARM_TYPES = [
  '超速',
  '疲劳',
  '分心',
  '偏离路线',
  '离线',
  '异常停留',
  '介质不匹配',
  '证照到期',
  '门禁拦截',
  '红码车辆入境',
];

// Levels carry their own icon and wording, never colour alone.
export const LEVELS = {
  1: {name: '一级', label: '提示', icon: 'info'},
  2: {name: '二级', label: '干预', icon: 'warning'},
  3: {name: '三级', label: '联动', icon: 'alert'},
};

// Which credit indicator an alert type counts against.
export const ALARM_INDICATOR = {
  超速: '超速',
  疲劳: '疲劳驾驶',
  分心: '分心驾驶',
  偏离路线: '偏离报备路线',
  离线: '终端离线',
  异常停留: '异常停留',
  介质不匹配: '介质不匹配',
};

export const ALARM_FLOW = {待处置: ['处置中', '已处置'], 处置中: ['已处置'], 已处置: ['已归档'], 已归档: []};
export const ORDER_FLOW = {待派单: ['处置中'], 处置中: ['待复核'], 待复核: ['已归档', '处置中'], 已归档: []};
// Time allowed to close an order, by alert level (minutes).
export const ORDER_DUE_MIN = {2: 24 * 60, 3: 4 * 60};

function nextId(state, prefix) {
  state.seq[prefix] = (state.seq[prefix] || 0) + 1;
  return `${prefix}${String(state.seq[prefix]).padStart(5, '0')}`;
}

const record = (state, item, action, by) => item.history.push({time: state.now, action, by});

export function createAlarm(state, input) {
  const vehicle = state.vehicles.find(v => v.id === input.vehicleId);
  const alarm = {
    id: nextId(state, 'AL'),
    status: '待处置',
    time: state.now,
    level: 1,
    source: '平台研判',
    plate: vehicle?.plate || input.plate || '',
    enterpriseId: vehicle?.enterpriseId || null,
    driverId: null,
    waybillId: null,
    location: '',
    desc: '',
    orderId: null,
    history: [],
    ...input,
  };
  record(state, alarm, `产生${LEVELS[alarm.level].name}预警：${alarm.desc || alarm.type}`, '预警引擎');
  state.alarms.unshift(alarm);
  if (alarm.level >= 2) ensureOrder(state, alarm);
  return alarm;
}

function moveAlarm(state, alarm, to, action, by) {
  if (alarm.status === to) return alarm;
  if (!ALARM_FLOW[alarm.status].includes(to)) throw new Error(`预警当前为「${alarm.status}」，不能转为「${to}」`);
  alarm.status = to;
  record(state, alarm, action, by);
  return alarm;
}

// Escalation raises the level by one (max 3). Reaching level 2 creates the work
// order; reaching level 3 raises the existing order's priority and deadline.
export function escalate(state, alarm, note, by = '预警引擎') {
  if (alarm.level >= 3) throw new Error('已是三级预警');
  if (alarm.status === '已处置' || alarm.status === '已归档') throw new Error('预警已处置，不能升级');
  alarm.level += 1;
  record(state, alarm, `升级为${LEVELS[alarm.level].name}预警：${note}`, by);
  const order = ensureOrder(state, alarm);
  if (order.level < alarm.level) {
    order.level = alarm.level;
    order.due = addMinutes(state.now, ORDER_DUE_MIN[alarm.level]);
    record(state, order, `随预警升级为${LEVELS[alarm.level].name}，办结时限调整`, '工单引擎');
  }
  return alarm;
}

export function ensureOrder(state, alarm) {
  const existing = alarm.orderId && state.orders.find(o => o.id === alarm.orderId);
  if (existing) return existing;
  const order = {
    id: nextId(state, 'GD'),
    alarmId: alarm.id,
    level: alarm.level,
    status: '待派单',
    type: alarm.type,
    plate: alarm.plate,
    enterpriseId: alarm.enterpriseId,
    vehicleId: alarm.vehicleId,
    driverId: alarm.driverId,
    waybillId: alarm.waybillId,
    createdAt: state.now,
    due: addMinutes(state.now, ORDER_DUE_MIN[alarm.level] || ORDER_DUE_MIN[2]),
    assignee: '',
    result: '',
    reviewComment: '',
    history: [],
  };
  record(state, order, `由${LEVELS[alarm.level].name}预警自动生成`, '工单引擎');
  state.orders.unshift(order);
  alarm.orderId = order.id;
  if (alarm.status === '待处置') moveAlarm(state, alarm, '处置中', `生成工单 ${order.id}`, '工单引擎');
  return order;
}

function moveOrder(state, order, to, action, by) {
  if (!ORDER_FLOW[order.status].includes(to)) throw new Error(`工单当前为「${order.status}」，不能转为「${to}」`);
  order.status = to;
  record(state, order, action, by);
  return order;
}

export function dispatchOrder(state, order, assignee, by = '危运管理服务中心') {
  if (!assignee) throw new Error('请选择处置单位');
  order.assignee = assignee;
  return moveOrder(state, order, '处置中', `派单至 ${assignee}`, by);
}

export function submitOrder(state, order, result, by = '运输企业') {
  if (!result?.trim()) throw new Error('请填写处置情况');
  order.result = result;
  return moveOrder(state, order, '待复核', `提交处置结果：${result}`, by);
}

// A failed review sends the order back to handling; a pass archives both the
// order and its alert.
export function reviewOrder(state, order, pass, comment, by = '县区 / 中心复核') {
  if (!pass && !comment?.trim()) throw new Error('退回时请写明原因');
  order.reviewComment = comment || '';
  if (!pass) return moveOrder(state, order, '处置中', `复核不通过，退回：${comment}`, by);
  moveOrder(state, order, '已归档', `复核通过${comment ? '：' + comment : ''}`, by);
  order.closedAt = state.now;
  const alarm = state.alarms.find(a => a.id === order.alarmId);
  if (alarm) {
    moveAlarm(state, alarm, '已处置', `工单 ${order.id} 复核通过`, by);
    moveAlarm(state, alarm, '已归档', '随工单归档', '工单引擎');
  }
  return order;
}

// Level-1 alerts are closed directly once the reminder took effect.
export function closeAlarm(state, alarm, note, by = '危运管理服务中心') {
  if (alarm.orderId) throw new Error('已生成工单的预警须随工单复核归档');
  moveAlarm(state, alarm, '已处置', note || '提醒后已恢复正常', by);
  return moveAlarm(state, alarm, '已归档', '归档', by);
}

export const isOverdue = (order, now) => order.status !== '已归档' && minutesBetween(order.due, now) > 0;
