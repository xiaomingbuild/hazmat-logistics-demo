// Trip records on the waybill detail: pre-trip check, unloading stops with the
// consignee's electronic receipt, and the change history.
import React from 'react';
import {Table} from 'antd';
import {CheckCircleFilled} from '@ant-design/icons';
import {formatTime} from '../../domain/time.mjs';
import {stopsOf} from '../../domain/waybill-trip.mjs';

function StopsTable({wb}) {
  const receipts = wb.receipts || [];
  const rows = stopsOf(wb).map((s, i) => ({...s, key: i, receipt: receipts[i]}));
  const columns = [
    {title: '卸货点', dataIndex: 'key', width: 72, render: k => `第 ${k + 1} 点`},
    {title: '收货单位', dataIndex: 'consignee'},
    {title: '县区', dataIndex: 'district', width: 96},
    {title: '数量', dataIndex: 'quantity', width: 80, render: q => `${q} 吨`},
    {
      title: '电子回单',
      dataIndex: 'receipt',
      render: r => (r ? `${r.id} · ${formatTime(r.signedAt)} 签收` : '待卸货'),
    },
  ];
  return <Table size="small" pagination={false} rowKey="key" columns={columns} dataSource={rows} />;
}

export function TripRecords({wb}) {
  const changes = wb.changes || [];
  return (
    <section className="surface">
      <h5>出车与卸货</h5>
      <div className="trip-precheck">
        <strong>出车前检查</strong>
        {wb.precheck ? (
          <span>
            <CheckCircleFilled aria-hidden="true" /> {formatTime(wb.precheck.time)} 驾驶员逐项确认{' '}
            {wb.precheck.items.length} 项：{wb.precheck.items.join('、')}
          </span>
        ) : (
          <span className="muted">驾驶员尚未提交</span>
        )}
      </div>
      <StopsTable wb={wb} />
      {changes.length > 0 && (
        <ul className="trip-changes" aria-label="变更记录">
          {changes.map(c => (
            <li key={c.time}>
              {formatTime(c.time)} 变更改派：{c.before.plate} / {c.before.driver} → {c.after.plate} / {c.after.driver}（
              {c.reason}）
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
