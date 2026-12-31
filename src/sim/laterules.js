// What the later places of The Night Shift do, from the Car Park to First Light. Same shape as shiftrules.js.
import { TAU, clearOf, angleDiff, clamp, dist, emit, rand, range, segDist } from './util.js';
import { openUp } from './tricks.js';
import { dropHazards, heal, hitDoll, hurt, knock } from './combat.js';
import { onTile } from './shiftrules.js';
import { strikeAll } from './rules.js';

const mid = (s) => s.layout.arenas[s.arena];
const lay = (s) => mid(s).lay ?? { ang: 0, off: 0 };
const soft = (e) => (e._def.heavy || e.elite ? 0.5 : 1);
const awake = (s) => [...s.enemies].filter((e) => e.spawnT <= 0 && e.hp > 0);
const small = (s) => awake(s).filter((e) => !e._def.boss && !e._pull);
const bossOf = (s, type) => (s.boss?.type === type ? s.enemies.find((e) => e.uid === s.boss.uid && e.spawnT <= 0 && e.hp > 0) : null);
const on = (l, x, z, m = 0) => segDist(x, z, l.x, l.z, l.x2, l.z2) < l.width / 2 + m;
/** Lines straight across an arena, side by side: offs are shares of the radius to the side. */
const across = (a, ang, offs, width) => offs.map((k) => { const o = k * a.radius, h = Math.sqrt(a.radius ** 2 - o * o) - 0.2, ux = Math.cos(ang), uz = Math.sin(ang), x = a.x - uz * o, z = a.z + ux * o; return { x: x - ux * h, z: z - uz * h, x2: x + ux * h, z2: z + uz * h, width }; });
const near = (L, p) => L.map((l, i) => ({ l, i, d: l.x2 === undefined ? dist(l, p) : segDist(p.x, p.z, l.x, l.z, l.x2, l.z2) })).sort((a, b) => a.d - b.d);
export const inWedge = (l, x, z, m = 0) => { const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz); return d < l.radius + m && Math.abs(angleDiff(Math.atan2(dx, dz), l.facing)) < l.arc / 2 + m / Math.max(1.5, d); };
export const SLICES = 8, BED = 1.15, PRESS = 2.1, SWITCH = 1.25;
/** Which side of the line through the middle something stands on: 1 or -1. */
export const sideOf = (s, x, z) => { const a = mid(s), g = lay(s).ang; return -(x - a.x) * Math.sin(g) + (z - a.z) * Math.cos(g) > 0 ? 1 : -1; };
export const sliceAt = (s, x, z) => { const a = mid(s); return Math.floor((((Math.atan2(x - a.x, z - a.z) - lay(s).ang) % TAU + TAU) % TAU) / TAU * SLICES) % SLICES; };

export const LATERULES = {
  // ---- the Car Park: two barriers, always in the same place. One comes down on whatever is under it, and then nothing gets by.
  barriers: {
    time: [9, 3, 1.5, 4],
    lay: (s, a, i, ang) => ({ arms: across(a, ang, [-0.38, 0.38], 2) }),
    aim(s) { s.rule.lanes = []; s.rule._last ??= -1; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, L = lay(s).arms ?? [];
      if (c.warnOn) { const n = near(L, p), first = n[0].i === r._last && rand(s) < 0.45 ? n[1] : n[0]; r._last = first.i; r.set = s._depth > 2.4 && rand(s) < 0.4 ? [0, 1] : [first.i]; r.lanes = r.set.map((i) => L[i]); }
      if (c.began) {
        r._hit = new Set(); emit(s, 'barrierDown', { x: (r.lanes[0].x + r.lanes[0].x2) / 2, z: (r.lanes[0].z + r.lanes[0].z2) / 2 });
        const b = bossOf(s, 'wheelclamp'), under = b && r.lanes.some((l) => on(l, b.x, b.z, b.radius * 0.8));
        strikeAll(s, (x, z, m) => r.lanes.some((l) => on(l, x, z, m * 0.5)), 0.5, 1.8, 1, (e) => { e.anim = 'flat'; }); if (under) openUp(s, b);
      }
      if (c.on) for (const l of r.lanes) {
        const n = Math.hypot(l.x2 - l.x, l.z2 - l.z), ux = (l.x2 - l.x) / n, uz = (l.z2 - l.z) / n;
        const stop = (o, w) => { const v = (o.x - l.x) * -uz + (o.z - l.z) * ux, k = v < 0 ? -1 : 1; if (Math.abs(v) >= w) return false; o.x += -uz * (k * w - v); o.z += ux * (k * w - v); return true; };
        if (!p.dashing && !p.zipping) stop(p, 0.75);
        for (const e of small(s)) if ((e._def.fly ?? 0) < 1 && e.y < 1.2 && stop(e, 0.45 + e.radius) && e._st === 'act' && (e._bonk ?? 0) < s.time) { e._bonk = s.time + 1.5; e.stun = Math.max(e.stun, 1.2); dropHazards(s, e.uid); emit(s, 'intoSide', { x: e.x, z: e.z, uid: e.uid }); hurt(s, e, e.maxHp * 0.18 * soft(e)); }
      }
      if (c.ended) { r.lanes = []; emit(s, 'barrierUp', { x: mid(s).x, z: mid(s).z }); }
    },
  },

  // ---- the Underpass: three pictures on the floor that wake up in turn. The hand grabs, the mouth bites, the wave throws.
  paint: {
    time: [6.4, 2.2, 1.6, 2],
    lay: (s, a, i, ang) => ({ pictures: ['grab', 'bite', 'splash'].map((kind, k) => ({ kind, x: a.x + Math.cos(ang + k * TAU / 3) * a.radius * 0.5, z: a.z + Math.sin(ang + k * TAU / 3) * a.radius * 0.5, radius: 3.1, ang: ang + k * TAU / 3 })) }),
    aim(s) { s.rule.lanes = []; s.rule._last ??= -1; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, L = lay(s).pictures ?? [];
      if (c.warnOn) { const n = near(L, p).filter((q) => q.i !== r._last), first = rand(s) < 0.65 ? n[0] : n[1]; r._last = first.i; r.set = s._depth > 2 && rand(s) < 0.45 ? [first.i, near(L, p).find((q) => q.i !== first.i).i] : [first.i]; r.lanes = r.set.map((i) => L[i]); }
      if (c.began) {
        r._hit = new Set(); for (const l of r.lanes) emit(s, 'pictureWakes', { x: l.x, z: l.z, kind: l.kind });
        const at = (e) => r.lanes.find((l) => dist(l, e) < l.radius + e.radius * 0.6);
        strikeAll(s, (x, z, m) => r.lanes.some((l) => Math.hypot(x - l.x, z - l.z) < l.radius + m * 0.5), 0.2, 1, 1, (e) => {
          const l = at(e); if (l?.kind === 'bite') hurt(s, e, e.maxHp * 0.36 * soft(e)); else if (l?.kind === 'splash') { knock(e, l.x, l.z, 15); e._vy = 6; e.stun = Math.max(e.stun, 1.4); } else if (l) { e._held = s.time + 2; e._by = l; e.stun = Math.max(e.stun, 2.4); }
        });
      }
      if (c.on) for (const e of small(s)) if (e._held > s.time && e._by) { const k = 1 - Math.exp(-5 * dt); e.x += (e._by.x - e.x) * k * 0.7; e.z += (e._by.z - e.z) * k * 0.7; }
      if (c.ended) r.lanes = [];
    },
  },

  // ---- the Tower Block: every light goes out but four windows. Whatever is in the dark goes to the windows, and then those blow.
  outage: {
    time: [11, 3.5, 1.2, 4.8],
    lay: (s, a, i, ang) => ({ windows: [0, 1, 2, 3].map((k) => { const g = ang + k * TAU / 4; return { x: a.x + Math.cos(g) * a.radius * 0.58, z: a.z + Math.sin(g) * a.radius * 0.58, ux: Math.cos(g), uz: Math.sin(g), half: 2.1, radius: 2.5, vx: 0, vz: 0 }; }) }),
    aim(s) { s.rule.lanes = []; s.rule.u = 0; },
    /** In the dark nobody can see the doll: they go where there is light. */
    lure(s, e) { const L = lay(s).windows; return L ? near(L, e)[0].l : null; },
    run(s, dt, c) {
      const r = s.rule, L = lay(s).windows ?? [];
      r.u = c.on ? clamp(c.t / 0.35, 0, 1) * clamp((4.8 - c.t) / 0.3, 0, 1) : 0;
      if (c.began) { r._blown = false; for (const e of small(s)) { dropHazards(s, e.uid); if (e._st !== 'act') { e._st = 'move'; e.attackT = 0; } } emit(s, 'lightsOut', { x: mid(s).x, z: mid(s).z }); }
      if (c.on && c.t > 2.6 && !r._blown) { if (!r.lanes.length) { r.lanes = L; emit(s, 'fuseHum', { x: mid(s).x, z: mid(s).z }); } r.hot = clamp((c.t - 2.6) / 1.8, 0, 1); }
      if (c.on && c.t >= 4.4 && !r._blown) { r._blown = true; r._hit = new Set(); emit(s, 'windowsBlow', { x: mid(s).x, z: mid(s).z }); strikeAll(s, (x, z, m) => L.some((l) => onTile(l, x, z, m * 0.6)), 0.55, 1.6, 1, (e) => { knock(e, mid(s).x, mid(s).z, -7); e._vy = 6; }); r.lanes = []; r.hot = 0; }
      if (c.ended) { r.lanes = []; r.hot = 0; }
    },
  },

  // ---- the Late Show: the film jams in the middle of the screen and burns. Then it runs backwards, and everybody with it.
  film: {
    time: [9.5, 3.2, 1.6, 1.3],
    lay: (s, a, i, ang) => ({ frame: { x: a.x, z: a.z, ux: Math.cos(ang), uz: Math.sin(ang), hx: 5.2, hz: 3.5 } }),
    aim(s) { const r = s.rule; r.lanes = []; r.u = 0; r._was = new Map(); r._tick = 0; r._harm = s.stats.damageTaken; r._hurtAt = -9; },
    inFrame(l, x, z, m = 0) { const dx = x - l.x, dz = z - l.z; return Math.abs(dx * l.ux + dz * l.uz) < l.hx + m && Math.abs(dz * l.ux - dx * l.uz) < l.hz + m; },
    run(s, dt, c) {
      const r = s.rule, a = mid(s), p = s.player, f = lay(s).frame; if (!f) return;
      if (s.stats.damageTaken > r._harm && !c.on) r._hurtAt = s.time; r._harm = s.stats.damageTaken;
      if (!c.on) { r._tick -= dt; if (r._tick <= 0) { r._tick = 0.1; for (const e of small(s)) { let L = r._was.get(e.uid); if (!L) r._was.set(e.uid, (L = [])); L.push({ x: e.x, z: e.z }); if (L.length > 24) L.shift(); } } }
      if (c.warnOn) r.lanes = [{ x: f.x - f.ux * f.hx * 0.6, z: f.z - f.uz * f.hx * 0.6, x2: f.x + f.ux * f.hx * 0.6, z2: f.z + f.uz * f.hx * 0.6, width: f.hz * 2 }];
      if (c.began) {
        r._hit = new Set(); emit(s, 'filmBurn', { x: f.x, z: f.z }); strikeAll(s, (x, z, m) => this.inFrame(f, x, z, m * 0.4), 0.45, 0.6, 1);
        if (s.time - r._hurtAt < 3.2 && p.hp > 0 && p.hp < p.maxHp && s.time - r._hurtAt > 0.05) { heal(s, 1); emit(s, 'rewound', { x: p.x, z: p.z }); } r._hurtAt = -9; r._harm = s.stats.damageTaken;
        for (const q of s.shots) if (q.hostile && !q.show) { q.vx *= -1; q.vz *= -1; }
      }
      r.u = c.on ? clamp(c.t / 1.1, 0, 1) : 0;
      if (c.on) for (const e of small(s)) {
        const L = r._was.get(e.uid); if (!L?.length) continue; const at = L[Math.max(0, Math.round((L.length - 1) * (1 - r.u)))]; dropHazards(s, e.uid); e._st = 'move'; e.attackT = 0; e.stun = Math.max(e.stun, 0.25); e._kx = e._kz = 0;
        if (dist(at, p) > 1.8) { const k = 1 - Math.exp(-16 * dt); e.x += (at.x - e.x) * k; e.z += (at.z - e.z) * k; }
      }
      if (c.ended) { r.lanes = []; for (const e of small(s)) { e.stun = Math.max(e.stun, 1); hurt(s, e, e.maxHp * 0.12 * soft(e)); } r._was.clear(); emit(s, 'filmRuns', { x: a.x, z: a.z }); }
    },
  },

  // ---- the Hospital Corridor: beds roll through, along three lines that never change. Dash into one and ride it.
  beds: {
    lay: (s, a, i, ang) => ({ rails: across(a, ang, [-0.52, 0, 0.52], 2.4).map((l, k) => (k % 2 ? { x: l.x2, z: l.z2, x2: l.x, z2: l.z, width: l.width } : l)) }),
    aim(s) { const r = s.rule, n = s._depth > 2.8 ? 3 : 2; r._ride = null; r.lanes = Array.from({ length: n }, (_, k) => ({ i: k * (n === 2 ? 2 : 1), u: 0, rest: 0.4 + k * 1.1, x: 0, z: 0, dx: 0, dz: 1, radius: BED })); this.put(s, 0); },
    put(s, l0) { const R = lay(s).rails; if (R) for (const l of s.rule.lanes) { const q = R[l.i], n = Math.hypot(q.x2 - q.x, q.z2 - q.z); l.long = n; l.dx = (q.x2 - q.x) / n; l.dz = (q.z2 - q.z) / n; l.x = q.x + l.dx * l.u * n; l.z = q.z + l.dz * l.u * n; } },
    off(s) { const r = s.rule; r._ride = null; s.player.y = 0; s.player.invuln = Math.max(s.player.invuln, 0.45); emit(s, 'bedOff', { x: s.player.x, z: s.player.z }); },
    run(s, dt) {
      const r = s.rule, p = s.player; if (!r.lanes.length) this.aim(s);
      if (r._ride && p.dashing) this.off(s);
      for (const l of r.lanes) {
        if (l.rest > 0) { l.rest -= dt; if (l.rest <= 0) { l.rest = 0; l.u = 0; l._hit = new Set(); this.put(s); emit(s, 'bedRolls', { x: l.x, z: l.z }); } continue; }
        const mine = r._ride === l; l.u += ((mine ? 13 : 4.4) * dt) / l.long; this.put(s);
        for (const e of awake(s)) {
          if (e._pull || l._hit.has(e.uid) || dist(e, l) > e.radius + BED * (mine ? 1.35 : 0.9)) continue;
          l._hit.add(e.uid); emit(s, 'bedHits', { x: e.x, z: e.z, uid: e.uid });
          if (e._def.boss) { if (mine) { this.off(s); if (e.type === 'longwait') openUp(s, e); else hurt(s, e, e.maxHp * 0.03); } continue; }
          knock(e, e.x - l.dx + (e.x - l.x) * -0.5, e.z - l.dz + (e.z - l.z) * -0.5, mine ? 14 : 8); e._vy = 5; e.stun = Math.max(e.stun, mine ? 1.7 : 0.9); hurt(s, e, e.maxHp * (mine ? 0.6 : 0.2) * soft(e));
        }
        if (l.u >= 1) { if (r._ride === l) { this.off(s); p.x -= l.dx * 1.6; p.z -= l.dz * 1.6; } const free = [0, 1, 2].filter((i) => !r.lanes.some((q) => q.i === i)); if (free.length) l.i = free[Math.floor(rand(s) * free.length)]; l.rest = range(s, 1.2, 2.2); l.u = 0; this.put(s); continue; }
        if (r._ride === l) { p.x = l.x; p.z = l.z; p.y = 0.95; p.vx = p.vz = 0; p.invuln = Math.max(p.invuln, 0.15); continue; }
        if (r._ride || dist(p, l) > BED + (p.dashing ? 0.8 : 0.25)) continue;
        if (p.dashing) { r._ride = l; s._dash.t = 0; p.dashing = false; s._slide.x = s._slide.z = 0; l._hit = new Set(); emit(s, 'bedOn', { x: l.x, z: l.z }); } else if (s.fighting) hitDoll(s, 1, l.x - l.dx, l.z - l.dz);
      }
    },
  },

  // ---- the Sorting Office: three belts that carry everything along, and a stamp at the end of each. After every stamp they turn round.
  belts: {
    time: [6.4, 2.2, 1.5, 0.45], always: true,
    lay: (s, a, i, ang) => ({ belts: across(a, ang, [-0.52, 0, 0.52], 3.4) }),
    aim(s) { s.rule.lanes = []; s.rule._dir ??= 1; },
    ends(s) { const r = s.rule; return (lay(s).belts ?? []).map((l, i) => { const k = (i % 2 ? -1 : 1) * r._dir, n = Math.hypot(l.x2 - l.x, l.z2 - l.z), ux = (l.x2 - l.x) / n, uz = (l.z2 - l.z) / n, h = n / 2 - 2.5; return { x: (l.x + l.x2) / 2 + ux * h * k, z: (l.z + l.z2) / 2 + uz * h * k, radius: PRESS, belt: i, k }; }); },
    run(s, dt, c) {
      const r = s.rule;
      if (c.warnOn) r.lanes = this.ends(s);
      if (c.began) { r._hit = new Set(); emit(s, 'stampsDown', { x: r.lanes[0].x, z: r.lanes[0].z }); strikeAll(s, (x, z, m) => r.lanes.some((l) => Math.hypot(x - l.x, z - l.z) < l.radius + m * 0.5), 0.6, 1.7, 1, (e) => { e.anim = 'flat'; }); }
      if (c.ended) { r.lanes = []; r._dir *= -1; emit(s, 'beltsTurn', { x: mid(s).x, z: mid(s).z }); }
    },
    field(s, x, z, doll, out) {
      const L = lay(s).belts, r = s.rule; if (!L || !s.fighting) return;
      const i = L.findIndex((l) => on(l, x, z)); if (i < 0) return; const l = L[i], n = Math.hypot(l.x2 - l.x, l.z2 - l.z), v = (i % 2 ? -1 : 1) * r._dir * (r.active ? 0 : doll ? 2.5 : 3.2);
      out.x = ((l.x2 - l.x) / n) * v; out.z = ((l.z2 - l.z) / n) * v;
    },
  },

  // ---- Roadworks: three cracks run out from the drills, always the same three. One of them breaks open, and stays open for a while.
  drills: {
    time: [7.6, 2.6, 1.7, 2.6],
    lay(s, a, i, ang) {
      return { cracks: [0, 1, 2].map((k) => {
        const g = ang + k * TAU / 3, at = (u, o) => ({ x: a.x + Math.cos(g) * a.radius * u - Math.sin(g) * o, z: a.z + Math.sin(g) * a.radius * u + Math.cos(g) * o });
        const P = [at(0.9, 2.6), at(0.5, 4.6), at(0.12, 3), at(-0.3, 5), at(-0.74, 3.6)], w = 1.7;
        return P.slice(1).map((q, n) => ({ x: P[n].x, z: P[n].z, x2: q.x, z2: q.z, width: w }));
      }) };
    },
    aim(s) { s.rule.lanes = []; s.rule._last ??= -1; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, L = lay(s).cracks ?? [];
      if (c.warnOn) { const n = L.map((q, i) => ({ i, d: Math.min(...q.map((l) => segDist(p.x, p.z, l.x, l.z, l.x2, l.z2))) })).sort((x, y) => x.d - y.d).filter((q) => q.i !== r._last || rand(s) < 0.4); r._last = n[0].i; r.set = s._depth > 2.6 && n[1] && rand(s) < 0.6 ? [n[0].i, n[1].i] : [n[0].i]; r.lanes = r.set.flatMap((i) => L[i]); emit(s, 'drilling', { x: r.lanes[0].x, z: r.lanes[0].z }); }
      if (c.began) { r._hit = new Set(); emit(s, 'groundBreaks', { x: r.lanes[1].x, z: r.lanes[1].z }); }
      if (c.on) strikeAll(s, (x, z, m) => r.lanes.some((l) => on(l, x, z, m * 0.35 - 0.1)), 0.42, 1.8, 1, (e) => { e.anim = 'flat'; });
      if (c.ended) r.lanes = [];
    },
    field(s, x, z, doll, out) { if (!doll && s.rule.lanes.some((l) => on(l, x, z))) out.slow = 0.4; },
  },

  // ---- the Canal: a lock, with its gate across the middle. One side fills up and floats them, and then the gate opens.
  locks: {
    time: [10.5, 3, 1.4, 4.4],
    lay: () => ({}),
    aim(s) { s.rule.lanes = []; s.rule._side ??= rand(s) < 0.5 ? 1 : -1; s.rule.u = 0; },
    run(s, dt, c) {
      const r = s.rule, a = mid(s), g = lay(s).ang;
      if (c.warnOn) r._side *= -1;
      const nx = -Math.sin(g) * r._side, nz = Math.cos(g) * r._side; // towards the side that fills
      r.dx = -nx; r.dz = -nz; r.u = c.on ? clamp(c.t / 0.9, 0, 1) * clamp((4.2 - c.t) / 0.7, 0, 1) : 0;
      if (c.began) { r._open = false; emit(s, 'lockFills', { x: a.x + nx * 6, z: a.z + nz * 6 }); }
      if (c.on) {
        if (c.t < 3.4) for (const e of small(s)) if (sideOf(s, e.x, e.z) === r._side && Math.hypot(e.x - a.x, e.z - a.z) > 0.5) { if (e.stun < 0.2) dropHazards(s, e.uid); e.stun = Math.max(e.stun, 0.25); e.y = Math.max(e.y, 0.55 * r.u); e._vy = 0; }
        if (c.t > 1.5 && !r._open && !r.lanes.length) { r.lanes = [{ x: a.x, z: a.z, x2: a.x - nx * (a.radius - 0.4), z2: a.z - nz * (a.radius - 0.4), width: 5.2 }]; emit(s, 'gateCreaks', { x: a.x, z: a.z }); }
        r.hot = r._open ? 0 : clamp((c.t - 1.5) / 1.9, 0, 1);
        if (c.t >= 3.4 && !r._open) {
          r._open = true; r._hit = new Set(); emit(s, 'gateOpens', { x: a.x, z: a.z, dx: -nx, dz: -nz }); const l = r.lanes[0];
          for (const e of small(s)) if (sideOf(s, e.x, e.z) === r._side) { e.stun = Math.max(e.stun, 1.3); knock(e, e.x + nx, e.z + nz, 19); hurt(s, e, e.maxHp * 0.24 * soft(e)); }
          strikeAll(s, (x, z, m) => on(l, x, z, m * 0.4), 0.4, 1.5, 1, (e) => knock(e, e.x + nx, e.z + nz, 13));
        }
      }
      if (c.ended) { r.lanes = []; r.hot = 0; }
    },
    field(s, x, z, doll, out) { const r = s.rule; if (doll && r.u > 0.3 && sideOf(s, x, z) === r._side) out.slow = 0.72; },
  },

  // ---- the Radio Mast: it sends, and the sound pushes everybody outwards. The four loudspeakers at the edge howl.
  waves: {
    time: [8, 2.8, 1.6, 1.5],
    lay: (s, a, i, ang, ways) => ({ speakers: clearOf(a, ways, [0, 1, 2, 3].map((k) => ang + k * TAU / 4), 3.8).map((g) => ({ x: a.x + Math.cos(g) * (a.radius - 0.3), z: a.z + Math.sin(g) * (a.radius - 0.3), radius: 4.4 })) }),
    aim(s) { s.rule.lanes = []; s.rule.u = 0; const a = mid(s); s.rule.x = a.x; s.rule.z = a.z; },
    run(s, dt, c) {
      const r = s.rule, a = mid(s);
      if (c.warnOn) { r.lanes = lay(s).speakers ?? []; emit(s, 'mastHums', { x: a.x, z: a.z }); }
      r.u = c.on ? clamp(c.t / 0.8, 0, 1) : 0;
      if (c.began) { r._howl = false; emit(s, 'mastSends', { x: a.x, z: a.z }); }
      if (c.on && c.t < 0.8) for (const e of small(s)) { const x = e.x - a.x, z = e.z - a.z, d = Math.hypot(x, z) || 1; e.x += (x / d) * 11 * dt * soft(e); e.z += (z / d) * 11 * dt * soft(e); }
      if (c.on && c.t >= 0.75 && !r._howl) { r._howl = true; r._hit = new Set(); emit(s, 'speakersHowl', { x: a.x, z: a.z }); strikeAll(s, (x, z, m) => r.lanes.some((l) => Math.hypot(x - l.x, z - l.z) < l.radius + m * 0.5), 0.5, 1.7, 1, (e) => knock(e, 2 * e.x - a.x, 2 * e.z - a.z, 8)); }
      if (c.ended) { r.lanes = []; r.u = 0; }
    },
    field(s, x, z, doll, out) { const r = s.rule; if (!doll || !r.active || r.u >= 1) return; const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz) || 1; out.x = (dx / d) * 6.4; out.z = (dz / d) * 6.4; },
  },

  // ---- the Bakery: four ovens in the wall. A door opens, and it is too hot to stand there. What bakes too long goes off.
  ovens: {
    time: [8, 2.8, 1.6, 2.4],
    lay: (s, a, i, ang, ways) => ({ ovens: clearOf(a, ways, [0, 1, 2, 3].map((k) => ang + k * TAU / 4), 5.6).map((g) => { const x = a.x + Math.cos(g) * a.radius, z = a.z + Math.sin(g) * a.radius; return { x, z, facing: Math.atan2(a.x - x, a.z - z), arc: 0.86, radius: a.radius * 1.32 }; }) }),
    aim(s) { s.rule.lanes = []; s.rule._last ??= -1; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, L = lay(s).ovens ?? [];
      if (c.warnOn) { const n = L.map((l, i) => ({ i, d: inWedge(l, p.x, p.z) ? Math.abs(angleDiff(Math.atan2(p.x - l.x, p.z - l.z), l.facing)) : 2 + rand(s) })).sort((x, y) => x.d - y.d); const first = n[0].i === r._last && rand(s) < 0.6 ? n[1].i : n[0].i; r._last = first; r.set = s._depth > 2.6 && rand(s) < 0.5 ? [first, (first + 1) % 4] : [first]; r.lanes = r.set.map((i) => L[i]); emit(s, 'ovenClicks', { x: r.lanes[0].x, z: r.lanes[0].z }); }
      if (c.began) { r._hit = new Set(); emit(s, 'ovenOpens', { x: r.lanes[0].x, z: r.lanes[0].z }); }
      if (c.on && c.t < 2.2) strikeAll(s, (x, z, m) => r.lanes.some((l) => inWedge(l, x, z, m * 0.3 - 0.1)), 0.22, 1.3, 1, (e) => { e._bake = s.time + 1.1; e._vy = 3; });
      for (const e of small(s)) if (e._bake && e._bake <= s.time) { e._bake = 0; emit(s, 'bakedPop', { x: e.x, z: e.z, uid: e.uid }); const at = { x: e.x, z: e.z }; for (const o of small(s)) if (dist(o, at) < 2.9 + o.radius) { if (o !== e) knock(o, at.x, at.z, 8); hurt(s, o, o.maxHp * 0.24 * soft(o)); } }
      if (c.ended) r.lanes = [];
    },
  },

  // ---- the Power Station: five coils, and the current jumps between them, first round the ring and then across it.
  coils: {
    time: [6.4, 2.2, 1.6, 0.6],
    lay: (s, a, i, ang) => ({ coils: Array.from({ length: 5 }, (_, k) => ({ x: a.x + Math.cos(ang + k * TAU / 5) * a.radius * 0.64, z: a.z + Math.sin(ang + k * TAU / 5) * a.radius * 0.64 })) }),
    aim(s) { s.rule.lanes = []; s.rule._n ??= Math.floor(rand(s) * 3); s.rule.rest ??= [0, 0, 0, 0, 0]; },
    figure(s, n) { const a = mid(s), C = lay(s).coils ?? []; return C.map((q, i) => { const to = n % 3 === 2 ? a : C[(i + (n % 3 ? 2 : 1)) % 5]; return { x: q.x, z: q.z, x2: to.x, z2: to.z, width: 1.5 }; }); },
    run(s, dt, c) {
      const r = s.rule, p = s.player, C = lay(s).coils ?? [];
      r.rest = r.rest.map((v) => Math.max(0, v - dt));
      if (p.dashing) C.forEach((q, i) => { if (r.rest[i] > 0 || dist(p, q) > 1.5) return; const to = small(s).sort((x, y) => dist(x, q) - dist(y, q)).slice(0, 3); if (!to.length) return; r.rest[i] = 5; for (const e of to) { emit(s, 'coilArc', { x: q.x, z: q.z, x2: e.x, z2: e.z }); e.stun = Math.max(e.stun, 1); hurt(s, e, e.maxHp * 0.24 * soft(e)); } });
      if (c.warnOn) { r._n++; r.set = r._n % 3; r.lanes = this.figure(s, r._n); emit(s, 'coilsHum', { x: mid(s).x, z: mid(s).z }); }
      if (c.began) {
        const b = bossOf(s, 'dynamo'), hit = b && r.lanes.some((l) => on(l, b.x, b.z, b.radius * 0.55));
        r._hit = new Set(); emit(s, 'coilsJump', { x: mid(s).x, z: mid(s).z }); strikeAll(s, (x, z, m) => r.lanes.some((l) => on(l, x, z, m * 0.5 - 0.1)), 0.4, 1.4, 1, (e) => { e._vy = 5; }); if (hit) openUp(s, b);
      }
      if (c.ended) r.lanes = [];
    },
  },

  // ---- the Control Room: half of the floor is about to be live. Tread on either switch, and it will be the other half.
  halves: {
    time: [8.6, 2.6, 3, 0.8],
    lay: (s, a, i, ang) => ({ switches: [-1, 1].map((k) => ({ x: a.x + Math.cos(ang) * a.radius * 0.66 * k, z: a.z + Math.sin(ang) * a.radius * 0.66 * k })) }),
    aim(s) { s.rule.lanes = []; s.rule._side ??= 1; s.rule._armed = true; },
    half(s) { const r = s.rule, a = mid(s), g = lay(s).ang, h = a.radius / 2, x = a.x - Math.sin(g) * h * r._side, z = a.z + Math.cos(g) * h * r._side, l = a.radius * 0.8; return [{ x: x - Math.cos(g) * l, z: z - Math.sin(g) * l, x2: x + Math.cos(g) * l, z2: z + Math.sin(g) * l, width: a.radius }]; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, W = lay(s).switches ?? [], by = W.findIndex((q) => dist(q, p) < SWITCH + 0.35);
      if (by < 0) r._armed = true;
      if (c.warnOn) { r._side = sideOf(s, p.x, p.z); r._armed = true; r.lanes = this.half(s); emit(s, 'halfWarns', { x: mid(s).x, z: mid(s).z }); }
      if (r.warn && by >= 0 && r._armed) { r._armed = false; r._side *= -1; r.lanes = this.half(s); r.pressed = by; emit(s, 'switchThrown', { x: W[by].x, z: W[by].z }); }
      if (c.began) {
        const b = bossOf(s, 'mainswitch'), hit = b && sideOf(s, b.x, b.z) === r._side && b.stun <= 0;
        r._hit = new Set(); emit(s, 'halfLive', { x: mid(s).x, z: mid(s).z }); strikeAll(s, (x, z) => sideOf(s, x, z) === r._side, 0.44, 1.5, 1, (e) => { e._vy = 6; });
        if (hit && s.boss?.trick) { const T = s.boss.trick; T._zaps = (T._zaps ?? 0) + 1; emit(s, 'trick', { x: b.x, z: b.z, n: T._zaps }); if (T._zaps >= 2) { T._zaps = 0; openUp(s, b); } }
      }
      if (c.ended) r.lanes = [];
    },
  },

  // ---- First Light: the stage goes dark a slice at a time. Reach the lamp in a dark slice, and it all comes back on.
  relight: {
    time: [5.2, 1.6, 1.5, 0.35],
    lay: () => ({}),
    aim(s) { const r = s.rule; r.lanes = []; r.out ??= Array(SLICES).fill(0); r._order ??= []; r._cold = 0; },
    slice(s, i) { const a = mid(s), arc = TAU / SLICES; return { x: a.x, z: a.z, facing: lay(s).ang + (i + 0.5) * arc, arc, radius: a.radius, i }; },
    lamp(s, i) { const a = mid(s), g = lay(s).ang + ((i + 0.5) / SLICES) * TAU; return { x: a.x + Math.sin(g) * a.radius * 0.76, z: a.z + Math.cos(g) * a.radius * 0.76 }; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, here = sliceAt(s, p.x, p.z);
      if (c.warnOn) {
        const lit = r.out.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0), want = [here, (here + 1) % SLICES, (here + SLICES - 1) % SLICES].filter((i) => lit.includes(i));
        const one = want.length && rand(s) < 0.7 ? want[Math.floor(rand(s) * want.length)] : lit[Math.floor(rand(s) * lit.length)]; r.set = [one]; r.lanes = [this.slice(s, one)]; emit(s, 'sliceFlickers', this.lamp(s, one));
      }
      if (c.began) {
        const i = r.set[0]; r._hit = new Set(); strikeAll(s, (x, z) => sliceAt(s, x, z) === i, 0.2, 0.8, 1); r.out[i] = 1; r._order.push(i); r.lanes = []; emit(s, 'sliceDark', this.lamp(s, i));
        if (r._order.length > 4) { const back = r._order.shift(); r.out[back] = 0; emit(s, 'sliceBack', this.lamp(s, back)); }
      }
      // It is cold in there.
      r._cold = r.out[here] && !p.dashing ? r._cold + dt : Math.max(0, r._cold - dt * 2); r.cold = clamp(r._cold / 1.5, 0, 1); if (r._cold > 1.5) { r._cold = 0.35; const a = mid(s); hitDoll(s, 1, p.x * 2 - a.x, p.z * 2 - a.z); }
      for (const i of [...r._order]) {
        const q = this.lamp(s, i); if (dist(p, q) > 1.7) continue;
        r.out[i] = 0; r._order.splice(r._order.indexOf(i), 1); r._cold = 0; emit(s, 'sliceLit', { ...q, i });
        const l = this.slice(s, i), b = bossOf(s, 'blackout');
        for (const e of awake(s)) if (inWedge(l, e.x, e.z, e.radius * 0.8 + 0.6)) { if (e._def.boss) continue; e.stun = Math.max(e.stun, 1.7); dropHazards(s, e.uid); hurt(s, e, e.maxHp * 0.5 * soft(e)); }
        if (b && inWedge(l, b.x, b.z, b.radius * 0.8)) openUp(s, b);
      }
    },
  },
};
