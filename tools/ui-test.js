// Throwaway page for looking at the UI without the game: ui-test.html?s=hud (see SCREENS).
import { createUI } from '../src/ui/index.js';
import { createAudio } from '../src/ui/audio.js';
import { MEMORIES } from '../src/story.js';
import { CHARMS, DOLLS, DREAMS, FUSIONS, NEEDLES, UNLOCKS } from '../src/sim/index.js';

const log = [];
const charms = Object.values(CHARMS), fusions = Object.values(FUSIONS), dreams = Object.values(DREAMS);
const middle = dreams.filter((d) => !['quilt', 'eyelid'].includes(d.id));
const bargain = charms.find((c) => c.cost) ?? charms[0];
const offer = (c, extra = {}) => ({ ...c, level: 1, isNew: true, fusion: false, fusesWith: [], ...extra });

export function mockState(over = {}) {
  const arenas = [0, 1, 2, 3].map((i) => ({ x: 0, z: -40 * i, radius: 14, cleared: i < 1 }));
  arenas.push({ x: 40, z: -40, radius: 13, cleared: false, side: true });
  return {
    seed: 1, difficulty: 'normal', time: 341, phase: 'playing', chapter: 1, dream: middle[0].id, route: ['quilt', middle[0].id],
    routeChoices: [], arena: 1, fighting: true, layoutId: 2,
    layout: { arenas, decor: [], bridges: [{ x1: 0, z1: -14, x2: 0, z2: -26, width: 4, open: 1 }, { x1: 14, z1: -40, x2: 27, z2: -40, width: 4, open: 0, side: true }] },
    rule: { id: middle[0].rule, t: 0.4, active: false, warn: false, dx: 1, dz: 0, x: 0, z: 0, radius: 5 },
    player: { x: 0, z: 0, vx: 0, vz: 0, facing: 0, moving: false, hp: 3, maxHp: 5, winks: 2, dashCd: 0.5, dashCdMax: 1.2, dashing: false, invuln: 0 },
    needle: { active: false }, thread: { ids: [4, 5], max: 4, t: 4, duration: 6, pulling: false },
    enemies: [{ uid: 4, type: 'button', x: 1, z: 1 }, { uid: 5, type: 'moth', x: 2, z: 1 }], props: [{ uid: 9, kind: 'button', x: 0, z: 0 }],
    shots: [], hazards: [], pickups: [], boss: null,
    charms: charms.slice(0, 6).map((c, i) => ({ id: c.id, level: i === 1 && c.max > 1 ? 2 : 1 })), choices: [], rerolls: 2, beads: 34,
    sets: { felt: 1, paper: 2, wood: 0, brass: 4 }, needleId: Object.keys(NEEDLES)[0], dollId: 'cloth', knots: 3, shop: null, encounter: null,
    stats: { kills: 40, damage: 900, damageTaken: 5, bestPull: 6, pulls: 50, winksLost: 1 }, events: [], ...over,
  };
}
const meta = { v: 1, runs: 9, wins: 2, knots: 2, unlocked: UNLOCKS.filter((_, i) => i % 2 === 0).map((u) => u.id), seen: [], bestPull: 5, bestTime: 922, farthest: 4, winsWith: ['cloth'], slain: [] };
const fresh = { v: 1, runs: 0, wins: 0, knots: 0, unlocked: [], seen: [], bestPull: 0, bestTime: null, farthest: 0, winsWith: [], slain: [] };
const boss = { uid: 77, type: 'heron', name: 'The Folded Heron', hp: 62, maxHp: 100, stagger: 0.55 };
const wares = () => [
  ...charms.slice(3, 6).map((c, i) => ({ kind: 'charm', ...c, price: 18 + i * 12, sold: i === 1 })),
  { kind: 'charm', ...bargain, price: 20, sold: false },
  { kind: 'heal', id: 'heal', name: 'A patch', desc: 'Mends two hearts.', icon: '🧵', price: 12, sold: false },
  { kind: 'wink', id: 'wink', name: 'A wink', desc: 'One more life, up to three.', icon: '😌', price: 60, sold: false },
];
const doors = () => [
  { ...middle[1], danger: false, reward: null, stop: 'shop' }, { ...middle[2], danger: true, reward: 'A rare charm at its guardian', stop: 'encounter' }];
const encounter = (result = null) => ({ id: 'x', title: 'A glove on the path', text: 'A single glove is lying on the path, palm up. It has been waiting for the other one for a long time. It asks if you have seen it.', result,
  options: [{ label: 'Leave it a bead', hint: 'Lose 10 beads. It may remember you.', enabled: true }, { label: 'Take a thread from its cuff', hint: 'Gain a paper charm, lose a heart', enabled: true }, { label: 'Tell it a wink', hint: 'You need two winks', enabled: false }] });

if (localStorage instanceof Storage) throw new Error('ui-test must not run against real storage');
let state = mockState(), live = false;
const ui = createUI(document.getElementById('ui'), new Proxy({}, { get: (_, name) => (...a) => {
  log.push([name, ...a]);
  if (name === 'onPreview') window.stage?.(a[0].doll);
  if (name === 'onBuy') { const it = state.shop.items[a[0]]; it.sold = true; state.beads -= it.price; }
  if (name === 'onChoose' || name === 'onRoute' || name === 'onLeaveStop') state.phase = 'playing';
  if (name === 'onReroll') { state.rerolls--; state.choices = [...state.choices].reverse(); }
  if (name === 'onEncounter') state.encounter.result = 'The glove closes round the bead. For a moment it looks like a hand again.';
} }), { display: window.testDisplay });
const game = (over, events = []) => { state = mockState(over); ui.showGame(); ui.update(state, events, 0.016); };

const SCREENS = {
  menu: () => ui.showMenu(meta),
  first: () => ui.showMenu(fresh),
  opening: () => ui.showMenu(fresh, 'title'),
  pick: () => ui.showMenu(meta, 'pick'),
  pickfirst: () => ui.showMenu(fresh, 'pick'),
  hud: () => { game(); ui.update(state, [], 7); },
  title: () => game(),
  boss: () => { game({ boss, arena: 3, rule: { ...mockState().rule, active: true, t: 0.9 } }); ui.update(state, [], 7); },
  low: () => { game({ boss, player: { ...mockState().player, hp: 1, winks: 1 }, rule: { ...mockState().rule, warn: true } }); ui.update(state, [], 7); ui.update(state, [{ type: 'wink' }], 0.1); },
  elite: () => { const l = mockState().layout; l.bridges[1].open = 0.5; l.arenas[1].cleared = true; game({ layout: l, fighting: false }); ui.update(state, [], 0.7); },
  teach: () => { game({ chapter: 0, dream: 'quilt', route: ['quilt'], arena: 0, rule: { id: null }, layout: { ...mockState().layout, arenas: mockState().layout.arenas.map((a) => ({ ...a, cleared: false })) }, charms: [], sets: {}, thread: { ids: [], max: 3, t: 0, duration: 6 } }); ui.update(state, [], 5); },
  charm: () => game({ phase: 'charm', choices: [offer(charms[0], { isNew: false, level: 2 }), offer(charms.find((c) => c.family === 'brass') ?? charms[1], { rare: true, fusesWith: [charms[2].id] }), offer(bargain)] }),
  fusion: () => game({ phase: 'charm', sets: { felt: 1, paper: 1, wood: 1, brass: 3 }, choices: [offer(fusions[0], { fusion: true }), offer(charms.find((c) => c.family === 'paper') ?? charms[1]), offer(charms.at(-1))], rerolls: 0 }),
  route: () => game({ phase: 'route', routeChoices: doors() }),
  shop: () => game({ phase: 'shop', shop: { items: wares() } }),
  encounter: () => game({ phase: 'encounter', encounter: encounter() }),
  result: () => game({ phase: 'encounter', encounter: encounter('The glove closes round the bead. For a moment it looks like a hand again.') }),
  pause: () => { game(); ui.showPause(true); },
  won: () => { const s = mockState({ phase: 'won', chapter: 4, route: ['quilt', ...middle.slice(0, 3).map((d) => d.id), 'eyelid'], time: 873 }); ui.showEnd(s, { meta: { ...meta, wins: 3, bestTime: 873, bestPull: 6 }, prev: meta, unlocked: UNLOCKS.slice(0, 2).map((u) => ({ ...u, desc: CHARMS[u.id]?.desc ?? NEEDLES[u.id]?.desc ?? '' })) }); },
  lost: () => { const s = mockState({ phase: 'lost' }); ui.showEnd(s, { meta, prev: { ...meta, farthest: 0 }, unlocked: [] }); },
};
const prize = (n) => UNLOCKS.filter((u) => u.kind === 'doll' || u.kind === 'dream').slice(0, n);
const rules = { page: { dx: 1, dz: 0 }, ice: { active: true, dx: 0.7, dz: -0.7 }, keys: { lanes: [] }, train: { width: 3, u: 0 } };
for (const [id, extra] of Object.entries(rules)) for (const mode of ['', 'warn', 'on']) {
  SCREENS[id + mode] = () => { const d = dreams.find((x) => x.rule === id); game({ dream: d.id, route: ['quilt', d.id], dollId: 'crane',
    player: { ...mockState().player, dashCharges: 1, dashChargesMax: 2 },
    rule: { ...mockState().rule, id, t: 0.8, active: mode === 'on', warn: mode === 'warn', shaking: mode === 'on', ...extra } }); if (mode) ui.update(state, [], 7); };
}
SCREENS.prize = () => { const u = prize(1); ui.showEnd(mockState({ phase: 'lost' }), { meta, prev: meta, unlocked: [...u, ...UNLOCKS.filter((x) => x.kind === 'charm').slice(0, 1)] }); };
SCREENS.prizes = () => { ui.showEnd(mockState({ phase: 'won', chapter: 4, dollId: 'soldier', route: ['quilt', 'garden', 'globe', 'station', 'eyelid'] }), { meta, prev: meta, unlocked: [...prize(3), ...UNLOCKS.filter((x) => x.kind === 'charm').slice(0, 2)] }); };
SCREENS.newdoors = () => game({ phase: 'route', routeChoices: ['garden', 'globe'].map((id) => ({ ...DREAMS[id], danger: false, reward: null, stop: 'shop' })) });
SCREENS.newdoors2 = () => game({ phase: 'route', routeChoices: ['piano', 'station'].map((id) => ({ ...DREAMS[id], danger: true, reward: 'A rare charm at its guardian', stop: 'encounter' })) });
SCREENS.windfall = () => ui.showEnd(mockState({ phase: 'lost' }), { meta, prev: meta, unlocked: UNLOCKS });
const go = (name) => { ui.showPause(false); SCREENS[name](); };
const still = () => { document.getAnimations().forEach((a) => { try { a.finish(); } catch { a.cancel(); } }); return 1; };
// ?scene=1 draws the real menu scene behind the UI, as main.js does.
if (new URLSearchParams(location.search).get('scene')) try {
  const { createRenderer } = await import('../src/render/index.js');
  const canvas = Object.assign(document.createElement('canvas'), { id: "scene" });
  canvas.style.cssText = "position:fixed;inset:0;width:100%;height:100%";
  document.getElementById('game').replaceWith(canvas);
  const renderer = createRenderer(canvas);
  const { createGame } = await import('../src/sim/index.js');
  let scene;
  const stage = (doll = 'cloth') => { scene = createGame({ seed: 5, difficulty: 'normal', meta: { ...meta, unlocked: UNLOCKS.map((u) => u.id) }, doll }); renderer.reset(scene); renderer.setMenu(true); };
  stage();
  window.stage = stage;
  let last = performance.now();
  const frame = (now) => { requestAnimationFrame(frame); renderer.update(scene, [], Math.min(0.1, (now - last) / 1000), 1); last = now; };
  requestAnimationFrame(frame);
} catch (error) { console.error('scene unavailable', error); }
const found = ['theatre', 'musicbox', 'papersea', 'globe', 'letter'];
SCREENS.memory = () => game({ phase: 'charm', memory: { id: 'musicbox', isNew: true }, choices: [offer(charms[0]), offer(charms[1]), offer(charms[2])] });
SCREENS.quilt = () => { ui.showMenu({ ...meta, memories: found }); [...document.querySelectorAll('.sv-item')].find((b) => b.textContent.startsWith('Memories')).click(); };
SCREENS.quiltfull = () => { ui.showMenu({ ...meta, memories: Object.keys(MEMORIES) }); [...document.querySelectorAll('.sv-item')].find((b) => b.textContent.startsWith('Memories')).click(); };
SCREENS.ending = () => ui.showEnd(mockState({ phase: 'won', chapter: 4, ending: 'whole', memory: { id: 'eyelid', isNew: true }, route: ['theatre', 'piano', 'globe', 'letter', 'eyelid'] }), { meta: { ...meta, memories: [...found, 'piano', 'eyelid'] }, prev: { ...meta, memories: found }, unlocked: [] });
SCREENS.lesson = () => { game({ tutorial: true, dream: 'quilt', chapter: 0, route: ['quilt'], arena: 0, layout: { ...mockState().layout, arenas: [{ x: 0, z: 0, radius: 10 }, { x: 0, z: -30, radius: 10 }], bridges: [{ x1: 0, z1: -10, x2: 0, z2: -20, open: 0 }] }, rule: { id: null }, lesson: { step: 'throw' } }); };
SCREENS.spot = () => { game({ dream: 'theatre', chapter: 0, route: ['theatre'], rule: { ...mockState().rule, id: 'spot', active: true, t: 0 } }); };
// Keepsakes, drawn from the sim's definitions.
const keeps = () => Object.values(sim.KEEPSAKES ?? {});
const keep = (d, level) => ({ keepsake: true, id: d.id, name: d.name, icon: d.icon, desc: d.levels[level - 1], level, isNew: level === 1, family: null });
const carrying = (...levels) => ({ keepsakes: levels.map((level, i) => ({ id: keeps()[i].id, level })), stats: { ...mockState().stats, damage: 9400, byKeepsake: Object.fromEntries(levels.map((l, i) => [keeps()[i].id, 1830 - i * 700])) } });
SCREENS.keep = () => game({ phase: 'charm', chapter: 0, choices: keeps().slice(0, 3).map((d) => keep(d, 1)) });
SCREENS.keep2 = () => game({ phase: 'charm', ...carrying(2), choices: keeps().slice(3, 6).map((d) => keep(d, 1)) });
SCREENS.raise = () => game({ phase: 'charm', ...carrying(2, 1), choices: [offer(charms[0]), keep(keeps()[0], 3), offer(charms.find((c) => c.family === 'brass'))] });
SCREENS.raise5 = () => game({ phase: 'charm', ...carrying(4, 1), choices: [keep(keeps()[0], 5), offer(charms[0]), offer(charms[1])] });
SCREENS.keepshop = () => { const d = keeps()[1]; game({ phase: 'shop', ...carrying(2, 1), shop: { items: [...wares().slice(0, 3), { kind: 'keepsake', id: d.id, name: d.name, icon: d.icon, desc: d.levels[1], price: 16, sold: false }, ...wares().slice(4)] } }); };
SCREENS.keephud2 = () => { game({ ...carrying(3, 2) }); ui.update(state, [], 7); };
SCREENS.keephud = () => { game({ ...carrying(3) }); ui.update(state, [], 7); };
SCREENS.keeppause = () => { game({ ...carrying(3, 1) }); ui.showPause(true); };
SCREENS.keepend = () => ui.showEnd(mockState({ phase: 'lost', ...carrying(4, 3) }), { meta, prev: meta, unlocked: [] });
SCREENS.settings = () => { ui.showMenu(meta); [...document.querySelectorAll('.sv-item')].find((b) => b.textContent.startsWith('Settings')).click(); const tab = new URLSearchParams(location.search).get('tab'); if (tab) document.querySelectorAll('.sv-menu [role=tab]')[tab].click(); };
window.T = { still, go, ui, log, createAudio, mockState, SCREENS, get state() { return state; }, run(on) { live = on; } };
setInterval(() => { if (live) ui.update(state, [], 0.05); }, 50);
go(new URLSearchParams(location.search).get('s') || 'menu');
if (new URLSearchParams(location.search).has('still')) for (const ms of [0, 200, 600]) setTimeout(still, ms);

// Plays real runs through the sim with a cheating doll, feeding UI and audio the way main.js does.
import * as sim from '../src/sim/index.js';
window.T.play = async (seed, { until, max = 400, doll = 'cloth' } = {}) => {
  const audio = createAudio(); audio.unlock();
  const s = sim.createGame({ seed, difficulty: 'normal', meta: { ...sim.newMeta(), unlocked: UNLOCKS.map((u) => u.id), seen: Object.keys(DREAMS) }, needle: 'darner', knots: 0, doll });
  const seenPhases = {}, texts = new Set(), types = new Set();
  ui.showPause(false); ui.showGame(); state = s;
  const frame = () => { const ev = s.events.splice(0); ev.forEach((e) => types.add(e.type)); ui.update(s, ev, 1 / 60); audio.update(s, ev, 1 / 60); const p = document.querySelector('.sv-prompt'); if (!p.hidden) texts.add(p.textContent); };
  for (let i = 0; i < max * 60 && !['won', 'lost'].includes(s.phase); i++) {
    if (i % 600 === 0) await new Promise((r) => setTimeout(r));
    seenPhases[s.phase] = (seenPhases[s.phase] || 0) + 1;
    frame();
    if (until?.(s)) break;
    if (s.phase === 'playing') {
      s.player.hp = s.player.maxHp;
      if (s.fighting && i % 30 === 0) for (const e of s.enemies) e.hp = Math.min(e.hp, 1);
      const side = s.layout.arenas[4] && !s.layout.arenas[4].cleared && s.layout.bridges.find((b) => b.side)?.open === 1;
      const br = s.layout.bridges.find((b) => (side ? b.side : !b.side && b.open === 1 && !s.layout.arenas[b.to].cleared));
      const p = s.player, foe = s.enemies[0], tx = foe?.x ?? p.x, tz = foe?.z ?? p.z;
      if (!s.fighting && br) { const a = s.layout.arenas[br.to]; p.x = a.x; p.z = a.z + 5; }
      sim.step(s, { mx: tx - p.x, mz: tz - p.z, ax: 0, az: 0, throw: s.fighting, pull: s.fighting && s.thread.ids.length > 1, dash: false }, 1 / 60);
    } else if (s.phase === 'charm') sim.chooseCharm(s, 0);
    else if (s.phase === 'route') sim.chooseRoute(s, 1);
    else if (s.phase === 'shop') { sim.buyItem(s, 0); frame(); sim.leaveStop(s); }
    else if (s.phase === 'encounter') { sim.chooseEncounter(s, s.encounter.options.findIndex((o) => o.enabled)); frame(); sim.leaveStop(s); }
  }
  frame();
  return { phase: s.phase, chapter: s.chapter, arena: s.arena, time: s.time | 0, seenPhases, texts: [...texts], types: [...types].join(' ') };
};

// The lesson, played by hand-written moves. Returns each step with the prompts shown during it.
window.T.lesson = async () => {
  const audio = createAudio(); audio.unlock();
  const s = sim.createGame({ seed: 3, meta: sim.newMeta(), tutorial: true }), shown = {};
  ui.showPause(false); ui.showGame(); state = s;
  for (let i = 0; i < 240 * 60 && s.phase === 'playing'; i++) {
    if (i % 600 === 0) await new Promise((r) => setTimeout(r));
    const ev = s.events.splice(0); ui.update(s, ev, 1 / 60); audio.update(s, ev, 1 / 60);
    const el = document.querySelector('.sv-prompt');
    if (!el.hidden) (shown[s.lesson.step] ??= new Set()).add(el.textContent);
    const p = s.player, step = s.lesson.step, a = s.layout.arenas[step === 'dash' || step === 'hare' ? 1 : 0];
    const button = s.props.filter((x) => x._arena === s.arena || x._arena === undefined)[0], foe = s.enemies[0];
    const aim = (step === 'button' || step === 'hare') && s.thread.ids.length && button ? button : foe ?? button ?? p;
    if (step === 'hare' && s.boss) for (const e of s.enemies) e.hp = Math.min(e.hp, 1);
    const wx = step === 'walk' ? 1 : step === 'dash' && s.arena === 0 ? a.x - p.x : 0, wz = step === 'dash' && s.arena === 0 ? a.z - p.z : 0;
    const max = step === 'button' || step === 'hare' ? s.thread.ids.includes(button?.uid) && s.thread.ids.length > 1 : s.thread.ids.length > 1;
    sim.step(s, { mx: wx, mz: wz, ax: aim.x - p.x, az: aim.z - p.z, throw: i % 40 < 30, pull: max && i % 90 === 0, dash: false }, 1 / 60);
  }
  return { phase: s.phase, step: s.lesson.step, time: s.time | 0, shown: Object.fromEntries(Object.entries(shown).map(([k, v]) => [k, [...v]])) };
};

// Renders music and effects offline and measures them, since nobody here can listen.
window.T.measure = async (label, make, seconds = 12) => {
  const rate = 22050, context = new OfflineAudioContext(2, seconds * rate, rate), audio = createAudio({ context });
  audio.unlock(); audio.setVolume(1); audio.setMusic(1);
  let errors = 0;
  for (let k = 0; k * 0.05 < seconds - 0.1; k++) context.suspend(k * 0.05).then(() => {
    try { const { state: s, events = [] } = make(k * 0.05, k); audio.update(s, events, 0.05); } catch (e) { errors++; console.error(label, e); }
    context.resume();
  });
  const data = (await context.startRendering()).getChannelData(0);
  let peak = 0, sum = 0, bad = 0;
  for (const v of data) { if (!Number.isFinite(v)) bad++; peak = Math.max(peak, Math.abs(v)); sum += v * v; }
  return { label, peak: +peak.toFixed(3), rms: +Math.sqrt(sum / data.length).toFixed(4), bad, errors };
};
