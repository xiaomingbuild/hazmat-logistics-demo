// Roads as road surfaces rather than glowing lines: asphalt with white edge
// lines, a dashed lane line, and on highways a median with dashed lanes either
// side. The markings are drawn once into a small texture from the tokens and
// repeated along the road; the surface follows the terrain.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {drape} from './glow.js';
import {onParkSite} from './grading.mjs';
import {unproject} from '../../domain/projection.mjs';

// The runs of a line (canvas points) outside the park sites: inside a park its
// own street grid takes over, so the traced road or railway is not drawn.
function outsideParks(points, step = 1) {
  const runs = [];
  let run = [];
  points.slice(1).forEach((q, i) => {
    const p = points[i];
    const n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / step));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const pt = [p[0] + ((q[0] - p[0]) * k) / n, p[1] + ((q[1] - p[1]) * k) / n];
      if (onParkSite(...unproject(pt))) {
        if (run.length > 1) runs.push(run);
        run = [];
      } else run.push(pt);
    }
  });
  if (run.length > 1) runs.push(run);
  return runs;
}

const TEX = {w: 64, h: 256};

// Expressways are dark asphalt; national and provincial roads a lighter grey,
// so the dense network does not turn into black bands.
function markings(palette, highway) {
  const canvas = document.createElement('canvas');
  canvas.width = TEX.w;
  canvas.height = TEX.h;
  const g = canvas.getContext('2d');
  g.fillStyle = highway ? palette.shoulder : palette.street;
  g.fillRect(0, 0, TEX.w, TEX.h);
  g.fillStyle = highway ? palette.asphalt : palette.roadGrey;
  g.fillRect(4, 0, TEX.w - 8, TEX.h);
  g.fillStyle = palette.lane;
  g.fillRect(6, 0, 2, TEX.h);
  g.fillRect(TEX.w - 8, 0, 2, TEX.h);
  const dash = x => g.fillRect(x - 1, 0, 2, TEX.h * 0.45);
  if (highway) {
    g.fillRect(TEX.w / 2 - 3, 0, 2, TEX.h);
    g.fillRect(TEX.w / 2 + 1, 0, 2, TEX.h);
    dash(TEX.w * 0.27);
    dash(TEX.w * 0.73);
  } else dash(TEX.w / 2);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// A strip of the given width along the draped line, with u across the road and
// v along it in road widths (so the dashes keep their proportions).
// Both edge vertices sit on the centre line; `side` holds the half-width
// offset, applied in the vertex shader (see widen) so the width can follow the
// camera distance.
export function strip(line, width) {
  const pos = [],
    side = [],
    uv = [],
    index = [];
  let along = 0;
  line.forEach((p, i) => {
    const q = line[Math.min(i + 1, line.length - 1)],
      o = line[Math.max(i - 1, 0)];
    const dir = new THREE.Vector3().subVectors(q, o).setY(0).normalize();
    const s = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(width / 2);
    if (i) along += p.distanceTo(line[i - 1]);
    pos.push(p.x, p.y, p.z, p.x, p.y, p.z);
    side.push(s.x, 0, s.z, -s.x, 0, -s.z);
    uv.push(0, along / (width * 4), 1, along / (width * 4));
    // Wound to face up, so the up normal is right and one side is enough.
    if (i) index.push(2 * i - 2, 2 * i, 2 * i - 1, 2 * i - 1, 2 * i, 2 * i + 1);
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('side', new THREE.Float32BufferAttribute(side, 3));
  geo.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(
      pos.map((_, k) => (k % 3 === 1 ? 1 : 0)),
      3,
    ),
  );
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(index);
  return geo;
}

// Near the camera a road keeps about its real width; further away it widens
// (up to `max` times) so the network still reads in the whole-city view.
// Highways may widen further: they are what the whole-city view has to show.
const WIDEN = {near: 70, max: 6, highway: 10};
export function widen(material, max = WIDEN.max) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 side;')
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = vec3(position);
        float far = distance((modelMatrix * vec4(position, 1.0)).xyz, cameraPosition);
        transformed += side * clamp(far / ${WIDEN.near.toFixed(1)}, 1.0, ${max.toFixed(1)});`,
      );
  };
  // three.js keys programs by the hook's source, which is the same for every max.
  material.customProgramCacheKey = () => `widen-${max}`;
  return material;
}

// Road widths near the camera, world units (about 250 / 130 / 80 m): wide
// enough that trucks in both directions keep to their own side.
const WIDTH = {highway: 1, road: 0.52, minor: 0.32};

function roadMaterial(palette, highway) {
  const texture = markings(palette, highway);
  return widen(
    new THREE.MeshStandardMaterial({
      map: texture,
      emissiveMap: texture,
      emissive: palette.lane,
      emissiveIntensity: 0.18,
      roughness: 0.85,
      metalness: 0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
    highway ? WIDEN.highway : WIDEN.max,
  );
}

// The whole network as one mesh per grade (a few draw calls for hundreds of roads).
export function createRoadNetwork(palette, roads) {
  const group = new THREE.Group();
  for (const kind of Object.keys(WIDTH)) {
    const list = roads.filter(r => r.kind === kind);
    if (!list.length) continue;
    const geo = mergeGeometries(
      list.flatMap(r => outsideParks(r.points)).map(run => strip(drape(run, 0.5, 2), WIDTH[kind])),
    );
    const mesh = new THREE.Mesh(geo, roadMaterial(palette, kind === 'highway'));
    // Flat on the ground: no shadows (the terrain's own shadow would darken it).
    group.add(mesh);
  }
  return group;
}

// Railway texture: a gravel bed with sleepers across and two rails along.
function trackTexture(palette) {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 64;
  const g = canvas.getContext('2d');
  g.fillStyle = palette.ballast;
  g.fillRect(0, 0, 32, 64);
  g.fillStyle = palette.sleeper;
  for (let y = 2; y < 64; y += 8) g.fillRect(5, y, 22, 4);
  g.fillStyle = palette.rail;
  g.fillRect(9, 0, 2, 64);
  g.fillRect(21, 0, 2, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Railways as one narrow strip mesh (schematic, traced like the roads).
export function createRailways(palette, rails) {
  const geo = mergeGeometries(rails.flatMap(r => outsideParks(r.points)).map(run => strip(drape(run, 0.45, 2), 0.3)));
  const mat = widen(
    new THREE.MeshStandardMaterial({
      map: trackTexture(palette),
      roughness: 0.95,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  const mesh = new THREE.Mesh(geo, mat);
  return mesh;
}
