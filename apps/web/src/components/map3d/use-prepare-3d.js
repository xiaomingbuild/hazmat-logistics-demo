// Builds the 3D view in idle time a little after a page opens, so the 3D view
// and its full-screen view open at once. Three.js loads only then.
import {useEffect} from 'react';

export const load3D = () => import('./Map3D.jsx');

export function usePrepare3D() {
  useEffect(() => {
    const idle = window.requestIdleCallback || (f => setTimeout(f, 1));
    // The timeout makes sure it happens even if the page is never idle.
    const timer = setTimeout(() => idle(() => load3D().then(m => m.prepare3D()), {timeout: 3000}), 2500);
    return () => clearTimeout(timer);
  }, []);
}
