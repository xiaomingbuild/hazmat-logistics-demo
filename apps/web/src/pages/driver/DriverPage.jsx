// Driver end shown as a simulated phone inside the desktop page. The phone can
// be signed in as any driver of the persona's enterprise for the scenarios.
import React from 'react';
import {Select, Typography} from 'antd';
import {useStore} from '../../shell/StoreProvider.jsx';
import {useViewState} from '../../view-state.jsx';
import {PageHeading} from '../../components/PageHeading.jsx';
import {CodeBadge} from '../../components/CodeBadge.jsx';
import {PhoneFrame} from './PhoneFrame.jsx';
import {PhoneHome} from './PhoneHome.jsx';
import {PhoneWaybill} from './PhoneWaybill.jsx';
import {PhoneCredit} from './PhoneCredit.jsx';
import {PhoneTraining} from './PhoneTraining.jsx';
import {PhoneVoice} from './PhoneVoice.jsx';
import {PERSONA} from '../../domain/roles.mjs';
import {driverWaybill} from '../../domain/driver.mjs';

const {Text} = Typography;

export function DriverPage({page}) {
  const {state} = useStore();
  const [driverId, setDriverId] = useViewState('driver:id', PERSONA.driverId);
  const [tab, setTab] = useViewState('driver:tab', 'home');
  const drivers = state.people.filter(p => p.role === '驾驶员' && p.enterpriseId === PERSONA.enterpriseId).slice(0, 6);
  const driver = drivers.find(d => d.id === driverId) || drivers[0];
  const wb = driverWaybill(state, driver.id);
  const screens = {
    home: <PhoneHome driver={driver} wb={wb} onTab={setTab} />,
    waybill: <PhoneWaybill wb={wb} />,
    credit: <PhoneCredit state={state} driver={driver} />,
    training: <PhoneTraining state={state} driver={driver} />,
    voice: <PhoneVoice state={state} driver={driver} />,
  };
  return (
    <>
      <PageHeading title={page.title} subtitle="驾驶员只做确认：运单、通行码、信用明细与申诉、红码培训、语音提醒" />
      <div className="driver-layout">
        <aside className="surface driver-side">
          <h5>模拟登录</h5>
          <Select
            aria-label="手机登录的驾驶员"
            className="full-control"
            value={driver.id}
            onChange={setDriverId}
            options={drivers.map(d => ({
              value: d.id,
              label: (
                <span className="option-with-badge">
                  {d.name} <CodeBadge code={d.code} />
                </span>
              ),
            }))}
          />
          <Text type="secondary">桌面演示用的模拟手机，不是独立 App。手机框尺寸 390 × 844。</Text>
        </aside>
        <PhoneFrame time={state.now} tab={tab === 'training' ? 'home' : tab} onTab={setTab}>
          {screens[tab] || screens.home}
        </PhoneFrame>
      </div>
    </>
  );
}
