// Blueprints and poses for every hostile thing. Each entry: R design radius, H height, make(root), anim(view, enemy, time, dt).
import * as THREE from 'three';
import { Part, box, sph, cyl, cap, tor, lathe, tube, taper, ext, shape, fold } from './build.js';
import { clamp, lerp, damp, smooth } from './shared.js';
import { GUARDIANS } from './guardians.js';
import { HOMEFOES } from './homefoes.js';
import { HOMEGUARDIANS } from './homeguardians.js';
import { MINDFOES } from './mindfoes.js';
import { NEWFOES } from './newfoes.js';
import { NEWGUARDIANS } from './newguardians.js';
import { SHIFTFOES } from './shiftfoes.js';
import { LATEFOES } from './latefoes.js';
import { LATEGUARDIANS } from './lateguardians.js';
import { SHIFTGUARDIANS } from './shiftguardians.js';
import { TIDEFOES } from './tidefoes.js';
import { DEEPFOES } from './deepfoes.js';
import { TIDEGUARDIANS } from './tideguardians.js';
import { MINDGUARDIANS } from './mindguardians.js';
import { FOES, INK, arc, body, eye, ring } from './foes.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos;
export const MODELS = {
  ...GUARDIANS, ...FOES, ...HOMEFOES, ...HOMEGUARDIANS, ...MINDFOES, ...MINDGUARDIANS, ...NEWFOES, ...NEWGUARDIANS, ...SHIFTFOES, ...SHIFTGUARDIANS, ...LATEFOES, ...LATEGUARDIANS, ...TIDEFOES, ...DEEPFOES, ...TIDEGUARDIANS,
  button: { R: .5, H: 1.25, scrap: 'stuff', col: 0x5b8f9c,
    make(k) {
      const b = k.part('body', [0, .52, 0]);
      b.add(sph(.52, 24, 18), { c: 0x5f97a3, c2: 0x3b6474, s: [1, .92, .95], w: .05 });
      b.button(.31, { p: [0, .14, .44], r: [1.08, 0, 0], c: 0xf0e2c2, thread: 0x7a3f3a });
      b.stitch(arc(10, (t) => [S(t * PI) * -.02, C(t * PI * .9 - .5) * .5, -S(t * PI * .9 - .5) * .52]), 9, { len: .09, w: .02, c: 0xe8dcc0 });
      eye(b, -.2, .42, .29, .075, -.5); eye(b, .2, .42, .29, .075, -.5);
      for (const s of [1, -1]) { b.add(cap(.09, .16, 10), { c: 0x4c7f8c, p: [s * .5, -.02, .12], r: [.3, 0, s * .9] }); b.add(taper([[s * .2, .38, -.1], [s * .28, .62, -.12], [s * .4, .66, -.1]], (t) => .07 * (1 - t) + .03, 6, 7), { c: 0x4c7f8c }); }
      for (const s of [1, -1]) k.part(s > 0 ? 'fl' : 'fr', [s * .2, .12, 0]).add(sph(.16, 12, 10), { c: 0x35586a, s: [1, .75, 1.3], p: [0, 0, .05] });
    },
    anim(v, e) { body(v, e); const p = v.parts, w = v.walk * 2.2, k = Math.min(1, v.speed / 2); p.body.position.y = .52 + Math.abs(S(w)) * .12 * k; p.body.rotation.z = S(w) * .13 * k; p.fl.position.z = S(w) * .2 * k; p.fr.position.z = -S(w) * .2 * k; p.fl.position.y = .12 + Math.max(0, C(w)) * .12 * k; p.fr.position.y = .12 + Math.max(0, -C(w)) * .12 * k; } },

  moth: { R: .5, H: .9, scrap: 'paper', col: 0x8d7cab,
    make(k) {
      const b = k.part('body', [0, 0, 0]);
      b.add(taper([[0, 0, .55], [0, .06, .1], [0, 0, -.6]], (t) => .05 + .13 * S(t * PI), 10, 8), { m: 'thread', c: 0xd9c4a0 }); b.add(sph(.15, 12, 10), { c: 0xe6d6b4, p: [0, .04, .52] });
      eye(b, -.09, .1, .6, .055); eye(b, .09, .1, .6, .055);
      for (const s of [1, -1]) b.add(tube([[s * .05, .12, .6], [s * .16, .3, .8], [s * .3, .34, .85]], .016, 6, 5), { m: 'thread', c: INK });
      for (const s of [1, -1]) {
        const w = k.part(s > 0 ? 'wl' : 'wr', [s * .06, .04, 0]), g = (V, T, c) => w.add(fold(V.map(([x, y, z]) => [x * s, y, z]), T), { m: 'paper', c });
        g([[0, 0, .35], [.55, .1, .75], [1.2, .02, .62], [1.08, .12, .12], [0, 0, -.1], [.6, .16, .3]], [[0, 5, 1], [1, 5, 2], [2, 5, 3], [3, 5, 4], [4, 5, 0]], 0x8674a6);
        g([[0, 0, -.05], [.95, .05, -.02], [.95, 0, -.6], [.45, .02, -.95], [0, 0, -.35], [.5, .12, -.35]], [[0, 5, 1], [1, 5, 2], [2, 5, 3], [3, 5, 4], [4, 5, 0]], 0x6b5c8c);
        w.add(cyl(.15, .15, .02, 14), { m: 'paper', c: 0xf0dfb8, p: [s * .78, .16, .4], r: [.1, 0, 0] }); w.add(cyl(.07, .07, .03, 10), { m: 'paper', c: INK, p: [s * .78, .17, .4] }); w.add(cyl(.1, .1, .02, 12), { m: 'paper', c: 0xd9c4a0, p: [s * .6, .11, -.4] });
      }
    },
    anim(v, e) { const a = e.attackT || 0, f = v.frozen ? 0 : S(v.time * (a > 0 ? 22 : 11) + v.seed * 9), p = v.parts; p.wl.rotation.z = .25 + f * .62 + a * .5 - v.strike * .9; p.wr.rotation.z = -p.wl.rotation.z; v.lean.rotation.x = -a * .75 + v.strike * .7; v.lean.position.y = -f * .08 + a * .35; } },

  snipper: { R: .6, H: .9, scrap: 'metal', col: 0x7a5478,
    make(k) {
      const b = k.part('body', [0, .42, 0]);
      b.add(sph(.44, 22, 14), { c: 0x77507a, c2: 0x47304e, s: [1.15, .62, 1], w: .04 }); b.stitch(arc(8, (t) => [-.44 + t * .88, .2 + S(t * PI) * .1, -.1]), 7, { c: 0xe6cfa8 });
      b.add(cyl(.1, .1, .12, 14), { m: 'steel', c: 0xe8e4e0, p: [0, .2, .4] });
      for (const s of [1, -1]) { b.add(cyl(.028, .035, .24, 7), { c: 0x47304e, p: [s * .17, .33, .22], r: [.3, 0, -s * .2] }); eye(b, s * .2, .46, .27, .085, -.4);
        b.add(tor(.24, .065, 18, 8), { m: 'gloss', c: 0xc08a78, p: [s * .3, .12, -.52], r: [1.2, 0, s * .4], s: [.85, 1.25, 1] });
        for (let i = 0; i < 3; i++) k.part(`${s > 0 ? 'l' : 'r'}${i}`, [s * .42, .4, .22 - i * .24]).add(taper([[0, 0, 0], [s * .3, .16, 0], [s * .5, -.38, 0]], (t) => .055 * (1 - t) + .018, 8, 6), { c: 0x5d3c62 }); }
      for (const s of [1, -1]) k.part(s > 0 ? 'bl' : 'br', [0, .6, .38]).add(ext(shape([[-.05 * s, -.12], [.15 * s, 0], [.15 * s, .55], [.02 * s, 1.12], [-.05 * s, .5]]), .05, .02), { m: 'steel', c: 0xf0ece8, r: [PI / 2, 0, 0] });
    },
    anim(v, e) { body(v, e, .7); const a = e.attackT || 0, p = v.parts, w = v.walk * 3.4, k = Math.min(1, v.speed / 1.5), o = lerp(.16 + .12 * Math.max(0, S(v.time * 5 + v.seed * 5)), .72, a) * (1 - v.strike); p.bl.rotation.y = o; p.br.rotation.y = -o; for (let i = 0; i < 3; i++) { p[`l${i}`].rotation.z = Math.max(0, S(w + i * 2.1)) * .5 * k; p[`r${i}`].rotation.z = -Math.max(0, S(w + i * 2.1 + PI)) * .5 * k; p[`l${i}`].rotation.y = C(w + i * 2.1) * .3 * k; p[`r${i}`].rotation.y = -C(w + i * 2.1 + PI) * .3 * k; } } },

  lamp: { R: .5, H: 1.9, scrap: 'paper', col: 0xb8d2a6,
    make(k) {
      const b = k.part('body', [0, 1.05, 0]);
      const P = []; for (let i = 0; i <= 14; i++) { const t = i / 14; P.push([.24 + .33 * S(t * PI) + (i & 1 ? .035 : 0), -.52 + t * 1.04]); }
      b.add(lathe(P, 22), { m: 'paper', c: 0xc4dcb0, c2: 0x8fb39a }); b.add(sph(.34, 14, 10), { m: 'glow', c: 0xe9f5b8, ao: 0 });
      for (let i = 1; i < 14; i += 2) b.add(tor(P[i][0] + .01, .014, 24, 5), { m: 'wood', c: 0x6a6a50, p: [0, P[i][1], 0], r: [PI / 2, 0, 0] });
      b.add(cyl(.2, .27, .1, 18), { m: 'wood', c: 0x57443c, p: [0, .56, 0] }); b.add(cyl(.27, .2, .1, 18), { m: 'wood', c: 0x57443c, p: [0, -.56, 0] }); b.add(tor(.13, .025, 14, 6), { m: 'wood', c: 0x57443c, p: [0, .72, 0] });
      eye(b, -.2, .12, .5, .08); eye(b, .2, .12, .5, .08); b.add(sph(.09, 10, 8), { m: 'eye', c: 0x241a26, p: [0, -.12, .57], s: [1, 1.2, .4] });
      const t = k.part('tail', [0, .45, 0]); t.add(sph(.08, 10, 8), { c: 0xb97f5a }); for (let i = 0; i < 7; i++) t.add(tube([[0, 0, 0], [C(i) * .05, -.16, S(i) * .05], [C(i) * .07, -.34, S(i) * .07]], .016, 4, 4), { m: 'thread', c: 0xd9a878 });
    },
    anim(v, e) { const a = e.attackT || 0, p = v.parts, t = v.time * 1.7 + v.seed * 7; if (!v.frozen) p.body.position.y = 1.05 + S(t) * .1; const q = 1 + a * .3 - v.strike * .2; p.body.scale.set(q, 1 - a * .16 + v.strike * .22, q); v.lean.rotation.x = -a * .3 + v.strike * .4; v.lean.rotation.z = S(t * .7) * .08; p.tail.rotation.x = S(t * 1.3) * .3 - v.speed * .1; p.tail.position.y = p.body.position.y - .6; } },

  thimble: { R: .6, H: 1.25, scrap: 'metal', col: 0xb9bcc8,
    make(k) {
      const b = k.part('body', [0, .2, 0]);
      b.add(lathe([[0, 1.02], [.2, 1.0], [.36, .88], [.44, .68], [.54, .1], [.6, .04], [.6, -.06], [.52, -.08], [.5, 0]], 34), { m: 'steel', c: 0xc4c6d2, c2: 0x8a8ca0 });
      b.add(tor(.575, .06, 34, 8), { m: 'brass', c: 0xc89a58, p: [0, -.01, 0], r: [PI / 2, 0, 0] });
      for (let j = 0; j < 5; j++) { const y = .3 + j * .13, R = lerp(.51, .4, (y - .1) / .72); ring(18, (a, i) => { const q = a + (j & 1) * .17; if (S(q) > .8 && j < 2) return; b.add(sph(.036, 7, 5), { m: 'felt', c: 0x565a70, p: [C(q) * R, y, S(q) * R], s: [1, 1, .35], ao: 0 }); }); }
      b.add(box(.58, .15, .1, .05), { m: 'felt', c: 0x17111c, p: [0, .27, .47], r: [-.12, 0, 0] }); eye(b, -.14, .28, .53, .055); eye(b, .14, .28, .53, .055);
      b.add(tube([[0, 1, 0], [0, 1.24, -.08], [0, 1.26, -.34], [0, 1.02, -.5]], .07, 10, 7), { m: 'thread', c: 0x8c5a62 }); b.add(sph(.34, 14, 10), { c: 0x6a5470, p: [0, .02, 0], s: [1.2, .5, 1.2] });
      for (const s of [1, -1]) k.part(s > 0 ? 'fl' : 'fr', [s * .22, .1, 0]).add(sph(.16, 12, 10), { c: 0x57435e, s: [1, .7, 1.35], p: [0, 0, .06] });
    },
    anim(v, e) { body(v, e, .9); const p = v.parts, w = v.walk * 2.4, k = Math.min(1, v.speed / 1.5); p.body.rotation.z = S(w) * .09 * k; p.body.position.y = .2 + Math.abs(S(w)) * .07 * k; p.fl.position.z = S(w) * .2 * k; p.fr.position.z = -S(w) * .2 * k; p.body.rotation.y = S(v.time * 40) * .08 * (e.hitFlash || 0); } },

  nester: { R: .7, H: 1.7, scrap: 'wood', col: 0xa8604e, make: (k) => doll(k, 1, 0xa8604e, 0x5a7f78, 0xe6c07c), anim: wobble },
  nestling: { R: .35, H: .85, scrap: 'wood', col: 0x5a7f78, make: (k) => doll(k, .5, 0x5a7f78, 0xb0705a, 0xf0dcae), anim: wobble },

  bolster: { R: 1, H: 1.7, scrap: 'stuff', col: 0xa297b8,
    make(k) {
      const b = k.part('body', [0, .82, 0]);
      b.add(cap(.76, .95, 26), { c: 0xb3a8c6, c2: 0x6c6286, r: [0, 0, PI / 2], w: .06, s: [1, 1, .96] });
      for (let i = -3; i <= 3; i++) { const x = i * .24, R = Math.abs(x) < .48 ? .765 : .765 * Math.sqrt(1 - Math.pow((Math.abs(x) - .48) / .78, 2)); b.add(tor(R, .03, 34, 6), { m: 'cloth', c: i & 1 ? 0xefe4cc : 0x7a6a94, p: [x, 0, 0], r: [0, PI / 2, 0] }); }
      for (const s of [1, -1]) { b.button(.24, { p: [s * 1.2, 0, 0], r: [0, 0, -s * PI / 2], c: 0xdcbf94 }); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; b.add(taper([[s * 1.2, C(a) * .2, S(a) * .2], [s * 1.5, C(a) * .34 - .1, S(a) * .34], [s * 1.55, C(a) * .36 - .34, S(a) * .36]], () => .035, 6, 5), { m: 'thread', c: 0xdcbf94 }); } }
      for (const s of [1, -1]) { b.add(box(.36, .1, .08, .03), { c: 0x4c4062, p: [s * .28, .42, .68], r: [-.4, 0, -s * .3] }); eye(b, s * .27, .27, .73, .1); const a = k.part(s > 0 ? 'al' : 'ar', [s * .85, .95, .35]); a.add(cap(.22, .5, 14), { c: 0x988cb0, p: [0, -.1, .34], r: [PI / 2 - .3, 0, 0], w: .04 }); a.add(sph(.29, 14, 10), { c: 0xefe4cc, p: [0, -.2, .72] }); }
      b.add(tube([[-.2, -.02, .77], [0, .04, .79], [.2, -.02, .77]], .03, 8, 5), { m: 'thread', c: INK });
      for (const s of [1, -1]) k.part(s > 0 ? 'fl' : 'fr', [s * .45, .14, 0]).add(sph(.25, 12, 10), { c: 0x5d5478, s: [1.1, .6, 1.3], p: [0, 0, .06] });
    },
    anim(v, e) { const a = e.attackT || 0, p = v.parts, w = v.walk * 1.7, k = Math.min(1, v.speed); body(v, e, .5); p.body.rotation.z = S(w) * .08 * k; p.fl.position.z = S(w) * .24 * k; p.fr.position.z = -S(w) * .24 * k; p.body.scale.y = 1 + S(v.time * 2.2) * .02; const r = -a * 2.6 + v.strike * .5; p.al.rotation.x = p.ar.rotation.x = r; p.al.rotation.z = -a * .4; p.ar.rotation.z = a * .4; } },

  // ---------------------------------------------------------------- guardians
  hare: { V: 1.65, R: 1.6, H: 5, boss: true, scrap: 'stuff', col: 0xd8c2ac,
    make(k) {
      const c = 0xf2e6d6, d = 0xb497a0, b = k.part('body', [0, 1.6, 0]);
      b.add(lathe([[0, -1.35], [.8, -1.3], [1.3, -.8], [1.22, -.1], [.78, .7], [.52, 1.3], [0, 1.42]], 30), { c, c2: d, s: [1, 1, .72], w: .17 });
      b.add(sph(.62, 20, 14), { c: 0x3b2836, p: [0, -.35, .62], s: [.62, 1.12, .42] }); // the open seam, nothing inside
      for (const s of [1, -1]) b.add(taper([[s * .04, .45, .62], [s * .46, -.1, .93], [s * .44, -.7, .9], [s * .04, -1.12, .68]], (t) => .07 + .05 * S(t * PI), 14, 8), { c: 0xe9d9c2 });
      b.mend([0, .5, .62], [0, 1.12, .44], 4, { len: .3, w: .035, side: [1, 0, 0], c: 0x8c5a4c }); for (let i = 0; i < 5; i++) b.add(tube([[.4 * (i & 1 ? 1 : -1), -.8 + i * .22, .9], [.2 * (i & 1 ? 1 : -1), -1 + i * .2, 1.1], [.14 * (i & 1 ? 1 : -1), -1.35 + i * .2, 1.12]], .022, 8, 4), { m: 'thread', c: 0xf4e7cd });
      b.add(sph(.22, 12, 10), { c: 0xf6efe2, p: [.05, -.92, .82], s: [1.3, .6, .8], w: .1 }); b.add(sph(.4, 14, 10), { c: 0xf4eadb, p: [0, -.8, -.95], w: .1 }); b.add(box(.75, .7, .08, .04), { m: 'cloth', c: 0x7f93b0, p: [.72, .1, .62], r: [-.15, .75, .15] });
      const h = k.part('head', [0, 3.05, .15]); h.add(sph(.78, 28, 20), { c, c2: 0xc0a598, s: [1, .92, 1.05], w: .08 }); h.add(sph(.42, 18, 12), { c: 0xece0cc, p: [0, -.2, .6], s: [1.15, .8, .8] }); h.add(sph(.12, 10, 8), { c: 0xa86a68, p: [0, .02, .95], s: [1.3, .8, .7] }); h.stitch([[0, -.06, .96], [0, -.3, .92]], 2, { c: INK, len: .08 }); h.stitch([[-.26, -.32, .84], [0, -.27, .95], [.26, -.32, .84]], 5, { c: INK, len: .07 });
      h.button(.23, { p: [-.4, .22, .64], r: [1.25, 0, .5], c: 0x2a1f2c, m: 'eye', thread: 0xe8d8bc }); const le = h.part('loose', [.42, .24, .66]); le.add(tube([[0, 0, 0], [.1, -.12, .16], [.12, -.52, .16]], .02, 8, 4), { m: 'thread', c: 0xe8d8bc }); le.button(.22, { p: [.12, -.68, .16], r: [1.4, 0, .2], c: 0x2a1f2c, m: 'eye', thread: 0xe8d8bc }); h.mend([.3, .22, .72], [.52, .24, .62], 3, { len: .16, c: 0x8c5a4c }); h.mend([-.1, .72, .1], [-.35, .6, .4], 4, { len: .2, c: 0x8c5a4c });
      for (const s of [1, -1]) { const e1 = h.part(s > 0 ? 'e1l' : 'e1r', [s * .32, .6, -.05]); e1.add(taper([[0, -.1, 0], [s * .05, .5, -.02], [s * .04, 1.12, -.03]], (t) => .2 + .1 * S(t * PI * .8), 10, 12), { c, w: .05 }); e1.add(taper([[0, .1, .13], [s * .05, .6, .2], [s * .04, 1.08, .18]], (t) => .1 + .06 * S(t * PI), 8, 8), { c: 0xc4938f, s: [1, 1, .7] }); const e2 = e1.part(s > 0 ? 'e2l' : 'e2r', [s * .04, 1.08, -.03]); e2.add(taper([[0, -.05, 0], [s * .05, .55, .05], [s * .02, 1.25, .1]], (t) => .28 * Math.sqrt(1 - t * .92), 12, 12), { c, w: .05 }); e2.add(taper([[0, 0, .15], [s * .04, .5, .24], [s * .02, .95, .22]], (t) => .15 * Math.sqrt(1 - t * .9), 8, 8), { c: 0xc4938f, s: [1, 1, .7] }); }
      for (const s of [1, -1]) { const a = k.part(s > 0 ? 'al' : 'ar', [s * .75, 2.35, .1]); a.add(taper([[0, 0, 0], [s * .35, -.6, .2], [s * .3, -1.4, .45]], (t) => .2 + t * .08, 12, 12), { c, c2: d, w: .06 }); a.add(sph(.32, 14, 10), { c: 0xece0cc, p: [s * .3, -1.5, .5] }); const l = k.part(s > 0 ? 'll' : 'lr', [s * .72, .85, -.1]); l.add(sph(.62, 18, 14), { c, c2: d, s: [.75, 1, 1.1], w: .06 }); l.add(cap(.3, .95, 14), { c: 0xe4d4be, p: [s * .1, -.58, .5], r: [PI / 2, 0, 0], s: [1.05, 1, .85] }); }
    },
    anim(v, e, t, dt) { const a = e.attackT || 0, p = v.parts, air = clamp((e.y || 0) / 2.5, 0, 1), st = v.strike, w = v.walk * 1.3, k = Math.min(1, v.speed / 2) * (1 - air); const sq = 1 - a * .34 * (1 - air) + air * .22 - st * .3; v.lean.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); v.lean.rotation.x = air * .25 + v.limp * .3; p.body.rotation.z = S(t * 1.1) * .05; p.body.position.y = 1.6 + Math.abs(S(w)) * .3 * k; p.head.position.y = 3.05 + Math.abs(S(w)) * .3 * k - v.limp * .5; p.head.rotation.x = .1 + S(t * .9) * .08 - a * .25 + v.limp * .5; p.head.rotation.z = S(t * .7) * .14; const drag = (air > .05 ? -.5 : 0) + S(t * 1.6) * .08 - a * .5; for (const s of ['l', 'r']) { const m = s === 'l' ? 1 : -1; p[`e1${s}`].rotation.z = -m * (.25 + S(t + m) * .06 + v.limp * .5); p[`e1${s}`].rotation.x = damp(p[`e1${s}`].rotation.x, -.3 + drag, 6, dt); p[`e2${s}`].rotation.x = damp(p[`e2${s}`].rotation.x, (s === 'l' ? 1.5 : .8) - drag * 1.5 - a, 5, dt); p[`a${s}`].rotation.x = S(t * 1.2 + m) * .15 - air * 1.6 - st * .5; p[`a${s}`].rotation.z = m * air * .8; p[`l${s}`].rotation.x = air * 1.1 - a * .15; } p.loose.rotation.z = S(t * 2.3) * .3; p.loose.rotation.x = S(t * 1.9) * .25; } },

  heron: { V: 1.45, R: 1.5, H: 6, boss: true, scrap: 'paper', col: 0xdfe6e2,
    make(k) {
      const W = 0xeef0e6, B = 0x3f7890, b = k.part('body', [0, 2.7, 0]);
      b.add(fold([[0, .1, 1.5], [.72, .28, .2], [-.72, .28, .2], [0, .95, .1], [0, -.72, .1], [0, .35, -2.3], [.5, .1, -1], [-.5, .1, -1]], [[0, 1, 3], [0, 3, 2], [0, 4, 1], [0, 2, 4], [1, 6, 3], [3, 7, 2], [3, 6, 5], [3, 5, 7], [1, 4, 6], [2, 7, 4], [4, 5, 6], [4, 7, 5]]), { m: 'paper', c: W, c2: 0x9bbac2, s: 1.15 });
      b.add(fold([[0, .4, -2.2], [.75, .3, -3.5], [.25, .5, -3.9], [-.25, .5, -3.9], [-.75, .3, -3.5]], [[0, 1, 2], [0, 2, 3], [0, 3, 4]]), { m: 'paper', c: B });
      let n = b.part('n0', [0, .3, 1.35]); const L = .92; for (let i = 0; i < 5; i++) { const q = .3 - i * .035, u = .3 - (i + 1) * .035; n.add(fold([[q, 0, 0], [0, 0, q], [-q, 0, 0], [0, 0, -q], [u, L, 0], [0, L, u], [-u, L, 0], [0, L, -u]], [[0, 4, 1], [1, 4, 5], [1, 5, 2], [2, 5, 6], [2, 6, 3], [3, 6, 7], [3, 7, 0], [0, 7, 4]]), { m: 'paper', c: i & 1 ? 0xd2dedc : W }); if (i < 4) n = n.part(`n${i + 1}`, [0, L, 0]); }
      const h = n.part('head', [0, L, 0]); h.add(fold([[0, .3, -.35], [.26, 0, .1], [-.26, 0, .1], [0, .3, .3], [0, -.2, .1], [0, .05, .7]], [[0, 3, 1], [0, 2, 3], [0, 1, 4], [0, 4, 2], [1, 3, 5], [2, 5, 3], [1, 5, 4], [2, 4, 5]]), { m: 'paper', c: W, s: 1.2 }); h.add(fold([[0, .16, .5], [.13, 0, .5], [-.13, 0, .5], [0, -.12, .5], [0, 0, 2.7]], [[0, 4, 1], [0, 2, 4], [1, 4, 3], [2, 3, 4]]), { m: 'paper', c: 0xd9a05e }); eye(h, .27, .12, .28, .1, 0, 1.1); eye(h, -.27, .12, .28, .1, 0, -1.1); h.add(fold([[0, .34, -.1], [.1, .3, -.3], [.1, .5, -1.5], [-.1, .3, -.3], [-.1, .42, -1.3]], [[0, 1, 2], [0, 4, 3], [1, 3, 2]]), { m: 'paper', c: 0x2f5468 });
      for (const s of [1, -1]) { const w = b.part(s > 0 ? 'wl' : 'wr', [s * .6, .5, .2]), V = [[0, 0, .6]], T = [], m = 12; for (let i = 0; i <= m; i++) { const a = lerp(.35, 2.6, i / m), R = 2.9 + 1.2 * S(i / m * PI) - (i & 1) * .22; V.push([s * S(a) * R, (i & 1) * .32, C(a) * R * .8 + .2]); if (i) T.push(s > 0 ? [0, i, i + 1] : [0, i + 1, i]); } w.add(fold(V, T), { m: 'paper', c: 0xe4ebe4, c2: 0xb2cad0 }); const V2 = V.map(([x, y, z], i) => (i ? [x * .62, y * .62 + .16, z * .62 + .1] : [x, .12, z])); w.add(fold(V2, T), { m: 'paper', c: B }); const l = k.part(s > 0 ? 'll' : 'lr', [s * .38, 2.4, 0]); l.add(cyl(.075, .06, 1.25, 6), { m: 'paper', c: 0xc98f5c, p: [0, -.55, -.12], r: [.2, 0, 0] }); l.add(sph(.11, 8, 6), { m: 'paper', c: 0xc98f5c, p: [0, -1.15, -.24] }); l.add(cyl(.055, .05, 1.2, 6), { m: 'paper', c: 0xc98f5c, p: [0, -1.72, -.12], r: [-.2, 0, 0] }); for (const a of [-.5, 0, .5]) l.add(taper([[0, -2.32, 0], [S(a) * .6, -2.36, C(a) * .6]], (t) => .06 - t * .04, 3, 5), { m: 'paper', c: 0xc98f5c }); }
    },
    anim(v, e, t, dt) { const a = e.attackT || 0, st = v.strike, p = v.parts, w = v.walk * .9, k = Math.min(1, v.speed), gust = /gust|wing|flap/.test(e.anim || '') ? 1 : 0; v.gust = damp(v.gust || 0, gust, 6, dt); const g = v.gust, stab = a * (1 - g), out = st * (1 - g); const base = [-.5, .5, .55, .35, .3], coil = [-1.25, 1.1, 1.25, .5, -.3], dart = [1.15, .12, .08, .05, .02]; for (let i = 0; i < 5; i++) { const q = lerp(lerp(base[i] + S(t * 1.1 + i * .6) * .05, coil[i], stab), dart[i], out); p[`n${i}`].rotation.x = damp(p[`n${i}`].rotation.x, q + v.limp * .3, 16, dt); } p.head.rotation.x = lerp(lerp(-.75, -1.0, stab), .1, out) + v.limp * .4; p.body.rotation.x = -a * .16 + st * .28; p.body.position.y = 2.7 + S(t * 1.4) * .06 - out * .4 - v.limp * .6; const fl = g * (a * 1.15 + S(t * 9) * .1 * a - st * 1.5); for (const s of [1, -1]) { const W = p[s > 0 ? 'wl' : 'wr']; W.rotation.z = s * (-.5 + S(t * 1.4) * .06 + g * .5 + fl); W.rotation.y = s * lerp(-.75, .05, Math.max(g, a * .3)); const l = p[s > 0 ? 'll' : 'lr']; l.rotation.x = S(w + (s > 0 ? 0 : PI)) * .42 * k; } } },

  dancer: { V: 1.55, R: 1.3, H: 5.4, boss: true, scrap: 'wood', col: 0xe6cdb2,
    make(k) {
      const SK = 0xe9d3ba, P = 0xc08a92, D = 0x8a4c5e, G = 0xd8ac62;
      k.add(cyl(.95, 1.05, .16, 34), { m: 'brass', c: G, p: [0, .1, 0] }); k.add(tor(.9, .06, 34, 6), { m: 'brass', c: 0xf0cc88, p: [0, .19, 0], r: [PI / 2, 0, 0] });
      const b = k.part('spin', [0, .15, 0]); b.add(taper([[0, 0, 0], [0, .9, .04], [0, 1.9, 0]], (t) => .07 + t * .13, 12, 12), { m: 'wood', c: SK }); b.add(taper([[0, 0, 0], [0, .35, .02]], (t) => .05 + t * .07, 4, 10), { m: 'felt', c: P }); b.add(taper([[.1, 1.8, 0], [.62, 1.5, -.3], [.12, 1.05, -.35]], (t) => .2 - t * .1, 12, 12), { m: 'wood', c: SK }); b.add(sph(.12, 10, 8), { c: P, p: [.1, 1.02, -.35], s: [1.5, .8, 1] });
      for (const [R, y, dr, n, c] of [[1.85, 2.02, .34, 36, 0xf0dcd4], [1.6, 2.14, .16, 32, 0xdcaeb0], [1.25, 2.24, .02, 28, 0xf4e6da]]) { const V = [], T = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, u = i & 1; V.push([C(a) * .28, y + .06, S(a) * .28], [C(a) * R * (u ? .95 : 1), y - dr + (u ? .16 : -.06), S(a) * R * (u ? .95 : 1)]); const q = i * 2, w = (i + 1) % n * 2; T.push([q, w, q + 1], [w, w + 1, q + 1]); } b.add(fold(V, T), { m: 'paper', c, c2: P }); }
      b.add(lathe([[0, 2.1], [.36, 2.14], [.25, 2.5], [.34, 2.95], [.28, 3.2], [.11, 3.3], [.1, 3.55], [0, 3.55]], 26), { m: 'wood', c: SK }); b.add(lathe([[.37, 2.12], [.265, 2.5], [.355, 2.95], [.33, 3.02]], 26), { m: 'felt', c: D }); b.stitch(arc(6, (t) => [0, 2.25 + t * .7, .28 + S(t * 3) * .07]), 6, { c: G, len: .07 });
      b.add(sph(.4, 26, 18), { m: 'wood', c: SK, p: [0, 3.92, 0], s: [.92, 1.05, .95] }); b.add(sph(.42, 24, 14, 0, TAU, 0, 1.75), { m: 'thread', c: 0x4a2c34, p: [0, 3.96, -.05], r: [-.45, 0, 0] }); b.add(sph(.2, 14, 10), { m: 'thread', c: 0x4a2c34, p: [0, 4.44, -.14] }); b.add(tor(.17, .045, 16, 6), { m: 'felt', c: P, p: [0, 4.34, -.12], r: [1.3, 0, 0] });
      for (const s of [1, -1]) { b.add(tube([[s * .07, 3.93, .37], [s * .15, 3.89, .37], [s * .24, 3.93, .32]], .02, 6, 5), { m: 'eye', c: INK }); b.add(sph(.07, 8, 6), { c: 0xd8948c, p: [s * .23, 3.79, .3], s: [1, .8, .3] }); b.add(taper([[s * .3, 3.08, 0], [s * .85, 3.5, .1], [s * .68, 4.35, .12], [s * .14, 4.82, .14]], (t) => .1 - t * .045, 18, 9), { m: 'wood', c: SK }); b.add(sph(.075, 8, 6), { m: 'wood', c: SK, p: [s * .13, 4.84, .14] }); } b.add(sph(.035, 8, 6), { c: 0xa0525a, p: [0, 3.72, .38], s: [1.4, .7, .5] });
      const y = b.part('key', [0, 2.7, -.33]); y.add(cyl(.05, .05, .5, 8), { m: 'brass', c: G, p: [0, 0, -.2], r: [PI / 2, 0, 0] }); for (const s of [1, -1]) y.add(tor(.24, .07, 18, 8), { m: 'brass', c: G, p: [s * .24, 0, -.48] });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add(tube([[C(a) * .3, 2.2, S(a) * .3], [C(a) * 1.2, 2, S(a) * 1.2], [C(a) * 1.95, 1.4, S(a) * 1.95]], .022, 10, 4), { m: 'thread', c: G }); b.add(sph(.09, 8, 6), { m: 'brass', c: G, p: [C(a) * 1.95, 1.34, S(a) * 1.95] }); }
    },
    anim(v, e, t, dt) { const a = e.attackT || 0, p = v.parts, want = v.frozen ? 0 : v.limp ? .6 : 2.2 + a * 9 + v.speed * 1.4 + v.strike * 10; v.rate = damp(v.rate || 2, want, v.frozen ? 20 : 4, dt); p.spin.rotation.y += v.rate * dt; p.key.rotation.z += v.rate * dt * .8; v.lean.rotation.x = clamp(v.speed * .035, 0, .35) - a * .1 + v.limp * .4; v.lean.rotation.z = S(t * 1.7) * .05 * (1 + v.limp * 3); p.spin.position.y = .15 + a * .25 - v.strike * .1; } },

  moonface: { V: 1.3, R: 1.8, H: 6, boss: true, scrap: 'stuff', col: 0xe6dfc8,
    make(k) {
      const M = 0xeee6cc, b = k.part('face', [0, 3, 0]);
      b.add(sph(2, 44, 30), { c: M, c2: 0xb9b2c4, s: [1, 1, .5], w: .06 }); b.add(tor(2, .1, 50, 7), { m: 'thread', c: 0xc4a878 }); b.stitch(arc(40, (t) => [C(t * TAU) * 1.72, S(t * TAU) * 1.72, .54]), 40, { len: .13, w: .025, c: 0x8c86a4 });
      const cr = new THREE.Shape(); cr.absarc(0, 0, 1.92, 1.25, TAU - 1.25, false); cr.absarc(.95, 0, 1.86, TAU - 1.75, 1.75, true); b.add(ext(cr, .1, .05, 26), { c: 0x7c7ba4, c2: 0x5a5c86, p: [-.03, 0, .32], r: [0, -.42, 0], s: [.92, .92, 1] });
      for (const [x, y, r] of [[.9, 1.15, .24], [1.25, -.5, .3], [.35, -1.35, .2]]) b.add(tor(r, .045, 18, 6), { m: 'thread', c: 0xb8ae9c, p: [x, y, 1.03 - (x * x + y * y) * .16], r: [-y * .22, x * .28, 0] });
      for (const s of [1, -1]) { const x = s * .62, l = b.part(s > 0 ? 'lidl' : 'lidr', [x, .3, .82]); l.add(sph(.4, 20, 14), { c: 0xd8cdb8, s: [1, .8, .5] }); l.add(tube([[-.4, -.02, .06], [0, -.2, .2], [.4, -.02, .06]], .04, 10, 6), { m: 'thread', c: INK }); for (let i = 0; i < 5; i++) { const q = (i - 2) / 2; l.add(taper([[q * .34, -.18 + q * q * .13, .17 - q * q * .1], [q * .5, -.42 + q * q * .12, .32]], (t) => .03 * (1 - t) + .008, 4, 5), { m: 'thread', c: INK }); } const o = b.part(s > 0 ? 'eyl' : 'eyr', [x, .28, .8]); o.add(sph(.36, 18, 12), { m: 'eye', c: 0x14142c, s: [1, .8, .55] }); b.add(tube([[x - .4, .86 + s * .06, .82], [x, 1 , .84], [x + .4, .86 - s * .06, .8]], .05, 8, 6), { c: 0x9a92a8 }); b.add(sph(.32, 14, 10), { c: 0xd8a8a0, p: [s * 1.05, -.32, .74], s: [1, .7, .22] }); }
      b.add(taper([[0, .3, .98], [.06, -.12, 1.28], [0, -.26, 1.12]], (t) => .1 + t * .1, 8, 10), { c: 0xe2d8c0 }); b.add(tube([[-.42, -.95, .82], [0, -.78, .94], [.42, -.95, .82]], .065, 10, 7), { c: 0x9c6c74 });
      const x = k.part('cross', [0, 7.4, -.2]); for (const a of [0, PI / 2]) x.add(box(3.9, .2, .3, .08), { m: 'wood', c: 0x86604a, r: [0, a, 0] }); x.add(tor(.2, .06, 14, 6), { m: 'brass', c: 0xc4a878, p: [0, .3, 0] }); x.add(cyl(.03, .03, 26, 4, true), { m: 'thread', c: 0xe6e2d2, p: [0, 13.4, 0], ao: 0 });
      for (const s of [1, -1]) { k.add(tube([[s * 1.4, 4.4, 0], [s * 1.7, 7.4, -.2]], .025, 3, 4), { m: 'thread', c: 0xe6e2d2, ao: 0 }); const h = k.part(s > 0 ? 'hl' : 'hr', [s * 2.7, 1.9, .9]); h.add(sph(.42, 18, 14), { c: 0xf0ead8, s: [1, .75, 1.1] }); for (let i = 0; i < 3; i++) h.add(cap(.13, .34, 9), { c: 0xf0ead8, p: [(i - 1) * .24, -.06, .52], r: [PI / 2 + .25, 0, (i - 1) * -.2] }); h.add(cap(.12, .24, 9), { c: 0xf0ead8, p: [-s * .42, -.05, .18], r: [PI / 2, 0, s * .8] }); h.add(tor(.34, .1, 18, 7), { c: 0x7c7ba4, p: [0, .02, -.36] }); h.add(cyl(.02, .02, 5.6, 4, true), { m: 'thread', c: 0xe6e2d2, p: [0, 3.05, 0], ao: 0 }); }
      const r = k.part('ruff', [0, 1.05, 0]); for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; r.add(sph(.44, 12, 9), { c: 0x8d8bb0, c2: 0x5a5c86, p: [C(a) * .95, S(i * 2.3) * .08, S(a) * .55], w: .1 }); }
    },
    anim(v, e, t, dt) { const a = e.attackT || 0, st = v.strike, p = v.parts, o = clamp((e.phase || 0) > 1 ? 1 : 0, 0, 1) * .6 + a * .6; v.lean.position.y = .35 + S(t * 1.1) * .22 - v.limp * .7 + a * .6 - st * .7; v.lean.rotation.z = S(t * .8) * .07 + v.limp * .3; p.face.rotation.x = -.32 + a * -.18 + st * .4; p.face.rotation.y = S(t * .6) * .12; const op = clamp(o, 0, 1); for (const s of ['l', 'r']) { p[`lid${s}`].scale.y = lerp(1, .34, op); p[`lid${s}`].position.y = lerp(.3, .58, op); const m = s === 'l' ? 1 : -1; const h = p[`h${s}`]; h.position.y = 1.9 + S(t * 1.3 + m) * .25 + a * 1.9 - st * 1.3; h.position.x = m * (2.7 - a * .5); h.position.z = .9 + a * .4; h.rotation.x = S(t + m) * .2 - a * .9 + st * .9; h.rotation.z = m * -.2; } p.cross.rotation.z = S(t * 1.3) * .1 + (a - st) * .1; p.cross.rotation.x = S(t * .9) * .08; p.ruff.rotation.y = S(t * .4) * .3; } },

  candle: { V: 1.55, R: 1.5, H: 5, boss: true, scrap: 'wax', col: 0xf2e4c4,
    make(k) {
      const W = 0xf2e3c2, D = 0xc79a72; k.add(lathe([[0, 0], [1.55, 0], [1.75, .16], [1.7, .42], [1.6, .3], [1, .22], [0, .22]], 38), { m: 'brass', c: 0xb98f52 }); k.add(tor(.42, .1, 20, 8), { m: 'brass', c: 0xb98f52, p: [-1.95, .35, 0], s: [1, .8, 1] });
      const b = k.part('body', [0, .25, 0]); b.add(lathe([[0, 0], [1.38, 0], [1.2, .22], [.98, .5], [.92, 1.4], [.88, 2.6], [.9, 3.1], [.8, 3.28], [.55, 3.16], [0, 3.1]], 34), { m: 'wax', c: W, c2: D, w: .09 });
      for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + S(i * 5) * .15, l = .5 + (S(i * 7.3) * .5 + .5) * 1.7; if (S(a) > .55 && l > .55) continue; b.add(taper([[C(a) * .82, 3.22, S(a) * .82], [C(a) * .95, 3.1, S(a) * .95], [C(a) * .97, 3.05 - l, S(a) * .97]], (t) => .1 + t * .07, 10, 8), { m: 'wax', c: 0xf8edd4 }); b.add(sph(.18, 10, 8), { m: 'wax', c: 0xf8edd4, p: [C(a) * .97, 3.02 - l, S(a) * .97] }); }
      for (const s of [1, -1]) { b.add(sph(.26, 16, 12), { m: 'eye', c: 0x281a1e, p: [s * .37, 2.16, .87], s: [1, 1.15, .5] }); b.add(sph(.27, 14, 10), { m: 'wax', c: 0xd9bd8e, p: [s * .39, 2.46, .8], s: [1.1, .36, .5], r: [0, 0, s * -.35] }); b.add(taper([[s * .36, 1.82, .95], [s * .4, 1.3, .98]], (t) => .045 + t * .03, 6, 7), { m: 'wax', c: 0xfff6e2 }); const a = k.part(s > 0 ? 'al' : 'ar', [s * .95, 2, .1]); a.add(taper([[0, 0, 0], [s * .55, -.35, .2], [s * .65, -1, .55]], (t) => .26 - t * .08, 12, 10), { m: 'wax', c: W, c2: D }); a.add(sph(.25, 12, 9), { m: 'wax', c: 0xf8edd4, p: [s * .65, -1.08, .6] }); for (let i = 0; i < 3; i++) a.add(taper([[s * .65 + (i - 1) * .14, -1.15, .7], [s * .65 + (i - 1) * .2, -1.5, .82]], (t) => .08 - t * .05, 4, 6), { m: 'wax', c: 0xf8edd4 }); }
      b.add(tube([[-.26, 1.5, .95], [0, 1.65, 1], [.26, 1.5, .95]], .065, 8, 6), { m: 'felt', c: 0x7a4a42 }); b.add(cyl(.05, .06, .5, 8), { m: 'thread', c: 0x2a1c1c, p: [0, 3.3, 0], r: [0, 0, .1] });
      const f = b.part('flame', [0, 3.5, 0]); f.add(lathe([[0, 0], [.36, .28], [.46, .62], [.3, 1.1], [.1, 1.55], [0, 1.85]], 16), { m: 'glow', c: 0xff9a2e, c2: 0xffc860, ao: 0 }); f.add(lathe([[0, .12], [.24, .34], [.28, .6], [.12, 1], [0, 1.2]], 12), { m: 'glow', c: 0xfff4c8, p: [0, 0, .24], s: [1, 1, .9], ao: 0 });
    },
    anim(v, e, t, dt) { const a = e.attackT || 0, st = v.strike, p = v.parts, m = lerp(.74, 1, clamp(e.hp / (e.maxHp || 1), 0, 1)) - v.limp * .1, q = m * (1 - a * .1 + st * .06); p.body.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); v.lean.rotation.x = -a * .16 + st * .3; v.lean.rotation.z = S(t * .9) * .045; const fl = v.frozen ? 1 : 1 + S(t * 13) * .06 + S(t * 7.7) * .07; p.flame.scale.set(1 + a * .5, fl * (1 + a * .75 - v.limp * .5) / q, 1 + a * .5); p.flame.rotation.z = S(t * 3.1) * .1 - v.lean.rotation.z * 2; for (const s of ['l', 'r']) { const k = s === 'l' ? 1 : -1; p[`a${s}`].position.y = 2 * q; p[`a${s}`].rotation.x = -a * 2 + st * .7 + S(t * 1.2 + k) * .1; p[`a${s}`].rotation.z = k * a * .5; } } },

  quill: { V: 1.5, R: 1.3, H: 6.6, boss: true, scrap: 'paper', col: 0x5a608e,
    make(k) {
      const b = k.part('body', [0, 0, 0]), F = [0x4c527e, 0x6a70a0, 0x8b90b6, 0xd8d4d0]; const n = new THREE.Shape(); n.moveTo(0, 0); n.quadraticCurveTo(.5, .75, .4, 1.5); n.lineTo(-.4, 1.5); n.quadraticCurveTo(-.5, .75, 0, 0); const h = new THREE.Path(); h.absarc(0, .8, .1, 0, TAU, true); n.holes.push(h); b.add(ext(n, .14, .07, 14), { m: 'brass', c: 0xd8b070 }); b.add(box(.03, .72, .32, .01), { m: 'felt', c: 0x14163a, p: [0, .42, 0] }); b.add(lathe([[0, 1.35], [.42, 1.35], [.5, 1.55], [.42, 1.8], [.34, 2.1], [0, 2.1]], 22), { m: 'gloss', c: 0x2c3058 }); b.add(tor(.46, .07, 22, 7), { m: 'brass', c: 0xe0b878, p: [0, 1.58, 0], r: [PI / 2, 0, 0] });
      const sp = (t) => [S(t * 2.2) * .55, 2 + t * 5, -t * t * 1.5]; b.add(taper(arc(10, sp), (t) => .2 * (1 - t) + .025, 24, 9), { m: 'wood', c: 0xe9e0cc });
      const f = b.part('vane', [0, 0, 0]), N = 30; for (let i = 0; i < N; i++) { const t = .13 + i / N * .86, [x, y, z] = sp(t), l = (.55 + 1.45 * Math.sqrt(S(Math.min(1, t * 1.02) * PI * .93))) * (1 - t * .35); for (const s of [1, -1]) { if ((i === 9 && s > 0) || (i === 19 && s < 0)) continue; const c = F[i > N * .82 ? 3 : (i + (s > 0 ? 1 : 0)) % 3], w = .28; f.add(fold([[x, y - w * .6, z], [x + s * l * .55, y + l * .2, z + .14], [x + s * l, y + l * .62 - .12, z - .12], [x + s * l * .5, y + l * .2 + w, z], [x, y + w * .6, z]], [[0, 1, 4], [4, 1, 3], [1, 2, 3]].map((q) => (s > 0 ? q : [q[0], q[2], q[1]]))), { m: 'paper', c }); } }
      for (const s of [1, -1]) { b.add(sph(.3, 18, 12), { m: 'paper', c: 0xf0e8d6, p: [s * .34 + .28, 3.05, .22], s: [1, 1.12, .6] }); b.add(sph(.15, 12, 10), { m: 'eye', c: 0x14163a, p: [s * .34 + .28, 2.98, .4], s: [1, 1.1, .5] }); b.add(tube([[s * .1 + .28, 3.46 + (s > 0 ? 0 : .02), .34], [s * .64 + .28, 3.3, .28]], .04, 4, 6), { m: 'felt', c: INK }); }
      for (let i = 0; i < 5; i++) b.add(sph(.09 + (i % 2) * .05, 10, 8), { m: 'gloss', c: 0x1c1f48, p: [C(i * 1.9) * .5, 1.2 - i * .18, S(i * 1.9) * .3], s: [1, 1.35, 1] });
    },
    anim(v, e, t, dt) { const a = e.attackT || 0, st = v.strike, p = v.parts, mv = clamp(v.speed / 6, 0, 1); p.body.position.y = .45 + S(t * 1.5) * .14 + a * .9 - st * .55 - mv * .3 - v.limp * .3; v.lean.rotation.x = -.12 - a * .4 + st * .5 + mv * .25; v.lean.rotation.z = S(t * 1.05) * .09 + mv * S(t * 16) * .12 + v.limp * .35; p.vane.rotation.y = S(t * 1.4) * .1; p.vane.scale.x = 1 + S(t * 2.4) * .035 + a * .12; } },

  unpicker: { V: 1.55, R: 1.8, H: 7, boss: true, scrap: 'metal', col: 0xa8a6b8,
    make(k) {
      const ST = 0xf4f2fa, WD = 0x4a2c3a, b = k.part('body', [0, 0, 0]);
      b.add(lathe([[0, .3], [.45, .35], [.62, .8], [.5, 1.35], [.7, 1.9], [.8, 2.5], [.62, 3.1], [.42, 3.4], [0, 3.42]], 30), { m: 'wood', c: 0x6a3e4c, c2: 0x2e1a2a }); for (const [y, R] of [[1.35, .52], [2.5, .82], [3.25, .52]]) b.add(tor(R, .075, 30, 8), { m: 'brass', c: 0xc99b5c, p: [0, y, 0], r: [PI / 2, 0, 0] }); b.add(lathe([[0, 3.35], [.36, 3.4], [.3, 3.9], [.24, 4.3], [0, 4.35]], 20), { m: 'steel', c: ST });
      const h = b.part('head', [0, 4.2, 0]); h.add(taper([[0, -.05, 0], [-.05, .7, 0], [-.42, 1.35, 0], [-.55, 2.3, 0], [-.42, 3.5, .02]], (t) => .24 * (1 - t * t) + .012, 22, 10), { m: 'steel', c: ST }); h.add(taper([[-.05, .55, 0], [.4, .95, 0], [.72, 1.4, 0], [.78, 1.95, 0]], (t) => .19 - t * .08, 14, 10), { m: 'steel', c: ST }); h.add(sph(.27, 18, 14), { m: 'gloss', c: 0xb08a6a, p: [.79, 2.1, 0] }); h.add(tube([[-.33, 1.24, .02], [.05, .92, .06], [.5, 1.06, .02]], .055, 12, 6), { m: 'steel', c: 0xffffff });
      h.add(sph(.5, 24, 18), { m: 'cloth', c: 0xfff4e6, p: [.13, 1.5, .06], s: [1, 1, .8] }); const e = h.part('iris', [.13, 1.5, .02]); e.add(sph(.27, 18, 12), { m: 'felt', c: 0xb0486a, p: [0, 0, .38], s: [1, 1, .5] }); e.add(sph(.16, 14, 10), { m: 'eye', c: 0x140c1a, p: [0, 0, .49], s: [1, 1, .4] }); const lid = h.part('lid', [.13, 1.5, .02]); lid.add(sph(.54, 22, 10, 0, TAU, 0, PI / 2), { c: 0x9a6a8c, s: [1, 1, .84] }); lid.stitch(arc(8, (t) => [C(t * PI) * .49, .03, S(t * PI) * .42]), 9, { len: .08, w: .02, c: 0xf0cf9e });
      const rags = b.part('rags', [0, 2.45, 0]); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, l = 1 + (S(i * 3.7) * .5 + .5) * 1.3, c = [0x7a5470, 0x57647f, 0x9a7f6a, 0x4a3350][i % 4]; rags.add(ext(shape([[-.2, 0], [.2, 0], [.16, -l], [.03, -l + .18], [-.1, -l - .15]]), .03, .012), { m: 'cloth', c, c2: 0x2e1a2a, p: [C(a) * .8, .08, S(a) * .8], r: [0, PI / 2 - a, 0] }); } for (let i = 0; i < 14; i++) { const a = i * 2.4; rags.add(tube([[C(a) * .8, 0, S(a) * .8], [C(a) * 1.12, -.7, S(a) * 1.12], [C(a + .3) * 1.05, -1.6 - (i % 3) * .3, S(a + .3) * 1.05]], .022, 10, 4), { m: 'thread', c: [0xf0cf9e, 0xb0889a, 0xd8d4e0][i % 3] }); }
      for (const s of [1, -1]) { const a = k.part(s > 0 ? 'hl' : 'hr', [s * 2.3, 2.4, .8]); a.add(sph(.5, 20, 14), { m: 'cloth', c: 0x8a6a84, c2: 0x5a4060, s: [1, .72, 1.05], w: .05 }); a.add(taper([[0, 0, -.3], [0, .1, -.8], [0, .28, -1.2]], (t) => .4 + t * .16, 10, 16), { m: 'cloth', c: 0x6a4a66 }); a.add(tor(.52, .09, 24, 7), { m: 'felt', c: 0xc99b5c, p: [0, .25, -1.12], r: [.25, 0, 0] }); a.stitch(arc(8, (t) => [(t - .5) * .7, .36 - Math.abs(t - .5) * .2, .05]), 6, { c: 0xf0cf9e, len: .08, w: .02 }); for (let i = 0; i < 4; i++) { const f = a.part(`${s > 0 ? 'l' : 'r'}f${i}`, [(i - 1.5) * .25, 0, .4]); f.add(taper([[0, 0, 0], [0, .12, .35], [0, -.02, .72]], (t) => .13 - t * .03, 9, 9), { m: 'cloth', c: 0x8a6a84 }); f.add(taper([[0, 0, .68], [0, -.14, .98]], (t) => .07 * (1 - t) + .008, 5, 7), { m: 'steel', c: ST }); } a.add(taper([[-s * .4, -.05, .05], [-s * .68, -.02, .38], [-s * .56, -.12, .68]], (t) => .15 - t * .05, 9, 9), { m: 'cloth', c: 0x8a6a84 }); }
    },
    anim(v, e, t, dt) { const a = e.attackT || 0, st = v.strike, p = v.parts, ph = e.phase || 1, rage = ph > 2 ? 1 : 0; v.lean.position.y = .25 + S(t * 1.2) * .16 - v.limp * .4; p.body.rotation.x = .1 - a * .42 + st * .75 + v.limp * .4; p.body.rotation.z = S(t * .9) * .06 * (1 + rage); p.body.rotation.y = S(t * .5) * .12; p.head.rotation.z = S(t * 1.3) * .08 - a * .2; p.head.rotation.x = -.18 - a * .15 + st * .25; p.head.scale.setScalar(1.3); p.lid.rotation.x = -.55 - (ph - 1) * .22 - a * .35 + v.limp * .9 + (S(t * .9) > .985 ? .9 : 0); p.iris.rotation.y = S(t * .7) * .35; p.iris.rotation.x = -.12; p.rags.rotation.y += dt * (.1 + v.speed * .1); const sc = 1 + S(t * 2) * .03 + st * .1; p.rags.scale.set(sc, 1, sc); for (const s of [1, -1]) { const q = s > 0 ? 'l' : 'r', h = p[`h${q}`], alt = s > 0 ? 1 : .55; h.position.set(s * (2.3 + a * .5 - st * .9), 2.4 + S(t * 1.4 + s) * .22 + a * 1.9 * alt - st * 1.5 - v.limp * 1.4, .8 - a * .5 + st * 1.7); h.rotation.x = -a * .8 * alt + st * .7 + S(t * 1.1 + s) * .12; h.rotation.y = -s * .25; h.rotation.z = -s * .2; for (let i = 0; i < 4; i++) p[`${q}f${i}`].rotation.x = .35 + S(t * 2.6 + i * .7 + s) * .16 - a * .7 + st * 1.1; } } },
};

function doll(k, s, main, shawl, trim) { // a turned wooden nesting doll
  const b = k.part('body'); const L = (P) => lathe(P.map(([x, y]) => [x * s, y * s]), 30);
  b.add(L([[0, 0], [.5, 0], [.62, .1], [.7, .45], [.62, .8], [.45, 1.02]]), { m: 'wood', c: main }); b.add(L([[.45, 1.02], [.47, 1.2], [.42, 1.46], [.26, 1.64], [0, 1.7]]), { m: 'wood', c: shawl }); b.add(tor(.705 * s, .025 * s, 34, 6), { m: 'wood', c: trim, p: [0, .46 * s, 0], r: [PI / 2, 0, 0] }); b.add(tor(.47 * s, .035 * s, 30, 6), { m: 'wood', c: trim, p: [0, 1.04 * s, 0], r: [PI / 2, 0, 0] });
  b.add(sph(.34 * s, 20, 14), { m: 'wood', c: 0xf0dcc0, p: [0, 1.3 * s, .2 * s], s: [.95, 1, .84] }); for (const q of [1, -1]) { eye(b, q * .13 * s, 1.34 * s, .47 * s, .052 * s); b.add(sph(.06 * s, 8, 6), { c: 0xd8948c, p: [q * .21 * s, 1.2 * s, .435 * s], s: [1, .8, .4] }); } b.add(sph(.035 * s, 8, 6), { c: 0x9c4e50, p: [0, 1.18 * s, .485 * s], s: [1.4, .7, .5] });
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add(sph(.085 * s, 8, 6), { m: 'wood', c: trim, p: [C(a) * .12 * s, (.66 + S(a) * .12) * s, .66 * s], s: [1, 1, .3] }); } b.add(sph(.07 * s, 8, 6), { m: 'wood', c: shawl, p: [0, .66 * s, .69 * s], s: [1, 1, .4] }); b.add(sph(.1 * s, 10, 8), { m: 'wood', c: trim, p: [0, 1.7 * s, 0] });
}
function wobble(v, e) { body(v, e, .8); const w = v.walk * 2.6, k = Math.min(1, v.speed / 1.5); v.parts.body.rotation.z = S(w) * .2 * k; v.parts.body.rotation.y = S(w) * .18 * k; v.parts.body.position.y = Math.abs(S(w)) * .06 * k; }
