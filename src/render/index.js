// Selvage renderer: reads simulation state and draws a handmade miniature. Never mutates state.
import * as THREE from 'three';
import { U, clamp, damp, lerp, smooth } from './shared.js';
import { createWorld } from './world.js';
import { createEnemies, createNeedle } from './actors.js';
import { createDoll } from './dolls.js';
import { createThread } from './thread.js';
import { createHazards, createShots, createProps, createPickups, createRules } from './things.js';
import { createDreamRules } from './dreamrules.js';
import { createHomeRules } from './homerules.js';
import { createMindRules } from './mindrules.js';
import { createNewRules } from './newhazards.js';
import { createShiftRules } from './shifthazards.js';
import { createKits } from './kits.js';
import { createHelpers } from './helpers.js';
import { createExtras } from './extras.js';
import { createTricks } from './tricks.js';
import { createFx } from './fx.js';
import { createPost } from './post.js';
import { createTrip } from './trip.js';
import { createMirror } from './mirror.js';
import { createRoom } from './room.js';
import { MODELS } from './models.js';
import { DREAMS } from '../sim/defs.js';

const FOV = 34, PITCH = 50.5 * Math.PI / 180;

/** A small studio for reflections: one warm softbox, a cool fill and a dark floor. */
function studio(gl) {
  const s = new THREE.Scene(), add = (c, i, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  const g = new THREE.SphereGeometry(20, 24, 16), p = g.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(0xc8c4dc), b = new THREE.Color(0x3a303c), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { c.copy(b).lerp(a, smooth(-9, 14, p.getY(i))); col.set([c.r, c.g, c.b], i * 3); } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  add(0xffe2b4, 9, 9, 6, -8, 11, 3); add(0xbfd0ff, 3, 6, 9, 13, 5, 4); add(0xffc890, 2.4, 14, 3, 0, 5, -14);
  const pm = new THREE.PMREMGenerator(gl), t = pm.fromScene(s, .04).texture; pm.dispose(); s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
}

export function createRenderer(canvas) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
  gl.toneMapping = THREE.CustomToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; gl.info.autoReset = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 1, 220); scene.environment = studio(gl);
  const world = createWorld(scene), enemies = createEnemies(scene), needle = createNeedle(scene), doll = createDoll(scene), thread = createThread(scene, enemies), hazards = createHazards(scene), shots = createShots(scene), props = createProps(scene), pickups = createPickups(scene), rules = createRules(scene), dreamRules = createDreamRules(scene), homeRules = createHomeRules(scene), mindRules = createMindRules(scene), newRules = createNewRules(scene), shiftRules = createShiftRules(scene), tricks = createTricks(scene), helpers = createHelpers(scene), kits = createKits(scene), fx = createFx(scene, enemies), post = createPost(gl);
  const extras = createExtras(scene);
  doll.holdNeedle(needle);
  const room = createRoom({ environment: scene.environment, needle });

  const trip = createTrip(post);
  let hi = true, shakeOn = 1, sharp = 'auto', real = 0, stopped = 0, homing = false, menu = false, ahead = false, built = null, alias = null, dream = '', time = 0, W = 1, H = 1, fade = 1, scale = 1, slow = 0, seen = 0, before = 0, fixed = false, covered = 0; // seconds a painting has hung in front of the room
  const pos = new THREE.Vector3(), look = new THREE.Vector3(), goal = new THREE.Vector3(), offs = new THREE.Vector3(), v = new THREE.Vector3(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const cam = { x: 0, y: .8, z: 0, dist: 34, pitch: PITCH, yaw: 0, ax: 0, az: 0, cut: true, won: 0, kx: 0, kz: 0 };

  function resize() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight, dpr = devicePixelRatio || 1, pr = sharp === 'auto' ? Math.min(dpr, hi ? 2 : 1.25, Math.sqrt((hi ? 2.4e6 : 1.8e6) / (w * h))) * scale : Math.min(dpr, 2) * sharp; W = w; H = h;
    gl.setPixelRatio(pr); gl.setSize(w, h, false); camera.aspect = w / h; camera.fov = FOV; camera.updateProjectionMatrix(); room.resize(w / h); const d = gl.getDrawingBufferSize(ndc); U.uRes.value.copy(d); if (hi) post.size(d.x, d.y, pr > 1.3 ? 2 : 4); else post.size(4, 4);
  }
  /** Everything that belongs to a run rather than to the set. */
  function empty(state) { enemies.clear(); props.clear(); hazards.clear(); shots.clear(); pickups.clear(); rules.clear(); dreamRules.clear(); homeRules.clear(); mindRules.clear(); newRules.clear(); shiftRules.clear(); tricks.clear(); helpers.clear(); extras.clear(); kits.clear(); thread.clear(); fx.clear(); doll.reset(state); cam.won = cam.kx = cam.kz = 0; homing = false; post.comp.uniforms.warm.value = 0; }
  function build(state) {
    dream = state.dream; built = alias = state.layoutId; world.build(state, menu); empty(state); cam.cut = true; fade = menu ? 0 : 1; stalls = 0;
    if (state.dream === 'garden' || state.dream === 'eyelid') dreamRules.warm('page'); if (state.dream === 'station' || state.dream === 'eyelid') dreamRules.warm('train');
    const own = DREAMS[state.dream]; if (own?.last && state.dream !== 'eyelid') for (const k in DREAMS) { if (DREAMS[k].story !== own.story) continue; homeRules.warm(DREAMS[k].rule); mindRules.warm(DREAMS[k].rule); newRules.warm(DREAMS[k].rule); shiftRules.warm(DREAMS[k].rule); } else { homeRules.warm(own?.rule); mindRules.warm(own?.rule); newRules.warm(own?.rule); shiftRules.warm(own?.rule); }
    if (!menu) { kits.warm(state.kitId, world.floor(state.arena || 0)); props.warm(state.kitId); settle(); compile(); }
  }
  const names = Object.keys(MODELS); let warmedTo = 0, compiled = false, stalls = 0;
  /** Compile what is in the scene, pooled and hidden things too, so the first fight never hitches. */
  function compile(soft = false) {
    const target = gl.getRenderTarget(), eye = world.eye.group.visible; gl.setRenderTarget(hi ? post.target : null);
    try { if (soft && gl.compileAsync) gl.compileAsync(scene, camera).catch(() => {}); else gl.compile(scene, camera); } catch { gl.compile(scene, camera); }
    world.eye.group.visible = eye; gl.setRenderTarget(target); compiled = true;
  }
  function settle() { if (warmedTo < names.length) { enemies.warm(names.slice(warmedTo)); warmedTo = names.length; } }
  /** The menu shows itself first; one small piece of everything else per frame after that. */
  function chores(state) {
    if (state.fighting) { world.work(99); return; }
    if (menu && ++stalls < 4) return;
    if (world.work(1)) return;
    if (warmedTo < names.length) { enemies.warm([names[warmedTo++]]); compiled = false; } else if (!compiled) compile(true);
  }
  const mainArena = (s) => s.layout.arenas[s.arena] || s.layout.arenas[0];

  const tipQ = new THREE.Quaternion(), tipA = new THREE.Vector3();
  function moveCamera(state, dt) {
    const p = state.player, a = mainArena(state), won = state.phase === 'won', live = state.phase === 'playing', aspect = W / H;
    let gx, gz, gy = .8, dist, pitch = PITCH, yaw = 0, k = 4.2;
    const tall = aspect < 1.25 ? lerp(1.32, 1, clamp((aspect - .5) / .75, 0, 1)) : 1;
    if (won) { // rise until the dreamer's eye fills the view
      cam.won += dt; const e = world.eye.group; const q = smooth(.1, 2.6, cam.won); gx = lerp(p.x, e.position.x, q); gz = lerp(p.z, e.position.z + 4, q); gy = lerp(.8, e.position.y - 1, q); dist = lerp(31, 50 + Math.min(12, cam.won * .5), q) * (aspect < 1.3 ? 1.35 : 1); pitch = lerp(PITCH, .5, q); k = 3;
      if (state.dream === 'matrix') { gx = lerp(p.x, e.position.x, q); gy = lerp(.8, 4.2, q); gz = lerp(p.z, e.position.z - 3, q); dist = lerp(31, 21 - Math.min(3, cam.won * .35), q) * (aspect < 1.3 ? 1.35 : 1); pitch = lerp(PITCH, .16, q); } // sitting down, with the light in front
      if (state.story === 'shift') { gx = lerp(p.x, e.position.x, q); gy = lerp(.8, 4, q) + 7 * smooth(4.6, 10, cam.won); gz = lerp(p.z, e.position.z + 9, q); dist = lerp(31, 45 - Math.min(4, cam.won * .4), q) * (aspect < 1.3 ? 1.35 : 1); pitch = lerp(PITCH, .2, q); } // over the roofs
      if (state.story === 'tide') { gx = lerp(p.x, e.position.x, q); gy = lerp(.8, 7, q) + 2.5 * smooth(4.6, 9, cam.won); gz = lerp(p.z, e.position.z + 5, q); dist = lerp(31, 45 - Math.min(4, cam.won * .4), q) * (aspect < 1.3 ? 1.35 : 1); pitch = lerp(PITCH, .16, q); } // the whole front, from the beach
      if (state.dream === 'street') { gx = lerp(p.x, e.position.x + .4, q); gy = lerp(.8, 3.6, q); gz = lerp(p.z, e.position.z + 4, q); dist = lerp(31, 25 - Math.min(4, cam.won * .5), q) * (aspect < 1.3 ? 1.4 : 1); pitch = lerp(PITCH, .3, q); } // down on the lawn, with whoever has come home
    } else {
      const boss = !!state.boss, f = state.fighting ? (boss ? .5 : .34) : 0; let tx = lerp(p.x, a.x, f), tz = lerp(p.z, a.z, f);
      if (boss) { let b = null; for (const e of state.enemies) if (e.uid === state.boss.uid) b = e; if (b) { tx = lerp(tx, b.x, .28); tz = lerp(tz, b.z, .28); } }
      cam.ax = damp(cam.ax, live ? p.aimX : 0, 3, dt); cam.az = damp(cam.az, live ? p.aimZ : 0, 3, dt); gx = tx + cam.ax * 1.5 + (live ? p.vx * .12 : 0); gz = tz + cam.az * 1.5 + (live ? p.vz * .12 : 0) - 1.2; dist = (boss ? 40 : state.fighting ? 33.5 : 31) * tall;
      if (DREAMS[state.dream]?.last && state.arena === 3) { pitch = .8; dist += 2 * tall; if (state.dream === 'street') { pitch = .7; gz -= 4.6; } } // let the great eye look over the rim, or the house stand up at the end of the path
      if (!world.stage && !(DREAMS[state.dream]?.last && state.arena === 3)) { pitch = .81; dist += 1.5 * tall; gz -= .8; } // low enough to see the set
      if (world.stage) { pitch = .8; dist += 1.5 * tall; const q = 1 - smooth(1.2, 3.8, world.stage.intro); if (q > 0) { pitch = lerp(pitch, .3, q); dist = lerp(dist, 25, q); gy = lerp(gy, 3.4, q); gz -= 3 * q; k = 2.4; } } // the curtain goes up before the lens does
      if (!live) { dist -= 2; yaw = Math.sin(time * .16) * .09; pitch -= .05 + Math.sin(time * .11) * .02; k = 1.8; } // overlays, shops, encounters: a calm drift
      if (state.phase === 'lost') { dist = 19 * tall; gx = p.x; gz = p.z; pitch = .8; k = 1.2; }
    }
    if (cam.cut) { cam.x = gx; cam.y = gy; cam.z = gz; cam.dist = dist * (world.stage ? 1 : 1.3); cam.pitch = pitch; cam.yaw = yaw; cam.cut = false; }
    cam.x = damp(cam.x, gx, k, dt); cam.z = damp(cam.z, gz, k, dt); cam.y = damp(cam.y, gy, k, dt); cam.dist = damp(cam.dist, dist, Math.min(k, 2.2), dt); cam.pitch = damp(cam.pitch, pitch, 2.2, dt); cam.yaw = damp(cam.yaw, yaw, 1.4, dt);
    const d = cam.dist * (1 - fx.zoom * .06 * shakeOn), s = fx.shake * fx.shake * shakeOn, cp = Math.cos(cam.pitch);
    look.set(cam.x, cam.y, cam.z); offs.set(Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), Math.cos(cam.yaw) * cp).multiplyScalar(d); look.x += cam.kx; look.z += cam.kz; cam.kx = damp(cam.kx, 0, 11, dt); cam.kz = damp(cam.kz, 0, 11, dt); camera.position.copy(look).add(offs); camera.lookAt(look);
    if (s > 0) { camera.position.x += Math.sin(real * 71) * s * .5; camera.position.y += Math.sin(real * 83 + 1) * s * .4; camera.rotation.z += Math.sin(real * 59) * s * .012; }
    if (shakeOn && dreamRules.shake > .01) camera.rotation.z += Math.sin(time * 3.4) * .022 * shakeOn * dreamRules.shake;
    if (state.kitId === 'tilt' && shakeOn && !won) { // the world tips under the lens, about the doll
      const tx = kits.tilt.x, tz = kits.tilt.z, a = Math.hypot(tx, tz), T = state.kit?.turn; if (a > .01) { tipQ.setFromAxisAngle(tipA.set(tz / a, 0, -tx / a), -a * .115 * shakeOn); offs.set(p.x, 0, p.z); camera.position.sub(offs).applyQuaternion(tipQ).add(offs); camera.quaternion.premultiply(tipQ); }
      cam.over = damp(cam.over || 0, T ? 1 : 0, T ? 6 : 13, dt); if (cam.over > .01) camera.rotateZ(cam.over * .13 * shakeOn);
    }
    camera.updateMatrixWorld(); U.uCam.value.copy(camera.position); const far = world.stage ? 16 : 0; U.uFog.value.x = d + 14 + far; U.uFog.value.y = d + 78 + far;
    if (won) U.uFog.value.w = lerp(-34, -90, smooth(0, 2, cam.won)); else U.uFog.value.w = -34;
    return d;
  }

  function pace(dt) {
    // hold 60 fps: if frames keep running long, trade a little sharpness for smoothness
    if (sharp === 'auto' && dt > .004 && dt < .06) { seen++; slow += dt; if (seen >= 90) { const avg = slow / seen; if (before && avg > before * .95) { scale /= .86; before = 0; fixed = true; resize(); } // capped by the display, not by us
      else if (!fixed && avg > .0205 && scale > .62) { before = avg; scale *= .86; resize(); } else before = 0; seen = slow = 0; } }
  }
  const mirror = createMirror();
  function show(what, from, focus, won) {
    gl.info.reset();
    if (hi) { mirror.draw(gl, what, from, post.target.width, post.target.height, what === scene && dream === 'mirrors'); gl.setRenderTarget(post.target); gl.render(what, from); const u = post.comp.uniforms; u.fade.value = fade * fade; u.warm.value = won; post.render(from, focus, time); }
    else { mirror.draw(gl, what, from, 0, 0, false); gl.setRenderTarget(null); gl.toneMappingExposure = 1 - fade * fade * .95 - won * .3; gl.render(what, from); }
  }
  function update(state, events, dt, alpha = 0) {
    if (!state?.layout) return;
    dt = clamp(dt || 0, 0, .1); alpha = clamp(alpha || 0, 0, 1); time += dt; U.uTime.value = time;
    const now = performance.now() / 1000; real = (real + (dt || clamp(now - stopped, 0, .05))) % 1000; stopped = now; // hit-stop holds the scene (dt 0) while the lens still shakes
    if (menu) { // the room is all there is to see; the first dream is made ready behind it
      if (built === null && !ahead) { ahead = true; build(state); }
      chores(state); covered = room.covered ? covered + dt : 0; if (covered > 1.2) return; const d = room.update(dt, time); fade = Math.max(0, fade - dt / 1.1); pace(dt); show(room.scene, room.camera, d, 0); return;
    }
    if (alias !== state.layoutId || built !== alias) build(state);
    chores(state); const p = state.player, live = state.phase === 'playing', f = live ? alpha / 60 : 0; pos.set(p.x + (p.vx || 0) * f, 0, p.z + (p.vz || 0) * f); U.uDoll.value.copy(pos);
    if (events) for (const e of events) { fx.event(e, state); mindRules.event(e); newRules.event(e); shiftRules.event(e); helpers.event(e, state); extras.event(e); kits.event(e, state); doll.event(e); thread.event(e); needle.event(e); if (e.type === 'throw') { cam.kx += (e.dx || 0) * .13 * shakeOn; cam.kz += (e.dz || 0) * .13 * shakeOn; } else if ((e.type === 'stab' && !e.copy) || e.type === 'cut') { cam.kx += (e.dx || 0) * .09 * shakeOn; cam.kz += (e.dz || 0) * .09 * shakeOn; } else if (e.type === 'stitch') { const q = state.needle; enemies.prick(e.uid, q.dx || 0, q.dz || 0); props.prick(e.uid); } if (e.type === 'snap') thread.snap(); else if (e.type === 'win') world.eye.begin(p, mainArena(state)); else if (e.type === 'strike' && state.boss) enemies.struck(state.boss.uid); else if (e.type === 'wink') cam.cut = false; }
    const q = state.needle; if (homing && !q?.active && live) { const c = { type: 'caught' }; doll.event(c); fx.event(c, state); thread.event(c); } homing = !!(q?.active && q.returning); // back in the hand
    if (state.phase === 'won') world.eye.begin(p, mainArena(state));
    const d = moveCamera(state, dt); if (events) for (const e of events) trip.event(e); trip.update(state, dt, camera, pos, W / H); const won = state.phase === 'won' && state.dream !== 'matrix' && state.story !== 'shift' && state.story !== 'tide' ? smooth(1, 5.5, cam.won) : 0;
    world.update(state, look, dt, time, won); rules.update(state, dt, time, fx.lit); dreamRules.update(state, dt, time); homeRules.update(state, dt, time); mindRules.update(state, dt, time, world.floor); newRules.update(state, dt, time, (e) => ({ y: enemies.top(e), boss: !!e._def?.boss })); shiftRules.update(state, dt, time); tricks.update(state, dt, time); extras.update(state, dt, time); enemies.update(state, dt, alpha); doll.update(state, dt, time, alpha, pos); if (state.phase === 'won' && (state.dream === 'street' || state.dream === 'matrix')) { doll.group.visible = false; if (cam.won > 1.4 || state.dream === 'matrix') props.clear(); } else doll.group.visible = true; needle.update(state, doll.hand, dt); if ((state.kitId ?? 'sew') === 'sew' && state.thread) thread.update(state, doll.hand, needle, camera, dt, time); else thread.hide(); props.update(state, dt, time); kits.update(state, dt, time, alpha, pos, world.floor(state.arena || 0), false, doll.hand, enemies); kits.ride(state, enemies, props, doll); hazards.update(state, dt); shots.update(state, time, alpha); pickups.update(state, time); if (state.phase === 'won' && state.dream === 'matrix') helpers.clear(); else helpers.update(state, dt, time, alpha, pos); fx.update(state, dt, time);
    pace(dt);
    fade = Math.max(0, fade - dt / 1.1); show(scene, camera, d, won);
  }

  resize();
  return {
    update, resize,
    /** A new run, or the way back to the menu, where the last set is left standing out of sight. */
    reset() { time = time % 1000; built = alias = null; },
    setQuality(q) { const n = q !== 'low'; if (n === hi) return; hi = n; scale = 1; before = 0; fixed = false; gl.shadowMap.enabled = hi; world.setQuality(hi); for (const s of [scene, room.scene]) s.traverse((o) => { if (o.material) for (const m of [].concat(o.material)) m.needsUpdate = true; }); gl.toneMappingExposure = 1; resize(); },
    /** 0, 0.5 or 1 (true and false still work): shake, kick and punch of the camera. */
    setShake(b) { shakeOn = clamp(+b || 0, 0, 1); },
    /** How far the trip of the third story bends the lens: 1, or less for calmer eyes. */
    setTrip(k) { trip.calm = +k; },
    /** 'auto' lets the renderer trade sharpness for speed; a number is a fixed share of the screen's own resolution. */
    setSharpness(q) { const n = q === 'auto' || !(+q > 0) ? 'auto' : clamp(+q, .5, 1); if (n === sharp) return; sharp = n; scale = 1; before = seen = slow = 0; fixed = false; resize(); },
    setMenu(b) { if (menu !== !!b) { trip.clear(); menu = !!b; cam.cut = true; fade = 1; if (menu) room.cut(); } },
    /** What the room shows: { screen: 'title' | 'menu' | 'pick' | 'leave', doll, needle, open, memories, total }. */
    setRoom(view) { room.set(view); },
    /** The toy under a point of the screen, if any; the others turn to look. */
    toyAt(px, py) { if (px === null) { room.away(); return null; } const r = canvas.getBoundingClientRect(); return room.point(((px - r.left) / r.width) * 2 - 1, ((py - r.top) / r.height) * 2 - 1); },
    /** Unit direction from the doll to the cursor on the floor, and `d`, how far away it is. */
    aimFromScreen(px, py, state) {
      const r = canvas.getBoundingClientRect(); ndc.set(((px - r.left) / r.width) * 2 - 1, -((py - r.top) / r.height) * 2 + 1); trip.warp(ndc.x * .5 + .5, ndc.y * .5 + .5, ndc); ndc.multiplyScalar(2).subScalar(1); ray.setFromCamera(ndc, camera);
      const o = ray.ray.origin, q = ray.ray.direction, t = q.y < -1e-4 ? -o.y / q.y : 1000, x = o.x + q.x * t - state.player.x, z = o.z + q.z * t - state.player.z, l = Math.hypot(x, z); return l > 1e-3 ? { x: x / l, z: z / l, d: Math.min(l, 200) } : { x: 0, z: 0, d: 0 };
    },
    dispose() { world.clear(); post.dispose(); mirror.dispose(); scene.traverse((o) => { o.geometry?.dispose?.(); for (const m of [].concat(o.material || [])) m.dispose?.(); }); scene.environment?.dispose(); gl.dispose(); },
    debug: { doll, post, scene, camera, gl, cam, world, enemies, fx, helpers, kits, props, needle, thread, room },
  };
}
