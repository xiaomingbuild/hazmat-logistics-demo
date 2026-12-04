// Daylight sky: a dome fading from blue overhead to the pale horizon haze.
// Colours from the tokens. (Cloud sprites were dropped: near the horizon they
// showed as speckled patches under the bloom.)
import * as THREE from 'three';

const VS = `varying vec3 vPos; void main(){ vPos = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
// Tone-mapped like the lit scene and the fog, so the haze at the horizon is
// the same colour on both sides of the skyline; a soft rise to the blue.
const FS = `uniform vec3 top; uniform vec3 horizon; varying vec3 vPos;
void main(){
  float h = smoothstep(0.0, 0.55, normalize(vPos).y);
  gl_FragColor = vec4(mix(horizon, top, h), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createSky(palette) {
  const sky = new THREE.Group();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(3200, 32, 16),
    new THREE.ShaderMaterial({
      uniforms: {top: {value: new THREE.Color(palette.skyTop)}, horizon: {value: new THREE.Color(palette.sky)}},
      vertexShader: VS,
      fragmentShader: FS,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  sky.add(dome);
  return sky;
}
