// What a guardian's trick puts on the floor: night-lights, an inkwell, numbered notes, a loose thread, a line to stand on.
// All of it is warm and gold: these are things to go to, never things to run from.
import * as THREE from 'three';
import { THREAD, clamp, damp } from './shared.js';
import { newMarks } from './newhazards.js';
import { shiftMarks } from './shifthazards.js';
import { moveMark, tideMarks } from './tideprops.js';
import { Part, makeMaterial, box, sph, cyl, tor, lathe, tube, taper } from './build.js';

const PI = Math.PI, GOLD = new THREE.Color(THREAD), PALE = new THREE.Color(0xfff2d2);

// A gold disc with a dashed rim, and a number if there is one.
function plate(n) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.translate(128, 128); g.fillStyle = 'rgba(38,24,40,.72)'; g.beginPath(); g.arc(0, 0, 116, 0, 7); g.fill();
  g.strokeStyle = '#ffc25a'; g.lineWidth = 11; g.setLineDash([26, 15]); g.beginPath(); g.arc(0, 0, 106, 0, 7); g.stroke();
  if (n) { g.fillStyle = '#ffe3a4'; g.font = 'bold 150px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 0, 10); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const glowing = () => { const m = {}; return [m, (k) => (m[k] ||= makeMaterial(k))]; };

export function createTricks(scene) {
  const root = new THREE.Group(); scene.add(root);
  const light = new Part();
  light.add(cyl(.5, .62, .2, 26), { m: 'wood', c: 0x7a4c3a, p: [0, .1, 0] }); light.add(tor(.52, .05, 28, 6), { m: 'brass', c: 0xe2b45e, p: [0, .2, 0], r: [PI / 2, 0, 0] });
  light.add(cyl(.09, .09, .5, 10), { m: 'brass', c: 0xe2b45e, p: [0, .42, 0] });
  light.part('bulb', [0, 1.05, 0]).add(lathe([[0, -.5], [.3, -.42], [.5, -.05], [.46, .3], [.2, .52], [0, .55]], 28), { m: 'glow', c: 0xffd890, ao: 0 }); light.bake();
  const well = new Part();
  well.add(lathe([[0, 0], [.95, 0], [1.05, .15], [1.02, .55], [.78, .9], [.56, 1], [.56, 1.16], [.68, 1.22], [.68, 1.34], [.5, 1.34], [.46, 1.1], [.46, .8]], 34), { m: 'gloss', c: 0x3f5f9c, c2: 0x223058 });
  well.add(cyl(.47, .47, .05, 24), { m: 'gloss', c: 0x14142c, p: [0, 1.06, 0] }); well.add(tor(.62, .05, 28, 6), { m: 'brass', c: 0xffc868, p: [0, 1.28, 0], r: [PI / 2, 0, 0] }); well.bake();
  const end = new Part();
  end.add(tor(.42, .1, 28, 8), { m: 'thread', c: 0xffa62b, p: [0, 0, 0] }); end.add(tube([[.3, -.3, 0], [.6, -.5, .1], [.5, -.8, 0]], .07, 12, 6), { m: 'thread', c: 0xffc04a }); end.add(sph(.13, 10, 8), { m: 'glow', c: 0xfff0c8, p: [0, 0, 0], ao: 0 }); end.bake();
  const rug = new Part(); rug.add(box(3.1, .1, 1.9, .05), { m: 'thread', c: 0xb8584c, p: [0, .06, 0], w: .03 }); rug.add(box(2.6, .03, 1.4, .02), { m: 'thread', c: 0xd8745c, p: [0, .115, 0] }); for (let i = -6; i <= 6; i++) for (const s of [1, -1]) rug.add(cyl(.03, .03, .22, 5), { m: 'thread', c: 0xffd8a0, p: [i * .235, .05, s * 1.04], r: [PI / 2, 0, 0] });
  for (const [x, z, q] of [[0, .16, .26], [-.3, -.16, .13], [-.1, -.3, .13], [.1, -.3, .13], [.3, -.16, .13]]) rug.add(sph(q, 12, 8), { m: 'glow', c: 0xffe0a0, p: [x, .13, z], s: [1, .2, .9], ao: 0 }); rug.bake(); // somebody's paw is worn into it
  // where the smiling one really is
  const mask = new Part(); mask.add(sph(.95, 32, 20), { m: 'glow', c: 0xffd890, p: [0, 1.5, 0], s: [.86, 1.05, .3], ao: 0 }); for (const s of [1, -1]) mask.add(tube([[s * .16, 1.62, .27], [s * .34, 1.74, .26], [s * .5, 1.6, .2]], .05, 8, 6), { m: 'felt', c: 0x5c2c3c }); mask.add(tube([[-.4, 1.22, .22], [0, 1, .27], [.4, 1.22, .22]], .06, 12, 6), { m: 'felt', c: 0x5c2c3c }); mask.bake();
  const MODELS = { light, well, end, mat: rug, reflection: mask, ...newMarks(), ...shiftMarks(), ...tideMarks() }, slots = [], tex = [null, 1, 2, 3].map(plate), flat = new THREE.PlaneGeometry(2, 2).rotateX(-PI / 2);
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group(); root.add(g);
    const pad = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ map: tex[0], transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); pad.position.y = .04; pad.renderOrder = 4; g.add(pad);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.75, 1, 5, 26, 1, true).translate(0, 2.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 1 } },
      vertexShader: 'varying float h; void main(){ h=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying float h; uniform float k; void main(){ gl_FragColor=vec4(vec3(1.,.62,.2)*pow(1.-h,2.)*.5*k,1.); }' })); g.add(beam);
    slots.push({ g, pad, beam, made: {}, on: 0, grow: 0 });
  }
  const dash = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 16; const q = c.getContext('2d'); q.fillStyle = '#fff'; q.beginPath(); q.roundRect(6, 3, 40, 10, 5); q.fill(); const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; return t; })();
  const guide = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: dash, transparent: true, depthWrite: false, color: GOLD })); guide.renderOrder = 4; root.add(guide);
  const yarn = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, 1, 8).rotateZ(PI / 2), new THREE.MeshBasicMaterial({ color: GOLD })); root.add(yarn);
  // a tongue as long as a bridge, and the way somebody has just been
  const tg = new Part(); tg.add(taper([[0, 0, 0], [0, .1, .5], [0, 0, 1]], (t) => .34 - t * .08, 20, 12), { m: 'gloss', c: 0xf0708c, c2: 0xb83c60 }); tg.bake(); const [, tgm] = glowing(), tongue = tg.spawn(tgm), tip = new THREE.Mesh(new THREE.SphereGeometry(.62, 18, 12), new THREE.MeshStandardMaterial({ color: 0xf0708c, roughness: .3 })); root.add(tongue, tip);
  const trail = new THREE.InstancedMesh(new THREE.CircleGeometry(.2, 12).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, depthWrite: false }), 72); trail.renderOrder = 4; trail.frustumCulled = false; trail.count = 0; root.add(trail); const M = new THREE.Matrix4();
  const links = new THREE.InstancedMesh(new THREE.TorusGeometry(.32, .11, 9, 20), new THREE.MeshStandardMaterial({ color: 0xf0d8a0, roughness: .3, metalness: .5, emissive: 0x6c4c18 }), 40), LP = new THREE.Vector3(), LQ = new THREE.Quaternion(), LE = new THREE.Euler(), LS = new THREE.Vector3(); links.frustumCulled = false; links.castShadow = true; root.add(links);
  const hide = () => { links.visible = false; tongue.visible = tip.visible = trail.visible = false; for (const s of slots) { s.g.visible = false; s.grow = 0; } guide.visible = yarn.visible = false; };
  hide();
  return {
    clear: hide,
    update(state, dt, time) {
      const T = state.fighting && state.boss?.trick;
      if (!T) { hide(); return; }
      const next = T.marks.findIndex((m) => !m.on);
      slots.forEach((s, i) => {
        const m = T.marks[i]; s.g.visible = !!m; if (!m) { s.grow = 0; return; }
        s.grow = damp(s.grow, 1, 8, dt); s.on = damp(s.on, m.on ? 1 : 0, 10, dt);
        s.g.position.set(m.x, 0, m.z);
        const call = m.kind === 'rolldesk' ? +m.on : !m.on && ((m.kind !== 'note' && m.kind !== 'valve') || i === next) ? 1 : 0, beat = .5 + .5 * Math.sin(time * 6);
        s.pad.scale.setScalar(m.r * s.grow * (1 + call * beat * .07)); s.pad.material.map = tex[m.kind === 'note' ? m.n : 0]; s.pad.material.color.copy(PALE).multiplyScalar(call ? 1 : m.on ? .75 : .45); s.pad.material.opacity = m.on && m.kind === 'note' ? .4 : 1;
        s.beam.visible = call > 0; s.beam.scale.set(m.r, 1, m.r); s.beam.material.uniforms.k.value = .55 + beat * .45;
        for (const k in s.made) s.made[k].g.visible = k === m.kind;
        if (!MODELS[m.kind]) return;
        const v = s.made[m.kind] ??= (() => { const [mats, make] = glowing(), parts = {}, g = MODELS[m.kind].spawn(make, parts); s.g.add(g); return { g, parts, mats }; })();
        v.g.scale.setScalar(s.grow); v.g.position.y = m.kind === 'end' ? 1.1 + Math.sin(time * 3) * .15 : 0; v.g.rotation.y = m.kind === 'end' ? time * 1.6 : m.kind === 'reflection' ? Math.sin(time * 1.4) * .3 : 0; if (m.kind === 'reflection') v.g.position.y = Math.sin(time * 2) * .12;
        if (m.kind === 'cup') { v.parts.fill.scale.y = .12 + s.on * .95; } if (m.kind === 'pins') { v.g.rotation.x = -s.on * 1.4; v.g.position.y = -s.on * .3; } if (m.kind === 'sock') { v.g.position.y = .25 + Math.sin(time * 3) * .15; v.g.rotation.y = time * 1.2; }
        if (m.kind === 'up' || m.kind === 'down') v.parts.btn.position.y = .16 - s.on * .14;
        if (m.kind === 'label') { v.g.position.y = .15 + Math.sin(time * 3 + i) * .12; v.g.rotation.y = Math.sin(time * 1.4 + i) * .25; }
        if (m.kind === 'stopsign') v.g.rotation.z = s.on * Math.sin(time * 24) * .05;
        if (m.kind === 'winch') { v.parts.turn.rotation.y = (m.w || 0) * 9; for (let q = 0; q < 8; q++) v.parts['l' + q].scale.setScalar((m.w || 0) * 8 > q ? 1.2 : .25); }
        if (m.kind === 'signal') for (let q = 0; q < 3; q++) v.parts['w' + q].scale.setScalar(.8 + .3 * Math.sin(time * (m.on ? 12 : 5) - q * 1.1));
        moveMark(m.kind, v, s.on, time);
        if (m.kind === 'light') v.mats.glow.color.setScalar(.28 + s.on * 1.5);
      });
      const Z = T.line, path = Z?.path; tongue.visible = tip.visible = !!Z?.tongue; trail.visible = !!path;
      if (Z?.tongue) { const dx = Z.x2 - Z.x, dz = Z.z2 - Z.z, l = Math.hypot(dx, dz) || .01; tongue.position.set(Z.x, .75, Z.z); tongue.rotation.y = Math.atan2(dx, dz); tongue.scale.set(1.1, 1, l); tip.position.set(Z.x2, .7, Z.z2); }
      if (path) { let c = 0; for (let i = 0; i < path.length && c < 72; i++) { const q = path[i], k = (Z.on && i < path.length * .45 ? 1.5 + .4 * Math.sin(time * 7 - i * .5) : .75); trail.setMatrixAt(c++, M.makeScale(k, 1, k).setPosition(q.x, .07, q.z)); } trail.count = c; trail.instanceMatrix.needsUpdate = true; trail.material.opacity = Z.on ? 1 : .5; }
      const L = path ? null : T.line; guide.visible = !!L && !L.thread && !L.chain; yarn.visible = !!L?.thread; links.visible = !!L?.chain;
      if (L?.chain) { const dx = L.x2 - L.x, dz = L.z2 - L.z, l = Math.hypot(dx, dz) || .01, n = Math.min(40, Math.max(2, Math.round(l / .62))), g = -Math.atan2(dz, dx); for (let i = 0; i < n; i++) { const u = (i + .5) / n, sag = L.on ? .1 : .7; links.setMatrixAt(i, M.compose(LP.set(L.x + dx * u, 1.1 - Math.sin(u * PI) * sag + Math.sin(time * (L.on ? 22 : 3) + i) * .05, L.z + dz * u), LQ.setFromEuler(LE.set(i & 1 ? PI / 2 : 0, g, 0, 'YXZ')), LS.set(1.35, 1, 1))); } links.count = n; links.instanceMatrix.needsUpdate = true; return; }
      if (L) {
        const dx = L.x2 - L.x, dz = L.z2 - L.z, l = Math.hypot(dx, dz) || .01, o = L.thread ? yarn : guide;
        o.position.set(L.x + dx / 2, L.thread ? 1.1 : .06, L.z + dz / 2); o.rotation.y = -Math.atan2(dz, dx); o.scale.set(l, 1, L.thread ? 1 : L.on ? .5 : .3);
        if (!L.thread) { dash.repeat.x = l / 1.3; dash.offset.x = -time * 1.2; guide.material.opacity = L.on ? 1 : .55; } else o.scale.y = o.scale.z = L.on ? 1.5 + clamp(T.k, 0, 1) : 1;
      }
    },
  };
}
