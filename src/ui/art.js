// Painted scenes for the title, the menu and the Story picker: one for each story, brushed stroke by stroke onto a few
// sheets that hang one behind the other. Nothing here is a picture file, and nobody from the game is in them.
import { clamp, lerp, rng, smooth } from '../render/shared.js';

export const SIZE = [2048, 1152];
const [W, H] = SIZE, PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos;
const hex = (c) => [(c >> 16) & 255, (c >> 8) & 255, c & 255];
const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const ramp = (stops) => { const q = stops.map(([t, c]) => [t, hex(c)]); return (t) => { let i = 1; while (i < q.length - 1 && t > q[i][0]) i++; const [a, ca] = q[i - 1], [b, cb] = q[i]; return mix(ca, cb, clamp((t - a) / (b - a), 0, 1)); }; };

function sheet() { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round'; return g; }

/** One loaded brush: a few bristles side by side, each a little lighter or darker than the next. */
function stroke(g, r, x, y, len, a, w, c, alpha = .8, bend = 0) {
  const n = Math.max(2, Math.round(w / 3.2)), dx = C(a), dy = S(a);
  for (let i = 0; i < n; i++) {
    const o = (i / (n - 1) - .5) * w, k = (r() - .5) * 26, l = len * (.72 + r() * .4), sx = x - dy * o - dx * l / 2, sy = y + dx * o - dy * l / 2;
    g.strokeStyle = css([c[0] + k, c[1] + k, c[2] + k], alpha * (.55 + r() * .45)); g.lineWidth = w / n * (1.1 + r() * .9);
    g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + dx * l / 2 - dy * bend, sy + dy * l / 2 + dx * bend, sx + dx * l, sy + dy * l); g.stroke();
  }
}
/** Fill whatever is drawn in `path` with strokes: colour and direction are asked for at each point. */
function brush(g, r, path, box, n, { len, w, colour, angle, alpha = .8, bend = 0 }) {
  g.save(); g.beginPath(); path(g); g.clip();
  for (let i = 0; i < n; i++) { const x = box[0] + r() * (box[2] - box[0]), y = box[1] + r() * (box[3] - box[1]); stroke(g, r, x, y, len * (.6 + r() * .8), angle(x, y) + (r() - .5) * .22, w * (.6 + r() * .8), colour(x, y, r), alpha, bend * (r() - .5)); }
  g.restore();
}
const whole = (g) => g.rect(0, 0, W, H);
const under = (line) => (g) => { g.moveTo(0, H); for (let x = 0; x <= W; x += 8) g.lineTo(x, line(x)); g.lineTo(W, H); g.closePath(); };
const fill = (g, path, c) => { g.beginPath(); path(g); g.fillStyle = typeof c === 'string' ? c : css(c); g.fill(); };
const poly = (...p) => (g) => { g.moveTo(...p[0]); for (const q of p.slice(1)) g.lineTo(...q); g.closePath(); };
function halo(g, x, y, r0, r1, c, a) { const q = g.createRadialGradient(x, y, r0, x, y, r1); q.addColorStop(0, css(c, a)); q.addColorStop(.35, css(c, a * .38)); q.addColorStop(1, css(c, 0)); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = q; g.fillRect(x - r1, y - r1, r1 * 2, r1 * 2); g.restore(); }
/** A hill side: a flat coat, strokes that follow the slope, and light along the top. */
function hill(g, r, line, box, top, low, { n = 1400, len = 60, w = 13, rim = null, rimA = .6 } = {}) {
  const slope = (x) => Math.atan2(line(x + 6) - line(x - 6), 12), a = hex(top), b = hex(low), path = under(line);
  fill(g, path, b);
  brush(g, r, path, box, n, { len, w, colour: (x, y) => mix(a, b, clamp((y - line(x)) / (box[3] - box[1]) * 1.5, 0, 1)), angle: (x, y) => slope(x) + clamp((y - line(x)) / 500, 0, .5) });
  if (rim) for (let x = box[0]; x < box[2]; x += 7 + r() * 16) { const q = .5 + .5 * S(x * .013 + box[1]) * S(x * .0047 + box[3]); if (r() < .25 + q * .7) stroke(g, r, x, line(x) + 3 + r() * (5 + q * 16), 24 + r() * 44, slope(x), 3 + r() * 5, hex(rim), rimA * q * (.35 + r() * .65)); }
}
function tree(g, r, x, y, len, a, w, c, depth = 7) { // bare, and a little windblown
  if (depth < 0 || len < 4) return; const x2 = x + C(a) * len, y2 = y + S(a) * len;
  g.strokeStyle = css(c); g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + C(a + .16) * len * .5, y + S(a + .16) * len * .5, x2, y2); g.stroke();
  const n = depth > 4 ? 2 : 2 + (r() > .6 ? 1 : 0); for (let i = 0; i < n; i++) tree(g, r, x2, y2, len * (.68 + r() * .16), a + (i - (n - 1) / 2) * (.62 + r() * .3) + .05, w * .66, c, depth - 1);
}
function grass(g, r, line, x0, x1, n, h, cols, lean = .25, fade = 0) { for (let i = 0; i < n; i++) { const u = r(), x = lerp(x0, x1, fade ? Math.sqrt(u) : u), deep = Math.max(0, H - line(x)), y = line(x) + 14 + i / n * (fade ? 60 : Math.max(40, deep + 50)) + r() * 30, l = h * (.45 + r() * .75), q = lean * (.4 + r()) * l; g.strokeStyle = css(hex(cols[(r() * cols.length) | 0]), .92); g.lineWidth = 1.6 + r() * 3.2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + q * .2, y - l * .6, x + q, y - l); g.stroke(); } }

// ---------------------------------------------------------------- The Last Night
function night() {
  const r = rng('art-night'), out = [], MX = 1500, MY = 330, MR = 132;
  { // the sky turns round the moon
    const g = sheet(), col = ramp([[0, 0x0d1440], [.3, 0x1c2a68], [.55, 0x3f4a90], [.74, 0x8a6a9c], [.9, 0xc98a92]]); g.fillStyle = css(col(.4)); whole(g); g.fill();
    const flow = (x, y) => { const d = Math.hypot(x - MX, y - MY), t = Math.atan2(y - MY, x - MX) + PI / 2; const k = 1 - smooth(260, 900, d); return lerp(S(x * .0024 + y * .004) * .35 + S(x * .006) * .12, t > PI / 2 ? t - PI : t < -PI / 2 ? t + PI : t, k * .9); };
    brush(g, r, whole, [0, 0, W, H * .92], 6200, { len: 84, w: 17, bend: 26, alpha: .62, angle: flow, colour: (x, y, q) => { const d = Math.hypot(x - MX, y - MY), c = col(y / H * .98 + (q() - .5) * .1); return mix(c, [214, 206, 232], clamp(1 - d / 620, 0, 1) ** 1.7 * .62); } });
    for (let i = 0; i < 260; i++) { const x = r() * W, y = r() ** 1.5 * H * .56, q = r(); if (Math.hypot(x - MX, y - MY) < MR + 90) continue; g.fillStyle = css([255, 244, 214], .35 + q * .6); g.beginPath(); g.arc(x, y, .9 + q * q * 2.6, 0, TAU); g.fill(); if (q > .93) halo(g, x, y, 0, 26, [255, 230, 190], .5); }
    halo(g, MX, MY, MR * .8, 620, [196, 186, 226], .42); halo(g, MX, MY, MR * .9, 250, [255, 232, 190], .5);
    const moon = (q) => q.arc(MX, MY, MR, 0, TAU); fill(g, moon, [250, 236, 200]);
    brush(g, r, moon, [MX - MR, MY - MR, MX + MR, MY + MR], 420, { len: 46, w: 13, bend: 16, alpha: .5, angle: (x, y) => Math.atan2(y - MY, x - MX) + PI / 2, colour: (x, y) => { const d = Math.hypot(x - MX, y - MY) / MR, m = S(x * .031 + 2) * S(y * .037 + 1) > .34 ? .34 : 0; return mix(mix([255, 246, 218], [238, 206, 160], d * d), [204, 180, 170], m); } });
    for (const [x, y, w, h] of [[1180, 420, 520, 26], [1660, 470, 460, 22], [560, 300, 620, 24], [300, 520, 560, 30], [1010, 560, 720, 30], [1840, 250, 380, 18]]) for (let i = 0; i < 46; i++) { const t = r() * 2 - 1, near = clamp(1 - Math.abs(x + t * w / 2 - MX) / 700, 0, 1); stroke(g, r, x + t * w / 2, y + (r() - .5) * h * (1.3 - Math.abs(t)), 90 + r() * 90, (r() - .5) * .08, 9 + r() * 11, mix([104, 98, 160], [244, 206, 190], near * .75 + r() * .15), .3); }
    out.push({ g, depth: .1 });
  }
  { // far hills, and the line the train takes
    const g = sheet(), A = (x) => 742 + S(x * .0031 + 1) * 46 + S(x * .0083) * 14, B = (x) => 806 + S(x * .0026 + 4) * 34 + S(x * .009 + 2) * 9;
    hill(g, r, A, [0, 660, W, 900], 0x6c6aa4, 0x4a4a86, { rim: 0xc6a6c4, rimA: .5 }); hill(g, r, B, [0, 740, W, 1000], 0x45487e, 0x2f3468, { rim: 0x8f86b8, rimA: .4 });
    // a viaduct, arch after arch
    const y = 842, c = [44, 44, 92]; g.fillStyle = css(c); g.fillRect(0, y, W, 13); for (let x = 20; x < 1130; x += 74) { g.fillRect(x, y, 15, 150); g.beginPath(); g.moveTo(x + 15, y + 12); g.lineTo(x + 74, y + 12); g.lineTo(x + 74, y + 54); g.quadraticCurveTo(x + 44, y + 4, x + 15, y + 54); g.fill(); } for (let x = 0; x < W; x += 16) stroke(g, r, x, y + 1, 26, 0, 3, [150, 140, 190], .55);
    out.push({ g, depth: .22 });
  }
  { // the valley: a village that has gone to bed
    const g = sheet(), A = (x) => 905 + S(x * .0022 + 2.2) * 30 + S(x * .0071 + 1) * 10; hill(g, r, A, [0, 850, W, 1100], 0x2f3a70, 0x1a2350, { rim: 0x6c78b0, rimA: .5 });
    for (let i = 0; i < 34; i++) { const x = 60 + i * 31 + r() * 22, y = A(x) + 4 + r() * 40, w = 20 + r() * 18, h = 14 + r() * 14, d = [22, 26, 62]; fill(g, poly([x, y], [x, y - h], [x + w / 2, y - h - 13], [x + w, y - h], [x + w, y]), d); stroke(g, r, x + w * .26, y - h - 7, w * .55, -.72, 3, [116, 122, 180], .7); if (r() > .42) { g.fillStyle = css([255, 200, 112], .95); g.fillRect(x + w * .3, y - h * .7, 4, 5); halo(g, x + w * .3 + 2, y - h * .7 + 2, 0, 26, [255, 170, 80], .5); } }
    for (let i = 0; i < 90; i++) { const x = r() * W, y = A(x) + 10 + r() * 60, h = 16 + r() * 34; fill(g, poly([x - h * .22, y], [x, y - h], [x + h * .22, y]), [20 + r() * 12, 28 + r() * 14, 66 + r() * 14]); }
    out.push({ g, depth: .42 });
  }
  { // the old house on its hill, with one light on
    const g = sheet(), A = (x) => 1010 - 190 * Math.exp(-(((x - 1490) / 430) ** 2)) + S(x * .006) * 8; hill(g, r, A, [0, 790, W, H], 0x2a3464, 0x0f1534, { n: 2400, rim: 0x8c92c8, rimA: .7 });
    const x = 1415, y = 838, wall = [30, 30, 66], lit = [78, 74, 128], T = (px, py) => [x + px, y + py];
    const block = (a, b, c, d) => { const p = poly(T(a, b), T(c, b), T(c, d), T(a, d)); fill(g, p, wall); brush(g, r, p, [x + a, y + d, x + c, y + b], (c - a) * (b - d) / 260 | 0, { len: 34, w: 7, alpha: .6, angle: () => 0, colour: (px) => mix(wall, lit, clamp((px - x - a) / (c - a), 0, 1) ** 1.5 * .8) }); };
    block(0, 0, 150, -178); block(-66, 0, 0, -108); block(150, 0, 206, -96);
    const roof = (...p) => { const q = poly(...p.map((v) => T(...v))); fill(g, q, [20, 20, 48]); const xs = p.map((v) => v[0] + x), ys = p.map((v) => v[1] + y), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; brush(g, r, q, b, 150, { len: 26, w: 6, alpha: .75, angle: () => .06, colour: (px) => mix([24, 24, 56], [122, 116, 172], clamp((px - b[0]) / (b[2] - b[0]), 0, 1) ** 1.4 * .85) }); };
    roof([-14, -172], [70, -286], [84, -286], [166, -172]); roof([-82, -104], [-34, -160], [4, -160], [4, -104]); roof([146, -92], [150, -140], [186, -140], [222, -92]);
    fill(g, poly(T(112, -236), T(112, -318), T(134, -318), T(134, -208)), [26, 26, 58]); fill(g, poly(T(107, -318), T(139, -318), T(139, -327), T(107, -327)), [90, 86, 138]); fill(g, poly(T(-44, -150), T(-44, -190), T(-28, -190), T(-28, -150)), [26, 26, 58]);
    for (let i = 0; i < 46; i++) { const t = i / 46; stroke(g, r, x + 124 + t * 150 + S(t * 9) * 18, y - 338 - t * 120, 34 + t * 60, -.5 + S(t * 8) * .3, 8 + t * 18, [150, 146, 194], .22 * (1 - t)); }
    const pane = (px, py, w, h, on) => { if (on) halo(g, x + px + w / 2, y + py + h / 2, 0, 190, [255, 158, 66], .85); g.fillStyle = on ? css([255, 214, 128]) : css([58, 62, 116]); g.fillRect(x + px, y + py, w, h); g.fillStyle = css([28, 24, 54]); g.fillRect(x + px + w / 2 - 1.5, y + py, 3, h); g.fillRect(x + px, y + py + h * .45, w, 3); g.strokeStyle = css(on ? [255, 190, 110] : [70, 68, 118], .8); g.lineWidth = 2.5; g.strokeRect(x + px - 1, y + py - 1, w + 2, h + 2); };
    pane(18, -92, 26, 40); pane(104, -92, 26, 40); pane(22, -156, 24, 34); pane(100, -156, 24, 34); pane(62, -228, 28, 40, true); pane(-46, -80, 22, 32); pane(168, -72, 20, 30);
    fill(g, poly(T(60, 0), T(60, -50), T(90, -50), T(90, 0)), [18, 16, 40]); g.fillStyle = css([240, 190, 110], .9); g.fillRect(x + 84, y - 26, 3, 3);
    // the path down, a gate, a fence
    for (let i = 0; i < 200; i++) { const t = r(), px = lerp(x + 74, 1180, t ** 1.2) + S(t * 6) * 40, py = lerp(y + 4, H + 10, t); stroke(g, r, px + (r() - .5) * (12 + t * 90), py, 26 + t * 60, .1, 4 + t * 9, mix([110, 106, 156], [54, 58, 106], r()), .55); }
    for (let i = 0; i < 16; i++) { const px = 1580 + i * 30, py = A(px) + 4; g.fillStyle = css([16, 18, 44]); g.fillRect(px, py - 34, 5, 40); if (i) { g.fillRect(px - 30, py - 28, 32, 4); g.fillRect(px - 30, py - 14, 32, 4); } }
    tree(g, r, 1790, A(1790) + 10, 82, -PI / 2 - .12, 17, [16, 17, 42], 8); // and a swing nobody has taken down
    g.strokeStyle = css([16, 17, 42]); g.lineWidth = 2; g.beginPath(); g.moveTo(1716, A(1720) - 158); g.lineTo(1708, A(1720) - 34); g.moveTo(1740, A(1720) - 158); g.lineTo(1734, A(1720) - 30); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(1703, A(1720) - 33); g.lineTo(1739, A(1720) - 29); g.stroke();
    out.push({ g, depth: .7 });
  }
  { // grass close to
    const g = sheet(), A = (x) => 1098 + S(x * .004 + 1) * 24 - 46 * Math.exp(-((x / 420) ** 2)); fill(g, under(A), [8, 11, 30]); grass(g, r, A, -20, W + 20, 1500, 92, [0x0a0e28, 0x121a3c, 0x1b2650, 0x0d1230]); grass(g, r, A, 420, W, 330, 104, [0x4a5890, 0x34427a, 0x26346a], .25, 1);
    for (let i = 0; i < 26; i++) { const x = r() * W, y = A(x) - 40 - r() * 50; for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; stroke(g, r, x + C(a) * 5, y + S(a) * 4, 8, a, 4, [150, 156, 214], .8); } }
    out.push({ g, depth: 1.15 });
  }
  return { sheets: out, lights: [{ x: 1491, y: 630, r: 330, c: 0xffa04a, a: .55, flick: 1 }], train: { y: 832, depth: .22, w: 460 }, motes: { c: 0xbcc8ff, n: 60, rise: -.012, size: .8 } };
}

// ---------------------------------------------------------------- The Long Way Home
function home() {
  const r = rng('art-home'), out = [], SX = 1430, SY = 545;
  const road = (t) => { const k = 1 - t; return [lerp(560, 1392, t ** .8) + S(t * 9.2 + .4) * 250 * k ** 1.25, lerp(H + 60, 690, 1 - k ** 1.75), 176 * k ** 1.9 + 5]; }; // from here to there
  { // evening, all the way up
    const g = sheet(), col = ramp([[0, 0x35508c], [.2, 0x6a7ab0], [.38, 0xc890a6], [.52, 0xf4a87c], [.64, 0xffd08a], [.8, 0xffe2a8]]); g.fillStyle = css(col(.4)); whole(g); g.fill();
    brush(g, r, whole, [0, 0, W, H * .75], 5200, { len: 96, w: 18, bend: 22, alpha: .6, angle: (x, y) => S(x * .003 + y * .002) * .16 + (x - SX) * (y - SY) * -3e-7, colour: (x, y, q) => mix(col(y / H + (q() - .5) * .07), [255, 214, 146], clamp(1 - Math.hypot((x - SX) * .7, y - SY) / 520, 0, 1) ** 1.6 * .8) });
    halo(g, SX, SY, 40, 640, [255, 150, 80], .26); halo(g, SX, SY, 50, 200, [255, 190, 110], .34); fill(g, (q) => q.arc(SX, SY, 66, 0, TAU), [255, 244, 208]);
    // clouds, lit from underneath
    for (const [cx, cy, w, h, n] of [[420, 210, 640, 120, 190], [1010, 130, 520, 84, 130], [1760, 240, 620, 130, 190], [1240, 330, 420, 54, 90], [180, 420, 460, 58, 90], [780, 410, 380, 40, 70]]) for (let i = 0; i < n; i++) { const t = r() * 2 - 1, v = r(), px = cx + t * w / 2, top = h * (1 - t * t) * (.55 + .45 * S(px * .021 + cx)), py = cy - v * top + 14; const c = mix([255, 196, 150], [126, 116, 176], v ** .7); stroke(g, r, px, py, 60 + r() * 60, (r() - .5) * .5, 14 + r() * 16, mix(c, [255, 230, 190], clamp(1 - Math.hypot(px - SX, py - SY) / 560, 0, 1) * .6), .5, 20); }
    for (let i = 0; i < 15; i++) { const x = 900 + i * 27 + r() * 16, y = 300 - Math.abs(i - 7) * 14 + r() * 10; g.strokeStyle = css([74, 62, 104], .9); g.lineWidth = 2.6; g.beginPath(); g.moveTo(x - 11, y - 4); g.quadraticCurveTo(x - 4, y - 7, x, y); g.quadraticCurveTo(x + 5, y - 8, x + 12, y - 5); g.stroke(); }
    out.push({ g, depth: .1 });
  }
  { // mountains, and the town with its lamps just lit
    const g = sheet(), A = (x) => 566 - 218 * Math.max(0, 1 - Math.abs(x - 430) / 330) ** 1.25 - 142 * Math.max(0, 1 - Math.abs(x - 770) / 250) ** 1.2 - 92 * Math.max(0, 1 - Math.abs(x - 110) / 230) ** 1.2 - 110 * Math.max(0, 1 - Math.abs(x - 1960) / 300) ** 1.2 + S(x * .043) * 6 + S(x * .0177) * 9, B = (x) => 640 + S(x * .0037 + .6) * 30 + S(x * .011) * 9;
    hill(g, r, A, [0, 380, W, 760], 0xa08ab4, 0xd89a94, { n: 1800, len: 54, rim: 0xffd0a4, rimA: .6 }); for (const [px, reach, deep] of [[430, 92, 74], [770, 58, 44]]) for (let i = 0; i < 260; i++) { const x = px + (r() * 2 - 1) * reach, side = x < px ? -1 : 1, k = 1 - Math.abs(x - px) / reach, y = A(x) + r() * deep * k * (.55 + .45 * S(x * .19)); stroke(g, r, x, y + 3, 12 + 14 * k, side * .72, 5, side > 0 ? [255, 226, 206] : [206, 190, 222], .8); } // snow, lit from the right
    hill(g, r, B, [0, 590, W, 840], 0xa87a92, 0xc08878, { rim: 0xffc894 });
    for (let i = 0; i < 62; i++) { const x = 1610 + i * 7.6 + r() * 6, h = 22 + r() * 58 * (1 - Math.abs(i - 32) / 40), w = 10 + r() * 13, y = B(x) + 10; g.fillStyle = css(mix([126, 90, 126], [162, 104, 116], r())); g.fillRect(x, y - h, w, h + 8); if (r() > .7) fill(g, poly([x, y - h], [x + w / 2, y - h - 20], [x + w, y - h]), [118, 82, 120]); for (let k = 0; k < 3; k++) if (r() > .42) { g.fillStyle = css([255, 226, 150]); g.fillRect(x + 2 + r() * (w - 5), y - h + 6 + r() * h * .7, 2.6, 3.4); } }
    out.push({ g, depth: .2 });
  }
  { // the open country: a wood, a river, field after field, and the road through all of it
    const g = sheet(), A = (x) => 700 + S(x * .0028 + 2) * 26 + S(x * .0092) * 7, f = [0xb89a52, 0x7f8a52, 0xd8a850, 0x8c7c56, 0x6f8456, 0xe0b45c];
    hill(g, r, A, [0, 650, W, 960], 0x94864e, 0x6d7a4c, { n: 1500, rim: 0xffe09a });
    for (let k = 0; k < 6; k++) { const L = (x) => 742 + k * 60 + S(x * (.0032 - k * .0002) + k * 2.1) * (20 + k * 7); hill(g, r, L, [0, 700 + k * 60, W, 900 + k * 74], f[k], [0x7a7444, 0x54663e, 0x9c7a3c, 0x5c5a3e, 0x465a3e, 0x8c6a38][k], { n: 1100, len: 50 + k * 13, w: 9 + k * 2.4, rim: k % 2 ? 0xe8d484 : 0xfff0b0, rimA: .6 }); if (k % 3 === 0) for (let i = 0; i < 60 + k * 30; i++) { const x = r() * W; stroke(g, r, x, L(x) + 14 + r() * 46, 20 + k * 5, 1.3 + S(x * .01) * .2, 3, [244, 206, 112], .6); } }
    for (let i = 0; i < 260; i++) { const x = r() < .5 ? r() * 640 : 1640 + r() * 420, y = 750 + r() * 60 + S(x * .01) * 12, h = 22 + r() * 34; const c = mix([72, 84, 66], [150, 110, 60], r()); for (let q = 0; q < 5; q++) stroke(g, r, x + (r() - .5) * h * .7, y - r() * h, h * .5, (r() - .5) * 2, 9, mix(c, [255, 208, 120], r() < .24 ? .5 : 0), .8); }
    for (let i = 0; i < 230; i++) { const t = r(), x = lerp(2050, 1130, t) + S(t * 7) * 60, y = lerp(930, 742, t ** .8); stroke(g, r, x, y + (r() - .5) * lerp(46, 6, t), lerp(90, 24, t), .1 - t * .1, lerp(9, 3, t), r() < .4 ? [255, 222, 170] : [120, 142, 176], .75); }
    fill(g, (q) => { const L = [], R = []; for (let i = 0; i <= 90; i++) { const [x, y, w] = road(i / 90); L.push([x - w / 2, y]); R.push([x + w / 2, y]); } q.moveTo(...L[0]); for (const p of L) q.lineTo(...p); for (const p of R.reverse()) q.lineTo(...p); q.closePath(); }, [206, 160, 112]);
    for (let i = 0; i < 1500; i++) { const t = r() ** .7, [x, y, w] = road(t), [x2, y2] = road(Math.min(1, t + .01)), v = r() - .5; stroke(g, r, x + v * w, y, 10 + w * .3, Math.atan2(y2 - y, x2 - x), 2 + w * .05, Math.abs(v) > .4 ? [150, 122, 70] : mix([240, 200, 146], [178, 128, 98], r()), .6); }
    // small prints, going the right way
    for (let i = 0; i < 26; i++) { const t = .05 + i * .021, [x, y, w] = road(t), [x2, y2] = road(t + .01), a = Math.atan2(y2 - y, x2 - x), s = w * .05, o = (i % 2 ? 1 : -1) * w * .1, px = x + C(a + PI / 2) * o, py = y + S(a + PI / 2) * o * .5; g.fillStyle = css([112, 72, 62], .72); const dot = (dx, dy, q) => { g.beginPath(); g.ellipse(px + C(a) * dx * s - S(a) * dy * s, py + (S(a) * dx * s + C(a) * dy * s) * .62, q * s, q * s * .62, 0, 0, TAU); g.fill(); }; dot(0, 0, 1); dot(1.5, -.95, .46); dot(1.95, -.32, .46); dot(1.95, .32, .46); dot(1.5, .95, .46); }
    out.push({ g, depth: .5 });
  }
  { // where the road goes
    const g = sheet(), x = 1392, y = 700, wall = [122, 78, 78]; for (let i = 0; i < 130; i++) { const a = r() * TAU, q = r() ** .5 * 58; stroke(g, r, x + 84 + C(a) * q, y - 66 + S(a) * q * .9, 26, r() * 3, 11, mix([98, 84, 62], [240, 160, 84], clamp(.5 - C(a) * .5, 0, 1) * r()), .85); } g.fillStyle = css([82, 56, 58]); g.fillRect(x + 80, y - 40, 9, 46);
    fill(g, poly([x - 40, y + 4], [x - 40, y - 46], [x + 44, y - 46], [x + 44, y + 4]), wall); fill(g, poly([x - 52, y - 42], [x - 30, y - 84], [x + 34, y - 84], [x + 56, y - 42]), [92, 52, 66]); for (let i = 0; i < 60; i++) stroke(g, r, x - 40 + r() * 84, y - 80 + r() * 36, 20, .04, 5, mix([110, 62, 72], [226, 134, 104], r()), .7); fill(g, poly([x + 14, y - 74], [x + 14, y - 106], [x + 26, y - 106], [x + 26, y - 74]), [96, 58, 66]);
    for (let i = 0; i < 26; i++) stroke(g, r, x + 20 + i * 4 + S(i) * 5, y - 112 - i * 5, 26, -.7, 7 + i * .5, [255, 224, 206], .2 * (1 - i / 26)); g.fillStyle = css([255, 240, 176]); g.fillRect(x - 26, y - 32, 17, 17); g.fillRect(x + 21, y - 32, 14, 17); g.fillStyle = css([255, 222, 140]); g.fillRect(x - 1, y - 33, 15, 36); halo(g, x + 6, y - 18, 0, 170, [255, 190, 90], .9);
    out.push({ g, depth: .5 });
  }
  { // what is close: long grass, poppies, and a collar somebody will be looking for
    const g = sheet(), A = (x) => 1080 + S(x * .0036 + .4) * 22 - 40 * Math.exp(-(((x - 2000) / 330) ** 2)) - 60 * Math.exp(-(((x - 20) / 240) ** 2)) + 62 * Math.exp(-(((x - 640) / 200) ** 2)); fill(g, under(A), [58, 50, 44]);
    const px = 1716, py = 958; for (const [x, h, w] of [[px, 290, 40], [px + 262, 262, 38]]) { fill(g, poly([x - w / 2, py + 130], [x - w / 2 + 3, py - h + 130], [x, py - h + 116], [x + w / 2 - 2, py - h + 132], [x + w / 2, py + 130]), [84, 58, 54]); for (let i = 0; i < 90; i++) { const v = r() - .5; stroke(g, r, x + v * w * .9, py - h + 140 + r() * h, 46, PI / 2 + (r() - .5) * .06, 4, mix([70, 48, 50], [238, 164, 104], clamp(-v * 1.6 + .1, 0, 1)), .75); } } for (const y of [py - 74, py + 12]) { fill(g, poly([px - 60, y], [W + 10, y - 16], [W + 10, y + 12], [px - 60, y + 26]), [92, 64, 56]); for (let i = 0; i < 90; i++) stroke(g, r, px - 50 + r() * 370, y + 2 + r() * 20, 70, -.05, 4, mix([84, 58, 54], [232, 164, 110], r() * r()), .7); }
    g.save(); g.translate(px - 2, py - 112); g.lineWidth = 15; g.strokeStyle = css([150, 38, 46]); g.beginPath(); g.ellipse(0, 0, 33, 17, -.1, 0, TAU); g.stroke(); g.lineWidth = 5; g.strokeStyle = css([242, 124, 96]); g.beginPath(); g.ellipse(-1, -3, 33, 16, -.1, .3 * PI, 1.25 * PI); g.stroke(); g.fillStyle = css([240, 196, 104]); g.beginPath(); g.arc(-4, 36, 13, 0, TAU); g.fill(); g.fillStyle = css([255, 240, 190]); g.beginPath(); g.arc(-8, 32, 4.5, 0, TAU); g.fill(); g.lineWidth = 3; g.strokeStyle = css([214, 168, 88]); g.beginPath(); g.arc(-3, 20, 5, 0, TAU); g.stroke(); g.restore(); halo(g, px - 6, py - 78, 0, 60, [255, 214, 130], .4);
    grass(g, r, A, -20, W + 20, 3000, 118, [0x4a4634, 0x6d6238, 0x8f7a3e, 0x3c3c34, 0xb8923e]); grass(g, r, A, 620, W + 20, 560, 128, [0xe8bc5c, 0xffdc88, 0xc89a44], .25, 1);
    for (let i = 0; i < 46; i++) { const x = r() < .35 ? r() * 420 : 960 + r() * 1080, y = A(x) - 34 - r() * 84, s = .7 + r() * .7; g.strokeStyle = css([74, 78, 46]); g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 6, y + 40, x - 12, A(x) + 20); g.stroke(); for (let k = 0; k < 8; k++) stroke(g, r, x + (r() - .5) * 15 * s, y + (r() - .5) * 11 * s, 15 * s, r() * 3, 8 * s, mix([196, 48, 42], [255, 132, 84], r() ** 1.5), .9); g.fillStyle = css([58, 26, 38]); g.beginPath(); g.arc(x, y + 1, 3 * s, 0, TAU); g.fill(); }
    out.push({ g, depth: 1.15 });
  }
  return { sheets: out, lights: [{ x: 1398, y: 680, r: 190, c: 0xffc060, a: .5, flick: 1 }, { x: SX, y: SY, r: 520, c: 0xff9a50, a: .16, flick: 0 }], motes: { c: 0xffe2a0, n: 80, rise: .012, size: 1 } };
}

// ---------------------------------------------------------------- The Way In
function inward() {
  const r = rng('art-inward'), out = [], EX = 1450, EY = 400, FX = 1432, FY = 1004;
  const petal = (x, y) => { const a = Math.atan2(y - EY, x - EX), d = Math.hypot(x - EX, (y - EY) * 1.06); return { a, d, k: d * (1 + .13 * C(a * 8) * smooth(60, 260, d) * (1 - smooth(500, 1100, d) * .6)) + S(a * 3 + d * .006) * 22 }; };
  { // the sky has begun to open, ring after ring
    const g = sheet(), night = ramp([[0, 0x160a38], [.5, 0x3a1a68], [1, 0x2a3a6c]]), band = ramp([[0, 0xfff2c4], [.09, 0xffd488], [.17, 0xf08cb0], [.28, 0x8a48c8], [.4, 0x36c08c], [.52, 0x4a2a94], [.64, 0x2a9c84], [.78, 0x3c1e78], [1, 0x1c1048]]);
    g.fillStyle = css(night(.4)); whole(g); g.fill();
    brush(g, r, whole, [0, 0, W, H], 8200, { len: 74, w: 15, bend: 20, alpha: .7, angle: (x, y) => { const q = petal(x, y); return q.a + PI / 2 + S(q.a * 8) * .55 * smooth(70, 300, q.d); }, colour: (x, y, q) => { const p = petal(x, y), c = band(clamp(p.k / 1080 + (q() - .5) * .035, 0, 1)); return mix(c, night(y / H), smooth(420, 1350, p.d) * .72); } });
    halo(g, EX, EY, 20, 560, [255, 170, 190], .3); halo(g, EX, EY, 10, 230, [255, 226, 160], .75);
    for (let k = 0; k < 6; k++) { const R = 96 + k * 62 + k * k * 9; g.strokeStyle = css(k & 1 ? [150, 255, 200] : [255, 210, 240], .34 - k * .035); g.lineWidth = 3.4 - k * .3; for (const s of [1, -1]) { g.beginPath(); for (let i = 0; i <= 240; i++) { const a = i / 240 * TAU, q = R + s * S(a * (4 + k)) * (14 + k * 9); g.lineTo(EX + C(a) * q, EY + S(a) * q); } g.stroke(); } }
    for (let i = 0; i < 190; i++) { const x = r() * W, y = r() * H * .7, q = r(); if (Math.hypot(x - EX, y - EY) < 330) continue; g.fillStyle = css(q > .5 ? [200, 255, 224] : [255, 224, 250], .3 + q * .6); g.beginPath(); g.arc(x, y, .9 + q * q * 2.6, 0, TAU); g.fill(); }
    // some of the rings are looking back
    for (const [x, y, s, a] of [[1010, 96, .62, .1], [850, 372, .5, -.05], [1930, 170, .7, .2], [1880, 420, .42, -.2], [640, 560, .56, .1]]) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); halo(g, 0, 0, 10, 190, [120, 240, 180], .24);
      const lid = (q) => { q.moveTo(-104, 0); q.quadraticCurveTo(0, -84, 104, 0); q.quadraticCurveTo(0, 74, -104, 0); }; fill(g, lid, [214, 226, 220]); g.save(); g.beginPath(); lid(g); g.clip(); fill(g, (q) => q.arc(0, -4, 40, 0, TAU), [70, 40, 130]); for (let i = 0; i < 90; i++) { const b = r() * TAU, m = 16 + r() * 18; stroke(g, r, C(b) * m, -4 + S(b) * m, 20, b, 5, mix([80, 220, 160], [150, 90, 220], r()), .7); } fill(g, (q) => q.arc(0, -4, 15, 0, TAU), [20, 8, 36]); fill(g, (q) => q.arc(8, -13, 5, 0, TAU), [255, 255, 240]); g.fillStyle = css([50, 20, 90], .4); g.fillRect(-110, -70, 220, 32); g.restore();
      g.strokeStyle = css([34, 14, 66]); g.lineWidth = 9; g.beginPath(); lid(g); g.stroke(); for (let i = -4; i <= 4; i++) stroke(g, r, i * 21, -52 + Math.abs(i) ** 1.7 * 2.6, 26, -PI / 2 + i * .15, 5, [44, 18, 80], .9); g.restore(); }
    out.push({ g, depth: .1 });
  }
  { // a town that cannot keep its shape, and hills that hardly try
    const g = sheet(), A = (x) => 716 + S(x * .0034 + 1) * 40 + S(x * .011) * 12, B = (x) => 800 + S(x * .0028 + 3.4) * 46 + S(x * .009 + 1) * 10;
    for (let i = 0; i < 34; i++) { const x = 20 + i * 62 + r() * 24, near = smooth(560, 120, Math.abs(x - EX)), h = (80 + r() * 190) * (1 - near * .8), w = 30 + r() * 26, y = A(x) + 30, lean = S(i * 1.9) * 34, c = mix([64, 34, 124], [44, 78, 124], r());
      const edge = (s) => (q) => [x + s * w / 2 + S(q * 5 + i) * 7 + lean * q * q, y - h * q]; const L = edge(-1), R = edge(1); fill(g, (q) => { q.moveTo(...L(0)); for (let k = 0; k <= 12; k++) q.lineTo(...L(k / 12)); for (let k = 12; k >= 0; k--) q.lineTo(...R(k / 12)); q.closePath(); }, c);
      for (let k = 0; k < 12; k++) { const t = r(), [px, py] = L(t); stroke(g, r, px + w * r(), py, 26, PI / 2 + S(t * 5 + i) * .1, 6, mix(c, [150, 100, 210], r() * .6), .5); } for (let k = 0; k < 7; k++) { if (r() < .45) continue; const [px, py] = L(.2 + k * .1); g.fillStyle = css([150, 255, 190], .75); g.fillRect(px + w * .3, py, 6, 10); g.fillStyle = css([150, 255, 190], .22); g.fillRect(px + w * .3 + 1, py + 10, 3, 10 + r() * 26); }
      for (let k = 0; k < 3; k++) { const px = x - w / 2 + w * r() + lean * .7, l = 16 + r() * 46; fill(g, (q) => { q.ellipse(px, y - h * .84 + l / 2, 5, l / 2, 0, 0, TAU); }, mix(c, [120, 80, 190], .4)); } }
    hill(g, r, A, [0, 660, W, 900], 0x4c3a92, 0x2c2868, { rim: 0x7ce0b0, rimA: .55 }); hill(g, r, B, [0, 740, W, 1010], 0x2c5474, 0x241c58, { rim: 0xb088ec, rimA: .5 });
    out.push({ g, depth: .24 });
  }
  const shroom = (g, x, y, h, w, lean, top, glow) => { const tx = x + lean, ty = y - h; const side = (s) => { const n = w * .1; return s < 0 ? [[x - n * 1.7, y], [x - n * .8 + lean * .2, y - h * .5], [tx - n, ty]] : [[tx + n, ty], [x + n * .8 + lean * .2, y - h * .5], [x + n * 1.7, y]]; }, stem = (q) => { const a = side(-1), b = side(1); q.moveTo(...a[0]); q.quadraticCurveTo(...a[1], ...a[2]); q.lineTo(...b[0]); q.quadraticCurveTo(...b[1], ...b[2]); q.closePath(); };
    fill(g, stem, [120, 104, 168]); brush(g, r, stem, [x - w * .3 + Math.min(0, lean), ty, x + w * .3 + Math.max(0, lean), y], h * .9 | 0, { len: 50, w: 7, alpha: .6, angle: () => PI / 2 - lean / h * .8, colour: (px, py) => mix(glow, [54, 40, 104], clamp((py - ty) / h * 1.5, 0, 1)) });
    halo(g, tx, ty + 6, 0, w * .75, glow, .5); fill(g, (q) => q.ellipse(tx, ty, w / 2 - 3, w * .11, 0, 0, TAU), mix(glow, [40, 20, 80], .3)); for (let i = -15; i <= 15; i++) { const u = i / 15; stroke(g, r, tx + u * w * .42, ty + (1 - u * u) * w * .055, w * .09, PI / 2 - u * .9, 3, glow, .8); }
    const cap = (q) => { q.moveTo(tx - w / 2, ty + 3); q.bezierCurveTo(tx - w * .5, ty - w * .36, tx - w * .16, ty - w * .5, tx + w * .02, ty - w * .5); q.bezierCurveTo(tx + w * .2, ty - w * .5, tx + w * .5, ty - w * .34, tx + w / 2, ty + 3); q.quadraticCurveTo(tx, ty - w * .1, tx - w / 2, ty + 3); };
    const lit = mix(hex(top), [255, 214, 240], .4), deep = mix(hex(top), [26, 12, 62], .66); fill(g, cap, hex(top)); brush(g, r, cap, [tx - w / 2, ty - w * .5, tx + w / 2, ty + 8], w * 1.7 | 0, { len: w * .17, w: 10, alpha: .75, bend: 6, angle: (px, py) => Math.atan2(py - ty + w * .12, px - tx) + PI / 2, colour: (px, py) => mix(lit, deep, clamp((py - ty + w * .5) / (w * .52) + (EX > tx ? -1 : 1) * (px - tx) / w * .55, 0, 1)) });
    for (let i = 0; i < 9; i++) { const u = (i + .5) / 9 * 1.7 - .85, v = .2 + r() * .55, R = w * (.022 + r() * .028); g.save(); g.beginPath(); cap(g); g.clip(); fill(g, (q) => q.ellipse(tx + u * w * .43, ty - w * .46 * Math.sqrt(1 - u * u) * v - w * .03, R * 1.25, R, u * .5, 0, TAU), [226, 255, 226]); g.restore(); } };
  { // the wood, which was here first
    const g = sheet(), A = (x) => 916 + S(x * .003 + .6) * 26 + S(x * .0083) * 9 - 30 * Math.exp(-(((x - 1950) / 260) ** 2));
    for (const [x, h, w, l, c, q] of [[90, 300, 270, 30, 0x8a3cc0, [140, 255, 180]], [330, 180, 170, -14, 0x2c9c80, [220, 160, 255]], [560, 120, 130, 12, 0xa04cc8, [140, 255, 180]], [1890, 330, 300, -34, 0x7a36b8, [140, 255, 180]], [1690, 170, 150, -12, 0x2a9478, [220, 160, 255]], [2020, 160, 170, 8, 0x38a884, [220, 160, 255]], [760, 74, 84, 6, 0x2c9c80, [220, 160, 255]], [1130, 66, 76, -6, 0x8a3cc0, [140, 255, 180]]]) shroom(g, x, A(x) + 16, h, w, l, c, q);
    hill(g, r, A, [0, 850, W, H], 0x2c2a68, 0x150d3a, { n: 2200, rim: 0x64d8a4, rimA: .6 });
    for (let i = 0; i < 70; i++) { const x = r() * W, y = A(x) + 12 + r() * 60, s = 8 + r() * 16; halo(g, x, y - s, 0, s * 2.2, [130, 255, 180], .25); g.fillStyle = css([190, 180, 230]); g.fillRect(x - 1.5, y - s, 3, s); fill(g, (q) => { q.arc(x, y - s, s * .55, PI, 0); q.closePath(); }, r() < .5 ? [96, 230, 160] : [186, 110, 236]); }
    out.push({ g, depth: .5 });
  }
  { // the fire, the stones round it, the cup; and the smoke, going up into all that
    const g = sheet(), A = (x) => 1016 + S(x * .0044 + 2) * 12 - 16 * Math.exp(-(((x - FX) / 260) ** 2));
    for (let i = 0; i < 420; i++) { const t = r(), y = lerp(FY - 70, EY + 40, t), x = lerp(FX, EX, t) + S(t * 9 + 1) * 46 * (1 - t * .4) + (r() - .5) * (14 + t * 66); stroke(g, r, x, y, 40 + t * 30, -PI / 2 + C(t * 9 + 1) * .7, 5 + t * 13, mix([255, 190, 150], t > .5 ? [190, 255, 220] : [210, 160, 250], clamp(t * 1.6, 0, 1)), .13 * (1 - t * .6)); }
    hill(g, r, A, [0, 960, W, H], 0x382458, 0x120a2c, { n: 1500, rim: 0x9a68d0, rimA: .4 }); halo(g, FX, FY, 0, 420, [255, 140, 70], .5);
    for (let i = 0; i < 260; i++) { const a = r() * TAU, d = 50 + r() ** .7 * 260; stroke(g, r, FX + C(a) * d, FY + 34 + S(a) * d * .22, 40, S(a * 2) * .1, 6, mix([255, 170, 90], [120, 60, 120], d / 310), .34); }
    for (let i = 0; i < 4; i++) { const a = [-.32, .3, -.12, .16][i]; g.save(); g.translate(FX + a * 60, FY + 14); g.rotate(a); fill(g, (q) => q.roundRect(-62, -9, 124, 18, 8), [66, 32, 48]); for (let k = 0; k < 8; k++) stroke(g, r, -50 + k * 14, -4, 20, 0, 5, [210, 104, 66], .6); g.restore(); }
    for (const [s, c] of [[1, [240, 96, 48]], [.72, [255, 160, 64]], [.42, [255, 236, 168]]]) { const F = (q) => { q.moveTo(FX - 44 * s, FY + 8); q.bezierCurveTo(FX - 66 * s, FY - 46 * s, FX - 12 * s, FY - 66 * s, FX - 8 * s, FY - 138 * s); q.bezierCurveTo(FX + 30 * s, FY - 96 * s, FX + 20 * s, FY - 74 * s, FX + 38 * s, FY - 84 * s); q.bezierCurveTo(FX + 60 * s, FY - 40 * s, FX + 54 * s, FY - 10 * s, FX + 42 * s, FY + 8); q.closePath(); }; fill(g, F, c); brush(g, r, F, [FX - 60 * s, FY - 138 * s, FX + 60 * s, FY + 8], 60 * s | 0, { len: 44 * s, w: 8, alpha: .5, angle: (x) => -PI / 2 + (x - FX) * -.008, colour: () => mix(c, [255, 220, 140], r() * .5) }); }
    for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + .2, x = FX + C(a) * 104, y = FY + 24 + S(a) * 27, q = (v) => v.ellipse(x, y, 22 + (i % 3) * 5, 15 + (i % 2) * 4, 0, 0, TAU); if (S(a) < -.2) continue; fill(g, q, [70, 52, 104]); for (let k = 0; k < 9; k++) stroke(g, r, x + (r() - .5) * 26, y - 8 + r() * 9, 14, 0, 4, S(a) > 0 ? [142, 106, 160] : [230, 140, 110], .5); }
    { const x = FX - 196, y = FY + 30, bowl = (q) => { q.moveTo(x - 40, y - 50); q.bezierCurveTo(x - 40, y - 8, x - 20, y + 6, x, y + 6); q.bezierCurveTo(x + 20, y + 6, x + 40, y - 8, x + 40, y - 50); q.closePath(); }; fill(g, bowl, [128, 70, 60]); brush(g, r, bowl, [x - 42, y - 52, x + 42, y + 8], 90, { len: 30, w: 7, alpha: .7, angle: () => .05, colour: (px) => mix([84, 42, 62], [255, 172, 104], clamp((px - x + 40) / 80, 0, 1)) }); g.strokeStyle = css([150, 255, 190], .9); g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 14; i++) g.lineTo(x - 36 + i * 5.2, y - 30 + (i & 1 ? 5 : -5)); g.stroke(); fill(g, (q) => q.ellipse(x, y - 50, 40, 11, 0, 0, TAU), [226, 150, 104]); halo(g, x, y - 54, 0, 90, [140, 255, 190], .55); fill(g, (q) => q.ellipse(x, y - 49, 33, 8, 0, 0, TAU), [58, 190, 136]); for (let i = 0; i < 9; i++) { const R = 6 + i * 2.8; g.strokeStyle = css([214, 255, 226], .5 - i * .05); g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y - 49, R, R * .24, 0, 0, TAU); g.stroke(); } for (let i = 0; i < 44; i++) { const t = i / 44; stroke(g, r, x + S(t * 8) * 16, y - 60 - t * 120, 22, -PI / 2 + C(t * 8) * .5, 5 + t * 9, [180, 255, 214], .22 * (1 - t)); } }
    out.push({ g, depth: .72 });
  }
  { // ferns, close to, curling the wrong way
    const g = sheet(), A = (x) => 1128 + S(x * .005 + 1) * 14 - 40 * Math.exp(-((x / 360) ** 2)) - 44 * Math.exp(-(((x - W) / 300) ** 2)); fill(g, under(A), [12, 6, 30]); grass(g, r, A, -20, W + 20, 1100, 64, [0x120a2e, 0x1c1244, 0x20305a, 0x0e0826]);
    for (let i = 0; i < 26; i++) { const x = i < 13 ? r() * 520 : W - r() * 420, y = A(x) + 14, n = 26, side = r() < .5 ? 1 : -1, c = i % 3 ? [20, 44, 66] : [44, 24, 84]; let px = x, py = y, a = -PI / 2 + side * r() * .3; const s = 6 + r() * 5; for (let k = 0; k < n; k++) { const t = k / n; a += side * (.02 + t ** 3 * .5); const nx = px + C(a) * s * (1 - t * .5), ny = py + S(a) * s * (1 - t * .5); g.strokeStyle = css(c); g.lineWidth = 5 * (1 - t) + 1.5; g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke(); if (k > 3 && t < .8) for (const q of [-1, 1]) stroke(g, r, nx + C(a + q * 1.2) * 9, ny + S(a + q * 1.2) * 9, 24 * (1 - t), a + q * 1.2, 5, mix(c, [80, 220, 160], t * .5), .85); px = nx; py = ny; } }
    out.push({ g, depth: 1.15 });
  }
  return { sheets: out, lights: [{ x: FX, y: FY - 50, r: 300, c: 0xff9040, a: .5, flick: 1 }, { x: EX, y: EY, r: 520, c: 0xffd0a0, a: .28, flick: 0 }, { x: FX - 196, y: FY - 24, r: 90, c: 0x90ffc0, a: .4, flick: 0 }], motes: { c: 0xa8ffd0, n: 90, rise: .02, size: 1.1 } };
}

// ---------------------------------------------------------------- The Night Shift
function shift() {
  const r = rng('art-shift'), out = [], DX = 1210, DY = 640, DW = 640, DH = 262, GY = 912; // the diner, and the ground it stands on
  const AMBER = [255, 176, 84], PINK = [255, 92, 150], BLUE = [92, 190, 255], TEAL = [90, 235, 220];
  const windows = (g, x, y, w, h, on, cw = 15, ch = 22) => { for (let v = y + 18; v < y + h - 20; v += ch * 1.55) for (let u = x + 12; u < x + w - cw; u += cw * 1.7) { const q = r(); if (q > on) { fill(g, (z) => z.rect(u, v, cw, ch), [18, 18, 44]); continue; } const c = q < on * .2 ? [150, 210, 255] : [255, 196, 108]; g.fillStyle = css(mix(c, [120, 60, 60], r() * .35), .95); g.fillRect(u, v, cw, ch); stroke(g, r, u + cw / 2, v + ch * .7, ch * .5, PI / 2, cw * .7, mix(c, [255, 255, 255], .3), .4); g.fillStyle = css([20, 16, 40], .8); g.fillRect(u + cw / 2 - 1, v, 2, ch); if (r() < .35) halo(g, u + cw / 2, v + ch / 2, 0, 34, c, .3); } };
  { // low cloud, lit from underneath by whatever is still on
    const g = sheet(), col = ramp([[0, 0x070a22], [.28, 0x121a48], [.5, 0x2c2a68], [.7, 0x6c3a66], [.86, 0xb8603c], [1, 0xe08c40]]); g.fillStyle = css(col(.4)); whole(g); g.fill();
    brush(g, r, whole, [0, 0, W, H * .9], 6400, { len: 96, w: 18, bend: 24, alpha: .6, angle: (x, y) => S(x * .0026 + y * .005) * .32 + S(x * .007 + 2) * .12, colour: (x, y, q) => { const k = y / H + S(x * .004 + y * .012) * .055 + (q() - .5) * .1, warm = smooth(900, 100, Math.hypot(x - 1500, (y - 760) * 1.5)); return mix(col(clamp(k, 0, 1)), [236, 132, 84], warm * .4); } });
    for (let i = 0; i < 26; i++) { const x = r() * W, y = 60 + r() * 420, w = 160 + r() * 380; for (let k = 0; k < 26; k++) { const t = r() * 2 - 1; stroke(g, r, x + t * w / 2, y + (r() - .5) * 34 * (1 - t * t), 80 + r() * 90, S(x * .003) * .15, 9 + r() * 10, mix([44, 44, 96], [170, 98, 104], clamp(y / 560 + (r() - .5) * .4, 0, 1)), .3); } }
    { const mx = 1010, my = 176; halo(g, mx, my, 10, 300, [190, 200, 250], .34); fill(g, (q) => { q.arc(mx, my, 54, .62, TAU - 1.52); q.arc(mx + 27, my - 12, 50, -1.98, 1.1, true); q.closePath(); }, [248, 236, 206]); }
    out.push({ g, depth: .1 });
  }
  { // the far side of town: on this side the lights are on, and on that side they are not
    const g = sheet(); let x = -30; while (x < W + 40) { const w = 74 + r() * 92, h = 150 + r() * 250 + 110 * Math.exp(-(((x - 1700) / 260) ** 2)), y = 850 - h, dark = x < 900, c = mix(dark ? [16, 18, 48] : [44, 34, 82], [70, 50, 104], r() * (dark ? .2 : .5)), b = (q) => q.rect(x, y, w, h + 90); fill(g, b, c); brush(g, r, b, [x, y, x + w, 940], 90, { len: 60, w: 13, alpha: .4, angle: () => PI / 2, colour: (u, v) => mix(c, dark ? [26, 28, 70] : [136, 78, 96], clamp((v - y) / h, 0, 1) * .7) });
      windows(g, x, y, w, h, dark ? (x > 700 ? .06 : .012) : .56, 9, 14); if (r() < .4) { g.strokeStyle = css(c); g.lineWidth = 4; g.beginPath(); g.moveTo(x + w * .5, y); g.lineTo(x + w * .5, y - 60 - r() * 50); g.stroke(); halo(g, x + w * .5, y - 70, 0, 18, [255, 80, 60], .8); } x += w + 3; }
    out.push({ g, depth: .24 });
  }
  { // the street: tall, shut fronts either side, and one that is not
    const g = sheet();
    for (const [x, w, y, on, c] of [[-40, 250, 330, .02, [22, 20, 52]], [214, 190, 470, .03, [28, 24, 60]], [408, 230, 400, .02, [20, 20, 54]], [642, 170, 520, .06, [30, 24, 62]], [1880, 220, 300, .5, [54, 32, 74]], [1700, 190, 430, .42, [48, 34, 84]]]) { const b = (q) => q.rect(x, y, w, GY - y + 20); fill(g, b, c); brush(g, r, b, [x, y, x + w, GY + 20], 420, { len: 34, w: 11, alpha: .5, angle: (u, v) => ((v / 13 | 0) & 1 ? 0 : .04), colour: (u, v) => mix(c, x > 1000 ? [150, 78, 92] : [48, 46, 104], clamp((v - y) / 600, 0, 1) * .55 + (r() - .5) * .16) }); windows(g, x + 8, y + 16, w - 16, GY - y - 150, on, 22, 34); fill(g, (q) => q.rect(x - 7, y - 13, w + 14, 17), mix(c, [110, 84, 130], .32)); }
    for (const [x, y] of [[90, 330], [480, 400]]) { fill(g, (q) => { q.rect(x - 26, y - 74, 52, 50); q.moveTo(x - 32, y - 72); q.lineTo(x, y - 100); q.lineTo(x + 32, y - 72); }, [26, 22, 52]); for (const s of [-18, 18]) fill(g, (q) => q.rect(x + s - 2, y - 26, 4, 28), [26, 22, 52]); }
    out.push({ g, depth: .4 });
  }
  { // the diner, open; a lamp; and all of it again in the wet road
    const g = sheet(), road = (q) => q.rect(0, GY, W, H - GY); fill(g, road, [16, 15, 40]);
    brush(g, r, road, [0, GY, W, H], 2600, { len: 70, w: 11, alpha: .55, angle: () => (r() - .5) * .05, colour: (x, y) => { const k = smooth(760, 40, Math.abs(x - DX - DW / 2)) * smooth(H + 60, GY, y); return mix(mix([18, 18, 48], [36, 36, 84], r()), AMBER, k * .5); } });
    halo(g, DX + DW / 2, DY + 150, 60, 640, AMBER, .3);
    const body = (q) => q.roundRect(DX, DY, DW, DH + 12, 34); fill(g, body, [188, 52, 74]); brush(g, r, body, [DX, DY, DX + DW, GY + 12], 700, { len: 60, w: 11, alpha: .55, angle: () => 0, colour: (x, y) => mix([232, 84, 92], [104, 26, 66], clamp((y - DY) / DH, 0, 1) + (r() - .5) * .2) });
    for (const y of [DY + 190, DY + 206, DY + 222]) for (let i = 0; i < 70; i++) stroke(g, r, DX + 12 + r() * (DW - 24), y, 30, 0, 6, mix([214, 222, 240], [110, 110, 160], r()), .7);
    const glass = (q) => q.roundRect(DX + 34, DY + 52, DW - 190, 122, 12); fill(g, glass, [255, 206, 122]); brush(g, r, glass, [DX + 34, DY + 52, DX + DW - 156, DY + 174], 320, { len: 44, w: 12, alpha: .6, angle: () => .06, colour: (x, y) => mix([255, 240, 190], [246, 158, 78], clamp((y - DY - 52) / 122, 0, 1) + (r() - .5) * .3) });
    g.save(); g.beginPath(); glass(g); g.clip(); for (let i = 0; i < 4; i++) { const x = DX + 92 + i * 104; g.strokeStyle = css([90, 40, 50]); g.lineWidth = 3; g.beginPath(); g.moveTo(x, DY + 50); g.lineTo(x, DY + 74); g.stroke(); fill(g, (q) => { q.moveTo(x - 20, DY + 88); q.quadraticCurveTo(x, DY + 62, x + 20, DY + 88); q.closePath(); }, [208, 58, 70]); halo(g, x, DY + 90, 0, 60, [255, 250, 210], .7); } fill(g, (q) => q.rect(DX + 30, DY + 146, DW, 40), [150, 62, 64]); for (let i = 0; i < 5; i++) { const x = DX + 76 + i * 88; fill(g, (q) => { q.ellipse(x, DY + 141, 19, 6, 0, 0, TAU); }, [196, 50, 66]); fill(g, (q) => q.rect(x - 3, DY + 144, 6, 34), [190, 190, 214]); } g.restore();
    g.strokeStyle = css([230, 234, 246]); g.lineWidth = 7; g.beginPath(); glass(g); g.stroke(); g.lineWidth = 5; for (const x of [150, 300]) { g.beginPath(); g.moveTo(DX + 34 + x, DY + 54); g.lineTo(DX + 34 + x, DY + 172); g.stroke(); }
    const door = (q) => q.roundRect(DX + DW - 126, DY + 48, 82, DH - 40, 10); fill(g, door, [255, 224, 154]); brush(g, r, door, [DX + DW - 126, DY + 48, DX + DW - 44, GY], 120, { len: 50, w: 10, alpha: .5, angle: () => PI / 2, colour: (x, y) => mix([255, 246, 204], [240, 150, 80], clamp((y - DY) / DH, 0, 1)) }); g.strokeStyle = css([226, 230, 244]); g.lineWidth = 7; g.beginPath(); door(g); g.stroke(); fill(g, (q) => q.rect(DX + DW - 104, DY + 148, 5, 44), [110, 60, 70]);
    // the sign on the roof: a cup in neon, and an arrow that points at the door
    const tube = (path, c, w = 7) => { g.save(); g.shadowColor = css(c, 1); g.shadowBlur = 40; g.strokeStyle = css(c); g.lineWidth = w; for (let i = 0; i < 2; i++) { g.beginPath(); path(g); g.stroke(); } g.shadowBlur = 0; g.strokeStyle = css(mix(c, [255, 255, 255], .72)); g.lineWidth = w * .38; g.beginPath(); path(g); g.stroke(); g.restore(); };
    for (const x of [DX + 150, DX + 330]) fill(g, (q) => q.rect(x, DY - 40, 8, 44), [40, 28, 60]); const cx = DX + 244, cy = DY - 108; halo(g, cx, cy, 10, 330, PINK, .34);
    fill(g, (q) => q.roundRect(cx - 150, cy - 78, 300, 152, 22), [26, 18, 50]); tube((q) => q.roundRect(cx - 140, cy - 68, 280, 132, 18), BLUE, 6);
    tube((q) => { q.moveTo(cx - 104, cy - 20); q.lineTo(cx - 30, cy - 20); q.quadraticCurveTo(cx - 32, cy + 36, cx - 67, cy + 38); q.quadraticCurveTo(cx - 102, cy + 36, cx - 104, cy - 20); q.moveTo(cx - 32, cy - 10); q.quadraticCurveTo(cx - 4, cy - 8, cx - 38, cy + 18); }, PINK); for (const x of [-84, -52]) tube((q) => { q.moveTo(cx + x, cy - 30); q.bezierCurveTo(cx + x - 12, cy - 40, cx + x + 12, cy - 46, cx + x, cy - 57); }, [255, 214, 140], 5);
    tube((q) => { q.moveTo(cx + 14, cy - 34); q.lineTo(cx + 78, cy - 34); q.quadraticCurveTo(cx + 112, cy - 32, cx + 110, cy + 2); q.lineTo(cx + 110, cy + 42); q.moveTo(cx + 90, cy + 20); q.lineTo(cx + 110, cy + 44); q.lineTo(cx + 130, cy + 20); }, TEAL); for (let i = 0; i < 3; i++) tube((q) => { q.moveTo(cx + 16, cy - 6 + i * 19); q.lineTo(cx + 74 - i * 16, cy - 6 + i * 19); }, AMBER, 5);
    // a lamp that is on, and one further down that has just gone
    for (const [x, on] of [[1110, 1], [520, 0], [1948, 1]]) { fill(g, (q) => { q.rect(x - 5, 560, 10, GY - 556); q.rect(x - 14, GY - 26, 28, 30); }, [22, 18, 44]); g.strokeStyle = css([22, 18, 44]); g.lineWidth = 9; g.beginPath(); g.moveTo(x, 566); g.quadraticCurveTo(x, 520, x - 52, 524); g.stroke(); fill(g, (q) => { q.moveTo(x - 86, 542); q.quadraticCurveTo(x - 60, 506, x - 34, 542); q.closePath(); }, [40, 32, 70]); if (!on) { fill(g, (q) => q.ellipse(x - 60, 543, 17, 6, 0, 0, TAU), [52, 48, 84]); continue; } fill(g, (q) => q.ellipse(x - 60, 543, 18, 8, 0, 0, TAU), [255, 240, 196]); halo(g, x - 60, 546, 4, 240, [255, 206, 130], .8);
      g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createLinearGradient(0, 546, 0, GY + 30); q.addColorStop(0, css([255, 200, 120], .34)); q.addColorStop(1, css([255, 170, 90], .02)); g.fillStyle = q; g.beginPath(); g.moveTo(x - 72, 546); g.lineTo(x - 48, 546); g.lineTo(x + 74, GY + 34); g.lineTo(x - 194, GY + 34); g.closePath(); g.fill(); g.restore(); }
    // the road gives it all back, in long wet strokes
    const back = (x0, x1, c, n, a, deep = 200) => { for (let i = 0; i < n; i++) { const x = lerp(x0, x1, r()), y = GY + 44 + r() ** 1.5 * deep; stroke(g, r, x + (r() - .5) * 10, y, 26 + r() * 60, PI / 2 + (r() - .5) * .06, 4 + r() * 7, mix(c, [255, 255, 255], r() * .25), a * (1 - (y - GY) / (deep + 40))); } };
    back(DX + 40, DX + DW - 160, [255, 190, 104], 280, .5); back(DX + DW - 120, DX + DW - 48, [255, 226, 160], 90, .6); back(cx - 140, cx + 130, PINK, 90, .36, 230); back(cx + 10, cx + 130, TEAL, 50, .34, 230); back(1018, 1082, [255, 214, 140], 110, .55); back(1856, 1920, [255, 214, 140], 60, .4); back(60, 800, [70, 96, 170], 160, .16);
    for (let i = 0; i < 60; i++) { const x = r() * W, y = GY + 22 + r() ** .8 * 210, w = 12 + (y - GY) * .16 * (1 + r()); g.strokeStyle = css([210, 220, 255], .14 + r() * .24); g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y, w, w * .26, 0, 0, TAU); g.stroke(); }
    // a road painter has stopped for a coffee: a cone, a pot, a roller against the wall, and a line that is still wet
    { const x = DX - 46, y = GY + 4, INK = [22, 18, 44];
      fill(g, (q) => { q.moveTo(x - 330, y + 66); q.lineTo(x + 92, y + 40); q.lineTo(x + 96, y + 54); q.lineTo(x - 336, y + 86); q.closePath(); }, [226, 172, 62]); for (let i = 0; i < 70; i++) { const u = r(); stroke(g, r, x - 320 + u * 400, y + 77 - u * 29 + (r() - .5) * 12, 26, -.06, 4, mix([255, 226, 130], [190, 124, 58], r()), .5); }
      g.lineCap = 'round'; g.strokeStyle = css([196, 150, 98]); g.lineWidth = 6; g.beginPath(); g.moveTo(x + 40, y + 6); g.lineTo(x + 74, y - 128); g.stroke(); g.strokeStyle = css([150, 156, 184]); g.lineWidth = 4; g.beginPath(); g.moveTo(x + 74, y - 128); g.lineTo(x + 78, y - 142); g.lineTo(x + 52, y - 148); g.lineTo(x + 50, y - 158); g.stroke(); fill(g, (q) => q.roundRect(x + 24, y - 176, 56, 20, 8), [250, 206, 92]); fill(g, (q) => q.roundRect(x + 26, y - 164, 52, 7, 3), [206, 146, 58]);
      fill(g, (q) => q.ellipse(x + 8, y + 9, 40, 8, 0, 0, TAU), INK); fill(g, (q) => { q.moveTo(x - 20, y - 36); q.lineTo(x + 36, y - 36); q.lineTo(x + 32, y + 6); q.quadraticCurveTo(x + 8, y + 13, x - 16, y + 6); q.closePath(); }, [206, 212, 230]); fill(g, (q) => q.rect(x - 18, y - 22, 52, 13), [84, 112, 178]); fill(g, (q) => q.ellipse(x + 8, y - 36, 28, 7, 0, 0, TAU), [250, 206, 92]); fill(g, (q) => { q.moveTo(x - 16, y - 34); q.quadraticCurveTo(x - 12, y - 10, x - 7, y - 12); q.quadraticCurveTo(x - 3, y - 14, x - 2, y - 30); q.closePath(); }, [250, 206, 92]); g.strokeStyle = css([120, 126, 156]); g.lineWidth = 2.6; g.beginPath(); g.ellipse(x + 8, y - 37, 27, 34, 0, PI, TAU); g.stroke();
      const cone = (cx, s) => { const c = (u) => 6 + 19 * u; fill(g, (q) => q.roundRect(cx - 33 * s, y - 2, 66 * s, 11 * s, 4), [176, 70, 44]); fill(g, (q) => { q.moveTo(cx - 6 * s, y - 70 * s); q.lineTo(cx + 6 * s, y - 70 * s); q.lineTo(cx + 25 * s, y); q.lineTo(cx - 25 * s, y); q.closePath(); }, [240, 112, 54]); for (const [a, b] of [[.28, .48], [.66, .84]]) fill(g, (q) => { q.moveTo(cx - c(a) * s, y - 70 * s * (1 - a)); q.lineTo(cx + c(a) * s, y - 70 * s * (1 - a)); q.lineTo(cx + c(b) * s, y - 70 * s * (1 - b)); q.lineTo(cx - c(b) * s, y - 70 * s * (1 - b)); q.closePath(); }, [244, 236, 226]); };
      cone(x - 70, 1); }
    out.push({ g, depth: .72 });
  }
  { // rain, near enough to feel
    const g = sheet(); for (let i = 0; i < 620; i++) { const x = r() * W, y = r() * H, l = 22 + r() ** 3 * 90, near = smooth(700, 60, Math.hypot(x - 1500, y - 700)); g.strokeStyle = css(mix([160, 186, 240], [255, 214, 160], near), .1 + r() * .24); g.lineWidth = .8 + r() * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x - l * .14, y + l); g.stroke(); }
    out.push({ g, depth: 1.15 });
  }
  return { sheets: out, lights: [{ x: 1454, y: 532, r: 330, c: 0xff5c96, a: .34, flick: 1 }, { x: 1460, y: 770, r: 520, c: 0xffb45c, a: .26, flick: 0 }, { x: 1050, y: 546, r: 260, c: 0xffce82, a: .42, flick: 0 }], motes: { c: 0xbcd4ff, n: 70, rise: -.05, size: .8 } };
}

// ---------------------------------------------------------------- The Tide
function tide() {
  const r = rng('art-tide'), out = [], SX = 1330, GY = 900, WARM = [255, 206, 120], FOAM = [226, 255, 246]; // where the light comes down, and the sea floor
  const lit = (g, x, y, w, h, on) => { const q = (z) => z.rect(x, y, w, h); fill(g, q, on ? [255, 212, 124] : [18, 62, 84]); brush(g, r, q, [x, y, x + w, y + h], 12, { len: h * .7, w: w * .4, alpha: .5, angle: () => PI / 2 + .1, colour: (u, v) => (on ? mix([255, 244, 190], [244, 158, 82], clamp((v - y) / h, 0, 1)) : mix([30, 92, 110], [14, 44, 70], r())) }); g.strokeStyle = css(on ? [255, 240, 206] : [88, 150, 156]); g.lineWidth = Math.max(2, w * .09); g.strokeRect(x, y, w, h); g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h * .48); g.lineTo(x + w, y + h * .48); g.lineWidth *= .6; g.stroke(); if (on) halo(g, x + w / 2, y + h / 2, 0, w * 2.4, WARM, .34); };
  const weed = (g, x, y, h, lean, w, c, d) => { const n = 26, pts = Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [x + lean * u * u + S(u * 8 + x) * 15 * u, y - h * u]; }); g.lineCap = 'round'; for (let i = 0; i < n; i++) { g.strokeStyle = css(mix(c, d, i / n)); g.lineWidth = w * (1 - i / n * .75); g.beginPath(); g.moveTo(...pts[i]); g.lineTo(...pts[i + 1]); g.stroke(); if (i > 2 && i % 2 === 0) { const s = i % 4 ? 1 : -1, [a, b] = pts[i], l = w * (3.4 - i / n * 1.6); g.fillStyle = css(mix(c, d, i / n + (r() - .5) * .3)); g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo(a + s * l * .7, b - l * .9, a + s * l * 1.5, b - l * .5 - S(i) * 6); g.quadraticCurveTo(a + s * l * .7, b - l * .1, a, b); g.fill(); } } };
  const bub = (g, x, y, s, a = .8) => { g.strokeStyle = css(FOAM, a); g.lineWidth = Math.max(1.2, s * .13); g.beginPath(); g.arc(x, y, s, 0, TAU); g.stroke(); g.fillStyle = css(FOAM, a * .16); g.fill(); g.fillStyle = css([255, 255, 255], a); g.beginPath(); g.ellipse(x - s * .36, y - s * .4, s * .24, s * .15, -.7, 0, TAU); g.fill(); };
  const fishy = (g, x, y, s, c, dir = 1) => { g.save(); g.translate(x, y); g.scale(s * dir, s); g.fillStyle = css(c); g.beginPath(); g.moveTo(16, 0); g.quadraticCurveTo(3, -11, -11, -1); g.lineTo(-20, -8); g.lineTo(-17, 0); g.lineTo(-20, 8); g.lineTo(-11, 1); g.quadraticCurveTo(3, 11, 16, 0); g.fill(); g.restore(); };
  { // the sea from inside, and the day on the other side of it
    const g = sheet(), col = ramp([[0, 0xb4f4e4], [.1, 0x6cd4d4], [.3, 0x2c9cb4], [.58, 0x14688c], [.82, 0x103c64], [1, 0x0c2448]]); g.fillStyle = css(col(.4)); whole(g); g.fill();
    brush(g, r, whole, [0, 0, W, H], 7600, { len: 92, w: 17, bend: 26, alpha: .62, angle: (x, y) => S(x * .003 + y * .004) * .3 + clamp(y / H, 0, 1) * .1, colour: (x, y, q) => { const near = smooth(1000, 60, Math.hypot(x - SX, y * 1.15)); return mix(col(clamp(y / H + S(x * .005 + y * .01) * .05 + (q() - .5) * .11 + .14 - near * .22, 0, 1)), [255, 246, 200], near * near * .4); } });
    g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 17; i++) { const a = PI / 2 + (i - 8) * .105 + (r() - .5) * .05, w = .012 + r() * .03, L = 1250, q = g.createLinearGradient(SX, 0, SX + C(a) * L, S(a) * L); q.addColorStop(0, css([200, 255, 236], .22)); q.addColorStop(.6, css([140, 230, 220], .10)); q.addColorStop(1, css([120, 220, 220], 0)); g.fillStyle = q; g.beginPath(); g.moveTo(SX + (i - 8) * 26 - 12, -10); g.lineTo(SX + (i - 8) * 26 + 12, -10); g.lineTo(SX + C(a - w) * L, S(a - w) * L); g.lineTo(SX + C(a + w) * L, S(a + w) * L); g.fill(); } g.restore();
    for (let i = 0; i < 520; i++) { const x = r() * W, y = r() ** 1.8 * 120, k = smooth(900, 40, Math.abs(x - SX)); g.strokeStyle = css(mix(FOAM, [255, 250, 214], k), .22 + k * .5); g.lineWidth = 2 + r() * 5; g.beginPath(); g.moveTo(x - 40 - r() * 50, y); g.quadraticCurveTo(x, y + (r() - .5) * 26, x + 40 + r() * 50, y + (r() - .5) * 8); g.stroke(); }
    halo(g, SX, -10, 20, 560, [255, 250, 206], .5);
    { const x = 700, y = 66, hull = (q) => { q.moveTo(x - 190, y - 34); q.quadraticCurveTo(x - 150, y + 40, x - 40, y + 46); q.lineTo(x + 90, y + 44); q.quadraticCurveTo(x + 180, y + 26, x + 214, y - 34); q.closePath(); }; fill(g, hull, [12, 62, 88]); brush(g, r, hull, [x - 190, y - 34, x + 214, y + 48], 130, { len: 60, w: 9, alpha: .55, angle: () => .02, colour: (u, v) => mix([30, 104, 124], [8, 44, 72], clamp((v - y + 30) / 80, 0, 1)) }); fill(g, (q) => { q.moveTo(x - 150, y + 14); q.lineTo(x - 196, y + 48); q.lineTo(x - 158, y + 50); q.closePath(); }, [10, 48, 74]); for (let i = 0; i < 36; i++) bub(g, x - 210 - r() * 190, y + 8 + r() * 46, 2 + r() * 7, .55); } // the ferry, going over
    out.push({ g, depth: .1 });
  }
  { // the town up the hill, and the lighthouse, which has not stopped
    const g = sheet(), line = (x) => 742 - 150 * Math.exp(-(((x - 900) / 420) ** 2)) - 70 * Math.exp(-(((x - 1900) / 300) ** 2)) + S(x * .01) * 8; hill(g, r, line, [0, 560, W, H], 0x2c8494, 0x145070, { n: 1500, rim: 0x8ce4d4, rimA: .4 });
    for (let i = 0; i < 30; i++) { const x = 480 + (i % 15) * 58 + r() * 20, row = i / 15 | 0, y = line(x) + 30 + row * 62, w = 40 + r() * 18, h = 46 + r() * 38, c = mix([44, 126, 146], [[104, 132, 160], [70, 142, 140], [120, 128, 142]][i % 3], .5), q = (z) => z.rect(x, y - h, w, h + 20); fill(g, q, c); brush(g, r, q, [x, y - h, x + w, y + 20], 22, { len: 26, w: 9, alpha: .45, angle: () => PI / 2, colour: (u, v) => mix(mix(c, [140, 226, 216], .22), [20, 78, 104], clamp((v - y + h) / h, 0, 1)) }); fill(g, poly([x - 5, y - h + 2], [x + w / 2, y - h - 26], [x + w + 5, y - h + 2]), mix([34, 92, 116], [96, 96, 122], r())); for (const s of [.26, .7]) { const on = r() < .3; fill(g, (z) => z.rect(x + w * s - 5, y - h + 14, 10, 13), on ? [255, 214, 130] : [22, 76, 100]); if (on) halo(g, x + w * s, y - h + 20, 0, 26, WARM, .5); } }
    { const x = 1596, y = line(x) + 44, T = 400; g.save(); g.globalCompositeOperation = 'lighter'; for (const [a, w, L] of [[PI + .10, .075, 1100], [.05, .1, 400]]) { const q = g.createLinearGradient(x, y - T, x + C(a) * L, y - T + S(a) * L); q.addColorStop(0, css([255, 240, 180], .55)); q.addColorStop(1, css([255, 230, 160], 0)); g.fillStyle = q; g.beginPath(); g.moveTo(x, y - T); g.lineTo(x + C(a - w) * L, y - T + S(a - w) * L); g.lineTo(x + C(a + w) * L, y - T + S(a + w) * L); g.fill(); } g.restore();
      for (let i = 0; i < 6; i++) { const a = i / 6, b = (i + 1) / 6, wa = 46 - a * 18, wb = 46 - b * 18, q = poly([x - wa, y - a * (T - 40)], [x + wa, y - a * (T - 40)], [x + wb, y - b * (T - 40)], [x - wb, y - b * (T - 40)]), c = i & 1 ? [178, 222, 214] : [176, 88, 96]; fill(g, q, c); brush(g, r, q, [x - wa, y - b * (T - 40), x + wa, y - a * (T - 40)], 40, { len: 34, w: 9, alpha: .5, angle: () => PI / 2, colour: (u) => mix(c, u < x ? [230, 244, 214] : [22, 70, 100], Math.abs(u - x) / wa * .6) }); } fill(g, (q) => q.rect(x - 38, y - T + 34, 76, 9), [22, 66, 92]); fill(g, (q) => q.rect(x - 19, y - T - 10, 38, 46), [255, 238, 178]); fill(g, poly([x - 28, y - T - 8], [x, y - T - 44], [x + 28, y - T - 8]), [150, 74, 88]); halo(g, x, y - T + 12, 4, 190, [255, 236, 170], .9); }
    out.push({ g, depth: .24 });
  }
  { // the high street: shop fronts either side, weed on the gutters, a lamp on here and there
    const g = sheet(); const front = (x, w, y, c, roof, n) => { const b = (q) => q.rect(x, y, w, GY - y + 40), k = Math.floor(w / 78), step = w / k; fill(g, b, c); brush(g, r, b, [x, y, x + w, GY + 40], 420, { len: 38, w: 12, alpha: .5, angle: (u, v) => ((v / 15 | 0) & 1 ? .02 : -.03), colour: (u, v) => mix(mix(c, [150, 232, 214], clamp(1 - (v - y) / 240, 0, 1) * .32), [12, 50, 80], clamp((v - y) / 620, 0, 1) * .75 + (r() - .5) * .14) });
        if (roof) { const q = poly([x - 14, y + 4], [x + w / 2, y - w * .36], [x + w + 14, y + 4]); fill(g, q, [38, 82, 108]); brush(g, r, q, [x - 14, y - w * .36, x + w + 14, y + 4], 150, { len: 26, w: 9, alpha: .55, angle: () => .05, colour: (u, v) => mix([120, 176, 178], [26, 64, 96], clamp((v - y + w * .36) / (w * .36), 0, 1) + (r() - .5) * .3) }); fill(g, (q2) => q2.rect(x + w * .68, y - w * .32, 26, 62), [104, 92, 104]); } else fill(g, (q) => q.rect(x - 8, y - 14, w + 16, 20), mix(c, [190, 236, 220], .3));
        for (let v = y + 44; v < GY - 230; v += 112) for (let i = 0; i < k; i++) lit(g, x + step * i + step / 2 - 21, v, 42, 62, (i * 3 + (v | 0) + n) % 5 === 0);
        const sy = GY - 168; fill(g, (q) => q.rect(x + 10, sy, w - 20, 150), [16, 54, 78]); lit(g, x + 22, sy + 14, w * .5, 120, n % 2 === 0); fill(g, (q) => q.rect(x + w * .66, sy + 8, w * .24, 146), n % 2 ? [22, 74, 96] : [255, 218, 140]);
        const m = Math.round(w / 26); for (let i = 0; i < m; i++) { const a = x - 4 + i * (w + 8) / m, z = (w + 8) / m; fill(g, (q) => { q.moveTo(a, sy - 14); q.lineTo(a + z, sy - 14); q.lineTo(a + z + 1, sy + 22); q.arc(a + z / 2, sy + 22, z / 2, 0, PI); q.closePath(); }, i & 1 ? [214, 240, 224] : [[206, 96, 92], [64, 144, 156], [218, 158, 86]][n % 3]); }
        for (let i = 0; i < 9; i++) { const a = x + r() * w; weed(g, a, y + 8, -(30 + r() * 90), (r() - .5) * 20, 6, [38, 116, 96], [92, 168, 104]); } };
    front(-60, 290, 330, [92, 126, 140], 1, 0); front(236, 236, 440, [150, 112, 116], 0, 1); front(478, 200, 520, [84, 140, 138], 1, 2); front(1640, 210, 500, [168, 132, 112], 1, 3); front(1856, 260, 380, [98, 122, 150], 0, 4);
    out.push({ g, depth: .4 });
  }
  { // the sand on the road, a lamp, a telephone box, and a deckchair somebody means to come back to
    const g = sheet(), line = (x) => GY + 12 + S(x * .0042) * 16 + S(x * .013 + 1) * 5; hill(g, r, line, [0, GY - 20, W, H], 0xdcc898, 0x2c6474, { n: 2600, len: 80, w: 13, rim: 0xfff4c4, rimA: .5 });
    g.save(); g.beginPath(); under(line)(g); g.clip(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 190; i++) { const x = r() * W, y = GY + r() * 250, k = smooth(900, 80, Math.abs(x - SX)), w = 30 + r() * 70; g.strokeStyle = css([255, 246, 196], (.05 + k * .22)); g.lineWidth = 2.5 + r() * 4; g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w * .4, y - 18, x + w * .3, y + 20, x + w, y - 4); g.stroke(); } g.restore();
    { const x = 1130, y = GY + 26; halo(g, x, y - 420, 10, 420, WARM, .55); const post = (q) => { q.rect(x - 6, y - 380, 12, 384); q.rect(x - 17, y - 30, 34, 34); q.rect(x - 11, y - 180, 22, 12); }; fill(g, post, [16, 56, 78]); g.strokeStyle = css([130, 200, 194], .7); g.lineWidth = 3; g.beginPath(); g.moveTo(x + 4, y - 376); g.lineTo(x + 4, y); g.stroke(); fill(g, poly([x - 24, y - 382], [x + 24, y - 382], [x + 34, y - 448], [x - 34, y - 448]), [255, 232, 164]); fill(g, poly([x - 42, y - 446], [x, y - 486], [x + 42, y - 446]), [20, 64, 88]); g.strokeStyle = css([20, 64, 88]); g.lineWidth = 5; for (const s of [-1, 0, 1]) { g.beginPath(); g.moveTo(x + s * 34, y - 448); g.lineTo(x + s * 23, y - 382); g.stroke(); } weed(g, x + 4, y - 40, 180, 40, 7, [34, 108, 92], [116, 190, 110]); }
    { const x = 1450, y = GY + 34, w = 128, h = 312, b = (q) => q.roundRect(x, y - h, w, h, 8); fill(g, b, [196, 56, 60]); brush(g, r, b, [x, y - h, x + w, y], 240, { len: 50, w: 10, alpha: .55, angle: () => PI / 2, colour: (u, v) => mix(mix([240, 104, 84], [146, 34, 60], clamp((u - x) / w, 0, 1)), [40, 60, 90], clamp((v - y + h) / h - .5, 0, 1) * .5) }); fill(g, (q) => { q.moveTo(x - 6, y - h + 6); q.quadraticCurveTo(x + w / 2, y - h - 44, x + w + 6, y - h + 6); q.closePath(); }, [214, 74, 70]); fill(g, (q) => q.rect(x + 14, y - h + 12, w - 28, 22), [255, 244, 210]);
      const gl = (q) => q.rect(x + 16, y - h + 46, w - 32, h - 82); fill(g, gl, [255, 216, 136]); brush(g, r, gl, [x + 16, y - h + 46, x + w - 16, y - 36], 90, { len: 40, w: 12, alpha: .55, angle: () => PI / 2 + .1, colour: (u, v) => mix([255, 246, 200], [236, 150, 84], clamp((v - y + h) / h, 0, 1)) }); g.strokeStyle = css([190, 50, 58]); g.lineWidth = 6; for (const u of [1 / 3, 2 / 3]) { g.beginPath(); g.moveTo(x + 16 + (w - 32) * u, y - h + 46); g.lineTo(x + 16 + (w - 32) * u, y - 36); g.stroke(); } for (let i = 1; i < 6; i++) { const v = y - h + 46 + (h - 82) * i / 6; g.beginPath(); g.moveTo(x + 16, v); g.lineTo(x + w - 16, v); g.stroke(); } halo(g, x + w / 2, y - h / 2, 20, 260, WARM, .5); for (let i = 0; i < 5; i++) weed(g, x + 10 + i * 26, y - h + 2, -(26 + r() * 50), 8, 6, [40, 124, 100], [120, 190, 104]); fishy(g, x + w * .55, y - 150, 1.2, [232, 112, 72], -1); }
    { const x = 1690, y = GY + 96; g.lineCap = 'round'; const wood = (a, b, c, d) => { g.strokeStyle = css([112, 70, 58]); g.lineWidth = 15; g.beginPath(); g.moveTo(x + a, y + b); g.lineTo(x + c, y + d); g.stroke(); g.strokeStyle = css([222, 172, 112]); g.lineWidth = 8; g.stroke(); }; wood(-96, 0, 84, -182); wood(62, 4, -66, -96); const cloth = (o) => (q) => { q.moveTo(x + 74 + o * 14, y - 178 + o * 5); q.quadraticCurveTo(x + 24 + o * 14, y - 44 + o * 5, x - 70 + o * 14, y - 92 + o * 5); q.lineTo(x - 70 + (o + 1) * 14, y - 92 + (o + 1) * 5); q.quadraticCurveTo(x + 24 + (o + 1) * 14, y - 44 + (o + 1) * 5, x + 74 + (o + 1) * 14, y - 178 + (o + 1) * 5); q.closePath(); }; for (let o = 0; o < 6; o++) { fill(g, cloth(o), o & 1 ? [250, 240, 212] : [58, 148, 172]); brush(g, r, cloth(o), [x - 80, y - 190, x + 170, y], 60, { len: 30, w: 6, alpha: .35, angle: () => -.6, colour: () => (o & 1 ? mix([255, 252, 230], [210, 200, 170], r()) : mix([90, 190, 200], [30, 104, 140], r())) }); } wood(-76, 24, 104, -158); wood(82, 28, -46, -72);
      const bx = x + 176, by = y + 20; fill(g, (q) => q.ellipse(bx, by + 2, 52, 11, 0, 0, TAU), [46, 96, 104]); const pail = poly([bx - 42, by - 74], [bx + 42, by - 74], [bx + 32, by], [bx - 32, by]); fill(g, pail, [226, 86, 74]); brush(g, r, pail, [bx - 42, by - 74, bx + 42, by], 50, { len: 34, w: 8, alpha: .5, angle: () => PI / 2, colour: (u) => mix([255, 142, 104], [160, 44, 62], clamp((u - bx + 42) / 84, 0, 1)) }); fill(g, (q) => q.ellipse(bx, by - 74, 42, 10, 0, 0, TAU), [255, 226, 150]); g.strokeStyle = css([250, 240, 212]); g.lineWidth = 5; g.beginPath(); g.ellipse(bx, by - 76, 40, 46, 0, PI, TAU); g.stroke(); fill(g, (q) => { for (let i = 0; i < 10; i++) { const a = i * PI / 5 - PI / 2, k = i % 2 ? 8 : 19; q.lineTo(bx + C(a) * k, by - 38 + S(a) * k); } q.closePath(); }, [255, 220, 120]);
      for (let i = 0; i < 9; i++) bub(g, bx - 6 + S(i * 1.9) * 16, by - 100 - i * 40 - r() * 14, 4 + r() * 8, .85); }
    for (const [x, y, s, c] of [[900, GY + 120, 34, [236, 120, 84]], [560, GY + 160, 26, [240, 170, 96]], [1330, GY + 170, 24, [226, 110, 120]]]) { fill(g, (q) => { for (let i = 0; i < 10; i++) { const a = i * PI / 5 + s, k = i % 2 ? s * .42 : s; q.lineTo(x + C(a) * k, y + S(a) * k * .5); } q.closePath(); }, c); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + s; g.fillStyle = css([255, 226, 180], .8); for (const k of [.25, .5, .72]) g.fillRect(x + C(a + (s % 2 ? PI / 5 : 0)) * s * k, y + S(a + (s % 2 ? PI / 5 : 0)) * s * k * .5, 3, 2.4); } }
    for (let i = 0; i < 17; i++) { const x = i < 10 ? 20 + i * 52 + r() * 30 : 1960 + (i - 10) * 16, y = line(x) + 24 + r() * 60; weed(g, x, y, 150 + r() * 250, (r() - .4) * 90, 10, [20, 84, 84], [104, 186, 116]); }
    for (let i = 0; i < 44; i++) { const a = r() * TAU, k = Math.sqrt(r()); fishy(g, 850 + C(a) * k * 210, 420 + S(a) * k * 84 + C(a) * k * 30, .7 + r() * .7, mix([255, 196, 108], [250, 236, 190], r()), 1); }
    out.push({ g, depth: .72 });
  }
  { // close by: weed in the corners, and somebody's breath
    const g = sheet(); for (let i = 0; i < 9; i++) weed(g, i < 6 ? -20 + i * 44 : 1930 + (i - 6) * 56, H + 30, 380 + r() * 330, i < 6 ? 60 + r() * 70 : -50 - r() * 60, 22, [6, 38, 56], [22, 92, 92]); for (let i = 0; i < 46; i++) bub(g, r() * W, r() * H, 3 + r() ** 3 * 20, .3 + r() * .35); out.push({ g, depth: 1.15 });
  }
  return { sheets: out, lights: [{ x: SX, y: 20, r: 620, c: 0xfff4c4, a: .32, flick: 0 }, { x: 1514, y: 790, r: 300, c: 0xffce78, a: .34, flick: 1 }, { x: 1130, y: 506, r: 280, c: 0xffdc90, a: .4, flick: 0 }, { x: 1596, y: 386, r: 200, c: 0xffeaa8, a: .4, flick: 1 }], motes: { c: 0xd4fff4, n: 80, rise: .05, size: 1.2 } };
}

const PAINT = { night, home, inward, shift, tide }, done = {};
/** Paint a story's scene, once. */
export const paint = (id) => (done[id] ??= (PAINT[id] ?? night)());
/** All sheets of a scene on one canvas, for the picker's cards. */
export function flatten(id, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), k = Math.max(w / W, h / H); g.imageSmoothingQuality = 'high';
  for (const s of paint(id).sheets) g.drawImage(s.g.canvas, (w - W * k) * .72, (h - H * k) / 2, W * k, H * k); return c;
}

// ---------------------------------------------------------------- hung up, and alive
const el = (tag, cls, css2 = '') => { const e = document.createElement(tag); e.className = cls; e.style.cssText = css2; return e; };
const rgb = (c) => hex(c).join(',');

/** The night train: a few lit windows in a row. */
function carriages(w) {
  const c = document.createElement('canvas'); c.width = w; c.height = 26; const g = c.getContext('2d');
  for (let x = 0, i = 0; x < w - 30; x += 78, i++) { g.fillStyle = '#171a3e'; g.fillRect(x, 5, 74, 17); g.fillStyle = '#565a92'; g.fillRect(x, 4, 74, 2.5); for (let k = 0; k < 5; k++) { g.fillStyle = (i * 5 + k) % 7 === 3 ? '#3c4078' : '#ffd488'; g.fillRect(x + 6 + k * 13.4, 9, 8, 7); } }
  return c;
}
/** The paintings behind the title, the menu and the Story picker. They only move while they can be seen. */
export function createGallery() {
  const root = el('div', 'sv-art'), scenes = {}, still = matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let now = null, on = false, raf = 0, last = 0, t = 0, px = 0, py = 0, x = 0, y = 0;
  root.setAttribute('aria-hidden', 'true');
  function hang(id) {
    if (scenes[id]) return scenes[id];
    const p = paint(id), box = el('div', 'sv-art-scene'), layers = p.sheets.map((s) => { const d = el('div', 'sv-art-sheet'); d.append(s.g.canvas); box.append(d); return { d, depth: s.depth }; });
    const at = (depth) => layers.reduce((a, b) => (Math.abs(b.depth - depth) < Math.abs(a.depth - depth) ? b : a));
    const lights = p.lights.map((q) => { const d = el('i', 'sv-art-light', `left:${q.x / W * 100}%;top:${q.y / H * 100}%;width:${q.r * 2 / W * 100}%;background:radial-gradient(closest-side, rgba(${rgb(q.c)},${q.a}), rgba(${rgb(q.c)},${q.a * .3}) 45%, transparent)`); layers[layers.length - 2].d.append(d); return { d, q }; });
    let train = null; if (p.train) { train = el('i', 'sv-art-train', `top:${(p.train.y - 14) / H * 100}%;width:${p.train.w / W * 100}%`); train.append(carriages(p.train.w)); at(p.train.depth).d.append(train); }
    const air = document.createElement('canvas'); air.width = W / 2; air.height = H / 2; air.className = 'sv-art-air'; box.append(air); const r = rng(`air-${id}`);
    const motes = Array.from({ length: p.motes.n }, () => ({ x: r(), y: r(), s: 1 + r() * 2.6, v: .5 + r(), o: r() * TAU }));
    root.append(box); return (scenes[id] = { p, box, layers, lights, train, air: air.getContext('2d'), motes });
  }
  function draw(q) {
    for (const l of q.layers) l.d.style.transform = `translate3d(${(-x * l.depth * 1.5 + S(t * .11) * l.depth * .35).toFixed(3)}%, ${(-y * l.depth * .8).toFixed(3)}%, 0)`;
    for (const { d, q: l } of q.lights) d.style.opacity = l.flick ? (.82 + S(t * 7.3) * .06 + S(t * 11.9 + 1) * .05 + S(t * 2.1) * .07).toFixed(3) : (.9 + S(t * .5) * .1).toFixed(3);
    if (q.train) { const k = (t * .032 + .3) % 1.7; q.train.style.transform = `translate3d(${(k * 640 - 130).toFixed(2)}%, 0, 0)`; }
    const g = q.air, m = q.p.motes, w = g.canvas.width, h = g.canvas.height; g.clearRect(0, 0, w, h); g.fillStyle = `rgb(${rgb(m.c)})`;
    for (const d of q.motes) { const u = ((d.x + t * .008 * d.v + S(t * .4 * d.v + d.o) * .008 - x * .012) % 1 + 1) % 1, v = ((d.y - t * m.rise * d.v) % 1 + 1) % 1; g.globalAlpha = (.25 + .45 * (.5 + .5 * S(t * 1.3 * d.v + d.o))) * smooth(0, .12, v) * smooth(1, .85, v); g.beginPath(); g.arc(u * w, v * h, d.s * m.size, 0, TAU); g.fill(); } g.globalAlpha = 1;
  }
  function tick(ms) {
    raf = on && !document.hidden ? requestAnimationFrame(tick) : 0;
    const dt = Math.min(.05, (ms - last) / 1000); last = ms; t += dt; const k = 1 - Math.exp(-2.4 * dt); x += (px - x) * k; y += (py - y) * k;
    if (now) draw(scenes[now]);
  }
  const wake = () => { if (on && !raf && !still) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  document.addEventListener('visibilitychange', wake);
  return {
    el: root,
    /** Which painting to look at, or null for none. `cut`: there at once, with nothing showing through. */
    show(id, cut = false) {
      root.classList.toggle('cut', cut); on = !!id; root.classList.toggle('on', on);
      if (id && id !== now) { hang(id); now = id; for (const [k, s] of Object.entries(scenes)) s.box.classList.toggle('on', k === id); draw(scenes[id]); }
      wake();
    },
    point(cx, cy) { px = clamp(cx / innerWidth * 2 - 1, -1, 1); py = clamp(cy / innerHeight * 2 - 1, -1, 1); },
  };
}
