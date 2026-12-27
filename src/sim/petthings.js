// The five animals' sub-weapons, five each. keepsakes.js hands in the tools they share, as it does for belongings.js.
import { TAU, angleDiff, clamp, dist, emit, rand, segDist, shuffle, turn } from './util.js';
import { knock } from './combat.js';
import { clampArena } from './layout.js';

export default ({ foes, strike, ready, helper, remove, companions, of, every, crowds, splash, daze, inArena }) => {
  const near = (s, at, far = 99, not = null) => foes(s).reduce((b, e) => { const d = dist(e, at); return e !== not && d < far && d < (b ? dist(b, at) : 1e9) ? e : b; }, null);
  const go = (h, v, dt) => { h.x += Math.sin(h.facing) * v * dt; h.z += Math.cos(h.facing) * v * dt; };
  const light = (e) => !e._def.boss && !e._def.heavy && !e._pull;
  // The direction in which the most enemies stand in a row; skip takes the next best.
  const row = (s, wide, skip = 0) => {
    const p = s.player, list = foes(s), at = (e) => Math.atan2(e.x - p.x, e.z - p.z);
    const best = list.map((e) => [list.filter((q) => { const g = angleDiff(at(q), at(e)); return Math.cos(g) > 0 && Math.abs(Math.sin(g)) * dist(q, p) < q.radius + wide; }).length, e]).sort((a, b) => b[0] - a[0]);
    return at(best[skip % best.length][1]) + (skip >= best.length ? 0.7 * skip : 0);
  };
  const done = (s, h, dt, life) => { h.t = Math.min(1, h.t + dt / life); if (h.t >= 1) { remove(s, h); return true; } return false; };
  const hop = (h, dt, high) => { h.t = Math.min(1, h.t + dt / h._in); h.x = h._x + (h._tx - h._x) * h.t; h.z = h._z + (h._tz - h._z) * h.t; h.y = Math.sin(h.t * Math.PI) * high; return h.t >= 1; };
  const aimHop = (h, to, time) => { Object.assign(h, { _x: h.x, _z: h.z, _tx: to.x, _tz: to.z, _in: time, t: 0, facing: Math.atan2(to.x - h.x, to.z - h.z) }); };

  return {
    // ---- the Dog
    // Dug up under a crowd: the ground heaves, then a bone comes out of it.
    bones(s, k, L, dt) {
      const r = L >= 2 ? 2.4 : 1.85;
      every(s, k, L >= 4 ? 2 : 2.8, dt, () => crowds(s, [2, 2, 3, 3, 4][L - 1], r).forEach((at) => helper(s, 'bone', at.x, at.z, { y: 0, radius: r, state: 'dig', facing: rand(s) * TAU, _wait: 0.45 })));
      for (const h of of(s, 'bone')) {
        if (h.state === 'dig') { if ((h._wait -= dt) > 0) continue; h.state = 'out'; splash(s, 'bones', 'bone', h, r, 11, L >= 5 ? 0.7 : 0.3); }
        done(s, h, dt, 0.55);
      }
    },
    // An old lead swings right round, and cracks at the end of it.
    lead(s, k, L, dt) {
      const p = s.player, n = L >= 5 ? 2 : 1, len = L >= 2 ? 5 : 4;
      every(s, k, L >= 3 ? 1.7 : 2.4, dt, () => { const a = row(s, 1); for (let i = 0; i < n; i++) helper(s, 'lead', p.x, p.z, { radius: 0.6, state: 'swing', len, _a: a - 1.2 + i * Math.PI }); });
      for (const h of of(s, 'lead')) {
        const was = h._a + h.t * TAU; h.x = p.x; h.z = p.z;
        const over = done(s, h, dt, 0.62), a = h._a + h.t * TAU; h.facing = a;
        for (const e of foes(s)) { const d = dist(e, p); if (d < len + e.radius && Math.abs(angleDiff(Math.atan2(e.x - p.x, e.z - p.z), (a + was) / 2)) < (a - was) / 2 + (e.radius + 0.4) / Math.max(1, d) && ready(s, e, `l${h.uid}`, 3)) strike(s, 'lead', 'lead', e, (L >= 4 ? 12.5 : 9) * (d > len - 1.3 ? 1.4 : 1), 5); }
        if (over) continue;
      }
    },
    // Thrown, and it bounces on to the next one.
    slippers(s, k, L, dt) {
      const p = s.player, more = L >= 2 ? 3 : 2;
      every(s, k, L >= 4 ? 1.7 : 2.4, dt, () => { const list = shuffle(s, foes(s)); for (let i = 0; i < [1, 1, 2, 2, 3][L - 1]; i++) { const h = helper(s, 'slipper', p.x, p.z, { radius: 0.5, state: 'fly', _left: more }); if (h) { h._to = list[i % list.length]; aimHop(h, h._to, 0.42); } } });
      for (const h of of(s, 'slipper')) {
        if (s.enemies.includes(h._to)) { h._tx = h._to.x; h._tz = h._to.z; }
        if (!hop(h, dt, 2.4)) continue;
        const e = s.enemies.includes(h._to) ? h._to : null;
        if (e) { strike(s, 'slippers', 'slipper', e, L >= 5 ? 14 : 10.5, 3); daze(e, 0.35); }
        const next = foes(s).filter((q) => q !== e && dist(q, h) < 8).sort((a, b) => dist(a, h) - dist(b, h))[0] ?? (e?.hp > 0 ? e : null);
        if (h._left-- > 0 && next) { h._to = next; aimHop(h, next, 0.4); h.t = 0; } else remove(s, h);
      }
    },
    // Stands on the floor and goes round, and its water pushes.
    sprinkler(s, k, L, dt) {
      const life = L >= 4 ? 5.5 : 3.8, far = L >= 2 ? 5 : 4, arms = L >= 3 ? 3 : 2;
      every(s, k, 5, dt, () => crowds(s, L >= 5 ? 2 : 1, 3).forEach((at) => helper(s, 'sprinkler', at.x, at.z, { y: 0, radius: 0.5, state: 'spray', len: far, n: arms })));
      for (const h of of(s, 'sprinkler')) {
        if (done(s, h, dt, life)) continue;
        h.facing += 3.4 * dt; h.len = far * clamp(h.t * 9, 0, 1);
        for (const e of foes(s)) for (let i = 0; i < arms; i++) { const a = h.facing + (i / arms) * TAU, x = h.x + Math.sin(a) * h.len, z = h.z + Math.cos(a) * h.len; if (segDist(e.x, e.z, h.x, h.z, x, z) < e.radius + 0.4 && ready(s, e, `sp${h.uid}`, 0.4)) { knock(e, e.x - Math.cos(a), e.z + Math.sin(a), 3); strike(s, 'sprinkler', 'drop', e, 6.5, 0); } }
      }
    },
    // Over the fence, and flat onto somebody.
    papers(s, k, L, dt) {
      const r = L >= 2 ? 1.9 : 1.45, p = s.player;
      every(s, k, L >= 4 ? 1.8 : 2.6, dt, () => { const list = shuffle(s, foes(s)); for (let i = 0; i < [2, 2, 3, 3, 5][L - 1]; i++) { const e = list[i % list.length], h = helper(s, 'paper', p.x, p.z, { radius: r, state: 'fly', _wait: i * 0.12 }); if (h) aimHop(h, { x: e.x + e.vx * 0.3 + (i >= list.length ? rand(s) * 2 - 1 : 0), z: e.z + e.vz * 0.3 }, 0.55); } });
      for (const h of of(s, 'paper')) {
        if (h._wait > 0) { h._wait -= dt; continue; }
        if (h.state === 'flat') { done(s, h, dt, 0.5); continue; }
        h.t = Math.min(0.999, h.t); if (!hop(h, dt, 4)) continue;
        clampArena(s, h, 0.3); h.state = 'flat'; h.t = 0; h.y = 0; splash(s, 'papers', 'paper', h, r, 10, 0.5);
      }
    },

    // ---- the Cat
    // Rolls through, and what it unwinds stays behind and tangles feet.
    wool(s, k, L, dt) {
      const p = s.player, life = L >= 3 ? 4.5 : 3;
      every(s, k, L >= 4 ? 2.4 : 3.2, dt, () => { for (let i = 0; i < (L >= 5 ? 3 : L >= 2 ? 2 : 1); i++) helper(s, 'wool', p.x, p.z, { y: 0.6, radius: 0.65, state: 'roll', facing: row(s, 0.7, i), _px: p.x, _pz: p.z }); });
      for (const h of of(s, 'wool')) {
        h.t = Math.min(1, h.t + dt / 1.05); h.facing += Math.sin(s.time * 6 + h.uid) * 1.4 * dt; go(h, 12.5, dt);
        for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `w${h.uid}`, 3)) strike(s, 'wool', 'wool', e, 9);
        const over = h.t >= 1 || !inArena(s, h, 0.5), d = Math.hypot(h.x - h._px, h.z - h._pz);
        if (d > 2.4 || over) { helper(s, 'strand', (h.x + h._px) / 2, (h.z + h._pz) / 2, { y: 0, radius: 0.55, state: 'lie', facing: Math.atan2(h.x - h._px, h.z - h._pz), len: d }); h._px = h.x; h._pz = h.z; }
        if (over) remove(s, h);
      }
      const lie = of(s, 'strand'); while (lie.length > 26) remove(s, lie.shift());
      for (const h of lie) { if (done(s, h, dt, life)) continue; const ux = Math.sin(h.facing) * h.len / 2, uz = Math.cos(h.facing) * h.len / 2; for (const e of foes(s)) if (segDist(e.x, e.z, h.x - ux, h.z - uz, h.x + ux, h.z + uz) < e.radius * 0.8 + 0.4) { e._stuck = 0.25; if (ready(s, e, 'strand', 0.5)) strike(s, 'wool', 'strand', e, 3.6, 0); } }
    },
    // Hangs over a crowd and twitches: they cannot help but come to look.
    feather(s, k, L, dt) {
      const r = L >= 2 ? 4.8 : 3.7, life = L >= 4 ? 3.2 : 2.2;
      every(s, k, 4.2, dt, () => crowds(s, L >= 5 ? 2 : 1, r).forEach((at) => helper(s, 'feather', at.x, at.z, { y: 1.6, radius: r, state: 'dangle' })));
      for (const h of of(s, 'feather')) {
        h.y = 1.5 + Math.sin(s.time * 9 + h.uid) * 0.35; h.facing = Math.sin(s.time * 4) * 0.8;
        for (const e of foes(s)) { const d = dist(e, h); if (d < r + e.radius && light(e) && d > 0.8) { const m = Math.min(d - 0.7, 4.2 * dt); e.x += ((h.x - e.x) / d) * m; e.z += ((h.z - e.z) / d) * m; } if (d < 1.6 + e.radius && ready(s, e, 'fe', 0.5)) strike(s, 'feather', 'feather', e, 4.5, 0); }
        if (done(s, h, dt, life)) splash(s, 'feather', 'feather', h, 2.4, L >= 3 ? 19 : 12, 0.6);
      }
    },
    // Out like a disc, and back again. Usually.
    saucers(s, k, L, dt) {
      const p = s.player;
      every(s, k, L >= 4 ? 1.7 : 2.4, dt, () => { for (let i = 0; i < [2, 2, 3, 3, 4][L - 1]; i++) helper(s, 'saucer', p.x, p.z, { radius: L >= 2 ? 0.8 : 0.6, state: 'out', _a: row(s, 0.6, i), _side: i % 2 ? -1 : 1 }); });
      for (const h of of(s, 'saucer')) {
        // Round a long loop, so that it cuts through them on another line coming home.
        h.t = Math.min(1, h.t + dt / 1.15);
        const u = Math.sin(h.t * Math.PI) * 9, v = Math.sin(h.t * TAU) * 2.6 * h._side, ux = Math.sin(h._a), uz = Math.cos(h._a);
        h.x = p.x + ux * u + uz * v; h.z = p.z + uz * u - ux * v; h.facing += 20 * dt; h.state = h.t < 0.5 ? 'out' : 'back';
        for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `sa${h.uid}${h.state}`, 2)) strike(s, 'saucers', 'saucer', e, 8);
        if (h.t < 1) continue;
        remove(s, h); if (L >= 5) splash(s, 'saucers', 'saucer', h, 2.2, 8);
      }
    },
    // A row of bones that still thinks it is a fish.
    fish(s, k, L, dt) {
      const p = s.player;
      companions(s, 'fish', [1, 1, 2, 2, 3][L - 1], { _to: 0, _by: 0 }).forEach((h, i) => {
        const e = s.fighting && (s.enemies.find((q) => q.uid === h._to && q.hp > 0) ?? near(s, h, 16)), a = s.time * 1.3 + i * 2.1;
        h._to = e ? e.uid : 0; h.t = Math.max(0, h.t - dt * 4); h.radius = L >= 2 ? 0.8 : 0.62; h.state = 'swim'; h.y = 0.7 + Math.sin(s.time * 3 + i) * 0.15;
        const to = e || { x: p.x + Math.sin(a) * 2, z: p.z + Math.cos(a) * 2 }, v = L >= 4 ? 13 : 10;
        if (dist(h, p) > 26) { h.x = p.x; h.z = p.z; }
        h.facing = turn(h.facing, Math.atan2(to.x - h.x, to.z - h.z), (h._by > 0 ? 0.4 : 5.5) * dt); h._by = Math.max(0, h._by - dt); go(h, e ? v : Math.min(v, dist(to, h) * 3), dt); clampArena(s, h, 0.3);
        for (const q of foes(s)) if (dist(q, h) < q.radius + h.radius && ready(s, q, `fi${i}`, 0.5)) { h.t = 1; h._by = 0.28; h._to = 0; strike(s, 'fish', 'fish', q, L >= 5 ? 11 : 8, 1); }
      });
    },
    // A warm patch on the floor, sliding slowly the way the sun does.
    sunpatch(s, k, L, dt) {
      const r = L >= 2 ? 2.8 : 2.2;
      companions(s, 'sun', L >= 5 ? 2 : 1).forEach((h, i) => {
        const e = s.fighting && [...foes(s)].sort((a, b) => dist(a, h) - dist(b, h))[i ? 1 : 0], to = e || s.player, d = dist(to, h) || 1, m = Math.min(d, (L >= 3 ? 5.6 : 3.8) * dt * (s.fighting ? 1 : 2));
        h.x += ((to.x - h.x) / d) * m; h.z += ((to.z - h.z) / d) * m; h.y = 0; h.radius = r; h.state = s.fighting ? 'warm' : 'rest';
        if (s.fighting) for (const q of foes(s)) if (dist(q, h) < r + q.radius * 0.5) { if (ready(s, q, `su${i}`, 0.5)) strike(s, 'sunpatch', 'sun', q, 5.4, 0); q._warm = (q._warm || 0) + dt; if (L >= 4 && q._warm > 1.6) { q._warm = 0; daze(q, 0.9); } }
      });
    },

    // ---- the Rabbit
    // Up out of the ground in a row, the way they were planted.
    carrots(s, k, L, dt) {
      const p = s.player, r = L >= 3 ? 1.35 : 1.05;
      every(s, k, L >= 4 ? 1.8 : 2.5, dt, () => { for (let j = 0; j < (L >= 5 ? 2 : 1); j++) { const a = row(s, r, j), n = L >= 2 ? 7 : 5; for (let i = 0; i < n; i++) { const d = 1.7 + i * 1.35, side = (i % 2 ? 1 : -1) * 0.35, at = { x: p.x + Math.sin(a) * d + Math.cos(a) * side, z: p.z + Math.cos(a) * d - Math.sin(a) * side }; if (inArena(s, at, 0.3)) helper(s, 'carrot', at.x, at.z, { y: 0, radius: r, state: 'under', facing: a, _wait: 0.15 + i * 0.07 }); } } });
      for (const h of of(s, 'carrot')) {
        if (h.state === 'under') { if ((h._wait -= dt) > 0) continue; h.state = 'up'; for (const e of foes(s)) if (dist(e, h) < e.radius + r && ready(s, e, 'ca', 0.11)) { strike(s, 'carrots', 'carrot', e, 9.5, 0.5); daze(e, 0.25); } }
        done(s, h, dt, 0.5);
      }
    },
    // Blown, and every seed looks for somebody.
    dandelion(s, k, L, dt) {
      const p = s.player;
      every(s, k, L >= 4 ? 2 : 2.8, dt, () => { const n = [5, 7, 7, 9, 12][L - 1]; for (let i = 0; i < n; i++) helper(s, 'seed', p.x, p.z, { y: 1, radius: 0.4, state: 'drift', facing: (i / n) * TAU + rand(s) * 0.4, _to: 0 }); });
      const seeds = of(s, 'seed');
      for (const h of seeds) {
        let e = s.enemies.find((q) => q.uid === h._to && q.hp > 0);
        if (!e && h.t > 0.12) { e = foes(s).sort((a, b) => dist(a, h) + seeds.filter((o) => o._to === a.uid).length * 2.5 - dist(b, h) - seeds.filter((o) => o._to === b.uid).length * 2.5)[0]; h._to = e?.uid ?? 0; }
        if (e) h.facing = turn(h.facing, Math.atan2(e.x - h.x, e.z - h.z) + Math.sin(s.time * 4 + h.uid) * 0.5, 4 * dt);
        h.y = 1.2 + Math.sin(s.time * 3 + h.uid) * 0.4; go(h, h.t < 0.12 ? 6 : L >= 3 ? 8.5 : 6.5, dt);
        const hit = foes(s).find((q) => dist(q, h) < q.radius + h.radius);
        if (hit) { remove(s, h); strike(s, 'dandelion', 'seed', hit, 5.2, 0.4); if (L >= 5) hit._stuck = Math.max(hit._stuck ?? 0, 1.2); } else done(s, h, dt, 3.6);
      }
    },
    // Mostly it is three leaves. Now and then it is four.
    clover(s, k, L, dt) {
      const r = L >= 3 ? 1.6 : 1.2;
      every(s, k, L >= 4 ? 1.05 : 1.5, dt, () => { const list = shuffle(s, foes(s)); for (let i = 0; i < (L >= 2 ? 2 : 1); i++) { const e = list[i % list.length], lucky = rand(s) < (L >= 5 ? 0.4 : 0.22); helper(s, 'clover', e.x, e.z, { y: 4, radius: lucky ? r * 1.8 : r, state: lucky ? 'four' : 'three', _e: e, _hit: false }); } });
      for (const h of of(s, 'clover')) {
        const lucky = h.state === 'four';
        if (!h._hit) { if (s.enemies.includes(h._e)) { h.x = h._e.x; h.z = h._e.z; } h.t = Math.min(1, h.t + dt / 0.38); h.y = 4 * (1 - h.t ** 2); h.facing += 7 * dt; if (h.t >= 1) { h._hit = true; h.t = 0; h.y = 0; splash(s, 'clover', 'clover', h, h.radius, lucky ? 30 : 8.5, lucky ? 0.9 : 0); } } else done(s, h, dt, 0.4);
      }
    },
    // They were told to stay at home.
    littleones(s, k, L, dt) {
      const p = s.player;
      companions(s, 'kitten', [2, 2, 3, 3, 4][L - 1], { _wait: 0, _in: 0.4, _hopping: false }).forEach((h, i) => {
        h.radius = 0.5; h.state = h._hopping ? 'hop' : 'sit';
        if (dist(h, p) > 24) { h.x = p.x; h.z = p.z; h._hopping = false; }
        if (h._hopping) {
          if (!hop(h, dt, 1.5)) return;
          h._hopping = false; h.y = 0; h.t = 0; h._wait = L >= 2 ? 0.16 : 0.3; clampArena(s, h, 0.4);
          if (!s.fighting) return;
          const r = L >= 4 ? 1.6 : 1.1; let any = false; for (const e of foes(s)) if (dist(e, h) < r + e.radius) { any = true; strike(s, 'littleones', 'kitten', e, 6.4, 1); if (L >= 5) daze(e, 0.35); }
          if (any) emit(s, 'pinBurst', { x: h.x, z: h.z, radius: r });
          return;
        }
        if ((h._wait -= dt) > 0) return;
        const e = s.fighting && foes(s).filter((q) => dist(q, p) < 13).sort((a, b) => dist(a, h) - dist(b, h))[i % 2 ? 1 : 0] || (s.fighting && near(s, h, 14)), a = s.time + i * 2, to = e || { x: p.x + Math.sin(a) * 1.8, z: p.z + Math.cos(a) * 1.8 }, d = dist(to, h);
        if (!e && d < 1.2) { h._wait = 0.3; return; }
        const m = Math.min(1, 3.4 / (d || 1)); aimHop(h, { x: h.x + (to.x - h.x) * m, z: h.z + (to.z - h.z) * m }, 0.34); h._hopping = true;
      });
    },
    // It grows where they are standing.
    bramble(s, k, L, dt) {
      const r = L >= 2 ? 3 : 2.3, life = L >= 4 ? 4.6 : 3.2;
      every(s, k, 3.9, dt, () => crowds(s, [1, 1, 2, 2, 3][L - 1], r).forEach((at) => helper(s, 'bramble', at.x, at.z, { y: 0, radius: r, state: 'grow', facing: rand(s) * TAU })));
      for (const h of of(s, 'bramble')) {
        const w = r * clamp(h.t * 5, 0.3, 1); h.radius = w;
        for (const e of foes(s)) if (dist(e, h) < w + e.radius * 0.5) { e._stuck = 0.25; const moved = Math.hypot(e.vx, e.vz); if (ready(s, e, 'br', 0.45)) strike(s, 'bramble', 'bramble', e, (L >= 5 ? 6.4 : 4.7) * (moved > 1 ? 1.4 : 1), 0); }
        done(s, h, dt, life);
      }
    },

    // ---- the Parrot
    // Spat, with contempt.
    husks(s, k, L, dt) {
      const p = s.player;
      every(s, k, L >= 3 ? 0.62 : 0.85, dt, () => { const e = near(s, p, 12); if (!e) return; const a = Math.atan2(e.x - p.x, e.z - p.z), n = [1, 2, 2, 3, 3][L - 1]; for (let i = 0; i < n; i++) helper(s, 'husk', p.x, p.z, { y: 1, radius: 0.35, state: 'fly', facing: a + (i - (n - 1) / 2) * 0.22, _left: L >= 5 ? 2 : 0 }); });
      for (const h of of(s, 'husk')) {
        go(h, 21, dt); const e = foes(s).find((q) => dist(q, h) < q.radius + h.radius && ready(s, q, `h${h.uid}`, 3));
        if (e) { strike(s, 'husks', 'husk', e, 5.4, 1.5); const o = h._left-- > 0 && near(s, h, 7, e); if (o) { h.facing = Math.atan2(o.x - h.x, o.z - h.z); h.t = 0; } else { remove(s, h); continue; } }
        done(s, h, dt, 0.62);
      }
    },
    // To and fro, through everything.
    perch(s, k, L, dt) {
      const p = s.player, wide = L >= 2 ? 7 : 5.6, n = L >= 5 ? 2 : 1;
      k.a += (L >= 3 ? 3.4 : 2.5) * dt;
      companions(s, 'perch', n).forEach((h, i) => {
        const e = s.fighting && near(s, p, 14); if (e && !i) k.w = turn(k.w ?? 0, Math.atan2(e.x - p.x, e.z - p.z), 1.4 * dt);
        const g = (k.w ?? 0) + i * Math.PI / 2, u = Math.sin(k.a + i * 1.6), ox = h.x, oz = h.z;
        h.x = p.x + Math.sin(g) * u * wide; h.z = p.z + Math.cos(g) * u * wide; h.y = 0.6 + (1 - Math.sqrt(Math.max(0, 1 - u * u * 0.8))) * 2.4; h.facing = g; h.radius = L >= 4 ? 1.25 : 0.95; h.state = 'swing'; h.lean = u; h.t = Math.max(0, h.t - dt * 4);
        if (!s.fighting) return;
        const v = Math.hypot(h.x - ox, h.z - oz) / dt;
        for (const q of foes(s)) if (segDist(q.x, q.z, ox, oz, h.x, h.z) < q.radius + h.radius && ready(s, q, `pe${i}`, 0.55)) { h.t = 1; strike(s, 'perch', 'perch', q, 7 + Math.min(6, v * 0.4), 4); }
      });
    },
    // They gather round, and then they go.
    quills(s, k, L, dt) {
      const p = s.player, most = [4, 5, 5, 7, 9][L - 1];
      k.a = (k.a + 3 * dt) % TAU; if (s.fighting) k.n += dt / (L >= 3 ? 0.28 : 0.4);
      const ring = of(s, 'quill').filter((h) => h.state === 'ring');
      if (k.n >= 1 && ring.length < most) { k.n = 0; const h = helper(s, 'quill', p.x, p.z, { y: 1.2, radius: 0.42, state: 'ring' }); if (h) ring.push(h); }
      ring.forEach((h, i) => { const a = k.a + (i / ring.length) * TAU; h.x = p.x + Math.sin(a) * 1.7; h.z = p.z + Math.cos(a) * 1.7; h.facing = a + Math.PI / 2; });
      if (s.fighting && ring.length >= most && foes(s).length) { const list = foes(s).sort((a, b) => dist(a, p) - dist(b, p)); ring.forEach((h, i) => { const e = list[i % list.length]; h.state = 'go'; h.t = 0; h.facing = Math.atan2(e.x - h.x, e.z - h.z); }); }
      for (const h of of(s, 'quill')) if (h.state === 'go') {
        go(h, 24, dt);
        for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `q${h.uid}`, 3)) strike(s, 'quills', 'quill', e, L >= 5 ? 12 : 9.5, 2);
        done(s, h, dt, 0.6);
      }
    },
    // On the hour. It is always the hour.
    cuckoo(s, k, L, dt) {
      const p = s.player;
      every(s, k, L >= 4 ? 2.4 : 3.3, dt, () => { for (let i = 0; i < [2, 3, 3, 4, 6][L - 1]; i++) helper(s, 'cuckoo', p.x, p.z, { y: 1, radius: L >= 3 ? 0.95 : 0.7, state: 'wait', _wait: i * 0.24, _i: i }); });
      for (const h of of(s, 'cuckoo')) {
        if (h.state === 'wait') { h.x = p.x; h.z = p.z; if ((h._wait -= dt) > 0) continue; if (!foes(s).length) { remove(s, h); continue; } h.state = 'out'; h.facing = row(s, h.radius, h._i); emit(s, 'ring', { x: p.x, z: p.z, radius: 1 }); }
        go(h, 19, dt);
        for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `cu${h.uid}`, 3)) { strike(s, 'cuckoo', 'cuckoo', e, 9, 4); if (L >= 5) daze(e, 0.3); }
        done(s, h, dt, 0.62);
      }
    },
    // It plays the same four bars, and nobody can stand it.
    gramophone(s, k, L, dt) {
      const life = 4.4, r = L >= 2 ? 4.4 : 3.5, gap = L >= 3 ? 0.62 : 0.85;
      every(s, k, 5, dt, () => crowds(s, L >= 5 ? 2 : 1, r).forEach((at) => helper(s, 'gramophone', at.x, at.z, { y: 0, radius: r, state: 'play', _next: 0.2 })));
      for (const h of of(s, 'gramophone')) {
        h.facing += 1.2 * dt;
        if ((h._next -= dt) <= 0) { h._next = gap; emit(s, 'ring', { x: h.x, z: h.z, radius: r }); for (const e of foes(s)) if (dist(e, h) < r + e.radius) { strike(s, 'gramophone', 'note', e, 7, 0); if (L >= 4) e._stuck = Math.max(e._stuck ?? 0, 0.6); } }
        done(s, h, dt, life);
      }
    },

    // ---- the Iguana
    // Off one back, onto the next.
    crickets(s, k, L, dt) {
      const p = s.player;
      companions(s, 'cricket', [2, 3, 3, 4, 5][L - 1], { _wait: 0, _hopping: false, _in: 0.3, _last: 0 }).forEach((h, i) => {
        h.radius = 0.35; h.state = h._hopping ? 'hop' : 'sit';
        if (h._hopping) {
          if (h._to && s.enemies.includes(h._to)) { h._tx = h._to.x; h._tz = h._to.z; }
          if (!hop(h, dt, 2.2)) return;
          h._hopping = false; h.t = 0; h._wait = L >= 3 ? 0.2 : 0.36;
          if (s.fighting && h._to && s.enemies.includes(h._to)) { h._last = h._to.uid; strike(s, 'crickets', 'cricket', h._to, L >= 5 ? 8 : 6, 0.6); }
          return;
        }
        h.y = Math.max(0, h.y - 8 * dt);
        if ((h._wait -= dt) > 0) return;
        const e = s.fighting && foes(s).filter((q) => dist(q, h) < 9).sort((a, b) => dist(a, h) + (a.uid === h._last ? 20 : 0) - dist(b, h) - (b.uid === h._last ? 20 : 0))[0], a = i * 2.2 + s.time * 0.7, to = e || { x: p.x + Math.sin(a) * 1.7, z: p.z + Math.cos(a) * 1.7 };
        if (!e && dist(to, h) < 1.3) { h._wait = 0.4; return; }
        h._to = e || null; aimHop(h, to, 0.32); h._hopping = true;
      });
    },
    // It was the best place in the room.
    heatlamp(s, k, L, dt) {
      const r = L >= 2 ? 1.7 : 1.3;
      companions(s, 'lampspot', L >= 5 ? 2 : 1).forEach((h, i) => {
        const list = s.fighting ? foes(s).sort((a, b) => b.maxHp - a.maxHp || dist(a, h) - dist(b, h)) : [], e = list[i % (list.length || 1)], to = e || s.player, d = dist(to, h) || 1, m = Math.min(d, (L >= 3 ? 9 : 6.5) * dt);
        h.x += ((to.x - h.x) / d) * m; h.z += ((to.z - h.z) / d) * m; h.y = 0; h.radius = r; h.state = s.fighting ? 'on' : 'off';
        if (!s.fighting) return;
        // The longer it stays on one of them, the hotter it gets.
        if (h._on === e?.uid && d < r + 0.6) h._hot = Math.min(1, (h._hot || 0) + dt / 2.2); else { h._hot = 0; h._on = e?.uid; }
        h.t = h._hot; for (const q of foes(s)) if (dist(q, h) < r + q.radius && ready(s, q, `hl${i}`, 0.4)) strike(s, 'heatlamp', 'lampspot', q, (L >= 4 ? 5.4 : 4.1) * (1 + h._hot), 0);
      });
    },
    // It only wants to be left alone.
    cactus(s, k, L, dt) {
      const life = L >= 4 ? 6.5 : 4.6;
      every(s, k, 5, dt, () => crowds(s, L >= 5 ? 3 : L >= 3 ? 2 : 1, 3).forEach((at) => { const h = helper(s, 'cactus', at.x, at.z, { y: 0, radius: 0.7, state: 'grow', _next: 0.3 }); if (h) splash(s, 'cactus', 'spine', h, 1.6, 8); }));
      for (const h of of(s, 'cactus')) {
        if ((h._next -= dt) <= 0 && s.fighting) { h._next = 0.95; h.facing += 0.35; const n = L >= 2 ? 10 : 7; for (let i = 0; i < n; i++) helper(s, 'spine', h.x, h.z, { y: 0.8, radius: 0.3, state: 'fly', facing: h.facing + (i / n) * TAU }); }
        done(s, h, dt, life);
      }
      for (const h of of(s, 'spine')) { go(h, 15, dt); const e = foes(s).find((q) => dist(q, h) < q.radius + h.radius && ready(s, q, 'spn', 0.18)); if (e) { strike(s, 'cactus', 'spine', e, 4.8, 1); remove(s, h); } else done(s, h, dt, 0.38); }
    },
    // Not its own. It has never said whose.
    tongue(s, k, L, dt) {
      const p = s.player, far = L >= 2 ? 11 : 8.5;
      every(s, k, L >= 3 ? 1.35 : 1.9, dt, () => foes(s).filter((e) => dist(e, p) < far).sort((a, b) => light(b) - light(a) || dist(b, p) - dist(a, p)).slice(0, [1, 1, 1, 2, 3][L - 1]).forEach((e) => helper(s, 'tongue', p.x, p.z, { radius: 0.4, state: 'out', _e: e, _hit: false })));
      for (const h of of(s, 'tongue')) {
        const e = h._e, alive = s.enemies.includes(e);
        h.t = Math.min(1, h.t + dt / 0.42); const u = h.t < 0.35 ? h.t / 0.35 : 1 - (h.t - 0.35) / 0.65;
        if (alive) { h._ex = e.x; h._ez = e.z; }
        if (h._ex === undefined) { remove(s, h); continue; }
        h.facing = Math.atan2(h._ex - p.x, h._ez - p.z); if (!h._hit) h._d = Math.hypot(h._ex - p.x, h._ez - p.z); h.len = h._d * u; h.x = p.x; h.z = p.z;
        if (h.t >= 0.35 && !h._hit) { h._hit = true; h.state = 'back'; if (alive) { strike(s, 'tongue', 'tongue', e, L >= 5 ? 15 : 11.5, 0); daze(e, 0.6); } } else if (h._hit && alive && light(e)) { const d = dist(e, p), want = Math.max(2.6, h.len); if (d > want) { e.x = p.x + ((e.x - p.x) / d) * want; e.z = p.z + ((e.z - p.z) / d) * want; clampArena(s, e, e.radius); } }
        if (h.t >= 1) remove(s, h);
      }
    },
    // Three minutes of a desert, let out.
    sandglass(s, k, L, dt) {
      const r = L >= 2 ? 2.7 : 2.1, life = L >= 4 ? 5 : 3.6;
      every(s, k, 4.6, dt, () => crowds(s, L >= 5 ? 3 : L >= 3 ? 2 : 1, r).forEach((at) => helper(s, 'sand', at.x, at.z, { y: 0, radius: r, state: 'whirl', _a: rand(s) * TAU })));
      for (const h of of(s, 'sand')) {
        const e = near(s, h, 9), a = s.layout.arenas[s.arena]; if (e) h._a = turn(h._a, Math.atan2(e.x - h.x, e.z - h.z), 2.2 * dt); h.x += Math.sin(h._a) * 3.4 * dt; h.z += Math.cos(h._a) * 3.4 * dt; h.facing += 9 * dt; if (dist(h, a) > a.radius - 1) { clampArena(s, h, 1); h._a += Math.PI; }
        for (const q of foes(s)) { const d = dist(q, h); if (d > r + q.radius) continue; if (light(q)) { const g = Math.atan2(q.x - h.x, q.z - h.z) + 3.2 * dt, w = Math.max(0.6, d - 0.8 * dt); q.x = h.x + Math.sin(g) * w; q.z = h.z + Math.cos(g) * w; } if (ready(s, q, 'sd', 0.4)) strike(s, 'sandglass', 'sand', q, 4.8, 0); }
        done(s, h, dt, life);
      }
    },
  };
};
