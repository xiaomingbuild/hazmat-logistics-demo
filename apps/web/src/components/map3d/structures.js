// Shared building pieces for the daylight scene: walls with rows of windows
// (one texture row per floor), flat roofs and factory halls with pitched
// roofs. Colours from the tokens.
import * as THREE from 'three';

export const FLOOR = 0.16; // world units per storey (schematic scale)

const facades = new Map();

// Wall texture: one storey high, a few windows across; repeated per storey.
function facadeTexture(palette) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 16;
  const g = canvas.getContext('2d');
  g.fillStyle = palette.wall;
  g.fillRect(0, 0, 64, 16);
  g.fillStyle = palette.window;
  for (let x = 4; x < 64; x += 10) g.fillRect(x, 5, 6, 7);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// Materials for a box building of `floors` storeys: windowed sides, plain roof.
export function boxMaterials(palette, floors, across = 4) {
  const key = `${floors}:${across}`;
  if (!facades.has(key)) {
    const base = facades.get('base') || facadeTexture(palette);
    facades.set('base', base);
    const tex = base.clone();
    tex.repeat.set(across, floors);
    tex.needsUpdate = true;
    const wall = new THREE.MeshStandardMaterial({map: tex, roughness: 0.85});
    const roof = new THREE.MeshStandardMaterial({color: palette.roof, roughness: 0.9});
    // BoxGeometry face order: +x, −x, +y (roof), −y, +z, −z.
    facades.set(key, [wall, wall, roof, roof, wall, wall]);
  }
  return facades.get(key);
}

// A single windowed block (offices, gate houses), standing on y = 0.
export function building(palette, w, h, d) {
  const floors = Math.max(1, Math.round(h / FLOOR / 6));
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    boxMaterials(palette, floors, Math.max(2, Math.round(w / 2))),
  );
  mesh.position.y = h / 2;
  mesh.castShadow = mesh.receiveShadow = true;
  const g = new THREE.Group();
  g.add(mesh);
  return g;
}

// A factory hall: light walls and a pitched roof running along its length.
export function hall(palette, w, d, h) {
  const g = new THREE.Group();
  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({color: palette.factory, roughness: 0.8}),
  );
  walls.position.y = h / 2;
  // Gable roof: a triangle across the hall, extruded along its length.
  const gable = new THREE.Shape([
    new THREE.Vector2(-d / 2 - 0.1, 0),
    new THREE.Vector2(d / 2 + 0.1, 0),
    new THREE.Vector2(0, d * 0.22),
  ]);
  const roofGeo = new THREE.ExtrudeGeometry(gable, {depth: w + 0.2, bevelEnabled: false});
  roofGeo.translate(0, 0, -(w + 0.2) / 2);
  roofGeo.rotateY(Math.PI / 2);
  const roof = new THREE.Mesh(roofGeo, new THREE.MeshStandardMaterial({color: palette.factoryRoof, roughness: 0.6}));
  roof.position.y = h;
  g.add(walls, roof);
  g.traverse(o => (o.castShadow = o.receiveShadow = true));
  return g;
}
