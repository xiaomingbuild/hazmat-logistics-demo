// Alert centre: filter by level, type and status; open an alert in a drawer.
import React from 'react';
import {Button, Select, Table} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {navigate} from '../../shell/router.js';
import {useViewState} from '../../view-state.jsx';
import {LevelBadge} from '../../components/LevelBadge.jsx';
import {EntityLink} from '../../components/EntityLink.jsx';
import {ALARM_TYPES, LEVELS} from '../../domain/alerts.mjs';
import {enterpriseName} from '../../domain/lookup.mjs';
import {formatTime} from '../../domain/time.mjs';

const ALL = '全部';
const INITIAL = {level: ALL, type: ALL, status: '未归档'};
const STATUS_OPTIONS = ['未归档', '待处置', '处置中', '已处置', '已归档', ALL];

function matches(a, f) {
  const status = f.status === ALL || (f.status === '未归档' ? a.status !== '已归档' : a.status === f.status);
  return status && (f.level === ALL || a.level === Number(f.level)) && (f.type === ALL || a.type === f.type);
}

export function AlarmCenter({state, alarms}) {
  const [filters, setFilters] = useViewState('alerts:filters', INITIAL);
  const set = key => value => setFilters({...filters, [key]: value});
  const rows = alarms.filter(a => matches(a, filters));
  const columns = [
    {title: '时间', dataIndex: 'time', render: formatTime},
    {title: '等级', dataIndex: 'level', render: l => <LevelBadge level={l} />},
    {title: '类型', dataIndex: 'type'},
    {title: '车辆', dataIndex: 'plate', render: (p, a) => <EntityLink id={a.vehicleId}>{p}</EntityLink>},
    {
      title: '企业',
      render: (_, a) => (
        <EntityLink id={a.enterpriseId}>{enterpriseName(state, a.enterpriseId, '区外车辆')}</EntityLink>
      ),
    },
    {title: '描述', dataIndex: 'desc'},
    {title: '来源', dataIndex: 'source'},
    {title: '状态', dataIndex: 'status', render: s => <Status value={s} />},
    {
      title: '操作',
      render: (_, a) => (
        <Button type="link" className="cell-link" onClick={() => navigate('alerts', a.id)}>
          查看处置
        </Button>
      ),
    },
  ];
  return (
    <>
      <div className="filter-bar">
        <Select
          aria-label="预警等级"
          value={filters.level}
          onChange={set('level')}
          options={[
            {value: ALL, label: '全部等级'},
            ...Object.entries(LEVELS).map(([k, l]) => ({value: k, label: `${l.name} · ${l.label}`})),
          ]}
        />
        <Select
          aria-label="预警类型"
          value={filters.type}
          onChange={set('type')}
          options={[{value: ALL, label: '全部类型'}, ...ALARM_TYPES.map(value => ({value}))]}
        />
        <Select
          aria-label="处置状态"
          value={filters.status}
          onChange={set('status')}
          options={STATUS_OPTIONS.map(value => ({value}))}
        />
        <Button onClick={() => setFilters(INITIAL)}>重置筛选</Button>
      </div>
      <section className="surface">
        <Table
          rowKey="id"
          size="middle"
          dataSource={rows}
          columns={columns}
          scroll={{x: 'max-content'}}
          pagination={{defaultPageSize: 10, showSizeChanger: true}}
        />
      </section>
    </>
  );
}
