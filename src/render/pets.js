// The five animals who walk home: felt, each with one warm orange thing. They share the joints of the dolls (hips, body, head, al, ar, ll, lr, hand),
// but four of them go on all fours, so they stand, run, sit and lie down in their own way.
import * as THREE from 'three';
import { box, sph, cyl, cap, tor, lathe, tube, taper, ext, shape } from './build.js';
import { clamp, lerp, smooth, damp } from './shared.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos;
const SC = 0xf08a2c, SC2 = 0xd8741f, SC3 = 0xffc878, DK = 0x2a1c24, BRS = 0xf0c46c;
const eye = (p, s, x, y, z, r, c = 0x1c1420, slit = 0) => { p.add(sph(r, 14, 10), { m: 'gloss', c, p: [s * x, y, z], s: [.72, 1, .8] }); if (slit) p.add(sph(r * .62, 10, 8), { m: 'gloss', c: 0x140e18, p: [s * (x + r * .18), y, z + r * .52], s: [slit, 1, .6] }); p.add(sph(r * .27, 6, 5), { m: 'glow', c: 0xffffff, p: [s * x - r * .1 + s * r * .3, y + r * .42, z + r * .74], ao: 0 }); };
/** A leg from the hip or shoulder down to a paw, `L` long. */
function leg(p, s, L, r, c, c2, paw, o = {}) {
  p.add(taper([[0, .05, 0], [s * .01, -L * .45, o.bend ?? 0], [0, -L + r * .7, 0]], (t) => r * (o.thigh ?? 1.25) * (1 - t) + r * .82 * t, 9, 11), { c, c2, w: .015 });
  p.add(sph(r * 1.12, 14, 10), { c: paw, p: [0, -L + r * .72, r * .45], s: [1, .72, 1.35] });
  for (const x of [-.4, .4]) p.stitch([[x * r, -L + r * 1.2, r * 1.62], [x * r, -L + r * .6, r * 1.92]], 1, { len: r * .5, w: .008, c: 0x6a4a40 });
}

// ---------------------------------------------------------------- the dog: found the ball, lost the street
export function dog(root) {
  const W = 0xf3e6cd, W2 = 0xd2b68f, B = 0x96583a, B2 = 0x6b3b2a, hips = root.part('hips', [0, .5, 0]), b = hips.part('body');
  b.add(sph(.32, 28, 20), { c: W, c2: W2, s: [.9, .92, 1.42], w: .035 }); b.add(sph(.29, 22, 16), { c: W, c2: W2, p: [0, .07, .3], s: [.95, 1.05, .9], w: .03 });
  b.add(sph(.29, 22, 16), { c: B, c2: B2, p: [.03, .085, -.17], s: [.88, .86, 1], w: .03 }); b.add(sph(.13, 14, 10), { c: B, p: [-.17, .17, .26], s: [1, .8, 1.1], w: .02 });
  b.stitch(Array.from({ length: 15 }, (_, i) => { const a = -.35 + i / 14 * (PI + .7); return [C(a) * .275, .08 + S(a) * .265, .115 - S(a) * .03]; }), 13, { len: .045, w: .011, c: 0xf4e2c8 });
  const col = b.part('collar', [0, .2, .45], [-.62, 0, 0]); col.add(tor(.205, .043, 26, 8), { m: 'cloth', c: SC, r: [PI / 2, 0, 0] }); col.add(tor(.206, .012, 26, 5), { m: 'thread', c: SC3, p: [0, .012, 0], r: [PI / 2, 0, 0], s: [1.13, 1.13, 1] }); col.add(box(.07, .06, .04, .012), { m: 'brass', c: BRS, p: [-.215, 0, 0], r: [0, PI / 2, 0] });
  const tag = col.part('tag', [0, -.03, .235]); tag.add(cyl(.068, .068, .016, 20), { m: 'brass', c: 0xffdc94, p: [0, -.085, .015], r: [PI / 2, 0, 0] }); tag.add(tor(.02, .007, 10, 5), { m: 'brass', c: BRS, p: [0, -.01, .015] }); // nothing is written on it any more
  const h = b.part('head', [0, .4, .56]);
  h.add(sph(.25, 26, 18), { c: W, c2: W2, s: [1.02, .95, .98], w: .02 }); h.add(sph(.15, 20, 14), { c: W, p: [0, -.075, .235], s: [.95, .78, 1.2] }); h.add(sph(.052, 14, 10), { m: 'gloss', c: DK, p: [0, -.02, .405], s: [1.25, .85, .8] });
  h.add(sph(.115, 16, 12), { c: B, p: [.125, .075, .135], s: [.85, 1.1, .8], r: [0, .4, 0] }); h.stitch([[0, -.06, .42], [0, -.135, .385]], 2, { len: .025, w: .01, c: DK }); h.stitch([[-.075, -.15, .335], [0, -.14, .385], [.075, -.15, .335]], 4, { len: .025, w: .01, c: DK });
  for (const s of [1, -1]) { eye(h, s, .102, .07, .212, .042); h.add(cap(.011, .04, 6), { c: B2, p: [s * .1, .137, .205], r: [0, 0, PI / 2 - s * .3] }); const e = h.part(s > 0 ? 'el' : 'er', [s * .165, .165, -.02]); e.add(taper([[0, 0, 0], [s * .1, -.03, .01], [s * .145, -.16, .03], [s * .13, -.3, .05]], (t) => .062 + S(t * PI * .85) * .052, 12, 10), { c: s > 0 ? B : B, c2: B2, s: [1, 1, .6], w: .02 }); }
  h.part('tongue', [0, -.155, .3]).add(box(.075, .018, .13, .008), { m: 'cloth', c: 0xe89a8a, p: [0, 0, .06] });
  h.part('hand', [0, -.13, .42]);
  let t = b.part('w0', [0, .13, -.42]); for (let i = 0; i < 3; i++) { t.add(taper([[0, 0, 0], [0, .1, -.07], [0, .19, -.09]], () => .058 - i * .012, 6, 9), { c: i === 2 ? W : B, c2: i ? null : B2, w: .02 }); if (i === 2) t.add(sph(.045, 10, 8), { c: W, p: [0, .19, -.09], s: [1, 1.5, 1] }); t = i < 2 ? t.part(`w${i + 1}`, [0, .17, -.08]) : t; }
  for (const s of [1, -1]) { const q = s > 0 ? 'l' : 'r'; leg(b.part(`a${q}`, [s * .17, -.06, .33]), s, .44, .078, s > 0 ? W : W, W2, W); leg(hips.part(`l${q}`, [s * .175, -.03, -.3]), s, .47, .08, s > 0 ? B : W, s > 0 ? B2 : W2, W, { thigh: 1.7, bend: -.05 }); }
}

// ---------------------------------------------------------------- the cat: was only going out for a moment
export function cat(root) {
  const G = 0x737b9c, G2 = 0x484d6c, G3 = 0x3c4060, W = 0xf6ecdc, hips = root.part('hips', [0, .47, 0]), b = hips.part('body');
  b.add(sph(.27, 28, 20), { c: G, c2: G2, s: [.88, .92, 1.62], w: .025 }); b.add(sph(.22, 20, 15), { c: W, p: [0, .0, .33], s: [.86, 1.05, .72] }); b.add(sph(.25, 20, 15), { c: G, c2: G2, p: [0, .07, .22], s: [.92, .95, 1], w: .02 });
  for (let i = 0; i < 5; i++) { const z = -.34 + i * .135, r = .255 * Math.sqrt(Math.max(.1, 1 - (z / .45) ** 2)); b.add(tube(Array.from({ length: 7 }, (_, j) => { const a = .62 + j / 6 * (PI - 1.24); return [C(a) * r * .93, S(a) * r * .97 + (z > 0 ? .02 : 0), z + S(a) * .03]; }), .019, 12, 6), { c: G3 }); }
  const col = b.part('collar', [0, .15, .43], [-.6, 0, 0]); col.add(tor(.165, .034, 24, 8), { m: 'cloth', c: SC, r: [PI / 2, 0, 0] }); for (const s of [1, -1]) { col.add(sph(.075, 12, 8), { m: 'cloth', c: SC, c2: SC2, p: [s * .08, .035, -.19], s: [1.15, .75, .5], r: [0, 0, s * .3] }); col.add(taper([[0, .02, -.2], [s * .07, -.02, -.25], [s * .12, -.03, -.36]], (t) => .03 * (1 - t * .3), 6, 6), { m: 'cloth', c: SC2, s: [1, .6, 1] }); } col.add(sph(.03, 8, 6), { m: 'cloth', c: SC3, p: [0, .035, -.2] });
  const bell = col.part('tag', [0, -.03, .17]); bell.add(sph(.055, 14, 10), { m: 'brass', c: 0xffd27a, p: [0, -.05, .02] }); bell.add(box(.07, .009, .03, .003), { m: 'felt', c: DK, p: [0, -.075, .055] });
  const h = b.part('head', [0, .33, .55]);
  h.add(sph(.225, 26, 18), { c: G, c2: G2, s: [1.1, .92, .94], w: .012 }); for (const s of [1, -1]) h.add(sph(.075, 14, 10), { c: W, p: [s * .052, -.075, .185], s: [1.05, .8, .85] }); h.add(sph(.06, 12, 9), { c: W, p: [0, -.125, .165], s: [1, .75, .8] }); h.add(sph(.026, 10, 8), { m: 'gloss', c: 0xd88a86, p: [0, -.032, .243], s: [1.25, .8, .7] });
  for (const x of [-.07, 0, .07]) h.add(cap(.012, .07, 6), { c: G3, p: [x, .185 - Math.abs(x) * .3, .085], r: [1.05, 0, -x * 3] });
  for (const s of [1, -1]) { eye(h, s, .098, .03, .178, .052, 0xffc654, .3); for (const [y, a] of [[-.055, .1], [-.085, -.08], [-.11, -.25]]) h.add(cyl(.0025, .005, .2, 4), { m: 'thread', c: 0xffffff, p: [s * .19, y + a * .05, .175], r: [0, s * .45, s * (PI / 2 + a)], ao: 0 });
    const e = h.part(s > 0 ? 'el' : 'er', [s * .13, .14, .0]); e.add(ext(shape([[-.085, 0], [.085, 0], [.02, .19], [-.01, .19]]), .035, .014), { c: G, c2: G2, r: [-.1, 0, -s * .22] }); e.add(ext(shape([[-.045, .02], [.045, .02], [.006, .13]]), .01, .006), { c: 0xe2b0a4, p: [s * .003, 0, .034], r: [-.1, 0, -s * .22] }); }
  h.part('hand', [0, -.1, .26]);
  let t = b.part('w0', [0, .1, -.4]); for (let i = 0; i < 5; i++) { const r = .05 - i * .004; t.add(cap(r, .15, 9), { c: i === 4 ? W : i & 1 ? G3 : G, p: [0, 0, -.08], r: [PI / 2, 0, 0] }); t = i < 4 ? t.part(`w${i + 1}`, [0, 0, -.16]) : t; }
  for (const s of [1, -1]) { const q = s > 0 ? 'l' : 'r'; const a = b.part(`a${q}`, [s * .135, -.04, .32]); leg(a, s, .43, .06, G, G2, W); const c = a.part(`c${q}`, [0, -.4, .1]); for (const x of [-.035, 0, .035]) c.add(taper([[x, 0, 0], [x * 1.2, .005, .06], [x * 1.3, -.03, .1]], (u) => .012 * (1 - u) + .002, 4, 5), { m: 'steel', c: 0xfff6e2 }); leg(hips.part(`l${q}`, [s * .14, -.02, -.31]), s, .45, .062, G, G2, W, { thigh: 1.9, bend: -.05 }); }
}

// ---------------------------------------------------------------- the rabbit: knows the ground better than the road
export function rabbit(root) {
  const W = 0xfbf4e8, W2 = 0xdccab6, T = 0xb08f7c, P = 0xecb8a8, hips = root.part('hips', [0, .4, 0]), b = hips.part('body');
  b.add(sph(.34, 28, 20), { c: W, c2: W2, p: [0, .03, -.13], s: [.98, .98, 1.12], w: .03 }); b.add(sph(.245, 22, 16), { c: W, c2: W2, p: [0, .06, .2], s: [.95, 1.02, 1.05], w: .025 }); b.add(sph(.25, 20, 14), { c: T, p: [0, .13, -.2], s: [.9, .86, 1.02], w: .03 });
  b.stitch(Array.from({ length: 17 }, (_, i) => { const a = i / 16 * TAU, x = C(a) * .195, z = -.2 + S(a) * .235; return [x, .13 + .2 * Math.sqrt(Math.max(0, 1 - (x / .24) ** 2 - ((z + .2) / .27) ** 2)) + .008, z]; }), 16, { len: .04, w: .011, c: 0xfff6e4 });
  b.add(sph(.12, 16, 12), { c: 0xffffff, p: [0, .12, -.5], w: .09 });
  // a knitted collar, a little too big
  const col = b.part('collar', [0, .2, .33], [-.55, 0, 0]); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; col.add(sph(.056, 8, 6), { m: 'thread', c: i & 1 ? SC : SC2, p: [S(a) * .185, 0, C(a) * .185], s: [.85, 1.35, .85] }); } const tag = col.part('tag', [0, -.02, .23]); for (const [x, L] of [[-.03, .17], [.035, .13]]) { tag.add(cyl(.01, .01, L, 5), { m: 'thread', c: SC, p: [x, -L / 2, 0] }); tag.add(sph(.036, 9, 7), { m: 'thread', c: SC3, p: [x, -L, 0], w: .02 }); }
  const h = b.part('head', [0, .36, .42]);
  h.add(sph(.215, 26, 18), { c: W, c2: W2, s: [.98, .98, 1.1], w: .012 }); for (const s of [1, -1]) h.add(sph(.075, 14, 10), { c: W, p: [s * .055, -.07, .17], s: [1, .85, .85] }); h.add(sph(.026, 10, 8), { m: 'gloss', c: 0xd88a86, p: [0, -.018, .243], s: [1.3, .8, .7] }); for (const x of [-.017, .017]) h.add(box(.03, .05, .016, .006), { m: 'gloss', c: 0xffffff, p: [x, -.128, .215] });
  for (const s of [1, -1]) { eye(h, s, .135, .045, .145, .05, 0x3a1c1c); for (const a of [.12, -.12]) h.add(cyl(.0025, .005, .17, 4), { m: 'thread', c: 0xffffff, p: [s * .165, -.06 + a * .1, .19], r: [0, s * .5, s * (PI / 2 + a)], ao: 0 });
    const c = s > 0 ? W : T, e = h.part(s > 0 ? 'el' : 'er', [s * .085, .17, -.03]); e.add(cap(.066, .2, 11), { c, p: [0, .12, 0], s: [1, 1, .55] }); e.add(cap(.036, .19, 9), { c: P, p: [0, .13, .024], s: [1, 1, .5] }); const e2 = e.part(s > 0 ? 'el2' : 'er2', [0, .26, 0]); e2.add(cap(.06, .19, 11), { c, c2: c, p: [0, .1, 0], s: [1, 1, .52] }); e2.add(cap(.031, .15, 9), { c: P, p: [0, .09, .022], s: [1, 1, .5] }); e2.add(sph(.052, 10, 8), { c: T, p: [0, .22, 0], s: [1, 1.05, .5] }); }
  h.part('hand', [0, -.1, .26]);
  for (const s of [1, -1]) { const q = s > 0 ? 'l' : 'r'; leg(b.part(`a${q}`, [s * .125, -.04, .27]), s, .34, .06, W, W2, T); const l = hips.part(`l${q}`, [s * .21, -.02, -.2]); l.add(sph(.175, 18, 13), { c: W, c2: W2, p: [s * .02, -.05, 0], s: [.7, 1.05, 1.15], w: .02 }); l.add(sph(.085, 14, 10), { c: T, p: [s * .03, -.31, .11], s: [.95, .7, 2.3] }); }
}

// ---------------------------------------------------------------- the parrot: remembers everything that was ever said to it
const feather = (p, x, y, z, L, w, c, r, m = 'felt') => p.add(ext(shape([[0, 0], [w * .55, L * .25], [w * .6, L * .7], [w * .25, L * .97], [0, L], [-w * .25, L * .97], [-w * .6, L * .7], [-w * .55, L * .25]]), .014, .007, 4), { m, c, p: [x, y, z], r });
export function parrot(root) {
  const B = 0x2c8ac8, B2 = 0x1c5a9a, Y = 0xffcb45, Y2 = 0xe8942e, GR = 0x6fc07a, hips = root.part('hips', [0, .42, 0]), b = hips.part('body', [0, 0, 0], [.18, 0, 0]);
  b.add(lathe([[0, -.24], [.13, -.22], [.24, -.08], [.275, .1], [.25, .3], [.18, .46], [.1, .52], [0, .53]], 26), { c: B, c2: B2, s: [1, 1, .94], w: .02 }); b.add(sph(.25, 22, 16), { c: Y, c2: Y2, p: [0, .12, .075], s: [.9, 1.28, .86], w: .015 });
  for (let r = 0; r < 4; r++) for (let i = -2; i <= 2; i++) { const a = (i + (r & 1 ? .5 : 0)) * .32; if (Math.abs(a) < .75) b.add(sph(.045, 8, 6), { c: r & 1 ? 0xffd968 : 0xf6b43c, p: [S(a) * .232, .32 - r * .115, .07 + C(a) * .222], s: [1, .75, .35], r: [0, a, 0] }); }
  const tail = b.part('w0', [0, -.16, -.16], [.5, 0, 0]); for (const [x, L, c, a] of [[-.07, .52, B2, .12], [.07, .52, B2, -.12], [-.035, .68, B, .05], [.035, .68, B, -.05], [0, .8, SC, 0]]) feather(tail, x, 0, -Math.abs(x) * .3, L, .11, c, [PI, 0, a]);
  const h = b.part('head', [0, .62, .05]);
  h.add(sph(.225, 26, 18), { c: B, c2: B2, s: [.98, 1, 1.02], w: .01 }); h.add(sph(.13, 16, 12), { c: GR, p: [0, .125, .12], s: [1.05, .7, .8] });
  for (const s of [1, -1]) { h.add(sph(.115, 16, 12), { c: 0xfffaf0, p: [s * .125, -.005, .115], s: [.62, .95, 1], r: [0, s * .3, 0] }); for (let i = 0; i < 3; i++) h.add(cap(.0065, .06, 5), { m: 'thread', c: 0x3a3a50, p: [s * .2, -.02 - i * .035, .13 + i * .012], r: [PI / 2 - .2, s * .1, 0], ao: 0 }); eye(h, s, .162, .035, .172, .036, 0xfff0a8, .9); }
  h.add(taper([[0, .055, .19], [0, .06, .3], [0, -.02, .385], [0, -.125, .375]], (t) => .088 * (1 - t * t) + .008, 14, 12), { m: 'gloss', c: 0x2c2832, c2: 0x4c4654 }); const jaw = h.part('jaw', [0, -.06, .19]); jaw.add(taper([[0, 0, 0], [0, -.03, .08], [0, 0, .14]], (t) => .06 * (1 - t) + .01, 8, 9), { m: 'gloss', c: 0x3a3440 }); h.part('hand', [0, -.1, .4]);
  const crest = h.part('crest', [0, .19, .02]); for (const [x, L, a, c] of [[0, .3, 0, SC], [.045, .25, -.28, SC2], [-.045, .25, .28, SC2], [.08, .17, -.6, SC3], [-.08, .17, .6, SC3]]) feather(crest, x, -.02, 0, L, .075, c, [-.55, 0, a]);
  for (const s of [1, -1]) { const q = s > 0 ? 'l' : 'r', w = b.part(`a${q}`, [s * .235, .33, -.03]); w.add(sph(.13, 16, 12), { c: B, p: [s * .03, -.06, 0], s: [.55, 1.1, 1.05] });
    for (let i = 0; i < 6; i++) feather(w, s * (.035 + i * .006), -.05 - i * .012, .09 - i * .045, .33 + i * .055, .12, i < 2 ? 0x3aa0dc : i < 4 ? B : B2, [PI + i * .075, s * PI / 2, 0]); for (let i = 0; i < 4; i++) feather(w, s * .07, -.02, .085 - i * .055, .2, .1, i & 1 ? 0xffd45c : Y, [PI + i * .08, s * PI / 2, 0]);
    const l = hips.part(`l${q}`, [s * .1, -.17, .03]); l.add(sph(.085, 12, 9), { c: Y, p: [0, 0, 0], s: [1, 1.15, 1] }); l.add(cyl(.026, .024, .16, 8), { m: 'gloss', c: 0x5a5260, p: [0, -.13, 0] }); if (s < 0) l.add(tor(.036, .014, 14, 6), { m: 'brass', c: 0xffc060, p: [0, -.13, 0], r: [PI / 2, 0, 0] }); for (const a of [-.35, .35]) l.add(taper([[0, -.21, 0], [S(a) * .13, -.235, C(a) * .13]], (t) => .027 - t * .012, 3, 6), { m: 'gloss', c: 0x5a5260 }); l.add(taper([[0, -.21, 0], [0, -.235, -.1]], (t) => .026 - t * .012, 3, 6), { m: 'gloss', c: 0x5a5260 }); }
}

// ---------------------------------------------------------------- the iguana: in no hurry, and not to be hurried
export const LINKS = 8;
export function iguana(root) {
  const G = 0x7cbc52, G2 = 0x3f7f4c, G3 = 0x2f6448, L = 0xe6e8a0, hips = root.part('hips', [0, .27, 0]), b = hips.part('body');
  b.add(sph(.27, 28, 18), { c: G, c2: G2, s: [1.02, .72, 1.75], w: .02 }); b.add(sph(.23, 20, 14), { c: L, p: [0, -.06, .03], s: [.95, .62, 1.75] });
  for (let i = 0; i < 4; i++) { const z = -.27 + i * .17, r = .278 * Math.sqrt(1 - (z / .49) ** 2); b.add(tube(Array.from({ length: 9 }, (_, j) => { const a = .3 + j / 8 * (PI - .6); return [C(a) * r * 1.0, S(a) * r * .715, z]; }), .024, 14, 6), { c: G3 }); }
  const spine = (p, z, y, s) => p.add(new THREE.ConeGeometry(.034 * s, .17 * s, 6), { c: SC, c2: SC2, p: [0, y + .06 * s, z], r: [-.42, 0, 0], s: [.6, 1, 1.25], ao: 0 });
  for (let i = 0; i < 8; i++) { const z = .36 - i * .105; spine(b, z, .19 * Math.sqrt(Math.max(0, 1 - (z / .5) ** 2)), 1.15 - Math.abs(i - 2) * .06); }
  const h = b.part('head', [0, .12, .5]);
  h.add(sph(.185, 24, 16), { c: G, c2: G2, s: [.95, .85, 1.1], w: .01 }); h.add(sph(.14, 20, 14), { c: G, c2: G2, p: [0, -.02, .17], s: [.92, .66, 1.05] }); h.add(sph(.115, 16, 12), { c: L, p: [0, -.075, .12], s: [1, .55, 1.4] }); h.stitch([[-.12, -.045, .17], [-.06, -.05, .295], [.06, -.05, .295], [.12, -.045, .17]], 7, { len: .035, w: .008, c: G3 });
  for (const s of [1, -1]) { h.add(sph(.056, 14, 10), { c: G, p: [s * .115, .085, .075] }); eye(h, s, .135, .088, .088, .042, 0xffb63c, .28); h.add(cyl(.055, .055, .02, 18), { c: 0xb8dc8a, p: [s * .165, -.03, -.03], r: [0, 0, PI / 2] }); h.add(cyl(.026, .026, .026, 12), { c: L, p: [s * .167, -.03, -.03], r: [0, 0, PI / 2] }); h.add(sph(.01, 6, 5), { m: 'gloss', c: DK, p: [s * .04, .012, .312] }); }
  for (let i = 0; i < 3; i++) spine(h, .05 - i * .09, .13, .85 + i * .12); h.part('hand', [0, -.06, .32]);
  const dew = h.part('dew', [0, -.1, .08]); dew.add(ext(shape([[-.13, 0], [.12, 0], [.05, -.17], [-.03, -.2]]), .014, .008), { c: SC, c2: SC3, r: [0, -PI / 2, 0] }); h.part('tongue', [0, -.05, .29]).add(box(.03, .01, .13, .004), { m: 'cloth', c: 0xe89a8a, p: [0, 0, .05] });
  let t = b.part('w0', [0, .0, -.42]); for (let i = 0; i < LINKS; i++) { const r = .115 * (1 - i / (LINKS + .6)) + .012; t.add(cap(r, .13, 11), { c: i & 1 ? G3 : G, c2: i & 1 ? G3 : G2, p: [0, 0, -.09], r: [PI / 2, 0, 0], s: [1, 1, 1] }); if (i < 6) spine(t, -.06, r * .8, .95 - i * .1);
    const th = t.part(`th${i}`); for (const s of [1, -1]) th.add(new THREE.ConeGeometry(.026, .13, 6), { m: 'gloss', c: 0xf4e2b0, p: [s * (r + .04), 0, -.09], r: [0, 0, -s * PI / 2], ao: 0 }); const ri = t.part(`ri${i}`); ri.add(tor(r + .008, .02, 18, 6), { m: 'brass', c: 0xf2c46a, p: [0, 0, -.09] });
    t = i < LINKS - 1 ? t.part(`w${i + 1}`, [0, 0, -.175]) : t; }
  for (const s of [1, -1]) for (const [n, z] of [['a', .3], ['l', -.28]]) { const l = (n === 'a' ? b : hips).part(`${n}${s > 0 ? 'l' : 'r'}`, [s * .2, -.02, z]); l.add(taper([[0, 0, 0], [s * .17, .015, n === 'a' ? .05 : -.02], [s * .21, -.2, n === 'a' ? .08 : .02]], (u) => .07 - u * .024, 10, 9), { c: G, c2: G2 }); for (const a of [-.5, 0, .5, 1]) l.add(taper([[s * .21, -.215, n === 'a' ? .08 : .02], [s * (.21 + S(a) * .11), -.235, (n === 'a' ? .08 : .02) + C(a) * .12]], (u) => .024 * (1 - u) + .006, 3, 5), { c: G3 }); }
}

// ---------------------------------------------------------------- how they move
/** Four legs: a trot that becomes a gallop, sitting down, and lying down. o: hip height, sit [height, lean], lie height */
function four(P, v, c, h, o) {
  const { k, w, d, time, idle, hurt, turn } = c, a = (o.stride ?? .72) * k, br = S(time * 1.9) * .012 * idle, run = Math.min(1, d);
  h.position.set(0, o.hip + Math.abs(S(w)) * (o.bounce ?? .07) * k + br + run * .16, 0);
  h.rotation.set(-run * .12 + S(w * 2) * .035 * k - hurt * .35, S(w) * .05 * k, S(w) * .035 * k - clamp(turn * .02, -.14, .14) + S(v.hurt * 20) * .12 * v.hurt);
  P.al.rotation.set(lerp(S(w) * a, -1.25, run), 0, 0); P.ar.rotation.set(lerp(-S(w) * a, -1.05, run), 0, 0); P.ll.rotation.set(lerp(-S(w) * a, 1.15, run), 0, 0); P.lr.rotation.set(lerp(S(w) * a, .95, run), 0, 0); P.ll.position.z = o.back; P.lr.position.z = o.back;
  P.head.rotation.set(-k * .04 + S(time * 1.3) * .03 + run * .1 + S(w * 2 + .6) * .05 * k, S(time * .37) * .28 * idle - clamp(turn * .03, -.3, .3), S(time * .8) * .06 * idle);
  if (P.tag) P.tag.rotation.set(-v.lag * .8 + S(w * 2) * .2 * k, 0, S(time * 2.2 + w) * (.08 + k * .2));
}
/** Sitting up on its haunches, `q` of the way: front legs straight, tail round. */
function sit(P, h, q, o) {
  if (q < .01) return; const [y, lean, front, back] = o.sit; h.position.y = lerp(h.position.y, y, q); h.rotation.x = lerp(h.rotation.x, -lean, q); h.rotation.z *= 1 - q;
  for (const n of ['al', 'ar']) P[n].rotation.x = lerp(P[n].rotation.x, front, q); for (const [n, s] of [['ll', 1], ['lr', -1]]) { P[n].rotation.x = lerp(P[n].rotation.x, back, q); P[n].rotation.z = lerp(P[n].rotation.z, s * .22, q); } P.head.rotation.x = lerp(P.head.rotation.x, lean * .85 - .06, q);
}
/** Lying down with its chin on the floor. */
function lie(P, h, q, y) {
  if (q < .01) return; h.position.y = lerp(h.position.y, y, q); h.rotation.x = lerp(h.rotation.x, 0, q); h.rotation.z = lerp(h.rotation.z, .06, q);
  for (const [n, x, z] of [['al', -1.45, .22], ['ar', -1.45, -.22], ['ll', -1.25, .4], ['lr', -1.25, -.4]]) { P[n].rotation.x = lerp(P[n].rotation.x, x, q); P[n].rotation.z = lerp(P[n].rotation.z, z, q); } P.head.rotation.x = lerp(P.head.rotation.x, .32, q); P.head.rotation.y = lerp(P.head.rotation.y, .2, q); P.head.rotation.z = lerp(P.head.rotation.z, .12, q);
}
const chain = (P, n, f) => { for (let i = 0; i < n; i++) f(P[`w${i}`].rotation, i); };
const none = (P, h, o) => { o.visible = false; };

export const PETS = {
  dog: { size: 1.42, hip: .5, make: dog, quad: true, sit: [.36, .62, .62, -1], back: -.3,
    held(P, h, o) { o.rotation.set(0, 0, 0); o.position.set(0, 0, -.36); o.scale.setScalar(.8); },
    extra(P, v, c, h) { // all of it wags
      const { time, k, w, d, th } = c, o = PETS.dog; four(P, v, c, h, o); sit(P, h, c.won, o); lie(P, h, c.lost, .2);
      const glad = clamp(.35 + k * .5 + v.catch + c.won * .4, 0, 1.3) * (1 - c.lost * .9), wag = S(time * 11) * glad; chain(P, 3, (r, i) => { r.x = (i ? .18 : -.1 - c.lost * .9 + c.won * .5) - d * .5; r.y = wag * (.42 + i * .16); r.z = 0; }); h.rotation.y += wag * .05 * (1 - k);
      const flap = d * .9 + Math.max(0, S(w * 2)) * .3 * k + v.lag * .2; P.el.rotation.set(-flap * .3, 0, .06 + flap * .75 + S(time * 2.1) * .03 + v.yell * .5); P.er.rotation.set(-flap * .3, 0, -.06 - flap * .75 - S(time * 2.1 + 1) * .03 - v.yell * .5);
      const pant = Math.max(0, clamp(k + .4 - c.lost, 0, 1)); P.tongue.scale.set(1, 1, .5 + pant * (.7 + S(time * 14) * .22)); P.tongue.rotation.x = .5;
      const on = Math.min(1, th * 4); P.head.rotation.x += on * lerp(-.7, .5, c.wind); h.rotation.x -= on * .1; // a toss of the head
      if (v.yell > .01) { const q = S(v.yell * PI); h.position.y += q * .1; h.rotation.x -= q * .2; P.head.rotation.x -= q * .5; P.al.rotation.x -= q * .5; P.ar.rotation.x -= q * .5; }
      if (v.catch > .01) { const q = S(v.catch * PI); h.position.y += q * .75; h.rotation.x -= q * .5; P.head.rotation.x -= q * .3; P.al.rotation.x -= q * .7; P.ar.rotation.x -= q * .5; P.ll.rotation.x += q * .6; P.lr.rotation.x += q * .4; } } },
  cat: { size: 1.42, hip: .47, make: cat, quad: true, sit: [.33, .72, .72, -1], back: -.31, held: none,
    extra(P, v, c, h) { // nothing moves but the tail
      const { time, k, w, d, zip, dt } = c, o = PETS.cat; four(P, v, c, h, { ...o, bounce: .035, stride: .62 }); sit(P, h, c.won, o); lie(P, h, c.lost, .17);
      const low = v.low, wig = S(time * 19) * low; if (low > .01) { h.position.y -= .17 * low; h.rotation.x += .12 * low; h.rotation.y += wig * .09; h.position.x = wig * .02; P.head.rotation.x -= .1 * low; P.head.rotation.z = lerp(P.head.rotation.z, 0, low); P.al.rotation.x = lerp(P.al.rotation.x, -.95, low); P.ar.rotation.x = lerp(P.ar.rotation.x, -.75, low); P.ll.rotation.x = lerp(P.ll.rotation.x, -.75, low) + wig * .12; P.lr.rotation.x = lerp(P.lr.rotation.x, -.75, low) - wig * .12; }
      if (zip) { h.position.y += .2; }
      chain(P, 5, (r, i) => { const up = lerp(.42, -.12, clamp(k * .6 + d + low * 1.3, 0, 1)); r.x = (i < 3 ? up : up * .4) * (1 - c.won * .9) - (i ? 0 : .1) - c.lost * .2; r.y = S(time * (1.7 + low * 4) - i * .75) * (.16 + low * .2) + c.won * .52 + c.lost * .4; r.z = 0; });
      const back = Math.max(low * .8, d, c.hurt), tw = Math.max(0, S(time * .9) - .96) * 9; P.el.rotation.set(-back * .5, 0, -back * .45 - tw); P.er.rotation.set(-back * .5, 0, back * .45);
      const out = clamp(low + zip * 2 + v.act * 2, 0, 1); P.cl.scale.setScalar(Math.max(.01, out)); P.cr.scale.setScalar(Math.max(.01, out));
      if (v.act > .01) { const q = S(v.act * PI); P.ar.rotation.x = lerp(P.ar.rotation.x, -1.7, q); P.ar.rotation.z = lerp(P.ar.rotation.z, .8 - v.act * 1.6, q); h.rotation.x -= q * .22; h.rotation.y += lerp(.5, -.5, v.act) * q; h.position.y += q * .05; } } },
  rabbit: { size: 1.46, hip: .4, make: rabbit, quad: true, sit: [.42, .72, -.5, -.45], back: -.2, held: none,
    extra(P, v, c, h) { // it does not walk, it goes off in small jumps
      const { time, k, w, d } = c, o = PETS.rabbit, hop = Math.abs(S(w * .8)), air = hop * k; four(P, v, c, h, { ...o, stride: 0, bounce: 0 }); h.position.y += air * .3; h.rotation.x += lerp(.16, -.22, clamp(C(w * 1.6) * .5 + .5, 0, 1)) * k;
      P.al.rotation.x = lerp(P.al.rotation.x, -.75 * air, k); P.ar.rotation.x = lerp(P.ar.rotation.x, -.65 * air, k); P.ll.rotation.x = lerp(P.ll.rotation.x, .95 * air, k); P.lr.rotation.x = lerp(P.lr.rotation.x, .9 * air, k);
      sit(P, h, c.won, o); lie(P, h, c.lost, .24); const sniff = S(time * 13) * .02 * (S(time * .8) > .1 ? 1 : 0); P.head.position.y = .36 + sniff * .4;
      const back = clamp(k * .55 + d * 1.3 + c.lost * 1.3 + v.lag * .3, 0, 1.5), tw = Math.max(0, S(time * 1.1) - .93) * 5; for (const [q, s, e] of [['el', 1, 0], ['er', -1, 1]]) { P[q].rotation.set(-back * .95 - .12 + (e ? tw : 0), 0, -s * (.1 + S(time * 1.3 + e) * .04)); P[`${q}2`].rotation.set(e && !(k > .3) ? .5 * (1 - v.yell) : -back * .35 - S(w * 1.6 - .8) * .25 * k, 0, 0); }
      if (v.pop > .01) { const q = S(v.pop * PI); h.position.y += q * .9; h.rotation.x -= q * .35; h.rotation.y += v.pop * TAU * .5; P.al.rotation.x -= q; P.ar.rotation.x -= q; P.ll.rotation.x += q; P.lr.rotation.x += q; }
      if (v.yell > .01) { const q = S(v.yell * PI), t = smooth(.5, .2, v.yell); h.rotation.x += q * .2; P.ll.rotation.x = lerp(P.ll.rotation.x, .9 * (1 - t), q); P.lr.rotation.x = lerp(P.lr.rotation.x, .9 * (1 - t), q); h.position.y += q * .1; } } }, // thumps
  parrot: { size: 1.42, hip: .42, make: parrot, quad: true, held: none,
    extra(P, v, c, h) { // struts, and nods to a beat nobody else hears
      const { time, k, w, d, zip, won, lost, idle } = c, fly = clamp(d + zip + c.lift, 0, 1), bob = S(w * 2) * k; h.position.set(0, .42 + Math.abs(S(w)) * .05 * k + fly * .5 + S(time * 2) * .012 * idle, 0); h.rotation.set(k * .1 + fly * .75 - c.hurt * .4, 0, S(w) * .16 * k + S(time * 1.4) * .02);
      P.ll.rotation.set(S(w) * .75 * k + fly * .9, 0, 0); P.lr.rotation.set(-S(w) * .75 * k + fly * .9, 0, 0); P.head.rotation.set(-k * .08 - fly * .7 + bob * .12 + S(time * 1.7) * .04, S(time * .45) * .5 * idle, S(time * .7) * .14 * idle); P.head.position.z = .05 + bob * .045; P.w0.rotation.set(.5 - k * .1 - fly * .35 + S(time * 2.3) * .04 - v.yell * .4, v.lagX * .3, 0);
      const fl = S(time * (fly > .3 ? 28 : 22)), up = clamp(fly * 1.3 + v.yell * 1.2, 0, 1); for (const [q, s] of [['al', 1], ['ar', -1]]) { P[q].rotation.set(0, 0, s * (.06 + k * .08 + up * (1.55 + fl * .75))); }
      const cry = S(clamp(v.act, 0, 1) * PI); P.jaw.rotation.x = .02 + cry * .75 + v.yell * .5; P.crest.rotation.x = -.5 + cry * .9 + v.yell * .7 + Math.max(0, S(time * .6) - .8) * 2; P.head.rotation.x -= cry * .35; h.rotation.x -= cry * .16; h.position.y += cry * .06; P.al.rotation.z += cry * .5; P.ar.rotation.z -= cry * .5;
      if (won > .01) { h.position.y = lerp(h.position.y, .35, won); P.head.rotation.x = lerp(P.head.rotation.x, .3, won); P.head.rotation.z = lerp(P.head.rotation.z, .2, won); } if (lost > .01) { h.position.y = lerp(h.position.y, .2, lost); h.rotation.x = lerp(h.rotation.x, 1.3, lost); P.al.rotation.z = lerp(P.al.rotation.z, 1.2, lost); P.ar.rotation.z = lerp(P.ar.rotation.z, -1.2, lost); P.head.rotation.x = lerp(P.head.rotation.x, -.6, lost); } } },
  iguana: { size: 1.6, hip: .27, make: iguana, quad: true, held: none,
    extra(P, v, c, h, K, tool) { // slowly, from side to side
      const { time, k, w, d, won, lost, idle } = c, sw = S(w * .8) * k; h.position.set(0, .27 + Math.abs(S(w)) * .02 * k + S(time * 1.4) * .008 * idle + d * .08 - lost * .08, 0); h.rotation.set(-won * .12 - c.hurt * .25, sw * .2, sw * .05);
      for (const [n, s, f] of [['al', 1, 0], ['ar', -1, PI], ['ll', 1, PI], ['lr', -1, 0]]) { P[n].rotation.set(0, S(w * .8 + f) * .6 * k * -s + (n[0] === 'a' ? -s * d * .7 : s * d * .8), -s * Math.max(0, C(w * .8 + f)) * .3 * k + s * lost * .3); }
      P.head.rotation.set(-.1 + S(time * 1.1) * .03 - won * .1 + lost * .25 + Math.max(0, S(time * .5) - .7) * S(time * 9) * .5 * idle, -sw * .35 + S(time * .33) * .4 * idle, 0); P.dew.scale.set(1, .55 + .45 * Math.max(won, v.yell, .5 + .5 * S(time * .7)), 1); const lick = Math.max(0, S(time * 1.9) - .93) * 14; P.tongue.scale.set(1, 1, Math.max(.01, lick));
      const grown = K ? clamp(K.grown, .16, 1) : 1, out = K?.crack ? 1 : 0; v.lash = damp(v.lash || 0, out, out ? 40 : 9, c.dt); const lash = Math.max(v.act, v.lash); P.w0.scale.setScalar(grown * (1 - .0 * lash)); P.w0.visible = !(v.act > .3);
      chain(P, LINKS, (r, i) => { r.set(i ? .015 : -.05, S(time * 1.3 - i * .55) * (.07 + i * .012) + S(w * .8 - i * .6) * .16 * k + won * .3 + (i > 1 ? .1 * idle : 0) - v.lash * .28, 0); P[`th${i}`].visible = tool === 'thorntail'; P[`ri${i}`].visible = tool === 'ringtail'; }); } },
};

// ---------------------------------------------------------------- what each does when it is looked at in the menu
const hold = (a, b, c, d, k) => smooth(a, b, k) * (1 - smooth(c, d, k));
export const PET_DEMO_TIME = { fetch: 2.6, hunt: 2.6, burrow: 2.4, squawk: 2.6, tail: 2.6 };
const upQ = new THREE.Quaternion(), upV = new THREE.Vector3();
export const PET_DEMO = {
  fetch(P, h, o, k, v, g) { // up it goes; watch it; there
    const f = clamp((k - .45) / 1.05, 0, 1), dip = hold(.05, .3, .32, .5, k), watch = hold(.42, .55, 1.3, 1.5, k), jump = hold(1.22, 1.42, 1.48, 1.75, k), glad = hold(1.6, 1.8, 2.2, 2.55, k); h.position.y += jump * .55 - dip * .1; h.rotation.x += dip * .22 - watch * .22 - jump * .35; P.head.rotation.x = lerp(P.head.rotation.x, dip * .5 - watch * .75, Math.max(dip, watch)); for (const n of ['al', 'ar']) P[n].rotation.x += -dip * .5 - jump * .9; P.ll.rotation.x += jump * .5; P.lr.rotation.x += jump * .5; P.w0.rotation.y += S(k * 26) * .5 * glad; g.rotation.y += S(k * 13) * .12 * glad;
    if (f > 0 && f < 1) { g.updateMatrixWorld(true); P.hand.getWorldQuaternion(upQ).invert(); o.position.add(upV.set(0, S(f * PI) * 1.05 + f * .18, .12 * S(f * PI)).applyQuaternion(upQ)); o.rotateX(f * TAU * 2); }
  },
  hunt(P, h, o, k, v, g) { // down, down, the wiggle, and gone
    v.low = hold(.1, .45, 1.3, 1.4, k); const q = hold(1.32, 1.5, 1.62, 1.85, k); h.position.y += q * .6; h.rotation.x -= q * .3; P.al.rotation.x -= q * 1.1; P.ar.rotation.x -= q * 1.1; P.ll.rotation.x += q * .9; P.lr.rotation.x += q * .9; const paw = hold(1.95, 2.1, 2.2, 2.45, k); P.ar.rotation.x = lerp(P.ar.rotation.x, -1.6, paw); P.head.rotation.x += paw * .3;
  },
  burrow(P, h, o, k, v, g) { // listens, digs at the shelf, and jumps for no reason at all
    const up = hold(.05, .3, .6, .75, k), dig = hold(.75, .85, 1.35, 1.45, k), q = hold(1.5, 1.72, 1.85, 2.1, k); h.rotation.x -= up * .75; h.position.y += up * .1 + q * .75; P.al.rotation.x += -up * .5; P.ar.rotation.x += -up * .5; for (const e of ['el', 'er']) P[e].rotation.x = lerp(P[e].rotation.x, .1, up); P.er2.rotation.x *= 1 - up; h.rotation.x += dig * .2; P.al.rotation.x += dig * (S(k * 44) * .7 - .3); P.ar.rotation.x += dig * (-S(k * 44) * .7 - .3); g.rotation.y += smooth(1.5, 2.1, k) * TAU; h.rotation.z += q * .35; P.ll.rotation.x += q * .8; P.lr.rotation.x += q * .8;
  },
  squawk(P, h, o, k, v) { // three times, each louder
    for (const [i, t] of [.15, .75, 1.35].entries()) { const q = hold(t, t + .09, t + .22, t + .42, k) * (.6 + i * .2); P.jaw.rotation.x += q * .8; P.crest.rotation.x += q * 1.1; P.head.rotation.x -= q * .45; h.position.y += q * .08; P.al.rotation.z += q * (.5 + i * .5); P.ar.rotation.z -= q * (.5 + i * .5); } const nod = hold(1.85, 1.95, 2.3, 2.5, k); P.head.rotation.x += Math.abs(S(k * 12)) * .3 * nod;
  },
  tail(P, h, o, k, v, g) { // coils it, and cracks it
    const wind = hold(.1, .55, .72, .82, k), go = hold(.76, .9, 1.2, 1.7, k); g.rotation.y += wind * .6 - go * .5; for (let i = 0; i < LINKS; i++) { const r = P[`w${i}`].rotation; r.y = lerp(r.y, .42, wind); r.y = lerp(r.y, -.34 + S(k * 30 - i) * .1, go); r.x += wind * .03 + go * .05; } P.head.rotation.y += -go * .4 + wind * .3; P.dew.scale.y = Math.max(P.dew.scale.y, go);
  },
};
