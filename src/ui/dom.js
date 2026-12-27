// Tiny element builder and the hand-drawn SVG pieces.
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'hidden' || k === 'disabled') el[k] = v;
    else if (v !== null && v !== undefined) el.setAttribute(k, v);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined));
  return el;
}

export function svg(viewBox, cls, inner) {
  const t = document.createElement('template');
  t.innerHTML = `<svg viewBox="${viewBox}" class="${cls}" aria-hidden="true">${inner}</svg>`;
  return t.content.firstChild;
}

const HEART = 'M16 28 C6 21 3 16 3 11 C3 6 7 3.5 10.5 3.5 C13 3.5 15 5 16 7 C17 5 19 3.5 21.5 3.5 C25 3.5 29 6 29 11 C29 16 26 21 16 28 Z';
const HEART_IN = 'M16 24.6 C8.6 19.4 6 15.4 6 11.4 C6 8 8.4 6.4 10.6 6.4 C13 6.4 14.8 8 16 10.6 C17.2 8 19 6.4 21.4 6.4 C23.6 6.4 26 8 26 11.4 C26 15.4 23.4 19.4 16 24.6 Z';

export const icons = {
  heart: () => svg('0 0 32 31', 'sv-heart', `<path class="felt" d="${HEART}"/><path class="seam" d="${HEART_IN}"/>`),
  // A closed eye with three lashes: one life.
  wink: () => svg('0 0 30 18', 'sv-wink', '<path d="M3 4 C8 11.5 22 11.5 27 4 M8 9.4 L5.8 13.4 M15 11 V15.8 M22 9.4 L24.2 13.4"/>'),
  bead: () => svg('0 0 20 20', 'sv-bead', '<circle cx="10" cy="10" r="8"/><circle class="hole" cx="10" cy="10" r="2.6"/><path d="M5 7.5 Q7 4.6 10 4.4"/>'),
  needle: () => svg('0 0 60 14', 'sv-needle', '<path d="M2 7 L40 3.6 Q57 2.6 57 7 Q57 11.4 40 10.4 Z"/><ellipse cx="48" cy="7" rx="5" ry="1.7"/>'),
  arrow: () => svg('0 0 20 20', 'sv-arrow', '<path d="M10 17 V4 M4.5 9.5 L10 3.5 L15.5 9.5"/>'),
};

const LETTERS = [
  ['M58 20 C49 4 13 3 13 28 C13 53 61 45 61 72 C61 99 19 100 8 80', 70],
  ['M58 9 H14 V91 H58 M14 49 H48', 66],
  ['M14 9 V91 H56', 60],
  ['M5 9 L36 91 L67 9', 72],
  ['M5 91 L36 9 L67 91 M17 63 H55', 74],
  ['M62 24 C50 3 10 3 10 50 C10 97 62 98 62 58 H42', 74],
  ['M58 9 H14 V91 H58 M14 49 H48', 62],
];

// SELVAGE, backstitched.
export function wordmark() {
  let x = 4, letters = '';
  for (const [d, w] of LETTERS) { letters += `<path transform="translate(${x} 0)" d="${d}"/>`; x += w + 12; }
  return svg('0 0 570 106', 'sv-wordmark', `
    <g class="under" transform="translate(1.5 4)">${letters}</g>
    <g class="cotton">${letters}</g>`);
}
