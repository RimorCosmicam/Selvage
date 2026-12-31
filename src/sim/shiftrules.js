// What the places of The Night Shift do. Same shape as newrules.js, which spreads these into its own list.
import { clearOf, TAU, clamp, dist, emit, rand, range, segDist } from './util.js';
import { openUp } from './tricks.js';
import { dropHazards, hitDoll, hurt, knock } from './combat.js';
import { strikeAll } from './rules.js';

const mid = (s) => s.layout.arenas[s.arena];
const lay = (s) => mid(s).lay ?? { ang: 0, off: 0 };
const soft = (e) => (e._def.heavy || e.elite ? 0.5 : 1);
const awake = (s) => [...s.enemies].filter((e) => e.spawnT <= 0 && e.hp > 0);

export const POLE = 1.45, TILE = 3.3, TRACK = 0.6, LANE = 2.7;
/** Is somebody holding on to a pole? */
export const holding = (s, x, z) => (lay(s).poles ?? []).find((q) => Math.hypot(x - q.x, z - q.z) < POLE) ?? null;
export const onTile = (l, x, z, m = 0) => { const dx = x - l.x, dz = z - l.z; return Math.abs(dx * l.ux + dz * l.uz) < l.half + m && Math.abs(dz * l.ux - dx * l.uz) < l.half + m; };

export const SHIFTRULES = {
  // ---- the Last Bus: it goes round a corner, and everybody goes the other way. The poles stay where they are.
  sway: {
    time: [8.5, 3.5, 1.5, 1.15],
    lay(s, a, i, ang) { return { poles: [0, 1, 2, 3].map((k) => ({ x: a.x + Math.cos(ang + 0.78 + k * TAU / 4) * a.radius * 0.6, z: a.z + Math.sin(ang + 0.78 + k * TAU / 4) * a.radius * 0.6 })) }; },
    aim(s) { const r = s.rule, a = mid(s); r.x = a.x; r.z = a.z; r.radius = a.radius; r.ang = lay(s).ang; r._way ??= 1; r.u = 0; },
    run(s, dt, c) {
      const r = s.rule, a = mid(s), p = s.player;
      if (c.warnOn) { r._turns = (r._turns ?? -1) + 1; if (r._turns % 2 === 0) r._way *= -1; // twice to one side, then twice to the other
        r.dx = -Math.sin(r.ang) * r._way; r.dz = Math.cos(r.ang) * r._way; }
      r.u = r.warn ? r.k * 0.35 : c.on ? Math.sin(clamp(c.t / 1.15, 0, 1) * Math.PI) : 0;
      if (c.began) { r._hit = new Set(); emit(s, 'busTurn', { x: a.x + r.dx * 5, z: a.z + r.dz * 5 }); if (holding(s, p.x, p.z)) emit(s, 'heldOn', { x: p.x, z: p.z }); }
      if (!c.on) return;
      for (const e of awake(s)) {
        if (e._pull) continue;
        const held = !e._def.boss && holding(s, e.x, e.z), v = (e._def.boss ? 13 : held ? 2 : 11) * r.u;
        e.x += r.dx * v * dt; e.z += r.dz * v * dt; const x = e.x - a.x, z = e.z - a.z, d = Math.hypot(x, z), max = a.radius - e.radius;
        if (d <= max - 0.05) continue;
        e.x = a.x + (x / d) * max; e.z = a.z + (z / d) * max; if (r._hit.has(e.uid) || (x * r.dx + z * r.dz) / d < 0.35) continue;
        // Into the side of the bus.
        r._hit.add(e.uid); emit(s, 'intoSide', { x: e.x, z: e.z, uid: e.uid });
        if (e._def.boss) { if (e.type === 'ticketer') openUp(s, e); continue; }
        e.stun = Math.max(e.stun, 1.5); e._vy = 5; dropHazards(s, e.uid); hurt(s, e, e.maxHp * 0.34 * soft(e));
      }
    },
    field(s, x, z, doll, out) { const r = s.rule; if (!doll || !r.active || holding(s, x, z)) return; out.x = r.dx * 7.2 * r.u; out.z = r.dz * 7.2 * r.u; },
  },

  // ---- the All-Night Diner: hot plates go round the counter, always the same way
  plates: {
    aim(s) { const r = s.rule, a = mid(s); r.x = a.x; r.z = a.z; r.radius = a.radius * TRACK; r.ang = lay(s).ang; r.lanes = Array.from({ length: s.arena === 0 && s.chapter === 0 ? 2 : 3 }, (_, i, l) => ({ i, g: r.ang + (i / 3) * TAU, x: a.x, z: a.z, radius: 0.95, fly: 0, vx: 0, vz: 0, rest: 0, y: 0 })); this.put(s); },
    put(s) { const r = s.rule; for (const l of r.lanes) if (!l.fly && !l.rest) { l.x = r.x + Math.cos(l.g) * r.radius; l.z = r.z + Math.sin(l.g) * r.radius; } },
    run(s, dt) {
      const r = s.rule, p = s.player, a = mid(s); if (!r.lanes.length) this.aim(s);
      for (const l of r.lanes) {
        l.g += (3.3 / r.radius) * dt;
        if (l.rest > 0) { l.rest = Math.max(0, l.rest - dt); if (!l.rest) { l.fly = 0; this.put(s); emit(s, 'plateUp', { x: l.x, z: l.z }); } continue; }
        if (l.fly > 0) {
          // Flying off: through everything in the way, and it breaks on the far side.
          l.fly -= dt; l.x += l.vx * dt; l.z += l.vz * dt;
          for (const e of awake(s)) if (!l._hit.has(e.uid) && dist(e, l) < e.radius + l.radius + 0.25) { l._hit.add(e.uid); knock(e, e.x - l.vx, e.z - l.vz, 8); if (e._def.boss) hurt(s, e, e.maxHp * 0.02); else { e.stun = Math.max(e.stun, 1.3); hurt(s, e, e.maxHp * 0.48 * soft(e)); } }
          if (l.fly <= 0 || dist(l, a) > a.radius) { l.fly = 0; l.rest = 3.5; emit(s, 'plateBreak', { x: l.x, z: l.z }); }
          continue;
        }
        this.put(s);
        for (const e of awake(s)) if (!e._def.boss && dist(e, l) < e.radius + l.radius * 0.8 && (e._burnt ?? 0) < s.time) { e._burnt = s.time + 1.6; e.stun = Math.max(e.stun, 0.4); hurt(s, e, e.maxHp * 0.1 * soft(e)); }
        if (dist(p, l) > l.radius + (p.dashing ? 0.75 : 0.28)) continue;
        if (p.dashing) { l.vx = s._dash.x * 19; l.vz = s._dash.z * 19; l.fly = 1.4; l._hit = new Set(); emit(s, 'plateKick', { x: l.x, z: l.z }); } else if (s.fighting) hitDoll(s, 1, l.x, l.z);
      }
    },
  },

  // ---- the Laundrette: soap on the floor, always in the same places, and washers round the wall that burst open
  soap: {
    time: [7.5, 2.5, 1.5, 0.9],
    lay(s, a, i, ang, ways) {
      const at = (g, d) => ({ x: a.x + Math.cos(ang + g) * d, z: a.z + Math.sin(ang + g) * d });
      return { puddles: [at(0.5, a.radius * 0.34), at(2.7, a.radius * 0.58), at(4.7, a.radius * 0.5)].map((q, k) => ({ ...q, radius: [2.1, 2.4, 2] [k] })),
        washers: clearOf(a, ways, [0, 1, 2, 3, 4].map((k) => ang + 0.3 + (k / 5) * TAU), 4.2).map((g) => { const ux = Math.cos(g), uz = Math.sin(g), l = a.radius * 1.15; return { x: a.x + ux * (a.radius - 0.4), z: a.z + uz * (a.radius - 0.4), x2: a.x + ux * (a.radius - l), z2: a.z + uz * (a.radius - l), width: 2.5 }; }) };
    },
    aim(s) { s.rule.lanes = []; s.rule._last ??= -1; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, L = lay(s);
      for (const e of awake(s)) {
        if (e._def.boss || e._pull || (e._soapAt ?? 0) > s.time || !(L.puddles ?? []).some((q) => dist(q, e) < q.radius)) continue;
        e._soapAt = s.time + 4; const v = Math.hypot(e.vx, e.vz), g = v > 0.4 ? Math.atan2(e.vx, e.vz) : rand(s) * TAU; knock(e, e.x - Math.sin(g), e.z - Math.cos(g), 9); e.stun = Math.max(e.stun, e._def.heavy ? 0.5 : 1.1); emit(s, 'slip', { x: e.x, z: e.z, uid: e.uid }); hurt(s, e, e.maxHp * 0.08 * soft(e));
      }
      if (c.warnOn) {
        const list = (L.washers ?? []).map((q, i) => ({ q, i })).filter(({ i }) => i !== r._last).sort((x, y) => segDist(p.x, p.z, x.q.x, x.q.z, x.q.x2, x.q.z2) - segDist(p.x, p.z, y.q.x, y.q.z, y.q.x2, y.q.z2)); // the one that points at you, and another
        const two = [list[0], s._depth > 0 ? list[2] : null].filter(Boolean); r._last = list[0]?.i ?? -1; r.lanes = two.map(({ q }) => q); r.set = two.map(({ i }) => i);
      }
      if (c.began) {
        r._hit = new Set(); emit(s, 'washerBurst', { x: r.lanes[0]?.x ?? p.x, z: r.lanes[0]?.z ?? p.z });
        for (const l of r.lanes) { r.dx = l.x2 - l.x; r.dz = l.z2 - l.z; const n = Math.hypot(r.dx, r.dz); r.dx /= n; r.dz /= n; strikeAll(s, (x, z, m) => segDist(x, z, l.x, l.z, l.x2, l.z2) < l.width / 2 + m * 0.4, 0.36, 1.4, 1, (e) => knock(e, l.x, l.z, 13)); }
      }
      if (c.ended) { r.lanes = []; r.dx = r.dz = 0; }
    },
  },

  // ---- the Arcade: the floor is made of tiles. Some light up, and then they are live.
  tiles: {
    time: [6.2, 2.4, 1.6, 0.5],
    lay(s, a, i, ang) { return { off2: range(s, 0, 1) }; },
    aim(s) { s.rule.lanes = []; s.rule._n ??= Math.floor(rand(s) * 4); },
    // Four figures, one after the other: a chessboard, stripes, a frame, and a cross.
    figure(s, n) {
      const a = mid(s), g = lay(s).ang, ux = Math.cos(g), uz = Math.sin(g), k = Math.ceil(a.radius / TILE), list = [];
      const on = [(i, j) => (i + j) % 2 === 0, (i, j) => Math.abs(i) % 2 === 1, (i, j) => Math.max(Math.abs(i), Math.abs(j)) === 2 || (!i && !j), (i, j) => Math.abs(i) === Math.abs(j) || (!i && Math.abs(j) > 2) || (!j && Math.abs(i) > 2)][n % 4];
      for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) { const x = a.x + (ux * i - uz * j) * TILE, z = a.z + (uz * i + ux * j) * TILE; if (Math.hypot(x - a.x, z - a.z) < a.radius + TILE * 0.35 && on(i, j)) list.push({ x, z, ux, uz, half: TILE / 2, radius: TILE * 0.52 }); }
      return list;
    },
    run(s, dt, c) {
      const r = s.rule;
      if (c.warnOn) { r._n++; r.set = r._n % 4; r.lanes = this.figure(s, r._n); emit(s, 'tilesLit', { x: mid(s).x, z: mid(s).z }); }
      if (c.began) { r._hit = new Set(); emit(s, 'tilesShock', { x: mid(s).x, z: mid(s).z }); strikeAll(s, (x, z, m) => r.lanes.some((l) => onTile(l, x, z, m * 0.25 - 0.12)), 0.32, 1.3, 1, (e) => { e._vy = 6; }); }
      if (c.ended) r.lanes = [];
    },
  },

  // ---- the Bowling Alley: three lanes, and a ball down one of them. At the far end of each stand the pins.
  lanes: {
    time: [6.4, 2.4, 1.5, 1.7],
    lay(s, a, i, ang) {
      const ux = Math.cos(ang), uz = Math.sin(ang);
      return { lanes: [-1, 0, 1].map((k) => { const o = k * a.radius * 0.46, h = Math.sqrt(a.radius ** 2 - o * o) - 0.2, x = a.x - uz * o, z = a.z + ux * o; return { x: x - ux * h, z: z - uz * h, x2: x + ux * h, z2: z + uz * h, width: LANE }; }) };
    },
    aim(s) { s.rule.lanes = []; s.rule.u = 0; s.rule._last ??= -1; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, L = lay(s).lanes ?? [];
      if (c.warnOn) {
        const near = L.map((l, i) => ({ l, i, d: segDist(p.x, p.z, l.x, l.z, l.x2, l.z2) })).sort((a, b) => a.d - b.d), first = near[0].i === r._last && rand(s) < 0.6 ? near[1] : near[0]; r._last = first.i;
        const two = s._depth > 0.6 && rand(s) < 0.5 ? near.find((q) => q.i !== first.i) : null; r.set = [first.i, ...(two ? [two.i] : [])]; r.lanes = r.set.map((i) => L[i]); r.u = 0; r._pins = false;
      }
      if (c.began) { r._hit = new Set(); emit(s, 'bowl', { x: r.lanes[0].x, z: r.lanes[0].z }); }
      if (c.on) {
        r.u = clamp(c.t / 1.15, 0, 1); r.trail = r.lanes.map((l) => ({ x: l.x + (l.x2 - l.x) * r.u, z: l.z + (l.z2 - l.z) * r.u }));
        const l0 = r.lanes[0]; r.dx = l0.x2 - l0.x; r.dz = l0.z2 - l0.z;
        if (r.u < 1) strikeAll(s, (x, z, m) => r.trail.some((b) => Math.hypot(x - b.x, z - b.z) < LANE / 2 + m * 0.5), 0.45, 1.6, 1, (e) => { knock(e, e.x - r.dx, e.z - r.dz, 14); e._vy = 6; });
        else if (!r._pins) {
          // The pins go everywhere.
          r._pins = true;
          for (const l of r.lanes) { emit(s, 'pinsFly', { x: l.x2, z: l.z2, lane: L.indexOf(l) }); for (const e of awake(s)) if (!e._def.boss && !r._hit.has(e.uid) && Math.hypot(e.x - l.x2, e.z - l.z2) < 4.6 + e.radius) { r._hit.add(e.uid); e.stun = Math.max(e.stun, 1.4); knock(e, l.x2, l.z2, 8); hurt(s, e, e.maxHp * 0.3 * soft(e)); } }
        }
      }
      if (c.ended) { r.lanes = []; r.trail = null; r.u = 0; }
    },
  },
};
