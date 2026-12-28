// What the ten later places do. Same shape as rules.js, which calls in here: each entry may have
//   lay(s, a, i, ang)   what is built into the floor of arena a, kept in a.lay
//   aim(s)              where it starts when a fight begins
//   run(s, dt, c)       every step of a fight; c = { t, on, began, ended, k } for the ones that come round
//   field(s, x, z, doll, out)
// time: [cycle, first, warning, lasts]. The first is how far into the cycle a fight begins.
import { TAU, angleDiff, clamp, dist, emit, rand, range, segDist, shuffle } from './util.js';
import { openUp } from './tricks.js';
import { dropHazards, hitDoll, hurt, knock } from './combat.js';
import { strikeAll } from './rules.js';

const mid = (s) => s.layout.arenas[s.arena];
const lay = (s) => mid(s).lay ?? { ang: 0, off: 0 };
const soft = (e) => (e._def.heavy || e.elite ? 0.5 : 1);
const awake = (s) => [...s.enemies].filter((e) => e.spawnT <= 0 && e.hp > 0);
const within = (a, x, z, m) => { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz), k = d > a.radius - m ? (a.radius - m) / d : 1; return { x: a.x + dx * k, z: a.z + dz * k }; };
const shove = (s, x, z, v) => { const p = s.player, dx = p.x - x, dz = p.z - z, l = Math.hypot(dx, dz) || 1; s._push.x += (dx / l) * v; s._push.z += (dz / l) * v; };

const JET = 1.9; // how wide the water is
export const wet = (s, x, z, m = 0) => {
  const r = s.rule; if (r.id !== 'spray' || !r.active) return 0;
  const dx = x - r.x, dz = z - r.z;
  for (const k of [1, -1]) { const ux = Math.sin(r.ang) * k, uz = Math.cos(r.ang) * k; if (dx * ux + dz * uz > 0.8 && Math.abs(dx * uz - dz * ux) < JET / 2 + m) return k; }
  return 0;
};
/** How far past the waterline a point is; above nought is in the sea. */
export const deepIn = (s, x, z) => { const r = s.rule; if (r.id !== 'ebb' || r.u <= 0.02) return -1; return (x - r.x) * r.dx + (z - r.z) * r.dz - r.radius * (1 - r.u); };
/** The bright slice of the kaleidoscope: two of them, facing each other. */
export const brightAt = (s, x, z) => {
  const r = s.rule; if (r?.id !== 'facets' || !r.active) return false;
  const g = Math.atan2(x - r.x, z - r.z); return Math.abs(angleDiff(g, r.ang)) < 0.46 || Math.abs(angleDiff(g, r.ang + Math.PI)) < 0.46;
};
/** Signed distance from the line the floor tears along. */
export const offTear = (s, x, z) => { const r = s.rule; return (x - r.x) * r.dz - (z - r.z) * r.dx; };
export const MASKS = ['charge', 'burst', 'hop'];
export const FACE = ['grin', 'weep', 'moon'];

export const NEW = {
  // ---- the Allotment: a sprinkler in the middle, two jets, always turning
  spray: {
    aim(s) { const r = s.rule, a = mid(s); r.x = a.x; r.z = a.z; r.ang = lay(s).ang; r.radius = a.radius; r._soak = new Map(); },
    run(s, dt) {
      const r = s.rule; r.ang += 0.62 * dt;
      for (const [k, t] of r._soak) if (t > dt) r._soak.set(k, t - dt); else r._soak.delete(k);
      for (const e of awake(s)) {
        if (e._def.boss || r._soak.has(e.uid) || !wet(s, e.x, e.z, e.radius * 0.4)) continue;
        r._soak.set(e.uid, 2.2); e.stun = Math.max(e.stun, 0.55); emit(s, 'soaked', { x: e.x, z: e.z, uid: e.uid }); hurt(s, e, e.maxHp * 0.12 * soft(e));
      }
    },
    field(s, x, z, doll, out) { const k = wet(s, x, z); if (k) { const v = doll ? 3.4 : 6.5; out.x = Math.sin(s.rule.ang) * k * v; out.z = Math.cos(s.rule.ang) * k * v; } },
  },

  // ---- the Scrapyard: a magnet on a rail over the stage. It comes to where you are, and puts down what it lifted at the other end.
  magnet: {
    time: [9.5, 3, 1.5, 2.4],
    aim(s) { const r = s.rule, a = mid(s), g = lay(s).ang; r.dx = Math.cos(g); r.dz = Math.sin(g); r.radius = 2.7; r._at ??= -a.radius * 0.5; r.x = a.x + r.dx * r._at; r.z = a.z + r.dz * r._at; r.u = 0; r._load = []; },
    run(s, dt, c) {
      const r = s.rule, a = mid(s), p = s.player, far = a.radius * 0.72, put = () => { r.x = a.x + r.dx * r._at; r.z = a.z + r.dz * r._at; };
      if (c.warnOn) { r._at = clamp((p.x - a.x) * r.dx + (p.z - a.z) * r.dz, -far, far); }
      if (!r.warn && !c.on) { const want = clamp((p.x - a.x) * r.dx + (p.z - a.z) * r.dz, -far, far); r._at += clamp(want - r._at, -6 * dt, 6 * dt); r.u = Math.max(0, r.u - dt * 2); }
      if (r.warn) r.u = Math.min(1, r.u + dt / 1.4);
      put();
      if (c.began) {
        emit(s, 'magnet', { x: r.x, z: r.z }); r._from = r._at; r._to = (r._at > 0 ? -1 : 1) * Math.max(6, Math.min(far, Math.abs(r._at) + 3)); r._load = [];
        for (const e of awake(s)) {
          if (dist(e, r) > r.radius + e.radius * 0.4) continue;
          if (e._def.boss) { if (e.type === 'yarddog') openUp(s, e); continue; }
          if (e._pull) continue; r._load.push(e.uid); dropHazards(s, e.uid); e.stun = Math.max(e.stun, 2.8);
        }
        if (dist(p, r) < r.radius) { shove(s, r.x, r.z, 10); emit(s, 'thrown', { x: p.x, z: p.z, uid: 0 }); }
        r.lanes = [{ x: a.x + r.dx * r._to, z: a.z + r.dz * r._to, radius: 2.7 }];
      }
      if (!c.on) return;
      const k = clamp((c.t - 0.2) / 1.35, 0, 1), q = k * k * (3 - 2 * k); r.u = Math.max(0, 1 - c.t * 4); r._at = r._from + (r._to - r._from) * q; put();
      const held = r._load.map((id) => s.enemies.find((e) => e.uid === id)).filter((e) => e && !e._pull);
      if (r.lanes.length && c.t < 1.85) for (const [i, e] of held.entries()) { const g = i * 2.4, w = i ? 0.7 : 0, at = within(a, r.x + Math.cos(g) * w, r.z + Math.sin(g) * w, e.radius); e.x = at.x; e.z = at.z; e.y = Math.min(3.1, c.t * 14); e._vy = 0; e._kx = e._kz = 0; }
      else if (r.lanes.length) {
        const l = r.lanes[0]; r.lanes = []; r._hit = new Set(r._load); r._load = []; emit(s, 'clang', { x: l.x, z: l.z });
        for (const e of held) { e.y = 0; e.stun = Math.max(e.stun, 1.2); hurt(s, e, e.maxHp * 0.45 * soft(e)); }
        strikeAll(s, (x, z, m) => Math.hypot(x - l.x, z - l.z) < l.radius + m * 0.4, 0.35, 1.4, 1, (e) => { e.anim = 'flat'; });
      }
    },
  },

  // ---- the Harbour: the sea comes in over half the floor, always from the same side
  ebb: {
    time: [13.5, 4.5, 1.5, 6.6],
    aim(s) { const r = s.rule, a = mid(s), g = lay(s).ang; r.x = a.x; r.z = a.z; r.dx = Math.cos(g); r.dz = Math.sin(g); r.radius = a.radius; r.u = 0; r.out = false; },
    run(s, dt, c) {
      const r = s.rule; if (c.began) { r._hit = new Set(); r.out = false; }
      r.u = c.on ? clamp(c.t / 1.3, 0, 1) * clamp((6.6 - c.t) / 1.6, 0, 1) : 0; const going = c.on && c.t > 5;
      if (going && !r.out) { r.out = true; emit(s, 'ebbing', { x: r.x + r.dx * 5, z: r.z + r.dz * 5 }); for (const e of awake(s)) if (e.type === 'hermit' && deepIn(s, e.x, e.z) > 0) openUp(s, e); }
      if (c.on && c.t < 1.5) for (const e of awake(s)) if (!e._def.boss && !r._hit.has(e.uid) && deepIn(s, e.x, e.z) > 0) { r._hit.add(e.uid); e.stun = Math.max(e.stun, 0.8); hurt(s, e, e.maxHp * 0.16 * soft(e)); }
    },
    field(s, x, z, doll, out) { const r = s.rule; if (deepIn(s, x, z) <= 0) return; out.slow = doll ? 0.82 : 0.55; if (r.out) { const v = doll ? 1.8 : 3.4; out.x = r.dx * v; out.z = r.dz * v; } },
  },

  // ---- the Root Cathedral: the roots in the floor are always the same ones. Some light up, and burst.
  sprout: {
    time: [8, 2.5, 1.5, 0.5],
    lay(s, a, i, ang) {
      return { roots: Array.from({ length: 6 }, (_, k) => {
        const g = ang + (k * Math.PI) / 6 + range(s, -0.12, 0.12), o = (k % 2 ? 1 : -1) * a.radius * range(s, 0.12, 0.5), h = Math.sqrt(a.radius ** 2 - o * o) - 0.3, ux = Math.cos(g), uz = Math.sin(g), x = a.x - uz * o, z = a.z + ux * o;
        return { x: x - ux * h, z: z - uz * h, x2: x + ux * h, z2: z + uz * h, width: 1.8 };
      }) };
    },
    aim(s) { s.rule.lanes = []; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, L = lay(s).roots ?? [];
      if (c.warnOn) { const near = [...L].sort((a, b) => segDist(p.x, p.z, a.x, a.z, a.x2, a.z2) - segDist(p.x, p.z, b.x, b.z, b.x2, b.z2)); r.lanes = [near[0], ...shuffle(s, near.slice(1))].slice(0, 3).filter(Boolean); }
      if (c.began) { r._hit = new Set(); emit(s, 'burstRoots', { x: r.lanes[0]?.x ?? p.x, z: r.lanes[0]?.z ?? p.z }); strikeAll(s, (x, z, m) => r.lanes.some((l) => segDist(x, z, l.x, l.z, l.x2, l.z2) < l.width / 2 + m * 0.4), 0.36, 1.5, 1, (e) => { e._vy = 8; }); }
      if (c.ended) r.lanes = [];
    },
  },

  // ---- the Glowing Deep: dark, but for the lamps that grow there. They light when they are touched.
  glow: {
    lay(s, a, i, ang) { return { lamps: Array.from({ length: 5 }, (_, k) => { const g = ang + (k / 5) * TAU, d = a.radius * (k % 2 ? 0.44 : 0.66); return { x: a.x + Math.cos(g) * d, z: a.z + Math.sin(g) * d }; }) }; },
    aim(s) { s.rule.lanes = (lay(s).lamps ?? []).map((l) => ({ ...l, radius: 4.1, lit: 0, rest: 0 })); },
    run(s, dt) {
      const r = s.rule, p = s.player; if (!r.lanes.length) this.aim(s);
      for (const l of r.lanes) {
        l.lit = Math.max(0, l.lit - dt); l.rest = Math.max(0, l.rest - dt);
        if (l.rest > 0 || Math.hypot(p.x - l.x, p.z - l.z) > 1.25) continue;
        l.lit = 11; l.rest = 11.6; emit(s, 'lampLit', { x: l.x, z: l.z, n: r.lanes.filter((q) => q.lit > 0).length });
        for (const e of awake(s)) if (!e._def.boss && Math.hypot(e.x - l.x, e.z - l.z) < l.radius + e.radius * 0.4) { e.stun = Math.max(e.stun, 1.4); knock(e, l.x, l.z, 5); hurt(s, e, e.maxHp * 0.2 * soft(e)); }
      }
    },
    field(s, x, z, doll, out) { if (!doll && s.rule.lanes.some((l) => l.lit > 0 && Math.hypot(x - l.x, z - l.z) < l.radius)) out.slow = 0.6; },
  },

  // ---- the Paper Sky: the floor tears along one line, and folds back
  tear: {
    time: [10.5, 4, 1.6, 3.4],
    aim(s) { const r = s.rule, a = mid(s), L = lay(s); r.dx = Math.cos(L.ang); r.dz = Math.sin(L.ang); r.x = a.x - r.dz * (L.off || 0); r.z = a.z + r.dx * (L.off || 0); r.radius = a.radius; r.width = 0; },
    run(s, dt, c) {
      const r = s.rule, a = mid(s), p = s.player; if (c.began) { r._hit = new Set(); emit(s, 'tearing', { x: r.x, z: r.z }); }
      r.width = c.on ? 3.3 * clamp(c.t / 0.3, 0, 1) * clamp((3.4 - c.t) / 0.5, 0, 1) : 0; if (r.width < 1) return;
      for (const e of awake(s)) {
        const o = offTear(s, e.x, e.z); if (r._hit.has(e.uid) || Math.abs(o) > r.width / 2) continue;
        r._hit.add(e.uid); if (e._def.boss) { if (e.type === 'papersun') openUp(s, e); continue; }
        // It drops through, and comes down again out of the sky beside the tear.
        const k = (o < 0 ? -1 : 1) * (r.width / 2 + 1.6) - o, at = within(a, e.x + r.dz * k, e.z - r.dx * k, e.radius); e.x = at.x; e.z = at.z; e.y = 7; e._vy = -4; e._kx = e._kz = 0; dropHazards(s, e.uid);
        e.stun = Math.max(e.stun, 2); emit(s, 'fellThrough', { x: e.x, z: e.z, uid: e.uid }); hurt(s, e, e.maxHp * 0.42 * soft(e));
      }
      const o = offTear(s, p.x, p.z);
      if (Math.abs(o) < r.width / 2 - 0.2 && !r._hit.has(0) && !p.dashing && !p.zipping && !s.kit?.under) { r._hit.add(0); const k = o < 0 ? 1 : -1; hitDoll(s, 1, p.x + r.dz * k, p.z - r.dx * k); }
    },
    field(s, x, z, doll, out) { const r = s.rule; if (r.width < 1) return; const o = offTear(s, x, z), d = Math.abs(o); if (d < 4.2 && d > 0.1) { const v = (doll ? 0.9 : 1.7) * (1 - d / 4.4) * -Math.sign(o); out.x = r.dz * v; out.z = -r.dx * v; } },
  },

  // ---- the Carnival Of Masks: everybody changes faces, and fights the way the face does
  masks: {
    time: [9, 5, 1, 0.3],
    aim(s) { s.rule.face ??= Math.floor(rand(s) * 3); },
    run(s, dt, c) {
      const r = s.rule; if (!c.began) return; r.face = (r.face + 1 + Math.floor(rand(s) * 2)) % 3; emit(s, 'masks', { x: mid(s).x, z: mid(s).z, face: r.face });
      for (const e of awake(s)) {
        if (e._def.boss || e._pull) continue; let n = Math.floor(rand(s) * 3); if (n === e.mask) n = (n + 1) % 3;
        e.mask = n; dropHazards(s, e.uid); e._as = MASKS[n]; e._st = 'move'; e._t = 0; e._cd = range(s, 0.6, 1.6); e.attackT = 0; if (!e._def.heavy) e.stun = Math.max(e.stun, 1.2);
      }
    },
  },

  // ---- the Kaleidoscope: a bright slice goes round, and everything in it breaks more easily. The copies are only drawn.
  facets: {
    aim(s) { const r = s.rule, a = mid(s); r.x = a.x; r.z = a.z; r.radius = a.radius; r.ang ??= lay(s).ang; },
    run(s, dt) { s.rule.ang += 0.34 * dt; },
  },

  // ---- the Breakthrough: the floor flowers, first one pattern and then the other
  bloom: {
    time: [7.5, 3, 1.6, 0.6],
    lay(s, a, i, ang) { const at = (n, d, g, R) => Array.from({ length: n }, (_, k) => ({ x: a.x + Math.cos(ang + g + (k / n) * TAU) * d * a.radius, z: a.z + Math.sin(ang + g + (k / n) * TAU) * d * a.radius, radius: R })); return { sets: [at(6, 0.6, 0, 2.6), [{ x: a.x, z: a.z, radius: 3.4 }, ...at(6, 0.72, TAU / 12, 2.3)]] }; },
    aim(s) { s.rule._set ??= 0; s.rule.lanes = []; },
    run(s, dt, c) {
      const r = s.rule, p = s.player;
      if (c.warnOn) { r._set = 1 - r._set; r.set = r._set; r.lanes = lay(s).sets?.[r._set] ?? []; }
      if (c.began) {
        r._hit = new Set(); emit(s, 'inbloom', { x: mid(s).x, z: mid(s).z, set: r._set });
        const b = s.enemies.find((e) => e.type === 'greeter' && e.stun <= 0 && e.spawnT <= 0), T = s.boss?.trick;
        if (b && T && dist(b, p) < 5) { T._saw = (T._saw ?? 0) + 1; emit(s, 'trick', { x: b.x, z: b.z, n: T._saw }); if (T._saw >= 2) { T._saw = 0; openUp(s, b); } }
        strikeAll(s, (x, z, m) => r.lanes.some((l) => Math.hypot(x - l.x, z - l.z) < l.radius + m * 0.4), 0.4, 1.5, 1, (e) => { e._vy = 8; });
      }
      if (c.ended) r.lanes = [];
    },
  },

  // ---- the Static: it all stops, and then it was never where it was
  skip: {
    time: [8.5, 3.5, 1.1, 1.8],
    aim(s) { s.rule._was = new Map(); s.rule._tick = 0; },
    run(s, dt, c) {
      const r = s.rule, a = mid(s), p = s.player, b = s.enemies.find((e) => e.type === 'television'), T = b && s.boss?.trick;
      if (!c.on) { r._tick -= dt; if (r._tick <= 0) { r._tick = 0.1; for (const e of s.enemies) { let L = r._was.get(e.uid); if (!L) r._was.set(e.uid, (L = [])); L.push({ x: e.x, z: e.z }); if (L.length > 15) L.shift(); } } }
      if (T && b.stun <= 0 && b.spawnT <= 0) {
        if (c.on) { const m = T.marks[0] ??= { kind: 'plug', x: 0, z: 0, r: 1.5, on: false }; Object.assign(m, within(a, b.x - Math.sin(b.facing) * 3, b.z - Math.cos(b.facing) * 3, 0.6)); T.k = clamp(1 - (dist(p, m) - m.r) / 8, 0, 1); if (dist(p, m) < m.r + 0.4) { emit(s, 'trick', { x: m.x, z: m.z, n: 0 }); openUp(s, b); } }
        else { T.marks = []; T.k = 0; }
      }
      if (!c.ended) return; emit(s, 'skipped', { x: a.x, z: a.z });
      for (const e of awake(s)) { const L = r._was.get(e.uid); if (!L || e._def.boss || e._pull) continue; const w = within(a, L[0].x, L[0].z, e.radius); if (dist(w, p) < 2.5) continue; dropHazards(s, e.uid); e.x = w.x; e.z = w.z; e._st = 'move'; e._cd = Math.max(e._cd, 0.6); e.attackT = 0; e._kx = e._kz = 0; if (e._def.fly === undefined) e.y = 0; }
      r._was.clear();
    },
  },
};

/** One step of whichever of these is on. */
export function runNew(s, dt) {
  const r = s.rule, D = NEW[r.id]; s._ruleTime += dt;
  if (!D.time) { if (!r.active) { r.active = true; D.aim?.(s); emit(s, 'rule', { id: r.id, x: r.x, z: r.z }); } r.t = (s._ruleTime / 12) % 1; D.run(s, dt, {}); return; }
  const [cycle, , warn, lasts] = D.time, start = cycle - lasts, wasOn = r.active, wasWarn = r.warn; let ended = false;
  if (s._ruleTime >= cycle) { s._ruleTime -= cycle; ended = wasOn; }
  const on = s._ruleTime >= start; r.t = s._ruleTime / cycle; r.active = on; r.warn = !on && s._ruleTime >= start - warn; r.k = r.warn ? 1 - (start - s._ruleTime) / warn : on ? 1 : 0;
  if (on && !wasOn) emit(s, 'rule', { id: r.id, x: r.x, z: r.z });
  D.run(s, dt, { on, began: on && !wasOn, ended, warnOn: r.warn && !wasWarn, t: on ? s._ruleTime - start : 0 });
}
