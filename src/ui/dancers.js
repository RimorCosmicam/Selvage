// What bounces along the bottom of the music player: a few small things from the place whose music is on.
// Each is drawn round 0 0, about ten across either way. A place has its colours and its shapes, and they take turns.
const D = '#2a1a2e';
const p = (d, c, more = '') => `<path d="${d}" fill="${c}" stroke="#0003" stroke-width=".8" stroke-linejoin="round" ${more}/>`;
const l = (d, c = D, w = 1.4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const o = (x, y, r, c = D, r2 = r) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r2}" fill="${c}"/>`;
const t = (inner, x = 0, y = 0, turn = 0, s = 1) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${inner}</g>`;
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const poly = (n, r, r2 = r, turn = 0) => { let d = ''; const k = r2 === r ? n : n * 2; for (let i = 0; i < k; i++) { const a = turn + (i * 2 * Math.PI) / k - Math.PI / 2, q = i % 2 ? r2 : r; d += `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`; } return `${d}Z`; };
const petals = (n, c, r = 5.6, w = 2.6, len = 4.2) => times(n, (i) => t(o(0, -r, w, c, len), 0, 0, (i * 360) / n));
const eyes = (y = 0, x = 2.6, r = 1.2) => o(-x, y, r) + o(x, y, r);
const spark = 'M0-10Q1-1 10 0Q1 1 0 10Q-1 1-10 0Q-1-1 0-10Z', drop = 'M0-10C5-3 7.500 0 7.500 3.500A7.500 7 0 0 1-7.500 3.500C-7.500 0-5-3 0-10Z', heart = 'M0 9C-9 3-10-1-10-4C-10-10-2-10 0-5C2-10 10-10 10-4C10-1 9 3 0 9Z', leaf = 'M0-10C8-5 8 4 0 10C-8 4-8-5 0-10Z', crescent = 'M3-10A10 10 0 1 0 9 6A8.500 8.500 0 0 1 3-10Z';
const button = (c) => o(0, 0, 9.500, c) + `<circle r="7.200" fill="none" stroke="#0003" stroke-width="1"/>` + o(-2.400, -2.400, 1.300) + o(2.400, -2.400, 1.300) + o(-2.400, 2.400, 1.300) + o(2.400, 2.400, 1.300);
const note = (c) => o(-3.500, 6, 4, c, 3.200) + l('M.200 6V-9', c, 1.800) + p('M.200-9.500C2-5 7-5 6 1C5-2 2-3 .200-3Z', c);
const notes = (c) => o(-6, 6, 3.400, c, 2.700) + o(5, 4, 3.400, c, 2.700) + l('M-3 6V-7L8-9V4', c, 1.800) + l('M-3-6L8-8', c, 3);
const flake = (c) => times(6, (i) => t(l('M0 0V-9.500M0-5.500L-2.800-8M0-5.500L2.800-8', c, 1.700), 0, 0, i * 60));
const fish = (c) => p('M-10-5L-5 0C-1-7 7-6 10 0C7 6-1 7-5 0L-10 5Z', c) + o(5, -1.200, 1.200);
const paw = (c) => p('M0 0C5 0 7 9 2.500 9C1 9-1 9-2.500 9C-7 9-5 0 0 0Z', c) + o(-7, -.500, 2.200, c, 3) + o(-2.800, -5.500, 2.300, c, 3.200) + o(2.800, -5.500, 2.300, c, 3.200) + o(7, -.500, 2.200, c, 3);
const gear = (c) => times(8, (i) => t(`<rect x="-1.800" y="-10" width="3.600" height="5" rx=".800" fill="${c}"/>`, 0, 0, i * 45)) + o(0, 0, 7, c) + o(0, 0, 2.800);
const cap = (c) => p('M-3 1H3L4 9H-4Z', '#fff0dc') + p('M-10 2C-10-12 10-12 10 2Q0 5-10 2Z', c) + o(-4, -3, 1.700, '#fff8') + o(3.500, -4.500, 1.500, '#fff8') + o(4.500, 0, 1.200, '#fff8');
const eye = (c) => p('M-10 0Q0-10 10 0Q0 10-10 0Z', '#fff4e0') + o(0, 0, 4.300, c) + o(0, 0, 2) + o(1.200, -1.300, .800, '#fff');
const gem = (c) => p('M-6-8H6L10-2L0 10L-10-2Z', c) + l('M-10-2H10M-3-2L0 9M3-2L0 9M-6-8L-3-2L0-8L3-2L6-8', '#fff9', .900);
const lantern = (c) => l('M0-10V-7', '#ffe0a0') + p('M-4-7H4C10-4 10 5 4 8H-4C-10 5-10-4-4-7Z', c) + l('M0-7V8M-4-6C-7-3-7 4-4 7M4-6C7-3 7 4 4 7', '#0004', 1) + l('M0 8V10', '#ffe0a0');

/** id: [colours, shapes] */
const SETS = {
  quilt: [['#e0b070', '#d98a78', '#a9c06a'], [button]],
  theatre: [['#ffb0b0', '#ffd08a', '#e2574c'], [(c) => p('M-8-8Q0-5 8-8V0Q7 9 0 10Q-7 9-8 0Z', c) + l('M-5-1Q-3.500-3-2-1M2-1Q3.500-3 5-1M-4 3Q0 8 4 3'), (c) => p(poly(5, 10, 4.500), c)]],
  papersea: [['#f4ead2', '#7fb4d8', '#e2675c'], [(c) => p('M-10 1H10L6 8H-6Z', c) + p('M0-9V0H-7Z', c) + p('M1.500-9V0H8Z', '#fff8'), fish]],
  musicbox: [['#e3bd5f', '#f4dca0', '#c99a4a'], [notes, (c) => gear(c)]],
  wardrobe: [['#a9abf0', '#f0d8a0', '#d9a0c8'], [(c) => p(crescent, c), (c) => l('M0-4V-6C0-10 5-9 3.500-6.500', c, 1.700) + l('M0-4L10 5H-10Z', c, 2)]],
  attic: [['#ffc060', '#ff8a4c', '#f4e4c0'], [(c) => p('M0-10C6-3 7 1 5 5A5.500 5.500 0 0 1-5 5C-7 1-3-2 0-10Z', c) + p('M0-1C3 2 3 7 0 7C-3 7-3 2 0-1Z', '#fff4c0'), (c) => p('M-3-1H3V9H-3Z', c) + p('M0-10C3-6 2-3 0-3C-2-3-3-6 0-10Z', '#ffd060')]],
  letter: [['#f3ead6', '#e08a7c', '#8fb0d8'], [(c) => p('M-10-6H10V7H-10Z', c) + l('M-10-6L0 2L10-6', '#0006') + o(0, 2.500, 2.300, '#c9473f'), (c) => t(p('M-1.500 9L-3-3C-3-8 0-11 0-11C0-11 4-8 3-3L1.500 9Z', c) + l('M0-9V9', '#0005', 1), 0, 0, 35)]],
  garden: [['#e8a8b8', '#f0d070', '#a8c878'], [(c) => petals(6, c) + o(0, 0, 3.200, '#8a5a3c'), (c) => c === '#a8c878' ? p(leaf, c) + l('M0-7V9', '#0005', 1) : o(0, 1, 7, '#d9584c', 7.500) + p('M-5-5Q0-11 5-5Z', D) + l('M0-5V8', D, 1.200) + o(-3.500, 0, 1.400) + o(3.500, 0, 1.400) + o(-3, 5, 1.200) + o(3, 5, 1.200)]],
  globe: [['#e4f6ff', '#9cd8ec', '#ffffff'], [flake, (c) => p('M0-10L4-4H2L6 2H3L8 8H-8L-3 2H-6L-2-4H-4Z', '#7cb89c') + p('M0-10L2.500-6.200Q0-5-2.500-6.200Z', c) + p('M-1.500 8H1.500V10H-1.500Z', '#9c7050')]],
  piano: [['#8ce0e8', '#ffb09c', '#f0f6ff'], [fish, (c) => p('M-8-1C-8-12 8-12 8-1Z', c) + l('M-5 0Q-7 4-5 9M0 0Q2 4 0 9M5 0Q7 4 5 9', c, 1.700)]],
  station: [['#e8604c', '#f0e4cc', '#8cb0c8'], [(c) => p('M-7-9H7Q9-9 9-6V6H-9V-6Q-9-9-7-9Z', c) + p('M-6-6H6V-1H-6Z', '#fff2c0') + o(-5, 3, 1.500, '#ffe890') + o(5, 3, 1.500, '#ffe890') + l('M-6 6L-8 9.500M6 6L8 9.500', c, 1.800), (c) => o(0, 0, 9.500, c) + o(0, 0, 7.500, '#fff8ea') + l('M0 0V-5.500M0 0L4 2')]],
  eyelid: [['#c8a8e8', '#ffb8c4', '#f4dca0'], [(c) => p('M-10-2Q0 9 10-2Q0-9-10-2Z', c) + l('M-10-2Q0 9 10-2M-6 2L-8 6M-2 4L-3 8.500M2 4L3 8.500M6 2L8 6'), (c) => l('M-9-7H-3L-9 0H-3M1 0H9L1 9H9', c, 2.200)]],
  yard: [['#a4d070', '#f4a060', '#fff0c0'], [(c) => c === '#a4d070' ? o(0, 0, 9.500, '#d4ec60') + l('M-7-6Q0 0-7 6M7-6Q0 0 7 6', '#fff', 1.500) : petals(8, '#fff', 5.800, 2.100, 4) + o(0, 0, 3.400, '#f4c040'), (c) => t(p('M-6-2C-12-8-10 4-6 2H6C10 4 12-8 6-2C12-10 8 8 6 2V-2Z M-5-2.500H5V2.500H-5Z', '#fff0d8') + o(-6.500, -2.500, 3.200, '#fff0d8') + o(-6.500, 2.500, 3.200, '#fff0d8') + o(6.500, -2.500, 3.200, '#fff0d8') + o(6.500, 2.500, 3.200, '#fff0d8'), 0, 0, c === '#f4a060' ? -30 : 20)]],
  layby: [['#f0b048', '#e4684c', '#8cc0d0'], [(c) => p('M-10 4V-1L-6-2L-3-7H4L7-2L10-1V4Z', c) + p('M-4.500-2.500L-2.500-5.500H0V-2.500ZM1.500-2.500V-5.500H3.500L5-2.500Z', '#e8f8ff') + o(-5.500, 5, 2.800) + o(5.500, 5, 2.800), (c) => p('M-3-9H3L7 7H-7Z', '#f08040') + p('M-4-3H4L5 1H-5Z', '#fff') + p('M-9 7H9V9.500H-9Z', c)]],
  allotment: [['#f09048', '#e0584c', '#b0d868'], [(c) => c === '#b0d868' ? p('M-10-3Q0 11 10-3Q6 9 0 9Q-6 9-10-3Z', c) + o(-4, 3.500, 2.200, '#e4f4a0') + o(0, 5, 2.300, '#e4f4a0') + o(4, 3.500, 2.200, '#e4f4a0') : p('M0 10C-6 2-6-4-4-5Q0-7 4-5C6-4 6 2 0 10Z', c) + l('M0-6V-10M-1-6L-5-9.500M1-6L5-9.500', '#7cb850', 2), (c) => o(0, 1, 8.500, c, 7.800) + p(poly(5, 5, 1.800), '#5c9c44', 'transform="translate(0 -6)"')]],
  scrapyard: [['#ffc040', '#c8d0dc', '#e8684c'], [(c) => p(poly(6, 10), c) + o(0, 0, 4.200), gear, (c) => p('M-9-8H-4V1A4 4 0 0 0 4 1V-8H9V1A9 9 0 0 1-9 1Z', c) + p('M-9-8H-4V-4H-9ZM4-8H9V-4H4Z', '#f0f4ff')]],
  harbour: [['#ffffff', '#f0a03c', '#7cc0dc'], [(c) => l('M0-5V9M-8 2Q-7 9 0 9Q7 9 8 2M-4-2.500H4', c, 2.200) + `<circle cy="-7.200" r="2.300" fill="none" stroke="${c}" stroke-width="1.800"/>`, (c) => p('M0 8L-9-2C-8-9 8-9 9-2Z', c) + l('M0 8V-7M0 8L-4.500-6.500M0 8L4.500-6.500', '#0004', 1), (c) => p('M-7-1H7V8H-7Z', '#e8584c') + p('M-8-9H8L5-1H-5Z', c) + l('M-7 4H7', '#fff', 2)]],
  corn: [['#f4c848', '#e89040', '#d8b070'], [(c) => o(0, -1, 4.800, c, 9) + l('M-3-6H3M-4-3H4M-4.500 0H4.500M-4 3H4M0-9V7', '#0004', .900) + p('M0 10C-8 6-8-1-7-4C-4 0-1 4 0 10C1 4 4 0 7-4C8-1 8 6 0 10Z', '#8cb850'), (c) => p('M-10 7L10 7L9 3L3 0L5-7L0-9L-4-6L-3 0L-9 3Z', c) + l('M-5-.500H4', '#a0443c', 2)]],
  storm: [['#ffe060', '#a8c8e8', '#e8f0ff'], [(c) => p('M3-10L-6 1H-1L-3 10L6-2H1Z', c), (c) => p(drop, c), (c) => p('M-6 6C-12 6-11-2-6-2C-6-9 4-9 5-3C11-4 12 6 6 6Z', c)]],
  river: [['#a4d868', '#70c0e0', '#f4a8c0'], [(c) => o(0, 2, 9, '#8ccc60', 7) + o(-5, -5, 3.300, '#8ccc60') + o(5, -5, 3.300, '#8ccc60') + eyes(-5, 5, 1.500) + l('M-4 3Q0 6 4 3'), (c) => c === '#a4d868' ? p('M0 0L9-4A9.500 9.500 0 1 1 5-8Z', '#68b060') : c === '#f4a8c0' ? petals(7, c, 5, 2.300, 4.500) + o(0, 0, 2.800, '#ffe080') : fish(c)]],
  snowwood: [['#ffffff', '#b88860', '#c4e0f4'], [flake, (c) => p('M0-9C7-9 9-2 7 4L0 10L-7 4C-9-2-7-9 0-9Z', '#a87850') + l('M-7-2L0 2L7-2M-6 3L0 7L6 3M-5-6L0-3L5-6', '#e0b888', 1.500), (c) => p('M0-10L4-4H2L6 2H3L8 8H-8L-3 2H-6L-2-4H-4Z', '#5c9c88') + p('M0-10L3-5.500H-3Z', c)]],
  market: [['#f06050', '#ffc050', '#f090a0'], [lantern, (c) => l('M0-10V10', '#d8b080', 1.500) + o(0, -5, 3.800, '#f4a8b8') + o(0, 1, 3.800, '#fff4e0') + o(0, 7, 3, '#a8d078'), (c) => p('M-9-1H9Q8 8 3 8H-3Q-8 8-9-1Z', c) + l('M-5-4Q-7-6-5-9M0-4Q-2-6 0-9M5-4Q3-6 5-9', '#fff9', 1.300)]],
  roofs: [['#ffd878', '#e8846c', '#b0a8d8'], [(c) => p('M-2-9Q0-11 2-9Q7-7 7 3L9 6H-9L-7 3Q-7-7-2-9Z', c) + o(0, 7.500, 2.300, c), (c) => p('M-9 0L0-9L9 0V9H-9Z', c) + p('M-2.500 2H2.500V9H-2.500Z', D) + p('M4-9H7V-3L4-6Z', c), (c) => p(crescent, c)]],
  street: [['#ffd880', '#e0605c', '#9cc0e0'], [(c) => o(-4, 0, 5.500, c) + o(-4, 0, 2.300) + l('M1 0H10M6 0V4M9 0V4', c, 2.300), (c) => p('M-6 10V-6Q0-12 6-6V10Z', c) + p('M-3.500-4Q0-8 3.500-4V-1H-3.500Z', '#fff0b0') + o(3.300, 3, 1.200, '#ffe080'), paw]],
  ember: [['#ffb048', '#ff7a45', '#ffe4a0'], [(c) => p('M0-10C7-3 9 2 6 6Q3 10 0 10Q-3 10-6 6C-9 1-3-1-3-4C-1-3 0-6 0-10Z', c) + p('M0 0C4 4 3 8 0 8C-3 8-4 4 0 0Z', '#fff2b8'), (c) => p('M-9 2C-9-6-2-8 3-7C9-6 11 2 7 6C2 9-8 8-9 2Z', '#a89088') + l('M-4-1L0 2L4-2', c, 1.700)]],
  mushroom: [['#ff6c80', '#c888f0', '#6cd8b8'], [cap]],
  roots: [['#c89868', '#90c070', '#e8c878'], [(c) => c === '#90c070' ? p('M0 9C-1 1-1 0 0-1C-9 1-10-6-9-8C-3-9 0-6 0-1C0-7 4-10 9-9C10-3 6 0 0-1Z', c) : p('M-5-9H5V-7C5-4 9-2 9 9L5 5L2 10L0 5L-3 10L-5 5L-9 9C-9-2-5-4-5-7Z', c), (c) => p('M-9 9V-3H-5V9ZM-4 9V-7H0V9ZM1 9V-10H5V9ZM6 9V-5H9.500V9Z', '#e8c060') + l('M-10 9.500H10', c, 1.800)]],
  glowing: [['#70f0dc', '#f090d8', '#a8a0ff'], [(c) => p('M-8-1C-8-12 8-12 8-1Q4 2 0 0Q-4 2-8-1Z', c) + eyes(-4, 2.800, 1.100) + l('M-5 1Q-8 5-5 9.500M0 1Q2 5 0 9.500M5 1Q8 5 5 9.500', c, 1.700), (c) => o(0, 0, 9, '#fff1') + `<circle r="8.500" fill="none" stroke="${c}" stroke-width="1.700"/>` + o(-3, -3, 2, '#fffc')]],
  papersky: [['#ffffff', '#ffd860', '#b0c0f8'], [(c) => c === '#ffd860' ? times(8, (i) => t(p('M-2.400-6L0-10.500L2.400-6Z', '#ffa850'), 0, 0, i * 45)) + o(0, 0, 6.300, c) + eyes(-1, 2.200, .900) + l('M-2.500 1.800Q0 4 2.500 1.800') : p('M-6 6C-12 6-11-2-6-2C-6-9 4-9 5-3C11-4 12 6 6 6Z', c), (c) => p('M-10-2L10-9L3 9L-1 2Z', c) + l('M10-9L-1 2', '#0004', 1.200)]],
  masks: [['#f4c050', '#c8dcff', '#e0708c'], [(c) => p('M-8-8Q0-5 8-8V0Q7 9 0 10Q-7 9-8 0Z', c) + l('M-5-2Q-3.500-4-2-2M2-2Q3.500-4 5-2') + p('M-4.500 2H4.500Q3 7 0 7Q-3 7-4.500 2Z', D), (c) => p('M-8-8Q0-5 8-8V0Q7 9 0 10Q-7 9-8 0Z', c) + l('M-5-3L-2-1.500M5-3L2-1.500M-3.500 6Q0 2 3.500 6') + o(3.700, 2, 1.200, '#5c9cf0')]],
  kaleido: [['#ff6c94', '#50d8c4', '#ffcf5c'], [gem, (c) => p(poly(6, 10, 5.500), c) + p(poly(6, 5.500), '#fff8') + o(0, 0, 1.800, c), (c) => p(poly(3, 10), c) + p(poly(3, 5, 5, Math.PI), '#fff8')]],
  beyond: [['#ffe09c', '#9cecff', '#c0a4ff'], [(c) => o(0, 0, 6, c) + `<ellipse rx="10.500" ry="3.200" fill="none" stroke="#fff6dc" stroke-width="1.500" transform="rotate(-20)"/>` + `<path d="M-5.600-2A6 6 0 0 1 5.600-2Z" fill="${c}"/>`, (c) => p(spark, c), (c) => p(crescent, c)]],
  statics: [['#dce8f8', '#70d0d0', '#e070c0'], [(c) => l('M0-6L-4-10M0-6L4-10', c, 1.500) + p('M-9-6H9V8H-9Z', c) + p('M-6.500-3.500H4V5.500H-6.500Z', '#28304c') + l('M-5-1H1M-3 2H3', '#fffb', 1.200) + o(6.500, -1, 1) + o(6.500, 3, 1), (c) => p('M-9-8H-3V-3H-9ZM0-9H5V-5H0ZM-5-1H3V4H-5ZM5 0H9V6H5ZM-9 6H-4V9.500H-9ZM0 6H3V9H0Z', c)]],
  breath: [['#a0e8c8', '#c8b0f8', '#ffc8e0'], [(c) => t(times(5, (i) => t(p('M0 0C-4-5-3-10 0-13C3-10 4-5 0 0Z', c), 0, 0, (i - 2) * 38)), 0, 6), (c) => l('M-9-3H3C8-3 7-9 3-8M-9 1H7C11 1 10 7 6 6M-7 5H0', c, 1.900)]],
  eyes: [['#50c8b0', '#f0a848', '#b080f0'], [eye]],
  mirrors: [['#c4ecff', '#d0b8ff', '#a0f0d8'], [(c) => p('M-2-10L7-5L4 9L-7 6L-8-4Z', c) + l('M-4-4L2-7M-4 2L4-3', '#fffc', 1.500), (c) => o(0, -3, 6.800, '#e8c078', 7) + o(0, -3, 5, c, 5.200) + p('M-1.500 4H1.500V10H-1.500Z', '#e8c078') + l('M-2.500-2L1-6', '#fff', 1.300)]],
  small: [['#ff9c6c', '#7cc4f0', '#ffe070'], [(c) => p('M-8-8H8V8H-8Z', c) + `<text y="5" font-size="13" font-weight="700" text-anchor="middle" font-family="Georgia, serif" fill="#fff">${c === '#ff9c6c' ? 'A' : c === '#7cc4f0' ? 'B' : 'C'}</text>`, (c) => t(p('M-3-5L0-10.500L3-5V10H-3Z', c) + p('M-1.200-8L0-10.500L1.200-8Z', D) + l('M-3-2H3M-3 6H3', '#0004', 1), 0, 0, 30), (c) => o(0, 0, 9.500, c) + p('M0-9.500A9.500 9.500 0 0 1 8.200 4.700L0 0ZM0 0L-8.200 4.700A9.500 9.500 0 0 1-8.200-4.700Z', '#fff9')]],
  melt: [['#a870e8', '#58c890', '#f0c060'], [(c) => p('M-9-3C-9-12 9-12 9-3V4Q9 7 7 7Q5 7 5 4Q5 2 3.500 2Q2 2 2 5V8Q2 10.500 0 10.500Q-2 10.500-2 8V3Q-2 1-3.500 1Q-5 1-5 4Q-5 6-7 6Q-9 6-9 3Z', c), (c) => p('M-9-2C-9-11 9-11 9-2C9 4 7 4 6 8Q4 11 3 7C2 4-2 5-3 8C-5 11-9 4-9-2Z', '#f4e8d0') + l('M0-3V-7M0-3L4-1', D) + o(0, -3, 1, c)]],
  stairs: [['#b0a4f0', '#f0d090', '#80d0e0'], [(c) => p('M-10 9V4H-5V-1H0V-6H5V-10H10V9Z', c), (c) => l('M0 0C2-2 4 1 1 3C-3 5-6 0-3-4C1-8 8-5 8 1C8 8-1 11-7 7', c, 2.100)]],
  matrix: [['#ffd070', '#80f0c0', '#e090ff'], [(c) => times(6, (i) => `<circle cx="${(Math.sin(i * Math.PI / 3) * 4.500).toFixed(1)}" cy="${(-Math.cos(i * Math.PI / 3) * 4.500).toFixed(1)}" r="4.700" fill="none" stroke="${c}" stroke-width="1.200"/>`) + `<circle r="4.700" fill="none" stroke="${c}" stroke-width="1.200"/>`, (c) => petals(8, c, 5.600, 1.900, 4.300) + o(0, 0, 2.400, '#fff')]],
  between: [['#ffd08a', '#c8b0f0', '#90d0c0'], [note, notes, (c) => p(heart, c)]],
};
const picture = (inner) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 24 24">${inner}</svg>`)}")`;
const made = new Map();
export const DANCERS = Object.keys(SETS);
/** The pictures for a place, in the order they stand: every shape in every colour, never two alike side by side. */
export function dancers(place) {
  const id = Object.hasOwn(SETS, place) ? place : 'between';
  if (!made.has(id)) { const [colours, shapes] = SETS[id], n = colours.length * shapes.length * (colours.length === shapes.length ? colours.length : 1); made.set(id, Array.from({ length: n }, (_, i) => picture(shapes[i % shapes.length](colours[(i + (colours.length === shapes.length ? Math.floor(i / shapes.length) : 0)) % colours.length])))); }
  return made.get(id);
}
