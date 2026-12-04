// Closing the gaps the tracing left in the road network (labels, road shields
// and overprinted boundaries cut the printed lines): each loose end is carried
// on to the nearest point of another road — up to about 5 km when it is the
// same grade carrying on in about the same direction, otherwise up to about
// 2.5 km. Canvas units (≈ 0.2 km). Pure function of the traced lines.
const REACH = {sameGrade: 25, any: 12};
const TURN = Math.cos((35 * Math.PI) / 180); // the join may bend at most ~35°

function closestOnSegment(p, a, b) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return [a[0] + dx * t, a[1] + dy * t];
}

// Where the road at this end is heading (unit vector, outwards).
function heading(points, atStart) {
  const [a, b] = atStart ? [points[1], points[0]] : [points.at(-2), points.at(-1)];
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
}

function bestJoin(roads, i, end, dir) {
  let best = null;
  roads.forEach((other, j) => {
    if (j === i) return;
    const reach = other.grade === roads[i].grade ? REACH.sameGrade : REACH.any;
    other.points.slice(1).forEach((q, k) => {
      const at = closestOnSegment(end, other.points[k], q);
      const d = Math.hypot(at[0] - end[0], at[1] - end[1]);
      if (d < 0.5 || d > reach || (best && d >= best.d)) return;
      const along = ((at[0] - end[0]) * dir[0] + (at[1] - end[1]) * dir[1]) / d;
      // Far joins only carry the road on; short ones may meet a road at a junction.
      if (d > REACH.any && along < TURN) return;
      if (along < 0) return; // never double back
      best = {d, at};
    });
  });
  return best;
}

const round = ([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10];

export function joinRoadEnds(roads) {
  const out = roads.map(r => ({...r, points: r.points.map(p => [...p])}));
  out.forEach((road, i) => {
    if (road.points.length < 2) return;
    for (const atStart of [true, false]) {
      const end = atStart ? road.points[0] : road.points.at(-1);
      const join = bestJoin(out, i, end, heading(road.points, atStart));
      if (!join) continue;
      if (atStart) road.points.unshift(round(join.at));
      else road.points.push(round(join.at));
    }
  });
  return out;
}
