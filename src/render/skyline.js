// The end of the night shift: the city behind the stage, dark from one side to the other. Its windows and street lamps come
// on again, one street after the next, and when all of it is lit the sun is let up on its two ropes and nobody needs them. Used as the great eye is: prepare, reset, begin, update.
import * as THREE from 'three';
import { Part, makeMaterial, box, sph, cyl, tor, lathe, tube, ext, shape } from './build.js';
import { U, clamp, lerp, smooth } from './shared.js';

const PI = Math.PI, S = Math.sin, C = Math.cos;
const TONES = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const SKY = [ // night, the hour before, the edge of a roof, day
  [0, { uTop: 0x0c0a26, uMid: 0x2c1c50, uBot: 0x3c2450, uGlow: 0x3c2438 }], [3.2, { uTop: 0x141440, uMid: 0x3c2868, uBot: 0x6c3464, uGlow: 0x5c2c40 }],
  [6.2, { uTop: 0x344080, uMid: 0xa85c8c, uBot: 0xf08c5c, uGlow: 0xa85c30 }], [10, { uTop: 0x5c94cc, uMid: 0xf0b494, uBot: 0xffcc74, uGlow: 0x7c5430 }]];
const WIDE = 62, ROWS = [[-9, 11, 4.4, 3, 9], [-17, 13, 5, 8, 15], [-27, 14, 6, 13, 23]]; // z, how many, how wide, lowest, highest

export function makeSkyline() {
  const g = new THREE.Group(), mats = {}, mat = (k) => (mats[k] ||= makeMaterial(k)), put = (part) => { part.bake(); const parts = {}, o = part.spawn(mat, parts, true); g.add(o); return { o, parts }; };
  // Houses: one box each. `lit` is how far along the lights are; every window has its own moment, from left to right.
  const n = ROWS.reduce((a, r) => a + r[1], 0), uni = { lit: { value: 0 }, dawn: { value: 0 }, uTime: U.uTime }, geo = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), at = new Float32Array(n * 4);
  const houses = new THREE.InstancedMesh(geo, new THREE.ShaderMaterial({ uniforms: uni, vertexShader: 'attribute vec4 at; varying vec3 p,nn; varying vec4 q; void main(){ q=at; nn=normal; vec3 s=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)); p=position*s; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p,nn; varying vec4 q; uniform float lit,dawn,uTime; float h(vec2 v){ return fract(sin(dot(v,vec2(41.7,289.3))+q.x*7.)*43758.5); }
      void main(){ float top=step(.5,nn.y); vec2 u=vec2(abs(nn.x)>.5?p.z:p.x,p.y); vec2 cell=vec2(.92,1.25); vec2 i=floor(u/cell+vec2(.5,0.)), f=fract(u/cell+vec2(.5,0.))-.5; float w=smoothstep(.30,.27,abs(f.x))*smoothstep(.34,.31,abs(f.y))*(1.-top)*step(.9,u.y)*step(u.y,q.y-.7); float bar=smoothstep(.03,.015,abs(f.x))+smoothstep(.03,.015,abs(f.y-.06));
      float k=h(i), mine=q.z+k*.16, on=smoothstep(mine,mine+.02,lit)*step(k,.80)*(1.-.8*smoothstep(k*.5+.3,k*.5+.5,dawn)); float flick=lit<mine+.05?step(.5,fract(uTime*14.*k+k)):1.; vec3 hue=k<.5?vec3(1.,.70,.26):k<.68?vec3(1.,.88,.56):vec3(.45,.80,1.); vec3 body=mix(vec3(.018,.014,.05),vec3(.042,.03,.09),q.w)*(1.+.5*top)*(.75+.35*smoothstep(0.,q.y,u.y)); body+=vec3(.36,.19,.07)*exp(-u.y*.42)*smoothstep(q.z,q.z+.1,lit)*.8*(1.-dawn); float hi=u.y/q.y; vec3 morn=mix(vec3(.17,.10,.24),mix(vec3(.52,.26,.32),vec3(.88,.50,.34),q.w),smoothstep(.05,1.,hi)); if(top>.5) morn=vec3(1.,.70,.42); body=mix(body,morn,dawn*smoothstep(-.6,.5,dawn*1.6-1.+hi));
      vec3 c=mix(body,mix(mix(vec3(.02,.02,.06),mix(vec3(.32,.30,.50),vec3(1.,.74,.50),hi*step(.35,k)),dawn),hue*(1.05+.12*sin(uTime*2.+k*30.)),on*flick)*(1.-bar*.45),w); gl_FragColor=vec4(c,1.);${TONES} }` }), n); houses.frustumCulled = false; g.add(houses);
  const roofs = new Part(), M = new THREE.Matrix4(); let c = 0; const rnd = (i) => { const v = S(i * 78.233 + 3.7) * 43758.5; return v - Math.floor(v); };
  for (const [z, many, wide, lo, hi] of ROWS) for (let i = 0; i < many; i++) {
    const u = (i + .5) / many, x = (u - .5) * WIDE * (1 + -z * .012), h = lo + (hi - lo) * rnd(c + 1), w = wide * (.78 + rnd(c + 40) * .3), d = 4; houses.setMatrixAt(c, M.makeScale(w, h, d).setPosition(x, 0, z)); at.set([c, h, u * .86, rnd(c + 90)], c * 4);
    const t = c % 5; if (t === 0) { roofs.add(cyl(.9, .9, 1.5, 14), { m: 'wood', c: 0x3c2c50, p: [x, h + 1.2, z] }); roofs.add(lathe([[0, .9], [1.05, 0], [0, 0]], 14), { m: 'wood', c: 0x54345c, p: [x, h + 1.95, z] }); for (const s of [-.6, .6]) roofs.add(cyl(.06, .06, .6, 6), { m: 'wood', c: 0x2c2040, p: [x + s, h + .25, z + .3] }); }
    else if (t === 1) { roofs.add(cyl(.05, .07, 2.6, 6), { m: 'steel', c: 0x8c90b0, p: [x, h + 1.3, z] }); for (const y of [1.3, 1.8, 2.3]) roofs.add(cyl(.03, .03, 1.2 - y * .3, 5), { m: 'steel', c: 0x8c90b0, p: [x, h + y, z], r: [0, 0, PI / 2] }); roofs.add(sph(.11, 9, 7), { m: 'glow', c: 0xff5c48, p: [x, h + 2.7, z], ao: 0 }); }
    else if (t === 2) roofs.add(box(w * .5, 1, 2, .1), { m: 'gloss', c: 0x2c2448, p: [x, h + .5, z] }); else if (t === 3) { roofs.add(cyl(.28, .34, 1.3, 10), { m: 'gloss', c: 0x4c3450, p: [x - w * .25, h + .6, z + .6] }); roofs.add(tor(.3, .07, 14, 6), { m: 'gloss', c: 0x6c4868, p: [x - w * .25, h + 1.25, z + .6], r: [PI / 2, 0, 0] }); } c++;
  }
  geo.setAttribute('at', new THREE.InstancedBufferAttribute(at, 4)); put(roofs);
  // The road in front, with a lamp at every few steps.
  const road = new THREE.Mesh(new THREE.PlaneGeometry(WIDE + 14, 9).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: uni, vertexShader: 'varying vec2 v; void main(){ v=vec2(position.x,position.z); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float lit,dawn,uTime; void main(){ float e=smoothstep(4.5,4.1,abs(v.y))*smoothstep(${(WIDE / 2 + 7).toFixed(1)},${(WIDE / 2).toFixed(1)},abs(v.x)); vec3 c=vec3(.05,.045,.11); float dash=smoothstep(.12,.06,abs(v.y))*step(.5,fract(v.x*.3)); c+=dash*.22; float kerb=smoothstep(.2,.1,abs(abs(v.y)-3.9)); c+=kerb*vec3(.12,.10,.2); float g=0.; for(int i=0;i<9;i++){ float x=(float(i)+.5)/9.; float X=(x-.5)*${WIDE}.; float on=smoothstep(x*.86,x*.86+.03,lit); vec2 d=vec2(v.x-X,(v.y+2.6)*1.25); g+=on*exp(-dot(d,d)*.16); g+=on*.5*exp(-abs(v.x-X)*2.4)*smoothstep(-2.,3.,v.y)*(.7+.3*sin(v.y*9.+uTime*3.+float(i))); } c+=vec3(1.,.58,.20)*g*.8*(1.-.85*dawn); c=mix(c,c*vec3(1.6,1.3,1.5)+vec3(.30,.17,.16)+vec3(.55,.30,.12)*exp(-v.x*v.x*.012)*(.6+.4*sin(v.y*7.+uTime*2.)),dawn*.8); gl_FragColor=vec4(c,e);${TONES} }` })); road.position.set(0, .02, -2.4); g.add(road);
  const lamps = Array.from({ length: 9 }, (_, i) => { const p = new Part(); p.add(lathe([[0, 0], [.34, 0], [.22, .2], [.12, .5], [0, .5]], 14), { m: 'gloss', c: 0x34305c }); p.add(cyl(.075, .1, 4.4, 10), { m: 'gloss', c: 0x34305c, p: [0, 2.4, 0] }); p.add(tube([[0, 4.5, 0], [0, 5, .1], [0, 5.15, .5], [0, 5.05, .9]], .07, 12, 7), { m: 'gloss', c: 0x34305c }); p.add(lathe([[0, .3], [.14, .26], [.42, 0], [0, 0]], 18), { m: 'gloss', c: 0x54508c, p: [0, 4.85, .95] }); p.part('bulb', [0, 4.8, .95]).add(sph(.26, 14, 10), { m: 'glow', c: 0xffd078, ao: 0 }); const q = put(p); q.o.position.set(((i + .5) / 9 - .5) * WIDE, 0, -5.6); return q; });
  const moon = put((() => { const p = new Part(); p.add(ext(shape([...Array.from({ length: 33 }, (_, i) => { const a = i / 32 * PI; return [-S(a) * 2.6, C(a) * 2.6]; }), ...Array.from({ length: 31 }, (_, i) => { const a = PI - (i + 1) / 32 * PI; return [-S(a) * 1.15, C(a) * 2.6]; })]), .3, .08), { m: 'glow', c: 0xfff0cc, ao: 0 }); for (const [x, y, l] of [[0, 2.6, 16]]) p.add(cyl(.03, .03, l, 5), { m: 'thread', c: 0xd8b070, p: [x, y + l / 2, 0] }); return p; })());
  // The sun, as a theatre has one: cloth and brass, a face that has only just woken, and two ropes going up out of sight.
  const sunMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, uTime: U.uTime }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform float k,uTime; void main(){ float r=length(v), a=atan(v.y,v.x); float ray=.5+.5*sin(a*14.+uTime*.25); float g=exp(-r*r*5.)*.75+exp(-r*3.2)*.35*(.55+.45*ray)*smoothstep(1.,.5,r); gl_FragColor=vec4(vec3(1.,.62,.28)*g*k,1.);${TONES} }` });
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(74, 74), sunMat), sun = put((() => {
    const p = new Part(), R = 6.4, ray = (n, r0, r1, w) => { const s = []; for (let i = 0; i < n; i++) { const a = i / n * PI * 2; s.push([a, r0, r1, w]); } return s; };
    const wheel = p.part('wheel', [0, 0, -.5]); for (const [a, r0, r1, w] of ray(14, R + .5, R + 4, .17)) { const q = [S(a - w) * r0, C(a - w) * r0], u = [S(a + w) * r0, C(a + w) * r0], e = [S(a) * r1, C(a) * r1]; wheel.add(ext(shape([q, e, u]), .3, .08), { m: 'glow', c: 0xd87a1c, ao: 0 }); }
    const back = p.part('back', [0, 0, -.9]); for (const [a, r0, r1, w] of ray(14, R + .2, R + 2.6, .13)) { const b = a + PI / 14, q = [S(b - w) * r0, C(b - w) * r0], u = [S(b + w) * r0, C(b + w) * r0], e = [S(b) * r1, C(b) * r1]; back.add(ext(shape([q, e, u]), .3, .08), { m: 'glow', c: 0xb84c20, ao: 0 }); }
    p.add(lathe([[0, 1.3], [3, 1.16], [5.2, .7], [R, 0], [0, 0]], 64), { m: 'glow', c: 0xe8a83c, c2: 0xd07c24, r: [PI / 2, 0, 0], ao: 0 }); p.add(tor(R, .22, 64, 10), { m: 'glow', c: 0xf0c060, ao: 0 });
    for (const s of [-1, 1]) { p.add(tube([[s * 2.9, .5, 1.12], [s * 2.1, .1, 1.3], [s * 1.3, .5, 1.36]], .2, 14, 8), { m: 'felt', c: 0x5c1c1c }); p.add(sph(.95, 18, 12), { m: 'glow', c: 0xd8603c, p: [s * 3.2, -1.1, .82], s: [1, .72, .2], ao: 0 }); p.add(cyl(.06, .06, 40, 6), { m: 'thread', c: 0xd8b070, p: [s * 4, 24, 0] }); }
    p.add(tube([[-1.5, -1.2, 1.32], [-.7, -1.9, 1.32], [.7, -1.9, 1.32], [1.5, -1.2, 1.32]], .2, 18, 8), { m: 'felt', c: 0x5c1c1c }); return p;
  })()); g.add(halo);
  // Whatever flies over a city first thing.
  const birds = Array.from({ length: 11 }, (_, i) => { const p = new Part(); for (const s of [-1, 1]) p.part(s < 0 ? 'l' : 'r').add(ext(shape([[0, .16], [s * .9, .3], [s * 1.5, 0], [s * .8, .04], [0, -.16]]), .04, .02), { m: 'paper', c: 0xfff4e4 }); p.add(sph(.18, 10, 8), { m: 'paper', c: 0xfff4e4, s: [1, .8, 1.9] }); const q = put(p); q.i = i; return q; });
  const base = {}, keys = SKY.map(([at, c]) => [at, Object.fromEntries(Object.entries(c).map(([k, v]) => [k, new THREE.Color(v)]))]), names = Object.keys(SKY[0][1]); for (const k of names) base[k] = new THREE.Color(); let t = -1;
  const still = () => { sun.o.visible = halo.visible = false; for (const b of birds) b.o.visible = false; uni.lit.value = uni.dawn.value = 0; };
  still();
  return {
    group: g, get progress() { return t; }, prepare() { still(); },
    reset() { if (t >= 0) for (const k in base) U[k]?.value.copy(base[k]); t = -1; still(); },
    begin() { if (t >= 0) return; t = 0; for (const k in base) if (U[k]) base[k].copy(U[k].value); },
    update(dt, time) {
      if (t >= 0) t += dt; const T = Math.max(0, t);
      if (t >= 0) for (const k of names) { const o = U[k]?.value; if (!o) continue; o.copy(base[k]).lerp(keys[0][1][k], smooth(0, 1.2, T)); for (let i = 1; i < keys.length; i++) o.lerp(keys[i][1][k], smooth(keys[i - 1][0], keys[i][0], T)); }
      // Three streets, one after another, and then the whole of the rest, faster and faster.
      const lit = t < 0 ? 0 : .02 + .12 * smooth(1, 1.7, T) + .12 * smooth(1.9, 2.5, T) + .14 * smooth(2.7, 3.2, T) + .72 * smooth(3.3, 5, T), dawn = t < 0 ? 0 : smooth(5, 9.5, T); uni.lit.value = lit; uni.dawn.value = dawn;
      lamps.forEach((l, i) => { const x = (i + .5) / 9 * .86, on = smooth(x, x + .03, lit) * (1 - smooth(6.6 + i * .16, 6.8 + i * .16, T)); l.parts.bulb.scale.setScalar(Math.max(.02, on * (1 + S(time * 9 + i) * .03))); });
      const gone = smooth(3.4, 7, T); moon.o.position.set(lerp(9, 17, smooth(0, 9, T)), 15.5 + S(time * .5) * .2 + gone * 22, -7.5); moon.o.rotation.z = S(time * .4) * .05 - .3; moon.o.visible = gone < 1;
      const up = smooth(4.6, 10.5, T); sun.o.visible = halo.visible = t > 4.4; if (sun.o.visible) { const y = lerp(-7, 18.5, up) + S(time * .7) * .18 * up; sun.o.position.set(0, y, -21.4); sun.o.rotation.z = S(time * .5) * .02; sun.parts.wheel.rotation.z = time * .1; sun.parts.back.rotation.z = -time * .07; halo.position.set(0, y, -20); sunMat.uniforms.k.value = up * .42; }
      birds.forEach((b) => { const i = b.i, q = (T - 7.2 - (i % 4) * .22) / 9; b.o.visible = q > 0 && q < 1; if (!b.o.visible) return; const row = Math.abs(i - 5), f = S(time * 7 + i * 1.3) * .55; b.o.position.set(lerp(-36, 40, q) - row * 1.7, 15 + q * 5 + (i - 5) * .75 + S(time * 1.3 + i) * .25, -6 - row * .3); b.o.rotation.set(0, PI / 2 - .3, 0); b.o.scale.setScalar(.72); b.parts.l.rotation.z = -f; b.parts.r.rotation.z = f; });
    },
  };
}
void clamp;
