// A fixed 1920 × 1080 canvas scaled to fit the window, the usual way a
// command-centre screen keeps its layout on any display.
import React, {useLayoutEffect, useState} from 'react';

export const SCREEN = {width: 1920, height: 1080};

export function ScreenFrame({children}) {
  const [scale, setScale] = useState(1);
  useLayoutEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / SCREEN.width, window.innerHeight / SCREEN.height));
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
  return (
    <div className="screen-viewport">
      <div className="screen-canvas" style={{transform: `scale(${scale})`}}>
        {children}
      </div>
    </div>
  );
}
