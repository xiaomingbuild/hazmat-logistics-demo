// Flies one packet along a sampled route each time `key` changes: from the data
// source through the stage, the agent and the hub to the party that acts. One
// animation frame loop, only while the packet is in flight.
import {useEffect, useState} from 'react';
import {pointOn} from '../../domain/dispatch-layout.mjs';

const FLIGHT_MS = 2000;

export function usePacket(route, key, still) {
  const [point, setPoint] = useState(null);
  useEffect(() => {
    if (still || !route) return setPoint(null);
    let raf = 0;
    const start = performance.now();
    const step = now => {
      const t = (now - start) / FLIGHT_MS;
      if (t >= 1) return setPoint(null);
      setPoint(pointOn(route, t));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [key, still]);
  return point;
}
