// The 3D scene and its render loop. Built once and kept: closing the 3D view
// only detaches it from the page and stops drawing, so opening it again is
// immediate. Only a lost graphics context throws it away. React calls
// createScene (attach) and then update / setView / setCruise / dispose (detach).
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {readPalette} from './palette.js';
import {showGroup} from './labels3d.js';
import {buildWorld, renderers, views} from './scene-setup.js';
import {createFlight} from './camera-flight.js';

export {webglAvailable} from './scene-setup.js';

// Cruise: a slow turn round the corridor (about 2.5 minutes a circle); the
// user can still zoom and drag while it turns.
const CRUISE = {speed: 0.4, radius: 330, height: 210};

let kept = null;

function pickOnClick(css, camera, vehicles, state) {
  const down = {x: 0, y: 0};
  const raycaster = new THREE.Raycaster();
  css.domElement.addEventListener('pointerdown', e => Object.assign(down, {x: e.clientX, y: e.clientY}));
  css.domElement.addEventListener('pointerup', e => {
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
    const r = css.domElement.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 2 - 1,
      y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(new THREE.Vector2(x, y), camera);
    const id = vehicles.pick(raycaster);
    if (id) state.handlers.onVehicle?.(id);
  });
}

function build() {
  const palette = readPalette();
  const scene = new THREE.Scene();
  const v = views();
  const VIEWS = {city: v.city, river: v.river, park: v.parkView};
  const {labels, vehicles} = buildWorld(scene, palette, v.park);
  const camera = new THREE.PerspectiveCamera(36, 1, 1, 6000);
  const {gl, css} = renderers();
  const controls = new OrbitControls(camera, css.domElement);
  Object.assign(controls, {enableDamping: true, maxPolarAngle: Math.PI * 0.45, minDistance: 40, maxDistance: 1500});
  controls.autoRotateSpeed = CRUISE.speed;
  const animate = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const state = {frame: 0, container: null, handlers: {}, lost: false};
  const flight = createFlight(camera, controls);
  const fly = (to, instant) => flight.start(to, instant);
  const [cx, , cz] = v.corridor;
  const cruiseStart = {position: [cx, CRUISE.height, cz + CRUISE.radius], target: [cx, 20, cz]};
  fly(VIEWS.river, true);

  const resize = () => {
    const {clientWidth: w, clientHeight: h} = state.container || {};
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    gl.setSize(w, h);
    css.setSize(w, h);
  };
  const observer = new ResizeObserver(resize);
  pickOnClick(css, camera, vehicles, state);
  // If the graphics card drops the 3D context, say so and build anew next time.
  gl.domElement.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    state.lost = true;
    state.handlers.onLost?.();
  });

  let last = performance.now();
  const tick = () => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    return dt;
  };
  // Full frame rate while the user moves the camera or a flight / cruise is on;
  // otherwise about 30 frames a second is plenty for slowly moving trucks.
  let interacting = false;
  controls.addEventListener('start', () => {
    interacting = true;
    flight.cancel(); // the user takes over
  });
  controls.addEventListener('end', () => (interacting = false));
  let since = 0;
  const loop = () => {
    state.frame = requestAnimationFrame(loop);
    const dt = tick();
    since += dt;
    const busy = interacting || flight.active || controls.autoRotate;
    if (!busy && since < 1 / 30) return;
    // While flying to a view the camera is driven by the flight, not the orbit.
    if (!flight.step(since)) controls.update(since);
    vehicles.tick(since, animate, camera);
    since = 0;
    gl.render(scene, camera);
    css.render(scene, camera);
  };
  // Shaders compile in the background (where the browser supports it) so the
  // first frame does not freeze the page; once per kept scene.
  const compiled = gl.compileAsync(scene, camera).catch(() => {});

  const api = {
    attach(container, handlers) {
      Object.assign(state, {container, handlers});
      container.append(gl.domElement, css.domElement);
      observer.observe(container);
      resize();
      tick();
      gl.shadowMap.needsUpdate = true;
      compiled.then(() => state.container === container && !state.frame && loop());
    },
    detach() {
      cancelAnimationFrame(state.frame);
      observer.disconnect();
      gl.domElement.remove();
      css.domElement.remove();
      Object.assign(state, {frame: 0, container: null, handlers: {}});
    },
    destroy() {
      api.detach();
      controls.dispose();
      scene.traverse(o => {
        o.geometry?.dispose();
        [].concat(o.material || []).forEach(m => {
          m.map?.dispose();
          m.dispose();
        });
      });
      gl.dispose();
    },
    lost: () => state.lost,
    // Detach only from this container: another view may already have taken it.
    detachFrom(container) {
      if (state.container === container) api.detach();
    },
    update({vehicles: list, mode}) {
      vehicles.sync(list);
      showGroup(labels.resources, mode === 'post');
      showGroup(labels.reminders, mode === 'pre');
    },
    setView(name) {
      controls.autoRotate = false;
      fly(VIEWS[name]);
    },
    setCruise(on) {
      controls.autoRotate = on;
      if (on) fly(cruiseStart);
    },
  };
  return api;
}

// Attaches the kept scene (built on first use) to a container.
export function createScene(container, handlers) {
  if (kept?.lost()) {
    kept.destroy();
    kept = null;
  }
  kept ||= build();
  const scene = kept;
  scene.detach();
  scene.attach(container, handlers);
  return {
    update: s => scene.update(s),
    setView: name => scene.setView(name),
    setCruise: on => scene.setCruise(on),
    dispose: () => scene.detachFrom(container),
  };
}

// Warms up the 3D view in idle time: code, terrain and the scene itself, so
// opening it later only attaches what is already built.
export function prepareScene() {
  if (!kept) kept = build();
}
