// Live data for "today": vehicle positions, today's waybills and the park queue.
// Credit records and open alerts come from seed-alerts.mjs.
import {TANK_KINDS, PARK} from '../domain/catalog.mjs';
import {ROUTES, PLACES, routeCrossesZone, startsAtPark} from '../domain/geo.mjs';
import {createWaybill, transition} from '../domain/waybill.mjs';
import {issue} from '../domain/gate.mjs';
import {addMinutes, addDays} from '../domain/time.mjs';
import {CONSIGNEES, SHIPPERS} from './names.mjs';
import {at} from './seed-clock.mjs';
import {creditHistory, openAlerts} from './seed-alerts.mjs';

const SAFE_ROUTES = ROUTES.filter(r => !routeCrossesZone(r) && r.id.startsWith('R-') && startsAtPark(r));
// Parking spots: towns and the park, never inside the downtown no-entry zone.
const PLACE_LIST = Object.values(PLACES).filter(p => p !== PLACES.city);

function placeVehicles(state, rng) {
  const candidates = state.vehicles.filter((v, i) => i >= 8);
  const offline = new Set();
  while (offline.size < 10) offline.add(rng.pick(candidates).id);
  for (const v of candidates) {
    if (offline.has(v.id)) {
      Object.assign(v, {state: '离线', terminal: {online: false}, video: {online: rng.chance(0.3)}});
    } else if (rng.chance(0.45)) {
      Object.assign(v, {
        state: '在途',
        routeId: rng.pick(v.local ? SAFE_ROUTES : ROUTES.slice(5)).id,
        progress: rng.next(),
        speed: rng.int(48, 78),
      });
    } else if (rng.chance(0.08)) {
      Object.assign(v, {
        state: '装卸',
        pos: {x: PLACES.park.x + rng.int(-14, 14), y: PLACES.park.y + rng.int(-10, 10)},
      });
    }
    if (v.state === '停车') {
      const p = rng.pick(PLACE_LIST);
      v.pos = {x: p.x + rng.int(-24, 24), y: p.y + rng.int(-18, 18)};
    }
  }
  // Fixed actors: V001–V005 wait near the park, V006 is on its way to the East district.
  for (const v of state.vehicles.slice(0, 8))
    v.pos = {x: PLACES.park.x - 30 + Number(v.id.slice(1)) * 6, y: PLACES.park.y + 26};
  Object.assign(state.vehicles[5], {state: '在途', routeId: 'R-E-S', progress: 0.35, speed: 62});
}

const mediumForTank = (state, v, rng) => rng.pick(TANK_KINDS[state.tanks.find(t => t.id === v.tankId).kind].media);

function driverFor(state, v, used) {
  return state.people.find(
    p =>
      p.role === '驾驶员' &&
      p.enterpriseId === v.enterpriseId &&
      p.code !== '红' &&
      p.status === '正常上岗' &&
      !used.has(p.id) &&
      Number(p.id.slice(1)) > 5,
  );
}

function baseInput(state, v, driver, rng, extra = {}) {
  const consignee = rng.pick(CONSIGNEES);
  return {
    shipper: rng.pick(SHIPPERS),
    consignee: consignee.name,
    unloadPlace: consignee.district,
    mediumId: mediumForTank(state, v, rng),
    quantity: rng.int(18, 32),
    vehicleId: v.id,
    driverId: driver.id,
    escortMode: '随车押运员',
    escortId: state.people.find(p => p.role === '押运员' && p.enterpriseId === v.enterpriseId)?.id || 'S005',
    routeId: v.routeId || rng.pick(SAFE_ROUTES).id,
    type: rng.weighted([
      ['一装一卸', 8],
      ['一装多卸', 1],
      ['多装一卸', 1],
    ]),
    ...extra,
  };
}

// Creates an issued waybill only if it really passes the gate; returns null otherwise.
function issuedWaybill(state, input, time) {
  return at(state, time, () => {
    const wb = createWaybill(state, input, {submit: true});
    issue(state, wb);
    if (wb.status === '已签发') return wb;
    state.waybills.splice(state.waybills.indexOf(wb), 1);
    return null;
  });
}

function advance(state, wb, steps, start) {
  let time = start;
  for (const [status, minutes, note] of steps) {
    time = addMinutes(time, minutes);
    at(state, time, () => {
      if (status === 'entry') {
        wb.parkEntry = {time, result: '放行'};
        wb.timeline.push({status: wb.status, time, note: '园区门禁三校通过，入园'});
        return;
      }
      if (status === 'exit') {
        wb.exitedAt = time;
        return;
      }
      transition(state, wb, status, note);
    });
  }
}

function waybills(state, rng) {
  const used = new Set(['D001', 'D002', 'D003', 'D004', 'D005']);
  // In-transit loads went through the park from early morning, about ten an hour.
  const morning = state.now.slice(0, 10) + 'T03:30:00';
  const loadingRun = [
    ['entry', 50],
    ['装货中', 25, '作业票核验通过，开始装车'],
    ['exit', 40],
    ['在途', 1, '出场，运单转在途'],
  ];
  // In-transit vehicles get a waybill that went through the whole chain this morning.
  for (const v of state.vehicles.filter(x => x.state === '在途' && x.local && x.id !== 'V006')) {
    const d = driverFor(state, v, used);
    if (!d) continue;
    const wb = issuedWaybill(state, baseInput(state, v, d, rng), addMinutes(morning, rng.int(0, 240)));
    if (!wb) continue;
    used.add(d.id);
    advance(state, wb, loadingRun, wb.createdAt);
  }
  // Earlier today, already archived.
  const parked = state.vehicles.filter(x => x.state === '停车' && x.local && Number(x.id.slice(1)) > 8);
  // Drivers who finished a night trip may drive again, so this uses its own set.
  const nightShift = new Set(['D001', 'D002', 'D003', 'D004', 'D005']);
  for (const v of parked.slice(0, 26)) {
    const d = driverFor(state, v, nightShift);
    if (!d) continue;
    const wb = issuedWaybill(
      state,
      baseInput(state, v, d, rng),
      addMinutes(state.now.slice(0, 10) + 'T00:30:00', rng.int(0, 60)),
    );
    if (!wb) continue;
    nightShift.add(d.id);
    advance(state, wb, [...loadingRun, ['已卸货', 140, '驾驶员卸货确认'], ['已归档', 5, '运单归档']], wb.createdAt);
  }
  // Issued and booked into the park, waiting in the queue.
  // The first four have passed the park gate and wait in the queue.
  let queued = 0;
  for (const v of parked.slice(26, 36)) {
    const d = driverFor(state, v, used);
    if (!d) continue;
    const wb = issuedWaybill(
      state,
      baseInput(state, v, d, rng, {routeId: 'R-E-S'}),
      addMinutes(state.now, -rng.int(60, 120)),
    );
    if (!wb) continue;
    used.add(d.id);
    v.pos = {x: PLACES.park.x + 20 + queued * 7, y: PLACES.park.y - 22};
    if (queued++ < 4) wb.parkEntry = {time: addMinutes(state.now, -rng.int(8, 35)), result: '放行'};
  }
  scenarioWaybills(state, rng);
  bookedLater(state, rng, parked.slice(36, 52), used);
  // A local vehicle cannot be on the road without an active waybill.
  for (const v of state.vehicles.filter(x => x.state === '在途' && x.local)) {
    if (state.waybills.some(w => w.vehicleId === v.id && w.status === '在途')) continue;
    const p = rng.pick(PLACE_LIST);
    Object.assign(v, {
      state: '停车',
      routeId: null,
      progress: 0,
      speed: 0,
      pos: {x: p.x + rng.int(-24, 24), y: p.y + rng.int(-18, 18)},
    });
  }
}

// Issued this morning and booked into later slots today, not yet at the park.
function bookedLater(state, rng, vehicles, used) {
  for (const v of vehicles) {
    const d = driverFor(state, v, used);
    if (!d) continue;
    const wb = issuedWaybill(state, baseInput(state, v, d, rng), addMinutes(state.now, -rng.int(10, 90)));
    if (!wb) continue;
    used.add(d.id);
    const hour = String(rng.int(9, 17)).padStart(2, '0');
    wb.appointment.time = `${state.now.slice(0, 10)}T${hour}:${rng.pick(['00', '20', '40'])}:00`;
  }
}

// Waybills the scripted scenarios rely on.
function scenarioWaybills(state, rng) {
  // Scenario A: 杨某斌 already holds a waybill issued last night on V003.
  const old = issuedWaybill(
    state,
    baseInput(state, state.vehicles[2], {id: 'D002'}, rng, {
      mediumId: 'methanol',
      routeId: 'R-E-S',
      consignee: CONSIGNEES[0].name,
      unloadPlace: CONSIGNEES[0].district,
    }),
    addDays(state.now.slice(0, 10) + 'T18:20:00', -1),
  );
  if (old) old.scenario = 'A';
  // Scenario B: 李某涛 on V006, in transit under electronic escort.
  const b = issuedWaybill(
    state,
    baseInput(state, state.vehicles[5], {id: 'D003'}, rng, {
      mediumId: 'methanol',
      escortMode: '电子押运',
      escortId: null,
      routeId: 'R-E-S',
      consignee: CONSIGNEES[0].name,
      unloadPlace: CONSIGNEES[0].district,
    }),
    state.now.slice(0, 10) + 'T06:10:00',
  );
  if (b) {
    b.scenario = 'B';
    advance(
      state,
      b,
      [
        ['entry', 40],
        ['装货中', 20, '作业票核验通过，开始装车'],
        ['exit', 45],
        ['在途', 1, '出场，运单转在途'],
      ],
      b.createdAt,
    );
  }
  // One failed issuance and one draft on the persona's enterprise, for the list tabs.
  const failed = at(state, addMinutes(state.now, -50), () => {
    const wb = createWaybill(
      state,
      baseInput(state, state.vehicles[3], {id: 'D005'}, rng, {routeId: 'R-E-C', mediumId: 'methanol'}),
      {submit: true},
    );
    issue(state, wb);
    return wb;
  });
  failed.note = '报备路线途经禁行区';
  at(state, addMinutes(state.now, -20), () =>
    createWaybill(state, baseInput(state, state.vehicles[6], {id: 'D005'}, rng), {submit: false}),
  );
}

// Park: six loading arms and today's gate records and queue.
function park(state, rng) {
  state.park = {
    ...PARK,
    arms: [
      {id: 'H1', loaderId: 'L1', mediumId: 'methanol', status: '空闲'},
      {id: 'H2', loaderId: 'L1', mediumId: 'methanol', status: '空闲'},
      {id: 'H3', loaderId: 'L1', mediumId: 'benzene', status: '空闲'},
      {id: 'H4', loaderId: 'L2', mediumId: 'lpg', status: '空闲'},
      {id: 'H5', loaderId: 'L2', mediumId: 'gasoline', status: '空闲'},
      {id: 'H6', loaderId: 'L2', mediumId: 'diesel', status: '空闲'},
    ],
  };
  for (const wb of state.waybills.filter(w => w.parkEntry)) {
    state.gateRecords.push({
      id: `MJ${String(state.gateRecords.length + 1).padStart(4, '0')}`,
      time: wb.parkEntry.time,
      plate: wb.plate,
      vehicleId: wb.vehicleId,
      waybillId: wb.id,
      result: '放行',
      checks: {qualification: true, code: true, waybill: true},
      reason: '',
    });
    const waiting = wb.status === '已签发';
    state.queue.push({
      id: `PD${String(state.queue.length + 1).padStart(4, '0')}`,
      waybillId: wb.id,
      plate: wb.plate,
      vehicleId: wb.vehicleId,
      arrivedAt: addMinutes(wb.parkEntry.time, -rng.int(3, 12)),
      enteredAt: wb.parkEntry.time,
      calledAt: waiting ? null : addMinutes(wb.parkEntry.time, rng.int(15, 40)),
      status: waiting ? '排队中' : '已出场',
    });
  }
  state.gateRecords.sort((a, b) => (a.time < b.time ? 1 : -1));
}

export function createLive(state, rng) {
  placeVehicles(state, rng);
  creditHistory(state, rng);
  waybills(state, rng);
  openAlerts(state, rng);
  park(state, rng);
  return state;
}
