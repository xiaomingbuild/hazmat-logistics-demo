// Where outside vehicles come from, by plate origin: vehicles, moving now and
// alarms in the last 30 days.
import React, {useMemo} from 'react';
import {Table} from 'antd';
import {useStore} from '../../shell/StoreProvider.jsx';
import {WorkStrip} from '../../components/WorkStrip.jsx';
import {BarList} from '../../components/charts/BarList.jsx';
import {outsideSources} from '../../domain/outside-sources.mjs';

export function SourcesTab({state}) {
  const {history} = useStore();
  const data = useMemo(() => outsideSources(state, history), [state, history]);
  const nowrap = v => <span className="nowrap">{v}</span>;
  const columns = [
    {title: '来源地', dataIndex: 'origin', render: nowrap},
    {title: '车辆数', dataIndex: 'vehicles', align: 'right'},
    {title: '当前在途', dataIndex: 'moving', align: 'right'},
    {title: '近 30 天报警', dataIndex: 'alarms', align: 'right'},
    {title: '单车报警', render: (_, r) => (r.alarms / r.vehicles).toFixed(1), align: 'right'},
  ];
  return (
    <div className="section-stack">
      <WorkStrip
        label="外地车概况"
        cells={[
          ['入境外地车', data.total],
          ['当前在途', data.moving],
          ['区内外市', data.inRegion],
          ['区外', data.total - data.inRegion],
        ]}
      />
      <div className="sources-layout">
        <section className="surface">
          <h5>来源分布（辆）</h5>
          <BarList label="外地车来源分布" unit="辆" rows={data.rows.map(r => ({label: r.origin, value: r.vehicles}))} />
        </section>
        <section className="surface">
          <h5>来源明细</h5>
          <Table rowKey="origin" size="small" pagination={false} columns={columns} dataSource={data.rows} />
        </section>
      </div>
      <p className="save-state">外地车数据来源：部级下发（模拟），按车牌归属地统计。</p>
    </div>
  );
}
