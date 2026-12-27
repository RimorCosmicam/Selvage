// The end of the way in. Everything that would not keep still lets go, and there is light: a sun with the whole pattern in it,
// a small fire, a cup, and two of the same person sitting beside each other. Used as the great eye is: prepare, reset, begin, update.
import * as THREE from 'three';
import { Part, makeMaterial, box, sph, cyl, tor, lathe, tube, taper, ext, shape } from './build.js';
import { MINDS } from './minds.js';
import { U, clamp, damp, lerp, smooth } from './shared.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos;
const WHO = { spear: 'warrior', palms: 'monk', phone: 'modern', giant: 'sleeper', star: 'astronaut' };
const TONES = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const DAWN = { uTop: 0x3c2c8c, uMid: 0xb85c98, uBot: 0xf0946c, uGlow: 0x7c4030 };
const pop = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * (1 + .5 * S(k * PI)));

export function makeDaybreak() {
  const g = new THREE.Group(), mats = {}, mat = (k) => (mats[k] ||= makeMaterial(k)), put = (part, own) => { part.bake(); const parts = {}, o = part.spawn(own || mat, parts, true); g.add(o); return { o, parts }; };
  const plane = (w, h, frag, blend = THREE.AdditiveBlending) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: blend, uniforms: { k: { value: 0 }, uTime: U.uTime }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float k,uTime; void main(){ float r=length(v), an=atan(v.y,v.x); vec3 c=vec3(1.); float a=0.; ${frag} gl_FragColor=vec4(c,clamp(a,0.,1.));${TONES} }` })); g.add(m); return m; };
  // ring after ring of petals, the inner ones first; every line in it was somewhere in the places on the way down
  const sun = plane(56, 56, `float core=smoothstep(.135,.12,r)*smoothstep(0.,.12,k); float glow=pow(max(0.,1.-r),3.)*.34*k; float ray=pow(.5+.5*sin(an*16.+sin(uTime*.15)*2.),3.)*pow(max(0.,1.-r),2.)*.16*k; vec3 l=vec3(0.); float s=0.;
    for(int i=0;i<6;i++){ float f=float(i), n=6.+f*3., R=.16+f*.105, on=smoothstep(f*.11+.12,f*.11+.34,k), t=an+uTime*.035*(mod(f,2.)<.5?1.:-1.); float q=abs(sin(t*n*.5)); float d1=abs(r-R*(1.-.05*f*.3)-q*.085*on), d2=abs(r-R-.085*on+q*.085*on); float ln=(smoothstep(.0075,.002,d1)+smoothstep(.0075,.002,d2))*on; float fillp=smoothstep(.0,.05,q*.085+R-r)*smoothstep(-.02,.0,r-R+.0)*on; vec3 h=i<2?vec3(1.,.80,.42):i<4?vec3(1.,.55,.66):mod(f,2.)<.5?vec3(.72,.52,1.):vec3(.46,1.,.74); l+=h*(ln*.8+fillp*.13); s+=ln*.8+fillp*.13; }
    c=vec3(1.,.86,.58)*(glow+ray)+l*smoothstep(1.,.75,r)+vec3(1.,.97,.86)*core*1.05; a=min(1.,glow+ray+s+core); c/=max(a,.001);`); sun.position.set(0, 9.5, -40); sun.renderOrder = -5;
  const pool = plane(46, 46, `float w=k*1.15; float e=smoothstep(w,w-.3,r); float n6=0.; vec2 p=v*7.; for(int i=0;i<3;i++){ float t=float(i)*1.0472; vec2 q=vec2(cos(t)*p.x+sin(t)*p.y,-sin(t)*p.x+cos(t)*p.y); n6+=smoothstep(.06,.01,abs(fract(q.x)-.5)); } a=e*(pow(max(0.,1.-r),1.6)*.55+n6*.05*(1.-r))+smoothstep(.09,.0,abs(r-w))*.5*(1.-k); c=mix(vec3(1.,.84,.52),vec3(1.,.66,.62),r);`); pool.rotation.x = -PI / 2; pool.position.y = .09; pool.renderOrder = 3;

  const hearth = (() => { const p = new Part(); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; p.add(sph(.2 + (i % 3) * .03, 12, 9), { m: 'cloth', c: i & 1 ? 0x9c8ca4 : 0xb8a8b4, p: [S(a) * .72, .1, C(a) * .72], s: [1, .75, 1], w: .1 }); } for (let i = 0; i < 4; i++) { const a = i * 1.57 + .4; p.add(taper([[S(a) * .5, .08, C(a) * .5], [S(a) * -.1, .42, C(a) * -.1]], () => .075, 4, 8), { m: 'wood', c: 0x7c4c3c }); } for (let i = 0; i < 3; i++) p.part(`f${i}`, [0, .16, 0], [0, i * 1.05, 0]).add(lathe([[0, 0], [.3 - i * .07, .16], [.24 - i * .06, .5], [.09, .95 - i * .1], [0, 1.25 - i * .2]], 14), { m: 'glow', c: [0xff8a34, 0xffb84c, 0xfff0b0][i], s: [1, 1, .8], ao: 0 });
    p.add(lathe([[0, 0], [.13, .01], [.2, .14], [.21, .26], [.18, .26], [.16, .12], [0, .08]], 20), { m: 'wood', c: 0xc8845c, p: [1.15, .02, .55] }); p.add(tor(.2, .018, 20, 5), { m: 'thread', c: 0xffe0a0, p: [1.15, .2, .55], r: [PI / 2, 0, 0] }); return put(p); })(); // the cup, empty
  // one small thing kept from each place
  const kept = [
    (p) => { p.add(lathe([[0, .42], [.3, .34], [.52, .08], [.5, 0], [.16, .04]], 24), { m: 'gloss', c: 0xff8068 }); p.add(cyl(.12, .16, .4, 12), { c: 0xfff0d4, p: [0, -.14, 0] }); for (const [x, y, z] of [[.2, .34, .2], [-.24, .3, .16], [0, .4, -.1]]) p.add(sph(.07, 9, 6), { c: 0xffffff, p: [x, y, z] }); },
    (p) => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; p.add(taper([[S(a) * .08, 0, C(a) * .08], [S(a) * .36, .14, C(a) * .36], [S(a) * .58, .34, C(a) * .58]], (t) => .14 * S(Math.min(1, t * .85 + .15) * PI) + .01, 8, 8), { m: 'cloth', c: i & 1 ? 0xffc4a0 : 0xffa088 }); } p.add(sph(.14, 12, 9), { c: 0xffd860, p: [0, .1, 0] }); },
    (p) => { p.add(sph(.4, 24, 18), { m: 'gloss', c: 0xfffaf0 }); p.add(sph(.23, 18, 12), { m: 'gloss', c: 0x58c890, p: [0, 0, .25], s: [1, 1, .7] }); p.add(sph(.12, 12, 9), { m: 'eye', c: 0x120a1c, p: [0, 0, .38], s: [1, 1, .5] }); },
    (p) => { p.add(ext(shape([[-.3, -.4], [.26, -.5], [.42, .1], [.05, .56], [-.38, .2]]), .1, .03, 2), { m: 'gloss', c: 0xd8f0ff, flat: true }); p.add(sph(.05, 8, 6), { m: 'glow', c: 0xffffff, p: [.1, .16, .1], ao: 0 }); },
    (p) => { p.add(box(.6, .6, .6, .07), { m: 'wood', c: 0xfff0cc, r: [.4, .5, 0] }); p.add(box(.46, .46, .64, .04), { m: 'wood', c: 0xf0703c, r: [.4, .5, 0] }); },
    (p) => { p.add(lathe([[0, -.42], [.3, -.34], [.38, -.06], [.22, .26], [0, .66]], 20), { m: 'gloss', c: 0xb47cff }); },
    (p) => { p.add(cyl(.42, .42, .14, 26), { m: 'brass', c: 0xffc860, r: [PI / 2, 0, 0] }); p.add(cyl(.35, .35, .17, 24), { m: 'paper', c: 0xfffbec, r: [PI / 2, 0, 0] }); p.add(box(.05, .26, .02, .01), { m: 'felt', c: 0x4c2850, p: [0, .1, .1] }); p.add(box(.18, .05, .02, .01), { m: 'felt', c: 0xf0604c, p: [.07, 0, .1] }); },
    (p) => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; p.add(tor(.26, .025, 26, 6), { m: 'glow', c: i & 1 ? 0xc49cff : 0x8cffc0, p: [S(a) * .24, C(a) * .24, 0], ao: 0 }); } p.add(tor(.26, .025, 26, 6), { m: 'glow', c: 0xffe0a0, ao: 0 }); },
  ].map((f) => { const p = new Part(); f(p); return put(p).o; });

  const off = new THREE.Vector3(); let kit = '', me = null, other = null, t = -1; const base = {}, dawn = {}, ghost = {}; for (const k in DAWN) { base[k] = new THREE.Color(); dawn[k] = new THREE.Color(DAWN[k]); }
  const sit = (q, k, time, s) => { const P = q.parts; P.hips.position.y = lerp(q.hip, .2, k) + S(time * 1.5 + s) * .012 * k; for (const [n, d] of [['ll', 1], ['lr', -1]]) if (P[n]) { P[n].rotation.x = -1.42 * k; P[n].rotation.z = -d * .42 * k; P[n].rotation.y = d * .5 * k; } for (const [n, d] of [['al', 1], ['ar', -1]]) { P[n].rotation.x = -.62 * k; P[n].rotation.z = d * lerp(.12, .36, k); } P.head.rotation.x = -.16 * smooth(.6, 1, k); P.hips.scale.y = 1 + S(time * 1.5 + s) * .014; };
  const hide = () => { for (const o of [me?.o, other?.o, hearth.o, sun, pool, ...kept]) if (o) o.visible = false; };
  hide();
  return {
    group: g, get progress() { return t; },
    prepare(id = 'giant') { if (!WHO[id]) id = 'giant'; if (id === kit) return; kit = id; const cfg = MINDS[WHO[id]]; for (const q of [me, other]) if (q) { q.o.removeFromParent(); q.o.traverse((m) => m.geometry?.dispose()); }
      const one = (own) => { const p = new Part(); cfg.make(p); const q = put(p, own); q.hip = cfg.hip; q.o.scale.setScalar(cfg.size); if (q.parts.hand) q.parts.hand.visible = false; for (const n of ['ol', 'or']) if (id === 'giant' && q.parts[n]) q.parts[n].visible = true; for (const n of ['el', 'er']) if (id === 'giant' && q.parts[n]) q.parts[n].visible = false; return q; }; me = one(); other = one((k) => (ghost[k] ||= makeMaterial(k))); for (const k in ghost) if (ghost[k].emissive) ghost[k].emissive.setRGB(.5, .38, .2); if (t < 0) hide(); },
    reset() { if (t >= 0) for (const k in base) U[k]?.value.copy(base[k]); t = -1; hide(); },
    begin(p, a) { if (t >= 0) return; t = 0; const x = p.x - a.x, z = p.z - a.z, q = Math.min(1, Math.max(0, a.radius - 4.5) / Math.max(.01, Math.hypot(x, z))); g.position.set(a.x + x * q, 0, a.z + z * q); off.set(x - x * q, 0, z - z * q); for (const k in base) if (U[k]) base[k].copy(U[k].value); me.from = Math.atan2(p.aimX || 0, p.aimZ || -1); },
    update(dt, time) {
      if (t < 0) return; t += dt; const k = smooth(.6, 6.5, t), day = smooth(.4, 5, t); for (const n in base) U[n]?.value.copy(base[n]).lerp(dawn[n], day);
      sun.visible = pool.visible = true; sun.material.uniforms.k.value = k; sun.position.y = lerp(1, 10.5, smooth(.3, 6, t)); pool.material.uniforms.k.value = smooth(0, 3.4, t); const s = smooth(1.2, 2.8, t);
      me.o.visible = true; const w = smooth(.3, 1.9, t); me.o.position.set(lerp(off.x, -1.5, w), 0, off.z * (1 - w)); const to = PI, d = Math.atan2(S(to - me.from), C(to - me.from)); me.o.rotation.y = me.from + (d + .22) * smooth(.3, 1.4, t); sit(me, s, time, 0);
      const o = smooth(1.6, 3, t); other.o.visible = o > .01; other.o.position.set(1.5, 0, 0); other.o.rotation.y = PI - .22; other.o.scale.setScalar(MINDS[WHO[kit]].size * Math.max(.001, pop(clamp((t - 1.6) / .8, 0, 1)))); sit(other, 1, time, 1.4); for (const n in ghost) if (ghost[n].emissive) { const e = .22 + (1 - o) * 1 + S(time * 1.5) * .03; ghost[n].emissive.setRGB(e, e * .78, e * .42); }
      const h = clamp((t - 2.4) / .6, 0, 1); hearth.o.visible = h > 0; hearth.o.scale.setScalar(Math.max(.001, pop(h))); hearth.o.position.set(0, 0, -1.7); for (let i = 0; i < 3; i++) hearth.parts[`f${i}`].scale.set(1 + S(time * 9 + i) * .08, .9 + S(time * 11 + i * 2) * .16, 1);
      kept.forEach((m, i) => { const q = clamp((t - 3.2 - i * .32) / .7, 0, 1); m.visible = q > 0; if (!q) return; const a = PI * (.06 + i / 7 * .88) + S(time * .22) * .03; m.position.set(-C(a) * 13.5, 1.5 + S(a) * 9.6 + S(time * .9 + i * 1.7) * .25, -13); m.scale.setScalar(pop(q) * 1.5); m.rotation.set(S(time * .5 + i) * .2, S(time * .4 + i * 2) * .5, S(time * .6 + i) * .12); });
    },
  };
}
