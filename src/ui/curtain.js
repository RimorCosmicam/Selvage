// The curtain between two maps. It closes on the map that is over, in that map's own cloth; the next one is chosen in front of it;
// then, from the middle outwards, every fold turns over and is the next map's curtain, which opens.
import { PALETTES } from '../render/palettes.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos;
// [cloth, what is woven into it, the colour of the weave (else the place's trim)]
const CLOTH = {
  theatre: [0xa8283a, 'star'], quilt: [0xa85c78, 'patch', 0xe8cfa0], papersea: [0x2c7890, 'scale', 0xd8ecdc], musicbox: [0x7c2c3c, 'note'], wardrobe: [0x4c4a90, 'moon', 0xe6e2d2], attic: [0x8c4830, 'tartan', 0xe0b070], letter: [0x3c4680, 'script', 0xe9dfc8], garden: [0x8c4458, 'leaf', 0xd8d4a4],
  globe: [0xb02c40, 'flake', 0xffffff], piano: [0x1c4850, 'keys', 0xe8dfc4], station: [0x2c6450, 'clock', 0xe8d49c], eyelid: [0x8c4070, 'lash', 0xf4c8a8],
  yard: [0x4c8c48, 'daisy', 0xfff8e4], layby: [0xc0583c, 'dash', 0xf8e4b0], corn: [0xb07020, 'wheat', 0xffe09c], storm: [0x34507c, 'rain', 0xc4dcf8], river: [0x208078, 'wave', 0xccf4e4], snowwood: [0x685c9c, 'flake', 0xffffff], market: [0xb82840, 'stripe', 0xf6d890], roofs: [0x34488c, 'scale', 0xe08c5c], street: [0x7c3440, 'brick', 0xe8b878],
  allotment: [0x5c7c3c, 'sprig', 0xf0e4a8], scrapyard: [0xa8602c, 'nut', 0xf4d890], harbour: [0x24587c, 'anchor', 0xf4ecd8], roots: [0x3c5444, 'root', 0xd8c490], glowing: [0x123c5c, 'jelly', 0x8cfff0], papersky: [0x7c84cc, 'cloud', 0xffffff],
  masks: [0x4c1c64, 'mask', 0xf0c060], kaleido: [0x4c2c94, 'gem', 0xffe8a0], beyond: [0x1c2068, 'orbit', 0xffe09c], statics: [0x3c4464, 'noise', 0xdce8f8],
  ember: [0x6c3428, 'flame', 0xf8a850], mushroom: [0x5c3484, 'cap', 0xa8e0a4], breath: [0x9040a0, 'petal', 0xf8c4f0], eyes: [0x1c6c60, 'eye', 0xd4f8b8], mirrors: [0x5450a0, 'shard', 0xb8f0e0], small: [0x64388c, 'scribble', 0xd8ec7c], melt: [0x7024a0, 'drop', 0x68f090], stairs: [0x40387c, 'cube', 0xb8a8ec], matrix: [0x180c48, 'net', 0x54f8a0],
};
const rgb = (c, k = 1, to = 0) => { const f = (s) => Math.round(Math.min(255, ((c >> s) & 255) * k + to)); return `rgb(${f(16)},${f(8)},${f(0)})`; };
const path = (g, pts, shut = true) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); if (shut) g.closePath(); };
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const petals = (g, n, r, w) => { for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU); g.beginPath(); g.ellipse(0, -r * .58, w, r * .44, 0, 0, TAU); g.fill(); g.restore(); } };
/** One motif about 60 across round 0,0. Fill and stroke are already the colour of the weave. */
const WEAVE = {
  star: (g) => { path(g, Array.from({ length: 10 }, (_, i) => [S(i * PI / 5) * (i & 1 ? 11 : 27), -C(i * PI / 5) * (i & 1 ? 11 : 27)])); g.fill(); },
  moon: (g) => { g.beginPath(); g.arc(0, 0, 24, .7, TAU - .7); g.arc(9, 0, 18, TAU - .95, .95, true); g.fill(); dot(g, 24, -20, 3); dot(g, 30, 8, 2); },
  note: (g) => { g.beginPath(); g.ellipse(-12, 20, 9, 7, -.4, 0, TAU); g.ellipse(16, 14, 9, 7, -.4, 0, TAU); g.fill(); g.beginPath(); g.moveTo(-4, 18); g.lineTo(-4, -20); g.lineTo(24, -26); g.lineTo(24, 12); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(-4, -18); g.lineTo(24, -24); g.stroke(); },
  script: (g) => { for (const y of [-16, 0, 16]) { g.beginPath(); for (let x = -34; x <= 34; x += 2) g.lineTo(x + S(x * .55 + y) * 3.4, y + C(x * .55 + y) * (4 + S(x * .2 + y) * 3)); g.stroke(); } },
  leaf: (g) => { g.beginPath(); g.moveTo(0, 30); g.quadraticCurveTo(4, 0, 0, -30); g.stroke(); for (let i = 0; i < 5; i++) for (const s of [1, -1]) { g.beginPath(); g.ellipse(s * 11, 18 - i * 10, 11 - i, 4, s * -.6, 0, TAU); g.fill(); } },
  flake: (g) => { for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -28); g.moveTo(-8, -24); g.lineTo(0, -16); g.lineTo(8, -24); g.moveTo(-6, -14); g.lineTo(0, -8); g.lineTo(6, -14); g.stroke(); g.restore(); } },
  clock: (g) => { g.beginPath(); g.arc(0, 0, 25, 0, TAU); g.stroke(); for (let i = 0; i < 12; i++) dot(g, S(i * PI / 6) * 19, C(i * PI / 6) * 19, i % 3 ? 1.4 : 2.8); g.beginPath(); g.moveTo(0, -14); g.lineTo(0, 0); g.lineTo(9, 5); g.stroke(); },
  lash: (g) => { g.beginPath(); g.arc(0, -16, 30, .45, PI - .45); g.stroke(); for (let i = 0; i < 7; i++) { const a = .55 + i * .34; g.beginPath(); g.moveTo(C(a) * 30, -16 + S(a) * 30); g.lineTo(C(a) * 42, -16 + S(a) * 41); g.stroke(); } },
  daisy: (g) => { petals(g, 9, 28, 5.5); g.fillStyle = '#f4c030'; dot(g, 0, 0, 8); },
  dash: (g) => { g.fillRect(-4, -30, 8, 26); g.fillRect(-4, 12, 8, 26); }, wheat: (g) => { g.beginPath(); g.moveTo(0, 36); g.lineTo(0, -20); g.stroke(); for (let i = 0; i < 5; i++) for (const s of [1, -1]) { g.beginPath(); g.ellipse(s * 7, 4 - i * 9, 9, 4, s * -.95, 0, TAU); g.fill(); } g.beginPath(); g.ellipse(0, -40, 4, 9, 0, 0, TAU); g.fill(); },
  rain: (g) => { for (const [x, y] of [[-16, -10], [8, -26], [20, 10], [-6, 20]]) { g.beginPath(); g.moveTo(x + 6, y - 11); g.lineTo(x - 5, y + 11); g.stroke(); } },
  wave: (g) => { for (const y of [-12, 6]) { g.beginPath(); for (let x = -40; x <= 40; x += 2) g.lineTo(x, y + S(x * .157) * 7); g.stroke(); } },
  flame: (g) => { g.beginPath(); g.moveTo(0, -34); g.bezierCurveTo(4, -14, 22, -6, 17, 12); g.bezierCurveTo(14, 28, -14, 28, -17, 12); g.bezierCurveTo(-20, -2, -4, -10, 0, -34); g.fill(); },
  cap: (g) => { g.beginPath(); g.arc(0, 0, 24, PI, 0); g.quadraticCurveTo(0, 9, -24, 0); g.fill(); g.beginPath(); g.moveTo(-6, 4); g.quadraticCurveTo(-3, 18, -9, 27); g.lineTo(9, 27); g.quadraticCurveTo(3, 18, 6, 4); g.fill(); g.globalCompositeOperation = 'destination-out'; dot(g, -9, -9, 4); dot(g, 6, -14, 5); dot(g, 14, -5, 3); g.globalCompositeOperation = 'source-over'; },
  petal: (g) => { petals(g, 8, 30, 7); }, eye: (g) => { g.beginPath(); g.moveTo(-32, 0); g.quadraticCurveTo(0, -30, 32, 0); g.quadraticCurveTo(0, 30, -32, 0); g.stroke(); dot(g, 0, 0, 10); },
  shard: (g) => { for (const p of [[[0, -32], [15, 0], [0, 4]], [[0, -32], [-15, 0], [0, 4]], [[-15, 4], [0, 32], [0, 8]], [[15, 4], [0, 32], [0, 8]]]) { path(g, p); g.stroke(); } },
  scribble: (g) => { g.lineWidth = 5; g.beginPath(); for (let i = 0; i < 60; i++) { const a = i * .3, r = i * .46; g.lineTo(C(a) * r, S(a) * r); } g.stroke(); }, drop: (g) => { g.beginPath(); g.moveTo(0, -32); g.bezierCurveTo(4, -8, 17, 0, 15, 13); g.arc(0, 13, 15, 0, PI); g.bezierCurveTo(-17, 0, -4, -8, 0, -32); g.fill(); },
  cube: (g) => { const p = (i) => [S(i * PI / 3) * 27, -C(i * PI / 3) * 27]; path(g, [0, 1, 2, 3, 4, 5].map(p)); g.stroke(); for (const i of [1, 3, 5]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(...p(i)); g.stroke(); } },
  sprig: (g) => { g.beginPath(); g.moveTo(0, 32); g.quadraticCurveTo(2, 8, 0, -6); g.stroke(); for (const q of [1, -1]) { g.beginPath(); g.ellipse(q * 13, -13, 15, 7, q * -.6, 0, TAU); g.fill(); } dot(g, 0, 30, 5); },
  nut: (g) => { path(g, Array.from({ length: 6 }, (_, i) => [S(i * PI / 3) * 27, -C(i * PI / 3) * 27])); g.stroke(); g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.stroke(); },
  anchor: (g) => { g.beginPath(); g.arc(0, -24, 7, 0, TAU); g.moveTo(0, -17); g.lineTo(0, 28); g.moveTo(-13, -8); g.lineTo(13, -8); g.moveTo(-25, 8); g.quadraticCurveTo(-18, 28, 0, 29); g.quadraticCurveTo(18, 28, 25, 8); g.stroke(); },
  root: (g) => { for (const [a, b] of [[-26, 30], [-10, 34], [9, 33], [25, 28]]) { g.beginPath(); g.moveTo(0, -30); g.bezierCurveTo(a * .1, -4, a * 1.3, 4, a, b); g.stroke(); } g.beginPath(); g.arc(0, -30, 9, PI, 0); g.fill(); },
  jelly: (g) => { g.beginPath(); g.arc(0, -6, 23, PI, 0); g.quadraticCurveTo(12, 2, 0, -3); g.quadraticCurveTo(-12, 2, -23, -6); g.fill(); for (const x of [-14, -5, 5, 14]) { g.beginPath(); g.moveTo(x, 2); g.bezierCurveTo(x + 7, 12, x - 7, 20, x + 2, 32); g.stroke(); } },
  cloud: (g) => { g.beginPath(); g.arc(-16, 6, 13, PI * .5, PI * 1.5); g.arc(-4, -10, 15, PI * 1.05, PI * 1.85); g.arc(17, 2, 15, PI * 1.4, PI * .5); g.closePath(); g.fill(); },
  mask: (g) => { g.beginPath(); g.moveTo(-32, -12); g.quadraticCurveTo(-14, -20, 0, -10); g.quadraticCurveTo(14, -20, 32, -12); g.quadraticCurveTo(28, 16, 10, 13); g.quadraticCurveTo(0, 4, -10, 13); g.quadraticCurveTo(-28, 16, -32, -12); g.fill(); g.globalCompositeOperation = 'destination-out'; for (const q of [1, -1]) { g.beginPath(); g.ellipse(q * 14, -2, 7, 4, q * -.2, 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-over'; },
  gem: (g) => { for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * PI / 3); path(g, [[0, 0], [9, -16], [0, -31], [-9, -16]]); if (i & 1) g.fill(); else g.stroke(); g.restore(); } },
  orbit: (g) => { dot(g, 0, 0, 8); for (const t of [.5, -.6]) { g.beginPath(); g.ellipse(0, 0, 31, 11, t, 0, Math.PI * 2); g.stroke(); dot(g, Math.cos(t) * 31, Math.sin(t) * 31, 4.5); } for (const [x, y] of [[-24, -27], [25, 27]]) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i & 1 ? 2.4 : 9; g.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); } g.closePath(); g.fill(); } },
  noise: (g) => { for (let i = 0; i < 26; i++) { const q = (S(i * 91.7) * 9301) % 1, z = (S(i * 47.3) * 7717) % 1; g.globalAlpha = .4 + Math.abs(q) * .6; g.fillRect(q * 34, z * 34, 5 + Math.abs(z) * 14, 4); } g.globalAlpha = 1; },
  net: (g) => { for (const r of [30, 15]) { path(g, [[0, -r], [r, 0], [0, r], [-r, 0]]); g.stroke(); } dot(g, 0, 0, 3); },
};
const W = 1100, H = 1000, FOLDS = 11;
/** Cloths that cover everything, rather than repeat a motif. */
const ALL = {
  patch(g, c) { for (let y = 0; y < 10; y++) for (let x = 0; x < 11; x++) { g.globalAlpha = .5; g.fillStyle = [rgb(c, 1), '#7c86a8', '#c8a07c', '#e0cfa8', '#8c6c90'][(x * 3 + y * 7 + (x * y) % 4) % 5]; g.fillRect(x * 100, y * 100, 100, 100); g.globalAlpha = .7; g.setLineDash([12, 8]); g.strokeRect(x * 100 + 7, y * 100 + 7, 86, 86); } g.setLineDash([]); },
  scale(g) { for (let y = 11; y >= 0; y--) for (let x = 0; x < 13; x++) for (const r of [50, 36, 22]) { g.globalAlpha = r === 50 ? .6 : .34; g.beginPath(); g.arc(x * 100 - (y & 1 ? 50 : 0), y * 50 * 2 - 40, r, 0, PI); g.stroke(); } },
  tartan(g) { for (let i = -1; i < 12; i++) for (const [o, w, a] of [[0, 26, .3], [44, 6, .5], [60, 6, .5]]) { g.globalAlpha = a; g.fillRect(i * 110 + o, 0, w, H); g.fillRect(0, i * 110 + o, W, w); } },
  stripe(g) { g.globalAlpha = .88; for (let i = 0; i < FOLDS; i += 2) g.fillRect((i + .5) * W / FOLDS, 0, W / FOLDS, H); }, keys(g) { for (let i = 0; i < 22; i++) { g.globalAlpha = .8; g.fillRect(i * 50 + 3, 640, 44, H); if (i % 7 !== 2 && i % 7 !== 6) { g.fillStyle = '#10161c'; g.globalAlpha = 1; g.fillRect(i * 50 + 34, 640, 30, 190); g.fillStyle = g.strokeStyle; } } },
  brick(g) { g.globalAlpha = .55; for (let y = 0; y < 18; y++) for (let x = -1; x < 12; x++) g.strokeRect(x * 104 + (y & 1 ? 52 : 0), y * 56, 104, 56); },
};
const made = new Map();
/** Both halves and the pelmet of one place. */
function clothOf(dream) {
  if (made.has(dream)) { const m = made.get(dream); made.delete(dream); made.set(dream, m); return m; }
  const [base, weave, ink] = CLOTH[dream] ?? CLOTH.theatre, trim = (PALETTES[dream] ?? PALETTES.theatre).trim, col = rgb(ink ?? trim), deep = rgb(base, .3), light = rgb(base, 1.35, 50);
  const plain = document.createElement('canvas'); plain.width = W; plain.height = H; let g = plain.getContext('2d'); g.fillStyle = rgb(base); g.fillRect(0, 0, W, H);
  const layer = document.createElement('canvas'); layer.width = W; layer.height = H; const l = layer.getContext('2d'); l.fillStyle = l.strokeStyle = col; l.lineWidth = 4; l.lineCap = l.lineJoin = 'round';
  if (ALL[weave]) ALL[weave](l, base); else for (let y = 0; y < 8; y++) for (let x = 0; x < 7; x++) { l.save(); l.translate(x * 183 + (y & 1 ? 137 : 46), y * 122 + 40); l.scale(1.15, 1.15); l.rotate(/star|leaf|scribble|cap/.test(weave) ? S(x * 5 + y * 3) * .3 : 0); WEAVE[weave](l); l.restore(); }
  g.globalAlpha = .62; g.drawImage(layer, 0, 0); g.globalAlpha = 1;
  // folds, lit from one side, on top of the weave
  const w = W / FOLDS; for (let i = 0; i < FOLDS; i++) { const q = g.createLinearGradient(i * w, 0, (i + 1) * w, 0); for (const [t, c, a] of [[0, deep, .92], [.16, deep, .55], [.42, deep, 0], [.60, light, .10], [.72, light, .42], [.84, light, .06], [.93, deep, .3], [1, deep, .92]]) q.addColorStop(t, c.replace('rgb', 'rgba').replace(')', `,${a})`)); g.fillStyle = q; g.fillRect(i * w, 0, w + 1, H); }
  for (let i = 0; i < 3600; i++) { g.globalAlpha = .05; g.fillStyle = i & 1 ? light : '#000'; g.fillRect(Math.random() * W, Math.random() * H, 1.5, 7 + Math.random() * 18); } g.globalAlpha = 1;
  const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, 'rgba(8,2,12,.6)'); q.addColorStop(.32, 'rgba(8,2,12,.05)'); q.addColorStop(.8, 'rgba(8,2,12,0)'); q.addColorStop(1, 'rgba(8,2,12,.45)'); g.fillStyle = q; g.fillRect(0, 0, W, H);
  const band = (k, y, h) => { const b = k.createLinearGradient(0, y, 0, y + h); b.addColorStop(0, rgb(trim, .5)); b.addColorStop(.35, rgb(trim, 1.05, 30)); b.addColorStop(.65, rgb(trim, .85)); b.addColorStop(1, rgb(trim, .42)); k.fillStyle = b; k.fillRect(0, y, k.canvas.width, h); };
  band(g, H - 108, 24); band(g, H - 76, 6); for (let x = 0; x < W; x += 6) { g.fillStyle = rgb(trim, [1, .7, 1.15][(x / 6) % 3 | 0]); g.fillRect(x, H - 66, 4.4, 48 + S(x * .7) * 6); } g.fillStyle = rgb(base, .5); for (let x = 0; x < W; x += 26) dot(g, x + 13, H - 96, 4.5);
  const edge = document.createElement('canvas'); edge.width = 24; edge.height = H; const k = edge.getContext('2d'), b = k.createLinearGradient(0, 0, 24, 0); b.addColorStop(0, rgb(trim, .5)); b.addColorStop(.4, rgb(trim, 1.05, 30)); b.addColorStop(1, rgb(trim, .5)); k.fillStyle = b; k.fillRect(0, 0, 24, H); k.strokeStyle = rgb(base, .5); k.lineWidth = 3; for (let y = 0; y < H; y += 20) { k.beginPath(); k.moveTo(4, y); k.lineTo(20, y + 11); k.stroke(); }
  // the pelmet: swags with tassels between
  const top = document.createElement('canvas'), PW = top.width = 2000; top.height = 230; const t = top.getContext('2d'), n = 7, s = PW / n;
  for (let i = 0; i < n; i++) { const x = i * s, swag = (d) => { t.beginPath(); t.moveTo(x - 4, 0); t.lineTo(x + s + 4, 0); t.lineTo(x + s + 4, 40); t.quadraticCurveTo(x + s / 2, 40 + d * 2, x - 4, 40); t.closePath(); }; swag(88); t.fillStyle = rgb(trim, .9); t.fill(); t.save(); swag(77); t.fillStyle = rgb(base); t.fill(); t.clip(); t.globalAlpha = .5; t.drawImage(layer, x, -20, s, s * H / W); for (let j = 0; j < 7; j++) { t.beginPath(); t.moveTo(x, 4 + j * 5); t.quadraticCurveTo(x + s / 2, 10 + j * 32, x + s, 4 + j * 5); t.lineWidth = 11; t.strokeStyle = j & 1 ? light : deep; t.globalAlpha = j & 1 ? .22 : .5; t.stroke(); } t.restore(); }
  for (let i = 0; i <= n; i++) { const x = i * s; t.fillStyle = rgb(trim, 1.1, 20); t.beginPath(); t.ellipse(x, 50, 15, 13, 0, 0, TAU); t.fill(); t.lineWidth = 4; for (let j = -4; j <= 4; j++) { t.strokeStyle = rgb(trim, j & 1 ? .7 : 1.05); t.beginPath(); t.moveTo(x + j * 2, 60); t.lineTo(x + j * 4.6, 132 - Math.abs(j) * 2); t.stroke(); } } band(t, 0, 24);
  const out = { plain, edge, top, spark: rgb(ink ?? trim, 1.1, 40) }; made.set(dream, out); if (made.size > 5) made.delete(made.keys().next().value); return out;
}

const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), ease = (t) => t * t * (3 - 2 * t);
export function createCurtain(still) {
  const el = document.createElement('canvas'), g = el.getContext('2d'); el.className = 'sv-curtain'; el.hidden = true; el.setAttribute('aria-hidden', 'true');
  let a = null, b = null, dream = null, shut = 0, turn = 0, busy = 0, job = 0, sparks = [];
  function draw(now) {
    const w = el.width = Math.round(Math.min(1920, innerWidth * Math.min(devicePixelRatio || 1, 1.5))), h = el.height = Math.round(w * innerHeight / innerWidth), half = w / 2; g.clearRect(0, 0, w, h);
    if (still()) { g.globalAlpha = shut; } const s = still() ? 1 : shut, reach = half * (.02 + .98 * s) + w * .004, fw = W / FOLDS, tight = 1 - s;
    for (const side of [0, 1]) for (let i = 0; i < FOLDS; i++) { // i counts from the wing to the middle
      const lag = Math.pow((i + 1) / FOLDS, 1 + tight * .7), from = Math.pow(i / FOLDS, 1 + tight * .7), x0 = from * reach - tight * half * .06, x1 = lag * reach - tight * half * .06, sway = S(now * .0011 + i * .9 + side * 2) * h * .004;
      const p = b ? clamp(turn * 2.1 - (FOLDS - 1 - i) / FOLDS * 1.1) : 0, k = Math.abs(C(p * PI)), cloth = p > .5 ? b : a, mid = (x0 + x1) / 2, wide = (x1 - x0) * Math.max(.02, k) + 1.5, sx = side ? (FOLDS - 1 - i) * fw : i * fw, dx = side ? w - mid - wide / 2 : mid - wide / 2;
      if (p > 0 && p < 1) { const bx = side ? w - x1 : x0, bw = x1 - x0 + 1; g.globalAlpha = 1; g.drawImage(b.plain, sx, 0, fw, H, bx, -h * .01 + sway, bw, h * 1.02); g.globalAlpha = .62 * (1 - p * .9); g.fillStyle = '#0c0612'; g.fillRect(bx, 0, bw, h); }
      if (!still()) g.globalAlpha = 1; g.drawImage(cloth.plain, sx, 0, fw, H, dx, -h * .01 + sway, wide, h * 1.02); const dim = (1 - k) * .6 + tight * .22; if (dim > .01) { g.globalAlpha = dim * (still() ? shut : 1); g.fillStyle = '#08030c'; g.fillRect(dx, 0, wide, h); g.globalAlpha = still() ? shut : 1; }
      if (i === FOLDS - 1) { const e = 24 * h / H; g.drawImage(cloth.edge, side ? w - x1 - e * .1 : x1 - e * .9, sway, e, h * .9); }
    }
    const ph = Math.min(h * .21, w * .115), up = b ? (turn < .5 ? ease(clamp(turn * 2.4)) : 1 - ease(clamp((turn - .56) * 2.4))) : 0, y = still() ? 0 : -ph * 1.1 * Math.max(1 - ease(clamp(s * 1.5)), up); g.drawImage((b && turn >= .5 ? b : a).top, 0, y, w, ph);
    for (const q of sparks) { const t = (now - q.t) / 900; if (t < 0 || t > 1) continue; g.globalAlpha = (1 - t) * .9; g.fillStyle = q.c; const r = q.r * w * (1 - t * .5), x = q.x * w + q.vx * w * t, yy = q.y * h + (t * t * .09 - q.vy * t) * h; g.save(); g.translate(x, yy); g.rotate(t * 3 + q.x * 9); g.fillRect(-r, -r * .22, r * 2, r * .44); g.fillRect(-r * .22, -r, r * .44, r * 2); g.restore(); } g.globalAlpha = 1;
  }
  /** Runs `step(0..1)` for so long. A newer job, or dropping the curtain, ends it at once. */
  const play = (ms, step) => new Promise((done) => { const mine = ++job, from = performance.now(); busy = mine; (function tick(now) { if (job !== mine) return done(false); const t = clamp((now - from) / ms); step(t); draw(now); if (t < 1) requestAnimationFrame(tick); else { busy = 0; rest(mine); done(true); } })(from); });
  /** Hanging still, it still breathes. */
  const rest = (mine) => { let n = 0; (function tick(now) { if (job !== mine || el.hidden || !shut) return; if (++n % 3 === 0) draw(now); requestAnimationFrame(tick); })(performance.now()); };
  return {
    el, get down() { return !el.hidden; }, get busy() { return !!busy; }, get dream() { return dream; },
    /** Paint a cloth ahead of time. */
    ready(id) { clothOf(id); },
    close(id) { dream = id; a = clothOf(id); b = null; turn = 0; sparks = []; el.hidden = false; return play(still() ? 260 : 1050, (t) => { shut = still() ? t : 1 - Math.pow(1 - t, 3); }); },
    async change(id) {
      if (id === dream) return true; b = clothOf(id); turn = 0; const now = performance.now(); sparks = still() ? [] : Array.from({ length: 90 }, () => { const x = Math.random(), d = Math.abs(x - .5) * 2; return { x, y: Math.random(), vx: (x - .5) * .12, vy: Math.random() * .1, r: .003 + Math.random() * .006, c: b.spark, t: now + 120 + d * 640 + Math.random() * 160 }; });
      const ok = await play(still() ? 260 : 1450, (t) => { turn = still() ? +(t > .5) : t; }); if (ok) { a = b; b = null; turn = 0; dream = id; sparks = []; draw(performance.now()); } return ok;
    },
    async open() { const ok = await play(still() ? 260 : 1250, (t) => { shut = still() ? 1 - t : 1 - t * t * (3 - 2 * t) * (.55 + .45 * t); if (t === 1) shut = 0; }); if (ok) { el.hidden = true; dream = null; } return ok; },
    drop() { job++; busy = 0; shut = 0; dream = null; el.hidden = true; },
  };
}
