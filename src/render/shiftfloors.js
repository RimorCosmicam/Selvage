// What is underfoot in The Night Shift: rubber, tiles, lino, carpet and maple, all of it wet or polished, so that it shines (see world.js).
// Painted like the others in textures.js: A is colour, H is height, both 1000 across. Kept dark, because the city is.
import { LATEFIBRE, LATESHINE, lateFloors } from './latefloors.js';
export const SHIFTFIBRE = { ...LATEFIBRE, staffroom: 'paper', bus: 'paper', diner: 'paper', laundrette: 'paper', arcade: 'cloth', bowling: 'paper' };
/** How much each floor shines: [roughness, how deep its seams look]. */
export const SHINE = { ...LATESHINE, staffroom: [.6, .5], bus: [.42, .7], diner: [.24, .4], laundrette: [.3, .4], arcade: [.4, .5], bowling: [.2, .3] };
const TAU = Math.PI * 2, PI = Math.PI, S = Math.sin, C = Math.cos;

export function shiftFloors({ groove, line, circ, css, mix, star }) {
  const both = (A, H, f) => { f(A, 0); f(H, 1); };
  const edge = (A, c, k = .5) => { const g = A.createRadialGradient(500, 500, 280, 500, 500, 520); g.addColorStop(0, css(c, 0)); g.addColorStop(1, css(c, k)); A.fillStyle = g; A.fillRect(0, 0, 1000, 1000); };
  /** Light from a sign outside, lying across the floor. */
  const spill = (A, x, y, rx, ry, a, c, k = .3) => { A.save(); A.translate(x, y); A.rotate(a); A.scale(rx, ry); const g = A.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, css(c, k)); g.addColorStop(1, css(c, 0)); A.globalCompositeOperation = 'screen'; A.fillStyle = g; A.fillRect(-1, -1, 2, 2); A.restore(); };
  const fill = (A, H, c, h = '#888') => { A.fillStyle = css(c); A.fillRect(0, 0, 1000, 1000); H.fillStyle = h; H.fillRect(0, 0, 1000, 1000); };
  return {
    ...lateFloors({ groove, line, circ, css, mix, star, both, edge, spill, fill }),
    staffroom(A, H, r) { // lino, worn through in front of the kettle
      fill(A, H, 0x5c5064); const n = 10, w = 100; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const c = mix((i + j) & 1 ? 0x6c5468 : 0x4c5070, 0x34283c, r() * .25); both(A, H, (g, h) => { g.fillStyle = h ? `rgb(${130 + r() * 40 | 0},150,150)` : css(c); g.fillRect(i * w + 2, j * w + 2, w - 4, w - 4); }); for (let q = 0; q < 5; q++) { A.fillStyle = css(q & 1 ? 0xd8b498 : 0x241c30, .2); circ(i * w + r() * w, j * w + r() * w, 2 + r() * 4)(A); A.fill(); } }
      spill(A, 500, 480, 430, 380, 0, 0xffc478, .42); A.strokeStyle = css(0x3c2430, .4); A.lineWidth = 7; for (const [x, y] of [[330, 600], [690, 380]]) { circ(x, y, 34)(A); A.stroke(); } groove(A, H, circ(500, 500, 474), { stitch: 0xffd890, soft: 10, dash: [12, 8], sw: 5 }); edge(A, 0x140c20);
    },
    bus(A, H, r) { // ribbed rubber, a yellow line you are asked to stand behind, and seventy years of tickets
      fill(A, H, 0x2c3450); for (let i = 0; i < 100; i++) { const x = i * 10; both(A, H, (g, h) => { g.fillStyle = h ? (i & 1 ? '#c0c0c0' : '#505050') : css(i & 1 ? 0x3a4468 : 0x242a44); g.fillRect(x, 0, 6, 1000); }); }
      for (const y of [250, 500, 750]) both(A, H, (g, h) => { g.fillStyle = h ? '#999' : css(0x20243c); g.fillRect(0, y - 6, 1000, 12); for (let i = 0; i < 25; i++) { circ(20 + i * 40, y, 3.4)(g); g.fillStyle = h ? '#fff' : css(0x94a0c4); g.fill(); } });
      const STUB = [0xffd890, 0xf4b06c, 0xe8e0f0, 0xf08c70]; for (let i = 0; i < 34; i++) { const a = r() * TAU, q = Math.sqrt(r()) * 440, x = 500 + C(a) * q, y = 500 + S(a) * q, t = r() * TAU, c = mix(STUB[i & 3], 0x2c3450, .25 + r() * .3); A.save(); A.translate(x, y); A.rotate(t); A.fillStyle = 'rgba(8,8,20,.5)'; A.fillRect(-17, -7, 36, 19); A.fillStyle = css(c); A.fillRect(-18, -9, 36, 18); A.fillStyle = css(0x5c3440, .7); for (let k = 0; k < 3; k++) A.fillRect(-13, -5 + k * 5, 14 + r() * 10, 2); A.restore(); }
      spill(A, 260, 330, 300, 120, -.5, 0xffb044, .5); spill(A, 720, 640, 330, 120, -.5, 0x3c9cff, .5); spill(A, 700, 230, 200, 80, -.5, 0xff5c7c, .3); both(A, H, (g, h) => { g.lineWidth = 20; g.strokeStyle = h ? '#bbb' : css(0xf0b434); circ(500, 500, 462)(g); g.stroke(); }); A.strokeStyle = css(0x20243c, .8); A.lineWidth = 21; A.setLineDash([17, 17]); circ(500, 500, 462)(A); A.stroke(); A.setLineDash([]); edge(A, 0x080a18, .45);
    },
    diner(A, H, r) { // black and white, and mopped at two
      fill(A, H, 0x20283c); const w = 62.5; for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const k = (i + j) & 1, c = mix(k ? 0xa8b4c0 : 0x243850, k ? 0x7c94a8 : 0x182438, r() * .5); both(A, H, (g, h) => { g.beginPath(); g.roundRect(i * w + 1.5, j * w + 1.5, w - 3, w - 3, 5); g.fillStyle = h ? '#d0d0d0' : css(c); g.fill(); }); A.strokeStyle = css(k ? 0xe4ecf4 : 0x5c7c94, .22); A.lineWidth = 2; for (let q = 0; q < 2; q++) { const x = i * w + r() * w, y = j * w + r() * w; line(x, y, x + 12 + r() * 14, y - 10 + r() * 20)(A); A.stroke(); } }
      A.fillStyle = css(0x101a30, .28); A.fillRect(0, 0, 1000, 1000); spill(A, 240, 300, 330, 210, .3, 0xff4c8c, .5); spill(A, 760, 690, 360, 220, .3, 0x30d8d0, .46); spill(A, 720, 220, 240, 160, 0, 0xffb450, .34); for (const [q, W, c] of [[474, 17, 0xe0485c], [452, 5, 0xf4e8d4]]) both(A, H, (g, h) => { g.lineWidth = W; g.strokeStyle = h ? '#ccc' : css(c); circ(500, 500, q)(g); g.stroke(); }); edge(A, 0x0c1020, .42);
    },
    laundrette(A, H, r) { // small blue tiles, a warm light on them, and the tide mark from last week
      fill(A, H, 0x2c5470); const R = 23, dx = R * 1.732, dy = R * 1.5; for (let j = -1; j < 31; j++) for (let i = -1; i < 27; i++) { const x = i * dx + (j & 1 ? dx / 2 : 0), y = j * dy, d = Math.hypot(x - 500, y - 500), f = ((i * 2 + (j & 1)) % 6 + 6) % 6 === 0 && j % 4 === 0, c = f ? 0xf0b464 : mix(d % 190 < 34 ? 0x9cc8d8 : 0x487c9c, 0x2c5074, r() * .55); both(A, H, (g, h) => { g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * PI / 3 + PI / 6; g[k ? 'lineTo' : 'moveTo'](x + C(a) * (R - 1.8), y + S(a) * (R - 1.8)); } g.closePath(); g.fillStyle = h ? '#d8d8d8' : css(c); g.fill(); }); }
      spill(A, 420, 440, 470, 400, 0, 0xffc060, .3); spill(A, 770, 740, 270, 220, 0, 0x5cc8ff, .4); A.strokeStyle = css(0xd8f4ff, .24); for (let k = 0; k < 7; k++) { A.lineWidth = 2 + k % 3; const x = 200 + r() * 600, y = 200 + r() * 600; A.beginPath(); A.ellipse(x, y, 60 + r() * 90, 40 + r() * 60, r() * 3, 0, TAU); A.stroke(); } groove(A, H, circ(500, 500, 474), { stitch: 0xffe0a0, soft: 10, dash: [14, 7], sw: 6 }); edge(A, 0x0c1c34, .5);
    },
    arcade(A, H, r) { // the carpet they all have: planets, squiggles and lightning that only shows in the dark
      fill(A, H, 0x1c1238); for (let i = 0; i < 1500; i++) { A.fillStyle = css(r() < .5 ? 0x2c1c58 : 0x140c2c, .5); circ(r() * 1000, r() * 1000, 3 + r() * 7)(A); A.fill(); }
      const N = [0x9c3cc0, 0x2c90b8, 0xb89030, 0x3c9c64, 0xb0406c]; A.lineCap = A.lineJoin = 'round'; const seen = []; for (let i = 0; i < 90; i++) { const x = r() * 1000, y = r() * 1000; if (seen.some((q) => Math.hypot(q[0] - x, q[1] - y) < 82)) continue; seen.push([x, y]); const c = N[i % 5], a = r() * TAU, k = i % 5; A.save(); A.translate(x, y); A.rotate(a); A.strokeStyle = css(c, .8); A.fillStyle = css(c, .8); A.lineWidth = 6; A.beginPath(); if (k === 0) { circ(0, 0, 16)(A); A.fill(); A.beginPath(); A.ellipse(0, 0, 32, 9, 0, 0, TAU); A.stroke(); } else if (k === 1) { A.moveTo(-36, 0); for (let q = 1; q <= 6; q++) A.lineTo(-36 + q * 12, q & 1 ? 12 : -12); A.stroke(); } else if (k === 2) { star(A, 0, 0, 19, 5, .45, 0); A.fill(); } else if (k === 3) { A.moveTo(-22, 16); A.lineTo(0, -20); A.lineTo(22, 16); A.closePath(); A.stroke(); } else { A.moveTo(-30, 0); A.bezierCurveTo(-14, -30, 12, 30, 30, 0); A.stroke(); } A.restore(); }
      spill(A, 260, 700, 340, 260, 0, 0xb03cff, .34); spill(A, 740, 300, 340, 260, 0, 0x2c9cff, .36); groove(A, H, circ(500, 500, 474), { stitch: 0x7cf0ff, soft: 8, dash: [22, 8], sw: 6 }); edge(A, 0x08041a, .55);
    },
    bowling(A, H, r) { // the floor round the lanes: boards, oiled, with the light of a sign in them
      fill(A, H, 0x4c3440); for (let i = 0; i < 26; i++) { const y = i * 38.5; let x = -r() * 300; while (x < 1000) { const w = 220 + r() * 260, c = mix(0x7c5048, 0x54344c, r()); both(A, H, (g, h) => { g.fillStyle = h ? '#c4c4c4' : css(c); g.fillRect(x, y, w - 2.5, 36); }); for (let q = 0; q < 3; q++) { A.strokeStyle = css(0xd8987c, .13); A.lineWidth = 1.6; const Y = y + 7 + q * 11; A.beginPath(); A.moveTo(x, Y); A.bezierCurveTo(x + w * .3, Y + r() * 7 - 3, x + w * .7, Y + r() * 7 - 3, x + w, Y); A.stroke(); } x += w; } }
      spill(A, 300, 260, 380, 240, .2, 0x4c78ff, .5); spill(A, 720, 740, 380, 240, .2, 0xff5ca0, .42); groove(A, H, circ(500, 500, 474), { stitch: 0x8cc8ff, soft: 10, dash: [4, 12], sw: 7 }); edge(A, 0x0c0820, .5);
    },
  };
}
