// Alert-side live data: the credit records behind every non-green code and today's
// open alerts with work orders at every stage.
import {POINTS} from '../domain/credit.mjs';
import {ROUTES} from '../domain/geo.mjs';
import {
  closeAlarm,
  createAlarm,
  ensureOrder,
  dispatchOrder,
  submitOrder,
  reviewOrder,
  ALARM_INDICATOR,
} from '../domain/alerts.mjs';
import {addMinutes, addDays} from '../domain/time.mjs';
import {at} from './seed-clock.mjs';

// Credit ledger: every non-zero score is explained by archived alerts.
export function creditHistory(state, rng) {
  const subjects = [
    ...state.people.filter(p => p.role === '驾驶员' && p.score > 0).map(p => ({kind: 'driver', s: p})),
    ...state.vehicles.filter(v => v.score > 0).map(v => ({kind: 'vehicle', s: v})),
  ];
  const types = {
    driver: ['超速', '疲劳', '分心', '偏离路线', '异常停留'],
    vehicle: ['超速', '离线', '异常停留', '偏离路线'],
  };
  for (const {kind, s} of subjects) {
    let left = s.score;
    const fixed = s.id === 'D002' ? ['超速', '疲劳', '分心'] : null;
    let k = 0;
    while (left > 0) {
      const type = fixed ? fixed[k++] : rng.pick(types[kind]);
      const points = Math.min(left, POINTS[ALARM_INDICATOR[type]]);
      const time = addMinutes(addDays(state.now, -rng.int(2, 28)), -rng.int(0, 600));
      const vehicle =
        kind === 'vehicle' ? s : state.vehicles.find(v => v.enterpriseId === s.enterpriseId) || state.vehicles[0];
      at(state, time, () => {
        const alarm = createAlarm(state, {
          type,
          level: 1,
          vehicleId: vehicle.id,
          driverId: kind === 'driver' ? s.id : null,
          desc: `${type}（历史记录）`,
          location: rng.pick(ROUTES).name,
          source: type === '疲劳' || type === '分心' ? '车载 DSM' : '平台研判',
        });
        alarm.status = '已归档';
        alarm.history.push({time, action: '处置完毕并归档', by: '危运管理服务中心'});
        state.credit.ledger.push({
          id: `CR${String(state.credit.ledger.length + 1).padStart(4, '0')}`,
          kind,
          subjectId: s.id,
          delta: points,
          reason: `${ALARM_INDICATOR[type]}记分`,
          sourceType: '报警',
          sourceId: alarm.id,
          time,
          codeBefore: null,
          codeAfter: null,
          scoreAfter: null,
        });
      });
      left -= points;
    }
  }
  state.credit.ledger.sort((a, b) => (a.time < b.time ? 1 : -1));
  state.seq.CR = state.credit.ledger.length;
}

// Today's open alerts across types and levels, with orders at every stage.
export function openAlerts(state, rng) {
  const moving = state.vehicles.filter(v => v.state === '在途');
  const plan = [
    ['超速', 1],
    ['超速', 2],
    ['疲劳', 2],
    ['分心', 1],
    ['偏离路线', 2],
    ['离线', 1],
    ['异常停留', 1],
    ['疲劳', 3],
    ['超速', 1],
    ['证照到期', 1],
    ['分心', 1],
    ['异常停留', 2],
    ['超速', 3],
    ['离线', 2],
  ];
  plan.forEach(([type, level], i) => {
    const v =
      type === '离线' ? rng.pick(state.vehicles.filter(x => x.state === '离线')) : moving[(i * 7) % moving.length];
    const wb = state.waybills.find(w => w.vehicleId === v.id && w.status === '在途');
    const time = addMinutes(state.now, -rng.int(5, 200));
    at(state, time, () => {
      const alarm = createAlarm(state, {
        type,
        level,
        vehicleId: v.id,
        driverId: wb?.driverId || null,
        waybillId: wb?.id || null,
        location: v.routeId ? ROUTES.find(r => r.id === v.routeId).name : '停放点',
        desc: describe(type, rng),
        source: ['疲劳', '分心'].includes(type) ? '车载 DSM' : type === '证照到期' ? '主数据' : '平台研判',
      });
      if (wb) wb.alarmIds.push(alarm.id);
      if (alarm.orderId) {
        const order = state.orders.find(o => o.id === alarm.orderId);
        const ent = state.enterprises.find(e => e.id === order.enterpriseId)?.short || '属地企业';
        if (i % 3 >= 1) dispatchOrder(state, order, ent);
        if (i % 3 === 2) submitOrder(state, order, '已电话提醒驾驶员并组织安全教育');
      }
    });
  });
  // Level-1 reminders from earlier today that cleared after the in-cab reminder.
  for (let i = 0; i < 28; i++) {
    const v = moving[(i * 5 + 3) % moving.length];
    const type = rng.weighted([
      ['超速', 5],
      ['分心', 3],
      ['异常停留', 2],
      ['离线', 1],
    ]);
    at(state, addMinutes(state.now, -rng.int(30, 480)), () => {
      const alarm = createAlarm(state, {
        type,
        level: 1,
        vehicleId: v.id,
        desc: describe(type, rng),
        location: v.routeId ? ROUTES.find(r => r.id === v.routeId).name : '停放点',
        source: type === '分心' ? '车载 DSM' : '平台研判',
      });
      closeAlarm(state, alarm, '语音提醒后已恢复正常', '危运管理服务中心');
    });
  }
  // Two orders already archived today, and one overdue level-2 order from yesterday.
  for (const [type, offset] of [
    ['超速', -300],
    ['偏离路线', -260],
  ]) {
    // Dispatched at once, handled within the hour, reviewed some 40 minutes later.
    const start = addMinutes(state.now, offset);
    const order = at(state, start, () => {
      const alarm = createAlarm(state, {
        type,
        level: 2,
        vehicleId: moving[Math.abs(offset) % moving.length].id,
        desc: describe(type, rng),
        location: '启明开发区 → 西区',
      });
      const o = state.orders.find(x => x.id === alarm.orderId);
      dispatchOrder(state, o, '属地企业');
      return o;
    });
    at(state, addMinutes(start, 55), () => submitOrder(state, order, '已约谈驾驶员，完成线上警示教育'));
    at(state, addMinutes(start, 95), () => reviewOrder(state, order, true, '处置到位'));
  }
  at(state, addDays(state.now, -1.3), () => {
    const alarm = createAlarm(state, {
      type: '异常停留',
      level: 2,
      vehicleId: 'V180',
      desc: '非报备停车点停留 52 分钟',
      location: '西区 → 西出口',
    });
    dispatchOrder(state, ensureOrder(state, alarm), '区外车辆属地协查');
  });
  redCodeEntries(state);
}

// A red-code vehicle may not carry dangerous goods, so an outside red-code
// vehicle on the road here is itself an alarm: matched against the ministry
// data at entry, level 3, handed to the checkpoint and the home authority.
function redCodeEntries(state) {
  const entering = state.vehicles.filter(v => v.state === '在途' && !v.local && v.code === '红');
  entering.forEach((v, i) =>
    at(state, addMinutes(state.now, -12 - i * 9), () => {
      const alarm = createAlarm(state, {
        type: '红码车辆入境',
        level: 3,
        vehicleId: v.id,
        desc: `信用码红码车辆入境（车籍 ${v.plate.slice(0, 2)}），禁止承运`,
        location: ROUTES.find(r => r.id === v.routeId).name,
        source: '部级下发 · 平台研判',
      });
      dispatchOrder(state, ensureOrder(state, alarm), '区外车辆属地协查');
    }),
  );
}

function describe(type, rng) {
  return {
    超速: `车速 ${rng.int(86, 98)} km/h，限速 80 km/h`,
    疲劳: 'DSM 识别闭眼、打哈欠',
    分心: 'DSM 识别接打电话',
    偏离路线: `偏离报备路线 ${rng.int(2, 6)} 公里`,
    离线: `定位终端离线 ${rng.int(20, 90)} 分钟`,
    异常停留: `非报备停车点停留 ${rng.int(30, 70)} 分钟`,
    证照到期: '道路运输证将于 15 天内到期',
  }[type];
}
