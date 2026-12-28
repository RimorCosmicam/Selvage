// Views of living things: pooled enemy views with tint, flash, wind-up and spawn, and the needles.
import * as THREE from 'three';
import { Part, makeMaterial, box, sph, cyl, cap, tor, lathe, tube, taper, material } from './build.js';
import { MODELS } from './models.js';
import { HOSTILE, THREAD, clamp, lerp, damp, smooth, angDamp } from './shared.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos;
const hostile = new THREE.Color(HOSTILE);
const bp = new Map();
function blueprint(type) {
  const key = MODELS[type] ? type : 'button';
  if (!bp.has(key)) { const p = new Part(); MODELS[key].make(p); bp.set(key, p.bake()); }
  return bp.get(key);
}
let eliteBp = null;
function elitePart() { // black pins and a gilt band: unmistakable at a glance
  if (eliteBp) return eliteBp;
  const p = new Part('elite'); p.add(tor(.5, .055, 28, 7), { m: 'brass', c: 0xffcf78, r: [PI / 2, 0, 0] });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; p.add(taper([[C(a) * .5, 0, S(a) * .5], [C(a) * .66, .42, S(a) * .66]], (t) => .055 * (1 - t) + .012, 4, 6), { m: 'brass', c: 0xf0b858 }); if (i % 3 === 0) p.add(sph(.1, 10, 8), { m: 'gloss', c: 0x1c1024, p: [C(a) * .68, .48, S(a) * .68] }); }
  return (eliteBp = p.bake());
}

class EnemyView {
  constructor(type) {
    this.type = type; this.def = MODELS[type] || MODELS.button; this.group = new THREE.Group(); this.lean = new THREE.Group(); this.group.add(this.lean);
    this.mats = {}; this.parts = {};
    const mats = (k) => (this.mats[k] ||= makeMaterial(k));
    this.lean.add(blueprint(type).spawn(mats, this.parts));
    this.elite = elitePart().spawn((k) => (this.mats[`e${k}`] ||= makeMaterial(k)), {}); this.elite.visible = false; this.group.add(this.elite);
    this.list = Object.values(this.mats).filter((m) => m.emissive);
    this.reset();
  }
  reset() { this.walk = 0; this.speed = 0; this.strike = 0; this.prev = 0; this.limp = 0; this.time = 0; this.px = null; this.seed = Math.random(); this.frozen = false; this.facing = null; this.tint = 0; this.prick = 0; this.nx = 0; this.nz = 0; }
  update(e, state, dt, alpha) {
    const g = this.group, k = alpha / 60, frozen = ((state.rule?.id === 'beat' || state.rule?.id === 'skip') && state.rule.active) || e.stone > 0;
    this.frozen = frozen; if (!frozen) this.time += dt;
    const ex = frozen ? 0 : (e.vx || 0) * k, ez = frozen ? 0 : (e.vz || 0) * k;
    const x = e.x + ex, z = e.z + ez;
    const sp = frozen || state.phase !== 'playing' ? 0 : Math.hypot(e.vx || 0, e.vz || 0);
    this.speed = damp(this.speed, Math.min(sp, 14), 8, dt); this.walk += this.speed * dt * 1.6;
    const a = e.attackT || 0; if (this.prev > .55 && a < .1) this.strike = 1; this.prev = a; if (this.hitGround) { this.strike = 1; this.hitGround = false; } if (!frozen) this.strike = damp(this.strike, 0, 6.5, dt);
    const stag = e.stun > 0 || e.anim === 'tired' || (this.def.boss && state.boss?.stagger >= 1) ? 1 : 0; this.limp = damp(this.limp, stag * (e.stun > 0 ? 1 : .45), 7, dt);
    this.facing = this.facing === null ? e.facing || 0 : angDamp(this.facing, e.facing || 0, 16, dt);
    const s0 = clamp((e.radius || this.def.R) / this.def.R, .55, 1.7) * (this.def.V || 1.18), sp0 = clamp(e.spawnT || 0, 0, 1), inn = 1 - sp0, pop = sp0 > 0 ? smooth(0, .7, inn) * (1 + .22 * S(inn * PI)) : 1, hit = e.hitFlash || 0;
    // the needle going in: flattened at once, then a quick springy recovery
    const pk = this.prick * this.prick * C((1 - this.prick) * 9) * (this.def.boss ? .22 : 1); this.prick = Math.max(0, this.prick - dt * 4.6);
    g.position.set(x + this.nx * pk * .2 + (e.stitched ? S(this.time * 31 + this.seed * 9) * .018 : 0), (e.y || 0) + sp0 * sp0 * (this.def.boss ? 9 : 5), z + this.nz * pk * .2);
    g.rotation.set(0, this.facing + sp0 * sp0 * 4, stag && !this.def.boss ? S(this.time * 11) * .14 : 0);
    { const wide = s0 * pop * (1 + hit * .12 + pk * .17); g.scale.set(wide, s0 * pop * (1 - hit * .12 - pk * .24), wide); }
    this.def.anim(this, e, this.time + this.seed * 10, dt);
    if (this.limp > .01 && !this.def.boss) this.lean.rotation.x += this.limp * .3;
    if (e._flat > 0 || e.anim === 'flat') { g.scale.y *= .28; g.scale.x *= 1.25; g.scale.z *= 1.25; } // pressed like a flower
    const el = !!e.elite; this.elite.visible = el; if (el) { this.elite.position.y = this.def.H + .28 + S(this.time * 2.4) * .06; this.elite.rotation.y = this.time * .9; }
    // one shared language: red swells as a blow is coming, white on a hit, blue-grey when the tune catches
    const w = a * a * (.42 + .14 * S(this.time * 26) * a) * (this.def.boss ? .55 : 1), f = hit * (this.def.boss ? .2 : .55), ice = frozen ? 1 : 0; this.tint = damp(this.tint, ice, 14, dt); const c = this.tint;
    const er = hostile.r * w + f + c * .03 + (el ? .035 : 0), eg = hostile.g * w + f * .95 + c * .06 + (el ? .018 : 0), eb = hostile.b * w + f * .85 + c * .12;
    this.heat = damp(this.heat || 0, e.heat || 0, 14, dt); const ht = this.heat * this.heat * (this.def.boss ? .5 : 1), fl = ht * (.85 + .15 * S(this.time * 31)); // hotter and hotter in the beam
    if (e.stone > 0) { const q = .12 + hit * .3; for (const m of this.list) { m.emissive.setRGB(q, q * .97, q * 1.12); m.color.setRGB(.4, .4, .43); } return; } // seen, and turned to stone
    const tn = this.tone, gw = this.glow; // the last one is dark with your own colours, until it is let in
    for (const m of this.list) { m.emissive.setRGB(er + fl * .95 + (gw ? gw[0] : 0), eg + fl * .34 + (gw ? gw[1] : 0), eb + fl * .04 + (gw ? gw[2] : 0)); m.color.setRGB(lerp(1, .55, c) * (tn ? tn[0] : 1), lerp(1, .74, c) * (tn ? tn[1] : 1), lerp(1, 1.02, c) * (tn ? tn[2] : 1)); }
  }
}

export function createEnemies(scene) {
  // The Kaleidoscope draws everybody again on the other side of the glass. A copy casts no shadow, never turns red and is easy to see through.
  const false_ = (() => { const mats = {}, mat = (k) => (mats[k] ||= (() => { const m = makeMaterial(k); m.transparent = true; m.opacity = .46; return m; })()), free = {}; let used = [];
    return { off() { for (const g of used) { g.o.visible = false; (free[g.type] ||= []).push(g); } used = []; },
      put(v, x, z, turn, flip) { const g = free[v.type]?.pop() ?? (() => { const parts = {}, o = new THREE.Group(), lean = new THREE.Group(); lean.add(blueprint(v.type).spawn(mat, parts)); o.add(lean); o.traverse((q) => { q.castShadow = false; }); root.add(o); return { type: v.type, o, lean, parts }; })(); used.push(g);
        g.o.visible = v.group.visible; g.o.position.set(x, v.group.position.y, z); g.o.rotation.set(0, turn, 0); g.o.scale.copy(v.group.scale); g.o.scale.x *= flip; const cp = (a, b) => { b.position.copy(a.position); b.rotation.copy(a.rotation); b.scale.copy(a.scale); }; cp(v.lean, g.lean); for (const k in v.parts) if (g.parts[k]) cp(v.parts[k], g.parts[k]); } }; })();
  const copies = (state) => { false_.off(); if (state.dream !== 'kaleido' || !state.fighting) return; const a = state.layout.arenas[state.arena]; let n = 0;
    for (const e of state.enemies) { const v = views.get(e.uid); if (!v || e.spawnT > .4 || e.stun > 0) continue; const x = v.group.position.x - a.x, z = v.group.position.z - a.z, f = v.group.rotation.y;
      for (let k = 0; k < (e._def?.boss ? 1 : 2) && n < 26; k++, n++) { const g = (k ? -1 : 1) * TAU / 3; if (k || e._def?.boss) { const w = state.rule?.ang || 0, d = Math.atan2(x, z), q = 2 * w - d, l = Math.hypot(x, z); false_.put(v, a.x + S(q) * l, a.z + C(q) * l, 2 * w - f, -1); } else false_.put(v, a.x + x * C(g) + z * S(g), a.z - x * S(g) + z * C(g), f + g, 1); } } };
  const views = new Map(), pool = {}, root = new THREE.Group(); scene.add(root); let stamp = 0;
  const take = (type) => { const f = pool[type]; const v = f && f.length ? f.pop() : new EnemyView(type); v.reset(); v.group.visible = true; if (!v.group.parent) root.add(v.group); return v; };
  const drop = (v) => { v.group.visible = false; (pool[v.type] ||= []).push(v); };
  return {
    root, get: (uid) => views.get(uid),
    warm(types) { for (const t of types) { const v = new EnemyView(t); root.add(v.group); drop(v); } },
    clear() { false_.off(); for (const v of views.values()) drop(v); views.clear(); },
    update(state, dt, alpha) {
      stamp++;
      for (const e of state.enemies) { let v = views.get(e.uid); const type = e.type === 'self' && MODELS[`self_${state.dollId}`] ? `self_${state.dollId}` : e.type; if (v && v.type !== type) { drop(v); v = null; } if (!v) { v = take(type); views.set(e.uid, v); } v.stamp = stamp; v.update(e, state, dt, alpha); }
      for (const [id, v] of views) if (v.stamp !== stamp) { drop(v); views.delete(id); }
      copies(state);
    },
    /** A guardian's marked blow has landed: play the follow-through. */
    struck(uid) { const v = views.get(uid); if (v) v.hitGround = true; },
    /** A stitch has gone in, travelling along dx, dz. */
    prick(uid, dx, dz) { const v = views.get(uid); if (v) { v.prick = 1; v.nx = dx; v.nz = dz; } },
    /** World height at which thread should be sewn on. */
    knot(e) { const v = views.get(e.uid), d = v ? v.def : MODELS.button; return (e.y || 0) + d.H * (d.boss ? .34 : .55) * clamp((e.radius || d.R) / d.R, .55, 1.7) * (d.V || 1.18); },
    top(e) { const v = views.get(e.uid), d = v ? v.def : MODELS.button; return (e.y || 0) + d.H * clamp((e.radius || d.R) / d.R, .55, 1.7) * (d.V || 1.18); },
  };
}

// ---------------------------------------------------------------- needles
const NEEDLE_STYLE = [
  [/^hook/, 'bent'], [/^twin/, 'twin'], [/^bodkin/, 'heavy'], [/.*/, 'darner'],
];
const styleOf = (id) => NEEDLE_STYLE.find(([r]) => r.test(id || 'darner'))[1];
function needlePart(style, lane = .13) {
  const p = new Part(), st = 0xf2f0ec, one = (x, l, r, c, bend = 0) => { p.add(taper([[x, 0, -l * .5], [x + bend, 0, 0], [x, 0, l * .5]], (t) => (t < .12 ? r * 1.1 : r * (1 - Math.pow(t, 3)) + .004), 16, 9), { m: 'steel', c }); p.add(tor(r * 1.9, r * .8, 16, 7), { m: 'steel', c, p: [x, 0, -l * .5 - r * 2.2], r: [PI / 2, 0, 0], s: [.7, 1.7, 1] }); };
  if (style === 'heavy') { one(0, 1.95, .085, 0xf0c884); p.add(cyl(.12, .12, .16, 12), { m: 'wood', c: 0x7a4c3a, p: [0, 0, -.62], r: [PI / 2, 0, 0] }); } else if (style === 'bent') one(0, 1.5, .055, 0xcfe0f2, .34); else if (style === 'twin') { one(-lane, 1.1, .05, st); one(lane, 1.1, .05, 0xf4cfae); } else one(0, 1.55, .056, st);
  return p.bake();
}
export { styleOf };
export function createNeedle(scene) {
  const g = new THREE.Group(); scene.add(g); const styles = {}; const mats = {}; let cur = '';
  for (const s of ['darner', 'heavy', 'bent', 'twin']) { const o = needlePart(s, .65).spawn((k) => (mats[k] ||= makeMaterial(k)), {}); o.visible = false; styles[s] = o; g.add(o); }
  for (const m of Object.values(mats)) if (m.emissive) { m.emissive.set(0xffd9a0); m.emissiveIntensity = .22; }
  const eye = new THREE.Vector3();
  // a bright streak behind the point: white at the needle, thread-coloured where it fades
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, -.32, 0, -.45, .32, 0, -.45, 0, 0, -1], 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute([1.6, 1.5, 1.25, .9, 1.6, 1.5, 1.25, .9, 1.5, .95, .4, .5, 1.5, .95, .4, .5, 1.3, .6, .15, 0], 4)); sg.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  const sm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), streaks = [0, 1].map(() => { const m = new THREE.Mesh(sg, sm); m.renderOrder = 8; m.frustumCulled = false; m.castShadow = false; g.add(m); return m; }); let flown = 0, lx = 0, lz = 0;
  return {
    group: g, eye,
    event(e) { if (e.type === 'throw') flown = 0; },
    update(state, hand, dt) {
      const st = styleOf(state.needleId); if (st !== cur) { cur = st; for (const k in styles) styles[k].visible = k === st; }
      const n = state.needle; g.visible = !!n?.active; if (!g.visible) { eye.copy(hand); flown = 0; return; }
      const y = Math.max(.45, n.y || .9); g.position.set(n.x, y, n.z);
      const dx = n.returning ? hand.x - n.x : n.dx, dz = n.returning ? hand.z - n.z : n.dz; g.rotation.set(0, Math.atan2(dx, dz), 0);
      if (n.returning) { g.rotation.y += PI; } // it is drawn home by its thread, eye first
      const step = Math.hypot(n.x - lx, n.z - lz); lx = n.x; lz = n.z; if (step < 4) flown += step; const twin = cur === 'twin', len = Math.min(n.returning ? 1.3 : 2.9, .5 + flown), wide = cur === 'heavy' ? .46 : .3;
      streaks.forEach((m, i) => { m.visible = !i || twin; m.position.set(twin ? (i ? .65 : -.65) : 0, 0, n.returning ? -.5 : .3); m.rotation.y = n.returning ? PI : 0; m.scale.set(n.returning ? wide * .6 : wide, 1, len); });
      styles[cur].scale.z = n.returning ? 1 : 1 + .3 * Math.max(0, 1 - flown / 5);
      eye.set(0, 0, -.8).applyEuler(g.rotation).add(g.position);
    },
    styles, needlePart,
  };
}
