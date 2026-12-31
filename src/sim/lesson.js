// The lesson: two small arenas in the Quilt. It cannot be lost and leaves nothing behind.
import { DREAMS, ENEMIES, lessonOf } from './defs.js';
import { dist, emit, uid } from './util.js';
import { bridgeBetween, scatter } from './layout.js';
import { addHazard, clearThread, spawnEnemy } from './combat.js';
import { resetRule } from './rules.js';
import { enterAt } from './journey.js';
import { PROP } from './kits/index.js';

export function loadLesson(s) {
  const arenas = [{ x: 0, z: 0, radius: 9.5, cleared: false, side: false }, { x: 3, z: -30, radius: 11, cleared: false, side: false }];
  const bridges = [bridgeBetween(arenas, 0, 1, false)], d = lessonOf(s.story);
  s.dream = d.id; s.route = [d.id]; s.rerolls = 0;
  s.layout = { arenas, bridges, decor: scatter(s, arenas, bridges) };
  s.layoutId = (s.seed >>> 0) * 8 + 7;
  for (const [i, x, z] of [[0, 0, -2.5], [1, 0, -33], [1, 7, -28]]) s.props.push({ uid: uid(s), kind: PROP[s.kitId], x, y: 0, z, radius: 0.8, stitched: false, _arena: i });
  resetRule(s);
  enterAt(s, 0);
  s.fighting = true; s._bagT = [];
  s.lesson = { step: 'walk' };
  s._lesson = { walked: 0, t: 0, tries: 0, marked: false, hurt: false, pulls: 0 };
  emit(s, 'chapter', { index: 0, id: d.id, name: d.name, line: d.line });
  emit(s, 'arenaStart', { arena: 0 });
}

const go = (s, step) => { s.lesson.step = step; s._lesson.t = 0; };
// Did this happen in the current step?
const saw = (s, type, test = () => true) => s.events.slice(s._from).some((e) => e.type === type && test(e));

// Harmless partners in a line with the doll, so that one throw can pass through two.
function practice(s) {
  const p = s.player, a = s.layout.arenas[s.arena], x = a.x - p.x, z = a.z - 1.5 - p.z, l = Math.hypot(x, z);
  const ux = l > 1 ? x / l : 0, uz = l > 1 ? z / l : -1;
  for (const d of [4.2, 5.8]) { const e = spawnEnemy(s, DREAMS[s.dream].foes[0], p.x + ux * d, p.z + uz * d); if (e) e._cd = s.kitId === 'guard' || s.kitId === 'squawk' ? 1 + d * 0.2 : 1e9; } // a guard needs something to stand up to, and a parrot something to repeat
}

export function updateLesson(s, dt) {
  const L = s._lesson, p = s.player, step = s.lesson.step;
  L.t += dt;
  if (p.hp <= 0) { p.hp = p.maxHp; p.invuln = 1.5; emit(s, 'pickup', { kind: 'heart', x: p.x, z: p.z }); }
  if (['throw', 'pull', 'button', 'one', 'two', 'prop'].includes(step) && s.enemies.length < 2 && L.t > 0.8 && !s.thread.pulling) practice(s);
  // Two good pulls, so that it is understood and not only stumbled on.
  if ((step === 'throw' || step === 'pull') && saw(s, 'slam', (e) => e.count > 1) && ++L.pulls > 1) { go(s, 'button'); return; }

  if (step === 'walk') {
    if (p.moving) L.walked += Math.hypot(p.vx, p.vz) * dt;
    if (L.walked > 5) { go(s, s.kit ? 'one' : 'throw'); practice(s); }
  } else if (step === 'one' || step === 'two' || step === 'prop') lessonKit(s);
  else if (step === 'throw') {
    if (s.thread.ids.length >= 2) go(s, 'pull');
  } else if (step === 'pull') {
    if (s.thread.ids.length < 2 && !s.thread.pulling) go(s, 'throw');
  } else if (step === 'button') {
    if (saw(s, 'slam', (e) => e.anchored) || saw(s, 'zip')) moveOn(s);
  } else if (step === 'dash') lessonDash(s, dt);
  else if (step === 'hare') {
    if (s.boss) s.boss.hp = s.enemies.find((e) => e.uid === s.boss.uid).hp;
    else { clearArena(s); go(s, 'done'); }
  } else if (L.t > 1.8) { s.phase = 'won'; emit(s, 'win', { x: p.x, z: p.z }); }
}

// Practice is over: the ribbon opens.
function moveOn(s) {
  clearThread(s);
  for (const e of s.enemies.splice(0)) { e.hp = 0; emit(s, 'kill', { enemy: e.type, x: e.x, z: e.z, uid: e.uid }); }
  clearArena(s);
  const b = s.layout.bridges[0];
  emit(s, 'bridge', { x: b.x1, z: b.z1, side: false });
  go(s, 'dash');
}

// What each way of fighting has to show: its first button, its second, and its props.
const KIT = {
  fold: { one: (s) => saw(s, 'land', (e) => e.count > 0), two: (s) => saw(s, 'flung'), prop: (s) => saw(s, 'weight') },
  beam: { one: (s) => saw(s, 'scorch') || (s._lesson.t > 25 && s.kit.hot > 0.5), two: (s) => saw(s, 'flash', (e) => e.charge > 0.6 && e.count > 0), prop: (s) => saw(s, 'prism') },
  guard: { one: (s) => saw(s, 'thrust', (e) => e.count > 0 && (e.blocks > 0 || (s._lesson.t > 25 && e.charge > 0.4))), two: (s) => saw(s, 'dare'), prop: (s) => saw(s, 'drum') },
  tilt: { one: (s) => saw(s, 'tumble', (e) => e.speed > 5), two: (s) => saw(s, 'landing', (e) => e.count > 0), prop: (s) => saw(s, 'drift') },
  swing: { one: (s) => saw(s, 'crash', (e) => e.count > 0) || saw(s, 'whip'), two: (s) => saw(s, 'takeover'), prop: (s) => saw(s, 'crash', (e) => e.kind === 'bag') },
  roll: { one: (s) => saw(s, 'flop', (e) => e.count > 0), two: (s) => saw(s, 'hug', (e) => e.count > 0), prop: (s) => saw(s, 'blocks') },
  fetch: { one: (s) => saw(s, 'catch') || (s._lesson.t > 30 && saw(s, 'bonk')), two: (s) => saw(s, 'bark', (e) => e.count > 0), prop: (s) => saw(s, 'goOff') },
  hunt: { one: (s) => saw(s, 'pounce', (e) => e.count > 1) || (s._lesson.t > 30 && saw(s, 'pounce')), two: (s) => saw(s, 'bat', (e) => e.uid > 0), prop: (s) => saw(s, 'goOff') },
  burrow: { one: (s) => saw(s, 'popOut', (e) => e.count > 0), two: (s) => saw(s, 'collapse', (e) => e.long > 3), prop: (s) => saw(s, 'goOff') },
  squawk: { one: (s) => saw(s, 'squawk', (e) => e.streak >= 2) || (s._lesson.t > 30 && saw(s, 'squawk', (e) => e.on)), two: (s) => saw(s, 'say', (e) => e.what !== 'flap') || (s._lesson.t > 25 && saw(s, 'say')), prop: (s) => saw(s, 'goOff') },
  tail: { one: (s) => saw(s, 'crack', (e) => e.tips > 0), two: (s) => saw(s, 'tailBurst'), prop: (s) => saw(s, 'goOff') },
  spear: { one: (s) => saw(s, 'planted'), two: (s) => saw(s, 'jaguarLand', (e) => e.count > 0), prop: (s) => saw(s, 'goOff') },
  palms: { one: (s) => saw(s, 'bloom'), two: (s) => saw(s, 'handsJoin', (e) => e.full > 0) || (s._lesson.t > 25 && saw(s, 'letGo')), prop: (s) => saw(s, 'goOff') },
  phone: { one: (s) => saw(s, 'snap', (e) => e.sharp && e.count > 0), two: (s) => saw(s, 'photoFall', (e) => e.count > 0), prop: (s) => saw(s, 'goOff') },
  giant: { one: (s) => saw(s, 'fistLand', (e) => e.big) || (s._lesson.t > 30 && saw(s, 'fistLand', (e) => e.count > 0)), two: (s) => saw(s, 'giantSweep', (e) => e.count > 0), prop: (s) => saw(s, 'goOff') },
  lines: { one: (s) => saw(s, 'shapeClosed', (e) => e.count > 0) || (s._lesson.t > 25 && saw(s, 'shapeClosed')), two: (s) => saw(s, 'setOff', (e) => e.count > 0), prop: (s) => saw(s, 'goOff') },
  dough: { one: (s) => saw(s, 'golden'), two: (s) => saw(s, 'batch', (e) => e.gold > 0 && e.count > 0), prop: (s) => saw(s, 'goOff') },
  mop: { one: (s) => saw(s, 'slip') || (s._lesson.t > 20 && s.kit.wet.length > 6), two: (s) => saw(s, 'shock', (e) => e.count > 0), prop: (s) => saw(s, 'goOff') },
  cab: { one: (s) => s.kit.stuck.length > 0 && s.kit.meter > (s._lesson.t > 20 ? 0.02 : 0.3), two: (s) => saw(s, 'faresLand', (e) => e.count > 0), prop: (s) => saw(s, 'goOff') },
  cables: { one: (s) => s.kit.line.filter((q) => !q.prop).length > 1, two: (s) => saw(s, 'call', (e) => e.count > 1), prop: (s) => saw(s, 'goOff') },
  bubble: { one: (s) => s.kit.inside > 0 || (s._lesson.t > 25 && s.kit.bubbles.length > 0), two: (s) => saw(s, 'bigPop', (e) => e.count > 0), prop: (s) => saw(s, 'goOff') },
  cast: { one: (s) => saw(s, 'hookSet'), two: (s) => saw(s, 'fishLand', (e) => e.taut) || (s._lesson.t > 25 && saw(s, 'fishLand')), prop: (s) => saw(s, 'goOff') },
  ring: { one: (s) => saw(s, 'ringOn'), two: (s) => saw(s, 'allHome', (e) => e.count > 0), prop: (s) => saw(s, 'goOff') },
  shells: { one: (s) => saw(s, 'shellUse', (e) => e.count > 0 && e.kind !== 'bare'), two: (s) => saw(s, 'shellBurst', (e) => e.count > 0), prop: (s) => saw(s, 'goOff') },
  streams: { one: (s) => s.kit.whirls.length > 0 || (s._lesson.t > 25 && s.kit.streams.length > 0), two: (s) => saw(s, 'surge', (e) => e.count > 0), prop: (s) => saw(s, 'goOff') },
  star: { one: (s) => s.kit.stars.some((q) => q.n > 0 && q.age > 1.2), two: (s) => saw(s, 'starCollapse', (e) => e.count > 0 && !e.weak), prop: (s) => saw(s, 'goOff') },
};
const TWICE = { fold: 'one', guard: 'one', tilt: 'one', fetch: 'one', tail: 'one', spear: 'two', phone: 'two', dough: 'two', cables: 'two', cast: 'two', ring: 'two', shells: 'two' };
function lessonKit(s) {
  const L = s._lesson, step = s.lesson.step;
  // Sandbags get thrown before their turn: there is always one to hand.
  if (step === 'prop' && s.kitId === 'swing' && !s.kit.held && !s.kit.fly && !s.props.some((q) => q.kind === 'bag' && q._arena === 0)) s.props.push({ uid: uid(s), kind: 'bag', x: 0, y: 0, z: -2.5, radius: 0.8, stitched: false, _arena: 0 });
  if (!KIT[s.kitId][step](s) || L.t < 0.4) return;
  L.pulls++;
  if (L.pulls < (TWICE[s.kitId] === step ? 2 : 1)) return;
  L.pulls = 0;
  if (step === 'prop') moveOn(s); else go(s, step === 'one' ? 'two' : 'prop');
}

function clearArena(s) {
  s.fighting = false; s.layout.arenas[s.arena].cleared = true;
  emit(s, 'arenaClear', { arena: s.arena, x: s.player.x, z: s.player.z });
}

function lessonDash(s, dt) {
  const L = s._lesson, p = s.player, b = s.layout.bridges[0], a = s.layout.arenas[1];
  if (b.open < 1) b.open = Math.min(1, b.open + dt / 1.1);
  if (s.arena === 0) {
    if (dist(p, a) < a.radius - 2.6) { s.arena = 1; s.fighting = true; L.t = 0; emit(s, 'arenaStart', { arena: 1 }); }
    return;
  }
  if (saw(s, 'playerHit')) L.hurt = true;
  if (!L.marked && L.t > 1.2) { L.marked = true; L.hurt = false; L.t = 0; addHazard(s, 'ring', 0, 2.4, { x: p.x, z: p.z, radius: 3.4 }); }
  else if (L.marked && L.t > 2.8) {
    L.marked = false; L.t = 0;
    if (L.hurt && ++L.tries < 3) return; // one slow marked strike, and again if it landed
    const type = DREAMS[s.dream].boss, h = spawnEnemy(s, type, a.x + (a.x - p.x) * 0.5, a.z + (a.z - p.z) * 0.5, { in: 1.6 });
    s.boss = { uid: h.uid, type, name: ENEMIES[type].name, hp: h.hp, maxHp: h.maxHp, stagger: 0 };
    emit(s, 'bossSpawn', { enemy: type, name: ENEMIES[type].name, x: h.x, z: h.z });
    go(s, 'hare');
  }
}
