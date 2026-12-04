// Enterprise profile: fleet and staff, trips, alerts and orders, monthly risk
// trend, rectification and review items, filed systems and monitoring staff.
import React, {useMemo} from 'react';
import {Descriptions, Table} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {CertCell} from '../../components/CertCell.jsx';
import {CodeBadge} from '../../components/CodeBadge.jsx';
import {CheckList} from '../../components/CheckList.jsx';
import {EntityLink} from '../../components/EntityLink.jsx';
import {LineChart} from '../../components/charts/LineChart.jsx';
import {ProfileFrame} from './ProfileFrame.jsx';
import {AlarmTable, LedgerTable, TripTable} from './ProfileTables.jsx';
import {alarmsOf, riskTrend, summary, tripsOf} from '../../domain/profiles.mjs';
import {ENTERPRISE_RISK, measuresFor} from '../../domain/credit.mjs';
import {INSTITUTIONS} from '../../domain/catalog.mjs';
import {requiredMonitors} from '../../domain/gate.mjs';

function Fleet({state, vehicles, people}) {
  const vColumns = [
    {title: '车辆', render: (_, v) => <EntityLink id={v.id}>{v.plate}</EntityLink>},
    {title: '安全码', dataIndex: 'code', render: c => <CodeBadge code={c} />},
    {title: '道路运输证', render: (_, v) => <CertCell expires={v.licenses.transport.expires} now={state.now} />},
    {title: '状态', dataIndex: 'state'},
  ];
  const pColumns = [
    {title: '姓名', render: (_, p) => <EntityLink id={p.id}>{p.name}</EntityLink>},
    {title: '岗位', dataIndex: 'role'},
    {title: '码色', dataIndex: 'code', render: c => <CodeBadge code={c} />},
    {title: '记分', dataIndex: 'score'},
    {title: '上岗', dataIndex: 'status', render: s => <Status value={s} />},
  ];
  return (
    <div className="profile-two">
      <Table rowKey="id" size="small" dataSource={vehicles} columns={vColumns} pagination={{defaultPageSize: 8}} />
      <Table rowKey="id" size="small" dataSource={people} columns={pColumns} pagination={{defaultPageSize: 8}} />
    </div>
  );
}

function Compliance({e, fleet}) {
  const need = requiredMonitors(fleet);
  const items = [
    {
      key: 'm',
      name: `监控人员 ${e.monitorStaff} 名（需 ${need} 名）`,
      pass: e.monitorStaff >= need,
      detail: '每 100 辆车 1 名，最低 2 名',
    },
    ...INSTITUTIONS.map(n => ({
      key: n,
      name: n,
      pass: e.institutions[n],
      detail: e.institutions[n] ? '已备案' : '未备案',
    })),
    ...e.pendingReview.map((r, i) => ({key: `r${i}`, name: r.item, pass: false, detail: r.detail})),
  ];
  return <CheckList items={items} />;
}

export function EnterpriseProfile({state, history, id}) {
  const e = state.enterprises.find(x => x.id === id);
  const data = useMemo(() => {
    const trips = tripsOf(state, history, w => w.enterpriseId === id);
    const alarms = alarmsOf(state, history, a => a.enterpriseId === id);
    return {trips, alarms, sum: summary(trips, alarms), trend: riskTrend(state, e)};
  }, [state, history, id, e]);
  const vehicles = state.vehicles.filter(v => v.enterpriseId === id);
  const people = state.people.filter(p => p.enterpriseId === id);
  const ledger = state.credit.ledger.filter(l => l.kind === 'enterprise' && l.subjectId === id);
  const info = [
    {key: 'name', label: '企业全称', children: e.name},
    {key: 'district', label: '所在区县', children: <EntityLink id={e.district}>{e.district}</EntityLink>},
    {key: 'license', label: '危货运输许可', children: <CertCell expires={e.license.expires} now={state.now} />},
    {key: 'no', label: '许可证号', children: e.license.no},
    {key: 'escort', label: '电子押运', children: e.eEscortNo || '未参与试点'},
    {key: 'measures', label: '差异化措施', children: measuresFor('enterprise', e.risk).join('；')},
  ];
  const tabs = [
    {
      key: 'info',
      label: '基本信息与风险',
      children: (
        <div className="profile-two">
          <Descriptions column={1} size="small" items={info} />
          <LineChart
            points={data.trend}
            unit="分"
            label="近 6 个月风险评价得分"
            labelEvery={1}
            min={50}
            thresholds={[
              {label: '低风险线', value: ENTERPRISE_RISK.low},
              {label: '中风险线', value: ENTERPRISE_RISK.medium, className: 'is-warn'},
            ]}
          />
        </div>
      ),
    },
    {
      key: 'fleet',
      label: `车辆与人员 ${vehicles.length} / ${people.length}`,
      children: <Fleet state={state} vehicles={vehicles} people={people} />,
    },
    {key: 'trips', label: `运单 ${data.sum.trips}`, children: <TripTable state={state} rows={data.trips} />},
    {key: 'alarms', label: `报警 ${data.sum.alarms}`, children: <AlarmTable rows={data.alarms} />},
    {key: 'compliance', label: '制度、配备与审查', children: <Compliance e={e} fleet={vehicles.length} />},
    {key: 'ledger', label: '评价记录', children: <LedgerTable rows={ledger} />},
  ];
  return (
    <ProfileFrame
      storageKey="enterprise"
      title={`企业画像 · ${e.short}`}
      subtitle="近 30 天运单与报警（含今日实时）· 演示数据"
      tags={<Status value={`${e.risk}风险`} />}
      figures={[
        ['月度评价得分', e.riskScore],
        ['车辆 / 人员', `${vehicles.length} / ${people.length}`],
        ['近 30 天运单', data.sum.trips],
        ['违章率 / 百单', data.sum.rate],
        ['未处置报警', data.sum.open],
      ]}
      tabs={tabs}
    />
  );
}
