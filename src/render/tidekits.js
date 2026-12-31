// What the five who go under the sea do, made visible: a bubble and whoever is in it, lines that go slack and taut, rings that float home,
// one house after another, and currents. Reads `state.kit` and tolerates any part of it being absent. Red belongs to what hurts.
import * as THREE from 'three';
import { U, clamp, smooth } from './shared.js';
import { cyl, sph, tor, taper } from './build.js';
import { Rope } from './thread.js';
import { mark, place, solo } from './petkits.js';
import { soap } from './tidehazards.js';
import { SHELL_KINDS, SWIMMERTOOLS, shellInto } from './tideswimmers.js';

const PI = Math.PI, TAU = PI * 2, S = Math.sin, C = Math.cos, R = Math.random;
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), E = new THREE.Euler();
const TONES = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';
const seat = (o, doll, x, y, z) => { const g = doll?.group; if (!g) return o.set(x, y, z); return o.set(g.position.x, y, g.position.z); };
const gone = (e, r) => clamp(e, 0, 1) * r;

// ---------------------------------------------------------------- the Diving Bell: a bubble, whoever is in it, and the end of it
function createBubble(scene, waves) {
  const N = 4, big = Array.from({ length: N }, () => { const m = soap(scene); m.renderOrder = 8; m.material.uniforms.uBold.value = 1; return m; }), was = Array.from({ length: N }, () => ({ id: 0, s: 0, f: 0, hop: 0 })), late = Array.from({ length: 5 }, () => { const m = soap(scene); m.renderOrder = 9; m.material.uniforms.uBold.value = 1; return { m, t: 1, r: 1 }; }); let li = 0;
  // How far it will reach when it goes, and how full it is: one pip for each place, lit when somebody is in it.
  const reach = Array.from({ length: N }, () => mark(scene, `float g=atan(v.x,v.y); a=smoothstep(.030,.012,abs(r-.965))*(.45+.4*uT)*step(-.35,sin(g*26.-uTime*1.4)); a=max(a,smoothstep(.96,.2,r)*(.06+.10*uT)); float n=uRoom, k=floor((g/6.28318+.5)*n), f=fract((g/6.28318+.5)*n)-.5; float d=length(vec2(f*6.28318*uIn/n,(r-uIn))); float lit=step(k+.5,uHave); a=max(a,smoothstep(.052,.034,d)*mix(.42,1.,lit)); c=mix(uC,vec3(1.,.80,.30),max(lit*smoothstep(.07,.04,d),uT));`, { uRoom: { value: 6 }, uHave: { value: 0 }, uIn: { value: .6 } }, 4)), shade = Array.from({ length: N }, () => mark(scene, 'a=smoothstep(1.,.15,r)*.42; c=uC;', {}, 3));
  const B = 46, bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec3 n,e; void main(){ vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.); n=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal); e=normalize(-p.xyz); gl_Position=projectionMatrix*p; }', fragmentShader: `varying vec3 n,e; void main(){ float f=1.-abs(dot(normalize(n),normalize(e))); float g=smoothstep(.93,.97,dot(normalize(n),normalize(vec3(-.45,.65,.6)))); vec3 c=mix(vec3(.62,.96,1.),vec3(1.,.86,.62),smoothstep(-.4,.7,n.y)); gl_FragColor=vec4(c+g,.16+pow(f,2.)*.8+g); ${TONES}}` }), B); bub.frustumCulled = false; bub.visible = false; bub.renderOrder = 9; scene.add(bub);
  const drops = Array.from({ length: 34 }, () => ({ t: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: .1, in: 1 })), mouth = new THREE.Vector3(); let di = 0, puff = 0;
  const drop = (x, y, z, vx, vy, vz, s, life) => Object.assign(drops[di++ % drops.length], { t: 0, x, y, z, vx, vy, vz, s, in: life });
  const findMouth = (doll, p) => { let o = null; doll?.parts?.hand?.traverseVisible((q) => { if (q.name === 'mouth') o = q; }); if (o) { o.updateWorldMatrix(true, false); return mouth.setFromMatrixPosition(o.matrixWorld); } return mouth.set(p.x + S(p.facing) * .8, 1.5, p.z + C(p.facing) * .8); };
  return {
    clear() { for (let i = 0; i < N; i++) { big[i].visible = reach[i].visible = shade[i].visible = false; was[i].id = 0; } for (const o of late) { o.t = 1; o.m.visible = false; } for (const o of drops) o.t = 1; bub.visible = false; },
    event(e) {
      if (e.type === 'bigPop') {
        const o = late[li++ % late.length]; Object.assign(o, { t: 0, r: e.r || 1, R: e.radius }); o.m.position.set(e.x, (e.r || 1) * .95, e.z);
        waves.ring(e.x, e.z, e.radius, e.count > 2 ? 0xffd070 : 0xc8f8ff, .42); waves.ring(e.x, e.z, e.radius * .66, 0xffffff, .3); if (e.count > 2) waves.ring(e.x, e.z, e.radius * 1.3, 0xffe8a8, .55);
        for (let i = 0, n = e.again ? 8 : 16; i < n; i++) { const a = i / n * TAU + R() * .3, v = e.radius * (1.6 + R() * 1.4); drop(e.x + S(a) * e.r * .8, e.r * (.4 + R()), e.z + C(a) * e.r * .8, S(a) * v, 2 + R() * 5, C(a) * v, .1 + R() * .16, .5 + R() * .4); }
      } else if (e.type === 'bubblePop') waves.ring(e.x, e.z, .8, 0xd8fbff, .22);
      else if (e.type === 'airPuff') { waves.ring(e.x, e.z, e.radius, 0xd8fbff, .3); waves.ring(e.x, e.z, e.radius * .6, 0xffffff, .22); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; drop(e.x + S(a) * .7, .7 + R() * .6, e.z + C(a) * .7, S(a) * 7, 1 + R() * 2, C(a) * 7, .09 + R() * .1, .4); } }
      else if (e.type === 'swallow') { const w = was.reduce((m, q, i) => big[i].visible && (!m || Math.hypot(big[i].position.x - e.x, big[i].position.z - e.z) < m.d) ? { d: Math.hypot(big[i].position.x - e.x, big[i].position.z - e.z), q } : m, null); if (w) w.q.hop = 1; for (let i = 0; i < 4; i++) drop(e.x, .5 + R(), e.z, (R() - .5) * 4, 2 + R() * 3, (R() - .5) * 4, .07 + R() * .08, .45); }
    },
    update(k, state, dt, time, on, doll) {
      const list = on ? k?.bubbles || [] : [], p = state.player; let i = 0;
      for (const b of list) { if (i >= N) break; const w = was[i], m = big[i]; if (w.id !== b.id) Object.assign(w, { id: b.id, s: .15, f: 0, hop: 0 }); w.s += (b.r - w.s) * Math.min(1, dt * 13); w.hop = Math.max(0, w.hop - dt * 3.2); const full = b.list.length >= (k.room || 6) ? 1 : 0; w.f += (full - w.f) * Math.min(1, dt * 7);
        const v = Math.min(1, Math.hypot(b.vx || 0, b.vz || 0) / 9), j = w.hop * S(w.hop * 13) * .13 + S(time * 5 + b.id) * .025 + w.f * S(time * 16) * .025, s = w.s * 1.03; m.visible = true; m.position.set(b.x, s * .93 + .08 + Math.abs(S(time * 3 + b.id)) * .05, b.z); m.rotation.set(0, Math.atan2(b.vx || 0, b.vz || 1), 0); m.scale.set(s * (1 - v * .06 + j), s * (1 - v * .05 - j), s * (1 + v * .13 + j)); m.material.uniforms.uGold.value = w.f * (.75 + S(time * 9) * .25);
        const far = b.reach || b.r + 1.35, g = reach[i], room = k.room || 6; g.u.uRoom.value = room; g.u.uHave.value = b.list.length; g.u.uIn.value = clamp((b.r * .78) / far, .3, .8); g.u.uT.value = w.f; g.u.uC.value.set(0xd8fbff); place(g, b.x, b.z, 0, far, .95, .065); shade[i].u.uC.value.set(0x14284c); place(shade[i], b.x, b.z, 0, w.s * 1.02, .9, .05); i++; }
      for (; i < N; i++) { big[i].visible = reach[i].visible = shade[i].visible = false; was[i].id = 0; }
      for (const o of late) { if (o.t >= 1) { o.m.visible = false; continue; } o.t += dt / .16; const u = Math.min(1, o.t); o.m.visible = u < 1; o.m.scale.setScalar(o.r + (o.R - o.r) * (1 - (1 - u) ** 2)); o.m.material.uniforms.uGold.value = 1 - u; }
      // The breath itself, from the horn to the bubble.
      if (on && k?.blowing && list.length && (puff -= dt) <= 0) { puff = .055; const b = list[Math.floor(R() * list.length)], q = findMouth(doll, p), dx = b.x - q.x, dy = b.r - q.y, dz = b.z - q.z, d = Math.hypot(dx, dy, dz) || 1, L = Math.min(.5, Math.max(.12, (d - b.r) / 17)), sp = Math.max(0, d - b.r * .8) / L; drop(q.x, q.y, q.z, dx / d * sp + (R() - .5) * 1.2, dy / d * sp + (R() - .3), dz / d * sp + (R() - .5) * 1.2, .06 + R() * .09, L); }
      let n = 0; for (const o of drops) { if (o.t >= 1) continue; o.t += dt / o.in; o.x += o.vx * dt; o.y = Math.max(.08, o.y + o.vy * dt); o.z += o.vz * dt; const s = o.s * S(Math.min(1, o.t * .9 + .1) * PI) + .001; if (n < B) bub.setMatrixAt(n++, M.compose(P.set(o.x, o.y, o.z), Q.identity(), V.setScalar(s))); }
      for (const q of on ? k?.small || [] : []) if (n < B) { const s = .4 * (1 + S(time * 11 + q.id) * .08); bub.setMatrixAt(n++, M.compose(P.set(q.x, .8 + S(time * 5 + q.id * 2) * .15, q.z), Q.identity(), V.setScalar(s))); }
      bub.count = n; bub.visible = n > 0; if (n) bub.instanceMatrix.needsUpdate = true;
    },
  };
}

// ---------------------------------------------------------------- the Angler: lines, slack and taut
function createCast(scene, waves) {
  const N = 12, SEG = 22, mats = Array.from({ length: N }, () => new THREE.MeshBasicMaterial({ color: 0xffffff })), lines = mats.map((m) => { const r = new Rope(SEG, m); r.mesh.castShadow = false; scene.add(r.mesh); return r; });
  const floats = Array.from({ length: N }, () => solo(scene, (p) => { p.add(sph(.15, 16, 12), { m: 'gloss', c: 0xf06848, p: [0, .06, 0] }); p.add(sph(.152, 16, 7, 0, TAU, PI / 2, PI / 2), { m: 'gloss', c: 0xffffff, p: [0, .06, 0] }); p.add(cyl(.02, .02, .22, 6), { m: 'gloss', c: 0xffb43c, p: [0, .26, 0] }); p.add(tor(.09, .022, 14, 6, PI * 1.35), { m: 'steel', c: 0xf0f4ff, p: [0, -.2, 0], r: [0, 0, PI] }); }));
  // Round what is hooked: a ring that closes in; when it meets the inner one, it is time.
  const bite = Array.from({ length: N }, () => mark(scene, 'float k=mix(1.,.60,uT); float ta=step(.5,uTaut); a=max(smoothstep(.075,.03,abs(r-.60)),smoothstep(.10,.035,abs(r-k))); float g=atan(v.x,v.y); a=max(a,ta*step(r,.6)*(.28+.2*sin(uTime*26.))); a=max(a,ta*smoothstep(.09,.03,abs(r-.82))*step(.2,sin(g*8.+uTime*10.))); c=mix(uC,vec3(1.,.72,.12),ta); a*=mix(.55,1.,max(ta,uT));', { uTaut: { value: 0 } }, 4));
  const down = Array.from({ length: N }, () => mark(scene, 'float k=mix(1.,.2,uT); a=max(smoothstep(.09,.03,abs(r-.93)),smoothstep(.1,.03,abs(r-k)))+step(r,.93)*.14;', {}, 4)), tip = new THREE.Vector3(); let hot = 0;
  const findTip = (doll, p) => { let o = null; doll?.parts?.hand?.traverseVisible((q) => { if (q.name === 't2') o = q; }); if (o) { o.updateWorldMatrix(true, false); return tip.set(0, -.02, .6).applyMatrix4(o.matrixWorld); } return tip.set(p.x + S(p.facing) * 1.6, 1.9, p.z + C(p.facing) * 1.6); };
  return {
    clear() { for (let i = 0; i < N; i++) lines[i].mesh.visible = floats[i].g.visible = bite[i].visible = down[i].visible = false; },
    event(e) {
      if (e.type === 'plop') { waves.ring(e.x, e.z, .8, 0xd8f4ff, .3); waves.ring(e.x, e.z, .45, 0xffffff, .22); } else if (e.type === 'hookSet') waves.ring(e.x, e.z, 1.2, 0xffd070, .26);
      else if (e.type === 'bites') hot = 1; else if (e.type === 'reelIn') waves.ring(e.x, e.z, e.taut ? 2.3 : 1.5, e.taut ? 0xffc040 : 0xe8e4f0, .3);
      else if (e.type === 'fishLand') { waves.ring(e.x, e.z, e.radius, e.taut ? 0xffb430 : 0xffe8c0, .38); waves.ring(e.x, e.z, e.radius * .6, 0xffffff, .28); if (e.taut) waves.ring(e.x, e.z, e.radius * 1.4, 0xffe49c, .5); }
      else if (e.type === 'rodSweep') waves.fan(e.x, e.z, 0, e.radius, 6.29, 0xffe0a0, .3);
    },
    update(k, state, dt, time, on, doll, enemies) {
      const p = state.player, list = on ? [...(k?.hooks || []), ...(k?.air || []).filter((a) => a.t >= 0)].slice(0, N) : []; hot = Math.max(0, hot - dt * 4); if (list.length) findTip(doll, p); let d = 0;
      for (let i = 0; i < N; i++) {
        const h = list[i], r = lines[i], f = floats[i], b = bite[i]; if (!h) { r.mesh.visible = f.g.visible = b.visible = false; continue; }
        const e = h.e || h.list?.[0], g = e && enemies?.get?.(e.uid)?.group?.position, x = g?.x ?? h.x ?? e?.x, z = g?.z ?? h.z ?? e?.z, y = h.e ? .8 + (e.y || 0) : (g ? .8 + (e.y || 0) : h.y ?? .4), tight = h.e ? 1 : h.state === 'set' ? k.tight || 0 : 0, sag = (1 - tight) * Math.min(1.5, .3 + Math.hypot(x - tip.x, z - tip.z) * .13);
        for (let j = 0; j < SEG; j++) { const u = j / (SEG - 1); r.p[j * 3] = tip.x + (x - tip.x) * u + S(u * PI * 9 + time * 70) * .035 * tight * tight * S(u * PI); r.p[j * 3 + 1] = Math.max(.08, tip.y + (y - tip.y) * u - S(u * PI) * sag); r.p[j * 3 + 2] = tip.z + (z - tip.z) * u; }
        r.skin(SEG, .024 + tight * .02); mats[i].color.setHex(0xe8f0ff).lerp(K.setHex(k.taut || h.e ? 0xffa820 : 0xffe0a0), tight * .9);
        f.g.visible = !h.e; if (!h.e) { f.g.position.set(x, y + (h.state === 'wait' ? S(time * 8) * .05 : 0), z); f.g.rotation.set(h.state === 'fly' ? time * 14 : 0, 0, S(time * 5 + i) * .2); f.g.scale.setScalar(1.15); }
        if (h.state === 'set') { b.u.uT.value = tight; b.u.uTaut.value = k.taut ? 1 : 0; b.u.uC.value.set(0xfff0d4); place(b, x, z, 0, (e?.radius || .8) * 1.75, 1, .075); } else b.visible = false;
        if (h.e && !h.e._def?.boss) { const m = down[d++]; m.u.uT.value = clamp(h.t / h.dur, 0, 1); m.u.uC.value.set(h.taut ? 0xffb030 : 0xffe8c4); place(m, h.tx, h.tz, 0, 2.3, .9, .07); }
      } for (; d < N; d++) down[d].visible = false;
    },
  };
}
const K = new THREE.Color();

// ---------------------------------------------------------------- the Lifeguard: whatever floats comes back
function createRing(scene, waves) {
  const BUILD = {
    lifering: (p) => { p.add(tor(.72, .27, 40, 16), { m: 'gloss', c: 0xfff8ee, c2: 0xd8ccd8, r: [PI / 2, 0, 0] }); for (let i = 0; i < 4; i++) p.add(tor(.72, .283, 12, 16, .55), { m: 'gloss', c: 0xf06848, r: [PI / 2, 0, i * PI / 2 + .5] }); p.add(tor(1, .035, 44, 6), { m: 'thread', c: 0xffd070, r: [PI / 2, 0, 0] }); },
    rescuecan: (p) => { const q = p.part('can', [0, -.02, 0], [0, 0, 0]); SWIMMERTOOLS.rescuecan(q.part('in', [0, .25, -.3])); q.children[0].pos = [0, .25, -.3]; },
    armbands: (p) => { p.add(tor(.62, .32, 30, 14), { m: 'gloss', c: 0xffb43c, c2: 0xe88420, r: [PI / 2, 0, 0] }); for (let i = 0; i < 7; i++) p.add(sph(.09, 10, 7), { m: 'gloss', c: 0xffffff, p: [S(i * .9) * .66, .29, C(i * .9) * .66], s: [1, .4, 1] }); p.add(cyl(.05, .06, .16, 9), { m: 'gloss', c: 0x5cc8d8, p: [.62, .32, 0] }); },
  };
  const pools = {}, water = Array.from({ length: 12 }, () => mark(scene, 'float w=sin(r*22.-uTime*7.); a=smoothstep(1.,.55,r)*(.18+.3*step(.4,w)); a=max(a,smoothstep(.07,.02,abs(r-.66))*.5);', {}, 3)), tails = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2).translate(0, 0, .5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uA: { value: 0 }, uTime: U.uTime }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float uA,uTime; void main(){ float x=abs(v.x-.5)*2.; float l=step(.45,fract(v.x*5.))*smoothstep(1.,.5,x); float a=(l*.75+.25*smoothstep(1.,.2,x))*v.y*uA; if(a<.01) discard; gl_FragColor=vec4(mix(vec3(1.,.72,.24),vec3(1.),l*.5),a); ${TONES}}` })); m.visible = false; m.frustumCulled = false; m.renderOrder = 4; scene.add(m); return m; });
  // Where they will come: a dotted way home from each.
  const DOTS = 90, dots = new THREE.InstancedMesh(new THREE.CircleGeometry(.1, 10).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe6b0, transparent: true, opacity: .55, depthWrite: false }), DOTS); dots.frustumCulled = false; dots.renderOrder = 3; dots.visible = false; scene.add(dots); let style = '';
  return {
    clear() { for (const n in pools) for (const q of pools[n]) q.g.visible = false; for (const w of water) w.visible = false; for (const t of tails) t.visible = false; dots.visible = false; },
    event(e) {
      if (e.type === 'ringOn') waves.ring(e.x, e.z, 1.3, 0xffd890, .24); else if (e.type === 'ringRush') waves.ring(e.x, e.z, 1.2 + Math.min(6, e.n) * .12, 0xffb840, .22); else if (e.type === 'plop') waves.ring(e.x, e.z, .8, 0xd8f4ff, .3);
      else if (e.type === 'whistle') { for (let i = 0; i < 3; i++) waves.ring(e.x, e.z, 2 + i * 1.4, i & 1 ? 0xffffff : 0xffc850, .3 + i * .1); } else if (e.type === 'shout') waves.fan(e.x, e.z, 0, e.radius, 6.29, 0xffe0a0, .34, 1); else if (e.type === 'allHome' && e.count) { waves.ring(e.x, e.z, 1.8 + Math.min(8, e.count) * .3, 0xffb030, .45); waves.ring(e.x, e.z, 1.4, 0xffffff, .3); }
    },
    update(k, state, dt, time, on) {
      const id = BUILD[state.needleId] ? state.needleId : 'lifering', pool = (pools[id] ||= []); if (style !== id) { for (const q of pools[style] || []) q.g.visible = false; style = id; }
      const L = on ? k?.rings || [] : [], p = state.player, size = (k?.r || 1); while (pool.length < Math.min(12, L.length)) pool.push(solo(scene, BUILD[id])); let n = 0;
      for (let i = 0; i < 12; i++) {
        const q = L[i], o = pool[i], w = water[i], t = tails[i]; if (!q) { if (o) o.g.visible = false; w.visible = t.visible = false; continue; } const fl = q.state === 'float', ru = q.state === 'rush', dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz) || 1, a = ru ? Math.atan2(dx, dz) : Math.atan2(q.dx, q.dz);
        o.g.visible = true; o.g.position.set(q.x, fl ? .24 + S(time * 2.6 + q.id) * .09 : .75, q.z); if (id === 'rescuecan') o.g.rotation.set(0, fl ? q.spin : a, ru || !fl ? time * 14 : S(time * 2 + q.id) * .15); else o.g.rotation.set(fl ? S(time * 2.1 + q.id) * .1 : S(q.spin) * .14, q.spin, fl ? C(time * 1.8 + q.id) * .1 : .12); o.g.scale.setScalar((id === 'rescuecan' ? 2.3 : 1.02) * size * (ru ? 1.12 : 1));
        if (fl) { w.u.uC.value.set(0xe8fbff); place(w, q.x, q.z, 0, size * 1.5, .9, .06); for (let j = 1; j < d / .85 - 1 && n < DOTS; j++) { const u = (j + (time * 1.6 % 1)) * .85 / d; if (u < 1) dots.setMatrixAt(n++, M.compose(P.set(q.x + dx * u, .065, q.z + dz * u), Q.identity(), V.setScalar(.55 + .5 * u))); } } else w.visible = false;
        t.visible = !fl; if (!fl) { t.position.set(q.x - S(a) * (ru ? 3.2 : 2.2), .42, q.z - C(a) * (ru ? 3.2 : 2.2)); t.rotation.y = a; t.scale.set(size * 1.7, 1, ru ? 3.2 : 2.2); t.material.uniforms.uA.value = ru ? .95 : .55; }
      }
      dots.count = n; dots.visible = n > 0; if (n) dots.instanceMatrix.needsUpdate = true; void gone;
    },
  };
}

// ---------------------------------------------------------------- the Hermit Crab: one house after another
function createShells(scene, waves) {
  const made = {}, get = (make, kind) => { const l = (made[make + kind] ||= []); let o = l.find((q) => !q.used); if (!o) { o = solo(scene, (p) => shellInto(p, make, kind)); l.push(o); } o.used = true; o.g.visible = true; return o; }, rest = () => { for (const k in made) for (const o of made[k]) { o.used = false; o.g.visible = false; } };
  const worn = mark(scene, 'float g=atan(v.x,-v.y)/6.2832+.5; float ln=smoothstep(.10,.045,abs(r-.88)); float full=step(g,uT), hot=step(.7,uT); a=ln*mix(.22,.95,full); a=max(a,hot*smoothstep(.06,.02,abs(r-.70))*step(0.,sin(g*62.8-uTime*9.))*.9); c=mix(vec3(1.,.94,.82),vec3(1.,.66,.08),max(hot,uT*.5)); a*=mix(1.,.75+.25*sin(uTime*16.),hot);', {}, 4);
  const shots = Array.from({ length: 6 }, () => ({ t: 1, m: mark(scene, 'float x=abs(v.x), u=.5-v.y*.5; float hd=smoothstep(uT*1.5+.02,uT*1.5-.25,u)*smoothstep(uT*1.5-1.,uT*1.5-.5,u); a=smoothstep(1.,.15,x)*hd*(1.-uT)+smoothstep(.12,.02,abs(x-.86))*(1.-uT)*.6; c=mix(uC,vec3(1.),smoothstep(.5,0.,x));', {}, 5) })); let si = 0;
  const spines = new THREE.InstancedMesh(taper([[0, 0, 0], [0, .5, 0], [0, 1, 0]], (t) => .11 * (1 - t) + .006, 5, 7), new THREE.MeshStandardMaterial({ color: 0xc8a8ff, emissive: 0x8c5cd8, emissiveIntensity: .5, roughness: .4 }), 48); spines.frustumCulled = false; spines.visible = false; scene.add(spines); const pr = Array.from({ length: 3 }, () => ({ t: 1, x: 0, z: 0, r: 1 })); let pi = 0;
  const line = (e) => { const o = shots[si++ % 6], dx = e.x2 - e.x, dz = e.z2 - e.z; Object.assign(o, { t: 0, x: (e.x + e.x2) / 2, z: (e.z + e.z2) / 2, l: Math.hypot(dx, dz) / 2, a: Math.atan2(dx, dz) }); };
  return {
    clear() { rest(); worn.visible = spines.visible = false; for (const o of shots) { o.t = 1; o.m.visible = false; } for (const q of pr) q.t = 1; },
    event(e) {
      const a = Math.atan2(e.dx || 0, e.dz || 1);
      if (e.type === 'shellUse') { if (e.kind === 'conch') waves.fan(e.x, e.z, a, 5.6, 1.25, 0xffd090, .34, 1); else if (e.kind === 'auger') line(e); else if (e.kind === 'scallop') waves.fan(e.x, e.z, a, 3.6, 2.5, 0xffb8b0, .22); else if (e.kind === 'urchin') { Object.assign(pr[pi++ % 3], { t: 0, x: e.x2, z: e.z2, r: e.radius }); waves.ring(e.x2, e.z2, e.radius, 0xd8b8ff, .3); } else waves.fan(e.x, e.z, a, 2.6, 1.7, 0xffc890, .18); }
      else if (e.type === 'shellBurst') { waves.ring(e.x, e.z, e.radius, 0xffb838, .4); waves.ring(e.x, e.z, e.radius * .6, 0xffffff, .28); if (e.hard > 2.4) waves.ring(e.x, e.z, e.radius * 1.35, 0xffe49c, .5); } else if (e.type === 'shellCracks') waves.ring(e.x, e.z, 1.7, 0xffb030, .4); else if (e.type === 'moveIn') waves.ring(e.x, e.z, 1.3, 0xffffff, .26); else if (e.type === 'shellFound') waves.ring(e.x, e.z, 1.1, 0xffe0b0, .4, .7); else if (e.type === 'snapsBoth') waves.fan(e.x, e.z, 0, e.radius, 6.29, 0xffc890, .26); else if (e.type === 'shellHolds') { waves.ring(e.x, e.z, 1.9, 0xfff4d8, .45); waves.ring(e.x, e.z, 1.3, 0xffb840, .35); }
    },
    trail: [],
    update(k, state, dt, time, on) {
      rest(); const p = state.player, make = ['tincans', 'goodchina'].includes(state.needleId) ? state.needleId : 'seashells', T = this.trail; if (!T.length || Math.hypot(T[0].x - p.x, T[0].z - p.z) > .16) { if (T.length && Math.hypot(T[0].x - p.x, T[0].z - p.z) > 4) T.length = 0; T.unshift({ x: p.x, z: p.z }); if (T.length > 60) T.pop(); }
      if (!on || !k) { worn.visible = false; return; }
      // The ones it might move into come along behind, in a row.
      k.next?.forEach((kind, i) => { const at = T[Math.min(T.length - 1, 8 + i * 6)] || p, back = Math.min(1, T.length / (10 + i * 6)), x = at.x - S(p.facing) * (1 - back) * (1.2 + i * .8), z = at.z - C(p.facing) * (1 - back) * (1.2 + i * .8), to = T[Math.max(0, Math.min(T.length - 1, 8 + i * 6) - 3)] || p, o = get(make, kind); o.g.position.set(x, .03 + Math.abs(S(time * 7 + i * 1.7)) * .09, z); o.g.rotation.set(0, Math.atan2(to.x - x, to.z - z) || 0, S(time * 7 + i) * .1); o.g.scale.setScalar(i ? .62 : .8); });
      for (const q of k.thrown || []) { const o = get(make, q.kind); o.g.position.set(q.x, q.y || .6, q.z); o.g.rotation.set(time * 17, q.id * 2, time * 9); o.g.scale.setScalar(1.35 + (q.wear || 0) * .3); }
      if (k.shell && state.fighting) { worn.u.uT.value = k.wear || 0; place(worn, p.x, p.z, 0, 1.2, .92, .07); } else worn.visible = false;
      for (const o of shots) { if (o.t >= 1) { o.m.visible = false; continue; } o.t = Math.min(1, o.t + dt / .28); o.m.u.uT.value = o.t; o.m.u.uC.value.set(0xffd894); place(o.m, o.x, o.z, o.a + PI, 1, 1, .5); o.m.scale.set(.75, 1, o.l); }
      let n = 0; for (const q of pr) if (q.t < 1) { q.t = Math.min(1, q.t + dt / .42); const up = Math.min(1, q.t * 6) * (1 - smooth(.55, 1, q.t)); for (let i = 0; i < 16; i++) { const a = i * 2.4, d = Math.sqrt((i + .5) / 16) * q.r * .92; E.set(C(a) * .35 * d / q.r, 0, -S(a) * .35 * d / q.r); spines.setMatrixAt(n++, M.compose(P.set(q.x + S(a) * d, -.05, q.z + C(a) * d), Q.setFromEuler(E), V.set(1, Math.max(.01, up * (1.5 - d / q.r * .5)), 1))); } } spines.count = n; spines.visible = n > 0; if (n) spines.instanceMatrix.needsUpdate = true; void SHELL_KINDS;
    },
  };
}

// ---------------------------------------------------------------- the Bottled Message: where the water goes
function createStreams(scene, waves) {
  const N = 20, plane = () => new THREE.PlaneGeometry(2, 1).rotateX(-PI / 2).translate(0, 0, .5), flow = Array.from({ length: N }, () => { const m = new THREE.Mesh(plane(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uTime: U.uTime, uL: { value: 1 }, uK: { value: 1 }, uOut: { value: 1 }, uUp: { value: 0 } }, vertexShader: 'varying vec2 q; uniform float uL; void main(){ q=vec2(position.x,position.z*uL); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 q; uniform float uTime,uL,uK,uOut,uUp; void main(){ float x=abs(q.x), y=q.y; float front=uOut*uL; float wob=.06*sin(y*2.1-uTime*6.)+.04*sin(y*4.7-uTime*9.+q.x*2.); float edge=.86+wob; float in_=smoothstep(edge,edge-.08,x)*smoothstep(front,front-.5,y)*smoothstep(0.,.5,y); float foam=smoothstep(.16,.05,abs(x-edge+.05)); float s=sin((q.x*3.+sin(y*.9-uTime*3.)*.7)*3.1416)*.5+.5; float dash=smoothstep(.55,.75,fract(y*.42-uTime*2.1+floor(q.x*2.5+2.5)*.37))*smoothstep(1.,.82,fract(y*.42-uTime*2.1+floor(q.x*2.5+2.5)*.37)); float cell=smoothstep(.42,.12,abs(fract(q.x*2.5+2.5)-.5));
      vec3 c=mix(vec3(.05,.50,.72),vec3(.16,.80,.86),s*.7); c=mix(c,vec3(.92,1.,.98),max(foam*.9,dash*cell*.85)); float head=smoothstep(1.1,.2,front-y)*step(uOut,.99); c=mix(c,vec3(1.),head); c+=vec3(1.,.72,.24)*pow(max(0.,1.-abs(x-.93)*9.),2.)*.7; c=mix(c,vec3(1.,.98,.88),uUp*.6); float a=in_*(.62+.38*max(foam,dash*cell))*uK; if(a<.01) discard; gl_FragColor=vec4(c,a); ${TONES}}` })); m.visible = false; m.frustumCulled = false; m.renderOrder = 3; scene.add(m); return m; });
  const whirls = Array.from({ length: 14 }, () => mark(scene, 'float g=atan(v.x,v.y); float sp=sin(g*3.+log(r+.03)*7.+uTime*9.); a=smoothstep(1.,.86,r)*(.42+.5*smoothstep(.1,.8,sp)); c=mix(mix(vec3(.02,.22,.44),vec3(.12,.66,.80),r),vec3(.95,1.,1.),smoothstep(.45,.95,sp)*.85); c=mix(vec3(.01,.06,.18),c,smoothstep(.02,.3,r)); a=max(a,smoothstep(.07,.02,abs(r-.93))); c+=vec3(1.,.72,.24)*smoothstep(.07,.02,abs(r-.93))*.7;', {}, 4));
  // The surge stands up out of the floor.
  const G = new THREE.PlaneGeometry(2, 1, 1, 1).translate(0, .5, 0), up = Array.from({ length: N }, () => { const m = new THREE.Mesh(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uTime: U.uTime }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 v; uniform float uT,uTime; void main(){ float top=.78+.12*sin(v.x*9.+uTime*12.)-.35*pow(abs(v.x-.5)*2.,2.); float a=smoothstep(top,top-.05,v.y)*(1.-uT*uT); float foam=smoothstep(top-.28,top-.02,v.y+.05*sin(v.x*21.)); vec3 c=mix(vec3(.06,.52,.74),vec3(.30,.90,.90),v.y); c=mix(c,vec3(1.),foam); a*=.55+.45*foam; if(a<.01) discard; gl_FragColor=vec4(c,a); ${TONES}}` })); m.visible = false; m.frustumCulled = false; m.renderOrder = 5; scene.add(m); return { m, t: 1, q: null }; }); let ui = 0;
  return {
    clear() { for (const m of flow) m.visible = false; for (const w of whirls) w.visible = false; for (const o of up) { o.t = 1; o.m.visible = false; } },
    event(e) {
      if (e.type === 'surge') { for (const q of e.streams || []) for (let i = 0; i < 3 && i < N; i++) Object.assign(up[ui++ % N], { t: -i * .09, q }); waves.ring(e.x, e.z, 2.2, 0xffe0a0, .34); } else if (e.type === 'whirlOpens') { waves.ring(e.x, e.z, 2.3, 0xe8ffff, .4); waves.ring(e.x, e.z, 1.4, 0xffd070, .3); } else if (e.type === 'whirlBurst') { waves.ring(e.x, e.z, e.radius, 0xffffff, .36); waves.ring(e.x, e.z, e.radius * 1.25, 0x7cf0f4, .5); waves.ring(e.x, e.z, e.radius * .7, 0xffc850, .3); } else if (e.type === 'fallOver') waves.ring(e.x, e.z, 1.3, 0xd8fbff, .3); else if (e.type === 'splashOut') { waves.ring(e.x, e.z, e.radius, 0xb8f8ff, .32); waves.ring(e.x, e.z, e.radius * .6, 0xffffff, .24); } else if (e.type === 'pourOut') waves.fan(e.x, e.z, Math.atan2(e.dx, e.dz), 2.2, 1.4, 0xe8ffff, .22);
    },
    update(k, state, dt, time, on) {
      const L = on ? k?.streams || [] : [], W = on ? k?.whirls || [] : [];
      flow.forEach((m, i) => { const q = L[i]; m.visible = !!q; if (!q) return; const u = m.material.uniforms, left = q.life - q.t; m.position.set(q.x - q.dx * .5, .058 + (q.id % 7) * .0014, q.z - q.dz * .5); m.rotation.y = Math.atan2(q.dx, q.dz); m.scale.set(q.wide * 1.1, 1, q.len + .7); u.uL.value = q.len + .7; u.uOut.value = Math.min(1, q.t / .22 + .06); u.uK.value = smooth(0, .8, left) * (left < 1.2 ? .7 + .3 * S(time * 18) : 1); });
      whirls.forEach((m, i) => { const w = W[i]; if (!w) { m.visible = false; return; } place(m, w.x, w.z, 0, w.r * (.3 + .7 * smooth(0, .35, w.t)) * (w.left ? 1.15 : 1), 1, .078); });
      for (const o of up) { if (o.t >= 1) { o.m.visible = false; continue; } o.t += dt / .46; if (o.t < 0 || !o.q) { o.m.visible = false; continue; } const u = Math.min(1, o.t), s = 1 - (1 - u) ** 2, q = o.q; o.m.visible = u < 1; o.m.position.set(q.x + q.dx * q.len * s, 0, q.z + q.dz * q.len * s); o.m.rotation.set(-.35, Math.atan2(q.dx, q.dz), 0, 'YXZ'); o.m.scale.set(q.wide * 1.15, 2.1 * S(Math.min(1, u * 1.25 + .1) * PI * .8), 1); o.m.material.uniforms.uT.value = u; }
    },
  };
}

export const TIDE_KITS = { bubble: createBubble, cast: createCast, ring: createRing, shells: createShells, streams: createStreams };
export const TIDE_EVENTS = { bubble: 'bigPop bubblePop airPuff swallow', cast: 'hookSet bites reelIn fishLand rodSweep', ring: 'ringOn ringRush whistle shout allHome', shells: 'shellUse shellBurst shellCracks moveIn shellFound snapsBoth shellHolds', streams: 'surge whirlOpens whirlBurst fallOver splashOut pourOut' };
void seat; void R; void PI;
