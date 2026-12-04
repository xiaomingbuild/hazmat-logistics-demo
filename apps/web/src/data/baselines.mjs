// Baselines and annual figures for the cost-reduction dashboard. All values are
// demo data; real baselines must be collected in October (PRD 4.1 P-09).
export const BASELINE_PERIOD = '2025 年 9 月 22 日—10 月 21 日（上年同期，模拟）';

export const BASELINES = {
  // Level-2+ violations per 100 waybills in the same period last year.
  fatigueRate: {value: 3.4, source: '动态监控系统 2025 年同期统计（模拟）'},
  speedingRate: {value: 6.2, source: '动态监控系统 2025 年同期统计（模拟）'},
  // Before the pilot every hazmat trip carried an escort, so the saving was zero.
  escortSaving: {value: 0, source: '试点前全部随车押运（模拟）'},
};

// Per-trip saving when electronic escort replaces an on-board escort:
// escort wage and travel for one trip minus the seat's share of cost.
export const ESCORT_SAVING = {perTrip: 200, escortCost: 260, seatShare: 60};

// Hazmat accidents, January to the demo date, this year and last year.
export const ACCIDENTS = {
  current: [
    {id: 'SG2026-01', date: '2026-04-17', district: '新区', desc: '追尾致罐体轻微泄漏，无人员伤亡', deaths: 0},
    {id: 'SG2026-02', date: '2026-07-03', district: '南区', desc: '侧翻，驾驶员死亡 1 人', deaths: 1},
  ],
  lastYear: {count: 5, deaths: 3, source: '交警、应急部门 2025 年 1—10 月统计（模拟）'},
};

// Not yet available: these two cards show "基线采集中".
export const PENDING_BASELINES = {
  parkWait: '园区车辆平均等待时长：需采集平台上线前 10 月份园区人工登记记录',
  logisticsGdp: '社会物流总费用与 GDP 比率：需统计部门提供 2025 年度口径数据',
};

// Benchmark-city figures: three sources with different scopes and dates; every
// citation names its source (对标专题, "成效数据的三个口径").
const CALIBERS = [
  '口径一：对标城市公开通报（示例数字）',
  '口径二：省级主管部门访谈（示例数字）超速约 45% / 疲劳约 30%',
  '口径三：行业案例汇编（示例数字，信用监管口径）超速约 25% / 疲劳约 20%',
].join('；');

export const PEER = {
  escort: {text: '单车节约人力成本约 6 万元 / 年', source: '对标专题：电子押运降本成效'},
  speeding: {text: '超速违章率同比 ↓约 45%（示例数字）', source: CALIBERS},
  fatigue: {text: '疲劳驾驶 ↓约 30%（示例数字）', source: CALIBERS},
  accidents: {text: '涉危事故起数与死亡人数连续多年"双下降"（示例）', source: '对标专题：三处来源一致的结论'},
};
