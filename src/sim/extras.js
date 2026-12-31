// The effects behind the newer charms: rings, seekers, pools, mines, sparks, things that fall. All of them are the hero's own, so nothing here can hurt it.
// state.extras is what the renderer reads: { uid, kind, x, y, z, r, t (0..1), look, col, ... }.
import { charm, clamp, dist, emit, pick, rand, uid } from './util.js';
import { addStagger, dropBeads, heal, hurt, knock } from './combat.js';
import { clampArena } from './layout.js';
import { might } from './kits/common.js';
import { answersOf } from './moreperks.js';

const TAU = Math.PI * 2, CAP = 70, BLOW = 19, TICK = 0.35;
const D = (s) => BLOW * might(s, '-');
const foes = (s) => s.enemies.filter((e) => e.spawnT <= 0 && e.hp > 0);
const near = (s, at, r) => foes(s).filter((e) => dist(e, at) < r + e.radius);
function add(s, kind, x, z, more) { if (s.extras.length >= CAP) return null; const o = { uid: uid(s), kind, x, y: 0, z, r: 1, t: 0, look: '', col: 0xffffff, ...more }; s.extras.push(o); return o; }
const stun = (e, t) => { if (!e._def.boss) e.stun = Math.max(e.stun, t * (e._def.heavy ? 0.6 : 1)); };

function ring(s, at, r, damage, col, { stun: daze = 0, push = 4 } = {}) {
  emit(s, 'xWave', { x: at.x, z: at.z, radius: r, col });
  for (const e of near(s, at, r)) { if (daze) stun(e, daze); if (push && !e._pull) knock(e, at.x, at.z, push); hurt(s, e, damage); if (e._def.boss && e.hp > 0) addStagger(s, e, 0.015); if (!s.enemies.length) return; }
}

const tools = (s) => ({
  wave: (at, r, m, col, o = {}) => add(s, 'wave', at.x, at.z, { r, col, _d: m * D(s), _in: o.delay ?? 0.02, _o: o }),
  seek(at, n, m, look, col) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rand(s) * 0.9; add(s, 'seek', at.x, at.z, { y: 0.9, look, col, vx: Math.sin(a) * 9, vz: Math.cos(a) * 9, _d: m * D(s), _n: i, _life: 2.4 }); } },
  patch(at, r, life, m, look, col, slow = false) { const old = s.extras.filter((o) => o.kind === 'patch'); if (old.length > 7) old[0].t = Math.max(old[0].t, 0.9); const o = add(s, 'patch', at.x, at.z, { r, look, col, _life: life, _d: m * D(s), _slow: slow, _w: 0.1 }); if (o) emit(s, 'xPatch', { x: o.x, z: o.z, radius: r, look, col }); },
  mines(at, n, m, look, col) { const old = s.extras.filter((o) => o.kind === 'mine'); for (const o of old.slice(0, Math.max(0, old.length + n - 12))) s.extras.splice(s.extras.indexOf(o), 1); for (let i = 0; i < n; i++) { const a = rand(s) * TAU + (i / n) * TAU, d = n > 1 ? 1.1 + rand(s) * 1.4 : 0.5, o = add(s, 'mine', at.x + Math.sin(a) * d, at.z + Math.cos(a) * d, { look, col, r: 0.45, facing: a, _x: at.x, _z: at.z, _age: 0, _d: m * D(s) }); if (o) clampArena(s, o, 0.8); } },
  chain(at, n, m, col, not = []) { const pts = [{ x: at.x, z: at.z }], met = new Set([at.uid, ...not]); let from = at; for (let i = 0; i < n; i++) { const e = foes(s).filter((q) => !met.has(q.uid) && dist(q, from) < 6.5).sort((a, b) => dist(a, from) - dist(b, from))[0]; if (!e) break; met.add(e.uid); pts.push({ x: e.x, z: e.z }); from = { x: e.x, z: e.z }; hurt(s, e, m * D(s)); if (!s.enemies.length) break; } if (pts.length > 1) emit(s, 'xZap', { x: at.x, z: at.z, pts, col, count: pts.length - 1 }); },
  rain(n, m, col) { const list = foes(s); if (!list.length) return; for (let i = 0; i < n; i++) { const e = i < list.length ? list[(i * 7 + Math.floor(rand(s) * 3)) % list.length] : pick(s, list), a = rand(s) * TAU, d = i < list.length ? 0.2 : 1.1; const o = add(s, 'drop', e.x + e.vx * 0.3 + Math.sin(a) * d, e.z + e.vz * 0.3 + Math.cos(a) * d, { r: 1.5, col, y: 9, _in: 0.5 + i * 0.07, _d: m * D(s) }); if (o) clampArena(s, o, 0.4); } },
  orbit(n, life, m, col) { const have = s.extras.filter((o) => o.kind === 'orb'); for (const o of have) o._age = Math.min(o._age, o._life * 0.4); for (let i = have.length; i < Math.min(8, have.length + n); i++) add(s, 'orb', s.player.x, s.player.z, { y: 0.9, col, r: 0.42, _age: 0, _life: life, _d: m * D(s), _met: {} }); },
  suck: (at, r, life, col) => { add(s, 'suck', at.x, at.z, { r, col, _life: life }); emit(s, 'xSuck', { x: at.x, z: at.z, radius: r, col }); },
  freeze(at, r, t, col) { const list = near(s, at, r).filter((e) => !e._def.boss); for (const e of list) stun(e, t); if (list.length) emit(s, 'xFreeze', { x: at.x, z: at.z, radius: r, col, count: list.length }); },
  mark(at, r, t, m, col) { const list = near(s, at, r); for (const e of list) if (!(e.marked > 0) || e._mark <= m) { e.marked = Math.max(e.marked || 0, t); e._mark = m; } if (list.length) emit(s, 'xMark', { x: at.x, z: at.z, radius: r, col, count: list.length }); },
  haste: (v, t) => { s._haste = { v: Math.max(v, s._haste?.t > 0 ? s._haste.v : 0), t: Math.max(t, s._haste?.t ?? 0) }; },
  shield: (t) => { s.player.invuln = Math.max(s.player.invuln, t); emit(s, 'xShield', { x: s.player.x, z: s.player.z, time: t }); },
  dash: (t) => { const p = s.player; if (p.dashCharges < p.dashChargesMax) p.dashCd = Math.max(0.01, p.dashCd - t); },
  heal: (n) => { const p = s.player; if (p.hp < p.maxHp) { heal(s, n); emit(s, 'pickup', { kind: 'heart', x: p.x, z: p.z }); return true; } return false; },
});

export function clearExtras(s) { s.extras.length = 0; s._owed = null; s._haste = null; }

/** After the hero has acted: what its charms answer, and then everything already on its way. */
export function updateExtras(s, dt) {
  s._age = s.fighting ? (s._age || 0) + dt : 0;
  if (s._haste && (s._haste.t -= dt) <= 0) s._haste = null;
  if (!s.fighting) { if (s.extras.length || s._owed) clearExtras(s); if (charm(s, 'purse')) for (const e of s.events.slice(s._from)) if (e.type === 'arenaClear') dropBeads(s, s.player, 2 * charm(s, 'purse')); return; }
  const X = tools(s), p = s.player, said = s.events.slice(s._from), can = (s._xcd ??= {});
  if (s.charms.length) {
    for (const q of answersOf[s.kitId] ?? []) {
      const L = charm(s, q.id); if (!L) continue;
      for (const e of said) if (q.on.has(e.type) && e.x !== undefined && (!q.if || q.if(e, L)) && s.time >= (can[q.id] ?? 0)) { can[q.id] = s.time + q.every; q.go(X, e, L); if (!s.fighting || !s.enemies.length) return; }
    }
    for (const e of said) {
      if (e.type === 'pickup' && charm(s, 'fullpockets') && s.time >= (can.fullpockets ?? 0)) { can.fullpockets = s.time + 0.3; X.seek(p, 3, 0.4, 'coin', 0xffd060); }
      if (e.type === 'dashEnd' && charm(s, 'hardlanding')) { const L = charm(s, 'hardlanding'); X.wave(p, 2.1 + 0.2 * L, 0.3 + 0.2 * L, 0xffe0b0, { stun: 0.2 }); }
      if (e.type === 'kill' && s._owed && ++s._owed.n >= 4) { s._owed = null; X.heal(1); }
    }
    const L = charm(s, 'bounceback'); // a hit is announced after this has run, so it is read from the last step
    if (s._struck) { s._struck = false; if (L) X.wave(p, 2.8, 0.4 * L, 0xffd8e8, { stun: 0.5, push: 12 }); if (charm(s, 'unbreakable') && s._saved) { s._saved = false; X.wave(p, 5, 1.5, 0xffe8a8, { stun: 1, push: 16 }); } if (charm(s, 'comeback')) s._owed = { t: 6, n: 0 }; }
    if (s._owed && (s._owed.t -= dt) <= 0) s._owed = null;
    if (charm(s, 'chainreaction')) for (const e of foes(s)) if (!e._def.boss && !e.elite && e.hp < e.maxHp / 6) hurt(s, e, e.hp + 1);
    if (p.dashing && charm(s, 'stampede')) { s._ran ??= new Set(); for (const e of near(s, p, 0.9)) if (!s._ran.has(e.uid)) { s._ran.add(e.uid); knock(e, p.x, p.z, 7); hurt(s, e, 0.9 * D(s)); } } else if (s._ran?.size) s._ran.clear();
  }
  const orbs = s.extras.filter((o) => o.kind === 'orb');
  for (const o of [...s.extras]) {
    const gone = () => { const i = s.extras.indexOf(o); if (i >= 0) s.extras.splice(i, 1); };
    if (o.kind === 'wave') { if ((o._in -= dt) <= 0) { gone(); ring(s, o, o.r, o._d, o.col, o._o); } }
    else if (o.kind === 'seek') {
      const list = foes(s).sort((a, b) => dist(a, o) - dist(b, o)), e = list[o._n % Math.min(3, list.length || 1)]; o.t += dt / o._life;
      if (e) { const d = dist(e, o) || 1, g = Math.min(1, dt * (3 + o.t * 9)); o.vx += ((e.x - o.x) / d * 15 - o.vx) * g; o.vz += ((e.z - o.z) / d * 15 - o.vz) * g; }
      o.x += o.vx * dt; o.z += o.vz * dt; o.y = 0.9 + Math.sin(o.t * 9) * 0.2; o.facing = Math.atan2(o.vx, o.vz); const hit = list.find((q) => dist(q, o) < q.radius + 0.35 && o.t > 0.04);
      if (hit) { gone(); emit(s, 'xHit', { x: o.x, z: o.z, col: o.col }); hurt(s, hit, o._d); } else if (o.t >= 1) gone();
    } else if (o.kind === 'patch') {
      o.t = Math.min(1, o.t + dt / o._life); if (o.t >= 1) { gone(); continue; }
      const tick = (o._w -= dt) <= 0; if (tick) o._w = TICK;
      for (const e of near(s, o, o.r * 0.95)) { if (o._slow && !e._def.boss) e._stuck = Math.max(e._stuck || 0, 0.12); if (tick) hurt(s, e, o._d); if (!s.enemies.length) break; }
    } else if (o.kind === 'mine') {
      o._age += dt; o.t = clamp(o._age / 16, 0, 1); o.y = o._age < 0.4 ? Math.sin((o._age / 0.4) * Math.PI) * 1.1 : 0; o.armed = o._age > 0.4;
      if (o.armed && foes(s).some((e) => dist(e, o) < e.radius + 0.7)) { gone(); ring(s, o, 1.9, o._d, o.col, { push: 5, stun: 0.3 }); } else if (o.t >= 1) gone();
    } else if (o.kind === 'drop') { o.t = Math.min(1, o.t + dt / o._in); o.y = 9 * (1 - o.t * o.t); if (o.t >= 1) { gone(); ring(s, o, o.r, o._d, o.col, { push: 2 }); } }
    else if (o.kind === 'orb') {
      o._age += dt; o.t = Math.min(1, o._age / o._life); if (o.t >= 1) { gone(); continue; }
      const i = orbs.indexOf(o), a = s.time * 3.4 + (i / orbs.length) * TAU; o.x = p.x + Math.sin(a) * 2.3; o.z = p.z + Math.cos(a) * 2.3; o.facing = a + Math.PI / 2;
      for (const e of near(s, o, o.r)) if (s.time > (o._met[e.uid] ?? 0)) { o._met[e.uid] = s.time + 0.5; emit(s, 'xHit', { x: o.x, z: o.z, col: o.col }); hurt(s, e, o._d); if (!s.enemies.length) break; }
    } else if (o.kind === 'suck') { o.t = Math.min(1, o.t + dt / o._life); for (const e of near(s, o, o.r)) if (!e._def.boss && !e._pull) { const d = dist(e, o); if (d > 0.7) { const v = Math.min(d - 0.6, (e._def.heavy ? 5 : 11) * dt); e.x += ((o.x - e.x) / d) * v; e.z += ((o.z - e.z) / d) * v; } } if (o.t >= 1) gone(); }
    if (!s.enemies.length) return;
  }
}
