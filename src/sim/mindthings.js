// The five travellers' sub-weapons, five each. keepsakes.js hands in the tools they share, as it does for petthings.js.
import { TAU, angleDiff, clamp, dist, emit, rand, segDist, shuffle, turn } from './util.js';
import { knock } from './combat.js';
import { clampArena } from './layout.js';

export default ({ foes, strike, ready, helper, remove, companions, of, every, crowds, splash, daze, inArena }) => {
  const near = (s, at, far = 99, not = null) => foes(s).reduce((b, e) => { const d = dist(e, at); return e !== not && d < far && d < (b ? dist(b, at) : 1e9) ? e : b; }, null);
  const go = (h, v, dt) => { h.x += Math.sin(h.facing) * v * dt; h.z += Math.cos(h.facing) * v * dt; };
  const row = (s, wide, skip = 0) => {
    const p = s.player, list = foes(s), at = (e) => Math.atan2(e.x - p.x, e.z - p.z);
    const best = list.map((e) => [list.filter((q) => { const g = angleDiff(at(q), at(e)); return Math.cos(g) > 0 && Math.abs(Math.sin(g)) * dist(q, p) < q.radius + wide; }).length, e]).sort((a, b) => b[0] - a[0]);
    return at(best[skip % best.length][1]) + (skip >= best.length ? 0.7 * skip : 0);
  };
  const done = (s, h, dt, life) => { h.t = Math.min(1, h.t + dt / life); if (h.t >= 1) { remove(s, h); return true; } return false; };
  const hop = (h, dt, high) => { h.t = Math.min(1, h.t + dt / h._in); h.x = h._x + (h._tx - h._x) * h.t; h.z = h._z + (h._tz - h._z) * h.t; h.y = Math.sin(h.t * Math.PI) * high; return h.t >= 1; };
  const aimHop = (h, to, time) => { Object.assign(h, { _x: h.x, _z: h.z, _tx: to.x, _tz: to.z, _in: time, t: 0, facing: Math.atan2(to.x - h.x, to.z - h.z) }); };
  // Falls out of the sky onto one place, then lies there a moment.
  const falls = (s, h, dt, time, high, land, rest = 0.35) => {
    if (h.state === 'down') { done(s, h, dt, rest); return; }
    h.t = Math.min(1, h.t + dt / time); h.y = high * (1 - h.t * h.t);
    if (h.t >= 1) { h.state = 'down'; h.t = 0; h.y = 0; land(); }
  };
  // Goes from one enemy to the next, always the nearest it has not just been through.
  const prowl = (s, h, dt, v, bend, home, stay) => {
    const p = s.player; if (dist(h, p) > 26) { h.x = p.x; h.z = p.z; }
    let e = s.fighting ? s.enemies.find((q) => q.uid === h._to && q.hp > 0) : null;
    if (!e && s.fighting) { e = near(s, h, 18, s.enemies.find((q) => q.uid === h._last)) ?? near(s, h, 18); h._to = e?.uid ?? 0; }
    const to = e ?? home, d = dist(to, h); if (d > 0.1) h.facing = turn(h.facing, Math.atan2(to.x - h.x, to.z - h.z), bend * dt);
    go(h, e ? v : Math.min(v, d * 3), dt); clampArena(s, h, 0.3);
    if (e && d < e.radius + stay) { h._last = e.uid; h._to = 0; }
  };
  // Rolling rings of sound: whoever the edge crosses is hit once.
  const rolling = (s, kind, id, dt, v, damage, push, stun = 0) => { for (const h of of(s, kind)) { if (h._wait > 0) { h._wait -= dt; h.radius = 0; continue; } const was = h.radius; h.radius += v * dt; h.t = h.radius / h.len; for (const e of foes(s)) { const d = dist(e, h); if (d < h.radius + e.radius && d > was - e.radius - 0.4 && ready(s, e, `r${h.uid}`, 9)) { if (push) knock(e, h.x, h.z, push); if (stun) daze(e, stun); strike(s, id, kind, e, damage, 0); } } if (h.t >= 1) remove(s, h); } };

  return {
    // ---- the Warrior
    embers(s, k, L, dt) {
      const p = s.player, n = [3, 4, 4, 5, 7][L - 1], r = L >= 3 ? 3.2 : 2.5; k.a = (k.a + (L >= 3 ? 3.6 : 2.9) * dt) % TAU;
      companions(s, 'fireember', n).forEach((h, i) => {
        const a = k.a + (i / n) * TAU; h.x = p.x + Math.sin(a) * r; h.z = p.z + Math.cos(a) * r; h.y = 0.9 + Math.sin(s.time * 4 + i * 2) * 0.25; h.radius = 0.6; h.facing = a + Math.PI / 2; h.t = Math.max(0, h.t - dt * 4); h.state = 'burn';
        if (s.fighting) for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `em${i}`, 0.5)) { h.t = 1; strike(s, 'embers', 'fireember', e, L >= 5 ? 6.6 : 5); }
      });
    },
    ritualdrum(s, k, L, dt) {
      const p = s.player, r = L >= 2 ? 4.6 : 3.7, beat = (wait) => helper(s, 'drumbeat', p.x, p.z, { y: 0, radius: r, state: 'wait', _wait: wait });
      every(s, k, L >= 3 ? 1.8 : 2.4, dt, () => { beat(0); if (L >= 5) beat(0.28); });
      for (const h of of(s, 'drumbeat')) {
        if (h.state === 'wait') { if ((h._wait -= dt) > 0) continue; h.state = 'beat'; h.x = p.x; h.z = p.z; emit(s, 'drumbeat', { x: h.x, z: h.z, radius: r }); for (const e of foes(s)) if (dist(e, h) < r + e.radius) strike(s, 'ritualdrum', 'drumbeat', e, L >= 4 ? 11.5 : 8.5, 2.5); }
        h.x = p.x; h.z = p.z; done(s, h, dt, 0.4);
      }
    },
    totem(s, k, L, dt) {
      const life = L >= 3 ? 5 : 3.6, gap = L >= 2 ? 0.36 : 0.5;
      every(s, k, 5, dt, () => crowds(s, L >= 5 ? 2 : 1, 4).forEach((at) => { const p = s.player, h = helper(s, 'totem', at.x + (p.x - at.x) * 0.35, at.z + (p.z - at.z) * 0.35, { y: 0, radius: 0.7, state: 'rise', _next: 0.35 }); if (h) splash(s, 'totem', 'totem', h, 1.7, 8, 0.4); }));
      for (const h of of(s, 'totem')) {
        if (done(s, h, dt, life)) continue; h.state = 'stand';
        if ((h._next -= dt) > 0) continue; h._next = gap;
        const list = [...foes(s)].sort((a, b) => dist(a, h) - dist(b, h)); for (let i = 0; i < (L >= 4 ? 2 : 1); i++) { const e = list[i % (list.length || 1)]; if (e && dist(e, h) < 9) { h.facing = Math.atan2(e.x - h.x, e.z - h.z); helper(s, 'totemspark', h.x, h.z, { y: 1.8, radius: 0.35, state: 'fly', facing: h.facing + i * 0.1 }); } }
      }
      for (const h of of(s, 'totemspark')) { go(h, 17, dt); h.y = Math.max(0.8, h.y - 5 * dt); const e = foes(s).find((q) => dist(q, h) < q.radius + h.radius); if (e) { remove(s, h); strike(s, 'totem', 'totemspark', e, 5.2, 1); } else done(s, h, dt, 0.7); }
    },
    hawk(s, k, L, dt) {
      const r = L >= 2 ? 1.95 : 1.5;
      every(s, k, L >= 3 ? 1.9 : 2.6, dt, () => { const list = [...foes(s)].sort((a, b) => b.hp - a.hp); for (let i = 0; i < Math.min(list.length, L >= 5 ? 2 : 1); i++) helper(s, 'hawk', list[i].x, list[i].z, { y: 6, radius: r, state: 'stoop', facing: rand(s) * TAU, _e: list[i] }); });
      for (const h of of(s, 'hawk')) { if (h.state === 'stoop' && s.enemies.includes(h._e)) { h.x = h._e.x; h.z = h._e.z; } falls(s, h, dt, 0.42, 6, () => splash(s, 'hawk', 'hawk', h, r, L >= 4 ? 21 : 15, L >= 4 ? 0.6 : 0), 0.45); }
    },
    smokesnake(s, k, L, dt) {
      companions(s, 'smoke', L >= 5 ? 2 : 1, { _to: 0, _last: 0, _trail: [] }).forEach((h, i) => {
        h.radius = L >= 2 ? 1.05 : 0.8; h.y = 0.7; h.state = 'wind'; const a = s.time * 1.4 + i * 3;
        prowl(s, h, dt, L >= 3 ? 9.4 : 7.2, 4.6, { x: s.player.x + Math.sin(a) * 2.6, z: s.player.z + Math.cos(a) * 2.6 }, 0.2);
        // Its whole length bites, not only its head.
        h._trail.push({ x: h.x, z: h.z }); if (h._trail.length > 24) h._trail.shift();
        const body = h._trail.filter((_, j) => j % 6 === 0); h.body = body;
        if (s.fighting) for (const e of foes(s)) if ((dist(e, h) < e.radius + h.radius || body.some((q) => dist(q, e) < e.radius + h.radius * 0.7)) && ready(s, e, `sm${i}`, 0.5)) { strike(s, 'smokesnake', 'smoke', e, 6.2, 0); if (L >= 4) e._stuck = Math.max(e._stuck || 0, 0.8); }
      });
    },

    // ---- the Monk
    beads(s, k, L, dt) {
      const p = s.player, n = [5, 7, 7, 9, 12][L - 1]; k.a = (k.a + (L >= 3 ? 3.1 : 2.4) * dt) % TAU;
      const r = 3.1 + Math.sin(s.time * 1.7) * 1.4;
      companions(s, 'bead', n).forEach((h, i) => { const a = k.a + (i / n) * TAU; h.x = p.x + Math.sin(a) * r; h.z = p.z + Math.cos(a) * r; h.y = 0.9; h.radius = 0.42; h.facing = a; h.t = Math.max(0, h.t - dt * 4); if (s.fighting) for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `be${i}`, 0.7)) { h.t = 1; strike(s, 'beads', 'bead', e, L >= 5 ? 4.6 : 3.7, 0.8); } });
    },
    incense(s, k, L, dt) {
      const r = L >= 2 ? 2.9 : 2.3, life = L >= 4 ? 5.2 : 3.7;
      every(s, k, 4.6, dt, () => crowds(s, [1, 1, 2, 2, 3][L - 1], r).forEach((at) => helper(s, 'incense', at.x, at.z, { y: 0, radius: r, state: 'burn' })));
      for (const h of of(s, 'incense')) { h.radius = r * clamp(h.t * 6, 0.35, 1); for (const e of foes(s)) if (dist(e, h) < h.radius + e.radius * 0.5) { e._stuck = 0.25; if (ready(s, e, 'in', 0.45)) strike(s, 'incense', 'incense', e, 5, 0); } done(s, h, dt, life); }
    },
    koi(s, k, L, dt) {
      const p = s.player, n = L >= 5 ? 4 : 2; k.a = (k.a + (L >= 3 ? 3.3 : 2.5) * dt) % TAU;
      companions(s, 'koi', n).forEach((h, i) => {
        // Round each other, and the pair of them round you.
        const pair = Math.floor(i / 2), g = k.a * 0.55 + pair * Math.PI, a = k.a * 1.6 + (i % 2) * Math.PI, was = { x: h.x, z: h.z };
        h.x = p.x + Math.sin(g) * 2.9 + Math.sin(a) * 1.35; h.z = p.z + Math.cos(g) * 2.9 + Math.cos(a) * 1.35; h.y = 0.7; h.radius = L >= 2 ? 1.05 : 0.84; h.state = i % 2 ? 'dark' : 'light';
        if (dist(h, was) > 0.001) h.facing = Math.atan2(h.x - was.x, h.z - was.z); h.t = Math.max(0, h.t - dt * 4);
        if (s.fighting) for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `ko${i}`, 0.55)) { h.t = 1; strike(s, 'koi', 'koi', e, L >= 4 ? 9.8 : 7); }
      });
    },
    lotuses(s, k, L, dt) {
      const r = L >= 2 ? 2.2 : 1.7;
      every(s, k, L >= 4 ? 2 : 2.8, dt, () => crowds(s, [2, 2, 3, 3, 4][L - 1], r).forEach((at) => helper(s, 'lotus', at.x, at.z, { y: 0, radius: r, state: 'bud', facing: rand(s) * TAU, _wait: 0.4 })));
      for (const h of of(s, 'lotus')) { if (h.state === 'bud') { if ((h._wait -= dt) > 0) continue; h.state = 'open'; splash(s, 'lotuses', 'lotus', h, r, 11, L >= 5 ? 0.7 : 0.2); } done(s, h, dt, 0.7); }
    },
    gong(s, k, L, dt) {
      const p = s.player, len = L >= 2 ? 8.4 : 6.4;
      every(s, k, L >= 3 ? 2.6 : 3.6, dt, () => { for (let i = 0; i < (L >= 5 ? 2 : 1); i++) helper(s, 'gongring', p.x, p.z, { y: 0, radius: 0.4, len, state: 'roll', _wait: i * 0.35 }); emit(s, 'gongRing', { x: p.x, z: p.z }); });
      rolling(s, 'gongring', 'gong', dt, 11, 11.5, L >= 4 ? 6 : 1.5, L >= 4 ? 0.5 : 0);
    },

    // ---- the Modern Person
    headphones(s, k, L, dt) {
      const p = s.player, w = L >= 2 ? 1.05 : 0.78;
      every(s, k, L >= 3 ? 1.3 : 1.8, dt, () => { const a = row(s, w), n = L >= 5 ? 4 : L >= 4 ? 2 : 1; for (let i = 0; i < n; i++) helper(s, 'soundwave', p.x, p.z, { radius: w, state: 'fly', facing: a + (i / n) * TAU }); });
      for (const h of of(s, 'soundwave')) { go(h, 19, dt); for (const e of foes(s)) if (dist(e, h) < e.radius + w && ready(s, e, `so${h.uid}`, 3)) strike(s, 'headphones', 'soundwave', e, 9, 2); done(s, h, dt, 0.65); }
    },
    messages(s, k, L, dt) {
      const p = s.player, v = L >= 3 ? 13 : 9.6, d = L >= 3 ? 7.8 : 6.2;
      every(s, k, 2, dt, () => { const n = [3, 4, 4, 6, 6][L - 1]; for (let i = 0; i < n; i++) helper(s, 'message', p.x, p.z, { y: 1.1, radius: 0.45, state: 'fly', facing: (i / n) * TAU + rand(s), _to: 0 }); });
      const list = of(s, 'message');
      for (const h of list) {
        let e = s.enemies.find((q) => q.uid === h._to && q.hp > 0);
        if (!e && h.t > 0.06) { const busy = (q) => list.filter((o) => o._to === q.uid).length * 3; e = [...foes(s)].sort((a, b) => dist(a, h) + busy(a) - dist(b, h) - busy(b))[0]; h._to = e?.uid ?? 0; }
        if (e) h.facing = turn(h.facing, Math.atan2(e.x - h.x, e.z - h.z), 7 * dt); go(h, v, dt);
        const hit = foes(s).find((q) => dist(q, h) < q.radius + h.radius);
        if (hit) { remove(s, h); if (L >= 5) splash(s, 'messages', 'message', h, 1.5, d * 0.75); else strike(s, 'messages', 'message', hit, d); } else done(s, h, dt, 2.4);
      }
    },
    coffee(s, k, L, dt) {
      const r = L >= 2 ? 1.85 : 1.42, life = L >= 4 ? 4.6 : 3.1;
      every(s, k, 2.6, dt, () => { const p = s.player; crowds(s, [1, 1, 2, 2, 3][L - 1], r).forEach((at) => { const h = helper(s, 'coffeecup', p.x, p.z, { state: 'fly' }); if (h) aimHop(h, at, 0.45); }); });
      for (const h of of(s, 'coffeecup')) if (hop(h, dt, 2.6)) { remove(s, h); splash(s, 'coffee', 'coffeecup', h, r, 7); helper(s, 'coffee', h.x, h.z, { y: 0, radius: r, state: 'spilled', facing: h.facing }); }
      for (const h of of(s, 'coffee')) { for (const e of foes(s)) if (dist(e, h) < r + e.radius * 0.5) { e._stuck = 0.2; if (ready(s, e, 'co', 0.45)) strike(s, 'coffee', 'coffee', e, 4.8, 0); } done(s, h, dt, life); }
    },
    drone(s, k, L, dt) {
      const p = s.player, r = L >= 3 ? 1.75 : 1.35, gap = L >= 2 ? 0.62 : 0.82;
      const at = s.fighting ? crowds(s, 2, 3) : [];
      companions(s, 'drone', L >= 5 ? 2 : 1, { _next: 0.5 }).forEach((h, i) => {
        const a = s.time + i * 3, to = at[i % (at.length || 1)] ?? { x: p.x + Math.sin(a) * 2, z: p.z + Math.cos(a) * 2 }, d = dist(to, h) || 1, m = Math.min(d, 7.5 * dt);
        h.x += ((to.x - h.x) / d) * m; h.z += ((to.z - h.z) / d) * m; h.y = 3 + Math.sin(s.time * 3 + i) * 0.15; h.facing = turn(h.facing, Math.atan2(to.x - h.x, to.z - h.z), 3 * dt); h.radius = 0.6; h.state = 'hover';
        if (at.length && d < 2.2 && (h._next -= dt) <= 0) { h._next = gap; helper(s, 'dronespark', h.x, h.z, { y: 2.8, radius: r, state: 'fall' }); }
      });
      for (const h of of(s, 'dronespark')) falls(s, h, dt, 0.3, 2.8, () => splash(s, 'drone', 'dronespark', h, r, L >= 4 ? 9 : 6.6), 0.25);
    },
    scooter(s, k, L, dt) {
      const p = s.player, w = L >= 2 ? 1.15 : 0.88;
      every(s, k, L >= 3 ? 2.2 : 3, dt, () => { for (let i = 0; i < (L >= 5 ? 2 : 1); i++) { const a = row(s, w, i), h = helper(s, 'scooter', p.x - Math.sin(a) * 9, p.z - Math.cos(a) * 9, { y: 0, radius: w, state: 'ride', facing: a }); if (h) clampArena(s, h, 0.3); } });
      for (const h of of(s, 'scooter')) { go(h, 17, dt); for (const e of foes(s)) if (dist(e, h) < e.radius + w && ready(s, e, `sc${h.uid}`, 3)) { strike(s, 'scooter', 'scooter', e, 12, 5); if (L >= 4) daze(e, 0.8); } if (h.t > 0.1 && !inArena(s, h, 0)) remove(s, h); else done(s, h, dt, 1.6); }
    },

    // ---- the Sleepwalker
    sheep(s, k, L, dt) {
      const p = s.player, r = L >= 2 ? 1.75 : 1.35;
      every(s, k, L >= 3 ? 1.2 : 1.7, dt, () => { const list = shuffle(s, foes(s)); for (let i = 0; i < (L >= 5 ? 2 : 1); i++) { const e = list[i % list.length], a = Math.atan2(e.x - p.x, e.z - p.z), h = helper(s, 'sheep', p.x - Math.sin(a) * 2.2, p.z - Math.cos(a) * 2.2, { radius: r, state: 'jump' }); if (h) aimHop(h, { x: e.x + e.vx * 0.4, z: e.z + e.vz * 0.4 }, 0.62); } });
      for (const h of of(s, 'sheep')) { if (h.state === 'land') { done(s, h, dt, 0.5); continue; } if (hop(h, dt, 3.4)) { clampArena(s, h, 0.3); h.state = 'land'; h.t = 0; h.y = 0; splash(s, 'sheep', 'sheep', h, r, L >= 4 ? 14.5 : 10.8, 0.3); } }
    },
    moonbeam(s, k, L, dt) {
      const r = L >= 2 ? 1.9 : 1.5;
      companions(s, 'moonbeam', L >= 5 ? 2 : 1, { _to: 0, _last: 0, _stay: 0 }).forEach((h, i) => {
        const list = s.fighting ? [...foes(s)].sort((a, b) => dist(a, h) - dist(b, h)) : [], to = list[i ? list.length - 1 : 0] ?? s.player, d = dist(to, h) || 1, m = Math.min(d, (L >= 4 ? 7.4 : 5.2) * dt);
        h.x += ((to.x - h.x) / d) * m; h.z += ((to.z - h.z) / d) * m; h.y = 0; h.radius = r; h.state = s.fighting ? 'shine' : 'rest';
        if (s.fighting) for (const e of foes(s)) if (dist(e, h) < r + e.radius * 0.5 && ready(s, e, `mb${i}`, 0.4)) strike(s, 'moonbeam', 'moonbeam', e, L >= 3 ? 7 : 5.2, 0);
      });
    },
    blanket(s, k, L, dt) {
      const p = s.player, w = L >= 2 ? 2.4 : 1.8, len = L >= 3 ? 9.6 : 7.2;
      every(s, k, L >= 4 ? 2.2 : 3, dt, () => { const a = row(s, w); for (let i = 0; i < (L >= 5 ? 2 : 1); i++) helper(s, 'blanketwave', p.x, p.z, { y: 0, radius: w, len, state: 'roll', facing: a + i * Math.PI, _gone: 0 }); });
      for (const h of of(s, 'blanketwave')) {
        const v = 12 * dt; go(h, 12, dt); h._gone += v; const cx = Math.cos(h.facing) * w, cz = -Math.sin(h.facing) * w;
        for (const e of foes(s)) if (segDist(e.x, e.z, h.x - cx, h.z - cz, h.x + cx, h.z + cz) < e.radius + 0.5 && ready(s, e, `bl${h.uid}`, 3)) { knock(e, e.x - Math.sin(h.facing), e.z - Math.cos(h.facing), 5); strike(s, 'blanket', 'blanketwave', e, 10.5, 0); }
        h.t = h._gone / len; if (h.t >= 1) remove(s, h);
      }
    },
    alarmclock(s, k, L, dt) {
      const p = s.player, r = L >= 2 ? 3 : 2.4;
      every(s, k, L >= 3 ? 2.2 : 3, dt, () => crowds(s, L >= 5 ? 2 : 1, r).forEach((at) => { const h = helper(s, 'alarm', p.x, p.z, { radius: r, state: 'fly', _left: L >= 4 ? 2 : 1 }); if (h) aimHop(h, at, 0.5); }));
      for (const h of of(s, 'alarm')) {
        if (h.state === 'fly') { if (hop(h, dt, 2.8)) { clampArena(s, h, 0.4); h.state = 'ring'; h.t = 0; h._wait = 0.12; } continue; }
        h.t = Math.min(0.99, h.t + dt); if ((h._wait -= dt) > 0) continue;
        if (h._left-- > 0) { h._wait = 0.42; splash(s, 'alarmclock', 'alarm', h, r, 12, 0.5); } else remove(s, h);
      }
    },
    whispers(s, k, L, dt) {
      companions(s, 'whisper', [4, 4, 6, 6, 9][L - 1], { _to: 0, _last: 0 }).forEach((h, i) => {
        h.radius = 0.4; h.y = 1 + Math.sin(s.time * 2.4 + i * 1.7) * 0.3; h.state = 'drift'; const a = s.time * 0.9 + i * 1.6;
        prowl(s, h, dt, L >= 4 ? 10.4 : 7.4, 5 + (i % 3), { x: s.player.x + Math.sin(a) * 2, z: s.player.z + Math.cos(a) * 2 }, 0.1);
        if (s.fighting) for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `wh${i}`, 1.2)) strike(s, 'whispers', 'whisper', e, L >= 2 ? 5.6 : 4.3, 0.4);
      });
    },

    // ---- the Astronaut
    satellite(s, k, L, dt) {
      const p = s.player, n = [1, 1, 1, 2, 3][L - 1], far = L >= 3 ? 7.5 : 5.8; k.a = (k.a + 1.7 * dt) % TAU;
      companions(s, 'satellite', n).forEach((h, i) => {
        const a = k.a + (i / n) * TAU; h.x = p.x + Math.sin(a) * 2.3; h.z = p.z + Math.cos(a) * 2.3; h.y = 1.9; h.radius = 0.5;
        const e = s.fighting ? [...foes(s)].sort((q, w) => dist(q, h) - dist(w, h))[Math.min(i, foes(s).length - 1)] : null, on = e && dist(e, h) < far;
        h.state = on ? 'beam' : 'idle'; h.facing = on ? Math.atan2(e.x - h.x, e.z - h.z) : a; h.len = on ? dist(e, h) : 0; h.tx = on ? e.x : 0; h.tz = on ? e.z : 0;
        if (on && ready(s, e, `st${i}`, 0.3)) strike(s, 'satellite', 'satellite', e, L >= 2 ? 4.4 : 3.4, 0);
      });
    },
    meteors(s, k, L, dt) {
      const r = L >= 2 ? 1.85 : 1.42;
      every(s, k, L >= 4 ? 1.7 : 2.4, dt, () => { const list = shuffle(s, foes(s)); for (let i = 0; i < [2, 2, 3, 3, 5][L - 1]; i++) { const e = list[i % list.length], off = i >= list.length ? 1.4 : 0; helper(s, 'shootingstar', e.x + e.vx * 0.4 + (rand(s) - 0.5) * off, e.z + e.vz * 0.4 + (rand(s) - 0.5) * off, { y: 9, radius: r, state: 'fall', facing: rand(s) * TAU, _wait: i * 0.18 }); } });
      for (const h of of(s, 'shootingstar')) if (h._wait > 0) h._wait -= dt; else falls(s, h, dt, 0.5, 9, () => splash(s, 'meteors', 'shootingstar', h, r, 10.4, 0.2));
    },
    blankflag(s, k, L, dt) {
      const r = L >= 2 ? 3.5 : 2.8, life = L >= 3 ? 5.2 : 3.7;
      every(s, k, 5, dt, () => crowds(s, L >= 5 ? 2 : 1, r).forEach((at) => { const h = helper(s, 'blankflag', at.x, at.z, { y: 0, radius: r, state: 'stand' }); if (h) splash(s, 'blankflag', 'blankflag', h, 1.8, 8, 0.3); }));
      for (const h of of(s, 'blankflag')) { for (const e of foes(s)) if (dist(e, h) < r + e.radius * 0.5) { e._stuck = 0.25; if (ready(s, e, 'bf', 0.5)) strike(s, 'blankflag', 'blankflag', e, L >= 4 ? 6.4 : 4.6, 0); } done(s, h, dt, life); }
    },
    rover(s, k, L, dt) {
      companions(s, 'rover', L >= 5 ? 2 : 1, { _to: 0, _last: 0 }).forEach((h, i) => {
        h.radius = L >= 2 ? 0.95 : 0.76; h.y = 0; h.t = Math.max(0, h.t - dt * 4); h.state = 'drive'; const a = s.time * 0.7 + i * 3;
        prowl(s, h, dt, L >= 3 ? 9.8 : 7.6, 4, { x: s.player.x + Math.sin(a) * 2.2, z: s.player.z + Math.cos(a) * 2.2 }, -0.1);
        if (s.fighting) for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `ro${i}`, 0.6)) { h.t = 1; strike(s, 'rover', 'rover', e, L >= 4 ? 12.2 : 9, 3); }
      });
    },
    longcomet(s, k, L, dt) {
      const p = s.player, w = L >= 2 ? 1.25 : 0.96;
      every(s, k, L >= 4 ? 2.5 : 3.4, dt, () => { for (let i = 0; i < (L >= 5 ? 2 : 1); i++) helper(s, 'comet', p.x, p.z, { radius: w, state: 'swing', _a: row(s, 1.5, i), _side: i % 2 ? -1 : 1, _cx: p.x, _cz: p.z, _ember: 0 }); });
      for (const h of of(s, 'comet')) {
        h.t = Math.min(1, h.t + dt / 1.5);
        const g = h.t * TAU, u = (1 - Math.cos(g)) * 5.2, v = Math.sin(g) * 3.6 * h._side, ux = Math.sin(h._a), uz = Math.cos(h._a), was = { x: h.x, z: h.z };
        h.x = h._cx + ux * u + uz * v; h.z = h._cz + uz * u - ux * v; clampArena(s, h, 0.2); if (dist(h, was) > 0.01) h.facing = Math.atan2(h.x - was.x, h.z - was.z);
        for (const e of foes(s)) if (dist(e, h) < e.radius + w && ready(s, e, `cm${h.uid}`, 0.8)) strike(s, 'longcomet', 'comet', e, 13, 3);
        if (L >= 3 && (h._ember -= dt) <= 0) { h._ember = 0.12; helper(s, 'cometfire', h.x, h.z, { y: 0, radius: 0.75, state: 'burn' }); }
        if (h.t >= 1) remove(s, h);
      }
      for (const h of of(s, 'cometfire')) { for (const e of foes(s)) if (dist(e, h) < h.radius + e.radius * 0.6 && ready(s, e, 'cf', 0.45)) strike(s, 'longcomet', 'cometfire', e, 4, 0); done(s, h, dt, 1.5); }
    },
  };
};
