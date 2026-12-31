import {
  createGame, step, chooseCharm, chooseRoute, rerollCharms, buyItem, leaveStop, chooseEncounter,
  normaliseMeta, applyRun, keepTimes, autoAttack, DOLLS,
} from './sim/index.js';
import { dreamsOf } from './sim/journey.js';
import { createRenderer } from './render/index.js';
import { createUI } from './ui/index.js';
import { createAudio } from './ui/audio.js';
import { createInput } from './input.js';
import { createCursor } from './cursor.js';
import { createDisplay } from './display.js';

const DT = 1 / 60;
const MAX_STEPS = 5;
const END_DELAY = { won: 6, lost: 1.8 };

const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(`selvage.${key}`)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(`selvage.${key}`, JSON.stringify(value)); } catch { /* storage unavailable */ } },
};

// Building the scene holds the page for a moment, so let the still behind it be painted first.
await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));

const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const audio = createAudio();
const cursor = createCursor();
const display = createDisplay();

const VEIL_MS = 280;
let mode = 'menu'; // menu | game | paused | ended
const TOUCH = { lines: ['Paint', 'Set off'], dough: ['Dough', 'Pin'], mop: ['Mop', 'Shock'], cab: ['Drive', 'Brake'], cables: ['Plug in', 'Ring'], bubble: ['Bubble', 'Pop'], cast: ['Cast', 'Reel in'], ring: ['Ring', 'Whistle'], shells: ['Shell', 'Throw it'], streams: ['Pour', 'Surge'], sew: ['Stitch', 'Pull'], fold: ['Fold', 'Away'], beam: ['Shine', 'Shut'], guard: ['Guard', 'Dare'], tilt: ['Tip', 'Turn over'], swing: ['Whirl', 'Take'], roll: ['Roll', 'Hug'], fetch: ['Throw', 'Bark'], hunt: ['Crouch', 'Bat'], burrow: ['Dig', 'Collapse'], squawk: ['Squawk', 'Repeat'], tail: ['Crack', 'Drop'], spear: ['Spear', 'Leap'], palms: ['Touch', 'Join'], phone: ['Snap', 'Throw'], giant: ['Fist', 'Wake'], star: ['Star', 'Collapse'] };
const PAUSABLE = new Set(['playing', 'charm', 'route', 'shop', 'encounter']);
let meta = normaliseMeta(store.get('meta', null));
let setup = { difficulty: 'normal', doll: 'cloth', needle: 'darner', knots: 0, ...store.get('setup', {}) };
const prefs = { volume: 0.8, mute: true, autopause: true, assist: 1, auto: false, hitStop: 1 };
let state = newGame();
let acc = 0, last = performance.now(), endTimer = 0;
const events = [];
let settling = true; // saved settings are being applied, not changed by hand
let freeze = 0, thaw = 0; // hit-stop: seconds left, and a short rest before the next
let shown = 0; // seconds of live scene drawn; the still gives way once it has settled

// Each way of fighting has a lesson. It plays once by itself before the first run with it; `replay` means it was asked for from the menu.
let replay = false;

function newGame(tutorial = false) {
  return createGame({ seed: (Math.random() * 2 ** 31) | 0, meta, ...setup, tutorial, assist: prefs.assist });
}

function endLesson() {
  meta = { ...meta, taught: true, learned: [...new Set([...meta.learned, state.kitId])] };
  store.set('meta', meta);
  through(() => { if (replay) menu('pick'); else begin(false); });
}

const ui = createUI(document.getElementById('ui'), {
  onStart({ tutorial = false, ...chosen }) {
    setup = { ...setup, ...chosen };
    store.set('setup', setup);
    replay = tutorial;
    through(() => begin(tutorial || !meta.learned.includes((DOLLS[setup.doll] ?? DOLLS.cloth).kit)));
  },
  onSkipLesson() { if (state.tutorial) endLesson(); },
  onRoom: (view) => renderer.setRoom(view),
  onPoint: (x, y) => renderer.toyAt(x, y),
  onSound(name) { audio.unlock(); audio.menu(name); },
  music: { listen(id) { audio.unlock(); audio.listen(id); }, hold: audio.hold, seek: audio.seek, track: audio.track, length: audio.length, recorded: audio.recorded, levels: audio.levels },
  onChoose(i) { chooseCharm(state, i); },
  onRoute: (i) => { choose(i); },
  onBuy(i) { buyItem(state, i); },
  onLeaveStop: () => { onward(); },
  onEncounter(i) { chooseEncounter(state, i); },
  onReroll() { rerollCharms(state); },
  onResume() { if (mode === 'paused') setPaused(false); },
  onRestart() { through(() => begin(!!state.tutorial)); },
  onQuit(page) { through(() => menu(page)); },
  onSetting: applySetting,
}, { display });
setTimeout(() => { settling = false; });

const input = createInput(canvas, {
  aimFrom: (x, y) => renderer.aimFromScreen(x, y, state),
  isPlaying: () => mode === 'game' && state.phase === 'playing',
  onPause() {
    if (mode === 'paused') setPaused(false);
    else if (mode === 'game' && PAUSABLE.has(state.phase)) setPaused(true);
  },
});

function applySetting(key, value) {
  if (key === 'volume') { prefs.volume = value; audio.setVolume(value); }
  else if (key === 'effects') audio.setEffects?.(value);
  else if (key === 'mute' || key === 'autopause' || key === 'auto') prefs[key] = value;
  else if (key === 'assist') { prefs.assist = value === 'off' ? 0 : 1; state.assist = prefs.assist; }
  else if (key === 'cursor') cursor.setSize(value);
  else if (key === 'keys') input.setKeys(value);
  else if (key === 'sharpness') renderer.setSharpness?.(value);
  // At start-up the Mac window has already restored its own size, and windowed is where it begins.
  else if (key === 'size') { if (!settling) display.setSize(value); }
  else if (key === 'screen') { if (!settling || (value === 'full' && display.native)) display.setFull(value === 'full'); }
  else if (key === 'music') audio.setMusic(value);
  else if (key === 'soundtrack') audio.setSoundtrack(value);
  else if (key === 'quality') renderer.setQuality(value);
  else if (key === 'trip') renderer.setTrip(value);
  else if (key === 'shake') { prefs.hitStop = Number(value); renderer.setShake(value); }
}

// Every change of place happens behind a dark cloth, which also hides the moment a new dream takes to build.
let passing = false;
function through(change) {
  if (passing) return;
  passing = true;
  ui.veil(true);
  setTimeout(() => {
    ui.curtain.drop(); held = false;
    change();
    // Two frames: one to build the new place, one to show it.
    requestAnimationFrame(() => requestAnimationFrame(() => { ui.veil(false); passing = false; }));
  }, VEIL_MS);
}

// Between two maps hangs a curtain. It closes on the one that is over; the next is chosen in front of it, and it turns into that one's own.
let held = false, onto = null; // nothing moves until the curtain is half open; where the door that was chosen leads
const between = () => state.phase === 'route' || ((state.phase === 'shop' || state.phase === 'encounter') && !!state._next);
function drawCurtain() {
  const c = ui.curtain; if (passing || held) return;
  if (between()) { if (!c.down) { onto = null; const s = state; c.close(s.dream).then(() => { for (const r of s.routeChoices ?? []) setTimeout(() => { if (state === s) c.ready(r.id); }, 60); }); } }
  else if (c.down && !c.busy) c.open();
}
async function choose(i) {
  const s = state, r = s.phase === 'route' && s.routeChoices[i]; if (!r || held || ui.curtain.busy) return;
  held = true; audio.menu('page'); await ui.curtain.change(r.id); held = false; if (s !== state) return;
  onto = r.id; chooseRoute(s, i);
}
async function onward() {
  const s = state, c = ui.curtain; if (held || c.busy || !(s.phase === 'shop' || (s.phase === 'encounter' && s.encounter.result !== null))) return;
  held = true; const next = onto ?? dreamsOf(s, s.chapter + 1)[0]; if (next && c.dream !== next) await c.change(next);
  if (s === state) { leaveStop(s); await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))); }
  if (s === state) { audio.menu('page'); setTimeout(() => { held = false; }, 700); await c.open(); }
  held = false;
}

function begin(tutorial) {
  audio.unlock();
  audio.setPaused(false);
  state = newGame(tutorial);
  acc = 0; endTimer = 0; events.length = 0;
  mode = 'game';
  // Touch buttons are named for what this doll does.
  TOUCH[state.kitId].forEach((word, i) => { document.getElementById(['throw', 'pull'][i]).textContent = word; });
  renderer.reset(state);
  renderer.setMenu(false);
  ui.showPause(false);
  ui.showGame();
  input.showTouch(true);
}

/** @param {'title'|'menu'|'pick'} page */
function menu(page = 'menu') {
  state = newGame();
  events.length = 0;
  mode = 'menu';
  audio.setPaused(false);
  renderer.reset(state);
  renderer.setMenu(true);
  input.showTouch(false);
  ui.showPause(false);
  ui.showMenu(meta, page);
}

function setPaused(on) {
  mode = on ? 'paused' : 'game';
  audio.setPaused(on);
  input.showTouch(!on);
  ui.showPause(on);
}

function finish() {
  if (state.tutorial) { endLesson(); return; }
  mode = 'ended';
  input.showTouch(false);
  const prev = meta;
  const result = applyRun(prev, state);
  meta = result.meta;
  store.set('meta', meta);
  ui.showEnd(state, { meta, prev, unlocked: result.unlocked });
}

/** A few still frames sell an impact. Off with camera shake off. */
function hitStop() {
  if (thaw > 0 || !prefs.hitStop) return;
  let hold = 0;
  for (const e of events) {
    if (e.type === 'slam' && e.count > 1 && !e.soft) hold = Math.max(hold, Math.min(0.085, 0.025 + e.count * 0.01 + (e.anchored ? 0.01 : 0)));
    else if (e.type === 'stitch' && e.first) hold = Math.max(hold, 0.018);
    else if (e.type === 'bossKill') hold = 0.16;
  }
  if (hold) { freeze = hold * prefs.hitStop; thaw = freeze + 0.14; }
}

// What the aim says: ready, wait, or this is the moment.
function aimState() {
  const k = state.kit;
  if (!k) return state.thread.ids.length >= state.thread.max ? 'full' : state.needle.active || state.player.throwCd > 0 ? 'waiting' : 'ready';
  switch (state.kitId) {
    case 'fold': return k.cd > 0 ? 'waiting' : k.page > 0 || k.glide > 0 ? 'full' : 'ready';
    case 'beam': return k.dim ? 'waiting' : k.hot > 0.75 || k.shut >= 1 ? 'full' : 'ready';
    case 'guard': return k.charge >= 0.99 ? 'full' : k.cd > 0 ? 'waiting' : 'ready';
    case 'tilt': return k.swing >= 1.5 && k.cd <= 0 ? 'full' : k.on && k.steady < 0.4 ? 'waiting' : 'ready';
    case 'swing': return k.held && k.held.kind !== 'bar' ? 'full' : 'ready';
    case 'fetch': return k.ball ? 'waiting' : k.streak >= 3 ? 'full' : 'ready';
    case 'hunt': return k.leap || (!k.low && k.breath < 0.2) ? 'waiting' : k.marks.length >= k.max ? 'full' : 'ready';
    case 'burrow': return k.under ? (k.dug > 9 ? 'full' : 'ready') : k.breath < 0.3 ? 'waiting' : 'ready';
    case 'squawk': return k.beat === null ? 'ready' : Math.abs(k.beat - k.gap) <= k.early ? 'full' : 'waiting';
    case 'spear': return k.leap || k.spear?.state === 'fly' || k.spear?.state === 'back' ? 'waiting' : k.spear || k.window > 0 ? 'full' : 'ready';
    case 'palms': return k.join > 0 ? 'waiting' : k.blooms > 0 ? 'full' : 'ready';
    case 'phone': return k.up ? (k.focus >= 1 ? 'full' : 'ready') : k.album.length ? 'full' : 'ready';
    case 'giant': return k.cd > 0 ? 'waiting' : k.step === 2 ? 'full' : 'ready';
    case 'star': return k.stars.some((s) => s.n >= 3) ? 'full' : k.cd > 0 ? 'waiting' : 'ready';
    case 'lines': return k.inside > 1 ? 'full' : k.cd > 0 ? 'waiting' : 'ready';
    case 'dough': return k.lumps.filter((q) => q.state === 'gold').length > 1 ? 'full' : k.lumps.length >= k.room ? 'waiting' : 'ready';
    case 'mop': return k.cd > 0 ? 'waiting' : k.linked >= 6 ? 'full' : 'ready';
    case 'cab': return k.rolling && k.meter >= 1 && k.stuck.length ? 'full' : !k.rolling && k.breath < 0.3 ? 'waiting' : 'ready';
    case 'bubble': return k.inside >= 3 || k.full ? 'full' : k.cd > 0 ? 'waiting' : 'ready';
    case 'cast': return k.on && k.taut ? 'full' : k.hooks.length >= k.max ? 'waiting' : 'ready';
    case 'ring': return k.hand < 1 ? 'waiting' : k.out >= 2 ? 'full' : 'ready';
    case 'shells': return !k.shell ? 'waiting' : k.wear >= 0.7 ? 'full' : 'ready';
    case 'streams': return k.cd > 0 ? 'waiting' : k.swept > 1 || k.whirls.length ? 'full' : 'ready';
    case 'cables': return k.call > 0 ? 'waiting' : k.line.length >= Math.min(4, k.max) ? 'full' : 'ready';
    case 'tail': return k.grown < 1 || k.crack ? 'waiting' : k.run >= 3 ? 'full' : 'ready';
    default: return k.rolling && k.stuck.length >= k.hold ? 'full' : k.cd > 0 ? 'waiting' : 'ready';
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  const cmd = (import.meta.env.DEV && window.__drive?.(state)) || input.poll();
  const frozen = mode === 'game' && state.phase === 'playing' && freeze > 0;
  freeze = Math.max(0, freeze - dt);
  thaw = Math.max(0, thaw - dt);

  if (mode === 'game') {
    if (state.phase === 'playing' && !frozen && !held) {
      acc = Math.min(acc + dt, DT * MAX_STEPS);
      while (acc >= DT && state.phase === 'playing') {
        step(state, prefs.auto ? autoAttack(state, { ...cmd }, DT) : cmd, DT);
        input.consumeEdges();
        acc -= DT;
      }
    } else if (state.phase === 'won' || state.phase === 'lost') {
      endTimer += dt;
      if (endTimer >= (state.tutorial ? 1.8 : END_DELAY[state.phase] + (state.phase !== 'won' ? 0 : state.story === 'shift' || state.story === 'tide' ? 7 : state.kitId !== 'sew' ? 1.5 : 0))) finish();
    }
  }
  if (mode === 'game') drawCurtain();
  events.length = 0;
  for (const e of state.events) events.push(e);
  if (state.events.some((e) => e.type === 'memory')) { meta = keepTimes(meta, state); store.set('meta', meta); } // a guardian is down: its time counts even if the run is left
  state.events.length = 0;
  if (mode === 'game') hitStop();

  if (mode !== 'game' || state.phase !== 'playing') cursor.show('menu');
  else cursor.show(aimState());

  renderer.update(state, events, frozen ? 0 : dt, acc / DT);
  if (shown < 1.2) {
    shown += dt;
    if (shown >= 1.2) { document.body.classList.add('ready'); window.__sceneReady = Math.round(performance.now()); }
  }
  if (mode !== 'menu') ui.update(state, events, dt);
  audio.update(mode === 'menu' ? null : state, events, dt);
}

addEventListener('blur', () => {
  if (prefs.mute) audio.setVolume(0);
  if (prefs.autopause && mode === 'game' && PAUSABLE.has(state.phase)) setPaused(true);
});
addEventListener('focus', () => audio.setVolume(prefs.volume));
addEventListener('resize', () => renderer.resize());
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'game' && PAUSABLE.has(state.phase)) setPaused(true);
});
addEventListener('pointerdown', () => audio.unlock(), { once: true });
addEventListener('keydown', () => audio.unlock(), { once: true });

if (import.meta.env.DEV) window.__game = { get state() { return state; }, get mode() { return mode; }, step, chooseCharm, chooseRoute };

menu('title');
requestAnimationFrame(frame);
