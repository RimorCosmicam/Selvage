// The mouse cursor: a ring of stitches in play, a needle in menus. Drawn by the page and always on top:
// swapping system cursor images makes them blink out in WebKit, which the Mac app uses.
const SCALE = { small: 0.75, medium: 1, large: 1.4 };
const AIM_SIZE = 72, POINTER_SIZE = 44;

// The dreams are bright, busy and mostly warm, so the aim is a black band with white stitches and one cold colour they
// hardly use, on a soft dark disc that quiets whatever is behind it.
const INK = '#0b0710', COLD = '#19f0ff';
const disc = (dark) => `<circle cx="24" cy="24" r="23" fill="url(#cursor-shade)" opacity="${dark}"/>`;
const SHADE = `<defs><radialGradient id="cursor-shade"><stop offset=".45" stop-color="${INK}" stop-opacity=".5"/><stop offset="1" stop-color="${INK}" stop-opacity="0"/></radialGradient></defs>`;
const band = (edge) => `<circle cx="24" cy="24" r="15" stroke="${edge}" stroke-width="8.4"/><circle cx="24" cy="24" r="15" stroke="${INK}" stroke-width="6.4"/>`;
const stitches = (colour, width) => `<circle cx="24" cy="24" r="15" stroke="${colour}" stroke-width="${width}" stroke-dasharray="8.2 7.508" stroke-dashoffset="4.1"/>`;
const mark = (shape, colour, width) => `<g stroke="${INK}" stroke-width="${width + 3.4}">${shape}</g><g stroke="${colour}" stroke-width="${width}">${shape}</g>`;
const CROSS = '<path d="M20.4 20.4l7.2 7.2M27.6 20.4l-7.2 7.2"/>';
const DOT = '<path d="M24 24h.01"/>';
const TICKS = '<path d="M24 1v6M24 41v6M1 24h6M41 24h6"/>';

const AIM = {
  ready: SHADE + disc(1) + band('#fff') + stitches('#fff', 3.2) + mark(CROSS, COLD, 3.2),
  waiting: disc(1) + band('#d8d2e0') + stitches('#b9b2c6', 2.6) + mark(DOT, COLD, 5),
  // Thread full: time to pull.
  full: disc(1) + band('#fff') + stitches(COLD, 4) + mark(TICKS, COLD, 3.8) + mark(CROSS, '#fff', 3.4),
};
const POINTER = '<path d="M4 4l22 17a4.6 4.6 0 0 1-6.6 6.6z" fill="#efe9f2" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><path d="M4 4l22 17a4.6 4.6 0 0 1-6.6 6.6z" fill="#f4eef8" stroke="#0b0710" stroke-width="2.6" stroke-linejoin="round"/>'
  + '<path d="M20.4 20.4l2.6 2.6" stroke="#3a2c44" stroke-width="2.4"/><path d="M23 23c6 5 1 10 8 13" stroke="#1d1420" stroke-width="4.6"/><path d="M23 23c6 5 1 10 8 13" stroke="#ffb454" stroke-width="2.4"/>';

const picture = (name, view, body) => `<svg class="${name}" viewBox="0 0 ${view} ${view}" fill="none" stroke-linecap="round">${body}</svg>`;

export function createCursor(root = document.documentElement) {
  const css = document.createElement('style');
  css.textContent = `
    html.own-cursor, html.own-cursor * { cursor: none !important; }
    #cursor { position: fixed; left: 0; top: 0; width: 0; height: 0; z-index: 2147483647; pointer-events: none; will-change: transform; visibility: hidden; }
    html.own-cursor #cursor.here { visibility: visible; }
    #cursor svg { position: absolute; width: calc(${AIM_SIZE}px * var(--k, 1)); height: calc(${AIM_SIZE}px * var(--k, 1)); transform: translate(-50%, -50%); opacity: 0; overflow: visible; }
    #cursor svg.menu { width: calc(${POINTER_SIZE}px * var(--k, 1)); height: calc(${POINTER_SIZE}px * var(--k, 1)); transform: translate(-10.5%, -10.5%); }
    #cursor[data-show=full] .full { animation: cursor-swell .22s ease-out; }
    @keyframes cursor-swell { from { scale: 1.45; } }
    #cursor[data-show=menu] .menu, #cursor[data-show=ready] .ready, #cursor[data-show=waiting] .waiting, #cursor[data-show=full] .full { opacity: 1; }`;
  document.head.append(css);
  const el = document.createElement('div');
  el.id = 'cursor';
  el.setAttribute('aria-hidden', 'true');
  el.dataset.show = 'menu';
  el.innerHTML = picture('menu', 38, POINTER) + picture('ready', 48, AIM.ready) + picture('waiting', 48, AIM.waiting) + picture('full', 48, AIM.full);
  document.body.append(el);

  const follow = (e) => {
    if (e.pointerType !== 'mouse') return;
    el.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    el.classList.add('here');
    root.classList.add('own-cursor'); // the system cursor stays until ours has a place to be
  };
  for (const type of ['pointermove', 'pointerdown', 'pointerup']) addEventListener(type, follow, { capture: true, passive: true });
  root.addEventListener('mouseleave', () => el.classList.remove('here'));

  return {
    setSize(size) { if (SCALE[size]) el.style.setProperty('--k', SCALE[size]); },
    /** @param {'menu'|'ready'|'waiting'|'full'} name */
    show(name) { if (el.dataset.show !== name) el.dataset.show = name; },
  };
}
