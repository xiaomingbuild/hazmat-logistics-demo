// Builds the cost-reduction report for one period as plain data: sections with
// paragraphs, tables and bullets. The page preview and the Word / CSV export
// render this same structure, so they cannot disagree.
import {ACCIDENTS, BASELINES, PEER, PENDING_BASELINES} from '../data/baselines.mjs';
import {periodFigures, round} from './report-data.mjs';
import {ledgerSummary, rectificationLedger} from './rectification.mjs';
import {quarterSections} from './report-quarter.mjs';

const sign = n => (n === null ? '—' : `${n > 0 ? '+' : ''}${n}%`);
const day = iso => `${Number(iso.slice(5, 7))} 月 ${Number(iso.slice(8, 10))} 日`;

const pendingNames = () =>
  [PENDING_BASELINES.parkWait, PENDING_BASELINES.logisticsGdp].map(t => t.split('：')[0]).join('、');

function overview(period, f) {
  const handle = f.avgHandleMin === null ? '' : `，平均处置 ${f.avgHandleMin} 分钟`;
  return [
    `报告期 ${day(period.from)}至 ${day(period.to)}，共 ${f.days} 天。`,
    `平台签发危险货物电子运单 ${f.trips} 单，产生动态监控报警 ${f.alarms} 起，其中二级及以上 ${f.serious} 起；`,
    `报警处置率 ${f.closedRate}%${handle}。`,
  ].join('');
}

function violationLine(f) {
  return [
    `疲劳驾驶违章率 ${f.fatigue.rate} 次 / 百单，同比 ${sign(f.change.fatigue)}；`,
    `超速违章率 ${f.speeding.rate} 次 / 百单，同比 ${sign(f.change.speeding)}。`,
    `电子押运 ${f.escort.trips} 车次，节约人力成本 ${f.escort.savingWan} 万元。`,
  ].join('');
}

function rectificationLine(sum) {
  const avg = sum.avgHours === null ? '' : `；销号平均用时 ${sum.avgHours} 小时`;
  return [
    `报告期生成整改工单 ${sum.total} 件，已销号 ${sum.closed} 件（${sum.closedRate}%），`,
    `待复核 ${sum.reviewing} 件，整改中 ${sum.open} 件，其中超期 ${sum.overdue} 件${avg}。`,
  ].join('');
}

function indicatorTable(f) {
  const deaths = ACCIDENTS.current.reduce((s, a) => s + a.deaths, 0);
  const last = ACCIDENTS.lastYear;
  return {
    head: ['指标', '本期值', '基线（上年同期）', '同比', '口径'],
    rows: [
      [
        '危运单车人力成本节约（电子押运）',
        `${f.escort.perVehicleYear} 万元 / 车·年`,
        `${BASELINES.escortSaving.value}（试点前全部随车押运）`,
        '试点新增',
        `电子押运 ${f.escort.trips} 车次 × 200 元 ÷ ${f.escort.vehicles} 辆，按年折算`,
      ],
      [
        '疲劳驾驶违章率',
        `${f.fatigue.rate} 次 / 百单`,
        `${f.fatigue.baseline}`,
        sign(f.change.fatigue),
        '二级及以上疲劳报警 ÷ 电子运单 × 100',
      ],
      [
        '超速违章率',
        `${f.speeding.rate} 次 / 百单`,
        `${f.speeding.baseline}`,
        sign(f.change.speeding),
        '二级及以上超速报警 ÷ 电子运单 × 100',
      ],
      [
        '涉危事故起数 / 死亡人数',
        `${ACCIDENTS.current.length} 起 / ${deaths} 人`,
        `${last.count} 起 / ${last.deaths} 人`,
        sign(round(((ACCIDENTS.current.length - last.count) / last.count) * 100, 0)),
        '本年 1 月至今，公安交管、应急部门通报',
      ],
      ['园区车辆平均等待时长', f.parkWait === null ? '—' : `${f.parkWait} 分钟`, '基线采集中', '—', '到园至叫号'],
      ['社会物流总费用与 GDP 比率', '年度统计', '基线采集中', '—', '统计部门年度数据'],
    ],
  };
}

function districtTable(f) {
  return {
    head: ['县区', '电子运单', '疲劳违章', '超速违章', '违章率（次 / 百单）'],
    rows: f.districts.map(d => [d.name, d.trips, d.fatigue, d.speeding, d.rate]),
  };
}

function enterpriseTable(f) {
  return {
    head: ['企业', '县区', '电子运单', '疲劳与超速违章', '违章率（次 / 百单）'],
    rows: f.enterprises.slice(0, 5).map(e => [e.name, e.district, e.trips, e.violations, e.rate]),
  };
}

function nextSteps(state, f, sum) {
  const worstDistrict = [...f.districts].sort((a, b) => b.rate - a.rate)[0];
  const worstEnterprise = f.enterprises[0];
  const high = state.enterprises.filter(e => e.risk === '高').length;
  const red = state.people.filter(p => p.role === '驾驶员' && p.code === '红').length;
  return [
    sum.overdue ? `督促 ${sum.overdue} 件超期工单限期办结，逾期的纳入会商议题。` : '保持工单按时办结。',
    worstDistrict && `${worstDistrict.name}违章率 ${worstDistrict.rate} 次 / 百单，居各县区首位，列入下期督办重点。`,
    worstEnterprise && `约谈${worstEnterprise.name}（违章率 ${worstEnterprise.rate} 次 / 百单），督促落实动态监控。`,
    high && `对 ${high} 家高风险企业加大检查频次（每月不少于 2 次）。`,
    red && `${red} 名红码驾驶员已停止上岗，跟踪完成线上培训后再恢复。`,
    `${pendingNames()}两项须在 10 月底前采集基线。`,
  ].filter(Boolean);
}

export function buildReport(state, history, period) {
  const f = periodFigures(state, history, period);
  const ledger = rectificationLedger(state, history).filter(
    r => r.createdAt.slice(0, 10) >= period.from && r.createdAt.slice(0, 10) <= period.to,
  );
  const sum = ledgerSummary(ledger);
  const live = period.to === state.now.slice(0, 10);
  const sections = [
    {
      heading: '一、总体情况',
      paragraphs: [overview(period, f), violationLine(f)],
    },
    {heading: '二、降本核心指标', table: indicatorTable(f)},
    {
      heading: '三、对标城市（仅作参照，不作为考核依据）',
      table: {
        head: ['指标', '对标城市成效', '来源与口径'],
        rows: [
          ['电子押运', PEER.escort.text, PEER.escort.source],
          ['超速违章率', PEER.speeding.text, '省级主管部门访谈（示例数字）；另有其他口径'],
          ['疲劳驾驶', PEER.fatigue.text, '省级主管部门访谈（示例数字）；另有其他口径'],
          ['涉危事故', PEER.accidents.text, PEER.accidents.source],
        ],
      },
    },
    {heading: '四、分县区情况', table: districtTable(f)},
    {heading: '五、违章率较高的企业（电子运单 20 单以上）', table: enterpriseTable(f)},
    {
      heading: '六、问题整改',
      paragraphs: [rectificationLine(sum)],
    },
    ...(period.kind === '季报' ? quarterSections(state) : []),
    {heading: `${period.kind === '季报' ? '十' : '七'}、下步工作`, bullets: nextSteps(state, f, sum)},
  ];
  return {
    key: period.key,
    title: `示例市危险货物道路运输降本成效${period.kind}`,
    subtitle: period.label,
    meta: [
      ['编制单位', '示例市交通运输局（演示）'],
      ['报告期', `${period.from} 至 ${period.to}${live ? '（含今日实时数据）' : ''}`],
      ['生成时间', state.now.replace('T', ' ').slice(0, 16)],
      ['数据来源', '电子运单、动态监控报警、工单、信用记录（平台自动汇总）'],
    ],
    sections,
    notes: [
      '本材料由平台按报告期数据自动生成，口径与降本成效看板一致；所有数据为演示数据。',
      '违章按二级及以上报警计；基线为上年同期（模拟），真实基线须在 10 月内采集。',
      '对标城市数据仅作对标参照，写明来源与口径，不作为示例市考核依据。',
    ],
  };
}
