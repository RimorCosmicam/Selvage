// The five night workers' sub-weapons, five each. keepsakes.js hands in the tools they share, as it does for mindthings.js.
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
  // Thrown at a crowd in an arc; lands with a splash.
  const lob = (s, kind, at, time) => { const p = s.player, h = helper(s, kind, p.x, p.z, { state: 'fly' }); if (h) aimHop(h, at, time); return h; };
  // Jumps from one enemy to the next and hits each once.
  const chain = (s, kind, id, dt, v, damage, stun = 0) => { for (const h of of(s, kind)) {
    const e = s.enemies.find((q) => q.uid === h._to && q.hp > 0) ?? foes(s).filter((q) => !h._been.has(q.uid) && dist(q, h) < 9).sort((a, b) => dist(a, h) - dist(b, h))[0];
    if (!e || h._left <= 0) { remove(s, h); continue; } h._to = e.uid; const d = dist(e, h) || 1, m = Math.min(d, v * dt); h.x += ((e.x - h.x) / d) * m; h.z += ((e.z - h.z) / d) * m; h.facing = Math.atan2(e.x - h.x, e.z - h.z); h.y = 0.9 + Math.abs(Math.sin(s.time * 14)) * 0.25; h.t = Math.min(0.98, h.t + dt / 6);
    if (dist(e, h) < e.radius + 0.35) { h._been.add(e.uid); h._to = 0; h._left--; strike(s, id, kind, e, damage, 1.5); if (stun) daze(e, stun); if (foes(s).every((q) => h._been.has(q.uid))) h._been = new Set([e.uid]); }
  } };

  return {
    // ---- the Road Painter
    steamroller(s, k, L, dt) {
      const p = s.player, n = L >= 5 ? 2 : 1;
      companions(s, 'minirolla', n, { _to: 0, _last: 0 }).forEach((h, i) => {
        h.y = 0; h.radius = 0.95; prowl(s, h, dt, L >= 2 ? 5 : 4, 3.4, { x: p.x + Math.sin(p.facing + 2.4 + i * 1.5) * 2.2, z: p.z + Math.cos(p.facing + 2.4 + i * 1.5) * 2.2 }, 0.2); h.state = 'roll'; h.t = (h.t + dt * 0.5) % 1;
        if (s.fighting) for (const e of foes(s)) if (dist(e, h) < e.radius + 0.95 && ready(s, e, `mr${i}`, 0.65)) { strike(s, 'steamroller', 'minirolla', e, L >= 3 ? 15 : 11, 2); if (L >= 4) { daze(e, 0.8); if (!e._def.boss) e.anim = 'flat'; } }
      });
    },
    arrows(s, k, L, dt) {
      const p = s.player, w = L >= 2 ? 1.05 : 0.8;
      every(s, k, L >= 4 ? 1.5 : 2.2, dt, () => { for (let i = 0; i < (L >= 5 ? 3 : 1); i++) helper(s, 'roadarrow', p.x, p.z, { y: 0, radius: w, state: 'fly', facing: row(s, w, i), _on: new Set() }); });
      for (const h of of(s, 'roadarrow')) { go(h, 15, dt); for (const e of foes(s)) if (!h._on.has(e.uid) && dist(e, h) < e.radius + w) { h._on.add(e.uid); strike(s, 'arrows', 'roadarrow', e, L >= 3 ? 14.8 : 11, 4); } done(s, h, dt, 0.85); }
    },
    paintpots(s, k, L, dt) {
      const r = L >= 2 ? 2.2 : 1.7;
      every(s, k, 2.6, dt, () => { const n = L >= 5 ? 3 : L >= 4 ? 2 : 1, at = crowds(s, n, r); for (let i = 0; at.length && i < n; i++) { const c = at[i % at.length], o = i >= at.length ? 2.4 : 0; lob(s, 'paintpot', { x: c.x + (rand(s) - 0.5) * o, z: c.z + (rand(s) - 0.5) * o }, 0.45 + i * 0.08); } });
      for (const h of of(s, 'paintpot')) if (hop(h, dt, 2.6)) { remove(s, h); splash(s, 'paintpots', 'paintpot', h, r, 5, 0.2); helper(s, 'paintpool', h.x, h.z, { y: 0, radius: r, state: 'lie', facing: rand(s) * TAU }); }
      for (const h of of(s, 'paintpool')) { for (const e of foes(s)) if (dist(e, h) < r + e.radius * 0.6 && ready(s, e, 'pp', 0.4)) strike(s, 'paintpots', 'paintpool', e, L >= 3 ? 5.4 : 4, 0); done(s, h, dt, 2.6); }
    },
    stoppole(s, k, L, dt) {
      const p = s.player, r = L >= 2 ? 4.4 : 3.5;
      every(s, k, L >= 4 ? 2.5 : 3.4, dt, () => { helper(s, 'stoppole', p.x, p.z, { y: 0, radius: r, state: 'up' }); splash(s, 'stoppole', 'stoppole', p, r, (L >= 3 ? 13.5 : 10) * (L >= 5 ? 1.5 : 1), L >= 5 ? 1.8 : 0.9); });
      for (const h of of(s, 'stoppole')) { h.x = p.x; h.z = p.z; done(s, h, dt, 0.7); }
    },
    ambers(s, k, L, dt) {
      const p = s.player, long = L >= 2 ? 5.6 : 4.3, n = L >= 5 ? 2 : 1; k.a = (k.a + (L >= 4 ? 3.9 : 2.8) * dt) % TAU;
      companions(s, 'amberlamp', n).forEach((h, i) => {
        const a = k.a + i * Math.PI; h.x = p.x; h.z = p.z; h.y = 0; h.facing = a; h.radius = long; h.state = 'turn'; h.t = 0.5;
        if (s.fighting) for (const e of foes(s)) { const d = dist(e, p), g = Math.abs(angleDiff(Math.atan2(e.x - p.x, e.z - p.z), a)); if (d < long + e.radius && g < 0.2 + e.radius / Math.max(d, 1) && ready(s, e, `am${i}`, 0.42)) strike(s, 'ambers', 'amberlamp', e, L >= 3 ? 6.9 : 5.1, 0.5); }
      });
    },

    // ---- the Baker
    whisk(s, k, L, dt) {
      companions(s, 'whisk', L >= 5 ? 2 : 1, { _to: 0, _last: 0 }).forEach((h, i) => {
        h.radius = L >= 2 ? 1.05 : 0.8; h.y = 0.9; h.t = Math.max(0, h.t - dt * 4); h.state = 'spin'; const a = s.time * 1.2 + i * 3;
        prowl(s, h, dt, L >= 3 ? 9 : 6.6, 5, { x: s.player.x + Math.sin(a) * 2.3, z: s.player.z + Math.cos(a) * 2.3 }, 0);
        if (s.fighting) for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `wk${i}`, 0.3)) { h.t = 1; strike(s, 'whisk', 'whisk', e, L >= 4 ? 6 : 4.4, 0.4); }
      });
    },
    pretzels(s, k, L, dt) {
      const p = s.player, r = L >= 2 ? 0.95 : 0.72;
      every(s, k, L >= 4 ? 1.7 : 2.4, dt, () => { const n = [2, 2, 3, 3, 5][L - 1], a = row(s, r); for (let i = 0; i < n; i++) helper(s, 'pretzel', p.x, p.z, { radius: r, state: 'out', facing: a + (i - (n - 1) / 2) * 0.5, _side: i % 2 ? 1 : -1 }); });
      for (const h of of(s, 'pretzel')) {
        h.t = Math.min(1, h.t + dt / 1.15); const back = h.t > 0.5; if (back && h.state === 'out') { h.state = 'back'; h._n = (h._n ?? 0) + 1; }
        if (back) h.facing = Math.atan2(p.x - h.x, p.z - h.z); else h.facing += h._side * 0.7 * dt; go(h, back ? 17 : 17 * (1 - h.t * 1.7), dt);
        for (const e of foes(s)) if (dist(e, h) < e.radius + r && ready(s, e, `pz${h.uid}${h.state}`, 3)) strike(s, 'pretzels', 'pretzel', e, 7.4, 1.5);
        if (h.t >= 1 || (back && dist(h, p) < 0.8)) remove(s, h);
      }
    },
    oventimer(s, k, L, dt) {
      const r = L >= 2 ? 2.9 : 2.3;
      every(s, k, 3, dt, () => crowds(s, L >= 4 ? 2 : 1, r).forEach((at) => { const h = lob(s, 'oventimer', at, 0.4); if (h) { h.radius = r; h._left = L >= 5 ? 2 : 1; } }));
      for (const h of of(s, 'oventimer')) {
        if (h.state === 'fly') { if (hop(h, dt, 2.4)) { clampArena(s, h, 0.4); h.state = 'tick'; h.t = 0; h.y = 0; h._wait = 0.55; } continue; }
        h.t = Math.min(0.99, h.t + dt); if ((h._wait -= dt) > 0) continue;
        if (h._left-- > 0) { h._wait = 0.4; h.state = 'ring'; emit(s, 'timerRing', { x: h.x, z: h.z, radius: r }); splash(s, 'oventimer', 'oventimer', h, r, L >= 3 ? 24 : 18, 0.4); } else remove(s, h);
      }
    },
    jam(s, k, L, dt) {
      const r = L >= 2 ? 2.35 : 1.85, life = L >= 4 ? 5 : 3.6;
      every(s, k, 3, dt, () => crowds(s, [1, 1, 2, 2, 3][L - 1], r).forEach((at) => lob(s, 'jamjar', at, 0.42)));
      for (const h of of(s, 'jamjar')) if (hop(h, dt, 2.4)) { remove(s, h); splash(s, 'jam', 'jamjar', h, r, 6); helper(s, 'jam', h.x, h.z, { y: 0, radius: r, state: 'spilled', facing: rand(s) * TAU }); }
      for (const h of of(s, 'jam')) { for (const e of foes(s)) if (dist(e, h) < r + e.radius * 0.5) { e._stuck = Math.max(e._stuck || 0, 0.3); if (!e._def.boss && !e._def.heavy) { e.vx *= 0.8; e.vz *= 0.8; } if (ready(s, e, 'jm', 0.45)) strike(s, 'jam', 'jam', e, 4.8, 0); } done(s, h, dt, life); }
    },
    gingerbread(s, k, L, dt) {
      companions(s, 'ginger', [2, 2, 3, 3, 5][L - 1], { _to: 0, _last: 0 }).forEach((h, i) => {
        h.radius = 0.62; h.y = Math.abs(Math.sin(s.time * 9 + i * 1.7)) * 0.18; h.t = Math.max(0, h.t - dt * 4); h.state = 'run'; const a = s.time * 0.8 + i * 1.9;
        prowl(s, h, dt, L >= 4 ? 9.2 : 6.8, 7, { x: s.player.x + Math.sin(a) * 2, z: s.player.z + Math.cos(a) * 2 }, 0.35);
        if (s.fighting) for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `gb${i}`, 0.85)) { h.t = 1; strike(s, 'gingerbread', 'ginger', e, L >= 2 ? 7.4 : 5.7, 2.5); }
      });
    },

    // ---- the Cleaner
    duster(s, k, L, dt) {
      const p = s.player, n = [2, 2, 3, 3, 5][L - 1], r = 2.5 + (L >= 4 ? (Math.sin(s.time * 2) + 1) * 0.95 : 0); k.a = (k.a + 3.3 * dt) % TAU;
      companions(s, 'duster', n).forEach((h, i) => { const a = k.a + (i / n) * TAU; h.x = p.x + Math.sin(a) * r; h.z = p.z + Math.cos(a) * r; h.y = 0.85; h.radius = 0.72; h.facing = a; h.t = Math.max(0, h.t - dt * 4); h.state = 'dust'; if (s.fighting) for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `du${i}`, 0.5)) { h.t = 1; strike(s, 'duster', 'duster', e, L >= 2 ? 7.4 : 5.7, 1); } });
    },
    spraybottle(s, k, L, dt) {
      const p = s.player, far = L >= 2 ? 5.4 : 4.2, wide = 0.55;
      const [h] = companions(s, 'spraybottle', 1); h.x = p.x + Math.sin(s.time * 0.9) * 1.3; h.z = p.z + Math.cos(s.time * 0.9) * 1.3; h.y = 1.5; h.radius = 0.4; h.t = Math.max(0, h.t - dt * 3); h.state = 'hold';
      const to = near(s, h, far + 2); if (to) h.facing = turn(h.facing, Math.atan2(to.x - h.x, to.z - h.z), 9 * dt);
      every(s, k, L >= 3 ? 1.1 : 1.6, dt, () => { h.t = 1; if (to) h.facing = Math.atan2(to.x - h.x, to.z - h.z); for (let i = 0; i < (L >= 5 ? 2 : 1); i++) { const a = h.facing + i * Math.PI; helper(s, 'mist', h.x, h.z, { y: 0, radius: far, state: 'puff', facing: a }); for (const e of foes(s)) if (dist(e, h) < far + e.radius && Math.abs(angleDiff(Math.atan2(e.x - h.x, e.z - h.z), a)) < wide + e.radius / Math.max(1, dist(e, h))) strike(s, 'spraybottle', 'mist', e, L >= 4 ? 13.6 : 10.2, 2); } });
      for (const m of of(s, 'mist')) done(s, m, dt, 0.45);
    },
    robovac(s, k, L, dt) {
      companions(s, 'robovac', L >= 5 ? 2 : 1, { _to: 0, _last: 0 }).forEach((h, i) => {
        h.radius = L >= 2 ? 1.05 : 0.84; h.y = 0; h.t = Math.max(0, h.t - dt * 4); h.state = 'drive'; const a = s.time * 0.6 + i * 3;
        prowl(s, h, dt, L >= 3 ? 9.4 : 7.2, 3.4, { x: s.player.x + Math.sin(a) * 2.6, z: s.player.z + Math.cos(a) * 2.6 }, -0.1);
        if (s.fighting) for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `rv${i}`, 0.6)) { h.t = 1; h.facing += (rand(s) - 0.5) * 2; strike(s, 'robovac', 'robovac', e, L >= 4 ? 12.4 : 9.2, 3); }
      });
    },
    rubberglove(s, k, L, dt) {
      const p = s.player, r = L >= 2 ? 2 : 1.55;
      every(s, k, L >= 4 ? 1.6 : 2.2, dt, () => { const list = [...foes(s)].sort((a, b) => b.hp - a.hp); for (let i = 0; i < Math.min(list.length, L >= 5 ? 2 : 1); i++) { const e = list[i], a = Math.atan2(e.x - p.x, e.z - p.z) + Math.PI / 2; helper(s, 'glove', e.x + Math.sin(a) * 2.6, e.z + Math.cos(a) * 2.6, { y: 1.2, radius: r, state: 'wind', facing: a, _e: e, _g: a }); } });
      for (const h of of(s, 'glove')) {
        const e = s.enemies.includes(h._e) ? h._e : null; if (e) h._at = { x: e.x, z: e.z }; h._at ??= { x: h.x, z: h.z }; h.t = Math.min(1, h.t + dt / 0.5);
        const o = 2.6 * Math.cos(clamp((h.t - 0.35) / 0.4, 0, 1) * Math.PI); h.x = h._at.x + Math.sin(h._g) * o; h.z = h._at.z + Math.cos(h._g) * o; h.facing = h._g; // back, and right across
        if (h.state === 'wind' && h.t > 0.55) { h.state = 'slap'; splash(s, 'rubberglove', 'glove', h._at, r, 16.5, L >= 3 ? 0.8 : 0.15); for (const q of foes(s)) if (dist(q, h._at) < r + q.radius) knock(q, q.x + Math.sin(h._g), q.z + Math.cos(h._g), 7); }
        if (h.t >= 1) remove(s, h);
      }
    },
    wetsign(s, k, L, dt) {
      const r = L >= 2 ? 3.4 : 2.7, life = L >= 4 ? 5.3 : 3.8;
      every(s, k, 5, dt, () => crowds(s, L >= 5 ? 2 : 1, r).forEach((at) => helper(s, 'wetsign', at.x, at.z, { y: 0, radius: r, state: 'stand' })));
      for (const h of of(s, 'wetsign')) { for (const e of foes(s)) if (dist(e, h) < r + e.radius * 0.5 && ready(s, e, `ws${h.uid}`, 1.25)) { const g = rand(s) * TAU; knock(e, e.x - Math.sin(g), e.z - Math.cos(g), 6); daze(e, 0.6); strike(s, 'wetsign', 'wetsign', e, L >= 3 ? 11.5 : 8.2, 0); } done(s, h, dt, life); }
    },

    // ---- the Taxi Driver
    furrydice(s, k, L, dt) {
      const r = L >= 2 ? 1.9 : 1.45;
      every(s, k, 2, dt, () => { const n = [2, 2, 3, 3, 5][L - 1], at = crowds(s, n, r); for (let i = 0; at.length && i < n; i++) { const c = at[i % at.length], o = i >= at.length ? 1.5 : 0.3, h = lob(s, 'dice', { x: c.x + (rand(s) - 0.5) * o * 2, z: c.z + (rand(s) - 0.5) * o * 2 }, 0.42 + i * 0.06); if (h) { h.n = L >= 4 ? 3 + Math.floor(rand(s) * 4) : 1 + Math.floor(rand(s) * 6); h.radius = r; } } });
      for (const h of of(s, 'dice')) { if (h.state === 'down') { done(s, h, dt, 0.6); continue; } if (hop(h, dt, 2.2)) { clampArena(s, h, 0.3); h.state = 'down'; h.t = 0; h.y = 0; splash(s, 'furrydice', 'dice', h, r, 3.4 + h.n * 2, h.n === 6 ? 0.8 : 0); } }
    },
    airtree(s, k, L, dt) {
      const p = s.player, r = L >= 2 ? 3.25 : 2.7, [h] = companions(s, 'airtree', 1); h.x = p.x; h.z = p.z; h.y = 2; h.radius = r; h.facing = Math.sin(s.time * 2.4) * 0.5; h.state = s.fighting ? 'smell' : 'rest';
      if (s.fighting) for (const e of foes(s)) if (dist(e, p) < r + e.radius * 0.6) { if (L >= 4) e._stuck = Math.max(e._stuck || 0, 0.2); if (ready(s, e, 'at', 0.45)) strike(s, 'airtree', 'airtree', e, [4.4, 4.4, 5.9, 5.9, 8.8][L - 1], 0); }
    },
    mixtape(s, k, L, dt) {
      const p = s.player, len = L >= 2 ? 8.4 : 6.4;
      every(s, k, L >= 3 ? 2.2 : 3, dt, () => { for (let i = 0; i < (L >= 5 ? 2 : 1); i++) helper(s, 'tapewave', p.x, p.z, { y: 0, radius: 0.3, len, state: 'roll', _wait: i * 0.35 }); emit(s, 'tapeWave', { x: p.x, z: p.z }); });
      for (const h of of(s, 'tapewave')) { if (h._wait > 0) { h._wait -= dt; continue; } const was = h.radius; h.radius += 11 * dt; h.t = Math.min(1, h.radius / len); for (const e of foes(s)) { const d = dist(e, h); if (d < h.radius + e.radius && d > was - e.radius - 0.4 && ready(s, e, `tw${h.uid}`, 9)) { if (L >= 4) { knock(e, h.x, h.z, 6); daze(e, 0.45); } strike(s, 'mixtape', 'tapewave', e, 10.4, 0); } } if (h.t >= 1) remove(s, h); }
    },
    headlights(s, k, L, dt) {
      const p = s.player, far = L >= 2 ? 6.6 : 5.3, wide = L >= 4 ? 0.42 : 0.29;
      companions(s, 'headlight', L >= 5 ? 2 : 1).forEach((h, i) => {
        h.x = p.x; h.z = p.z; h.y = 0; h.facing = (h.state === 'on' ? turn(h.facing, p.facing + i * Math.PI, 5 * dt) : p.facing + i * Math.PI); h.radius = far; h.arc = wide; h.state = 'on';
        if (s.fighting) for (const e of foes(s)) { const d = dist(e, p), g = Math.abs(angleDiff(Math.atan2(e.x - p.x, e.z - p.z), h.facing)); if (d < far + e.radius && g < wide + (e.radius * 0.8) / Math.max(d, 1) && ready(s, e, 'hl', 0.3)) strike(s, 'headlights', 'headlight', e, L >= 3 ? 8.2 : 6.4, 0); }
      });
    },
    wheeltrims(s, k, L, dt) {
      const p = s.player;
      every(s, k, 2, dt, () => { const list = [...foes(s)].sort((a, b) => dist(a, p) - dist(b, p)); for (let i = 0; i < (L >= 5 ? 3 : L >= 4 ? 2 : 1); i++) helper(s, 'wheeltrim', p.x, p.z, { radius: 0.5, state: 'fly', _left: L >= 2 ? 6 : 4, _been: new Set(), _to: list[i % list.length]?.uid ?? 0 }); });
      chain(s, 'wheeltrim', 'wheeltrims', dt, 18, L >= 3 ? 9.2 : 6.8);
    },

    // ---- the Switchboard Operator
    rotary(s, k, L, dt) {
      const p = s.player, life = L >= 2 ? 0.62 : 0.47;
      every(s, k, L >= 4 ? 1.8 : 2.6, dt, () => { const n = [6, 6, 9, 9, 14][L - 1], g = rand(s) * TAU; emit(s, 'dialled', { x: p.x, z: p.z }); for (let i = 0; i < n; i++) helper(s, 'digit', p.x, p.z, { radius: 0.5, state: 'fly', facing: g + (i / n) * TAU, n: i % 10 }); });
      for (const h of of(s, 'digit')) { go(h, 14, dt); for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `dg${h.uid}`, 3)) strike(s, 'rotary', 'digit', e, 10.5, 2); done(s, h, dt, life); }
    },
    dialtone(s, k, L, dt) {
      const p = s.player, w = L >= 2 ? 1.05 : 0.76, far = 13;
      every(s, k, L >= 4 ? 1.5 : 2.2, dt, () => { const a = row(s, w); for (let i = 0; i < (L >= 5 ? 2 : 1); i++) { const h = helper(s, 'tone', p.x, p.z, { y: 0.9, radius: w, len: far, state: 'line', facing: a + i * Math.PI }); if (!h) continue; const ux = Math.sin(h.facing), uz = Math.cos(h.facing); for (const e of foes(s)) { const x = e.x - h.x, z = e.z - h.z, u = x * ux + z * uz; if (u > -0.5 && u < far && Math.abs(x * uz - z * ux) < w + e.radius) strike(s, 'dialtone', 'tone', e, L >= 3 ? 14.2 : 10.5, 2); } } });
      for (const h of of(s, 'tone')) done(s, h, dt, 0.42);
    },
    telegrams(s, k, L, dt) {
      const p = s.player, v = L >= 3 ? 13 : 9.8, d = L >= 3 ? 7.8 : 6.2;
      every(s, k, 2, dt, () => { const n = [3, 4, 4, 6, 6][L - 1]; for (let i = 0; i < n; i++) helper(s, 'telegram', p.x, p.z, { y: 1.1, radius: 0.45, state: 'fly', facing: (i / n) * TAU + rand(s), _to: 0 }); });
      const list = of(s, 'telegram');
      for (const h of list) {
        let e = s.enemies.find((q) => q.uid === h._to && q.hp > 0);
        if (!e && h.t > 0.06) { const busy = (q) => list.filter((o) => o._to === q.uid).length * 3; e = [...foes(s)].sort((a, b) => dist(a, h) + busy(a) - dist(b, h) - busy(b))[0]; h._to = e?.uid ?? 0; }
        if (e) h.facing = turn(h.facing, Math.atan2(e.x - h.x, e.z - h.z), 7 * dt); go(h, v, dt);
        const hit = foes(s).find((q) => dist(q, h) < q.radius + h.radius);
        if (hit) { remove(s, h); if (L >= 5) splash(s, 'telegrams', 'telegram', h, 1.5, d * 0.75); else strike(s, 'telegrams', 'telegram', hit, d); } else done(s, h, dt, 2.4);
      }
    },
    switchlamps(s, k, L, dt) {
      const p = s.player, n = [4, 4, 6, 6, 9][L - 1], r = L >= 4 ? 3.4 : 2.7; k.a = (k.a - (L >= 4 ? 3.7 : 2.8) * dt) % TAU;
      companions(s, 'switchlamp', n).forEach((h, i) => { const a = k.a + (i / n) * TAU; h.x = p.x + Math.sin(a) * r; h.z = p.z + Math.cos(a) * r; h.y = 0.9 + (i % 2) * 0.35; h.radius = 0.48; h.facing = a; h.t = Math.max(0, h.t - dt * 3); h.state = i % 2 ? 'green' : 'red'; if (s.fighting) for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `sl${i}`, 0.6)) { h.t = 1; strike(s, 'switchlamps', 'switchlamp', e, L >= 2 ? 5.9 : 4.4, 0.5); } });
    },
    answerphone(s, k, L, dt) {
      const r = L >= 3 ? 2.7 : 2.1, was = k._heard ?? s.stats.damage; k._own ??= 0;
      const [h] = companions(s, 'answerphone', 1); const a = s.time * 0.5, p = s.player; h.x += (p.x + Math.sin(a) * 1.8 - h.x) * Math.min(1, dt * 5); h.z += (p.z + Math.cos(a) * 1.8 - h.z) * Math.min(1, dt * 5); h.y = 1.2 + Math.sin(s.time * 2) * 0.1; h.radius = 0.5; h.facing = p.facing; h.t = Math.max(0, h.t - dt * 2);
      every(s, k, L >= 4 ? 3 : 4, dt, () => {
        const said = clamp(s.stats.damage - was - k._own, 0, 1e9); k._heard = s.stats.damage; k._own = 0; h.t = 1;
        const share = L >= 2 ? 0.16 : 0.12, at = crowds(s, L >= 5 ? 2 : 1, r), each = clamp((said * share) / (at.length || 1), 19, 110), before = s.stats.damage;
        for (const q of at) { helper(s, 'playback', q.x, q.z, { y: 0, radius: r, state: 'say' }); splash(s, 'answerphone', 'playback', q, r, each / (1 + 0.02 * each), 0.3); } k._own = s.stats.damage - before;
      });
      if (k._heard === undefined) k._heard = s.stats.damage; h.state = h.t > 0 ? 'say' : 'listen';
      for (const q of of(s, 'playback')) done(s, q, dt, 0.5);
    },
  };
};
