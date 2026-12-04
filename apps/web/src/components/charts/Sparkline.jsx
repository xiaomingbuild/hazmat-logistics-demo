// A small trend line for a stat tile: no axes, the last point marked. The tile
// states the figure in words; the line only shows its shape over time.
import React from 'react';

const W = 120;
const H = 36;

export function Sparkline({points, label}) {
  if (points.length < 2) return null;
  const values = points.map(p => p.value);
  const max = Math.max(...values);
  const min = Math.min(...values);
  const x = i => (i / (points.length - 1)) * W;
  const y = v => H - 3 - ((v - min) / (max - min || 1)) * (H - 6);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join(' ');
  const last = points.at(-1);
  return (
    <svg className="sparkline" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} preserveAspectRatio="none">
      <path className="sparkline-area" d={`${line} L${W} ${H} L0 ${H} Z`} />
      <path className="sparkline-line" d={line} />
      <circle className="sparkline-dot" cx={W} cy={y(last.value)} r="2.5" />
    </svg>
  );
}
