// Irrigated field patchwork for the core texture, made to look grown rather
// than gridded: the field direction turns slowly across the plain, boundaries
// wobble, each strip of fields is staggered so fields differ in length, tree
// lines are broken, a few fields lie fallow and crop rows show faintly.
import * as THREE from 'three';

const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const fade = t => t * t * (3 - 2 * t);

function noise(x, y) {
  const xi = Math.floor(x),
    yi = Math.floor(y);
  const u = fade(x - xi),
    v = fade(y - yi);
  const a = hash(xi, yi),
    b = hash(xi + 1, yi),
    c = hash(xi, yi + 1),
    d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

// Cell size in degrees (about 0.9 km across, 0.5 km along the strip).
const CELL = 0.0095;
// Field districts: an irregular (jittered Voronoi) partition of about 5 km.
const DISTRICT = 0.05;

// The district a place belongs to: its centre and its own field direction.
function districtOf(lon, lat) {
  const gx = Math.floor(lon / DISTRICT),
    gy = Math.floor(lat / DISTRICT);
  let best = null;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const cx = (gx + dx + 0.15 + hash(gx + dx, gy + dy) * 0.7) * DISTRICT;
      const cy = (gy + dy + 0.15 + hash(gy + dy, gx + dx) * 0.7) * DISTRICT;
      const d = (lon - cx) ** 2 + (lat - cy) ** 2;
      if (!best || d < best.d) best = {d, cx, cy, id: hash(gx + dx + 0.5, gy + dy + 0.5)};
    }
  return best;
}

export function fieldPainter(palette) {
  const tones = palette.fields.map(v => new THREE.Color(v));
  const fallow = new THREE.Color(palette.bank);
  const tree = new THREE.Color(palette.treeline);
  return (lon, lat, out) => {
    const d = districtOf(lon, lat);
    // Each district has its own direction; coordinates are local to its centre.
    const angle = (d.id - 0.5) * 1.3;
    const wx = (noise(lon * 300, lat * 300) - 0.5) * 0.0012,
      wy = (noise(lon * 300 + 31, lat * 300 + 17) - 0.5) * 0.0012;
    const x = lon - d.cx + wx,
      y = lat - d.cy + wy;
    const u = (x * Math.cos(angle) - y * Math.sin(angle)) / CELL;
    const row = Math.floor(u);
    // Each strip is shifted and scaled on its own, so fields are staggered.
    const along = CELL * (0.45 + hash(row, d.id * 97) * 0.5);
    const v = (x * Math.sin(angle) + y * Math.cos(angle)) / along + hash(row, d.id * 53) * 5;
    const col = Math.floor(v);
    const fu = u - row,
      fv = v - col;
    const id = hash(row + d.id * 1000, col);
    // Tree lines on some field edges and along district borders.
    const onEdge = fu < 0.05 || fv < 0.07;
    if (onEdge && hash(row * 3 + 1, col * 5 + 2) > 0.45) return out.copy(tree);
    out.copy(tones[Math.floor(hash(col + 0.3, row + d.id) * tones.length)]);
    if (id < 0.06) out.lerp(fallow, 0.5); // a few fields lie fallow
    // Brightness varies a little per field; crop rows run along each field.
    const k = 0.9 + id * 0.18 + Math.sin(fu * Math.PI * 2 * 7) * 0.02;
    return out.multiplyScalar(k);
  };
}
