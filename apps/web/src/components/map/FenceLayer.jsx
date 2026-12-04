// Drawn electronic fences (the built-in no-entry zone is drawn by ZoneLayer),
// plus the polygon being drawn. Each fence is labelled with its name and kind.
import React from 'react';
import {linePath, polygonPath} from '../../domain/geo.mjs';

const KIND_CLASS = {禁行区: 'is-forbidden', 限速区: 'is-speed', 禁停区: 'is-nostop', 园区围栏: 'is-park'};

// Name above the fence's top edge, centred, so it clears nearby labels.
function labelAt(points) {
  const top = Math.min(...points.map(p => p[1]));
  const xs = points.map(p => p[0]);
  return {x: (Math.min(...xs) + Math.max(...xs)) / 2, y: top - 6};
}

export function FenceLayer({fences = [], selectedId, draft = []}) {
  return (
    <g className="map-fences">
      {fences
        .filter(f => !f.builtIn && f.enabled)
        .map(f => (
          <g key={f.id} className={`map-fence ${KIND_CLASS[f.kind]}${f.id === selectedId ? ' is-selected' : ''}`}>
            <path d={polygonPath(f.points)} />
            <text {...labelAt(f.points)} textAnchor="middle">
              {f.name}（{f.kind}）
            </text>
          </g>
        ))}
      {draft.length > 0 && (
        <g className="map-fence is-draft">
          <path d={draft.length > 2 ? polygonPath(draft) : linePath(draft)} />
          {draft.map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r={5} />
          ))}
        </g>
      )}
    </g>
  );
}
