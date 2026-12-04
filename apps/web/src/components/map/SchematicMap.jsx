// Hand-drawn schematic of the fictional demo region (no real map tiles, works offline). Always
// labelled as a schematic that does not represent real geography or scale.
import React from 'react';
import {MAP_SIZE} from '../../domain/geo.mjs';
import {DistrictLayer, PlaceLayer, ResourceLayer, RoadLayer, ZoneLayer} from './BaseLayers.jsx';
import {RouteLayer, TrackLayer, VehicleLayer} from './VehicleLayer.jsx';

export const MAP_NOTE = '示意图，不代表真实地理位置和比例';

function Legend({showResources}) {
  return (
    <ul className="map-legend" aria-label="图例">
      <li>
        <span className="legend-swatch code-green" />
        绿码车辆
      </li>
      <li>
        <span className="legend-swatch code-yellow" />
        黄码车辆
      </li>
      <li>
        <span className="legend-swatch code-red" />
        红码车辆
      </li>
      <li>
        <span className="legend-swatch legend-alarm" />
        未处置报警
      </li>
      <li>
        <span className="legend-swatch legend-hotspot" />
        事故多发路段
      </li>
      <li>
        <span className="legend-swatch legend-forbidden" />
        禁行区
      </li>
      {showResources && (
        <li>
          <span className="legend-swatch legend-resource" />
          应急资源
        </li>
      )}
    </ul>
  );
}

export function SchematicMap({
  vehicles = [],
  onVehicleClick,
  routeIds,
  track,
  showResources = false,
  dark = false,
  legend = true,
  label = '示例市危险货物运输示意地图',
  onMapClick,
  viewBox = `0 0 ${MAP_SIZE.width} ${MAP_SIZE.height}`,
  align = 'xMidYMid',
  children,
}) {
  // Clicks are reported in canvas coordinates (used to draw fences).
  const click = e => {
    const svg = e.currentTarget;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    onMapClick([Math.round(p.x), Math.round(p.y)]);
  };
  return (
    <figure className={`schematic-map${dark ? ' map-dark' : ''}`}>
      <svg
        viewBox={viewBox}
        preserveAspectRatio={`${align} meet`}
        role="group"
        aria-label={label}
        className={onMapClick ? 'is-drawing' : undefined}
        onClick={onMapClick ? click : undefined}
      >
        <DistrictLayer />
        <ZoneLayer />
        <RoadLayer />
        <RouteLayer routeIds={routeIds} />
        <PlaceLayer />
        {showResources && <ResourceLayer />}
        <TrackLayer track={track} />
        <VehicleLayer vehicles={vehicles} onVehicleClick={onVehicleClick} />
        {children}
      </svg>
      <figcaption className="map-caption">
        {legend && <Legend showResources={showResources} />}
        <span className="map-note">{MAP_NOTE}</span>
      </figcaption>
    </figure>
  );
}
