// The Lifeguard: throws rings, and they float home by themselves, slowly, hitting whatever they meet.
// The whistle brings all of them in at once, and everything in their way with them. So it matters where one stands.
import { NEEDLES } from '../defs.js';
import { charm, clamp, dist, emit } from '../util.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, might } from './common.js';
import { fullProps, goOff, tickProps, touching } from './pets.js';

export const create = (s) => ({ rings: [], hand: NEEDLES[s.needleId].rings, max: NEEDLES[s.needleId].rings, r: 1, out: 0, swept: 0, blown: 0, wait: 0, cd: 0, cdMax: 0.8, slow: 1, quick: 0, _ids: 0, _sweep: null });
export function reset(s) { Object.assign(s.kit, { rings: [], hand: s.kit.max, out: 0, swept: 0, cd: 0, wait: 0, quick: 0, _sweep: null }); fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'hardfoam');
export const sizeOf = (s) => NEEDLES[s.needleId].r * (1 + 0.2 * charm(s, 'widering'));
function toss(s, x, z, dx, dz, far, free = false) {
  const K = s.kit, T = NEEDLES[s.needleId];
  K.rings.push({ id: ++K._ids, x, z, dx, dz, far, gone: 0, state: 'out', spin: 0, hits: new Map(), hops: charm(s, 'skipping') ? 1 : 0, free });
  emit(s, 'ringThrow', { x, z, dx, dz });
}
function whistle(s) {
  const K = s.kit, p = s.player, out = K.rings; K.blown = 1;
  emit(s, 'whistle', { x: p.x, z: p.z, count: out.length });
  if (!out.length) { emit(s, 'shout', { x: p.x, z: p.z, radius: 3 }); blow(s, around(s, p.x, p.z, 3).map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.55, stun: 0.4, push: 7, soft: true }); return; }
  K._sweep = { hit: new Set(), n: 0 };
  for (const q of out) { q.state = 'rush'; q.hits = new Map(); q.v = 9; }
}

export function update(s, input, dt) {
  const K = s.kit, p = s.player, T = NEEDLES[s.needleId], max = T.rings + charm(s, 'sparering'), r = sizeOf(s); K.r = r;
  if (max !== K.max) { K.hand += max - K.max; K.max = max; }
  tickProps(s, dt); K.cd = Math.max(0, K.cd - dt); K.wait = Math.max(0, K.wait - dt); K.blown = Math.max(0, K.blown - dt * 2.5); K.quick = Math.max(0, K.quick - dt);
  if (!s.fighting) { Object.assign(K, { rings: [], hand: K.max, out: 0, _sweep: null }); K.slow = 1; return; }
  if (input.throw && !p.dashing) {
    p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.12;
    if (K.hand > 0 && K.wait <= 0) { K.hand--; K.wait = 0.24; toss(s, p.x + p.aimX * 0.8, p.z + p.aimZ * 0.8, p.aimX, p.aimZ, clamp(input.ad || 7, 2.5, T.far)); }
  }
  K.slow = (input.throw ? 1.1 : 1) * (K.quick > 0 ? 1.25 : 1);
  const drift = T.drift * (1 + 0.25 * charm(s, 'strongcurrent')), loud = 1 + 0.3 * charm(s, 'loudwhistle'), again = [];
  for (const q of [...K.rings]) {
    q.spin += dt * (q.state === 'float' ? 1.2 : 9);
    let x = p.x - q.x, z = p.z - q.z; const d = Math.hypot(x, z) || 1; x /= d; z /= d;
    if (q.state === 'out') {
      const v = T.v * dt, was = { x: q.x, z: q.z }; q.x += q.dx * v; q.z += q.dz * v; q.gone += v; const free = { x: q.x, z: q.z }; clampArena(s, q, r * 0.7);
      const e = around(s, q.x, q.z, r * 0.8).filter((o) => !q.hits.has(o.uid)).sort((a, b) => dist(a, was) - dist(b, was))[0];
      if (e) {
        q.hits.set(e.uid, s.time + 0.5); const near = around(s, q.x, q.z, r + 0.35); emit(s, 'ringOn', { x: e.x, z: e.z, uid: e.uid });
        blow(s, near.map((o) => [o, o === e ? 1 : 0.7]), { x: q.x - q.dx, z: q.z - q.dz, damage: strength(s), stun: 0.35, push: 2, soft: true, stagger: 0.07 }); if (!s.fighting) return;
        const next = q.hops-- > 0 && awake(s).filter((o) => o !== e && dist(o, q) < 6.5).sort((a, b) => dist(a, q) - dist(b, q))[0];
        if (next) { const l = dist(next, q) || 1; q.dx = (next.x - q.x) / l; q.dz = (next.z - q.z) / l; q.gone = 0; q.far = l + 0.6; } else { q.state = 'float'; if (!e._def.boss) { q.x = e.x; q.z = e.z; } }
      } else if (q.gone >= q.far || dist(free, q) > 0.01) { q.state = 'float'; emit(s, 'plop', { x: q.x, z: q.z }); }
    } else if (q.state === 'float') {
      q.x += x * drift * dt; q.z += z * drift * dt;
      if (charm(s, 'riptide')) for (const e of awake(s)) if (!e._def.boss && !e._pull && dist(e, q) < r + 2.4) { const l = dist(e, q) || 1, v = 3.6 * dt * (e._def.heavy ? 0.4 : 1); e.x += ((q.x - e.x) / l) * v + x * drift * dt * 0.7; e.z += ((q.z - e.z) / l) * v + z * drift * dt * 0.7; }
      const hit = around(s, q.x, q.z, r * 0.75).filter((e) => (q.hits.get(e.uid) ?? 0) < s.time);
      for (const e of hit) q.hits.set(e.uid, s.time + 0.62 / (1 + 0.25 * charm(s, 'strongcurrent')));
      if (hit.length) { blow(s, hit.map((e) => [e, 1]), { x: q.x, z: q.z, damage: strength(s) * 0.42, soft: true, gentle: true, stagger: 0.03 }); emit(s, 'ringRub', { x: q.x, z: q.z }); if (!s.fighting) return; }
    } else {
      q.v = Math.min(27, q.v + 70 * dt); const v = Math.min(d, q.v * dt); q.x += x * v; q.z += z * v; const S = K._sweep ??= { hit: new Set(), n: 0 };
      for (const e of around(s, q.x, q.z, r + 0.15)) {
        if (!e._def.boss && !e._pull && d > 2) { const m = e._def.heavy ? 0.35 : 0.9; e.x += x * v * m; e.z += z * v * m; e.stun = Math.max(e.stun, 0.3); }
        if (q.hits.has(e.uid)) continue; q.hits.set(e.uid, 1e9); S.hit.add(e.uid); S.n = S.hit.size;
        blow(s, [[e, 1]], { x: q.x, z: q.z, damage: strength(s) * T.rush * loud, stun: 0.6 * loud, soft: true, stagger: 0.09, count: S.n }); emit(s, 'ringRush', { x: e.x, z: e.z, n: S.n }); if (!s.fighting) return;
      }
    }
    for (const o of touching(s, q.x, q.z, r * 0.7)) { goOff(s, o); if (!s.fighting) return; }
    if (q.state !== 'out' && dist(q, p) < 1) {
      K.rings.splice(K.rings.indexOf(q), 1); K.hand++; emit(s, 'ringHome', { x: p.x, z: p.z, rush: q.state === 'rush' });
      if (charm(s, 'goodswimmer')) { K.quick = 1.2; if (p.dashCharges < p.dashChargesMax) p.dashCd -= 0.5; }
      if (q.state === 'rush' && charm(s, 'lifeline')) again.push(q);
    }
  }
  for (const q of again) { const e = awake(s).filter((o) => dist(o, p) < T.far + 1).sort((a, b) => dist(b, p) - dist(a, p))[0]; if (e && K.hand > 0) { K.hand--; const l = dist(e, p) || 1; toss(s, p.x, p.z, (e.x - p.x) / l, (e.z - p.z) / l, Math.min(T.far, l + 0.5)); } }
  if (K._sweep && !K.rings.some((q) => q.state === 'rush')) { K.swept = K._sweep.n; emit(s, 'allHome', { x: p.x, z: p.z, count: K.swept }); K._sweep = null; }
  K.out = K.rings.length;
  if (input.pull) s._pullBuf = 0.25;
  if (s._pullBuf > 0) { s._pullBuf -= dt; if (K.cd <= 0) { s._pullBuf = 0; K.cd = K.cdMax; whistle(s); } }
}
