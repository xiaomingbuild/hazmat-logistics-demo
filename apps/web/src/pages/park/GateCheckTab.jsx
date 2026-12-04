// Gate check: scan (or pick) a plate, see the three checks and the decision.
// A red code shows "禁止入园装货" in large type.
import React, {useState} from 'react';
import {AutoComplete, Button, Table} from 'antd';
import {ScanOutlined, StopOutlined, CheckCircleOutlined} from '@ant-design/icons';
import {Status} from '../../../design-system/theme.jsx';
import {useAction} from '../../shell/useAction.js';
import {CheckList} from '../../components/CheckList.jsx';
import {scanGate, entryWaybill} from '../../domain/park-gate.mjs';
import {formatTime} from '../../domain/time.mjs';

function Verdict({record}) {
  if (!record) return null;
  const pass = record.result === '放行';
  const Icon = pass ? CheckCircleOutlined : StopOutlined;
  const text = pass ? '准予入园，进入排队' : record.redCode ? '禁止入园装货' : '拦截，不予入园';
  return (
    <div className={`gate-verdict ${pass ? 'is-pass' : 'is-block'}`} role="status">
      <Icon aria-hidden="true" />
      <div>
        <strong>{text}</strong>
        <span>
          {record.plate} · {formatTime(record.time)}
          {!pass && ' · 已记录拦截并推送预警'}
        </span>
      </div>
    </div>
  );
}

export function GateCheckTab({state, operable}) {
  const run = useAction();
  const [plate, setPlate] = useState('');
  const [lastId, setLastId] = useState(null);
  const booked = state.vehicles.filter(v => entryWaybill(state, v.id));
  const options = [
    {label: '已预约待入园', options: booked.map(v => ({value: v.plate}))},
    {
      label: '其他车辆',
      options: state.vehicles
        .slice(0, 12)
        .filter(v => !booked.includes(v))
        .map(v => ({value: v.plate})),
    },
  ];
  const scan = () => {
    const r = run(s => scanGate(s, plate), `门禁核验 ${plate}`);
    if (r.ok) setLastId(r.result.id);
  };
  const record = state.gateRecords.find(g => g.id === lastId);
  const columns = [
    {title: '时间', dataIndex: 'time', render: formatTime},
    {title: '车牌', dataIndex: 'plate'},
    {title: '运单', dataIndex: 'waybillId', render: v => v || '—'},
    {title: '结果', dataIndex: 'result', render: v => <Status value={v} />},
    {title: '拦截原因', dataIndex: 'reason', render: v => v || '—'},
  ];
  return (
    <div className="section-stack">
      <div className="gate-scan">
        <AutoComplete
          aria-label="通行码 / 车牌"
          className="gate-scan-input"
          options={options}
          value={plate}
          onChange={setPlate}
          placeholder="扫通行码，或输入 / 选择车牌"
          disabled={!operable}
          filterOption={(input, option) => option.value?.includes(input)}
        />
        <Button type="primary" icon={<ScanOutlined />} onClick={scan} disabled={!operable || !plate}>
          扫码核验
        </Button>
      </div>
      {record && (
        <div className="gate-outcome">
          <Verdict record={record} />
          <CheckList items={record.items} label="门禁三校" />
        </div>
      )}
      <h5>今日门禁记录</h5>
      <Table
        rowKey="id"
        size="small"
        dataSource={state.gateRecords}
        columns={columns}
        pagination={{defaultPageSize: 8}}
      />
    </div>
  );
}
