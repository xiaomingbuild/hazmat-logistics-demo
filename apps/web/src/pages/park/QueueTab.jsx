// Waiting area: vehicles admitted and waiting, estimated wait, and calling.
import React from 'react';
import {Button, Table} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {useAction} from '../../shell/useAction.js';
import {callNext, waitMinutes} from '../../domain/park-gate.mjs';
import {formatTime} from '../../domain/time.mjs';
import {waybillById} from '../../domain/lookup.mjs';

// Rough estimate: 25 minutes per vehicle ahead, shown as guidance only.
const PER_VEHICLE_MIN = 25;

export function QueueTab({state, operable}) {
  const run = useAction();
  const waiting = state.queue.filter(q => q.status === '排队中' || q.status === '已叫号');
  const queued = waiting.filter(q => q.status === '排队中');
  const columns = [
    {title: '车牌', dataIndex: 'plate'},
    {title: '介质', render: (_, q) => waybillById(state, q.waybillId)?.mediumName},
    {title: '到达', dataIndex: 'arrivedAt', render: formatTime},
    {title: '已等待', render: (_, q) => `${waitMinutes(q, state.now)} 分钟`},
    {
      title: '预计还需',
      render: (_, q) => (q.status === '排队中' ? `约 ${(queued.indexOf(q) + 1) * PER_VEHICLE_MIN} 分钟` : '—'),
    },
    {title: '状态', dataIndex: 'status', render: v => <Status value={v} />},
    {
      title: '操作',
      render: (_, q) =>
        q.status === '排队中' ? (
          <Button
            type="link"
            disabled={!operable}
            onClick={() => run(s => callNext(s, q.id), `叫号 ${q.plate}`, `已叫号：${q.plate}`)}
          >
            叫号
          </Button>
        ) : (
          '去装卸作业开票'
        ),
    },
  ];
  return (
    <Table
      rowKey="id"
      size="middle"
      dataSource={waiting}
      columns={columns}
      pagination={false}
      locale={{emptyText: '等候区暂无车辆'}}
    />
  );
}
