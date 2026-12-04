// A clock that keeps running between actions: the demo time plus the seconds
// since it last changed (display only; the stored demo clock is untouched).
import React, {useEffect, useState} from 'react';
import {addMinutes} from '../../domain/time.mjs';

export function ScreenClock({now}) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    setElapsed(0);
    const timer = setInterval(() => setElapsed(s => s + 1), 1000);
    return () => clearInterval(timer);
  }, [now]);
  const shown = addMinutes(now, Math.floor(elapsed / 60));
  const seconds = String(elapsed % 60).padStart(2, '0');
  return (
    <span className="screen-clock">
      {shown.slice(0, 10)} {shown.slice(11, 16)}:{seconds} · 演示时钟
    </span>
  );
}
