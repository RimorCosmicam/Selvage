// The sub-weapons that were made for one doll each. keepsakes.js hands in the tools they share.
import { TAU, angleDiff, dist, emit, rand, turn } from './util.js';
import { knock } from './combat.js';
import { clampArena } from './layout.js';
import { stitch } from './doll.js';
import { crosses, ray, split } from './kits/beam.js';

export default ({ foes, strike, ready, helper, remove, companions, of, every, crowds, splash, daze, inArena }) => {
  const nearest = (s, at, far = 99) => foes(s).reduce((b, e) => { const d = dist(e, at); return d < far && d < (b ? dist(b, at) : 1e9) ? e : b; }, null);
  // Which way the most enemies stand in a row.
  const row = (s, wide, skip = 0) => {
    const p = s.player, list = foes(s), score = (e) => { const a = Math.atan2(e.x - p.x, e.z - p.z); return list.filter((q) => Math.cos(angleDiff(Math.atan2(q.x - p.x, q.z - p.z), a)) > 0 && Math.abs(Math.sin(angleDiff(Math.atan2(q.x - p.x, q.z - p.z), a))) * dist(q, p) < q.radius + wide).length; };
    const e = list.map((q) => [score(q), q]).sort((a, b) => b[0] - a[0])[skip % list.length][1];
    return Math.atan2(e.x - p.x, e.z - p.z) + (skip >= list.length ? 0.6 * skip : 0);
  };
  const go = (h, v, dt) => { h.x += Math.sin(h.facing) * v * dt; h.z += Math.cos(h.facing) * v * dt; };
  const light = (e) => !e._def.boss && !e._def.heavy && !e._pull;

  return {
    // ---- the Cloth Doll
    machine(s, k, L, dt) {
      const p = s.player, wide = L >= 2 ? 1.7 : 1.3;
      every(s, k, L >= 4 ? 3 : 4, dt, () => { for (let i = 0; i < (L >= 3 ? 2 : 1); i++) helper(s, 'machine', p.x, p.z, { y: 0, radius: 0.7, state: 'sew', facing: row(s, wide, i), _x: p.x, _z: p.z }); });
      for (const h of of(s, 'machine')) {
        h.t = Math.min(1, h.t + dt / 0.9); go(h, 13, dt);
        for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `m${h.uid}`, 5)) { strike(s, 'machine', 'machine', e, 5, 0); if (L >= 5 && e.hp > 0 && !e._def.boss && s.kitId === 'sew') stitch(s, e); }
        if (h.t < 1 && inArena(s, h, 0.6)) continue;
        clampArena(s, h, 0.3); remove(s, h);
        helper(s, 'seam', (h.x + h._x) / 2, (h.z + h._z) / 2, { y: 0, radius: wide, state: 'open', facing: h.facing, len: Math.hypot(h.x - h._x, h.z - h._z) });
      }
      // The seam draws shut a moment later, with everything beside it.
      for (const h of of(s, 'seam')) {
        h.t = Math.min(1, h.t + dt / 0.7);
        const ux = Math.sin(h.facing), uz = Math.cos(h.facing), near = foes(s).filter((e) => Math.abs((e.x - h.x) * ux + (e.z - h.z) * uz) < h.len / 2 + e.radius && Math.abs((e.x - h.x) * uz - (e.z - h.z) * ux) < wide + e.radius);
        for (const e of near) if (light(e)) { const off = (e.x - h.x) * uz - (e.z - h.z) * ux, m = off * Math.min(1, dt * 4); e.x -= uz * m; e.z += ux * m; }
        if (h.t < 1) continue;
        remove(s, h); emit(s, 'pinBurst', { x: h.x, z: h.z, radius: wide });
        for (const e of near) { strike(s, 'machine', 'seam', e, 11, 0); daze(e, 0.4); }
      }
    },

    // ---- the Paper Crane
    fan(s, k, L, dt) {
      const p = s.player, a = Math.atan2(p.aimX, p.aimZ);
      every(s, k, L >= 4 ? 1.7 : 2.4, dt, () => { for (const o of L >= 5 ? [0, Math.PI] : [0]) helper(s, 'gale', p.x, p.z, { y: 0.4, radius: 1.2, state: 'blow', facing: a + o }); });
      for (const h of of(s, 'gale')) {
        h.t = Math.min(1, h.t + dt / 0.55); go(h, 14, dt); h.radius = (1.2 + h.t * 1.6) * (L >= 2 ? 1.25 : 1);
        for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `g${h.uid}`, 3)) { knock(e, h.x - Math.sin(h.facing) * 3, h.z - Math.cos(h.facing) * 3, 9); strike(s, 'fan', 'gale', e, L >= 5 ? 14 : 10, 0); }
        if (L >= 3) for (const q of [...s.shots]) if (q.hostile && !q._show && q.y < 2 && dist(q, h) < h.radius) s.shots.splice(s.shots.indexOf(q), 1);
        if (h.t >= 1) remove(s, h);
      }
    },

    // ---- the Tin Soldier
    flag(s, k, L, dt) {
      const r = L >= 2 ? 4.2 : 3.4, life = L >= 4 ? 5.5 : 4;
      every(s, k, 5, dt, () => crowds(s, L >= 5 ? 2 : 1, r).forEach((at) => { const h = helper(s, 'flag', at.x, at.z, { y: 0, radius: r, state: 'fly' }); if (h) splash(s, 'flag', 'flag', h, 2, 8); }));
      for (const h of of(s, 'flag')) {
        h.t = Math.min(1, h.t + dt / life);
        if (h.t >= 1) { remove(s, h); continue; }
        for (const e of foes(s)) if (dist(e, h) < r + e.radius) { e.marked = Math.max(e.marked || 0, 0.3); e._mark = Math.max(e._mark || 0, L >= 3 ? 0.45 : 0.3); if (ready(s, e, 'flag', 0.7)) strike(s, 'flag', 'flag', e, 4, 0); }
      }
    },
    dominoes(s, k, L, dt) {
      const p = s.player, n = L >= 2 ? 9 : 7;
      every(s, k, L >= 4 ? 2.4 : 3.2, dt, () => { for (let j = 0; j < (L >= 5 ? 3 : L >= 3 ? 2 : 1); j++) { const a = row(s, 1, j); for (let i = 0; i < n; i++) { const at = { x: p.x + Math.sin(a) * (1.4 + i * 1.1), z: p.z + Math.cos(a) * (1.4 + i * 1.1) }; if (inArena(s, at, 0.4)) helper(s, 'domino', at.x, at.z, { y: 0, radius: 1.15, state: 'stand', facing: a, _wait: 0.35 + i * 0.07 }); } } });
      for (const h of of(s, 'domino')) {
        if (h._wait > 0) { h._wait -= dt; continue; }
        if (h.state === 'stand') { h.state = 'fall'; for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, 'dom', 0.12)) strike(s, 'dominoes', 'domino', e, 10, 0.6); }
        if ((h.t = Math.min(1, h.t + dt / 0.35)) >= 1) remove(s, h);
      }
    },
    top(s, k, L, dt) {
      companions(s, 'top', [1, 1, 2, 2, 3][L - 1], { _vx: 6, _vz: 6 }).forEach((h, i) => {
        const v = L >= 4 ? 14 : 10.5, p = s.player;
        h.y = 0; h.radius = L >= 2 ? 0.85 : 0.65; h.t = Math.max(0, h.t - dt * 4); h.facing += 14 * dt; h.state = 'spin';
        if (!s.fighting) { const a = s.time * 1.5 + i * 2.1; h.x += (p.x + Math.sin(a) * 1.8 - h.x) * Math.min(1, dt * 4); h.z += (p.z + Math.cos(a) * 1.8 - h.z) * Math.min(1, dt * 4); return; }
        const a = s.layout.arenas[s.arena], toward = (o) => { const l = dist(o, h) || 1; h._vx = ((o.x - h.x) / l) * v; h._vz = ((o.z - h.z) / l) * v; };
        h.x += h._vx * dt; h.z += h._vz * dt;
        if (dist(h, a) > a.radius - 0.7) { clampArena(s, h, 0.7); toward(nearest(s, h) ?? a); }
        for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `t${h.uid}`, 0.45)) {
          h.t = 1; strike(s, 'top', 'top', e, L >= 5 ? 9.5 : 7, 3);
          // Off this one, toward another.
          const o = foes(s).filter((q) => q !== e).sort((x, y) => dist(x, h) - dist(y, h))[0];
          if (o) toward(o); else { const g = rand(s) * TAU; h._vx = Math.sin(g) * v; h._vz = Math.cos(g) * v; }
          break;
        }
      });
    },

    // ---- the Night Light
    mirror(s, k, L, dt) {
      const p = s.player, n = L >= 5 ? 2 : 1, far = L >= 2 ? 9 : 7;
      k.a = (k.a + (L >= 3 ? 2.4 : 1.7) * dt) % TAU;
      companions(s, 'mirror', n).forEach((h, i) => {
        const a = k.a + i * Math.PI, ux = Math.sin(a), uz = Math.cos(a);
        h.x = p.x + ux * 1.3; h.z = p.z + uz * 1.3; h.y = 1.1; h.facing = a; h.radius = L >= 4 ? 0.85 : 0.55; h.len = s.fighting ? far : 0; h.state = 'shine'; h.t = Math.max(0, h.t - dt * 4);
        h.splits = s.fighting ? split(s, ray(h.x, h.z, a, far, h.radius, h.radius, 1)) : [];
        if (!s.fighting) return;
        for (const e of foes(s)) { const u = (e.x - h.x) * ux + (e.z - h.z) * uz; if (u > -0.5 && u < far + e.radius && Math.abs((e.x - h.x) * uz - (e.z - h.z) * ux) < h.radius + e.radius && ready(s, e, `mi${i}`, 0.5)) { h.t = 1; strike(s, 'mirror', 'mirror', e, 9, 0.5); } }
        // Through a prism it goes on as two more beams, just as the lamp's own does.
        h.splits.forEach((q, j) => { for (const e of foes(s)) if (crosses(q, e, e.radius * 0.8) && ready(s, e, `mi${i}.${j}`, 0.5)) { h.t = 1; strike(s, 'mirror', 'mirror', e, 9 * q.share, 0.5); } });
      });
    },
    matches(s, k, L, dt) {
      const p = s.player, set = (e) => { if (s.helpers.some((h) => h.kind === 'ember' && h._e === e.uid)) return; helper(s, 'ember', e.x, e.z, { y: 0.6, radius: e.radius, state: 'burn', _e: e.uid, _ev: e, _next: 0.2, _spread: L >= 2 ? 1 : 0 }); };
      every(s, k, L >= 3 ? 1.6 : 2.2, dt, () => { const lit = (e) => s.helpers.some((h) => h._e === e.uid); foes(s).sort((a, b) => lit(a) - lit(b) || dist(a, p) - dist(b, p)).slice(0, [1, 1, 2, 2, 3][L - 1]).forEach((e) => helper(s, 'match', p.x, p.z, { radius: 0.3, state: 'fly', _e: 0, _to: e, _x: p.x, _z: p.z })); });
      for (const h of of(s, 'match')) { h.t = Math.min(1, h.t + dt / 0.35); h.x = h._x + (h._to.x - h._x) * h.t; h.z = h._z + (h._to.z - h._z) * h.t; h.y = 0.9 + Math.sin(h.t * Math.PI) * 1.6; h.facing += 12 * dt; if (h.t >= 1) { remove(s, h); if (s.enemies.includes(h._to)) set(h._to); } }
      for (const h of of(s, 'ember')) {
        const e = h._ev; h.t = Math.min(1, h.t + dt / (L >= 4 ? 4.5 : 3)); h._next -= dt;
        if (!s.enemies.includes(e)) { remove(s, h); if (L >= 5) splash(s, 'matches', 'ember', h, 2, 9); continue; }
        h.x = e.x; h.z = e.z; h.y = (e.y || 0) + 0.8;
        if (h._next <= 0) {
          h._next = 0.5; strike(s, 'matches', 'ember', e, 4.6, 0);
          if (h._spread && h.t > 0.3) { const o = foes(s).find((q) => q !== e && dist(q, e) < 2.4 + q.radius && !s.helpers.some((x) => x._e === q.uid)); if (o) { h._spread = 0; set(o); } }
        }
        if (h.t >= 1) remove(s, h);
      }
    },

    // ---- the Snow Globe
    icicles(s, k, L, dt) {
      const p = s.player, r = L >= 3 ? 1.7 : 1.3;
      every(s, k, L >= 4 ? 1.9 : 2.7, dt, () => { for (let j = 0; j < (L >= 5 ? 2 : 1); j++) { const a = row(s, r, j); for (let i = 0; i < (L >= 2 ? 6 : 4); i++) { const d = 1.6 + i * 1.75, at = { x: p.x + Math.sin(a) * d, z: p.z + Math.cos(a) * d }; if (inArena(s, at, 0.2)) helper(s, 'icicle', at.x, at.z, { y: 9, radius: r, state: 'fall', _in: 0.4 + i * 0.11 }); } } });
      for (const h of of(s, 'icicle')) {
        h.t = Math.min(1, h.t + dt / (h.state === 'fall' ? h._in : 0.45));
        if (h.state === 'fall') h.y = 9 * (1 - h.t ** 2);
        if (h.t < 1) continue;
        if (h.state === 'stand') { remove(s, h); continue; }
        h.y = 0; h.t = 0; h.state = 'stand'; splash(s, 'icicles', 'icicle', h, r, 11, 0.25);
      }
    },
    skates(s, k, L, dt) {
      const p = s.player, wide = L >= 2 ? 6 : 4.6, n = L >= 5 ? 3 : L >= 3 ? 2 : 1;
      k.a += (L >= 4 ? 2.5 : 1.9) * dt;
      companions(s, 'skate', n).forEach((h, i) => {
        // A figure of eight with the doll in the middle.
        const a = k.a + (i / n) * TAU, lean = 0.6 + i * 1.05, u = Math.sin(a) * wide, v = Math.sin(a * 2) * wide * 0.42;
        const x = p.x + Math.sin(lean) * u + Math.cos(lean) * v, z = p.z + Math.cos(lean) * u - Math.sin(lean) * v;
        if (Math.hypot(x - h.x, z - h.z) > 1e-3) h.facing = Math.atan2(x - h.x, z - h.z);
        h.x = x; h.z = z; h.y = 0; h.radius = 0.75; h.t = Math.max(0, h.t - dt * 4); h.state = 'skate';
        if (s.fighting) for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `sk${i}`, 0.5)) { h.t = 1; strike(s, 'skates', 'skate', e, 12, 1); }
      });
    },
    sled(s, k, L, dt) {
      const p = s.player, r = L >= 2 ? 1.45 : 1.1;
      every(s, k, L >= 4 ? 2.6 : 3.6, dt, () => { for (let i = 0; i < (L >= 3 ? 2 : 1); i++) helper(s, 'sled', p.x, p.z, { y: 0, radius: r, state: 'ride', facing: row(s, r, i), _on: [] }); });
      for (const h of of(s, 'sled')) {
        h.t = Math.min(1, h.t + dt / 1); go(h, 13, dt);
        const ux = Math.sin(h.facing), uz = Math.cos(h.facing);
        for (const e of foes(s)) if (dist(e, h) < e.radius + r && ready(s, e, `sl${h.uid}`, 3)) { strike(s, 'sled', 'sled', e, 9, 0); if (light(e) && e.hp > 0) h._on.push(e); }
        // Whatever is small comes along for the ride, and is tipped off at the end.
        h._on = h._on.filter((e) => s.enemies.includes(e) && !e._pull);
        for (const e of h._on) { e.x += (h.x + ux * 0.9 - e.x) * Math.min(1, dt * 12); e.z += (h.z + uz * 0.9 - e.z) * Math.min(1, dt * 12); clampArena(s, e, e.radius); daze(e, 0.2); }
        if (h.t < 1 && inArena(s, h, 0.7)) continue;
        clampArena(s, h, 0.7); remove(s, h); splash(s, 'sled', 'sled', h, L >= 5 ? 3 : 2.2, L >= 5 ? 19 : 12, 0.6);
      }
    },
    mittens(s, k, L, dt) {
      const n = L >= 5 ? 3 : L >= 3 ? 2 : 1, r = L >= 2 ? 1.8 : 1.4;
      every(s, k, L >= 4 ? 1.5 : 2.1, dt, () => crowds(s, n, r).forEach((at) => helper(s, 'mitten', at.x, at.z, { y: 0.9, radius: r, state: 'clap', facing: rand(s) * TAU })));
      for (const h of of(s, 'mitten')) {
        const was = h.t; h.t = Math.min(1, h.t + dt / 0.75);
        // Two hands, a long way apart; at 0.6 they meet.
        if (was < 0.6) { const e = nearest(s, h, 2.5); if (e) { h.x += (e.x - h.x) * Math.min(1, dt * 6); h.z += (e.z - h.z) * Math.min(1, dt * 6); } }
        if (was < 0.6 && h.t >= 0.6) splash(s, 'mittens', 'mitten', h, r, 15, 0.5);
        if (h.t >= 1) remove(s, h);
      }
    },
    frost(s, k, L, dt) {
      const r = L >= 2 ? 3.1 : 2.4, life = L >= 4 ? 3.4 : 2.4;
      every(s, k, L >= 4 ? 3.4 : 4, dt, () => crowds(s, L >= 5 ? 3 : L >= 3 ? 2 : 1, r).forEach((at) => helper(s, 'frost', at.x, at.z, { y: 0, radius: r, state: 'grow' })));
      for (const h of of(s, 'frost')) {
        h.t = Math.min(1, h.t + dt / life);
        for (const e of foes(s)) if (dist(e, h) < h.radius + e.radius * 0.6) { e._stuck = Math.max(e._stuck || 0, 0.15); if (ready(s, e, 'fr', 0.5)) strike(s, 'frost', 'frost', e, 4.4, 0); }
        if (h.t >= 1) { remove(s, h); emit(s, 'pinBurst', { x: h.x, z: h.z, radius: r }); splash(s, 'frost', 'frost', h, r, 13, 0.6); }
      }
    },

    // ---- the Cut Marionette
    counter(s, k, L, dt) {
      const r = L >= 2 ? 2.7 : 2.2;
      every(s, k, L >= 4 ? 2.5 : 3.4, dt, () => crowds(s, L >= 5 ? 2 : 1, r).forEach((at) => helper(s, 'counter', at.x, at.z, { y: 8, radius: r, state: 'fall', _again: L >= 3 ? 1 : 0 })));
      for (const h of of(s, 'counter')) {
        h.t = Math.min(1, h.t + dt / (h.state === 'fall' ? 0.6 : 0.5)); h.y = h.state === 'fall' ? 8 * (1 - h.t ** 3) : 8 * h.t;
        if (h.t < 1) continue;
        if (h.state === 'fall') { h.t = 0; h.state = 'rise'; splash(s, 'counter', 'counter', h, r, 16, 0.7); } else if (h._again && foes(s).length) { h._again = 0; const at = crowds(s, 1, r)[0]; if (at) { h.x = at.x; h.z = at.z; } h.t = 0; h.state = 'fall'; } else remove(s, h);
      }
    },
    ribbon(s, k, L, dt) {
      const p = s.player, r = L >= 2 ? 5.2 : 4.2;
      every(s, k, L >= 3 ? 1.1 : 1.6, dt, () => {
        const e = nearest(s, p); k.n++;
        for (const o of L >= 5 ? [0, Math.PI] : [0]) {
          const a = Math.atan2(e.x - p.x, e.z - p.z) + o;
          helper(s, 'ribbon', p.x, p.z, { y: 0.8, radius: r, state: k.n % 2 ? 'left' : 'right', facing: a });
          for (const q of foes(s)) if (dist(q, p) < r + q.radius && Math.abs(angleDiff(Math.atan2(q.x - p.x, q.z - p.z), a)) < 1.25) { strike(s, 'ribbon', 'ribbon', q, 8.5, 0); if (L >= 4) daze(q, 0.35); if (light(q) && dist(q, p) > 2.6) knock(q, 2 * q.x - p.x, 2 * q.z - p.z, 4); }
        }
      });
      for (const h of of(s, 'ribbon')) { h.x = p.x; h.z = p.z; if ((h.t = Math.min(1, h.t + dt / 0.3)) >= 1) remove(s, h); }
    },
    trapdoor(s, k, L, dt) {
      const r = L >= 2 ? 2 : 1.6;
      every(s, k, L >= 4 ? 2.8 : 3.8, dt, () => crowds(s, [1, 1, 2, 2, 3][L - 1], r).forEach((at) => helper(s, 'trapdoor', at.x, at.z, { y: 0, radius: r, state: 'shut' })));
      for (const h of of(s, 'trapdoor')) {
        const was = h.t; h.t = Math.min(1, h.t + dt / 1.5);
        for (const e of foes(s)) if (light(e) && h.t < 0.7 && dist(e, h) < r + e.radius * 0.5) { e._stuck = 0.2; const m = Math.min(1, dt * 5); e.x += (h.x - e.x) * m * 0.6; e.z += (h.z - e.z) * m * 0.6; }
        if (was < 0.3 && h.t >= 0.3) { h.state = 'open'; for (const e of foes(s)) if (dist(e, h) < r + e.radius) { strike(s, 'trapdoor', 'trapdoor', e, 9, 0); daze(e, 1); } }
        if (was < 0.72 && h.t >= 0.72) { h.state = 'fling'; for (const e of foes(s)) if (dist(e, h) < r + e.radius) { if (light(e)) e._vy = Math.max(e._vy, 7); strike(s, 'trapdoor', 'trapdoor', e, L >= 5 ? 16 : 10, 0); } }
        if (h.t >= 1) remove(s, h);
      }
    },

    // ---- the Moth-Eaten Bear
    cub(s, k, L, dt) {
      const p = s.player;
      companions(s, 'cub', L >= 5 ? 3 : L >= 3 ? 2 : 1, { _wait: 0, _sit: 0 }).forEach((h, i) => {
        h.radius = 0.55; h._wait -= dt; h.t = Math.max(0, h.t - dt * 3);
        const on = h._on && s.enemies.includes(h._on) ? h._on : null;
        if (on && h._sit > 0) {
          // Sat on top, thumping.
          h._sit -= dt; h.x = on.x; h.z = on.z; h.y = (on.y || 0) + on.radius * 1.5; h.state = 'sit'; if (light(on)) on._stuck = 0.2;
          if (ready(s, on, `c${i}`, 0.35)) { h.t = 1; strike(s, 'cub', 'cub', on, L >= 4 ? 5.6 : 4.4, 0); }
          if (h._sit <= 0) { h._on = null; h._wait = 0.5; if (L >= 4) splash(s, 'cub', 'cub', h, 2, 6); }
          return;
        }
        h._on = null;
        const e = s.fighting && h._wait <= 0 ? foes(s).filter((q) => dist(q, p) < 11 && !s.helpers.some((o) => o !== h && o._on === q)).sort((a, b) => dist(a, h) - dist(b, h))[0] : null;
        const a = p.facing + Math.PI + (i - 1) * 0.8, to = e ?? { x: p.x + Math.sin(a) * 1.9, z: p.z + Math.cos(a) * 1.9 }, d = dist(to, h), v = Math.min(d, (e ? (L >= 2 ? 11 : 8) : Math.min(14, d * 5)) * dt);
        h.state = 'run'; h.y = d > 0.3 ? Math.abs(Math.sin(s.time * 11 + i)) * 0.35 : 0;
        if (d > 0.05) { h.facing = Math.atan2(to.x - h.x, to.z - h.z); h.x += ((to.x - h.x) / d) * v; h.z += ((to.z - h.z) / d) * v; }
        if (e && d < e.radius + 0.6) { h._on = e; h._sit = 1.5; daze(e, 0.5); }
      });
    },
    marbles(s, k, L, dt) {
      const p = s.player, n = [4, 6, 6, 8, 10][L - 1];
      every(s, k, 3, dt, () => { const a = rand(s) * TAU; for (let i = 0; i < n; i++) if (of(s, 'marble').length < 26) helper(s, 'marble', p.x, p.z, { y: 0, radius: L >= 4 ? 0.5 : 0.36, state: 'roll', facing: a + (i / n) * TAU }); });
      const a = s.layout.arenas[s.arena];
      for (const h of of(s, 'marble')) {
        h.t = Math.min(1, h.t + dt / (L >= 3 ? 4 : 2.6)); go(h, 11 * (1 - h.t * 0.5), dt);
        if (dist(h, a) > a.radius - 0.5) { clampArena(s, h, 0.5); const nx = (h.x - a.x) / (a.radius || 1), nz = (h.z - a.z) / (a.radius || 1), l = Math.hypot(nx, nz) || 1, vx = Math.sin(h.facing), vz = Math.cos(h.facing), into = 2 * (vx * nx + vz * nz) / (l * l); h.facing = Math.atan2(vx - nx * into, vz - nz * into); }
        for (const e of foes(s)) if (dist(e, h) < e.radius + h.radius && ready(s, e, `ma${h.uid}`, 1)) { strike(s, 'marbles', 'marble', e, 7.5, 1.5); if (L >= 5) daze(e, 0.4); }
        if (h.t >= 1) remove(s, h);
      }
    },
    pillow(s, k, L, dt) {
      const p = s.player, r = L >= 2 ? 3.6 : 2.9;
      k.t -= dt;
      const e = s.fighting && k.t <= 0 && nearest(s, p, r + 1);
      if (e) {
        const a = Math.atan2(e.x - p.x, e.z - p.z), wide = L >= 5 ? 4 : 1.4; k.t = L >= 3 ? 0.8 : 1.15;
        helper(s, 'pillow', p.x, p.z, { y: 1, radius: r, state: 'swat', facing: a });
        emit(s, 'pinBurst', { x: p.x + Math.sin(a) * 1.8, z: p.z + Math.cos(a) * 1.8, radius: 1.6 });
        for (const q of foes(s)) if (dist(q, p) < r + q.radius && Math.abs(angleDiff(Math.atan2(q.x - p.x, q.z - p.z), a)) < wide) { strike(s, 'pillow', 'pillow', q, L >= 4 ? 13 : 9, 9); }
      }
      for (const h of of(s, 'pillow')) { h.x = p.x; h.z = p.z; if ((h.t = Math.min(1, h.t + dt / 0.32)) >= 1) remove(s, h); }
    },
    snore(s, k, L, dt) {
      const p = s.player, far = L >= 2 ? 8 : 6;
      every(s, k, L >= 3 ? 2.2 : 3, dt, () => { for (let i = 0; i < (L >= 4 ? 2 : 1); i++) helper(s, 'snore', p.x, p.z, { y: 0, radius: 0.5, state: 'wave', _wait: i * 0.4 }); });
      for (const h of of(s, 'snore')) {
        if (h._wait > 0) { h._wait -= dt; continue; }
        h.t = Math.min(1, h.t + dt / 1.1); h.radius = 0.5 + far * h.t;
        for (const e of foes(s)) if (Math.abs(dist(e, h) - h.radius) < 0.5 + e.radius && ready(s, e, `z${h.uid}`, 5)) { strike(s, 'snore', 'snore', e, 9, 0); e._stuck = Math.max(e._stuck || 0, 1.6); if (L >= 5) daze(e, 1); }
        if (h.t >= 1) remove(s, h);
      }
    },
  };
};
