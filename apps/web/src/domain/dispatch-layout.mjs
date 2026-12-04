// Geometry of the collaboration panorama on the dispatch screen (2.5D), read left
// to right: data sources → the five business stages (装 → 运 → 行 → 停 → 评) →
// the four agents round the hub (大模型 + 规则引擎) → the parties that act on the
// result. Nodes stand on a floor seen at an angle; project() maps a floor point
// plus a height to the SVG viewBox. Pure data and geometry, no React.
import {AGENTS, STAGES} from './dispatch-view.mjs';

export const VIEW = {x: 0, y: 96, w: 1200, h: 562};
const FLOOR = {w: 1200, d: 640};
const EYE = {cx: 600, horizon: 100, far: 0.8, near: 0.22, slope: 0.86};

export function project(p, z = 0) {
  const s = EYE.far + EYE.near * (p.y / FLOOR.d);
  return {x: EYE.cx + (p.x - EYE.cx) * s, y: EYE.horizon + p.y * EYE.slope - z * s, s};
}
const pts = list => list.map(q => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ');
export const pathOf = list => `M${list.map(q => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' L')}`;

// Extruded box: top, front and the side facing the middle of the view.
export function prism(c, span, deep, lift, base = 0) {
  const [x0, x1, y0, y1] = [c.x - span / 2, c.x + span / 2, c.y - deep / 2, c.y + deep / 2];
  const at = (x, y, z) => project({x, y}, z);
  const top = [at(x0, y0, base + lift), at(x1, y0, base + lift), at(x1, y1, base + lift), at(x0, y1, base + lift)];
  const front = [at(x0, y1, base), at(x1, y1, base), at(x1, y1, base + lift), at(x0, y1, base + lift)];
  const sx = c.x < EYE.cx ? x1 : x0;
  const side = [at(sx, y0, base), at(sx, y1, base), at(sx, y1, base + lift), at(sx, y0, base + lift)];
  return {top: pts(top), front: pts(front), side: pts(side), head: project(c, base + lift)};
}

// Upright cylinder: the top ellipse and the visible body.
export function cylinder(c, r, h, base = 0) {
  const ring = z =>
    Array.from({length: 33}, (_, i) => {
      const a = (Math.PI * i) / 32;
      return project({x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a)}, z);
    });
  const head = project(c, base + h);
  const body = `${pathOf([...ring(base), ...ring(base + h).reverse()])} Z`;
  return {body, head, rx: r * head.s, ry: r * head.s * EYE.slope};
}

// Floor ellipse (as SVG ellipse attributes) round a floor point.
export function floorRing(c, r) {
  const p = project(c);
  return {cx: p.x, cy: p.y, rx: r * p.s, ry: r * p.s * EYE.slope};
}

export const SHAPE = {
  source: {r: 30, lift: 42},
  stage: {span: 200, deep: 64, lift: 12},
  agent: {r: 28, lift: 34},
  core: {r: 78, lift: 150},
  exec: {span: 120, deep: 56, lift: 58},
};

export const SOURCES = [
  {key: 'gps', name: '北斗定位', stages: ['transit', 'stop']},
  {key: 'video', name: '车载视频 / DSM', stages: ['transit']},
  {key: 'gate', name: '园区门禁', stages: ['load']},
  {key: 'waybill', name: '电子运单', stages: ['check', 'assess']},
].map((s, i) => ({...s, at: {x: 80, y: 110 + i * 140}}));

export const STAGE_NODES = STAGES.map((s, i) => {
  const at = {x: 400, y: 70 + i * 120};
  return {...s, at, shape: prism(at, SHAPE.stage.span, SHAPE.stage.deep, SHAPE.stage.lift)};
});

export const CORE = {x: 810, y: 318};
const RING_R = 225;
const AGENT_DEG = {admit: -132, risk: -162, handle: 162, credit: 132};
export const AGENT_NODES = AGENTS.map(a => {
  const d = (AGENT_DEG[a.key] * Math.PI) / 180;
  const at = {x: CORE.x + RING_R * Math.cos(d), y: CORE.y + RING_R * Math.sin(d)};
  return {...a, at, drum: cylinder(at, SHAPE.agent.r, SHAPE.agent.lift)};
});
export const AGENT_RING = floorRing(CORE, RING_R);

export const EXECUTORS = [
  {key: 'police', name: '公安交管'},
  {key: 'emergency', name: '应急管理'},
  {key: 'enterprise', name: '运输企业'},
  {key: 'driver', name: '驾驶员端'},
].map((e, i) => {
  const at = {x: 1120, y: 110 + i * 140};
  return {...e, at, shape: prism(at, SHAPE.exec.span, SHAPE.exec.deep, SHAPE.exec.lift)};
});

export const COLUMNS = [
  {text: '数据采集', x: 96},
  {text: '业务环节', x: 390},
  {text: 'Agent 协同', x: 800},
  {text: '协同执行', x: 1112},
].map(c => ({...c, ...project({x: c.x, y: FLOOR.d - 4})}));

// Connection points: the right / left edge of a node on the floor.
const right = (at, half) => project({x: at.x + half, y: at.y});
const left = (at, half) => project({x: at.x - half, y: at.y});
function curve(a, b, steps = 20) {
  const dx = (b.x - a.x) / 2;
  return Array.from({length: steps + 1}, (_, i) => {
    const t = i / steps;
    const u = 1 - t;
    const x = u ** 3 * a.x + 3 * u * u * t * (a.x + dx) + 3 * u * t * t * (b.x - dx) + t ** 3 * b.x;
    const y = u ** 3 * a.y + 3 * u * u * t * a.y + 3 * u * t * t * b.y + t ** 3 * b.y;
    return {x, y};
  });
}

const byKey = list => Object.fromEntries(list.map(n => [n.key, n]));
const STG = byKey(STAGE_NODES);
const AGT = byKey(AGENT_NODES);
const STAGE_AGENT = {load: 'admit', check: 'admit', transit: 'risk', stop: 'risk', assess: 'credit'};
const hubIn = project({x: CORE.x - SHAPE.core.r, y: CORE.y});
const hubOut = project({x: CORE.x + SHAPE.core.r, y: CORE.y});

const edge = (id, from, to, points) => ({id, from, to, points, d: pathOf(points)});
export const EDGES = [
  ...SOURCES.flatMap(s =>
    s.stages.map(k => edge(`${s.key}-${k}`, s.key, k, curve(right(s.at, SHAPE.source.r), left(STG[k].at, 100)))),
  ),
  ...STAGE_NODES.map(s => {
    const a = STAGE_AGENT[s.key];
    return edge(`${s.key}-${a}`, s.key, a, curve(right(s.at, 100), left(AGT[a].at, SHAPE.agent.r)));
  }),
  ...AGENT_NODES.map(a => edge(`${a.key}-hub`, a.key, 'hub', curve(right(a.at, SHAPE.agent.r), hubIn, 12))),
  ...EXECUTORS.map(e => edge(`hub-${e.key}`, 'hub', e.key, curve(hubOut, left(e.at, SHAPE.exec.span / 2)))),
];
const EDGE = new Map(EDGES.map(e => [`${e.from}>${e.to}`, e]));

// Who acts on an event: level-3 alerts go to the police, credit to the driver,
// work orders to emergency management, the rest to the enterprise.
export function executorOf(event) {
  if (event.agent === 'credit') return 'driver';
  if (event.tone === 'bad' && event.agent !== 'admit') return 'police';
  if (event.agent === 'handle') return 'emergency';
  return 'enterprise';
}
const sourceOf = stage => SOURCES.find(s => s.stages.includes(stage)).key;

// The nodes and edges an event passes, in order: source → stage → agent → hub →
// executor. Work orders run through the risk agent's edge, lighting 处置调度 too.
export function eventPath(event) {
  const agent = event.agent === 'handle' ? STAGE_AGENT[event.stage] : event.agent;
  const nodes = [sourceOf(event.stage), event.stage, agent, 'hub', executorOf(event)];
  const edges = nodes.slice(1).map((n, i) => EDGE.get(`${nodes[i]}>${n}`));
  const lit = new Set([...nodes, event.agent]);
  return {nodes, edges, lit, points: edges.flatMap((e, i) => (i ? e.points.slice(1) : e.points))};
}

// Point at fraction t of a sampled route (by length).
export function pointOn(points, t) {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    lengths.push(lengths[i - 1] + Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
  }
  const want = Math.min(1, Math.max(0, t)) * lengths.at(-1);
  const i = Math.max(
    1,
    lengths.findIndex(l => l >= want),
  );
  const k = (want - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1);
  return {
    x: points[i - 1].x + (points[i].x - points[i - 1].x) * k,
    y: points[i - 1].y + (points[i].y - points[i - 1].y) * k,
  };
}

// The feedback edge: 评 back to 运, arching left of the stage column.
const fbFrom = left(STG.assess.at, 100);
const fbTo = left(STG.check.at, 100);
const fbVia = project({x: 230, y: (STG.assess.at.y + STG.check.at.y) / 2});
export const FEEDBACK_PATH = `M${fbFrom.x} ${fbFrom.y} Q${fbVia.x} ${fbVia.y} ${fbTo.x} ${fbTo.y}`;
// The label sits under the start of the edge, left of 评, where the floor is empty.
export const FEEDBACK_LABEL = {x: fbFrom.x - 8, y: fbFrom.y + 30};

// Floor grid lines, as one path.
export function floorGrid(step = 80) {
  const lines = [];
  for (let x = -240; x <= FLOOR.w + 240; x += step) {
    lines.push(pathOf([project({x, y: 0}), project({x, y: FLOOR.d})]));
  }
  for (let y = 0; y <= FLOOR.d; y += step / 2) {
    lines.push(pathOf([project({x: -240, y}), project({x: FLOOR.w + 240, y})]));
  }
  return lines.join(' ');
}
export const HUB_GLOW = floorRing(CORE, RING_R + 70);
