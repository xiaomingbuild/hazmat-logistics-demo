// Glowing building blocks of the night-style scene: lines draped on the terrain,
// fading light curtains.
import * as THREE from 'three';
import {heightAt, metresAtReal, metresToWorld, realToWorld, toWorld} from './coords.mjs';

// Samples a canvas polyline every `step` units, lifted onto the terrain.
export function drape(points, lift = 1, step = 4) {
  const out = [];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1],
      [bx, by] = points[i];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n,
        y = ay + ((by - ay) * k) / n;
      out.push(new THREE.Vector3(...toWorld([x, y], heightAt(x, y) + lift)));
    }
  }
  return out;
}

// Same for a grid polyline of [longitude, latitude]: placed on the terrain.
export function drapeReal(points, lift = 1, step = 0.01) {
  const out = [];
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1],
      [bx, by] = points[i];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const lon = ax + ((bx - ax) * k) / n,
        lat = ay + ((by - ay) * k) / n;
      out.push(new THREE.Vector3(...realToWorld([lon, lat], metresToWorld(metresAtReal(lon, lat)) + lift)));
    }
  }
  return out;
}

export function glowLine(points, {color, radius = 0.8, lift = 1, opacity = 1}) {
  const path = new THREE.CatmullRomCurve3(drape(points, lift), false, 'catmullrom', 0.05);
  const mat = new THREE.MeshBasicMaterial({color, transparent: opacity < 1, opacity});
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(path, Math.max(8, path.points.length * 2), radius, 6, false), mat);
  mesh.userData.path = path;
  return mesh;
}

const CURTAIN_VS = `varying float vUp; void main(){ vUp = uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const CURTAIN_FS = `uniform vec3 color; uniform float opacity; varying float vUp;
void main(){ gl_FragColor = vec4(color, opacity * pow(1.0 - vUp, 1.6)); }`;

// A vertical wall of light that fades upwards, standing on a polyline.
export function curtain(points, {color, height = 26, opacity = 0.55}) {
  const base = drape(points, 0.5, 6);
  const pos = [],
    uv = [],
    index = [];
  base.forEach((p, i) => {
    pos.push(p.x, p.y, p.z, p.x, p.y + height, p.z);
    uv.push(i / (base.length - 1), 0, i / (base.length - 1), 1);
    if (i) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  const mat = new THREE.ShaderMaterial({
    uniforms: {color: {value: new THREE.Color(color)}, opacity: {value: opacity}},
    vertexShader: CURTAIN_VS,
    fragmentShader: CURTAIN_FS,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Mesh(geo, mat);
}
