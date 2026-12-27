// The Snow Globe: tips the whole floor toward the cursor. Enemies and a snowball slide that way, and crash.
// The longer the slide, the harder the crash, and after a crash, swinging the floor back the other way hits harder still.
// Held one way for too long, it sinks back. The other button turns the world over: everything floats up, then drops at once.
import { NEEDLES } from '../defs.js';
import { charm, clamp, dist, emit, uid } from '../util.js';
import { clampArena } from '../layout.js';
import { icy } from '../rules.js';
import { around, awake, blow, interrupt, might, propMight, react } from './common.js';

const DRAG = 1.1, STEEP = 22; // what slows a slide, and how fast it builds up
const BUMP = 3.4; // slower than this, things only lean on each other
const GRIP = 1.6; // seconds an enemy holds on, against the way it has just crashed
const RISE = 0.35, DROP = 0.2, HIGH = 3.1, SMALL = 0.38, FULL = 1.25;
export const create = (s) => ({ on: false, x: 0, z: 0, power: 0, cd: 0, cdMax: NEEDLES[s.needleId].rest, turn: null, balls: [], best: 0, slow: 1, swing: 0, steady: 1, _held: 0, _hit: false, _off: 0, _dx: 0, _dz: 0, _wait: 0, _cut: 0 });
export function reset(s) {
  const K = s.kit;
  for (const e of s.enemies) if (e.floats) drop(e);
  Object.assign(K, { on: false, x: 0, z: 0, power: 0, turn: null, balls: [], best: 0, slow: 1, swing: 0, steady: 1, _held: 0, _wait: 0, cd: Math.min(K.cd, 1) });
  for (const q of s.props) if (q.kind === 'drift') q.empty = 0;
}
const drop = (e) => { e.floats = false; e._pull = null; e.y = e._def.fly ?? 0; e._vy = 0; };
const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'steep');
const HOLD = 1.5, SINK = 0.6, SWING = 0.5, MOST = 1.5; // seconds it stays up, and sinks; what each swing back adds
const weight = (e) => (e._def.boss ? 0 : e._def.heavy ? 0.3 : e.elite ? 0.7 : 1);

// Something slid into something. `hits` are those that met; whoever stands close is hurt as well.
function crash(s, x, z, speed, hits, kind, more = 1) {
  const K = s.kit, wide = 1.1 * (1 + 0.3 * charm(s, 'pileup')), k = clamp(speed / 9, 0.3, 1.8) ** 1.8;
  const list = [...hits, ...around(s, x, z, wide).filter((e) => !hits.some(([q]) => q === e)).map((e) => [e, 0.5])];
  emit(s, 'tumble', { x, z, count: list.length, speed, kind });
  if (speed > 5) K._hit = true;
  K.cd = Math.max(0, K.cd - 0.12 * (1 + charm(s, 'shaken')));
  blow(s, list, { x, z, damage: strength(s) * (1 + K.swing) * k * more * (1 + 0.15 * charm(s, 'pileup')), stun: 0.45, soft: speed < 8, stagger: 0.06 });
}

// The floor swings over to where the player points, and back when the button is let go.
function tip(s, input, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player;
  if (K.on) {
    // Back the other way: a fresh start, and harder than before.
    if (K._held === 0 && K._off > 0.5) { K.swing = 0; K._dx = p.aimX; K._dz = p.aimZ; }
    const same = p.aimX * K._dx + p.aimZ * K._dz;
    if (same < 0.35) {
      // Straight back after a crash builds it up; waving the floor about loses it.
      if (same < -0.5 && K._hit && K._held > 0.45) { K.swing = Math.min(MOST, K.swing + SWING); emit(s, 'rock', { x: p.x, z: p.z, dx: p.aimX, dz: p.aimZ, swing: K.swing / MOST }); } else K.swing = Math.max(0, K.swing - SWING);
      K._held = 0; K._hit = false; K._dx = p.aimX; K._dz = p.aimZ;
    }
    if (K._held > HOLD + SINK) K.swing = 0;
    K._held += dt; K._off = 0;
  } else { K._off += dt; if (K._off > 0.35) K._held = 0; }
  K.steady = 1 - clamp((K._held - HOLD) / SINK, 0, 1);
  const reach = (0.35 + 0.65 * K.steady) * (input.ad > 0 ? clamp(input.ad / 3.5, 0.45, 1) : 1), on = K.on, go = on ? T.tip : 4.5;
  const dx = (on ? p.aimX * reach : 0) - K.x, dz = (on ? p.aimZ * reach : 0) - K.z, d = Math.hypot(dx, dz), m = Math.min(d, go * dt);
  if (d > 1e-5) { K.x += (dx / d) * m; K.z += (dz / d) * m; }
  K.power = Math.min(1, Math.hypot(K.x, K.z));
}

// The enemies' own shoves (_kx, _kz) carry the slide, so that foes.js moves them; here they only gather speed and meet things.
function slide(s, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], a = s.layout.arenas[s.arena], ice = icy(s);
  const fast = T.steep * (1 + 0.2 * charm(s, 'slippery')) * (ice ? 1.25 : 1), list = awake(s).filter((e) => !e._pull);
  if (ice && K.power > 0.5) react(s, 'ice');
  const cuts = [];
  for (const e of list) {
    e._grip = Math.max(0, (e._grip || 0) - dt);
    const w = weight(e);
    if (!w) continue;
    const held = !ice && e._grip > 0 && e._gx * K.x + e._gz * K.z > 0.4 * K.power;
    if (K.power > 0.12 && !held) {
      const keep = Math.exp(((ice ? 1.7 : 6) - DRAG) * dt); // foes.js slows every shove; on a tipped floor most of it stays
      const g = gutter(s, e), go = STEEP * fast * slip(e) * dt;
      e._kx = e._kx * keep + g.x * go; e._kz = e._kz * keep + g.z * go;
    }
    const v = Math.hypot(e._kx, e._kz);
    if (v > 16) { e._kx *= 16 / v; e._kz *= 16 / v; }
    if (v > 4.5 && K.power > 0.12) { if (e._st !== 'move' || e.stun < 0.12) interrupt(s, e); e.stun = Math.max(e.stun, 0.12); if (charm(s, 'blizzard')) cuts.push([e, 1]); }
  }
  if (cuts.length && (K._cut -= dt) <= 0) { K._cut = 0.25; blow(s, cuts, { x: cuts[0][0].x, z: cuts[0][0].z, damage: strength(s) * 0.16, soft: true, stagger: 0, gentle: true }); if (!s.fighting) return; }
  const live = (e) => e.hp > 0 && s.enemies.includes(e);
  // Into each other, or into something that does not budge.
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const e = list[i], q = list[j];
    if (!live(e) || !live(q)) continue;
    const dx = q.x - e.x, dz = q.z - e.z, d = Math.hypot(dx, dz) || 1;
    if (d > (e.radius + q.radius) * 1.1) continue;
    const nx = dx / d, nz = dz / d, we = weight(e), wq = weight(q), v = (e._kx - q._kx) * nx + (e._kz - q._kz) * nz;
    if (v < BUMP || Math.abs(e.y - q.y) > 2) continue;
    // They trade what speed they had.
    if (we && wq) { e._kx -= nx * v * 0.8; e._kz -= nz * v * 0.8; q._kx += nx * v * 0.8; q._kz += nz * v * 0.8; } else { const o = we ? e : q, k = we ? -1.35 : 1.35; o._kx += nx * v * k; o._kz += nz * v * k; grip(o, K); }
    crash(s, (e.x + q.x) / 2, (e.z + q.z) / 2, v, [[e, we ? 1 : 1.7], [q, wq ? 1 : 1.7]], 'pair');
    if (!s.fighting) return;
  }
  // Into the edge.
  for (const e of list) {
    if (!live(e)) continue;
    const dx = e.x - a.x, dz = e.z - a.z, d = Math.hypot(dx, dz) || 1, v = (e._kx * dx + e._kz * dz) / d;
    if (d < a.radius - e.radius - 0.08 || v <= 0) continue;
    if (v < BUMP) continue;
    e._kx -= (dx / d) * v * 1.25; e._kz -= (dz / d) * v * 1.25; grip(e, K);
    crash(s, e.x, e.z, v, [[e, 1.15]], 'edge');
    if (!s.fighting) return;
  }
}
// The floor dips along the line through the doll, so that whatever slides also runs together.
const GUTTER = 0.9;
function gutter(s, o) {
  const K = s.kit, p = s.player, l = K.power || 1, ux = K.x / l, uz = K.z / l, side = (o.x - p.x) * uz - (o.z - p.z) * ux, k = clamp(-side / 2.5, -1, 1) * GUTTER * K.power;
  return { x: K.x + uz * k, z: K.z - ux * k };
}
// Small things slide ahead of big ones, and run into them.
const slip = (e) => (e._def.heavy ? 0.4 : e.elite ? 0.7 : 1.2 - 0.3 * ((e.uid * 0.618) % 1));
const grip = (e, K) => { const l = K.power || 1; e._grip = GRIP; e._gx = K.x / l; e._gz = K.z / l; };

const BALLS = (s) => 1 + charm(s, 'flurry');
const biggest = (s) => FULL * NEEDLES[s.needleId].ball * (1 + 0.1 * charm(s, 'packed'));
function snowballs(s, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player, a = s.layout.arenas[s.arena], top = biggest(s), ice = icy(s);
  K._wait -= dt;
  if (K.balls.length < BALLS(s) && K._wait <= 0) {
    K._wait = 0.9;
    const l = K.power > 0.1 ? K.power : 1, ux = K.power > 0.1 ? K.x / l : p.aimX, uz = K.power > 0.1 ? K.z / l : p.aimZ;
    const b = { uid: uid(s), x: p.x + ux * 0.9, z: p.z + uz * 0.9, vx: 0, vz: 0, y: 0, size: SMALL * T.ball, spin: 0, age: 0, _met: {} };
    clampArena(s, b, b.size); K.balls.push(b);
  }
  const fast = T.steep * (1 + 0.2 * charm(s, 'slippery')) * (ice ? 1.2 : 1);
  for (const b of [...K.balls]) {
    b.age += dt;
    if (K.turn) continue;
    const drag = K.power > 0.12 ? 0.9 : ice ? 0.8 : 2.4, keep = Math.exp(-drag * dt);
    const g = K.power > 0.12 ? gutter(s, b) : { x: 0, z: 0 };
    b.vx = b.vx * keep + g.x * STEEP * fast * 1.1 * dt; b.vz = b.vz * keep + g.z * STEEP * fast * 1.1 * dt;
    let v = Math.hypot(b.vx, b.vz); if (v > 14) { b.vx *= 14 / v; b.vz *= 14 / v; v = 14; }
    b.x += b.vx * dt; b.z += b.vz * dt; b.spin += (v / b.size) * dt;
    // It gathers snow as it goes.
    b.size = Math.min(top, b.size + v * dt * 0.034 * T.ball * (1 + 0.4 * charm(s, 'packed')));
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, out = (b.vx * dx + b.vz * dz) / d;
    if (d > a.radius - b.size) { clampArena(s, b, b.size); if (out > 0) { if (out > 5) emit(s, 'ballBounce', { x: b.x, z: b.z }); b.vx -= (dx / d) * out * 1.55; b.vz -= (dz / d) * out * 1.55; } }
    for (const q of s.props) if (q.kind === 'drift' && q._arena === s.arena && !(q.empty > 0) && dist(q, b) < q.radius + b.size) { useDrift(s, q); b.size = top; if (!s.fighting) return; }
    if (v < 2.2) continue;
    for (const e of awake(s)) {
      if (e._pull || dist(e, b) > e.radius + b.size + 0.1 || s.time < (b._met[e.uid] ?? 0)) continue;
      const boss = !weight(e), nx = (e.x - b.x) / (dist(e, b) || 1), nz = (e.z - b.z) / (dist(e, b) || 1);
      if (b.vx * nx + b.vz * nz <= 0) continue;
      b._met[e.uid] = s.time + 0.6;
      const hard = 0.2 + 1.8 * (b.size / FULL) ** 1.6;
      if (boss || (e._def.heavy && v > 5)) {
        // It bursts on whatever does not budge.
        if (v < 4) { b.vx -= nx * v; b.vz -= nz * v; continue; }
        const r = b.size + 1.2;
        K.balls.splice(K.balls.indexOf(b), 1); K._wait = 0.45;
        emit(s, 'ballBurst', { x: b.x, z: b.z, radius: r, size: b.size });
        crash(s, b.x, b.z, v, around(s, b.x, b.z, r).map((q) => [q, q === e ? 1.5 : 0.8]), 'ball', hard);
        break;
      }
      e._kx += b.vx * 0.55; e._kz += b.vz * 0.55; b.vx *= 0.86; b.vz *= 0.86;
      crash(s, e.x, e.z, v, [[e, 1]], 'ball', hard);
      if (!s.fighting) return;
    }
    if (!s.fighting) return;
  }
  K.best = K.balls.reduce((n, b) => Math.max(n, (b.size - SMALL * T.ball) / (top - SMALL * T.ball)), 0);
}

// A heap of loose snow: the ball that rolls through it is full at once, and the snow flies.
function useDrift(s, q) {
  const L = charm(s, 'drifts'), r = 3 * (1 + 0.15 * L);
  q.empty = 7;
  emit(s, 'drift', { x: q.x, z: q.z, radius: r });
  blow(s, around(s, q.x, q.z, r).map((e) => [e, 1]), { x: q.x, z: q.z, damage: strength(s) * 1.5 * (1 + 0.3 * L) * propMight(s), stun: 0.7, push: 5, anchored: true, soft: true });
}

function turnOver(s) {
  const K = s.kit, up = awake(s).filter((e) => !e._def.boss && !e._pull);
  K.turn = { t: 0, hang: 0.95 + 0.25 * charm(s, 'longfall'), n: up.length, down: false };
  K.cdMax = NEEDLES[s.needleId].rest * (1 - 0.2 * charm(s, 'shaken')); K.cd = K.cdMax;
  for (const e of up) { interrupt(s, e); e.floats = true; e._pull = { up: true }; e._kx = e._kz = 0; e._y0 = e.y; }
  for (const b of K.balls) b.vx = b.vz = 0;
  emit(s, 'overturn', { x: s.player.x, z: s.player.z, count: up.length });
}

function turning(s, dt) {
  const K = s.kit, q = K.turn, soft = charm(s, 'softfall');
  q.t += dt;
  if (soft) { s.player.invuln = Math.max(s.player.invuln, 0.12); for (const o of [...s.shots]) if (o.hostile) s.shots.splice(s.shots.indexOf(o), 1); }
  const top = HIGH + 0.6 * charm(s, 'longfall'), end = RISE + q.hang, up = q.t < end ? 1 - (1 - clamp(q.t / RISE, 0, 1)) ** 3 : 1 - clamp((q.t - end) / DROP, 0, 1) ** 2;
  const all = s.enemies.filter((e) => e.floats);
  // In the air nothing can hold on: the tilt carries it wherever it is wanted.
  for (const o of [...all, ...K.balls]) {
    const home = o._def?.fly ?? 0, bob = Math.sin(s.time * 3 + o.uid * 1.7) * 0.16 * up;
    o.y = home + (top - home * 0.5) * up + bob;
    if (q.t < end) { o.x += K.x * 6.5 * dt; o.z += K.z * 6.5 * dt; clampArena(s, o, o.radius ?? o.size); }
  }
  if (q.t < end + DROP) return;
  const built = 1 + K.swing;
  K.turn = null; K.swing = 0;
  for (const e of all) drop(e);
  for (const b of K.balls) b.y = 0;
  // Everything the swinging has built up comes down with them.
  const L = built * (1 + 0.3 * charm(s, 'longfall')), hits = all.map((e) => [e, 0.75 * (1 + 0.16 * Math.min(5, all.filter((o) => o !== e && dist(o, e) < 2.4).length)) * L]);
  // What stayed on the ground gets the snow, and whatever comes down next to it.
  for (const e of awake(s)) if (!e.floats && !all.includes(e)) hits.push([e, (1 + 0.2 * Math.min(4, all.filter((o) => dist(o, e) < 3.2).length)) * L]);
  const c = hits.length ? { x: hits.reduce((n, [e]) => n + e.x, 0) / hits.length, z: hits.reduce((n, [e]) => n + e.z, 0) / hits.length } : s.player;
  emit(s, 'landing', { x: c.x, z: c.z, count: hits.length, at: hits.map(([e]) => ({ x: e.x, z: e.z })) });
  blow(s, hits, { x: c.x, z: c.z, damage: strength(s), stun: 1.1, stagger: 0.12 });
  if (!s.fighting) return;
  for (const b of [...K.balls]) {
    const r = b.size + 1.3; emit(s, 'ballBurst', { x: b.x, z: b.z, radius: r, size: b.size });
    K.balls.splice(K.balls.indexOf(b), 1); K._wait = 0.5;
    blow(s, around(s, b.x, b.z, r).map((e) => [e, 1]), { x: b.x, z: b.z, damage: strength(s) * (0.5 + 1.4 * b.size), stun: 0.5, push: 3, soft: true });
    if (!s.fighting) return;
  }
  if (charm(s, 'whiteout')) for (const o of s.props) if (o.kind === 'drift' && o._arena === s.arena) { useDrift(s, o); if (!s.fighting) return; }
}

export function update(s, input, dt) {
  const K = s.kit, p = s.player;
  for (const q of s.props) if (q.empty > 0) q.empty = Math.max(0, q.empty - dt);
  K.cd = Math.max(0, K.cd - dt);
  if (!s.fighting) { K.on = false; tip(s, input, dt); if (K.turn || K.balls.length) reset(s); K.slow = 1; return; }
  K.on = !!input.throw && !p.zipping;
  K.slow = K.on ? 0.82 : 1;
  tip(s, input, dt);
  if (K.on) { p.facing = Math.atan2(p.aimX, p.aimZ); }
  if (input.pull) s._pullBuf = 0.25;
  if (s._pullBuf > 0) { s._pullBuf -= dt; if (K.cd <= 0 && !K.turn) { s._pullBuf = 0; turnOver(s); } }
  if (K.turn) { turning(s, dt); if (!s.fighting) return; }
  slide(s, dt);
  if (s.fighting) snowballs(s, dt);
}
