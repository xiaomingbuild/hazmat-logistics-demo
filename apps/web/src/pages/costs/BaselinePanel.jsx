// Indicators still waiting for a baseline, with the days left to collect it
// before the end of October (after that the year-end account has no comparison).
import React from 'react';
import {ClockCircleOutlined} from '@ant-design/icons';
import {daysBetween} from '../../domain/time.mjs';

export function BaselinePanel({indicators, now}) {
  const deadline = `${now.slice(0, 4)}-10-31`;
  const left = Math.max(0, daysBetween(now.slice(0, 10), deadline));
  return (
    <section className="surface dash-card baseline-panel">
      <h3 className="dash-card-title">基线采集</h3>
      <div className="baseline-countdown">
        <ClockCircleOutlined aria-hidden="true" />
        <strong>{left}</strong>
        <span>
          天后截止
          <small>{deadline} 前须采集完成</small>
        </span>
      </div>
      <p className="dash-card-note">同比必须有上线前的基线；这两项过了 10 月无法补采，年底只能展示当期值。</p>
      <ul className="baseline-list">
        {indicators.map(ind => (
          <li key={ind.key}>
            <span>{ind.title}</span>
            <span className="baseline-now">当期 {ind.current === null ? '未出数' : `${ind.current} ${ind.unit}`}</span>
            <span className="baseline-state">基线采集中</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
