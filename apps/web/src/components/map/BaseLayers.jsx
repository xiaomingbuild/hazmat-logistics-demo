// Static layers of the schematic map: districts, restricted zone, roads, accident
// hotspots, towns, the park and (optionally) emergency resources.
import React from 'react';
import {
  DISTRICT_SHAPES,
  EMERGENCY_RESOURCES,
  FORBIDDEN_ZONE,
  HOTSPOTS,
  PLACES,
  ROADS,
  linePath,
  polygonPath,
} from '../../domain/geo.mjs';
import {RAILWAYS} from '../../domain/road-network.mjs';
import {TOWNSHIP_POINTS} from '../../domain/townships.mjs';

const RESOURCE_MARK = {消防: '消', 医院: '医', 救援队: '援'};
// 东区 sits only about 10 km east of 示例市区: the city's name goes on the left.
const LEFT_LABEL = new Set(['city']);

export function DistrictLayer() {
  return (
    <g className="map-districts">
      {DISTRICT_SHAPES.map(d => (
        <g key={d.name}>
          <path d={polygonPath(d.points)} className="map-district" />
          <text x={d.label[0]} y={d.label[1]} className="map-district-label">
            {d.name}
          </text>
        </g>
      ))}
    </g>
  );
}

export function ZoneLayer() {
  const [x, y] = FORBIDDEN_ZONE.points[0];
  return (
    <g className="map-zone">
      <path d={polygonPath(FORBIDDEN_ZONE.points)} className="map-forbidden" />
      <text x={x} y={y - 6} className="map-zone-label">
        禁行区
      </text>
    </g>
  );
}

export function RoadLayer() {
  return (
    <g className="map-roads">
      {RAILWAYS.map(r => (
        <g key={r.id} className="map-rail">
          <path d={linePath(r.points)} className="map-rail-bed" />
          <path d={linePath(r.points)} className="map-rail-dash" />
        </g>
      ))}
      {ROADS.map(r => (
        <path key={r.id} d={linePath(r.points)} className={`map-road map-road-${r.kind}`} />
      ))}
      {HOTSPOTS.map(h => (
        <g key={h.id}>
          <path d={linePath(h.points)} className="map-hotspot">
            <title>{h.name}</title>
          </path>
        </g>
      ))}
    </g>
  );
}

export function PlaceLayer() {
  const {park, ...towns} = PLACES;
  return (
    <g className="map-places">
      {TOWNSHIP_POINTS.map(t => (
        <circle key={`${t.x},${t.y}`} cx={t.x} cy={t.y} r={1.8} className="map-township" />
      ))}
      {Object.entries(towns).map(([key, p]) => (
        <g key={key}>
          <circle cx={p.x} cy={p.y} r={key === 'city' ? 7 : 5} className="map-town" />
          <text
            x={LEFT_LABEL.has(key) ? p.x - 10 : p.x + 10}
            y={p.y - 8}
            textAnchor={LEFT_LABEL.has(key) ? 'end' : 'start'}
            className="map-town-label"
          >
            {p.name}
          </text>
        </g>
      ))}
      <g className="map-park">
        <rect x={park.x - 16} y={park.y - 12} width="32" height="24" rx="4" />
        <text x={park.x} y={park.y + 5} textAnchor="middle" className="map-park-mark">
          园
        </text>
        <text x={park.x + 22} y={park.y + 30} className="map-park-label">
          {park.name}
        </text>
      </g>
    </g>
  );
}

export function ResourceLayer() {
  return (
    <g className="map-resources">
      {EMERGENCY_RESOURCES.map(r => (
        <g key={r.id} transform={`translate(${r.x} ${r.y})`}>
          <title>{`${r.kind} · ${r.name}`}</title>
          <rect x="-9" y="-9" width="18" height="18" rx="3" className="map-resource" />
          <text y="4" textAnchor="middle" className="map-resource-mark">
            {RESOURCE_MARK[r.kind]}
          </text>
        </g>
      ))}
    </g>
  );
}
