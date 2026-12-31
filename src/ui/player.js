// The music player: every story is a playlist, every place a record with three pieces on it.
import { DREAMS } from '../sim/index.js';
import { STORIES } from '../story.js';
import { planFor } from './band.js';
import { cover } from './covers.js';
import { dancers } from './dancers.js';
import { h, svg } from './dom.js';
import { TRACKS } from './scores.js';

const KINDS = [['walk', 'Walking'], ['fight', 'Fighting'], ['boss', 'The guardian']];
const BETWEEN = [['menu', 'Before the lamp is lit'], ['shop', 'The shop'], ['encounter', 'A strange meeting'], ['won', 'Morning'], ['lost', 'Not tonight']];
const NAMES = { nylon: 'nylon guitar', chop: 'muted guitar', harpsi: 'harpsichord', mute: 'muted trumpet', sunk: 'a piano under water', celli: 'plucked cellos', pizz: 'plucked strings', glass: 'glasses', glock: 'glockenspiel', voice: 'a low voice', brass: 'trumpets', trombone: 'trombones', upright: 'double bass', ebass: 'bass guitar', cellos: 'cellos', violas: 'violas', kalimba: 'thumb piano', vibes: 'vibraphone', sax: 'saxophone' };
const ICON = {
  play: 'M7 4.500 Q7 3 8.400 3.800 L19 10.900 Q20.300 12 19 13.100 L8.400 20.200 Q7 21 7 19.500 Z', pause: 'M7 4 H9.500 Q10.500 4 10.500 5 V19 Q10.500 20 9.500 20 H7 Q6 20 6 19 V5 Q6 4 7 4 Z M14.500 4 H17 Q18 4 18 5 V19 Q18 20 17 20 H14.500 Q13.500 20 13.500 19 V5 Q13.500 4 14.500 4 Z',
  next: 'M4 5.500 Q4 4 5.300 4.900 L14 11 Q15 12 14 13 L5.300 19.100 Q4 20 4 18.500 Z M16.500 5 H18 Q19 5 19 6 V18 Q19 19 18 19 H16.500 Q15.500 19 15.500 18 V6 Q15.500 5 16.500 5 Z',
};
const icon = (name) => svg('0 0 24 24', `sv-ico ${name}`, `<path d="${ICON[name]}"/>`);
const line = (name, d) => svg('0 0 24 24', `sv-ico line ${name}`, `<path d="${d}"/>`);
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const HOPS = 18; // dancers on the line, from the place whose music is on

/** `music` is the audio side: listen, hold, seek, track, levels. */
export function createPlayer({ soundtrack, loud, music, sound, onBack }) {
  // ---------------------------------------------------------------- the shelves
  const lists = Object.entries(STORIES).map(([id, { name }]) => ({ id, name, albums: Object.entries(DREAMS).filter(([d, v]) => (v.story ?? 'night') === id && TRACKS[`${d}.walk`])
    .map(([d, v]) => ({ id: d, name: v.name, line: v.line, tracks: KINDS.map(([k, text]) => ({ id: `${d}.${k}`, name: text })) })) }));
  lists.push({ id: 'between', name: 'In Between', albums: [{ id: 'between', name: 'For Between Dreams', line: 'Everything that plays while nobody is walking anywhere.', tracks: BETWEEN.map(([id, name]) => ({ id, name })) }] });
  const all = lists.flatMap((list) => list.albums.flatMap((album) => album.tracks.map((t) => Object.assign(t, { list, album }))));

  let now = null, playing = false, list = lists[0], front = list.albums[0], shuffle = false, again = false, bag = [], raf = 0, timer = 0, onChange = null, drag = false;
  const rows = {}, sleeves = {};

  // ------------------------------------------------------------------ the page
  const wash = h('div', { class: 'sv-wash', 'aria-hidden': 'true' });
  // The stories hang from their own title: one button, and a list under it.
  const picks = lists.map((l) => h('button', { type: 'button', class: 'sv-lists-one', role: 'option', tabindex: -1, onclick: () => { drop(false); if (l !== list) { sound('page'); show(l); } } },
    h('img', { src: cover(l.albums[0].id).url, alt: '' }), h('span', {}, l.name), h('small', {}, l.id === 'between' ? `${l.albums[0].tracks.length} pieces` : `${l.albums.length} records`), h('i', { 'aria-hidden': 'true' })));
  const title = h('span'), shelf = h('div', { class: 'sv-lists-open', role: 'listbox', 'aria-label': 'Stories', hidden: true }, ...picks);
  const opener = h('button', { type: 'button', class: 'sv-lists-title', 'aria-haspopup': 'listbox', 'aria-expanded': 'false', onclick: () => drop(shelf.hidden) }, title, line('chevron', 'M6 9.500L12 15.500L18 9.500'));
  const picker = h('div', { class: 'sv-lists' }, opener, shelf);
  const outside = (e) => { if (!picker.contains(e.target)) drop(false, false); };
  function drop(open, refocus = true) {
    if (open === !shelf.hidden) return;
    shelf.hidden = !open; opener.setAttribute('aria-expanded', String(open)); sound('move');
    if (open) { addEventListener('pointerdown', outside, true); picks[lists.indexOf(list)].focus({ preventScroll: true }); } else { removeEventListener('pointerdown', outside, true); if (refocus) opener.focus({ preventScroll: true }); }
  }
  const flow = h('div', { class: 'sv-flow', role: 'group', 'aria-label': 'Records' });
  const name = h('h2', { 'aria-live': 'polite' }), about = h('p', { class: 'sv-about' });
  const songs = h('ol', { class: 'sv-songs' });
  let troupe = null;
  const hops = Array.from({ length: HOPS }, () => h('i'));
  const nowArt = h('img', { class: 'sv-now-art', alt: '' }), nowName = h('b', { 'aria-live': 'polite' }), nowFrom = h('span'), cast = h('small');
  const at = h('span', { class: 'sv-time' }, '0:00'), of = h('span', { class: 'sv-time' }, '0:00');
  const bar = h('input', { type: 'range', min: 0, max: 1000, value: 0, step: 1, 'aria-label': 'Place in the piece', oninput: () => { drag = true; tick(); }, onchange: () => { music.seek(bar.value / 1000); drag = false; } });
  const key = (cls, label, pic, onclick) => h('button', { type: 'button', class: `sv-key-round ${cls}`, 'aria-label': label, title: label, onclick }, pic);
  const main = key('main', 'Play', [icon('play'), icon('pause')], () => toggle());
  const mix = key('small', 'Shuffle', line('mix', 'M3 7H6.500C11 7 12.500 17 17 17H20.500M17.500 14L20.500 17L17.500 20M3 17H6.500C8.200 17 9.400 15.600 10.400 13.800M13.300 9.600C14.300 8 15.400 7 17 7H20.500M17.500 4L20.500 7L17.500 10'), () => { shuffle = !shuffle; bag = []; paint(); });
  const loop = key('small', 'Play this one again and again', line('loop', 'M5 12V10.500C5 8.500 6.500 7 8.500 7H19M16 4L19 7L16 10M19 12V13.500C19 15.500 17.500 17 15.500 17H5M8 14L5 17L8 20'), () => { again = !again; paint(); });
  // The same volume as Music in the settings. The little speaker turns it off and on again.
  const level = loud.querySelector('input'), setLevel = (v) => { level.value = v; level.dispatchEvent(new Event('input')); };
  let before = 70;
  const hush = key('small speaker', 'Mute', line('horn', 'M4 9.500V14.500H7.500L12 18.500V5.500L7.500 9.500Z M15.500 9.500Q17.500 12 15.500 14.500 M18 7Q21.800 12 18 17'), () => { if (+level.value) { before = level.value; setLevel(0); } else setLevel(before); });
  const volume = h('div', { class: 'sv-loud' }, hush, level);
  level.setAttribute('aria-label', 'Music volume');
  const el = h('div', { class: 'sv-music' }, wash,
    h('header', {}, h('button', { type: 'button', class: 'sv-link', onclick: onBack }, 'Back'), picker, soundtrack),
    h('div', { class: 'sv-stage' }, flow, h('div', { class: 'sv-record' }, name, about)),
    h('div', { class: 'sv-list' }, songs),
    h('footer', {},
      h('div', { class: 'sv-playing' }, nowArt, h('div', {}, nowName, nowFrom, cast)),
      h('div', { class: 'sv-deck' }, h('div', { class: 'sv-hops', 'aria-hidden': 'true' }, ...hops), h('div', { class: 'sv-bar' }, at, bar, of)),
      h('div', { class: 'sv-transport' }, mix, key('back', 'The one before', icon('next'), () => skip(-1)), main, key('', 'The next one', icon('next'), () => skip(1)), loop, volume)));

  // --------------------------------------------------------------- the records
  function sleeve(album) {
    return (sleeves[album.id] ??= h('button', { type: 'button', class: 'sv-sleeve', 'aria-label': album.name, style: `--tint:${cover(album.id).tint}`, onclick: () => {
      if (album !== front) { sound('move'); look(album); } else if (now?.album === album) toggle(); else play(album.tracks[0]);
    } }, h('i', { class: 'sv-disc' }), h('img', { src: cover(album.id).url, alt: '', draggable: 'false' })));
  }
  function show(l, album = l.albums.includes(now?.album) ? now.album : l.albums[0]) {
    list = l;
    flow.replaceChildren(...l.albums.map(sleeve));
    let n = 0;
    songs.replaceChildren(...l.albums.flatMap((a) => [
      h('li', { class: 'sv-songs-from', 'data-album': a.id }, h('img', { src: cover(a.id).url, alt: '' }), h('span', {}, a.name)),
      ...a.tracks.map((t) => { const b = h('button', { type: 'button', class: 'sv-song', style: `--tint:${cover(a.id).tint}`, onclick: () => (now === t ? toggle() : play(t)) }, h('i', {}, String(++n)), h('span', {}, t.name), h('small', {}, clock(music.length(t.id)))); rows[t.id] = b; return h('li', {}, b); }),
    ]));
    look(album, true);
  }
  function look(album, jump = false) {
    front = album;
    const c = cover(album.id), mid = list.albums.indexOf(album);
    el.style.setProperty('--tint', c.tint);
    list.albums.forEach((a, i) => {
      const s = sleeve(a), d = i - mid;
      s.style.setProperty('--d', d); s.style.setProperty('--way', Math.sign(d)); s.style.setProperty('--far', Math.abs(d)); s.style.zIndex = 50 - Math.abs(d);
      s.classList.toggle('front', !d); s.classList.toggle('gone', Math.abs(d) > 4); s.tabIndex = Math.abs(d) > 1 ? -1 : 0;
    });
    const old = wash.lastChild, img = h('img', { src: c.url, alt: '' });
    wash.append(img); if (old) setTimeout(() => old.remove(), 900);
    name.textContent = album.name; about.textContent = album.line;
    const head = songs.querySelector(`[data-album="${album.id}"]`), box = songs.parentNode;
    if (head) box.scrollTo({ top: list.albums[0] === album ? 0 : head.offsetTop - 4, behavior: jump ? 'auto' : 'smooth' });
    paint();
  }

  // --------------------------------------------------------------- the playing
  function play(t) {
    now = t; playing = true;
    music.listen(t.id);
    if (t.list !== list) show(t.list, t.album); else if (t.album !== front) look(t.album); else paint();
    clearInterval(timer); timer = setInterval(follow, 300);
  }
  function toggle() {
    if (!now) { play(front.tracks[0]); return; }
    playing = !playing; music.hold(!playing); paint();
  }
  function skip(by) {
    if (!now) { play(front.tracks[0]); return; }
    const place = music.track();
    if (by < 0 && place?.at > 4) { music.seek(0); return; } // back to the start first, as such machines do
    const queue = now.list.albums.flatMap((a) => a.tracks);
    if (shuffle && by > 0 && queue.length > 1) {
      bag = bag.filter((t) => t !== now && t.list === now.list);
      if (!bag.length) bag = queue.filter((t) => t !== now).map((t) => [Math.random(), t]).sort((a, b) => a[0] - b[0]).map(([, t]) => t);
      play(bag.pop()); return;
    }
    play(queue[(queue.indexOf(now) + by + queue.length) % queue.length]);
  }
  /** Goes on to the next piece, also while another page is open. */
  function follow() {
    const t = music.track();
    if (!t || !playing || t.id !== now?.id || t.at < t.of) return;
    if (again) music.seek(0); else skip(1);
  }

  const heights = new Float32Array(HOPS), found = new Float32Array(HOPS);
  let live = null;
  function tick() {
    if (live !== music.recorded()) { live = music.recorded(); paint(); } // the other band has sat down
    const t = music.track();
    const share = !now || !t ? 0 : drag ? bar.value / 1000 : Math.min(1, t.at / t.of);
    if (!drag) bar.value = share * 1000;
    bar.style.setProperty('--at', `${share * 100}%`);
    at.textContent = clock(share * (now && t ? t.of : 0)); of.textContent = clock(now && t ? t.of : 0);
    el.classList.toggle('waiting', !!(now && playing && t?.waiting));
    if (hush.classList.contains('off') !== !+level.value) { const off = !+level.value; hush.classList.toggle('off', off); hush.title = off ? 'Unmute' : 'Mute'; hush.setAttribute('aria-label', hush.title); }
    music.levels(found);
    for (let i = 0; i < HOPS; i++) { heights[i] = Math.max(playing ? found[i] : 0, heights[i] - 0.03); hops[i].style.transform = `translateY(${(-heights[i] * 200).toFixed(1)}%) rotate(${(heights[i] * (i % 2 ? 70 : -70)).toFixed(0)}deg)`; }
  }
  const spin = () => { tick(); raf = requestAnimationFrame(spin); };

  function paint() {
    el.classList.toggle('playing', playing);
    main.setAttribute('aria-label', playing ? 'Pause' : 'Play'); main.title = playing ? 'Pause' : 'Play';
    title.textContent = list.name; opener.setAttribute('aria-label', `Story: ${list.name}`);
    picks.forEach((b, i) => { b.setAttribute('aria-selected', String(lists[i] === list)); b.classList.toggle('playing', lists[i] === now?.list); });
    mix.setAttribute('aria-pressed', String(shuffle)); loop.setAttribute('aria-pressed', String(again));
    for (const [id, b] of Object.entries(rows)) { b.classList.toggle('on', id === now?.id); if (id === now?.id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }
    for (const [id, s] of Object.entries(sleeves)) s.classList.toggle('on', id === now?.album.id);
    const a = now?.album ?? front;
    if (troupe !== a.id) { troupe = a.id; const d = dancers(a.id); hops.forEach((e, i) => { e.style.backgroundImage = d[i % d.length]; }); el.style.setProperty('--dancer', d[0]); }
    el.style.setProperty('--now', cover(a.id).tint);
    nowArt.src = cover(a.id).url; nowName.textContent = now ? now.name : 'Nothing playing'; nowFrom.textContent = now ? a.name : 'Pick a record';
    cast.textContent = '';
    if (now && TRACKS[now.id]) { const p = planFor(now.id, TRACKS[now.id]), who = [...new Set([p.lead, p.chord, p.bass, p.second])].map((w) => NAMES[w] ?? w); cast.textContent = music.recorded() ? `${who.slice(0, -1).join(', ')} and ${who.at(-1)}` : 'Played by the first band, made of tones'; }
    onChange?.();
  }

  return {
    el,
    get name() { return now ? `${now.album.name}, ${now.name.toLowerCase()}` : null; },
    set onChange(fn) { onChange = fn; },
    /** Opens on what is playing, or on the first record of a story. */
    open(story) { if (now) show(now.list, now.album); else show(lists.find((l) => l.id === story) ?? lists[0]); cancelAnimationFrame(raf); spin(); main.focus({ preventScroll: true }); },
    close() { drop(false, false); cancelAnimationFrame(raf); raf = 0; },
    /** The game has begun and has music of its own. */
    rest() { clearInterval(timer); if (now) music.listen(null); now = null; playing = false; },
    key(e, onControl) {
      if (!shelf.hidden) {
        const n = picks.length, i = Math.max(0, picks.indexOf(document.activeElement)), to = { ArrowUp: i - 1, KeyW: i - 1, ArrowDown: i + 1, KeyS: i + 1, Home: 0, End: n - 1 }[e.code];
        if (to !== undefined) { sound('move'); picks[(to + n) % n].focus({ preventScroll: true }); picks[(to + n) % n].scrollIntoView({ block: 'nearest' }); return true; }
        if (e.key === 'Escape' || e.key === 'Tab') { drop(false); return true; }
        if (e.key === 'Enter' || e.code === 'Space') { picks[i].click(); return true; }
        return true;
      }
      if (document.activeElement === opener && (e.key === 'Enter' || e.code === 'Space' || e.code === 'ArrowDown')) { drop(true); return true; }
      if (e.target?.type === 'range' && /^Arrow|^Home|^End|^Page/.test(e.key)) return false;
      if (e.code === 'Space') { toggle(); return true; }
      if (e.key === 'Enter') { if (onControl) return false; if (now?.album === front) toggle(); else play(front.tracks[0]); return true; }
      const by = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 }[e.code];
      if (by) { const n = list.albums, to = n[(n.indexOf(front) + by + n.length) % n.length]; if (to !== front) { sound('move'); look(to); } sleeve(to).focus({ preventScroll: true }); return true; } // so that Enter plays it
      const down = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[e.code];
      if (down) { skip(down); return true; }
      return false;
    },
  };
}
