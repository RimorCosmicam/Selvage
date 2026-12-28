// One tune in many rooms. Every dream plays the opening of the lullaby in its own mode and instruments,
// and only the ending plays it whole.
const IONIAN = [0, 2, 4, 5, 7, 9, 11], DORIAN = [0, 2, 3, 5, 7, 9, 10], LYDIAN = [0, 2, 4, 6, 7, 9, 11];
const AEOLIAN = [0, 2, 3, 5, 7, 8, 10], PHRYGIAN = [0, 1, 3, 5, 7, 8, 10], MIXOLYDIAN = [0, 2, 4, 5, 7, 9, 10];
const HARMONIC = [0, 2, 3, 5, 7, 8, 11];
const HIJAZ = [0, 1, 4, 5, 7, 8, 10], WHOLE = [0, 2, 4, 6, 8, 10];

// SCORES are the quiet rooms: a few notes over a pad. TRACKS are the dreams: a whole band, with three pieces for each
// (walking, fighting, and the guardian).
// tired: how far the players slow down at the end of every four bars.
// root: midi note. lead and under: instruments. octave: where the tune sits. dark: pad filter in Hz.
export const SCORES = {
  // The menu is the theatre's waltz on a music box: same key, same chords, the orchestra not yet seated.
  menu: { bpm: 60, beats: 3, root: 53, scale: IONIAN, chords: [0, 3, 1, 4, 5, 3, 4, 0], lead: 'box', under: 'piano', octave: 1, pad: 0.8, dark: 520, tired: 0.25 },
  encounter: { bpm: 46, beats: 4, root: 53, scale: DORIAN, chords: [0, 3], lead: 'piano', under: 'glass', octave: 0, pad: 0.8, dark: 420 },
  lost: { bpm: 44, beats: 3, root: 50, scale: AEOLIAN, chords: [0, 5], lead: 'piano', under: 'glass', octave: 0, pad: 0.8, dark: 360 },
  won: { bpm: 60, beats: 3, root: 55, scale: IONIAN, chords: [0], lead: 'box', under: 'piano', octave: 1, pad: 1, dark: 700 },
};

// [eighth-note step, scale degree] over two bars, for three and four beats to the bar.
export const MOTIF = {
  3: [[0, 4], [2, 2], [4, 4], [6, 5], [10, 4]],
  4: [[0, 4], [3, 2], [6, 4], [8, 5], [14, 4]],
};

export const LULLABY = {
  chords: [0, 3, 0, 4, 1, 0, 4, 0],
  notes: [
    [0, 4], [2, 2], [4, 4], [6, 5], [10, 4], [12, 2], [14, 0], [16, 2], [18, 1],
    [24, 3], [26, 1], [28, 3], [30, 4], [34, 2], [36, 1], [38, 2], [40, -1], [42, 0],
  ],
};

// ---------------------------------------------------------------- the band
// Sixteen steps to a bar. x loud, o soft.
// k kick, s snare, h closed hat, o open hat, r rim, c shaker, t low drum
export const DRUMS = {
  stroll:  { k: 'x.....o...x.....', r: '....x.......x...', c: 'o.x.o.x.o.x.o.xo' },
  lofi:    { k: 'x......x..x.....', s: '....o.......o..o', h: 'x.o.x.oox.o.x.o.' },
  bossa:   { k: 'x..ox..ox..ox..o', r: 'x..x..x...x..x..', c: 'xoooxoooxoooxooo' },
  dub:     { k: '........x.......', r: '........x..o..o.', h: '..x...x...x...xo', c: 'o...o...o...o...' },
  shuffle: { k: 'x.......x.o.....', s: '....o..o....o..o', h: 'x..ox..ox..ox..o' },
  brush:   { k: 'x.........o.....', r: '............x...', c: 'x...x.oox...x.oo' },
  trip:    { k: 'x..o......x.....', s: '....x.......x...', h: 'o.o.o.ooo.o.o.o.' },
  house:   { k: 'x...x...x...x...', c: 'o.o.o.o.o.o.o.oo', o: '..o...o...o...o.' },
  funk:    { k: 'x.x...x...x..x..', s: '....x..o.o..x..o', h: 'xoxoxoxoxoxoxo..', o: '..............x.' },
  break:   { k: 'x.x.......xx....', s: '....x..o.o..x..o', h: 'x.x.x.x.x.x.x.x.', o: '..............o.' },
  disco:   { k: 'x...x...x...x...', s: '....x.......x...', h: 'x.oox.oox.oox.oo', o: '..x...x...x...x.' },
  samba:   { k: 'x..ox..ox..ox..o', s: 'o..x..o.x..x.o..', c: 'xooxxooxxooxxoox', t: '......x.......xx' },
  steppers:{ k: 'x...x...x...x...', r: '......x..x....x.', s: '........x.......', h: 'x.xxx.xxx.xxx.xx' },
  swing:   { k: 'x...o...x...o...', s: '....x..o....x.oo', h: 'x...x..ox...x..o', o: '....o.......o...' },
  train:   { k: 'x.....x.x.....x.', s: 'ooxoooxoooxoooxo', h: '..x...x...x...x.' },
  stomp:   { k: 'x..x..x.x..x....', s: '....x.......x..o', h: 'x.x.x.x.x.x.x.xx', t: '..............xx' },
  drive:   { k: 'x...x...x..xx...', s: '....x.......x.o.', h: 'xoxoxoxoxoxoxoxo', o: '..x.......x.....' },
  heavy:   { k: 'x..x......x..x..', s: '........x......o', h: 'x.xxx.xxx.xxx.xx', t: 'x.....x.....x.x.' },
  heart:   { k: 'x..o........x..o', t: '........o.......', c: '....o.......o.o.' },
  circle:  { k: 'x.....x...x.....', t: '..x.x..x..x.x.xx', c: 'xoxoxoxoxoxoxoxo', r: '....x.......x...' },
  acid:    { k: 'x...x...x...x...', h: 'oxoxoxoxoxoxoxox', o: '..x...x...x...x.', r: '...x..x....x..x.', s: '....o.......x...' },
  jungle:  { k: 'x.x.......x..x..', s: '....x..x.x..x..x', h: 'xoxxxoxxxoxxxoxx', t: '..............x.' },
  // A drum break to be cut to pieces: see chops below.
  amen:    { k: 'x.x.......xx....', s: '....x..o.o..x..o', h: 'x.x.x.x.x.x.x.x.', o: '..........x.....' },
  gallop:  { k: 'x..ox..ox..ox.oo', s: '....x.......x...', h: 'x...x...x...x...', o: '..o...o...o...o.' },
};

/**
 * One bar of the break, cut up and put back wrong. The cuts are written down, not thrown: bar 5 is always bar 5, so it can be learned.
 * how: 0 as it was played, 1 in ribbons. Gives [{ at, d, v, up }]: when in sixteenths, k s h o or c, how hard, and how much faster it is spun.
 */
const cut = new Map();
export function chops(barNo, how) {
  const bar = barNo % 32, key = `${bar}|${how}`;
  if (cut.has(key)) return cut.get(key);
  let seed = 91 + bar * 37; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 4; i++) r();
  const D = DRUMS.amen, out = [], loud = { x: 1, o: 0.42 }, last = bar % 4 === 3;
  const slice = (from, to, n, up = 1) => { for (let i = 0; i < n; i++) for (const d of ['k', 's', 'h', 'o']) { const v = loud[D[d][(from + i) % 16]]; if (v) out.push({ at: to + i, d, v, up }); } };
  for (let q = 0; q < 8; q++) {
    const to = q * 2, anchor = q === 0 || q === 2 || q === 6, c = r(), wild = how * (last ? 1.35 : 0.8);
    if (last && q >= 4 && how > 0.5) { // the end of every fourth bar falls down the stairs, a different flight each time
      if (q > 4) continue;
      const kind = (bar >> 2) % 4;
      if (kind === 0) for (let i = 0; i < 16; i++) out.push({ at: 8 + i / 2, d: 's', v: 0.35 + i * 0.045, up: 0.8 + i * 0.075 }); // a roll, winding up
      else if (kind === 1) for (let i = 0, t = 0; t < 8; i++) { out.push({ at: 8 + t, d: i % 3 ? 's' : 'k', v: 0.9 - (i % 3) * 0.2, up: 1.5 - t * 0.09 }); t += Math.max(0.25, 1.5 - i * 0.12); } // a dropped ball
      else if (kind === 2) for (let i = 0; i < 12; i++) out.push({ at: 8 + i * 2 / 3, d: 'ksh'[i % 3], v: 0.95 - (i % 3) * 0.22, up: 1 + (i % 6) * 0.06 }); // threes against four
      else { slice(4, 8, 2); slice(4, 10, 2, 1.25); slice(4, 12, 1, 1.5); out.push({ at: 14, d: 'k', v: 1, up: 0.8 }); } // one hit, higher and higher, then nothing at all
      continue;
    }
    if (!anchor && c < wild * 0.34) { const n = [4, 6, 8][(r() * 3) | 0], d = r() < 0.7 ? 's' : 'h', way = r() < 0.5 ? 0.07 : -0.05; for (let i = 0; i < n; i++) out.push({ at: to + i * 2 / n, d, v: 0.4 + (i / n) * 0.5, up: 1.05 + i * way }); }
    else if (!anchor && c < wild * 0.6) { const from = [0, 4, 10][(r() * 3) | 0]; for (let i = 0; i < 4; i++) for (const d of ['k', 's']) { const v = loud[D[d][from]]; if (v) out.push({ at: to + i / 2, d, v: v * (1 - i * 0.16), up: 1 - i * 0.09 }); } }
    else if (!anchor && c < wild * 0.95) slice([0, 2, 4, 10, 12][(r() * 5) | 0], to, 2, r() < 0.3 ? 1.3 : 1);
    else slice(to, to, 2);
  }
  if (bar % 8 === 0) out.push({ at: 0, d: 'c', v: 1, up: 1 });
  out.sort((a, b) => a.at - b.at); cut.set(key, out);
  return out;
}

// R root, O the root above, 5 fifth, 7 seventh, 3 third, a: a half step below where the next bar begins. Capitals and
// digits ring until the next note; a comma cuts them short.
export const BASS = {
  walkin: 'R,....R,5,..O,..', lazy: 'R...,.R,..5,..7,', bossa: 'R..5,.R.O..5,.a,', dub: 'R..R,.....O,7,5,', soul: 'R,..R,O,..5,7,a,',
  amble: 'R...5...O...5.a,', deep: 'R.....,...7,O...', offbeat: '..R,..R,..O,..5,',
  funk: 'R,.O,.R,.R,7,.5,', slap: 'R,R,..O,..7,O,a,', disco: 'R,O,R,O,R,O,R,O,', octaves: 'R,.OR,.O5,.O7,.O', samba: 'R..5,.5,R..O,.5,',
  steps: 'R,R,..R,R,O,..7,', swing: 'R...3...5...a...', chug: 'R,R,R,O,R,R,7,5,', growl: 'R..R,.R,.,O,7,a,', march: 'R,..R,..R,..5,a,', gallop: 'R,RRR,RRO,OO7,75', stalk: 'R...a,R.....7,5,',
};
// When the chords are struck. x short, L long.
export const COMP = {
  sit: 'L.........x.....', push: '...x..L....x....', off: '..x...x...x...x.', skank: '....x.......x...', chop: '..x..x....x..x..', bossa: 'x..x...x..x..x..', charleston: 'x.....x.........',
  stab: 'x..x..x.........', wah: '..xx.x..x.xx.x.x', held: 'L...............', pump: '..x...x...x...xx', hit: 'x.....x.....x...',
};

const w = (bpm, swing, scale, chords, drums, bass, comp, chordy, lead, hook, more = {}) => ({ bpm, swing, scale, chords, drums, bass, comp, chordy, lead, hook, octave: 1, pad: 0.5, dark: 700, ...more });
// Hooks are [step, scale degree] over two bars. Walking, most of them are the lullaby with a limp of its own.
const DREAM = {
  quilt: { root: 55, // a porch, and somebody tapping a tin cup
    walk: w(88, 0.2, IONIAN, [0, 5, 3, 4], 'stroll', 'walkin', 'push', 'rhodes', 'piano', [[0, 4], [3, 2], [6, 4], [8, 5], [14, 4], [19, 2], [22, 1], [24, 2]]),
    fight: w(108, 0.16, MIXOLYDIAN, [0, 0, 3, 6], 'funk', 'funk', 'chop', 'clav', 'marimba', [[0, 4], [2, 4], [3, 6], [6, 4], [10, 2], [12, 0], [16, 4], [18, 4], [19, 6], [22, 7], [26, 6], [28, 4]]),
    boss: w(116, 0.12, DORIAN, [0, 0, 5, 4], 'stomp', 'slap', 'stab', 'brass', 'organ', [[0, 0], [3, 0], [6, 2], [8, 3], [11, 2], [14, 0], [16, 0], [19, 0], [22, 4], [24, 3], [27, 2], [30, 1]]) },
  theatre: { root: 53, // a pit band after hours
    walk: w(104, 0.3, IONIAN, [0, 5, 1, 4], 'brush', 'amble', 'charleston', 'rhodes', 'clarinet', [[0, 4], [4, 2], [7, 4], [12, 5], [16, 4], [23, 2], [24, 1], [28, 0]]),
    fight: w(138, 0.3, DORIAN, [0, 3, 0, 3, 5, 3, 1, 4], 'swing', 'swing', 'charleston', 'piano', 'clarinet', [[0, 4], [3, 5], [4, 6], [8, 4], [11, 2], [12, 0], [16, 4], [19, 5], [20, 6], [23, 8], [24, 7], [28, 6]]),
    boss: w(152, 0.28, HARMONIC, [0, 0, 3, 4, 0, 5, 3, 4], 'swing', 'swing', 'hit', 'brass', 'violin', [[0, 7], [4, 6], [7, 7], [8, 4], [16, 5], [20, 4], [23, 3], [24, 2], [28, 1]]) },
  papersea: { root: 50, // dub, a long way from land
    walk: w(74, 0.14, DORIAN, [0, 0, 3, 3], 'dub', 'dub', 'skank', 'organ', 'glass', [[0, 4], [6, 2], [10, 4], [14, 5], [22, 4], [28, 2]], { air: [500, 900, 0.02] }),
    fight: w(96, 0.14, DORIAN, [0, 0, 3, 6], 'steppers', 'steps', 'off', 'organ', 'melodica', [[0, 4], [3, 6], [6, 7], [10, 6], [12, 4], [18, 2], [20, 3], [22, 4], [28, 0]], { air: [500, 900, 0.014] }),
    boss: w(104, 0.1, AEOLIAN, [0, 0, 5, 6], 'heavy', 'growl', 'off', 'brass', 'melodica', [[0, 7], [3, 6], [6, 4], [12, 5], [14, 4], [16, 7], [19, 6], [22, 8], [28, 7]], { air: [400, 1100, 0.02] }) },
  musicbox: { root: 53, // clockwork disco
    walk: w(100, 0.08, LYDIAN, [0, 1, 5, 4], 'house', 'offbeat', 'sit', 'rhodes', 'box', [[0, 4], [3, 2], [6, 4], [8, 5], [14, 4], [16, 4], [19, 2], [22, 0], [24, 1]]),
    fight: w(120, 0.06, LYDIAN, [0, 1, 5, 1], 'disco', 'disco', 'chop', 'clav', 'box', [[0, 7], [2, 4], [4, 7], [6, 8], [10, 4], [12, 5], [14, 4], [16, 7], [18, 4], [20, 7], [22, 9], [26, 8], [28, 6]]),
    boss: w(128, 0.04, HARMONIC, [0, 0, 5, 4], 'disco', 'octaves', 'stab', 'brass', 'synth', [[0, 7], [2, 7], [4, 6], [6, 7], [10, 4], [14, 2], [16, 5], [18, 5], [20, 4], [22, 5], [26, 3], [28, 4]]) },
  wardrobe: { root: 49, // late, slow, velvet
    walk: w(72, 0.18, AEOLIAN, [0, 5, 2, 6], 'trip', 'lazy', 'push', 'rhodes', 'glass', [[0, 4], [6, 2], [8, 4], [14, 5], [20, 4], [26, 2], [28, 0]], { pad: 0.9, dark: 480 }),
    fight: w(92, 0.2, DORIAN, [0, 0, 3, 5], 'break', 'soul', 'wah', 'clav', 'rhodes', [[0, 7], [3, 6], [5, 4], [8, 6], [14, 4], [16, 2], [19, 3], [21, 4], [24, 0]], { dark: 520 }),
    boss: w(100, 0.14, PHRYGIAN, [0, 1, 0, 6], 'heavy', 'growl', 'stab', 'brass', 'synth', [[0, 0], [2, 1], [4, 0], [10, 4], [12, 3], [16, 0], [18, 1], [20, 0], [24, 6], [28, 4]], { dark: 440 }) },
  attic: { root: 52, // something creeping, on the beat
    walk: w(84, 0.24, HARMONIC, [0, 0, 3, 4], 'stroll', 'stalk', 'off', 'pizz', 'reed', [[0, 4], [3, 2], [6, 4], [11, 5], [12, 4], [18, 2], [22, 1], [24, 0]], { pad: 0.7, dark: 420 }),
    fight: w(110, 0.2, PHRYGIAN, [0, 0, 1, 6], 'break', 'slap', 'wah', 'clav', 'reed', [[0, 0], [3, 2], [4, 3], [6, 4], [10, 3], [12, 2], [16, 0], [19, 2], [20, 3], [22, 5], [26, 4], [28, 1]], { dark: 420 }),
    boss: w(118, 0.12, PHRYGIAN, [0, 1, 0, 1, 3, 1, 6, 0], 'stomp', 'chug', 'hit', 'brass', 'organ', [[0, 7], [2, 8], [4, 7], [8, 4], [10, 5], [12, 4], [16, 7], [18, 8], [20, 10], [24, 8], [28, 7]], { dark: 400 }) },
  letter: { root: 57, // an evening in, with the radio on
    walk: w(80, 0.26, MIXOLYDIAN, [0, 6, 3, 0], 'lofi', 'lazy', 'push', 'rhodes', 'piano', [[0, 4], [3, 2], [6, 4], [9, 5], [16, 4], [19, 2], [22, 1], [25, 0]], { octave: 0 }),
    fight: w(98, 0.24, DORIAN, [0, 3, 0, 3], 'break', 'soul', 'chop', 'rhodes', 'vibes', [[0, 4], [2, 6], [3, 7], [7, 6], [10, 4], [14, 3], [16, 4], [18, 6], [19, 7], [23, 9], [26, 7], [30, 6]], { octave: 0 }),
    boss: w(106, 0.18, AEOLIAN, [0, 5, 3, 4], 'funk', 'slap', 'stab', 'brass', 'organ', [[0, 7], [3, 7], [6, 6], [8, 4], [12, 2], [16, 5], [19, 5], [22, 4], [24, 2], [28, 1]], { octave: 0 }) },
  garden: { root: 54, // bossa for pressed flowers
    walk: w(92, 0.04, HARMONIC, [0, 3, 4, 0], 'bossa', 'bossa', 'bossa', 'pluck', 'pluck', [[0, 4], [3, 2], [6, 4], [10, 5], [13, 4], [19, 2], [22, 1], [26, 0]], { pad: 0.4, dark: 420 }),
    fight: w(112, 0.05, HARMONIC, [0, 0, 3, 4], 'samba', 'samba', 'bossa', 'marimba', 'pluck', [[0, 7], [2, 6], [3, 7], [6, 4], [8, 5], [11, 4], [14, 2], [16, 3], [18, 2], [19, 3], [22, 4], [24, 6], [27, 7]], { dark: 420 }),
    boss: w(122, 0.04, PHRYGIAN, [0, 1, 0, 1], 'samba', 'chug', 'hit', 'brass', 'marimba', [[0, 7], [1, 8], [3, 7], [6, 5], [8, 4], [11, 5], [12, 4], [16, 7], [17, 8], [19, 10], [22, 8], [24, 7], [28, 4]], { dark: 400 }) },
  globe: { root: 56, // slow house, under glass
    walk: w(86, 0.12, LYDIAN, [0, 5, 1, 4], 'house', 'deep', 'sit', 'rhodes', 'ice', [[0, 4], [6, 2], [8, 4], [14, 5], [18, 4], [24, 8], [28, 7]], { air: [900, 1700, 0.012], dark: 860 }),
    fight: w(116, 0.1, LYDIAN, [0, 0, 1, 5], 'disco', 'octaves', 'pump', 'rhodes', 'vibes', [[0, 8], [3, 7], [6, 4], [8, 5], [11, 4], [14, 2], [16, 8], [19, 9], [22, 11], [26, 9], [28, 8]], { air: [900, 1700, 0.01], dark: 900 }),
    boss: w(124, 0.06, AEOLIAN, [0, 5, 6, 4], 'drive', 'octaves', 'pump', 'organ', 'synth', [[0, 7], [3, 8], [6, 9], [10, 8], [12, 7], [16, 11], [19, 9], [22, 8], [24, 7], [28, 6]], { air: [900, 2200, 0.014] }) },
  piano: { root: 48, // the deep end
    walk: w(70, 0.16, AEOLIAN, [0, 5, 3, 6], 'trip', 'deep', 'sit', 'sunk', 'sunk', [[0, 4], [6, 2], [10, 4], [14, 5], [20, 4], [28, 2]], { pad: 0.9, dark: 340, air: [180, 320, 0.045] }),
    fight: w(94, 0.18, DORIAN, [0, 0, 3, 6], 'break', 'growl', 'chop', 'piano', 'piano', [[0, 0], [2, 2], [3, 4], [6, 6], [8, 7], [11, 6], [14, 4], [16, 3], [18, 4], [19, 6], [22, 4], [26, 2], [28, 0]], { dark: 400, air: [180, 320, 0.03] }),
    boss: w(108, 0.1, HARMONIC, [0, 0, 5, 4], 'heavy', 'gallop', 'stab', 'piano', 'synth', [[0, 7], [4, 6], [6, 7], [8, 2], [12, 4], [16, 5], [20, 4], [22, 5], [24, 1], [28, 6]], { dark: 360, air: [180, 320, 0.04] }) },
  station: { root: 52, // the last train, and it is late
    walk: w(96, 0.28, DORIAN, [0, 0, 3, 0], 'shuffle', 'walkin', 'off', 'rhodes', 'far', [[0, 4], [3, 2], [7, 4], [8, 5], [15, 4], [19, 2], [24, 0]], { dark: 500 }),
    fight: w(126, 0.14, MIXOLYDIAN, [0, 0, 3, 0, 6, 3, 0, 4], 'train', 'steps', 'chop', 'clav', 'melodica', [[0, 4], [3, 4], [6, 5], [8, 4], [11, 2], [14, 0], [16, 2], [19, 2], [22, 4], [24, 6], [27, 4], [30, 2]], { dark: 500 }),
    boss: w(136, 0.1, DORIAN, [0, 0, 6, 3], 'gallop', 'gallop', 'stab', 'brass', 'far', [[0, 7], [3, 7], [6, 9], [8, 7], [14, 6], [16, 4], [19, 4], [22, 6], [24, 7], [30, 4]], { dark: 480 }) },
  eyelid: { root: 50, // everything at once, and the way out
    walk: w(82, 0.2, AEOLIAN, [0, 5, 3, 4], 'lofi', 'deep', 'held', 'rhodes', 'box', [[0, 4], [3, 2], [6, 4], [8, 5], [14, 4], [19, 2], [22, 0], [24, 1]], { pad: 0.9, dark: 520 }),
    fight: w(118, 0.1, DORIAN, [0, 5, 3, 6], 'drive', 'octaves', 'wah', 'clav', 'synth', [[0, 7], [3, 6], [6, 7], [8, 9], [12, 7], [14, 4], [16, 5], [19, 4], [22, 5], [24, 7], [28, 4]], { dark: 560 }),
    boss: w(132, 0.06, HARMONIC, [0, 5, 3, 4, 0, 5, 1, 4], 'drive', 'gallop', 'stab', 'brass', 'violin', [[0, 4], [3, 2], [6, 4], [8, 5], [14, 4], [16, 7], [19, 6], [22, 7], [24, 8], [28, 6]], { dark: 520 }) },
  // ---- the long way home. A tune of its own, whistled: it goes up a step at a time, and each place carries it differently.
  yard: { root: 55, // the back garden
    walk: w(92, 0.2, IONIAN, [0, 3, 0, 4], 'stroll', 'walkin', 'off', 'banjo', 'whistle', [[0, 0], [2, 1], [3, 2], [6, 4], [11, 5], [12, 4], [19, 2], [22, 1], [28, 0]]),
    fight: w(112, 0.16, MIXOLYDIAN, [0, 0, 3, 4], 'funk', 'funk', 'chop', 'banjo', 'marimba', [[0, 4], [2, 5], [3, 7], [6, 4], [10, 2], [14, 1], [16, 0], [19, 2], [22, 4], [28, 2]]),
    boss: w(120, 0.12, DORIAN, [0, 0, 3, 6], 'stomp', 'slap', 'stab', 'clav', 'whistle', [[0, 0], [3, 2], [6, 4], [8, 6], [14, 4], [16, 3], [19, 4], [22, 2], [28, 0]]) },
  layby: { root: 52, // a car radio, going away
    walk: w(94, 0.18, MIXOLYDIAN, [0, 6, 3, 0], 'shuffle', 'walkin', 'chop', 'banjo', 'whistle', [[0, 0], [2, 1], [3, 2], [6, 4], [11, 5], [12, 4], [18, 6], [22, 4], [28, 2]]),
    fight: w(124, 0.1, MIXOLYDIAN, [0, 0, 6, 3], 'train', 'funk', 'chop', 'clav', 'far', [[0, 4], [2, 4], [3, 6], [6, 7], [10, 6], [12, 4], [16, 2], [19, 3], [22, 4], [27, 2], [30, 0]]),
    boss: w(134, 0.08, DORIAN, [0, 0, 5, 6], 'drive', 'chug', 'stab', 'brass', 'far', [[0, 0], [2, 0], [3, 2], [6, 0], [10, 4], [14, 3], [16, 0], [18, 0], [19, 2], [22, 6], [26, 4], [30, 3]]) },
  corn: { root: 57, // a barn dance with nobody in it
    walk: w(100, 0.24, IONIAN, [0, 3, 0, 4], 'brush', 'amble', 'off', 'banjo', 'fiddle', [[0, 0], [2, 1], [3, 2], [6, 4], [10, 5], [12, 4], [16, 2], [19, 4], [22, 1], [28, 0]], { octave: 0 }),
    fight: w(132, 0.14, MIXOLYDIAN, [0, 0, 6, 0, 3, 0, 4, 0], 'train', 'steps', 'chop', 'banjo', 'fiddle', [[0, 4], [2, 5], [3, 4], [4, 2], [6, 4], [8, 7], [11, 5], [12, 4], [16, 2], [18, 4], [19, 2], [20, 1], [22, 0], [26, 1], [28, 2]], { octave: 0 }),
    boss: w(140, 0.1, HARMONIC, [0, 0, 3, 4], 'gallop', 'gallop', 'hit', 'banjo', 'fiddle', [[0, 0], [2, 2], [4, 4], [6, 6], [8, 7], [12, 4], [16, 5], [18, 4], [20, 3], [22, 2], [24, 1], [28, 0]], { octave: 0, dark: 440 }) },
  storm: { root: 50, // wind, and a door banging somewhere
    walk: w(76, 0.14, AEOLIAN, [0, 5, 2, 6], 'dub', 'deep', 'held', 'accordion', 'whistle', [[0, 0], [2, 1], [3, 2], [6, 4], [14, 5], [16, 4], [22, 2], [28, 1]], { pad: 0.9, dark: 420, air: [300, 900, 0.04] }),
    fight: w(116, 0.08, DORIAN, [0, 0, 5, 6], 'drive', 'octaves', 'stab', 'clav', 'fiddle', [[0, 4], [3, 6], [4, 7], [8, 4], [11, 3], [12, 2], [16, 4], [19, 7], [20, 9], [24, 7], [28, 6]], { octave: 0, dark: 460, air: [300, 1100, 0.03] }),
    boss: w(130, 0.05, HARMONIC, [0, 5, 3, 4], 'heavy', 'gallop', 'hit', 'brass', 'fiddle', [[0, 7], [2, 6], [4, 7], [6, 9], [10, 7], [12, 4], [16, 8], [18, 7], [20, 8], [22, 10], [26, 8], [28, 6]], { octave: 0, dark: 400, air: [260, 1200, 0.045] }) },
  river: { root: 53, // paddling
    walk: w(90, 0.08, LYDIAN, [0, 1, 0, 4], 'bossa', 'bossa', 'bossa', 'kalimba', 'whistle', [[0, 0], [2, 1], [3, 2], [6, 4], [11, 5], [12, 4], [18, 6], [20, 5], [22, 4], [28, 2]], { air: [600, 1300, 0.03] }),
    fight: w(114, 0.07, MIXOLYDIAN, [0, 0, 6, 3], 'samba', 'samba', 'bossa', 'kalimba', 'marimba', [[0, 4], [2, 6], [3, 7], [6, 6], [8, 4], [11, 2], [14, 4], [16, 5], [18, 7], [19, 8], [22, 7], [24, 4], [27, 5], [30, 2]], { air: [600, 1300, 0.02] }),
    boss: w(108, 0.16, DORIAN, [0, 0, 3, 6], 'stomp', 'slap', 'wah', 'organ', 'reed', [[0, 0], [3, 0], [6, 2], [8, 3], [10, 4], [16, 0], [19, 0], [22, 6], [24, 4], [27, 3], [30, 2]], { octave: 0, air: [600, 1300, 0.02] }) },
  snowwood: { root: 56, // everything muffled except the bells
    walk: w(72, 0.14, IONIAN, [0, 5, 3, 0], 'brush', 'deep', 'held', 'rhodes', 'ice', [[0, 0], [2, 1], [3, 2], [6, 4], [12, 5], [14, 4], [22, 2], [28, 4]], { pad: 0.9, dark: 760, air: [900, 1700, 0.012] }),
    fight: w(108, 0.12, DORIAN, [0, 3, 0, 6], 'break', 'soul', 'pump', 'kalimba', 'vibes', [[0, 4], [3, 5], [6, 7], [8, 9], [12, 7], [14, 4], [16, 5], [19, 7], [22, 4], [26, 2], [28, 1]], { dark: 700 }),
    boss: w(126, 0.06, AEOLIAN, [0, 0, 5, 6], 'heavy', 'chug', 'stab', 'brass', 'ice', [[0, 7], [3, 7], [6, 9], [10, 8], [12, 7], [16, 4], [19, 5], [22, 7], [28, 6]], { dark: 480 }) },
  market: { root: 54, // three bands at once, and a frying pan
    walk: w(98, 0.18, DORIAN, [0, 3, 0, 4], 'lofi', 'bossa', 'charleston', 'accordion', 'pluck', [[0, 0], [2, 1], [3, 2], [6, 4], [10, 5], [12, 4], [18, 4], [20, 6], [22, 5], [28, 2]]),
    fight: w(122, 0.08, MIXOLYDIAN, [0, 6, 0, 3], 'disco', 'disco', 'chop', 'accordion', 'pluck', [[0, 4], [2, 4], [3, 5], [4, 7], [8, 5], [10, 4], [12, 2], [16, 4], [18, 4], [19, 5], [20, 9], [24, 7], [28, 5]]),
    boss: w(136, 0.04, PHRYGIAN, [0, 1, 0, 6], 'stomp', 'octaves', 'hit', 'brass', 'reed', [[0, 0], [1, 1], [3, 4], [6, 3], [8, 4], [11, 5], [12, 4], [16, 7], [17, 8], [19, 7], [22, 5], [24, 4], [28, 1]]) },
  roofs: { root: 51, // tiptoe
    walk: w(84, 0.28, DORIAN, [0, 3, 0, 5], 'brush', 'stalk', 'charleston', 'rhodes', 'clarinet', [[0, 0], [2, 1], [3, 2], [6, 4], [12, 6], [14, 5], [16, 4], [23, 2], [28, 0]], { dark: 520 }),
    fight: w(128, 0.26, DORIAN, [0, 0, 3, 4], 'swing', 'swing', 'charleston', 'piano', 'vibes', [[0, 0], [3, 2], [4, 4], [8, 6], [11, 5], [12, 4], [16, 7], [19, 6], [20, 4], [24, 2], [27, 1], [28, 0]], { dark: 560 }),
    boss: w(118, 0.14, HARMONIC, [0, 5, 3, 4], 'heavy', 'growl', 'hit', 'organ', 'bells', [[0, 7], [6, 4], [8, 5], [14, 2], [16, 7], [22, 4], [24, 6], [28, 7]], { octave: 0, dark: 420 }) },
  // The way in. The tune comes down the steps instead of going home, and at each place it comes down a stranger way.
  ember: { root: 50, // sitting close, and a drum somewhere
    walk: w(72, 0.12, DORIAN, [0, 0, 3, 0], 'heart', 'deep', 'held', 'choir', 'flute', [[0, 7], [3, 6], [6, 4], [12, 5], [14, 4], [20, 2], [28, 0]], { octave: 0, pad: 0.8, dark: 460 }),
    fight: w(96, 0.12, DORIAN, [0, 0, 3, 0], 'circle', 'dub', 'off', 'kalimba', 'flute', [[0, 7], [3, 6], [6, 4], [10, 5], [12, 4], [18, 2], [22, 4], [28, 0]], { octave: 0, dark: 460 }),
    boss: w(108, 0.1, DORIAN, [0, 0, 6, 0], 'circle', 'steps', 'chop', 'kalimba', 'buzz', [[0, 0], [3, 4], [6, 7], [10, 6], [12, 4], [16, 0], [19, 4], [22, 5], [26, 4], [28, 2]], { octave: 0, dark: 460 }) },
  mushroom: { root: 53, // it starts out kind
    walk: w(84, 0.2, LYDIAN, [0, 1, 0, 1], 'lofi', 'lazy', 'push', 'rhodes', 'kalimba', [[0, 7], [3, 6], [6, 4], [8, 5], [14, 4], [18, 3], [22, 4], [28, 2]], { pad: 0.8, dark: 760, air: [500, 1100, 0.012] }),
    fight: w(110, 0.16, LYDIAN, [0, 1, 0, 5], 'funk', 'funk', 'wah', 'clav', 'kalimba', [[0, 7], [2, 7], [3, 6], [6, 4], [8, 5], [11, 4], [14, 3], [16, 4], [19, 7], [22, 9], [26, 8], [28, 6]], { dark: 760 }),
    boss: w(118, 0.14, MIXOLYDIAN, [0, 0, 6, 3], 'stomp', 'slap', 'stab', 'brass', 'buzz', [[0, 7], [3, 7], [6, 6], [8, 4], [12, 3], [14, 4], [16, 0], [19, 2], [22, 4], [26, 6], [28, 7]], { octave: 0, dark: 620 }) },
  breath: { root: 55, // in, and out
    walk: w(68, 0.06, LYDIAN, [0, 0, 1, 1], 'heart', 'deep', 'held', 'choir', 'bowl', [[0, 7], [8, 6], [14, 4], [20, 5], [28, 4]], { pad: 1, dark: 680, air: [240, 900, 0.05] }),
    fight: w(104, 0.08, DORIAN, [0, 0, 3, 3], 'circle', 'samba', 'bossa', 'kalimba', 'flute', [[0, 7], [3, 6], [6, 4], [8, 5], [11, 4], [14, 2], [16, 4], [20, 7], [22, 8], [26, 7], [28, 4]], { dark: 620, air: [240, 900, 0.03] }),
    boss: w(112, 0.06, HIJAZ, [0, 1, 0, 6], 'circle', 'gallop', 'stab', 'choir', 'buzz', [[0, 7], [2, 8], [3, 7], [6, 5], [8, 4], [12, 2], [14, 1], [16, 0], [18, 1], [20, 2], [24, 4], [28, 1]], { octave: 0, dark: 520, air: [240, 900, 0.03] }) },
  eyes: { root: 51, // now somebody is looking
    walk: w(78, 0.18, WHOLE, [0, 1, 0, 2], 'trip', 'stalk', 'push', 'rhodes', 'glass', [[0, 6], [4, 5], [8, 3], [14, 4], [18, 3], [24, 1], [28, 2]], { pad: 0.9, dark: 520, air: [600, 1300, 0.02] }),
    fight: w(112, 0.12, HIJAZ, [0, 0, 1, 0], 'break', 'soul', 'wah', 'clav', 'buzz', [[0, 7], [3, 5], [4, 4], [6, 2], [8, 1], [12, 0], [16, 4], [18, 5], [19, 4], [22, 2], [26, 1], [28, 0]], { octave: 0, dark: 520 }),
    boss: w(122, 0.08, HIJAZ, [0, 1, 0, 1, 3, 1, 6, 0], 'acid', 'octaves', 'stab', 'organ', 'acid', [[0, 0], [2, 1], [3, 2], [6, 4], [8, 5], [11, 4], [12, 2], [16, 7], [18, 5], [19, 4], [22, 2], [26, 1], [28, 0]], { octave: 0, dark: 480 }) },
  mirrors: { root: 56, // every phrase answered the wrong way up
    walk: w(88, 0.04, HARMONIC, [0, 5, 3, 4], 'brush', 'amble', 'charleston', 'piano', 'ice', [[0, 7], [3, 6], [6, 4], [12, 2], [16, 0], [19, 1], [22, 3], [28, 5]], { pad: 0.6, dark: 640 }),
    fight: w(122, 0.05, HARMONIC, [0, 3, 0, 4], 'disco', 'disco', 'chop', 'clav', 'ice', [[0, 7], [2, 4], [3, 7], [6, 6], [8, 4], [10, 2], [14, 0], [16, 0], [18, 3], [19, 0], [22, 1], [24, 3], [26, 5], [30, 7]], { dark: 620 }),
    boss: w(132, 0.04, HARMONIC, [0, 0, 5, 4], 'drive', 'octaves', 'hit', 'choir', 'violin', [[0, 7], [2, 9], [4, 8], [6, 7], [10, 4], [14, 2], [16, 0], [18, -2], [20, -1], [22, 0], [26, 3], [30, 5]], { dark: 520 }) },
  small: { root: 58, // a nursery tune, from very far up
    walk: w(76, 0.22, HARMONIC, [0, 0, 3, 4], 'stroll', 'stalk', 'off', 'pizz', 'box', [[0, 7], [3, 6], [6, 4], [8, 5], [14, 4], [19, 2], [22, 1], [26, 0]], { pad: 0.7, dark: 440 }),
    fight: w(116, 0.2, HARMONIC, [0, 0, 1, 4], 'stomp', 'march', 'off', 'pizz', 'box', [[0, 7], [2, 7], [4, 4], [6, 4], [8, 5], [10, 4], [12, 2], [16, 4], [18, 4], [20, 1], [22, 1], [24, 2], [26, 1], [28, 0]], { octave: 0, dark: 440 }),
    boss: w(100, 0.14, PHRYGIAN, [0, 1, 0, 1], 'heavy', 'growl', 'hit', 'brass', 'box', [[0, 7], [4, 8], [8, 7], [12, 4], [16, 0], [18, 1], [20, 0], [24, 4], [28, 1]], { dark: 340 }) },
  melt: { root: 49, // neon, running down the wall
    walk: w(82, 0.2, PHRYGIAN, [0, 1, 0, 6], 'trip', 'lazy', 'push', 'rhodes', 'acid', [[0, 7], [4, 6], [6, 4], [12, 3], [16, 4], [20, 2], [24, 1], [28, 0]], { octave: 0, pad: 0.9, dark: 420, air: [300, 1300, 0.02] }),
    fight: w(126, 0.06, PHRYGIAN, [0, 0, 1, 0], 'acid', 'disco', 'pump', 'synth', 'acid', [[0, 0], [2, 0], [3, 4], [6, 3], [8, 1], [10, 0], [12, 7], [14, 6], [16, 0], [18, 1], [19, 4], [22, 3], [24, 7], [27, 6], [30, 1]], { octave: 0, dark: 460 }),
    boss: w(134, 0.05, HIJAZ, [0, 1, 0, 6], 'acid', 'gallop', 'stab', 'brass', 'acid', [[0, 7], [2, 7], [3, 8], [6, 7], [8, 5], [10, 4], [12, 2], [14, 1], [16, 0], [18, 7], [20, 8], [22, 10], [26, 8], [28, 7]], { octave: 0, dark: 420 }) },
  stairs: { root: 52, // always going down, and never any lower
    walk: w(90, 0.02, WHOLE, [0, 5, 4, 3, 2, 1, 0, 0], 'stroll', 'deep', 'sit', 'piano', 'glass', [[0, 7], [4, 6], [8, 5], [12, 4], [16, 3], [20, 2], [24, 1], [28, 0]], { pad: 0.7, dark: 420 }),
    fight: w(128, 0.04, AEOLIAN, [0, 6, 5, 4], 'jungle', 'steps', 'chop', 'clav', 'vibes', [[0, 11], [2, 10], [4, 9], [6, 8], [8, 10], [10, 9], [12, 8], [14, 7], [16, 9], [18, 8], [20, 7], [22, 6], [24, 8], [26, 7], [28, 6], [30, 4]], { dark: 480 }),
    boss: w(140, 0.03, PHRYGIAN, [0, 6, 5, 1], 'jungle', 'octaves', 'hit', 'choir', 'violin', [[0, 11], [3, 10], [6, 9], [8, 8], [11, 7], [14, 6], [16, 5], [19, 4], [22, 3], [24, 2], [27, 1], [30, 0]], { dark: 440 }) },
  matrix: { root: 50, // the bottom: the drum from the fire, and yourself
    walk: w(66, 0.08, PHRYGIAN, [0, 0, 1, 0], 'heart', 'deep', 'held', 'choir', 'bowl', [[0, 7], [6, 6], [12, 4], [20, 1], [28, 0]], { pad: 1, dark: 360, air: [120, 700, 0.045] }),
    fight: w(130, 0.04, HIJAZ, [0, 0, 1, 6], 'jungle', 'chug', 'wah', 'synth', 'acid', [[0, 7], [2, 8], [3, 7], [6, 5], [8, 4], [10, 7], [12, 8], [14, 10], [16, 11], [19, 10], [22, 8], [24, 7], [27, 5], [30, 4]], { octave: 0, dark: 440 }),
    boss: w(120, 0.08, AEOLIAN, [0, 5, 3, 4, 0, 5, 2, 6], 'circle', 'gallop', 'pump', 'choir', 'flute', [[0, 7], [3, 6], [6, 4], [8, 5], [14, 4], [16, 4], [18, 5], [20, 7], [22, 8], [24, 9], [28, 7]], { octave: 0, dark: 560 }) },
  // ---- ten further places
  allotment: { root: 53, // wet earth, and a shed with a radio in it
    walk: w(86, 0.24, IONIAN, [0, 3, 1, 4], 'stroll', 'amble', 'off', 'banjo', 'clarinet', [[0, 0], [2, 1], [3, 2], [6, 4], [11, 5], [12, 4], [18, 2], [20, 3], [22, 1], [28, 0]], { air: [500, 1500, 0.01] }),
    fight: w(116, 0.2, MIXOLYDIAN, [0, 0, 3, 6], 'stomp', 'slap', 'chop', 'banjo', 'accordion', [[0, 4], [2, 4], [3, 5], [6, 7], [8, 5], [11, 4], [12, 2], [16, 0], [18, 1], [19, 2], [22, 4], [26, 2], [28, 1]]),
    boss: w(104, 0.22, DORIAN, [0, 0, 5, 4], 'heavy', 'march', 'stab', 'brass', 'reed', [[0, 0], [3, 0], [4, 1], [6, 2], [10, 4], [12, 3], [16, 0], [19, 2], [22, 4], [24, 5], [27, 4], [30, 1]], { octave: 0 }) },
  scrapyard: { root: 49, // everything in it can be hit with a spanner
    walk: w(90, 0.22, DORIAN, [0, 0, 3, 0], 'funk', 'lazy', 'wah', 'clav', 'far', [[0, 0], [2, 1], [3, 2], [6, 4], [11, 5], [12, 4], [19, 6], [22, 4], [27, 2], [28, 0]], { dark: 480 }),
    fight: w(114, 0.18, DORIAN, [0, 0, 6, 3], 'funk', 'funk', 'wah', 'clav', 'brass', [[0, 0], [2, 0], [3, 2], [6, 0], [8, 4], [11, 3], [14, 2], [16, 0], [18, 0], [19, 2], [22, 6], [24, 4], [27, 2], [30, 0]], { octave: 0, dark: 480 }),
    boss: w(128, 0.08, PHRYGIAN, [0, 0, 1, 6], 'stomp', 'chug', 'hit', 'brass', 'synth', [[0, 0], [2, 1], [3, 2], [6, 4], [8, 3], [10, 1], [12, 0], [16, 7], [18, 7], [19, 6], [22, 4], [24, 3], [28, 1]], { octave: 0, dark: 420 }) },
  harbour: { root: 56, // a shanty that has forgotten its words
    walk: w(82, 0.16, MIXOLYDIAN, [0, 6, 3, 0], 'dub', 'dub', 'skank', 'accordion', 'whistle', [[0, 0], [2, 1], [3, 2], [6, 4], [12, 5], [14, 4], [20, 6], [22, 5], [24, 4], [30, 1]], { air: [400, 1200, 0.03] }),
    fight: w(122, 0.14, DORIAN, [0, 0, 6, 0, 3, 0, 6, 4], 'gallop', 'steps', 'chop', 'accordion', 'fiddle', [[0, 0], [2, 2], [3, 4], [4, 5], [6, 4], [8, 7], [11, 6], [12, 4], [16, 5], [18, 4], [19, 2], [20, 3], [22, 1], [24, 2], [28, 0]], { octave: 0, air: [400, 1200, 0.02] }),
    boss: w(130, 0.1, AEOLIAN, [0, 5, 6, 4], 'gallop', 'gallop', 'stab', 'accordion', 'far', [[0, 0], [3, 2], [4, 4], [8, 7], [11, 8], [12, 7], [16, 5], [19, 4], [20, 5], [24, 4], [27, 2], [28, 1]], { dark: 460, air: [300, 1000, 0.035] }) },
  roots: { root: 48, // somebody is practising, a long way under the church
    walk: w(68, 0.08, DORIAN, [0, 3, 0, 6], 'heart', 'deep', 'held', 'organ', 'flute', [[0, 7], [3, 6], [6, 4], [12, 5], [14, 4], [18, 3], [22, 2], [28, 0]], { octave: 0, pad: 0.9, dark: 480, air: [160, 500, 0.03] }),
    fight: w(110, 0.1, HARMONIC, [0, 0, 3, 4], 'break', 'soul', 'stab', 'organ', 'violin', [[0, 7], [2, 6], [3, 7], [6, 4], [8, 5], [10, 4], [11, 3], [14, 1], [16, 2], [18, 3], [19, 4], [22, 7], [24, 6], [28, 4]], { octave: 0, dark: 480 }),
    boss: w(118, 0.04, HARMONIC, [0, 5, 3, 4, 0, 3, 1, 4], 'heavy', 'gallop', 'hit', 'organ', 'organ', [[0, 7], [1, 6], [2, 7], [6, 6], [7, 5], [8, 4], [10, 3], [12, 2], [14, 1], [16, 0], [18, 2], [20, 4], [22, 6], [24, 7], [28, 6]], { octave: 0, dark: 420 }) },
  glowing: { root: 51, // the pressure, and something singing in it
    walk: w(70, 0.14, LYDIAN, [0, 5, 1, 0], 'trip', 'deep', 'held', 'rhodes', 'glass', [[0, 7], [4, 6], [6, 4], [12, 5], [16, 4], [22, 3], [28, 1]], { pad: 1, dark: 460, air: [140, 420, 0.05] }),
    fight: w(106, 0.12, DORIAN, [0, 0, 5, 3], 'house', 'offbeat', 'push', 'vibes', 'kalimba', [[0, 7], [3, 6], [6, 4], [8, 5], [11, 4], [14, 2], [16, 3], [19, 4], [22, 6], [24, 8], [27, 7], [30, 4]], { dark: 520, air: [140, 420, 0.035] }),
    boss: w(100, 0.1, AEOLIAN, [0, 0, 5, 6], 'steppers', 'dub', 'pump', 'organ', 'far', [[0, 7], [4, 7], [6, 6], [10, 4], [14, 5], [16, 4], [22, 2], [24, 3], [26, 1], [28, 0]], { octave: 0, dark: 380, air: [100, 360, 0.05] }) },
  papersky: { root: 58, // nothing here weighs anything
    walk: w(94, 0.2, LYDIAN, [0, 1, 5, 4], 'brush', 'walkin', 'charleston', 'piano', 'flute', [[0, 7], [3, 6], [6, 4], [8, 5], [14, 4], [16, 9], [19, 8], [22, 7], [28, 4]], { octave: 0, dark: 820 }),
    fight: w(124, 0.05, LYDIAN, [0, 1, 0, 4], 'samba', 'samba', 'bossa', 'pluck', 'flute', [[0, 7], [2, 8], [3, 9], [6, 7], [8, 6], [11, 4], [12, 5], [16, 7], [18, 8], [19, 9], [22, 11], [24, 9], [27, 8], [30, 6]], { octave: 0, dark: 800 }),
    boss: w(132, 0.08, MIXOLYDIAN, [0, 0, 6, 3], 'disco', 'octaves', 'stab', 'brass', 'whistle', [[0, 7], [2, 7], [3, 9], [6, 8], [8, 7], [10, 6], [12, 4], [16, 5], [18, 5], [19, 7], [22, 6], [24, 4], [27, 5], [28, 7]], { octave: 0, dark: 720 }) },
  masks: { root: 52, // the band is in costume, and so is the tune
    walk: w(96, 0.06, HARMONIC, [0, 3, 4, 0], 'bossa', 'bossa', 'bossa', 'accordion', 'clarinet', [[0, 7], [3, 6], [6, 4], [10, 5], [12, 4], [16, 3], [18, 4], [19, 3], [22, 2], [28, 0]], { octave: 0, dark: 520 }),
    fight: w(126, 0.04, HIJAZ, [0, 1, 0, 6], 'samba', 'samba', 'chop', 'accordion', 'clarinet', [[0, 7], [1, 8], [2, 7], [3, 5], [6, 4], [8, 5], [10, 4], [11, 2], [14, 1], [16, 0], [18, 2], [19, 4], [22, 5], [24, 7], [26, 8], [28, 7]], { octave: 0, dark: 520 }),
    boss: w(142, 0.05, HARMONIC, [0, 0, 3, 4, 5, 3, 1, 4], 'gallop', 'gallop', 'hit', 'accordion', 'violin', [[0, 7], [2, 6], [3, 7], [4, 9], [6, 7], [8, 4], [10, 5], [11, 4], [12, 2], [16, 3], [18, 4], [19, 5], [20, 7], [22, 6], [24, 4], [26, 3], [28, 1]], { octave: 0, dark: 460 }) },
  kaleido: { root: 57, // every bar is the bar before it, seen in the glass
    walk: w(84, 0.08, LYDIAN, [0, 1, 5, 1], 'house', 'offbeat', 'sit', 'vibes', 'ice', [[0, 7], [3, 6], [6, 4], [10, 5], [14, 4], [18, 4], [22, 5], [26, 4], [29, 6]], { octave: 0, pad: 0.8, dark: 860, air: [1400, 3000, 0.01] }),
    fight: w(126, 0.04, LYDIAN, [0, 1, 0, 4], 'disco', 'octaves', 'pump', 'clav', 'vibes', [[0, 7], [2, 9], [4, 11], [6, 9], [8, 6], [10, 8], [12, 4], [14, 8], [16, 6], [18, 9], [20, 11], [22, 9], [24, 7], [26, 4], [28, 5], [30, 4]], { octave: 0, dark: 860 }),
    boss: w(134, 0.03, WHOLE, [0, 2, 4, 2], 'drive', 'octaves', 'stab', 'organ', 'ice', [[0, 6], [2, 4], [4, 6], [6, 8], [8, 10], [10, 8], [12, 6], [14, 4], [16, 5], [18, 3], [20, 5], [22, 7], [24, 9], [26, 7], [28, 5], [30, 3]], { octave: 0, dark: 700 }) },
  // The top of the hill, and over it. A music box and a string section, and a drum break that somebody has got at with scissors.
  beyond: { root: 50,
    walk: w(88, 0.02, AEOLIAN, [0, 5, 2, 6], 'amen', 'deep', 'held', 'rhodes', 'box', [[0, 7], [3, 6], [6, 4], [8, 5], [14, 4], [16, 9], [19, 8], [22, 7], [28, 4]], { pad: 1, dark: 620, chop: 0.34, air: [500, 2600, 0.02] }),
    fight: w(172, 0, AEOLIAN, [0, 0, 5, 5, 2, 2, 6, 4], 'amen', 'deep', 'charleston', 'clav', 'box', [[0, 7], [4, 6], [8, 4], [12, 5], [14, 4], [16, 7], [20, 9], [22, 8], [24, 7], [28, 11]], { pad: 1, dark: 760, chop: 0.8, air: [500, 2600, 0.02] }),
    boss: w(184, 0, HARMONIC, [0, 0, 5, 5, 3, 3, 4, 4], 'amen', 'dub', 'hit', 'clav', 'violin', [[0, 7], [3, 6], [6, 7], [8, 9], [12, 7], [14, 4], [16, 8], [19, 7], [22, 8], [24, 11], [28, 9]], { pad: 1, dark: 640, chop: 1, air: [300, 2600, 0.03] }) },
  statics: { root: 54, // half of it is missing, and the other half is adverts
    walk: w(78, 0.2, WHOLE, [0, 1, 0, 3], 'lofi', 'lazy', 'push', 'rhodes', 'synth', [[0, 6], [3, 5], [6, 3], [11, 4], [14, 3], [20, 2], [21, 2], [22, 2], [28, 0]], { octave: 0, dark: 440, air: [1800, 4200, 0.02] }),
    fight: w(118, 0.03, DORIAN, [0, 0, 6, 0], 'acid', 'disco', 'pump', 'synth', 'box', [[0, 7], [1, 7], [2, 7], [6, 6], [8, 4], [9, 4], [12, 5], [14, 4], [16, 7], [17, 7], [18, 7], [22, 9], [24, 8], [25, 8], [28, 4]], { octave: 0, dark: 460, air: [1800, 4200, 0.016] }),
    boss: w(124, 0.04, PHRYGIAN, [0, 1, 0, 6], 'drive', 'chug', 'stab', 'brass', 'synth', [[0, 7], [1, 7], [3, 8], [6, 7], [8, 4], [9, 4], [11, 5], [14, 4], [16, 0], [17, 0], [19, 1], [22, 4], [24, 7], [26, 6], [28, 1]], { octave: 0, dark: 420, air: [1800, 4200, 0.02] }) },
  street: { root: 55, // the same tune, and this time it knows the way
    walk: w(80, 0.18, IONIAN, [0, 5, 3, 4], 'lofi', 'lazy', 'push', 'piano', 'whistle', [[0, 0], [2, 1], [3, 2], [6, 4], [11, 5], [12, 4], [16, 7], [22, 5], [24, 4], [28, 2]], { pad: 0.9, dark: 620 }),
    fight: w(120, 0.1, DORIAN, [0, 5, 3, 6], 'drive', 'funk', 'wah', 'banjo', 'fiddle', [[0, 0], [2, 1], [3, 2], [6, 4], [10, 5], [12, 4], [16, 7], [19, 6], [22, 4], [24, 5], [28, 2]], { dark: 560 }),
    boss: w(134, 0.06, AEOLIAN, [0, 5, 2, 6, 0, 5, 3, 4], 'drive', 'gallop', 'stab', 'brass', 'fiddle', [[0, 0], [2, 1], [3, 2], [6, 4], [11, 5], [12, 4], [16, 7], [18, 8], [19, 9], [22, 7], [26, 5], [28, 4]], { octave: 0, dark: 520 }) },
};
export const TRACKS = {
  shop: { ...w(90, 0.24, MIXOLYDIAN, [0, 6, 3, 0], 'bossa', 'bossa', 'bossa', 'rhodes', 'box', [[0, 4], [3, 2], [6, 4], [10, 5], [18, 4], [22, 2], [26, 0]]), root: 60, octave: 0, kind: 'walk' },
};
for (const [id, { root, ...three }] of Object.entries(DREAM)) for (const [kind, t] of Object.entries(three)) TRACKS[`${id}.${kind}`] = { ...t, root, kind };
