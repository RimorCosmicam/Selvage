// The Night Light: a beam that burns hotter the longer it rests on something, and a shutter that saves up a flash.
import { NEEDLES } from '../defs.js';
import { charm, dist, emit, turn } from '../util.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, might, propMight, react } from './common.js';

const TICK = 0.2, SHUT = 1.4, OPEN = 3.2; // seconds between burns, to a full flash, and until the shutter springs open
export const create = () => ({ on: false, oil: 1, dim: false, shut: null, flashR: 0, rays: [], hot: 0, free: 0, cd: 0, slow: 1, _a: 0, _tick: 0, _off: 0, _t: 0 });
export function reset(s) { Object.assign(s.kit, { on: false, oil: 1, dim: false, shut: null, flashR: 0, rays: [], hot: 0, free: 0, cd: 0, slow: 1, _tick: 0, _off: 0, _t: 0 }); }
const dark = (s) => s.rule.id === 'dark' && s.rule.active;

// How wide a ray is at each end, and whether it crosses something.
export const ray = (x, z, a, len, w, w2, share) => ({ x, z, x2: x + Math.sin(a) * len, z2: z + Math.cos(a) * len, w, w2, share, _a: a, _len: len });
export function crosses(q, o, r) {
  const ux = Math.sin(q._a), uz = Math.cos(q._a), u = (o.x - q.x) * ux + (o.z - q.z) * uz;
  return u > -r && u < q._len + r && Math.abs((o.x - q.x) * uz - (o.z - q.z) * ux) < r + q.w + (q.w2 - q.w) * Math.max(0, Math.min(1, u / q._len));
}

// Glass splits whatever light goes through it: two more beams leave on the far side of each prism. The Hand Mirror uses this too.
export function split(s, first) {
  const out = [];
  for (const c of s.props) if (c.kind === 'prism' && c._arena === s.arena && out.length < 5 && crosses(first, c, c.radius * 0.7)) {
    c.lit = 1;
    if (!(c._quiet > s.time)) emit(s, 'prism', { x: c.x, z: c.z });
    c._quiet = s.time + 0.5;
    for (const o of [0.55, -0.55]) out.push(ray(c.x, c.z, first._a + o, 7, 0.2, 0.65, 0.8 * (1 + 0.4 * charm(s, 'prisms')) * propMight(s)));
  }
  return out;
}

function aim(s, T, dt) {
  const K = s.kit, p = s.player, want = Math.atan2(p.aimX, p.aimZ);
  K._a = K.on ? turn(K._a, want, T.turn * dt) : want;
  const long = T.range * (1 + 0.25 * charm(s, 'tall')) * (dark(s) ? 1.5 : 1), wide = 1 + 0.2 * charm(s, 'tall');
  const first = ray(p.x + Math.sin(K._a) * 0.7, p.z + Math.cos(K._a) * 0.7, K._a, long, T.width * 0.4 * wide, T.width * wide, 1);
  K.rays = [first, ...split(s, first)];
}

function scorch(s, e, T) {
  const wide = charm(s, 'bonfire') ? 2 : 1, r = 2.3 * wide, near = around(s, e.x, e.z, r);
  e.heat = 0.4;
  emit(s, 'scorch', { x: e.x, z: e.z, radius: r, uid: e.uid });
  if (wide > 1) for (const o of near) if (o !== e) o.heat = Math.max(o.heat || 0, 0.6);
  blow(s, near.map((o) => [o, o === e ? 1 : 0.6]), { x: e.x, z: e.z, damage: T.damage * 5 * might(s, 'wick'), stun: 0.5, push: 2, soft: true, stagger: 0.06 });
}

function burn(s, T, dt) {
  const K = s.kit, hits = [];
  K.hot = 0;
  for (const e of awake(s)) {
    let share = 0;
    for (const q of K.rays) if (crosses(q, e, e.radius * 0.8)) share = Math.max(share, q.share);
    if (!share) continue;
    e._lit = s.time;
    if (!K.dim) e.heat = Math.min(1, (e.heat || 0) + (dt / T.time) * (1 + 0.3 * charm(s, 'tinder')) * (dark(s) ? 1.5 : 1) * (e._def.boss ? 0.8 : 1));
    if (!e._def.boss) { e._stuck = Math.max(e._stuck || 0, charm(s, 'dusk') ? 0.15 : 0); if (charm(s, 'dusk') > 1 && e.heat > (charm(s, 'dusk') > 2 ? 0.3 : 0.6)) e.stun = Math.max(e.stun, 0.1); }
    K.hot = Math.max(K.hot, e.heat || 0);
    hits.push([e, share * (0.45 + 1.9 * (e.heat || 0)) * (K.dim ? 0.4 : 1)]);
  }
  K._tick -= dt;
  if (K._tick <= 0) {
    K._tick = TICK;
    if (hits.length) blow(s, hits, { x: hits[0][0].x, z: hits[0][0].z, damage: T.damage * might(s, 'wick') * (hits.length > 1 ? 1 + 0.25 * charm(s, 'layers') : 1), soft: true, gentle: true, stagger: 0.012 });
  }
  if (s.fighting) for (const [e] of hits) if (e.heat >= 1 && e.hp > 0 && s.enemies.includes(e)) scorch(s, e, T);
}

function flash(s) {
  const K = s.kit, p = s.player, c = Math.min(1, K._t / SHUT), r = 3 + 4.5 * c, list = around(s, p.x, p.z, r);
  Object.assign(K, { shut: null, flashR: 0, cd: 0.7, _t: 0 });
  if (c >= 1 && charm(s, 'afterglow')) K.free = 3;
  emit(s, 'flash', { x: p.x, z: p.z, radius: r, charge: c, count: list.length });
  const hits = list.map((e) => [e, 1 + 1.4 * (e.heat || 0)]);
  for (const e of list) e.heat = 0;
  blow(s, hits, { x: p.x, z: p.z, damage: (5 + 34 * c * c) * might(s, 'wick'), stun: 0.3 + 1.5 * c, push: 3 + 5 * c, anchored: c >= 1, soft: c < 0.6, stagger: 0.04 + 0.12 * c });
}

export function update(s, input, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player;
  K.cd = Math.max(0, K.cd - dt); K.free = Math.max(0, K.free - dt); K.slow = 1;
  for (const c of s.props) if (c.lit > 0) c.lit = Math.max(0, c.lit - dt * 4);
  for (const e of s.enemies) if (e.heat > 0 && s.time - (e._lit ?? -9) > 0.35) e.heat = Math.max(0, e.heat - 0.4 * dt);
  if (!s.fighting) { Object.assign(K, { on: false, dim: false, shut: null, flashR: 0, rays: [], hot: 0, _t: 0 }); K.oil = Math.min(1, K.oil + dt); return; }
  if (dark(s)) react(s, 'dark');
  if (input.pull) s._pullBuf = 0.3;
  if (K.shut === null && s._pullBuf > 0) { s._pullBuf -= dt; if (K.cd <= 0) { s._pullBuf = 0; K.shut = 0; K._t = 0; emit(s, 'shut', { x: p.x, z: p.z }); } }
  if (K.shut !== null) {
    // Shut: the oil runs back, and nothing can quite find the doll.
    K._t += dt; K.shut = Math.min(1, K._t / SHUT); K.on = false; K.rays = []; K.hot = 0;
    K.flashR = 3 + 4.5 * K.shut; K.oil = Math.min(1, K.oil + 0.7 * dt); K.dim = false;
    for (const e of awake(s)) if (!e._def.boss) { e._stuck = Math.max(e._stuck || 0, 0.15); if (charm(s, 'eclipse') && !e._pull) { const d = dist(e, p); if (d > 1.8 && d < 9) { e.x += ((p.x - e.x) / d) * 4 * dt; e.z += ((p.z - e.z) / d) * 4 * dt; clampArena(s, e, e.radius); } } }
    if ((!input.hold && K._t > 0.25) || K._t >= OPEN) flash(s);
    return;
  }
  const on = !!input.throw && !p.zipping;
  if (on) {
    aim(s, T, dt);
    if (!K.on) emit(s, 'beam', { x: p.x, z: p.z });
    K.on = true; K._off = 0; K.slow = 0.8;
    if (K.free <= 0) K.oil = Math.max(0, K.oil - (dt * T.thirst) / (1 + 0.35 * charm(s, 'oilcan')));
    if (K.oil <= 0 && !K.dim) { K.dim = true; emit(s, 'dry', { x: p.x, z: p.z }); }
    p.facing = K._a; s._throwFace = 0;
    burn(s, T, dt);
  } else {
    K.on = false; K.rays = []; K.hot = 0; K._off += dt;
    if (K._off > 0.35) { K.oil = Math.min(1, K.oil + 0.34 * dt); }
    if (K.oil > 0.2) K.dim = false;
  }
}
