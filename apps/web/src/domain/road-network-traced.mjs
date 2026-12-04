// The generated road network (scripts/fake-terrain.mjs), gaps and all — the input of scripts/route-roads.mjs,
// which closes the gaps and writes the network the app draws (roads-joined.json).
// Only the scripts and tests import this; the app never loads the raw tracing.
import TRACED from '../assets/terrain/roads-traced.json' with {type: 'json'};
import {ROAD_KINDS, toCanvas} from './road-network.mjs';

// The generated lines, gaps and all.
export const TRACED_ROADS = [
  ...Object.keys(ROAD_KINDS).flatMap(grade =>
    TRACED.roads[grade].map((line, i) => ({id: `${grade}-${i}`, grade, points: toCanvas(line)})),
  ),
];
