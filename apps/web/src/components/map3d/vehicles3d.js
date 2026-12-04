// Vehicles in the 3D view: one small, neutral tanker per vehicle with a band
// in its credit-code colour, moving along its reported route. Only vehicles
// with an open alarm stand out: a size up, and at level 3 a label that states
// the alarm in words (never colour alone). Nothing glows. All trucks are two
// instanced meshes (tanker.js); each vehicle keeps an empty node that carries
// its place and, when labelled, its label.
import * as THREE from 'three';
import {CSS2DObject} from 'three/addons/renderers/CSS2DRenderer.js';
import {tankerGeometries, tankerMaterials} from './tanker.js';
import {codeColor} from './palette.js';
import {heightAt, routePose, toWorld} from './coords.mjs';
import {routeById} from '../../domain/geo.mjs';
import {spaceOut} from './spacing.mjs';

// Same pace as the flat map's drift: about 0.004 of a route every 1.5 s.
const RATE = 0.004 / 1.5;
// Tanker scale near the camera (about 280 m long — larger than life next to
// real-size towns and parks), a size up with an alarm. Further away a truck
// grows (up to GROW.max times) so it can still be seen in the city view.
const SCALE = {normal: 0.08, alarm: 0.13};
const GROW = {near: 50, max: 6};
// Trucks keep right: offset from the route's centre line (world units, near
// the camera; it grows with the truck, as the road widens with distance).
const LANE = 0.24;
const CAPACITY = 512;
const right = new THREE.Vector3();
const TRUCK_LENGTH = 14; // model units, cab to rear diamond

// Route length in world units, measured once per route.
const routeLengths = new Map();
function routeLength(id) {
  if (!routeLengths.has(id)) {
    const pts = routeById(id).points.map(p => toWorld(p));
    routeLengths.set(
      id,
      pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[2] - pts[i][2]), 0),
    );
  }
  return routeLengths.get(id);
}

// Where a moving truck is along its route, with same-way trucks kept apart.
function spacedProgress(moving) {
  const pose = (v, t) => {
    const p = routePose(v.data.routeId, t);
    const [x, , z] = toWorld([p.x, p.y]);
    return {x, z, heading: p.heading};
  };
  const trucks = moving.map(item => ({
    t: (item.data.progress + item.offset) % 1,
    length: TRUCK_LENGTH * item.base * (item.grow || 1),
    step: 1 / routeLength(item.data.routeId),
  }));
  return spaceOut(trucks, (i, t) => pose(moving[i], t));
}

function tag(text, className) {
  const el = document.createElement('div');
  el.className = className;
  el.textContent = text;
  return new CSS2DObject(el);
}

export class VehicleField {
  constructor(scene, palette) {
    this.palette = palette;
    this.group = new THREE.Group();
    this.items = new Map();
    this.order = []; // vehicles in instance order
    const geo = tankerGeometries(palette),
      mat = tankerMaterials();
    this.body = new THREE.InstancedMesh(geo.body, mat.body, CAPACITY);
    this.band = new THREE.InstancedMesh(geo.band, mat.band, CAPACITY);
    for (const mesh of [this.body, this.band]) {
      mesh.count = 0;
      mesh.frustumCulled = false; // the trucks spread over the whole city
      this.group.add(mesh);
    }
    this.colour = new THREE.Color();
    // The colour buffer exists from the start, so the shader compiles once.
    this.band.setColorAt(0, this.colour.set(palette.green));
    scene.add(this.group);
  }

  sync(list) {
    const ids = new Set(list.map(v => v.id));
    for (const [id, item] of this.items) if (!ids.has(id)) this.remove(id, item);
    for (const v of list) {
      const item = this.items.get(v.id) || this.add(v);
      item.data = v;
      this.setAlarm(item, v);
    }
    this.order = [...this.items.keys()].slice(0, CAPACITY);
    this.place();
  }

  add(v) {
    const node = new THREE.Object3D();
    this.group.add(node);
    const item = {node, data: v, offset: 0, label: null, base: SCALE.normal, shown: false, instance: -1};
    this.items.set(v.id, item);
    return item;
  }

  remove(id, item) {
    this.group.remove(item.node);
    item.label?.element.remove();
    this.items.delete(id);
  }

  setAlarm(item, v) {
    const want = Boolean(v.alarm);
    // Every alarm shows the truck a size up; level 3 (联动) adds a label in words.
    const labelled = want && v.alarmLevel >= 3;
    item.base = want ? SCALE.alarm : SCALE.normal;
    if (labelled && !item.label) {
      item.label = tag('', 'map3d-tag is-alarm');
      item.node.add(item.label);
      item.label.position.set(0, 14, 0);
    }
    if (!labelled && item.label) {
      item.node.remove(item.label);
      item.label.element.remove();
      item.label = null;
    }
    if (item.label) item.label.element.textContent = `${v.plate} · ${v.alarm}`;
  }

  place(camera) {
    const moving = [...this.items.values()].filter(i => i.data.moving && routeById(i.data.routeId));
    const spaced = spacedProgress(moving);
    moving.forEach((item, k) => (item.t = spaced[k]));
    for (const item of this.items.values()) {
      const v = item.data;
      const pose = v.moving && item.t !== undefined && routePose(v.routeId, item.t);
      const p = pose || (v.pos && {...v.pos, heading: 0});
      item.shown = Boolean(p);
      item.node.visible = item.shown;
      if (!p) continue;
      item.node.position.set(...toWorld([p.x, p.y], heightAt(p.x, p.y)));
      item.node.rotation.y = p.heading;
      // Without a camera (a data update between frames) keep the last growth.
      if (camera)
        item.grow = Math.min(GROW.max, Math.max(1, item.node.position.distanceTo(camera.position) / GROW.near));
      const grow = item.grow || 1;
      item.node.scale.setScalar(item.base * grow);
      // A moving truck drives on the right-hand side of its road.
      if (pose)
        item.node.position.add(right.set(Math.sin(p.heading), 0, Math.cos(p.heading)).multiplyScalar(LANE * grow));
    }
    this.draw();
  }

  // Writes every shown truck into the two instanced meshes.
  draw() {
    let n = 0;
    for (const id of this.order) {
      const item = this.items.get(id);
      if (!item?.shown) continue;
      item.node.updateMatrix();
      this.body.setMatrixAt(n, item.node.matrix);
      this.band.setMatrixAt(n, item.node.matrix);
      this.band.setColorAt(n, this.colour.set(codeColor(this.palette, item.data.code)));
      item.instance = n++;
    }
    this.body.count = this.band.count = n;
    this.body.instanceMatrix.needsUpdate = this.band.instanceMatrix.needsUpdate = true;
    if (this.band.instanceColor) this.band.instanceColor.needsUpdate = true;
  }

  tick(dt, animate, camera) {
    if (animate) for (const item of this.items.values()) if (item.data.moving) item.offset += RATE * dt;
    this.place(camera);
  }

  pick(raycaster) {
    this.body.boundingSphere = null; // the trucks have moved since last time
    const hit = raycaster.intersectObject(this.body, false)[0];
    if (!hit) return null;
    for (const [id, item] of this.items) if (item.shown && item.instance === hit.instanceId) return id;
    return null;
  }
}
