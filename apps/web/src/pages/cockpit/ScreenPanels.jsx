// Command-centre side panels: today's overview, code and risk distribution, and
// the live alert stream.
import React from 'react';
import {navigate} from '../../shell/router.js';
import {LevelBadge} from '../../components/LevelBadge.jsx';
import {formatTime} from '../../domain/time.mjs';

export function Panel({title, children, className = '', extra}) {
  return (
    <section className={`screen-panel ${className}`}>
      <h3>
        {title}
        {extra && <span className="screen-panel-extra">{extra}</span>}
      </h3>
      {children}
    </section>
  );
}

export function OverviewPanel({o}) {
  const tiles = [
    ['接入车辆', o.vehicles, '辆'],
    ['在线率', o.onlineRate, '%'],
    ['在途车辆', o.inTransit, '辆'],
    ['今日运单', o.waybills, '单'],
    ['今日报警', o.alarms, '条'],
    ['报警处置率', o.handledRate, '%'],
  ];
  return (
    <Panel title="今日概况">
      <div className="screen-tiles">
        {tiles.map(([label, value, unit]) => (
          <div key={label} className="screen-tile">
            <span>{label}</span>
            <strong>
              {value}
              <small>{unit}</small>
            </strong>
          </div>
        ))}
      </div>
    </Panel>
  );
}

const CODE_CLASS = {绿: 'green', 黄: 'yellow', 红: 'red'};

function CodeBar({title, counts}) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
  return (
    <div className="screen-codebar">
      <span>{title}</span>
      <div className="screen-codebar-track" aria-hidden="true">
        {Object.entries(counts).map(([code, n]) => (
          <span key={code} className={`code-${CODE_CLASS[code]}`} style={{flexGrow: n}} />
        ))}
      </div>
      <div className="screen-codebar-legend">
        {Object.entries(counts).map(([code, n]) => (
          <span key={code} className={`code-${CODE_CLASS[code]}`}>
            <i aria-hidden="true" />
            {code}码 {n}（{Math.round((n / total) * 100)}%）
          </span>
        ))}
      </div>
    </div>
  );
}

export function CodePanel({codes}) {
  return (
    <Panel title="信用码色分布">
      <CodeBar title="驾驶员" counts={codes.drivers} />
      <CodeBar title="车辆" counts={codes.vehicles} />
      <div className="screen-risk">
        <span>企业月度风险</span>
        <div>
          <b>低 {codes.risk.低}</b>
          <b>中 {codes.risk.中}</b>
          <b className="is-high">高 {codes.risk.高}</b>
        </div>
      </div>
    </Panel>
  );
}

export function AlarmStreamPanel({alarms}) {
  return (
    <Panel title="实时报警" className="screen-stream">
      <ul>
        {alarms.map(a => (
          <li key={a.id}>
            <button type="button" onClick={() => navigate('alerts', a.id)} aria-label={`查看 ${a.plate} ${a.type}报警`}>
              <LevelBadge level={a.level} />
              <span className="screen-stream-main">
                {a.plate} · {a.type}
                <small>{a.desc}</small>
              </span>
              <time>{formatTime(a.time).slice(6)}</time>
            </button>
          </li>
        ))}
        {!alarms.length && <li className="screen-empty">今日暂无报警</li>}
      </ul>
    </Panel>
  );
}

const HANDLED = new Set(['已处置', '已归档']);

// Today's alerts by level, with how many are already handled.
export function LevelPanel({state}) {
  const today = state.now.slice(0, 10);
  const alarms = state.alarms.filter(a => a.time.startsWith(today));
  return (
    <Panel title="今日报警分级处置">
      <ul className="screen-levels">
        {[1, 2, 3].map(level => {
          const list = alarms.filter(a => a.level === level);
          const done = list.filter(a => HANDLED.has(a.status)).length;
          return (
            <li key={level}>
              <LevelBadge level={level} />
              <strong>{list.length}</strong>
              <span>已处置 {done}</span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
