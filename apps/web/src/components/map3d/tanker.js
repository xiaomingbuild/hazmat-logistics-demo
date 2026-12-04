// Low-poly hazmat tanker (tractor + tank trailer), schematic only, as two
// merged geometries so every truck in the scene is drawn by two instanced
// meshes: the body (cab, glass, chassis, neutral steel-grey tank, roof lamp,
// rear diamond, wheels — coloured per part through vertex colours) and the
// narrow band round the tank that carries the credit-code colour.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const m = new THREE.Matrix4(),
  q = new THREE.Quaternion(),
  s = new THREE.Vector3(1, 1, 1);

// A part placed in the truck and painted one colour.
function part(geo, color, [x, y, z], rotation = [0, 0, 0]) {
  geo.applyMatrix4(m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(new THREE.Euler(...rotation)), s));
  const c = new THREE.Color(color);
  const colors = new Float32Array(geo.attributes.position.count * 3);
  for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

export function tankerGeometries(palette) {
  const parts = [
    part(new THREE.BoxGeometry(3.6, 3.6, 4.2), palette.cab, [5.2, 2.6, 0]),
    part(new THREE.BoxGeometry(0.2, 1.4, 3.6), palette.wheel, [7.05, 3.2, 0]),
    part(new THREE.BoxGeometry(13, 0.6, 3.6), palette.wheel, [0, 1.4, 0]),
    part(new THREE.CapsuleGeometry(1.9, 6.6, 4, 16), palette.tank, [-1.6, 3.6, 0], [0, 0, Math.PI / 2]),
    part(new THREE.ConeGeometry(0.7, 1, 3), palette.steel, [5.2, 4.9, 0]),
    part(new THREE.BoxGeometry(0.2, 1.4, 1.4), palette.steel, [-6.6, 3.4, 0], [Math.PI / 4, 0, 0]),
  ];
  for (const x of [5, -2.5, -4.8])
    for (const z of [-2.1, 2.1])
      parts.push(part(new THREE.CylinderGeometry(1.1, 1.1, 0.8, 12), palette.wheel, [x, 1.1, z], [Math.PI / 2, 0, 0]));
  const band = new THREE.CylinderGeometry(1.96, 1.96, 1.2, 16, 1, true);
  band.applyMatrix4(m.compose(new THREE.Vector3(0.8, 3.6, 0), q.setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)), s));
  return {body: mergeGeometries(parts), band};
}

export const tankerMaterials = () => ({
  body: new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.55, metalness: 0.25}),
  band: new THREE.MeshStandardMaterial({roughness: 0.8, metalness: 0}),
});
