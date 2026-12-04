// Driver / escort profile: qualification, code curve and ledger, trips, alerts,
// training records, appeals and recovery.
import React, {useMemo} from 'react';
import {Descriptions, Table} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {CertCell} from '../../components/CertCell.jsx';
import {CodeBadge} from '../../components/CodeBadge.jsx';
import {EntityLink} from '../../components/EntityLink.jsx';
import {LineChart} from '../../components/charts/LineChart.jsx';
import {ProfileFrame} from './ProfileFrame.jsx';
import {AlarmTable, LedgerTable, TripTable} from './ProfileTables.jsx';
import {alarmsOf, scoreTimeline, summary, trainingRecords, tripsOf} from '../../domain/profiles.mjs';
import {THRESHOLDS, measuresFor} from '../../domain/credit.mjs';
import {formatTime} from '../../domain/time.mjs';

function Reviews({state, id}) {
  const rows = [
    ...state.credit.appeals
      .filter(a => a.subjectId === id)
      .map(a => ({id: a.id, time: a.time, kind: '记分申诉', text: a.reason, status: a.status})),
    ...state.credit.recoveries
      .filter(r => r.driverId === id)
      .map(r => ({id: r.id, time: r.appliedAt, kind: '红码恢复申请', text: '3 天线上培训已完成', status: r.status})),
  ];
  const columns = [
    {title: '时间', dataIndex: 'time', render: formatTime},
    {title: '事项', dataIndex: 'kind'},
    {title: '内容', dataIndex: 'text'},
    {title: '状态', dataIndex: 'status', render: s => <Status value={s} />},
  ];
  return (
    <Table
      rowKey="id"
      size="small"
      dataSource={rows}
      columns={columns}
      pagination={false}
      locale={{emptyText: '无申诉与恢复申请'}}
    />
  );
}

export function PersonProfile({state, history, id}) {
  const p = state.people.find(x => x.id === id);
  const driver = p.role === '驾驶员';
  const data = useMemo(() => {
    const trips = tripsOf(state, history, w => w.driverId === id);
    const alarms = alarmsOf(state, history, a => a.driverId === id);
    return {trips, alarms, sum: summary(trips, alarms), curve: scoreTimeline(state, 'driver', p)};
  }, [state, history, id, p]);
  const ledger = state.credit.ledger.filter(l => l.kind === 'driver' && l.subjectId === id);
  const enterprise = state.enterprises.find(e => e.id === p.enterpriseId);
  const info = [
    {key: 'role', label: '岗位', children: p.role},
    {
      key: 'ent',
      label: '所属单位',
      children: enterprise ? (
        <EntityLink id={enterprise.id}>{enterprise.short}</EntityLink>
      ) : (
        p.extEnterprise || '启明开发区'
      ),
    },
    {key: 'cert', label: '从业资格证', children: <CertCell expires={p.cert.expires} now={state.now} />},
    {key: 'certNo', label: '证号', children: p.cert.no},
    {key: 'id', label: '身份证（脱敏）', children: p.idCard},
    {key: 'phone', label: '电话（脱敏）', children: p.phone},
    {key: 'hours', label: '培训学时', children: `${p.trainingHours} 学时`},
    {key: 'measures', label: '差异化措施', children: measuresFor('driver', p.code).join('；')},
  ];
  const tabs = [
    {key: 'info', label: '一人一档', children: <Descriptions column={{xs: 1, md: 2}} size="small" items={info} />},
    {
      key: 'curve',
      label: '码色与记分',
      children: (
        <>
          <LineChart
            points={data.curve}
            unit="分"
            label="近 30 天记分变化"
            thresholds={[
              {label: '黄码线', value: THRESHOLDS.driver.yellow, className: 'is-warn'},
              {label: '红码线', value: THRESHOLDS.driver.red, className: 'is-red'},
            ]}
          />
          <LedgerTable rows={ledger} />
        </>
      ),
    },
    driver && {
      key: 'trips',
      label: `运单 ${data.sum.trips}`,
      children: <TripTable state={state} rows={data.trips} show={['vehicle']} />,
    },
    driver && {key: 'alarms', label: `报警 ${data.sum.alarms}`, children: <AlarmTable rows={data.alarms} />},
    {
      key: 'training',
      label: '培训记录',
      children: (
        <Table
          rowKey="course"
          size="small"
          dataSource={trainingRecords(state, p)}
          pagination={false}
          columns={[
            {title: '日期', dataIndex: 'date'},
            {title: '课程', dataIndex: 'course'},
            {title: '学时', dataIndex: 'hours'},
          ]}
        />
      ),
    },
    {key: 'reviews', label: '申诉与恢复', children: <Reviews state={state} id={id} />},
  ].filter(Boolean);
  return (
    <ProfileFrame
      storageKey="person"
      title={`人员画像 · ${p.name}`}
      subtitle={`${p.role} · 近 30 天（含今日实时）· 演示数据`}
      tags={
        <>
          <CodeBadge code={p.code} size="large" />
          <Status value={p.status} />
        </>
      }
      figures={[
        ['当前记分', p.score],
        ['近 30 天运单', driver ? data.sum.trips : '—'],
        ['近 30 天报警', driver ? data.sum.alarms : '—'],
        ['培训学时', p.trainingHours],
        ['连续驾驶', driver ? `${Math.floor(p.continuousDrivingMin / 60)} 时 ${p.continuousDrivingMin % 60} 分` : '—'],
      ]}
      tabs={tabs}
    />
  );
}
