// Where the industrial parks stand and how big they are, shared by the park
// builders (park3d.js, industry3d.js) and the terrain grading (grading.mjs).
// World units (≈ 250 m); the plant grid is aligned east (x) / south (z).
import {PARKS} from '../../domain/geo-landmarks.mjs';
import {unproject} from '../../domain/projection.mjs';

export const PLOT = {w: 2.2, d: 1.6};
export const MAIN_PARK_GRID = {cols: 10, rows: 6};

// The plant grid of an ordinary park, from its schematic size.
export const parkGrid = park => ({cols: Math.max(2, Math.round(park.size / 6)), rows: 2});

// Every park: real centre and the half extent of its grid in world units.
export const PARK_FOOTPRINTS = PARKS.map(p => {
  const grid = p.detail ? MAIN_PARK_GRID : parkGrid(p);
  const [lon, lat] = p.lon ? [p.lon, p.lat] : unproject([p.x, p.y]);
  return {id: p.id, lon, lat, half: {x: (grid.cols * PLOT.w) / 2 + 0.3, z: (grid.rows * PLOT.d) / 2 + 0.3}};
});
