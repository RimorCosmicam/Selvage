// From opening the game to walking into it: the title, the menu, and the shelf where a doll is chosen.
// The room behind these pages is drawn by the renderer; `onRoom` tells it what to look at.
import { glyph } from './glyphs.js';
import { DOLLS, DREAMS, KITS, KNOTS, NEEDLES, UNLOCKS, formatTime } from '../sim/index.js';
import { DIFFICULTY } from '../sim/defs.js';
import { DOLL_STORIES, STORIES, memoriesOf } from '../story.js';
import { createGallery, flatten } from './art.js';
import { h, icons, wordmark } from './dom.js';
import { dollPool } from './overlays.js';
import { createPlayer } from './player.js';
import { buttonLines, kitOf, kitWords, toolsOf } from './kits.js';

const DIFFICULTIES = [['gentle', 'Gentle'], ['normal', 'Normal']];
const LEAVE_MS = 800; // the doll jumps off the shelf and the lamp goes out
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const lockOf = (kind, id) => UNLOCKS.find((u) => u.kind === kind && u.id === id);
const pace = (speed) => (speed < 0.97 ? 'Slow' : speed > 1.05 ? 'Quick' : speed > 1 ? 'A little quick' : 'Even');

export function createMenu({ store, touch, settings, quilt, onStart, onRoom, onPoint, onSound, music, onQuit }) {
  const setup = { story: 'night', difficulty: 'normal', doll: 'cloth', needle: 'darner', knots: 0, ...store.get('setup', {}) };
  setup.tools = { ...setup.tools }; // the last tool used by each kit
  if (NEEDLES[setup.needle]) setup.tools[NEEDLES[setup.needle].kit ?? 'sew'] ??= setup.needle;
  let meta = null;
  let view = 'title'; // title | menu | story | pick | music | leave
  let looking = setup.doll; // the doll being looked at, which may still be asleep
  const everyone = Object.keys(DOLLS), castOf = (story) => everyone.filter((id) => DOLLS[id].story === story);
  const tales = Object.keys(STORIES), told = (story) => castOf(story).length > 0; // a story with nobody in it is still being written
  if (!told(setup.story)) setup.story = 'night';
  setup.dolls = { ...setup.dolls }; // the last one chosen in each story
  let ids = castOf(setup.story), leaf = setup.story; // the story being looked at
  const tale = () => STORIES[setup.story], firstOf = (story) => castOf(story)[0];
  const has = (id) => !!meta?.unlocked?.includes(id);
  const isOpen = (kind, id) => !lockOf(kind, id) || has(id);
  const sound = (name) => onSound?.(name);

  // The tool always belongs to the chosen doll's kit.
  function fitTool() {
    const kit = kitOf(setup.doll), tools = Object.keys(toolsOf(kit));
    if (!tools.includes(setup.tools[kit]) || !isOpen('needle', setup.tools[kit])) setup.tools[kit] = tools.find((id) => isOpen('needle', id)) ?? tools[0];
    setup.needle = setup.tools[kit];
  }

  // ------------------------------------------------------------------- title
  const premise = h('p', { class: 'sv-premise' });
  const title = h('div', { class: 'sv-title' },
    h('h1', { 'aria-label': 'Selvage' }, wordmark()),
    premise,
    h('button', { type: 'button', class: 'sv-wake', onclick: () => wake() }, touch ? 'Touch to light the lamp' : 'Press any key to light the lamp'));
  function wake() {
    if (view !== 'title') return;
    sound('lamp');
    go('menu');
  }

  // -------------------------------------------------------------------- menu
  const item = (name, line, onclick) => h('button', { type: 'button', class: 'sv-item', onclick, onpointerenter: (e) => { if (!opened) e.currentTarget.focus({ preventScroll: true }); } }, h('b', {}, name), line);
  const playLine = h('small'), quiltLine = h('small'), boxLine = h('small'), musicLine = h('small');
  const player = createPlayer({ soundtrack: settings.soundtrack, loud: settings.loud, music, sound, onBack: () => back() });
  const hum = () => { musicLine.textContent = player.name ?? 'Every record in the house'; };
  player.onChange = hum; hum();
  const items = [
    item('Play', playLine, () => { sound('pick'); go('story'); }),
    item('Memories', quiltLine, () => { open(null); sound('page'); quilt.open(meta, setup.story); paintNews(); }),
    item('Toy box', boxLine, () => toggle('collection')),
    item('Music', musicLine, () => { sound('page'); go('music'); }),
    item('Settings', h('small', {}, 'Screen, sound and keys'), () => toggle('settings')),
    onQuit ? item('Quit', h('small', {}, 'Let the house sleep'), onQuit) : null,
  ].filter(Boolean);
  const record = h('p', { class: 'sv-best' });
  const main = h('div', { class: 'sv-menu-main' }, h('h1', { 'aria-label': 'Selvage' }, wordmark()), h('nav', { class: 'sv-items', 'aria-label': 'Main menu' }, ...items), record);

  // ----------------------------------------------------------------- stories
  const taleName = h('h2', { 'aria-live': 'polite' }), taleText = h('p', { class: 'sv-tale-text' }), taleFacts = h('p', { class: 'sv-tale-facts' });
  const taleBegin = h('button', { type: 'button', class: 'sv-label sv-primary', onclick: () => tell() });
  const pictures = tales.map((id) => h('button', { type: 'button', class: 'sv-picture', 'aria-label': STORIES[id].name, onclick: () => (leaf === id ? tell() : turnTo(id)) }, h('span', { class: 'sv-canvas' }), h('b', {}, STORIES[id].name)));
  const story = h('div', { class: 'sv-story' },
    h('header', {}, h('button', { type: 'button', class: 'sv-link', onclick: () => back() }, 'Back'), h('p', {}, 'Which story tonight?')),
    h('div', { class: 'sv-tale' }, taleName, taleText, taleFacts, taleBegin), h('div', { class: 'sv-pictures', role: 'group', 'aria-label': 'Stories' }, ...pictures));
  function turnTo(id) { if (id === leaf) return; leaf = id; sound('page'); story.classList.remove('turned'); void story.offsetWidth; story.classList.add('turned'); paint(); }
  function tell() { if (!told(leaf)) { sound('no'); return; } choose(leaf); sound('pick'); go('pick'); }
  function choose(id) {
    setup.dolls[setup.story] = setup.doll; setup.story = id; ids = castOf(id);
    const d = setup.dolls[id]; setup.doll = ids.includes(d) && isOpen('doll', d) ? d : firstOf(id); looking = setup.doll;
  }

  // ------------------------------------------------------------------ picker
  const heroName = h('h2', { 'aria-live': 'polite' }), heroLine = h('p', { class: 'sv-hero-line' }), heroDesc = h('p', { class: 'sv-hero-desc' });
  const hearts = h('dd'), speed = h('dd'), dashes = h('dd');
  const kitName = h('h3'), mainText = h('span'), otherText = h('span');
  const mark = (side) => h('i', { class: `sv-mouse ${side}`, role: 'img', 'aria-label': `${side} button` });
  const heroBody = h('div', { class: 'sv-hero-body' },
    h('dl', { class: 'sv-stats' }, h('div', {}, h('dt', {}, 'Hearts'), hearts), h('div', {}, h('dt', {}, 'Pace'), speed), h('div', {}, h('dt', {}, 'Dashes'), dashes)),
    kitName, h('p', { class: 'sv-how' }, mark('left'), mainText), h('p', { class: 'sv-how' }, mark('right'), otherText));
  const poolLink = h('button', { type: 'button', class: 'sv-link', 'aria-expanded': 'false', onclick: () => toggle('pool') }, 'Keepsakes and charms');
  const lessonLink = h('button', { type: 'button', class: 'sv-link', onclick: () => leave(true) }, 'Practise first');

  const toolText = h('p', { class: 'sv-pick-text', 'aria-live': 'polite' });
  const describeTool = (id) => toolText.replaceChildren(h('b', {}, NEEDLES[id].name), ` ${isOpen('needle', id) ? NEEDLES[id].desc : `Not yet. ${lockOf('needle', id).hint}`}`);
  const patch = (cls, icon, props) => h('button', { type: 'button', class: `sv-patch sv-pick-patch ${cls}`, ...props }, h('span', {}, glyph(icon)));
  const mark2 = (b, name, pressed, unlocked) => {
    b.setAttribute('aria-pressed', String(pressed));
    b.setAttribute('aria-label', unlocked ? name : `${name}, locked`);
    b.classList.toggle('locked', !unlocked);
  };
  // One row of tools for each kit; only the chosen doll's is on show. A locked one tells how to earn it.
  const toolRows = Object.fromEntries(Object.keys(KITS).map((kit) => {
    const tools = Object.keys(toolsOf(kit)), rest = () => describeTool(setup.needle);
    const buttons = tools.map((id) => patch('sv-pick-needle', NEEDLES[id].icon, {
      onclick: () => { if (isOpen('needle', id)) chooseTool(id); else { sound('no'); describeTool(id); } },
      onpointerenter: () => describeTool(id), onpointerleave: rest, onfocus: () => describeTool(id), onblur: rest,
    }));
    return [kit, { tools, buttons, el: h('div', { class: 'sv-needles', role: 'group', 'aria-label': kitWords(kit).tool, hidden: true }, ...buttons) }];
  }));
  const toolTitle = h('h3');
  const toolBox = h('div', { class: 'sv-tool-box' }, toolTitle, ...Object.values(toolRows).map((r) => r.el), toolText);
  function chooseTool(id) {
    if (id !== setup.needle) sound('move');
    setup.tools[kitOf(setup.doll)] = id;
    paint();
  }

  const hero = h('div', { class: 'sv-hero' }, heroName, heroLine, heroDesc, heroBody, toolBox, h('div', { class: 'sv-hero-links' }, poolLink, lessonLink));

  // Difficulty and knots go together: knots are what Normal grows into.
  const diffs = DIFFICULTIES.map(([id, name]) => h('button', { type: 'button', onclick: () => { setup.difficulty = id; sound('move'); paint(); } }, name));
  const step = (text, label, by) => h('button', { type: 'button', class: 'sv-step', 'aria-label': label, onclick: () => { setup.knots += by; sound('move'); paint(); } }, text);
  const less = step('−', 'One knot fewer', -1), more = step('+', 'One knot more', 1);
  const knotPips = KNOTS.map(() => h('i'));
  const knotRow = h('div', { class: 'sv-knot-row' }, less, h('div', { class: 'sv-knot-string', 'aria-hidden': 'true' }, ...knotPips), more);
  const nightText = h('p', { class: 'sv-pick-text', 'aria-live': 'polite' });
  const begin = h('button', { type: 'button', class: 'sv-label sv-primary sv-begin', onclick: () => leave() }, 'Begin the night');
  const night = h('div', { class: 'sv-night' }, h('h3', {}, 'Night'), h('div', { class: 'sv-pair', role: 'group', 'aria-label': 'Difficulty' }, ...diffs), knotRow, nightText, begin);

  const arrow = (by, label) => h('button', { type: 'button', class: `sv-turn ${by < 0 ? 'back' : 'on'}`, 'aria-label': label, onclick: () => turn(by) }, icons.arrow());
  const faces = everyone.map((id) => patch('sv-pick-doll', DOLLS[id].icon, { onclick: () => look(id) }));
  const shelf = h('div', { class: 'sv-shelf', role: 'group', 'aria-label': 'Characters' }, arrow(-1, 'The one before'), ...faces, arrow(1, 'The next one'));
  const who = h('p');
  const pick = h('div', { class: 'sv-pick' },
    h('header', {}, h('button', { type: 'button', class: 'sv-link', onclick: () => back() }, 'Back'), who), hero, night, shelf);

  function look(id) {
    if (view !== 'pick' || id === looking) return;
    looking = id;
    if (isOpen('doll', id)) setup.doll = id;
    sound(isOpen('doll', id) ? 'hop' : 'no');
    hero.classList.remove('turned'); void hero.offsetWidth; hero.classList.add('turned'); // plays its entrance again
    paint();
  }
  const turn = (by) => look(ids[(ids.indexOf(looking) + by + ids.length) % ids.length]);
  function back() { sound('move'); looking = setup.doll; go(view === 'pick' ? 'story' : 'menu'); }

  // ------------------------------------------------------------------- panel
  // The side panel holds the toy box, the settings, or what a doll can find on the way.
  const panelBody = h('div', { class: 'sv-panel-body', tabindex: '-1' });
  const panelTitle = h('h2');
  const panel = h('aside', { class: 'sv-paper sv-panel', hidden: true },
    h('header', {}, panelTitle, h('button', { type: 'button', class: 'sv-link', onclick: () => open(null) }, 'Close')), panelBody);
  let opened = null;
  const toggle = (id) => { sound('page'); open(opened === id ? null : id); };
  function open(id) {
    if (opened === 'settings') settings.stop();
    opened = id;
    panel.hidden = !id;
    poolLink.setAttribute('aria-expanded', String(id === 'pool'));
    const at = { collection: 2, settings: 4 }[id];
    items.forEach((b, i) => b.classList.toggle('open', i === at));
    items[at]?.focus({ preventScroll: true });
    if (id === 'settings') { panelTitle.textContent = 'Settings'; panelBody.replaceChildren(settings.el); }
    if (id === 'collection') renderCollection();
    if (id === 'pool') { panelTitle.textContent = DOLLS[looking].name; panelBody.replaceChildren(...dollPool(DOLLS[looking])); }
    panelBody.scrollTop = 0;
  }

  // Everything there is to earn, with what each locked thing asks for.
  const dreams = Object.fromEntries(Object.entries(DREAMS).filter(([, d]) => !d.lesson));
  const toys = [['doll', 'Dolls', DOLLS], ['dream', 'Dreams', dreams], ['needle', 'Tools', NEEDLES]];
  const owned = (kind, defs) => Object.keys(defs).filter((id) => isOpen(kind, id)).length;
  function renderCollection() {
    panelTitle.textContent = 'Toy box';
    panelBody.replaceChildren(...toys.flatMap(([kind, name, defs]) => [
      h('h3', {}, name, h('small', {}, `${owned(kind, defs)} of ${Object.keys(defs).length}`)),
      h('ul', { class: 'sv-collection' }, ...Object.entries(defs).map(([id, d]) => {
        const got = isOpen(kind, id), slept = kind === 'doll' && meta?.winsWith?.includes(id);
        return h('li', { class: got ? '' : 'locked' },
          h('span', { class: 'sv-patch', 'data-dream': kind === 'dream' ? id : null }, h('span', {}, glyph(d.icon))),
          h('div', {}, h('b', {}, d.name), slept ? h('small', {}, 'reached the end') : kind === 'needle' ? h('small', {}, kitWords(d.kit).name.toLowerCase()) : null,
            h('p', {}, got ? (kind === 'dream' ? d.line : d.desc) : lockOf(kind, id).hint),
            got && d.cost ? h('p', { class: 'sv-cost' }, h('b', {}, 'Cost '), d.cost) : null));
      })),
    ]));
  }

  // -------------------------------------------------------------- everything
  const tag = h('div', { class: 'sv-toy-tag', hidden: true, 'aria-hidden': 'true' });
  const gallery = createGallery();
  const el = h('section', { class: 'sv-screen sv-menu', 'aria-label': 'Selvage' }, gallery.el, title, main, story, pick, player.el, panel, tag);
  const pages = { title, menu: main, story, pick, music: player.el };

  // The toys themselves can be pointed at and picked up.
  let toy = null;
  function point(e) {
    const free = e && (e.target === el || e.target === pick) && view === 'pick' && !opened;
    if (e) gallery.point(e.clientX, e.clientY);
    toy = free ? onPoint?.(e.clientX, e.clientY) ?? null : (onPoint?.(null), null);
    tag.hidden = !toy || (view === 'pick' && toy === looking);
    el.classList.toggle('over-toy', !!toy);
    if (tag.hidden) return;
    tag.textContent = isOpen('doll', toy) ? DOLLS[toy].name : 'Still asleep';
    tag.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
  }
  el.addEventListener('pointermove', point);
  el.addEventListener('pointerleave', () => point(null));
  el.addEventListener('click', (e) => {
    if (view === 'title') { wake(); return; }
    point(e);
    if (!toy) return;
    look(toy);
  });

  const found = (id) => memoriesOf(id).filter((m) => meta?.memories?.includes(m)).length;
  function room() {
    onRoom({ screen: view, story: setup.story, doll: looking, needle: setup.needle, open: new Set(ids.filter((id) => isOpen('doll', id))), memories: found(setup.story), total: memoriesOf(setup.story).length });
  }
  let cut = true; // only the shelf fades into a painting
  function go(next) {
    cut = view !== 'pick' && next !== 'pick' && next !== 'leave';
    if (view === 'music') player.close();
    const from = view; view = next;
    el.dataset.view = next;
    for (const [name, page] of Object.entries(pages)) page.hidden = name !== next && !(next === 'leave' && name === 'pick');
    open(null);
    tag.hidden = true;
    paint();
    if (next === 'menu') items[from === 'music' ? 3 : 0].focus({ preventScroll: true });
    if (next === 'music') player.open(setup.story);
    if (next === 'story') { leaf = setup.story; hangCards(); paint(); pictures[tales.indexOf(leaf)].focus({ preventScroll: true }); }
    if (next === 'pick') begin.focus({ preventScroll: true });
  }

  // Small copies of the paintings, made the first time the picker opens.
  function hangCards() { pictures.forEach((b, i) => { const box = b.firstChild; if (!box.firstChild) box.append(flatten(tales[i], 640, 400)); }); }

  function paintNews() {
    const fresh = quilt.unseen(meta, setup.story).length;
    quiltLine.textContent = fresh ? `${fresh} new ${tale().words.on}` : `${found(setup.story)} of ${memoriesOf(setup.story).length} ${tale().words.on}`;
    quiltLine.classList.toggle('new', fresh > 0);
  }

  function paint() {
    if (!isOpen('doll', setup.doll) || !ids.includes(setup.doll)) setup.doll = firstOf(setup.story);
    if (!ids.includes(looking)) looking = setup.doll;
    const page = STORIES[leaf], ready = told(leaf), n0 = castOf(leaf).filter((id) => isOpen('doll', id)).length;
    gallery.show(view === 'title' || view === 'menu' || view === 'music' ? setup.story : view === 'story' ? leaf : null, cut);
    el.dataset.story = view === 'story' ? leaf : setup.story;
    premise.textContent = tale().premise; who.textContent = tale().who;
    taleName.textContent = page.name; taleText.textContent = page.blurb;
    taleFacts.textContent = ready ? `${page.cast} ${n0} of ${castOf(leaf).length}, memories ${found(leaf)} of ${memoriesOf(leaf).length}` : 'This one is still being written.';
    taleBegin.textContent = ready ? page.who : 'Not yet'; taleBegin.disabled = !ready;
    pictures.forEach((b, i) => { b.setAttribute('aria-pressed', String(tales[i] === leaf)); b.classList.toggle('blank', !told(tales[i])); });
    fitTool();
    const top = Math.min(meta?.knots ?? 0, KNOTS.length), normal = setup.difficulty === 'normal', d = DOLLS[looking], awake = isOpen('doll', looking), kit = kitOf(looking);
    setup.knots = Math.max(0, Math.min(top, setup.knots | 0));
    playLine.textContent = tale().name;
    boxLine.textContent = `${toys.reduce((n, [kind, , defs]) => n + owned(kind, defs), 0)} of ${toys.reduce((n, [, , defs]) => n + Object.keys(defs).length, 0)} things in it`;

    heroName.textContent = d.name;
    heroLine.textContent = DOLL_STORIES[looking] ?? d.line;
    heroDesc.textContent = awake ? d.desc : `Still asleep. ${lockOf('doll', looking).hint}`;
    hero.classList.toggle('asleep', !awake);
    const n = Math.max(1, DIFFICULTY[setup.difficulty].hp + d.hearts - (normal && setup.knots >= 5 ? 1 : 0));
    hearts.replaceChildren(...Array.from({ length: n }, () => icons.heart())); hearts.setAttribute('aria-label', String(n));
    speed.textContent = pace(d.speed); dashes.textContent = d.charges > 1 ? 'Two in a row' : 'One';
    const [first, second] = buttonLines(kit);
    kitName.textContent = kitWords(kit).name; mainText.textContent = first; otherText.textContent = second;
    faces.forEach((b, i) => { const id = everyone[i]; b.hidden = !ids.includes(id); mark2(b, DOLLS[id].name, id === looking, isOpen('doll', id)); });

    toolBox.hidden = !awake; lessonLink.hidden = !awake;
    toolTitle.textContent = kitWords(kit).tool;
    for (const [id, row] of Object.entries(toolRows)) {
      row.el.hidden = id !== kit;
      if (id === kit) row.buttons.forEach((b, i) => mark2(b, NEEDLES[row.tools[i]].name, row.tools[i] === setup.needle, isOpen('needle', row.tools[i])));
    }
    if (awake) describeTool(setup.needle);
    if (opened === 'pool') open('pool');

    diffs.forEach((b, i) => b.setAttribute('aria-pressed', String(DIFFICULTIES[i][0] === setup.difficulty)));
    const tied = setup.knots, k = KNOTS[tied - 1];
    knotRow.hidden = !normal || top === 0;
    knotPips.forEach((p, i) => { p.className = i < tied ? 'on' : i < top ? 'open' : ''; });
    less.disabled = tied <= 0; more.disabled = tied >= top;
    if (!normal) nightText.textContent = 'For the story. Everything hits softer.';
    else if (!top) nightText.textContent = 'A fair night. Finish it to tie the first knot.';
    else if (k) nightText.replaceChildren(h('b', {}, k.name), ` ${k.desc}${tied > 1 ? ' Earlier knots stay tied.' : ''}`);
    else nightText.textContent = 'No knots tied. Each one makes the night harder in a new way.';
    begin.disabled = !awake;
    begin.textContent = awake ? tale().begin : 'Still asleep';
    room();
  }

  function start(change = {}, tutorial = false) {
    player.rest(); hum();
    Object.assign(setup, change);
    if (!isOpen('doll', setup.doll)) setup.doll = firstOf(setup.story);
    if (DOLLS[setup.doll].story !== setup.story) { setup.story = DOLLS[setup.doll].story; ids = castOf(setup.story); }
    looking = setup.doll;
    fitTool();
    onStart({ ...(tutorial ? { tutorial } : {}), difficulty: setup.difficulty, story: setup.story, dolls: { ...setup.dolls, [setup.story]: setup.doll }, doll: setup.doll, needle: setup.needle, tools: { ...setup.tools }, knots: setup.difficulty === 'normal' ? setup.knots : 0 });
  }
  // The doll jumps off the shelf first.
  function leave(tutorial = false) {
    if (view !== 'pick') return;
    if (!isOpen('doll', looking)) { sound('no'); return; }
    sound('leave');
    go('leave');
    setTimeout(() => { if (view === 'leave') start({}, tutorial); }, LEAVE_MS);
  }

  // Up and down through the menu, left and right along the shelf. Returns true when the key has been used.
  const WAYS = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
  function key(e, onControl) {
    if (view === 'leave') return true;
    if (view === 'title') { if (e.key === 'Tab') return false; wake(); return true; }
    if (opened) { if (e.key !== 'Escape') return false; open(null); return true; }
    if (view === 'music' && e.key === 'Escape' && player.key(e, onControl)) return true; // closes its list of stories first
    if (e.key === 'Escape') { if (view === 'pick' || view === 'story' || view === 'music') back(); return true; }
    if (view === 'music') return player.key(e, onControl);
    const [x, y] = WAYS[e.code] ?? [0, 0];
    if (view === 'menu') {
      if (y) { const at = items.indexOf(document.activeElement); items[(at < 0 ? (y > 0 ? 0 : items.length - 1) : at + y + items.length) % items.length].focus(); sound('move'); return true; }
      if (e.key === 'Enter') { (items.find((b) => b === document.activeElement) ?? items[0]).click(); return true; }
      return false;
    }
    if (view === 'story') {
      if (x || y) { const at = (tales.indexOf(leaf) + (x || y) + tales.length) % tales.length; turnTo(tales[at]); pictures[at].focus({ preventScroll: true }); return true; }
      if (e.key === 'Enter') { if (document.activeElement?.textContent === 'Back') back(); else tell(); return true; }
      return false;
    }
    if (x) { turn(x); return true; }
    if (y && isOpen('doll', looking)) {
      const open = toolRows[kitOf(looking)].tools.filter((id) => isOpen('needle', id));
      chooseTool(open[(open.indexOf(setup.needle) + y + open.length) % open.length]);
      return true;
    }
    const digit = +(/^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1] ?? 0);
    if (digit && ids[digit - 1]) { look(ids[digit - 1]); return true; }
    if (e.key === 'Enter' && !onControl) { leave(); return true; }
    return false;
  }

  return {
    el, start, key,
    // Drawn from saved progress each time it opens.
    show(nextMeta, page = 'menu') {
      meta = nextMeta;
      looking = setup.doll;
      go(page);
      paintNews();
      const parts = [];
      if (meta?.runs > 0) {
        parts.push(plural(meta.runs, 'night'), `${plural(meta.wins, 'dreamer')} asleep`);
        if (meta.bestPull > 0) parts.push(`${meta.bestPull} things in one blow`);
      }
      record.textContent = parts.join(', ');
      record.hidden = !parts.length;
    },
  };
}
