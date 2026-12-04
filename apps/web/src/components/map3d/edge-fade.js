// Fades a ground material into the sky colour over a band at the edge of its
// rectangle, so the end of the elevation data melts into the haze instead of
// stopping on a straight line. The blend happens before tone mapping, so the
// faded edge matches the sky-coloured floor under it exactly.
import * as THREE from 'three';

export function fadeEdges(material, {x0, x1, z0, z1}, color, band = 0.14) {
  const bounds = new THREE.Vector4(Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1));
  const width = new THREE.Vector2(Math.abs(x1 - x0) * band, Math.abs(z1 - z0) * band);
  const edge = new THREE.Color(color);
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, {
      uFadeBounds: {value: bounds},
      uFadeBand: {value: width},
      uFadeColor: {value: edge},
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFadeXZ;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvFadeXZ = (modelMatrix * vec4(transformed, 1.0)).xz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec2 vFadeXZ;\nuniform vec4 uFadeBounds;\nuniform vec2 uFadeBand;\nuniform vec3 uFadeColor;',
      )
      .replace(
        '#include <tonemapping_fragment>',
        `float fadeX = min(vFadeXZ.x - uFadeBounds.x, uFadeBounds.y - vFadeXZ.x) / uFadeBand.x;
float fadeZ = min(vFadeXZ.y - uFadeBounds.z, uFadeBounds.w - vFadeXZ.y) / uFadeBand.y;
float fadeK = smoothstep(0.0, 1.0, clamp(min(fadeX, fadeZ), 0.0, 1.0));
gl_FragColor.rgb = mix(uFadeColor, gl_FragColor.rgb, fadeK);
#include <tonemapping_fragment>`,
      );
  };
  material.customProgramCacheKey = () => 'edge-fade';
  return material;
}
