// The Warrior: a spear that stays where it lands, and a spirit jaguar that leaps to it. Everything on the line between is clawed.
// Thrown again straight after landing, the next leap is stronger, up to five in a row. Pressed again while it stands, the spear flies back.
import { NEEDLES } from '../defs.js';
import { TAU, charm, clamp, dist, emit, segDist } from '../util.js';
import { heal } from '../combat.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, might } from './common.js';
import { fullProps, goOff, standing, tickProps } from './pets.js';

export const CHAIN = 5;
const SWIPE = 1.1, LEAP = 40;
export const create = () => ({ spear: null, leap: null, echo: null, chain: 0, window: 0, windowMax: 1, cd: 0, swipe: 0, slow: 1, wanted: 0, meal: 0, _was: false });
export function reset(s) { Object.assign(s.kit, { spear: null, leap: null, echo: null, chain: 0, window: 0, cd: 0, swipe: 0, wanted: 0 }); s.player.zipping = false; fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'edge');
export const wideOf = (s) => NEEDLES[s.needleId].wide * (1 + 0.2 * charm(s, 'longarm'));
export const landOf = (s) => 2.1 * (1 + 0.25 * charm(s, 'pounce'));
// Props a line runs over go off.
function brush(s, x1, z1, x2, z2, r, share) {
  for (const q of standing(s)) if (segDist(q.x, q.z, x1, z1, x2, z2) < q.radius + r) { goOff(s, q, share); if (!s.fighting) return false; }
  return true;
}

function hurl(s, input) {
  const K = s.kit, p = s.player, T = NEEDLES[s.needleId], far = clamp(input.ad || 99, 3, T.reach * (1 + 0.2 * charm(s, 'longarm')));
  if (K.window > 0 && K.chain < CHAIN) K.chain++; else if (K.window <= 0) K.chain = 0;
  K.window = 0;
  K.spear = { state: 'fly', x: p.x + p.aimX * 0.6, z: p.z + p.aimZ * 0.6, dx: p.aimX, dz: p.aimZ, gone: 0.6, far, met: new Set(), t: 0 };
  p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.22;
  emit(s, 'hurl', { x: p.x, z: p.z, dx: p.aimX, dz: p.aimZ, chain: K.chain });
}
function through(s, q, ox, oz, share) {
  const list = awake(s).filter((e) => !q.met.has(e.uid) && segDist(e.x, e.z, ox, oz, q.x, q.z) < e.radius + wideOf(s));
  if (!list.length) return;
  for (const e of list) q.met.add(e.uid);
  blow(s, list.map((e) => [e, 1]), { x: ox, z: oz, damage: strength(s) * share, stun: 0.25, push: 2.5, soft: true, stagger: 0.04 });
}
function plant(s, q) {
  Object.assign(q, { state: 'stand', t: 0 }); clampArena(s, q, 0.6);
  emit(s, 'planted', { x: q.x, z: q.z });
  if (charm(s, 'thornring')) { emit(s, 'thornring', { x: q.x, z: q.z, radius: 2.9 }); blow(s, around(s, q.x, q.z, 2.9).map((e) => [e, 1]), { x: q.x, z: q.z, damage: strength(s) * 0.9, stun: 0.5, soft: true }); }
}

function jump(s) {
  const K = s.kit, p = s.player, q = K.spear, d = dist(q, p) || 0.01;
  K.wanted = 0;
  K.leap = { fx: p.x, fz: p.z, tx: q.x, tz: q.z, d, t: 0, met: new Set(), hard: strength(s) * NEEDLES[s.needleId].leap * (0.4 + 0.085 * Math.min(d, 11)) * (1 + 0.17 * K.chain) };
  p.dashing = false; p.zipping = true; s._zip = { x: p.x, z: p.z, t: 0.05 }; p.facing = Math.atan2(q.x - p.x, q.z - p.z);
  emit(s, 'jaguar', { x: p.x, z: p.z, x2: q.x, z2: q.z, chain: K.chain, wild: !!charm(s, 'wildhunt') });
}
function rake(s, L, ox, oz, x, z, share, wide) {
  const list = awake(s).filter((e) => !L.met.has(e.uid) && segDist(e.x, e.z, ox, oz, x, z) < e.radius + wide);
  if (!list.length) return;
  for (const e of list) L.met.add(e.uid);
  blow(s, list.map((e) => [e, 1]), { x: ox, z: oz, damage: L.hard * share, stun: 0.6, push: 3, count: L.met.size, stagger: 0.12 });
}
function leaping(s, dt) {
  const K = s.kit, p = s.player, L = K.leap, ox = p.x, oz = p.z;
  L.t = Math.min(1, L.t + (LEAP * dt) / Math.max(4, L.d));
  p.zipping = true; s._zip = { x: p.x, z: p.z, t: 0.05 }; p.invuln = Math.max(p.invuln, 0.3);
  p.x = L.fx + (L.tx - L.fx) * L.t; p.z = L.fz + (L.tz - L.fz) * L.t;
  rake(s, L, ox, oz, p.x, p.z, 1, charm(s, 'wildhunt') ? 2.7 : 1.35);
  if (!s.fighting || !brush(s, ox, oz, p.x, p.z, 1, 1)) return;
  if (L.t < 1) return;
  // Down beside the spear, with everything it has.
  const r = landOf(s), list = around(s, p.x, p.z, r); for (const e of list) L.met.add(e.uid);
  K.leap = null; K.spear = null; p.zipping = false; K.cd = 0.05; p.invuln = Math.max(p.invuln, 0.35);
  K.windowMax = K.window = 0.95 * (1 + 0.4 * charm(s, 'neverland')) * (s.assist ? 1.15 : 1);
  emit(s, 'jaguarLand', { x: p.x, z: p.z, radius: r, count: L.met.size, chain: K.chain });
  if (L.met.size >= 5 && charm(s, 'warcry') && K.meal <= 0 && p.hp < p.maxHp) { K.meal = 12; heal(s, 1); emit(s, 'pickup', { kind: 'heart', x: p.x, z: p.z }); }
  blow(s, list.map((e) => [e, 1]), { x: p.x, z: p.z, damage: L.hard * 0.8 * (1 + 0.25 * charm(s, 'pounce')), stun: 0.7, push: 4, count: L.met.size, stagger: 0.1 });
  if (charm(s, 'secondcat')) K.echo = { ...L, t: 0, wait: 0.28, met: new Set(), hard: L.hard * 0.6 };
}

export function update(s, input, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player;
  tickProps(s, dt);
  K.cd = Math.max(0, K.cd - dt); K.swipe = Math.max(0, K.swipe - dt); K.meal = Math.max(0, K.meal - dt); K.wanted = Math.max(0, K.wanted - dt);
  const down = !!input.throw, pressed = down && !K._was; K._was = down;
  if (!s.fighting) { if (K.spear || K.leap || K.chain) reset(s); return; }
  if (K.leap) { leaping(s, dt); return; }
  if (K.window > 0 && (K.window -= dt) <= 0) K.chain = 0;
  if (K.echo && (K.echo.wait -= dt) <= 0) {
    const E = K.echo; K.echo = null; emit(s, 'jaguar', { x: E.fx, z: E.fz, x2: E.tx, z2: E.tz, chain: 0, ghost: true });
    rake(s, E, E.fx, E.fz, E.tx, E.tz, 1, 1.5); if (!s.fighting) return;
  }
  const q = K.spear;
  if (q?.state === 'fly') {
    const ox = q.x, oz = q.z, go = Math.min(T.speed * dt, q.far - q.gone);
    q.x += q.dx * go; q.z += q.dz * go; q.gone += go;
    through(s, q, ox, oz, 1); if (!s.fighting || !brush(s, ox, oz, q.x, q.z, 0.3, 0.8)) return;
    const a = s.layout.arenas[s.arena];
    if (q.gone >= q.far - 0.01 || dist(q, a) > a.radius - 0.6) { plant(s, q); if (!s.fighting) return; }
  } else if (q?.state === 'stand') {
    q.t += dt;
    const L = charm(s, 'barbs');
    if (L) { q._tick = (q._tick ?? 0) - dt; const near = around(s, q.x, q.z, 1.9); for (const e of near) if (!e._def.boss) e._stuck = 0.2; if (q._tick <= 0 && near.length) { q._tick = 0.5; blow(s, near.map((e) => [e, 1]), { x: q.x, z: q.z, damage: strength(s) * 0.3 * L, soft: true, gentle: true, stagger: 0.02 }); if (!s.fighting) return; } }
    // Called back to the hand, through whoever is in between.
    if (pressed || (down && q.t > 0.55)) { q.state = 'back'; q.met = new Set(); q.t = 0; emit(s, 'spearBack', { x: q.x, z: q.z }); }
  } else if (q?.state === 'back') {
    const ox = q.x, oz = q.z, d = dist(q, p) || 1, go = Math.min(d, T.speed * 1.1 * dt);
    q.dx = (p.x - q.x) / d; q.dz = (p.z - q.z) / d; q.x += q.dx * go; q.z += q.dz * go;
    through(s, q, ox, oz, 0.55); if (!s.fighting) return;
    if (dist(q, p) < 0.9) { K.spear = null; K.cd = T.cd; K.chain = 0; }
  }
  if (input.pull) s._pullBuf = 0.3;
  if (s._pullBuf > 0) {
    s._pullBuf -= dt;
    if (K.spear) { if (K.spear.state !== 'back') { K.wanted = 0.6; s._pullBuf = 0; } } else if (K.swipe <= 0) {
      s._pullBuf = 0; K.swipe = SWIPE; const list = around(s, p.x, p.z, 2.5);
      emit(s, 'catSwipe', { x: p.x, z: p.z, radius: 2.5, count: list.length });
      blow(s, list.map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.8, stun: 0.3, push: 6, soft: true }); if (!s.fighting) return;
    }
  }
  if (K.wanted > 0 && K.spear?.state === 'stand' && !p.zipping) { jump(s); return; }
  if (down && !K.spear && K.cd <= 0 && !p.zipping) hurl(s, input);
}
