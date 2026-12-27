// The Iguana: cracks its tail like a whip. The very tip hits four times as hard, so distance is everything.
// The other button drops the tail: enemies go after it while it wriggles, then it bursts, and a longer one grows back.
import { NEEDLES } from '../defs.js';
import { angleDiff, charm, clamp, dist, emit } from '../util.js';
import { clampArena } from '../layout.js';
import { field } from '../rules.js';
import { around, awake, blow, might } from './common.js';
import { fullProps, goOff, tickProps, touching } from './pets.js';

const WIND = 0.13, TIP = 4, GROW = 4;
export const RUN = 5; // tips in a row that still make it harder
export const create = (s) => ({ cd: 0, cdMax: 0.55, crack: null, reach: NEEDLES[s.needleId].reach, edge: 1.2, grown: 1, longer: 0, drops: [], slow: 1, drop: 0, run: 0, _press: 0 });
export function reset(s) { Object.assign(s.kit, { cd: 0, crack: null, grown: 1, longer: 0, drops: [], drop: 0, run: 0, _press: 0 }); s.decoy = null; fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'snap');

function land(s, q) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player, whole = K.grown >= 1, round = whole && charm(s, 'dragon'), arc = round ? Math.PI * 2 : T.arc;
  const reach = whole ? K.reach : 2 + (K.reach - 2) * 0.35 * K.grown, a = Math.atan2(q.dx, q.dz);
  const hits = [];
  let tips = 0, tx = p.x + q.dx * reach, tz = p.z + q.dz * reach;
  for (const e of awake(s)) {
    const d = dist(e, p);
    if (d > reach + e.radius || (!round && Math.abs(angleDiff(Math.atan2(e.x - p.x, e.z - p.z), a)) > arc / 2 + (e.radius / Math.max(1, d)) * 0.7)) continue;
    // The tip: its outer edge, measured to the middle of whoever stands there.
    const tip = whole && d > reach - K.edge - e.radius * 0.35;
    if (tip) { tips++; tx = e.x; tz = e.z; }
    hits.push([e, tip ? TIP : 1]);
  }
  // One tip after another: harder each time. A crack that only catches air, or the wrong part of the tail, starts it over.
  const run = 1 + 0.25 * K.run;
  if (whole) K.run = tips ? Math.min(RUN, K.run + 1) : 0;
  emit(s, 'crack', { run: K.run, x: p.x, z: p.z, dx: q.dx, dz: q.dz, reach, arc, tips, count: hits.length, tx, tz, whole });
  // A tip that lands stuns; the rest of the tail only stings.
  const damage = strength(s) * (whole ? 1 : 0.75);
  blow(s, hits.filter(([, k]) => k > 1), { x: p.x, z: p.z, damage: damage * run, stun: 0.55, push: 2, soft: tips < 3, stagger: 0.07 });
  if (!s.fighting) return;
  blow(s, hits.filter(([, k]) => k === 1), { x: p.x, z: p.z, damage, push: 3.5, soft: true, stagger: 0.03 });
  if (!s.fighting) return;
  if (tips && charm(s, 'thunder')) {
    emit(s, 'thunder', { x: tx, z: tz, radius: 2.4 });
    blow(s, around(s, tx, tz, 2.4).map((e) => [e, 1]), { x: tx, z: tz, damage: strength(s) * 1.1, stun: 0.3, soft: true }); if (!s.fighting) return;
  }
  for (const o of touching(s, p.x + q.dx * (reach - 0.7), p.z + q.dz * (reach - 0.7), 1.3)) { goOff(s, o, 1.3); if (!s.fighting) return; }
}

function dropTail(s) {
  const K = s.kit, p = s.player, L = charm(s, 'lure'), n = charm(s, 'hydra') ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const a = Math.atan2(-p.aimX, -p.aimZ) + (n > 1 ? (i ? 0.9 : -0.9) : 0), d = { x: p.x + Math.sin(a) * (n > 1 ? 2.2 : 0.7), z: p.z + Math.cos(a) * (n > 1 ? 2.2 : 0.7), vx: 0, vz: 0, t: 0, life: 2.4 * (1 + 0.25 * L), radius: 3.1 * (1 + 0.2 * L), long: K.longer };
    clampArena(s, d, 0.8); K.drops.push(d);
    emit(s, 'dropTail', { x: d.x, z: d.z, life: d.life });
  }
  K.grown = 0; K.crack = null;
  if (charm(s, 'camouflage')) p.invuln = Math.max(p.invuln, 1.5);
}

export function update(s, input, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player;
  tickProps(s, dt);
  K.reach = T.reach * (1 + 0.12 * charm(s, 'longtail')) * (1 + 0.07 * K.longer); K.edge = T.edge * (1 + 0.35 * charm(s, 'splittip'));
  K.cd = Math.max(0, K.cd - dt); K._press = Math.max(0, K._press - dt);
  if (!s.fighting) { if (K.drops.length || K.grown < 1 || K.longer) reset(s); K.crack = null; return; }
  if (K.grown < 1) {
    K.grown = Math.min(1, K.grown + (dt / T.regrow) * (1 + 0.3 * charm(s, 'regrow')));
    if (K.grown >= 1) { K.longer = Math.min(GROW, K.longer + 1); emit(s, 'grown', { x: p.x, z: p.z, longer: K.longer }); }
  }
  K.slow = K.drops.length && charm(s, 'camouflage') ? 1.3 : K.crack ? 0.6 : 1;
  for (const d of [...K.drops]) {
    d.t += dt;
    const f = field(s, d.x, d.z); d.x += f.x * 0.5 * dt; d.z += f.z * 0.5 * dt; clampArena(s, d, 0.8);
    if (d.t < d.life) continue;
    K.drops.splice(K.drops.indexOf(d), 1);
    const list = around(s, d.x, d.z, d.radius);
    emit(s, 'tailBurst', { x: d.x, z: d.z, radius: d.radius, count: list.length });
    blow(s, list.map((e) => [e, 1]), { x: d.x, z: d.z, damage: strength(s) * 3.1 * (1 + 0.3 * charm(s, 'lure')) * (1 + 0.1 * d.long), stun: 1, push: 6, stagger: 0.12 });
    if (!s.fighting) return;
  }
  // Whoever is closest to a dropped tail goes for it: foes.js asks for this.
  s.decoy = K.drops[0] ?? null;
  if (input.throw) K._press = 0.1;
  if (K._press > 0 && K.cd <= 0 && !K.crack && !p.zipping) {
    K._press = 0; K.crack = { t: 0, dx: p.aimX, dz: p.aimZ }; K.cd = K.cdMax = T.cd * (K.grown < 1 ? 0.8 : 1); p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.3;
    emit(s, 'swish', { x: p.x, z: p.z, dx: p.aimX, dz: p.aimZ });
  }
  if (K.crack && (K.crack.t += dt) >= WIND) { const q = K.crack; K.crack = null; land(s, q); if (!s.fighting) return; }
  if (input.pull) s._pullBuf = 0.3;
  if (s._pullBuf > 0) { s._pullBuf -= dt; if (K.grown >= 1) { s._pullBuf = 0; dropTail(s); } }
}
