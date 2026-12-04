// Building blocks of the 3D scene: camera views, daylight, the renderer, and
// the world (terrain, towns, roads, park, labels, vehicles).
import * as THREE from 'three';
import {CSS2DRenderer} from 'three/addons/renderers/CSS2DRenderer.js';
import {PLACES} from '../../domain/geo.mjs';
import {createTerrain} from './terrain.js';
import {createSky} from './sky3d.js';
import {createCore} from './core3d.js';
import {createTowns} from './towns3d.js';
import {createBoundaries} from './boundaries3d.js';
import {createPark} from './park3d.js';
import {createIndustry} from './industry3d.js';
import {createLabels} from './labels3d.js';
import {VehicleField} from './vehicles3d.js';
import {heightAt, realToWorld, toWorld} from './coords.mjs';

// Camera views, worked out once the terrain is loaded.
export function views() {
  const park = toWorld([PLACES.park.x, PLACES.park.y], heightAt(PLACES.park.x, PLACES.park.y));
  const city = realToWorld([1.2, 1.0]);
  // Along the river: low over the plain south-east of the city, looking
  // north-west across the valley towards 东区 and the city.
  const from = realToWorld([1.8, 1.05], 260);
  const to = realToWorld([1.6, 1.59], 0);
  const corridor = realToWorld([1.48, 1.29]);
  return {
    park,
    corridor,
    city: {position: [city[0] + 110, 540, city[2] + 600], target: [city[0] - 10, 0, city[2] - 120]},
    river: {position: from, target: to},
    parkView: {position: [park[0] + 22, park[1] + 26, park[2] + 30], target: park},
  };
}

export const webglAvailable = () => {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
};

export function lights(scene, palette) {
  // Daylight: a warm sun from the south-west, sky light from above.
  scene.add(new THREE.HemisphereLight(palette.skyTop, palette.low, 1.1));
  const moon = new THREE.DirectionalLight(palette.sun, 3);
  moon.position.set(-480, 520, 360);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, {left: -700, right: 700, top: 560, bottom: -560, far: 1800});
  scene.add(moon);
}

export function renderers() {
  const gl = new THREE.WebGLRenderer({antialias: true});
  // Capped: the whole-city view is the heaviest frame on a 4K projector.
  gl.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  // The scene stands still apart from the trucks: shadows are drawn once
  // (scene.js asks for it), not every frame.
  gl.shadowMap.enabled = true;
  gl.shadowMap.autoUpdate = false;
  gl.shadowMap.type = THREE.PCFShadowMap;
  gl.toneMapping = THREE.ACESFilmicToneMapping;
  gl.toneMappingExposure = 1;
  // No post-processing: nothing in the daylight scene glows.
  const css = new CSS2DRenderer();
  css.domElement.className = 'map3d-labels';
  return {gl, css};
}

export function buildWorld(scene, palette, at) {
  scene.background = new THREE.Color(palette.sky);
  scene.fog = new THREE.FogExp2(palette.sky, 0.00055);
  scene.add(createSky(palette));
  lights(scene, palette);
  const terrain = createTerrain(palette);
  const park = createPark(palette);
  park.position.set(...at);
  const core = createCore();
  scene.add(terrain, core, createBoundaries(palette), createTowns(palette), park, createIndustry(palette));
  const labels = createLabels();
  Object.values(labels).forEach(g => scene.add(g));
  return {terrain, park, labels, vehicles: new VehicleField(scene, palette)};
}
