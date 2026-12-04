// Event focus on the map: a new alert takes the focus at once; otherwise the
// screen rotates through open level-2/3 alerts so it never stands still.
import React, {useEffect, useRef, useState} from 'react';
import {navigate} from '../../shell/router.js';
import {LevelBadge} from '../../components/LevelBadge.jsx';
import {formatTime} from '../../domain/time.mjs';

const OPEN = new Set(['待处置', '处置中']);
const ROTATE_MS = 9000;

export function useEventFocus(state) {
  const seen = useRef(null);
  const [focusId, setFocusId] = useState(null);
  const [fresh, setFresh] = useState(false);
  const today = state.now.slice(0, 10);
  const open = state.alarms.filter(a => a.time.startsWith(today) && OPEN.has(a.status) && a.level >= 2);

  // A new alert (one not present when the screen opened) is focused immediately.
  useEffect(() => {
    const ids = new Set(state.alarms.map(a => a.id));
    if (seen.current) {
      const added = state.alarms.find(a => !seen.current.has(a.id));
      if (added) {
        setFocusId(added.id);
        setFresh(true);
      }
    }
    seen.current = ids;
  }, [state.alarms]);

  // Otherwise rotate through open serious alerts.
  useEffect(() => {
    const timer = setInterval(() => {
      setFresh(false);
      setFocusId(current => {
        if (!open.length) return null;
        const i = open.findIndex(a => a.id === current);
        return open[(i + 1) % open.length].id;
      });
    }, ROTATE_MS);
    return () => clearInterval(timer);
  }, [open.map(a => a.id).join()]);

  const focus = state.alarms.find(a => a.id === focusId) || open[0] || null;
  return {focus, fresh: fresh && focus?.id === focusId};
}

export function FocusCard({focus, fresh}) {
  if (!focus) return null;
  return (
    <aside className={`screen-focus${fresh ? ' is-fresh' : ''}`} aria-live="polite" aria-label="事件聚焦">
      <span className="screen-focus-head">
        {fresh ? '新报警' : '事件轮播'} · {formatTime(focus.time)}
      </span>
      <strong>
        {focus.plate} · {focus.type}
      </strong>
      <LevelBadge level={focus.level} />
      <p>{focus.desc}</p>
      <small>{focus.location || '—'}</small>
      <button type="button" onClick={() => navigate('alerts', focus.id)}>
        查看处置
      </button>
    </aside>
  );
}
