// Electronic escort pilot: seat workbench for the pilot fleet, person-to-vehicle
// ratio, three monitoring classes, seat calls and the saving fed to the dashboard.
import React, {useMemo} from 'react';
import {Alert, Button} from 'antd';
import {useStore} from '../../shell/StoreProvider.jsx';
import {navigate} from '../../shell/router.js';
import {PageHeading} from '../../components/PageHeading.jsx';
import {BenchmarkNote} from '../../components/BasisTag.jsx';
import {MonitorClasses, SeatQueue, StatusWall} from './EscortPanels.jsx';
import {computeIndicators} from '../../domain/indicators.mjs';

const PILOT = new Set(['E01', 'E02']);
// Seats on duty in the demo; the ratio follows from the pilot fleet.
const SEATS = 2;

export function EscortPage({page}) {
  const {state, history} = useStore();
  const vehicles = state.vehicles.filter(v => PILOT.has(v.enterpriseId));
  const escort = useMemo(() => computeIndicators(state, history).find(i => i.key === 'escort'), [state, history]);
  const ratio = Math.round(vehicles.length / SEATS);
  return (
    <>
      <PageHeading
        title={page.title}
        subtitle="远端坐席替代随车押运员：车辆运行、货物状态、驾驶行为三类在途监测，三级预警处置"
      />
      <Alert
        className="inline-error"
        type="warning"
        showIcon
        title="电子押运须先有地方规范性文件支撑，本页为试点演示"
      />
      <div className="work-strip" role="group" aria-label="试点概况">
        <div className="work-strip-item">
          <span>试点车辆</span>
          <strong>{vehicles.length}</strong>
        </div>
        <div className="work-strip-item">
          <span>在岗坐席</span>
          <strong>{SEATS}</strong>
        </div>
        <div className="work-strip-item">
          <span>人车比</span>
          <strong>1 : {ratio}</strong>
        </div>
        <div className="work-strip-item">
          <span>单车年节约（折算）</span>
          <strong>{escort.current} 万元</strong>
        </div>
        <div className="work-strip-action">
          <BenchmarkNote text="人车比 1 : 9；单车节约约 6 万元 / 年" source="对标专题：电子押运坐席与降本成效" />
          <Button onClick={() => navigate('costs')}>效益核算 → 降本看板</Button>
        </div>
      </div>
      <StatusWall state={state} vehicles={vehicles} />
      <MonitorClasses state={state} vehicles={vehicles} />
      <SeatQueue state={state} />
      <section className="surface">
        <h5>效益核算</h5>
        <ol className="kpi-process">
          {escort.process.map(p => (
            <li key={p}>{p}</li>
          ))}
        </ol>
      </section>
    </>
  );
}
