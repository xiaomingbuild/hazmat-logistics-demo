// HTML labels floating in the 3D view (no font files to bundle): districts,
// mountains, neighbouring directions, emergency resources and road
// reminder points.
import * as THREE from 'three';
import {CSS2DObject} from 'three/addons/renderers/CSS2DRenderer.js';
import {EMERGENCY_RESOURCES} from '../../domain/geo.mjs';
import {DIRECTIONS} from '../../domain/geo-landmarks.mjs';
import {countyCentres} from './boundaries3d.js';
import {reminderPoints} from '../../domain/voice-reminders.mjs';
import {heightAt, metresAtReal, metresToWorld, realToWorld, terrainMeta, toWorld} from './coords.mjs';

function label(text, className, [x, y], lift) {
  const el = document.createElement('div');
  el.className = className;
  el.textContent = text;
  const obj = new CSS2DObject(el);
  obj.position.set(...toWorld([x, y], heightAt(x, y) + lift));
  return obj;
}

// A label at a grid place (longitude, latitude), standing on the terrain.
function realLabel(text, className, [lon, lat], lift) {
  const el = document.createElement('div');
  el.className = className;
  el.textContent = text;
  const obj = new CSS2DObject(el);
  obj.position.set(...realToWorld([lon, lat], metresToWorld(metresAtReal(lon, lat)) + lift));
  return obj;
}

const group = items => {
  const g = new THREE.Group();
  items.forEach(i => g.add(i));
  return g;
};

export function createLabels() {
  const names = group([
    // County names at the centre of each real county (generated districts).
    ...countyCentres().map(c => realLabel(c.name, 'map3d-district', [c.lon, c.lat], 22)),
    ...terrainMeta().peaks.map(p => realLabel(`${p.name} ${p.m} 米`, 'map3d-direction', [p.lon, p.lat], 6)),
    ...DIRECTIONS.map(d => realLabel(`${d.name} →`, 'map3d-direction', [d.lon, d.lat], 4)),
  ]);
  const resources = group(
    EMERGENCY_RESOURCES.map(r => label(`${r.kind} · ${r.name}`, 'map3d-tag is-resource', [r.x, r.y], 8)),
  );
  const reminders = group(reminderPoints().map(p => label(`! ${p.label}`, 'map3d-tag is-reminder', [p.x, p.y], 8)));
  return {names, resources, reminders};
}

// CSS2D labels stay in the DOM when hidden through `visible`; toggle both.
export function showGroup(g, on) {
  g.visible = on;
  g.traverse(o => {
    if (o.element) o.element.style.display = on ? '' : 'none';
  });
}
