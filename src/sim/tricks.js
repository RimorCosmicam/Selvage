// How each guardian is beaten. Every one has a weakness of its own that the player works out and sets off:
// it answers to where the doll stands, when she dashes or how hard she hits, never to one hero's weapon.
// A trick that comes off costs the guardian a piece of its health and leaves it open.
//
// s.boss.trick = { hint, k: 0..1 how far along, marks: [{ kind, x, z, r, on, n }], line: null | { x, z, x2, z2, on } }
import { TAU, angleDiff, charm, clamp, dist, emit, rand, range, segDist } from './util.js';
import { dropHazards, hurt, letIn } from './combat.js';
import { inPool, inSpot, mirrored } from './rules.js';
import { deepIn, offTear, wet } from './newrules.js';

export const OPEN = 4; // seconds a guardian stays open
const SHARE = 0.17; // of its health, lost at once
const inside = (s, x, z, m) => {
  const a = s.layout.arenas[s.arena], dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), k = d > a.radius - m ? (a.radius - m) / d : 1;
  return { x: a.x + dx * k, z: a.z + dz * k };
};
const touched = (s, m) => dist(s.player, m) < m.r + 0.4;
const step = (s, m, n) => { m.on = true; emit(s, 'trick', { x: m.x, z: m.z, n }); };

export function openUp(s, b) {
  const T = s.boss?.trick;
  if (!T || b.stun > 0 || b.hp <= 0) return;
  b.stun = OPEN * (1 + 0.25 * charm(s, 'wedge')); b._act = null; b.attackT = 0; b.y = 0; b._pause = 0;
  b.anim = 'tired';
  dropHazards(s, b.uid);
  T.k = 0; T.marks = []; T.line = null; T._t = 0; T._up = false; T.count++;
  emit(s, 'stagger', { x: b.x, z: b.z });
  hurt(s, b, (b.maxHp * SHARE) / 2.2); // open already, so it counts for more
}

const TRICKS = {
  understudy: { hint: 'Lure it into the limelight and keep it there',
    tick(s, b, T, dt) {
      T.k = clamp(T.k + (inSpot(s, b.x, b.z) && b.y < 0.5 ? dt / 1.2 : -dt * 0.3), 0, 1);
      return T.k >= 1;
    } },
  // Set off by its own moves: see stab() and charge() in bosses.js.
  heron: { hint: 'Stay close, then sidestep its last jab: the beak gets stuck' },
  stag: { hint: 'Stand near the glass and let it charge: the antlers get stuck' },
  dancer: { hint: 'Run in rings around her until she is dizzy',
    tick(s, b, T, dt) {
      const p = s.player, a = Math.atan2(p.x - b.x, p.z - b.z), d = dist(p, b), by = T._a === undefined ? 0 : angleDiff(a, T._a);
      T._a = a; T._sum ??= 0;
      if (d < 8.5 && Math.abs(by) < 0.3) T._sum = T._sum * by < 0 ? T._sum + by * 0.5 : T._sum + by;
      T._sum -= Math.sign(T._sum) * Math.min(Math.abs(T._sum), dt * 0.12);
      T.k = clamp(Math.abs(T._sum) / (TAU * 1.1), 0, 1);
      if (T.k < 1) return false;
      T._sum = 0; return true;
    } },
  moonface: { hint: 'Touch all three night-lights: it cannot bear the light',
    set(s, b, T) {
      const a = s.layout.arenas[s.arena], g = rand(s) * TAU;
      T.marks = [0, 1, 2].map((i) => ({ kind: 'light', x: a.x + Math.sin(g + i * TAU / 3) * a.radius * 0.6, z: a.z + Math.cos(g + i * TAU / 3) * a.radius * 0.55, r: 1.5, on: false, left: 0 }));
    },
    tick(s, b, T, dt) {
      for (const m of T.marks) {
        if (touched(s, m)) { if (!m.on) step(s, m, T.marks.filter((q) => q.on).length); m.left = 14; }
        else if (m.on && (m.left -= dt) <= 0) m.on = false;
      }
      T.k = T.marks.filter((m) => m.on).length / 3;
      return T.k >= 1;
    } },
  candle: { hint: 'When its flame swells, hit it hard to put it out',
    tick(s, b, T) {
      if (b.anim !== 'swell') { T._hp = undefined; T.k = 0; return false; }
      T._hp ??= b.hp;
      T.k = clamp((T._hp - b.hp) / (b.maxHp * 0.045), 0, 1);
      return T.k >= 1;
    } },
  quill: { hint: 'When it goes back for ink, reach the inkwell first',
    tick(s, b, T) {
      const m = T.marks[0];
      if (b.anim !== 'refill') { T.marks = []; T.k = 0; return false; }
      if (!m) return false;
      T.k = clamp(1 - (dist(s.player, m) - m.r) / 9, 0, 1);
      if (!touched(s, m)) return false;
      step(s, m, 0); return true;
    } },
  mantis: { hint: 'Dash through it while it slides',
    tick(s, b, T, dt) {
      T._d = s.player.dashing ? 0.3 : Math.max(0, (T._d ?? 0) - dt);
      return T._d > 0 && b.anim === 'dash' && dist(b, s.player) < b.radius + 2.3;
    } },
  hands: { hint: 'Step on the notes in order: 1, 2, 3',
    set(s, b, T) {
      const a = s.layout.arenas[s.arena]; T.marks = [];
      for (let i = 0; i < 3; i++) for (let k = 0; k < 30; k++) {
        const g = rand(s) * TAU, d = Math.sqrt(rand(s)) * a.radius * 0.72, at = { x: a.x + Math.sin(g) * d, z: a.z + Math.cos(g) * d };
        if (k < 29 && [...T.marks, s.player].some((m) => dist(m, at) < 4)) continue;
        T.marks.push({ kind: 'note', ...at, r: 1.5, on: false, n: i + 1 }); break;
      }
    },
    tick(s, b, T) {
      const i = T.marks.findIndex((m) => !m.on);
      if (i >= 0 && touched(s, T.marks[i])) step(s, T.marks[i], i);
      T.k = T.marks.filter((m) => m.on).length / 3;
      return T.k >= 1;
    } },
  // The train itself opens him: see strikeAll() in rules.js.
  master: { hint: 'His train runs from you through the middle: put him in its way',
    tick(s, b, T) {
      const a = s.layout.arenas[s.arena], p = s.player, dx = a.x - p.x, dz = a.z - p.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l;
      const off = Math.abs((b.x - p.x) * uz - (b.z - p.z) * ux);
      T.k = clamp(1 - (off - 1.5) / 4, 0, 1);
      const reach = a.radius + l;
      T.line = { x: p.x, z: p.z, x2: p.x + ux * reach, z2: p.z + uz * reach, on: T.k >= 1 };
      return false;
    } },
  // ---- The Long Way Home
  lorry: { hint: 'It cannot see behind itself: get behind it and stay there',
    tick(s, b, T, dt) {
      const p = s.player, back = Math.abs(angleDiff(Math.atan2(p.x - b.x, p.z - b.z), b.facing)) > 1.75 && dist(p, b) < 7.5;
      T.k = clamp(T.k + (back ? dt / 1.5 : -dt * 0.25), 0, 1);
      T.marks[0] ??= { kind: 'behind', x: 0, z: 0, r: 1.9, on: false };
      Object.assign(T.marks[0], inside(s, b.x - Math.sin(b.facing) * 3.9, b.z - Math.cos(b.facing) * 3.9, 0.5), { on: back });
      return T.k >= 1;
    } },
  marrow: { hint: 'It cannot stop drinking: keep it close to the sprinkler until it bursts',
    tick(s, b, T, dt) { T.k = clamp(T.k + (wet(s, b.x, b.z, b.radius * 0.5) && b.y < 0.5 ? dt / 1.5 : -dt * 0.06), 0, 1); return T.k >= 1; } },
  // Set off by the places themselves: see newrules.js.
  yarddog: { hint: 'The magnet comes down where you are: bring the dog under it',
    tick(s, b, T) { const r = s.rule; T.k = r.id === 'magnet' ? clamp(1 - (dist(r, b) - r.radius) / 8, 0, 1) * (r.warn ? 1 : 0.7) : 0; return false; } },
  hermit: { hint: 'It is heavy when it is wet: have it stand in the sea as the tide goes out',
    tick(s, b, T) { const d = deepIn(s, b.x, b.z); T.k = d > 0 ? clamp(0.4 + (s.rule.t - 0.6) * 1.8, 0.4, 0.95) : 0; return false; } },
  scarecrow: { hint: 'Hit it from every side, and the straw comes out',
    set(s, b, T) { T.marks = [0, 1, 2].map((i) => ({ kind: 'side', x: b.x, z: b.z, r: 1, on: false, _a: (i / 3) * TAU })); T._hp = b.hp; },
    tick(s, b, T) {
      const p = s.player, g = Math.atan2(p.x - b.x, p.z - b.z);
      for (const [i, m] of T.marks.entries()) {
        m.x = b.x + Math.sin(m._a) * 3; m.z = b.z + Math.cos(m._a) * 3;
        if (b.hp < T._hp - 1 && !m.on && Math.abs(angleDiff(g, m._a)) < TAU / 6) step(s, m, i);
      }
      T._hp = b.hp;
      T.k = T.marks.filter((m) => m.on).length / 3;
      return T.k >= 1;
    } },
  // Lightning opens it: see strikeAll() in rules.js.
  weathercock: { hint: 'The lightning follows you: stand by it when the mark appears',
    tick(s, b, T) { const near = s.rule.id === 'bolt' && s.rule.warn ? s.rule.lanes.reduce((v, l) => Math.min(v, dist(l, b) - l.radius - b.radius), 9) : 9; T.k = clamp(1 - near / 6, 0, 1); return false; } },
  toad: { hint: 'When its tongue is out, dash across it',
    tick(s, b, T, dt) {
      const p = s.player, l = T.line;
      T._d = p.dashing ? 0.2 : Math.max(0, (T._d ?? 0) - dt);
      T.k = l ? 1 - l.t : 0;
      return !!l && T._d > 0 && segDist(p.x, p.z, l.x, l.z, l.x2, l.z2) < 0.9;
    } },
  boar: { hint: 'It follows your scent: cross your own tracks to lose it',
    tick(s, b, T, dt) {
      const p = s.player, L = (T._path ??= []); T._go = (T._go ?? 0) + Math.hypot(p.vx, p.vz) * dt;
      const l = L.at(-1);
      if (!l || dist(l, p) > 0.6) { L.push({ x: p.x, z: p.z, d: T._go }); if (L.length > 70) L.shift(); }
      const from = L[0] ? T._go - L[0].d : 0;
      T.k = clamp(from / 15, 0, 1) * 0.9;
      const met = L.some((q) => T._go - q.d > 14 && dist(q, p) < 0.7);
      T.line = L.length > 4 ? { x: p.x, z: p.z, x2: L[0].x, z2: L[0].z, on: from > 14, path: L } : null;
      if (met) { T._path = []; T._go = 0; }
      return met;
    } },
  dragon: { hint: 'Run round behind it and tread on its tail',
    always(s, b, dt) {
      const m = b._tail ??= { x: b.x - Math.sin(b.facing) * 5, z: b.z - Math.cos(b.facing) * 5 }, long = 5.6;
      // The tail is drawn along behind, and swings away from whoever comes for it.
      const p = s.player, l = dist(p, m) || 1, away = l < 5 && b.stun <= 0 ? 2.1 * dt : 0;
      m.x += ((m.x - p.x) / l) * away; m.z += ((m.z - p.z) / l) * away;
      const d = dist(m, b) || 1;
      if (d > long || d < long - 1) { const k = d > long ? long / d : 1 + (dt * 3) / d; m.x = b.x + (m.x - b.x) * k; m.z = b.z + (m.z - b.z) * k; }
      Object.assign(m, inside(s, m.x, m.z, 0.6));
    },
    tick(s, b, T) {
      const m = T.marks[0] ??= { kind: 'tail', x: 0, z: 0, r: 1.3, on: false }, p = s.player;
      m.x = b._tail.x; m.z = b._tail.z;
      T.k = clamp(1 - (dist(p, m) - m.r) / 8, 0, 1);
      if (!touched(s, m)) return false;
      step(s, m, 0); return true;
    } },
  toller: { hint: 'Dash through the sound of it',
    tick(s, b, T) { T.k = clamp(T._through ?? 0, 0, 1); if (T.k < 1) return false; T._through = 0; return true; } },
  frontdoor: { hint: 'When somebody stirs inside, go and wait on the mat',
    always(s, b) { const a = s.layout.arenas[s.arena]; b.x = a.x; b.z = a.z - a.radius + 0.9; b.y = 0; b.facing = 0; b.vx = b.vz = 0; },
    tick(s, b, T, dt) {
      if (b.anim !== 'listen') { T.k = 0; T.marks = []; return false; }
      T.marks[0] ??= { kind: 'mat', x: b.x, z: b.z + b.radius + 2, r: 2.1, on: false };
      const here = touched(s, T.marks[0]) && !s.player.dashing;
      T.k = clamp(T.k + (here ? dt / 0.8 : -dt * 0.6), 0, 1); return T.k >= 1;
    } },
  // ---- The Way In
  // Coming down on it opens it: see runCaps() in rules.js.
  capking: { hint: 'Let a glowing cap throw you onto its head',
    tick(s, b, T) {
      if (s.rule.id !== 'caps') return false;
      const p = s.player, near = s.rule.lanes.filter((c) => c.rest <= 0).sort((x, y) => dist(x, p) - dist(y, p))[0];
      T.marks = near ? [Object.assign(T.marks[0] ?? { kind: 'cap', on: false }, { x: near.x, z: near.z, r: near.radius })] : [];
      T.k = s.rule.fly ? 1 : near ? clamp(1 - (dist(near, p) - 1) / 9, 0, 0.9) : 0; return false;
    } },
  rootorgan: { hint: 'Lead it onto a root that is lit, and let that burst under it',
    tick(s, b, T) { const L = s.rule.id === 'sprout' ? s.rule.lanes : []; T.k = L.length ? clamp(1 - (Math.min(...L.map((l) => segDist(b.x, b.z, l.x, l.z, l.x2, l.z2))) - 1) / 6, 0, 1) : 0; return false; } },
  angler: { hint: 'Light three lamps at once: its own goes out',
    tick(s, b, T) {
      const L = s.rule.id === 'glow' ? s.rule.lanes : [], p = s.player, on = L.filter((l) => l.lit > 0), next = L.filter((l) => l.rest <= 0).sort((x, y) => dist(x, p) - dist(y, p))[0];
      T.k = Math.min(1, on.length / 3); T.marks = next ? [Object.assign(T.marks[0] ?? { kind: 'lamp', on: false }, { x: next.x, z: next.z, r: 1.25 })] : [];
      if (on.length < 3) return false; for (const l of on) l.lit = 0; return true;
    } },
  papersun: { hint: 'Stand across the tear from it as the floor opens: it falls in',
    tick(s, b, T) { const r = s.rule; T.k = r.id === 'tear' && (r.warn || r.active) ? clamp(1 - (Math.abs(offTear(s, b.x, b.z)) - 1.6) / 7, 0, 1) : 0; return false; } },
  ringmaster: { hint: 'Three masks lie on the floor: tread on the one it is wearing',
    set(s, b, T) { const a = s.layout.arenas[s.arena], g = rand(s) * TAU; T.marks = [0, 1, 2].map((i) => ({ kind: `face${i + 1}`, x: a.x + Math.sin(g + i * TAU / 3) * a.radius * 0.58, z: a.z + Math.cos(g + i * TAU / 3) * a.radius * 0.58, r: 1.4, on: false, n: i + 1 })); T._face = s.rule.face; },
    tick(s, b, T, dt) {
      const f = s.rule.id === 'masks' ? s.rule.face ?? 0 : 0, m = T.marks[f]; b.mask = f; T.want = f; T._wait = Math.max(0, (T._wait ?? 0) - dt);
      if (T._face !== f) { T._face = f; T._wait = 0.5; } // it has just changed: standing there already does not count at once
      T.k = m ? clamp(1 - (dist(s.player, m) - m.r) / 9, 0, 1) : 0; if (!m || T._wait > 0 || !touched(s, m)) return false; step(s, m, f); return true;
    } },
  glasswing: { hint: 'Everything here has an opposite: keep the middle of the stage between you and it',
    tick(s, b, T, dt) {
      const a = s.layout.arenas[s.arena], p = s.player, far = Math.min(dist(p, a), dist(b, a)) > 2.2, off = Math.abs(angleDiff(Math.atan2(p.x - a.x, p.z - a.z) + Math.PI, Math.atan2(b.x - a.x, b.z - a.z))), on = far && off < 0.42;
      T.k = clamp(T.k + (on ? dt / 1.5 : -dt * 0.18), 0, 1); T.line = far && off < 1.2 ? { x: p.x, z: p.z, x2: b.x, z2: b.z, on } : null; return T.k >= 1;
    } },
  greeter: { hint: 'It wants to show you the flowers: be close to it when the floor blooms, twice',
    tick(s, b, T) { const near = s.rule.id === 'bloom' && s.rule.warn ? clamp(1 - (dist(s.player, b) - 5) / 6, 0, 1) : 0; T.k = clamp(((T._saw ?? 0) + near * 0.9) / 2, 0, 1); return false; } },
  television: { hint: 'When the picture freezes, get round behind it and pull out the plug',
    tick(s, b, T) { T.marks = []; T.k = 0; return false; } },
  lotus: { hint: 'When its petals close, stay close to it until they open',
    tick(s, b, T, dt) {
      if (b.anim !== 'closed') { T.k = 0; T.marks = []; return false; }
      T.marks[0] ??= { kind: 'behind', x: 0, z: 0, r: 4.3, on: false }; const near = dist(s.player, b) < 4.7;
      Object.assign(T.marks[0], { x: b.x, z: b.z, on: near }); T.k = clamp(T.k + (near ? dt / 1.6 : -dt * 0.5), 0, 1); return T.k >= 1;
    } },
  // The great eye opens it: see runGaze() in rules.js.
  watcher: { hint: 'The great eye follows you: lead its look onto the guardian',
    tick(s, b, T) { T.k = s.rule.id === 'gaze' && s.rule.warn ? clamp(1 - (dist(s.rule, b) - s.rule.radius) / 7, 0, 1) : 0; return false; } },
  facade: { hint: 'Its reflection is the real one: go and stand in it',
    tick(s, b, T, dt) {
      if (s.rule.id !== 'glass') return false;
      const m = T.marks[0] ??= { kind: 'reflection', x: 0, z: 0, r: 1.7, on: false };
      Object.assign(m, inside(s, mirrored(s, b).x, mirrored(s, b).z, 0.8)); m.on = touched(s, m); m.facing = b.facing;
      T.k = clamp(T.k + (m.on ? dt / 0.75 : -dt * 0.6), 0, 1); return T.k >= 1;
    } },
  // The ball opens it: see rollBall() in rules.js.
  underbed: { hint: 'Dash into the big ball and send it rolling into it',
    tick(s, b, T) {
      const r = s.rule; if (r.id !== 'ball') return false;
      const p = s.player, l = Math.hypot(r.x - p.x, r.z - p.z) || 1, x = b.x - r.x, z = b.z - r.z, d = Math.hypot(x, z) || 1, line = ((r.x - p.x) * x + (r.z - p.z) * z) / (l * d);
      T.k = r.kicked ? 1 : clamp(line, 0, 1) * clamp(1 - (l - 2.5) / 7, 0, 1) * 0.95; T.marks = [Object.assign(T.marks[0] ?? { kind: 'behind', on: false }, inside(s, r.x - (x / d) * 2.6, r.z - (z / d) * 2.6, 0.5), { r: 1.1 })];
      T.marks[0].on = dist(p, T.marks[0]) < 1.6; return false;
    } },
  runclock: { hint: 'Lure it into the wet colour and keep it there',
    tick(s, b, T, dt) { T.k = clamp(T.k + (inPool(s, b.x, b.z) && b.y < 0.5 ? dt / 1.1 : -dt * 0.25), 0, 1); return T.k >= 1; } },
  counter: { hint: 'It counts to three out loud: dash on three',
    tick(s, b, T) {
      if (b.anim !== 'count') { T.k = 0; T._did = false; return false; }
      const at = b._beat ?? 0; T.k = clamp(at / 3, 0, 1); T.n = Math.floor(at);
      if (s.player.dashing && !T._did) { T._did = true; if (at > 2.72 && at < 3.5) return true; }
      return false;
    } },
  self: { hint: 'It holds out its hands: stand still, and let it',
    tick(s, b, T, dt) {
      if (b._meet) return false;
      if (b.anim !== 'offer') { T.k = 0; return false; }
      const p = s.player, still = !p.dashing && Math.hypot(p.vx, p.vz) < 0.9;
      T.k = still ? Math.min(1, T.k + dt / 1.05) : Math.max(0, T.k - dt * 3); return T.k >= 1;
    } },
  unpicker: { hint: 'Catch its loose thread and run with it',
    tick(s, b, T, dt) {
      const p = s.player;
      if (T._held) {
        if (s.stats.damageTaken > T._harm) { T._held = false; T._t = 0; T._up = false; T.line = null; T.k = 0; return false; }
        T._run += Math.hypot(p.x - T._x, p.z - T._z); T._x = p.x; T._z = p.z;
        T.k = clamp(T._run / 17, 0, 1);
        T.line = { x: b.x, z: b.z, x2: p.x, z2: p.z, on: true, thread: true };
        if (T.k < 1) return false;
        T._held = false; return true;
      }
      const m = T.marks[0] ??= { kind: 'end', x: b.x, z: b.z, r: 1.2, on: false }, back = b.facing + Math.PI, at = inside(s, b.x + Math.sin(back) * 4.2, b.z + Math.cos(back) * 4.2, 1.2), k = Math.min(1, 3 * dt);
      m.x += (at.x - m.x) * k; m.z += (at.z - m.z) * k;
      T.line = { x: b.x, z: b.z, x2: m.x, z2: m.z, on: false, thread: true };
      if (touched(s, m)) { step(s, m, 0); Object.assign(T, { _held: true, _run: 0, _x: p.x, _z: p.z, _harm: s.stats.damageTaken, marks: [] }); }
      return false;
    } },
};

export const createTrick = (type) => (TRICKS[type] ? { hint: TRICKS[type].hint, k: 0, marks: [], line: null, count: 0, _t: 0, _up: false } : null);

// Called while it is on its feet. The trick can be tried again a little after it gets up.
export function updateTrick(s, b, dt) {
  const T = s.boss.trick, D = TRICKS[b.type];
  D?.always?.(s, b, dt);
  if (!T || !D || b.spawnT > 0) return;
  T._t += dt;
  if (T._t < (T.count ? 3 : 1)) return;
  if (!T._up) { T._up = true; D.set?.(s, b, T); }
  if (D.tick?.(s, b, T, dt)) openUp(s, b);
}

// The end of the way in. It comes over, and does nothing at all. So does whoever wants to go home.
export function meeting(s, b, dt) {
  const p = s.player, T = s.boss.trick, d = dist(p, b), still = !p.dashing && Math.hypot(p.vx, p.vz) < 0.6;
  if (!b._met) { b._met = 0.01; b.stun = 0; b.y = 0; b._act = null; b.attackT = 0; dropHazards(s, b.uid); s.shots = s.shots.filter((q) => !q.hostile); for (const e of [...s.enemies]) if (e !== b) { e.hp = 0; emit(s, 'kill', { enemy: e.type, x: e.x, z: e.z, uid: e.uid }); s.enemies.splice(s.enemies.indexOf(e), 1); } }
  b.anim = 'meet'; b.facing = Math.atan2(p.x - b.x, p.z - b.z);
  if (d > 2.6) { b.x += ((p.x - b.x) / d) * 2.4 * dt; b.z += ((p.z - b.z) / d) * 2.4 * dt; }
  // For whoever cannot stop, it waits a while, and then comes in all the same.
  b._long = (b._long ?? 0) + dt; const late = b._long > 12;
  b._met = clamp(b._met + ((still || late) && d < (late ? 99 : 4.2) ? dt / 2.4 : -dt * 0.4), 0.01, 1); b.attackT = b._met;
  if (T) { T.hint = 'Put it down. Stand still, and let it in'; T.k = b._met; T.marks = []; T.line = null; }
  if (b._met >= 1) letIn(s, b);
}

// Where the quill's inkwell appears: a run away for it, and nearer the doll.
export function placeWell(s, b) {
  let best = null, top = -1e9;
  const a = s.layout.arenas[s.arena];
  for (let i = 0; i < 16; i++) {
    const g = rand(s) * TAU, at = { x: a.x + Math.sin(g) * a.radius * 0.72, z: a.z + Math.cos(g) * a.radius * 0.72 }, v = Math.min(11, dist(at, b)) - Math.abs(dist(at, s.player) - 6.5) + range(s, 0, 1);
    if (v > top) { top = v; best = at; }
  }
  if (s.boss.trick) s.boss.trick.marks = [{ kind: 'well', ...best, r: 1.3, on: false }];
  return best;
}
