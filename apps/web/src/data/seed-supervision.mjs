// Supervision data on top of the live seed: default electronic fences and one
// in-transit vehicle whose terminal went offline (the riskiest offline case).
import {defaultFences} from '../domain/fences.mjs';
import {createAlarm} from '../domain/alerts.mjs';
import {pointAlong, routeById} from '../domain/geo.mjs';
import {addMinutes} from '../domain/time.mjs';
import {at} from './seed-clock.mjs';

const OFFLINE_MIN = 35;

function offlineInTransit(state) {
  const wb = state.waybills.find(
    w => w.status === '在途' && !w.scenario && Number(w.vehicleId.slice(1)) > 8 && routeById(w.routeId),
  );
  if (!wb) return;
  const v = state.vehicles.find(x => x.id === wb.vehicleId);
  const since = addMinutes(state.now, -OFFLINE_MIN);
  Object.assign(v, {
    state: '离线',
    pos: pointAlong(routeById(v.routeId).points, v.progress),
    speed: 0,
    terminal: {online: false, offlineSince: since},
    video: {online: false},
  });
  at(state, since, () =>
    createAlarm(state, {
      type: '离线',
      level: 2,
      vehicleId: v.id,
      driverId: wb.driverId,
      waybillId: wb.id,
      location: wb.routeName,
      desc: `在途运单车辆定位终端离线 ${OFFLINE_MIN} 分钟`,
    }),
  );
}

export function createSupervision(state) {
  state.fences = defaultFences(state.now);
  state.seq.WL = state.fences.length;
  offlineInTransit(state);
  return state;
}
