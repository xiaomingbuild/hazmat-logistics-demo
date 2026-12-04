// Keeping a gap between trucks going the same way — on one route, or on two
// routes that share a road. A truck closer than a truck length plus a margin
// behind another one heading the same way drops back along its own route.
// Only the drawn position moves; the vehicle's state is untouched. Pure.
const SAME_WAY = Math.cos((45 * Math.PI) / 180);
const PASSES = 3;

// trucks: [{t, length, step}] — t along the route (0..1), length the drawn
// truck length (world units), step how much t one world unit is on its route.
// poseAt(i, t) → {x, z, heading} in world units. Returns the spaced-out t.
export function spaceOut(trucks, poseAt) {
  const t = trucks.map(k => k.t);
  let poses = trucks.map((_, i) => poseAt(i, t[i]));
  for (let pass = 0; pass < PASSES; pass++) {
    let moved = false;
    for (let i = 0; i < trucks.length; i++)
      for (let j = 0; j < trucks.length; j++) {
        if (i === j) continue;
        const a = poses[i],
          b = poses[j];
        const dir = [Math.cos(a.heading), -Math.sin(a.heading)];
        if (dir[0] * Math.cos(b.heading) + dir[1] * -Math.sin(b.heading) < SAME_WAY) continue;
        const gap = Math.max(trucks[i].length, trucks[j].length) * 1.6;
        const dx = b.x - a.x,
          dz = b.z - a.z;
        const ahead = dx * dir[0] + dz * dir[1]; // how far b is ahead of a
        const aside = Math.abs(dx * -dir[1] + dz * dir[0]);
        // b is in front of a, in the same lane and too close: a drops back.
        if (ahead < 0 || ahead >= gap || aside > trucks[i].length * 0.6) continue;
        t[i] = Math.max(0, t[i] - (gap - ahead) * trucks[i].step);
        poses[i] = poseAt(i, t[i]);
        moved = true;
      }
    if (!moved) break;
  }
  return t;
}
