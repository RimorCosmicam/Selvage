// The Tin Soldier: he stands guard. Every blow he blocks goes into one huge thrust.
import { NEEDLES } from '../defs.js';
import { angleDiff, charm, dist, emit } from '../util.js';
import { knock } from '../combat.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, might, propMight, react } from './common.js';

const FRONT = 1.35, PERFECT = 0.24, HOLD = 3.6, REST = 6, SELF = 0.55; // half the angle he covers; seconds; how far the charge fills by itself
export const create = () => ({ up: false, charge: 0, left: 1, blocks: 0, front: FRONT, cd: 0, rest: 0, restMax: REST, dared: 0, slow: 1, reach: 0, wide: 0, arc: 0, round: false, _t: 0, _keep: 0 });
export function reset(s) { Object.assign(s.kit, { up: false, charge: 0, left: 1, blocks: 0, cd: 0, rest: 0, dared: 0, slow: 1, _t: 0, _keep: 0 }); }

function boom(s, d) {
  if (d._quiet > s.time) return;
  const L = charm(s, 'drums'), r = 3.7 * (1 + 0.18 * L);
  d._quiet = s.time + 1; d.beat = 1;
  emit(s, 'drum', { x: d.x, z: d.z, radius: r });
  blow(s, around(s, d.x, d.z, r).map((e) => [e, 1]), { x: d.x, z: d.z, damage: 13 * (1 + 0.4 * L) * might(s, 'bayonets') * propMight(s), stun: 0.6, push: 5, anchored: true, soft: true, stagger: 0.06 });
}

// Called for every blow that would land. True when it met the shield.
export function block(s, x, z) {
  const K = s.kit, p = s.player, d = Math.hypot(x - p.x, z - p.z);
  if (!K.up) return false;
  if (!charm(s, 'platoon') && d > 0.6 && Math.abs(angleDiff(Math.atan2(x - p.x, z - p.z), Math.atan2(p.aimX, p.aimZ))) > FRONT) return false;
  const perfect = K._t < PERFECT, beat = s.rule.id === 'beat' && s.rule.active;
  if (beat) react(s, 'beat');
  p.invuln = 0.15;
  K.blocks++;
  K.charge = Math.min(1, K.charge + (perfect ? 0.8 : 0.36) * (charm(s, 'overwound') ? 2 : 1) * (beat ? 2 : 1));
  emit(s, 'block', { x: p.x + p.aimX * 0.8, z: p.z + p.aimZ * 0.8, perfect, charge: K.charge });
  // Whoever ran into it reels. A blow caught at the last moment dazes everyone close.
  for (const e of around(s, p.x, p.z, perfect ? 3.4 : 1.6)) if (!e._def.boss && !e._pull) { e.stun = Math.max(e.stun, perfect ? 1.4 : 0.8); knock(e, p.x, p.z, perfect ? 8 : 6); }
  if (charm(s, 'regiment')) { emit(s, 'stamp', { x: p.x, z: p.z, radius: 3.6 }); blow(s, around(s, p.x, p.z, 3.6).map((e) => [e, 1]), { x: p.x, z: p.z, damage: 16 * might(s, 'bayonets'), stun: 0.4, soft: true, stagger: 0.04 }); }
  return true;
}

// The area a tool strikes from a point in a direction: an arc or a line.
function reachOf(T, x, z, ax, az, range, more) {
  const a = Math.atan2(ax, az);
  if (T.arc) return (ex, ez, r) => { const dx = ex - x, dz = ez - z, d = Math.hypot(dx, dz); return d < range + r && (d < r + 0.6 || Math.abs(angleDiff(Math.atan2(dx, dz), a)) < T.arc * more / 2 + Math.min(0.6, r / d)); };
  return (ex, ez, r) => { const u = (ex - x) * ax + (ez - z) * az; return u > -r && u < range + r && Math.abs((ex - x) * az - (ez - z) * ax) < T.width * more / 2 + r; };
}

// What a thrust would cover if he let go now.
const size = (s, T, c) => ({ range: T.range * (1 + 0.45 * c) * (1 + 0.2 * charm(s, 'pike')) + T.lunge * c, more: 1 + 1.1 * c });

function thrust(s) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player, c = K.charge, full = c >= 0.99, ax = p.aimX, az = p.aimZ;
  const lunge = T.lunge * c, { range, more } = size(s, T, c), test = reachOf(T, p.x, p.z, ax, az, range, more);
  const list = awake(s).filter((e) => test(e.x, e.z, e.radius));
  emit(s, 'thrust', { x: p.x, z: p.z, dx: ax, dz: az, range, arc: T.arc && T.arc * more, width: T.width && T.width * more, charge: c, count: list.length, blocks: K.blocks });
  Object.assign(K, { up: false, charge: 0, blocks: 0, cd: 0.22 + 0.18 * c, _t: 0, _keep: full ? 0.25 * charm(s, 'mainspring') : 0 });
  if (lunge > 1) {
    const to = { x: p.x + ax * (lunge + 1), z: p.z + az * (lunge + 1) };
    clampArena(s, to, 0.5);
    p.zipping = true; s._zip = { ...to, t: 0.3 };
  }
  for (const d of s.props) if (d.kind === 'drum' && d._arena === s.arena && (test(d.x, d.z, d.radius) || (full && charm(s, 'parade')))) boom(s, d);
  if (!list.length) return;
  for (const e of list) if (light(e) && c > 0.3) { e._kx += ax * 11 * c; e._kz += az * 11 * c; }
  const damage = T.damage * might(s, 'bayonets') * (0.15 + 1.4 * c + 8.4 * c * c), at = list[0], hits = list.map((e) => [e, 1]);
  blow(s, hits, { x: at.x, z: at.z, damage, stun: c > 0.3 ? 0.4 + 0.8 * c : 0.1, soft: c < 0.6, stagger: 0.03 + 0.1 * c });
  if (full && charm(s, 'volley')) (s._again ??= []).push({ t: 0.35, x: at.x, z: at.z, damage: damage * 0.5, list: hits });
}
const light = (e) => !e._def.boss && !e._def.heavy && !e._pull;

// He bangs on his shield, and everything near takes it personally.
function dare(s) {
  const K = s.kit, p = s.player;
  K.rest = K.restMax = REST; K.dared = 2.2;
  emit(s, 'dare', { x: p.x, z: p.z, radius: 10 });
  for (const e of awake(s)) if (!e._def.boss && dist(e, p) < 10) { e._cd = 0; e.marked = Math.max(e.marked || 0, 5); e._mark = Math.max(e._mark || 0, 0.25); }
}

export function update(s, input, dt) {
  const K = s.kit, p = s.player;
  K.cd = Math.max(0, K.cd - dt); K.rest = Math.max(0, K.rest - dt); K.dared = Math.max(0, K.dared - dt);
  for (const d of s.props) if (d.beat) d.beat = Math.max(0, d.beat - dt * 2.5);
  if (!s.fighting) { Object.assign(K, { up: false, charge: 0, slow: 1, _t: 0, left: 1, blocks: 0 }); return; }
  if (input.pull) s._pullBuf = 0.3;
  if (s._pullBuf > 0) { s._pullBuf -= dt; if (K.rest <= 0) { s._pullBuf = 0; dare(s); } }
  const time = HOLD * (charm(s, 'overwound') ? 0.55 : 1);
  if (K.up) {
    K._t += dt; K.left = Math.max(0, 1 - K._t / time);
    if (K.charge < SELF) K.charge = Math.min(SELF, K.charge + dt * 0.5 * (1 + 0.4 * charm(s, 'drill')));
    p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0;
    if (!input.throw || K.left <= 0) { const tired = input.throw; thrust(s); if (tired) K.cd = 0.9; } // his arms give out in the end
  } else {
    if (input.throw && K.cd <= 0 && !p.zipping && !p.dashing) { Object.assign(K, { up: true, charge: K._keep, _keep: 0, _t: 0, left: 1, blocks: 0 }); emit(s, 'guard', { x: p.x, z: p.z }); }
  }
  if (K.up) { const T = NEEDLES[s.needleId], q = size(s, T, K.charge); K.reach = q.range; K.arc = T.arc ? T.arc * q.more : 0; K.wide = (T.width ?? 0) * q.more; K.round = charm(s, 'platoon') > 0; }
  K.slow = K.up ? Math.min(1, 0.55 * (1 + 0.4 * charm(s, 'boots'))) : 1;
}
