// Seeded randomness and small geometry helpers.
export const TAU = Math.PI * 2;

export function rand(s) {
  s._rng = (s._rng + 0x6d2b79f5) | 0;
  let t = Math.imul(s._rng ^ (s._rng >>> 15), 1 | s._rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export const range = (s, a, b) => a + (b - a) * rand(s);
export const irange = (s, a, b) => a + Math.floor(rand(s) * (b - a + 1));
export const pick = (s, list) => list[Math.floor(rand(s) * list.length)];
export function shuffle(s, list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rand(s) * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
export function pickWeighted(s, list, weight) {
  let r = rand(s) * list.reduce((n, o) => n + weight(o), 0);
  for (const o of list) { r -= weight(o); if (r <= 0) return o; }
  return list[list.length - 1];
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export function angleDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU;
  return d;
}
export const turn = (from, to, max) => from + clamp(angleDiff(to, from), -max, max);
// Distance from point to segment.
export function segDist(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1, dz = z2 - z1, l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? clamp(((px - x1) * dx + (pz - z1) * dz) / l2, 0, 1) : 0;
  return Math.hypot(px - x1 - dx * t, pz - z1 - dz * t);
}
export function segsCross(a, b, c, d) {
  const o = (p, q, r) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
  return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0;
}

/** Angles round the edge of an arena, moved aside where a path leaves it: ways are the angles of the paths, wide is how much room a thing needs, in metres. */
export function clearOf(a, ways, angles, wide) {
  const room = wide / a.radius, free = (g, out) => ways.every((w) => Math.abs(angleDiff(g, w)) >= room) && out.every((o) => Math.abs(angleDiff(g, o)) >= room * 0.8);
  const out = []; for (const g of angles) { let at = g; for (let k = 1; !free(at, out) && k < 90; k++) at = g + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.05; out.push(at); } return out;
}

export const emit = (s, type, data) => { s.events.push(data ? { type, ...data } : { type }); };
export const uid = (s) => ++s._uid;
// Effective level of a charm, including what a fusion keeps from its parts.
export const charm = (s, id) => s._lv[id] || 0;
export const setTier = (s, family) => (s.sets[family] >= 4 ? 2 : s.sets[family] >= 2 ? 1 : 0);
