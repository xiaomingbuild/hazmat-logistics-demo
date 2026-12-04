// Command centre for the video wall, in the benchmark-city style: a blue frame with
// white content panels, module navigation on top, and five screen modules.
// Designed for 1920 × 1080 and scaled to fit; every figure is live demo data.
import React, {useState} from 'react';
import {useStore} from '../../shell/StoreProvider.jsx';
import {navigate} from '../../shell/router.js';
import {useViewState} from '../../view-state.jsx';
import {VehicleDrawer} from '../../components/vehicle/VehicleDrawer.jsx';
import {ScreenFrame} from './ScreenFrame.jsx';
import {WallHeader} from './WallHeader.jsx';
import {RunView} from './views/RunView.jsx';
import {VideoView} from './views/VideoView.jsx';
import {AnomalyView} from './views/AnomalyView.jsx';
import {ScoreView} from './views/ScoreView.jsx';
import {SuperviseView} from './views/SuperviseView.jsx';
import {spotChecks} from '../../domain/supervision.mjs';

export function CockpitPage({onTools}) {
  const {state, history, role} = useStore();
  const [view, setView] = useViewState('cockpit:view', 'run');
  const [vehicleId, setVehicleId] = useState(null);
  const pending = spotChecks(state, history).filter(i => i.status === '未下发').length;
  const views = {
    run: <RunView state={state} history={history} onVehicle={setVehicleId} onSupervise={() => setView('supervise')} />,
    video: <VideoView state={state} />,
    anomaly: <AnomalyView state={state} history={history} />,
    score: <ScoreView state={state} history={history} />,
    supervise: <SuperviseView state={state} history={history} />,
  };
  return (
    <ScreenFrame>
      <div className="wall">
        <WallHeader
          view={view}
          onView={setView}
          now={state.now}
          onTools={onTools}
          onExit={() => navigate(role.home === 'cockpit' ? 'costs' : role.home)}
          badge={pending}
        />
        <main className="wall-body">{views[view] || views.run}</main>
      </div>
      {vehicleId && <VehicleDrawer state={state} vehicleId={vehicleId} onClose={() => setVehicleId(null)} />}
    </ScreenFrame>
  );
}
