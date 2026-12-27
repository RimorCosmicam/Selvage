// The thread itself: a thick dynamic yarn, the crosses it leaves, the snapped ends and the aim guide.
import * as THREE from 'three';
import { THREAD, clamp, lerp, damp } from './shared.js';
import { makeMaterial, tor } from './build.js';
import { NEEDLES, DOLLS } from '../sim/defs.js';

const TAU = Math.PI * 2, SIDES = 7;
const white = (g) => { g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); return g; };

export { Rope };
/** A tube over a fixed buffer. Points go into .p (xyz triples), then call skin(count, radiusFn). */
class Rope {
  constructor(max, mat) {
    this.max = max; this.p = new Float32Array(max * 3);
    const n = max * (SIDES + 1), g = new THREE.BufferGeometry(), ix = [];
    for (let i = 1; i < max; i++) for (let j = 1; j <= SIDES; j++) { const a = i * (SIDES + 1) + j, b = a - SIDES - 1; ix.push(a, b, b - 1, a, b - 1, a - 1); }
    g.setIndex(ix); this.pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); this.nor = new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage); this.uv = new THREE.BufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos); g.setAttribute('normal', this.nor); g.setAttribute('uv', this.uv); white(g);
    this.mesh = new THREE.Mesh(g, mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.visible = false;
  }
  skin(count, radius, fray = 0, time = 0) {
    const m = this.mesh; if (count < 2) { m.visible = false; return; } m.visible = true;
    const p = this.p, P = this.pos.array, N = this.nor.array, T = this.uv.array; let L = 0;
    for (let i = 0; i < count; i++) {
      const a = Math.max(0, i - 1) * 3, b = Math.min(count - 1, i + 1) * 3, k = i * 3;
      let tx = p[b] - p[a], ty = p[b + 1] - p[a + 1], tz = p[b + 2] - p[a + 2]; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      // frame from world up, falling back when the yarn runs vertically
      let sx = -tz, sy = 0, sz = tx, sl = Math.hypot(sx, sz); if (sl < .05) { sx = 1; sz = 0; sl = 1; } sx /= sl; sz /= sl;
      const ux = sy * tz - sz * ty, uy = sz * tx - sx * tz, uz = sx * ty - sy * tx;
      if (i) L += Math.hypot(p[k] - p[k - 3], p[k + 1] - p[k - 2], p[k + 2] - p[k - 1]);
      const r = radius * (1 - fray * (.35 + .35 * Math.sin(i * 5.3 + time * 3) * Math.sin(i * 2.1)));
      for (let j = 0; j <= SIDES; j++) { const c = Math.cos(j / SIDES * TAU), s = Math.sin(j / SIDES * TAU), q = (i * (SIDES + 1) + j), nx = sx * c + ux * s, ny = uy * s, nz = sz * c + uz * s; P[q * 3] = p[k] + nx * r; P[q * 3 + 1] = p[k + 1] + ny * r; P[q * 3 + 2] = p[k + 2] + nz * r; N[q * 3] = nx; N[q * 3 + 1] = ny; N[q * 3 + 2] = nz; T[q * 2] = L * 2.2; T[q * 2 + 1] = j / SIDES; }
    }
    this.pos.needsUpdate = this.nor.needsUpdate = this.uv.needsUpdate = true; m.geometry.setDrawRange(0, (count - 1) * SIDES * 6);
  }
}

const SPAN = 14, MAXPTS = 20;
export function createThread(scene, enemies) {
  const mat = makeMaterial('thread'); mat.color.set(THREAD); mat.emissive.set(0xff8c1c);
  const rope = new Rope(SPAN * MAXPTS + 1, mat); scene.add(rope.mesh);
  const crossG = (() => { const g = new THREE.CapsuleGeometry(.055, .46, 3, 7), a = g.clone().rotateZ(.785), b = g.clone().rotateZ(-.785).translate(0, 0, .05); const m = new THREE.BufferGeometry(); const n = a.attributes.position.count; for (const k of ['position', 'normal', 'uv']) { const s = a.attributes[k].itemSize, f = new Float32Array(n * 2 * s); f.set(a.attributes[k].array); f.set(b.attributes[k].array, n * s); m.setAttribute(k, new THREE.BufferAttribute(f, s)); } m.setIndex([...a.index.array, ...Array.from(b.index.array, (i) => i + n)]); return white(m); })();
  const markMat = makeMaterial('thread'); markMat.color.set(0xffc05a); markMat.emissive.set(0xff9a2e); markMat.emissiveIntensity = .55;
  const MARKS = 24, marks = new THREE.InstancedMesh(crossG, markMat, MARKS), loops = new THREE.InstancedMesh(white(tor(1, .05, 30, 6).rotateX(Math.PI / 2)), markMat, MARKS), hairs = new THREE.InstancedMesh(white(new THREE.CapsuleGeometry(.012, .3, 2, 4)), markMat, 70);
  for (const m of [marks, loops, hairs]) { m.frustumCulled = false; m.count = 0; scene.add(m); }
  const born = new Map();
  // running-stitch aim guide
  const guideMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false }), DASH = 18;
  const guide = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.05, .34, 3, 6).rotateX(Math.PI / 2).scale(1, .3, 1), guideMat, DASH); guide.setColorAt(0, _dim); guide.frustumCulled = false; guide.renderOrder = 4; scene.add(guide);
  const tip = new THREE.Mesh(new THREE.RingGeometry(.2, .3, 4, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd79a, transparent: true, depthWrite: false })); tip.renderOrder = 4; scene.add(tip);
  const knotRing = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.045, .2, 2, 5).rotateX(Math.PI / 2).scale(1, .3, 1), new THREE.MeshBasicMaterial({ color: THREAD, transparent: true, opacity: .75, depthWrite: false }), 12); knotRing.frustumCulled = false; knotRing.renderOrder = 4; scene.add(knotRing);
  // four small stitches around whatever the next throw would sew
  const TICKS = 24, ticks = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.05, .26, 2, 5).rotateX(Math.PI / 2).scale(1, .3, 1), new THREE.MeshBasicMaterial({ color: 0xffc766, transparent: true, depthWrite: false }), TICKS); ticks.frustumCulled = false; ticks.renderOrder = 4; ticks.count = 0; scene.add(ticks);
  const path = new Float32Array((DASH + 1) * 2), marked = [];
  // snapped ends: two short ropes that curl and drop
  const looseMat = makeMaterial('thread'); looseMat.color.set(0xd9913c); const loose = [0, 1].map(() => { const r = new Rope(24, looseMat); scene.add(r.mesh); return { r, t: 0, v: new Float32Array(72) }; });
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), E = new THREE.Euler();
  const nodes = Array.from({ length: MAXPTS + 2 }, () => new THREE.Vector3()); let tight = 0, count = 0, aimA = 0, rip = 9, tug = 0, hum = 0, glow = 0;
  const thing = (state, id) => { for (const e of state.enemies) if (e.uid === id) return e; for (const p of state.props) if (p.uid === id) return p; return null; };
  /** The path the next throw would take and what it would sew, by the same rules as the simulation. Returns how far the last target is, or 0. */
  function foresee(state, reach, N) {
    const p = state.player, room = state.thread.max - state.thread.ids.length, wide = N.width + (N.lane || 0), awl = state.charms.some((c) => c.id === 'awl'); marked.length = 0;
    const raw = Math.atan2(p.aimX, p.aimZ), all = []; for (const o of state.enemies) if (!(o.spawnT > 0) && o.hp > 0) all.push(o); for (const o of state.props) if ((o._arena ?? state.arena) === state.arena) all.push(o);
    const T = all.map((o) => { const t = Math.min(1, Math.hypot(o.x - p.x, o.z - p.z) / N.speed), x = o.x + (o.vx || 0) * t - p.x, z = o.z + (o.vz || 0) * t - p.z; return { o, a: Math.atan2(x, z), d: Math.hypot(x, z) }; }).filter((q) => q.d < reach && q.d > .5 && Math.abs(turn(q.a, raw)) < .6);
    const on = (a) => T.filter((q) => Math.abs(Math.sin(turn(q.a, a))) * q.d < q.o.radius + wide), worth = (l) => Math.min(Math.max(1, room), l.reduce((n, q) => n + !q.o.stitched, 0));
    let aim = raw; const help = clamp(state.assist ?? 1, 0, 1); if (help) { const now = on(raw); let best = raw, value = worth(now), off = 0; for (const q of T) { const u = Math.abs(turn(q.a, raw)); if (q.o.stitched || u > .122) continue; const l = on(q.a); if (now.some((n) => !l.includes(n))) continue; const w = worth(l); if (w > value || (w === value && best !== raw && u < off)) { best = q.a; value = w; off = u; } } aim = raw + turn(best, raw) * help; }
    const bend = (N.bend || 0) * (state._bendSide || 1), gap = (reach - 1.3) / DASH; let x = p.x + Math.sin(aim) * 1.3, z = p.z + Math.cos(aim) * 1.3; if (bend) { x = p.x + Math.sin(aim - bend * .8) * 1.3; z = p.z + Math.cos(aim - bend * .8) * 1.3; }
    for (let i = 0; i <= DASH; i++) { path[i * 2] = x; path[i * 2 + 1] = z; const a = aim - bend * (1 - 2 * (1.3 + (i + .5) * gap) / reach); x += Math.sin(a) * gap; z += Math.cos(a) * gap; }
    if (room <= 0) return 0; let far = 0; const hits = [];
    for (const o of all) { if (o.stitched) continue; const R = o.radius + wide; let at = -1; for (let i = 0; i < DASH && at < 0; i++) { const ax = path[i * 2], az = path[i * 2 + 1], ux = path[i * 2 + 2] - ax, uz = path[i * 2 + 3] - az, k = clamp(((o.x - ax) * ux + (o.z - az) * uz) / (ux * ux + uz * uz), 0, 1); if (Math.hypot(o.x - ax - ux * k, o.z - az - uz * k) < R) at = i + k; } if (at < 0 && Math.hypot(o.x - p.x, o.z - p.z) < R + 1.3 && Math.cos(turn(Math.atan2(o.x - p.x, o.z - p.z), aim)) > .3) at = 0;
      if (at < 0 && bend) { const ux = p.x - path[DASH * 2], uz = p.z - path[DASH * 2 + 1], k = clamp(((o.x - path[DASH * 2]) * ux + (o.z - path[DASH * 2 + 1]) * uz) / (ux * ux + uz * uz), 0, 1); if (Math.hypot(o.x - path[DASH * 2] - ux * k, o.z - path[DASH * 2 + 1] - uz * k) < R) at = DASH; } // the hook sews on its way home too
      if (at < 0 || (o._as === 'thimble' && !(o.stun > 0) && !awl && Math.abs(turn(o.facing, aim + Math.PI)) < 1.25)) continue; hits.push([at, o]); }
    hits.sort((a, b) => a[0] - b[0]); for (const [at, o] of hits.slice(0, Math.min(room, TICKS / 4))) { marked.push(o); far = at; } return marked.length ? Math.max(far, .5) : 0;
  }
  return {
    event(e) { if (e.type === 'throw') rip = 0; else if (e.type === 'stitch') { tug = 1; if (e.full) hum = Math.max(hum, .7); } else if (e.type === 'pull') { tight = hum = 1; tug = 0; } else if (e.type === 'caught') tug = Math.max(tug, .35); },
    rope, /** What the next throw would sew. */ get marked() { return marked; }, get points() { return count; },
    snap() {
      if (count < 6) return; const h = Math.floor(count / 2);
      loose.forEach((o, i) => { o.t = 1; for (let k = 0; k < 24; k++) { const q = clamp(i ? h + Math.round(k * (count - 1 - h) / 23) : Math.round(k * h / 23), 0, count - 1) * 3; for (let a = 0; a < 3; a++) o.r.p[k * 3 + a] = rope.p[q + a]; o.v[k * 3] = (Math.random() - .5) * 3; o.v[k * 3 + 1] = 1 + Math.random() * 3; o.v[k * 3 + 2] = (Math.random() - .5) * 3; } });
    },
    /** Dolls that do not sew leave no thread, no guide and no stitches. */
    hide() { if (count || guide.visible || knotRing.visible || ticks.visible || marks.count) this.clear(); guide.visible = tip.visible = knotRing.visible = ticks.visible = false; aimA = 0; marked.length = 0; },
    clear() { born.clear(); count = 0; rope.mesh.visible = false; loose.forEach((o) => { o.t = 0; o.r.mesh.visible = false; }); marks.count = loops.count = hairs.count = ticks.count = 0; rip = 9; tug = hum = tight = glow = 0; },
    update(state, hand, needle, camera, dt, time, menu) {
      const T = state.thread, ids = T.ids; let n = 0; nodes[n++].copy(hand);
      let mk = 0; const flying = state.needle?.active;
      for (let i = 0; i < ids.length && n < MAXPTS; i++) {
        const o = thing(state, ids[i]); if (!o) continue; const isE = !!o.type, y = isE ? enemies.knot(o) : o.kind === 'button' ? .42 : .55; nodes[n++].set(o.x, y, o.z);
        if (mk < MARKS) {
          if (!born.has(o.uid)) born.set(o.uid, time); const a = time - born.get(o.uid), pop = a < .07 ? lerp(1.6, .84, a / .07) : a < .15 ? lerp(.84, 1.1, (a - .07) / .08) : a < .22 ? lerp(1.1, 1, (a - .15) / .07) : 1, r = o.radius || .5, big = clamp(r / .55, .85, 2.1);
          P.set(camera.position.x - o.x, camera.position.y - y, camera.position.z - o.z).normalize(); Q.setFromUnitVectors(S.set(0, 0, 1), P); const off = isE ? r * 1.05 + .12 : .5; P.multiplyScalar(off).add(S.set(o.x, y, o.z)); marks.setMatrixAt(mk, M.compose(P, Q, S.setScalar(big * pop)));
          const lr = isE ? r * 1.06 : .78; loops.setMatrixAt(mk, M.compose(P.set(o.x, isE ? y - .08 : .12, o.z), Q.setFromEuler(E.set(isE ? .14 : 0, i, isE ? -.1 : 0)), S.set(lr * pop, 1, lr * pop))); mk++;
        }
      }
      for (const id of born.keys()) if (!ids.includes(id)) born.delete(id);
      marks.count = loops.count = mk; if (mk) { marks.instanceMatrix.needsUpdate = loops.instanceMatrix.needsUpdate = true; }
      if (flying && n < MAXPTS + 1) nodes[n++].copy(needle.eye);
      rip += dt; tug = Math.max(0, tug - dt * 5.5); hum = Math.max(0, hum - dt * 4); tight = damp(tight, T.pulling ? 1 : 0, T.pulling ? 26 : 8, dt);
      const left = ids.length ? T.t : 9, fray = ids.length && !T.pulling ? clamp(1 - left / 2.2, 0, 1) : 0;
      count = 0; const p = rope.p;
      if (n > 1) {
        for (let i = 0; i < n - 1; i++) {
          const a = nodes[i], b = nodes[i + 1], d = a.distanceTo(b), slackSpan = flying && i === n - 2 ? .35 : 1, sag = Math.min(.95, d * .085) * (1 - tight) * slackSpan * (1 - tug * .75), vib = tight * .035 + hum * .07 + fray * .02, wave = flying && i === n - 2 ? .34 * Math.exp(-rip * 6) : 0, wx = -(b.z - a.z) / (d || 1), wz = (b.x - a.x) / (d || 1);
          for (let k = i ? 1 : 0; k <= SPAN; k++) { const t = k / SPAN, s = 4 * t * (1 - t), c = count * 3, rr = wave ? Math.sin(t * 15 - rip * 52) * wave * s : 0, g = tug > 0 ? ((i + t) / (n - 1) - tug * 1.15 + .1) * 6 : 9, bump = Math.exp(-g * g) * tug * .4 * s; p[c] = lerp(a.x, b.x, t) + wx * (rr + bump * .5) + Math.sin(time * 70 + t * 14) * vib * s; p[c + 1] = Math.max(.11, lerp(a.y, b.y, t) - sag * s + bump + Math.sin(time * 2.3 + t * 7 + i) * .03 * s * (1 - tight)); p[c + 2] = lerp(a.z, b.z, t) + wz * (rr + bump * .5) + Math.cos(time * 63 + t * 11) * vib * s; count++; }
        }
      }
      rope.skin(count, ids.length ? (.092 - hum * .018 + tight * .012) : .055, fray, time);
      const blink = fray > 0 ? .5 + .5 * Math.sin(time * (10 + fray * 16)) : 0; mat.emissiveIntensity = .5 + tight * .5 + hum * .9 + tug * .35 + blink * fray * .5; mat.color.set(THREAD).lerp(_pale, fray * .55);
      // fray: loose fibres stand off the yarn as the time runs out
      const hn = count > 2 ? Math.floor(fray * 70) : 0; for (let i = 0; i < hn; i++) { const q = ((i * 37) % count) * 3; hairs.setMatrixAt(i, M.compose(P.set(p[q], p[q + 1] + .08, p[q + 2]), Q.setFromEuler(E.set(i * 1.7 + Math.sin(time * 6 + i) * .4, i * 2.3, i * .9)), S.setScalar(.6 + fray * .7))); } hairs.count = hn; if (hn) hairs.instanceMatrix.needsUpdate = true;
      for (const o of loose) { if (o.t <= 0) continue; o.t -= dt * .85; const q = o.r.p; for (let k = 0; k < 24; k++) { o.v[k * 3 + 1] -= 9 * dt; for (let a = 0; a < 3; a++) q[k * 3 + a] += o.v[k * 3 + a] * dt; if (q[k * 3 + 1] < .06) { q[k * 3 + 1] = .06; o.v[k * 3] *= .8; o.v[k * 3 + 2] *= .8; o.v[k * 3 + 1] = 0; } } o.r.skin(24, .06 * clamp(o.t * 2, 0, 1), .8, 0); if (o.t <= 0) o.r.mesh.visible = false; }
      // guide
      const pl = state.player, on = !menu && state.phase === 'playing' && !pl.zipping, N = NEEDLES[state.needleId] || NEEDLES.darner; let reach = N.range + (DOLLS[state.dollId]?.reach || 0); for (const c of state.charms) if (c.id === 'reach') reach += 3 * (c.level || 1);
      aimA = damp(aimA, on ? (flying ? .13 : pl.throwCd > .05 || T.ids.length >= T.max ? .3 : .66) : 0, flying ? 22 : 14, dt); const far = on && !T.pulling ? foresee(state, reach, N) : 0; glow = damp(glow, far && !flying ? 1 : 0, 20, dt); _dim.set(PALE.has(state.dream) ? 0xc87a34 : 0xffd79a); tip.material.color.copy(_dim); guideMat.opacity = Math.min(1, aimA * (1 + glow * .4)); tip.material.opacity = aimA; guide.visible = tip.visible = aimA > .02;
      if (guide.visible) { if (!on || T.pulling) foresee(state, reach, N); const gap = (reach - 1.3) / DASH; let ang = 0; for (let i = 0; i < DASH; i++) { const x = path[i * 2], z = path[i * 2 + 1], x2 = path[i * 2 + 2], z2 = path[i * 2 + 3], lit = i < far ? glow : 0; ang = Math.atan2(x2 - x, z2 - z); guide.setMatrixAt(i, M.compose(P.set((x + x2) / 2, .07, (z + z2) / 2), Q.setFromEuler(E.set(0, ang, 0)), S.set(1 + lit * .55, 1, Math.min(1.1, gap * 1.35)))); guide.setColorAt(i, _tone.copy(_dim).lerp(_lit, lit)); } guide.instanceMatrix.needsUpdate = guide.instanceColor.needsUpdate = true; tip.position.set(path[DASH * 2] + Math.sin(ang) * .2, .07, path[DASH * 2 + 1] + Math.cos(ang) * .2); tip.rotation.y = ang; tip.scale.set(.8, 1, 1.3); }
      let tk = 0; if (far && glow > .05) for (const o of marked) { const r = (o.radius || .6) + .36 + (1 - glow) * .3; for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; ticks.setMatrixAt(tk++, M.compose(P.set(o.x + Math.sin(a) * r, .074, o.z + Math.cos(a) * r), Q.setFromEuler(E.set(0, a, 0)), S.set(1.1, 1, 1))); } } ticks.count = tk; ticks.visible = tk > 0; ticks.material.opacity = glow * .85; if (tk) ticks.instanceMatrix.needsUpdate = true;
      // where a pull would bring everything together
      let cx = 0, cz = 0, c = 0, fixed = null, rank = 0; if (ids.length > 1 && !T.pulling) for (const id of ids) { const o = thing(state, id); if (!o) continue; cx += o.x; cz += o.z; c++; const w = state.boss?.uid === id ? 3 : o.kind === 'button' ? 2 : o.type === 'bolster' ? 1 : 0; if (w > rank) { rank = w; fixed = o; } }
      knotRing.visible = c > 1; if (c > 1) { cx = fixed ? fixed.x : cx / c; cz = fixed ? fixed.z : cz / c; const R = (fixed ? (fixed.radius || .7) + .55 : .85) + Math.sin(time * 5) * .06; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + time * .7; knotRing.setMatrixAt(i, M.compose(P.set(cx + Math.sin(a) * R, .075, cz + Math.cos(a) * R), Q.setFromEuler(E.set(0, a + Math.PI / 2, 0)), S.set(1, 1, R))); } knotRing.instanceMatrix.needsUpdate = true; }
    },
  };
}
const PALE = new Set(['letter', 'papersea', 'globe', 'piano', 'garden']); // light floors want a darker stitch
const _dim = new THREE.Color(0xffd79a), _lit = new THREE.Color(0xffa62b).multiplyScalar(1.35), _tone = new THREE.Color(), turn = (a, b) => { const d = (a - b) % TAU; return d > Math.PI ? d - TAU : d < -Math.PI ? d + TAU : d; };
const _pale = new THREE.Color(0xd8cdb8);
