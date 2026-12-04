// Full-screen 3D situation view for the projector: the 3D map fills the whole
// wall, with a slim heads-up bar (clock, today's figures, legend) and an exit.
import React, {useEffect} from 'react';
import {Map3D} from '../../components/map3d/Map3D.jsx';
import {ScreenClock} from './ScreenClock.jsx';
import {todayOverview} from '../../domain/overview.mjs';

const OPEN = new Set(['待处置', '处置中']);

function Figures({state}) {
  const o = todayOverview(state);
  const open = state.alarms.filter(a => OPEN.has(a.status));
  const red = state.vehicles.filter(v => v.code === '红').length;
  const cells = [
    ['在途车辆', o.inTransit, '辆'],
    ['今日运单', o.waybills, '单'],
    ['今日报警', o.alarms, '起'],
    ['未处置报警', open.length, '起'],
    ['红码车辆', red, '辆'],
  ];
  return (
    <ul className="map3d-figures" aria-label="今日态势">
      {cells.map(([k, v, unit]) => (
        <li key={k}>
          <span>{k}</span>
          <strong>
            {v}
            <small>{unit}</small>
          </strong>
        </li>
      ))}
    </ul>
  );
}

function Legend() {
  return (
    <ul className="map3d-legend" aria-label="图例">
      <li>
        <i className="legend-swatch code-green" />
        <i className="legend-swatch code-yellow" />
        <i className="legend-swatch code-red" />
        罐体色带：绿 / 黄 / 红码
      </li>
      <li>放大显示：有未处置报警的车辆（三级另附文字）</li>
    </ul>
  );
}

export function MapFullscreen({state, vehicles, mode, onVehicle, onClose}) {
  useEffect(() => {
    const onKey = e => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="map3d-fullscreen" role="dialog" aria-label="全市危货运输三维态势">
      <Map3D
        vehicles={vehicles}
        alarms={state.alarms}
        mode={mode}
        onVehicleClick={onVehicle}
        initialView="cruise"
        label="全市危货运输三维态势示意"
      />
      <header className="map3d-hud">
        <h2>全市危险货物运输三维态势</h2>
        <ScreenClock now={state.now} />
        <button type="button" className="map3d-exit" onClick={onClose}>
          退出全屏
        </button>
      </header>
      <Figures state={state} />
      <Legend />
    </div>
  );
}
