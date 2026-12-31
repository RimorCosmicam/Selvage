// Dream rules. field() is how the dream moves or slows whatever stands at a point.
import { TAU, angleDiff, clamp, emit, irange, rand, range, segDist, shuffle } from './util.js';
import { openUp } from './tricks.js';
import { harm, hitDoll, hurt, knock } from './combat.js';
import { DREAMS } from './defs.js';
import { NEW, runNew } from './newrules.js';

const CYCLE = { tide: 8, beat: 4, pull: 16, dark: 10, ink: 10, spot: 22, page: 12, ice: 10, keys: 7, train: 10,
  cars: 7, whirl: 18, bolt: 7.5, flow: 11, deep: 1, feet: 10, toll: 9, caps: 1, breath: 9, gaze: 9.5, glass: 26, ball: 1, drip: 9, turn: 9 };
const ACTIVE = { tide: 2, beat: 1, dark: 3, ink: 6.5, page: 0.4, ice: 1.5, keys: 0.35, train: 1.5, cars: 1.1, bolt: 0.3, flow: 3, feet: 4.6, toll: 2.4, gaze: 2, drip: 5, turn: 2.4 }; // the last seconds of each cycle
const WARN = { page: 1.8, ice: 1, keys: 1.3, train: 1.7, cars: 1.6, bolt: 1.5, feet: 0.4, toll: 1.2, gaze: 1.7, drip: 1.2, turn: 1.1 }; // 0.8 for the rest
const START = { page: 5, ice: 3, keys: 2, train: 4, cars: 2, bolt: 2, feet: 3, toll: 3, gaze: 4, drip: 3, turn: 3 }; // seconds into the first cycle when a fight begins
const KEY = 3.4, TRAIN = 9, CAR = 4.6; // width of one piano key, length of the train and of a car
const LANE = 2.5, STREAM = 3.1, SWOLLEN = 5.4; // how far a lane is from the middle of the road, half the river's width, and when it swells
const STEP = 0.52, SHOE = 0.95; // seconds between footsteps, and from its shadow to the shoe

const ruleFor = (s, i = s.arena) => (!DREAMS[s.dream].last ? s._dreamRule : i < 3 ? s._visitedRules[i] ?? null : s._dreamRule ?? null);

// What is built into a floor is there before anybody arrives and stays where it is: arena.lay = { id, ang, off }.
// It runs as far as it can from the ribbons, so nobody steps off one onto a road.
const LAID = ['train', 'cars', 'flow', 'glass', 'spray', 'magnet', 'ebb', 'sprout', 'glow', 'tear', 'facets', 'bloom', 'sway', 'plates', 'soap', 'tiles', 'lanes',
  'barriers', 'paint', 'outage', 'film', 'beds', 'belts', 'drills', 'locks', 'waves', 'ovens', 'coils', 'halves', 'relight',
  'swell', 'desks', 'laps', 'kelp', 'planks', 'deckroll', 'bubbles', 'panes', 'bulkheads', 'coral', 'pageturn', 'gulp', 'ribs', 'cannons', 'jellies', 'pressure', 'geysers', 'drain'];
const ENDS = { barriers: [-0.38, 0.38], beds: [-0.52, 0, 0.52], belts: [-0.52, 0, 0.52], coral: [-0.34, 0.34], ribs: [-0.66, -0.22, 0.22, 0.66], lanes: [-0.46, 0, 0.46], desks: [-0.5, 0, 0.5], deckroll: [-0.54, 0, 0.54], laps: [-0.68, -0.23, 0.23, 0.68] };
function layDown(s) {
  s.layout.arenas.forEach((a, i) => {
    const id = ruleFor(s, i); if (a.lay || !LAID.includes(id)) return;
    const ways = s.layout.bridges.filter((b) => b.from === i || b.to === i).map((b) => (b.from === i ? Math.atan2(b.z1 - a.z, b.x1 - a.x) : Math.atan2(b.z2 - a.z, b.x2 - a.x)));
    let ang = 0, best = -1;
    const from = rand(s) * TAU; for (let k = 0; k < 24; k++) { const g = from + (k / 24) * TAU, room = Math.min(0.75, ...ways.map((w) => Math.abs(Math.sin(g - w)))) + rand(s) * 0.12; if (room > best) { best = room; ang = g; } }
    // What has something standing at both ends of its lines turns until none of that is on a path.
    const offs = ENDS[id]; if (offs && ways.length) { let top = -1, to = ang; for (let k = 0; k < 90; k++) { const g = ang + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.035, room = Math.min(...offs.flatMap((o) => [g + Math.asin(o), g + Math.PI - Math.asin(o)]).flatMap((e) => ways.map((w) => Math.abs(angleDiff(e, w))))) * a.radius; if (Math.min(room, 3.6) > top + 0.01) { top = Math.min(room, 3.6); to = g; } } ang = to; }
    a.lay = { id, ang, off: (id === 'train' || id === 'tear') && i !== 3 ? range(s, -4, 4) : 0, ...NEW[id]?.lay?.(s, a, i, ang, ways) }; // the Stationmaster's own track lies on a turntable, through the middle
  });
}

export function resetRule(s) {
  s.rule = { id: ruleFor(s), t: 0, active: false, warn: false, dx: 0, dz: 0, x: 0, z: 0, radius: 0, x2: 0, z2: 0, width: 0, u: 0, lanes: [], shaking: false, trail: null, _a: 0 };
  s._ruleTime = NEW[s.rule.id]?.time?.[1] ?? START[s.rule.id] ?? 0;
  layDown(s);
  if (s.rule.id === 'ice') s.rule.active = true;
  if (s.rule.id === 'deep') s.rule.trail = [];
  aim(s);
}

function aim(s) {
  if (NEW[s.rule.id]) { NEW[s.rule.id].aim?.(s); return; }
  const r = s.rule, a = s.layout.arenas[s.arena], ang = a.lay?.id === r.id ? a.lay.ang : rand(s) * TAU;
  if (r.id === 'tide') { r.dx = Math.cos(ang); r.dz = Math.sin(ang); }
  if (r.id === 'ink') {
    // Near the doll often enough to matter, never exactly on it.
    const d = range(s, 2, 5);
    r.x = s.player.x + Math.cos(ang) * d; r.z = s.player.z + Math.sin(ang) * d;
    const dx = r.x - a.x, dz = r.z - a.z, l = Math.hypot(dx, dz), max = a.radius - 3;
    if (l > max) { r.x = a.x + (dx / l) * max; r.z = a.z + (dz / l) * max; }
  }
  if (r.id === 'ice') { r.dx = Math.cos(ang); r.dz = Math.sin(ang); }
  if (r.id === 'page') { r.x = a.x; r.z = a.z; r.radius = a.radius; r.dx = Math.cos(ang); r.dz = Math.sin(ang); }
  if (r.id === 'keys' && !r._a) r._a = ang || 1;
  // The track stays where it is; only the Stationmaster's signal turns it.
  if (r.id === 'train' && !r.width) layTrack(s, a.x - Math.sin(ang) * a.lay.off, a.z + Math.cos(ang) * a.lay.off, ang);
  if (r.id === 'cars') {
    // A road through the middle, and each car takes the other lane, the other way.
    if (!r._a) { r._a = ang || 1; r._way = 1; } else r._way *= -1;
    const g = r._a + (r._way < 0 ? Math.PI : 0), px = -Math.sin(g) * LANE, pz = Math.cos(g) * LANE;
    layTrack(s, a.x + px, a.z + pz, g); r.width = 2.9; r.ang = r._a;
  }
  if (r.id === 'whirl') { r._a = ang; r.radius = 2.4; moveWhirl(s); }
  if (r.id === 'flow' && !r.width) { r._a = ang; r.width = STREAM * 2; r.dx = Math.cos(ang); r.dz = Math.sin(ang); r.x = a.x; r.z = a.z; }
  if (r.id === 'toll') { r.x = a.x; r.z = a.z; r.radius = 0; }
  if (r.id === 'spot') { r._a = ang; r.radius = 3.8; moveSpot(s); }
  if (r.id === 'caps') r.lanes = [0, 1, 2].map((i) => ({ x: a.x + Math.cos(ang + (i / 3) * TAU) * a.radius * 0.6, z: a.z + Math.sin(ang + (i / 3) * TAU) * a.radius * 0.6, radius: 1.45, rest: 0, k: 0 }));
  if (r.id === 'breath') { r.x = a.x; r.z = a.z; r.radius = a.radius; }
  if (r.id === 'gaze') { r.radius = 3.2; r.x = a.x; r.z = a.z; }
  if (r.id === 'glass') { r._a ||= ang || 1; r.x = a.x; r.z = a.z; r.radius = a.radius; turnGlass(s); }
  if (r.id === 'ball') { r.radius = 1.6; r.x = a.x + Math.cos(ang) * a.radius * 0.5; r.z = a.z + Math.sin(ang) * a.radius * 0.5; r.dx = Math.cos(ang + 2); r.dz = Math.sin(ang + 2); r.speed = 5.5; }
  if (r.id === 'turn') { r.x = a.x; r.z = a.z; r.radius = a.radius; r.way = rand(s) < 0.5 ? 1 : -1; r.ang ??= 0; }
  if (r.id === 'pull') { r._a = ang; r.radius = 3.4; r.x = a.x + Math.cos(ang) * 5.5; r.z = a.z + Math.sin(ang) * 5.5; }
}

// The limelight wanders in a slow loop, passing near the middle.
function moveSpot(s) {
  const r = s.rule, a = s.layout.arenas[s.arena], w = s._ruleTime * 0.28, d = a.radius * 0.5 * Math.cos(w * 1.7);
  r.x = a.x + Math.cos(r._a + w) * d; r.z = a.z + Math.sin(r._a + w) * d;
}
// ---- The Way In
// A cap throws whoever steps on it, the way they were going. Coming down is the good part.
function runCaps(s, dt) {
  const r = s.rule, p = s.player, a = s.layout.arenas[s.arena], F = r.fly;
  for (const c of r.lanes) { c.rest = Math.max(0, c.rest - dt); c.k = Math.max(0, c.k - dt * 2.5); }
  if (F) {
    F.t = Math.min(1, F.t + dt / 0.62);
    p.x = F.fx + (F.tx - F.fx) * F.t; p.z = F.fz + (F.tz - F.fz) * F.t; p.y = Math.sin(F.t * Math.PI) * 3.4;
    p.zipping = true; s._zip = { x: p.x, z: p.z, t: 0.05 }; p.invuln = Math.max(p.invuln, 0.3);
    if (F.t < 1) return;
    r.fly = null; p.y = 0; p.zipping = false; let n = 0;
    for (const e of [...s.enemies]) {
      if (e.spawnT > 0 || e.hp <= 0 || Math.hypot(e.x - p.x, e.z - p.z) > 2.9 + e.radius) continue;
      n++; if (e._def.boss) { if (e.type === 'capking') openUp(s, e); else hurt(s, e, e.maxHp * 0.02); continue; }
      e.stun = Math.max(e.stun, 1.6); e.anim = 'flat'; knock(e, p.x, p.z, 5); hurt(s, e, e.maxHp * (e._def.heavy || e.elite ? 0.2 : 0.36));
    }
    emit(s, 'bounceLand', { x: p.x, z: p.z, radius: 2.9, count: n });
    return;
  }
  for (const c of r.lanes) {
    if (c.rest > 0) continue;
    if (!p.zipping && !s.kit?.under && !s.kit?.rolling && Math.hypot(p.x - c.x, p.z - c.z) < c.radius * 0.75) {
      const v = Math.hypot(p.vx, p.vz), b = s.enemies.find((e) => e.type === 'capking' && e.stun <= 0);
      let ux = v > 0.5 ? p.vx / v : p.aimX, uz = v > 0.5 ? p.vz / v : p.aimZ, far = 6.2;
      // Thrown at the king, it comes down on the king.
      if (b) { const d = Math.hypot(b.x - p.x, b.z - p.z) || 1; if (d < 13 && (ux * (b.x - p.x) + uz * (b.z - p.z)) / d > 0.45) { ux = (b.x - p.x) / d; uz = (b.z - p.z) / d; far = d; } }
      let tx = p.x + ux * far, tz = p.z + uz * far; const dx = tx - a.x, dz = tz - a.z, l = Math.hypot(dx, dz), m = a.radius - 0.8; if (l > m) { tx = a.x + (dx / l) * m; tz = a.z + (dz / l) * m; }
      r.fly = { fx: p.x, fz: p.z, tx, tz, t: 0 }; c.rest = 2.4; c.k = 1; p.dashing = false; p.zipping = true; s._zip = { x: p.x, z: p.z, t: 0.05 };
      emit(s, 'bounce', { x: c.x, z: c.z, uid: 0 }); return;
    }
    const e = s.enemies.find((q) => q.spawnT <= 0 && q.hp > 0 && !q._def.boss && !q._def.heavy && Math.hypot(q.x - c.x, q.z - c.z) < c.radius * 0.6);
    if (e) { c.rest = 2.4; c.k = 1; e._vy = 9; e.stun = Math.max(e.stun, 1.2); const g = rand(s) * TAU; knock(e, e.x - Math.sin(g), e.z - Math.cos(g), 8); emit(s, 'bounce', { x: c.x, z: c.z, uid: e.uid }); hurt(s, e, e.maxHp * 0.15); }
  }
}
// The mirror turns so slowly that nobody sees it do it.
function turnGlass(s) {
  const r = s.rule, g = r._a + (s._ruleTime / CYCLE.glass) * TAU * 0.5;
  r.ang = g; r.dx = Math.cos(g); r.dz = Math.sin(g); r.x2 = r.x + r.dx * r.radius; r.z2 = r.z + r.dz * r.radius;
}
/** Where something stands on the other side of the mirror. */
export function mirrored(s, at) {
  const r = s.rule, x = at.x - r.x, z = at.z - r.z, along = x * r.dx + z * r.dz;
  return { x: r.x + 2 * along * r.dx - x, z: r.z + 2 * along * r.dz - z };
}
/** What is hit on one side of the mirror is hit on the other. */
export function throughGlass(s, e, amount) {
  if (s.rule?.id !== 'glass' || !s.rule.active || s._glass || amount < 1) return;
  const at = mirrored(s, e); let to = null, best = 2.1;
  for (const q of s.enemies) if (q !== e && q.hp > 0 && q.spawnT <= 0) { const d = Math.hypot(q.x - at.x, q.z - at.z) - q.radius; if (d < best) { best = d; to = q; } }
  if (!to) return;
  s._glass = true; if (s.time > (s._glassAt ?? 0)) { s._glassAt = s.time + 0.12; emit(s, 'reflect', { x: e.x, z: e.z, x2: to.x, z2: to.z }); } hurt(s, to, amount * 0.5); s._glass = false;
}
// The ball from when everything was bigger. A dash sends it on its way.
function rollBall(s, dt) {
  const r = s.rule, a = s.layout.arenas[s.arena], p = s.player; r._thrown ??= new Map();
  for (const [k, t] of r._thrown) if (t > dt) r._thrown.set(k, t - dt); else r._thrown.delete(k);
  r.speed += (5.5 - r.speed) * Math.min(1, dt * 0.5); r.x += r.dx * r.speed * dt; r.z += r.dz * r.speed * dt; r.u += (r.speed * dt) / r.radius;
  const dx = r.x - a.x, dz = r.z - a.z, d = Math.hypot(dx, dz), m = a.radius - r.radius;
  if (d > m) { const nx = dx / d, nz = dz / d, v = r.dx * nx + r.dz * nz; r.x = a.x + nx * m; r.z = a.z + nz * m; if (v > 0) { r.dx -= 2 * v * nx; r.dz -= 2 * v * nz; const g = Math.atan2(r.dx, r.dz) + (rand(s) - 0.5) * 0.5; r.dx = Math.sin(g); r.dz = Math.cos(g); emit(s, 'ballBounce', { x: r.x, z: r.z, speed: r.speed }); } }
  for (const e of [...s.enemies]) {
    if (e.spawnT > 0 || e.hp <= 0 || r._thrown.has(e.uid) || Math.hypot(e.x - r.x, e.z - r.z) > r.radius + e.radius * 0.6) continue;
    r._thrown.set(e.uid, 2); emit(s, 'bowled', { x: e.x, z: e.z, uid: e.uid });
    if (e._def.boss) { if (r.kicked && e.type === 'underbed') openUp(s, e); r.kicked = false; const l = Math.hypot(r.x - e.x, r.z - e.z) || 1; r.dx = (r.x - e.x) / l; r.dz = (r.z - e.z) / l; continue; }
    e.stun = Math.max(e.stun, 1.4); e._vy = 5; knock(e, r.x, r.z, 5 + r.speed * 0.5); hurt(s, e, e.maxHp * (e._def.heavy || e.elite ? 0.14 : 0.28) * (r.speed > 9 ? 1.5 : 1));
  }
  const l = Math.hypot(p.x - r.x, p.z - r.z) || 1;
  if (l < r.radius + 0.75 && p.dashing) { if (!r._thrown.has(-1)) { r._thrown.set(-1, 0.5); r._thrown.set(0, 0.8); const g = Math.hypot(p.vx, p.vz); r.dx = g > 1 ? p.vx / g : -(p.x - r.x) / l; r.dz = g > 1 ? p.vz / g : -(p.z - r.z) / l; r.speed = 17; r.kicked = true; emit(s, 'kick', { x: r.x, z: r.z }); } }
  else if (l < r.radius + 0.35 && !r._thrown.has(0) && !p.zipping && !s.kit?.under) { r._thrown.set(0, 1.4); shove(s, 11); emit(s, 'thrown', { x: p.x, z: p.z, uid: 0 }); }
  if (r.speed < 7) r.kicked = false;
}
// Wet colour: one drop near the traveller, the others where they like.
function chooseDrips(s) {
  const r = s.rule, a = s.layout.arenas[s.arena], p = s.player;
  r.lanes = [0, 1, 2, 3].map((i) => {
    const g = rand(s) * TAU, d = i ? Math.sqrt(rand(s)) * (a.radius - 3.4) : range(s, 1.5, 3.2), at = i ? a : p; let x = at.x + Math.cos(g) * d, z = at.z + Math.sin(g) * d;
    const dx = x - a.x, dz = z - a.z, l = Math.hypot(dx, dz), m = a.radius - 2.5; if (l > m) { x = a.x + (dx / l) * m; z = a.z + (dz / l) * m; }
    return { x, z, radius: 2.7, tint: i };
  });
}
export const inPool = (s, x, z) => s.rule.id === 'drip' && s.rule.active && s.rule.lanes.some((l) => Math.hypot(x - l.x, z - l.z) < l.radius);
// The eye follows the traveller about, then opens. Whoever moves in front of it is seen.
function runGaze(s, dt, on, began) {
  const r = s.rule, p = s.player, a = s.layout.arenas[s.arena];
  if (r.warn) { const d = Math.hypot(p.x - r.x, p.z - r.z) || 1, m = Math.min(d, (r.t < 0.72 ? 9 : 3.4) * dt); r.x += ((p.x - r.x) / d) * m; r.z += ((p.z - r.z) / d) * m; }
  if (began) r._hit = new Set();
  if (!on) { if (!r.warn) { r.x += (a.x - r.x) * dt; r.z += (a.z - r.z) * dt; } return; }
  for (const e of [...s.enemies]) {
    if (e.spawnT > 0 || e.hp <= 0 || r._hit.has(e.uid) || Math.hypot(e.x - r.x, e.z - r.z) > r.radius + e.radius * 0.5) continue;
    r._hit.add(e.uid); emit(s, 'stoned', { x: e.x, z: e.z, uid: e.uid });
    if (e._def.boss) { if (e.type === 'watcher') openUp(s, e); continue; }
    e.stun = Math.max(e.stun, 2.4); e.stone = 2.4; hurt(s, e, e.maxHp * (e._def.heavy || e.elite ? 0.12 : 0.24));
  }
  const inside = Math.hypot(p.x - r.x, p.z - r.z) < r.radius, moving = p.dashing || Math.hypot(p.vx, p.vz) > 0.9;
  r._seen = inside && moving ? (r._seen ?? 0) + dt : 0;
  if (r._seen > 0.4 && !r._hit.has(0)) { r._hit.add(0); hitDoll(s, 1, r.x, r.z); }
}

// The dust devil goes about in loops of its own, never far from the middle for long.
function moveWhirl(s) {
  const r = s.rule, a = s.layout.arenas[s.arena], w = s._ruleTime * 0.42, d = a.radius * (0.42 + 0.3 * Math.sin(w * 1.6));
  r.x = a.x + Math.cos(r._a + w) * d; r.z = a.z + Math.sin(r._a + w * 1.25) * d;
}
// Bowled over by the weather: pushed a good way off, and none the worse for it.
function shove(s, v) {
  const r = s.rule, p = s.player, x = p.x - r.x, z = p.z - r.z, l = Math.hypot(x, z) || 1;
  s._push.x += (x / l) * v; s._push.z += (z / l) * v;
}
function runWhirl(s, dt) {
  const r = s.rule, p = s.player; r._thrown ??= new Map();
  for (const [k, t] of r._thrown) if (t > dt) r._thrown.set(k, t - dt); else r._thrown.delete(k);
  for (const e of [...s.enemies]) {
    if (e.spawnT > 0 || e.hp <= 0 || e._def.boss || e._pull || r._thrown.has(e.uid) || Math.hypot(e.x - r.x, e.z - r.z) > r.radius * 0.75) continue;
    r._thrown.set(e.uid, 3);
    e.stun = Math.max(e.stun, 1.5); e._vy = 9;
    const g = rand(s) * TAU; knock(e, e.x - Math.sin(g), e.z - Math.cos(g), 9);
    emit(s, 'thrown', { x: e.x, z: e.z, uid: e.uid });
    hurt(s, e, e.maxHp * (e._def.heavy || e.elite ? 0.12 : 0.22));
  }
  if (!r._thrown.has(0) && Math.hypot(p.x - r.x, p.z - r.z) < r.radius * 0.6) { r._thrown.set(0, 2.5); shove(s, 13); emit(s, 'thrown', { x: p.x, z: p.z, uid: 0 }); }
}
// Lightning: one mark near the animal, the others where they like.
function chooseBolts(s) {
  const r = s.rule, a = s.layout.arenas[s.arena], p = s.player;
  r.lanes = [0, 1, 2, 3].map((i) => {
    const g = rand(s) * TAU, d = i ? Math.sqrt(rand(s)) * (a.radius - 3) : range(s, 0, 1.2), at = i ? a : p;
    return { x: at.x + Math.cos(g) * d, z: at.z + Math.sin(g) * d, radius: i ? 2.3 : 2.1 };
  });
}
/** The guardian of the storm calls it down early. */
export function callBolts(s) {
  if (s.rule.id !== 'bolt' || s.rule.warn || s.rule.active) return 0;
  s._ruleTime = CYCLE.bolt - ACTIVE.bolt - WARN.bolt;
  return WARN.bolt;
}
// Somebody walks through, left, right, left: a line of shoes that passes close to where the animal stands.
function chooseFeet(s) {
  const r = s.rule, a = s.layout.arenas[s.arena], p = s.player, g = rand(s) * TAU, ux = Math.cos(g), uz = Math.sin(g), off = range(s, -1.5, 1.5);
  const cx = p.x - uz * off, cz = p.z + ux * off, mid = (a.x - cx) * ux + (a.z - cz) * uz, n = 7, pace = (a.radius * 1.7) / (n - 1);
  r.ang = Math.atan2(ux, uz);
  r.lanes = Array.from({ length: n }, (_, i) => {
    const along = mid + (i - (n - 1) / 2) * pace, side = i % 2 ? 1 : -1;
    return { x: cx + ux * along - uz * side * 1.15, z: cz + uz * along + ux * side * 1.15, radius: 1.9, side, at: i * STEP + SHOE, k: 0, down: false };
  });
}
function walkFeet(s, t) {
  for (const l of s.rule.lanes) {
    l.k = clamp((t - l.at + SHOE) / SHOE, 0, 1);
    if (l.down || t < l.at) continue;
    l.down = true; s.rule._hit = new Set();
    emit(s, 'footstep', { x: l.x, z: l.z });
    strikeAll(s, (x, z, m) => Math.hypot(x - l.x, z - l.z) < l.radius + m * 0.5, 0.5, 1.6, 1, (e) => { e.anim = 'flat'; });
  }
}
// The sound of the bell: a ring that grows. Whoever dashes through it is not touched.
function rollToll(s, t) {
  const r = s.rule, a = s.layout.arenas[s.arena], p = s.player, was = r.radius;
  r.radius = (t / ACTIVE.toll) * (a.radius * 2 + 1);
  const over = (x, z) => { const d = Math.hypot(x - r.x, z - r.z); return d <= r.radius + 0.35 && d > was - 0.35; };
  const d = Math.hypot(p.x - r.x, p.z - r.z), near = d <= r.radius + 0.9 && d > was - 0.9; // a dash that only just meets it counts
  if (near && !r._hit.has(0) && (p.dashing || s.kit?.under)) { r._hit.add(0); emit(s, 'through', { x: p.x, z: p.z }); if (s.boss?.trick) s.boss.trick._through = (s.boss.trick._through ?? 0) + 1; }
  // From the tower it only bowls the animal over. From the guardian itself, up close, it hurts.
  if (!s.boss && over(p.x, p.z) && !r._hit.has(0)) { r._hit.add(0); shove(s, 10); emit(s, 'thrown', { x: p.x, z: p.z, uid: 0 }); }
  strikeAll(s, over, 0.16, 1.3, 1, (e) => { e._vy = 5; });
}
/** The bell itself rings wherever it stands. Returns seconds until it does, or 0 if one is rolling already. */
export function signalToll(s, x, z) {
  const r = s.rule;
  if (r.id !== 'toll' || r.active || r.warn) return 0;
  r.x = x; r.z = z;
  s._ruleTime = CYCLE.toll - ACTIVE.toll - WARN.toll;
  return WARN.toll;
}
export const crossing = (s, x, z, m = 0) => s.rule.id === 'flow' && Math.abs(-(x - s.rule.x) * s.rule.dz + (z - s.rule.z) * s.rule.dx) < s.rule.width / 2 + m;
const TREAD = 0.7, PATH = 110; // a step on the path, and how many are kept
function tread(s) {
  const T = s.rule.trail, p = s.player, l = T.at(-1);
  if (l && Math.hypot(l.x - p.x, l.z - p.z) < TREAD) return;
  T.push({ x: p.x, z: p.z }); if (T.length > PATH) T.shift();
}
export const inSpot = (s, x, z) => s.rule.id === 'spot' && s.rule.active && Math.hypot(x - s.rule.x, z - s.rule.z) < s.rule.radius + 0.4;

function layTrack(s, x, z, ang) {
  const r = s.rule, a = s.layout.arenas[s.arena], ux = Math.cos(ang), uz = Math.sin(ang), len = a.radius + 5;
  const mid = (a.x - x) * ux + (a.z - z) * uz, mx = x + ux * mid, mz = z + uz * mid;
  r.x = mx - ux * len; r.z = mz - uz * len; r.x2 = mx + ux * len; r.z2 = mz + uz * len; r.width = 3; r.u = 0;
}
// The Stationmaster turns the track, and sends the next train down it straight away. Returns seconds until it runs, or 0 if one is already coming.
export function signalTrain(s, x, z, ang) {
  const r = s.rule;
  if (r.id !== 'train' || r.active || r.warn) return 0;
  layTrack(s, x, z, ang); s.layout.arenas[s.arena].lay = { id: 'train', ang, off: 0 };
  s._ruleTime = CYCLE.train - ACTIVE.train - WARN.train;
  return WARN.train;
}

// Two or three keys that run across the arena. One of them is usually under the doll.
function chooseKeys(s) {
  const r = s.rule, a = s.layout.arenas[s.arena], ux = Math.cos(r._a), uz = Math.sin(r._a), most = Math.floor((a.radius - 2) / KEY);
  const under = clamp(Math.round(((s.player.x - a.x) * -uz + (s.player.z - a.z) * ux) / KEY), -most, most);
  const all = shuffle(s, Array.from({ length: most * 2 + 1 }, (_, i) => i - most)), n = irange(s, 2, 3);
  const keys = rand(s) < 0.75 ? [under, ...all.filter((k) => k !== under)].slice(0, n) : all.slice(0, n);
  r.lanes = keys.map((k) => {
    const o = k * KEY, len = Math.sqrt(a.radius * a.radius - o * o), x = a.x - uz * o, z = a.z + ux * o;
    return { x: x - ux * len, z: z - uz * len, x2: x + ux * len, z2: z + uz * len, width: KEY * 0.94 };
  });
}

// A rule that strikes hurts whatever is there: `share` of an enemy's health, one blow to the doll.
export function strikeAll(s, hits, share, daze, hearts, each) {
  const r = s.rule, p = s.player;
  for (const e of [...s.enemies]) {
    if (e.spawnT > 0 || e.hp <= 0 || r._hit?.has(e.uid) || !hits(e.x, e.z, e.radius * 0.6)) continue;
    r._hit?.add(e.uid);
    if (e._def.boss) {
      // Run over by his own train, or pressed flat by the page as it turns.
      if (e.type === 'master' || e.type === 'mantis' || (e.type === 'weathercock' && r.id === 'bolt') || (e.type === 'rootorgan' && r.id === 'sprout')) openUp(s, e); else hurt(s, e, e.maxHp * share * 0.05);
      continue;
    }
    e.stun = Math.max(e.stun, daze);
    each?.(e);
    hurt(s, e, e.maxHp * share * (e._def.heavy || e.elite ? 0.6 : 1));
  }
  if (hits(p.x, p.z, 0.1) && !r._hit?.has(0)) { r._hit?.add(0); hitDoll(s, hearts, p.x - (r.dx || 0.1), p.z - (r.dz || 0.1)); }
}

function landPage(s) {
  const r = s.rule;
  strikeAll(s, (x, z, m) => (x - r.x) * r.dx + (z - r.z) * r.dz > m * 0.5, 0.35, 1.8, 1, (e) => { e.anim = 'flat'; });
}
const strikeKeys = (s) => strikeAll(s, (x, z, m) => s.rule.lanes.some((l) => segDist(x, z, l.x, l.z, l.x2, l.z2) < l.width / 2 + m * 0.4), 0.3, 1.5, 1, (e) => { e._vy = 8; });
function runTrain(s) {
  const r = s.rule, len = Math.hypot(r.x2 - r.x, r.z2 - r.z), ux = (r.x2 - r.x) / len, uz = (r.z2 - r.z) / len, long = r.id === 'cars' ? CAR : TRAIN, front = r.u * (len + long);
  strikeAll(s, (x, z, m) => {
    const along = (x - r.x) * ux + (z - r.z) * uz, off = Math.abs((x - r.x) * uz - (z - r.z) * ux);
    return along < front + 0.6 && along > front - long && off < r.width / 2 + m;
  }, r.id === 'cars' ? 0.5 : 0.75, 1.6, harm(s, 'strike'), (e) => { knock(e, e.x - ux, e.z - uz, 9); e._vy = 5; });
}

export function updateRule(s, dt) {
  const r = s.rule;
  if (!r.id) return;
  if (!s.fighting && r._ride) { r._ride = null; s.player.y = 0; }
  if (!s.fighting && r.fly) { r.fly = null; s.player.y = 0; s.player.zipping = false; }
  if (!s.fighting) { r.active = r.id === 'ice'; r.warn = r.shaking = false; r.lanes = []; r.t = r.u = 0; return; }
  if (NEW[r.id]) { runNew(s, dt); return; }
  const cycle = CYCLE[r.id];
  s._ruleTime += dt;
  if (r.id === 'spot') {
    if (!r.active) { r.active = true; emit(s, 'rule', { id: r.id, x: r.x, z: r.z }); }
    r.t = (s._ruleTime / cycle) % 1;
    moveSpot(s);
    return;
  }
  if (r.id === 'pull') {
    if (!r.active) { r.active = true; emit(s, 'rule', { id: r.id, x: r.x, z: r.z }); }
    const a = s.layout.arenas[s.arena], w = (s._ruleTime / cycle) * TAU;
    r.t = (s._ruleTime / cycle) % 1;
    r.x = a.x + Math.cos(r._a + w) * 5.5; r.z = a.z + Math.sin(r._a + w) * 5.5;
    return;
  }
  if (r.id === 'whirl') {
    if (!r.active) { r.active = true; emit(s, 'rule', { id: r.id, x: r.x, z: r.z }); }
    r.t = (s._ruleTime / cycle) % 1;
    moveWhirl(s); runWhirl(s, dt);
    return;
  }
  if (r.id === 'caps' || r.id === 'ball' || r.id === 'glass') {
    if (!r.active) { r.active = true; if (!r.lanes.length && r.id === 'caps') aim(s); emit(s, 'rule', { id: r.id, x: r.x, z: r.z }); }
    if (r.id === 'caps') runCaps(s, dt); else if (r.id === 'ball') rollBall(s, dt); else { r.t = (s._ruleTime / cycle) % 1; turnGlass(s); }
    return;
  }
  if (r.id === 'breath') {
    // In for a while, a moment of nothing, and out again.
    if (!r.active) { r.active = true; emit(s, 'rule', { id: r.id, x: r.x, z: r.z }); }
    const was = r.u, w = (s._ruleTime / cycle) % 1, soft = (a, b) => clamp((w - a) / 0.07, 0, 1) * clamp((b - w) / 0.07, 0, 1);
    r.t = w; r.u = soft(0.16, 0.5) - soft(0.62, 0.92);
    if (was <= 0 && r.u > 0) emit(s, 'breathe', { way: 1 }); else if (was >= 0 && r.u < 0) emit(s, 'breathe', { way: -1 });
    return;
  }
  if (r.id === 'deep') {
    if (!r.active) { r.active = true; emit(s, 'rule', { id: r.id, x: r.x, z: r.z }); }
    tread(s);
    return;
  }
  if (s._ruleTime >= cycle) { s._ruleTime -= cycle; r.active = r.shaking = false; r.lanes = []; r.u = 0; aim(s); }
  const start = cycle - ACTIVE[r.id], on = s._ruleTime >= start;
  r.t = s._ruleTime / cycle;
  const warned = r.warn, began = on && !(r.id === 'ice' || r.id === 'flow' ? r.shaking : r.active);
  r.warn = !on && s._ruleTime >= start - (WARN[r.id] ?? 0.8);
  if (r.id === 'keys' && r.warn && !warned) chooseKeys(s);
  if (r.id === 'bolt' && r.warn && !warned) chooseBolts(s);
  if (r.id === 'feet' && r.warn && !warned) chooseFeet(s);
  if (r.id === 'drip' && r.warn && !warned) chooseDrips(s);
  if (began) emit(s, 'rule', { id: r.id, x: r.x, z: r.z });
  r.active = on;
  if (r.id === 'ice') { r.shaking = on; r.active = true; }
  if (r.id === 'flow') {
    r.shaking = on; r.active = true;
    const k = on ? Math.min(1, (s._ruleTime - start) / 0.7) * Math.min(1, (cycle - s._ruleTime) / 0.7) : 0;
    r.width = 2 * (STREAM + (SWOLLEN - STREAM) * k);
  }
  if (r.id === 'bolt' && began) { r._hit = new Set(); strikeAll(s, (x, z, m) => r.lanes.some((l) => Math.hypot(x - l.x, z - l.z) < l.radius + m * 0.4), 0.45, 1.6, harm(s, 'strike'), (e) => { e._vy = 6; }); }
  if (r.id === 'feet' && on) walkFeet(s, s._ruleTime - start);
  if (r.id === 'gaze') runGaze(s, dt, on, began);
  if (r.id === 'drip' && began) { r._hit = new Set([0]); strikeAll(s, (x, z, m) => r.lanes.some((l) => Math.hypot(x - l.x, z - l.z) < l.radius + m * 0.4), 0.22, 1, 0); emit(s, 'splat', { x: r.lanes[0].x, z: r.lanes[0].z }); }
  if (r.id === 'turn') { const k = on ? clamp((s._ruleTime - start) / 0.5, 0, 1) * clamp((cycle - s._ruleTime) / 0.5, 0, 1) : 0; r.u = k * r.way * 0.72; r.ang += r.u * dt; }
  if (r.id === 'toll') { if (began) { r._hit = new Set(); r.radius = 0; } if (on) rollToll(s, s._ruleTime - start); }
  if (r.id === 'page' && began) landPage(s);
  if (r.id === 'keys' && began) strikeKeys(s);
  if (r.id === 'train' || r.id === 'cars') {
    if (began) r._hit = new Set();
    r.u = on ? clamp((s._ruleTime - start) / ACTIVE[r.id], 0, 1) : 0;
    if (on) runTrain(s);
  }
  if (r.id === 'ink') r.radius = on ? 4.8 * Math.min(1, (s._ruleTime - start) / 1.2) * Math.min(1, (cycle - s._ruleTime) / 0.8) : 0;
}

export const frozen = (s) => (s.rule.id === 'beat' || s.rule.id === 'skip') && s.rule.active;
export const icy = (s) => s.rule.id === 'ice';
export const windScale = (s) => (s.rule.id === 'dark' && s.rule.active ? 1.3 : 1);

// Returns a shared object: read it before calling again.
const out = { x: 0, z: 0, slow: 1 };
export function field(s, x, z, doll = false) {
  out.x = out.z = 0; out.slow = 1;
  const r = s.rule;
  if (!r.active && !NEW[r.id]?.always) return out;
  if (NEW[r.id]) NEW[r.id].field?.(s, x, z, doll, out);
  else if (r.id === 'breath') { const dx = r.x - x, dz = r.z - z, d = Math.hypot(dx, dz); if (d > 1) { const v = r.u * 2.7 * Math.min(1, d / 4); out.x = (dx / d) * v; out.z = (dz / d) * v; } }
  else if (r.id === 'turn') { out.x = (z - r.z) * r.u; out.z = -(x - r.x) * r.u; }
  else if (r.id === 'drip') { if (inPool(s, x, z)) out.slow = doll ? 1.28 : 0.5; }
  else if (r.id === 'tide') { out.x = r.dx * 3; out.z = r.dz * 3; }
  else if (r.id === 'ice') { if (r.shaking) { out.x = r.dx * 3.4; out.z = r.dz * 3.4; } }
  else if (r.id === 'flow') { if (crossing(s, x, z)) { const v = r.shaking ? 4 : 2.5; out.x = r.dx * v; out.z = r.dz * v; } }
  else if (r.id === 'whirl') {
    const dx = r.x - x, dz = r.z - z, d = Math.hypot(dx, dz);
    if (d > 0.3 && d < 5) { const v = 2.6 * (1 - d / 5); out.x = ((dx - dz) / d) * v; out.z = ((dz + dx) / d) * v; }
  } else if (r.id === 'deep') { if (!r.trail.some((t) => Math.hypot(t.x - x, t.z - z) < 1.1)) out.slow = 0.66; }
  else if (r.id === 'pull') {
    const dx = r.x - x, dz = r.z - z, d = Math.hypot(dx, dz);
    if (d > 0.4) { out.x = (dx / d) * 1.3; out.z = (dz / d) * 1.3; }
  } else if (r.id === 'ink' && Math.hypot(r.x - x, r.z - z) < r.radius) out.slow = 0.6;
  return out;
}
