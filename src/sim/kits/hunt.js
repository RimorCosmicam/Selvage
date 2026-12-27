// The Cat: crouch, and the world slows. Sweep over enemies to choose them, let go, and pounce through them all in that order,
// each one hit harder than the last. The other button bats somebody away, and they smash into the others.
import { NEEDLES } from '../defs.js';
import { charm, clamp, dist, emit, segDist } from '../util.js';
import { knock } from '../combat.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, interrupt, might, nearest } from './common.js';
import { fullProps, goOff, tickProps, touching } from './pets.js';

const SLOW = 0.34, BATCD = 2.1, FAST = 38;
export const create = () => ({ low: false, breath: 1, marks: [], max: 4, leap: null, cd: 0, cdMax: 0.6, bat: 0, batMax: BATCD, slow: 1, world: 1, hot: 0, flung: [], x: 0, z: 0, _on: 0 });
export function reset(s) { Object.assign(s.kit, { low: false, breath: 1, marks: [], leap: null, cd: 0, bat: 0, slow: 1, world: 1, hot: 0, flung: [], _on: 0 }); s.player.zipping = false; fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'claws');
const find = (s, id) => s.enemies.find((e) => e.uid === id && e.hp > 0);

function crouch(s, input, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player, long = 1 + 0.35 * charm(s, 'patience');
  if (!K.low) { K.low = true; K.marks = []; K._on = 0; emit(s, 'crouch', { x: p.x, z: p.z }); }
  K.breath = Math.max(0, K.breath - dt / (T.time * long));
  K.slow = 0.42; K.world = Math.max(0.16, SLOW - 0.07 * charm(s, 'patience'));
  p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.1;
  const far = input.ad > 0 ? Math.min(T.reach, input.ad) : 0, at = far ? { x: p.x + p.aimX * far, z: p.z + p.aimZ * far } : null;
  K.x = at?.x ?? p.x + p.aimX * 4; K.z = at?.z ?? p.z + p.aimZ * 4;
  // Under the cursor; or, with nothing to point with but a direction, the first one that way.
  const list = awake(s).filter((e) => dist(e, p) < T.reach + 1.5 && !e._pull);
  // The lens looks down from the south: a cursor on somebody's head falls on the floor behind them, so they count over their whole height.
  const off = (e) => segDist(at.x, at.z, e.x, e.z, e.x, e.z - 1 - e.radius);
  const on = at ? list.filter((e) => off(e) < e.radius + 0.7).sort((a, b) => off(a) - off(b))[0]
    : list.filter((e) => segDist(e.x, e.z, p.x, p.z, p.x + p.aimX * T.reach, p.z + p.aimZ * T.reach) < e.radius + 0.4).sort((a, b) => dist(a, p) - dist(b, p))[0];
  if (!on) { K._on = 0; return; }
  if (K._on === on.uid) return;
  K._on = on.uid;
  // Nobody twice in a row, but the same one again after looking away.
  if (K.marks.length < K.max && !(K.marks.at(-1) === on.uid && list.length > 1)) { K.marks.push(on.uid); emit(s, 'eyes', { x: on.x, z: on.z, uid: on.uid, n: K.marks.length, full: K.marks.length >= K.max }); }
}

function pounce(s) {
  const K = s.kit, p = s.player;
  K.low = false; K.slow = 1; K.world = 1; K._on = 0;
  const ids = K.marks.filter((id) => find(s, id)); K.marks = [];
  if (!ids.length) { swipe(s); return; }
  K.leap = { ids, i: 0, n: ids.length, t: 0, hot: K.hot > 0 }; K.hot = 0;
  p.zipping = true; p.dashing = false; s._zip = { x: p.x, z: p.z, t: 0.01 };
  emit(s, 'pounce', { x: p.x, z: p.z, count: ids.length });
}
// Nobody chosen: a quick paw at whatever is in front.
function swipe(s) {
  const K = s.kit, p = s.player, list = awake(s).filter((e) => dist(e, p) < 2.5 + e.radius && ((e.x - p.x) * p.aimX + (e.z - p.z) * p.aimZ) > 0);
  K.cd = K.cdMax = 0.42;
  emit(s, 'swipe', { x: p.x, z: p.z, dx: p.aimX, dz: p.aimZ, count: list.length });
  blow(s, list.map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.5, push: 2, soft: true, stagger: 0.04 });
}

function leaping(s, dt) {
  const K = s.kit, q = K.leap, p = s.player;
  let go = FAST * dt; q.t += dt;
  p.invuln = Math.max(p.invuln, 0.3); s._zip = { x: p.x, z: p.z, t: 0.05 }; p.zipping = true;
  while (go > 0 && q.i < q.n) {
    const e = find(s, q.ids[q.i]);
    if (!e) { q.i++; continue; }
    const same = q.i > 0 && q.ids[q.i - 1] === q.ids[q.i], d = dist(e, p), near = e.radius + 0.5;
    if (d > near && !(same && d < near + 0.6)) {
      const m = Math.min(go, d - near + 0.05), ox = p.x, oz = p.z; p.x += ((e.x - p.x) / d) * m; p.z += ((e.z - p.z) / d) * m; go -= m; p.facing = Math.atan2(e.x - p.x, e.z - p.z);
      for (const o of standing(s, ox, oz, p)) { goOff(s, o, 1.1); if (!s.fighting) return; }
      if (d - m > near) break;
    }
    const last = q.i === q.n - 1, power = 0.85 + 0.72 * q.i;
    q.i++;
    emit(s, 'claw', { x: e.x, z: e.z, uid: e.uid, n: q.i, last });
    const hits = [[e, 1]], L = charm(s, 'allfours');
    if (last && (L || q.n > 2)) for (const o of around(s, e.x, e.z, 1.6 + 0.8 * L)) if (o !== e) hits.push([o, 0.45 + 0.15 * L]);
    blow(s, hits, { x: p.x, z: p.z, damage: strength(s) * power * (q.hot ? 1.4 : 1) * (last ? 1.25 : 1), stun: 0.5, push: 2.5, count: Math.min(q.n, q.i), stagger: 0.05, soft: !last, gentle: !last });
    if (!s.fighting) return;
    if (charm(s, 'panther') && e.hp > 0) (s._again ??= []).push({ t: 0.35, x: e.x, z: e.z, damage: strength(s) * power * 0.6, list: [[e, 1]] });
    // Through, and out on the far side of it.
    const l = dist(e, p) || 1; if (!last) { p.x += ((e.x - p.x) / l) * 0.5; p.z += ((e.z - p.z) / l) * 0.5; } else { p.x -= ((e.x - p.x) / l) * 0.8; p.z -= ((e.z - p.z) / l) * 0.8; }
    clampArena(s, p, 0.45);
  }
  if (q.i < q.n && q.t < 2) return;
  K.leap = null; p.zipping = false; p.invuln = Math.max(p.invuln, 0.12);
  K.cd = K.cdMax = NEEDLES[s.needleId].rest;
  if (q.n >= 4 && charm(s, 'zoomies')) { K.cd = 0.1; K.breath = 1; K.hot = 4; emit(s, 'zoomies', { x: p.x, z: p.z }); }
}
const standing = (s, ox, oz, p) => touching(s, (ox + p.x) / 2, (oz + p.z) / 2, 0.6 + Math.hypot(p.x - ox, p.z - oz) / 2);

// Off the table.
function bat(s, input) {
  const K = s.kit, p = s.player, T = NEEDLES[s.needleId], L = charm(s, 'swat'), list = awake(s).filter((e) => !e._pull && dist(e, p) < 3.1 + e.radius && ((e.x - p.x) * p.aimX + (e.z - p.z) * p.aimZ) > -0.6);
  const e = list.sort((a, b) => dist(a, p) - dist(b, p))[0];
  K.bat = K.batMax = BATCD * T.quick;
  p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.25;
  emit(s, 'bat', { x: p.x, z: p.z, dx: p.aimX, dz: p.aimZ, uid: e?.uid ?? 0 });
  for (const q of touching(s, p.x + p.aimX * 1.4, p.z + p.aimZ * 1.4, 1.2)) { goOff(s, q, 1.2); if (!s.fighting) return; }
  if (!e) { K.bat = 0.5; return; }
  const damage = strength(s) * 1.15 * (1 + 0.35 * L);
  if (e._def.boss || e._def.heavy) { blow(s, [[e, 1.9]], { x: p.x, z: p.z, damage, stun: 0.6, stagger: 0.4 }); return; }
  interrupt(s, e); e.stun = Math.max(e.stun, 1.1);
  K.flung.push({ e, dx: p.aimX, dz: p.aimZ, t: 0, v: 23, met: new Set([e.uid]) });
  blow(s, [[e, 0.6]], { x: p.x, z: p.z, damage, soft: true });
}
function flying(s, f, dt) {
  const K = s.kit, e = f.e, L = charm(s, 'swat'), stop = () => { K.flung.splice(K.flung.indexOf(f), 1); if (charm(s, 'wholeshelf') && s.fighting) smash(s, e, 2.8, 1.5, 'shelf'); };
  f.t += dt;
  if (!s.enemies.includes(e) || f.t > 0.75) { stop(); return; }
  f.v *= Math.exp(-1.1 * dt); e.x += f.dx * f.v * dt; e.z += f.dz * f.v * dt; e._kx = e._kz = 0; e.stun = Math.max(e.stun, 0.4);
  for (const q of touching(s, e.x, e.z, e.radius)) { goOff(s, q, 1.2); if (!s.fighting) return; }
  const a = s.layout.arenas[s.arena], wall = dist(e, a) > a.radius - e.radius - 0.05;
  if (wall) { clampArena(s, e, e.radius); smash(s, e, 1.6, 1.1, 'edge'); if (s.fighting) stop(); return; }
  for (const o of awake(s)) if (!f.met.has(o.uid) && !o._pull && dist(o, e) < o.radius + e.radius + 0.25) {
    f.met.add(o.uid); smash(s, e, 1.7, 1.35 * (1 + 0.35 * L), 'foe'); if (!s.fighting) return;
    if (!o._def.boss) knock(o, e.x - f.dx, e.z - f.dz, 9);
    f.v *= 0.72;
    if (o._def.boss || o._def.heavy) { stop(); return; }
  }
}
function smash(s, at, r, share, kind) {
  const w = r * (1 + 0.2 * charm(s, 'swat')), list = around(s, at.x, at.z, w);
  emit(s, 'smash', { x: at.x, z: at.z, radius: w, count: list.length, kind });
  blow(s, list.map((e) => [e, e === at ? 0.8 : 1]), { x: at.x, z: at.z, damage: strength(s) * share, stun: 0.7, soft: list.length < 3, stagger: 0.1 });
}

export function update(s, input, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player;
  tickProps(s, dt);
  K.max = T.marks + charm(s, 'wideeyes'); K.cd = Math.max(0, K.cd - dt); K.bat = Math.max(0, K.bat - dt); K.hot = Math.max(0, K.hot - dt);
  if (!s.fighting) { if (K.low || K.leap) reset(s); K.breath = 1; return; }
  for (const f of [...K.flung]) { flying(s, f, dt); if (!s.fighting) return; }
  if (K.leap) { leaping(s, dt); return; }
  if (input.pull) s._pullBuf = 0.25;
  if (s._pullBuf > 0) { s._pullBuf -= dt; if (K.bat <= 0) { s._pullBuf = 0; if (K.low) { K.low = false; K.slow = K.world = 1; K.marks = []; } bat(s, input); if (!s.fighting) return; } }
  K.marks = K.marks.filter((id) => find(s, id));
  if (input.throw && !p.zipping && !p.dashing && (K.low || (K.cd <= 0 && K.breath > 0.2)) && K.breath > 0) crouch(s, input, dt);
  else if (K.low) pounce(s);
  if (!K.low) K.breath = Math.min(1, K.breath + dt * T.calm);
}
