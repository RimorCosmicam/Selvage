// The Baker: throws lumps of dough that stick to whatever they land on, and slowly rise. The rolling pin brings them all down at once:
// raw is a small pop, golden is a burst, and the longer one dares to wait inside the gold the bigger it is. After that it is burnt.
import { NEEDLES } from '../defs.js';
import { charm, clamp, dist, emit } from '../util.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, might } from './common.js';
import { fullProps, goOff, standing, tickProps } from './pets.js';

const FAR = 9.5, PINCD = 0.75, PINR = 2.5;
export const create = (s) => ({ lumps: [], room: NEEDLES[s.needleId].room, cd: 0, cdMax: 0.4, pin: 0, gold: 0, slow: 1, _ids: 0 });
export function reset(s) { Object.assign(s.kit, { lumps: [], cd: 0, pin: 0, gold: 0 }); fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'yeast');
export const riseOf = (s) => NEEDLES[s.needleId].rise * (1 - 0.18 * charm(s, 'quickoven'));
export const goldOf = (s) => NEEDLES[s.needleId].gold * (1 + 0.4 * charm(s, 'proving'));
const sizeOf = (s) => NEEDLES[s.needleId].r * (1 + 0.2 * charm(s, 'bigloaf'));

function toss(s, x, z, fx = s.player.x, fz = s.player.z, small = 1) {
  const K = s.kit, at = { x, z }; clampArena(s, at, 0.5);
  if (K.lumps.length >= K.room + 4) return;
  K.lumps.push({ id: ++K._ids, x: fx, z: fz, y: 1, x0: fx, z0: fz, tx: at.x, tz: at.z, fly: 0, long: 0.16 + 0.028 * Math.hypot(at.x - fx, at.z - fz), age: 0, rise: 0, state: 'fly', uid: 0, small, _ox: 0, _oz: 0 });
}
const land = (s, q) => {
  const e = awake(s).filter((o) => dist(o, q) < o.radius + 0.75).sort((a, b) => dist(a, q) - dist(b, q))[0];
  q.state = 'raw'; q.y = 0;
  if (e) { q.uid = e.uid; const l = dist(e, q) || 1, r = Math.min(l, e.radius * 0.7); q._ox = ((q.x - e.x) / l) * r; q._oz = ((q.z - e.z) / l) * r; blow(s, [[e, 1]], { x: q.x, z: q.z, damage: strength(s) * 0.22, soft: true, gentle: true, stagger: 0.05 }); }
  emit(s, 'doughLand', { x: q.x, z: q.z, uid: q.uid });
};

// How good it is: 0..0.35 raw, 1..1.5 golden, 0.3 burnt.
const worth = (s, q) => (q.state === 'gold' ? 1 + 0.5 * clamp((q.age - riseOf(s)) / goldOf(s), 0, 1) : q.state === 'burnt' ? 0.3 : 0.1 + 0.3 * q.rise);
function open(s, list) {
  const K = s.kit, hits = new Map(); let gold = 0, cx = 0, cz = 0;
  if (charm(s, 'chainoven') && list.some((q) => q.state === 'gold')) for (const q of list) if (q.state === 'raw' && list.some((o) => o.state === 'gold' && dist(o, q) < 6)) { q.state = 'gold'; q.age = riseOf(s) + goldOf(s) * 0.6; }
  for (const q of list) {
    const w = worth(s, q), g = q.state === 'gold', r = sizeOf(s) * q.small * (g ? 0.85 + 0.3 * w : 0.75); if (g) gold++;
    cx += q.x / list.length; cz += q.z / list.length;
    emit(s, 'doughBurst', { x: q.x, z: q.z, radius: r, gold: g, best: w > 1.35, burnt: q.state === 'burnt' });
    for (const e of around(s, q.x, q.z, r)) hits.set(e, (hits.get(e) ?? 0) + w * q.small * (hits.has(e) ? 0.8 : 1));
    if (g) for (const o of standing(s)) if (dist(o, q) < r + o.radius) { goOff(s, o); if (!s.fighting) return; }
  }
  K.lumps = K.lumps.filter((q) => !list.includes(q));
  emit(s, 'batch', { x: cx, z: cz, gold, count: hits.size, of: list.length });
  if (gold && charm(s, 'freshbatch')) { s.player.dashCd = 0; s.player.dashCharges = s.player.dashChargesMax; }
  blow(s, [...hits], { x: cx, z: cz, damage: strength(s), stun: gold ? 0.55 + 0.4 * charm(s, 'stickyhands') : 0.15, push: gold ? 5 : 2, stagger: 0.05 + 0.07 * Math.min(3, gold) });
  if (!s.fighting || !gold || !charm(s, 'crumbs')) return;
  let n = 0; for (const e of awake(s)) if (n < 3 && Math.hypot(e.x - cx, e.z - cz) < 7) { toss(s, e.x, e.z, cx, cz, 0.7); n++; }
}

export function update(s, input, dt) {
  const K = s.kit, p = s.player, T = NEEDLES[s.needleId], rise = riseOf(s), gold = goldOf(s), two = charm(s, 'doublebatch');
  tickProps(s, dt);
  K.cd = Math.max(0, K.cd - dt); K.pin = Math.max(0, K.pin - dt); K.room = T.room + (two ? 3 : 0); K.cdMax = T.cd;
  if (!s.fighting) { K.lumps = []; K.gold = 0; return; }
  for (const q of [...K.lumps]) {
    if (q.state === 'fly') {
      q.fly = Math.min(1, q.fly + dt / q.long); q.x = q.x0 + (q.tx - q.x0) * q.fly; q.z = q.z0 + (q.tz - q.z0) * q.fly; q.y = 1 - q.fly + 1.5 * Math.sin(q.fly * Math.PI);
      if (q.fly >= 1) land(s, q);
      if (!s.fighting) return;
      continue;
    }
    if (q.uid) { const e = s.enemies.find((o) => o.uid === q.uid); if (e) { q.x = e.x + q._ox; q.z = e.z + q._oz; q.y = (e.y || 0) + e.radius * 0.7; if (!e._def.boss) e._stuck = Math.max(e._stuck || 0, 0.12); if (charm(s, 'stickyhands') && !e._def.heavy && !e._def.boss) { e.vx *= 0.85; e.vz *= 0.85; } } else { q.uid = 0; q.y = 0; } }
    q.age += dt; q.rise = Math.min(1, q.age / rise);
    const was = q.state;
    q.state = q.age < rise ? 'raw' : q.age < rise + gold || charm(s, 'freshbatch') ? 'gold' : 'burnt';
    if (q.state === 'gold' && was === 'raw') emit(s, 'golden', { x: q.x, z: q.z });
    if (q.state === 'burnt' && was === 'gold') emit(s, 'burnt', { x: q.x, z: q.z });
    if (q.state === 'burnt' && q.age > rise + gold + 0.8) K.lumps.splice(K.lumps.indexOf(q), 1);
  }
  K.gold = K.lumps.filter((q) => q.state === 'gold').length;
  if (input.throw && K.cd <= 0 && !p.dashing && K.lumps.length + (two ? 1 : 0) < K.room) {
    const d = clamp(input.ad || 6, 1, FAR), x = p.x + p.aimX * d, z = p.z + p.aimZ * d;
    if (two) { const o = 1.1; toss(s, x + p.aimZ * o, z - p.aimX * o); toss(s, x - p.aimZ * o, z + p.aimX * o); } else toss(s, x, z);
    K.cd = T.cd * (two ? 1.35 : 1); p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.22;
    emit(s, 'doughThrow', { x: p.x, z: p.z });
  }
  if (input.pull) s._pullBuf = 0.25;
  if (s._pullBuf > 0) {
    s._pullBuf -= dt;
    if (K.pin <= 0) {
      s._pullBuf = 0; K.pin = PINCD;
      const near = around(s, p.x, p.z, PINR), ready = K.lumps.filter((q) => q.state !== 'fly');
      emit(s, 'pin', { x: p.x, z: p.z, radius: PINR, of: ready.length });
      blow(s, near.map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.45, stun: 0.35, push: 7, soft: true });
      if (s.fighting && ready.length) open(s, ready);
    }
  }

}
