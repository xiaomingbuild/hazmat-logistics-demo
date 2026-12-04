// The terrain: a synthetic relief (scripts/fake-terrain.mjs), layer-tinted (the
// river's water is part of the baked ground), with the generated roads,
// railways and accident segments placed on it.
import * as THREE from 'three';
import {HOTSPOTS, ROADS} from '../../domain/geo.mjs';
import {coreWeight, metresAtReal, metresToWorld, realToWorld, terrainMeta, worldToReal} from './coords.mjs';
import {groundTexture} from './ground-texture.js';
import {glowLine} from './glow.js';
import {fadeEdges} from './edge-fade.js';
import {createRailways, createRoadNetwork} from './road3d.js';
import {RAILWAYS} from '../../domain/road-network.mjs';

// The outer terrain over the whole bounding box.
function heightField(palette) {
  const {bbox, width, height} = terrainMeta();
  const [x0, , z0] = realToWorld([bbox.west, bbox.north]);
  const [x1, , z1] = realToWorld([bbox.east, bbox.south]);
  // About 1.5 km between vertices: the detail is in the baked picture, the
  // mesh only carries the relief.
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, Math.round(width / 1.5), Math.round(height / 1.5));
  geo.rotateX(-Math.PI / 2);
  geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const [lon, lat] = worldToReal(pos.getX(i), pos.getZ(i));
    // Inside the core corridor the fine mesh covers this one.
    pos.setY(i, metresToWorld(metresAtReal(lon, lat)) - (coreWeight(lon, lat) > 0.99 ? 3 : 0));
  }
  geo.computeVertexNormals();
  // Tints, haze and gully shading are baked into the picture; the edge melts
  // into the sky colour in the shader, after lighting, so it matches the floor.
  const material = fadeEdges(
    new THREE.MeshStandardMaterial({map: groundTexture('outer'), roughness: 0.95, metalness: 0}),
    {x0, x1, z0, z1},
    palette.sky,
  );
  const land = new THREE.Mesh(geo, material);
  land.receiveShadow = true;
  // A wide sky-coloured floor under the edge, so the end of the data never shows.
  // Fogged like the land, so it fades into the same haze as the sky.
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8000, 8000), new THREE.MeshBasicMaterial({color: palette.sky}));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -4.5;
  return [land, floor];
}

export function createTerrain(palette) {
  const terrain = new THREE.Group();
  heightField(palette).forEach(m => terrain.add(m));
  terrain.add(createRoadNetwork(palette, ROADS));
  terrain.add(createRailways(palette, RAILWAYS));
  for (const h of HOTSPOTS)
    terrain.add(glowLine(h.points, {color: palette.hotspot, radius: 1.1, lift: 1.3, opacity: 0.8}));
  // The downtown no-entry zone stays on the flat map only (gate item A14).
  return terrain;
}
