// Figures for the home dispatch screen, all from the live demo state: the five
// stages of the closed loop (装 → 运 → 行 → 停 → 评), the four agents and the
// events they handle, and the indicator ticker. Pure functions, no React.
import {LEVELS} from './alerts.mjs';
import {codeDistribution, feedbackStats} from './credit-view.mjs';
import {parkToday, todayOverview} from './overview.mjs';

export const STAGES = [
  {key: 'load', short: '装', name: '园区装货', page: 'park'},
  {key: 'check', short: '运', name: '出车审核', page: 'waybills'},
  {key: 'transit', short: '行', name: '在途监管', page: 'monitor'},
  {key: 'stop', short: '停', name: '停车卸货', page: 'alerts'},
  {key: 'assess', short: '评', name: '评价考核', page: 'credit'},
];

export const AGENTS = [
  {key: 'admit', name: '准入核验', page: 'waybills'},
  {key: 'risk', name: '风险研判', page: 'alerts'},
  {key: 'handle', name: '处置调度', page: 'alerts'},
  {key: 'credit', name: '信用评价', page: 'credit'},
];

const OPEN = new Set(['待处置', '处置中']);
const ISSUED = new Set(['已签发', '在途', '已归档']);
const STOP_ALARM = /停车|停留/;

export function stageFigures(state) {
  const today = state.now.slice(0, 10);
  const park = parkToday(state);
  const todayWaybills = state.waybills.filter(w => w.createdAt.startsWith(today));
  const openAlarms = state.alarms.filter(a => OPEN.has(a.status));
  const codes = codeDistribution(state.vehicles);
  const fb = feedbackStats(state);
  return {
    load: {value: park.entries, unit: '车次', note: `排队 ${state.queue.filter(q => q.status === '排队中').length} 辆`},
    check: {
      value: todayWaybills.filter(w => ISSUED.has(w.status)).length,
      unit: '单',
      note: `拦截 ${todayWaybills.filter(w => w.status === '签发失败').length} 单`,
    },
    transit: {
      value: state.vehicles.filter(v => v.state === '在途').length,
      unit: '辆',
      note: `报警待办 ${openAlarms.length}`,
    },
    stop: {
      value: state.vehicles.filter(v => v.state === '装卸').length,
      unit: '辆',
      note: `回单归档 ${todayWaybills.filter(w => w.status === '已归档').length}`,
    },
    assess: {value: codes['黄'] + codes['红'], unit: '辆', note: `黄码 ${codes['黄']} · 红码 ${codes['红']}`},
    // The feedback edge: credit codes stop waybills and vehicles before they load.
    feedback: {blocked: fb.issuanceBlocked + fb.gateBlocked, red: codes['红']},
  };
}

const personName = (state, id) => state.people.find(p => p.id === id)?.name || '驾驶员';
const levelText = level => `${LEVELS[level]?.name || '一级'}·${LEVELS[level]?.label || '提示'}`;

function alarmEvents(state) {
  return state.alarms.map(a => ({
    id: a.id,
    time: a.time,
    agent: 'risk',
    stage: STOP_ALARM.test(a.desc) ? 'stop' : 'transit',
    subject: a.plate,
    text: a.desc,
    result: levelText(a.level),
    tone: a.level >= 3 ? 'bad' : a.level === 2 ? 'warn' : 'info',
  }));
}

function orderEvents(state) {
  return state.orders.map(o => ({
    id: o.id,
    time: o.createdAt,
    agent: 'handle',
    stage: 'transit',
    subject: o.plate,
    text: `${o.type}报警生成工单 ${o.id}`,
    result: o.status,
    tone: o.status === '已归档' ? 'good' : 'warn',
  }));
}

function waybillEvents(state) {
  return state.waybills
    .filter(w => w.status !== '草稿')
    .map(w => {
      const failed = w.status === '签发失败';
      const archived = w.status === '已归档';
      return {
        id: `WB-${w.id}`,
        time: w.createdAt,
        agent: archived ? 'credit' : 'admit',
        stage: archived ? 'stop' : 'check',
        subject: w.plate,
        text: archived ? `运单 ${w.no} 卸货回单归档` : `运单 ${w.no} 12 项签发校验`,
        result: failed ? '拦截' : archived ? '转入评价' : '通过签发',
        tone: failed ? 'bad' : 'good',
      };
    });
}

function gateEvents(state) {
  return state.gateRecords.map(g => ({
    id: g.id,
    time: g.time,
    agent: 'admit',
    stage: 'load',
    subject: g.plate,
    text: '门禁三校：资质 / 码色 / 运单',
    result: g.result,
    tone: g.result === '放行' ? 'good' : 'bad',
  }));
}

function creditEvents(state) {
  return state.credit.ledger.map(l => ({
    id: l.id,
    time: l.time,
    agent: 'credit',
    stage: 'assess',
    subject: l.kind === 'driver' ? personName(state, l.subjectId) : l.subjectId,
    text: l.reason,
    result: l.delta > 0 ? `记 ${l.delta} 分` : `加 ${-l.delta} 分`,
    tone: l.delta > 0 ? 'warn' : 'good',
  }));
}

// The newest events of every source, taken in turn (one alarm, one work order,
// one waybill, ...) so the stream shows every agent at work; each source is
// capped so one busy source does not crowd out the others.
export function agentEvents(state, perSource = 12) {
  const sources = [alarmEvents, waybillEvents, orderEvents, gateEvents, creditEvents];
  const lists = sources.map(f => [...f(state)].sort((a, b) => (a.time < b.time ? 1 : -1)).slice(0, perSource));
  const out = [];
  for (let k = 0; k < perSource; k++) for (const list of lists) if (list[k]) out.push(list[k]);
  return out;
}

// Events handled today, per agent.
export function agentCounts(state) {
  const today = state.now.slice(0, 10);
  const all = [alarmEvents, orderEvents, waybillEvents, gateEvents, creditEvents].flatMap(f => f(state));
  const out = Object.fromEntries(AGENTS.map(a => [a.key, 0]));
  for (const e of all) if (e.time.startsWith(today)) out[e.agent] += 1;
  return out;
}

export function tickerItems(state) {
  const o = todayOverview(state);
  const park = parkToday(state);
  const codes = codeDistribution(state.vehicles);
  const openOrders = state.orders.filter(x => x.status !== '已归档').length;
  return [
    ['在途车辆', o.inTransit, '辆'],
    ['今日运单', o.waybills, '单'],
    ['今日报警', o.alarms, '起'],
    ['报警处置率', o.handledRate, '%'],
    ['终端在线率', o.onlineRate, '%'],
    ['今日入园', park.entries, '车次'],
    ['园区平均等待', park.avgWait, '分钟'],
    ['未办结工单', openOrders, '件'],
    ['黄码车辆', codes['黄'], '辆'],
    ['红码车辆', codes['红'], '辆'],
  ].map(([label, value, unit]) => ({label, value, unit}));
}
