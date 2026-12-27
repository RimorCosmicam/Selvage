// The Cut Marionette: her strings go round other things now. She whirls one about, lets it go, or makes it fight for her.
import { NEEDLES } from '../defs.js';
import { charm, clamp, dist, emit, segDist, turn, uid } from '../util.js';
import { hurt, knock } from '../combat.js';
import { clampArena } from '../layout.js';
import { field } from '../rules.js';
import { around, awake, blow, interrupt, might, nearest, power, propMight } from './common.js';

const REST = 3.2, TIME = 7;
const WIND = 1.1, SLIP = 4; // seconds to reach full speed, and until the strings slip
export const create = () => ({ held: null, fly: null, puppets: [], max: 1, cd: 0, cdMax: REST, hook: 0, _wait: 0 });
export function reset(s) {
  for (const e of s.enemies) if (e.held || e.puppet) { e._pull = null; e.held = false; e.puppet = 0; }
  Object.assign(s.kit, { held: null, fly: null, puppets: [], cd: 0, hook: 0, _wait: 0 });
}
const find = (s, id) => s.enemies.find((e) => e.uid === id);
const light = (e) => !e._def.boss && !e._def.heavy && !e._pull;
const weight = (s, kind) => (kind === 'bag' ? 1.9 * (1 + 0.25 * charm(s, 'bags')) * propMight(s) : kind === 'foe' ? 1.45 : 1);

function hook(s, input) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player, reach = T.far + 2.2 + 1.2 * charm(s, 'longstrings');
  const at = input.ad > 0 ? { x: p.x + p.aimX * Math.min(reach, input.ad), z: p.z + p.aimZ * Math.min(reach, input.ad) } : p;
  const list = [...awake(s).filter(light), ...s.props.filter((q) => q.kind === 'bag' && q._arena === s.arena)].filter((q) => dist(q, p) < reach);
  const near = list.reduce((b, q) => { const d = dist(q, at) - (q.kind ? 0.8 : 0); return d < (b?.d ?? (input.ad > 0 ? 4 : 99)) ? { q, d } : b; }, null)?.q;
  const o = near ?? { x: p.x + p.aimX, z: p.z + p.aimZ };
  K.held = { kind: !near ? 'bar' : near.kind ? 'bag' : 'foe', uid: near?.uid ?? 0, x: o.x, z: o.z, y: 0.8, r: Math.max(0.8, dist(o, p)), a: Math.atan2(o.x - p.x, o.z - p.z), power: 0, _t: 0, _foe: near && !near.kind ? near : null };
  K.hook = 1;
  if (near?.kind) { s.props.splice(s.props.indexOf(near), 1); s._bagT.push(7); }
  else if (near) { interrupt(s, near); near._pull = { held: true }; near.held = true; }
  emit(s, 'hook', { x: o.x, z: o.z, kind: K.held.kind, uid: K.held.uid });
}

function release(foe) { foe._pull = null; foe.held = false; }

function whirl(s, input, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player, h = K.held, wide = 1 + 0.18 * charm(s, 'longstrings');
  if (h._foe && !s.enemies.includes(h._foe)) { h._foe = null; h.kind = 'bar'; h.uid = 0; }
  const want = clamp(input.ad || T.far * 0.75, T.near, T.far * wide);
  h.r += (want - h.r) * Math.min(1, dt * 7);
  // It gathers speed. Letting go at full speed is the blow; the whirling itself only keeps things off her.
  h._t += dt;
  const was = h.power;
  h.power = Math.min(1, h.power + (dt / WIND) * (1 + 0.18 * charm(s, 'wrists')));
  if (was < 1 && h.power >= 1) emit(s, 'fullSwing', { x: h.x, z: h.z });
  h.a += ((0.65 + 0.5 * h.power) * (T.turn * (1 + 0.18 * charm(s, 'wrists'))) / Math.max(h.r, 1.6)) * dt;
  h.x = p.x + Math.sin(h.a) * h.r; h.z = p.z + Math.cos(h.a) * h.r; h.y = 0.9;
  const out = { x: h.x, z: h.z }; clampArena(s, out, 0.5); h.x = out.x; h.z = out.z;
  if (h._foe) { h._foe.x = h.x; h._foe.z = h.z; h._foe.y = 0.7; clampArena(s, h._foe, h._foe.radius); }
  const string = charm(s, 'tangle'), size = 0.85, hits = [];
  for (const e of awake(s)) {
    if (e === h._foe || e.puppet || (e._whip ?? 0) > s.time) continue;
    const on = Math.hypot(e.x - h.x, e.z - h.z) < size + e.radius, cut = !on && string && segDist(e.x, e.z, p.x, p.z, h.x, h.z) < e.radius + 0.2;
    if (!on && !cut) continue;
    e._whip = s.time + 0.32;
    hits.push([e, on ? 1 : 0.4]);
    if (on) knock(e, p.x, p.z, 5);
  }
  if (!hits.length) return;
  const damage = T.damage * (0.3 + 0.35 * h.power) * weight(s, h.kind) * might(s, 'flail');
  emit(s, 'whip', { x: h.x, z: h.z, count: hits.length });
  // What is held is part of the blow.
  if (h._foe) hits.push([h._foe, 0.45]);
  blow(s, hits, { x: h.x, z: h.z, damage, soft: true, stun: 0.3, stagger: 0.035 });
}

function letGo(s, input) {
  const K = s.kit, p = s.player, h = K.held;
  K.held = null; K._wait = 0.35;
  const far = clamp(input.ad || 7, 2.5, 11), to = { x: p.x + p.aimX * far, z: p.z + p.aimZ * far };
  if (!input.ad) { const e = awake(s).filter((q) => q !== h._foe).sort((a, b) => dist(a, p) - dist(b, p))[0]; if (e) { to.x = e.x; to.z = e.z; } }
  clampArena(s, to, 0.7);
  const dx = to.x - h.x, dz = to.z - h.z, d = Math.hypot(dx, dz) || 1;
  K.fly = { power: h.power, kind: h.kind, uid: h.uid, x: h.x, z: h.z, y: h.y, vx: (dx / d) * 27, vz: (dz / d) * 27, facing: Math.atan2(dx, dz), _left: d, _foe: h._foe };
  emit(s, 'letgo', { x: h.x, z: h.z, dx: dx / d, dz: dz / d, kind: h.kind });
}

function crash(s, x, z, kind, foe, power = 0.6) {
  const T = NEEDLES[s.needleId], L = charm(s, 'crash'), big = charm(s, 'finale'), r = (kind === 'bar' ? 1.9 : 2.6) * (1 + 0.25 * L) * (big ? 1.5 : 1);
  const list = around(s, x, z, r).filter((e) => !e.puppet);
  emit(s, 'crash', { x, z, radius: r, kind, count: list.length });
  blow(s, list.map((e) => [e, e === foe ? 1.3 : 1]), { x, z, damage: T.damage * (0.25 + 3.3 * power * power) * weight(s, kind) * (1 + 0.25 * L) * might(s, 'flail') * Math.max(1, list.length) ** 0.25, stun: (big ? 1.6 : kind === 'bar' ? 0.4 : 0.9) * (0.3 + 0.7 * power), push: 4, anchored: kind === 'bag', soft: kind === 'bar', stagger: 0.09 });
}

function soar(s, dt) {
  const K = s.kit, f = K.fly, go = Math.min(f._left, 27 * dt), k = go / 27;
  f.x += f.vx * k; f.z += f.vz * k; f._left -= go; f.y = Math.max(0.3, f.y - dt * 0.8);
  if (f._foe && !s.enemies.includes(f._foe)) f._foe = null;
  if (f._foe) { f._foe.x = f.x; f._foe.z = f.z; f._foe.y = f.y; clampArena(s, f._foe, f._foe.radius); }
  const hit = awake(s).some((e) => e !== f._foe && !e.puppet && Math.hypot(e.x - f.x, e.z - f.z) < e.radius + 0.6);
  if (f._left > 0 && !hit) return;
  K.fly = null;
  if (f._foe) release(f._foe);
  crash(s, f.x, f.z, f.kind, f._foe, f.power);
}

// ---- making one fight for her
function takeOver(s, input) {
  const K = s.kit, p = s.player, at = input.ad > 0 ? { x: p.x + p.aimX * Math.min(12, input.ad), z: p.z + p.aimZ * Math.min(12, input.ad) } : p;
  const list = awake(s).filter((e) => !e._pull && dist(e, p) < 13), e = list.sort((a, b) => dist(a, at) - dist(b, at))[0];
  if (!e) return;
  K.cd = K.cdMax = REST;
  if (e._def.boss) { emit(s, 'takeover', { x: e.x, z: e.z, uid: e.uid }); blow(s, [[e, 1]], { x: e.x, z: e.z, damage: NEEDLES[s.needleId].damage * 2 * might(s, 'flail'), stagger: 0.8 }); return; } // too big: the strings only trip it
  while (K.puppets.length >= K.max) bow(s, K.puppets[0]);
  if (!s.enemies.includes(e)) return;
  const time = TIME + 3 * charm(s, 'encore');
  interrupt(s, e); e.stun = 0; e._pull = { puppet: true }; e.puppet = time;
  K.puppets.push({ uid: e.uid, left: 1, _all: time, _cd: 0.3 });
  emit(s, 'takeover', { x: e.x, z: e.z, uid: e.uid });
}

// The show is over: it drops where it stands.
function bow(s, q) {
  const K = s.kit, e = find(s, q.uid);
  K.puppets.splice(K.puppets.indexOf(q), 1);
  if (!e) return;
  e.puppet = 0; e._pull = null; e.stun = Math.max(e.stun, 1.2);
  emit(s, 'bow', { x: e.x, z: e.z, uid: e.uid });
  const { x, z } = e;
  hurt(s, e, e.maxHp * 0.5);
  if (charm(s, 'cast') && s.fighting) crash(s, x, z, 'bag', null);
}

function perform(s, q, dt) {
  const e = find(s, q.uid), K = s.kit;
  if (!e) { K.puppets.splice(K.puppets.indexOf(q), 1); return; }
  e.puppet -= dt; q.left = clamp(e.puppet / q._all, 0, 1); q._cd -= dt;
  const others = s.enemies.filter((o) => o !== e && !o.puppet && !o.held && o.hp > 0);
  if (e.puppet <= 0 || !others.length) { bow(s, q); return; }
  const to = others.reduce((b, o) => (dist(o, e) < dist(b, e) ? o : b)), d = dist(to, e) || 1, gap = d - to.radius - e.radius;
  e.anim = gap > 0.2 ? 'move' : 'attack'; e.attackT = 0;
  e.facing = turn(e.facing, Math.atan2(to.x - e.x, to.z - e.z), 10 * dt);
  if (gap > 0.1) { const v = Math.min(gap, 7.5 * field(s, e.x, e.z).slow * dt); e.x += ((to.x - e.x) / d) * v; e.z += ((to.z - e.z) / d) * v; clampArena(s, e, e.radius); }
  if (gap < 0.5 && q._cd <= 0) {
    q._cd = 0.6; e._vy = 3;
    // Whatever it hits is left tangled in her strings, and takes half as much again from her next throw.
    const near = around(s, to.x, to.z, 1.2).filter((o) => o !== e && !o.puppet);
    for (const o of near) { o.marked = Math.max(o.marked || 0, 3); o._mark = Math.max(o._mark || 0, 0.5); }
    blow(s, near.map((o) => [o, 1]), { x: to.x, z: to.z, damage: (e._def.heavy ? 14 : 9) * (1 + 0.3 * charm(s, 'encore')) * might(s, 'flail'), stun: 0.5, push: 4, soft: true, stagger: 0.04 });
  }
}

export function update(s, input, dt) {
  const K = s.kit, p = s.player;
  K.max = 1 + charm(s, 'troupe');
  K.cd = Math.max(0, K.cd - dt); K._wait = Math.max(0, K._wait - dt); K.hook = Math.max(0, K.hook - dt * 5);
  if (!s.fighting) { K.held = K.fly = null; K.puppets = []; return; }
  if (K.fly) soar(s, dt);
  for (const q of [...K.puppets]) { if (!s.fighting) return; if (K.puppets.includes(q)) perform(s, q, dt); }
  if (!s.fighting) return;
  if (input.pull) s._pullBuf = 0.3;
  if (s._pullBuf > 0) { s._pullBuf -= dt; if (K.cd <= 0) { s._pullBuf = 0; takeOver(s, input); } }
  if (input.throw && !p.zipping && !(K.held && K.held._t > SLIP)) {
    if (!K.held && !K.fly && K._wait <= 0) hook(s, input);
    if (K.held) { whirl(s, input, dt); s._throwFace = 0.15; if (K.held) p.facing = K.held.a; }
  } else if (K.held) letGo(s, input);
}
