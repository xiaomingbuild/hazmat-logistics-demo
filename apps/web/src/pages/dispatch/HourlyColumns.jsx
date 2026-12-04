// Today's waybills and alerts per hour as paired columns, up to a few hours past
// the demo clock (those hours empty). The current hour pulses. A row of day totals
// sits under the chart.
import React from 'react';

const W = 520;
const H = 290;
const PAD = {left: 30, right: 8, top: 12, bottom: 24};

function dayTotals(hours) {
  const past = hours.filter(h => !h.future);
  const waybills = past.reduce((n, h) => n + h.waybills, 0);
  const alarms = past.reduce((n, h) => n + h.alarms, 0);
  const top = key => past.reduce((a, h) => (h[key] > a[key] ? h : a), past[0] ?? {hour: 0, [key]: 0});
  const peak = top('waybills');
  const alarmPeak = top('alarms');
  return [
    {label: '累计运单', value: waybills, unit: '单'},
    {label: '累计报警', value: alarms, unit: '起'},
    {label: '运单高峰', value: `${peak.hour}时`, unit: `${peak.waybills} 单`},
    {label: '报警高峰', value: `${alarmPeak.hour}时`, unit: `${alarmPeak.alarms} 起`},
  ];
}

export function HourlyColumns({hours: day}) {
  // From midnight to a few hours past the demo clock (at least half the day).
  const nowHour = day.filter(h => !h.future).at(-1)?.hour ?? 0;
  const hours = day.slice(0, Math.max(12, nowHour + 4));
  const max = Math.max(1, ...hours.flatMap(h => [h.waybills, h.alarms]));
  const plotH = H - PAD.top - PAD.bottom;
  const step = (W - PAD.left - PAD.right) / hours.length;
  const y = v => PAD.top + plotH - (v / max) * plotH;
  const now = nowHour;
  const ticks = [0, Math.round(max / 2), max];
  return (
    <section className="dsp-panel dsp-hourly">
      <h2>
        今日逐小时运单与报警
        <span className="dsp-key">
          <i className="is-waybill" aria-hidden="true" />
          运单
          <i className="is-alarm" aria-hidden="true" />
          报警
        </span>
      </h2>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="今日逐小时运单与报警">
        {ticks.map(t => (
          <g key={t} className="dsp-axis">
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} />
            <text x={PAD.left - 6} y={y(t) + 4} textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        {hours.map((h, i) => {
          const x = PAD.left + i * step;
          const bw = step * 0.34;
          return (
            <g key={h.hour} className={`dsp-hour${h.future ? ' is-future' : ''}${h.hour === now ? ' is-now' : ''}`}>
              <title>{`${h.hour} 时：运单 ${h.waybills} 单，报警 ${h.alarms} 起`}</title>
              <rect
                className="is-waybill"
                x={x + step * 0.14}
                y={y(h.waybills)}
                width={bw}
                height={y(0) - y(h.waybills)}
              />
              <rect className="is-alarm" x={x + step * 0.52} y={y(h.alarms)} width={bw} height={y(0) - y(h.alarms)} />
              {h.hour % 2 === 0 && (
                <text className="dsp-axis-label" x={x + step / 2} y={H - 6} textAnchor="middle">
                  {`${h.hour}时`}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <ul className="dsp-hourly-totals">
        {dayTotals(hours).map(t => (
          <li key={t.label}>
            <small>{t.label}</small>
            <strong>{t.value}</strong>
            <small>{t.unit}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}
