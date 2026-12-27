// The small enemies of each dream. Same shape of entry as models.js: R design radius, H height, make(root), anim(view, enemy, time, dt).
// They are seen from high up, so each is known by its outline and one strong colour that its own floor does not have.
import { box, sph, cyl, cap, tor, lathe, tube, taper, ext, shape, fold } from './build.js';
import { clamp, lerp } from './shared.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos;
export const arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
export const ring = (n, f) => { for (let i = 0; i < n; i++) f(i / n * TAU, i); };
export const INK = 0x2a1c2c;
export const eye = (k, x, y, z, r, rx = 0, ry = 0) => k.add(sph(r, 14, 10), { m: 'eye', c: 0x120c16, p: [x, y, z], r: [rx, ry, 0], s: [1, 1, .55], ao: 0 });
/** Generic body language, applied to the inner "lean" group by every small enemy. */
export function body(v, e, amt = 1) {
  const a = e.attackT || 0, s = v.strike;
  v.lean.rotation.x = -a * .38 * amt + s * .55 * amt;
  v.lean.position.z = -a * .22 * amt + s * .35 * amt;
  const q = 1 + a * .12 - s * .16 + S(v.time * 34) * .018 * a;
  v.lean.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q));
}
export const eyes = (k, x, y, z, r, rx = 0) => { eye(k, -x, y, z, r, rx); eye(k, x, y, z, r, rx); };
export const both = (f) => { f(1); f(-1); };
export const feet = (k, x, c, r = .16, m = 'felt', z = 0) => both((s) => k.part(s > 0 ? 'fl' : 'fr', [s * x, .1, z]).add(sph(r, 12, 10), { m, c, s: [1, .72, 1.35], p: [0, 0, .06] }));
/** Two feet and a body that bobs over them. */
export function trot(v, e, y, amt = 1) {
  body(v, e, amt); const p = v.parts, w = v.walk * 2.2, k = Math.min(1, v.speed / 2);
  p.body.position.y = y + Math.abs(S(w)) * .11 * k; p.body.rotation.z = S(w) * .12 * k;
  if (p.fl) { p.fl.position.z = S(w) * .2 * k; p.fr.position.z = -S(w) * .2 * k; p.fl.position.y = .1 + Math.max(0, C(w)) * .12 * k; p.fr.position.y = .1 + Math.max(0, -C(w)) * .12 * k; }
}
/** Wings (or anything like them) called wl and wr. */
export function flap(v, e, rate = 11, wide = .62) {
  const a = e.attackT || 0, f = v.frozen ? 0 : S(v.time * (a > 0 ? rate * 2 : rate) + v.seed * 9), p = v.parts;
  p.wl.rotation.z = .2 + f * wide + a * .5 - v.strike * .9; p.wr.rotation.z = -p.wl.rotation.z; v.lean.rotation.x = -a * .7 + v.strike * .7; v.lean.position.y = -f * .08 + a * .35;
}
/** Leapers squash before they jump and stretch in the air. */
export function leap(v, e) { const a = e.attackT || 0, up = clamp((e.y || 0) / 2, 0, 1), sq = 1 - Math.min(a, .45) * .75 * (1 - up) + up * .25 - v.strike * .32; v.lean.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq)); return up; }
export const wings = (k, V, T, c, y = .06, z = 0, m = 'paper') => both((s) => k.part(s > 0 ? 'wl' : 'wr', [s * .08, y, z]).add(fold(V.map(([x, h, q]) => [x * s, h, q]), T), { m, c }));
export const WING = [[0, 5, 1], [1, 5, 2], [2, 5, 3], [3, 5, 4], [4, 5, 0]];
const wheel = (k, name, x, y, z, r, c = 0x4a3a3a) => { const w = k.part(name, [x, y, z]); w.add(cyl(r, r, .1, 18), { m: 'wood', c, r: [0, 0, PI / 2] }); w.add(cyl(r * .4, r * .4, .13, 10), { m: 'brass', c: 0xe0b060, r: [0, 0, PI / 2] }); w.add(box(.12, r * 1.7, .06, .01), { m: 'wood', c: 0xd8b888 }); };
const roll = (v, r) => { for (const n of ['w0', 'w1', 'w2', 'w3']) if (v.parts[n]) v.parts[n].rotation.x = v.walk / 1.6 / r; };
export const seam = (b, pts, n, c = 0xf3e6cc) => b.stitch(pts, n, { c, len: .08, w: .018 });

export const FOES = {
  // ================================================================ the Paper Theatre
  extra: { R: .5, H: 1.45, scrap: 'paper', col: 0xc83c48, // one of the crowd: a paper cone, a ruff and a borrowed crown
    make(k) {
      const b = k.part('body', [0, .1, 0]);
      b.add(lathe([[0, .86], [.16, .84], [.3, .5], [.5, 0], [.44, .02], [0, .06]], 14), { m: 'paper', c: 0xc83c48, flat: true });
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; b.add(taper([[C(a) * .17, .82, S(a) * .17], [C(a) * .33, .46, S(a) * .33], [C(a) * .51, .02, S(a) * .51]], (t) => .02 + t * .035, 5, 5), { m: 'paper', c: 0xf6e8c8 }); }
      ring(12, (a, i) => b.add(cyl(.13, .13, .05, 10), { m: 'paper', c: i & 1 ? 0xfff6e0 : 0xf0dcb4, p: [C(a) * .2, .86, S(a) * .2], r: [S(a) * .5, 0, -C(a) * .5] }));
      b.add(sph(.25, 18, 14), { m: 'paper', c: 0xf6dcc0, p: [0, 1.08, .02] }); eyes(b, .1, 1.13, .22, .05, -.2); both((s) => b.add(sph(.05, 8, 6), { c: 0xe07a70, p: [s * .16, 1.02, .2], s: [1, .8, .4] }));
      b.add(ext(shape([[-.22, 0], [.22, 0], [.26, .24], [.12, .12], [0, .28], [-.12, .12], [-.26, .24]]), .04, .01), { m: 'paper', c: 0xf2c050, p: [0, 1.24, .1], r: [-.5, 0, 0] });
      feet(k, .18, 0x5e1424, .14);
    }, anim(v, e) { trot(v, e, .1); } },

  mask: { R: .55, H: .9, scrap: 'paper', col: 0xf6e6c4, // half of a pair; the other one cried
    make(k) {
      const b = k.part('body', [0, .1, 0], [-.75, 0, 0]);
      b.add(sph(.56, 26, 18), { m: 'paper', c: 0xfaecd0, s: [.95, 1.1, .42] });
      both((s) => { b.add(sph(.15, 14, 10), { m: 'eye', c: 0x1c1020, p: [s * .22, .16, .2], s: [1.2, .72, .4], r: [0, 0, s * .35] }); b.add(tube([[s * .06, .32, .25], [s * .22, .42, .22], [s * .4, .3, .16]], .03, 8, 5), { m: 'paper', c: 0xb02a36 }); b.add(cyl(.1, .1, .02, 12), { m: 'paper', c: 0xe06a64, p: [s * .34, -.06, .17], r: [PI / 2, 0, 0] }); });
      b.add(ext(shape([...arc(10, (t) => [-.32 + t * .64, -.16 - S(t * PI) * .12]), ...arc(10, (t) => [.32 - t * .64, -.16 - S(t * PI) * .4])]), .06, .01), { m: 'felt', c: 0x3a1420, p: [0, 0, .2] });
      wings(k, [[0, 0, .2], [.5, .1, .16], [1.15, .02, -.1], [1.05, .1, -.55], [.2, 0, -.12], [.6, .16, -.1]], WING, 0xc83c48, .1, -.05);
      both((s) => b.add(tube([[s * .5, 0, -.05], [s * .62, -.35, -.2], [s * .5, -.75, -.25]], .035, 8, 5), { m: 'cloth', c: 0xe8b84c }));
    }, anim(v, e) { flap(v, e, 9, .5); v.parts.body.rotation.z = S(v.time * 2 + v.seed * 6) * .16; } },

  knight: { R: .62, H: 1.7, scrap: 'paper', col: 0x8fa0b4, // corrugated card and a broom handle
    make(k) {
      const b = k.part('body', [0, .3, 0]);
      b.add(box(.72, .22, .95, .05), { m: 'wood', c: 0x7a4c34 }); b.add(cyl(.34, .42, .66, 8), { m: 'paper', c: 0x9fb0c4, c2: 0x64748c, p: [0, .42, -.05], flat: true });
      for (let i = 0; i < 3; i++) b.add(tor(.4 - i * .025, .022, 8, 5), { m: 'paper', c: 0xe8dcc0, p: [0, .2 + i * .2, -.05], r: [PI / 2, 0, 0] });
      b.add(cyl(.27, .3, .42, 12), { m: 'paper', c: 0xb8c6d6, p: [0, .96, 0] }); b.add(sph(.28, 14, 8, 0, TAU, 0, PI / 2), { m: 'paper', c: 0xb8c6d6, p: [0, 1.16, 0] }); b.add(box(.4, .09, .1, .02), { m: 'felt', c: 0x17111c, p: [0, 1.0, .25] }); eyes(b, .1, 1.0, .3, .045);
      b.add(taper([[0, 1.4, 0], [0, 1.72, -.1], [0, 1.62, -.5], [0, 1.3, -.62]], (t) => .05 + .11 * S(t * PI), 12, 8), { c: 0xd83c48 });
      const l = k.part('lance', [.46, .82, .1]); l.add(cyl(.035, .05, 1.9, 10), { m: 'wood', c: 0xe8c890, p: [0, 0, .75], r: [PI / 2, 0, 0] }); l.add(lathe([[0, .3], [.22, 0], [.05, .02]], 12), { m: 'paper', c: 0xd83c48, p: [0, 0, .1], r: [PI / 2, 0, 0] }); l.add(lathe([[0, .3], [.1, 0], [0, 0]], 10), { m: 'steel', c: 0xf0ece6, p: [0, 0, 1.68], r: [PI / 2, 0, 0] });
      b.add(cyl(.32, .32, .06, 6), { m: 'paper', c: 0xe8b84c, p: [-.44, .5, .12], r: [0, 0, PI / 2] });
      wheel(k, 'w0', .42, .2, .3, .2); wheel(k, 'w1', -.42, .2, .3, .2); wheel(k, 'w2', .42, .2, -.32, .2); wheel(k, 'w3', -.42, .2, -.32, .2);
    }, anim(v, e) { body(v, e, .5); roll(v, .2); const a = e.attackT || 0; v.parts.lance.rotation.x = -.55 * (1 - Math.min(1, a * 2 + (e.anim === 'attack' ? 1 : 0) + v.strike)); v.parts.body.rotation.z = S(v.walk * 3) * .05 * Math.min(1, v.speed); } },

  // ================================================================ the Paper Sea
  crab: { R: .55, H: .8, scrap: 'paper', col: 0xe8684a,
    make(k) {
      const b = k.part('body', [0, .36, 0]);
      b.add(fold([[-.62, 0, .1], [-.3, .3, .28], [.3, .3, .28], [.62, 0, .1], [.34, .26, -.34], [-.34, .26, -.34], [0, -.05, .5], [0, -.08, -.52], [0, .4, -.02]], [[0, 1, 5], [1, 8, 5], [1, 2, 8], [2, 4, 8], [8, 4, 5], [2, 3, 4], [0, 6, 1], [1, 6, 2], [2, 6, 3], [5, 7, 0], [5, 4, 7], [4, 3, 7], [0, 7, 6], [6, 7, 3]]), { m: 'paper', c: 0xec6c4c });
      both((s) => { b.add(cyl(.03, .04, .26, 7), { m: 'paper', c: 0xc84e38, p: [s * .17, .4, .24], r: [.25, 0, -s * .2] }); eye(b, s * .2, .55, .27, .09, -.4);
        const c = k.part(s > 0 ? 'cl' : 'cr', [s * .58, .42, .3]); c.add(taper([[0, 0, 0], [s * .2, .06, .16], [s * .16, .04, .36]], () => .06, 6, 6), { m: 'paper', c: 0xc84e38 }); c.add(fold([[s * .16, 0, .3], [s * -.06, .1, .78], [s * .1, .02, .56], [s * .4, .1, .8], [s * .42, 0, .44], [s * .2, .18, .46]], [[0, 5, 1], [1, 5, 2], [2, 5, 3], [3, 5, 4], [4, 5, 0]]), { m: 'paper', c: 0xf68a64 });
        for (let i = 0; i < 3; i++) k.part(`${s > 0 ? 'l' : 'r'}${i}`, [s * .42, .32, .12 - i * .22]).add(taper([[0, 0, 0], [s * .3, .12, 0], [s * .48, -.3, 0]], (t) => .055 * (1 - t) + .018, 8, 5), { m: 'paper', c: 0xc84e38 }); });
    }, anim(v, e) { body(v, e, .7); const a = e.attackT || 0, p = v.parts, w = v.walk * 3.4, k = Math.min(1, v.speed / 1.5); p.body.rotation.z = S(w * .5) * .12 * k; p.cl.rotation.x = p.cr.rotation.x = -a * 1.1 + v.strike * .5 + S(v.time * 2) * .08; p.cl.rotation.y = a * .5; p.cr.rotation.y = -a * .5; for (let i = 0; i < 3; i++) { p[`l${i}`].rotation.z = Math.max(0, S(w + i * 2.1)) * .5 * k; p[`r${i}`].rotation.z = -Math.max(0, S(w + i * 2.1 + PI)) * .5 * k; } } },

  gull: { R: .55, H: .9, scrap: 'paper', col: 0xfaf6ea,
    make(k) {
      const b = k.part('body', [0, 0, 0]);
      b.add(fold([[0, .1, .62], [.17, 0, .1], [-.17, 0, .1], [0, .2, .05], [0, -.17, .1], [0, .06, -.72], [.24, .08, -.92], [-.24, .08, -.92]], [[0, 3, 1], [0, 2, 3], [0, 1, 4], [0, 4, 2], [3, 5, 1], [2, 5, 3], [1, 5, 4], [4, 5, 2], [5, 6, 7]]), { m: 'paper', c: 0xfdf8ec });
      b.add(lathe([[0, .32], [.08, 0], [0, 0]], 6), { m: 'paper', c: 0xf09a38, p: [0, .1, .56], r: [PI / 2, 0, 0], flat: true }); eyes(b, .09, .16, .42, .05, -.5);
      wings(k, [[0, 0, .3], [.62, .12, .36], [1.3, 0, .02], [.7, .05, -.12], [0, 0, -.2], [.55, .18, .12]], WING, 0xf4f0e4); both((s) => k.children.at(s > 0 ? -2 : -1).add(fold([[s * 1.0, .07, .2], [s * 1.52, -.02, -.12], [s * .98, .06, -.06]], [[0, 1, 2]]), { m: 'paper', c: 0x2f3c50 }));
    }, anim(v, e) { flap(v, e, 7, .55); } },

  shark: { R: .75, H: 1.15, scrap: 'paper', col: 0x4c6c8c,
    make(k) {
      const b = k.part('body', [0, .34, 0]), c = 0x466a90, l = 0xe8eef0;
      b.add(fold([[0, .1, 1.0], [.4, 0, .3], [-.4, 0, .3], [0, .42, .2], [0, -.22, .3], [.3, 0, -.4], [-.3, 0, -.4], [0, .3, -.45], [0, -.12, -.4], [0, .08, -1.0]], [[0, 3, 1], [0, 2, 3], [3, 7, 1], [1, 7, 5], [2, 7, 3], [2, 6, 7], [7, 9, 5], [6, 9, 7]]), { m: 'paper', c });
      b.add(fold([[0, .02, .98], [.4, 0, .3], [-.4, 0, .3], [0, -.24, .3], [.3, 0, -.4], [-.3, 0, -.4], [0, -.14, -.4], [0, .08, -1.0]], [[0, 1, 3], [0, 3, 2], [1, 4, 6], [1, 6, 3], [2, 3, 6], [2, 6, 5], [4, 7, 6], [5, 6, 7]]), { m: 'paper', c: l });
      b.add(ext(shape([[.28, 0], [-.3, 0], [-.42, .62]]), .05, .015), { m: 'paper', c: 0x36567a, p: [0, .34, -.02], r: [0, -PI / 2, 0] });
      both((s) => { b.add(fold([[s * .34, 0, .3], [s * .92, -.1, -.12], [s * .3, 0, -.08]], [[0, 1, 2]]), { m: 'paper', c: 0x36567a }); eye(b, s * .24, .22, .52, .065, -.3); for (let i = 0; i < 4; i++) b.add(lathe([[0, .14], [.05, 0], [0, 0]], 4), { m: 'paper', c: 0xffffff, p: [s * (.07 + i * .07), -.02, .82 - i * .12], r: [PI, 0, 0] }); });
      const t = k.part('tail', [0, .42, -.95]); t.add(ext(shape([[0, -.05], [-.4, .5], [-.16, .02], [-.34, -.34]]), .04, .012), { m: 'paper', c: 0x36567a, r: [0, -PI / 2, 0] });
    }, anim(v, e) { body(v, e, .6); const p = v.parts, w = v.time * 4 + v.walk * 2; p.tail.rotation.y = S(w) * (.4 + v.strike * .3); p.body.rotation.y = -S(w) * .1; p.body.rotation.x = -(e.attackT || 0) * .25; p.body.position.y = .34 + S(v.time * 2.4 + v.seed * 6) * .05; } },

  whale: { R: 1, H: 1.7, scrap: 'paper', col: 0x35507c,
    make(k) {
      const b = k.part('body', [0, .78, 0]);
      b.add(sph(.95, 16, 11), { m: 'paper', c: 0x3f5f92, s: [1, .78, 1.12], flat: true }); b.add(sph(.92, 16, 10, 0, TAU, PI * .52, PI * .48), { m: 'paper', c: 0xf2ead4, p: [0, -.03, .06], s: [1.02, .84, 1.14], flat: true });
      for (let i = -3; i <= 3; i++) b.add(tube([[i * .17, -.12, 1.0 - Math.abs(i) * .06], [i * .19, -.4, .84], [i * .15, -.62, .45]], .02, 8, 4), { m: 'thread', c: 0xb8a888 });
      both((s) => { eye(b, s * .62, .1, .72, .1); const f = k.part(s > 0 ? 'al' : 'ar', [s * .85, .62, .2]); f.add(fold([[0, 0, .24], [s * .72, -.1, -.1], [s * .5, -.06, -.36], [0, 0, -.2], [s * .32, .12, -.05]], [[0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0]]), { m: 'paper', c: 0x2c4670 }); });
      const t = k.part('tail', [0, .85, -.95]); t.add(taper([[0, 0, .1], [0, .16, -.3], [0, .5, -.5]], (q) => .3 - q * .2, 8, 8), { m: 'paper', c: 0x35507c }); both((s) => t.add(fold([[0, .46, -.4], [s * .62, .74, -.7], [s * .44, .6, -.3], [0, .56, -.6]], [[0, 1, 2], [0, 3, 1]]), { m: 'paper', c: 0x2c4670 }));
      const w = k.part('spout', [0, 1.5, .1]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; w.add(tube([[0, 0, 0], [C(a) * .1, .34, S(a) * .1], [C(a) * .34, .44, S(a) * .34], [C(a) * .42, .24, S(a) * .42]], .035, 10, 5), { m: 'paper', c: i & 1 ? 0xffffff : 0xa8dce8 }); }
    }, anim(v, e) { leap(v, e); const a = e.attackT || 0, p = v.parts, t = v.time * 2; p.tail.rotation.x = S(t) * .2 - a * .5; p.al.rotation.z = -.2 + S(t) * .2 - a * .6; p.ar.rotation.z = -p.al.rotation.z; p.spout.scale.setScalar(.8 + S(t * 1.4) * .12 + a * .7); p.body.rotation.z = S(v.walk) * .06; } },

  // ================================================================ the Music Box
  cog: { R: .55, H: 1.15, scrap: 'metal', col: 0x4fa09a, // teal, so that it is never taken for a brass button
    make(k) {
      const b = k.part('body', [0, .55, 0]);
      b.add(cyl(.3, .3, .5, 18), { m: 'steel', c: 0xe8dcc0, r: [0, 0, PI / 2] }); eyes(b, .12, .1, .29, .075, -.2); b.add(tube([[-.12, -.1, .3], [0, -.14, .31], [.12, -.1, .3]], .02, 6, 4), { m: 'thread', c: INK });
      const w = k.part('w0', [0, .55, 0]); both((s) => { w.add(cyl(.42, .42, .13, 20), { m: 'steel', c: 0x3f9a94, p: [s * .34, 0, 0], r: [0, 0, PI / 2] }); ring(9, (a) => w.add(box(.13, .2, .17, .03), { m: 'steel', c: 0x58b8b0, p: [s * .34, C(a) * .48, S(a) * .48], r: [a, 0, 0] })); w.add(cyl(.14, .14, .18, 6), { m: 'steel', c: 0xf0e0c0, p: [s * .36, 0, 0], r: [0, 0, PI / 2] }); });
      const y = k.part('key', [0, .85, -.25]); y.add(cyl(.035, .035, .3, 7), { m: 'steel', c: 0xf0e0c0, p: [0, .12, -.05], r: [-.4, 0, 0] }); both((s) => y.add(tor(.1, .035, 14, 6), { m: 'steel', c: 0xf0e0c0, p: [s * .1, .3, -.12] }));
    }, anim(v, e) { body(v, e, .8); const p = v.parts; p.w0.rotation.x = v.walk * 1.2 + (e.attackT || 0) * -3; p.key.rotation.y = v.frozen ? 0 : v.time * (2 + (e.attackT || 0) * 14); p.body.position.y = .55 + S(v.walk * 4) * .03; } },

  ballerina: { R: .62, H: 1.7, scrap: 'cloth', col: 0xf2a8bc,
    make(k) {
      const b = k.part('body', [0, 0, 0]);
      b.add(cyl(.3, .36, .1, 20), { m: 'wood', c: 0x8a3c50, p: [0, .06, 0] }); b.add(taper([[0, .1, 0], [0, .5, 0], [0, .74, 0]], (t) => .05 + t * .06, 6, 8), { m: 'gloss', c: 0xf6dcc8 }); b.add(tube([[0, .7, 0], [.24, .5, -.1], [.05, .34, .04]], .05, 8, 7), { m: 'gloss', c: 0xf6dcc8 });
      for (let j = 0; j < 3; j++) ring(12, (a, i) => b.add(ext(shape([[-.1, 0], [.1, 0], [.17, .6 - j * .1], [0, .68 - j * .1], [-.17, .6 - j * .1]]), .015, .008), { m: 'cloth', c: [0xf6b4c6, 0xffd6de, 0xe88aa6][j], p: [S(a + j * .2) * .06, .78 + j * .07, C(a + j * .2) * .06], r: [PI / 2 - .12 + (i & 1) * .1, 0, -(a + j * .2)] }));
      b.add(taper([[0, .8, 0], [0, 1.0, 0], [0, 1.16, 0]], (t) => .15 - S(t * PI) * .03, 6, 10), { m: 'cloth', c: 0xc84a70 }); b.add(sph(.2, 16, 12), { m: 'gloss', c: 0xf6dcc8, p: [0, 1.38, 0] }); b.add(sph(.21, 16, 10, 0, TAU, 0, PI * .55), { c: 0x5a3240, p: [0, 1.41, -.03] }); b.add(sph(.1, 10, 8), { c: 0x5a3240, p: [0, 1.62, -.06] }); eyes(b, .075, 1.38, .18, .035); both((s) => b.add(sph(.04, 8, 6), { c: 0xe87a88, p: [s * .13, 1.32, .15], s: [1, .8, .4] }));
      const l = k.part('al', [.14, 1.1, 0]), r = k.part('ar', [-.14, 1.1, 0]); l.add(tube([[0, 0, 0], [.36, .1, .1], [.62, .04, .22]], .045, 8, 7), { m: 'gloss', c: 0xf6dcc8 }); r.add(tube([[0, 0, 0], [-.36, .1, .1], [-.62, .04, .22]], .045, 8, 7), { m: 'gloss', c: 0xf6dcc8 });
    }, anim(v, e, t, dt) { const p = v.parts, a = e.attackT || 0, sp = e.anim === 'attack' ? 17 : v.frozen ? 0 : e.stun > 0 ? 1.5 : 1.6 + a * 9; v.turn = (v.turn || 0) + sp * dt; v.lean.rotation.y = e.anim === 'windup' || e.anim === 'attack' || e.stun > 0 ? v.turn : S(v.time * 1.6) * .5; v.lean.rotation.x = 0; p.al.rotation.z = .2 + a * .9; p.ar.rotation.z = -.2 - a * .9; p.body.position.y = Math.abs(S(v.walk * 2)) * .08; const q = 1 + a * .1; v.lean.scale.set(1 / q, q, 1 / q); } },

  // ================================================================ the Candle Attic
  stub: { R: .5, H: 1.4, scrap: 'wax', col: 0xf2e2bc,
    make(k) {
      const b = k.part('body', [0, .12, 0]);
      b.add(lathe([[0, .8], [.26, .82], [.36, .76], [.38, .6], [.36, .3], [.44, .08], [.54, 0], [0, 0]], 24), { m: 'wax', c: 0xf6e8c8, c2: 0xd8b888 }); ring(8, (a, i) => b.add(taper([[C(a) * .34, .78, S(a) * .34], [C(a) * .39, .55, S(a) * .39], [C(a) * .4, .5 - (i % 3) * .13, S(a) * .4]], (t) => .05 + t * .03, 6, 7), { m: 'wax', c: 0xfff4d8 }));
      eyes(b, .14, .5, .37, .07); b.add(sph(.07, 10, 8), { m: 'eye', c: 0x3a1c18, p: [0, .33, .37], s: [1, 1.2, .4] }); b.add(cyl(.02, .025, .2, 6), { m: 'thread', c: INK, p: [0, .9, 0] });
      const f = k.part('flame', [0, 1.08, 0]); f.add(lathe([[0, .46], [.07, .26], [.13, .08], [.08, -.04], [0, -.07]], 12), { m: 'glow', c: 0xffb43c, ao: 0 }); f.add(lathe([[0, .24], [.06, .08], [0, -.04]], 10), { m: 'glow', c: 0xfff2b8, p: [0, 0, .06], ao: 0 });
      feet(k, .2, 0xe0c494, .15, 'wax');
    }, anim(v, e) { trot(v, e, .12); const a = e.attackT || 0, f = v.parts.flame, t = v.time * 13 + v.seed * 9; f.scale.set(1 + S(t) * .1 + a * .5, 1 + S(t * 1.3) * .16 + a * .8, 1 + S(t) * .1 + a * .5); f.rotation.x = -v.speed * .05; f.position.y = 1.08 + v.parts.body.position.y - .12; } },

  match: { R: .5, H: 1.8, scrap: 'wood', col: 0xd8402c,
    make(k) {
      const b = k.part('body', [0, .55, 0]);
      b.add(box(.15, 1.0, .15, .02), { m: 'wood', c: 0xf0d098, p: [0, .3, 0] }); b.add(box(.46, .3, .22, .03), { m: 'paper', c: 0x3c68a0, p: [0, .22, 0] }); b.add(box(.3, .16, .24, .01), { m: 'paper', c: 0xf6e4b4, p: [0, .22, 0] });
      const h = k.part('head', [0, 1.45, 0]); h.add(sph(.3, 18, 14), { c: 0xd8402c, c2: 0xa82c20, s: [1, 1.16, 1], w: .03 }); eyes(h, .11, .05, .27, .06); both((s) => h.add(box(.16, .05, .05, .01), { c: 0x5a1410, p: [s * .12, .16, .27], r: [0, 0, s * .5] }));
      const f = k.part('flame', [0, 1.7, 0]); f.add(lathe([[0, .8], [.14, .5], [.3, .16], [.22, -.1], [0, -.2]], 14), { m: 'glow', c: 0xff8a2c, ao: 0 }); f.add(lathe([[0, .5], [.12, .16], [0, -.1]], 12), { m: 'glow', c: 0xffe488, p: [0, 0, .16], ao: 0 });
      both((s) => { k.part(s > 0 ? 'al' : 'ar', [s * .2, .84, 0]).add(box(.09, .6, .09, .015), { m: 'wood', c: 0xe6c488, p: [s * .1, -.22, 0], r: [0, 0, s * .4] }); k.part(s > 0 ? 'gl' : 'gr', [s * .1, .45, 0]).add(box(.1, .5, .1, .015), { m: 'wood', c: 0xe6c488, p: [0, -.2, 0] }); });
    }, anim(v, e) { const p = v.parts, a = e.attackT || 0, w = v.walk * 2.4, k = Math.min(1, v.speed / 2); const q = 1 - a * .1 + v.strike * .25; v.lean.scale.set(1, q, 1); v.lean.rotation.z = S(v.time * 40) * .07 * a; p.gl.rotation.x = S(w) * .8 * k; p.gr.rotation.x = -S(w) * .8 * k; p.al.rotation.x = -S(w) * .7 * k; p.ar.rotation.x = S(w) * .7 * k; p.al.rotation.z = a * 1.9; p.ar.rotation.z = -a * 1.9; const f = Math.max(a, v.strike), t = v.time * 22; p.flame.visible = f > .03; p.flame.scale.set(f * (1.1 + S(t) * .14), f * (1.2 + S(t * 1.3) * .2), f * (1.1 + S(t) * .14)); p.head.scale.setScalar(1 + a * .2); } },

  // ================================================================ the Drowned Piano
  ivory: { R: .58, H: 1.15, scrap: 'wood', col: 0xfaf2e0,
    make(k) {
      const b = k.part('body', [0, .16, 0]);
      b.add(box(1.0, .55, .5, .06), { m: 'wood', c: 0x9a3038, p: [0, .3, -.14] });
      for (let i = 0; i < 4; i++) k.part(`k${i}`, [-.36 + i * .24, .54, -.1]).add(box(.22, .12, .78, .03), { m: 'gloss', c: 0xfff6e6, p: [0, 0, .22] });
      for (const x of [-.24, .24]) b.add(box(.13, .16, .46, .03), { m: 'gloss', c: 0x1c1822, p: [x, .54, -.02] });
      eyes(b, .2, .84, .02, .1, -.4); both((s) => b.add(cyl(.035, .05, .2, 7), { m: 'brass', c: 0xe0b060, p: [s * .2, .72, -.04] })); b.add(box(.9, .1, .05, .02), { m: 'felt', c: 0x5a1420, p: [0, .16, .13] }); feet(k, .28, 0xe0b060, .15, 'brass');
    }, anim(v, e) { trot(v, e, .16); const a = e.attackT || 0; for (let i = 0; i < 4; i++) v.parts[`k${i}`].rotation.x = Math.max(0, S(v.walk * 3 + i * 1.4)) * .16 * Math.min(1, v.speed) - a * .5 + v.strike * .4; for (let i = 0; i < 4; i++) v.parts[`k${i}`].position.y = .54 + v.parts.body.position.y; } },

  hammer: { R: .55, H: 1.6, scrap: 'stuff', col: 0xd8485a,
    make(k) {
      const b = k.part('body', [0, 0, 0]);
      b.add(cyl(.3, .36, .16, 16), { m: 'wood', c: 0x8a5a38, p: [0, .1, 0] }); b.add(cyl(.09, .11, .95, 10), { m: 'wood', c: 0xe8c088, p: [0, .6, 0] });
      const h = k.part('head', [0, 1.12, 0]); h.add(lathe([[0, -.34], [.3, -.3], [.4, 0], [.34, .3], [.16, .46], [0, .48]], 18), { c: 0xfaf0dc, r: [PI / 2, 0, 0], p: [0, .06, .1] }); h.add(cyl(.42, .42, .3, 20), { c: 0xd8485a, p: [0, .06, -.08], r: [PI / 2, 0, 0] }); h.add(cyl(.24, .24, .5, 10), { m: 'wood', c: 0x8a5a38, p: [0, .06, -.3], r: [PI / 2, 0, 0] }); eyes(h, .16, .36, .36, .085, -.8);
    }, anim(v, e) { const up = leap(v, e), a = e.attackT || 0, p = v.parts, w = v.walk * 2.2; p.head.rotation.x = -a * .9 * (1 - up) - up * .5 + v.strike * 1.5; v.lean.rotation.x = -a * .25 + v.strike * .4; v.lean.position.y = Math.abs(S(w)) * .2 * Math.min(1, v.speed); } },

  metronome: { R: .65, H: 1.8, scrap: 'wood', col: 0x9a4a34,
    make(k) {
      const b = k.part('body', [0, .16, 0]);
      b.add(cyl(.26, .72, 1.4, 4), { m: 'wood', c: 0xa85438, c2: 0x6e2e24, p: [0, .72, 0], r: [0, PI / 4, 0], flat: true }); b.add(box(1.1, .16, 1.1, .04), { m: 'wood', c: 0x5a2820, p: [0, .06, 0] }); b.add(sph(.13, 12, 9), { m: 'brass', c: 0xf0c468, p: [0, 1.48, 0] });
      b.add(ext(shape([[-.3, 0], [.3, 0], [.15, 1.0], [-.15, 1.0]]), .03, .01), { m: 'paper', c: 0xf6e6c0, p: [0, .24, .44], r: [-.25, 0, 0] }); eyes(b, .1, .95, .33, .07, -.2); b.add(tube([[-.1, .7, .4], [0, .76, .39], [.1, .7, .4]], .02, 6, 4), { m: 'thread', c: INK });
      const a = k.part('arm', [0, .42, .56]); a.add(cyl(.03, .03, 1.5, 7), { m: 'steel', c: 0xf0ece6, p: [0, .75, 0] }); a.add(box(.3, .26, .16, .04), { m: 'steel', c: 0xf0c468, p: [0, 1.15, 0] }); feet(k, .34, 0x5a2820, .16, 'wood');
    }, anim(v, e) { trot(v, e, .16, .35); const a = e.attackT || 0, r = v.parts.arm, st = v.strike; r.rotation.z = e.anim === 'windup' ? 1.35 * Math.min(1, a * 1.6) : st > .05 ? lerp(-1.4, 1.35, Math.max(0, st * 2 - 1)) : v.frozen ? 0 : S(v.time * 5.2) * .5; r.rotation.x = Math.max(a, Math.min(1, st * 2)) * .95; } },

  // ================================================================ the Last Station
  case: { R: .58, H: 1.0, scrap: 'cloth', col: 0xb0522e,
    make(k) {
      const b = k.part('body', [0, .2, 0]);
      b.add(box(1.05, .38, .76, .08), { m: 'cloth', c: 0xb45630, c2: 0x7e3820, p: [0, .2, 0] }); for (const x of [-.32, .32]) b.add(box(.1, .4, .79, .03), { m: 'cloth', c: 0x5c2a1c, p: [x, .2, 0] }); b.add(sph(.4, 14, 8), { m: 'cloth', c: 0xf4ecdc, p: [0, .36, 0], s: [1.15, .32, .8] });
      const l = k.part('lid', [0, .6, -.36]); l.add(box(1.05, .24, .76, .08), { m: 'cloth', c: 0xc4643a, p: [0, .1, .37] }); for (const x of [-.32, .32]) l.add(box(.1, .26, .79, .03), { m: 'cloth', c: 0x5c2a1c, p: [x, .1, .37] }); eyes(l, .2, .24, .62, .09, -.7); l.add(tube([[-.14, .1, .76], [-.12, .1, .9], [.12, .1, .9], [.14, .1, .76]], .035, 10, 6), { m: 'cloth', c: 0x3a1c16 });
      for (let i = 0; i < 7; i++) l.add(lathe([[0, -.13], [.06, .02], [0, .02]], 4), { m: 'brass', c: 0xf4d894, p: [-.42 + i * .14, -.02, .7] }); l.add(cyl(.15, .15, .02, 14), { m: 'paper', c: 0x6cb0b8, p: [.04, .225, .3], r: [.02, 0, 0] }); feet(k, .32, 0x3a1c16, .14);
    }, anim(v, e) { trot(v, e, .2); const a = e.attackT || 0, p = v.parts; p.lid.rotation.x = -a * .95 - Math.max(0, S(v.walk * 4.4)) * .16 * Math.min(1, v.speed); p.lid.position.y = .4 + p.body.position.y; } },

  alarm: { R: .55, H: 1.4, scrap: 'metal', col: 0xd84a48,
    make(k) {
      const b = k.part('body', [0, .66, 0]);
      b.add(cyl(.48, .48, .36, 28), { m: 'gloss', c: 0xd84a48, r: [PI / 2 - .3, 0, 0] }); b.add(cyl(.4, .4, .04, 28), { m: 'paper', c: 0xfff4dc, p: [0, .055, .19], r: [PI / 2 - .3, 0, 0] }); b.add(tor(.44, .05, 28, 7), { m: 'steel', c: 0xf0ece6, p: [0, .05, .17], r: [-.3, 0, 0] });
      ring(12, (a, i) => b.add(box(.025, i % 3 ? .05 : .09, .02, .004), { m: 'felt', c: INK, p: [S(a) * .33, .06 + C(a) * .32, .22 + C(a) * -.1], r: [-.3, 0, -a] })); eyes(b, .14, .14, .2, .07, -.3); b.add(tube([[-.16, -.08, .26], [0, .0, .235], [.16, -.08, .26]], .025, 8, 5), { m: 'thread', c: INK });
      const l = k.part('bells', [0, 1.14, -.04]); both((s) => l.add(sph(.22, 16, 9, 0, TAU, 0, PI / 2), { m: 'steel', c: 0xf4dca0, p: [s * .27, 0, 0], r: [0, 0, -s * .5] })); l.add(cyl(.03, .03, .22, 7), { m: 'steel', c: 0xf0ece6, p: [0, .08, 0] }); l.add(sph(.07, 10, 8), { m: 'steel', c: 0xf0ece6, p: [0, .2, 0] }); feet(k, .24, 0xf0ece6, .13, 'steel');
    }, anim(v, e) { trot(v, e, .66, .3); const a = e.attackT || 0, sh = a > .02 ? S(v.time * 70) : 0; v.lean.rotation.z = sh * .16 * (.4 + a); v.parts.bells.rotation.z = -sh * .4; v.parts.bells.position.y = .48 + v.parts.body.position.y; const q = 1 + a * .18; v.lean.scale.set(q, q, q); } },

  porter: { R: .65, H: 1.7, scrap: 'paper', col: 0x6c8c5c, // all that can be seen of him from the front is what he carries
    make(k) {
      const b = k.part('body', [0, .16, 0]);
      b.add(cap(.3, .5, 14), { c: 0x34466c, p: [0, .5, -.25] }); b.add(sph(.22, 14, 10), { m: 'wood', c: 0xf0d0b0, p: [0, 1.12, -.25] }); b.add(cyl(.25, .23, .17, 18), { c: 0xb83440, p: [0, 1.32, -.25] }); b.add(tor(.24, .025, 18, 5), { m: 'brass', c: 0xf0c468, p: [0, 1.26, -.25], r: [PI / 2, 0, 0] }); eyes(b, .09, 1.18, -.06, .045);
      b.add(box(1.0, .36, .36, .06), { m: 'cloth', c: 0x6a4030, p: [0, .24, .34] }); b.add(box(.86, .34, .34, .06), { m: 'cloth', c: 0x7ca06a, p: [.04, .6, .34] }); b.add(cyl(.27, .27, .24, 20), { m: 'paper', c: 0xf2b8b8, p: [-.06, .9, .32] }); b.add(cyl(.29, .29, .07, 20), { m: 'paper', c: 0xc84a58, p: [-.06, 1.03, .32] });
      for (const x of [-.3, .3]) { b.add(box(.08, .38, .38, .02), { m: 'cloth', c: 0xe0b060, p: [x, .24, .34] }); b.add(box(.07, .36, .36, .02), { m: 'cloth', c: 0x4c6a44, p: [x, .6, .34] }); }
      both((s) => b.add(tube([[s * .28, .7, -.2], [s * .58, .5, .05], [s * .52, .3, .3]], .08, 8, 7), { c: 0x34466c })); feet(k, .2, 0x1e2434, .16);
    }, anim(v, e) { trot(v, e, .16, .8); v.parts.body.rotation.y = S(v.time * 40) * .08 * (e.hitFlash || 0); } },

  trolley: { R: .8, H: 1.5, scrap: 'metal', col: 0x3c6e8c,
    make(k) {
      const b = k.part('body', [0, .34, 0]);
      b.add(box(1.0, .12, 1.5, .04), { m: 'steel', c: 0x5a88a8 }); b.add(tube([[-.44, 0, -.7], [-.44, 1.0, -.86], [.44, 1.0, -.86], [.44, 0, -.7]], .05, 24, 8), { m: 'steel', c: 0xf0d088 });
      b.add(box(.86, .42, .62, .07), { m: 'cloth', c: 0x8c3a44, p: [0, .28, .36] }); b.add(box(.8, .36, .56, .07), { m: 'cloth', c: 0x3c6e8c, p: [.02, .26, -.3] }); b.add(box(.66, .32, .5, .07), { m: 'cloth', c: 0xe0b468, p: [-.04, .64, .1], r: [0, .25, 0] }); for (const x of [-.24, .24]) b.add(box(.07, .44, .64, .02), { m: 'cloth', c: 0xf0d8a8, p: [x, .28, .36] });
      both((s) => { b.add(sph(.13, 14, 10), { m: 'glow', c: 0xffe49a, p: [s * .34, .08, .78], ao: 0 }); b.add(tor(.13, .035, 16, 6), { m: 'steel', c: 0xf0d088, p: [s * .34, .08, .8] }); }); b.add(box(.9, .16, .1, .03), { m: 'steel', c: 0xc84a48, p: [0, -.06, .78] });
      wheel(k, 'w0', .5, .22, .5, .22); wheel(k, 'w1', -.5, .22, .5, .22); wheel(k, 'w2', .5, .22, -.5, .22); wheel(k, 'w3', -.5, .22, -.5, .22);
    }, anim(v, e) { body(v, e, .35); roll(v, .22); const a = e.attackT || 0; v.lean.rotation.z = S(v.walk * 4) * .025 * Math.min(1, v.speed) + S(v.time * 50) * .03 * a; } },

  // ================================================================ the Snow Globe
  mitten: { R: .5, H: 1.25, scrap: 'stuff', col: 0xd03c44,
    make(k) {
      const b = k.part('body', [0, .16, 0]);
      b.add(cap(.36, .34, 18), { c: 0xd8424a, c2: 0xa82c38, p: [0, .62, 0], s: [1, 1, .72], w: .05 }); b.add(cap(.14, .2, 12), { c: 0xd8424a, p: [.42, .52, .04], r: [0, 0, -.7] });
      for (let i = 0; i < 3; i++) b.add(tor(.35 - i * .01, .075, 22, 7), { c: i & 1 ? 0xf6eee0 : 0xe8dcc8, p: [0, .06 + i * .11, 0], r: [PI / 2, 0, 0], s: [1, .78, 1] });
      for (let i = 0; i < 5; i++) both((s) => b.add(box(.05, .09, .03, .01), { c: 0xfff6e8, p: [-.24 + i * .12, .44 + (i & 1) * .07, s * .27], r: [0, 0, i & 1 ? .6 : -.6] })); eyes(b, .13, .8, .25, .07); b.add(tube([[-.1, .02, -.2], [-.3, .3, -.5], [.0, .1, -.8]], .025, 12, 5), { m: 'thread', c: 0xf6eee0 }); feet(k, .18, 0x7c2430, .14);
    }, anim(v, e) { trot(v, e, .16); v.lean.rotation.z = S(v.time * 3) * .05; } },

  penguin: { R: .55, H: 1.35, scrap: 'metal', col: 0x2c3a58,
    make(k) {
      const b = k.part('body', [0, .1, 0]);
      b.add(sph(.48, 22, 16), { m: 'gloss', c: 0x2f3e60, p: [0, .56, 0], s: [1, 1.2, .92] }); b.add(sph(.42, 20, 14), { m: 'gloss', c: 0xfaf4e6, p: [0, .5, .12], s: [.86, 1.1, .86] }); b.add(sph(.31, 18, 14), { m: 'gloss', c: 0x2f3e60, p: [0, 1.12, .02] }); both((s) => { b.add(sph(.13, 12, 9), { m: 'gloss', c: 0xfaf4e6, p: [s * .12, 1.13, .2], s: [1, 1.1, .6] }); eye(b, s * .11, 1.14, .29, .05); });
      b.add(lathe([[0, .3], [.11, 0], [0, 0]], 10), { m: 'gloss', c: 0xf49a34, p: [0, 1.04, .27], r: [PI / 2, 0, 0] }); b.add(tor(.28, .07, 20, 7), { c: 0xe04848, p: [0, .9, .02], r: [PI / 2, 0, 0] }); b.add(tube([[.2, .88, .2], [.3, .66, .36], [.28, .48, .42]], .06, 6, 7), { c: 0xe04848 });
      both((s) => { k.part(s > 0 ? 'wl' : 'wr', [s * .44, .84, 0]).add(ext(shape([[0, .06], [s * .16, -.12], [s * .14, -.56], [0, -.4]]), .06, .02), { m: 'gloss', c: 0x24304e }); }); const y = k.part('key', [0, .7, -.48]); y.add(cyl(.03, .03, .2, 6), { m: 'brass', c: 0xf0c468, r: [PI / 2, 0, 0] }); both((s) => y.add(tor(.09, .03, 12, 5), { m: 'brass', c: 0xf0c468, p: [s * .09, 0, -.12] })); feet(k, .2, 0xf49a34, .15, 'gloss');
    }, anim(v, e, t, dt) { trot(v, e, .1); const a = e.attackT || 0, p = v.parts; v.flop = lerp(v.flop || 0, e.anim === 'attack' || (e.anim === 'rest' && v.strike > .1) ? 1 : 0, Math.min(1, dt * 14)); v.lean.rotation.x = -a * .35 + v.flop * 1.35; v.lean.position.y = v.flop * .4; v.lean.position.z = -v.flop * .5; const w = a * 1.4 + v.flop * 1.5 + Math.abs(S(v.walk * 2.2)) * .3; p.wl.rotation.z = w; p.wr.rotation.z = -w; p.key.rotation.z = v.time * (2 + a * 12); } },

  snowman: { R: .7, H: 1.75, scrap: 'stuff', col: 0xffffff,
    make(k) {
      const b = k.part('body', [0, .5, 0]);
      b.add(sph(.6, 24, 18), { c: 0xffffff, c2: 0xb8cce4, s: [1, .9, 1], w: .05 }); for (let i = 0; i < 3; i++) b.add(sph(.065, 8, 6), { c: 0x241a26, p: [0, .34 - i * .22, .5 + i * .05] });
      const h = k.part('head', [0, 1.2, 0]); h.add(sph(.4, 20, 16), { c: 0xffffff, c2: 0xc8d8ea, w: .04 }); eyes(h, .14, .08, .35, .065); h.add(lathe([[0, .42], [.08, 0], [0, 0]], 9), { c: 0xf08a30, p: [0, -.04, .34], r: [PI / 2, 0, 0] }); h.add(tor(.34, .1, 22, 8), { c: 0x3c8a5c, p: [0, -.32, 0], r: [PI / 2, 0, 0] }); h.add(cyl(.27, .27, .34, 18), { c: 0x2c2838, p: [0, .48, -.04], r: [-.15, 0, 0] }); h.add(cyl(.44, .44, .06, 20), { c: 0x2c2838, p: [0, .32, -.02], r: [-.15, 0, 0] }); h.add(tor(.275, .035, 18, 6), { c: 0xd8424a, p: [0, .38, -.03], r: [PI / 2 - .15, 0, 0] });
      both((s) => { const a = k.part(s > 0 ? 'al' : 'ar', [s * .5, .75, 0]); a.add(taper([[0, 0, 0], [s * .34, .16, .1], [s * .62, .2, .2]], (t) => .045 - t * .025, 8, 6), { m: 'wood', c: 0x6a4630 }); a.add(taper([[s * .44, .17, .14], [s * .5, .36, .16]], (t) => .025, 4, 5), { m: 'wood', c: 0x6a4630 }); });
    }, anim(v, e) { body(v, e); const a = e.attackT || 0, w = v.walk * 1.8, k = Math.min(1, v.speed), p = v.parts; p.body.rotation.x = w; p.body.rotation.x = 0; p.body.rotation.z = S(w) * .1 * k; p.head.rotation.z = -S(w) * .16 * k; p.head.position.y = 1.2 + Math.abs(S(w)) * .06 * k + a * .12; p.al.rotation.z = a * 1.3; p.ar.rotation.z = -a * 1.3; } },
  snowball: { R: .36, H: .75, scrap: 'stuff', col: 0xffffff,
    make(k) { const b = k.part('body', [0, .34, 0]); b.add(sph(.36, 18, 14), { c: 0xffffff, c2: 0xb8cce4, w: .05 }); eyes(b, .13, .1, .31, .06, -.2); b.add(lathe([[0, .26], [.06, 0], [0, 0]], 8), { c: 0xf08a30, p: [0, 0, .32], r: [PI / 2, 0, 0] }); b.add(sph(.2, 12, 8, 0, TAU, 0, PI / 2), { c: 0xd8424a, p: [0, .26, 0] }); b.add(sph(.08, 8, 6), { c: 0xffffff, p: [0, .5, 0] }); },
    anim(v, e) { body(v, e); v.parts.body.position.y = .34 + Math.abs(S(v.walk * 2.6)) * .2 * Math.min(1, v.speed / 2); } },

  // ================================================================ the Letter Never Sent
  blot: { R: .55, H: 1.05, scrap: 'stuff', col: 0x2c3878,
    make(k) {
      const b = k.part('body', [0, .06, 0]);
      b.add(lathe([[0, .82], [.2, .76], [.38, .54], [.44, .28], [.6, .04], [0, 0]], 22), { m: 'gloss', c: 0x3440a0, c2: 0x1a2060 }); ring(7, (a, i) => b.add(sph(.13 + (i % 3) * .04, 10, 8), { m: 'gloss', c: 0x222c78, p: [C(a) * .52, .05, S(a) * .52], s: [1, .5, 1] }));
      both((s) => { b.add(sph(.13, 12, 9), { m: 'gloss', c: 0xfff8ea, p: [s * .16, .5, .32], s: [1, 1.15, .6] }); eye(b, s * .15, .49, .4, .06); }); b.add(tube([[-.12, .28, .44], [0, .24, .46], [.12, .28, .44]], .02, 6, 4), { m: 'paper', c: 0xfff8ea });
      b.add(taper([[0, .78, 0], [.05, 1.0, -.04], [.16, 1.08, -.1]], (t) => .1 * (1 - t) + .02, 8, 8), { m: 'gloss', c: 0x3440a0 });
    }, anim(v, e) { const a = e.attackT || 0, w = S(v.walk * 3) * Math.min(1, v.speed) * .12, q = 1 + w + a * .3 - v.strike * .4; v.lean.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); v.lean.rotation.x = -a * .3 + v.strike * .5; v.parts.body.rotation.z = S(v.time * 2.2 + v.seed * 6) * .06; } },

  envelope: { R: .58, H: .9, scrap: 'paper', col: 0xf2b0a0,
    make(k) {
      const b = k.part('body', [0, 0, 0], [-.12, 0, 0]);
      b.add(box(.9, .07, .62, .015), { m: 'paper', c: 0xf0a896 }); both((s) => { b.add(fold([[s * .45, .045, .31], [s * .45, .045, -.31], [0, .06, 0]], [[0, 1, 2]]), { m: 'paper', c: 0xe08c7c }); }); b.add(fold([[-.45, .05, .31], [.45, .05, .31], [0, .09, -.06]], [[0, 1, 2]]), { m: 'paper', c: 0xf8c8b8 }); b.add(cyl(.11, .12, .05, 14), { m: 'wax', c: 0xc02838, p: [0, .1, -.02] }); eyes(b, .16, .1, .17, .06, -1);
      b.add(box(.2, .012, .24, .004), { m: 'paper', c: 0x4a6ab0, p: [-.28, .06, -.15] }); wings(k, [[.36, 0, .28], [.75, .1, .4], [1.3, .02, .1], [1.0, .06, -.32], [.36, 0, -.26], [.75, .14, .04]], WING, 0xfdf2e0);
    }, anim(v, e) { flap(v, e, 9); } },

  seal: { R: .55, H: 1.55, scrap: 'wax', col: 0xc02838,
    make(k) {
      const b = k.part('body', [0, 0, 0]);
      b.add(cyl(.5, .54, .16, 22), { m: 'wax', c: 0xc83040, p: [0, .1, 0] }); ring(9, (a, i) => b.add(sph(.12, 10, 8), { m: 'wax', c: 0xb02434, p: [C(a) * .5, .08, S(a) * .5], s: [1, .6, 1] })); b.add(cyl(.36, .44, .24, 20), { m: 'brass', c: 0xe8b84c, p: [0, .3, 0] });
      b.add(lathe([[0, 1.42], [.2, 1.38], [.31, 1.18], [.27, .96], [.16, .8], [.2, .6], [.3, .44], [0, .42]], 20), { m: 'wood', c: 0x3a7466, c2: 0x20483e }); b.add(tor(.18, .045, 18, 6), { m: 'brass', c: 0xe8b84c, p: [0, .8, 0], r: [PI / 2, 0, 0] }); both((s) => { b.add(sph(.1, 12, 9), { m: 'gloss', c: 0xfff8ea, p: [s * .12, 1.16, .24], s: [1, 1.1, .6] }); eye(b, s * .115, 1.15, .31, .05); });
    }, anim(v, e) { leap(v, e); const a = e.attackT || 0; v.lean.rotation.x = -a * .2 + v.strike * .15; v.lean.position.y = Math.abs(S(v.walk * 2.2)) * .22 * Math.min(1, v.speed); v.lean.rotation.z = S(v.walk * 2.2) * .1 * Math.min(1, v.speed); } },

  opener: { R: .6, H: 1.0, scrap: 'metal', col: 0x3c7c8c,
    make(k) {
      const b = k.part('body', [0, .44, 0]);
      b.add(cap(.27, .5, 14), { m: 'cloth', c: 0x3c8494, c2: 0x24505e, p: [0, 0, -.22], r: [PI / 2, 0, 0] }); for (let i = 0; i < 4; i++) b.add(tor(.275, .028, 18, 5), { m: 'brass', c: 0xe8b84c, p: [0, 0, -.5 + i * .17] }); b.add(box(.86, .13, .13, .04), { m: 'brass', c: 0xe8b84c, p: [0, .02, .24] }); eyes(b, .14, .26, .1, .08, -.6);
      const l = k.part('blade', [0, .46, .28]); l.add(ext(shape([[-.13, 0], [.13, 0], [.12, .85], [0, 1.2], [-.12, .85]]), .04, .02), { m: 'steel', c: 0xf4f0ea, r: [PI / 2, 0, 0] });
      both((s) => { for (let i = 0; i < 2; i++) k.part(`${s > 0 ? 'l' : 'r'}${i}`, [s * .24, .4, .02 - i * .42]).add(taper([[0, 0, 0], [s * .28, .14, 0], [s * .42, -.38, 0]], (t) => .055 * (1 - t) + .02, 8, 6), { m: 'cloth', c: 0x24505e }); });
    }, anim(v, e) { body(v, e, .7); const a = e.attackT || 0, p = v.parts, w = v.walk * 3.4, k = Math.min(1, v.speed / 1.5); p.blade.rotation.x = -a * .12 + v.strike * .2; p.blade.position.z = .28 - a * .3 + v.strike * .45; p.blade.rotation.z = S(v.time * 40) * .1 * a; for (let i = 0; i < 2; i++) { p[`l${i}`].rotation.z = Math.max(0, S(w + i * PI)) * .5 * k; p[`r${i}`].rotation.z = -Math.max(0, S(w + i * PI + PI)) * .5 * k; } } },

  // ================================================================ the Pressed Garden
  ladybird: { R: .55, H: .85, scrap: 'paper', col: 0xd83a34,
    make(k) {
      const b = k.part('body', [0, .3, 0]); b.add(sph(.44, 16, 10), { c: 0x2a2030, s: [1, .6, 1.1] }); b.add(sph(.25, 14, 10), { c: 0x2a2030, p: [0, .06, .48] }); both((s) => { b.add(sph(.085, 10, 8), { m: 'gloss', c: 0xfff8ea, p: [s * .13, .17, .62] }); eye(b, s * .13, .18, .68, .05, -.3); b.add(tube([[s * .08, .24, .6], [s * .16, .42, .76], [s * .26, .46, .78]], .018, 6, 4), { m: 'thread', c: 0x2a2030 }); });
      both((s) => { const w = k.part(s > 0 ? 'wl' : 'wr', [0, .44, .3]); w.add(sph(.54, 16, 10, s > 0 ? PI / 2 : -PI / 2, PI, 0, PI / 2), { m: 'paper', c: 0xe04038, p: [0, -.12, -.36], s: [1, .84, 1.12] }); for (const [x, z] of [[.22, -.1], [.36, -.42], [.16, -.66]]) { const h = Math.sqrt(Math.max(.05, 1 - (x / .54) ** 2 - ((z + .36) / .6) ** 2)); w.add(cyl(.09, .09, .03, 12), { m: 'paper', c: 0x2a2030, p: [s * x, -.11 + h * .455, z], r: [(z + .36) * 1.3, 0, -s * x * 1.5] }); }
        for (let i = 0; i < 3; i++) k.part(`${s > 0 ? 'l' : 'r'}${i}`, [s * .36, .26, .2 - i * .26]).add(taper([[0, 0, 0], [s * .2, .06, 0], [s * .34, -.24, 0]], (t) => .05 * (1 - t) + .018, 6, 5), { c: 0x2a2030 }); });
    }, anim(v, e) { body(v, e, .6); const a = e.attackT || 0, p = v.parts, w = v.walk * 3.2, k = Math.min(1, v.speed / 1.5), o = Math.max(a, v.strike) * .7; p.wl.rotation.y = -o * .8; p.wr.rotation.y = o * .8; p.wl.rotation.z = o * .7; p.wr.rotation.z = -o * .7; for (let i = 0; i < 3; i++) { p[`l${i}`].rotation.z = Math.max(0, S(w + i * 2.1)) * .5 * k; p[`r${i}`].rotation.z = -Math.max(0, S(w + i * 2.1 + PI)) * .5 * k; } } },

  bee: { R: .52, H: .95, scrap: 'stuff', col: 0xf0b02c,
    make(k) {
      const b = k.part('body', [0, 0, 0]); b.add(sph(.36, 18, 14), { c: 0xf4b838, s: [1, .95, 1.4], w: .04 }); for (const z of [-.3, -.06, .18]) b.add(tor(.345 * Math.sqrt(1 - (z / .52) ** 2), .055, 22, 7), { c: 0x3a2430, p: [0, 0, z], s: [1, .95, 1.4] }); b.add(sph(.24, 14, 11), { c: 0x3a2430, p: [0, .05, .54] }); both((s) => { b.add(sph(.09, 10, 8), { m: 'gloss', c: 0xfff8ea, p: [s * .12, .14, .7] }); eye(b, s * .12, .15, .76, .05, -.3); b.add(tube([[s * .07, .24, .62], [s * .14, .42, .72], [s * .22, .44, .76]], .018, 6, 4), { m: 'thread', c: 0x3a2430 }); }); b.add(lathe([[0, .26], [.06, 0], [0, 0]], 8), { m: 'steel', c: 0xf0ece6, p: [0, 0, -.48], r: [-PI / 2, 0, 0] });
      wings(k, [[0, 0, .16], [.5, .06, .3], [1.0, 0, .1], [.85, .03, -.24], [0, 0, -.12], [.5, .1, .04]], WING, 0xfdfaf0, .26, 0);
    }, anim(v, e) { flap(v, e, 26, .45); v.parts.body.rotation.z = S(v.time * 5) * .08; } },

  daisy: { R: .58, H: 1.5, scrap: 'paper', col: 0xb05ac0,
    make(k) {
      const b = k.part('body', [0, .1, 0]); b.add(taper([[0, 0, 0], [.05, .5, -.06], [0, .95, 0]], () => .075, 8, 8), { c: 0x4c8a4c }); both((s) => { const f = k.part(s > 0 ? 'fl' : 'fr', [s * .1, .1, 0]); f.add(fold([[0, 0, .08], [s * .4, .06, .3], [s * .56, 0, .06], [0, 0, -.1], [s * .28, .1, .08]], [[0, 4, 1], [1, 4, 2], [2, 4, 3], [3, 4, 0]]), { m: 'paper', c: 0x5ca05a }); });
      const h = k.part('head', [0, 1.08, 0], [.5, 0, 0]); h.add(sph(.29, 18, 12), { c: 0xf4bc3c, s: [1, .6, 1], w: .04 }); both((s) => eye(h, s * .11, .16, .1, .06, -1.2)); h.add(tube([[-.09, .16, .19], [0, .175, .15], [.09, .16, .19]], .018, 6, 4), { m: 'thread', c: INK });
      for (let i = 0; i < 11; i++) { const a = i / 11 * TAU; h.part(`p${i}`, [S(a) * .22, 0, C(a) * .22], [0, a, 0]).add(ext(shape([[-.08, 0], [.08, 0], [.15, .34], [.06, .54], [-.06, .54], [-.15, .34]]), .025, .012), { m: 'paper', c: i & 1 ? 0xb860c8 : 0xd08adc, r: [PI / 2, 0, 0] }); }
    }, anim(v, e) { const a = e.attackT || 0, p = v.parts, w = v.walk * 2.2, k = Math.min(1, v.speed / 2), shut = a * 1.35 - v.strike * .5; for (let i = 0; i < 11; i++) p[`p${i}`].rotation.x = -.1 - shut; p.head.scale.setScalar(1 + a * .22 * (1 + S(v.time * 36) * .15) + v.strike * .4); p.head.position.y = 1.08 + Math.abs(S(w)) * .1 * k - a * .16; v.lean.rotation.z = S(w) * .16 * k; v.lean.rotation.x = 0; p.fl.rotation.x = S(w) * .5 * k; p.fr.rotation.x = -S(w) * .5 * k; } },

  beetle: { R: .68, H: 1.1, scrap: 'metal', col: 0x2c8c78,
    make(k) {
      const b = k.part('body', [0, .4, 0]); b.add(sph(.55, 20, 14), { m: 'gloss', c: 0x2f7ab0, c2: 0x1c4470, p: [0, .06, -.18], s: [1, .74, 1.2] }); b.add(tube([[0, .47, .3], [0, .49, -.2], [0, .26, -.78]], .02, 10, 5), { m: 'thread', c: 0x163450 }); for (let j = 0; j < 3; j++) both((s) => b.add(tube([[s * (.14 + j * .13), .43 - j * .07, .2], [s * (.16 + j * .15), .42 - j * .08, -.24], [s * (.1 + j * .08), .24, -.66]], .012, 8, 4), { m: 'thread', c: 0x163450 }));
      const h = k.part('head', [0, .46, .46]); h.add(ext(shape([[-.62, -.3], [-.7, .1], [-.42, .4], [0, .5], [.42, .4], [.7, .1], [.62, -.3], [0, -.42]]), .14, .06), { m: 'gloss', c: 0x3c94cc, c2: 0x24608e, r: [-.25, 0, 0] }); h.add(taper([[0, .1, .1], [0, .3, .5], [0, .78, .66]], (t) => .13 * (1 - t) + .03, 10, 8), { m: 'gloss', c: 0xf0dcae }); eyes(h, .26, .12, .16, .07); h.add(taper([[0, .4, -.05], [0, .7, .02], [0, .86, .16]], (t) => .08 * (1 - t) + .02, 8, 7), { m: 'gloss', c: 0xf0dcae });
      b.add(cyl(.02, .02, .5, 6), { m: 'steel', c: 0xf0ece6, p: [0, .7, -.25] }); b.add(sph(.08, 10, 8), { m: 'gloss', c: 0xe04848, p: [0, .96, -.25] });
      both((s) => { for (let i = 0; i < 3; i++) k.part(`${s > 0 ? 'l' : 'r'}${i}`, [s * .44, .34, .2 - i * .32]).add(taper([[0, 0, 0], [s * .28, .12, 0], [s * .44, -.32, 0]], (t) => .06 * (1 - t) + .02, 7, 6), { c: 0x163450 }); });
    }, anim(v, e) { body(v, e, .8); const p = v.parts, w = v.walk * 3, k = Math.min(1, v.speed / 1.5); p.head.rotation.x = (e.attackT || 0) * .4 - v.strike * .7; p.body.rotation.y = S(v.time * 40) * .08 * (e.hitFlash || 0); for (let i = 0; i < 3; i++) { p[`l${i}`].rotation.z = Math.max(0, S(w + i * 2.1)) * .5 * k; p[`r${i}`].rotation.z = -Math.max(0, S(w + i * 2.1 + PI)) * .5 * k; } } },

  // ================================================================ the Wardrobe Moon
  glove: { R: .5, H: 1.3, scrap: 'cloth', col: 0xe0a848,
    make(k) {
      const b = k.part('body', [0, .66, 0]); b.add(box(.68, .52, .34, .14, 4), { m: 'cloth', c: 0xe8b04c, c2: 0xb87c34 }); b.add(lathe([[.24, 0], [.32, .1], [.4, .34], [.3, .36], [.22, .1]], 18), { m: 'cloth', c: 0xf8ecd0, p: [0, .24, 0], s: [1.1, 1, .8] }); b.add(cyl(.33, .3, .04, 18), { c: 0x3a2430, p: [0, .5, 0], s: [1.1, 1, .8] }); b.button(.08, { p: [.2, .34, .24], r: [1.3, 0, 0], c: 0xb03848, seg: 12 }); eyes(b, .15, .06, .18, .075); for (let i = -1; i <= 1; i++) seam(b, [[i * .15, -.06, .19], [i * .15, -.2, .19]], 2);
      const L = [['fl', .22, 0xe8b04c], ['fr', -.22, 0xe8b04c]]; for (const [n, x, c] of L) { const f = k.part(n, [x, .44, 0]); f.add(taper([[0, .04, 0], [0, -.2, .08], [0, -.4, 0]], (t) => .115 - t * .02, 8, 10), { m: 'cloth', c }); f.add(sph(.105, 10, 8), { m: 'cloth', c: 0xc08838, p: [0, -.4, .03] }); }
      both((s) => k.part(s > 0 ? 'al' : 'ar', [s * .36, .62, 0]).add(taper([[0, 0, 0], [s * .2, -.02, .16], [s * .22, .02, .38]], (t) => .1 - t * .02, 8, 9), { m: 'cloth', c: 0xe8b04c }));
    }, anim(v, e) { body(v, e); const p = v.parts, w = v.walk * 2.2, k = Math.min(1, v.speed / 2), a = e.attackT || 0; p.body.position.y = .66 + Math.abs(C(w)) * .08 * k; p.fl.rotation.x = S(w) * .75 * k; p.fr.rotation.x = -S(w) * .75 * k; p.al.rotation.x = -a * 1.1 + v.strike * .6; p.ar.rotation.x = p.al.rotation.x; } },

  hanger: { R: .6, H: 1.1, scrap: 'cloth', col: 0xe86a7c,
    make(k) {
      const b = k.part('body', [0, .1, 0]); b.add(tube([[-.8, -.06, 0], [-.4, .14, 0], [0, .22, 0], [.4, .14, 0], [.8, -.06, 0]], .075, 20, 8), { m: 'wood', c: 0xd89a5c }); b.add(tube([[0, .2, 0], [0, .44, 0], [.14, .6, 0], [.02, .78, 0], [-.14, .66, 0]], .03, 16, 6), { m: 'steel', c: 0xf0ece6 }); eyes(b, .16, .2, .1, .07, -.5);
      wings(k, [[0, .06, .1], [.4, .04, .16], [.92, -.06, .12], [.98, -.14, -.6], [.06, 0, -.75], [.5, .06, -.25]], WING, 0xe86a7c, .1, 0); both((s) => k.children.at(s > 0 ? -2 : -1).add(fold([[s * .9, -.055, .1], [s * 1.02, -.09, .06], [s * 1.08, -.17, -.62], [s * .96, -.135, -.58]], [[0, 1, 2], [0, 2, 3]]), { m: 'paper', c: 0xfae0c8 }));
    }, anim(v, e) { flap(v, e, 6, .42); v.parts.body.rotation.z = S(v.time * 2.4 + v.seed * 5) * .14; } },

  boot: { R: .58, H: 1.45, scrap: 'cloth', col: 0xc06838,
    make(k) {
      const b = k.part('body', [0, 0, 0]); b.add(box(.62, .12, 1.12, .05), { m: 'wood', c: 0x3a2420, p: [0, .07, .16] }); b.add(box(.5, .14, .34, .03), { m: 'wood', c: 0x3a2420, p: [0, .1, -.24] }); b.add(sph(.32, 18, 12), { m: 'cloth', c: 0xcc7440, p: [0, .3, .42], s: [.95, .82, 1.15] }); b.add(cyl(.32, .3, .95, 18), { m: 'cloth', c: 0xcc7440, c2: 0x8a4628, p: [0, .72, -.16] }); b.add(tor(.32, .075, 20, 7), { m: 'cloth', c: 0xf4e0b8, p: [0, 1.2, -.16], r: [PI / 2, 0, 0] }); b.add(cyl(.28, .28, .05, 16), { c: 0x241620, p: [0, 1.19, -.16] });
      for (let i = 0; i < 4; i++) both((s) => b.add(tube([[-s * .15, .44 + i * .16, .2 - i * .045], [0, .5 + i * .16, .2 - i * .04], [s * .15, .56 + i * .16, .16 - i * .02]], .022, 6, 5), { m: 'thread', c: 0xf4e8cc })); both((s) => { b.add(sph(.1, 12, 9), { m: 'gloss', c: 0xfff8ea, p: [s * .15, .5, .56] }); eye(b, s * .15, .52, .64, .055, -.4); }); b.add(tube([[0, .8, .16], [.24, .74, .3], [.32, .5, .34]], .02, 8, 5), { m: 'thread', c: 0xf4e8cc });
    }, anim(v, e) { const up = leap(v, e), a = e.attackT || 0, w = v.walk * 2.2; v.lean.rotation.x = -a * .3 - up * .35 + v.strike * .2; v.lean.position.y = Math.abs(S(w)) * .24 * Math.min(1, v.speed); v.lean.rotation.z = S(w) * .06; } },

  coat: { R: 1, H: 2.3, scrap: 'cloth', col: 0x8a4a3c, // it still has somebody's shoulders
    make(k) {
      const b = k.part('body', [0, .3, 0]); b.add(lathe([[.2, 1.62], [.46, 1.54], [.62, 1.3], [.56, .9], [.66, .4], [.86, -.18], [.74, -.16], [.4, .2], [0, .3]], 26), { m: 'cloth', c: 0xa85444, c2: 0x5e2a2c, s: [1.12, 1, .84], w: .05 });
      both((s) => { b.add(ext(shape([[0, 0], [s * .42, .14], [s * .36, -.22], [s * .12, -.6]]), .07, .03), { m: 'cloth', c: 0x6a3434, p: [0, 1.5, .44], r: [-.35, 0, 0] }); b.add(sph(.1, 12, 9), { m: 'glow', c: 0xffe6a0, p: [s * .13, 1.85, .17], s: [1.1, .9, .7], ao: 0 }); const a = k.part(s > 0 ? 'al' : 'ar', [s * .68, 1.66, .05]); a.add(taper([[0, 0, 0], [s * .28, -.3, .16], [s * .3, -.72, .44]], (t) => .24 - t * .03, 10, 12), { m: 'cloth', c: 0x98483c }); a.add(tor(.2, .06, 16, 6), { m: 'cloth', c: 0xf0c878, p: [s * .3, -.7, .42], r: [.95, 0, 0] }); });
      b.add(tor(.3, .1, 22, 8), { m: 'cloth', c: 0xd8b078, p: [0, 1.62, 0], r: [PI / 2 - .2, 0, 0] }); b.add(sph(.27, 16, 12), { c: 0x140c18, p: [0, 1.68, -.02] }); for (let i = 0; i < 3; i++) b.button(.1, { p: [.06, 1.1 - i * .34, .53 + i * .07], r: [1.4, 0, 0], c: 0xf0c878, seg: 14 }); b.add(box(.15, .26, .03, .01), { m: 'paper', c: 0xf4e8cc, p: [-.36, .74, .5], r: [-.1, -.3, .15] });
    }, anim(v, e) { leap(v, e); const a = e.attackT || 0, p = v.parts, w = v.walk * 1.7; p.al.rotation.x = p.ar.rotation.x = -a * 2.4 + v.strike * .5 + S(w) * .1; p.al.rotation.z = a * .5; p.ar.rotation.z = -a * .5; p.body.rotation.z = S(w) * .06; p.body.position.y = .3 + S(v.time * 1.8 + v.seed * 5) * .06; } },
};
