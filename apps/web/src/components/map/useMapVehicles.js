// Turns state vehicles into map points. Moving vehicles drift slowly along their
// routes in the view only; the stored progress is not touched.
import {useEffect, useMemo, useState} from 'react';
import {vehiclePoint} from '../../domain/geo.mjs';

const OPEN = new Set(['待处置', '处置中']);
const STEP = 0.004;

export function useDrift(intervalMs = 1500) {
  const [drift, setDrift] = useState(0);
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return undefined;
    const timer = setInterval(() => setDrift(d => d + STEP), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return drift;
}

export function useMapVehicles(state, {vehicles, selectedId, labelIds = []} = {}) {
  const drift = useDrift();
  const alarmed = useMemo(
    () => new Set(state.alarms.filter(a => OPEN.has(a.status)).map(a => a.vehicleId)),
    [state.alarms],
  );
  const list = vehicles || state.vehicles;
  return list.map(v => {
    const point = vehiclePoint(v, v.state === '在途' ? drift : 0);
    return {
      id: v.id,
      plate: v.plate,
      code: v.code,
      x: point.x,
      y: point.y,
      alarm: alarmed.has(v.id),
      selected: v.id === selectedId,
      showLabel: v.id === selectedId || labelIds.includes(v.id),
    };
  });
}
