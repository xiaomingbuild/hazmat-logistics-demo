// The core corridor along the river in fine detail: its own denser
// terrain mesh (about 120 m data) wearing the baked ground picture — irrigated
// fields and tree lines on the river plain, a pale bank along the water, layer
// tints elsewhere (scripts/ground-paint.mjs). Fields are generated, not real
// plots (schematic).
import * as THREE from 'three';
import {metresAtReal, metresToWorld, realToWorld, terrainMeta, worldToReal} from './coords.mjs';
import {groundTexture} from './ground-texture.js';

export function createCore() {
  const {core} = terrainMeta();
  const {bbox} = core;
  const [x0, , z0] = realToWorld([bbox.west, bbox.north]);
  const [x1, , z1] = realToWorld([bbox.east, bbox.south]);
  // About 360 m between vertices; the picture carries the detail.
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.round(core.width / 1.5), Math.round(core.height / 1.5));
  geo.rotateX(-Math.PI / 2);
  geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++)
    pos.setY(i, metresToWorld(metresAtReal(...worldToReal(pos.getX(i), pos.getZ(i)))));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    map: groundTexture('core'),
    roughness: 0.95,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}
