// Vehicle, people and tank archives.
import React, {useState} from 'react';
import {Segmented, Table} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {CertCell} from '../../components/CertCell.jsx';
import {CodeBadge} from '../../components/CodeBadge.jsx';
import {EntityLink} from '../../components/EntityLink.jsx';
import {TANK_KINDS, TRAINING_HOURS_REQUIRED, mediumName} from '../../domain/catalog.mjs';
import {enterpriseName} from '../../domain/lookup.mjs';

const table = {
  rowKey: 'id',
  size: 'middle',
  scroll: {x: 'max-content'},
  pagination: {defaultPageSize: 10, showSizeChanger: true},
};

export function VehicleTable({state, vehicles}) {
  const columns = [
    {title: '牵引车', dataIndex: 'plate', render: (p, v) => <EntityLink id={v.id}>{p}</EntityLink>},
    {title: '挂车', dataIndex: 'trailerPlate'},
    {
      title: '所属企业',
      render: (_, v) => (
        <EntityLink id={v.enterpriseId}>{enterpriseName(state, v.enterpriseId, v.extEnterprise)}</EntityLink>
      ),
    },
    {title: '属地', render: (_, v) => (v.local ? '本地' : '外地（部级下发）')},
    {title: '行驶证', render: (_, v) => <CertCell expires={v.licenses.driving.expires} now={state.now} />},
    {title: '道路运输证', render: (_, v) => <CertCell expires={v.licenses.transport.expires} now={state.now} />},
    {title: '罐体', render: (_, v) => state.tanks.find(t => t.id === v.tankId)?.no},
    {title: '定位终端', render: (_, v) => <Status value={v.terminal.online ? '在线' : '离线'} />},
    {title: '车辆码色', dataIndex: 'code', render: c => <CodeBadge code={c} />},
  ];
  return <Table {...table} dataSource={vehicles} columns={columns} />;
}

const PEOPLE_ROLES = ['驾驶员', '押运员', '装卸管理员'];

export function PeopleTable({state, people}) {
  const [role, setRole] = useState('驾驶员');
  const rows = people.filter(p => p.role === role);
  const columns = [
    {title: '姓名', dataIndex: 'name', render: (n, p) => <EntityLink id={p.id}>{n}</EntityLink>},
    {
      title: '所属单位',
      render: (_, p) => (p.loaderId ? '启明开发区装货企业' : enterpriseName(state, p.enterpriseId, p.extEnterprise)),
    },
    {title: '从业资格证', render: (_, p) => <CertCell expires={p.cert.expires} now={state.now} />},
    {
      title: '培训学时',
      dataIndex: 'trainingHours',
      render: h => (
        <span className="nowrap">
          {h} {h < TRAINING_HOURS_REQUIRED && <Status value="不通过" />}
        </span>
      ),
    },
    {title: '码色', dataIndex: 'code', render: c => <CodeBadge code={c} />},
    {title: '上岗状态', dataIndex: 'status', render: s => <Status value={s} />},
    {title: '联系电话', dataIndex: 'phone'},
  ];
  return (
    <>
      <Segmented options={PEOPLE_ROLES.filter(r => people.some(p => p.role === r))} value={role} onChange={setRole} />
      <Table {...table} className="segmented-table" dataSource={rows} columns={columns} />
    </>
  );
}

export function TankTable({state, tanks}) {
  const plate = t => state.vehicles.find(v => v.id === t.vehicleId)?.plate || '备用罐体';
  const columns = [
    {title: '罐体编号', dataIndex: 'no'},
    {title: '所在车辆', render: (_, t) => plate(t)},
    {title: '罐体类型', render: (_, t) => TANK_KINDS[t.kind].name},
    {title: '适装介质', render: (_, t) => t.media.map(mediumName).join('、')},
    {title: '检验有效期', render: (_, t) => <CertCell expires={t.inspection.expires} now={state.now} />},
  ];
  return <Table {...table} dataSource={tanks} columns={columns} />;
}
