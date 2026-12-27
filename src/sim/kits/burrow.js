// The Rabbit: dives under the floor and digs toward the cursor, where nothing can reach her, then bursts out under whoever is there.
// Every way she digs stays open for a while. The other button lets them all fall in at once: long, clever tunnels do the most,
// and one that closes a ring takes everything inside with it.
import { NEEDLES } from '../defs.js';
import { charm, clamp, dist, emit, segDist, uid } from '../util.js';
import { clampArena } from '../layout.js';
import { field } from '../rules.js';
import { around, awake, blow, interrupt, might } from './common.js';
import { fullProps, goOff, tickProps, touching } from './pets.js';

const STEP = 0.55, WIDE = 1.05, FALL = 1.3;
export const create = () => ({ under: false, breath: 1, dug: 0, digs: [], total: 0, most: 26, cd: 0, cdMax: 0.45, fall: 0, fallMax: FALL, slow: 1, vx: 0, vz: 0, sunk: [] });
export function reset(s) { Object.assign(s.kit, { under: false, breath: 1, dug: 0, digs: [], total: 0, cd: 0, fall: 0, slow: 1, vx: 0, vz: 0, sunk: [] }); fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'paws');
const lengthOf = (d) => d.pts.slice(1).reduce((n, q, i) => n + dist(q, d.pts[i]), 0);

function dig(s, input, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player, quick = 1 + 0.18 * charm(s, 'quickdig');
  if (!K.under) {
    K.under = true; K.dug = 0; K.vx = p.aimX * T.speed; K.vz = p.aimZ * T.speed;
    K.digs.push({ uid: uid(s), t: 0, ring: null, pts: [{ x: p.x, z: p.z }] });
    K.breath -= 0.1; // the first bit is the hardest
    emit(s, 'dive', { x: p.x, z: p.z });
  }
  K.slow = 0; K.breath = Math.max(0, K.breath - dt / (T.time * quick));
  const v = T.speed * quick * field(s, p.x, p.z).slow, g = 1 - Math.exp(-9 * dt), still = input.ad > 0 && input.ad < 0.7;
  K.vx += (p.aimX * (still ? 0 : v) - K.vx) * g; K.vz += (p.aimZ * (still ? 0 : v) - K.vz) * g;
  const ox = p.x, oz = p.z;
  p.x += K.vx * dt; p.z += K.vz * dt; clampArena(s, p, 0.6);
  p.vx = (p.x - ox) / dt; p.vz = (p.z - oz) / dt; K.dug += Math.hypot(p.x - ox, p.z - oz);
  p.facing = Math.atan2(K.vx, K.vz); s._throwFace = 0.1; p.invuln = Math.max(p.invuln, 0.12);
  s._slide.x = s._slide.z = 0;
  const d = K.digs.at(-1), end = d.pts.at(-1);
  if (dist(p, end) >= STEP) {
    d.pts.push({ x: p.x, z: p.z });
    // Back to where this tunnel has been: the ground inside comes loose as well.
    if (!d.ring) for (let i = 0; i < d.pts.length - 9; i++) if (dist(d.pts[i], p) < 1.3) { d.ring = d.pts.slice(i); emit(s, 'ringed', { x: p.x, z: p.z }); break; }
  }
  for (const q of touching(s, p.x, p.z, 0.5)) { goOff(s, q, 1.2); if (!s.fighting) return; }
}

function surface(s) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player, L = charm(s, 'springheels'), k = clamp(K.dug / 9, 0, 1), r = (1.6 + 0.9 * k) * T.burst * (1 + 0.25 * L);
  const d = K.digs.at(-1), from = d.pts[0];
  K.under = false; K.slow = 1; K.cd = K.cdMax = 0.45; p.invuln = Math.max(p.invuln, 0.2);
  d.pts.push({ x: p.x, z: p.z });
  if (K.dug < 1) K.digs.pop();
  const out = (x, z, share) => {
    const list = around(s, x, z, r);
    emit(s, 'popOut', { x, z, radius: r, count: list.length });
    blow(s, list.map((e) => [e, 1]), { x, z, damage: strength(s) * (0.18 + 1.4 * k) * (1 + 0.25 * L) * share, stun: 0.5 + 0.4 * k, push: 4, soft: list.length < 3, stagger: 0.08 });
  };
  out(p.x, p.z, 1);
  if (s.fighting && charm(s, 'backdoor') && K.dug > 3) out(from.x, from.z, 0.7);
  if (s.fighting && charm(s, 'geyser') && k > 0.5) for (const e of awake(s).filter((q) => dist(q, p) > r).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, 3)) { if (!s.fighting) return; out(e.x, e.z, 0.6); }
}

const inside = (ring, o) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a.z > o.z) !== (b.z > o.z) && o.x < ((b.x - a.x) * (o.z - a.z)) / (b.z - a.z) + a.x) c = !c; } return c; };
const over = (d, e, w) => (d.ring && inside(d.ring, e)) || d.pts.some((q, i) => i && segDist(e.x, e.z, d.pts[i - 1].x, d.pts[i - 1].z, q.x, q.z) < w + e.radius * 0.6);

function collapse(s, digs, share) {
  const K = s.kit, L = charm(s, 'cavein'), w = WIDE * (1 + 0.2 * L), long = digs.reduce((n, d) => n + lengthOf(d), 0);
  const hits = awake(s).filter((e) => digs.some((d) => over(d, e, w))).map((e) => [e, digs.some((d) => d.ring && inside(d.ring, e)) ? 1.35 : 1]);
  const c = hits.length ? { x: hits.reduce((n, [e]) => n + e.x, 0) / hits.length, z: hits.reduce((n, [e]) => n + e.z, 0) / hits.length } : s.player;
  emit(s, 'collapse', { x: c.x, z: c.z, count: hits.length, long, digs: digs.map((d) => ({ uid: d.uid, pts: d.pts, ring: d.ring })) });
  for (const [e] of hits) if (!e._def.boss) interrupt(s, e);
  blow(s, hits, { x: c.x, z: c.z, damage: strength(s) * (0.45 + 1.9 * clamp(long / 24, 0, 1.4)) * (1 + 0.2 * L) * share, stun: 1.2, stagger: 0.12 });
}

export function update(s, input, dt) {
  const K = s.kit, T = NEEDLES[s.needleId], p = s.player;
  tickProps(s, dt);
  const more = 1 + 0.35 * charm(s, 'longtunnels');
  K.most = T.length * more; K.cd = Math.max(0, K.cd - dt); K.fall = Math.max(0, K.fall - dt);
  if (!s.fighting) { if (K.under || K.digs.length) reset(s); K.breath = 1; return; }
  if (K.sunk.length) for (const q of [...K.sunk]) if ((q.t -= dt) <= 0) { K.sunk.splice(K.sunk.indexOf(q), 1); collapse(s, q.digs, 0.5); if (!s.fighting) return; }
  // Tunnels fill themselves in, the oldest first.
  for (const d of K.digs) if (!K.under || d !== K.digs.at(-1)) d.t += dt;
  K.digs = K.digs.filter((d) => d.t < T.last * more);
  K.total = K.digs.reduce((n, d) => n + lengthOf(d), 0);
  while (K.total > K.most && K.digs.length) { const d = K.digs[0]; if (d.pts.length > 2) { K.total -= dist(d.pts[0], d.pts[1]); d.pts.shift(); } else if (K.digs.length > 1) K.digs.shift(); else break; }
  const want = input.throw && !p.zipping && !p.dashing;
  if (want && (K.under || (K.cd <= 0 && K.breath > 0.3)) && K.breath > 0) { dig(s, input, dt); if (!s.fighting) return; } else if (K.under) { surface(s); if (!s.fighting) return; }
  if (!K.under) K.breath = Math.min(1, K.breath + dt * 0.5);
  if (input.pull) s._pullBuf = 0.3;
  if (s._pullBuf > 0) {
    s._pullBuf -= dt;
    if (K.fall <= 0 && (K.digs.length > (K.under ? 1 : 0) || K.under)) {
      s._pullBuf = 0;
      if (K.under) { surface(s); if (!s.fighting) return; }
      if (!K.digs.length) return;
      const digs = K.digs; K.digs = []; K.total = 0; K.fall = FALL;
      if (charm(s, 'warren')) K.sunk.push({ t: 0.7, digs });
      collapse(s, digs, 1);
    }
  }
}
