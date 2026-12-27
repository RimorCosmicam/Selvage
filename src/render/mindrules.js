// What the way in does to the ground under it: caps that throw, a floor that breathes, a great eye, a mirror, a ball from when
// everything was bigger, wet colour, and a floor that turns. As everywhere, the one reserved red marks what hurts, and nothing else is red.
import * as THREE from 'three';
import { U, HOSTILE, clamp, damp, smooth } from './shared.js';
import { Part, material, makeMaterial, cyl, sph, tor, lathe, box } from './build.js';
import { sheet, spot, setSpot, setSheet } from './homerules.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos;
const TONES = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const VS = 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const flat = () => new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2);
const decal = (scene, frag, uniforms, order = 4) => { const m = new THREE.Mesh(flat(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uTime: U.uTime, ...uniforms }, vertexShader: VS, fragmentShader: `varying vec2 v; uniform float uTime; ${frag}` })); m.renderOrder = order; m.visible = false; scene.add(m); return m; };

export function createMindRules(scene) {
  // rings that go in with the breath and out again: uW is how far the breath has carried them
  const breath = sheet(scene, `float q=r*7.+uW*1.6+sin(atan(p.y,p.x)*5.+uW)*.12; float l=pow(.5+.5*cos(q*6.2832),7.); float sp=pow(.5+.5*sin(atan(p.y,p.x)*24.+r*5.),6.); c=mix(vec3(.66,.42,1.),vec3(.42,1.,.72),.5+.5*sin(q*3.1416)); a=(l*.5+sp*.14)*smoothstep(1.,.86,r)*smoothstep(.02,.16,r);`);
  const spin = sheet(scene, `float an=atan(p.y,p.x)-uW, k=0.; for(int i=0;i<3;i++){ float R0=.90-float(i)*.27, d=abs(r-R0); float w=an*uDir.x+d*3.4; float ar=smoothstep(.62,.7,fract(w*9./6.2832))*smoothstep(1.,.9,fract(w*9./6.2832)); k=max(k,ar*smoothstep(.055,.045,d)); } c=vec3(.86,.78,1.); a=k*.42;`);
  const spots = Array.from({ length: 12 }, () => spot(scene));
  const lazy = {}, once = (k, f) => (lazy[k] ||= f());
  const hideAll = () => { for (const m of [breath, spin, ...spots]) m.visible = false; for (const k in lazy) for (const o of lazy[k].all) o.visible = false; };
  const spawn = (part, parts = {}, mat = (k) => material(k)) => { if (!part.meshes) part.bake(); const o = part.spawn(mat, parts); o.visible = false; scene.add(o); return o; };

  const caps = () => once('caps', () => {
    const p = new Part(); p.add(lathe([[0, 0], [.62, .01], [.5, .16], [.4, .4], [0, .42]], 26), { c: 0xfff4dc, c2: 0xd8c0b0 }); const h = p.part('cap', [0, .34, 0]); h.add(lathe([[0, .62], [.6, .55], [1.16, .3], [1.46, .02], [1.42, -.08], [.9, -.02], [.4, 0]], 44), { m: 'gloss', c: 0x8cffc4, c2: 0x34b88c }); h.add(tor(1.44, .055, 48, 8), { m: 'glow', c: 0xffe08c, r: [PI / 2, 0, 0], ao: 0 });
    for (let i = 0; i < 12; i++) { const r = i ? .42 + (i * .618 % 1) * .7 : 0, a = i * 2.4; h.add(sph(.11 + (i % 3) * .035, 14, 8), { m: 'glow', c: 0xfff4c4, p: [S(a) * r, .62 - r * r * .3, C(a) * r], s: [1, .35, 1], ao: 0 }); }
    const list = Array.from({ length: 3 }, () => { const parts = {}, mats = {}; const o = spawn(p, parts, (k) => (mats[k] ||= makeMaterial(k))); return { o, parts, mats, q: 1 }; }); return { list, all: list.map((l) => l.o) };
  });
  // the great eye: it is drawn on the floor where it looks, with a shaft of its light standing on it
  const gaze = () => once('gaze', () => {
    const eye = decal(scene, `uniform float uOpen,uHot,uA; uniform vec2 uLook; uniform vec3 uCol;
      void main(){ float r=length(v); if(r>1.) discard; float y=abs(v.y), lid=(1.-v.x*v.x)*.78*uOpen; vec3 c=vec3(.03,.01,.05); float a=.42*smoothstep(1.,.8,r);
        float in1=smoothstep(.0,.035,lid-y); vec2 q=v-uLook*.16; float d=length(q); vec3 w=mix(vec3(1.,.97,.92),vec3(.80,.74,.92),smoothstep(.2,.9,r)); float an=atan(q.y,q.x); vec3 ir=mix(vec3(.30,.95,.60),vec3(.52,.22,.95),smoothstep(.1,.36,d+.02*sin(an*22.))); w=mix(w,ir,smoothstep(.40,.375,d)); w=mix(w,vec3(.02,.01,.05),smoothstep(.17,.15,d)); w+=smoothstep(.07,.05,length(q-vec2(-.10,-.12))); c=mix(c,w,in1); a=mix(a,.94,in1);
        float ln=smoothstep(.05,.02,abs(lid-y)); c=mix(c,vec3(1.,.86,.62),ln); a=max(a,ln); float e=1.-r, ed=smoothstep(.055,.03,e); c=mix(c,uCol,max(ed,uHot*.28*(1.-in1))); a=max(a,ed*.95); gl_FragColor=vec4(c,a*uA);${TONES} }`, { uOpen: { value: 0 }, uHot: { value: 0 }, uA: { value: 0 }, uLook: { value: new THREE.Vector2() }, uCol: { value: new THREE.Color(HOSTILE) } }, 3);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.62, 1, 9, 40, 1, true).translate(0, 4.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, uTime: U.uTime }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float k,uTime; void main(){ float s=.6+.4*sin(v.x*62.8+uTime*2.); gl_FragColor=vec4(vec3(.62,.85,.78)*pow(max(0.,1.-v.y),1.6)*.26*k*s,1.); }' })); shaft.visible = false; shaft.renderOrder = 7; scene.add(shaft); return { eye, shaft, all: [eye, shaft] };
  });
  const glass = () => once('glass', () => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 1).translate(0, .5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { k: { value: 0 }, uTime: U.uTime, L: { value: 14 }, hit: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float k,uTime,L,hit; void main(){ float x=(v.x-.5)*L*2.; float g=pow(.5+.5*sin(x*.9+v.y*2.2-uTime*.7),10.)+.6*pow(.5+.5*sin(x*2.3+v.y*2.2-uTime*.5),18.); float top=smoothstep(.90,.95,v.y), low=smoothstep(.07,.03,v.y), post=smoothstep(.95,.985,abs(sin(x*.7854))); vec3 c=mix(vec3(.62,.52,1.),vec3(.50,.98,.86),.5+.5*sin(x*.35+uTime*.4)); float a=.17+g*.34+hit*.3; c=mix(c,vec3(1.),g*.7+hit*.5); float f=max(max(top,low),post*.8); c=mix(c,vec3(1.,.86,.58),f); a=max(a,f*.92); a*=smoothstep(0.,.02,v.x)*smoothstep(1.,.98,v.x); gl_FragColor=vec4(c,a*k);${TONES} }` })); m.renderOrder = 6; m.visible = false; scene.add(m); return { m, all: [m] };
  });
  const ball = () => once('ball', () => { const p = new Part(), COL = [0xffb43c, 0xfff4dc, 0xf0647c, 0xfff4dc, 0x5cc8e8, 0xfff4dc]; for (let i = 0; i < 6; i++) p.add(sph(1, 14, 30, i / 6 * TAU, TAU / 6), { m: 'gloss', c: COL[i], ao: 0 }); for (const s of [1, -1]) p.add(sph(.24, 18, 8, 0, TAU, 0, PI / 2), { m: 'gloss', c: 0xffd860, p: [0, s * .9, 0], s: [1, .5 * s, 1], ao: 0 }); const g = spawn(p); return { g, all: [g], q: new THREE.Quaternion() }; });
  const drip = () => once('drip', () => {
    const pools = Array.from({ length: 4 }, () => decal(scene, `uniform float k,seed; float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
      void main(){ vec2 p=v; float an=atan(p.y,p.x), r=length(p), edge=(.86+.07*sin(an*3.+seed)+.05*sin(an*7.+seed*3.))*k, e=edge-r; if(e<0.) discard; vec2 q=p*2.4+seed; q+=vec2(ns(q+uTime*.25),ns(q+9.-uTime*.2))*1.5; float n=ns(q*1.4); float b=.5+.5*sin(n*14.+uTime*.6); vec3 c=mix(vec3(.46,.12,.86),vec3(.16,.86,.56),smoothstep(.35,.65,b)); c=mix(c,vec3(.98,.80,1.),smoothstep(.97,1.,b)*.6); float rim=smoothstep(.10,.03,e); c=mix(c,vec3(.93,.88,1.),rim*.55); float gl=smoothstep(.2,.0,length(p-vec2(-.3,-.34)))*.6; c+=gl; gl_FragColor=vec4(c,.86*smoothstep(0.,.03,e));${TONES} }`, { k: { value: 0 }, seed: { value: 0 } }, 2));
    const p = new Part(); p.add(lathe([[0, -.7], [.42, -.6], [.66, -.18], [.58, .3], [.24, .95], [0, 1.5]], 26), { m: 'gloss', c: 0xffffff }); const drops = Array.from({ length: 4 }, (_, i) => spawn(p, {}, (() => { const M = {}; return (k) => (M[k] ||= (() => { const m = makeMaterial(k); m.color.set(i & 1 ? 0x48e09c : 0x9c4cf0); return m; })()); })())); return { pools, drops, all: [...pools, ...drops], at: [0, 1, 2, 3].map(() => ({ x: 0, z: 0, R: 1, k: 0 })) };
  });
  const st = { arena: null, warnT: 0, id: null, br: 0, ph: 0, turn: 0, way: 1, open: 0, gl: 0, hit: 0, ball: 0, bx: 0, bz: 0, floor: null, shake: 0, land: 0, grow: 0 };
  const AX = new THREE.Vector3(), DQ = new THREE.Quaternion(), WARN = { gaze: 1.6, drip: 1.1, turn: 1.2 };
  const level = () => { if (st.floor) { st.floor.rotation.z = st.floor.userData.lay; st.floor = null; } };
  return {
    get shake() { return st.shake; },
    warm(id) { ({ caps, gaze, glass, ball, drip })[id]?.(); },
    clear() { hideAll(); level(); Object.assign(st, { arena: null, warnT: 0, br: 0, ph: 0, turn: 0, open: 0, gl: 0, hit: 0, ball: 0, shake: 0, land: 0, grow: 0 }); if (lazy.drip) for (const a of lazy.drip.at) a.k = 0; },
    event(e) { if (e.type === 'reflect') st.hit = 1; },
    update(state, dt, time, floorOf) {
      const r = state.rule || {}, id = r.id, a = state.layout.arenas[state.arena] || state.layout.arenas[0], live = state.fighting, run = state.phase === 'playing' ? dt : 0;
      if (st.arena !== state.arena) { st.arena = state.arena; level(); st.br = st.turn = st.gl = 0; }
      st.warnT = r.warn ? st.warnT + run : 0; const t = clamp(st.warnT / (WARN[id] || 1), 0, 1); st.shake = damp(st.shake, 0, 7, dt); let n = 0; const next = () => spots[Math.min(n++, spots.length - 1)];

      if (id === 'caps' || lazy.caps) { const X = caps(), L = id === 'caps' && live ? r.lanes || [] : []; X.list.forEach((c, i) => { const l = L[i]; c.q = damp(c.q, l ? 1 : 0, 6, dt); if (l) { c.o.position.set(l.x, 0, l.z); c.r = l.radius / 1.46; } c.o.visible = c.q > .02; if (!c.o.visible) return; const ready = l && l.rest <= 0 ? 1 : 0, k = l?.k || 0, br = S(time * 3 + i * 2) * .04 * ready; c.up = damp(c.up ?? 1, ready, 5, dt); c.o.scale.setScalar(c.q * (c.r || 1)); c.parts.cap.scale.set(1 + k * S(k * 22) * .16 + (1 - c.up) * .06, .34 + c.up * .66 + br + S(k * 24) * k * .5, 1 + k * S(k * 22) * .16 + (1 - c.up) * .06); if (c.mats.glow) c.mats.glow.color.setScalar(.35 + c.up * (.75 + .25 * S(time * 4 + i))); if (c.mats.gloss) c.mats.gloss.color.setScalar(.5 + c.up * .5); if (ready) setSpot(next(), l.x, l.z, l.radius * 1.34, 0, c.q * (.5 + .2 * S(time * 4 + i)), 1, 0xffdc8c); }); const F = id === 'caps' && r.fly; if (F) { setSpot(next(), F.tx, F.tz, 2.9, F.t, .9, 1, 0xffc860); } }

      st.br = damp(st.br, id === 'breath' && live ? Math.abs(r.u) : 0, 7, dt); if (id === 'breath') st.ph += (r.u || 0) * dt; setSheet(breath, a, st.br * .85, 0, 1, st.ph);

      const turning = id === 'turn' && live && (r.warn || r.active); st.turn = damp(st.turn, turning ? 1 : 0, 7, dt); if (id === 'turn') st.way = r.way || 1; setSheet(spin, a, st.turn * (r.warn ? .5 + .5 * S(time * 16) ** 2 : 1), st.way, 0, -(r.ang || 0) - (r.warn ? st.way * t * .3 : 0));
      if (id === 'turn') { const f = floorOf?.(state.arena)?.top; if (f && f !== st.floor) { level(); f.userData.lay ??= f.rotation.z; st.floor = f; } if (st.floor) st.floor.rotation.z = st.floor.userData.lay + (r.ang || 0); st.shake = Math.max(st.shake, Math.abs(r.u || 0) * .08); }

      const looking = id === 'gaze' && live && (r.warn || r.active); st.open = damp(st.open, looking ? (r.active ? 1 : .16 + t * .5) : 0, looking && r.active ? 18 : 7, dt); if (id === 'gaze' || lazy.gaze) { const { eye, shaft } = gaze(), u = eye.material.uniforms; eye.visible = st.open > .01; shaft.visible = eye.visible; if (id === 'gaze') { eye.position.set(r.x, .06, r.z); eye.scale.set(r.radius, 1, r.radius); shaft.position.set(r.x, 0, r.z); shaft.scale.set(r.radius * .97, 1, r.radius * .97); } u.uA.value = smooth(0, .12, st.open); u.uOpen.value = st.open; u.uHot.value = r.active ? 1 : t; const p = state.player, dx = p.x - r.x, dz = p.z - r.z, d = Math.max(1, Math.hypot(dx, dz)); u.uLook.value.set(dx / d, dz / d); shaft.material.uniforms.k.value = r.active && looking ? st.open : st.open * .35; }

      st.gl = damp(st.gl, id === 'glass' ? 1 : 0, 5, dt); st.hit = damp(st.hit, 0, 6, dt); if (id === 'glass' || lazy.glass) { const { m } = glass(), u = m.material.uniforms; m.visible = st.gl > .02; if (id === 'glass') { const g = r.ang ?? r._a ?? 0; m.position.set(r.x || a.x, .03, r.z || a.z); m.rotation.y = -g; const L = r.radius > 1 ? r.radius : a.radius; m.scale.set(L, 1.5 * st.gl, 1); u.L.value = L; } u.k.value = st.gl * (live ? 1 : .55); u.hit.value = st.hit;
        if (id === 'glass' && live && r.active) for (const e of state.enemies) { if (n > 9 || e.hp <= 0 || e.spawnT > 0) continue; const x = e.x - r.x, z = e.z - r.z, al = x * r.dx + z * r.dz; setSpot(next(), r.x + 2 * al * r.dx - x, r.z + 2 * al * r.dz - z, e.radius * 1.5, 0, .5, 1, 0xd8c8ff); } }

      st.ball = damp(st.ball, id === 'ball' && live ? 1 : 0, 5, dt); if (id === 'ball' || lazy.ball) { const B = ball(); B.g.visible = st.ball > .02; if (id === 'ball' && B.g.visible) { const vx = r.x - st.bx, vz = r.z - st.bz, d = Math.hypot(vx, vz); if (d > 1e-4 && d < 3) { AX.set(vz / d, 0, -vx / d); B.q.premultiply(DQ.setFromAxisAngle(AX, d / r.radius)); } st.bx = r.x; st.bz = r.z; const R = r.radius * st.ball; B.g.position.set(r.x, R + (1 - st.ball) * 7, r.z); B.g.scale.setScalar(R); B.g.quaternion.copy(B.q); setSpot(next(), r.x, r.z, r.radius * 1.15, 0, .8 * st.ball, 2); const fast = clamp((r.speed - 7) / 8, 0, 1); if (fast > .05) setSpot(next(), r.x - r.dx * 1.2, r.z - r.dz * 1.2, r.radius * 1.5, 0, fast, 1, 0xffc860); } }

      if (id === 'drip' || lazy.drip) { const X = drip(), L = id === 'drip' && live ? r.lanes || [] : []; X.at.forEach((q, i) => { const l = L[i]; if (l) { if (r.warn) q.k = 0; q.x = l.x; q.z = l.z; q.R = l.radius; } const on = l && r.active ? 1 : 0; q.k = damp(q.k, on, on ? 9 : 2.4, dt); const m = X.pools[i], u = m.material.uniforms; m.visible = q.k > .02; if (m.visible) { m.position.set(q.x, .045 + i * .002, q.z); m.scale.set(q.R * 1.16, 1, q.R * 1.16); u.k.value = q.k; u.seed.value = i * 2.7; } const o = X.drops[i]; o.visible = !!l && r.warn; if (o.visible) { const y = (1 - t * t) * 15 + .4; o.position.set(l.x, y, l.z); o.scale.set(.95 - t * .1, 1.1 + t * .5, .95 - t * .1); setSpot(next(), l.x, l.z, l.radius, t, .35 + t * .5, 1, i & 1 ? 0x6cf0b0 : 0xb878ff); setSpot(next(), l.x, l.z, .6 + t * 1.6, 0, t * .7, 2); } }); }
      for (; n < spots.length; n++) spots[n].visible = false;
    },
  };
}
