import { glyph } from './glyphs.js';
import { CHARMS, DOLLS, FUSIONS, KEEPSAKES, KNOTS, NEEDLES, SETS, setsFor } from '../sim/index.js';
import { h, icons } from './dom.js';
import { kitOf } from './kits.js';

export const FAMILIES = Object.keys(SETS);
// Tags show the plain material (Felt, Paper); the set's own name appears with its bonuses.
export const material = (id) => id[0].toUpperCase() + id.slice(1);
export const charmDef = (id) => CHARMS[id] ?? FUSIONS[id] ?? { id, name: id, desc: '', icon: '' };
const key = (text, touch) => (touch ? null : h('kbd', {}, String(text)));
const familyTag = (id, count) => (SETS[id]
  ? h('span', { class: 'sv-family', 'data-family': id }, material(id), count === undefined ? null : h('em', {}, ` ${count}`)) : null);
const pips = (level, max) => h('span', { class: 'sv-pips', 'aria-label': `level ${level} of ${max}`, role: 'img' },
  ...Array.from({ length: Math.min(max, 8) }, (_, i) => h('i', { class: i < level ? 'on' : '' })));
// ---- keepsakes
const KEEPSAKE_SLOTS = 2;
const locket = (icon) => h('span', { class: 'sv-locket' }, h('span', {}, glyph(icon)));
// Beads on a wire: the ones already owned, and the one this choice would add.
const beadsOf = (level, max, adding = false) => h('span', { class: 'sv-levels', role: 'img', 'aria-label': `level ${level} of ${max}` },
  ...Array.from({ length: max }, (_, i) => h('i', { class: i >= level ? '' : adding && i === level - 1 ? 'on new' : 'on' })));

function keepsakeCard(c, i, touch, onPick) {
  const d = KEEPSAKES[c.id] ?? c, levels = d.levels ?? [], max = Math.max(levels.length, c.level);
  const next = levels[c.level];
  return h('button', { type: 'button', class: 'sv-paper sv-card sv-keepsake', style: `--i:${i}`, onclick: () => onPick(i) },
    locket(c.icon),
    h('span', { class: 'sv-card-body' },
      h('span', { class: 'sv-self' }, 'Fights by itself'),
      h('b', { class: 'sv-name' }, c.name),
      c.isNew ? h('span', { class: 'sv-desc' }, d.desc) : h('span', { class: 'sv-adds' }, h('b', {}, `Level ${c.level} adds`), c.desc),
      c.isNew ? h('span', { class: 'sv-card-line2' }, d.line) : null,
      h('span', { class: 'sv-card-foot' }, beadsOf(c.level, max, !c.isNew),
        h('span', { class: 'sv-next' }, h('b', {}, next ? `Then level ${c.level + 1}: ` : 'This is its last level.'), next ?? ''))),
    key(i + 1, touch));
}
export function keepsakeSlots(owned) {
  return Array.from({ length: KEEPSAKE_SLOTS }, (_, i) => {
    const k = owned[i], d = k && KEEPSAKES[k.id];
    return d ? h('span', { class: 'sv-slot', title: d.name }, locket(d.icon), beadsOf(k.level, d.levels.length)) : h('span', { class: 'sv-slot empty', title: 'Room for another keepsake' }, locket(''));
  });
}
// What each keepsake has done so far. `share` adds its part of all damage in the run.
export function keepsakeRows(state, share = false) {
  return (state.keepsakes ?? []).filter((k) => KEEPSAKES[k.id]).map((k) => {
    const d = KEEPSAKES[k.id], dealt = Math.round(state.stats.byKeepsake?.[k.id] ?? 0), all = state.stats.damage;
    const part = share && all > 0 ? `, ${Math.round(Math.min(1, dealt / all) * 100)}% of the run` : '';
    return h('div', { class: 'sv-owned' }, locket(d.icon), h('div', {}, h('b', {}, d.name), beadsOf(k.level, d.levels.length),
      share ? null : h('p', {}, d.desc), h('p', { class: 'sv-dealt' }, `${dealt.toLocaleString('en')} damage${part}`)));
  });
}

const costLine = (cost) => (cost ? h('span', { class: 'sv-cost' }, h('b', {}, 'Cost '), cost) : null);
export const beadCount = (n) => h('span', { class: 'sv-beads' }, icons.bead(), String(n));

// What picking this charm does to its set: the count after, and any bonus it completes.
function setNote(choice, sets, kit) {
  const set = setsFor(kit)[choice.family];
  if (!set) return null;
  const now = sets?.[choice.family] ?? 0;
  const next = now + (choice.isNew && !choice.fusion ? 1 : 0);
  const tier = next !== now && (next === 2 || next === 4) ? next : 0;
  const goal = next < 2 ? 2 : 4;
  return h('span', { class: tier ? 'sv-set completes' : 'sv-set', title: `${set.name}\n2: ${set.two}\n4: ${set.four}` },
    tier ? h('b', {}, `${material(choice.family)} ${tier} `) : `${material(choice.family)} ${Math.min(next, 4)} of ${goal}`,
    tier ? (tier === 2 ? set.two : set.four) : null);
}

export function charmCard(c, i, state, touch, onPick) {
  if (c.keepsake) return keepsakeCard(c, i, touch, onPick);
  const max = c.max ?? CHARMS[c.id]?.max ?? 1, grown = c.fusion && !c.isNew;
  const kind = c.fusion ? ' sv-fusion' : c.rare ? ' sv-rare' : '';
  const partners = c.fusion ? [] : (c.fusesWith ?? []);
  const parts = c.fusion ? (c.from ?? []).map(charmDef) : [];
  return h('button', { type: 'button', class: `sv-paper sv-card${kind}`, style: `--i:${i}`, onclick: () => onPick(i) },
    c.fusion
      ? h('span', { class: 'sv-join' }, h('span', { class: 'sv-patch' }, glyph(parts[0]?.icon)), h('span', { class: 'sv-patch big' }, glyph(c.icon)), h('span', { class: 'sv-patch' }, glyph(parts[1]?.icon)))
      : h('span', { class: 'sv-patch' }, glyph(c.icon)),
    h('span', { class: 'sv-card-body' },
      h('span', { class: 'sv-tags' }, familyTag(c.family), c.fusion ? h('span', { class: 'sv-tag' }, 'Fusion') : c.rare ? h('span', { class: 'sv-tag' }, 'Rare') : null),
      h('b', { class: 'sv-name' }, c.name),
      h('span', { class: 'sv-desc' }, c.desc),
      costLine(c.cost),
      parts.length && !grown ? h('span', { class: 'sv-fuse' }, `Joins ${parts.map((p) => p.name).join(' and ')}`) : null,
      partners.length ? h('span', { class: 'sv-fuse' }, `Can fuse with ${partners.map((id) => charmDef(id).name).join(' or ')}`) : null,
      h('span', { class: 'sv-card-foot' },
        c.isNew ? null : h('span', { class: 'sv-level' }, `Level ${c.level} of ${max}`), max > 1 && (!c.fusion || grown) ? pips(c.level, max) : null,
        c.fusion ? null : setNote(c, state.sets, kitOf(state.dollId)))),
    key(i + 1, touch));
}

const STOPS = { shop: 'A shop on the way', encounter: 'Someone on the way' };
export function routeDoor(d, i, touch, onPick, ruleText = d.ruleText, best = null) {
  return h('button', { type: 'button', class: d.danger ? 'sv-door danger' : 'sv-door', 'data-dream': d.id, style: `--i:${i}`, onclick: () => onPick(i) },
    h('span', { class: 'sv-door-icon' }, glyph(d.icon)),
    h('b', { class: 'sv-name' }, d.name),
    h('span', { class: 'sv-door-line' }, d.line),
    h('span', { class: 'sv-door-rule' }, ruleText),
    h('span', { class: 'sv-door-signs' },
      d.danger ? h('span', { class: 'sv-sign harsh' }, 'Harder fights') : null,
      d.reward ? h('span', { class: 'sv-sign' }, d.reward) : null,
      STOPS[d.stop] ? h('span', { class: 'sv-sign plain' }, STOPS[d.stop]) : null,
      best ? h('span', { class: 'sv-sign time' }, best) : null),
    key(i + 1, touch));
}

export function shopItem(item, i, state, touch, onBuy) {
  const short = item.price - (state.beads || 0);
  // Things the doll has no use for are refused by the shop, so say why instead.
  const p = state.player;
  const useless = item.kind === 'heal' && p.hp >= p.maxHp ? 'Nothing to mend' : item.kind === 'wink' && p.winks >= 3 ? 'You have enough' : '';
  const kept = item.kind === 'keepsake' && KEEPSAKES[item.id];
  const level = kept ? item.level ?? ((state.keepsakes ?? []).find((k) => k.id === item.id)?.level ?? 0) + 1 : 0;
  const status = item.sold ? 'sold' : short > 0 || useless ? 'poor' : '';
  return h('button', {
    type: 'button', class: `sv-paper sv-ware ${status}${kept ? ' sv-keepsake' : ''}`, style: `--i:${i}`, disabled: !!status, onclick: () => onBuy(i),
  },
  kept ? locket(item.icon) : h('span', { class: 'sv-patch' }, glyph(item.icon)),
  h('span', { class: 'sv-card-body' },
    kept ? h('span', { class: 'sv-tags' }, h('span', { class: 'sv-self' }, 'Keepsake')) : null,
    familyTag(item.family) || item.rare ? h('span', { class: 'sv-tags' }, familyTag(item.family), item.rare ? h('span', { class: 'sv-tag' }, 'Rare') : null) : null,
    h('b', { class: 'sv-name' }, item.name),
    h('span', { class: 'sv-desc' }, item.desc),
    kept && !item.sold ? beadsOf(level, kept.levels.length, true) : null,
    costLine(item.cost)),
  h('span', { class: 'sv-price' }, item.sold ? 'Sold' : beadCount(item.price), status === 'poor' ? h('small', {}, useless || `${short} short`) : null),
  key(i + 1, touch));
}

export function encounterOption(o, i, touch, onPick) {
  return h('button', { type: 'button', class: 'sv-option', disabled: o.enabled === false, onclick: () => onPick(i) },
    key(i + 1, touch), h('span', {}, h('b', {}, o.label), o.hint ? h('small', {}, o.hint) : null));
}

// Everything a doll can be offered in a run, for looking through beforehand.
export function dollPool(doll) {
  const fusions = Object.values(FUSIONS).filter((f) => f.from.every((id) => doll.perks?.includes(id)));
  const entry = (badge, d, text, ...more) => h('li', {}, badge, h('div', {}, h('b', {}, d.name), d.rare ? h('small', {}, 'rare') : null, h('p', {}, text), ...more));
  return [
    h('h3', {}, 'Keepsakes', h('small', {}, 'sub-weapons, 2 each run')),
    h('ul', { class: 'sv-collection' }, ...(doll.subs ?? []).map((id) => KEEPSAKES[id]).filter(Boolean).map((d) => entry(locket(d.icon), d, d.desc))),
    h('h3', {}, 'Charms', h('small', {}, 'perks, found along the way')),
    h('ul', { class: 'sv-collection' }, ...(doll.perks ?? []).map(charmDef).map((d) => entry(h('span', { class: 'sv-patch', 'data-family': d.family }, glyph(d.icon)), d, d.desc, costLine(d.cost)))),
    ...(fusions.length ? [h('h3', {}, 'Fusions', h('small', {}, 'two charms, joined')),
      h('ul', { class: 'sv-collection' }, ...fusions.map((d) => entry(h('span', { class: 'sv-patch', 'data-family': d.family }, glyph(d.icon)), d, d.desc,
        h('p', { class: 'sv-from' }, d.from.map((id) => charmDef(id).name).join(' and ')))))] : []),
  ];
}

// The whole build: doll, needle, knots, sets with their bonuses, then every charm.
export function buildSummary(state) {
  const doll = DOLLS[state.dollId], needle = NEEDLES[state.needleId], bonus = setsFor(kitOf(state.dollId));
  const carried = (d) => (d ? h('div', { class: 'sv-owned' }, h('span', { class: 'sv-patch' }, glyph(d.icon)), h('div', {}, h('b', {}, d.name), h('p', {}, d.desc))) : null);
  const owned = FAMILIES.filter((f) => state.sets?.[f] > 0);
  const tied = KNOTS.slice(0, state.knots || 0);
  return [
    carried(doll), carried(needle), ...keepsakeRows(state),
    owned.length ? h('ul', { class: 'sv-sets' }, ...owned.map((f) => {
      const n = state.sets[f];
      return h('li', {}, familyTag(f, n), h('b', {}, bonus[f].name),
        h('span', { class: n >= 2 ? 'on' : '' }, `2: ${bonus[f].two}`), h('span', { class: n >= 4 ? 'on' : '' }, `4: ${bonus[f].four}`));
    })) : null,
    ...(state.charms.length ? state.charms.map((c) => {
      const d = charmDef(c.id);
      return h('div', { class: 'sv-owned' }, h('span', { class: 'sv-patch', 'data-family': d.family }, glyph(d.icon)),
        h('div', {}, h('b', {}, d.name), (d.max ?? 3) > 1 ? pips(c.level, d.max ?? 3) : null, h('p', {}, d.desc), costLine(d.cost)));
    }) : [h('p', { class: 'sv-quiet' }, 'No charms yet.')]),
    tied.length ? h('p', { class: 'sv-tied' }, h('b', {}, `${tied.length === 1 ? 'Knot' : 'Knots'} tied: `), tied.map((k) => k.name).join(', ')) : null,
  ].filter(Boolean);
}
