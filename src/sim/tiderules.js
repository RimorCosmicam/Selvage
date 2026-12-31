// What the eighteen places of The Tide do, from the High Street to the Plug. Same shape as laterules.js.
import { TAU, clearOf, angleDiff, clamp, dist, emit, rand, range, segDist } from './util.js';
import { openUp } from './tricks.js';
import { dropHazards, hitDoll, hurt, knock } from './combat.js';
import { strikeAll } from './rules.js';
import { inWedge } from './laterules.js';

const mid = (s) => s.layout.arenas[s.arena];
const lay = (s) => mid(s).lay ?? { ang: 0, off: 0 };
const soft = (e) => (e._def.heavy || e.elite ? 0.5 : 1);
const awake = (s) => [...s.enemies].filter((e) => e.spawnT <= 0 && e.hp > 0);
const small = (s) => awake(s).filter((e) => !e._def.boss && !e._pull);
const bossOf = (s, type) => (s.boss?.type === type ? s.enemies.find((e) => e.uid === s.boss.uid && e.spawnT <= 0 && e.hp > 0) : null);
const on = (l, x, z, m = 0) => segDist(x, z, l.x, l.z, l.x2, l.z2) < l.width / 2 + m;
const across = (a, ang, offs, width) => offs.map((k) => { const o = k * a.radius, h = Math.sqrt(a.radius ** 2 - o * o) - 0.2, ux = Math.cos(ang), uz = Math.sin(ang), x = a.x - uz * o, z = a.z + ux * o; return { x: x - ux * h, z: z - uz * h, x2: x + ux * h, z2: z + uz * h, width }; });
const ringOf = (a, ang, n, share, more) => Array.from({ length: n }, (_, k) => ({ x: a.x + Math.cos(ang + (k * TAU) / n) * a.radius * share, z: a.z + Math.sin(ang + (k * TAU) / n) * a.radius * share, ...more }));
const near = (L, p) => L.map((l, i) => ({ l, i, d: l.x2 === undefined ? dist(l, p) : segDist(p.x, p.z, l.x, l.z, l.x2, l.z2) })).sort((a, b) => a.d - b.d);
// The one nearest the hero more often than not, but not the same one all the time.
const choose = (s, L, n, bias = 0.7) => { const r = s.rule, q = near(L, s.player), first = q.length > 1 && (q[0].i === r._last ? rand(s) < 0.6 : rand(s) > bias) ? q[1].i : q[0].i; r._last = first; const rest = q.map((o) => o.i).filter((i) => i !== first), out = [first]; while (out.length < n && rest.length) out.push(rest.splice(Math.floor(rand(s) * rest.length), 1)[0]); return out; };
const within = (a, o, m) => { const dx = o.x - a.x, dz = o.z - a.z, d = Math.hypot(dx, dz); if (d > a.radius - m) { o.x = a.x + (dx / d) * (a.radius - m); o.z = a.z + (dz / d) * (a.radius - m); } };
/** Out of a circle, to its nearest edge. */
const keepOut = (o, c, r) => { const dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz) || 0.01; if (d >= r) return false; o.x = c.x + (dx / d) * r; o.z = c.z + (dz / d) * r; return true; };
const middle = (l) => ({ x: (l.x + l.x2) / 2, z: (l.z + l.z2) / 2 });

export const GAPS = [-0.46, 0, 0.46], GAP = 2.1, KELP = 2.7, BOARD = 2.35, GRATE = 2.35, WHEEL = 1.3, CORAL = 1.05, JELLY = 3.1, VENT = 2.05, LINK = 1.7;
/** Is the hero in the tall kelp, where nothing sees them? */
export const hidden = (s) => s.rule?.id === 'kelp' && s.fighting && (lay(s).patches ?? []).some((q) => dist(q, s.player) < q.radius);
export const quarterAt = (s, x, z) => { const a = mid(s); return Math.floor((((Math.atan2(x - a.x, z - a.z) - lay(s).ang) % TAU + TAU) % TAU) / TAU * 4) % 4; };

export const TIDERULES = {
  // ---- the High Street: a wave comes up the street, wall to wall but for one gap
  swell: {
    time: [8.6, 3, 1.6, 2.1],
    lay: () => ({}),
    aim(s) { const r = s.rule, g = lay(s).ang, a = mid(s); r.lanes = []; r.dx = Math.cos(g); r.dz = Math.sin(g); r.radius = a.radius; r.u = 0; r._gap ??= 1; },
    side(s, x, z) { const r = s.rule, a = mid(s); return -(x - a.x) * r.dz + (z - a.z) * r.dx; },
    run(s, dt, c) {
      const r = s.rule, a = mid(s), R = a.radius;
      if (c.warnOn) {
        // The gap is never far, and never quite where one stands.
        const o = this.side(s, s.player.x, s.player.z), q = GAPS.map((k, i) => ({ i, d: Math.abs(k * R - o) })).filter((v) => v.i !== r._gap).sort((x, y) => x.d - y.d); r._gap = q[0].i; r.gap = GAPS[r._gap] * R; r.radius = R;
        const strip = (from, to) => { const m = (from + to) / 2, x = a.x - r.dz * m, z = a.z + r.dx * m; return { x: x - r.dx * R, z: z - r.dz * R, x2: x + r.dx * R, z2: z + r.dz * R, width: to - from }; };
        r.lanes = [strip(-R, r.gap - GAP), strip(r.gap + GAP, R)].filter((l) => l.width > 0.5); emit(s, 'swellRises', { x: a.x - r.dx * R, z: a.z - r.dz * R });
      }
      if (c.began) { r._hit = new Set(); emit(s, 'swellBreaks', { x: a.x - r.dx * R * 0.6, z: a.z - r.dz * R * 0.6 }); }
      r.u = c.on ? clamp(c.t / 1.9, 0, 1) : 0;
      if (c.on && r.u < 1) {
        const at = -R - 1 + r.u * (2 * R + 2), b = bossOf(s, 'postbox'), meets = (x, z, m) => { const u = (x - a.x) * r.dx + (z - a.z) * r.dz; return u < at + 0.4 && u > at - 1.9 && Math.abs(this.side(s, x, z) - r.gap) > GAP - m * 0.4; };
        if (b && !r._hit.has(b.uid) && meets(b.x, b.z, 0) && Math.sin(b.facing) * r.dx + Math.cos(b.facing) * r.dz < -0.72) { r._hit.add(b.uid); openUp(s, b); }
        strikeAll(s, meets, 0.24, 1, 1, (e) => { knock(e, e.x - r.dx, e.z - r.dz, 15); e._vy = 5; });
      }
      if (c.ended) r.lanes = [];
    },
    field(s, x, z, doll, out) { const r = s.rule; if (!r.active || !doll) return; const u = (x - r.dx * 0 - mid(s).x) * r.dx + (z - mid(s).z) * r.dz, at = -r.radius - 1 + r.u * (2 * r.radius + 2); if (Math.abs(u - at) < 1.6 && Math.abs(this.side(s, x, z) - r.gap) > GAP) { out.x = r.dx * 7; out.z = r.dz * 7; } },
  },

  // ---- the Drowned School: three rows of desks, drifting. Dash into one and the whole row goes off.
  desks: {
    lay: (s, a, i, ang) => ({ rows: across(a, ang, [-0.5, 0, 0.5], 1.7) }),
    aim(s) { const R = lay(s).rows ?? []; s.rule.lanes = R.map((l, i) => { const n = Math.hypot(l.x2 - l.x, l.z2 - l.z); return { i, dx: (l.x2 - l.x) / n, dz: (l.z2 - l.z) / n, long: n, off: 0, v: 0, rest: 0, ph: i * 2.1, desks: [0.24, 0.5, 0.76].map(() => ({ x: 0, z: 0 })) }; }); this.put(s, 0); },
    put(s) { const R = lay(s).rows ?? [], T = s._ruleTime; for (const l of s.rule.lanes) { const q = R[l.i]; l.desks.forEach((d, k) => { const u = clamp(l.long * (0.24 + k * 0.26) + l.off + Math.sin(T * 0.7 + l.ph) * 1.7, 0.9, l.long - 0.9); d.x = q.x + l.dx * u; d.z = q.z + l.dz * u; }); } },
    run(s, dt) {
      const r = s.rule, p = s.player; if (!r.lanes.length) this.aim(s);
      for (const l of r.lanes) {
        l.rest = Math.max(0, l.rest - dt); l.off += l.v * dt; const far = l.long * 0.32;
        if (Math.abs(l.off) > far) { l.off = Math.sign(l.off) * far; if (l.v) emit(s, 'desksStop', { ...l.desks[1] }); l.v = 0; }
        if (!l.v) l.off += clamp(-l.off, -1.4 * dt, 1.4 * dt);
      }
      this.put(s);
      for (const l of r.lanes) for (const d of l.desks) {
        const close = dist(p, d) < 1.15;
        if (close && p.dashing && l.rest <= 0) { const w = s._dash.x * l.dx + s._dash.z * l.dz >= 0 ? 1 : -1; l.v = 15 * w; l.rest = 1.6; l._hit = new Set(); emit(s, 'desksGo', { x: d.x, z: d.z, dx: l.dx * w, dz: l.dz * w }); }
        else if (close && !p.dashing && !l.v) keepOut(p, d, 1.1);
        for (const e of awake(s)) {
          if (e._pull || dist(e, d) > e.radius + 0.75) continue;
          if (!l.v) { if (!e._def.boss && !(e._def.fly > 1)) keepOut(e, d, e.radius + 0.75); continue; }
          if (l._hit.has(e.uid)) continue; l._hit.add(e.uid); emit(s, 'deskHits', { x: e.x, z: e.z, uid: e.uid });
          if (e._def.boss) { hurt(s, e, e.maxHp * 0.025); continue; }
          const w = Math.sign(l.v); knock(e, e.x - l.dx * w, e.z - l.dz * w, 13); e._vy = 5; e.stun = Math.max(e.stun, 1.3); hurt(s, e, e.maxHp * 0.42 * soft(e));
        }
      }
    },
  },

  // ---- the Swimming Pool: four lanes, turn about. At the whistle they change direction, and the wall is hard.
  laps: {
    time: [9, 3.4, 1.7, 0.5], always: true,
    lay: (s, a, i, ang) => ({ lanes: across(a, ang, [-0.68, -0.23, 0.23, 0.68], a.radius * 0.45) }),
    aim(s) { s.rule.lanes = []; s.rule._way ??= 1; s.rule.dir = s.rule._way; },
    way: (s, i) => (i % 2 ? -1 : 1) * s.rule._way,
    laneAt(s, x, z) { const a = mid(s), g = lay(s).ang, o = (-(x - a.x) * Math.sin(g) + (z - a.z) * Math.cos(g)) / a.radius; return o < -0.455 ? 0 : o < 0 ? 1 : o < 0.455 ? 2 : 3; },
    ends(s) { const L = lay(s).lanes ?? []; return L.map((l, i) => { const w = this.way(s, i), n = Math.hypot(l.x2 - l.x, l.z2 - l.z), ux = ((l.x2 - l.x) / n) * w, uz = ((l.z2 - l.z) / n) * w, e = w > 0 ? { x: l.x2, z: l.z2 } : { x: l.x, z: l.z }; return { x: e.x - ux * 3.4, z: e.z - uz * 3.4, x2: e.x + ux * 1.5, z2: e.z + uz * 1.5, width: l.width, ux, uz }; }); },
    run(s, dt, c) {
      const r = s.rule;
      if (c.warnOn) { r.lanes = this.ends(s); emit(s, 'lapWhistle', { x: mid(s).x, z: mid(s).z }); }
      if (c.began) {
        const b = bossOf(s, 'deepend'), at = (x, z, m) => r.lanes.some((l) => Math.abs((x - l.x) * l.uz - (z - l.z) * l.ux) < l.width / 2 && (x - l.x) * l.ux + (z - l.z) * l.uz > -m * 0.3), got = b && at(b.x, b.z, 1);
        r._hit = new Set(); emit(s, 'lapTurn', { x: mid(s).x, z: mid(s).z }); strikeAll(s, at, 0.36, 1.3, 1, (e) => { e._vy = 5; knock(e, 2 * e.x - mid(s).x, 2 * e.z - mid(s).z, 9); }); if (got) openUp(s, b); r._way *= -1; r.dir = r._way;
      }
      if (c.ended) r.lanes = [];
    },
    field(s, x, z, doll, out) { if (!s.fighting) return; const g = lay(s).ang, w = this.way(s, this.laneAt(s, x, z)), v = (s.rule.warn ? 1.25 : 1) * (doll ? 1.9 : 3); out.x = Math.cos(g) * w * v; out.z = Math.sin(g) * w * v; },
  },

  // ---- the Kelp Park: nothing sees you in there. Now and then one of them closes its hand.
  kelp: {
    time: [8.4, 3, 1.6, 0.9], always: true,
    lay: (s, a, i, ang) => ({ patches: ringOf(a, ang, 5, 0.56, { radius: KELP }) }),
    aim(s) { s.rule.lanes = []; s.rule._seen = { x: s.player.x, z: s.player.z, vx: 0, vz: 0 }; s.rule.hid = false; },
    /** They go and look where they saw you last. */
    lure(s, e) { return s.rule.hid && dist(e, s.player) > 2.6 ? s.rule._seen : null; },
    run(s, dt, c) {
      const r = s.rule, L = lay(s).patches ?? [], was = r.hid; r.hid = hidden(s);
      if (!r.hid) { r._seen = { x: s.player.x, z: s.player.z, vx: 0, vz: 0 }; } else if (!was) emit(s, 'hides', { x: s.player.x, z: s.player.z });
      if (c.warnOn) { r.set = choose(s, L, s._depth > 2 ? 2 : 1, 0.75); r.lanes = r.set.map((i) => L[i]); }
      if (c.began) { r._hit = new Set(); emit(s, 'kelpCloses', { ...r.lanes[0] }); strikeAll(s, (x, z, m) => r.lanes.some((l) => Math.hypot(x - l.x, z - l.z) < l.radius + m * 0.3), 0.36, 1.9, 1, (e) => { e._stuck = Math.max(e._stuck || 0, 2.4); }); }
      if (c.ended) r.lanes = [];
    },
  },

  // ---- the Pier: boards break, and then there is a hole
  planks: {
    time: [9.4, 3, 1.6, 4],
    lay: (s, a, i, ang) => ({ boards: [{ x: a.x, z: a.z, radius: BOARD }, ...ringOf(a, ang, 6, 0.62, { radius: BOARD })] }),
    aim(s) { s.rule.lanes = []; s.rule.holes = []; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, L = lay(s).boards ?? [], a = mid(s);
      const fall = (e, l) => { const g = Math.atan2(e.x - l.x, e.z - l.z) || rand(s) * TAU; e.x = l.x + Math.sin(g) * (l.radius + e.radius + 0.3); e.z = l.z + Math.cos(g) * (l.radius + e.radius + 0.3); within(a, e, e.radius); e._vy = 7; e.stun = Math.max(e.stun, 1.7); e._wetAt = s.time + 2; dropHazards(s, e.uid); emit(s, 'fallsIn', { x: l.x, z: l.z, uid: e.uid }); hurt(s, e, e.maxHp * 0.42 * soft(e)); };
      if (c.warnOn) { r.set = choose(s, L, s._depth > 1.8 ? 3 : 2); r.lanes = r.set.map((i) => L[i]); emit(s, 'boardsCreak', { ...r.lanes[0] }); }
      if (c.began) {
        r.holes = r.lanes; r.lanes = []; emit(s, 'boardsBreak', { ...r.holes[0] });
        for (const l of r.holes) { for (const e of small(s)) if (dist(e, l) < l.radius && !(e._def.fly > 1)) fall(e, l); if (dist(p, l) < l.radius - 0.15 && !p.dashing) { hitDoll(s, 1, l.x, l.z); keepOut(p, l, l.radius + 0.5); within(a, p, 0.5); emit(s, 'fallsIn', { x: l.x, z: l.z, uid: 0 }); } }
      }
      if (c.on) for (const l of r.holes) {
        if (!p.dashing && !p.zipping) keepOut(p, l, l.radius + 0.15);
        for (const e of small(s)) { if (e._def.fly > 1 || e.y > 1.5) continue; const thrown = Math.hypot(e._kx, e._kz) > 3 && (e._wetAt ?? 0) < s.time; if (thrown && dist(e, l) < l.radius) fall(e, l); else keepOut(e, l, l.radius + (thrown ? 0 : 0.15)); }
      }
      if (c.ended) { emit(s, 'boardsBack', { ...(r.holes[0] ?? a) }); r.holes = []; }
    },
  },

  // ---- the Ferry: the deck tips, and the barrels come down it
  deckroll: {
    time: [7.2, 2.6, 1.6, 2.2],
    lay: (s, a, i, ang) => ({ rails: across(a, ang, [-0.54, 0, 0.54], 2.1) }),
    aim(s) { s.rule.lanes = []; s.rule._way ??= 1; s.rule.casks = []; s.rule.u = 0; },
    run(s, dt, c) {
      const r = s.rule, L = lay(s).rails ?? [];
      if (c.warnOn) { r._way *= -1; r.set = choose(s, L, s._depth > 1.6 ? 2 : 1); r.lanes = r.set.map((i) => L[i]); r.dx = r._way * Math.cos(lay(s).ang); r.dz = r._way * Math.sin(lay(s).ang); emit(s, 'deckTips', { x: mid(s).x, z: mid(s).z }); }
      r.u += clamp((r.warn || c.on ? r._way : 0) - r.u, -1.6 * dt, 1.6 * dt); // how far it leans, for whoever draws it
      if (c.began) { r._hit = new Set(); emit(s, 'casksRoll', { ...middle(r.lanes[0]) }); }
      r.casks = c.on ? r.lanes.flatMap((l, k) => { const q = clamp((c.t - k * 0.25) / 1.55, 0, 1), u = r._way > 0 ? q : 1 - q; return q <= 0 || q >= 1 ? [] : [{ x: l.x + (l.x2 - l.x) * u, z: l.z + (l.z2 - l.z) * u, i: k }]; }) : [];
      for (const q of r.casks) strikeAll(s, (x, z, m) => Math.hypot(x - q.x, z - q.z) < 1.25 + m * 0.6, 0.4, 1.4, 1, (e) => { knock(e, e.x - r.dx, e.z - r.dz, 13); e._vy = 5; });
      if (c.ended) r.lanes = [];
    },
    field(s, x, z, doll, out) { const r = s.rule; if (r.active) { const v = doll ? 1.4 : 2.4; out.x = r.dx * v; out.z = r.dz * v; } },
  },

  // ---- the Bandstand: bubbles come up through the gratings. One of them is a good place to be.
  bubbles: {
    time: [8.4, 2.8, 1.6, 2.4],
    lay: (s, a, i, ang) => ({ grates: ringOf(a, ang, 4, 0.52, { radius: GRATE }) }),
    aim(s) { s.rule.lanes = []; s.rule.safe = null; s.rule.u = 0; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, L = lay(s).grates ?? [];
      if (c.warnOn) { r.set = choose(s, L, s._depth > 2.4 ? 3 : 2, 0.8); r.lanes = r.set.map((i) => L[i]); const o = near(L, p).find((q) => !r.set.includes(q.i)); r.safe = o ? o.l : null; emit(s, 'gratesGurgle', { ...r.lanes[0] }); }
      r.u = c.on ? clamp(c.t / 1.7, 0, 1) : 0;
      if (c.began) { r._popped = false; r._up = new Set(); emit(s, 'bubblesRise', { ...r.lanes[0] }); }
      if (r.safe && (r.warn || c.on) && dist(p, r.safe) < r.safe.radius) { if (!r._in) emit(s, 'inBubble', { x: p.x, z: p.z }); r._in = true; p.invuln = Math.max(p.invuln, 0.12); } else r._in = false;
      if (c.on && !r._popped) for (const e of small(s)) { const l = r.lanes.find((q) => dist(q, e) < q.radius + e.radius * 0.3); if (!l) continue; if (!r._up.has(e.uid)) { r._up.add(e.uid); dropHazards(s, e.uid); } e.stun = Math.max(e.stun, 0.3); e._vy = 0; e.y = Math.max(e.y, r.u * 2.6); }
      if (c.on && c.t > 1.7 && !r._popped) {
        r._popped = true; r._hit = new Set(); const b = bossOf(s, 'tuba'), got = b && r.lanes.some((l) => dist(l, b) < l.radius + b.radius * 0.4);
        emit(s, 'bubblesBurst', { ...r.lanes[0], n: r.lanes.length }); strikeAll(s, (x, z, m) => r.lanes.some((l) => Math.hypot(x - l.x, z - l.z) < l.radius + m * 0.4), 0.44, 1.3, 1, (e) => { e._vy = -2; }); if (got) openUp(s, b); r.lanes = []; r.safe = null;
      }
      if (c.ended) { r.lanes = []; r.safe = null; }
    },
  },

  // ---- the Aquarium: a pane cracks, and then the whole tank comes across
  panes: {
    time: [8.6, 2.8, 1.8, 1.1],
    lay: (s, a, i, ang, ways) => ({ panes: clearOf(a, ways, Array.from({ length: 6 }, (_, k) => ang + (k * TAU) / 6), 4.4).map((g, k) => { const t = g + Math.PI + (k % 2 ? 0.22 : -0.22), x = a.x + Math.cos(g) * a.radius, z = a.z + Math.sin(g) * a.radius, l = 2 * a.radius * Math.cos(0.22); return { x, z, x2: x + Math.cos(t) * l, z2: z + Math.sin(t) * l, width: 4, g }; }) }),
    aim(s) { s.rule.lanes = []; s.rule.u = 0; },
    run(s, dt, c) {
      const r = s.rule, L = lay(s).panes ?? [];
      if (c.warnOn) { r.set = choose(s, L, s._depth > 2.6 ? 2 : 1); r.lanes = r.set.map((i) => L[i]); emit(s, 'glassCracks', { x: r.lanes[0].x, z: r.lanes[0].z }); }
      r.u = c.on ? clamp(c.t / 0.8, 0, 1) : 0;
      if (c.began) { r._hit = new Set(); emit(s, 'glassGives', { x: r.lanes[0].x, z: r.lanes[0].z }); }
      if (c.on && c.t < 0.9) strikeAll(s, (x, z, m) => r.lanes.some((l) => on(l, x, z, m * 0.4) && Math.hypot(x - l.x, z - l.z) < r.u * Math.hypot(l.x2 - l.x, l.z2 - l.z) + 1), 0.34, 1.3, 1, (e) => { const l = near(r.lanes, e)[0].l; knock(e, e.x - (l.x2 - l.x), e.z - (l.z2 - l.z), 18); e._vy = 4; });
      if (c.ended) r.lanes = [];
    },
  },

  // ---- the Submarine: four rooms. One floods; the wheel makes it the room across.
  bulkheads: {
    time: [9, 2.8, 3, 1.6],
    lay: () => ({}),
    aim(s) { s.rule.lanes = []; s.rule._armed = true; s.rule.u = 0; s.rule.turn ??= 0; },
    room(s, i) { const a = mid(s); return { x: a.x, z: a.z, facing: lay(s).ang + (i + 0.5) * TAU / 4, arc: TAU / 4, radius: a.radius, i }; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, a = mid(s), by = dist(p, a) < WHEEL + 0.4;
      if (!by) r._armed = true;
      if (c.warnOn) { const i = quarterAt(s, p.x, p.z); r.set = [i]; r.lanes = [this.room(s, i)]; r._armed = !by; emit(s, 'roomLeaks', { x: a.x, z: a.z }); }
      if (r.warn && by && r._armed) { r._armed = false; r.turn++; r.set = [(r.set[0] + 2) % 4]; r.lanes = [this.room(s, r.set[0])]; emit(s, 'wheelTurns', { x: a.x, z: a.z }); }
      if (c.began) {
        const l = r.lanes[0], b = bossOf(s, 'periscope'), got = b && inWedge(l, b.x, b.z, 0.3); r._hit = new Set(); emit(s, 'roomFloods', { x: a.x + Math.sin(l.facing) * a.radius * 0.5, z: a.z + Math.cos(l.facing) * a.radius * 0.5 });
        strikeAll(s, (x, z) => inWedge(l, x, z, -0.15) && Math.hypot(x - a.x, z - a.z) > 1, 0.42, 1.6, 1, (e) => { e._vy = 6; }); if (got) openUp(s, b);
      }
      r.u = c.on ? clamp(c.t / 0.3, 0, 1) * clamp((1.6 - c.t) / 0.5, 0, 1) : 0;
      if (c.on) for (const e of small(s)) if (inWedge(r.lanes[0], e.x, e.z)) { e.y = Math.max(e.y, r.u * 0.8); e._vy = 0; }
      if (c.ended) r.lanes = [];
    },
    field(s, x, z, doll, out) { const r = s.rule; if (r.active && r.lanes[0] && inWedge(r.lanes[0], x, z)) out.slow = doll ? 0.75 : 0.5; },
  },

  // ---- the Coral Station: coral grows along the platforms. It stops everything, except somebody in a hurry.
  coral: {
    time: [11.5, 3.2, 1.6, 6],
    lay: (s, a, i, ang) => ({ beds: across(a, ang, [-0.34, 0.34], 2) }),
    aim(s) { s.rule.lanes = []; s.rule.blocks = []; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, L = lay(s).beds ?? [];
      if (c.warnOn) { r.set = choose(s, L, s._depth > 3 && rand(s) < 0.5 ? 2 : 1); r.lanes = r.set.map((i) => L[i]); emit(s, 'coralStirs', { ...middle(r.lanes[0]) }); }
      if (c.began) {
        r._hit = new Set(); emit(s, 'coralGrows', { ...middle(r.lanes[0]) }); strikeAll(s, (x, z, m) => r.lanes.some((l) => on(l, x, z, m * 0.3)), 0.28, 1.1, 1, (e) => { e._vy = 6; });
        r.blocks = r.lanes.flatMap((l) => { const n = Math.round(Math.hypot(l.x2 - l.x, l.z2 - l.z) / 2), out = []; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; out.push({ x: l.x + (l.x2 - l.x) * u, z: l.z + (l.z2 - l.z) * u, r: CORAL, id: `${Math.round(l.x)}.${i}`, k: i }); } return out; }); r.lanes = [];
      }
      if (c.on) for (const q of [...r.blocks]) {
        if (p.dashing && dist(p, q) < q.r + 0.75) {
          r.blocks.splice(r.blocks.indexOf(q), 1); const g = Math.atan2(s._dash.x, s._dash.z), b = bossOf(s, 'latetrain'), hit = (e) => dist(e, q) < 5.6 + e.radius && Math.abs(angleDiff(Math.atan2(e.x - q.x, e.z - q.z), g)) < 0.75; emit(s, 'coralBreaks', { x: q.x, z: q.z, dx: Math.sin(g), dz: Math.cos(g), id: q.id });
          for (const e of small(s)) if (hit(e)) { knock(e, q.x, q.z, 9); e.stun = Math.max(e.stun, 1); hurt(s, e, e.maxHp * 0.36 * soft(e)); } if (b && hit(b)) openUp(s, b); continue;
        }
        if (!p.dashing && !p.zipping) keepOut(p, q, q.r + 0.4);
        for (const e of small(s)) if (!(e._def.fly > 1) && e.y < 1.4 && keepOut(e, q, q.r + e.radius * 0.8) && e._st === 'act' && (e._bonk ?? 0) < s.time) { e._bonk = s.time + 1.5; e.stun = Math.max(e.stun, 1.2); dropHazards(s, e.uid); emit(s, 'intoSide', { x: e.x, z: e.z, uid: e.uid }); hurt(s, e, e.maxHp * 0.16 * soft(e)); }
      }
      if (c.ended) { r.blocks = []; r.lanes = []; emit(s, 'coralCrumbles', { x: mid(s).x, z: mid(s).z }); }
    },
  },

  // ---- the Sunken Library: every book there is goes round, and then shuts
  pageturn: {
    time: [10.4, 3.2, 1.2, 3.6],
    lay: () => ({}),
    aim(s) { const r = s.rule, a = mid(s); r.lanes = []; r.x = a.x; r.z = a.z; r.u = 0; r._way ??= 1; },
    run(s, dt, c) {
      const r = s.rule, a = mid(s);
      if (c.warnOn) { r._way *= -1; r.dir = r._way; emit(s, 'booksStir', { x: a.x, z: a.z }); }
      r.u = c.on ? clamp(c.t / 0.8, 0, 1) * clamp((3.1 - c.t) / 0.3, 0, 1) : 0;
      if (c.began) { r._shut = false; emit(s, 'booksTurn', { x: a.x, z: a.z }); }
      if (c.on && !r._shut) {
        for (const e of small(s)) { const x = e.x - a.x, z = e.z - a.z, d = Math.hypot(x, z) || 1, v = 6 * r.u * soft(e) * dt; e.x += (-(x / d) * Math.min(d, v) + (z / d) * v * 0.8 * r._way); e.z += (-(z / d) * Math.min(d, v) - (x / d) * v * 0.8 * r._way); }
        if (c.t > 1.4 && !r.lanes.length) r.lanes = [{ x: a.x, z: a.z, radius: 3.7 }]; r.hot = clamp((c.t - 1.4) / 1.7, 0, 1);
        if (c.t >= 3.1) { const b = bossOf(s, 'overdue'), got = b && dist(b, a) < 3.7 + b.radius * 0.4; r._shut = true; r.hot = 0; r._hit = new Set(); emit(s, 'booksShut', { x: a.x, z: a.z, radius: 3.7 }); strikeAll(s, (x, z, m) => Math.hypot(x - a.x, z - a.z) < 3.7 + m * 0.4, 0.5, 1.6, 1, (e) => { e.anim = 'flat'; }); if (got) openUp(s, b); r.lanes = []; }
      }
      if (c.ended) { r.lanes = []; r.hot = 0; }
    },
    field(s, x, z, doll, out) { const r = s.rule; if (!doll || !r.active || !r.u) return; const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz) || 1, v = 2.7 * r.u * Math.min(1, d / 2); out.x = -(dx / d) * v + (dz / d) * v * 0.9 * r._way; out.z = -(dz / d) * v - (dx / d) * v * 0.9 * r._way; },
  },

  // ---- the Whale: in, and out
  gulp: {
    time: [9.4, 3, 1.4, 3.2],
    lay: (s, a, i, ang) => ({ spine: across(a, ang, [0], 3.8) }),
    aim(s) { const r = s.rule, g = lay(s).ang; r.lanes = []; r.dx = Math.cos(g); r.dz = Math.sin(g); r.u = 0; r._spout = false; },
    run(s, dt, c) {
      const r = s.rule, a = mid(s);
      if (c.warnOn) { r.lanes = lay(s).spine ?? []; emit(s, 'whaleIn', { x: a.x - r.dx * 6, z: a.z - r.dz * 6 }); }
      if (c.began) { r._spout = false; }
      r.u = c.on ? (c.t < 1.3 ? -clamp(c.t / 0.4, 0, 1) : c.t > 1.5 ? clamp((3.2 - c.t) / 0.6, 0, 1) : 0) : 0; // less than nought: in
      if (c.on) for (const e of small(s)) { const v = 6.5 * r.u * soft(e) * dt; e.x += r.dx * v; e.z += r.dz * v; }
      if (c.on) r.hot = r._spout ? 0 : clamp(c.t / 1.5, 0, 1);
      if (c.on && c.t >= 1.5 && !r._spout) { r._spout = true; r._hit = new Set(); emit(s, 'whaleOut', { x: a.x, z: a.z }); strikeAll(s, (x, z, m) => r.lanes.some((l) => on(l, x, z, m * 0.4)), 0.42, 1.5, 1, (e) => { e._vy = 9; }); r.lanes = []; }
      if (c.ended) { r.lanes = []; r.hot = 0; }
    },
    field(s, x, z, doll, out) { const r = s.rule; if (doll && r.active) { out.x = r.dx * r.u * 3.4; out.z = r.dz * r.u * 3.4; } },
  },

  // ---- the Bone Reef: four pairs of ribs; two of them close
  ribs: {
    time: [7.2, 2.6, 1.6, 0.9],
    lay: (s, a, i, ang) => ({ pairs: across(a, ang, [-0.66, -0.22, 0.22, 0.66], 2.7) }),
    aim(s) { s.rule.lanes = []; s.rule.u = 0; },
    run(s, dt, c) {
      const r = s.rule, L = lay(s).pairs ?? [];
      if (c.warnOn) { const [i] = choose(s, L, 1), j = (i + 2) % 4; r.set = [i, j]; r.lanes = r.set.map((k) => L[k]); emit(s, 'ribsCreak', { ...middle(r.lanes[0]) }); }
      if (c.began) { const b = bossOf(s, 'oldjaw'), got = b && r.lanes.some((l) => on(l, b.x, b.z, b.radius * 0.35)); r._hit = new Set(); emit(s, 'ribsClose', { ...middle(r.lanes[0]) }); strikeAll(s, (x, z, m) => r.lanes.some((l) => on(l, x, z, m * 0.35)), 0.46, 1.6, 1, (e) => { e.anim = 'flat'; }); if (got) openUp(s, b); }
      r.u = c.on ? clamp((0.9 - c.t) / 0.5, 0, 1) : 0;
      if (c.ended) r.lanes = [];
    },
  },

  // ---- the Wreck: six cannons round the deck, and somebody has lit the fuses
  cannons: {
    time: [8, 2.6, 2.4, 0.6],
    lay: (s, a, i, ang, ways) => ({ guns: clearOf(a, ways, Array.from({ length: 6 }, (_, k) => ang + (k * TAU) / 6), 3.6).map((g, k) => { const t = g + Math.PI + 0.3, x = a.x + Math.cos(g) * (a.radius - 0.4), z = a.z + Math.sin(g) * (a.radius - 0.4), l = 2 * (a.radius - 0.4) * Math.cos(0.3); return { x, z, x2: x + Math.cos(t) * l, z2: z + Math.sin(t) * l, width: 2.1, i: k, fx: a.x + Math.cos(g + 0.2) * (a.radius - 1.7), fz: a.z + Math.sin(g + 0.2) * (a.radius - 1.7) }; }) }),
    aim(s) { s.rule.lanes = []; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, L = lay(s).guns ?? [];
      if (c.warnOn) { r.lanes = choose(s, L, s._depth > 2.6 ? 3 : 2).map((i) => L[i]); emit(s, 'fusesLit', { x: r.lanes[0].x, z: r.lanes[0].z }); }
      if (r.warn) for (const l of [...r.lanes]) if (Math.hypot(p.x - l.fx, p.z - l.fz) < 1.45) { r.lanes.splice(r.lanes.indexOf(l), 1); emit(s, 'fuseOut', { x: l.fx, z: l.fz }); }
      if (c.began && r.lanes.length) { r._hit = new Set(); emit(s, 'cannonsFire', { x: r.lanes[0].x, z: r.lanes[0].z, lines: r.lanes }); strikeAll(s, (x, z, m) => r.lanes.some((l) => on(l, x, z, m * 0.4)), 0.54, 1.5, 1, (e) => { const l = near(r.lanes, e)[0].l; knock(e, l.x, l.z, 14); e._vy = 5; }); }
      if (c.ended) r.lanes = [];
    },
  },

  // ---- the Lantern Field: five great jellyfish. They glow, and then they sting.
  jellies: {
    time: [7.4, 2.6, 1.7, 0.5],
    lay: (s, a, i, ang) => ({ jellies: ringOf(a, ang, 5, 0.55, { radius: JELLY }) }),
    aim(s) { s.rule.lanes = []; s.rule.rest ??= [0, 0, 0, 0, 0]; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, L = lay(s).jellies ?? []; r.rest = r.rest.map((v) => Math.max(0, v - dt));
      if (p.dashing) L.forEach((q, i) => {
        if (r.rest[i] > 0 || dist(p, q) > 1.7) return; r.rest[i] = 5; const to = small(s).filter((e) => dist(e, q) < 6).sort((x, y) => dist(x, q) - dist(y, q)).slice(0, 5); emit(s, 'jellyStirs', { x: q.x, z: q.z, i, to: to.map((e) => ({ x: e.x, z: e.z })) });
        for (const e of to) { e.stun = Math.max(e.stun, 1.1); hurt(s, e, e.maxHp * 0.28 * soft(e)); }
      });
      if (c.warnOn) { r.set = choose(s, L, s._depth > 2.6 ? 3 : 2); r.lanes = r.set.map((i) => L[i]); emit(s, 'jelliesGlow', { ...r.lanes[0] }); }
      if (c.began) { r._hit = new Set(); emit(s, 'jelliesSting', { ...r.lanes[0] }); strikeAll(s, (x, z, m) => r.lanes.some((l) => Math.hypot(x - l.x, z - l.z) < l.radius + m * 0.4), 0.42, 1.5, 1, (e) => { e._vy = 5; }); }
      if (c.ended) r.lanes = [];
    },
  },

  // ---- the Trench: it leans in from every side
  pressure: {
    time: [10.6, 3.2, 1.8, 3.2],
    lay: (s, a, i, ang) => ({ safe: a.radius * 0.56, rim: ringOf(a, ang, 10, 0.81, { radius: a.radius * 0.24 }) }),
    aim(s) { s.rule.lanes = []; s.rule.u = 0; s.rule.radius = lay(s).safe ?? 8; s.rule.x = mid(s).x; s.rule.z = mid(s).z; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, a = mid(s), out = (x, z, m) => Math.hypot(x - a.x, z - a.z) > r.radius - m * 0.3;
      if (c.warnOn) { r.lanes = lay(s).rim ?? []; emit(s, 'depthGroans', { x: a.x, z: a.z }); }
      r.u += clamp((c.on && c.t < 2.7 ? 1 : 0) - r.u, -2.6 * dt, 5 * dt); // how far in it has come
      if (c.began) { const b = bossOf(s, 'theweight'), got = b && out(b.x, b.z, 0); r._hit = new Set(); r._crush = s.time + 1.1; emit(s, 'depthCloses', { x: a.x, z: a.z }); strikeAll(s, out, 0.36, 1.6, 1, (e) => { knock(e, 2 * e.x - a.x, 2 * e.z - a.z, 6); e.anim = 'flat'; }); if (got) openUp(s, b); }
      if (c.on && c.t < 2.7) {
        if (s.time > r._crush) { r._crush = s.time + 0.9; if (out(p.x, p.z, 0) && !p.dashing) hitDoll(s, 1, 2 * p.x - a.x, 2 * p.z - a.z); for (const e of small(s)) if (out(e.x, e.z, 0)) hurt(s, e, e.maxHp * 0.12 * soft(e)); }
      } else if (c.on && r.lanes.length) { r.lanes = []; emit(s, 'depthLetsGo', { x: a.x, z: a.z }); }
      if (c.ended) r.lanes = [];
    },
  },

  // ---- the Vents: they smoke, and then they go up, one after another
  geysers: {
    time: [8.8, 2.8, 1.6, 2.1],
    lay: (s, a, i, ang) => ({ vents: [{ x: a.x, z: a.z, radius: VENT }, ...ringOf(a, ang, 6, 0.6, { radius: VENT })] }),
    aim(s) { s.rule.lanes = []; s.rule._from ??= 0; },
    run(s, dt, c) {
      const r = s.rule, L = lay(s).vents ?? [];
      if (c.warnOn) { const from = near(L.slice(1), s.player)[0].i, w = rand(s) < 0.5 ? 1 : -1, n = s._depth > 3 ? 4 : 3; r.set = Array.from({ length: n }, (_, k) => 1 + ((from + w * k + 12) % 6)); if (rand(s) < 0.6) r.set.push(0); r.lanes = r.set.map((i, k) => ({ ...L[i], i, at: k * 0.36 })); emit(s, 'ventsSmoke', { ...r.lanes[0] }); }
      if (c.on) for (const l of [...r.lanes]) if (c.t >= l.at) {
        const b = bossOf(s, 'smoker'), got = b && dist(b, l) < l.radius + b.radius * 0.35; r.lanes.splice(r.lanes.indexOf(l), 1); r._hit = new Set(); emit(s, 'ventBlows', { x: l.x, z: l.z, i: l.i }); strikeAll(s, (x, z, m) => Math.hypot(x - l.x, z - l.z) < l.radius + m * 0.4, 0.44, 1.5, 1, (e) => { e._vy = 11; }); if (got) openUp(s, b);
      }
      if (c.ended) r.lanes = [];
    },
  },

  // ---- the Plug: everything there is runs to the middle. The chain holds.
  drain: {
    time: [10.6, 3.6, 1.6, 3.4],
    lay: (s, a, i, ang) => ({ links: ringOf(a, ang, 5, 0.6, { radius: LINK }) }),
    aim(s) { const r = s.rule, a = mid(s); r.lanes = []; r.x = a.x; r.z = a.z; r.u = 0; r.held = false; },
    run(s, dt, c) {
      const r = s.rule, p = s.player, a = mid(s), L = lay(s).links ?? [], was = r.held;
      if (c.warnOn) { r.lanes = [{ x: a.x, z: a.z, radius: 3.2 }]; emit(s, 'drainGurgles', { x: a.x, z: a.z }); }
      if (c.began) { r._hit = new Set(); emit(s, 'drainOpens', { x: a.x, z: a.z }); }
      r.u = c.on ? clamp(c.t / 0.5, 0, 1) * clamp((3.4 - c.t) / 0.5, 0, 1) : 0;
      r.held = !!(r.u && L.some((l) => dist(l, p) < l.radius)); if (r.held && !was) emit(s, 'holdsOn', { x: p.x, z: p.z });
      if (c.on && c.t < 3.1) {
        for (const e of small(s)) { const x = e.x - a.x, z = e.z - a.z, d = Math.hypot(x, z) || 1, v = 7 * r.u * soft(e) * dt; e.x += -(x / d) * Math.min(v, d) + (z / d) * v * 0.6; e.z += -(z / d) * Math.min(v, d) - (x / d) * v * 0.6; }
        strikeAll(s, (x, z, m) => Math.hypot(x - a.x, z - a.z) < (m > 0.45 ? 2.2 : 2.9), 0.45, 1.6, 1, (e) => { e._vy = 7; });
      } else if (c.on) r.lanes = [];
      if (c.ended) r.lanes = [];
    },
    field(s, x, z, doll, out) { const r = s.rule; if (!doll || !r.active || r.held) return; const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz) || 1, v = 4.3 * r.u; out.x = -(dx / d) * v + (dz / d) * v * 0.55; out.z = -(dz / d) * v - (dx / d) * v * 0.55; },
  },
};
