// The five swimmers' sub-weapons, five each. keepsakes.js hands in the tools they share, as it does for shiftthings.js.
import { TAU, angleDiff, clamp, dist, emit, rand, turn } from './util.js';
import { knock } from './combat.js';
import { clampArena } from './layout.js';

export default ({ foes, strike, ready, helper, remove, companions, of, every, crowds, splash, daze }) => {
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
  const prowl = (s, h, dt, v, bend, home, stay) => {
    const p = s.player; if (dist(h, p) > 26) { h.x = p.x; h.z = p.z; }
    let e = s.fighting ? s.enemies.find((q) => q.uid === h._to && q.hp > 0) : null;
    if (!e && s.fighting) { e = near(s, h, 18, s.enemies.find((q) => q.uid === h._last)) ?? near(s, h, 18); h._to = e?.uid ?? 0; }
    const to = e ?? home, d = dist(to, h); if (d > 0.1) h.facing = turn(h.facing, Math.atan2(to.x - h.x, to.z - h.z), bend * dt);
    go(h, e ? v : Math.min(v, d * 3), dt); clampArena(s, h, 0.3);
    if (e && d < e.radius + stay) { h._last = e.uid; h._to = 0; }
  };
  const lob = (s, kind, at, time) => { const p = s.player, h = helper(s, kind, p.x, p.z, { state: 'fly' }); if (h) aimHop(h, at, time); return h; };
  // Companions that go for one enemy after another and hit on contact.
  const pack = (s, kind, id, n, dt, { v, bend = 6, r = 0.62, gap = 0.8, damage, push = 2, y = () => 0, state = 'run', wide = 2.1 }) => companions(s, kind, n, { _to: 0, _last: 0 }).forEach((h, i) => {
    h.radius = r; h.y = y(i); h.t = Math.max(0, h.t - dt * 4); h.state = state; const a = s.time * 0.8 + (i / n) * TAU;
    prowl(s, h, dt, v, bend, { x: s.player.x + Math.sin(a) * wide, z: s.player.z + Math.cos(a) * wide }, 0.25);
    if (s.fighting) for (const e of foes(s)) if (dist(e, h) < e.radius + r && ready(s, e, `${id}${i}`, gap)) { h.t = 1; strike(s, id, kind, e, damage, push); }
  });
  // Things that go round.
  const circle = (s, k, kind, id, n, dt, { r, v, gap = 0.5, size = 0.6, damage, y = 0.85, push = 1 }) => { k.a = (k.a + v * dt) % TAU; companions(s, kind, n).forEach((h, i) => { const a = k.a + (i / n) * TAU; h.x = s.player.x + Math.sin(a) * r; h.z = s.player.z + Math.cos(a) * r; h.y = y; h.radius = size; h.facing = a; h.t = Math.max(0, h.t - dt * 4); h.state = 'turn'; if (s.fighting) for (const e of foes(s)) if (dist(e, h) < e.radius + size && ready(s, e, `${id}${i}`, gap)) { h.t = 1; strike(s, id, kind, e, damage, push); } }); };
  // Dropped from above onto a place.
  const fall = (s, kind, at, r, time, more) => helper(s, kind, at.x, at.z, { y: 9, radius: r, state: 'fall', _in: time, ...more });
  const falling = (s, kind, dt, land, stay = 0.45) => { for (const h of of(s, kind)) { if (h.state === 'down') { done(s, h, dt, stay); continue; } if (h._wait > 0) { h._wait -= dt; continue; } h.t = Math.min(1, h.t + dt / h._in); h.y = 9 * (1 - h.t * h.t); if (h.t >= 1) { h.state = 'down'; h.t = 0; h.y = 0; land(h); } } };
  const biggest = (s, n) => [...foes(s)].sort((a, b) => b.hp - a.hp).slice(0, n);

  return {
    // ---- the Diving Bell
    propeller(s, k, L, dt) { circle(s, k, 'propeller', 'propeller', [2, 2, 3, 3, 5][L - 1], dt, { r: L >= 4 ? 3.2 : 2.6, v: L >= 4 ? 4.4 : 3.3, size: 0.65, damage: L >= 2 ? 9.6 : 7.1, push: 2 }); },
    swordfish(s, k, L, dt) {
      const w = L >= 2 ? 1 : 0.74;
      every(s, k, L >= 4 ? 1.6 : 2.4, dt, () => { for (let i = 0; i < (L >= 5 ? 3 : 1); i++) helper(s, 'swordfish', s.player.x, s.player.z, { y: 0.8, radius: w, state: 'dart', facing: row(s, w, i), _on: new Set() }); });
      for (const h of of(s, 'swordfish')) { go(h, 20, dt); for (const e of foes(s)) if (!h._on.has(e.uid) && dist(e, h) < e.radius + w) { h._on.add(e.uid); strike(s, 'swordfish', 'swordfish', e, L >= 3 ? 19 : 14, 2); } done(s, h, dt, 0.75); }
    },
    treasurechest(s, k, L, dt) {
      every(s, k, L >= 4 ? 2.5 : 3.4, dt, () => crowds(s, L >= 5 ? 2 : 1, 3).forEach((at) => { const p = s.player, h = lob(s, 'treasurechest', { x: p.x + (at.x - p.x) * 0.55, z: p.z + (at.z - p.z) * 0.55 }, 0.4); if (h) h._coins = L >= 2 ? 8 : 5; }));
      for (const h of of(s, 'treasurechest')) {
        if (h.state === 'fly') { if (hop(h, dt, 2)) { h.state = 'open'; h.t = 0; h.y = 0; h._wait = 0.2; } continue; }
        if (h._coins > 0) { h.t = Math.min(0.6, h.t + dt * 3); if ((h._wait -= dt) <= 0) { h._wait = 0.12; const list = foes(s).filter((e) => dist(e, h) < 11).sort((a, b) => dist(a, h) - dist(b, h)), e = list[h._coins % Math.min(5, list.length || 1)]; h._coins--; if (e) { const c = helper(s, 'doubloon', h.x, h.z, { y: 0.6, state: 'fly', radius: 0.5, _e: e }); if (c) aimHop(c, e, 0.32); } } } else done(s, h, dt, 0.9);
      }
      for (const c of of(s, 'doubloon')) { if (s.enemies.includes(c._e)) { c._tx = c._e.x; c._tz = c._e.z; } if (hop(c, dt, 1.8)) { remove(s, c); splash(s, 'treasurechest', 'doubloon', c, 0.9, L >= 3 ? 9.4 : 7, 0); } }
    },
    blowfish(s, k, L, dt) {
      const r = L >= 2 ? 2.7 : 2.1;
      companions(s, 'blowfish', L >= 4 ? 2 : 1, { _to: 0, _last: 0, _rest: 0.6 }).forEach((h, i) => {
        h.radius = r; h.t = Math.max(0, h.t - dt * 1.8); h._rest -= dt; h.y = 0.75 + Math.sin(s.time * 3 + i * 2) * 0.15; h.state = h.t > 0 ? 'puffed' : 'swim'; const a = s.time * 0.7 + i * Math.PI;
        prowl(s, h, dt, h.t > 0.3 ? 1 : 6, 5, { x: s.player.x + Math.sin(a) * 2, z: s.player.z + Math.cos(a) * 2 }, 0.3);
        if (s.fighting && h._rest <= 0 && foes(s).some((e) => dist(e, h) < e.radius + r * 0.55)) { h._rest = L >= 5 ? 0.85 : 1.5; h.t = 1; splash(s, 'blowfish', 'blowfish', h, r, L >= 3 ? 17.5 : 13, 0.25); }
      });
    },
    octopus(s, k, L, dt) {
      const p = s.player, far = L >= 2 ? 5.6 : 4.3, [h] = companions(s, 'octopus', 1), a = p.facing - 2.1; if (!h) return; h.radius = 0.6; h.t = Math.max(0, h.t - dt * 3);
      h.x += (p.x + Math.sin(a) * 1.5 - h.x) * Math.min(1, dt * 7); h.z += (p.z + Math.cos(a) * 1.5 - h.z) * Math.min(1, dt * 7); h.y = 1 + Math.sin(s.time * 2.6) * 0.12; h.state = 'hold';
      const to = near(s, h, far + 2); h.facing = turn(h.facing, to ? Math.atan2(to.x - h.x, to.z - h.z) : p.facing, 7 * dt);
      every(s, k, 1.2, dt, () => { const list = foes(s).filter((e) => dist(e, h) < far + e.radius).sort((b, c) => dist(b, h) - dist(c, h)).slice(0, [2, 2, 3, 3, 6][L - 1]); if (list.length) h.t = 1; for (const e of list) { helper(s, 'tentacle', h.x, h.z, { y: 1, state: 'slap', facing: Math.atan2(e.x - h.x, e.z - h.z), radius: 0.3, long: dist(e, h) }); strike(s, 'octopus', 'tentacle', e, L >= 4 ? 14 : 10.4, 4); if (L >= 4) daze(e, 0.4); } });
      for (const q of of(s, 'tentacle')) { q.x = h.x; q.z = h.z; done(s, q, dt, 0.36); }
    },

    // ---- the Angler
    worms(s, k, L, dt) {
      every(s, k, 2, dt, () => { const n = [3, 4, 4, 6, 6][L - 1], g = rand(s) * TAU; for (let i = 0; i < n; i++) helper(s, 'worm', s.player.x, s.player.z, { y: 0.25, radius: 0.5, state: 'crawl', facing: g + (i / n) * TAU }); });
      for (const h of of(s, 'worm')) { const e = near(s, h, 12); if (e) h.facing = turn(h.facing, Math.atan2(e.x - h.x, e.z - h.z), 5 * dt); go(h, L >= 3 ? 9 : 6.6, dt); if (e && dist(e, h) < e.radius + 0.5) { remove(s, h); if (L >= 5) splash(s, 'worms', 'worm', h, 1.7, 7.4, 0.2); else strike(s, 'worms', 'worm', e, L >= 3 ? 7.4 : 5.9, 1.5); } else done(s, h, dt, 2.2); }
    },
    spinners(s, k, L, dt) { circle(s, k, 'spinner', 'spinners', [4, 4, 6, 6, 9][L - 1], dt, { r: L >= 4 ? 3.1 : 2.5, v: L >= 4 ? 4.6 : 3.2, size: 0.5, damage: L >= 2 ? 5.7 : 4.2 }); },
    landingnet(s, k, L, dt) {
      const r = L >= 2 ? 2.75 : 2.2, hold = L >= 5 ? 2.4 : 1.2;
      every(s, k, L >= 4 ? 2.5 : 3.4, dt, () => crowds(s, 1, r).forEach((at) => fall(s, 'landnet', at, r, 0.36)));
      falling(s, 'landnet', dt, (h) => { splash(s, 'landingnet', 'landnet', h, r, [13, 13, 18, 18, 27][L - 1], hold); }, hold);
    },
    gulls(s, k, L, dt) {
      const p = s.player, n = [1, 1, 1, 2, 3][L - 1];
      companions(s, 'gull', n, { state: 'soar', _to: 0, _u: 0 }).forEach((h, i) => {
        const a = s.time * 1.1 + (i / n) * TAU; h.radius = 0.8;
        if (h.state === 'dive') { const e = s.enemies.find((q) => q.uid === h._to && q.hp > 0); if (e) { h._tx = e.x; h._tz = e.z; } const d = Math.hypot(h._tx - h.x, h._tz - h.z), v = (L >= 3 ? 19 : 14) * dt; h.facing = Math.atan2(h._tx - h.x, h._tz - h.z); h.y = Math.max(0.6, h.y - (h.y - 0.6) * Math.min(1, v / Math.max(d, 0.5)) - dt); go(h, L >= 3 ? 19 : 14, dt); if (d < 0.9 + v) { h.state = 'soar'; h._u = L >= 3 ? 0.55 : 0.8; h.t = 1; if (e) strike(s, 'gulls', 'gull', e, L >= 2 ? 15 : 11.5, 3); } return; }
        const to = { x: p.x + Math.sin(a) * 3.4, z: p.z + Math.cos(a) * 3.4 }, m = 1 - Math.exp(-3.5 * dt); h.facing = turn(h.facing, Math.atan2(to.x - h.x, to.z - h.z), 6 * dt); h.x += (to.x - h.x) * m; h.z += (to.z - h.z) * m; h.y += (3.6 - h.y) * m; h.t = Math.max(0, h.t - dt * 3); h._u -= dt;
        if (s.fighting && h._u <= 0) { const list = foes(s).filter((e) => dist(e, p) < 14), e = list[Math.floor(rand(s) * list.length)]; if (e) { h.state = 'dive'; h._to = e.uid; h._tx = e.x; h._tz = e.z; } }
      });
    },
    looseflies(s, k, L, dt) {
      every(s, k, L >= 4 ? 1.8 : 2.6, dt, () => { const n = [6, 6, 9, 9, 14][L - 1], g = rand(s) * TAU; for (let i = 0; i < n; i++) helper(s, 'fishfly', s.player.x, s.player.z, { radius: 0.45, state: 'fly', facing: g + (i / n) * TAU }); });
      for (const h of of(s, 'fishfly')) { go(h, 14, dt); for (const e of foes(s)) if (dist(e, h) < e.radius + 0.45 && ready(s, e, `ff${h.uid}`, 3)) strike(s, 'looseflies', 'fishfly', e, 10.5, 2); done(s, h, dt, L >= 2 ? 0.62 : 0.47); }
    },

    // ---- the Lifeguard
    starfish(s, k, L, dt) {
      const p = s.player, r = L >= 2 ? 0.95 : 0.72;
      every(s, k, L >= 4 ? 1.7 : 2.4, dt, () => { const n = [2, 2, 3, 3, 5][L - 1], a = row(s, r); for (let i = 0; i < n; i++) helper(s, 'starfish', p.x, p.z, { radius: r, state: 'out', facing: a + (i - (n - 1) / 2) * 0.55, _side: i % 2 ? 1 : -1 }); });
      for (const h of of(s, 'starfish')) { h.t = Math.min(1, h.t + dt / 1.15); const back = h.t > 0.5; if (back) { h.state = 'back'; h.facing = Math.atan2(p.x - h.x, p.z - h.z); } else h.facing += h._side * 0.7 * dt; go(h, back ? 17 : 17 * (1 - h.t * 1.7), dt); for (const e of foes(s)) if (dist(e, h) < e.radius + r && ready(s, e, `sf${h.uid}${h.state}`, 3)) strike(s, 'starfish', 'starfish', e, 7.4, 1.5); if (h.t >= 1 || (back && dist(h, p) < 0.8)) remove(s, h); }
    },
    surfboard(s, k, L, dt) {
      const w = L >= 2 ? 1.05 : 0.8;
      every(s, k, L >= 4 ? 1.5 : 2.2, dt, () => { for (let i = 0; i < (L >= 5 ? 3 : 1); i++) helper(s, 'surfboard', s.player.x, s.player.z, { y: 0.2, radius: w, state: 'ride', facing: row(s, w, i), _on: new Set() }); });
      for (const h of of(s, 'surfboard')) { go(h, 15, dt); for (const e of foes(s)) if (!h._on.has(e.uid) && dist(e, h) < e.radius + w) { h._on.add(e.uid); strike(s, 'surfboard', 'surfboard', e, L >= 3 ? 14.8 : 11, 4); } done(s, h, dt, 0.85); }
    },
    redflags(s, k, L, dt) {
      const r = L >= 2 ? 3.4 : 2.7, life = L >= 4 ? 5.3 : 3.8;
      every(s, k, 5, dt, () => crowds(s, L >= 5 ? 2 : 1, r).forEach((at) => helper(s, 'redflag', at.x, at.z, { y: 0, radius: r, state: 'stand' })));
      for (const h of of(s, 'redflag')) { for (const e of foes(s)) if (dist(e, h) < r + e.radius * 0.5 && ready(s, e, `rf${h.uid}`, 0.45)) strike(s, 'redflags', 'redflag', e, L >= 3 ? 6 : 4.3, 0); done(s, h, dt, life); }
    },
    megaphone(s, k, L, dt) {
      const p = s.player, far = L >= 2 ? 5.4 : 4.2, wide = 0.55, [h] = companions(s, 'megaphone', 1); h.x = p.x + Math.sin(s.time * 0.9) * 1.3; h.z = p.z + Math.cos(s.time * 0.9) * 1.3; h.y = 1.5; h.radius = 0.4; h.t = Math.max(0, h.t - dt * 3); h.state = 'hold';
      const to = near(s, h, far + 2); if (to) h.facing = turn(h.facing, Math.atan2(to.x - h.x, to.z - h.z), 9 * dt);
      every(s, k, L >= 3 ? 1.1 : 1.6, dt, () => { h.t = 1; if (to) h.facing = Math.atan2(to.x - h.x, to.z - h.z); for (let i = 0; i < (L >= 5 ? 2 : 1); i++) { const a = h.facing + i * Math.PI; helper(s, 'shoutwave', h.x, h.z, { y: 0, radius: far, state: 'puff', facing: a }); for (const e of foes(s)) if (dist(e, h) < far + e.radius && Math.abs(angleDiff(Math.atan2(e.x - h.x, e.z - h.z), a)) < wide + e.radius / Math.max(1, dist(e, h))) strike(s, 'megaphone', 'shoutwave', e, L >= 4 ? 13.6 : 10.2, 4); } });
      for (const m of of(s, 'shoutwave')) done(s, m, dt, 0.45);
    },
    icelollies(s, k, L, dt) {
      const r = L >= 2 ? 2.35 : 1.85, life = L >= 4 ? 5 : 3.6;
      every(s, k, 3, dt, () => crowds(s, [1, 1, 2, 2, 3][L - 1], r).forEach((at) => lob(s, 'lolly', at, 0.42)));
      for (const h of of(s, 'lolly')) if (hop(h, dt, 2.4)) { remove(s, h); splash(s, 'icelollies', 'lolly', h, r, 6); helper(s, 'melt', h.x, h.z, { y: 0, radius: r, state: 'lie', facing: rand(s) * TAU }); }
      for (const h of of(s, 'melt')) { for (const e of foes(s)) if (dist(e, h) < r + e.radius * 0.5) { e._stuck = Math.max(e._stuck || 0, 0.3); if (ready(s, e, 'il', 0.45)) strike(s, 'icelollies', 'melt', e, 4.8, 0); } done(s, h, dt, life); }
    },

    // ---- the Hermit Crab
    urchins(s, k, L, dt) { circle(s, k, 'urchinball', 'urchins', [2, 2, 3, 3, 5][L - 1], dt, { r: 2.5 + (L >= 4 ? (Math.sin(s.time * 2) + 1) * 0.95 : 0), v: 3.2, size: 0.72, damage: L >= 2 ? 7.4 : 5.7, y: 0.6 }); },
    shrimps(s, k, L, dt) { pack(s, 'shrimp', 'shrimps', [2, 2, 3, 3, 5][L - 1], dt, { v: L >= 4 ? 9.4 : 7, bend: 8, damage: L >= 2 ? 7.4 : 5.7, gap: 0.8, push: 1, y: (i) => 0.1 + Math.abs(Math.sin(s.time * 11 + i)) * 0.15 }); },
    pearls(s, k, L, dt) {
      const p = s.player;
      every(s, k, 2, dt, () => { const list = [...foes(s)].sort((a, b) => dist(a, p) - dist(b, p)); for (let i = 0; i < (L >= 5 ? 3 : L >= 4 ? 2 : 1); i++) helper(s, 'pearl', p.x, p.z, { radius: 0.45, state: 'fly', _left: L >= 2 ? 6 : 4, _been: new Set(), _to: list[i % list.length]?.uid ?? 0 }); });
      for (const h of of(s, 'pearl')) {
        const e = s.enemies.find((q) => q.uid === h._to && q.hp > 0) ?? foes(s).filter((q) => !h._been.has(q.uid) && dist(q, h) < 9).sort((a, b) => dist(a, h) - dist(b, h))[0]; if (!e || h._left <= 0) { remove(s, h); continue; }
        h._to = e.uid; const d = dist(e, h) || 1, m = Math.min(d, 18 * dt); h.x += ((e.x - h.x) / d) * m; h.z += ((e.z - h.z) / d) * m; h.facing = Math.atan2(e.x - h.x, e.z - h.z); h.y = 0.6 + Math.abs(Math.sin(s.time * 12)) * 0.6; h.t = Math.min(0.98, h.t + dt / 6);
        if (dist(e, h) < e.radius + 0.35) { h._been.add(e.uid); h._to = 0; h._left--; strike(s, 'pearls', 'pearl', e, L >= 3 ? 9.2 : 6.8, 1.5); if (foes(s).every((q) => h._been.has(q.uid))) h._been = new Set([e.uid]); }
      }
    },
    bucketspade(s, k, L, dt) {
      const r = L >= 2 ? 2.1 : 1.6;
      every(s, k, L >= 4 ? 1.6 : 2.2, dt, () => { for (const e of biggest(s, L >= 5 ? 2 : 1)) fall(s, 'sandbucket', e, r, 0.4, { _e: e }); });
      for (const h of of(s, 'sandbucket')) if (h.state === 'fall' && h.t < 0.7 && s.enemies.includes(h._e)) { h.x = h._e.x; h.z = h._e.z; }
      falling(s, 'sandbucket', dt, (h) => splash(s, 'bucketspade', 'sandbucket', h, r, 16, L >= 3 ? 0.9 : 0.15));
    },
    razorclams(s, k, L, dt) {
      const r = L >= 2 ? 2.2 : 1.7;
      every(s, k, 2.4, dt, () => crowds(s, L >= 5 ? 3 : L >= 4 ? 2 : 1, r).forEach((at) => helper(s, 'razorclam', at.x, at.z, { y: 0, radius: r, state: 'under', facing: rand(s) * TAU })));
      for (const h of of(s, 'razorclam')) { h.t = Math.min(1, h.t + dt / 0.9); if (h.state === 'under' && h.t > 0.3) { h.state = 'up'; splash(s, 'razorclams', 'razorclam', h, r, L >= 3 ? 17.5 : 13, 0.25); if (L >= 5) for (const e of foes(s)) if (!e._def.boss && dist(e, h) < r + e.radius) { e._vy = 7; daze(e, 0.8); } } if (h.t >= 1) remove(s, h); }
    },

    // ---- the Bottled Message
    paperfleet(s, k, L, dt) { pack(s, 'paperboat', 'paperfleet', [2, 2, 3, 3, 5][L - 1], dt, { v: L >= 4 ? 9.2 : 6.8, bend: 4, r: 0.7, damage: L >= 2 ? 7.6 : 5.9, push: 3.5, gap: 0.85, state: 'sail', y: (i) => 0.1 + Math.sin(s.time * 3 + i) * 0.06 }); },
    corks(s, k, L, dt) {
      const p = s.player, r = L >= 2 ? 1.9 : 1.45;
      every(s, k, L >= 3 ? 1.3 : 1.8, dt, () => { const list = foes(s).sort((a, b) => dist(a, p) - dist(b, p)); for (let i = 0; i < (L >= 5 ? 3 : L >= 4 ? 2 : 1); i++) { const e = list[i % list.length]; helper(s, 'corkshot', p.x, p.z, { radius: 0.4, state: 'fly', facing: Math.atan2(e.x - p.x, e.z - p.z) + (i >= list.length ? 0.3 * i : 0) }); } emit(s, 'corkPop', { x: p.x, z: p.z }); });
      for (const h of of(s, 'corkshot')) { go(h, 22, dt); if (foes(s).some((e) => dist(e, h) < e.radius + 0.4)) { remove(s, h); splash(s, 'corks', 'corkshot', h, r, 9.6, 0.15); } else done(s, h, dt, 0.7); }
    },
    squidink(s, k, L, dt) {
      const p = s.player, r = L >= 2 ? 3.25 : 2.7, [h] = companions(s, 'inkcloud', 1); h.x = p.x; h.z = p.z; h.y = 0; h.radius = r; h.facing = s.time * 0.5; h.state = s.fighting ? 'sting' : 'rest';
      if (s.fighting) for (const e of foes(s)) if (dist(e, p) < r + e.radius * 0.6) { if (L >= 4) e._stuck = Math.max(e._stuck || 0, 0.2); if (ready(s, e, 'si', 0.45)) strike(s, 'squidink', 'inkcloud', e, [4.4, 4.4, 5.9, 5.9, 8.8][L - 1], 0); }
    },
    foghorn(s, k, L, dt) {
      const p = s.player, len = L >= 2 ? 8.4 : 6.4;
      every(s, k, L >= 3 ? 2.2 : 3, dt, () => { for (let i = 0; i < (L >= 5 ? 2 : 1); i++) helper(s, 'fogwave', p.x, p.z, { y: 0, radius: 0.3, len, state: 'roll', _wait: i * 0.35 }); emit(s, 'fogHorn', { x: p.x, z: p.z }); });
      for (const h of of(s, 'fogwave')) { if (h._wait > 0) { h._wait -= dt; continue; } const was = h.radius; h.radius += 11 * dt; h.t = Math.min(1, h.radius / len); for (const e of foes(s)) { const d = dist(e, h); if (d < h.radius + e.radius && d > was - e.radius - 0.4 && ready(s, e, `fw${h.uid}`, 9)) { if (L >= 4) { knock(e, h.x, h.z, 6); daze(e, 0.45); } strike(s, 'foghorn', 'fogwave', e, 10.4, 0); } } if (h.t >= 1) remove(s, h); }
    },
    inkdrops(s, k, L, dt) {
      const r = L >= 2 ? 2.35 : 1.8;
      every(s, k, 2.6, dt, () => crowds(s, L >= 5 ? 3 : L >= 4 ? 2 : 1, r).forEach((at, i) => fall(s, 'postmark', at, r, 0.36, { _wait: i * 0.12, facing: rand(s) * 0.8 - 0.4 })));
      falling(s, 'postmark', dt, (h) => splash(s, 'inkdrops', 'postmark', h, r, L >= 3 ? 19 : 14, 0.3), 1.1);
    },
  };
};
