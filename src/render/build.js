// A small modelling kit: parts are built from bevelled primitives with baked vertex colours and
// merged into one mesh per material, so a whole character costs only a handful of draw calls.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { patch, clamp } from './shared.js';
import { tile } from './textures.js';

// ---- materials ----
const DEF = {
  felt:   { tile: 'felt', roughness: 1, normal: 1.0, fuzz: .55 },
  cloth:  { tile: 'cloth', roughness: .96, normal: .8, fuzz: .32 },
  paper:  { tile: 'paper', roughness: .9, normal: .55, fuzz: .10, side: THREE.DoubleSide },
  wood:   { tile: 'wood', roughness: .55, normal: .5 },
  brass:  { tile: 'brass', roughness: .36, metalness: .68, normal: .35 },
  steel:  { tile: 'brass', roughness: .3, metalness: .5, normal: .2 },
  wax:    { roughness: .42, fuzz: .5 },
  gloss:  { roughness: .22 },
  mirror: { roughness: .07, metalness: .28 },
  thread: { tile: 'thread', roughness: .9, normal: .8, fuzz: .3 },
  eye:    { roughness: .18, eye: true },
  glow:   { basic: true, bright: true },
  glass:  { roughness: .06, glass: true, bright: true },
};
export const KINDS = Object.keys(DEF);
export function makeMaterial(kind, extra = {}) {
  const d = DEF[kind] || DEF.felt, t = d.tile && tile(d.tile), opts = { ...extra };
  if (d.fuzz) opts.fuzz = d.fuzz;
  if (d.eye) opts.eye = true;
  if (d.bright) opts.bright = true;
  if (d.basic) return patch(new THREE.MeshBasicMaterial({ vertexColors: true }), opts);
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: d.roughness, metalness: d.metalness || 0, side: d.side || THREE.FrontSide });
  if (d.glass) { m.transparent = true; m.opacity = .15; m.depthWrite = false; m.envMapIntensity = 1.5; }
  if (t) { m.map = t.map; m.normalMap = t.normalMap; m.normalScale.setScalar(d.normal); }
  return patch(m, opts);
}
const shared = new Map();
export function material(kind, extra) {
  const k = kind + (extra ? JSON.stringify(extra) : '');
  if (!shared.has(k)) shared.set(k, makeMaterial(kind, extra));
  return shared.get(k);
}

// ---- primitives (uv scaled so textures keep one density everywhere) ----
const D = .9; // texture repeats per unit
function uvs(g, u, v) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u * D, a.getY(i) * v * D); return g; }
const N = (v) => Math.max(1, Math.round(v));
export const box = (w, h, d, r = .06, s = 2) => {
  const g = new RoundedBoxGeometry(w, h, d, s, Math.min(r, w * .49, h * .49, d * .49)), p = g.attributes.position, n = g.attributes.normal, a = g.attributes.uv;
  for (let i = 0; i < p.count; i++) { const x = Math.abs(n.getX(i)), y = Math.abs(n.getY(i)), z = Math.abs(n.getZ(i)); if (y >= x && y >= z) a.setXY(i, p.getX(i) * D, p.getZ(i) * D); else if (x > z) a.setXY(i, p.getZ(i) * D, p.getY(i) * D); else a.setXY(i, p.getX(i) * D, p.getY(i) * D); }
  return g;
};
export const sph = (r, ws = 20, hs = 14, ...a) => uvs(new THREE.SphereGeometry(r, ws, hs, ...a), N(TAU * r), N(Math.PI * r));
export const cyl = (rt, rb, h, s = 20, open = false, hs = 1) => uvs(new THREE.CylinderGeometry(rt, rb, h, s, hs, open), N(TAU * Math.max(rt, rb)), h);
export const cap = (r, h, s = 10) => uvs(new THREE.CapsuleGeometry(r, h, 5, s), N(TAU * r), h + 2 * r);
export const tor = (R, r, s = 28, t = 8, arc = Math.PI * 2) => uvs(new THREE.TorusGeometry(R, r, t, s, arc), N(R * arc), N(TAU * r));
export const lathe = (pts, s = 32) => { let L = 0, R = 0, vol = 0; for (let i = 1; i < pts.length; i++) vol += (pts[i][0] + pts[i - 1][0]) * (pts[i][1] - pts[i - 1][1]); if (vol < 0) pts = [...pts].reverse(); // outward normals either way
  for (let i = 0; i < pts.length; i++) { R = Math.max(R, pts[i][0]); if (i) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); } return uvs(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(Math.max(p[0], 1e-4), p[1])), s), N(TAU * R), L); };
export const curve = (pts, closed = false) => new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), closed);
export const tube = (pts, r, n = 24, s = 7, closed = false) => { const c = pts.getPoint ? pts : curve(pts, closed); return uvs(new THREE.TubeGeometry(c, n, r, s, closed), N(c.getLength()), N(TAU * r)); };
/** Tube whose radius follows fn(t). */
export const taper = (pts, fn, n = 24, s = 9) => {
  const g = tube(pts, 1, n, s), c = pts.getPoint ? pts : curve(pts), p = g.attributes.position, nn = g.attributes.normal;
  for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), r = Math.max(.001, fn(i / n)); for (let j = 0; j <= s; j++) { const k = i * (s + 1) + j; p.setXYZ(k, o.x + nn.getX(k) * r, o.y + nn.getY(k) * r, o.z + nn.getZ(k) * r); } }
  return g;
};
export const shape = (pts) => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1]))); s.closePath(); return s; };
export const ext = (s, depth = .1, bevel = .03, curveSegments = 10) => { const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments }); g.translate(0, 0, -depth / 2); return uvs(g, 1, 1); };
/** Folded paper from explicit triangles: flat shaded. */
export const fold = (verts, tris) => {
  const p = [], u = [];
  for (const t of tris) for (const i of t) { const v = verts[i]; p.push(v[0], v[1], v[2]); u.push((v[0] + v[1] * .3) * D, (v[2] + v[1]) * D); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); return g;
};
const TAU = Math.PI * 2;

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color(), _d = new THREE.Color(), _up = new THREE.Vector3(0, 1, 0), _t = new THREE.Vector3();
const wob = (x, y, z) => Math.sin(x * 3.1 + y * 1.7) * .5 + Math.sin(y * 4.3 - z * 2.9) * .3 + Math.sin(z * 5.1 + x * 2.3) * .2;

export class Part {
  constructor(name = 'root', pos = [0, 0, 0], rot = [0, 0, 0]) { this.name = name; this.pos = pos; this.rot = rot; this.buckets = {}; this.children = []; }
  part(name, pos, rot) { const p = new Part(name, pos, rot); this.children.push(p); return p; }
  /** o: m material, c colour, c2 colour at the bottom, p position, r rotation, s scale, w wobble, flat, ao */
  add(g, o = {}) {
    const { m = 'felt', c = 0xffffff, c2 = null, p = [0, 0, 0], r = [0, 0, 0], s = 1, w = 0, flat = false, ao = .16, q = null } = o;
    if (flat && g.index) { g = g.toNonIndexed(); g.computeVertexNormals(); }
    if (q) _q.copy(q); else _q.setFromEuler(_e.set(r[0], r[1], r[2]));
    _s.set(...(Array.isArray(s) ? s : [s, s, s]));
    g.applyMatrix4(_m.compose(_p.set(...p), _q, _s));
    const neg = _s.x * _s.y * _s.z < 0;
    if (neg) { const ix = g.index; if (ix) for (let i = 0; i < ix.count; i += 3) { const a = ix.getX(i); ix.setX(i, ix.getX(i + 2)); ix.setX(i + 2, a); } }
    const P = g.attributes.position, n = g.attributes.normal, cnt = P.count, col = new Float32Array(cnt * 3);
    g.computeBoundingBox();
    const y0 = g.boundingBox.min.y, yh = Math.max(.001, g.boundingBox.max.y - y0);
    for (let i = 0; i < cnt; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      if (w) { const k = wob(x, y, z) * w; P.setXYZ(i, x + n.getX(i) * k, y + n.getY(i) * k, z + n.getZ(i) * k); }
      _c.set(c); if (c2 !== null) _c.lerp(_d.set(c2), 1 - clamp((y - y0) / yh, 0, 1));
      const k = 1 - ao * (.5 - .5 * n.getY(i)) + (w ? wob(x * 2, y * 2, z * 2) * .035 : 0);
      col[i * 3] = _c.r * k; col[i * 3 + 1] = _c.g * k; col[i * 3 + 2] = _c.b * k;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    if (!g.index) { const ix = new Uint32Array(cnt); for (let i = 0; i < cnt; i++) ix[i] = neg ? i - (i % 3) + 2 - (i % 3) : i; g.setIndex(new THREE.BufferAttribute(ix, 1)); }
    g.morphAttributes = {};
    (this.buckets[m] ||= []).push(g);
    return this;
  }
  /** Little running stitches along a curve. */
  stitch(pts, n, o = {}) {
    const { len = .09, w = .018, c = 0xf3e6cc, closed = false, m = 'thread', lift = 0, cross = 0 } = o;
    const k = pts.getPoint ? pts : curve(pts, closed);
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n; k.getPointAt(u, _p); k.getTangentAt(u, _t);
      const q = new THREE.Quaternion().setFromUnitVectors(_up, _t); if (cross) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), cross * (i & 1 ? 1 : -1)));
      this.add(new THREE.CapsuleGeometry(w, len, 2, 5), { m, c, p: [_p.x, _p.y + lift, _p.z], q, ao: 0 });
    }
    return this;
  }
  /** Stitches lying across a seam, like a mended tear. */
  mend(a, b, n, o = {}) {
    const { len = .16, w = .022, c = 0x3b2c3a, m = 'thread', side = [0, 1, 0] } = o, A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    this.add(tube([a, A.clone().lerp(B, .5).toArray(), b], w * .8, 6, 5), { m, c, ao: 0 });
    const q = new THREE.Quaternion().setFromUnitVectors(_up, new THREE.Vector3(...side).normalize());
    for (let i = 0; i < n; i++) { const p = A.clone().lerp(B, (i + .5) / n); this.add(new THREE.CapsuleGeometry(w, len, 2, 5), { m, c, p: p.toArray(), q, ao: 0 }); }
    return this;
  }
  /** Four-hole button facing +y before rotation. */
  button(R, o = {}) {
    const { c = 0xe9dcc0, m = 'gloss', p = [0, 0, 0], r = [0, 0, 0], thread = 0x3b2c3a, hole = 0x2b1f2a, seg = 26, tm = 'thread' } = o;
    const h = R * .26, e = new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), at = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(e).add(new THREE.Vector3(...p)).toArray();
    this.add(lathe([[0, h * .55], [R * .62, h * .55], [R * .74, h * .95], [R * .88, h * 1.05], [R, h * .7], [R, h * .2], [R * .9, 0], [0, 0]].reverse(), seg), { m, c, p, r });
    for (const [x, z] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) this.add(cyl(R * .115, R * .115, .01, 10), { m: 'felt', c: hole, p: at(x * R * .24, h * .57, z * R * .24), r, ao: 0 });
    if (thread !== null) for (const a of [Math.PI / 4, -Math.PI / 4]) this.add(new THREE.CapsuleGeometry(R * .07, R * .62, 2, 6), { m: tm, c: thread, p: at(0, h * .72, 0), q: e.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, a))), ao: 0 });
    return this;
  }
  bake() {
    this.meshes = Object.entries(this.buckets).map(([kind, gs]) => { const g = gs.length > 1 ? mergeGeometries(gs) : gs[0]; if (gs.length > 1) gs.forEach((x) => x.dispose()); return { kind, geo: g }; });
    this.buckets = null; this.children.forEach((c) => c.bake());
    return this;
  }
  /** Build an Object3D tree; mats maps kind -> material. */
  spawn(mats, parts = {}, shadow = true) {
    const g = new THREE.Group(); g.name = this.name; g.position.set(...this.pos); g.rotation.set(...this.rot);
    for (const { kind, geo } of this.meshes) { const me = new THREE.Mesh(geo, mats(kind)); me.castShadow = shadow && kind !== 'glow'; me.receiveShadow = kind !== 'glow'; g.add(me); }
    parts[this.name] = g;
    for (const c of this.children) g.add(c.spawn(mats, parts, shadow));
    return g;
  }
}
