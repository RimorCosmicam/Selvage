// What the newer charms put on the stage: rings, pools, small things that fly at enemies, things left on the floor, things that fall, sparks from one to the next.
// Reads `state.extras`; everything is pooled. It is all the hero's own, so nothing here is red.
import * as THREE from 'three';
import { clamp, smooth } from './shared.js';
import { Part, material, sph, cyl, tor, taper, box, ext, shape, fold } from './build.js';
import { mark, place } from './petkits.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos, R = Math.random, CAP = 40;
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Euler(), K = new THREE.Color();
const eyes = (p, z, y, x = .09, r = .035) => { for (const s of [1, -1]) p.add(sph(r, 7, 6), { c: 0x241c26, p: [s * x, y, z] }); };
const flat = (pts, d = .06, b = .025) => ext(shape(pts), d, b);

// Small models, all looking along +z. One material each; `w` is how it turns as it goes: spin, tumble or straight.
const LOOKS = {
  splinter: ['gloss', 'straight', (p) => p.add(taper([[0, 0, -.42], [0, 0, 0], [0, 0, .42]], (t) => .075 * S(t * PI) + .006, 8, 6), { c: 0xffdc9c, c2: 0xe0a050 })],
  spark: ['glow', 'straight', (p) => p.add(taper([[0, 0, -.5], [0, 0, 0], [0, 0, .2]], (t) => .1 * t + .012, 8, 8), { c: 0xffe8a8 })],
  flake: ['gloss', 'spin', (p) => { for (let i = 0; i < 3; i++) p.add(box(.56, .06, .09, .02, 1), { c: 0xeefaff, r: [0, i * PI / 3, 0] }); p.add(sph(.1, 8, 6), { c: 0xffffff }); }],
  feather: ['cloth', 'straight', (p) => { p.add(sph(.2, 12, 8), { c: 0x7ce08c, c2: 0x2ca070, s: [.62, .22, 1.7] }); p.add(cyl(.018, .012, .8, 5), { c: 0xfff4dc, r: [PI / 2, 0, 0], p: [0, .04, -.08] }); }],
  ball: ['gloss', 'tumble', (p) => { p.add(sph(.24, 14, 11), { c: 0xf0903c, c2: 0xd86828 }); p.add(tor(.24, .025, 20, 5), { c: 0xfff2d4, r: [.6, .4, 0] }); }],
  heart: ['gloss', 'straight', (p) => { for (const s of [1, -1]) p.add(sph(.17, 12, 9), { c: 0xff8cc8, p: [s * .11, 0, .1], s: [1, .7, 1] }); p.add(cyl(.01, .25, .36, 12), { c: 0xff8cc8, p: [0, 0, -.12], r: [-PI / 2, 0, 0], s: [1, 1, .55] }); }],
  drip: ['gloss', 'straight', (p) => { p.add(sph(.2, 13, 10), { c: 0x7cd8ff, p: [0, 0, .1] }); p.add(taper([[0, 0, .1], [0, 0, -.2], [0, 0, -.5]], (t) => .185 * (1 - t) ** .8 + .006, 8, 10), { c: 0x7cd8ff, c2: 0xffffff }); }],
  bubble: ['gloss', 'spin', (p) => { p.add(sph(.22, 14, 11), { c: 0xc8f4ff, c2: 0x8cc8f0 }); p.add(sph(.06, 7, 6), { c: 0xffffff, p: [.1, .15, .08] }); }],
  coin: ['brass', 'tumble', (p) => { p.add(cyl(.22, .22, .06, 18), { c: 0xffd060 }); p.add(tor(.2, .025, 20, 5), { c: 0xfff0b0, r: [PI / 2, 0, 0], p: [0, .03, 0] }); }],
  fish: ['gloss', 'straight', (p) => { p.add(sph(.2, 13, 9), { c: 0xffb050, c2: 0xff8c50, s: [.55, .8, 1.5] }); p.add(flat([[0, 0], [.2, -.24], [0, -.16], [-.2, -.24]], .03, .012), { c: 0xffd890, r: [PI / 2, 0, PI / 2], p: [0, 0, -.2] }); eyes(p, .18, .06, .09, .03); }],
  // things left on the floor
  thimble: ['brass', 0, (p) => { p.add(cyl(.17, .26, .42, 16), { c: 0xffd070, p: [0, .21, 0] }); p.add(sph(.17, 13, 8), { c: 0xffe0a0, p: [0, .42, 0] }); p.add(tor(.26, .035, 22, 6), { c: 0xfff0c0, r: [PI / 2, 0, 0], p: [0, .04, 0] }); }],
  frog: ['paper', 0, (p) => { p.add(fold([[0, .34, .34], [.3, .06, .1], [-.3, .06, .1], [.34, .05, -.34], [-.34, .05, -.34], [0, .3, -.12]], [[0, 1, 5], [0, 5, 2], [5, 1, 3], [5, 3, 4], [5, 4, 2], [0, 2, 1]]), { c: 0x9ce07c, c2: 0x5cb060 }); eyes(p, .28, .4, .11, .055); }],
  hairball: ['felt', 0, (p) => { p.add(sph(.28, 13, 10), { c: 0xe8c090, c2: 0xb88858, p: [0, .26, 0], w: .1 }); for (let i = 0; i < 4; i++) p.add(tor(.26, .025, 18, 5), { c: 0xfff0d0, p: [0, .27, 0], r: [i * .8, i * 1.3, 0] }); }],
  radish: ['gloss', 0, (p) => { p.add(sph(.25, 15, 11), { c: 0xff6ca4, c2: 0xffe8f0, p: [0, .22, 0], s: [1, .95, 1] }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; p.add(taper([[0, .4, 0], [C(a) * .1, .6, S(a) * .1], [C(a) * .27, .74, S(a) * .27]], (t) => .075 * S(.5 + t * 2.4) + .012, 7, 6), { c: 0x8cdc5c }); } }],
  cactus: ['gloss', 0, (p) => { p.add(sph(.25, 14, 11), { c: 0x78cc68, c2: 0x409858, p: [0, .32, 0], s: [1, 1.3, 1] }); for (let i = 0; i < 14; i++) { const a = i * 2.4, y = .12 + i * .035; p.add(cyl(.001, .022, .14, 5), { c: 0xfff4d0, p: [C(a) * .27, y, S(a) * .27], r: [PI / 2 * S(a), 0, -PI / 2 * C(a)] }); } p.add(sph(.09, 8, 6), { c: 0xff9cd0, p: [0, .66, 0], s: [1, .6, 1] }); }],
  seamine: ['steel', 0, (p) => { p.add(sph(.27, 16, 12), { c: 0x58b8c8, c2: 0x2c7090, p: [0, .34, 0] }); for (let i = 0; i < 9; i++) { const y = i < 1 ? 1 : i < 5 ? .45 : -.3, a = i * TAU / 4 + (i > 4 ? .78 : 0), r = Math.sqrt(1 - y * y); p.add(sph(.055, 7, 6), { c: 0xffe090, p: [C(a) * r * .3, .34 + y * .3, S(a) * r * .3] }); } }],
  barnacle: ['gloss', 0, (p) => { for (const [x, z, s] of [[0, 0, 1], [.24, .1, .7], [-.18, .2, .62], [-.06, -.26, .66]]) { p.add(cyl(.09 * s, .24 * s, .36 * s, 9), { c: 0xffe8cc, c2: 0xe0b090, p: [x, .18 * s, z] }); p.add(sph(.085 * s, 8, 5), { c: 0x6c4860, p: [x, .36 * s, z], s: [1, .4, 1] }); } }],
  bun: ['felt', 0, (p) => { p.add(sph(.3, 15, 10), { c: 0xf0b060, c2: 0xc87838, p: [0, .2, 0], s: [1, .72, 1] }); for (const s of [1, -1]) p.add(box(.34, .03, .07, .014, 1), { c: 0xfff4e0, p: [0, .405, 0], r: [0, s * PI / 4, 0] }); }],
};
const EDGE = 'float w=.5+.5*sin(uTime*2.+atan(v.x,v.y)*5.); float on=smoothstep(0.,.05,uT)*smoothstep(1.,.86,uT);';
// An uneven surface: q is the place on the floor, bent; n1 and n2 slow and quick swells; F1, F2 the nearest and next cell, for cracks and bubbles.
const HASH = `vec2 g=v*uS, q=g+.55*vec2(sin(g.y*1.7+uSeed+uTime*.35),sin(g.x*1.3-uSeed*1.7-uTime*.28)); q+=.24*vec2(sin(q.y*3.9-uTime*.6+uSeed),sin(q.x*3.3+uTime*.5));
 float n1=.5+.5*sin(q.x*1.55+q.y*.8+uSeed)*sin(q.y*1.9-q.x*.45-uTime*.4), n2=.5+.5*sin(q.x*3.7-q.y*2.3-uTime*1.4)*sin(q.y*4.3+q.x*1.7+uTime*1.1);
 float F1=9.,F2=9.,I=0.; vec2 cs=g*(uK>5.5?1.55:1.05)+uSeed, ci=floor(cs), cf=fract(cs); for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ vec2 o=vec2(float(i),float(j)), h=fract(sin(vec2(dot(ci+o,vec2(127.1,311.7)),dot(ci+o,vec2(269.5,183.3))))*43758.5); float d=length(o+h*.86-cf); if(d<F1){ F2=F1; F1=d; I=h.x; } else if(d<F2) F2=d; }
 float an=atan(v.x,v.y), wob=.035*sin(an*3.+uSeed)+.025*sin(an*7.-uSeed*2.+uTime*.6)+.015*sin(an*11.+uTime);`;
// uK: 0 glow, 1 fire, 2 ice, 3 liquid, 4 smoke, 5 thorns, 6 foam. Each has a shape of its own; the rim says how far it reaches.
const PATCH = `${EDGE}${HASH} float k=floor(uK+.5), o=r+wob+.04, rim=smoothstep(.09,.02,abs(o-.96)*uS); a=0.;
 if(k<.5){ a=smoothstep(1.,.0,r)*.62*(.86+.14*sin(uTime*3.+uSeed))+rim*.35; c=mix(uC,vec3(1.),smoothstep(.5,0.,r)*.5); }
 else if(k<1.5){ float t=mix(n1,n2,.55), h=smoothstep(.34,.98,t+.22*(1.-r)); a=smoothstep(1.,.82,o)*(.40+.52*h); c=mix(vec3(.72,.24,.10),uC*.95,smoothstep(.05,.6,h)); c=mix(c,vec3(1.,.86,.46),smoothstep(.70,1.,h)*.8); }
 else if(k<2.5){ float cr=F2-F1; a=smoothstep(1.,.96,o)*(.44+.16*I); c=mix(uC*(.82+.26*I),vec3(1.),smoothstep(.055,.0,cr)*.85); a=max(a,smoothstep(.05,.0,cr)*step(o,.96)*.85); a=max(a,rim*.75); }
 else if(k<3.5){ a=smoothstep(1.,.95,o)*.82; c=mix(uC*.60,uC,smoothstep(.15,.8,n1)); c=mix(c,uC*1.12+.06,smoothstep(.90,.80,o)*.4); c=mix(c,vec3(1.),smoothstep(.86,.95,n2)*smoothstep(.95,.7,o)*.75); c=mix(c,uC*.5,smoothstep(.93,.99,o)*.6); }
 else if(k<4.5){ float t=mix(n1,n2,.35); a=smoothstep(1.02,.45,o)*(.22+.62*t); c=mix(uC*.74,mix(uC,vec3(1.),.65),t); }
 else if(k<5.5){ float w=r*4.4+n1*.9; float t=abs(fract((an+.5*sin(w+uSeed))*5./6.2832+r*.55)-.5)*(.5+r), t2=abs(fract((an-.6*sin(w*.9))*4./6.2832-r*.8+.3)-.5)*(.5+r); float th=.050+.045*pow(abs(sin(w*4.2)),6.), th2=.045+.045*pow(abs(sin(w*3.7+1.)),6.); float s=smoothstep(th+.02,th-.01,t), s2=smoothstep(th2+.02,th2-.01,t2); a=max(s2*.85,s)*smoothstep(1.,.95,o); c=mix(uC*.52,uC*1.05,s*(.55+.45*smoothstep(.04,.0,t))); a=max(a,smoothstep(1.,.95,o)*.26); if(s+s2<.05) c=uC*.35; }
 else { float R0=.26+.26*I, b=abs(F1-R0); a=smoothstep(1.,.93,o)*(.40+.55*smoothstep(.07,.015,b)+.12*n1); c=mix(uC*.84,vec3(1.),max(smoothstep(.07,.015,b),smoothstep(.11,.05,length(vec2(F1-R0*.5,(F2-F1)*.4)))*.8)); }
 a*=on;`;
const KIND = { glow: 0, fire: 1, ice: 2, liquid: 3, smoke: 4, thorns: 5, foam: 6 };

export function createExtras(scene) {
  const sets = {};
  const setOf = (look) => {
    if (sets[look]) return sets[look]; const d = LOOKS[look]; if (!d) return null;
    const p = new Part(); d[2](p); p.bake(); const m = new THREE.InstancedMesh(p.meshes[0].geo, material(d[0]), CAP);
    m.frustumCulled = false; m.castShadow = true; m.count = 0; m.visible = false; scene.add(m); return (sets[look] = { m, how: d[1], n: 0 });
  };
  const orbs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshStandardMaterial({ roughness: .3, metalness: .2, emissive: 0xffffff, emissiveIntensity: .12 }), CAP); orbs.frustumCulled = false; orbs.castShadow = true; orbs.count = 0; orbs.visible = false; scene.add(orbs); for (let i = 0; i < CAP; i++) orbs.setColorAt(i, K.set(0xffffff));
  const pools = Array.from({ length: 9 }, () => mark(scene, PATCH, { uK: { value: 0 }, uSeed: { value: 0 } }, 3));
  const under = Array.from({ length: 14 }, () => mark(scene, 'float k=mix(1.,.3,uT); a=smoothstep(.10,.03,abs(r-k)*uS)*.9+step(r,k)*.12; a=max(a,smoothstep(.3,.0,r)*.4*uT);', {}, 4));
  const rings = Array.from({ length: 16 }, () => ({ m: mark(scene, 'float k=1.-pow(1.-uT,2.6), d=(k-r)*uS; a=smoothstep(.5*(1.-uT)+.06,0.,abs(d)); a=max(a,smoothstep(0.,k,r)*step(r,k)*.34)*(1.-uT); c=mix(uC,vec3(1.),smoothstep(.22,0.,abs(d))*.6); a*=step(r,1.);', {}, 5), t: 1 }));
  const pulls = Array.from({ length: 4 }, () => mark(scene, 'float g=atan(v.x,v.y), s=fract(g*7./6.283+r*1.4+uTime*1.3); a=smoothstep(.5,.0,abs(s-.5))*smoothstep(1.,.7,r)*smoothstep(.02,.3,r)*.75*smoothstep(1.,.6,uT); a=max(a,smoothstep(.08,.02,abs(r-(1.-fract(uTime*1.6)))*uS*.4)*.5);', {}, 4));
  const marks = Array.from({ length: 6 }, () => ({ m: mark(scene, 'float g=atan(v.x,v.y), f=abs(fract(g*8./6.283+uTime*.1)-.5); a=smoothstep(.07,.02,abs(r-.94)*uS*.5)*step(.14,f)*(1.-uT)+smoothstep(1.,.5,r)*.22*(1.-uT);', {}, 4), t: 1 }));
  const Z = 60, zaps = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), Z); zaps.frustumCulled = false; zaps.count = 0; zaps.visible = false; scene.add(zaps); for (let i = 0; i < Z; i++) zaps.setColorAt(i, K.set(0xffffff)); const bolts = [];
  let ri = 0, mi = 0;
  for (const look in LOOKS) setOf(look); // all of it ready before the curtain opens
  const ring = (x, z, r, c, d = .42) => { const o = rings[ri++ % rings.length]; Object.assign(o, { x, z, r, d, t: 0 }); o.m.u.uC.value.set(c); };
  const put = (m, i, x, y, z, ry, rx, s, sz = s, rz = 0) => m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), V.set(s, s, sz)));
  return {
    clear() { bolts.length = 0; zaps.visible = orbs.visible = false; for (const k in sets) sets[k].m.visible = false; for (const o of [...pools, ...under, ...pulls]) o.visible = false; for (const o of [...rings, ...marks]) { o.t = 1; o.m.visible = false; } },
    event(e) {
      if (e.type === 'xWave') ring(e.x, e.z, e.radius, e.col);
      else if (e.type === 'xHit') ring(e.x, e.z, .85, e.col, .24);
      else if (e.type === 'lucky') { ring(e.x, e.z, 1.5, 0xfff0a0, .4); ring(e.x, e.z, .9, 0xffffff, .3); }
      else if (e.type === 'xShield') ring(e.x, e.z, 1.5, 0xfff4c8, .5);
      else if (e.type === 'xMark' || e.type === 'xFreeze') { const o = marks[mi++ % marks.length]; Object.assign(o, { x: e.x, z: e.z, r: e.radius, t: 0 }); o.m.u.uC.value.set(e.col); }
      else if (e.type === 'xZap') for (let i = 1; i < e.pts.length; i++) bolts.push({ a: e.pts[i - 1], b: e.pts[i], c: e.col, t: 0, s: R() * 9 });
    },
    update(state, dt, time) {
      const list = state.phase === 'playing' || state.extras?.length ? state.extras || [] : []; let np = 0, nu = 0, ns = 0, no = 0; for (const k in sets) sets[k].n = 0;
      for (const o of list) {
        if (o.kind === 'seek' || o.kind === 'mine') {
          const q = setOf(o.look); if (!q || q.n >= CAP) continue;
          if (o.kind === 'seek') { const s = smooth(0, .06, o.t) * 1.35; put(q.m, q.n++, o.x, o.y + .2, o.z, q.how === 'spin' ? time * 7 + o.uid : o.facing || 0, q.how === 'tumble' ? time * 11 + o.uid : 0, s); }
          else { const up = o.armed ? 1 + S(time * 5 + o.uid) * .05 : .7, s = up * 1.3 * smooth(1, .97, o.t); put(q.m, q.n++, o.x, o.y, o.z, o.facing || 0, 0, s); if (nu < under.length) { const m = under[nu++]; m.u.uC.value.set(o.col); m.u.uT.value = .25; place(m, o.x, o.z, 0, .72, .55 + .2 * S(time * 5 + o.uid)); } }
        } else if (o.kind === 'patch' && np < pools.length) { const m = pools[np++]; m.u.uC.value.set(o.col); m.u.uK.value = KIND[o.look] ?? 0; m.u.uSeed.value = o.uid % 97; m.u.uT.value = o.t; place(m, o.x, o.z, 0, o.r * smooth(-.02, .06, o.t), 1, .05 + np * .002); }
        else if (o.kind === 'drop') { if (nu < under.length) { const m = under[nu++]; m.u.uC.value.set(o.col); m.u.uT.value = o.t; place(m, o.x, o.z, 0, o.r, .9); } if (no < CAP) { orbs.setColorAt(no, K.set(o.col)); put(orbs, no++, o.x, o.y + .3, o.z, 0, 0, .34, .34); } }
        else if (o.kind === 'orb' && no < CAP) { orbs.setColorAt(no, K.set(o.col)); put(orbs, no++, o.x, o.y + S(time * 5 + o.uid) * .1, o.z, 0, 0, .36 * smooth(0, .06, o.t) * smooth(1, .93, o.t)); }
        else if (o.kind === 'suck' && ns < pulls.length) { const m = pulls[ns++]; m.u.uC.value.set(o.col); m.u.uT.value = o.t; place(m, o.x, o.z, 0, o.r, .9); }
      }
      for (const k in sets) { const q = sets[k]; q.m.count = q.n; q.m.visible = q.n > 0; if (q.n) q.m.instanceMatrix.needsUpdate = true; }
      orbs.count = no; orbs.visible = no > 0; if (no) { orbs.instanceMatrix.needsUpdate = true; orbs.instanceColor.needsUpdate = true; }
      for (; np < pools.length; np++) pools[np].visible = false; for (; nu < under.length; nu++) under[nu].visible = false; for (; ns < pulls.length; ns++) pulls[ns].visible = false;
      for (const o of rings) { if (o.t >= 1) { o.m.visible = false; continue; } o.t = Math.min(1, o.t + dt / o.d); o.m.u.uT.value = o.t; place(o.m, o.x, o.z, 0, o.r, 1); }
      for (const o of marks) { if (o.t >= 1) { o.m.visible = false; continue; } o.t = Math.min(1, o.t + dt / .7); o.m.u.uT.value = o.t; place(o.m, o.x, o.z, 0, o.r, 1); }
      let n = 0; for (const b of bolts) { b.t += dt / .24; const L = Math.hypot(b.b.x - b.a.x, b.b.z - b.a.z) || 1, ux = (b.b.x - b.a.x) / L, uz = (b.b.z - b.a.z) / L, seg = 5; let x0 = b.a.x, z0 = b.a.z, y0 = .9; for (let i = 1; i <= seg && n < Z; i++) { const t = i / seg, j = i === seg ? 0 : S(b.s + i * 5.3 + Math.floor(time * 30)) * .45, x = b.a.x + ux * L * t - uz * j, z = b.a.z + uz * L * t + ux * j, y = .9 + S(t * PI) * .7, dx = x - x0, dy = y - y0, dz = z - z0, l = Math.hypot(dx, dy, dz); zaps.setColorAt(n, K.set(b.c).multiplyScalar(1.5 * clamp(1 - b.t, 0, 1))); M.compose(P.set((x + x0) / 2, (y + y0) / 2, (z + z0) / 2), Q.setFromUnitVectors(V.set(0, 0, 1), new THREE.Vector3(dx / l, dy / l, dz / l)), V.set(.11, .11, l * 1.05)); zaps.setMatrixAt(n++, M); x0 = x; y0 = y; z0 = z; } }
      for (let i = bolts.length - 1; i >= 0; i--) if (bolts[i].t >= 1) bolts.splice(i, 1);
      zaps.count = n; zaps.visible = n > 0; if (n) { zaps.instanceMatrix.needsUpdate = true; zaps.instanceColor.needsUpdate = true; }
    },
  };
}
