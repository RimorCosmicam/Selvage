// The Cleaner: mops soap across the floor, where enemies slip and slide. Then a shock through the wet: it runs through every patch
// that touches the next, and the more floor is joined up, the harder it hits.
import { NEEDLES } from '../defs.js';
import { TAU, charm, dist, emit, rand } from '../util.js';
import { hurt, knock } from '../combat.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, might } from './common.js';
import { fullProps, goOff, standing, tickProps } from './pets.js';

const STROKE = 0.27, DRY = 6.5, SHOCKCD = 0.7;
export const create = (s) => ({ wet: [], room: NEEDLES[s.needleId].room, cd: 0, cdMax: SHOCKCD, linked: 0, swing: 0, mopping: false, slow: 1, _side: 1, _stroke: 0, _tick: 0, _again: null, _ids: 0 });
export function reset(s) { Object.assign(s.kit, { wet: [], cd: 0, linked: 0, mopping: false, slow: 1, _again: null }); fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'voltage');
const dryOf = (s) => DRY * (1 + 0.4 * charm(s, 'slowdry'));
export function pour(s, x, z, r) {
  const K = s.kit, at = { x, z }; clampArena(s, at, r * 0.6);
  // Going over the same place again only keeps it wet.
  const same = K.wet.find((q) => dist(q, at) < q.r * 0.55);
  if (same) { same.t = same.life = dryOf(s); return; }
  K.wet.push({ id: ++K._ids, x: at.x, z: at.z, r, t: dryOf(s), life: dryOf(s), live: 0 });
  if (K.wet.length > K.room) K.wet.shift();
}
export const wetAt = (s, x, z, m = 0) => s.kit.wet.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + m);

function stroke(s) {
  const K = s.kit, p = s.player, T = NEEDLES[s.needleId], r = T.r * (1 + 0.18 * charm(s, 'widemop')), sx = p.aimZ, sz = -p.aimX;
  K._side *= -1; K.swing = 1;
  const n = Math.max(2, Math.round(T.reach / (r * 1.25)));
  for (let i = 0; i < n; i++) { const u = 1.1 + ((T.reach - 1.1) * i) / (n - 1), o = T.wide * K._side * (0.35 + (0.65 * i) / (n - 1)); pour(s, p.x + p.aimX * u + sx * o, p.z + p.aimZ * u + sz * o, r); }
  const hit = awake(s).filter((e) => { const x = e.x - p.x, z = e.z - p.z, u = x * p.aimX + z * p.aimZ, o = x * sx + z * sz; return u > -0.4 && u < T.reach + e.radius + 0.4 && Math.abs(o) < T.wide + r + e.radius * 0.6; });
  emit(s, 'mop', { x: p.x, z: p.z, dx: p.aimX, dz: p.aimZ, side: K._side });
  blow(s, hit.map((e) => [e, 1]), { x: p.x, z: p.z, damage: T.scrub * might(s, 'voltage'), push: 2.4, soft: true, gentle: true, stagger: 0.05 });
}

// Everything wet that hangs together with the patches near a point.
function group(s, at) {
  const K = s.kit, near = K.wet.filter((q) => dist(q, at) < q.r + 2.4);
  const from = near.length ? near : K.wet.length ? [K.wet.reduce((b, q) => (dist(q, at) < dist(b, at) ? q : b))].filter((q) => dist(q, at) < 7) : [];
  const seen = new Set(from), todo = [...from];
  while (todo.length) { const q = todo.pop(); for (const o of K.wet) if (!seen.has(o) && dist(o, q) < o.r + q.r + 0.1) { seen.add(o); todo.push(o); } }
  return [...seen];
}
function shock(s, list, share = 1) {
  const p = s.player, floor = list.reduce((n, q) => n + q.r * q.r, 0), hit = awake(s).filter((e) => list.some((q) => dist(q, e) < q.r + e.radius)), k = 0.85 + 0.052 * Math.min(26, floor);
  emit(s, 'shock', { x: p.x, z: p.z, count: hit.length, size: list.length, spots: list.map((q) => ({ x: q.x, z: q.z, r: q.r })), again: share < 1 });
  for (const q of list) q.live = 0.35;
  const at = hit[0] ?? list[0];
  blow(s, hit.map((e) => [e, 1]), { x: at.x, z: at.z, damage: strength(s) * k * share, stun: 0.8 * share, stagger: 0.12 * share });
  if (!s.fighting) return;
  for (const o of standing(s)) if (list.some((q) => dist(q, o) < q.r + o.radius)) { goOff(s, o); if (!s.fighting) return; }
}

export function update(s, input, dt) {
  const K = s.kit, p = s.player, T = NEEDLES[s.needleId];
  tickProps(s, dt);
  K.cd = Math.max(0, K.cd - dt); K.cdMax = SHOCKCD; K.swing = Math.max(0, K.swing - dt / STROKE); K._stroke = Math.max(0, K._stroke - dt); K.room = Math.min(48, Math.round(T.room * (1 + 0.35 * charm(s, 'slowdry'))));
  for (const q of K.wet) { q.t -= dt; q.live = Math.max(0, q.live - dt); if (q._gone && q.live <= 0) q.t = 0; }
  K.wet = K.wet.filter((q) => q.t > 0);
  if (!s.fighting) { K.wet = []; K.linked = 0; K.mopping = false; K.slow = 1; K._again = null; return; }
  const on = wetAt(s, p.x, p.z), good = charm(s, 'softsoles');
  K.mopping = !!input.throw && !p.dashing; K.slow = (K.mopping ? 1.12 : 1) * (on && good ? 1.25 : 1); // throwing slows a doll down; mopping hardly does
  if (on && good && p.dashCharges < p.dashChargesMax) p.dashCd -= dt * 0.8;
  if (K.mopping) { p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.1; if (K._stroke <= 0) { K._stroke = STROKE; stroke(s); if (!s.fighting) return; } }
  // Slipping: the first step onto the soap goes from under them, and they are carried along.
  for (const e of awake(s)) {
    if (e._def.boss || !wetAt(s, e.x, e.z, e.radius * 0.3)) { e.slip = 0; continue; }
    e.slip = 0.2; e._stuck = Math.max(e._stuck || 0, 0.12);
    if ((e._slipAt ?? 0) > s.time) continue;
    e._slipAt = s.time + 1.7 + rand(s) * 0.6; const a = Math.atan2(e.vx, e.vz) + (rand(s) - 0.5) * 1.4;
    knock(e, e.x - Math.sin(a), e.z - Math.cos(a), 7.5); if (!e._def.heavy) e.stun = Math.max(e.stun, 0.55);
    e._slid = s.time + 0.5; emit(s, 'slip', { x: e.x, z: e.z, uid: e.uid });
  }
  const mind = charm(s, 'mindstep');
  if (mind) for (const e of awake(s)) if ((e._slid ?? 0) > s.time) for (const o of awake(s)) if (o !== e && !o._def.boss && dist(o, e) < o.radius + e.radius + 0.25 && (o._bumpedAt ?? 0) < s.time) { o._bumpedAt = e._bumpedAt = s.time + 0.8; for (const q of [o, e]) { q.stun = Math.max(q.stun, q._def.heavy ? 0.4 : 0.9); hurt(s, q, strength(s) * 0.45 * mind); } emit(s, 'bump', { x: e.x, z: e.z }); if (!s.fighting) return; break; }
  if ((K._tick -= dt) <= 0) {
    K._tick = 0.5; const bleach = charm(s, 'bleach'), live = charm(s, 'livewire');
    if (bleach || live) { const hit = awake(s).filter((e) => wetAt(s, e.x, e.z, e.radius)); if (live) for (const q of K.wet) q.live = Math.max(q.live, 0.12); blow(s, hit.map((e) => [e, 1]), { x: p.x, z: p.z, damage: (1.9 * bleach + (live ? 5 : 0)) * might(s, 'voltage'), soft: true, gentle: true, stagger: 0.02 }); if (!s.fighting) return; }
  }
  const ready = group(s, p); K.linked = ready.filter((q) => !q._gone).length;
  if (K._again && (K._again.t -= dt) <= 0) { const q = K._again; K._again = null; shock(s, q.list, 0.5); if (!s.fighting) return; }
  if (input.pull) s._pullBuf = 0.25;
  if (s._pullBuf > 0) {
    s._pullBuf -= dt;
    if (K.cd <= 0) {
      s._pullBuf = 0; K.cd = SHOCKCD;
      const list = ready.filter((q) => !q._gone);
      if (list.length) {
        for (const q of list) q._gone = true;
        shock(s, list); if (!s.fighting) return;
        if (charm(s, 'doubleshock')) K._again = { t: 0.38, list };
        if (charm(s, 'flood')) { const near = around(s, p.x, p.z, 4.2); emit(s, 'floodWave', { x: p.x, z: p.z, radius: 4.2 }); blow(s, near.map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.5, push: 7, soft: true }); if (!s.fighting) return; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; pour(s, p.x + Math.sin(a) * 2.6, p.z + Math.cos(a) * 2.6, 1.2); } }
      } else { const near = around(s, p.x, p.z, 2.5); emit(s, 'fizz', { x: p.x, z: p.z, radius: 2.5 }); blow(s, near.map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.4, stun: 0.3, push: 5, soft: true }); }
    }
  }
}
