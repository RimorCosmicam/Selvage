// Everything on the floor and in the air that isn't alive: telegraphs, shots, anchors, pickups and the dream's rule.
import * as THREE from 'three';
import { U, HOSTILE, THREAD, clamp, lerp, damp, smooth, patch } from './shared.js';
import { brick } from './dolls.js';
import { sandbag } from './kits.js';
import { Part, material, makeMaterial, sph, cyl, tor, taper, lathe, cap, box, ext, shape, fold, tube } from './build.js';

const TAU = Math.PI * 2, PI = Math.PI;
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), COL = new THREE.Color();
const tones = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const flat = () => new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);

// ---------------------------------------------------------------- telegraphs
const HAZ = 48;
export function createHazards(scene) {
  const geo = flat(), slots = [], by = new Map();
  const proto = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uKind: { value: 0 }, uA: { value: 1 }, uB: { value: 1 }, uT: { value: 0 }, uFlash: { value: 0 }, uAlpha: { value: 1 }, uTime: U.uTime, uCol: { value: new THREE.Color(HOSTILE) } },
    vertexShader: 'varying vec2 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=vec2(position.x*length(modelMatrix[0].xyz), position.z*length(modelMatrix[2].xyz)); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */`varying vec2 vP; uniform float uKind,uA,uB,uT,uFlash,uAlpha,uTime; uniform vec3 uCol;
      void main(){ float d,f,run; vec2 p=vP;
        if(uKind<.5){ float r=length(p); d=r-uA; f=r/uA; run=atan(p.x,p.y)*uA; }
        else if(uKind<1.5){ vec2 q=abs(p)-vec2(uB,uA); d=max(q.x,q.y); f=abs(p.x)/uB; run=q.x>q.y?p.y:p.x; }
        else { float r=length(p), a=abs(atan(p.x,p.y)); float s=(a-uB)*max(r,.001); d=max(r-uA,s); f=r/uA; run=s>r-uA?r:atan(p.x,p.y)*uA; }
        float w=fwidth(d)+.001, in_=1.-smoothstep(-w,w,d); if(in_<=.001) discard;
        float full=1.-smoothstep(uT-.012,uT+.012,f), lead=smoothstep(.14,0.,abs(f-uT))*step(.02,uT);
        float edge=smoothstep(-.17,-.13,d), rimd=smoothstep(-.06,-.02,d);
        float st=smoothstep(.42,.5,abs(fract(run*1.15)-.5)*1.); float seam=smoothstep(.055,.02,abs(d+.3))*(1.-st);
        float hatch=smoothstep(.36,.5,abs(fract((p.x+p.y)*.85-uTime*.25)-.5));
        float a=.17+.07*hatch+full*.30+lead*.22+edge*.75+seam*.6; float late=smoothstep(.78,1.,uT); a+=late*.12*(.5+.5*sin(uTime*38.));
        vec3 c=mix(uCol*1.25,vec3(1.,.86,.84)*1.5,clamp(seam*.85+late*.18+lead*.25,0.,1.)); c=mix(c,vec3(.16,.0,.04),rimd*.75);
        a=mix(a,.95,uFlash*(1.-full*.0)); c=mix(c,vec3(1.9,1.35,1.25),uFlash*.8);
        gl_FragColor=vec4(c,clamp(a,0.,.97)*in_*uAlpha); ${tones} }`,
  });
  for (let i = 0; i < HAZ; i++) { const m = new THREE.Mesh(geo, i ? proto.clone() : proto); m.material.uniforms.uTime = U.uTime; m.visible = false; m.renderOrder = 6; scene.add(m); slots.push({ m, u: m.material.uniforms, uid: null, stamp: 0, fade: 0, t: 0 }); }
  let stamp = 0;
  return {
    clear() { by.clear(); for (const s of slots) { s.uid = null; s.fade = 0; s.m.visible = false; } },
    update(state, dt) {
      stamp++;
      for (const h of state.hazards) {
        let s = by.get(h.uid);
        if (!s) { s = null; for (const q of slots) if (q.uid === null && q.fade <= 0) { s = q; break; } if (!s) continue; s.uid = h.uid; by.set(h.uid, s); const u = s.u; u.uKind.value = h.kind === 'line' ? 1 : h.kind === 'cone' ? 2 : 0; u.uFlash.value = 0; s.m.visible = true; s.m.position.y = .055 + (h.uid % 8) * .002; }
        s.stamp = stamp; const u = s.u, m = s.m; s.t = clamp(h.t / h.duration, 0, 1); u.uT.value = s.t; u.uAlpha.value = smooth(0, .1, h.t);
        if (h.kind === 'line') { const dx = h.x2 - h.x, dz = h.z2 - h.z, L = Math.hypot(dx, dz) + .001; m.position.x = (h.x + h.x2) / 2; m.position.z = (h.z + h.z2) / 2; m.rotation.y = Math.atan2(dx, dz); m.scale.set(h.width, 1, L); u.uA.value = L / 2; u.uB.value = h.width / 2; }
        else { m.position.x = h.x; m.position.z = h.z; m.rotation.y = h.kind === 'cone' ? h.facing : 0; m.scale.set(h.radius * 2, 1, h.radius * 2); u.uA.value = h.radius; u.uB.value = (h.arc || 1) / 2; }
      }
      for (const s of slots) {
        if (s.uid !== null && s.stamp !== stamp) { by.delete(s.uid); s.uid = null; s.fade = .22; s.u.uFlash.value = s.t > .93 ? 1 : 0; }
        if (s.uid === null && s.fade > 0) { s.fade -= dt; s.u.uAlpha.value = clamp(s.fade / .22, 0, 1); if (s.fade <= 0) s.m.visible = false; }
      }
    },
  };
}

// ---------------------------------------------------------------- shots
const inst = (scene, part, n, matOf = (k) => material(k)) => { part.bake(); return part.meshes.map(({ kind, geo }) => { const m = new THREE.InstancedMesh(geo, matOf(kind), n); m.count = 0; m.frustumCulled = false; m.castShadow = kind !== 'glow'; m.setColorAt(0, COL.set(0xffffff)); scene.add(m); return m; }); };
export function createShots(scene) {
  const N = 200, kinds = {}, MINE = {};
  const spit = new Part(); spit.add(sph(1, 14, 10), { m: 'glow', c: 0xffffff, ao: 0 }); spit.add(sph(.55, 10, 8), { m: 'glow', c: 0xffffff, p: [0, .62, .1], ao: 0 });
  const note = new Part(); note.add(sph(.85, 12, 9), { m: 'glow', c: 0xffffff, s: [1.15, .8, .8], r: [0, 0, .35], ao: 0 }); note.add(box(.26, 2.5, .26, .08), { m: 'glow', c: 0xffffff, p: [.78, 1.3, 0], ao: 0 }); note.add(taper([[.78, 2.5, 0], [1.5, 2.1, 0], [1.6, 1.4, 0]], (t) => .28 * (1 - t) + .05, 6, 6), { m: 'glow', c: 0xffffff, ao: 0 });
  const pin = new Part(); pin.add(taper([[0, 0, -1.6], [0, 0, 1.8]], (t) => .26 * (1 - t) + .02, 6, 7), { m: 'glow', c: 0xffffff, ao: 0 }); pin.add(sph(.55, 10, 8), { m: 'glow', c: 0xffffff, p: [0, 0, -1.6], ao: 0 });
  const coat = new Part(); coat.add(lathe([[1.15, -1.5], [1, -.5], [.75, .5], [.8, 1], [.4, 1.4], [.2, 1.5]], 22), { m: 'cloth', c: 0x7a6484, c2: 0x3c3458, s: [1, 1, .6], w: .1 }); for (const s of [1, -1]) coat.add(taper([[s * .7, 1.1, 0], [s * 1.35, .5, .1], [s * 1.7, -.2, .3]], (t) => .3 + t * .05, 8, 9), { m: 'cloth', c: 0x86708c, c2: 0x4c4470 }); coat.button(.16, { p: [0, .6, .5], r: [PI / 2, 0, 0], c: 0xe2c78c });
  const moon = new Part(); { const o = Array.from({ length: 19 }, (_, i) => { const a = .85 + i / 18 * (6.283 - 1.7); return [Math.cos(a) * 1.35, Math.sin(a) * 1.35]; }), n = Array.from({ length: 13 }, (_, i) => { const a = 6.283 - 1.25 - i / 12 * (6.283 - 2.5); return [.5 + Math.cos(a) * 1.02, Math.sin(a) * 1.02]; }); moon.add(ext(shape([...o, ...n]), .3, .1), { m: 'paper', c: 0xffe6a0, c2: 0xe8a860 }); moon.add(cyl(.03, .03, 14, 4), { m: 'thread', c: 0xf4e8cc, p: [-.3, 8.2, 0], ao: 0 }); }
  const icicle = new Part(); for (const [x, z, s, r] of [[0, 0, 1, 0], [.62, .2, .6, .16], [-.5, -.3, .7, -.14]]) icicle.add(cyl(.5 * s, .02, 3.4 * s, 6), { m: 'gloss', c: 0xeaf6ff, c2: 0x9ecbee, p: [x, .9 - s * .4, z], r: [0, 0, r], flat: true });
  const lantern = new Part(); lantern.add(cyl(.6, .72, .24, 12), { m: 'steel', c: 0x3a4a42, p: [0, -.75, 0] }); lantern.add(cyl(.52, .52, 1.1, 12), { m: 'glow', c: 0xffc868, p: [0, -.05, 0], ao: 0 }); lantern.add(cyl(.3, .66, .4, 12), { m: 'steel', c: 0x3a4a42, p: [0, .7, 0] }); lantern.add(tor(.5, .06, 16, 6), { m: 'brass', c: 0xd8b45c, p: [0, 1.2, 0] }); for (let i = 0; i < 6; i++) lantern.add(box(.08, 1.2, .08, .02), { m: 'steel', c: 0x3a4a42, p: [Math.cos(i * 1.047) * .56, -.05, Math.sin(i * 1.047) * .56] });
  const bubble = new Part(); bubble.add(sph(1, 18, 14), { m: 'gloss', c: 0xa8e8dc, c2: 0x4c9c90 }); bubble.add(sph(.26, 10, 8), { m: 'glow', c: 0xffffff, p: [-.4, .5, .66], ao: 0 }); bubble.add(sph(.4, 10, 8), { m: 'gloss', c: 0xd8fff4, p: [.7, .8, .1] });
  const clump = new Part(); for (const [x, y, z, q] of [[0, 0, 0, .95], [.5, .3, .3, .5], [-.5, .1, -.3, .55], [.1, -.5, .3, .5]]) clump.add(sph(q, 14, 10), { c: 0xf6f8ff, c2: 0xa8b8e4, p: [x, y, z], w: .16 });
  const cracker = new Part(); for (const [x, z, r] of [[0, 0, 0], [.42, .1, .2], [-.4, -.1, -.25]]) { cracker.add(cyl(.24, .24, 1.7, 12), { m: 'paper', c: 0xe83c4c, p: [x, 0, z], r: [0, 0, r] }); for (const y of [.6, -.6]) cracker.add(cyl(.26, .26, .16, 12), { m: 'paper', c: 0xf8cc58, p: [x - y * r, y, z], r: [0, 0, r] }); } cracker.add(tube([[0, .8, 0], [.3, 1.3, 0], [.1, 1.8, 0]], .05, 8, 5), { m: 'thread', c: 0xf4e4c0 }); cracker.add(sph(.2, 10, 8), { m: 'glow', c: 0xffe080, p: [.1, 1.86, 0], ao: 0 });
  const scrap = new Part(); scrap.add(box(1.5, 2, .05, .01), { m: 'paper', c: 0xf4e8c4, w: .1 }); scrap.add(box(1, .84, .05, .01), { m: 'paper', c: 0x6c7cb0, p: [0, .1, .03] }); for (const y of [-.6, -.78]) scrap.add(box(.9, .08, .05, .005), { m: 'paper', c: 0x34304c, p: [0, y, .03] });
  const straw = new Part(); for (const [x, y, r] of [[0, 0, 0], [.22, .1, .12], [-.2, .06, -.12]]) straw.add(taper([[x, y, -1.7], [x * .6, y, 1.9]], (t) => .13 * (1 - t) + .03, 5, 6), { m: 'glow', c: 0xffffff, r: [0, r, 0], ao: 0 });
  const feather = new Part(); feather.add(taper([[0, 0, -1.5], [0, .1, 0], [0, 0, 1.7]], (t) => .07 * (1 - t) + .02, 6, 5), { m: 'glow', c: 0xffffff, ao: 0 }); for (const s of [1, -1]) for (let i = 0; i < 6; i++) { const z = -1.3 + i * .36, w = .55 * Math.sin((i + 1.6) / 8 * PI); feather.add(fold([[0, .05, z], [s * w, .14, z - .3], [s * w, .14, z + .08], [0, .05, z + .38]], [[0, 1, 2], [0, 2, 3]]), { m: 'glow', c: i & 1 ? 0xffffff : 0xffd0a0, ao: 0 }); }
  const letter = new Part(); letter.add(box(1.9, .16, 1.3, .05), { m: 'glow', c: 0xffffff, ao: 0 }); for (const s of [1, -1]) letter.add(box(1.06, .06, .1, .02), { m: 'gloss', c: 0x3a1c2c, p: [s * .46, .1, -.24], r: [0, s * .62, 0] }); letter.add(sph(.2, 10, 7), { m: 'gloss', c: 0x3a1c2c, p: [0, .1, .08], s: [1, .4, 1] });
  // ---- out of somebody's own head: what is fired is only a shape in the one red, what falls keeps its own colours
  const spore = new Part(); spore.add(sph(.72, 14, 10), { m: 'glow', c: 0xffffff, ao: 0 }); for (let i = 0; i < 12; i++) { const y = 1 - (i + .5) / 6, r = Math.sqrt(1 - y * y), a = i * 2.4; spore.add(sph(.24, 8, 6), { m: 'glow', c: 0xffc8d8, p: [Math.cos(a) * r * .86, y * .86, Math.sin(a) * r * .86], ao: 0 }); }
  const petal = new Part(); petal.add(taper([[0, 0, -1.3], [0, .22, -.2], [0, 0, 1.3]], (t) => .8 * Math.sin(Math.min(1, t * .86 + .14) * PI) + .02, 12, 10), { m: 'glow', c: 0xffffff, s: [1, .28, 1], ao: 0 }); petal.add(taper([[0, .3, -1], [0, .42, 0], [0, .24, .9]], () => .05, 6, 5), { m: 'glow', c: 0xffc0d0, ao: 0 });
  const teardrop = new Part(); teardrop.add(lathe([[0, -.95], [.55, -.84], [.86, -.3], [.74, .3], [.3, 1.1], [0, 1.8]], 20), { m: 'glow', c: 0xffffff, ao: 0 }); teardrop.add(sph(.2, 9, 7), { m: 'glow', c: 0xffd8e4, p: [-.36, .1, .74], ao: 0 });
  const shard = new Part(); shard.add(ext(shape([[-.5, -1.2], [.42, -.9], [.6, .3], [.05, 1.6], [-.62, .4]]), .24, .05, 2), { m: 'glow', c: 0xffffff, r: [PI / 2, 0, 0], ao: 0, flat: true });
  const glyph = new Part(); glyph.add(tor(.62, .2, 20, 7), { m: 'glow', c: 0xffffff, r: [PI / 2, 0, 0], ao: 0 }); for (const [x, z, r] of [[0, 1.1, 0], [0, -1.1, 0], [.5, 1.45, 1.57]]) glyph.add(box(.32, .3, 1, .1), { m: 'glow', c: 0xffffff, p: [x, 0, z], r: [0, r, 0], ao: 0 }); glyph.add(sph(.22, 9, 7), { m: 'glow', c: 0xffc8d8, ao: 0 });
  const starlet = new Part(); for (const a of [0, PI / 4]) starlet.add(ext(shape(Array.from({ length: 8 }, (_, q) => { const w = q / 8 * TAU + a, l = q & 1 ? .34 : a ? .85 : 1.35; return [Math.sin(w) * l, Math.cos(w) * l]; })), .2, .05, 2), { m: 'glow', c: 0xffffff, r: [PI / 2, 0, 0], ao: 0 });
  const block = new Part(); block.add(box(1.7, 1.7, 1.7, .18), { m: 'wood', c: 0xfff0cc }); for (const [x, y, z, w, h, d, c] of [[0, 0, .82, 1.3, 1.3, .12, 0xf0603c], [0, 0, -.82, 1.3, 1.3, .12, 0x3c9cd8], [.82, 0, 0, .12, 1.3, 1.3, 0xf0b030], [-.82, 0, 0, .12, 1.3, 1.3, 0xf0b030], [0, .82, 0, 1.3, .12, 1.3, 0xf0603c]]) block.add(box(w, h, d, .05), { m: 'wood', c, p: [x, y, z] }); block.add(tor(.36, .1, 18, 6), { m: 'paper', c: 0xfff6dc, p: [0, .89, 0], r: [PI / 2, 0, 0] });
  const minute = new Part(); minute.add(cyl(.95, .95, .3, 26), { m: 'brass', c: 0xffc860, r: [PI / 2, 0, 0] }); minute.add(cyl(.8, .8, .36, 24), { m: 'paper', c: 0xfffbec, r: [PI / 2, 0, 0] }); for (const z of [.2, -.2]) { minute.add(box(.12, .6, .05, .02), { m: 'felt', c: 0xf0604c, p: [0, .26, z] }); minute.add(box(.46, .11, .05, .02), { m: 'felt', c: 0x4c2850, p: [.18, 0, z] }); }
  const photo = new Part(); photo.add(box(2, 2.3, .07, .03), { m: 'paper', c: 0xffffff }); photo.add(box(1.66, 1.6, .08, .01), { m: 'paper', c: 0x7c54c0, p: [0, .2, .01] }); photo.add(sph(.42, 14, 10), { m: 'paper', c: 0xffc88c, p: [0, .2, .06], s: [1, 1.1, .14] }); photo.add(sph(.62, 14, 8, 0, TAU, 0, PI / 2), { m: 'paper', c: 0x58d0a0, p: [0, -.58, .06], s: [1, .8, .12] });
  const darkstar = new Part(); darkstar.add(sph(1.1, 26, 18), { m: 'felt', c: 0x140a24 }); for (const [r, t, c] of [[1.5, .09, 0xd8a8ff], [1.95, .06, 0x8cffc4], [2.4, .04, 0xd8a8ff]]) darkstar.add(tor(r, t, 44, 7), { m: 'glow', c, r: [PI / 2 + .25, 0, 0], ao: 0 });
  const boltnut = new Part(); boltnut.add(cyl(.95, .95, .6, 6), { m: 'brass', c: 0xffd070, r: [PI / 2, 0, 0], flat: true }); boltnut.add(cyl(.46, .46, .66, 18), { m: 'felt', c: 0x3c3048, r: [PI / 2, 0, 0] });
  const maskling = new Part(); maskling.add(sph(1, 20, 14), { m: 'paper', c: 0xfff4dc, s: [.9, 1.1, .36] }); for (const s of [1, -1]) maskling.add(sph(.2, 10, 8), { m: 'felt', c: 0x3c1430, p: [s * .34, .2, .3], s: [1.2, .7, .4] }); maskling.add(taper([[-.4, -.3, .3], [0, -.56, .34], [.4, -.3, .3]], () => .07, 8, 6), { m: 'felt', c: 0xc03c5c });
  const ray = new Part(); ray.add(ext(shape([[-.62, -1.1], [.62, -1.1], [0, 1.5]]), .24, .06, 2), { m: 'glow', c: 0xffffff, r: [PI / 2, 0, 0], ao: 0, flat: true });
  const pip = new Part(); pip.add(taper([[0, 0, -1.1], [0, 0, 0], [0, 0, 1.3]], (t) => .62 * Math.sin(Math.min(1, t * .82 + .1) * PI) + .03, 10, 9), { m: 'glow', c: 0xffffff, s: [1, .6, 1], ao: 0 });
  Object.assign(MINE, { boltnut, maskling, ray, pip, spore, petal, teardrop, shard, glyph, starlet, block, minute, photo, darkstar });
  const PROP = { block: 1, minute: 1, photo: 1, darkstar: 1, coat: 1, moon: 1, icicle: 1, lantern: 1, bubble: 1, clump: 1, cracker: 1, scrap: 1, boltnut: 1, maskling: 1 }, AIMED = { ray: 1, pip: 1, petal: 1, shard: 1, glyph: 1, pin: 1, straw: 1, feather: 1 };
  for (const [k, p] of Object.entries({ spit, note, pin, coat, moon, icicle, lantern, bubble, clump, cracker, scrap, straw, feather, letter, ...MINE })) kinds[k] = inst(scene, p, PROP[k] ? 24 : N);
  const discMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: .34, depthWrite: false }); const disc = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 20).rotateX(-PI / 2), discMat, N); disc.count = 0; disc.frustumCulled = false; disc.renderOrder = 5; disc.setColorAt(0, COL); scene.add(disc);
  const n = {}, HOT = new THREE.Color(HOSTILE).multiplyScalar(1.5), CORE = new THREE.Color(0xffe0a0).multiplyScalar(1.15), PALE = new THREE.Color(HOSTILE), W = new THREE.Color(1, 1, 1);
  return {
    clear() { for (const k in kinds) for (const m of kinds[k]) m.count = 0; disc.count = 0; },
    update(state, time, alpha) {
      for (const k in kinds) n[k] = 0; let d = 0; const ice = (state.rule?.id === 'beat' || state.rule?.id === 'skip') && state.rule.active, f = ice ? 0 : alpha / 60;
      for (const s of state.shots) {
        const k = kinds[s.kind] ? s.kind : 'spit', ms = kinds[k], i = n[k]; if (i >= ms[0].instanceMatrix.count) continue; n[k]++;
        const x = s.x + s.vx * f, z = s.z + s.vz * f, ph = time * (ice ? 0 : 1) + s.uid, r = (s.radius || .28) * (k === 'coat' ? 1.05 : AIMED[k] ? .8 : k === 'note' ? .95 : 1.05) * (1 + (k === 'spit' ? Math.sin(ph * 9) * .1 : 0));
        if (k === 'moon') E.set(0, Math.sin(ph * 1.4) * .5, Math.sin(ph * 2.3) * .16); else if (k === 'icicle') E.set(0, s.uid, 0); else if (k === 'photo') E.set(-.9 + Math.sin(ph * 3) * .4, 0, Math.sin(ph * 2) * .5); else if (k === 'block') E.set(ph * 2.4, ph * 1.7, 0); else if (k === 'minute') E.set(-.5, ph * 4, 0); else if (k === 'darkstar') E.set(0, ph * 5, 0); else if (k === 'starlet') E.set(0, ph * 8, 0); else if (k === 'teardrop') E.set(0, ph, 0); else if (k === 'scrap') E.set(Math.sin(ph * 3) * .9 - .6, ph, 0); else if (k === 'cracker' || k === 'clump' || k === 'boltnut' || k === 'maskling') E.set(ph * 3, ph, 0); else if (k === 'lantern') E.set(ph * 7, Math.atan2(s.vx, s.vz), 0); else E.set(k === 'coat' ? Math.sin(ph * 2) * .3 : 0, AIMED[k] ? Math.atan2(s.vx, s.vz) : k === 'spit' ? ph * 4 : k === 'coat' ? ph : 0, k === 'note' ? Math.sin(ph * 5) * .35 : 0); M.compose(P.set(x, Math.max(k === 'icicle' ? .1 : .35, s.y), z), Q.setFromEuler(E), S.setScalar(r));
        for (const m of ms) { m.setMatrixAt(i, M); m.setColorAt(i, PROP[k] ? W : s.hostile ? HOT : CORE); }
        if (!PROP[k] && d < N) { disc.setMatrixAt(d, M.compose(P.set(x, .06, z), Q.identity(), S.setScalar(r * (s.hostile ? 1.7 : .9)))); disc.setColorAt(d, s.hostile ? PALE : CORE); d++; }
      }
      for (const k in kinds) for (const m of kinds[k]) { if (n[k] || m.count) { m.count = n[k]; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
      disc.count = d; if (d) { disc.instanceMatrix.needsUpdate = true; disc.instanceColor.needsUpdate = true; }
    },
  };
}

// ---------------------------------------------------------------- anchors and pincushions
export function createProps(scene) {
  const btn = new Part(); btn.add(cyl(1.0, 1.04, .05, 34), { c: 0x57435e, p: [0, .02, 0], w: .03 }); btn.stitch(Array.from({ length: 25 }, (_, i) => [Math.cos(i / 24 * TAU) * .92, .055, Math.sin(i / 24 * TAU) * .92]), 24, { c: 0xffb347, len: .11, w: .026 }); btn.add(cyl(.2, .26, .16, 16), { m: 'thread', c: 0xe08a2c, p: [0, .1, 0] });
  const disc = btn.part('disc', [0, .2, 0]); disc.button(.74, { m: 'brass', c: 0xf2bf66, thread: 0xffa62b, hole: 0x3c2430, seg: 40 }); disc.add(tor(.58, .022, 40, 6), { m: 'brass', c: 0xffe2a0, p: [0, .17, 0], r: [PI / 2, 0, 0] }); btn.bake();
  const pin = new Part(); const body = pin.part('disc', [0, 0, 0]); body.add(sph(.6, 26, 18), { c: 0xb0664e, c2: 0x7c4040, p: [0, .42, 0], s: [1, .72, 1], w: .04 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; body.add(taper([[0, .86, 0], [Math.cos(a) * .4, .74, Math.sin(a) * .4], [Math.cos(a) * .6, .42, Math.sin(a) * .6], [Math.cos(a) * .42, .1, Math.sin(a) * .42]], () => .018, 10, 5), { m: 'thread', c: 0x5e3434 }); body.add(taper([[0, .85, 0], [Math.cos(a + .4) * .2, .88, Math.sin(a + .4) * .2], [Math.cos(a + .4) * .36, .77, Math.sin(a + .4) * .36]], (t) => .07 * (1 - t) + .01, 5, 6), { c: 0x7c8f62 }); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .22 + (i % 3) * .1, d = new THREE.Vector3(Math.cos(a) * q, .55, Math.sin(a) * q).normalize(), e = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); body.add(cyl(.016, .016, .5, 5), { m: 'steel', c: 0xf0ece6, p: [d.x * .82, .3 + d.y * .62, d.z * .82], q: e }); body.add(sph(.065, 10, 8), { m: 'gloss', c: [0xf4e2c0, 0x8fb0c4, 0xffc05a][i % 3], p: [d.x * 1.06, .3 + d.y * .86, d.z * 1.06] }); } pin.bake();
  // ---- what stands in the same places for the dolls that do not sew
  const weight = new Part(); { const w = weight; w.add(cyl(.66, .72, .14, 30), { m: 'wood', c: 0x7a4c3a, p: [0, .07, 0] }); w.add(tor(.66, .035, 34, 6), { m: 'brass', c: 0xf0c070, p: [0, .15, 0], r: [PI / 2, 0, 0] }); const d = w.part('disc', [0, .15, 0]); d.add(sph(.6, 30, 18, 0, TAU, 0, PI / 2), { m: 'glass', c: 0xffffff, s: [1, 1.15, 1], ao: 0 }); d.add(cyl(.55, .57, .05, 28), { m: 'gloss', c: 0x2f7f8c, p: [0, .03, 0] });
    const f = d.part('heart', [0, .06, 0]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; f.add(sph(.15, 12, 8), { m: 'gloss', c: i & 1 ? 0xffc870 : 0xfff0d4, p: [Math.cos(a) * .22, .22, Math.sin(a) * .22], s: [1.15, .5, .7], r: [0, -a, .5] }); f.add(sph(.05, 8, 6), { m: 'gloss', c: 0xbfeaf0, p: [Math.cos(a + .5) * .4, .12 + (i % 3) * .1, Math.sin(a + .5) * .4] }); } f.add(sph(.1, 12, 9), { m: 'gloss', c: 0xf09a34, p: [0, .27, 0] }); f.add(cyl(.03, .05, .22, 8), { m: 'gloss', c: 0x7ab08c, p: [0, .1, 0] });
    d.add(tube([[-.34, .36, .24], [-.22, .54, .18], [-.05, .63, .12]], .024, 10, 6), { m: 'glow', c: 0xffffff, ao: 0 }); w.bake(); }
  const prism = new Part(); prism.add(cyl(.62, .68, .12, 30), { m: 'wood', c: 0x6a4034, p: [0, .06, 0] }); prism.add(tor(.62, .034, 34, 6), { m: 'brass', c: 0xf0c070, p: [0, .13, 0], r: [PI / 2, 0, 0] }); { const d = prism.part('disc', [0, .14, 0]); d.add(cyl(.2, .3, .16, 18), { m: 'brass', c: 0xd8a85a, p: [0, .08, 0] }); d.add(cyl(.5, .5, 1.15, 3), { m: 'glass', c: 0xffffff, p: [0, .78, 0], ao: 0 }); d.add(cyl(.0, .5, .3, 3), { m: 'glass', c: 0xffffff, p: [0, 1.5, 0], ao: 0 });
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU, x = Math.sin(a) * .5, z = Math.cos(a) * .5, X = Math.sin(a + TAU / 3) * .5, Z = Math.cos(a + TAU / 3) * .5; d.add(cyl(.022, .022, 1.15, 6), { m: 'gloss', c: 0xe8f6ff, p: [x, .78, z] }); for (const y of [.2, 1.36]) d.add(tube([[x, y, z], [X, y, Z]], .022, 2, 5), { m: 'gloss', c: 0xcfe8f4 }); d.add(tube([[x, 1.36, z], [0, 1.65, 0]], .018, 2, 5), { m: 'gloss', c: 0xe8f6ff }); }
    const h = d.part('heart', [0, .78, 0]); for (const [i, c] of [0xff7a6a, 0xffd060, 0x7ad0ff].entries()) h.add(taper([[(i - 1) * .1, -.4, 0], [(i - 1) * .14, .4, 0]], () => .03, 3, 6), { m: 'glow', c, ao: 0 }); } prism.bake();
  const drum = new Part(); drum.add(cyl(.66, .66, .1, 30), { m: 'wood', c: 0xd8a46c, p: [0, .06, 0] }); { const d = drum.part('disc', [0, .06, 0]); d.add(cyl(.6, .6, .62, 32), { m: 'gloss', c: 0x2f6f88, c2: 0x24506c, p: [0, .32, 0] }); d.add(tor(.62, .05, 34, 7), { m: 'wood', c: 0xe8b878, p: [0, .64, 0], r: [PI / 2, 0, 0] }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = (i + 1) / 16 * TAU, y = i & 1; d.add(tube([[Math.cos(a) * .625, y ? .08 : .58, Math.sin(a) * .625], [Math.cos(b) * .625, y ? .58 : .08, Math.sin(b) * .625]], .016, 2, 5), { m: 'thread', c: 0xfff0d4, ao: 0 }); } const s = d.part('skin', [0, .66, 0]); s.add(cyl(.585, .585, .03, 32), { m: 'paper', c: 0xfff4dc }); s.add(tor(.4, .014, 30, 5), { m: 'thread', c: 0xf0a04c, p: [0, .02, 0], r: [PI / 2, 0, 0] }); for (const q of [1, -1]) { const k = d.part(q > 0 ? 'sl' : 'sr', [q * .16, .73, .1], [0, q * .5, 0]); k.add(cyl(.024, .032, .78, 8), { m: 'wood', c: 0x9a5a44, p: [0, 0, .1], r: [PI / 2, 0, 0] }); k.add(sph(.065, 10, 8), { m: 'wood', c: 0xc8785a, p: [0, 0, -.3] }); } } drum.bake();
  const drift = new Part(); drift.add(cyl(.98, 1.04, .05, 34), { c: 0x6f8fc0, p: [0, .025, 0], w: .03 }); drift.stitch(Array.from({ length: 25 }, (_, i) => [Math.cos(i / 24 * TAU) * .9, .055, Math.sin(i / 24 * TAU) * .9]), 24, { c: 0xffffff, len: .1, w: .024 }); { const d = drift.part('disc', [0, .04, 0]), W = 0xfafdff, W2 = 0xbcd6f0; d.add(sph(.74, 28, 14, 0, TAU, 0, PI / 2), { c: W, c2: W2, s: [1, .86, .95], w: .06 }); d.add(sph(.46, 22, 12, 0, TAU, 0, PI / 2), { c: W, c2: W2, p: [.5, 0, .26], s: [1, .8, 1], w: .05 }); d.add(sph(.4, 22, 12, 0, TAU, 0, PI / 2), { c: W, c2: W2, p: [-.48, 0, .34], s: [1, .75, 1], w: .05 }); d.add(cyl(.03, .03, .8, 8), { m: 'wood', c: 0x9a6248, p: [.16, .8, -.06], r: [.1, 0, -.3] }); d.add(tor(.09, .026, 14, 6), { m: 'wood', c: 0x7a4c3a, p: [.29, 1.24, -.02], r: [0, 0, -.3] }); d.add(cyl(0, .055, .3, 9), { m: 'gloss', c: 0xf08a34, p: [-.14, .5, .62], r: [1.5, 0, .1] }); for (const s of [1, -1]) d.add(sph(.045, 9, 7), { m: 'gloss', c: 0x241a26, p: [-.14 + s * .15, .6, .52] }); } drift.bake();
  const bag = new Part(); bag.add(tor(.5, .05, 28, 6), { m: 'thread', c: 0xffa62b, p: [0, .05, 0], r: [PI / 2, 0, 0], s: [1.3, 1.3, 1] }); sandbag(bag.part('disc', [0, .04, 0])); bag.bake();
  const TOWER = [[-.34, .27, .05, .2], [.3, .27, -.06, -.3], [-.04, .27, .52, .7], [-.05, .81, .1, .5], [.02, 1.35, .08, -.2]], tower = new Part(); tower.add(cyl(.84, .88, .05, 30), { c: 0x6a86a8, p: [0, .025, 0], w: .03 }); tower.stitch(Array.from({ length: 25 }, (_, i) => [Math.cos(i / 24 * TAU) * .77, .055, Math.sin(i / 24 * TAU) * .77]), 22, { c: 0xfff0d0, len: .1, w: .02 }); TOWER.forEach(([x, y, z, r], i) => brick(tower.part(`k${i}`, [x, y, z], [0, r, 0]), [0xe0784e, 0x5f9cb4, 0xf0c060, 0x8fb07c, 0xe0784e][i], .54)); tower.part('disc', [0, 0, 0]); tower.bake();
  // ---- what stands along the way home: a rubber duck, a flower pot, a molehill, a wind chime, a warm stone
  const pad = (p, c) => { p.add(cyl(.86, .9, .05, 32), { c, p: [0, .025, 0], w: .03 }); p.stitch(Array.from({ length: 25 }, (_, i) => [Math.cos(i / 24 * TAU) * .79, .055, Math.sin(i / 24 * TAU) * .79]), 22, { c: 0xfff0d0, len: .1, w: .02 }); };
  const duck = new Part(); pad(duck, 0xb85c4c); { const d = duck.part('disc', [0, .05, 0]); d.add(sph(.48, 24, 18), { m: 'gloss', c: 0xffd24a, c2: 0xf0a42c, p: [0, .4, -.06], s: [1, .85, 1.2] }); d.add(sph(.33, 22, 16), { m: 'gloss', c: 0xffd24a, p: [0, .96, .22] }); d.add(sph(.17, 14, 10), { m: 'gloss', c: 0xf0702c, p: [0, .9, .54], s: [1.25, .45, 1] }); for (const s of [1, -1]) { d.add(sph(.05, 10, 8), { m: 'gloss', c: 0x1c1420, p: [s * .15, 1.05, .48] }); d.add(sph(.24, 14, 10), { m: 'gloss', c: 0xf8bc38, p: [s * .44, .46, -.1], s: [.4, .75, 1.2] }); } d.add(taper([[0, .5, -.5], [0, .8, -.72]], (t) => .16 * (1 - t) + .03, 6, 9), { m: 'gloss', c: 0xffd24a }); } duck.bake();
  const pot = new Part(); pad(pot, 0x5c7ca0); { const d = pot.part('disc', [0, .05, 0]); d.add(lathe([[0, 0], [.36, 0], [.5, .56], [.58, .56], [.58, .74], [.48, .74], [.46, .6], [0, .6]], 28), { m: 'gloss', c: 0xd87850, c2: 0xa8503c }); d.add(tor(.44, .03, 28, 6), { m: 'gloss', c: 0xfaf0dc, p: [0, .34, 0], r: [PI / 2, 0, 0] }); for (let i = 0; i < 6; i++) { const a = i * 1.05; d.add(taper([[0, .6, 0], [Math.cos(a) * .22, 1.1, Math.sin(a) * .22], [Math.cos(a) * .52, 1.12, Math.sin(a) * .52]], (t) => .1 * Math.sin(t * 2.6 + .3) + .015, 9, 7), { c: i & 1 ? 0x6ca858 : 0x88c070 }); } d.add(cyl(.03, .03, .9, 7), { c: 0x6ca858, p: [0, 1.05, 0] }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; d.add(sph(.14, 10, 8), { c: 0xf06888, p: [Math.cos(a) * .2, 1.54, Math.sin(a) * .2 + .03], s: [1, .6, 1] }); } d.add(sph(.13, 12, 9), { c: 0xffd050, p: [0, 1.6, .03] }); } pot.bake();
  const hill = new Part(); pad(hill, 0x6c9450); { const d = hill.part('disc', [0, .03, 0]); d.add(sph(.72, 26, 12, 0, TAU, 0, PI / 2), { c: 0x9c6c50, c2: 0x5c3a34, s: [1, .8, 1], w: .1 }); for (let i = 0; i < 12; i++) { const a = i * 2.4, q = .3 + (i % 4) * .14; d.add(sph(.11 + (i % 3) * .03, 8, 6), { c: i & 1 ? 0xb8845c : 0x84543f, p: [Math.cos(a) * q, .56 - q * .5, Math.sin(a) * q], w: .05 }); } d.add(sph(.2, 16, 12), { c: 0x4c4458, p: [0, .66, .06], s: [1, 1.05, 1] }); d.add(sph(.06, 10, 8), { c: 0xf0909c, p: [0, .7, .28] }); for (const s of [1, -1]) { d.add(sph(.1, 10, 8), { c: 0xf0909c, p: [s * .26, .56, .2], s: [.8, .5, 1.2] }); d.add(cap(.014, .05, 5), { m: 'gloss', c: 0x1c1420, p: [s * .08, .78, .22], r: [0, 0, PI / 2 + s * .3] }); } } hill.bake();
  const chime = new Part(); pad(chime, 0x7c5c94); chime.add(cyl(.05, .07, 2.5, 9), { m: 'wood', c: 0x9c6c4c, p: [-.6, 1.25, 0] }); chime.add(taper([[-.6, 2.4, 0], [-.2, 2.7, 0], [.14, 2.56, 0]], () => .05, 10, 7), { m: 'wood', c: 0x9c6c4c }); { const d = chime.part('disc', [.14, 2.5, 0]); d.add(cyl(.42, .42, .07, 24), { m: 'wood', c: 0xe8b878, p: [0, -.3, 0] }); d.add(lathe([[0, .3], [.42, 0]], 18), { m: 'cloth', c: 0xe86a50, p: [0, -.26, 0] }); for (let i = 0; i < 6; i++) { const a = i * 1.05, l = .7 + (i % 3) * .2; d.add(cyl(.012, .012, .3, 4), { m: 'thread', c: 0xfff0d0, p: [Math.cos(a) * .32, -.44, Math.sin(a) * .32] }); d.add(cyl(.055, .055, l, 10), { m: 'brass', c: i & 1 ? 0xf8d080 : 0xd8e4ec, p: [Math.cos(a) * .32, -.58 - l / 2, Math.sin(a) * .32] }); } d.add(sph(.12, 12, 9), { m: 'wood', c: 0xc8784c, p: [0, -.98, 0] }); d.add(ext(shape([[-.16, 0], [0, .14], [.16, 0], [0, -.34]]), .03, .01), { m: 'paper', c: 0x58b8b0, p: [0, -1.5, 0] }); } chime.bake();
  const warm = new Part(); pad(warm, 0xc89858); { const d = warm.part('disc', [0, .04, 0]); d.add(sph(.66, 24, 16), { m: 'gloss', c: 0xd8a070, c2: 0x8c5444, p: [0, .24, 0], s: [1.1, .55, .95], w: .06 }); d.add(sph(.4, 20, 14), { m: 'gloss', c: 0xe8b884, c2: 0xa86c50, p: [.1, .66, -.04], s: [1.1, .6, 1], w: .05 }); for (let i = 0; i < 5; i++) { const a = -.8 + i * .4; d.add(tube([[Math.sin(a) * .3, .66 + Math.cos(a) * .22, .26], [Math.sin(a) * .38, .76 + Math.cos(a) * .24, .2]], .018, 3, 4), { m: 'glow', c: 0xffc860, ao: 0 }); } for (const [x, z] of [[-.5, .3], [.52, .34], [-.3, -.5]]) d.add(sph(.13, 10, 8), { m: 'gloss', c: 0xb87c5c, p: [x, .1, z], s: [1.2, .6, 1] }); d.part('heat', [0, .3, 0]).add(tor(.7, .03, 34, 5), { m: 'glow', c: 0xffb850, r: [PI / 2, 0, 0], ao: 0 }); } warm.bake();
  // ---- what stands along the way in: a puffball, a singing bowl, a neon sign, a standing stone, a moon rock
  const ball = new Part(); pad(ball, 0x4c8c6c); { const d = ball.part('disc', [0, .05, 0]); d.add(sph(.52, 26, 20), { c: 0xf4e8d8, c2: 0xa88cc8, p: [0, .52, 0], s: [1, .94, 1] }); for (let i = 0; i < 18; i++) { const y = 1 - (i + .5) / 18 * 1.6, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4; d.add(sph(.06 + (i % 3) * .02, 8, 6), { c: 0xffb860, p: [Math.cos(a) * q * .5, .52 + y * .48, Math.sin(a) * q * .5] }); } d.add(tor(.1, .035, 14, 6), { c: 0xc89058, p: [0, 1.01, 0], r: [PI / 2, 0, 0] }); for (const [x, z, s] of [[.5, .3, .2], [-.46, .36, .15]]) d.add(sph(s, 14, 10), { c: 0xf4e8d8, c2: 0xa88cc8, p: [x, s * .9, z] }); } ball.bake();
  const bowl = new Part(); pad(bowl, 0x9c5440); { const d = bowl.part('disc', [0, .05, 0]); d.add(sph(.6, 24, 10, 0, TAU, 0, PI / 2), { m: 'cloth', c: 0xe88c40, c2: 0xa84c38, s: [1, .3, 1] }); d.add(lathe([[0, .2], [.3, .2], [.54, .42], [.62, .74], [.56, .76], [.46, .46], [.24, .3], [0, .3]], 34), { m: 'brass', c: 0xf4c468 }); d.add(tor(.59, .035, 36, 7), { m: 'brass', c: 0xffe4a0, p: [0, .75, 0], r: [PI / 2, 0, 0] }); d.add(cap(.06, .6, 9), { m: 'wood', c: 0x8c4c38, p: [.5, .95, .1], r: [0, 0, -.9] }); d.part('heat', [0, .8, 0]).add(tor(.5, .02, 34, 5), { m: 'glow', c: 0xffe0a0, r: [PI / 2, 0, 0], ao: 0 }); } bowl.bake();
  const sign = new Part(); pad(sign, 0x54487c); sign.add(cyl(.07, .1, 1.2, 10), { m: 'steel', c: 0x8c88a8, p: [0, .6, 0] }); { const d = sign.part('disc', [0, 1.5, 0]); d.add(box(1.15, .86, .16, .07), { m: 'gloss', c: 0x2c2048 }); d.add(tube([[-.44, -.3, .11], [-.44, .3, .11], [.44, .3, .11], [.44, -.3, .11]].map((q) => q), .03, 40, 6, true), { m: 'glow', c: 0xffb040, ao: 0 }); d.add(taper([[-.2, 0, .12], [.06, 0, .12]], () => .045, 5, 7), { m: 'glow', c: 0xfff0c0, ao: 0 }); d.add(ext(new THREE.Shape([[0, .15], [.22, 0], [0, -.15]].map((q) => new THREE.Vector2(...q))), .03, .015), { m: 'glow', c: 0xfff0c0, p: [.04, 0, .1], ao: 0 }); } sign.bake();
  const menhir = new Part(); pad(menhir, 0x54786c); { const d = menhir.part('disc', [0, .04, 0]); d.add(taper([[0, 0, 0], [.05, .8, 0], [-.03, 1.5, 0], [0, 1.95, 0]], (t) => .46 - t * .16 - (t > .85 ? (t - .85) * 1.2 : 0), 16, 9), { c: 0xb8aec4, c2: 0x5c5478, w: .12 }); for (const [y, r] of [[1.15, .2], [1.15, .11], [.6, .13]]) d.add(tor(r, .025, 20, 5), { m: 'glow', c: 0xffc060, p: [.02, y, .4 - y * .05], ao: 0 }); for (const [x, z] of [[-.5, .2], [.46, .3]]) d.add(sph(.18, 10, 8), { c: 0x9c94b0, c2: 0x5c5478, p: [x, .1, z], s: [1.2, .7, 1] }); } menhir.bake();
  const moonrock = new Part(); pad(moonrock, 0x5c6498); { const d = moonrock.part('disc', [0, .1, 0]); d.add(sph(.6, 13, 9), { m: 'gloss', c: 0xe0dcec, c2: 0x7c78a8, p: [0, .6, 0], s: [1.05, .9, .95], flat: true, w: .1 }); for (const [a, y, r] of [[.3, .7, .16], [1.5, .5, .12], [-.8, .86, .1], [2.8, .6, .14]]) d.add(tor(r, .04, 14, 6), { m: 'gloss', c: 0xb0a8cc, p: [Math.sin(a) * .56, y, Math.cos(a) * .52], r: [0, a, 0] }); for (const [a, y] of [[.9, .9], [-.3, .4], [2, .85]]) d.add(lathe([[0, .24], [.07, 0], [0, 0]], 6), { m: 'glow', c: 0xffd070, p: [Math.sin(a) * .5, y, Math.cos(a) * .48], r: [.7, a, 0], ao: 0 }); } moonrock.bake();
  const HOME = { puffball: 1, bowl: 1, sign: 1, menhir: 1, moonrock: 1, squeaky: 1, pot: 1, molehill: 1, chime: 1, stone: 1 };
  const KINDS = { puffball: ball, bowl, sign, menhir, moonrock, squeaky: duck, pot, molehill: hill, chime, stone: warm, button: btn, pincushion: pin, weight, prism, drum, drift, bag, blocks: tower }, FOR = { fold: 'weight', beam: 'prism', guard: 'drum', tilt: 'drift', swing: 'bag', roll: 'blocks', fetch: 'squeaky', hunt: 'pot', burrow: 'molehill', squawk: 'chime', tail: 'stone', spear: 'puffball', palms: 'bowl', phone: 'sign', giant: 'menhir', star: 'moonrock' }, SIZE = { puffball: .8, bowl: .8, sign: .8, menhir: .85, moonrock: .8, squeaky: .8, pot: .75, molehill: .8, chime: .75, stone: .8, bag: .75, blocks: .85, drift: .95 };
  const views = new Map(), pool = {}; for (const k in KINDS) pool[k] = []; let stamp = 0;
  const make = (kind) => { const f = pool[kind].pop(); if (f) { f.g.visible = true; f.grow = 0; return f; } const mats = {}, parts = {}, g = KINDS[kind].spawn((k) => (mats[k] ||= makeMaterial(k)), parts); scene.add(g); if (mats.glass) { mats.glass.opacity = .3; g.traverse((o) => { if (o.material === mats.glass) { o.castShadow = false; o.renderOrder = 4; } }); } return { g, parts, mats: Object.values(mats).filter((m) => m.emissive), kind, grow: 0, lit: 0, prick: 0 }; };
  const drop = (v) => { v.g.visible = false; pool[v.kind].push(v); };
  return {
    clear() { for (const v of views.values()) drop(v); views.clear(); },
    group(uid) { return views.get(uid)?.g; },
    /** Build this kit's own things ahead of time, so that they are compiled with everything else. */
    warm(kit) { const k = FOR[kit]; if (k && !pool[k].length) drop(make(k)); },
    prick(uid) { const v = views.get(uid); if (v) v.prick = 1; },
    update(state, dt, time) {
      stamp++;
      for (const p of state.props || []) {
        const kind = KINDS[p.kind] ? p.kind : 'button'; let v = views.get(p.uid); if (!v) { v = make(kind); views.set(p.uid, v); } v.stamp = stamp; v.grow = damp(v.grow, 1, 7, dt); v.lit = damp(v.lit, p.stitched ? 1 : 0, 10, dt);
        v.g.rotation.set(0, 0, 0); v.g.position.set(p.x, p.y || 0, p.z); v.g.scale.setScalar(v.grow * (kind !== 'pincushion' ? clamp((p.radius || .7) / (SIZE[kind] || .7), .7, 1.4) : 1)); if (v.prick > 0) { const q = v.prick * v.prick * Math.cos((1 - v.prick) * 9); v.g.scale.x *= 1 + q * .14; v.g.scale.z *= 1 + q * .14; v.g.scale.y *= 1 - q * .4; v.prick = Math.max(0, v.prick - dt * 4.6); } const d = v.parts.disc, t = time * 1.6 + p.uid;
        if (kind === 'button') { d.rotation.set(.3 + Math.sin(t) * .05 - v.lit * .1, 0, Math.cos(t * .8) * .05); d.position.y = .27 + Math.sin(t) * .025; }
        else if (kind === 'weight') v.parts.heart.rotation.y = time * .5 + p.uid;
        else if (kind === 'prism') { const q = p.lit || 0; d.rotation.y = time * .35 + p.uid; v.parts.heart.scale.set(1 + q * .9, 1, 1 + q * .9); }
        else if (kind === 'drum') { const b = p.beat || 0; d.scale.set(1 + b * .1, 1 - b * .16, 1 + b * .1); v.parts.skin.position.y = .66 - Math.abs(Math.sin(b * 9)) * b * .05; for (const [n, o] of [['sl', 0], ['sr', 1.6]]) { const s = v.parts[n]; s.position.y = .73 + Math.abs(Math.sin(b * 9 + o)) * b * .35; s.rotation.x = Math.sin(b * 11 + o) * b * .7; } }
        else if (HOME[kind]) { // goes off, lies low, and comes back when it is ready again
          const off = p.empty > 0, back = off ? clamp(1 - p.empty / 6, 0, 1) : 1, bang = off ? clamp((p.empty - 5.4) / .6, 0, 1) : 0; v.full = damp(v.full ?? 1, off ? .45 + back * .3 : 1, off ? 9 : 6, dt); const s = v.full, b = Math.sin(bang * 16) * bang;
          if (kind === 'chime' || kind === 'sign') { d.rotation.set(Math.sin(t * 1.3) * .06 + b * .7, 0, Math.sin(t) * .06 + b * .5); d.scale.setScalar(.8 + s * .2); }
          else { d.scale.set(s * (1 - b * .2), s * (1 + b * .35 + Math.sin(t * 1.4) * .015), s * (1 - b * .2)); d.rotation.z = kind === 'squeaky' ? Math.sin(t) * .05 + b * .4 : b * .15; if (kind === 'moonrock') { d.position.y = .16 + Math.sin(t) * .09 + b * .5; d.rotation.y = t * .3; } if (v.parts.heat) { const q = 1 + ((time * .4 + p.uid * .3) % 1) * .35; v.parts.heat.scale.setScalar(q); v.parts.heat.visible = !off; } }
          for (const m of v.mats) m.color?.setScalar(.45 + .55 * s);
        }
        else if (kind === 'bag') { d.rotation.z = Math.sin(t) * .03; d.scale.set(1 + Math.sin(t * 1.3) * .012, 1 - Math.sin(t * 1.3) * .015, 1 + Math.sin(t * 1.3) * .012); }
        else if (kind === 'blocks') { // knocked flying, then stacked up again one at a time as `empty` runs out
          for (let i = 0; i < 5; i++) { const s = v.parts[`k${i}`], [x, y, z, r] = TOWER[i], away = p.empty > 0 && p.empty > 2.6 - i * .5; s.k = away ? Math.max(0, (s.k ?? 1) - dt * 2.6) : Math.min(1, (s.k ?? 1) + dt * 3.2); s.visible = s.k > .01; const q = 1 - s.k, hop = away ? Math.sin(q * PI * .8) * .9 : q * 1.4, o = away ? q * 1.7 : 0; s.position.set(x + (x + .1) * o * 2, y + hop, z + z * o * 2 + o * .3); s.rotation.set(away ? q * 5 : 0, r + q * 2, away ? q * 3 : 0); s.scale.setScalar(Math.min(1, s.k * 2.2)); } }
        else if (kind === 'drift') { const back = p.empty > 0 ? Math.max(0, 1 - p.empty / 7) * .35 : 1; v.full = damp(v.full ?? 1, back, p.empty > 6.5 ? 16 : 5, dt); d.scale.set(.3 + .7 * Math.sqrt(Math.max(.01, v.full)), Math.max(.04, v.full), .3 + .7 * Math.sqrt(Math.max(.01, v.full))); }
        else { d.scale.set(1 + Math.sin(t * 1.4) * .02, 1 + Math.sin(t * 1.4 + 2) * .03, 1 + Math.sin(t * 1.4) * .02); }
        const glint = Math.pow(Math.max(0, Math.sin(time * 1.1 + p.uid)), 24) * .3 + v.lit * .3 + U.uDark.value * .22 + ((p.beat || 0) + (p.lit || 0)) * .2; for (const m of v.mats) m.emissive.setRGB(glint, glint * .62, glint * .22);
      }
      for (const [id, v] of views) if (v.stamp !== stamp) { drop(v); views.delete(id); }
    },
  };
}

// ---------------------------------------------------------------- pickups
export function createPickups(scene) {
  const heart = new Part(), h = new THREE.Shape(); h.moveTo(0, -.5); h.bezierCurveTo(-.95, .1, -.5, .78, 0, .34); h.bezierCurveTo(.5, .78, .95, .1, 0, -.5); heart.add(ext(h, .16, .12, 16), { c: 0xf0a08c, w: .02 }); heart.stitch(Array.from({ length: 17 }, (_, i) => { const p = h.getPoint(i / 16.01); return [p.x * .82, p.y * .82, .21]; }), 16, { c: 0xfff2dc, len: .06, w: .018 });
  const spool = new Part(); for (const y of [-.32, .32]) spool.add(cyl(.32, .32, .1, 20), { m: 'wood', c: 0xc99a68, p: [0, y, 0] }); spool.add(cyl(.25, .25, .56, 18), { m: 'thread', c: 0xffa62b }); for (let i = 0; i < 6; i++) spool.add(tor(.255, .035, 18, 5), { m: 'thread', c: 0xffb84a, p: [0, -.22 + i * .088, 0], r: [PI / 2, 0, 0] });
  const mk = () => { const m = {}; return (k) => { if (!m[k]) { m[k] = makeMaterial(k); m[k].emissive?.set(0xffb060); m[k].emissiveIntensity = .22; } return m[k]; }; };
  const H = inst(scene, heart, 16, mk()), SP = inst(scene, spool, 16, mk()), bead = new Part(); bead.add(sph(.17, 14, 10), { m: 'gloss', c: 0xffffff, ao: 0 }); bead.add(tor(.075, .035, 12, 6), { m: 'gloss', c: 0xffffff, p: [0, .15, 0], r: [PI / 2, 0, 0], ao: 0 });
  const B = inst(scene, bead, 160, (k) => { const m = makeMaterial(k); m.roughness = .08; m.emissive.set(0x7fb8c8); m.emissiveIntensity = .22; return m; }), TINT = [0x8fd0d8, 0xc4a8e6, 0xf0d089, 0x9ad8b0, 0xf0b8c4].map((c) => new THREE.Color(c));
  return {
    clear() { for (const m of [...H, ...SP, ...B]) m.count = 0; },
    update(state, time) {
      let a = 0, b = 0, c = 0;
      for (const p of state.pickups) { const t = time * 2 + p.uid * 1.7;
        if (p.kind === 'bead') { if (c >= 160) continue; M.compose(P.set(p.x, .24 + Math.abs(Math.sin(t * 1.3)) * .16, p.z), Q.setFromEuler(E.set(t * .5, t * .3, .6)), S.setScalar(1)); for (const m of B) { m.setMatrixAt(c, M); m.setColorAt(c, TINT[p.uid % 5]); } c++; }
        else { const sp = p.kind === 'spool', i = sp ? b : a; if (i >= 16) continue; M.compose(P.set(p.x, .75 + Math.sin(t) * .12, p.z), Q.setFromEuler(E.set(-.35, sp ? t * .6 : Math.sin(t * .7) * .5, sp ? .35 : 0)), S.setScalar(sp ? 1 : .82 + Math.sin(t * 2) * .04)); for (const m of sp ? SP : H) m.setMatrixAt(i, M); if (sp) b++; else a++; } }
      for (const m of H) { m.count = a; m.instanceMatrix.needsUpdate = true; } for (const m of SP) { m.count = b; m.instanceMatrix.needsUpdate = true; } for (const m of B) { m.count = c; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    },
  };
}

// ---------------------------------------------------------------- the dream's rule, made visible
export function createRules(scene) {
  const decal = new THREE.Mesh(flat(), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    uniforms: { uMode: { value: 0 }, uR: { value: 1 }, uK: { value: 0 }, uTime: U.uTime, uDir: { value: new THREE.Vector2(0, 1) } },
    vertexShader: 'varying vec2 vP; void main(){ vP=position.xz*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`varying vec2 vP; uniform float uMode,uR,uK,uTime; uniform vec2 uDir;
      float n2(vec2 p){ return sin(p.x*2.1+sin(p.y*1.7))*sin(p.y*2.3+sin(p.x*1.3)); }
      void main(){ float r=length(vP), a=atan(vP.y,vP.x); vec3 c=vec3(0.); float al=0.;
        if(uMode<.5){ // ink
          float e=.86+.055*sin(a*7.+1.)+.045*sin(a*13.+uTime*.2)+.03*sin(a*23.); float d=r-e; float body=1.-smoothstep(-.015,.012,d);
          float dry=smoothstep(-.10,-.0,d)*body; float pool=n2(vP*3.+uTime*.12); c=mix(vec3(.030,.034,.115),vec3(.012,.014,.05),dry); c+=vec3(.10,.12,.24)*smoothstep(.55,.95,pool)*.5; al=body*(.80+.12*dry);
          for(int i=0;i<9;i++){ float k=float(i); vec2 q=vec2(cos(k*2.4+.3),sin(k*2.4+.3))*(.95+.045*mod(k,3.)); float s=1.-smoothstep(.018,.03,length(vP-q)-.012*mod(k,2.)); al=max(al,s*.85); c=mix(c,vec3(.03,.034,.11),s); }
        } else if(uMode<1.5){ // moon-shadow
          float rs=r*1.; float core=1.-smoothstep(.40,1.,rs); vec2 m=vP-vec2(.17,-.1); float cres=(1.-smoothstep(.60,.63,r))*smoothstep(.55,.60,length(m)); float sw=smoothstep(.55,1.,sin(a*3.+r*9.+uTime*1.7))*smoothstep(1.,.6,r)*smoothstep(.62,.72,r);
          float rim=smoothstep(.03,.0,abs(r-.635)); c=vec3(.02,.02,.07); al=core*.72; c=mix(c,vec3(.74,.76,1.),clamp(cres*.45+rim*.7+sw*.5,0.,1.)); al=max(al,max(max(cres*.5,rim*.8),sw*.42));
        } else if(uMode<2.5){ // tide direction, stitched chevrons
          vec2 n=vec2(-uDir.y,uDir.x); float u=dot(vP,uDir)*uR, v=dot(vP,n)*uR; float row=u*.42-uTime*2.6; float cx=abs(fract(v*.25+.5)-.5)*4.; float ch=fract(row+cx*.30); float s=smoothstep(.16,.10,abs(ch-.5))*smoothstep(1.5,1.2,cx); c=vec3(.93,.98,.96); al=s*.55*smoothstep(1.,.82,r);
        } else { // the tune about to catch: rings of the comb close in
          float k=fract(r*3.-uTime*-2.2); float s=smoothstep(.10,.04,abs(k-.5)); c=vec3(1.,.82,.5); al=s*.34*smoothstep(1.,.85,r); }
        al*=uK; if(al<.004) discard; gl_FragColor=vec4(c,al); ${tones} }`,
  })); decal.renderOrder = 3; decal.visible = false; scene.add(decal);
  // folded paper wave, three crests deep
  const n = 26, V = [], T = []; for (let i = 0; i <= n; i++) { const x = i / n - .5, z = (i & 1 ? .55 : -.1), k = 1 + .22 * Math.sin(i * 1.9), b = i * 4; V.push([x, 0, z - 1.3], [x, .85 * k, z * .6 - .25], [x, 1.35 * k, z * .6 + .5], [x, .72 * k, z * .6 + .85]); if (i) for (let j = 0; j < 3; j++) { const a = b + j, c = b - 4 + j; T.push([c, a, a + 1], [c, a + 1, c + 1]); } }
  const wp = new Part(); wp.add(fold(V, T), { m: 'paper', c: 0xf2f3e8, c2: 0x6fa3b2, ao: .3 }); wp.bake(); const wm = makeMaterial('paper'); wm.transparent = true; wm.opacity = .8; wm.depthWrite = false; // telegraphs stay readable through it
  const wave = new THREE.InstancedMesh(wp.meshes[0].geo, wm, 3); wave.castShadow = true; wave.frustumCulled = false; wave.visible = false; scene.add(wave);
  // limelight: a soft ring on the boards and a faint shaft of dusty air
  const spotM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { uK: { value: 0 }, uLit: { value: 0 }, uTime: U.uTime }, vertexShader: 'varying vec2 v; void main(){ v=position.xz*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float uK,uLit,uTime; void main(){ float r=length(v)*1.08,a=atan(v.y,v.x); float e=smoothstep(.055,.0,abs(r-.985)); float st=smoothstep(.36,.42,abs(fract(a*4.774+uTime*.12)-.5))*smoothstep(.02,.012,abs(r-.86)); float al=(e*.5+st*.55+smoothstep(1.,.1,r)*(.07+uLit*.5))*uK; if(al<.003) discard; gl_FragColor=vec4(vec3(1.,.80,.44)*al,al); }` });
  const spot = new THREE.Mesh(flat(), spotM); spot.renderOrder = 2; spot.visible = false; scene.add(spot);
  const beamG = new THREE.CylinderGeometry(.16, 1, 1, 40, 1, true); beamG.translate(0, .5, 0); const beamM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending, uniforms: spotM.uniforms, vertexShader: 'varying float h; varying vec3 n,w; void main(){ h=position.y; vec4 q=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); w=normalize(-q.xyz); gl_Position=projectionMatrix*q; }', fragmentShader: 'varying float h; varying vec3 n,w; uniform float uK,uLit; void main(){ float f=abs(dot(normalize(n),normalize(w))); float a=pow(f,1.5)*(1.-h)*smoothstep(0.,.05,h)*(.10+uLit*.22)*uK; gl_FragColor=vec4(vec3(1.,.82,.5)*a,a); }' });
  const beam = new THREE.Mesh(beamG, beamM); beam.renderOrder = 9; beam.visible = false; scene.add(beam);
  let k = 0, mode = -1, act = 0, dark = 0, lime = 0;
  return {
    clear() { decal.visible = wave.visible = spot.visible = beam.visible = false; lime = 0; U.uSpot.value.w = 0; k = 0; act = 0; dark = 0; U.uDark.value = 0; U.uCold.value = 0; },
    update(state, dt, time, lit = 0, menu = false) {
      const r = state.rule || {}, a = state.layout.arenas[state.arena] || state.layout.arenas[0], id = r.id, on = r.active, warn = r.warn, u = decal.material.uniforms;
      act = on ? act + dt : 0;
      dark = damp(dark, id === 'dark' ? (on ? 1 : warn ? .28 + .16 * Math.sin(time * 23) : 0) : 0, on ? 5 : 7, dt); U.uDark.value = dark < .004 ? 0 : dark; U.uCold.value = damp(U.uCold.value, id === 'beat' && on ? 1 : 0, 14, dt);
      const star = menu && state.dream === 'theatre'; lime = star ? .55 : damp(lime, id === 'spot' && on ? 1 : 0, 3.5, dt); if (lime < .004) lime = 0; const us = U.uSpot.value; us.w = lime; spot.visible = beam.visible = lime > 0;
      if (lime) { if (star) { us.x = state.player.x; us.y = state.player.z; us.z = 2.7; } else if (id === 'spot') { us.x = r.x; us.y = r.z; us.z = r.radius || 3.8; } spotM.uniforms.uK.value = lime; spotM.uniforms.uLit.value = lit; spot.position.set(us.x, .04, us.y); spot.scale.setScalar(us.z * 2.16); beam.position.set(us.x, .05, us.y); beam.scale.set(us.z, 30, us.z); beam.rotation.set(-.42, 0, 0); }
      let want = 0, m = mode;
      if (id === 'ink' && (on || warn)) { m = 0; want = 1; } else if (id === 'pull' && on) { m = 1; want = 1; } else if (id === 'tide' && (on || warn)) { m = 2; want = 1; } else if (id === 'beat' && warn) { m = 3; want = 1; }
      if (m !== mode && want) { k = 0; mode = m; } k = damp(k, want, want ? 9 : 5, dt); decal.visible = k > .01; if (decal.visible) { u.uK.value = k; u.uMode.value = mode; let R = 1;
        if (mode === 0) { R = on ? (r.radius || .1) / .86 : .55 + .2 * Math.sin(time * 14); decal.position.set(r.x || 0, .034, r.z || 0); if (!want) R = decal.scale.x / 2; } else if (mode === 1) { R = (r.radius || 3.4) * 1.55; decal.position.set(r.x || 0, .034, r.z || 0); } else { R = a.radius; decal.position.set(a.x, .034, a.z); u.uDir.value.set(r.dx || 0, r.dz || 1); }
        decal.scale.set(R * 2, 1, R * 2); u.uR.value = R; }
      const showW = id === 'tide' && on; wave.visible = showW; if (showW) { const q = clamp(act / 2, 0, 1), ang = Math.atan2(r.dx, r.dz), R = a.radius; let c = 0; for (let i = 0; i < 3; i++) { const s = lerp(-R - 3, R + 9, q) - i * 3.6; if (Math.abs(s) > R - .4) continue; const w = 2 * Math.sqrt(R * R - s * s), up = smooth(0, 3.5, R - Math.abs(s)) * (1 - i * .16); wave.setMatrixAt(c++, M.compose(P.set(a.x + r.dx * s, -.05, a.z + r.dz * s), Q.setFromEuler(E.set(0, ang, 0)), S.set(w, Math.max(.05, up * (.68 + .07 * Math.sin(time * 9 + i))), 1.25))); } wave.count = c; wave.instanceMatrix.needsUpdate = true; }
    },
  };
}
