// Headless player for tuning and checks.
//   node tools/bot.js --runs 30 --skill average --difficulty normal --meta mid --knots 0 --needle darner --doll cloth [--dreams] [--quiet]
//   node tools/bot.js --chain 10 --skill average      one player, unlocking as they go
//   node tools/bot.js --check                         rules that must never break
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import * as sim from '../src/sim/index.js';
import { giveKeepsake } from '../src/sim/keepsakes.js';
import { DOLL_STORIES, MEMORIES, STORIES } from '../src/story.js';

const DT = 1 / 60;
// react: seconds before it notices a threat. aim: radians of error. dodge: chance of answering a threat in time.
// notice: chance of seeing a threat at all before it is nearly too late.
// think: seconds between aiming decisions. plan: seconds between changes of course. greed: how long it waits for one more stitch. sloppy: chance of a poor decision.
export const SKILLS = {
  good: { react: 0.18, aim: 0.045, dodge: 0.88, think: 0.1, greed: 0.9, sloppy: 0.04, notice: 0.96, plan: 0.14 },
  average: { react: 0.27, aim: 0.09, dodge: 0.62, think: 0.15, greed: 0.7, sloppy: 0.14, notice: 0.83, plan: 0.25 },
  // Tuned to a real person's runs: on the harder game of 25 December this one never finished either.
  clumsy: { react: 0.6, aim: 0.26, dodge: 0.2, think: 0.32, greed: 0.35, sloppy: 0.45, notice: 0.5, plan: 0.55 },
  poor: { react: 0.38, aim: 0.16, dodge: 0.38, think: 0.22, greed: 0.45, sloppy: 0.3, notice: 0.72, plan: 0.36 },
};
const REAL = { choice: 5, stop: 12 };

function rng(seed) {
  let a = seed | 0;
  const next = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  next.gauss = () => Math.sqrt(-2 * Math.log(next() + 1e-9)) * Math.cos(6.2832 * next());
  return next;
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function inHazard(h, x, z, m) {
  if (h.kind === 'ring') return Math.hypot(x - h.x, z - h.z) < h.radius + m;
  if (h.kind === 'cone') return Math.hypot(x - h.x, z - h.z) < h.radius + m && Math.abs(wrap(Math.atan2(x - h.x, z - h.z) - h.facing)) < h.arc / 2 + 0.1;
  const dx = h.x2 - h.x, dz = h.z2 - h.z, t = Math.max(0, Math.min(1, ((x - h.x) * dx + (z - h.z) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - h.x - dx * t, z - h.z - dz * t) < h.width / 2 + m;
}

export function createBot(skillName, seed, opts = {}) {
  const K = SKILLS[skillName], r = rng(seed ^ 0x51ab), input = { mx: 0, mz: 0, ax: 0, az: 0, ad: 0, throw: false, pull: false, dash: false };
  const rolls = new Map();
  let lesson = '', reading = 0, clock = 0, wait = 0, course = 0, quiet = 0, lastCount = 0, wantElite = null, eliteAt = -1;
  const marked = new Map();
  const notices = (key) => { if (!marked.has(key)) marked.set(key, r() < K.notice); return marked.get(key); };
  const answers = (key) => { if (!rolls.has(key)) rolls.set(key, r() < K.dodge); return rolls.get(key); };

  // What the dream is about to do, as marks on the floor like any other.
  let ruleFor = 0, ruleKey = '', wantDrum = null;
  const LEAD = { page: 1.8, keys: 1.3, train: 1.7, cars: 1.6, bolt: 1.5 };
  
  const NEWLEAD = { sprout: 1.5, bloom: 1.6, tear: 1.6, soap: 1.5, tiles: 1.6, lanes: 1.5 };
  // The later places of The Night Shift all keep what is about to hurt in rule.lanes, with r.k running up to it; some of them strike a while after they begin.
  const LATE = { barriers: [1.5, 0], paint: [1.6, 0], film: [1.6, 0], belts: [1.5, 0], drills: [1.7, 2.6], waves: [1.6, 0.75], ovens: [1.6, 2.2], coils: [1.6, 0], halves: [3, 0], relight: [1.5, 0], outage: [1.8, 0], locks: [1.9, 0],
    swell: [1.6, 2], laps: [1.7, 0], kelp: [1.6, 0], planks: [1.6, 0], deckroll: [1.6, 1.8], bubbles: [1.6, 1.7], panes: [1.8, 0.8], bulkheads: [3, 0], coral: [1.6, 0], pageturn: [1.7, 0], gulp: [1.4, 1.5], ribs: [1.6, 0], cannons: [2.4, 0], jellies: [1.7, 0], pressure: [1.8, 2.7], geysers: [1.6, 0], drain: [1.6, 3.1] };
  function lateMarks(s) {
    const r = s.rule, shape = (l) => ({ kind: l.arc ? 'cone' : l.x2 === undefined ? 'ring' : 'line', ...l });
    if (r.id === 'beds') return r.lanes.filter((l) => !l.rest && l !== r._ride).map((l) => ({ uid: `bed${l.i}.${Math.floor(clock / 2)}`, kind: 'line', t: 1, duration: 1.5, x: l.x, z: l.z, x2: l.x + l.dx * 4.5, z2: l.z + l.dz * 4.5, width: 2.9, rule: true }));
    const dark = r.id === 'relight' ? r.out.flatMap((v, i) => (v ? [{ uid: `dark${i}.${Math.floor(clock / 4)}`, t: 1, duration: 1.6, rule: true, kind: 'cone', ...sim.NEW.relight.slice(s, i) }] : [])) : [];
    if (!r.lanes.length) { ruleKey = ''; return dark; }
    if (!ruleKey) { ruleKey = `rule${clock.toFixed(2)}`; ruleFor = clock; }
    const [lead, stays] = LATE[r.id], t = clock - ruleFor; if ((r.id === 'halves' || r.id === 'bulkheads') && r.warn && t < 1.1) return dark;
    return [...dark, ...r.lanes.map((l, i) => ({ uid: `${ruleKey}.${i}`, t: Math.min(t, lead + stays), duration: lead + stays + 0.01, rule: true, ...shape(l) }))];
  }
  function ruleMarks(s) {
    if (LATE[s.rule.id] || s.rule.id === 'beds') return lateMarks(s);
    const r = s.rule, lead = LEAD[r.id];
    if (r.id === 'magnet' && r.active) return r.lanes.map((l) => ({ uid: `drop${Math.floor(clock / 9)}`, kind: 'ring', t: 0.7, duration: 1.85, x: l.x, z: l.z, radius: l.radius, rule: true }));
    if (r.id === 'plates') return r.lanes.filter((l) => !l.fly && !l.rest).map((l) => ({ uid: `plate${l.i}.${Math.floor(clock / 2)}`, kind: 'ring', t: 1, duration: 1.5, x: l.x, z: l.z, radius: 1.35, rule: true }));
    if (NEWLEAD[r.id]) {
      const on = r.warn || (['tear', 'lanes'].includes(r.id) && r.active); if (!on) { ruleKey = ''; return []; }
      if (!ruleKey) { ruleKey = `rule${clock.toFixed(2)}`; ruleFor = clock; }
      const h = { uid: ruleKey, t: Math.min(clock - ruleFor, NEWLEAD[r.id] + 0.4), duration: NEWLEAD[r.id] + (r.id === 'tear' ? 0.9 : r.id === 'lanes' ? 0.6 : 0), rule: true };
      if (r.id === 'tear') return [{ ...h, kind: 'line', x: r.x - r.dx * r.radius, z: r.z - r.dz * r.radius, x2: r.x + r.dx * r.radius, z2: r.z + r.dz * r.radius, width: 3.6 }];
      return r.lanes.map((l, i) => ({ ...h, uid: `${ruleKey}.${i}`, kind: r.id === 'bloom' || r.id === 'tiles' ? 'ring' : 'line', ...l }));
    }
    if (r.id === 'whirl') return r.active ? [{ uid: `whirl${Math.floor(clock / 4)}`, kind: 'ring', t: 1, duration: 1.6, x: r.x, z: r.z, radius: r.radius + 0.6, rule: true }] : [];
    if (r.id === 'feet') {
      if (!r.active) return [];
      return r.lanes.map((l, i) => ({ l, i })).filter(({ l }) => l.k > 0 && !l.down).map(({ l, i }) => ({ uid: `shoe${i}.${(clock - l.k * 0.95).toFixed(1)}`, kind: 'ring', t: l.k * 0.95, duration: 0.95, x: l.x, z: l.z, radius: l.radius, rule: true }));
    }
    if (!lead || !(r.warn || (r.active && (r.id === 'train' || r.id === 'cars')))) { ruleKey = ''; return []; }
    if (!ruleKey) { ruleKey = `rule${clock.toFixed(2)}`; ruleFor = clock; }
    const h = { uid: ruleKey, kind: 'line', t: clock - ruleFor, duration: lead + (r.id === 'train' || r.id === 'cars' ? 0.8 : 0), rule: true };
    if (r.id === 'bolt') return r.lanes.map((l, i) => ({ ...h, uid: `${ruleKey}.${i}`, kind: 'ring', x: l.x, z: l.z, radius: l.radius }));
    if (r.id === 'page') {
      const cx = r.x + r.dx * r.radius / 2, cz = r.z + r.dz * r.radius / 2, k = r.radius;
      return [{ ...h, x: cx - r.dz * k, z: cz + r.dx * k, x2: cx + r.dz * k, z2: cz - r.dx * k, width: r.radius }];
    }
    if (r.id === 'keys') return r.lanes.map((l, i) => ({ ...h, uid: `${ruleKey}.${i}`, ...l }));
    return [{ ...h, x: r.x, z: r.z, x2: r.x2, z2: r.z2, width: r.width + 0.6 }];
  }

  // How near each way of fighting likes to be.
  const LIKES = { guard: 2.6, beam: 4.6, swing: 3.4, roll: 3, fold: 4.5, tilt: 5, fetch: 4.4, hunt: 4.6, burrow: 4.4, squawk: 3.8, tail: 4.2, spear: 5, palms: 2.7, phone: 5.2, giant: 4.8, star: 5, bubble: 5, cast: 5.2, ring: 5, shells: 3.4, streams: 4.6, lines: 5, dough: 5, mop: 3.4, cab: 4.2, cables: 5.6 };
  // Where to stand for the guardian's trick, or null. A person sees it a little late and forgets it now and then.
  function trickSpot(s) {
    const T = s.boss?.trick, b = T && s.enemies.find((e) => e.uid === s.boss.uid);
    if (opts.notricks || !b || b.stun > 0 || b.spawnT > 0 || !notices(`trick${Math.floor(clock / 5)}`)) return null;
    const a = s.layout.arenas[s.arena], p = s.player, far = (o, d) => { const x = o.x - b.x, z = o.z - b.z, l = Math.hypot(x, z) || 1; return { x: o.x + (x / l) * d, z: o.z + (z / l) * d }; };
    const round = (r) => { const g = Math.atan2(p.x - b.x, p.z - b.z) + 0.55 * (T._way ??= Math.hypot(b.x - a.x, b.z - a.z) > 0 ? 1 : -1); return { x: b.x + Math.sin(g) * r, z: b.z + Math.cos(g) * r }; };
    if (b.type === 'understudy') return s.rule.id === 'spot' ? far(s.rule, 1.8) : null;
    if (b.type === 'dancer') return round(5);
    if (b.type === 'heron') return dist(p, b) > 5.5 ? b : null;
    if (b.type === 'stag') { const x = p.x - a.x, z = p.z - a.z, l = Math.hypot(x, z) || 1; return { x: a.x + (x / l) * (a.radius - 2.6), z: a.z + (z / l) * (a.radius - 2.6) }; }
    if (b.type === 'master') { const x = b.x - a.x, z = b.z - a.z, l = Math.hypot(x, z) || 1, along = Math.max(3, ((p.x - a.x) * x + (p.z - a.z) * z) / l); return { x: a.x + (x / l) * Math.max(along, l + 3), z: a.z + (z / l) * Math.max(along, l + 3) }; }
    if (b.type === 'unpicker' && T._held) return round(6.5);
    if (b.type === 'lorry') return { x: b.x - Math.sin(b.facing) * 4, z: b.z - Math.cos(b.facing) * 4 };
    if (b.type === 'weathercock') return s.rule.id === 'bolt' && s.rule.warn && s.rule.t < 0.92 ? { ...far(p, 0), x: b.x, z: b.z } : null;
    if (b.type === 'watcher') return s.rule.id === 'gaze' && s.rule.warn ? { x: b.x, z: b.z, hot: 1.4 } : null;
    if (b.type === 'runclock') { const l = s.rule.id === 'drip' && s.rule.active ? [...s.rule.lanes].sort((x, y) => dist(x, b) - dist(y, b))[0] : null; return l ? far.call(null, l, 0.6) : null; }
    if (b.type === 'counter' || b.type === 'self') return null;
    const opposite = (o, d) => { const x = o.x - b.x, z = o.z - b.z, l = Math.hypot(x, z) || 1; return { x: o.x + (x / l) * d, z: o.z + (z / l) * d }; };
    if (b.type === 'marrow') return opposite(s.rule.id === 'spray' ? s.rule : a, 2.2);
    if (b.type === 'yarddog') return s.rule.id === 'magnet' && !s.rule.active && s.rule.t > 0.4 && dist(p, b) > 4 ? { x: b.x, z: b.z, hot: 0.7 } : null;
    if (b.type === 'hermit') { const L = a.lay; return L && s.rule.t > 0.35 && s.rule.t < 0.86 ? { x: a.x + Math.cos(L.ang) * a.radius * 0.66, z: a.z + Math.sin(L.ang) * a.radius * 0.66 } : null; }
    if (b.type === 'rootorgan') { if (!s.rule.lanes?.length) return null; const l = s.rule.lanes[0], dx = l.x2 - l.x, dz = l.z2 - l.z, u = Math.max(0, Math.min(1, ((b.x - l.x) * dx + (b.z - l.z) * dz) / (dx * dx + dz * dz))); return opposite({ x: l.x + dx * u, z: l.z + dz * u }, 2); }
    if (b.type === 'ticketer') { const L = a.lay?.poles; if (!L) return null; const on = s.rule.warn || s.rule.active, w = s.rule._way * (on || (s.rule._turns ?? 1) % 2 === 0 ? 1 : -1), dx = -Math.sin(s.rule.ang) * w, dz = Math.cos(s.rule.ang) * w, to = (q) => (q.x - a.x) * dx + (q.z - a.z) * dz; return on || s.rule.t > 0.4 ? { ...[...L].sort((x, y) => (to(y) - to(x)) + (dist(x, p) - dist(y, p)) * 0.3)[0], hot: on ? 1.4 : 0.8 } : null; }
    if (b.type === 'urn') { const m = T.marks.filter((q) => !q.on).sort((x, y) => dist(x, p) - dist(y, p))[0]; return m ? { x: m.x, z: m.z, hot: 0.6 } : null; }
    if (b.type === 'spincycle') return T._held ? { x: b.x, z: b.z, hot: 1.3 } : T.marks[0] ?? null;
    if (b.type === 'highscore') return null;
    if (b.type === 'perfectstrike') { const m = [...T.marks].sort((x, y) => dist(x, p) - dist(y, p))[0]; return m ? far(m, 3.4) : null; }
    if (b.type === 'papersun') { const r = s.rule; if (!(r.warn || r.active)) return null; const o = (b.x - r.x) * r.dz - (b.z - r.z) * r.dx, k = o > 0 ? -3.6 : 3.6, al = (b.x - r.x) * r.dx + (b.z - r.z) * r.dz; return { x: r.x + r.dx * al + r.dz * k, z: r.z + r.dz * al - r.dx * k }; }
    if (b.type === 'ringmaster') return T.marks[s.rule.face ?? 0] ?? null;
    if (b.type === 'glasswing') return opposite(a, Math.max(4.5, Math.min(7, dist(a, b))));
    if (b.type === 'greeter') return s.rule.warn && dist(p, b) > 4 ? { x: b.x, z: b.z, hot: 0.8 } : null;
    if (b.type === 'boar') { const g = (clock / 3.6) * Math.PI * 2, c = T._mid ??= { x: p.x, z: p.z }; if (dist(c, p) > 6) T._mid = null; return { x: c.x + Math.sin(g) * 2.9, z: c.z + Math.cos(g) * 2.9, hot: 1.6 }; }
    const lineOff = (l, d) => { const dx = l.x2 - l.x, dz = l.z2 - l.z, u = Math.max(0, Math.min(1, ((b.x - l.x) * dx + (b.z - l.z) * dz) / (dx * dx + dz * dz))); return opposite({ x: l.x + dx * u, z: l.z + dz * u }, d); }, closest = (L) => [...L].sort((x, y) => dist(lineOff(x, 0), b) - dist(lineOff(y, 0), b))[0];
    if (b.type === 'wheelclamp') return a.lay?.arms && s.rule.t > 0.3 && !s.rule.active ? lineOff(closest(s.rule.lanes.length ? s.rule.lanes : a.lay.arms), 2.4) : null;
    if (b.type === 'dynamo') return s.rule.id === 'coils' && s.rule.t > 0.35 && !s.rule.active ? lineOff(closest(s.rule.lanes.length ? s.rule.lanes : sim.NEW.coils.figure(s, s.rule._n + 1)), 2.4) : null;
    if (b.type === 'mural') return b.anim === 'flatout' ? { x: b.x + Math.sin(clock * 5) * 1.7, z: b.z + Math.cos(clock * 5) * 1.7, hot: 1.5 } : null;
    if (b.type === 'longwait') { const l = s.rule.id === 'beds' && s.rule.lanes.find((q) => !q.rest && (b.x - q.x) * q.dx + (b.z - q.z) * q.dz > 1.5 && Math.abs((b.x - q.x) * q.dz - (b.z - q.z) * q.dx) < 2.6); return l ? { x: l.x + l.dx * 0.8, z: l.z + l.dz * 0.8, hot: 1.6 } : null; }
    if (b.type === 'projector' || b.type === 'deadair') return T.marks[0] ? { x: T.marks[0].x, z: T.marks[0].z, hot: 0.9 } : null;
    if (b.type === 'bigoven') return T.marks[0] ? { x: T.marks[0].x, z: T.marks[0].z, hot: 1.2 } : null;
    if (b.type === 'digger') { const m = [...T.marks].sort((x, y) => dist(x, p) - dist(y, p))[0]; return m && b.anim !== 'dash' ? { x: m.x, z: m.z, hot: b.anim === 'windup' ? 0.4 : 0 } : null; }
    if (b.type === 'mainswitch') { const w = T.marks.length && s.rule.warn && Math.sign(-(b.x - a.x) * Math.sin(a.lay.ang) + (b.z - a.z) * Math.cos(a.lay.ang)) !== s.rule._side ? [...T.marks].sort((x, y) => dist(x, p) - dist(y, p))[0] : null; return w ? { x: w.x, z: w.z, hot: 0.8 } : null; }
    if (b.type === 'blackout') return T.marks[0] ? { x: T.marks[0].x, z: T.marks[0].z, hot: 1 } : null;
    if (b.type === 'toad' || b.type === 'toller') return null;
    const m = T.marks.filter((q) => !q.on).sort((x, y) => (x.n ? x.n - y.n : dist(x, p) - dist(y, p)))[0];
    return m ?? null;
  }
  function move(s) {
    // The dog goes where the ball comes down.
    const ball = s.kit?.ball, spot = ball?.state === 'up' && !opts.spam && ball.t > K.react * 0.6 && notices(`ball${ball.tx.toFixed(1)}`) ? { x: ball.tx, z: ball.tz, hot: 2 } : ball?.state === 'down' && !opts.spam ? ball : trickSpot(s);
    const likes = opts.close || (opts.spam && s.kitId === 'tail') ? 2.5 : LIKES[s.kitId] ?? 5, bold = opts.close ? 0.5 : s.kitId === 'guard' ? 0.45 : s.kitId === 'swing' ? 0.8 : 1;
    const p = s.player, a = s.layout.arenas[s.arena], sees = [...s.hazards, ...ruleMarks(s)].filter((h) => h.t > K.react && (notices(h.uid) || h.duration - h.t < 0.2));
    const shots = s.shots.filter((q) => q.hostile && q.kind !== 'coat' && dist(q, p) < 7 && notices(q.uid));
    let best = 1e9, bx = 0, bz = 0;
    for (let i = 0; i <= 16; i++) {
      const ang = (i / 16) * Math.PI * 2, mx = i < 16 ? Math.sin(ang) : 0, mz = i < 16 ? Math.cos(ang) : 0;
      const x = p.x + mx * 2, z = p.z + mz * 2;
      // People keep going the way they are going.
      const same = mx * input.mx + mz * input.mz;
      let cost = r() * (0.6 + 4 * K.sloppy) + (i === 16 ? 0.6 : 0) + (1 - same) * 1.2;
      for (const h of sees) {
        const left = h.duration - h.t, go = Math.min(left, 0.5) * 6;
        if (inHazard(h, p.x + mx * go, p.z + mz * go, 0.55)) cost += 14 / (left + 0.35);
        else if (inHazard(h, x, z, 0.5)) cost += 3;
      }
      for (const q of shots) {
        const vx = q.vx - mx * 6, vz = q.vz - mz * 6, rx = q.x - p.x, rz = q.z - p.z, t = Math.max(0, Math.min(1, -(rx * vx + rz * vz) / (vx * vx + vz * vz || 1)));
        if (Math.hypot(rx + vx * t, rz + vz * t) < 0.85) cost += 16 / (t + 0.4);
      }
      let near = 1e9;
      for (const e of s.enemies) {
        const d = Math.hypot(e.x - x, e.z - z), big = e._def.boss, keep = (big ? 4.2 : e._as === 'bolster' ? 4.6 : 3) * bold;
        near = Math.min(near, d);
        if (d < keep && e.stun < 0.3 && notices(`${e.uid}:${Math.floor(clock / 2)}`)) cost += (keep - d) * (e.attackT > 0.2 || e.anim === 'attack' ? 6 : 2.6);
      }
      if (near < 1e9) cost += Math.abs(near - likes) * (likes < 5 ? 0.8 : 0.45);
      if (spot) cost += Math.hypot(spot.x - x, spot.z - z) * 1.5 * (spot.hot ?? 1);
      if (s.player.hp < s.player.maxHp) for (const q of s.pickups) if (q.kind === 'heart') cost += Math.hypot(q.x - x, q.z - z) * 0.5;
      const edge = Math.hypot(x - a.x, z - a.z) - (a.radius - 2.5);
      if (edge > 0) cost += edge * 2.5;
      if (cost < best) { best = cost; bx = mx; bz = mz; }
    }
    input.mx = bx; input.mz = bz;
    // In front of the great eye, and at the very end, the thing to do is nothing.
    const g = s.rule.id === 'gaze' && s.rule.active && Math.hypot(p.x - s.rule.x, p.z - s.rule.z) < s.rule.radius && notices(`gaze${Math.floor(clock / 5)}`), me = s.boss?.type === 'self' && s.enemies.find((e) => e.uid === s.boss.uid);
    if (g || (me && (me._meet || (me.anim === 'offer' && !opts.notricks && me.attackT * 2.4 > K.react && notices(`offer${Math.floor(clock / 4)}`))))) input.mx = input.mz = 0;
  }

  function dodge(s) {
    const p = s.player;
    if (p.dashCharges < 1) return;
    const B = s.boss && !opts.notricks && s.enemies.find((e) => e.uid === s.boss.uid);
    if (B?._meet || (s.rule.id === 'gaze' && s.rule.active && Math.hypot(p.x - s.rule.x, p.z - s.rule.z) < s.rule.radius)) return;
    if (B?.type === 'counter' && B.anim === 'count' && B._beat > 2.8 + K.react * 0.6 && B._beat < 3.4 && notices(`count${Math.floor(clock / 4)}`)) { input.dash = true; return; }
    if (B?.type === 'underbed' && s.rule.id === 'ball' && s.boss.trick?.marks[0]?.on && B.stun <= 0 && notices(`ball${Math.floor(clock / 2)}`)) { const d = dist(s.rule, p) || 1; input.mx = (s.rule.x - p.x) / d; input.mz = (s.rule.z - p.z) / d; input.dash = true; return; }
    let away = null;
    const slides = !opts.notricks && s.boss?.type === 'mantis' && s.enemies.find((e) => e.uid === s.boss.uid);
    if (slides && slides.anim === 'dash' && dist(slides, p) < 5.5 && r() < (1 - K.sloppy) * 0.3) { const l = dist(slides, p) || 1; input.mx = (slides.x - p.x) / l; input.mz = (slides.z - p.z) / l; input.dash = true; return; }
    if (s.rule.id === 'toll' && s.rule.active) { // through the sound, not away from it
      const x = p.x - s.rule.x, z = p.z - s.rule.z, l = Math.hypot(x, z) || 1, near = l - s.rule.radius;
      if (near > 0 && near < 1.7 && answers(`toll${Math.floor(clock / 4)}`)) { input.mx = -x / l; input.mz = -z / l; input.dash = true; return; }
    }
    const lick = !opts.notricks && s.boss?.type === 'toad' && s.boss.trick?.line;
    if (lick && lick.t > K.react / 1.5) {
      const dx = lick.x2 - lick.x, dz = lick.z2 - lick.z, l = Math.hypot(dx, dz) || 1, off = ((p.x - lick.x) * -dz + (p.z - lick.z) * dx) / l, along = ((p.x - lick.x) * dx + (p.z - lick.z) * dz) / l;
      if (Math.abs(off) < 3.4 && along > 1 && along < l && notices(`lick${Math.floor(clock / 3)}`)) { input.mx = (dz / l) * Math.sign(off || 1); input.mz = (-dx / l) * Math.sign(off || 1); input.dash = true; return; }
    }
    for (const h of [...s.hazards, ...ruleMarks(s)]) if (h.t > K.react && h.duration - h.t < 0.22 && inHazard(h, p.x, p.z, 0.3) && answers(h.uid)) {
      away = h.kind === 'line' ? { x: h.z2 - h.z, z: h.x - h.x2 } : { x: p.x - h.x, z: p.z - h.z };
    }
    for (const e of s.enemies) if (!e._def.boss && !['bolster','hop','burst','sweep','lamp'].includes(e._as) && !e.stun && (e.attackT > 0.9 || e.anim === 'attack') && dist(e, p) < (['moth', 'thimble', 'charge'].includes(e._as) ? 6 : 3)
      && answers(`${e.uid}:${Math.floor(clock / 1.5)}`)) away = { x: e.z - p.z, z: p.x - e.x };
    for (const q of s.shots) if (q.hostile && q.kind !== 'coat' && dist(q, p) < 1.7 && (p.x - q.x) * q.vx + (p.z - q.z) * q.vz > 0 && answers(q.uid)) away = { x: -q.vz, z: q.vx };
    if (!away) return;
    const l = Math.hypot(away.x, away.z) || 1;
    // Sideways either way: take the side with more room.
    const a = s.layout.arenas[s.arena], side = Math.hypot(p.x + away.x / l * 3 - a.x, p.z + away.z / l * 3 - a.z) > a.radius - 1 ? -1 : 1;
    input.mx = (away.x / l) * side; input.mz = (away.z / l) * side; input.dash = true;
  }

  function fight(s) {
    const p = s.player, t = s.thread, N = { darner: [13, 0.35], bodkin: [11, 0.95], twins: [8.5, 0.9], hook: [12, 0.5] }[s.needleId];
    const reach = N[0] + sim.DOLLS[s.dollId].reach + 3 * (s.charms.find((c) => c.id === 'reach')?.level ?? 0) - 0.5;
    const things = [...s.enemies, ...s.props.filter((q) => dist(q, p) < reach)];
    let score = 0, aim = null, fresh = 0;
    for (const o of things) {
      const d = dist(o, p);
      if (d > reach) continue;
      const lead = o.vx === undefined || r() < K.sloppy ? 0 : (d / 26) * 0.7;
      const x = o.x + (o.vx || 0) * lead - p.x, z = o.z + (o.vz || 0) * lead - p.z, l = Math.hypot(x, z) || 1;
      let v = 0;
      for (const q of things) {
        const along = ((q.x - p.x) * x + (q.z - p.z) * z) / l, off = Math.abs((q.x - p.x) * z - (q.z - p.z) * x) / l;
        if (along < 0 || along > reach || off > q.radius + N[1]) continue;
        const front = q._as === 'thimble' && !q.stun && Math.abs(wrap(Math.atan2(p.x - q.x, p.z - q.z) - q.facing)) < 1.25;
        v += front ? 0.02 : q.stitched || t.ids.length >= t.max ? (q.kind ? 0 : 0.3) : q.kind === 'button' ? (s.lesson?.step === 'button' ? 2 : t.ids.length ? 0.6 : 0.15) : q.kind ? 0.8 : q._def.boss ? 0.9 : 1;
      }
      if (!o.stitched && o.kind !== 'button') fresh++;
      v -= d * 0.012;
      if (v > score) { score = v; aim = { x: x / l, z: z / l }; }
    }
    input.throw = !!aim && !(opts.idleNeedle);
    if (aim) {
      const e = r.gauss() * K.aim + (r() < K.sloppy ? r.gauss() * 0.35 : 0), c = Math.cos(e), n = Math.sin(e);
      input.ax = aim.x * c - aim.z * n; input.az = aim.x * n + aim.z * c;
    }
    if (opts.noPull) return;
    const n = t.ids.length;
    if (n !== lastCount) { quiet = 0; lastCount = n; } else quiet += K.think;
    if (!n || t.pulling) return;
    const foes = s.enemies.filter((e) => e.stitched).length, cushions = s.props.filter((q) => q.stitched && q.kind === 'pincushion').length;
    const snip = s.enemies.some((e) => e.anim === 'snip' && e.attackT > 0.3) || s.hazards.some((h) => h._cut && h.duration - h.t < 0.35);
    const loaded = foes + cushions >= 2;
    if (loaded && (n >= t.max || !fresh || quiet > K.greed || snip || r() < K.sloppy * 0.3)) input.pull = true;
    else if (t.t < 1.2 && !(foes === 0 && s.enemies.length)) input.pull = true;
    else if (!loaded && r() < K.sloppy * 0.06) input.pull = true;
    // Only a button on the thread: zip to it when crowded.
    if (!foes && !cushions && s.enemies.some((e) => dist(e, p) < 2.6 && e.attackT > 0)) input.pull = r() < K.dodge;
  }

  // ---- everyone who does not sew
  let held = 0, rock = null, dry = false, lastPull = 0;
  const point = (s, x, z, exact = false) => {
    const p = s.player, e = exact ? 0 : r.gauss() * K.aim + (r() < K.sloppy ? r.gauss() * 0.25 : 0), dx = x - p.x, dz = z - p.z, c = Math.cos(e), n = Math.sin(e), l = Math.hypot(dx, dz) || 1;
    input.ax = (dx * c - dz * n) / l; input.az = (dx * n + dz * c) / l; input.ad = Math.max(0.05, l * (exact ? 1 : 1 + r.gauss() * K.aim));
  };
  // The thickest crowd within reach of the doll.
  const crowd = (list, p, far, r2) => {
    let best = null, top = 0;
    for (const e of list) { const d = dist(e, p); if (d > far) continue; const near = list.filter((q) => dist(q, e) < r2), v = near.length - d * 0.05 + (e._def?.boss ? 1 : 0); if (v > top) { top = v; best = { x: near.reduce((a, q) => a + q.x, 0) / near.length, z: near.reduce((a, q) => a + q.z, 0) / near.length, n: near.length, list: near }; } }
    return best;
  };
  function fightKit(s) {
    const p = s.player, k = s.kit, step = s.lesson?.step, foes = s.enemies.filter((e) => !e.puppet && !e.held && e.spawnT <= 0), near = [...foes].sort((a, b) => dist(a, p) - dist(b, p))[0];
    const prop = step === 'prop' ? s.props.filter((q) => q._arena === s.arena && !(q.empty > 0)).sort((a, b) => dist(a, p) - dist(b, p))[0] : null, may = !opts.noPull && step !== 'one';
    lastPull += K.think;
    const pull = (gap) => { if (may && lastPull > gap * (0.8 + r())) { lastPull = 0; input.pull = true; } };
    if (!near && !prop) { input.throw = false; return; }
    if (s.kitId === 'fold') {
      const c = prop ?? crowd(foes, p, 9, 3.4);
      if (c) point(s, c.x, c.z);
      if (k.charging && (opts.spam || k.charge > 0.55 + K.greed * 0.5 || (near && dist(near, p) < 2))) input.throw = false; else input.throw = !!c && k.cd <= 0;
      if (step === 'two') { point(s, p.x + (near.x - p.x) * 0.2, p.z + (near.z - p.z) * 0.2); input.throw = false; pull(0.5); } else if (near && dist(near, p) < 2.6) pull(3);
    } else if (s.kitId === 'beam') {
      // Stay on one until it is gone, let the oil run back, and shut the lamp when they crowd in.
      if (k.shut !== null) { input.throw = false; input.hold = k.shut < (opts.spam ? 0.1 : 1 - K.sloppy * r() * 0.6); return; }
      const T = sim.NEEDLES[s.needleId], hot = [...foes].sort((a, b) => dist(a, p) - (a.heat || 0) * 5 - dist(b, p) + (b.heat || 0) * 5)[0], t = prop ?? (opts.spam ? near : hot);
      point(s, t.x, t.z);
      if (k.dim) dry = true; else if (k.oil > 0.6) dry = false;
      input.throw = step !== 'two' && (opts.spam || !dry) && dist(t, p) < T.range + 1.5;
      if (prop && dist(prop, p) > 4) { input.mx = (prop.x - p.x) / dist(prop, p); input.mz = (prop.z - p.z) / dist(prop, p); }
      if (step === 'two' && dist(near, p) > 4) { input.mx = (near.x - p.x) / dist(near, p); input.mz = (near.z - p.z) / dist(near, p); return; }
      if (step !== 'prop' && k.cd <= 0 && (step === 'two' || dry || foes.filter((e) => dist(e, p) < 4.5).length >= 2)) { pull(step ? 0.3 : 1.2); input.hold = input.pull; }
    } else if (s.kitId === 'guard') {
      const T = sim.NEEDLES[s.needleId], next = foes.filter((e) => e.attackT > 0 || e.anim === 'attack').sort((a, b) => dist(a, p) - dist(b, p))[0], t = prop ?? (next && dist(next, p) < 7 ? next : near), reach = T.range + T.lunge * k.charge + 0.6;
      point(s, t.x, t.z);
      if (prop && dist(prop, p) > 2.5) { input.mx = (prop.x - p.x) / dist(prop, p); input.mz = (prop.z - p.z) / dist(prop, p); }
      const go = opts.spam ? k.up : prop ? k.up && dist(prop, p) < 3.5 : k.up && dist(t, p) < reach + t.radius && (k.charge > 0.95 - K.sloppy * r() * 0.5 || (k.charge > 0.45 && !next && r() < 0.3)) && !(step === 'one' && !k.blocks);
      input.throw = !go;
      if (step !== 'prop' && k.rest <= 0 && foes.length > 1 && s.player.hp > 2) pull(1);
    } else if (s.kitId === 'swing') {
      const target = step === 'one' ? near : prop ?? near;
      if (!k.held && !k.fly) { held = 0; point(s, target.x, target.z); input.throw = true; } else if (k.held) {
        held += K.think;
        const c = crowd(foes, p, 11, 3) ?? near ?? { x: p.x, z: p.z - 4 };
        point(s, c.x, c.z);
        if (held > (opts.spam ? 0.15 : 1 + K.greed * 0.5)) input.throw = false;
      }
      if (step !== 'prop' && k.cd <= 0 && foes.length > 1) pull(0.8);
    } else if (s.kitId === 'tilt') {
      // Hold it one way until they have crashed, then the other way. Turn the world over on a crowd.
      const c = prop ?? crowd(foes, p, 16, 3) ?? near, b = k.balls[0] ?? p;
      held += K.think;
      if (opts.spam) { point(s, near.x, near.z); input.throw = true; if (k.cd <= 0) pull(0.5); return; }
      if (!rock || held > 1.5 || (k._hit && held > 0.6 + K.react)) { held = 0; const l = dist(c, b) || 1, x = (c.x - b.x) / l, z = (c.z - b.z) / l; rock = rock && !prop && rock.x * x + rock.z * z > -0.25 ? { x: -rock.x, z: -rock.z } : { x, z }; }
      point(s, p.x + rock.x * 6, p.z + rock.z * 6); input.throw = true;
      if (step !== 'one' && step !== 'prop' && k.cd <= 0 && (step === 'two' || (k.swing >= (K.sloppy > 0.2 ? 0.5 : 1) && (foes.length > 1 || s.boss)))) pull(0.2);
    } else if (s.kitId === 'roll') {
      const free = foes.filter((e) => !e.stuck), t = prop ?? free.sort((a, b) => dist(a, p) - dist(b, p))[0] ?? near;
      point(s, t.x, t.z);
      const close = foes.filter((e) => dist(e, p) < k.hugR + 0.3).length;
      if (step === 'two') { input.throw = false; if (dist(near, p) > 2) { input.mx = (near.x - p.x) / dist(near, p); input.mz = (near.z - p.z) / dist(near, p); } else pull(0.4); return; }
      if (!k.rolling && close >= 2) pull(0.5);
      input.throw = !(k.rolling && !prop && (k.stuck.length >= Math.min(k.hold, 2 + Math.round(K.greed * 2)) || (k.stuck.length && !free.length)));
    }
  }
  // ---- the animals
  let sweep = 0, beatAt = 0;
  function fightPet(s) {
    const p = s.player, k = s.kit, step = s.lesson?.step, foes = s.enemies.filter((e) => e.spawnT <= 0), near = [...foes].sort((a, b) => dist(a, p) - dist(b, p))[0], T = sim.NEEDLES[s.needleId];
    const prop = step === 'prop' ? s.props.filter((q) => q._arena === s.arena && !(q.empty > 0)).sort((a, b) => dist(a, p) - dist(b, p))[0] : null, may = !opts.noPull && step !== 'one' && step !== 'prop', walkTo = (o) => { const d = dist(o, p) || 1; input.mx = (o.x - p.x) / d; input.mz = (o.z - p.z) / d; };
    lastPull += K.think;
    const pull = (gap) => { if (may && lastPull > gap * (0.8 + r())) { lastPull = 0; input.pull = true; } };
    if (!near && !prop) { input.throw = false; return; }
    if (s.kitId === 'fetch') {
      const c = prop ?? crowd(foes, p, 12, 3.5) ?? near; point(s, c.x, c.z); input.throw = step !== 'two'; if (prop) { if (dist(prop, p) > 2.2) walkTo(prop); else if (k.bark <= 0 && !opts.noPull) input.pull = true; }
      if (step === 'two' && dist(near, p) > 3.2) walkTo(near);
      const close = foes.filter((e) => dist(e, p) < 4).length;
      if (k.bark <= 0 && (step === 'two' ? close : close >= 2 || (k.ball?.state === 'up' && close) || (s.boss && close))) pull(0.6);
    } else if (s.kitId === 'hunt') {
      const list = foes.filter((e) => dist(e, p) < T.reach).sort((a, b) => dist(a, p) - dist(b, p));
      if (prop) { point(s, prop.x, prop.z); input.throw = false; if (dist(prop, p) > 2) walkTo(prop); else if (!opts.noPull) input.pull = true; return; }
      if (opts.spam) { point(s, near.x, near.z); input.throw = !input.throw; if (k.bat <= 0) pull(0.4); return; }
      if (step === 'two') { point(s, near.x, near.z); input.throw = false; if (dist(near, p) > 2.6) walkTo(near); else pull(0.3); return; }
      if (!list.length || k.leap) { input.throw = false; if (list.length === 0) point(s, near.x, near.z); return; }
      const most = Math.min(k.max, Math.max(list.length, s.boss ? 3 : 1), 2 + Math.round(K.greed * 4)), e = list[k.marks.length % list.length];
      if (!k.low) sweep = 0; else sweep += K.think;
      if (list.length === 1 && k.marks.length && sweep % (K.think * 2) < K.think) point(s, e.x + 5, e.z + 5); else point(s, e.x, e.z);
      if (k.low && (k.marks.length >= most || sweep > T.time * 0.8)) input.throw = false; else input.throw = k.low || k.breath > 0.55;
      if (!k.low && k.bat <= 0 && dist(near, p) < 3) pull(0.5);
    } else if (s.kitId === 'burrow') {
      const c = prop ?? crowd(foes, p, 14, 3) ?? near;
      if (!k.under) sweep = r() < 0.5 ? 1 : -1;
      // A bend on the way there, so that the tunnel runs under more of them.
      const d = dist(c, p), bend = opts.spam || prop ? 0 : k.dug < 7 ? 0.75 * sweep : 0, a = Math.atan2(c.x - p.x, c.z - p.z) + bend;
      if (d < 1.5 && k.under && k.dug < 6 && !opts.spam && !prop) point(s, p.x + Math.sin(a + 1.3 * sweep) * 5, p.z + Math.cos(a + 1.3 * sweep) * 5); else point(s, p.x + Math.sin(a) * Math.max(1, d), p.z + Math.cos(a) * Math.max(1, d));
      input.throw = k.under ? (opts.spam ? k.dug < 1.5 : !(d < 1.4 && k.dug > 5) && k.breath > 0.06) : k.breath > (opts.spam ? 0.32 : 0.7);
      if (!opts.spam && k.total > 9 && !k.under) { const on = foes.filter((e) => k.digs.some((g) => g.pts.some((q) => dist(q, e) < 1.3))).length; if (on >= Math.min(3, foes.length) || k.total > k.most * 0.8 || step === 'two') pull(0.3); }
    } else if (s.kitId === 'squawk') {
      const c = prop ?? crowd(foes, p, T.range + 2, 3) ?? near; point(s, c.x, c.z);
      if (prop && dist(prop, p) > 3) walkTo(prop); if (dist(near, p) > T.range && !prop) walkTo(near);
      if (step === 'two' && dist(near, p) > 4) walkTo(near);
      if (k.heard.length ? k.cd <= 0 && (dist(near, p) < 6 || step) : step === 'two' && s._lesson?.t > 26) pull(0.3);
    } else {
      const e = prop ?? (opts.spam ? near : foes.reduce((b, q) => (Math.abs(dist(q, p) - k.reach + 0.5) < Math.abs(dist(b, p) - k.reach + 0.5) ? q : b), near)), want = k.reach - 0.5;
      point(s, e.x, e.z); input.throw = step !== 'two' && dist(e, p) < k.reach + (e.radius || 0.5) && (opts.spam || prop || r() < K.sloppy || k.grown < 1 || dist(e, p) > k.reach - k.edge - 0.2 || dist(near, p) < 2);
      // Keep them at the tip.
      if (!opts.spam && k.grown >= 1) { const d = dist(near, p); if (d < want - 1 && r() > K.sloppy * 0.6) { input.mx = (p.x - near.x) / d; input.mz = (p.z - near.z) / d; const a = s.layout.arenas[s.arena]; if (dist({ x: p.x + input.mx * 2, z: p.z + input.mz * 2 }, a) > a.radius - 1) { const t = input.mx; input.mx = -input.mz; input.mz = t; } } else if (d > want + 0.5) walkTo(near); }
      if (prop && dist(prop, p) > want) walkTo(prop);
      if (k.grown >= 1 && (step === 'two' || foes.filter((q) => dist(q, p) < 3.6).length >= 2 || (s.boss && dist(near, p) < 4))) pull(1);
    }
  }
  // The parrot's beat: pressed when the ring closes, give or take.
  function keepTime(s) {
    const k = s.kit, p = s.player, T = sim.NEEDLES[s.needleId], near = s.enemies.some((e) => dist(e, p) < T.range + e.radius + 0.5) || (s.lesson?.step === 'prop');
    if (s.lesson?.step === 'two') { input.throw = false; return; }
    if (opts.spam) { input.throw = near && Math.floor(clock * 7) % 2 === 0; return; }
    if (k.beat === null) { beatAt = 0; input.throw = near && !input.throw; return; }
    beatAt ||= k.gap + r.gauss() * (0.03 + K.aim * 0.45) + (r() < K.sloppy * 0.35 ? 0.3 : 0);
    if (k.beat < 0.05) { input.throw = false; beatAt = k.gap + r.gauss() * (0.03 + K.aim * 0.45) + (r() < K.sloppy * 0.35 ? 0.3 : 0); return; }
    input.throw = near && k.beat >= beatAt;
  }
  // ---- the travellers
  let ripeAt = 0, sharpAt = 1, bloomAt = 3;
  function fightMind(s) {
    const p = s.player, k = s.kit, step = s.lesson?.step, foes = s.enemies.filter((e) => e.spawnT <= 0), near = [...foes].sort((a, b) => dist(a, p) - dist(b, p))[0], T = sim.NEEDLES[s.needleId];
    const prop = step === 'prop' ? s.props.filter((q) => q._arena === s.arena && !(q.empty > 0)).sort((a, b) => dist(a, p) - dist(b, p))[0] : null, may = !opts.noPull && step !== 'one' && step !== 'prop', walkTo = (o) => { const d = dist(o, p) || 1; input.mx = (o.x - p.x) / d; input.mz = (o.z - p.z) / d; };
    lastPull += K.think;
    const pull = (gap) => { if (may && lastPull > gap * (0.8 + r())) { lastPull = 0; input.pull = true; } };
    if (!near && !prop) { input.throw = false; return; }
    if (s.kitId === 'spear') {
      const c = prop ?? crowd(foes, p, 11, 3) ?? near, d = dist(c, p) || 1, past = opts.spam || prop ? 0 : 1.6;
      point(s, p.x + ((c.x - p.x) / d) * (d + past), p.z + ((c.z - p.z) / d) * (d + past));
      input.throw = !k.spear && k.cd <= 0;
      if (opts.spam && opts.noPull) input.throw = true;
      if (prop && k.spear?.state === 'stand') input.throw = r() < 0.4;
      if (k.spear && (opts.spam || k.spear.state === 'stand')) pull(opts.spam ? 0.1 : 0.05 + K.sloppy * 0.4);
    } else if (s.kitId === 'palms') {
      const close = foes.filter((e) => dist(e, p) < T.far * 1.25 + e.radius), room = close.filter((e) => (e.flower || 0) < k.full), e = prop ?? (opts.spam ? near : room.sort((a, b) => (b.flower || 0) - (a.flower || 0))[0] ?? near);
      point(s, e.x, e.z); input.throw = dist(e, p) < T.far * 1.3 + (e.radius || 0.8);
      if (dist(near, p) > T.far && !prop) walkTo(near); if (prop && dist(prop, p) > T.far * 0.8) walkTo(prop);
      const on = foes.filter((q) => q.flower > 0), full = on.filter((q) => q.flower >= k.full).length;
      if (!on.length) bloomAt = 1 + Math.round(K.greed * 2 - K.sloppy * r() * 2);
      if (opts.spam ? on.length : full >= Math.min(on.length, Math.max(1, bloomAt)) || (full && p.hp <= 2) || on.some((q) => q._flowerT < 2)) pull(opts.spam ? 0.3 : 0.15);
      if (step === 'one') input.pull = false;
    } else if (s.kitId === 'phone') {
      const c = prop ?? crowd(foes, p, 9.5, 2.8) ?? near; point(s, c.x, c.z);
      if (!k.up) sharpAt = opts.spam ? 0.1 : r() < K.sloppy * 0.5 ? 0.6 : 1 + K.react * 0.4;
      input.throw = k.up ? k.focus < sharpAt : dist(c, p) < 9.5 && (k.album.length < k.room || step === 'one' || !!prop);
      if (prop && dist(prop, p) > 8) walkTo(prop);
      if (k.album.length && !k.up) pull(0.1);
    } else if (s.kitId === 'giant') {
      const c = prop ?? crowd(foes, p, 9.5, 2.4) ?? near; point(s, c.x, c.z);
      if (opts.spam) { input.throw = !input.throw; } else if (k.step === 2) {
        if (k.up < 0.04) ripeAt = k.beat * 1.5 + 0.08 + r.gauss() * (0.06 + K.aim * 0.9) + (r() < K.sloppy * 0.4 ? (r() < 0.5 ? -0.35 : 0.5) : 0);
        input.throw = k.up >= ripeAt;
      } else input.throw = dist(c, p) < 10 && k.wait <= 0.04 ? !input.throw || k.step === 0 : false;
      if (step === 'two' && dist(near, p) > 4) walkTo(near);
      if (step === 'two' || foes.filter((e) => dist(e, p) < 5).length >= 2 || (s.boss && dist(near, p) < 6)) { if (k.cd <= 0) pull(0.4); }
    } else {
      const c = prop ?? crowd(foes, p, 9.5, 3.4) ?? near, q = k.stars.at(-1); point(s, c.x, c.z);
      input.throw = q ? !opts.spam : k.cd <= 0 && !input.throw;
      if (prop) { input.throw = true; return; }
      const about = foes.filter((e) => q && dist(e, q) < k.pull + 1).length;
      if (q && (opts.spam || (q.age > 1.15 && q.n >= Math.min(about, 2 + Math.round(K.greed * 3))) || q.age > T.life * (0.75 - K.greed * 0.1))) pull(opts.spam ? 0.1 : 0.15);
    }
  }
  // The five night workers.
  function fightShift(s) {
    const p = s.player, k = s.kit, foes = s.enemies.filter((e) => e.spawnT <= 0 && e.hp > 0 && !e.stuck), near = foes.reduce((b, e) => (!b || dist(e, p) < dist(b, p) ? e : b), null), props = s.props.filter((q) => q._arena === s.arena && !(q.empty > 0));
    lastPull += K.think;
    const may = !opts.noPull, pull = (gap) => { if (may && lastPull > gap * (0.8 + r())) { lastPull = 0; input.pull = true; } };
    input.throw = false; if (!near) return;
    if (s.kitId === 'lines') {
      // Circles, more or less round whoever it is, and not always.
      const c = crowd(foes, p, 9, 2.8) ?? near, lazy = Math.floor(clock / 3) % 5 >= 2 + Math.round(K.greed * 3), g = clock * (6 + K.greed * 2), rr = lazy ? 0.4 : 1.7 + c.radius * 0.6 + Math.sin(clock * 1.7) * K.sloppy;
      if (props.length && r() < 0.02) wantDrum = props[0]; if (wantDrum && (wantDrum.empty > 0 || dist(wantDrum, p) > 9)) wantDrum = null;
      if (wantDrum) point(s, wantDrum.x, wantDrum.z); else point(s, c.x + Math.sin(g) * rr, c.z + Math.cos(g) * rr); input.throw = true;
      if (k.inside >= 1 + Math.round(K.greed) || (k.shapes.length && r() < 0.03)) pull(0.35); else if (dist(near, p) < 2 || r() < K.sloppy * 0.08) pull(0.9);
    } else if (s.kitId === 'dough') {
      const c = crowd(foes, p, 9, 2.2) ?? near; point(s, c.x + (c.vx || 0) * 0.3, c.z + (c.vz || 0) * 0.3); input.throw = true;
      const gold = k.lumps.filter((q) => q.state === 'gold'), late = gold.length ? Math.max(...gold.map((q) => q.age)) - sim.NEEDLES[s.needleId].rise : 0;
      if (gold.length > (k.lumps.length > 3 ? 1 : 0) && (gold.length >= 3 || late > 0.3 + K.greed * 0.3) || (dist(near, p) < 2.2 && r() < 0.2)) pull(0.6); else if (r() < K.sloppy * 0.12) pull(0.3);
    } else if (s.kitId === 'mop') {
      const c = crowd(foes, p, 7, 2.4) ?? near; point(s, c.x, c.z); input.throw = dist(c, p) < 7; const T = sim.NEEDLES[s.needleId];
      const on = foes.filter((e) => k.wet.some((q) => dist(q, e) < q.r + e.radius)).length; if (on && k.linked >= Math.min(T.room * 0.45, 6 + K.greed * 5)) pull(0.55); else if (dist(near, p) < 1.8 && !k.linked) pull(0.3); else if (r() < K.sloppy * 0.1) pull(0.3);
    } else if (s.kitId === 'cab') {
      const free = foes.filter((e) => !e.stuck), c = s.boss && k.stuck.length ? s.enemies.find((e) => e.uid === s.boss.uid) ?? near : crowd(free, p, 14, 2.6) ?? near; point(s, c.x, c.z);
      const full = k.stuck.length >= Math.min(k.hold, 1 + Math.round(K.greed * 3)) && k.meter > 0.35 + K.greed * 0.4; input.throw = k.rolling ? k.breath > 0.06 : k.breath > 0.5 || dist(near, p) < 3;
      if (k.rolling && k.stuck.length && (full || k.breath < 0.12 || k.meter >= 1) && !(s.boss && dist(c, p) > 7)) pull(0.6); else if (!k.rolling && dist(near, p) < 2.3) pull(0.3);
    } else {
      const wired = k.line.filter((q) => !q.prop).length, T = sim.NEEDLES[s.needleId], loose = foes.filter((e) => !e.wired && dist(e, p) < T.range), c = loose.length ? loose.sort((a, b) => dist(a, p) - dist(b, p))[0] : r() < 0.15 && props.length && k.line.length < k.max ? props[0] : near; point(s, c.x, c.z); input.throw = true;
      if (k.line.length >= Math.min(k.max, 1 + Math.round(K.greed * 4)) || (wired && !loose.length && r() < 0.35)) pull(0.5); else if (!wired && dist(near, p) < 2) pull(0.25);
    }
  }
  // The five who go under the sea.
  function fightTide(s) {
    const p = s.player, k = s.kit, T = sim.NEEDLES[s.needleId], foes = s.enemies.filter((e) => e.spawnT <= 0 && e.hp > 0), near = foes.reduce((b, e) => (!b || dist(e, p) < dist(b, p) ? e : b), null), props = s.props.filter((q) => q._arena === s.arena && !(q.empty > 0));
    lastPull += K.think; const pull = (gap) => { if (!opts.noPull && lastPull > gap * (0.8 + r())) { lastPull = 0; input.pull = true; } };
    input.throw = false; if (!near) return;
    if (s.kitId === 'bubble') { const out = foes.filter((e) => !e._pull), c = props.length && r() < 0.06 ? props[0] : crowd(out, p, T.far, 2.2) ?? near; point(s, c.x + (c.vx || 0) * 0.2, c.z + (c.vz || 0) * 0.2); input.throw = dist(near, p) < T.far + 1; const old = k.bubbles.some((b) => b.t > 2.2), want = Math.min(k.room * k.bubbles.length, 1 + Math.round(K.greed * 3), out.length + k.inside); if (k.inside && (k.inside >= want || old)) pull(0.4); else if (s.boss && k.bubbles.some((b) => b.air > 0.75 && dist(b, near) < b.r + 1.4)) pull(0.5); else if (!k.bubbles.length && dist(near, p) < 1.8) pull(0.7); else if (r() < K.sloppy * 0.05) pull(1); }
    else if (s.kitId === 'cast') { const free = foes.filter((e) => !e.hooked && dist(e, p) < T.far).sort((a, b) => dist(a, p) - dist(b, p))[0], c = free ?? (props.length && r() < 0.1 ? props[0] : near); point(s, c.x + (c.vx || 0) * 0.2, c.z + (c.vz || 0) * 0.2); input.throw = !!free || c.kind !== undefined; const want = Math.min(k.max, foes.length, 1 + Math.round(K.greed * 2)); if (k.on >= want && (k.taut || r() < K.sloppy * 0.2)) pull(0.3); else if (k.on && k.taut && r() < 0.15) pull(0.3); else if (!k.on && dist(near, p) < 2) pull(0.6); }
    else if (s.kitId === 'ring') { const c = props.length && r() < 0.08 ? props[0] : crowd(foes, p, T.far, 2.2) ?? near; point(s, c.x + (c.vx || 0) * 0.2, c.z + (c.vz || 0) * 0.2); input.throw = dist(c, p) < T.far + 1; if (!k.hand && k.rings.every((q) => q.state === 'float') && r() < 0.3 + K.greed * 0.5) pull(0.4); else if (k.hand === k.max && dist(near, p) < 2) pull(0.7); else if (r() < K.sloppy * 0.08) pull(0.6); }
    else if (s.kitId === 'shells') { const c = k.shell === 'urchin' ? crowd(foes, p, 8, 2) ?? near : near, far = { conch: 5.4, auger: 9, scallop: 3.4, urchin: 8.5 }[k.shell] ?? 2.6; point(s, c.x, c.z); input.throw = dist(c, p) < far + near.radius; if (k.next.length && (k.wear > 0.55 + K.greed * 0.25 || (k.next.length >= k.room && r() < 0.2)) && dist(c, p) < 9) pull(0.5); else if (!k.shell) pull(0.3); }
    else { const c = crowd(foes, p, T.len, 2.6) ?? near; point(s, c.x + (c.vx || 0) * 0.3, c.z + (c.vz || 0) * 0.3); input.throw = dist(c, p) < T.len + 1; const swept = foes.filter((e) => e.adrift > 0).length; if ((k.whirls.length && swept) || swept >= 1 + Math.round(K.greed * 2) || k.streams.length >= k.max) pull(1.1); else if (dist(near, p) < 2 && !k.streams.length) pull(0.6); }
  }
  const TIDES = ['bubble', 'cast', 'ring', 'shells', 'streams'];
  const SHIFTS = ['lines', 'dough', 'mop', 'cab', 'cables'];
  const MIND = ['spear', 'palms', 'phone', 'giant', 'star'];
  const PETS = ['fetch', 'hunt', 'burrow', 'squawk', 'tail'];
  function walk(s) {
    const L = s.layout, p = s.player, ways = L.bridges.filter((b) => b.open > 0 && !L.arenas[b.to].cleared);
    input.throw = false;
    if (eliteAt !== s.chapter) { eliteAt = s.chapter; wantElite = null; }
    if (wantElite === null && ways.some((b) => b.side)) wantElite = opts.elites !== false && p.hp >= p.maxHp * 0.6 && r() < 0.55;
    const main = ways.find((b) => !b.side), side = wantElite ? ways.find((b) => b.side) : null, b = side ?? main;
    let to = L.arenas[s.arena]; // no way open yet: wait here
    if (b) {
      const len = Math.hypot(b.x2 - b.x1, b.z2 - b.z1), ux = (b.x2 - b.x1) / len, uz = (b.z2 - b.z1) / len;
      const along = (p.x - b.x1) * ux + (p.z - b.z1) * uz, off = Math.abs((p.x - b.x1) * uz - (p.z - b.z1) * ux);
      if (off < 1.4 && along > -2.5) to = { x: L.arenas[b.to].x, z: L.arenas[b.to].z };
      else {
        // Coming back from the side arena, cross its bridge first.
        const back = L.bridges.find((q) => q.side && dist(p, L.arenas[q.to]) < L.arenas[q.to].radius + 0.2 || q.side && q !== b && Math.hypot(p.x - (q.x1 + q.x2) / 2, p.z - (q.z1 + q.z2) / 2) < 6.5);
        if (back) {
          const bl = Math.hypot(back.x2 - back.x1, back.z2 - back.z1), vx = (back.x1 - back.x2) / bl, vz = (back.z1 - back.z2) / bl;
          const bo = Math.abs((p.x - back.x2) * vz - (p.z - back.z2) * vx);
          to = bo < 1.3 ? { x: back.x1 + vx * 4, z: back.z1 + vz * 4 } : { x: back.x2 - vx * 1.5, z: back.z2 - vz * 1.5 };
        } else {
          // From arena 2 the way back to arena 1's side path is not worth it.
          to = { x: b.x1 - ux * 1.5, z: b.z1 - uz * 1.5 };
        }
      }
    }
    const d = dist(to, p) || 1;
    input.mx = d > 0.2 ? (to.x - p.x) / d : 0; input.mz = d > 0.2 ? (to.z - p.z) / d : 0;
  }

  return {
    act(s) {
      clock += DT; wait -= DT;
      input.pull = input.dash = false;
      // In the lesson it stops to read, and walks before it is told anything else.
      if (s.lesson && s.lesson.step !== lesson) { lesson = s.lesson.step; reading = 2.5 + 3 * r(); }
      if (reading > 0 && lesson !== 'hare' && lesson !== 'pull') { reading -= DT; input.throw = false; input.mx = input.mz = 0; return input; }
      if (s.fighting) {
        course -= DT;
        if (course <= 0) { course = K.plan * (0.7 + 0.6 * r()); move(s); }
        if (opts.idleNeedle && s.kit) input.throw = false;
        else if (wait <= 0) { wait = K.think * (0.7 + 0.6 * r()); if (PETS.includes(s.kitId)) fightPet(s); else if (MIND.includes(s.kitId)) fightMind(s); else if (SHIFTS.includes(s.kitId)) fightShift(s); else if (TIDES.includes(s.kitId)) fightTide(s); else if (s.kit) fightKit(s); else fight(s); }
        if (s.kitId === 'squawk' && !opts.idleNeedle) keepTime(s);
        dodge(s);
      } else if (wait <= 0) { wait = 0.1; walk(s); }
      return input;
    },
    // Menus: sensible with some whim.
    choose(s) {
      const skill = 1 - K.sloppy * 2;
      if (s.phase === 'charm') {
        const worth = (c) => (c.keepsake ? (c.isNew && opts.keepsakes?.includes(c.id) ? 9 : 2) + r() * 2 : (c.fusion ? 5 : 0) + (c.rare ? 1.5 : 0) + (c.fusesWith.length ? 1 : 0) + (s.sets[c.family] === 1 || s.sets[c.family] === 3 ? 0.8 : 0) - (c.cost ? 0.5 : 0)
          + (['stitch', 'hem', 'heart'].includes(c.id) ? 1 : 0) * skill + r() * 2);
        const v = s.choices.map(worth), top = Math.max(...v);
        if (top < 1.2 && s.rerolls > 0 && r() < 0.5) sim.rerollCharms(s);
        else sim.chooseCharm(s, v.indexOf(top));
      } else if (s.phase === 'route') {
        const i = s.routeChoices.findIndex((d) => d.danger), brave = i >= 0 && r() < (s.player.winks > 1 ? 0.55 : 0.35);
        sim.chooseRoute(s, i < 0 ? Math.floor(r() * s.routeChoices.length) : brave ? i : 1 - i);
      } else if (s.phase === 'shop') {
        const want = (q) => (q.kind === 'wink' ? 5 : q.kind === 'heal' ? (s.player.hp <= s.player.maxHp - 3 ? 4 : 0) : q.kind === 'keepsake' ? 2.6 : q.kind === 'charm' ? (q.cost ? 1 : q.rare ? 3 : 2) : 0.5) + r();
        const order = s.shop.items.map((q, i) => [want(q), i]).sort((a, b) => b[0] - a[0]);
        for (const [v, i] of order) if (v > 0.9) sim.buyItem(s, i);
        sim.leaveStop(s);
      } else if (s.phase === 'encounter') {
        const open = s.encounter.options.map((o, i) => (o.enabled ? i : -1)).filter((i) => i >= 0);
        sim.chooseEncounter(s, open[Math.floor(r() * open.length)]);
        sim.leaveStop(s);
      }
    },
  };
}

// ---- checks run on every step
function audit(s) {
  const p = s.player, bad = (why) => { throw new Error(`seed ${s.seed} ${s.dream} arena ${s.arena} t=${s.time.toFixed(2)}: ${why}`); };
  for (const [k, v] of Object.entries(p)) if (typeof v === 'number' && !Number.isFinite(v)) bad(`player.${k} is ${v}`);
  if (s.enemies.length > 40 || s.shots.length > 200 || s.helpers.length > 60) bad('over a cap');
  if (s.keepsakes.length > 2 || s.keepsakes.some((k) => !(k.level >= 1 && k.level <= 5))) bad('too many keepsakes');
  for (const h of s.helpers) if (!Number.isFinite(h.x + h.y + h.z + h.facing + h.t + h.radius) || h.t < 0 || h.t > 1) bad(`helper ${h.kind} broken`);
  const a = s.layout.arenas[s.arena], ok = (o, m = 0.02) => dist(o, a) <= a.radius + m;
  for (const e of s.enemies) if (!Number.isFinite(e.x + e.z + e.y + e.hp + e.facing + e.vx + e.vz) || e.hp <= 0 || !ok(e)) bad(`enemy ${e.type} broken`);
  for (const h of s.hazards) if (!Number.isFinite(h.x + h.z + h.x2 + h.z2 + h.duration) || h.duration < 0.45) bad('hazard broken');
  for (const q of s.shots) if (!Number.isFinite(q.x + q.z)) bad('shot broken');
  for (const id of s.thread.ids) if (!s.enemies.some((e) => e.uid === id && e.stitched) && !s.props.some((q) => q.uid === id && q.stitched)) bad('dead thing on the thread');
  if (s.thread.ids.length !== s.enemies.filter((e) => e.stitched).length + s.props.filter((q) => q.stitched).length) bad('stitched flags disagree');
  const onBridge = (b) => { const l = Math.hypot(b.x2 - b.x1, b.z2 - b.z1), ux = (b.x2 - b.x1) / l, uz = (b.z2 - b.z1) / l, t = (p.x - b.x1) * ux + (p.z - b.z1) * uz; return b.open > 0 && t > -1.6 && t < l + 1.6 && Math.abs((p.x - b.x1) * uz - (p.z - b.z1) * ux) < b.width / 2; };
  if (s.fighting ? !ok(p, -0.4) : !s.layout.arenas.some((q) => dist(p, q) <= q.radius - 0.4) && !s.layout.bridges.some(onBridge)) bad('doll outside the path');
  if (!!s.kit !== (s.kitId !== 'sew') || (s.kit && s.thread.ids.length)) bad('wrong kit');
  for (const [k, v] of Object.entries(s.kit ?? {})) if (typeof v === 'number' && !Number.isFinite(v)) bad(`kit.${k} is ${v}`);
  for (const e of s.enemies) if (e._pull && s.kit && !(e.held || e.puppet || e.stuck || e.floats || (e._pull.bubble && s.kit.bubbles?.some((b) => b.list.some((q) => q.e === e))) || (e._pull.reel && s.kit.air?.some((a) => a.e === e)) || s.kit.folds?.some((f) => f.t < 1 || f._rest > 0))) bad(`${e.type} is held by nothing`);
  if (p.hp > p.maxHp || p.winks > 3) bad('too much life');
  for (const c of s.charms) if (c.level > (sim.CHARMS[c.id]?.max ?? 3)) bad(`${c.id} is at level ${c.level}`);
  if (s.extras.length > 80 || s.extras.some((o) => !Number.isFinite(o.x + o.y + o.z + o.t))) bad('an effect is broken');
}

// What every reward must look like.
function auditChoices(s) {
  const bad = (why) => { throw new Error(`seed ${s.seed} chapter ${s.chapter} arena ${s.arena}: ${why}`); };
  if (s.phase === 'charm') {
    const keeps = s.choices.filter((c) => c.keepsake), first = s.chapter === 0 && s.arena === 0;
    if (s.choices.length !== 3 || new Set(s.choices.map((c) => c.id)).size !== 3) bad('not 3 different choices');
    if (first ? keeps.length !== 3 || keeps.some((c) => !c.isNew) : keeps.length > 1 || keeps.some((c) => c.isNew)) bad('wrong keepsakes offered');
    for (const c of s.choices) if (!c.keepsake && c.level > c.max) bad(`${c.id} offered at level ${c.level} of ${c.max}`);
    if (keeps.some((c) => c.desc !== sim.KEEPSAKES[c.id].levels[c.level - 1])) bad('wrong keepsake text');
  }
  if (s.phase === 'shop' && s.keepsakes.some((k) => k.level < 5) && s.shop.items.filter((q) => q.kind === 'keepsake').length !== 1) bad('no raise in the shop');
}

export function playRun({ seed, skill = 'average', difficulty = 'normal', meta = null, needle = 'darner', knots = 0, doll = 'cloth', tutorial = false, limit = 45 * 60, opts = {}, prepare, story = null, watch }) {
  const s = sim.createGame({ seed, difficulty, meta, needle, knots, doll, tutorial, story }), bot = createBot(skill, seed, opts);
  prepare?.(s);
  const log = { chapters: [], arenas: [], boss: 0, choices: 0, stops: 0, elites: 0, danger: 0, hits: {}, stepMax: 0, stepSum: 0, steps: 0, snaps: 0, winkIn: [], events: new Set() };
  let chapterAt = 0, arenaAt = 0;
  while (s.phase !== 'won' && s.phase !== 'lost') {
    if (opts.still) s.keepsakes.length = s.helpers.length = 0; // helpers alone can win the first fight
    if (s.time > limit) throw new Error(`seed ${seed}: no ending after ${limit / 60} min (${s.lesson?.step ?? ''} ${s.dream} arena ${s.arena}, ${s.enemies.map((e) => `${e.type}:${e.hp | 0}`)})`);
    if (s.phase !== 'playing') {
      if (s.phase === 'charm' || s.phase === 'route') log.choices++; else log.stops++;
      auditChoices(s);
      const was = s.phase, rr = s.rerolls;
      bot.choose(s);
      if (s.phase === was && s.rerolls === rr) throw new Error(`seed ${seed}: stuck in ${was}`);
    } else {
      const input = opts.still ? {} : opts.auto ? sim.autoAttack(s, { ...bot.act(s), throw: false }, DT) : bot.act(s), t0 = performance.now();
      sim.step(s, input, DT);
      const ms = performance.now() - t0;
      log.stepSum += ms; log.steps++; log.stepMax = Math.max(log.stepMax, ms);
      if (log.steps % 3 === 0) audit(s);
    }
    watch?.(s);
    for (const e of s.events) {
      log.events.add(e.type);
      if (e.type === 'chapter' && e.index > 0) { log.chapters.push(s.time - chapterAt); chapterAt = s.time; }
      else if (e.type === 'chapter' && s.danger) log.danger++;
      else if (e.type === 'arenaStart') arenaAt = s.time;
      else if (e.type === 'arenaClear') { log.arenas.push({ c: s.chapter, a: e.arena, dream: s.dream, t: s.time - arenaAt }); if (e.arena === 4) log.elites++; }
      else if (e.type === 'stagger') { log.opened ??= {}; const k = s.boss?.type; log.opened[k] = (log.opened[k] || 0) + 1; }
      else if (e.type === 'playerHit') { const k = `${s.dream}:${s.boss ? 'boss' : 'arena'}`; log.hits[k] = (log.hits[k] || 0) + e.amount; const c = `${s.chapter}${s.boss ? 'B' : 'F'}`; log.hits[c] = (log.hits[c] || 0) + e.amount; }
      else if (e.type === 'snap') log.snaps++;
      if (e.type === 'chapter' && e.index > 0 && s.danger) log.danger++;
      if (e.type === 'win') { log.chapters.push(s.time - chapterAt); log.boss = log.arenas.at(-1).t; }
      if (e.type === 'lose') log.chapters.push(s.time - chapterAt);
      if (e.type === 'wink' || e.type === 'lose') log.winkIn.push(`${s.chapter}.${s.arena}`);
    }
    s.events.length = 0;
  }
  log.real = s.time + log.choices * REAL.choice + log.stops * REAL.stop;
  return { s, log };
}

export function metaFor(name) {
  const m = sim.newMeta();
  if (name === 'full') return { ...m, runs: 30, wins: 10, knots: 8, unlocked: sim.UNLOCKS.map((u) => u.id), seen: Object.keys(sim.DREAMS), memories: Object.keys(MEMORIES), bestPull: 9, farthest: 7 };
  if (name === 'mid') return { ...m, runs: 5, wins: 1, unlocked: sim.UNLOCKS.slice(0, 11).map((u) => u.id), seen: Object.keys(sim.DREAMS), bestPull: 8, farthest: 4 };
  return m;
}

// ---- command line
const mean = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : 0);
const median = (l) => { const q = [...l].sort((a, b) => a - b); return q.length ? q[q.length >> 1] : 0; };
const T = sim.formatTime;

// Parts that do not depend on each other: --check still|keeps|lesson|main|events, or all of them.
function check(part) {
  const meta = metaFor('full'), does = (name) => part === true || part === name;
  if (does('still')) checkStill(meta);
  if (does('keeps')) checkKeeps(meta);
  if (does('lesson')) checkLesson(meta);
  if (does('main')) checkMain(meta);
  if (does('events')) checkEvents(meta);
}
const toolsOf = (doll) => Object.values(sim.NEEDLES).filter((n) => n.kit === sim.DOLLS[doll].kit).map((n) => n.id);

function checkStill(meta) {
  // Content: what every dream, doll and act must have.
  for (const d of Object.values(sim.DREAMS)) {
    if (!sim.ENEMIES[d.boss]?.boss) throw new Error(`dream ${d.id} has no guardian`);
    if (!d.lesson && (!MEMORIES[d.id] || !STORIES[d.story].acts.some((a) => a.id === d.act))) throw new Error(`dream ${d.id} has no memory or act`);
  }
  for (const id of Object.keys(MEMORIES)) if (!sim.DREAMS[id]) throw new Error(`memory ${id} has no dream`);
  for (const id of Object.keys(sim.DOLLS)) if (!DOLL_STORIES[id]) throw new Error(`doll ${id} has no story`);
  const locked = new Set(sim.UNLOCKS.map((u) => u.id));
  for (const S of Object.values(STORIES)) for (const a of S.acts.slice(0, S.built)) if (!Object.values(sim.DREAMS).some((d) => d.act === a.id && !locked.has(d.id))) throw new Error(`act ${a.id} has no open dream`);
  console.log('ok  every dream has an act, a memory and a guardian; every doll a story; every act an open dream');
  for (let seed = 1; seed <= 20; seed++) {
    const { s } = playRun({ seed, opts: { still: true }, limit: 120 });
    if (s.phase !== 'lost') throw new Error('standing still should lose');
  }
  for (const doll of Object.keys(sim.DOLLS)) for (let seed = 1; seed <= 5; seed++)
    if (playRun({ seed, meta, doll, opts: { still: true }, limit: 180 }).s.phase !== 'lost') throw new Error(`standing still should lose (${doll})`);
  console.log('ok  standing still loses (20 seeds, and 5 for each doll)');
}

function checkKeeps(meta) {
  // Each keepsake by itself, with the needle never thrown, clears the first dream's fights and hurts its guardian.
  const ids = Object.keys(sim.KEEPSAKES), only = process.argv[process.argv.indexOf('--of') + 1], [at, of] = process.argv.includes('--of') ? only.split('/').map(Number) : [0, 1];
  for (const id of ids.filter((_, i) => i % of === at)) {
    if (sim.KEEPSAKES[id].levels.length !== 5) throw new Error(`${id} needs 5 levels`);
    const times = [];
    for (let level = 1; level <= 5; level++) {
      const s = sim.createGame({ seed: 40 + level, meta, doll: Object.values(sim.DOLLS).find((d) => d.subs.includes(id)).id }), bot = createBot('average', level, { idleNeedle: true, noPull: true, close: true });
      s.player.hp = s.player.maxHp = 1e6;
      for (let i = 0; i < level; i++) giveKeepsake(s, id);
      let bossAt = null;
      while (s.chapter === 0) {
        // One keepsake is only meant to chip at a guardian: steady harm is enough there.
        const boss = s.enemies.find((e) => e._def.boss);
        if (boss) {
          bossAt ??= { time: s.time, dealt: s.stats.byKeepsake[id] };
          if (s.stats.byKeepsake[id] - bossAt.dealt > 150) break;
          if (s.time - bossAt.time > 400) throw new Error(`${id} ${level} does not hurt ${boss.type}`);
        }
        if (s.time > 900) throw new Error(`${id} ${level} alone stalls in arena ${s.arena}: ${s.enemies.map((e) => `${e.type}:${e.hp | 0}`)}`);
        if (s.phase === 'playing') { sim.step(s, bot.act(s), DT); audit(s); } else {
          bot.choose(s);
          s.keepsakes.length = 1; s.keepsakes[0].level = level;
        }
        s.events.length = 0;
      }
      if (!(s.stats.byKeepsake[id] > 300)) throw new Error(`${id} ${level} does nothing`);
      times.push(s.time);
    }
    console.log(`ok  ${id} alone clears the fights and hurts the guardian at every level (${times.map((q) => T(q)).join(' ')})`);
  }
}

function checkLesson(meta) {
  // The feel of a throw: an early press is kept, a near miss is helped, a clear aim is left alone.
  const range = (assist, off) => {
    const s = sim.createGame({ seed: 3, meta, assist });
    sim.chooseCharm(s, 0); s.keepsakes.length = 0; s.helpers.length = 0;
    for (let i = 0; i < 400 && !(s.fighting && s.enemies.length && s.enemies.every((e) => e.spawnT <= 0)); i++) sim.step(s, {}, DT);
    const e = s.enemies[0]; s.enemies = [e]; s.props = []; e._cd = 99; s.player.throwCd = 0; e.vx = e.vz = 0;
    e.x = s.player.x; e.z = s.player.z - 8;
    s.events.length = 0;
    sim.step(s, { throw: true, ax: Math.sin(off), az: -Math.cos(off) }, DT);
    const q = s.events.find((v) => v.type === 'throw');
    return q ? Math.abs(Math.atan2(q.dx, -q.dz)) : NaN;
  };
  if (!(range(1, 0.15) < 0.06 && Math.abs(range(0, 0.15) - 0.15) < 1e-6 && Math.abs(range(1, 0.3) - 0.3) < 1e-6 && Math.abs(range(1, 0.02) - 0.02) < 1e-6)) throw new Error(`aim help is wrong: ${[range(1, 0.15), range(0, 0.15), range(1, 0.3), range(1, 0.02)]}`);
  const early = sim.createGame({ seed: 3, assist: 0 }); sim.chooseCharm(early, 0);
  sim.step(early, { throw: true, ax: 0, az: -1 }, DT);
  if (!early.events.some((e) => e.type === 'throw')) throw new Error('the needle did not leave at once');
  early.needle.active = false; early.player.throwCd = 0.1; early.events.length = 0;
  sim.step(early, { ax: 0, az: -1 }, DT);
  sim.step(early, { throw: true, ax: 0, az: -1 }, DT);
  for (let i = 0; i < 30; i++) { sim.step(early, { ax: 0, az: -1 }, DT); early.needle.active = false; }
  if (early.events.filter((e) => e.type === 'throw').length !== 1) throw new Error('an early press was lost or doubled');
  console.log('ok  an early press is kept, a near miss is helped, a clear aim is left alone');
  // The lesson: quick, impossible to lose, and nothing comes of it.
  for (const doll of Object.keys(sim.DOLLS)) {
  const took = [];
  for (const skill of Object.keys(SKILLS)) for (let seed = 1; seed <= 12; seed++) {
    const { s, log } = playRun({ seed, skill, meta, doll, tutorial: true, limit: 300 });
    if (s.dollId !== doll) throw new Error('lesson with the wrong doll');
    if (s.phase !== 'won' || s.lesson.step !== 'done') throw new Error('lesson did not finish');
    if (s.keepsakes.length || s.helpers.length || s.beads || s.charms.length || s.stats.winksLost || log.choices || log.stops || s.layout.arenas.length !== 2) throw new Error('lesson gave or took something');
    const res = sim.applyRun(sim.newMeta(), s);
    if (res.unlocked.length || res.meta.runs || res.meta.memories.length) throw new Error('lesson counted as a run');
    took.push(s.time);
  }
  took.sort((a, b) => a - b);
  console.log(`ok  ${doll}: lesson finishes, ${took.length} runs: ${took[0].toFixed(0)}-${took.at(-1).toFixed(0)} s, median ${took[took.length >> 1].toFixed(0)} s (${took.filter((t) => t >= 60 && t <= 100).length} within 60-100 s)`);
  }
  const frail = playRun({ seed: 2, skill: 'poor', tutorial: true, limit: 240, prepare: (s) => { Object.defineProperty(s.player, 'hp', { get: () => 0, set() {} }); } }).s;
  if (frail.phase !== 'won') throw new Error('the lesson was lost');
  console.log('ok  lesson cannot be lost');
}

const lives = (s) => { s.player.maxHp = s.player.hp = 1e6; };
function checkMain(meta) {
  // The main button only, with enough lives to see every fight through to its end.
  const slow = [];
  for (const doll of Object.keys(sim.DOLLS)) for (const needle of toolsOf(doll)) for (let seed = 1; seed <= 2; seed++) {
    const { s } = playRun({ seed, meta, needle, doll, opts: { noPull: true }, prepare: lives, limit: 10800 });
    slow.push(s.time);
    if (s.phase !== 'won') throw new Error(`${needle} only did not finish`);
  }
  console.log('ok  every fight ends with the main button alone, with every tool (mean ' + T(mean(slow)) + ')');
}

function checkEvents(meta) {
  const seen = new Set(), dolls = Object.keys(sim.DOLLS);
  // Until everything has been heard: which maps and guardians come up is a draw.
  const all = 'throw stitch glance hit pull slam snap zip burst kill spawn shoot strike dash playerHit wink pickup arenaStart arenaClear bridge charmOffer charm routeOffer route chapter rule bossSpawn bossPhase stagger bossKill win lose bead shopOffer buy encounter encounterChosen fusion setBonus eliteStart eliteClear memory spotlit whistle keepsake ring helperHit pinBurst fold land flung weight flat beam scorch shut flash prism guard block thrust dare drum tumble ballBurst ballBounce overturn landing drift hook whip letgo crash takeover bow trick fullSwing curl stick bump flop hugStart hug shed blocks reaction'.split(' ');
  for (let seed = 1; seed <= 200 && (seed <= 42 || all.some((e) => e !== 'lose' && !seen.has(e))); seed++) for (const e of playRun({ seed, meta, skill: 'good', knots: seed % 9, needle: toolsOf(dolls[seed % dolls.length])[seed % 3], doll: dolls[seed % dolls.length], prepare: seed % 2 ? lives : undefined }).log.events) seen.add(e);
  for (const e of playRun({ seed: 1, opts: { still: true }, limit: 120 }).log.events) seen.add(e); // somebody has to lose
  const missing = all.filter((e) => !seen.has(e));
  console.log(missing.length ? `!!  events never seen: ${missing}` : `ok  all ${all.length} events seen`);
  const play = (seed) => JSON.stringify(playRun({ seed, meta }).s.stats);
  if (play(5) !== play(5)) throw new Error('same seed gave a different run');
  console.log('ok  same seed, same run');
  for (const junk of [null, 5, 'x', [], { runs: -3, unlocked: 'no', seen: [1, 'quilt', 'quilt'], knots: 99, bestTime: 'soon' }]) sim.createGame({ seed: 1, meta: sim.normaliseMeta(junk) });
  console.log('ok  junk save data is tolerated');
  // A save from before there were dolls and memories keeps everything it had.
  const old = { v: 1, runs: 7, wins: 2, knots: 1, times: { quilt: { cloth: 90 } }, bestPull: 8, farthest: 4, seen: ['quilt', 'papersea', 'eyelid'], unlocked: ['bodkin'] };
  const kept = sim.normaliseMeta(JSON.parse(JSON.stringify({ ...old, unlocked: ['bodkin', 'fold'] }))); // fold is a charm that is gone
  for (const [k, v] of Object.entries(old)) if (Array.isArray(v) ? !v.every((id) => kept[k].includes(id)) : JSON.stringify(kept[k]) !== JSON.stringify(v)) throw new Error(`old save lost ${k}`);
  if (!kept.taught || sim.newMeta().taught) throw new Error('taught is wrong');
  if (sim.createGame({ seed: 1, meta: kept, doll: 'snowglobe' }).dollId !== 'cloth') throw new Error('a locked doll was played');
  if (sim.createGame({ seed: 1, doll: 'crane' }).kitId !== 'fold') throw new Error('the Crane is not open from the start');
  if (sim.createGame({ seed: 1, meta, doll: 'crane', needle: 'darner' }).needleId !== 'folder') throw new Error('a doll held somebody else\'s tool');
  if (sim.createGame({ seed: 1, meta, doll: 'bear' }).dollId !== 'bear') throw new Error('an open doll was refused');
  console.log('ok  old saves are kept; locked dolls fall back to cloth');
}

function chain(n, base) {
  let meta = sim.newMeta();
  for (let i = 0; i < n; i++) {
    // It tries each doll as it is earned.
    const dolls = Object.keys(sim.DOLLS).filter((id) => ['cloth', 'crane'].includes(id) || meta.unlocked.includes(id)), doll = dolls[i % dolls.length];
    const { s } = playRun({ ...base, seed: base.seed + i, meta, doll }), res = sim.applyRun(meta, s);
    meta = res.meta;
    console.log(`run ${String(i + 1).padStart(2)}  ${s.phase.padEnd(4)} ${T(s.time)} ${doll.padEnd(8)} dream ${s.chapter + 1}  memories ${String(meta.memories.length).padStart(2)}  unlocked: ${res.unlocked.map((u) => (['doll', 'dream'].includes(u.kind) ? u.id.toUpperCase() : u.id)).join(', ') || '-'}`);
  }
}

function main() {
  const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? d : process.argv[i + 1]?.startsWith('--') || process.argv[i + 1] === undefined ? true : process.argv[i + 1]; };
  if (arg('check')) return check(arg('check'));
  const base = { seed: +arg('seed', 1), skill: arg('skill', 'average'), difficulty: arg('difficulty', 'normal'), needle: arg('needle', 'darner'), knots: +arg('knots', 0), opts: { auto: arg('auto', false), notricks: arg('notricks', false), noPull: arg('noPull', false), spam: arg('spam', false) }, doll: arg('doll', 'cloth'), story: arg('story', null) };
  if (!SKILLS[base.skill]) throw new Error(`unknown skill ${base.skill}`);
  if (arg('chain')) return chain(+arg('chain'), base);
  const runs = +arg('runs', 30), meta = metaFor(arg('meta', 'mid')), quiet = arg('quiet', false), res = [];
  for (let i = 0; i < runs; i++) {
    const { s, log } = playRun({ ...base, seed: base.seed + i, meta });
    res.push({ s, log });
    if (!quiet) console.log(`${String(s.seed).padStart(4)} ${s.phase.padEnd(4)} play ${T(s.time)} real ${T(log.real)}  ${s.route.join('>').padEnd(44)} [${log.chapters.map((t) => T(t)).join(' ')}] winks lost ${s.stats.winksLost}${log.winkIn.length ? ` (${log.winkIn})` : ''} final ${log.boss ? `${log.boss.toFixed(0)}s` : '-'} best pull ${s.stats.bestPull} elites ${log.elites} danger ${log.danger}`);
  }
  const won = res.filter((q) => q.s.phase === 'won'), lost = res.filter((q) => q.s.phase === 'lost'), time = (l, f) => (l.length ? `${T(mean(l.map(f)))} / ${T(median(l.map(f)))}` : '-');
  console.log(`\n${base.skill} ${base.difficulty} knots ${base.knots} needle ${base.needle} doll ${base.doll}: ${runs} runs, finished ${((won.length / runs) * 100).toFixed(0)}%`);
  console.log(`  mean/median  finished play ${time(won, (q) => q.s.time)}  real ${time(won, (q) => q.log.real)}   lost play ${time(lost, (q) => q.s.time)}   all play ${time(res, (q) => q.s.time)}  real ${time(res, (q) => q.log.real)}`);
  console.log(`  ended in chapter ${[0, 1, 2, 3, 4, 5, 6, 7].map((c) => `${c}:${lost.filter((q) => q.s.chapter === c).length}`).join(' ')}   winks lost ${mean(res.map((q) => q.s.stats.winksLost)).toFixed(2)}   best pull ${mean(res.map((q) => q.s.stats.bestPull)).toFixed(1)}   snaps ${mean(res.map((q) => q.log.snaps)).toFixed(0)}   choices ${mean(won.map((q) => q.log.choices)).toFixed(1)}`);
  const all = res.flatMap((q) => q.log.arenas), row = (l) => (l.length ? `${mean(l.map((q) => q.t)).toFixed(0)}s` : '-');
  console.log(`  arena seconds by chapter: ${[0, 1, 2, 3, 4, 5, 6, 7].map((c) => `${c}: ${[0, 1, 2, 4, 3].map((a) => row(all.filter((q) => q.c === c && q.a === a))).join(' ')}`).join(' | ')}  (three fights, side, guardian)`);
  console.log(`  hearts lost by chapter (fights+guardian): ${[0, 1, 2, 3, 4, 5, 6, 7].map((c) => { const l = res.filter((q) => q.s.chapter >= c), h = (k) => mean(l.map((q) => q.log.hits[c + k] || 0)).toFixed(1); return `${c}: ${h('F')}+${h('B')}`; }).join('  ')}   beads left ${mean(res.map((q) => q.s.beads)).toFixed(0)}  winks at end ${mean(won.map((q) => q.s.player.winks)).toFixed(1)}`);
  if (won.length) console.log(`  final guardian ${mean(won.map((q) => q.log.boss)).toFixed(0)}s (${Math.min(...won.map((q) => q.log.boss)).toFixed(0)}-${Math.max(...won.map((q) => q.log.boss)).toFixed(0)})`);
  if (arg('dreams')) for (const [id, d] of Object.entries(sim.DREAMS)) { const l = all.filter((q) => q.dream === id && q.a === 3); if (l.length) console.log(`    ${id.padEnd(9)} ${d.boss.padEnd(10)} ${row(l)}  caught out ${(res.reduce((x, q) => x + (q.log.opened?.[d.boss] || 0), 0) / l.length).toFixed(1)} times`); }
  if (arg('dreams')) for (const id of Object.keys(sim.DREAMS)) {
    const l = all.filter((q) => q.dream === id), n = res.filter((q) => q.s.route.includes(id)).length || 1, h = (k) => mean([res.reduce((x, q) => x + (q.log.hits[`${id}:${k}`] || 0), 0) / n]).toFixed(2);
    console.log(`    ${id.padEnd(9)} fights ${row(l.filter((q) => q.a < 3))}  guardian ${row(l.filter((q) => q.a === 3))}  hearts lost: fights ${h('arena')} guardian ${h('boss')}  runs ended ${lost.filter((q) => q.s.dream === id).length}/${n}`);
  }
  console.log(`  step ms: mean ${mean(res.map((q) => q.log.stepSum / q.log.steps)).toFixed(4)}  max ${Math.max(...res.map((q) => q.log.stepMax)).toFixed(2)}`);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
