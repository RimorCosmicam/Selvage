// Stops between dreams: shops and strange encounters.
import { CHARMS, PLAYER } from './defs.js';
import { clamp, emit, pick, rand, shuffle } from './util.js';
import { dealCharms, giveCharm, loseCharm, losable } from './charms.js';
import { dealRaise, giveKeepsake } from './keepsakes.js';
import { addWink, changeMaxHp, heal } from './combat.js';

export function openStop(s, kind) {
  s._stops[kind]++;
  if (kind === 'shop') openShop(s); else openEncounter(s);
}

// ---- shop
function openShop(s) {
  const price = (n) => Math.round(n * (s.knots >= 3 ? 1.3 : 1));
  const item = (kind, id, name, desc, icon, cost) => ({ kind, id, name, desc, icon, family: null, cost: null, rare: false, price: price(cost), sold: false });
  const items = dealCharms(s, 3, { fusions: false, rare: rand(s) < 0.4 }).map((c) => ({ kind: 'charm', id: c.id, name: c.name, desc: c.desc, icon: c.icon,
    family: c.family, cost: c.cost, rare: c.rare, price: price(c.rare ? 30 : c.cost ? 14 : 18), sold: false }));
  const raise = dealRaise(s);
  if (raise) items.push({ ...item('keepsake', raise.id, raise.name, raise.desc, raise.icon, 12 + 3 * raise.level), level: raise.level });
  items.push(item('heal', 'heal', 'A Handful of Wool', 'Heal 3 hearts.', 'lifesaver', 7));
  if (s.player.winks < PLAYER.maxWinks && (s.chapter < 2 || rand(s) < 0.35)) items.push(item('wink', 'wink', 'A Spare Wink', 'If you fall, you get up once more.', 'wink', 50 + 30 * s._winksBought));
  items.push(item('reroll', 'reroll', 'A Loose Button', 'Look again at a charm choice, once.', 'reroll', 6));
  s.shop = { items };
  s.phase = 'shop';
  emit(s, 'shopOffer');
}

export function buyItem(s, i) {
  const q = s.phase === 'shop' && s.shop.items[i];
  if (!q || q.sold || s.beads < q.price) return false;
  if (q.kind === 'heal' && s.player.hp >= s.player.maxHp) return false;
  if (q.kind === 'wink' && s.player.winks >= PLAYER.maxWinks) return false;
  s.beads -= q.price; q.sold = true;
  if (q.kind === 'charm') giveCharm(s, q.id);
  else if (q.kind === 'keepsake') giveKeepsake(s, q.id);
  else if (q.kind === 'heal') heal(s, 3);
  else if (q.kind === 'wink') { addWink(s); s._winksBought++; } else s.rerolls++;
  emit(s, 'buy', { id: q.id });
  return true;
}

// ---- encounters
const loseHearts = (s, n) => { s.player.hp = Math.max(1, s.player.hp - n); };
const pay = (s, n) => { s.beads = Math.max(0, s.beads - n); };
function gift(s, test) {
  const c = dealCharms(s, 40, { fusions: false }).filter(test);
  if (!c.length) { s.beads += 12; return 'You find 12 beads instead.'; }
  const got = pick(s, c);
  giveCharm(s, got.id);
  return `You gain ${got.name}.`;
}
const plain = (c) => !c.cost && !c.rare;
const cost = (n) => (s) => s.beads >= n;
const always = () => true;
const fewWinks = (s) => s.player.winks < PLAYER.maxWinks;

const ENCOUNTERS = [
  { id: 'mender', title: 'The Blind Mender', text: 'An old thimble sits by a lamp that is not lit. It turns your arm over and finds every torn place. "Hold still," it says. "I used to do this for all of you."',
    options: [
      { label: 'Let it mend you', hint: 'Heal every heart', on: always, run: (s) => { heal(s, 99); return 'It works slowly. When it is done it does not want to let go of your hand.'; } },
      { label: 'Ask it to teach you', hint: '10 beads: gain a charm', on: cost(10), run: (s) => { pay(s, 10); return `It shows you once, and you remember. ${gift(s, plain)}`; } },
    ] },
  { id: 'glove', title: 'One Glove', text: 'A child\'s glove lies on the path, palm up. It has been waiting for the other one so long that moss has grown between the fingers.',
    options: [
      { label: 'Wait with it a while', hint: 'Heal 3 hearts', on: always, run: (s) => { heal(s, 3); return 'Nobody comes. It is still nice to sit down.'; } },
      { label: 'Take the beads from its cuff', hint: 'Gain 16 beads, lose 1 heart', on: always, run: (s) => { s.beads += 16; loseHearts(s, 1); return 'The thread comes away easily. You wish it had not.'; } },
    ] },
  { id: 'well', title: 'The Button Well', text: 'Someone has dropped buttons down this well for years, one for every wish. You can hear them settling at the bottom. None of them were answered.',
    options: [
      { label: 'Drop in some beads', hint: '8 beads: an even chance of a rare charm', on: cost(8), run: (s) => { pay(s, 8); return rand(s) < 0.5 ? `Something floats up. ${gift(s, (c) => c.rare)}` : 'You wait for the splash. It does not come.'; } },
      { label: 'Reach down into the dark', hint: 'Likely 20 beads, or lose 2 hearts', on: always, run: (s) => { if (rand(s) < 0.65) { s.beads += 20; return 'Your hand closes on other people\'s wishes. You gain 20 beads.'; } loseHearts(s, 2); return 'Something down there holds on for a moment. You lose 2 hearts.'; } },
      { label: 'Leave it be', hint: 'Nothing happens', on: always, run: () => 'You make a wish without paying for it.' },
    ] },
  { id: 'unfinished', title: 'A Doll Like You', text: 'She has your face, but nobody finished sewing her. There is no stuffing in her chest. She asks if it hurts, being whole.',
    options: [
      { label: 'Give her some of yours', hint: 'Lose 1 heart for good, gain 1 wink', on: (s) => fewWinks(s) && s.player.maxHp > 3, run: (s) => { changeMaxHp(s, -1); addWink(s); return 'She closes her eyes for the first time. She promises to dream of you.'; } },
      { label: 'Ask for her thread', hint: 'Gain a brass charm', on: always, run: (s) => `She unwinds it without a word. ${gift(s, (c) => c.family === 'brass' && plain(c))}` },
      { label: 'Tell her it does, sometimes', hint: 'Heal 2 hearts', on: always, run: (s) => { heal(s, 2); return 'She nods, as if she had thought so.'; } },
    ] },
  { id: 'letters', title: 'Unopened Letters', text: 'A drawer has been left out in the grass, full of letters. All of them are addressed to the same house. The house is not here any more.',
    options: [
      { label: 'Burn them for warmth', hint: 'Lose a random charm, gain a rare one', on: (s) => losable(s).length > 0, run: (s) => { const lost = pick(s, losable(s)); loseCharm(s, lost.id); return `They burn quickly. You lose ${CHARMS[lost.id].name}. ${gift(s, (c) => c.rare && c.id !== lost.id)}`; } },
      { label: 'Read one', hint: 'Gain 2 rerolls', on: always, run: (s) => { s.rerolls += 2; return 'It only says that the pears are ripe, and to come soon.'; } },
      { label: 'Close the drawer', hint: 'Gain 6 beads', on: always, run: (s) => { s.beads += 6; return 'Some beads had rolled into the corner. You keep them.'; } },
    ] },
  { id: 'lullaby', title: 'Half a Lullaby', text: 'A small brass bird sings the first half of a song and stops. After a while it starts again. It looks at you each time it stops.',
    options: [
      { label: 'Sing the rest', hint: 'An even chance: heal fully, or lose 1 heart', on: always, run: (s) => { if (rand(s) < 0.5) { heal(s, 99); return 'You knew it after all. The bird folds its wings. You heal every heart.'; } loseHearts(s, 1); return 'You get the words wrong. It hurts more than you expected. You lose 1 heart.'; } },
      { label: 'Take its winding key', hint: 'Gain 14 beads', on: always, run: (s) => { s.beads += 14; return 'It is worth 14 beads. The path is very quiet afterwards.'; } },
    ] },
  { id: 'moths', title: 'The Moth Keeper', text: 'He keeps moths in a coat that used to be his father\'s. They have eaten most of it. "They only take what I was not using," he says.',
    options: [
      { label: 'Let the moths choose', hint: 'Lose a random charm, gain two', on: (s) => losable(s).length > 0, run: (s) => { const lost = pick(s, losable(s)); loseCharm(s, lost.id); const other = (c) => plain(c) && c.id !== lost.id; return `They take ${CHARMS[lost.id].name}. ${gift(s, other)} ${gift(s, other)}`; } },
      { label: 'Buy a warm sleeve', hint: '8 beads: 1 more heart', on: cost(8), run: (s) => { pay(s, 8); changeMaxHp(s, 1); return 'It still smells of somebody. You have 1 more heart.'; } },
      { label: 'Say goodnight', hint: 'Heal 1 heart', on: always, run: (s) => { heal(s, 1); return 'He lifts one empty cuff and waves.'; } },
    ] },
  { id: 'hand', title: 'The Sleeper\'s Hand', text: 'A hand as large as a house rests on the hill, open. It belongs to whoever is dreaming this. The fingers twitch. They have not slept in a long time.',
    options: [
      { label: 'Tuck it in', hint: '24 beads: gain 1 wink', on: (s) => s.beads >= 24 && fewWinks(s), run: (s) => { pay(s, 24); addWink(s); return 'You sew a small blanket out of what you have. The hand grows heavy and still.'; } },
      { label: 'Hold one finger', hint: '1 more heart', on: always, run: (s) => { changeMaxHp(s, 1); return 'It is warm. For a moment it holds you back.'; } },
      { label: 'Prick it with a pin', hint: 'Gain a charm that has a price', on: always, run: (s) => `Somewhere above you, somebody gasps. ${gift(s, (c) => !!c.cost)}` },
    ] },
];

function openEncounter(s) {
  const fresh = ENCOUNTERS.filter((e) => !s._met.includes(e.id)), e = shuffle(s, fresh.length ? fresh : [...ENCOUNTERS])[0];
  s._met.push(e.id);
  s.encounter = { id: e.id, title: e.title, text: e.text, options: e.options.map((o) => ({ label: o.label, hint: o.hint, enabled: !!o.on(s) })), result: null };
  s.phase = 'encounter';
  emit(s, 'encounter', { id: e.id });
}

export function chooseEncounter(s, i) {
  const o = s.phase === 'encounter' && s.encounter.result === null && s.encounter.options[i];
  if (!o || !o.enabled) return false;
  s.encounter.result = ENCOUNTERS.find((e) => e.id === s.encounter.id).options[i].run(s);
  s.encounter.options.forEach((q) => { q.enabled = false; });
  s.player.hp = clamp(s.player.hp, 1, s.player.maxHp);
  emit(s, 'encounterChosen', { id: s.encounter.id, option: i });
  return true;
}
