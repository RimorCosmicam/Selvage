// The Hermit Crab: the shell it lives in is its weapon, and there are four sorts. Each cracks as it is used. A cracked one, thrown,
// goes off hardest; one that is used too long breaks round its ears, and it stands there with nothing on.
import { NEEDLES } from '../defs.js';
import { angleDiff, charm, clamp, dist, emit, segDist, shuffle } from '../util.js';
import { pinRing } from '../combat.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, might } from './common.js';
import { fullProps, goOff, standing, tickProps } from './pets.js';

export const SHELLS = ['conch', 'auger', 'scallop', 'urchin'];
// What each does: how hard, how often, how fast it cracks.
const DO = {
  conch: { share: 0.95, cd: 0.5, wear: 0.1, far: 5.6, arc: 1.25, push: 6 }, auger: { share: 1.2, cd: 0.52, wear: 0.105, far: 9.5, wide: 1.2, push: 2 },
  scallop: { share: 0.72, cd: 0.27, wear: 0.055, far: 3.5, arc: 2.5, push: 2.5 }, urchin: { share: 1.05, cd: 0.6, wear: 0.11, far: 8, r: 2, push: 3 },
  bare: { share: 0.55, cd: 0.24, wear: 0, far: 2.6, arc: 1.7, push: 1 },
};
const FIND = 3.6;
export const create = (s) => { const K = { shell: 'conch', wear: 0, next: ['auger', 'scallop'], room: 3, find: 0, thrown: [], wait: 0, bare: 0, cd: 0, cdMax: 0.6, slow: 1, act: 0, safe: true, _n: 0, _bag: [], _late: [], _ids: 0 }; return K; };
export function reset(s) { const K = s.kit; Object.assign(K, { thrown: [], wait: 0, cd: 0, _late: [], bare: 0 }); if (!K.shell) wearNext(s, true); while (K.next.length < 2) K.next.push(another(s)); fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'sharpclaws');
function another(s) { const K = s.kit; if (!K._bag.length) K._bag = shuffle(s, [...SHELLS]); if (K._bag.at(-1) === (K.next.at(-1) ?? K.shell)) K._bag.unshift(K._bag.pop()); return K._bag.pop(); }
function wearNext(s, quiet = false) {
  const K = s.kit; K.shell = K.next.shift() ?? null; K.wear = 0; K.bare = 0; if (!K.shell) { K.bare = 0.01; return; }
  K.safe = !!charm(s, 'housewarming'); if (!quiet) emit(s, 'moveIn', { x: s.player.x, z: s.player.z, kind: K.shell });
}
/** The first hit in a new house. */
export function shield(s) { const K = s.kit; if (!K.safe || !charm(s, 'housewarming') || !K.shell) return false; K.safe = false; emit(s, 'shellHolds', { x: s.player.x, z: s.player.z }); return true; }

function burst(s, x, z, share, r) {
  r *= 1 + 0.2 * charm(s, 'brokenpieces'); const hit = around(s, x, z, r);
  emit(s, 'shellBurst', { x, z, radius: r, count: hit.length, hard: share });
  if (charm(s, 'shrapnel')) pinRing(s, x, z, 10, 9);
  blow(s, hit.map((e) => [e, 1]), { x, z, damage: strength(s) * share, stun: 0.7, push: 6, stagger: 0.15 }); if (!s.fighting) return;
  for (const o of standing(s)) if (dist(o, { x, z }) < r + o.radius) { goOff(s, o); if (!s.fighting) return; }
}
function use(s, kind, at, share = 1) {
  const D = DO[kind], { x, z, ax, az, ad } = at, face = Math.atan2(ax, az), inCone = (e, more = 0) => { const dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz); return d < D.far + e.radius + more && (d < 1 + e.radius || Math.abs(angleDiff(Math.atan2(dx, dz), face)) < D.arc / 2 + e.radius / Math.max(1, d)); };
  let test, ev = { x, z, dx: ax, dz: az, kind, again: share < 1 };
  if (kind === 'auger') { const x2 = x + ax * D.far, z2 = z + az * D.far; test = (e) => segDist(e.x, e.z, x, z, x2, z2) < D.wide / 2 + e.radius; Object.assign(ev, { x2, z2 }); }
  else if (kind === 'urchin') { const c = { x: x + ax * clamp(ad, 1.5, D.far), z: z + az * clamp(ad, 1.5, D.far) }; clampArena(s, c, 0.4); test = (e) => dist(e, c) < D.r + e.radius; Object.assign(ev, { x2: c.x, z2: c.z, radius: D.r }); }
  else test = inCone;
  const hit = awake(s).filter(test); s.kit._n = hit.length; ev.count = hit.length; emit(s, 'shellUse', ev);
  blow(s, hit.map((e) => [e, 1]), { x: ev.radius ? ev.x2 : x, z: ev.radius ? ev.z2 : z, damage: strength(s) * D.share * share, push: D.push, stun: kind === 'conch' ? 0.35 : 0, soft: true, gentle: hit.length < 3, stagger: 0.05 }); if (!s.fighting) return;
  for (const o of standing(s)) if (test(o)) { goOff(s, o); if (!s.fighting) return; }
}

export function update(s, input, dt) {
  const K = s.kit, p = s.player, T = NEEDLES[s.needleId]; K.room = 3 + charm(s, 'squatter');
  tickProps(s, dt); K.cd = Math.max(0, K.cd - dt); K.wait = Math.max(0, K.wait - dt); K.act = Math.max(0, K.act - dt * 4);
  if (K.next.length < K.room) { K.find += dt / (FIND * 0.7 ** charm(s, 'nextdoor')); if (K.find >= 1) { K.find = 0; K.next.push(another(s)); emit(s, 'shellFound', { x: p.x, z: p.z, kind: K.next.at(-1) }); } } else K.find = 0;
  if (!K.shell) { K.bare += dt; if (K.next.length && K.bare > 0.9) wearNext(s); }
  K.slow = K.shell ? 1.1 : 1.42;
  if (!s.fighting) { K.thrown = []; K._late = []; if (!K.shell && K.next.length) wearNext(s, true); K.slow = 1; return; }
  for (const q of [...K.thrown]) {
    q.t = Math.min(1, q.t + dt / q.dur); q.x = q.fx + (q.tx - q.fx) * q.t; q.z = q.fz + (q.tz - q.fz) * q.t; q.y = 0.8 + Math.sin(q.t * Math.PI) * 1.6;
    if (q.t < 1 && !around(s, q.x, q.z, 0.3).length) continue;
    K.thrown.splice(K.thrown.indexOf(q), 1); burst(s, q.x, q.z, T.crack * (0.5 + 0.8 * q.wear), 2.3 + 0.7 * q.wear); if (!s.fighting) return;
  }
  for (const q of [...K._late]) if ((q.t -= dt) <= 0) { K._late.splice(K._late.indexOf(q), 1); use(s, q.kind, q.at, 0.4); if (!s.fighting) return; }
  if (input.throw && !p.dashing) {
    p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.12;
    if (K.wait <= 0) {
      const kind = K.shell ?? 'bare', D = DO[kind], at = { x: p.x, z: p.z, ax: p.aimX, az: p.aimZ, ad: input.ad || 5 }; K.wait = D.cd; K.act = 1;
      use(s, kind, at); if (!s.fighting) return;
      if (K.shell && charm(s, 'seaecho')) K._late.push({ t: 0.3, kind, at });
      // It only wears when it hits something.
      if (K.shell && K._n) { const was = K.wear; K.wear += D.wear / (T.wear * (1 + 0.3 * charm(s, 'hardshell'))); if (was < 0.7 && K.wear >= 0.7) emit(s, 'shellCracks', { x: p.x, z: p.z }); }
      if (K.wear >= 1) { const k = K.shell; K.shell = null; K.wear = 0; K.bare = 0.01; K.safe = false; emit(s, 'shellBreaks', { x: p.x, z: p.z, kind: k }); burst(s, p.x, p.z, T.crack * 0.7, 2.6); if (!s.fighting) return; }
    }
  }
  if (input.pull) s._pullBuf = 0.25;
  if (s._pullBuf > 0) {
    s._pullBuf -= dt;
    if (K.cd <= 0) {
      s._pullBuf = 0; K.cd = K.cdMax;
      if (K.shell) {
        const d = clamp(input.ad || 6, 1.5, 9.5), to = { x: p.x + p.aimX * d, z: p.z + p.aimZ * d }; clampArena(s, to, 0.4);
        K.thrown.push({ id: ++K._ids, kind: K.shell, wear: charm(s, 'collector') ? 1 : K.wear, x: p.x, z: p.z, y: 0.8, fx: p.x, fz: p.z, tx: to.x, tz: to.z, t: 0, dur: Math.max(0.14, d / 21) });
        emit(s, 'shellThrown', { x: p.x, z: p.z, kind: K.shell, wear: K.wear }); wearNext(s);
      } else if (K.next.length) wearNext(s);
      else { emit(s, 'snapsBoth', { x: p.x, z: p.z, radius: 2.4 }); blow(s, around(s, p.x, p.z, 2.4).map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.6, stun: 0.3, push: 6, soft: true }); }
    }
  }
}
