// Loading work: open a ticket for a vehicle (refused without a valid waybill),
// then work it through checks, comparison and loading.
import React, {useState} from 'react';
import {Button, Empty, Select} from 'antd';
import {FileAddOutlined} from '@ant-design/icons';
import {Status} from '../../../design-system/theme.jsx';
import {useAction} from '../../shell/useAction.js';
import {useViewState} from '../../view-state.jsx';
import {TicketWorkspace} from './TicketWorkspace.jsx';
import {createTicket} from '../../domain/park-loading.mjs';

// Vehicles at the gate today: admitted ones and those that were turned away.
function arrivals(state) {
  const seen = new Map();
  for (const q of state.queue.filter(q => q.status !== '已出场')) seen.set(q.vehicleId, `${q.plate}（${q.status}）`);
  for (const g of state.gateRecords.filter(g => g.result === '拦截')) {
    if (!seen.has(g.vehicleId)) seen.set(g.vehicleId, `${g.plate}（门禁拦截）`);
  }
  return [...seen].map(([value, label]) => ({value, label}));
}

export function LoadingTab({state, operable}) {
  const run = useAction();
  const [vehicleId, setVehicleId] = useState(null);
  const [selected, setSelected] = useViewState('park:ticket', null);
  const tickets = state.tickets;
  const current = tickets.find(t => t.id === selected) || tickets[0];
  const open = () => {
    const r = run(
      s => createTicket(s, vehicleId),
      '生成装卸作业票',
      t => `已生成作业票 ${t.id}`,
    );
    if (r.ok) {
      setSelected(r.result.id);
      setVehicleId(null);
    }
  };
  return (
    <div className="loading-layout">
      <aside className="surface ticket-list">
        <h5>生成作业票</h5>
        <Select
          aria-label="选择到场车辆"
          className="full-control"
          placeholder="选择到场车辆"
          value={vehicleId}
          onChange={setVehicleId}
          options={arrivals(state)}
          disabled={!operable}
        />
        <Button type="primary" icon={<FileAddOutlined />} block disabled={!operable || !vehicleId} onClick={open}>
          生成作业票
        </Button>
        <h5>今日作业票</h5>
        <ul className="ticket-items" aria-label="今日作业票">
          {tickets.map(t => (
            <li key={t.id} className={t.id === current?.id ? 'is-selected' : ''}>
              <button type="button" className="ticket-item" onClick={() => setSelected(t.id)}>
                <span>
                  {t.plate} · {t.id}
                </span>
                <Status value={t.status} />
              </button>
            </li>
          ))}
          {!tickets.length && <li className="save-state">暂无作业票</li>}
        </ul>
      </aside>
      {current ? (
        <TicketWorkspace state={state} ticket={current} operable={operable} />
      ) : (
        <section className="surface">
          <Empty description="选择到场车辆生成作业票后开始装卸作业" />
        </section>
      )}
    </div>
  );
}
