// The Monk: palms that hardly hurt, and leave a petal each on whoever they touch. When the hands join, every flower goes off at once.
// A full flower is worth far more than its petals, so it pays to wait.
import { NEEDLES } from '../defs.js';
import { angleDiff, charm, dist, emit } from '../util.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, might, nearest } from './common.js';
import { fullProps, goOff, tickProps, touching } from './pets.js';

const LAST = 10, JOIN = 0.75;
export const create = (s) => ({ cd: 0, join: 0, joinMax: JOIN, side: 1, n: 0, petals: 0, blooms: 0, full: NEEDLES[s.needleId].full, slow: 1 });
export function reset(s) { Object.assign(s.kit, { cd: 0, join: 0, petals: 0, blooms: 0 }); for (const e of s.enemies) e.flower = 0; fullProps(s); }

// Slow to learn, and then it multiplies: so it starts a little stronger than the rest and ends a little weaker.
const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'pressure') * (1.18 - 0.12 * (s._depth ?? 0));
export const reachOf = (s) => NEEDLES[s.needleId].far * (1 + 0.2 * charm(s, 'longsleeves'));
function petal(s, e, n) {
  const full = s.kit.full, was = e.flower || 0;
  e.flower = Math.min(full, was + n); e._flowerT = LAST;
  if (e.flower >= full && was < full) emit(s, 'bloom', { x: e.x, z: e.z, uid: e.uid });
}

function touch(s) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player, far = reachOf(s);
  K.cd = T.pace * (1 - 0.18 * charm(s, 'quickhands')); K.side = -K.side; K.n++;
  p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.12;
  const all = charm(s, 'seeds') && K.n % 4 === 0, r = all ? far * 1.05 : far;
  const list = awake(s).filter((e) => { const d = dist(e, p); return d < r + e.radius && (all || d < 0.8 + e.radius || Math.abs(angleDiff(Math.atan2(e.x - p.x, e.z - p.z), p.facing)) < T.arc / 2 + e.radius / Math.max(1, d)); });
  emit(s, 'palm', { x: p.x, z: p.z, dx: p.aimX, dz: p.aimZ, range: r, arc: all ? 6.29 : T.arc, side: K.side, count: list.length, all: !!all });
  for (const e of list) petal(s, e, all ? 2 : 1);
  // Whatever was on its way is brushed aside.
  const shots = s.shots.filter((q) => { const d = dist(q, p); return q.hostile && !q._show && d < r && (all || d < 1.2 || Math.abs(angleDiff(Math.atan2(q.x - p.x, q.z - p.z), p.facing)) < T.arc / 2 + 0.2); });
  if (shots.length) { s.shots = s.shots.filter((q) => !shots.includes(q)); emit(s, 'brushed', { x: shots[0].x, z: shots[0].z, count: shots.length }); }
  blow(s, list.map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.16, push: 0.6, soft: true, gentle: true, stagger: 0.01 });
  if (!s.fighting) return;
  for (const q of touching(s, p.x + p.aimX * r * 0.55, p.z + p.aimZ * r * 0.55, all ? r * 0.6 : r * 0.35)) { goOff(s, q); if (!s.fighting) return; }
}

// What a flower is worth: more than the sum of its petals, and a good deal more when it is full.
const worth = (n, full, L) => n * (0.34 + 0.6 * (n / full)) * (n >= full ? 1.95 * (1 + 0.3 * L) : 1);
function joined(s) {
  const K = s.kit, p = s.player, L = charm(s, 'fullbloom');
  K.join = K.joinMax = JOIN * (1 - 0.18 * charm(s, 'quickhands'));
  s._throwFace = 0.35;
  if (charm(s, 'thousandpetals')) for (const e of awake(s)) if (!e.flower) petal(s, e, Math.ceil(K.full / 2));
  const list = awake(s).filter((e) => e.flower > 0), full = list.filter((e) => e.flower >= K.full).length;
  emit(s, 'handsJoin', { x: p.x, z: p.z, count: list.length, full });
  if (!list.length) {
    // Nothing to let go of: a breath out, to make room.
    const near = around(s, p.x, p.z, 2.7); blow(s, near.map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.8, push: 7, stun: 0.4, soft: true }); return;
  }
  const hits = new Map(), add = (e, v) => hits.set(e, (hits.get(e) || 0) + v), R = charm(s, 'ripples'), far = charm(s, 'stillwater');
  for (const e of list) {
    const w = worth(e.flower, K.full, L), big = e.flower >= K.full;
    emit(s, 'letGo', { x: e.x, z: e.z, uid: e.uid, n: e.flower, full: big });
    add(e, w); e.flower = 0;
    if (big && L) for (const q of around(s, e.x, e.z, 2)) if (q !== e) add(q, w * 0.22 * L);
    if (R) { let from = [e], met = new Set([e]), share = 0.16 * R; for (let i = 0; i < (far ? 3 : 1); i++) { const to = []; for (const a of from) for (const q of around(s, a.x, a.z, 2.6)) if (!met.has(q)) { met.add(q); to.push(q); add(q, w * share); } from = to; share *= 0.8; } }
  }
  if (R) emit(s, 'rippling', { x: p.x, z: p.z });
  const c = [...hits.keys()]; let x = 0, z = 0; for (const e of c) { x += e.x / c.length; z += e.z / c.length; }
  blow(s, [...hits], { x, z, damage: strength(s), stun: 0.6 + 0.3 * Math.min(1, full), push: 2, stagger: 0.1 + 0.05 * Math.min(1, full) });
}

export function update(s, input, dt) {
  const K = s.kit, p = s.player;
  tickProps(s, dt);
  K.full = NEEDLES[s.needleId].full; K.cd = Math.max(0, K.cd - dt); K.join = Math.max(0, K.join - dt);
  if (!s.fighting) { K.petals = K.blooms = 0; return; }
  if (charm(s, 'emptiness')) for (const k of s.events.slice(s._from)) if (k.type === 'kill' && K._last?.[k.uid] > 0) { const e = nearest(s, k); if (e && dist(e, k) < 9) { petal(s, e, K._last[k.uid]); emit(s, 'passOn', { x: k.x, z: k.z, x2: e.x, z2: e.z }); } }
  if (input.throw && K.cd <= 0 && !p.zipping) { touch(s); if (!s.fighting) return; }
  if (input.pull) s._pullBuf = 0.25;
  if (s._pullBuf > 0) { s._pullBuf -= dt; if (K.join <= 0) { s._pullBuf = 0; joined(s); if (!s.fighting) return; } }
  K.petals = K.blooms = 0; K._last = {};
  for (const e of s.enemies) {
    if (!e.flower) continue;
    if ((e._flowerT -= dt) <= 0) { e.flower = 0; continue; }
    // In full flower they hardly want to fight any more.
    if (e.flower >= K.full && !e._def.boss) e._stuck = Math.max(e._stuck || 0, 0.2);
    K.petals += e.flower; if (e.flower >= K.full) K.blooms++;
    K._last[e.uid] = e.flower;
  }
}
