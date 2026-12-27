// The Modern Person: holds up a phone, and whatever is in the frame when the button is let go stands still. The picture stays in the hand.
// Thrown, everything that was in it comes crashing down where it lands: the more in the picture, the heavier.
import { NEEDLES } from '../defs.js';
import { charm, clamp, dist, emit } from '../util.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, interrupt, might } from './common.js';
import { fullProps, goOff, standing, tickProps } from './pets.js';

const FAR = 8.5, DROP = 0.42;
export const create = () => ({ up: false, focus: 0, x: 0, z: 0, w: 2.7, d: 2.2, album: [], room: 1, falls: [], cd: 0, cdMax: 0.35, shove: 0, slow: 1 });
export function reset(s) { Object.assign(s.kit, { up: false, focus: 0, album: [], falls: [], cd: 0, shove: 0, slow: 1 }); for (const e of s.enemies) e.snapped = 0; fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'megapixels');
const inFrame = (K, e, wide = 1, r = e.radius ?? 0) => Math.abs(e.x - K.x) < K.w * wide + r * 0.7 && Math.abs(e.z - K.z) < K.d * wide + r * 0.7;
const spot = (s, input, far = FAR) => { const p = s.player, d = clamp(input.ad || 5, 0, far), at = { x: p.x + p.aimX * d, z: p.z + p.aimZ * d }; clampArena(s, at, 0.4); return at; };

function snap(s) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player, f = Math.min(1, K.focus), sharp = f >= 1, wide = sharp && charm(s, 'wideshot') ? 1.45 : 1;
  const list = awake(s).filter((e) => inFrame(K, e, wide)), hold = T.hold * (0.35 + 0.65 * f) * (1 + 0.4 * charm(s, 'longexposure'));
  // Shots in the picture stay in the picture.
  const shots = s.shots.filter((q) => q.hostile && !q._show && inFrame(K, q, wide, 0.5)); if (shots.length) s.shots = s.shots.filter((q) => !shots.includes(q));
  const n = list.reduce((a, e) => a + (e._def.boss ? 3 : e._def.heavy ? 2 : 1), 0) + Math.min(3, shots.length) * 0.5;
  emit(s, 'snap', { x: K.x, z: K.z, w: K.w * wide, d: K.d * wide, sharp, count: list.length, shots: shots.length });
  if (n > 0) { K.album.push({ n, power: 0.28 + 0.72 * f * f, sharp, who: list.map((e) => e.type) }); while (K.album.length > K.room) K.album.shift(); }
  K.up = false; K.focus = 0; K.cd = K.cdMax = 0.35;
  for (const e of list) if (!e._def.boss) { interrupt(s, e); e.stun = Math.max(e.stun, hold * (e._def.heavy ? 0.6 : 1)); e.snapped = e.stun; }
  blow(s, list.map((e) => [e, 1]), { x: K.x, z: K.z, damage: strength(s) * 0.5 * (0.3 + 0.7 * f * f), soft: true, gentle: true, stagger: 0.05 });
  if (!s.fighting) return;
  const F = charm(s, 'flashbulb');
  if (F && sharp) { const near = around(s, p.x, p.z, 2.9 + 0.5 * F); emit(s, 'bulb', { x: p.x, z: p.z, radius: 2.9 + 0.5 * F }); blow(s, near.map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.35 * F, stun: 0.7, push: 7, soft: true }); if (!s.fighting) return; }
  for (const q of standing(s)) if (inFrame(K, q, wide)) { goOff(s, q, 0.6 + 0.4 * f); if (!s.fighting) return; }
}

function throwIt(s, input) {
  const K = s.kit, p = s.player, pic = K.album.shift(), at = spot(s, input);
  p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.2;
  const r = 2.3 + 0.16 * Math.min(8, pic.n);
  const f = { ...at, fx: p.x, fz: p.z, t: 0, _in: DROP, radius: r, hard: strength(s) * pic.power * (0.85 + 0.42 * Math.min(8, pic.n)), n: pic.n, who: pic.who, sharp: pic.sharp, again: charm(s, 'doubleexposure') };
  K.falls.push(f);
  emit(s, 'photo', { x: p.x, z: p.z, x2: at.x, z2: at.z, radius: r, time: DROP, n: pic.n, who: pic.who });
}
function crash(s, f) {
  const list = around(s, f.x, f.z, f.radius);
  emit(s, 'photoFall', { x: f.x, z: f.z, radius: f.radius, count: list.length, n: f.n, who: f.who });
  // Whoever is still standing in their own picture has nowhere to go; a guardian fills the whole of it.
  blow(s, list.map((e) => [e, e.snapped > 0 ? 1.35 : e._def.boss ? 1.4 : 1]), { x: f.x, z: f.z, damage: f.hard, stun: 0.6, push: 3, stagger: f.sharp ? 0.14 : 0.06 });
  if (!s.fighting) return;
  for (const q of standing(s)) if (dist(q, f) < f.radius + q.radius) { goOff(s, q); if (!s.fighting) return; }
  if (charm(s, 'viral')) for (const q of s.props) if (q.kind === 'sign' && q._arena === s.arena) { goOff(s, q, 0.7); if (!s.fighting) return; }
}

export function update(s, input, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player;
  tickProps(s, dt);
  K.cd = Math.max(0, K.cd - dt); K.shove = Math.max(0, K.shove - dt); K.room = charm(s, 'album') ? 3 : 1;
  const W = 1 + 0.2 * charm(s, 'panorama'); K.w = T.frame[0] * W; K.d = T.frame[1] * W;
  for (const e of s.enemies) if (e.snapped > 0) e.snapped = Math.max(0, Math.min(e.snapped - dt, e.stun));
  if (!s.fighting) { if (K.up || K.album.length || K.falls.length) reset(s); return; }
  for (const f of [...K.falls]) {
    f.t += dt / f._in; if (f.t < 1) continue;
    crash(s, f); if (!s.fighting) return;
    if (f.again) Object.assign(f, { again: 0, t: 0, _in: 0.4, hard: f.hard * 0.7 }); else K.falls.splice(K.falls.indexOf(f), 1);
  }
  if (input.throw && K.cd <= 0) {
    if (!K.up) { K.up = true; K.focus = 0; emit(s, 'phoneUp', { x: p.x, z: p.z }); }
    const was = K.focus; K.focus += (dt / T.focus) * (1 + 0.25 * charm(s, 'autofocus'));
    if (was < 1 && K.focus >= 1) emit(s, 'inFocus', { x: K.x, z: K.z });
    Object.assign(K, spot(s, input)); s._throwFace = 0.1; p.facing = Math.atan2(p.aimX, p.aimZ);
  } else if (K.up) { snap(s); if (!s.fighting) return; }
  K.slow = 1;
  if (input.pull) s._pullBuf = 0.3;
  if (s._pullBuf > 0) {
    s._pullBuf -= dt;
    if (K.album.length) { s._pullBuf = 0; throwIt(s, input); } else if (K.shove <= 0 && !K.up) {
      s._pullBuf = 0; K.shove = 1.2; const near = around(s, p.x, p.z, 2.6);
      emit(s, 'bulb', { x: p.x, z: p.z, radius: 2.6, small: true });
      blow(s, near.map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.45, stun: 0.4, push: 7, soft: true });
    }
  }
}
