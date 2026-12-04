// True when the viewer asked the system for less motion; the dispatch screen
// then stops its packets, trucks and drifting map.
import {useEffect, useState} from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

export function useReducedMotion() {
  const [reduced, setReduced] = useState(() => Boolean(globalThis.matchMedia?.(QUERY).matches));
  useEffect(() => {
    const media = globalThis.matchMedia?.(QUERY);
    if (!media) return undefined;
    const sync = () => setReduced(media.matches);
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);
  return reduced;
}
