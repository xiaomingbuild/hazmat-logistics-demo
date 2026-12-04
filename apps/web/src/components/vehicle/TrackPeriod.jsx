// Period picker for track replay: quick ranges plus a two-handle slider over
// the trip, with distance, average speed and the alarms in the chosen period.
import React from 'react';
import {Segmented, Slider, Table, Typography} from 'antd';
import {LevelBadge} from '../LevelBadge.jsx';
import {addMinutes, minutesBetween} from '../../domain/time.mjs';

const {Text} = Typography;
const hhmm = iso => iso.slice(11, 16);

export function periodOf(track, range) {
  return {from: addMinutes(track.from, range[0]), to: addMinutes(track.from, range[1])};
}

export function TrackPeriod({track, range, onChange}) {
  const span = minutesBetween(track.from, track.until);
  const quick = [
    {label: '全程', value: 'all', range: [0, span]},
    {label: '近 1 小时', value: '60', range: [Math.max(0, span - 60), span]},
    {label: '近 30 分钟', value: '30', range: [Math.max(0, span - 30), span]},
  ];
  const current = quick.find(q => q.range[0] === range[0] && q.range[1] === range[1])?.value || null;
  return (
    <div className="track-period">
      <Segmented options={quick} value={current} onChange={v => onChange(quick.find(q => q.value === v).range)} />
      <Slider
        range
        className="track-period-slider"
        min={0}
        max={span}
        value={range}
        onChange={onChange}
        tooltip={{formatter: m => hhmm(addMinutes(track.from, m))}}
        aria-label="轨迹查询时段"
      />
      <Text>
        {hhmm(addMinutes(track.from, range[0]))} – {hhmm(addMinutes(track.from, range[1]))}
      </Text>
    </div>
  );
}

export function TrackSummary({track, seg}) {
  return (
    <Text type="secondary">
      所选时段行驶约 {seg.km} 公里，用时 {seg.minutes} 分钟，平均 {seg.avgSpeed} 公里 / 小时，报警 {seg.alarms.length}{' '}
      个。
      {track.offline ? ` 定位终端 ${hhmm(track.until)} 离线，轨迹到此中断。` : ''}
    </Text>
  );
}

export function TrackAlarms({alarms, levels}) {
  const columns = [
    {title: '时间', dataIndex: 'time', width: 80, render: hhmm},
    {title: '等级', dataIndex: 'id', width: 110, render: id => <LevelBadge level={levels[id]} />},
    {title: '报警', dataIndex: 'label'},
  ];
  return (
    <Table
      rowKey="id"
      size="small"
      pagination={false}
      columns={columns}
      dataSource={alarms}
      locale={{emptyText: '所选时段无报警'}}
    />
  );
}
