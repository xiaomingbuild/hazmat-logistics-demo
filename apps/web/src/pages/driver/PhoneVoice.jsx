// Voice reminders received on the road (segment warnings, fatigue reminders).
import React from 'react';
import {SoundOutlined} from '@ant-design/icons';
import {formatTime} from '../../domain/time.mjs';

export function PhoneVoice({state, driver}) {
  const logs = state.voiceLogs.filter(v => v.driverId === driver.id);
  return (
    <div className="phone-page">
      <h6 className="phone-title">语音提醒记录</h6>
      {!logs.length && <p className="phone-empty">暂无语音提醒。行驶中进入事故多发路段、人员密集区域时会自动播报。</p>}
      <ul className="phone-voice">
        {logs.map(v => (
          <li key={v.id}>
            <SoundOutlined aria-hidden="true" />
            <div>
              <span>{v.text}</span>
              <small>
                {formatTime(v.time)} · {v.kind}
              </small>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
