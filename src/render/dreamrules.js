// What the later dreams do to the arena, made visible: a turning page, a shaken globe, drowned keys and the last train.
// Anything that hurts is marked in the one reserved red, filling up as the blow comes, like every other telegraph.
import * as THREE from 'three';
import { U, HOSTILE, clamp, damp, lerp, smooth } from './shared.js';
import { Part, material, makeMaterial, box, cyl, sph, tor, lathe, ext, shape } from './build.js';

const PI = Math.PI, M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3();
const TONES = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const LEAD = { page: 1.8, keys: 1.3, train: 1.7 };

/** Marks half an arena (uKind 0) or a lane (uKind 1). uT fills from 0 to 1. */
export function mark(scene) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uKind: { value: 0 }, uS: { value: new THREE.Vector2(1, 1) }, uT: { value: 0 }, uA: { value: 0 }, uTime: U.uTime, uCol: { value: new THREE.Color(HOSTILE) } },
    vertexShader: 'varying vec2 v; void main(){ v=uv-.5; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform float uKind,uT,uA,uTime; uniform vec2 uS; uniform vec3 uCol;
      void main(){ vec2 p=v*uS; float e,f,sh=0.;
        if(uKind<.5){ float R=uS.x*.5; vec2 q=vec2(p.x,uS.y*.5-p.y); e=min(R-length(q),q.y); f=step(q.y,uT*R); sh=.34*smoothstep(0.,.5,uT); }
        else { e=min(uS.x*.5-abs(p.x),uS.y*.5-abs(p.y)); f=step(abs(p.x),uT*uS.x*.5); }
        if(e<0.) discard; float line=smoothstep(.17,.09,e), dash=smoothstep(.40,.0,e)*.35; float st=smoothstep(.44,.5,abs(fract((p.x+p.y)*.36-uTime*.35)-.5));
        float a=max(line*.95,.13+f*.16+st*.10+dash); vec3 c=mix(uCol,vec3(.10,.02,.07),sh*(1.-line)); a=max(a,sh*1.3*(1.-line)); gl_FragColor=vec4(c,a*uA);${TONES}}` }));
  m.renderOrder = 4; m.visible = false; scene.add(m); return m;
}

function pageTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#e9ddb8'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${i & 1 ? '150,120,70' : '255,250,225'},.06)`; g.beginPath(); g.arc(i * 197 % 1024, i * 131 % 512, 40 + i * 53 % 90, 0, 7); g.fill(); }
  const leaf = (x, y, a, l, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .32, -l * .5, 0, -l); g.quadraticCurveTo(-l * .32, -l * .5, 0, 0); g.fill(); g.restore(); };
  for (const [x, y, col] of [[250, 260, '#b47a86'], [770, 250, '#8f82a8']]) { g.strokeStyle = '#6a7a50'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 30, y + 120, x - 20, 490); g.stroke(); for (let i = 0; i < 4; i++) leaf(x + 10, y + 100 + i * 34, i & 1 ? 1.1 : -1.1, 84, '#7e9060'); for (let i = 0; i < 9; i++) leaf(x, y, i / 9 * 6.283, 100, col); g.fillStyle = '#d8b866'; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(90,70,60,.55)'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { g.beginPath(); for (let k = 0; k < 24; k++) g.lineTo(420 + k * 8, 150 + i * 34 + Math.sin(k * 1.7 + i) * 6); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function createDreamRules(scene) {
  const half = mark(scene), lanes = Array.from({ length: 4 }, () => mark(scene));
  for (const l of lanes) l.material.uniforms.uKind.value = 1;
  const show = (m, x, z, ry, sx, sz, t, a) => { const u = m.material.uniforms; m.visible = a > .01; if (!m.visible) return; m.position.set(x, .055, z); m.rotation.y = ry; m.scale.set(sx, 1, sz); u.uS.value.set(sx, sz); u.uT.value = t; u.uA.value = a; };

  // the page: hinged along the middle of the arena, curling as it falls. Built on first use.
  let page = null;
  const makePage = () => { const g = new THREE.PlaneGeometry(2, 1, 24, 12).translate(0, .5, 0), m = makeMaterial('paper'); m.vertexColors = false; m.map = pageTexture(); m.normalMap = null; m.transparent = true; m.depthWrite = false; m.needsUpdate = true; page = new THREE.Mesh(g, m); page.renderOrder = 8; page.castShadow = false; page.base = g.attributes.position.array.slice(); scene.add(page); };

  // ice: a cold gloss over the boards, and arrows of drift while the globe is shaken
  const ice = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, uniforms: { uTime: U.uTime, uK: { value: 0 }, uDrift: { value: 0 }, uR: { value: 14 }, uDir: { value: new THREE.Vector2(0, 1) }, uCam: U.uCam },
    vertexShader: 'varying vec2 v; varying vec3 w; void main(){ v=position.xz; vec4 q=modelMatrix*vec4(position,1.); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',
    fragmentShader: `varying vec2 v; varying vec3 w; uniform float uTime,uK,uDrift,uR; uniform vec2 uDir; uniform vec3 uCam;
      void main(){ vec3 e=normalize(uCam-w); float s=sin(w.x*.55+w.z*.9+e.x*7.)*.5+.5; float band=pow(s,14.)*.5+pow(sin(w.x*.31-w.z*.52+e.z*5.+2.)*.5+.5,22.)*.45; float tw=pow(max(0.,sin(w.x*17.3+sin(w.z*13.1)*3.)*sin(w.z*15.7+uTime*1.1+sin(w.x*11.)*2.)),26.); float r=length(v);
        float a=(.05+band*.26+tw*.7+smoothstep(.84,1.,r)*.30)*uK; vec2 n=vec2(-uDir.y,uDir.x); float u=dot(v,uDir)*uR, q=dot(v,n)*uR; float cx=abs(fract(q*.22+.5)-.5)*4.5; float ch=fract(u*.34-uTime*2.4+cx*.26); float ar=smoothstep(.15,.08,abs(ch-.5))*smoothstep(1.5,1.2,cx)*smoothstep(1.,.8,r);
        a=max(a,ar*.62*uDrift); if(a<.004) discard; gl_FragColor=vec4(vec3(.90,.96,1.),a);${TONES}}` })); ice.renderOrder = 2; ice.visible = false; scene.add(ice);

  // keys
  const kp = new Part(); kp.add(box(1, 1, 1, .02), { m: 'gloss', c: 0xf2ecd2, c2: 0x9fb8a8 }); kp.bake(); const keyM = makeMaterial('gloss'); keyM.transparent = true; keyM.opacity = .82;
  const keys = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(kp.meshes[0].geo, keyM); m.visible = false; m.castShadow = m.receiveShadow = true; scene.add(m); return m; });

  // the line: rails, sleepers, a lamp at each end, and what comes down it
  let line = null;
  function makeLine() {
    const rail = new Part(); for (const s of [1, -1]) { rail.add(box(.13, .12, 1, .03, 1), { m: 'steel', c: 0xd6d8d2, p: [s * .98, .12, 0] }); rail.add(box(.3, .05, 1, .02, 1), { m: 'steel', c: 0x5a5e5a, p: [s * .98, .05, 0] }); } rail.bake();
    const sl = new Part(); sl.add(box(3, .1, .42, .04, 1), { m: 'wood', c: 0x6a4a3a }); for (const s of [1, -1]) sl.add(sph(.07, 6, 5), { m: 'steel', c: 0xb8b8b0, p: [s * 1.25, .06, 0] }); sl.bake();
    const post = new Part(); post.add(cyl(.07, .1, 2.6, 8), { m: 'gloss', c: 0xeee2ba, p: [0, 1.1, 0] }); post.add(cyl(.42, .42, .26, 20), { m: 'steel', c: 0x33403a, p: [0, 2.6, 0], r: [PI / 2, 0, 0] }); post.add(cyl(.52, .52, .06, 20), { m: 'steel', c: 0x33403a, p: [0, 2.6, -.05], r: [PI / 2, 0, 0] }); post.bake();
    // the Stationmaster's turntable: a wheel sunk in the floor, with rollers, that carries the whole track round
    const tb = new Part(); for (const [R, w] of [[4.6, .1], [4.1, .05]]) tb.add(tor(R, w, 72, 8), { m: 'steel', c: 0x5a645e, p: [0, .04, 0], r: [PI / 2, 0, 0] }); for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * PI * 2; tb.add(cyl(.13, .13, .34, 12), { m: 'brass', c: 0xe0b860, p: [Math.cos(a) * 4.35, .08, Math.sin(a) * 4.35], r: [0, -a, PI / 2] }); } for (const s of [1, -1]) { tb.add(box(.22, .1, 7.9, .04, 1), { m: 'steel', c: 0x4c5a54, p: [s * 1.7, .06, 0] }); } tb.bake();
    // one for every arena, so that the track is already there when it comes into sight
    const tracks = Array.from({ length: 5 }, () => {
      const g = new THREE.Group(), rails = rail.spawn((k) => material(k)), table = tb.spawn((k) => material(k)), bulbM = new THREE.MeshBasicMaterial({ color: 0x3a1420 }), posts = []; g.add(rails, table); g.visible = false; scene.add(g);
      const sleepers = sl.meshes.map(({ kind, geo }) => { const m = new THREE.InstancedMesh(geo, material(kind), 48); m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; });
      for (let i = 0; i < 4; i++) { const p = post.spawn((k) => material(k)), b = new THREE.Mesh(new THREE.SphereGeometry(.31, 14, 10), bulbM); b.position.set(0, 2.6, .12); b.scale.z = .5; p.add(b); posts.push(p); g.add(p); }
      return { g, rails, table, sleepers, posts, bulbM, key: '', ry: 0, from: 0, to: 0, t: 1 };
    });
    const eng = new Part(), car = new Part(), GR = 0x4d6c5e, CRM = 0xe6d8ae, BR = 0xe0b860;
    const wheels = (k, zs, R = .42) => { for (const z of zs) for (const s of [1, -1]) { k.add(cyl(R, R, .16, 18), { m: 'steel', c: 0x8c3a34, p: [s * .98, R + .16, z], r: [0, 0, PI / 2] }); k.add(cyl(R * .4, R * .4, .2, 12), { m: 'brass', c: BR, p: [s * 1, R + .16, z], r: [0, 0, PI / 2] }); } };
    wheels(eng, [1.1, 0, -1.1], .5); eng.add(box(1.7, .3, 3.6, .06), { m: 'steel', c: 0x33403a, p: [0, .75, 0] }); eng.add(cyl(.72, .72, 2.2, 26), { m: 'gloss', c: GR, p: [0, 1.52, .55], r: [PI / 2, 0, 0] }); for (const z of [-.3, .5, 1.3]) eng.add(tor(.74, .05, 26, 6), { m: 'brass', c: BR, p: [0, 1.52, z] }); eng.add(cyl(.66, .7, .12, 26), { m: 'steel', c: 0x33403a, p: [0, 1.52, 1.7], r: [PI / 2, 0, 0] }); eng.add(sph(.26, 14, 10), { m: 'glow', c: 0xffe6a8, p: [0, 1.7, 1.78], s: [1, 1, .6], ao: 0 }); eng.add(lathe([[0, 0], [.2, 0], [.2, .6], [.36, .85], [.3, .9], [0, .85]], 18), { m: 'steel', c: 0x33403a, p: [0, 2.15, 1.2] }); eng.add(sph(.28, 14, 10), { m: 'brass', c: BR, p: [0, 2.25, .3] }); eng.add(box(1.7, 1.6, 1.2, .08), { m: 'gloss', c: GR, p: [0, 1.75, -1.15] }); eng.add(box(1.95, .14, 1.5, .06), { m: 'gloss', c: 0x33403a, p: [0, 2.62, -1.15] }); for (const s of [1, -1]) eng.add(box(.06, .6, .6, .02), { m: 'glow', c: 0xffcf80, p: [s * .86, 2.05, -1.15], ao: 0 }); eng.add(ext(shape([[-.95, 0], [.95, 0], [.6, .55], [-.6, .55]]), .3, .04), { m: 'steel', c: 0x8c3a34, p: [0, .22, 1.95], r: [-.35, 0, 0] });
    { const key = eng; key.add(cyl(.06, .06, .7, 8), { m: 'brass', c: BR, p: [1.15, 1.5, -.1], r: [0, 0, PI / 2] }); for (const s of [1, -1]) key.add(tor(.24, .07, 16, 6), { m: 'brass', c: BR, p: [1.55, 1.5 + s * .24, -.1], r: [0, PI / 2, 0] }); }
    wheels(car, [.85, -.85]); car.add(box(1.75, 1.5, 2.75, .1), { m: 'gloss', c: CRM, p: [0, 1.65, 0] }); car.add(box(1.78, .55, 2.78, .06), { m: 'gloss', c: GR, p: [0, 1.05, 0] }); car.add(box(1.95, .2, 2.95, .1), { m: 'gloss', c: 0x33403a, p: [0, 2.48, 0] }); for (const s of [1, -1]) for (const z of [-.9, 0, .9]) car.add(box(.06, .55, .55, .02), { m: 'glow', c: 0xffcf80, p: [s * .88, 1.8, z], ao: 0 });
    eng.bake(); car.bake(); const train = [eng, car, car].map((p) => { const o = p.spawn((k) => material(k)); o.visible = false; scene.add(o); return o; });
    line = { tracks, train };
  }
  const RED = new THREE.Color(HOSTILE), DULL = new THREE.Color(0x4a2028);
  let st = { page: 0, fall: 0, lift: 9, ice: 0, drift: 0, warnT: 0, key: 9, shake: 0 };
  return {
    /** How hard the globe is being shaken, for the lens and the snow. */
    get shake() { return st.shake; },
    /** Make the moving pieces ahead of time so the first warning does not stutter. */
    warm(id) { if (id === 'page' && !page) { makePage(); page.visible = false; } if (id === 'train' && !line) makeLine(); },
    clear() { half.visible = ice.visible = false; for (const l of lanes) l.visible = false; for (const k of keys) k.visible = false; if (page) page.visible = false; if (line) { for (const T of line.tracks) { T.g.visible = false; T.key = ''; } for (const t of line.train) t.visible = false; } st = { page: 0, fall: 0, lift: 9, ice: 0, drift: 0, warnT: 0, key: 9, shake: 0 }; },
    update(state, dt, time) {
      const r = state.rule || {}, id = r.id, a = state.layout.arenas[state.arena] || state.layout.arenas[0], run = state.phase === 'playing' ? dt : 0;
      st.warnT = r.warn ? st.warnT + run : r.active ? st.warnT : 0; const t = clamp(st.warnT / (LEAD[id] || 1), 0, 1);

      if (id === 'page' || (page && page.visible)) {
        const ry = Math.atan2(r.dx, r.dz), R = r.radius || a.radius, on = id === 'page' && r.active, warn = id === 'page' && r.warn; st.page = damp(st.page, warn || on ? 1 : 0, warn ? 10 : 7, dt);
        if (warn || on || !half.visible) st.ry = warn || on ? ry : st.ry; if (warn || on) { st.x = r.x; st.z = r.z; st.R = R; }
        const X = Math.sin(st.ry || 0), Z = Math.cos(st.ry || 0), RR = st.R || R; show(half, (st.x || 0) + X * RR / 2, (st.z || 0) + Z * RR / 2, st.ry || 0, RR * 2, RR, on ? 1 : t, st.page);
        if ((warn || on) && !page) makePage(); st.lift = warn || on ? 0 : st.lift + dt; const left = (1 - t) * LEAD.page, fall = on ? 1 : warn ? smooth(.42, 0, left) ** 1.6 : 1;
        if (page) { const gone = clamp(st.lift / .75, 0, 1); page.visible = (warn || on || gone < 1) && st.x !== undefined; if (page.visible) { const lift = smooth(0, 1, gone), ang = lerp(lerp(1.75 + Math.sin(time * 2) * .05, 0, fall), 1.9, lift), pp = page.geometry.attributes.position, b = page.base; for (let i = 0; i < pp.count; i++) { const v = b[i * 3 + 1], bend = ang + Math.sin(v * 2.6) * .34 * (1 - fall + lift) + .02; pp.setXYZ(i, b[i * 3] * Math.sqrt(Math.max(.02, 1 - v * v * .96)), Math.sin(bend) * v + .012, Math.cos(bend) * v); } pp.needsUpdate = true; page.geometry.computeVertexNormals(); page.position.set(st.x, .06, st.z); page.rotation.y = st.ry; page.scale.setScalar(RR); page.material.opacity = (on ? .62 : lerp(.16, .5, fall)) * (1 - lift) * st.page ** .3; } }
      } else half.visible = false;

      st.ice = damp(st.ice, id === 'ice' ? 1 : 0, 3, dt); st.drift = damp(st.drift, id === 'ice' && (r.warn || r.shaking) ? (r.shaking ? 1 : .55) : 0, 8, dt); st.shake = damp(st.shake, id === 'ice' && r.shaking ? 1 : id === 'ice' && r.warn ? .3 : 0, 5, dt);
      ice.visible = st.ice > .01; if (ice.visible) { const u = ice.material.uniforms; ice.position.set(a.x, .03, a.z); ice.scale.setScalar(a.radius); u.uR.value = a.radius; u.uK.value = st.ice; u.uDrift.value = st.drift; if (r.dx || r.dz) u.uDir.value.set(r.dx, r.dz); }

      const L = id === 'keys' && r.lanes ? r.lanes : []; if (L.length && (r.warn || r.active)) { st.lanes = L.map((l) => ({ ...l })); st.key = r.active ? Math.min(st.key, 0) : -1; } if (r.active && id === 'keys') { if (st.key < 0) st.key = 0; } if (st.key >= 0) st.key += dt;
      lanes.forEach((m, i) => { const l = st.lanes?.[i], live = l && (r.warn || r.active) && L.length, k = keys[i]; if (!l || (id !== 'train' && !live && st.key > .9)) { if (id !== 'train' || i) m.visible = false; k.visible = false; return; } const len = Math.hypot(l.x2 - l.x, l.z2 - l.z), ry = Math.atan2(l.x2 - l.x, l.z2 - l.z), x = (l.x + l.x2) / 2, z = (l.z + l.z2) / 2; show(m, x, z, ry, l.width, len, r.active ? 1 : t, live ? 1 : clamp(1 - st.key * 3, 0, 1)); const q = st.key < 0 ? 0 : smooth(0, .09, st.key) * (1 - smooth(.3, .85, st.key)), tremble = 0; k.visible = q > .01; if (k.visible) { k.position.set(x, q * .72 - .5, z); k.rotation.y = ry; k.scale.set(l.width * .93, 1, len * .985); } });

      const arenas = state.layout.arenas; if (!line && arenas.some((q) => q.lay?.id === 'train')) makeLine();
      if (line) line.tracks.forEach((T, i) => {
        const q = arenas[i], L = q?.lay?.id === 'train' ? q.lay : null; T.g.visible = !!L; if (!L) { T.key = ''; return; }
        const len = (q.radius + 5) * 2, want = Math.PI / 2 - L.ang, key = `${state.layoutId}.${i}`;
        if (key !== T.key) {
          T.key = key; T.ry = T.from = T.to = want; T.t = 1; T.rails.scale.z = len; T.table.visible = !L.off; const n = Math.min(48, Math.round(len / .95));
          for (const m of T.sleepers) { m.count = n; for (let k = 0; k < n; k++) m.setMatrixAt(k, M.makeTranslation(0, .03, ((k + .5) / n - .5) * len)); m.instanceMatrix.needsUpdate = true; } T.posts.forEach((p, k) => p.position.set((k & 1 ? 1 : -1) * 2.1, 0, (k < 2 ? .5 : -.5) * (len - 5)));
        }
        // A track is the same both ways round, so it takes the short way. It lifts, swings over, runs a little too far and drops into place.
        if (Math.abs(Math.sin(want - T.to)) > .002) { T.from = T.ry; T.to = T.ry + Math.atan(Math.tan(want - T.ry)); T.t = 0; }
        T.t = Math.min(1, T.t + run / 1.05); const u = T.t, e = u >= 1 ? 1 : 1 - Math.pow(1 - smooth(0, .92, u), 2) + Math.sin(clamp((u - .6) / .4, 0, 1) * Math.PI) * .035; T.ry = T.from + (T.to - T.from) * e;
        T.g.position.set(q.x - Math.sin(L.ang) * L.off, .02 + Math.sin(Math.min(1, u * 1.08) * Math.PI) * .32 * (u < 1 ? 1 : 0), q.z + Math.cos(L.ang) * L.off); T.g.rotation.y = T.ry; for (const p of T.posts) p.rotation.y = -T.ry;
        const hot = i === state.arena && id === 'train' && (r.warn || r.active), bl = hot ? (Math.sin(time * 15) > -.2 ? 1 : .15) : 0; T.bulbM.color.copy(DULL).lerp(RED, bl).multiplyScalar(1 + bl * .5);
      });
      if (id === 'train' && r.width) {
        const len = Math.hypot(r.x2 - r.x, r.z2 - r.z), ry = Math.atan2(r.x2 - r.x, r.z2 - r.z), hot = r.warn || r.active;
        show(lanes[0], (a.x * 0 + r.x + r.x2) / 2, (r.z + r.z2) / 2, ry, r.width, len - 9.4, r.active ? 1 : t, damp(lanes[0].visible ? lanes[0].material.uniforms.uA.value : 0, hot ? 1 : 0, 9, dt));
        const front = (r.u || 0) * (len + 9), ux = (r.x2 - r.x) / len, uz = (r.z2 - r.z) / len; line.train.forEach((o, i) => { const at = front - 1.9 - i * 3.1, vis = r.active && at > -1 && at < len + 1; o.visible = vis; if (!vis) return; const e = smooth(-1, 2, at) * smooth(len + 1, len - 2, at); o.position.set(r.x + ux * at, .12 + Math.abs(Math.sin(time * 24 + i)) * .05, r.z + uz * at); o.rotation.set(0, ry, Math.sin(time * 31 + i * 2) * .02); o.scale.setScalar(Math.max(.02, e)); });
      } else if (line) { for (const o of line.train) o.visible = false; if (!st.lanes) lanes[0].visible = false; }
    },
  };
}
