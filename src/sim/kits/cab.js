// The Taxi Driver: drives at enemies and scoops them up into the cab. The meter runs for as long as they are in it.
// Brake, and they go out through the front: the longer the ride, the harder they land.
import { NEEDLES } from '../defs.js';
import { angleDiff, charm, clamp, dist, emit } from '../util.js';
import { addShot, knock } from '../combat.js';
import { clampArena } from '../layout.js';
import { field } from '../rules.js';
import { around, awake, blow, interrupt, might } from './common.js';
import { fullProps, goOff, standing, tickProps } from './pets.js';

const BODY = 1.25, REST = 0.35, OUT = 0.34;
export const create = (s) => ({ rolling: false, breath: 1, meter: 0, over: 1, stuck: [], hold: NEEDLES[s.needleId].seats, vx: 0, vz: 0, speed: 0, power: 0, cd: 0, cdMax: 1, horn: 0, out: [], belt: 0, _foes: [], _bumped: 0 });
export function reset(s) {
  for (const e of s.enemies) if (e.stuck) { e.stuck = false; e._pull = null; e.fare = 0; }
  Object.assign(s.kit, { rolling: false, breath: 1, meter: 0, stuck: [], vx: 0, vz: 0, speed: 0, power: 0, cd: 0, horn: 0, out: [], belt: 0, _foes: [] }); fullProps(s);
}
const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'meterrun') * (1 + 0.1 * charm(s, 'turbo'));
function free(s, e) { e.stuck = false; e._pull = null; e.fare = 0; const K = s.kit; K._foes = K._foes.filter((o) => o !== e); K.stuck = K._foes.map((o) => o.uid); }
// The belt holds once on every drive.
export function shield(s) { const K = s.kit; if (!K.rolling || !K.belt) return false; K.belt = 0; emit(s, 'beltHeld', { x: s.player.x, z: s.player.z }); return true; }

function start(s) {
  const K = s.kit, p = s.player; K.rolling = true; K.vx = p.aimX * 5; K.vz = p.aimZ * 5; K.belt = charm(s, 'seatbelt');
  emit(s, 'pullOff', { x: p.x, z: p.z });
}

// share: 1 for hard on the brake, less for pulling over.
function brake(s, share, onto = null) {
  const K = s.kit, p = s.player, list = [...K._foes], l = Math.hypot(K.vx, K.vz), dx = l > 1 ? K.vx / l : p.aimX, dz = l > 1 ? K.vz / l : p.aimZ, long = 3.2 + 3 * K.meter;
  K.rolling = false; K.cd = REST; K.horn = 0.3;
  const at = onto ? { x: onto.x, z: onto.z } : { x: p.x + dx * long, z: p.z + dz * long }; clampArena(s, at, 1);
  emit(s, 'brake', { x: p.x, z: p.z, dx, dz, count: list.length, meter: K.meter });
  if (list.length) {
    K._foes = []; K.stuck = [];
    list.forEach((e, i) => { const a = i * 2.4, r = i ? 0.55 + 0.12 * i : 0; e._out = { x: e.x, z: e.z, tx: at.x + Math.cos(a) * r, tz: at.z + Math.sin(a) * r }; });
    K.out.push({ t: 0, x: at.x, z: at.z, list, meter: K.meter, share });
  }
  if (share >= 1 || charm(s, 'horn')) { const r = 2.6 + 0.5 * charm(s, 'horn'), near = around(s, p.x + dx, p.z + dz, r).filter((e) => !e.stuck); blow(s, near.map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.45 * share, push: 6 + 4 * charm(s, 'horn'), stun: 0.3 + 0.2 * charm(s, 'horn'), soft: true }); }
  if (s.fighting && charm(s, 'doubleparked') && share >= 1) addShot(s, 'ghostcab', p.x, p.z, dx * 17, dz * 17, { hostile: false, life: 0.7, radius: 1.3, damage: strength(s) * 1.4 });
  K.meter = 0; K.vx *= 0.15; K.vz *= 0.15; K.speed = 0; K.power = 0; p.invuln = Math.max(p.invuln, 0.25);
}
function landing(s, q) {
  const n = q.list.length, r = (2.3 + 0.16 * n) * (1 + 0.2 * charm(s, 'horn')), full = q.meter >= 1;
  for (const e of q.list) { e.stuck = false; e._pull = null; e.fare = 0; e._out = null; e.y = 0; }
  const hit = around(s, q.x, q.z, r);
  emit(s, 'faresLand', { x: q.x, z: q.z, radius: r, count: hit.length, fares: n, meter: q.meter });
  const damage = strength(s) * (0.65 + 1.15 * q.meter) * n ** 0.4 * q.share;
  blow(s, hit.map((e) => [e, q.list.includes(e) ? 1.3 : 1]), { x: q.x, z: q.z, damage, stun: 0.9, push: 5, stagger: 0.12 });
  if (s.fighting && full && charm(s, 'fullfare')) { emit(s, 'faresLand', { x: q.x, z: q.z, radius: r * 1.3, count: 0, fares: 0, meter: q.meter }); blow(s, around(s, q.x, q.z, r * 1.3).map((e) => [e, 1]), { x: q.x, z: q.z, damage: damage * 0.7, soft: true, push: 4 }); }
  if (!s.fighting) return;
  for (const o of standing(s)) if (dist(o, q) < r + o.radius) { goOff(s, o); if (!s.fighting) return; }
}

function drive(s, dt, input) {
  const K = s.kit, p = s.player, T = NEEDLES[s.needleId], top = T.speed * (1 + 0.12 * charm(s, 'turbo')) * field(s, p.x, p.z).slow;
  K.breath -= dt / T.time; const ox = p.x, oz = p.z;
  const v = Math.hypot(K.vx, K.vz), now = Math.atan2(K.vx, K.vz), off = input.ad > 0 && input.ad < 1 ? 0 : angleDiff(Math.atan2(p.aimX, p.aimZ), now), turn = clamp(off, -1, 1) * T.turn * 1.35 * dt, a = now + (Math.abs(turn) > Math.abs(off) ? off : turn), next = v + clamp(top - v, -16 * dt, 13 * dt);
  K.vx = Math.sin(a) * next; K.vz = Math.cos(a) * next;
  p.x += K.vx * dt; p.z += K.vz * dt;
  const A = s.layout.arenas[s.arena], ex = p.x - A.x, ez = p.z - A.z, d = Math.hypot(ex, ez), max = A.radius - BODY;
  if (d > max) { const nx = ex / d, nz = ez / d, into = K.vx * nx + K.vz * nz; p.x = A.x + nx * max; p.z = A.z + nz * max; if (into > 0) { K.vx -= nx * into * 1.3; K.vz -= nz * into * 1.3; if (into > 5 && s.time > K._bumped) { K._bumped = s.time + 0.4; emit(s, 'bump', { x: p.x, z: p.z }); } } }
  K.speed = Math.hypot(K.vx, K.vz); K.power = clamp(K.speed / top, 0, 1);
  p.vx = (p.x - ox) / dt; p.vz = (p.z - oz) / dt;
  p.facing = Math.atan2(K.vx, K.vz); s._throwFace = 0.1; p.invuln = Math.max(p.invuln, 0.05 * (K._foes.length > 0));
  if (K._foes.length) { const was = K.meter; K.meter = Math.min(K.over, K.meter + (K.speed * dt * (1 + 0.3 * charm(s, 'nightrate'))) / T.long); if (was < 1 && K.meter >= 1) emit(s, 'meterFull', { x: p.x, z: p.z }); }
  if (charm(s, 'rushhour')) for (const e of awake(s)) if (!e._def.heavy && !e._def.boss && !e.stuck && dist(e, p) < 4.2) { const tx = p.x + Math.sin(p.facing) * 1.8, tz = p.z + Math.cos(p.facing) * 1.8, m = Math.min(1, dt * 6); e.x += (tx - e.x) * m; e.z += (tz - e.z) * m; }
  const hits = []; let crash = null;
  for (const e of awake(s)) {
    if (e.stuck || dist(e, p) > e.radius + BODY || (e._driven ?? 0) > s.time) continue;
    e._driven = s.time + 0.6; hits.push([e, 1]);
    if (e._def.boss || e._def.heavy) {
      const l = dist(e, p) || 1, nx = (p.x - e.x) / l, nz = (p.z - e.z) / l, into = -(K.vx * nx + K.vz * nz);
      if (into > 0) { K.vx += nx * into * 1.6; K.vz += nz * into * 1.6; }
      p.invuln = Math.max(p.invuln, 0.5); emit(s, 'bump', { x: (p.x + e.x) / 2, z: (p.z + e.z) / 2 }); if (K._foes.length) crash = e;
    } else if (K._foes.length < K.hold) {
      interrupt(s, e); e._pull = { stuck: true }; e.stuck = true; e.fare = K._foes.length + 1; K._foes.push(e); K.stuck.push(e.uid);
      emit(s, 'getIn', { x: e.x, z: e.z, uid: e.uid, count: K._foes.length });
    } else { knock(e, p.x - K.vx, p.z - K.vz, 9); e.stun = Math.max(e.stun, 0.4); }
  }
  blow(s, hits, { x: p.x, z: p.z, damage: strength(s) * (0.35 + 0.35 * K.power), soft: true, stun: 0.2, stagger: 0.16 });
  if (!s.fighting) return;
  for (const o of standing(s)) if (dist(o, p) < o.radius + BODY) { goOff(s, o); if (!s.fighting) return; }
  if (crash) brake(s, 1, crash);
}

export function update(s, input, dt) {
  const K = s.kit, p = s.player, T = NEEDLES[s.needleId];
  tickProps(s, dt);
  K.hold = T.seats + charm(s, 'seats'); K.over = 1 + 0.2 * charm(s, 'nightrate'); K.cd = Math.max(0, K.cd - dt); K.horn = Math.max(0, K.horn - dt);
  for (const e of [...K._foes]) if (!s.enemies.includes(e)) free(s, e);
  if (!s.fighting) { for (const e of [...K._foes]) free(s, e); K.rolling = false; K.out = []; K.breath = 1; K.meter = 0; K.speed = K.power = 0; return; }
  for (const q of [...K.out]) {
    q.t += dt / OUT; q.list = q.list.filter((e) => s.enemies.includes(e));
    for (const e of q.list) { const o = e._out, k = Math.min(1, q.t); e.x = o.x + (o.tx - o.x) * k; e.z = o.z + (o.tz - o.z) * k; e.y = 0.9 * (1 - k) + Math.sin(k * Math.PI) * 1.1; clampArena(s, e, e.radius); }
    if (q.t >= 1) { K.out.splice(K.out.indexOf(q), 1); if (q.list.length) landing(s, q); if (!s.fighting) { K.rolling = false; return; } }
  }
  const want = input.throw && !p.zipping && !p.dashing;
  if (input.pull) s._pullBuf = 0.25;
  if (s._pullBuf > 0) {
    s._pullBuf -= dt;
    if (K.rolling) { s._pullBuf = 0; brake(s, 1); if (!s.fighting) return; }
    else if (K.horn <= 0 && K.cd <= 0) { s._pullBuf = 0; K.horn = 1.2; const r = 2.9 * (1 + 0.15 * charm(s, 'horn')); emit(s, 'honk', { x: p.x, z: p.z, radius: r }); blow(s, around(s, p.x, p.z, r).map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.35, push: 8, stun: 0.45, soft: true }); if (!s.fighting) return; }
  }
  if (want && (K.rolling || (K.cd <= 0 && K.breath > 0.3)) && K.breath > 0) { if (!K.rolling) start(s); drive(s, dt, input); if (!s.fighting) return; }
  else if (K.rolling && !p.dashing) { brake(s, 0.75); if (!s.fighting) return; }
  if (!K.rolling) K.breath = Math.min(1, K.breath + dt * 0.62);
  // Faces in the windows.
  const f = p.facing;
  K._foes.forEach((e, i) => { const side = i % 2 ? 0.42 : -0.42, back = -0.1 - 0.42 * Math.floor(i / 2); e.x = p.x + Math.sin(f) * back + Math.cos(f) * side; e.z = p.z + Math.cos(f) * back - Math.sin(f) * side; e.y = 0.75; clampArena(s, e, e.radius); });
}
