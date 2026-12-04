// The graded road network and the railways on the map canvas: 高速 / 国道 /
// 省道 and railway lines of the fictional region (scripts/fake-terrain.mjs),
// projected with the shared projection. Schematic.
import RAIL from '../assets/terrain/rail-traced.json' with {type: 'json'};
import {project} from './projection.mjs';
import JOINED from '../assets/terrain/roads-joined.json' with {type: 'json'};

// Map grade → stroke kind used by the flat map and the 3D road surfaces.
export const ROAD_KINDS = {expressway: 'highway', national: 'road', provincial: 'minor'};

const round = ([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10];

export const toCanvas = line => line.map(p => round(project(p)));

// The network shown and routed on: the traced lines with their tracing gaps
// closed (road-joins.mjs, computed by scripts/route-roads.mjs).
export const ROADS = JOINED.roads.map(r => ({...r, kind: ROAD_KINDS[r.grade]}));

// Railways (包兰、太中银、宁东 and others), only for orientation.
export const RAILWAYS = RAIL.rail.map((line, i) => ({id: `rail-${i}`, points: toCanvas(line)}));

export const ROAD_SOURCE = '路网、铁路为虚构示意';
