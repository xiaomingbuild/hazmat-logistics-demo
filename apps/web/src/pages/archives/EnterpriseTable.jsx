// Enterprise archive: licence, fleet, monitoring-staff check, five filed systems
// and monthly risk; the name opens the enterprise profile.
import React from 'react';
import {Table} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {CertCell} from '../../components/CertCell.jsx';
import {EntityLink} from '../../components/EntityLink.jsx';
import {requiredMonitors} from '../../domain/gate.mjs';
import {INSTITUTIONS} from '../../domain/catalog.mjs';

const RISK_STATUS = {低: '低风险', 中: '中风险', 高: '高风险'};
const filed = e => INSTITUTIONS.filter(n => e.institutions[n]).length;

export function EnterpriseTable({state, enterprises}) {
  const fleetOf = id => state.vehicles.filter(v => v.enterpriseId === id).length;
  const columns = [
    {
      title: '企业',
      dataIndex: 'short',
      render: (v, e) => <EntityLink id={e.id}>{v}</EntityLink>,
    },
    {title: '区县', dataIndex: 'district'},
    {title: '危货运输许可', render: (_, e) => <CertCell expires={e.license.expires} now={state.now} />},
    {title: '车辆数', render: (_, e) => fleetOf(e.id), align: 'right'},
    {
      title: '监控人员',
      render: (_, e) => {
        const need = requiredMonitors(fleetOf(e.id));
        return (
          <span className="nowrap">
            {e.monitorStaff} / 需 {need} <Status value={e.monitorStaff >= need ? '通过' : '不通过'} />
          </span>
        );
      },
    },
    {title: '五项制度', render: (_, e) => `${filed(e)} / ${INSTITUTIONS.length}`},
    {title: '月度风险', dataIndex: 'risk', render: v => <Status value={RISK_STATUS[v]} />},
  ];
  return <Table rowKey="id" size="middle" dataSource={enterprises} columns={columns} scroll={{x: 'max-content'}} />;
}
