// Loads the bundled height maps (terrarium-encoded PNGs made by
// scripts/fetch-terrain.mjs) into the 3D coordinate module, and the ground
// pictures baked from them (scripts/bake-terrain.mjs). Offline: all ship with
// the app.
import demUrl from '../../assets/terrain/region-dem.png';
import coreUrl from '../../assets/terrain/region-dem-core.png';
import meta from '../../assets/terrain/region-dem.json';
import outerGroundUrl from '../../assets/terrain/ground-outer.jpg';
import coreGroundUrl from '../../assets/terrain/ground-core.jpg';
import {setTerrain, terrainReady} from './coords.mjs';

let pending = null;
const ground = {};

function image(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('地形数据加载失败'));
    img.src = url;
  });
}

// Decodes a terrarium PNG (whole metres in R × 256 + G) into a height grid.
function decode(url, width, height) {
  return image(url).then(img => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', {willReadFrequently: true});
    ctx.drawImage(img, 0, 0);
    const {data} = ctx.getImageData(0, 0, width, height);
    const heights = new Float32Array(width * height);
    for (let i = 0; i < heights.length; i++) heights[i] = data[i * 4] * 256 + data[i * 4 + 1] - 32768;
    return heights;
  });
}

export function loadTerrain() {
  if (terrainReady()) return Promise.resolve();
  pending ||= Promise.all([
    decode(demUrl, meta.width, meta.height),
    decode(coreUrl, meta.core.width, meta.core.height),
    image(outerGroundUrl),
    image(coreGroundUrl),
  ]).then(([outer, core, outerGround, coreGround]) => {
    Object.assign(ground, {outer: outerGround, core: coreGround});
    setTerrain(meta, outer, core);
  });
  return pending;
}

// The baked ground picture of a terrain layer ('outer' or 'core').
export const groundImage = layer => ground[layer];
