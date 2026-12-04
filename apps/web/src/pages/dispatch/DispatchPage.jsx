// Home dispatch screen (inside the shell, left nav kept), on one three-column
// grid. Top: a ticker; then today's alert levels and types and the 3D-map
// thumbnail; the collaboration panorama with the agents handling events beside
// the agent lanes. Then a row of charts (hourly, the county map, credit codes), and
// at the bottom the rolling event monitor. Every figure is live demo data.
import React, {Suspense, lazy, useState} from 'react';
import {useStore} from '../../shell/StoreProvider.jsx';
import {navigate} from '../../shell/router.js';
import {VehicleDrawer} from '../../components/vehicle/VehicleDrawer.jsx';
import {usePrepare3D} from '../../components/map3d/use-prepare-3d.js';
import {DispatchTopBar} from './DispatchTopBar.jsx';
import {IndicatorTicker} from './IndicatorTicker.jsx';
import {LoopPanorama} from './LoopPanorama.jsx';
import {AgentLanes} from './AgentLanes.jsx';
import {EventStream} from './EventStream.jsx';
import {MapThumb} from './MapThumb.jsx';
import {AlertLevels} from './AlertLevels.jsx';
import {AgentDecision} from './AgentDecision.jsx';
import {AlarmTypeDonut} from './AlarmTypeDonut.jsx';
import {HourlyColumns} from './HourlyColumns.jsx';
import {DistrictLiveMap} from './DistrictLiveMap.jsx';
import {CodeRiskBars} from './CodeRiskBars.jsx';
import {useDispatchData} from './use-dispatch-data.js';
import {useEventCycle} from './use-event-cycle.js';
import {useReducedMotion} from './use-reduced-motion.js';

const MapFullscreen = lazy(() => import('../cockpit/MapFullscreen.jsx').then(m => ({default: m.MapFullscreen})));

export function DispatchPage({onTools}) {
  const {state} = useStore();
  const still = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [full, setFull] = useState(false);
  const [vehicleId, setVehicleId] = useState(null);
  usePrepare3D();
  const d = useDispatchData(state);
  const {current, index, serial} = useEventCycle(d.events, paused || full);
  return (
    <div className="dsp">
      <DispatchTopBar now={state.now} paused={paused} onWall={() => navigate('cockpit')} onTools={onTools} />
      <IndicatorTicker items={d.ticker} />
      {/* One grid for the whole screen, so every block lines up with the others. */}
      <div className="dsp-board">
        <AlertLevels data={d.levels} onOpen={navigate} />
        <AlarmTypeDonut types={d.types} />
        <MapThumb vehicles={state.vehicles} still={still} onOpen={() => setFull(true)} />
        <section className="dsp-panel dsp-stage-panel">
          <h2>
            协同监管闭环 <small>点击环节或 Agent 进入对应业务</small>
          </h2>
          <LoopPanorama
            figures={d.figures}
            current={current}
            serial={serial}
            counts={d.counts}
            still={still}
            onOpen={navigate}
          />
          <AgentDecision current={current} serial={serial} />
        </section>
        <AgentLanes events={d.events} current={current} counts={d.counts} onOpen={navigate} />
        <HourlyColumns hours={d.hours} />
        <DistrictLiveMap rows={d.districts} onOpen={navigate} />
        <CodeRiskBars panels={d.codes} onOpen={navigate} />
        <EventStream events={d.events} index={index} serial={serial} onPause={setPaused} onOpen={navigate} />
      </div>
      {full && (
        <Suspense fallback={null}>
          <MapFullscreen
            state={state}
            vehicles={d.shown}
            mode="mid"
            onVehicle={setVehicleId}
            onClose={() => setFull(false)}
          />
        </Suspense>
      )}
      {vehicleId && <VehicleDrawer state={state} vehicleId={vehicleId} onClose={() => setVehicleId(null)} />}
    </div>
  );
}
