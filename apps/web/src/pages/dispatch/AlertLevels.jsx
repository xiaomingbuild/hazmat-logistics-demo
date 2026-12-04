// Today's alerts: a ring gauge of how many were handled, beside one row per
// level (icon, wording, share bar, count — never colour alone), with today's
// work orders underneath.
import React from 'react';
import {AlertOutlined, InfoCircleOutlined, WarningOutlined} from '@ant-design/icons';

const ICON = {1: InfoCircleOutlined, 2: WarningOutlined, 3: AlertOutlined};
const R = 40;
const C = 2 * Math.PI * R;

export function AlertLevels({data, onOpen}) {
  const rate = data.total ? Math.round((data.handled / data.total) * 100) : 100;
  const max = Math.max(1, ...data.levels.map(l => l.count));
  return (
    <section className="dsp-panel dsp-levels">
      <h2>
        今日预警分级
        <button type="button" className="dsp-link" onClick={() => onOpen('alerts')}>
          报警处置
        </button>
      </h2>
      <div className="dsp-levels-body">
        <svg className="dsp-gauge" viewBox="0 0 100 100" role="img" aria-label={`今日报警处置率 ${rate}%`}>
          <circle className="dsp-gauge-track" cx="50" cy="50" r={R} />
          <circle className="dsp-gauge-fill" cx="50" cy="50" r={R} strokeDasharray={`${(rate / 100) * C} ${C}`} />
          <text className="dsp-gauge-num" x="50" y="50" textAnchor="middle">
            {rate}%
          </text>
          <text className="dsp-gauge-label" x="50" y="66" textAnchor="middle">
            处置率
          </text>
        </svg>
        <ul className="dsp-level-list">
          {data.levels.map(l => {
            const Icon = ICON[l.level];
            return (
              <li key={l.level} className={`is-l${l.level}`}>
                <Icon aria-hidden="true" />
                <span className="dsp-level-name">
                  {l.name}·{l.label}
                </span>
                <span className="dsp-level-bar" aria-hidden="true">
                  <span style={{width: `${(l.count / max) * 100}%`}} />
                </span>
                <strong>{l.count}</strong>
              </li>
            );
          })}
        </ul>
      </div>
      <p className="dsp-levels-foot">
        已处置 {data.handled} / {data.total} 起 · 今日工单 {data.orders} 件，已办结 {data.ordersClosed} 件
      </p>
    </section>
  );
}
