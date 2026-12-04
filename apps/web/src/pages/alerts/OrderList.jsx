// Work orders: dispatch → enterprise handling → review → archive; overdue marked.
import React from 'react';
import {Button, Segmented, Table} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {navigate} from '../../shell/router.js';
import {useViewState} from '../../view-state.jsx';
import {LevelBadge} from '../../components/LevelBadge.jsx';
import {isOverdue} from '../../domain/alerts.mjs';
import {enterpriseName} from '../../domain/lookup.mjs';
import {formatTime} from '../../domain/time.mjs';

const VIEWS = ['未办结', '已超期', '已归档', '全部'];

export function OrderList({state, orders}) {
  const [view, setView] = useViewState('alerts:orders', '未办结');
  const overdue = o => isOverdue(o, state.now);
  const rows = orders.filter(o => {
    if (view === '未办结') return o.status !== '已归档';
    if (view === '已超期') return overdue(o);
    if (view === '已归档') return o.status === '已归档';
    return true;
  });
  const columns = [
    {
      title: '工单',
      dataIndex: 'id',
      render: id => (
        <Button type="link" className="cell-link" onClick={() => navigate('alerts', id)}>
          {id}
        </Button>
      ),
    },
    {title: '等级', dataIndex: 'level', render: l => <LevelBadge level={l} />},
    {title: '类型', dataIndex: 'type'},
    {title: '车辆', dataIndex: 'plate'},
    {title: '处置单位', render: (_, o) => o.assignee || enterpriseName(state, o.enterpriseId, '待指定')},
    {title: '派单时间', dataIndex: 'createdAt', render: formatTime},
    {
      title: '办结时限',
      dataIndex: 'due',
      render: (due, o) => (
        <span className="nowrap">
          {formatTime(due)} {overdue(o) && <Status value="已超期" />}
        </span>
      ),
    },
    {title: '状态', dataIndex: 'status', render: s => <Status value={s} />},
  ];
  return (
    <>
      <div className="filter-bar">
        <Segmented
          options={VIEWS.map(v => ({value: v, label: v === '已超期' ? `已超期 ${orders.filter(overdue).length}` : v}))}
          value={view}
          onChange={setView}
        />
      </div>
      <section className="surface">
        <Table
          rowKey="id"
          size="middle"
          dataSource={rows}
          columns={columns}
          scroll={{x: 'max-content'}}
          rowClassName={o => (overdue(o) ? 'row-overdue' : '')}
          pagination={{defaultPageSize: 10}}
        />
      </section>
    </>
  );
}
