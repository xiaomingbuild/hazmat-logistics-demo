// The ten-step mainline (PRD section 5): one methanol waybill from order to the
// evaluation that feeds back into the next issuance. Each step knows whether it is
// done and how to perform itself, so the demo tools can advance it in one click.
import {issue} from './gate.mjs';
import {scanGate} from './park-gate.mjs';
import {confirmChecks, createTicket, exitPark, finishStep, runMediaCompare, startLoading} from './park-loading.mjs';
import {driverStep, voice} from './driver.mjs';
import {PRECHECK_ITEMS, submitPrecheck} from './waybill-trip.mjs';
import {archiveWaybill} from './evaluation.mjs';
import {createWaybill, transition} from './waybill.mjs';
import {tick} from './time.mjs';
import {vehicleById} from './lookup.mjs';
import {MAINLINE_DRIVER, MAINLINE_INPUT, MAINLINE_VEHICLE} from './mainline-input.mjs';
import {scenarioAFinished} from './scenarios.mjs';

export {MAINLINE_VEHICLE, MAINLINE_DRIVER, MAINLINE_INPUT};

export function mainlineWaybill(state) {
  return state.waybills.find(
    w => w.vehicleId === MAINLINE_VEHICLE && w.driverId === MAINLINE_DRIVER && w.status !== '已作废',
  );
}

const has = (wb, ...statuses) => Boolean(wb && statuses.includes(wb.status));
const ticketOf = (state, wb) => wb && state.tickets.find(t => t.id === wb.ticketId);

export const STEPS = [
  {
    key: 'order',
    name: '下单',
    role: 'R7',
    page: 'waybills',
    hint: '新建运单，选托运人、介质（甲醇）、车辆、驾驶员，档案字段自动带出',
    done: (s, wb) => Boolean(wb),
    run: s => createWaybill(s, MAINLINE_INPUT),
  },
  {
    key: 'task',
    name: '建任务',
    role: 'R7',
    page: 'waybills',
    hint: '保存并提交，运单状态为「待签发」',
    done: (s, wb) => Boolean(wb) && wb.status !== '草稿',
    run: (s, wb) => transition(s, wb, '待签发', '保存并提交签发'),
  },
  {
    key: 'gate',
    name: '签发闸门',
    role: 'R7',
    page: 'waybills',
    hint: '点「签发」：12 项校验全部通过 → 已签发，自动向启明开发区发起预约',
    done: (s, wb) => Boolean(wb?.gate?.passed),
    run: (s, wb) => issue(s, wb),
  },
  {
    key: 'entry',
    name: '门禁',
    role: 'R6',
    page: 'park',
    hint: '扫该车通行码：资质、码色、运单三校通过 → 入园排队',
    done: (s, wb) => Boolean(wb?.parkEntry),
    run: (s, wb) => scanGate(s, wb.plate),
  },
  {
    key: 'load',
    name: '装卸',
    role: 'R6',
    page: 'park',
    hint: '叫号 → 生成作业票 → 五必查 → 介质三方比对 → 开始装车 → 装车完成',
    done: (s, wb) => Boolean(ticketOf(s, wb)?.steps.loadedAt),
    run: (s, wb) => {
      const ticket = ticketOf(s, wb) || createTicket(s, wb.vehicleId);
      if (ticket.status === '待核验') {
        confirmChecks(s, ticket.id);
        runMediaCompare(s, ticket.id);
      }
      if (ticket.status === '核验通过') startLoading(s, ticket.id);
      return finishStep(s, ticket.id, 'loadedAt');
    },
  },
  {
    key: 'exit',
    name: '出场',
    role: 'R6',
    page: 'park',
    hint: '鹤管归位、钥匙释放、出场 → 运单转「在途」',
    done: (s, wb) => Boolean(wb?.exitedAt),
    run: (s, wb) => {
      const ticket = ticketOf(s, wb);
      finishStep(s, ticket.id, 'armReturnedAt');
      finishStep(s, ticket.id, 'keyReleasedAt');
      return exitPark(s, ticket.id);
    },
  },
  {
    key: 'transit',
    name: '在途',
    role: 'R3',
    page: 'monitor',
    hint: '查看该车实时位置与轨迹：沿报备路线行驶，电子押运坐席可见',
    done: (s, wb) => has(wb, '已卸货', '已归档') || (has(wb, '在途') && vehicleById(s, wb.vehicleId).progress >= 0.9),
    run: (s, wb) => {
      if (!wb.precheck)
        submitPrecheck(
          s,
          wb,
          PRECHECK_ITEMS.map(i => i.key),
        );
      const steps = {
        received: s.now,
        confirmed: s.now,
        precheck: s.now,
        photo: s.now,
        loaded: s.now,
        ...(wb.driverSteps || {}),
      };
      wb.driverSteps = steps;
      voice(s, wb.driverId, '前方进入事故多发路段，请减速慢行，保持车距。', '分路段提醒');
      vehicleById(s, wb.vehicleId).progress = 0.92;
    },
  },
  {
    key: 'unload',
    name: '卸货归档',
    role: 'R8',
    page: 'driver',
    hint: '驾驶员卸货确认 → 已卸货 → 企业归档 → 已归档',
    done: (s, wb) => has(wb, '已归档'),
    run: (s, wb) => {
      if (wb.status === '在途') driverStep(s, wb.id, 'unloaded');
      return archiveWaybill(s, wb);
    },
  },
  {
    key: 'evaluate',
    name: '评价',
    role: 'R2',
    page: 'credit',
    hint: '查看驾驶员、车辆、企业码色：本单无违规，码色保持绿，企业指标更新',
    done: s => Boolean(s.mainline.reviewed),
    run: s => (s.mainline.reviewed = true),
  },
  {
    key: 'feedback',
    name: '回边',
    role: 'R7',
    page: 'waybills',
    hint: '码色反向作用于下一单的签发与门禁（演示剧本 A）',
    done: s => scenarioAFinished(s),
    run: () => {
      throw new Error('回边通过剧本 A 演示：在演示工具中触发「红码驾驶员试图装车」');
    },
  },
];

export function currentStep(state) {
  const wb = mainlineWaybill(state);
  const index = STEPS.findIndex(step => !step.done(state, wb));
  return index < 0 ? STEPS.length : index;
}

// Performs the next unfinished step and moves the demo clock a little.
export function advanceMainline(state) {
  const index = currentStep(state);
  if (index >= STEPS.length) throw new Error('主线十步已全部完成');
  const step = STEPS[index];
  step.run(state, mainlineWaybill(state));
  tick(state, [3, 2, 1, 25, 35, 10, 90, 15, 2, 1][index]);
  state.mainline.step = currentStep(state);
  return step;
}
