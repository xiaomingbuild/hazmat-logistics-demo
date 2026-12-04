// Today's alerts by type as a ring, with a legend that states every count, so
// the colours only tell the slices apart.
import React from 'react';

const R = 42;
const C = 2 * Math.PI * R;

export function AlarmTypeDonut({types}) {
  const total = types.reduce((s, t) => s + t.value, 0);
  let offset = 0;
  return (
    <section className="dsp-panel dsp-donut">
      <h2>今日报警类型</h2>
      <div className="dsp-donut-body">
        <svg viewBox="0 0 110 110" role="img" aria-label={`今日报警 ${total} 起，按类型分布`}>
          <circle className="dsp-donut-track" cx="55" cy="55" r={R} />
          {types.map((t, i) => {
            const len = total ? (t.value / total) * C : 0;
            const seg = (
              <circle
                key={t.name}
                className={`dsp-donut-seg is-c${i + 1}`}
                cx="55"
                cy="55"
                r={R}
                strokeDasharray={`${Math.max(0, len - 1.5)} ${C}`}
                strokeDashoffset={-offset}
              />
            );
            offset += len;
            return seg;
          })}
          <text className="dsp-donut-total" x="55" y="56" textAnchor="middle">
            {total}
          </text>
          <text className="dsp-donut-unit" x="55" y="72" textAnchor="middle">
            起
          </text>
        </svg>
        <ul className="dsp-legend">
          {types.map((t, i) => (
            <li key={t.name}>
              <i className={`is-c${i + 1}`} aria-hidden="true" />
              <span>{t.name}</span>
              <strong>{t.value}</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
