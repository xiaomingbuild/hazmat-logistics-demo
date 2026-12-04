// County profile: assessment score breakdown, enterprises and their risk,
// trips and alerts, alert-type mix.
import React, {useMemo} from 'react';
import {Table} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {EntityLink} from '../../components/EntityLink.jsx';
import {BarList} from '../../components/charts/BarList.jsx';
import {ProfileFrame} from './ProfileFrame.jsx';
import {AlarmTable} from './ProfileTables.jsx';
import {alarmsOf, summary, tripsOf} from '../../domain/profiles.mjs';
import {districtScores, SCORE_ITEMS} from '../../domain/district-score.mjs';

export function DistrictProfile({state, history, id}) {
  const data = useMemo(() => {
    const ents = new Set(state.enterprises.filter(e => e.district === id).map(e => e.id));
    const trips = tripsOf(state, history, w => ents.has(w.enterpriseId));
    const alarms = alarmsOf(state, history, a => ents.has(a.enterpriseId));
    const scores = districtScores(state, history);
    return {trips, alarms, sum: summary(trips, alarms), scores, score: scores.find(s => s.district === id)};
  }, [state, history, id]);
  const enterprises = state.enterprises.filter(e => e.district === id);
  const rank = data.scores.findIndex(s => s.district === id) + 1;
  const types = new Map();
  for (const a of data.alarms) types.set(a.type, (types.get(a.type) || 0) + 1);
  const columns = [
    {title: '企业', render: (_, e) => <EntityLink id={e.id}>{e.short}</EntityLink>},
    {title: '车辆数', render: (_, e) => state.vehicles.filter(v => v.enterpriseId === e.id).length},
    {title: '评价得分', dataIndex: 'riskScore'},
    {title: '月度风险', dataIndex: 'risk', render: r => <Status value={`${r}风险`} />},
  ];
  const tabs = [
    {
      key: 'score',
      label: '考核得分',
      children: (
        <BarList
          rows={SCORE_ITEMS.map(i => ({label: i.name, value: data.score.parts[i.key], unit: `/ ${i.max} 分`}))}
          label="考核得分构成"
        />
      ),
    },
    {
      key: 'ents',
      label: `企业 ${enterprises.length}`,
      children: <Table rowKey="id" size="small" dataSource={enterprises} columns={columns} pagination={false} />,
    },
    {
      key: 'types',
      label: '报警构成',
      children: (
        <BarList
          rows={[...types].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({label, value, unit: '次'}))}
          label="报警类型构成"
        />
      ),
    },
    {key: 'alarms', label: `报警 ${data.sum.alarms}`, children: <AlarmTable rows={data.alarms} />},
  ];
  return (
    <ProfileFrame
      storageKey="district"
      title={`县区画像 · ${id}`}
      subtitle="近 30 天（含今日实时）· 演示数据"
      tags={<Status value={`考核排名 第 ${rank} / ${data.scores.length}`} />}
      figures={[
        ['考核得分', data.score.total.toFixed(2)],
        ['危运企业', enterprises.length],
        ['近 30 天运单', data.sum.trips],
        ['违章率 / 百单', data.sum.rate],
        ['未处置报警', data.sum.open],
      ]}
      tabs={tabs}
    />
  );
}
