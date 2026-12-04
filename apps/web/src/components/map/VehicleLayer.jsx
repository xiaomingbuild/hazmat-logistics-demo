// Vehicles coloured by credit code, alarm rings, highlighted routes and a replay
// track. Each vehicle is a keyboard-reachable button when the map is interactive.
import React from 'react';
import {linePath, routeById} from '../../domain/geo.mjs';

const CODE_CLASS = {绿: 'green', 黄: 'yellow', 红: 'red'};

function VehicleDot({v, onClick}) {
  const label = `${v.plate}，${v.code}码${v.alarm ? '，有未处置报警' : ''}`;
  const interactive = Boolean(onClick);
  const open = () => onClick?.(v.id);
  return (
    <g
      className={`map-vehicle code-${CODE_CLASS[v.code] || 'green'}${v.selected ? ' selected' : ''}`}
      transform={`translate(${v.x} ${v.y})`}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={label}
      onClick={open}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open();
        }
      }}
    >
      <title>{label}</title>
      {v.alarm && <circle r="11" className="map-alarm-ring" />}
      {v.selected && <circle r="10" className="map-selected-ring" />}
      <circle r="5.5" className="map-vehicle-dot" />
      {v.showLabel && (
        <text x="9" y="-8" className="map-vehicle-label">
          {v.plate}
        </text>
      )}
    </g>
  );
}

export function VehicleLayer({vehicles, onVehicleClick}) {
  return (
    <g className="map-vehicles">
      {vehicles.map(v => (
        <VehicleDot key={v.id} v={v} onClick={onVehicleClick} />
      ))}
    </g>
  );
}

export function RouteLayer({routeIds = []}) {
  return (
    <g className="map-route-highlights">
      {routeIds.map(id => {
        const route = routeById(id);
        return route ? <path key={id} d={linePath(route.points)} className="map-route-highlight" /> : null;
      })}
    </g>
  );
}

// A replay track: travelled part solid, deviating part red, alarm points marked.
export function TrackLayer({track}) {
  if (!track) return null;
  const {travelled = [], deviation = [], alarms = []} = track;
  return (
    <g className="map-track">
      {travelled.length > 1 && <path d={linePath(travelled)} className="map-track-line" />}
      {deviation.length > 1 && <path d={linePath(deviation)} className="map-track-deviation" />}
      {alarms.map(a => (
        <g key={a.id} transform={`translate(${a.x} ${a.y})`} className="map-track-alarm">
          <title>{a.label}</title>
          <path d="M0 -8 L7 5 L-7 5 Z" />
        </g>
      ))}
    </g>
  );
}
