import { glyph } from './glyphs.js';
import './style.css';
import { DOLLS, DREAMS, KEEPSAKES, NEEDLES, formatTime, setsFor } from '../sim/index.js';
import { createTeacher } from './teach.js';
import { createMenu } from './menu.js';
import { FAMILIES, beadCount, buildSummary, charmCard, charmDef, encounterOption, keepsakeRows, keepsakeSlots, material, routeDoor, shopItem } from './overlays.js';
import { actOf, createQuilt, memorySquare } from './memories.js';
import { DOLL_STORIES, MEMORIES, STORIES, STORY } from '../story.js';

const tale = (s) => STORIES[s?.story] ?? STORY; // the story being played
/** How long this map took, and how that compares with the best this doll has done on it: [time, note, is it a record]. */
function timeOn(s, id) {
  const q = s.times?.[id]; if (!q) return [];
  const diff = q.was === null ? 0 : Math.round(q.was - q.t);
  return [formatTime(q.t), q.was === null ? 'first time' : diff > 0 ? `${formatTime(diff)} quicker` : `best ${formatTime(q.was)}`, q.was === null || diff > 0];
}
const bestOn = (s, id) => { const t = s._meta?.times?.[id]?.[s.dollId]; return t ? `${DOLLS[s.dollId].name}'s best, ${formatTime(t)}` : null; };
const dreamTale = (id) => STORIES[DREAMS[id]?.story] ?? STORY, dollTale = (id) => STORIES[DOLLS[id]?.story] ?? STORY; // the story a prize belongs to
import { createSettings } from './settings.js';
import { createCurtain } from './curtain.js';
import { h, icons } from './dom.js';
import { controlRows, createGauge, kitOf, kitWords, ruleTextFor, touchControls } from './kits.js';

// Which keepsake a helper's blow belongs to, where the names differ.
const KEEPER = { pins: 'tin', flame: 'stub', boat: 'boats', web: 'spider', mouse: 'mice', dart: 'darts', star: 'stars', moth: 'moths', wax: 'seal', ball: 'cannon' };
const LOCK_MS = 250; // overlays ignore input this long, so a held click cannot choose

// [resting, warning, active]
const RULE_LABELS = {
  tide: ['The tide is out', 'A wave is folding', 'The wave is pushing'],
  beat: ['The tune is playing', 'The tune is slipping', 'The tune has caught'],
  pull: ['The moon is drifting', 'The moon is turning', 'The moon is pulling'],
  dark: ['The candles are steady', 'The light is sinking', 'It is dark'],
  ink: ['The page is dry', 'Ink is falling', 'The ink is wet'],
  page: ['The book lies open', 'A page is turning', 'The page has landed'],
  ice: ['The ground is ice', 'Someone lifts the globe', 'The globe is shaking'],
  keys: ['The keys are still', 'Some keys are glowing', 'The keys are striking'],
  train: ['The track is quiet', 'The lamps are flashing', 'The train is passing'],
  spot: ['Slam them in the limelight'],
};

const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(`selvage.${key}`)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(`selvage.${key}`, JSON.stringify(value)); } catch { /* storage unavailable */ } },
};

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const touch = matchMedia('(pointer: coarse)').matches;
const clamp01 = (v) => Math.max(0, Math.min(1, v || 0));

export function createUI(root, handlers, { display } = {}) {
  let screen = 'menu'; // menu | game | end
  let paused = false;
  let lockUntil = 0;
  let current = null; // latest state, for overlays and pause

  // Runs fn only when the value under key changes, so the DOM stays quiet.
  const seen = new Map();
  const when = (key, value, fn) => {
    if (seen.get(key) === value) return;
    seen.set(key, value);
    fn(value);
  };
  const show = (el, on) => { if (el.hidden === on) el.hidden = !on; };
  const blur = () => { if (root.contains(document.activeElement)) document.activeElement.blur(); };

  // ---------------------------------------------------------------- settings
  const settings = createSettings({ store, touch, display,
    onSetting: (key, value) => handlers.onSetting(key, value), onKeys: () => paintControls() });

  const key = (text) => h('kbd', {}, text);
  const controlsNow = (kit) => (touch
    ? h('p', { class: 'sv-controls' }, touchControls(kit))
    : h('dl', { class: 'sv-controls' }, ...[...controlRows(kit, (a) => key(settings.key(a))), ['Pause', key('Esc'), key(settings.key('pause'))]]
      .map(([name, ...how]) => h('div', {}, h('dt', {}, name), h('dd', {}, ...how)))));

  const pauseControls = h('div', { class: 'sv-controls-hold' });
  const paintControls = () => pauseControls.replaceChildren(controlsNow(kitOf(current?.dollId)));

  const quilt = createQuilt({ store });
  const menu = createMenu({ store, touch, quilt, settings, onStart: (setup) => handlers.onStart(setup), onRoom: (view) => handlers.onRoom?.(view),
    onPoint: (x, y) => handlers.onPoint?.(x, y), onSound: (name) => handlers.onSound?.(name), music: handlers.music, onQuit: display?.native ? () => display.quit() : null });

  // --------------------------------------------------------------------- hud
  const hearts = h('div', { class: 'sv-hearts' });
  const winks = h('div', { class: 'sv-winks' });
  const beads = h('div', { class: 'sv-purse' });
  const vitals = h('div', { class: 'sv-vitals' }, hearts, h('div', { class: 'sv-vitals-row' }, winks, beads));

  const slots = h('div', { class: 'sv-slots' });
  const threadLine = h('i', { class: 'sv-thread-line' });
  const thread = h('div', { class: 'sv-thread' }, icons.needle(), h('div', { class: 'sv-thread-run' }, threadLine, slots));
  const gauge = createGauge();
  const dashFill = h('i');
  const dashPips = h('span', { class: 'sv-dash-pips' });
  const dash = h('div', { class: 'sv-dash' }, dashFill, h('span', {}, 'Dash'), dashPips);

  const stops = Array.from({ length: Math.max(...Object.values(STORIES).map((q) => q.acts?.length ?? 0)) }, () => h('span', { class: 'sv-stop' }));
  // Index 4 is the optional side arena; it hangs below the main thread.
  const knots = [0, 1, 2, 3, 4].map((i) => h('i', { class: `sv-knot${i === 3 ? ' big' : i === 4 ? ' side' : ''}` }));
  const clock = h('time', { class: 'sv-clock' }, '00:00');
  const map = h('div', { class: 'sv-map' }, h('div', { class: 'sv-stops' }, ...stops),
    h('div', { class: 'sv-arenas' }, h('div', { class: 'sv-knots' }, ...knots), clock));

  const bossName = h('div', { class: 'sv-boss-name' });
  const bossHp = h('i', { class: 'sv-boss-hp' });
  const bossLag = h('i', { class: 'sv-boss-lag' });
  const bossStagger = h('i');
  const bossHint = h('p', { class: 'sv-boss-hint' });
  const boss = h('div', { class: 'sv-boss', hidden: true }, bossName,
    h('div', { class: 'sv-boss-bar' }, bossLag, bossHp), h('div', { class: 'sv-stagger' }, bossStagger), bossHint);

  const ruleIcon = h('span', { class: 'sv-rule-icon' });
  const ruleArrow = icons.arrow();
  const ruleText = h('span');
  const ruleFill = h('i');
  const rule = h('div', { class: 'sv-rule', hidden: true },
    h('div', { class: 'sv-rule-head' }, ruleIcon, ruleText, ruleArrow), h('div', { class: 'sv-rule-run' }, ruleFill));

  const keepRow = h('div', { class: 'sv-keep-row', hidden: true });
  const setRow = h('div', { class: 'sv-set-row' });
  const charmRow = h('div', { class: 'sv-charm-row' });
  const prompt = h('div', { class: 'sv-prompt', role: 'status', hidden: true });
  const cardAct = h('p', { class: 'sv-card-act' });
  const cardName = h('h2');
  const cardLine = h('p', { class: 'sv-card-line' });
  const cardRule = h('p', { class: 'sv-card-rule' });
  const cardBest = h('p', { class: 'sv-card-best' });
  const card = h('div', { class: 'sv-title-card', hidden: true }, cardAct, cardName, cardLine, cardRule, cardBest);
  const hurt = h('div', { class: 'sv-hurt' });
  // Pausing belongs to the lead's input, which listens for Escape; touch has no key, so press it for them.
  const pauseButton = touch ? h('button', { type: 'button', class: 'sv-pause-button', 'aria-label': 'Pause', onclick: () => {
    pauseButton.blur();
    dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' }));
  } }, h('i'), h('i')) : null;
  const hud = h('div', { class: 'sv-hud', hidden: true }, hurt, vitals, map, h('div', { class: 'sv-top' }, boss, rule), card,
    h('div', { class: 'sv-build' }, keepRow, setRow, charmRow), h('div', { class: 'sv-bottom' }, prompt, h('div', { class: 'sv-tools' }, thread, gauge.el, dash)), pauseButton);

  // ---------------------------------------------------------------- overlays
  const overlay = (name, ...children) => h('section', { class: 'sv-screen sv-overlay', hidden: true, 'aria-label': name }, ...children);

  const charmCards = h('div', { class: 'sv-cards' });
  const rerollButton = h('button', { type: 'button', class: 'sv-label', onclick: () => reroll() });
  const charmTitle = h('h2');
  const charmLine = h('p', { class: 'sv-route-line' });
  const charmOverlay = overlay('Choose a charm', charmTitle, charmLine, charmCards, rerollButton);

  const doors = h('div', { class: 'sv-doors' });
  const routeTitle = h('h2');
  const routeLine = h('p', { class: 'sv-route-line' });
  const routeTime = h('p', { class: 'sv-route-time' });
  const routeOverlay = overlay('Choose the next dream', routeTime, routeTitle, routeLine, doors);

  // What a fallen guardian was keeping. It comes before anything else, and waits to be read.
  const memoryHead = h('p', { class: 'sv-memory-head' });
  const memoryHold = h('div', { class: 'sv-memory-hold' });
  const memoryOverlay = overlay('A memory', memoryHead, memoryHold,
    h('button', { type: 'button', class: 'sv-label sv-primary', onclick: () => endMemory() }, 'Keep it', touch ? null : key('Enter')));
  let memoryRead = null;
  const memoryKey = (s) => `${s.chapter}.${s.memory.id}`;
  const remembering = (s) => !!MEMORIES[s?.memory?.id] && ['charm', 'route', 'shop', 'encounter'].includes(s.phase) && memoryRead !== memoryKey(s);
  function endMemory() {
    if (!remembering(current) || paused || screen !== 'game' || performance.now() < lockUntil) return;
    memoryRead = memoryKey(current);
    lock();
  }

  const wares = h('div', { class: 'sv-wares' });
  const purse = h('span');
  const shopOverlay = overlay('Shop', h('h2', {}, 'A stall by the path'), h('p', { class: 'sv-purse-line' }, 'You carry ', purse), wares,
    h('button', { type: 'button', class: 'sv-label sv-primary', onclick: () => leave() }, 'Walk on', touch ? null : key('Enter')));

  const meetTitle = h('h2');
  const meetText = h('p', { class: 'sv-meet-text' });
  const meetOptions = h('div', { class: 'sv-options' });
  const meetOverlay = overlay('Encounter', h('div', { class: 'sv-paper sv-sheet sv-meet' }, meetTitle, meetText, meetOptions));

  const canAct = (phase) => current?.phase === phase && !remembering(current) && !paused && screen === 'game' && performance.now() >= lockUntil;
  const lock = () => { lockUntil = performance.now() + LOCK_MS; };
  function pickCharm(i) {
    if (!canAct('charm') || !current.choices[i]) return;
    lock(); handlers.onChoose(i);
  }
  function pickRoute(i) {
    if (!canAct('route') || !current.routeChoices[i]) return;
    lock(); handlers.onRoute(i);
  }
  function reroll() { if (canAct('charm') && current.rerolls > 0) handlers.onReroll(); }
  function buy(i) {
    const item = canAct('shop') && current.shop?.items[i];
    if (item && !item.sold && item.price <= current.beads) handlers.onBuy(i);
  }
  function meet(i) {
    const e = canAct('encounter') && current.encounter;
    if (e && !e.result && e.options[i] && e.options[i].enabled !== false) handlers.onEncounter(i);
  }
  function leave() {
    if (!canAct('shop') && !(canAct('encounter') && current.encounter?.result)) return;
    lock(); handlers.onLeaveStop();
  }

  // Each phase has a signature; a new one redraws, an empty one hides.
  const offers = [
    [memoryOverlay, (s) => remembering(s) && memoryKey(s), (s) => {
      const act = actOf(s.memory.id, s.chapter);
      memoryHead.replaceChildren(h('b', {}, s.memory.isNew ? tale(s).words.square : 'A memory you know'), act ? `${act.name}. ${act.when}.` : '');
      memoryHold.replaceChildren(memorySquare(s.memory.id, s.memory.isNew ? 'big fresh' : 'big'));
      lock();
    }],
    [charmOverlay, (s) => s.phase === 'charm' && `${s.chapter}.${s.arena}.${s.rerolls}.${s.choices.map((c) => c.id + c.level).join()}`, (s) => {
      const gift = s.choices.length > 0 && s.choices.every((c) => c.keepsake && c.isNew);
      charmTitle.textContent = !gift ? 'Choose a charm' : s.keepsakes?.length ? 'Choose a second keepsake' : 'Choose a keepsake';
      charmLine.textContent = 'It follows you and fights by itself. Nothing to press, nothing to aim.';
      show(charmLine, gift);
      charmCards.replaceChildren(...s.choices.map((c, i) => charmCard(c, i, s, touch, pickCharm)));
      const left = s.rerolls || 0;
      rerollButton.disabled = left <= 0;
      rerollButton.replaceChildren(left > 0 ? `Draw again, ${left} left` : 'No more draws', ...(touch || left <= 0 ? [] : [key('R')]));
      lock();
    }],
    [routeOverlay, (s) => s.phase === 'route' && `${s.chapter}.${s.routeChoices.map((c) => c.id).join()}`, (s) => {
      const act = tale(s).acts[s.chapter + 1];
      routeTitle.textContent = act?.name ?? 'Which dream next?';
      routeLine.textContent = act ? `${act.when}. ${act.line}` : '';
      doors.replaceChildren(...s.routeChoices.map((d, i) => routeDoor(d, i, touch, pickRoute, ruleTextFor(DREAMS[d.id] ?? d, kitOf(s.dollId)), bestOn(s, d.id))));
      const [time, note, record] = timeOn(s, s.dream);
      routeTime.replaceChildren(...(time ? [`${DREAMS[s.dream].name}, ${time} `, note ? h('small', { class: record ? 'record' : '' }, note) : ''] : []));
      lock();
    }],
    [shopOverlay, (s) => s.phase === 'shop' && !!s.shop && `${s.chapter}.${s.beads}.${s.shop.items.map((i) => i.id + i.price + !!i.sold).join()}`, (s, fresh) => {
      const at = [...wares.children].indexOf(document.activeElement);
      wares.classList.toggle('settled', !fresh);
      wares.replaceChildren(...s.shop.items.map((item, i) => shopItem(item, i, s, touch, buy)));
      purse.replaceChildren(beadCount(s.beads || 0));
      if (fresh) lock();
      else if (at >= 0) (wares.children[at].disabled ? wares.querySelector('button:not(:disabled)') ?? shopOverlay.lastChild : wares.children[at]).focus();
    }],
    [meetOverlay, (s) => s.phase === 'encounter' && !!s.encounter && `${s.chapter}.${s.encounter.id}.${s.encounter.result ?? ''}`, (s) => {
      const e = s.encounter;
      meetTitle.textContent = e.title;
      meetText.textContent = e.result ?? e.text;
      meetOptions.replaceChildren(...(e.result
        ? [h('button', { type: 'button', class: 'sv-label sv-primary', onclick: () => leave() }, 'Walk on', touch ? null : key('Enter'))]
        : e.options.map((o, i) => encounterOption(o, i, touch, meet))));
      lock();
    }],
  ];

  // ------------------------------------------------------------------- pause
  // Leaving a run asks twice, because it cannot be undone.
  function confirmButton(text, sure, action) {
    let armed = false, timer = 0;
    const button = h('button', { type: 'button', class: 'sv-label', onclick: () => {
      if (armed) { reset(); action(); return; }
      armed = true; button.textContent = sure(); button.classList.add('armed');
      timer = setTimeout(reset, 3500);
    } }, text);
    const reset = () => { clearTimeout(timer); armed = false; button.textContent = text; button.classList.remove('armed'); };
    return { button, reset };
  }
  const resumeButton = h('button', { type: 'button', class: 'sv-label sv-primary', onclick: () => handlers.onResume() }, 'Resume');
  const loss = () => (current?.tutorial ? 'Leave the lesson?' : 'Lose this run?');
  const restart = confirmButton('Start over', loss, () => handlers.onRestart());
  const quit = confirmButton('Menu', loss, () => handlers.onQuit());
  const skipButton = h('button', { type: 'button', class: 'sv-label', onclick: () => handlers.onSkipLesson() }, 'Skip the lesson');
  const pauseBuild = h('div', { class: 'sv-build-list' });
  const pauseSettings = h('div');
  const pause = overlay('Paused', h('div', { class: 'sv-paper sv-sheet sv-pause' },
    h('header', {}, h('h2', {}, 'Paused'), h('div', { class: 'sv-buttons' }, resumeButton, skipButton, restart.button, quit.button)),
    h('div', { class: 'sv-columns' },
      h('div', {}, pauseControls, h('h3', {}, 'What you carry'), pauseBuild),
      h('div', {}, h('h3', {}, 'Settings'), pauseSettings))));

  // --------------------------------------------------------------------- end
  const endTitle = h('h2');
  const endText = h('div', { class: 'sv-end-text' });
  const endMemories = h('div', { class: 'sv-end-memories' });
  const endRoute = h('ol', { class: 'sv-end-route' });
  const endStats = h('dl', { class: 'sv-end-stats' });
  const endBig = h('div', { class: 'sv-end-big' });
  const endKeep = h('div', { class: 'sv-end-keep' });
  const endNew = h('div', { class: 'sv-end-new' });
  const againButton = h('button', { type: 'button', class: 'sv-label sv-primary', onclick: () => handlers.onRestart() }, 'Play again');
  const otherButton = h('button', { type: 'button', class: 'sv-label', onclick: () => handlers.onQuit('pick') }, STORY.words.other);
  const end = overlay('End of the run', h('div', { class: 'sv-paper sv-sheet sv-end' }, endTitle, endText, endMemories, endBig, endRoute, endStats, endKeep, endNew,
    h('div', { class: 'sv-buttons' }, againButton, otherButton, h('button', { type: 'button', class: 'sv-label', onclick: () => handlers.onQuit() }, 'Menu'))));

  // A dark cloth between one place and the next.
  const veil = h('div', { class: 'sv-veil', 'aria-hidden': 'true' }), curtain = createCurtain(() => reduced.matches);

  root.classList.add('sv');
  root.append(hud, curtain.el, charmOverlay, routeOverlay, shopOverlay, meetOverlay, memoryOverlay, menu.el, pause, end, quilt.el, veil, settings.fps);

  function setScreen(next) {
    screen = next;
    quilt.close();
    show(menu.el, next === 'menu');
    show(end, next === 'end');
    show(hud, next === 'game');
    if (next !== 'game') for (const [el] of offers) show(el, false);
  }

  // ------------------------------------------------------------------- update
  const teacher = createTeacher({ touch, store, key: (action) => settings.key(action) });
  let caption = { text: '', left: 0 };
  let cardLeft = 0;
  let lastDream = null, sideSeen = null;
  const say = (text, seconds = 3) => { caption = { text, left: seconds }; };

  function updateVitals(state) {
    const p = state.player;
    when('hp', `${p.hp}/${p.maxHp}`, () => {
      while (hearts.children.length < p.maxHp) hearts.append(icons.heart());
      while (hearts.children.length > Math.ceil(p.maxHp)) hearts.lastChild.remove();
      [...hearts.children].forEach((el, i) => {
        const full = clamp01(p.hp - i);
        el.classList.toggle('lost', full <= 0);
        el.classList.toggle('half', full > 0 && full < 1);
      });
      hud.classList.toggle('low', p.hp > 0 && p.hp <= 1);
    });
    when('winks', p.winks, (n) => winks.replaceChildren(...Array.from({ length: Math.max(0, n) }, () => icons.wink())));
    when('beads', state.beads || 0, (n) => {
      beads.replaceChildren(beadCount(n));
      if (!reduced.matches && screen === 'game') beads.animate([{ scale: 1.25 }, { scale: 1 }], 220);
    });
  }

  function updateThread(state) {
    const t = state.thread, n = t.ids.length, kit = kitOf(state.dollId);
    when('kit', kit, () => { show(thread, kit === 'sew'); show(gauge.el, kit !== 'sew'); });
    if (kit !== 'sew') gauge.update(state, kit, when);
    when('threadMax', t.max, (max) => { slots.replaceChildren(...Array.from({ length: max }, () => h('i'))); seen.delete('stitches'); });
    when('stitches', n, () => {
      [...slots.children].forEach((el, i) => el.classList.toggle('on', i < n));
      thread.classList.toggle('live', n > 0);
    });
    when('threadLeft', Math.round((n ? clamp01(t.t / t.duration) : 0) * 100), (v) => { threadLine.style.transform = `scaleX(${v / 100})`; });
    when('fray', n > 0 && t.t < 1.5, (on) => thread.classList.toggle('fray', on));
    const ready = 1 - clamp01(state.player.dashCd / (state.player.dashCdMax || 1));
    const max = state.player.dashChargesMax ?? 1, charges = state.player.dashCharges ?? 0;
    when('dash', Math.round(ready * 40), (v) => { dashFill.style.transform = `scaleX(${v / 40})`; });
    when('dashReady', max > 1 ? charges > 0 : ready >= 1, (on) => dash.classList.toggle('ready', on));
    when('dashCharges', `${charges}/${max}`, () => {
      dash.classList.toggle('many', max > 1);
      dashPips.replaceChildren(...(max > 1 ? Array.from({ length: max }, (_, i) => h('i', { class: i < charges ? 'on' : '' })) : []));
    });
  }

  function updateMap(state) {
    const { arenas, bridges } = state.layout;
    when('map', `${state.chapter}|${state.route.join()}|${state.story}`, () => stops.forEach((el, i) => {
      el.hidden = i >= (tale(state).acts?.length ?? 5);
      const id = state.route[i];
      el.replaceChildren(id ? glyph(DREAMS[id]?.icon) : '');
      el.dataset.dream = id ?? '';
      el.className = `sv-stop ${i < state.chapter ? 'past' : i === state.chapter ? 'here' : 'ahead'}`;
    }));
    when('arenas', `${state.layoutId}|${state.arena}|${arenas.map((a) => +!!a.cleared).join('')}`, () => knots.forEach((el, i) => {
      show(el, !!arenas[i]);
      el.classList.toggle('done', !!arenas[i]?.cleared);
      el.classList.toggle('here', i === state.arena);
      if (i === 4) el.style.gridColumn = String((bridgeHost(state) ?? 1) + 1);
    }));
    when('clock', Math.floor(state.time), (s) => { clock.textContent = formatTime(s); });
    const side = bridges.find((b) => b.side);
    if (side?.open > 0 && sideSeen !== state.layoutId) {
      sideSeen = state.layoutId;
      if (arenas[4] && !arenas[4].cleared) say('A side ribbon has opened. A harder fight waits there, and a rare charm. You can walk past.', 6);
    }
  }
  // Which main arena the side bridge leaves from: the one whose edge its nearer end touches.
  function bridgeHost(state) {
    const { arenas, bridges } = state.layout;
    const b = bridges.find((x) => x.side);
    if (!b) return null;
    const gap = (a) => Math.min(Math.hypot(a.x - b.x1, a.z - b.z1), Math.hypot(a.x - b.x2, a.z - b.z2)) - a.radius;
    return [0, 1, 2, 3].reduce((best, i) => (gap(arenas[i]) < gap(arenas[best]) ? i : best), 1);
  }

  function updateBoss(state) {
    const b = state.boss;
    when('boss', b?.uid ?? null, () => { show(boss, !!b); if (b) bossName.textContent = b.name; });
    if (!b) return;
    when('bossHp', Math.round(clamp01(b.hp / b.maxHp) * 300), (v) => { bossHp.style.transform = bossLag.style.transform = `scaleX(${v / 300})`; });
    const down = (state.enemies.find((e) => e.uid === b.uid)?.stun ?? 0) > 0;
    when('bossHint', down && b.trick ? 'Now! Hit it while it is down' : b.trick?.hint ?? '', (v) => { bossHint.textContent = v; show(bossHint, !!v); });
    when('bossDown', down, (on) => boss.classList.toggle('down', on));
    when('stagger', Math.round(clamp01(b.trick ? (down ? 1 : b.trick.k) : b.stagger) * 50), (v) => { bossStagger.style.clipPath = `inset(0 ${100 - v * 2}% 0 0)`; });
  }

  function updateRule(state) {
    const r = state.rule;
    const id = r?.id ?? null;
    when('rule', id, () => {
      show(rule, !!id);
      if (!id) return;
      const dream = Object.values(DREAMS).find((d) => d.rule === id);
      rule.classList.toggle('kind', id === 'spot');
      ruleIcon.replaceChildren(glyph(dream?.icon));
      ruleArrow.style.display = id === 'tide' || id === 'ice' ? '' : 'none';
      // In the last dream the old rules come back one by one, so say which.
      if (DREAMS[state.dream]?.last && dream) say(`${dream.name} returns. ${ruleTextFor(dream, kitOf(state.dollId))}`, 5);
    });
    if (!id) return;
    // Ice and limelight never stop: only the shaking of the globe is a danger, and the limelight never is.
    const mode = (id === 'ice' ? r.shaking : id !== 'spot' && r.active) ? 2 : r.warn ? 1 : 0;
    when('ruleMode', `${id}${mode}${kitOf(state.dollId)}`, () => {
      ruleText.textContent = id === 'spot' && kitOf(state.dollId) !== 'sew' ? 'Hit them in the limelight' : RULE_LABELS[id]?.[mode] ?? RULE_LABELS[id]?.[0] ?? DREAMS[state.dream]?.name ?? '';
      rule.classList.toggle('warn', mode === 1);
      rule.classList.toggle('active', mode === 2);
    });
    when('ruleT', Math.round(clamp01(r.t) * 60), (v) => { ruleFill.style.transform = `scaleX(${v / 60})`; });
    if (id === 'ice') when('drift', mode > 0, (on) => { ruleArrow.style.visibility = on ? '' : 'hidden'; });
    else when('drift', true, () => { ruleArrow.style.visibility = ''; });
    if (id === 'tide' || id === 'ice') when('ruleArrow', Math.round(Math.atan2(r.dx || 0, -(r.dz || 0)) * 57.3), (deg) => { ruleArrow.style.transform = `rotate(${deg}deg)`; });
  }

  function updateMessages(state, events, dt) {
    const dreamKey = `${state.chapter}|${state.dream}`;
    // Wait out the stop between dreams: the title belongs to the arrival.
    if (dreamKey !== lastDream && state.phase === 'playing') {
      lastDream = dreamKey;
      const d = DREAMS[state.dream];
      if (d) {
        const act = state.tutorial ? { name: tale(state).lesson.title } : actOf(d.id ?? state.dream, state.chapter, tale(state));
        cardAct.replaceChildren(...(act ? [h('b', {}, act.name), act.when ?? ''] : []));
        cardName.textContent = d.name;
        cardLine.textContent = state.tutorial ? tale(state).lesson.line : d.line;
        cardRule.textContent = d.rule ? ruleTextFor(d, kitOf(state.dollId)) : '';
        cardBest.textContent = state.tutorial ? '' : bestOn(state, state.dream) ?? '';
        cardLeft = d.rule ? 6 : 4.5;
      }
    }
    const sets = setsFor(kitOf(state.dollId));
    for (const e of events) {
      if (e.type === 'playerHit') hurt.animate([{ opacity: reduced.matches ? 0.5 : 0.95 }, { opacity: 0 }], { duration: 520, easing: 'ease-out' });
      else if (e.type === 'wink') say(state.player.winks > 1 ? 'You lost a wink. The fight begins again.' : 'You lost a wink. This is the last one.', 4);
      else if (e.type === 'fusion') say(`${charmDef(e.id).name}. Two charms are one now.`, 3.5);
      else if (e.type === 'helperHit') {
        // Its slot jumps whenever a keepsake lands a hit.
        const at = (state.keepsakes ?? []).findIndex((k) => k.id === (KEEPER[e.kind] ?? e.kind)), slot = keepRow.children[at];
        if (slot && !(slot._busy > performance.now())) {
          slot._busy = performance.now() + 220;
          slot.animate([{ transform: 'scale(1.28)', filter: 'brightness(1.7)' }, { transform: 'none', filter: 'none' }], { duration: 210, easing: 'ease-out' });
        }
      }
      else if (e.type === 'keepsake' && KEEPSAKES[e.id]) {
        const { name, levels } = KEEPSAKES[e.id];
        if (e.level >= levels.length) say(`${name} has reached its last level. ${levels.at(-1)}`, 5);
      } else if (e.type === 'setBonus' && sets[e.family]) say(`${sets[e.family].name}. ${e.tier >= 4 ? sets[e.family].four : sets[e.family].two}`, 4.5);
      else if (e.type === 'reaction') teacher.react(e.id);
      else if (e.type === 'win') say(state.tutorial ? `That is all you need. The rest is a long ${{ home: 'walk', inward: 'way down', tide: 'way down' }[state.story] ?? 'night'}.` : state.story === 'home' ? 'The light goes on.' : state.story === 'shift' ? 'The lights come on again.' : state.story === 'tide' ? 'The tide goes out.' : state.story === 'inward' ? 'There you are.' : 'Hush now.', state.story === 'inward' ? 1.6 : 5);
    }
    const running = state.phase === 'playing' && !paused;
    if (running || state.phase === 'won') {
      cardLeft = Math.max(0, cardLeft - dt);
      caption.left = Math.max(0, caption.left - dt);
    }
    show(card, cardLeft > 0 && running);
    when('cardOut', cardLeft < 0.7, (on) => card.classList.toggle('out', on));
    const lesson = running ? teacher.update(state, dt, DOLLS[state.dollId]?.desc) : null;
    when('prompt', (caption.left > 0 ? caption.text : lesson) || '', (v) => {
      show(prompt, !!v);
      if (!v) return;
      prompt.textContent = v;
      if (!reduced.matches) prompt.animate([{ opacity: 0, translate: '0 .4em' }, { opacity: 1, translate: '0 0' }], 260);
    });
  }

  function updateBuild(state) {
    const owned = state.keepsakes ?? [];
    when('keepsakes', owned.map((k) => k.id + k.level).join(), () => { show(keepRow, owned.length > 0); keepRow.replaceChildren(...keepsakeSlots(owned)); });
    when('charms', state.charms.map((c) => c.id + c.level).join(), () => charmRow.replaceChildren(...state.charms.map((c) => {
      const d = charmDef(c.id);
      return h('span', { class: 'sv-patch', 'data-family': d.family }, glyph(d.icon), c.level > 1 ? h('em', {}, String(c.level)) : null);
    })));
    when('sets', FAMILIES.map((f) => state.sets?.[f] || 0).join(), () => setRow.replaceChildren(...FAMILIES.filter((f) => state.sets?.[f] > 0).map((f) => {
      const n = state.sets[f];
      return h('span', { class: `sv-family tier${n >= 4 ? 4 : n >= 2 ? 2 : 0}`, 'data-family': f }, material(f), h('em', {}, ` ${n}`));
    })));
  }

  // ------------------------------------------------------------------ keyboard
  addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
    const act = document.activeElement;
    if (settings.capturing) return;
    if (quilt.isOpen) { if (e.key === 'Escape') { e.preventDefault(); quilt.close(); } return; }
    const onControl = act?.matches?.('button:focus-visible, input');
    if (veil.classList.contains('down') || (curtain.busy && screen === 'game' && !paused)) { e.preventDefault(); return; }
    if (screen === 'menu') { if (menu.key(e, onControl)) e.preventDefault(); return; }
    if (screen === 'game' && !paused) {
      if (e.key === 'Enter' && !onControl && remembering(current)) { e.preventDefault(); endMemory(); return; }
      if (digit) { const i = digit - 1; pickCharm(i); pickRoute(i); buy(i); meet(i); } else if (e.key.toLowerCase() === 'r') reroll();
      else if (e.key === 'Enter' && !onControl && ['shop', 'encounter'].includes(current?.phase)) { e.preventDefault(); leave(); }
    } else if (e.key === 'Enter' && !onControl) {
      e.preventDefault();
      if (paused) handlers.onResume();
      else if (screen === 'end') handlers.onRestart();
    }
  });

  queueMicrotask(() => settings.announce());

  return {
    /** @param {'title'|'menu'|'pick'} page */
    showMenu(meta, page) { setScreen('menu'); menu.show(meta, page); },
    veil(down) { veil.classList.toggle('down', down); },
    /** The curtain between two maps. */
    curtain: { get down() { return curtain.down; }, get busy() { return curtain.busy; }, get dream() { return curtain.dream; }, ready: curtain.ready, drop: curtain.drop,
      async close(id) { root.classList.add('drawing'); await curtain.close(id); root.classList.remove('drawing'); }, async change(id) { root.classList.add('drawing'); const ok = await curtain.change(id); root.classList.remove('drawing'); return ok; }, open: curtain.open },

    showGame() {
      setScreen('game');
      blur();
      lastDream = sideSeen = null;
      caption = { text: '', left: 0 };
      cardLeft = 0;
      memoryRead = null;
      for (const k of ['rule', ...offers.map((_, i) => `offer${i}`)]) seen.delete(k);
      teacher.reset();
      lock();
    },

    update(state, events, dt) {
      current = state;
      if (screen !== 'game') return;
      updateVitals(state);
      updateThread(state);
      updateMap(state);
      updateBoss(state);
      updateRule(state);
      updateMessages(state, events, dt);
      updateBuild(state);
      offers.forEach(([el, signature, render], i) => when(`offer${i}`, ((el === memoryOverlay || !remembering(state)) && signature(state)) || '', (sig) => {
        if (sig) { render(state, el.hidden); if (el.hidden) el.scrollTop = 0; } else if (!el.hidden) blur();
        show(el, !!sig);
      }));
      when('lesson', !!state.tutorial, (on) => hud.classList.toggle('lesson', on));
      when('phase', state.phase, (p) => { hud.dataset.phase = p; });
    },

    showPause(on) {
      paused = on;
      settings.stop();
      show(pause, on);
      if (!on) { blur(); lock(); return; }
      restart.reset(); quit.reset();
      show(skipButton, !!current?.tutorial);
      show(restart.button, !current?.tutorial);
      paintControls();
      pauseSettings.append(settings.el);
      pauseBuild.replaceChildren(...(current ? buildSummary(current) : []));
      pause.scrollTop = 0;
      resumeButton.focus({ preventScroll: true });
    },

    showEnd(state, { meta, prev, unlocked = [] }) {
      current = state;
      const won = state.phase === 'won';
      const s = state.stats;
      setScreen('end');
      end.classList.toggle('won', won);
      end.scrollTop = 0;
      const further = !won && prev?.runs > 0 && meta.farthest > prev.farthest;
      endTitle.textContent = tale(state).words[won ? 'won' : 'lost'];
      const { lost, ...endings } = tale(state).endings;
      endText.replaceChildren(...(won ? [tale(state).closings[kitOf(state.dollId)] ?? STORY.closings.sew, ...(endings[state.ending] ?? endings.first)] : [lost[(state.seed >>> 0) % lost.length]]).map((line) => h('p', {}, line)));

      // The last guardian's memory has not been read yet, so it is told here in full; the others are only named.
      const kept = (meta.memories ?? []).filter((id) => MEMORIES[id] && !prev?.memories?.includes(id));
      const last = won && MEMORIES[state.memory?.id] ? state.memory.id : null;
      const named = kept.filter((id) => id !== last);
      show(endMemories, !!last || kept.length > 0);
      endMemories.replaceChildren(...[
        last ? memorySquare(last, 'big') : null,
        h('p', {}, named.length ? `${tale(state).words.kept}: ${named.map((id) => MEMORIES[id].title).join(', ')}. ` : '',
          h('button', { type: 'button', class: 'sv-link', onclick: () => quilt.open(meta, state.story) }, tale(state).words.see)),
      ].filter(Boolean));

      endRoute.classList.toggle('two', state.route.length > 8); // a long night is told in two lines
      endRoute.replaceChildren(...state.route.map((id, i) => h('li', { class: i === state.chapter && !won ? 'stopped' : '' },
        h('span', { class: 'sv-stop past', 'data-dream': id }, glyph(DREAMS[id]?.icon)), h('span', {}, DREAMS[id]?.name ?? id),
        ...(([time, note, record]) => (time ? [h('b', {}, time), note ? h('small', { class: record ? 'record' : '' }, note) : null] : []))(timeOn(state, id)))));

      const bestSoFar = prev?.bests?.[kitOf(state.dollId)] ?? 0, pullRecord = bestSoFar > 0 && s.bestPull > bestSoFar;
      endStats.replaceChildren(...[
        DOLLS[state.dollId] ? [tale(state).words.who, DOLLS[state.dollId].name, won && prev?.wins > 0 && prev.winsWith && !prev.winsWith.includes(state.dollId) ? tale(state).words.night : '', true] : null,
        won ? null : ['Reached', tale(state).acts[state.chapter]?.name ?? '', further ? 'furthest yet' : '', further],
        ['Time', formatTime(state.time), '', false],
        [kitWords(kitOf(state.dollId)).best, `${s.bestPull} thing${s.bestPull === 1 ? '' : 's'}`, pullRecord ? `up from ${bestSoFar}` : bestSoFar ? `best ${bestSoFar}` : '', pullRecord],
        ['Winks lost', String(s.winksLost), '', false],
        state.knots > 0 ? ['Knots tied', String(state.knots), '', false] : null,
      ].filter(Boolean).map(([name, value, note, record]) => h('div', {}, h('dt', {}, name),
        h('dd', {}, value, note ? h('small', { class: record ? 'record' : '' }, note) : null))));

      const helpers = keepsakeRows(state, true);
      show(endKeep, helpers.length > 0);
      endKeep.replaceChildren(h('h3', {}, 'Keepsakes'), ...helpers);

      // A new doll or dream is the news of the night; tools are listed further down.
      const big = unlocked.filter((u) => u.kind === 'doll' || u.kind === 'dream');
      const small = unlocked.filter((u) => !big.includes(u));
      show(endBig, big.length > 0);
      endBig.classList.toggle('many', big.length > 3);
      endBig.replaceChildren(...big.map((u, i) => (u.kind === 'doll'
        ? h('div', { class: 'sv-prize', style: `--i:${i}` }, h('span', { class: 'sv-patch' }, h('span', {}, glyph(u.icon))),
          h('div', {}, h('small', {}, dollTale(u.id).words.woken + (dollTale(u.id) === tale(state) ? '' : `, in ${dollTale(u.id).name}`)), h('b', {}, u.name), h('p', { class: 'sv-prize-how' }, DOLLS[u.id]?.desc ?? u.desc), h('p', { class: 'sv-prize-line' }, DOLL_STORIES[u.id] ?? DOLLS[u.id]?.line ?? ''),
            h('button', { type: 'button', class: 'sv-link', onclick: () => menu.start({ doll: u.id }) }, dollTale(u.id).words.play)))
        : h('div', { class: 'sv-prize dream', style: `--i:${i}`, 'data-dream': u.id }, h('span', { class: 'sv-arch' }, h('span', {}, glyph(u.icon))),
          h('div', {}, h('small', {}, 'A new dream has opened'), h('b', {}, u.name), h('p', { class: 'sv-prize-line' }, DREAMS[u.id]?.line ?? u.desc), h('p', { class: 'sv-prize-how' }, dreamTale(u.id) === tale(state) ? 'Look for its door on your next run.' : `Its door is in the other story, ${dreamTale(u.id).name}.`))))));
      otherButton.textContent = tale(state).words.other;
      show(endNew, small.length > 0);
      endNew.replaceChildren(h('h3', {}, 'New in the toy box'), ...small.map((u) => h('div', { class: 'sv-owned' },
        h('span', { class: 'sv-patch' }, glyph(u.icon)), h('div', {}, h('b', {}, u.name), h('small', {}, NEEDLES[u.id] ? kitWords(NEEDLES[u.id].kit).tool.toLowerCase() : u.kind), h('p', {}, u.desc)))));
      againButton.focus({ preventScroll: true });
    },
  };
}
