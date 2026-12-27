// The small enemies of The Way In: what grows, blinks, melts and counts inside one head.
// Same shape of entry as foes.js. The floors down there are all purple and green, so these are mostly pale, pink, yellow and orange.
import { box, sph, cyl, cap, tor, lathe, tube, taper, ext, shape, fold } from './build.js';
import { INK, WING, arc, body, both, eye, eyes, feet, flap, leap, ring, trot, wings } from './foes.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos;
const go = (v, top = 2) => Math.min(1, v.speed / top);
const hit = (e) => (e.anim === 'attack' ? 1 : 0);
/** A whole eye: the white of it, the coloured part and the hole in the middle. */
const ball = (b, x, y, z, r, c = 0x8a4ce0, rx = -.5) => {
  b.add(sph(r, 26, 18), { m: 'gloss', c: 0xfffaf0, c2: 0xe8d8ec, p: [x, y, z] });
  const n = [0, -S(rx), C(rx)], at = (q) => [x + n[0] * r * q, y + n[1] * r * q, z + n[2] * r * q];
  b.add(sph(r * .58, 22, 12), { m: 'gloss', c, p: at(.62), s: [1, 1, .76], r: [rx, 0, 0], ao: 0 });
  b.add(sph(r * .32, 16, 10), { m: 'eye', c: 0x120c1c, p: at(.93), s: [1, 1, .6], r: [rx, 0, 0], ao: 0 });
  b.add(sph(r * .1, 8, 6), { m: 'glow', c: 0xffffff, p: [x - r * .22, at(1.02)[1] + r * .24, at(1.02)[2]], ao: 0 });
};
/** A lid that closes over an eye of radius r: a part of its own, turned about x. */
const lid = (b, name, x, y, z, r, c) => b.part(name, [x, y, z]).add(sph(r * 1.07, 24, 14, 0, TAU, 0, PI / 2), { m: 'cloth', c, w: .02 });
const letter = (b, ch, z, q, c, m = 'paper') => { // letters nobody has learnt, made of a few strokes
  const L = { A: [[[-.7, -1], [0, 1]], [[0, 1], [.7, -1]], [[-.4, -.2], [.4, -.2]]], K: [[[-.55, -1], [-.55, 1]], [[-.5, 0], [.6, 1]], [[-.3, .1], [.65, -1]]], O: null, Y: [[[-.7, 1], [0, 0]], [[.7, 1], [0, 0]], [[0, 0], [0, -1]]] }[ch];
  if (!L) return b.add(tor(.72 * q, .17 * q, 24, 8), { m, c, p: [0, 0, z], ao: 0 });
  for (const [a, d] of L) b.add(taper([[a[0] * q, a[1] * q, z], [d[0] * q, d[1] * q, z]], () => .17 * q, 3, 7), { m, c, ao: 0 });
};

export const MINDFOES = {
  // ================================================================ the fire circle
  spark: { R: .48, H: 1.2, scrap: 'glass', col: 0xffe27a, // the first thing that will not keep still
    make(k) {
      const b = k.part('body', [0, .5, 0]);
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, l = i & 1 ? .62 : .8; b.add(taper([[C(a) * .2, S(a) * .2, 0], [C(a) * l, S(a) * l, 0]], (t) => .17 * (1 - t) + .015, 5, 8), { m: 'gloss', c: 0xffe27a, c2: 0xf49a3c }); }
      b.add(sph(.34, 20, 14), { m: 'gloss', c: 0xfff0b0 }); eyes(b, .13, .07, .3, .07, -.2); b.add(tube([[-.08, -.1, .32], [0, -.14, .33], [.08, -.1, .32]], .02, 6, 5), { m: 'felt', c: INK });
      feet(k, .16, 0x8a4a34, .1);
    }, anim(v, e) { trot(v, e, .56, 1); v.parts.body.rotation.z += S(v.time * 5) * .16; v.parts.body.rotation.x = -.35; } },

  // ================================================================ the Mushroom Forest
  sporeling: { R: .5, H: 1.35, scrap: 'stuff', col: 0xff8f7a,
    make(k) {
      const b = k.part('body', [0, .1, 0]);
      b.add(lathe([[0, .02], [.26, .04], [.29, .24], [.2, .6], [.17, .8], [0, .82]], 22), { c: 0xfff0d4, c2: 0xe4c8a4 }); eyes(b, .1, .42, .24, .055, -.2); both((s) => b.add(sph(.045, 8, 6), { c: 0xffa48c, p: [s * .19, .34, .2], s: [1, .7, .4] }));
      const h = b.part('cap', [0, .74, 0], [.16, 0, 0]); h.add(lathe([[0, .42], [.24, .38], [.46, .22], [.58, 0], [.56, -.07], [.4, -.02], [.14, .02]], 30), { m: 'gloss', c: 0xff8068, c2: 0xd84c6c });
      for (const [a, r, q] of [[.4, .22, .1], [1.9, .3, .08], [3.1, .26, .09], [4.4, .3, .075], [5.4, .14, .06], [1.1, .44, .06], [2.6, .46, .055], [5.6, .45, .06]]) h.add(sph(q, 10, 7), { c: 0xfff6e4, p: [S(a) * r, .43 - r * r * 1.15, C(a) * r], s: [1, .4, 1] });
      ring(18, (a) => h.add(box(.012, .03, .34, .004, 1), { c: 0xffd8b8, p: [S(a) * .34, -.025, C(a) * .34], r: [0, a, 0] })); feet(k, .15, 0xe4c8a4, .13);
    }, anim(v, e, t) { trot(v, e, .1); v.parts.cap.rotation.z = S(v.walk * 2.2 - .6) * .13 * go(v); v.parts.cap.scale.y = 1 + S(t * 3) * .04 - v.strike * .3; } },

  glowmoth: { R: .52, H: .8, scrap: 'paper', col: 0xffe8b0,
    make(k) {
      const b = k.part('body', [0, .06, 0]); b.add(taper([[0, 0, .34], [0, .03, .1], [0, 0, -.14]], (t) => .13 + S(t * PI) * .05, 10, 12), { c: 0xfff2dc, w: .06 }); b.add(sph(.2, 16, 12), { m: 'glow', c: 0xffd878, p: [0, -.02, -.34], s: [.9, .9, 1.25], ao: 0 }); for (const z of [-.24, -.36, -.48]) b.add(tor(.19 - (z < -.4 ? .05 : 0), .018, 14, 5), { m: 'brass', c: 0xb8743c, p: [0, -.02, z] });
      eyes(b, .1, .09, .38, .065, -.6); both((s) => b.add(taper([[s * .06, .1, .38], [s * .2, .2, .58], [s * .34, .18, .66]], (t) => .022 + S(t * PI) * .02, 6, 5), { c: 0xffc890 }));
      const V = [[0, 0, .24], [.62, .1, .46], [1.05, .04, .12], [.8, .05, -.24], [.12, 0, -.2], [.5, .11, .08]]; wings(k, V, WING, 0xffeccc, .08, 0); both((s) => { const w = k.part(s > 0 ? 'wl' : 'wr'); w.add(cyl(.13, .13, .02, 14), { m: 'paper', c: 0xff9c78, p: [s * .66, .115, .12] }); w.add(cyl(.065, .065, .03, 12), { m: 'felt', c: 0x4a2a5c, p: [s * .66, .12, .12] }); });
    }, anim(v, e) { flap(v, e, 9, .55); } },

  puffer: { R: .58, H: 1.15, scrap: 'stuff', col: 0xfff0c0, // it holds its breath, and then it does not
    make(k) {
      const b = k.part('body', [0, .52, 0]); b.add(sph(.5, 26, 18), { c: 0xfff2cc, c2: 0xe8b47c, s: [1, .94, 1], w: .04 });
      for (let i = 0; i < 26; i++) { const y = 1 - (i + .5) / 26 * 1.7, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4; if (S(a) * r < .9 || y > .45) b.add(cyl(.0, .06, .15, 6), { c: 0xff9a64, p: [C(a) * r * .53, y * .5, S(a) * r * .53], r: [S(a) * r * 1.5, 0, -C(a) * r * 1.5] }); }
      eyes(b, .15, .16, .43, .08, -.4); b.add(tor(.07, .032, 14, 7), { c: 0xd8605c, p: [0, -.02, .5] }); b.add(cyl(.11, .14, .09, 14), { c: 0xb87848, p: [0, .5, 0] }); b.add(sph(.075, 10, 6), { m: 'felt', c: 0x5c3448, p: [0, .54, 0], s: [1, .4, 1] }); feet(k, .2, 0xc88858, .13);
    }, anim(v, e, t) { trot(v, e, .52); const a = e.attackT || 0, q = 1 + a * .42 + S(t * 40) * .02 * a - v.strike * .3; v.parts.body.scale.set(q, q, q); v.lean.scale.set(1, 1, 1); } },

  // ================================================================ the Breathing Garden
  bud: { R: .5, H: 1.4, scrap: 'paper', col: 0xffb8a0,
    make(k) {
      const b = k.part('body', [0, .1, 0]); b.add(lathe([[0, 0], [.2, .02], [.24, .2], [.12, .42], [0, .44]], 18), { c: 0xd8e88c, c2: 0x9cc05c }); eyes(b, .09, .24, .19, .05, -.1);
      const h = b.part('petals', [0, .42, 0]); for (let j = 0; j < 2; j++) ring(6, (a, i) => h.add(taper([[S(a + j * .5) * .1, 0, C(a + j * .5) * .1], [S(a + j * .5) * (.4 - j * .1), .3, C(a + j * .5) * (.4 - j * .1)], [S(a + j * .5) * .05, .8 + j * .08, C(a + j * .5) * .05]], (t) => .17 * S(t * PI) + .03, 10, 8), { m: 'cloth', c: j ? 0xfff0dc : i & 1 ? 0xffb89c : 0xffa088, c2: 0xffe4c8 }));
      ring(5, (a) => h.add(taper([[S(a) * .08, -.02, C(a) * .08], [S(a) * .36, .06, C(a) * .36], [S(a) * .52, -.08, C(a) * .52]], (t) => .09 * (1 - t) + .015, 6, 6), { c: 0xb8d870 })); feet(k, .15, 0x9cc05c, .12);
    }, anim(v, e, t) { trot(v, e, .1); const o = 1 + (e.attackT || 0) * .3 + v.strike * .35 + S(t * 2.4) * .04; v.parts.petals.scale.set(o, 2 - o, o); v.parts.petals.rotation.z = S(v.walk * 2.2) * .1 * go(v); } },

  petalwing: { R: .52, H: .8, scrap: 'paper', col: 0xffa470,
    make(k) {
      const b = k.part('body', [0, .06, 0]); b.add(taper([[0, 0, .3], [0, .04, 0], [0, 0, -.46]], (t) => .1 * (1 - t * .6) + .02, 10, 9), { c: 0xb4cc5c }); b.add(sph(.15, 14, 10), { c: 0xfff0b8, p: [0, .05, .32] }); ring(9, (a) => b.add(sph(.05, 8, 6), { c: 0xffc040, p: [S(a) * .15, .05 + C(a) * .15, .3] })); eyes(b, .07, .09, .45, .05, -.5);
      both((s) => { const w = k.part(s > 0 ? 'wl' : 'wr', [s * .06, .08, 0]); for (const [a, l, c] of [[.95, .98, 0xffa470], [1.6, .86, 0xffc490], [2.25, .66, 0xffe0b4]]) { w.add(taper([[0, 0, 0], [s * S(a) * l * .55, .06, C(a) * l * .55], [s * S(a) * l, .02, C(a) * l]], (t) => .2 * S(Math.min(1, t * .9 + .08) * PI) + .02, 10, 8), { m: 'cloth', c, s: [1, .3, 1] }); w.stitch([[s * S(a) * .1, .06, C(a) * .1], [s * S(a) * l * .8, .07, C(a) * l * .8]], 5, { len: .07, w: .016, c: 0xd85c50 }); } });
    }, anim(v, e) { flap(v, e, 10, .62); } },

  seedpod: { R: .55, H: 1.35, scrap: 'wood', col: 0xffc85c,
    make(k) {
      const b = k.part('body', [0, .08, 0]); b.add(lathe([[0, 0], [.16, .02], [.44, .26], [.5, .56], [.38, .86], [.2, .96], [.2, 1.02], [0, 1.02]], 10), { m: 'cloth', c: 0xffcc68, c2: 0xd87c3c, flat: true });
      ring(9, (a) => { b.add(taper([[S(a) * .12, .99, C(a) * .12], [S(a) * .36, 1.04, C(a) * .36], [S(a) * .42, 1.14, C(a) * .42]], (t) => .055 * (1 - t * .5), 5, 6), { c: 0xb8643c }); b.add(sph(.05, 8, 6), { m: 'felt', c: 0x5a2c44, p: [S(a) * .28, .92, C(a) * .28] }); }); eyes(b, .16, .6, .44, .08, -.1); b.add(tube([[-.12, .4, .47], [0, .34, .5], [.12, .4, .47]], .026, 8, 5), { m: 'felt', c: INK });
      const l = k.part('stalk'); l.add(taper([[0, .12, 0], [0, 0, 0]], (t) => .1 + t * .1, 4, 10), { c: 0x9cc05c });
    }, anim(v, e, t) { const up = leap(v, e); v.parts.body.rotation.z = S(t * 3) * .05; v.parts.body.rotation.y = up * 1.6; v.parts.body.position.y = .08 + Math.abs(S(v.walk * 1.6)) * .16 * go(v); } },

  snapper: { R: .58, H: 1.5, scrap: 'stuff', col: 0xc8ec70, // it has been waiting for something to land on it
    make(k) {
      const b = k.part('body', [0, .06, 0]); ring(5, (a) => b.add(taper([[0, .1, 0], [S(a) * .34, .16, C(a) * .34], [S(a) * .6, .02, C(a) * .6]], (t) => .13 * (1 - t) + .02, 7, 7), { c: 0x94c850, s: [1, .8, 1] })); b.add(taper([[0, .1, 0], [0, .4, -.16], [0, .72, -.08]], (t) => .1 - t * .02, 8, 9), { c: 0xb4dc64 });
      const h = b.part('head', [0, .78, -.06]); const jaw = (name, c, up) => { const j = h.part(name, [0, 0, -.1]); j.add(sph(.44, 24, 12, 0, TAU, 0, PI / 2), { m: 'cloth', c, p: [0, 0, .36], s: [1, .52 * up, 1.1] }); j.add(cyl(.43, .43, .03, 24), { m: 'gloss', c: 0xff6c94, p: [0, .01 * up, .36], s: [1, 1, 1.08] }); for (let i = 0; i < 11; i++) { const a = -1.45 + i * .29; j.add(taper([[S(a) * .42, 0, .36 + C(a) * .46], [S(a) * .5, -.2 * up, .36 + C(a) * .55]], (t) => .032 * (1 - t) + .006, 3, 5), { c: 0xfffbe4 }); } return j; };
      const u = jaw('ju', 0xc8ec70, 1); eyes(u, .17, .24, .5, .08, -.7); jaw('jd', 0xa4d058, -1);
    }, anim(v, e, t) { body(v, e); const a = e.attackT || 0, o = .16 + a * .75 + S(t * 3) * .04 - v.strike * .2, p = v.parts; p.ju.rotation.x = -o; p.jd.rotation.x = o * .5; p.head.rotation.z = S(t * 1.8) * .12 * (1 - a); p.head.position.z = -.06 - a * .18 + v.strike * .3; p.body.position.y = .06 + Math.abs(S(v.walk * 2)) * .08 * go(v); } },

  // ================================================================ the River Of Eyes
  blinker: { R: .5, H: 1.15, scrap: 'stuff', col: 0xfff4e4,
    make(k) {
      const b = k.part('body', [0, .56, 0]); ball(b, 0, 0, 0, .46, 0xff8a3c, -.55); lid(b, 'lid', 0, 0, 0, .46, 0xf0709c); b.add(sph(.49, 22, 10, 0, TAU, 2.2, .95), { m: 'cloth', c: 0xf0709c });
      feet(k, .18, 0xd04c80, .13);
    }, anim(v, e, t) { trot(v, e, .56); const b = S(t * .9 + v.seed * 9) > .985 ? 1 : 0; v.bl = (v.bl || 0) + (Math.max(b, v.strike) - (v.bl || 0)) * .4; v.parts.lid.rotation.x = -1.15 + v.bl * 1.6 + (e.attackT || 0) * .5; } },

  tear: { R: .48, H: .95, scrap: 'glass', col: 0xb8f0ff,
    make(k) {
      const b = k.part('body', [0, .1, 0]); b.add(lathe([[0, -.32], [.2, -.29], [.34, -.12], [.34, .06], [.22, .32], [.08, .58], [0, .72]], 26), { m: 'gloss', c: 0xc8f4ff, c2: 0x6cb8f0 }); b.add(sph(.075, 10, 8), { m: 'glow', c: 0xffffff, p: [-.14, .14, .24], s: [.7, 1.2, .5], ao: 0 }); eyes(b, .11, -.02, .32, .06, -.2); b.add(tube([[-.07, -.16, .31], [0, -.12, .33], [.07, -.16, .31]], .02, 6, 5), { m: 'felt', c: INK });
      wings(k, [[0, 0, .1], [.34, .12, .16], [.72, .06, -.04], [.6, .04, -.2], [.06, 0, -.12], [.36, .13, -.02]], WING, 0xffffff, .12, -.05);
    }, anim(v, e, t) { flap(v, e, 13, .5); v.parts.body.rotation.x = -.35; v.parts.body.scale.y = 1 + S(t * 6) * .05 + (e.attackT || 0) * .2; } },

  lash: { R: .6, H: .95, scrap: 'thread', col: 0xffb0c8, // shut tight, and running
    make(k) {
      const b = k.part('body', [0, .44, 0]); b.add(sph(.52, 26, 16), { m: 'cloth', c: 0xffb4cc, c2: 0xd8608c, s: [1.05, .72, 1.05], w: .02 }); b.stitch(arc(12, (t) => [(t - .5) * .96, .02 - S(t * PI) * .12, .5 - Math.abs(t - .5) * .55]), 11, { len: .09, w: .03, c: 0x5c2448 });
      for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, x = u * .5; b.add(taper([[x, -.02, .52 - u * u * .24], [x * 1.3, .02, .76 - u * u * .26], [x * 1.55, .24, .88 - u * u * .3]], (t) => .055 * (1 - t) + .01, 8, 6), { m: 'felt', c: 0x3c1c40 }); }
      both((s) => { b.add(taper([[s * .12, .34, .22], [s * .34, .44, .16], [s * .52, .36, .06]], (t) => .055 * S(t * PI) + .02, 7, 6), { m: 'felt', c: 0x3c1c40 }); for (const [n, z] of [['a', .2], ['b', -.05], ['c', -.3]]) k.part(`${n}${s > 0 ? 'l' : 'r'}`, [s * .42, .3, z]).add(taper([[0, 0, 0], [s * .2, .04, 0], [s * .28, -.27, 0]], (t) => .05 - t * .02, 6, 6), { m: 'felt', c: 0x3c1c40 }); });
    }, anim(v, e) { body(v, e); v.lean.rotation.x += hit(e) * .16; const w = v.walk * 3; for (const [n, o] of [['al', 0], ['br', 0], ['cl', 0], ['ar', PI], ['bl', PI], ['cr', PI]]) { v.parts[n].rotation.y = S(w + o) * .5 * go(v); v.parts[n].position.y = .3 + Math.max(0, C(w + o)) * .1 * go(v); } } },

  stare: { R: .55, H: 1.2, scrap: 'metal', col: 0xffe8c0,
    make(k) {
      const b = k.part('body', [0, .2, 0]); b.add(cyl(.34, .24, .62, 24), { m: 'brass', c: 0xf0b45c, p: [0, .1, -.16], r: [PI / 2, 0, 0] }); for (const z of [-.44, -.16, .12]) b.add(tor(z > 0 ? .35 : z < -.3 ? .25 : .3, .045, 24, 7), { m: 'brass', c: 0xffdc90, p: [0, .1, z] }); ball(b, 0, .1, .18, .3, 0x34b48c, 0); lid(b, 'lid', 0, .1, .18, .32, 0xf08850);
      const f = b.part('fins', [0, .1, -.46]); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; f.add(taper([[S(a) * .06, C(a) * .06, 0], [S(a) * .3, C(a) * .3, -.2], [S(a) * .24, C(a) * .24, -.56]], (t) => .07 * (1 - t) + .015, 9, 6), { m: 'cloth', c: 0xffa878 }); }
    }, anim(v, e, t) { body(v, e, .4); const a = e.attackT || 0; v.lean.position.y = S(t * 2.2) * .1; v.parts.lid.rotation.x = -.7 - a * .8; v.parts.fins.rotation.z = t * 1.2; v.parts.body.rotation.x = -.12 + a * .2; } },

  // ================================================================ the Hall Of Mirrors
  shard: { R: .46, H: 1.35, scrap: 'glass', col: 0xffd0e4,
    make(k) {
      const b = k.part('body', [0, .14, 0]); for (const [pts, x, z, r, c] of [[[[0, 0], [.3, .28], [.2, .98], [-.04, 1.24], [-.26, .6]], 0, 0, 0, 0xffd4e8], [[[0, 0], [.18, .2], [.08, .72], [-.16, .4]], .27, -.08, -.42, 0xfff4d8], [[[0, 0], [.14, .3], [0, .66], [-.16, .26]], -.25, -.07, .46, 0xffb0cc]]) b.add(ext(shape(pts), .13, .035, 4), { m: 'gloss', c, p: [x, 0, z], r: [-.12, 0, r], flat: true });
      eyes(b, .1, .5, .16, .065, -.15); b.add(box(.2, .03, .03, .01), { m: 'felt', c: INK, p: [0, .32, .13], r: [0, 0, .12] }); feet(k, .13, 0xd87ca4, .11);
    }, anim(v, e) { trot(v, e, .14, 1.1); } },

  glint: { R: .5, H: .8, scrap: 'glass', col: 0xfff4c0,
    make(k) {
      const b = k.part('body', [0, .1, 0], [-.9, 0, 0]); const st = (r, i, n = 8, o = 0) => Array.from({ length: n }, (_, q) => { const a = q / n * TAU + o, l = q & 1 ? i : r; return [S(a) * l, C(a) * l]; });
      b.add(ext(shape(st(.68, .19)), .11, .03, 4), { m: 'paper', c: 0xffcf5c, flat: true }); b.add(ext(shape(st(.42, .15, 8, PI / 4)), .09, .03, 4), { m: 'paper', c: 0xff8cb4, flat: true }); b.add(sph(.17, 16, 12), { m: 'cloth', c: 0xfff0d0, p: [0, 0, .06], s: [1, 1, .6] }); eyes(b, .07, .02, .15, .045);
      both((s) => k.part(s > 0 ? 'wl' : 'wr', [s * .1, .04, -.08]).add(fold([[0, 0, .08], [s * .34, .1, .1], [s * .62, .03, -.1], [s * .1, 0, -.12]], [[0, 1, 3], [1, 2, 3]]), { m: 'paper', c: 0xffffff }));
    }, anim(v, e, t) { flap(v, e, 15, .7); v.parts.body.rotation.z = S(t * 2.4) * .5; const q = 1 + S(t * 9) * .07 + (e.attackT || 0) * .25; v.parts.body.scale.set(q, q, 1); } },

  handglass: { R: .58, H: 1.7, scrap: 'glass', col: 0xffc86c, // it holds itself up to you
    make(k) {
      const b = k.part('body', [0, .1, 0]); b.add(lathe([[0, 0], [.2, .02], [.22, .09], [.09, .18], [.075, .4], [.12, .5], [.06, .56], [0, .58]], 20), { m: 'brass', c: 0xffc868, c2: 0xc87c40 });
      b.add(sph(.54, 32, 20), { m: 'brass', c: 0xffc868, c2: 0xd08444, p: [0, 1.04, -.03], s: [.92, 1.08, .24] }); b.add(tor(.46, .07, 36, 8), { m: 'brass', c: 0xffe09c, p: [0, 1.04, .07], s: [.94, 1.1, 1] }); b.add(sph(.43, 28, 14), { m: 'gloss', c: 0xe8f8ff, c2: 0xb0ccf0, p: [0, 1.04, .07], s: [.94, 1.1, .16] });
      eyes(b, .15, 1.12, .15, .07, 0); both((s) => { b.add(taper([[s * .07, 1.26, .15], [s * .17, 1.31, .15], [s * .27, 1.24, .14]], () => .02, 6, 5), { m: 'felt', c: INK }); b.add(sph(.045, 8, 6), { c: 0xff9cb0, p: [s * .24, .98, .14], s: [1, .7, .3] }); }); b.add(sph(.06, 10, 7), { c: 0xf04c74, p: [0, .9, .15], s: [1.1, .7, .5] });
      ring(5, (a, i) => { const q = (i - 2) * .32; b.add(sph(.09, 12, 8), { m: 'brass', c: 0xffe8b4, p: [S(q) * .54, 1.04 + C(q) * .62, 0], s: [1, 1, .6] }); }); feet(k, .15, 0xb86c38, .12);
    }, anim(v, e, t) { trot(v, e, .1); v.parts.body.rotation.y = S(t * 1.4) * .22 * (1 - (e.attackT || 0)); } },

  twirl: { R: .55, H: 1.65, scrap: 'thread', col: 0xffa8c4, // very well brought up, and smiling the whole time
    make(k) {
      const b = k.part('body', [0, .05, 0]); b.add(lathe([[0, .0], [.56, .02], [.58, .08], [.44, .24], [.24, .5], [.13, .7], [.16, .86], [.1, .98], [0, 1]], 30), { m: 'cloth', c: 0xffa8c4, c2: 0xe8688c, w: .02 }); ring(12, (a) => b.add(taper([[S(a) * .16, .66, C(a) * .16], [S(a) * .4, .3, C(a) * .4], [S(a) * .6, .05, C(a) * .6]], (t) => .02 + t * .045, 6, 6), { m: 'cloth', c: 0xfff0e8 }));
      b.add(sph(.24, 22, 16), { m: 'paper', c: 0xfffaf0, p: [0, 1.2, .02], s: [.95, 1.08, .9] }); both((s) => { b.add(tube([[s * .045, 1.24, .235], [s * .1, 1.275, .225], [s * .16, 1.24, .19]], .02, 7, 5), { m: 'felt', c: INK }); b.add(sph(.045, 8, 6), { c: 0xff8ca0, p: [s * .14, 1.14, .185], s: [1, .7, .4] }); }); b.add(tube([[-.09, 1.12, .205], [0, 1.07, .235], [.09, 1.12, .205]], .018, 8, 5), { m: 'felt', c: 0xc83c5c });
      b.add(sph(.26, 20, 12, 0, TAU, 0, 1.5), { m: 'thread', c: 0xf08c3c, p: [0, 1.23, -.02], r: [-.4, 0, 0] }); b.add(sph(.13, 14, 10), { m: 'thread', c: 0xf08c3c, p: [0, 1.5, -.06] }); both((s) => b.part(s > 0 ? 'al' : 'ar', [s * .13, .88, 0]).add(taper([[0, 0, 0], [s * .3, -.08, .06], [s * .5, .12, .1]], (t) => .06 - t * .02, 8, 7), { m: 'cloth', c: 0xfffaf0 }));
    }, anim(v, e, t) { body(v, e, .3); const a = e.attackT || 0; v.sp = (v.sp || 0) + (a * 14 + v.strike * 16 + .6 + go(v) * 1.6) / 60; v.parts.body.rotation.y = v.sp; v.parts.body.rotation.z = S(t * 2) * .06; const o = a + v.strike * .6; v.parts.al.rotation.z = .2 + o * .3; v.parts.ar.rotation.z = -.2 - o * .3; } },

  // ================================================================ the Room Where You Were Small
  abc: { R: .5, H: 1.1, scrap: 'wood', col: 0xff9a4c,
    make(k) {
      const b = k.part('body', [0, .56, 0]); b.add(box(.78, .78, .78, .09), { m: 'wood', c: 0xfff0cc }); for (const [r, ch, c] of [[[0, 0, 0], 'A', 0xf0603c], [[0, PI / 2, 0], 'K', 0x3c9cd8], [[0, -PI / 2, 0], 'Y', 0xf0a830], [[-PI / 2, 0, 0], 'O', 0xf0603c], [[0, PI, 0], 'K', 0xf0a830]]) { const f = b.part(`f${r}`, [0, 0, 0], r); f.add(box(.66, .66, .05, .04), { m: 'wood', c, p: [0, 0, .375] }); f.add(box(.54, .54, .05, .03), { m: 'wood', c: 0xfff6dc, p: [0, 0, .385] }); if (ch !== 'A') letter(f, ch, .41, .2, c); }
      eyes(b, .13, .08, .43, .08, 0); b.add(tube([[-.13, -.12, .43], [0, -.18, .44], [.13, -.12, .43]], .028, 8, 5), { m: 'felt', c: INK }); feet(k, .2, 0xc87c44, .13);
    }, anim(v, e) { trot(v, e, .56, 1.1); v.parts.body.rotation.x = -.18 + v.strike * .7; } },

  kite: { R: .55, H: .8, scrap: 'paper', col: 0xffb43c,
    make(k) {
      const b = k.part('body', [0, .1, 0], [-1.05, 0, 0]); const q = [[0, .74], [.56, .12], [0, -.72], [-.56, .12]]; for (let i = 0; i < 4; i++) { const n = q[(i + 1) % 4]; b.add(ext(shape([[0, .12], q[i], n]), .03, .01, 2), { m: 'paper', c: [0xffb43c, 0xf0605c, 0xffd878, 0x5cb8e0][i] }); } b.add(cap(.024, 1.4, 6), { m: 'wood', c: 0x9c6440, p: [0, 0, .03] }); b.add(cap(.024, 1.06, 6), { m: 'wood', c: 0x9c6440, p: [0, .12, .03], r: [0, 0, PI / 2] }); eyes(b, .15, .22, .06, .075); b.add(tube([[-.1, .02, .06], [0, -.04, .06], [.1, .02, .06]], .022, 7, 5), { m: 'felt', c: INK });
      const tl = b.part('tail', [0, -.7, 0]); tl.add(tube(arc(14, (t) => [S(t * 8) * .1, -t * 1, 0]), .016, 24, 5), { m: 'thread', c: 0xfff0d0 }); for (let i = 1; i < 5; i++) both((s) => tl.add(ext(shape([[0, 0], [.16, .09], [.16, -.09]].map(([x, y]) => [x * s, y])), .03, .01, 2), { m: 'cloth', c: i & 1 ? 0xf0605c : 0x5cb8e0, p: [S(i * .24 * 8) * .1, -i * .24, 0] }));
    }, anim(v, e, t) { const a = e.attackT || 0; body(v, e, .6); v.parts.body.rotation.z = S(t * 2.3) * .3 * (1 - a); v.parts.body.rotation.x = -1.05 + S(t * 3.1) * .14 + a * .5; v.parts.tail.rotation.z = S(t * 4) * .4; v.lean.position.y = S(t * 2.7) * .12 + a * .3; } },

  jackbox: { R: .55, H: 1.6, scrap: 'wood', col: 0xf0605c,
    make(k) {
      const b = k.part('body', [0, .36, 0]); b.add(box(.78, .66, .78, .06), { m: 'wood', c: 0xf0685c, c2: 0xc83c5c }); for (const y of [-.3, .3]) b.add(box(.84, .09, .84, .03), { m: 'wood', c: 0xffc850, p: [0, y, 0] }); both((s) => b.add(cyl(.15, .15, .03, 16), { m: 'paper', c: 0xfff0d0, p: [s * .16, 0, .39], r: [PI / 2, 0, 0] })); b.add(cyl(.05, .05, .26, 8), { m: 'brass', c: 0xffd078, p: [.5, 0, 0], r: [0, 0, PI / 2] }); b.add(sph(.08, 10, 8), { m: 'gloss', c: 0xffc850, p: [.62, .14, 0] }); b.add(box(.78, .05, .78, .02), { m: 'wood', c: 0xffc850, p: [0, .62, -.52], r: [1.25, 0, 0] });
      const j = b.part('jack', [0, .3, 0]); j.add(tube(arc(40, (t) => [C(t * TAU * 4) * .17, t * .5, S(t * TAU * 4) * .17]), .032, 80, 6), { m: 'steel', c: 0xf0f0fc }); j.add(sph(.29, 22, 16), { m: 'cloth', c: 0xfff0dc, p: [0, .7, 0] }); eyes(j, .11, .76, .25, .06, -.2); j.add(sph(.075, 12, 9), { m: 'gloss', c: 0xf04848, p: [0, .68, .29] }); j.add(tube([[-.15, .62, .24], [0, .53, .27], [.15, .62, .24]], .026, 9, 5), { m: 'felt', c: 0xc83048 });
      both((s) => { j.add(taper([[s * .1, .9, 0], [s * .38, 1.12, 0], [s * .56, .88, .04]], (t) => .15 * (1 - t) + .03, 10, 9), { c: s > 0 ? 0x5cb8e0 : 0xffc850 }); j.add(sph(.065, 9, 7), { m: 'brass', c: 0xffd878, p: [s * .57, .84, .05] }); }); ring(9, (a, i) => j.add(sph(.075, 8, 6), { c: i & 1 ? 0xffc850 : 0x5cb8e0, p: [S(a) * .21, .47, C(a) * .21], s: [1, .5, 1] }));
    }, anim(v, e, t) { const up = leap(v, e), a = e.attackT || 0, j = v.parts.jack; j.scale.y = 1 - a * .55 + up * .35 + v.strike * .4 + S(t * 6) * .05; j.rotation.z = S(t * 4) * .16; j.rotation.x = S(t * 3.1) * .1; v.parts.body.position.y = .36 + Math.abs(S(v.walk * 1.7)) * .15 * go(v); } },

  dresser: { R: .95, H: 2, scrap: 'wood', col: 0xe8a468, // it was much taller then
    make(k) {
      const b = k.part('body', [0, .22, 0]); b.add(box(1.5, 1.4, .95, .08), { m: 'wood', c: 0xe0985c, c2: 0xa85c44, p: [0, .78, 0] }); b.add(box(1.64, .12, 1.08, .05), { m: 'wood', c: 0xffc48c, p: [0, 1.52, 0] }); both((s) => { for (const z of [.34, -.34]) b.add(cyl(.1, .05, .3, 10), { m: 'wood', c: 0xa85c44, p: [s * .6, -.02, z] }); });
      [1.22, .78, .34].forEach((y, i) => { const d = b.part(`d${i}`, [0, y, .44]); d.add(box(1.28, .36, .16, .04), { m: 'wood', c: 0xffd4a0, c2: 0xe8a468 }); d.add(box(1.16, .3, .5, .02), { m: 'felt', c: 0x3c2438, p: [0, 0, -.28] }); if (i) both((s) => d.add(sph(.065, 12, 9), { m: 'brass', c: 0xffe098, p: [s * .34, 0, .11] })); else { both((s) => { d.add(sph(.115, 16, 12), { m: 'gloss', c: 0xfffaf0, p: [s * .3, .01, .09], s: [1, 1, .6] }); eye(d, s * .28, 0, .16, .06); }); } });
      b.add(taper([[-.3, .38, .66], [0, .3, .84], [.24, .06, .82], [.3, -.14, .74]], (t) => .11 - t * .03, 12, 9), { m: 'cloth', c: 0xff7c98 }); b.add(sph(.2, 16, 12), { c: 0xffe0b0, p: [-.42, 1.76, -.1] }); both((s) => b.add(sph(.08, 10, 8), { c: 0xffe0b0, p: [-.42 + s * .15, 1.92, -.1] })); b.add(cyl(.18, .14, .3, 14), { m: 'gloss', c: 0x5cb8e0, p: [.4, 1.72, -.05] });
    }, anim(v, e, t) { body(v, e, .5); const p = v.parts, a = e.attackT || 0, w = v.walk * 1.8, g = go(v, 1.5); p.body.rotation.z = S(w) * .07 * g; p.body.position.y = .22 + Math.abs(S(w)) * .07 * g; for (let i = 0; i < 3; i++) p[`d${i}`].position.z = .44 + Math.max(0, S(w + i * 2)) * .1 * g + a * (.16 + i * .1) - v.strike * .1; } },

  // ================================================================ the Melting City
  dribble: { R: .5, H: 1.15, scrap: 'stuff', col: 0xffd24a,
    make(k) {
      const b = k.part('body'); b.add(lathe([[0, 0], [.52, .01], [.56, .08], [.4, .18], [.3, .4], [.24, .7], [.14, .96], [0, 1.02]], 26), { m: 'gloss', c: 0xffdc5c, c2: 0xf08c34 }); for (const [a, r, q] of [[.5, .52, .13], [2.2, .55, .1], [3.6, .5, .14], [5.1, .55, .11]]) b.add(sph(q, 12, 8), { m: 'gloss', c: 0xf49c3c, p: [S(a) * r, .06, C(a) * r], s: [1, .55, 1] }); b.add(taper([[.1, .92, 0], [.26, .86, .06], [.32, .62, .1]], (t) => .07 + t * .02, 7, 8), { m: 'gloss', c: 0xffe88c });
      both((s) => { b.add(sph(.1, 14, 10), { m: 'gloss', c: 0xffffff, p: [s * .12, .66 - (s > 0 ? .06 : 0), .2] }); eye(b, s * .12, .66 - (s > 0 ? .06 : 0), .28, .05); }); b.add(sph(.08, 12, 8), { m: 'felt', c: 0x6c2c34, p: [0, .42, .27], s: [1.1, 1.3, .5] });
    }, anim(v, e, t) { body(v, e); const q = S(v.walk * 2.4) * .16 * go(v) + S(t * 3) * .03; v.parts.body.scale.set(1 - q * .5, 1 + q, 1 - q * .5); v.parts.body.rotation.z = S(t * 2.2) * .07; } },

  neon: { R: .55, H: .8, scrap: 'glass', col: 0xff7ad0,
    make(k) {
      const P = 0xff8cd8, Y = 0xffe878, b = k.part('body', [0, .06, 0]); b.add(tube([[0, 0, -.5], [-.16, .05, -.1], [-.12, .08, .26], [0, .1, .44], [.12, .08, .26], [.16, .05, -.1], [0, 0, -.5]], .042, 40, 7), { m: 'glow', c: P, ao: 0 }); b.add(sph(.12, 14, 10), { m: 'felt', c: 0x3c2058, p: [0, .06, .1], s: [1.2, .8, 2.6] }); b.add(taper([[0, .1, .42], [0, .06, .68]], (t) => .075 * (1 - t) + .01, 4, 7), { m: 'glow', c: Y, ao: 0 }); eyes(b, .07, .17, .3, .045, -.8); both((s) => b.add(tube([[0, 0, -.46], [s * .16, .02, -.72]], .032, 6, 6), { m: 'glow', c: Y, ao: 0 }));
      both((s) => { const w = k.part(s > 0 ? 'wl' : 'wr', [s * .12, .08, 0]); w.add(tube([[0, 0, .18], [s * .46, .12, .24], [s * .98, .04, -.12], [s * .6, .06, -.12], [s * .56, .05, -.3], [s * .28, .04, -.18], [0, 0, -.2]], .038, 44, 7), { m: 'glow', c: P, ao: 0 }); w.add(tube([[s * .1, .03, .06], [s * .44, .08, .08], [s * .7, .05, -.04]], .026, 14, 6), { m: 'glow', c: Y, ao: 0 }); });
    }, anim(v, e) { flap(v, e, 10, .62); } },

  taxi: { R: .72, H: 1.05, scrap: 'metal', col: 0xffc830, // left out too long in the warm
    make(k) {
      const b = k.part('body', [0, .3, 0]); b.add(taper([[0, .14, .84], [0, .24, .4], [0, .2, -.3], [0, .1, -.84]], (t) => .4 + S(t * PI) * .08, 18, 18), { m: 'gloss', c: 0xffce3c, c2: 0xf08c28, s: [1.15, .8, 1] }); b.add(sph(.42, 22, 14), { m: 'gloss', c: 0xffdc68, p: [.05, .5, -.1], s: [1, .72, 1.1], r: [0, 0, -.12] }); b.add(sph(.4, 20, 12), { m: 'felt', c: 0x3c2454, p: [.05, .49, .02], s: [.86, .56, 1.06], r: [0, 0, -.12] }); b.add(box(.34, .16, .18, .05), { m: 'glow', c: 0xfff4c8, p: [.1, .85, -.1], r: [0, 0, -.2], ao: 0 });
      both((s) => { b.add(sph(.13, 14, 10), { m: 'glow', c: 0xfff4c8, p: [s * .25, .2 - (s > 0 ? .07 : 0), .84], s: [1, 1.15, .6], ao: 0 }); eye(b, s * .24, .2 - (s > 0 ? .07 : 0), .93, .055); for (let i = 0; i < 6; i++) b.add(box(.02, .1, .1, .005, 1), { m: 'felt', c: i & 1 ? 0xffffff : 0x2c1c30, p: [s * .5, .2, -.42 + i * .13] }); b.add(lathe([[0, -.3], [.07, -.24], [.05, .0], [.02, .14]], 9), { m: 'gloss', c: 0xf08c28, p: [s * .45, .0, s * .2] }); }); b.add(tube([[-.2, .0, .88], [0, -.05, .92], [.2, -.02, .87]], .035, 9, 6), { m: 'steel', c: 0xf4f0f8 });
      for (const [n, x, z] of [['w0', 1, .46], ['w1', -1, .46], ['w2', 1, -.46], ['w3', -1, -.46]]) { const w = k.part(n, [x * .44, .2, z]); w.add(cyl(.22, .22, .15, 18), { m: 'felt', c: 0x2c1c30, r: [0, 0, PI / 2], s: [1, .9, 1] }); w.add(box(.17, .26, .07, .02, 1), { m: 'steel', c: 0xf4f0f8 }); }
    }, anim(v, e, t) { body(v, e, .6); for (const n of ['w0', 'w1', 'w2', 'w3']) v.parts[n].rotation.x = v.walk * 2.6 + (e.attackT || 0) * t * 12; const q = S(t * 5 + v.walk) * .06; v.parts.body.scale.set(1 - q, 1 + q, 1 + hit(e) * .2); v.parts.body.rotation.z = S(t * 2.4) * .05; } },

  lamppost: { R: .55, H: 1.95, scrap: 'metal', col: 0xffe08c,
    make(k) {
      const b = k.part('body', [0, .04, 0]); b.add(lathe([[0, 0], [.36, .01], [.38, .1], [.2, .2], [.13, .42], [0, .44]], 18), { m: 'steel', c: 0x5cc8b8, c2: 0x3c7c8c }); eyes(b, .09, .26, .2, .055, 0);
      const h = b.part('neck', [0, .38, 0]); h.add(taper([[0, 0, 0], [0, .62, -.16], [0, 1.16, .06], [0, 1.2, .5], [0, .94, .66]], (t) => .085 - t * .025, 26, 9), { m: 'steel', c: 0x5cc8b8, c2: 0x8ce0cc }); h.add(cyl(.09, .3, .2, 18), { m: 'steel', c: 0x3c7c8c, p: [0, .9, .68], r: [.3, 0, 0] }); h.add(sph(.21, 18, 14), { m: 'glow', c: 0xffe48c, p: [0, .76, .72], s: [1, 1.2, 1], ao: 0 }); h.add(lathe([[0, -.22], [.05, -.16], [.03, .04]], 9), { m: 'glow', c: 0xffd060, p: [.09, .56, .74], ao: 0 });
    }, anim(v, e, t) { body(v, e, .4); const a = e.attackT || 0, n = v.parts.neck; n.rotation.y = a * -1.1 + v.strike * 2.2; n.rotation.x = S(t * 1.8) * .08 + v.strike * .3; n.rotation.z = S(t * 1.3) * .1 * (1 - a); const w = v.walk * 2; v.parts.body.position.y = .04 + Math.abs(S(w)) * .13 * go(v); v.parts.body.rotation.z = S(w) * .1 * go(v); } },

  // ================================================================ the Endless Stairs
  footstep: { R: .5, H: .95, scrap: 'stuff', col: 0xf08c50, // heard behind you every night, and never seen
    make(k) {
      const b = k.part('body', [0, .1, 0]); b.add(taper([[0, .1, -.42], [0, .16, 0], [0, .1, .52]], (t) => .24 + S(t * 2.6) * .05, 16, 16), { m: 'gloss', c: 0xf0905c, c2: 0xc85c3c, s: [1, .95, 1] }); b.add(box(.52, .08, 1.18, .035), { m: 'felt', c: 0x4c2434, p: [0, -.04, .04] }); b.add(box(.44, .16, .32, .04), { m: 'felt', c: 0x4c2434, p: [0, -.02, -.38] }); b.add(taper([[0, .2, -.26], [0, .46, -.3], [0, .7, -.28]], (t) => .23 + t * .03, 8, 16), { m: 'gloss', c: 0xf0905c }); b.add(tor(.25, .05, 20, 7), { m: 'cloth', c: 0xffe4b8, p: [0, .7, -.28], r: [PI / 2, 0, 0] }); b.add(cyl(.21, .21, .04, 16), { m: 'felt', c: 0x2c1830, p: [0, .7, -.28] });
      for (let i = 0; i < 3; i++) b.add(taper([[-.15, .36 - i * .03, -.02 + i * .15], [0, .43 - i * .03, .03 + i * .15], [.15, .36 - i * .03, .08 + i * .15]], () => .026, 6, 5), { m: 'thread', c: 0xffe4b8 }); eyes(b, .1, .24, .5, .065, -.6);
    }, anim(v, e, t) { body(v, e, .8); const w = v.walk * 2.2, u = Math.max(0, S(w)) * go(v), a = e.attackT || 0; v.parts.body.position.y = .1 + u * .36 + a * .4 - v.strike * .1; v.parts.body.rotation.x = C(w) * .3 * go(v) - a * .5; if (go(v) < .2 && !a) v.parts.body.rotation.x = -Math.max(0, S(t * 6)) * .16; } },

  wingkey: { R: .5, H: .7, scrap: 'metal', col: 0xffd468,
    make(k) {
      const b = k.part('body', [0, .06, 0]); b.add(cap(.07, .76, 10), { m: 'brass', c: 0xffd878, p: [0, 0, .12], r: [PI / 2, 0, 0] }); for (const [z, l] of [[.44, .26], [.3, .18]]) b.add(box(l, .09, .09, .02), { m: 'brass', c: 0xffe49c, p: [l / 2, 0, z] }); b.add(tor(.23, .075, 26, 9), { m: 'brass', c: 0xffd878, c2: 0xe09c48, p: [0, 0, -.46], r: [PI / 2, 0, 0] }); b.add(sph(.12, 12, 9), { m: 'gloss', c: 0xff7c9c, p: [0, 0, -.46], s: [1, .7, 1] }); eyes(b, .08, .1, -.26, .05, -1);
      both((s) => { const w = k.part(s > 0 ? 'wl' : 'wr', [s * .07, .08, -.1]); for (let i = 0; i < 4; i++) { const l = .84 - i * .15, a = 1.2 + i * .32; w.add(taper([[0, 0, 0], [s * S(a) * l * .6, .07, C(a) * l * .6], [s * S(a) * l, .02, C(a) * l]], (t) => .1 * S(Math.min(1, t * .85 + .12) * PI) + .015, 7, 7), { m: 'cloth', c: i & 1 ? 0xfff0dc : 0xffffff, s: [1, .3, 1] }); } });
    }, anim(v, e) { flap(v, e, 13, .66); } },

  doorling: { R: .62, H: 1.75, scrap: 'wood', col: 0xff9468, // it does not go anywhere
    make(k) {
      const b = k.part('body', [0, .1, 0]); b.add(box(1.02, 1.52, .16, .04), { m: 'wood', c: 0xffe0b0, p: [0, .8, -.08] }); b.add(ext(shape(arc(16, (t) => [C(t * PI) * .51, S(t * PI) * .26])), .14, .03, 3), { m: 'wood', c: 0xffe0b0, p: [0, 1.53, -.08] }); b.add(sph(.07, 12, 8), { m: 'brass', c: 0xffc850, p: [0, 1.65, .02], s: [1, 1, .5] });
      b.add(box(.8, 1.36, .06, .02), { m: 'felt', c: 0x281438, p: [0, .74, 0] }); both((s) => { b.add(sph(.08, 12, 8), { m: 'glow', c: 0xfff0a0, p: [s * .13, 1.06, .04], s: [1, 1.2, .4], ao: 0 }); });
      const d = b.part('door', [-.4, .06, .05]); d.add(box(.8, 1.36, .09, .03), { m: 'wood', c: 0xff9c70, c2: 0xd85c54, p: [.4, .68, 0] }); for (const [x, y, h] of [[.22, .98, .46], [.58, .98, .46], [.22, .38, .4], [.58, .38, .4]]) d.add(box(.27, h, .05, .02), { m: 'wood', c: 0xffb890, p: [x, y, .04] }); d.add(sph(.065, 12, 9), { m: 'brass', c: 0xffe098, p: [.7, .7, .09] }); feet(k, .26, 0xa84c48, .15);
    }, anim(v, e, t) { trot(v, e, .1); const a = e.attackT || 0; v.parts.door.rotation.y = -.34 - Math.max(0, S(t * 1.7)) * .3 - a * 1.2 + v.strike * .5; } },

  minute: { R: .56, H: 1.2, scrap: 'metal', col: 0xffe0a4,
    make(k) {
      const b = k.part('body', [0, .62, 0], [-.5, 0, 0]); b.add(cyl(.5, .5, .22, 32), { m: 'brass', c: 0xffc060, c2: 0xd88040, r: [PI / 2, 0, 0] }); b.add(cyl(.43, .43, .05, 30), { m: 'paper', c: 0xfffbec, p: [0, 0, .12], r: [PI / 2, 0, 0] }); ring(12, (a, i) => b.add(box(i % 3 ? .025 : .045, i % 3 ? .06 : .1, .02, .004, 1), { m: 'felt', c: INK, p: [S(a) * .36, C(a) * .36, .15], r: [0, 0, -a] })); eyes(b, .13, .1, .16, .06); b.add(sph(.05, 10, 8), { m: 'brass', c: 0xff7c5c, p: [0, 0, .17] });
      b.part('hh', [0, 0, .18]).add(taper([[0, -.06, 0], [0, .3, 0]], (t) => .04 * (1 - t) + .012, 4, 6), { m: 'felt', c: 0xf0604c }); both((s) => { b.add(sph(.15, 14, 9, 0, TAU, 0, PI / 2), { m: 'brass', c: 0xffd888, p: [s * .3, .46, 0], r: [0, 0, -s * .56] }); const h = k.part(s > 0 ? 'al' : 'ar', [s * .46, .62, 0]); h.add(taper([[0, 0, 0], [s * .34, .02, 0], [s * .62, 0, 0]], (t) => .06 - t * .035, 7, 6), { m: 'felt', c: 0x5c3050 }); h.add(fold([[s * .5, .03, .12], [s * .86, .03, 0], [s * .5, .03, -.12]], [[0, 1, 2]]), { m: 'felt', c: 0x5c3050 }); }); feet(k, .2, 0xc87840, .12);
    }, anim(v, e, t) { trot(v, e, .62); v.parts.body.rotation.x = -.5; const a = e.attackT || 0; v.parts.hh.rotation.z = -t * (1.4 + a * 14); v.lean.rotation.y = v.strike * 6.28; for (const [n, s] of [['al', 1], ['ar', -1]]) v.parts[n].rotation.z = s * (.5 - a * .5 - v.strike * .5); } },

  // ================================================================ the Pattern
  bit: { R: .48, H: 1.1, scrap: 'glass', col: 0xffffff,
    make(k) {
      const b = k.part('body', [0, .56, 0]); b.add(sph(.4, 4, 2), { m: 'paper', c: 0xffe4b8, c2: 0xff9c70, s: [1, 1.24, 1], flat: true }); b.add(tor(.5, .035, 4, 5), { m: 'glow', c: 0xffc070, r: [PI / 2, 0, 0], ao: 0 }); eyes(b, .1, .12, .3, .07, -.4); const o = b.part('halo', [0, 0, 0]); ring(4, (a) => o.add(box(.11, .11, .11, .02), { m: 'glow', c: 0xffa870, p: [S(a) * .62, S(a * 2) * .1, C(a) * .62], r: [.6, a, .6], ao: 0 }));
    }, anim(v, e, t) { body(v, e); v.parts.halo.rotation.y = t * (1.6 + (e.attackT || 0) * 8); v.parts.body.position.y = .56 + S(t * 3) * .06 + Math.abs(S(v.walk * 2)) * .08 * go(v); } },

  glyphling: { R: .52, H: .85, scrap: 'glass', col: 0xffd0f0,
    make(k) {
      const b = k.part('body', [0, .12, 0], [-.95, 0, 0]); b.add(tor(.34, .085, 26, 8), { m: 'gloss', c: 0xfff0f8, c2: 0xff9cd0 }); b.add(taper([[0, .34, 0], [0, .72, 0]], () => .075, 4, 8), { m: 'gloss', c: 0xfff0f8 }); both((s) => b.add(taper([[0, .56, 0], [s * .3, .72, 0]], () => .06, 4, 7), { m: 'gloss', c: 0xffb8dc })); b.add(tube([[0, -.36, 0], [.02, -.56, 0], [.24, -.68, 0], [.34, -.54, 0]], .07, 14, 8), { m: 'gloss', c: 0xff9cd0 }); b.add(sph(.17, 16, 12), { m: 'gloss', c: 0xffffff, s: [1, 1, .6] }); eye(b, 0, 0, .11, .08);
      both((s) => k.part(s > 0 ? 'wl' : 'wr', [s * .3, .1, 0]).add(tube([[0, 0, .1], [s * .3, .09, .16], [s * .56, .03, 0], [s * .3, .05, -.12], [0, 0, -.06]], .035, 20, 6), { m: 'glow', c: 0xffd890, ao: 0 }));
    }, anim(v, e, t) { flap(v, e, 11, .7); v.parts.body.rotation.z = S(t * 1.7) * .4; } },

  cube: { R: .66, H: 1.45, scrap: 'glass', col: 0xffa85c, // it has been sure of this for years
    make(k) {
      const b = k.part('body', [0, .72, 0]); b.add(box(.62, .62, .62, .04), { m: 'gloss', c: 0xffb46c, c2: 0xe0606c }); const E = .52; for (const x of [1, -1]) for (const y of [1, -1]) { b.add(box(.075, .075, E * 2, .02), { m: 'steel', c: 0xfff4e4, p: [x * E, y * E, 0] }); b.add(box(.075, E * 2, .075, .02), { m: 'steel', c: 0xfff4e4, p: [x * E, 0, y * E] }); b.add(box(E * 2, .075, .075, .02), { m: 'steel', c: 0xfff4e4, p: [0, x * E, y * E] }); for (const z of [1, -1]) { b.add(sph(.075, 10, 8), { m: 'glow', c: 0xffd890, p: [x * E, y * E, z * E], ao: 0 }); b.add(taper([[x * .3, y * .3, z * .3], [x * E, y * E, z * E]], () => .025, 3, 5), { m: 'steel', c: 0xfff4e4 }); } }
      eyes(b, .13, .08, .31, .085, 0); both((s) => b.add(box(.2, .05, .05, .015), { m: 'felt', c: INK, p: [s * .14, .21, .32], r: [0, 0, s * .3] })); b.add(box(.22, .04, .04, .01), { m: 'felt', c: INK, p: [0, -.13, .32] });
    }, anim(v, e, t) { body(v, e, .7); const a = e.attackT || 0, w = v.walk * 1.6; v.parts.body.position.y = .72 + Math.abs(S(w)) * .13 * go(v); v.parts.body.rotation.z = S(w) * .14 * go(v); v.parts.body.rotation.y = S(t * 1.1) * .25 * (1 - a); } },
};
