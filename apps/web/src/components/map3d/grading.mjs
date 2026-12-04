// Shaping of the synthetic terrain where the schematic scene needs it:
// - park sites are levelled (a flat pad at the site's mean height, blended into
//   the land round it), so plants neither float nor sink into the slope;
// - towards the edge of the data the relief sinks to the horizon, so far
//   mountains outside the region melt into the haze instead of standing as spikes.
// Pure functions, applied by coords.mjs to every height it hands out.
import {PARK_FOOTPRINTS} from './park-footprints.mjs';

const KM = {lon: 88.4, lat: 110.6};
const UNIT_KM = 0.25;
const BLEND = 1.5; // world units of slope round a levelled pad
const EDGE = {band: 0.15, metres: 975}; // outer share of the data box; height at the very edge

const smooth = t => t * t * (3 - 2 * t);

// 1 on the pad, 0 beyond its blend band.
function padWeight(pad, lon, lat) {
  const dx = (Math.abs(lon - pad.lon) * KM.lon) / UNIT_KM - pad.half.x;
  const dz = (Math.abs(lat - pad.lat) * KM.lat) / UNIT_KM - pad.half.z;
  const out = Math.max(dx, dz, 0);
  return out >= BLEND ? 0 : smooth(1 - out / BLEND);
}

// Mean height of each pad, measured once on the ungraded terrain.
function padHeights(raw) {
  return PARK_FOOTPRINTS.map(p => {
    let sum = 0,
      n = 0;
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        sum += raw(
          p.lon + (i / 4) * ((p.half.x * UNIT_KM) / KM.lon),
          p.lat + (j / 4) * ((p.half.z * UNIT_KM) / KM.lat),
        );
        n++;
      }
    return {...p, m: sum / n};
  });
}

function edgeWeight(bbox, lon, lat) {
  const fx = Math.min(lon - bbox.west, bbox.east - lon) / (bbox.east - bbox.west);
  const fy = Math.min(lat - bbox.south, bbox.north - lat) / (bbox.north - bbox.south);
  return smooth(1 - Math.min(1, Math.max(0, Math.min(fx, fy) / EDGE.band)));
}

// A grader for one terrain: raw(lon, lat) gives the ungraded metres.
export function grader(bbox, raw) {
  const pads = padHeights(raw);
  return (lon, lat, m) => {
    let out = m;
    for (const pad of pads) {
      const w = padWeight(pad, lon, lat);
      if (w) out = out * (1 - w) + pad.m * w;
    }
    const e = edgeWeight(bbox, lon, lat);
    return e ? out * (1 - e) + EDGE.metres * e : out;
  };
}

// Is a grid place on a park site (roads and rails are not drawn there)?
export const onParkSite = (lon, lat) => PARK_FOOTPRINTS.some(p => padWeight(p, lon, lat) >= 0.999);
