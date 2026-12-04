// Electronic fences: the built-in downtown no-entry zone plus fences drawn by the
// bureau. Shows which vehicles are inside each fence and sends a voice reminder.
import {FORBIDDEN_ZONE, PLACES, insidePolygon, vehiclePoint} from './geo.mjs';
import {nextId} from './lookup.mjs';
import {voice} from './driver.mjs';

export const FENCE_KINDS = {
  禁行区: '危险货物运输车辆禁止驶入',
  限速区: '限速 40 公里 / 小时',
  禁停区: '禁止停车，途经不得停留',
  园区围栏: '进出园区自动记录',
};
export const FENCE_WINDOWS = ['全天', '7:00–9:00、17:00–19:00', '22:00–次日 6:00'];
const ACTIVE = ['已签发', '装货中', '在途'];

const box = ({x, y}, w, h) => [
  [x - w, y - h],
  [x + w, y - h],
  [x + w, y + h],
  [x - w, y + h],
];

export function defaultFences(now) {
  const base = {enabled: true, createdAt: now};
  return [
    {
      ...base,
      id: 'WL0001',
      name: FORBIDDEN_ZONE.name,
      kind: '禁行区',
      window: '7:00–9:00、17:00–19:00',
      points: FORBIDDEN_ZONE.points,
      builtIn: true,
    },
    {
      ...base,
      id: 'WL0002',
      name: '启明开发区园区围栏',
      kind: '园区围栏',
      window: '全天',
      points: box(PLACES.park, 34, 26),
    },
    {
      ...base,
      id: 'WL0003',
      name: '启明—西区事故多发段限速区',
      kind: '限速区',
      window: '全天',
      points: [
        [444, 449],
        [261, 352],
        [261, 409],
        [444, 503],
      ],
    },
  ];
}

export const fencesOf = state => state.fences || [];

export function vehiclesInFence(state, fence) {
  return state.vehicles.filter(v => v.state !== '离线' && insidePolygon(vehiclePoint(v), fence.points));
}

export function addFence(state, {name, kind, window, points}) {
  if (!name?.trim()) throw new Error('请填写围栏名称');
  if (!FENCE_KINDS[kind]) throw new Error('请选择围栏类型');
  if (!points || points.length < 3) throw new Error('请在地图上至少点 3 个点围成区域');
  if (fencesOf(state).some(f => f.name === name.trim())) throw new Error('已有同名围栏');
  state.fences ||= [];
  const fence = {id: nextId(state, 'WL'), name: name.trim(), kind, window, points, enabled: true, createdAt: state.now};
  state.fences.push(fence);
  return fence;
}

const fenceById = (state, id) => fencesOf(state).find(f => f.id === id);

export function toggleFence(state, id) {
  const fence = fenceById(state, id);
  if (fence.builtIn) throw new Error('禁行区用于签发闸门校验，不能停用');
  fence.enabled = !fence.enabled;
  return fence;
}

export function removeFence(state, id) {
  const fence = fenceById(state, id);
  if (fence.builtIn) throw new Error('内置禁行区不能删除');
  state.fences = state.fences.filter(f => f.id !== id);
  return fence;
}

// Reminder to the driver of the vehicle's active waybill (local vehicles only).
export function remindInFence(state, fenceId, vehicleId) {
  const fence = fenceById(state, fenceId);
  const wb = state.waybills.find(w => w.vehicleId === vehicleId && ACTIVE.includes(w.status));
  if (!wb) throw new Error('该车无在执行运单，无法推送到司机端；外地车辆请通过部级平台通知');
  return voice(state, wb.driverId, `您已进入「${fence.name}」，${FENCE_KINDS[fence.kind]}，请注意。`, '围栏');
}
