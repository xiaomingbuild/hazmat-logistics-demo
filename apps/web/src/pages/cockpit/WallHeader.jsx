// Video-wall header in the benchmark-city style: greeting, system title, clock and
// tools on one row; module navigation below. Screen modules switch in place;
// the last three open the full pages.
import React from 'react';
import {navigate} from '../../shell/router.js';
import {ScreenClock} from './ScreenClock.jsx';

export const WALL_VIEWS = [
  {key: 'run', label: '车辆运行'},
  {key: 'video', label: '视频在线'},
  {key: 'anomaly', label: '异常分析'},
  {key: 'score', label: '效能评价'},
  {key: 'supervise', label: '督办通知'},
];

const LINKS = [
  {page: 'costs', label: '统计数据'},
  {page: 'credit', label: '通行码'},
  {page: 'escort', label: '电子押运'},
];

export function WallHeader({view, onView, now, onTools, onExit, badge}) {
  return (
    <header className="wall-header">
      <div className="wall-header-top">
        <span className="wall-greet">【示例市交通运输局】，欢迎您！</span>
        <h1>示例市智慧物流平台 · 危险货物运输协同监管</h1>
        <div className="wall-actions">
          <ScreenClock now={now} />
          <span className="wall-demo-mark">演示数据</span>
          <button type="button" onClick={onTools}>
            演示工具
          </button>
          <button type="button" onClick={onExit}>
            退出大屏
          </button>
        </div>
      </div>
      <nav className="wall-nav" aria-label="大屏模块">
        {WALL_VIEWS.map(v => (
          <button key={v.key} type="button" className={v.key === view ? 'is-active' : ''} onClick={() => onView(v.key)}>
            {v.label}
            {v.key === 'supervise' && badge > 0 && <i className="wall-badge">{badge}</i>}
          </button>
        ))}
        {LINKS.map(l => (
          <button key={l.page} type="button" className="is-link" onClick={() => navigate(l.page)}>
            {l.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
