// Where the towns are built up, and the buildings in them (schematic). The
// built-up outlines and street blocks are invented (scripts/fake-terrain.mjs);
// the buildings inside are generated: slab housing in rows, taller towards the
// town centre, a few towers downtown.
// Pure functions: the terrain is read through coords.mjs.
import URBAN from '../../assets/terrain/urban-areas.json' with {type: 'json'};
import {KM_PER_UNIT, metresAtReal, metresToWorld, realToWorld, worldToReal} from './coords.mjs';
import {inRiver} from './tint.js';
import {villageLayout} from './villages.mjs';

export const URBAN_TOWNS = URBAN.towns;
// Generated blocks where the map is too coarse to show streets (world units).
const GRID = {w: 4.2, d: 3.2, street: 0.7};
// A slab: footprint and spacing of the rows (east–west), world units — about
// 140 × 45 m on the ground, so real-size blocks hold several rows.
const SLAB = {w: 0.56, d: 0.18, dx: 0.78, dz: 0.44, margin: 0.08};
const TOWER = {size: 0.3, apart: 0.36};

const hash = (x, y) => {
  const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

const toXZ = ring =>
  ring.map(p => {
    const [x, , z] = realToWorld(p);
    return [x, z];
  });

export function inside([x, z], poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i],
      [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) hit = !hit;
  }
  return hit;
}

export const groundAt = (x, z) => metresToWorld(metresAtReal(...worldToReal(x, z)));

function bounds(poly) {
  const xs = poly.map(p => p[0]),
    zs = poly.map(p => p[1]);
  return {x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs)};
}

// Rectangular blocks on a street grid, kept where they fall inside the town.
function gridBlocks(parts) {
  const out = [];
  const sx = GRID.w + GRID.street,
    sz = GRID.d + GRID.street;
  for (const part of parts) {
    const b = bounds(part);
    for (let x = b.x0 + sx / 2; x < b.x1; x += sx)
      for (let z = b.z0 + sz / 2; z < b.z1; z += sz) {
        if (!inside([x, z], part)) continue;
        const [w, d] = [GRID.w / 2, GRID.d / 2];
        out.push([
          [x - w, z - d],
          [x + w, z - d],
          [x + w, z + d],
          [x - w, z + d],
        ]);
      }
  }
  return out;
}

// Storeys by distance from the centre (0 centre … 1 edge of town).
function storeys(fall, seed) {
  if (fall < 0.45) return 9 + Math.floor(hash(seed, 2) * 6);
  if (fall < 0.75) return 5 + Math.floor(hash(seed, 3) * 3);
  return 2 + Math.floor(hash(seed, 4) * 2);
}

const fits = (poly, x, z, w, d) =>
  [
    [x - w, z - d],
    [x + w, z - d],
    [x + w, z + d],
    [x - w, z + d],
  ].every(p => inside(p, poly));

// Rows of slabs filling one block; a pair of towers on some downtown blocks.
function fillBlock(poly, town, out) {
  const b = bounds(poly);
  const [cx, cz] = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2];
  const fall = Math.min(1, Math.hypot(cx - town.cx, cz - town.cz) / town.r);
  const seed = hash(cx, cz) * 1000;
  if (fall < 0.25 && hash(seed, 1) > 0.6) {
    for (const dx of [-TOWER.apart, TOWER.apart]) {
      const floors = 18 + Math.floor(hash(seed, dx) * 10);
      const s = TOWER.size;
      if (fits(poly, cx + dx, cz, s, s)) out.push({x: cx + dx, z: cz, w: s, d: s, floors});
    }
  }
  const floors = storeys(fall, seed);
  const hw = SLAB.w / 2 + SLAB.margin,
    hd = SLAB.d / 2 + SLAB.margin;
  for (let z = b.z0 + hd; z <= b.z1 - hd; z += SLAB.dz)
    for (let x = b.x0 + hw; x <= b.x1 - hw; x += SLAB.dx) {
      if (hash(x * 3.1, z * 1.7) < fall * 0.3 + town.gap) continue; // gaps towards the edge
      if (fits(poly, x, z, hw, hd)) out.push({x, z, w: SLAB.w, d: SLAB.d, floors});
    }
}

function town(t) {
  const parts = t.parts.map(toXZ);
  const all = parts.flat();
  const cx = all.reduce((s, p) => s + p[0], 0) / all.length,
    cz = all.reduce((s, p) => s + p[1], 0) / all.length;
  // Radius of a circle with the town's area, in world units.
  const r = Math.sqrt(t.km2 / Math.PI) / KM_PER_UNIT;
  const traced = t.blocks.map(toXZ);
  const blocks = traced.length >= 8 ? traced : gridBlocks(parts);
  return {name: t.name, outside: t.outside, parts, blocks, cx, cz, r, gap: t.outside ? 0.25 : 0};
}

export function urbanLayout() {
  const towns = URBAN_TOWNS.map(town);
  const buildings = [];
  for (const t of towns)
    for (const block of t.blocks) {
      const before = buildings.length;
      fillBlock(block, t, buildings);
      for (const b of buildings.slice(before)) {
        const [lon, lat] = worldToReal(b.x, b.z);
        b.y = inRiver(lon, lat) ? null : groundAt(b.x, b.z);
      }
    }
  // 乡镇 seats as small villages (villages.mjs).
  return {towns, buildings: [...buildings.filter(b => b.y !== null), ...villageLayout()]};
}
