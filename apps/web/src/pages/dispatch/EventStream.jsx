// Rolling monitor of what the agents are handling: the current event on top,
// marked 处理中, then the ones queued behind it. Pointing at the list pauses it.
import React from 'react';
import {AGENTS, STAGES} from '../../domain/dispatch-view.mjs';

const ROWS = 7;
const agentName = key => AGENTS.find(a => a.key === key)?.name;
const stageShort = key => STAGES.find(s => s.key === key)?.short;

export function EventStream({events, index, serial, onPause, onOpen}) {
  const rows = Array.from({length: Math.min(ROWS, events.length)}, (_, k) => events[(index + k) % events.length]);
  return (
    <section
      className="dsp-panel dsp-stream"
      aria-label="事件滚动监测"
      onMouseEnter={() => onPause(true)}
      onMouseLeave={() => onPause(false)}
    >
      <h2>
        事件滚动监测 <small>悬停暂停</small>
      </h2>
      <ol key={serial} className="dsp-stream-list">
        {rows.map((e, k) => (
          <li key={e.id} className={k === 0 ? 'is-now' : ''}>
            <button type="button" onClick={() => onOpen(AGENTS.find(a => a.key === e.agent).page)}>
              <time>{e.time.slice(11, 16)}</time>
              <span className="dsp-stream-stage">{stageShort(e.stage)}</span>
              <span className="dsp-stream-agent">{agentName(e.agent)}</span>
              <span className="dsp-stream-text">
                <b>{e.subject}</b> {e.text}
              </span>
              <span className={`dsp-stream-result is-${e.tone}`}>{k === 0 ? `处理中 → ${e.result}` : e.result}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
