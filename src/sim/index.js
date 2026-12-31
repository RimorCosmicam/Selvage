// Selvage simulation: pure state in, state out. See DESIGN.md for the contract.
import { updateExtras } from './extras.js';
import { DIFFICULTY, DOLLS, KNOTS, NEEDLES, PLAYER, THREAD } from './defs.js';
import { charm, clamp } from './util.js';
import { updateCushions, updateDoll, updateNeedle, updateThread } from './doll.js';
import { updateEnemies } from './foes.js';
import { updateHazards, updatePickups, updateShots } from './world.js';
import { updateRule } from './rules.js';
import { dreamsOf, loadChapter, openingGift, updateJourney } from './journey.js';
import { loadLesson, updateLesson } from './lesson.js';
import { updateHelpers } from './keepsakes.js';
import { createKit, updateKit } from './kits/index.js';
import { normaliseMeta, openDoll, openDreams, openTool } from './meta.js';
import { NEW } from './newrules.js';
import { SHIFTRULES } from './shiftrules.js';
import { LATERULES } from './laterules.js';
import { TIDERULES } from './tiderules.js';

export { NEW };
Object.assign(NEW, SHIFTRULES, LATERULES, TIDERULES); // the places of The Night Shift and The Tide; here, because those files all know each other

export { CHARMS, DOLLS, DREAMS, ENEMIES, FUSIONS, KEEPSAKES, KITS, KNOTS, NEEDLES, SETS, setsFor } from './defs.js';
export { chooseCharm, chooseRoute, leaveStop, rerollCharms } from './journey.js';
export { autoAttack } from './auto.js';
export { buyItem, chooseEncounter } from './stops.js';
export { UNLOCKS, applyRun, keepTimes, newMeta, normaliseMeta } from './meta.js';

export function createGame({ seed = 1, difficulty = 'normal', meta = null, needle = 'darner', knots = 0, doll = 'cloth', tutorial = false, assist = 1, story = null } = {}) {
  if (!Object.hasOwn(DIFFICULTY, difficulty)) difficulty = 'normal';
  if (!Object.hasOwn(NEEDLES, needle)) needle = 'darner';
  knots = difficulty === 'normal' ? clamp(Math.floor(knots) || 0, 0, KNOTS.length) : 0;
  doll = openDoll(meta, doll);
  const kit = DOLLS[doll].kit;
  if (tutorial) { difficulty = 'normal'; needle = ''; knots = 0; }
  if (NEEDLES[needle]?.kit !== kit || !openTool(meta, needle)) needle = Object.values(NEEDLES).find((n) => n.kit === kit).id;
  const hp = Math.max(1, DIFFICULTY[difficulty].hp + DOLLS[doll].hearts - (knots >= 5 ? 1 : 0)), charges = DOLLS[doll].charges;
  const s = {
    seed, tutorial: !!tutorial, lesson: null, assist, difficulty, knots, needleId: needle, dollId: doll, kitId: kit, story: story ?? DOLLS[doll].story, kit: null, time: 0, phase: 'playing', chapter: 0, dream: '', danger: false, route: [], routeChoices: [],
    arena: 0, fighting: false, layout: null, layoutId: 0, rule: null,
    player: { x: 0, z: 0, vx: 0, vz: 0, facing: Math.PI, moving: false, hp, maxHp: hp, winks: PLAYER.winks, dashCd: 0, dashCdMax: PLAYER.dashCd, dashCharges: charges, dashChargesMax: charges,
      dashing: false, invuln: 0, zipping: false, throwCd: 0, aimX: 0, aimZ: -1 },
    needle: { active: false, x: 0, y: 0.9, z: 0, dx: 0, dz: -1, returning: false, lane: 0 },
    thread: { ids: [], max: THREAD.max, t: 0, duration: THREAD.duration, pulling: false },
    enemies: [], props: [], shots: [], hazards: [], pickups: [], helpers: [], extras: [], boss: null, decoy: null, // what enemies go after instead of the player
    keepsakes: [], charms: [], choices: [], rerolls: 2, sets: { felt: 0, paper: 0, wood: 0, brass: 0 }, beads: 0, shop: null, encounter: null,
    stats: { kills: 0, damage: 0, damageTaken: 0, bestPull: 0, pulls: 0, winksLost: 0, byKeepsake: {} },
    times: {}, // how long each map took, once its guardian is down: { dream: { t, was } }, was: the best before this run
    slain: [], memories: [], // guardians beaten and memories found this run
    memory: null, ending: null,
    events: [],
    // Private to the simulation.
    _rng: (seed ^ 0x5e1fa6e) | 0, _uid: 0, _lv: {}, _keep: {}, _raise: false, _opening: false, _meta: normaliseMeta(meta), _pool: new Set(DOLLS[doll].perks), _bagT: [], _dreams: openDreams(meta), _fused: new Set(), _soft: 0, _stops: { shop: 0, encounter: 0 }, _met: [],
    _winksBought: 0, _reward: null, _next: null, _push: { x: 0, z: 0 }, _draw: { x: 0, z: 0 }, _dash: { x: 0, z: 0, t: 0 }, _slide: { x: 0, z: 0 }, _shoved: new Set(), _zip: null, _flight: null,
    _bendSide: 1, _pull: null, _pullBuf: 0, _throwBuf: 0, _throwWas: false, _throwFace: 0, _folded: false, _slamming: false, _echo: null, _mendCd: 0, _spool: 0, _burn: 0, _lined: 0,
    _groups: [], _groupAge: 0, _groupSize: 0, _cushionT: [], _cleared: 0, _wait: 0, _ruleTime: 0, _from: 0, _dreamRule: null, _visitedRules: [], _busy: 0, _maxBusy: 2,
  };
  s.kit = createKit(s);
  if (tutorial) loadLesson(s); else { loadChapter(s, 0, dreamsOf(s, 0)[0]); openingGift(s); }
  return s;
}

export function step(s, input, dt) {
  if (s.phase !== 'playing') return;
  s.time += dt;
  s._from = s.events.length;
  // Held Breath: the rest of the world slows when the doll is nearly gone.
  const hush = charm(s, 'hush') && s.player.hp <= 2 ? dt * 0.75 : dt, slow = hush * (s.kit?.world ?? 1); // and while the cat takes aim
  updateRule(s, dt);
  updateDoll(s, input, dt);
  if (s.kit) updateKit(s, input, dt); else { updateNeedle(s, dt); updateThread(s, dt); }
  for (const e of s.enemies) {
    if (e.marked > 0) e.marked -= slow;
    if (e._sealed > 0) e._sealed -= slow;
    if (e._flat > 0) e._flat -= slow;
    if (e._stuck > 0) e._stuck -= slow;
  }
  updateExtras(s, dt);
  updateHelpers(s, dt * (1 + 0.1 * charm(s, 'wellwound')));
  updateEnemies(s, slow);
  updateShots(s, dt, slow * (1 - 0.15 * charm(s, 'syrup')));
  updateHazards(s, slow);
  updateCushions(s, dt);
  updatePickups(s, dt);
  if (s.tutorial) updateLesson(s, dt); else updateJourney(s, dt);
}

export function formatTime(seconds) {
  const t = Math.max(0, Math.floor(seconds || 0));
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}
