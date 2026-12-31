// Keepsakes: small belongings of the two sisters that follow the doll and fight on their own.
// Everything is instanced; growth by level is extra pieces that are only drawn from that level on.
import * as THREE from 'three';
import { U, THREAD, clamp, damp, smooth } from './shared.js';
import { Part, material, sph, cyl, tor, taper, lathe, box, ext, shape, fold, tube } from './build.js';

import * as OWN from './belongings.js';

const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, CAP = 60;
const BRASS = 0xf0c070, STEEL = 0xeef0f2, PAPER = 0xfaf2e0, INK = 0x6c8fb4, WAX = 0xf6e6c4, BLUE = 0x7f9fc0;
const v3 = () => new THREE.Vector3(), A = new THREE.Matrix4(), B = new THREE.Matrix4(), O = new THREE.Matrix4(), P = v3(), S = v3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), WHITE = new THREE.Color(1, 1, 1);
const mat = (m, x, y, z, rx, ry, rz, s = 1, sy = s, sz = s) => m.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), S.set(s, sy, sz));

// ---------------------------------------------------------------- models (all face +z)
const MAKE = {
  // embroidery scissors, flat so both blades read from above
  bladeA: (p) => blade(p, 1), bladeB: (p) => blade(p, -1),
  screw(p) { p.button(.085, { m: 'brass', c: BRASS, p: [0, .035, 0], seg: 14, thread: null }); },
  bow(p) { for (const s of [1, -1]) { p.add(sph(.13, 10, 8), { m: 'cloth', c: BLUE, c2: 0x5c7ea6, p: [s * .13, .09, -.16], s: [1.1, .5, .72], r: [0, s * .4, 0] }); p.add(taper([[0, .08, -.16], [s * .1, .06, -.36], [s * .2, .02, -.58]], (t) => .045 * (1 - t * .3), 6, 6), { m: 'cloth', c: BLUE }); } p.add(sph(.065, 8, 6), { m: 'cloth', c: 0x94b2d0, p: [0, .1, -.16] }); },
  // a wind-up tin bird with painted feathers
  bird(p) {
    p.add(sph(.3, 18, 13), { m: 'steel', c: 0x6fb0a6, c2: 0xf0dfb8, s: [.86, .84, 1.22] }); p.add(sph(.2, 16, 12), { m: 'steel', c: 0x7cbcb0, c2: 0x5e9c96, p: [0, .2, .3] });
    p.add(tor(.292, .014, 24, 5), { m: 'brass', c: BRASS, r: [0, PI / 2, 0], s: [1.22, .86, 1] }); p.add(cyl(.004, .065, .22, 9), { m: 'brass', c: 0xffc860, p: [0, .17, .55], r: [PI / 2, 0, 0] });
    for (const s of [1, -1]) { p.add(sph(.052, 10, 8), { m: 'gloss', c: 0xfff4dc, p: [s * .15, .26, .39], s: [.6, 1, 1] }); p.add(sph(.034, 9, 7), { m: 'eye', c: 0x241c26, p: [s * .175, .262, .41] }); p.add(sph(.045, 8, 6), { m: 'gloss', c: 0xe89a78, p: [s * .15, .17, .4], s: [.5, .7, 1] }); }
    for (let i = -1; i <= 1; i++) p.add(ext(shape([[-.05, 0], [.05, 0], [.085, .34], [0, .42], [-.085, .34]]), .02, .008), { m: 'steel', c: i ? 0x5e9c96 : 0xf0c987, p: [i * .06, .06, -.3], q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI / 2 + .28, 0, i * .34)) });
  },
  wingL: (p) => wing(p, 1), wingR: (p) => wing(p, -1),
  key(p) { p.add(cyl(.022, .022, .2, 8), { m: 'brass', c: BRASS, p: [0, .08, 0] }); for (const s of [1, -1]) p.add(tor(.075, .024, 14, 6), { m: 'brass', c: BRASS, p: [s * .085, .23, 0] }); },
  crest(p) { for (let i = 0; i < 3; i++) p.add(taper([[0, .36, .3 - i * .06], [0, .5 + i * .02, .24 - i * .1], [0, .56, .12 - i * .13]], (t) => .032 * (1 - t) + .012, 5, 6), { m: 'brass', c: [0xffd27a, 0xf6b858, 0xe89c4c][i] }); p.add(tor(.17, .028, 18, 6), { m: 'brass', c: 0xffd27a, p: [0, .1, .24], r: [.5, 0, 0] }); },
  spool(p) { p.add(cyl(.09, .09, .2, 12), { m: 'thread', c: THREAD, p: [0, -.24, -.02], r: [0, 0, PI / 2] }); for (const s of [1, -1]) p.add(cyl(.12, .12, .03, 12), { m: 'wood', c: 0xc89060, p: [s * .115, -.24, -.02], r: [0, 0, PI / 2] }); },
  // a boat folded from a letter
  boat(p) {
    p.add(fold([[0, .36, .66], [0, .36, -.66], [.29, .27, 0], [-.29, .27, 0], [0, 0, .32], [0, 0, -.32]], [[0, 2, 4], [4, 2, 5], [5, 2, 1], [0, 4, 3], [4, 5, 3], [5, 1, 3]]), { m: 'paper', c: PAPER, c2: 0xd8ccb8, ao: .1 });
    p.add(fold([[0, .84, 0], [.1, .2, .44], [.1, .2, -.44], [-.1, .2, .44], [-.1, .2, -.44]], [[0, 1, 2], [0, 4, 3], [0, 3, 1], [0, 2, 4]]), { m: 'paper', c: 0xfffaf0, c2: 0xe6d8c2, ao: .05 });
    for (const s of [1, -1]) { p.add(tube([[0, .365, .66], [s * .295, .275, 0], [0, .365, -.66]], .016, 10, 5), { m: 'thread', c: INK, ao: 0 }); for (let i = 0; i < 3; i++) p.add(box(.012, .014, .3 - i * .08, .005, 1), { m: 'felt', c: INK, p: [s * (.084 - i * .018), .34 + i * .11, 0], r: [0, 0, s * .15], ao: 0 }); }
  },
  lamp(p) { p.add(cyl(.014, .014, .34, 6), { m: 'wood', c: 0x8c6044, p: [0, .5, .52], r: [.2, 0, 0] }); p.add(sph(.075, 10, 8), { m: 'glow', c: 0xffd078, p: [0, .7, .56], ao: 0 }); p.add(cyl(.03, .07, .05, 8), { m: 'brass', c: BRASS, p: [0, .78, .56] }); },
  pennant(p) { p.add(cyl(.012, .012, .34, 5), { m: 'wood', c: 0x8c6044, p: [0, .95, 0] }); p.add(fold([[0, 1.12, 0], [0, .94, 0], [0, 1.02, -.36]], [[0, 1, 2]]), { m: 'paper', c: THREAD, ao: 0 }); p.stitch([[0, .39, .7], [.32, .3, 0], [0, .39, -.7], [-.32, .3, 0]], 16, { c: THREAD, closed: true, len: .07, w: .02 }); },
  // small flames standing in their own drip of wax
  drip(p) { p.add(sph(.2, 12, 7), { m: 'wax', c: WAX, c2: 0xe2c698, s: [1, .32, .9], p: [0, .03, 0] }); p.add(sph(.09, 8, 6), { m: 'wax', c: WAX, s: [1, .35, 1], p: [.2, .02, .09] }); p.add(cyl(.012, .012, .1, 5), { m: 'felt', c: 0x4a3834, p: [0, .1, 0] }); },
  flame(p) { flame(p, 1); },
  flamelets(p) { for (const [x, z, s] of [[.26, .08, .56], [-.22, .15, .5], [.02, -.26, .52]]) { flame(p, s, x, z); p.add(sph(.1, 8, 5), { m: 'wax', c: WAX, s: [1, .3, 1], p: [x, .02, z] }); } },
  pins(p) { quill(p, 6, 0); }, morePins(p) { quill(p, 6, .52); },
  // the ones that wait at the doll's shoulder
  bell(p) {
    p.add(lathe([[0, .3], [.09, .3], [.15, .24], [.18, .1], [.21, -.05], [.3, -.17], [.31, -.2], [.27, -.2], [.18, -.06], [.12, .16], [0, .2]], 26), { m: 'brass', c: 0xf6c870, c2: 0xd89c50 });
    p.add(taper([[0, .28, 0], [0, .44, 0], [0, .62, 0], [0, .7, 0]], (t) => .035 + .035 * sin(t * PI), 10, 10), { m: 'wood', c: 0x8a5644 }); p.add(sph(.045, 10, 8), { m: 'brass', c: BRASS, p: [0, .71, 0] });
  },
  clapper(p) { p.add(cyl(.012, .012, .34, 5), { m: 'steel', c: 0xb8a890, p: [0, -.08, 0] }); p.add(sph(.06, 10, 8), { m: 'brass', c: 0xc88c48, p: [0, -.26, 0] }); },
  bellBand(p) { p.add(tor(.2, .018, 26, 6), { m: 'gloss', c: BLUE, p: [0, .03, 0], r: [PI / 2, 0, 0] }); p.add(tor(.262, .018, 26, 6), { m: 'gloss', c: 0xfff0d0, p: [0, -.11, 0], r: [PI / 2, 0, 0] }); },
  bellBow(p) { for (const s of [1, -1]) { p.add(sph(.1, 9, 7), { m: 'cloth', c: THREAD, p: [s * .11, .33, .06], s: [1.1, .7, .5], r: [0, 0, s * .4] }); p.add(taper([[0, .33, .08], [s * .08, .2, .2], [s * .13, .06, .24]], () => .028, 5, 5), { m: 'cloth', c: 0xf09a34 }); } },
  tin(p) {
    p.add(cyl(.3, .29, .24, 24), { m: 'steel', c: BLUE, c2: 0x5f7fa4 }); for (const y of [-.11, .11]) p.add(tor(.3, .014, 26, 5), { m: 'brass', c: BRASS, p: [0, y, 0], r: [PI / 2, 0, 0] }); p.add(cyl(.27, .27, .02, 18), { m: 'felt', c: 0xb0664e, p: [0, .115, 0] });
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .06 + i * .022; p.add(cyl(.01, .01, .16, 4), { m: 'steel', c: STEEL, p: [cos(a) * r, .17, sin(a) * r] }); p.add(sph(.032, 7, 6), { m: 'gloss', c: [0xfff0d0, 0xffc05a, 0x9fd0c8][i % 3], p: [cos(a) * r, .26, sin(a) * r] }); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; p.add(sph(.04, 8, 6), { m: 'gloss', c: 0xfff0d0, p: [cos(a) * .296, 0, sin(a) * .296] }); }
  },
  lid(p) { p.add(cyl(.31, .315, .07, 24), { m: 'steel', c: 0x8cacc8, p: [0, 0, .3] }); p.button(.1, { m: 'brass', c: BRASS, p: [0, .035, .3], seg: 14 }); },
  stub(p) {
    p.add(lathe([[0, -.22], [.26, -.22], [.34, -.13], [.31, -.13], [.22, -.18], [0, -.18]], 22), { m: 'brass', c: BRASS }); p.add(tor(.09, .024, 14, 6), { m: 'brass', c: BRASS, p: [-.36, -.14, 0] }); p.add(cyl(.15, .165, .34, 18), { m: 'wax', c: 0xfff2d4, c2: 0xe8cc9c, p: [0, -.02, 0], w: .02 });
    for (const [a, l] of [[.4, .2], [2.2, .13], [4, .24], [5.3, .1]]) p.add(taper([[cos(a) * .13, .16, sin(a) * .13], [cos(a) * .165, .1, sin(a) * .165], [cos(a) * .17, .15 - l, sin(a) * .17]], (t) => .03 + t * .014, 6, 6), { m: 'wax', c: 0xfff6e0 });
    for (const s of [1, -1]) p.add(tor(.028, .008, 8, 4, PI), { m: 'felt', c: 0x4a3440, p: [s * .06, .03, .155], r: [0, s * .3, PI], ao: 0 }); p.add(tor(.022, .007, 8, 4, PI), { m: 'felt', c: 0x9a5a50, p: [0, -.035, .162], r: [0, 0, PI], ao: 0 });
  },
};
const more = {
  // a spool that rolls along its heading
  reel(p) { p.add(cyl(.3, .3, .5, 22), { m: 'thread', c: THREAD, c2: 0xe08a2c, r: [0, 0, PI / 2] }); for (const s of [1, -1]) { p.add(cyl(.44, .44, .1, 24), { m: 'wood', c: 0xd8a46c, p: [s * .3, 0, 0], r: [0, 0, PI / 2] }); p.add(tor(.3, .02, 22, 5), { m: 'brass', c: BRASS, p: [s * .355, 0, 0], r: [0, PI / 2, 0] }); p.add(cyl(.1, .1, .02, 12), { m: 'felt', c: 0x4a3034, p: [s * .355, 0, 0], r: [0, 0, PI / 2] }); } for (let i = 0; i < 5; i++) p.add(tor(.302, .016, 22, 5), { m: 'thread', c: i & 1 ? 0xffc870 : 0xe08a2c, p: [-.2 + i * .1, 0, 0], r: [0, PI / 2, 0] }); },
  stick(p) { p.add(cyl(.035, .045, 1.5, 8), { m: 'wood', c: 0xd8a46c, p: [0, .72, 0] }); p.add(sph(.2, 12, 8, 0, TAU, 0, PI / 2), { m: 'wax', c: WAX }); p.add(sph(.075, 10, 8), { m: 'brass', c: BRASS, p: [0, 1.4, .14] }); },
  vanes(p) { for (let i = 0; i < 4; i++) { const a = i * PI / 2, r = (x, y, z) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a), z]; p.add(fold([r(0, 0, .02), r(.66, 0, .02), r(.62, .56, .02), r(.2, .3, .2)], [[0, 1, 3], [1, 2, 3], [0, 3, 2]]), { m: 'paper', c: [PAPER, 0xffc870, 0x9fc8cc, 0xf0b088][i], ao: .05 }); } },
  mouse(p) { p.add(sph(.24, 16, 12), { m: 'steel', c: 0xd8ccc0, c2: 0xa89a94, p: [0, .2, 0], s: [.85, .78, 1.35] }); p.add(sph(.05, 8, 6), { m: 'gloss', c: 0xe89a88, p: [0, .19, .34] }); for (const s of [1, -1]) { p.add(sph(.1, 10, 8), { m: 'felt', c: 0xf0b8a4, p: [s * .14, .37, .1], s: [1, 1, .35] }); p.add(sph(.03, 8, 6), { m: 'gloss', c: 0x201820, p: [s * .1, .26, .25] }); p.add(cyl(.09, .09, .05, 12), { m: 'brass', c: BRASS, p: [s * .2, .09, -.04], r: [0, 0, PI / 2] }); } p.add(taper([[0, .16, -.28], [.1, .1, -.5], [-.06, .12, -.75]], (t) => .03 * (1 - t) + .008, 8, 5), { m: 'thread', c: 0xf0a898 }); for (const s of [1, -1]) p.add(tor(.06, .02, 12, 5), { m: 'brass', c: BRASS, p: [s * .065, .5, -.08] }); p.add(cyl(.016, .016, .14, 6), { m: 'brass', c: BRASS, p: [0, .41, -.08] }); },
  dart(p) { p.add(fold([[0, .02, .62], [0, 0, -.42], [.36, .1, -.42], [-.36, .1, -.42], [0, -.16, -.34]], [[0, 2, 1], [0, 1, 3], [0, 1, 4], [0, 4, 1]]), { m: 'paper', c: 0xfffaf0, c2: 0xd8ccb8, ao: .1 }); for (const s of [1, -1]) p.add(box(.012, .012, .5, .004, 1), { m: 'felt', c: INK, p: [s * .1, .055, -.12], r: [.08, -s * .32, 0], ao: 0 }); },
  star(p) { p.add(ext(shape(Array.from({ length: 10 }, (_, i) => { const a = i * PI / 5, r = i & 1 ? .19 : .44; return [sin(a) * r, cos(a) * r]; })), .1, .05), { m: 'brass', c: 0xffe09a, c2: 0xf4b850 }); p.button(.11, { p: [0, 0, .09], r: [PI / 2, 0, 0], c: 0xfff4d8, seg: 12, thread: null }); },
  mothBody(p) { p.add(sph(.09, 10, 8), { m: 'felt', c: 0xc8ac8c, s: [.9, .9, 2] }); p.add(sph(.075, 9, 7), { m: 'felt', c: 0xf0e0c8, p: [0, .02, .18] }); for (const s of [1, -1]) p.add(taper([[s * .02, .06, .22], [s * .09, .12, .33], [s * .16, .1, .38]], () => .011, 6, 4), { m: 'thread', c: 0x8a6a54 }); },
  mothL(p) { mothWing(p, 1); }, mothR(p) { mothWing(p, -1); },
  seal(p) { p.add(lathe([[0, 0], [1, 0], [1.02, .06], [.95, .13], [.74, .14], [.7, .09], [0, .09]], 30), { m: 'wax', c: 0xe8923c, c2: 0xb8642c, w: .05 }); p.add(ext(shape(Array.from({ length: 12 }, (_, i) => { const a = i * PI / 6, r = i & 1 ? .2 : .5; return [sin(a) * r, cos(a) * r]; })), .03, .015), { m: 'wax', c: 0xffc070, p: [0, .1, 0], r: [-PI / 2, 0, 0] }); for (const [a, r] of [[.6, .2], [2.4, .26], [4.3, .22]]) p.add(sph(r, 10, 6), { m: 'wax', c: 0xe08834, p: [cos(a) * 1, .02, sin(a) * 1], s: [1, .3, 1] }); },
  waxDrop(p) { p.add(lathe([[0, -.2], [.16, -.1], [.18, .02], [.1, .2], [0, .42]], 14), { m: 'wax', c: 0xf0a044, c2: 0xd87a30 }); },
  cannon(p) { p.add(lathe([[0, -.4], [.16, -.38], [.2, -.24], [.16, .1], [.15, .42], [.19, .46], [.19, .54], [.12, .55], [.1, .3], [0, .3]], 20), { m: 'brass', c: 0xf0c070, c2: 0xc08c48, p: [0, .34, .05], r: [PI / 2 - .22, 0, 0] }); for (const s of [1, -1]) { p.add(tor(.2, .045, 18, 6), { m: 'wood', c: 0xb0503c, p: [s * .24, .2, 0], r: [0, PI / 2, 0] }); p.add(cyl(.05, .05, .07, 10), { m: 'brass', c: BRASS, p: [s * .25, .2, 0], r: [0, 0, PI / 2] }); for (let i = 0; i < 3; i++) p.add(box(.03, .36, .035, .01, 1), { m: 'wood', c: 0xb0503c, p: [s * .24, .2, 0], r: [i * PI / 3, 0, 0] }); } p.add(box(.2, .1, .6, .03), { m: 'wood', c: 0x5f7fa4, p: [0, .2, -.22], r: [.2, 0, 0] }); },
  // three that wait at the shoulder: a spider with a button for a back, a honey pot, and a stamp with a stick of wax
  spider(p) {
    p.add(sph(.2, 16, 12), { m: 'felt', c: 0x6a5a86, c2: 0x443a60, s: [1, .8, 1.1], p: [0, 0, -.1] }); p.add(sph(.12, 12, 10), { m: 'felt', c: 0x7c6a9a, p: [0, .01, .17] }); p.button(.17, { p: [0, .15, -.1], c: 0xb49cdc, seg: 16 });
    for (const s of [1, -1]) { p.add(sph(.035, 8, 6), { m: 'eye', c: 0x241c26, p: [s * .05, .05, .27] });
      for (let i = 0; i < 4; i++) { const a = (i - 1.5) * .5, x = s * cos(a), z = sin(a); p.add(taper([[x * .13, .02, z * .13], [x * .3, .17, z * .32], [x * .44, .02, z * .48], [x * .48, -.17, z * .54]], (t) => .024 - t * .011, 9, 5), { m: 'thread', c: 0x5a4a78 }); } }
  },
  honeyPot(p) {
    p.add(lathe([[0, -.28], [.2, -.28], [.32, -.14], [.33, .02], [.24, .16], [.22, .2], [.27, .25], [.27, .3], [.2, .3], [0, .27]], 24), { m: 'gloss', c: 0xe8a858, c2: 0xb87038 });
    p.add(sph(.2, 16, 8), { m: 'gloss', c: 0xffb428, s: [1, .3, 1], p: [0, .29, 0] });
    for (const [a, l] of [[.5, .24], [2.3, .15], [4.3, .2]]) p.add(taper([[sin(a) * .2, .32, cos(a) * .2], [sin(a) * .29, .28, cos(a) * .29], [sin(a) * .31, .26 - l, cos(a) * .31]], (t) => .034 + t * .02, 8, 7), { m: 'gloss', c: 0xffb428 });
    p.add(cyl(.018, .018, .46, 7), { m: 'wood', c: 0xc89060, p: [.1, .48, 0], r: [0, 0, -.35] }); p.add(sph(.05, 9, 7), { m: 'wood', c: 0xd8a46c, p: [.18, .7, 0] });
  },
  sealStick(p) {
    p.add(lathe([[0, .46], [.07, .44], [.1, .36], [.07, .24], [.05, .1], [.08, -.02], [.17, -.08], [.17, -.1], [0, -.1]], 18), { m: 'wood', c: 0x9a5c48, c2: 0x74402f }); p.add(cyl(.18, .18, .09, 20), { m: 'brass', c: BRASS, p: [0, -.14, 0] });
    p.add(sph(.2, 16, 8), { m: 'wax', c: 0xe8923c, c2: 0xb8642c, s: [1.1, .3, 1.1], p: [0, -.21, 0] }); p.add(cyl(.05, .05, .5, 10), { m: 'wax', c: 0xf0a044, p: [.27, .06, 0], r: [0, 0, -.22] }); p.add(sph(.055, 9, 7), { m: 'glow', c: 0xffc24e, p: [.325, .33, 0], s: [1, 1.5, 1], ao: 0 });
  },
  ball(p) { p.add(sph(.24, 16, 12), { m: 'steel', c: 0x6a7488, c2: 0x343a4c }); p.add(tor(.242, .018, 22, 5), { m: 'brass', c: BRASS, r: [.5, .3, 0] }); },
};
function mothWing(p, s) { p.add(ext(shape([[0, .05], [s * .38, .34], [s * .5, .12], [s * .3, -.02], [s * .34, -.26], [s * .1, -.24], [0, -.06]]), .012, .005), { m: 'paper', c: 0xffc868, r: [PI / 2, 0, 0] }); p.add(sph(.06, 8, 6), { m: 'glow', c: 0xffc050, p: [s * .3, .012, .14], s: [1, .25, 1], ao: 0 }); }
Object.assign(MAKE, more, OWN.MODELS);
function blade(p, s) {
  p.add(ext(shape([[-s * .03, -.06], [s * .07, 0], [s * .1, .3], [s * .07, .62], [-s * .015, .92], [-s * .025, .4]]), .03, .012), { m: 'steel', c: STEEL, r: [PI / 2, 0, 0], p: [0, s * .016, 0], ao: .05 });
  p.add(taper([[0, s * .016, 0], [-s * .09, s * .01, -.16], [-s * .13, 0, -.3]], (t) => .05 - t * .012, 7, 7), { m: 'brass', c: BRASS }); p.add(tor(.135, .036, 18, 7), { m: 'brass', c: BRASS, p: [-s * .17, 0, -.44], r: [PI / 2, 0, 0], s: [.92, 1.12, 1] });
}
function wing(p, s) { for (let i = 0; i < 3; i++) p.add(ext(shape([[0, .14 - i * .11], [s * (.52 - i * .08), .1 - i * .15], [s * (.6 - i * .09), .02 - i * .15], [s * (.46 - i * .08), -.06 - i * .13], [0, -.05 - i * .1]]), .018, .008), { m: 'steel', c: [0x8accc0, 0x6fb0a6, 0xf0c987][i], p: [0, -.012 * i, 0], r: [PI / 2, 0, 0] }); }
function flame(p, s, x = 0, z = 0) {
  p.add(lathe([[0, 0], [.1, .04], [.15, .15], [.12, .28], [.055, .42], [0, .56]].map(([r, y]) => [r * s, (.08 + y) * s]), 12), { m: 'glow', c: 0xffc24e, c2: 0xffa030, p: [x, 0, z], ao: 0 });
  p.add(sph(.075 * s, 8, 7), { m: 'glow', c: 0xfffbe0, p: [x, .2 * s, z + .1 * s], s: [1, 1.5, .8], ao: 0 });
}
function quill(p, n, off) { for (let i = 0; i < n; i++) { const a = i / n * TAU + off, d = new THREE.Vector3(cos(a) * .55, sin(a) * .55, off ? .25 : .75).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); p.add(cyl(.018, .006, .62, 5), { m: 'steel', c: 0xffffff, p: [d.x * .3, d.y * .3, d.z * .3], q }); p.add(sph(.062, 8, 6), { m: 'gloss', c: [0xfff0d0, 0xffb648, 0x9fd0c8][i % 3], p: [d.x * .64, d.y * .64, d.z * .64] }); } }

const SIZE = { scissors: CAP, bird: 12, boat: 32, flame: CAP, pins: 24, spool: 12, pinwheel: 8, web: 12, honey: 12, mouse: 16, dart: 32, star: 20, moth: 24, wax: 12, cannon: 4, ball: 24, };
const WAITS = { spool: ['reel', .55], spider: ['spider', .9], honey: ['honeyPot', .85], mice: ['mouse', .8], darts: ['dart', .75], stars: ['star', .7], seal: ['sealStick', .9], pinwheel: ['vanes', .5] };
const COUNT = { bladeA: CAP, bladeB: CAP, screw: CAP, bow: CAP, drip: CAP, flame: CAP + 1, flamelets: CAP, boat: 33, lamp: 33, pennant: 33, pins: 24, morePins: 24, bird: 12, wingL: 12, wingR: 12, key: 12, crest: 12, spool: 12, reel: 14, stick: 8, vanes: 10, mouse: 18, dart: 34, star: 22, mothBody: 24, mothL: 24, mothR: 24, seal: 12, waxDrop: 12, cannon: 4, ball: 24, };
const OF = { spool: 'spool', web: 'spider', honey: 'honey', mouse: 'mice', dart: 'darts', star: 'stars', wax: 'seal', pinwheel: 'pinwheel' };
Object.assign(SIZE, OWN.SIZE); Object.assign(WAITS, OWN.WAITS); Object.assign(COUNT, OWN.COUNT); Object.assign(OF, OWN.OF);
const TONES = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

export function createHelpers(scene) {
  const kits = {}, root = new THREE.Group(); root.name = 'helpers'; scene.add(root);
  for (const k in MAKE) { const p = new Part(k); MAKE[k](p); p.bake(); const n = COUNT[k] || 2; kits[k] = { n: 0, max: n, ms: p.meshes.map(({ kind, geo }) => { const m = new THREE.InstancedMesh(geo, material(kind), n); m.count = 0; m.frustumCulled = false; m.visible = false; m.castShadow = kind !== 'glow'; m.setColorAt(0, WHITE); root.add(m); return m; }) }; }
  const put = (k, m, c = WHITE) => { const q = kits[k]; if (!q || q.n >= q.max) return; for (const o of q.ms) { o.setMatrixAt(q.n, m); o.setColorAt(q.n, c); } q.n++; };

  // Floor marks sit under every telegraph (those draw at 6) and stay thin and warm.
  const decal = (n, frag, uniforms = {}) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uTime: U.uTime, ...uniforms }, vertexShader: 'varying vec2 v; varying float k; varying float ph; void main(){ v=position.xz; k=instanceMatrix[1].y; ph=instanceMatrix[3].x*1.7+instanceMatrix[3].z; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; varying float k; varying float ph; uniform float uTime; ${frag} ${TONES} }` }), n); m.count = 0; m.visible = false; m.frustumCulled = false; m.renderOrder = 4; root.add(m); return m; };
  const uSew = { value: 0 };
  const pool = decal(CAP, 'uniform float uSew; void main(){ float r=length(v); if(r>1.) discard; float a=pow(1.-r,1.6)*.42*(.9+.1*sin(uTime*7.+ph)); a+=smoothstep(.06,.0,abs(r-.9))*mix(.16,.62*step(.4,fract(atan(v.x,v.y)*1.9099+uTime*.1)),uSew); gl_FragColor=vec4(mix(vec3(1.,.62,.2),vec3(1.,.86,.5),1.-r),a*k);', { uSew });
  const sweep = decal(CAP, 'void main(){ float r=length(v), a=atan(v.x,v.y); if(a>0.||a<-1.05) discard; float b=smoothstep(.13,.0,abs(r-.87)); gl_FragColor=vec4(vec3(1.,.9,.68),b*pow(1.+a/1.05,2.)*.42*k);'); // the path a blade has just swept
  const wake = decal(32, 'void main(){ float y=(1.-v.y)*.5, w=abs(abs(v.x)-y*.7), a=smoothstep(.09,.02,w)*(1.-y)*.55*k; if(a<.01) discard; gl_FragColor=vec4(.96,.93,.84,a);');

  // new belongings: a web, a puddle of honey, the pull of a pinwheel, and a thin dashed ring where something is about to land
  const web = decal(12, 'void main(){ float r=length(v); if(r>1.) discard; float a=atan(v.x,v.y), s=fract(a*1.5915+.5)-.5; float spoke=smoothstep(.022,.008,abs(s)*r*.63), rr=r*(1.+.16*(1.-4.*s*s)-.16), ringy=smoothstep(.13,.05,abs(fract(rr*5.+.5)-.5))*step(.1,r); float l=max(spoke,ringy)*smoothstep(1.,.93,r); float dark=smoothstep(1.,.2,r)*.26; gl_FragColor=vec4(mix(vec3(.10,.10,.18),vec3(1.,.97,.88),l),max(l*.9,dark)*k);');
  const goo = decal(12, 'void main(){ float a=atan(v.x,v.y), e=.88+.06*sin(a*3.+ph)+.04*sin(a*5.-ph*2.); float r=length(v)/e; if(r>1.) discard; float rim=smoothstep(.86,.97,r); float shine=smoothstep(.10,.03,abs(length(v-vec2(-.12,-.2))-.42))*smoothstep(.1,-.5,v.y+v.x*.4); vec3 c=mix(vec3(1.,.46,.05),vec3(.55,.22,.03),rim); c=mix(c,vec3(1.2,1.,.6),shine*.7); gl_FragColor=vec4(c,smoothstep(1.,.95,r)*.72*k);');
  const gust = decal(8, 'void main(){ float r=length(v); if(r>1.) discard; float s=fract(atan(v.x,v.y)*.4775+r*1.3+uTime*.9); float l=smoothstep(.09,.02,abs(s-.5))*smoothstep(1.,.75,r)*smoothstep(.08,.3,r); gl_FragColor=vec4(1.,.95,.80,l*.5*k);');
  const aimed = decal(28, 'void main(){ float r=length(v); if(r>1.) discard; float l=smoothstep(.07,.03,abs(r-.92))*smoothstep(.2,.28,abs(fract(atan(v.x,v.y)*1.9099)-.5)); gl_FragColor=vec4(1.,.84,.46,(l*.7+.03)*k);');
  const seamMark = decal(8, 'void main(){ float w=abs(v.x), e=smoothstep(1.,.93,abs(v.y)), s=fract(v.y*9.); float mid=smoothstep(.09,.05,w); float teeth=step(abs(s-.5),.13)*step(w,.5); float edge=smoothstep(.09,.04,abs(w-.92)); gl_FragColor=vec4(1.,.66,.2,(max(max(mid,teeth),edge*.7)*.85+.12)*e*k);');
  const beam = decal(14, 'void main(){ float w=abs(v.x), u=v.y*.5+.5; if(w>1.) discard; float a=smoothstep(1.,.35,w)*smoothstep(0.,.05,u)*(1.-u*u*.6)*.7; float core=smoothstep(.3,.0,w)*(1.-u*.6); gl_FragColor=vec4(mix(vec3(1.,.74,.26),vec3(1.,.97,.8),core),min(1.,a+core*.3)*k);');
  // the same light, but out of a lamp: narrow where it starts
  const cone = decal(10, 'void main(){ float u=v.y*.5+.5, w=abs(v.x)/(.16+.84*u); if(w>1.) discard; float e=smoothstep(1.,.62,w)*smoothstep(1.,.72,length(vec2(v.x*.4,u))); float a=e*smoothstep(0.,.06,u)*(.86-.5*u); float core=smoothstep(.5,.0,w)*(1.-u*.8)*e; gl_FragColor=vec4(mix(vec3(1.,.78,.30),vec3(1.,.97,.8),core),min(1.,a*.8+core*.4)*k);');
  const frostMark = decal(36, 'void main(){ float a=atan(v.x,v.y)+ph*.3, r=length(v); if(r>1.) discard; float s=abs(fract(a*.95493+.5)-.5)*2., fern=smoothstep(.13,.03,s*r*1.05), side=smoothstep(.16,.05,abs(fract(r*5.-s*1.7)-.5))*step(s,.75)*smoothstep(1.,.8,r), rim=smoothstep(.10,.02,abs(r-.93)); float w=max(max(fern,side*.8),rim); gl_FragColor=vec4(mix(vec3(.38,.62,.95),vec3(1.),w),(w*.9+.42*smoothstep(1.,.5,r))*min(k,1.));');
  const sunMark = decal(6, 'void main(){ float r=length(v); if(r>1.) discard; float w=abs(v.x)<.05||abs(v.y)<.05?0.:1.; float a=smoothstep(1.,.72,r)*(.42+.08*sin(uTime*3.)); a=max(a,smoothstep(.06,.02,abs(r-.94))*.7); gl_FragColor=vec4(mix(vec3(1.,.62,.18),vec3(1.,.92,.55),1.-r),a*min(k,1.4)*mix(.75,1.,w));');
  const own = { sun: [sunMark, 0], seam: [seamMark, 0], beam: [beam, 0], cone: [cone, 0], frost: [frostMark, 0] }, tone = new THREE.Color();
  const layOwn = (name, x, z, r, a, ry = 0, len = r) => { if (name === 'ring') lay(3, x, z, r, a); else if (name === 'gust') lay(2, x, z, r, a); else { const q = own[name]; if (q[1] < q[0].instanceMatrix.count) q[0].setMatrixAt(q[1]++, mat(O, x, .06 + (q[1] % 9) * .0006, z, 0, ry, 0, r, a, len)); } };
  const flats = [[web, 0], [goo, 0], [gust, 0], [aimed, 0]], lay = (i, x, z, r, a, ry = 0) => { const q = flats[i]; if (q[1] < q[0].instanceMatrix.count) q[0].setMatrixAt(q[1]++, mat(O, x, .056 + (q[1] % 6) * .0007, z, 0, ry, 0, r, a, r)); };

  // sound and pin-burst rings
  const waves = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uN: { value: 2 }, uR: { value: 5 }, uSew: { value: 0 }, uPin: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float uT,uN,uR,uSew,uPin; void main(){ float r=length(v); if(r>1.) discard; float a=0., co=0., an=atan(v.x,v.y);
      for(float i=0.;i<4.;i++){ if(i>=uN) break; float t=clamp((uT-i*.13)/(1.-i*.13),0.,1.), e=(1.-pow(1.-t,2.4))*(.975-i*.03), w=(.07+.05*(1.-t))/uR*1.7; float l=smoothstep(w,w*.25,abs(r-e))*step(.001,t); if(uSew>.5&&i>.5) l*=smoothstep(.16,.24,abs(fract(an*(6.+i*3.)*.63662)-.5)); a=max(a,l*(1.-t*t)*(.78-i*.18)); co=max(co,l); }
      a+=smoothstep(.55,1.,r)*.10*(1.-uT)*step(r,1.-pow(1.-uT,2.4)); if(uPin>.5) a=max(a,smoothstep(.10,.03,abs(fract(an*2.5465)-.5)*r)*smoothstep(.15,.4,r)*step(r,.25+uT*.75)*(1.-uT)*.7); if(a<.006) discard;
      gl_FragColor=vec4(mix(vec3(.93,.50,.14),mix(vec3(1.,.74,.34),vec3(1.,.93,.72),smoothstep(.7,.0,uT)),smoothstep(.35,.85,co)),a); ${TONES} }` })); m.visible = false; m.renderOrder = 4; root.add(m); return { m, t: 1, d: 1, u: m.material.uniforms }; });
  let wi = 0; const wave = (x, z, r, d, n, sew, pin) => { const w = waves[wi = (wi + 1) % waves.length]; w.t = .06; w.d = d; w.m.visible = true; w.m.position.set(x, .062, z); w.m.scale.setScalar(r); w.u.uT.value = w.t; w.u.uN.value = n; w.u.uR.value = r; w.u.uSew.value = sew ? 1 : 0; w.u.uPin.value = pin ? 1 : 0; };

  const seen = new Map(), side = [0, 1].map(() => ({ id: '', x: null, z: 0, pop: 0, act: 0 })), tint = [WHITE, new THREE.Color(1.25, .84, .72), new THREE.Color(.86, .88, 1.3)];
  let stamp = 0, simTime = 0; const L = { scissors: 1, bird: 1, tin: 1, stub: 1, boats: 1, bell: 1 }, n = {};
  const levels = (state) => { for (const k in L) L[k] = 1; for (const k of state.keepsakes || []) L[k.id] = clamp(k.level || 1, 1, 5); return L; };
  const act = (id) => { for (const s of side) if (s.id === id) s.act = 1; };

  /** Sim positions are 60 Hz: carry each thing on along its last step so it glides on faster screens. */
  function track(h, alpha, step) {
    const y = h.y || 0; let t = seen.get(h.uid); if (!t) seen.set(h.uid, t = { x: h.x, y, z: h.z, vx: 0, vy: 0, vz: 0, age: 0, stamp: 0, fresh: true });
    else if (step > 0) { const k = Math.hypot(h.x - t.x, h.z - t.z) > 60 * step ? 0 : 1 / step; t.vx = (h.x - t.x) * k; t.vy = (y - t.y) * k; t.vz = (h.z - t.z) * k; t.x = h.x; t.y = y; t.z = h.z; }
    const f = alpha / 60; t.stamp = stamp; t.rx = t.x + t.vx * f; t.ry = t.y + t.vy * f; t.rz = t.z + t.vz * f; return t;
  }

  return {
    root,
    clear() { seen.clear(); for (const s of side) { s.id = ''; s.x = null; s.act = 0; } for (const w of waves) { w.t = 1; w.m.visible = false; } for (const k in kits) for (const m of kits[k].ms) { m.count = 0; m.visible = false; } for (const m of [pool, sweep, wake, web, goo, gust, aimed, seamMark, sunMark, beam, cone, frostMark]) { m.count = 0; m.visible = false; } },
    event(e, state) {
      if (e.type === 'ring') { const l = levels(state).bell; wave(e.x, e.z, e.radius || 4, .75, 1 + Math.ceil(l / 2), l >= 5, false); act('bell'); }
      else if (e.type === 'pinBurst') wave(e.x, e.z, e.radius || 2, .42, 1, levels(state).tin >= 5, true);
      else if (e.type === 'helperHit') act(OF[e.kind] || ''); else if (e.type === 'keepsake') for (const s of side) if (s.id === e.id) { s.pop = 0; s.act = 1; }
    },
    update(state, dt, time, alpha, doll, menu) {
      stamp++; for (const k in kits) kits[k].n = 0; let np = 0, ns = 0, nw = 0; for (const q of [...flats, ...Object.values(own)]) q[1] = 0; const step = clamp(state.time - simTime, 0, .25), al = state.phase === 'playing' ? alpha : 0; simTime = state.time; levels(state);
      uSew.value = L.stub >= 5 ? 1 : 0; for (const k in SIZE) n[k] = 0;
      if (!menu) for (const h of state.helpers || []) {
        const i = n[h.kind]; if (i === undefined || i >= SIZE[h.kind]) continue; n[h.kind]++;
        const k = track(h, al, step), x = k.rx, z = k.rz, hy = k.ry, t = clamp(h.t || 0, 0, 1), ph = time + (h.uid % 17) * 1.3, pop = smooth(-.03, .2, k.age += dt), f = h.facing || 0;
        if (h.kind in OWN.SIZE) OWN.place(h, { put, mat, A, B, O, lay: layOwn, x, z, hy, t, ph, pop, f, k, dt, tone });
        else if (h.kind === 'scissors') {
          const s = clamp((h.radius || .5) / .5, .85, 1.7) * pop, y = Math.max(.55, hy || .85) + sin(ph * 2.2) * .05, open = .13 + .33 * Math.pow(Math.abs(sin(ph * 6)), .7) * (1 - t) + .5 * sin(t * PI);
          mat(A, x, y, z, .12, f, sin(ph * 2) * .12, s); put('bladeA', B.multiplyMatrices(A, mat(O, 0, 0, 0, 0, open, 0))); put('bladeB', B.multiplyMatrices(A, mat(O, 0, 0, 0, 0, -open, 0))); put('screw', A); if (L.scissors >= 3) put('bow', A);
          const ox = x - doll.x, oz = z - doll.z, R = Math.hypot(ox, oz); if (R > .8 && R < 9) { const a = Math.atan2(ox, oz), dir = sin(f) * cos(a) - cos(f) * sin(a) >= 0 ? 1 : -1; sweep.setMatrixAt(ns++, mat(O, doll.x, .064, doll.z, 0, a, 0, dir * R / .87, pop * (.6 + L.scissors * .12), R / .87)); }
        } else if (h.kind === 'bird') {
          const s = clamp((h.radius || .4) / .4, .8, 1.5) * (1 + L.bird * .03) * pop, busy = Math.hypot(k.vx, k.vz) > 6, fl = sin(ph * (busy ? 26 : 13)) * (busy ? .75 : .5) + .15, peck = /peck|hit|attack/.test(h.state || '') ? sin(t * PI) : 0, c = tint[h.uid % 3];
          mat(A, x, Math.max(.5, hy || 1.5) + sin(ph * 3) * .07, z, peck * .7 + (busy ? .18 : 0), f, sin(ph * 1.6) * .08, s); put('bird', A, c); put('wingL', B.multiplyMatrices(A, mat(O, .18, .08, 0, 0, 0, fl)), c); put('wingR', B.multiplyMatrices(A, mat(O, -.18, .08, 0, 0, 0, -fl)), c); put('key', B.multiplyMatrices(A, mat(O, 0, .2, -.1, -.25, ph * 7, 0))); if (L.bird >= 3) put('crest', A); if (L.bird >= 5) put('spool', A);
        } else if (h.kind === 'boat') {
          const s = clamp((h.radius || .4) / .4, .8, 1.5) * .82 * pop; mat(A, x, Math.max(.12, hy || .2) + sin(ph * 5) * .05, z, sin(ph * 5 + 1) * .12, f, sin(ph * 3.7) * .14, s); put('boat', A); if (L.boats >= 3) put('lamp', A); if (L.boats >= 5) put('pennant', A);
          if (nw < 32) wake.setMatrixAt(nw++, mat(O, x - sin(f) * .85 * s, .066, z - cos(f) * .85 * s, 0, f, 0, .55 * s, pop * clamp(Math.hypot(k.vx, k.vz) / 5, .25, 1), .85 * s));
        } else if (h.kind === 'flame') { // t runs from lit to spent
          const r = h.radius || .8, end = 1 - smooth(.8, 1, t), s = clamp(r / .8, .75, 1.35) * (.9 + L.stub * .04) * pop, w = (.9 + sin(ph * 11) * .07 + sin(ph * 17) * .06) * (.25 + .75 * end);
          put('drip', mat(A, x, .02, z, 0, h.uid * 2.4, 0, s)); put('flame', mat(A, x, .04, z, sin(ph * 6) * .07, 0, sin(ph * 7.3) * .08, s * (.35 + .65 * end), s * w * 1.15)); if (L.stub >= 3) put('flamelets', mat(A, x, .02, z, 0, h.uid * 1.7, 0, s * (.3 + .7 * end), s * (.92 + sin(ph * 13) * .1) * (.2 + .8 * end)));
          pool.setMatrixAt(np++, mat(O, x, .058 + (i % 8) * .0006, z, 0, h.uid, 0, r, pop * end, r));
        } else if (h.kind === 'spool') { const s = clamp((h.radius || .5) / .44, .8, 2) * pop, roll = k.roll = (k.roll || 0) + Math.hypot(k.vx, k.vz) * dt / (.44 * s || 1); mat(A, x, .44 * s, z, 0, f, 0, s); put('reel', B.multiplyMatrices(A, mat(O, 0, 0, 0, roll, 0, 0)));
        } else if (h.kind === 'pinwheel') { const s = pop * (1 - smooth(.94, 1, t)) * 1.1; mat(A, x, 0, z, -.12, 0, 0, s); put('stick', A); put('vanes', B.multiplyMatrices(A, mat(O, 0, 1.4, .18, -.35, 0, -ph * 9))); lay(2, x, z, h.radius || 3, pop * (1 - smooth(.85, 1, t)));
        } else if (h.kind === 'web') { lay(0, x, z, (h.radius || 1.6) * pop, 1 - smooth(.8, 1, t), h.uid);
        } else if (h.kind === 'honey') { lay(1, x, z, (h.radius || 1.6) * pop, 1 - smooth(.8, 1, t), h.uid);
        } else if (h.kind === 'mouse') { const s = clamp((h.radius || .35) / .35, .8, 1.5) * pop * 1.15; mat(A, x, Math.abs(sin(ph * 15)) * .05, z, 0, f + sin(ph * 15) * .1, 0, s); put('mouse', A);
        } else if (h.kind === 'dart') { mat(A, x, Math.max(.3, hy || .9), z, 0, f, sin(ph * 7) * .25, 1.05 * Math.max(.5, pop)); put('dart', A);
        } else if (h.kind === 'star') { mat(A, x, Math.max(.3, hy), z, .5, ph * 5, 0, 1.05 * Math.max(.5, pop)); put('star', A); lay(3, x, z, h.radius || 1.2, smooth(0, .3, t));
        } else if (h.kind === 'moth') { const fl = sin(ph * 21) * .8 + .2; mat(A, x, Math.max(.6, hy || 1.2) + sin(ph * 4) * .12, z, .15, f, sin(ph * 2) * .15, pop * 1.35); put('mothBody', A); put('mothL', B.multiplyMatrices(A, mat(O, .05, .03, .04, 0, 0, fl))); put('mothR', B.multiplyMatrices(A, mat(O, -.05, .03, .04, 0, 0, -fl)));
        } else if (h.kind === 'wax') { const r = h.radius || 1; if (h.state === 'fall') { mat(A, x, Math.max(.3, hy), z, 0, 0, 0, 1.3); put('waxDrop', A); lay(3, x, z, r, .8); } else { const q = k.set = Math.min(1, (k.set || 0) + dt * 7), s = r * (.5 + .5 * q) * (1 + .12 * sin(q * PI)) * (1 - smooth(.92, 1, t) * .5); mat(A, x, .02 - smooth(.88, 1, t) * .12, z, 0, h.uid, 0, s, s * .9, s); put('seal', A); }
        } else if (h.kind === 'cannon') { const s = 1.05 * pop, q = t * t; mat(A, x - sin(f) * q * .3, Math.max(0, hy), z - cos(f) * q * .3, -q * .25, f, 0, s); put('cannon', A);
        } else if (h.kind === 'ball') { mat(A, x, Math.max(.24, hy || .5), z, ph * 8, f, 0, clamp((h.radius || .3) / .3, .8, 1.6)); put('ball', A);
        } else { // a handful of pins in the air
          mat(A, x, Math.max(.15, hy || .9), z, ph * 9, f, 0, .9 * Math.max(.4, pop)); put('pins', A); if (L.tin >= 3) put('morePins', A); if (k.fresh) { act('tin'); k.fresh = false; }
        }
      }
      for (const [id, t] of seen) if (t.stamp !== stamp) seen.delete(id);

      // What is not out working waits at the doll's shoulder.
      const p = state.player;
      for (let i = 0; i < 2; i++) {
        const s = side[i], id = menu ? '' : state.keepsakes?.[i]?.id || ''; if (id !== s.id) { s.id = id; s.pop = 0; s.act = 0; s.x = null; } if (!id || id === 'scissors' || id === 'bird' || (!(id in L) && !WAITS[id])) continue;
        const a = (p.facing || 0) + PI + (i ? -1 : 1) * .95, tx = doll.x + sin(a) * 1.1, tz = doll.z + cos(a) * 1.1; if (s.x === null || Math.hypot(s.x - tx, s.z - tz) > 7) { s.x = tx; s.z = tz; }
        s.x = damp(s.x, tx, 7, dt); s.z = damp(s.z, tz, 7, dt); s.act = Math.max(0, s.act - dt * 1.5); s.pop = Math.min(1, s.pop + dt * 2.2);
        const lv = L[id] || 1, g = smooth(0, .6, s.pop) * (1 + .35 * sin(s.pop * PI)) * (.82 + lv * .045), y = 1.3 + sin(time * 2.1 + i * 2.4) * .09, sw = sin(time * 17) * s.act * .75, lean = clamp((s.x - tx) * .5, -.5, .5) + sin(time * 1.7 + i) * .06;
        if (id === 'bell') { mat(A, s.x, y, s.z, .1, 0, lean + sw, g); put('bell', A); put('clapper', B.multiplyMatrices(A, mat(O, 0, 0, 0, 0, 0, -sw * .9))); if (lv >= 3) put('bellBand', A); if (lv >= 5) put('bellBow', A); }
        else if (id === 'tin') { mat(A, s.x, y - .1, s.z, .22, 0, lean, g); put('tin', A); put('lid', B.multiplyMatrices(A, mat(O, 0, .15, -.3, -(.12 + smooth(0, .5, s.act) * 1.5), 0, 0))); }
        else if (id === 'stub') { mat(A, s.x, y - .1, s.z, .1, 0, lean, g); put('stub', A); const w = .55 + lv * .06 + sin(time * 12) * .05; put('flame', B.multiplyMatrices(A, mat(O, 0, .1, 0, 0, 0, -lean * 2, w * .8, w, w * .8))); }
        else if (id === 'boats') { mat(A, s.x, y - .2, s.z, .1 + sin(time * 1.9) * .1, .9, lean + sin(time * 2.6) * .1, g * .6); put('boat', A); if (lv >= 3) put('lamp', A); if (lv >= 5) put('pennant', A); }
        else if (WAITS[id]) { const [model, big] = WAITS[id]; mat(A, s.x, y - .1, s.z, .25, id === 'pinwheel' ? 0 : .7 + sin(time * .9) * .3, lean, g * big); put(model, id === 'pinwheel' ? B.multiplyMatrices(A, mat(O, 0, 0, 0, 0, 0, -time * (3 + s.act * 12))) : A); }
      }
      for (const k in kits) { const q = kits[k]; for (const m of q.ms) { m.visible = q.n > 0; if (q.n) { m.count = q.n; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } } }
      for (const [m, c] of [[pool, np], [sweep, ns], [wake, nw], ...flats, ...Object.values(own)]) { m.visible = c > 0; m.count = c; if (c) m.instanceMatrix.needsUpdate = true; }
      for (const w of waves) if (w.t < 1) { w.t = Math.min(1, w.t + dt / w.d); w.u.uT.value = w.t; if (w.t >= 1) w.m.visible = false; }
    },
  };
}
