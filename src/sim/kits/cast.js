// The Angler: hooks what is far away. The line goes slack and taut, over and over; reeled in while it is taut, a catch comes in hardest.
// Whatever is reeled in flies over the Angler's shoulder, onto the thickest crowd there is.
import { NEEDLES } from '../defs.js';
import { charm, clamp, dist, emit } from '../util.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, interrupt, might } from './common.js';
import { fullProps, goOff, tickProps, touching } from './pets.js';

const HOLD = 5, REEL = 0.36;
export const create = (s) => ({ hooks: [], air: [], max: NEEDLES[s.needleId].hooks, on: 0, beat: 0, taut: false, tight: 0, wait: 0, cd: 0, cdMax: 0.45, slow: 1, swing: 0, _ids: 0, _tick: 0, _late: [] });
const letGo = (s) => { for (const e of s.enemies) { if (e._pull?.reel) { e._pull = null; e.y = 0; } e.hooked = false; } };
export function reset(s) { letGo(s); Object.assign(s.kit, { hooks: [], air: [], on: 0, beat: 0, taut: false, tight: 0, cd: 0, wait: 0, _late: [] }); fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'sharphooks');
export const farOf = (s) => NEEDLES[s.needleId].far * (1 + 0.2 * charm(s, 'longrod'));
const wideOf = (s) => 2.3 * (1 + 0.22 * charm(s, 'heavyline'));

// Where a catch comes down: on as many of the others as possible, or else behind.
function spot(s, not, i) {
  const p = s.player, rest = awake(s).filter((e) => !not.includes(e) && dist(e, p) < 11), r = wideOf(s);
  const best = rest.map((e) => [rest.filter((q) => dist(q, e) < r).length + (e._def.boss ? 2 : 0) - dist(e, p) * 0.06, e]).sort((a, b) => b[0] - a[0])[0]?.[1];
  const from = not[0], x = p.x - from.x, z = p.z - from.z, l = Math.hypot(x, z) || 1, at = best ? { x: best.x, z: best.z } : { x: p.x + (x / l) * 3.4 + (i % 2 ? 0.8 : -0.8) * (i > 0), z: p.z + (z / l) * 3.4 };
  clampArena(s, at, 0.8); return at;
}
function cast(s, input) {
  const K = s.kit, p = s.player, d = clamp(input.ad || 7, 1.6, farOf(s)), to = { x: p.x + p.aimX * d, z: p.z + p.aimZ * d }; clampArena(s, to, 0.3);
  K.hooks.push({ id: ++K._ids, state: 'fly', x: p.x, z: p.z, y: 1.5, fx: p.x, fz: p.z, tx: to.x, tz: to.z, t: 0, dur: Math.max(0.12, dist(p, to) / 30), list: [], left: 0 });
  K.swing = 1; emit(s, 'castOut', { x: p.x, z: p.z, tx: to.x, tz: to.z });
}
function bite(s, h) {
  const K = s.kit, free = (e) => !e.hooked && !e._pull, near = around(s, h.x, h.z, charm(s, 'trawler') ? 1.7 : 1).filter(free).sort((a, b) => dist(a, h) - dist(b, h));
  h.list = charm(s, 'trawler') ? near : near.slice(0, 1);
  if (!h.list.length) { h.state = 'wait'; h.left = 0.3; emit(s, 'plop', { x: h.x, z: h.z }); const o = touching(s, h.x, h.z, 0.7)[0]; if (o) goOff(s, o); return; }
  h.state = 'set'; h.left = h.life = HOLD * (1 + 0.2 * charm(s, 'longrod')); if (!K.on) K.beat = 0.1;
  for (const e of h.list) e.hooked = true;
  emit(s, 'hookSet', { x: h.x, z: h.z, count: h.list.length, uid: h.list[0].uid });
  blow(s, h.list.map((e) => [e, 1]), { x: s.player.x, z: s.player.z, damage: strength(s), stun: 0.25, soft: true, gentle: true, stagger: 0.05 });
}
function land(s, a, again = 1) {
  const K = s.kit, T = NEEDLES[s.needleId], e = a.e, alive = e.hp > 0 && s.enemies.includes(e), boss = e._def.boss, r = wideOf(s) * (e._def.heavy ? 1.2 : 1), at = boss ? e : { x: a.tx, z: a.tz };
  if (alive && !boss) { e._pull = null; e.y = 0; interrupt(s, e); }
  if (alive) e.hooked = false;
  const others = around(s, at.x, at.z, r).filter((q) => q !== e && !q._pull);
  emit(s, 'fishLand', { x: at.x, z: at.z, radius: r, count: others.length + 1, taut: a.taut, again: again < 1 });
  blow(s, [...(alive ? [[e, 1]] : []), ...others.map((q) => [q, 0.85])], { x: at.x, z: at.z, damage: strength(s) * T.reel * (a.taut ? 1.6 : 1) * again, stun: a.taut ? 0.9 : 0.6, push: 4, stagger: a.taut ? 0.16 : 0.08, count: K._catch ?? 0 }); if (!s.fighting) return;
  for (const o of touching(s, at.x, at.z, r)) { goOff(s, o); if (!s.fighting) return; }
  if (a.taut && again === 1 && charm(s, 'thebigone')) K._late.push({ t: 0.4, a });
}
function reel(s) {
  const K = s.kit, p = s.player, set = K.hooks.filter((h) => h.state === 'set'), list = set.flatMap((h) => h.list).filter((e) => e.hp > 0), taut = K.taut;
  K.hooks = K.hooks.filter((h) => h.state !== 'set'); K._catch = list.length; K.swing = 1;
  emit(s, 'reelIn', { x: p.x, z: p.z, count: list.length, taut });
  if (taut && charm(s, 'goodcatch')) p.dashCharges = Math.min(p.dashChargesMax, p.dashCharges + 1);
  list.forEach((e, i) => { const at = spot(s, [e, ...list.filter((q) => q !== e && !q._def.boss)], i); if (!e._def.boss) { interrupt(s, e); e._pull = { reel: true }; } K.air.push({ e, taut, fx: e.x, fz: e.z, tx: at.x, tz: at.z, t: -0.07 * i, dur: e._def.boss ? 0.14 : REEL + dist(e, at) * 0.012 }); });
  K.on = 0;
}

export function update(s, input, dt) {
  const K = s.kit, p = s.player, T = NEEDLES[s.needleId]; K.max = T.hooks + charm(s, 'extrahooks');
  tickProps(s, dt); K.cd = Math.max(0, K.cd - dt); K.wait = Math.max(0, K.wait - dt); K.swing = Math.max(0, K.swing - dt * 3.4);
  if (!s.fighting) { letGo(s); Object.assign(K, { hooks: [], air: [], on: 0, taut: false, tight: 0, _late: [] }); return; }
  for (const h of [...K.hooks]) {
    if (h.state === 'fly') {
      h.t = Math.min(1, h.t + dt / h.dur); h.x = h.fx + (h.tx - h.fx) * h.t; h.z = h.fz + (h.tz - h.fz) * h.t; h.y = 1.5 * (1 - h.t) + Math.sin(h.t * Math.PI) * 1.4;
      // It takes the first thing it comes near, once it is well on its way.
      if (h.t >= 1 || (h.t > 0.25 && around(s, h.x, h.z, 0.35).some((e) => !e.hooked && !e._pull))) { h.y = 0.5; bite(s, h); if (!s.fighting) return; }
    } else if (h.state === 'wait') { if ((h.left -= dt) <= 0) K.hooks.splice(K.hooks.indexOf(h), 1); }
    else {
      h.left -= dt; h.list = h.list.filter((e) => e.hp > 0 && s.enemies.includes(e)); const e = h.list[0];
      if (!e || h.left <= 0) { for (const q of h.list) q.hooked = false; K.hooks.splice(K.hooks.indexOf(h), 1); if (e) emit(s, 'slipOff', { x: h.x, z: h.z }); continue; }
      h.x = e.x; h.z = e.z; h.y = 0.7 + e.y;
      for (const q of h.list) if (!q._def.boss) q._stuck = Math.max(q._stuck || 0, 0.1);
    }
  }
  K.on = K.hooks.reduce((n, h) => n + (h.state === 'set' ? h.list.length : 0), 0);
  // Slack, and taut, and slack.
  if (K.on) K.beat = (K.beat + dt / T.beat) % 1; else K.beat = 0;
  const w = 0.2 * (1 + 0.3 * charm(s, 'goodear')), off = Math.abs(K.beat - 0.6); K.tight = K.on ? clamp(1 - Math.max(0, off - w * 0.6) / 0.35, 0, 1) : 0; const was = K.taut; K.taut = K.on > 0 && off < w; if (K.taut && !was) emit(s, 'bites', { x: p.x, z: p.z, count: K.on });
  if (charm(s, 'livebait') && K.on && (K._tick -= dt) <= 0) { K._tick = 0.35; blow(s, K.hooks.flatMap((h) => h.list).map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.26, soft: true, gentle: true, stagger: 0.01 }); if (!s.fighting) return; }

  if (input.throw && !p.dashing) { p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.1; if (K.wait <= 0 && K.hooks.length < K.max) { K.wait = T.cd; cast(s, input); } }
  K.slow = input.throw ? 1.1 : 1;
  for (const a of [...K.air]) {
    a.t += dt; if (a.t < 0) continue; const k = Math.min(1, a.t / a.dur), e = a.e;
    if (!e._def.boss && e.hp > 0) { e.x = a.fx + (a.tx - a.fx) * k; e.z = a.fz + (a.tz - a.fz) * k; e.y = Math.sin(k * Math.PI) * 3.4; e._vy = 0; }
    if (k >= 1) { K.air.splice(K.air.indexOf(a), 1); land(s, a); if (!s.fighting) return; }
  }
  for (const q of [...K._late]) if ((q.t -= dt) <= 0) { K._late.splice(K._late.indexOf(q), 1); land(s, q.a, 0.6); if (!s.fighting) return; }
  if (input.pull) s._pullBuf = 0.25;
  if (s._pullBuf > 0) {
    s._pullBuf -= dt;
    if (K.cd <= 0) {
      s._pullBuf = 0; K.cd = K.cdMax;
      if (K.on) reel(s);
      else { K.swing = 1; emit(s, 'rodSweep', { x: p.x, z: p.z, radius: 2.8 }); blow(s, around(s, p.x, p.z, 2.8).map((e) => [e, 1]), { x: p.x, z: p.z, damage: strength(s) * 0.7, stun: 0.3, push: 6, soft: true }); }
    }
  }
}
