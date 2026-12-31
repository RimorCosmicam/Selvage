// The Switchboard Operator: plugs enemies into one line. Whatever one of them feels, the others feel some of. Then the call is put through:
// it rings for everybody on the line at once, and the more there are the louder it is.
import { NEEDLES } from '../defs.js';
import { angleDiff, charm, dist, emit } from '../util.js';
import { hurt } from '../combat.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, might } from './common.js';
import { fullProps, goOff, standing, tickProps } from './pets.js';

const HOLDS = 7, CALLCD = 0.8, STRETCH = 12;
export const create = (s) => ({ line: [], max: NEEDLES[s.needleId].plugs, cd: 0, cdMax: 0.3, call: 0, callMax: CALLCD, ring: 0, on: 0, slow: 1, _again: null, _sharing: false });
export function reset(s) { for (const e of s.enemies) e.wired = false; Object.assign(s.kit, { line: [], cd: 0, call: 0, ring: 0, on: 0, _again: null, _sharing: false }); fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'crosstalk');
export const reachOf = (s) => NEEDLES[s.needleId].range * (1 + 0.2 * charm(s, 'longcord'));
const shareOf = (s) => (charm(s, 'engaged') ? 1 : NEEDLES[s.needleId].share + 0.12 * charm(s, 'clearline'));
const thing = (s, q) => (q.prop ? s.props : s.enemies).find((o) => o.uid === q.uid);

// Called for everything an enemy feels, wherever it came from.
export function felt(s, e, amount) {
  const K = s.kit;
  if (!e.wired || K._sharing || K.line.length < 2) return;
  K._sharing = true;
  for (const q of [...K.line]) { if (q.uid === e.uid || q.prop) continue; const o = thing(s, q); if (o && o.hp > 0) hurt(s, o, amount * shareOf(s) * (o._def.boss ? 0.8 : 1)); }
  K._sharing = false;
  if (s.time > (K._heard ?? 0)) { K._heard = s.time + 0.12; emit(s, 'overheard', { uid: e.uid, count: K.line.length }); }
}

function plug(s, o, prop = false) {
  const K = s.kit; if (K.line.some((q) => q.uid === o.uid) || K.line.length >= K.max) return false;
  K.line.push({ uid: o.uid, prop, t: HOLDS * (1 + 0.35 * charm(s, 'longcord')), on: 0, x: o.x, z: o.z, y: 0.8 }); if (!prop) { o.wired = true; const hold = charm(s, 'onhold'); if (hold && !o._def.boss) o.stun = Math.max(o.stun, (o._def.heavy ? 0.4 : 0.75) * hold); }
  emit(s, 'plug', { x: o.x, z: o.z, uid: o.uid, count: K.line.length, prop, full: K.line.length >= K.max });
  return true;
}
function off(s, q) { const K = s.kit, o = !q.prop && s.enemies.find((e) => e.uid === q.uid); if (o) o.wired = false; K.line = K.line.filter((e) => e !== q); }

// Whoever the cursor means: near the line it points along, and near the cursor itself.
function pointed(s, input, list) {
  const p = s.player, r = reachOf(s), d = input.ad || 0; let best = null, top = 1e9;
  for (const o of list) {
    const l = dist(o, p); if (l > r + o.radius) continue;
    const off = Math.abs(angleDiff(Math.atan2(o.x - p.x, o.z - p.z), Math.atan2(p.aimX, p.aimZ))); if (off > 0.95 && l > 1.8) continue;
    const v = off * Math.min(l, 6) * 1.3 + (d ? Math.abs(l - d) * 0.35 : l * 0.2) + (o.wired || s.kit.line.some((q) => q.uid === o.uid) ? 3 : 0) + (o.kind ? 1 : 0);
    if (v < top) { top = v; best = o; }
  }
  return best;
}

function call(s, share = 1, list = null) {
  const K = s.kit, line = list ?? K.line.map((q) => [thing(s, q), q.prop]).filter(([o]) => o), foes = line.filter(([o, prop]) => !prop && o.hp > 0).map(([o]) => o), props = line.filter(([, prop]) => prop).map(([o]) => o), n = foes.length + props.length;
  K.ring = 0.4; K._sharing = true;
  const cx = foes.reduce((a, o) => a + o.x, 0) / (foes.length || 1), cz = foes.reduce((a, o) => a + o.z, 0) / (foes.length || 1);
  emit(s, 'call', { x: cx, z: cz, count: foes.length, of: n, again: share < 1, uids: foes.map((o) => o.uid) });
  // They are pulled together on the cord as it rings.
  if (share >= 1) for (const o of foes) if (!o._def.boss) { const d = Math.hypot(o.x - cx, o.z - cz) || 1, go = Math.min(o._def.heavy ? 0.8 : 2.4, d * 0.45); o.x += ((cx - o.x) / d) * go; o.z += ((cz - o.z) / d) * go; clampArena(s, o, o.radius); }
  blow(s, foes.map((o) => [o, 1]), { x: cx, z: cz, damage: strength(s) * (0.75 + 0.3 * Math.min(9, n)) * share, stun: (0.75 + 0.3 * charm(s, 'onhold')) * share, stagger: 0.13 * share, count: n > 1 && foes.length ? n : 0 });
  K._sharing = false;
  for (const q of [...K.line]) if (share >= 1) off(s, q);
  if (!s.fighting) return;
  if (share >= 1) { for (const o of props) if (!(o.empty > 0)) { goOff(s, o, 1.25); if (!s.fighting) return; } if (charm(s, 'redial')) K._again = { t: 0.42, list: line }; }

}

export function update(s, input, dt) {
  const K = s.kit, p = s.player, T = NEEDLES[s.needleId];
  tickProps(s, dt);
  K.cd = Math.max(0, K.cd - dt); K.call = Math.max(0, K.call - dt); K.ring = Math.max(0, K.ring - dt); K.on = Math.max(0, K.on - dt); K.max = T.plugs + charm(s, 'extraline'); K.cdMax = T.cd;
  if (!s.fighting) { K.line = []; K._again = null; return; }
  for (const q of [...K.line]) {
    const o = thing(s, q);
    if (!o) {
      off(s, q); emit(s, 'unplug', { x: q.x, z: q.z });
      if (charm(s, 'wrongnumber') && !q.prop) { const e = awake(s).filter((v) => !v.wired && dist(v, q) < 9).sort((a, b) => dist(a, q) - dist(b, q))[0]; if (e) plug(s, e); }
      continue;
    }
    q.x = o.x; q.z = o.z; q.y = (o.y || 0) + o.radius; q.on = Math.min(1, q.on + dt * 7);
    if ((q.t -= dt) <= 0 || dist(o, p) > STRETCH * (1 + 0.35 * charm(s, 'longcord')) + reachOf(s) * 0.4) { off(s, q); emit(s, 'unplug', { x: q.x, z: q.z }); }
  }
  if (K._again && (K._again.t -= dt) <= 0) { const q = K._again; K._again = null; call(s, 0.5, q.list.filter(([o, prop]) => !prop && s.enemies.includes(o))); if (!s.fighting) return; }
  if (input.throw && K.cd <= 0) {
    const room = K.line.length < K.max, o = pointed(s, input, [...awake(s), ...(room ? standing(s) : [])]);
    if (o) {
      K.cd = T.cd; K.on = 0.2; p.facing = Math.atan2(o.x - p.x, o.z - p.z); s._throwFace = 0.2;
      const prop = !!o.kind, isNew = plug(s, o, prop);
      if (isNew && charm(s, 'longdistance')) { const e = awake(s).filter((v) => !v.wired && dist(v, o) < 8).sort((a, b) => dist(a, o) - dist(b, o))[0]; if (e) plug(s, e); }
      if (!isNew) { const q = K.line.find((v) => v.uid === o.uid); if (q) q.t = HOLDS; emit(s, 'buzz', { x: o.x, z: o.z, uid: o.uid }); }
      if (!prop) blow(s, [[o, 1]], { x: p.x, z: p.z, damage: T.zap * might(s, 'crosstalk'), stun: 0.12, push: 1, soft: true, gentle: true, stagger: 0.12 });
      if (!s.fighting) return;
    }
  }
  if (input.pull) s._pullBuf = 0.25;
  if (s._pullBuf > 0) {
    s._pullBuf -= dt;
    if (K.call <= 0) {
      s._pullBuf = 0; K.call = CALLCD;
      if (K.line.length) call(s);
      else { emit(s, 'handset', { x: p.x, z: p.z, radius: 2.5 }); blow(s, around(s, p.x, p.z, 2.5).map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.45, push: 7, stun: 0.4, soft: true }); }
    }
  }

}
