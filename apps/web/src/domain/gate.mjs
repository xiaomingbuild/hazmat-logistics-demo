// Issuance gate (A18): twelve checks aggregated into one decision. Any failed item
// fails issuance; the panel shows which item, the basis and how to fix it.
import {
  CONTINUOUS_DRIVING_LIMIT_MIN,
  CONTINUOUS_DRIVING_MARGIN_MIN,
  TRAINING_HOURS_REQUIRED,
  mediumById,
  mediumName,
  PARK,
} from './catalog.mjs';
import {routeById, routeCrossesZone} from './geo.mjs';
import {addMinutes, certState} from './time.mjs';
import {transition} from './waybill.mjs';

// Basis wording follows the four-lines inventory: 部令 = national regulation,
// 对标城市办法 = the benchmark city's measures the demo city plans to adapt (not yet in force here).
const BASIS = {
  A01: '《危险货物道路运输安全管理办法》：承运企业须取得危险货物道路运输许可',
  A02: '对标城市办法相关条款（示例市待写入）：车辆行驶证、道路运输证',
  A03: '对标城市办法相关条款（示例市待写入）：罐体检验合格有效期',
  A04: '对标城市办法相关条款（示例市待写入）：罐体适装介质',
  A05: '对标城市办法相关条款（示例市待写入）；《危险货物道路运输安全管理办法》第三十九条',
  A07: '对标城市办法相关条款（示例市待写入）：岗前、年度培训各不少于 24 学时',
  A08: '对标城市办法相关条款（示例市待写入）：信用评价与分级动态管理',
  A09: '对标城市办法相关条款（示例市待写入）：装置不在线的车辆不得安排运输',
  A10: '对标城市办法相关条款（示例市待写入）：主动安全装置配备',
  A13: '《道路运输车辆动态监督管理办法》第二十四条：连续驾驶时长限制',
  A14: '对标城市办法相关条款（示例市待写入）：报备路线与禁限行',
  A17: '《道路运输车辆动态监督管理办法》第二十一条：每 100 辆车配备 1 名监控人员，最低 2 名',
};

export const GATE_ITEMS = [
  ['A01', '企业危货运输许可有效'],
  ['A02', '车辆行驶证 + 道路运输证有效'],
  ['A03', '罐体检验有效期'],
  ['A04', '罐体适装介质包含运单介质'],
  ['A05', '驾驶员 / 押运员从业资格有效'],
  ['A07', '培训学时达标'],
  ['A08', '驾驶员、车辆信用码色非红码'],
  ['A09', '车载定位与智能视频装置在线'],
  ['A10', '主动安全装置配备'],
  ['A13', '连续驾驶时长未接近上限'],
  ['A14', '报备路线不经禁行区 / 限行时段'],
  ['A17', '企业监控人员配备达标'],
];

export const requiredMonitors = vehicleCount => Math.max(2, Math.ceil(vehicleCount / 100));

const valid = (expires, now) => certState(expires, now) !== '已过期';

function context(state, wb) {
  const vehicle = state.vehicles.find(v => v.id === wb.vehicleId);
  return {
    vehicle,
    enterprise: vehicle && state.enterprises.find(e => e.id === vehicle.enterpriseId),
    tank: state.tanks.find(t => t.id === wb.tankId),
    driver: state.people.find(p => p.id === wb.driverId),
    escort: wb.escortMode === '随车押运员' ? state.people.find(p => p.id === wb.escortId) : null,
    route: routeById(wb.routeId),
  };
}

const item = (code, pass, detail, fix) => ({
  code,
  name: GATE_ITEMS.find(([c]) => c === code)[1],
  pass,
  detail,
  basis: BASIS[code],
  fix: pass ? '' : fix,
});

export function runGate(state, wb) {
  const now = state.now;
  const {vehicle, enterprise, tank, driver, escort, route} = context(state, wb);
  const items = [];

  items.push(
    enterprise
      ? item(
          'A01',
          valid(enterprise.license.expires, now),
          `${enterprise.short} 许可证有效期至 ${enterprise.license.expires}`,
          '企业办理许可延续后再签发',
        )
      : item('A01', true, '区外企业许可以部级下发数据为准（模拟）', ''),
  );

  const lic = vehicle?.licenses;
  const licOk = lic && valid(lic.driving.expires, now) && valid(lic.transport.expires, now);
  items.push(
    item(
      'A02',
      Boolean(licOk),
      lic ? `行驶证至 ${lic.driving.expires}；道路运输证至 ${lic.transport.expires}` : '未找到车辆档案',
      '更新车辆证照档案，过期证照办理换发',
    ),
  );

  items.push(
    item(
      'A03',
      Boolean(tank && valid(tank.inspection.expires, now)),
      tank ? `罐体 ${tank.no} 检验有效期至 ${tank.inspection.expires}` : '未登记罐体',
      '罐体送检合格后更新档案',
    ),
  );

  const fits = Boolean(tank?.media.includes(wb.mediumId));
  items.push(
    item(
      'A04',
      fits,
      tank
        ? `运单介质「${mediumName(wb.mediumId)}」；罐体适装：${tank.media.map(mediumName).join('、')}`
        : '未登记罐体',
      '更换适装该介质的罐体，或核对运单介质',
    ),
  );

  const people = [driver, escort].filter(Boolean);
  const certOk =
    Boolean(driver) &&
    people.every(p => valid(p.cert.expires, now)) &&
    (wb.escortMode !== '电子押运' || Boolean(enterprise?.eEscortNo));
  const escortText =
    wb.escortMode === '电子押运'
      ? `电子押运备案：${enterprise?.eEscortNo || '未备案'}`
      : `押运员 ${escort?.name || '未选择'}`;
  items.push(
    item(
      'A05',
      certOk,
      `驾驶员 ${driver?.name || '未选择'} 资格证至 ${driver?.cert.expires || '—'}；${escortText}`,
      '更换资格有效的人员，或完成电子押运备案',
    ),
  );

  const hoursOk = people.length > 0 && people.every(p => p.trainingHours >= TRAINING_HOURS_REQUIRED);
  items.push(
    item(
      'A07',
      hoursOk,
      people.map(p => `${p.name} ${p.trainingHours} 学时`).join('；') || '未选择人员',
      `补足培训至 ${TRAINING_HOURS_REQUIRED} 学时后上岗`,
    ),
  );

  const redDriver = driver?.code === '红',
    redVehicle = vehicle?.code === '红';
  items.push(
    item(
      'A08',
      !redDriver && !redVehicle,
      `驾驶员码色：${driver?.code || '—'}码；车辆码色：${vehicle?.code || '—'}码` +
        (redDriver ? '。驾驶员信用码为红码' : '') +
        (redVehicle ? '。车辆信用码为红码' : ''),
      redDriver ? `驾驶员须完成 3 天线上培训并经审核恢复后方可上岗` : '车辆整改并经审核恢复后方可承运',
    ),
  );

  const online = Boolean(vehicle?.terminal.online && vehicle?.video.online);
  items.push(
    item(
      'A09',
      online,
      `定位终端${vehicle?.terminal.online ? '在线' : '离线'}；智能视频${vehicle?.video.online ? '在线' : '离线'}`,
      '排除终端故障并恢复在线后再派车',
    ),
  );

  const safety = vehicle?.activeSafety;
  const safetyOk = Boolean(safety?.aeb && safety?.dsm && safety?.surround);
  items.push(
    item(
      'A10',
      safetyOk,
      safety
        ? `AEB ${safety.aeb ? '已配备' : '未配备'}；DSM ${safety.dsm ? '已配备' : '未配备'}；环视 ${safety.surround ? '已配备' : '未配备'}`
        : '—',
      '加装主动安全装置并完成备案',
    ),
  );

  const driven = driver?.continuousDrivingMin ?? 0;
  const drivingOk = driven < CONTINUOUS_DRIVING_LIMIT_MIN - CONTINUOUS_DRIVING_MARGIN_MIN;
  items.push(
    item(
      'A13',
      drivingOk,
      `当前已连续驾驶 ${Math.floor(driven / 60)} 小时 ${driven % 60} 分（上限 4 小时）`,
      '安排驾驶员休息不少于 20 分钟，或更换驾驶员',
    ),
  );

  const crosses = route ? routeCrossesZone(route) : true;
  items.push(
    item(
      'A14',
      !crosses,
      route ? `报备路线：${route.name}${crosses ? '，途经市区危险货物车辆禁行区' : '，未经禁行区'}` : '未报备路线',
      '改选绕城路线后重新报备',
    ),
  );

  const fleet = enterprise ? state.vehicles.filter(v => v.enterpriseId === enterprise.id).length : 0;
  const need = requiredMonitors(fleet);
  items.push(
    enterprise
      ? item(
          'A17',
          enterprise.monitorStaff >= need,
          `${fleet} 辆车，需监控人员 ${need} 名，已配备 ${enterprise.monitorStaff} 名`,
          '补足监控人员配备并备案',
        )
      : item('A17', true, '区外企业以部级备案为准（模拟）', ''),
  );

  return {items, passed: items.every(i => i.pass), notices: notices(state, wb, {vehicle, tank, driver})};
}

// Non-blocking reminders shown under the gate result.
function notices(state, wb, {vehicle, tank, driver}) {
  const out = [];
  const medium = mediumById(wb.mediumId);
  if (driver?.code === '黄' && medium?.highRisk)
    out.push(`驾驶员为黄码，按差异化措施限制承接高风险介质「${medium.name}」`);
  else if (driver?.code === '黄') out.push('驾驶员为黄码：已推送谨慎驾驶提醒');
  const soon = [
    ['车辆行驶证', vehicle?.licenses.driving.expires],
    ['道路运输证', vehicle?.licenses.transport.expires],
    ['罐体检验', tank?.inspection.expires],
    ['驾驶员资格证', driver?.cert.expires],
  ].filter(([, exp]) => exp && certState(exp, state.now) === '即将到期');
  for (const [name, exp] of soon) out.push(`${name}将于 ${exp} 到期，请提前办理`);
  return out;
}

// Issuance: records the gate result on the waybill; a pass books the park.
export function issue(state, wb) {
  if (wb.status !== '待签发') throw new Error(`运单当前为「${wb.status}」，不能签发`);
  const result = runGate(state, wb);
  wb.gate = {time: state.now, ...result};
  const failed = result.items.filter(i => !i.pass);
  if (result.passed) {
    transition(state, wb, '已签发', '签发闸门 12 项校验通过');
    wb.appointment = {park: PARK.name, time: addMinutes(state.now, 60), status: '已预约'};
    wb.timeline.push({status: '已签发', time: state.now, note: `自动向${PARK.name}发起预约`});
  } else {
    transition(state, wb, '签发失败', `未通过：${failed.map(i => i.code + ' ' + i.name).join('；')}`);
  }
  return wb.gate;
}
