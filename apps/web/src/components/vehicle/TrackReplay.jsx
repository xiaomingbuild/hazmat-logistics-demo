// Track replay with a time-period query: the vehicle moves along the part of
// its track in the chosen period; alert points are marked and a deviation from
// the reported route is drawn in red.
import React, {useEffect, useState} from 'react';
import {Button, Empty, Modal, Typography} from 'antd';
import {PauseOutlined, PlayCircleOutlined} from '@ant-design/icons';
import {tokens} from '../../../design-system/theme.jsx';
import {SchematicMap} from '../map/SchematicMap.jsx';
import {TrackAlarms, TrackPeriod, TrackSummary, periodOf} from './TrackPeriod.jsx';
import {buildTrack, trackSegment} from '../../domain/track.mjs';
import {minutesBetween} from '../../domain/time.mjs';

const {Text} = Typography;
const STEP = 0.02;

function useReplay() {
  const [f, setF] = useState(1);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return undefined;
    const timer = setInterval(() => setF(v => (v >= 1 ? 1 : v + STEP)), 120);
    return () => clearInterval(timer);
  }, [playing]);
  useEffect(() => {
    if (f >= 1) setPlaying(false);
  }, [f]);
  const toggle = () => {
    if (!playing && f >= 1) setF(0);
    setPlaying(p => !p);
  };
  return {f, playing, toggle, reset: () => setF(1)};
}

function Replay({state, vehicle, track}) {
  const [range, setRange] = useState([0, minutesBetween(track.from, track.until)]);
  const {f, playing, toggle, reset} = useReplay();
  const period = periodOf(track, range);
  const seg = trackSegment(track, period.from, period.to);
  const n = Math.max(1, Math.round(f * seg.travelled.length));
  const travelled = seg.travelled.slice(0, Math.max(2, n));
  const [x, y] = travelled.at(-1) || track.travelled[0];
  const until = track.times[track.travelled.indexOf(travelled.at(-1))] || period.to;
  const alarms = seg.alarms.filter(a => a.time <= until);
  const shown = {travelled, alarms, deviation: alarms.some(a => a.type === '偏离路线') ? track.deviation : []};
  const levels = Object.fromEntries(state.alarms.filter(a => a.vehicleId === vehicle.id).map(a => [a.id, a.level]));
  return (
    <div className="section-stack">
      <div className="track-toolbar">
        <TrackPeriod
          track={track}
          range={range}
          onChange={r => {
            setRange(r);
            reset();
          }}
        />
        <Button type="primary" icon={playing ? <PauseOutlined /> : <PlayCircleOutlined />} onClick={toggle}>
          {playing ? '暂停' : '播放所选时段'}
        </Button>
      </div>
      <TrackSummary track={track} seg={seg} />
      <SchematicMap
        vehicles={[{id: vehicle.id, plate: vehicle.plate, code: vehicle.code, x, y, selected: true, showLabel: true}]}
        routeIds={[vehicle.routeId]}
        track={shown}
        legend={false}
        label={`${vehicle.plate} 轨迹回放示意`}
      />
      <Text type="secondary">
        报备路线：{track.routeName}。虚线为报备路线，实线为实际轨迹；三角为报警点；红色为偏离报备路线路段。
      </Text>
      <TrackAlarms alarms={seg.alarms} levels={levels} />
    </div>
  );
}

export function TrackReplay({state, vehicle, open, onClose}) {
  const track = vehicle && buildTrack(state, vehicle);
  return (
    <Modal
      title={`轨迹查询与回放 · ${vehicle?.plate || ''}`}
      open={open}
      onCancel={onClose}
      footer={null}
      width={tokens.overlay.full}
      destroyOnHidden
    >
      {track ? (
        <Replay state={state} vehicle={vehicle} track={track} />
      ) : (
        <Empty description="车辆当前不在途，暂无可回放的轨迹" />
      )}
    </Modal>
  );
}
