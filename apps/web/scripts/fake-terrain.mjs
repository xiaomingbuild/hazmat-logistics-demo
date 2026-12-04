// One-time, developer-run: generates the FICTIONAL geography of the demo region
// — nothing here is traced from or derived from a real place.
//
//   node scripts/fake-terrain.mjs && node scripts/route-roads.mjs && npm run bake
//
// Writes into src/assets/terrain, in the synthetic grid frame of
// src/domain/projection.mjs ("lon / lat" are invented grid degrees, origin 0,0):
//   region-dem.png / region-dem-core.png / region-dem.json  height maps (terrarium PNG)
//   districts.json        five invented districts (GeoJSON MultiPolygon)
//   townships.json        invented township seats
//   urban-areas.json      invented built-up areas and street blocks
//   roads-traced.json     invented road network
//   rail-traced.json      invented railway lines
//   river-traced.json     one invented river (镜澜河) with its half-width
// Everything comes from smooth value noise and a fixed seed, laid out around
// the demo's place markers (PLACES / PARKS), so the result is reproducible.
import {writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {PNG} from 'pngjs';
import {EMERGENCY_RESOURCES, PLACES} from '../src/domain/geo.mjs';
import {PARKS} from '../src/domain/geo-landmarks.mjs';
import {KM_PER_UNIT, MAP_SIZE, project, unproject} from '../src/domain/projection.mjs';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'terrain');
const SOURCE = '程序生成的虚构数据（scripts/fake-terrain.mjs），不对应任何真实地点';
const write = (name, data) => writeFileSync(join(DIR, name), `${JSON.stringify(data)}\n`);

// ---------- helpers ----------
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(20261204);
const hash = (x, y, s = 0) => {
  const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return v - Math.floor(v);
};
const fade = t => t * t * (3 - 2 * t);
function noise(x, y, s = 0) {
  const xi = Math.floor(x),
    yi = Math.floor(y);
  const u = fade(x - xi),
    v = fade(y - yi);
  const a = hash(xi, yi, s),
    b = hash(xi + 1, yi, s),
    c = hash(xi, yi + 1, s),
    d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s = 0, oct = 5) {
  let sum = 0,
    amp = 0.5,
    f = 1,
    norm = 0;
  for (let i = 0; i < oct; i++) {
    sum += amp * noise(x * f, y * f, s + i * 13);
    norm += amp;
    amp *= 0.5;
    f *= 2.03;
  }
  return sum / norm;
}
const smoothstep = (a, b, x) => fade(Math.min(1, Math.max(0, (x - a) / (b - a))));
const r5 = v => Math.round(v * 1e5) / 1e5;
const toGrid = p => unproject(p).map(r5);
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function segDist(p, a, b) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
const lineDist = (p, line) => Math.min(...line.slice(1).map((q, i) => segDist(p, line[i], q)));

// Catmull-Rom through control points, with a small noise wobble across.
function curve(ctrl, step = 6, wobble = 0, seed = 0) {
  const out = [];
  for (let i = 0; i < ctrl.length - 1; i++) {
    const p0 = ctrl[Math.max(0, i - 1)],
      p1 = ctrl[i],
      p2 = ctrl[i + 1],
      p3 = ctrl[Math.min(ctrl.length - 1, i + 2)];
    const n = Math.max(2, Math.ceil(dist(p1, p2) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n,
        t2 = t * t,
        t3 = t2 * t;
      const f = j =>
        0.5 *
        (2 * p1[j] +
          (-p0[j] + p2[j]) * t +
          (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 +
          (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
      out.push([f(0), f(1)]);
    }
  }
  out.push([...ctrl.at(-1)]);
  if (!wobble) return out;
  return out.map((p, i) => {
    if (i === 0 || i === out.length - 1) return p;
    const a = out[i - 1],
      b = out[i + 1];
    const len = dist(a, b) || 1;
    const w = (noise(i * 0.15, seed) - 0.5) * 2 * wobble;
    return [p[0] + ((a[1] - b[1]) / len) * w, p[1] + ((b[0] - a[0]) / len) * w];
  });
}

// ---------- anchors (canvas units) ----------
const P = Object.fromEntries(Object.entries(PLACES).map(([k, v]) => [k, [v.x, v.y]]));
const parkAt = Object.fromEntries(PARKS.map(p => [p.id, [p.x, p.y]]));

// ---------- river ----------
const RIVER_NAME = '镜澜河';
const RIVER = curve(
  [
    [1010, 470],
    [905, 432],
    [805, 365],
    [722, 334],
    [640, 322],
    [565, 300],
    [505, 245],
    [474, 152],
    [452, 62],
    [440, -25],
  ],
  5,
  3,
  7,
);
const riverHalf = RIVER.map((_, i) => r5(0.24 + 0.16 * noise(i * 0.06, 3)));
const riverKm = p => lineDist(p, RIVER) * KM_PER_UNIT;
for (const [k, p] of Object.entries(P)) if (lineDist(p, RIVER) < 40) throw new Error(`river too close to ${k}`);
write('river-traced.json', {source: SOURCE, name: RIVER_NAME, lines: [RIVER.map(toGrid)], halfWidthKm: [riverHalf]});

// ---------- height ----------
const MOUNTAIN = {x: 360, y: 668, r: 58, m: 950};
const FLAT = [...Object.values(P), ...Object.values(parkAt)];
// Distance to the river on a coarse canvas grid (fast lookups for the DEM).
const RG = 4;
const rgW = Math.ceil(1100 / RG),
  rgH = Math.ceil(1150 / RG);
const riverGrid = new Float32Array(rgW * rgH);
for (let j = 0; j < rgH; j++)
  for (let i = 0; i < rgW; i++) riverGrid[j * rgW + i] = riverKm([i * RG - 50, j * RG - 60]);
function riverKmFast(x, y) {
  const fx = Math.min(rgW - 1.001, Math.max(0, (x + 50) / RG)),
    fy = Math.min(rgH - 1.001, Math.max(0, (y + 60) / RG));
  const i = Math.floor(fx),
    j = Math.floor(fy),
    u = fx - i,
    v = fy - j;
  const at = (a, b) => riverGrid[b * rgW + a];
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
}
function metres(x, y) {
  const d = riverKmFast(x, y);
  let m = 1116 + 3 * Math.min(d, 14) + Math.max(0, d - 14) * 7;
  const near = Math.min(...FLAT.map(p => Math.hypot(x - p[0], y - p[1])));
  const calm = 1 - Math.exp(-((near / 32) ** 2));
  const hills = (fbm(x / 85, y / 85, 1) - 0.4) * 2 * 260 * smoothstep(5, 28, d) * calm;
  const fine = (fbm(x / 22, y / 22, 5, 3) - 0.5) * 40 * smoothstep(3, 12, d);
  const west = 240 * smoothstep(330, 60, x) * smoothstep(3, 20, d);
  const south = 180 * smoothstep(760, 1040, y);
  const md = Math.hypot(x - MOUNTAIN.x, y - MOUNTAIN.y);
  const ridge = 0.75 + 0.5 * fbm(x / 30, y / 30, 9, 4);
  const mountain = MOUNTAIN.m * Math.exp(-((md / MOUNTAIN.r) ** 2) / 2) * ridge;
  const channel = -6 * Math.exp(-((d / 0.5) ** 2));
  const h = m + hills + fine + west + south + mountain + channel;
  // Keep within the layer tints (1100…2600 m).
  return Math.max(1108, h > 2300 ? 2300 + (h - 2300) * 0.4 : h);
}

function dem(bbox, width, height) {
  const out = new Float32Array(width * height);
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const lon = bbox.west + (i * (bbox.east - bbox.west)) / (width - 1);
      const lat = bbox.north - (j * (bbox.north - bbox.south)) / (height - 1);
      out[j * width + i] = metres(...project([lon, lat]));
    }
  return out;
}
function writePng(name, heights, width, height) {
  const png = new PNG({width, height});
  for (let k = 0; k < heights.length; k++) {
    const v = Math.round(heights[k]) + 32768;
    png.data[k * 4] = v >> 8;
    png.data[k * 4 + 1] = v & 255;
    png.data[k * 4 + 2] = 0;
    png.data[k * 4 + 3] = 255;
  }
  writeFileSync(join(DIR, name), PNG.sync.write(png));
}
const OUTER = {bbox: {west: -0.1, east: 2.6, south: -0.15, north: 1.95}, width: 270, height: 235};
const CORE = {bbox: {west: 1.05, east: 1.85, south: 0.9, north: 1.65}, width: 300, height: 350};
const outer = dem(OUTER.bbox, OUTER.width, OUTER.height);
const core = dem(CORE.bbox, CORE.width, CORE.height);
writePng('region-dem.png', outer, OUTER.width, OUTER.height);
writePng('region-dem-core.png', core, CORE.width, CORE.height);
// The peak: highest sample near the mountain centre.
let peak = {m: 0};
for (let dy = -40; dy <= 40; dy += 2)
  for (let dx = -40; dx <= 40; dx += 2) {
    const p = [MOUNTAIN.x + dx, MOUNTAIN.y + dy];
    const m = metres(...p);
    if (m > peak.m) peak = {m, p};
  }
const [plon, plat] = toGrid(peak.p);
write('region-dem.json', {
  bbox: OUTER.bbox,
  width: OUTER.width,
  height: OUTER.height,
  minM: Math.round(Math.min(...outer)),
  maxM: Math.round(Math.max(...outer)),
  core: {bbox: CORE.bbox, width: CORE.width, height: CORE.height},
  source: SOURCE,
  control: Object.values(PLACES).map(p => ({name: p.name, lon: toGrid([p.x, p.y])[0], lat: toGrid([p.x, p.y])[1]})),
  peaks: [{name: '望云山', lon: plon, lat: plat, m: Math.round(peak.m)}],
});

// ---------- districts ----------
const NAMES = ['中心区', '南区', '西区', '新区', '东区']; // same order as before: 5 features
const SEEDS = {
  中心区: [P.city, parkAt.northpark, [628, 300], [600, 200], [560, 120]],
  东区: [P.east, parkAt.eastpark, [840, 200], [800, 110], [900, 300], [740, 120]],
  新区: [P.newd, P.park, parkAt.newpark, [488, 543], [594, 433], [725, 553], [650, 470], [860, 480], [520, 380]],
  西区: [P.west, parkAt.westpark, [155, 362], [250, 200], [270, 480], [130, 560], [380, 300], [420, 160]],
  南区: [P.south, parkAt.southpark, [600, 860], [800, 900], [420, 760], [300, 680], [700, 680]],
};
const CELL = 3;
const NX = Math.ceil(MAP_SIZE.width / CELL),
  NY = Math.ceil(MAP_SIZE.height / CELL);
const CENTRE = [500, 522],
  RAD = [432, 438];
function insideRegion(x, y) {
  const a = Math.atan2(y - CENTRE[1], x - CENTRE[0]);
  const k = 1 + 0.17 * (fbm(Math.cos(a) * 2.2 + 5, Math.sin(a) * 2.2 + 5, 21, 4) - 0.5) * 2;
  const dx = Math.abs(x - CENTRE[0]) / (RAD[0] * k),
    dy = Math.abs(y - CENTRE[1]) / (RAD[1] * k);
  return dx ** 2.2 + dy ** 2.2 < 1;
}
const label = new Uint8Array(NX * NY);
for (let j = 0; j < NY; j++)
  for (let i = 0; i < NX; i++) {
    const x = (i + 0.5) * CELL,
      y = (j + 0.5) * CELL;
    if (!insideRegion(x, y)) continue;
    const wx = x + (fbm(x / 70, y / 70, 31, 4) - 0.5) * 36,
      wy = y + (fbm(x / 70, y / 70, 47, 4) - 0.5) * 36;
    let best = 0,
      bd = Infinity;
    NAMES.forEach((n, li) => {
      for (const s of SEEDS[n]) {
        const d = Math.hypot(wx - s[0], wy - s[1]);
        if (d < bd) ((bd = d), (best = li + 1));
      }
    });
    label[j * NX + i] = best;
  }
const at = (i, j) => (i < 0 || j < 0 || i >= NX || j >= NY ? 0 : label[j * NX + i]);
// Keep one 4-connected piece per label; give stray pieces to their neighbours.
function cleanup() {
  const comp = new Int32Array(NX * NY).fill(-1);
  const pieces = [];
  for (let k = 0; k < NX * NY; k++) {
    if (comp[k] >= 0) continue;
    const L = label[k],
      cells = [k];
    comp[k] = pieces.length;
    for (let q = 0; q < cells.length; q++) {
      const c = cells[q],
        i = c % NX,
        j = (c / NX) | 0;
      for (const [a, b] of [
        [i + 1, j],
        [i - 1, j],
        [i, j + 1],
        [i, j - 1],
      ]) {
        if (a < 0 || b < 0 || a >= NX || b >= NY) continue;
        const n = b * NX + a;
        if (comp[n] < 0 && label[n] === L) ((comp[n] = pieces.length), cells.push(n));
      }
    }
    pieces.push({L, cells});
  }
  const biggest = {};
  for (const p of pieces) if (!biggest[p.L] || p.cells.length > biggest[p.L].cells.length) biggest[p.L] = p;
  let changed = 0;
  for (const p of pieces) {
    if (biggest[p.L] === p) continue;
    const votes = {};
    for (const c of p.cells) {
      const i = c % NX,
        j = (c / NX) | 0;
      for (const n of [at(i + 1, j), at(i - 1, j), at(i, j + 1), at(i, j - 1)])
        if (n !== p.L) votes[n] = (votes[n] || 0) + 1;
    }
    const to = Number(Object.entries(votes).sort((a, b) => b[1] - a[1])[0][0]);
    for (const c of p.cells) label[c] = to;
    changed++;
  }
  // No diagonal-only touches (keeps every boundary vertex unambiguous).
  for (let j = 0; j + 1 < NY; j++)
    for (let i = 0; i + 1 < NX; i++) {
      const a = at(i, j),
        b = at(i + 1, j),
        c = at(i, j + 1),
        d = at(i + 1, j + 1);
      if (a === d && b !== a && c !== a) ((label[j * NX + i + 1] = a), changed++);
      else if (b === c && a !== b && d !== b) ((label[j * NX + i] = b), changed++);
    }
  return changed;
}
for (let n = 0; n < 20 && cleanup(); n++);

// Directed boundary edges (inside on the left), chained into rings per label.
const VW = NX + 1;
const vid = (i, j) => j * VW + i;
const nbrs = new Map(); // undirected boundary graph
const link = (a, b) => {
  if (!nbrs.has(a)) nbrs.set(a, new Set());
  if (!nbrs.has(b)) nbrs.set(b, new Set());
  nbrs.get(a).add(b);
  nbrs.get(b).add(a);
};
const next = NAMES.map(() => new Map());
for (let j = 0; j < NY; j++)
  for (let i = 0; i < NX; i++) {
    const L = at(i, j);
    if (!L) continue;
    const m = next[L - 1];
    // y grows downwards: walk each cell side so the cell is on the same side.
    if (at(i, j - 1) !== L) (m.set(vid(i, j), vid(i + 1, j)), link(vid(i, j), vid(i + 1, j)));
    if (at(i + 1, j) !== L) (m.set(vid(i + 1, j), vid(i + 1, j + 1)), link(vid(i + 1, j), vid(i + 1, j + 1)));
    if (at(i, j + 1) !== L) (m.set(vid(i + 1, j + 1), vid(i, j + 1)), link(vid(i + 1, j + 1), vid(i, j + 1)));
    if (at(i - 1, j) !== L) (m.set(vid(i, j + 1), vid(i, j)), link(vid(i, j + 1), vid(i, j)));
  }
const rings = next.map((m, li) => {
  const seen = new Set(),
    loops = [];
  for (const start of m.keys()) {
    if (seen.has(start)) continue;
    const loop = [];
    for (let v = start; !seen.has(v); v = m.get(v)) (seen.add(v), loop.push(v));
    loops.push(loop);
  }
  if (loops.length !== 1) throw new Error(`${NAMES[li]}: ${loops.length} rings`);
  return loops[0];
});
// Smooth the shared boundary graph (junctions fixed), then drop near-straight
// vertices; both are per vertex, so neighbouring districts keep identical edges.
const pos = new Map([...nbrs.keys()].map(v => [v, [(v % VW) * CELL, Math.floor(v / VW) * CELL]]));
for (let it = 0; it < 14; it++) {
  const upd = new Map();
  for (const [v, ns] of nbrs) {
    if (ns.size !== 2) continue;
    const [a, b] = [...ns].map(n => pos.get(n));
    const p = pos.get(v);
    upd.set(v, [p[0] * 0.5 + (a[0] + b[0]) * 0.25, p[1] * 0.5 + (a[1] + b[1]) * 0.25]);
  }
  for (const [v, p] of upd) pos.set(v, p);
}
const removed = new Set();
const live = new Map([...nbrs].map(([v, s]) => [v, new Set(s)]));
for (const v of [...live.keys()].sort((a, b) => a - b)) {
  const ns = live.get(v);
  if (ns.size !== 2) continue;
  const [a, b] = [...ns];
  if (segDist(pos.get(v), pos.get(a), pos.get(b)) > 0.18 || dist(pos.get(a), pos.get(b)) > 18) continue;
  removed.add(v);
  (live.get(a).delete(v), live.get(a).add(b));
  (live.get(b).delete(v), live.get(b).add(a));
  live.delete(v);
}
const features = rings.map((loop, li) => {
  const ring = loop.filter(v => !removed.has(v)).map(v => toGrid(pos.get(v)));
  ring.push([...ring[0]]);
  return {
    type: 'Feature',
    properties: {name: NAMES[li], gb: `99030${li + 1}`},
    geometry: {type: 'MultiPolygon', coordinates: [[ring]]},
  };
});
write('districts.json', {type: 'FeatureCollection', note: SOURCE, features});
// Every marker must sit in its own district.
const labelAt = ([x, y]) => NAMES[at(Math.floor(x / CELL), Math.floor(y / CELL)) - 1];
for (const [n, seeds] of Object.entries(SEEDS))
  for (const s of seeds.slice(0, 2)) if (labelAt(s) !== n) throw new Error(`${s} should be in ${n}, is ${labelAt(s)}`);
for (const p of PARKS)
  if (labelAt([p.x, p.y]) !== (p.county || '新区')) throw new Error(`${p.id} in ${labelAt([p.x, p.y])}`);
for (const r of EMERGENCY_RESOURCES) if (!labelAt([r.x, r.y])) throw new Error(`${r.id} outside the region`);

// ---------- towns ----------
const TOWNS = [
  {name: '示例市区', county: '中心区', at: P.city, km2: 33.8, blocks: true},
  {name: '东区城区', county: '东区', at: P.east, km2: 18.5, blocks: true},
  {name: '新区城区', county: '新区', at: P.newd, km2: 7.2},
  {name: '西区城区', county: '西区', at: P.west, km2: 10.4, blocks: true},
  {name: '南区城区', county: '南区', at: P.south, km2: 5.6},
  {name: '北部邻市城区', county: '区外（虚构邻市）', at: [585, 42], km2: 12.5, outside: true},
];
function blob(c, r, seed, n = 36) {
  return Array.from({length: n}, (_, k) => {
    const a = (k / n) * Math.PI * 2;
    const rr = r * (0.78 + 0.42 * fbm(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6 + seed, seed, 3));
    return [c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr * 0.9];
  });
}
const insidePoly = ([x, y], poly) => {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i],
      [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};
function streetBlocks(part, c, seed) {
  const ang = ((hash(seed, 1) - 0.5) * 40 * Math.PI) / 180;
  const [cs, sn] = [Math.cos(ang), Math.sin(ang)];
  const BW = 2.5,
    BD = 1.9,
    ST = 0.45;
  const out = [];
  for (let u = -30; u <= 30; u += BW + ST)
    for (let v = -30; v <= 30; v += BD + ST) {
      const jx = (hash(u, v, seed) - 0.5) * 0.4;
      const corners = [
        [u + jx, v],
        [u + BW, v],
        [u + BW, v + BD],
        [u + jx, v + BD],
      ].map(([a, b]) => [c[0] + a * cs - b * sn, c[1] + a * sn + b * cs]);
      if (corners.every(p => insidePoly(p, part))) out.push(corners);
    }
  return out;
}
const towns = TOWNS.map((t, k) => {
  const r = Math.sqrt(t.km2 / Math.PI) / KM_PER_UNIT;
  const part = blob(t.at, r, k * 3 + 1);
  return {
    name: t.name,
    county: t.county,
    outside: Boolean(t.outside),
    source: SOURCE,
    km2: t.km2,
    parts: [part.map(toGrid)],
    blocks: t.blocks ? streetBlocks(part, t.at, k + 2).map(b => b.map(toGrid)) : [],
  };
});
write('urban-areas.json', {note: SOURCE, towns});

// ---------- roads ----------
const J = {park: [548, 495], west: [648, 250], bypass: [750, 252]};
const EXPRESSWAY = [
  [
    [588, -12],
    [596, 60],
    [615, 140],
    [640, 192],
    J.west,
    [622, 340],
    [576, 430],
    J.park,
    [610, 535],
    [680, 545],
    [738, 535],
    [780, 620],
    [805, 740],
    [830, 870],
    [842, 1052],
  ],
  [[-12, 196], [90, 238], [175, 296], [300, 300], [420, 282], [540, 262], J.west],
];
const NATIONAL = [
  [J.park, [600, 420], [640, 340], [668, 262], P.city, P.east, [820, 190], [905, 168], [1012, 150]],
  [P.city, [660, 140], [626, 70], [604, -12]],
  [P.west, [260, 282], [380, 252], [500, 250], [580, 256], J.west],
  [P.west, [200, 470], [262, 612], [380, 715], [520, 795], [650, 815], P.south, [905, 770], [1012, 790]],
];
const PROVINCIAL = [
  [J.west, [700, 256], J.bypass, [790, 236], [852, 212]],
  [J.bypass, [742, 226], P.east],
  [J.park, [444, 470], [370, 430], [300, 395], [230, 360], P.west, [90, 290], [-12, 250]],
  [P.east, [780, 120], [822, 40]],
  [
    [738, 535],
    [850, 482],
    [952, 420],
  ],
  [P.west, [120, 160], [100, 60]],
  [[805, 740], [700, 700], [560, 640], J.park],
  [
    [262, 612],
    [140, 700],
    [80, 820],
  ],
  [P.south, [900, 860], [960, 960]],
];
const lines = {expressway: [], national: [], provincial: [], network: []};
EXPRESSWAY.forEach((c, i) => lines.expressway.push(curve(c, 6, 1.5, 100 + i)));
NATIONAL.forEach((c, i) => lines.national.push(curve(c, 6, 2, 200 + i)));
PROVINCIAL.forEach((c, i) => lines.provincial.push(curve(c, 6, 2.5, 300 + i)));

// ---------- townships ----------
const COUNTS = {中心区: 9, 东区: 5, 新区: 3, 西区: 5, 南区: 8};
const avoid = [...FLAT, [585, 42]];
const townships = [];
for (const [county, n] of Object.entries(COUNTS)) {
  let made = 0,
    tries = 0;
  while (made < n && tries++ < 20000) {
    const p = [40 + rand() * 920, 50 + rand() * 940];
    if (labelAt(p) !== county) continue;
    const ok =
      [...avoid, ...townships.map(t => t.c)].every(q => dist(p, q) > 38) &&
      lineDist(p, RIVER) > 14 &&
      Math.hypot(p[0] - MOUNTAIN.x, p[1] - MOUNTAIN.y) > 60 &&
      [-6, 6].every(d => labelAt([p[0] + d * 2, p[1]]) === county && labelAt([p[0], p[1] + d * 2]) === county);
    if (!ok) continue;
    townships.push({county, c: p});
    made++;
  }
  if (made < n) throw new Error(`not enough township places in ${county}`);
}
// Each township gets a short lane to the nearest road point.
const allRoads = [...lines.expressway, ...lines.national, ...lines.provincial];
townships.forEach((t, i) => {
  let best = null;
  for (const l of allRoads)
    for (const q of l) {
      const d = dist(t.c, q);
      if (!best || d < best.d) best = {d, q};
    }
  if (best.d > 6 && best.d < 90) lines.provincial.push(curve([t.c, best.q], 5, 1.5, 400 + i));
});
write('townships.json', {note: SOURCE, townships: townships.map(t => ({county: t.county, at: toGrid(t.c)}))});
const asGrid = list => list.map(l => l.map(toGrid));
write('roads-traced.json', {
  source: SOURCE,
  roads: Object.fromEntries(Object.entries(lines).map(([k, v]) => [k, asGrid(v)])),
});

// ---------- railways ----------
const RAIL = [
  [
    [430, -20],
    [520, 112],
    [628, 172],
    [705, 248],
    [762, 330],
    [822, 480],
    [878, 700],
    [918, 1052],
  ],
  [
    [-12, 420],
    [200, 446],
    [400, 474],
    [520, 534],
    [650, 600],
    [800, 640],
    [1012, 662],
  ],
];
write('rail-traced.json', {source: SOURCE, rail: RAIL.map((c, i) => curve(c, 8, 1, 500 + i).map(toGrid))});

console.log('fake terrain written:', {
  minM: Math.round(Math.min(...outer)),
  maxM: Math.round(Math.max(...outer)),
  peak: Math.round(peak.m),
  districts: features.map(f => `${f.properties.name}:${f.geometry.coordinates[0][0].length}`).join(' '),
  townships: townships.length,
  towns: towns.map(t => `${t.name}:${t.blocks.length}`).join(' '),
});
