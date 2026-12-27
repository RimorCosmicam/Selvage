// The end of the long way home: the house, and its front door. It stands at the far edge of the last arena from the start. The door is also
// the last guardian, and is moved from here (see `frontdoor` in sim/bosses.js); then it opens, and the light goes on.
// It is used as the great eye is in the other story: prepare, reset, begin, update.
import * as THREE from 'three';
import { Part, makeMaterial, box, sph, cyl, tor, lathe, tube, taper, ext, shape } from './build.js';
import { PETS } from './pets.js';
import { clamp, damp, lerp, smooth } from './shared.js';

const PI = Math.PI, S = Math.sin, C = Math.cos, GROUND = 0, HOUSE = .75; // the house is built large, and stood up at three quarters
const PET = { fetch: 'dog', hunt: 'cat', burrow: 'rabbit', squawk: 'parrot', tail: 'iguana' };
const pop = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * (1 + .5 * S(k * PI)));

export function makeDoorstep() {
  const g = new THREE.Group(), mats = {}, mat = (k) => (mats[k] ||= makeMaterial(k)), put = (part, own) => { part.bake(); const parts = {}, o = part.spawn(own || mat, parts, false); g.add(o); return { o, parts }; };
  const h = new Part(), W = 0xe8b494, W2 = 0x8c6480, CR = 0xfaf0dc, RF = 0x54406c, G = GROUND;
  h.add(box(24, 19, 7, .2), { m: 'paper', c: W, c2: W2, p: [0, G + 9.5, -4] }); for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) { const x = (i * 7.3 + j * 4.1) % 22 - 11; if (Math.abs(x) > 3.6 || j > 6) h.add(box(1.5, .62, .12, .05, 1), { m: 'paper', c: [0xd89c84, 0xf0c4a4][i & 1], p: [x, G + 1.6 + j * 2, -.48] }); } // a few bricks, as many as anybody remembers
  h.add(ext(shape([[-13.6, 0], [13.6, 0], [0, 9.6]]), 8, .15), { m: 'cloth', c: RF, c2: 0x3c2c54, p: [0, G + 19, -4] }); h.add(ext(shape([[-10.6, .7], [10.6, .7], [0, 8.2]]), .3, .1), { m: 'paper', c: W, p: [0, G + 19, .2] }); for (const s of [1, -1]) h.add(box(16.9, .8, 1, .2), { m: 'wood', c: CR, p: [s * 6.8, G + 23.8, .4], r: [0, 0, -s * .615] }); h.add(box(2.4, 6, 2.4, .2), { m: 'paper', c: 0xb0645c, p: [7.5, G + 26, -4] }); h.add(cyl(.6, .7, 1.4, 14), { m: 'gloss', c: 0xd88c64, p: [7.5, G + 29.6, -4] });
  h.add(cyl(1.35, 1.35, .5, 26), { m: 'wood', c: CR, p: [0, G + 22, .4], r: [PI / 2, 0, 0] });
  const WIN = [[-7.6, 6.4, 4.4, 5], [7.6, 6.4, 4.4, 5], [-7.6, 14.6, 3.8, 4], [0, 14.9, 3.4, 3.8], [7.6, 14.6, 3.8, 4]];
  for (const [x, y, w, k] of WIN) { h.add(box(w + .9, k + .9, .4, .12), { m: 'wood', c: CR, p: [x, G + y, -.4] }); h.add(box(w + 1.6, .5, 1, .12), { m: 'wood', c: CR, p: [x, G + y - k / 2 - .6, 0] }); h.add(box(.24, k, .3, .05), { m: 'wood', c: CR, p: [x, G + y, .1] }); h.add(box(w, .24, .3, .05), { m: 'wood', c: CR, p: [x, G + y + .4, .1] }); }
  for (const x of [-7.6, 7.6]) { h.add(box(5, 1.1, 1.2, .15), { m: 'wood', c: 0x7c4c54, p: [x, G + 2.9, .5] }); for (let i = 0; i < 9; i++) { h.add(sph(.55, 10, 8), { c: 0x5c8c58, p: [x - 2.1 + i * .52, G + 3.7, .5 + (i & 1) * .3], w: .1 }); h.add(sph(.34, 9, 7), { c: [0xe8607c, 0xf8d0dc, 0xf4c050][i % 3], p: [x - 2.1 + i * .52, G + 4.2 + (i & 1) * .3, .9] }); } }
  h.add(box(6.6, 10.6, .7, .2), { m: 'wood', c: CR, p: [0, G + 6.7, -.3] }); h.add(ext(shape([[-4.4, 0], [4.4, 0], [0, 2.4]]), 2, .12), { m: 'cloth', c: RF, p: [0, G + 12.2, .6] }); for (const s of [1, -1]) h.add(tube([[s * 3.6, G + 10, 0], [s * 3.7, G + 11.4, .6], [s * 3.7, G + 12.1, 1.7]], .16, 8, 6), { m: 'wood', c: CR });
  for (const [y, z, w] of [[.45, 3.9, 9.6], [1.25, 2.7, 8.4], [2.05, 1.5, 7.2]]) h.add(box(w, .9, 3 - y * .3, .14), { m: 'gloss', c: 0xcabfca, c2: 0x8c84a4, p: [0, G + y - .1, z] }); h.add(box(3.6, .16, 1.5, .06), { m: 'thread', c: 0xb8584c, p: [0, G + 2.5, 1.7] });
  h.add(cyl(30, 30, 1, 60), { m: 'felt', c: 0x54784c, c2: 0x3c5c48, p: [0, G - .5, 6], w: .1 }); for (let i = 0; i < 8; i++) h.add(box(3.6 + S(i * 2) * .4, .3, 1.7, .14), { m: 'gloss', c: i & 1 ? 0xb0a8bc : 0xc8bec8, p: [S(i * 1.3) * .3, G + .08, 6.6 + i * 2.1], r: [0, S(i * 3) * .08, 0] });
  for (const s of [1, -1]) { for (let i = 0; i < 4; i++) h.add(sph(1.5, 14, 10), { c: i & 1 ? 0x4c7c58 : 0x3c6850, p: [s * (13.4 + S(i) * .3), G + 1 + (i % 3) * .3, 1 + i * 1.9], s: [1, 1.1, 1], w: .16 }); h.add(lathe([[0, 0], [.8, 0], [1.05, 1.3], [.9, 1.3], [0, 1.1]], 20), { m: 'gloss', c: 0xc8745c, p: [s * 5.3, G, 2.4] }); for (let i = 0; i < 7; i++) h.add(sph(.6, 10, 8), { c: 0x6c9c5c, p: [s * 5.3 + C(i * 2.4) * .5, G + 1.9 + (i % 3) * .4, 2.4 + S(i * 2.4) * .5], w: .1 }); }
  h.add(lathe([[0, 0], [1, 0], [1.2, .55], [1.05, .55], [.8, .2], [0, .2]], 26), { m: 'gloss', c: 0xf08a2c, p: [2.7, G + 1.7, 3] }); for (let i = 0; i < 12; i++) h.add(sph(.2, 8, 6), { m: 'wood', c: 0x9c6444, p: [2.7 + C(i * 2.4) * (.2 + i * .05), G + 2.18, 3 + S(i * 2.4) * (.2 + i * .05)] }); // the bowl is full
  put(h);
  const panes = WIN.map(([x, y, w, k]) => { const p = new Part(); p.add(box(w, k, .2, .04), { m: 'glow', c: 0xffd890, p: [x, G + y, -.2], ao: 0 }); const m = makeMaterial('glow'); put(p, () => m); return m; });
  const inside = (() => { const p = new Part(); p.add(box(5.2, 9.4, .2, .04), { m: 'glow', c: 0xffe2a4, c2: 0xffb45c, p: [0, G + 7.1, .0], ao: 0 }); const m = makeMaterial('glow'); put(p, () => m); return m; })();
  const doorM = {}, D = (() => { // the leaf hangs on its left side; the knocker, the flap and the bell move by themselves
    const p = new Part(), d = p.part('d', [-2.6, G + 7.1, .3]); d.add(box(5.2, 9.4, .4, .1), { m: 'wood', c: 0xc83c4c, p: [2.6, 0, 0] });
    for (const [x, y, w, k] of [[1.35, 2.5, 1.7, 3], [3.85, 2.5, 1.7, 3], [1.35, -2.7, 1.7, 2.9], [3.85, -2.7, 1.7, 2.9]]) { d.add(box(w + .24, k + .24, .1, .06), { m: 'wood', c: 0xa02c40, p: [x, y, .2] }); d.add(box(w, k, .18, .08), { m: 'wood', c: 0xe05c60, p: [x, y, .22] }); }
    d.add(sph(.28, 14, 10), { m: 'brass', c: 0xf4c868, p: [4.75, -.35, .46] }); d.add(cyl(.34, .34, .08, 18), { m: 'brass', c: 0xd8a04c, p: [4.75, -.35, .24], r: [PI / 2, 0, 0] });
    d.add(cyl(.24, .24, .14, 18), { m: 'brass', c: 0xd8a04c, p: [2.6, 4.02, .24], r: [PI / 2, 0, 0] }); d.add(box(2.3, .8, .1, .06), { m: 'brass', c: 0xd8a04c, p: [2.6, -.4, .22] }); d.add(box(1.8, .44, .06, .03), { m: 'gloss', c: 0x1c1424, p: [2.6, -.4, .27] });
    const f = d.part('flap', [2.6, -.12, .33]); f.add(box(1.96, .56, .08, .04), { m: 'brass', c: 0xf4c868, p: [0, -.28, 0] });
    d.add(sph(.3, 14, 10), { m: 'brass', c: 0xf4c868, p: [2.6, 2.2, .3], s: [1, 1, .7] }); const n = d.part('knock', [2.6, 2.2, .5]); n.add(tor(.56, .12, 26, 8), { m: 'brass', c: 0xf4c868, p: [0, -.52, 0] }); n.add(sph(.2, 12, 9), { m: 'brass', c: 0xffe2a0, p: [0, -1.06, 0] });
    p.part('bell', [3.35, G + 7.3, .3]).add(cyl(.2, .2, .16, 16), { m: 'glow', c: 0xffe6b0, p: [0, 0, .06], r: [PI / 2, 0, 0], ao: 0 });
    return put(p, (k) => (doorM[k] ||= makeMaterial(k))).parts; })(), door = D.d;
  const eyeM = makeMaterial('glow'), gapM = makeMaterial('glow'); { const p = new Part(); p.add(sph(.15, 12, 9), { m: 'glow', c: 0xffe2a4, p: [2.6, 4.02, .32], s: [1, 1, .4], ao: 0 }); p.bake(); door.add(p.spawn(() => eyeM, {}, false)); const q = new Part(); q.add(box(5, .16, .1, .02), { m: 'glow', c: 0xffd080, p: [0, G + 2.42, .56], ao: 0 }); for (const s of [1, -1]) q.add(box(.07, 9.2, .08, .02), { m: 'glow', c: 0xffd080, p: [s * 2.62, G + 7.1, .5], ao: 0 }); put(q, () => gapM); } // light, through the peephole and round the edges
  const lampM = makeMaterial('glow'), lamp = new THREE.Group(); g.add(lamp); { const p = new Part(); p.add(tube([[0, G + 14.8, .4], [0, G + 15, 1.6], [0, G + 14.4, 2]], .12, 8, 6), { m: 'steel', c: 0x34304c }); p.add(lathe([[0, 1.1], [.3, 1], [1.3, 0], [1.1, 0], [0, .7]], 22), { m: 'gloss', c: 0x34304c, p: [0, G + 13.4, 2] }); lamp.add(put(p).o); const b = new Part(); b.add(sph(.66, 18, 14), { m: 'glow', c: 0xffe6a8, p: [0, G + 13.3, 2], ao: 0 }); lamp.add(put(b, () => lampM).o); }
  const light = (w, l, frag) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float k; void main(){ float a; ${frag} gl_FragColor=vec4(vec3(1.,.66,.28)*a*k,1.); }` })); m.renderOrder = 6; g.add(m); return m; };
  const halo = light(15, 15, 'a=pow(max(0.,1.-length(v)),2.2)*.8;'); halo.position.set(0, G + 13.2, 3); const spill = light(20, 20, 'float y=.5-v.y*.5; float w=.27+y*.55; a=smoothstep(w,w-.2,abs(v.x))*pow(1.-y,1.2)*.62;'); spill.rotation.x = -PI / 2; spill.position.set(0, G + .36, 14.6); const pool = light(24, 18, 'a=pow(max(0.,1.-length(v)),1.5)*.4;'); pool.rotation.x = -PI / 2; pool.position.set(0, G + .3, 7);

  let pet = null, kit = '', thing = null, t = -1;
  const things = { // what each of them does about it
    fetch(p) { p.add(sph(.95, 22, 16), { c: 0xf08a2c }); p.add(tor(.95, .1, 28, 6), { m: 'thread', c: 0xfff0d0, r: [.5, .3, 0] }); },
    hunt() {},
    burrow(p) { for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2; p.add(sph(.85 + (i % 3) * .2, 10, 8), { c: i & 1 ? 0x7c5444 : 0x946a50, p: [C(a) * 5.2, 0, S(a) * 3.8], s: [1, .7, 1], w: .16 }); } p.add(cyl(4.9, 4.9, .1, 30), { c: 0x54382f, s: [1, 1, .72], p: [0, .12, 0] }); },
    squawk(p) { p.add(sph(1.6, 22, 16), { m: 'paper', c: 0xfff6e0, s: [1.5, 1, .3] }); p.add(taper([[-1, -1, 0], [-1.9, -2.3, 0]], (q) => .5 * (1 - q) + .04, 6, 7), { m: 'paper', c: 0xfff6e0, s: [1, 1, .4] }); p.add(ext(shape(Array.from({ length: 24 }, (_, i) => { const a = i / 24 * PI * 2, s = S(a); return [s * s * s * .8, (13 * C(a) - 5 * C(2 * a) - 2 * C(3 * a) - C(4 * a)) * .05]; })), .2, .04), { m: 'cloth', c: 0xe8506c, p: [0, .05, .5] }); },
    tail() {},
  };
  const lay = (P, k, back = 1) => { for (const n of ['fl', 'fr', 'al', 'ar']) if (P[n]) P[n].rotation.x = -1.45 * k; for (const n of ['bl', 'br', 'll', 'lr']) if (P[n]) P[n].rotation.x = -1.35 * k * back; };
  const swell = { knock: 0, flap: 0, lamp: 0, cold: 0, stir: 0, open: 0, hit: 0, heat: 0, ring: 0 }, from = new THREE.Vector3(), HOT = new THREE.Color(0xff2456);
  /** What the door is doing while it is still shut. */
  function guard(b, dt, time) {
    const W = swell, is = (n) => (b?.anim === n ? 1 : 0), a = b?.attackT || 0, on = b ? 1 : 0;
    W.flap = damp(W.flap, is('post') * (a > 0 ? a * .7 : 1), a > 0 ? 9 : 24, dt); W.lamp = damp(W.lamp, is('porch'), 7, dt); W.cold = damp(W.cold, is('draught'), 8, dt); W.stir = damp(W.stir, is('listen'), 5, dt); W.ring = damp(W.ring, is('bell'), 9, dt); W.knock = damp(W.knock, is('rattle') * a + is('phase'), 12, dt);
    W.open = damp(W.open, b?.stun > 0 ? 1 : 0, b?.stun > 0 ? 9 : 4, dt); W.hit = b?.hitFlash || 0; W.heat = damp(W.heat, a * a * .4, 14, dt);
    const shake = (W.knock * .05 + W.hit * .035 + W.cold * .012) * S(time * 53), crack = W.open * (.4 + S(time * 1.7) * .03);
    door.rotation.y = -crack - Math.max(0, shake); door.position.x = -2.6 + shake; door.position.z = .3 - W.hit * .06; D.flap.rotation.x = -W.flap * 1.5 - (is('post') && a > 0 ? Math.abs(S(time * 31)) * .3 * a : 0); D.knock.rotation.x = -Math.abs(S(time * 13)) * W.knock * .9 - W.hit * .25; D.bell.scale.setScalar(1 + W.ring * (.5 + .4 * S(time * 24)));
    lamp.rotation.z = S(time * 2.6) * .5 * W.lamp; lamp.position.x = -S(lamp.rotation.z) * -14.4; lamp.position.y = 14.4 * (1 - C(lamp.rotation.z));
    for (const k in doorM) doorM[k].emissive?.setRGB(HOT.r * W.heat + W.hit * .11, HOT.g * W.heat + W.hit * .09, HOT.b * W.heat + W.hit * .07);
    const glow = on * (.12 + Math.max(W.stir * (.8 + .2 * S(time * 5)), W.open) * 1.15); eyeM.color.setScalar(.12 + W.stir * 1.3 * (S(time * 1.9) > -.6 ? 1 : .2)); gapM.color.setRGB(glow, glow * .96, glow * .9 + (W.cold * .5)); inside.color.setScalar(.2 + W.open * .85);
    return { lamp: .3 + W.lamp * .75 * (S(time * 41) > -.7 ? 1 : .5), spill: W.open * .55 + W.stir * .16 };
  }
  const calm = () => { for (const k in swell) swell[k] = 0; door.rotation.y = 0; door.position.set(-2.6, G + 7.1, .3); D.flap.rotation.x = D.knock.rotation.x = 0; D.bell.scale.setScalar(1); lamp.rotation.z = 0; lamp.position.set(0, 0, 0); for (const k in doorM) doorM[k].emissive?.setRGB(0, 0, 0); };
  g.scale.setScalar(HOUSE);
  return {
    group: g, get progress() { return t; },
    prepare(id = 'fetch') { if (!PET[id]) id = 'fetch'; if (id === kit) return; kit = id; for (const o of [pet?.o, thing?.o]) if (o) { o.removeFromParent(); o.traverse((m) => m.geometry?.dispose()); } const p = new Part(), q = new Part(), cfg = PETS[PET[id]]; cfg.make(p); pet = put(p); pet.y = pet.parts.hips.position.y; pet.size = cfg.size / HOUSE; pet.parts.hand.visible = true; things[id](q); q.add(sph(.001, 4, 3), {}); thing = put(q); thing.o.scale.setScalar(.001); },
    reset() { t = -1; calm(); if (pet) pet.o.visible = thing.o.visible = false; },
    /** Where the animal is as the door gives way, so that it can be seen to go in from there. */
    begin(p) { if (t >= 0) return; t = 0; from.set((p.x - g.position.x) / HOUSE, 0, (p.z - g.position.z) / HOUSE); from.ry = Math.atan2(p.aimX || 0, p.aimZ || -1); swell.was = swell.open; },
    update(dt, time, focus, state) {
      if (t >= 0) t += dt; const flick = t < .5 ? 0 : t < 1.1 ? (S(t * 60) > 0 ? .9 : .15) : 1, on = t < 0 ? 0 : flick, open = t < 0 ? 0 : smooth(1.5, 3.4, t), warm = .92 + S(time * 9) * .02;
      const now = t < 0 ? guard(state?.boss?.type === 'frontdoor' && state.fighting ? state.enemies.find((e) => e.uid === state.boss.uid) : null, dt, time) : null;
      panes.forEach((m, i) => { const q = t < 0 ? (i === 3 ? .3 : .1) + swell.stir * (i === 3 ? .5 : 0) : lerp(i === 3 ? .3 : .1, 1, smooth(0, .3, t - 1.2 - [0, .5, 1.1, .8, 1.6][i])); m.color.setRGB(q, q * lerp(.85, 1, q), q * lerp(1.6, 1, q)); });
      lampM.color.setScalar(now ? now.lamp : .22 + on * 1.1); halo.material.uniforms.k.value = now ? swell.lamp * .5 : on * warm; pool.material.uniforms.k.value = on * warm; spill.material.uniforms.k.value = now ? now.spill : open * warm; spill.scale.x = now ? .3 : .3 + open * .7;
      if (t < 0) return;
      if (t - dt <= 0) { const o = swell.open; calm(); swell.open = o; }
      inside.color.setScalar(.2 + Math.max(open, swell.open * .8) * .95); { const q = Math.max(on * .6, open); gapM.color.setRGB(q, q * .96, q * .9); eyeM.color.setScalar(.2 + on); } door.rotation.y = -Math.max(swell.open * .4, open * 1.85);
      if (!pet) return; const { o, parts: P } = pet, go = smooth(1.3, 3.9, t), sit = smooth(4, 5.1, t), step = go > 0 && go < 1; o.visible = true; const bird = kit === 'squawk';
      // It goes up to the step by itself, and there it stops, in the light: this is the place.
      const end = { fetch: [-1.5, 8.4, .95], hunt: [1.4, 7.6, -.4], burrow: [-2.2, 8.2, .75], squawk: [-1.2, 8, .95], tail: [-1.9, 7.4, .7] }[kit], size = pet.size * lerp(1, 1.75, go); o.scale.setScalar(size);
      o.position.set(lerp(from.x, end[0], go), (step ? Math.abs(S(t * 9)) * (kit === 'burrow' ? .9 : .22) : 0), lerp(from.z, end[1], go)); const head = Math.atan2(end[0] - from.x, end[1] - from.z), near = Math.atan2(S(from.ry - head), C(from.ry - head)); o.rotation.y = lerp(head + near * (1 - smooth(.7, 1.3, t)), head > 0 && head - end[2] > PI ? end[2] + PI * 2 : head < 0 && end[2] - head > PI ? end[2] - PI * 2 : end[2], smooth(3, 4.3, t)); const w = step ? S(t * 9) * .6 : 0;
      if (P.al) { P.al.rotation.x = w; P.ar.rotation.x = -w; } if (P.ll) { P.ll.rotation.x = -w; P.lr.rotation.x = w; } if (!bird && sit > 0 && kit !== 'fetch') { lay(P, sit); P.hips.position.y = lerp(pet.y, pet.y * .46, sit); } P.hips.scale.y = 1 + S(time * 2.2) * .012; if (P.head) P.head.rotation.x = kit === 'fetch' ? S(time * 2) * .05 : sit * (kit === 'hunt' ? 0 : .18); for (let i = 0; P[`w${i}`]; i++) P[`w${i}`].rotation.y = S(time * (kit === 'fetch' ? 9 : 1.6) - i * .6) * (kit === 'fetch' ? .35 : .16);
      const k = clamp((t - 4.4) / .5, 0, 1), T = thing.o; T.visible = k > 0; T.scale.setScalar(Math.max(.001, pop(k) * .6)); if (kit === 'fetch') { const r = smooth(4.4, 5.6, t); T.position.set(lerp(-.4, 1.5, r), .57 + Math.abs(S(r * 9)) * (1 - r) * .9, lerp(9, 9.2, r)); T.rotation.z = -r * 4; } else if (kit === 'burrow') T.position.set(3.6, 0, 9.4); else if (kit === 'squawk') { T.position.set(.6, 5.6 + S(time * 1.8) * .18, 8.4); T.rotation.z = S(time * 1.3) * .05; }
    },
  };
}
