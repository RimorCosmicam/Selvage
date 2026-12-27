// Shots, hazards and pickups.
import { angleDiff, charm, dist, emit, segDist, segsCross } from './util.js';
import { findThing, harm, heal, hitDoll, hurt, snapThread } from './combat.js';
import { clampArena } from './layout.js';
import { field, frozen } from './rules.js';

const DOLL = 0.32; // slightly smaller than it looks, in the player's favour

export function updateShots(s, dt, hostileDt) {
  const stop = frozen(s), a = s.layout.arenas[s.arena];
  for (const q of [...s.shots]) {
    if (q.hostile && stop) continue;
    const t = q.hostile ? hostileDt : dt, slow = field(s, q.x, q.z).slow;
    q.x += q.vx * slow * t; q.z += q.vz * slow * t; q.y = Math.max(0, q.y + q._vy * t);
    q.life -= t;
    let gone = q.life <= 0 || Math.hypot(q.x - a.x, q.z - a.z) > a.radius + 1.5;
    if (!gone && !q._show) {
      if (q.hostile) { if (dist(q, s.player) < q.radius * 0.6 + DOLL && !s.player.dashing && !s.kit?.under) { hitDoll(s, harm(s, 'touch'), q.x, q.z); gone = true; } }
      else {
        const e = s.enemies.find((o) => dist(o, q) < o.radius + q.radius);
        if (e) { hurt(s, e, q._dmg); gone = true; }
      }
    }
    if (gone) { const k = s.shots.indexOf(q); if (k >= 0) s.shots.splice(k, 1); }
  }
}

function inHazard(h, x, z, r) {
  if (h.kind === 'ring') return Math.hypot(x - h.x, z - h.z) < h.radius + r;
  if (h.kind === 'line') return segDist(x, z, h.x, h.z, h.x2, h.z2) < h.width / 2 + r;
  const d = Math.hypot(x - h.x, z - h.z);
  return d < h.radius + r && Math.abs(angleDiff(Math.atan2(x - h.x, z - h.z), h.facing)) < h.arc / 2 + r / Math.max(d, 1);
}

export function updateHazards(s, dt) {
  if (!s.hazards.length || frozen(s)) return;
  const p = s.player, landed = [];
  for (const h of s.hazards) { h.t += dt; if (h.t >= h.duration) landed.push(h); }
  if (!landed.length) return;
  s.hazards = s.hazards.filter((h) => h.t < h.duration);
  for (const h of landed) {
    if (h._show) continue; // only shows where a shot will go
    const isLine = h.kind === 'line';
    emit(s, 'strike', { kind: h.kind, x: isLine ? (h.x + h.x2) / 2 : h.x, z: isLine ? (h.z + h.z2) / 2 : h.z });
    if (inHazard(h, p.x, p.z, DOLL)) {
      hitDoll(s, harm(s, 'strike'), h.x, h.z);
      if (h._push) { s._push.x += Math.sin(h.facing) * h._push; s._push.z += Math.cos(h.facing) * h._push; }
    }
    if (h._cut && !charm(s, 'wax') && !s.thread.pulling) {
      const pts = s.thread.ids.map((id) => findThing(s, id));
      for (let i = 1; i < pts.length; i++) if (segsCross(pts[i - 1], pts[i], h, { x: h.x2, z: h.z2 })) {
        snapThread(s, (pts[i - 1].x + pts[i].x) / 2, (pts[i - 1].z + pts[i].z) / 2);
        break;
      }
    }
  }
}

export function updatePickups(s, dt) {
  const p = s.player;
  for (const q of [...s.pickups]) {
    const d = dist(p, q), f = field(s, q.x, q.z);
    q.x += f.x * 0.5 * dt; q.z += f.z * 0.5 * dt;
    if (s.fighting) clampArena(s, q, 0.8);
    // Everything left behind drifts to the doll once the arena is quiet.
    if (!s.fighting || d < (q.kind === 'bead' ? 4.5 : 2.6)) {
      const v = Math.min(d, (s.fighting ? 8 : 22) * dt) / (d || 1);
      q.x += (p.x - q.x) * v; q.z += (p.z - q.z) * v;
    }
    if (d < 1) { s.pickups.splice(s.pickups.indexOf(q), 1); take(s, q); }
  }
}
export function take(s, q) {
  if (q.kind === 'heart') heal(s, 1);
  else if (q.kind === 'spool') s._spool = 15;
  else { s.beads += 1; emit(s, 'bead', { x: q.x, z: q.z }); return; }
  emit(s, 'pickup', { kind: q.kind, x: q.x, z: q.z });
}
