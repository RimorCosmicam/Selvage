// The Bottled Message: pours currents out across the floor. They carry off whatever stands in them, and where two of them cross
// the water turns. The second button lets every one of them surge.
import { NEEDLES } from '../defs.js';
import { charm, clamp, dist, emit } from '../util.js';
import { hurt, knock } from '../combat.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, might } from './common.js';
import { fullProps, goOff, standing, tickProps } from './pets.js';

const TICK = 0.25;
export const create = (s) => ({ streams: [], whirls: [], max: NEEDLES[s.needleId].most, wide: 1, swept: 0, wait: 0, cd: 0, cdMax: 0.9, slow: 1, tip: 0, _ids: 0, _tick: 0 });
export function reset(s) { Object.assign(s.kit, { streams: [], whirls: [], swept: 0, wait: 0, cd: 0 }); fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'saltwater');
export const wideOf = (s) => NEEDLES[s.needleId].wide * (1 + 0.22 * charm(s, 'widestream'));
/** Where along a stream a point is, or null beside it. */
export const along = (q, x, z, m) => { const dx = x - q.x, dz = z - q.z, u = dx * q.dx + dz * q.dz; return u > -m && u < q.len + m && Math.abs(dx * q.dz - dz * q.dx) < q.wide + m ? u : null; };
const cross = (a, b) => { const d = a.dx * b.dz - a.dz * b.dx; if (Math.abs(d) < 0.26) return null; const x = b.x - a.x, z = b.z - a.z, u = (x * b.dz - z * b.dx) / d, v = (x * a.dz - z * a.dx) / d; return u > 0.6 && u < a.len - 0.2 && v > 0.6 && v < b.len - 0.2 ? { x: a.x + a.dx * u, z: a.z + a.dz * u } : null; };

function pour(s, x, z, dx, dz) {
  const K = s.kit, T = NEEDLES[s.needleId], a = s.layout.arenas[s.arena], o = { x: x + dx * 0.7, z: z + dz * 0.7 }; clampArena(s, o, 0.3);
  const ox = o.x - a.x, oz = o.z - a.z, b = ox * dx + oz * dz, far = -b + Math.sqrt(Math.max(0, b * b - ox * ox - oz * oz + (a.radius - 0.5) ** 2)); // as far as the edge
  const life = T.life * (1 + 0.3 * charm(s, 'longcurrent')), q = { id: ++K._ids, x: o.x, z: o.z, dx, dz, len: Math.max(2, Math.min(T.len, far)), wide: wideOf(s), t: 0, life };
  while (K.streams.length >= K.max) K.streams.shift();
  for (const c of K.streams) { const at = cross(c, q); if (at && !K.whirls.some((w) => dist(w, at) < 1.6)) { K.whirls.push({ id: ++K._ids, ...at, r: 2.1 * (1 + 0.25 * charm(s, 'deepwhirl')), t: 0, a: c.id, b: q.id, left: 0 }); emit(s, 'whirlOpens', { ...at }); } }
  K.streams.push(q); K.tip = 1; emit(s, 'pourOut', { x: q.x, z: q.z, dx, dz, len: q.len });
  const hit = awake(s).filter((e) => along(q, e.x, e.z, e.radius * 0.7) !== null);
  blow(s, hit.map((e) => [e, 1]), { x: q.x, z: q.z, damage: strength(s) * 0.85, soft: true, gentle: hit.length < 3, stun: 0.15, stagger: 0.06 }); if (!s.fighting) return;
  for (const p of standing(s)) if (along(q, p.x, p.z, p.radius) !== null) { goOff(s, p); if (!s.fighting) return; }
}
function burstWhirl(s, w, share) {
  const r = w.r + 0.7, hit = around(s, w.x, w.z, r); emit(s, 'whirlBurst', { x: w.x, z: w.z, radius: r, count: hit.length, again: share < 1 });
  blow(s, hit.map((e) => [e, 1]), { x: w.x, z: w.z, damage: strength(s) * NEEDLES[s.needleId].swell * 0.9 * share, stun: 0.8, stagger: 0.14 });
}
function surge(s) {
  const K = s.kit, p = s.player, T = NEEDLES[s.needleId], up = 1 + 0.3 * charm(s, 'highwater'), hits = new Map(), list = K.streams, whirls = K.whirls.filter((w) => !w.left);
  for (const q of list) for (const e of awake(s)) if (along(q, e.x, e.z, e.radius + 0.35) !== null) { const h = hits.get(e) ?? { n: 0, x: 0, z: 0 }; h.n++; h.x += q.dx; h.z += q.dz; hits.set(e, h); }
  emit(s, 'surge', { x: p.x, z: p.z, count: hits.size, streams: list.map((q) => ({ x: q.x, z: q.z, dx: q.dx, dz: q.dz, len: q.len, wide: q.wide })) });
  K.streams = []; K.whirls = K.whirls.filter((w) => w.left); K.swept = hits.size;
  blow(s, [...hits].map(([e, h]) => [e, 1 + 0.35 * Math.min(2, h.n - 1)]), { x: p.x, z: p.z, damage: strength(s) * T.swell * up, stun: 0.6, stagger: 0.14 }); if (!s.fighting) return;
  for (const [e, h] of hits) if (e.hp > 0) knock(e, e.x - h.x, e.z - h.z, 11 * up);
  for (const w of whirls) { burstWhirl(s, w, 1); if (!s.fighting) return; if (charm(s, 'maelstrom')) K.whirls.push({ ...w, left: 1.5 }); }
  for (const o of standing(s)) if (list.some((q) => along(q, o.x, o.z, o.radius) !== null)) { goOff(s, o); if (!s.fighting) return; }
}

export function update(s, input, dt) {
  const K = s.kit, p = s.player, T = NEEDLES[s.needleId], two = charm(s, 'twocurrents'); K.max = (T.most + charm(s, 'longcurrent')) * (two ? 2 : 1); K.wide = wideOf(s);
  tickProps(s, dt); K.cd = Math.max(0, K.cd - dt); K.wait = Math.max(0, K.wait - dt); K.tip = Math.max(0, K.tip - dt * 3);
  if (!s.fighting) { K.streams = []; K.whirls = []; K.slow = 1; return; }
  for (const q of K.streams) q.t += dt; K.streams = K.streams.filter((q) => q.t < q.life);
  for (const w of [...K.whirls]) {
    w.t += dt;
    if (w.left) { if ((w.left -= dt) <= 0) { K.whirls.splice(K.whirls.indexOf(w), 1); burstWhirl(s, w, 0.6); if (!s.fighting) return; } }
    else if (!K.streams.some((q) => q.id === w.a) || !K.streams.some((q) => q.id === w.b)) K.whirls.splice(K.whirls.indexOf(w), 1);
  }
  // Off they go.
  const falls = charm(s, 'waterfall');
  for (const e of awake(s)) {
    if (e._def.boss || e._pull) continue; const m = e._def.heavy ? 0.4 : 1, w = K.whirls.find((o) => dist(o, e) < o.r + e.radius * 0.5); e.adrift = Math.max(0, (e.adrift || 0) - dt);
    if (w) { const x = w.x - e.x, z = w.z - e.z, d = Math.hypot(x, z) || 1, v = Math.min(d, 4.6 * (1 + 0.25 * charm(s, 'deepwhirl')) * m * dt); e.x += (x / d) * v + (z / d) * v * 0.9; e.z += (z / d) * v - (x / d) * v * 0.9; e._stuck = Math.max(e._stuck || 0, 0.12); e.adrift = 0.15; continue; }
    for (const q of K.streams) {
      const u = along(q, e.x, e.z, e.radius * 0.3); if (u === null) continue; e.adrift = 0.15; e._stuck = Math.max(e._stuck || 0, 0.1);
      if (u < q.len - 0.2) { e.x += q.dx * 5.6 * m * dt; e.z += q.dz * 5.6 * m * dt; }
      else if (falls && (e._fellAt ?? 0) < s.time) { e._fellAt = s.time + 1.1; emit(s, 'fallOver', { x: e.x, z: e.z }); e._vy = 4; e.stun = Math.max(e.stun, 0.4); hurt(s, e, strength(s) * 0.9); if (!s.fighting) return; }
      break;
    }
    clampArena(s, e, e.radius);
  }
  if ((K._tick -= dt) <= 0) {
    K._tick = TICK; const hits = [];
    for (const e of awake(s)) { const n = K.streams.filter((q) => along(q, e.x, e.z, e.radius * 0.7) !== null).length, w = K.whirls.some((o) => dist(o, e) < o.r + e.radius * 0.6); if (n || w) hits.push([e, (n ? 0.12 : 0) + (w ? 0.24 : 0)]); }
    if (hits.length) { blow(s, hits, { x: p.x, z: p.z, damage: strength(s), soft: true, gentle: true, stagger: 0.012 }); if (!s.fighting) return; }
  }
  const own = charm(s, 'wellcorked') && K.streams.some((q) => along(q, p.x, p.z, 0.4) !== null); if (own && p.dashCharges < p.dashChargesMax) p.dashCd -= dt;
  K.slow = (input.throw ? 1.12 : 1) * (own ? 1.3 : 1);
  if (input.throw && !p.dashing) {
    p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.12;
    if (K.wait <= 0) { K.wait = T.cd; for (const o of two ? [-1, 1] : [0]) { pour(s, p.x + p.aimZ * o * K.wide * 1.15, p.z - p.aimX * o * K.wide * 1.15, p.aimX, p.aimZ); if (!s.fighting) return; } }
  }
  if (input.pull) s._pullBuf = 0.25;
  if (s._pullBuf > 0) {
    s._pullBuf -= dt;
    if (K.cd <= 0) {
      s._pullBuf = 0; K.cd = K.cdMax;
      if (K.streams.length) surge(s); else { emit(s, 'splashOut', { x: p.x, z: p.z, radius: 2.6 }); blow(s, around(s, p.x, p.z, 2.6).map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.55, stun: 0.3, push: 7, soft: true }); }
    }
  }
}
