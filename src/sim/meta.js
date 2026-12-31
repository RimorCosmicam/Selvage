// What carries over between runs. Pure functions on plain JSON; the caller stores it.
import { CHARMS, DOLLS, DREAMS, ENEMIES, KITS, KNOTS, NEEDLES, REAL_DREAMS } from './defs.js';
import { MEMORIES } from '../story.js';

// Earned by playing at all, getting further, or playing with more thread. Variety, never power.
const BOOK = { charm: CHARMS, needle: NEEDLES, doll: DOLLS, dream: DREAMS };
const def = (kind, id, hint, test) => {
  const d = BOOK[kind][id];
  return { kind, id, name: d.name, desc: d.desc ?? d.ruleText, icon: d.icon, hint, test };
};
// The lesson's dream and guardian do not count.
const dreams = (m) => m.seen.filter((id) => !DREAMS[id].lesson).length;
const walks = (m) => Object.values(DOLLS).reduce((n, d) => n + (d.story === 'home' ? m.with[d.kit] ?? 0 : 0), 0);
const sits = (m) => Object.values(DOLLS).reduce((n, d) => n + (d.story === 'inward' ? m.with[d.kit] ?? 0 : 0), 0);
const shifts = (m) => Object.values(DOLLS).reduce((n, d) => n + (d.story === 'shift' ? m.with[d.kit] ?? 0 : 0), 0);
const swims = (m) => Object.values(DOLLS).reduce((n, d) => n + (d.story === 'tide' ? m.with[d.kit] ?? 0 : 0), 0);
const EARNED = [
  def('doll', 'soldier', 'Beat the Understudy.', (m) => m.slain.includes('understudy') || m.slain.includes('hare')),
  def('doll', 'puppet', 'Finish 2 runs, however they end.', (m) => m.runs >= 2),
  def('doll', 'lantern', 'Reach the third dream of a night.', (m) => m.farthest >= 2),
  def('doll', 'bear', 'Finish 3 runs, however they end.', (m) => m.runs >= 3),
  def('doll', 'snowglobe', 'Find 4 different memories.', (m) => m.memories.length >= 4),
  def('doll', 'rabbit', 'Beat the Thing With Headlights.', (m) => m.slain.includes('lorry')),
  def('doll', 'parrot', 'Set off for home 2 times, however far you get.', (m) => walks(m) >= 2),
  def('doll', 'iguana', 'Pass 4 different places on the way home.', (m) => m.memories.filter((id) => DREAMS[id].story === 'home').length >= 4),
  def('doll', 'modern', 'Beat the King Under The Caps.', (m) => m.slain.includes('capking')),
  def('doll', 'sleeper', 'Go down 2 times, however far you get.', (m) => sits(m) >= 2),
  def('doll', 'astronaut', 'Understand 4 different places on the way in.', (m) => m.memories.filter((id) => DREAMS[id].story === 'inward').length >= 4),
  def('doll', 'cleaner', 'Beat the Ticket Machine.', (m) => m.slain.includes('ticketer')),
  def('doll', 'driver', 'Clock on 2 times, however far you get.', (m) => shifts(m) >= 2),
  def('doll', 'operator', 'Light 4 different places in the city again.', (m) => m.memories.filter((id) => DREAMS[id].story === 'shift').length >= 4),
  def('doll', 'lifeguard', 'Beat the Postbox.', (m) => m.slain.includes('postbox')),
  def('doll', 'hermitcrab', 'Wade in 2 times, however far you get.', (m) => swims(m) >= 2),
  def('doll', 'bottle', 'Find 4 different memories under the sea.', (m) => m.memories.filter((id) => DREAMS[id].story === 'tide').length >= 4),
  def('dream', 'piano', 'Finish 2 runs, however they end.', (m) => m.runs >= 2),
  def('dream', 'station', 'Find 7 different memories.', (m) => m.memories.length >= 7),
  def('dream', 'garden', 'Find 9 different memories.', (m) => m.memories.length >= 9),
  def('needle', 'bodkin', 'Finish 3 runs.', (m) => m.runs >= 3),
  def('needle', 'hook', 'Finish 5 runs.', (m) => m.runs >= 5),
  def('needle', 'twins', 'See 8 different dreams.', (m) => dreams(m) >= 8),
  // Every other doll earns its second tool with a first run, and the third with two more.
  ...Object.values(DOLLS).filter((d) => d.kit !== 'sew').flatMap((d) => {
    const own = Object.values(NEEDLES).filter((n) => n.kit === d.kit), name = d.name.replace('The ', 'the ');
    return [def('needle', own[1].id, `Finish a run with ${name}.`, (m) => (m.with[d.kit] ?? 0) >= 1), def('needle', own[2].id, `Finish 3 runs with ${name}.`, (m) => (m.with[d.kit] ?? 0) >= 3)];
  }),
];
export const UNLOCKS = EARNED.map(({ kind, id, name, hint, icon }) => ({ kind, id, name, hint, icon }));
const LOCKED = new Set(EARNED.map((u) => u.id));

export const newMeta = () => ({ v: 1, runs: 0, wins: 0, knots: 0, unlocked: [], seen: [], bestPull: 0, times: {}, farthest: 0, winsWith: [], slain: [], memories: [], taught: false, learned: [], with: {}, bests: {} });

// Some were given new weapons, and the Inkling made room for the Snow Globe: what was earned with the old ones counts for these.
const NOW = { march: 'guard', shadow: 'beam', snuffer: 'storm', razor: 'lighthouse', inkling: 'snowglobe', ink: 'tilt', brush: 'shovel', quillpen: 'tray' };
function renamed(any) {
  const keys = (o) => (o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [Object.hasOwn(NOW, k) ? NOW[k] : k, v])) : o);
  const list = (l) => (Array.isArray(l) ? l.map((id) => (Object.hasOwn(NOW, id) ? NOW[id] : id)) : l);
  return { ...any, unlocked: list(any.unlocked), winsWith: list(any.winsWith), with: keys(any.with), bests: any.bests && keys(any.bests) };
}

export function normaliseMeta(any) {
  const m = newMeta();
  if (!any || typeof any !== 'object') return m;
  any = renamed(any);
  const count = (v, max = 1e9) => (Number.isFinite(v) && v > 0 ? Math.min(max, Math.floor(v)) : 0);
  const ids = (list, ok) => (Array.isArray(list) ? [...new Set(list.filter((id) => typeof id === 'string' && ok(id)))] : []);
  m.runs = count(any.runs); m.wins = Math.min(count(any.wins), m.runs); m.knots = count(any.knots, KNOTS.length);
  m.bestPull = count(any.bestPull); m.farthest = count(any.farthest, 9);
  m.unlocked = ids(any.unlocked, (id) => Object.values(BOOK).some((b) => Object.hasOwn(b, id)));
  m.seen = ids(any.seen, (id) => Object.hasOwn(DREAMS, id));
  // The quickest each doll has got through each map, in seconds.
  if (any.times && typeof any.times === 'object') for (const d of Object.keys(DREAMS)) for (const who of Object.keys(DOLLS)) { const t = Object.hasOwn(any.times, d) ? any.times[d]?.[who] : null; if (Number.isFinite(t) && t > 0) (m.times[d] ??= {})[who] = t; }
  // Older saves did not keep these lists: fill in what must have happened.
  m.winsWith = ids(any.winsWith, (id) => Object.hasOwn(DOLLS, id));
  if (m.wins && !m.winsWith.length) m.winsWith.push('cloth');
  m.slain = ids(any.slain, (id) => ENEMIES[id]?.boss);
  const old = !Array.isArray(any.slain);
  if (old && m.farthest && !m.slain.includes('hare') && !m.slain.includes('understudy')) m.slain.push('understudy');
  if (old && m.wins && !m.slain.includes('unpicker')) m.slain.push('unpicker');
  m.memories = ids([...(Array.isArray(any.memories) ? any.memories : []), ...REAL_DREAMS.filter((id) => m.slain.includes(DREAMS[id].boss))], (id) => Object.hasOwn(MEMORIES, id));
  m.taught = any.taught === true || m.runs > 0;
  m.learned = ids(any.learned, (id) => Object.hasOwn(KITS, id));
  if (m.taught && !m.learned.length) m.learned.push('sew');
  for (const id of Object.keys(KITS)) if (count(any.with?.[id])) m.with[id] = count(any.with[id]);
  for (const id of Object.keys(KITS)) if (count(any.bests?.[id])) m.bests[id] = count(any.bests[id]);
  if (!any.bests && m.bestPull) m.bests.sew = m.bestPull; // everyone sewed then
  // A save from before some of the dolls has often done what they ask for already.
  if (m.runs) for (const u of EARNED) if (u.kind === 'doll' && !m.unlocked.includes(u.id) && u.test(m)) m.unlocked.push(u.id);
  return m;
}

/** Keep the times of a run so far. Called as each guardian falls, so that leaving early loses nothing. */
export function keepTimes(meta, s) {
  if (s.tutorial) return meta;
  const times = { ...meta.times };
  for (const [d, { t }] of Object.entries(s.times)) { const best = times[d]?.[s.dollId]; if (best === undefined || t < best) times[d] = { ...times[d], [s.dollId]: t }; }
  return { ...meta, times };
}

export function applyRun(before, s) {
  const meta = keepTimes(normaliseMeta(before), s), won = s.phase === 'won', unlocked = [];
  if (s.tutorial) return { meta, unlocked };
  meta.runs++; meta.with[s.kitId] = (meta.with[s.kitId] ?? 0) + 1;
  meta.seen = [...new Set([...meta.seen, ...s.route])];
  meta.bestPull = Math.max(meta.bestPull, s.stats.bestPull);
  meta.bests[s.kitId] = Math.max(meta.bests[s.kitId] ?? 0, s.stats.bestPull);
  meta.farthest = Math.max(meta.farthest, s.chapter);
  meta.memories = [...new Set([...meta.memories, ...s.memories])];
  meta.slain = [...new Set([...meta.slain, ...s.slain])];
  if (won) {
    meta.winsWith = [...new Set([...meta.winsWith, s.dollId])];
    meta.wins++;
  }
  for (const u of EARNED) if (!meta.unlocked.includes(u.id) && u.test(meta)) {
    meta.unlocked.push(u.id);
    unlocked.push({ kind: u.kind, id: u.id, name: u.name, desc: u.desc, icon: u.icon });
  }
  if (won && s.difficulty === 'normal' && s.knots >= meta.knots && meta.knots < KNOTS.length) {
    const k = KNOTS[meta.knots++];
    unlocked.push({ kind: 'knot', id: `knot${k.level}`, name: `Knot ${k.level}: ${k.name}`, desc: k.desc, icon: 'knot' });
  }
  return { meta, unlocked };
}

// Which ending a win earns, counting what was found on the way to it.
export function endingFor(s) {
  const found = new Set([...s._meta.memories, ...s.memories]);
  // Each story keeps its own memories, and its own first time.
  const own = Object.keys(MEMORIES).filter((id) => DREAMS[id]?.story === s.story);
  return own.every((id) => found.has(id)) ? 'whole' : s._meta.winsWith.some((id) => DOLLS[id].story === s.story) ? 'later' : 'first';
}

export const openTool = (meta, id) => !LOCKED.has(id) || normaliseMeta(meta).unlocked.includes(id);
// One that has not been earned is played as the first of its story.
export const openDoll = (meta, id) => (Object.hasOwn(DOLLS, id) && (!LOCKED.has(id) || normaliseMeta(meta).unlocked.includes(id)) ? id : Object.values(DOLLS).find((d) => d.story === DOLLS[id]?.story)?.id ?? 'cloth');
export function openDreams(meta) {
  const m = normaliseMeta(meta), open = REAL_DREAMS.filter((id) => !LOCKED.has(id) || m.unlocked.includes(id));
  return { open, fresh: open.filter((id) => LOCKED.has(id) && !m.seen.includes(id)) };
}
