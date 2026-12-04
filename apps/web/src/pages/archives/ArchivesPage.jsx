// Enterprise, vehicle, people and tank archives (master data). Enterprise users
// see only their own records.
import React, {useMemo} from 'react';
import {Tabs} from 'antd';
import {useStore} from '../../shell/StoreProvider.jsx';
import {useViewState} from '../../view-state.jsx';
import {PageHeading} from '../../components/PageHeading.jsx';
import {ExpiryBanner} from './ExpiryBanner.jsx';
import {EnterpriseTable} from './EnterpriseTable.jsx';
import {PeopleTable, TankTable, VehicleTable} from './AssetTables.jsx';
import {visibleEnterprises, visiblePeople, visibleTanks, visibleVehicles} from '../../domain/scope.mjs';
import {certificates} from '../../domain/archives.mjs';

export function ArchivesPage({page}) {
  const {state, role} = useStore();
  const [tab, setTab] = useViewState('archives:tab', 'enterprises');
  const scope = useMemo(
    () => ({
      enterprises: visibleEnterprises(state, role),
      vehicles: visibleVehicles(state, role),
      people: visiblePeople(state, role),
      tanks: visibleTanks(state, role),
    }),
    [state, role],
  );
  const certs = useMemo(() => certificates(state, scope), [state, scope]);
  const items = [
    {
      key: 'enterprises',
      label: `企业 ${scope.enterprises.length}`,
      children: <EnterpriseTable state={state} enterprises={scope.enterprises} />,
    },
    {
      key: 'vehicles',
      label: `车辆 ${scope.vehicles.length}`,
      children: <VehicleTable state={state} vehicles={scope.vehicles} />,
    },
    {
      key: 'people',
      label: `人员 ${scope.people.length}`,
      children: <PeopleTable state={state} people={scope.people} />,
    },
    {key: 'tanks', label: `罐体 ${scope.tanks.length}`, children: <TankTable state={state} tanks={scope.tanks} />},
  ];
  return (
    <>
      <PageHeading title={page.title} subtitle="一企一档、一车一档、一人一档、一罐一档：签发闸门与园区查验都以此为准" />
      <ExpiryBanner items={certs} reminders={(state.reminders || []).length} />
      <section className="surface">
        <Tabs activeKey={tab} onChange={setTab} items={items} />
      </section>
    </>
  );
}
