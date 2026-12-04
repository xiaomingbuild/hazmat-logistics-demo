// Steps through the agents' events one at a time, so the panorama, the agent
// lanes and the stream all show the same event "being handled". Hovering the
// stream pauses it.
import {useEffect, useState} from 'react';

export const CYCLE_MS = 2800;

export function useEventCycle(events, paused) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (paused || events.length < 2) return undefined;
    const timer = setInterval(() => setIndex(i => (i + 1) % events.length), CYCLE_MS);
    return () => clearInterval(timer);
  }, [paused, events.length]);
  const at = events.length ? index % events.length : 0;
  return {current: events[at] || null, index: at, serial: index};
}
