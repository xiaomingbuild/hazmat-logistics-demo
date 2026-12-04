// Map panel controls on the wall: flat / 3D, and the full-screen 3D view.
import React from 'react';
import {ExpandOutlined} from '@ant-design/icons';

export function MapSwitch({dim, onDim, onFull}) {
  return (
    <span className="map-switch">
      <span role="group" aria-label="地图维度">
        {[
          ['2d', '平面'],
          ['3d', '三维'],
        ].map(([key, text]) => (
          <button key={key} type="button" className={key === dim ? 'is-active' : ''} onClick={() => onDim(key)}>
            {text}
          </button>
        ))}
      </span>
      <button type="button" onClick={onFull}>
        <ExpandOutlined aria-hidden="true" /> 三维全屏
      </button>
    </span>
  );
}
