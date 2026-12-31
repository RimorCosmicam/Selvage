// Small enemies: one short state machine each. move -> wind (telegraph) -> act -> rest.
import { DEPTH, depth } from './defs.js';
import { charm, clamp, dist, emit, range, segDist, turn } from './util.js';
import { clampArena } from './layout.js';
import { addHazard, addShot, diff, dropHazards, findThing, harm, hitDoll, hurt, restScale, snapThread, wind } from './combat.js';
import { field, frozen, icy } from './rules.js';
import { NEW } from './newrules.js';
import { updateBoss } from './bosses.js';

export function updateEnemies(s, dt) {
  const stop = frozen(s), ice = icy(s);
  let busy = 0;
  for (const e of s.enemies) if (!e._def.boss && (e._st === 'wind' || e._st === 'act')) busy++;
  s._busy = busy;
  s._maxBusy = Math.max(1, (s.boss ? [1, 1, 2, 3, 4][Math.round(s._depth)] : depth(s, 'attackers')) + diff(s).attackers + (s.knots >= 8 ? 3 : 0) + (s.kit?.dared > 0 ? 3 : 0)); // the soldier's dare brings more of them at once
  for (const e of [...s.enemies]) {
    if (e.hp <= 0) continue;
    e.hitFlash = Math.max(0, e.hitFlash - dt * 6);
    if (e.stone > 0) e.stone = Math.min(e.stone - dt, e.stun);
    if (e._pull) { e.vx = e.vz = 0; continue; }
    const ox = e.x, oz = e.z;
    if (e._kx || e._kz) {
      e.x += e._kx * dt; e.z += e._kz * dt;
      const k = Math.exp((ice ? -1.7 : -6) * dt);
      // On the ice a thrown thing slides until it meets the glass.
      if (ice && Math.hypot(e._kx, e._kz) > 4 && atEdge(s, e)) { const m = e.maxHp * 0.15; e._kx *= -0.4; e._kz *= -0.4; e.stun = Math.max(e.stun, 0.8); hurt(s, e, m); if (e.hp <= 0) continue; }
      e._kx *= k; e._kz *= k;
      if (Math.abs(e._kx) + Math.abs(e._kz) < 0.05) e._kx = e._kz = 0;
    }
    const px = e.x, pz = e.z;
    if (!stop) {
      if (e.spawnT > 0) { e.spawnT = Math.max(0, e.spawnT - dt / e._in); e.anim = 'spawn'; }
      else if (e.stun > 0) stunned(s, e, dt);
      else if (e._def.boss) updateBoss(s, e, dt);
      else think(s, e, dt);
      if (!e._def.boss && !(e._st === 'wind' && JUMP[e._as])) settle(e, dt);
      if (ice && !e._def.boss && e.y < 0.05 + (e._def.fly ?? 0)) {
        // Feet slip: the way it was going carries on for a moment.
        const g = 1 - Math.exp(-(e._st === 'act' ? 12 : 2.6) * dt);
        e._ix += ((e.x - px) / dt - e._ix) * g; e._iz += ((e.z - pz) / dt - e._iz) * g;
        e.x = px + e._ix * dt; e.z = pz + e._iz * dt;
      }
      const f = field(s, e.x, e.z), k = e._def.boss ? 0.3 : 1;
      e.x += f.x * k * dt; e.z += f.z * k * dt;
    }
    clampArena(s, e, e.radius);
    e.vx = (e.x - ox) / dt; e.vz = (e.z - oz) / dt;
  }
  separate(s);
}

function atEdge(s, e) {
  const a = s.layout.arenas[s.arena];
  return dist(e, a) > a.radius - e.radius - 0.05 && (e.x - a.x) * e._kx + (e.z - a.z) * e._kz > 0;
}

function stunned(s, e, dt) {
  e.stun = Math.max(0, e.stun - dt);
  e.anim = 'stunned'; e.attackT = 0;
  if (e._st === 'wind') { dropHazards(s, e.uid); e._cd = 0.8; }
  e._st = 'move';
  if (e._def.boss) e.y = Math.max(0, e.y - 14 * dt);
}

// Little hops after a slam, and flyers returning to their height.
function settle(e, dt) {
  const home = e._def.fly ?? 0;
  if (e._vy !== 0 || e.y > home) {
    e._vy -= 16 * dt; e.y += e._vy * dt;
    if (e.y <= home && e._vy < 0) { e.y = home; e._vy = 0; }
  } else if (e.y < home) e.y = Math.min(home, e.y + 2 * dt);
}

export function moveBy(s, e, dx, dz, speed, dt) {
  const slow = (e._stuck > 0 && !e._def.boss ? 0.4 : 1) * (e.stitched && !e._def.boss ? 0.75 - 0.15 * charm(s, 'knot') : 1);
  const v = speed * field(s, e.x, e.z).slow * slow * dt;
  e.x += dx * v; e.z += dz * v;
}

// The ones that leap: how far, how wide they land, how high they go.
const JUMP = { bolster: { far: 6, wide: 3, high: 1.8 }, hop: { far: 5, wide: 1.9, high: 2.4 } };
const LANE = 9.5; // how far a charge runs
const RANGE = { charge: 7.5, hop: 5.5, burst: 2.5, sweep: 3.2, spin: 6, button: 4.6, nestling: 4.4, nester: 4.4, moth: 7.5, snipper: 5.4, lamp: 11, thimble: 6.5, bolster: 6.5 };
const WIND = { charge: 0.95, hop: 0.9, burst: 1.05, sweep: 0.9, spin: 0.8, button: 0.6, nestling: 0.55, nester: 0.65, moth: 0.7, snipper: 0.62, lamp: 1.35, thimble: 0.75, bolster: 1.05 };
const ACT = { charge: 0.6, hop: 0, burst: 0, sweep: 0, spin: 1.7, button: 0.42, nestling: 0.36, nester: 0.42, moth: 0.8, snipper: 0.48, lamp: 0, thimble: 0.8, bolster: 0 };
const LUNGE = { charge: 15.5, spin: 6.2, button: 12.5, nestling: 13, nester: 11.5, moth: 12, snipper: 12.5, thimble: 10 };
const REST = { charge: 1.1, hop: 0.9, burst: 1.2, sweep: 0.9, spin: 0.2, button: 0.5, nestling: 0.45, nester: 0.7, moth: 0.4, snipper: 0.6, lamp: 1.8, thimble: 0.3, bolster: 1 };

function think(s, e, dt) {
  const p = ((s.rule.active || NEW[s.rule.id]?.always) && NEW[s.rule.id]?.lure?.(s, e)) || (s.decoy ?? s.player), t = e._as, rest = restScale(s);
  const dx = p.x - e.x, dz = p.z - e.z, d = Math.hypot(dx, dz) || 1e-3, ux = dx / d, uz = dz / d;
  const speed = e._def.speed * diff(s).speed * depth(s, 'speed') * (s.knots >= 2 ? 1.1 : 1) * (s.kit?.dared > 0 && t !== 'lamp' ? 1.5 : 1);
  e._cd = Math.max(0, e._cd - dt);

  if (e._st === 'move') {
    e.anim = 'move'; e.attackT = 0;
    if (t === 'snipper' && chaseThread(s, e, speed, dt)) return;
    e.facing = turn(e.facing, Math.atan2(ux, uz), (t === 'thimble' ? 1.7 : 7) * dt);
    if (e._cd <= 0 && d < RANGE[t] && s._busy < s._maxBusy && !(t === 'lamp' && s.enemies.some((o) => o !== e && o._as === 'lamp' && o._st === 'wind' && !o._pull && o.stun <= 0))) { // one shooter at a time
      s._busy++;
      e._st = 'wind'; e._t = 0; e._aimed = false; e._wind = wind(s, WIND[t]); e._dx = ux; e._dz = uz;
      const big = e.elite ? 1.15 : 1;
      if (JUMP[t]) {
        // It heaves itself at the doll and lands on the ring.
        const far = Math.min(d, JUMP[t].far);
        e._from = { x: e.x, z: e.z }; e._to = { x: e.x + ux * far, z: e.z + uz * far };
        addHazard(s, 'ring', e.uid, e._wind, { ...e._to, radius: JUMP[t].wide * big });
      } else if (t === 'burst') addHazard(s, 'ring', e.uid, e._wind, { x: e.x, z: e.z, radius: 2.9 * big });
      else if (t === 'sweep') addHazard(s, 'cone', e.uid, e._wind, { x: e.x, z: e.z, radius: 4 * big, facing: Math.atan2(ux, uz), arc: 2 });
      else if (t === 'charge') addHazard(s, 'line', e.uid, e._wind, { x: e.x, z: e.z, x2: e.x + ux * LANE, z2: e.z + uz * LANE, width: e.radius * 2, _show: true }); // the lane does no harm; what comes down it does
      return;
    }
    steer(s, e, t, d, ux, uz, speed, dt);
    return;
  }

  e._t += dt;
  if (e._st === 'wind') {
    e.anim = 'windup'; e.attackT = clamp(e._t / e._wind, 0.01, 1);
    if (JUMP[t]) {
      const k = clamp((e.attackT - 0.45) / 0.55, 0, 1);
      if (k > 0) { e.x = e._from.x + (e._to.x - e._from.x) * k; e.z = e._from.z + (e._to.z - e._from.z) * k; e.y = Math.sin(k * Math.PI) * JUMP[t].high; e._vy = 0; }
    }
    else if (t === 'charge' || t === 'burst' || t === 'sweep') {
      // Its mind is made up. Pushed about, it takes its mark along.
      e.facing = turn(e.facing, Math.atan2(e._dx, e._dz), 12 * dt);
      const h = s.hazards.find((q) => q._owner === e.uid);
      if (h) { h.x = e.x; h.z = e.z; if (t === 'charge') { h.x2 = e.x + e._dx * LANE; h.z2 = e.z + e._dz * LANE; } }
    }
    else if (e._t < e._wind * (t === 'lamp' ? 0.5 : 0.7)) {
      const ahead = (e._wind - e._t + (LUNGE[t] ? d / LUNGE[t] : d / 9)) * depth(s, 'lead') * diff(s).lead;
      const lx = dx + clamp(p.vx, -6, 6) * ahead, lz = dz + clamp(p.vz, -6, 6) * ahead, l = Math.hypot(lx, lz) || 1;
      e._dx = lx / l; e._dz = lz / l; e.facing = turn(e.facing, Math.atan2(lx, lz), 6 * dt);
    }
    else if (t === 'lamp' && !e._aimed) {
      // It has made up its mind: a line shows where the shot will go. The line itself does no harm.
      e._aimed = true;
      addHazard(s, 'line', e.uid, Math.max(0.46, e._wind - e._t), { x: e.x, z: e.z, x2: e.x + e._dx * 11, z2: e.z + e._dz * 11, width: 0.8, _show: true });
    }
    if (e._t < e._wind) return;
    e._aimed = false;
    e._t = 0; e._st = 'act'; e._hit = false; e.attackT = 0;
    e._act = t === 'spin' || t === 'charge' ? ACT[t] : LUNGE[t] ? clamp((d + 2) / LUNGE[t], ACT[t], ACT[t] * 1.6) : 0;
    if (t === 'lamp') spit(s, e);
  } else if (e._st === 'act') {
    e.anim = 'attack';
    if (LUNGE[t]) {
      if (t === 'spin') { // it comes after the doll, but turns wide
        const a = turn(Math.atan2(e._dx, e._dz), Math.atan2(ux, uz), 1.9 * dt);
        e._dx = Math.sin(a); e._dz = Math.cos(a);
      }
      const v = LUNGE[t] * field(s, e.x, e.z).slow * dt;
      e.x += e._dx * v; e.z += e._dz * v;
      e.facing = Math.atan2(e._dx, e._dz);
      if (!e._hit && dist(e, s.player) < e.radius * 0.75 + 0.5) { e._hit = true; hitDoll(s, harm(s, e.elite ? 'strike' : 'touch'), e.x, e.z); }
    }
    // One that has charged behind its shield, or spun, is dizzy, and open from every side.
    if (e._t >= e._act) { e._st = 'rest'; e._t = 0; if (t === 'thimble' || t === 'spin') { e.stun = 1.3; e._cd = 1.2; } }
  } else {
    e.anim = 'rest';
    if (e._t >= REST[t] * rest) { e._st = 'move'; e._cd = range(s, 0.7, 1.6) * rest; }
  }
}

function steer(s, e, t, d, ux, uz, speed, dt) {
  const side = e._side;
  if (t === 'lamp') {
    const back = d < 6.5 ? -1 : d > 9 ? 1 : 0;
    moveBy(s, e, ux * back - uz * side * 0.5, uz * back + ux * side * 0.5, speed, dt);
  } else if (t === 'moth') {
    const k = d > 6 ? 1 : d < 4.5 ? -0.7 : 0;
    moveBy(s, e, ux * k - uz * side * 0.75, uz * k + ux * side * 0.75, speed, dt);
  } else if (d > 1.5) {
    // Waiting their turn, they circle rather than press in.
    const wait = s._busy >= s._maxBusy && d < 4;
    moveBy(s, e, wait ? -uz * side : ux, wait ? ux * side : uz, wait ? speed * 0.5 : speed, dt);
  }
}

function spit(s, e) {
  const n = e.elite ? 3 : 1, base = Math.atan2(e._dx, e._dz), v = 6.4 * diff(s).speed * depth(s, 'shot');
  for (let i = 0; i < n; i++) {
    const a = base + (i - (n - 1) / 2) * 0.4;
    addShot(s, 'spit', e.x + Math.sin(a) * 0.6, e.z + Math.cos(a) * 0.6, Math.sin(a) * v, Math.cos(a) * v);
  }
  emit(s, 'shoot', { x: e.x, z: e.z });
}

// Snippers go for a taut thread between two stitches.
function chaseThread(s, e, speed, dt) {
  const ids = s.thread.ids;
  if (e.stitched || ids.length < 2 || s.thread.pulling || charm(s, 'wax')) { e._snip = 0; return false; }
  let bd = 9, a = null, b = null;
  for (let i = 1; i < ids.length; i++) {
    const p = findThing(s, ids[i - 1]), q = findThing(s, ids[i]), d = segDist(e.x, e.z, p.x, p.z, q.x, q.z);
    if (d < bd) { bd = d; a = p; b = q; }
  }
  if (!a) { e._snip = 0; return false; }
  const mx = (a.x + b.x) / 2 - e.x, mz = (a.z + b.z) / 2 - e.z, l = Math.hypot(mx, mz) || 1;
  e.facing = turn(e.facing, Math.atan2(mx, mz), 9 * dt);
  e.anim = 'snip';
  if (bd < 0.7 && e._cd < 1.4) {
    // It has to close its blades first, so a quick pull still wins.
    e._snip += dt; e.attackT = Math.min(1, e._snip / 0.5);
    if (e._snip >= 0.5) { e._snip = 0; e._cd = 2.2; e.attackT = 0; snapThread(s, e.x, e.z); }
    return true;
  }
  e._snip = 0;
  if (bd >= 0.5) moveBy(s, e, mx / l, mz / l, speed, dt);
  return true;
}

function separate(s) {
  const L = s.enemies, p = s.player;
  for (let i = 0; i < L.length; i++) {
    const a = L[i];
    if (a._pull) continue;
    for (let j = i + 1; j < L.length; j++) {
      const b = L[j];
      if (b._pull) continue;
      const min = (a.radius + b.radius) * 1.05;
      let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      if (d >= min) continue;
      let gap = min - d;
      if (d < 1e-3) { dx = Math.cos(b.uid); dz = Math.sin(b.uid); d = 1; }
      gap *= 0.35 / d;
      const wa = a._def.boss ? 0 : b._def.boss ? 1 : a._def.heavy === b._def.heavy ? 0.5 : a._def.heavy ? 0.15 : 0.85;
      a.x -= dx * gap * wa; a.z -= dz * gap * wa; b.x += dx * gap * (1 - wa); b.z += dz * gap * (1 - wa);
    }
    // Nobody stands inside the doll.
    let dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz);
    const min = a.radius + 0.4;
    if (d < min && a.y < 1.6 && !p.dashing && !p.zipping && !s.kit?.under) {
      let gap = min - d;
      if (d < 1e-3) { dx = Math.sin(a.uid); dz = Math.cos(a.uid); d = 1; }
      gap /= d;
      if (a._def.boss) { s._push.x -= dx * gap * 6; s._push.z -= dz * gap * 6; }
      else if (a._st !== 'act') { a.x += dx * gap * 0.5; a.z += dz * gap * 0.5; }
    }
    clampArena(s, a, a.radius);
  }
}
