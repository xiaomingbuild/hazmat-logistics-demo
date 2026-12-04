// A line over time with optional threshold lines (e.g. yellow / red code limits).
import React from 'react';

const W = 720;
const H = 200;
const PAD = {left: 40, right: 64, top: 14, bottom: 28};

export function LineChart({points, unit, label, thresholds = [], labelEvery = 5, min = 0}) {
  const values = points.map(p => p.value);
  const max = Math.max(...values, ...thresholds.map(t => t.value), min + 1);
  const lo = Math.min(min, ...values);
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const x = i => PAD.left + (points.length > 1 ? (i / (points.length - 1)) * plotW : plotW / 2);
  const y = v => PAD.top + plotH - ((v - lo) / (max - lo || 1)) * plotH;
  const path = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)} ${y(p.value)}`).join(' ');
  return (
    <figure className="line-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        <line x1={PAD.left} x2={W - PAD.right} y1={y(lo)} y2={y(lo)} className="chart-grid" />
        {thresholds.map(t => (
          <g key={t.label} className={`chart-threshold ${t.className || ''}`}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t.value)} y2={y(t.value)} />
            <text x={W - PAD.right + 6} y={y(t.value) + 4}>
              {t.label}
            </text>
          </g>
        ))}
        <path d={path} className="chart-line" />
        {points.map((p, i) => (
          <g key={p.key}>
            <circle cx={x(i)} cy={y(p.value)} r="3" className="chart-dot">
              <title>{`${p.label}：${p.value} ${unit}`}</title>
            </circle>
            {(i % labelEvery === 0 || i === points.length - 1) && (
              <text x={x(i)} y={H - 8} textAnchor="middle" className="chart-tick">
                {p.label}
              </text>
            )}
          </g>
        ))}
        <text x={PAD.left - 6} y={y(max) + 4} textAnchor="end" className="chart-tick">
          {max}
        </text>
      </svg>
      <figcaption className="chart-caption">单位：{unit}</figcaption>
    </figure>
  );
}
