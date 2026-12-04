// A chemical industrial park in believable proportions (schematic layout): a
// grid of plots between internal roads, each plot a tank farm, a row of
// spherical tanks, a process unit (columns and a pipe rack), warehouses or
// offices; a flare stack or two. Repeated shapes are instanced, so a park of a
// few hundred pieces costs a handful of draw calls. World units (≈ 250 m).
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {boxMaterials, hall} from './structures.js';

const hash = (x, y) => {
  const s = Math.sin(x * 53.7 + y * 17.9) * 43758.5453;
  return s - Math.floor(s);
};
const KINDS = ['tanks', 'tanks', 'spheres', 'process', 'process', 'halls', 'office'];

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({color, roughness: 0.6, ...extra});

// Collects instances per shape, then makes one InstancedMesh per shape.
function instancer() {
  const lists = new Map();
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion();
  return {
    add(shape, x, y, z, sx, sy, sz) {
      if (!lists.has(shape.key)) lists.set(shape.key, {shape, items: []});
      lists.get(shape.key).items.push([x, y, z, sx, sy, sz]);
    },
    meshes() {
      return [...lists.values()].map(({shape, items}) => {
        const mesh = new THREE.InstancedMesh(shape.geo, shape.mat, items.length);
        items.forEach(([x, y, z, sx, sy, sz], i) =>
          mesh.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz))),
        );
        mesh.castShadow = mesh.receiveShadow = true;
        return mesh;
      });
    },
  };
}

function shapes(palette) {
  const steel = mat(palette.steel, {roughness: 0.35, metalness: 0.55});
  const white = mat(palette.factory, {roughness: 0.5, metalness: 0.2});
  return {
    tank: {key: 'tank', geo: new THREE.CylinderGeometry(1, 1, 1, 20).translate(0, 0.5, 0), mat: white},
    roof: {key: 'roof', geo: new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat: white},
    sphere: {key: 'sphere', geo: new THREE.SphereGeometry(1, 18, 12), mat: white},
    column: {key: 'column', geo: new THREE.CylinderGeometry(1, 1, 1, 12).translate(0, 0.5, 0), mat: steel},
    box: {key: 'box', geo: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat: mat(palette.factoryRoof)},
    bund: {key: 'bund', geo: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat: mat(palette.paving)},
    rack: {key: 'rack', geo: new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat: steel},
  };
}

function tankFarm(I, S, x0, z0, w, d, seed) {
  const r = 0.16 + hash(seed, 1) * 0.08;
  I.add(S.bund, x0, 0, z0, w, 0.04, d); // the bund (防火堤) round the farm
  for (let x = -w / 2 + r * 1.6; x <= w / 2 - r * 1.6; x += r * 3)
    for (let z = -d / 2 + r * 1.6; z <= d / 2 - r * 1.6; z += r * 3) {
      const h = r * (0.9 + hash(x, z) * 0.5);
      I.add(S.tank, x0 + x, 0.04, z0 + z, r, h, r);
      I.add(S.roof, x0 + x, 0.04 + h, z0 + z, r, r * 0.25, r);
    }
}

function spheres(I, S, x0, z0, w, d) {
  const r = 0.13;
  for (let x = -w / 2 + r * 2; x <= w / 2 - r * 2; x += r * 3.2)
    for (const z of [-d / 5, d / 5]) I.add(S.sphere, x0 + x, r * 1.25, z0 + z, r, r, r);
}

function processUnit(I, S, x0, z0, w, d, seed) {
  // Columns of several heights along a pipe rack down the middle of the plot.
  I.add(S.rack, x0, 0.18, z0, w * 0.9, 0.03, 0.1);
  for (let x = -w * 0.4; x <= w * 0.4; x += 0.22) I.add(S.rack, x0 + x, 0, z0, 0.025, 0.18, 0.1);
  for (let i = 0; i < 6; i++) {
    const x = x0 - w * 0.35 + (i * w * 0.7) / 5,
      side = i % 2 ? 1 : -1;
    const h = 0.35 + hash(seed, i) * 0.6;
    I.add(S.column, x, 0, z0 + side * d * 0.22, 0.04 + hash(i, seed) * 0.03, h, 0.04 + hash(i, seed) * 0.03);
    I.add(S.box, x + 0.1, 0, z0 - side * d * 0.25, 0.16, 0.1 + hash(seed, i + 9) * 0.1, 0.12);
  }
}

function plot(group, palette, I, S, x0, z0, w, d, seed) {
  const kind = KINDS[Math.floor(hash(seed, 7) * KINDS.length)];
  if (kind === 'tanks') tankFarm(I, S, x0, z0, w * 0.9, d * 0.85, seed);
  else if (kind === 'spheres') spheres(I, S, x0, z0, w * 0.9, d);
  else if (kind === 'process') processUnit(I, S, x0, z0, w, d, seed);
  else if (kind === 'halls')
    for (const dz of [-d * 0.22, d * 0.22]) {
      const h = hall(palette, w * 0.8, d * 0.32, 0.22);
      h.position.set(x0, 0.03, z0 + dz);
      group.add(h);
    }
  else {
    const floors = 4 + Math.floor(hash(seed, 3) * 4);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w * 0.4, floors * 0.16, d * 0.35), boxMaterials(palette, floors, 3));
    b.position.set(x0, (floors * 0.16) / 2 + 0.03, z0);
    b.castShadow = b.receiveShadow = true;
    group.add(b);
  }
}

// Flat ground of the park: paved plots between darker internal roads.
function ground(palette, cols, rows, size, street) {
  const plates = [];
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const g = new THREE.PlaneGeometry(size.w - street, size.d - street).rotateX(-Math.PI / 2);
      plates.push(g.translate((i - (cols - 1) / 2) * size.w, 0.02, (j - (rows - 1) / 2) * size.d));
    }
  const plots = new THREE.Mesh(mergeGeometries(plates), mat(palette.paving, {roughness: 1}));
  const roads = new THREE.Mesh(
    new THREE.PlaneGeometry(cols * size.w + street, rows * size.d + street).rotateX(-Math.PI / 2),
    mat(palette.street, {roughness: 1}),
  );
  plots.receiveShadow = roads.receiveShadow = true;
  return [roads, plots];
}

// A park of cols × rows plots of `size`; `skip` leaves room (e.g. for a
// loading station) at the given plot indices.
export function createPlant(palette, {cols, rows, size = {w: 2.2, d: 1.6}, seed = 1, skip = []}) {
  const group = new THREE.Group();
  const I = instancer();
  const S = shapes(palette);
  ground(palette, cols, rows, size, 0.28).forEach(m => group.add(m));
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      if (skip.some(([a, b]) => a === i && b === j)) continue;
      const x = (i - (cols - 1) / 2) * size.w,
        z = (j - (rows - 1) / 2) * size.d;
      plot(group, palette, I, S, x, z, size.w - 0.4, size.d - 0.4, seed * 31 + i * 7 + j);
    }
  // Flare stacks at the edge, away from the tanks.
  for (let k = 0; k < 1 + (seed % 2); k++)
    I.add(S.column, ((cols / 2) * size.w + 0.3) * (k ? -1 : 1), 0, 0, 0.03, 1.6, 0.03);
  I.meshes().forEach(m => group.add(m));
  return group;
}
