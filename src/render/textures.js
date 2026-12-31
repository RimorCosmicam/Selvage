// Procedural canvas textures: small tiling materials plus one large painted floor per dream.
import * as THREE from 'three';
import { rng } from './shared.js';
import { HOMEFIBRE, homeFloors } from './homefloors.js';
import { MINDFIBRE, mindFloors } from './mindfloors.js';
import { NEWFIBRE, newFloors } from './newfloors.js';
import { SHIFTFIBRE, shiftFloors } from './shiftfloors.js';
import { TIDEFIBRE, tideFloors } from './tideplaces.js';

const canvas = (s) => { const c = document.createElement('canvas'); c.width = c.height = s; return c; };
const TAU = Math.PI * 2;

function toNormal(h, size, strength) {
  const out = canvas(size), o = out.getContext('2d'), img = o.createImageData(size, size), d = img.data, m = size - 1;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    const l = h[y * size + ((x - 1) & m)], r = h[y * size + ((x + 1) & m)];
    const u = h[((y - 1) & m) * size + x], b = h[((y + 1) & m) * size + x];
    const nx = (l - r) * strength, ny = (b - u) * strength, k = 1 / Math.sqrt(nx * nx + ny * ny + 1);
    d[i] = (nx * k * .5 + .5) * 255; d[i + 1] = (ny * k * .5 + .5) * 255; d[i + 2] = (k * .5 + .5) * 255; d[i + 3] = 255;
  }
  o.putImageData(img, 0, 0);
  return out;
}
function readHeight(c) {
  const s = c.width, d = c.getContext('2d').getImageData(0, 0, s, s).data, h = new Float32Array(s * s);
  for (let i = 0; i < h.length; i++) h[i] = d[i * 4] / 255;
  return h;
}
function tex(c, srgb, wrap = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// ---- tiling materials -------------------------------------------------------------------------
const strokes = (g, S, r, n, len, alpha, dir = null, w = 1) => {
  for (let i = 0; i < n; i++) {
    const x = r() * S, y = r() * S, a = dir === null ? r() * TAU : dir + (r() - .5) * .35, l = len * (.4 + r());
    const cx = Math.cos(a) * l, cy = Math.sin(a) * l, b = (r() - .5) * l * .7;
    g.strokeStyle = r() < .5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    g.lineWidth = w * (.6 + r());
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const X = x + ox * S, Y = y + oy * S;
      if (X < -l * 1.5 || X > S + l * 1.5 || Y < -l * 1.5 || Y > S + l * 1.5) continue;
      g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + cx * .5 - b, Y + cy * .5 + b, X + cx, Y + cy); g.stroke();
    }
  }
};
const TILES = {
  felt: { size: 512, n: 2.6, lo: .70, draw(g, S, r) { strokes(g, S, r, 900, 60, .05, null, 5); strokes(g, S, r, 8000, 20, .16, null, 1.1); } },
  cloth: { size: 512, n: 3.2, lo: .66, draw(g, S, r) {
    const N = 32, c = S / N;
    g.fillStyle = '#333'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const h = (i + j) & 1, v = 150 + r() * 70, lo = v * .45 | 0, hi = v | 0, x = i * c, y = j * c;
      const gr = h ? g.createLinearGradient(x, y, x, y + c) : g.createLinearGradient(x, y, x + c, y);
      gr.addColorStop(0, `rgb(${lo},${lo},${lo})`); gr.addColorStop(.5, `rgb(${hi},${hi},${hi})`); gr.addColorStop(1, `rgb(${lo},${lo},${lo})`);
      g.fillStyle = gr;
      if (h) g.fillRect(x - 1, y + 1, c + 2, c - 2); else g.fillRect(x + 1, y - 1, c - 2, c + 2);
    }
    strokes(g, S, r, 1500, 14, .12);
  } },
  paper: { size: 512, n: 1.5, lo: .86, draw(g, S, r) {
    strokes(g, S, r, 500, 90, .025, null, 14); strokes(g, S, r, 6000, 7, .09, null, 1.2); strokes(g, S, r, 260, 26, .16, null, .8);
  } },
  wood: { size: 512, n: 1.6, lo: .58, draw(g, S, r) {
    g.fillStyle = '#a8a8a8'; g.fillRect(0, 0, S, S);
    for (let i = 0; i < 150; i++) {
      const y = r() * S, a = 3 + r() * 12, p = r() * TAU, k = 1 + (r() * 2 | 0);
      g.strokeStyle = r() < .62 ? `rgba(30,30,30,${.08 + r() * .2})` : `rgba(255,255,255,${.05 + r() * .12})`;
      g.lineWidth = .7 + r() * 3.5;
      for (const o of [-S, 0, S]) {
        g.beginPath();
        for (let x = 0; x <= S; x += 16) g.lineTo(x, y + o + Math.sin(x / S * TAU * k + p) * a + Math.sin(x / S * TAU * 3 + p * 2) * 2);
        g.stroke();
      }
    }
    strokes(g, S, r, 2600, 22, .09, 0, 1);
  } },
  brass: { size: 256, n: .8, lo: .74, draw(g, S, r) { strokes(g, S, r, 2400, 70, .10, 0, .9); strokes(g, S, r, 70, 20, .16, null, .8); } },
  thread: { size: 128, n: 3, lo: .55, draw(g, S) {
    for (let i = -4; i < 8; i++) {
      const gr = g.createLinearGradient(0, 0, 0, S / 4);
      gr.addColorStop(0, '#222'); gr.addColorStop(.5, '#fff'); gr.addColorStop(1, '#222');
      g.save(); g.transform(1, .5, 0, 1, 0, i * S / 4); g.fillStyle = gr; g.fillRect(0, 0, S, S / 4 + .5); g.restore();
    }
  } },
};
const cache = {};
export function tile(name) {
  if (cache[name]) return cache[name];
  const T = TILES[name], S = T.size, c = canvas(S), g = c.getContext('2d', { willReadFrequently: true }), r = rng(name);
  g.fillStyle = '#808080'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  T.draw(g, S, r);
  const h = readHeight(c), al = canvas(S), ag = al.getContext('2d'), img = ag.createImageData(S, S);
  for (let i = 0; i < h.length; i++) { const v = (T.lo + (1 - T.lo) * Math.min(1, h[i] * 1.25)) * 255; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  ag.putImageData(img, 0, 0);
  return (cache[name] = { map: tex(al, true), normalMap: tex(toNormal(h, S, T.n), false), canvas: al, height: h, size: S });
}

// ---- floors ------------------------------------------------------------------------------------
// Everything is drawn in a 0..1000 square on two canvases at once: colour and height.
const css = (hex, a = 1) => `rgba(${hex >> 16 & 255},${hex >> 8 & 255},${hex & 255},${a})`;
const mix = (a, b, t) => { let o = 0; for (const s of [16, 8, 0]) o |= Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s; return o; };

function groove(A, H, path, { w = 5, dark = .35, soft = 26, stitch = null, dash = [9, 7], sw = 2.6 } = {}) {
  H.strokeStyle = 'rgba(0,0,0,.085)';
  for (let i = soft; i > 2; i -= 4) { H.lineWidth = i; path(H); H.stroke(); }
  A.strokeStyle = `rgba(20,10,25,${dark * .28})`; A.lineWidth = w * 2.6; path(A); A.stroke();
  A.strokeStyle = `rgba(20,10,25,${dark})`; A.lineWidth = w * .55; path(A); A.stroke();
  if (stitch !== null) {
    A.save(); A.translate(0, 1.6); A.setLineDash(dash); A.lineWidth = sw; A.strokeStyle = 'rgba(15,8,20,.4)'; path(A); A.stroke(); A.restore();
    for (const g of [A, H]) { g.save(); g.setLineDash(dash); g.lineWidth = sw; g.strokeStyle = g === A ? css(stitch) : 'rgba(255,255,255,.8)'; path(g); g.stroke(); g.restore(); }
  }
}
const poly = (pts) => (g) => { g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); };
const circ = (x, y, r) => (g) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
const line = (x1, y1, x2, y2) => (g) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); };
function star(g, x, y, r, n = 5, inner = .45, rot = 0) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n, q = i & 1 ? r * inner : r; g.lineTo(x + Math.sin(a) * q, y - Math.cos(a) * q); }
  g.closePath();
}
function scrawl(g, x, y, w, size, r) {
  g.beginPath(); g.moveTo(x, y);
  let px = x, gap = 0;
  while (px < x + w) {
    if (gap <= 0) { gap = 3 + r() * 6; px += size * .9; g.moveTo(px, y); }
    const h = r() < .22 ? size * 1.5 : size * (.45 + r() * .3), up = r() < .85 ? -1 : 1, s = size * (.42 + r() * .22);
    g.bezierCurveTo(px + s * 1.1, y + up * h * .5, px + s * .7, y + up * h, px + s * .25, y + up * h * .8);
    g.bezierCurveTo(px - s * .1, y + up * h * .3, px + s * .5, y + 2, px + s, y);
    px += s; gap--;
  }
  g.stroke();
}

/** Scene paint on the theatre's boards. The boards themselves are the same in every scene. */
const SCENES = [
  (A, r) => { // a harbour: a painted sea washing over the boards, a compass, a sandy shore
    const g = A.createLinearGradient(0, 0, 0, 1000); g.addColorStop(0, css(0x2c5f8c, .92)); g.addColorStop(.45, css(0x4a9ab0, .8)); g.addColorStop(.62, css(0x8fcac4, .66)); g.addColorStop(.7, css(0xe8c886, .6)); g.addColorStop(1, css(0xe0b070, .35)); A.fillStyle = g; A.fillRect(0, 0, 1000, 1000);
    for (let j = 0; j < 13; j++) { const y = 60 + j * 46, n = 9 + (j & 1), w = 1000 / n; A.strokeStyle = css(j % 3 ? 0xe8f4ea : 0x24507c, j % 3 ? .55 : .45); A.lineWidth = j % 3 ? 4 : 5; for (let i = 0; i < n; i++) { const x = i * w + (j & 1) * -w * .3 + 8; A.beginPath(); A.moveTo(x, y); A.bezierCurveTo(x + w * .3, y - 2, x + w * .45, y - 28, x + w * .72, y - 22); A.bezierCurveTo(x + w * .88, y - 17, x + w * .84, y - 2, x + w * .68, y - 8); A.stroke(); } }
    A.lineWidth = 9; A.strokeStyle = css(0xfbf6e6, .85); A.beginPath(); A.moveTo(0, 690); for (let i = 0; i < 11; i++) A.quadraticCurveTo(i * 91 + 45, 660 + (i & 1) * 58, i * 91 + 91, 690); A.stroke();
    for (const [x, y] of [[210, 830], [720, 890], [830, 760], [380, 920]]) { A.fillStyle = css(0xc8604a, .7); star(A, x, y, 24, 5, .42, x); A.fill(); }
    A.fillStyle = css(0xdcc698, .9); circ(500, 480, 118)(A); A.fill(); A.strokeStyle = css(0x24406c); A.lineWidth = 5; circ(500, 480, 108)(A); A.stroke(); for (let i = 0; i < 8; i++) { A.save(); A.translate(500, 480); A.rotate(i * Math.PI / 4); const L = i & 1 ? 62 : 100; A.fillStyle = css(i & 1 ? 0x4a9ab0 : 0xb03a3c); poly([[0, -L], [13, -16], [0, 0]])(A); A.fill(); A.fillStyle = css(i & 1 ? 0x2c5f8c : 0x7c2434); poly([[0, -L], [-13, -16], [0, 0]])(A); A.fill(); A.restore(); }
  },
  (A, r) => { // a wood: moss, a pale path winding through, leaves
    A.fillStyle = css(0x3f6a50, .72); A.fillRect(0, 0, 1000, 1000); for (let i = 0; i < 90; i++) { A.fillStyle = css([0x2c5048, 0x5a8a58, 0x7aa060][i % 3], .28); circ(r() * 1000, r() * 1000, 20 + r() * 70)(A); A.fill(); }
    for (const [w, c, a] of [[190, 0x2c4a44, .5], [160, 0xd8c090, .8], [120, 0xe8d6a8, .55]]) { A.strokeStyle = css(c, a); A.lineWidth = w; A.beginPath(); A.moveTo(500, 1040); A.bezierCurveTo(330, 800, 760, 640, 520, 470); A.bezierCurveTo(330, 330, 620, 200, 500, -40); A.stroke(); }
    for (let i = 0; i < 46; i++) { const y = r() * 1000, x = 500 + Math.sin(y * .012 + 1) * 80 + (r() - .5) * 90; A.fillStyle = css(0xa88c66, .5); A.beginPath(); A.ellipse(x, y, 8 + r() * 12, 6 + r() * 6, r(), 0, TAU); A.fill(); }
    for (let i = 0; i < 90; i++) { const x = r() * 1000, y = r() * 1000; if (Math.abs(x - 500) < 130) continue; A.save(); A.translate(x, y); A.rotate(r() * 6); A.fillStyle = css([0x9ab86a, 0xd89a4c, 0x5f9a6a, 0xc86a44][i % 4], .8); A.beginPath(); A.moveTo(0, -17); A.quadraticCurveTo(12, 0, 0, 17); A.quadraticCurveTo(-12, 0, 0, -17); A.fill(); A.strokeStyle = 'rgba(30,40,30,.5)'; A.lineWidth = 1.5; line(0, -15, 0, 20)(A); A.stroke(); A.restore(); }
    for (const [x, y] of [[180, 260], [820, 380], [170, 700], [840, 760]]) for (let k = 0; k < 4; k++) { A.strokeStyle = css(0xb8d08a, .5); A.lineWidth = 4; A.beginPath(); A.arc(x, y, 14 + k * 15, k * 1.3, k * 1.3 + 4.6); A.stroke(); }
  },
  (A, r) => { // a ballroom: a chequered floor waxed for dancing
    const n = 14, w = 1000 / n; A.save(); A.translate(500, 500); A.rotate(Math.PI / 4); A.translate(-707, -707); const m = 20, q = 1414 / m; for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) { A.fillStyle = css(mix((i + j) & 1 ? 0x7c3c48 : 0xc49a72, 0x5a3038, r() * .2), .8); A.fillRect(i * q + 1.5, j * q + 1.5, q - 3, q - 3); } A.restore();
    for (const [R, c, l] of [[452, GILT, 9], [434, 0x5a2030, 4], [212, GILT, 9]]) { A.strokeStyle = css(c, .9); A.lineWidth = l; circ(500, 500, R)(A); A.stroke(); } A.fillStyle = css(0x2f3c66, .94); circ(500, 500, 205)(A); A.fill();
    for (let i = 0; i < 16; i++) { A.save(); A.translate(500, 500); A.rotate(i / 16 * TAU); A.fillStyle = css(i & 1 ? 0xe2b45e : 0xf4e4c0); poly([[0, -190], [i & 1 ? 12 : 22, -90], [0, -40], [i & 1 ? -12 : -22, -90]])(A); A.fill(); A.restore(); } A.fillStyle = css(0xa83246); circ(500, 500, 50)(A); A.fill(); A.fillStyle = css(0xf4e4c0); star(A, 500, 500, 36, 8, .5); A.fill();
    for (let i = 0; i < 5; i++) { A.strokeStyle = 'rgba(255,240,210,.16)'; A.lineWidth = 3; const a = r() * 6, R = 250 + r() * 130; A.beginPath(); A.arc(500, 500, R, a, a + 1.5); A.stroke(); }
  },
  (A, r) => { // the bare stage: chalk, tape and the marks of everyone who stood here
    A.strokeStyle = 'rgba(244,238,222,.72)'; A.lineCap = 'round'; A.lineWidth = 5; A.setLineDash([22, 16]); for (const f of [(g) => { g.beginPath(); g.moveTo(180, 760); g.bezierCurveTo(300, 480, 520, 860, 640, 600); }, (g) => { g.beginPath(); g.moveTo(800, 300); g.bezierCurveTo(700, 480, 420, 250, 330, 420); }]) { f(A); A.stroke(); } A.setLineDash([]);
    for (const [x, y, a] of [[640, 600, .4], [330, 420, 2.5]]) { A.save(); A.translate(x, y); A.rotate(a); A.beginPath(); A.moveTo(-18, -14); A.lineTo(4, 0); A.lineTo(-18, 14); A.stroke(); A.restore(); }
    for (const [x, y, c] of [[180, 760, 0xe05a4a], [800, 300, 0x6fb0c4], [700, 790, 0xf0c050], [260, 250, 0x8ac07a]]) for (const s of [1, -1]) { A.save(); A.translate(x, y); A.rotate(s * .785 + .1); A.fillStyle = css(c, .9); A.fillRect(-34, -8, 68, 16); A.restore(); }
    A.strokeStyle = 'rgba(20,10,16,.75)'; A.lineWidth = 6; A.strokeRect(392, 392, 216, 216); A.lineWidth = 4; line(500, 392, 500, 608)(A); A.stroke(); A.fillStyle = css(0xc89a4c); for (const x of [470, 516]) A.fillRect(x, 494, 14, 26);
    A.strokeStyle = 'rgba(244,238,222,.75)'; A.lineWidth = 4; star(A, 500, 210, 46, 5, .45); A.stroke(); circ(500, 210, 62)(A); A.stroke(); A.save(); A.translate(770, 640); A.rotate(-.1); A.lineWidth = 3.4; scrawl(A, -70, 0, 130, 22, r); scrawl(A, -60, 36, 100, 18, r); A.restore();
    for (const [x, y, s] of [[215, 520, 1.15], [265, 528, .85]]) { circ(x, y - 40 * s, 13 * s)(A); A.stroke(); poly([[x, y - 26 * s], [x + 20 * s, y + 14 * s], [x - 20 * s, y + 14 * s]])(A); A.stroke(); line(x - 8 * s, y + 14 * s, x - 8 * s, y + 34 * s)(A); A.stroke(); line(x + 8 * s, y + 14 * s, x + 8 * s, y + 34 * s)(A); A.stroke(); }
  },
];
const GILT = 0xe2b45e;
const FLOORS = {
  theatre(A, H, r, scene = 0) {
    const bare = scene === 3, n = 19, w = 1000 / n; A.lineCap = 'round';
    const boards = (B) => { const q = rng('boards'); for (let i = 0; i < n; i++) { let x = -q() * 240; while (x < 1000) { const l = 240 + q() * 260, c = mix(bare ? 0x9a6844 : 0xc08a56, [0x7c4c34, 0xd8a870][q() * 2 | 0], q() * .4), hv = 158 + q() * 40 | 0; if (B) { A.fillStyle = css(c); A.fillRect(x, i * w, l, w); for (let k = 0; k < 7; k++) { A.strokeStyle = `rgba(${q() < .6 ? '70,34,20' : '255,220,170'},${.08 + q() * .1})`; A.lineWidth = .8 + q() * 1.6; const y = i * w + q() * w; A.beginPath(); A.moveTo(x, y); A.bezierCurveTo(x + l * .3, y + 5, x + l * .7, y - 5, x + l, y + 2); A.stroke(); } } else for (let k = 0; k < 22; k++) q(); H.fillStyle = `rgb(${hv},${hv},${hv})`; H.fillRect(x, i * w, l, w); if (B) for (const nx of [x + 9, x + l - 9]) for (const ny of [.25, .75]) { A.fillStyle = 'rgba(40,20,14,.6)'; circ(nx, (i + ny) * w, 2.8)(A); A.fill(); } groove(A, H, line(x + l, i * w, x + l, i * w + w), { w: 3, soft: 5, dark: .6 }); x += l; } } };
    boards(true); A.save(); SCENES[scene](A, r); A.restore();
    // worn through to the wood where the feet went, then the gaps between boards on top of everything
    A.globalAlpha = 1; for (let i = 0; i < 260; i++) { const x = r() * 1000, y = (r() * n | 0) * w + r() * w; A.strokeStyle = css(mix(0xb98250, 0xe0b27a, r()), .1 + r() * .22); A.lineWidth = 1 + r() * 5; const l = 10 + r() * 80; line(x, y, x + l, y + (r() - .5) * 2)(A); A.stroke(); }
    for (let i = 0; i <= n; i++) groove(A, H, line(0, i * w, 1000, i * w), { w: 4, soft: 9, dark: .62 });
    // footlight glow along the front, and a gilt line round the edge
    const g = A.createRadialGradient(500, 500, 330, 500, 500, 490); g.addColorStop(0, 'rgba(255,190,96,0)'); g.addColorStop(1, 'rgba(255,190,96,.42)'); A.save(); A.beginPath(); A.rect(0, 430, 1000, 570); A.clip(); A.globalCompositeOperation = 'soft-light'; A.fillStyle = g; A.fillRect(0, 0, 1000, 1000); A.restore();
    A.strokeStyle = css(GILT, .95); A.lineWidth = 7; circ(500, 500, 463)(A); A.stroke(); A.lineWidth = 2; circ(500, 500, 452)(A); A.stroke();
  },
  quilt(A, H, r) {
    const cols = [0xa98a8a, 0x8d9a8c, 0xc4b69e, 0x7f8aa2, 0x84738a, 0xb79f88, 0xa0a69f, 0xb09ea8], N = 9, c = 1000 / 7;
    const P = [];
    for (let i = 0; i <= N; i++) { P[i] = []; for (let j = 0; j <= N; j++) P[i][j] = [(i - 1) * c + (r() - .5) * c * .42, (j - 1) * c + (r() - .5) * c * .42]; }
    let last = 0;
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      let k = r() * cols.length | 0; if (k === last) k = (k + 3) % cols.length; last = k;
      const col = cols[k], p = poly([P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]]), x = (i - 1) * c, y = (j - 1) * c;
      A.save(); p(A); A.fillStyle = css(col); A.fill(); A.clip();
      const t = r() * 6 | 0, d = css(mix(col, 0xffffff, .24)), e = css(mix(col, 0x2a2038, .2));
      A.translate(x + c / 2, y + c / 2); A.rotate((r() - .5) * .5);
      if (t === 0) for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) { A.fillStyle = d; A.beginPath(); A.arc(a * 20 + (b & 1) * 10, b * 18, 3.6, 0, TAU); A.fill(); }
      if (t === 1) { A.fillStyle = e; for (let a = -6; a <= 6; a++) A.fillRect(a * 18, -120, 5, 240); }
      if (t === 2) { A.fillStyle = css(mix(col, 0xffffff, .5), .22); for (let a = -5; a <= 5; a++) { A.fillRect(a * 26, -120, 13, 240); A.fillRect(-120, a * 26, 240, 13); } }
      if (t === 3) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { A.fillStyle = d; for (let q = 0; q < 5; q++) { A.beginPath(); A.arc(a * 34 + (b & 1) * 17 + Math.cos(q * TAU / 5) * 4.5, b * 30 + Math.sin(q * TAU / 5) * 4.5, 3, 0, TAU); A.fill(); } }
      A.restore();
    }
    for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
      if (i < N) groove(A, H, line(...P[i][j], ...P[i + 1][j]), { stitch: 0xf4e7cd, soft: 44 });
      if (j < N) groove(A, H, line(...P[i][j], ...P[i][j + 1]), { stitch: 0xf4e7cd, soft: 44 });
    }
    A.fillStyle = 'rgba(96,84,112,.20)'; A.fillRect(0, 0, 1000, 1000);
    groove(A, H, circ(500, 500, 92), { stitch: 0xe2b27a, soft: 20, dash: [12, 8] });
  },
  papersea(A, H, r) {
    const N = 10, c = 1000 / 8, P = [];
    for (let i = 0; i <= N; i++) { P[i] = []; for (let j = 0; j <= N; j++) P[i][j] = [(i - 1) * c + (r() - .5) * c * .6, (j - 1) * c + (r() - .5) * c * .6]; }
    const cols = [0xa9c4c4, 0x9bbabf, 0xb8cdc6, 0x8fb0ba, 0xc6d5c9];
    A.fillStyle = css(cols[0]); A.fillRect(0, 0, 1000, 1000);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]];
      for (const t of (i + j) & 1 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) {
        const p = poly(t.map((k) => q[k])), g0 = 110 + r() * 60 | 0;
        A.fillStyle = css(cols[r() * cols.length | 0]); p(A); A.fill();
        H.fillStyle = `rgb(${g0},${g0},${g0})`; p(H); H.fill();
      }
    }
    A.lineWidth = 1.5;
    for (let row = 0; row < 34; row++) for (let k = -1; k < 17; k++) {
      const x = k * 62 + (row & 1) * 31, y = row * 31, a = .05 + .10 * Math.max(0, Math.sin(k * .8 + row * .35));
      A.strokeStyle = `rgba(38,78,98,${a})`;
      for (const q of [29, 20, 11]) { A.beginPath(); A.arc(x, y, q, Math.PI, TAU); A.stroke(); }
    }
    for (let i = 0; i < N; i++) for (let j = 0; j <= N; j++) for (const s of [0, 1]) {
      const p = s ? line(...P[j][i], ...P[j][i + 1]) : line(...P[i][j], ...P[i + 1][j]);
      A.strokeStyle = 'rgba(255,255,255,.55)'; A.lineWidth = 1.6; A.save(); A.translate(-1, -1.5); p(A); A.stroke(); A.restore();
      A.strokeStyle = 'rgba(40,70,90,.28)'; A.lineWidth = 1.6; p(A); A.stroke();
    }
    A.strokeStyle = 'rgba(48,84,104,.42)'; A.lineWidth = 2;
    for (const q of [118, 108, 60]) { circ(500, 500, q)(A); A.stroke(); }
    A.fillStyle = 'rgba(48,84,104,.34)'; star(A, 500, 500, 104, 4, .2); A.fill();
    A.fillStyle = 'rgba(210,140,80,.45)'; star(A, 500, 500, 66, 4, .22, Math.PI / 4); A.fill();
  },
  musicbox(A, H, r) {
    const rings = [500, 452, 340, 322, 214, 200, 96, 84], cols = [0x7a4c3a, 0x9a6a4c, 0xc79a56, 0x86563f, 0xc79a56, 0xa9785a, 0xc79a56, 0x6c3f3e];
    A.fillStyle = css(0x7a4c3a); A.fillRect(0, 0, 1000, 1000);
    rings.forEach((R, k) => {
      const brass = cols[k] === 0xc79a56, n = [24, 18, 1, 14, 1, 10, 1, 8][k];
      for (let i = 0; i < n; i++) {
        A.beginPath(); A.moveTo(500, 500); A.arc(500, 500, k ? R : 720, i / n * TAU, (i + 1) / n * TAU); A.closePath();
        A.fillStyle = css(mix(cols[k], r() < .5 ? 0x3a2024 : 0xe0b080, brass ? 0 : r() * .2)); A.fill();
        if (!brass) {
          A.save(); A.clip(); A.translate(500, 500); A.rotate((i + .5) / n * TAU);
          for (let q = 0; q < 34; q++) { A.strokeStyle = `rgba(${r() < .6 ? '35,16,18' : '255,220,170'},${.05 + r() * .12})`; A.lineWidth = .6 + r() * 2; const y = (r() - .5) * 240; A.beginPath(); A.moveTo(40, y * .3); A.quadraticCurveTo(300, y + 6, 720, y * 1.3); A.stroke(); }
          A.restore();
          const c = Math.cos(i / n * TAU), s = Math.sin(i / n * TAU), q = rings[k + 1] || 0;
          groove(A, H, line(500 + c * q, 500 + s * q, 500 + c * R * (k ? 1 : 1.4), 500 + s * R * (k ? 1 : 1.4)), { w: 3, soft: 7, dark: .5 });
        }
      }
    });
    for (const R of rings) groove(A, H, circ(500, 500, R), { w: 3, soft: 9, dark: .5 });
    for (let i = 0; i < 230; i++) { // the comb's pins, on a spiral
      const a = i * .33, q = 105 + i * 1.5 + (r() - .5) * 8, x = 500 + Math.cos(a) * q, y = 500 + Math.sin(a) * q;
      if (r() < .45) continue;
      A.fillStyle = 'rgba(30,12,14,.45)'; circ(x + 1.5, y + 2, 4)(A); A.fill();
      A.fillStyle = '#d9b272'; circ(x, y, 3.4)(A); A.fill(); H.fillStyle = '#fff'; circ(x, y, 4)(H); H.fill();
    }
    A.fillStyle = css(0xd2a760, .9); star(A, 500, 500, 74, 8, .42); A.fill(); A.strokeStyle = 'rgba(40,18,18,.5)'; A.lineWidth = 2; A.stroke();
  },
  wardrobe(A, H, r) {
    A.fillStyle = css(0x565b80); A.fillRect(0, 0, 1000, 1000);
    const w = 22; // herringbone tweed
    for (let x = 0; x < 1000; x += w) for (let y = -w; y < 1000; y += 6) {
      const d = (x / w | 0) & 1; A.strokeStyle = r() < .5 ? `rgba(160,166,205,${.10 + r() * .2})` : `rgba(26,26,56,${.12 + r() * .2})`; A.lineWidth = 2.6;
      A.beginPath(); A.moveTo(x, y + (d ? 0 : w * .7)); A.lineTo(x + w, y + (d ? w * .7 : 0)); A.stroke();
    }
    A.fillStyle = 'rgba(62,58,100,.72)'; circ(500, 500, 262)(A); A.fill();
    A.save(); circ(500, 500, 262)(A); A.clip();
    for (let i = 0; i < 30; i++) { A.strokeStyle = `rgba(150,150,205,${.04 + r() * .06})`; A.lineWidth = 16; A.beginPath(); A.moveTo(200, i * 36); A.bezierCurveTo(400, i * 36 - 40, 600, i * 36 + 40, 820, i * 36); A.stroke(); }
    A.restore();
    groove(A, H, circ(500, 500, 262), { stitch: 0xd9dcf2, soft: 24, dash: [13, 8], sw: 3 });
    groove(A, H, circ(500, 500, 440), { stitch: 0xc4a878, soft: 18 });
    for (let i = 0; i < 12; i++) { // moon phases, embroidered
      const a = i / 12 * TAU, x = 500 + Math.cos(a) * 350, y = 500 + Math.sin(a) * 350, R = 26, f = Math.cos(a);
      A.save(); circ(x, y, R)(A); A.clip(); A.fillStyle = 'rgba(30,30,62,.55)'; A.fillRect(x - R, y - R, R * 2, R * 2);
      A.fillStyle = css(0xe6e2d2, .9); A.beginPath(); A.arc(x, y, R, -Math.PI / 2, Math.PI / 2); A.ellipse(x, y, Math.abs(f) * R, R, 0, Math.PI / 2, -Math.PI / 2, f < 0); A.fill();
      A.strokeStyle = 'rgba(60,60,100,.35)'; A.lineWidth = 1.2; for (let q = -R; q < R; q += 4) { A.beginPath(); A.moveTo(x - R, y + q); A.lineTo(x + R, y + q + 5); A.stroke(); }
      A.restore(); H.fillStyle = 'rgba(255,255,255,.45)'; circ(x, y, R)(H); H.fill();
    }
    for (let i = 0; i < 90; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 490; A.fillStyle = css(0xe8dfc4, .25 + r() * .5); star(A, 500 + Math.cos(a) * q, 500 + Math.sin(a) * q, 3 + r() * 6, 4, .25, r()); A.fill(); }
    A.setLineDash([14, 10]); A.lineWidth = 2; A.strokeStyle = 'rgba(235,235,250,.3)'; A.beginPath(); A.moveTo(120, 200); A.bezierCurveTo(300, 420, 260, 700, 480, 930); A.stroke(); A.setLineDash([]);
  },
  attic(A, H, r) {
    const n = 13, w = 1000 / n;
    for (let i = 0; i < n; i++) {
      let y = -r() * 200;
      while (y < 1000) {
        const L = 260 + r() * 330, col = mix([0x8a6446, 0x9b7352, 0x7a5840, 0xa57f5c][r() * 4 | 0], 0x4a3830, r() * .2), x = i * w, hv = 120 + r() * 40 | 0;
        A.fillStyle = css(col); A.fillRect(x, y, w, L); A.save(); A.beginPath(); A.rect(x, y, w, L); A.clip();
        for (let q = 0; q < 22; q++) { const X = x + r() * w, k = r() * 8; A.strokeStyle = `rgba(${r() < .66 ? '38,22,16' : '235,200,150'},${.06 + r() * .16})`; A.lineWidth = .6 + r() * 2.2; A.beginPath(); A.moveTo(X, y); A.bezierCurveTo(X + k, y + L * .3, X - k, y + L * .6, X + k * .4, y + L); A.stroke(); }
        if (r() < .5) { const X = x + w * (.3 + r() * .4), Y = y + L * r(); for (let q = 14; q > 2; q -= 3) { A.strokeStyle = `rgba(35,18,12,${.5 - q * .025})`; A.lineWidth = 1.5; A.beginPath(); A.ellipse(X, Y, q * .7, q * 1.5, 0, 0, TAU); A.stroke(); } }
        A.restore();
        H.fillStyle = `rgb(${hv},${hv},${hv})`; H.fillRect(x, y, w, L);
        groove(A, H, line(x, y, x + w, y), { w: 4, soft: 8, dark: .6 });
        for (const X of [x + 12, x + w - 12]) for (const Y of [y + 12, y + L - 12]) { A.fillStyle = 'rgba(30,18,14,.75)'; circ(X, Y, 3)(A); A.fill(); A.fillStyle = 'rgba(225,190,140,.5)'; circ(X - .8, Y - .8, 1.2)(A); A.fill(); }
        y += L;
      }
      groove(A, H, line(i * w, 0, i * w, 1000), { w: 5, soft: 12, dark: .7 });
    }
    const rug = [0x7d6a74, 0xb59a78, 0x6c7a80, 0x9a7466, 0xc0ab8a, 0x6f6674, 0xa3866a]; // a braided rug
    A.fillStyle = 'rgba(20,10,8,.4)'; circ(504, 508, 226)(A); A.fill();
    for (let k = 0; k < 14; k++) {
      const R = 218 - k * 15.4, m = Math.max(8, R * TAU / 15 | 0);
      A.fillStyle = css(rug[k % 7]); circ(500, 500, R)(A); A.fill(); H.fillStyle = k & 1 ? '#cdcdcd' : '#bebebe'; circ(500, 500, R)(H); H.fill();
      for (let i = 0; i < m; i++) { const a = i / m * TAU, x = 500 + Math.cos(a) * (R - 7.7), y = 500 + Math.sin(a) * (R - 7.7); for (const g of [A, H]) { g.fillStyle = g === H ? 'rgba(255,255,255,.28)' : i & 1 ? 'rgba(255,240,210,.16)' : 'rgba(30,15,20,.16)'; g.save(); g.translate(x, y); g.rotate(a + .6); g.beginPath(); g.ellipse(0, 0, 4.4, 8.5, 0, 0, TAU); g.fill(); g.restore(); } }
      groove(A, H, circ(500, 500, R), { w: 2, soft: 6, dark: .4 });
    }
  },
  letter(A, H, r) {
    A.fillStyle = css(0xd9cbb0); A.fillRect(0, 0, 1000, 1000);
    for (let i = 0; i < 60; i++) { A.fillStyle = `rgba(${r() < .5 ? '150,115,70' : '255,248,230'},.05)`; circ(r() * 1000, r() * 1000, 40 + r() * 160)(A); A.fill(); }
    A.strokeStyle = 'rgba(105,125,150,.28)'; A.lineWidth = 1.6; for (let y = 60; y < 1000; y += 46) { line(0, y, 1000, y + 3)(A); A.stroke(); }
    A.strokeStyle = 'rgba(56,58,92,.40)'; A.lineWidth = 1.7; A.lineCap = 'round';
    for (let y = 100, k = 0; y < 1000; y += 46, k++) if (k % 6 !== 5) scrawl(A, 70 + r() * 60, y - 2, (k % 6 === 4 ? 340 : 740) + r() * 100, 16, r);
    A.strokeStyle = 'rgba(48,52,86,.35)'; A.lineWidth = 2; for (let i = 0; i < 5; i++) { const y = 146 + i * 184 + (r() - .5) * 8, x = 150 + r() * 400; A.beginPath(); for (let q = 0; q < 190; q += 9) A.lineTo(x + q, y - 8 + (q / 9 & 1 ? -6 : 6)); A.stroke(); } // words taken back
    for (let i = 0; i < 9; i++) { const x = r() * 1000, y = r() * 1000, R = 8 + r() * 26; A.fillStyle = 'rgba(46,50,84,.18)'; circ(x, y, R)(A); A.fill(); A.strokeStyle = 'rgba(40,42,74,.4)'; A.lineWidth = 2; A.stroke(); for (let q = 0; q < 7; q++) { const a = r() * TAU, d = R * (1.2 + r()); circ(x + Math.cos(a) * d, y + Math.sin(a) * d, 1 + r() * 4)(A); A.fill(); } }
    A.strokeStyle = 'rgba(110,70,60,.4)'; A.lineWidth = 3; for (const q of [84, 62]) { circ(705, 270, q)(A); A.stroke(); } for (let i = 0; i < 5; i++) { A.beginPath(); for (let x = 0; x < 230; x += 10) A.lineTo(770 + x, 235 + i * 18 + Math.sin(x * .08) * 6); A.stroke(); }
    for (const p of [line(0, 335, 1000, 330), line(0, 668, 1000, 672), line(505, 0, 497, 1000)]) { groove(A, H, p, { w: 4, soft: 34, dark: .22 }); A.save(); A.translate(-2, -3); A.strokeStyle = 'rgba(255,252,240,.6)'; A.lineWidth = 2.4; p(A); A.stroke(); A.restore(); }
  },
  garden(A, H, r) { // two pages of a herbarium, everything on them flattened years ago
    A.fillStyle = css(0xb6b88e); A.fillRect(0, 0, 1000, 1000);
    for (let i = 0; i < 70; i++) { A.fillStyle = `rgba(${r() < .5 ? '120,110,60' : '244,238,205'},.055)`; circ(r() * 1000, r() * 1000, 40 + r() * 150)(A); A.fill(); }
    A.strokeStyle = 'rgba(96,104,70,.30)'; A.lineWidth = 1.5; for (const q of [452, 440]) { circ(500, 500, q)(A); A.stroke(); }
    A.lineCap = 'round';
    const both = (f) => { A.save(); f(A, 0); A.restore(); H.save(); f(H, 1); H.restore(); };
    const petal = (g, h, x, y, a, l, w, c) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-w, -l * .3, -w * .9, -l, 0, -l); g.bezierCurveTo(w * .9, -l, w, -l * .3, 0, 0); g.fillStyle = h ? 'rgba(255,255,255,.35)' : css(c, .78); g.fill(); if (!h) { g.strokeStyle = css(mix(c, 0x3a2a30, .45), .5); g.lineWidth = 1.2; g.stroke(); g.lineWidth = .7; for (const k of [-.45, 0, .45]) { g.beginPath(); g.moveTo(0, -l * .08); g.quadraticCurveTo(k * w * .9, -l * .5, k * w * .7, -l * .9); g.stroke(); } } g.restore(); };
    const bloom = (x, y, R, n, c, cc, rot = 0) => both((g, h) => { for (let i = 0; i < n; i++) petal(g, h, x, y, rot + i / n * TAU + (i % 3) * .06, R * (.88 + (i * 7 % 5) * .05), R * 1.7 / Math.sqrt(n * 3), c); g.fillStyle = h ? '#fff' : css(cc); circ(x, y, R * .2)(g); g.fill(); if (!h) for (let i = 0; i < 16; i++) { g.fillStyle = css(mix(cc, 0x3a2418, .5), .7); circ(x + Math.cos(i * 2.4) * R * .15 * Math.sqrt(i / 16), y + Math.sin(i * 2.4) * R * .15 * Math.sqrt(i / 16), 1.6)(g); g.fill(); } });
    const fern = (x, y, a, L, bend, c) => both((g, h) => { g.translate(x, y); g.rotate(a); g.strokeStyle = h ? '#ddd' : css(mix(c, 0x2a3020, .35), .85); g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(bend, -L * .5, bend * .3, -L); g.stroke(); for (let i = 1; i < 22; i++) { const u = i / 22, X = 2 * (1 - u) * u * bend + u * u * bend * .3, Y = -2 * (1 - u) * u * L * .5 - u * u * L, l = L * .25 * Math.sin(Math.min(1, u * 1.15 + .12) * Math.PI) + 4; for (const s of [1, -1]) petal(g, h, X, Y, s * (1.25 - u * .5), l, 7 * (1 - u * .4), i & 1 ? c : mix(c, 0xd8cf94, .2)); } });
    fern(150, 800, .75, 420, 70, 0x6f8258); fern(850, 210, 3.8, 430, -80, 0x7c8a5c); fern(300, 130, 2.3, 260, 40, 0x8a9468); fern(790, 890, -.5, 300, -40, 0x64785a); fern(80, 480, .2, 230, 30, 0x8c9064);
    bloom(250, 360, 84, 6, 0xb87c86, 0xcaa65c, .3); bloom(760, 640, 96, 12, 0xd9cfae, 0xc09a4c); bloom(665, 180, 66, 5, 0x8f82a8, 0xd8c47c, .5); bloom(345, 760, 60, 5, 0xc59a58, 0x7a5a40, .2); bloom(560, 880, 44, 5, 0xb87c86, 0xd8c47c); bloom(885, 455, 50, 6, 0x8f82a8, 0xd8c47c); bloom(120, 240, 38, 5, 0xc59a58, 0x7a5a40);
    for (let i = 0; i < 34; i++) { const a = r() * TAU, q = 130 + r() * 330; petal(A, 0, 500 + Math.cos(a) * q, 500 + Math.sin(a) * q, r() * TAU, 12 + r() * 14, 7, [0xb87c86, 0xc59a58, 0x8f82a8, 0xd9cfae][i % 4]); }
    for (const [x, y, a, w] of [[250, 452, -.12, 120], [770, 760, .1, 130], [660, 262, .06, 96], [350, 838, -.05, 100]]) { A.save(); A.translate(x, y); A.rotate(a); A.fillStyle = 'rgba(240,230,196,.75)'; A.fillRect(-w / 2, -14, w, 28); A.strokeStyle = 'rgba(80,70,50,.6)'; A.lineWidth = 1.3; scrawl(A, -w / 2 + 8, 6, w - 28, 9, r); A.restore(); }
    for (const [x, y, a] of [[190, 700, .7], [812, 330, .72], [300, 250, -.5], [700, 590, .5]]) { A.save(); A.translate(x, y); A.rotate(a); A.fillStyle = 'rgba(236,222,176,.5)'; A.fillRect(-34, -8, 68, 16); A.strokeStyle = 'rgba(120,100,60,.25)'; A.strokeRect(-34, -8, 68, 16); A.restore(); }
    groove(A, H, line(503, 0, 498, 1000), { w: 7, soft: 74, dark: .4 }); for (let y = 30; y < 1000; y += 118) groove(A, H, line(500, y, 500, y + 64), { w: 2, soft: 4, dark: .3, stitch: 0x9c5f6c, dash: [64, 0], sw: 4 });
    groove(A, H, circ(500, 500, 92), { stitch: 0x9c5f6c, soft: 18, dash: [12, 8] });
  },
  globe(A, H, r) { // a pond, frozen in the middle of being skated on
    const g = A.createRadialGradient(480, 470, 40, 500, 500, 520); g.addColorStop(0, css(0x86a8cc)); g.addColorStop(.55, css(0x9dbad6)); g.addColorStop(1, css(0xc6d8e8)); A.fillStyle = g; A.fillRect(0, 0, 1000, 1000); A.lineCap = 'round'; A.lineJoin = 'round';
    for (let i = 0; i < 46; i++) { A.fillStyle = `rgba(${r() < .55 ? '52,88,138' : '240,250,255'},.05)`; A.beginPath(); A.ellipse(r() * 1000, r() * 1000, 40 + r() * 130, 20 + r() * 60, r() * 3, 0, TAU); A.fill(); }
    for (let i = 0; i < 90; i++) { const x = r() * 1000, y = r() * 1000, q = 2 + r() * 7; A.fillStyle = 'rgba(236,248,255,.34)'; circ(x, y, q)(A); A.fill(); A.strokeStyle = 'rgba(60,100,150,.28)'; A.lineWidth = 1; circ(x, y, q)(A); A.stroke(); }
    const crack = (x, y, a, n, w) => { const P = [[x, y]]; for (let i = 0; i < n; i++) { a += (r() - .5) * .9; const l = 18 + r() * 34; x += Math.cos(a) * l; y += Math.sin(a) * l; P.push([x, y]); if (w > 1.2 && r() < .3) crack(x, y, a + (r() < .5 ? 1 : -1) * (.5 + r() * .6), n * .5 | 0, w * .55); } const pth = (c) => { c.beginPath(); P.forEach((q, i) => (i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]))); }; A.save(); A.translate(1.5, 2.5); A.strokeStyle = 'rgba(40,78,130,.4)'; A.lineWidth = w * 1.6; pth(A); A.stroke(); A.restore(); A.strokeStyle = 'rgba(246,252,255,.85)'; A.lineWidth = w; pth(A); A.stroke(); H.strokeStyle = 'rgba(0,0,0,.45)'; H.lineWidth = w * 1.5; pth(H); H.stroke(); };
    crack(500, 500, .4, 13, 3); crack(500, 500, 2.6, 13, 3); crack(500, 500, 4.5, 12, 3); crack(200, 250, 1.2, 7, 2); crack(800, 760, 4, 7, 2); crack(790, 260, 2.3, 6, 1.8);
    A.strokeStyle = 'rgba(255,255,255,.42)'; for (let k = 0; k < 9; k++) { const x = 220 + r() * 560, y = 220 + r() * 560, R = 60 + r() * 120, a = r() * 6; A.lineWidth = 1.2 + r() * 1.6; for (const o of [0, 5]) { A.beginPath(); A.ellipse(x + o, y, R, R * .55, a, 0, TAU * (.5 + r() * .5)); A.stroke(); A.beginPath(); A.ellipse(x + Math.cos(a) * R * 1.7 + o, y + Math.sin(a) * R * 1.7, R * .7, R * .4, a, 0, TAU * .9); A.stroke(); } }
    const flake = (x, y, R, w) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, c = Math.cos(a), s = Math.sin(a); for (const [h, col] of [[A, 'rgba(250,253,255,.85)'], [H, 'rgba(0,0,0,.4)']]) { h.strokeStyle = col; h.lineCap = 'round'; h.lineWidth = w; line(x, y, x + c * R, y + s * R)(h); h.stroke(); for (const u of [.4, .62, .82]) for (const q of [1, -1]) { const b = a + q * 1.05, l = R * .3 * (1.15 - u * .7); line(x + c * R * u, y + s * R * u, x + c * R * u + Math.cos(b) * l, y + s * R * u + Math.sin(b) * l)(h); h.stroke(); } } } }; flake(500, 500, 120, 5);
    groove(A, H, circ(500, 500, 142), { stitch: 0x4f7c70, soft: 14, dash: [13, 9], sw: 3 });
    for (let i = 0; i < 210; i++) { const a = r() * TAU, q = 500 - Math.pow(r(), 1.8) * 76, R = 10 + r() * 28; A.fillStyle = `rgba(${240 + r() * 14 | 0},247,253,.8)`; circ(500 + Math.cos(a) * q, 500 + Math.sin(a) * q, R)(A); A.fill(); H.fillStyle = 'rgba(255,255,255,.35)'; circ(500 + Math.cos(a) * q, 500 + Math.sin(a) * q, R * .8)(H); H.fill(); }
  },
  piano(A, H, r) { // the keyboard, seen through a hand's depth of water
    A.fillStyle = css(0x1a2430); A.fillRect(0, 0, 1000, 1000); const n = 11, w = 1000 / n;
    for (let i = 0; i < n; i++) { const c = mix([0xe0cfa2, 0xd2c69c, 0xe8d6aa, 0xc8bf98][r() * 4 | 0], 0x5c9088, .06 + r() * .16), x = i * w, dip = r() < .22; A.fillStyle = css(dip ? mix(c, 0x223a44, .3) : c); A.fillRect(x + 2, 0, w - 4, 1000); H.fillStyle = dip ? '#777' : '#c4c4c4'; H.fillRect(x + 2, 0, w - 4, 1000); A.save(); A.beginPath(); A.rect(x + 2, 0, w - 4, 1000); A.clip(); for (let k = 0; k < 26; k++) { A.strokeStyle = `rgba(${r() < .6 ? '86,96,72' : '250,250,225'},${.06 + r() * .1})`; A.lineWidth = .6 + r() * 2.4; const X = x + r() * w; A.beginPath(); A.moveTo(X, 0); A.bezierCurveTo(X + 6, 300, X - 6, 700, X + 3, 1000); A.stroke(); } for (let k = 0; k < 3; k++) { A.fillStyle = 'rgba(50,92,84,.16)'; circ(x + r() * w, r() * 1000, 14 + r() * 40)(A); A.fill(); } if (r() < .5) { const y = 200 + r() * 700; A.strokeStyle = 'rgba(40,40,34,.6)'; A.lineWidth = 1.6; A.beginPath(); A.moveTo(x, y); A.lineTo(x + w * .4, y + 14); A.lineTo(x + w * .6, y - 8); A.lineTo(x + w, y + 10); A.stroke(); } A.restore(); groove(A, H, line(x, 0, x, 1000), { w: 6, soft: 16, dark: .85 }); }
    for (let i = 1; i < n; i++) if (![3, 7, 10].includes(i)) { const x = i * w, bw = w * .56, L = 545; A.fillStyle = 'rgba(8,14,20,.4)'; A.fillRect(x - bw / 2 + 5, 0, bw + 5, L + 12); A.fillStyle = css(0x222a36); A.fillRect(x - bw / 2, 0, bw, L); H.fillStyle = '#fff'; H.fillRect(x - bw / 2, 0, bw, L); const g = A.createLinearGradient(x - bw / 2, 0, x + bw / 2, 0); g.addColorStop(0, 'rgba(160,200,205,.28)'); g.addColorStop(.25, 'rgba(160,200,205,.04)'); g.addColorStop(1, 'rgba(0,0,0,.3)'); A.fillStyle = g; A.fillRect(x - bw / 2, 0, bw, L); A.fillStyle = 'rgba(150,190,196,.28)'; A.fillRect(x - bw / 2 + 5, L - 24, bw - 10, 5); }
    A.fillStyle = 'rgba(30,110,112,.16)'; A.fillRect(0, 0, 1000, 1000);
    groove(A, H, circ(500, 500, 452), { stitch: 0xd8b468, soft: 16 });
  },
  station(A, H, r) { // tin plates, enamel, and the clock nobody winds
    const n = 9, w = 1000 / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = i * w, y = j * w, k = (i + j) & 1, c = mix(k ? 0x8a937c : 0xa9a688, r() < .5 ? 0x6a6a58 : 0xc8bf9c, r() * .22); A.fillStyle = css(c); A.fillRect(x, y, w, w); const hv = 150 + r() * 34 | 0; H.fillStyle = `rgb(${hv},${hv},${hv})`; H.fillRect(x, y, w, w);
      if (k) for (let a = 0; a < 6; a++) for (let b = 0; b < 6; b++) for (const [g, col] of [[A, 'rgba(240,238,210,.17)'], [H, 'rgba(255,255,255,.55)']]) { g.save(); g.translate(x + (a + .5) * w / 6, y + (b + .5) * w / 6); g.rotate((a + b) & 1 ? .785 : -.785); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, 6.4, 2.2, 0, 0, TAU); g.fill(); g.restore(); }
      if (r() < .3) { const X = x + r() * w, Y = y + r() * w; for (let q = 0; q < 10; q++) { A.fillStyle = `rgba(136,78,44,${.05 + r() * .08})`; circ(X + (r() - .5) * 40, Y + (r() - .5) * 40, 6 + r() * 22)(A); A.fill(); } } }
    for (let i = 0; i <= n; i++) { groove(A, H, line(i * w, 0, i * w, 1000), { w: 4, soft: 10, dark: .55 }); groove(A, H, line(0, i * w, 1000, i * w), { w: 4, soft: 10, dark: .55 }); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const a of [12, w / 2, w - 12]) for (const b of [12, w - 12]) { const x = i * w + a, y = j * w + b; A.fillStyle = 'rgba(30,30,24,.45)'; circ(x + 1.2, y + 1.8, 3.8)(A); A.fill(); A.fillStyle = 'rgba(214,208,174,.95)'; circ(x, y, 3.2)(A); A.fill(); H.fillStyle = '#fff'; circ(x, y, 3.8)(H); H.fill(); }
    for (let i = 0; i < 120; i++) { A.strokeStyle = `rgba(${r() < .5 ? '40,42,34' : '244,240,214'},${.08 + r() * .14})`; A.lineWidth = .8 + r() * 1.4; const x = r() * 1000, y = r() * 1000, a = r() * TAU, l = 14 + r() * 60; line(x, y, x + Math.cos(a) * l, y + Math.sin(a) * l)(A); A.stroke(); }
    for (const R of [447]) { A.strokeStyle = css(0xd8b45c, .8); A.lineWidth = 15; A.setLineDash([52, 20]); circ(500, 500, R)(A); A.stroke(); A.setLineDash([]); }
    A.fillStyle = 'rgba(30,34,28,.35)'; circ(505, 508, 176)(A); A.fill(); A.fillStyle = css(0x46604f); circ(500, 500, 172)(A); A.fill(); A.fillStyle = css(0xd9cfae); circ(500, 500, 152)(A); A.fill(); H.fillStyle = '#e4e4e4'; circ(500, 500, 172)(H); H.fill();
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, b = i % 5 === 0; A.strokeStyle = css(0x3a4238, .9); A.lineWidth = b ? 7 : 2; line(500 + Math.sin(a) * 142, 500 - Math.cos(a) * 142, 500 + Math.sin(a) * (b ? 114 : 132), 500 - Math.cos(a) * (b ? 114 : 132))(A); A.stroke(); }
    A.fillStyle = 'rgba(146,88,50,.13)'; for (let i = 0; i < 9; i++) { circ(430 + r() * 140, 430 + r() * 140, 20 + r() * 50)(A); A.fill(); }
    A.lineCap = 'round'; for (const [a, l, q] of [[-.32, 82, 10], [1.05, 118, 6]]) { A.strokeStyle = 'rgba(20,24,20,.3)'; A.lineWidth = q; line(503, 505, 503 + Math.sin(a) * l, 505 - Math.cos(a) * l)(A); A.stroke(); A.strokeStyle = css(0x33402f); line(500, 500, 500 + Math.sin(a) * l, 500 - Math.cos(a) * l)(A); A.stroke(); } A.fillStyle = css(0xd8b45c); circ(500, 500, 11)(A); A.fill();
    groove(A, H, circ(500, 500, 172), { w: 4, soft: 16, dark: .5 }); groove(A, H, circ(500, 500, 152), { w: 2, soft: 6, dark: .4 });
  },
  eyelid(A, H, r) {
    const g = A.createRadialGradient(500, 500, 60, 500, 500, 520); g.addColorStop(0, css(0xb98592)); g.addColorStop(.6, css(0x96667f)); g.addColorStop(1, css(0x6d4a6c));
    A.fillStyle = g; A.fillRect(0, 0, 1000, 1000);
    const s = 100;
    for (let i = -12; i < 24; i++) { groove(A, H, line(i * s, 0, i * s + 1000, 1000), { soft: 58, w: 5, dark: .22 }); groove(A, H, line(i * s, 0, i * s - 1000, 1000), { soft: 58, w: 5, dark: .22 }); }
    for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) if (!((i + j) & 1)) { const x = i * 50, y = j * 50; if (Math.hypot(x - 500, y - 500) < 215) continue; A.fillStyle = 'rgba(40,16,40,.5)'; circ(x + 1.5, y + 3, 8)(A); A.fill(); A.fillStyle = css(0xd9ab8c); circ(x, y, 6.5)(A); A.fill(); A.fillStyle = 'rgba(255,240,220,.6)'; circ(x - 2, y - 2, 2.2)(A); A.fill(); H.fillStyle = 'rgba(255,255,255,.5)'; circ(x, y, 6)(H); H.fill(); }
    A.fillStyle = css(0xa57486); A.beginPath(); A.ellipse(500, 500, 205, 132, 0, 0, TAU); A.fill();
    groove(A, H, (c) => { c.beginPath(); c.ellipse(500, 500, 205, 132, 0, 0, TAU); }, { stitch: 0xe9c79a, soft: 26, dash: [13, 9], sw: 3 });
    groove(A, H, (c) => { c.beginPath(); c.moveTo(325, 490); c.quadraticCurveTo(500, 600, 675, 490); }, { w: 9, soft: 16, dark: .8 });
    A.strokeStyle = css(0x3a2138, .9); A.lineWidth = 5; A.lineCap = 'round';
    for (let i = 0; i < 13; i++) { const t = (i + .5) / 13, x = 325 + 350 * t, y = 490 + 4 * t * (1 - t) * 55; A.beginPath(); A.moveTo(x, y); A.quadraticCurveTo(x + (t - .5) * 26, y + 26, x + (t - .5) * 70, y + 40); A.stroke(); }
    for (let i = 0; i < 40; i++) { const a = r() * TAU, q = 230 + r() * 260; A.fillStyle = css(0xf0cf9e, .55); star(A, 500 + Math.cos(a) * q, 500 + Math.sin(a) * q, 5 + r() * 6, 5, .45, r()); A.fill(); }
  },
};
Object.assign(FLOORS, homeFloors({ groove, line, circ, css, mix, star, scrawl }), mindFloors({ groove, line, circ, css, mix, star }), newFloors({ groove, line, circ, css, mix, star }), shiftFloors({ groove, line, circ, css, mix, star }), tideFloors({ groove, line, circ, css, mix, star }));
const FIBRE = { ...TIDEFIBRE, ...HOMEFIBRE, ...MINDFIBRE, ...NEWFIBRE, ...SHIFTFIBRE, theatre: 'paper', quilt: 'felt', papersea: 'paper', musicbox: 'paper', wardrobe: 'cloth', attic: 'paper', letter: 'paper', eyelid: 'felt', garden: 'paper', globe: 'paper', piano: 'paper', station: 'paper' };

/** Returns { map, normalMap, dispose } for a dream's arena top. */
let boardsNormal = null; // shared by every scene of the theatre and never thrown away
export function floor(dream, hi = true, scene = 0) {
  const stage = dream === 'theatre'; if (!FLOORS[dream]) dream = 'papersea';
  const S = hi ? (stage ? 1536 : 2048) : 1024, HS = 1024, a = canvas(S), h = canvas(HS), r = rng(`floor${dream}`);
  const A = a.getContext('2d'), H = h.getContext('2d', { willReadFrequently: true });
  A.scale(S / 1000, S / 1000); H.scale(HS / 1000, HS / 1000);
  H.fillStyle = '#b0b0b0'; H.fillRect(0, 0, 1000, 1000);
  FLOORS[dream](A, H, r, scene);
  const f = tile(FIBRE[dream] || 'felt');
  A.setTransform(1, 0, 0, 1, 0, 0); A.globalCompositeOperation = 'multiply'; A.globalAlpha = dream === 'mirrors' ? 0 : .75; // glass has no grain
  A.fillStyle = A.createPattern(f.canvas, 'repeat'); A.fillRect(0, 0, S, S);
  if (stage && boardsNormal) { const map = tex(a, true, false); return { map, normalMap: boardsNormal, dispose() { map.dispose(); } }; }
  const hh = readHeight(h), k = f.size - 1;
  for (let y = 0; y < HS; y++) for (let x = 0; x < HS; x++) hh[y * HS + x] += (f.height[(y & k) * f.size + (x & k)] - .5) * (dream === 'mirrors' ? 0 : .22);
  const map = tex(a, true, false), normalMap = tex(toNormal(hh, HS, 3.2), false, false);
  if (stage) boardsNormal = normalMap;
  return { map, normalMap, dispose() { map.dispose(); if (!stage) normalMap.dispose(); } };
}

/** Ribbon weave with stitched borders; u across, v along. */
export function ribbon(main, edge, thread) {
  const c = canvas(512), g = c.getContext('2d'), r = rng('ribbon');
  g.fillStyle = css(main); g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 4) { g.fillStyle = `rgba(${y & 4 ? '255,255,255' : '0,0,0'},${.05 + r() * .05})`; g.fillRect(0, y, 512, 2); }
  for (const x of [0, 446]) { g.fillStyle = css(edge); g.fillRect(x, 0, 66, 512); }
  g.lineCap = 'round';
  for (const x of [80, 432]) for (let y = 16; y < 512; y += 64) { g.lineWidth = 9; g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x, y + 36); g.stroke(); g.strokeStyle = css(thread); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); }
  g.fillStyle = css(thread, .5); for (const y of [128, 384]) { star(g, 256, y, 34, 4, .3); g.fill(); }
  return tex(c, true);
}
