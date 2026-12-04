// Vertical bars on a zero baseline (daily trend, hour distribution). Written in
// the style of the chem-bio-erp DashboardChart: same points feed the bars and the labels.
import React from 'react';

const PAD = {left: 44, right: 12, top: 22, bottom: 34};

// width / height set the drawing's proportions so a wide panel gets a wide chart.
export function ColumnChart({
  points,
  unit,
  label,
  baseline,
  labelEvery = 1,
  dark = false,
  width = 720,
  height = 220,
  showValues = false,
}) {
  const WIDTH = width;
  const HEIGHT = height;
  const values = points.map(p => Number(p.value) || 0);
  const max = Math.max(...values, baseline || 0) || 1;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const step = (WIDTH - PAD.left - PAD.right) / Math.max(1, points.length);
  const y = v => PAD.top + plotH - (v / max) * plotH;
  const ticks = [0, max / 2, max];
  return (
    <figure className={`column-chart${dark ? ' is-dark' : ''}`}>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={label}>
        {ticks.map(t => (
          <g key={t}>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(t)} y2={y(t)} className="chart-grid" />
            <text x={PAD.left - 6} y={y(t) + 4} textAnchor="end" className="chart-tick">
              {Math.round(t * 10) / 10}
            </text>
          </g>
        ))}
        {baseline ? (
          <g>
            <line x1={PAD.left} x2={WIDTH - PAD.right} y1={y(baseline)} y2={y(baseline)} className="chart-baseline" />
            <text x={WIDTH - PAD.right} y={y(baseline) - 4} textAnchor="end" className="chart-baseline-label">
              基线 {baseline}
            </text>
          </g>
        ) : null}
        {points.map((p, i) => {
          const x = PAD.left + step * i + step * 0.15;
          const v = Number(p.value) || 0;
          return (
            <g key={p.key}>
              <rect
                x={x}
                y={y(v)}
                width={step * 0.7}
                height={Math.max(1, PAD.top + plotH - y(v))}
                rx="2"
                className="chart-bar"
              >
                <title>{`${p.label}：${p.value} ${unit}`}</title>
              </rect>
              {showValues && (
                <text x={x + step * 0.35} y={y(v) - 6} textAnchor="middle" className="chart-value">
                  {p.value}
                </text>
              )}
              {i % labelEvery === 0 && (
                <text x={x + step * 0.35} y={HEIGHT - 12} textAnchor="middle" className="chart-tick">
                  {p.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption className="chart-caption">单位：{unit}</figcaption>
    </figure>
  );
}
