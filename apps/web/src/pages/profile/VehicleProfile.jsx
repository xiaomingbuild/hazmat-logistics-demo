// Vehicle profile: licences and tank, current waybill and position, trips,
// alerts, safety-code curve and score ledger.
import React, {useMemo} from 'react';
import {Button, Descriptions} from 'antd';
import {CertCell} from '../../components/CertCell.jsx';
import {CodeBadge} from '../../components/CodeBadge.jsx';
import {EntityLink} from '../../components/EntityLink.jsx';
import {LineChart} from '../../components/charts/LineChart.jsx';
import {navigate} from '../../shell/router.js';
import {ProfileFrame} from './ProfileFrame.jsx';
import {AlarmTable, LedgerTable, TripTable} from './ProfileTables.jsx';
import {alarmsOf, scoreTimeline, summary, tripsOf} from '../../domain/profiles.mjs';
import {THRESHOLDS, measuresFor} from '../../domain/credit.mjs';
import {TANK_KINDS, mediumName} from '../../domain/catalog.mjs';

const onOff = on => (on ? '在线' : '离线');
const deviceText = v =>
  `${onOff(v.terminal.online)} / ${onOff(v.video.online)} / ${v.activeSafety.aeb && v.activeSafety.surround ? '已配备' : '不全'}`;

export function VehicleProfile({state, history, id}) {
  const v = state.vehicles.find(x => x.id === id);
  const tank = state.tanks.find(t => t.id === v.tankId);
  const data = useMemo(() => {
    const trips = tripsOf(state, history, w => w.vehicleId === id);
    const alarms = alarmsOf(state, history, a => a.vehicleId === id);
    return {trips, alarms, sum: summary(trips, alarms), curve: scoreTimeline(state, 'vehicle', v)};
  }, [state, history, id, v]);
  const live = state.waybills.find(w => w.vehicleId === id && ['已签发', '装货中', '在途'].includes(w.status));
  const ledger = state.credit.ledger.filter(l => l.kind === 'vehicle' && l.subjectId === id);
  const enterprise = state.enterprises.find(e => e.id === v.enterpriseId);
  const info = [
    {
      key: 'ent',
      label: '所属企业',
      children: enterprise ? <EntityLink id={enterprise.id}>{enterprise.short}</EntityLink> : v.extEnterprise,
    },
    {key: 'trailer', label: '挂车', children: v.trailerPlate},
    {key: 'driving', label: '行驶证', children: <CertCell expires={v.licenses.driving.expires} now={state.now} />},
    {
      key: 'transport',
      label: '道路运输证',
      children: <CertCell expires={v.licenses.transport.expires} now={state.now} />,
    },
    {key: 'tank', label: '罐体', children: tank ? `${tank.no} · ${TANK_KINDS[tank.kind].name}` : '—'},
    {key: 'media', label: '适装介质', children: tank ? tank.media.map(mediumName).join('、') : '—'},
    {
      key: 'inspect',
      label: '罐检有效期',
      children: tank ? <CertCell expires={tank.inspection.expires} now={state.now} /> : '—',
    },
    {
      key: 'device',
      label: '终端 / 视频 / 主动安全',
      children: deviceText(v),
    },
    {
      key: 'now',
      label: '当前运单',
      children: live ? (
        <Button
          type="link"
          className="cell-link"
          onClick={() => navigate('waybills', live.id)}
        >{`${live.no} · ${live.status}`}</Button>
      ) : (
        '无'
      ),
    },
    {key: 'measures', label: '差异化措施', children: measuresFor('vehicle', v.code).join('；')},
  ];
  const tabs = [
    {key: 'info', label: '一车一档', children: <Descriptions column={{xs: 1, md: 2}} size="small" items={info} />},
    {
      key: 'curve',
      label: '安全码与记分',
      children: (
        <>
          <LineChart
            points={data.curve}
            unit="分"
            label="近 30 天记分变化"
            thresholds={[
              {label: '黄码线', value: THRESHOLDS.vehicle.yellow, className: 'is-warn'},
              {label: '红码线', value: THRESHOLDS.vehicle.red, className: 'is-red'},
            ]}
          />
          <LedgerTable rows={ledger} />
        </>
      ),
    },
    {
      key: 'trips',
      label: `运单 ${data.sum.trips}`,
      children: <TripTable state={state} rows={data.trips} show={['driver']} />,
    },
    {key: 'alarms', label: `报警 ${data.sum.alarms}`, children: <AlarmTable rows={data.alarms} />},
  ];
  return (
    <ProfileFrame
      storageKey="vehicle"
      title={`车辆画像 · ${v.plate}`}
      subtitle={`${v.local ? '本地车辆' : '外地车辆（部级下发）'} · 近 30 天（含今日实时）· 演示数据`}
      tags={<CodeBadge code={v.code} size="large" label={`安全码 ${v.code}码`} />}
      figures={[
        ['当前记分', v.score],
        ['近 30 天运单', data.sum.trips],
        ['近 30 天报警', data.sum.alarms],
        ['违章率 / 百单', data.sum.rate],
        ['当前状态', v.state],
      ]}
      tabs={tabs}
    />
  );
}
