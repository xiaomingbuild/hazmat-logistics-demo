// Vehicle monitoring: local and outside vehicles on the schematic map, park
// origins, offline vehicles, electronic fences, park pass-through records, the
// single-vehicle drawer and track replay.
import React, {useMemo} from 'react';
import {Table, Tabs, Typography} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {useStore} from '../../shell/StoreProvider.jsx';
import {navigate} from '../../shell/router.js';
import {useViewState} from '../../view-state.jsx';
import {PageHeading} from '../../components/PageHeading.jsx';
import {SchematicMap} from '../../components/map/SchematicMap.jsx';
import {useMapVehicles} from '../../components/map/useMapVehicles.js';
import {FenceLayer} from '../../components/map/FenceLayer.jsx';
import {VehicleDrawer} from '../../components/vehicle/VehicleDrawer.jsx';
import {VehicleFilters, VehicleList, filterVehicles} from './VehicleList.jsx';
import {OfflineTab} from './OfflineTab.jsx';
import {SourcesTab} from './SourcesTab.jsx';
import {FenceTab} from './fences/FenceTab.jsx';
import {visibleVehicles} from '../../domain/scope.mjs';
import {fencesOf} from '../../domain/fences.mjs';
import {formatTime} from '../../domain/time.mjs';

const {Text} = Typography;
const INITIAL = {code: '全部码色', state: '全部状态', enterprise: '全部企业', keyword: ''};
const OPEN = new Set(['待处置', '处置中']);
const LOCAL_TABS = ['local', 'offline', 'park'];

function MapPane({state, vehicles, selectedId, onSelect, note}) {
  const [filters, setFilters] = useViewState('monitor:filters', INITIAL);
  // Enterprise filter options: the distinct enterprises of the listed vehicles.
  const enterprises = [...new Set(vehicles.map(v => v.enterpriseId).filter(Boolean))].map(id => ({id}));
  const shown = filterVehicles(vehicles, filters);
  const points = useMapVehicles(state, {vehicles: shown, selectedId});
  const alarmed = useMemo(
    () => new Set(state.alarms.filter(a => OPEN.has(a.status)).map(a => a.vehicleId)),
    [state.alarms],
  );
  const moving = shown.filter(v => v.state === '在途').length;
  return (
    <div className="monitor-layout">
      <aside className="surface monitor-side">
        <VehicleFilters
          state={state}
          filters={filters}
          onChange={setFilters}
          enterprises={enterprises.length > 1 ? enterprises : []}
        />
        <Text type="secondary">
          共 {shown.length} 辆 · 在途 {moving} 辆{note ? ` · ${note}` : ''}
        </Text>
        <VehicleList state={state} vehicles={shown} selectedId={selectedId} onSelect={onSelect} alarmed={alarmed} />
      </aside>
      <section className="surface monitor-map">
        <SchematicMap vehicles={points} onVehicleClick={onSelect} showResources>
          <FenceLayer fences={fencesOf(state)} />
        </SchematicMap>
        <p className="save-state">
          电子围栏：红色虚线为市区禁行区（限行时段
          7:00–9:00、17:00–19:00，示意），其余为已启用的自定义围栏；车辆偏离报备路线时轨迹中标红。
        </p>
      </section>
    </div>
  );
}

function ParkPasses({state}) {
  const columns = [
    {title: '时间', dataIndex: 'time', render: formatTime},
    {title: '车牌', dataIndex: 'plate'},
    {title: '运单', dataIndex: 'waybillId', render: v => v || '—'},
    {title: '门禁结果', dataIndex: 'result', render: v => <Status value={v} />},
    {title: '说明', dataIndex: 'reason', render: v => v || '三校通过'},
  ];
  return (
    <Table
      rowKey="id"
      size="middle"
      dataSource={state.gateRecords}
      columns={columns}
      pagination={{defaultPageSize: 12}}
    />
  );
}

export function MonitorPage({page, route}) {
  const {state, role} = useStore();
  const [tab, setTab] = useViewState('monitor:tab', 'local');
  const vehicles = visibleVehicles(state, role);
  const select = id => navigate('monitor', id);
  const supervisor = role.id !== 'R7';
  const hasOutside = vehicles.some(v => !v.local);
  const offline = vehicles.filter(v => !v.terminal.online).length;
  const items = [
    {
      key: 'local',
      label: '本地车动态',
      children: (
        <MapPane state={state} vehicles={vehicles.filter(v => v.local)} selectedId={route.id} onSelect={select} />
      ),
    },
    {
      key: 'outside',
      label: '外地车动态',
      children: (
        <MapPane
          state={state}
          vehicles={vehicles.filter(v => !v.local)}
          selectedId={route.id}
          onSelect={select}
          note="数据来源：部级下发（模拟）"
        />
      ),
    },
    {key: 'sources', label: '外地车来源', children: <SourcesTab state={state} />},
    {
      key: 'offline',
      label: `离线车辆（${offline}）`,
      children: <OfflineTab state={state} vehicles={vehicles} operable={supervisor} />,
    },
    {key: 'fences', label: '电子围栏', children: <FenceTab state={state} operable={supervisor} />},
    {key: 'park', label: '园区过车', children: <ParkPasses state={state} />},
  ];
  // Enterprise users watch their own vehicles; supervision tabs are for the bureau and centre.
  const shown = items.filter(i => (supervisor ? i.key !== 'outside' || hasOutside : LOCAL_TABS.includes(i.key)));
  // A remembered tab may not exist for the current role.
  const active = shown.some(i => i.key === tab) ? tab : shown[0].key;
  return (
    <>
      <PageHeading
        title={page.title}
        subtitle="在途车辆按信用码色着色；点车辆查看视频、一车一档、一人一档、当前运单与轨迹回放"
      />
      <Tabs activeKey={active} onChange={setTab} items={shown} />
      {route.id && <VehicleDrawer state={state} vehicleId={route.id} onClose={() => navigate('monitor')} />}
    </>
  );
}
