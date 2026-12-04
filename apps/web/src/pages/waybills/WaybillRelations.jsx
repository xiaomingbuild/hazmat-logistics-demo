// What hangs off a waybill: park booking and entry, work ticket, live position,
// related alerts and work orders, and the status history.
import React from 'react';
import {Button, Descriptions, Empty, Table, Timeline} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {navigate} from '../../shell/router.js';
import {LevelBadge} from '../../components/LevelBadge.jsx';
import {SchematicMap} from '../../components/map/SchematicMap.jsx';
import {useMapVehicles} from '../../components/map/useMapVehicles.js';
import {formatTime} from '../../domain/time.mjs';
import {vehicleById} from '../../domain/lookup.mjs';

export function ParkAndTicket({state, wb}) {
  const ticket = state.tickets.find(t => t.id === wb.ticketId);
  const items = [
    {
      key: 'appt',
      label: '园区预约',
      children: wb.appointment ? `${wb.appointment.park} · ${formatTime(wb.appointment.time)}` : '—',
    },
    {key: 'entry', label: '门禁入园', children: wb.parkEntry ? `三校通过 · ${formatTime(wb.parkEntry.time)}` : '—'},
    {
      key: 'ticket',
      label: '装卸作业票',
      children: ticket ? (
        <span className="nowrap">
          {ticket.id} <Status value={ticket.status} />
        </span>
      ) : (
        '—'
      ),
    },
    {key: 'exit', label: '出场', children: wb.exitedAt ? formatTime(wb.exitedAt) : '—'},
  ];
  return (
    <section className="surface">
      <h5>园区预约与装卸</h5>
      <Descriptions column={1} size="small" items={items} />
    </section>
  );
}

export function LivePosition({state, wb}) {
  const vehicle = vehicleById(state, wb.vehicleId);
  const points = useMapVehicles(state, {vehicles: [vehicle], selectedId: vehicle.id});
  return (
    <section className="surface">
      <h5>实时位置</h5>
      <SchematicMap vehicles={points} routeIds={[wb.routeId]} legend={false} label={`${wb.plate} 实时位置示意`} />
    </section>
  );
}

export function RelatedAlerts({state, wb}) {
  const alarms = state.alarms.filter(a => a.waybillId === wb.id);
  if (!alarms.length) {
    return (
      <section className="surface">
        <h5>关联报警与工单</h5>
        <Empty description="本单暂无报警" image={Empty.PRESENTED_IMAGE_SIMPLE} />
      </section>
    );
  }
  const columns = [
    {title: '时间', dataIndex: 'time', render: formatTime},
    {title: '类型', dataIndex: 'type'},
    {title: '等级', dataIndex: 'level', render: v => <LevelBadge level={v} />},
    {title: '描述', dataIndex: 'desc'},
    {title: '状态', dataIndex: 'status', render: v => <Status value={v} />},
    {
      title: '工单',
      dataIndex: 'orderId',
      render: id =>
        id ? (
          <Button type="link" className="cell-link" onClick={() => navigate('alerts', id)}>
            {id}
          </Button>
        ) : (
          '—'
        ),
    },
  ];
  return (
    <section className="surface">
      <h5>关联报警与工单</h5>
      <Table
        rowKey="id"
        size="small"
        dataSource={alarms}
        columns={columns}
        pagination={false}
        scroll={{x: 'max-content'}}
      />
    </section>
  );
}

export function StatusHistory({wb}) {
  const items = wb.timeline
    .slice()
    .reverse()
    .map((t, i) => ({
      key: i,
      content: (
        <>
          <Status value={t.status} /> {formatTime(t.time)}
          {t.note && <div className="timeline-note">{t.note}</div>}
        </>
      ),
    }));
  return (
    <section className="surface">
      <h5>状态记录</h5>
      <Timeline items={items} />
    </section>
  );
}
