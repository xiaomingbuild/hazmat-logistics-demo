// Record tables shared by the profiles: trips, alerts, score ledger.
import React from 'react';
import {Button, Table} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {navigate} from '../../shell/router.js';
import {LevelBadge} from '../../components/LevelBadge.jsx';
import {EntityLink} from '../../components/EntityLink.jsx';
import {mediumName} from '../../domain/catalog.mjs';
import {personName} from '../../domain/lookup.mjs';
import {formatTime} from '../../domain/time.mjs';

const table = {size: 'small', scroll: {x: 'max-content'}, pagination: {defaultPageSize: 8, showSizeChanger: false}};

export function TripTable({state, rows, show = ['vehicle', 'driver']}) {
  const columns = [
    {
      title: '运单',
      dataIndex: 'id',
      render: (id, r) =>
        r.live ? (
          <Button type="link" className="cell-link" onClick={() => navigate('waybills', id)}>
            {id}
          </Button>
        ) : (
          id
        ),
    },
    {title: '日期', dataIndex: 'date'},
    {title: '介质', dataIndex: 'mediumId', render: mediumName},
    show.includes('vehicle') && {
      title: '车辆',
      render: (_, r) => (
        <EntityLink id={r.vehicleId}>{state.vehicles.find(v => v.id === r.vehicleId)?.plate}</EntityLink>
      ),
    },
    show.includes('driver') && {
      title: '驾驶员',
      render: (_, r) => <EntityLink id={r.driverId}>{personName(state, r.driverId)}</EntityLink>,
    },
    {title: '状态', dataIndex: 'status', render: v => <Status value={v} />},
  ].filter(Boolean);
  return <Table rowKey="id" dataSource={rows} columns={columns} {...table} locale={{emptyText: '近 30 天无运单'}} />;
}

export function AlarmTable({rows}) {
  const columns = [
    {title: '时间', dataIndex: 'time', render: formatTime},
    {title: '车辆', dataIndex: 'plate'},
    {title: '类型', dataIndex: 'type'},
    {title: '等级', dataIndex: 'level', render: l => <LevelBadge level={l} />},
    {title: '状态', dataIndex: 'status', render: v => <Status value={v} />},
    {
      title: '',
      render: (_, r) =>
        r.live ? (
          <Button type="link" className="cell-link" onClick={() => navigate('alerts', r.id)}>
            处置记录
          </Button>
        ) : (
          '历史'
        ),
    },
  ];
  return <Table rowKey="id" dataSource={rows} columns={columns} {...table} locale={{emptyText: '近 30 天无报警'}} />;
}

export function LedgerTable({rows}) {
  const columns = [
    {title: '时间', dataIndex: 'time', render: formatTime},
    {title: '分值', dataIndex: 'delta', render: d => (d > 0 ? `+${d}` : d), align: 'right'},
    {title: '事由', dataIndex: 'reason'},
    {title: '来源', render: (_, l) => `${l.sourceType}${l.sourceId ? ' ' + l.sourceId : ''}`},
    {title: '变更后', dataIndex: 'codeAfter', render: c => c || '—'},
  ];
  return <Table rowKey="id" dataSource={rows} columns={columns} {...table} locale={{emptyText: '暂无信用记录'}} />;
}
