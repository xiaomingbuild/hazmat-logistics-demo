// 启明开发区, the hazmat park, in believable proportions: a large chemical
// park (plant3d.js) with a loading station of six bays (鹤位) under a canopy
// and the gate house at the entrance. Nothing glows; the label names it.
import * as THREE from 'three';
import {parkLabel} from './industry3d.js';
import {createPlant} from './plant3d.js';
import {building} from './structures.js';
import {PLOT, MAIN_PARK_GRID} from './park-footprints.mjs';

const GRID = MAIN_PARK_GRID;
// The loading station takes the plot nearest the gate (front-left corner).
const STATION = [0, GRID.rows - 1];

// Six loading bays: a canopy on posts over a paved apron.
function loadingStation(palette) {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({color: palette.steel, roughness: 0.4, metalness: 0.5});
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 0.04, 0.7),
    new THREE.MeshStandardMaterial({color: palette.roof}),
  );
  roof.position.y = 0.3;
  g.add(roof);
  for (const x of [-0.7, 0, 0.7])
    for (const z of [-0.32, 0.32]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.04), steel);
      post.position.set(x, 0.15, z);
      g.add(post);
    }
  for (let i = 0; i < 6; i++) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.22, 0.03), steel);
    arm.position.set(-0.62 + i * 0.25, 0.14, 0);
    g.add(arm);
  }
  g.traverse(o => (o.castShadow = o.receiveShadow = true));
  return g;
}

export function createPark(palette) {
  const park = new THREE.Group();
  park.name = 'park';
  park.add(createPlant(palette, {...GRID, size: PLOT, seed: 7, skip: [STATION]}));
  const at = (i, j) => [(i - (GRID.cols - 1) / 2) * PLOT.w, (j - (GRID.rows - 1) / 2) * PLOT.d];
  const [sx, sz] = at(...STATION);
  const station = loadingStation(palette);
  station.position.set(sx, 0.03, sz);
  const gate = building(palette, 0.25, 0.12, 0.18);
  gate.position.set(sx - PLOT.w / 2 - 0.05, 0.02, sz + PLOT.d / 2 + 0.05);
  park.add(station, gate, parkLabel('启明开发区 · 危化品重点园区', 'map3d-tag is-hazmat', 4));
  return park;
}
