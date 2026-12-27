// The settings panel: four short groups, applied at once and saved. One element, moved to whichever page is open.
import { h } from './dom.js';

const KEYS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', throw: 'KeyF', pull: 'KeyE', dash: 'Space', pause: 'KeyP' };
const KEY_LABELS = { up: 'Walk up', left: 'Walk left', down: 'Walk down', right: 'Walk right', throw: 'First button', pull: 'Second button', dash: 'Dash', pause: 'Pause' };
const DEFAULTS = {
  screen: 'window', size: null, quality: 'high', sharpness: 'auto', fps: false,
  volume: 0.8, music: 0.7, soundtrack: 'new', effects: 1, mute: true,
  assist: 'on', auto: false, shake: 1, trip: 1, cursor: 'medium', autopause: true, keys: KEYS,
};
const OFF_ON = [[false, 'Off'], [true, 'On']];
const CHOICES = {
  screen: [['window', 'Window'], ['full', 'Full screen']],
  quality: [['low', 'Low'], ['high', 'High']],
  sharpness: [['auto', 'Auto'], [0.75, 'Soft'], [1, 'Full']],
  soundtrack: [['classic', 'Classic'], ['new', 'New']],
  fps: OFF_ON, mute: OFF_ON, auto: OFF_ON, autopause: OFF_ON,
  assist: [['off', 'Off'], ['on', 'On']],
  shake: [[0, 'Off'], [0.5, 'Half'], [1, 'Full']],
  trip: [[0.3, 'Calmer'], [1, 'Full']],
  cursor: [['small', 'Small'], ['medium', 'Medium'], ['large', 'Large']],
};
const NAMES = { Space: 'Space', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace', CapsLock: 'Caps', ShiftLeft: 'Shift', ShiftRight: 'Right Shift',
  Comma: ',', Period: '.', Slash: '/', Backslash: '\\', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=', Backquote: '`' };
export const codeName = (code) => NAMES[code] ?? code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
const MODIFIER = /^(Meta|Control|Alt|OS)/; // the game ignores keys held with these
const NO_DISPLAY = { native: false, sizes: () => [], isFull: () => false, onChange() {} };

// Anything saved by an older version, or damaged, falls back to its default.
function load(saved) {
  const v = { ...DEFAULTS, ...saved };
  if (typeof v.shake === 'boolean') v.shake = +v.shake;
  for (const [key, options] of Object.entries(CHOICES)) if (!options.some(([value]) => value === v[key])) v[key] = DEFAULTS[key];
  for (const key of ['volume', 'music', 'effects']) v[key] = Number.isFinite(v[key]) ? Math.max(0, Math.min(1, v[key])) : DEFAULTS[key];
  if (!/^\d+x\d+$/.test(v.size)) v.size = null;
  const keys = Object.fromEntries(Object.keys(KEYS).map((k) => [k, typeof saved?.keys?.[k] === 'string' ? saved.keys[k] : KEYS[k]]));
  v.keys = new Set(Object.values(keys)).size === Object.keys(KEYS).length ? keys : { ...KEYS };
  return v;
}

export function createSettings({ store, touch, display = NO_DISPLAY, onSetting, onKeys }) {
  const values = load(store.get('settings', {}));
  const save = () => store.set('settings', values);
  const painters = [];
  const paint = () => painters.forEach((fn) => fn());
  function change(key, value) {
    values[key] = value;
    save();
    onSetting(key, value);
    paint();
  }

  // -------------------------------------------------------------------- rows
  function slider(key, label, id = `sv-${key}`) {
    const input = h('input', { type: 'range', min: 0, max: 100, id });
    input.value = Math.round(values[key] * 100);
    const fill = () => input.style.setProperty('--fill', `${input.value}%`);
    input.addEventListener('input', () => { fill(); change(key, input.value / 100); });
    fill();
    painters.push(() => { if (+input.value !== Math.round(values[key] * 100)) { input.value = Math.round(values[key] * 100); fill(); } }); // there may be two of them
    return h('div', { class: 'sv-row' }, h('label', { for: input.id }, label), input);
  }
  function choice(key, label, options = CHOICES[key], now = () => values[key]) {
    const buttons = options.map(([value, text]) => h('button', { type: 'button', onclick: () => change(key, value) }, text));
    painters.push(() => buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i][0] === now()))));
    return h('div', { class: 'sv-row' }, h('span', {}, label), h('div', { class: 'sv-pair', role: 'group', 'aria-label': label }, ...buttons));
  }

  const sizes = display.native ? display.sizes() : [];
  const sizeRow = choice('size', 'Window size', sizes.map((s) => [s, s.replace('x', ' × ')]));
  painters.push(() => { sizeRow.hidden = !sizes.length || display.isFull(); });
  // What the screen really is, not what was asked for: a browser may refuse, and the window has its own button.
  const screenRow = choice('screen', 'Show in', CHOICES.screen, () => (display.isFull() ? 'full' : 'window'));
  display.onChange((full) => { values.screen = full ? 'full' : 'window'; save(); paint(); });

  // -------------------------------------------------------------------- keys
  let capturing = null;
  const keyNote = h('p', { class: 'sv-quiet', role: 'status' });
  const REST = 'The mouse always works: left is the first button, right is the second. So do the arrow keys and Escape.';
  const keyButtons = Object.fromEntries(Object.keys(KEY_LABELS).map((action) => [action, h('button', {
    type: 'button', class: 'sv-key', onclick: () => (capturing === action ? stop() : listen(action)),
  })]));
  painters.push(() => {
    for (const [action, b] of Object.entries(keyButtons)) {
      const on = capturing === action, name = codeName(values.keys[action]);
      b.textContent = on ? 'Press a key' : name;
      b.classList.toggle('listening', on);
      b.setAttribute('aria-label', on ? `Press a key for ${KEY_LABELS[action]}` : `${KEY_LABELS[action]}, ${name}`);
    }
  });
  function listen(action) {
    capturing = action;
    document.body.dataset.capture = '1';
    keyNote.textContent = 'Press the new key, or Escape to keep the old one.';
    paint();
  }
  function stop(note = REST) {
    if (!capturing) return;
    capturing = null;
    keyNote.textContent = note;
    // Left on until the key has been let through, so the game never acts on it.
    setTimeout(() => { if (!capturing) delete document.body.dataset.capture; });
    paint();
  }
  function setKeys(keys) {
    change('keys', keys);
    onKeys();
  }
  let swallow = null; // the release of a captured key would otherwise click the focused button
  addEventListener('keydown', (e) => {
    if (!capturing) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat || MODIFIER.test(e.code) || !e.code) return;
    swallow = e.code;
    if (e.code === 'Escape') { stop(); return; }
    if (e.code.startsWith('Arrow')) { keyNote.textContent = 'The arrow keys always walk. Choose another key.'; return; }
    const action = capturing, old = values.keys[action];
    const other = Object.keys(values.keys).find((k) => k !== action && values.keys[k] === e.code);
    stop(other ? `${KEY_LABELS[other]} is now ${codeName(old)}.` : REST);
    if (e.code !== old) setKeys({ ...values.keys, [action]: e.code, ...(other ? { [other]: old } : {}) });
  }, true);
  addEventListener('keyup', (e) => { if (e.code === swallow) { swallow = null; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('blur', () => stop());
  addEventListener('pointerdown', (e) => { if (capturing && e.target !== keyButtons[capturing]) stop(); }, true);

  // ------------------------------------------------------------------ groups
  const groups = [
    ['Screen', screenRow, sizeRow, choice('quality', 'Detail'), choice('sharpness', 'Sharpness'), choice('fps', 'Frame counter')],
    ['Sound', slider('volume', 'Volume'), slider('music', 'Music'), choice('soundtrack', 'Soundtrack'), slider('effects', 'Effects'), choice('mute', 'Quiet when away')],
    ['Play', choice('auto', 'Auto attack'), choice('assist', 'Aim help'), choice('shake', 'Camera shake'), choice('trip', 'Trip effects'), touch ? null : choice('cursor', 'Cursor'), choice('autopause', 'Pause when away')],
    touch ? null : ['Keys', h('div', { class: 'sv-keys' }, ...Object.entries(keyButtons).map(([action, b]) => h('div', {}, h('span', {}, KEY_LABELS[action]), b))),
      keyNote, h('button', { type: 'button', class: 'sv-link', onclick: () => { stop(); setKeys({ ...KEYS }); keyNote.textContent = REST; } }, 'Reset keys')],
  ].filter(Boolean);
  keyNote.textContent = REST;
  const pages = groups.map(([name, ...rows], i) => h('div', { class: 'sv-group', role: 'tabpanel', id: `sv-group-${i}`, 'aria-label': name }, ...rows));
  const tabs = groups.map(([name], i) => h('button', { type: 'button', role: 'tab', 'aria-controls': `sv-group-${i}`, onclick: () => open(i),
    onkeydown: (e) => {
      const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (by) { e.preventDefault(); open((i + by + tabs.length) % tabs.length).focus(); }
    } }, name));
  function open(i) {
    stop();
    tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; });
    pages.forEach((p, k) => p.classList.toggle('shown', k === i));
    return tabs[i];
  }
  open(0);
  const soundtrack = choice('soundtrack', 'Soundtrack'), loud = slider('music', 'Music volume', 'sv-loud'); // a second pair, for the music player
  paint();

  // ----------------------------------------------------------- frame counter
  const fps = h('div', { class: 'sv-fps', 'aria-hidden': 'true', hidden: true });
  let counting = false;
  function count() {
    if (counting || !values.fps) return;
    counting = true;
    let frames = 0, from = performance.now();
    const tick = (now) => {
      if (!values.fps) { counting = false; return; }
      frames++;
      if (now - from >= 500) { fps.textContent = `${Math.round(frames * 1000 / (now - from))} fps`; frames = 0; from = now; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  painters.push(() => { fps.hidden = !values.fps; count(); });
  paint();

  return {
    el: h('div', { class: 'sv-settings' }, h('div', { class: 'sv-tabs', role: 'tablist', 'aria-label': 'Settings' }, ...tabs), h('div', { class: 'sv-groups' }, ...pages)),
    fps, stop, soundtrack, loud,
    get capturing() { return !!capturing; },
    key: (action) => codeName(values.keys[action]),
    // Tells the game everything once. No size was ever chosen until the player picks one.
    announce() { for (const key of Object.keys(DEFAULTS)) if (values[key] !== null) onSetting(key, values[key]); },
  };
}
