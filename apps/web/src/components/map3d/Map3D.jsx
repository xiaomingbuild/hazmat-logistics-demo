// React wrapper of the 3D schematic map. The scene lives outside React; this
// component feeds it the vehicles and offers the camera views. Without WebGL
// it says so and the caller keeps the flat map.
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {LEVELS} from '../../domain/alerts.mjs';
import {MAP_NOTE} from '../map/SchematicMap.jsx';
import {createScene, prepareScene, webglAvailable} from './scene.js';
import {loadTerrain} from './load-terrain.js';
import {BOUNDARY_SOURCE} from './boundaries3d.js';

const OPEN = new Set(['待处置', '处置中']);
const VIEW_BUTTONS = [
  {key: 'river', label: '沿河主线'},
  {key: 'city', label: '全市'},
  {key: 'park', label: '启明开发区'},
  {key: 'cruise', label: '巡航'},
];

// The highest open alarm level per vehicle, in words.
function alarmText(alarms) {
  const top = new Map();
  for (const a of alarms)
    if (OPEN.has(a.status) && a.level > (top.get(a.vehicleId) || 0)) top.set(a.vehicleId, a.level);
  return new Map([...top].map(([id, level]) => [id, {level, text: `${LEVELS[level].name} · ${LEVELS[level].label}`}]));
}

// Builds the 3D view ahead of use (idle time on the cockpit), so the first
// click on 三维 only attaches it.
export function prepare3D() {
  if (!webglAvailable()) return Promise.resolve();
  return loadTerrain().then(prepareScene);
}

export function Map3D({vehicles, alarms, mode, onVehicleClick, label, initialView = 'river'}) {
  const holder = useRef(null);
  const api = useRef(null);
  const [view, setView] = useState(initialView);
  const supported = useMemo(webglAvailable, []);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  // Bumped when the graphics context is lost, to rebuild the scene.
  const [generation, setGeneration] = useState(0);
  const [reset, setReset] = useState(false);
  const latest = useRef({vehicles: [], mode});
  const click = useRef(onVehicleClick);
  click.current = onVehicleClick;

  useEffect(() => {
    if (failed) return <p className="map3d-unsupported">地形数据加载失败，请使用平面地图。</p>;
    if (!supported) return undefined;
    let disposed = false;
    loadTerrain()
      .then(() => {
        if (disposed) return;
        api.current = createScene(holder.current, {
          onVehicle: id => click.current?.(id),
          onLost: () => {
            setReset(true);
            setTimeout(() => setGeneration(g => g + 1), 800);
          },
        });
        setReset(false);
        // The scene is kept between openings: always start from this view's
        // own camera, so the highlighted button and the picture agree.
        if (initialView === 'cruise') api.current.setCruise(true);
        else api.current.setView(initialView);
        api.current.update(latest.current);
        setReady(true);
      })
      .catch(() => setFailed(true));
    return () => {
      disposed = true;
      api.current?.dispose();
      api.current = null;
    };
    // Built once (and again after a lost context); views change through the buttons.
  }, [supported, generation]);

  const alarmed = useMemo(() => alarmText(alarms), [alarms]);
  useEffect(() => {
    const list = vehicles.map(v => ({
      id: v.id,
      plate: v.plate,
      code: v.code,
      moving: v.state === '在途',
      routeId: v.routeId,
      progress: v.progress,
      pos: v.pos,
      alarm: alarmed.get(v.id)?.text || null,
      alarmLevel: alarmed.get(v.id)?.level || 0,
    }));
    latest.current = {vehicles: list, mode};
    api.current?.update(latest.current);
  }, [vehicles, alarmed, mode]);

  const choose = key => {
    setView(key);
    if (key === 'cruise') api.current?.setCruise(true);
    else api.current?.setView(key);
  };
  if (failed) return <p className="map3d-unsupported">地形数据加载失败，请使用平面地图。</p>;
  if (!supported) return <p className="map3d-unsupported">当前设备不支持三维显示（WebGL），请使用平面地图。</p>;
  return (
    <figure className="map3d" aria-label={label}>
      <div className="map3d-canvas" ref={holder} />
      {!ready && <p className="map3d-unsupported map3d-loading">正在加载地形…</p>}
      {reset && <p className="map3d-unsupported map3d-loading">三维画面已重置，正在恢复…</p>}
      <div className="map3d-views" role="group" aria-label="三维视角">
        {VIEW_BUTTONS.map(b => (
          <button key={b.key} type="button" className={b.key === view ? 'is-active' : ''} onClick={() => choose(b.key)}>
            {b.label}
          </button>
        ))}
      </div>
      <figcaption className="map-note map3d-note">
        {BOUNDARY_SOURCE} · 地形、城区、河流、路网、铁路均为程序生成的虚构地图 · 园区为
        {MAP_NOTE}
      </figcaption>
    </figure>
  );
}
