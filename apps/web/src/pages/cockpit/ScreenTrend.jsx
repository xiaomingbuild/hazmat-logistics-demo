// Today's hourly trend (waybills as bars, alerts as a line, a marker at "now")
// and the district breakdown of in-transit vehicles and alerts.
import React from 'react';
import {Panel} from './ScreenPanels.jsx';

const W = 400;
const H = 150;
const PAD = {left: 26, right: 8, top: 10, bottom: 22};

export function HourTrend({hours, nowHour}) {
  const max = Math.max(1, ...hours.map(h => Math.max(h.waybills, h.alarms)));
  const step = (W - PAD.left - PAD.right) / 24;
  const plot = H - PAD.top - PAD.bottom;
  const y = v => PAD.top + plot - (v / max) * plot;
  const past = hours.filter(h => !h.future);
  const line = past.map((h, i) => `${i ? 'L' : 'M'}${PAD.left + step * (h.hour + 0.5)} ${y(h.alarms)}`).join(' ');
  return (
    <Panel title="今日运行趋势">
      <svg viewBox={`0 0 ${W} ${H}`} className="screen-trend" role="img" aria-label="今日逐小时运单与报警">
        <line x1={PAD.left} x2={W - PAD.right} y1={y(0)} y2={y(0)} className="screen-axis" />
        {past.map(h => (
          <rect
            key={h.hour}
            x={PAD.left + step * h.hour + step * 0.15}
            y={y(h.waybills)}
            width={step * 0.7}
            height={Math.max(1, y(0) - y(h.waybills))}
            className="screen-trend-bar"
          >
            <title>{`${h.hour} 时：运单 ${h.waybills}，报警 ${h.alarms}`}</title>
          </rect>
        ))}
        <path d={line} className="screen-trend-line" />
        <line
          x1={PAD.left + step * (nowHour + 1)}
          x2={PAD.left + step * (nowHour + 1)}
          y1={PAD.top}
          y2={y(0)}
          className="screen-now"
        />
        {[0, 6, 12, 18, 23].map(h => (
          <text key={h} x={PAD.left + step * (h + 0.5)} y={H - 6} textAnchor="middle" className="screen-tick">
            {h}时
          </text>
        ))}
      </svg>
      <div className="screen-legend">
        <span className="legend-bar">运单（柱）</span>
        <span className="legend-line">报警（线）</span>
        <span className="legend-now">当前时刻</span>
      </div>
    </Panel>
  );
}

export function DistrictPanel({rows}) {
  const max = Math.max(1, ...rows.map(r => Math.max(r.moving, r.alarms)));
  return (
    <Panel title="区县分布 · 在途 / 今日报警" className="screen-districts">
      <ul>
        {rows.map(r => (
          <li key={r.name}>
            <span className="screen-district-name">{r.name}</span>
            <span className="screen-district-bars" aria-hidden="true">
              <i className="is-moving" style={{width: `${(r.moving / max) * 100}%`}} />
              <i className="is-alarm" style={{width: `${(r.alarms / max) * 100}%`}} />
            </span>
            <span className="screen-district-value">
              {r.moving} / {r.alarms}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
