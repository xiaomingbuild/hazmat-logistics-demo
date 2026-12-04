// Booking board: hourly slots with capacity, the bookings in the chosen slot
// (rebook to a later slot), and the hazmat parking lot next to the park.
import React from 'react';
import {Select, Table} from 'antd';
import {useAction} from '../../shell/useAction.js';
import {useViewState} from '../../view-state.jsx';
import {parkingLot, rebook, slotBoard} from '../../domain/park-slots.mjs';
import {waybillById} from '../../domain/lookup.mjs';
import {formatTime} from '../../domain/time.mjs';

const hh = h => `${String(h).padStart(2, '0')}:00`;

function slotNote(slot) {
  if (slot.past) return '已过';
  if (slot.full) return '已约满';
  return `余 ${slot.capacity - slot.booked.length}`;
}

function SlotGrid({slots, active, onPick}) {
  return (
    <div className="slot-grid" role="list" aria-label="今日预约时段">
      {slots.map(s => (
        <button
          type="button"
          role="listitem"
          key={s.hour}
          className={`slot-cell${s.hour === active ? ' is-active' : ''}${s.past ? ' is-past' : ''}${s.full ? ' is-full' : ''}`}
          onClick={() => onPick(s.hour)}
        >
          <strong>{hh(s.hour)}</strong>
          <span>
            {s.booked.length} / {s.capacity}
          </span>
          <span className="slot-bar" aria-hidden="true">
            <i style={{width: `${Math.min(100, (s.booked.length / s.capacity) * 100)}%`}} />
          </span>
          <small>{slotNote(s)}</small>
        </button>
      ))}
    </div>
  );
}

function ParkingCard({lot}) {
  return (
    <section className="surface parking-card">
      <h5>危化品专用停车场</h5>
      <div className="parking-figures">
        <span>
          车位 <strong>{lot.spaces}</strong>
        </span>
        <span>
          占用 <strong>{lot.occupied}</strong>
        </span>
        <span>
          空闲 <strong>{lot.free}</strong>
        </span>
      </div>
      <p className="muted">等候区排队与园区周边停放车辆计入占用。</p>
      <div className="parking-plates">{lot.plates.slice(0, 12).join('、') || '无停放车辆'}</div>
    </section>
  );
}

export function SlotsTab({state, operable}) {
  const run = useAction();
  const slots = slotBoard(state);
  const nowHour = Number(state.now.slice(11, 13));
  const [hour, setHour] = useViewState('park:slot', Math.max(slots[0].hour, nowHour));
  const slot = slots.find(s => s.hour === hour) || slots[0];
  const targets = slots.filter(s => !s.past && !s.full && s.hour !== slot.hour);
  const columns = [
    {title: '车牌', dataIndex: 'plate'},
    {title: '介质', dataIndex: 'mediumName'},
    {title: '承运企业', dataIndex: 'carrier'},
    {title: '预约时间', render: (_, w) => formatTime(w.appointment.time)},
    {title: '入园', render: (_, w) => (w.parkEntry ? `已入园 ${formatTime(w.parkEntry.time)}` : '未入园')},
    {
      title: '改约',
      render: (_, w) =>
        w.parkEntry ? (
          '—'
        ) : (
          <Select
            size="small"
            aria-label={`${w.plate} 改约时段`}
            placeholder="改到…"
            disabled={!operable}
            className="slot-select"
            options={targets.map(s => ({value: s.hour, label: hh(s.hour)}))}
            onChange={h =>
              run(s => rebook(s, waybillById(s, w.id), h), `改约 ${w.plate} 到 ${hh(h)}`, `已改约到 ${hh(h)}`)
            }
          />
        ),
    },
  ];
  return (
    <div className="slots-layout">
      <section className="surface">
        <h5>今日预约时段（每小时 {slot.capacity} 车次）</h5>
        <SlotGrid slots={slots} active={slot.hour} onPick={setHour} />
        <h6 className="slot-title">
          {hh(slot.hour)} 时段 · {slot.booked.length} 车
        </h6>
        <Table
          rowKey="id"
          size="small"
          pagination={false}
          columns={columns}
          dataSource={slot.booked}
          locale={{emptyText: '该时段暂无预约'}}
        />
      </section>
      <ParkingCard lot={parkingLot(state)} />
    </div>
  );
}
