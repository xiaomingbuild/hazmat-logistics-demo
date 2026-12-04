// Extra sections of the quarterly report: credit codes and the differentiated
// measures, joint supervision with police and emergency, and baseline progress.
import {PENDING_BASELINES} from '../data/baselines.mjs';
import {measureRecords} from './measure-log.mjs';

const count = (list, fn) => list.filter(fn).length;
const codeLine = (name, list) =>
  `${name}${['绿', '黄', '红'].map(c => `${c}码 ${count(list, x => x.code === c)}`).join('、')}`;

const riskLine = list =>
  `企业${['低', '中', '高'].map(r => `${r}风险 ${count(list, e => e.risk === r)} 家`).join('、')}`;

function jointLine(clues, joint) {
  const returned = count(clues, c => c.status === '已回传');
  const archived = count(joint, t => t.status === '已归档');
  return `推送公安违法线索 ${clues.length} 条，已回传 ${returned} 条；派发联合执法任务 ${joint.length} 项，已归档 ${archived} 项。`;
}

export function quarterSections(state) {
  const drivers = state.people.filter(p => p.role === '驾驶员');
  const measures = measureRecords(state);
  const tasks = state.inspectionTasks || [];
  const joint = state.jointTasks || [];
  const clues = state.clues || [];
  const statuses = ['已执行', '持续生效', '执行中', '待执行'];
  return [
    {
      heading: '七、信用监管与差异化措施',
      paragraphs: [
        `当前${codeLine('驾驶员', drivers)}；${codeLine('车辆', state.vehicles)}。${riskLine(state.enterprises)}。`,
        state.bonusRun
          ? `动态加分：${state.bonusRun.date} 评估，${state.bonusRun.count} 个对象减分，${state.bonusRun.codeChanged} 个码色回落。`
          : '动态加分：本季度尚未执行评估。',
        `检查任务 ${tasks.length} 项，已完成 ${count(tasks, t => t.status === '已检查')} 项。`,
      ],
      table: {
        head: ['措施状态', ...statuses],
        rows: ['驾驶员', '车辆', '企业'].map(kind => [
          kind,
          ...statuses.map(s => count(measures, m => m.kind === kind && m.status === s)),
        ]),
      },
    },
    {
      heading: '八、联合监管',
      paragraphs: [jointLine(clues, joint)],
    },
    {
      heading: '九、基线采集进度',
      table: {
        head: ['指标', '状态', '需要做什么'],
        rows: Object.values(PENDING_BASELINES).map(text => {
          const [name, todo] = text.split('：');
          return [name, '基线采集中', todo];
        }),
      },
    },
  ];
}
