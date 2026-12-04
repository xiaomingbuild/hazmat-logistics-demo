// County situation map for the dispatch screen: each county shaded by vehicles on
// the road (four steps), with its on-road and alert counts written on it and a
// beacon where alerts are open today. Vehicles from outside the city are noted
// in a corner. Clicking a county opens the live monitor.
import React from 'react';
import {DISTRICT_SHAPES, polygonPath} from '../../domain/geo.mjs';
import {CITY, viewBoxOf} from '../../domain/projection.mjs';

const VIEW = viewBoxOf(CITY);
const STEPS = 4;

export function DistrictLiveMap({rows, onOpen}) {
  const byName = Object.fromEntries(rows.map(r => [r.name, r]));
  const outside = byName['区外车辆'];
  const max = Math.max(1, ...DISTRICT_SHAPES.map(d => byName[d.name]?.moving || 0));
  const step = n => Math.min(STEPS, 1 + Math.floor((n / max) * (STEPS - 0.01)));
  return (
    <section className="dsp-panel dsp-live-map">
      <h2>
        县区态势
        <small>颜色越亮在途越多</small>
      </h2>
      <svg viewBox={VIEW} role="img" aria-label="示例市县区在途与报警">
        {DISTRICT_SHAPES.map(d => {
          const r = byName[d.name] || {moving: 0, alarms: 0};
          const [x, y] = d.label;
          return (
            <g
              key={d.name}
              className={`dsp-county is-s${step(r.moving)}`}
              role="button"
              tabIndex={0}
              onClick={() => onOpen('monitor')}
              onKeyDown={e => e.key === 'Enter' && onOpen('monitor')}
            >
              <title>{`${d.name}：在途 ${r.moving} 辆，今日报警 ${r.alarms} 起`}</title>
              <path d={polygonPath(d.points)} />
              {r.alarms > 0 && <circle className="dsp-county-beacon" cx={x} cy={y + 62} r="18" />}
              <text className="dsp-county-name" x={x} y={y - 20} textAnchor="middle">
                {d.name}
              </text>
              <text className="dsp-county-num" x={x} y={y + 26} textAnchor="middle">
                在途 {r.moving} · 报警 {r.alarms}
              </text>
            </g>
          );
        })}
      </svg>
      {outside && (
        <span className="dsp-live-map-note">
          区外车辆 在途 {outside.moving} 辆 · 报警 {outside.alarms} 起
        </span>
      )}
    </section>
  );
}
