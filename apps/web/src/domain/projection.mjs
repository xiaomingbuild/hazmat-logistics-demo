// The map canvas is a plain linear projection of the fictional demo region.
// "lon / lat" here are synthetic grid degrees of an invented frame (origin 0,0;
// scripts/fake-terrain.mjs generates all geography in it), not real places.
// One grid degree is a fixed 88.4 km east–west and 110.6 km north–south, so
// distances read the same in both directions. Every map — the flat SVG map and
// the 3D view — uses this one projection.

// The area shown: the city with a margin for the exits to neighbouring regions.
export const VIEW = {west: 0, east: 2.35, south: 0, north: 1.95};

export const KM_PER_DEG_LAT = 110.6;
export const KM_PER_DEG_LON = 88.4;
const WIDTH = 1000;
// Canvas units per km, and the canvas height that keeps the true aspect.
export const UNITS_PER_KM = WIDTH / ((VIEW.east - VIEW.west) * KM_PER_DEG_LON);
export const KM_PER_UNIT = 1 / UNITS_PER_KM;
export const MAP_SIZE = {
  width: WIDTH,
  height: Math.round((VIEW.north - VIEW.south) * KM_PER_DEG_LAT * UNITS_PER_KM),
};

export const project = ([lon, lat]) => [
  (lon - VIEW.west) * KM_PER_DEG_LON * UNITS_PER_KM,
  (VIEW.north - lat) * KM_PER_DEG_LAT * UNITS_PER_KM,
];

export const unproject = ([x, y]) => [
  VIEW.west + x / UNITS_PER_KM / KM_PER_DEG_LON,
  VIEW.north - y / UNITS_PER_KM / KM_PER_DEG_LAT,
];

// SVG viewBox framing a longitude / latitude box (e.g. the city alone).
export function viewBoxOf({west, east, south, north}) {
  const [x0, y0] = project([west, north]);
  const [x1, y1] = project([east, south]);
  return [x0, y0, x1 - x0, y1 - y0].map(v => Math.round(v)).join(' ');
}

// The city with a small margin, for map panels that should show the city only.
export const CITY = {west: 0.08, east: 2.28, south: 0.08, north: 1.86};
