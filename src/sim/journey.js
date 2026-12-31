// The journey: groups, arenas, charm offers, doors, chapters, winks and endings.
import { createTrick } from './tricks.js';
import { DREAMS, ENEMIES, PLAYER, actsOf } from './defs.js';
import { builtOf } from '../story.js';
import { TAU, charm, dist, emit, pick, rand, range, setTier, shuffle } from './util.js';
import { addPincushion, buildLayout, cushionCount, extraProps, placeButtons } from './layout.js';
import { addWink, clearThread, diff, dropBeads, heal, spawnEnemy } from './combat.js';
import { resetRule } from './rules.js';
import { take } from './world.js';
import { dealCharms, giveCharm } from './charms.js';
import { clearHelpers, dealKeepsakes, dealRaise, giveKeepsake } from './keepsakes.js';
import { openStop } from './stops.js';
import { endingFor } from './meta.js';
import { PROP, resetKit } from './kits/index.js';

const BOSS = 3, SIDE = 4;

// The open dreams of an act in a random order, any just unlocked and never seen first.
export function dreamsOf(s, chapter) {
  const { open, fresh } = s._dreams;
  return shuffle(s, open.filter((id) => DREAMS[id].act === actsOf(s.story)[chapter])).sort((a, b) => fresh.includes(b) - fresh.includes(a));
}

export function loadChapter(s, chapter, dream, door = null) {
  s.chapter = chapter; s.dream = dream; s.route.push(dream); s._since = s.time;
  s._acts = actsOf(s.story).length; s._depth = (chapter * 4) / (s._acts - 1);
  s.danger = !!door?.danger; s._reward = door?._reward ?? null;
  s._dreamRule = DREAMS[dream].rule;
  s._visitedRules = s.route.slice(Math.max(1, s.route.length - 4)).map((id) => DREAMS[id].rule).filter(Boolean); // the dreams behind the doors
  s.layout = buildLayout(s);
  s.layoutId = (s.seed >>> 0) * 16 + chapter;
  s.arena = 0; s.fighting = false; s.boss = null; s.memory = null; s._echo = null;
  clearThread(s);
  s.enemies = []; s.props = []; s.shots = []; s.hazards = []; s.pickups = [];
  placeButtons(s);
  resetRule(s);
  enterAt(s, 0);
  s._wait = 2.5; s._cleared = 0;
  const d = DREAMS[dream];
  emit(s, 'chapter', { index: chapter, id: dream, name: d.name, line: d.line });
}

// Put the doll at the near edge of an arena, facing in.
export function enterAt(s, i) {
  const a = s.layout.arenas[i], b = s.layout.bridges.find((q) => q.to === i), p = s.player;
  let dx = 0, dz = -1;
  if (b) { const l = Math.hypot(a.x - b.x2, a.z - b.z2); dx = (a.x - b.x2) / l; dz = (a.z - b.z2) / l; }
  p.x = a.x - dx * (a.radius - 4); p.z = a.z - dz * (a.radius - 4);
  p.vx = p.vz = 0; p.facing = Math.atan2(dx, dz); p.dashing = p.zipping = false;
  s._push.x = s._push.z = s._slide.x = s._slide.z = 0;
  s.needle.active = s.needle.returning = false; s.needle.x = p.x; s.needle.z = p.z;
  p.aimX = dx; p.aimZ = dz; resetKit(s);
}

function startArena(s) {
  clearThread(s);
  if (s.story === 'shift' && s.chapter === 4 && s.arena === 0) emit(s, 'cityOut', { x: s.player.x, z: s.player.z });
  if (s.story === 'tide' && s.chapter === 4 && s.arena === 0) emit(s, 'daylightGone', { x: s.player.x, z: s.player.z }); // // three o'clock: every window there is
  s.fighting = true; s._cleared = 0; s._cushionT = []; s._echo = null;
  s._lined = charm(s, 'quilted') ? 2 : charm(s, 'lining'); s._ninth = false;
  s.enemies = []; s.shots = []; s.hazards = []; clearHelpers(s);
  s.props = s.props.filter((q) => !q._extra); s._bagT = [];
  if (s.kitId === 'sew') for (let i = cushionCount(s); i > 0; i--) addPincushion(s);
  else {
    // Sandbags are used up: put back what the last try threw away.
    const short = s.kitId === 'swing' ? 3 - s.props.filter((q) => q._arena === s.arena).length : 0;
    for (let i = extraProps(s) + Math.max(0, short); i > 0; i--) addPincushion(s, PROP[s.kitId]);
  }
  resetKit(s);
  resetRule(s);
  emit(s, 'arenaStart', { arena: s.arena });
  if (s.arena === SIDE) emit(s, 'eliteStart');
  if (s.arena === BOSS) {
    s._groups = [];
    const a = s.layout.arenas[BOSS], type = DREAMS[s.dream].boss, b = spawnEnemy(s, type, a.x, type === 'frontdoor' ? a.z - a.radius + 0.9 : a.z, { in: 1.6 });
    s.boss = { uid: b.uid, type, name: ENEMIES[type].name, hp: b.hp, maxHp: b.maxHp, stagger: 0, trick: createTrick(type) };
    emit(s, 'bossSpawn', { enemy: type, name: ENEMIES[type].name, x: b.x, z: b.z });
  } else { s._groups = planGroups(s); nextGroup(s); }
}

// Who lives here. In the last dream the ones crossed on the way come back with their rules, and bring the Unpicker's own.
function castOf(s) {
  const here = DREAMS[s.dream];
  if (!here.last) return here.foes;
  const past = DREAMS[s.route[Math.max(0, s.route.length - 4) + s.arena]] ?? DREAMS[s.route[0]];
  return s.arena < 3 && past !== here ? [...past.foes, here.foes[1 + (s.arena % 2)]] : here.foes;
}
// Size of each group, in enemy cost.
const BUDGET = [
  [[3, 4, 5], [4, 5, 5.5, 5.5], [4.5, 5.5, 5.5, 6]],
  [[5, 6, 6.5, 6.5], [6, 6.5, 7, 7], [6.5, 7, 7, 7.5]],
  [[6.5, 7, 7.5, 7.5, 8], [7, 7.5, 8, 8, 8], [7.5, 8, 8, 8.5, 8.5]],
  [[7.5, 8, 8.5, 8.5, 9], [8, 8.5, 9, 9, 9], [8.5, 9, 9, 9.5, 9.5]],
  [[8, 9, 9, 9, 9.5], [8.5, 9, 9.5, 9.5, 10], [9, 9.5, 10, 10, 10]],
];

function planGroups(s) {
  const side = s.arena === SIDE, cast = castOf(s);
  // They turn up one kind at a time, and each new one opens the fight it first appears in.
  const count = side || DREAMS[s.dream].last ? cast.length : Math.min(cast.length, s.arena + (s.chapter ? 2 : 1)), weighted = cast.slice(0, count);
  const fresh = side ? null : weighted[count - 1], heavy = (t) => ENEMIES[t].heavy;
  const sizes = side ? BUDGET[Math.round(s._depth)][2].slice(-3).map((n) => n + 1) : BUDGET[Math.round(s._depth)][s.arena].slice(s._acts > 6 && !DREAMS[s.dream].last ? 1 : 0);
  return sizes.map((points, g) => {
    let left = points * diff(s).size * (s.danger ? 1.15 : 1), heavies = 0;
    const group = [], a = g === 0 && fresh ? fresh : pick(s, weighted), b = pick(s, weighted.filter((t) => !heavy(t)));
    while (left > 0.4 && group.length < 8) {
      let t = rand(s) < 0.6 ? a : b;
      if (heavy(t) && ++heavies > 1) t = b;
      if (ENEMIES[t].cost > left + 0.6) t = cast[0];
      group.push({ type: t, elite: false }); left -= ENEMIES[t].cost;
    }
    const last = g === sizes.length - 1;
    const elites = DREAMS[s.dream].last ? 1 : side ? 1 + (last ? 1 : 0) : s.knots >= 4 || (last && (s.danger || (s.chapter > 0 && s.arena === 2))) ? 1 : 0;
    group.filter((q) => !heavy(q.type)).slice(0, elites).forEach((q) => { q.elite = true; });
    return group;
  });
}

function nextGroup(s) {
  const group = s._groups.shift(), a = s.layout.arenas[s.arena], p = s.player;
  // Two loose clusters, so there is something to stitch together: ahead at first, further to the sides later on.
  const away = Math.atan2(a.x - p.x, a.z - p.z), spread = range(s, 0.5, 0.95) * (group.length > 3 ? 1 + 0.25 * s._depth : 0.4);
  group.forEach((q, i) => {
    const c = away + (i % 2 ? spread : -spread);
    for (let k = 0; k < 14; k++) {
      const r = a.radius * 0.6, ang = rand(s) * TAU, off = rand(s) * (1.6 + k * 0.35);
      const at = { x: a.x + Math.sin(c) * r + Math.cos(ang) * off, z: a.z + Math.cos(c) * r + Math.sin(ang) * off };
      if (dist(at, p) < 5.5 || dist(at, a) > a.radius - 1) continue;
      if (k < 10 && s.enemies.some((e) => dist(e, at) < e.radius + 0.6)) continue;
      spawnEnemy(s, q.type, at.x, at.z, { elite: q.elite });
      return;
    }
    spawnEnemy(s, q.type, a.x + Math.sin(away) * a.radius * 0.7, a.z + Math.cos(away) * a.radius * 0.7, { elite: q.elite });
  });
  s._groupAge = 0; s._groupSize = group.length;
}

export function updateJourney(s, dt) {
  const p = s.player, L = s.layout;
  if (p.hp <= 0) { loseWink(s); return; }
  for (const b of L.bridges) if (b._go && b.open < 1) b.open = Math.min(1, b.open + dt / 1.1);

  if (s.fighting) {
    if (s.boss) {
      const b = s.enemies.find((e) => e.uid === s.boss.uid);
      s.boss.hp = b.hp;
      if (b.stun <= 0) s.boss.stagger = Math.max(0, s.boss.stagger - dt * 0.012);
      return;
    }
    s._groupAge += dt;
    if (s._groups.length) {
      const few = s.enemies.length <= (s._groupSize > 4 ? 1 + (s._depth > 1 ? 1 : 0) : 0) && s._groupAge > 1;
      if (few || (s._groupAge > 35 && s.enemies.length < 6)) nextGroup(s);
    } else if (!s.enemies.length) clearArena(s);
    return;
  }
  if (s._cleared > 0) {
    s._cleared -= dt;
    if (s._cleared > 0) return;
    for (const q of s.pickups.splice(0)) take(s, q);
    if (s.chapter === builtOf(s.story) - 1 && s.arena === BOSS) { s.ending = endingFor(s); s.phase = 'won'; emit(s, 'win', { x: p.x, z: p.z }); }
    else offerCharms(s);
    return;
  }
  // Walking on: well inside an arena that has not been cleared, its fight begins.
  s._wait -= dt;
  L.arenas.forEach((a, i) => {
    if (a.cleared || s.fighting) return;
    if (i > 0 ? dist(p, a) < a.radius - 2.6 : s._wait <= 0 || (s._wait < 1.2 && p.moving)) { s.arena = i; startArena(s); }
  });
}

function clearArena(s) {
  const p = s.player;
  s.fighting = false; s.layout.arenas[s.arena].cleared = true; s._cleared = 1.1;
  s.shots.length = 0; s.hazards.length = 0; s._echo = null; clearHelpers(s);
  clearThread(s);
  const mended = (s.arena === 1 || s.arena === SIDE || s.knots < 3 ? 1 : 0) + (setTier(s, 'felt') > 1 ? 1 : 0);
  if (mended && p.hp < p.maxHp) { heal(s, mended); emit(s, 'pickup', { kind: 'heart', x: p.x, z: p.z }); }
  if (s.arena === SIDE) { dropBeads(s, p, 9); emit(s, 'eliteClear'); }
  if (s.arena === BOSS && s._reward === 'wink') { addWink(s); s._reward = null; }
  emit(s, 'arenaClear', { arena: s.arena, x: p.x, z: p.z });
}

function loseWink(s) {
  const p = s.player;
  p.winks--; s.stats.winksLost++;
  clearThread(s);
  if (p.winks <= 0) { s.phase = 'lost'; s.fighting = false; emit(s, 'lose', { x: p.x, z: p.z }); return; }
  emit(s, 'wink', { x: p.x, z: p.z, left: p.winks });
  p.hp = p.maxHp; p.invuln = 1.5; p.dashCd = p.throwCd = 0; p.dashCharges = p.dashChargesMax;
  for (const q of s.pickups.splice(0)) if (q.kind === 'bead') take(s, q);
  s.boss = null;
  enterAt(s, s.arena);
  startArena(s);
}

// ---- charms
// One keepsake is chosen before the first fight, the other right after it.
const keepsakeTime = (s) => s.chapter === 0 && s.arena === 0;
export function openingGift(s) { s._opening = true; offerCharms(s); }
function deal(s) {
  if (keepsakeTime(s)) { s.choices = dealKeepsakes(s); return; }
  const raise = s._raise ? dealRaise(s) : null;
  s.choices = dealCharms(s, raise ? 2 : 3, { rare: s.arena === SIDE || (s.arena === BOSS && s._reward === 'rare') });
  if (raise) s.choices.push(raise);
}
function offerCharms(s) {
  s._raise = rand(s) < 0.85; // decided once: looking again does not change it
  deal(s);
  s.phase = 'charm';
  emit(s, 'charmOffer');
}
export function rerollCharms(s) {
  if (s.phase !== 'charm' || s.rerolls <= 0) return false;
  s.rerolls--;
  deal(s);
  emit(s, 'charmOffer');
  return true;
}
export function chooseCharm(s, index) {
  const c = s.phase === 'charm' && s.choices[index];
  if (!c) return false;
  if (c.keepsake) giveKeepsake(s, c.id); else giveCharm(s, c.id);
  s.choices = []; s.phase = 'playing';
  if (s._opening) { s._opening = false; return true; }
  if (s.arena === BOSS) { heal(s, s.knots >= 3 ? 1 : s.knots ? 3 : 5); leaveDream(s); return true; }
  for (const b of s.layout.bridges) if (b.from === s.arena && !b._go) { b._go = true; emit(s, 'bridge', { x: b.x1, z: b.z1, side: b.side }); }
  return true;
}

// ---- doors
function leaveDream(s) {
  if (s.chapter + 2 >= actsOf(s.story).length) {
    // One last shop before the final act.
    s._next = () => loadChapter(s, s.chapter + 1, dreamsOf(s, s.chapter + 1)[0]);
    openStop(s, 'shop');
    return;
  }
  const dreams = shuffle(s, dreamsOf(s, s.chapter + 1).slice(0, 2));
  // By the second door every run has met one shop and one encounter.
  const missing = s.chapter === 1 ? ['shop', 'encounter'].find((k) => !s._stops[k]) : null;
  const stops = missing ? [missing, missing] : shuffle(s, ['shop', 'encounter']);
  const risky = dreams.length > 1 && rand(s) < 0.85 ? (rand(s) < 0.5 ? 0 : 1) : -1;
  s.routeChoices = dreams.map((id, i) => {
    const { name, line, ruleText, icon } = DREAMS[id], danger = i === risky;
    const reward = !danger ? null : s.player.winks < PLAYER.maxWinks && rand(s) < 0.35 ? 'wink' : 'rare';
    return { id, name, line, ruleText, icon, danger, reward: reward && (reward === 'wink' ? 'A wink from its guardian' : 'A rare charm from its guardian'), stop: stops[i], _reward: reward };
  });
  s.phase = 'route';
  emit(s, 'routeOffer');
}
export function chooseRoute(s, index) {
  const r = s.phase === 'route' && s.routeChoices[index];
  if (!r) return false;
  s.routeChoices = [];
  emit(s, 'route', { id: r.id });
  s._next = () => loadChapter(s, s.chapter + 1, r.id, r);
  openStop(s, r.stop);
  return true;
}
export function leaveStop(s) {
  if (s.phase !== 'shop' && !(s.phase === 'encounter' && s.encounter.result !== null)) return false;
  s.shop = null; s.encounter = null; s.phase = 'playing';
  const go = s._next; s._next = null;
  go();
  return true;
}
