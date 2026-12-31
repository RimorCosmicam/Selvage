// Keepsakes: small belongings that follow the doll and fight by themselves.
import { CAPS, DEPTH, depth, DOLLS, might, KEEPSAKES } from './defs.js';
import { TAU, angleDiff, charm, clamp, dist, emit, rand, shuffle, turn, uid } from './util.js';
import { hurt, knock } from './combat.js';
import { clampArena } from './layout.js';
import { stitch } from './doll.js';
import belongings from './belongings.js';
import petthings from './petthings.js';
import mindthings from './mindthings.js';
import shiftthings from './shiftthings.js';
import tidethings from './tidethings.js';

export const MAX_KEEPSAKES = 2, MAX_LEVEL = 5;
export const levelOf = (s, id) => s.keepsakes.find((k) => k.id === id)?.level ?? 0;

// ---- getting them
function describe(s, id) {
  const { name, icon, levels } = KEEPSAKES[id], level = levelOf(s, id) + 1;
  return { keepsake: true, id, name, desc: levels[level - 1], icon, level, isNew: level === 1, family: null, cost: null, rare: false, fusion: false, from: null, fusesWith: [] };
}
export const dealKeepsakes = (s) => shuffle(s, DOLLS[s.dollId].subs.filter((id) => !levelOf(s, id))).slice(0, 3).map((id) => describe(s, id));
// One keepsake to raise, the less grown of the two more often; null when there is none.
export function dealRaise(s) {
  const list = s.keepsakes.filter((k) => k.level < MAX_LEVEL).sort((a, b) => a.level - b.level);
  return list.length ? describe(s, list[list.length > 1 && rand(s) < 0.35 ? 1 : 0].id) : null;
}
export function giveKeepsake(s, id) {
  const have = s.keepsakes.find((k) => k.id === id);
  if (have) have.level = Math.min(MAX_LEVEL, have.level + 1);
  else {
    if (s.keepsakes.length >= MAX_KEEPSAKES) return;
    s.keepsakes.push({ id, level: 1 });
    s.stats.byKeepsake[id] = 0;
    s._keep[id] = { t: 1, n: 0, a: 0, wide: 0, r: 2.7, x: s.player.x, z: s.player.z };
  }
  emit(s, 'keepsake', { id, level: levelOf(s, id) });
}

// ---- harm
// They grow with the chapters just as the needle does.
const power = (s) => might(s);
const foes = (s) => s.enemies.filter((e) => e.spawnT <= 0 && e.hp > 0 && !e.puppet);
const MIGHT = 1.15; // they help: how the hero is played decides a fight
function strike(s, id, kind, e, damage, push = 1.2) {
  if (e.hp <= 0) return;
  if (push) knock(e, s.player.x, s.player.z, push);
  const all = damage * MIGHT * power(s) * (1 + 0.25 * charm(s, 'spareparts'));
  s.stats.byKeepsake[id] += hurt(s, e, all);
  emit(s, 'helperHit', { kind, x: e.x, z: e.z });
  if (charm(s, 'clockwork')) { const o = s.enemies.filter((q) => q !== e && q.hp > 0 && q.spawnT <= 0 && dist(q, e) < 5).sort((a, b) => dist(a, e) - dist(b, e))[0]; if (o) { emit(s, 'xZap', { x: e.x, z: e.z, pts: [{ x: e.x, z: e.z }, { x: o.x, z: o.z }], col: 0xffd890, count: 1, soft: true }); s.stats.byKeepsake[id] += hurt(s, o, all * 0.5); } }
}
// Has this enemy been left alone by `key` for `gap` seconds?
function ready(s, e, key, gap) {
  const last = (e._helped ??= {});
  if (s.time < (last[key] ?? 0)) return false;
  last[key] = s.time + gap;
  return true;
}
const open = (e) => e.stitched || e.stun > 0;
const daze = (e, t) => { if (!e._def.heavy) e.stun = Math.max(e.stun, t); };

function helper(s, kind, x, z, extra) {
  if (s.helpers.length >= CAPS.helpers) return null;
  const h = { uid: uid(s), kind, x, y: 0.9, z, facing: 0, radius: 0.5, t: 0, state: '', ...extra };
  s.helpers.push(h);
  return h;
}
const remove = (s, h) => { const i = s.helpers.indexOf(h); if (i >= 0) s.helpers.splice(i, 1); };
// Keep n companions of a kind.
function companions(s, kind, n, extra) {
  const list = s.helpers.filter((h) => h.kind === kind);
  while (list.length < n) { const h = helper(s, kind, s.player.x, s.player.z, extra); if (!h) break; list.push(h); }
  return list;
}
// Everything that was thrown, launched or lit is gone when a fight starts or ends.
export function clearHelpers(s) { s.helpers = s.helpers.filter((h) => STAYS.has(h.kind)); for (const h of s.helpers) h._leap = 0; }
const STAYS = new Set(['propeller', 'blowfish', 'octopus', 'spinner', 'gull', 'megaphone', 'urchinball', 'shrimp', 'paperboat', 'inkcloud', 'scissors', 'bird', 'moth', 'cannon', 'top', 'mirror', 'skate', 'cub', 'fish', 'sun', 'kitten', 'perch', 'cricket', 'lampspot', 'fireember', 'smoke', 'bead', 'koi', 'drone', 'moonbeam', 'whisper', 'satellite', 'rover', 'minirolla', 'amberlamp', 'whisk', 'ginger', 'duster', 'spraybottle', 'robovac', 'airtree', 'headlight', 'switchlamp', 'answerphone']);

// ---- what each one does
const DO = {
  scissors(s, k, L, dt, slams) {
    const p = s.player, n = [2, 3, 3, 4, 5][L - 1];
    if (L >= 5 && slams.length) k.wide = 2;
    k.wide = Math.max(0, k.wide - dt);
    k.r += ((L >= 3 ? 3.4 : 2.7) + (k.wide > 0 ? 1.5 : 0) - k.r) * Math.min(1, dt * 8);
    k.a = (k.a + (L >= 3 ? 4.4 : 3.5) * dt) % TAU;
    companions(s, 'scissors', n).forEach((h, i) => {
      const a = k.a + (i / n) * TAU;
      h.x = p.x + Math.sin(a) * k.r; h.z = p.z + Math.cos(a) * k.r;
      h.facing = a + Math.PI / 2; h.radius = 0.85; h.t = Math.max(0, h.t - dt * 4); h.state = k.wide > 0 ? 'wide' : 'circle';
      if (!s.fighting) return;
      for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `s${i}`, 0.5)) { h.t = 1; strike(s, 'scissors', 'scissors', e, 6.5); }
    });
  },

  bird(s, k, L, dt) {
    const p = s.player, speed = L >= 2 ? 17 : 12;
    companions(s, 'bird', [2, 2, 3, 3, 4][L - 1], { _wait: 0, _last: 0, _to: 0 }).forEach((h, i) => {
      h.t = Math.max(0, h.t - dt * 4); h.radius = 0.55;
      if (dist(h, p) > 25) { h.x = p.x; h.z = p.z; }
      h._wait -= dt;
      const list = s.fighting ? foes(s).filter((e) => dist(e, p) < 13) : [];
      let e = list.find((q) => q.uid === h._to);
      if (!e) h._to = 0;
      if (!e && h._wait <= 0 && list.length) {
        // The nearest, but not the same one twice while there are others, nor one another bird is after.
        const cost = (q) => dist(q, h) + (q.uid === h._last ? 30 : 0) + (s.helpers.some((o) => o !== h && o.kind === 'bird' && o._to === q.uid) ? 15 : 0);
        e = list.sort((a, b) => cost(a) - cost(b))[0];
        h._to = e.uid;
      }
      const a = s.time * 1.6 + i * 2.1, to = e ?? { x: p.x + Math.sin(a) * 1.5, z: p.z + Math.cos(a) * 1.5 };
      const dx = to.x - h.x, dz = to.z - h.z, d = Math.hypot(dx, dz), go = Math.min(d, (e ? speed : Math.min(speed, d * 4)) * dt);
      if (d > 0.01) { h.x += (dx / d) * go; h.z += (dz / d) * go; h.facing = turn(h.facing, Math.atan2(dx, dz), 14 * dt); }
      h.y += ((e ? 0.9 + e.y * 0.6 : 1.7) - h.y) * Math.min(1, dt * 6);
      h.state = h.t > 0 ? 'peck' : e ? 'fly' : 'home';
      if (!e || d > e.radius + 0.4) return;
      h.t = 1; h._last = e.uid; h._to = 0; h._wait = L >= 2 ? 0.4 : 0.55;
      strike(s, 'bird', 'bird', e, L >= 5 && ++k.n % 4 === 0 ? 13 : 4.4);
      if (e.hp <= 0) return;
      if (L >= 4) daze(e, 0.5);
      
    });
  },

  tin(s, k, L, dt) {
    if (s.fighting) k.t -= dt;
    if (k.t <= 0) {
      const list = foes(s).filter((e) => dist(e, s.player) < 12), wide = L >= 2 ? 2.6 : 2.1;
      if (!list.length) k.t = 0.3;
      else {
        k.t = L >= 4 ? 2 : 2.8;
        const crowd = (e) => list.filter((q) => dist(q, e) < wide + q.radius).length + (e._def.boss ? 1.5 : 0) ;
        const best = list.map((e) => [crowd(e), e]).sort((a, b) => b[0] - a[0]);
        for (let i = 0; i < [2, 2, 3, 3, 4][L - 1]; i++) {
          const e = best[i % best.length][1], a = rand(s) * TAU, off = i < best.length ? 0 : 1.2;
          helper(s, 'pins', s.player.x, s.player.z, { state: 'fly', radius: wide, _x: s.player.x, _z: s.player.z, _in: 0.65 + i * 0.14,
            _tx: e.x + clamp(e.vx, -5, 5) * 0.4 + Math.sin(a) * off, _tz: e.z + clamp(e.vz, -5, 5) * 0.4 + Math.cos(a) * off });
        }
      }
    }
    for (const h of s.helpers.filter((q) => q.kind === 'pins')) {
      h.t = Math.min(1, h.t + dt / h._in);
      h.x = h._x + (h._tx - h._x) * h.t; h.z = h._z + (h._tz - h._z) * h.t; h.y = 0.9 * (1 - h.t) + Math.sin(h.t * Math.PI) * 3.2;
      h.facing = Math.atan2(h._tx - h._x, h._tz - h._z);
      if (h.t < 1) continue;
      remove(s, h);
      emit(s, 'pinBurst', { x: h.x, z: h.z, radius: h.radius });
      for (const e of foes(s)) if (dist(e, h) < h.radius + e.radius) strike(s, 'tin', 'pins', e, 8.5 * (L >= 5 && open(e) ? 1.5 : 1));
    }
  },

  bell(s, k, L, dt, slams) {
    if (!s.fighting) return;
    const ring = (x, z, r, damage) => {
      emit(s, 'ring', { x, z, radius: r });
      for (const e of foes(s)) if (Math.hypot(e.x - x, e.z - z) < r + e.radius) {
        knock(e, x, z, 8);
        if (L >= 4) daze(e, 0.5);
        strike(s, 'bell', 'bell', e, damage);
      }
    };
    if (L >= 5) for (const q of slams) ring(q.x, q.z, 3.5, 6);
    k.t -= dt;
    if (k.t > 0) return;
    k.t += L >= 3 ? 1.6 : 2.2;
    ring(s.player.x, s.player.z, L >= 4 ? 6.2 : L >= 2 ? 5.2 : 4.2, 12);
  },

  stub(s, k, L, dt, slams) {
    const p = s.player, life = L >= 2 ? 4.5 : 3, radius = L >= 3 ? 1.25 : 0.9;
    const light = (x, z) => {
      const lit = s.helpers.filter((h) => h.kind === 'flame');
      if (lit.length >= 34) remove(s, lit[0]);
      helper(s, 'flame', x, z, { y: 0, radius, state: 'burn', facing: rand(s) * TAU, _life: life });
    };
    if (s.fighting) {
      if (Math.hypot(p.x - k.x, p.z - k.z) > (L >= 4 ? 0.9 : 1.6)) { light(p.x, p.z); k.x = p.x; k.z = p.z; }
      if (L >= 5) for (const q of slams) for (let i = 0; i < 6; i++) light(q.x + Math.sin((i / 6) * TAU) * 1.7, q.z + Math.cos((i / 6) * TAU) * 1.7);
    }
    const flames = s.helpers.filter((h) => h.kind === 'flame');
    for (const h of flames) { h.t = Math.min(1, h.t + dt / h._life); if (h.t >= 1) remove(s, h); }
    // Several flames underfoot burn no faster than one.
    for (const e of foes(s)) if (flames.some((h) => h.t < 1 && dist(h, e) < h.radius + e.radius) && ready(s, e, 'f', 0.4)) strike(s, 'stub', 'flame', e, L >= 4 ? 3.8 : 2.7);
  },

  boats(s, k, L, dt) {
    const p = s.player;
    if (s.fighting) k.t -= dt;
    if (k.t <= 0) {
      if (!foes(s).length) k.t = 0.3;
      else {
        k.t = 2.4;
        const n = [3, 4, 4, 5, 6][L - 1];
        for (let i = 0; i < n; i++) helper(s, 'boat', p.x, p.z, { y: 0.2, radius: 0.6, state: 'sail', facing: p.facing + ((i + 0.5) / n) * TAU, _to: 0 });
      }
    }
    const boats = s.helpers.filter((h) => h.kind === 'boat');
    for (const h of boats) {
      const list = foes(s);
      let e = list.find((q) => q.uid === h._to);
      if (!e && list.length) {
        // Those further off first, and spread out.
        const cost = (q) => (dist(q, p) < 4.5 ? 8 : 0) + dist(q, h) * 0.4 + boats.filter((o) => o._to === q.uid).length * 5 - (L >= 5 && open(q) ? 6 : 0);
        e = [...list].sort((a, b) => cost(a) - cost(b))[0];
        h._to = e.uid;
      }
      h.t = Math.min(1, h.t + dt / 4.5);
      if (e) { const a = Math.atan2(e.x - h.x, e.z - h.z); h.facing = turn(h.facing, a, (Math.abs(angleDiff(a, h.facing)) > 1 ? 5 : 8) * Math.min(1, h.t * 9) * dt); }
      const v = L >= 3 ? 11 : 8;
      h.x += Math.sin(h.facing) * v * dt; h.z += Math.cos(h.facing) * v * dt;
      const hit = list.find((q) => dist(q, h) < q.radius + h.radius);
      if (hit) {
        remove(s, h);
        const damage = 6 * (L >= 5 && open(hit) ? 1.5 : 1);
        strike(s, 'boats', 'boat', hit, damage);
        if (L >= 3) for (const q of foes(s)) if (q !== hit && dist(q, h) < 1.6 + q.radius) strike(s, 'boats', 'boat', q, damage * 0.5);
      } else if (h.t >= 1) remove(s, h);
    }
  },

  spool(s, k, L, dt) {
    const p = s.player, wide = L >= 2 ? 0.95 : 0.7;
    every(s, k, L >= 4 ? 2.2 : 3, dt, () => {
      const list = foes(s);
      for (let i = 0; i < [1, 1, 2, 2, 3][L - 1]; i++) {
        // Down the longest row it can find.
        const row = (e) => { const a = Math.atan2(e.x - p.x, e.z - p.z); return list.filter((q) => Math.abs(Math.sin(angleDiff(Math.atan2(q.x - p.x, q.z - p.z), a))) * dist(q, p) < q.radius + wide).length; };
        const e = list.sort((a, b) => row(b) - row(a))[i % list.length], a = Math.atan2(e.x - p.x, e.z - p.z) + (i >= list.length ? 0.5 : 0);
        helper(s, 'spool', p.x, p.z, { y: wide, radius: wide, facing: a, state: 'out', _out: a });
      }
    });
    for (const h of of(s, 'spool')) {
      h.t = Math.min(1, h.t + dt / 2);
      if (h.state === 'out' && (h.t > 0.5 || !inArena(s, h, 0.6))) { h.state = 'back'; h.t = Math.max(h.t, 0.5); }
      if (h.state === 'back') h.facing = Math.atan2(p.x - h.x, p.z - h.z);
      h.x += Math.sin(h.facing) * 14 * dt; h.z += Math.cos(h.facing) * 14 * dt; clampArena(s, h, 0.3);
      for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `o${h.uid}${h.state}`, 5)) {
        if (L >= 4 && !e._def.heavy) { const n = foes(s).filter((q) => q !== e).sort((a, b) => dist(a, e) - dist(b, e))[0]; if (n) knock(e, 2 * e.x - n.x, 2 * e.z - n.z, 7); }
        strike(s, 'spool', 'spool', e, 9);
        if (L >= 5 && h.state === 'back' && e.hp > 0 && !e._def.boss && s.kitId === 'sew') stitch(s, e);
      }
      if (h.state === 'back' && (dist(h, p) < 1 || h.t >= 1)) remove(s, h);
    }
  },

  pinwheel(s, k, L, dt) {
    const life = L >= 4 ? 4.5 : 3, r = L >= 2 ? 3.9 : 3;
    every(s, k, 5, dt, () => crowds(s, L >= 5 ? 2 : 1, r).forEach((at) => helper(s, 'pinwheel', at.x, at.z, { y: 0, radius: r, state: 'spin' })));
    for (const h of of(s, 'pinwheel')) {
      h.t = Math.min(1, h.t + dt / life); h.facing += 9 * dt;
      if (h.t >= 1) { remove(s, h); continue; }
      for (const e of foes(s)) {
        const d = dist(e, h);
        if (d > r + e.radius) continue;
        if (!e._def.boss && !e._def.heavy && !e._pull && d > 0.7) { const go = Math.min(d - 0.6, 3.4 * dt); e.x += ((h.x - e.x) / d) * go; e.z += ((h.z - e.z) / d) * go; }
        if (d < 1.7 + e.radius && ready(s, e, 'w', 0.4)) strike(s, 'pinwheel', 'pinwheel', e, L >= 3 ? 5 : 3.6, 0);
      }
    }
  },

  spider(s, k, L, dt) {
    const life = L >= 4 ? 5 : 3.5, r = L >= 2 ? 2.7 : 2.1;
    every(s, k, 3.5, dt, () => crowds(s, [1, 1, 2, 2, 3][L - 1], r).forEach((at) => {
      helper(s, 'web', at.x, at.z, { y: 0, radius: r, state: 'spun' });
      if (L >= 5) for (const e of foes(s)) if (dist(e, at) < r + e.radius) daze(e, 1);
    }));
    puddles(s, 'web', 'spider', life, 4.6, dt);
  },

  honey(s, k, L, dt, slams) {
    const life = L >= 3 ? 6 : 4, r = L >= 2 ? 2.6 : 2, pour = (x, z) => helper(s, 'honey', x, z, { y: 0, radius: r, state: 'pour', facing: rand(s) * TAU });
    every(s, k, 3, dt, () => pour(s.player.x, s.player.z));
    if (L >= 5) for (const q of slams) pour(q.x, q.z);
    puddles(s, 'honey', 'honey', life, L >= 4 ? 6.4 : 4, dt);
  },

  mice(s, k, L, dt) {
    const p = s.player, r = L >= 3 ? 2.3 : 1.75;
    every(s, k, 3, dt, () => { const n = [2, 3, 3, 4, 5][L - 1]; for (let i = 0; i < n; i++) helper(s, 'mouse', p.x, p.z, { y: 0, radius: 0.35, state: 'run', facing: p.facing + ((i + 0.5) / n) * TAU, _to: 0 }); });
    const mice = of(s, 'mouse');
    for (const h of mice) {
      const list = foes(s);
      let e = list.find((q) => q.uid === h._to);
      if (!e && list.length) { const cost = (q) => dist(q, h) + mice.filter((o) => o._to === q.uid).length * 4; e = [...list].sort((a, b) => cost(a) - cost(b))[0]; h._to = e.uid; }
      h.t = Math.min(1, h.t + dt / 4);
      if (e) h.facing = turn(h.facing, Math.atan2(e.x - h.x, e.z - h.z) + Math.sin(s.time * 9 + h.uid) * 0.35, 9 * dt);
      h.x += Math.sin(h.facing) * 9.5 * dt; h.z += Math.cos(h.facing) * 9.5 * dt; clampArena(s, h, 0.3);
      if (!(h.t >= 1 || list.some((q) => dist(q, h) < q.radius + 0.45))) continue;
      remove(s, h);
      splash(s, 'mice', 'mouse', h, r, 8.5, L >= 5 ? 0.5 : 0);
    }
  },

  darts(s, k, L, dt) {
    const p = s.player, dashed = L >= 5 && s.events.slice(s._from).some((e) => e.type === 'dash');
    const fan = () => { const n = [3, 4, 4, 6, 6][L - 1], a = Math.atan2(p.aimX, p.aimZ); for (let i = 0; i < n; i++) helper(s, 'dart', p.x, p.z, { radius: 0.4, state: 'fly', facing: a + (i - (n - 1) / 2) * 0.2 }); };
    if (every(s, k, 1.8, dt, fan) === false && dashed && s.fighting) fan();
    for (const h of of(s, 'dart')) {
      h.t = Math.min(1, h.t + dt / (L >= 3 ? 0.85 : 0.62));
      h.x += Math.sin(h.facing) * 17 * dt; h.z += Math.cos(h.facing) * 17 * dt;
      for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `d${h.uid}`, 3)) strike(s, 'darts', 'dart', e, L >= 3 ? 6.8 : 5.2);
      if (h.t >= 1 || !inArena(s, h, -0.5)) remove(s, h);
    }
  },

  stars(s, k, L, dt) {
    const r = L >= 3 ? 2 : 1.5;
    every(s, k, 2.2, dt, () => {
      const list = shuffle(s, foes(s)), n = [2, 3, 3, 4, 6][L - 1];
      if (L >= 5) list.sort((a, b) => b.maxHp - a.maxHp);
      for (let i = 0; i < n; i++) { const e = list[L >= 5 ? Math.floor(i / 2) % list.length : i % list.length]; helper(s, 'star', e.x + e.vx * 0.3, e.z + e.vz * 0.3, { y: 9, radius: r, state: 'fall', _in: 0.55 + i * 0.12, _e: e.uid }); }
    });
    for (const h of of(s, 'star')) {
      h.t = Math.min(1, h.t + dt / h._in); h.y = 9 * (1 - h.t * h.t);
      const e = h.t < 0.75 && s.enemies.find((q) => q.uid === h._e);
      if (e) { h.x += (e.x - h.x) * Math.min(1, dt * 9); h.z += (e.z - h.z) * Math.min(1, dt * 9); }
      if (h.t < 1) continue;
      remove(s, h); splash(s, 'stars', 'star', h, r, 9);
    }
  },

  moths(s, k, L, dt) {
    const home = s.kit?.lamp ?? s.player, wide = L >= 3 ? 4.6 : 3.4, n = [3, 4, 4, 6, 8][L - 1];
    k.a = (k.a + 2.6 * dt) % TAU;
    companions(s, 'moth', n, { _wait: 0 }).forEach((h, i) => {
      const a = k.a * (i % 2 ? -1 : 1) + (i / n) * TAU, r = 1.4 + (wide - 1.4) * (0.5 + 0.5 * Math.sin(s.time * 1.7 + i * 2.1));
      let to = { x: home.x + Math.sin(a) * r, z: home.z + Math.cos(a) * r };
      h._wait -= dt; h.t = Math.max(0, h.t - dt * 4); h.radius = 0.45;
      const e = s.fighting && h._wait <= 0 ? foes(s).filter((q) => dist(q, home) < wide + 3.5 + q.radius).sort((x, y) => dist(x, h) - dist(y, h))[i % 2 ? 1 : 0] ?? foes(s).find((q) => dist(q, home) < wide + 3.5) : null;
      if (e) to = e;
      const dx = to.x - h.x, dz = to.z - h.z, d = Math.hypot(dx, dz) || 1, go = Math.min(d, (d > 14 ? 60 : 12) * dt);
      h.x += (dx / d) * go; h.z += (dz / d) * go; h.y = 1.2 + Math.sin(s.time * 5 + i) * 0.25; h.facing = Math.atan2(dx, dz); h.state = e ? 'bite' : 'circle';
      if (!e || d > e.radius + 0.45) return;
      h.t = 1; h._wait = 0.75;
      strike(s, 'moths', 'moth', e, 8.5);
      if (L >= 5) e._stuck = Math.max(e._stuck ?? 0, 1.5);
    });
  },

  seal(s, k, L, dt) {
    const hold = L >= 4 ? 1.8 : 1.2;
    every(s, k, 2.8, dt, () => {
      const list = foes(s).sort((a, b) => (a._sealed > 0) - (b._sealed > 0) || dist(a, s.player) - dist(b, s.player));
      for (const e of list.slice(0, [1, 2, 2, 3, 3][L - 1])) helper(s, 'wax', e.x, e.z, { y: 5, radius: e.radius + 0.5, state: 'fall', _e: e.uid });
    });
    for (const h of of(s, 'wax')) {
      const e = s.enemies.find((q) => q.uid === h._e);
      if (h.state === 'fall') {
        h.t = Math.min(1, h.t + dt / 0.35); h.y = 5 * (1 - h.t);
        if (e) { h.x = e.x; h.z = e.z; }
        if (h.t < 1) continue;
        h.state = 'set'; h.t = 0; h.y = 0;
        if (e) {
          strike(s, 'seal', 'wax', e, 14);
          if (!e._def.boss) e.stun = Math.max(e.stun, hold * (e._def.heavy ? 0.5 : 1));
          if (L >= 5) e._sealed = hold + 0.6;
        }
        if (L >= 3) splash(s, 'seal', 'wax', h, 1.9, 6, 0, e);
      } else if ((h.t = Math.min(1, h.t + dt / hold)) >= 1) remove(s, h);
    }
  },

  cannon(s, k, L, dt) {
    const p = s.player, n = L >= 4 ? 2 : 1;
    const guns = companions(s, 'cannon', n);
    guns.forEach((h, i) => {
      const a = p.facing + Math.PI + (n > 1 ? (i ? 0.8 : -0.8) : 0.6), to = { x: p.x + Math.sin(a) * 1.5, z: p.z + Math.cos(a) * 1.5 }, go = Math.min(1, dt * 5);
      h.x += (to.x - h.x) * go; h.z += (to.z - h.z) * go; h.y = 0; h.radius = 0.6; h.t = Math.max(0, h.t - dt * 3); h.state = 'roll';
      const e = s.fighting && [...foes(s)].sort((x, y) => y.maxHp - x.maxHp || dist(x, h) - dist(y, h))[0];
      if (e) h.facing = turn(h.facing, Math.atan2(e.x - h.x, e.z - h.z), 9 * dt);
    });
    every(s, k, L >= 2 ? 1.6 : 2, dt, () => guns.forEach((h) => { h.t = 1; const e = [...foes(s)].sort((x, y) => y.maxHp - x.maxHp || dist(x, h) - dist(y, h))[0]; h.facing = Math.atan2(e.x - h.x, e.z - h.z); helper(s, 'ball', h.x, h.z, { y: 0.7, radius: 0.5, state: 'fly', facing: h.facing }); }));
    for (const h of of(s, 'ball')) {
      h.t = Math.min(1, h.t + dt / 0.8); h.x += Math.sin(h.facing) * 18 * dt; h.z += Math.cos(h.facing) * 18 * dt;
      for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `b${h.uid}`, 3)) { if (L >= 5 && !e._def.heavy) knock(e, h.x - Math.sin(h.facing), h.z - Math.cos(h.facing), 12); strike(s, 'cannon', 'ball', e, L >= 5 ? 15 : 11); }
      if (h.t < 1 && inArena(s, h, 0)) continue;
      remove(s, h);
      if (L >= 3) splash(s, 'cannon', 'ball', h, 2.2, 7);
    }
  },

};

// ---- shared by several of them
const of = (s, kind) => s.helpers.filter((h) => h.kind === kind);
const inArena = (s, h, m) => dist(h, s.layout.arenas[s.arena]) < s.layout.arenas[s.arena].radius - m;
// Runs `go` on a beat while there is anything to go for. Returns false when it did not.
function every(s, k, gap, dt, go) {
  if (!s.fighting) return false;
  k.t -= dt;
  if (k.t > 0) return false;
  if (!foes(s).length) { k.t = 0.3; return false; }
  k.t = gap; go();
  return true;
}
// The n thickest crowds, apart from one another.
function crowds(s, n, r) {
  const list = foes(s).filter((e) => dist(e, s.player) < 14), size = (e) => list.filter((q) => dist(q, e) < r + q.radius).length + (e._def.boss ? 1.5 : 0), out = [];
  for (const e of list.map((q) => [size(q), q]).sort((a, b) => b[0] - a[0]).map((q) => q[1])) if (out.length < n && !out.some((q) => dist(q, e) < r)) out.push({ x: e.x + clamp(e.vx, -5, 5) * 0.3, z: e.z + clamp(e.vz, -5, 5) * 0.3 });
  return out;
}
function splash(s, id, kind, at, r, damage, stun = 0, except = null) {
  emit(s, 'pinBurst', { x: at.x, z: at.z, radius: r });
  for (const e of foes(s)) if (e !== except && dist(e, at) < r + e.radius) { if (stun) daze(e, stun); strike(s, id, kind, e, damage); }
}
// Flat, sticky things that hurt and hold whatever wades through them.
function puddles(s, kind, id, life, damage, dt) {
  const list = of(s, kind);
  if (list.length > 7) remove(s, list[0]);
  for (const h of list) { h.t = Math.min(1, h.t + dt / life); if (h.t >= 1) remove(s, h); }
  for (const e of foes(s)) if (list.some((h) => h.t < 1 && dist(h, e) < h.radius + e.radius * 0.6)) { e._stuck = 0.25; if (ready(s, e, id, 0.5)) strike(s, id, kind, e, damage, 0); }
}

const TOOLS = { foes, strike, ready, helper, remove, companions, of, every, crowds, splash, daze, inArena };
Object.assign(DO, belongings(TOOLS), petthings(TOOLS), mindthings(TOOLS), shiftthings(TOOLS), tidethings(TOOLS));

export function updateHelpers(s, dt) {
  if (!s.keepsakes.length) return;
  // Small blows come often: only one in a while counts.
  const slams = s.events.slice(s._from).filter((e) => e.type === 'slam' && e.count > 1 && (!e.soft || s.time > (s._softAt ?? 0)));
  if (slams.some((e) => e.soft)) { slams.length = 1; s._softAt = s.time + 1.5; }
  for (const k of s.keepsakes) DO[k.id](s, s._keep[k.id], k.level, dt, slams);
}
