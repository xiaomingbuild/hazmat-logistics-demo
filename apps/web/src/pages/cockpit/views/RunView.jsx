// Vehicle operation (车辆运行): left rail switches before / during / after.
// Left: today, hourly trend, districts. Centre: the closed loop and the map with
// event focus (and segment reminder points before departure). Right: the stage's
// panels. Bottom: cost indicators and the park.
import React, {Suspense, lazy, useMemo, useState} from 'react';
import {AlertOutlined, EyeOutlined, FileSearchOutlined} from '@ant-design/icons';
import {SchematicMap} from '../../../components/map/SchematicMap.jsx';
import {MapSwitch} from '../MapSwitch.jsx';
import {useMapVehicles} from '../../../components/map/useMapVehicles.js';
import {OverviewPanel, Panel} from '../ScreenPanels.jsx';
import {HourTrend, DistrictPanel} from '../ScreenTrend.jsx';
import {ScreenLoop} from '../ScreenLoop.jsx';
import {FocusCard, useEventFocus} from '../ScreenFocus.jsx';
import {ScreenPark} from '../ScreenPark.jsx';
import {CostCards} from '../ScreenBottom.jsx';
import {RunSides} from './RunSides.jsx';
import {districtToday, hourlyToday, parkLive, parkToday, todayOverview} from '../../../domain/overview.mjs';
import {loopView} from '../../../domain/loop-view.mjs';
import {computeIndicators} from '../../../domain/indicators.mjs';
import {reminderPoints} from '../../../domain/voice-reminders.mjs';
import {load3D, usePrepare3D} from '../../../components/map3d/use-prepare-3d.js';
import {CITY, viewBoxOf} from '../../../domain/projection.mjs';

// Three.js loads only when the 3D view is first opened (or prepared in idle time).
const Map3D = lazy(() => load3D().then(m => ({default: m.Map3D})));
const MapFullscreen = lazy(() => import('../MapFullscreen.jsx').then(m => ({default: m.MapFullscreen})));
const LOADING = <p className="map3d-unsupported">正在加载三维场景…</p>;

const MODES = [
  {key: 'pre', label: '事前预警', icon: AlertOutlined},
  {key: 'mid', label: '事中监测', icon: EyeOutlined},
  {key: 'post', label: '事后监督', icon: FileSearchOutlined},
];
const BOTTOM = ['escort', 'fatigue', 'speeding', 'accidents'];
const OPEN = new Set(['待处置', '处置中']);
// The city is about square and the wall panel wide: map on the left, event
// card and legend in the column it leaves free on the right.
const WALL_VIEW = viewBoxOf(CITY);

// Short labels for the reminder points drawn on the map.
const SHORT = {accident: '事故多发', crowd: '人员密集', bend: '急弯陡坡', ramp: '匝道口'};

function ReminderMarks() {
  return reminderPoints().map(p => (
    <g key={p.id} transform={`translate(${p.x} ${p.y})`} className={`map-reminder reminder-${p.type}`}>
      <title>{`${p.label} · ${p.name}`}</title>
      <rect x="-11" y="-11" width="22" height="22" rx="4" />
      <text y="5" textAnchor="middle" className="map-reminder-mark">
        !
      </text>
      <text x="16" y="-12" className="map-reminder-label">
        {SHORT[p.type]}
      </text>
    </g>
  ));
}

export function RunView({state, history, onVehicle, onSupervise}) {
  const [mode, setMode] = useState('mid');
  const [dim, setDim] = useState('2d');
  const [full, setFull] = useState(false);
  usePrepare3D();
  const {focus, fresh} = useEventFocus(state);
  const shown = useMemo(() => {
    const open = new Set(state.alarms.filter(a => OPEN.has(a.status)).map(a => a.vehicleId));
    return state.vehicles.filter(v => v.state === '在途' || open.has(v.id));
  }, [state.vehicles, state.alarms]);
  const points = useMapVehicles(state, {vehicles: shown, selectedId: focus?.vehicleId});
  const indicators = useMemo(
    () => computeIndicators(state, history).filter(i => BOTTOM.includes(i.key)),
    [state, history],
  );
  return (
    <div className="wall-run">
      <nav className="wall-rail" aria-label="监管阶段">
        {MODES.map(m => {
          const Icon = m.icon;
          return (
            <button
              key={m.key}
              type="button"
              className={m.key === mode ? 'is-active' : ''}
              onClick={() => setMode(m.key)}
            >
              <Icon aria-hidden="true" />
              {m.label}
            </button>
          );
        })}
      </nav>
      <div className="wall-col">
        <OverviewPanel o={todayOverview(state)} />
        <HourTrend hours={hourlyToday(state)} nowHour={Number(state.now.slice(11, 13))} />
        <DistrictPanel rows={districtToday(state)} />
      </div>
      <div className="wall-center">
        <ScreenLoop loop={loopView(state)} />
        <Panel
          title="运行监控 · 示意地图"
          className="wall-map"
          extra={<MapSwitch dim={dim} onDim={setDim} onFull={() => setFull(true)} />}
        >
          {/* One 3D view at a time: the full-screen one takes the scene. */}
          {dim === '3d' && !full ? (
            <Suspense fallback={LOADING}>
              <Map3D
                vehicles={shown}
                alarms={state.alarms}
                mode={mode}
                onVehicleClick={onVehicle}
                label="危险货物运输车辆三维示意"
              />
            </Suspense>
          ) : (
            <SchematicMap
              vehicles={points}
              onVehicleClick={onVehicle}
              showResources={mode === 'post'}
              viewBox={WALL_VIEW}
              align="xMinYMid"
              label="危险货物运输车辆分布示意"
            >
              {mode === 'pre' && <ReminderMarks />}
            </SchematicMap>
          )}
          <FocusCard focus={focus} fresh={fresh} />
        </Panel>
      </div>
      <div className="wall-col">
        <RunSides mode={mode} state={state} history={history} onSupervise={onSupervise} />
      </div>
      {full && (
        <Suspense fallback={null}>
          <MapFullscreen
            state={state}
            vehicles={shown}
            mode={mode}
            onVehicle={onVehicle}
            onClose={() => setFull(false)}
          />
        </Suspense>
      )}
      <div className="wall-bottom">
        <Panel title="降本指标（与降本看板同源）" className="wall-costs">
          <div className="screen-kpis">
            <CostCards indicators={indicators} />
          </div>
        </Panel>
        <ScreenPark park={parkToday(state)} live={parkLive(state)} />
      </div>
    </div>
  );
}
