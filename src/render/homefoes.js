// The small enemies of The Long Way Home: litter, weather, wild things and what lives on a roof.
// Same shape of entry as foes.js, which these are merged beside in models.js.
import { box, sph, cyl, cap, tor, lathe, tube, taper, ext, shape, fold } from './build.js';
import { INK, WING, arc, body, both, eye, eyes, feet, flap, leap, ring, trot, wings } from './foes.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos;
const go = (v, top = 2) => Math.min(1, v.speed / top);
const hit = (e) => (e.anim === 'attack' ? 1 : 0);
/** Cross eyebrows, for things that would otherwise look friendly. */
const brows = (b, x, y, z, c = INK, w = .16) => both((s) => b.add(cap(.026, w, 6), { m: 'felt', c, p: [s * x, y, z], r: [0, 0, PI / 2 + s * .42], ao: 0 }));
const cheeks = (b, x, y, z, c) => both((s) => b.add(sph(.065, 8, 6), { c, p: [s * x, y, z], s: [1, .7, .35] }));
/** A charge: down at the front, wheels or legs going. */
const lunge = (v, e, amt = 1) => { body(v, e, amt); v.lean.rotation.x += hit(e) * .16; };

export const HOMEFOES = {
  // ================================================================ the garden, long ago
  oddsock: { R: .5, H: 1.3, scrap: 'stuff', col: 0xc8506a, // the other one is somewhere
    make(k) {
      const b = k.part('body', [0, .1, 0]);
      b.add(taper([[0, .16, .34], [0, .12, .02], [0, .4, -.14], [0, .8, -.1], [0, 1.06, -.06]], (t) => .24 + .05 * S(t * PI) - (t < .06 ? .1 : 0), 22, 16), { c: 0xc8506a });
      for (let i = 0; i < 4; i++) b.add(tor(.275, .045, 22, 7), { c: 0xf4e6cc, p: [0, .46 + i * .15, -.13 + i * .015], r: [PI / 2 - .12, 0, 0] });
      b.add(tor(.24, .075, 22, 8), { c: 0x7c3450, p: [0, 1.08, -.06], r: [PI / 2, 0, 0] }); b.add(sph(.245, 18, 12), { c: 0x7c3450, p: [0, .17, .36], s: [1, .85, .8] });
      both((s) => b.button(.1, { p: [s * .11, .78, .16], r: [PI / 2 - .1, 0, 0], c: 0xf8ecd0, thread: INK, seg: 16 })); b.mend([-.1, .6, .16], [.1, .6, .16], 4, { len: .07, w: .014, c: 0x4a2234 });
    }, anim(v, e) { body(v, e); const w = v.walk * 1.7, h = Math.abs(S(w)) * go(v); v.parts.body.position.y = .1 + h * .24; v.parts.body.rotation.x = -h * .16; v.parts.body.rotation.z = S(w) * .1 * go(v); } },

  // ================================================================ the Lay-by
  cup: { R: .5, H: 1.35, scrap: 'paper', col: 0xe04a3c,
    make(k) {
      const b = k.part('body', [0, .12, 0]);
      b.add(lathe([[0, 0], [.3, 0], [.42, .82], [.4, .82], [.29, .06], [0, .06]], 26), { m: 'paper', c: 0xf4ece0 }); b.add(lathe([[.335, .22], [.4, .62], [.405, .62], [.34, .22]], 26), { m: 'paper', c: 0xe04a3c });
      b.add(lathe([[0, .94], [.34, .92], [.38, .86], [.46, .85], [.46, .79], [.4, .78]], 26), { m: 'gloss', c: 0xf8f6f0 }); b.add(cyl(.045, .045, .62, 10), { m: 'gloss', c: 0xe04a3c, p: [.1, 1.16, -.04], r: [.16, 0, -.22] }); for (let i = 0; i < 3; i++) b.add(cyl(.047, .047, .06, 10), { m: 'gloss', c: 0xffffff, p: [.06 + i * .035, 1 + i * .16, -.065 + i * .025], r: [.16, 0, -.22] });
      eyes(b, .13, .48, .37, .06, -.12); brows(b, .14, .6, .4); b.add(tube([[-.09, .33, .36], [0, .37, .375], [.09, .33, .36]], .018, 6, 4), { m: 'felt', c: INK });
      feet(k, .17, 0x8a2a28, .13);
    }, anim(v, e) { trot(v, e, .12); } },

  bag: { R: .55, H: 1.1, scrap: 'paper', col: 0xe8f0f4, // the kind that is never quite empty
    make(k) {
      const b = k.part('body', [0, 0, 0]), P = [[0, -.4], [.26, -.36], [.46, -.1], [.48, .14], [.34, .38], [.22, .44]];
      b.add(lathe(P, 13), { m: 'paper', c: 0xf2f6f6, c2: 0xb8cad4, flat: true, w: .16 }); for (const y of [-.1, .02]) b.add(lathe([[.47, y - .03], [.485, y + .03]], 13), { m: 'paper', c: 0x3a78c0, w: .16 });
      eyes(b, .16, .12, .43, .065); b.add(sph(.1, 12, 8), { m: 'eye', c: INK, p: [0, -.12, .44], s: [.8, 1.2, .4] });
      both((s) => { const w = k.part(s > 0 ? 'wl' : 'wr', [s * .16, .34, 0]); w.add(taper([[0, 0, 0], [s * .22, .4, 0], [s * .56, .34, 0], [s * .52, -.04, 0]], () => .05, 12, 6), { m: 'paper', c: 0xf8fafa, s: [1, 1, .7] }); });
    }, anim(v, e) { flap(v, e, 7, .3); const t = v.time * 2 + v.seed * 6; v.parts.body.scale.set(1 + S(t * 2.3) * .07, 1 - S(t * 2.3) * .08, 1 + C(t * 1.9) * .07); v.parts.body.rotation.z = S(t) * .22; } },

  tyre: { R: .62, H: 1.4, scrap: 'metal', col: 0xf0b83c,
    make(k) {
      const b = k.part('body', [0, .64, 0]), w = b.part('wheel');
      w.add(tor(.44, .19, 34, 12), { m: 'felt', c: 0x3a3644, r: [0, PI / 2, 0] }); both((s) => w.add(tor(.43, .035, 34, 6), { m: 'paper', c: 0xf4ece0, p: [s * .17, 0, 0], r: [0, PI / 2, 0] }));
      ring(16, (a) => w.add(box(.4, .07, .1, .02, 1), { m: 'felt', c: 0x2a2632, p: [0, C(a) * .62, S(a) * .62], r: [a, 0, 0] }));
      w.add(cyl(.27, .27, .2, 22), { m: 'gloss', c: 0xf0b83c, r: [0, 0, PI / 2] }); ring(5, (a) => both((s) => w.add(cyl(.04, .04, .03, 8), { m: 'steel', c: 0x6a5030, p: [s * .11, C(a) * .17, S(a) * .17], r: [0, 0, PI / 2] })));
      const f = k.part('face', [0, .64, .6]); both((s) => { f.add(sph(.13, 14, 10), { m: 'gloss', c: 0xfffaf0, p: [s * .15, .06, 0], s: [1, 1.1, .6] }); eye(f, s * .14, .05, .08, .06); }); brows(f, .16, .24, .05, 0xf0b83c, .18);
    }, anim(v, e, t) { lunge(v, e, .5); v.parts.wheel.rotation.x = v.walk / 1.6 / .62 + (e.attackT || 0) * -t * 9; v.parts.body.rotation.z = S(v.walk * 1.4) * .08 * go(v); v.parts.face.position.y = .64 + S(v.walk * 3) * .03 * go(v); } },

  // ================================================================ the Cornfield
  weevil: { R: .5, H: 1, scrap: 'stuff', col: 0xb83e34,
    make(k) {
      const b = k.part('body', [0, .4, 0]);
      b.add(sph(.44, 24, 16), { c: 0xb83e34, c2: 0x6c1f2a, p: [0, .04, -.12], s: [.92, .84, 1.12] }); b.add(tube(arc(10, (t) => [0, .06 + S(t * 2.6 + .3) * .37, .3 - t * .86]), .016, 12, 4), { m: 'thread', c: 0x3a141c });
      ring(6, (a, i) => b.add(sph(.075, 10, 6), { c: 0xf2d8a0, p: [C(a) * .3, .3 + (i & 1) * .03, -.12 + S(a) * .32], s: [1, .4, 1] }));
      b.add(sph(.25, 18, 12), { c: 0x5a1c28, p: [0, .06, .38] }); b.add(taper([[0, .06, .52], [0, .02, .8], [0, -.16, .94]], (t) => .075 - t * .03, 10, 9), { c: 0x3a141c }); eyes(b, .16, .16, .54, .07);
      both((s) => b.add(tube([[s * .06, .02, .74], [s * .26, .2, .86], [s * .34, .1, 1]], .018, 8, 4), { m: 'thread', c: 0x3a141c }));
      both((s) => { for (let i = 0; i < 3; i++) k.part(`${s > 0 ? 'l' : 'r'}${i}`, [s * .34, .34, .2 - i * .26]).add(taper([[0, 0, 0], [s * .22, .08, 0], [s * .34, -.32, 0]], (t) => .05 * (1 - t) + .016, 8, 6), { c: 0x3a141c }); });
    }, anim(v, e) { body(v, e, .8); const w = v.walk * 3.2, k = go(v, 1.5); for (let i = 0; i < 3; i++) { v.parts[`l${i}`].rotation.y = C(w + i * 2.1) * .35 * k; v.parts[`r${i}`].rotation.y = C(w + i * 2.1) * .35 * k; } v.parts.body.rotation.z = S(w) * .05 * k; } },

  crow: { R: .55, H: .9, scrap: 'paper', col: 0x3a4276,
    make(k) {
      const b = k.part('body', [0, 0, 0]), B = 0x323a6a, D = 0x1c2040;
      b.add(taper([[0, -.02, -.78], [0, 0, -.34], [0, .06, .16], [0, .16, .44]], (t) => .05 + .27 * S(Math.min(1, t * 1.12) * PI * .82), 18, 14), { c: B, c2: D }); b.add(fold([[0, 0, -.5], [.22, .02, -1.12], [0, .04, -1.2], [-.22, .02, -1.12]], [[0, 1, 2], [0, 2, 3]]), { m: 'paper', c: D });
      b.add(sph(.24, 18, 14), { c: B, p: [0, .24, .5] }); b.add(lathe([[0, .4], [.05, .3], [.1, 0]], 10), { m: 'gloss', c: 0xf6c040, p: [0, .2, .68], r: [PI / 2 + .12, 0, 0] }); both((s) => { b.add(sph(.075, 12, 8), { m: 'gloss', c: 0xfff6dc, p: [s * .15, .32, .65] }); eye(b, s * .165, .32, .7, .042); });
      both((s) => { const w = k.part(s > 0 ? 'wl' : 'wr', [s * .16, .08, .05]); w.add(fold([[0, 0, .24], [s * .55, .08, .2], [s * 1.2, .02, -.05], [s * 1.15, .02, -.34], [s * .92, .02, -.26], [s * .86, .02, -.5], [s * .62, .02, -.36], [s * .52, .02, -.56], [0, 0, -.3], [s * .5, .1, -.1]], [[0, 1, 9], [1, 2, 9], [2, 3, 9], [3, 4, 9], [4, 5, 9], [5, 6, 9], [6, 7, 9], [7, 8, 9], [8, 0, 9]]), { m: 'paper', c: 0x4a549a, c2: D }); });
    }, anim(v, e) { flap(v, e, 9, .6); } },

  hopper: { R: .55, H: 1, scrap: 'stuff', col: 0x5cb040,
    make(k) {
      const b = k.part('body', [0, .5, 0]), G = 0x62b844, D = 0x35702e;
      b.add(taper([[0, -.06, -.72], [0, .02, -.2], [0, .08, .28]], (t) => .1 + .19 * S(t * 2.4), 16, 13), { c: G, c2: 0xc8d868 }); both((s) => b.add(fold([[s * .05, .24, .24], [s * .26, .12, .1], [s * .2, .06, -.92], [s * .03, .16, -.8]], [[0, 1, 2], [0, 2, 3]]), { m: 'paper', c: 0x8cd05c }));
      b.add(sph(.25, 18, 14), { c: G, p: [0, .16, .44], s: [.92, 1.1, .9] }); both((s) => { b.add(sph(.11, 14, 10), { m: 'eye', c: INK, p: [s * .18, .28, .54] }); b.add(tube([[s * .06, .36, .56], [s * .16, .7, .7], [s * .34, .74, .98]], .015, 10, 4), { m: 'thread', c: D }); b.add(taper([[s * .18, -.06, .26], [s * .36, -.2, .4], [s * .36, -.48, .46]], (t) => .045 - t * .02, 7, 6), { c: D }); });
      both((s) => { const l = k.part(s > 0 ? 'fl' : 'fr', [s * .24, .54, -.06]); l.add(taper([[0, 0, .06], [s * .14, .24, -.24], [s * .18, .44, -.52]], (t) => .12 - t * .06, 9, 9), { c: G }); l.add(taper([[s * .18, .44, -.52], [s * .2, 0, -.6], [s * .22, -.5, -.36]], (t) => .05 - t * .012, 9, 7), { c: D }); });
    }, anim(v, e) { const up = leap(v, e), p = v.parts, a = e.attackT || 0; for (const n of ['fl', 'fr']) p[n].rotation.x = up * 1.1 - Math.min(a, .45) * .3; p.body.rotation.x = -up * .3 + a * .1 * (1 - up); p.body.position.y = .5 + Math.abs(S(v.walk * 1.6)) * .08 * go(v); } },

  sheaf: { R: .6, H: 1.75, scrap: 'stuff', col: 0x3f74b8,
    make(k) {
      const b = k.part('body', [0, .16, 0]);
      for (let i = 0; i < 26; i++) { const a = i * 2.4, q = .1 + .24 * Math.sqrt(i / 26), top = 1.25 + (i * 7 % 5) * .07; b.add(tube([[C(a) * q * 1.35, 0, S(a) * q * 1.35], [C(a) * q * .72, .62, S(a) * q * .72], [C(a) * q * 1.9, top, S(a) * q * 1.9]], .032, 6, 4), { m: 'thread', c: i & 1 ? 0xf0cc6a : 0xd8a840 }); b.add(sph(.075, 7, 6), { m: 'thread', c: 0xf8dc84, p: [C(a) * q * 2.05, top + .12, S(a) * q * 2.05], s: [.7, 1.9, .7] }); }
      b.add(lathe([[.24, .42], [.3, .52], [.3, .74], [.23, .84]], 20), { m: 'cloth', c: 0x3f74b8 }); b.add(box(.22, .16, .1, .04), { m: 'cloth', c: 0x2c5690, p: [0, .62, -.3] }); both((s) => b.add(taper([[0, .62, -.3], [s * .24, .74, -.4], [s * .3, .54, -.44]], (t) => .05 + t * .04, 7, 7), { m: 'cloth', c: 0x3f74b8 }));
      both((s) => { b.add(sph(.1, 12, 8), { m: 'gloss', c: 0xfff6dc, p: [s * .13, 1.02, .25], s: [1, 1.1, .6] }); eye(b, s * .12, 1.01, .31, .05); }); brows(b, .14, 1.16, .3, 0x7a4a1c);
      const m = k.part('arm', [0, .74, 0]); m.add(tube([[.2, 0, .1], [.5, .02, .3], [.66, 0, .55]], .05, 8, 6), { m: 'thread', c: 0xd8a840 }); m.add(cyl(.035, .04, .5, 8), { m: 'wood', c: 0x7a4c30, p: [.68, 0, .66], r: [PI / 2, 0, 0] }); m.add(taper(arc(12, (t) => [.68 - S(t * 2.5) * .52, .02, .9 + .42 - C(t * 2.5) * .42]), (t) => .06 * (1 - t) + .012, 14, 6), { m: 'steel', c: 0xf0f0ea, s: [1, .5, 1] });
      feet(k, .18, 0x5a3a24, .14, 'cloth');
    }, anim(v, e) { trot(v, e, .16, .5); const a = e.attackT || 0; v.parts.arm.rotation.y = .35 + a * 1.35 - v.strike * 3.1 + S(v.time * 2) * .06; v.parts.body.rotation.y = (a - v.strike * 1.4) * .4; } },

  // ================================================================ the Hill In The Storm
  drop: { R: .5, H: 1.25, scrap: 'stuff', col: 0x54b4ee,
    make(k) {
      const b = k.part('body', [0, .06, 0]); b.add(lathe([[0, 0], [.3, .05], [.46, .26], [.47, .46], [.34, .74], [.14, 1], [0, 1.2]], 28), { m: 'gloss', c: 0x74caff, c2: 0x2c6cc4 }); b.add(sph(.12, 12, 8), { m: 'glow', c: 0xe4f8ff, p: [-.2, .66, .3], s: [.6, 1.1, .4], r: [0, 0, -.3], ao: 0 });
      eyes(b, .16, .44, .42, .07, -.1); brows(b, .17, .58, .4, 0x173c78); b.add(tube([[-.1, .26, .43], [0, .3, .45], [.1, .26, .43]], .02, 6, 4), { m: 'felt', c: 0x173c78 }); feet(k, .2, 0x2456a8, .14, 'gloss');
    }, anim(v, e) { trot(v, e, .06); const j = S(v.walk * 4.4) * .07 * go(v); v.parts.body.scale.set(1 + j, 1 - j, 1 + j); } },

  umbrella: { R: .6, H: 1.6, scrap: 'metal', col: 0xe04058,
    make(k) {
      const b = k.part('body', [0, .1, 0]), n = 8;
      for (let i = 0; i < n; i++) { const a = i / n * TAU, q = (i + 1) / n * TAU, m = (a + q) / 2; b.add(fold([[0, 1.5, 0], [C(a) * .5, 1.34, S(a) * .5], [C(q) * .5, 1.34, S(q) * .5], [C(a) * .82, .92, S(a) * .82], [C(q) * .82, .92, S(q) * .82], [C(m) * .7, 1.0, S(m) * .7]], [[0, 2, 1], [1, 2, 5], [1, 5, 3], [2, 4, 5]]), { m: 'paper', c: i & 1 ? 0xfaeee0 : 0xe04058 }); b.add(sph(.045, 8, 6), { m: 'brass', c: 0xf0c868, p: [C(a) * .83, .91, S(a) * .83] }); }
      b.add(cyl(.028, .028, 1.5, 8), { m: 'wood', c: 0x7a4c34, p: [0, .84, 0] }); b.add(tube([[0, .14, 0], [0, .02, .02], [0, -.04, .14], [0, .06, .24]], .045, 12, 7), { m: 'wood', c: 0x9a5c38 }); b.add(lathe([[0, .2], [.05, 0]], 8), { m: 'brass', c: 0xf0c868, p: [0, 1.48, 0] });
      both((s) => { b.add(sph(.11, 14, 10), { m: 'gloss', c: 0xfffaf0, p: [s * .15, .8, .16] }); eye(b, s * .15, .8, .25, .055); });
    }, anim(v, e, t) { body(v, e, .6); const p = v.parts, a = e.attackT || 0; v.spin = (v.spin || 0) + (hit(e) * 19 + a * 7 + .8) * (v.frozen ? 0 : 1 / 60); p.body.rotation.y = hit(e) || a > 0 ? v.spin : S(v.time) * .3; if (!hit(e) && !a) v.spin = 0; p.body.position.y = .1 + Math.abs(S(v.walk * 1.8)) * .2 * go(v); p.body.rotation.z = S(t * 1.6) * .1; p.body.scale.set(1 - a * .22 + hit(e) * .14, 1 + a * .1, 1 - a * .22 + hit(e) * .14); } },

  snail: { R: .65, H: 1.35, scrap: 'wood', col: 0xe078a8,
    make(k) {
      const b = k.part('body', [0, 0, 0]); b.add(taper([[0, .09, -.8], [0, .13, -.2], [0, .2, .4], [0, .46, .66]], (t) => .07 + .16 * S(Math.min(1, t * 1.25) * 1.9), 18, 13), { m: 'wax', c: 0xf0d8a8, c2: 0xc09870, s: [1.3, 1, 1] });
      const pts = arc(40, (t) => { const a = t * TAU * 2.1, q = .52 * (1 - t) + .04; return [(t - .5) * .12, .64 + C(a) * q, -.16 + S(a) * q]; }); b.add(taper(pts, (t) => .27 * (1 - t * .75), 60, 12), { m: 'gloss', c: 0xe078a8, c2: 0x9a3c78 }); b.add(tube(pts.map(([x, y, z]) => [x + .2, y, z]), .022, 50, 4), { m: 'thread', c: 0xfff0d8 }); b.add(tube(pts.map(([x, y, z]) => [x - .2, y, z]), .022, 50, 4), { m: 'thread', c: 0xfff0d8 });
      b.add(ext(shape(arc(20, (t) => { const a = t * TAU; return [C(a) * .52, .64 + S(a) * .52]; })), .06, .03), { m: 'gloss', c: 0xf49cc0, p: [0, 0, .5] }); b.add(tor(.5, .05, 28, 6), { m: 'brass', c: 0xf2c868, p: [0, .64, .55] }); b.add(tor(.24, .03, 20, 5), { m: 'thread', c: 0xfff0d8, p: [0, .64, .57] }); // it holds the door shut in front of itself
      both((s) => { const h = k.part(s > 0 ? 'hl' : 'hr', [s * .16, .9, .52]); h.add(taper([[0, 0, 0], [s * .05, .24, .04], [s * .1, .42, .1]], () => .04, 8, 7), { m: 'wax', c: 0xf0d8a8 }); h.add(sph(.1, 12, 9), { m: 'gloss', c: 0xfffaf0, p: [s * .1, .46, .12] }); eye(h, s * .1, .46, .2, .05); });
    }, anim(v, e) { body(v, e, .4); const p = v.parts, a = e.attackT || 0, w = v.walk * 1.6; p.body.scale.set(1, 1 + S(w) * .03 * go(v), 1 + S(w) * .08 * go(v) - a * .1 + hit(e) * .12); for (const [n, s] of [['hl', 1], ['hr', -1]]) { p[n].rotation.z = S(v.time * 1.8 + s) * .1; p[n].rotation.x = -a * .5 + hit(e) * .5; } } },

  cloud: { R: .55, H: 1.75, scrap: 'stuff', col: 0xc8d2e6,
    make(k) {
      const b = k.part('body', [0, .95, 0]); for (const [x, y, z, q] of [[0, .04, 0, .4], [.36, -.04, 0, .28], [-.36, -.03, .02, .3], [.16, .24, -.04, .3], [-.18, .2, -.02, .27], [0, -.04, -.22, .3], [.2, -.06, .2, .24], [-.2, -.06, .18, .25]]) b.add(sph(q, 18, 13), { c: 0xe6ecf8, c2: 0x8c98c0, p: [x, y, z], w: .05 });
      eyes(b, .15, .08, .42, .065); brows(b, .16, .21, .42, 0x4a5684, .18); b.add(sph(.075, 12, 8), { m: 'eye', c: INK, p: [0, -.1, .43], s: [1, 1.1, .4] });
      const z = k.part('bolt', [0, .55, .05]); z.add(ext(shape([[-.05, 0], [.12, 0], [.03, -.22], [.14, -.22], [-.08, -.62], [-.02, -.32], [-.13, -.32]]), .06, .015), { m: 'glow', c: 0xffe478, ao: 0 });
    }, anim(v, e) { const a = e.attackT || 0, p = v.parts, t = v.time * 1.6 + v.seed * 7; p.body.position.y = .95 + S(t) * .09; const q = 1 + a * .3 - v.strike * .22; p.body.scale.set(q, 1 + a * .16 - v.strike * .1, q); v.lean.rotation.x = -a * .25 + v.strike * .4; p.bolt.position.y = p.body.position.y - .3; p.bolt.scale.setScalar(.5 + a * .9 + S(v.time * 23) * .08 * a); p.bolt.rotation.y = S(t * .9) * .5; } },

  // ================================================================ the River
  crayfish: { R: .5, H: .95, scrap: 'wood', col: 0xd23c44,
    make(k) {
      const b = k.part('body', [0, .3, 0]), R = 0xd23c44, D = 0x7c1c2c; b.add(sph(.36, 20, 14), { m: 'gloss', c: R, c2: D, p: [0, .06, .1], s: [.86, .8, 1.2] }); for (let i = 0; i < 4; i++) b.add(sph(.28 - i * .04, 16, 10), { m: 'gloss', c: i & 1 ? 0xe2585a : R, c2: D, p: [0, .02 - i * .02, -.3 - i * .17], s: [1, .66, .5] });
      for (const a of [-.7, 0, .7]) b.add(ext(shape(arc(8, (t) => { const q = t * PI; return [C(q) * .11, S(q) * .34]; })), .03, .01), { m: 'gloss', c: 0xe2585a, p: [S(a) * .06, -.06, -.9], r: [-PI / 2 - .1, 0, a] }); eyes(b, .14, .3, .44, .07); both((s) => b.add(tube([[s * .1, .16, .5], [s * .3, .4, .8], [s * .66, .5, .82]], .016, 10, 4), { m: 'thread', c: D }));
      both((s) => { const c = k.part(s > 0 ? 'cl' : 'cr', [s * .3, .34, .34]); c.add(taper([[0, 0, 0], [s * .22, .02, .12], [s * .22, .04, .32]], () => .065, 8, 7), { m: 'gloss', c: D }); c.add(sph(.18, 14, 10), { m: 'gloss', c: R, p: [s * .22, .06, .5], s: [.85, .6, 1.25] }); for (const q of [1, -1]) c.add(taper([[s * .22 + q * .08, .06, .62], [s * .22 + q * .16, .06, .82], [s * .22 + q * .02, .06, 1]], (t) => .07 * (1 - t) + .014, 8, 7), { m: 'gloss', c: 0xf0c8b0 }); });
      both((s) => { for (let i = 0; i < 3; i++) k.part(`${s > 0 ? 'l' : 'r'}${i}`, [s * .28, .28, .08 - i * .17]).add(taper([[0, 0, 0], [s * .2, .06, 0], [s * .34, -.27, 0]], (t) => .035 * (1 - t) + .014, 7, 5), { m: 'gloss', c: D }); });
    }, anim(v, e) { body(v, e, .7); const a = e.attackT || 0, w = v.walk * 3.4, k = go(v, 1.5), p = v.parts; for (let i = 0; i < 3; i++) { p[`l${i}`].rotation.y = C(w + i * 2.1) * .35 * k; p[`r${i}`].rotation.y = C(w + i * 2.1) * .35 * k; } p.cl.rotation.x = p.cr.rotation.x = -a * .9 + v.strike * .5 + S(v.time * 2.2) * .07; p.cl.rotation.y = a * .5 - v.strike * .4; p.cr.rotation.y = -p.cl.rotation.y; } },

  dragonfly: { R: .55, H: .8, scrap: 'paper', col: 0x38c0b8,
    make(k) {
      const b = k.part('body', [0, 0, 0]); b.add(taper([[0, -.04, -1.12], [0, 0, -.5], [0, .04, 0], [0, .06, .24]], (t) => .055 + (t > .62 ? .12 * S((t - .62) / .38 * PI) : .012 * S(t * 40)), 40, 10), { m: 'gloss', c: 0x38c0b8, c2: 0x1c6c8c }); for (let i = 0; i < 6; i++) b.add(tor(.066, .018, 12, 5), { m: 'gloss', c: 0xf4e078, p: [0, -.03 + i * .005, -.96 + i * .14] });
      b.add(sph(.14, 14, 10), { m: 'gloss', c: 0x1c6c8c, p: [0, .08, .34] }); both((s) => b.add(sph(.15, 16, 12), { m: 'gloss', c: 0xd8445c, p: [s * .12, .13, .39] }));
      both((s) => { const w = k.part(s > 0 ? 'wl' : 'wr', [s * .08, .12, .05]); for (const [z, a, l] of [[.05, .12, 1.12], [-.17, -.22, .98]]) w.add(ext(shape(arc(14, (t) => { const q = t * TAU, u = (1 - C(q)) / 2; return [s * u * l, z + u * a + S(q) * .12 * (1 + u * .5)]; })), .012, .006), { m: 'paper', c: 0xd8f6f4, c2: 0x8cdce0, r: [-PI / 2, 0, 0] }); w.add(sph(.05, 8, 6), { m: 'gloss', c: 0x1c6c8c, p: [s * 1.0, 0, -.2], s: [1.3, .3, .7] }); });
    }, anim(v, e) { flap(v, e, 24, .34); v.parts.body.rotation.x = S(v.time * 3 + v.seed * 8) * .1; } },

  frog: { R: .58, H: 1, scrap: 'stuff', col: 0x86c832,
    make(k) {
      const b = k.part('body', [0, .34, 0]), G = 0x8ccc34, D = 0x3e7a28; b.add(sph(.48, 24, 16), { m: 'wax', c: G, c2: 0xf0ecb4, p: [0, .06, 0], s: [1.08, .76, 1.05] }); both((s) => { b.add(sph(.17, 16, 12), { m: 'wax', c: G, p: [s * .24, .42, .22] }); b.add(sph(.12, 14, 10), { m: 'gloss', c: 0xfff0a0, p: [s * .25, .45, .31] }); b.add(sph(.07, 12, 8), { m: 'eye', c: INK, p: [s * .25, .45, .39], s: [1.5, .8, .6] }); });
      b.add(tube(arc(12, (t) => [(t - .5) * .84, .14 - S(t * PI) * .1, .22 + S(t * PI) * .28]), .022, 16, 5), { m: 'felt', c: 0x234a1c }); for (const [x, y, z] of [[.2, .4, -.16], [-.26, .36, -.1], [0, .44, -.02], [-.06, .34, -.34], [.34, .24, -.18]]) b.add(sph(.075, 8, 6), { m: 'wax', c: D, p: [x, y, z], s: [1, .5, 1] });
      both((s) => { b.add(taper([[s * .34, -.06, .24], [s * .48, -.16, .36], [s * .46, -.32, .46]], () => .07, 7, 7), { m: 'wax', c: G }); const l = k.part(s > 0 ? 'fl' : 'fr', [s * .36, .3, -.12]); l.add(sph(.21, 14, 10), { m: 'wax', c: 0x74b42c, p: [s * .1, -.02, -.02], s: [.8, .85, 1.3] }); l.add(taper([[s * .14, -.2, -.2], [s * .22, -.26, .1], [s * .2, -.27, .34]], (t) => .055 + t * .035, 7, 7), { m: 'wax', c: G }); });
    }, anim(v, e) { const up = leap(v, e), a = e.attackT || 0, p = v.parts; p.fl.rotation.x = p.fr.rotation.x = up * 1.7; p.body.rotation.x = -up * .35; p.body.position.y = .34 + Math.abs(S(v.walk * 1.5)) * .16 * go(v); const g = 1 + Math.max(0, S(v.time * 5)) * .05 + a * .08; p.body.scale.set(g, 1, g); } },

  pike: { R: .62, H: .95, scrap: 'stuff', col: 0x9ab46a,
    make(k) {
      const b = k.part('body', [0, .46, 0]), G = 0xa4bc70, D = 0x4e6838; b.add(taper([[0, 0, -.72], [0, 0, -.1], [0, .02, .5], [0, 0, .92]], (t) => .08 + .24 * S(Math.min(1, t * 1.05 + .1) * PI * .86), 24, 14), { m: 'gloss', c: G, c2: 0xf0ecd0, s: [.8, 1.1, 1] }); for (let i = 0; i < 9; i++) both((s) => b.add(sph(.05, 8, 6), { m: 'gloss', c: 0xf4ecb0, p: [s * (.2 - Math.abs(i - 4) * .01), .1 + (i % 2) * .08, -.5 + i * .13], s: [.4, 1, 1.4] }));
      b.add(box(.3, .07, .5, .03), { m: 'gloss', c: D, p: [0, -.12, .74] }); for (let i = 0; i < 5; i++) both((s) => b.add(lathe([[0, .1], [.028, 0]], 6), { m: 'gloss', c: 0xfffaf0, p: [s * .12, -.09, .56 + i * .09] })); both((s) => { b.add(sph(.08, 12, 9), { m: 'gloss', c: 0xffe070, p: [s * .17, .15, .58] }); eye(b, s * .21, .16, .6, .045, 0, s * .8); });
      b.add(fold([[0, .22, -.2], [0, .58, -.5], [0, .2, -.62]], [[0, 1, 2]]), { m: 'paper', c: 0xd8584c }); both((s) => b.add(fold([[s * .16, -.1, .3], [s * .52, -.3, .06], [s * .16, -.14, .06]], [[0, 1, 2]]), { m: 'paper', c: 0xd8584c }));
      const t = b.part('tail', [0, 0, -.7]); t.add(fold([[0, 0, .06], [0, .4, -.42], [0, .06, -.26], [0, -.36, -.42]], [[0, 1, 2], [0, 2, 3]]), { m: 'paper', c: 0xd8584c });
    }, anim(v, e) { lunge(v, e, .6); const w = v.walk * 2 + v.time * 3, p = v.parts, q = .3 + hit(e) * .4; p.body.rotation.y = S(w) * .12 * (1 + hit(e)); p.tail.rotation.y = S(w - 1) * (q + .2); p.body.position.y = .46 + S(v.time * 2.4 + v.seed * 6) * .07; } },

  // ================================================================ the Winter Wood
  pinecone: { R: .5, H: 1.15, scrap: 'wood', col: 0x9c5a30,
    make(k) {
      const b = k.part('body', [0, .16, 0]); b.add(lathe([[0, 0], [.26, .06], [.36, .34], [.26, .72], [0, .98]], 18), { m: 'wood', c: 0x5c3420 });
      for (let j = 0; j < 7; j++) { const y = .1 + j * .125, R = .37 * S((j + 1.6) / 8.6 * PI) + .06, n = 9; for (let i = 0; i < n; i++) { const a = (i + (j & 1) * .5) / n * TAU; b.add(sph(.12, 8, 6), { m: 'wood', c: j & 1 ? 0xb06a38 : 0x96562c, c2: 0xe0b078, p: [C(a) * R, y, S(a) * R], r: [0, -a, .55], s: [1, .32, .8] }); } }
      b.add(sph(.22, 14, 8, 0, TAU, 0, PI / 2), { c: 0xffffff, p: [0, .86, 0], s: [1, .6, 1], w: .1 }); both((s) => { b.add(sph(.1, 12, 9), { m: 'gloss', c: 0xfff6dc, p: [s * .15, .52, .38] }); eye(b, s * .15, .52, .47, .052); }); brows(b, .16, .67, .42); feet(k, .18, 0x5c3420, .14, 'wood');
    }, anim(v, e) { trot(v, e, .16); } },

  owl: { R: .6, H: 1.1, scrap: 'paper', col: 0x8a6cae,
    make(k) {
      const b = k.part('body', [0, 0, 0]), B = 0x8a6cae; b.add(sph(.42, 22, 16), { c: B, c2: 0x54407c, p: [0, -.04, 0], s: [1, 1.1, .92] }); b.add(sph(.34, 18, 13), { c: 0xf4e6d4, p: [0, -.14, .14], s: [.9, 1, .86] }); for (let j = 0; j < 3; j++) for (let i = -1; i <= 1; i++) b.add(ext(shape([[-.07, .05], [0, -.07], [.07, .05]]), .02, .01), { m: 'paper', c: 0xb89acc, p: [i * .15 + (j & 1) * .07, -.06 - j * .12, .44 - j * .02] });
      both((s) => { b.add(sph(.2, 20, 14), { m: 'gloss', c: 0xffe066, p: [s * .19, .2, .3], s: [1, 1, .6] }); b.add(tor(.2, .035, 22, 6), { c: 0x54407c, p: [s * .19, .2, .36] }); eye(b, s * .18, .2, .42, .095); b.add(taper([[s * .2, .38, .1], [s * .32, .58, .04]], (t) => .1 * (1 - t) + .012, 6, 7), { c: B }); }); b.add(lathe([[0, .18], [.07, 0]], 8), { m: 'gloss', c: 0xf0b040, p: [0, .14, .44], r: [2.4, 0, 0] });
      wings(k, [[0, .02, .26], [.6, .12, .24], [1.14, 0, -.1], [.8, 0, -.5], [.1, -.04, -.34], [.5, .14, -.08]], WING, 0xa488c4, .1);
    }, anim(v, e) { flap(v, e, 6.5, .6); v.parts.body.rotation.z = S(v.time * 1.4 + v.seed * 6) * .1; } },

  weasel: { R: .55, H: .95, scrap: 'stuff', col: 0xc0643c,
    make(k) {
      const b = k.part('body', [0, .34, 0]), B = 0xc0643c, W = 0xfdf0da; b.add(taper([[0, 0, -.62], [0, .1, -.2], [0, .05, .26], [0, .24, .56]], (t) => .17 + .04 * S(t * PI), 20, 14), { c: B, c2: W }); b.add(sph(.2, 18, 13), { c: B, p: [0, .34, .64], s: [.95, .9, 1.15] }); b.add(sph(.11, 12, 9), { c: W, p: [0, .28, .8] }); b.add(sph(.045, 8, 6), { m: 'eye', c: INK, p: [0, .32, .9] }); eyes(b, .1, .42, .78, .045);
      both((s) => { b.add(sph(.075, 10, 8), { c: B, p: [s * .14, .5, .56], s: [1, 1, .5] }); b.add(tube([[s * .04, .28, .86], [s * .22, .3, .86]], .008, 3, 3), { m: 'thread', c: 0xffffff }); }); b.add(lathe([[0, .1], [.02, 0]], 5), { m: 'gloss', c: 0xffffff, p: [.04, .2, .85], r: [PI, 0, 0] });
      const t = b.part('tail', [0, .02, -.66]); t.add(taper([[0, 0, .04], [0, .14, -.3], [0, .34, -.58]], (q) => .08 + .05 * S(q * PI), 12, 10), { c: B }); t.add(sph(.085, 10, 8), { c: 0x3a2028, p: [0, .37, -.62], s: [1, 1, 1.4] }); for (const [n, x, z] of [['fl', .15, .3], ['fr', -.15, .3], ['bl', .15, -.4], ['br', -.15, -.4]]) k.part(n, [x, .26, z]).add(cap(.055, .16, 8), { c: 0x6a3424, p: [0, -.12, 0] });
    }, anim(v, e) { body(v, e, .8); const w = v.walk * 2.4, k = go(v), p = v.parts; p.body.rotation.x = S(w) * .16 * k; p.body.position.y = .34 + Math.abs(S(w)) * .12 * k; for (const [n, o] of [['fl', 0], ['fr', .4], ['bl', PI], ['br', PI + .4]]) p[n].rotation.x = S(w + o) * .8 * k; p.tail.rotation.y = S(v.time * 3) * .35; p.tail.rotation.x = (e.attackT || 0) * .8; } },

  stump: { R: 1.05, H: 1.7, scrap: 'wood', col: 0x7a5a44,
    make(k) {
      const b = k.part('body', [0, .1, 0]); b.add(lathe([[0, 0], [.98, 0], [.84, .3], [.78, .9], [.84, 1.24], [0, 1.24]], 22), { m: 'wood', c: 0x8a6448, c2: 0x4c3428, w: .14 }); for (const [q, c] of [[.8, 0xe8c898], [.62, 0xc89a64], [.56, 0xe8c898], [.38, 0xc89a64], [.32, 0xe8c898], [.14, 0xa87444]]) b.add(cyl(q, q, .03, 26), { m: 'wood', c, p: [0, 1.25 + (.8 - q) * .03, 0] });
      ring(7, (a, i) => b.add(taper([[C(a) * .7, .3, S(a) * .7], [C(a) * 1.02, .06, S(a) * 1.02], [C(a) * 1.3, -.06, S(a) * 1.3]], (t) => .22 * (1 - t) + .04, 8, 8), { m: 'wood', c: i & 1 ? 0x7a5640 : 0x8a6448 })); b.add(sph(.62, 18, 9, 0, TAU, 0, PI / 2), { c: 0xffffff, p: [-.24, 1.22, -.2], s: [1, .34, .9], w: .12 });
      both((s) => { b.add(sph(.17, 14, 10), { m: 'felt', c: 0x241618, p: [s * .27, .78, .72], s: [1, 1.2, .4] }); b.add(sph(.07, 10, 8), { m: 'glow', c: 0xffd070, p: [s * .27, .78, .79], ao: 0 }); }); b.add(ext(shape([[-.4, 0], [-.26, .1], [-.14, .02], [0, .12], [.14, .02], [.26, .1], [.4, 0], [.24, -.18], [-.24, -.18]]), .05, .02), { m: 'felt', c: 0x241618, p: [0, .42, .8] });
      b.add(taper([[.7, 1, -.2], [1.02, 1.4, -.24], [1.05, 1.72, -.2]], (t) => .12 - t * .05, 8, 8), { m: 'wood', c: 0x8a6448 }); for (const [x, y] of [[1.16, 1.78], [.96, 1.82]]) b.add(sph(.12, 8, 6), { m: 'paper', c: 0xb8503a, p: [x, y, -.2], s: [1.3, .4, .8], r: [0, 0, x > 1 ? .5 : -.5] }); both((s) => b.add(sph(.13, 10, 6, 0, TAU, 0, PI / 2), { c: 0xd8445c, p: [s * .72, .3 + s * .1, .56], s: [1, .8, 1] }));
    }, anim(v, e) { const up = leap(v, e), a = e.attackT || 0; v.parts.body.position.y = .1 + Math.abs(S(v.walk * 1.1)) * .1 * go(v); v.parts.body.rotation.z = S(v.walk * 1.1) * .09 * go(v); v.parts.body.rotation.x = -a * .1 * (1 - up); } },

  // ================================================================ the Night Market
  dumpling: { R: .5, H: .95, scrap: 'stuff', col: 0xf6e4c4,
    make(k) {
      const b = k.part('body', [0, .08, 0]); b.add(lathe([[0, 0], [.34, .02], [.5, .2], [.46, .44], [.26, .64], [.1, .72], [0, .73]], 28), { m: 'wax', c: 0xfbeed4, c2: 0xe2c090 }); ring(12, (a) => b.add(taper([[C(a) * .1, .74, S(a) * .1], [C(a + .3) * .27, .62, S(a + .3) * .27], [C(a + .5) * .43, .44, S(a + .5) * .43]], (t) => .055 * (1 - t) + .008, 8, 6), { m: 'wax', c: 0xfff6e4 })); b.add(sph(.1, 10, 8), { m: 'wax', c: 0xfff6e4, p: [0, .76, 0] });
      eyes(b, .16, .34, .46, .06, -.1); brows(b, .17, .46, .44); cheeks(b, .3, .24, .41, 0xf08a80); b.add(sph(.05, 10, 8), { m: 'eye', c: 0x5a1c24, p: [0, .22, .49], s: [1, 1.2, .4] }); feet(k, .2, 0xc83c44, .13, 'cloth');
    }, anim(v, e) { trot(v, e, .08); const j = S(v.walk * 4.4) * .08 * go(v); v.parts.body.scale.set(1 + j, 1 - j, 1 + j); } },

  fishkite: { R: .55, H: .85, scrap: 'paper', col: 0xe83e4c,
    make(k) {
      const b = k.part('body', [0, 0, 0]), n = 9; for (let i = 0; i < n; i++) { const z = .6 - i * .15, q = .3 * S((i + 2.4) / (n + 2.6) * PI) + .05, q1 = .3 * S((i + 3.4) / (n + 2.6) * PI) + .05; b.add(cyl(q, q1, .16, 16, true), { m: 'paper', c: i < 2 ? 0xfaf0e0 : i & 1 ? 0xe83e4c : 0xf8c84c, p: [0, 0, z], r: [PI / 2, 0, 0] }); } b.add(tor(.24, .035, 22, 6), { m: 'brass', c: 0xf4d078, p: [0, 0, .68] });
      both((s) => { b.add(cyl(.14, .14, .03, 18), { m: 'paper', c: 0xffffff, p: [s * .27, .09, .44], r: [0, 0, PI / 2] }); b.add(cyl(.075, .075, .05, 14), { m: 'eye', c: INK, p: [s * .29, .09, .46], r: [0, 0, PI / 2] }); }); both((s) => { const w = k.part(s > 0 ? 'wl' : 'wr', [s * .22, 0, .16]); w.add(fold([[0, 0, .14], [s * .7, .04, .02], [s * .8, 0, -.4], [s * .5, .02, -.3], [0, 0, -.2]], [[0, 1, 3], [1, 2, 3], [0, 3, 4]]), { m: 'paper', c: 0xf8c84c }); });
      const t = b.part('tail', [0, 0, -.72]); for (const [x, y, c] of [[.1, .12, 0xe83e4c], [-.1, .1, 0xf8c84c], [0, -.12, 0xfaf0e0]]) t.add(taper([[x * .4, y * .4, .04], [x * 2, y, -.4], [x * 1.4, y * 1.8, -.9]], (q) => .08 * (1 - q * .5), 10, 5), { m: 'paper', c, s: [1, .35, 1] });
    }, anim(v, e) { flap(v, e, 8, .4); const w = v.time * 5 + v.seed * 6; v.parts.body.rotation.y = S(w) * .16; v.parts.tail.rotation.y = S(w - 1) * .5; } },

  steamer: { R: .55, H: 1.3, scrap: 'wood', col: 0xe2b468,
    make(k) {
      const b = k.part('body', [0, .14, 0]); for (const [y, c] of [[0, 0xd8a45c], [.36, 0xeabf78]]) { b.add(lathe([[0, y], [.48, y], [.48, y + .32], [.44, y + .32], [.44, y + .08], [0, y + .08]], 28), { m: 'wood', c }); for (const h of [.05, .27]) b.add(tor(.485, .026, 30, 5), { m: 'wood', c: 0x9a6430, p: [0, y + h, 0], r: [PI / 2, 0, 0] }); } both((s) => { b.add(sph(.1, 12, 9), { m: 'gloss', c: 0xfffaf0, p: [s * .17, .52, .46] }); eye(b, s * .16, .52, .55, .052); }); brows(b, .18, .66, .49, 0x5a3018); b.add(box(.3, .05, .06, .02), { m: 'felt', c: 0x3a1c18, p: [0, .33, .49] });
      const l = k.part('lid', [0, .84, 0]); l.add(lathe([[0, .2], [.3, .15], [.5, 0], [.5, -.05], [0, -.05]], 28), { m: 'wood', c: 0xf0ca88 }); for (let i = 0; i < 5; i++) l.add(tube([[-.42 + i * .21, .04, -.24], [-.3 + i * .15, .19, 0], [-.42 + i * .21, .04, .24]], .016, 8, 4), { m: 'wood', c: 0x9a6430 }); l.add(sph(.09, 12, 9), { m: 'gloss', c: 0xc83c44, p: [0, .25, 0] }); const m = k.part('steam', [0, .9, 0]); ring(5, (a) => m.add(sph(.17, 10, 8), { c: 0xffffff, p: [C(a) * .3, .1, S(a) * .3] })); feet(k, .22, 0x9a6430, .14, 'wood');
    }, anim(v, e) { trot(v, e, .14, .5); const a = e.attackT || 0, p = v.parts; p.lid.position.y = .84 + a * .22 + Math.abs(S(v.time * 26)) * .1 * a + v.strike * .9; p.lid.rotation.z = S(v.time * 22) * .14 * a + v.strike * .6; const q = a * .9 + v.strike * 1.5; p.steam.scale.setScalar(Math.max(.01, q)); p.steam.position.y = .8 + v.strike * .5; const g = 1 + a * .14; p.body.scale.set(g, 1, g); } },

  waver: { R: .6, H: 1.55, scrap: 'wood', col: 0xf8f2e6, // it brought luck to the wrong shop
    make(k) {
      const b = k.part('body', [0, .08, 0]), W = 0xfcf6ea, G = 0xf2c04c; b.add(lathe([[0, 0], [.42, .02], [.5, .22], [.42, .56], [.3, .72], [0, .74]], 26), { m: 'gloss', c: W, c2: 0xd8c8b4 }); b.add(sph(.4, 24, 18), { m: 'gloss', c: W, p: [0, 1.02, .02], s: [1.08, .92, .95] }); both((s) => { b.add(lathe([[0, .26], [.15, 0]], 12), { m: 'gloss', c: W, p: [s * .27, 1.28, 0], r: [0, 0, -s * .3] }); b.add(lathe([[0, .17], [.09, 0]], 10), { m: 'gloss', c: 0xe04a54, p: [s * .27, 1.29, .05], r: [0, 0, -s * .3] }); b.add(tube([[s * .08, 1.05, .39], [s * .17, 1.12, .38], [s * .26, 1.05, .34]], .022, 8, 5), { m: 'felt', c: INK }); for (const y of [.92, .98]) b.add(tube([[s * .2, y, .36], [s * .42, y + .02, .26]], .008, 3, 3), { m: 'thread', c: INK }); });
      b.add(sph(.04, 8, 6), { m: 'gloss', c: 0xe04a54, p: [0, .98, .41] }); b.add(tor(.31, .055, 24, 7), { m: 'cloth', c: 0xe04a54, p: [0, .72, 0], r: [PI / 2, 0, 0] }); b.add(sph(.1, 14, 10), { m: 'brass', c: G, p: [0, .64, .31] }); b.add(ext(shape(arc(16, (t) => { const a = t * TAU; return [C(a) * .15, S(a) * .23]; })), .05, .02), { m: 'brass', c: G, p: [.06, .34, .48], r: [-.1, 0, 0] }); b.add(sph(.13, 12, 9), { m: 'gloss', c: W, p: [-.24, .46, .4] });
      const m = k.part('arm', [.36, .8, .06]); m.add(taper([[0, 0, 0], [.2, .24, .02], [.2, .56, .04]], (t) => .12 + t * .02, 9, 10), { m: 'gloss', c: W }); m.add(sph(.17, 14, 10), { m: 'gloss', c: W, p: [.2, .66, .05], s: [1, 1, .8] }); for (let i = -1; i <= 1; i++) m.add(lathe([[0, .14], [.03, 0]], 6), { m: 'brass', c: G, p: [.2 + i * .1, .76, .14], r: [.8, 0, 0] }); feet(k, .2, W, .14, 'gloss');
    }, anim(v, e) { trot(v, e, .08, .4); const a = e.attackT || 0, m = v.parts.arm; m.rotation.x = a > 0 ? -.5 - a * .6 : S(v.time * 4) * .35 + v.strike * 1.6; m.rotation.y = a * .8 - v.strike * 2.4; m.rotation.z = -v.strike * 1.1; v.parts.body.rotation.y = a * .5 - v.strike * .8; } },

  // ================================================================ the Rooftops
  pigeon: { R: .52, H: 1.05, scrap: 'paper', col: 0xa8b0d0,
    make(k) {
      const b = k.part('body', [0, .3, 0]), G = 0xaab2d2; b.add(sph(.42, 22, 16), { c: G, c2: 0x7078a4, p: [0, .1, -.02], s: [.92, .88, 1.14] }); for (const x of [.36, -.36]) { b.add(sph(.3, 14, 10), { c: 0x8c94bc, p: [x, .14, -.1], s: [.3, .7, 1.2] }); for (const z of [-.18, -.32]) b.add(box(.06, .3, .07, .02), { c: 0x3c4270, p: [x * 1.12, .14, z], r: [.4, 0, 0] }); } b.add(fold([[.12, .1, -.4], [-.12, .1, -.4], [.24, .06, -.86], [-.24, .06, -.86]], [[0, 2, 1], [1, 2, 3]]), { m: 'paper', c: 0x5c6494 });
      const h = b.part('head', [0, .4, .28]); h.add(taper([[0, -.18, -.02], [0, .02, .04], [0, .16, .08]], (t) => .22 - t * .06, 9, 12), { c: 0x58b49c, c2: 0xb070b8 }); h.add(sph(.18, 16, 12), { c: 0x8c94bc, p: [0, .24, .1] }); h.add(lathe([[0, .17], [.05, 0]], 8), { m: 'gloss', c: 0x4a4448, p: [0, .2, .26], r: [PI / 2 + .3, 0, 0] }); h.add(sph(.045, 8, 6), { c: 0xffffff, p: [0, .24, .27] }); both((s) => { h.add(sph(.065, 10, 8), { m: 'gloss', c: 0xf4a03c, p: [s * .13, .28, .19] }); eye(h, s * .16, .28, .22, .035); });
      both((s) => { const l = k.part(s > 0 ? 'fl' : 'fr', [s * .15, .1, 0]); l.add(cyl(.03, .03, .22, 6), { c: 0xe05c60, p: [0, .06, 0] }); for (const a of [-.5, 0, .5]) l.add(cap(.025, .13, 5), { c: 0xe05c60, p: [S(a) * .08, -.06, .08 * C(a)], r: [PI / 2, 0, -a] }); });
    }, anim(v, e) { trot(v, e, .3); const w = v.walk * 4.4, h = v.parts.head; h.position.z = .28 + S(w) * .1 * go(v) - (e.attackT || 0) * .12 + v.strike * .2; h.rotation.x = S(w) * .1 * go(v); } },

  bat: { R: .55, H: .8, scrap: 'paper', col: 0x9c70d0,
    make(k) {
      const b = k.part('body', [0, 0, 0]); b.add(sph(.32, 20, 14), { c: 0x9c70d0, c2: 0x5a3c90, s: [1, 1.08, .92] }); both((s) => { b.add(ext(shape([[-.14, 0], [.14, 0], [.05, .42]]), .05, .03), { c: 0x9c70d0, p: [s * .17, .2, 0], r: [0, 0, -s * .3] }); b.add(ext(shape([[-.07, 0], [.07, 0], [.03, .26]]), .04, .01), { c: 0xf0a8b8, p: [s * .18, .23, .06], r: [0, 0, -s * .3] }); b.add(sph(.09, 12, 9), { m: 'gloss', c: 0xfff4c0, p: [s * .13, .06, .27] }); eye(b, s * .13, .06, .345, .045); b.add(lathe([[0, .1], [.025, 0]], 6), { m: 'gloss', c: 0xffffff, p: [s * .07, -.1, .3], r: [PI, 0, 0] }); });
      both((s) => k.part(s > 0 ? 'wl' : 'wr', [s * .22, .06, 0]).add(fold([[0, .04, .1], [s * .5, .2, .12], [s * 1.2, .06, 0], [s * 1.02, 0, -.32], [s * .78, .04, -.2], [s * .6, 0, -.42], [s * .36, .02, -.24], [0, -.02, -.2]], [[0, 1, 7], [1, 6, 7], [1, 5, 6], [1, 4, 5], [1, 3, 4], [1, 2, 3]]), { m: 'paper', c: 0x7a50b4, c2: 0x4a2c80 }));
    }, anim(v, e) { flap(v, e, 14, .75); } },

  slate: { R: .58, H: 1.2, scrap: 'wood', col: 0x4c78bc,
    make(k) {
      const b = k.part('body', [0, .3, 0]); b.add(ext(shape([[-.46, .9], [.46, .9], [.46, .16], ...arc(10, (t) => [C(t * PI) * .46, .16 - S(t * PI) * .24])]), .13, .035), { m: 'steel', c: 0x5a86c8, c2: 0x34548c }); both((s) => b.add(cyl(.045, .045, .2, 8), { m: 'brass', c: 0xf0c060, p: [s * .3, .8, 0], r: [PI / 2, 0, 0] })); const c = 0xf8f8f0; both((s) => { b.add(tor(.1, .02, 18, 5), { m: 'paper', c, p: [s * .18, .48, .11] }); eye(b, s * .16, .47, .11, .05); b.add(cap(.018, .16, 5), { m: 'paper', c, p: [s * .19, .66, .11], r: [0, 0, PI / 2 + s * .45] }); }); b.add(tube([[-.2, .2, .11], [-.1, .28, .11], [0, .2, .11], [.1, .28, .11], [.2, .2, .11]], .02, 14, 4), { m: 'paper', c }); b.add(sph(.2, 12, 7), { c: 0x86b05c, p: [-.36, .88, .02], s: [1, .4, .7], w: .2 });
      both((s) => k.part(s > 0 ? 'fl' : 'fr', [s * .2, .18, 0]).add(cap(.06, .2, 8), { m: 'steel', c: 0x34548c }));
    }, anim(v, e) { body(v, e, .4); const p = v.parts, a = e.attackT || 0, w = v.walk * 2.6, k = go(v); p.fl.rotation.x = S(w) * .8 * k; p.fr.rotation.x = -S(w) * .8 * k; p.body.position.y = .3 + Math.abs(S(w)) * .08 * k; v.flat = (v.flat || 0) + ((hit(e) ? 1 : 0) - (v.flat || 0)) * .25; p.body.rotation.x = -a * .5 + v.flat * 1.25; p.body.position.y += -v.flat * .1; } },

  chimney: { R: .58, H: 1.55, scrap: 'wood', col: 0xf0e4d0,
    make(k) {
      const b = k.part('body', [0, .14, 0]); b.add(lathe([[0, 0], [.42, 0], [.44, .1], [.36, .16], [.31, .7], [.32, .94], [.42, .98], [.43, 1.1], [.34, 1.12], [.27, 1.06], [.26, .8]], 24), { m: 'gloss', c: 0xf6ead6, c2: 0xc8a48c }); b.add(cyl(.27, .27, .04, 20), { m: 'felt', c: 0x1c1420, p: [0, 1.0, 0] }); for (const y of [.3, .84]) b.add(tor(.335, .032, 24, 6), { m: 'gloss', c: 0x3c6ca8, p: [0, y, 0], r: [PI / 2, 0, 0] }); ring(10, (a) => b.add(sph(.05, 8, 6), { m: 'felt', c: 0x5a4a58, p: [C(a) * .4, 1.06 - (S(a * 3) + 1) * .06, S(a) * .4], s: [1, 1.8, .6] }));
      both((s) => { b.add(sph(.095, 12, 9), { m: 'gloss', c: 0xffffff, p: [s * .13, .62, .29] }); eye(b, s * .13, .62, .37, .05); }); brows(b, .15, .75, .33); b.add(sph(.08, 12, 8), { m: 'eye', c: INK, p: [0, .44, .33], s: [1, .8, .4] }); feet(k, .2, 0x9a6050, .15, 'gloss'); const m = k.part('puff', [0, 1.2, 0]); for (const [x, y, q] of [[0, 0, .2], [.12, .2, .16], [-.06, .34, .13]]) m.add(sph(q, 12, 9), { c: 0x6a6478, p: [x, y, 0], w: .1 });
    }, anim(v, e) { trot(v, e, .14, .4); const a = e.attackT || 0, p = v.parts, q = 1 + a * .24 - v.strike * .26; p.body.scale.set(q, 1 - a * .16 + v.strike * .24, q); p.puff.position.y = 1.2 + (v.time * .5 % .5) + v.strike * .5; p.puff.scale.setScalar(.5 + a * .5 + S(v.time * 3) * .08); } },

  // ================================================================ the Home Street
  news: { R: .5, H: 1.3, scrap: 'paper', col: 0xf4f0e4, // there was a picture on page nine
    make(k) {
      const b = k.part('body', [0, .5, 0]); b.add(sph(.44, 11, 8), { m: 'paper', c: 0xf8f4e8, c2: 0xb4b0b8, w: .3, flat: true }); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = -.6 + (i / 26) * 1.2, q = Math.sqrt(1 - y * y * .8) * .45; if (S(a) > .55 && y > -.3 && y < .4) continue; b.add(box(.18, .024, .012, .004, 1), { m: 'paper', c: 0x4a4656, p: [C(a) * q, y * .43, S(a) * q], r: [0, PI / 2 - a, 0] }); } both((s) => { b.add(sph(.085, 12, 9), { m: 'gloss', c: 0xffffff, p: [s * .15, .08, .42] }); eye(b, s * .15, .08, .49, .05); }); brows(b, .16, .2, .45);
      b.add(fold([[-.46, .3, 0], [.46, .3, 0], [0, .3, .26], [0, .3, -.26], [0, .78, 0]], [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4]]), { m: 'paper', c: 0xffffff, c2: 0xc8c4cc }); b.add(box(.26, .03, .02, .004, 1), { m: 'paper', c: 0x4a4656, p: [0, .46, .18], r: [-.5, 0, 0] }); feet(k, .18, 0x3a4470, .14);
    }, anim(v, e) { trot(v, e, .5); } },

  poster: { R: .58, H: 1.1, scrap: 'paper', col: 0xf8e8b8,
    make(k) {
      const b = k.part('body', [0, .04, 0], [-.5, 0, 0]); b.add(ext(shape([[-.42, .56], [.42, .56], [.42, -.4], [.24, -.5], [.12, -.38], [-.04, -.56], [-.2, -.42], [-.42, -.52]]), .02, .01), { m: 'paper', c: 0xfdf0c8 }); b.add(ext(shape([[-.29, .28], [.29, .28], [.29, -.2], [-.29, -.2]]), .02, .005), { m: 'paper', c: 0x7c90c0, p: [0, .02, .02] }); b.add(box(.62, .1, .02, .005, 1), { m: 'paper', c: 0x3a3450, p: [0, .44, .025] }); // the face in the picture has been rained on
      b.add(sph(.15, 14, 10), { m: 'paper', c: 0xf4ead8, p: [0, .02, .04], s: [1, 1, .15] }); both((s) => { b.add(ext(shape([[-.06, 0], [.06, 0], [s * .06, .15]]), .01, .003), { m: 'paper', c: 0xf4ead8, p: [s * .1, .13, .04] }); eye(b, s * .065, .05, .06, .032); b.add(tube([[s * .065, .0, .06], [s * .07, -.14, .06]], .008, 3, 3), { m: 'paper', c: 0x3a5a98 }); }); both((s) => b.add(box(.2, .1, .02, .01), { m: 'paper', c: 0xb8d8d8, p: [s * .38, .54, .03], r: [0, 0, -s * .7] }));
      wings(k, [[0, .1, .2], [.52, .16, .18], [1.02, .04, -.02], [.8, .04, -.42], [.12, 0, -.24], [.5, .16, -.08]], WING, 0xfdf0c8, .06);
    }, anim(v, e) { flap(v, e, 8, .55); v.parts.body.rotation.z = S(v.time * 2.6 + v.seed * 6) * .2; } },

  dustbin: { R: .65, H: 1.5, scrap: 'metal', col: 0x6cae8c,
    make(k) {
      const b = k.part('body', [0, .12, 0]); b.add(lathe([[0, 0], [.4, 0], [.48, .92], [.43, .92], [.38, .06], [0, .06]], 26), { m: 'steel', c: 0x86c4a4, c2: 0x4a7c68 }); ring(14, (a) => b.add(cyl(.022, .022, .8, 5), { m: 'steel', c: 0xa8dcc0, p: [C(a) * .455, .46, S(a) * .455], r: [S(a) * .085, 0, -C(a) * .085] })); for (const y of [.1, .84]) b.add(tor(.43 + y * .06, .03, 26, 6), { m: 'steel', c: 0x4a7c68, p: [0, y, 0], r: [PI / 2, 0, 0] }); b.add(sph(.4, 14, 8, 0, TAU, 0, PI / 2), { m: 'felt', c: 0x2a2434, p: [0, .84, 0], s: [1, .5, 1] }); both((s) => b.add(sph(.075, 10, 8), { m: 'glow', c: 0xffe27a, p: [s * .14, 1.0, .24], ao: 0 })); b.add(fold([[.1, 1, -.1], [.3, 1.32, -.14], [.42, 1.06, -.1]], [[0, 1, 2]]), { m: 'paper', c: 0xf4e4b0 }); b.add(tube([[-.2, .98, -.1], [-.36, 1.24, -.1], [-.5, 1.1, 0]], .035, 8, 5), { m: 'gloss', c: 0xe8c8d0 });
      const l = k.part('lid', [0, .62, .52]); l.add(lathe([[0, .13], [.3, .1], [.5, .02], [.5, -.04], [0, -.02]], 28), { m: 'steel', c: 0xa8dcc0, r: [PI / 2, 0, 0] }); l.add(tor(.13, .035, 14, 6, PI), { m: 'steel', c: 0x4a7c68, p: [0, 0, .13], r: [0, PI / 2, PI / 2] }); l.add(tor(.36, .02, 26, 5), { m: 'steel', c: 0x4a7c68, p: [0, 0, .09] }); feet(k, .2, 0x3a4a48, .15, 'steel');
    }, anim(v, e) { trot(v, e, .12, .5); const a = e.attackT || 0, l = v.parts.lid; l.position.z = .52 - a * .12 + hit(e) * .24; l.position.y = .62 + Math.abs(S(v.walk * 2.2)) * .06; l.rotation.z = S(v.walk * 2.2) * .12 * go(v); l.rotation.x = v.limp * 1.1; l.position.y -= v.limp * .4; } },
};
