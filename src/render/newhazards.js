// What the ten later places do to the ground under them, and what stands about in them because of it.
// Only the one reserved red marks what hurts. What only pushes, or helps, is pale, gold or the colour of water.
import * as THREE from 'three';
import { U, HOSTILE, clamp, damp, smooth } from './shared.js';
import { Part, material, makeMaterial, box, cyl, sph, tor, lathe, taper, tube, ext, shape } from './build.js';
import { sheet, spot, setSpot, setSheet } from './homerules.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos, both = (f) => { f(1); f(-1); };
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Euler(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const TONES = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
export const MASK = [0xff8c4c, 0x8cc8f4, 0xffe078]; // the grin, the one that weeps, the moon

/** Three faces to wear, about one across, looking along +z. */
function face(p, i, m = 'paper') {
  if (i === 2) p.add(sph(.5, 26, 18), { m, c: 0xfff0b0, c2: 0xf0b84c, s: [1, 1, .3] }); else p.add(sph(.5, 26, 18), { m, c: i ? 0xd8f0ff : 0xffb070, c2: i ? 0x6ca0e4 : 0xf0604c, s: [.88, 1.06, .32] });
  both((s) => { if (i === 0) { p.add(taper([[s * .08, .1, .16], [s * .2, .2, .16], [s * .34, .12, .12]], (t) => .055 * S(t * PI) + .02, 8, 6), { m: 'felt', c: 0x3c1430 }); p.add(taper([[s * .2, .46, .02], [s * .3, .68, 0], [s * .42, .74, .04]], (t) => .09 * (1 - t) + .02, 7, 7), { m, c: 0xf0604c }); } else if (i === 1) { p.add(taper([[s * .08, .16, .16], [s * .2, .06, .16], [s * .32, .04, .12]], (t) => .05 * S(t * PI) + .02, 8, 6), { m: 'felt', c: 0x1c2450 }); p.add(lathe([[0, -.1], [.05, -.06], [0, .1]], 10), { m: 'gloss', c: 0x4c8cf0, p: [s * .2, -.1, .17] }); } else { p.add(sph(.06, 10, 8), { m: 'felt', c: 0x54304c, p: [s * .18, .1, .14], s: [1.3, .5, .6] }); p.add(sph(.08, 10, 8), { m, c: 0xff9c7c, p: [s * .28, -.08, .11], s: [1, 1, .4] }); } });
  const g = i === 0 ? .22 : i === 1 ? -.12 : .05; p.add(taper([[-.2, -.18 + (i === 1 ? -.08 : 0), .14], [0, -.18 - g, .17], [.2, -.18 + (i === 1 ? -.08 : 0), .14]], (t) => (i === 0 ? .06 : .03) * S(t * PI) + .012, 10, 7), { m: 'felt', c: i === 1 ? 0x1c2450 : 0x3c1430 }); return p;
}
/** What the tricks of these places put down to be walked to: see tricks.js. */
export function newMarks() {
  const out = {}, plug = new Part(); plug.add(box(.9, .5, .7, .12), { m: 'gloss', c: 0xfff0d0, p: [0, .5, 0] }); both((s) => plug.add(box(.1, .1, .44, .02), { m: 'brass', c: 0xffd070, p: [s * .2, .5, .5] })); plug.add(tube([[0, .5, -.35], [.1, .3, -.8], [-.3, .1, -1.1], [.1, .08, -1.5]], .08, 16, 7), { m: 'felt', c: 0x4c3460 }); plug.add(sph(.12, 10, 8), { m: 'glow', c: 0xffd070, p: [0, .8, 0], ao: 0 }); plug.bake(); out.plug = plug;
  for (let i = 0; i < 3; i++) { const p = new Part(), q = p.part('f', [0, .3, 0], [-1.15, 0, 0]); face(q, i); p.bake(); out[`face${i + 1}`] = p; } return out;
}

const FACETS = `float an=atan(p.x,p.y)-uW; float n=6.2832/12.; float k=floor(an/n+.5), f=an-k*n; float mir=abs(f); vec2 q=vec2(sin(mir),cos(mir))*r*R;`;

export function createNewRules(scene) {
  const five = (f) => Array.from({ length: 5 }, f), lazy = {}, once = (k, f) => (lazy[k] ||= f());
  const spots = Array.from({ length: 16 }, () => spot(scene));
  const spawn = (part, parts = {}, mat = (k) => material(k)) => { if (!part.meshes) part.bake(); const o = part.spawn(mat, parts); o.visible = false; scene.add(o); return o; };
  const inst = (part, n) => { if (!part.meshes) part.bake(); return part.meshes.map(({ kind, geo }) => { const m = new THREE.InstancedMesh(geo, material(kind), n); m.count = 0; m.frustumCulled = false; m.castShadow = kind !== 'glow'; m.visible = false; scene.add(m); return m; }); };
  const put = (ms, i, x, y, z, ry, sx, sy = sx, sz = sx, rx = 0, rz = 0) => { M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), V.set(sx, sy, sz)); for (const m of ms) m.setMatrixAt(i, M); };
  const done = (ms, n) => { for (const m of ms) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; } };
  /** A strip along a line: fills with danger while it warns. */
  const strips = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { L: { value: 1 }, W: { value: 1 }, t: { value: 0 }, uA: { value: 1 }, uCol: { value: new THREE.Color(HOSTILE) } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform float L,W,t,uA; uniform vec3 uCol; void main(){ float x=abs(v.y-.5)*W, e=min(W*.5-x,min(v.x,1.-v.x)*L); float a=max(smoothstep(.16,.08,e)*.95,.16+step(x,W*.5*t)*.28); gl_FragColor=vec4(uCol,a*uA);${TONES} }` })); m.renderOrder = 4; m.visible = false; scene.add(m); return m; });
  const strip = (i, l, t, a) => { const m = strips[i], dx = l.x2 - l.x, dz = l.z2 - l.z, L = Math.hypot(dx, dz), u = m.material.uniforms; m.visible = a > .01; m.position.set((l.x + l.x2) / 2, .06, (l.z + l.z2) / 2); m.rotation.y = -Math.atan2(dz, dx); m.scale.set(L, 1, l.width); u.L.value = L; u.W.value = l.width; u.t.value = t; u.uA.value = a; };

  // ---- the Allotment
  const spray = () => once('spray', () => {
    const p = new Part(); p.add(lathe([[0, 0], [.62, 0], [.6, .1], [.24, .18], [.15, .5], [0, .52]], 20), { m: 'brass', c: 0xe0b058, c2: 0x9c6c3c }); p.add(tube([[.4, .08, 0], [1.2, .07, .5], [1.6, .07, 1.6], [.6, .07, 2.4]], .09, 26, 8), { m: 'gloss', c: 0x4ca45c }); const h = p.part('head', [0, .56, 0]); h.add(cyl(.17, .2, .2, 14), { m: 'gloss', c: 0xe8584c }); both((s) => { h.add(taper([[0, .05, s * .1], [0, .12, s * .5], [0, .3, s * .74]], () => .065, 8, 8), { m: 'brass', c: 0xf0c868 }); h.add(cyl(.1, .07, .12, 10), { m: 'gloss', c: 0xf4e0a0, p: [0, .34, s * .8], r: [s * .9, 0, 0] }); });
    const list = five(() => { const parts = {}; return { o: spawn(p, parts), parts }; }), d = new Part(); d.add(sph(1, 7, 5), { m: 'glow', c: 0xd8f4ff, ao: 0 });
    const wetS = sheet(scene, `float k=0.; for(int i=0;i<2;i++){ vec2 u=uDir*(i==0?1.:-1.); float l=dot(p,u), w=abs(dot(p,vec2(-u.y,u.x))); k=max(k,smoothstep(1.05,.7,w+ns(p*2.)*.3)*smoothstep(.5,1.4,l)); } float s=ns(p*5.+uTime*3.); c=mix(vec3(.28,.46,.62),vec3(.86,.97,1.),smoothstep(.66,.8,s)); a=k*(.34+.3*smoothstep(.66,.8,s));`);
    return { list, drops: inst(d, 150), wetS, all: [...list.map((l) => l.o), wetS] };
  });
  // ---- the Scrapyard
  const magnet = () => once('magnet', () => {
    const beam = new Part(); beam.add(box(1, .34, .5, .04), { m: 'gloss', c: 0xf0b83c }); const post = new Part(); both((s) => { post.add(cyl(.14, .18, 7.2, 8), { m: 'gloss', c: 0xf0b83c, c2: 0xa86c34, p: [0, 3.5, s * .8], r: [s * -.11, 0, 0] }); }); for (let i = 0; i < 4; i++) post.add(box(.12, .12, 1.5 - i * .24, .03), { m: 'steel', c: 0x5c5c74, p: [0, 1 + i * 1.5, 0] }); post.add(box(1, .3, 2.4, .08), { m: 'steel', c: 0x44445c, p: [0, -.02, 0] });
    const frames = five(() => ({ beam: spawn(beam), a: spawn(post), b: spawn(post) }));
    const g = new Part(); g.add(box(1.3, .5, 1.1, .1), { m: 'gloss', c: 0xe05a40, p: [0, 0, 0] }); const G = spawn(g), c = new Part(); c.add(cyl(.05, .05, 1, 6), { m: 'steel', c: 0x34344c, p: [0, .5, 0] }); const cable = spawn(c);
    const h = new Part(); h.add(tor(1, .4, 34, 12, PI), { m: 'gloss', c: 0xe8483c, p: [0, .8, 0] }); both((s) => { h.add(cyl(.4, .4, .5, 20), { m: 'gloss', c: 0xe8483c, p: [s, .56, 0] }); h.add(cyl(.42, .42, .4, 20), { m: 'steel', c: 0xe8ecf4, p: [s, .14, 0] }); }); h.add(cyl(.12, .12, .5, 8), { m: 'steel', c: 0x44445c, p: [0, 2.3, 0] }); const head = spawn(h);
    const field = new THREE.Mesh(new THREE.CylinderGeometry(.5, 1, 1, 36, 1, true).translate(0, .5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, uTime: U.uTime }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float k,uTime; void main(){ float s=smoothstep(.75,1.,sin((v.y*7.+uTime*5.)*3.)); gl_FragColor=vec4(vec3(1.,.82,.4)*(.10+s*.32)*k,1.); }' })); field.visible = false; field.renderOrder = 7; scene.add(field);
    return { frames, G, cable, head, field, all: [...frames.flatMap((f) => [f.beam, f.a, f.b]), G, cable, head, field] };
  });
  // ---- the Harbour
  const ebb = () => once('ebb', () => { const list = five(() => sheet(scene, `float line=uW+(ns(vec2(ac*.5,uTime*.35))-.5)*1.1; float d=al-line, k=smoothstep(0.,.3,d); vec2 q=vec2(ac*.5,al*.8+uTime*.8); float n=ns(q+ns(q*2.)*.7), n2=ns(p*1.7-uTime*.5); float w=pow(1.-abs(n-.5)*2.,8.)*.6+pow(1.-abs(n2-.5)*2.,10.)*.4; c=mix(vec3(.24,.66,.70),vec3(.04,.26,.42),smoothstep(0.,6.,d)); c=mix(c,vec3(.86,.99,.97),w*.8); float foam=smoothstep(.65,.05,abs(d-.25+(n2-.5)*.5)); c=mix(c,vec3(1.),foam*.9); a=max(k*.84,foam*step(-.3,d)); float wet=smoothstep(-3.2,0.,d)*(1.-k); a=max(a,wet*.18); c=mix(c,vec3(.10,.18,.26),wet*(1.-foam));`)); return { list, all: list }; });
  // ---- the Root Cathedral
  const sprout = () => once('sprout', () => {
    const p = new Part(); p.add(taper(Array.from({ length: 12 }, (_, i) => [i / 11 - .5, .02 + Math.abs(S(i * 1.7)) * .06, S(i * 2.1) * .3]), (t) => .13 + S(t * 20) * .03, 46, 8), { m: 'wood', c: 0xa88470, c2: 0x54405c }); for (let i = 0; i < 7; i++) { const x = i / 7 - .42, s = i & 1 ? 1 : -1; p.add(taper([[x, .03, 0], [x + .01, .05, s * .4], [x + .03, .02, s * .8]], (t) => .08 * (1 - t) + .02, 8, 6), { m: 'wood', c: 0x987868, c2: 0x54405c }); }
    const s = new Part(); s.add(taper([[0, -.2, 0], [.1, .8, .06], [-.12, 1.7, 0], [.14, 2.5, -.06]], (t) => .26 * (1 - t) + .02, 14, 8), { m: 'wood', c: 0xe0b890, c2: 0x7c5070 }); s.add(taper([[0, .7, 0], [.34, 1.1, .1], [.5, 1.6, 0]], (t) => .11 * (1 - t) + .015, 8, 6), { m: 'wood', c: 0xd0a080 }); return { roots: inst(p, 30), spikes: inst(s, 60), all: [] };
  });
  // ---- the Glowing Deep
  const glow = () => once('glow', () => {
    const p = new Part(); p.add(lathe([[0, 0], [.5, .02], [.34, .2], [.14, .5], [.12, .9], [0, .92]], 18), { m: 'wax', c: 0x7c9cc8, c2: 0x34406c }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; p.add(taper([[S(a) * .1, .8, C(a) * .1], [S(a) * .46, 1.05, C(a) * .46], [S(a) * .3, 1.6, C(a) * .3]], (t) => .14 * S(Math.min(1, t * .8 + .15) * PI) + .02, 10, 7), { m: 'wax', c: 0xa8c4e4, c2: 0x5c70a4 }); } const b = p.part('bulb', [0, 1.22, 0]); b.add(sph(.3, 18, 13), { m: 'glow', c: 0xb8fff0, ao: 0 });
    const list = Array.from({ length: 25 }, () => { const parts = {}, mats = {}; const o = spawn(p, parts, (k) => (k === 'glow' ? (mats[k] ||= makeMaterial(k)) : material(k))); return { o, parts, mats, k: 0 }; });
    const pools = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, uTime: U.uTime }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform float k,uTime; void main(){ float r=length(v); if(r>1.) discard; float a=atan(v.y,v.x); float w=.5+.5*sin(a*5.+sin(r*9.-uTime*1.4)*2.); float rim=smoothstep(.06,.02,abs(r-.95)); vec3 c=mix(vec3(.20,.95,.80),vec3(.45,.55,1.),r)*(pow(1.-r,1.2)*.62+w*.07)+vec3(.6,1.,.9)*rim*.5; gl_FragColor=vec4(c*k,1.); }' })); m.renderOrder = 3; m.visible = false; scene.add(m); return m; });
    return { list, pools, all: [...list.map((l) => l.o), ...pools] };
  });
  // ---- the Paper Sky
  const tear = () => once('tear', () => {
    const hole = sheet(scene, `float w=uW+(ns(vec2(al*1.4,sign(ac)*4.))-.5)*.55*step(.2,uW), e=w-abs(ac); float k=smoothstep(0.,.06,e); vec2 q=vec2(al*.12,ac*.2)+uTime*.05; float n=ns(q*3.)*.6+ns(q*7.)*.4; c=mix(vec3(.10,.05,.26),vec3(.30,.44,.78),n); float s=step(.985,hs(floor(p*5.)))*step(.2,uW); c+=s*vec3(1.,.95,.8); float ed=smoothstep(.34,.05,e); c=mix(c,vec3(.02,.01,.08),smoothstep(.9,.2,e)*.7); float white=smoothstep(-.32,-.02,e)*(1.-k); a=max(k,white*step(.2,uW)); c=mix(c,vec3(1.,.98,.92),white*(1.-k)); ed*=0.; float fold=smoothstep(.07,.02,abs(ac)); if(uW<.2){ a=fold*.7*step(.4,fract(al*.7)); c=vec3(.93,.90,1.); }`, {}, 3), others = five(() => sheet(scene, 'float fold=smoothstep(.07,.02,abs(ac)); a=fold*.55*step(.4,fract(al*.7)); c=vec3(.93,.90,1.);'));
    const flap = Array.from({ length: 2 }, () => { const g = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true, 0, 4).rotateZ(PI / 2), m = new THREE.Mesh(g, makeMaterial('paper')); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(.95), 3)); m.castShadow = true; m.visible = false; scene.add(m); return m; }); return { hole, others, flap, all: [hole, ...others, ...flap] };
  });
  // ---- the Carnival Of Masks
  const masks = () => once('masks', () => { const kinds = [0, 1, 2].map((i) => { const p = new Part(); face(p, i, 'gloss'); return inst(p, 40); }); return { kinds, all: [] }; });
  // ---- the Kaleidoscope: panes that turn against each other over the whole floor, and the slice of light
  const facets = () => once('facets', () => {
    const list = five(() => sheet(scene, `${FACETS} float g=0.; vec2 u=q*.42; for(int i=0;i<3;i++){ float z=float(i); vec2 d=vec2(cos(z*2.1+uTime*.13),sin(z*2.1+uTime*.13)); g+=floor(dot(u,d)+uTime*.12*(z-1.)); u=vec2(abs(u.x-.8),u.y*1.1); } float h=fract(g*.37); vec3 k1=.5+.5*cos(6.2832*(h+vec3(.02,.34,.60))); c=mix(k1,vec3(.80,.68,1.),.25); float gl=smoothstep(.985,1.,sin(q.x*3.+q.y*2.+uTime*1.3)); a=.17*smoothstep(1.,.9,r)+gl*.25;`, {}, 2));
    const slice = sheet(scene, `float g=atan(p.x,p.y)-uW; g=abs(mod(g+1.5708,3.14159)-1.5708); float k=smoothstep(.46,.43,g), rim=smoothstep(.16,.05,abs(g-.45)*r*R); float sh=.5+.5*sin(r*R*1.6-uTime*2.4); c=mix(vec3(1.,.90,.58),vec3(1.),rim); a=(k*(.24+.10*sh)+rim*.75)*smoothstep(1.,.95,r)*smoothstep(.03,.1,r);`, {}, 3); return { list, slice, all: [...list, slice] };
  });
  // ---- the Breakthrough: it breathes, it opens, and somebody is looking over the edge
  const bloom = () => once('bloom', () => {
    const list = five(() => sheet(scene, `float an=atan(p.y,p.x), B=.5+.5*sin(uTime*.9); float s=6.2832/8.; float m=abs(mod(an+r*1.4*sin(uTime*.35),s)-s*.5); vec2 q=vec2(cos(m),sin(m))*(log(r*9.+.35)*1.15-uTime*.23); float f=0.; for(int i=0;i<4;i++){ q=abs(fract(q)-.5)*1.62; q=mat2(.8,.6,-.6,.8)*q; f+=exp(-9.*abs(length(q)-.52)); } vec3 h=.5+.5*cos(6.2832*(r*1.2-uTime*.11+vec3(.48,.16,.72))); c=mix(h,vec3(1.,.95,.8),clamp(f*.18,0.,.5)); c=mix(c,vec3(.10,.42,.52),.35); a=clamp(f*.24,0.,.36)*(.45+.45*B)*smoothstep(1.,.93,r);`));
    const pt = new Part(); pt.add(taper([[0, 0, 0], [0, .12, .5], [0, .4, 1], [0, .34, 1.4]], (t) => .42 * S(Math.min(1, t * .78 + .2) * PI) + .02, 14, 12), { m: 'gloss', c: 0xff9cd0, c2: 0x8c4cf0, s: [1, .34, 1] }); pt.add(taper([[0, .14, .2], [0, .28, .7], [0, .48, 1.2]], () => .03, 8, 5), { m: 'glow', c: 0xffe88c, ao: 0 }); const core = new Part(); core.add(sph(.34, 16, 12), { m: 'glow', c: 0xffe070, ao: 0, s: [1, .7, 1] });
    // the great petals the whole stage is the middle of
    const big = new Part(); big.add(taper([[0, -.6, -.6], [0, -.1, 1.6], [0, .5, 4], [0, .3, 6]], (t) => 2.7 * S(Math.min(1, t * .84 + .16) * PI) + .05, 26, 18), { m: 'cloth', c: 0xe070d8, c2: 0x5c34b4, s: [1, .16, 1] }); for (const x of [-.9, 0, .9]) big.add(taper([[x * .5, .22, .2], [x * 1.1, .34, 2.6], [x * .7, .42, 4.8]], (t) => .07 * (1 - t) + .02, 12, 6), { m: 'glow', c: x ? 0x5cf0dc : 0xffe070, ao: 0 }); for (let i = 0; i < 3; i++) { big.add(sph(.42 - i * .08, 18, 12), { m: 'gloss', c: 0xfff8ec, p: [0, .42, 1.6 + i * 1.3], s: [1.3, .34, .9] }); big.add(sph(.2 - i * .035, 14, 10), { m: 'gloss', c: 0x2ccab4, p: [0, .54, 1.6 + i * 1.3], s: [1, .4, 1], ao: 0 }); big.add(sph(.1 - i * .02, 10, 8), { m: 'eye', c: 0x120a1c, p: [0, .62, 1.6 + i * 1.3], s: [1, .4, 1], ao: 0 }); }
    // the ones who watch: nothing but a face, a great many hats, and hands on the edge
    const w = new Part(), COL = [0xffc83c, 0x4ce4d0, 0xff6ca8]; w.add(sph(1.5, 30, 22), { m: 'gloss', c: 0xfff4e8, c2: 0xe878d0, s: [1.05, 1.1, .9] }); both((s) => { w.add(sph(.46, 20, 14), { m: 'eye', c: 0x120a1c, p: [s * .58, .2, 1.14], s: [1, 1.3, .4], ao: 0 }); w.add(tor(.24, .07, 20, 6), { m: 'glow', c: 0x74ffe4, p: [s * .58, .2, 1.34], ao: 0 }); w.add(sph(.24, 14, 9), { c: 0xff94ac, p: [s * 1.04, -.34, .9], s: [1, .7, .4] }); for (let i = 0; i < 3; i++) w.add(cap3(s * 1.5 + (i - 1) * .3, -1.7, 1.5), { m: 'gloss', c: 0xfff4e8 }); }); w.add(taper([[-.62, -.44, 1.18], [0, -.78, 1.32], [.62, -.44, 1.18]], (t) => .13 * S(t * PI) + .03, 14, 8), { m: 'felt', c: 0xc02c60 });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 7 - j; i++) { const a = (i - (6 - j) / 2) * .38, l = 1.4 + j * .7; w.add(taper([[S(a) * 1.2, .9 + C(a) * .4, -.2 - j * .3], [S(a) * (1.4 + l * .5), 1.2 + C(a) * l * .8, -.3 - j * .3], [S(a) * (1.3 + l), 1.2 + C(a) * l * 1.3, -.1 - j * .3]], (t) => .3 * S(Math.min(1, t * .8 + .2) * PI) + .04, 12, 9), { m: 'gloss', c: COL[(i + j) % 3] }); w.add(sph(.16, 10, 8), { m: 'glow', c: 0xfff4b8, p: [S(a) * (1.3 + l), 1.24 + C(a) * l * 1.3, -.1 - j * .3], ao: 0 }); }
    const eyes = Array.from({ length: 5 }, () => spawn(w)); return { list, petals: inst(pt, 7 * 8), cores: inst(core, 7), big: inst(big, 14), eyes, all: [...list, ...eyes] };
  });
  function cap3(x, y, z) { return new THREE.CapsuleGeometry(.16, .5, 5, 10).rotateX(.5).translate(x, y, z); }
  // ---- the Static
  const skip = () => once('skip', () => { const s = sheet(scene, `float t=floor(uTime*24.); float n=hs(floor(p*7.)+t), line=step(.86,ns(vec2(p.y*2.2+t*3.,t))); float bar=smoothstep(.12,0.,abs(fract(p.y*.05-uTime*.7)-.5)); c=mix(vec3(.62,.70,.92),vec3(1.),n); a=(n*n*.42+line*.3+bar*.25)*uW; float idle=step(.965,hs(floor(p*3.)+floor(uTime*8.)))*.3; a=max(a,idle);`, {}, 3); return { s, all: [s] }; });

  const st = { arena: -1, warnT: 0, dark: 0, k: 0, open: 0, shake: 0, act: 0, flash: 0, sea: 0, spike: 0, lanes: [], face: 0 };
  const makers = { spray, magnet, ebb, sprout, glow, tear, masks, facets, bloom, skip };
  const instances = () => [lazy.spray?.drops, lazy.sprout?.roots, lazy.sprout?.spikes, ...(lazy.masks?.kinds ?? []), lazy.bloom?.petals, lazy.bloom?.cores, lazy.bloom?.big].filter(Boolean);
  const hide = () => { for (const m of [...spots, ...strips]) m.visible = false; for (const k in lazy) for (const o of lazy[k].all) o.visible = false; for (const ms of instances()) done(ms, 0); };
  let was = '';
  return {
    get shake() { return st.shake; }, warm(id) { makers[id]?.(); },
    clear() { hide(); Object.assign(st, { arena: -1, warnT: 0, dark: 0, k: 0, open: 0, shake: 0, act: 0, flash: 0, sea: 0, spike: 0, lanes: [] }); was = ''; },
    event(e) { if (e.type === 'burstRoots' || e.type === 'inbloom') { st.spike = 1; st.shake = .25; } else if (e.type === 'clang') st.shake = .35; else if (e.type === 'masks' || e.type === 'skipped') st.flash = 1; else if (e.type === 'tearing') st.shake = .2; },
    /** heights: how tall each kind of enemy is, for whatever is worn on top. */
    update(state, dt, time, heights) {
      const r = state.rule || {}, id = r.id, live = state.fighting, A = state.layout.arenas, a = A[state.arena] || A[0], run = state.phase === 'playing' ? dt : 0;
      if (was !== id) { hide(); was = id; } if (!makers[id]) return;
      const X = makers[id](), on = live && r.active, warn = live && r.warn; st.warnT = warn ? st.warnT + run : 0; st.act = on ? st.act + run : 0; st.shake = damp(st.shake, 0, 7, dt); st.flash = damp(st.flash, 0, 5, dt); st.spike = damp(st.spike, 0, 2.6, dt);
      const LEN = { magnet: 1.5, sprout: 1.5, bloom: 1.6, tear: 1.6, ebb: 1.5, skip: 1.1, masks: 1 }, t = clamp(st.warnT / (LEN[id] || 1), 0, 1); let n = 0; const next = () => spots[Math.min(n++, spots.length - 1)];
      const each = (f) => { for (let i = 0; i < 5; i++) f(A[i]?.side && !A[i].lay ? null : A[i], i); };

      if (id === 'spray') {
        each((q, i) => { const l = X.list[i]; l.o.visible = !!q; if (!q) return; l.o.position.set(q.x, 0, q.z); l.parts.head.rotation.y = i === state.arena && live ? r.ang : (q.lay?.ang ?? 0) + time * .05; });
        st.k = damp(st.k, on ? 1 : 0, 4, dt); const g = r.ang || 0; setSheet(X.wetS, a, st.k, S(g), C(g)); let c = 0; if (st.k > .05) for (const s of [1, -1]) for (let i = 0; i < 72; i++) { const u = (i / 72 + time * .55) % 1, w = (S(i * 7.3) * .5) * (1.7 * u + .1), L = a.radius * .96 * u * st.k + .8, back = -u * .16, G = g + back * .6; put(X.drops, c++, a.x + S(G) * s * L + C(G) * w, .9 + S(u * PI) * 1.7 - u * .75, a.z + C(G) * s * L - S(G) * w, 0, .07 + (i % 4) * .025, .07 + (i % 3) * .04); } done(X.drops, c);
      }
      if (id === 'magnet') {
        each((q, i) => { const f = X.frames[i]; for (const o of [f.beam, f.a, f.b]) o.visible = !!q; if (!q) return; const g = q.lay?.ang ?? 0, dx = C(g), dz = S(g), L = q.radius + 1.7; f.beam.position.set(q.x, 7, q.z); f.beam.rotation.y = -g; f.beam.scale.set(L * 2 + 1, 1, 1); f.a.position.set(q.x + dx * L, 0, q.z + dz * L); f.b.position.set(q.x - dx * L, 0, q.z - dz * L); f.a.rotation.y = f.b.rotation.y = -g; });
        const g = a.lay?.ang ?? 0, x = live ? r.x : a.x, z = live ? r.z : a.z, down = live ? r.u || 0 : 0, y = 5.2 - (down * down * (3 - 2 * down)) * 4.4 - (on && r.lanes?.length ? 0 : 0); st.hy = damp(st.hy ?? 5.2, y, 14, dt); st.mx = damp(st.mx ?? x, x, 20, dt); st.mz = damp(st.mz ?? z, z, 20, dt); if (Math.hypot(st.mx - x, st.mz - z) > 6) { st.mx = x; st.mz = z; }
        X.G.visible = X.head.visible = X.cable.visible = true; X.G.position.set(st.mx, 6.85, st.mz); X.G.rotation.y = -g; X.head.position.set(st.mx, st.hy, st.mz); X.head.rotation.set(0, -g, S(time * 2) * .05); X.cable.position.set(st.mx, st.hy + 2.4, st.mz); X.cable.scale.set(1, Math.max(.05, 6.7 - st.hy - 2.4), 1);
        X.field.visible = warn || (on && !!r.lanes?.length); if (X.field.visible) { X.field.position.set(st.mx, 0, st.mz); X.field.scale.set(r.radius, Math.max(.4, st.hy), r.radius); X.field.material.uniforms.k.value = warn ? .4 + t * .8 : 1; }
        if (warn) setSpot(next(), r.x, r.z, r.radius, t, .5 + t * .5, 1, 0xffc850); if (on) for (const l of r.lanes || []) setSpot(next(), l.x, l.z, l.radius, clamp(st.act / 1.85, 0, 1), 1, 0, HOSTILE);
      }
      if (id === 'ebb') { st.sea = damp(st.sea, live ? r.u || 0 : 0, 9, dt); each((q, i) => { const m = X.list[i]; if (!q) { m.visible = false; return; } const g = q.lay?.ang ?? 0, k = i === state.arena ? Math.max(st.sea, warn ? .10 + .04 * S(time * 5) : .05) : .05; setSheet(m, q, 1, C(g), S(g), q.radius * (1 - k) * (k > .06 ? 1 : .955)); }); }
      if (id === 'sprout') {
        let c = 0, h = 0; each((q, i) => { for (const l of q?.lay?.roots ?? []) { const dx = l.x2 - l.x, dz = l.z2 - l.z; if (c < 30) put(X.roots, c++, (l.x + l.x2) / 2, 0, (l.z + l.z2) / 2, -Math.atan2(dz, dx), Math.hypot(dx, dz) * .97, 1, 1.2); } void i; }); done(X.roots, c);
        const L = live && (warn || on) ? r.lanes || [] : []; if (L.length) st.lanes = L; L.forEach((l, i) => i < 6 && strip(i, l, on ? 1 : t, on ? .7 : .45 + t * .55)); for (let i = L.length; i < 6; i++) strips[i].visible = false;
        if (st.spike > .03) for (const l of st.lanes) { const dx = l.x2 - l.x, dz = l.z2 - l.z, N = 18; for (let i = 0; i < N && h < 60; i++) { const u = (i + .5) / N, q = clamp(st.spike * 1.5, 0, 1), w = S(i * 5.1) * .45; put(X.spikes, h++, l.x + dx * u - dz / Math.hypot(dx, dz) * w, -(1 - q) * 2.4, l.z + dz * u + dx / Math.hypot(dx, dz) * w, i * 2.4, .9 + (i % 3) * .14, q * (.7 + (i % 4) * .14), .9); } } done(X.spikes, h);
      }
      if (id === 'glow') {
        st.dark = damp(st.dark, .52, 2, dt); U.uDark.value = Math.max(U.uDark.value, st.dark); let j = 0; each((q, i) => (q?.lay?.lamps ?? []).forEach((l, m) => { if (j >= 25) return; const o = X.list[j++], R = i === state.arena && r.lanes?.[m]; o.k = damp(o.k, R && R.lit > 0 ? 1 : 0, 7, dt); o.o.visible = true; o.o.position.set(l.x, 0, l.z); const b = 1 + o.k * .7 + S(time * 2 + m * 2 + i) * .05; o.parts.bulb.scale.setScalar(b); if (o.mats.glow) o.mats.glow.color.setScalar(.34 + o.k * 1.5 + .08 * S(time * 3 + m)); })); for (; j < 25; j++) X.list[j].o.visible = false;
        X.pools.forEach((m, i) => { const l = live && r.lanes?.[i]; const u = m.material.uniforms; u.k.value = damp(u.k.value, l && l.lit > 0 ? Math.min(1, l.lit / 1.2) : 0, 6, dt); m.visible = u.k.value > .01; if (l) { m.position.set(l.x, .05 + i * .002, l.z); m.scale.set(l.radius, 1, l.radius); if (l.rest <= 0) setSpot(next(), l.x, l.z, 1.25, 0, .5 + .2 * S(time * 3 + i), 1, 0x9cffe8); } });
      }
      if (id === 'tear') {
        st.open = damp(st.open, on ? r.width || 0 : 0, 16, dt); each((q, i) => { const g = q?.lay?.ang ?? 0, off = q?.lay?.off ?? 0, m = X.others[i]; if (!q || (i === state.arena && live)) { m.visible = false; return; } m.material.uniforms.uOff.value = off; setSheet(m, q, 1, C(g), S(g)); });
        if (live) { const m = X.hole; m.visible = true; const u = m.material.uniforms, ac = -(r.x - a.x) * r.dz + (r.z - a.z) * r.dx; m.position.set(a.x, .037, a.z); m.scale.setScalar(a.radius * .985); u.R.value = a.radius * .985; u.uA.value = 1; u.uDir.value.set(r.dx, r.dz); u.uW.value = st.open / 2; u.uOff.value = ac; } else X.hole.visible = false;
        const h = Math.sqrt(Math.max(1, a.radius ** 2 - (a.lay?.off ?? 0) ** 2)) - .2; X.flap.forEach((f, i) => { const s = i ? -1 : 1, k = st.open / 3.3; f.visible = live && k > .06; if (!f.visible) return; const w = st.open / 2 + .28 * k; f.position.set(r.x + r.dz * s * w, .3 * k, r.z - r.dx * s * w); f.rotation.set(0, -Math.atan2(r.dz, r.dx) + (s > 0 ? 0 : PI), 0); f.scale.set(h * 1.9, .34 * k, .34 * k); });
        if (warn) strip(0, { x: r.x - r.dx * h, z: r.z - r.dz * h, x2: r.x + r.dx * h, z2: r.z + r.dz * h, width: 3.3 }, t, .45 + t * .5); else strips[0].visible = false;
      }
      if (id === 'masks') { const c = [0, 0, 0]; if (live) for (const e of state.enemies) { if (e.mask === undefined || e.spawnT > .3) continue; const k = e.mask, i = c[k]; if (i >= 40) continue; c[k]++; const boss = heights(e), q = Math.max(.9, e.radius * (boss.boss ? 1.05 : 1.25)) * (1 + st.flash * .5), y = boss.y; put(X.kinds[k], i, e.x + S(e.facing) * e.radius * .5, y * .68 + S(time * 3 + e.uid) * .05, e.z + C(e.facing) * e.radius * .5, e.facing + st.flash * 9, q, q, q, -.5); } X.kinds.forEach((m, i) => done(m, c[i])); if (warn) for (const e of state.enemies) if (e.mask !== undefined && n < 14) setSpot(next(), e.x, e.z, e.radius * 1.7, 0, t * .8, 1, 0xffe0a0); }
      if (id === 'facets') { each((q, i) => { if (q) setSheet(X.list[i], q, 1, 0, 1, time * (i & 1 ? .08 : -.08)); else X.list[i].visible = false; }); st.k = damp(st.k, on ? 1 : 0, 4, dt); setSheet(X.slice, a, st.k, 0, 1, r.ang || 0); }
      if (id === 'bloom') {
        each((q, i) => { if (q) setSheet(X.list[i], q, i === state.arena ? .8 : .5); else X.list[i].visible = false; }); const L = live && (warn || on) ? r.lanes || [] : []; if (L.length) st.lanes = L; for (const l of L) setSpot(next(), l.x, l.z, l.radius, on ? 1 : t, on ? .7 : .5 + t * .5, 0, HOSTILE);
        let c = 0, d = 0; const up = Math.max(warn ? t * .22 : 0, clamp(st.spike * 1.6, 0, 1)); if (up > .03) for (const l of st.lanes) { for (let i = 0; i < 8; i++) put(X.petals, c++, l.x, .02, l.z, i / 8 * TAU + (1 - up) * 1.6, l.radius * .72 * up, l.radius * .72 * up, l.radius * .68 * up, -1.25 * (1 - up) - .1); put(X.cores, d++, l.x, .1, l.z, 0, l.radius * up * .7); } done(X.petals, c); done(X.cores, d);
        // the stage opens and shuts, further on the side away from us so that nothing comes between
        st.open = damp(st.open, on ? 1 : warn ? .55 : .22 + .16 * S(time * .8), 3, dt); let b = 0; const R = a.radius + 1.1; for (let i = 0; i < 14; i++) { const g = (i + .5) / 14 * TAU, far = smooth(.35, -.7, C(g)); put(X.big, b++, a.x + S(g) * R, -.5, a.z + C(g) * R, g, 1 + st.open * .06, 1, 1 + S(time * 1.1 + i) * .04, .5 - far * (.25 + st.open * .85) - .06 * S(time * 1.3 + i * 1.7)); } done(X.big, b);
        const p = state.player; X.eyes.forEach((o, i) => { const g = PI + (i - 2) * .58, q = a.radius + 6.4 + (i & 1) * 1.6, up2 = S(time * .5 + i * 1.9) * .5 + .5; o.visible = true; o.position.set(a.x + S(g) * q, -1.6 + up2 * 2.2 + (warn ? .8 : 0), a.z + C(g) * q); o.rotation.set(.12, Math.atan2(p.x - o.position.x, p.z - o.position.z), S(time * 1.3 + i * 2) * .22); o.scale.setScalar(.92 + (i % 3) * .14); });
      }
      if (id === 'skip') { st.k = damp(st.k, on ? 1 : warn ? .3 * t : 0, on ? 30 : 9, dt); setSheet(X.s, a, 1, 0, 1, Math.max(st.k, st.flash)); }
      for (; n < spots.length; n++) spots[n].visible = false;
    },
  };
}
void [ext, shape];
