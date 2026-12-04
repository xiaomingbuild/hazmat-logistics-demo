// Vehicles inside the selected fence, with a voice reminder to the driver.
import React from 'react';
import {Button, Table} from 'antd';
import {useAction} from '../../../shell/useAction.js';
import {CodeBadge} from '../../../components/CodeBadge.jsx';
import {remindInFence} from '../../../domain/fences.mjs';

export function FenceVehicles({fence, vehicles, operable}) {
  const run = useAction();
  const columns = [
    {
      title: '车辆',
      dataIndex: 'plate',
      render: (p, v) => (
        <span className="nowrap">
          {p} <CodeBadge code={v.code} />
        </span>
      ),
    },
    {title: '状态', dataIndex: 'state', render: t => <span className="nowrap">{t}</span>},
    {
      title: '',
      render: (_, v) => (
        <Button
          type="link"
          className="cell-link nowrap"
          disabled={!operable}
          onClick={() =>
            run(s => remindInFence(s, fence.id, v.id), `围栏提醒 ${v.plate}`, `已向 ${v.plate} 推送语音提醒`)
          }
        >
          提醒
        </Button>
      ),
    },
  ];
  return (
    <div className="fence-vehicles">
      <h6>
        「{fence.name}」内车辆 {vehicles.length} 辆
      </h6>
      <Table
        rowKey="id"
        size="small"
        pagination={{defaultPageSize: 6, size: 'small'}}
        columns={columns}
        dataSource={vehicles}
        locale={{emptyText: '区域内暂无车辆'}}
      />
    </div>
  );
}
