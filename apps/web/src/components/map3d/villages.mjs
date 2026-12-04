// 乡镇 seats as small villages (schematic): the places are the invented
// township seats of scripts/fake-terrain.mjs; the village itself — an
// irregular patch of about 1 km² with low houses in rows, a little taller at
// the centre — is generated. Pure functions.
import {TOWNSHIP_PLACES} from '../../domain/townships.mjs';
import {metresAtReal, metresToWorld, realToWorld, worldToReal} from './coords.mjs';
import {inRiver} from './tint.js';

const KM = {lon: 88.4, lat: 110.6};
const RADIUS_KM = 0.55;
// A house row and its spacing (world units): about 80 × 35 m.
const HOUSE = {w: 0.32, d: 0.14, dx: 0.42, dz: 0.3};

const hash = (x, y) => {
  const s = Math.sin(x * 91.7 + y * 37.3) * 43758.5453;
  return s - Math.floor(s);
};

// Radius of the village edge in a direction (0..1 of 2π): jagged, never round.
const edge = (seed, t) =>
  RADIUS_KM * (0.75 + 0.35 * hash(seed, Math.floor(t * 9)) + 0.1 * Math.sin(t * Math.PI * 6 + seed));

// The village outline as a lon/lat ring, for the baked ground.
export function villageRing({at: [lon, lat]}, n = 18) {
  const seed = lon * 7 + lat;
  return Array.from({length: n}, (_, i) => {
    const t = i / n,
      r = edge(seed, t);
    return [lon + (r * Math.cos(t * 2 * Math.PI)) / KM.lon, lat + (r * Math.sin(t * 2 * Math.PI)) / KM.lat];
  });
}

export const VILLAGE_RINGS = TOWNSHIP_PLACES.map(t => villageRing(t));

function villageHouses({at: [lon, lat]}) {
  const seed = lon * 7 + lat;
  const [cx, , cz] = realToWorld([lon, lat]);
  const out = [];
  const reach = (RADIUS_KM * 1.2 * KM.lat) / KM.lat / 0.25;
  for (let z = cz - reach; z <= cz + reach; z += HOUSE.dz)
    for (let x = cx - reach; x <= cx + reach; x += HOUSE.dx) {
      const [hl, ht] = worldToReal(x, z);
      const dx = (hl - lon) * KM.lon,
        dy = (ht - lat) * KM.lat;
      const t = (Math.atan2(dy, dx) / (2 * Math.PI) + 1) % 1;
      const fall = Math.hypot(dx, dy) / edge(seed, t);
      if (fall > 0.95 || hash(x * 1.3, z * 2.1) < 0.18 + fall * 0.25) continue;
      if (inRiver(hl, ht)) continue;
      const floors = fall < 0.3 && hash(x, z) > 0.6 ? 4 + Math.floor(hash(z, x) * 2) : 2 + Math.floor(hash(x, z) * 2);
      out.push({x, z, w: HOUSE.w, d: HOUSE.d, floors, y: metresToWorld(metresAtReal(hl, ht))});
    }
  return out;
}

export const villageLayout = () => TOWNSHIP_PLACES.flatMap(villageHouses);
