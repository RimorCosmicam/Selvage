// The Paper Crane: a crease is drawn at the cursor, and one half of the floor folds over onto the other.
import { NEEDLES } from '../defs.js';
import { charm, dist, emit, uid } from '../util.js';
import { addShot } from '../combat.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, heard, interrupt, might, nearest, propMight, react } from './common.js';

const FAR = 9, REST = 0.25;
export const create = () => ({ charge: 0, charging: false, cd: 0, cdMax: 1, page: 0, glide: 0, plan: null, folds: [] });

export function reset(s) {
  for (const e of s.enemies) if (e._pull?.fold) e._pull = null;
  Object.assign(s.kit, { charge: 0, charging: false, cd: 0, plan: null, folds: [] });
}

function size(s, charge) {
  const T = NEEDLES[s.needleId], c = s.kit.page > 0 ? 1 : charge, k = (1 + 0.18 * charm(s, 'broad')) * (s.kit.page > 0 ? 1.3 : 1);
  return { w: T.width * (1 + T.grow * c) * k, d: T.depth * (1 + 0.5 * T.grow * c) * k };
}

// Where a fold made now would go. Folding toward the doll never starts on top of it.
function planFold(s, input, dir, charge) {
  const p = s.player, { w, d } = size(s, charge);
  let at = +input.ad || 0;
  if (!at) { const e = nearest(s, p); at = e ? dist(e, p) + 0.2 : d; }
  at = dir > 0 ? Math.max(d + 0.55, Math.min(FAR, at)) : Math.max(0.4, Math.min(FAR, at));
  return { uid: 0, x: p.x + p.aimX * at, z: p.z + p.aimZ * at, nx: p.aimX, nz: p.aimZ, w, d, dir, t: 0, again: false };
}

// Distance along the fold's normal, and along its crease.
const along = (f, o) => (o.x - f.x) * f.nx + (o.z - f.z) * f.nz;
const across = (f, o) => (o.x - f.x) * -f.nz + (o.z - f.z) * f.nx;
const under = (f, o, m = 0) => Math.abs(along(f, o)) < f.d + m && Math.abs(across(f, o)) < f.w / 2 + m;

function lift(s, f, charge, share = 1) {
  const T = NEEDLES[s.needleId], K = s.kit, p = s.player;
  Object.assign(f, { uid: uid(s), t: 0, _in: (T.land * (1 + 0.35 * charge)) / (1 + 0.25 * charm(s, 'nimble')), _riders: [], _rest: REST, _share: share });
  f._damage = T.damage * (0.35 + 2.1 * charge) * might(s, 'crisp') * (K.page > 0 ? 2 : 1) * (K.glide > 0 ? 2 : 1) * share;
  f._force = f.again ? 0.5 : 0.25 + 1.1 * charge; // a flick of the paper hardly stuns, and does not tip the weights over
  if (!f.again) {
    K.glide = K.page = 0;
    for (const o of [...awake(s), ...s.props]) {
      const u = along(f, o);
      if (o._pull || o._def?.boss || o._def?.heavy || u * f.dir <= 0 || !under(f, o)) continue;
      o._pull = { fold: f.uid };
      if (o._def) interrupt(s, o);
      f._riders.push({ o, u, v: across(f, o), y: o._def?.fly ?? 0 });
    }
    if (f.dir < 0 && !p.dashing && along(f, p) <= 0 && under(f, p)) {
      // Standing on the leaf: thrown across to the other side.
      const u = -along(f, p) + 1.2, v = across(f, p), to = { x: f.x + f.nx * u - f.nz * v, z: f.z + f.nz * u + f.nx * v };
      clampArena(s, to, 0.6);
      p.zipping = true; p.dashing = false; s._zip = { ...to, t: 0.5 };
      if (charm(s, 'fling')) { K.glide = 3; p.invuln = Math.max(p.invuln, 1.3); }
      emit(s, 'flung', to);
    }
  }
  K.folds.push(f);
  emit(s, 'fold', { x: f.x, z: f.z, nx: f.nx, nz: f.nz, w: f.w, d: f.d, dir: f.dir });
}

function land(s, f) {
  const T = NEEDLES[s.needleId], p = s.player;
  for (const { o } of f._riders) { o._pull = null; clampArena(s, o, o.radius); }
  const hits = awake(s).filter((e) => under(f, e, e.radius * 0.5));
  const flying = f._riders.filter(({ o }) => o._def).length;
  let cx = f.x, cz = f.z;
  if (hits.length) { cx = hits.reduce((n, e) => n + e.x, 0) / hits.length; cz = hits.reduce((n, e) => n + e.z, 0) / hits.length; }
  emit(s, 'land', { x: cx, z: cz, nx: f.nx, nz: f.nz, w: f.w, d: f.d, dir: f.dir, same: flying > 0 && hits.length > flying, count: hits.length });
  // Dropped onto something that was standing there: both feel it.
  if (flying > 0 && hits.length > flying) f._damage *= 1.3;
  const glass = f.again ? [] : s.props.filter((o) => o.kind === 'weight' && under(f, o, 0.3)), many = hits.length ** 0.4;
  blow(s, hits.map((e) => [e, e._def.heavy ? 1.3 : 1]), { x: cx, z: cz, damage: f._damage * many * (glass.length ? 1.3 : 1), stun: f.again ? 0.4 : 0.25 + f._force + 0.35 * charm(s, 'press'), anchored: glass.length > 0, soft: f.again });
  if (charm(s, 'press')) for (const e of hits) { e._flat = 2.5; e.anim = 'flat'; }
  if (!s.enemies.length && !s.fighting) return;
  const heavy = glass.map((o) => o);
  if (!f.again && hits.length >= 3 && charm(s, 'boulder')) heavy.push({ x: cx, z: cz });
  for (const o of heavy) {
    const r = 2.9 * (1 + 0.18 * charm(s, 'weights'));
    emit(s, 'weight', { x: o.x, z: o.z, radius: r });
    blow(s, around(s, o.x, o.z, r).map((e) => [e, 1]), { x: o.x, z: o.z, damage: 17 * f._force * (1 + 0.4 * charm(s, 'weights')) * might(s, 'crisp') * propMight(s), stun: 0.8, push: 5, soft: true });
  }
  if (charm(s, 'crumple') && !f.again) {
    const m = 1.5 * charm(s, 'crumple');
    const edge = awake(s).filter((e) => !hits.includes(e) && under(f, e, m + e.radius * 0.5));
    blow(s, edge.map((e) => [e, 1]), { x: cx, z: cz, damage: f._damage * 0.45, push: 4, soft: true });
  }
  if (charm(s, 'thousand') && !f.again) for (const e of awake(s).sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz)).slice(0, 5)) {
    const dx = e.x - f.x, dz = e.z - f.z, l = Math.hypot(dx, dz) || 1;
    addShot(s, 'pin', f.x, f.z, (dx / l) * 19, (dz / l) * 19, { hostile: false, life: 0.9, radius: 0.5, damage: f._damage * 0.35 });
  }
  if (!f.again && (T.twice || charm(s, 'unfold'))) f._twice = (T.twice ?? 0) + (charm(s, 'unfold') ? 0.5 : 0);
  // Caught under one's own fold: pressed flat for a moment, not hurt.
  const u = along(f, p) * f.dir;
  if (!f.again && u < 0 && under(f, p) && !p.dashing && !p.zipping && p.invuln <= 0) {
    s.kit.cd = Math.max(s.kit.cd, 0.9);
    s._push.x += f.nx * -f.dir * 8; s._push.z += f.nz * -f.dir * 8;
    emit(s, 'flat', { x: p.x, z: p.z });
  }
}

export function update(s, input, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player;
  K.cd = Math.max(0, K.cd - dt); K.page = Math.max(0, K.page - dt); K.glide = Math.max(0, K.glide - dt);
  if (s.rule.id === 'page' && heard(s, 'rule', (e) => e.id === 'page')) { K.page = 8; react(s, 'page'); }
  for (const f of [...K.folds]) {
    if (f.t < 1) {
      f.t = Math.min(1, f.t + dt / f._in);
      const c = Math.cos(f.t * Math.PI), h = Math.sin(f.t * Math.PI);
      for (const { o, u, v, y } of f._riders) { o.x = f.x + f.nx * u * c - f.nz * v; o.z = f.z + f.nz * u * c + f.nx * v; o.y = y + Math.abs(u) * h; clampArena(s, o, o.radius); }
      if (f.t >= 1) land(s, f);
      if (!s.kit.folds.includes(f)) return; // the fight ended under it
    } else if ((f._rest -= dt) <= 0) {
      K.folds.splice(K.folds.indexOf(f), 1);
      if (f._twice) lift(s, { ...f, dir: -f.dir, again: true, _twice: 0 }, 0, f._twice);
    }
  }
  const free = K.cd <= 0 && !p.zipping;
  if (input.pull) s._pullBuf = 0.3;
  if (s._pullBuf > 0) {
    s._pullBuf -= dt;
    if (free) { s._pullBuf = 0; K.charging = false; K.charge = 0; lift(s, planFold(s, input, -1, 0.35), 0.35); K.cd = K.cdMax = T.cd + T.land; p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.3; return; }
  }
  if (input.throw && free) { K.charging = true; K.charge = Math.min(1, K.charge + (dt / T.fill) * (1 + 0.25 * charm(s, 'nimble'))); s._throwFace = 0.1; p.facing = Math.atan2(p.aimX, p.aimZ); }
  if (K.charging && (!input.throw || K.charge >= 1) && free) {
    lift(s, planFold(s, input, 1, K.charge), K.charge);
    K.charging = false; K.charge = 0; K.cd = K.cdMax = T.cd / (1 + 0.25 * charm(s, 'nimble')); // the floor has to lie flat again first
    s._throwFace = 0.3;
  }
  K.plan = free && s.fighting ? planFold(s, input, 1, K.charge) : null;
}
