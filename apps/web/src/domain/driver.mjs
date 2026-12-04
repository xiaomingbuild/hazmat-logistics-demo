// Driver phone actions: receive → confirm → pre-trip check → photo → loaded →
// unloaded (once per stop). The driver only confirms; everything else was filled
// from the archives.
import {PLACES} from './geo.mjs';
import {nextId, personById, vehicleById, waybillById} from './lookup.mjs';
import {transition} from './waybill.mjs';
import {confirmNextStop} from './waybill-trip.mjs';

export const DRIVER_STEPS = [
  {key: 'received', label: '接收运单'},
  {key: 'confirmed', label: '确认运单信息'},
  {key: 'precheck', label: '出车前检查'},
  {key: 'photo', label: '拍照（模拟）'},
  {key: 'loaded', label: '装货确认'},
  {key: 'unloaded', label: '卸货确认'},
];

const ACTIVE = ['已签发', '装货中', '在途', '已卸货'];

export function driverWaybill(state, driverId) {
  return state.waybills.find(w => w.driverId === driverId && ACTIVE.includes(w.status));
}

export function nextDriverStep(wb) {
  const steps = wb.driverSteps || {};
  return DRIVER_STEPS.find(s => !steps[s.key]) || null;
}

export function voice(state, driverId, text, kind = '提醒') {
  const entry = {id: nextId(state, 'YY'), driverId, time: state.now, text, kind};
  state.voiceLogs.unshift(entry);
  return entry;
}

// 中心区 deliveries end south of downtown, outside the no-entry zone.
const UNLOAD_POINT = {东区: PLACES.east, 中心区: {x: 678, y: 240}, 西区: PLACES.west, 南区: PLACES.south};

export function driverStep(state, waybillId, key) {
  const wb = waybillById(state, waybillId);
  if (!wb) throw new Error('运单不存在');
  const next = nextDriverStep(wb);
  if (!next || next.key !== key) throw new Error(`请先完成「${next?.label || '全部步骤'}」`);
  if (key === 'loaded' && !['装货中', '在途'].includes(wb.status)) throw new Error('园区装车完成后才能确认装货');
  if (key === 'unloaded' && wb.status !== '在途') throw new Error('运单在途时才能确认卸货');
  if (key === 'precheck') throw new Error('请在出车前检查表中逐项确认后提交');
  if (key === 'unloaded' && !confirmNextStop(state, wb)) {
    voice(state, wb.driverId, `已完成第 ${wb.receipts.length} 个卸货点，请前往下一卸货点。`, '系统');
    return wb;
  }
  wb.driverSteps = {...(wb.driverSteps || {}), [key]: state.now};
  if (key === 'unloaded') {
    transition(state, wb, '已卸货', '驾驶员卸货确认');
    const vehicle = vehicleById(state, wb.vehicleId);
    const place = UNLOAD_POINT[wb.unloadPlace] || PLACES.east;
    Object.assign(vehicle, {
      state: '停车',
      routeId: null,
      progress: 0,
      speed: 0,
      pos: {x: place.x + 8, y: place.y + 8},
    });
    const driver = personById(state, wb.driverId);
    if (driver) driver.continuousDrivingMin = 0;
    voice(state, wb.driverId, '卸货确认已提交，本次运输结束。', '系统');
  }
  return wb;
}
