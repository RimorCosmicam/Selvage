// How each doll fights, in the words the screens use, and the little gauge at the bottom that belongs to it.
import { glyph } from './glyphs.js';
import { DOLLS, KITS, NEEDLES } from '../sim/index.js';
import { h } from './dom.js';

export const kitOf = (dollId) => DOLLS[dollId]?.kit ?? 'sew';
export const kitWords = (kit) => KITS[kit] ?? KITS.sew;
export const toolsOf = (kit) => Object.fromEntries(Object.entries(NEEDLES).filter(([, t]) => (t.kit ?? 'sew') === kit));

// What the two buttons do, in one line each.
const LINES = {
  sew: ['Throw the needle through things.', 'Pull them together.'],
  fold: ['Hold for a wide, heavy fold.', 'Fold the floor away from you.'],
  beam: ['Hold the light on something. It burns hotter and hotter.', 'Hold to shut your lamp, let go for a flash.'],
  guard: ['Hold to block, let go to thrust. Blocked blows charge it.', 'Dare everything near to attack you.'],
  tilt: ['Hold to tip the floor. After a crash, swing it back the other way: every swing hits harder.', 'Turn the world over. Everything floats up, then drops with all you have built up.'],
  swing: ['Hook something and whirl it. Let go at full speed.', 'Make an enemy fight for you. What it hits, you hit harder.'],
  roll: ['Hold to roll. Let go to flop.', 'Hug everything close.'],
  fetch: ['Throw the ball. It bounces between enemies. Catch it where it comes down, and the next throw is bigger.', 'Bark. Everything near flies back, and a ball in the air sets off again.'],
  hunt: ['Hold to crouch, and point at enemies one after another. Let go to pounce through them all.', 'Bat an enemy away, into the others.'],
  burrow: ['Hold to dig under the floor. Let go to burst out. The longer the tunnel, the harder.', 'Let every tunnel fall in. Long ones, and closed rings, hurt most.'],
  squawk: ['Squawk, then squawk again just as the ring closes. Each one on the beat is louder.', 'Say back the last attack you saw, much louder.'],
  tail: ['Crack your tail. Hit with the very tip.', 'Drop your tail. Enemies chase it, and it bursts. A longer one grows back.'],
  spear: ['Throw the spear. It stays where it lands. Press again to call it back.', 'Leap to the spear as a jaguar, and claw everything on the way. With the spear in hand, swipe.'],
  palms: ['Hold to touch. Every touch leaves a petal, and does nothing yet.', 'Join your hands. Every petal goes off at once. Full flowers hit much harder.'],
  phone: ['Hold to frame. Let go when it is sharp: everything in the picture freezes.', 'Throw the picture. Everything that was in it comes crashing down.'],
  giant: ['Point. The giant brings down its left fist, then its right, then both.', 'Open your eyes. It sweeps the floor in front of you.'],
  star: ['Drop a tiny star. Hold to steer it through more enemies.', 'Let every star collapse. The more it caught, the bigger the bang.'],
  lines: ['Hold to spray a line wherever you point. It burns. Go all the way round something, and the line closes into a shape.', 'Set off all the paint. The more there are in a shape, the harder it goes up.'],
  dough: ['Throw dough. It sticks, and slowly rises. Wait for it to turn golden.', 'Swing the rolling pin. Every lump goes off at once. Golden ones hit hardest.'],
  mop: ['Hold to mop. The floor stays wet, and enemies slip on it.', 'Shock the water. It runs through every puddle that touches another.'],
  cab: ['Drive. Anyone in the way gets in, and the meter runs.', 'Brake. Everybody flies out. The longer the ride, the harder they land.'],
  bubble: ['Hold to blow a bubble, and roll it wherever you point. It swallows small enemies and grows.', 'Pop it. The more there are in it, and the longer you have blown, the bigger the bang.'],
  cast: ['Throw the hook at an enemy a long way off. Hook several.', 'Reel them in when the line is tight. They fly over your shoulder, onto the others.'],
  ring: ['Throw a ring. It floats back to you by itself, and rubs along whatever it meets.', 'Blow the whistle. Every ring comes in at once, with everything in its way.'],
  shells: ['Use the shell you live in. There are four sorts, and each does something else. It cracks as you go.', 'Throw it, and move into the next. A badly cracked one bursts hardest.'],
  streams: ['Pour a current across the floor. It carries enemies off. Cross two, and the water turns.', 'Let every current surge at once.'],
  cables: ['Plug an enemy in. Whatever hits one of them hits everybody on the line.', 'Ring them all. The more there are on the line, the louder.'],
};
export const buttonLines = (kit) => LINES[kit] ?? LINES.sew;

// The controls list. `key` turns an action into the player's own key.
export function controlRows(kit, key) {
  const k = kitWords(kit), hold = (text) => text.replace(/, hold$/, '');
  return [
    ['Walk', ...['up', 'left', 'down', 'right'].map(key)],
    ['Aim', 'Mouse'],
    [hold(k.main), ['fold', 'swing', 'roll', 'guard', 'hunt', 'burrow', 'phone'].includes(kit) ? 'Hold and let go, left button' : kit === 'squawk' ? 'Left button, in time' : 'Left button, hold'],
    [hold(k.other), kit === 'beam' ? 'Hold and let go, right button or ' : 'Right button or ', key('pull')],
    ['Dash', key('dash')],
  ];
}
export const touchControls = (kit) => {
  const k = kitWords(kit);
  return `Drag on the left to walk. The buttons on the right: ${k.main.replace(/, hold$/, ' (hold)').toLowerCase()}, ${k.other.replace(/, hold$/, ' (hold)').toLowerCase()}, and dash.`;
};

// The dream's own words talk about slams, which only the sewing doll does.
export const ruleTextFor = (dream, kit) => (dream?.rule === 'spot' && kit !== 'sew'
  ? 'A pool of light wanders the stage. Blows that land in it hit much harder.' : dream?.ruleText ?? '');

const clamp01 = (v) => Math.max(0, Math.min(1, v || 0));

// What the gauge shows: a word, how full it is, a mood for its colour, and a small bar for each helper or stuck thing.
const READ = {
  fold(k) {
    const strong = k.page > 0 || k.glide > 0;
    return { word: strong ? 'Next fold is double' : k.charging ? 'Folding' : k.cd > 0 ? 'Floor is settling' : 'Fold ready', fill: k.charging ? k.charge : 1 - clamp01(k.cd / (k.cdMax || 1)), mood: strong ? 'strong' : k.charge >= 1 ? 'full' : '' };
  },
  beam(k) {
    if (k.shut != null) return { word: k.shut >= 1 ? 'Full flash' : 'Saving a flash', fill: k.shut, mood: k.shut >= 1 ? 'full' : 'strong' };
    const oil = clamp01(k.oil);
    return { word: k.dim ? 'Out of oil' : k.free > 0 ? 'Afterglow' : 'Oil', fill: oil, mood: k.dim || oil < 0.2 ? 'weak' : k.on ? 'strong' : 'full' };
  },
  // The bar is the thrust; the small one, how soon he can dare them again.
  guard(k) {
    return { word: k.charge >= 0.99 ? 'Let go!' : k.up ? (k.left < 0.3 ? 'Arms are tired' : 'On guard') : k.rest > 0 ? 'At ease' : 'Ready to dare', fill: k.charge, mood: k.charge >= 0.99 ? 'full' : k.up && k.left < 0.3 ? 'weak' : 'strong', pips: [k.rest > 0 ? 1 - clamp01(k.rest / (k.restMax || 1)) : 1] };
  },
  // The bar is how soon the world can be turned over again; the pips, how far the swinging has built up.
  tilt(k) {
    const n = Math.round((k.swing || 0) / 0.5), ready = !(k.cd > 0);
    return { word: k.turn ? 'Upside down' : k.on && k.steady < 0.4 ? 'Tip it the other way' : n >= 3 ? 'Turn it over!' : ready ? 'Ready to turn over' : 'Snow is settling', fill: k.turn ? 1 : ready ? 1 : 1 - clamp01(k.cd / (k.cdMax || 1)), mood: k.on && k.steady < 0.4 ? 'weak' : n >= 3 && ready ? 'strong' : ready ? 'full' : '',
      pips: [0, 1, 2].map((i) => (i < n ? 1 : 0)) };
  },
  // The bar is how soon she can take over another enemy.
  swing(k) {
    const list = k.puppets ?? [], ready = !(k.cd > 0);
    const word = { bar: 'Whirling the bar', foe: 'Whirling an enemy', bag: 'Whirling a sandbag' }[k.held?.kind] ?? (ready ? 'Strings ready' : 'Strings resting');
    return { word, fill: k.held ? k.held.power : ready ? 1 : 1 - clamp01(k.cd / (k.cdMax || 1)), mood: k.held ? (k.held.power >= 1 ? 'full' : 'strong') : ready ? 'full' : '',
      pips: Array.from({ length: Math.max(k.max || 0, list.length) }, (_, i) => clamp01(list[i]?.left)) };
  },
  roll(k) {
    const n = k.stuck?.length ?? 0, b = k.blocks || 0, breath = clamp01(k.breath);
    return { word: `${k.hug != null ? 'Hugging' : k.rolling ? 'Rolling' : 'Breath'}${b ? `, ${b} block${b === 1 ? '' : 's'}` : ''}`, fill: breath,
      mood: k.rolling ? (breath < 0.25 ? 'weak' : 'strong') : 'full', pips: Array.from({ length: Math.max(k.hold || 0, n) }, (_, i) => (i < n ? 1 : 0)) };
  },
  // The bar is the bark; the pips, catches in a row.
  fetch(k) {
    const up = k.ball?.state === 'up', ready = !(k.bark > 0);
    return { word: up ? 'Catch it!' : k.ball?.state === 'down' ? 'Go and get it' : k.ball ? 'There it goes' : k.streak >= 5 ? 'Good dog!' : 'Ready to throw', fill: ready ? 1 : 1 - clamp01(k.bark / (k.barkMax || 1)), mood: up ? 'strong' : k.ball?.state === 'down' ? 'weak' : ready ? 'full' : '', pips: [0, 1, 2, 3, 4].map((i) => (i < k.streak ? 1 : 0)) };
  },
  hunt(k) {
    const n = k.marks?.length ?? 0;
    return { word: k.leap ? 'Pouncing' : k.low ? (n >= k.max ? 'Let go!' : n ? `${n} chosen` : 'Point at them') : k.hot > 0 ? 'The zoomies' : k.cd > 0 ? 'Washing a paw' : 'Ready to crouch', fill: clamp01(k.breath), mood: k.low ? (n >= k.max ? 'full' : k.breath < 0.25 ? 'weak' : 'strong') : 'full', pips: Array.from({ length: k.max || 0 }, (_, i) => (i < n ? 1 : 0)) };
  },
  // The bar is breath under the floor; the pips, how much tunnel there is to let fall.
  burrow(k) {
    const long = clamp01((k.total || 0) / (k.most || 1));
    return { word: k.under ? (k.breath < 0.25 ? 'Out of breath' : 'Digging') : long > 0.75 ? 'Let them fall in!' : long > 0.1 ? 'Tunnels are open' : 'Ready to dig', fill: clamp01(k.breath), mood: k.under ? (k.breath < 0.25 ? 'weak' : 'strong') : 'full', pips: [0, 1, 2, 3].map((i) => clamp01(long * 4 - i)) };
  },
  // The bar runs towards the beat; the pips, how loud it has got.
  squawk(k) {
    const heard = { charge: 'Say a charge', shot: 'Say a shot', slam: 'Say a slam', swing: 'Say a swing' }[k.heard?.at(-1)], now = k.beat !== null && Math.abs(k.beat - k.gap) <= k.early;
    return { word: now ? 'Now!' : heard ?? (k.beat !== null ? 'Wait for it' : 'Ready to squawk'), fill: k.beat === null ? 0 : clamp01(k.beat / k.gap), mood: now ? 'full' : 'strong', pips: [0, 1, 2, 3].map((i) => (i < k.streak ? 1 : 0)) };
  },
  tail(k) {
    const whole = k.grown >= 1;
    return { word: !whole ? 'Growing back' : k.run >= 5 ? 'Perfect tips!' : k.run ? `${k.run} tip${k.run === 1 ? '' : 's'} in a row` : 'Ready to drop', fill: clamp01(k.grown), mood: !whole ? 'weak' : k.run >= 5 ? 'strong' : 'full', pips: [0, 1, 2, 3, 4].map((i) => (i < k.run ? 1 : 0)) };
  },
  // ---- the ones who work at night
  // The bar is how soon the paint can be set off again; the pips, the shapes that are waiting.
  lines(k) {
    const n = k.shapes?.length ?? 0;
    return { word: k.inside ? `${k.inside} caught${k.inside > 1 ? ', now!' : ''}` : n ? 'A shape is ready' : k.tip?.on ? 'Painting' : 'Ready to paint', fill: 1 - clamp01(k.cd / (k.cdMax || 1)), mood: k.inside > 1 ? 'full' : 'strong', pips: [0, 1, 2, 3, 4].map((i) => (i < n ? 1 : 0)) };
  },
  // The pips are the lumps out there; the bar, how many of those are golden.
  dough(k) {
    const n = k.lumps?.length ?? 0, g = k.lumps?.filter((q) => q.state === 'gold').length ?? 0;
    return { word: g ? `${g} golden${g > 1 ? ', now!' : '!'}` : n ? 'Rising' : 'Ready to bake', fill: n ? g / n : 0, mood: g > 1 ? 'full' : 'strong', pips: Array.from({ length: Math.max(k.room || 0, n) }, (_, i) => { const q = k.lumps?.[i]; return q ? (q.state === 'gold' ? 1 : 0.2 + 0.6 * clamp01(q.rise)) : 0; }) };
  },
  mop(k) {
    const n = k.linked || 0, ready = !(k.cd > 0);
    return { word: !ready ? 'Charging up' : n ? `${n} puddle${n === 1 ? '' : 's'} joined up` : k.wet?.length ? 'Go to the water' : 'Mop the floor', fill: ready ? 1 : 1 - clamp01(k.cd / (k.cdMax || 1)), mood: !ready ? '' : n >= 8 ? 'full' : 'strong', pips: [0, 1, 2, 3].map((i) => clamp01(n / 3 - i)) };
  },
  // The bar is petrol until somebody gets in; from then on it is the meter.
  cab(k) {
    const n = k.stuck?.length ?? 0;
    return { word: k.rolling ? (n ? (k.meter >= 1 ? 'Full fare! Brake!' : 'The meter is running') : 'For hire') : k.breath < 0.98 ? 'Filling up' : 'Ready to drive', fill: k.rolling && n ? clamp01(k.meter) : clamp01(k.breath), mood: k.meter >= 1 && n ? 'full' : k.rolling && k.breath < 0.25 ? 'weak' : 'strong', pips: Array.from({ length: Math.max(k.hold || 0, n) }, (_, i) => (i < n ? 1 : 0)) };
  },
  // ---- the ones who are under water
  // The bar is how much breath is in the biggest bubble; the pips, who is in there.
  bubble(k) {
    const b = k.bubbles || [], n = k.inside || 0, all = (k.room || 6) * Math.max(1, b.length), air = Math.max(0, ...b.map((q) => q.air));
    return { word: !b.length ? (k.cd > 0 ? 'Breathing in' : 'Ready to blow') : n >= all ? 'Full! Pop it!' : n ? `${n} inside${n > 2 ? ', pop it!' : ''}` : air >= 1 ? 'As big as it gets' : 'Roll it into them', fill: clamp01(air), mood: n > 2 || n >= all ? 'full' : b.length ? 'strong' : '', pips: Array.from({ length: Math.min(12, all) }, (_, i) => (i < n ? 1 : 0)) };
  },
  // The bar is how tight the line is; the pips, who is on it.
  cast(k) {
    const n = k.on || 0;
    return { word: n ? (k.taut ? 'Tight. Reel in!' : 'Slack. Wait') : k.hooks?.length ? 'There it goes' : 'Ready to cast', fill: n ? clamp01(k.tight) : 1, mood: n && k.taut ? 'full' : n ? 'weak' : 'strong', pips: Array.from({ length: Math.max(k.max || 0, n) }, (_, i) => (i < n ? 1 : 0)) };
  },
  // The pips are the rings: the full ones are in hand.
  ring(k) {
    const ready = !(k.cd > 0), n = k.out || 0;
    return { word: k._sweep ? 'Everybody in!' : n ? `${n} out there${n > 1 ? ', whistle!' : ''}` : 'Rings in hand', fill: ready ? 1 : 1 - clamp01(k.cd / (k.cdMax || 1)), mood: n > 1 && ready ? 'full' : 'strong', pips: Array.from({ length: k.max || 0 }, (_, i) => (i < k.hand ? 1 : 0)) };
  },
  // The bar is how much of the shell is left; the pips, the ones that are waiting.
  shells(k) {
    const names = { conch: 'Conch: a blast', auger: 'Auger: a long jab', scallop: 'Scallop: a wide slap', urchin: 'Urchin: a prickly lob' };
    return { word: !k.shell ? 'Nothing on!' : k.wear >= 0.7 ? 'Cracked. Throw it!' : names[k.shell], fill: k.shell ? 1 - clamp01(k.wear) : 0, mood: !k.shell ? 'weak' : k.wear >= 0.7 ? 'full' : 'strong', pips: Array.from({ length: k.room || 0 }, (_, i) => (i < k.next.length ? 1 : i === k.next.length ? 0.9 * clamp01(k.find) : 0)) };
  },
  streams(k) {
    const n = k.streams?.length ?? 0, ready = !(k.cd > 0);
    return { word: !ready ? 'Filling up' : k.whirls?.length ? 'The water turns. Surge!' : k.swept > 1 ? `${k.swept} in the stream` : n ? 'Pour one across it' : 'Ready to pour', fill: ready ? 1 : 1 - clamp01(k.cd / (k.cdMax || 1)), mood: !ready ? '' : k.whirls?.length || k.swept > 2 ? 'full' : 'strong', pips: Array.from({ length: k.max || 0 }, (_, i) => (i < n ? 1 - clamp01(k.streams[i].t / (k.streams[i].life || 1)) * 0.8 : 0)) };
  },
  cables(k) {
    const n = k.line?.length ?? 0, ready = !(k.call > 0);
    return { word: !ready ? 'Hanging up' : n >= k.max ? 'Everybody is on. Ring!' : n ? `${n} on the line` : 'Nobody on the line', fill: ready ? 1 : 1 - clamp01(k.call / (k.callMax || 1)), mood: !ready ? '' : n >= k.max ? 'full' : n ? 'strong' : 'weak', pips: Array.from({ length: Math.max(k.max || 0, n) }, (_, i) => (i < n ? 1 : 0)) };
  },
};

export function createGauge() {
  const icon = h('span', { class: 'sv-gauge-icon', 'aria-hidden': 'true' });
  const word = h('span', { class: 'sv-gauge-word' });
  const fill = h('i');
  const bar = h('div', { class: 'sv-gauge-bar' }, fill);
  const pips = h('div', { class: 'sv-gauge-pips' });
  const el = h('div', { class: 'sv-gauge', hidden: true }, icon, h('div', { class: 'sv-gauge-body' }, word, bar), pips);
  return {
    el,
    update(state, kit, when) {
      const k = state.kit, read = k && READ[kit]?.(k, state.player);
      if (!read) return;
      when('gaugeKit', `${kit}|${state.needleId}`, () => { el.dataset.kit = kit; icon.replaceChildren(glyph(NEEDLES[state.needleId]?.icon)); });
      when('gaugeWord', read.word, (v) => { word.textContent = v; });
      when('gaugeMood', read.mood ?? '', (v) => { el.dataset.mood = v; });
      when('gaugeFill', Math.round(clamp01(read.fill) * 100), (v) => { fill.style.transform = `scaleX(${v / 100})`; });
      const list = read.pips ?? [];
      when('gaugePipCount', list.length, (n) => { pips.replaceChildren(...Array.from({ length: n }, () => h('span', {}, h('i')))); });
      when('gaugePips', list.map((v) => Math.round(v * 24)).join(), () => list.forEach((v, i) => {
        pips.children[i].classList.toggle('on', v > 0);
        pips.children[i].firstChild.style.transform = `scaleY(${v})`;
      }));
    },
  };
}
