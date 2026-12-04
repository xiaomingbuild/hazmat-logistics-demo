// Alert handling and rectification: alert centre, work orders and case detail.
import React from 'react';
import {Alert, Tabs} from 'antd';
import {useStore} from '../../shell/StoreProvider.jsx';
import {useViewState} from '../../view-state.jsx';
import {PageHeading} from '../../components/PageHeading.jsx';
import {AlarmCenter} from './AlarmCenter.jsx';
import {OrderList} from './OrderList.jsx';
import {AlertDetail} from './AlertDetail.jsx';
import {readOnlyNote, visibleAlarms, visibleOrders} from '../../domain/alert-scope.mjs';

export function AlertsPage({page, route}) {
  const {state, role} = useStore();
  const [tab, setTab] = useViewState('alerts:tab', 'alarms');
  const alarms = visibleAlarms(state, role);
  if (route.id) return <AlertDetail state={state} alarms={alarms} id={route.id} />;
  const orders = visibleOrders(state, role);
  const open = alarms.filter(a => a.status !== '已归档').length;
  const pending = orders.filter(o => o.status !== '已归档').length;
  const items = [
    {key: 'alarms', label: `预警中心 · 未归档 ${open}`, children: <AlarmCenter state={state} alarms={alarms} />},
    {key: 'orders', label: `工单 · 未办结 ${pending}`, children: <OrderList state={state} orders={orders} />},
  ];
  const note = readOnlyNote(role);
  return (
    <>
      <PageHeading
        title={page.title}
        subtitle="一级提示 → 二级干预 → 三级联动；二级、三级自动生成工单：派单 → 企业处置 → 复核 → 归档"
      />
      {note && <Alert className="inline-error" type="info" showIcon title={note} />}
      <Tabs activeKey={tab} onChange={setTab} items={items} />
    </>
  );
}
