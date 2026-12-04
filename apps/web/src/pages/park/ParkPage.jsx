// Park entry and loading at 启明开发区: booking board, gate check, queue,
// loading work and inspection records. Only the park gate role operates; others view.
import React from 'react';
import {Alert, Tabs} from 'antd';
import {useStore} from '../../shell/StoreProvider.jsx';
import {useViewState} from '../../view-state.jsx';
import {PageHeading} from '../../components/PageHeading.jsx';
import {GateCheckTab} from './GateCheckTab.jsx';
import {QueueTab} from './QueueTab.jsx';
import {SlotsTab} from './SlotsTab.jsx';
import {LoadingTab} from './LoadingTab.jsx';
import {InspectionsTab} from './InspectionsTab.jsx';
import {averageWait} from '../../domain/park-gate.mjs';
import {canOperatePark} from '../../domain/scope.mjs';

function TodayStrip({state}) {
  const today = state.now.slice(0, 10);
  const records = state.gateRecords.filter(g => g.time.startsWith(today));
  const wait = averageWait(state);
  const cells = [
    ['今日入园车次', records.filter(g => g.result === '放行').length],
    ['今日拦截', records.filter(g => g.result === '拦截').length],
    ['等候区车辆', state.queue.filter(q => q.status === '排队中').length],
    ['今日平均等待', wait === null ? '—' : `${wait} 分钟`],
  ];
  return (
    <div className="work-strip" role="group" aria-label="今日园区概况">
      {cells.map(([label, value]) => (
        <div className="work-strip-item" key={label}>
          <span>{label}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}

export function ParkPage({page}) {
  const {state, role} = useStore();
  const [tab, setTab] = useViewState('park:tab', 'gate');
  const operable = canOperatePark(role);
  const props = {state, operable};
  const items = [
    {key: 'slots', label: '预约时段', children: <SlotsTab {...props} />},
    {key: 'gate', label: '门禁核验', children: <GateCheckTab {...props} />},
    {key: 'queue', label: '排队叫号', children: <QueueTab {...props} />},
    {key: 'loading', label: '装卸作业', children: <LoadingTab {...props} />},
    {key: 'inspections', label: '查验记录', children: <InspectionsTab {...props} />},
  ];
  return (
    <>
      <PageHeading
        title={page.title}
        subtitle="启明开发区 · 门禁三校（资质 / 码色 / 运单）→ 排队叫号 → 作业票 → 五必查 → 介质三方比对 → 装车出场"
      />
      {!operable && (
        <Alert
          className="inline-error"
          type="info"
          showIcon
          title="当前为查看模式：园区作业由园区门岗 / 装卸管理员办理"
        />
      )}
      <TodayStrip state={state} />
      <Tabs activeKey={tab} onChange={setTab} items={items} />
    </>
  );
}
