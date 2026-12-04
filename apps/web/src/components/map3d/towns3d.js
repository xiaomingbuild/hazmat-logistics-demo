// Towns in 3D: the generated buildings of the traced built-up areas
// (urban-layout.mjs); their streets and blocks are part of the baked ground.
// Instanced by storey count so every wall shows the right number of floors.
import * as THREE from 'three';
import {FLOOR, boxMaterials} from './structures.js';
import {urbanLayout} from './urban-layout.mjs';

function buildingsMesh(palette, buildings) {
  const group = new THREE.Group();
  const byFloors = new Map();
  for (const b of buildings) byFloors.set(b.floors, [...(byFloors.get(b.floors) || []), b]);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion();
  for (const [floors, list] of byFloors) {
    const mesh = new THREE.InstancedMesh(box, boxMaterials(palette, floors, 4), list.length);
    const h = floors * FLOOR;
    list.forEach((b, i) =>
      mesh.setMatrixAt(i, m.compose(new THREE.Vector3(b.x, b.y + 0.3 + h / 2, b.z), q, new THREE.Vector3(b.w, h, b.d))),
    );
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
  }
  return group;
}

export function createTowns(palette) {
  const {towns, buildings} = urbanLayout();
  const group = new THREE.Group();
  // The streets and paved blocks are painted into the baked ground
  // (scripts/ground-paint.mjs); only the buildings stand up here.
  group.add(buildingsMesh(palette, buildings));
  group.userData.count = buildings.length;
  return group;
}
