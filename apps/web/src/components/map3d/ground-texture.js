// A baked ground picture (scripts/bake-terrain.mjs) as a texture. Image row 0
// is north, which is where the terrain planes put texture v = 1.
import * as THREE from 'three';
import {groundImage} from './load-terrain.js';

export function groundTexture(layer) {
  const texture = new THREE.Texture(groundImage(layer));
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}
