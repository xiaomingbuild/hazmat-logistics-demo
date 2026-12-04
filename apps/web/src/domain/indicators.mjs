// Cost-reduction indicators (PRD 4.1 P-09). Every card states its definition,
// data source, baseline, current value and year-on-year change, and can be
// drilled down to the records it was computed from. History (30 days) and
// today's live state are combined, so the mainline moves the numbers.
import {ACCIDENTS, BASELINES, BASELINE_PERIOD, PEER, ESCORT_SAVING, PENDING_BASELINES} from '../data/baselines.mjs';
import {HISTORY_DAYS} from '../data/history.mjs';

const LIVE = new Set(['已签发', '装货中', '在途', '已卸货', '已归档']);
export const PERIOD_DAYS = HISTORY_DAYS + 1;
const PILOT = new Set(['E01', 'E02']);

const districtOf = (state, enterpriseId) => state.enterprises.find(e => e.id === enterpriseId)?.district || '区外车辆';

// History waybills plus today's issued waybills, in one shape.
export function allTrips(state, history) {
  const today = state.now.slice(0, 10);
  const live = state.waybills
    .filter(w => LIVE.has(w.status) && w.createdAt.startsWith(today))
    .map(w => ({
      id: w.id,
      date: today,
      hour: Number(w.createdAt.slice(11, 13)),
      enterpriseId: w.enterpriseId,
      district: districtOf(state, w.enterpriseId),
      escortMode: w.escortMode,
      live: true,
    }));
  return [...history.waybills, ...live];
}

// Level-2+ alerts of a type count as violations (history plus today). Only local
// enterprises' alerts count, matching the local waybills they are divided by.
export function violations(state, history, type) {
  const today = state.now.slice(0, 10);
  const live = state.alarms
    .filter(a => a.type === type && a.level >= 2 && a.enterpriseId && a.time.startsWith(today))
    .map(a => ({
      id: a.id,
      date: today,
      hour: Number(a.time.slice(11, 13)),
      type,
      level: a.level,
      enterpriseId: a.enterpriseId,
      district: districtOf(state, a.enterpriseId),
      live: true,
    }));
  return [...history.alarms.filter(a => a.type === type && a.level >= 2 && a.enterpriseId), ...live];
}

const pct = (current, base) => (base ? ((current - base) / base) * 100 : null);
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

function rateIndicator(state, history, {key, type, title, baseline, peer}) {
  const trips = allTrips(state, history).length;
  const count = violations(state, history, type).length;
  const rate = (count / trips) * 100;
  const change = pct(rate, baseline.value);
  return {
    key,
    title,
    unit: '次 / 百单',
    current: round(rate),
    baseline: baseline.value,
    change,
    phase: '一期',
    better: change !== null && change < 0,
    definition: `${type}违章率 = 二级及以上${type}报警数 ÷ 电子运单数 × 100（近 ${PERIOD_DAYS} 天，含今日实时）`,
    source: '动态监控（车载 DSM / 平台研判报警）+ 电子运单',
    baselineNote: `${BASELINE_PERIOD}：${baseline.source}`,
    process: [
      `近 ${PERIOD_DAYS} 天电子运单 ${trips} 单`,
      `二级及以上${type}报警 ${count} 次`,
      `${count} ÷ ${trips} × 100 = ${round(rate)} 次 / 百单`,
      `基线 ${baseline.value}，同比 ${round(change, 1)}%`,
    ],
    peer,
    drillType: type,
  };
}

function escortIndicator(state, history) {
  const trips = allTrips(state, history).filter(t => t.escortMode === '电子押运');
  const vehicles = state.vehicles.filter(v => PILOT.has(v.enterpriseId)).length;
  const saving = trips.length * ESCORT_SAVING.perTrip;
  const perVehicleYear = ((saving / vehicles / PERIOD_DAYS) * 365) / 10000;
  return {
    key: 'escort',
    title: '危运单车人力成本节约（电子押运）',
    unit: '万元 / 车·年',
    current: round(perVehicleYear),
    baseline: BASELINES.escortSaving.value,
    change: null,
    changeText: '试点新增',
    better: true,
    phase: '试点',
    definition: '单车年节约 = 电子押运替代随车押运车次 × 单车次节约额 ÷ 试点车辆数，按年折算',
    source: '电子运单押运方式 + 电子押运坐席值守记录',
    baselineNote: `试点前：${BASELINES.escortSaving.source}`,
    process: [
      `近 ${PERIOD_DAYS} 天电子押运 ${trips.length} 车次`,
      `单车次节约 ${ESCORT_SAVING.perTrip} 元（押运员单趟 ${ESCORT_SAVING.escortCost} 元 − 坐席分摊 ${ESCORT_SAVING.seatShare} 元）`,
      `合计 ${round(saving / 10000)} 万元，试点车辆 ${vehicles} 辆`,
      `÷ ${vehicles} 辆 ÷ ${PERIOD_DAYS} 天 × 365 = ${round(perVehicleYear)} 万元 / 车·年`,
    ],
    peer: PEER.escort,
    drillType: 'escort',
  };
}

function accidentIndicator() {
  const count = ACCIDENTS.current.length,
    deaths = ACCIDENTS.current.reduce((s, a) => s + a.deaths, 0);
  const last = ACCIDENTS.lastYear;
  return {
    key: 'accidents',
    title: '涉危事故起数 / 死亡人数',
    unit: '起 / 人',
    current: `${count} / ${deaths}`,
    baseline: `${last.count} / ${last.deaths}`,
    change: pct(count, last.count),
    better: true,
    phase: '一期',
    changeText: `起数 ${round(pct(count, last.count), 0)}%，死亡 ${round(pct(deaths, last.deaths), 0)}%`,
    definition: '本年 1 月至今涉危险货物道路运输事故起数与死亡人数，与上年同期比',
    source: '公安交管、应急管理部门事故通报（共享交换）',
    baselineNote: `上年同期：${last.source}`,
    process: [`本年 ${count} 起，死亡 ${deaths} 人`, `上年同期 ${last.count} 起，死亡 ${last.deaths} 人`],
    peer: PEER.accidents,
    drillType: 'accidents',
  };
}

function parkWaitIndicator(state, history) {
  const waits = history.waybills.filter(w => w.parkWaitMin).map(w => w.parkWaitMin);
  const avg = waits.reduce((s, n) => s + n, 0) / waits.length;
  return {
    key: 'parkWait',
    title: '园区车辆平均等待时长',
    unit: '分钟',
    current: round(avg, 0),
    baseline: null,
    change: null,
    pendingBaseline: true,
    phase: '一期',
    definition: '车辆到达园区至叫号的平均时长（预约排队记录）',
    source: '园区预约与排队叫号记录',
    baselineNote: PENDING_BASELINES.parkWait,
    process: [
      `近 ${PERIOD_DAYS} 天有排队记录 ${waits.length} 车次`,
      `平均等待 ${round(avg, 1)} 分钟`,
      '基线未采集，暂不计算同比',
    ],
    peer: null,
    drillType: 'parkWait',
  };
}

function logisticsGdpIndicator() {
  return {
    key: 'logisticsGdp',
    title: '社会物流总费用与 GDP 比率',
    unit: '%',
    current: null,
    baseline: null,
    change: null,
    pendingBaseline: true,
    phase: '一期',
    definition: '社会物流总费用 ÷ 地区生产总值（年度）',
    source: '统计部门年度数据（共享交换）',
    baselineNote: PENDING_BASELINES.logisticsGdp,
    process: ['年度统计口径，需统计部门提供；平台负责归集与展示'],
    peer: null,
    drillType: null,
  };
}

export function computeIndicators(state, history) {
  return [
    escortIndicator(state, history),
    rateIndicator(state, history, {
      key: 'fatigue',
      type: '疲劳',
      title: '疲劳驾驶违章率降幅',
      baseline: BASELINES.fatigueRate,
      peer: PEER.fatigue,
    }),
    rateIndicator(state, history, {
      key: 'speeding',
      type: '超速',
      title: '超速违章率降幅',
      baseline: BASELINES.speedingRate,
      peer: PEER.speeding,
    }),
    accidentIndicator(),
    parkWaitIndicator(state, history),
    logisticsGdpIndicator(),
  ];
}
