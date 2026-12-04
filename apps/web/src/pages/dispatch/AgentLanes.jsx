// One lane per agent: its name, events handled today, and a row of lights for
// its latest events (each light carries its result as a tooltip, so the tone is
// never the only signal). The lane of the agent handling the current event glows.
import React, {useMemo} from 'react';
import {RobotOutlined} from '@ant-design/icons';
import {AGENTS} from '../../domain/dispatch-view.mjs';

const LIGHTS = 14;

export function AgentLanes({events, current, counts, onOpen}) {
  const byAgent = useMemo(
    () => Object.fromEntries(AGENTS.map(a => [a.key, events.filter(e => e.agent === a.key).slice(0, LIGHTS)])),
    [events],
  );
  return (
    <section className="dsp-panel dsp-lanes" aria-label="Agent 处理状态">
      <h2>Agent 实时处理</h2>
      {AGENTS.map(a => {
        const active = current?.agent === a.key;
        const latest = active ? current : byAgent[a.key][0];
        return (
          <button
            type="button"
            key={a.key}
            className={`dsp-lane${active ? ' is-active' : ''}`}
            onClick={() => onOpen(a.page)}
          >
            <RobotOutlined className="dsp-lane-icon" />
            <span className="dsp-lane-name">{a.name} Agent</span>
            <span className="dsp-lane-count">
              今日 <strong>{counts[a.key]}</strong> 件
            </span>
            <span className="dsp-lane-lights">
              {byAgent[a.key].map(e => (
                <i
                  key={e.id}
                  className={`is-${e.tone}${e.id === current?.id ? ' is-now' : ''}`}
                  title={`${e.subject} · ${e.result}`}
                />
              ))}
            </span>
            <span className="dsp-lane-latest">{latest ? `${latest.subject} · ${latest.result}` : '待命'}</span>
          </button>
        );
      })}
    </section>
  );
}
