// Industrial parks across 示例市 as small chemical parks with a label (schematic
// layout); the hazmat park (启明) is the large one in park3d.js.
import * as THREE from 'three';
import {CSS2DObject} from 'three/addons/renderers/CSS2DRenderer.js';
import {PARKS} from '../../domain/geo-landmarks.mjs';
import {metresAtReal, metresToWorld, realToWorld} from './coords.mjs';
import {createPlant} from './plant3d.js';
import {parkGrid} from './park-footprints.mjs';

export function parkLabel(text, className, h) {
  const el = document.createElement('div');
  el.className = className;
  el.textContent = text;
  const obj = new CSS2DObject(el);
  obj.position.y = h;
  return obj;
}

// Other parks: smaller chemical parks of the same kind (plant3d.js), sized by
// the park's schematic size.
function factory(palette, park, i) {
  const g = createPlant(palette, {...parkGrid(park), seed: i + 2});
  g.add(parkLabel(park.name, 'map3d-park-name', 2.5));
  return g;
}

export function createIndustry(palette) {
  const group = new THREE.Group();
  PARKS.filter(x => !x.detail).forEach((p, i) => {
    const f = factory(palette, p, i);
    f.position.set(...realToWorld([p.lon, p.lat], metresToWorld(metresAtReal(p.lon, p.lat))));
    group.add(f);
  });
  return group;
}
