// 2.5D node shapes of the collaboration panorama: data-source drums, stage
// platforms with their live figure, agent cylinders round the hub, the two-tier
// hub tower and the executor blocks. Geometry from dispatch-layout.mjs.
import React from 'react';
import {CORE, SHAPE, cylinder, floorRing, project} from '../../domain/dispatch-layout.mjs';

export function activate(handler) {
  return {
    role: 'button',
    tabIndex: 0,
    onClick: handler,
    onKeyDown: e => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), handler()),
  };
}

function Solid({shape}) {
  return (
    <>
      <polygon className="dsp-face-side" points={shape.side} />
      <polygon className="dsp-face-front" points={shape.front} />
      <polygon className="dsp-face-top" points={shape.top} />
    </>
  );
}

function Drum({drum, className = ''}) {
  return (
    <g className={`dsp-drum ${className}`}>
      <path className="dsp-drum-body" d={drum.body} />
      <ellipse className="dsp-drum-top" cx={drum.head.x} cy={drum.head.y} rx={drum.rx} ry={drum.ry} />
    </g>
  );
}

export function SourceNode({node, lit}) {
  const {r, lift} = SHAPE.source;
  const drums = [0, 1, 2].map(i => cylinder(node.at, r, lift / 3 - 3, (i * lift) / 3));
  const top = drums.at(-1).head;
  return (
    <g className={`dsp-node is-source${lit ? ' is-lit' : ''}`}>
      <ellipse className="dsp-halo" {...floorRing(node.at, r + 14)} />
      {drums.map((d, i) => (
        <Drum key={i} drum={d} />
      ))}
      <text className="dsp-tag" x={top.x} y={top.y - 18} textAnchor="middle">
        {node.name}
      </text>
      <text className="dsp-tag-sub is-good" x={top.x} y={top.y - 5} textAnchor="middle">
        ● 采集中
      </text>
    </g>
  );
}

export function StageNode({node, figure, lit, onOpen}) {
  const label = project({x: node.at.x - SHAPE.stage.span / 2 - 10, y: node.at.y + 10}, 20);
  const head = node.shape.head;
  return (
    <g
      className={`dsp-node is-stage${lit ? ' is-lit' : ''}`}
      aria-label={`${node.name}：${figure.value} ${figure.unit}，${figure.note}`}
      {...activate(() => onOpen(node.page))}
    >
      <Solid shape={node.shape} />
      <circle className="dsp-stage-badge" cx={head.x - 70 * head.s} cy={head.y} r="12" />
      <text className="dsp-stage-short" x={head.x - 70 * head.s} y={head.y + 5} textAnchor="middle">
        {node.short}
      </text>
      <text className="dsp-stage-note" x={head.x + 8} y={head.y + 4} textAnchor="middle">
        {figure.note}
      </text>
      <text className="dsp-tag" x={label.x} y={label.y - 16} textAnchor="end">
        {node.name}
      </text>
      <text className="dsp-tag-num" x={label.x} y={label.y + 14} textAnchor="end">
        {figure.value}
        <tspan className="dsp-tag-unit"> {figure.unit}</tspan>
      </text>
    </g>
  );
}

export function AgentNode({node, count, lit, busy, onOpen}) {
  const {head, rx, ry} = node.drum;
  return (
    <g
      className={`dsp-node is-agent${lit ? ' is-lit' : ''}${busy ? ' is-busy' : ''}`}
      aria-label={`${node.name} Agent，今日处理 ${count} 件`}
      {...activate(() => onOpen(node.page))}
    >
      <ellipse className="dsp-halo is-agent" {...floorRing(node.at, SHAPE.agent.r + 16)} />
      <Drum drum={node.drum} className="is-agent" />
      <ellipse className="dsp-agent-ring" cx={head.x} cy={head.y} rx={rx + 6} ry={ry + 3} />
      <text className="dsp-agent-sub" x={head.x} y={head.y - ry - 26} textAnchor="middle">
        智能体 · 今日 {count} 件
      </text>
      <text className="dsp-agent-name" x={head.x} y={head.y - ry - 6} textAnchor="middle">
        {node.name}
      </text>
    </g>
  );
}

// Hub tower: 规则引擎 drum below, 大模型 drum above, a beam and the current verdict.
export function CoreNode({verdict, lit, onOpen}) {
  const {r, lift} = SHAPE.core;
  const rules = cylinder(CORE, r, lift * 0.42);
  const model = cylinder(CORE, r * 0.78, lift * 0.36, lift * 0.5);
  const sky = project(CORE, lift * 1.45);
  const m = model.head;
  const beam = `${m.x - model.rx * 0.6},${m.y} ${m.x + model.rx * 0.6},${m.y} ${sky.x + 6},${sky.y} ${sky.x - 6},${sky.y}`;
  return (
    <g className={`dsp-node is-core${lit ? ' is-lit' : ''}`} aria-label="协同监管中枢" {...activate(onOpen)}>
      <ellipse className="dsp-core-ripple" {...floorRing(CORE, r + 30)} />
      <ellipse className="dsp-core-ripple is-late" {...floorRing(CORE, r + 30)} />
      <polygon className="dsp-core-beam" points={beam} />
      <Drum drum={rules} className="is-core" />
      <text className="dsp-core-label" x={rules.head.x} y={rules.head.y + rules.ry + 26} textAnchor="middle">
        规则引擎
      </text>
      <Drum drum={model} className="is-model" />
      <text className="dsp-core-title" x={m.x} y={m.y + 5} textAnchor="middle">
        大模型
      </text>
      <text className="dsp-core-verdict" x={sky.x} y={sky.y - 8} textAnchor="middle">
        {verdict}
      </text>
    </g>
  );
}

export function ExecNode({node, lit, closedKey}) {
  const head = node.shape.head;
  return (
    <g className={`dsp-node is-exec${lit ? ' is-lit' : ''}`}>
      <Solid shape={node.shape} />
      {[0.3, 0.55, 0.8].map(k => (
        <line
          key={k}
          className="dsp-exec-slot"
          x1={head.x - 30}
          x2={head.x + 22}
          y1={head.y + 8 + k * 30}
          y2={head.y + 8 + k * 30}
        />
      ))}
      <text className="dsp-tag" x={head.x} y={head.y - 20} textAnchor="middle">
        {node.name}
      </text>
      {lit && (
        <text key={closedKey} className="dsp-exec-closed" x={head.x} y={head.y - 38} textAnchor="middle">
          闭环 ✓
        </text>
      )}
    </g>
  );
}
