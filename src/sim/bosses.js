// Guardians. Each is a repeating list of moves per phase; moves are small objects with start/tick.
import { TAU, clamp, dist, emit, pick, rand, range, turn } from './util.js';
import { DEPTH, depth, DREAMS } from './defs.js';
import { addHazard, addShot, diff, dropHazards, spawnEnemy, wind } from './combat.js';
import { moveBy } from './foes.js';
import { callBolts, signalToll, signalTrain } from './rules.js';
import { meeting, openUp, placeWell, updateTrick } from './tricks.js';

const toDoll = (s, b) => Math.atan2(s.player.x - b.x, s.player.z - b.z);
const pause = (s) => diff(s).rest * depth(s, 'pause') * DREAMS[s.dream].calm * (s.knots >= 6 ? 0.55 : 1);
const inside = (s, x, z, m) => {
  const a = s.layout.arenas[s.arena], dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), k = d > a.radius - m ? (a.radius - m) / d : 1;
  return { x: a.x + dx * k, z: a.z + dz * k };
};
const ring = (s, b, w, at, radius) => addHazard(s, 'ring', b.uid, w, { x: at.x, z: at.z, radius });
const line = (s, b, x, z, ang, len, width, w, extra) =>
  addHazard(s, 'line', b.uid, w, { x, z, x2: x + Math.sin(ang) * len, z2: z + Math.cos(ang) * len, width, ...extra });

// Mark n strikes, one every `gap` seconds, then linger until the last has landed.
const volley = (anim, n, gap, windup, fire, after = 0.3) => ({
  start(s, b, d) { d.i = 0; d.next = 0; d.w = wind(s, windup); d.gap = gap * Math.min(1, depth(s, 'wind') * 1.05); },
  tick(s, b, d) {
    while (d.i < n && d.t >= d.next) { fire(s, b, d.i, d.w, d); d.i++; d.next += d.gap; }
    b.anim = anim; b.attackT = d.t < d.w ? clamp(d.t / d.w, 0.01, 1) : 0;
    return d.i >= n && d.t >= (n - 1) * d.gap + d.w + after;
  },
});
const drift = (dur, speed = 2.6, keep = 4) => ({
  tick(s, b, d, dt) {
    const a = toDoll(s, b), far = dist(b, s.player), k = far > keep + 1 ? 1 : far < keep - 1 ? -0.5 : 0, side = 0.4 * b._side;
    b.anim = 'move'; b.facing = turn(b.facing, a, 4 * dt);
    moveBy(s, b, Math.sin(a) * k + Math.cos(a) * side, Math.cos(a) * k - Math.sin(a) * side, speed, dt);
    return d.t >= dur * pause(s);
  },
});
// The opening: it takes more damage while it catches its breath.
const tired = (dur) => ({ tick(s, b, d) { b.anim = 'tired'; return d.t >= dur * pause(s); } });

const leap = (windup, r) => ({
  start(s, b, d) {
    const p = s.player, to = inside(s, p.x + p.vx * 0.12, p.z + p.vz * 0.12, b.radius);
    Object.assign(d, { w: wind(s, windup), x0: b.x, z0: b.z, x: to.x, z: to.z });
    b.facing = toDoll(s, b);
    ring(s, b, d.w, to, r);
  },
  tick(s, b, d) {
    const k = clamp((d.t / d.w - 0.35) / 0.65, 0, 1);
    b.anim = k > 0 ? 'leap' : 'crouch'; b.attackT = clamp(d.t / d.w, 0.01, 1);
    b.x = d.x0 + (d.x - d.x0) * k; b.z = d.z0 + (d.z - d.z0) * k; b.y = Math.sin(k * Math.PI) * 3.6;
    if (k < 1) return false;
    b.y = 0; b.attackT = 0;
    return d.t >= d.w + 0.22;
  },
});
const thump = (windup, r) => volley('thump', 1, 0, windup, (s, b, i, w) => ring(s, b, w, b, r));

// If its last jab misses a doll who stood close, the beak stays in the floor.
const stab = (n, gap, windup, fan = 1) => {
  const jabs = volley('stab', n, gap, windup, (s, b, i, w, d) => {
    b.facing = toDoll(s, b);
    if (i === n - 1) { d.near = dist(b, s.player) < 7; d.land = d.t + w; }
    for (let k = 0; k < fan; k++) line(s, b, b.x, b.z, b.facing + (k - (fan - 1) / 2) * 0.42, 19, 1.5, w);
  });
  return { start(s, b, d) { jabs.start(s, b, d); d.harm = s.stats.damageTaken; },
    tick(s, b, d) {
      const over = jabs.tick(s, b, d);
      if (d.near && d.t > d.land + 0.12 && s.stats.damageTaken === d.harm) { openUp(s, b); return false; }
      return over;
    } };
};
const gust = (windup) => volley('gust', 1, 0, windup, (s, b, i, w) => {
  b.facing = toDoll(s, b);
  addHazard(s, 'cone', b.uid, w, { x: b.x, z: b.z, facing: b.facing, arc: 1.5, radius: 9.5, _push: 11 });
}, 0.4);
// Glide to the far side of the doll.
const glide = (dur) => ({
  start(s, b, d) {
    const a = s.layout.arenas[s.arena], p = s.player, g = Math.atan2(a.x - p.x, a.z - p.z) + range(s, -0.9, 0.9);
    const to = inside(s, p.x + Math.sin(g) * 9, p.z + Math.cos(g) * 9, 2.5);
    Object.assign(d, { x0: b.x, z0: b.z, x: to.x, z: to.z });
  },
  tick(s, b, d, dt) {
    const k = clamp(d.t / dur, 0, 1);
    b.anim = 'glide'; b.x = d.x0 + (d.x - d.x0) * k; b.z = d.z0 + (d.z - d.z0) * k; b.y = k < 1 ? Math.sin(k * Math.PI) * 1.2 : 0;
    b.facing = turn(b.facing, toDoll(s, b), 6 * dt);
    return k >= 1;
  },
});

const spinDash = (windup, width = 2.4) => ({
  start(s, b, d) {
    const a = toDoll(s, b), len = Math.min(17, dist(b, s.player) + 5), to = inside(s, b.x + Math.sin(a) * len, b.z + Math.cos(a) * len, b.radius);
    Object.assign(d, { w: wind(s, windup), x0: b.x, z0: b.z, x: to.x, z: to.z, len: Math.max(0.5, dist(b, to)) });
    b.facing = a;
    addHazard(s, 'line', b.uid, d.w, { x: b.x, z: b.z, x2: to.x, z2: to.z, width });
  },
  tick(s, b, d) {
    if (d.t < d.w) { b.anim = 'windup'; b.attackT = clamp(d.t / d.w, 0.01, 1); return false; }
    const k = clamp(((d.t - d.w) * 24) / d.len, 0, 1);
    b.attackT = 0; b.anim = 'dash';
    b.x = d.x0 + (d.x - d.x0) * k; b.z = d.z0 + (d.z - d.z0) * k;
    return d.t > d.w + d.len / 24 + 0.15;
  },
});
const fire = (s, b, kind, a, speed, life) => {
  const v = speed * 0.76 * diff(s).speed * depth(s, 'shot');
  addShot(s, kind, b.x + Math.sin(a) * b.radius, b.z + Math.cos(a) * b.radius, Math.sin(a) * v, Math.cos(a) * v, { life });
};
const spiral = (dur, arms, speed, kind, every = 0.25) => ({
  start(s, b, d) { d.w = wind(s, 0.65); d.a = rand(s) * TAU; d.next = d.w; d.way = rand(s) < 0.5 ? 1 : -1; },
  tick(s, b, d, dt) {
    b.anim = 'spin';
    if (d.t < d.w) { b.attackT = clamp(d.t / d.w, 0.01, 1); return false; }
    b.attackT = 0; b.facing += 8 * dt;
    while (d.next <= d.t && d.next < d.w + dur) {
      d.next += every; d.a += 0.27 * d.way;
      for (let k = 0; k < arms; k++) fire(s, b, kind, d.a + (k / arms) * TAU, speed, 5);
      emit(s, 'shoot', { x: b.x, z: b.z });
    }
    return d.t >= d.w + dur;
  },
});

const pulse = (dur, r, force) => ({
  start(s, b, d) { d.w = Math.max(1, dur * diff(s).wind); ring(s, b, d.w, b, r); },
  tick(s, b, d) {
    b.anim = 'pulse'; b.attackT = d.t < d.w ? clamp(d.t / d.w, 0.01, 1) : 0;
    if (d.t < d.w) {
      const a = Math.atan2(b.x - s.player.x, b.z - s.player.z);
      s._draw.x = Math.sin(a) * force; s._draw.z = Math.cos(a) * force;
    }
    return d.t >= d.w + 0.4;
  },
});
const coats = (n, gap, windup, r = 2.1) => volley('drop', n, gap, windup, (s, b, i, w) => {
  const a = rand(s) * TAU, off = i % 2 ? range(s, 2.5, 5.5) : 0;
  const at = inside(s, s.player.x + Math.cos(a) * off, s.player.z + Math.sin(a) * off, 1);
  ring(s, b, w, at, r);
  addShot(s, 'coat', at.x, at.z, 0, 0, { y: 10, vy: -10 / w, life: w, radius: 0.9, show: true });
});
const moons = (n, gap, windup) => volley('moon', n, gap, windup, (s, b, i, w) => {
  const a = rand(s) * TAU, off = i % 2 ? range(s, 2.5, 5) : 0;
  const at = inside(s, s.player.x + Math.cos(a) * off, s.player.z + Math.sin(a) * off, 1);
  ring(s, b, w, at, 2.2);
  addShot(s, 'moon', at.x, at.z, 0, 0, { y: 10, vy: -10 / w, life: w, radius: 0.8, show: true });
});
// Painted waves that roll from one side to the other.
const sweep = (n, gap, windup) => volley('wave', n, gap, windup, (s, b, i, w, d) => {
  if (!i) { d.a = toDoll(s, b); d.way = rand(s) < 0.5 ? 1 : -1; }
  b.facing = d.a + (i - (n - 1) / 2) * 0.75 * d.way;
  addHazard(s, 'cone', b.uid, w, { x: b.x, z: b.z, facing: b.facing, arc: 0.95, radius: 10 });
});
const wax = (n, gap, windup, r) => volley('pour', n, gap, windup, (s, b, i, w) => {
  const p = s.player;
  ring(s, b, w, inside(s, p.x + p.vx * 0.15, p.z + p.vz * 0.15, 1), r);
});
const flames = (sets, arms, gap, windup) => volley('flare', sets, gap, windup, (s, b, i, w, d) => {
  if (!i) d.a = toDoll(s, b);
  for (let k = 0; k < arms; k++) line(s, b, b.x, b.z, d.a + ((k + (i % 2) / 2) / arms) * TAU, 17, 1.5, w);
});

// Strokes that run right across the arena.
const across = (s, b, px, pz, ang, width, w, extra) => line(s, b, px - Math.sin(ang) * 17, pz - Math.cos(ang) * 17, ang, 34, width, w, extra);
const strokes = (n, gap, windup) => volley('write', n, gap, windup, (s, b, i, w, d) => {
  d.a = i ? d.a + range(s, 0.7, 1.4) : rand(s) * TAU;
  across(s, b, s.player.x, s.player.z, d.a, 1.7, w);
});
const page = (rows, gap, windup) => volley('write', rows, gap, windup, (s, b, i, w, d) => {
  if (!i) { d.a = rand(s) * TAU; d.o = range(s, -1, 1); }
  const a = s.layout.arenas[s.arena], off = (i - (rows - 1) / 2) * 4.6 + d.o;
  across(s, b, a.x + Math.cos(d.a) * off, a.z - Math.sin(d.a) * off, d.a, 1.9, w);
});
const spatter = (sets, n, arc, speed, kind) => ({
  start(s, b, d) { d.w = wind(s, 0.7); d.i = 0; },
  tick(s, b, d) {
    b.anim = 'spit'; b.facing = toDoll(s, b); b.attackT = d.t < d.w ? clamp(d.t / d.w, 0.01, 1) : 0;
    if (d.i < sets && d.t >= d.w + d.i * 0.6) {
      for (let k = 0; k < n; k++) fire(s, b, kind, b.facing + ((k - (n - 1) / 2 + (d.i % 2) / 2) / n) * arc, speed, 4.5);
      emit(s, 'shoot', { x: b.x, z: b.z });
      d.i++;
    }
    return d.t >= d.w + sets * 0.6;
  },
});

// The Unpicker cuts at the thread itself if there is one, otherwise at the doll.
const snip = (n, gap, windup) => volley('cut', n, gap, windup, (s, b, i, w) => {
  const ids = s.thread.ids, on = ids.length > 1 && s.enemies.find((e) => e !== b && ids.includes(e.uid));
  const at = on ? { x: (on.x + b.x) / 2, z: (on.z + b.z) / 2 } : s.player;
  b.facing = toDoll(s, b);
  across(s, b, at.x, at.z, on ? Math.atan2(on.x - b.x, on.z - b.z) + Math.PI / 2 : rand(s) * TAU, 1.5, w, { _cut: true });
});
const hands = (windup) => volley('hands', 2, 0.45, windup, (s, b, i, w) => {
  const p = s.player, a = toDoll(s, b) + Math.PI / 2, k = i ? 1.2 : -1.2;
  ring(s, b, w, inside(s, p.x + Math.sin(a) * k, p.z + Math.cos(a) * k, 1.5), 3);
});
const grid = (n, windup) => volley('cut', 2, 0.75, windup, (s, b, i, w, d) => {
  if (!i) d.a = rand(s) * TAU;
  const a = d.a + (i * Math.PI) / 2, p = s.player;
  for (let k = 0; k < n; k++) {
    const off = (k - (n - 1) / 2) * 4.8;
    across(s, b, p.x + Math.cos(a) * off, p.z - Math.sin(a) * off, a, 1.4, w, { _cut: true });
  }
});

// The Mantis: cuts from side to side, then folds flat and slides.
const cuts = (n, gap, windup) => volley('cut', n, gap, windup, (s, b, i, w) => {
  b.facing = toDoll(s, b);
  addHazard(s, 'cone', b.uid, w, { x: b.x, z: b.z, facing: b.facing + (i % 2 ? 0.45 : -0.45), arc: 1.6, radius: 7 });
});
// Pressed flowers in a ring about the doll: the gap in the middle is safe.
const petals = (windup) => volley('petals', 6, 0.07, windup, (s, b, i, w, d) => {
  if (!i) { d.x = s.player.x; d.z = s.player.z; d.a = rand(s) * TAU; }
  const a = d.a + (i / 6) * TAU;
  ring(s, b, w, inside(s, d.x + Math.sin(a) * 3.7, d.z + Math.cos(a) * 3.7, 0.5), 1.9);
});

// The Stag: runs until it meets the glass, and the ice it broke falls in behind it.
const charge = (windup) => ({
  start(s, b, d) {
    // It pulls up a little past the doll, unless the glass comes first: then the antlers go in.
    const a = toDoll(s, b), len = dist(b, s.player) + 4.5, want = { x: b.x + Math.sin(a) * len, z: b.z + Math.cos(a) * len }, to = inside(s, want.x, want.z, b.radius);
    d.glass = dist(want, to) > 0.05;
    Object.assign(d, { w: wind(s, windup), a, x0: b.x, z0: b.z, x: to.x, z: to.z, len: Math.max(0.5, dist(b, to)), i: 1 });
    b.facing = a;
    addHazard(s, 'line', b.uid, d.w, { x: b.x, z: b.z, x2: to.x, z2: to.z, width: 2.6 });
  },
  tick(s, b, d) {
    if (d.t < d.w) { b.anim = 'windup'; b.attackT = clamp(d.t / d.w, 0.01, 1); return false; }
    const go = d.len / 21, k = clamp((d.t - d.w) / go, 0, 1), e = 1 - (1 - k) ** 1.6;
    b.attackT = 0; b.anim = k < 0.6 ? 'charge' : 'skid';
    b.x = d.x0 + (d.x - d.x0) * e; b.z = d.z0 + (d.z - d.z0) * e;
    while (d.i <= 3 && e > d.i / 4) { icicle(s, b, wind(s, 0.8), inside(s, d.x0 + (d.x - d.x0) * d.i / 4 + range(s, -1.5, 1.5), d.z0 + (d.z - d.z0) * d.i / 4 + range(s, -1.5, 1.5), 1), 1.7); d.i++; }
    if (k >= 1 && d.glass) { openUp(s, b); return false; }
    return k >= 1 && d.t > d.w + go + 0.2;
  },
});
const icicle = (s, b, w, at, r) => {
  ring(s, b, w, at, r);
  addShot(s, 'icicle', at.x, at.z, 0, 0, { y: 11, vy: -11 / w, life: w, radius: 0.5, show: true });
};
const icicles = (n, gap, windup) => volley('call', n, gap, windup, (s, b, i, w) => {
  const a = rand(s) * TAU, off = i % 3 ? range(s, 2, 5) : 0;
  icicle(s, b, w, inside(s, s.player.x + Math.cos(a) * off, s.player.z + Math.sin(a) * off, 1), 1.9);
});

// The Hands: chords in a row, slaps left and right, and runs along the keys.
const chord = (n, windup) => volley('chord', 1, 0, windup, (s, b, i, w) => {
  const a = toDoll(s, b) + Math.PI / 2 + range(s, -0.3, 0.3), p = s.player;
  for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * 4.7; ring(s, b, w, { x: p.x + Math.sin(a) * o, z: p.z + Math.cos(a) * o }, 1.9); }
});
const slaps = (n, gap, windup) => volley('slap', n, gap, windup, (s, b, i, w) => {
  const a = toDoll(s, b) + Math.PI / 2, k = i % 2 ? 1 : -1;
  b._side = k;
  ring(s, b, w, inside(s, s.player.x + Math.sin(a) * k, s.player.z + Math.cos(a) * k, 1.5), 2.9);
});
const scale = (n, windup) => volley('run', n, 0.13, windup, (s, b, i, w, d) => {
  if (!i) { d.a = toDoll(s, b) + range(s, -0.5, 0.5); d.x = s.player.x - Math.sin(d.a) * n * 0.95; d.z = s.player.z - Math.cos(d.a) * n * 0.95; }
  ring(s, b, w, inside(s, d.x + Math.sin(d.a) * i * 1.9, d.z + Math.cos(d.a) * i * 1.9, 0.5), 1.5);
});

// The Stationmaster: throws lamps, and signals the train down whichever track the doll is standing on.
const lamps = (n, gap, windup) => volley('throw', n, gap, windup, (s, b, i, w) => {
  const p = s.player, at = inside(s, p.x + p.vx * 0.2 * (i % 2), p.z + p.vz * 0.2 * (i % 2), 1);
  b.facing = toDoll(s, b);
  ring(s, b, w, at, 2.2);
  addShot(s, 'lantern', b.x, b.z, (at.x - b.x) / w, (at.z - b.z) / w, { y: 1.6, vy: -1.3 / w, life: w, radius: 0.4, show: true });
});
const signal = (count) => ({
  start(s, b, d) { d.left = count; },
  tick(s, b, d) {
    b.anim = 'whistle'; b.facing = toDoll(s, b);
    if (d.left > 0 && d.t > 0.5) {
      const lead = signalTrain(s, s.player.x, s.player.z, Math.atan2(s.layout.arenas[s.arena].z - s.player.z, s.layout.arenas[s.arena].x - s.player.x));
      if (lead) { emit(s, 'whistle', { x: b.x, z: b.z }); d.left--; d.t = 0; d.w = lead; }
      else if (d.t > 4) d.left = 0;
    }
    b.attackT = d.w && d.t < d.w ? clamp(d.t / d.w, 0.01, 1) : 0;
    return d.left <= 0 && d.t > (d.w ? d.w + 1.3 : 0.6); // he waits for it where he stands
  },
});
// The Candle: the flame draws itself up before it flares. Put it out in time, or run.
const swell = (dur) => ({ tick(s, b, d) { b.anim = 'swell'; b.attackT = clamp(d.t / dur, 0.01, 1); b.facing = turn(b.facing, toDoll(s, b), 0.05); return d.t >= dur; } });
// The Quill walks back to its inkwell, and comes away with a pen full of blots.
const refill = () => ({
  start(s, b, d) { d.to = placeWell(s, b); },
  tick(s, b, d, dt) {
    const a = Math.atan2(d.to.x - b.x, d.to.z - b.z);
    b.anim = 'refill'; b.facing = turn(b.facing, a, 6 * dt);
    moveBy(s, b, Math.sin(a), Math.cos(a), 2.7, dt);
    return dist(b, d.to) < b.radius + 0.6 || d.t > 6;
  },
});
const baton = (windup) => cuts(1, 0, windup);

// ---- The Long Way Home
const drops = (kind, anim, n, gap, windup, r = 2.1) => volley(anim, n, gap, windup, (s, b, i, w) => {
  const a = rand(s) * TAU, off = i % 2 ? range(s, 2.5, 5.5) : 0, at = inside(s, s.player.x + Math.cos(a) * off, s.player.z + Math.sin(a) * off, 1);
  ring(s, b, w, at, r);
  addShot(s, kind, at.x, at.z, 0, 0, { y: 11, vy: -11 / w, life: w, radius: 0.8, show: true });
});
// The lorry: its headlights reach a long way, and burn.
const glare = (windup) => volley('glare', 1, 0, windup, (s, b, i, w) => {
  b.facing = toDoll(s, b);
  addHazard(s, 'cone', b.uid, w, { x: b.x, z: b.z, facing: b.facing, arc: 0.8, radius: 15 });
}, 0.4);
// The weathercock pecks where the animal is about to be, and calls the storm.
const pecks = (n, gap, windup) => volley('peck', n, gap, windup, (s, b, i, w) => {
  const p = s.player; b.facing = toDoll(s, b);
  ring(s, b, w, inside(s, p.x + p.vx * 0.22, p.z + p.vz * 0.22, 1), 1.9);
});
const call = (count = 1) => ({
  start(s, b, d) { d.left = count; },
  tick(s, b, d) {
    b.anim = 'call';
    if (d.left > 0 && d.t > 0.4) { const w = callBolts(s); if (w) { emit(s, 'crow', { x: b.x, z: b.z }); d.left--; d.t = 0; d.w = w; } else if (d.t > 3) d.left = 0; }
    b.attackT = d.w && d.t < d.w ? clamp(d.t / d.w, 0.01, 1) : 0;
    return d.left <= 0 && d.t > (d.w ? d.w + 0.5 : 0.5);
  },
});
// The toad's tongue: out along a line, and it lies there a moment before it comes back.
export const TONGUE = 1.5;
const tongue = (windup) => ({
  start(s, b, d) {
    d.w = wind(s, windup); d.a = toDoll(s, b); b.facing = d.a;
    d.to = inside(s, b.x + Math.sin(d.a) * 13, b.z + Math.cos(d.a) * 13, 0.6);
    addHazard(s, 'line', b.uid, d.w, { x: b.x, z: b.z, x2: d.to.x, z2: d.to.z, width: 1.7 });
  },
  tick(s, b, d) {
    b.anim = d.t < d.w ? 'gulp' : 'tongue'; b.attackT = d.t < d.w ? clamp(d.t / d.w, 0.01, 1) : clamp((d.t - d.w) / TONGUE, 0.01, 1);
    const T = s.boss?.trick;
    if (T) T.line = d.t < d.w ? null : { x: b.x, z: b.z, x2: d.to.x, z2: d.to.z, on: false, tongue: true, t: b.attackT };
    if (d.t < d.w + TONGUE) return false;
    if (T) T.line = null;
    return true;
  },
});
// The bell: it swings once, and the sound goes out from where it stands.
const toll = (count = 1) => ({
  start(s, b, d) { d.left = count; },
  tick(s, b, d) {
    b.anim = 'toll'; b.facing = turn(b.facing, toDoll(s, b), 0.04);
    if (d.left > 0 && d.t > 0.35) { const w = signalToll(s, b.x, b.z); if (w) { d.left--; d.t = 0; d.w = w; } else if (d.t > 4) d.left = 0; }
    b.attackT = d.w && d.t < d.w ? clamp(d.t / d.w, 0.01, 1) : 0;
    return d.left <= 0 && d.t > (d.w ? d.w + 1.6 : 0.6);
  },
});
// Three marks beside each other.
const claws = (n, gap, windup) => volley('claw', n, gap, windup, (s, b, i, w) => {
  const a = toDoll(s, b) + (i % 2 ? 0.5 : -0.5), p = s.player; b.facing = toDoll(s, b); b._side = i % 2 ? 1 : -1;
  for (let k = -1; k <= 1; k++) line(s, b, p.x + Math.cos(a) * k * 1.9 - Math.sin(a) * 5, p.z - Math.sin(a) * k * 1.9 - Math.cos(a) * 5, a, 10, 1.1, w);
});
// ---- The Front Door. Now and then somebody can be heard getting up, a long way inside.
const listen = (dur) => ({
  start(s, b) { emit(s, 'stir', { x: b.x, z: b.z }); },
  tick(s, b, d) { b.anim = 'listen'; b.attackT = 0; b._heard = clamp(d.t / dur, 0, 1); return d.t >= dur; },
});
// Letters, out through the letterbox: a fan of them at a time.
const post = (sets, n, arc, speed) => ({
  start(s, b, d) { d.w = wind(s, 0.8); d.i = 0; },
  tick(s, b, d) {
    b.anim = 'post'; b.attackT = d.t < d.w ? clamp(d.t / d.w, 0.01, 1) : 0;
    if (d.i < sets && d.t >= d.w + d.i * 0.65) {
      const a = toDoll(s, b);
      for (let k = 0; k < n; k++) fire(s, b, 'letter', a + ((k - (n - 1) / 2 + (d.i % 2) / 2) / n) * arc, speed, 5.5);
      emit(s, 'shoot', { x: b.x, z: b.z + b.radius }); d.i++;
    }
    return d.t >= d.w + sets * 0.65;
  },
});
// The lamp over the door swings, and its light burns where it falls.
const porch = (n, gap, windup) => volley('porch', n, gap, windup, (s, b, i, w) => {
  const p = s.player, k = i % 2 ? 0.45 : 0; ring(s, b, w, inside(s, p.x + p.vx * k, p.z + p.vz * k, 1), 2.4); if (i === n - 1) return;
});
// Cold air from under the door, in strips, with room to stand between them.
const draught = (sets, n, gap, windup) => volley('draught', sets, gap, windup, (s, b, i, w) => {
  for (let k = 0; k < n; k++) { const u = (k - (n - 1) / 2 + (i % 2 ? 0.5 : 0)) / n; line(s, b, b.x + u * 5, b.z + 2.4, u * 2.1, 30, 1.7, w); }
});
// The bell: rounds of it going out, each with a way through.
const ringing = (sets, gap, windup) => volley('bell', sets, gap, windup, (s, b, i, w, d) => { (d.at ??= []).push(d.t + w); }, 0.5);
const bellRings = (sets, gap, windup, n = 13) => { const v = ringing(sets, gap, windup); return { start: v.start, tick(s, b, d) {
  const over = v.tick(s, b, d);
  while (d.at?.length && d.t >= d.at[0]) {
    d.at.shift(); const hole = clamp(toDoll(s, b) + range(s, -0.7, 0.7), -1.2, 1.2);
    for (let k = 0; k < n; k++) { const a = (k / (n - 1) - 0.5) * 2.9; if (Math.abs(a - hole) > 0.27) fire(s, b, 'note', a, 5.2, 6.5); }
    emit(s, 'doorbell', { x: b.x, z: b.z });
  }
  return over && !d.at?.length;
} }; };
// Rattled on its hinges: do not stand right up against it.
const rattle = (windup) => volley('rattle', 1, 0, windup, (s, b, i, w) => ring(s, b, w, b, 6.4), 0.35);

// ---- The Way In
// Closed up tight, while everything it has let go of comes down. Close to it is the safe place.
const closed = (dur) => ({
  start(s, b, d) { d.next = 0.35; },
  tick(s, b, d) {
    b.anim = 'closed'; b.attackT = clamp(d.t / dur, 0.01, 1);
    if (d.t >= d.next && d.t < dur - 0.9) {
      d.next += 0.24; const g = rand(s) * TAU, far = range(s, 6.6, 11), at = inside(s, b.x + Math.sin(g) * far, b.z + Math.cos(g) * far, 1), w = wind(s, 0.95);
      if (dist(at, b) > 6.2) { ring(s, b, w, at, 1.8); addShot(s, 'petal', at.x, at.z, 0, 0, { y: 10, vy: -10 / w, life: w, radius: 0.7, show: true }); }
    }
    return d.t >= dur;
  },
});
// Two hands of a clock, going round.
const hour = (n, gap, windup, way = 1) => volley('hour', n, gap, windup, (s, b, i, w, d) => {
  if (!i) d.a = toDoll(s, b) - 0.5 * way;
  line(s, b, b.x, b.z, d.a + i * 0.5 * way, 17, 1.6, w); line(s, b, b.x, b.z, d.a + Math.PI + i * 0.5 * way, 9, 2, w);
});
// Counts out loud. On three, everything round it is struck off.
const count = (beat) => ({
  start(s, b, d) { d.n = 0; d.w = beat * 3; ring(s, b, beat * 3.05, b, 6.4); b._beat = 0; },
  tick(s, b, d) {
    b.anim = 'count'; b._beat = d.t / beat; b.attackT = clamp(d.t / d.w, 0.01, 1);
    if (d.n < 3 && d.t >= (d.n + 1) * beat) { d.n++; emit(s, 'count', { x: b.x, z: b.z, n: d.n }); }
    return d.t >= d.w + 0.4;
  },
});
const offer = (dur) => ({ tick(s, b, d) { b.anim = 'offer'; b.attackT = clamp(d.t / dur, 0.01, 1); b.facing = turn(b.facing, toDoll(s, b), 0.06); return d.t >= dur; } });
// Marks set one by one that all go off together, as the monk does it.
const blooms = (n, gap, windup) => volley('palms', n, gap, windup, (s, b, i, w) => {
  const g = rand(s) * TAU, off = i % 2 ? range(s, 2.6, 4.6) : range(s, 0, 0.8), at = inside(s, s.player.x + Math.sin(g) * off, s.player.z + Math.cos(g) * off, 0.6);
  ring(s, b, w + (n - 1 - i) * gap, at, 1.9);
});
// A picture is taken of the floor, and then it falls on it.
const picture = (windup) => volley('frame', 1, 0, windup, (s, b, i, w) => { const p = s.player; b.facing = toDoll(s, b); line(s, b, p.x, p.z - 2.4, 0, 4.8, 6, w); });
const fists = (windup) => volley('fists', 3, 0.52, windup, (s, b, i, w) => { const p = s.player, a = toDoll(s, b) + Math.PI / 2, k = i === 2 ? 0 : i ? 1.1 : -1.1; b._side = i ? 1 : -1; ring(s, b, w + (i === 2 ? 0.25 : 0), inside(s, p.x + Math.sin(a) * k, p.z + Math.cos(a) * k, 1), i === 2 ? 3.7 : 2.4); }, 0.5);
const smallStar = (dur, r, force) => ({
  start(s, b, d) { d.w = Math.max(1.1, dur * diff(s).wind); const g = rand(s) * TAU; d.at = inside(s, s.player.x + Math.sin(g) * 2.4, s.player.z + Math.cos(g) * 2.4, 1.5); ring(s, b, d.w, d.at, r); addShot(s, 'darkstar', d.at.x, d.at.z, 0, 0, { life: d.w, radius: 0.6, show: true }); },
  tick(s, b, d) {
    b.anim = 'star'; b.attackT = d.t < d.w ? clamp(d.t / d.w, 0.01, 1) : 0;
    if (d.t < d.w) { const x = d.at.x - s.player.x, z = d.at.z - s.player.z, l = Math.hypot(x, z) || 1; if (l > 0.5) { s._draw.x = (x / l) * force; s._draw.z = (z / l) * force; } }
    return d.t >= d.w + 0.35;
  },
});
const hurled = (windup) => volley('hurl', 1, 0, windup, (s, b, i, w) => { b.facing = toDoll(s, b); line(s, b, b.x, b.z, b.facing, 15, 1.5, w); }, 0.1);
// What you do, done to you.
const YOURS = {
  spear: (k) => [hurled(0.85 * k), spinDash(0.62 * k, 2.6), hurled(0.75 * k), spinDash(0.6 * k, 2.6)],
  palms: (k) => [blooms(6, 0.22, 0.95 * k), drift(0.3, 3.2, 3), blooms(8, 0.18, 0.95 * k)],
  phone: (k) => [picture(1.05 * k), drops('photo', 'throw', 2, 0.4, 1 * k, 2.8), picture(0.95 * k)],
  giant: (k) => [fists(0.95 * k), drift(0.3, 2.4, 5), fists(0.9 * k)],
  star: (k) => [smallStar(1.6 * k, 3.5, 3.6), drift(0.3, 3, 5), smallStar(1.5 * k, 3.9, 4)],
};
const selfMoves = (kit) => {
  const Y = YOURS[kit] ?? YOURS.giant;
  return [
    [drift(0.8, 3, 5), ...Y(1), tired(1.6), offer(2.5), drops('glyph', 'rain', 4, 0.42, 1), tired(1.2)],
    [...Y(0.95), tired(1.4), spiral(2, 3, 5.2, 'glyph'), offer(2.4), leap(0.95, 3), tired(1.4)],
    [page(4, 0.25, 1.1), ...Y(0.9), tired(1.5), offer(2.3), drops('glyph', 'rain', 8, 0.28, 0.95), ...Y(0.88), tired(1.3)],
  ];
};
const OWN = {};

// ---- The Night Shift
// The Mural lies down flat and slides about under everybody's feet: harmless, and very easily smudged.
const smear = (dur) => ({
  start(s, b) { b._flatOut = true; emit(s, 'liesFlat', { x: b.x, z: b.z }); },
  tick(s, b, d, dt) {
    const a = toDoll(s, b), away = dist(b, s.player) < 5.5 ? Math.PI : 0; b.anim = 'flatout'; b.attackT = clamp(d.t / dur, 0.01, 1); b.facing = turn(b.facing, a + away * 0.6 * b._side, 2.4 * dt);
    moveBy(s, b, Math.sin(b.facing), Math.cos(b.facing), 2.5, dt); const at = inside(s, b.x, b.z, 2.4); b.x = at.x; b.z = at.z; return d.t >= dur;
  },
});
// The Projector shows its film: a beam that does no harm, and turns slowly after the doll. See feature in tricks.js.
export const BEAM = 11;
const feature = (dur) => ({
  start(s, b, d) { b.facing = toDoll(s, b); emit(s, 'filmStarts', { x: b.x, z: b.z }); },
  tick(s, b, d, dt) { b.anim = 'feature'; b.attackT = clamp(d.t / dur, 0.01, 1); b.facing = turn(b.facing, toDoll(s, b) + Math.sin(d.t * 2.4) * 0.5, 0.95 * dt); return d.t >= dur; },
});
// The Oven opens its door and blows out rounds of heat. The door can be shut on it.
const bake = (dur) => ({
  start(s, b, d) { d.next = 0.7; emit(s, 'doorDrops', { x: b.x, z: b.z }); },
  tick(s, b, d, dt) {
    b.anim = 'open'; b.attackT = clamp(d.t / dur, 0.01, 1); b.facing = turn(b.facing, toDoll(s, b), 0.8 * dt);
    if (d.t >= d.next && d.t < dur - 0.3) { d.next += 0.72; for (let k = -2; k <= 2; k++) fire(s, b, 'ember', b.facing + k * 0.34 + (d.i = (d.i ?? 0) + 1) % 2 * 0.1, 4.6, 3.6); emit(s, 'shoot', { x: b.x, z: b.z }); }
    return d.t >= dur;
  },
});

const MOVES = {
  fear: [[drift(1, 1.8), leap(1.5, 2.4), tired(2.6)]],
  capking: [
    [drift(0.8, 2.6, 5), thump(1, 4.2), drops('spore', 'shake', 4, 0.42, 1), tired(1.5), leap(1, 3), tired(1.4)],
    [leap(0.92, 3.1), drops('spore', 'shake', 7, 0.3, 0.95), tired(1.4), leap(0.88, 3.1), thump(0.85, 4.7), spatter(2, 6, 1.7, 5.4, 'spore'), tired(1.4)],
  ],
  lotus: [
    [drift(0.7, 2.6, 5), sweep(2, 0.75, 1), tired(1.1), closed(3.4), tired(1.2), petals(1.05), tired(1)],
    [petals(1), sweep(3, 0.6, 0.9), closed(3.4), tired(1.3), spiral(2, 3, 5.2, 'petal'), petals(0.95), tired(1.2)],
  ],
  watcher: [
    [drift(0.9, 2.4, 5), flames(2, 4, 0.9, 1.05), tired(1.4), drops('teardrop', 'weep', 4, 0.42, 1), tired(1.4)],
    [flames(3, 4, 0.8, 1), tired(1.3), spiral(2.2, 3, 5.2, 'teardrop'), tired(1), drops('teardrop', 'weep', 6, 0.32, 0.95), tired(1.3)],
  ],
  facade: [
    [drift(0.8, 3.2, 4), cuts(3, 0.7, 0.92), tired(1.4), spinDash(0.85, 2.6), spinDash(0.75, 2.6), tired(1.5), drops('shard', 'smile', 3, 0.42, 1), tired(1)],
    [spinDash(0.75, 2.6), cuts(4, 0.6, 0.85), tired(1.4), glide(0.7), drops('shard', 'smile', 6, 0.32, 0.95), spatter(2, 6, 1.7, 5.6, 'shard'), tired(1.4)],
  ],
  underbed: [
    [drift(0.8, 2.6, 5), slaps(3, 0.7, 1), tired(1.6), drops('block', 'throw', 4, 0.42, 1), tired(1.4)],
    [slaps(4, 0.58, 0.9), tired(1.4), leap(0.92, 3.1), drops('block', 'throw', 6, 0.32, 0.95), claws(2, 0.6, 0.95), tired(1.5)],
  ],
  runclock: [
    [drift(1.4, 3, 2), hour(5, 0.36, 1), tired(1.4), drift(1, 3, 2), thump(1, 4.2), tired(1.4)],
    [hour(7, 0.32, 0.95), drift(1.2, 3.2, 2), leap(0.92, 3), tired(1.4), hour(6, 0.3, 0.9, -1), drops('minute', 'ring', 5, 0.34, 0.95), tired(1.4)],
  ],
  counter: [
    [drift(0.7, 2.8, 5), count(0.72), tired(1.3), scale(9, 0.9), chord(3, 0.95), tired(1.4)],
    [scale(10, 0.82), count(0.66), tired(1.2), leap(0.9, 3), chord(4, 0.88), count(0.62), tired(1.4)],
  ],
  hoover: [[drift(1, 1.8), leap(1.5, 2.4), tired(2.6)]],
  lorry: [
    [drift(0.8, 2.8, 6), glare(1.15), tired(1.6), spinDash(0.95, 3), spinDash(0.85, 3), tired(1.8), thump(1, 4.2), drift(0.6, 2.8, 6)],
    [glare(1), spinDash(0.85, 3), tired(1.6), glare(0.95), spinDash(0.8, 3), spinDash(0.75, 3), tired(1.8), thump(0.9, 4.6)],
  ],
  scarecrow: [
    [drift(0.8, 3, 4), cuts(3, 0.7, 0.95), tired(1.4), strokes(3, 0.6, 1), tired(1), spatter(2, 6, 1.7, 5.8, 'straw'), tired(1.2)],
    [cuts(4, 0.6, 0.85), tired(1.3), strokes(4, 0.5, 0.95), leap(0.95, 2.8), tired(1.4), spatter(3, 6, 1.8, 6, 'straw'), tired(1.1)],
  ],
  weathercock: [
    [drift(0.7, 3.2, 5), pecks(4, 0.5, 0.9), call(1), tired(1.4), spinDash(0.8), spinDash(0.7), tired(1.4)],
    [pecks(5, 0.42, 0.82), spinDash(0.7), call(1), tired(1.4), spiral(2, 3, 5.4, 'spit'), spinDash(0.65), call(1), tired(1.3)],
  ],
  toad: [
    [drift(0.6, 2.4, 6), leap(1, 3), tongue(0.95), tired(1), leap(0.95, 3), tongue(0.9), tired(1.6)],
    [tongue(0.85), leap(0.88, 3.1), leap(0.88, 3.1), tongue(0.8), tired(1.5), drops('bubble', 'spit', 6, 0.36, 1), tongue(0.8), tired(1.2)],
  ],
  boar: [
    [drift(0.7, 3.2, 5), spinDash(0.95, 2.8), spinDash(0.85, 2.8), tired(1.7), cuts(2, 0.6, 0.9), drops('clump', 'shake', 4, 0.4, 1), tired(1.2)],
    [spinDash(0.8, 2.8), spinDash(0.72, 2.8), spinDash(0.7, 2.8), tired(1.8), drops('clump', 'shake', 7, 0.3, 0.95), thump(0.85, 4.5), cuts(3, 0.5, 0.8), tired(1.2)],
  ],
  dragon: [
    [drift(1, 3.6, 4), sweep(3, 0.7, 1), tired(1.3), scale(9, 0.9), glide(0.8), sweep(2, 0.6, 0.95), tired(1.2)],
    [sweep(4, 0.55, 0.9), glide(0.7), scale(10, 0.85), tired(1.3), drops('cracker', 'roar', 7, 0.3, 0.95), glide(0.7), sweep(3, 0.55, 0.85), tired(1.2)],
  ],
  toller: [
    [drift(0.7, 2.4, 5), toll(1), tired(1.4), thump(1, 4.3), leap(0.95, 2.9), tired(1.2)],
    [toll(1), leap(0.9, 2.9), tired(1.3), toll(1), thump(0.85, 4.7), leap(0.85, 2.9), tired(1.3)],
  ],
  // ---- The Night Shift
  timeclock: [[drift(1, 1.8), leap(1.5, 2.4), tired(2.6)]],
  ticketer: [
    [drift(0.9, 2.6, 5), drops('stub', 'throw', 4, 0.42, 1), tired(1.4), strokes(2, 0.75, 1.05), thump(1, 4.2), tired(1.4)],
    [strokes(3, 0.6, 0.98), leap(0.95, 2.9), tired(1.3), drops('stub', 'throw', 7, 0.3, 0.95), spatter(2, 6, 1.7, 5.4, 'stub'), tired(1.4)],
  ],
  urn: [
    [drift(0.8, 2.4, 5), wax(4, 0.6, 1, 2.5), tired(1.4), thump(1, 4.3), wax(3, 0.55, 0.95, 2.5), tired(1.3)],
    [wax(5, 0.5, 0.92, 2.6), tired(1.3), flames(2, 5, 0.85, 1.05), wax(4, 0.46, 0.9, 2.6), spatter(2, 6, 1.7, 5.4, 'drop'), tired(1.4)],
  ],
  spincycle: [
    [drift(1, 2.8, 4), spinDash(0.98, 2.8), tired(1.5), spiral(2, 3, 5, 'sudball'), tired(1.3), leap(1, 2.9), tired(1.2)],
    [spinDash(0.85, 2.8), spinDash(0.78, 2.8), tired(1.5), spiral(2.4, 4, 5.2, 'sudball'), pulse(1.7, 3.6, 4.2), leap(0.92, 3), tired(1.4)],
  ],
  highscore: [
    [drift(0.9, 2.8, 5), scale(8, 0.95), tired(1.4), drops('coin', 'throw', 4, 0.42, 1), leap(1, 2.9), tired(1.3)],
    [page(4, 0.28, 1.08), tired(1.3), scale(9, 0.86), spatter(3, 6, 1.8, 5.5, 'coin'), tired(1.3), drops('coin', 'throw', 7, 0.3, 0.95), leap(0.92, 3), tired(1.4)],
  ],
  // It rolls. That is all it has ever done, and it is very good at it.
  perfectstrike: [
    [drift(0.8, 2.8, 6), spinDash(1.02, 3), tired(1.5), drops('pinlet', 'throw', 4, 0.42, 1), spinDash(0.95, 3), tired(1.5)],
    [spinDash(0.86, 3), spinDash(0.78, 3), tired(1.5), thump(0.92, 4.5), drops('pinlet', 'throw', 6, 0.3, 0.95), spinDash(0.8, 3), tired(1.5)],
  ],
  // It has you, or it has nothing.
  wheelclamp: [
    [drift(0.9, 2.6, 4), claws(2, 0.7, 1), tired(1.4), leap(1, 2.9), drops('boltnut', 'throw', 4, 0.42, 1), tired(1.4)],
    [claws(3, 0.6, 0.94), leap(0.92, 3), tired(1.3), thump(0.9, 4.6), drops('boltnut', 'throw', 7, 0.3, 0.95), claws(2, 0.55, 0.9), tired(1.4)],
  ],
  // It is only paint, and now and then it remembers that.
  mural: [
    [drift(0.8, 2.6, 5), sweep(2, 0.75, 1), tired(1.2), smear(3.6), drops('paintblob', 'throw', 4, 0.42, 1), tired(1.3)],
    [sweep(3, 0.6, 0.94), smear(3.6), tired(1.2), drops('paintblob', 'throw', 7, 0.3, 0.95), spiral(2, 3, 5.2, 'paintblob'), smear(3.4), tired(1.3)],
  ],
  // It goes up, and it comes down. It is not interested in where you were going.
  elevator: [
    [drift(0.8, 2.4, 5), leap(1.05, 3.1), tired(1.4), strokes(2, 0.75, 1.05), leap(0.98, 3.1), tired(1.4)],
    [leap(0.92, 3.2), leap(0.86, 3.2), tired(1.4), page(4, 0.26, 1.05), thump(0.9, 4.6), spatter(2, 7, 1.8, 5.4, 'button'), tired(1.4)],
  ],
  projector: [
    [drift(0.8, 2.4, 6), feature(3.4), tired(1.2), scale(9, 0.92), spatter(2, 5, 1.6, 5.2, 'filmframe'), tired(1.4)],
    [glare(1.02), feature(3.4), tired(1.2), spiral(2.2, 4, 5.2, 'filmframe'), strokes(3, 0.58, 0.96), tired(1.4)],
  ],
  // A row of chairs. Your number is not up yet.
  longwait: [
    [drift(0.9, 2.6, 4), slaps(3, 0.7, 1), tired(1.5), drops('numberslip', 'throw', 4, 0.42, 1), thump(1, 4.3), tired(1.5)],
    [slaps(4, 0.58, 0.92), leap(0.94, 3), tired(1.5), drops('numberslip', 'throw', 7, 0.3, 0.95), hour(6, 0.34, 0.95), tired(1.5)],
  ],
  lostparcel: [
    [drift(0.9, 2.8, 4), leap(1, 3), tired(1.4), drops('parcelbox', 'throw', 4, 0.42, 1), cuts(2, 0.75, 1), tired(1.4)],
    [leap(0.9, 3.1), leap(0.84, 3.1), tired(1.4), drops('parcelbox', 'throw', 7, 0.3, 0.95), petals(1), cuts(3, 0.6, 0.9), tired(1.4)],
  ],
  digger: [
    [drift(0.8, 2.4, 6), spinDash(1.05, 3.1), tired(1.4), thump(1, 4.4), drops('rubblebit', 'throw', 4, 0.42, 1), tired(1.4)],
    [spinDash(0.9, 3.1), spinDash(0.84, 3.1), tired(1.4), sweep(3, 0.62, 0.94), drops('rubblebit', 'throw', 7, 0.3, 0.95), spinDash(0.86, 3.1), tired(1.4)],
  ],
  lockgate: [
    [drift(0.7, 2.2, 5), draught(2, 4, 0.95, 1.05), tired(1.4), thump(1, 4.4), flames(2, 4, 0.9, 1.05), tired(1.4)],
    [draught(3, 5, 0.82, 0.98), tired(1.4), slaps(3, 0.6, 0.94), spiral(2.2, 3, 5.2, 'bubble'), flames(2, 5, 0.8, 1), tired(1.5)],
  ],
  // Nothing at all, and very loud.
  deadair: [
    [drift(0.8, 2.8, 5), chord(3, 1), tired(1.3), pulse(1.8, 3.6, 4.2), spatter(2, 6, 1.8, 5.2, 'crackle'), tired(1.4)],
    [chord(4, 0.92), glide(0.7), tired(1.3), spiral(2.4, 4, 5.2, 'crackle'), chord(4, 0.86), pulse(1.6, 4, 4.6), tired(1.4)],
  ],
  bigoven: [
    [drift(0.8, 2.4, 5), bake(2.8), tired(1.2), drops('bun', 'throw', 4, 0.42, 1), flames(2, 4, 0.9, 1.05), tired(1.4)],
    [flames(3, 5, 0.78, 1), bake(2.6), tired(1.3), drops('bun', 'throw', 7, 0.3, 0.95), glare(1), tired(1.4)],
  ],
  dynamo: [
    [drift(0.9, 2.8, 4), spinDash(0.98, 2.9), tired(1.4), spiral(2, 3, 5.2, 'sparkball'), flames(2, 5, 0.88, 1.05), tired(1.4)],
    [spinDash(0.84, 2.9), spinDash(0.78, 2.9), tired(1.4), flames(3, 5, 0.76, 0.98), spiral(2.4, 4, 5.4, 'sparkball'), pulse(1.7, 4, 4.4), tired(1.4)],
  ],
  mainswitch: [
    [drift(0.8, 2.6, 5), strokes(2, 0.72, 1.02), tired(1.4), leap(0.98, 3), spatter(2, 6, 1.7, 5.4, 'fuse'), tired(1.4)],
    [page(5, 0.22, 1.02), tired(1.4), slaps(3, 0.58, 0.92), leap(0.88, 3.1), spatter(3, 7, 1.8, 5.6, 'fuse'), strokes(3, 0.55, 0.94), tired(1.4)],
  ],
  // It has eaten every light in the city, and it is still dark.
  blackout: [
    [drift(1, 2.8, 4), sweep(2, 0.72, 1), tired(1.4), drops('darkdrop', 'throw', 5, 0.38, 1), leap(1, 3.2), tired(1.4)],
    [slaps(3, 0.6, 0.94), blooms(7, 0.2, 0.98), tired(1.4), glide(0.7), spiral(2.2, 4, 5.2, 'darkdrop'), leap(0.9, 3.3), tired(1.4)],
    [petals(0.94), hour(7, 0.3, 0.92), tired(1.3), sweep(3, 0.55, 0.88), blooms(9, 0.16, 0.95), spatter(3, 7, 1.9, 5.6, 'darkdrop'), slaps(3, 0.5, 0.88), tired(1.4)],
  ],
  // ---- The Tide
  deckchair: [[drift(1, 1.8), leap(1.5, 2.4), tired(2.6)]],
  postbox: [
    [drift(0.8, 2.6, 5), drops('wetletter', 'throw', 4, 0.42, 1), tired(1.4), thump(1, 4.2), spatter(2, 5, 1.6, 5.2, 'wetletter'), tired(1.4)],
    [post(3, 5, 1.2, 6), leap(0.95, 2.9), tired(1.3), drops('wetletter', 'throw', 7, 0.3, 0.95), post(3, 5, 1.3, 6.2), tired(1.4)],
  ],
  // Everybody is here. It would only like to be sure.
  register: [
    [drift(0.8, 2.6, 5), strokes(3, 0.66, 1), tired(1.4), drops('chalk', 'throw', 4, 0.42, 1), leap(1, 2.9), tired(1.3)],
    [page(5, 0.24, 1.05), tired(1.3), strokes(4, 0.52, 0.94), drops('chalk', 'throw', 7, 0.3, 0.95), leap(0.92, 3), tired(1.4)],
  ],
  deepend: [
    [drift(0.9, 2.8, 4), sweep(2, 0.75, 1), tired(1.4), drops('bubble', 'spit', 4, 0.42, 1), pulse(1.8, 3.6, 4), tired(1.4)],
    [sweep(3, 0.6, 0.94), pulse(1.6, 4, 4.4), tired(1.4), spiral(2.2, 4, 5.2, 'bubble'), leap(0.92, 3.1), tired(1.4)],
  ],
  // It has a very long neck, and nobody has asked it to leave.
  swanboat: [
    [drift(0.8, 3, 5), pecks(3, 0.55, 0.95), tired(1.4), spinDash(1, 2.9), drops('feather', 'shake', 4, 0.42, 1), tired(1.4)],
    [pecks(5, 0.44, 0.86), spinDash(0.85, 2.9), tired(1.4), spiral(2, 3, 5.2, 'feather'), gust(0.95), pecks(3, 0.42, 0.84), tired(1.4)],
  ],
  pennymachine: [
    [drift(0.8, 2.4, 5), scale(8, 0.95), tired(1.4), drops('penny', 'throw', 4, 0.42, 1), thump(1, 4.2), tired(1.3)],
    [spatter(3, 6, 1.8, 5.5, 'penny'), scale(10, 0.86), tired(1.3), drops('penny', 'throw', 8, 0.28, 0.95), leap(0.92, 3), tired(1.4)],
  ],
  // It is dropped, and then it is hauled up, and then it is dropped.
  anchor: [
    [drift(0.8, 2.4, 6), leap(1.05, 3.3), tired(1.5), cuts(2, 0.75, 1), leap(1, 3.3), tired(1.5)],
    [leap(0.92, 3.4), leap(0.86, 3.4), tired(1.4), cuts(4, 0.58, 0.9), thump(0.9, 4.7), spinDash(0.84, 2.9), tired(1.5)],
  ],
  tuba: [
    [drift(0.8, 2.6, 5), gust(1), chord(3, 1), tired(1.4), spatter(2, 6, 1.7, 5.2, 'note'), tired(1.4)],
    [chord(4, 0.9), gust(0.9), tired(1.3), flames(2, 5, 0.85, 1.05), spiral(2.2, 4, 5.2, 'note'), chord(4, 0.86), tired(1.4)],
  ],
  // Nobody can say how many are in it.
  bigtank: [
    [drift(0.8, 2.4, 5), draught(2, 4, 0.95, 1.05), tired(1.4), drops('littlefish', 'throw', 4, 0.42, 1), thump(1, 4.3), tired(1.4)],
    [draught(3, 5, 0.82, 0.98), slaps(3, 0.6, 0.94), tired(1.4), spiral(2.2, 4, 5.2, 'littlefish'), leap(0.92, 3.1), tired(1.4)],
  ],
  periscope: [
    [drift(0.8, 2.6, 6), glare(1.1), tired(1.4), strokes(2, 0.75, 1.05), drops('rivetshot', 'throw', 4, 0.42, 1), tired(1.4)],
    [glare(0.98), strokes(3, 0.58, 0.95), tired(1.4), glare(0.92), spatter(3, 6, 1.8, 5.6, 'rivetshot'), leap(0.9, 3), tired(1.4)],
  ],
  latetrain: [
    [drift(0.8, 2.6, 6), spinDash(1.05, 3.1), tired(1.5), drops('coralbit', 'shake', 4, 0.42, 1), spinDash(0.98, 3.1), tired(1.5)],
    [spinDash(0.88, 3.1), spinDash(0.8, 3.1), tired(1.5), thump(0.9, 4.6), drops('coralbit', 'shake', 7, 0.3, 0.95), spinDash(0.82, 3.1), tired(1.5)],
  ],
  // Ninety years, at a penny a day.
  overdue: [
    [drift(0.9, 2.6, 4), page(4, 0.3, 1.08), tired(1.4), slaps(2, 0.75, 1), drops('pagebit', 'throw', 4, 0.42, 1), tired(1.4)],
    [page(5, 0.22, 1), slaps(4, 0.58, 0.92), tired(1.4), spatter(3, 6, 1.8, 5.5, 'pagebit'), leap(0.9, 3.1), strokes(3, 0.55, 0.95), tired(1.4)],
  ],
  heartbeat: [
    [drift(0.9, 2.4, 4), thump(1, 3.8), thump(0.7, 4.8), tired(1.5), petals(1.05), pulse(1.8, 3.6, 4.2), tired(1.4)],
    [thump(0.86, 4), thump(0.62, 5.1), tired(1.4), petals(0.94), flames(2, 5, 0.85, 1), pulse(1.6, 4, 4.6), spiral(2.2, 4, 5.2, 'drop'), tired(1.4)],
  ],
  oldjaw: [
    [drift(0.8, 2.8, 4), claws(2, 0.7, 1), leap(1, 3.1), tired(1.5), drops('bonebit', 'shake', 4, 0.42, 1), tired(1.4)],
    [claws(3, 0.58, 0.92), leap(0.9, 3.2), leap(0.84, 3.2), tired(1.5), drops('bonebit', 'shake', 7, 0.3, 0.95), sweep(3, 0.58, 0.9), tired(1.4)],
  ],
  // She went first, wherever it was.
  figurehead: [
    [drift(0.8, 3, 5), cuts(3, 0.7, 0.96), tired(1.4), spinDash(0.95, 2.7), drops('doubloonshot', 'throw', 4, 0.42, 1), tired(1.4)],
    [cuts(4, 0.56, 0.86), spinDash(0.8, 2.7), spinDash(0.74, 2.7), tired(1.4), petals(0.95), spatter(3, 6, 1.8, 5.6, 'doubloonshot'), tired(1.4)],
  ],
  anglerlight: [
    [drift(1, 2.8, 4), glide(0.8), claws(2, 0.7, 1), tired(1.4), drops('glowdrop', 'throw', 4, 0.42, 1), leap(1, 3), tired(1.4)],
    [glide(0.7), claws(3, 0.56, 0.9), tired(1.4), spiral(2.4, 4, 5.2, 'glowdrop'), blooms(7, 0.2, 0.97), leap(0.9, 3.1), tired(1.4)],
  ],
  theweight: [
    [drift(0.7, 2.2, 5), leap(1.08, 3.6), tired(1.5), slaps(2, 0.75, 1), thump(1, 4.6), tired(1.5)],
    [leap(0.94, 3.7), slaps(4, 0.56, 0.92), tired(1.5), hour(6, 0.34, 0.95), leap(0.88, 3.7), thump(0.88, 5), tired(1.5)],
  ],
  smoker: [
    [drift(0.8, 2.4, 5), flames(2, 5, 0.9, 1.05), tired(1.4), drops('cindershot', 'shake', 5, 0.38, 1), thump(1, 4.3), tired(1.4)],
    [flames(3, 5, 0.76, 0.98), drops('cindershot', 'shake', 8, 0.27, 0.95), tired(1.4), spiral(2.4, 4, 5.3, 'cindershot'), glare(0.98), tired(1.4)],
  ],
  // It has the whole sea on its back, and it does not want to let go of it.
  undertow: [
    [drift(1, 2.8, 4), pulse(1.8, 3.8, 4.2), sweep(2, 0.72, 1), tired(1.4), drops('bubble', 'throw', 5, 0.38, 1), leap(1, 3.2), tired(1.4)],
    [slaps(3, 0.6, 0.94), draught(3, 5, 0.85, 1), tired(1.4), spiral(2.2, 4, 5.2, 'bubble'), hour(7, 0.3, 0.94), leap(0.9, 3.3), tired(1.4)],
    [sweep(3, 0.55, 0.88), petals(0.94), pulse(1.5, 4.2, 4.8), tired(1.3), slaps(3, 0.5, 0.88), blooms(9, 0.16, 0.95), spatter(3, 7, 1.9, 5.6, 'bubble'), page(4, 0.24, 1), tired(1.4)],
  ],
  marrow: [
    [drift(0.9, 2.4, 3.2), leap(1, 3), tired(1.5), drops('clump', 'shake', 4, 0.42, 1), drift(1, 2.4, 3), thump(1, 4.2), tired(1.4)],
    [leap(0.92, 3.1), drift(0.9, 2.6, 3), drops('clump', 'shake', 6, 0.32, 0.95), tired(1.4), thump(0.88, 4.6), spatter(2, 6, 1.7, 5.4, 'pip'), tired(1.4)],
  ],
  yarddog: [
    [drift(0.8, 3.4, 4), spinDash(0.95, 2.8), claws(2, 0.7, 1), tired(1.6), drops('boltnut', 'bark', 4, 0.42, 1), tired(1.3)],
    [claws(3, 0.6, 0.92), spinDash(0.82, 2.8), spinDash(0.75, 2.8), tired(1.7), drops('boltnut', 'bark', 7, 0.3, 0.95), gust(0.9), tired(1.2)],
  ],
  hermit: [
    [drift(1.2, 2.6, 3), glare(1.15), tired(1.4), slaps(3, 0.7, 1), tired(1.3), drops('bubble', 'spit', 4, 0.42, 1), tired(1.1)],
    [glare(1), slaps(4, 0.58, 0.9), tired(1.4), flames(2, 3, 0.95, 1.05), drift(1, 2.8, 3), drops('bubble', 'spit', 7, 0.3, 0.95), tired(1.3)],
  ],
  rootorgan: [
    [drift(1, 2.4, 3.6), chord(3, 1), tired(1.5), strokes(2, 0.75, 1.05), tired(1.2), thump(1, 4.2), tired(1.3)],
    [chord(4, 0.92), strokes(3, 0.6, 1), tired(1.5), spiral(2, 3, 5.2, 'note'), drift(1, 2.6, 3.4), chord(4, 0.88), tired(1.4)],
  ],
  angler: [
    [drift(0.8, 2.8, 4.5), spinDash(0.98, 2.8), tired(1.5), drops('bubble', 'spit', 4, 0.42, 1), pulse(1.8, 3.6, 4.4), tired(1.4)],
    [spinDash(0.85, 2.8), spinDash(0.78, 2.8), tired(1.5), pulse(1.6, 4, 4.8), spiral(2, 3, 5.2, 'bubble'), tired(1.4)],
  ],
  papersun: [
    [drift(0.9, 2.8, 4), flames(2, 5, 0.9, 1.05), tired(1.4), glide(0.8), petals(1.05), tired(1.3)],
    [flames(3, 5, 0.78, 1), glide(0.7), tired(1.3), spatter(2, 7, 1.8, 5.6, 'ray'), petals(0.95), leap(0.95, 3), tired(1.4)],
  ],
  ringmaster: [
    [drift(0.8, 3, 4), cuts(3, 0.7, 0.95), tired(1.4), drops('maskling', 'throw', 4, 0.42, 1), leap(0.98, 2.9), tired(1.4)],
    [cuts(4, 0.58, 0.86), spinDash(0.8, 2.6), tired(1.4), drops('maskling', 'throw', 7, 0.3, 0.95), petals(0.95), leap(0.9, 3), tired(1.4)],
  ],
  glasswing: [
    [glide(0.9), spiral(2, 3, 5, 'shard'), tired(1.4), drift(0.8, 3, 5), petals(1.05), sweep(2, 0.75, 1), tired(1.4)],
    [petals(0.95), glide(0.7), spiral(2.4, 4, 5.2, 'shard'), tired(1.3), sweep(3, 0.6, 0.9), drops('shard', 'shake', 7, 0.3, 0.95), tired(1.4)],
  ],
  greeter: [
    [drift(1, 2.8, 3.6), petals(1.05), blooms(6, 0.22, 1), tired(1.5), spiral(2, 3, 5, 'glyph'), tired(1.4)],
    [blooms(8, 0.18, 0.95), hour(6, 0.34, 0.95), tired(1.4), petals(0.92), spiral(2.4, 4, 5.2, 'glyph'), drift(1, 3, 3.4), tired(1.3)],
    [page(4, 0.25, 1.1), petals(0.9), blooms(9, 0.16, 0.95), tired(1.5), hour(7, 0.3, 0.9, -1), spiral(2, 4, 5.4, 'glyph'), tired(1.3)],
  ],
  television: [
    [drift(0.8, 2.6, 5), glare(1.1), tired(1.4), page(4, 0.28, 1.1), tired(1.2), thump(1, 4.2), tired(1.2)],
    [glare(0.98), page(5, 0.22, 1), tired(1.4), spatter(3, 6, 1.8, 5.6, 'glyph'), leap(0.92, 3.1), strokes(3, 0.55, 0.95), tired(1.4)],
  ],
  // It stays where it is. It has been shut for a long time.
  frontdoor: [
    [tired(0.8), post(3, 3, 0.9, 6), tired(1.1), porch(4, 0.55, 1), listen(4.2), rattle(1), tired(1)],
    [post(3, 5, 1.3, 6.2), draught(2, 4, 0.95, 1.05), listen(4), porch(5, 0.48, 0.95), bellRings(2, 1, 0.9), tired(1.2)],
    [bellRings(3, 0.9, 0.85), porch(4, 0.42, 0.9), listen(3.8), draught(3, 5, 0.85, 1), post(3, 5, 1.2, 6.4), rattle(0.9), drops('scrap', 'porch', 6, 0.3, 0.95), tired(1.1)],
  ],
  mantis: [
    [drift(0.6, 3.4, 4), cuts(3, 0.7, 0.9), tired(1.4), spinDash(0.8, 2.6), spinDash(0.7, 2.6), tired(1.4), petals(1.1)],
    [cuts(4, 0.6, 0.82), spinDash(0.7, 2.6), tired(1.4), petals(1), cuts(2, 0.5, 0.7), spinDash(0.68, 2.6), spinDash(0.62, 2.6), tired(1.6)],
  ],
  stag: [
    [drift(0.6, 2.8, 6), charge(1), charge(0.9), tired(1.7), icicles(5, 0.32, 0.95), thump(0.9, 4.2), tired(1.2)],
    [charge(0.85), charge(0.8), charge(0.75), tired(1.8), icicles(8, 0.26, 0.9), drift(0.4, 2.8, 5), thump(0.8, 4.6), tired(1)],
  ],
  hands: [
    [drift(0.6, 3, 5), slaps(3, 0.7, 0.98), tired(1.3), chord(3, 0.95), chord(3, 0.85), tired(1.2), scale(9, 0.85), tired(1.1)],
    [slaps(4, 0.6, 0.9), tired(1.3), scale(10, 0.8), chord(4, 0.85), tired(1.3), spiral(2, 3, 5.4, 'note'), slaps(2, 0.45, 0.8), tired(1.2)],
  ],
  master: [
    [drift(0.7, 2.8, 6), lamps(3, 0.55, 0.9), signal(1), tired(1.4), baton(0.8), lamps(2, 0.4, 0.85), tired(1.2)],
    [lamps(4, 0.42, 0.85), signal(1), baton(0.75), tired(1.4), lamps(3, 0.4, 0.8), baton(0.7), signal(1), tired(1.2)],
  ],
  // Only in the lesson, and very tired.
  hare: [[drift(1, 1.8), leap(1.5, 2.4), tired(2.6)]],
  // Three masks: the Wave, the Wolf, the Moon.
  understudy: [
    [drift(2.2, 3.4, 1.5), sweep(3, 0.75, 1), tired(1), drift(1.6, 3.4, 1.5), sweep(2, 0.7, 0.95), tired(1)],
    [drift(0.6), leap(0.95, 2.7), leap(0.9, 2.7), leap(0.88, 2.7), tired(1.9)],
    [drift(1.8, 3.4, 1.5), moons(5, 0.45, 1), tired(1), leap(0.88, 2.7), moons(4, 0.38, 0.95), leap(0.88, 2.7), tired(1)],
  ],
  heron: [
    [drift(0.7, 3, 6), stab(3, 0.75, 0.8), tired(1.3), glide(0.7), gust(0.95), stab(2, 0.7, 0.8), tired(1.2)],
    [stab(2, 0.65, 0.75, 3), glide(0.6), stab(4, 0.6, 0.75), tired(1.6), gust(0.85), stab(1, 0, 0.75, 3), glide(0.6), tired(1.1)],
  ],
  dancer: [
    [drift(0.6, 3.4, 5), spinDash(0.75), spinDash(0.65), spinDash(0.65), tired(1.6), spiral(2.6, 3, 5.6, 'note'), tired(0.9)],
    [spinDash(0.68), spinDash(0.6), spinDash(0.55), spinDash(0.55), tired(1.6), spiral(3, 4, 5.8, 'note'), drift(0.4, 3.4, 5), tired(0.9)],
  ],
  moonface: [
    [drift(1, 2.4, 5), coats(5, 0.42, 1), tired(1.4), pulse(1.7, 3.4, 5), tired(1.2)],
    [drift(0.6, 2.6, 5), coats(8, 0.34, 0.95), tired(1.2), pulse(1.5, 3.9, 5.2), coats(3, 0.3, 0.9), tired(1.4)],
  ],
  candle: [
    [drift(0.9, 2, 5), wax(4, 0.5, 0.92, 2.6), tired(0.8), swell(2.4), flames(3, 4, 0.8, 0.95), tired(1.2)],
    [drift(0.5, 2.2, 5), wax(5, 0.46, 0.88, 2.7), swell(2.2), flames(4, 5, 0.75, 0.9), tired(1.2), wax(3, 0.4, 0.85, 2.6), tired(0.7)],
  ],
  quill: [
    [strokes(2, 0.75, 0.95), tired(0.5), refill(), spatter(2, 6, 1.7, 6, 'spit'), glide(0.7), page(5, 0.25, 1.1), tired(0.8), refill(), strokes(2, 0.7, 0.95), tired(0.8)],
    [strokes(4, 0.6, 0.9), tired(0.8), refill(), spatter(2, 7, 1.8, 6.4, 'spit'), glide(0.6), page(6, 0.18, 1), refill(), tired(1)],
  ],
  unpicker: [
    [drift(0.8, 2.6, 5), snip(3, 0.7, 0.95), tired(1.5), hands(1), drift(0.5), spatter(2, 7, 1.8, 6.5, 'pin'), tired(1.3)],
    [drift(0.5, 2.8, 5), hands(0.95), hands(0.95), tired(1.4), snip(4, 0.6, 0.95), spinDash(0.9, 3), tired(1.6), spiral(1.8, 3, 5.2, 'pin', 0.2)],
    [grid(3, 1.15), tired(1.4), hands(0.95), spinDash(0.85, 3), snip(3, 0.55, 0.9), tired(1.7), spiral(2.2, 4, 5.2, 'pin', 0.22), tired(1)],
  ],
};

export function updateBoss(s, b, dt) {
  if (b._meet) { meeting(s, b, dt); return; }
  const cycles = b.type === 'self' ? (OWN[s.kitId] ??= selfMoves(s.kitId)) : MOVES[b.type], phase = Math.min(cycles.length, 1 + Math.floor((1 - b.hp / b.maxHp) * cycles.length));
  if (phase > b.phase) {
    b.phase = phase; b._i = -1; b._act = null; b._addT = 0; b._pause = 1.1; b.y = 0;
    dropHazards(s, b.uid);
    emit(s, 'bossPhase', { phase, x: b.x, z: b.z });
  }
  callAdds(s, b, dt);
  updateTrick(s, b, dt);
  if (b.stun > 0 || b.hp <= 0) return;
  if (b._pause > 0) { b._pause -= dt; b.anim = 'phase'; b.attackT = 0; return; }
  if (!b._act) {
    const list = cycles[b.phase - 1];
    b._i = ((b._i ?? -1) + 1) % list.length;
    b._act = list[b._i]; b._d = { t: 0 }; b.y = 0;
    b._act.start?.(s, b, b._d);
  }
  b._d.t += dt;
  if (b._act.tick(s, b, b._d, dt) && b._act) { b._act = null; b.attackT = 0; }
}

// Company. The Cloth Doll and the Marionette fight with whatever is about, so they always have some; the others mostly face it alone.
function callAdds(s, b, dt) {
  const adds = s.enemies.length - 1, cushions = s.props.some((q) => q.kind === 'pincushion' && q._arena === s.arena);
  b._addT = (b._addT ?? 1.5) - dt * (adds > 0 ? 1 : cushions ? 1.6 : 3);
  if (b._addT > 0) return;
  if (adds >= 4) { b._addT = 1; return; }
  const needy = s.tutorial || s.kitId === 'sew' || s.kitId === 'swing';
  b._addT = (needy ? 7 : 13) * (s.knots >= 6 ? 1.35 : 1);
  const n = needy ? 2 : 1 + (s._depth > 2 ? 1 : 0), base = rand(s) * TAU, from = DREAMS[s.dream].last ? DREAMS[pick(s, s.route)] : DREAMS[s.dream], type = pick(s, from.adds); // the last one calls on every dream that was crossed
  for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) {
    const a = base + i * 0.5 + k * 0.8, at = inside(s, b.x + Math.sin(a) * 4.5, b.z + Math.cos(a) * 4.5, 1.2);
    if (dist(at, s.player) < 4) continue;
    const e = spawnEnemy(s, type, at.x, at.z, { add: true, hp: 0.75 });
    if (e) e._cd = s.tutorial ? 1e9 : range(s, 1.5, 3.5);
    break;
  }
}
