// The Moth-Eaten Bear: curls up and rolls. What he rolls over sticks to his fur, until he lands on it.
import { NEEDLES } from '../defs.js';
import { TAU, charm, clamp, dist, emit } from '../util.js';
import { hurt, knock } from '../combat.js';
import { clampArena } from '../layout.js';
import { field } from '../rules.js';
import { around, awake, blow, interrupt, might, nearest, power, propMight } from './common.js';

const REST = 0.45, HUG = 0.4, HUGCD = 1.5;
export const create = (s) => ({ rolling: false, breath: 1, size: NEEDLES[s.needleId].size, spin: 0, stuck: [], blocks: 0, hold: 4, vx: 0, vz: 0, cd: 0, hug: null, hugR: 0, _hugCd: 0, _burr: 0, _foes: [], _bumped: 0 });
export function reset(s) {
  for (const e of s.enemies) if (e.stuck) { e.stuck = false; e._pull = null; }
  Object.assign(s.kit, { rolling: false, breath: 1, stuck: [], blocks: 0, vx: 0, vz: 0, cd: 0, hug: null, _hugCd: 0, _foes: [] });
  for (const q of s.props) if (q.kind === 'blocks') q.empty = 0;
}
const avalanche = (s) => (charm(s, 'avalanche') ? s.kit._foes.length + s.kit.blocks : 0);
const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'bulk') * (1 + 0.15 * avalanche(s)) * (1 + 0.2 * s.kit.blocks * (1 + 0.35 * charm(s, 'corners')) * propMight(s));

function drop(s, e) { e.stuck = false; e._pull = null; const K = s.kit; K._foes = K._foes.filter((o) => o !== e); K.stuck = K._foes.map((o) => o.uid); }

// Something stuck to him takes the blow instead of him. Called when he would lose a heart.
export function shield(s) {
  const K = s.kit, e = K._foes.find((o) => s.enemies.includes(o));
  if (!e) return false;
  drop(s, e);
  emit(s, 'shed', { x: e.x, z: e.z, uid: e.uid });
  e.stun = Math.max(e.stun, 1);
  hurt(s, e, NEEDLES[s.needleId].damage * power(s));
  return true;
}

function roll(s, input, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player, long = 1 + 0.2 * charm(s, 'downhill');
  if (!K.rolling) { K.rolling = true; K.vx = p.aimX * 4; K.vz = p.aimZ * 4; emit(s, 'curl', { x: p.x, z: p.z }); }
  K.breath -= dt / (T.time * long);
  // Toward the cursor, with some weight behind it.
  const top = T.speed * (1 + 0.12 * charm(s, 'downhill') + 0.06 * avalanche(s)) * field(s, p.x, p.z).slow;
  let ax = p.aimX, az = p.aimZ;
  if (input.ad > 0 && input.ad < 0.8) { const l = Math.hypot(K.vx, K.vz) || 1; ax = K.vx / l; az = K.vz / l; }
  const g = Math.min(1, dt * 5.5);
  K.vx += (ax * top - K.vx) * g; K.vz += (az * top - K.vz) * g;
  const ox = p.x, oz = p.z;
  p.x += K.vx * dt; p.z += K.vz * dt;
  const a = s.layout.arenas[s.arena], dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz), max = a.radius - K.size;
  if (d > max) {
    const nx = dx / d, nz = dz / d, into = K.vx * nx + K.vz * nz, rubber = charm(s, 'bounce');
    p.x = a.x + nx * max; p.z = a.z + nz * max;
    if (into > 3) {
      K.vx -= nx * into * (rubber ? 2 : 1.5); K.vz -= nz * into * (rubber ? 2 : 1.5);
      if (s.time > K._bumped) { K._bumped = s.time + 0.3; emit(s, 'bump', { x: p.x, z: p.z }); if (rubber) blow(s, around(s, p.x, p.z, 3).filter((e) => !e.stuck).map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s), push: 6, stun: 0.5, soft: true }); }
    }
  }
  p.vx = (p.x - ox) / dt; p.vz = (p.z - oz) / dt;
  K.spin += Math.hypot(p.x - ox, p.z - oz) / K.size;
  if (s._slide) { s._slide.x = K.vx * 0.5; s._slide.z = K.vz * 0.5; }
  p.facing = Math.atan2(K.vx, K.vz); s._throwFace = 0.1;
  const hits = [];
  for (const e of awake(s)) {
    if (e._pull || dist(e, p) > e.radius + K.size || (e._rolled ?? 0) > s.time) continue;
    e._rolled = s.time + 0.5;
    hits.push([e, 1]);
    if (e._def.boss || e._def.heavy) {
      // Too big to stick: he bounces off it.
      const l = dist(e, p) || 1, nx = (p.x - e.x) / l, nz = (p.z - e.z) / l, into = -(K.vx * nx + K.vz * nz);
      if (into > 0) { K.vx += nx * into * 1.7; K.vz += nz * into * 1.7; }
      p.invuln = Math.max(p.invuln, 0.45);
      emit(s, 'bump', { x: (p.x + e.x) / 2, z: (p.z + e.z) / 2 });
    } else if (K._foes.length < K.hold) {
      interrupt(s, e); e._pull = { stuck: true }; e.stuck = true; e._spot = K._foes.length * 2.4 + 0.5;
      K._foes.push(e); K.stuck.push(e.uid);
      emit(s, 'stick', { x: e.x, z: e.z, uid: e.uid, count: K._foes.length });
    } else knock(e, p.x - K.vx, p.z - K.vz, 7);
  }
  blow(s, hits, { x: p.x, z: p.z, damage: strength(s) * 0.55, soft: true, stun: 0.3, stagger: 0.15 });
  for (const q of s.props) if (q.kind === 'blocks' && q._arena === s.arena && !(q.empty > 0) && dist(q, p) < q.radius + K.size) {
    q.empty = 8; K.blocks = Math.min(4, K.blocks + 2);
    emit(s, 'blocks', { x: q.x, z: q.z, burst: false, radius: 0 });
  }
  if (charm(s, 'burrs') && (K._burr -= dt) <= 0) { K._burr = 0.4; for (const e of [...K._foes]) hurt(s, e, 3 * might(s, 'bulk')); }
}

function flop(s) {
  const K = s.kit, p = s.player, n = K._foes.length, L = charm(s, 'flop'), r = (2.1 + 0.22 * n + (K.size - 1) * 0.8) * (1 + 0.25 * L);
  K.rolling = false; K.cd = REST;
  const near = charm(s, 'hibernate') ? 5.5 : 0;
  if (near) for (const e of around(s, p.x, p.z, near)) if (!e._pull && !e._def.boss && !e._def.heavy) { const d = dist(e, p) || 1, go = Math.max(0, d - 1.4) * 0.8; e.x += ((p.x - e.x) / d) * go; e.z += ((p.z - e.z) / d) * go; }
  const list = around(s, p.x, p.z, r), damage = strength(s) * 1.35 * (1 + 0.25 * L) * Math.max(1, n) ** 0.35 * (near ? 1.4 : 1), stuck = [...K._foes];
  for (const e of stuck) drop(s, e);
  p.invuln = Math.max(p.invuln, 0.35);
  emit(s, 'flop', { x: p.x, z: p.z, radius: r, count: list.length });
  const blocks = K.blocks;
  K.blocks = 0;
  if (blocks) {
    const br = 3.6 * (1 + 0.12 * charm(s, 'corners'));
    emit(s, 'blocks', { x: p.x, z: p.z, burst: true, radius: br });
    for (const e of around(s, p.x, p.z, br)) if (!list.includes(e)) list.push(e);
  }
  blow(s, list.map((e) => [e, stuck.includes(e) ? 1.35 : 1]), { x: p.x, z: p.z, damage, stun: 0.9, push: 6, anchored: blocks > 0, soft: list.length < 3, stagger: 0.09 });
}

function hug(s) {
  const K = s.kit, p = s.player, list = around(s, p.x, p.z, K.hugR);
  emit(s, 'hug', { x: p.x, z: p.z, radius: K.hugR, count: list.length });
  blow(s, list.map((e) => [e, 1]), { x: p.x, z: p.z, damage: NEEDLES[s.needleId].damage * 1.5 * (1 + 0.3 * charm(s, 'squeeze')) * might(s, 'bulk') * (1 + 0.12 * (Math.min(6, list.length) - 1)), stun: 1, push: 5, soft: list.length < 3, stagger: 0.09 });
}

export function update(s, input, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player;
  K.hold = T.hold + 2 * charm(s, 'sticky'); K.hugR = 2.9 * (1 + 0.25 * charm(s, 'squeeze'));
  K.cd = Math.max(0, K.cd - dt); K._hugCd = Math.max(0, K._hugCd - dt);
  for (const q of s.props) if (q.kind === 'blocks' && q.empty > 0) q.empty = Math.max(0, q.empty - dt);
  for (const e of [...K._foes]) if (!s.enemies.includes(e)) drop(s, e);
  K.size = T.size + 0.09 * (K._foes.length + K.blocks);
  if (!s.fighting) { K.rolling = false; K.blocks = 0; K.hug = null; K.breath = 1; return; }
  if (input.pull) s._pullBuf = 0.3;
  if (s._pullBuf > 0) { s._pullBuf -= dt; if (K._hugCd <= 0 && K.hug === null) { s._pullBuf = 0; if (K.rolling) flop(s); if (!s.fighting) return; K.hug = 0; K._hugCd = HUGCD; emit(s, 'hugStart', { x: p.x, z: p.z, radius: K.hugR }); } }
  if (K.hug !== null) {
    // Everything close is gathered in first, and he is safe while he holds on.
    K.hug = Math.min(1, K.hug + dt / HUG); p.invuln = Math.max(p.invuln, 0.15);
    for (const e of around(s, p.x, p.z, K.hugR)) if (!e._def.boss && !e._def.heavy && !e._pull) { const d = dist(e, p) || 1, go = Math.min(Math.max(0, d - e.radius - 0.6), 9 * dt); e.x += ((p.x - e.x) / d) * go; e.z += ((p.z - e.z) / d) * go; }
    if (K.hug >= 1) { K.hug = null; hug(s); }
    return;
  }
  const want = input.throw && !p.zipping && !p.dashing;
  if (want && (K.rolling || (K.cd <= 0 && K.breath > 0.35)) && K.breath > 0) roll(s, input, dt);
  if (!s.fighting) return;
  if (K.rolling && (!want || K.breath <= 0)) flop(s);
  if (!K.rolling) K.breath = Math.min(1, K.breath + dt * 0.55);
  // Round and round on the ball.
  K._foes.forEach((e) => {
    const roll = K.spin + e._spot, up = Math.cos(roll), out = Math.sin(roll), f = p.facing, side = Math.sin(e._spot * 1.7) * 0.6;
    e.x = p.x + (Math.sin(f) * out + Math.cos(f) * side) * K.size; e.z = p.z + (Math.cos(f) * out - Math.sin(f) * side) * K.size; e.y = Math.max(0, K.size * (0.8 + up * 0.8));
    clampArena(s, e, e.radius);
  });
}
