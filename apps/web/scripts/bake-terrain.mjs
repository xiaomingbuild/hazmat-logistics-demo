// One-time, developer-run: bakes the ground pictures of the 3D view from the
// bundled height maps and the design tokens, so the app loads two images
// instead of painting them when the 3D view opens.
//
//   npm run bake        (again after changing map3d colours or the painting)
//
// The test "baked ground matches the tokens" fails until this is rerun.
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import jpeg from 'jpeg-js';
import {PNG} from 'pngjs';
import {setTerrain} from '../src/components/map3d/coords.mjs';
import {groundHash, paintGround, paletteFromTokens} from './ground-paint.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'src', 'assets', 'terrain');
const SIZE = {core: 2048, outer: 1024};
const QUALITY = 86;

// Whole metres in a terrarium PNG: R × 256 + G − 32768.
function heights(file) {
  const png = PNG.sync.read(readFileSync(join(DIR, file)));
  const out = new Float32Array(png.width * png.height);
  for (let i = 0; i < out.length; i++) out[i] = png.data[i * 4] * 256 + png.data[i * 4 + 1] - 32768;
  return out;
}

function write(name, data, size) {
  const {data: bytes} = jpeg.encode({data, width: size, height: size}, QUALITY);
  writeFileSync(join(DIR, name), bytes);
  return `${name} ${(bytes.length / 1024).toFixed(0)} KB`;
}

const meta = JSON.parse(readFileSync(join(DIR, 'region-dem.json')));
setTerrain(meta, heights('region-dem.png'), heights('region-dem-core.png'));
const palette = paletteFromTokens(JSON.parse(readFileSync(join(ROOT, 'design-system', 'tokens.json'))));
const started = Date.now();
const outer = paintGround(palette, {bbox: meta.bbox, size: SIZE.outer});
console.log(write('ground-outer.jpg', outer, SIZE.outer));
const core = paintGround(palette, {bbox: meta.core.bbox, size: SIZE.core, fields: true, frame: meta.bbox});
console.log(write('ground-core.jpg', core, SIZE.core));
const info = {hash: groundHash(ROOT, palette), size: SIZE, note: 'Baked by scripts/bake-terrain.mjs; do not edit.'};
writeFileSync(join(DIR, 'ground.json'), `${JSON.stringify(info, null, 2)}\n`);
console.log(`baked in ${((Date.now() - started) / 1000).toFixed(1)} s, hash ${info.hash}`);
