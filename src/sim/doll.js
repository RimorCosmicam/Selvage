// The doll: walking, dashing, the needle, the thread and the pull.
import { DEPTH, depth, DOLLS, might, NEEDLES, PLAYER, THREAD } from './defs.js';
import { angleDiff, charm, dist, emit, segDist, setTier } from './util.js';
import { addPincushion, clampArena, clampDoll } from './layout.js';
import { addStagger, burst, clearThread, findThing, flat, heal, hurt, knock, pinRing, snapThread } from './combat.js';
import { field, icy, inSpot } from './rules.js';

export function updateDoll(s, input, dt) {
  const p = s.player, D = DOLLS[s.dollId], K = s.kit;
  p.invuln = Math.max(0, p.invuln - dt);
  p.throwCd = Math.max(0, p.throwCd - dt);
  p.dashCdMax = PLAYER.dashCd * (1 - 0.15 * charm(s, 'feet')) * (s.kit && setTier(s, 'brass') > 1 ? 0.75 : 1);
  if (p.dashCharges < p.dashChargesMax) {
    p.dashCd -= dt;
    if (p.dashCd <= 0) { p.dashCharges++; p.dashCd = p.dashCharges < p.dashChargesMax ? p.dashCdMax : 0; }
  } else p.dashCd = 0;
  s._mendCd = Math.max(0, s._mendCd - dt * [1, 1, 1.5, 2.2][charm(s, 'mend')]);
  s._spool = Math.max(0, s._spool - dt);
  s.thread.max = THREAD.max + (s._depth >= 2 ? 1 : 0) + charm(s, 'stitch') + 2 * charm(s, 'greedy') + (setTier(s, 'brass') > 1 ? 1 : 0) + (s._spool > 0 ? 2 : 0);
  s.thread.duration = (THREAD.duration + 2 * charm(s, 'long')) * (charm(s, 'greedy') ? 0.5 : 1);

  let mx = +input.mx || 0, mz = +input.mz || 0;
  const ml = Math.hypot(mx, mz);
  if (ml > 1) { mx /= ml; mz /= ml; }
  p.moving = ml > 0.05;
  aimDoll(s, +input.ax || 0, +input.az || 0);

  if (input.dash && p.dashCharges > 0 && !p.dashing && !p.zipping) startDash(s, mx, mz, ml);
  // A press that comes a touch early is remembered; holding throws again as soon as it can.
  if (!s.kit) {
  s._throwBuf = input.throw && !s._throwWas ? 0.15 : Math.max(0, s._throwBuf - dt);
  s._throwWas = !!input.throw;
  if ((input.throw || s._throwBuf > 0) && canThrow(s)) { s._throwBuf = 0; throwNeedle(s); }
  if (input.pull) s._pullBuf = 0.3;
  if (s._pullBuf > 0) {
    s._pullBuf -= dt;
    // Pressed a touch early: wait for the needle in flight, then pull.
    if (s.thread.ids.length && !s.thread.pulling && (input.pull || !s.needle.active || s.needle.returning)) { s._pullBuf = 0; startPull(s); }
  }
  }

  const ox = p.x, oz = p.z, f = field(s, p.x, p.z, true);
  if (p.zipping) {
    const z = s._zip, dx = z.x - p.x, dz = z.z - p.z, d = Math.hypot(dx, dz);
    z.t -= dt;
    if (d > 1.1 && z.t > 0) { const k = Math.min(32 * dt, d - 1) / d; p.x += dx * k; p.z += dz * k; }
    else { p.zipping = false; p.invuln = Math.max(p.invuln, 0.2); }
  } else if (p.dashing) {
    p.x += s._dash.x * PLAYER.dashSpeed * dt; p.z += s._dash.z * PLAYER.dashSpeed * dt;
    s._dash.t -= dt;
    if (s._dash.t <= 0) { p.dashing = false; emit(s, 'dashEnd', { x: p.x, z: p.z }); s._slide.x = s._dash.x * 9; s._slide.z = s._dash.z * 9; }
    if (D.id === 'soldier') shove(s);
  } else {
    // Nothing to fight: long strides. They shorten at once when a fight begins.
    s._stride = s.fighting ? 0 : Math.min(1, (s._stride || 0) + dt * 2.5);
    const speed = PLAYER.speed * (1 + 0.6 * s._stride) * D.speed * (1 + 0.08 * charm(s, 'feet')) * (1 + (s._haste?.v ?? 0)) * (charm(s, 'thorn') ? 0.88 : 1) * (s._throwFace > 0 ? PLAYER.throwSlow : 1) * (K?.rolling ? 0 : K?.hug != null ? 0.3 : K?.slow ?? 1) * f.slow;
    if (icy(s)) {
      const g = 1 - Math.exp(-3.4 * dt);
      s._slide.x += (mx * speed - s._slide.x) * g; s._slide.z += (mz * speed - s._slide.z) * g;
    } else { s._slide.x = mx * speed; s._slide.z = mz * speed; }
    p.x += (s._slide.x + f.x + s._push.x + s._draw.x) * dt; p.z += (s._slide.z + f.z + s._push.z + s._draw.z) * dt;
  }
  const decay = Math.exp(-7 * dt);
  s._push.x *= decay; s._push.z *= decay;
  s._draw.x = s._draw.z = 0;
  if (s.fighting && icy(s) && dist(p, s.layout.arenas[s.arena]) > s.layout.arenas[s.arena].radius - PLAYER.radius) s._slide.x = s._slide.z = 0;
  clampDoll(s, p);
  p.vx = (p.x - ox) / dt; p.vz = (p.z - oz) / dt;
  if (p.moving && s._throwFace <= 0) p.facing = Math.atan2(mx, mz);
  s._throwFace -= dt;
}

// The tin soldier's dash: small things are thrown back and dazed.
function shove(s) {
  const p = s.player;
  for (const e of [...s.enemies]) {
    if (e._def.boss || e._pull || s._shoved.has(e.uid) || dist(e, p) > e.radius + 1.25) continue;
    s._shoved.add(e.uid);
    if (!e._def.heavy) e.stun = Math.max(e.stun, 1.2);
    knock(e, p.x - s._dash.x * 2, p.z - s._dash.z * 2, 13);
    hurt(s, e, flat(s, 6));
  }
}

function reachable(s) {
  const list = s.enemies.filter((e) => e.spawnT <= 0); // still arriving: nothing to catch yet
  if (!s.kit) for (const q of s.props) if (q._arena === s.arena) list.push(q);
  return list;
}

function aimDoll(s, ax, az) {
  const p = s.player, l = Math.hypot(ax, az);
  if (l > 1e-4) { p.aimX = ax / l; p.aimZ = az / l; return; }
  let best = null, score = 30;
  for (const o of reachable(s)) {
    const d = dist(p, o) + (o.stitched ? 12 : 0) + (o.kind ? 6 : 0);
    if (d < score) { score = d; best = o; }
  }
  const d = best ? dist(p, best) : 0;
  if (d > 0.01) { p.aimX = (best.x - p.x) / d; p.aimZ = (best.z - p.z) / d; }
  else { p.aimX = Math.sin(p.facing); p.aimZ = Math.cos(p.facing); }
}

function startDash(s, mx, mz, ml) {
  const p = s.player;
  const x = ml > 0.05 ? mx / Math.hypot(mx, mz) : Math.sin(p.facing), z = ml > 0.05 ? mz / Math.hypot(mx, mz) : Math.cos(p.facing);
  // The crane glides a little longer, and lands more softly.
  const t = PLAYER.dashTime * (s.dollId === 'crane' ? 1.2 : 1);
  s._dash = { x, z, t };
  p.dashing = true; s._shoved.clear();
  if (p.dashCharges === p.dashChargesMax) p.dashCd = p.dashCdMax;
  p.dashCharges--;
  p.invuln = Math.max(p.invuln, t + (s.dollId === 'crane' ? 0.2 : 0.1));
  s._folded = charm(s, 'fold') > 0;
  emit(s, 'dash', { x: p.x, z: p.z, dx: x, dz: z });
  if (charm(s, 'pins')) pinRing(s, p.x, p.z, 5 * charm(s, 'pins'), 8);
}

// ---- needle
const canThrow = (s) => s.player.throwCd <= 0 && (!s.needle.active || (s.needle.returning && !s._flight.back)) && !s.thread.pulling && !s.player.zipping;

// Aim help: a throw that would miss bends a little toward something it can stitch, or toward a second thing behind the first.
// A throw that already has everything within that small angle is left alone.
const BEND = 0.17;
function bentAim(s, reach, speed, width) {
  const p = s.player, raw = Math.atan2(p.aimX, p.aimZ), help = Math.min(1, Math.max(0, +s.assist || 0));
  if (!help) return raw;
  const things = reachable(s).map((o) => {
    const t = Math.min(1, dist(o, p) / speed), x = o.x + (o.vx || 0) * t - p.x, z = o.z + (o.vz || 0) * t - p.z;
    return { o, a: Math.atan2(x, z), d: Math.hypot(x, z) };
  }).filter((q) => q.d < reach && q.d > 0.5 && Math.abs(angleDiff(q.a, raw)) < 0.6);
  const on = (a) => things.filter((q) => Math.cos(angleDiff(q.a, a)) > 0 && Math.abs(Math.sin(angleDiff(q.a, a))) * q.d < q.o.radius + width);
  const now = on(raw), room = s.thread.max - s.thread.ids.length;
  const worth = (list) => Math.min(Math.max(1, room), list.filter((q) => !q.o.stitched).length);
  let best = raw, value = worth(now), off = 0;
  for (const q of things) {
    const turned = Math.abs(angleDiff(q.a, raw));
    if (q.o.stitched || turned > BEND) continue;
    const line = on(q.a);
    if (now.some((n) => !line.includes(n))) continue; // never lose what the player was aiming at
    const v = worth(line);
    if (v > value || (v === value && best !== raw && turned < off)) { best = q.a; value = v; off = turned; }
  }
  return raw + angleDiff(best, raw) * help;
}

function throwNeedle(s) {
  const p = s.player, q = charm(s, 'quick'), N = NEEDLES[s.needleId];
  const reach = N.range + DOLLS[s.dollId].reach + 3 * charm(s, 'reach'), speed = N.speed * (1 + 0.25 * q);
  const aim = bentAim(s, reach, speed, N.width + N.lane), ax = Math.sin(aim), az = Math.cos(aim);
  let dx = ax, dz = az;
  // The hook sets out wide of the aim and swings across it.
  const bend = N.bend * s._bendSide;
  if (bend) { const c = Math.cos(bend), n = Math.sin(bend); [dx, dz] = [dx * c - dz * n, dx * n + dz * c]; s._bendSide *= -1; }
  s.needle = { active: true, x: p.x + dx * 0.5, y: 0.9, z: p.z + dz * 0.5, dx, dz, returning: false, lane: N.lane };
  const damage = N.damage * might(s) * (1 + 0.5 * charm(s, 'sharp') + 0.4 * charm(s, 'awl') + (setTier(s, 'paper') ? 0.3 : 0))
    * (charm(s, 'glass') ? 3 : 1) * (s._folded ? 2 + charm(s, 'fold') : 1);
  s._folded = false;
  s._flight = { gone: 0.5, hit: new Set(), reach, speed, damage, width: N.width, lane: N.lane, turn: (-2 * bend * speed) / reach, back: !!N.bend || setTier(s, 'paper') > 1, home: setTier(s, 'paper') > 1 ? 75 : 55 };
  p.throwCd = N.cd * (1 - 0.18 * q);
  p.facing = aim; s._throwFace = 0.25;
  emit(s, 'throw', { x: p.x, z: p.z, dx: ax, dz: az });
}

export function updateNeedle(s, dt) {
  const n = s.needle, p = s.player, f = s._flight;
  if (!n.active) return;
  const x0 = n.x, z0 = n.z;
  if (n.returning) {
    const dx = p.x - n.x, dz = p.z - n.z, d = Math.hypot(dx, dz), go = f.home * dt;
    if (d <= go + 0.4) { n.active = n.returning = false; n.x = p.x; n.z = p.z; return; }
    n.dx = dx / d; n.dz = dz / d; n.x += n.dx * go; n.z += n.dz * go;
    if (f.back) sweep(s, x0, z0);
    return;
  }
  if (f.turn) { const a = f.turn * dt, c = Math.cos(a), k = Math.sin(a); [n.dx, n.dz] = [n.dx * c - n.dz * k, n.dx * k + n.dz * c]; }
  const go = Math.min(f.speed * dt, f.reach - f.gone);
  n.x += n.dx * go; n.z += n.dz * go; f.gone += go;
  sweep(s, x0, z0);
  if (f.gone >= f.reach - 1e-6) { n.returning = true; if (f.back) f.hit.clear(); }
}

function sweep(s, x0, z0) {
  const n = s.needle, f = s._flight, px = -n.dz * f.lane, pz = n.dx * f.lane;
  const touches = (o) => {
    const r = o.radius + f.width;
    if (!f.lane) return segDist(o.x, o.z, x0, z0, n.x, n.z) < r;
    return segDist(o.x, o.z, x0 + px, z0 + pz, n.x + px, n.z + pz) < r || segDist(o.x, o.z, x0 - px, z0 - pz, n.x - px, n.z - pz) < r;
  };
  const hits = reachable(s).filter((o) => !f.hit.has(o.uid) && touches(o));
  const along = (o) => (o.x - x0) * n.dx + (o.z - z0) * n.dz;
  hits.sort((a, b) => along(a) - along(b));
  for (const o of hits) { f.hit.add(o.uid); needleHit(s, o); }
}

function glances(s, e, dx, dz) {
  if (e._as !== 'thimble' || e.stun > 0 || charm(s, 'awl')) return false;
  // Coming from in front: the needle travels against the way it faces.
  return Math.abs(angleDiff(e.facing, Math.atan2(-dx, -dz))) < 1.25;
}

function needleHit(s, o) {
  if (o.kind) { stitch(s, o); return; }
  if (o.hp <= 0) return;
  const n = s.needle, damage = s._flight.damage;
  if (glances(s, o, n.dx, n.dz)) { emit(s, 'glance', { x: o.x, z: o.z, uid: o.uid }); return; }
  hurt(s, o, damage, true);
  if (!o._def.heavy && !o.stitched) knock(o, o.x - n.dx, o.z - n.dz, 3);
  if (charm(s, 'comet')) for (const e of [...s.enemies]) if (e !== o && dist(e, o) < 1.9 + e.radius) hurt(s, e, damage * 0.5);
  if (o.hp <= 0) return;
  if (o._def.boss) addStagger(s, o, 0.012);
  stitch(s, o);
  if (charm(s, 'twin')) {
    let best = null, bd = 3.2;
    for (const e of s.enemies) if (e !== o && !e.stitched) { const d = dist(e, o); if (d < bd) { bd = d; best = e; } }
    if (best) stitch(s, best);
  }
}

export function stitch(s, o) {
  const t = s.thread;
  if (o.stitched || o.hp <= 0 || t.pulling || t.ids.length >= t.max) return;
  o.stitched = true;
  t.ids.push(o.uid); t.t = t.duration;
  emit(s, 'stitch', { uid: o.uid, count: t.ids.length, x: o.x, z: o.z, first: t.ids.length === 1, full: t.ids.length >= t.max });
  if (charm(s, 'stars')) for (const id of [...t.ids]) { const e = s.enemies.find((q) => q.uid === id); if (e && e !== o) hurt(s, e, flat(s, 4)); }
}

// ---- pull
function startPull(s) {
  const t = s.thread, p = s.player, things = t.ids.map((id) => findThing(s, id));
  const anchor = things.find((o) => o.kind === 'button'), boss = things.find((o) => o._def?.boss);
  const heavy = boss ?? things.filter((o) => o._def?.heavy).sort((a, b) => b.maxHp - a.maxHp)[0];
  if (charm(s, 'spring')) { p.dashCd = 0; p.dashCharges = p.dashChargesMax; }
  if (charm(s, 'kite')) p.invuln = Math.max(p.invuln, 0.5);
  if (things.every((o) => o.kind === 'button')) {
    const to = things[things.length - 1];
    clearThread(s);
    p.zipping = true; p.dashing = false; s._zip = { x: to.x, z: to.z, t: 1 };
    emit(s, 'zip', { x: to.x, z: to.z });
    return;
  }
  const fixed = boss ?? anchor ?? heavy ?? null;
  let cx = 0, cz = 0, kind = 'group';
  if (fixed) { cx = fixed.x; cz = fixed.z; kind = 'fixed'; }
  else if (things.length === 1) {
    const dx = things[0].x - p.x, dz = things[0].z - p.z, d = Math.hypot(dx, dz) || 1, reach = Math.min(d, 1.8);
    cx = p.x + (dx / d) * reach; cz = p.z + (dz / d) * reach; kind = 'single';
  } else for (const o of things) { cx += o.x / things.length; cz += o.z / things.length; }
  t.pulling = true;
  s._pull = { t: 0, x: cx, z: cz, fixed: fixed?.uid ?? 0, anchored: !!(fixed && things.length > 1), kind };
  things.forEach((o, i) => {
    if (o === fixed || o.kind === 'button') return;
    const a = i * 2.4, r = fixed ? fixed.radius * 0.8 : kind === 'single' ? 0 : 0.45;
    o._pull = { x: o.x, z: o.z, ox: Math.cos(a) * r, oz: Math.sin(a) * r };
    if (o._def) { o._st = 'move'; o._cd = Math.max(o._cd, 0.8); o.attackT = 0; o.anim = 'pulled'; s.hazards = s.hazards.filter((h) => h._owner !== o.uid); }
  });
  s.stats.pulls++;
  s.stats.bestPull = Math.max(s.stats.bestPull, things.length);
  emit(s, 'pull', { count: things.length, anchored: s._pull.anchored, x: cx, z: cz });
}

export function updateThread(s, dt) {
  const t = s.thread;
  if (s._echo && (s._echo.t -= dt) <= 0) {
    const q = s._echo; s._echo = null;
    emit(s, 'slam', { x: q.x, z: q.z, count: 1, power: q.damage });
    for (const e of [...s.enemies]) if (Math.hypot(e.x - q.x, e.z - q.z) < q.radius + e.radius) hurt(s, e, q.damage);
  }
  if (!t.ids.length) { t.pulling = false; return; }
  if (t.pulling) { tickPull(s, dt); return; }
  if (setTier(s, 'brass') > 1) t.t = t.duration;
  t.t -= dt;
  if (t.t <= 0) { snapThread(s); return; }
  const burn = 2.5 * charm(s, 'ember') + 6 * charm(s, 'thorn');
  s._burn += dt;
  if (burn && s._burn >= 0.5) {
    s._burn = 0;
    for (const id of [...t.ids]) { const e = s.enemies.find((q) => q.uid === id); if (e) hurt(s, e, flat(s, burn)); }
  }
  const max = THREAD.stretch + 4 * charm(s, 'long');
  let prev = null;
  for (const id of t.ids) {
    const o = findThing(s, id);
    if (dist(o, s.player) > max || (prev && dist(o, prev) > max)) { snapThread(s, o.x, o.z); return; }
    prev = o;
  }
}

function tickPull(s, dt) {
  const q = s._pull, fixed = q.fixed && findThing(s, q.fixed);
  if (fixed) { q.x = fixed.x; q.z = fixed.z; }
  q.t += dt;
  const k = Math.min(1, q.t / THREAD.pullTime), ease = k * k * (1.6 - 0.6 * k);
  for (const id of s.thread.ids) {
    const o = findThing(s, id), m = o._pull;
    if (!m) continue;
    o.x = m.x + (q.x + m.ox - m.x) * ease; o.z = m.z + (q.z + m.oz - m.z) * ease;
    clampArena(s, o, o.radius);
  }
  if (k >= 1) { s._slamming = true; slam(s); s._slamming = false; }
}

function slam(s) {
  const q = s._pull, things = s.thread.ids.map((id) => findThing(s, id)), n = things.length;
  const ripple = charm(s, 'ripple'), wood = setTier(s, 'wood');
  let each = THREAD.slam * Math.pow(n, THREAD.power) * (1 + 0.15 * charm(s, 'hem') + (wood ? 0.12 : 0));
  if (q.anchored) each *= 1.35 * (setTier(s, 'brass') ? 1.2 : 1);
  if (n > 1 && inSpot(s, q.x, q.z)) { each *= 1.5; emit(s, 'spotlit', { x: q.x, z: q.z }); }
  const daze = 1 + 0.4 * charm(s, 'knot');
  clearThread(s);
  emit(s, 'slam', { x: q.x, z: q.z, count: n, power: each, anchored: q.anchored });
  const inside = new Set(things.map((o) => o.uid));
  let cushions = 0, popped = null;
  for (const o of things) {
    if (o.kind === 'pincushion') { cushions++; s.props.splice(s.props.indexOf(o), 1); s._cushionT.push(charm(s, 'garden') ? 6 : 11); continue; }
    if (o.kind === 'button') { popped = o; continue; }
    if (o._def.boss) {
      hurt(s, o, n > 1 ? each * 1.7 : each);
      if (o.hp <= 0) return;
      if (n > 1) addStagger(s, o, Math.min(0.4, 0.1 * (n - 1)));
      continue;
    }
    if (o.hp <= 0) continue;
    o.stun = Math.max(o.stun, daze); o._vy = 3.5;
    if (q.kind !== 'single') knock(o, q.x, q.z, 4);
    hurt(s, o, o.uid === q.fixed ? each * 1.4 : each);
  }
  // Around the slam
  if (n > 1) {
    const r = 2.3 + ripple * 1.2, under = charm(s, 'undertow');
    for (const e of [...s.enemies]) {
      const d = Math.hypot(e.x - q.x, e.z - q.z) - e.radius;
      if (inside.has(e.uid) || d > (under ? 6 : r)) continue;
      if (!e._def.boss) { e.stun = Math.max(e.stun, under || wood > 1 ? daze : 0.4); knock(e, q.x, q.z, under ? -Math.min(14, d * 5) : 5); }
      if (d < r) hurt(s, e, each * (0.4 + 0.15 * ripple));
    }
    if (charm(s, 'hearth')) burst(s, q.x, q.z, 3.2, flat(s, 5 * n));
    if (charm(s, 'echo')) s._echo = { t: 0.35, x: q.x, z: q.z, radius: r, damage: each * 0.5 };
  }
  for (let i = 0; i < cushions; i++) burst(s, q.x, q.z, 3.4, flat(s, 20) + each * 0.4);
  if (charm(s, 'garden')) { for (const o of s.props.filter((b) => b.kind === 'button' && b._arena === s.arena)) burst(s, o.x, o.z, 3.2, flat(s, 16)); }
  else if (popped && q.anchored && charm(s, 'pop')) burst(s, popped.x, popped.z, 3.2, flat(s, 14 * charm(s, 'pop')));
  if (n >= 4 && charm(s, 'mend') && s._mendCd <= 0 && s.player.hp < s.player.maxHp) { heal(s, 1); s._mendCd = 15; emit(s, 'pickup', { kind: 'heart', x: s.player.x, z: s.player.z }); }
}

export function updateCushions(s, dt) {
  for (const o of s.props) if (o.kind === 'pincushion' && !o._pull && o._arena === s.arena) {
    const f = field(s, o.x, o.z);
    o.x += f.x * 0.6 * dt; o.z += f.z * 0.6 * dt;
    clampArena(s, o, o.radius);
  }
  if (!s.fighting) return;
  if (s.kitId === 'swing') for (let i = s._bagT.length - 1; i >= 0; i--) if ((s._bagT[i] -= dt) <= 0 && addPincushion(s, 'bag')) s._bagT.splice(i, 1);
  for (let i = s._cushionT.length - 1; i >= 0; i--) {
    s._cushionT[i] -= dt;
    if (s._cushionT[i] <= 0 && addPincushion(s)) s._cushionT.splice(i, 1);
  }
}
