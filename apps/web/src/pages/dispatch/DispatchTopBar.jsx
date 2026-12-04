// Top bar of the dispatch screen: title, live state, the running demo clock, and
// the way to the classic command-centre wall and the presenter tools.
import React from 'react';
import {DesktopOutlined, ToolOutlined} from '@ant-design/icons';
import {ScreenClock} from '../cockpit/ScreenClock.jsx';

export function DispatchTopBar({now, paused, onWall, onTools}) {
  return (
    <header className="dsp-top">
      <div className="dsp-title">
        <h1>危货运输协同调度</h1>
        <span>装 → 运 → 行 → 停 → 评 · 全市一张网 · 演示数据</span>
      </div>
      <div className="dsp-top-side">
        <span className={`dsp-live${paused ? ' is-paused' : ''}`}>
          <i aria-hidden="true" />
          {paused ? '已暂停' : 'LIVE'}
        </span>
        <ScreenClock now={now} />
        <button type="button" className="dsp-btn" onClick={onWall}>
          <DesktopOutlined /> 指挥中心大屏
        </button>
        <button type="button" className="dsp-btn is-quiet" aria-label="演示工具" onClick={onTools}>
          <ToolOutlined />
        </button>
      </div>
    </header>
  );
}
