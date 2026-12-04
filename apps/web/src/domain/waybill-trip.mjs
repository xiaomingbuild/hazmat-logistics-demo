// Trip details of a waybill: pre-trip check, unloading stops (one or several)
// and the consignee's electronic receipt for each stop.
import {nextId} from './lookup.mjs';

// Items the driver confirms before departure (A11 / A12 and on-board devices).
export const PRECHECK_ITEMS = [
  {key: 'body', name: '车辆外观、轮胎、制动'},
  {key: 'valve', name: '罐体阀门与紧急切断装置'},
  {key: 'kit', name: '应急救援器材、防护用品（与所载介质匹配）'},
  {key: 'card', name: '道路运输危险货物安全卡随车'},
  {key: 'sign', name: '危险货物警示标志、标志灯悬挂'},
  {key: 'device', name: '定位终端、智能视频、主动安全装置工作正常'},
];

export function submitPrecheck(state, wb, checked) {
  const missing = PRECHECK_ITEMS.filter(i => !checked.includes(i.key));
  if (missing.length) throw new Error(`请逐项确认：${missing.map(i => i.name).join('、')}`);
  wb.precheck = {time: state.now, items: PRECHECK_ITEMS.map(i => i.name)};
  wb.driverSteps = {...(wb.driverSteps || {}), precheck: state.now};
  wb.timeline.push({status: wb.status, time: state.now, note: '驾驶员完成出车前检查（6 项）'});
  return wb.precheck;
}

// Stops: a one-stop waybill has its consignee as the only stop.
export function stopsOf(wb) {
  if (wb.stops?.length) return wb.stops;
  return [{consignee: wb.consignee, district: wb.unloadPlace, quantity: wb.quantity}];
}

// Records the receipt for the next stop; returns true when it was the last one.
export function confirmNextStop(state, wb) {
  const stops = stopsOf(wb);
  wb.receipts ||= [];
  const stop = stops[wb.receipts.length];
  if (!stop) throw new Error('全部卸货点均已确认');
  wb.receipts.push({
    id: nextId(state, 'HD'),
    stop: wb.receipts.length + 1,
    consignee: stop.consignee,
    district: stop.district,
    quantity: stop.quantity,
    signedAt: state.now,
    signer: `${stop.consignee} 收货人（电子签收，模拟）`,
  });
  wb.timeline.push({
    status: wb.status,
    time: state.now,
    note: `第 ${wb.receipts.length} / ${stops.length} 个卸货点完成卸货，收货人电子签收`,
  });
  return wb.receipts.length === stops.length;
}

// Splits a quantity across consignees for a one-load / several-unload waybill.
export function splitStops(consignees, quantity) {
  const each = Math.floor((quantity / consignees.length) * 10) / 10;
  return consignees.map((c, i) => ({
    consignee: c.name,
    district: c.district,
    quantity: i === consignees.length - 1 ? Math.round((quantity - each * (consignees.length - 1)) * 10) / 10 : each,
  }));
}
