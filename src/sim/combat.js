// Damage, spawning and removal: everything that changes who is alive.
import { CAPS, DEPTH, depth, DIFFICULTY, HARSH, DREAMS, ENEMIES, MIN_WIND, PLAYER } from './defs.js';
import { TAU, charm, clamp, emit, rand, uid } from './util.js';
import { clampArena } from './layout.js';
import { throughGlass, windScale } from './rules.js';
import { brightAt } from './newrules.js';
import { absorbed, overheard } from './kits/index.js';

const tied = Array.from({ length: 9 }, (_, k) => {
  const d = { ...DIFFICULTY.normal };
  for (const key in HARSH) d[key] += (HARSH[key] - d[key]) * (k / 8);
  d.attackers = Math.round(d.attackers);
  return d;
});
export const diff = (s) => (s.knots ? tied[s.knots] : DIFFICULTY[s.difficulty]);
export const restScale = (s) => diff(s).rest * depth(s, 'rest') * DREAMS[s.dream].calm * (s.knots >= 2 ? 0.6 : 1);
// Flat charm damage keeps some of its worth in later chapters.
export const flat = (s, n) => n * Math.sqrt(depth(s, 'hp'));
// Wind-up length for a hostile action, never shorter than the readable minimum.
export const wind = (s, base) => Math.max(MIN_WIND, base * diff(s).wind * depth(s, 'wind')) * windScale(s);

export function spawnEnemy(s, type, x, z, opt = {}) {
  if (s.enemies.length >= CAPS.enemies) return null;
  const def = ENEMIES[type];
  const base = def.boss ? depth(s, 'bossHp') * DREAMS[s.dream].tough : def.hp * depth(s, 'hp') * (opt.elite ? 2 : 1) * (opt.hp ?? 1);
  const hp = Math.round(base * diff(s).ehp);
  const e = { uid: uid(s), type, _as: def.as ?? type, x, y: def.fly ?? 0, z, vx: 0, vz: 0, facing: Math.atan2(s.player.x - x, s.player.z - z),
    hp, maxHp: hp, radius: def.radius * (opt.elite ? 1.2 : 1), elite: !!opt.elite, hitFlash: 0, attackT: 0, stitched: false, stun: 0,
    spawnT: 1, phase: 1, anim: '', _def: def, _in: opt.in ?? 0.7, _st: 'move', _t: 0, _cd: 0.4 + rand(s) * 1.6, _kx: 0, _kz: 0, _ix: 0, _iz: 0, _vy: 0,
    _pull: null, _side: rand(s) < 0.5 ? -1 : 1, _add: !!opt.add, _dx: 0, _dz: 0, _snip: 0, _fell: 0 };
  clampArena(s, e, e.radius);
  s.enemies.push(e);
  emit(s, 'spawn', { enemy: type, x: e.x, z: e.z, uid: e.uid });
  return e;
}

export function addShot(s, kind, x, z, vx, vz, opt = {}) {
  if (s.shots.length >= CAPS.shots) return null;
  const q = { uid: uid(s), kind, hostile: opt.hostile ?? true, x, y: opt.y ?? 0.9, z, vx, vz, radius: opt.radius ?? (opt.hostile === false ? 0.28 : 0.42),
    life: opt.life ?? 4, _vy: opt.vy ?? 0, _dmg: opt.damage ?? 1, _show: !!opt.show };
  s.shots.push(q);
  return q;
}
export function pinRing(s, x, z, n, damage) {
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU;
    addShot(s, 'pin', x, z, Math.sin(a) * 15, Math.cos(a) * 15, { hostile: false, life: 0.45, damage: flat(s, damage) });
  }
}

export function addHazard(s, kind, owner, duration, shape) {
  const h = { uid: uid(s), kind, x: 0, z: 0, radius: 0, x2: 0, z2: 0, width: 0, facing: 0, arc: 0, t: 0, duration, _owner: owner, ...shape };
  s.hazards.push(h);
  return h;
}
export function dropHazards(s, owner) { s.hazards = s.hazards.filter((h) => h._owner !== owner); }

// ---- the thread
export const findThing = (s, id) => s.enemies.find((e) => e.uid === id) ?? s.props.find((p) => p.uid === id);
function unstitch(s, thing) {
  thing.stitched = false; thing._pull = null;
  const i = s.thread.ids.indexOf(thing.uid);
  if (i >= 0) s.thread.ids.splice(i, 1);
  if (!s.thread.ids.length) { s.thread.t = 0; s.thread.pulling = false; }
}
export function clearThread(s) {
  for (const id of s.thread.ids) { const o = findThing(s, id); if (o) { o.stitched = false; o._pull = null; } }
  s.thread.ids.length = 0; s.thread.t = 0; s.thread.pulling = false;
}
export function snapThread(s, x, z) {
  if (!s.thread.ids.length || s.thread.pulling) return;
  emit(s, 'snap', { x: x ?? s.player.x, z: z ?? s.player.z });
  clearThread(s);
}

// ---- harm
// What the charms everybody shares make of one hit.
function edge(s, e) {
  let m = 1; const on = (id) => charm(s, id), p = s.player;
  if (on('headstart') && e.hp >= e.maxHp * 0.999) m += 0.4 * on('headstart');
  if (on('lastword') && e.hp < e.maxHp / 3) m += 0.3 * on('lastword');
  if (on('untouched') && p.hp >= p.maxHp) m += 0.2 * on('untouched');
  if (on('giantkiller') && (e._def.boss || e.elite)) m += 0.2 * on('giantkiller');
  if (on('crowded')) m += 0.03 * on('crowded') * Math.min(15, s.enemies.length);
  if (on('grudge') && s.time < (s._hitAt ?? -9) + 4) m += 0.3 * on('grudge');
  if (on('duel') && e._def.boss && e.stun > 0) m *= 1.5;
  if (on('perfectday') && s._age < 6) m *= 2;
  if (on('luckycut') && rand(s) < 0.05 * on('luckycut')) { m *= 3; emit(s, 'lucky', { x: e.x, z: e.z, uid: e.uid }); }
  return m;
}
// Returns the health actually taken.
export function hurt(s, e, amount, needle = false) {
  if (e.hp <= 0) return 0;
  if (e._def.boss) amount *= e.stun > 0 ? 2.2 : s.boss?.trick ? 0.7 : e.anim === 'tired' ? 1.25 : 1;
  if (s.rule?.id === 'kelp' && s.rule.hid) amount *= 1.25; // it never saw that coming
  if (brightAt(s, e.x, e.z)) amount *= 1.4; // in the bright slice of the kaleidoscope
  // Marked by the stamp, set in wax, or still pressed flat.
  if (e.marked > 0) amount *= 1 + e._mark;
  if (e._sealed > 0) amount *= 1.4;
  if (e._flat > 0) amount *= 1 + 0.15 * charm(s, 'press');
  if (s.charms.length) amount *= edge(s, e);
  // The last one does not fall. It stops, and waits to be let in.
  if (e.type === 'self') { const least = e.maxHp * 0.08; if (e.hp - amount < least) { amount = Math.max(0, e.hp - least); if (!e._meet) { e._meet = true; emit(s, 'meet', { x: e.x, z: e.z }); } if (amount <= 0) return 0; } }
  const done = Math.min(e.hp, amount);
  e.hp -= amount; e.hitFlash = 1;
  s.stats.damage += done;
  emit(s, 'hit', { amount: Math.max(1, Math.round(amount)), x: e.x, z: e.z, uid: e.uid, needle });
  if (e.wired) overheard(s, e, done);
  if (e.hp <= 0) kill(s, e);
  throughGlass(s, e, amount);
  return done;
}

export function letIn(s, e) { emit(s, 'letIn', { x: e.x, z: e.z }); kill(s, e); }
function kill(s, e) {
  e.hp = 0;
  unstitch(s, e);
  dropHazards(s, e.uid);
  s.enemies.splice(s.enemies.indexOf(e), 1);
  s.stats.kills++;
  emit(s, 'kill', { enemy: e.type, x: e.x, z: e.z, uid: e.uid });
  if (e._def.boss) {
    emit(s, 'bossKill', { enemy: e.type, x: e.x, z: e.z });
    s.boss = null; s._echo = null; s.slain.push(e.type);
    if (!s.tutorial) {
      s.memory = { id: s.dream, isNew: !s._meta.memories.includes(s.dream) };
      s.memories.push(s.dream);
      s.times[s.dream] = { t: s.time - (s._since ?? 0), was: s._meta.times?.[s.dream]?.[s.dollId] ?? null };
      emit(s, 'memory', { id: s.dream, x: e.x, z: e.z });
    }
    dropBeads(s, e, 7);
    clearThread(s);
    for (const o of s.enemies) { o.hp = 0; emit(s, 'kill', { enemy: o.type, x: o.x, z: o.z, uid: o.uid }); }
    s.enemies.length = 0; s.hazards.length = 0; s.shots.length = 0;
    return;
  }
  if (charm(s, 'lastfall') && s.fighting && s.extras.length < 60) s.extras.push({ uid: uid(s), kind: 'wave', x: e.x, y: 0, z: e.z, r: 2.4, t: 0, look: '', col: 0xffe0b0, _d: Math.min(e.maxHp, 200 * depth(s, 'hp')) * 0.09 * charm(s, 'lastfall'), _in: 0.1, _o: { push: 3 } });
  if (e._def.splits) {
    const a = rand(s) * TAU;
    for (const k of [0, Math.PI]) {
      let x = e.x + Math.cos(a + k) * 1.1, z = e.z + Math.sin(a + k) * 1.1;
      const dx = x - s.player.x, dz = z - s.player.z, d = Math.hypot(dx, dz) || 1;
      if (d < 2.5) { x = s.player.x + (dx / d) * 2.5; z = s.player.z + (dz / d) * 2.5; }
      const n = spawnEnemy(s, e._def.splits, x, z, { in: 0.45, add: e._add });
      if (n) n._cd = 1.2;
    }
  }
  if (s.knots >= 7 && !e._add) addHazard(s, 'ring', 0, 0.9, { x: e.x, z: e.z, radius: 2.6 });
  // Hearts are likelier when you are low.
  const p = s.player, need = p.hp <= p.maxHp / 2 ? 1.8 : p.hp < p.maxHp ? 1 : 0.2;
  const heart = 0.015 * (1 + 0.5 * charm(s, 'leftovers')) * need * diff(s).heart * (s.knots >= 3 ? 0.4 : 1) * (e._add ? 0.6 : 1);
  if ((rand(s) < heart || (e.elite && rand(s) < (s.knots >= 4 ? 0.06 : 0.25)))) drop(s, 'heart', e);
  else if (s.kitId === 'sew' && rand(s) < (e.elite ? (s.knots >= 4 ? 0.1 : 0.4) : e._add ? 0 : 0.03)) drop(s, 'spool', e);
  if (e.elite) dropBeads(s, e, s.knots >= 4 ? 1 : 2);
  else if (!e._add && !e._def.small && rand(s) < 0.13 * (1 + 0.6 * charm(s, 'purse'))) dropBeads(s, e, 1);
}

export function drop(s, kind, at) {
  if (s.tutorial) return;
  const p = { uid: uid(s), kind, x: at.x, z: at.z };
  clampArena(s, p, 1);
  s.pickups.push(p);
}
export function dropBeads(s, at, n) {
  if (DREAMS[s.dream].last) return; // nowhere left to spend them
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, r = n > 1 ? 0.35 * Math.sqrt(i + 1) : 0;
    drop(s, 'bead', { x: at.x + Math.cos(a) * r, z: at.z + Math.sin(a) * r });
  }
}

export function burst(s, x, z, radius, damage) {
  emit(s, 'burst', { x, z, radius });
  for (const e of [...s.enemies]) if (Math.hypot(e.x - x, e.z - z) < radius + e.radius) hurt(s, e, damage);
}

export function knock(e, fromX, fromZ, power) {
  if (e._def.boss) return;
  const dx = e.x - fromX, dz = e.z - fromZ, d = Math.hypot(dx, dz) || 1, k = e._def.heavy ? 0.3 : 1;
  e._kx += (dx / d) * power * k; e._kz += (dz / d) * power * k;
}

export function addStagger(s, b, amount) {
  if (!s.boss || s.boss.trick || b.stun > 0) return; // only the Hare is simply knocked over; the rest have a trick to them (tricks.js)
  s.boss.stagger = clamp(s.boss.stagger + amount * (1 + 0.35 * charm(s, 'wedge')) / (1 + 0.3 * b._fell), 0, 1);
  if (s.boss.stagger < 1) return;
  s.boss.stagger = 0;
  b._fell++; // steadier each time
  b.stun = 3; b.attackT = 0; b._act = null;
  dropHazards(s, b.uid);
  emit(s, 'stagger', { x: b.x, z: b.z });
}

// Hearts a hit costs: one, until the knots make blows heavier. A strike is a marked one or an elite's lunge; a touch is anything else.
export const harm = (s, kind) => ((kind === 'strike' && s.knots >= 1 && s._depth >= (s.knots >= 4 ? 2 : 3)) || (s.knots >= 8 && DREAMS[s.dream].last) ? 2 : 1);
export function hitDoll(s, amount, x, z) {
  const p = s.player;
  if (p.invuln > 0 || p.dashing || p.zipping || s.kit?.under || !s.fighting || p.hp <= 0) return false;
  p.invuln = PLAYER.hitInvuln + 0.6 * charm(s, 'thickskin');
  if (absorbed(s, x, z)) return false;
  if (s._lined > 0) { s._lined--; amount = 0; } else amount += charm(s, 'glass') + charm(s, 'brittle');
  if (amount >= p.hp && charm(s, 'ninelives') && !s._ninth) { s._ninth = true; amount = p.hp - 1; p.invuln = 2.2; emit(s, 'ninelives', { x: p.x, z: p.z }); } // once in each arena
  if (amount >= p.hp && charm(s, 'unbreakable') && !s._ninth) { s._ninth = s._saved = true; amount = p.hp - 1; p.invuln = 2.2; emit(s, 'ninelives', { x: p.x, z: p.z }); }
  s._struck = true; s._hitAt = s.time;
  p.hp = Math.max(0, p.hp - amount);
  s.stats.damageTaken += amount;
  const d = Math.hypot(p.x - x, p.z - z) || 1;
  s._push.x += ((p.x - x) / d) * 7; s._push.z += ((p.z - z) / d) * 7;
  emit(s, 'playerHit', { amount, x: p.x, z: p.z });
  return true;
}
export const heal = (s, n) => { s.player.hp = Math.min(s.player.maxHp, s.player.hp + n); };
export function changeMaxHp(s, n) {
  const p = s.player;
  p.maxHp = Math.max(1, p.maxHp + n);
  if (n > 0) p.hp += n;
  p.hp = clamp(p.hp, 1, p.maxHp);
}
export const addWink = (s) => { s.player.winks = Math.min(PLAYER.maxWinks, s.player.winks + 1); };
