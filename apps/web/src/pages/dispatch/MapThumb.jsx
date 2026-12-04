// 3D-map thumbnail of the dispatch screen, drawn in the screen's own style: the
// five counties as one raised, edge-lit slab, the river, the reported
// routes with trucks driving on them and a beacon on the park. SVG only (no
// WebGL); clicking opens the full 3D view.
import React, {useMemo} from 'react';
import {ExpandOutlined} from '@ant-design/icons';
import {HOLO, HOLO_ROUTES, VIEWBOX, holoRoute} from '../../domain/holo-map.mjs';

const TRUCKS = 18;
const LAP_S = 60;
const CODE = {绿: 'green', 黄: 'yellow', 红: 'red'};

function Slab() {
  return (
    <>
      <defs>
        <linearGradient id="dsp-holo-top" x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" className="dsp-holo-stop-a" />
          <stop offset="1" className="dsp-holo-stop-b" />
        </linearGradient>
      </defs>
      <path className="dsp-holo-wall" d={HOLO.walls} />
      {HOLO.counties.map(c => (
        <path key={c.name} className="dsp-holo-county" d={c.d} />
      ))}
      {HOLO.river.map((d, i) => (
        <g key={i}>
          <path className="dsp-holo-river-glow" d={d} />
          <path className="dsp-holo-river" d={d} />
        </g>
      ))}
      {HOLO.counties.map(c => (
        <text key={c.name} className="dsp-holo-label" x={c.label[0]} y={c.label[1]} textAnchor="middle">
          {c.name}
        </text>
      ))}
    </>
  );
}

export function MapThumb({vehicles, still, onOpen}) {
  const moving = useMemo(() => vehicles.filter(v => v.state === '在途' && holoRoute(v.routeId)), [vehicles]);
  const [px, py] = HOLO.park;
  return (
    <button type="button" className="dsp-panel dsp-map" onClick={onOpen} aria-label="打开三维态势">
      <span className="dsp-map-head">
        <strong>三维态势</strong>
        <span>
          <ExpandOutlined /> 点击进入
        </span>
      </span>
      <span className={`dsp-map-stage${still ? ' is-still' : ''}`} aria-hidden="true">
        <svg className="dsp-holo" viewBox={VIEWBOX} preserveAspectRatio="xMidYMid meet">
          <Slab />
          {HOLO_ROUTES.map(r => (
            <path key={r.id} className="dsp-holo-route" d={r.d} />
          ))}
          <ellipse className="dsp-holo-beacon" cx={px} cy={py} rx="22" ry="11" />
          <ellipse className="dsp-holo-beacon is-late" cx={px} cy={py} rx="22" ry="11" />
          <circle className="dsp-holo-park" cx={px} cy={py} r="6" />
          {!still &&
            moving.slice(0, TRUCKS).map(v => (
              <circle key={v.id} className={`dsp-holo-truck is-${CODE[v.code]}`} r="5">
                <animateMotion
                  dur={`${LAP_S}s`}
                  begin={`-${(v.progress * LAP_S).toFixed(1)}s`}
                  repeatCount="indefinite"
                  path={holoRoute(v.routeId)}
                />
              </circle>
            ))}
        </svg>
        <span className="dsp-map-scan" />
      </span>
      <span className="dsp-map-foot">在途 {moving.length} 辆 · 七条报备路线 · 启明开发区</span>
    </button>
  );
}
