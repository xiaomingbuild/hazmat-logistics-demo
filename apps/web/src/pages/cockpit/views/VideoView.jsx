// Video online (视频在线): pick an in-transit vehicle; its route and track on the
// map beside six video channels (simulated pictures, no real streams).
import React, {useMemo, useState} from 'react';
import {SchematicMap} from '../../../components/map/SchematicMap.jsx';
import {CodeBadge} from '../../../components/CodeBadge.jsx';
import {Panel} from '../ScreenPanels.jsx';
import {buildTrack, cursorAt} from '../../../domain/track.mjs';
import {personName} from '../../../domain/lookup.mjs';
import {mediumName} from '../../../domain/catalog.mjs';

const CHANNELS = ['驾驶员', '驾驶室', '车前', '车后', '环视左', '环视右'];
const OPEN = new Set(['待处置', '处置中']);

function VideoPane({name, vehicle, time}) {
  return (
    <div className="wall-video" role="img" aria-label={`${name}（模拟画面）`}>
      <span className="wall-video-name">{name}</span>
      <span className="wall-video-stamp">
        {time.slice(0, 10)} {time.slice(11, 16)} · {vehicle.plate} · {vehicle.speed || 0} km/h
      </span>
      <span className="wall-video-mock">模拟画面</span>
    </div>
  );
}

export function VideoView({state, initialId}) {
  const candidates = useMemo(() => {
    const open = new Set(state.alarms.filter(a => OPEN.has(a.status)).map(a => a.vehicleId));
    const moving = state.vehicles.filter(v => v.state === '在途' && v.local);
    return [...moving.filter(v => open.has(v.id)), ...moving.filter(v => !open.has(v.id))].slice(0, 14);
  }, [state.vehicles, state.alarms]);
  const [id, setId] = useState(initialId || candidates[0]?.id);
  const vehicle = state.vehicles.find(v => v.id === id) || candidates[0];
  if (!vehicle) return <p className="wall-empty">当前无在途车辆</p>;
  const track = buildTrack(state, vehicle);
  const wb = state.waybills.find(w => w.vehicleId === vehicle.id && w.status === '在途');
  const cursor = track ? cursorAt(track, 1) : null;
  return (
    <div className="wall-video-view">
      <div className="wall-chips" role="group" aria-label="选择车辆">
        {candidates.map(v => (
          <button
            key={v.id}
            type="button"
            className={v.id === vehicle.id ? 'is-active' : ''}
            onClick={() => setId(v.id)}
          >
            {v.plate} <CodeBadge code={v.code} />
          </button>
        ))}
      </div>
      <Panel title={`运行线路 · ${vehicle.plate}`} className="wall-video-map">
        <SchematicMap
          vehicles={
            cursor
              ? [{id: vehicle.id, plate: vehicle.plate, code: vehicle.code, ...cursor, selected: true, showLabel: true}]
              : []
          }
          routeIds={[vehicle.routeId]}
          track={track && {travelled: track.travelled, alarms: track.alarms, deviation: track.deviation}}
          legend={false}
          label={`${vehicle.plate} 运行线路示意`}
        />
        <p className="wall-note">
          {wb
            ? `${wb.no} · ${mediumName(wb.mediumId)} ${wb.quantity} 吨 · 驾驶员 ${personName(state, wb.driverId)} · ${wb.routeName}`
            : '当前无在途运单'}
        </p>
      </Panel>
      <Panel title="实时监控 · 6 路视频（模拟画面，未接入视频流）" className="wall-video-grid">
        <div className="wall-videos">
          {CHANNELS.map(name => (
            <VideoPane key={name} name={name} vehicle={vehicle} time={state.now} />
          ))}
        </div>
      </Panel>
    </div>
  );
}
