// The Diving Bell: blows one bubble, and leans on it with its breath so that it rolls where one points. It swallows whoever is small enough,
// and grows with each. Then it is popped, and everybody in it comes out at once.
import { NEEDLES } from '../defs.js';
import { TAU, charm, clamp, dist, emit } from '../util.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, interrupt, might } from './common.js';
import { fullProps, goOff, tickProps, touching } from './pets.js';

const LIFE = 9, AIR = 1.5, RUB = 0.34; // seconds until it gives by itself; seconds of breath until it is full of air; seconds between rubs
export const create = (s) => ({ bubbles: [], small: [], max: 1, room: NEEDLES[s.needleId].room, inside: 0, full: false, cd: 0, cdMax: 0.5, wait: 0, slow: 1, blowing: false, _ids: 0, _late: [] });
const free = (s) => { for (const e of s.enemies) if (e._pull?.bubble) e._pull = null; };
const empty = (s) => { free(s); Object.assign(s.kit, { bubbles: [], small: [], inside: 0, full: false, blowing: false, slow: 1, _late: [] }); };
export function reset(s) { empty(s); s.kit.cd = s.kit.wait = 0; fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'thickair');
const sizeOf = (s, b) => NEEDLES[s.needleId].r * (1 + 0.2 * charm(s, 'deepbreath')) * (1 + 0.55 * b.air) + 0.15 * Math.min(8, b.list.length);

const reachOf = (s, r) => (r + 1.35) * (1 + 0.25 * charm(s, 'loudpop'));

function bang(s, at, share) {
  const T = NEEDLES[s.needleId], n = at.list.length, R = reachOf(s, at.r), hits = around(s, at.x, at.z, R), inside = new Set(at.list.map((q) => q.e));
  emit(s, 'bigPop', { x: at.x, z: at.z, radius: R, r: at.r, count: n, again: share < 0.7 });
  // A bubble with more breath in it, and more people in it, goes off harder.
  blow(s, hits.map((e) => [e, inside.has(e) ? 1.3 : e._def.boss ? 1 : 0.85]), { x: at.x, z: at.z, damage: strength(s) * T.pop * share * (0.72 + 0.4 * at.air) * (1 + 0.13 * Math.min(8, n)), stun: 0.8, push: 8, soft: true, stagger: 0.15, count: n });
  return R;
}
function pop(s, b, share = 1) {
  const K = s.kit, p = s.player; K.bubbles.splice(K.bubbles.indexOf(b), 1); b.r = sizeOf(s, b);
  for (const q of b.list) { q.e._pull = null; q.e._vy = 3; }
  b.list = b.list.filter((q) => q.e.hp > 0 && s.enemies.includes(q.e)); const n = b.list.length, R = bang(s, b, share); if (!s.fighting) return;
  if (n >= 3 && charm(s, 'buoyancy')) p.dashCharges = Math.min(p.dashChargesMax, p.dashCharges + 1);
  if (charm(s, 'doublepop')) K._late.push({ t: 0.36, b });
  if (charm(s, 'sherbet')) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + b.id; K.small.push({ id: ++K._ids, x: b.x, z: b.z, vx: Math.sin(a) * 9, vz: Math.cos(a) * 9, t: 2.2 }); }
  for (const o of touching(s, b.x, b.z, R)) { goOff(s, o); if (!s.fighting) return; }
}

export function update(s, input, dt) {
  const K = s.kit, p = s.player, T = NEEDLES[s.needleId], whale = charm(s, 'whalesbreath'), quick = 0.75 ** charm(s, 'quickbreath');
  K.max = T.many; K.room = T.room + 2 * charm(s, 'roomy'); K.cdMax = 0.5 * quick; tickProps(s, dt); K.cd = Math.max(0, K.cd - dt); K.wait = Math.max(0, K.wait - dt);
  if (!s.fighting) { empty(s); return; }
  K.blowing = !!input.throw && !p.dashing; K.slow = K.blowing ? 1.12 : 1;
  if (K.blowing) {
    p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.1;
    if (K.bubbles.length < K.max && K.wait <= 0) {
      K.wait = T.next * quick; const b = { id: ++K._ids, x: p.x + p.aimX * 1.1, z: p.z + p.aimZ * 1.1, vx: p.aimX * T.v, vz: p.aimZ * T.v, air: 0, t: 0, r: 0, list: [], rub: 0 }; b.r = sizeOf(s, b); clampArena(s, b, 0.5); K.bubbles.push(b); emit(s, 'bubble', { x: b.x, z: b.z, dx: p.aimX, dz: p.aimZ });
    }
  }
  const far = clamp(input.ad || 8, 1.5, T.far), to = { x: p.x + p.aimX * far, z: p.z + p.aimZ * far };
  for (const b of [...K.bubbles]) {
    b.t += dt; if (K.blowing) b.air = Math.min(1, b.air + dt / AIR);
    b.r += (sizeOf(s, b) - b.r) * Math.min(1, dt * 9); b.reach = reachOf(s, b.r);
    // The breath rolls it along; without it, it only drifts.
    let wx = 0, wz = 0; if (K.blowing) { const dx = to.x - b.x, dz = to.z - b.z, d = Math.hypot(dx, dz), v = T.v * Math.min(1, d / 1.2); if (d > 0.05) { wx = (dx / d) * v; wz = (dz / d) * v; } }
    for (const o of K.bubbles) if (o !== b) { const dx = b.x - o.x, dz = b.z - o.z, d = Math.hypot(dx, dz) || 0.1, lap = (b.r + o.r) * 0.95 - d; if (lap > 0) { wx += (dx / d) * lap * 7; wz += (dz / d) * lap * 7; } }
    const g = Math.min(1, dt * (K.blowing ? 5.5 : 1.6)); b.vx += (wx - b.vx) * g; b.vz += (wz - b.vz) * g; b.x += b.vx * dt; b.z += b.vz * dt; clampArena(s, b, Math.min(1, b.r * 0.6));
    b.list = b.list.filter((q) => q.e.hp > 0 && s.enemies.includes(q.e));
    // In they go.
    for (const e of awake(s)) {
      if (e._def.boss || e._pull) continue; const d = dist(e, b);
      if (whale && !b.list.some((q) => q.e === e) && b.list.length < K.room && d < b.r + 3 && d > 0.2) { const v = (e._def.heavy ? 2 : 4.2) * dt; e.x += ((b.x - e.x) / d) * v; e.z += ((b.z - e.z) / d) * v; clampArena(s, e, e.radius); }
      if (d > b.r + e.radius * 0.25 || b.list.length >= K.room || (e._def.heavy && b.r < 1.55 && !whale)) continue;
      interrupt(s, e); e._pull = { bubble: b.id }; b.list.push({ e, a: Math.atan2(e.x - b.x, e.z - b.z), h: rise(b.list.length) }); emit(s, 'swallow', { x: e.x, z: e.z, count: b.list.length, full: b.list.length >= K.room });
    }
    b.list.forEach((q, i) => { const e = q.e, far = b.list.length > 1 ? b.r * 0.48 : 0.05; q.a += dt * (1.5 + i * 0.13); const k = Math.min(1, dt * 9); e.x += (b.x + Math.sin(q.a) * far - e.x) * k; e.z += (b.z + Math.cos(q.a) * far - e.z) * k; e.y += (b.r * (0.35 + q.h) - e.y) * k; clampArena(s, e, e.radius); e.vx = e.vz = e._vy = 0; e.stun = Math.max(e.stun, 0.25); });
    // Little things that fly at you are swallowed too.
    const shots = s.shots.filter((q) => q.hostile && !q._show && dist(q, b) < b.r + 0.15); if (shots.length) { s.shots = s.shots.filter((q) => !shots.includes(q)); b.air = Math.min(1, b.air + 0.08 * shots.length); emit(s, 'gulpShot', { x: shots[0].x, z: shots[0].z }); }
    if ((b.rub -= dt) <= 0) {
      b.rub = RUB; const inside = new Set(b.list.map((q) => q.e)), hit = around(s, b.x, b.z, b.r + 0.1).filter((e) => inside.has(e) || !e._pull);
      if (hit.length) { blow(s, hit.map((e) => [e, inside.has(e) ? 0.4 : 1]), { x: b.x, z: b.z, damage: strength(s) * T.rub, soft: true, gentle: true, stagger: 0.035 }); if (!s.fighting) return; if (hit.some((e) => !inside.has(e))) emit(s, 'bubbleRub', { x: b.x, z: b.z }); }
    }
    if (b.t > LIFE) { pop(s, b, 0.75); if (!s.fighting) return; }
  }
  // Sherbet: what is left of it goes looking for somebody.
  for (const q of [...K.small]) {
    q.t -= dt; const e = awake(s).filter((o) => !o._pull).sort((a, b) => dist(a, q) - dist(b, q))[0];
    if (e) { const d = dist(e, q) || 1, g = Math.min(1, dt * 4.5); q.vx += ((e.x - q.x) / d * 12 - q.vx) * g; q.vz += ((e.z - q.z) / d * 12 - q.vz) * g; }
    q.x += q.vx * dt; q.z += q.vz * dt; const hit = e && dist(e, q) < e.radius + 0.4; if (!hit && q.t > 0) continue;
    K.small.splice(K.small.indexOf(q), 1); emit(s, 'bubblePop', { x: q.x, z: q.z, radius: 0.6 }); if (hit) { blow(s, [[e, 1]], { x: q.x, z: q.z, damage: strength(s) * 0.45, soft: true, gentle: true, stagger: 0.03 }); if (!s.fighting) return; }
  }
  for (const q of [...K._late]) if ((q.t -= dt) <= 0) { K._late.splice(K._late.indexOf(q), 1); bang(s, q.b, 0.6); if (!s.fighting) return; }
  if (input.pull) s._pullBuf = 0.25;
  if (s._pullBuf > 0) {
    s._pullBuf -= dt;
    if (K.cd <= 0) {
      s._pullBuf = 0; K.cd = K.cdMax; K.wait = Math.max(K.wait, 0.3 * quick);
      if (K.bubbles.length) { for (const b of [...K.bubbles]) { pop(s, b); if (!s.fighting) return; } }
      else { emit(s, 'airPuff', { x: p.x, z: p.z, radius: 2.7 }); blow(s, around(s, p.x, p.z, 2.7).map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.5, stun: 0.35, push: 8, soft: true }); if (!s.fighting) return; }
    }
  }
  K.inside = K.bubbles.reduce((n, b) => n + b.list.length, 0); K.full = K.bubbles.length > 0 && (K.inside >= K.room * K.bubbles.length || K.bubbles.every((b) => b.air >= 1 && b.list.length === 0 && s.boss));
}
const rise = (i) => [0.1, 0.45, 0.7, 0.25, 0.6, 0.05, 0.8, 0.35][i % 8];
