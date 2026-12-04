// Landmarks for the 3D view: industrial parks on the schematic canvas and
// directions to neighbouring (fictional) regions near the edge of the terrain.
import {PLACES} from './geo.mjs';

// lon / lat: the park's place on the fictional grid frame (projection.mjs);
// x / y: the same place on the map canvas. All names are invented.
export const PARKS = [
  {id: 'qiming', name: '启明开发区', x: PLACES.park.x, y: PLACES.park.y, hazmat: true, detail: true},
  {id: 'eastpark', name: '东区工业园区', x: 753.2, y: 191.7, size: 22, lon: 1.77, lat: 1.59, county: '东区'},
  {id: 'northpark', name: '中心区北园工业园区', x: 676.6, y: 255.5, size: 20, lon: 1.59, lat: 1.47, county: '中心区'},
  {id: 'westpark', name: '西区工业园区', x: 187.2, y: 319.4, size: 20, lon: 0.44, lat: 1.35, county: '西区'},
  {id: 'newpark', name: '新区工业园区', x: 719.1, y: 500.4, size: 18, lon: 1.69, lat: 1.01, county: '新区'},
  {id: 'southpark', name: '南区工业园区', x: 787.2, y: 745.3, size: 18, lon: 1.85, lat: 0.55, county: '南区'},
];

// Neighbouring regions (fictional), near the edge of the terrain.
export const DIRECTIONS = [
  {name: '北部邻市方向', lon: 1.55, lat: 1.88},
  {name: '东部邻市方向', lon: 2.5, lat: 1.0},
  {name: '西部邻省方向', lon: -0.02, lat: 1.1},
  {name: '南部邻市方向', lon: 1.75, lat: -0.09},
];
