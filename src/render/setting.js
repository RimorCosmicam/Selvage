// What stands round a stage and what lies far below it. Every place has its own fence, which rises while a fight holds the doll there,
// and most have a land under the mist: stitched fields, a folded sea, cloud, or a town with its windows lit.
import { RIMSIDE } from './minddecor.js';
import { TIDEBETWEEN, TIDEFENCE, TIDEGROW, TIDELAND, TIDEPOST, tideRope } from './tideplaces.js';
import * as THREE from 'three';
import { U, BACKDROP_GLSL, rng, clamp } from './shared.js';
import { Part, material, sph, cyl, tor, taper, lathe, box, ext, shape } from './build.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos;

// ---------------------------------------------------------------- the fence
export const GAP = 3.4; // from one post to the next
const FENCE = {
  ...TIDEFENCE,
  theatre: 'velvet', musicbox: 'velvet', piano: 'velvet', wardrobe: 'velvet', quilt: 'bobbin', eyelid: 'bobbin', attic: 'candle', papersea: 'pencil', letter: 'pencil', garden: 'stake', globe: 'snow', station: 'lantern',
  yard: 'stake', layby: 'stake', corn: 'stake', storm: 'stake', river: 'stake', snowwood: 'snow', market: 'lantern', roofs: 'lantern', street: 'lantern',
  staffroom: 'lantern', bus: 'buspole', diner: 'chrome', laundrette: 'prop', arcade: 'neon', bowling: 'pin',
  carpark: 'striped', underpass: 'neon', towerblock: 'lantern', lateshow: 'velvet', hospital: 'chrome', sorting: 'striped', roadworks: 'beacon', canal: 'mooring', mast: 'insulator', bakery: 'prop', powerstation: 'insulator', controlroom: 'chrome', firstlight: 'lantern',
  allotment: 'stake', scrapyard: 'lantern', harbour: 'velvet', roots: 'fern', glowing: 'fern', papersky: 'pencil', masks: 'velvet', kaleido: 'shard', beyond: 'shard', statics: 'shard', ember: 'lantern', mushroom: 'fern', breath: 'fern', eyes: 'fern', mirrors: 'shard', stairs: 'shard', matrix: 'shard', small: 'crayon', melt: 'candle',
};
const foot = (p, c, m = 'wood', r = .2) => p.add(lathe([[0, -.3], [r, -.3], [r * 1.08, .03], [r * .8, .1], [0, .1]], 14), { m, c });
const POST = { // each stands on the hem, about as tall as the doll's shoulder; +z looks out of the ring
  velvet(p, L) { foot(p, L.trim, 'brass', .24); p.add(lathe([[0, .1], [.1, .12], [.06, .26], [.075, .6], [.055, .95], [.11, 1.02], [.11, 1.1], [.05, 1.14], [0, 1.16]], 14), { m: 'brass', c: L.trim }); p.add(lathe([[0, 1.5], [.03, 1.4], [.1, 1.28], [.07, 1.17], [0, 1.14]], 12), { m: 'brass', c: L.trim }); },
  bobbin(p, L) { for (const y of [.06, .86]) p.add(lathe([[0, -.08], [.23, -.08], [.26, 0], [.23, .08], [0, .08]], 18), { m: 'wood', c: 0xc09468, p: [0, y, 0] }); p.add(cyl(.16, .16, .7, 14), { m: 'thread', c: L.side[0], p: [0, .46, 0] }); for (let i = 0; i < 6; i++) p.add(tor(.165, .035, 14, 5), { m: 'thread', c: i & 1 ? L.side[1] : L.side[0], p: [0, .18 + i * .112, 0], r: [PI / 2, 0, 0] }); p.add(lathe([[0, .94], [.07, .94], [.04, 1.04], [.09, 1.12], [0, 1.18]], 12), { m: 'wood', c: 0xa87c54 }); },
  pencil(p, L) { p.add(cyl(.12, .12, 1, 6), { m: 'wood', c: L.trim, p: [0, .3, 0], flat: true }); p.add(cyl(.045, .12, .24, 6), { m: 'wood', c: 0xe8c898, p: [0, .92, 0], flat: true }); p.add(cyl(.002, .045, .1, 6), { m: 'felt', c: 0x34304c, p: [0, 1.09, 0] }); p.add(tor(.125, .025, 6, 5), { m: 'brass', c: 0xd8b070, p: [0, .1, 0], r: [PI / 2, 0, 0] }); },
  stake(p, L) { p.add(taper([[0, -.3, 0], [.03, .4, .01], [-.01, 1.12, 0]], (t) => .15 - t * .035, 8, 8), { m: 'wood', c: 0xa87c58, c2: 0x64483c, w: .05 }); p.add(lathe([[0, 1.2], [.1, 1.12], [.12, 1.06], [0, 1.04]], 8), { m: 'wood', c: 0xd8b48c, flat: true }); for (const y of [.5, .9]) p.add(tor(.14, .028, 12, 5), { m: 'thread', c: L.stitch, p: [.01, y, 0], r: [PI / 2 - .15, 0, 0] }); for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3, l = .3 + (i % 3) * .1; p.add(taper([[C(a) * .13, 0, S(a) * .13], [C(a) * .2, l * .6, S(a) * .2], [C(a) * .32, l, S(a) * .32]], (t) => .04 * (1 - t) + .006, 4, 4), { c: L.grass, c2: L.side[0] }); } },
  lantern(p, L) { foot(p, 0x3c3444, 'steel', .19); p.add(cyl(.035, .05, .86, 8), { m: 'steel', c: 0x4a4254, p: [0, .5, 0] }); p.add(cyl(.17, .13, .05, 6), { m: 'steel', c: 0x3c3444, p: [0, .92, 0], flat: true }); p.add(cyl(.13, .1, .28, 6), { m: 'glow', c: 0xffd890, c2: 0xff9c40, p: [0, 1.08, 0], ao: 0 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; p.add(cyl(.012, .012, .3, 4), { m: 'steel', c: 0x3c3444, p: [S(a) * .13, 1.08, C(a) * .13] }); } p.add(lathe([[0, 1.46], [.05, 1.38], [.2, 1.24], [.19, 1.21], [0, 1.22]], 6), { m: 'steel', c: L.trim, flat: true }); },
  candle(p, L) { foot(p, 0xc49a58, 'brass', .25); p.add(taper([[0, 0, 0], [0, .5, 0], [.01, .82, 0]], () => .13, 6, 12), { m: 'wax', c: L.wax, c2: L.wax2 }); for (const [a, l] of [[.6, .3], [2.4, .46], [4.4, .22]]) p.add(taper([[C(a) * .11, .82, S(a) * .11], [C(a) * .145, .74, S(a) * .145], [C(a) * .14, .8 - l, S(a) * .14]], (t) => .035 + t * .014, 6, 6), { m: 'wax', c: L.wax }); p.add(lathe([[0, .84], [.05, .9], [.04, .99], [0, 1.14]], 9), { m: 'glow', c: 0xffe4a0, c2: 0xff9c40, ao: 0 }); },
  snow(p, L) { p.add(taper([[0, -.3, 0], [.02, .4, 0], [0, 1, 0]], (t) => .14 - t * .02, 8, 9), { m: 'wood', c: 0x7c5c54, c2: 0x4c3c48, w: .04 }); p.add(sph(.2, 14, 8, 0, TAU, 0, PI * .56), { m: 'felt', c: 0xffffff, c2: 0xd4dcf4, p: [0, .98, 0], s: [1, .72, 1], w: .05 }); p.add(sph(.34, 14, 7, 0, TAU, 0, PI / 2), { m: 'felt', c: 0xffffff, c2: 0xd4dcf4, p: [.05, -.03, 0], s: [1.2, .5, 1], w: .08 }); p.add(tor(.15, .035, 12, 5), { m: 'thread', c: L.stitch, p: [0, .74, 0], r: [PI / 2, 0, 0] }); },
  fern(p, L) { // a young frond, still rolled up, with a light asleep in the middle
    const curl = [[0, -.3, 0], [0, .3, 0]]; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU * 1.15, q = .26 * (1 - i / 17); curl.push([.26 - C(a) * q, .8 + S(a) * q, 0]); } p.add(taper(curl, (t) => .085 * (1 - t * .7), 42, 8), { m: 'wax', c: L.stem, c2: L.stem2 });
    p.add(sph(.062, 10, 8), { m: 'glow', c: L.stitch, p: [.27, .81, 0], ao: 0 }); for (const s of [1, -1]) { p.add(sph(.2, 10, 6), { m: 'cloth', c: L.stem, c2: L.stem2, p: [s * .2, .12, .02], r: [0, 0, s * .65], s: [1, .16, .46] }); p.add(sph(.13, 9, 6), { m: 'cloth', c: L.stem, c2: L.stem2, p: [s * .13, .42, 0], r: [0, 0, s * .7], s: [1, .18, .5] }); } },
  shard(p, L) { for (const [x, z, h, r, a, c] of [[0, 0, 1.25, .15, .04, L.side[1]], [.16, .05, .72, .1, -.24, L.trim], [-.15, .06, .56, .09, .28, L.side[0]]]) p.add(lathe([[0, h], [r, h * .74], [r * 1.1, .1], [0, -.2]], 5), { m: 'gloss', c, c2: L.side[0], p: [x, 0, z], r: [0, h * 3, a], flat: true }); p.add(cyl(.26, .3, .06, 5), { m: 'gloss', c: L.side[2], p: [0, .02, 0], flat: true }); },
  crayon(p, L, i) { const c = [0xb48ae0, 0xb0d468, 0xf0dc84][i % 3]; p.add(cyl(.13, .13, 1, 14), { m: 'paper', c, p: [0, .3, 0] }); for (const y of [.16, .66]) p.add(tor(.132, .018, 14, 5), { m: 'felt', c: 0x3c2c54, p: [0, y, 0], r: [PI / 2, 0, 0] }); p.add(lathe([[0, 1.08], [.05, 1.06], [.11, .82], [.11, .78], [0, .78]], 14), { m: 'wax', c }); },
  // ---- the city at night
  buspole(p, L) { foot(p, 0x8c94b0, 'steel', .2); p.add(cyl(.062, .062, 1.3, 12), { m: 'gloss', c: 0xffbc3c, p: [0, .7, 0] }); for (const y of [.2, 1.24]) p.add(cyl(.085, .085, .1, 14), { m: 'steel', c: 0xe4eaf8, p: [0, y, 0] }); p.add(box(.2, .26, .13, .04), { m: 'gloss', c: 0xe04444, p: [0, .8, .02] }); p.add(cyl(.05, .05, .03, 12), { m: 'glow', c: 0xffe08c, p: [0, .82, .1], r: [PI / 2, 0, 0], ao: 0 }); p.add(sph(.09, 12, 8), { m: 'steel', c: 0xe4eaf8, p: [0, 1.36, 0] }); },
  chrome(p, L) { foot(p, 0xe4ecf8, 'steel', .26); p.add(cyl(.055, .07, .8, 14), { m: 'steel', c: 0xf0f6ff, p: [0, .5, 0] }); p.add(tor(.13, .022, 16, 6), { m: 'steel', c: 0xf0f6ff, p: [0, .3, 0], r: [PI / 2, 0, 0] }); p.add(lathe([[0, .84], [.2, .86], [.27, .93], [.27, 1.02], [.2, 1.1], [0, 1.12]], 22), { m: 'gloss', c: 0xf0505c }); p.add(tor(.27, .03, 24, 6), { m: 'steel', c: 0xf0f6ff, p: [0, .95, 0], r: [PI / 2, 0, 0] }); },
  prop(p, L) { p.add(taper([[0, -.3, 0], [.02, .5, 0], [0, 1.26, 0]], () => .055, 8, 8), { m: 'wood', c: 0xf0d4a0 }); for (const s of [1, -1]) p.add(taper([[0, 1.18, 0], [s * .1, 1.36, 0], [s * .13, 1.5, 0]], () => .035, 5, 7), { m: 'wood', c: 0xf0d4a0 }); p.add(lathe([[0, -.02], [.24, -.02], [.28, .3], [.24, .3], [.2, .06], [0, .06]], 18), { m: 'gloss', c: 0x5cb4e8 }); p.add(sph(.2, 12, 7), { m: 'gloss', c: 0xf4fcff, p: [0, .28, 0], s: [1, .5, 1] }); },
  striped(p, L) { foot(p, 0x34385c, 'gloss', .24); for (let i = 0; i < 5; i++) p.add(cyl(.12, .12, .21, 18), { m: 'gloss', c: i & 1 ? 0x24284c : 0xffcc34, p: [0, .2 + i * .21, 0] }); p.add(sph(.14, 16, 10), { m: 'gloss', c: 0xffcc34, p: [0, 1.16, 0], s: [1, .7, 1] }); p.add(cyl(.13, .13, .05, 18), { m: 'glow', c: 0xfff0a0, p: [0, .94, 0], ao: 0 }); },
  beacon(p, L) { foot(p, 0x2c2838, 'gloss', .28); p.add(lathe([[0, 1], [.07, .99], [.24, .08], [0, .08]], 22), { m: 'gloss', c: 0xff7030 }); for (const [y, r] of [[.38, .175], [.7, .115]]) p.add(cyl(r - .012, r + .014, .13, 22), { m: 'gloss', c: 0xffffff, p: [0, y, 0] }); p.add(cyl(.12, .14, .1, 16), { m: 'gloss', c: 0x2c2838, p: [0, 1.04, 0] }); p.add(sph(.13, 16, 10), { m: 'glow', c: 0xffb43c, p: [0, 1.18, 0], s: [1, 1.2, 1], ao: 0 }); },
  mooring(p, L) { foot(p, 0x5c6c70, 'paper', .3); p.add(lathe([[0, .06], [.2, .06], [.16, .3], [.15, .7], [.24, .86], [.24, .98], [.12, 1.08], [0, 1.1]], 24), { m: 'gloss', c: 0x34444c }); for (let i = 0; i < 3; i++) p.add(tor(.19, .04, 22, 7), { m: 'thread', c: 0xe8c888, p: [0, .4 + i * .08, 0], r: [PI / 2 + (i - 1) * .1, 0, 0] }); p.add(cyl(.245, .245, .04, 22), { m: 'gloss', c: 0xffffff, p: [0, .92, 0] }); },
  insulator(p, L) { foot(p, 0x3c4884, 'steel', .24); p.add(cyl(.05, .05, 1.1, 10), { m: 'steel', c: 0xe4eaf8, p: [0, .6, 0] }); for (let i = 0; i < 4; i++) p.add(lathe([[0, .1], [.1, .1], [.2 - i * .015, .02], [.2 - i * .015, 0], [0, 0]], 22), { m: 'gloss', c: 0xf08c4c, p: [0, .34 + i * .19, 0] }); p.add(sph(.1, 14, 10), { m: 'glow', c: 0xb0e4ff, p: [0, 1.22, 0], ao: 0 }); },
  neon(p, L) { foot(p, 0x2c2050, 'gloss', .24); p.add(box(.2, .9, .2, .05), { m: 'gloss', c: 0x2c2050, p: [0, .5, 0] }); for (const s of [1, -1]) p.add(box(.03, .8, .03, .01, 1), { m: 'glow', c: s > 0 ? 0xff5cb8 : 0x5ce8ff, p: [s * .09, .52, .11], ao: 0 }); p.add(tor(.17, .035, 22, 7), { m: 'glow', c: 0x5ce8ff, p: [0, 1.16, 0], ao: 0 }); p.add(sph(.08, 12, 9), { m: 'glow', c: 0xffe05c, p: [0, 1.16, 0], ao: 0 }); },
  pin(p, L) { foot(p, 0xffc864, 'brass', .24); p.add(lathe([[0, .08], [.13, .08], [.17, .18], [.21, .38], [.19, .54], [.105, .8], [.09, .88], [.125, 1], [.125, 1.1], [.08, 1.2], [0, 1.23]], 22), { m: 'gloss', c: 0xfffaf0, c2: 0xd8cce0 }); for (const y of [.8, .87]) p.add(tor(.105, .024, 20, 6), { m: 'gloss', c: 0xf04c5c, p: [0, y, 0], r: [PI / 2, 0, 0] }); },
};
const sag = (t) => 4 * t * (1 - t);
const line = (y, d, n = 12) => Array.from({ length: n + 1 }, (_, i) => [(i / n - .5) * GAP, y - sag(i / n) * d, 0]);
const ROPE = { // hangs between two posts, along x
  velvet(p, L) { p.add(taper(line(1, .34, 16), (t) => .05 + .028 * sag(t), 20, 8), { m: 'cloth', c: L.side[0], c2: L.side[2] }); for (const s of [1, -1]) p.add(sph(.075, 9, 7), { m: 'brass', c: L.trim, p: [s * (GAP / 2 - .12), .93, 0] }); },
  thread(p, L) { p.add(taper(line(.86, .2), () => .026, 14, 5), { m: 'thread', c: L.stitch, ao: 0 }); p.add(taper(line(.42, .14), () => .026, 14, 5), { m: 'thread', c: L.stitch, ao: 0 }); },
  flags(p, L) { p.add(taper(line(.98, .24), () => .022, 14, 5), { m: 'thread', c: L.stitch, ao: 0 }); for (let i = 0; i < 5; i++) { const t = (i + 1) / 6, x = (t - .5) * GAP; p.add(ext(shape([[-.17, 0], [.17, 0], [0, -.32]]), .014, .006), { m: 'paper', c: [L.trim, L.ribbon[0], L.stitch, L.ribbon[1], L.side[0]][i], p: [x, .97 - sag(t) * .24, 0], r: [.1 * (i & 1 ? 1 : -1), 0, (t - .5) * -.5] }); } },
  bulbs(p, L) { p.add(taper(line(1.02, .3), () => .02, 14, 5), { m: 'thread', c: 0x3c3444, ao: 0 }); for (let i = 0; i < 5; i++) { const t = (i + 1) / 6, y = 1 - sag(t) * .3; p.add(cyl(.022, .022, .06, 6), { m: 'steel', c: 0x3c3444, p: [(t - .5) * GAP, y - .03, 0] }); p.add(sph(.055, 9, 7), { m: 'glow', c: [0xffe0a0, 0xffc070, 0xfff0c8][i % 3], p: [(t - .5) * GAP, y - .1, 0], s: [1, 1.25, 1], ao: 0 }); } },
  rail(p) { for (const [y, a] of [[.78, .02], [.36, -.025]]) p.add(taper([[-GAP / 2 - .1, y, .02], [0, y + .03, -.02], [GAP / 2 + .1, y, .02]], () => .062, 8, 7), { m: 'wood', c: 0x9c7454, c2: 0x6c4c40, r: [0, 0, a], w: .04 }); },
  vine(p, L) { p.add(taper(line(.6, .3), () => .034, 16, 6), { m: 'wax', c: L.stem, c2: L.stem2 }); for (let i = 0; i < 9; i++) { const t = (i + 1) / 10, y = .6 - sag(t) * .3; p.add(sph(.12, 8, 5), { m: 'cloth', c: i % 3 ? L.stem : L.trim, c2: L.stem2, p: [(t - .5) * GAP, y + .04, (i & 1 ? 1 : -1) * .06], r: [.4 * (i & 1 ? 1 : -1), i, .5], s: [1, .18, .5] }); } p.add(sph(.045, 8, 6), { m: 'glow', c: L.stitch, p: [0, .24, 0], ao: 0 }); },
  bar(p, L) { for (const [y, r] of [[1.02, .045], [.56, .034]]) p.add(taper([[-GAP / 2 - .1, y, 0], [GAP / 2 + .1, y, 0]], () => r, 3, 9), { m: 'steel', c: 0xe4eaf8 }); for (let i = 0; i < 3; i++) { const x = (i - 1) * .9; p.add(box(.09, .26, .03, .01), { m: 'cloth', c: L.trim, p: [x, .88, 0] }); p.add(tor(.12, .026, 16, 6), { m: 'gloss', c: 0xfff4e4, p: [x, .64, 0] }); } },
  neontube(p, L) { p.add(taper(line(.94, .06), () => .035, 12, 7), { m: 'glow', c: L.side[1], ao: 0 }); p.add(taper(line(.5, .04), () => .028, 12, 7), { m: 'glow', c: L.trim, ao: 0 }); },
  washing(p, L) { // what is hanging out to dry
    p.add(taper(line(1.4, .2), () => .02, 14, 5), { m: 'thread', c: 0xf4f0e8, ao: 0 }); const y = (x) => 1.4 - sag(x / GAP + .5) * .2, peg = (x) => p.add(box(.045, .13, .06, .012), { m: 'wood', c: 0xf0b860, p: [x, y(x) - .01, 0] });
    p.add(ext(shape([[-.16, 0], [.16, 0], [.4, -.16], [.3, -.32], [.2, -.24], [.2, -.66], [-.2, -.66], [-.2, -.24], [-.3, -.32], [-.4, -.16]]), .03, .012, 2), { m: 'cloth', c: 0xff8c94, p: [-.86, y(-.86), 0], r: [.06, 0, .03] }); peg(-1); peg(-.72);
    for (const [x, c] of [[-.12, 0xffd86c], [.2, 0xffd86c]]) { p.add(ext(shape([[-.07, 0], [.07, 0], [.07, -.3], [.24, -.4], [.2, -.5], [-.07, -.44]]), .03, .015, 2), { m: 'cloth', c, p: [x, y(x), 0], r: [-.05, 0, x * .2] }); peg(x); } p.add(box(.62, .52, .03, .01), { m: 'cloth', c: 0x8ce8d0, p: [.92, y(.92) - .28, 0], r: [.05, 0, -.03] }); p.add(box(.63, .07, .035, .01), { m: 'cloth', c: 0xffffff, p: [.92, y(.92) - .42, 0], r: [.05, 0, -.03] }); peg(.66); peg(1.18); },
  light(p, L) { p.add(taper(line(.92, .1), () => .018, 12, 5), { m: 'glow', c: L.stitch, ao: 0 }); p.add(taper(line(.46, .06), () => .014, 12, 5), { m: 'glow', c: L.trim, ao: 0 }); },
  chain(p, L) { for (let i = 0; i < 13; i++) { const t = (i + .5) / 13, y = .84 - sag(t) * .28; p.add(tor(.12, .022, 12, 5), { m: 'paper', c: [L.trim, L.ribbon[1], L.stitch, L.side[0]][i % 4], p: [(t - .5) * GAP, y, 0], r: [i & 1 ? PI / 2 : 0, 0, 0], s: [1.35, 1, 1] }); } },
};
Object.assign(POST, TIDEPOST); Object.assign(ROPE, tideRope({ line, sag, GAP }));
const BETWEEN = { ...TIDEBETWEEN, buspole: 'bar', chrome: 'velvet', prop: 'washing', neon: 'neontube', striped: 'chain', beacon: 'bulbs', mooring: 'chain', insulator: 'light', pin: 'neontube', velvet: 'velvet', bobbin: 'thread', pencil: 'flags', stake: 'rail', lantern: 'bulbs', candle: 'thread', snow: 'thread', fern: 'vine', shard: 'light', crayon: 'chain' };
const GRASS = { corn: 0xc8a048, layby: 0x8cac54, storm: 0x5c9460, river: 0x88b450, yard: 0x84b858, garden: 0x90a468, allotment: 0x84b454 };

/** The posts and ropes of one place. max: how many posts there is room for. */
export function createFence(dream, pal, max = 48) {
  const style = FENCE[dream] || 'thread', group = new THREE.Group(), made = [];
  const L = { ...pal, grass: GRASS[dream] ?? 0x84b05c, wax: dream === 'melt' ? 0x8c50cc : 0xf4e6c8, wax2: dream === 'melt' ? 0x44c47c : 0xd8b890, stem: dream === 'breath' ? 0x74c894 : dream === 'eyes' ? 0x5ca89c : dream === 'glowing' ? 0x4c94b4 : dream === 'beyond' ? 0x7c98f0 : 0x7cc07c, stem2: 0x34546c };
  const some = (n, build) => { const p = new Part(); build(p); p.bake(); return p.meshes.map(({ kind, geo }) => { const m = new THREE.InstancedMesh(geo, material(kind), n); m.count = 0; m.castShadow = kind !== 'glow'; m.receiveShadow = kind !== 'glow'; m.frustumCulled = false; group.add(m); made.push(m); return m; }); };
  const kinds = style === 'crayon' ? 3 : 1, posts = Array.from({ length: kinds }, (_, i) => some(Math.ceil(max / kinds), (p) => (POST[style] || POST.stake)(p, L, i))), ropes = some(max, (p) => ROPE[dream === 'garden' ? 'flags' : BETWEEN[style] || 'thread'](p, L));
  return { group, posts, ropes, dispose() { for (const m of made) { m.geometry.dispose(); m.dispose(); } } };
}

// ---------------------------------------------------------------- the land below
// mode: 0 fields, 1 sea, 2 cloud, 3 town. a, b, c: its colours; grow: what stands on it.
const LAND = {
  ...TIDELAND,
  quilt: [0, 0xa8848c, 0x7c7ca4, 0xc0a488, 'pom'], papersea: [1, 0x3c7c90, 0x74aeb8, 0xe0ecdc, 'boat'], musicbox: [0, 0x8c5040, 0x64343c, 0xb87c48, ''], wardrobe: [2, 0x54588c, 0x7c80b4, 0xd8d8f4, ''], attic: [2, 0x4c3428, 0x7c5438, 0xc89860, ''],
  letter: [0, 0xcabc9c, 0xb0a490, 0x8c8ca4, ''], garden: [0, 0x7c9470, 0xa0a878, 0xb88c84, 'pom'], globe: [0, 0xc4d4ec, 0x98b0d8, 0xe8f0fa, 'fir'], piano: [1, 0x1c4c58, 0x3c8484, 0xbcecd4, 'boat'], station: [3, 0x3c4a50, 0x54606c, 0x7c7458, 'house'], eyelid: [2, 0x6c3c64, 0xa86c84, 0xf4c0a8, ''],
  yard: [0, 0x7ca858, 0xa0b864, 0xd4bc70, 'pom'], layby: [0, 0x6c7050, 0x94744c, 0x5c5468, 'pom'], corn: [0, 0xc08c3c, 0xa06c38, 0xd8b054, 'pom'], storm: [0, 0x345c48, 0x2c4854, 0x4c7050, 'fir'], river: [0, 0x4c8c64, 0x74a45c, 0x3c7c84, 'pom'], snowwood: [0, 0xa8b4dc, 0x8c98cc, 0xdce4f8, 'fir'],
  market: [3, 0x40243c, 0x582c44, 0x74384c, 'house'], roofs: [3, 0x30386c, 0x443c64, 0x5c4c70, 'house'], street: [3, 0x282c50, 0x34345c, 0x484060, 'house'],
  allotment: [0, 0x6c9c58, 0x8c7c54, 0xb4bc74, 'pom'], scrapyard: [3, 0x5c4450, 0x7c5450, 0x94685c, 'house'], harbour: [1, 0x24708c, 0x5cacb8, 0xe4f4ec, 'boat'], roots: [0, 0x2c5c4c, 0x44386c, 0x34745c, 'fir'], glowing: [1, 0x0c3454, 0x145c74, 0x5cd8cc, ''], papersky: [2, 0x7c7cc8, 0xacacec, 0xffffff, ''],
  staffroom: [3, 0x282440, 0x3c3050, 0x50384c, 'tower'], bus: [3, 0x14183c, 0x20285c, 0x34305c, 'tower'], diner: [3, 0x10283c, 0x1c3854, 0x44284c, 'tower'], laundrette: [3, 0x183454, 0x284c74, 0x3c5474, 'tower'], arcade: [3, 0x1c1040, 0x2c1858, 0x102c50, 'tower'], bowling: [3, 0x181c4c, 0x282c6c, 0x442850, 'tower'],
  carpark: [3, 0x20243c, 0x343854, 0x4c4c50, 'tower'], underpass: [3, 0x142c44, 0x243c5c, 0x4c2858, 'tower'], towerblock: [3, 0x18142c, 0x282040, 0x3c2c48, 'tower'], lateshow: [3, 0x280f28, 0x401838, 0x5c2844, 'tower'], hospital: [3, 0x143c44, 0x205458, 0x3c7470, 'tower'], sorting: [3, 0x301c30, 0x4c2c3c, 0x6c4044, 'tower'], roadworks: [3, 0x20182c, 0x382838, 0x5c3c38, 'tower'], canal: [1, 0x0c3440, 0x14585c, 0xd8c880, ''], mast: [3, 0x182054, 0x283470, 0x44488c, 'tower'], bakery: [3, 0x382030, 0x583040, 0x7c4840, 'tower'], powerstation: [3, 0x141c4c, 0x24306c, 0x4c4470, 'tower'], controlroom: [3, 0x0f2c34, 0x1c444c, 0x2c5c58, 'tower'], firstlight: [3, 0x483868, 0x6c5080, 0xb0748c, 'tower'],
  ember: [0, 0x2c4840, 0x34345c, 0x4c3c54, 'fir'], mushroom: [0, 0x2c6454, 0x46407c, 0x3c7c64, 'fir'], breath: [2, 0x54348c, 0x54989c, 0xe0a4e4, ''],
};
const DEEP = -17;
/** How high the land lies at a place; the shader does the same sums. */
const hill = (x, z, k) => (S(x * .072 + S(z * .051) * 1.4) + S(z * .083 - x * .031 + 2) * .8 + S((x + z) * .16) * .28) * k;
const HILL_GLSL = 'float hill(vec2 p){ return (sin(p.x*.072+sin(p.y*.051)*1.4)+sin(p.y*.083-p.x*.031+2.)*.8+sin((p.x+p.y)*.16)*.28)*uHigh; }';

const landMat = () => new THREE.ShaderMaterial({
  uniforms: { ...Object.fromEntries(['uRes', 'uTop', 'uMid', 'uBot', 'uGlow', 'uCam', 'uTime', 'uDark', 'uTrip', 'uSea', 'uFog'].map((k) => [k, U[k]])), uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uC: { value: new THREE.Color() }, uKey: { value: new THREE.Color() }, uMode: { value: 0 }, uHigh: { value: 2 } },
  vertexShader: `uniform float uTime,uMode,uHigh; varying vec3 w; varying vec3 vN; ${HILL_GLSL}
    float up(vec2 p){ float h=hill(p); if(uMode==1.) h+=sin(p.x*.42+uTime*.5+sin(p.y*.23)*2.)*.55+sin(p.y*.5-uTime*.37+p.x*.12)*.45; if(uMode==2.) h+=(sin(p.x*.31+uTime*.12)*sin(p.y*.27-uTime*.09)+sin(p.x*.17-p.y*.21+uTime*.07))*1.3; return h; }
    void main(){ vec4 q=modelMatrix*vec4(position,1.); q.y+=up(q.xz); float e=.6; vN=normalize(vec3(up(q.xz-vec2(e,0.))-up(q.xz+vec2(e,0.)),2.*e,up(q.xz-vec2(0.,e))-up(q.xz+vec2(0.,e)))); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }`,
  fragmentShader: `${BACKDROP_GLSL}
    uniform vec3 uA,uB,uC,uKey; uniform float uMode; uniform vec4 uFog; varying vec3 w; varying vec3 vN;
    vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
    float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i).x,h2(i+vec2(1.,0.)).x,f.x),mix(h2(i+vec2(0.,1.)).x,h2(i+vec2(1.,1.)).x,f.x),f.y); }
    void main(){
      vec3 n=normalize(vN), c; float lit=1.;
      vec2 p=w.xz;
      if(uMode==1.){ // folded paper, one flat face at a time
        vec3 f=normalize(cross(dFdy(w),dFdx(w))); if(f.y<0.) f=-f; n=f; float k=clamp((w.y+${(-DEEP).toFixed(1)})*.17+.5,0.,1.); c=mix(uA,uB,k); c=mix(c,uC,smoothstep(.78,1.,k)*.75);
      } else if(uMode==2.){ float k=vn(p*.12+uTime*.02)*.6+vn(p*.31-uTime*.03)*.4; c=mix(uA,uB,smoothstep(.2,.75,k)); c=mix(c,uC,smoothstep(.55,.95,k+n.x*.4)*.55);
      } else { // patches, each with its own weave, sewn together
        float size=uMode==3.?6.5:10.; vec2 q=(p+vec2(sin(p.y*.11)*1.6,sin(p.x*.13)*1.6))/size,i=floor(q),f=fract(q); float d1=9.,d2=9.; vec2 a=vec2(0.),b=vec2(0.),id=vec2(0.);
        for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(float(x),float(y)),o=g+.18+.64*h2(i+g)-f; float d=dot(o,o); if(d<d1){ d2=d1; b=a; d1=d; a=o; id=i+g; } else if(d<d2){ d2=d; b=o; } }
        vec2 h=h2(id+7.); vec2 across=normalize(b-a+1e-4); float edge=dot((a+b)*.5,across)*size, along=dot(vec2(-across.y,across.x),-(a+b)*.5)*size;
        c=h.x<.4?uA:h.x<.75?uB:uC; c*=.86+.28*h.y; float t=h.y*6.283; vec2 r=vec2(cos(t),sin(t)); float far=smoothstep(95.,40.,distance(w,uCam));
        c*=1.+far*(h.x<.6?.12:.05)*sin(dot(p,r)*(uMode==3.?0.:4.2)); // furrows
        c*=1.-.30*smoothstep(.7,.0,edge); float st=smoothstep(.08,.03,abs(edge-.34))*step(.45,fract(along*1.3)); c=mix(c,c*1.25+uKey*.12,st*far*.8);
        c*=.93+.14*vn(p*1.7);
      }
      lit=.52+.62*max(0.,dot(n,normalize(vec3(-.48,.80,.30)))); c*=mix(vec3(1.),uKey,.45)*lit;
      float fade=smoothstep(uFog.x+6.,uFog.y+4.,distance(w,uCam)); fade=1.-(1.-fade)*(uMode==2.?.60:.70);
      vec3 sky=backdrop(gl_FragCoord.xy/uRes); c*=mix(1.,.14,uDark); c=mix(c,sky,fade);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});

const GROW = {
  ...TIDEGROW,
  tower: (p, c) => { // a block of the city from above: some of the windows are still lit, and there is a sign on the roof
    p.add(box(2, 5.4, 1.8, .06), { m: 'gloss', c: c[1], c2: c[0], p: [0, 2.2, 0] }); p.add(box(2.1, .16, 1.9, .03), { m: 'gloss', c: c[2], p: [0, 4.95, 0] }); p.add(box(1.4, 3, 1.5, .05), { m: 'gloss', c: c[2], c2: c[0], p: [1.5, 1, .4] }); p.add(cyl(.3, .3, .5, 10), { m: 'steel', c: c[2], p: [-.5, 5.2, -.4] });
    for (let i = 0; i < 24; i++) { const x = i % 4, y = i / 4 | 0, h = S(i * 12.9 + 4) * 43.7; if (h - Math.floor(h) < .42) continue; p.add(box(.26, .4, .05, .01, 1), { m: 'gloss', c: 0x0c1030, c2: 0x1c2450, p: [-.68 + x * .45, .5 + y * .76, .9], ao: 0 }); p.add(box(.26, .4, .05, .01, 1), { m: 'glow', c: i % 7 === 3 ? 0x7cd0ff : 0xffc468, p: [-.68 + x * .45, .5 + y * .76, .92], ao: 0 }); } for (let i = 0; i < 6; i++) { p.add(box(.24, .3, .05, .01, 1), { m: 'gloss', c: 0x0c1030, c2: 0x1c2450, p: [1.2 + (i % 2) * .56, .4 + (i >> 1) * .72, 1.15], ao: 0 }); p.add(box(.24, .3, .05, .01, 1), { m: 'glow', c: i % 3 ? 0xffb050 : 0xff7ca0, p: [1.2 + (i % 2) * .56, .4 + (i >> 1) * .72, 1.17], ao: 0 }); } p.add(box(1.1, .1, .1, .02, 1), { m: 'glow', c: 0xff5c8c, p: [.2, 5.4, .7], ao: 0 }); p.add(box(.1, .5, .1, .02, 1), { m: 'glow', c: 0x5ce0ff, p: [.76, 5.6, .7], ao: 0 }); },
  pom: (p, c) => { p.add(cyl(.12, .16, 1, 6), { m: 'wood', c: 0x6c4c40, p: [0, .4, 0] }); p.add(sph(1, 12, 9), { c: c[0], c2: c[1], p: [0, 1.6, 0], s: [1, .92, 1], w: .14 }); p.add(sph(.62, 10, 8), { c: c[2], c2: c[0], p: [.75, 1.15, .3], w: .1 }); },
  fir: (p, c) => { p.add(cyl(.12, .16, .8, 6), { m: 'wood', c: 0x54404c, p: [0, .3, 0] }); for (let i = 0; i < 3; i++) p.add(lathe([[0, 1.5], [.35, .8], [1.05, 0], [.8, -.06], [0, .1]], 10), { c: c[2], c2: c[0], p: [0, .6 + i * .85, 0], s: 1 - i * .23, w: .08 }); },
  house: (p, c) => { p.add(box(1.5, 1.7, 1.3, .06), { c: c[1], c2: c[0], p: [0, .7, 0] }); p.add(ext(shape([[-1, 0], [1, 0], [0, .95]]), 1.5, .05), { c: c[2], c2: c[0], p: [0, 1.55, 0] }); for (const [x, y] of [[-.36, .95], [.36, .95], [.36, .35]]) p.add(box(.3, .36, .06, .02), { m: 'glow', c: 0xffcc78, p: [x, y, .67], ao: 0 }); p.add(box(.24, .7, .24, .03), { c: c[0], p: [.5, 2.1, -.2] }); },
  boat: (p) => { p.add(ext(shape([[-1.2, .55], [-.75, 0], [.75, 0], [1.2, .55]]), .7, .04), { m: 'paper', c: 0xf4ecd8, c2: 0xb8c8c4, p: [0, .2, 0] }); p.add(ext(shape([[-.7, 0], [.7, 0], [0, 1.2]]), .05, .02), { m: 'paper', c: 0xfffaf0, p: [0, .7, 0] }); },
};

/** The land for one layout, or null where there is only air. */
export function createLand(dream, pal, L, seed) {
  const own = LAND[dream]; if (!own) return null; const [mode, a, b, c, grow] = own, high = mode === 1 ? .7 : mode === 2 ? 1.5 : mode === 3 ? 1.1 : 2.1, group = new THREE.Group(), made = [], lights = [];
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of L.arenas) { x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); }
  const w = x1 - x0 + 190, d = z1 - z0 + 190, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, step = mode === 1 ? 3 : 2.4, geo = new THREE.PlaneGeometry(w, d, Math.min(130, w / step | 0), Math.min(150, d / step | 0)).rotateX(-PI / 2), m = landMat(), u = m.uniforms;
  u.uA.value.set(a); u.uB.value.set(b); u.uC.value.set(c); u.uKey.value.set(pal.key); u.uMode.value = mode; u.uHigh.value = high;
  const land = new THREE.Mesh(geo, m); land.position.set(cx, DEEP, cz); land.frustumCulled = false; land.renderOrder = -900; group.add(land); made.push(geo, m);
  if (GROW[grow]) {
    const p = new Part(), r = rng(`land-${seed}`), n = grow === 'boat' ? 26 : grow === 'house' ? 190 : 230, o = new THREE.Object3D(), at = []; GROW[grow](p, [a, b, c]); p.bake();
    for (let i = 0, gx = 0, gz = 0; i < n; i++) { if (i % 6 === 0) { gx = x0 - 45 + r() * (x1 - x0 + 90); gz = z0 - 50 + r() * (z1 - z0 + 80); } const x = gx + (r() - .5) * 13, z = gz + (r() - .5) * 13, s = (grow === 'house' ? 1.25 : 1.05) * (.75 + r() * .6); if (at.every((q) => Math.hypot(q[0] - x, q[1] - z) > 2.4)) at.push([x, z, s, grow === 'house' ? (r() - .5) * .9 : r() * TAU]); }
    for (const { kind, geo: g } of p.meshes) { const im = new THREE.InstancedMesh(g, material(kind), at.length); at.forEach(([x, z, s, ry], i) => { o.position.set(x, DEEP + hill(x, z, high) - .1, z); o.rotation.y = ry; o.scale.setScalar(s); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.computeBoundingSphere(); im.frustumCulled = false; group.add(im); made.push(g, im); if (grow === 'tower' && kind === 'glow') lights.push(im); }
  }
  let lit = 1;
  return { group, /** How much of the city still has its lights on, 0 to 1. They go out block by block. */ get lit() { return lit; }, set lit(v) { lit = v; for (const m of lights) { m.count = Math.round(m.instanceMatrix.count * clamp(v, 0, 1)); m.visible = m.count > 0; } }, dispose() { for (const q of made) q.dispose(); } };
}

// ---------------------------------------------------------------- the stage
const footlight = (p, pal) => { // a shell with a flame in it, open towards the players
  const fan = [[-.1, 0]]; for (let i = 0; i <= 28; i++) { const a = PI * (.96 - .92 * i / 28), q = .4 + .035 * Math.abs(S(i / 28 * PI * 7)); fan.push([C(a) * q, .04 + S(a) * q]); } fan.push([.1, 0]);
  p.add(ext(shape(fan), .03, .015), { m: 'brass', c: pal.trim, p: [0, .04, .06], r: [.3, 0, 0] }); for (let i = 0; i < 6; i++) { const a = PI * (.14 + .72 * i / 5); p.add(taper([[C(a) * .06, .08, .1], [C(a) * .37, .08 + S(a) * .35, .2]], (t) => .016 + .014 * t, 3, 5), { m: 'brass', c: pal.stitch }); }
  p.add(cyl(.2, .24, .1, 14), { m: 'wood', c: pal.side[2] ?? pal.side[0], p: [0, .03, -.05] }); p.add(sph(.1, 10, 8), { m: 'glow', c: 0xfff0c4, c2: 0xffb860, p: [0, .2, -.08], s: [1, 1.5, 1], ao: 0 });
};
const poolMat = (pal) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(0xffd9a0).lerp(new THREE.Color(pal.key), .4) }, uDark: U.uDark },
  vertexShader: 'attribute float k; varying vec2 v; varying float q; void main(){ v=uv; q=k; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform vec3 uC; uniform float uDark; varying vec2 v; varying float q; void main(){ float x=v.x*2.-1., s=.3+v.y*.42; float a=exp(-x*x/(s*s)*2.)*(1.-x*x)*pow(1.-v.y,2.)*smoothstep(0.,.08,v.y)*(.2+.3*uDark); gl_FragColor=vec4(uC,a*q);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });

/** Footlights along the front of every stage. lane(i, t) is true where a ribbon crosses the hem. */
export function createStaging(dream, L, pal, lane) {
  const group = new THREE.Group(), made = [], lamps = [], m4 = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1); let feet = [];
  L.arenas.forEach((a, i) => { const R = a.radius + .75, n = Math.round(R * 1.15); if (a.side) return; for (let k = 0; k < n; k++) { const t = PI * (.1 + .8 * (k + .5) / n); if (!lane(i, t)) lamps.push({ x: a.x + C(t) * (R - .05), z: a.z + S(t) * (R - .05), t }); } });
  const grow = (build, spots) => { if (!spots.length) return; const p = new Part(); build(p); p.bake(); for (const { kind, geo } of p.meshes) { const m = new THREE.InstancedMesh(geo, material(kind), spots.length); spots.forEach((o, k) => { q.setFromEuler(e.set(0, o.ry, 0)); m.setMatrixAt(k, m4.compose(v.set(o.x, o.y, o.z), q, sc.setScalar(o.s))); }); sc.setScalar(1); m.frustumCulled = false; m.castShadow = m.receiveShadow = kind !== 'glow'; group.add(m); made.push(geo, m); } };
  if (dream === 'mushroom') { const by = RIMSIDE.map(() => []); L.arenas.forEach((a, i) => { const n = 17; for (let k = 0; k < n; k++) { const t = (k + .3 * S(k * 5 + i * 3)) / n * TAU, near = S(t), R = a.radius + 1.45; if (lane(i, t) || lane(i, t + .07) || lane(i, t - .07)) continue; by[(k * 2 + i + (k % 5 === 0)) % 3].push({ x: a.x + C(t) * R, z: a.z + S(t) * R, y: -.28 - Math.max(0, near) * .5, ry: -t - PI / 2, s: (near > .3 ? .72 : 1.12) + .16 * S(k * 3.7 + i) }); } }); by.forEach((spots, j) => grow(RIMSIDE[j], spots)); }
  if (lamps.length) { const p = new Part(); footlight(p, pal); p.bake(); feet = p.meshes.map(({ kind, geo }) => { const m = new THREE.InstancedMesh(geo, material(kind), lamps.length); m.frustumCulled = false; m.castShadow = kind !== 'glow'; group.add(m); made.push(geo, m); return m; }); }
  lamps.forEach((l, i) => { q.setFromEuler(e.set(0, PI / 2 - l.t, 0)); m4.compose(v.set(l.x, .06, l.z), q, sc); for (const m of feet) m.setMatrixAt(i, m4); });
  if (lamps.length) { // the light they throw across the boards
    const P = [], X = [], I = []; lamps.forEach((l, i) => { const c = -C(l.t), s = -S(l.t), b = i * 4; for (const [w, d, x, y] of [[-2.4, .2, 0, 0], [2.4, .2, 1, 0], [2.4, 5.4, 1, 1], [-2.4, 5.4, 0, 1]]) { P.push(l.x + c * d - s * w, .034, l.z + s * d + c * w); X.push(x, y); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(X, 2)); g.setIndex(I); const m = poolMat(pal), o = new THREE.Mesh(g, m); m.side = THREE.DoubleSide; o.renderOrder = 2; o.frustumCulled = false; group.add(o); made.push(g, m);
  }
  return { group, dispose() { for (const x of made) x.dispose(); } };
}
