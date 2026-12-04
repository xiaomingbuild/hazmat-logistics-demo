// What the agent is doing right now, under the panorama: the current event and
// its four steps (感知 → 研判 → 决策 → 回传) lighting up one after another within
// the cycle, ending with the result in words.
import React from 'react';
import {RobotOutlined} from '@ant-design/icons';
import {AGENTS, STAGES} from '../../domain/dispatch-view.mjs';

const STEPS = [
  {key: 'sense', name: '感知', text: e => `${STAGES.find(s => s.key === e.stage).name} · ${e.subject}`},
  {key: 'judge', name: '研判', text: e => e.text},
  {key: 'decide', name: '决策', text: e => e.result},
  {key: 'reply', name: '回传', text: () => '写入台账，同步看板'},
];

export function AgentDecision({current, serial}) {
  if (!current) return null;
  const agent = AGENTS.find(a => a.key === current.agent);
  return (
    <div className="dsp-decision" aria-live="polite">
      <span className="dsp-decision-who">
        <RobotOutlined aria-hidden="true" />
        <strong>{agent.name} Agent</strong>
        <small>{current.time.slice(11, 16)} · 正在处理</small>
      </span>
      <ol key={serial} className="dsp-decision-steps">
        {STEPS.map((s, i) => (
          <li key={s.key} style={{'--step': i}}>
            <span className="dsp-decision-step">{s.name}</span>
            <span className={`dsp-decision-text${s.key === 'decide' ? ` is-${current.tone}` : ''}`}>
              {s.text(current)}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
