// What every way of fighting shares: how strong a blow is, and what a blow does to everything it hits.
import { might as grown } from '../defs.js';
import { charm, dist, emit, setTier } from '../util.js';
import { addStagger, dropHazards, heal, hurt, knock } from '../combat.js';
import { inSpot } from '../rules.js';

export const awake = (s) => s.enemies.filter((e) => e.spawnT <= 0 && e.hp > 0);
export const power = (s) => grown(s) ** (0.62 / 0.7);
export const might = (s, sharper) => power(s) * (1 + 0.35 * charm(s, sharper)) * (charm(s, 'brittle') ? 1.6 : 1) * (setTier(s, 'paper') ? 1.2 : 1);
export const propMight = (s) => (setTier(s, 'brass') ? 1.4 : 1);
export const nearest = (s, at) => awake(s).reduce((best, e) => (!best || dist(e, at) < dist(best, at) ? e : best), null);
export const heard = (s, type, test = () => true) => s.events.slice(s._from).some((e) => e.type === type && test(e));

// The first time a dream turns out to help this doll.
export function react(s, id) {
  if (s._reacted === s.layoutId) return;
  s._reacted = s.layoutId;
  emit(s, 'reaction', { id });
}

// Let go of whatever an enemy was doing.
export function interrupt(s, e) { e._st = 'move'; e._cd = Math.max(e._cd, 0.8); e.attackT = 0; dropHazards(s, e.uid); }

// Guardians stand alone, which suits some ways of fighting better than others.
const ALONE = { fold: 0.58, guard: 0.8, tilt: 1, beam: 0.9, swing: 1, roll: 1.05, fetch: 1, hunt: 1, burrow: 1, squawk: 1, tail: 1, spear: 0.8, palms: 1.1, phone: 1.25, giant: 1.15, star: 1.3, lines: 1.5, dough: 1, mop: 1, cab: 2.1, cables: 1.1, bubble: 1.15, cast: 1, ring: 1.15, shells: 1.1, streams: 1.1 };

// hits: [enemy, share of the damage]. Things hit together are hurt more, and shake a guardian.
export function blow(s, hits, { x, z, damage, soft = false, anchored = false, stun = 0, push = 0, stagger = 0.1, count = 0, gentle = false }) {
  hits = hits.filter(([e]) => e.hp > 0);
  const n = Math.max(count, hits.length);
  if (!hits.length) return 0;
  let each = damage;
  if (n > 1 && inSpot(s, x, z)) {
    each *= 1.5;
    if (s.time > (s._litAt ?? 0)) { s._litAt = s.time + 2; emit(s, 'spotlit', { x, z }); }
  }
  s.stats.pulls++; s.stats.bestPull = Math.max(s.stats.bestPull, n);
  if (n > 1 && !gentle) emit(s, 'slam', { x, z, count: n, power: each, anchored, soft });
  const daze = stun * (setTier(s, 'wood') ? 1.35 : 1);
  s._blows = (s._blows ?? 0) + 1;
  if (setTier(s, 'paper') > 1 && s._blows % 3 === 0) (s._again ??= []).push({ t: 0.3, x, z, damage: each * 0.5, list: hits });
  for (const [e, share] of hits) {
    if (e._def.boss) {
      hurt(s, e, each * share * (n > 1 ? 1.25 : 1) * ALONE[s.kitId]);
      if (e.hp <= 0) return n;
      addStagger(s, e, n > 1 ? Math.min(stagger * 4, stagger * (n - 1)) : stagger * 0.12);
      continue;
    }
    if (daze) { e.stun = Math.max(e.stun, daze * (e._def.heavy ? 0.6 : 1)); e._vy = Math.max(e._vy, 2.5); }
    if (push) knock(e, x, z, push);
    hurt(s, e, each * share);
  }
  if (setTier(s, 'wood') > 1 && n > 1 && !gentle) for (const e of awake(s)) if (!e._def.boss && Math.hypot(e.x - x, e.z - z) < 3.2 + e.radius) e.stun = Math.max(e.stun, 0.6);
  if (n >= 4 && charm(s, 'mend') && s._mendCd <= 0 && s.player.hp < s.player.maxHp) { heal(s, 1); s._mendCd = 15; emit(s, 'pickup', { kind: 'heart', x: s.player.x, z: s.player.z }); }
  return n;
}

// Blows that land a second time.
export function updateAgain(s, dt) {
  if (!s._again?.length) return;
  for (const q of s._again) q.t -= dt;
  const due = s._again.filter((q) => q.t <= 0);
  s._again = s._again.filter((q) => q.t > 0);
  for (const q of due) for (const [e, share] of q.list) if (e.hp > 0 && s.enemies.includes(e)) hurt(s, e, q.damage * share);
}

// Everything round a point, for bangs of all kinds.
export const around = (s, x, z, r) => awake(s).filter((e) => Math.hypot(e.x - x, e.z - z) < r + e.radius);
