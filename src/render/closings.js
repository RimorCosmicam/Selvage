// How the great eye is closed at the end of the night. The Cloth Doll sews it (world.js); everybody else has a way of their own.
// Eye space: the ball has radius 13, +z looks at the lens. The upper lid turns about x and its edge comes to rest at angle CLOSE.
import * as THREE from 'three';
import { Part, box, sph, cyl, cap, tor, lathe, tube, ext, shape, fold, makeMaterial } from './build.js';
import { clamp, lerp, smooth } from './shared.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos;
export const CLOSE = .24;
const EDGE = PI / 2 - CLOSE; // the closed line, as an angle up from straight below
const line = (a, r = 14.6) => [S(a) * r, -S(CLOSE) * r * C(a), C(a) * r * C(CLOSE)];
const pop = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * (1 + .5 * S(k * PI)));
/** A strip of a sphere that runs from cheek to cheek: a0..a1 up from straight below, t0..t1 across, ra..rb its radius at either edge. */
function strip(a0, a1, ra, rb, t0 = .1, t1 = PI - .1, n = 40, m = 5) {
  const p = [], uv = [], ix = [];
  for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const a = lerp(a0, a1, i / m), t = lerp(t0, t1, j / n), r = lerp(ra, rb, i / m); p.push(-C(t) * r, -C(a) * S(t) * r, S(a) * S(t) * r); uv.push(j / n * (t1 - t0) * 6, i / m * (a1 - a0) * 6); if (i && j) { const k = i * (n + 1) + j; ix.push(k, k - 1, k - n - 2, k, k - n - 2, k - n - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const c = Math.floor(p.length / 6) * 3, N = g.attributes.normal; if (N.array[c] * p[c] + N.array[c + 1] * p[c + 1] + N.array[c + 2] * p[c + 2] < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 2]] = [ix[i + 2], ix[i]]; g.setIndex(ix); g.computeVertexNormals(); }
  return g;
}

const WAYS = {
  // the paper crane: the night comes down in pleats, and one small crane sits on it
  fold: { lid: [.8, 3.6], make(root) {
    const N = 8, w = 2.25 / N; for (let i = 0; i < N; i++) { const a = EDGE + (N - 1 - i) * w, q = root.part(`p${i}`); q.add(strip(a - .02, a + w + .03, 15.1, 14.35), { m: 'paper', c: i & 1 ? 0x5c78a8 : 0xf4ead2, ao: 0 }); for (let j = 1; j < 9; j++) { const t = .35 + j * .27, g = a + w * .5; q.add(ext(shape(Array.from({ length: 8 }, (_, k) => { const b = k * PI / 4, r = k & 1 ? .16 : .5; return [S(b) * r, C(b) * r]; })), .02, .01), { m: 'paper', c: i & 1 ? 0xf4d890 : 0x8ea6cc, p: [-C(t) * 14.86, -C(g) * S(t) * 14.86, S(g) * S(t) * 14.86], q: new THREE.Quaternion().setFromUnitVectors(_z, new THREE.Vector3(-C(t), -C(g) * S(t), S(g) * S(t))), ao: 0 }); } }
    const c = root.part('crane'); c.add(fold([[0, .5, 1.1], [.5, .3, 0], [-.5, .3, 0], [0, 1.1, 0], [0, -.2, 0], [0, 1.9, 2.0], [0, 1.6, 2.7], [0, 1.9, -2.2]], [[0, 3, 1], [0, 2, 3], [0, 1, 4], [0, 4, 2], [3, 0, 5], [5, 0, 6], [3, 7, 1], [3, 2, 7], [1, 7, 4], [2, 4, 7]]), { m: 'paper', c: 0xffffff }); for (const s of [1, -1]) c.part(s > 0 ? 'cl' : 'cr', [s * .2, .8, 0]).add(fold([[0, 0, .7], [s * 3.2, .9, -.2], [0, 0, -.8], [s * 1.2, .7, 0]], [[0, 3, 1], [1, 3, 2], [2, 3, 0]]), { m: 'paper', c: 0xe4ecf8 });
  }, tick(g, P, t, time) {
    for (let i = 0; i < 8; i++) { const k = smooth(.6 + i * .06, 1.6 + i * .33, t); P[`p${i}`].visible = t > .5; P[`p${i}`].rotation.x = -(1 - k) * (i + 1) * .28 - (1 - smooth(.5, 1.1, t)) * .5; }
    const q = smooth(3.4, 5.6, t); P.crane.visible = q > 0; P.crane.scale.setScalar(1.7); P.crane.position.set(lerp(-26, 3.4, q), lerp(14, -2.9, q) + S(q * PI) * 3, lerp(18, 16.2, q)); P.crane.rotation.set(.5 * (1 - q), lerp(1.4, -1.15, q), 0); const f = (1 - q) * S(time * 9) * .7 + q * .75; P.cl.rotation.z = f; P.cr.rotation.z = -f;
  } },

  // the tin soldier: it winds down, click by click, and the guard is posted
  guard: { lid: [.8, 3.9], steps: 9, make(root) {
    const k = root.part('key', [15.5, 3, 4], [0, -.25, 0]); k.add(cyl(.7, .7, 5, 18), { m: 'brass', c: 0xe8b84c, r: [0, 0, PI / 2] }); k.add(cyl(1.1, 1.3, .8, 18), { m: 'brass', c: 0xc89a48, p: [-1.8, 0, 0], r: [0, 0, PI / 2] }); for (const s of [1, -1]) k.add(tor(1.7, .5, 28, 10), { m: 'brass', c: 0xf0c868, p: [3.2, s * 1.9, 0] });
    for (let i = 0; i < 7; i++) { const a = lerp(-.95, .95, i / 6), [x, y, z] = line(a, 14.9), b = root.part(`s${i}`, [x, y + .5, z], [0, a, 0]);
      for (const s of [1, -1]) { b.add(cyl(.27, .32, 1.1, 10), { m: 'gloss', c: 0x2c3c68, p: [s * .3, .55, 0] }); b.add(cap(.17, .8, 8), { m: 'gloss', c: 0xc83440, p: [s * .72, 1.75, s < 0 ? .2 : 0], r: [s < 0 ? -.5 : 0, 0, 0] }); }
      b.add(cyl(.55, .5, 1.3, 14), { m: 'gloss', c: 0xc83440, p: [0, 1.7, 0] }); b.add(box(.16, 1.3, .1, .02), { m: 'gloss', c: 0xfff4e0, p: [0, 1.7, .52], r: [0, 0, .6] }); b.add(box(.16, 1.3, .1, .02), { m: 'gloss', c: 0xfff4e0, p: [0, 1.7, .53], r: [0, 0, -.6] }); b.add(sph(.45, 16, 12), { m: 'gloss', c: 0xf4d4b4, p: [0, 2.75, 0] }); for (const s of [1, -1]) b.add(sph(.06, 8, 6), { m: 'felt', c: 0x241a26, p: [s * .16, 2.78, .42] });
      b.add(cyl(.48, .44, 1.1, 14), { m: 'gloss', c: 0x241e30, p: [0, 3.5, 0] }); b.add(sph(.16, 10, 8), { m: 'brass', c: 0xf0c868, p: [0, 3.45, .46] }); b.add(cyl(.05, .05, 3.6, 6), { m: 'wood', c: 0x7a4c34, p: [-.78, 2.3, .55] }); b.add(lathe([[0, .9], [.09, 0], [0, 0]], 6), { m: 'steel', c: 0xf4f0ea, p: [-.78, 4.1, .55] }); }
  }, tick(g, P, t) {
    const k = clamp((t - .8) / 3.1, 0, 1) * 9, n = Math.floor(k), f = smooth(.55, 1, k - n); P.key.visible = true; P.key.scale.setScalar(pop(smooth(.1, .8, t))); P.key.rotation.x = (n + f) * .7;
    for (let i = 0; i < 7; i++) { const at = 3.7 + Math.abs(i - 3) * .32, q = clamp((t - at) / .4, 0, 1), s = P[`s${i}`]; s.visible = q > 0; s.scale.setScalar(Math.max(.001, pop(q))); }
  } },

  // the night light: turned down, little by little, until only the stars are left on
  beam: { lid: [1, 4.8], make(root) {
    const l = root.part('lamp'); l.add(cyl(.09, .09, 40, 6), { m: 'thread', c: 0xd8b070, p: [0, 23, 0], ao: 0 }); l.add(lathe([[0, 3.2], [.6, 3], [.9, 2.4], [3.4, .3], [3.6, 0], [3.2, .1], [.7, 2.1], [0, 2.3]], 30), { m: 'paper', c: 0xf0c890, c2: 0xd88a5c }); l.add(tor(3.5, .16, 36, 7), { m: 'brass', c: 0xf0c868, p: [0, .1, 0], r: [PI / 2, 0, 0] });
    root.part('bulb').add(sph(1.5, 24, 18), { m: 'glow', c: 0xffe2a0, ao: 0 });
    for (let i = 0; i < 15; i++) { const sd = i & 1 ? 1 : -1, k = .45 + (i * 7 % 5) * .13; root.part(`s${i}`, [sd * (16.5 + (i * 5 % 8) * 1.05), 9.5 - (i >> 1) * 2.1 + S(i * 2.4) * .7, 6]).add(ext(shape(Array.from({ length: 10 }, (_, j) => { const b = j * PI / 5, q = j & 1 ? k * .45 : k; return [S(b) * q, C(b) * q]; })), .12, .05), { m: 'glow', c: i % 3 ? 0xffe6a8 : 0xfff6dc, ao: 0 }); }
  }, tick(g, P, t, time) {
    const down = smooth(.2, 1.6, t), dim = 1 - smooth(1.4, 5, t), y = lerp(34, 4.2, down) + smooth(5, 7.6, t) * 26, sw = S(time * 1.1) * .05; P.lamp.position.set(0, y, 17.5); P.lamp.rotation.z = sw; P.bulb.position.set(0, y + .4, 17.5); const f = .35 + .65 * dim + S(time * 17) * .02 * dim; P.bulb.scale.setScalar(f);
    for (let i = 0; i < 15; i++) { const q = clamp((t - 3.4 - (i * 7 % 15) * .16) / .5, 0, 1), s = P[`s${i}`]; s.visible = q > 0; s.scale.setScalar(Math.max(.001, pop(q) * (1 + S(time * 2.4 + i * 1.9) * .14))); s.rotation.z = S(time * .7 + i) * .2; }
  } },

  // the snow globe: snowed over, until only a small house with a light on is left
  tilt: { lid: [1.2, 5], make(root) {
    root.part('snow').add(strip(EDGE - .16, EDGE + 1.05, 15.3, 14.3), { m: 'felt', c: 0xf6fbff, c2: 0xc0d8f0, ao: 0 });
    for (let i = 0; i < 9; i++) { const a = lerp(-1.15, 1.15, i / 8), [x, y, z] = line(a, 14.5); root.part(`h${i}`, [x, y, z], [0, a, 0]).add(sph(2.3 + S(i * 2.7) * .5, 20, 12), { m: 'felt', c: 0xffffff, c2: 0xb8d2ee, s: [1.25, .62, .55] }); }
    const h = root.part('house'); h.add(box(2.6, 2, 2, .1), { m: 'paper', c: 0xe08a5c, p: [0, 1, 0] }); for (const s of [1, -1]) h.add(box(2.1, .3, 2.7, .1), { m: 'felt', c: 0xffffff, p: [s * .75, 2.55, 0], r: [0, 0, -s * .75] }); h.add(box(.5, 1.4, .5, .05), { m: 'wood', c: 0x8a4a40, p: [.75, 3.1, -.3] }); h.add(box(.62, .7, .1, .03), { m: 'glow', c: 0xffd070, p: [-.5, 1.15, 1.02], ao: 0 }); h.add(box(.6, 1.1, .1, .03), { m: 'wood', c: 0x6a3a34, p: [.55, .6, 1.02] });
    for (let i = 0; i < 4; i++) { const p = root.part(`t${i}`); for (const [y, r] of [[.6, 1], [1.4, .78], [2.1, .52]]) p.add(cyl(.03, r, 1.1, 12), { m: 'felt', c: 0x5a9a78, c2: 0x35684e, p: [0, y, 0] }); p.add(sph(.3, 10, 8), { m: 'felt', c: 0xffffff, p: [0, 2.6, 0], s: [1, .7, 1] }); }
  }, extra(g) {
    const N = 220, geo = new THREE.SphereGeometry(1, 7, 5), mat = new THREE.MeshBasicMaterial({ color: 0xffffff }), m = new THREE.InstancedMesh(geo, mat, N); m.frustumCulled = false; m.count = 0; g.add(m); return { m, geo, mat, N };
  }, tick(g, P, t, time, X, lid) {
    const cover = smooth(1.4, 5.4, t); P.snow.visible = cover > .01; P.snow.rotation.x = -(1 - S(lid) / S(1)) * .9 - (1 - cover) * .7; P.snow.scale.setScalar(.97 + cover * .03);
    for (let i = 0; i < 9; i++) { const q = smooth(3.8 + Math.abs(i - 4) * .18, 6 + Math.abs(i - 4) * .1, t), p = P[`h${i}`]; p.visible = q > .01; p.scale.setScalar(Math.max(.001, q)); }
    const k = clamp((t - 6) / .5, 0, 1); P.house.visible = k > 0; P.house.scale.setScalar(Math.max(.001, pop(k)) * 1.05); P.house.position.set(1.4, -2.5, 15.4); P.house.rotation.set(.12, -.2, 0);
    for (let i = 0; i < 4; i++) { const q = clamp((t - 6.3 - i * .16) / .4, 0, 1), p = P[`t${i}`]; p.visible = q > 0; p.scale.setScalar(Math.max(.001, pop(q)) * (.8 + i % 2 * .3)); p.position.set([-2.1, 4.4, -4.6, 6.6][i], [-2.5, -2.4, -2.3, -2][i], [15.4, 14.8, 14.6, 13.8][i]); }
    const some = Math.floor(X.N * smooth(.1, 2.6, t)); for (let i = 0; i < some; i++) { const a = i * 2.39996, r = 4 + (i * 37 % 100) * .2, fall = ((i * .618) % 1 + time * (.045 + (i % 7) * .006)) % 1, s = .09 + (i % 5) * .035; X.m.setMatrixAt(i, _m.compose(_p.set(C(a) * r + S(time * .8 + i) * .7, 17 - fall * 34, 15 + S(a) * 6 + 2), _q.identity(), _s.set(s, s, s))); }
    X.m.count = some; X.m.instanceMatrix.needsUpdate = true;
  } },

  // the marionette: let down on strings, like a curtain, and each one tied off in a bow
  swing: { lid: [1, 4.4], make(root) {
    const b = root.part('bar'); b.add(box(25, .7, 1.1, .2), { m: 'wood', c: 0xa8683c }); b.add(box(1.1, .7, 9, .2), { m: 'wood', c: 0x8a5030, p: [0, .5, 0] }); for (const s of [1, -1]) b.add(sph(.8, 14, 10), { m: 'gloss', c: 0xc83c48, p: [s * 12.6, 0, 0] });
    for (let i = 0; i < 7; i++) { root.part(`t${i}`).add(cyl(.09, .09, 1, 6), { m: 'thread', c: 0xf8e4b0, p: [0, .5, 0], ao: 0 }); const w = root.part(`w${i}`); for (const s of [1, -1]) { w.add(tor(.62, .17, 18, 7), { m: 'cloth', c: 0xd84a58, p: [s * .66, .1, 0], r: [0, 0, s * .4], s: [1, .68, 1] }); w.add(tube([[0, 0, 0], [s * .4, -.7, .1], [s * .75, -1.3, .05]], .15, 8, 6), { m: 'cloth', c: 0xc03c4c }); } w.add(sph(.3, 10, 8), { m: 'cloth', c: 0xf08a90 }); }
  }, tick(g, P, t, time, X, lid) {
    const come = smooth(.1, 1, t), off = smooth(6.4, 8.6, t), by = lerp(32, 9 - S(lid) * 10, come) + off * 26, tilt = S(time * 1.6) * .05 * (1 - smooth(4.2, 5, t)); P.bar.position.set(0, by, 16.5); P.bar.rotation.set(0, 0, tilt);
    for (let i = 0; i < 7; i++) { const a = lerp(-.95, .95, i / 6), x = S(a) * 14.3, y = -S(lid) * C(a) * 14.3, z = C(a) * C(lid) * 14.3 + .3, tx = lerp(-11.5, 11.5, i / 6), s = P[`t${i}`]; _p.set(tx - x, by + S(tilt) * tx - y, 16.5 - z); const l = _p.length(); s.position.set(x, y, z); s.scale.set(1, l * (1 - off), 1); s.visible = come > .95 && off < .98 || come > 0 && off === 0; s.quaternion.setFromUnitVectors(_y, _p.normalize()); if (off > 0) s.position.addScaledVector(_p, l * off);
      const q = clamp((t - 4.5 - i * .2) / .35, 0, 1), w = P[`w${i}`]; w.visible = q > 0; w.position.set(x, y + .2, z + .5); w.rotation.y = a; w.scale.setScalar(Math.max(.001, pop(q))); }
  } },

  // the bear: a patchwork blanket, pulled right up
  roll: { lid: [1.6, 4], make(root) {
    const q = root.part('quilt'), cols = [0xc85a54, 0xf0dcb0, 0x5c8c9c, 0xe0a850, 0x7c9c6c, 0xd89aa0, 0x6c6a9c], R = 6, K = 9, h = (EDGE - .1) / R, w = (PI - .3) / K;
    for (let i = 0; i < R; i++) for (let j = 0; j < K; j++) { const a = -.02 + i * h, t = .15 + j * w; q.add(strip(a, a + h, 14.75, 14.75, t, t + w, 8, 4), { m: 'cloth', c: cols[(i * 3 + j * 2 + (j * i) % 3) % 7], ao: 0 }); if (i > 1) { const at = (x, y) => [-C(t + y) * 14.85, -C(a + x) * S(t + y) * 14.85, S(a + x) * S(t + y) * 14.85]; q.stitch([at(0, 0), at(0, w / 2), at(0, w)], 5, { len: .5, w: .07, c: 0xfff4dc }); q.stitch([at(0, 0), at(h / 2, 0), at(h, 0)], 4, { len: .5, w: .07, c: 0xfff4dc }); } }
    const e = EDGE - .1, pts = Array.from({ length: 25 }, (_, i) => { const t = lerp(.12, PI - .12, i / 24); return [-C(t) * 14.9, -C(e) * S(t) * 14.9, S(e) * S(t) * 14.9]; }); q.add(tube(pts, .95, 60, 12), { c: 0xfaf0dc, w: .08 }); for (let i = 2; i < 23; i += 3) q.button(.55, { p: [pts[i][0] * 1.066, pts[i][1] * 1.02, pts[i][2] * 1.066], r: [PI / 2 - .1, 0, -Math.atan2(pts[i][0], pts[i][2])], c: 0xb84a54 });
  }, tick(g, P, t, time) { const k = smooth(.5, 3.7, t), tug = S(t * 7) * .05 * (1 - k) * smooth(.5, 1, t); P.quilt.visible = t > .3; P.quilt.rotation.x = (1 - k) * 1.5 - tug + (k >= 1 ? S(time * .9) * .012 : 0); const b = 1 + S(time * .9) * .006; P.quilt.scale.set(b, b, b); } },
};
const _z = new THREE.Vector3(0, 0, 1), _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _y = new THREE.Vector3(0, 1, 0);

/** Null for a kit that has none, which is the needle: that one is part of the eye itself. */
export function createClosing(kit) {
  const W = WAYS[kit]; if (!W) return null;
  const root = new Part(), parts = {}, mats = {}; W.make(root);
  root.bake();
  const g = root.spawn((k) => (mats[k] ||= makeMaterial(k)), parts, false), X = W.extra?.(g); g.visible = false;
  return {
    group: g,
    /** How far the lids have come together, 0..1. */
    lid(t) { const k = clamp((t - W.lid[0]) / (W.lid[1] - W.lid[0]), 0, 1); if (!W.steps) return smooth(0, 1, k); const n = Math.floor(k * W.steps); return Math.min(1, (n + smooth(.55, 1, k * W.steps - n)) / W.steps); },
    tick(t, time, lid) { g.visible = t >= 0; if (t >= 0) W.tick(g, parts, t, time, X, lid); },
    dispose() { g.removeFromParent(); g.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); for (const m of Object.values(mats)) m.dispose(); X?.mat.dispose(); },
  };
}
