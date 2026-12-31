// The small enemies of The Night Shift. Same shape of entry as foes.js.
// The floors of the city are dark, wet and lit from the side, so everything here is pale or loud, with one thing on it that glows.
import { box, sph, cyl, cap, tor, lathe, tube, taper, ext, shape, fold } from './build.js';
import { INK, WING, arc, body, both, eye, eyes, feet, flap, leap, ring, trot } from './foes.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos;
export const go = (v, top = 2) => Math.min(1, v.speed / top);
export const frown = (b, y, z, w, c = INK) => b.add(tube([[-w, y - w * .3, z - .02], [0, y + w * .25, z], [w, y - w * .3, z - .02]], .022, 8, 5), { m: 'felt', c });
export const smile = (b, y, z, w, c = INK) => b.add(tube([[-w, y + w * .35, z - .02], [0, y - w * .25, z], [w, y + w * .35, z - .02]], .022, 8, 5), { m: 'felt', c });
/** Heavy eyelids: nobody here has slept. */
export const tired = (b, x, y, z, r, c, rx = -.2) => { eyes(b, x, y, z, r, rx); both((s) => b.add(sph(r * 1.18, 12, 8, 0, TAU, 0, PI * .42), { m: 'gloss', c, p: [s * x, y + r * .1, z - r * .1], r: [.5 + rx, 0, -s * .2], s: [1, 1, .8] })); };
export const both4 = (f) => { for (const x of [1, -1]) for (const z of [1, -1]) f(x, z); };
export const LED = 0x6cd4ff, AMB = 0xffb84c;
/** Figures made of small lit bars, as on a till. */
export const seg = (b, n, x, y, z, h, c, r = [0, 0, 0]) => { const on = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' }[n], w = h * .5, t = h * .1, P = { a: [0, h / 2, 1], g: [0, 0, 1], d: [0, -h / 2, 1], b: [w / 2, h / 4, 0], c: [w / 2, -h / 4, 0], e: [-w / 2, -h / 4, 0], f: [-w / 2, h / 4, 0] }; for (const k of on) { const [px, py, flat] = P[k]; b.add(box(flat ? w * .8 : t, flat ? t : h * .42, .02, .004, 1), { m: 'glow', c, p: [x + px, y + py, z], r, ao: 0 }); } };

export const SHIFTFOES = {
  // ================================================================ the lesson
  deadbulb: { R: .5, H: 1.35, scrap: 'glass', col: 0xf4e8c0, // it went at ten past four, and nobody has changed it
    make(k) {
      const b = k.part('body', [0, .3, 0]); b.add(lathe([[0, 0], [.2, 0], [.24, .06], [.2, .12], [.25, .18], [.21, .24], [.25, .3], [.2, .36], [0, .36]], 20), { m: 'steel', c: 0xb8bcc8, c2: 0x70748c });
      b.add(lathe([[.2, .34], [.26, .42], [.44, .62], [.48, .82], [.36, 1.02], [.14, 1.12], [0, 1.13]], 28), { m: 'gloss', c: 0xfff0cc, c2: 0xb49c94 }); b.add(tube([[-.2, .44, .24], [-.13, .5, .32], [-.06, .43, .3], [.02, .5, .33], [.09, .43, .3], [.2, .46, .24]], .014, 20, 5), { m: 'felt', c: 0xa8745c });
      b.add(sph(.2, 14, 9), { m: 'felt', c: 0x54485c, p: [.14, .98, -.16], s: [1, .5, 1] }); tired(b, .16, .84, .41, .066, 0xe8d0a8); frown(b, .66, .45, .08); feet(k, .17, 0x54586c, .13);
    }, anim(v, e, t) { trot(v, e, .3); v.parts.body.rotation.y = S(t * 2) * .2; } },

  // ================================================================ the Last Bus
  ticket: { R: .5, H: 1.3, scrap: 'paper', col: 0xffe0a0, // valid for one journey, and it was yesterday's
    make(k) {
      const b = k.part('body', [0, .12, 0]); const z = (x, y) => .16 + S(y * 4 + x * 3) * .09;
      for (const [zz, c] of [[0, 0xffe6b0], [-.05, 0xe8b470]]) { const V = [], T = [], nx = 5, ny = 7; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = (i / nx - .5) * .86, y = j / ny * 1.16; V.push([x + S(j * 9 + i) * .02, y, z(x, y) + zz + S(i * 7 + j * 3) * .025]); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; if (zz) T.push([a, a + nx + 1, a + 1], [a + 1, a + nx + 1, a + nx + 2]); else T.push([a, a + 1, a + nx + 1], [a + 1, a + nx + 2, a + nx + 1]); } b.add(fold(V, T), { m: 'paper', c, flat: true }); }
      b.add(box(.86, .2, .05, .01), { m: 'paper', c: 0xe85c3c, p: [0, 1.06, .1], r: [-.2, 0, 0] }); for (let i = 0; i < 6; i++) b.add(sph(.045, 8, 6), { m: 'felt', c: 0x3c2430, p: [-.36 + i * .144, .03, .2], s: [1, 1, .4] });
      eyes(b, .16, .8, .3, .066, -.1); frown(b, .58, .33, .11); for (const [y, w] of [[.42, .5], [.32, .36], [.22, .44]]) b.add(box(w, .04, .02, .006, 1), { m: 'felt', c: 0x7c4c50, p: [-.05, y, .32 - (y < .4 ? .03 : 0)] }); feet(k, .18, 0xc84c34, .12);
    }, anim(v, e, t) { trot(v, e, .12); v.parts.body.rotation.x = S(t * 6) * .06 * go(v); } },

  strap: { R: .52, H: 1, scrap: 'cloth', col: 0xffb040, // the ones people hold on to. This one let go
    make(k) {
      const b = k.part('body', [0, .06, 0]); b.add(tor(.36, .085, 30, 9), { m: 'gloss', c: 0xfff0d8, c2: 0xd8b8a0, p: [0, 0, .08], r: [PI / 2 - .5, 0, 0], s: [1.15, .9, 1] }); b.add(taper([[0, .16, -.26], [0, .34, -.5], [0, .3, -.86], [0, .5, -1.1]], (t) => .09 - t * .02, 14, 8), { m: 'cloth', c: 0xf09030, c2: 0xb85c2c, s: [1.5, 1, 1] }); b.add(box(.3, .16, .12, .04), { m: 'steel', c: 0xc8d0dc, p: [0, .2, -.26], r: [-.6, 0, 0] });
      eyes(b, .12, .13, .37, .06, -.5); frown(b, .02, .44, .07);
      both((s) => { const w = k.part(s > 0 ? 'wl' : 'wr', [s * .3, .06, 0]); w.add(taper([[0, 0, 0], [s * .4, .1, -.05], [s * .84, .02, -.24], [s * 1.02, .06, -.5]], (t) => .13 * (1 - t * .5), 14, 8), { m: 'cloth', c: 0xffa83c, s: [1, .4, 1] }); for (let i = 0; i < 4; i++) w.add(sph(.028, 7, 5), { m: 'thread', c: 0xfff0c8, p: [s * (.2 + i * .19), .1 - i * .012, -.03 - i * i * .032] }); });
    }, anim(v, e) { flap(v, e, 9, .6); } },

  satchel: { R: .62, H: 1.25, scrap: 'cloth', col: 0xc8683c, // left on the seat. It would like to be collected
    make(k) {
      const b = k.part('body', [0, .18, 0]); b.add(box(1.02, .78, .5, .14, 3), { m: 'cloth', c: 0xd87844, c2: 0x8c4434, p: [0, .42, 0], w: .03 }); const f = b.part('flap', [0, .8, -.1], [.1, 0, 0]); f.add(box(1.08, .1, .62, .05), { m: 'cloth', c: 0xe88c50, p: [0, .02, .24] }); f.add(box(1.06, .42, .09, .04), { m: 'cloth', c: 0xe88c50, p: [0, -.16, .54], r: [.12, 0, 0] });
      both((s) => { f.add(box(.14, .5, .05, .02), { m: 'cloth', c: 0x5c3034, p: [s * .3, -.22, .6], r: [.12, 0, 0] }); f.add(box(.19, .15, .07, .03), { m: 'brass', c: 0xffd070, p: [s * .3, -.42, .59] }); b.add(tor(.09, .025, 14, 6), { m: 'brass', c: 0xffd070, p: [s * .53, .62, 0], r: [0, PI / 2, 0] }); });
      eyes(f, .13, -.1, .61, .07, .05); b.add(box(.7, .13, .1, .04), { m: 'felt', c: 0x2c1420, p: [0, .22, .24] }); for (let i = 0; i < 5; i++) b.add(ext(shape([[-.055, .09], [.055, .09], [0, -.04]]), .03, .008, 2), { m: 'paper', c: 0xfff4dc, p: [-.24 + i * .12, .24, .28] }); b.add(tube([[-.5, .66, 0], [-.6, 1.12, -.1], [0, 1.32, -.16], [.6, 1.12, -.1], [.5, .66, 0]], .05, 24, 7), { m: 'cloth', c: 0x5c3034 }); b.add(box(.3, .2, .03, .01), { m: 'paper', c: 0xfff4dc, p: [.54, .4, .06], r: [0, PI / 2, .2] }); feet(k, .3, 0x5c3034, .17);
    }, anim(v, e, t) { trot(v, e, .18); const a = e.attackT || 0; v.parts.flap.rotation.x = .1 - a * .9 - Math.abs(S(v.walk * 2.2)) * .16 * go(v) + v.strike * .4; } },

  // ================================================================ the All-Night Diner
  friedegg: { R: .56, H: .85, scrap: 'stuff', col: 0xffc030, // over easy
    make(k) {
      const b = k.part('body', [0, .22, 0]); b.add(ext(shape(arc(30, (t) => { const a = t * TAU, r = .54 + S(a * 3 + 1) * .07 + S(a * 5) * .045; return [S(a) * r, C(a) * r]; })), .09, .05, 4), { m: 'gloss', c: 0xfffaf0, c2: 0xf0d8c8, r: [-PI / 2, 0, 0] }); for (let i = 0; i < 12; i++) { const a = i * 2.4; b.add(sph(.05 + (i % 3) * .015, 8, 6), { m: 'gloss', c: 0xd89048, p: [S(a) * .57, .06, C(a) * .57], s: [1, .5, 1] }); }
      b.add(sph(.33, 26, 16), { m: 'gloss', c: 0xffc42c, c2: 0xf08c1c, p: [0, .2, .02], s: [1, .86, 1] }); b.add(sph(.07, 10, 7), { m: 'glow', c: 0xfff4c8, p: [-.13, .44, .06], s: [1.3, .5, 1], ao: 0 }); tired(b, .12, .3, .28, .06, 0xf0a020, -.35); smile(b, .15, .33, .08, 0x7c3c1c); feet(k, .2, 0xf0a83c, .11);
    }, anim(v, e, t) { trot(v, e, .22); const j = 1 + S(t * 5) * .03 + S(v.walk * 4.4) * .05 * go(v); v.parts.body.scale.set(1 / j, j, 1 / j); } },

  napkin: { R: .52, H: .8, scrap: 'paper', col: 0xffffff,
    make(k) {
      const b = k.part('body', [0, .05, 0]); b.add(ext(shape([[-.18, -.42], [.18, -.42], [.13, .5], [0, .62], [-.13, .5]]), .1, .03, 2), { m: 'paper', c: 0xffffff, c2: 0xd8dcf0, r: [PI / 2, 0, 0], p: [0, .08, 0] }); b.add(tor(.2, .07, 22, 8), { m: 'steel', c: 0xf0c860, p: [0, .04, -.02], s: [1, .7, 1.6] }); eyes(b, .075, .15, .46, .052, -.6);
      both((s) => { const w = k.part(s > 0 ? 'wl' : 'wr', [s * .12, .06, 0]); w.add(fold([[0, 0, .3], [.5, .12, .56], [1.06, .02, .4], [1, .1, -.12], [.7, .02, -.56], [0, 0, -.26], [.46, .16, .06]].map(([x, y, z]) => [x * s, y, z]), [[0, 6, 1], [1, 6, 2], [2, 6, 3], [3, 6, 4], [4, 6, 5]]), { m: 'paper', c: 0xffffff }); for (const q of [.46, .74]) for (let i = 0; i < 3; i++) w.add(sph(.05, 7, 5), { m: 'cloth', c: 0xf0584c, p: [s * q, .15 - q * .05, .3 - i * .26], s: [1, .3, 1] }); });
    }, anim(v, e) { flap(v, e, 10, .64); } },

  barstool: { R: .62, H: 1.5, scrap: 'metal', col: 0xf0484c,
    make(k) {
      k.add(lathe([[0, 0], [.42, 0], [.44, .06], [.2, .12], [.09, .2], [.09, .3], [0, .3]], 26), { m: 'steel', c: 0xe0e8f4, c2: 0x8090b0 }); const b = k.part('body', [0, .28, 0]); b.add(cyl(.075, .09, .66, 16), { m: 'steel', c: 0xf0f4fc, p: [0, .3, 0] }); b.add(tor(.32, .035, 28, 7), { m: 'steel', c: 0xf0f4fc, p: [0, .24, 0], r: [PI / 2, 0, 0] }); for (let i = 0; i < 3; i++) b.add(cyl(.02, .02, .32, 6), { m: 'steel', c: 0xd0d8e8, p: [S(i * 2.1) * .16, .24, C(i * 2.1) * .16], r: [PI / 2, 0, -i * 2.1, 'XYZ'] });
      const t = b.part('top', [0, .62, 0]); t.add(lathe([[0, 0], [.42, 0], [.52, .08], [.52, .2], [.44, .32], [0, .38]], 32), { m: 'gloss', c: 0xf4505c, c2: 0xb02c40 }); t.add(tor(.52, .045, 34, 8), { m: 'steel', c: 0xf8fcff, p: [0, .1, 0], r: [PI / 2, 0, 0] }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; t.add(tube([[S(a) * .08, .37, C(a) * .08], [S(a) * .3, .36, C(a) * .3], [S(a) * .5, .24, C(a) * .5]], .014, 8, 5), { m: 'thread', c: 0x8c2438 }); } t.add(sph(.07, 12, 8), { m: 'steel', c: 0xf8fcff, p: [0, .37, 0], s: [1, .5, 1] }); eyes(t, .15, .2, .49, .072, -.1); frown(t, .06, .51, .08);
    }, anim(v, e, t, dt) { body(v, e, .4); const a = e.attackT || 0; v.sp = (v.sp || 0) + dt * (a * 26 + v.strike * 30); v.parts.top.rotation.y = v.sp + S(t * 2) * .2; v.parts.body.rotation.z = S(v.walk * 2) * .16 * go(v); } },

  ketchup: { R: .46, H: 1.7, scrap: 'stuff', col: 0xff4c38,
    make(k) {
      const b = k.part('body', [0, .06, 0]); b.add(lathe([[0, 0], [.36, 0], [.4, .08], [.4, .72], [.3, .92], [.2, 1.02], [0, 1.02]], 28), { m: 'gloss', c: 0xff5440, c2: 0xc02c2c }); b.add(cyl(.41, .41, .4, 28), { m: 'paper', c: 0xfff4dc, p: [0, .42, 0] }); b.add(sph(.13, 14, 10), { m: 'gloss', c: 0xff5440, p: [0, .24, .4], s: [1, .9, .3] }); b.add(ext(shape([[0, .1], [.03, .03], [.1, .05], [.04, 0], [0, .02], [-.04, 0], [-.1, .05], [-.03, .03]]), .02, .005, 2), { c: 0x5ca048, p: [0, .33, .42] });
      const h = b.part('cap', [0, 1.02, 0]); h.add(cyl(.22, .24, .14, 22), { m: 'gloss', c: 0xfff8ec, p: [0, .06, 0] }); h.add(lathe([[.18, .12], [.13, .22], [.055, .5], [.03, .52], [0, .52]], 18), { m: 'gloss', c: 0xfff8ec }); h.add(sph(.055, 9, 7), { m: 'gloss', c: 0xff4830, p: [0, .54, 0] }); tired(b, .13, .56, .4, .062, 0xffe8c8, 0); b.add(tube([[-.07, .46, .42], [0, .44, .43], [.07, .47, .42]], .018, 6, 5), { m: 'felt', c: INK });
    }, anim(v, e, t) { const a = e.attackT || 0; body(v, e, .5); v.parts.body.rotation.x = -a * .1 + v.strike * .7; const q = 1 - a * .18 + v.strike * .25; v.parts.body.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); v.parts.cap.rotation.z = S(t * 2.4) * .06 + S(t * 40) * .1 * a; } },

  // ================================================================ the Laundrette
  suds: { R: .52, H: 1.05, scrap: 'glass', col: 0xc8f4ff, // one bubble by itself is nothing. They know that
    make(k) {
      const b = k.part('body', [0, .16, 0]); for (const [x, y, z, r] of [[0, .4, 0, .4], [.32, .24, .1, .26], [-.32, .26, .08, .27], [.1, .2, .3, .24], [-.12, .16, -.28, .25], [.2, .7, -.04, .2], [-.22, .72, .02, .17], [0, .9, 0, .13]]) { b.add(sph(r, 20, 14), { m: 'gloss', c: 0xf0fcff, c2: 0xa8c8f4, p: [x, y, z] }); b.add(sph(r * .2, 8, 6), { m: 'glow', c: 0xffffff, p: [x - r * .4, y + r * .56, z + r * .58], ao: 0 }); } for (const [x, y, z, c] of [[.44, .34, .24, 0xffb8e4], [-.4, .42, .22, 0xffe8a0], [.1, .72, .3, 0xb0f0d0]]) b.add(sph(.06, 9, 7), { m: 'gloss', c, p: [x, y, z] });
      eyes(b, .14, .5, .36, .066, -.2); b.add(sph(.05, 10, 8), { m: 'felt', c: INK, p: [0, .34, .5], s: [1, 1.2, .5] }); feet(k, .18, 0x7cb8e8, .12);
    }, anim(v, e, t) { trot(v, e, .16); const j = 1 + S(t * 4 + v.seed * 6) * .05; v.parts.body.scale.set(2 - j, j, 2 - j); } },

  flyingshirt: { R: .56, H: .8, scrap: 'cloth', col: 0x7ce4c8,
    make(k) {
      const b = k.part('body', [0, .04, 0]); b.add(ext(shape([[-.3, -.56], [.3, -.56], [.27, .3], [.12, .4], [0, .3], [-.12, .4], [-.27, .3]]), .16, .05, 3), { m: 'cloth', c: 0x8cecd0, c2: 0x48a0a0, r: [PI / 2, 0, 0], p: [0, .16, 0], w: .03 }); both((s) => b.add(fold([[0, .2, .34], [s * .16, .28, .46], [s * .24, .24, .26]], [[0, 1, 2], [2, 1, 0]]), { m: 'cloth', c: 0xffffff })); for (let i = 0; i < 4; i++) b.add(cyl(.032, .032, .02, 10), { m: 'gloss', c: 0xffffff, p: [0, .22, .18 - i * .2] }); eyes(b, .12, .24, .1, .06, -1.1); b.add(box(.17, .03, .16, .01), { m: 'cloth', c: 0x64c4b0, p: [.15, .21, -.2] });
      both((s) => { const w = k.part(s > 0 ? 'wl' : 'wr', [s * .24, .1, .22]); w.add(taper([[0, 0, 0], [s * .44, .04, -.02], [s * .9, 0, -.18]], (t) => .17 - t * .05, 10, 9), { m: 'cloth', c: 0x8cecd0, c2: 0x48a0a0, s: [1, .55, 1] }); w.add(cyl(.12, .12, .12, 14), { m: 'cloth', c: 0xffffff, p: [s * .94, 0, -.2], r: [0, s * .2, PI / 2], s: [1, 1, .6] }); });
    }, anim(v, e, t) { flap(v, e, 7, .7); v.parts.body.rotation.x = S(t * 5) * .1; } },

  washbasket: { R: .62, H: 1.35, scrap: 'cloth', col: 0xffc060,
    make(k) {
      const b = k.part('body', [0, .1, 0]); b.add(lathe([[0, .04], [.42, .04], [.46, .1], [.58, .7], [.54, .72], [.44, .2], [0, .2]], 30), { m: 'gloss', c: 0xffc870, c2: 0xc8783c }); for (let j = 0; j < 3; j++) for (let i = 0; i < 14; i++) { const a = (i + .5 * (j & 1)) / 14 * TAU, r = .475 + j * .036, y = .2 + j * .16; b.add(box(.09, .1, .02, .01, 1), { m: 'felt', c: 0x6c3430, p: [S(a) * r, y, C(a) * r], r: [-.18, a, 0, 'YXZ'] }); } b.add(tor(.57, .045, 34, 8), { m: 'gloss', c: 0xffe0a0, p: [0, .7, 0], r: [PI / 2, 0, 0] });
      for (const [x, z, r, c, y] of [[0, 0, .4, 0xfff4f0, .74], [.24, .14, .26, 0xf07888, .84], [-.26, .06, .28, 0x7cc4f4, .84], [.02, -.24, .28, 0x8ce0b0, .86], [0, .06, .24, 0xffe07c, 1]]) b.add(sph(r, 16, 11), { m: 'cloth', c, p: [x, y, z], s: [1, .66, 1], w: .12 }); const s = b.part('sock', [.2, .98, .1], [0, 0, -.5]); s.add(taper([[0, 0, 0], [0, .3, 0], [.05, .42, .05], [.2, .46, .1]], () => .085, 12, 9), { m: 'cloth', c: 0xfff4f0 }); for (const y of [.1, .2]) s.add(tor(.087, .02, 14, 5), { m: 'cloth', c: 0xf0584c, p: [0, y, 0], r: [PI / 2, 0, 0] });
      eyes(b, .18, .5, .55, .08, .1); frown(b, .32, .53, .12); both((q) => b.add(tor(.13, .035, 16, 6, PI), { m: 'gloss', c: 0xffe0a0, p: [q * .58, .52, 0], r: [0, 0, -q * PI / 2] })); feet(k, .26, 0xa85c34, .15);
    }, anim(v, e, t) { trot(v, e, .1); v.parts.sock.rotation.z = -.5 + S(t * 3) * .15 - S(v.walk * 2.2) * .3 * go(v); } },

  powderbox: { R: .54, H: 1.3, scrap: 'paper', col: 0x54a8ff,
    make(k) {
      const b = k.part('body', [0, .16, 0]); b.add(box(.76, .98, .42, .03), { m: 'paper', c: 0x4c94f0, c2: 0x3458b0, p: [0, .5, 0] }); b.add(cyl(.27, .27, .03, 26), { m: 'paper', c: 0xffe04c, p: [0, .56, .215], r: [PI / 2, 0, 0] }); ring(9, (a) => b.add(ext(shape([[-.06, 0], [.06, 0], [0, .14]]), .02, .004, 2), { m: 'paper', c: 0xffe04c, p: [S(a) * .26, .56 + C(a) * .26, .205], r: [0, 0, -a] })); b.add(box(.74, .14, .02, .005), { m: 'paper', c: 0xffffff, p: [0, .14, .215] }); for (let i = 0; i < 3; i++) b.add(sph(.03, 7, 5), { m: 'paper', c: 0xf0584c, p: [-.2 + i * .2, .14, .23] });
      const l = b.part('lid', [0, .98, -.2]); l.add(box(.76, .04, .4, .015), { m: 'paper', c: 0x6cb0ff, p: [0, 0, .2] }); for (const [x, z, r] of [[-.16, 0, .13], [.1, .04, .17], [.24, -.08, .1], [-.04, -.1, .12]]) b.add(sph(r, 12, 8), { m: 'felt', c: 0xffffff, p: [x, .98, z], s: [1, .6, 1] }); eyes(b, .1, .62, .235, .056, 0); smile(b, .47, .24, .08); feet(k, .2, 0x3458b0, .13);
    }, anim(v, e, t) { trot(v, e, .16); const a = e.attackT || 0; v.parts.lid.rotation.x = -.35 - a * 1.5 + S(t * 30) * .1 * a - Math.abs(S(v.walk * 2.2)) * .25 * go(v); const q = 1 + a * .22; v.parts.body.scale.set(q, 1 + a * .05, q); } },

  // ================================================================ the Arcade
  pixel: { R: .52, H: 1.15, scrap: 'glass', col: 0x8cff70, // it fell out of a game in the corner
    make(k) {
      const b = k.part('body', [0, .16, 0]), P = ['..XXXX..', '.XXXXXX.', 'XXXXXXXX', 'XX.XX.XX', 'XXXXXXXX', '.XX..XX.', '.X.XX.X.'], q = .125; P.forEach((row, j) => [...row].forEach((ch, i) => { const x = (i - 3.5) * q, y = (P.length - 1 - j) * q + .08; if (ch === 'X') b.add(box(q * .97, q * .97, .3, .012, 1), { m: 'gloss', c: j < 2 ? 0xc4ff90 : j < 5 ? 0x8cff70 : 0x44d47c, p: [x, y, 0] }); else if (j === 3) b.add(box(q * .8, q * .8, .24, .01, 1), { m: 'eye', c: 0x120c1c, p: [x, y, .03], ao: 0 }); })); for (const i of [2, 5]) { b.add(box(q * .9, q * .9, .2, .01, 1), { m: 'glow', c: 0xf4ffd8, p: [(i - 3.5) * q * 1.4, P.length * q + .08, 0], ao: 0 }); } feet(k, .24, 0x2c9c64, .12, 'gloss');
    }, anim(v, e, t) { trot(v, e, .16); const s = Math.round(S(t * 6) * 1.4) * .05; v.parts.body.position.x = s; } }, // it moves in steps, as they did

  oldghost: { R: .52, H: 1, scrap: 'cloth', col: 0xff80d0, // it has been chasing the same person since before you were born
    make(k) {
      const b = k.part('body', [0, -.1, 0]); b.add(lathe([[0, .92], [.2, .88], [.38, .7], [.45, .42], [.46, .06], [.4, .06], [0, .1]], 28), { m: 'gloss', c: 0xff94dc, c2: 0xd04cb8 }); ring(8, (a, i) => b.add(sph(.105, 10, 8), { m: 'gloss', c: i & 1 ? 0xf070c8 : 0xff94dc, p: [S(a) * .38, .06, C(a) * .38], s: [1, .9, 1] })); both((s) => { b.add(sph(.135, 16, 12), { m: 'gloss', c: 0xffffff, p: [s * .16, .56, .35], s: [1, 1.25, .55] }); b.add(sph(.07, 12, 9), { m: 'eye', c: 0x2438a8, p: [s * .15, .53, .43], s: [1, 1.15, .5], ao: 0 }); });
      both((s) => { const w = k.part(s > 0 ? 'wl' : 'wr', [s * .4, .24, .05]); w.add(taper([[0, 0, 0], [s * .22, .04, .12], [s * .38, -.02, .3]], (t) => .12 - t * .035, 9, 9), { m: 'gloss', c: 0xff94dc }); }); b.add(sph(.05, 8, 6), { m: 'glow', c: 0xffe4f8, p: [-.16, .82, .2], s: [1.6, .7, 1], ao: 0 });
    }, anim(v, e, t) { flap(v, e, 5, .3); const q = 1 + S(t * 6) * .04; v.parts.body.scale.set(q, 2 - q, q); } },

  joystick: { R: .62, H: 1.45, scrap: 'metal', col: 0xff4c58,
    make(k) {
      const b = k.part('body', [0, .1, 0]); b.add(box(1.02, .4, .9, .12, 3), { m: 'gloss', c: 0x4458d8, c2: 0x28307c, p: [0, .22, 0] }); b.add(box(.98, .05, .86, .02), { m: 'gloss', c: 0x20244c, p: [0, .44, 0] }); for (const [x, z, c] of [[.3, .22, 0xffe04c], [.36, -.04, 0x6cff90]]) { b.add(cyl(.11, .11, .1, 18), { m: 'gloss', c, p: [x, .5, z] }); b.add(tor(.11, .022, 18, 6), { m: 'gloss', c: 0xf4f4ff, p: [x, .48, z], r: [PI / 2, 0, 0] }); } both((s) => b.add(box(.02, .1, .7, .006, 1), { m: 'glow', c: LED, p: [s * .515, .22, 0], ao: 0 })); b.add(box(.3, .14, .03, .01), { m: 'steel', c: 0xd8dcec, p: [-.26, .22, .455] }); b.add(box(.02, .08, .035, .004, 1), { m: 'felt', c: INK, p: [-.26, .22, .46] });
      const s = b.part('stick', [-.1, .46, 0]); s.add(sph(.2, 18, 10, 0, TAU, 0, PI / 2), { m: 'felt', c: 0x20244c }); s.add(cyl(.05, .06, .6, 12), { m: 'steel', c: 0xe8ecf8, p: [0, .36, 0] }); s.add(sph(.25, 24, 18), { m: 'gloss', c: 0xff5864, c2: 0xb8283c, p: [0, .74, 0] }); eyes(s, .09, .79, .225, .06, -.1); frown(s, .66, .24, .07); s.add(sph(.05, 8, 6), { m: 'glow', c: 0xffffff, p: [-.1, .92, .1], ao: 0 }); feet(k, .32, 0x20244c, .15);
    }, anim(v, e, t) { trot(v, e, .1, .5); const a = e.attackT || 0, p = v.parts.stick; p.rotation.set(-a * .5 + v.strike * .7 + S(v.walk * 2.2) * .1 * go(v), 0, S(v.walk * 1.1) * .3 * go(v) + a * .7 * S(t * 26) * .2 + a * .7 - v.strike * 1.4); } },

  grabber: { R: .6, H: 1.5, scrap: 'metal', col: 0xffd84c, // it has never once picked anything up
    make(k) {
      const b = k.part('body', [0, .5, 0]); b.add(lathe([[0, .72], [.12, .7], [.16, .56], [.36, .46], [.4, .2], [.3, .08], [0, .06]], 26), { m: 'gloss', c: 0xffdc58, c2: 0xd08c28 }); b.add(tor(.39, .04, 28, 7), { m: 'steel', c: 0xf0f4ff, p: [0, .3, 0], r: [PI / 2, 0, 0] }); b.add(tor(.1, .035, 16, 7), { m: 'steel', c: 0xf0f4ff, p: [0, .8, 0] }); for (let i = 0; i < 4; i++) b.add(cyl(.02, .02, .1, 6), { m: 'steel', c: 0xb8c0d4, p: [0, .92 + i * .08, 0], r: [0, i, .8 * (i & 1 ? 1 : -1)] }); eyes(b, .13, .36, .385, .072, -.05); b.add(cyl(.025, .025, .22, 6), { m: 'felt', c: INK, p: [0, .2, .39], r: [0, 0, PI / 2] });
      for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU, f = b.part(`c${i}`, [S(a) * .24, .1, C(a) * .24], [0, a, 0]); f.add(taper([[0, 0, 0], [0, -.14, .22], [0, -.42, .22], [0, -.58, .04]], (t) => .075 - t * .03, 14, 8), { m: 'steel', c: 0xe8f0ff, c2: 0x98a4c4 }); f.add(sph(.075, 10, 8), { m: 'steel', c: 0xf8fcff }); }
    }, anim(v, e, t) { const up = leap(v, e), a = e.attackT || 0; for (let i = 0; i < 4; i++) v.parts[`c${i}`].rotation.x = -.1 - a * .5 - up * .8 + v.strike * .7 + S(v.walk * 2.4 + i * 1.6) * .16 * go(v); } },

  // ================================================================ the Bowling Alley
  skittle: { R: .46, H: 1.6, scrap: 'wood', col: 0xfff4e4, // it has been knocked down eleven thousand times, and it has counted
    make(k) {
      const b = k.part('body', [0, .08, 0]); b.add(lathe([[0, 0], [.2, 0], [.26, .1], [.36, .38], [.34, .6], [.18, .92], [.155, 1.02], [.2, 1.16], [.215, 1.3], [.15, 1.44], [0, 1.48]], 30), { m: 'gloss', c: 0xfffaf0, c2: 0xe0d0dc }); for (const y of [.94, 1.04]) b.add(tor(.17, .035, 26, 7), { m: 'gloss', c: 0xf04858, p: [0, y, 0], r: [PI / 2, 0, 0] }); eyes(b, .09, 1.27, .185, .055, -.1); both((s) => b.add(cap(.018, .09, 5), { m: 'felt', c: INK, p: [s * .1, 1.36, .19], r: [0, 0, PI / 2 + s * .5] })); frown(b, 1.17, .2, .06); b.add(box(.16, .06, .02, .01), { m: 'paper', c: 0xf4d8a0, p: [.08, .6, .345], r: [-.1, .2, .5] }); b.add(box(.16, .06, .02, .01), { m: 'paper', c: 0xf4d8a0, p: [.08, .6, .35], r: [-.1, .2, -.5] }); feet(k, .15, 0xf04858, .12);
    }, anim(v, e, t) { trot(v, e, .08); v.parts.body.rotation.z += S(t * 2.6 + v.seed * 5) * .07; } },

  scorecard: { R: .54, H: .75, scrap: 'paper', col: 0xffe8a0,
    make(k) {
      const b = k.part('body', [0, .06, 0]); b.add(cap(.06, .8, 9), { m: 'wood', c: 0xffc040, r: [PI / 2, 0, 0], p: [0, .06, 0] }); b.add(lathe([[0, .2], [.06, 0], [0, 0]], 10), { m: 'wood', c: 0xf4dcb0, p: [0, .06, .46], r: [PI / 2, 0, 0] }); b.add(sph(.07, 10, 8), { m: 'gloss', c: 0xf07888, p: [0, .06, -.46] }); eyes(b, .06, .15, .36, .05, -.6);
      both((s) => { const w = k.part(s > 0 ? 'wl' : 'wr', [s * .04, .06, 0]); w.add(box(.92, .025, .72, .01), { m: 'paper', c: 0xfff8e0, p: [s * .5, 0, -.02] }); for (let i = 1; i < 5; i++) w.add(box(.014, .012, .66, .002, 1), { m: 'felt', c: 0x5474c4, p: [s * i * .184, .017, -.02] }); for (const z of [-.2, .06]) w.add(box(.88, .012, .014, .002, 1), { m: 'felt', c: 0x5474c4, p: [s * .5, .017, z] }); for (let i = 0; i < 4; i++) { const x = s * (.13 + i * .184), z = i & 1 ? .16 : -.07; for (const r of i % 3 ? [.8] : [.8, -.8]) w.add(box(.13, .014, .022, .003, 1), { m: 'felt', c: 0xe8404c, p: [x, .02, z], r: [0, r, 0] }); } });
    }, anim(v, e) { flap(v, e, 9, .66); } },

  rentedshoe: { R: .62, H: 1.15, scrap: 'cloth', col: 0xff6c4c, // size seven. Everybody's size seven
    make(k) {
      const b = k.part('body', [0, .06, 0]); b.add(box(.52, .1, 1.24, .05, 3), { m: 'gloss', c: 0xf4d8b0, p: [0, .06, 0] }); b.add(sph(.32, 22, 14), { m: 'gloss', c: 0xff6850, c2: 0xb83440, p: [0, .24, .34], s: [.84, .68, 1.05] }); b.add(taper([[0, .26, .3], [0, .34, 0], [0, .36, -.36]], (t) => .25 + t * .03, 12, 14), { m: 'gloss', c: 0x4c8cf0, c2: 0x2c50a8 }); b.add(cyl(.24, .27, .44, 22), { m: 'gloss', c: 0xff6850, c2: 0xb83440, p: [0, .52, -.3], s: [1, 1, 1.12] }); b.add(tor(.23, .05, 24, 7), { m: 'cloth', c: 0xfff4e0, p: [0, .74, -.3], r: [PI / 2, 0, 0], s: [1, 1.12, 1] }); b.add(cyl(.2, .2, .03, 18), { m: 'felt', c: 0x2c1824, p: [0, .73, -.3] });
      const t = b.part('tongue', [0, .56, -.02], [-.5, 0, 0]); t.add(box(.26, .46, .06, .03), { m: 'cloth', c: 0xfff4e0, p: [0, .18, 0] }); for (let i = 0; i < 3; i++) both((s) => b.add(tube([[s * .15, .42 + i * .06, .24 - i * .12], [0, .52 + i * .05, .25 - i * .12], [-s * .12, .5 + i * .06, .17 - i * .12]], .02, 7, 5), { m: 'thread', c: 0xffffff })); both((s) => b.add(tube([[0, .64, 0], [s * .2, .74, .06], [s * .28, .6, .1], [s * .06, .62, .02]], .02, 12, 5), { m: 'thread', c: 0xffffff })); eyes(b, .14, .38, .56, .07, -.4); b.add(box(.36, .06, .1, .03), { m: 'felt', c: 0x2c1824, p: [0, .14, .6] }); seg(b, 7, 0, .52, -.62, .24, AMB, [0, PI, 0]);
    }, anim(v, e, t) { const up = leap(v, e); v.parts.tongue.rotation.x = -.5 + S(t * 5) * .06 + up * .7 - (e.attackT || 0) * .4; v.parts.body.rotation.x = -(e.attackT || 0) * .25 - up * .35 + v.strike * .4; } },

  ballreturn: { R: .95, H: 1.5, scrap: 'metal', col: 0xb060ff,
    make(k) {
      const b = k.part('body', [0, .2, 0]); b.add(box(1.5, .5, 1.5, .2, 3), { m: 'gloss', c: 0x7c4cd8, c2: 0x3c2470, p: [0, .34, -.05] }); b.add(box(1.54, .09, 1.54, .04), { m: 'steel', c: 0xe0e4f8, p: [0, .36, -.05] }); b.add(lathe([[0, .1], [.5, .1], [.66, .2], [.68, .26], [.6, .27], [.46, .18], [0, .18]], 30), { m: 'steel', c: 0xd0d8f0, p: [0, .5, 0] });
      const h = b.part('hood', [0, .56, -.5]); h.add(sph(.62, 26, 16, 0, TAU, 0, PI / 2), { m: 'gloss', c: 0xa870ff, c2: 0x5c38b0, s: [1.05, 1.1, .8] }); eyes(h, .27, .5, .35, .11, -.55); both((s) => h.add(cap(.03, .17, 6), { m: 'felt', c: INK, p: [s * .27, .66, .28], r: [0, 0, PI / 2 + s * .45] })); h.add(box(.5, .09, .1, .03), { m: 'felt', c: INK, p: [0, .12, .5] });
      for (const [i, [x, z, r, c]] of [[-.36, .3, .28, 0xff5870], [.34, .34, .26, 0x4cd8ff], [0, .1, .25, 0xffc83c]].entries()) { const q = b.part(`b${i}`, [x, .84, z]); q.add(sph(r, 24, 18), { m: 'gloss', c, c2: 0x3c1c5c }); for (const [a, w] of [[0, .3], [.35, -.3], [.6, .3]]) q.add(sph(.045, 8, 6), { m: 'felt', c: 0x1c1024, p: [S(a * w * 4) * r * .4, r * .92, C(a * 4) * r * .32], s: [1, .4, 1] }); } b.add(box(.7, .06, .03, .01), { m: 'glow', c: AMB, p: [0, .2, .72], ao: 0 }); both4((x, z) => { const w = k.part(`w${x > 0 ? 1 : 0}${z > 0 ? 1 : 0}`, [x * .62, .18, z * .56]); w.add(cyl(.18, .18, .16, 18), { m: 'felt', c: 0x2c2440, r: [0, 0, PI / 2] }); w.add(cyl(.08, .08, .19, 12), { m: 'steel', c: 0xe0e4f8, r: [0, 0, PI / 2] }); });
    }, anim(v, e, t) { body(v, e, .5); const a = e.attackT || 0; for (const n of ['w00', 'w01', 'w10', 'w11']) v.parts[n].rotation.x = v.walk * 3; for (let i = 0; i < 3; i++) { v.parts[`b${i}`].position.y = .84 + Math.abs(S(t * 16 + i * 2)) * .14 * a + Math.abs(S(v.walk * 2 + i)) * .05 * go(v); v.parts[`b${i}`].rotation.y = t * (i + 1) * .4; } v.parts.hood.rotation.x = a * .3 - v.strike * .5; } },
};
void [cap, WING, eye];
