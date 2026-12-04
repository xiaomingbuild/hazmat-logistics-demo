// Coordinates of the 3D view. The terrain is a synthetic height map on the
// fictional grid frame (scripts/fake-terrain.mjs); the map canvas is a linear
// projection of that frame (projection.mjs), so canvas points and grid
// coordinates ("real" in the names below) convert exactly both ways. Pure functions: the height map is
// handed in with setTerrain, by the browser loader or by the tests.
import {DISTRICT_SHAPES, insidePolygon, pointAlong, routeById} from '../../domain/geo.mjs';
import {KM_PER_DEG_LAT, KM_PER_DEG_LON, project, unproject} from '../../domain/projection.mjs';
import {grader} from './grading.mjs';

export const KM_PER_UNIT = 0.25;
export const EXAGGERATION = 8; // vertical exaggeration of the relief
const BASE_M = 1100; // metres at world height 0

let terrain = null;
// Each layer: {bbox, width, height, heights, lift} — lift is smoothed for roads.
let layers = null;

// Box blur done as two one-dimensional passes (rows, then columns).
function boxBlur(src, w, h, r) {
  const pass = (from, along, across, step, stride) => {
    const out = new Float32Array(from.length);
    for (let a = 0; a < across; a++)
      for (let b = 0; b < along; b++) {
        let sum = 0;
        for (let k = -r; k <= r; k++) sum += from[a * stride + Math.min(along - 1, Math.max(0, b + k)) * step];
        out[a * stride + b * step] = sum / (2 * r + 1);
      }
    return out;
  };
  return pass(pass(src, w, h, 1, w), h, w, w, 1);
}

function layer(bbox, width, height, heights, blur) {
  const blurred = boxBlur(heights, width, height, blur);
  return {bbox, width, height, heights, lift: blurred.map((v, i) => Math.max(v, heights[i]))};
}

// meta: the JSON written by the script; heights / coreHeights: Float32Array of
// metres, row-major (the core corridor is optional, e.g. in some tests).
export function setTerrain(meta, heights, coreHeights) {
  terrain = {meta, heights};
  const outer = layer(meta.bbox, meta.width, meta.height, heights, 2);
  const core = coreHeights && layer(meta.core.bbox, meta.core.width, meta.core.height, coreHeights, 3);
  layers = {outer, core};
  layers.grade = grader(meta.bbox, (lon, lat) => rawSample('heights', lon, lat));
  const {west, east, south, north} = meta.bbox;
  terrain.lon0 = (west + east) / 2;
  terrain.lat0 = (south + north) / 2;
  terrain.kx = KM_PER_DEG_LON / KM_PER_UNIT;
  terrain.kz = KM_PER_DEG_LAT / KM_PER_UNIT;
}

export const terrainReady = () => Boolean(terrain);
export const terrainMeta = () => terrain.meta;

export const canvasToReal = unproject;
export const realToCanvas = project;
export const realToWorld = ([lon, lat], h = 0) => [
  (lon - terrain.lon0) * terrain.kx,
  h,
  (terrain.lat0 - lat) * terrain.kz,
];
export const worldToReal = (x, z) => [terrain.lon0 + x / terrain.kx, terrain.lat0 - z / terrain.kz];

function sampleLayer(l, grid, lon, lat) {
  const {bbox, width, height} = l;
  const fx = Math.min(width - 1.001, Math.max(0, ((lon - bbox.west) / (bbox.east - bbox.west)) * (width - 1)));
  const fy = Math.min(height - 1.001, Math.max(0, ((bbox.north - lat) / (bbox.north - bbox.south)) * (height - 1)));
  const i = Math.floor(fx),
    j = Math.floor(fy),
    u = fx - i,
    v = fy - j;
  const at = (a, b) => l[grid][b * width + a];
  return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
}

// How far inside the core corridor a place is: 1 well inside, 0 outside, with
// a band of about 3 km where the two layers blend so there is no step.
export function coreWeight(lon, lat) {
  const b = layers?.core?.bbox;
  if (!b) return 0;
  const d = Math.min(lon - b.west, b.east - lon, lat - b.south, b.north - lat);
  return Math.max(0, Math.min(1, d / 0.03));
}

function rawSample(grid, lon, lat) {
  const outer = sampleLayer(layers.outer, grid, lon, lat);
  const w = coreWeight(lon, lat);
  return w ? outer * (1 - w) + sampleLayer(layers.core, grid, lon, lat) * w : outer;
}

// Every height is graded (levelled park sites, relief sinking at the edge).
const sample = (grid, lon, lat) => layers.grade(lon, lat, rawSample(grid, lon, lat));

export const metresToWorld = m => ((m - BASE_M) / 1000 / KM_PER_UNIT) * EXAGGERATION;
export const metresAtReal = (lon, lat) => sample('heights', lon, lat);

// Height of the ground (for anything standing on it) at a schematic canvas point.
export function heightAt(x, y) {
  const [lon, lat] = canvasToReal([x, y]);
  return metresToWorld(sample('lift', lon, lat));
}

export const toWorld = ([x, y], h = 0) => realToWorld(canvasToReal([x, y]), h);
export const insideRegion = (x, y) => DISTRICT_SHAPES.some(d => insidePolygon({x, y}, d.points));

// Position (canvas) and heading (radians about Y, in world space) along a route.
export function routePose(routeId, t) {
  const route = routeById(routeId);
  if (!route) return null;
  const a = pointAlong(route.points, Math.min(t, 0.999));
  const b = pointAlong(route.points, Math.min(t + 0.004, 1));
  const [ax, , az] = toWorld([a.x, a.y]);
  const [bx, , bz] = toWorld([b.x, b.y]);
  return {x: a.x, y: a.y, heading: Math.atan2(-(bz - az), bx - ax)};
}
