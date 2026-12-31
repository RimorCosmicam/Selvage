// Chapter layouts: arenas, bridges, decor, and where the doll and other things may stand.
import { TAU, charm, clamp, dist, irange, rand, range, segDist, setTier, uid } from './util.js';
import { DREAMS, PLAYER } from './defs.js';
import { PROP } from './kits/index.js';

export const bridgeBetween = (arenas, from, to, side) => {
  const a = arenas[from], b = arenas[to], d = dist(a, b), dx = (b.x - a.x) / d, dz = (b.z - a.z) / d;
  return { x1: a.x + dx * (a.radius - 0.2), z1: a.z + dz * (a.radius - 0.2), x2: b.x - dx * (b.radius - 0.2), z2: b.z - dz * (b.radius - 0.2),
    width: 4, open: 0, side, from, to };
};

export function buildLayout(s) {
  let arenas, bridges;
  for (let tries = 0; tries < 60; tries++) {
    [arenas, bridges] = mainPath(s);
    if (DREAMS[s.dream].last || addSide(s, arenas, bridges)) break;
  }
  return { arenas, bridges, decor: scatter(s, arenas, bridges) };
}

function mainPath(s) {
  const arenas = [], bridges = [];
  let x = 0, z = 0, heading = range(s, -0.3, 0.3);
  for (let i = 0; i < 4; i++) {
    const radius = i === 3 ? range(s, 15, 16) : range(s, 13, 15.2);
    if (i > 0) {
      const prev = arenas[i - 1], gap = range(s, 9, 11);
      // Lean back toward straight ahead (-z) so the path wanders without doubling back.
      heading = clamp(-heading * 0.5 + range(s, -0.6, 0.6), -0.75, 0.75);
      x = prev.x + Math.sin(heading) * (prev.radius + gap + radius);
      z = prev.z - Math.cos(heading) * (prev.radius + gap + radius);
    }
    arenas.push({ x, z, radius, cleared: false, side: false });
    if (i > 0) bridges.push(bridgeBetween(arenas, i - 1, i, false));
  }
  return [arenas, bridges];
}

// The optional arena, off to one side of arena 1 or 2 and clear of everything else.
function addSide(s, arenas, bridges) {
  for (let k = 0; k < 24; k++) {
    const from = irange(s, 1, 2), a = arenas[from], radius = range(s, 13, 14);
    const ang = (rand(s) < 0.5 ? -1 : 1) * range(s, 1.1, 1.75), d = a.radius + radius + range(s, 9, 11);
    const p = { x: a.x + Math.sin(ang) * d, z: a.z - Math.cos(ang) * d, radius, cleared: false, side: true };
    if (arenas.some((q) => q !== a && dist(p, q) < q.radius + radius + 4)) continue;
    if (bridges.some((b) => segDist(p.x, p.z, b.x1, b.z1, b.x2, b.z2) < radius + 5)) continue;
    const b = bridgeBetween([a, p], 0, 1, true);
    if (arenas.some((q) => q !== a && segDist(q.x, q.z, b.x1, b.z1, b.x2, b.z2) < q.radius + 4)) continue;
    if (bridges.some((o) => segDist(b.x1, b.z1, o.x1, o.z1, o.x2, o.z2) < 6)) continue;
    b.from = from; b.to = 4;
    arenas.push(p); bridges.push(b);
    return true;
  }
  return false;
}

export function scatter(s, arenas, bridges) {
  const decor = [];
  for (let tries = 0; decor.length < 100 && tries < 900; tries++) {
    const b = bridges[Math.floor(rand(s) * bridges.length)], f = range(s, -0.6, 1.6);
    const ang = rand(s) * TAU, d = range(s, 5, 34), scale = range(s, 0.7, 1.8);
    const p = { kind: irange(s, 0, 5), x: b.x1 + (b.x2 - b.x1) * f + Math.cos(ang) * d, z: b.z1 + (b.z2 - b.z1) * f + Math.sin(ang) * d, scale, rot: rand(s) * TAU };
    const room = 1.2 + scale;
    if (arenas.some((q) => dist(p, q) < q.radius + room)) continue;
    if (bridges.some((q) => segDist(p.x, p.z, q.x1, q.z1, q.x2, q.z2) < q.width / 2 + room)) continue;
    if (decor.some((q) => dist(p, q) < 1.6)) continue;
    decor.push(p);
  }
  return decor;
}

const RADIUS = { sew: 0.7, fold: 0.8, beam: 0.8, guard: 0.85, tilt: 0.95, swing: 0.75, roll: 0.85, fetch: 0.7, hunt: 0.75, burrow: 0.9, squawk: 0.8, tail: 0.9, spear: 0.85, palms: 0.8, phone: 0.8, giant: 0.9, star: 0.85, lines: 0.75, dough: 0.8, mop: 0.75, cab: 0.55, cables: 0.85, bubble: 0.75, cast: 0.8, ring: 0.8, shells: 0.85, streams: 0.8 };
// What stands in the arenas: brass buttons for the doll that sews, something of their own for everyone else.
export function placeButtons(s) {
  s.layout.arenas.forEach((a, i) => {
    const first = s.chapter === 0 && i === 0;
    const n = first ? 1 : i === 3 ? 3 : irange(s, 2, 3), base = rand(s) * TAU;
    for (let k = 0; k < n; k++) {
      const ang = base + (k / n) * TAU + range(s, -0.35, 0.35), d = first ? 2 : a.radius * range(s, 0.36, 0.6);
      s.props.push({ uid: uid(s), kind: PROP[s.kitId], x: a.x + Math.cos(ang) * d, y: 0, z: a.z + Math.sin(ang) * d, radius: RADIUS[s.kitId], stitched: false, _arena: i });
    }
  });
}

export function addPincushion(s, kind = 'pincushion') {
  const a = s.layout.arenas[s.arena];
  for (let tries = 0; tries < 24; tries++) {
    const ang = rand(s) * TAU, d = a.radius * range(s, 0.2, 0.75);
    const p = { x: a.x + Math.cos(ang) * d, z: a.z + Math.sin(ang) * d };
    if (dist(p, s.player) < 4) continue;
    if (s.props.some((q) => dist(p, q) < 2.5) || s.enemies.some((q) => dist(p, q) < q.radius + 1)) continue;
    s.props.push({ uid: uid(s), kind, x: p.x, y: 0, z: p.z, radius: kind === 'pincushion' ? 0.55 : RADIUS[s.kitId], stitched: false, _arena: s.arena, _extra: true });
    return true;
  }
  return false;
}
// More of the doll's own props for this fight only.
export const extraProps = (s) => (setTier(s, 'brass') > 1 ? 1 : 0) + charm(s, 'prisms') + charm(s, 'drifts') + charm(s, 'bags') + charm(s, 'corners') + charm(s, 'squeaks') + charm(s, 'pots') + charm(s, 'molehills') + charm(s, 'chimes') + charm(s, 'stones') + charm(s, 'paintdrums') + charm(s, 'floursacks') + charm(s, 'buckets') + charm(s, 'parkingmeters') + charm(s, 'phoneboxes') + charm(s, 'airtanks') + charm(s, 'lobsterpots') + charm(s, 'beachballs') + charm(s, 'sandcastles') + charm(s, 'morebarrels') + charm(s, 'puffballs') + charm(s, 'bowls') + charm(s, 'signs') + charm(s, 'standingstones') + charm(s, 'moonrocks');
export function cushionCount(s) {
  if (s.chapter === 0 && s.arena === 0) return charm(s, 'cushion');
  return (s.arena >= 3 || s.chapter > 0 ? 2 : 1) + charm(s, 'cushion');
}

// Keep something inside the current arena.
export function clampArena(s, e, r) {
  const a = s.layout.arenas[s.arena], dx = e.x - a.x, dz = e.z - a.z, d = Math.hypot(dx, dz), max = a.radius - r;
  if (d > max) { e.x = a.x + (dx / d) * max; e.z = a.z + (dz / d) * max; }
}

// Keep the doll inside reachable arenas and unrolled bridges; while fighting, only the current arena.
export function clampDoll(s, p) {
  const r = PLAYER.radius, L = s.layout;
  if (s.fighting) { clampArena(s, p, r); return; }
  let best = Infinity, bx = p.x, bz = p.z;
  const offer = (x, z) => {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < best) { best = d; bx = x; bz = z; }
  };
  for (let i = 0; i < L.arenas.length; i++) {
    if (i > 0 && !L.bridges.some((b) => b.to === i && b.open >= 1)) continue;
    const a = L.arenas[i], dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz), max = a.radius - r;
    if (d <= max) return;
    offer(a.x + (dx / d) * max, a.z + (dz / d) * max);
  }
  for (const b of L.bridges) {
    if (b.open <= 0) continue;
    const dx = b.x2 - b.x1, dz = b.z2 - b.z1, len = Math.hypot(dx, dz), ux = dx / len, uz = dz / len;
    const along = (p.x - b.x1) * ux + (p.z - b.z1) * uz, side = (p.x - b.x1) * -uz + (p.z - b.z1) * ux;
    const end = b.open >= 1 ? len + 1.5 : Math.max(-1, len * b.open - r), half = b.width / 2 - r;
    const ca = clamp(along, -1.5, end), cs = clamp(side, -half, half);
    if (ca === along && cs === side) return;
    offer(b.x1 + ux * ca - uz * cs, b.z1 + uz * ca + ux * cs);
  }
  p.x = bx; p.z = bz;
}
