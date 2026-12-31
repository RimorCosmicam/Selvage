// Auto attack: aims and uses the main button for the player, who still walks, dashes and chooses the second button.
// Changes the input it is given. Pressing the main button by hand takes over at once.
import { NEEDLES } from './defs.js';
import { dist } from './util.js';

function crowd(list, at, far, r) {
  let best = null, top = 0;
  for (const e of list) {
    if (dist(e, at) > far) continue;
    const near = list.filter((q) => dist(q, e) < r), v = near.length + (e._def.boss ? 1 : 0) - dist(e, at) * 0.08;
    if (v > top) { top = v; best = { x: near.reduce((n, q) => n + q.x, 0) / near.length, z: near.reduce((n, q) => n + q.z, 0) / near.length }; }
  }
  return best;
}

export function autoAttack(s, input, dt) {
  const A = (s._auto ??= { t: 0 });
  if (s.lesson || !s.fighting || input.throw) { A.t = 0; return input; }
  const p = s.player, k = s.kit, T = NEEDLES[s.needleId], foes = s.enemies.filter((e) => e.spawnT <= 0 && e.hp > 0 && !e.puppet && !e.held && !e.stuck);
  const near = foes.reduce((b, e) => (!b || dist(e, p) < dist(b, p) ? e : b), null);
  const at = (o) => { const x = o.x - p.x, z = o.z - p.z, l = Math.hypot(x, z) || 1; input.ax = x / l; input.az = z / l; input.ad = l; };
  // The second button goes where the player points.
  if (input.pull && s.kitId !== 'roll' && s.kitId !== 'burrow') { input.throw = s.kitId === 'swing' && !!k.held; return input; }
  if (!near) { input.throw = !!k?.rolling && k.breath > 0.9; return input; }
  const dt0 = dt;
  switch (s.kitId) {
    case 'sew': {
      // The line that passes through the most things not yet on the thread.
      const full = s.thread.ids.length >= s.thread.max;
      const props = s.props.filter((q) => q._arena === s.arena && !q.stitched && !full && dist(q, p) < 12.5), worth = (q) => (q.kind === 'button' ? (s.thread.ids.length ? 0.6 : 0.1) : q.kind ? 0.8 : q.stitched && !full ? 0.15 : 1);
      let best = null, top = 0;
      for (const e of [...foes, ...props]) {
        const d = dist(e, p); if (d > 12.5) continue;
        const ux = (e.x - p.x) / (d || 1), uz = (e.z - p.z) / (d || 1);
        let v = -d * 0.05;
        for (const q of [...foes, ...props]) { const u = (q.x - p.x) * ux + (q.z - p.z) * uz; if (u > 0 && u < 13 && Math.abs((q.x - p.x) * uz - (q.z - p.z) * ux) < q.radius + 0.35) v += worth(q); }
        if (v > top) { top = v; best = e; }
      }
      if (best) { at({ x: best.x + (best.vx || 0) * 0.2, z: best.z + (best.vz || 0) * 0.2 }); input.throw = true; }
      break;
    }
    case 'fold': {
      const c = crowd(foes, p, 9, 3.2);
      if (!c) break;
      at(c);
      input.throw = k.cd <= 0 && !(k.charging && (k.charge > 0.95 || dist(near, p) < 1.6));
      break;
    }
    case 'beam': {
      // Stay on whatever is hottest and in reach; let the oil run back once it is gone.
      const far = T.range + 1, hot = foes.filter((e) => dist(e, p) < far).sort((a, b) => (b.heat || 0) * 6 - dist(b, p) - (a.heat || 0) * 6 + dist(a, p))[0];
      at(hot ?? near); A.dry = k.dim || (A.dry && k.oil < 0.55);
      input.throw = !!hot && !A.dry;
      break;
    }
    case 'guard': {
      // Face whoever is about to strike, and answer once enough has been blocked.
      const next = foes.filter((e) => e._st === 'wind' || e._st === 'act').sort((a, b) => dist(a, p) - dist(b, p))[0];
      at(k.up && !next ? crowd(foes, p, 9, 2.5) ?? near : next && dist(next, p) < 7 ? next : near);
      const ready = k.charge > 0.8 || (k.charge > 0.42 && !(next && dist(next, p) < 6));
      input.throw = !(k.up && ready && dist(near, p) < T.range + (T.lunge || 0) * k.charge + near.radius);
      break;
    }
    case 'tilt': {
      // Send the ball at the thickest crowd; then swing the floor back, again and again.
      const c = crowd(foes, p, 16, 3) ?? near, b = k.balls[0], from = b ?? p;
      A.t += dt;
      if (A.t > 1.4 || (k._hit && A.t > 0.85) || !A.go) {
        const l = Math.hypot(c.x - from.x, c.z - from.z) || 1, x = (c.x - from.x) / l, z = (c.z - from.z) / l, back = A.go && A.go.x * x + A.go.z * z > -0.25;
        A.t = 0; A.go = back ? { x: -A.go.x, z: -A.go.z } : { x, z };
      }
      input.ax = A.go.x; input.az = A.go.z; input.ad = 6; input.throw = true;
      break;
    }
    case 'swing': {
      at(crowd(foes, p, 11, 3) ?? near);
      A.t = k.held ? A.t + dt : 0;
      input.throw = !k.fly && A.t < 1.35;
      break;
    }
    case 'roll': {
      // Toward them, bent by the walking keys, so that the player can still steer clear of things.
      at(near);
      const x = input.ax + (input.mx || 0) * 0.55, z = input.az + (input.mz || 0) * 0.55, l = Math.hypot(x, z) || 1;
      input.ax = x / l; input.az = z / l; input.ad = 6;
      input.throw = k.rolling ? k.stuck.length < Math.min(k.hold, 4) : dist(near, p) < 6.5;
      break;
    }
    case 'fetch': {
      // Throws; catching it is up to the player.
      at(crowd(foes, p, 12, 3.5) ?? near);
      input.throw = true;
      break;
    }
    case 'hunt': {
      // Looks from one to the next, then lets go.
      const list = foes.filter((e) => dist(e, p) < T.reach).sort((a, b) => dist(a, p) - dist(b, p)), most = Math.min(k.max, Math.max(list.length, s.boss ? 3 : 1));
      if (!list.length || k.leap || (!k.low && k.breath < 0.5)) { at(near); input.throw = false; break; }
      A.t += dt0;
      if (!k.low) { A.i = 0; A.t = 0; A.off = false; }
      const e = list[k.marks.length % list.length];
      // With only one to look at, look away in between.
      if (list.length === 1 && k.marks.length && A.t < 0.16) { at({ x: e.x + 4, z: e.z + 4 }); } else at(e);
      if (k.marks.length !== A.n) { A.n = k.marks.length; A.t = 0; }
      input.throw = !(k.low && k.marks.length >= most && A.t > 0.05);
      break;
    }
    case 'burrow': {
      // Under the thickest of them, by a slightly longer way, and up.
      const c = crowd(foes, p, 14, 3) ?? near;
      at(c);
      if (k.under && k.dug < 5 && dist(c, p) < 3) { const x = input.ax, z = input.az; input.ax = -z; input.az = x; input.ad = 5; }
      input.throw = k.under ? !(k.dug > 5 && dist(c, p) < 1.2) : dist(c, p) < 9 && k.breath > 0.6;
      break;
    }
    case 'squawk': {
      // Keeps time.
      at(crowd(foes, p, T.range + 1, 3) ?? near);
      const close = dist(near, p) < T.range + near.radius;
      input.throw = close && !k._was && (k.beat === null || k.beat >= k.gap - 0.06);
      break;
    }
    case 'tail': {
      // Whoever stands closest to where the tip lands.
      const e = foes.reduce((b, q) => (Math.abs(dist(q, p) - k.reach + 0.4) < Math.abs(dist(b, p) - k.reach + 0.4) ? q : b), near);
      at(dist(near, p) < 1.8 ? near : e); input.throw = dist(e, p) < k.reach + e.radius;
      break;
    }
    case 'spear': {
      // Past the thickest of them, and left standing for the leap; called back when it has waited a while.
      const c = crowd(foes, p, 12, 3) ?? near; at(c); input.ad += 1.4;
      input.throw = !k.spear || (k.spear.state === 'stand' && k.spear.t > 1.6);
      break;
    }
    case 'palms': {
      // Whoever is close and has room for another petal.
      const list = foes.filter((e) => dist(e, p) < T.far * 1.3 + e.radius), e = list.sort((a, b) => ((a.flower || 0) >= k.full) - ((b.flower || 0) >= k.full) || dist(a, p) - dist(b, p))[0] ?? near;
      at(e); input.throw = dist(e, p) < T.far * 1.3 + e.radius;
      break;
    }
    case 'phone': {
      const c = crowd(foes, p, 10, 2.6) ?? near; at(c);
      input.throw = k.up ? k.focus < 1.02 : dist(c, p) < 10 && k.album.length < k.room;
      break;
    }
    case 'giant': {
      const c = crowd(foes, p, 10, 2.4) ?? near; at(c);
      // The third is kept for the moment both hands are at their highest.
      input.throw = dist(c, p) < 10.5 && (k.step !== 2 || (k.up > k.beat * 1.5 && !k._was));
      break;
    }
    case 'lines': {
      // Round and round whoever is nearest, until the line meets itself.
      const c = crowd(foes, p, 9, 2.6) ?? near, g = s.time * 7.5, r = 1.9 + c.radius * 0.5; at({ x: c.x + Math.sin(g) * r, z: c.z + Math.cos(g) * r }); input.throw = true;
      break;
    }
    case 'cab': {
      at(k.stuck.length && s.boss ? foes.find((e) => e.uid === s.boss.uid) ?? near : near);
      const x = input.ax + (input.mx || 0) * 0.5, z = input.az + (input.mz || 0) * 0.5, l = Math.hypot(x, z) || 1; input.ax = x / l; input.az = z / l; input.ad = 6;
      input.throw = k.rolling ? k.breath > 0.05 && k.meter < 1 : k.breath > 0.6;
      break;
    }
    case 'dough': at(crowd(foes, p, 9, 2.2) ?? near); input.throw = true; break;
    case 'mop': at(crowd(foes, p, 7, 2.4) ?? near); input.throw = dist(near, p) < 8; break;
    case 'cables': at(foes.filter((e) => !e.wired && dist(e, p) < T.range).sort((a, b) => dist(a, p) - dist(b, p))[0] ?? near); input.throw = true; break;
    case 'bubble': at(crowd(foes.filter((e) => !e._pull), p, T.far, 2.4) ?? near); input.throw = dist(near, p) < T.far + 1; break;
    case 'cast': { const far = T.far * 1.2, free = foes.filter((e) => !e.hooked && !e._pull && dist(e, p) < far); at(free.sort((a, b) => dist(a, p) - dist(b, p))[0] ?? near); input.throw = free.length > 0; break; }
    case 'ring': at(crowd(foes, p, T.far, 2.4) ?? near); input.throw = dist(near, p) < T.far + 1; break;
    case 'shells': at(k.shell === 'urchin' ? crowd(foes, p, 8, 2.2) ?? near : near); input.throw = dist(near, p) < ({ conch: 5.4, auger: 9, scallop: 3.6, urchin: 8.5 }[k.shell] ?? 2.8) + near.radius; break;
    case 'streams': at(crowd(foes, p, T.len, 2.6) ?? near); input.throw = dist(near, p) < T.len + 1; break;
    case 'star': {
      const c = crowd(foes, p, 10, 3.4) ?? near; at(c); input.throw = dist(c, p) < 11;
      break;
    }
  }
  return input;
}
