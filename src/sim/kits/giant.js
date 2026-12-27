// The Sleepwalker: a huge spirit walks behind. Its fists come down where the sleeper points, left and then right; then it lifts both,
// and a press as they are at their highest brings them down together. The other button opens the sleeper's eyes, and it sweeps the floor.
import { NEEDLES } from '../defs.js';
import { angleDiff, charm, clamp, dist, emit } from '../util.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, might } from './common.js';
import { fullProps, goOff, standing, tickProps } from './pets.js';

const FALL = 0.17, SWEEP = 4.6;
export const create = (s) => ({ step: 0, wait: 0, up: 0, early: 0.16, late: 0.42, beat: NEEDLES[s.needleId].beat, fists: [], cd: 0, cdMax: SWEEP, eyes: 0, x: 0, z: 0, slow: 1, _was: false, _press: 0 });
export function reset(s) { Object.assign(s.kit, { step: 0, wait: 0, up: 0, fists: [], cd: 0, eyes: 0, _press: 0 }); fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'heavyhands');
export const wideOf = (s) => NEEDLES[s.needleId].r * (1 + 0.18 * charm(s, 'widepalms'));
// Both hands are up, and it is the moment.
export const ripe = (K) => K.step === 2 && K.up >= K.beat * 1.5 - K.early && K.up <= K.beat * 1.5 + K.late;

function fist(s, input, good) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player, d = clamp(input.ad || 4, 0, T.far), at = { x: p.x + p.aimX * d, z: p.z + p.aimZ * d }, both = K.step === 2, big = both && good;
  clampArena(s, at, 0.3);
  p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.15;
  const all = charm(s, 'colossus') ? 1.35 : 1, r = wideOf(s) * (big ? 1.75 : both ? 1.12 : 1) * all;
  const f = { ...at, t: 0, r, side: both || all > 1 ? 0 : K.step ? 1 : -1, big, hard: strength(s) * (big ? 3.3 * (1 + 0.15 * charm(s, 'deepsleep')) : both ? 0.7 : 1) * all };
  K.fists.push(f);
  emit(s, 'fist', { x: at.x, z: at.z, radius: r, side: f.side, big, time: FALL });
  if (charm(s, 'fourhands')) { const e = awake(s).filter((q) => dist(q, at) > r * 0.8).sort((a, b) => dist(a, p) - dist(b, p))[0]; if (e) { K.fists.push({ x: e.x, z: e.z, t: -0.6, r: r * 0.7, side: -f.side || 1, small: true, big: false, hard: f.hard * 0.5 }); emit(s, 'fist', { x: e.x, z: e.z, radius: r * 0.7, side: -f.side || 1, small: true, big: false, time: FALL * 1.6 }); } }
  K.step = (K.step + 1) % 3; K.up = 0; K.wait = big ? K.beat * 1.3 : K.beat;
}
function lands(s, f) {
  const list = around(s, f.x, f.z, f.r);
  emit(s, 'fistLand', { x: f.x, z: f.z, radius: f.r, big: f.big, small: !!f.small, side: f.side, count: list.length });
  blow(s, list.map((e) => [e, 1]), { x: f.x, z: f.z, damage: f.hard, stun: f.big ? 1 : 0.35, push: f.big ? 5 : 2, soft: !f.big && list.length < 3, stagger: f.big ? 0.2 : 0.05 });
  if (!s.fighting) return;
  for (const q of standing(s)) if (dist(q, f) < f.r + q.radius * 0.6) { goOff(s, q, f.big ? 1.3 : 0.8); if (!s.fighting) return; }
  const L = charm(s, 'aftershock');
  if (L && f.big) {
    const r = f.r + 1.6 + 1.2 * L; emit(s, 'aftershock', { x: f.x, z: f.z, radius: r });
    blow(s, around(s, f.x, f.z, r).filter((e) => !list.includes(e)).map((e) => [e, 1]), { x: f.x, z: f.z, damage: f.hard * 0.3 * (1 + 0.3 * L), push: 5, stun: 0.5, soft: true }); if (!s.fighting) return;
    if (charm(s, 'earthquake')) for (const q of standing(s)) { goOff(s, q); if (!s.fighting) return; }
  }
}
function sweep(s) {
  const K = s.kit, p = s.player, L = charm(s, 'wideawake'), r = 6.2 * (1 + 0.15 * L), a = Math.atan2(p.aimX, p.aimZ);
  K.cd = K.cdMax = SWEEP * (1 - 0.18 * L); K.eyes = 0.7; p.facing = a; s._throwFace = 0.4;
  p.invuln = Math.max(p.invuln, charm(s, 'sleeptight') ? 1.5 : 0.35);
  const list = awake(s).filter((e) => { const d = dist(e, p); return d < r + e.radius && (d < 1.6 + e.radius || Math.abs(angleDiff(Math.atan2(e.x - p.x, e.z - p.z), a)) < 1.65); });
  emit(s, 'giantSweep', { x: p.x, z: p.z, dx: p.aimX, dz: p.aimZ, radius: r, count: list.length });
  blow(s, list.map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 1.9, stun: 0.9, push: 9, stagger: 0.12 });
  if (!s.fighting) return;
  for (const q of standing(s)) if (dist(q, p) < r && Math.abs(angleDiff(Math.atan2(q.x - p.x, q.z - p.z), a)) < 1.65) { goOff(s, q); if (!s.fighting) return; }
}

export function update(s, input, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], D = 1 + 0.35 * charm(s, 'deepsleep');
  tickProps(s, dt);
  K.beat = T.beat; K.early = 0.16 * D * (s.assist ? 1.15 : 1); K.late = 0.36 * D * (s.assist ? 1.15 : 1);
  K.cd = Math.max(0, K.cd - dt); K.eyes = Math.max(0, K.eyes - dt); K.wait = Math.max(0, K.wait - dt); K._press = Math.max(0, K._press - dt);
  const down = !!input.throw, pressed = down && !K._was; K._was = down;
  if (!s.fighting) { K.step = 0; K.fists = []; K.up = 0; return; }
  for (const f of [...K.fists]) { f.t += dt / FALL; if (f.t >= 1) { K.fists.splice(K.fists.indexOf(f), 1); lands(s, f); if (!s.fighting) return; } }
  if (K.step === 2) { const was = ripe(K); K.up += dt; if (!was && ripe(K)) emit(s, 'handsHigh', { x: s.player.x, z: s.player.z }); if (K.up > 2.6) { K.step = 0; K.up = 0; } } else if (K.step === 1 && K.wait <= 0 && (K.up += dt) > 1.6) { K.step = 0; K.up = 0; }
  // Too soon, and the moment is gone.
  if (pressed && K.step === 2 && K.up > 0.1 && !ripe(K)) { K._press = 0; fist(s, input, false); K.wait = K.beat * 1.7; return; }
  if (pressed) K._press = K.step === 2 ? 0.02 : 0.14;
  if (K._press > 0 && ripe(K)) { K._press = 0; fist(s, input, true); }
  // Held down, or pressed at the wrong moment, the third is only another blow.
  else if (K.wait <= 0 && (K._press > 0 || down)) { K._press = 0; fist(s, input, false); }
  if (input.pull) s._pullBuf = 0.3;
  if (s._pullBuf > 0) { s._pullBuf -= dt; if (K.cd <= 0) { s._pullBuf = 0; sweep(s); } }
}
