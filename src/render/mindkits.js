// What the five travellers do, made visible: a spear and a spirit jaguar, petals, a picture, the fists of a giant, a small star.
// Reads `state.kit` and tolerates any part of it being absent. Warm gold is always theirs, whatever colour the world has gone.
import * as THREE from 'three';
import { U, clamp, damp, lerp, smooth } from './shared.js';
import { material, sph, cap, taper, tor, lathe, box } from './build.js';
import { Rope } from './thread.js';
import { toolPart } from './dolls.js';
import { mark, place, solo } from './petkits.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos;
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Euler(), UP = new THREE.Vector3(0, 1, 0);
const TONES = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
/** Light with a shape: bright at the rim, nearly nothing in the middle. */
const spirit = (a, b) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: U.uTime, uA: { value: 1 }, a: { value: new THREE.Color(a) }, b: { value: new THREE.Color(b) } }, vertexShader: 'varying vec3 n,e,w; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-m.xyz); w=position; gl_Position=projectionMatrix*m; }',
  fragmentShader: `varying vec3 n,e,w; uniform float uTime,uA; uniform vec3 a,b; void main(){ float f=pow(1.-abs(dot(normalize(n),normalize(e))),1.6); float s=.5+.5*sin(w.z*9.+w.y*7.-uTime*9.); gl_FragColor=vec4(mix(a,b,f)*(.75+f*.9+s*.15),(.30+f*.65)*uA);${TONES}}` });

// ---------------------------------------------------------------- the spear, and what leaps to it
function createSpear(scene, waves) {
  const line = mark(scene, 'float x=abs(v.x); float run=smoothstep(.25,.5,abs(fract(v.y*uS*.55-uTime*1.6)-.5)); a=(smoothstep(.9,.4,x)*.22+smoothstep(.34,.12,x)*.55*run)*smoothstep(1.,.92,abs(v.y)); c=mix(uC,vec3(1.,.97,.8),run*.4);', {}, 3), spot = mark(scene, 'float k=smoothstep(.12,.04,abs(r-.86)*uS); float t=atan(v.x,v.y); float pet=smoothstep(.1,.0,abs(r-.52-.14*sin(t*4.+uTime*1.5))); a=max(k,pet*.75)+step(r,.86)*.14;', {}, 3);
  const rakes = Array.from({ length: 8 }, () => ({ m: mark(scene, 'float k=0.; for(int i=0;i<4;i++){ float o=(float(i)-1.5)*.42; float w=.13*(1.-v.y*v.y); k=max(k,smoothstep(w,w*.3,abs(v.x-o-v.y*v.y*.14))*step(v.y,uT*4.-1.)); } a=k*(1.-smoothstep(.35,1.,uT)); c=mix(vec3(1.,.98,.86),uC,smoothstep(.05,.6,uT));', {}, 12), t: 1 })); let ri = 0;
  const cats = Array.from({ length: 3 }, () => { const mats = [spirit(0xff8a20, 0xffe08a), new THREE.MeshBasicMaterial({ color: 0xfff6c8 })], o = solo(scene, (p) => {
    const b = p.part('body'); b.add(taper([[0, .02, -.75], [0, .1, -.3], [0, .06, .3], [0, .16, .72]], (t) => .27 + S(t * PI) * .06 + (t > .7 ? .04 : 0), 18, 16)); b.add(sph(.29, 18, 14), { p: [0, .28, .98], s: [1, .9, 1] }); b.add(sph(.16, 12, 9), { p: [0, .18, 1.2], s: [1, .75, 1] }); for (const s of [1, -1]) { b.add(sph(.1, 10, 8), { p: [s * .2, .52, .9], s: [1, 1, .5] }); b.add(sph(.045, 8, 6), { m: 'glow', c: 0xffffff, p: [s * .12, .36, 1.21] }); }
    for (let i = 0; i < 16; i++) { const a = (i % 5 - 2) * .55, z = -.6 + i * .085; b.add(tor(.055, .016, 9, 4), { m: 'glow', c: 0xffffff, p: [S(a) * .31, .1 + C(a) * .3, z], r: [PI / 2 - a * .2, 0, -a] }); }
    for (const [n, x, z] of [['fl', .17, .6], ['fr', -.17, .6], ['bl', .17, -.6], ['br', -.17, -.6]]) p.part(n, [x, .02, z]).add(taper([[0, 0, 0], [0, -.28, .05], [0, -.52, .02]], (t) => .12 - t * .04, 8, 10)).add(sph(.11, 10, 8), { p: [0, -.55, .06], s: [1, .7, 1.3] }); p.part('tail', [0, .1, -.75]).add(taper([[0, 0, 0], [0, .1, -.4], [0, .4, -.75], [0, .62, -.7]], (t) => .075 - t * .02, 14, 8)); }, {}); o.g.traverse((m) => { if (m.isMesh) { m.material = m.material.isMeshBasicMaterial ? mats[1] : mats[0]; m.castShadow = false; m.renderOrder = 8; } }); return { ...o, mats, t: 1, path: null }; });
  const trail = new Rope(22, new THREE.MeshBasicMaterial({ color: 0xffb040, transparent: true, opacity: .4, depthWrite: false })); trail.mesh.castShadow = false; scene.add(trail.mesh); const pts = [];
  const spears = {}; let shown = null, chain = 0;
  const gait = (o, u) => { const w = u * PI * 2.2, f = S(w); o.parts.fl.rotation.x = o.parts.fr.rotation.x = -1.1 * f - .4; o.parts.bl.rotation.x = o.parts.br.rotation.x = 1.1 * f + .4; o.parts.fr.rotation.x += .2; o.parts.br.rotation.x -= .2; o.parts.tail.rotation.x = -.3 + S(w + 1) * .3; o.g.rotation.x = C(u * PI) * -.32; };
  const run = (o, x, y, z, ry, u, s, a) => { o.g.visible = a > .02; if (!o.g.visible) return; o.g.position.set(x, y, z); o.g.rotation.set(0, ry, 0, 'YXZ'); gait(o, u); o.g.scale.setScalar(s); o.mats[0].uniforms.uA.value = a; };
  return {
    clear() { line.visible = spot.visible = trail.mesh.visible = false; pts.length = 0; for (const o of cats) { o.g.visible = false; o.t = 1; } for (const k in spears) spears[k].visible = false; for (const q of rakes) { q.t = 1; q.m.visible = false; } },
    event(e) {
      if (e.type === 'planted') { waves.ring(e.x, e.z, 1.5, 0xffd070, .3); } else if (e.type === 'thornring') { waves.ring(e.x, e.z, e.radius, 0xb8f080, .45); waves.ring(e.x, e.z, e.radius * .6, 0xffe09a, .3); }
      else if (e.type === 'jaguar') { chain = e.chain || 0; const d = Math.hypot(e.x2 - e.x, e.z2 - e.z) || 1, ry = Math.atan2(e.x2 - e.x, e.z2 - e.z); for (let i = 0; i < Math.min(4, 1 + d / 2.4); i++) { const u = (i + .6) / Math.min(4.6, 1.6 + d / 2.4), q = rakes[ri++ % 8]; Object.assign(q, { x: lerp(e.x, e.x2, u), z: lerp(e.z, e.z2, u), ry: ry + (i & 1 ? .35 : -.35), s: 1.25 + chain * .13, t: -i * .12 }); } waves.ring(e.x, e.z, 1.4, 0xffd890, .3); const list = e.ghost ? [2] : e.wild ? [1, 2] : []; list.forEach((n, i) => { const o = cats[n]; o.t = 0; o.path = { ...e, off: e.ghost ? 0 : i ? 1.5 : -1.5, ry }; }); }
      else if (e.type === 'jaguarLand') { waves.ring(e.x, e.z, e.radius || 2.1, 0xffb040, .4); waves.ring(e.x, e.z, (e.radius || 2.1) * .6, 0xffffff, .26); } else if (e.type === 'catSwipe') { waves.fan(e.x, e.z, 0, e.radius, 6.29, 0xffc860, .26); for (let i = 0; i < 2; i++) Object.assign(rakes[ri++ % 8], { x: e.x + S(i * PI) * 1.2, z: e.z + C(i * PI) * 1.2, ry: i * PI + .8, s: 1.3, t: 0 }); }
    },
    update(k, state, dt, time, on) {
      const p = state.player, q = on ? k?.spear : null, id = state.needleId; if (shown && shown !== id) spears[shown].visible = false; if (!spears[id]) { const t = toolPart(id); if (t) { spears[id] = t.spawn((m) => material(m), {}); scene.add(spears[id]); } } shown = spears[id] ? id : null; const o = spears[id];
      if (o) { o.visible = !!q && !(k.leap && k.leap.t > .9); if (q) { o.scale.setScalar(1.7); if (q.state === 'stand') { const w = S(q.t * 34) * Math.exp(-q.t * 7) * .22; o.position.set(q.x, 1.15, q.z); o.rotation.set(PI - PI / 2 - .3 + w, Math.atan2(q.dx, q.dz), 0, 'YXZ'); } else { o.position.set(q.x, .95, q.z); o.rotation.set(0, Math.atan2(q.dx, q.dz), time * 9, 'YXZ'); } } }
      const st = q?.state === 'stand'; if (st) { spot.u.uC.value.set(0xffbe50); place(spot, q.x, q.z, 0, 2.1 + S(time * 5) * .06, .9); const dx = q.x - p.x, dz = q.z - p.z, l = Math.hypot(dx, dz); line.u.uC.value.set(0xffa838); line.visible = l > 1.4 && !k.leap; if (line.visible) { line.position.set(p.x + dx / 2, .055, p.z + dz / 2); line.rotation.y = Math.atan2(dx, dz); line.scale.set(.62, 1, l / 2); line.u.uS.value = l / 2; line.u.uA.value = .8; } } else spot.visible = line.visible = false;
      const L = on && k?.leap, main = cats[0]; if (L) { const u = clamp(Math.hypot(p.x - L.fx, p.z - L.fz) / Math.max(.1, L.d), 0, 1); run(main, p.x, .62 + S(u * PI) * .75, p.z, Math.atan2(L.tx - L.fx, L.tz - L.fz), u, 1.3 + (k.chain || 0) * .1, 1); pts.unshift([p.x, .7 + S(u * PI) * .7, p.z]); if (pts.length > 20) pts.pop(); } else { main.g.visible = false; if (pts.length) { pts.pop(); pts.pop(); } } pts.forEach((v, i) => trail.p.set(v, i * 3)); trail.skin(pts.length, .34);
      for (const o of cats.slice(1)) { if (o.t >= 1 || !o.path) { o.g.visible = false; continue; } o.t = Math.min(1, o.t + dt / .34); const e = o.path, sx = C(e.ry) * e.off, sz = -S(e.ry) * e.off; run(o, lerp(e.x, e.x2, o.t) + sx, .62 + S(o.t * PI) * .7, lerp(e.z, e.z2, o.t) + sz, e.ry, o.t, 1.05, .8 * (1 - smooth(.75, 1, o.t))); }
      for (const q of rakes) { if (q.t >= 1) { q.m.visible = false; continue; } q.t = Math.min(1, q.t + dt / .36); if (q.t < 0) { q.m.visible = false; continue; } q.m.u.uT.value = q.t; q.m.u.uC.value.set(0xff9a28); place(q.m, q.x, q.z, q.ry, q.s, 1, .09); }
    },
  };
}

// ---------------------------------------------------------------- petals
function createPalms(scene, waves) {
  const N = 260, geo = new THREE.SphereGeometry(.5, 10, 6).scale(.52, .14, 1).translate(0, 0, .5), petals = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .7, emissive: 0x7a4a2a }), N); petals.frustumCulled = false; petals.count = 0; petals.visible = false; scene.add(petals); for (let i = 0; i < N; i++) petals.setColorAt(i, new THREE.Color(0xffffff)); const K = [0xffb86c, 0xffe0a0, 0xffd0c0].map((c) => new THREE.Color(c)), FULL = [0xffd040, 0xfff6c8, 0xffa040].map((c) => new THREE.Color(c));
  const halo = Array.from({ length: 10 }, () => mark(scene, 'float t=atan(v.x,v.y); float p=.72+.2*abs(sin(t*4.+uTime)); a=smoothstep(.09,.02,abs(r-p))*.95+step(r,p)*.24; c=mix(uC,vec3(1.),.3+.3*sin(uTime*8.));', {}, 4)), hand = mark(scene, 'float a0=0.; vec2 q=v*vec2(1.,-1.); a0=smoothstep(.46,.38,length((q-vec2(0.,.28))*vec2(1.,1.05))); for(int i=0;i<4;i++){ float x=(float(i)-1.5)*.23; float h=.62-abs(float(i)-1.4)*.09; vec2 g=q-vec2(x,clamp(q.y,-h,.1)); a0=max(a0,smoothstep(.13,.08,length(g))); } vec2 th=q-vec2(.42,.2)-vec2(.5,-.62)*clamp(dot(q-vec2(.42,.2),vec2(.62,-.78)),0.,.32); a0=max(a0,smoothstep(.13,.08,length(th))); a=a0*(1.-smoothstep(.3,1.,uT))*.85;', {}, 6), hands = Array.from({ length: 6 }, (_, i) => { if (!i) return { m: hand, t: 1 }; const m = new THREE.Mesh(hand.geometry, hand.material.clone()); m.material.uniforms.uTime = U.uTime; m.u = m.material.uniforms; m.renderOrder = 6; m.visible = false; m.frustumCulled = false; scene.add(m); return { m, t: 1 }; }); let hi = 0, burst = [];
  return {
    clear() { petals.visible = false; burst = []; for (const h of [...halo, ...hands.map((q) => q.m)]) h.visible = false; for (const h of hands) h.t = 1; },
    event(e) {
      if (e.type === 'palm') { const ry = Math.atan2(e.dx, e.dz); if (e.all) waves.fan(e.x, e.z, 0, e.range, 6.29, 0xffe0a0, .32); else waves.fan(e.x, e.z, ry, e.range, e.arc, 0xffd890, .24); const h = hands[hi++ % 6]; Object.assign(h, { x: e.x, z: e.z, dx: e.dx, dz: e.dz, ry, d: e.range, side: e.side || 1, t: 0 }); }
      else if (e.type === 'bloom') waves.ring(e.x, e.z, 1.7, 0xffe080, .4); else if (e.type === 'brushed') waves.ring(e.x, e.z, 1, 0xffffff, .25);
      else if (e.type === 'handsJoin') { waves.ring(e.x, e.z, e.count ? 3.2 : 2.7, 0xffffff, .42); waves.ring(e.x, e.z, e.count ? 2 : 1.7, 0xffc860, .3); } else if (e.type === 'rippling') waves.ring(e.x, e.z, e.radius || 3, 0xffd8a0, .5); else if (e.type === 'passOn') { waves.ring(e.x2 ?? e.x, e.z2 ?? e.z, 1.3, 0xffd8a0, .35); }
      else if (e.type === 'letGo') { const n = Math.min(12, 3 + (e.n || 1)); waves.ring(e.x, e.z, (e.full ? 2.7 : 1.5) + (e.n || 1) * .08, e.full ? 0xffd040 : 0xffb870, .4); if (e.full) waves.ring(e.x, e.z, 1.8, 0xffffff, .28); for (let i = 0; i < n; i++) burst.push({ x: e.x, z: e.z, a: i / n * TAU + n, t: 0, f: !!e.full, v: 2.2 + (i % 3) }); if (burst.length > 120) burst.splice(0, burst.length - 120); }
    },
    update(k, state, dt, time, on, doll, enemies) {
      let n = 0, h = 0; const put = (x, y, z, ry, tilt, s, c) => { if (n >= N) return; petals.setMatrixAt(n, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(-tilt, ry, 0, 'YXZ')), V.setScalar(s))); petals.setColorAt(n++, c); };
      if (on) for (const e of state.enemies) { if (!(e.flower > 0)) continue; const g = enemies?.get?.(e.uid)?.group?.position || e, full = e.flower >= (k?.full || 6), m = k?.full || 6, r = Math.max(.42, (e.radius || .6) * .55), y = (e._def?.boss ? 4.4 : 1.55 + (e.radius || .6) * 1.1) + (e.y || 0) + S(time * 2 + e.uid) * .06, sp = time * (full ? 2.2 : .5) + e.uid; for (let i = 0; i < Math.min(e.flower, 14); i++) { const a = sp + i / m * TAU, lay = i >= m ? .6 : 1; put(g.x + S(a) * r * .1, y + (lay < 1 ? .1 : 0), g.z + C(a) * r * .1, a, full ? .28 : .7, r * 1.45 * lay * (full ? 1.18 + S(time * 9) * .06 : 1), (full ? FULL : K)[i % 3]); } if (full && h < 10) { halo[h].u.uC.value.set(0xffc840); place(halo[h++], g.x, g.z, 0, (e.radius || .6) + .75, .9); } }
      for (; h < 10; h++) halo[h].visible = false;
      burst = burst.filter((b) => (b.t += dt / .75) < 1); for (const b of burst) { const q = 1 - Math.pow(1 - b.t, 2.4), d = .4 + q * b.v; put(b.x + S(b.a) * d, 1.1 + S(b.t * PI) * .9 - b.t * .7, b.z + C(b.a) * d, b.a + b.t * 4, b.t * 5, .62 * (1 - b.t * b.t), (b.f ? FULL : K)[(b.v | 0) & 1]); }
      petals.count = n; petals.visible = n > 0; if (n) { petals.instanceMatrix.needsUpdate = true; petals.instanceColor.needsUpdate = true; }
      for (const o of hands) { if (o.t >= 1) { o.m.visible = false; continue; } o.t = Math.min(1, o.t + dt / .26); const d = 1 + (o.d - 1.4) * smooth(0, .5, o.t); o.m.u.uT.value = o.t; o.m.u.uC.value.set(0xfff0c0); place(o.m, o.x + o.dx * d, o.z + o.dz * d, o.ry + PI, .95, 1, .8); if (o.m.visible) o.m.scale.x *= o.side; }
    },
  };
}

// ---------------------------------------------------------------- the picture
function createPhone(scene, waves) {
  const FRAME = 'vec2 d=(1.-abs(v))*uSz; float m=min(d.x,d.y); vec2 cn=uSz-abs(v)*uSz; float corner=step(cn.x,uSz.x*.42)*step(cn.y,uSz.y*.42); float ln=smoothstep(.13,.07,m)*corner; ';
  const frame = mark(scene, `${FRAME} float third=max(smoothstep(.035,.012,abs(abs(v.x)-.333)*uSz.x),smoothstep(.035,.012,abs(abs(v.y)-.333)*uSz.y)); float sq=max(abs(v.x)*uSz.x,abs(v.y)*uSz.y); float want=mix(1.5,.55,uT); float box0=smoothstep(.07,.03,abs(sq-want))*step(.35*want,min(abs(v.x)*uSz.x,abs(v.y)*uSz.y)+.0); a=max(max(ln,third*.35),max(box0*.9,.10+.10*uT)); c=mix(uC,vec3(1.,.86,.36),step(1.,uT)*(.65+.35*sin(uTime*18.)));`, { uSz: { value: new THREE.Vector2(1, 1) } }, 5);
  const flash = mark(scene, `${FRAME} a=(1.-uT)*(1.-uT)*.85+smoothstep(.16,.06,m)*(1.-uT); c=vec3(1.,.98,.92);`, { uSz: { value: new THREE.Vector2(1, 1) } }, 9); let ft = 1;
  const pics = Array.from({ length: 5 }, () => solo(scene, (p) => { p.add(box(1.7, .06, 2, .03), { m: 'paper', c: 0xfffaf0 }); p.add(box(1.44, .03, 1.44, .02), { m: 'glow', c: 0x3a2c6a, p: [0, .035, -.14], ao: 0 }); for (const [x, z, r, c] of [[-.3, -.1, .2, 0xffc060], [.28, -.02, .16, 0x9cf0c0], [.02, -.42, .13, 0xd8a8ff]]) p.add(sph(r, 14, 9), { m: 'glow', c, p: [x, .05, z], s: [1, .16, 1], ao: 0 }); p.add(box(1.1, .014, .06, .004), { m: 'paper', c: 0x6c5c80, p: [0, .036, .8] }); })), under = pics.map(() => mark(scene, 'float k=smoothstep(.1,.04,abs(r-.94)*uS); a=max(k,step(r,uT)*.3)*step(r,1.);', {}, 4)), held = solo(scene, (p) => p.add(box(.5, .02, .6, .01), { m: 'paper', c: 0xfffaf0 }).add(box(.42, .012, .42, .008), { m: 'glow', c: 0xffc060, p: [0, .012, -.04], ao: 0 }));
  const ice = Array.from({ length: 14 }, () => mark(scene, 'vec2 q=abs(v); float m=1.-max(q.x,q.y); a=smoothstep(.0,.05,m)*smoothstep(.22,.12,m)*.95+step(0.,m)*.16; c=mix(vec3(1.,.98,.92),uC,.3);', {}, 4)); let landed = [];
  const size = (m, x, z, w, d, a, y = .07) => { m.visible = a > .01; if (!m.visible) return; m.position.set(x, y, z); m.rotation.y = 0; m.scale.set(w, 1, d); m.u.uSz.value.set(w, d); m.u.uA.value = a; };
  return {
    clear() { frame.visible = flash.visible = held.g.visible = false; ft = 1; landed = []; for (const p of pics) p.g.visible = false; for (const m of [...under, ...ice]) m.visible = false; },
    event(e) {
      if (e.type === 'snap') { ft = 0; flash.o = e; } else if (e.type === 'photoFall') { waves.ring(e.x, e.z, e.radius, 0xffd070, .42); waves.ring(e.x, e.z, e.radius * .65, 0xffffff, .3); landed.push({ x: e.x, z: e.z, r: e.radius, t: 0 }); }
      else if (e.type === 'bulb') { waves.ring(e.x, e.z, e.radius, 0xffffff, .4); if (!e.small) waves.ring(e.x, e.z, e.radius * .7, 0xffe8a0, .3); } else if (e.type === 'inFocus') waves.ring(e.x, e.z, 1.1, 0xffe070, .22);
    },
    update(k, state, dt, time, on, doll, enemies) {
      const p = state.player; if (on && k?.up) { frame.u.uT.value = clamp(k.focus, 0, 1); frame.u.uC.value.set(0xffffff); size(frame, k.x, k.z, k.w, k.d, 1); } else frame.visible = false;
      if (ft < 1) { ft = Math.min(1, ft + dt / .3); flash.u.uT.value = ft; size(flash, flash.o.x, flash.o.z, flash.o.w, flash.o.d, 1, .12); if (ft >= 1) flash.visible = false; }
      const f = (on && k?.falls) || []; landed = landed.filter((q) => (q.t += dt / .7) < 1); const all = [...f.map((q) => ({ q })), ...landed.map((q) => ({ q, d: 1 }))]; pics.forEach((o, i) => { const s = all[i]; o.g.visible = !!s; if (!s) { under[i].visible = false; return; } const q = s.q; if (s.d) { o.g.position.set(q.x, .09, q.z); o.g.rotation.set(0, .2, 0); o.g.scale.setScalar(q.r * .92 * (1 - smooth(.6, 1, q.t))); under[i].visible = false; return; } const t = clamp(q.t, 0, 1), y = 1 + S(Math.min(1, t * 1.05) * PI) * 4.6 * (1 - t * .3); o.g.position.set(lerp(q.fx, q.x, t), Math.max(.1, y * (1 - t * t * .98)), lerp(q.fz, q.z, t)); o.g.rotation.set((1 - t) * 5, .2 + (1 - t) * 3, 0); o.g.scale.setScalar(lerp(.35, q.radius * .92, t)); under[i].u.uT.value = t; under[i].u.uC.value.set(0xffc850); place(under[i], q.x, q.z, 0, q.radius, .95); });
      const n = on ? k?.album?.length || 0 : 0; held.g.visible = n > 0; if (n) { held.g.position.set(p.x + .8, 2.35 + S(time * 3) * .08, p.z); held.g.rotation.set(1.1, S(time * 1.7) * .4, .12); held.g.scale.setScalar(1.2 + Math.min(.6, k.album[0].n * .08)); }
      let j = 0; if (on) for (const e of state.enemies) if (e.snapped > 0 && j < 14) { const g = enemies?.get?.(e.uid)?.group?.position || e; ice[j].u.uC.value.set(0xffd070); place(ice[j++], g.x, g.z, 0, (e.radius || .6) + .55, Math.min(1, e.snapped * 3)); } for (; j < 14; j++) ice[j].visible = false;
    },
  };
}

// ---------------------------------------------------------------- the giant's fists (its arms are drawn with the sleeper)
function createGiant(scene, waves) {
  const under = Array.from({ length: 5 }, () => mark(scene, 'float k=smoothstep(.12,.05,e); float in0=step(r,mix(.2,1.,uT)); a=max(k*.9,in0*.34)*step(r,1.); c=mix(uC,vec3(.92,.97,1.),.35);', {}, 4)), aim = mark(scene, 'float g=smoothstep(.09,.03,abs(r-mix(1.,.62,uT))*uS); float in0=smoothstep(.1,.04,abs(r-.62)*uS)*(.6+.4*step(.5,fract(atan(v.x,v.y)*1.273+uTime*.5))); a=max(max(g,in0),uHit*step(r,.66)*.4); c=mix(uC,vec3(1.,.98,.8),uHit);', { uHit: { value: 0 } }, 4), small = solo(scene, (p) => p.add(sph(.6, 18, 14), { m: 'glow', c: 0xb8dcff })); small.mats.glow.transparent = true; small.mats.glow.opacity = .5;
  return {
    clear() { aim.visible = small.g.visible = false; for (const m of under) m.visible = false; },
    event(e) {
      if (e.type === 'fistLand') { waves.ring(e.x, e.z, e.radius * 1.1, e.big ? 0xffd860 : 0xffe4b0, e.big ? .55 : .34); if (e.big) { waves.ring(e.x, e.z, e.radius * 1.5, 0xffffff, .5); waves.ring(e.x, e.z, e.radius * .6, 0xffa840, .32); } }
      else if (e.type === 'aftershock') { waves.ring(e.x, e.z, e.radius, 0xffc060, .6); waves.ring(e.x, e.z, e.radius * .75, 0xfff0c8, .5); } else if (e.type === 'giantSweep') { waves.fan(e.x, e.z, Math.atan2(e.dx, e.dz), e.radius, 3.3, 0xe0f0ff, .42, 1); waves.fan(e.x, e.z, Math.atan2(e.dx, e.dz), e.radius * .8, 3.3, 0xffd070, .32); } else if (e.type === 'handsHigh') waves.ring(e.x, e.z, 1.8, 0xffe080, .28);
    },
    update(k, state, dt, time, on) {
      const f = (on && k?.fists) || []; let sm = null; under.forEach((m, i) => { const q = f[i]; if (!q || q.t < -.3) { m.visible = false; return; } if (q.small) sm = q; m.u.uT.value = clamp(q.t, 0, 1); m.u.uC.value.set(q.big ? 0xffd050 : 0xffc890); place(m, q.x, q.z, 0, q.r, .9); }); small.g.visible = !!sm && sm.t > 0; if (small.g.visible) { small.g.position.set(sm.x, lerp(5, .4, sm.t * sm.t), sm.z); small.g.scale.setScalar(sm.r); }
      const p = state.player, up = on && state.fighting && k?.step === 2; if (up) { const mid = k.beat * 1.5, hot = k.up >= mid - k.early && k.up <= mid + k.late ? 1 : 0; aim.u.uT.value = clamp(k.up / mid, 0, 1); aim.u.uHit.value = hot; aim.u.uC.value.set(0xffc860); place(aim, p.x, p.z, 0, 2.3, 1); } else aim.visible = false;
    },
  };
}

// ---------------------------------------------------------------- a small star
function createStar(scene, waves) {
  const ball = () => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 22), new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, c: { value: new THREE.Color() }, k: { value: 0 } }, vertexShader: 'varying vec3 p,n,e; void main(){ p=position; vec4 m=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); e=normalize(-m.xyz); gl_Position=projectionMatrix*m; }', fragmentShader: `varying vec3 p,n,e; uniform float uTime,k; uniform vec3 c; void main(){ float q=sin(p.x*7.+uTime*2.+sin(p.y*6.-uTime)*2.)*sin(p.z*8.-uTime*1.6+sin(p.x*5.)*2.); float f=dot(normalize(n),normalize(e)); vec3 o=mix(c*1.1,vec3(1.7,1.5,1.05),smoothstep(-.2,1.,q)*.6+f*.4); gl_FragColor=vec4(o*(1.1+k*.8),1.);${TONES}}` })), h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); m.visible = h.visible = false; scene.add(m, h); return { m, h, w: mark(scene, 'float t=atan(v.x,v.y); float arm=.5+.5*sin(t*3.+log(r+.05)*6.+uTime*5.); float s=smoothstep(1.,.7,r)*smoothstep(.06,.2,r); a=s*(arm*arm*.42+.10)+smoothstep(.1,.03,abs(r-.97)*uS)*.7; c=mix(uC,vec3(1.,.95,.8),arm*.35*(1.-r));', {}, 3) }; };
  let tex; const glow = () => { if (tex) return tex; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return (tex = new THREE.CanvasTexture(c)); };
  const stars = [ball(), ball()], TINT = { smallsun: 0xffa030, redgiant: 0xff7830, bluedwarf: 0x80c8ff }; const col = new THREE.Color(); let boom = null; const nova = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ color: 0xffe8b0, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); nova.visible = false; scene.add(nova);
  return {
    clear() { for (const s of stars) s.m.visible = s.h.visible = s.w.visible = false; nova.visible = false; boom = null; },
    event(e) { if (e.type === 'starDrop') waves.ring(e.x, e.z, e.radius, 0xffd080, .5); else if (e.type === 'starCollapse') { boom = { ...e, t: 0 }; waves.ring(e.x, e.z, e.radius, 0xffc050, .5); waves.ring(e.x, e.z, e.radius * .8, 0xffffff, .36); if (e.n >= 4) waves.ring(e.x, e.z, e.radius * 1.2, 0xffe8a0, .6); } else if (e.type === 'blackhole') waves.ring(e.x, e.z, 5, 0xc8a0ff, .4); else if (e.type === 'thruster') { waves.ring(e.x, e.z, e.radius, 0xc8e8ff, .35); waves.ring(e.x, e.z, e.radius * .6, 0xffffff, .26); } },
    update(k, state, dt, time, on) {
      stars.forEach((o, i) => { const s = on && k?.stars?.[i]; o.m.visible = o.h.visible = !!s; if (!s) { o.w.visible = false; return; } const n = Math.min(8, s.n || 0), g = smooth(0, .35, s.age), dy = s.dying > 0 ? 1 : 0, r = (.42 + n * .055) * g * (1 + S(time * 11) * .04) * (dy ? .45 : 1); col.set(dy ? 0x6c3cc0 : TINT[state.needleId] || 0xffa030); o.m.position.set(s.x, 1.1 + S(time * 2.4) * .1, s.z); o.m.scale.setScalar(Math.max(.01, r)); o.m.rotation.y = s.spin; o.m.material.uniforms.c.value.copy(col); o.m.material.uniforms.k.value = n / 8; o.h.position.copy(o.m.position); o.h.scale.setScalar(r * 7); o.h.material.color.copy(col); o.h.material.opacity = .75; o.w.u.uC.value.copy(col); place(o.w, s.x, s.z, 0, (dy ? 5 : k.pull || 4.4) * (.6 + .4 * g), dy ? 1 : .85, .05); });
      if (boom) { boom.t += dt / .34; if (boom.t >= 1) { boom = null; nova.visible = false; } else { nova.visible = true; nova.position.set(boom.x, .8, boom.z); nova.scale.setScalar(boom.radius * .8 * (1 - Math.pow(1 - boom.t, 3))); nova.scale.y *= .6; nova.material.opacity = .5 * (1 - boom.t); } }
    },
  };
}

export const MIND_KITS = { spear: createSpear, palms: createPalms, phone: createPhone, giant: createGiant, star: createStar };
export const MIND_EVENTS = { spear: 'planted thornring jaguar jaguarLand catSwipe', palms: 'palm bloom brushed handsJoin letGo rippling passOn', phone: 'inFocus snap photoFall bulb', giant: 'fistLand aftershock giantSweep handsHigh', star: 'starDrop starCollapse blackhole thruster' };
void cap; void lathe; void damp; void UP;
