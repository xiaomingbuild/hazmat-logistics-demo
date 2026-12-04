// Master data: 30 carriers, 200 vehicles with tanks, 260 drivers, 120 escorts and
// the park's loading managers (PRD section 8). Fixed demo actors come first so
// scenarios can refer to stable ids.
import {DISTRICTS, INSTITUTIONS, TANK_KINDS} from '../domain/catalog.mjs';
import {codeForScore, riskForScore} from '../domain/credit.mjs';
import {addDays} from '../domain/time.mjs';
import {CARRIER_BRANDS, GIVEN, LOADERS, OUTSIDE_PREFIXES, SURNAMES, personName, plate, trailerPlate} from './names.mjs';

const ENTERPRISE_VEHICLES = {E01: 10, E02: 12, E29: 6, E30: 6};
const BENCHMARK = 'E01';
const LOCAL_VEHICLES = 160;
const OUTSIDE_VEHICLES = 40;

// Certificate expiry: mostly valid, ~6% expiring within 30 days, ~3% expired.
function expiry(rng, now, fixed) {
  if (fixed) return addDays(now, 400).slice(0, 10);
  const kind = rng.weighted([
    ['valid', 91],
    ['soon', 6],
    ['expired', 3],
  ]);
  const days = kind === 'valid' ? rng.int(45, 1000) : kind === 'soon' ? rng.int(3, 28) : -rng.int(2, 40);
  return addDays(now, days).slice(0, 10);
}

function enterprises(rng, now) {
  return CARRIER_BRANDS.map((brand, i) => {
    const id = `E${String(i + 1).padStart(2, '0')}`;
    const highRisk = id === 'E29' || id === 'E30';
    const riskScore =
      id === 'E01'
        ? 98
        : highRisk
          ? 62 + i - 28
          : rng.weighted([
              [rng.int(86, 97), 84],
              [rng.int(72, 84), 16],
            ]);
    return {
      id,
      short: `${brand}危运`,
      name: `${brand}危险货物运输有限公司`,
      district:
        i < 2
          ? '中心区'
          : rng.weighted([
              ['中心区', 4],
              ['新区', 2],
              ['东区', 2],
              ['西区', 2],
              ['南区', 1],
            ]),
      license: {no: `示交运危字 ${990300 + i * 7}（模拟）`, expires: expiry(rng, now, i < 2)},
      institutions: Object.fromEntries(INSTITUTIONS.map(name => [name, highRisk ? rng.chance(0.5) : true])),
      monitorStaff: id === 'E30' ? 1 : 2,
      riskScore,
      risk: riskForScore(riskScore),
      benchmark: id === 'E01',
      highRisk,
      pilot: id === 'E01' || id === 'E02',
      eEscortNo: id === 'E01' || id === 'E02' ? `电押备 2026-0${i + 1}（模拟）` : '',
      pendingReview: [],
    };
  });
}

function tankKind(rng) {
  return rng.weighted([
    ['light', 35],
    ['fuel', 20],
    ['lpg', 10],
    ['ammonia', 6],
    ['acid', 12],
    ['aromatic', 7],
    ['heated', 10],
  ]);
}

// The benchmark enterprise and the fixed demo actors start with a clean record.
function randomScore(rng, clean) {
  if (clean) return 0;
  return rng.weighted([
    [0, 62],
    [rng.int(1, 5), 23],
    [rng.int(6, 11), 12],
    [rng.int(12, 16), 3],
  ]);
}

function vehiclesAndTanks(rng, now, ents) {
  const vehicles = [],
    tanks = [];
  const owners = [];
  for (const e of ents) for (let k = 0; k < (ENTERPRISE_VEHICLES[e.id] || 0); k++) owners.push(e.id);
  const others = ents.filter(e => !ENTERPRISE_VEHICLES[e.id]);
  while (owners.length < LOCAL_VEHICLES) owners.push(others[(owners.length - 34) % others.length].id);
  owners.sort((a, b) => (a === 'E02' ? -1 : b === 'E02' ? 1 : 0));

  const total = LOCAL_VEHICLES + OUTSIDE_VEHICLES;
  for (let i = 0; i < total; i++) {
    const id = `V${String(i + 1).padStart(3, '0')}`;
    const local = i < LOCAL_VEHICLES;
    const fixed = i < 8;
    const prefix = local ? '示C' : rng.pick(OUTSIDE_PREFIXES);
    const n = local ? 101 + i : 3001 + i;
    const kind = fixed ? 'light' : tankKind(rng);
    const tankId = `T${String(i + 1).padStart(3, '0')}`;
    tanks.push({
      id: tankId,
      no: `GT-${String(20000 + i * 13).padStart(5, '0')}`,
      vehicleId: id,
      kind,
      media: [...TANK_KINDS[kind].media],
      inspection: {expires: expiry(rng, now, fixed)},
    });
    const score = randomScore(rng, fixed || owners[i] === BENCHMARK);
    vehicles.push({
      id,
      plate: plate(prefix, n),
      trailerPlate: trailerPlate(prefix, n),
      local,
      enterpriseId: local ? owners[i] : null,
      extEnterprise: local ? '' : `${prefix.startsWith('示') ? '区内' : '区外'}某危运企业（部级下发）`,
      licenses: {
        driving: {expires: expiry(rng, now, fixed)},
        transport: {no: `${990300000 + i}`, expires: expiry(rng, now, fixed)},
      },
      tankId,
      terminal: {online: true},
      video: {online: true},
      activeSafety: {aeb: fixed || rng.chance(0.97), dsm: true, surround: fixed || rng.chance(0.97)},
      score,
      code: codeForScore(score, 'vehicle'),
      state: '停车',
      routeId: null,
      progress: 0,
      speed: 0,
    });
  }
  return {vehicles, tanks};
}

function people(rng, now, ents, vehicles) {
  const list = [];
  let s = 0;
  const name = () => personName(SURNAMES[s % SURNAMES.length], GIVEN[(s++ * 7 + 3) % GIVEN.length]);
  const fixedDrivers = [
    {name: '马某军', score: 0},
    {name: '杨某斌', score: 8},
    {name: '李某涛', score: 0},
    {name: '丁某平', score: 0},
    {name: '海某峰', score: 2},
  ];
  const vehicleOwners = vehicles.map(v => v.enterpriseId);
  for (let i = 0; i < 260; i++) {
    const fixed = fixedDrivers[i];
    const enterpriseId = i < 5 ? 'E02' : i < 200 ? vehicleOwners[i % 160] : null;
    const score = fixed ? fixed.score : randomScore(rng, enterpriseId === BENCHMARK);
    list.push({
      id: `D${String(i + 1).padStart(3, '0')}`,
      role: '驾驶员',
      name: fixed ? fixed.name : name(),
      enterpriseId,
      extEnterprise: enterpriseId ? '' : '区外某危运企业（部级下发）',
      cert: {no: `从业资格 9903${String(100000 + i * 37)}`, expires: expiry(rng, now, i < 5)},
      trainingHours:
        i < 5
          ? 32
          : rng.weighted([
              [rng.int(24, 40), 96],
              [rng.int(12, 22), 4],
            ]),
      score,
      code: codeForScore(score, 'driver'),
      status: codeForScore(score, 'driver') === '红' ? '停止上岗' : '正常上岗',
      continuousDrivingMin: i < 5 ? 0 : rng.int(0, 230),
      phone: `139****${String(1000 + i).slice(-4)}`,
      idCard: `9903**********${String(1000 + i).slice(-4)}`,
      training: null,
    });
  }
  for (let i = 0; i < 120; i++) {
    const score = rng.weighted([
      [0, 75],
      [rng.int(1, 5), 15],
      [rng.int(6, 11), 10],
    ]);
    list.push({
      id: `S${String(i + 1).padStart(3, '0')}`,
      role: '押运员',
      name: name(),
      enterpriseId: i < 4 ? 'E02' : vehicleOwners[(i * 3) % 160],
      cert: {no: `押运资格 9903${String(200000 + i * 41)}`, expires: expiry(rng, now, i < 4)},
      trainingHours: rng.int(24, 40),
      score,
      code: codeForScore(score, 'driver'),
      status: '正常上岗',
      phone: `138****${String(2000 + i).slice(-4)}`,
      idCard: `9903**********${String(2000 + i).slice(-4)}`,
    });
  }
  LOADERS.forEach((loader, li) => {
    for (let k = 0; k < 3; k++) {
      list.push({
        id: `M${li * 3 + k + 1}`,
        role: '装卸管理员',
        name: name(),
        enterpriseId: null,
        loaderId: loader.id,
        cert: {no: `装卸管理 9903${300000 + li * 10 + k}`, expires: expiry(rng, now, true)},
        trainingHours: 30,
        score: 0,
        code: '绿',
        status: '正常上岗',
        phone: '137****0000',
        idCard: '9903**********0000',
      });
    }
  });
  return list;
}

export function createMaster(rng, now) {
  const ents = enterprises(rng, now);
  const {vehicles, tanks} = vehiclesAndTanks(rng, now, ents);
  // Spare tank used by scenario C ("tank swapped after issuance"): fuel only.
  tanks.push({
    id: 'T900',
    no: 'GT-29001',
    vehicleId: null,
    kind: 'fuel',
    media: [...TANK_KINDS.fuel.media],
    inspection: {expires: addDays(now, 300).slice(0, 10)},
  });
  return {enterprises: ents, vehicles, tanks, people: people(rng, now, ents, vehicles), districts: DISTRICTS};
}
