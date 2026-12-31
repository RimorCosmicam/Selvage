// What the five animals do, made visible: a ball and where it will land, eyes in the dark, a moving mound, a voice, a tail.
// Reads `state.kit` and tolerates any part of it being absent. Everything here is warm: red belongs to what hurts.
import * as THREE from 'three';
import { U, clamp, damp, lerp, smooth } from './shared.js';
import { Part, makeMaterial, sph, tor, tube, taper, cap } from './build.js';
import { Rope } from './thread.js';
import { MIND_KITS, MIND_EVENTS } from './mindkits.js';
import { SHIFT_KITS, SHIFT_EVENTS } from './shiftkits.js';
import { TIDE_KITS, TIDE_EVENTS } from './tidekits.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos, R = Math.random;
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Euler(), K0 = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0);
const TONES = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const VERT = 'varying vec2 v; void main(){ v=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
/** A flat mark. v runs -1..1; uS is its half size in metres, `r` the distance from the middle, `e` metres in from the edge of the round. */
export function mark(scene, frag, extra = {}, order = 3) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uA: { value: 0 }, uT: { value: 0 }, uS: { value: 1 }, uTime: U.uTime, uC: { value: new THREE.Color(0xffb84a) }, ...extra }, vertexShader: VERT,
    fragmentShader: `varying vec2 v; uniform float uA,uT,uTime,uS; uniform vec3 uC; ${Object.entries(extra).map(([k, u]) => `uniform ${typeof u.value === 'number' ? 'float' : 'vec2'} ${k};`).join('')} void main(){ float r=length(v), e=(1.-r)*uS, a=0.; vec3 c=uC; ${frag} if(a*uA<.004) discard; gl_FragColor=vec4(c,a*uA);${TONES}}` }));
  m.renderOrder = order; m.visible = false; m.frustumCulled = false; scene.add(m); m.u = m.material.uniforms; return m;
}
export const place = (m, x, z, ry, s, a, y = .06) => { m.visible = a > .01; if (!m.visible) return; m.position.set(x, y, z); m.rotation.y = ry; m.scale.set(s, 1, s); m.u.uS.value = s; m.u.uA.value = a; };
export const solo = (scene, build, own) => { const p = new Part(), mats = {}, parts = {}; build(p); p.bake(); const g = p.spawn((k) => (mats[k] ||= makeMaterial(k, own)), parts); g.visible = false; scene.add(g); return { g, parts, mats }; };

// ---------------------------------------------------------------- shared: rings and fans that open and are gone
function createWaves(scene) {
  const RING = 'float k=1.-pow(1.-uT,3.); float d=(k-r)*uS; float edge=smoothstep(.42*(1.-uT)+.05,.0,abs(d)); a=max(edge,smoothstep(0.,k*.9,r)*step(r,k)*.32)*(1.-uT)*step(r,1.);';
  const FAN = 'float g=abs(atan(v.x,v.y)); float side=smoothstep(uArc,uArc-.10,g); float k=.18+uT*.86; float w=0.; for(int i=0;i<4;i++){ float at=k-float(i)*.17; w=max(w,smoothstep(.055,.02,abs(r-at-sin(g*22.+float(i))*.012*uBig))*step(.06,at)*(1.-float(i)*.2)); } a=(w+step(r,k)*.20*smoothstep(.0,.9,r/k))*side*step(r,1.)*(1.-uT*uT);';
  const rings = Array.from({ length: 12 }, () => ({ m: mark(scene, RING, {}, 5), t: 1, d: 1 })), fans = Array.from({ length: 6 }, () => ({ m: mark(scene, FAN, { uArc: { value: 1 }, uBig: { value: 0 } }, 5), t: 1, d: 1 })); let i = 0, j = 0;
  return {
    ring(x, z, s, c, d = .4, a = 1) { const o = rings[i++ % 12]; Object.assign(o, { x, z, s, t: 0, d, a }); o.m.u.uC.value.set(c); },
    fan(x, z, ry, s, arc, c, d = .34, big = 0) { const o = fans[j++ % 6]; Object.assign(o, { x, z, ry, s, t: 0, d, a: .95 }); o.m.u.uC.value.set(c); o.m.u.uArc.value = arc >= 6 ? 4 : arc / 2; o.m.u.uBig.value = big; },
    clear() { for (const o of [...rings, ...fans]) { o.t = 1; o.m.visible = false; } },
    update(dt) { for (const o of [...rings, ...fans]) { if (o.t >= 1) { o.m.visible = false; continue; } o.t = Math.min(1, o.t + dt / o.d); o.m.u.uT.value = o.t; place(o.m, o.x, o.z, o.ry || 0, o.s, o.a); } },
  };
}

// ---------------------------------------------------------------- the ball
function createFetch(scene, waves) {
  const ball = (p) => { p.add(sph(.36, 26, 20), { c: 0xf08a2c, c2: 0xd8661f, w: .012 }); const seam = (o) => Array.from({ length: 41 }, (_, i) => { const t = i / 40 * TAU, a = .44 * S(2 * t); return [C(t) * C(a) * .365, S(a) * .365 * o, S(t) * C(a) * .365]; }); p.add(tube(seam(1.5), .02, 60, 6, true), { m: 'thread', c: 0xfff2d4 }); };
  const balls = Array.from({ length: 4 }, () => solo(scene, ball)), shades = balls.map(() => mark(scene, 'a=smoothstep(1.,.2,r)*.5; c=vec3(.06,.02,.08);', {}, 3));
  const land = mark(scene, `float close=mix(1.,.40,uT); float ring=smoothstep(.12,.05,abs(r-close)*uS); float core=smoothstep(.10,.04,abs(r-.40)*uS); float pads=0.; vec2 q=v*2.7; pads=max(pads,smoothstep(.36,.30,length((q-vec2(0.,.22))*vec2(1.,1.2)))); for(int i=0;i<4;i++){ float g=(float(i)-1.5)*.52; pads=max(pads,smoothstep(.17,.12,length(q-vec2(sin(g),-cos(g))*.60))); } a=max(max(ring,core),max(pads*.85,step(r,.40)*.30+step(r,close)*.10)); c=mix(uC,vec3(1.,.95,.78),smoothstep(.7,1.,uT)*(.5+.5*sin(uTime*30.)));`, {}, 4);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, .62, 5, 22, 1, true).translate(0, 2.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying float h; void main(){ h=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float h; uniform float k; void main(){ gl_FragColor=vec4(vec3(1.,.6,.2)*pow(1.-h,2.)*.55*k,1.); }' })); beam.visible = false; scene.add(beam);
  const tails = balls.map(() => { const r = new Rope(14, new THREE.MeshBasicMaterial({ color: 0xffb04a, transparent: true, opacity: .5, depthWrite: false })); r.mesh.castShadow = false; scene.add(r.mesh); return { r, pts: [] }; });
  const spin = balls.map(() => new THREE.Quaternion()), was = balls.map(() => new THREE.Vector3());
  return {
    clear() { for (const b of balls) b.g.visible = false; for (const s of shades) s.visible = false; for (const t of tails) { t.r.mesh.visible = false; t.pts.length = 0; } land.visible = beam.visible = false; },
    event(e) {
      if (e.type === 'bonk') waves.ring(e.x, e.z, 1 + (e.radius || 1) * .7, (e.power || 1) > 2 ? 0xffe08a : 0xffc070, .26);
      else if (e.type === 'catch') { waves.ring(e.x, e.z, 1.7 + e.streak * .32, 0xffcf6a, .45); if (e.streak > 2) waves.ring(e.x, e.z, 1.1 + e.streak * .2, 0xffffff, .3); }
      else if (e.type === 'gooddog') { waves.ring(e.x, e.z, e.radius, 0xffa83c, .5); waves.ring(e.x, e.z, e.radius * .7, 0xfff0c4, .4); }
      else if (e.type === 'bark') { waves.fan(e.x, e.z, 0, e.radius, 6.29, 0xffe2a0, .42, 1); waves.ring(e.x, e.z, e.radius, 0xffa83c, .4); } else if (e.type === 'again') waves.ring(e.x, e.z, 1.6, 0xffffff, .3); else if (e.type === 'missed') waves.ring(e.x, e.z, .9, 0xb8a898, .4, .7);
    },
    update(k, state, dt, time, on) {
      const list = on && k ? [k.ball, ...(k.spare || [])].filter(Boolean) : [];
      balls.forEach((o, i) => {
        const b = list[i], T = tails[i]; o.g.visible = !!b; shades[i].visible = !!b; if (!b) { T.pts.length = 0; T.r.mesh.visible = false; return; }
        const s = (b.size || 1) * (1 + (b.extra ? 0 : (k.streak || 0) * .06)), y = b.state === 'down' ? .36 * s : Math.max(.36 * s, b.y); P.set(b.x, y, b.z); V.copy(P).sub(was[i]); const l = Math.hypot(V.x, V.z); if (l > .001 && l < 4) spin[i].premultiply(Q.setFromAxisAngle(E.set(0, 0, 0) && new THREE.Vector3(V.z / l, 0, -V.x / l), l / (.36 * s))); if (l > 4) T.pts.length = 0; was[i].copy(P);
        o.g.position.copy(P); o.g.quaternion.copy(spin[i]); o.g.scale.setScalar(s * (b.extra ? .85 : 1.15)); const hot = clamp((k.streak || 0) / 5, 0, 1); for (const m of Object.values(o.mats)) m.emissive?.setRGB(.10 + hot * .55, .045 + hot * .24, .01 + hot * .03); place(shades[i], b.x, b.z, 0, .62 * s * (1 - clamp(y / 9, 0, .5)), .9, .045);
        T.pts.unshift([b.x, y, b.z]); if (T.pts.length > 12) T.pts.pop(); const n = b.state === 'out' ? T.pts.length : 0; for (let j = 0; j < n; j++) T.r.p.set(T.pts[j], j * 3); T.r.skin(n, .13 * s + hot * .12); T.r.mesh.material.opacity = .34 + hot * .3;
      });
      const b = on && k?.ball, up = b && b.state === 'up'; if (up) { land.u.uT.value = b.t; land.u.uC.value.set(0xffb03a); place(land, b.tx, b.tz, 0, 1.75, 1); } else if (b && b.state === 'down') { land.u.uT.value = 1; land.u.uC.value.set(0xc8b8a8); place(land, b.x, b.z, 0, 1.3, .7); } else land.visible = false; beam.visible = !!up; if (up) { beam.position.set(b.tx, 0, b.tz); beam.material.uniforms.k.value = .5 + b.t * .7; }
    },
  };
}

// ---------------------------------------------------------------- eyes in the dark
const numeral = (n) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = 'rgba(30,20,44,.9)'; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill(); g.strokeStyle = '#ffc654'; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke(); g.fillStyle = '#fff0c0'; g.font = 'bold 76px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 64, 69); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
function createHunt(scene, waves) {
  const dusk = mark(scene, 'a=smoothstep(.12,1.,r)*step(r,1.)*.62; c=vec3(.05,.03,.13);', {}, 6), aim = mark(scene, `float sl=smoothstep(.13+.05*sin(uTime*3.),.05,abs(v.x)/(1.02-min(1.,abs(v.y)))); a=max(smoothstep(.12,.05,e)*step(r,1.),max(sl*step(abs(v.y),.62)*.95,step(r,1.)*.18)); c=mix(uC,vec3(.10,.05,.10),sl*step(abs(v.y),.62));`, {}, 7);
  const tags = Array.from({ length: 9 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); s.renderOrder = 20; s.visible = false; scene.add(s); return s; }), tex = [];
  const string = new Rope(80, new THREE.MeshBasicMaterial({ color: 0xffc654, transparent: true, opacity: .85, depthWrite: false })); string.mesh.castShadow = false; string.mesh.renderOrder = 7; scene.add(string.mesh);
  const claw = Array.from({ length: 10 }, () => ({ m: mark(scene, 'float k=0.; for(int i=0;i<3;i++){ float o=(float(i)-1.)*.36; float bend=v.y*v.y*.22; float w=.10*(1.-abs(v.y)); k=max(k,smoothstep(w,w*.35,abs(v.x-o-bend))*step(abs(v.y),smoothstep(0.,.35,uT)*2.-1.+step(.35,uT))); } a=k*(1.-smoothstep(.45,1.,uT)); c=mix(vec3(1.,.98,.88),uC,smoothstep(.1,.7,uT));', {}, 12), t: 1 })); for (const q of claw) { q.m.material.depthTest = false; } let ci = 0;
  const dash = new Rope(22, new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: .5, depthWrite: false })); dash.mesh.castShadow = false; scene.add(dash.mesh); const path = []; let dark = 0;
  const slash = (x, z, ry, s) => { const q = claw[ci++ % 10]; Object.assign(q, { x, z, ry, s, t: 0 }); };
  return {
    clear() { dusk.visible = aim.visible = string.mesh.visible = dash.mesh.visible = false; for (const s of tags) s.visible = false; for (const q of claw) { q.t = 1; q.m.visible = false; } path.length = 0; dark = 0; },
    event(e) {
      if (e.type === 'eyes') waves.ring(e.x, e.z, 1.3, 0xffd46a, .3); else if (e.type === 'claw') { slash(e.x, e.z, e.n * 1.9 + .5, 1.15 + Math.min(6, e.n) * .2 + (e.last ? .5 : 0)); waves.ring(e.x, e.z, 1 + e.n * .22, e.last ? 0xffffff : 0xffc654, .28); }
      else if (e.type === 'swipe') slash(e.x + e.dx * 1.6, e.z + e.dz * 1.6, Math.atan2(e.dx, e.dz) + 1.2, 1.2); else if (e.type === 'bat') { waves.fan(e.x, e.z, Math.atan2(e.dx, e.dz), 3.2, 2.2, 0xffe6b0, .24); slash(e.x + e.dx * 1.7, e.z + e.dz * 1.7, Math.atan2(e.dx, e.dz) + 1.57, 1.35); }
      else if (e.type === 'smash') { waves.ring(e.x, e.z, e.radius, 0xffb060, .36); waves.ring(e.x, e.z, e.radius * .62, 0xffffff, .26); } else if (e.type === 'pounce' || e.type === 'zoomies') waves.ring(e.x, e.z, 1.7, 0xffd890, .32);
    },
    update(k, state, dt, time, on, doll, enemies) {
      const p = state.player, low = on && k?.low; dark = damp(dark, low ? 1 : 0, low ? 7 : 12, dt); place(dusk, p.x, p.z, 0, 34, dark, .05);
      if (low) { aim.u.uC.value.set(k.marks.length >= k.max ? 0xffffff : 0xffc654); place(aim, k.x, k.z, 0, .8, 1, .08); } else aim.visible = false;
      const ids = low ? k.marks : on && k?.leap ? k.leap.ids.slice(k.leap.i) : [], seen = {}, pts = []; tags.forEach((s, i) => { const e = ids[i] && state.enemies.find((q) => q.uid === ids[i]); s.visible = !!e; if (!e) return; const o = seen[e.uid] = (seen[e.uid] || 0) + 1, g = enemies?.get?.(e.uid)?.group?.position || e, n = i + 1 + (k.leap?.i || 0); tex[n] ||= numeral(n); if (s.material.map !== tex[n]) { s.material.map = tex[n]; s.material.needsUpdate = true; } s.position.set(g.x + (o - 1) * .85, 2.1 + (e.y || 0) + (e.radius || .6) * 1.3, g.z); s.scale.setScalar(1.05 + S(time * 7 + i) * .05); pts.push([g.x, g.z]); });
      if (pts.length) { let n = 0, a = [p.x, p.z]; for (const b of pts.slice(0, 9)) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let i = 0; i < 8; i++) { const t = i / 7; string.p.set([lerp(a[0], b[0], t), .5 + S(t * PI) * Math.min(2, .4 + l * .16), lerp(a[1], b[1], t)], n++ * 3); } a = b; } string.skin(n, .055); } else string.mesh.visible = false;
      if (on && k?.leap) { path.unshift([p.x, .7, p.z]); if (path.length > 20) path.pop(); } else if (path.length) path.pop(); path.forEach((q, i) => dash.p.set(q, i * 3)); dash.skin(path.length, .3);
      for (const q of claw) { if (q.t >= 1) { q.m.visible = false; continue; } q.t = Math.min(1, q.t + dt / .32); q.m.u.uT.value = q.t; q.m.u.uC.value.set(0xffb23c); place(q.m, q.x, q.z, q.ry, q.s, 1, 1.1); }
    },
  };
}

// ---------------------------------------------------------------- under the floor
function createBurrow(scene, waves) {
  const N = 260, clodP = new Part(); clodP.add(sph(.34, 9, 7), { c: 0x9c6c50, c2: 0x5c3a34, w: .05 }); clodP.bake(); const mat = makeMaterial('felt'), clods = new THREE.InstancedMesh(clodP.meshes[0].geo, mat, N); clods.frustumCulled = false; clods.castShadow = clods.receiveShadow = true; clods.count = 0; clods.visible = false; scene.add(clods); for (let i = 0; i < N; i++) clods.setColorAt(i, K0.set(0xffffff));
  const mk = (n, w, shader) => { const g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(n * 6), 3).setUsage(THREE.DynamicDrawUsage), uv = new THREE.BufferAttribute(new Float32Array(n * 4), 2).setUsage(THREE.DynamicDrawUsage), ix = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } g.setAttribute('position', pos); g.setAttribute('uv', uv); g.setIndex(ix); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uTime: U.uTime, k: { value: 1 }, g: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float uTime,k,g; void main(){ float x=abs(v.x*2.-1.); ${shader} ${TONES}}` })); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; scene.add(m); return { m, pos, uv, w, n }; };
  const trench = Array.from({ length: 6 }, () => mk(90, .78, 'float a=smoothstep(1.,.72,x); vec3 c=mix(vec3(.13,.07,.08),vec3(.34,.20,.15),smoothstep(.35,.95,x)); float ed=smoothstep(.12,.03,abs(x-.86)); float run=smoothstep(.3,.5,abs(fract(v.y*.5-uTime*1.4)-.5)); c=mix(c,vec3(1.,.72,.26),ed*g*(.55+.45*run)); gl_FragColor=vec4(c,a*k*(.82+.18*g));'));
  const lay = (T, pts) => { const n = Math.min(T.n, pts.length); let L = 0; for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], q = pts[i], dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1, w = T.w * (i === 0 || i === n - 1 ? .45 : 1); if (i) L += Math.hypot(q.x - pts[i - 1].x, q.z - pts[i - 1].z); T.pos.setXYZ(i * 2, q.x - dz / l * w, .045, q.z + dx / l * w); T.pos.setXYZ(i * 2 + 1, q.x + dz / l * w, .045, q.z - dx / l * w); T.uv.setXY(i * 2, 0, L); T.uv.setXY(i * 2 + 1, 1, L); } T.pos.needsUpdate = T.uv.needsUpdate = true; T.m.geometry.setDrawRange(0, Math.max(0, n - 1) * 6); };
  const rings = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xffb03a, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); m.renderOrder = 2; m.visible = false; scene.add(m); return { m, id: 0, n: 0 }; });
  const hump = solo(scene, (p) => { for (let i = 0; i < 16; i++) { const a = i * 2.4, q = Math.sqrt(i / 16) * .62; p.add(sph(.3 - q * .16, 10, 8), { c: i % 3 ? 0x9c6c50 : 0xb8845c, c2: 0x5c3a34, p: [C(a) * q, .24 - q * .22, S(a) * q], w: .05 }); } for (const s of [1, -1]) p.part(s > 0 ? 'el' : 'er', [s * .1, .34, -.05]).add(taper([[0, 0, 0], [s * .04, .34, -.05], [s * .03, .66, -.12]], (t) => .09 * S(t * 2.4 + .5) + .015, 9, 9), { c: 0xfbf4e8, c2: 0xdccab6, s: [1, 1, .6] }); });
  const aim = mark(scene, 'float d=smoothstep(.12,.05,abs(r-.78)*uS)*step(.5,fract(atan(v.x,v.y)*1.9099+uTime*.8)); a=max(d,step(r,.78)*.16);', {}, 4); let fall = [], over = 0;
  return {
    clear() { clods.visible = hump.g.visible = aim.visible = false; for (const t of trench) t.m.visible = false; for (const r of rings) { r.m.visible = false; r.id = 0; } fall = []; },
    event(e) {
      if (e.type === 'dive') waves.ring(e.x, e.z, 1.4, 0xd8a878, .3); else if (e.type === 'ringed') waves.ring(e.x, e.z, 2.2, 0xffc040, .5); else if (e.type === 'popOut') { waves.ring(e.x, e.z, e.radius, 0xffd08a, .4); waves.ring(e.x, e.z, e.radius * .6, 0xffffff, .28); }
      else if (e.type === 'collapse') { fall = (e.digs || []).slice(0, 6).map((d) => ({ pts: d.pts.map((q) => ({ x: q.x, z: q.z })), ring: d.ring })); over = 0; for (const d of fall) for (let i = 0; i < d.pts.length; i += 4) waves.ring(d.pts[i].x, d.pts[i].z, 1.5, i & 4 ? 0xffb03a : 0xffe0a0, .34); }
    },
    update(k, state, dt, time, on) {
      const p = state.player, digs = on && k ? k.digs || [] : []; let n = 0; const put = (x, y, z, s, a) => { if (n < N) clods.setMatrixAt(n++, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(a, a * 2, a * 3)), V.set(s, s * .8, s))); };
      trench.forEach((T, i) => { const d = digs[digs.length - 1 - i]; T.m.visible = !!d && d.pts.length > 1; if (!T.m.visible) return; lay(T, d.pts); T.m.material.uniforms.g.value = d.ring ? 1 : .32; T.m.material.uniforms.k.value = 1; });
      for (const d of digs) for (let i = 0; i < d.pts.length; i++) { const q = d.pts[i], a = d.pts[i - 1] || d.pts[i + 1] || q, l = Math.hypot(q.x - a.x, q.z - a.z) || 1, s = i & 1 ? 1 : -1, j = S(i * 7.3 + q.x * 3) * .16; put(q.x - (q.z - a.z) / l * s * (.86 + j), .1, q.z + (q.x - a.x) / l * s * (.86 + j), .62 + S(i * 5.1) * .22, i * 1.7); }
      if (fall.length) { over += dt / .7; const q = clamp(over, 0, 1); if (q >= 1) fall = []; for (const d of fall) d.pts.forEach((o, i) => { for (const s of [1, -1]) { const u = clamp(q * 1.25 - (i % 5) * .04, 0, 1); put(o.x + S(i * 3.1) * s * (.4 + u * 1.2), S(u * PI) * (1.5 + (i % 3) * .5), o.z + C(i * 2.3) * s * (.4 + u * 1.2), (1 - u) * 1.1 + .1, i + u * 6); } }); }
      clods.count = n; clods.visible = n > 0; if (n) clods.instanceMatrix.needsUpdate = true;
      const closed = digs.filter((d) => d.ring); rings.forEach((r, i) => { const d = closed[i]; r.m.visible = !!d; if (!d) { r.id = 0; return; } if (r.id !== d.uid || r.n !== d.ring.length) { r.id = d.uid; r.n = d.ring.length; const sh = new THREE.Shape(d.ring.map((q) => new THREE.Vector2(q.x, -q.z))); r.m.geometry.dispose(); r.m.geometry = new THREE.ShapeGeometry(sh).rotateX(-PI / 2); r.m.position.y = .035; } r.m.material.opacity = .2 + S(time * 6) * .07; });
      const under = on && k?.under; hump.g.visible = !!under; if (under) { hump.g.position.set(p.x, 0, p.z); hump.g.rotation.y = p.facing; hump.g.scale.setScalar(1.18 + S(time * 21) * .05); hump.parts.el.rotation.x = hump.parts.er.rotation.x = -.5 + S(time * 14) * .1; place(aim, p.x, p.z, 0, (1.6 + .9 * clamp((k.dug || 0) / 9, 0, 1)) / .78, .9); } else aim.visible = false;
    },
  };
}

// ---------------------------------------------------------------- the voice
function createSquawk(scene, waves) {
  const beat = mark(scene, 'float R0=.36; float at=mix(1.,R0,uT); float w=smoothstep(.10,.04,abs(r-at)*uS); float g=smoothstep(uW*.64+.05,uW*.64,abs(r-R0)); a=max(w*.95,g*.45*step(r,1.)); c=mix(uC,vec3(1.,.98,.85),max(uHit,w*.4)); a=max(a,uHit*step(r,R0+.04)*.45);', { uW: { value: .1 }, uHit: { value: 0 } }, 4);
  const COL = [0xffd9a0, 0xffc060, 0xffa040, 0xff8850, 0xfff0a0], bubble = { ch: { charge: 'M', shot: 'S', slam: 'O', swing: 'C' } }, tags = {}; const icon = (what) => (tags[what] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 160; const g = c.getContext('2d'); g.fillStyle = '#fff6e2'; g.strokeStyle = '#3a2440'; g.lineWidth = 7; g.beginPath(); g.ellipse(80, 68, 66, 52, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(52, 108); g.lineTo(38, 146); g.lineTo(80, 118); g.fillStyle = '#fff6e2'; g.fill(); g.stroke(); g.fillRect(50, 98, 34, 16); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 11; g.strokeStyle = '#e06a2c'; g.beginPath(); if (what === 'charge') { for (const x of [48, 78]) { g.moveTo(x, 44); g.lineTo(x + 26, 68); g.lineTo(x, 92); } } else if (what === 'shot') { for (const y of [48, 68, 88]) { g.moveTo(46, y); g.lineTo(y === 68 ? 114 : 98, y); } } else if (what === 'slam') { g.ellipse(80, 68, 34, 24, 0, 0, 7); g.moveTo(88, 68); g.arc(80, 68, 8, 0, 7); } else { g.arc(66, 68, 38, -1.1, 1.1); g.moveTo(74, 68); g.arc(60, 68, 14, -1.1, 1.1); } g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })()); void bubble;
  const says = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false })); s.renderOrder = 21; s.visible = false; scene.add(s); return s; }); let hit = 0, pop = 0;
  return {
    clear() { beat.visible = false; for (const s of says) s.visible = false; hit = pop = 0; },
    event(e) {
      if (e.type === 'squawk') { const n = clamp(e.streak || 0, 0, 4); waves.fan(e.x, e.z, Math.atan2(e.dx, e.dz), e.range, e.arc, e.on ? COL[n] : 0xe8dcc8, e.on ? .4 : .26, n); if (e.on) hit = 1; if (n >= 4) { waves.ring(e.x, e.z, e.range, 0xff9a3c, .5); waves.ring(e.x, e.z, e.range * .7, 0xffffff, .4); } }
      else if (e.type === 'learned') { waves.ring(e.x, e.z, 1.2, 0xfff0c0, .4); pop = 1; } else if (e.type === 'said') { waves.ring(e.x, e.z, e.radius, 0xffa040, .5); waves.ring(e.x, e.z, e.radius * .66, 0xfff4c8, .36); } else if (e.type === 'say') { waves.ring(e.x, e.z, e.what === 'flap' ? 3 : 1.8, 0xffd890, .34); if (e.what === 'charge') waves.fan(e.x, e.z, Math.atan2(e.dx, e.dz), 8, .5, 0xffb050, .4, 2); }
    },
    update(k, state, dt, time, on) {
      const p = state.player; hit = Math.max(0, hit - dt * 4); pop = Math.max(0, pop - dt * 3); const b = on && k && k.beat != null && state.fighting; if (b) { beat.u.uT.value = clamp(k.beat / k.gap, 0, 1.25); beat.u.uW.value = k.early / k.gap; beat.u.uHit.value = Math.abs(k.beat - k.gap) <= k.early ? 1 : hit * .6; beat.u.uC.value.set(COL[clamp(k.streak || 0, 0, 4)]); place(beat, p.x, p.z, 0, 2.7, 1); } else beat.visible = false;
      says.forEach((s, i) => { const w = on && state.fighting && k?.heard?.[i]; s.visible = !!w; if (!w) return; const t = icon(w); if (s.material.map !== t) { s.material.map = t; s.material.needsUpdate = true; } s.position.set(p.x + 1.15 + i * 1.3, 2.7 + S(time * 2.4 + i) * .06, p.z); s.scale.setScalar((1.35 + pop * .5) * (k.cd > 0 ? .8 : 1)); s.material.opacity = k.cd > 0 ? .45 : 1; });
    },
  };
}

// ---------------------------------------------------------------- the tail
function createTail(scene, waves) {
  const skin = new THREE.MeshStandardMaterial({ color: 0x6fae5c, roughness: .55, emissive: 0x1c3410 }), whip = new Rope(26, skin), blur = new Rope(26, new THREE.MeshBasicMaterial({ color: 0xc8f090, transparent: true, opacity: .4, depthWrite: false })); blur.mesh.castShadow = false; scene.add(whip.mesh, blur.mesh); const tip = new THREE.Mesh(new THREE.SphereGeometry(.24, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffb040 })); tip.visible = false; scene.add(tip);
  const reach = mark(scene, 'float g=abs(atan(v.x,v.y)); float front=smoothstep(uArc+.05,uArc-.05,g); float band=step(1.-uEdge/uS,r)*step(r,1.); float rim=smoothstep(.10,.04,e)*step(r,1.); a=band*(.10+.34*front)+rim*(.25+.7*front); c=mix(uC,vec3(1.,.92,.6),rim);', { uArc: { value: .5 }, uEdge: { value: 1.2 } }, 3);
  const drops = Array.from({ length: 4 }, () => ({ ...solo(scene, (p) => { let t = p.part('w0', [0, .2, -.9]); for (let i = 0; i < 6; i++) { const r = .25 - i * .032; t.add(cap(r, .34, 12), { c: i & 1 ? 0x4c8c4c : 0x7cb860, c2: 0x3c6c44, p: [0, 0, .17], r: [PI / 2, 0, 0] }); if (i < 5) { t.add(taper([[0, r, .17], [0, r + .16, .1]], (u) => .06 * (1 - u) + .01, 4, 5), { c: 0xf08a2c }); t = t.part(`w${i + 1}`, [0, 0, .36]); } } p.add(tor(.17, .06, 14, 7), { m: 'cloth', c: 0xf08a2c, p: [0, .2, -.94] }); }), m: mark(scene, 'a=max(smoothstep(.12,.05,e)*step(r,1.)*(.6+.4*sin(uTime*(6.+uT*22.))),step(r,uT)*.24+step(r,1.)*.08);', {}, 3) }));
  let q = null;
  return {
    clear() { whip.mesh.visible = blur.mesh.visible = tip.visible = reach.visible = false; for (const d of drops) d.g.visible = d.m.visible = false; q = null; },
    event(e) {
      if (e.type === 'crack') { q = { ...e, t: 0 }; if (e.tips) { waves.ring(e.tx, e.tz, 1.35 + e.run * .16, 0xffd860, .32); waves.ring(e.tx, e.tz, .9, 0xffffff, .22); } if (e.arc > 6) waves.ring(e.x, e.z, e.reach, 0xffb050, .4); }
      else if (e.type === 'thunder') waves.ring(e.x, e.z, e.radius, 0xc8e8ff, .4); else if (e.type === 'tailBurst') { waves.ring(e.x, e.z, e.radius, 0xffa840, .45); waves.ring(e.x, e.z, e.radius * .65, 0xe8ffb0, .36); } else if (e.type === 'grown') waves.ring(e.x, e.z, 1.7, 0xb8f080, .5); else if (e.type === 'dropTail') waves.ring(e.x, e.z, 1.2, 0xb8f080, .3);
    },
    update(k, state, dt, time, on) {
      const p = state.player, whole = on && (k?.grown ?? 1) >= 1; if (on && k && state.fighting) { reach.u.uEdge.value = k.edge || 1.2; reach.u.uC.value.set((k.run || 0) > 2 ? 0xffb040 : 0xe8d070); place(reach, p.x, p.z, Math.atan2(p.aimX, p.aimZ), k.reach || 5, whole ? .75 : .2, .05); } else reach.visible = false;
      if (q) { q.t += dt / .24; if (q.t >= 1 || !on) q = null; }
      whip.mesh.visible = blur.mesh.visible = tip.visible = false;
      if (q) { const a = Math.atan2(q.dx, q.dz), w = q.arc > 6 ? PI : q.arc * .5, u = smooth(0, .5, q.t), out = smooth(0, .28, q.t) * (1 - smooth(.62, 1, q.t)), lead = lerp(-w - .5, w + .15, u); const run = (r, lag, w0) => { for (let i = 0; i < 26; i++) { const s = i / 25, g = a + lead - (1 - u) * s * s * 1.5 - lag * s, d = q.reach * s * out; r.p.set([p.x + S(g) * d, .5 + S(s * PI) * .5 * out + s * .25, p.z + C(g) * d], i * 3); } r.skin(26, w0); }; run(blur, .42, .15); run(whip, 0, .13); blur.mesh.material.opacity = .42 * out; const T = whip.p; tip.visible = out > .1; tip.position.set(T[75], T[76], T[77]); tip.scale.setScalar(q.tips ? 1.5 : 1); }
      drops.forEach((o, i) => { const d = on && k?.drops?.[i]; o.g.visible = !!d; if (!d) { o.m.visible = false; return; } const t = clamp(d.t / d.life, 0, 1), s = 1 + (d.long || 0) * .1 + t * .25 + (t > .75 ? S(time * 40) * .08 : 0); o.g.position.set(d.x, .02 + Math.abs(S(d.t * 9)) * .12, d.z); o.g.rotation.y = d.t * 1.6 + i; o.g.scale.setScalar(s * 1.2); for (let j = 0; j < 6; j++) o.parts[`w${j}`].rotation.y = S(d.t * 17 - j * .9) * (.42 + t * .2); o.m.u.uT.value = t; o.m.u.uC.value.set(0xffb03a); place(o.m, d.x, d.z, 0, d.radius, .9); });
    },
  };
}

export function createPetKits(scene) {
  const waves = createWaves(scene), kits = { fetch: createFetch(scene, waves), hunt: createHunt(scene, waves), burrow: createBurrow(scene, waves), squawk: createSquawk(scene, waves), tail: createTail(scene, waves) }, MINE = {}; for (const k in MIND_KITS) { kits[k] = MIND_KITS[k](scene, waves); for (const n of MIND_EVENTS[k].split(' ')) MINE[n] = k; } for (const k in SHIFT_KITS) { kits[k] = SHIFT_KITS[k](scene, waves); for (const n of SHIFT_EVENTS[k].split(' ')) MINE[n] = k; } for (const k in TIDE_KITS) { kits[k] = TIDE_KITS[k](scene, waves); for (const n of TIDE_EVENTS[k].split(' ')) MINE[n] = k; } for (const [k, list] of Object.entries({ fetch: 'bonk catch gooddog bark again missed', hunt: 'eyes claw swipe bat smash pounce zoomies', burrow: 'dive ringed popOut collapse', squawk: 'squawk learned say said', tail: 'crack thunder tailBurst grown dropTail' })) for (const n of list.split(' ')) MINE[n] = k;
  let was = '';
  return {
    clear() { waves.clear(); for (const k in kits) kits[k].clear(); },
    event(e) { const k = e.type === 'plop' ? (was === 'ring' ? 'ring' : 'cast') : MINE[e.type]; if (k) kits[k].event(e); else if (e.type === 'goOff') waves.ring(e.x, e.z, e.radius || 3, 0xffc060, .45); },
    update(state, dt, time, id, doll, enemies) { if (was && was !== id) kits[was]?.clear(); was = id; kits[id]?.update(state.kit, state, dt, time, true, doll, enemies); waves.update(dt); },
  };
}
void R; void UP;
