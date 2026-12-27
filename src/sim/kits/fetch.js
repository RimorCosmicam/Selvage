// The Dog: a ball that jumps from one enemy to the next, then comes down somewhere on the floor. Be there, and it is caught:
// every catch in a row makes the next throw bigger. The other button barks, and a ball in the air is sent off again.
import { NEEDLES } from '../defs.js';
import { TAU, charm, clamp, dist, emit, rand } from '../util.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, might } from './common.js';
import { fullProps, goOff, tickProps, touching } from './pets.js';

export const MOST = 5; // catches in a row that still make it bigger
const BARK = 3.6, LIE = 2.4, NEAR = 1.55;
export const create = () => ({ ball: null, streak: 0, cd: 0, cdMax: 0.3, bark: 0, barkMax: BARK, slow: 1, spare: [] });
export function reset(s) { Object.assign(s.kit, { ball: null, streak: 0, cd: 0, bark: 0, spare: [] }); fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'teeth');
const grown = (s) => 1 + 0.36 * s.kit.streak;
const jumps = (s) => NEEDLES[s.needleId].jumps + charm(s, 'bouncy') + Math.floor(s.kit.streak / 2);
const reachOf = (s) => NEAR * (1 + 0.3 * charm(s, 'quickpaws')) + (s.assist ? 0.15 : 0);

// The next one to jump to: near, and not the one it has just left while there are others.
function next(s, b) {
  const list = awake(s).filter((e) => dist(e, b) < 9);
  const cost = (e) => dist(e, b) + (e.uid === b.last ? 40 : 0) + (b.met[e.uid] || 0) * 5;
  return list.sort((a, c) => cost(a) - cost(c))[0] ?? null;
}

function fly(s, b, full) {
  Object.assign(b, { state: 'out', left: full, last: 0, met: {}, t: 0 });
}
function toss(s) {
  const K = s.kit, p = s.player, T = NEEDLES[s.needleId];
  const b = { x: p.x + p.aimX * 0.6, z: p.z + p.aimZ * 0.6, y: 0.8, dx: p.aimX, dz: p.aimZ, size: T.size * (1 + 0.1 * K.streak), power: grown(s), spin: 0, gone: 0, extra: false };
  fly(s, b, jumps(s)); K.ball = b;
  K.cd = K.cdMax;
  p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.25;
  emit(s, 'toss', { x: p.x, z: p.z, dx: p.aimX, dz: p.aimZ, streak: K.streak });
  if (charm(s, 'twoballs')) for (const o of [-0.45]) {
    const c = Math.cos(o), n = Math.sin(o), e = { ...b, dx: b.dx * c - b.dz * n, dz: b.dx * n + b.dz * c, power: b.power * 0.6, extra: true };
    fly(s, e, Math.max(2, b.left - 1)); K.spare.push(e);
  }
}

function strike(s, b, e) {
  const wide = 0.9 * b.size * (1 + 0.45 * charm(s, 'soaked')) * (charm(s, 'meteor') ? 1.6 : 1), hits = [[e, 1]];
  for (const q of around(s, e.x, e.z, wide)) if (q !== e) hits.push([q, charm(s, 'meteor') ? 0.9 : 0.5]);
  b.met[e.uid] = (b.met[e.uid] || 0) + 1; b.last = e.uid; b.left--; b.gone = 0;
  emit(s, 'bonk', { x: e.x, z: e.z, power: b.power, count: hits.length, radius: wide });
  blow(s, hits, { x: e.x - b.dx, z: e.z - b.dz, damage: strength(s) * b.power * (e._def.boss ? 0.95 : 1), stun: 0.45, push: 3.5, soft: b.power < 2, stagger: 0.07 });
}

// Up in the air, and down where the shadow is.
function lob(s, b) {
  const p = s.player, a = s.layout.arenas[s.arena], g = Math.atan2(p.x - b.x, p.z - b.z) + (rand(s) - 0.5) * 2.6, far = 2.4 + rand(s) * 2;
  const to = { x: p.x + Math.sin(g) * far, z: p.z + Math.cos(g) * far };
  if (dist(to, a) > a.radius - 1.4) { to.x = p.x + (a.x - p.x) * 0.45; to.z = p.z + (a.z - p.z) * 0.45; }
  clampArena(s, to, 1.2);
  Object.assign(b, { state: 'up', t: 0, _in: NEEDLES[s.needleId].hang, fx: b.x, fz: b.z, tx: to.x, tz: to.z });
  emit(s, 'lob', { x: to.x, z: to.z, time: b._in });
}

function out(s, b, dt) {
  const T = NEEDLES[s.needleId], v = T.speed * (1 + 0.05 * s.kit.streak), to = b.left > 0 ? (b.last || b.gone > 1.2 ? next(s, b) : null) : null;
  if (to) { const x = to.x - b.x, z = to.z - b.z, l = Math.hypot(x, z) || 1; b.dx = x / l; b.dz = z / l; }
  b.x += b.dx * v * dt; b.z += b.dz * v * dt; b.y += (0.9 + (to?.y ?? 0) * 0.6 - b.y) * Math.min(1, dt * 8); b.spin += v * dt; b.gone += v * dt;
  for (const q of touching(s, b.x, b.z, b.size * 0.4)) { goOff(s, q, b.power); if (!s.fighting) return; b.power *= 1.25; b.left++; }
  const hit = awake(s).find((e) => dist(e, b) < e.radius + 0.35 * b.size + 0.15 && (e.uid !== b.last || b.gone > 1.5));
  if (hit) {
    strike(s, b, hit);
    if (!s.fighting) return;
    // Alone with one enemy it springs back a little first, and comes again.
    const x = b.x - hit.x, z = b.z - hit.z, l = Math.hypot(x, z) || 1; b.dx = x / l; b.dz = z / l;
  }
  const a = s.layout.arenas[s.arena], wall = dist(b, a) > a.radius - 0.4;
  if (wall) { clampArena(s, b, 0.5); if (!next(s, b)) b.left = 0; else if (!b.last) b.last = -1; }
  if (b.last && b.left > 0 && !awake(s).some((e) => dist(e, b) < 9)) b.left = 0;
  if (b.left <= 0 || (!b.last && b.gone > T.far)) { if (b.extra) b.state = 'gone'; else lob(s, b); }
}

function caught(s, b) {
  const K = s.kit, p = s.player;
  K.ball = null; K.streak = Math.min(MOST, K.streak + 1); K.cd = 0.12;
  emit(s, 'catch', { x: p.x, z: p.z, streak: K.streak });
  p.invuln = Math.max(p.invuln, 0.35);
  if (charm(s, 'gooddog') && K.streak >= 3) {
    emit(s, 'gooddog', { x: p.x, z: p.z, radius: 3.6 });
    blow(s, around(s, p.x, p.z, 3.6).map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 1.1, stun: 0.5, push: 6, soft: true });
  }
}

function bark(s) {
  const K = s.kit, p = s.player, L = charm(s, 'bigbark'), r = 4.1 * (1 + 0.2 * L), list = around(s, p.x, p.z, r);
  K.barkMax = BARK * (1 - 0.12 * charm(s, 'quickpaws')); K.bark = K.barkMax;
  emit(s, 'bark', { x: p.x, z: p.z, radius: r, count: list.length });
  blow(s, list.map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 1.45 * (1 + 0.3 * L), stun: 0.8, push: 9, soft: list.length < 3, stagger: 0.09 });
  if (!s.fighting) return;
  // Toys close by squeak back.
  const all = charm(s, 'wholestreet');
  for (const q of s.props) if (q.kind === 'squeaky' && q._arena === s.arena && (all || (!(q.empty > 0) && dist(q, p) < 3))) { goOff(s, q); if (!s.fighting) return; }
  const b = K.ball;
  if (!b) return;
  // Called to: off it goes again, as hard as at first.
  b.power = Math.max(b.power, grown(s)) * 1.15; if (b.state !== 'out') { const e = next(s, { ...b, last: 0, met: {} }); if (e) { const l = dist(e, b) || 1; b.dx = (e.x - b.x) / l; b.dz = (e.z - b.z) / l; } }
  fly(s, b, jumps(s)); b.last = -1; b.gone = 0;
  emit(s, 'again', { x: b.x, z: b.z });
}

export function update(s, input, dt) {
  const K = s.kit, p = s.player;
  tickProps(s, dt);
  K.cd = Math.max(0, K.cd - dt); K.bark = Math.max(0, K.bark - dt);
  if (!s.fighting) { K.ball = null; K.spare = []; K.streak = 0; return; }
  if (input.pull) s._pullBuf = 0.25;
  if (s._pullBuf > 0) { s._pullBuf -= dt; if (K.bark <= 0) { s._pullBuf = 0; bark(s); if (!s.fighting) return; } }
  if (input.throw && !K.ball && K.cd <= 0 && !p.zipping) toss(s);
  for (const e of [...K.spare]) { if (e.state === 'out') out(s, e, dt); if (!s.fighting) return; if (e.state !== 'out') K.spare.splice(K.spare.indexOf(e), 1); }
  const b = K.ball;
  if (!b) return;
  if (b.state === 'out') out(s, b, dt);
  else if (b.state === 'up') {
    b.t = Math.min(1, b.t + dt / b._in);
    b.x = b.fx + (b.tx - b.fx) * b.t; b.z = b.fz + (b.tz - b.fz) * b.t; b.y = 0.9 + Math.sin(b.t * Math.PI) * 4.6; b.spin += dt * 9;
    const d = dist(p, { x: b.tx, z: b.tz });
    if (b.t > 0.72 && d < reachOf(s) && b.y < 3.4) caught(s, b);
    else if (b.t >= 1) { b.state = 'down'; b.t = 0; b.y = 0.35; K.streak = 0; emit(s, 'missed', { x: b.x, z: b.z }); }
  } else if (b.state === 'down') {
    // Missed: it lies there until it is fetched, or rolls home by itself.
    b.t += dt;
    if (b.t > LIE) { const l = dist(p, b) || 1; b.x += ((p.x - b.x) / l) * 11 * dt; b.z += ((p.z - b.z) / l) * 11 * dt; b.spin += dt * 11; }
    if (dist(p, b) < 1.1) { K.ball = null; K.cd = 0.15; emit(s, 'pickBall', { x: p.x, z: p.z }); }
  }
}
export const landing = (K) => (K?.ball?.state === 'up' ? { x: K.ball.tx, z: K.ball.tz, k: K.ball.t } : null);
