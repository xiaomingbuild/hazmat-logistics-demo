// Five video channels as placeholders: no real streams are connected.
import React from 'react';
import {VideoCameraOutlined} from '@ant-design/icons';

const CHANNELS = ['驾驶员', '驾驶室', '车前', '环左', '环右'];

export function VideoGrid({online}) {
  return (
    <div className="video-grid" aria-label="车载视频（模拟画面）">
      {CHANNELS.map(name => (
        <div key={name} className={`video-cell${online ? '' : ' is-offline'}`}>
          <VideoCameraOutlined aria-hidden="true" />
          <span>{name}</span>
          <small>{online ? '模拟画面' : '视频离线'}</small>
        </div>
      ))}
    </div>
  );
}
