// Pooled effects: stuffing, paper scraps, sawdust, sparks, shock rings, dizzy buttons.
import * as THREE from 'three';
import { HOSTILE, THREAD, U, clamp, damp, lerp } from './shared.js';
import { makeMaterial, sph, box, cyl, tor, ext, shape, material, Part } from './build.js';
import { MODELS } from './models.js';

const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color(), R = Math.random;
const white = (g) => { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };

class Bits {
  constructor(scene, geo, mat, n, o) {
    this.n = n; this.o = o; this.m = new THREE.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.m.count = 0; this.m.castShadow = !!o.shadow; this.m.setColorAt(0, C.set(0xffffff)); scene.add(this.m);
    this.f = new Float32Array(n * 12); this.c = new Float32Array(n * 3); this.live = 0; // x y z vx vy vz life max size spin a b
  }
  emit(x, y, z, vx, vy, vz, life, size, col) {
    const i = this.live < this.n ? this.live++ : (R() * this.n) | 0, f = this.f, k = i * 12; f[k] = x; f[k + 1] = y; f[k + 2] = z; f[k + 3] = vx; f[k + 4] = vy; f[k + 5] = vz; f[k + 6] = life; f[k + 7] = life; f[k + 8] = size; f[k + 9] = (R() - .5) * 14; f[k + 10] = R() * 6; f[k + 11] = R() * 6;
    C.set(col); const v = .86 + R() * .22; this.c[i * 3] = C.r * v; this.c[i * 3 + 1] = C.g * v; this.c[i * 3 + 2] = C.b * v;
  }
  update(dt, time) {
    const { f, c, o, m } = this; let i = 0; const drag = Math.exp(-o.drag * dt), col = m.instanceColor.array, mat = m.instanceMatrix.array;
    while (i < this.live) {
      const k = i * 12; f[k + 6] -= dt; if (f[k + 6] <= 0) { const l = --this.live; if (l !== i) { f.copyWithin(k, l * 12, l * 12 + 12); c.copyWithin(i * 3, l * 3, l * 3 + 3); } continue; }
      f[k + 4] -= o.g * dt; f[k + 3] *= drag; f[k + 4] *= o.vdrag ? Math.exp(-o.vdrag * dt) : 1; f[k + 5] *= drag; f[k] += (f[k + 3] + (o.flutter ? Math.sin(time * 5 + f[k + 10] * 3) * o.flutter : 0)) * dt; f[k + 1] += f[k + 4] * dt; f[k + 2] += f[k + 5] * dt;
      const fl = f[k + 8] * (o.flat ? .12 : .6); if (f[k + 1] < fl) { f[k + 1] = fl; f[k + 4] *= -o.bounce; f[k + 3] *= .72; f[k + 5] *= .72; f[k + 9] *= .8; }
      f[k + 10] += f[k + 9] * dt; f[k + 11] += f[k + 9] * .7 * dt; const t = f[k + 6] / f[k + 7], s = f[k + 8] * Math.min(1, t * 3.2) * (o.grow ? 1 + (1 - t) * o.grow : 1);
      if (o.streak) { P.set(f[k + 3], f[k + 4], f[k + 5]); const L = P.length() || 1; Q.setFromUnitVectors(S.set(0, 1, 0), P.multiplyScalar(1 / L)); S.set(s, s * (1 + L * .22), s); } else { Q.setFromEuler(E.set(f[k + 10], f[k + 11], 0)); S.setScalar(s); }
      M.compose(P.set(f[k], f[k + 1], f[k + 2]), Q, S).toArray(mat, i * 16); col[i * 3] = c[i * 3]; col[i * 3 + 1] = c[i * 3 + 1]; col[i * 3 + 2] = c[i * 3 + 2]; i++;
    }
    if (m.count || this.live) { m.count = this.live; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
  }
}

export function createFx(scene, enemies) {
  const lump = sph(.5, 9, 7), p = lump.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + .24 * Math.sin(p.getX(i) * 9 + p.getY(i) * 7) * Math.sin(p.getZ(i) * 8 + 1); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  const felt = makeMaterial('felt'); felt.emissive.set(0x181410); const paper = makeMaterial('paper');
  const B = {
    stuff: new Bits(scene, white(lump), felt, 260, { g: 5.5, drag: 2.6, vdrag: 1.4, bounce: .2, shadow: true }),
    paper: new Bits(scene, white(new THREE.PlaneGeometry(1, .7)), paper, 240, { g: 3.4, drag: 2.2, vdrag: 2, bounce: 0, flutter: 1.4, flat: true, shadow: true }),
    chip: new Bits(scene, white(box(1, .35, .5, .08, 1)), makeMaterial('wood'), 220, { g: 16, drag: 1, bounce: .4, flat: true }),
    spark: new Bits(scene, white(new THREE.CapsuleGeometry(.16, .7, 2, 5)), material('glow'), 220, { g: 6, drag: 2.4, bounce: .3, streak: true }),
  };
  const RINGS = 14, rings = Array.from({ length: RINGS }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uC: { value: new THREE.Color() }, uSt: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float uT,uSt; uniform vec3 uC; void main(){ float r=length(v),e=1.-pow(1.-uT,3.); float w=.05+.14*(1.-uT); float a=smoothstep(w,0.,abs(r-e*.93)); float d=uSt>.5?smoothstep(.2,.3,abs(fract(atan(v.x,v.y)*5.1)-.5)):1.; a=a*d+(1.-smoothstep(0.,e,r))*.16*(1.-uSt); a*=(1.-uT)*(1.-uT)*1.1; if(a<.004)discard; gl_FragColor=vec4(uC,min(a,.9));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); m.visible = false; m.renderOrder = 7; scene.add(m); return { m, t: 1, d: 1 }; });
  const SOIL = [0x9c6c50, 0xb8845c, 0x5c3a34];
  let ri = 0; const ring = (x, z, r, c, d = .5, y = .09, st = 0) => { const o = rings[ri = (ri + 1) % RINGS]; o.t = .12; o.m.material.uniforms.uT.value = .12; o.d = d; o.m.visible = true; o.m.position.set(x, y, z); o.m.scale.setScalar(r); o.m.material.uniforms.uC.value.set(c); o.m.material.uniforms.uSt.value = st; };
  // the instant of a slam: a cut-paper star, flat on the floor and gone in a blink
  const stars = Array.from({ length: 3 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float uT; void main(){ float r=length(v), a=abs(fract(atan(v.x,v.y)*1.4324)-.5)*2., e=mix(.42,1.,a*a)*(1.-uT*.12), hole=uT*1.05; float k=smoothstep(e,e-.05,r)*smoothstep(hole-.12,hole,r+.12*(1.-step(.01,uT))); if(k<.01) discard; gl_FragColor=vec4(mix(vec3(1.5,1.35,1.05),vec3(1.4,.75,.2),smoothstep(.35,.95,r)),k*.85*(1.-uT));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); m.visible = false; m.renderOrder = 5; scene.add(m); return { m, t: 1 }; });
  let si = 0; const star = (x, z, r) => { const o = stars[si = (si + 1) % 3]; o.t = 0; o.m.visible = true; o.m.material.uniforms.uT.value = 0; o.m.position.set(x, .08, z); o.m.rotation.y = R() * 6; o.m.scale.setScalar(r); };
  const spray = (k, n, x, y, z, sp, up, life, size, col) => { for (let i = 0; i < n; i++) { const a = R() * 6.283, s = sp * (.25 + R() * .85); B[k].emit(x + Math.sin(a) * .2, y + (R() - .3) * .4, z + Math.cos(a) * .2, Math.sin(a) * s, up * (.3 + R() * .8), Math.cos(a) * s, life * (.6 + R() * .7), size * (.55 + R() * .8), Array.isArray(col) ? col[(R() * col.length) | 0] : col); } };
  const CREAM = [0xfaf0de, 0xf2e2cc, 0xffffff], SCRAPS = [0xf2ead8, 0xd8c8b0, 0xb8c8cc, 0xe0b0a0], DUST = [0xd8ac78, 0xb88458, 0xe8c898], GOLD = [0xffb84a, 0xffd890, 0xff9a2e];
  const byKind = (k, x, y, z, n, c) => { if (k === 'paper') spray('paper', n, x, y, z, 5, 5, 1.7, .28, [c, 0xf2ead8, 0xd8ccb8]); else if (k === 'wood') { spray('chip', n, x, y, z, 6, 6, 1, .2, [c, ...DUST]); spray('stuff', n >> 2, x, y, z, 3, 3, .7, .3, 0xd8c0a0); } else if (k === 'metal') { spray('spark', n >> 1, x, y, z, 7, 6, .55, .16, [0xffffff, 0xffe0b0]); spray('stuff', n >> 1, x, y, z, 4, 4, 1, .28, [c, 0xf2e2cc]); } else if (k === 'wax') { spray('stuff', n, x, y, z, 5, 6, 1.1, .26, [0xf6ead0, 0xe8cfa0]); spray('spark', n >> 1, x, y, z, 5, 8, .8, .14, GOLD); } else { spray('stuff', n, x, y, z, 4.6, 5, 1.2, .36, CREAM); spray('paper', n >> 2, x, y, z, 4, 4, 1.4, .2, c); } };
  // stunned things: three little buttons circling
  const dz = new Part(); dz.button(.12, { c: 0xffe0a8, thread: null, seg: 10 }); dz.bake(); const dizzy = dz.meshes.map(({ kind, geo }) => { const m = new THREE.InstancedMesh(geo, material(kind), 72); m.frustumCulled = false; m.count = 0; scene.add(m); return m; });
  // the franking left by the big stamp: a turning gold star over whoever is marked
  const mk = new Part(); mk.add(cyl(.2, .2, .05, 18), { m: 'gloss', c: 0x2b3a86, r: [Math.PI / 2, 0, 0] }); mk.add(tor(.2, .028, 20, 5), { m: 'brass', c: 0xffd27a }); mk.add(ext(shape(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5, r = i & 1 ? .06 : .14; return [Math.sin(a) * r, Math.cos(a) * r]; })), .09, .006), { m: 'brass', c: 0xffe09a }); mk.bake(); const franks = mk.meshes.map(({ kind, geo }) => { const m = new THREE.InstancedMesh(geo, material(kind), 32); m.frustumCulled = false; m.count = 0; scene.add(m); return m; });
  const fx0 = { x: 0, z: 0, w: 5, nx: 0, nz: 1, d: -3 };
  let lit = 0, shake = 0, zoom = 0, last = new Map(), swirl = 0, sc = 0, nips = 0;
  return {
    /** 1 just after a slam in the limelight, falling to 0. */
    get lit() { return lit; },
    get shake() { return shake; }, get zoom() { return zoom; },
    clear() { for (const k in B) B[k].live = 0; for (const o of stars) { o.t = 1; o.m.visible = false; } shake = zoom = swirl = 0; },
    event(e, state) {
      const x = e.x ?? state.player.x, z = e.z ?? state.player.z;
      switch (e.type) {
        case 'throw': { const dx = e.dx || 0, dz = e.dz || 0; for (let i = 0; i < 4; i++) { const q = (R() - .5) * 5, s = 6 + R() * 7; B.spark.emit(x + dx * .8, .9, z + dz * .8, dx * s - dz * q, 1 + R() * 2, dz * s + dx * q, .16 + R() * .08, .1, GOLD[i % 3]); } for (let i = 0; i < 2; i++) B.stuff.emit(x - dx * .3, .15, z - dz * .3, -dx * 2.4 + R() - .5, .8 + R(), -dz * 2.4 + R() - .5, .35, .2, 0xf2e2cc); break; }
        case 'caught': spray('spark', 3, x, 1.1, z, 1.8, 2.6, .2, .08, GOLD); break;
        case 'stitch': ring(x, z, e.first ? 1.5 : 1.15, THREAD, .26, .1, 1); spray('spark', 6, x, .9, z, 5, 3.6, .26, .13, GOLD); if (e.full) { ring(state.player.x, state.player.z, 1.9, 0xffe0a0, .45, .1, 1); spray('spark', 6, state.player.x, 1, state.player.z, 2.5, 5, .4, .1, GOLD); } break;
        case 'hit': if (e.amount < 12) spray('stuff', 2, x, .9, z, 2.4, 3, .6, .2, CREAM); break;
        case 'glance': spray('spark', 9, x, .8, z, 6, 5, .3, .14, [0xffffff, 0xe6ecff]); ring(x, z, 1, 0xdfe6ff, .22); break;
        case 'pull': spray('spark', 4 + e.count * 2, x, .8, z, 2, 2, .3, .12, GOLD); spray('stuff', 5, state.player.x, .12, state.player.z, 2.6, 1.2, .4, .22, CREAM); zoom = Math.max(zoom, clamp((e.count - 2) * .12, 0, .5)); break;
        case 'slam': if (e.soft) { const n = clamp(e.count || 1, 1, 6); ring(x, z, 1.1 + n * .22, 0xffe0a8, .24); spray('stuff', 2 + n, x, .7, z, 3.4, 3.4, .7, .2, CREAM); shake = Math.max(shake, clamp(.03 * n, 0, .13)); break; } else { const n = clamp(e.count || 1, 1, 10), big = n + (e.power > 90 ? 1 : 0); ring(x, z, 1.7 + n * .55, 0xfff0d0, .42 + n * .03); if (n > 2) ring(x, z, 2.6 + n * .75, THREAD, .6, .1, 1); spray('stuff', 5 + n * 6, x, .7, z, 3.4 + n * .75, 4 + n * .6, 1.25, .3 + n * .022, CREAM); spray('paper', n * 5, x, .8, z, 3.5 + n * .7, 5.5 + n * .5, 1.9, .26, SCRAPS); spray('chip', n * 3, x, .5, z, 4 + n * .7, 6, .8, .13, DUST); spray('spark', n * 4, x, .8, z, 6 + n, 6, .42, .17, GOLD); if (n > 1) { star(x, z, 1.25 + n * .3); shake = Math.max(shake, clamp(.14 + (big - 2) * .11 + (e.anchored ? .07 : 0), 0, .75)); } if (big >= 3) { zoom = Math.max(zoom, clamp((big - 2) * .2, .15, 1)); } break; }
        case 'rule': if (e.id === 'keys') for (const l of state.rule.lanes || []) for (let i = 0; i < 16; i++) { const t = R(), s = (R() < .5 ? -1 : 1) * l.width * .5, L = Math.hypot(l.x2 - l.x, l.z2 - l.z), ux = (l.x2 - l.x) / L, uz = (l.z2 - l.z) / L; B.spark.emit(l.x + ux * L * t - uz * s, .2, l.z + uz * L * t + ux * s, (R() - .5) * 3, 5 + R() * 5, (R() - .5) * 3, .7, .13 + R() * .1, [0xd8fff2, 0x9ce4d8, 0xffffff][(R() * 3) | 0]); }
          else if (e.id === 'page') { const q = state.rule, W = q.radius || 13; for (let i = 0; i < 46; i++) { const t = (R() - .5) * 2, y = Math.sqrt(1 - t * t); B.stuff.emit(q.x + q.dx * W * y + q.dz * W * t, .2, q.z + q.dz * W * y - q.dx * W * t, q.dx * 3 + (R() - .5) * 2, 1.5 + R() * 2, q.dz * 3 + (R() - .5) * 2, 1, .3, 0xe6dcc0); } shake = Math.max(shake, .3); } else if (e.id === 'train') shake = Math.max(shake, .22); else if (e.id === 'ice') { const a = state.layout.arenas[state.arena]; for (let i = 0; i < 40; i++) B.stuff.emit(a.x + (R() - .5) * 26, .2, a.z + (R() - .5) * 26, (R() - .5) * 4, 2 + R() * 5, (R() - .5) * 4, 1.6, .16 + R() * .12, 0xffffff); } break;
        case 'whistle': for (let i = 0; i < 3; i++) ring(x, z, 2 + i * 1.6, 0xfff0d0, .4 + i * .18, .1 + i * .01, 1); spray('stuff', 8, x, 5, z, 2, 3, .8, .3, 0xf4f0e4); break;
        case 'spotlit': ring(x, z, 5.2, 0xffe6a0, .75); ring(x, z, 3.6, 0xffffff, .4, .12, 1); spray('spark', 26, x, 1, z, 7, 11, .8, .2, [0xffffff, 0xffe8b0, 0xffc860]); for (let i = 0; i < 20; i++) B.paper.emit(x + (R() - .5) * 2, 1.2, z + (R() - .5) * 2, (R() - .5) * 8, 7 + R() * 6, (R() - .5) * 8, 2 + R(), .2 + R() * .12, [0xffd870, 0xfff2c8, 0xf0a848][(R() * 3) | 0]); zoom = Math.max(zoom, .5); lit = 1; break;
        case 'snap': spray('paper', 7, x, .8, z, 3, 3, .9, .12, 0xd9a860); spray('spark', 6, x, .8, z, 3, 3, .35, .1, 0xe8c898); break;
        case 'zip': ring(state.player.x, state.player.z, 1.6, THREAD, .35, .1, 1); ring(x, z, 1.5, THREAD, .5, .1, 1); break;
        case 'burst': ring(x, z, e.radius || 3, 0xfff0d0, .42); ring(x, z, (e.radius || 3) * .8, THREAD, .5, .1, 1); spray('spark', 24, x, .6, z, 13, 3.5, .4, .2, [0xffffff, 0xffe4b8, 0xffc060]); spray('stuff', 12, x, .6, z, 5, 5, 1, .34, [0xb0664e, 0xfaf0de]); shake = Math.max(shake, .22); break;
        case 'kill': { const d = MODELS[e.enemy] || MODELS.button; if (d.boss) break; byKind(d.scrap, x, .8, z, 13, d.col); ring(x, z, 1.4, 0xfff0d8, .35); break; }
        case 'spawn': { const d = MODELS[e.enemy]; if (!d?.boss) { ring(x, z, .95, 0xe8dcc8, .6, .09, 1); spray('stuff', 3, x, .2, z, 1.6, 1.5, .7, .24, CREAM); } break; }
        case 'shoot': spray('stuff', 2, x, 1, z, 1.6, 1.6, .4, .18, 0xffd8d0); break;
        case 'strike': spray('stuff', 5, x, .2, z, 4.5, 3, .6, .28, [0xe8dccc, 0xd0c4c0]); spray('chip', 4, x, .2, z, 5, 5, .6, .11, DUST); if (state.boss) shake = Math.max(shake, .1); break;
        case 'dash': spray('stuff', 7, x, .3, z, 2.2, 1.6, .55, .28, CREAM); break;
        case 'playerHit': spray('stuff', 9, x, 1, z, 4, 4.5, 1, .24, CREAM); ring(x, z, 1.5, HOSTILE, .35); shake = Math.max(shake, .3); break;
        case 'wink': case 'lose': spray('stuff', 26, x, .9, z, 4, 6, 1.8, .34, CREAM); ring(x, z, 5, 0xf0e4ff, 1.1); shake = Math.max(shake, .3); break;
        case 'pickup': spray('spark', 9, x, .8, z, 2.6, 5, .6, .13, e.kind === 'heart' ? [0xffb8a8, 0xffe0d0] : GOLD); ring(x, z, 1.2, e.kind === 'heart' ? 0xffb8a8 : THREAD, .4); break;
        case 'bead': spray('spark', 3, x, .7, z, 1.4, 3, .35, .08, [0xa8e4ec, 0xe8d8ff]); break;
        case 'charm': swirl = 1; sc = 0; ring(x, z, 2.4, THREAD, .8, .1, 1); break;
        case 'setBonus': swirl = 1.4; sc = 0; ring(x, z, 4, 0xffe0a0, 1, .1, 1); break;
        case 'fusion': swirl = 2; sc = 1; ring(x, z, 5, THREAD, 1.1, .1, 1); ring(x, z, 3.4, 0xffffff, .8); spray('spark', 30, x, 1, z, 6, 8, .9, .16, GOLD); break;
        case 'arenaClear': case 'eliteClear': { const big = e.type === 'eliteClear'; for (let i = 0; i < (big ? 60 : 34); i++) B.paper.emit(x + (R() - .5) * 18, 5 + R() * 5, z + (R() - .5) * 14, (R() - .5) * 2, 0, (R() - .5) * 2, 3 + R() * 1.5, .2 + R() * .16, [0xf4e6cc, 0xffc878, 0xd8c0d0, 0xb8d0cc][(R() * 4) | 0]); ring(x, z, big ? 9 : 6, THREAD, 1.1, .1, 1); break; }
        case 'eliteStart': { const a = state.layout.arenas[4] || state.layout.arenas[state.arena]; ring(a.x, a.z, a.radius, 0x4a3458, 1.4, .1); ring(a.x, a.z, a.radius * .7, 0xb090c0, 1.1, .11, 1); shake = Math.max(shake, .25); break; }
        case 'chapter': for (let i = 0; i < 46; i++) B.paper.emit(x + (R() - .5) * 24, 3 + R() * 9, z + (R() - .5) * 18, (R() - .5) * 2, 0, (R() - .5) * 2, 3.4 + R() * 2, .2 + R() * .2, SCRAPS[(R() * 4) | 0]); ring(x, z, 5, 0xfff0d8, 1.4); break;
        case 'bridge': spray('stuff', 8, x, .3, z, 3, 2, .8, .28, CREAM); break;
        case 'bossSpawn': ring(x, z, 8, 0xfff0d8, 1.2); ring(x, z, 5, 0xd8c4e0, 1, .1, 1); spray('stuff', 30, x, .4, z, 9, 3, 1.3, .44, CREAM); shake = Math.max(shake, .4); break;
        case 'bossPhase': ring(x, z, 7, HOSTILE, .7); spray('stuff', 22, x, 2.5, z, 8, 6, 1.4, .4, CREAM); shake = Math.max(shake, .45); break;
        case 'fullSwing': ring(x, z, 1.8, THREAD, .4, .1, 1); spray('spark', 10, x, 1, z, 4, 4, .4, .13, GOLD); break;
        case 'soaked': spray('spark', 9, x, 1, z, 3, 4, .5, .12, [0xc8ecff, 0xffffff]); break;
        case 'magnet': ring(x, z, 2.7, 0xffe0a0, .4, .1, 1); spray('spark', 12, x, .4, z, 3, 7, .4, .14, GOLD); break;
        case 'clang': ring(x, z, 3.2, 0xfff0d0, .5); spray('spark', 26, x, .5, z, 11, 6, .5, .18, GOLD); spray('chip', 12, x, .4, z, 7, 6, .9, .18, [0xc8ccd8, 0xb87850]); shake = Math.max(shake, .32); break;
        case 'burstRoots': for (const l of state.rule?.lanes || []) for (let i = 0; i < 12; i++) { const t = R(); B.chip.emit(l.x + (l.x2 - l.x) * t, .2, l.z + (l.z2 - l.z) * t, (R() - .5) * 3, 4 + R() * 5, (R() - .5) * 3, .9, .2, SOIL[i % 3]); } shake = Math.max(shake, .18); break;
        case 'lampLit': ring(x, z, 4.1, 0xc8fff4, .8, .1, 1); spray('spark', 14, x, 1.4, z, 4, 5, .8, .14, [0xc8fff4, 0xffffff, 0xffe4a0]); break;
        case 'fellThrough': spray('paper', 12, x, .3, z, 2, 6, 1.3, .3, [0xffffff, 0xf4e8d0]); break;
        case 'masks': spray('paper', 34, x, 3.4, z, 9, 4, 1.8, .26, [0xffc868, 0xb8dcff, 0xc890f0]); break;
        case 'inbloom': ring(x, z, 9, 0xc4ecff, .9, .08, 1); ring(x, z, 5.4, 0xffe4a0, .7, .09, 1); spray('spark', 26, x, .6, z, 12, 5, .9, .15, [0xa4f0ff, 0xffe4a0, 0xffffff]); break;
        case 'trick': ring(x, z, 2.2, THREAD, .6, .1, 1); spray('spark', 14, x, .8, z, 4, 6, .6, .15, GOLD); break;
        case 'stagger': ring(x, z, 5, THREAD, .8, .1, 1); ring(x, z, 8, 0xffffff, .6); spray('stuff', 16, x, 2.5, z, 7, 6, 1.2, .4, CREAM); spray('spark', 26, x, 2.6, z, 8, 7, .7, .22, GOLD); shake = Math.max(shake, .4); break;
        case 'bossKill': { const d = MODELS[e.enemy] || MODELS.hare; for (let i = 0; i < 3; i++) { byKind(d.scrap, x, 1 + i * 1.4, z, 34, d.col); spray('stuff', 16, x, 1 + i * 1.3, z, 7, 7, 2.2, .5, CREAM); } spray('paper', 40, x, 3, z, 8, 9, 3.2, .34, SCRAPS); ring(x, z, 11, 0xfff0d8, 1.4); ring(x, z, 7.5, THREAD, 1.1, .1, 1); shake = .9; zoom = 1; break; }
        case 'xWave': spray('spark', 8, x, .5, z, (e.radius || 2) * 2.6, 3.5, .34, .15, [e.col, 0xffffff]); shake = Math.max(shake, .06); break;
        case 'xHit': spray('spark', 4, x, .9, z, 5, 4, .26, .13, [e.col, 0xffffff]); break;
        case 'xZap': for (const q of e.pts.slice(1)) spray('spark', 4, q.x, .9, q.z, 5, 4, .24, .12, [e.col, 0xffffff]); break;
        case 'lucky': spray('spark', 16, x, 1.1, z, 7, 9, .55, .2, GOLD); sc = 1; break;
        case 'keepsake': swirl = 1.2; sc = 1; ring(x, z, 2.2 + (e.level || 1) * .35, 0xffe0a0, .9, .1, 1); spray('spark', 10 + (e.level || 1) * 4, x, 1, z, 4, 7, .8, .13, GOLD); break;
        case 'ring': for (let i = 0; i < 10; i++) { const a = i * .628 + R() * .3, s = (e.radius || 4) * 1.6; B.spark.emit(x + Math.sin(a) * .6, .5, z + Math.cos(a) * .6, Math.sin(a) * s, 1.5, Math.cos(a) * s, .38, .1, GOLD[i % 3]); } break;
        case 'pinBurst': spray('spark', 14, x, .4, z, (e.radius || 2) * 4, 4.5, .4, .15, [0xffffff, 0xfff0d0, 0xffc060]); spray('stuff', 3, x, .4, z, 3, 3, .6, .2, CREAM); break;
        case 'helperHit': { if (nips > 9) break; nips++; // each hit must read at a glance: a warm snap on the target
          ring(x, z, 1.15, 0xffc24e, .3, .16); spray('spark', 5, x, 1, z, 6, 5, .32, .2, GOLD);
          if (e.kind === 'boat' || e.kind === 'boats') spray('paper', 5, x, .8, z, 3, 4, 1, .18, [0xfaf2e0, 0xe6d8c2, 0x9cb4cc]); else if (e.kind === 'flame' || e.kind === 'stub') spray('spark', 3, x, .5, z, 1.2, 5, .55, .09, GOLD); else if (e.kind === 'scissors') { spray('spark', 3, x, .9, z, 4.5, 3, .22, .1, [0xffffff, 0xf2f0e8]); spray('paper', 2, x, .9, z, 2.5, 3.5, .8, .13, SCRAPS); } else if (e.kind === 'bird') { spray('spark', 4, x, 1, z, 3.5, 4, .28, .11, [0xfff0c0, 0xffd070]); spray('stuff', 1, x, 1, z, 2, 3, .6, .18, CREAM); } else spray('spark', 2, x, .8, z, 3, 3, .25, .1, GOLD); break; }
        // ---- the hero kits: crisp, warm and gone at once
        case 'fold': fx0.x = x; fx0.z = z; fx0.w = e.w || 5; fx0.nx = e.nx || 0; fx0.nz = e.nz || 0; fx0.d = (e.d || 3) * -(e.dir || 1); spray('paper', 3, x, .3, z, 3, 3, .7, .18, SCRAPS); break;
        case 'land': { const f = fx0, n = clamp(e.count || 0, 0, 8); for (let i = 0; i < 10 + n * 2; i++) { const s = (i / (9 + n * 2) - .5) * f.w, px = f.x + f.nx * f.d - f.nz * s, pz = f.z + f.nz * f.d + f.nx * s, o = Math.sign(f.d) * (2 + R() * 3); B.stuff.emit(px, .15, pz, f.nx * o + (R() - .5), .8 + R() * 1.4, f.nz * o + (R() - .5), .45 + R() * .2, .24, 0xf0e4cc); } if (n) shake = Math.max(shake, .06 + n * .03); break; }
        case 'flung': spray('stuff', 6, x, .3, z, 3, 2.4, .5, .24, CREAM); ring(x, z, 1.3, 0xfff0d0, .28); break;
        case 'flat': spray('paper', 8, x, .5, z, 4, 4, .9, .2, SCRAPS); ring(x, z, 1.6, 0xf0e4cc, .35); shake = Math.max(shake, .18); break;
        case 'weight': ring(x, z, e.radius || 3, 0xc8f0f4, .4); spray('spark', 12, x, .5, z, (e.radius || 3) * 2.4, 4, .35, .14, [0xffffff, 0xc8f0f4, 0xffe0a0]); shake = Math.max(shake, .16); break;
        case 'thrust': for (let i = 0; i < Math.min(12, 2 + e.count * 3); i++) { const q = R() * (e.range || 3); B.spark.emit(x + (e.dx || 0) * q, .8, z + (e.dz || 0) * q, (e.dx || 0) * 8 + (R() - .5) * 6, 1 + R() * 4, (e.dz || 0) * 8 + (R() - .5) * 6, .3, .12, GOLD[i % 3]); } if (e.charge > .9) { ring(x, z, 2.4, 0xffd27a, .35, .1, 1); shake = Math.max(shake, .22); } else if (e.count && e.charge > .4) shake = Math.max(shake, .08); break;
        case 'block': ring(x, z, e.perfect ? 3.4 : 1.4, e.perfect ? 0xfff4dc : 0xcfeaf4, .3, .1, 1); spray('spark', e.perfect ? 14 : 8, x, .9, z, 6, 4, .35, .13, [0xffffff, 0xffe0a0, 0xcfeaf4]); shake = Math.max(shake, e.perfect ? .2 : .1); break;
        case 'dare': ring(x, z, 2.2, 0xff9a5a, .4, .1, 1); shake = Math.max(shake, .08); break;
        case 'scorch': ring(x, z, e.radius || 2.3, 0xffa040, .4); spray('spark', 12, x, .8, z, 5, 6, .55, .15, [0xff8a30, 0xffd060, 0xfff0c0]); shake = Math.max(shake, .1); break;
        case 'flash': ring(x, z, e.radius || 4, 0xffe8b0, .45); spray('spark', 6 + Math.round((e.charge || 0) * 14), x, .8, z, 8, 5, .5, .14, GOLD); shake = Math.max(shake, .08 + .2 * (e.charge || 0)); break;
        case 'prism': ring(x, z, 1.6, 0xcfeaf4, .4); spray('spark', 8, x, 1, z, 4, 4, .5, .12, [0xff7a6a, 0xffd060, 0x7ad0ff]); break;
        case 'drum': ring(x, z, e.radius || 4, 0xffd890, .45); ring(x, z, (e.radius || 4) * .65, 0xfff4dc, .35, .1, 1); shake = Math.max(shake, .1); break;
        case 'stamp': ring(x, z, e.radius || 2, 0xffd890, .4); spray('stuff', 5, x, .2, z, 4, 2, .5, .22, CREAM); shake = Math.max(shake, .12); break;
        case 'tumble': { const k = clamp((e.speed || 6) / 12, .3, 1.2), snow = [0xffffff, 0xd8ecff, 0xa8ccf0]; ring(x, z, .9 + k * 1.3, e.kind === 'ball' ? 0xffffff : 0xffe0a0, .3, .1, 1); spray('stuff', 4 + Math.round(k * 6), x, .4, z, 3 + k * 4, 3 + k * 3, .5, .2 + k * .1, snow); if (k > .6) spray('spark', 5, x, .8, z, 7, 4, .25, .12, GOLD); shake = Math.max(shake, .05 + k * .1); break; }
        case 'ballBurst': { const r = e.radius || 2, snow = [0xffffff, 0xe4f2ff, 0xb4d4f4]; ring(x, z, r, 0xffffff, .38); ring(x, z, r * .7, 0xa8d0ff, .45, .1, 1); spray('stuff', 12 + Math.round((e.size || .5) * 14), x, .6, z, 4 + r * 2, 6, .75, .36, snow); shake = Math.max(shake, .1 + (e.size || .5) * .12); break; }
        case 'ballBounce': spray('stuff', 5, x, .4, z, 3, 3, .4, .2, 0xffffff); break;
        case 'rock': for (let i = 0; i < 8; i++) { const s = (R() - .5) * 5; B.stuff.emit(x - (e.dx || 0) * 2 + (e.dz || 0) * s, .2, z - (e.dz || 0) * 2 - (e.dx || 0) * s, (e.dx || 0) * (7 + R() * 5), .8 + R(), (e.dz || 0) * (7 + R() * 5), .5, .2, 0xffffff); } ring(x, z, 1.2 + (e.swing || 0) * 1.4, e.swing > .9 ? 0xff7a30 : 0xffd27a, .35, .1, 1); break;
        case 'overturn': for (let i = 0; i < 56; i++) { const a = R() * 6.283, q = Math.sqrt(R()) * 11; B.stuff.emit(x + Math.sin(a) * q, .1, z + Math.cos(a) * q, Math.sin(a) * .6, 5 + R() * 5, Math.cos(a) * .6, 1.1, .2 + R() * .12, [0xffffff, 0xd8ecff][i & 1]); } ring(x, z, 9, 0xe4f2ff, .6); break;
        case 'landing': { const at = e.at || []; for (const q of at.slice(0, 12)) { ring(q.x, q.z, 1.9, 0xffffff, .34); spray('stuff', 6, q.x, .2, q.z, 6, 3.5, .5, .28, [0xffffff, 0xd0e6ff]); } ring(x, z, 5, 0xffd27a, .45, .1, 1); shake = Math.max(shake, .16 + Math.min(.2, at.length * .035)); break; }
        case 'drift': { const r = e.radius || 3; ring(x, z, r, 0xffffff, .42); ring(x, z, r * .6, 0xa8d0ff, .4, .1, 1); spray('stuff', 26, x, .5, z, r * 2.6, 7, .85, .38, [0xffffff, 0xe4f2ff, 0xb4d4f4]); shake = Math.max(shake, .2); break; }
        case 'dry': spray('stuff', 3, x, .9, z, 1.4, 1.4, .5, .14, 0x8a94c0); break;
        case 'hook': ring(x, z, 1.25, THREAD, .25, .1, 1); spray('spark', 4, x, .8, z, 3, 3, .22, .1, GOLD); break;
        case 'whip': spray('spark', 3, x, .8, z, 5, 3, .22, .13, GOLD); break;
        case 'letgo': for (let i = 0; i < 4; i++) B.spark.emit(x, .9, z, (e.dx || 0) * (6 + R() * 6) + R() - .5, R() * 2, (e.dz || 0) * (6 + R() * 6) + R() - .5, .2, .1, GOLD[i % 3]); break;
        case 'crash': { const r = e.radius || 2; ring(x, z, r, 0xfff0d0, .38); if (e.kind !== 'bar') { ring(x, z, r * .75, THREAD, .42, .1, 1); spray('stuff', 8, x, .4, z, 5, 4, .7, .28, e.kind === 'bag' ? [0xe0c894, 0xd0b078] : CREAM); } spray('chip', 5, x, .4, z, 5, 5, .6, .13, DUST); shake = Math.max(shake, e.kind === 'bar' ? .07 : .16); break; }
        case 'takeover': ring(x, z, 1.7, 0xffd9a0, .4, .1, 1); spray('spark', 7, x, 1.6, z, 2.4, 4, .35, .11, GOLD); break;
        case 'bow': spray('paper', 6, x, 1.2, z, 2.6, 4, .9, .16, [0xffd9a0, 0x7a4468, 0xfaf0de]); ring(x, z, 1.3, 0xffd9a0, .3); break;
        case 'curl': spray('stuff', 5, x, .3, z, 3, 2, .45, .24, CREAM); break;
        case 'stick': ring(x, z, 1, THREAD, .22); spray('stuff', 3, x, .8, z, 2.6, 3, .5, .18, [0xd4a670, 0xfaf0de]); break;
        case 'bump': spray('stuff', 5, x, .7, z, 4, 3, .5, .22, CREAM); ring(x, z, 1.2, 0xfff0d0, .22); shake = Math.max(shake, .09); break;
        case 'flop': { const r = e.radius || 2.2; ring(x, z, r, 0xfff0d0, .4); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, s = r * (1.6 + R()); B.stuff.emit(x + Math.sin(a) * .8, .15, z + Math.cos(a) * .8, Math.sin(a) * s, .8 + R(), Math.cos(a) * s, .5, .26, 0xf0e4cc); } shake = Math.max(shake, .12 + clamp((e.count || 0) * .03, 0, .15)); break; }
        case 'hug': ring(x, z, (e.radius || 2.9) * .8, THREAD, .32); spray('stuff', 6, x, .9, z, 4, 4, .7, .24, CREAM); shake = Math.max(shake, .1); break;
        case 'shed': spray('stuff', 8, x, 1, z, 4, 4.5, .8, .24, [0xd4a670, 0xfaf0de]); ring(x, z, 1.4, 0xfff0d0, .3); break;
        case 'blocks': spray('chip', e.burst ? 16 : 5, x, .7, z, e.burst ? 9 : 4, 6, .8, e.burst ? .3 : .18, [0xe0784e, 0x5f9cb4, 0xf0c060, 0x8fb07c]); if (e.burst) { ring(x, z, e.radius || 3.6, 0xf0c060, .42); shake = Math.max(shake, .18); } break;
        // the animals
        case 'toss': spray('spark', 5 + (e.streak || 0) * 3, x + (e.dx || 0), .9, z + (e.dz || 0), 4, 3, .3, .13, GOLD); break;
        case 'bonk': spray('stuff', 6, x, .7, z, 4.5, 4, .5, .24, [0xffd9a0, 0xfff2d4]); spray('spark', 4 + Math.min(16, (e.power || 1) * 4), x, .9, z, 7, 5, .35, .15, GOLD); shake = Math.max(shake, Math.min(.2, .04 * (e.power || 1))); break;
        case 'lob': spray('stuff', 3, x, .2, z, 2, 1.4, .4, .18, CREAM); break;
        case 'catch': spray('spark', 8 + (e.streak || 1) * 6, x, 1.2, z, 5, 7, .55, .15, GOLD); shake = Math.max(shake, .04 * (e.streak || 1)); break;
        case 'gooddog': spray('spark', 34, x, .8, z, 10, 8, .8, .19, GOLD); spray('stuff', 12, x, .4, z, 6, 4, .8, .3, [0xffd9a0, 0xfff2d4]); shake = Math.max(shake, .2); break;
        case 'missed': spray('stuff', 5, x, .2, z, 2.4, 1.6, .5, .22, CREAM); break;
        case 'pickBall': spray('spark', 5, x, .8, z, 2.4, 4, .35, .1, GOLD); break;
        case 'bark': shake = Math.max(shake, .14); spray('stuff', 10, x, .3, z, 9, 1.6, .5, .3, CREAM); break;
        case 'eyes': spray('spark', e.full ? 8 : 4, x, 1.4, z, 2, 3, .35, .11, [0xffe060, 0xfff4c0]); break;
        case 'pounce': spray('stuff', 10, x, .3, z, 5, 2.4, .5, .3, CREAM); break;
        case 'claw': spray('spark', 5 + Math.min(14, e.n * 2), x, 1, z, 8, 5, .32, .14, [0xffffff, 0xffe0a0, 0xffb23c]); spray('stuff', 4, x, .8, z, 4, 4, .6, .22, CREAM); shake = Math.max(shake, e.last ? .2 : .06); break;
        case 'smash': spray('chip', 14, x, .7, z, 8, 7, .8, .24, [0xe08a5c, 0x7ca8c0, 0xf4e4c0]); shake = Math.max(shake, .14); break;
        case 'zoomies': spray('spark', 14, x, .6, z, 6, 4, .5, .14, GOLD); break;
        case 'dive': spray('stuff', 14, x, .2, z, 4.5, 5.5, .6, .3, SOIL); break;
        case 'popOut': spray('stuff', 22, x, .3, z, 7.5, 9, .8, .38, SOIL); spray('spark', 8, x, .7, z, 6, 6, .4, .14, GOLD); shake = Math.max(shake, .16); break;
        case 'ringed': spray('spark', 10, x, .4, z, 3, 5, .5, .13, GOLD); break;
        case 'collapse': { let n = 0; for (const d of e.digs || []) for (let i = 0; i < d.pts.length && n < 26; i += 3, n++) spray('stuff', 4, d.pts[i].x, .2, d.pts[i].z, 4, 8, .85, .4, SOIL); shake = Math.max(shake, .3); break; }
        case 'squawk': if (e.on) { const n = 5 + (e.streak || 0) * 4; for (let i = 0; i < n; i++) { const q = (R() - .5) * 1.4, s = (e.range || 5) * (1.5 + R()), c = Math.cos(q), w = Math.sin(q); B.paper.emit(x, 1.1, z, (e.dx * c - e.dz * w) * s, 1.5 + R() * 2, (e.dz * c + e.dx * w) * s, .55, .17, [0xf87850, 0xf8cc48, 0x58b8b0][i % 3]); } shake = Math.max(shake, .03 * (e.streak || 0)); } break;
        case 'learned': spray('spark', 8, x, 1.6, z, 2.4, 4, .5, .12, GOLD); break;
        case 'said': spray('paper', 12, x, .8, z, 7, 6, .8, .22, [0xf87850, 0xf8cc48, 0x58b8b0]); shake = Math.max(shake, .18); break;
        case 'offbeat': spray('stuff', 3, x, 1.2, z, 1.6, 1.6, .4, .16, 0xc8b8c0); break;
        case 'crack': if (e.tips) { spray('spark', 10 + (e.run || 0) * 4, e.tx, .8, e.tz, 9, 5, .34, .17, [0xffffff, 0xfff0a0, 0xffb040]); shake = Math.max(shake, .07 + (e.run || 0) * .02); } else spray('stuff', 3, e.tx ?? x, .3, e.tz ?? z, 3, 1.6, .35, .2, CREAM); break;
        case 'thunder': spray('spark', 18, x, .8, z, 9, 8, .45, .18, [0xffffff, 0xc8e8ff]); shake = Math.max(shake, .22); break;
        case 'dropTail': spray('stuff', 7, x, .4, z, 3, 3, .5, .2, [0x7cb860, 0xc8e8a0]); break;
        case 'tailBurst': spray('stuff', 16, x, .4, z, 8, 7, .8, .32, [0x7cb860, 0xc8e8a0, 0xf08a2c]); spray('spark', 16, x, .6, z, 9, 6, .5, .18, GOLD); shake = Math.max(shake, .26); break;
        case 'grown': spray('spark', 9, x, .6, z, 2.4, 5, .6, .12, [0xc8f0a0, 0xffffff]); break;
        case 'goOff': spray(e.kind === 'pot' ? 'chip' : 'stuff', 16, x, .7, z, 7, 7, .8, .28, e.kind === 'molehill' ? SOIL : [0xffd24a, 0xe08a5c, 0xfff2d4]); spray('spark', 8, x, 1, z, 6, 5, .4, .14, GOLD); shake = Math.max(shake, .16); break;
        case 'ninelives': swirl = 1.2; sc = 0; ring(x, z, 4, 0xffe0a0, .9, .1, 1); spray('spark', 26, x, 1, z, 7, 8, .9, .18, GOLD); break;
        // the travellers inward
        case 'hurl': for (let i = 0; i < 5; i++) { const s = 7 + R() * 8, q = (R() - .5) * 4; B.spark.emit(x + (e.dx || 0), 1, z + (e.dz || 0), (e.dx || 0) * s - (e.dz || 0) * q, R() * 2, (e.dz || 0) * s + (e.dx || 0) * q, .2, .1, GOLD[i % 3]); } break;
        case 'planted': spray('stuff', 7, x, .2, z, 3.4, 4, .5, .26, CREAM); spray('spark', 7, x, .4, z, 4, 5, .35, .14, GOLD); shake = Math.max(shake, .07); break;
        case 'thornring': spray('spark', 14, x, .3, z, 8, 4, .4, .14, GOLD); break;
        case 'jaguar': if (!e.ghost) spray('stuff', 9, x, .3, z, 5, 2.4, .5, .3, CREAM); break;
        case 'jaguarLand': { const n = clamp(e.count || 0, 0, 8); spray('stuff', 10 + n, x, .3, z, 8, 4, .6, .32, CREAM); spray('spark', 12 + n * 2, x, .6, z, 10, 6, .45, .18, GOLD); shake = Math.max(shake, .14 + n * .025); break; }
        case 'spearBack': spray('spark', 6, state.player.x, 1.1, state.player.z, 2.4, 3, .3, .1, GOLD); break;
        case 'catSwipe': spray('spark', 9, x, .9, z, 9, 4, .32, .15, GOLD); break;
        case 'palm': for (let i = 0; i < 5; i++) { const s = 8 + R() * 6, q = (R() - .5) * 7; B.spark.emit(x + (e.dx || 0), 1, z + (e.dz || 0), (e.dx || 0) * s - (e.dz || 0) * q, R() * 1.5, (e.dz || 0) * s + (e.dx || 0) * q, .2, .1, GOLD[i % 3]); } break;
        case 'bloom': spray('paper', 4, x, 1.4, z, 2.4, 3, .8, .16, [0xffe6b0, 0xffb060, 0xfff6e0]); break;
        case 'brushed': spray('spark', 8, x, .9, z, 5, 4, .35, .14, [0xffffff, 0xffe0a0]); break;
        case 'handsJoin': spray('spark', 6 + Math.min(20, (e.count || 0) * 3), x, 1.1, z, 5, 6, .5, .15, GOLD); shake = Math.max(shake, .05 + Math.min(.16, (e.count || 0) * .02)); break;
        case 'letGo': spray('paper', 5 + (e.n || 1) * 3, x, 1, z, 6, 6, 1, .2, [0xffe6b0, 0xffa850, 0xfff6e0]); spray('spark', 4 + (e.n || 1) * 2, x, .9, z, 7, 5, .4, .16, GOLD); shake = Math.max(shake, e.full ? .16 : .07); break;
        case 'passOn': spray('paper', 3, x, 1.2, z, 2.4, 3, .6, .14, [0xffe6b0, 0xffb060]); break;
        case 'bulb': spray('spark', e.small ? 5 : 12, x, 1, z, 9, 3, .28, .15, [0xffffff, 0xfff0c8]); break;
        case 'photoFall': spray('paper', 10, x, .5, z, 7, 5, .9, .22, [0xffffff, 0xf4ecd8]); spray('stuff', 8, x, .2, z, 7, 2.4, .5, .28, CREAM); shake = Math.max(shake, .12 + Math.min(.14, (e.n || 1) * .03)); break;
        case 'fistLand': { const k = e.small ? .5 : e.big ? 1.6 : 1; spray('stuff', Math.round(10 * k), x, .2, z, 7 * k, 3 * k, .6, .32, CREAM); spray('spark', Math.round(9 * k), x, .5, z, 8 * k, 5, .4, .16, GOLD); shake = Math.max(shake, .15 * k); break; }
        case 'aftershock': spray('stuff', 8, x, .2, z, 9, 1.8, .5, .28, CREAM); shake = Math.max(shake, .08); break;
        case 'giantSweep': spray('stuff', 14, x + (e.dx || 0) * 2, .4, z + (e.dz || 0) * 2, 9, 2, .5, .32, CREAM); shake = Math.max(shake, .1); break;
        case 'starCollapse': { const k = e.weak ? .6 : 1; spray('spark', Math.round((14 + (e.n || 0) * 3) * k), x, 1, z, 13 * k, 7, .55, .2, GOLD); spray('stuff', 8, x, .4, z, 7, 4, .6, .3, CREAM); shake = Math.max(shake, (.12 + Math.min(.16, (e.n || 0) * .03)) * k); break; }
        case 'blackhole': shake = Math.max(shake, .3); spray('spark', 30, x, 1, z, 14, 9, .8, .2, GOLD); break;
        case 'thruster': spray('stuff', 9, x, .3, z, 6, 1.6, .5, .28, CREAM); break;
        case 'drumbeat': case 'gongRing': spray('spark', 6, x, .6, z, 7, 3, .35, .13, GOLD); shake = Math.max(shake, .06); break;
        // and what their own mind does
        case 'bounce': spray('stuff', 10, x, .4, z, 4, 8, .7, .28, [0xc8ffd8, 0xffffff]); spray('spark', 8, x, .5, z, 3, 9, .5, .13, [0xa8ffc0, 0xffffff]); break;
        case 'bounceLand': spray('stuff', 16, x, .2, z, 9, 3, .7, .34, CREAM); spray('spark', 14, x, .6, z, 9, 6, .5, .16, GOLD); ring(x, z, e.radius || 2.9, 0xffe0a0, .45); shake = Math.max(shake, .2); break;
        case 'reflect': spray('spark', 6, e.x2, 1, e.z2, 6, 4, .3, .16, [0xffffff, 0xffe8b8]); ring(e.x2, e.z2, 1.2, 0xffffff, .28, .1, 1); break;
        case 'bowled': spray('stuff', 8, x, .6, z, 6, 5, .6, .28, CREAM); shake = Math.max(shake, .12); break;
        case 'kick': spray('spark', 14, x, 1, z, 8, 5, .45, .18, GOLD); ring(x, z, 3, 0xffe0a0, .4, .1, 1); shake = Math.max(shake, .16); break;
        case 'stoned': spray('chip', 9, x, .8, z, 3.4, 4, .7, .16, [0xc8c4d4, 0x9c98b0]); ring(x, z, 1.4, 0xe4e0f0, .35); break;
        case 'splat': spray('stuff', 14, x, .3, z, 7, 5, .7, .32, [0xb060f0, 0x58e0a0, 0xe8c8ff]); shake = Math.max(shake, .1); break;
        case 'count': ring(x, z, 1.6 + e.n * .9, 0xffe0a0, .4, .12, 1); shake = Math.max(shake, .05 * e.n); break;
        case 'meet': ring(x, z, 7, 0xffffff, 1.6); ring(x, z, 4, 0xffe8b8, 1.2, .1, 1); break;
        case 'letIn': for (let i = 0; i < 5; i++) ring(x, z, 3 + i * 3.4, i & 1 ? 0xffffff : 0xffe6a8, 1 + i * .35, .08, 1); spray('spark', 60, x, 1.2, z, 12, 12, 2.2, .22, [0xffffff, 0xffe8b0, 0xd8b8ff, 0xb8ffd4]); break;
        // the ones who work at night
        case 'sprayHit': spray('spark', 2, x, .4, z, 3, 4, .3, .12, [0xffffff, 0xffc040]); break;
        case 'shapeBang': spray('stuff', 14 + Math.min(10, (e.count || 0) * 2), x, .4, z, 4 + (e.radius || 2) * 1.6, 8, .8, .24, [0xffc040, 0xfffaf0, 0xff8a20]); spray('spark', 10, x, .8, z, 7, 7, .45, .16, [0xffffff, 0xffd060]); shake = Math.max(shake, e.count > 2 ? .24 : .14); break;
        case 'doughThrow': spray('stuff', 2, x, 1, z, 2, 2, .3, .14, 0xfff4e0); break;
        case 'doughLand': spray('stuff', 4, x, .5, z, 3, 3, .45, .2, 0xfff4e0); break;
        case 'golden': spray('spark', 6, x, 1, z, 2.6, 5, .5, .14, GOLD); break;
        case 'burnt': spray('stuff', 4, x, .8, z, 1.6, 3, .8, .26, [0x3c3444, 0x5c5064]); break;
        case 'pin': spray('stuff', 6, x, .3, z, 6, 2, .5, .26, 0xfff4e0); shake = Math.max(shake, .05); break;
        case 'doughBurst': if (e.gold) { spray('stuff', 11, x, .7, z, 7, 7, .8, .3, [0xffe0a0, 0xe89838, 0xfff4e0]); spray('spark', e.best ? 18 : 9, x, .8, z, 8, 7, .5, .19, GOLD); shake = Math.max(shake, e.best ? .16 : .1); } else spray('stuff', 5, x, .5, z, 4, 4, .5, .22, e.burnt ? [0x3c3444, 0x5c5064] : 0xfff4e0); break;
        case 'batch': if (e.gold > 2) { spray('spark', 10 + e.gold * 3, x, 1, z, 10, 8, .7, .2, GOLD); shake = Math.max(shake, .14 + e.gold * .02); } break;
        case 'mop': spray('stuff', 4, x + (e.dx || 0) * 1.5, .2, z + (e.dz || 0) * 1.5, 3, 2.6, .5, .2, [0xffffff, 0xb8ecff]); break;
        case 'slip': spray('stuff', 5, x, .3, z, 3, 4, .5, .2, [0xffffff, 0xb8ecff]); break;
        case 'shock': for (const q of (e.spots || []).slice(0, 14)) spray('spark', 4, q.x, .3, q.z, 5, 8, .4, .17, [0xffffff, 0xffe860, 0xa8ecff]); shake = Math.max(shake, .06 + Math.min(.2, (e.count || 0) * .03)); break;
        case 'floodWave': spray('stuff', 24, x, .3, z, 11, 5, .8, .34, [0xffffff, 0xb8ecff, 0x7cd8f0]); shake = Math.max(shake, .16); break;
        case 'fizz': spray('stuff', 12, x, .4, z, 6, 6, .7, .24, [0xffffff, 0xb8ecff]); break;
        case 'pullOff': spray('stuff', 8, x, .2, z, 4, 1.8, .6, .32, [0xb8b0c8, 0xe4dcec]); break;
        case 'getIn': spray('stuff', 5, x, .8, z, 4, 4, .5, .22, CREAM); spray('spark', 5, x, 1, z, 4, 5, .35, .14, GOLD); break;
        case 'meterFull': spray('spark', 16, x, 2.6, z, 5, 5, .7, .16, GOLD); break;
        case 'brake': for (let i = 0; i < 12; i++) { const s = 6 + R() * 6, q = (R() - .5) * 7; B.stuff.emit(x, .2, z, (e.dx || 0) * s - (e.dz || 0) * q, 1 + R() * 2, (e.dz || 0) * s + (e.dx || 0) * q, .5, .2 + R() * .16, CREAM); } shake = Math.max(shake, .1); break;
        case 'faresLand': { const k = clamp((e.fares || 0) / 5, .25, 1.2) + (e.meter || 0) * .5; spray('stuff', Math.round(12 * k) + 5, x, .3, z, 8, 5, .8, .34, CREAM); spray('spark', Math.round(14 * k) + 5, x, .7, z, 10, 7, .5, .19, GOLD); shake = Math.max(shake, .1 + .12 * k); break; }
        case 'honk': shake = Math.max(shake, .07); break;
        case 'beltHeld': spray('spark', 16, x, 1, z, 7, 5, .4, .16, [0xffffff, 0xffe0a0]); shake = Math.max(shake, .14); break;
        case 'plug': spray('spark', 6, x, 1.2, z, 4, 4, .32, .14, [0xffffff, 0xffe48c]); break;
        case 'call': spray('spark', 8 + Math.min(18, (e.count || 0) * 4), x, 1.1, z, 9, 6, .45, .18, [0xffffff, 0xffe48c, 0xffb040]); shake = Math.max(shake, .06 + Math.min(.2, (e.count || 0) * .035)); break;
        case 'buzz': case 'overheard': spray('spark', 3, x, 1.2, z, 3, 3, .25, .12, [0xffffff, 0xffe48c]); break;
        case 'handset': spray('stuff', 6, x, .8, z, 5, 3, .4, .22, CREAM); break;
        // and what their places do
        case 'busTurn': shake = Math.max(shake, .2); break;
        case 'intoSide': spray('stuff', 8, x, .6, z, 5, 4, .6, .28, CREAM); spray('spark', 7, x, .8, z, 6, 4, .4, .16, GOLD); shake = Math.max(shake, .12); break;
        case 'plateBreak': spray('chip', 16, x, .4, z, 7, 6, .8, .22, [0xffffff, 0xf4e8dc, 0xd8505c]); shake = Math.max(shake, .1); break;
        case 'plateKick': spray('spark', 9, x, .4, z, 6, 4, .4, .15, GOLD); break;
        case 'washerBurst': spray('stuff', 26, x, .8, z, 10, 6, 1, .4, [0xffffff, 0xb8ecff, 0xffd8f0]); shake = Math.max(shake, .2); break;
        case 'tilesShock': shake = Math.max(shake, .18); break;
        case 'bowl': spray('spark', 8, x, .4, z, 5, 3, .4, .14, GOLD); break;
        case 'pinsFly': spray('chip', 12, x, .8, z, 9, 8, .9, .26, [0xffffff, 0xf4e8dc, 0xe84c50]); shake = Math.max(shake, .22); break;
        case 'strikeOut': spray('paper', 40, x, 3, z, 10, 6, 1.6, .26, [0xffc83c, 0x3cb8f0, 0xf05c8c]); shake = Math.max(shake, .3); break;
        // the way home
        case 'footstep': spray('stuff', 18, x, .2, z, 9, 2.4, .9, .42, CREAM); shake = Math.max(shake, .22); break;
        case 'through': spray('stuff', 6, x, .2, z, 3, 3, .5, .26, 0xffffff); break;
        case 'thrown': spray('stuff', e.uid ? 4 : 10, x, .7, z, 5, 4, .6, .26, CREAM); if (!e.uid) shake = Math.max(shake, .2); break;
        case 'reaction': swirl = Math.max(swirl, .7); sc = 1; ring(x, z, 3, 0xffe0a0, .7, .1, 1); break;
        case 'win': swirl = 1.5; break;
      }
    },
    update(state, dt, time) {
      for (const k in B) B[k].update(dt, time); nips = Math.max(0, nips - dt * 30);
      for (const o of stars) if (o.t < 1) { o.t = Math.min(1, o.t + dt / .17); o.m.material.uniforms.uT.value = o.t; if (o.t >= 1) o.m.visible = false; }
      for (const o of rings) if (o.t < 1) { o.t = Math.min(1, o.t + dt / o.d); o.m.material.uniforms.uT.value = o.t; if (o.t >= 1) o.m.visible = false; }
      lit = Math.max(0, lit - dt * 1.8); shake = Math.max(0, shake - dt * (1 + shake * 2.2)); zoom = Math.max(0, zoom - dt * 2.6);
      if (swirl > 0) { swirl -= dt; const p = state.player; for (let i = 0; i < 2; i++) { const a = time * 9 + i * Math.PI, h = (1.2 - swirl % 1.2) * 1.9; B.spark.emit(p.x + Math.sin(a) * .95, .2 + h, p.z + Math.cos(a) * .95, Math.cos(a) * 1.5, 1.4, -Math.sin(a) * 1.5, .6, .1, sc && i ? 0xffffff : THREAD); } }
      let n = 0; for (const e of state.enemies) if (e.stun > .15 && n < 69) { const big = clamp((e.radius || .5) / .55, .8, 2.4), y = enemies.top(e) + .25; for (let i = 0; i < 3; i++) { const a = time * 4 + i * 2.094; M.compose(P.set(e.x + Math.sin(a) * .5 * big, y + Math.sin(a * 2) * .06, e.z + Math.cos(a) * .5 * big), Q.setFromEuler(E.set(.5, a, .3)), S.setScalar(big)); for (const m of dizzy) m.setMatrixAt(n, M); n++; } } for (const m of dizzy) { m.count = n; if (n) m.instanceMatrix.needsUpdate = true; }
      n = 0; for (const e of state.enemies) if (e.marked > 0 && n < 32) { const big = clamp((e.radius || .5) / .55, .9, 2), s = big * Math.min(1, e.marked * 4); M.compose(P.set(e.x, enemies.top(e) + (e.stun > .15 ? .6 : .38) * big, e.z), Q.setFromEuler(E.set(-.5, Math.sin(time * 2 + e.uid) * .6, 0)), S.setScalar(s)); for (const m of franks) m.setMatrixAt(n, M); n++; } for (const m of franks) { m.count = n; if (n) m.instanceMatrix.needsUpdate = true; }
    },
  };
}
