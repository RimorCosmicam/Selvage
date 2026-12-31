// Charms: what is offered, what taking one does, families, fusions and bargains.
import { CHARMS, FUSIONS, SETS } from './defs.js';
import { FUSION_LEVELS, SHARED } from './moreperks.js';
import { charm, emit, pickWeighted, shuffle } from './util.js';
import { addWink, changeMaxHp, heal } from './combat.js';

const shared = new Set([...SHARED.map((q) => q.id), 'heart', 'feet', 'lining', 'mend', 'hush', 'wedge']);
// What keeps a hero on its feet must not drown among the rest.
const CARE = new Set(['heart', 'lining', 'mend', 'thickskin', 'quilted']);
const owned = (s, id) => s.charms.find((c) => c.id === id);
export const familyOf = (id) => (CHARMS[id] ?? FUSIONS[id]).family;

// Can this charm still be offered?
const isOpen = (s, c) => s._pool.has(c.id) && !s._fused.has(c.id) && (owned(s, c.id)?.level ?? 0) < c.max
  && !(c.id === 'second' && s.player.winks >= 3);

// Both parts are there; one that is already inside another fusion counts as well.
const openFusions = (s) => Object.values(FUSIONS).filter((f) => !owned(s, f.id) && f.from.every((id) => charm(s, id) > 0));
// A fusion grows by both of its parts, for as long as one of them can.
const canGrow = (s, f) => { const have = owned(s, f.id); return have && have.level < FUSION_LEVELS && f.from.some((id) => charm(s, id) < CHARMS[id].max); };

const grows = (s, f) => { const up = f.from.filter((id) => charm(s, id) < CHARMS[id].max).map((id) => CHARMS[id].name); return up.length > 1 ? `${up.join(' and ')} each go up a level.` : `${up[0] ?? f.name} goes up a level.`; };
function describe(s, def) {
  const fusion = !!def.from, level = (owned(s, def.id)?.level ?? 0) + 1;
  return { keepsake: false, id: def.id, name: def.name, desc: fusion && level > 1 ? grows(s, def) : def.desc, max: fusion ? FUSION_LEVELS : def.max, icon: def.icon, level, isNew: level === 1, family: def.family, cost: def.cost ?? null, rare: !!def.rare,
    fusion, from: fusion ? [...def.from] : null,
    fusesWith: fusion ? [] : Object.values(FUSIONS).filter((f) => f.from.includes(def.id) && !owned(s, f.id) && f.from.every((id) => s._pool.has(id))).map((f) => f.from.find((id) => id !== def.id)).filter((id) => charm(s, id) > 0) };
}

// n different charms. A ready fusion always comes first; `rare` promises one rare charm while any are left.
export function dealCharms(s, n, { rare = false, fusions = true, not = [] } = {}) {
  const out = [], used = new Set(not);
  if (fusions) for (const f of openFusions(s)) if (!out.length && !used.has(f.id)) { out.push(f); used.add(f.id); }
  // What one has comes back more often, and so does the other half of a fusion.
  const wanted = new Set(Object.values(FUSIONS).filter((f) => !owned(s, f.id)).flatMap((f) => (charm(s, f.from[0]) > 0 ? [f.from[1]] : charm(s, f.from[1]) > 0 ? [f.from[0]] : [])));
  const draw = (test) => {
    const list = [...Object.values(CHARMS).filter((c) => !used.has(c.id) && isOpen(s, c) && test(c)), ...(fusions ? Object.values(FUSIONS).filter((f) => !used.has(f.id) && canGrow(s, f) && test(f)) : [])];
    if (!list.length) return false;
    const c = pickWeighted(s, list, (q) => (q.from ? 0.8 : q.id === 'second' ? 0.15 : q.rare ? 0.3 : q.cost ? 0.45 : 1) * (s.sets[q.family] ? 1.2 : 1) * (CARE.has(q.id) ? 2.2 : shared.has(q.id) ? 0.55 : 1.4) * (owned(s, q.id) ? 1.6 : wanted.has(q.id) ? 1.6 : 1));
    used.add(c.id); out.push(c);
    return true;
  };
  if (rare) draw((c) => c.rare);
  while (out.length < n && draw(() => true));
  return out.map((c) => describe(s, c));
}

// One level more of a charm, whether it stands alone or inside a fusion.
function raise(s, id) {
  if (charm(s, id) >= CHARMS[id].max) return;
  s._lv[id] = charm(s, id) + 1;
  if (id === 'heart') { changeMaxHp(s, 1); heal(s, 1); }
  if (id === 'secondwind') { s.player.dashChargesMax++; s.player.dashCharges++; }
}
export function giveCharm(s, id) {
  const fusion = FUSIONS[id];
  if (fusion && owned(s, id)) { owned(s, id).level++; for (const part of fusion.from) raise(s, part); }
  else if (fusion) {
    fusion.from.forEach((part, i) => { s._fused.add(part); s._lv[part] = Math.max(charm(s, part), fusion.keeps[i]); });
    s.charms = s.charms.filter((c) => !fusion.from.includes(c.id));
    s.charms.push({ id, level: 1 });
    s._lv[id] = 1;
    if (id === 'quilted') changeMaxHp(s, 2);
    emit(s, 'fusion', { id });
  } else {
    const have = owned(s, id);
    if (have) have.level++; else s.charms.push({ id, level: 1 });
    raise(s, id);
    if (id === 'second') addWink(s);
  }
  emit(s, 'charm', { id });
  countSets(s);
}

// Lose a charm (encounters only). Winks already given are kept.
export function loseCharm(s, id) {
  s.charms = s.charms.filter((c) => c.id !== id);
  if (id === 'heart') changeMaxHp(s, -charm(s, 'heart'));
  if (id === 'secondwind') { s.player.dashChargesMax -= charm(s, id); s.player.dashCharges = Math.min(s.player.dashCharges, s.player.dashChargesMax); }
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
