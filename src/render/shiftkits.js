// What the five who work at night do, made visible: lines burnt into the floor, dough on the rise, soap with a current in it,
// a cab full of passengers, and cables. Reads `state.kit` and tolerates any part of it being absent. Red belongs to what hurts.
import * as THREE from 'three';
import { U, clamp, smooth } from './shared.js';
import { box, cyl, sph, tor, lathe } from './build.js';
import { Rope } from './thread.js';
import { mark, place, solo } from './petkits.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos, R = Math.random;
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Euler();
const TONES = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const flatMat = (vertexShader, fragmentShader, uniforms = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uTime: U.uTime, ...uniforms }, vertexShader, fragmentShader });

// ---------------------------------------------------------------- the Road Painter: wet lines, and whatever they go round
function createLines(scene, waves) {
  const N = 150, geo = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(N * 6), 3).setUsage(THREE.DynamicDrawUsage), at = new THREE.BufferAttribute(new Float32Array(N * 8), 4).setUsage(THREE.DynamicDrawUsage), idx = new THREE.BufferAttribute(new Uint16Array(N * 6), 1).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', pos); geo.setAttribute('at', at); geo.setIndex(idx);
  // at: across -1..1, metres along, what is left of it 0..1, how wide it is
  const line = new THREE.Mesh(geo, flatMat('attribute vec4 at; varying vec4 q; void main(){ q=at; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    `varying vec4 q; uniform float uTime; float h(vec2 p){ return fract(sin(dot(floor(p),vec2(41.3,289.1)))*4375.5); }
     void main(){ float x=abs(q.x), k=clamp(q.z,0.,1.), rough=h(vec2(q.y*9.,sign(q.x)))*.16; float body=smoothstep(.80-rough,.70-rough,x), edge=smoothstep(.12,.0,abs(x-.62)); float dash=smoothstep(.02,.06,abs(fract(q.y*.55)-.5)-.18); vec3 c=mix(vec3(1.,.72,.10),vec3(1.,.97,.86),smoothstep(.20,.14,x)*dash);
      float wet=pow(max(0.,1.-abs(q.x-.35)*3.4),3.); c+=vec3(1.,.95,.8)*wet*.35*k; c*=.72+.62*k; float glow=pow(max(0.,1.-x),1.5)*.35*k; float a=max(body*(.35+.65*smoothstep(0.,.3,k)),glow); if(a<.01) discard; gl_FragColor=vec4(c+vec3(1.,.6,.1)*glow*.4,a); ${TONES}}`)); line.frustumCulled = false; line.renderOrder = 3; line.visible = false; scene.add(line);
  // A shape: filled in from the edge, with wide stripes that run faster and faster.
  const fills = new Map(), bangs = [], V0 = 'attribute float rim; varying vec3 w; varying float vr; uniform float uUp; void main(){ vr=rim; vec4 p=modelMatrix*vec4(position,1.); p.y+=uUp; w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }';
  const make = (q) => {
    const P = q.pts, flat = THREE.ShapeUtils.triangulateShape(P.map((p) => new THREE.Vector2(p.x, p.z)), []), g = new THREE.BufferGeometry(), n = P.length, v = [], rim = [], ix = [];
    for (const p of P) { v.push(p.x, 0, p.z); rim.push(1); } for (const f of flat) ix.push(f[0], f[1], f[2]);
    // the outline stands on its own, a little above
    for (let i = 0; i < n; i++) { const p = P[i], d = Math.hypot(p.x - q.x, p.z - q.z) || 1, u = .36 / d; v.push(p.x, .012, p.z, p.x + (q.x - p.x) * u, .012, p.z + (q.z - p.z) * u); rim.push(2, 2); const a = n + i * 2, b = n + ((i + 1) % n) * 2; ix.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.setAttribute('rim', new THREE.Float32BufferAttribute(rim, 1)); g.setIndex(ix);
    const m = new THREE.Mesh(g, flatMat(V0, `varying vec3 w; varying float vr; uniform float uTime,uT,uBang,uN; void main(){ float s=fract((w.x+w.z)*.36-uTime*(.10+uT*.35)); float st=smoothstep(.0,.03,s)*smoothstep(.53,.50,s); vec3 am=vec3(1.,.66,.08), wh=vec3(1.,.96,.84); vec3 c=mix(am,wh,st); float pu=.5+.5*sin(uTime*(4.+uT*9.)); float a=vr>1.5?.96:(.40+.16*st+.10*pu*uN); if(vr>1.5) c=mix(vec3(1.,.82,.3),vec3(1.),pu*.6);
      a*=smoothstep(0.,.10,uT); c*=1.+.35*uN*pu; if(uBang>0.){ c=mix(vec3(1.,.98,.9),vec3(1.,.55,.05),uBang); a=(1.-uBang)*(vr>1.5?1.:.8);} if(a<.01) discard; gl_FragColor=vec4(c,a); ${TONES}}`, { uT: { value: 0 }, uBang: { value: 0 }, uUp: { value: .07 }, uN: { value: 0 } })); m.frustumCulled = false; m.renderOrder = 3; scene.add(m); return m;
  };
  const drop = (m) => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); };
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(.5, 8, 6), new THREE.MeshStandardMaterial({ color: 0xffc040, emissive: 0xff9a10, emissiveIntensity: .5, roughness: .4 }), 36); drops.frustumCulled = false; drops.visible = false; scene.add(drops);
  const D = Array.from({ length: 36 }, () => ({ t: 1, x: 0, z: 0, x0: 0, z0: 0, s: 1, w: 0 })); let di = 0, tick = 0;
  const nozzle = mark(scene, 'float ln=smoothstep(.10,.03,abs(r-.86)); float g=atan(v.x,v.y); a=ln*(.55+.45*step(.0,sin(g*8.+uTime*9.)))+smoothstep(.75,.0,r)*.4;', {}, 4);
  return {
    clear() { line.visible = drops.visible = nozzle.visible = false; for (const m of fills.values()) drop(m); fills.clear(); while (bangs.length) drop(bangs.pop().m); },
    event(e) {
      if (e.type === 'shapeClosed') { waves.ring(e.x, e.z, e.radius * 1.15, 0xffe49c, .36); if (e.how === 'drum') waves.ring(e.x, e.z, e.radius * .7, 0xffffff, .3); }
      else if (e.type === 'shapeBang') { for (let i = 0; i < 3; i++) { const m = make(e); m.material.uniforms.uBang.value = .01; bangs.push({ m, t: -i * .05, up: .3 + i * .8 }); } waves.ring(e.x, e.z, e.radius * 1.5, 0xffb030, .5); waves.ring(e.x, e.z, e.radius * 1.1, 0xffffff, .3); if (e.best) waves.ring(e.x, e.z, e.radius * 2, 0xffe08c, .6); }
      else if (e.type === 'lineBang') for (let i = 0; i < (e.pts || []).length; i += 4) waves.ring(e.pts[i].x, e.pts[i].z, 1.3, 0xffc860, .32);
      else if (e.type === 'sprayHit') waves.ring(e.x, e.z, .8, 0xffd88c, .18);
    },
    update(k, state, dt, time, on) {
      const L = on ? (k?.paint || []) : [], w = (k?.wide || .5) * 1.32; let n = 0, tri = 0, y = 0;
      for (let i = 0; i < L.length && n < N; i++) {
        const p = L[i], a = L[i - 1]?.g === p.g ? L[i - 1] : p, c = L[i + 1]?.g === p.g ? L[i + 1] : p; let dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz); if (d < .001) { dx = 0; dz = 1; d = 1; }
        y += Math.hypot(p.x - a.x, p.z - a.z); const u = w * (a === p || c === p ? .72 : 1), t = clamp(p.t / 1.3, 0, 1);
        pos.setXYZ(n * 2, p.x + dz / d * u, .058 + (i % 5) * .0008, p.z - dx / d * u); pos.setXYZ(n * 2 + 1, p.x - dz / d * u, .058 + (i % 5) * .0008, p.z + dx / d * u); at.setXYZW(n * 2, -1, y, t, w); at.setXYZW(n * 2 + 1, 1, y, t, w);
        if (n && a !== p) { const q = n * 2; for (const v of [q - 2, q - 1, q, q, q - 1, q + 1]) idx.setX(tri++, v); } n++;
      }
      line.visible = tri > 0; if (tri) { geo.setDrawRange(0, tri); pos.needsUpdate = at.needsUpdate = idx.needsUpdate = true; }
      const S0 = on ? (k?.shapes || []) : []; for (const [id, m] of fills) if (!S0.some((q) => q.id === id)) { drop(m); fills.delete(id); }
      for (const q of S0) { let m = fills.get(q.id); if (!m) fills.set(q.id, (m = make(q))); const u = m.material.uniforms; u.uT.value = clamp(q.t / 3 + .02, 0, 1); u.uN.value = (k.inside || 0) > 0 ? 1 : 0; u.uUp.value = .066 + (q.id % 6) * .003; }
      for (let i = bangs.length - 1; i >= 0; i--) { const b = bangs[i]; b.t += dt / .42; b.m.visible = b.t > 0; if (b.t >= 1) { drop(b.m); bangs.splice(i, 1); continue; } const u = b.m.material.uniforms; u.uBang.value = clamp(b.t, .01, 1); u.uUp.value = .1 + b.up * (1 - (1 - Math.max(0, b.t)) ** 2) * 1.5; }
      // Out of the nozzle, and onto the floor.
      const tip = on && k?.tip?.on ? k.tip : null, p = state.player; tick -= dt;
      if (tip && tick <= 0) { tick = .018; const g = R() * TAU, r = Math.sqrt(R()) * (k.wide || .5); Object.assign(D[di++ % 36], { t: 0, x0: p.x + S(p.facing) * .95 - C(p.facing) * .25, z0: p.z + C(p.facing) * .95 + S(p.facing) * .25, x: tip.x + S(g) * r, z: tip.z + C(g) * r, s: .09 + R() * .12 }); }
      let live = false; D.forEach((q, i) => { if (q.t < 1) q.t = Math.min(1, q.t + dt / .15); const s = q.t < 1 ? q.s : 0; if (s) live = true; drops.setMatrixAt(i, M.compose(P.set(q.x0 + (q.x - q.x0) * q.t, .75 * (1 - q.t) + S(q.t * PI) * .35 + .05, q.z0 + (q.z - q.z0) * q.t), Q.identity(), V.setScalar(s || .0001))); }); drops.visible = live; if (live) drops.instanceMatrix.needsUpdate = true;
      nozzle.u.uC.value.set(0xffdc80); if (tip) place(nozzle, tip.x, tip.z, 0, (k.wide || .5) + .42, .9, .085); else nozzle.visible = false;
    },
  };
}

// ---------------------------------------------------------------- the Baker: lumps that rise, and the pin that brings them down
function createDough(scene, waves) {
  const N = 26, body = new THREE.SphereGeometry(.5, 22, 15); { const p = body.attributes.position; for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i); const k = 1 + S(V.x * 9 + 1) * S(V.z * 8) * .05 + S(V.y * 7 + V.x * 5) * .03; p.setXYZ(i, V.x * k, Math.max(-.3, V.y * k * .86), V.z * k); } body.computeVertexNormals(); }
  const mat = new THREE.MeshStandardMaterial({ roughness: .72 }); mat.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float bake; varying float vB; varying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB=bake; vO=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vB; varying vec3 vO;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 raw=vec3(.96,.88,.74), gold=vec3(.93,.52,.14), top=vec3(.62,.24,.05), burnt=vec3(.05,.035,.05); float up=smoothstep(-.15,.45,vO.y); float g=clamp(vB,0.,1.); vec3 bc=mix(raw,mix(gold,top,up*.55),g); float cut=smoothstep(.035,.015,abs(vO.x*.7+vO.z*.7)-.0)+smoothstep(.035,.015,abs(vO.x*.7-vO.z*.7)); bc=mix(bc,mix(vec3(.82,.72,.56),vec3(1.,.86,.56),g),min(1.,cut)*up*.85); bc=mix(bc,burnt,clamp(vB-1.,0.,1.)); diffuseColor.rgb=bc;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat eg=clamp(vB,0.,1.)*(1.-clamp(vB-1.,0.,1.)); totalEmissiveRadiance+=vec3(1.,.55,.12)*eg*.32;'); };
  const bake = new THREE.InstancedBufferAttribute(new Float32Array(N), 1).setUsage(THREE.DynamicDrawUsage); body.setAttribute('bake', bake); const lumps = new THREE.InstancedMesh(body, mat, N); lumps.frustumCulled = false; lumps.castShadow = true; lumps.visible = false; scene.add(lumps);
  // Under each one: a clock hand that fills as it rises, and a bright double ring for as long as it is golden.
  const clocks = Array.from({ length: N }, () => mark(scene, 'float g=atan(v.x,-v.y)/6.2832+.5; float w=.13; float ln=smoothstep(w,w*.5,abs(r-.84)); float full=step(g,uT); float gold=step(1.5,uK)*step(uK,2.5); a=ln*mix(.24,.9,full); a=max(a,gold*(ln*(.8+.2*sin(uTime*12.))+smoothstep(.84,.2,r)*step(r,.84)*.25+smoothstep(.10,.03,abs(r-.6))*.6)); a*=step(uK,2.5)*step(r,1.); c=mix(vec3(1.,.93,.78),vec3(1.,.74,.16),max(gold,uT*.6));', { uK: { value: 0 } }, 4));
  const steam = Array.from({ length: 20 }, () => ({ t: 1, x: 0, z: 0, y: 0 })), puff = new THREE.InstancedMesh(new THREE.SphereGeometry(.5, 9, 7), new THREE.MeshBasicMaterial({ color: 0xfff6e4, transparent: true, opacity: .35, depthWrite: false }), 20); puff.frustumCulled = false; puff.visible = false; scene.add(puff); let si = 0, tick = 0;
  const pin = solo(scene, (p) => { p.add(cyl(.27, .27, 1.7, 26), { m: 'wood', c: 0xe0a868, c2: 0xb87c48, r: [PI / 2, 0, 0], p: [0, 0, 1.3] }); for (const s of [.32, 2.28]) p.add(lathe([[0, -.2], [.09, -.18], [.12, 0], [.08, .16], [0, .2]], 16), { m: 'gloss', c: 0xe8584c, r: [PI / 2, 0, 0], p: [0, 0, s] }); for (const s of [.52, 2.08]) p.add(tor(.275, .02, 24, 6), { m: 'wood', c: 0x9c6438, p: [0, 0, s] }); }); let pt = 1, po = null;
  return {
    clear() { lumps.visible = puff.visible = pin.g.visible = false; for (const c of clocks) c.visible = false; for (const s of steam) s.t = 1; pt = 1; },
    event(e) {
      if (e.type === 'pin') { pt = 0; po = e; waves.ring(e.x, e.z, e.radius, 0xffe6c0, .3); }
      else if (e.type === 'doughBurst') { waves.ring(e.x, e.z, e.radius, e.gold ? 0xffb830 : e.burnt ? 0x8c7c94 : 0xfff0d8, e.gold ? .44 : .3); if (e.gold) waves.ring(e.x, e.z, e.radius * .7, 0xffffff, .3); if (e.best) waves.ring(e.x, e.z, e.radius * 1.25, 0xffe48c, .5); }
      else if (e.type === 'golden') waves.ring(e.x, e.z, 1.2, 0xffc838, .34); else if (e.type === 'batch' && e.gold) waves.ring(e.x, e.z, 3.4 + e.gold * .3, 0xffe8a8, .5);
    },
    update(k, state, dt, time, on) {
      const list = on ? (k?.lumps || []) : []; let n = 0, m = 0; tick -= dt; const st = tick <= 0; if (st) tick = .22;
      for (const q of list) {
        if (n >= N) break; const fly = q.state === 'fly', gold = q.state === 'gold', burnt = q.state === 'burnt', rise = clamp(q.rise || 0, 0, 1), br = 1 + S(time * (gold ? 9 : 3) + q.id) * (gold ? .06 : .025), s = (q.small ? .55 : .74) * (fly ? .9 : .95 + rise * .75) * br * (burnt ? .86 : 1);
        if (fly) E.set(time * 13, q.id, time * 7); else E.set(0, q.id * 1.7, 0); V.set(s * (fly ? .85 : 1.04), s * (fly ? 1.25 : .62 + rise * .5), s * (fly ? .85 : 1.04)); lumps.setMatrixAt(n, M.compose(P.set(q.x, (q.y || 0) + (q.uid ? .15 : s * .22), q.z), Q.setFromEuler(E), V)); bake.setX(n, burnt ? 2 : gold ? 1 : rise * .42); n++;
        if (!fly && m < N) { const c = clocks[m++]; c.u.uT.value = gold ? 1 : rise; c.u.uK.value = burnt ? 3 : gold ? 2 : 0; place(c, q.x, q.z, 0, q.small ? .62 : .84, 1, .075); }
        if (st && (gold || burnt)) { const o = steam[si++ % 20]; Object.assign(o, { t: 0, x: q.x + (R() - .5) * .4, z: q.z + (R() - .5) * .4, y: (q.y || 0) + .5 }); }
      }
      for (; m < N; m++) clocks[m].visible = false; lumps.count = n; lumps.visible = n > 0; if (n) { lumps.instanceMatrix.needsUpdate = true; bake.needsUpdate = true; }
      let w = 0; for (const o of steam) if (o.t < 1) { o.t += dt / .9; puff.setMatrixAt(w++, M.compose(P.set(o.x + S(o.t * 5 + o.z) * .1, o.y + o.t * 1.1, o.z), Q.identity(), V.setScalar(Math.max(.01, .28 * S(Math.min(1, o.t) * PI))))); } puff.count = w; puff.visible = w > 0; if (w) puff.instanceMatrix.needsUpdate = true;
      if (pt < 1 && po) { pt = Math.min(1, pt + dt / .32); const u = 1 - (1 - pt) ** 2; pin.g.visible = pt < 1; pin.g.position.set(state.player.x, .42, state.player.z); pin.g.rotation.set(0, (state.player.facing || 0) + u * TAU * 1.1, time * 30, 'YXZ'); pin.g.scale.setScalar(Math.min(1, pt * 8, (1 - pt) * 6 + .3)); }
    },
  };
}

// ---------------------------------------------------------------- the Cleaner: one floor of suds, and a current that runs through all of it
function createMop(scene, waves) {
  const N = 48, wet = Array.from({ length: N }, () => new THREE.Vector4(0, 0, 0, 0)), u = { uW: { value: wet }, uN: { value: 0 }, uZap: { value: 0 }, uO: { value: new THREE.Vector2() }, uFront: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), flatMat('varying vec2 w; void main(){ vec4 q=modelMatrix*vec4(position,1.); w=q.xz; gl_Position=projectionMatrix*viewMatrix*q; }',
    `varying vec2 w; uniform vec4 uW[${N}]; uniform int uN; uniform float uTime,uZap,uFront; uniform vec2 uO;
     float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
     float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
     vec3 suds(vec2 p,float sc,float sd){ p*=sc; vec2 i=floor(p); float b=0.,l=0.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ vec2 c=i+vec2(x,y); float k=h(c+sd); if(k<.42) continue; vec2 o=vec2(h(c+3.1),h(c+7.7))*.7+.15; float pop=fract(uTime*.22*(.6+k)+k*9.); float rr=(.14+.26*k)*smoothstep(0.,.2,pop)*step(pop,.94); vec2 d=p-c-o; float q=length(d)/max(rr,.001); b=max(b,smoothstep(1.,.92,q)*(.22+.78*smoothstep(.62,.95,q))); l=max(l,smoothstep(.3,.1,length(d/max(rr,.001)-vec2(-.35,-.38)))); } return vec3(b,l,0.); }
     void main(){ float f=0., life=0., lk=0., near=1e3; for(int i=0;i<${N};i++){ if(i>=uN) break; vec4 q=uW[i]; float d=length(w-q.xy); float k=max(0.,1.-d*d/(q.z*q.z*1.55)); f+=k*k*k*1.7; near=min(near,d-q.z); float on=step(1.,q.w); life=max(life,k*fract(q.w*.999)); lk=max(lk,on*step(d,q.z*1.2)); }
       float wob=(n(w*2.1+uTime*.25)-.5)*.14; float e=f+wob-.40; if(e<0.) discard; float rim=smoothstep(.24,.02,e), in_=smoothstep(0.,.05,e); float old=smoothstep(0.,.3,life);
       vec3 s1=suds(w,1.7,0.), s2=suds(w+3.7,3.4,5.); float b=max(s1.x,s2.x*.8), l=max(s1.y,s2.y);
       float sw=n(w*1.3+vec2(uTime*.18,-uTime*.12)+n(w*2.2)*1.4); vec3 film=.5+.5*cos(6.283*(sw*1.7+vec3(0.,.33,.62))); vec3 c=mix(vec3(.34,.80,.96),film,.34); c=mix(c,vec3(1.),b*.72+rim*.7); c+=l*.8; float gl=smoothstep(.72,.86,n(w*vec2(1.1,3.4)+vec2(uTime*.4,0.))); c+=gl*.22;
       float a=(.40+.34*b+.5*rim+.3*l+.1*gl)*in_*mix(.35,1.,old); a+=lk*.10*(.6+.4*sin(uTime*7.-near*5.));
       if(uZap>0.){ float d=length(w-uO), fr=smoothstep(1.1,0.,abs(d-uFront)), seen=step(d,uFront+.4); float v1=abs(n(w*2.6+vec2(0.,uTime*7.))-.5), v2=abs(n(w*5.2-vec2(uTime*11.,0.))-.5); float bolt=smoothstep(.055,.0,v1)+smoothstep(.04,.0,v2)*.7; vec3 z=mix(vec3(1.,.86,.28),vec3(1.),smoothstep(.02,0.,v1)); float k=(bolt*seen+fr*.7)*uZap; c=mix(c,z*1.6,clamp(k,0.,1.)); a=max(a,clamp(k,0.,1.)); a+=seen*uZap*.22; }
       gl_FragColor=vec4(c,clamp(a,0.,.95)); ${TONES}}`, u)); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; scene.add(m);
  const swipe = mark(scene, 'float g=atan(v.x,v.y)*uSd; float hd=mix(1.15,-1.15,uT); float tail=smoothstep(1.3,0.,g-hd)*step(hd,g); a=tail*smoothstep(1.,.9,r)*smoothstep(.36,.6,r)*step(abs(g),1.15)*(.35+.65*smoothstep(.25,.05,abs(fract(r*7.)-.5)))*(1.-uT*.6); c=mix(uC,vec3(1.),smoothstep(.8,1.,tail));', { uSd: { value: 1 } }, 4); let st = 1, so = null, zap = 1;
  return {
    clear() { m.visible = swipe.visible = false; st = zap = 1; },
    event(e) {
      if (e.type === 'mop') { st = 0; so = e; } else if (e.type === 'shock') { zap = 0; u.uO.value.set(e.x, e.z); waves.ring(e.x, e.z, 1.7, 0xffe060, .3); for (const q of (e.spots || []).slice(0, 9)) waves.ring(q.x, q.z, q.r * 1.15, 0xfff2a8, .36); }
      else if (e.type === 'floodWave') { waves.ring(e.x, e.z, e.radius, 0x9ce8ff, .5); waves.ring(e.x, e.z, e.radius * .7, 0xffffff, .4); } else if (e.type === 'fizz') waves.ring(e.x, e.z, e.radius, 0xc8f4ff, .36);
    },
    update(k, state, dt, time, on) {
      const list = on ? (k?.wet || []) : []; const n = Math.min(N, list.length); zap = Math.min(1, zap + dt / .55); u.uZap.value = zap < 1 ? 1 - zap * zap : 0; u.uFront.value = zap * 26;
      m.visible = n > 0; if (n) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; const off = list.length - n; for (let i = 0; i < n; i++) { const q = list[off + i], g = q.r * smooth(0, .22, (q.life || 1) - q.t + .06); wet[i].set(q.x, q.z, Math.max(.05, g * smooth(0, .12, q.t / (q.life || 1))), clamp(q.t / (q.life || 1), 0, .99) + (q.live > 0 ? 1 : 0)); a = Math.min(a, q.x - q.r); b = Math.max(b, q.x + q.r); c = Math.min(c, q.z - q.r); d = Math.max(d, q.z + q.r); } u.uN.value = n; m.position.set((a + b) / 2, .058, (c + d) / 2); m.scale.set(b - a + 1.5, 1, d - c + 1.5); }
      if (st < 1 && so) { st = Math.min(1, st + dt / .24); swipe.u.uT.value = st; swipe.u.uSd.value = so.side || 1; swipe.u.uC.value.set(0xbcf0ff); place(swipe, state.player.x, state.player.z, Math.atan2(so.dx || 0, so.dz || 1), 2.5, on && st < 1 ? .9 : 0, .5); } else swipe.visible = false;
    },
  };
}

// ---------------------------------------------------------------- the Taxi Driver: headlamps on the road, rubber on the brake
function createCab(scene, waves) {
  const beam = mark(scene, 'float g=abs(v.x)/(.18+.82*(v.y*.5+.5)); float f=v.y*.5+.5; a=smoothstep(1.,.35,g)*smoothstep(1.,.25,f)*smoothstep(0.,.06,f)*.62; c=mix(uC,vec3(1.,.98,.86),smoothstep(.5,0.,g));', {}, 3), spot = mark(scene, 'float w=.07; a=smoothstep(w,.01,abs(r-.92))*.9+smoothstep(w,.01,abs(r-mix(.92,.12,uT)))*.8+step(r,.92)*.16; float x=max(smoothstep(.09,.03,abs(v.x-v.y)),smoothstep(.09,.03,abs(v.x+v.y)))*step(r,.3); a=max(a,x*.8); a*=step(r,1.);', {}, 4);
  const lines = Array.from({ length: 4 }, () => ({ t: 1, m: mark(scene, 'float q=abs(abs(v.x)-.72); a=smoothstep(.24,.14,q)*smoothstep(-1.,-.5,v.y)*(1.-uT)*(.55+.45*smoothstep(.2,.35,abs(fract(v.y*9.)-.5))); c=mix(vec3(.05,.03,.08),vec3(1.,.55,.14),smoothstep(.1,.9,v.y)*(1.-uT));', {}, 3) })); let li = 0;
  const sign = solo(scene, (p) => { p.add(box(1.02, .4, .3, .1), { m: 'gloss', c: 0x2c2444 }); p.add(box(.9, .28, .32, .05), { m: 'glow', c: 0xffc23c, ao: 0 }); for (const s of [1, -1]) p.add(sph(.07, 9, 7), { m: 'glow', c: 0xff7c3c, p: [s * .58, .1, 0], ao: 0 }); });
  const bar = Array.from({ length: 8 }, () => solo(scene, (p) => p.add(box(.09, .2, .34, .02), { m: 'glow', c: 0x3c1c2c, ao: 0 })));
  return {
    clear() { beam.visible = spot.visible = sign.g.visible = false; for (const l of lines) { l.t = 1; l.m.visible = false; } for (const b of bar) b.g.visible = false; },
    event(e) {
      if (e.type === 'brake') { const o = lines[li++ % 4]; Object.assign(o, { t: 0, x: e.x - (e.dx || 0) * 1.5, z: e.z - (e.dz || 0) * 1.5, ry: Math.atan2(e.dx || 0, e.dz || 1) }); waves.fan(e.x, e.z, o.ry, 3.4, 1.5, 0xffd070, .3); }
      else if (e.type === 'faresLand') { waves.ring(e.x, e.z, e.radius, (e.meter || 0) >= 1 ? 0xffd030 : 0xffb060, .46); waves.ring(e.x, e.z, e.radius * .62, 0xffffff, .3); if ((e.meter || 0) >= 1) waves.ring(e.x, e.z, e.radius * 1.25, 0xfff0b0, .55); }
      else if (e.type === 'honk') { for (const q of [1, .74, .5]) waves.ring(e.x, e.z, e.radius * q, 0xffe48c, .3 + q * .16); } else if (e.type === 'getIn') waves.ring(e.x, e.z, 1.2, 0xffd880, .26); else if (e.type === 'meterFull') waves.ring(e.x, e.z, 2.2, 0xffd030, .42); else if (e.type === 'pullOff') waves.ring(e.x, e.z, 1.5, 0xfff0d0, .3); else if (e.type === 'beltHeld') { waves.ring(e.x, e.z, 2, 0xffffff, .34); waves.ring(e.x, e.z, 1.3, 0xffc860, .3); }
    },
    update(k, state, dt, time, on) {
      const p = state.player, go = on && k?.rolling, f = go ? Math.atan2(k.vx, k.vz) : p.facing || 0; beam.u.uC.value.set(0xffdf90); place(beam, p.x + S(f) * 3.9, p.z + C(f) * 3.9, f, 3.1, go ? .85 : on && state.fighting ? .4 : 0, .066); if (beam.visible) beam.scale.set(2.2, 1, 3.1);
      const o = on && k?.out?.[0]; spot.u.uC.value.set(o && o.meter >= 1 ? 0xffd030 : 0xffb050); spot.u.uT.value = o ? clamp(o.t, 0, 1) : 0; place(spot, o ? o.x : 0, o ? o.z : 0, 0, 2.2, o ? 1 : 0, .07);
      for (const l of lines) { if (l.t >= 1) { l.m.visible = false; continue; } l.t = Math.min(1, l.t + dt / 1.3); l.m.u.uT.value = l.t; place(l.m, l.x, l.z, l.ry, 1.3, on ? .9 : 0, .064); if (l.m.visible) l.m.scale.set(.78, 1, 1.9); }
      // The fare, counting up over the roof for as long as somebody is in the back.
      const n = k?.stuck?.length || 0, up = go && n > 0; sign.g.visible = !!up; const full = (k?.meter || 0) >= 1, y = 3.15 + S(time * 3) * .05, s = 1.1 + (full ? abs01(time) * .14 : 0); if (up) { sign.g.position.set(p.x, y, p.z); sign.g.rotation.set(-.5, 0, full ? S(time * 30) * .04 : 0); sign.g.scale.set(s * 1.1, s, s); }
      bar.forEach((b, i) => { b.g.visible = !!up; if (!up) return; b.g.position.set(p.x + (i - 3.5) * .112 * s, y, p.z); b.g.rotation.copy(sign.g.rotation); b.g.position.y += .02; b.g.position.z += .02; b.g.scale.setScalar(s * ((k.meter || 0) * 8 > i ? 1 : .001)); });
    },
  };
}
const abs01 = (t) => Math.abs(S(t * 9));

// ---------------------------------------------------------------- the Switchboard Operator: everybody on one line
function createCables(scene, waves) {
  const N = 12, SEG = 72, CO = [0xe8483c, 0x2cb4c8, 0xffb830, 0x8c5cd8], mats = CO.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: .42, emissive: c, emissiveIntensity: .28 })), ropes = Array.from({ length: N }, (_, i) => { const r = new Rope(SEG, mats[i % 4]); scene.add(r.mesh); return r; });
  const plugs = Array.from({ length: N }, (_, i) => solo(scene, (p) => { p.add(cyl(.1, .13, .34, 14), { m: 'gloss', c: CO[i % 4], p: [0, .3, 0] }); p.add(tor(.13, .03, 16, 6), { m: 'brass', c: 0xffd070, p: [0, .14, 0], r: [PI / 2, 0, 0] }); p.add(cyl(.05, .05, .2, 10), { m: 'brass', c: 0xffe6a8, p: [0, .02, 0] }); p.add(sph(.075, 10, 8), { m: 'brass', c: 0xffe6a8, p: [0, -.1, 0] }); }));
  const pulse = new THREE.InstancedMesh(new THREE.SphereGeometry(.5, 12, 9), new THREE.MeshBasicMaterial({ color: 0xfff2b0 }), N * 3); pulse.frustumCulled = false; pulse.visible = false; scene.add(pulse);
  const halo = Array.from({ length: N }, () => mark(scene, 'float g=atan(v.x,v.y); float w=.86+.05*sin(g*16.+uTime*20.)*uT; a=smoothstep(.10,.03,abs(r-w))*.8+uT*step(r,w)*.35; c=mix(uC,vec3(1.,.97,.8),uT);', {}, 4)); let call = 1;
  const path = (a, b, u, t, i, big) => { const sag = Math.min(1.1, .25 + Math.hypot(b.x - a.x, b.z - a.z) * .09) * (1 - big * .8), x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u; V.set(x, a.y + (b.y - a.y) * u - S(u * PI) * sag + big * S(u * PI * 7 + t * 40) * .12, z); return V; };
  return {
    clear() { for (const r of ropes) r.mesh.visible = false; for (const p of plugs) p.g.visible = false; for (const h of halo) h.visible = false; pulse.visible = false; call = 1; },
    event(e) {
      if (e.type === 'plug') { waves.ring(e.x, e.z, 1.2, e.full ? 0xffd030 : 0xffe0a0, .28); if (e.full) waves.ring(e.x, e.z, 2, 0xffffff, .34); }
      else if (e.type === 'call') { call = 0; waves.ring(e.x, e.z, 2.6 + (e.of || 1) * .35, 0xffe48c, .42); } else if (e.type === 'handset') waves.ring(e.x, e.z, e.radius, 0xffd8a0, .34); else if (e.type === 'unplug') waves.ring(e.x, e.z, .9, 0xc8d0e8, .22);
    },
    update(k, state, dt, time, on, doll, enemies) {
      const list = on ? (k?.line || []).slice(0, N) : [], p = state.player, f = p.facing || 0; call = Math.min(1, call + dt / .42); const z = 1 - call; let np = 0;
      for (const m of mats) m.emissiveIntensity = .28 + z * 1.6;
      const from = { x: p.x + S(f + 1.2) * .5, y: 1.1, z: p.z + C(f + 1.2) * .5 }; let a = from;
      for (let i = 0; i < N; i++) {
        const q = list[i], r = ropes[i], g = plugs[i], h = halo[i]; if (!q) { r.mesh.visible = g.g.visible = h.visible = false; continue; }
        const v = q.prop ? null : enemies?.get?.(q.uid)?.group?.position, b = { x: v?.x ?? q.x, y: (q.y || .8) + .55, z: v?.z ?? q.z }, w = smooth(0, 1, q.on ?? 1), len = Math.hypot(b.x - a.x, b.z - a.z), turns = Math.max(6, Math.min(17, len * 2.6)), dx = (b.x - a.x) / (len || 1), dz = (b.z - a.z) / (len || 1), n = SEG;
        for (let j = 0; j < n; j++) { const u = j / (n - 1), at = path(a, b, u * w, time, i, z), c = u * turns * TAU, cr = .13 * Math.min(1, u * 8, (1 - u) * 8); r.p[j * 3] = at.x - dz * S(c) * cr; r.p[j * 3 + 1] = at.y + C(c) * cr; r.p[j * 3 + 2] = at.z + dx * S(c) * cr; }
        r.skin(n, .042); path(a, b, w, time, i, z); g.g.visible = true; g.g.position.copy(V); g.g.rotation.set(S(time * 40 + i) * z * .3, i, .3); g.g.scale.setScalar(1.25 + z * .5); g.g.position.y -= .1;
        if (z > 0) for (let s = 0; s < 3; s++) { const u = clamp(call * 1.5 - s * .12, 0, 1); path(a, b, u, time, i, z); pulse.setMatrixAt(np++, M.compose(P.copy(V), Q.identity(), V.setScalar(.34 - s * .08))); }
        h.u.uC.value.setHex(CO[i % 4]).lerp(WARM, .45); h.u.uT.value = z; place(h, b.x, b.z, 0, q.prop ? .9 : 1.05, w * .95, .07); a = b;
      }
      pulse.count = np; pulse.visible = np > 0; if (np) pulse.instanceMatrix.needsUpdate = true;
    },
  };
}
const WARM = new THREE.Color(0xffe0a0);

export const SHIFT_KITS = { lines: createLines, dough: createDough, mop: createMop, cab: createCab, cables: createCables };
export const SHIFT_EVENTS = { lines: 'shapeClosed shapeBang lineBang sprayHit', dough: 'pin doughBurst golden batch', mop: 'mop shock floodWave fizz', cab: 'brake faresLand honk getIn meterFull pullOff beltHeld', cables: 'plug call handset unplug' };
