// The menu is a place: the shelf under the window in the old house, on the last night. All the toys are here.
// It has its own scene, lights and camera, and borrows the lens, the post chain and the dolls from the game.
import * as THREE from 'three';
import { Part, material, box, sph, cyl, tor, lathe, tube, ext, shape } from './build.js';
import { U, clamp, damp, lerp, smooth, rng } from './shared.js';
import { DEMO_TIME, createDoll } from './dolls.js';
import { DOLLS, NEEDLES } from '../sim/defs.js';

const PI = Math.PI, S = Math.sin, C = Math.cos;
const IDS = Object.keys(DOLLS), FOV = 30;
const MIDDLE = 2.5, STEP = 2.7; // where the row stands, and the room between two toys
const firstTool = (kit) => Object.values(NEEDLES).find((n) => (n.kit ?? 'sew') === kit).id;
const storyOf = (id) => DOLLS[id].story ?? 'night', castOf = (story) => IDS.filter((id) => storyOf(id) === story);
const rowX = (i, n) => MIDDLE + (i - (n - 1) / 2) * STEP;
// In the menu they sit close together: the chosen one in front, the rest where there is room.
const FRONT = [3.5, 1.5, 0], SEATS = [[2.35, .3, 0], [5.35, 0, 0], [4.3, -4.25, 1.13], [1.1, -.9, 0], [7.1, -1, 0], [-.3, .2, 0]]; // x, z, height: one has climbed onto the sill
// Squares of the quilt runner, one for each memory there is to find.
const CLOTHS = [0x8c3a44, 0x7d4c58, 0x8a5c34, 0x2f6064, 0x4a7488, 0x7a5040, 0x6a84a0, 0x506488, 0x7c6c3e, 0x5a5e90, 0x6c4a66];

const SKY = /* glsl */`
  varying vec2 v; uniform float uTime;
  float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  float hill(float x,float a,float b,float c){ return a+b*sin(x*c)+b*.45*sin(x*c*2.3+1.7); }
  void main(){
    vec2 p=v; // about -1.6..1.6 across, 0..1 up
    vec3 c=mix(vec3(.115,.14,.29),vec3(.02,.032,.105),smoothstep(.12,.7,p.y));
    c+=vec3(.13,.075,.075)*exp(-max(p.y-.2,0.)*11.);
    vec2 g=floor(p*46.),f=fract(p*46.)-.5; float h=hash(g);
    if(h>.93){ vec2 o=vec2(hash(g+3.),hash(g+7.))*.5-.25; c+=vec3(.85,.9,1.)*smoothstep(.12,.0,length(f-o))*(.45+.4*sin(uTime*(.6+h)+h*90.))*smoothstep(.25,.5,p.y); }
    vec2 m=p-vec2(.3,.365); float r=length(m);
    float disc=smoothstep(.083,.078,r); vec3 moon=vec3(.98,.92,.76)*(.86+.14*smoothstep(.03,.05,length(m-vec2(-.02,.02)))-.1*smoothstep(.026,.01,length(m-vec2(.03,-.025))));
    c=mix(c,moon,disc); c+=vec3(.24,.24,.27)*exp(-r*7.)*.8;
    float cl=sin(p.x*3.+uTime*.018)*.5+sin(p.x*6.7-uTime*.011+p.y*9.)*.3+sin(p.y*23.+p.x*2.)*.35; c=mix(c,vec3(.13,.15,.25),smoothstep(.35,1.1,cl)*.4*(1.-disc*.6));
    float h1=hill(p.x,.265,.024,3.1); if(p.y<h1) c=vec3(.032,.042,.09);
    // the night train, every now and then
    float y=.212, len=.62, t=mod(uTime*.055,3.4)*1.7-2.6; float q=p.x-t;
    if(p.y<h1&&abs(p.y-y)<.011&&q>0.&&q<len){ float w=fract(q*20.); c=mix(vec3(.02,.02,.05),vec3(1.25,.8,.36),step(.28,w)*step(w,.82)*step(abs(p.y-y-.001),.005)); }
    float h2=hill(p.x+4.,.165,.018,4.3); if(p.y<h2) c=vec3(.014,.018,.044);
    vec2 k=floor(p*vec2(34.,60.)); vec2 w=fract(p*vec2(34.,60.)); if(p.y<h2-.012&&hash(k+11.)>.9&&w.x>.35&&w.x<.6&&w.y>.3&&w.y<.7) c+=vec3(1.,.62,.28)*.75;
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

function furniture(root) {
  const W = 0x6b4634, W2 = 0x4b3028, P = 0xd8cdbb, r = rng('room');
  // the shelf
  root.add(box(36, .7, 8.6, .16, 3), { m: 'wood', c: W, c2: W2, p: [MIDDLE, -.36, -.6] });
  root.add(box(36, 1.3, .5, .1, 2), { m: 'wood', c: W2, c2: 0x35211e, p: [MIDDLE, -1.25, 3.1] });
  for (let i = -8; i <= 8; i++) root.add(sph(.13, 12, 9), { m: 'brass', c: 0xb78a4a, p: [MIDDLE + i * 2, -1.25, 3.4] });
  // the wall, with an old striped paper, and a rail
  for (const [w, h, x, y] of [[15.8, 22, MIDDLE - 14.2, 8.5], [15.8, 22, MIDDLE + 14.2, 8.5], [12.8, 4, MIDDLE, -.8], [12.8, 10, MIDDLE, 14.6]]) root.add(box(w, h, .3, .02, 1), { m: 'paper', c: 0x5e6284, p: [x, y, -5.4] });
  for (let i = -14; i <= 14; i++) { const x = MIDDLE + i * 1.5; if (Math.abs(x - MIDDLE) > 7.4) root.add(box(.34, 22, .04, .01, 1), { m: 'paper', c: 0x50547a, p: [x, 8.5, -5.23] }); }
  root.add(box(44, .5, .4, .08, 2), { m: 'wood', c: 0x7e6a68, p: [MIDDLE, .55, -5.05] });
  // window: a frame with six panes, and its sill
  const X0 = MIDDLE - 6.4, X1 = MIDDLE + 6.4, Y0 = 1.25, Y1 = 9.6;
  for (const [w, h, x, y] of [[13.5, .55, MIDDLE, Y0], [13.5, .55, MIDDLE, Y1], [.55, 8.6, X0, 5.4], [.55, 8.6, X1, 5.4]]) root.add(box(w, h, .7, .1, 2), { m: 'wood', c: P, c2: 0xb6a99a, p: [x, y, -5] });
  for (const x of [MIDDLE - 2.15, MIDDLE + 2.15]) root.add(box(.24, 8.2, .34, .06, 2), { m: 'wood', c: P, p: [x, 5.4, -5] });
  root.add(box(12.6, .22, .3, .06, 2), { m: 'wood', c: P, p: [MIDDLE, 6.6, -5] });
  root.add(box(14.2, .28, 1.5, .1, 2), { m: 'wood', c: P, c2: 0xa99a8c, p: [MIDDLE, .98, -4.7] });
  // curtain rail
  root.add(cyl(.11, .11, 19, 12), { m: 'brass', c: 0xb78a4a, p: [MIDDLE, 10.6, -3.6], r: [0, 0, PI / 2] });
  // what is left on the shelf: books, a tin of buttons, thread, and boxes already tied up
  let y = 0; for (const [w, h, d, c, a] of [[2.5, .42, 1.8, 0x7c3a40, .1], [2.2, .36, 1.6, 0x3f5a6c, -.12], [2, .3, 1.5, 0x8a7440, .22]]) { root.add(box(w, h, d, .05, 2), { m: 'cloth', c, p: [-9.6, y + h / 2, -2.3], r: [0, a, 0] }); root.add(box(w - .14, h - .1, d, .02, 1), { m: 'paper', c: 0xe6dabf, p: [-9.6 + .1, y + h / 2, -2.25], r: [0, a, 0] }); y += h; }
  for (const [x, z, k, a] of [[13.9, -2.6, 1.25, .16], [16.6, -1.9, 1.05, -.2], [14.3, -2.7, .8, -.12]]) { const up = k === .8 ? 2.25 : 0, h = 1.8 * k; root.add(box(2.5 * k, h, 2 * k, .04, 2), { m: 'paper', c: 0xa98660, c2: 0x8a6a4a, p: [x, up + h / 2, z], r: [0, a, 0] }); root.add(box(2.54 * k, h + .03, .07, .02, 1), { m: 'thread', c: 0xe8dcc0, p: [x, up + h / 2, z], r: [0, a, 0] }); root.add(box(.07, h + .03, 2.04 * k, .02, 1), { m: 'thread', c: 0xe8dcc0, p: [x, up + h / 2, z], r: [0, a, 0] }); }
  root.add(cyl(.85, .85, .7, 30), { m: 'brass', c: 0x7e9aa0, p: [-9.3, .35, .9] }); root.add(cyl(.9, .9, .16, 30), { m: 'brass', c: 0xa8c0c0, p: [-8.7, .1, 2.2], r: [.08, 0, .06] });
  for (let i = 0; i < 9; i++) { const a = i * 2.4, q = .15 + (i % 3) * .22; root.button(.17 + r() * .1, { p: [-9.3 + C(a) * q, .68 + r() * .12, .9 + S(a) * q], r: [r() - .5, 0, r() - .5], c: [0xe9dcc0, 0xc98a3f, 0xa45a60, 0x5f86a0][i % 4], seg: 14 }); }
  for (const [x, z, c] of [[13.1, 1.1, 0xf08a2c], [-7.9, -1.6, 0x8c3a44], [14.1, 2, 0x4a7488]]) { root.add(cyl(.36, .36, .74, 22), { m: 'thread', c, p: [x, .46, z] }); for (const q of [.06, .87]) root.add(cyl(.46, .46, .11, 22), { m: 'wood', c: 0xc79a68, p: [x, q, z] }); }
  // two sisters, in a frame
  root.add(box(1.9, 2.3, .18, .06, 2), { m: 'wood', c: 0x8c6238, p: [10.6, 1.2, -2.7], r: [-.16, -.22, 0] }); root.add(box(1.5, 1.9, .2, .02, 1), { m: 'paper', c: 0xe9dcc0, p: [10.6, 1.2, -2.68], r: [-.16, -.22, 0] });
  const pic = root.part('photo', [10.6, 1.2, -2.58], [-.16, -.22, 0]); for (const [x, h, c] of [[-.28, .8, 0x4a5f86], [.3, .6, 0xa45a60]]) { pic.add(ext(shape([[-.28, -.7], [.28, -.7], [.13, -.7 + h], [-.13, -.7 + h]]), .02, 0), { m: 'cloth', c, p: [x, 0, .04] }); pic.add(sph(.17, 14, 10), { m: 'felt', c: 0xf0dcc0, p: [x, -.7 + h + .14, .05], s: [1, 1, .25] }); pic.add(sph(.19, 14, 10), { m: 'felt', c: 0x5c3a34, p: [x, -.7 + h + .2, .03], s: [1, .9, .2] }); }
}
function curtain(side) {
  const g = new THREE.PlaneGeometry(4, 11.4, 44, 20), p = g.attributes.position; g.translate(0, 5.1, 0);
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 2 * side, y = p.getY(i), tie = Math.exp(-((y - 3.4) ** 2) / 3.2), w = lerp(1, .42, tie), x = side * (1.7 + (u - 1) * 1.9 * w + 1.9 * (1 - w) * .3); p.setXYZ(i, x, y, S(u * 15) * .24 * w + S(u * 7 + y * .3) * .1); }
  g.computeVertexNormals(); const n = p.count, col = new Float32Array(n * 3), a = new THREE.Color(0x7a3a48), b = new THREE.Color(0x54283a), c = new THREE.Color(); for (let i = 0; i < n; i++) { c.copy(b).lerp(a, clamp(p.getZ(i) * 2 + .6, 0, 1)); col.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const uv = g.attributes.uv; for (let i = 0; i < n; i++) uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 10); return g;
}

export function createRoom({ environment, needle }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, .5, 120), mats = (k) => material(k);
  scene.environment = environment; scene.environmentIntensity = .1;
  const root = new Part('room'); furniture(root); root.bake(); scene.add(root.spawn(mats));
  const drapes = [-1, 1].map((s) => { const m = new THREE.Mesh(curtain(s), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95, side: THREE.DoubleSide })); m.position.set(MIDDLE + s * 5.6, .2, -3.5); m.receiveShadow = true; scene.add(m); return m; });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(64, 20), new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime }, vertexShader: 'varying vec2 v; void main(){ v=vec2((uv.x-.5)*3.2,uv.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: SKY }));
  sky.position.set(MIDDLE, 8, -22); scene.add(sky);

  // the lamp: brass foot, cloth shade
  const lampPart = new Part('lamp'); lampPart.add(lathe([[0, 0], [.72, 0], [.74, .1], [.5, .2], [.16, .32], [.12, .7], [.24, 1], [.24, 1.3], [.1, 1.6], [.08, 2.5], [0, 2.5]], 28), { m: 'brass', c: 0xc79a52 }); lampPart.add(tube([[.4, 2.2, .3], [.42, 1.8, .32], [.38, 1.5, .3]], .015, 8, 5), { m: 'thread', c: 0xf0dcc0 }); lampPart.bake();
  const lamp = lampPart.spawn(mats); lamp.position.set(-1.7, 0, -1.7); lamp.scale.setScalar(1.12);
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0xd9b98a, roughness: .95, side: THREE.DoubleSide, emissive: 0xff9a45, emissiveIntensity: 0 });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(.75, 1.35, 1.5, 36, 1, true), shadeMat); shade.position.y = 2.75; lamp.add(shade);
  for (const [r, y] of [[1.36, 2], [.76, 3.5]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, .035, 6, 40), new THREE.MeshStandardMaterial({ color: 0x8c3a44, roughness: .9 })); t.rotation.x = PI / 2; t.position.y = y; lamp.add(t); }
  scene.add(lamp);
  const glow = new THREE.PointLight(0xffb066, 0, 26, 1.6); glow.position.set(-1.7, 3.4, -1); scene.add(glow);
  const key = new THREE.SpotLight(0xffd2a0, 0, 40, .5, .75, 1.1); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.camera.near = 3; key.shadow.camera.far = 30; scene.add(key, key.target);
  const moon = new THREE.DirectionalLight(0x9fb6ff, .5); moon.position.set(6, 9, -9); scene.add(moon);
  const sill = new THREE.HemisphereLight(0x7c8cd0, 0x3a2430, .3); scene.add(sill);

  // dust, turning over in the lamplight
  const N = 70, dg = new THREE.BufferGeometry(), dp = new Float32Array(N * 3), r = rng('dust'); for (let i = 0; i < N; i++) dp.set([MIDDLE + (r() - .5) * 18, r() * 7, -2 + r() * 6], i * 3); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  const dustMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uRes: U.uRes, uA: { value: 0 } }, vertexShader: 'uniform float uTime; uniform vec2 uRes; varying float a; void main(){ vec3 p=position; float h=fract(p.x*7.3+p.z*3.1); p.y=mod(p.y+uTime*(.05+h*.07),7.); p.x+=sin(uTime*.2+h*40.)*.5; vec4 m=modelViewMatrix*vec4(p,1.); a=(.3+.7*h)*smoothstep(0.,1.,p.y)*smoothstep(7.,5.,p.y); gl_PointSize=uRes.y*.045*(.5+h)/-m.z; gl_Position=projectionMatrix*m; }', fragmentShader: 'varying float a; uniform float uA; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,.72,.4)*smoothstep(.5,0.,d)*a*uA,1.); }' });
  const dust = new THREE.Points(dg, dustMat); dust.frustumCulled = false; scene.add(dust);

  // the quilt under them: a square is dyed for each memory found
  const squares = CLOTHS.map((_, i) => {
    const q = new Part('sq'), w = 1.86; q.add(box(w, .1, 4.6, .05, 2), { m: 'cloth', c: 0xffffff, ao: .1 }); q.bake(); const m = q.spawn(() => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: material('cloth').map, normalMap: material('cloth').normalMap }));
    m.position.set(MIDDLE + (i - (CLOTHS.length - 1) / 2) * w, .02, -.2); m.rotation.y = S(i * 7) * .012; scene.add(m); return m.children[0].material;
  });
  const seams = new Part('seams'); for (let i = 0; i <= CLOTHS.length; i++) { const x = MIDDLE + (i - CLOTHS.length / 2) * 1.86; seams.stitch([[x + .07, .075, -2.4], [x + .07, .075, 2]], 18, { len: .1, w: .017 }); } for (const z of [-2.35, 1.95]) seams.stitch([[MIDDLE - 10.2, .075, z], [MIDDLE + 10.2, .075, z]], 80, { len: .1, w: .017 }); seams.bake(); scene.add(seams.spawn(mats));

  // ---- the toys
  const toys = IDS.map((id) => {
    const story = storyOf(id), cast = castOf(story), i = cast.indexOf(id), n = cast.length;
    const doll = createDoll(scene, id); doll.holdNeedle(needle);
    const kit = DOLLS[id].kit ?? 'sew';
    const player = { x: 0, z: 0, y: 0, vx: 0, vz: 0, aimX: .35, aimZ: 1, facing: 0, moving: false, dashing: false, invuln: 0 };
    return { id, i, n, story, kit, doll, pos: new THREE.Vector3(SEATS[0][0], 0, SEATS[0][1]), hop: 1, from: new THREE.Vector3(), to: new THREE.Vector3(0, -1, 0), act: 0, wait: 2, glance: 0, dark: 1, head: new THREE.Vector3(),
      state: { phase: 'won', dollId: id, kitId: kit, needleId: '', player, kit: null, needle: { active: false }, thread: null, rule: null, seat: true, room: true } };
  });

  // ---- each shows, for a moment, how it fights
  const BEAR = 1.02; // how big he is when he is curled up
  function perform(t, dt) {
    const s = t.state, k = t.act; s.kit = null; s.demo = null; s.needle.active = false; t.slide = 0; t.face = null;
    if (k > DEMO_TIME[t.kit]) { t.act = 0; t.wait = 4.5 + (t.i * 1.7) % 3; return; }
    s.demo = { k };
    if (t.kit === 'guard') t.face = -.55 * smooth(0, .3, k) * (1 - smooth(2.1, 2.6, k));
    else if (t.kit === 'beam') t.flare = -.6 * smooth(.1, .6, k) * (1 - smooth(.95, 1.05, k)) + 1.3 * smooth(1, 1.12, k) * (1 - smooth(1.4, 2.3, k));
    else if (t.kit === 'roll') { // to one side, right across to the other, and back
      const q = clamp((k - .12) / 1.5, 0, 1), e = q * q * (3 - 2 * q); t.slide = S(e * PI * 2) * .85; if (k < 1.66) { t.face = PI / 2; if (k > .1) s.kit = { rolling: true, size: BEAR, spin: t.slide / BEAR + smooth(.1, .3, k) * PI * 2, blocks: 0 }; }
    }
  }

  let view = { screen: 'title', story: 'night', doll: 'cloth', needle: 'darner', open: new Set(['cloth']), memories: 0, total: CLOTHS.length }, light = 0, clock = 0, left = 0, first = true, hover = null;
  const pointer = { x: 0, y: 0, on: false }, cam = new THREE.Vector3(), look = new THREE.Vector3(), gc = new THREE.Vector3(), gl = new THREE.Vector3(), v = new THREE.Vector3(), lit = new THREE.Vector3(FRONT[0], 0, FRONT[1]);

  function shot(aspect) {
    const tall = aspect < 1.15, wide = clamp((aspect - 1.15) / .45, 0, 1), sway = S(clock * .21), sway2 = S(clock * .16 + 1), k = view.screen;
    if (k === 'title') { gc.set(3.2 + sway * .5, 3.1 + sway2 * .15, 20.5 - Math.min(clock, 9) * .12); gl.set(3.1, 3.55, 0); if (tall) gc.z += 7; }
    else if (k === 'menu') { const side = lerp(0, 2.3, wide); gc.set(1.6 - side + sway * .35 + pointer.x * .3, 3.9 + sway2 * .15 - pointer.y * .15, 16.2); gl.set(3.6 - side, 2.55, 0); if (tall) { gc.set(3.5, 4.6, 24); gl.set(3.5, -1.6, 0); } }
    else { const t = toys.find((q) => q.id === view.doll), x = t ? rowX(t.i, t.n) : MIDDLE, side = lerp(0, .35, wide); gc.set(x - side + sway * .16 + pointer.x * .14, 2.45 + sway2 * .06, 11.2); gl.set(x - side, 1.42, 0); if (tall) { gc.set(x, 3.1, 14.5); gl.set(x, -.75, 0); } if (k === 'leave') { gc.z += .6; gl.y -= .3; } }
  }

  function update(dt, time) {
    clock += dt; if (view.screen === 'leave') left += dt;
    U.uTop.value.set(0x2a3052); U.uMid.value.set(0x1a1c36); U.uBot.value.set(0x0c0a18); U.uGlow.value.set(0); U.uFog.value.set(60, 140, -20, -60); U.uDark.value = U.uCold.value = U.uSea.value = 0; U.uSpot.value.w = U.uSet.value.w = 0;
    shot(camera.aspect);
    if (first) { cam.copy(gc); look.copy(gl); } else for (const q of ['x', 'y', 'z']) { const s = view.screen === 'pick' ? 4.2 : 1.9; cam[q] = damp(cam[q], gc[q], s, dt); look[q] = damp(look[q], gl[q], s, dt); }
    camera.position.copy(cam); camera.lookAt(look); camera.updateMatrixWorld(); U.uCam.value.copy(cam);

    const on = view.screen === 'title' ? 0 : view.screen === 'leave' ? 1 - smooth(.45, .75, left) : 1; light = on > light ? damp(light, on, 3.4, dt) : view.screen === 'leave' ? on : damp(light, on, 4, dt);
    const flick = 1 + S(time * 9) * .012 + S(time * 5.3) * .012, picking = view.screen === 'pick' || view.screen === 'leave';
    let n = 0; const chosen = toys.find((t) => t.id === view.doll) ?? toys[0];
    for (const t of toys) {
      // only those of the story that is open are on the shelf
      if (t.story !== view.story) { t.doll.group.visible = false; t.away = true; continue; }
      if (t.away) { t.away = false; t.doll.group.visible = true; t.hop = 1; t.to.set(0, -1, 0); t.fresh = true; }
      const mine = t === chosen, open = view.open.has(t.id), s = t.state, p = s.player;
      if (picking) v.set(rowX(t.i, t.n), 0, mine ? 1.15 : -.75); else { const q = mine ? FRONT : SEATS[n++ % SEATS.length]; v.set(q[0], q[2], q[1]); }
      if (v.distanceToSquared(t.to) > .001) { t.to.copy(v); if (first || t.fresh) { t.fresh = false; t.pos.copy(v); t.hop = 1; } else { t.from.copy(t.pos); t.hop = 0; t.span = .34 + Math.min(.4, t.pos.distanceTo(v) * .05); } }
      const going = t.hop < 1; if (going) { t.hop = Math.min(1, t.hop + dt / t.span); t.pos.lerpVectors(t.from, t.to, smooth(0, 1, t.hop)); p.y = S(t.hop * PI) * (.35 + t.from.distanceTo(t.to) * .09); } else p.y = 0;
      const awake = view.screen !== 'title' && ((mine && open) || going || hover === t.id && open);
      s.phase = awake ? 'playing' : 'won'; if (mine) s.needleId = view.needle; else if (!s.needleId) s.needleId = firstTool(t.kit);
      // everyone turns a little towards the hand that points at them
      const turn = Math.atan2(pointer.wx - t.pos.x, 7) * (pointer.on && view.screen !== 'title' ? .7 : 0); t.glance = damp(t.glance, clamp(turn, -.7, .7) + (picking && !mine ? clamp((chosen.pos.x - t.pos.x) * .16, -.6, .6) : S(t.i * 2.1) * .12), 4, dt); p.facing = t.glance;
      if (view.screen === 'leave' && mine) { // over the edge, and into the night
        s.phase = 'playing'; s.kit = s.demo = null; const q = clamp(left / .85, 0, 1); p.moving = q < .4; p.vz = q < .4 ? 7 : 0; p.dashing = q > .4; p.dashX = 0; t.pos.set(rowX(t.i, t.n), 0, lerp(1.15, 6.2, q * q)); p.y = q < .4 ? 0 : S((q - .4) / .6 * PI * .72) * 1.5 - Math.max(0, q - .75) * 6; p.facing = 0;
      } else { p.moving = p.dashing = false; p.vz = 0;
        if (mine && open && picking && !going) { if (t.act) { t.act += dt; perform(t, dt); } else if ((t.wait -= dt) <= 0) t.act = .001; } else { t.act = 0; t.wait = .5; t.slide = 0; t.flare = 0; t.face = null; s.kit = s.demo = null; s.needle.active = false; } if (t.face != null) p.facing = t.face; }
      if (!open) { s.needle.active = true; t.doll.v.lampOut = 1.35; } // asleep, with nothing in its hands
      if (!t.act) t.flare = 0; t.pos.x += t.slide || 0;
      t.doll.update(s, dt, time + t.i * 3.7, 0, t.pos);
      t.doll.group.position.y += t.pos.y + Math.min(0, p.y); t.pos.x -= t.slide || 0;
      // what is still locked is only a shape against the window
      t.dark = damp(t.dark, open ? 1 : .035, 5, dt); if (first && !open) t.dark = .035; for (const k in t.doll.mats) { const m = t.doll.mats[k]; if (k === 'snow') m.emissive.multiplyScalar(t.dark); if (t.dark < .995 || m.userData.dim) { m.userData.dim = t.dark < .995; m.color.setScalar(m.userData.dim ? t.dark : 1); } }
      t.head.set(t.pos.x, (s.phase === 'won' ? .95 : 1.25) + Math.max(0, p.y) + t.pos.y, t.pos.z);
    }
    U.uLamp.value = 0;
    lit.lerp(v.set(chosen.to.x, 0, chosen.to.z), 1 - Math.exp(-4 * dt)); if (first) lit.copy(v);
    key.position.set(lit.x - 5, 10.5, lit.z + 8.5); key.target.position.set(lit.x + (picking ? 0 : .3), .6, lit.z - .4); key.angle = damp(key.angle, picking ? .27 : .44, 3, dt); key.intensity = light * flick * (picking ? 44 : 34);
    glow.intensity = light * flick * 26; key.intensity *= 1 + (chosen.flare || 0) * .55; shadeMat.emissiveIntensity = light * flick * .95; dustMat.uniforms.uA.value = light * .16 + .015;
    moon.intensity = lerp(1.5, .85, light); sill.intensity = lerp(.62, .5, light); scene.environmentIntensity = lerp(.05, .16, light);
    for (const [i, m] of squares.entries()) m.color.set(i < Math.round(view.memories / view.total * squares.length) ? CLOTHS[i] : 0xb8aa94);
    for (const [i, d] of drapes.entries()) d.rotation.z = S(time * .5 + i) * .006;
    first = false; return camera.position.distanceTo(v.set(lit.x, 1.2, lit.z));
  }

  return {
    scene, camera, update,
    /** A painting hangs in front of everything but the shelf itself. */
    get covered() { return view.screen !== 'pick' && view.screen !== 'leave'; },
    set(next) { const was = view.screen; view = { ...view, ...next }; if (next.screen === 'leave' && was !== 'leave') left = 0; if (next.screen && was === 'leave' && next.screen !== 'leave') first = true; if (next.screen && next.screen !== was && next.screen === 'title') clock = 0; },
    cut() { first = true; },
    resize(aspect) { camera.aspect = aspect; camera.fov = FOV; camera.updateProjectionMatrix(); },
    /** Where the hand points, in -1..1 across and down the view. Returns the toy under it. */
    point(x, y) {
      pointer.x = x; pointer.y = y; pointer.on = true; pointer.wx = cam.x + x * cam.z * Math.tan(FOV * PI / 360) * camera.aspect; hover = null; let best = 1;
      for (const t of toys) { if (t.away) continue; v.copy(t.head).project(camera); const reach = 1.15 / (camera.position.distanceTo(t.head) * Math.tan(FOV * PI / 360)), d = Math.hypot((v.x - x) * camera.aspect * 1.25, -v.y - y) / reach; if (d < best) { best = d; hover = t.id; } }
      return hover;
    },
    away() { pointer.on = false; hover = null; },
    compile(gl3) { gl3.compile(scene, camera); },
  };
}
