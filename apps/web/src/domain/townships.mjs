// 乡镇 seats of the fictional region (scripts/fake-terrain.mjs), on the grid
// frame and on the map canvas. Towns with built-up areas are not repeated here.
import TOWNSHIPS from '../assets/terrain/townships.json' with {type: 'json'};
import {project} from './projection.mjs';

export const TOWNSHIP_PLACES = TOWNSHIPS.townships;

export const TOWNSHIP_POINTS = TOWNSHIP_PLACES.map(({county, at}) => {
  const [x, y] = project(at);
  return {county, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10};
});
