// Camera flights between the preset views. The look-at point glides to the new
// target while the camera moves round it in distance / tilt / heading (heading
// the short way round), lifted a little in the middle of a long hop: the view
// always faces the ground and never swings through the sky. Duration grows
// with the distance. A drag or zoom by the user ends the flight at once.
import * as THREE from 'three';

const TIME = {min: 1.2, max: 2.4, perUnit: 1 / 500};
const LIFT = 0.35; // extra distance mid-flight, as a share of the hop

const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

function orbitOf(position, target) {
  const s = new THREE.Spherical().setFromVector3(new THREE.Vector3().subVectors(position, target));
  return {radius: s.radius, phi: s.phi, theta: s.theta};
}

export function createFlight(camera, controls) {
  let flight = null;
  const offset = new THREE.Vector3(),
    sph = new THREE.Spherical();

  return {
    get active() {
      return Boolean(flight);
    },
    // to: {position: [x, y, z], target: [x, y, z]}
    start(to, instant = false) {
      const target = new THREE.Vector3(...to.target);
      const position = new THREE.Vector3(...to.position);
      if (instant) {
        camera.position.copy(position);
        controls.target.copy(target);
        flight = null;
        return;
      }
      // Settle any glide left from the user's last drag before taking over.
      const damping = controls.enableDamping;
      controls.enableDamping = false;
      controls.update();
      controls.enableDamping = damping;
      const from = {target: controls.target.clone(), orbit: orbitOf(camera.position, controls.target)};
      const end = {target, orbit: orbitOf(position, target)};
      // Heading the short way round.
      let dTheta = end.orbit.theta - from.orbit.theta;
      dTheta -= Math.round(dTheta / (2 * Math.PI)) * 2 * Math.PI;
      const hop = from.target.distanceTo(target);
      const time = Math.min(TIME.max, Math.max(TIME.min, TIME.min + hop * TIME.perUnit));
      flight = {from, end, dTheta, hop, time, t: 0};
    },
    cancel() {
      flight = null;
    },
    // Advances the flight; false once there is none.
    step(dt) {
      if (!flight) return false;
      const f = flight;
      f.t = Math.min(1, f.t + dt / f.time);
      const k = ease(f.t);
      controls.target.lerpVectors(f.from.target, f.end.target, k);
      const lift = Math.sin(Math.PI * k) * f.hop * LIFT;
      sph.set(
        f.from.orbit.radius + (f.end.orbit.radius - f.from.orbit.radius) * k + lift,
        Math.min(controls.maxPolarAngle, f.from.orbit.phi + (f.end.orbit.phi - f.from.orbit.phi) * k),
        f.from.orbit.theta + f.dTheta * k,
      );
      camera.position.copy(controls.target).add(offset.setFromSpherical(sph));
      camera.lookAt(controls.target);
      if (f.t >= 1) flight = null;
      return true;
    },
  };
}
