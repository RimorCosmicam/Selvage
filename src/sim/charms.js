// Charms: what is offered, what taking one does, families, fusions and bargains.
import { CHARMS, FUSIONS, SETS } from './defs.js';
import { charm, emit, pickWeighted, shuffle } from './util.js';
import { addWink, changeMaxHp, heal } from './combat.js';

const owned = (s, id) => s.charms.find((c) => c.id === id);
export const familyOf = (id) => (CHARMS[id] ?? FUSIONS[id]).family;

// Can this charm still be offered?
const isOpen = (s, c) => s._pool.has(c.id) && !s._fused.has(c.id) && (owned(s, c.id)?.level ?? 0) < c.max
  && !(c.id === 'second' && s.player.winks >= 3);

const openFusions = (s) => Object.values(FUSIONS).filter((f) => !owned(s, f.id) && f.from.every((id) => owned(s, id)));

function describe(s, def) {
  const fusion = !!def.from, level = fusion ? 1 : (owned(s, def.id)?.level ?? 0) + 1;
  return { keepsake: false, id: def.id, name: def.name, desc: def.desc, icon: def.icon, level, isNew: level === 1, family: def.family, cost: def.cost ?? null, rare: !!def.rare,
    fusion, from: fusion ? [...def.from] : null,
    fusesWith: fusion ? [] : Object.values(FUSIONS).filter((f) => f.from.includes(def.id) && f.from.every((id) => s._pool.has(id))).map((f) => f.from.find((id) => id !== def.id)).filter((id) => owned(s, id)) };
}

// n different charms. A ready fusion always comes first; `rare` promises one rare charm while any are left.
export function dealCharms(s, n, { rare = false, fusions = true, not = [] } = {}) {
  const out = [], used = new Set(not);
  if (fusions) for (const f of openFusions(s)) if (!out.length && !used.has(f.id)) { out.push(f); used.add(f.id); }
  const draw = (test) => {
    const list = Object.values(CHARMS).filter((c) => !used.has(c.id) && isOpen(s, c) && test(c));
    if (!list.length) return false;
    const c = pickWeighted(s, list, (q) => (q.id === 'second' ? 0.15 : q.rare ? 0.3 : q.cost ? 0.45 : 1) * (s.sets[q.family] ? 1.3 : 1));
    used.add(c.id); out.push(c);
    return true;
  };
  if (rare) draw((c) => c.rare);
  while (out.length < n && draw(() => true));
  // Late in a long run a pool of 15 can run dry: then the plain ones may grow further.
  if (out.length < Math.min(n, 3)) for (const c of shuffle(s, Object.values(CHARMS).filter((q) => s._pool.has(q.id) && !used.has(q.id) && !s._fused.has(q.id) && !q.rare && !q.cost))) if (out.length < Math.min(n, 3)) { used.add(c.id); out.push(c); }
  return out.map((c) => describe(s, c));
}

export function giveCharm(s, id) {
  const fusion = FUSIONS[id];
  if (fusion) {
    fusion.from.forEach((part, i) => { s._fused.add(part); s._lv[part] = Math.max(charm(s, part), fusion.keeps[i]); });
    s.charms = s.charms.filter((c) => !fusion.from.includes(c.id));
    s.charms.push({ id, level: 1 });
    s._lv[id] = 1;
    if (id === 'quilted') changeMaxHp(s, 2);
    emit(s, 'fusion', { id });
  } else {
    const have = owned(s, id);
    if (have) have.level++; else s.charms.push({ id, level: 1 });
    s._lv[id] = charm(s, id) + 1;
    if (id === 'heart') { changeMaxHp(s, 1); heal(s, 1); }
    if (id === 'second') addWink(s);
  }
  emit(s, 'charm', { id });
  countSets(s);
}

// Lose a charm (encounters only). Winks already given are kept.
export function loseCharm(s, id) {
  s.charms = s.charms.filter((c) => c.id !== id);
  if (id === 'heart') changeMaxHp(s, -charm(s, 'heart'));
  s._lv[id] = 0;
  countSets(s);
}
// Charms an encounter may take: plain ones, never fusions or anything already spent.
export const losable = (s) => s.charms.filter((c) => CHARMS[c.id] && c.id !== 'second');

function countSets(s) {
  const before = { ...s.sets };
  for (const f of Object.keys(SETS)) s.sets[f] = 0;
  for (const c of s.charms) s.sets[familyOf(c.id)] += FUSIONS[c.id] ? 2 : 1;
  for (const f of Object.keys(SETS)) for (const [tier, need] of [[2, 2], [4, 4]]) {
    if (before[f] < need && s.sets[f] >= need) emit(s, 'setBonus', { family: f, tier });
  }
  const soft = s.sets.felt >= 2 ? 1 : 0;
  if (soft !== s._soft) { changeMaxHp(s, soft - s._soft); s._soft = soft; }
}
