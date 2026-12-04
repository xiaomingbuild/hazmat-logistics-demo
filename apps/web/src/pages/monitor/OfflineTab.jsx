// Offline vehicles: an offline vehicle on a running waybill comes first; the
// centre notifies the enterprise; the enterprise (or centre) marks it restored.
import React from 'react';
import {Button, Space, Table} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {useAction} from '../../shell/useAction.js';
import {navigate} from '../../shell/router.js';
import {WorkStrip} from '../../components/WorkStrip.jsx';
import {notifyOffline, offlineSummary, offlineVehicles, restoreOnline} from '../../domain/offline.mjs';
import {formatTime} from '../../domain/time.mjs';

const duration = min => (min >= 60 ? `${Math.floor(min / 60)} 小时 ${min % 60} 分` : `${min} 分钟`);

function FollowUp({row, operable, canRestore}) {
  const run = useAction();
  if (!row.local) return <span className="muted">部级平台通知属地</span>;
  return (
    <Space size="small">
      {row.followUp ? (
        <Status value="已通知" />
      ) : (
        <Button
          size="small"
          disabled={!operable}
          onClick={() => run(s => notifyOffline(s, row.id), `通知企业 ${row.plate} 离线`, '已通知企业排查终端')}
        >
          通知企业
        </Button>
      )}
      <Button
        size="small"
        disabled={!canRestore}
        onClick={() => run(s => restoreOnline(s, row.id), `${row.plate} 终端恢复`, `${row.plate} 已恢复在线`)}
      >
        标记恢复
      </Button>
    </Space>
  );
}

export function OfflineTab({state, vehicles, operable}) {
  const ids = new Set(vehicles.map(v => v.id));
  const rows = offlineVehicles(state).filter(r => ids.has(r.id));
  const sum = offlineSummary(rows);
  const columns = [
    {title: '车牌', dataIndex: 'plate', render: (p, r) => <span className="nowrap">{p}</span>},
    {title: '所属企业', dataIndex: 'enterprise'},
    {title: '离线时间', dataIndex: 'since', render: formatTime},
    {title: '已离线', dataIndex: 'minutes', render: duration},
    {
      title: '运单',
      dataIndex: 'waybillId',
      render: id =>
        id ? (
          <Button type="link" className="cell-link" onClick={() => navigate('waybills', id)}>
            在途运单 {id}
          </Button>
        ) : (
          '无在执行运单'
        ),
    },
    {title: '视频', dataIndex: 'video', render: v => <Status value={v ? '在线' : '离线'} />},
    {title: '处置', render: (_, r) => <FollowUp row={r} operable={operable} canRestore />},
  ];
  return (
    <div className="section-stack">
      <WorkStrip
        label="离线车辆概况"
        cells={[
          ['终端离线车辆', sum.total],
          ['其中在途运单', sum.withWaybill],
          ['已通知企业', sum.notified],
          ...sum.buckets.map(b => [`离线 ${b.label}`, b.count]),
        ]}
      />
      <Table
        rowKey="id"
        size="middle"
        pagination={false}
        columns={columns}
        dataSource={rows}
        rowClassName={r => (r.waybillId ? 'is-priority-row' : '')}
        locale={{emptyText: '当前无离线车辆'}}
      />
      <p className="save-state">有在途运单的离线车辆排在最前并已生成二级预警；离线时长按定位终端最后一次上报计算。</p>
    </div>
  );
}
