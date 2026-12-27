// The Astronaut: a tiny star dropped on the floor pulls enemies into orbit and burns them as they go round. Held, it drifts to the cursor
// and picks up more. The other button lets it collapse: the more that went round it, the bigger the bang.
import { NEEDLES } from '../defs.js';
import { TAU, charm, clamp, dist, emit } from '../util.js';
import { addShot } from '../combat.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, might, power } from './common.js';
import { fullProps, goOff, standing, tickProps } from './pets.js';

const FAR = 8, CD = 0.85, STEER = 5.2;
export const create = () => ({ stars: [], room: 1, cd: 0, cdMax: CD, shove: 0, light: 0, pull: 4.4, slow: 1, _was: false });
export function reset(s) { Object.assign(s.kit, { stars: [], cd: 0, shove: 0, light: 0, slow: 1 }); fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'corona');
export const pullOf = (s) => NEEDLES[s.needleId].pull * (1 + 0.18 * charm(s, 'gravity'));
const boomOf = (s, n) => (2.5 + 0.17 * Math.min(8, n)) * (1 + 0.25 * charm(s, 'collapse'));
const spot = (s, input) => { const p = s.player, d = clamp(input.ad || 5, 0.5, FAR), at = { x: p.x + p.aimX * d, z: p.z + p.aimZ * d }; clampArena(s, at, 1); return at; };

function drop(s, input) {
  const K = s.kit, p = s.player, at = spot(s, input);
  K.stars.push({ x: at.x, z: at.z, age: 0, n: 0, spin: 0, _tick: 0.3, dying: 0 });
  K.cd = K.cdMax = CD * (1 - 0.15 * charm(s, 'longburn'));
  p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.2;
  emit(s, 'starDrop', { x: at.x, z: at.z, radius: K.pull });
}
function burst(s, q, share) {
  const K = s.kit, p = s.player, grown = 0.4 + 0.6 * Math.min(1, q.age / 1.1), r = boomOf(s, q.n) * (0.6 + 0.4 * grown), list = around(s, q.x, q.z, r);
  K.stars.splice(K.stars.indexOf(q), 1); K.cd = Math.max(K.cd, 0.4);
  emit(s, 'starCollapse', { x: q.x, z: q.z, radius: r, n: q.n, count: list.length, weak: share < 1 });
  if (share >= 1 && charm(s, 'weightless')) { p.invuln = Math.max(p.invuln, 1.5); K.light = 1.5; }
  blow(s, list.map((e) => [e, 1]), { x: q.x, z: q.z, damage: strength(s) * share * grown * (0.75 + 0.27 * Math.min(8, q.n)), stun: 0.9 * grown, push: 7, stagger: 0.14 * grown });
  if (!s.fighting) return;
  for (const o of standing(s)) if (dist(o, q) < r + o.radius) { goOff(s, o); if (!s.fighting) return; }
  if (charm(s, 'galaxy')) for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; addShot(s, 'starlet', q.x, q.z, Math.sin(a) * 13, Math.cos(a) * 13, { hostile: false, life: 0.9, radius: 0.7, damage: strength(s) * 0.45 }); }
}

function shine(s, q, dt, L) {
  const T = NEEDLES[s.needleId], r = s.kit.pull;
  q.age += dt; q.spin += dt * 2.2;
  let n = 0; const near = [];
  for (const e of awake(s)) {
    const d = dist(e, q) || 0.01; if (d > r + e.radius) continue;
    near.push(e); n += e._def.boss ? 2 : e._def.heavy ? 1.5 : 1;
    if (e._def.boss) continue;
    // Round and round, a little closer each time.
    const ux = (e.x - q.x) / d, uz = (e.z - q.z) / d, w = e._def.heavy ? 0.4 : 1, want = 1.5 + e.radius, inward = clamp((d - want) * 3.2, -3, 5.5) * w, round = (5.2 / (0.7 + d * 0.22)) * w;
    e.x += (-ux * inward + uz * round) * dt; e.z += (-uz * inward - ux * round) * dt; clampArena(s, e, e.radius);
    e.orbit = 0.15; if (w === 1 && d < r * 0.8) e.stun = Math.max(e.stun, 0.12); else e._stuck = Math.max(e._stuck || 0, 0.12);
  }
  q.n = n;
  if ((q._tick -= dt) <= 0) {
    q._tick = 0.4;
    if (near.length) blow(s, near.map((e) => [e, 1]), { x: q.x, z: q.z, damage: T.heat * might(s, 'corona') * (1 + 0.45 * charm(s, 'fusioncore')), soft: true, gentle: true, stagger: 0.03 });
    if (!s.fighting) return;
    for (const o of standing(s)) if (dist(o, q) < 1.2 + o.radius) { goOff(s, o); if (!s.fighting) return; }
  }
  if (q.age > T.life * L) burst(s, q, 0.5);
}

export function update(s, input, dt) {
  const K = s.kit, p = s.player;
  tickProps(s, dt);
  K.cd = Math.max(0, K.cd - dt); K.shove = Math.max(0, K.shove - dt); K.light = Math.max(0, K.light - dt); K.slow = K.light > 0 ? 1.3 : 1;
  K.room = charm(s, 'binary') ? 2 : 1; K.pull = pullOf(s);
  for (const e of s.enemies) if (e.orbit > 0) e.orbit = Math.max(0, e.orbit - dt);
  const down = !!input.throw, pressed = down && !K._was; K._was = down;
  if (!s.fighting) { K.stars = []; K.cd = 0; return; }
  // The newest star follows the cursor for as long as the button is held.
  const q = K.stars.at(-1);
  if ((pressed || (down && !q)) && K.stars.length < K.room && K.cd <= 0) drop(s, input);
  else if (down && q && !q.dying) { const to = spot(s, input), d = dist(to, q); if (d > 0.15) { const m = Math.min(d, STEER * dt); q.x += ((to.x - q.x) / d) * m; q.z += ((to.z - q.z) / d) * m; } s._throwFace = 0.08; }
  for (const o of [...K.stars]) {
    if (o.dying > 0) {
      for (const e of awake(s)) if (!e._def.heavy) { const d = dist(e, o) || 1, m = Math.min(d - 0.5, 26 * dt); if (d > 1) { e.x += ((o.x - e.x) / d) * m; e.z += ((o.z - e.z) / d) * m; e.stun = Math.max(e.stun, 0.2); } }
      o.n = Math.max(o.n, around(s, o.x, o.z, 3).length); if ((o.dying -= dt) <= 0) burst(s, o, 1);
    } else shine(s, o, dt, 1 + 0.3 * charm(s, 'longburn'));
    if (!s.fighting) return;
  }
  if (input.pull) s._pullBuf = 0.25;
  if (s._pullBuf > 0) {
    s._pullBuf -= dt;
    if (K.stars.length) { s._pullBuf = 0; for (const o of [...K.stars]) { if (o.dying) continue; if (charm(s, 'blackhole')) { o.dying = 0.4; emit(s, 'blackhole', { x: o.x, z: o.z }); } else burst(s, o, 1); if (!s.fighting) return; } } else if (K.shove <= 0) {
      s._pullBuf = 0; K.shove = 1.4; const near = around(s, p.x, p.z, 2.8);
      emit(s, 'thruster', { x: p.x, z: p.z, radius: 2.8 });
      blow(s, near.map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.4, stun: 0.4, push: 8, soft: true });
    }
  }
}
