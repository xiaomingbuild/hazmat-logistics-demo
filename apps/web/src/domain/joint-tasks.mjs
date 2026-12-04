// Joint enforcement tasks (D1-M6-03): dispatched from consultation topics to
// the police or transport enforcement, executed, results returned, archived.
import {addDays} from './time.mjs';
import {nextId} from './lookup.mjs';

export const TASK_FLOW = {待执行: ['执行中'], 执行中: ['已回传'], 已回传: ['已归档'], 已归档: []};
export const ASSIGNEES = ['市公安局交警支队', '市交通运输综合执法支队', '属地县区交通运输局'];

function move(state, task, to, note) {
  if (!TASK_FLOW[task.status].includes(to)) throw new Error(`任务当前为「${task.status}」，不能转为「${to}」`);
  task.status = to;
  task.log.push({time: state.now, text: note});
  return task;
}

export function dispatchTask(state, {targetId, targetName, kind, reason, assignee}) {
  if (!assignee) throw new Error('请选择执行单位');
  state.jointTasks ||= [];
  if (state.jointTasks.some(t => t.targetId === targetId && t.status !== '已归档'))
    throw new Error('该对象已有未办结的联合执法任务');
  const task = {
    id: nextId(state, 'LH'),
    targetId,
    targetName,
    kind,
    reason,
    assignee,
    status: '待执行',
    createdAt: state.now,
    due: addDays(state.now, 3),
    result: '',
    log: [{time: state.now, text: `会商决定派发至 ${assignee}`}],
  };
  state.jointTasks.unshift(task);
  return task;
}

const taskById = (state, id) => (state.jointTasks || []).find(t => t.id === id);

export function startTask(state, id) {
  return move(state, taskById(state, id), '执行中', '执行单位接收任务，开展检查');
}

export function returnTask(state, id, result) {
  if (!result?.trim()) throw new Error('请填写执行结果');
  const task = taskById(state, id);
  task.result = result;
  return move(state, task, '已回传', `回传结果：${result}`);
}

export function archiveTask(state, id) {
  return move(state, taskById(state, id), '已归档', '交通局确认，任务归档');
}
