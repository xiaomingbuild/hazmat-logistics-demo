// Shared colouring of the terrain: layer tints by height (分层设色) and the
// distance to the (fictional) river, used by the outer and the core terrain.
// The river is one generated centreline with its width along it
// (scripts/fake-terrain.mjs).
import RIVER from '../../assets/terrain/river-traced.json' with {type: 'json'};

// Tint stops in metres, matching map3d-relief-0…6.
const RELIEF_M = [1100, 1200, 1350, 1500, 1750, 2100, 2600];
const KM = {lon: 88.4, lat: 110.6}; // km per grid degree (projection.mjs)

export function tint(stops, m, out) {
  let i = 0;
  while (i < RELIEF_M.length - 2 && m > RELIEF_M[i + 1]) i++;
  const t = Math.min(1, Math.max(0, (m - RELIEF_M[i]) / (RELIEF_M[i + 1] - RELIEF_M[i])));
  return out.copy(stops[i]).lerp(stops[i + 1], t);
}

// Distance in km from a grid place to the river centreline, and the
// river's half-width there (generated, varying along it).
export function riverReach(lon, lat) {
  let best = Infinity,
    half = 0;
  RIVER.lines.forEach((line, n) => {
    const widths = RIVER.halfWidthKm[n];
    for (let i = 1; i < line.length; i++) {
      const ax = line[i - 1][0] * KM.lon,
        ay = line[i - 1][1] * KM.lat;
      const dx = line[i][0] * KM.lon - ax,
        dy = line[i][1] * KM.lat - ay;
      const px = lon * KM.lon - ax,
        py = lat * KM.lat - ay;
      const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(px - t * dx, py - t * dy);
      if (d < best) {
        best = d;
        half = widths[i - 1] + (widths[i] - widths[i - 1]) * t;
      }
    }
  });
  return {km: best, half};
}

export const riverKm = (lon, lat) => riverReach(lon, lat).km;

// The river is drawn wider than measured so its changes in width read on the
// big screen; buildings keep clear of the drawn water plus a margin (km).
export const RIVER_DRAW_SCALE = 1.5;
export function inRiver(lon, lat, margin = 0.1) {
  const {km, half} = riverReach(lon, lat);
  return km < half * RIVER_DRAW_SCALE + margin;
}

export const RIVER_LINES = RIVER.lines;

// Haze grows with the distance from the core corridor: detail where the story
// is, only the shape of the land further out. Used by both terrain layers so
// they match where they meet.
const CORE_CENTRE = {lon: 1.45, lat: 1.27};
export function haze(lon, lat) {
  const km = Math.hypot((lon - CORE_CENTRE.lon) * KM.lon, (lat - CORE_CENTRE.lat) * KM.lat);
  return Math.min(1, Math.max(0, (km - 50) / 120));
}
