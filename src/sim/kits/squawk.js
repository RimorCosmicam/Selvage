// The Parrot: a squawk, and then the beat of it. Called again just as the ring closes, it is far louder; the fourth goes all the way round.
// The other button says back the last thing an enemy did nearby, louder: a charge, a shot, a slam or a swing.
import { NEEDLES } from '../defs.js';
import { angleDiff, charm, clamp, dist, emit } from '../util.js';
import { addShot } from '../combat.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, might } from './common.js';
import { fullProps, goOff, tickProps, touching } from './pets.js';

export const LOUD = 4; // on the beat this many times in a row: as loud as it gets
const HEARS = 11, SAY = 1.1, SOON = 0.32;
export const create = (s) => ({ beat: null, gap: NEEDLES[s.needleId].beat, early: 0.17, streak: 0, cd: 0, cdMax: SAY, heard: [], room: 1, say: null, slow: 1, _was: false, _quiet: 0, _saw: {}, _press: 0 });
export function reset(s) { Object.assign(s.kit, { beat: null, streak: 0, cd: 0, heard: [], say: null, _quiet: 0, _saw: {}, _press: 0 }); s.player.zipping = false; fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'lungs');

function call(s) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player, on = K.beat !== null && Math.abs(K.beat - K.gap) <= K.early;
  const was = K.streak;
  K.streak = on ? Math.min(LOUD, K.streak + 1) : 0;
  K.beat = 0; K._quiet = SOON;
  const L = charm(s, 'bigvoice'), full = K.streak >= LOUD || (on && charm(s, 'dawn')), far = T.range * (1 + 0.07 * K.streak) * (1 + 0.18 * L) * (full ? 0.85 : 1), arc = full ? Math.PI * 2 : T.arc * (1 + 0.1 * L);
  p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.2;
  const go = (share) => {
    const list = awake(s).filter((e) => { const d = dist(e, p); return d < far + e.radius && (full || d < 1.2 + e.radius || Math.abs(angleDiff(Math.atan2(e.x - p.x, e.z - p.z), p.facing)) < arc / 2 + e.radius / Math.max(1, d)); });
    emit(s, 'squawk', { x: p.x, z: p.z, dx: p.aimX, dz: p.aimZ, range: far, arc, streak: K.streak, on, lost: !on && was > 0, count: list.length });
    blow(s, list.map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * (on ? 0.9 + 0.55 * K.streak : 0.42) * share, stun: on ? 0.25 + 0.1 * K.streak : 0, push: on ? 3 + K.streak : 1.5, soft: K.streak < 3, stagger: 0.05 });
  };
  go(1);
  if (!s.fighting) return;
  for (const q of touching(s, p.x + p.aimX * far * 0.5, p.z + p.aimZ * far * 0.5, on ? far * 0.55 : 0.5)) { goOff(s, q, 0.7 + 0.12 * K.streak); if (!s.fighting) return; }
  if (on && charm(s, 'ruffled')) for (const q of [...s.shots]) if (q.hostile && !q._show && dist(q, p) < far) s.shots.splice(s.shots.indexOf(q), 1);
  if (on && full && charm(s, 'refrain')) K.say2 = 0.3;
}

// ---- listening
const WHAT = { charge: 'charge', spin: 'charge', button: 'charge', nestling: 'charge', nester: 'charge', snipper: 'charge', thimble: 'charge', moth: 'charge', lamp: 'shot', hop: 'slam', bolster: 'slam', burst: 'slam', sweep: 'swing' };
const STRUCK = { ring: 'slam', line: 'charge', cone: 'swing' };
function learn(s, what, at) {
  const K = s.kit;
  if (K.heard.at(-1) === what) return;
  K.heard.push(what); while (K.heard.length > K.room) K.heard.shift();
  emit(s, 'learned', { what, x: at.x, z: at.z });
}
function listen(s) {
  const K = s.kit, p = s.player;
  for (const e of s.enemies) {
    const was = K._saw[e.uid]; K._saw[e.uid] = e._st;
    if (was !== e._st && e._st === 'act' && WHAT[e._as] && WHAT[e._as] !== 'slam' && dist(e, p) < HEARS) learn(s, WHAT[e._as], e);
  }
  for (const e of s.events) if (dist(e.x === undefined ? p : e, p) < HEARS) { if (e.type === 'strike' && STRUCK[e.kind]) learn(s, STRUCK[e.kind], e); else if (e.type === 'shoot') learn(s, 'shot', e); }
}

// ---- saying it back
function say(s, what, input) {
  const K = s.kit, p = s.player, L = charm(s, 'mockery'), hard = strength(s) * (1 + 0.3 * L) * (1 + 0.1 * K.streak), a = Math.atan2(p.aimX, p.aimZ);
  emit(s, 'say', { what, x: p.x, z: p.z, dx: p.aimX, dz: p.aimZ });
  p.facing = a; s._throwFace = 0.3;
  if (what === 'charge') { K.say = { what, t: 0, dx: p.aimX, dz: p.aimZ, met: new Set(), hard }; p.dashing = false; return; }
  if (what === 'shot') {
    const n = 5 + 2 * L;
    for (let i = 0; i < n; i++) { const g = a + (i - (n - 1) / 2) * 0.16; addShot(s, 'feather', p.x, p.z, Math.sin(g) * 19, Math.cos(g) * 19, { hostile: false, life: 0.7, radius: 0.6, damage: hard * 1.05 }); }
    for (const e of around(s, p.x, p.z, 1.5)) if (s.fighting) blow(s, [[e, 1]], { x: p.x, z: p.z, damage: hard, soft: true });
    return;
  }
  const slam = what === 'slam', d = slam ? clamp(input.ad || 4, 0, 6.5) : 0, x = p.x + p.aimX * d, z = p.z + p.aimZ * d, r = slam ? 3.5 : 4.4;
  const list = around(s, x, z, r);
  emit(s, 'said', { what, x, z, radius: r, count: list.length });
  blow(s, list.map((e) => [e, 1]), { x, z, damage: hard * (slam ? 2.3 : 1.9), stun: slam ? 1 : 0.7, push: slam ? 3 : 7, stagger: 0.12 });
}
function charging(s, dt) {
  const K = s.kit, q = K.say, p = s.player;
  q.t += dt; p.zipping = true; s._zip = { x: p.x, z: p.z, t: 0.05 }; p.invuln = Math.max(p.invuln, 0.25);
  p.x += q.dx * 27 * dt; p.z += q.dz * 27 * dt; clampArena(s, p, 0.5); p.facing = Math.atan2(q.dx, q.dz);
  const hits = awake(s).filter((e) => !q.met.has(e.uid) && dist(e, p) < e.radius + 1.35);
  for (const e of hits) q.met.add(e.uid);
  if (hits.length) blow(s, hits.map((e) => [e, 1]), { x: p.x - q.dx, z: p.z - q.dz, damage: q.hard * 2, stun: 0.8, push: 6, count: q.met.size, stagger: 0.12 });
  if (!s.fighting) return;
  if (q.t >= 0.32) { K.say = null; p.zipping = false; emit(s, 'said', { what: 'charge', x: p.x, z: p.z, radius: 1.5, count: q.met.size }); }
}

export function update(s, input, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player;
  tickProps(s, dt);
  K.gap = T.beat; K.early = 0.17 * (1 + 0.35 * charm(s, 'goodear')) * (s.assist ? 1.1 : 1); K.room = 1 + charm(s, 'longmemory');
  K.cd = Math.max(0, K.cd - dt); K._quiet = Math.max(0, K._quiet - dt); K._press = Math.max(0, K._press - dt);
  const down = !!input.throw, pressed = down && !K._was; K._was = down;
  if (!s.fighting) { if (K.say || K.streak || K.heard.length) reset(s); K.beat = null; return; }
  if (K.beat !== null) { K.beat += dt; if (K.beat > K.gap + K.early) { if (K.streak) emit(s, 'offbeat', { x: p.x, z: p.z }); K.beat = null; K.streak = 0; } }
  listen(s);
  if (K.say) { charging(s, dt); return; }
  if (K.say2 > 0 && (K.say2 -= dt) <= 0) {
    const r = T.range * 0.9, list = around(s, p.x, p.z, r);
    emit(s, 'squawk', { x: p.x, z: p.z, dx: p.aimX, dz: p.aimZ, range: r, arc: 6.29, streak: 2, on: true, lost: false, count: list.length });
    blow(s, list.map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 1.5, soft: true }); if (!s.fighting) return;
  }
  if (pressed) K._press = 0.12;
  // Held down it goes on calling, but never on the beat.
  if ((K._press > 0 || (down && K.beat === null)) && K._quiet <= 0) { K._press = 0; call(s); if (!s.fighting) return; }
  if (input.pull) s._pullBuf = 0.3;
  if (s._pullBuf > 0) {
    s._pullBuf -= dt;
    if (K.cd > 0) return;
    s._pullBuf = 0; K.cd = K.cdMax = SAY;
    const list = K.heard.length ? K.heard : [null]; K.heard = [];
    for (const what of [...list].sort((a) => (a === 'charge' ? 1 : -1))) {
      if (what) say(s, what, input);
      else { // nothing to say back: a flap, to make room
        const near = around(s, p.x, p.z, 3); emit(s, 'say', { what: 'flap', x: p.x, z: p.z, dx: p.aimX, dz: p.aimZ });
        blow(s, near.map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.9, push: 7, stun: 0.4, soft: true });
      }
      if (!s.fighting) return;
    }
    if (charm(s, 'gossip')) for (const q of s.props) if (q.kind === 'chime' && q._arena === s.arena) { goOff(s, q); if (!s.fighting) return; }
  }
}
