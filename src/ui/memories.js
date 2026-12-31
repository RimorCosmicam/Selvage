// The quilt of memories: one square for each entry in MEMORIES, act by act. It has no idea how many there are.
import { glyph } from './glyphs.js';
import { DREAMS } from '../sim/index.js';
import { MEMORIES, STORIES, STORY, builtOf, memoriesOf, storyOfAct } from '../story.js';
import { h } from './dom.js';

const CLOTHS = 5; // printed patterns, see .sv-square in style.css
const clothOf = (id) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % CLOTHS;
export const actOf = (dream, chapter = -1, story = STORY) => { const id = MEMORIES[dream]?.act; return (id && storyOfAct(id).acts.find((a) => a.id === id)) ?? story.acts[chapter] ?? null; };

export function memorySquare(id, extra = '') {
  const m = MEMORIES[id];
  return h('article', { class: `sv-square found cloth${clothOf(id)} ${extra}`, 'data-dream': id },
    h('span', { class: 'sv-patch', 'aria-hidden': 'true' }, glyph(DREAMS[id]?.icon)),
    h('h4', {}, m.title), h('p', {}, m.text));
}

export function createQuilt({ store, onClose }) {
  const count = h('small');
  const cloth = h('div', { class: 'sv-quilt' });
  const closeButton = h('button', { type: 'button', class: 'sv-label', onclick: () => close() }, 'Close');
  const el = h('section', { class: 'sv-screen sv-memories', hidden: true, 'aria-label': 'Memories' },
    h('header', {}, h('div', {}, h('h2', {}, 'Memories ', count), h('p', {}, 'Every guardian was keeping one.')), closeButton), cloth);
  const known = (meta, story) => memoriesOf(story).filter((id) => meta?.memories?.includes(id));
  const unseen = (meta, story) => { const old = store.get('quilt', []); return known(meta, story).filter((id) => !old.includes(id)); };
  let back = null;

  function close() {
    if (el.hidden) return;
    el.hidden = true;
    back?.focus?.({ preventScroll: true });
    onClose?.();
  }
  return {
    el, close, unseen,
    get isOpen() { return !el.hidden; },
    open(meta, story = 'night') {
      const found = known(meta, story), fresh = unseen(meta, story), ids = memoriesOf(story), tale = STORIES[story];
      count.textContent = `${found.length} of ${ids.length}`;
      cloth.replaceChildren(...tale.acts.slice(0, builtOf(story)).map((act) => h('section', { class: 'sv-act' },
        h('header', {}, h('h3', {}, act.name), h('small', {}, act.when), h('p', {}, act.line)),
        h('div', { class: 'sv-squares' },
          ...ids.filter((id) => MEMORIES[id].act === act.id).map((id) => (found.includes(id)
            ? memorySquare(id, fresh.includes(id) ? 'fresh' : '')
            : h('article', { class: 'sv-square', role: 'img', 'aria-label': 'A memory not found yet' }))),
          h('article', { class: 'sv-square open' }, h('p', {}, tale.blank))))));
      store.set('quilt', [...new Set([...store.get('quilt', []), ...found])]);
      back = document.activeElement;
      el.hidden = false;
      el.scrollTop = 0;
      closeButton.focus({ preventScroll: true });
    },
  };
}
