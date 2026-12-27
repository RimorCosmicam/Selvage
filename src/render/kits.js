// What the dolls that do not sew leave on the floor: folds, beams, a raised shield, a tipped floor.
// Reads `state.kit` (see "HERO KITS" in DESIGN.md) and tolerates any part of it being absent.
import * as THREE from 'three';
import { U, clamp, damp, lerp, smooth } from './shared.js';
import { Part, makeMaterial, material, sph, cyl, tor, lathe, taper, box } from './build.js';
import { toolPart } from './dolls.js';
import { Rope } from './thread.js';
import { createPetKits } from './petkits.js';

const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
const TONES = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();
const flat = () => new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2);
const VERT = 'varying vec2 v; void main(){ v=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const NONE = [];

/** A flat mark on the floor. v runs -1..1 on both axes; uS is the half size in metres. */
function mark(scene, frag, uniforms = {}, order = 3, additive = false) {
  const m = new THREE.Mesh(flat(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uA: { value: 0 }, uT: { value: 0 }, uS: { value: new THREE.Vector2(1, 1) }, uTime: U.uTime, ...uniforms }, vertexShader: VERT, fragmentShader: `varying vec2 v; uniform float uA,uT,uTime; uniform vec2 uS; ${frag}` }));
  m.renderOrder = order; m.visible = false; m.frustumCulled = false; scene.add(m); m.u = m.material.uniforms; return m;
}
const place = (m, x, z, ry, sx, sz, a, y = 0.05) => { m.visible = a > 0.01; if (!m.visible) return; m.position.set(x, y, z); m.rotation.y = ry; m.scale.set(sx, 1, sz); m.u.uS.value.set(sx, sz); m.u.uA.value = a; };

// ---------------------------------------------------------------- folding the floor
const ROWS = 14, LEAVES = 4;
/** Two faces of one leaf: the floor itself, and the pale underside nobody was meant to see. */
function createLeaf(scene) {
  const n = (ROWS + 1) * 2, geo = () => { const g = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['rest', 2], ['leaf', 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage)); return g; };
  const g = geo(), up = [];
  for (let i = 0; i < ROWS; i++) { const a = i * 2; up.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  g.setIndex(up);
  const clip = (m, extra = '') => { const was = m.onBeforeCompile; m.onBeforeCompile = (s) => { was(s); s.uniforms.uEdge = m.edge; s.vertexShader = `attribute vec2 rest, leaf; varying vec2 vRest, vLeaf;\n${s.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = rest; vLeaf = leaf;'); s.fragmentShader = `varying vec2 vRest, vLeaf; uniform vec4 uEdge;\n${s.fragmentShader}`.replace('#include <map_fragment>', `if (length(vRest) > 1.) discard;\n#include <map_fragment>\n${extra}`); }; const key = m.customProgramCacheKey(); m.customProgramCacheKey = () => `leaf${extra.length}${key}`; m.edge = { value: new THREE.Vector4(1, 1, 0, 0) }; return m; };
  const face = clip(makeMaterial('paper'), `{ vec2 e = (1. - abs(vLeaf)) * uEdge.xy; float hem = min(e.x, e.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.98, .88, .64), smoothstep(.15, .11, hem)); diffuseColor.rgb *= mix(.35, 1., smoothstep(.0, .035, abs(hem - .155))); }`); face.vertexColors = false; face.side = THREE.FrontSide; face.normalMap = null;
  // the underside: cream paper, ruled in faint pencil, with a darker cut edge
  const back = clip(makeMaterial('paper'), `{ vec2 far = (1. - abs(vLeaf)) * uEdge.xy; float rule = smoothstep(.07, .03, abs(fract((vLeaf.y + 1.) * uEdge.y * 1.1) - .5)); diffuseColor.rgb = mix(vec3(.90, .84, .70), vec3(.58, .66, .78), rule * .55); diffuseColor.rgb = mix(vec3(.38, .30, .34), diffuseColor.rgb, smoothstep(.05, .14, min(far.x, far.y))); }`);
  back.vertexColors = false; back.side = THREE.BackSide; back.emissive.set(0x3a342a);
  const A = new THREE.Mesh(g, face), B = new THREE.Mesh(g, back);
  for (const m of [A, B]) { m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; m.visible = false; scene.add(m); }
  B.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); A.castShadow = false;
  return { A, B, g, face, back, uid: 0, used: 0, left: 0, f: null };
}
const _local = new THREE.Vector3();
function shapeLeaf(L, f, floor, t, sink) {
  const { g } = L, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, rest = g.attributes.rest, leaf = g.attributes.leaf, dir = f.dir || 1, hw = f.w / 2;
  const tx = -f.nz, tz = f.nx, nx = f.nx * dir, nz = f.nz * dir, inverse = floor?.inverse, R = floor?.radius || 1;
  // paper bends: the free edge trails behind while it rises and catches up as it lands
  const th = t * PI, curl = sin(th) * 0.95 * (1 - t * 0.55); let u = 0, y = 0.075, b = 0; const step = f.d / ROWS;
  const wrap = dir > 0 ? 1 : -1; // keeps the winding, whichever half lifts
  for (let i = 0; i <= ROWS; i++) {
    const a = th - curl * (i / ROWS); if (i) { u += cos(a) * step; y = Math.max(0.05, y + sin(a) * step); b += step; }
    const hy = y - sink * 0.02;
    for (let j = 0; j < 2; j++) {
      const s = (j ? 1 : -1) * hw * wrap, k = i * 2 + j, x = f.x + tx * s + nx * u, z = f.z + tz * s + nz * u;
      p.setXYZ(k, x, hy, z); n.setXYZ(k, -sin(a) * nx, cos(a), -sin(a) * nz); leaf.setXY(k, s / hw, b / f.d * 2 - 1);
      const rx = f.x + tx * s + nx * b, rz = f.z + tz * s + nz * b;
      if (floor) rest.setXY(k, (rx - floor.x) / R, (rz - floor.z) / R); else rest.setXY(k, 0, 0);
      if (inverse) { _local.set(rx, 0, rz).applyMatrix4(inverse); uv.setXY(k, _local.x / floor.r / 2 + 0.5, _local.y / floor.r / 2 + 0.5); } else uv.setXY(k, s / hw / 2 + 0.5, b / f.d);
    }
  }
  leaf.needsUpdate = p.needsUpdate = n.needsUpdate = uv.needsUpdate = rest.needsUpdate = true;
}

function createFolds(scene) {
  const leaves = Array.from({ length: LEAVES }, () => createLeaf(scene));
  const CLIP = 'uniform vec3 uDisc; uniform vec4 uAxis; float inside(vec2 m){ vec2 w=uAxis.xy*m.x+uAxis.zw*m.y; return step(length(w-uDisc.xy),uDisc.z); }';
  const clipU = () => ({ uDisc: { value: new THREE.Vector3(0, 0, 99) }, uAxis: { value: new THREE.Vector4(1, 0, 0, 1) } });
  // what the leaf leaves behind: bare board in deep shade, brightest where the light gets in at the free edge
  const bare = leaves.map(() => mark(scene, `${CLIP} void main(){ vec2 m=v*uS; if(inside(m)<.5) discard; vec2 e=uS-abs(m); float d=min(e.x,e.y); float gr=smoothstep(.44,.5,abs(fract(m.x*.8+sin(m.y*.7)*.06)-.5)); vec3 c=mix(vec3(.075,.062,.12),vec3(.17,.14,.22),smoothstep(-1.,1.,v.y))*(1.-gr*.45); float hem=smoothstep(.16,.11,d)*smoothstep(.04,.08,d); c=mix(c,vec3(.93,.84,.64),hem*.75); gl_FragColor=vec4(c,uA);${TONES}}`, clipU(), 2));
  const shade = leaves.map(() => mark(scene, `${CLIP} void main(){ vec2 m=v*uS; if(inside(m)<.5) discard; vec2 e=uS-abs(m); float d=smoothstep(0.,mix(1.3,.25,uT),min(e.x,e.y)); gl_FragColor=vec4(.03,.025,.08,d*uA); }`, clipU(), 2));
  const crease = leaves.map(() => mark(scene, `void main(){ vec2 m=v*uS; float d=abs(m.y), k=smoothstep(uS.x,uS.x-.5,abs(m.x)); float core=smoothstep(.055,.03,d), band=smoothstep(.13,.10,d); vec3 c=mix(vec3(.10,.07,.13),vec3(1.,.88,.58),core); gl_FragColor=vec4(c,max(core,band*.75)*k*uA);${TONES}}`, {}, 4));
  // where the next fold would go. Lifted half: arrows that point the way it turns; landing half: an empty outline.
  const plan = mark(scene, `${CLIP} uniform float uHot,uDir; void main(){ vec2 m=v*uS; if(inside(m)<.5) discard; vec2 e=uS-abs(m); float d=min(e.x,e.y), run=e.x<e.y?m.y:m.x; float dash=smoothstep(.30,.24,abs(fract(run*1.1)-.5));
    float line=smoothstep(.105,.075,d)*smoothstep(.0,.02,d)*dash, band=smoothstep(.19,.15,d)*dash; float mid=abs(m.y), cr=smoothstep(.05,.03,mid), cb=smoothstep(.13,.10,mid);
    float lift=step(0.,m.y*uDir), y=m.y*uDir; float cx=abs(m.x); float ch=smoothstep(.10,.05,abs(y-uS.y*(.62-.10*fract(uTime*1.2))-cx*.7+.18))*step(cx,.62)*lift;
    float ink=max(band,cb), lit=max(max(line,cr),ch); vec3 c=mix(vec3(.10,.07,.14),vec3(1.,.90,.62),lit); float a=max(max(ink*.6,lit*.95),lift*(.10+.10*uHot)+.03); gl_FragColor=vec4(c,a*uA);${TONES}}`, { ...clipU(), uHot: { value: 0 }, uDir: { value: 1 } }, 4);
  let hot = 0, shown = 0; const kept = { x: 0, z: 0, nx: 0, nz: 1, w: 4, d: 3, dir: 1 };
  const axes = (m, f, floor, off) => { const u = m.u, cx = f.x + f.nx * off, cz = f.z + f.nz * off; if (floor) u.uDisc.value.set(floor.x - cx, floor.z - cz, floor.radius); else u.uDisc.value.z = 99; u.uAxis.value.set(f.nz, -f.nx, f.nx, f.nz); return [cx, cz]; };
  const hide = (i) => { leaves[i].A.visible = leaves[i].B.visible = bare[i].visible = shade[i].visible = crease[i].visible = false; };
  return {
    leaves,
    /** Every leaf gets the floor's own cloth before anything is compiled. */
    warm(floor) { if (floor?.map) for (const L of leaves) { L.face.map = floor.map; L.face.color.copy(floor.color); L.face.needsUpdate = true; } },
    clear() { leaves.forEach((L, i) => { L.uid = 0; L.left = 0; L.f = null; hide(i); }); plan.visible = false; shown = hot = 0; },
    update(k, state, floor, dt, on) {
      const folds = (on && k?.folds) || NONE;
      for (const L of leaves) L.used = 0;
      for (const f of folds) {
        let L = null; for (const q of leaves) if (q.uid === f.uid) L = q; if (!L) for (const q of leaves) if (!q.uid && !L) L = q;
        if (!L) continue; if (L.uid !== f.uid) { L.uid = f.uid; const m = floor?.map; if (m) L.face.color.copy(floor.color); if (L.face.map !== m && m) { const fresh = !L.face.map; L.face.map = m; if (fresh) L.face.needsUpdate = true; } }
        L.f = L.f || {}; Object.assign(L.f, { x: f.x, z: f.z, nx: f.nx, nz: f.nz, w: f.w, d: f.d, dir: f.dir || 1 }); L.t = clamp(f.t || 0, 0, 1); L.used = 1; L.left = 0.22;
      }
      leaves.forEach((L, i) => {
        if (!L.used && L.uid) { L.left -= dt; if (L.left <= 0) { L.uid = 0; hide(i); } }
        if (!L.uid) return;
        const f = L.f, t = L.t, gone = L.used ? 0 : 1 - clamp(L.left / 0.22, 0, 1), a = 1 - gone, ry = Math.atan2(f.nx, f.nz);
        const shut = gone > 0 ? 1 - gone * 0.0 : t; shapeLeaf(L, f, floor, shut, gone);
        L.back.edge.value.set(f.w / 2, f.d / 2, 0, 0); L.A.visible = L.B.visible = a > 0.02; const see = gone > 0; if (L.back.transparent !== see) { L.back.transparent = L.face.transparent = see; } L.back.opacity = L.face.opacity = a;
        let [x, z] = axes(bare[i], f, floor, f.dir * f.d / 2); place(bare[i], x, z, ry, f.w / 2, f.d / 2, smooth(0, 0.12, t) * a, 0.042);
        [x, z] = axes(shade[i], f, floor, -f.dir * f.d / 2); shade[i].u.uT.value = t; place(shade[i], x, z, ry, f.w / 2, f.d / 2, smooth(0.35, 0.95, t) * 0.5 * a, 0.044);
        place(crease[i], f.x, f.z, ry, f.w / 2 + 0.2, 0.2, Math.max(a, 0), t > 0.9 ? 0.1 : 0.062);
      });
      const q = on && state.phase === 'playing' && state.fighting !== false ? k?.plan : null; if (q) Object.assign(kept, q); hot = damp(hot, k?.charging ? 1 : 0, 16, dt); shown = damp(shown, q ? (k.cd > 0 ? 0.3 : 0.5 + hot * 0.5) : 0, 16, dt);
      const [x, z] = axes(plan, kept, floor, 0); plan.u.uHot.value = hot; plan.u.uDir.value = kept.dir || 1; place(plan, x, z, Math.atan2(kept.nx, kept.nz), kept.w / 2, kept.d, shown, 0.058);
    },
    /** Whatever rides a rising leaf tips over with it. */
    tip(object, pos) {
      if (!(pos.y > 0.25)) return;
      for (const L of leaves) if (L.used && L.t > 0.02 && L.t < 0.99) {
        const f = L.f, u = ((pos.x - f.x) * f.nx + (pos.z - f.z) * f.nz) * f.dir, side = Math.abs((pos.x - f.x) * f.nz - (pos.z - f.z) * f.nx); if (side > f.w / 2 + 0.6 || Math.hypot(u, pos.y) > f.d + 1.2) continue;
        if (Math.abs(Math.atan2(pos.y, u) - L.t * PI) > 0.5) continue;
        object.quaternion.premultiply(Q.setFromAxisAngle(P.set(-f.nz * f.dir, 0, f.nx * f.dir), L.t * PI)); return;
      }
    },
  };
}

// ---------------------------------------------------------------- the beam and the flash
const RAYS = 7;
function createBeam(scene) {
  // the same light twice: spilled on the boards, and hanging in the air. Orange rim, pale core, so that it reads on bright floors as well.
  const LIGHT = `uniform vec2 uW; uniform float uHot,uDim,uAir; void main(){ vec2 m=v*uS; float t=(v.y+1.)*.5, L=uS.y*2., y=t*L, w=mix(uW.x,uW.y,t); float d=abs(m.x)/w; if(d>1.) discard;
    float grain=.5+.5*sin(y*2.2-uTime*16.+sin(m.x*7.+uTime*5.)); float ends=smoothstep(0.,.25,y)*smoothstep(L,L-mix(1.6,.9,uAir),y); float body=smoothstep(1.,.55,d), core=smoothstep(mix(.70,.90,uHot),.12,d);
    vec3 c=mix(vec3(1.,.46,.08),vec3(1.,.78,.30),body*.7); c=mix(c,vec3(1.25,1.16,.88),core*(1.-uDim*.8)); float rim=smoothstep(.16,.0,abs(d-.88));
    float a=mix(body*.42+core*.08+rim*.40, body*.30+core*(.62+.25*uHot)-core*grain*.12, uAir); a*=ends*uA*mix(1.,.55,uDim); if(a<.01) discard; gl_FragColor=vec4(c,min(a,.95));${TONES}}`;
  const make = (air) => mark(scene, LIGHT, { uW: { value: new THREE.Vector2() }, uHot: { value: 0 }, uDim: { value: 0 }, uAir: { value: air } }, air ? 7 : 3);
  const rays = Array.from({ length: RAYS }, () => [make(0), make(1)]);
  for (const [, air] of rays) air.material.depthTest = false; // over whatever it burns
  const save = mark(scene, `void main(){ float r=length(v), px=uS.x; float a=atan(v.x,v.y); float d=(1.-r)*px; float dash=smoothstep(.30,.24,abs(fract(a*4.775+uTime*.4)-.5)); float line=smoothstep(.16,.10,d)*step(0.,d), back=smoothstep(.24,.18,d)*step(0.,d); vec3 c=mix(vec3(.10,.07,.14),mix(vec3(1.,.70,.28),vec3(1.2,1.12,.85),uT),line); float al=max(back*.55,line)*mix(dash,1.,step(.99,uT))+smoothstep(1.,.0,r)*.0+smoothstep(.4,1.,r)*step(r,1.)*.14*uT; if(al<.01) discard; gl_FragColor=vec4(c,al*uA);${TONES}}`, {}, 4);
  const bang = mark(scene, `void main(){ float r=length(v); if(r>1.) discard; float e=min(1.,uT*2.4), k=1.-uT; float wave=smoothstep(e-.30,e,r)*smoothstep(e+.02,e,r), fill=smoothstep(e,.0,r)*k; vec3 c=mix(vec3(1.,.62,.20),vec3(1.3,1.22,1.),max(fill,wave*.6)); gl_FragColor=vec4(c,(wave*.9+fill*.75)*k*uA);${TONES}}`, {}, 7);
  let shown = 0, life = 1, R = 5;
  return {
    clear() { for (const r of rays) for (const m of r) m.visible = false; save.visible = bang.visible = false; shown = 0; life = 1; U.uSet.value.w = 0; },
    event(e) { if (e.type === 'flash') { life = 0; R = e.radius; bang.position.set(e.x, 0.09, e.z); bang.strength = 0.45 + 0.55 * e.charge; } },
    update(k, dt, time, on, doll) {
      const list = (on && k?.on && k.rays) || NONE; let i = 0;
      for (const [low, air] of rays) {
        const q = list[i++]; if (!q) { low.visible = air.visible = false; continue; }
        const dx = q.x2 - q.x, dz = q.z2 - q.z, L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz), x = (q.x + q.x2) / 2, z = (q.z + q.z2) / 2, beat = 1 + sin(time * 31 + i) * 0.03, wide = Math.max(q.w, q.w2);
        for (const m of [low, air]) { const s = m === air ? 0.8 : 1; m.u.uW.value.set(q.w * s * beat, q.w2 * s * beat); m.u.uHot.value = k.hot || 0; m.u.uDim.value = damp(m.u.uDim.value, k.dim ? 1 : 0, 12, dt); place(m, x, z, ry, wide * s * 1.05, L / 2, i > 1 ? 0.8 : 1, m === air ? 0.85 : 0.06); }
      }
      const first = list[0]; if (first) U.uSet.value.set((first.x + first.x2) / 2, (first.z + first.z2) / 2, Math.hypot(first.x2 - first.x, first.z2 - first.z) * 0.62, 0.9); else U.uSet.value.w = 0;
      const shut = on && k?.shut != null; shown = damp(shown, shut ? 1 : 0, 18, dt); if (shut) { save.u.uT.value = k.shut; save.r = k.flashR; } place(save, doll.x, doll.z, 0, save.r || 3, save.r || 3, shown, 0.06);
      if (life < 1) { life = Math.min(1, life + dt / 0.42); bang.u.uT.value = life; place(bang, bang.position.x, bang.position.z, 0, R, R, life < 1 ? bang.strength : 0, 0.09); }
    },
  };
}

// ---------------------------------------------------------------- the path of a blade
const SLASHES = 8;
function createSlashes(scene) {
  const pool = Array.from({ length: SLASHES }, () => Object.assign(mark(scene, `uniform float uArc,uSide; uniform vec3 uCol; void main(){ vec2 m=v*uS; float a=0., core=0.;
    if(uArc>.0){ float r=length(m)/uS.x, an=atan(m.x,m.y)*uSide/ (uArc*.5); if(abs(an)>1.||r>1.) discard; float head=mix(-1.1,1.25,uT), tail=smoothstep(head-1.3,head,an)*step(an,head); float w=.30*sin(clamp((an+1.)*.5,.02,.98)*3.1416)+.05; float d=(1.-r)/w; a=tail*smoothstep(1.,.0,d)*smoothstep(0.,.08,d); core=tail*smoothstep(.28,.08,abs(d-.16)); }
    else { float y=(m.y+uS.y)/(2.*uS.y), head=min(1.,uT*2.6), w=uS.x*.55*sin(clamp(y/max(head,.05),0.,1.)*3.1416*.92+.12)*(1.-uT*.6); float d=abs(m.x)/max(w,.01); a=smoothstep(1.,.2,d)*step(y,head)*smoothstep(uT*1.5-.8,uT*1.5-.2,y); core=a*smoothstep(.45,.1,d); }
    a*=uA*(1.-uT*uT); if(a<.01) discard; gl_FragColor=vec4(mix(uCol,vec3(1.35,1.3,1.15),core),a*.92);${TONES}}`, { uArc: { value: 0 }, uSide: { value: 1 }, uCol: { value: new THREE.Color() } }, 7), { life: 1, len: 0.2 }));
  for (const m of pool) { m.material.depthTest = false; m.material.side = THREE.DoubleSide; } let i = 0, flip = 1;
  return {
    clear() { for (const m of pool) { m.life = 1; m.visible = false; } },
    add(e, colour, strength = 1) {
      const m = pool[i = (i + 1) % SLASHES], R = e.range || 4, arc = e.arc || 0, ry = Math.atan2(e.dx || 0, e.dz || 1); flip = -flip; m.life = 0; m.len = arc > 4 || e.charge > 0.6 ? 0.32 : 0.2; m.a = strength; m.u.uArc.value = Math.min(arc, 6.283); m.u.uSide.value = flip; m.u.uCol.value.set(colour); m.u.uT.value = 0;
      if (arc) place(m, e.x, e.z, ry, R, R, strength, 0.75); else { const w = Math.max(0.45, (e.width || 0.7) * 0.9), d = R / 2 + 0.3; place(m, e.x + (e.dx || 0) * d, e.z + (e.dz || 0) * d, ry, w, R / 2, strength, 0.75); }
    },
    update(dt) { for (const m of pool) if (m.life < 1) { m.life = Math.min(1, m.life + dt / m.len); m.u.uT.value = m.life; if (m.life >= 1) m.visible = false; } },
  };
}

// ---------------------------------------------------------------- standing guard
function createGuard(scene) {
  // the shield: an arc in front that fills from the middle as the thrust charges; uRest is how long his arms will hold
  const arc = mark(scene, `uniform float uHalf,uHit,uLeft; void main(){ vec2 m=v*uS; float r=length(m), a=abs(atan(m.x,m.y)); if(a>uHalf||r>uS.x) discard; float d=uS.x-r; float edge=smoothstep(uHalf,uHalf-.10,a); float band=smoothstep(.40,.36,d), line=smoothstep(.33,.29,d)*smoothstep(.07,.11,d); float on=step(a,uHalf*uT);
    vec3 full=mix(vec3(1.,.72,.26),vec3(1.3,1.2,.85),step(.99,uT)*(.5+.5*sin(uTime*18.))); vec3 c=mix(vec3(.10,.09,.16),mix(vec3(.45,.56,.66),full,on),line); c=mix(c,vec3(1.35,1.3,1.1),uHit*line); float tired=mix(1.,.55+.45*sin(uTime*26.),step(uLeft,.28)); float al=max(band*.62,line*mix(.75,1.,on))*tired+uHit*smoothstep(1.5,.0,d)*.35; gl_FragColor=vec4(c,al*edge*uA);${TONES}}`, { uHalf: { value: 1.35 }, uHit: { value: 0 }, uLeft: { value: 1 } }, 5);
  // the same arc standing up, so that it can be seen over stuffing and limelight
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 72, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uA: { value: 0 }, uT: { value: 0 }, uHalf: { value: 1.35 }, uHit: { value: 0 }, uLeft: { value: 1 }, uTime: U.uTime },
    vertexShader: 'varying vec3 q; void main(){ q=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 q; uniform float uA,uT,uHalf,uHit,uLeft,uTime; void main(){ float a=abs(atan(q.x,q.z)); if(a>uHalf) discard; float on=smoothstep(uHalf*uT+.03,uHalf*uT-.03,a), full=step(.99,uT); float e=min(q.y,1.-q.y), line=smoothstep(.13,.07,e), side=smoothstep(.10,.05,uHalf-a)*step(uHalf,3.); line=max(line,side); float rivet=smoothstep(.05,.03,length(vec2(fract(a*3.2)-.5,(q.y-.5)*1.1)*.5));
      vec3 gold=mix(vec3(1.,.66,.20),vec3(1.3,1.15,.75),full*(.5+.5*sin(uTime*18.))); vec3 c=mix(vec3(.66,.80,.90),gold,on); c=mix(c,c*.35,rivet*.7); c=mix(c,vec3(1.4,1.35,1.2),uHit); float tired=mix(1.,.5+.5*sin(uTime*26.),step(uLeft,.28)); float al=(line*.95+(1.-line)*mix(.30,.60,on)+rivet*.2+uHit*.4)*tired; gl_FragColor=vec4(c,min(al,.97)*uA);${TONES}}` }));
  wall.renderOrder = 6; wall.frustumCulled = false; wall.visible = false; scene.add(wall);
  // where the thrust would reach if he let go now
  const lane = mark(scene, `uniform float uArc; void main(){ vec2 m=v*uS; float d,run; if(uArc>0.){ float r=length(m),a=atan(m.x,m.y); if(r>uS.x||abs(a)>uArc*.5) discard; d=min(uS.x-r,(uArc*.5-abs(a))*r); run=uS.x-r<(uArc*.5-abs(a))*r?a*uS.x:r; } else { vec2 e=uS-abs(m); d=min(e.x,e.y); run=e.x<e.y?m.y:m.x; }
    float dash=smoothstep(.30,.24,abs(fract(run*1.1-uTime*.6)-.5)); float line=smoothstep(.09,.06,d)*dash, back=smoothstep(.17,.12,d)*dash; vec3 c=mix(vec3(.10,.07,.14),mix(vec3(.82,.88,.92),vec3(1.,.80,.36),uT),line); float al=max(back*.5,line*.9)+.10*uT; gl_FragColor=vec4(c,al*uA);${TONES}}`, { uArc: { value: 0 } }, 4);
  const call = mark(scene, `void main(){ float r=length(v), e=.15+.85*uT; float w=smoothstep(.10,.0,abs(r-e))+.6*smoothstep(.05,.0,abs(r-e*.72)); gl_FragColor=vec4(mix(vec3(1.,.45,.25),vec3(1.,.85,.5),w*.5),w*(1.-uT)*uA);${TONES}}`, {}, 4);
  let up = 0, hit = 0, life = 1;
  return {
    clear() { arc.visible = wall.visible = lane.visible = call.visible = false; up = hit = 0; life = 1; },
    event(e) { if (e.type === 'block') hit = 1; else if (e.type === 'dare') { life = 0; call.position.set(e.x, 0.05, e.z); call.r = e.radius; } },
    update(k, state, dt, on, doll) {
      const p = state.player, ry = Math.atan2(p?.aimX || 0, p?.aimZ || 1); up = damp(up, on && k?.up ? 1 : 0, 24, dt); hit = Math.max(0, hit - dt * 5);
      if (on && k?.up) { arc.u.uHalf.value = k.round ? 3.15 : k.front; arc.u.uT.value = k.charge; arc.u.uLeft.value = k.left; lane.u.uT.value = k.charge; lane.u.uArc.value = Math.min(k.arc || 0, 6.28); lane.long = k.reach || 3; lane.wide = k.wide || 1; }
      arc.u.uHit.value = hit; const r = 1.62 + hit * 0.18; place(arc, doll.x, doll.z, ry, r, r, up, 0.085);
      const w = wall.material.uniforms; for (const n of ['uHalf', 'uT', 'uHit', 'uLeft']) w[n].value = arc.u[n].value; w.uA.value = up; wall.visible = up > 0.02; wall.position.set(doll.x, 0.08, doll.z); wall.rotation.y = ry; wall.scale.set(r * 0.86, 0.95 * up, r * 0.86);
      const L = lane.long || 3; if (lane.u.uArc.value > 0) place(lane, doll.x, doll.z, ry, L, L, up * 0.85, 0.06); else place(lane, doll.x + sin(ry) * L / 2, doll.z + cos(ry) * L / 2, ry, lane.wide / 2 || 0.5, L / 2, up * 0.85, 0.06);
      if (life < 1) { life = Math.min(1, life + dt / 0.55); call.u.uT.value = life; place(call, call.position.x, call.position.z, 0, call.r, call.r, life < 1 ? 0.8 : 0, 0.05); }
    },
  };
}

// ---------------------------------------------------------------- a floor that tips
const BALLS = 3, LIFTED = 14;
function createTilt(scene) {
  // snow running down the slope; the low side darkens, and a line of chevrons shows where everything is going
  const slope = mark(scene, `uniform vec2 uDir,uMid; uniform float uP,uHot; float hash(float n){ return fract(sin(n*127.1)*43758.5453); }
    void main(){ float R=uS.x; if(length(v)>1.) discard; vec2 m=v*R, n=vec2(-uDir.y,uDir.x); float u=dot(m,uDir), w=dot(m,n), edge=smoothstep(1.,.93,length(v));
    float low=smoothstep(-.3*R,R,u), high=smoothstep(.2*R,-R,u); vec3 c=mix(vec3(.06,.08,.22),vec3(.86,.94,1.),step(low,high)); float a=(low*.34+high*.16)*uP;
    float cell=floor(w*1.5), q=fract(w*1.5)-.5, h=hash(cell), t=fract(u*.085-uTime*(.55+h*.5)*(.4+uP)+h*7.); float line=smoothstep(.16,.05,abs(q+(h-.5)*.4))*smoothstep(0.,.55,t)*smoothstep(1.,.86,t)*step(.35,h);
    c=mix(c,vec3(1.),line); a=max(a,line*.62*uP);
    vec2 d=m-uMid; float lu=dot(d,uDir), lw=dot(d,n), ch=fract((lu-abs(lw)*.8)*.42-uTime*2.4*uP), arrow=smoothstep(.34,.28,abs(ch-.5)*1.)*step(abs(lw),.62)*smoothstep(.9,1.7,lu)*smoothstep(9.,5.,lu); float core=smoothstep(.22,.16,abs(ch-.5))*step(abs(lw),.5);
    c=mix(c,mix(vec3(.10,.07,.16),mix(vec3(1.,.72,.26),vec3(1.25,.42,.16),uHot),core),arrow); a=max(a,arrow*.92*uP);
    a*=edge*uA; if(a<.01) discard; gl_FragColor=vec4(c,a);${TONES} }`, { uDir: { value: new THREE.Vector2(0, 1) }, uMid: { value: new THREE.Vector2() }, uP: { value: 0 }, uHot: { value: 0 } }, 2);
  const lift = Array.from({ length: LIFTED }, () => mark(scene, `void main(){ float r=length(v); if(r>1.) discard; float ring=smoothstep(.16,.06,abs(r-.84)), fill=smoothstep(1.,.1,r); vec3 c=mix(vec3(.07,.08,.20),mix(vec3(.80,.93,1.),vec3(1.,.78,.36),uT),ring); gl_FragColor=vec4(c,max(ring*.9,fill*.42)*uA);${TONES} }`, {}, 3));
  const part = new Part(); part.add(sph(1, 34, 24), { m: 'snow', c: 0xffffff, c2: 0xdcecff, w: .05, ao: 0 }); for (let i = 0; i < 14; i++) { const y = 1 - (i + .5) / 7, a = i * 2.4, r = Math.sqrt(1 - y * y); part.add(sph(.34, 12, 9), { m: 'snow', c: i % 3 ? 0xffffff : 0xcfe4fa, p: [cos(a) * r * .74, y * .74, sin(a) * r * .74], ao: 0 }); } for (const [a, y] of [[.4, .2], [2.6, -.3], [4.4, .5]]) part.add(taper([[cos(a) * .9, y, sin(a) * .9], [cos(a) * 1.22, y + .12, sin(a) * 1.22]], (t) => .04 * (1 - t * .6), 4, 6), { m: 'wood', c: 0x7a4c3a }); part.bake();
  const snow = makeMaterial('felt'); snow.emissive.set(0x4a5c78); // bright on any floor
  const balls = Array.from({ length: BALLS }, () => { const g = part.spawn((k) => (k === 'snow' ? snow : material(k))); g.visible = false; scene.add(g); const under = mark(scene, `void main(){ float r=length(v); if(r>1.) discard; float ring=smoothstep(.12,.05,abs(r-.88)); gl_FragColor=vec4(mix(vec3(.06,.07,.18),vec3(1.,.78,.34),ring*uT),max(smoothstep(1.,.3,r)*.4,ring*(.25+.6*uT))*uA);${TONES} }`, {}, 3); return { g, under, uid: 0, size: 0, x: 0, z: 0 }; });
  const axis = new THREE.Vector3(), turn = new THREE.Quaternion(); let p = 0, hot = 0, dx = 0, dz = 1;
  return {
    get x() { return dx * p; }, get z() { return dz * p; },
    clear() { p = hot = 0; slope.visible = false; for (const m of lift) m.visible = false; for (const b of balls) { b.g.visible = b.under.visible = false; b.uid = 0; } },
    update(k, state, dt, on, doll) {
      const want = on && k ? Math.min(1, k.power || 0) : 0; if (want > .02) { const l = Math.hypot(k.x, k.z) || 1; dx = k.x / l; dz = k.z / l; } p = damp(p, want, 22, dt); hot = damp(hot, on ? (k?.swing || 0) / 1.5 : 0, 10, dt);
      const a = state.layout.arenas[state.arena] || state.layout.arenas[0]; slope.u.uDir.value.set(dx, dz); slope.u.uMid.value.set(doll.x - a.x, doll.z - a.z); slope.u.uP.value = p; slope.u.uHot.value = hot; place(slope, a.x, a.z, 0, a.radius, a.radius, p > .02 ? 1 : 0, .045);
      let n = 0; if (on && k?.turn) for (const e of state.enemies) if (e.floats && n < LIFTED) { const m = lift[n++], s = e.radius * 1.35 + .3; m.u.uT.value = Math.min(1, (k.swing || 0) / 1.5); place(m, e.x, e.z, 0, s, s, 1, .055); } for (; n < LIFTED; n++) lift[n].visible = false;
      const list = (on && k?.balls) || NONE; for (let i = 0; i < BALLS; i++) {
        const b = balls[i], q = list[i]; if (!q) { b.g.visible = b.under.visible = false; b.uid = 0; continue; }
        if (b.uid !== q.uid) { b.uid = q.uid; b.size = .02; b.x = q.x; b.z = q.z; } b.size = damp(b.size, q.size, 14, dt);
        const mx = q.x - b.x, mz = q.z - b.z, m = Math.hypot(mx, mz); if (m > 1e-4) b.g.quaternion.premultiply(turn.setFromAxisAngle(axis.set(mz / m, 0, -mx / m), Math.min(1.2, m / Math.max(.2, b.size)))); b.x = q.x; b.z = q.z;
        b.g.visible = true; b.g.position.set(q.x, b.size * .95 + (q.y || 0), q.z); b.g.scale.setScalar(b.size); b.under.u.uT.value = Math.min(1, b.size / 1.2); place(b.under, q.x, q.z, 0, b.size * 1.25 + .1, b.size * 1.25 + .1, 1, .05);
      }
    },
  };
}

// ---------------------------------------------------------------- her strings
/** A sandbag from the flies: tied at the neck, patched, heavy. */
export function sandbag(p) {
  p.add(lathe([[0, 0], [0.42, 0.02], [0.6, 0.16], [0.63, 0.4], [0.5, 0.68], [0.26, 0.86], [0.15, 0.94], [0.2, 1.04], [0.27, 1.14], [0.1, 1.12], [0, 1.08]], 26), { m: 'cloth', c: 0xdcc298, c2: 0xa88860, w: 0.05 }); p.add(tor(0.17, 0.045, 18, 7), { m: 'thread', c: 0xffa62b, p: [0, 0.94, 0], r: [PI / 2, 0, 0] });
  p.add(box(0.34, 0.3, 0.04, 0.02), { m: 'felt', c: 0x7a4468, p: [0.1, 0.4, 0.6], r: [-0.1, 0.15, 0.1] }); p.stitch([[-0.04, 0.57, 0.6], [0.24, 0.6, 0.57]], 4, { len: 0.045, w: 0.013 }); p.stitch([[-0.04, 0.24, 0.63], [0.26, 0.26, 0.62]], 4, { len: 0.045, w: 0.013 }); p.stitch([[-0.63, 0.35, 0.05], [-0.5, 0.66, 0.05]], 4, { len: 0.06, w: 0.015, c: 0x7a5a40 }); return p;
}
const ACTORS = 6;
function createSwing(scene) {
  const cordMat = makeMaterial('thread'); cordMat.color.set(0xffa62b); cordMat.emissive.set(0x9a4a08); const cords = [0, 1].map(() => { const r = new Rope(18, cordMat); scene.add(r.mesh); return r; });
  const bag = sandbag(new Part()).bake().spawn((k) => material(k)), bar = toolPart('crossbar').spawn((k) => material(k)), yo = toolPart('yoyo').spawn((k) => material(k)), things = { bag, bar, yo }; for (const n in things) { things[n].visible = false; scene.add(things[n]); }
  // the path: a bright tail behind whatever is whirling, and how far it reaches
  const trail = mark(scene, `void main(){ vec2 m=v*uS; float r=length(m), R=uS.x-.7, a=atan(-m.x,m.y); if(a<0.) a+=6.28318; float t=a/uT; if(t>1.) { float ds=smoothstep(.2,.28,abs(fract(a*4.7746)-.5)); float l=smoothstep(.05,.02,abs(r-R))*ds*.4; gl_FragColor=vec4(1.,.85,.55,l*uA); } else { float w=.55*(1.-t)+.03, d=abs(r-R)/w; float k=smoothstep(1.,.3,d)*(1.-t)*(1.-t), core=smoothstep(.4,.1,d)*(1.-t); gl_FragColor=vec4(mix(vec3(1.,.62,.2),vec3(1.3,1.2,1.),core),max(k*.7,core*.75)*uA); }${TONES}}`, {}, 7);
  const cross = toolPart('crossbar').spawn((k) => material(k)); // measured once for the instanced ones below
  const crossKits = toolPart('crossbar').meshes.map(({ kind, geo }) => { const m = new THREE.InstancedMesh(geo, material(kind), ACTORS); m.count = 0; m.frustumCulled = false; m.castShadow = true; scene.add(m); return m; }); cross.clear();
  const lines = new THREE.InstancedMesh(cyl(0.022, 0.022, 1, 5), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), ACTORS * 4); lines.count = 0; lines.frustumCulled = false; scene.add(lines);
  const under = Array.from({ length: ACTORS }, () => mark(scene, `void main(){ float r=length(v), a=atan(v.x,-v.y)/6.2832+.5; float w=smoothstep(.11,.07,abs(r-.86)), on=step(a,uT); vec3 c=mix(vec3(.12,.08,.15),vec3(1.,.80,.42),on*smoothstep(.07,.045,abs(r-.86))); gl_FragColor=vec4(c,w*mix(.45,.95,on)*uA);${TONES}}`, {}, 3)); const up = new Map(); let spin = 0;
  const line = (n, ax, ay, az, bx, by, bz) => { P.set(bx - ax, by - ay, bz - az); const l = P.length() || 0.01; Q.setFromUnitVectors(S.set(0, 1, 0), P.multiplyScalar(1 / l)); lines.setMatrixAt(n, M.compose(P.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), Q, S.set(1, l, 1))); };
  return {
    clear() { for (const c of cords) c.mesh.visible = false; for (const n in things) things[n].visible = false; trail.visible = false; for (const m of [...crossKits, lines]) m.count = 0; for (const m of under) m.visible = false; up.clear(); },
    update(k, state, dt, time, on, doll, hand, enemies) {
      const h = on ? k?.held : null, f = on ? k?.fly : null, o = h || f; for (const n in things) things[n].visible = false; spin += dt * (f ? 24 : 10);
      if (o && o.kind !== 'foe') { const n = o.kind === 'bag' ? 'bag' : state.needleId === 'yoyo' ? 'yo' : 'bar', g = things[n]; g.visible = true; const y = o.y || 0.9; if (n === 'bag') { g.position.set(o.x, Math.max(0, y - 0.3), o.z); g.rotation.set(h ? -1.15 : spin, h ? h.a + PI : f.facing || 0, 0, 'YXZ'); g.scale.setScalar(1.05); } else { g.position.set(o.x, y, o.z); if (n === 'yo') { g.rotation.set(spin * 2, h ? h.a : f.facing || 0, h ? PI / 2 : 0, 'YXZ'); g.scale.setScalar(2.1); } else { g.rotation.set(0.12, (h ? h.a : f.facing || 0) + spin * (h ? 0 : 1), h ? 0.2 : 0, 'YXZ'); g.scale.setScalar(1.7); } } }
      // held taut, bowed a little against the turn
      for (let i = 0; i < 2; i++) { const c = cords[i]; if (!h || !hand || (i && h.kind === 'bar')) { c.mesh.visible = false; continue; } const s = i ? 0.24 : h.kind === 'bar' ? 0 : -0.24, cx = cos(h.a), cz = -sin(h.a), ty = h.kind === 'bag' ? 1 : h.kind === 'foe' ? 1.15 : h.y || 0.9; for (let j = 0; j < 18; j++) { const t = j / 17, b = sin(t * PI) * (-0.32 - s * 0.4), q = j * 3; c.p[q] = lerp(hand.x, h.x + cx * s, t) + cx * b; c.p[q + 1] = lerp(hand.y, ty, t) + sin(t * PI) * 0.12; c.p[q + 2] = lerp(hand.z, h.z + cz * s, t) + cz * b; } c.skin(18, 0.058, 0, time); }
      if (h) { const R = Math.hypot(h.x - doll.x, h.z - doll.z) + 0.7; trail.u.uT.value = 1.9; place(trail, doll.x, doll.z, h.a, R, R, Math.min(1, 1 - (k.hook || 0) * 0.7), 0.42); trail.material.depthTest = false; } else trail.visible = false;
      let n = 0, l = 0;
      for (const q of (on && k?.puppets) || NONE) {
        if (n >= ACTORS) break; let e = null; for (const x of state.enemies) if (x.uid === q.uid) e = x; if (!e) continue;
        const u = up.get(q.uid) ?? 0, grow = Math.min(1, u + dt * 5), top = enemies.top(e), y = top + 1.5 + (1 - grow) * 4 + sin(time * 6 + n) * 0.1, r = (e.radius || 0.5) * 0.85, ry = (e.facing || 0) + sin(time * 5) * 0.2, tilt = sin(time * 7 + n) * 0.22; up.set(q.uid, grow);
        M.compose(P.set(e.x, y, e.z), Q.setFromEuler(E.set(sin(time * 6.1) * 0.14, ry, tilt, 'YXZ')), S.setScalar(1.15)); for (const m of crossKits) m.setMatrixAt(n, M);
        for (const [x, z, ty] of [[-0.38, 0.25, 0.62], [0.38, 0.25, 0.62], [0, 0.62, 0.96], [0, -0.57, 0.8]]) { const wx = x * cos(ry) + z * sin(ry), wz = z * cos(ry) - x * sin(ry); line(l++, e.x + wx, y - x * tilt, e.z + wz, e.x + wx * r * 1.6, (e.y || 0) + (top - (e.y || 0)) * ty, e.z + wz * r * 1.6); }
        under[n].u.uT.value = q.left ?? 1; const R = (e.radius || 0.5) + 0.5; place(under[n], e.x, e.z, 0, R, R, grow, 0.054); n++;
      }
      for (let i = n; i < ACTORS; i++) under[i].visible = false; for (const m of crossKits) { m.count = n; m.visible = n > 0; if (n) m.instanceMatrix.needsUpdate = true; } lines.count = l; lines.visible = l > 0; if (l) lines.instanceMatrix.needsUpdate = true; if (!n && up.size) up.clear();
    },
  };
}

// ---------------------------------------------------------------- how far he can hug, and how much breath is left in a roll
function createRoll(scene) {
  const arms = mark(scene, `void main(){ float r=length(v); if(r>1.) discard; float e=mix(1.,.34,uT*uT); vec2 m=v*uS; float an=atan(v.x,v.y); float ed=smoothstep(.10,.06,abs(r-.955)*uS.x), back=smoothstep(.16,.12,abs(r-.955)*uS.x); float dash=smoothstep(.2,.28,abs(fract(an*3.1831)-.5)); float sw=smoothstep(.16,.0,abs(r-e))*.55; float a=max(max(ed*dash*.95,back*dash*.5),max(sw,.10*(1.-r*.4))); vec3 c=mix(vec3(.14,.08,.10),vec3(1.,.80,.46),max(max(ed*dash,sw*1.4),.4)); gl_FragColor=vec4(c,a*uA);${TONES}}`, {}, 3);
  const breath = mark(scene, `void main(){ float r=length(v), a=atan(v.x,-v.y)/6.2832+.5; float w=smoothstep(.07,.05,abs(r-.93)), on=step(a,uT); vec3 c=mix(vec3(.14,.08,.12),vec3(1.,.84,.5),on*smoothstep(.045,.03,abs(r-.93))); gl_FragColor=vec4(c,w*mix(.4,.95,on)*uA);${TONES}}`, {}, 3); let a = 0, b = 0, last = 0;
  return {
    clear() { arms.visible = breath.visible = false; a = b = 0; },
    update(k, dt, on, doll) {
      const hug = on && k?.hug != null; if (hug) last = k.hug; a = damp(a, hug ? 1 : 0, hug ? 26 : 14, dt); arms.u.uT.value = last; const R = k?.hugR || 2.9; place(arms, doll.x, doll.z, 0, R, R, a, 0.056);
      b = damp(b, on && k?.rolling ? 1 : 0, 16, dt); breath.u.uT.value = k?.breath ?? 1; const s = (k?.size || 1.15) + 0.45; place(breath, doll.x, doll.z, 0, s, s, b, 0.057);
    },
  };
}

// ----------------------------------------------------------------
const _up = new THREE.Vector3(0, 1, 0), _dir = new THREE.Vector3();
export function createKits(scene) {
  const folds = createFolds(scene), beam = createBeam(scene), slashes = createSlashes(scene), guard = createGuard(scene), tilt = createTilt(scene), swing = createSwing(scene), roll = createRoll(scene), pets = createPetKits(scene);
  return {
    folds, tilt, warm(id, floor) { if (id === 'fold') folds.warm(floor); },
    clear() { folds.clear(); beam.clear(); slashes.clear(); guard.clear(); tilt.clear(); swing.clear(); roll.clear(); pets.clear(); },
    event(e) {
      if (e.type === 'thrust') slashes.add(e, e.charge > 0.98 ? 0xffb030 : 0xffdca0, 0.55 + 0.45 * e.charge);
      beam.event(e); guard.event(e); pets.event(e);
    },
    /** `floor`: the arena underfoot, from world.floor(i). */
    update(state, dt, time, alpha, doll, floor, menu, hand, enemies) {
      const id = menu ? '' : state.kitId, k = state.kit || null;
      folds.update(k, state, floor, dt, id === 'fold'); beam.update(k, dt, time, id === 'beam', doll); guard.update(k, state, dt, id === 'guard', doll); tilt.update(k, state, dt, id === 'tilt', doll); slashes.update(dt); swing.update(k, state, dt, time, id === 'swing', doll, hand, enemies); roll.update(k, dt, id === 'roll', doll); pets.update(state, dt, time, id, doll, enemies);
    },
    /** Tips over whatever the rising leaf carries. Call after enemies, props and the doll have been placed. */
    ride(state, enemies, props, doll) {
      const K = state.kit;
      // what is stuck to the bear stands on his fur; what is whirled leans outward on its string
      if (state.kitId === 'roll' && K?.rolling) { const p = doll.group.position, R = K.size || 1.15; for (const e of state.enemies) if (e.stuck) { const v = enemies.get(e.uid); if (!v) continue; _dir.set(e.x - state.player.x, (e.y || 0) - R * 0.8, e.z - state.player.z).normalize(); v.group.position.set(p.x + _dir.x * R * 0.86, R + _dir.y * R * 0.86, p.z + _dir.z * R * 0.86); v.group.quaternion.setFromUnitVectors(_up, _dir); v.group.scale.multiplyScalar(0.85); } }
      // on a tipped floor they lean back and slip; when the world turns over they tumble in the air
      if (state.kitId === 'tilt' && K) for (const e of state.enemies) { const v = enemies.get(e.uid); if (!v || e._def?.boss) continue; if (e.floats) { const u = Math.min(1, K.turn ? K.turn.t * 2 : 1); v.group.rotation.set(sin(state.time * 1.7 + e.uid) * 1.1 * u, v.group.rotation.y + state.time * .8, sin(state.time * 1.3 + e.uid * 2) * 1.2 * u); } else { const l = Math.min(1, Math.hypot(e._kx || 0, e._kz || 0) / 9); if (l > .06) { _dir.set(-(e._kz || 0), 0, e._kx || 0).normalize(); v.group.quaternion.premultiply(Q.setFromAxisAngle(_dir, l * .5)); } } }
      if (state.kitId === 'swing') for (const e of state.enemies) if (e.held) { const v = enemies.get(e.uid); if (!v) continue; const f = K?.fly, h = K?.held; if (h) { _dir.set(state.player.x - h.x, 0, state.player.z - h.z).normalize(); _dir.y = 0.35; v.group.quaternion.setFromUnitVectors(_up, _dir.normalize()); v.group.position.set(h.x, 0.9, h.z); } else if (f) { v.group.position.set(f.x, Math.max(0.3, f.y || 0), f.z); v.group.rotation.set(state.time * 17, f.facing || 0, 0, 'YXZ'); } }
      if (state.kitId !== 'fold' || !state.kit?.folds?.length) return;
      for (const e of state.enemies) { const v = enemies.get(e.uid); if (v) folds.tip(v.group, v.group.position); } for (const p of state.props) { const g = props.group?.(p.uid); if (g) folds.tip(g, g.position); } if (doll.group) folds.tip(doll.group, doll.group.position);
    },
  };
}
