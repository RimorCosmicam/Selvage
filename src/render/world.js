// The set: floating discs, ribbon bridges, decor, drifting motes, backdrop, lights and the great eye.
import { mirrorFloor } from './mirror.js';
import * as THREE from 'three';
import { U, BACKDROP_GLSL, patch, rng, clamp, lerp, damp, smooth } from './shared.js';
import { Part, material, makeMaterial, lathe, tor, cyl, cap, sph, taper, tube, ext, shape, box } from './build.js';
import { floor, ribbon } from './textures.js';
import { decorModel, disposeDecor } from './decor.js';
import { paletteOf } from './palettes.js';
import { createStage, skirt } from './theatre.js';
import { CLOSE, createClosing } from './closings.js';
import { DREAMS } from '../sim/defs.js';
import { makeDoorstep } from './doorstep.js';
import { makeDaybreak } from './daybreak.js';
import { makeSkyline } from './skyline.js';
import { makeEbb } from './ebb.js';
import { builtOf } from '../story.js';
import { SHINE as SHIFTSHINE } from './shiftfloors.js';
import { TIDESHINE } from './tideplaces.js';
const SHINE = { ...SHIFTSHINE, ...TIDESHINE };
import { GAP, createFence, createLand, createStaging } from './setting.js';

const TAU = Math.PI * 2, RIM = .75;
const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const _y = new THREE.Vector3(0, 1, 0);
const compose = (x, y, z, rx, ry, rz, s) => _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), typeof s === 'number' ? _s.setScalar(s) : _s.set(...s));

const MOTES = 240;
function makeMotes() {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1), r = rng('motes');
  g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  const a = new Float32Array(MOTES * 4); for (let i = 0; i < a.length; i++) a[i] = r();
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = MOTES;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uTime: U.uTime, uDark: U.uDark, uCentre: { value: new THREE.Vector3() }, uColor: { value: new THREE.Color() }, uMode: { value: 0 }, uWind: { value: new THREE.Vector3() } },
    vertexShader: /* glsl */`attribute vec4 seed; uniform float uTime,uMode; uniform vec3 uCentre,uWind; varying vec2 vUv; varying float vA; varying float vS;
      void main(){ vec3 B=vec3(46.,17.,42.); float sp=.5+seed.w; vec3 v=uMode==1.?vec3(.5,-.55,.25):uMode==2.?vec3(.25,-.8,.12):uMode==3.?vec3(.35,-.18,.1):uMode==4.?vec3(-1.6,-11.,.6):uMode==5.?vec3(.05,1.15,.03):vec3(.12,.13,.05);
        vec3 p=seed.xyz*B+v*sp*uTime*1.3+uWind; if(uMode!=4.){ p.x+=sin(uTime*.6*sp+seed.y*20.)*.9; p.z+=cos(uTime*.47*sp+seed.x*20.)*.7; }
        vec3 c=uCentre+vec3(0.,5.5,2.); p=mod(p-c+B*.5,B)-B*.5+c;
        float h=(p.y-uCentre.y+3.)/17.; vA=smoothstep(0.,.18,h)*(1.-smoothstep(.75,1.,h)); vUv=uv; vS=seed.z;
        float s=uMode==1.?.17+.16*seed.w:uMode==0.?.055+.05*seed.w:uMode==5.?.09+.20*seed.w*seed.w:.10+.11*seed.w; vec3 q=vec3(position.xy*s,0.);
        if(uMode==1.){ q.y*=.7; float a=uTime*sp*1.6+seed.x*30.,b=uTime*sp*1.1+seed.y*30.; q.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.yz; q.xz=mat2(cos(b),sin(b),-sin(b),cos(b))*q.xz; gl_Position=projectionMatrix*viewMatrix*vec4(p+q,1.); }
        else if(uMode==4.){ vec4 mv=viewMatrix*vec4(p,1.); vec3 d=normalize((viewMatrix*vec4(-1.6,-11.,.6,0.)).xyz); mv.xyz+=d*position.y*(.9+.7*seed.w); mv.xy+=normalize(vec2(-d.y,d.x))*position.x*.03; gl_Position=projectionMatrix*mv; }
        else { vec4 mv=viewMatrix*vec4(p,1.); mv.xy+=q.xy; gl_Position=projectionMatrix*mv; } }`,
    fragmentShader: /* glsl */`uniform vec3 uColor; uniform float uMode,uDark,uTime; varying vec2 vUv; varying float vA,vS;
      void main(){ float d=length(vUv-.5)*2.; if(uMode==5.){ float g=smoothstep(.34,.0,length(vUv-vec2(.34,.68))*2.6); float b=smoothstep(1.,.92,d)*(smoothstep(.55,.93,d)*.62+.10+g*.9); gl_FragColor=vec4(mix(uColor,vec3(1.),g)*1.1*mix(1.,.3,uDark),b*vA*.8); if(b<.01) discard;
#include <tonemapping_fragment>
#include <colorspace_fragment>
 return; } float a=uMode==4.?(1.-abs(vUv.x-.5)*2.)*smoothstep(0.,.5,vUv.y)*smoothstep(1.,.7,vUv.y)*.55:uMode==1.?.8:uMode==0.?(1.-smoothstep(.0,1.,d))*(.55+.45*sin(uTime*1.5+vS*40.)):(1.-smoothstep(.25,1.,d))*.62;
        gl_FragColor=vec4(uColor*(uMode==0.?1.6:uMode==4.?1.5:.95)*mix(1.,.3,uDark),a*vA);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 20;
  return mesh;
}
function makeBackdrop() {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const u = {}; for (const k of ['uRes', 'uTop', 'uMid', 'uBot', 'uGlow', 'uCam', 'uTime', 'uDark', 'uTrip', 'uSea']) u[k] = U[k];
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false,
    vertexShader: 'void main(){ gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader: `${BACKDROP_GLSL}\nvoid main(){ gl_FragColor=vec4(backdrop(gl_FragCoord.xy/uRes),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
  m.frustumCulled = false; m.renderOrder = -1000;
  return m;
}

/** The dreamer's eye: watches through the last chapter; the ending closes it, each doll in its own way. */
function makeEye() {
  const R = 13, root = new Part(), ball = root.part('ball'), iris = root.part('iris'), up = root.part('up'), lo = root.part('lo');
  ball.add(sph(R, 48, 32), { m: 'cloth', c: 0xe6d6d0, c2: 0xa88aa6 });
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .2; ball.add(tube(Array.from({ length: 6 }, (_, k) => { const t = .62 + k * .1, b = a + Math.sin(k * 1.7 + i) * .09; return [Math.sin(t) * Math.cos(b) * R * 1.004, Math.sin(t) * Math.sin(b) * R * 1.004, Math.cos(t) * R * 1.004]; }), .045, 10, 4), { m: 'thread', c: 0xb0707c }); }
  const cone = (th, r, o) => iris.add(sph(r, 40, 8, 0, TAU, 0, th), { ...o, r: [Math.PI / 2, 0, 0], ao: 0 });
  cone(.44, R * 1.012, { m: 'felt', c: 0x3f3358 }); cone(.405, R * 1.02, { m: 'felt', c: 0x9a7f9e }); cone(.27, R * 1.028, { m: 'felt', c: 0xc99a86 }); cone(.17, R * 1.036, { m: 'felt', c: 0x1c1224 });
  for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, at = (t) => [Math.sin(t) * Math.cos(a) * R * 1.03, Math.sin(t) * Math.sin(a) * R * 1.03, Math.cos(t) * R * 1.03]; iris.add(tube([at(.18), at(.28), at(.39 - (i & 1) * .05)], .07, 4, 5), { m: 'thread', c: i & 1 ? 0xf0cf9e : 0x6d5480, ao: 0 }); }
  iris.add(sph(.62, 16, 12), { m: 'gloss', c: 0xf3dcc4, p: [-2.2, 2.5, 13.05], s: [1, 1, .3], ao: 0 });
  up.add(sph(R * 1.06, 56, 18, 0, TAU, 0, Math.PI / 2), { c: 0xb27f92, c2: 0xcb9aa0, w: .12 });
  up.add(tor(R * 1.06, .42, 64, 8), { c: 0xd2a09c, r: [Math.PI / 2, 0, 0] });
  for (const [q, y] of [[.93, .42], [.8, .64]]) up.add(tor(R * 1.07 * q, .2, 64, 6), { c: 0x9a6a84, p: [0, R * 1.07 * y * .9, 0], r: [Math.PI / 2, 0, 0] });
  lo.add(sph(R * 1.05, 56, 18, 0, TAU, Math.PI / 2, Math.PI / 2), { c: 0xb27f92, c2: 0x5a3860, w: .12 });
  lo.add(tor(R * 1.05, .4, 64, 8), { c: 0xc4929a, r: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 25; i++) { const a = lerp(-1.25, 1.25, i / 24), s = Math.sin(a), c = Math.cos(a), l = 3.6 + Math.cos(a) * 1.6; up.add(taper([[s * 13.9, 0, c * 13.9], [s * (14 + l * .5), -l * .32, c * (14 + l * .5)], [s * (14 + l), -l * .22, c * (14 + l)]], (t) => .2 * (1 - t) + .02, 10, 6), { m: 'cloth', c: 0x2e1a34 }); }
  root.bake();
  const parts = {}, g = root.spawn((k) => material(k), parts, false);
  // the closing stitches, one cross per pair
  const st = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.26, 2.6, 4, 8), makeMaterial('thread'), 30); st.count = 0; st.frustumCulled = false;
  st.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(st.geometry.attributes.position.count * 3).fill(1), 3));
  st.material.color.set(0xffa62b); st.material.emissive.set(0xff8a1e); st.material.emissiveIntensity = .28; g.add(st);
  const np = new Part(); np.add(taper([[0, -2.6, 0], [0, 0, 0], [0, 2.8, 0]], (t) => .24 * (1 - t) + .02, 10, 8), { m: 'steel', c: 0xf0ece6 }); np.add(tor(.3, .1, 16, 6), { m: 'steel', c: 0xf0ece6, p: [0, -2.9, 0], s: [.7, 1.4, 1] }); np.bake();
  const needle = np.spawn((k) => material(k)); g.add(needle); needle.visible = false;
  g.rotation.x = -.5;
  let blink = 0, open = .8, t = -1;
  const close = CLOSE; let way = null, kitId = 'sew';
  return {
    group: g, get progress() { return t; },
    /** Get the closing ready while nobody is looking. */
    prepare(kit = 'sew') { if (kit === kitId) return; kitId = kit; way?.dispose(); way = createClosing(kit); if (way) g.add(way.group); },
    reset() { t = -1; way?.tick(-1, 0, 0); parts.iris.visible = true; st.count = 0; needle.visible = false; open = .8; },
    begin() { if (t < 0) t = 0; },
    update(dt, time, target) {
      if (t >= 0) t += dt;
      blink = Math.sin(time * .31) > .985 ? 1 : damp(blink, 0, 5, dt);
      const want = t < 0 ? .72 + .1 * Math.sin(time * .4) - blink * .6 : 1 - (way ? way.lid(t) : smooth(.7, 3, t));
      open = damp(open, want, t < 0 ? 4 : way ? 16 : 8, dt);
      parts.up.rotation.x = lerp(close, -.52, open); parts.lo.rotation.x = lerp(close, .62, open);
      _p.copy(target).sub(g.position).applyAxisAngle(_s.set(1, 0, 0), .5).normalize();
      const k = t < 0 ? 1 : 0;
      parts.iris.visible = open > .22;
      parts.iris.rotation.y = damp(parts.iris.rotation.y, clamp(Math.atan2(_p.x, _p.z), -.4, .4) * k, 1.6, dt);
      parts.iris.rotation.x = damp(parts.iris.rotation.x, clamp(-Math.asin(_p.y), -.3, .25) * k, 1.6, dt);
      if (t >= 0) {
        g.position.y = lerp(-9, 1, smooth(0, 3, t));
        if (way) { way.tick(t, time, parts.up.rotation.x); return; }
        const n = clamp((t - 2.7) / 3.1, 0, 1), N = 14, done = n * N; let c = 0;
        for (let i = 0; i < N; i++) { const pop = clamp(done - i, 0, 1); if (pop <= 0) break; const a = lerp(-1.05, 1.05, (i + .5) / N), y = -Math.sin(close) * 14.4 * Math.cos(a), z = Math.cos(a) * 14.55 * Math.cos(close) + .3; for (const s of [1, -1]) { const w = clamp(pop * 2 - (s < 0 ? 1 : 0), 0, 1); if (w > 0) st.setMatrixAt(c++, _m.compose(_p.set(Math.sin(a) * 14.6, y, z), _q.setFromEuler(_e.set(0, a, s * .62, 'YXZ')), _s.set(1, w * (1 + .35 * Math.sin(w * Math.PI)), 1))); } }
        st.count = c; st.instanceMatrix.needsUpdate = true;
        needle.visible = n > 0 && t < 7.2;
        const a = lerp(-1.05, 1.05, n), over = Math.sin(done * Math.PI), out = smooth(5.8, 7.2, t);
        needle.position.set(Math.sin(a) * 15.6 + out * 14, -Math.sin(close) * 14 * Math.cos(a) + over * 2 + out * 12, Math.cos(a) * 15.4 + 1 + Math.abs(over) * .8 + out * 5); needle.rotation.set(0, a, -.9 - over * .9, 'YXZ');
      }
    },
  };
}

/** A hand's depth of water over the drowned keys: light through ripples, and a bright lip at the rim. */
let water = null;
const waterMat = () => (water ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { uTime: U.uTime, uCam: U.uCam, uDoll: U.uDoll },
  vertexShader: 'varying vec2 v; varying vec3 w; void main(){ v=position.xy; vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
  fragmentShader: `varying vec2 v; varying vec3 w; uniform float uTime; uniform vec3 uCam,uDoll;
    float web(vec2 p){ float t=uTime*.32; p+=vec2(sin(p.y*.9+t*1.7),cos(p.x*.8-t*1.3))*.55; float a=1.-abs(sin(p.x*1.15+sin(p.y*.85+t)*1.3)),b=1.-abs(sin(p.y*1.25+sin(p.x*.95-t*1.1)*1.3)),d=1.-abs(sin((p.x-p.y)*.8+sin((p.x+p.y)*.7+t)*1.2)); return pow(max(a,max(b,d)),9.)*.45+pow(a*b+b*d*.6,3.)*.6; }
    void main(){ float r=length(v); float c=clamp(web(w.xz*.8),0.,1.); float d=distance(w.xz,uDoll.xz); float rp=smoothstep(.10,.0,abs(fract(d*.55-uTime*.7)-.5))*smoothstep(3.4,.6,d)*.35; vec3 e=normalize(uCam-w); float gl=pow(sin(w.x*.4+w.z*.8+e.x*6.+uTime*.25)*.5+.5,18.)*.16;
      float a=.17+c*.24+rp+gl+smoothstep(.93,1.,r)*.3; vec3 col=mix(vec3(.10,.42,.46),vec3(.80,1.,.92),clamp(c*1.2+rp*2.+gl*3.+smoothstep(.93,1.,r),0.,1.)); gl_FragColor=vec4(col,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));

export function createWorld(scene) {
  const hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 3); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 3.2;
  const sc = sun.shadow.camera; sc.left = sc.bottom = -25; sc.right = sc.top = 25; sc.near = 5; sc.far = 90;
  scene.add(sun, sun.target);
  const SUN = new THREE.Vector3(-13, 24, 6).normalize();
  scene.add(makeBackdrop());
  const motes = makeMotes(); scene.add(motes);
  const great = makeEye(); great.group.visible = false; scene.add(great.group); let door = null, day = null, city, town = null, eye = great; // the door of the other story is only built once somebody is near it

  // Fence: posts and ropes of the place's own kind rise round the arena while a fight holds the doll there.
  const POSTS = 48, fence = new THREE.Group(); let fenceKit = null, fenceFor = '', land = null, staging = null;
  fence.visible = false; scene.add(fence);
  let fenceUp = 0, fenceR = 0;

  // The city at large, along the night shift: a few more blocks dark at every step, until Lights Out, where the rest goes at once.
  const LIT = [1, .82, .64, .46, .34]; const cityLit = (s) => (s.chapter === 4 && (s.arena > 0 || s.fighting) ? 0 : LIT[s.chapter] ?? 0);
  let set = null, keepsake = null, stageSet = null, later = [], bridges = [], trash = [], floors = [], pal = paletteOf('quilt'), layoutId = null, built = '', hi = true, side = null;
  const own = (x) => { trash.push(x); return x; };

  function clear() {
    if (set) { set.traverse((o) => { if (o.isInstancedMesh) o.dispose(); }); scene.remove(set); }
    for (const x of trash) x.dispose();
    if (land) { scene.remove(land.group); land.dispose(); land = null; }
    if (staging) { scene.remove(staging.group); staging.dispose(); staging = null; }
    trash = []; bridges = []; floors = []; later = []; set = null; keepsake = null; stageSet = null; side = null;
  }
  function addPart(part, x, y, z, ry = 0, mat = (k) => material(k)) {
    part.bake(); const g = part.spawn(mat); g.position.set(x, y, z); g.rotation.y = ry; set.add(g);
    (function each(p) { p.meshes.forEach((m) => own(m.geo)); p.children.forEach(each); })(part);
    return g;
  }
  function arena(a, i, r, topMat, darkMat, lanes = []) {
    const stage = built === 'theatre' && !a.side;
    const R = a.radius + RIM, odd = !!a.side;
    const top = new THREE.Mesh(own(new THREE.CircleGeometry(R - .05, 96)), odd ? darkMat : topMat);
    top.rotation.set(-Math.PI / 2, 0, /theatre|piano|^yard|market|kaleido|beyond|bowling|diner/.test(built) ? 0 : /letter|eyelid|street|corn|small/.test(built) ? (r() - .5) * .22 : i === 0 ? 0 : Math.floor(r() * 4) * Math.PI / 2 + (r() - .5) * .3); top.position.set(a.x, 0, a.z); top.receiveShadow = true; set.add(top); floors[i] = { x: a.x, z: a.z, radius: R - .05, r: R - .05, top, inverse: null, get map() { return top.material.map; }, get color() { return top.material.color; } };
    if (built === 'piano') { const w = new THREE.Mesh(own(new THREE.CircleGeometry(1, 72)), waterMat()); w.scale.setScalar(R - .3); w.rotation.x = -Math.PI / 2; w.position.set(a.x, .026, a.z); w.renderOrder = 1; set.add(w); }
    // where a ribbon crosses the edge the hem lies flat beneath it, and a knob finishes it off on either side
    const lane = (t, pad = 0) => lanes.some((l) => Math.abs(Math.atan2(Math.sin(t - l.t), Math.cos(t - l.t))) < l.w + pad / R);
    const hem = (q, tube, seg, sides, y, k) => { const g = tor(q, tube, seg, sides), P = g.attributes.position; for (let v = 0; v < P.count; v++) { const f = lane(Math.atan2(P.getY(v), P.getX(v))) ? .06 : k; P.setZ(v, P.getZ(v) * f - (f === k ? y : -.006)); } g.computeVertexNormals(); return g; };
    const p = new Part(), bands = odd ? [0x3a3040, 0x57485a, 0x2c2432, 0x4a3a4c] : pal.side, m = odd ? 'cloth' : pal.sideKind, H = 2.6 / bands.length;
    if (stage) skirt(p, R); else bands.forEach((c, k) => { const y = -k * H - .06, o = (k & 1 ? -.13 : 0) - k * .03; p.add(lathe([[R - 1, y - H], [R + o - .1, y - H], [R + o + .03, y - H * .82], [R + o + .05, y - H * .5], [R + o + .03, y - H * .18], [R + o - .1, y], [R - 1, y]], 96), { m, c }); });
    p.add(lathe([[0, -7.5], [R * .22, -6.6], [R * .55, -4.6], [R * .86, -3], [R - .3, -2.6]], 60), { m, c: bands[2], c2: pal.bot, w: .5 });
    p.add(hem(R - .1, .15, 300, 8, .02, .8), { m: odd ? 'thread' : 'felt', c: odd ? 0x2a2030 : pal.trim, r: [Math.PI / 2, 0, 0] });
    for (const l of lanes) for (const e of [1, -1]) { const t = l.t + e * l.w, x = Math.cos(t) * (R - .1), z = Math.sin(t) * (R - .1); p.add(lathe([[0, 0], [.27, 0], [.29, .1], [.2, .2], [.15, .27], [.22, .36], [.25, .47], [.2, .6], [.09, .68], [0, .69]].reverse(), 18), { m: odd ? 'thread' : 'felt', c: odd ? 0x4a3a4c : pal.trim, p: [x, 0, z] }); p.add(tor(.165, .035, 18, 6), { m: 'thread', c: odd ? 0x8c7a88 : pal.stitch, p: [x, .27, z], r: [Math.PI / 2, 0, 0], ao: 0 }); }
    // blanket stitch over the hem
    const n = Math.round(R * 6.5), cs = odd ? 0x8c7a88 : pal.stitch;
    for (let k = 0; k < n; k++) { const t = k / n * TAU + (odd ? r() * .03 : 0), c = Math.cos(t), s = Math.sin(t); if (lane(t, .22)) continue; p.add(new THREE.CapsuleGeometry(.036, .5, 2, 5), { m: 'thread', c: cs, p: [c * (R - .36), .045, s * (R - .36)], q: new THREE.Quaternion().setFromUnitVectors(_y, _s.set(Math.cos(t + (odd ? (r() - .5) * 1.1 : 0)), 0, Math.sin(t))), ao: 0 }); p.add(new THREE.CapsuleGeometry(.036, .34, 2, 5), { m: 'thread', c: cs, p: [c * (R + .07), -.16, s * (R + .07)], ao: 0 }); }
    p.add(hem(R - .64, .034, 300, 5, .03, 1), { m: 'thread', c: cs, r: [Math.PI / 2, 0, 0], ao: 0 });
    // loose threads below, long threads above
    for (let k = 0; k < (stage ? 5 : 16); k++) { const t = r() * TAU, q = R * (.75 + r() * .24), l = 2 + r() * 6, x = Math.cos(t) * q, z = Math.sin(t) * q; p.add(tube([[x, -2.4, z], [x + r() - .5, -2.6 - l * .5, z + r() - .5], [x + (r() - .5) * 1.6, -2.6 - l, z]], .04, 8, 4), { m: 'thread', c: cs }); if (r() < .4) p.button(.26, { p: [x, -2.7 - l, z], r: [1.3, r() * 3, 0], c: pal.trim }); }
    const up = new Part();
    for (const t of [-2.75, -2.05, -1.15, -.4]) { if (lane(t, .5)) continue; const x = Math.cos(t) * (R - .1), z = Math.sin(t) * (R - .1); up.add(cyl(.03, .03, 44, 4, true), { m: 'thread', c: cs, p: [x, 22, z], ao: 0 }); p.add(tor(.2, .06, 14, 6), { m: 'brass', c: 0xd8b070, p: [x, .22, z], r: [0, -t, 0] }); }
    if (odd) { // bent pins, black thread and a pair of great shears: come here only if you mean to
      for (let k = 0; k < 18; k++) { const t = k / 18 * TAU + r() * .2, h = 1.3 + r() * 1.5; if (Math.sin(t) > .25 || lane(t, .4)) continue; const x = Math.cos(t) * (R - .1), z = Math.sin(t) * (R - .1); p.add(taper([[x, 0, z], [x * 1.02, h * .6, z * 1.02], [x * (1.06 + r() * .06), h, z * (1.06 + r() * .06)]], () => .05, 8, 6), { m: 'steel', c: 0x8c8690 }); p.add(sph(.2, 12, 10), { m: 'gloss', c: 0x1c1420, p: [x * 1.08, h + .1, z * 1.08] }); }
      const g = p.part('shears', [0, -1, -R - 1.8], [-.32, 0, 0]);
      for (const s of [1, -1]) { g.add(ext(shape([[-.5, 0], [.42, 0], [.3, 4], [-.02, 7.6], [-.36, 4]]), .2, .06), { m: 'steel', c: 0x9c96a4, p: [s * .4, .6, s * .16], r: [0, 0, s * -.36] }); g.add(tor(1, .24, 24, 8), { m: 'gloss', c: 0x2c2030, p: [s * -1.3, -1.6, s * .16], r: [0, 0, 0], s: [.8, 1.1, 1] }); } g.add(cyl(.34, .34, .7, 18), { m: 'brass', c: 0xb08a50, p: [0, 1.4, 0], r: [Math.PI / 2, 0, 0] });
    } else if (!stage) {
      if (/quilt|garden|^yard|allotment|roots|layby|corn|storm|river|ember|mushroom|breath/.test(built)) for (let k = 0; k < 26; k++) { // grass that has found the hem
        const t = r() * TAU, q = R - .3 + r() * .25, x = Math.cos(t) * q, z = Math.sin(t) * q; if (lane(t, .5)) continue; for (let b = 0; b < 5; b++) { const u = r() * TAU, l = .22 + r() * .34; p.add(taper([[x + Math.cos(u) * .05, 0, z + Math.sin(u) * .05], [x + Math.cos(u) * .1, l * .6, z + Math.sin(u) * .1], [x + Math.cos(u) * .24, l, z + Math.sin(u) * .24]], (v) => .045 * (1 - v) + .006, 4, 4), { c: b & 1 ? pal.side[0] : pal.trim, c2: pal.side[2] }); }
      }
      if (/felt|cloth/.test(pal.sideKind)) for (let k = 0, m = Math.round(R * 2.2); k < m; k++) { const t = (k + .5) / m * TAU; if (lane(t, .3)) continue; const x = Math.cos(t) * (R + .1), z = Math.sin(t) * (R + .1); p.add(sph(.1, 8, 6), { m: 'thread', c: cs, p: [x, -.36, z] }); p.add(lathe([[0, 0], [.07, -.03], [.075, -.12], [.13, -.5], [0, -.48]], 8), { m: 'thread', c: k & 1 ? pal.trim : pal.side[1 % pal.side.length], p: [x, -.42, z] }); }
    }
    addPart(p, a.x, 0, a.z);
    addPart(up, a.x, 0, a.z, 0, () => material('thread', { near: true }));
  }
  function makeBridge(b, mat, dark) {
    const L = Math.hypot(b.x2 - b.x1, b.z2 - b.z1) + 1.5, rows = 64, cols = 6, W = b.width || 4;
    const g = own(new THREE.BufferGeometry()), n = (rows + 1) * (cols + 1), pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3).fill(1), ix = [];
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const k = i * (cols + 1) + j; uv[k * 2] = j / cols; uv[k * 2 + 1] = i / rows * L / 4; if (i && j) ix.push(k, k - 1, k - cols - 2, k, k - cols - 2, k - cols - 1); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setIndex(ix);
    const me = new THREE.Mesh(g, dark || mat); me.castShadow = me.receiveShadow = true; me.frustumCulled = false; me.position.set(b.x1, 0, b.z1); me.rotation.y = Math.atan2(b.x2 - b.x1, b.z2 - b.z1); set.add(me);
    const o = { mesh: me, L, W, rows, cols, open: -1, shown: b.open || 0 };
    shapeBridge(o, o.shown); bridges.push(o);
  }
  function shapeBridge(o, open) {
    if (Math.abs(open - o.open) < 1e-4) return; o.open = open;
    const p = o.mesh.geometry.attributes.position, flat = open * o.L, rem = o.L - flat, R0 = Math.sqrt(rem * .07 / Math.PI + .02);
    for (let i = 0; i <= o.rows; i++) {
      const s = i / o.rows * o.L; let z, y, w = 1;
      if (s <= flat || rem < .05) { z = s; const sag = Math.sin(clamp((s - 1.9) / (o.L - 3.8), 0, 1) * Math.PI); y = .07 - .10 * sag + .02 * Math.sin(s * 2.4) * sag; } // level until it has cleared the hem and any water inside it
      else { const u = (s - flat) / rem, r = Math.max(.08, R0 * Math.sqrt(1 - u * .97)), a = (s - flat) / (R0 * .72); z = flat + Math.sin(a) * r; y = .07 + R0 - Math.cos(a) * r; w = 1 - .02 * u; }
      for (let j = 0; j <= o.cols; j++) p.setXYZ(i * (o.cols + 1) + j, (j / o.cols - .5) * o.W * w, y, z - .75);
    }
    p.needsUpdate = true; o.mesh.geometry.computeVertexNormals();
  }

  function build(state, menu = false) {
    clear(); const L = state.layout, r = rng(`${state.seed}-${state.layoutId}`), dream = built = state.dream; pal = paletteOf(dream); layoutId = state.layoutId;
    disposeDecor(dream);
    set = new THREE.Group(); scene.add(set);
    U.uTop.value.set(pal.top); U.uMid.value.set(pal.mid); U.uBot.value.set(pal.bot); U.uGlow.value.set(pal.glow); U.uSea.value = pal.sea ?? 0;
    const stage = dream === 'theatre', f = own(floor(dream, hi)), topMat = own(patch(new THREE.MeshStandardMaterial({ map: f.map, normalMap: f.normalMap, roughness: stage ? .7 : dream === 'mirrors' ? .16 : SHINE[dream]?.[0] ?? .93 }), { fuzz: stage ? .05 : dream === 'mirrors' || SHINE[dream] ? 0 : .15 })); topMat.normalScale.setScalar(dream === 'mirrors' ? .3 : SHINE[dream]?.[1] ?? .85); if (dream === 'mirrors') mirrorFloor(topMat);
    const darkMat = own(topMat.clone()); patch(darkMat, { fuzz: .15 }); darkMat.color.setRGB(.42, .36, .46); if (dream === 'mirrors') mirrorFloor(darkMat, .8);
    // each arena of the theatre is another scene: same boards, other paint. Painted over the next frames.
    const sideMat = stage && L.arenas.some((a) => a.side) ? own(darkMat.clone()) : darkMat; if (sideMat !== darkMat) patch(sideMat, { fuzz: .05 });
    const tops = L.arenas.map((a, i) => { if (stage && a.side) later.push(() => { sideMat.map = own(floor(dream, hi, 3)).map; }); if (!stage || !i || a.side) return topMat; const m = own(topMat.clone()); patch(m, { fuzz: .05 }); later.push(() => { const q = own(floor(dream, hi, Math.min(i, 3))); m.map = q.map; }); return m; });
    // the menu only ever looks at the first arena; the rest of the set can wait a few frames
    const place = (a, i) => arena(a, i, rng(`${state.seed}-${state.layoutId}-${i}`), tops[i], sideMat, L.bridges.filter((b) => b.from === i || b.to === i).map((b) => { const near = b.from === i; return { t: Math.atan2((near ? b.z1 : b.z2) - a.z, (near ? b.x1 : b.x2) - a.x), w: ((b.width || 4) / 2 + .2) / (a.radius + RIM) }; })); L.arenas.forEach((a, i) => { if (menu && i) later.push(() => place(a, i)); else place(a, i); });
    if (stage) { const T = stageSet = createStage(set, L, r); for (let i = 0; i < L.arenas.length; i++) { for (const id of T.ids(i)) if (i) later.push(() => T.prepare(id)); if (i) later.push(() => T.raise(i)); else T.raise(0); } }
    side = L.arenas.find((a) => a.side) || null;
    const rm = (c, tint) => { const m = own(makeMaterial('cloth')); m.map = own(ribbon(...c)); m.side = THREE.DoubleSide; m.normalScale.setScalar(.3); if (tint) m.color.set(tint); return m; };
    const mat = rm(pal.ribbon), dark = L.bridges.some((b) => b.side) ? rm([0x3a2c40, 0x211826, 0x9a8696]) : null;
    L.bridges.forEach((b) => makeBridge(b, mat, b.side ? dark : null));
    if (fenceFor !== dream) { if (fenceKit) { fence.remove(fenceKit.group); fenceKit.dispose(); } fenceKit = createFence(dream, pal, POSTS); fence.add(fenceKit.group); fenceFor = dream; }
    const lay = () => { land = createLand(dream, pal, L, `${state.seed}-${state.layoutId}`); if (land) { scene.add(land.group); if (state.story === 'shift') land.lit = cityLit(state); } }; if (menu) later.push(lay); else lay();
    { // every place is a stage: lights along the front
      const lane = (i, t) => { const a = L.arenas[i]; return stage || L.bridges.some((b) => { if (b.from !== i && b.to !== i) return false; const o = b.from === i, u = Math.atan2((o ? b.z1 : b.z2) - a.z, (o ? b.x1 : b.x2) - a.x); return Math.abs(Math.atan2(Math.sin(t - u), Math.cos(t - u))) < ((b.width || 4) / 2 + .7) / (a.radius + RIM); }); }; // the theatre has footlights of its own
      staging = createStaging(dream, L, pal, lane); scene.add(staging.group);
    }
    // decor, instanced per kind
    const by = {}; for (const d of L.decor || []) (by[((d.kind | 0) % 6 + 6) % 6] ||= []).push(d);
    if (by[4]) { const keep = []; for (const d of by[4]) if (keep.length < 4 && keep.every((q) => Math.hypot(q.x - d.x, q.z - d.z) > 26)) keep.push(d); by[4] = keep; }
    if (dream === 'street') { const h = L.arenas[Math.min(3, L.arenas.length - 1)], hx = h.x, hz = h.z - h.radius; for (const k in by) by[k] = by[k].filter((d) => Math.hypot(d.x - hx, d.z - hz) > (+k === 4 ? 40 : 25)); } // nothing grows through the house
    if (stage) { by[4] = []; L.arenas.forEach((a, i) => { if (a.side) return; for (const s of [1, -1]) { const x = a.x + s * (a.radius + 13), z = a.z + 3; if (by[4].length < 4 && L.arenas.every((q) => Math.hypot(x - q.x, z - q.z) > q.radius + 9) && L.bridges.every((b) => { for (let t = 0; t <= 1; t += .1) if (Math.hypot(lerp(b.x1, b.x2, t) - x, lerp(b.z1, b.z2, t) - z) < 11) return false; return true; })) by[4].push({ x, z, scale: 1, rot: -s * 1.2 }); } }); }
    // vast things are ours to place too: one either side of the path, sunk in the mist
    if (!stage && !(by[4]?.length >= 2)) for (const [i, s] of [[0, 1], [2, -1]]) { const a = L.arenas[i]; if (a) (by[4] ||= []).push({ x: a.x + s * (a.radius + 14), z: a.z - 9, scale: 1, rot: -s * .5 }); }
    const scatter = (k) => {
      const M = decorModel(dream, +k), list = by[k];
      for (const { kind, geo } of M.meshes) {
        const im = new THREE.InstancedMesh(geo, material(kind, M.hangs ? { bob: .009 } : undefined), list.length);
        list.forEach((d, i) => {
          const h = Math.sin(d.x * 12.9 + d.z * 78.2) * .5 + .5, s0 = d.scale || 1, s = M.vast ? clamp(s0, .85, 1.25) : clamp(s0, .6, 1.5);
          let away = 0, dx = 0, dz = 0; if (M.vast) for (const a of L.arenas) { const q = Math.hypot(d.x - a.x, d.z - a.z), need = a.radius + 9 * s; if (q < need) { away = need - q; dx = (d.x - a.x) / (q || 1); dz = (d.z - a.z) / (q || 1); } }
          const y = M.y - (M.vast ? 4 + h * 3 : M.hangs ? -h * 1.6 : .6 + h * 3.2);
          im.setMatrixAt(i, compose(d.x + dx * away, y, d.z + dz * away, 0, M.vast || M.hangs || +k === 3 ? Math.sin(d.rot || 0) * .55 : d.rot || 0, 0, s));
        });
        im.castShadow = im.receiveShadow = kind !== 'glow' && !M.hangs; im.receiveShadow = kind !== 'glow'; im.computeBoundingSphere(); if (M.hangs) im.frustumCulled = false; set.add(im);
      }
    };
    for (const k in by) if (menu) later.push(() => scatter(k)); else scatter(k);
    sun.color.set(pal.key); hemi.color.set(pal.sky); hemi.groundColor.set(pal.ground); scene.environmentIntensity = pal.env;
    const mm = motes.material.uniforms; mm.uMode.value = { dust: 0, paper: 1, snow: 2, fluff: 3, rain: 4, bubble: 5 }[pal.mote[0]]; mm.uColor.value.set(pal.mote[1]);
    eye.group.visible = false; if (dream === 'street' && !door) { door = makeDoorstep(); scene.add(door.group); } if (dream === 'matrix' && !day) day = makeDaybreak(), scene.add(day.group); const over = !menu && state.story === 'shift' && state.chapter === builtOf('shift') - 1; if (over && !city) { city = makeSkyline(); scene.add(city.group); } const dry = !menu && state.story === 'tide' && !!DREAMS[dream]?.last; if (dry && !town) { town = makeEbb(); scene.add(town.group); } eye = over ? city : dry ? town : dream === 'street' ? door : dream === 'matrix' ? day : great; const end = over || dry || !!DREAMS[dream]?.last; if (end) eye.prepare(state.kitId); for (const o of [great, door, day, city, town]) o?.reset(); for (const o of [great, door, day, city, town]) if (o) o.group.visible = false; eye.group.visible = end;
    const last = L.arenas[Math.min(3, L.arenas.length - 1)]; eye.group.position.set(last.x, -9, last.z - last.radius - 20); if (eye === town) town.group.position.set(last.x, -2.5, last.z - last.radius - 13); if (eye === city) city.group.position.set(last.x, -2.5, last.z - last.radius - 13); if (eye === door) door.group.position.set(last.x, -.05, last.z - last.radius);
    fenceUp = 0; fence.visible = false;
  }

  return {
    sun, get eye() { return eye; }, motes, get pal() { return pal; }, get layoutId() { return layoutId; }, get side() { return side; }, get set() { return set; },
    build, clear, /** The round of cloth underfoot, for whoever wants to fold it. */ floor(i) { const f = floors[i]; if (f && !f.inverse) { f.top.updateMatrixWorld(true); f.inverse = f.top.matrixWorld.clone().invert(); } return f || null; }, get stage() { return stageSet; },
    /** Do up to n pieces of the work a build put off. Returns how many are left. */
    work(n = 1) { while (n-- > 0 && later.length) later.shift()(); return later.length; }, setQuality(q) { hi = q; sun.castShadow = q; },
    update(state, focus, dt, time, won, menu) {
      const L = state.layout; stageSet?.update(state, dt, time, menu);
      L.bridges.forEach((b, i) => { const o = bridges[i]; if (!o) return; o.shown = b.open >= 1 ? damp(o.shown, 1.0005, 5, dt) : damp(o.shown, b.open || 0, 12, dt); shapeBridge(o, clamp(o.shown, 0, 1)); });
      const a = L.arenas[state.arena] || L.arenas[0], up = state.fighting && state.phase !== 'won' ? 1 : 0;
      fenceUp = damp(fenceUp, up, 4, dt); fence.visible = fenceUp > .02;
      if (fence.visible) {
        fence.position.set(a.x, 0, a.z);
        const R = a.radius + .25; fenceR = R;
        const n = Math.min(POSTS, Math.round(TAU * R / GAP)), long = 2 * R * Math.sin(Math.PI / n) / GAP, K = fenceKit.posts.length; let c = 0;
        const rise = (t) => smooth(0, 1, clamp(fenceUp * 1.6 - Math.abs(Math.sin(t * .5 + .8)) * .6, 0, 1));
        for (let i = 0; i < n; i++) {
          const t = i / n * TAU, k = rise(t); compose(Math.cos(t) * R, (k - 1) * 2, Math.sin(t) * R, 0, Math.PI / 2 - t, 0, 1); if (i / K < Math.ceil(POSTS / K)) for (const m of fenceKit.posts[i % K]) { m.setMatrixAt(i / K | 0, _m); m.count = (i / K | 0) + 1; }
          const u = t + Math.PI / n, q = R * Math.cos(Math.PI / n), h = Math.min(k, rise(t + TAU / n)); compose(Math.cos(u) * q, (h - 1) * 2, Math.sin(u) * q, 0, Math.PI / 2 - u, 0, [long, 1, 1]); for (const m of fenceKit.ropes) m.setMatrixAt(c, _m); c++;
        }
        for (const l of fenceKit.posts) for (const m of l) m.instanceMatrix.needsUpdate = true; for (const m of fenceKit.ropes) { m.count = c; m.instanceMatrix.needsUpdate = true; }
      }
      if (land && state.story === 'shift') { const q = cityLit(state); if (land.lit > q) land.lit = Math.max(q, land.lit - dt * (.06 + .5 * land.lit)); else if (land.lit < q) land.lit = Math.min(q, land.lit + dt * .5); }
      const dk = U.uDark.value, w = won, off = state.rule?.id === 'outage' ? smooth(0, .8, dk) : 0; // when the power goes, the lamps over the stage go with it
      sun.intensity = pal.keyI * (1 - w * .55) * (1 - off * .62); hemi.intensity = pal.hemi * (1 - w * .5) * (1 - off * .4); if (w > 0) { sun.color.set(pal.key).lerp(_warm, w * .8); }
      scene.environmentIntensity = pal.env * (1 - .6 * dk) * (1 - w * .5);
      if (eye.light > 0) { const q = eye.light; sun.intensity = lerp(sun.intensity, 3.1, q); hemi.intensity = lerp(hemi.intensity, 1.05, q); scene.environmentIntensity = lerp(scene.environmentIntensity, .72, q); sun.color.set(pal.key).lerp(_day, q); hemi.color.set(pal.sky).lerp(_air, q); hemi.groundColor.set(pal.ground).lerp(_sand, q); }
      // snap the shadow frustum to texels so soft edges don't crawl
      const tx = 50 / 2048 * 4, fx = Math.round(focus.x / tx) * tx, fz = Math.round(focus.z / tx) * tx;
      sun.target.position.set(fx, 0, fz); sun.position.copy(SUN).multiplyScalar(45).add(sun.target.position);
      motes.material.uniforms.uCentre.value.copy(focus);
      if (state.rule?.id === 'tide' && state.rule.active) { motes.material.uniforms.uWind.value.x += (state.rule.dx || 0) * dt * 9; motes.material.uniforms.uWind.value.z += (state.rule.dz || 0) * dt * 9; }
      if (state.rule?.id === 'ice' && state.rule.shaking) { const w = motes.material.uniforms.uWind.value; w.x += (state.rule.dx || 0) * dt * 11; w.z += (state.rule.dz || 0) * dt * 11; w.y += dt * 4; }
      if (state.phase === 'won' && state.ending === 'whole' && !keepsake && set) { // she remembers all of it: a stamped letter, ready for the morning
        const k = new Part(); k.add(box(1.5, .07, 1, .03), { m: 'paper', c: 0xf6ead0, p: [0, .06, 0] }); k.add(tube([[-.72, .11, -.48], [0, .12, .1], [.72, .11, -.48]], .018, 6, 4), { m: 'paper', c: 0xc8b48c }); k.add(box(.3, .02, .36, .005), { m: 'paper', c: 0xb0404a, p: [.52, .11, .22] }); k.add(ext(shape([[-.09, 0], [0, .12], [.09, 0], [0, -.1]]), .01, .005), { m: 'paper', c: 0xf6ead0, p: [.52, .13, .22], r: [-Math.PI / 2, 0, 0] }); k.stitch([[-.5, .11, .12], [.1, .11, .12]], 5, { len: .07, w: .014, c: 0x4a4e78 }); k.stitch([[-.5, .11, .28], [-.05, .11, .28]], 4, { len: .07, w: .014, c: 0x4a4e78 }); keepsake = addPart(k, state.player.x + 1.5, 0, state.player.z + .5, -.35); }
      if (eye.group.visible) eye.update(dt, time, focus, state);
    },
  };
}
const _warm = new THREE.Color(0xff9a4c), _day = new THREE.Color(0xfff0d0), _air = new THREE.Color(0xc4e8f8), _sand = new THREE.Color(0xc8a878);
