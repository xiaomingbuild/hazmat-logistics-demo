// Central stage of the dispatch screen: the collaboration panorama, read left to
// right — data sources → the five stages of the loop (装 → 运 → 行 → 停 → 评) → the
// four agents round the hub → the parties that act. Each event the agents handle
// lights its path and flies a packet along it; the executor then shows 闭环 ✓.
// The feedback edge arcs from 评 back to 运. SVG and CSS only.
import React, {useMemo} from 'react';
import {
  AGENT_NODES,
  AGENT_RING,
  COLUMNS,
  EDGES,
  EXECUTORS,
  FEEDBACK_LABEL,
  FEEDBACK_PATH,
} from '../../domain/dispatch-layout.mjs';
import {CORE, HUB_GLOW, SOURCES, STAGE_NODES, VIEW, eventPath, floorGrid} from '../../domain/dispatch-layout.mjs';
import {AgentNode, CoreNode, ExecNode, SourceNode, StageNode} from './PanoramaNodes.jsx';
import {usePacket} from './use-packet.js';

const GRID = floorGrid();
const NONE = {lit: new Set(), edges: [], points: null};
// Agents behind the hub are drawn before it, those in front after it.
const BACK = AGENT_NODES.filter(n => n.at.y < CORE.y);
const FRONT = AGENT_NODES.filter(n => n.at.y >= CORE.y);

function Floor() {
  return (
    <g aria-hidden="true">
      <path className="dsp-grid" d={GRID} />
      <ellipse className="dsp-floor-glow" {...HUB_GLOW} />
      <ellipse className="dsp-agent-orbit" {...AGENT_RING} />
      {COLUMNS.map(c => (
        <text key={c.text} className="dsp-col-title" x={c.x} y={c.y} textAnchor="middle">
          {c.text}
        </text>
      ))}
    </g>
  );
}

export function LoopPanorama({figures, current, serial, counts, still, onOpen}) {
  const path = useMemo(() => (current ? eventPath(current) : NONE), [current?.id]);
  const packet = usePacket(path.points, serial, still);
  const hot = new Set(path.edges.map(e => e.id));
  const agent = n => (
    <AgentNode
      key={n.key}
      node={n}
      count={counts[n.key]}
      lit={path.lit.has(n.key)}
      busy={current?.agent === n.key}
      onOpen={onOpen}
    />
  );
  return (
    <svg
      className={`dsp-panorama${still ? ' is-still' : ''}${current ? ' has-lit' : ''}`}
      viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
      preserveAspectRatio="xMidYMid meet"
      role="group"
      aria-label="危货运输协同监管全景"
    >
      <Floor />
      {EDGES.map(e => (
        <g key={e.id} className={`dsp-edge${hot.has(e.id) ? ' is-lit' : ''}`}>
          <path className="dsp-edge-line" d={e.d} />
          <path className="dsp-edge-flow" d={e.d} />
        </g>
      ))}
      <g className="dsp-feedback">
        <path className="dsp-feedback-line" d={FEEDBACK_PATH} />
        <text x={FEEDBACK_LABEL.x} y={FEEDBACK_LABEL.y} textAnchor="end">
          <tspan className="dsp-feedback-title">↺ 信用回边</tspan>
          <tspan x={FEEDBACK_LABEL.x} dy="17">{`评价回到审核 · 红码禁运 ${figures.feedback.red} 辆`}</tspan>
        </text>
      </g>
      {SOURCES.map(n => (
        <SourceNode key={n.key} node={n} lit={path.lit.has(n.key)} />
      ))}
      {STAGE_NODES.map(n => (
        <StageNode key={n.key} node={n} figure={figures[n.key]} lit={path.lit.has(n.key)} onOpen={onOpen} />
      ))}
      {BACK.map(agent)}
      <CoreNode verdict={current ? current.result : '待命'} lit={Boolean(current)} onOpen={() => onOpen('ai')} />
      {FRONT.map(agent)}
      {EXECUTORS.map(n => (
        <ExecNode key={n.key} node={n} lit={path.lit.has(n.key)} closedKey={serial} />
      ))}
      {packet && (
        <g className={`dsp-packet is-${current.tone}`}>
          <circle className="dsp-packet-halo" cx={packet.x} cy={packet.y} r="11" />
          <circle cx={packet.x} cy={packet.y} r="5" />
        </g>
      )}
    </svg>
  );
}
