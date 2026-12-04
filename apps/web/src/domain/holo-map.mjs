// Geometry of the dispatch screen's 3D-map thumbnail: the five counties as one
// raised slab seen at an angle (top faces, side walls), the river, the
// reported routes and the park, all through one perspective projection, then
// framed so nothing is cut off. Pure geometry, no React.
import RIVER from '../assets/terrain/river-traced.json' with {type: 'json'};
import {DISTRICT_SHAPES, MAP_SIZE, PLACES, ROUTES} from './geo.mjs';
import {project as toCanvas} from './projection.mjs';

const TURN = (-16 * Math.PI) / 180; // a little turn, so the slab is not square on
const TILT = 0.5; // depth squash: 1 is straight down, smaller is flatter
const FAR = 0.7; // far rows shrink to this, near rows stay at 1
const DEPTH = 36; // slab thickness, screen units
const CX = MAP_SIZE.width / 2;
const CY = MAP_SIZE.height / 2;
const SPAN = Math.hypot(MAP_SIZE.width, MAP_SIZE.height) / 2;

// Canvas point → screen point on the tilted plane.
export function tilt([x, y]) {
  const dx = x - CX;
  const dy = y - CY;
  const rx = dx * Math.cos(TURN) - dy * Math.sin(TURN);
  const ry = dx * Math.sin(TURN) + dy * Math.cos(TURN);
  const s = FAR + (1 - FAR) * ((ry / SPAN + 1) / 2);
  return [rx * s, ry * TILT * s];
}

const fmt = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const path = (pts, close = false) => `M${pts.map(fmt).join(' L')}${close ? ' Z' : ''}`;
// Every other point is plenty at thumbnail size.
const thin = pts => pts.filter((_, i) => i % 2 === 0 || i === pts.length - 1);

const counties = DISTRICT_SHAPES.map(d => {
  const top = thin(d.points).map(tilt);
  return {name: d.name, top, label: tilt(d.label)};
});

// Side walls: one quad per outline edge, from the top edge down by the depth.
// Drawn before the tops, so inner walls are hidden under them.
const walls = counties.flatMap(c =>
  c.top.map((p, i) => {
    const q = c.top[(i + 1) % c.top.length];
    return path([p, q, [q[0], q[1] + DEPTH], [p[0], p[1] + DEPTH]], true);
  }),
);

const allPoints = counties.flatMap(c => c.top);
const xs = allPoints.map(p => p[0]);
const ys = allPoints.map(p => p[1]);
const PAD = 24;
export const VIEWBOX = [
  Math.min(...xs) - PAD,
  Math.min(...ys) - PAD,
  Math.max(...xs) - Math.min(...xs) + PAD * 2,
  Math.max(...ys) - Math.min(...ys) + DEPTH + PAD * 2,
]
  .map(v => v.toFixed(1))
  .join(' ');

export const HOLO = {
  walls: walls.join(' '),
  counties: counties.map(c => ({name: c.name, d: path(c.top, true), label: c.label})),
  river: RIVER.lines.map(line => path(line.map(p => tilt(toCanvas(p))))),
  park: tilt([PLACES.park.x, PLACES.park.y]),
};

const routePaths = new Map(ROUTES.map(r => [r.id, path(r.points.map(tilt))]));
export const holoRoute = id => routePaths.get(id);
export const HOLO_ROUTES = ROUTES.map(r => ({id: r.id, d: routePaths.get(r.id)}));
