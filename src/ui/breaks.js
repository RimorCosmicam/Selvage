// Every drum in the game. For each groove two breaks of two bars are played once, cut into sixteen slices each, and put back together, bar by bar.
// The way of writing them down comes from Musique, and Strudel before it.
//
//   A0-2-05a7      break A or B; 0-9 a-f is a slice, - lets it run on, . cuts it. However many there are, they share the bar evenly.
//   ~rev ~stut4 ~fast2 ~rot3 ~up ~down ~low      backwards; the first quarter four times; twice as fast; three sixteenths late; winding up, down; an octave of dust
//   s:x..o..24     a drum by itself: x hard, o soft, 2-8 that many in one step. k s h o c, g a kick through a broken amplifier, z and q small things that fly past
//   bare           everybody else stops and looks at the drummer
//
// In a break: X leans on it, x plays it, o is a ghost, i is hardly there. k kick, s snare, h hat, o open hat, d ride, b bell, r rim, c crash, t T toms high and low,
// p shaker, y tambourine, v clap, w wood, n m conga and its low sister, u a small goblet drum, j a big drum played with the hand.
const SPACE = {
  A: { k: 'x.x.......xx....x.x.......x..x..', s: '....x..o.o..x..o....x..o.o.ox.o.', h: 'x.xxx.x.x.x.x.x.x.x.x.xxx.x.....', d: '..............................x.' },
  B: { k: 'x.....x...x..x..x..x..x...x.....', s: '..o.x..o..o.x.oo.o..x.o.o..ox.xx', h: 'x.xox.x.xxx.x...x.x.xox.x.x.x...', d: '..............x...............x.' },
};
const BARS = {
  drift: `A0-------6------- c:x | A0---2---5---6-7- | A0-1-2-3-5-5-6-7- | A0-1-2---6-6-6666 q:..........x..x..
    A0123456789abcdef | A0123456701a30567 | A0-1-2b-5d6-8-ef ~rev | A01234567........ z:..........o..o..
    B0123456789abcdef c:x | B0b230d6789a30567 | A0-0-2---8-8-a-ef ~low | B01234567222266ee | B8-9-a-b-0-d-6-ff | A0123 ~stut4 | A8dae0567 ~rot3 | A0-2-........ s:............2244 ~up`,
  flight: `A01234567 c:x | A01254367 | A89a30567 g:x.......x....... | A0-1-2-3-4-5-6666
    A01230563 | A8b2b5467 q:......x...x...x. | A012505a7 ~rot2 | A0---1---2---2---6-6-6-6-66666666
    B01234567 c:x g:x.......x....... | B0b230d67 | A01234567 ~rev | B0-1-2-3-44445-6-
    B8da30b6f g:x.......x..x.... | B012254a7 z:............x.x. | A0-2-05a7 | A0-1-........... s:............o.x.
    A01234567 ~fast2 c:x g:x...x...x...x... bare | B0b2b0d2d ~stut2 q:..x...x...x..x.. bare | A2-2-6666a-a-eeee g:x..x..x...x..x.. bare | B012301230123 z:x..x..x..x.. bare
    A89ab8dae g:x.......x....... | B01a30b67 | A0b2e5c67 ~rev | A0-2-44446.......
    A01234567 c:x g:x...x...x...x... | B01254b67 g:x...x...x...x... | A8e2a0567 g:x...x...x...x... | A0-1-2-3-55556-f- g:x...x...
    B0d2d0567 ~rot3 | A01230123 ~stut4 q:x.x.x.x.x.x.x.x. | B222a666e g:x..x..x..x..x.x. | k:x...x...x.x..... s:o.x.x.x.22224444 ~up bare`,
  gate: `A0-2-05a7 c:x g:xxxx....x.x.x... | A8e2b0d6f | B01234567 ~rev g:x.......x....... | B0-2-2-6-222266ff
    A01a30b6e g:x...x...x...x... | B8da3056f | A0---2---2-2-2-2-6666666688888888 ~up | A0-6-............ g:........x..x..x.
    B0b2d0b6d c:x g:x.x.x.x.x...x... | A89ae8dae ~stut2 | A026026026026 g:x..x..x..x.. | B0-1-2-3-4-4-6666 z:........x.x.x.x.
    A01234567 ~fast2 g:x...x...x...x... | B0d2b5e6f ~rot3 | A2e6a2e6a ~rev q:x..x..x..x..x..x | s:x...x...x.x.2468 ~up
    A0-0-0-0-2-2-2-2-0-0-0-0-66666666 c:x g:xxxxxxxxxxxxxxxx bare | B02020226 ~fast2 bare | A012345670123 ~down g:x..x..x..x.. bare | B0-............ae z:....x.x.xxxx.... bare
    A8d2d0567 g:x...x...x...x... bare | B01230b6f ~stut4 bare | A6666aaaa22226666 ~rev g:x.......x....... bare | g:x....... s:........22334488 ~up bare
    A01254367 c:x g:x...x...x...x... | B8b2a0d67 g:x...x...x...x.x. | A01234567 ~stut4 g:x.x.x.x.x.x.x.x. | B0-2-a-6-222244446666eeee
    B0e2e5e6e g:x...x...x...x... | A89a305ef ~rot5 | A0123456789abcdef g:x..x..x..x..x..x | A0-2-6-2-........ g:............xxxx bare`,
};
const LOUD = { X: 1.16, x: 1, o: 0.42, i: 0.2 };

/** One bar of a slice row: which piece of the break sounds when, for how long. */
function sliced(row, scale, loops) {
  const L = loops[row[0]], s = row.slice(1), D = 16 / s.length, out = [];
  for (let i = 0; i < s.length; i++) {
    const n = '0123456789abcdef'.indexOf(s[i]); if (n < 0) continue;
    let run = 1; while (s[i + run] === '-') run++;
    for (let q = 0; q * scale < run * D - 0.001 && q < 32; q++) for (const d in L) { const v = LOUD[L[d][(n * 2 + q) % 32]]; if (v) out.push({ at: i * D + q * scale, d, v, up: 1.06 }); }
  }
  return out;
}
function steps(d, s) {
  const D = 16 / s.length, out = [];
  if (s.length < 4) return [{ at: 0, d, v: 1, up: 1 }];
  [...s].forEach((c, i) => { if (LOUD[c]) out.push({ at: i * D, d, v: LOUD[c], up: 1 }); else if (c >= '2' && c <= '8') for (let j = 0; j < +c; j++) out.push({ at: (i + j / +c) * D, d, v: 0.55 + 0.4 * (j + 1) / +c, up: 1 }); });
  return out;
}
const TRICKS = {
  rev: (e) => e.map((q) => ({ ...q, at: Math.max(0, 15 - q.at), rev: q.d !== 'h' })),
  stut: (e, n) => { const w = 16 / n, first = e.filter((q) => q.at < w - 0.001); return Array.from({ length: n }, (_, i) => first.map((q) => ({ ...q, at: q.at + i * w, up: q.up * (1 + i * 0.07) }))).flat(); },
  fast: (e, n) => Array.from({ length: n }, (_, i) => e.map((q) => ({ ...q, at: q.at / n + (i * 16) / n }))).flat(),
  rot: (e, n) => e.map((q) => ({ ...q, at: (q.at + n) % 16 })),
  up: (e) => e.map((q) => ({ ...q, up: q.up * (0.8 + 0.95 * (q.at / 16) ** 1.4) })),
  down: (e) => e.map((q) => ({ ...q, up: q.up * (1.35 - 0.7 * q.at / 16) })),
  low: (e) => e.map((q) => ({ ...q, up: q.up * 0.68 })),
};
function read(bar, scale, loops = SPACE) {
  let all = [], bare = false, now = [];
  for (const w of bar.trim().split(/\s+/)) {
    if (w === 'bare') { bare = true; continue; }
    if (w[0] === '~') { const [, name, n] = /^~([a-z]+)(\d*)$/.exec(w); now = TRICKS[name](now, +n || 2); continue; }
    all.push(...now); now = w[1] === ':' ? steps(w[0], w.slice(2)) : sliced(w, scale, loops);
  }
  all.push(...now); all.sort((a, b) => a.at - b.at);
  // One drummer: the same drum is never struck twice at once.
  const hits = []; for (const q of all) if (q.at < 15.999 && !hits.some((p) => p.d === q.d && Math.abs(p.at - q.at) < 0.1)) hits.push(q);
  return { hits, bare };
}
const FORMS = Object.fromEntries(Object.entries(BARS).map(([k, text]) => [k, text.split(/\||\n/).filter((b) => b.trim()).map((b) => read(b, k === 'drift' ? 0.5 : 1))]));
/** { hits: [{ at, d, v, up, rev }], bare }: when in sixteenths, which drum, how hard, how much faster it is spun, and whether it runs backwards. */
export const breakBar = (form, barNo) => FORMS[form][barNo % FORMS[form].length];
export const formLength = (form) => FORMS[form].length;

// ---- every other place. cut: these drummers own a pair of scissors. The rest only play.
const GROOVES = {
  stroll: { A: { k: 'x.......x.o.....x.......x....o..', r: '....x.......x..o....x..o....x...', h: 'x.o.x.oix.o.x.o.x.oix.o.x.o.xio.', w: '......................o.......o.' },
    B: { k: 'x.....o.x.......x..o....x.......', r: '....x..o....x.......x.......x.o.', h: 'x.oix.o.x.o.x.oix.o.x.oix.o.x.o.', w: '..........o...................oo' } },
  lofi: { cut: 1, A: { k: 'x......xx.x....o..x....o..x.....', s: '....x..o....x..i..i.x..i.o..x..o', h: 'x.o.x.oox.o.x.o.x.o.x.o.x.oox.o.', o: '..............................o.' },
    B: { k: 'x..x......x.x...x......xx.x.....', s: '....x..i.i..x..o....x..o.i..x.o.', h: 'x.o.xio.x.o.x.oox.oix.o.x.o.x.o.' } },
  dub: { cut: 1, A: { k: '........X...............X.....o.', r: '....x..o....o.x.....x..o..x...o.', h: '..x.o.x.o.x.o.x...x.o.xxo.x.o.xo' },
    B: { k: '........X.....o.........X.x.....', r: '....x..o..o...x...o.x..o......o.', h: '..x.o.xoo.x.o.x...x.o.x.o.xxo.x.', t: '............................o.o.' } },
  house: { cut: 1, A: { k: 'X...x...X...x...X...x...X...x..o', v: '....x.......x.......x.......x...', h: 'o.i.o.ioo.i.o.i.o.i.o.ioo.i.o.io', o: '..x...x...x...x...x...x...x...x.', p: 'oioxoioxoioxoioxoioxoioxoioxoiox' },
    B: { k: 'X...x...X...x.o.X...x...X..xx...', v: '....x.......x..o....x.......x.o.', o: '..x...x...x...x...x...x...x...x.', p: 'oioxoioxoioxoioxoioxoioxoioxoiox', r: '...o......o..o.....o......o.....' } },
  brush: { A: { k: 'o...i...o...i...o...i..oo...i...', s: 'o.i.x.iio.i.x.i.o.iix.i.o.i.x.oi', h: '....x.......x.......x.......x...' },
    B: { k: 'o...i...o.....o.o...i...o...i...', s: 'o.i.x.i.oii.x.i.o.i.x.iio.i.xioo', h: '....x.......x.......x.......x...' } },
  shuffle: { A: { k: 'x......xx.......x......xx..x....', s: '...ox..o..ooX..o..o.x..o..o.X.oo', h: 'x..ox..ox..ox..ox..ox..ox..ox..o' },
    B: { k: 'x..x...xx.......x......x.x.x....', s: '..o.x..o..o.X..oo...x..o..ooX..o', h: 'x..ox..ox..ox..ox..ox..ox..o..x.', o: '............................x...' } },
  trip: { cut: 1, A: { k: 'X.x.......x.....X......x..xx....', s: '....X..i.i..x..o....X..o....x.oo', h: 'x.xox.o.x.o.xox.x.xox.o.x.o.x.o.', o: '......................o.........' },
    B: { k: 'X..x......x..x..X.x.......x.....', s: '....X.oi....x..o..i.X..i.o..x..o', h: 'x.oxx.o.xoo.x.o.x.o.x.xox.o.xox.' } },
  bossa: { A: { k: 'x..ox...x..ox...x..ox...x..ox...', r: 'x..x..x...x..x..x..x..x...x..x..', p: 'xoooxoooxoooxoooxoooxoooxoooxoxo', n: '...o..ox......ox...o..ox......o.', m: '..........o...............o..o..' },
    B: { k: 'x..ox...x..ox...x..ox...x..ox..o', r: '..x...x...x..x..x..x..x...x..x..', p: 'xoooxoooxoooxoooxoooxoooxoooxoox', n: '...o..ox...o..ox......oxo.....x.', m: '..o.......o...............o.....' } },
  break: { cut: 1, A: { k: 'X.x....x..x.....X.x......xx.....', s: '....X..o.o..X..o.o..X..o.o..x..x', h: 'x.x.x.x.x.x.x.x.x.x.x.x.x.xxx.x.', o: '..........................x.....' },
    B: { k: 'X..x...x.xx.....X.x...x...x..x..', s: '..o.X..o.o..Xo.o....X.oo.o..X.oo', h: 'x.x.x.xxx.x.x.x.x.x.x.x.x.x.x.x.', d: '..............x...............x.' } },
  funk: { cut: 1, A: { k: 'X..x..x...x..x..X.x...x..xx...o.', s: '.o..X..o.o..X.oo.o..X..o.oo.X..o', h: 'XoxoXoxoXoxoXoxoXoxoXoxoXoxoXo.o', o: '..............................x.' },
    B: { k: 'X.x....x..xx....X..x..x....x..x.', s: 'o...X.o..o..X..o.o.oX..o.o..X.xx', h: 'XoxoXoxoXoxoXo.oXoxoXoxxXoxoXoxo', o: '..............x.................' } },
  disco: { cut: 1, A: { k: 'X...X...X...X...X...X...X...X..x', s: '....X..o....X.......X..o.o..X.oo', h: 'x.oox.oox.oox.oox.oox.oox.oox.oo', o: '..X...X...X...X...X...X...X...X.', y: '....x.......x.......x.......x...' },
    B: { k: 'X...X..xX...X...X...X...X.x.X...', s: '....X..o....X..oo...X..o....X.xx', h: 'xxooxxooxxooxxooxxooxxooxxooxxoo', o: '..X...X...X...X...X...X...X...X.', v: '....x.......x.......x.......x...' } },
  samba: { A: { k: 'X..oX..oX..oX..oX..oX..oX..oX..o', s: 'o.xoo.xoox.oo.xoo.xoox.oo.xoxoxx', p: 'XooxXooxXooxXooxXooxXooxXooxXoox', n: '..x...x..x..x.....x..x..x...x.x.', T: '....X.......X.......X.......X.X.' },
    B: { k: 'X..oX..oX..oX..oX..oX..oX..oX..x', s: 'oox.oxo.oox.ox.ooox.oxo.ox.oxxoo', p: 'XooxXooxXooxXooxXooxXooxXooxXoox', u: 'x..x..x...x.x...x..x..x..x..x.x.', T: '....X.......X..o....X.......X...', w: 'x.x.oo.x.xx.o.x.x.x.oo.x.xx.o.x.' } },
  steppers: { cut: 1, A: { k: 'X...X...X...X...X...X...X...X...', r: '......x..x....x.......x..xo...x.', s: '........X...............X.....o.', h: 'x.xox.xxx.xox.xox.xox.xxx.xox.xx' },
    B: { k: 'X...X...X...X.x.X...X...X...X...', r: '...x..x......xo....x..x..x....o.', s: '........X...............X..o.o..', h: 'x.xxx.xox.xxx.xox.xox.xxx.xox.x.', o: '..............................x.', t: '............................o...' } },
  swing: { A: { k: 'o...o...o...o..xo...o...o..xo...', s: '..i....x....o..o.......o..x....x', d: 'X...x..oX...x..oX...x..oX...x..o', h: '....x.......x.......x.......x...' },
    B: { k: 'o..xo...o...o...o...o..xo...o.x.', s: '.......o..x....oo..x.......o.xoo', d: 'X...x..oX...x..oX..ox..oX...x..o', h: '....x.......x.......x.......x...' } },
  train: { A: { k: 'X...x...X...x...X...x...X...x.x.', s: 'ooXoooXoooXoooXoooXoooXooXXoooXo', h: '..x...x...x...x...x...x...x...x.', y: '....o.......o.......o.......o...' },
    B: { k: 'X...x...X...x...X..xx...X...x...', s: 'oxXoooXoooXooxXoooXoooXoooXoxxXX', h: '..x...x...x...x...x...x...x...x.' } },
  stomp: { cut: 1, A: { k: 'X..x..x.X..x....X..x..x.X.xx....', s: '....X..o....X..o....X..o.o..X.o.', h: 'x.xox.xox.xox.xox.xox.xox.xox.xo', v: '....x.......x.......x.......x...', T: '..............x...............xx' },
    B: { k: 'X..x..x.X..x..x.X.x...x.X..x....', s: '..o.X..o....X.oo....X..o..o.X..o', h: 'x.xox.xxx.xox.xox.xox.xox.xxx.xo', v: '....x.......x.......x.......x...', t: '..............o.............x.x.' } },
  drive: { cut: 1, A: { k: 'X...x..xX.x.x...X...x..xX.x.x..o', s: '....X..o.o..X..o....X..o.o..X.oo', h: 'XoxoXoxoXoxoXoxoXoxoXoxoXoxoXoxo', o: '..x...............x.............' },
    B: { k: 'X.x.x..xX..xx...X.x.x...X.xxx...', s: '.o..X..o....X.o..o..X..o.o..X.xx', h: 'XoxoXoxoXoxoXoxoXoxoXoxoXoxoXoxo', o: '..............x...............x.' } },
  heavy: { cut: 1, A: { k: 'X..x....X.x...x.X..x..x.X.x.....', s: '....X.......X..o....X..o....X.o.', h: 'X.x.X.x.X.x.X.x.X.x.X.x.X.x.X.x.', T: 'X.......x.......X.......x..x....' },
    B: { k: 'X.xx....X..x..x.X..x....X.xx..x.', s: '....X..o....X.......X..o.o..X..x', d: 'X...x...X...x...X...x...X...x...', T: 'X.......x...............x.....xx' } },
  heart: { A: { j: 'X..o........X..oX..o........X..o', m: '........o...............o..i....', p: '....i.......i.i.....i.......i.i.' },
    B: { j: 'X..o......o.X...X..o........X..o', n: '........i..o............o.....i.', p: '....i.i.....i.......i.i.....i.i.' } },
  circle: { A: { j: 'X.....x...x.....X.....x...x..o..', n: '..x.o..x..o.x.xo..x.o..x..x.x.xo', m: '....x....x......o...x....x......', p: 'XoxoXoxoXoxoXoxoXoxoXoxoXoxoXoxo', v: '....x.......x.......x.......x...', u: '.....o.....o.o.x.o...o.....o..xx' },
    B: { j: 'X..x..x...x.....X.....x.X.x.....', n: '..x..x.o..x.xo.x..x.o..xo.x.x.xx', m: '....o...x.......x...x.....x.....', p: 'XoxoXoxoXoxoXoxoXoxoXoxoXoxoXoxo', v: '....x.......x.......x.......x..x', u: 'x..o..o.x..o..o.x..o.xo.x..o.xxx' } },
  acid: { cut: 1, A: { k: 'X...X...X...X...X...X...X...X.x.', h: 'oxoxoxoxoxoxoxoxoxoxoxoxoxoxoxxx', o: '..X...X...X...X...X...X...X...X.', r: '...x..x....x..x....x..x....x.xx.', s: '............X...........o...X..o', v: '....x.......x.......x.......x...' },
    B: { k: 'X...X...X..xX...X...X...X...X..x', h: 'oxxxoxoxoxxxoxoxoxxxoxoxoxxxoxox', o: '..X...X...X...X...X...X...X...X.', r: 'x..x..x..x..x.x.x..x..x..x..x.x.', v: '....X.......X.......X.......X...' } },
  jungle: { cut: 1, A: SPACE.A, B: SPACE.B },
  // The city at night: a bus with a limp, a counter that swings, a drum with one shoe in it, a machine, a wave made of pins, and four in the morning.
  strut: { cut: 1, A: { k: 'X..x......x..x..X.x....x..x.....', s: '....X..o.o..X..o.o..X..o.oo.X.o.', h: 'x.xxx.x.x.xxx.x.x.xxx.x.x.xxx...', o: '..............................x.', r: '......................x.........' },
    B: { k: 'X.x....x..x..x..X..x..x...x.x...', s: '....X.oo.o..X..o.o.oX..o.o..X.xx', h: 'x.xxx.xxx.x.x.xxx.xxx.x.x.xxx.x.', n: '..x...x...x..x....x..x....x..x..' } },
  boogaloo: { A: { k: 'X..x..x...X..x..X..x......X..x..', s: '...oX..o.x.oX..o.o.oX..x.o.oX.o.', d: 'X.x.X.xxX.x.X.x.X.x.X.xxX.x.X.xx', r: '..................x...x.........', y: '....x.......x.......x.......x...' },
    B: { k: 'X..x..x...X.x...X.xx..x...X..x..', s: '..o.X..o.x.oX..x.o.oX..o.x.oX.oo', d: 'X.xxX.x.X.xxX.x.X.xxX.x.X.x.X.xx', v: '....x.......x.......x..x....x...' } },
  tumble: { cut: 1, A: { k: 'X.....x.....X...X.....x..x..X...', s: '...x..o..x.o..x....x..o..x..x.xo', h: 'x.ox.ox.ox.ox.o.x.ox.ox.ox.ox.oo', w: 'x..x..x..x..x...x..x..x..x..x.x.', p: 'oxooxooxooxooxoooxooxooxooxooxoo' },
    B: { k: 'X..x..X..x..X...X.....X..x..X.x.', s: '...X..o..X.o..X..o.X..o..X.oX.xx', h: 'xoxxoxxoxxoxxoxoxoxxoxxoxxoxxoxo', n: 'x..x..x..x..x.x.x..x..x..x..x...', T: '............x.............x..x.x' } },
  electro: { cut: 1, A: { k: 'X..x..x.....x...X..x..x...x.....', s: '....X.......X..o....X..o....X.o.', v: '....x.......x.......x.......x..x', h: 'x.xxx.xxx.xxx.xxx.xxx.xxx.xxxxxx', r: '..x..x..x.x..x....x..x..x.x.xx..', o: '..............x.................' },
    B: { k: 'X..x..x..x..x.x.X.xx..x...x..x..', s: '....X..o....X.......X..o.o..X.xx', v: '....X.......X.......X.......X...', h: 'xxxxxxxxxxxxxxxxxxxxxxxxxxxx....', w: 'x..x..x...x.x...x..x..x...xxx...' } },
  surf: { cut: 1, A: { k: 'X...x.x.X...x.x.X...x.x.X.x.x...', s: '....X.X.....X.......X.X.....X.oo', d: 'X.x.X.x.X.x.X.x.X.x.X.x.X.x.X.x.', T: 'x..x....x..x....x..x....x..x..xx', y: '..x...x...x...x...x...x...x...x.' },
    B: { k: 'X.x.x.x.X.x.x...X...x.x.X.xxx...', s: 'o.oxXoo.o.oxXoo.o.oxXoo.o.xxXXXX', d: 'X...X...X...X...X...X...X.......', t: '..x...x...x.......x...x...xx....', T: 'X...x...X...x...X...x...X.....xx' } },
  // Later on: a lorry park with a sound system in it, a wall with a beat, forty floors of pipes, a drum for a monster, a machine that goes ping, a parade of parcels,
  // a cowbell and a hole in the road, a boat that skips, a motorway, a bakery at four, a loose wire, and a machine that thinks.
  garage: { cut: 1, A: { k: 'X.....x...x..x..X.....x...xx....', s: '....X..o....X.o.....X..o..o.X..o', h: 'x.ox.oxox.ox.xo.x.ox.oxox.ox.xoo', o: '..x.......x.......x.......x.....', r: '...x..x..x....x....x..x.x..x..xx', p: 'o.oo.oo.o.oo.oo.o.oo.oo.o.oo.oo.' },
    B: { k: 'X.....xx..x.....X..x..x...x..x..', s: '....X..o.o..X.......X.oo....X.xx', h: 'xoox.oxoxoox.xo.xoox.oxoxoox.xo.', o: '......x.......x.......x.......x.', w: '..x..x..x..x..x...x..x..x.xx.x..' } },
  boom: { cut: 1, A: { k: 'X..x.....xx.....X..x.....xx...x.', s: '....X..i..i.X..o....X..i..i.X.o.', h: 'x.x.x.xox.x.x.x.x.x.x.xox.xox.x.', o: '..............x.................', y: '....o.......o.......o.......o...' },
    B: { k: 'X.x....x..x.....X.x....x..xx....', s: '....X.oi....X..o....X.oi.o..X.oo', h: 'x.xox.x.x.xox.x.x.xox.x.xxx.x...', r: '.........x..x.............x..x.x' } },
  pipes: { A: { k: 'x..o..x...x.....x..o..x...x...o.', s: '....x..o.o..x..o....x..o.o..x.oo', w: 'x..x..o.x.o..x.ox..x..o.x.o.x.xo', b: '..o...x....o..x...o...x....o.x..', r: '.o..o.....x..o...o..o.....x.o..x' },
    B: { k: 'x..o..x.x.......x..o..x.x..x....', s: '..o.x..o..o.x.o...o.x..o..o.x.xx', w: 'x.ox..x.ox..x.o.x.ox..x.ox.x.xox', T: '....o..x............o..x......xx', p: 'oixioixioixioixioixioixioixioixi' } },
  toms: { A: { k: 'X...x...X...x...X...x...X...x.x.', T: 'X.oxo.X.o.x.o.X.X.oxo.X.o.xxo.XX', t: '....x..o..o...x.....x..o..x.x...', s: '..o....o....o..o..o....o....x.oo', h: '....x.......x.......x.......x...' },
    B: { k: 'X...x...X...x...X...x...X..xX...', T: 'XooxooXooxooXoooXooxooXooxooxoxx', t: '...x..x..x...x.....x..x..x.x..x.', s: '....X..o....X..o....X..o..X.X.xx', d: 'X...x..oX...x..oX...x..oX...x..o' } },
  monitor: { cut: 1, A: { k: 'X..x....X..x....X..x....X..x..x.', b: 'x...............x...............', s: '....X..o....X..o....X..o.o..X.o.', r: '...x..x...x...x....x..x...x..xx.', p: 'xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxo', o: '......x.......x.......x.......x.' },
    B: { k: 'X..x..x.X..x....X..x..x.X.xx....', b: 'x.......x.......x.......x...x...', s: '....X..o.o..X..o....X..o....X.xx', n: '..x..x..x..x..x...x..x..x..x.xx.', h: 'x.xxx.x.x.xxx.x.x.xxx.x.x.xxxxxx' } },
  parade: { A: { k: 'X.....x.x..x..x.X.....x.x..x....', s: 'X.ooX.ooX.oXo.oXo.oXo.ooX.oXoxxX', T: 'x..x..x...x.....x..x..x.....x.x.', b: 'x.xxx.xxx.xxx.x.x.xxx.xxx.xxx.x.', y: '....x.......x.......x.......x...' },
    B: { k: 'X..x..x...x..x..X..x..x...x.X...', s: 'ooXoooXooXooXoXoooXoooXooXoXXxXX', b: 'x.x.x.xxx.x.x.x.x.x.x.xxx.x.x.x.', c: '............................x...', v: '....x.......x.......x.......x..x' } },
  gogo: { cut: 1, A: { k: 'X..x..x...x..x..X..x...x..x.x...', s: '....X..o..o.X.o.....X..o.oo.X..o', b: 'x..x..xx.x.x..x.x..x..xx.x.x.xx.', n: '..xo.xo.x.o.xo.x..xo.xo.x.oxxo.x', m: 'x.........x.....x.........x...x.', h: 'x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.xo' },
    B: { k: 'X..xx.....x..x..X..x..x.x.x..x..', s: '..o.X..o.oo.X..o..o.X..o..x.X.xx', b: 'x.xx.x.xx.xx.x..x.xx.x.xx.xx.xx.', n: 'x.oxx.ox.oxxo.x.x.oxx.ox.oxxx.xx', T: '..............x...........x..xx.' } },
  ska: { cut: 1, A: { k: '....X.......X.......X.......X.x.', s: '....X..o....X.......X..o....X.oo', h: '..x...x...x...x...x...x...x...xx', r: 'x..x..x.......o.x..x..x....x..x.', y: '..x...x...x...x...x...x...x...x.' },
    B: { k: 'X...X...X...X...X...X...X...X..x', s: '....X....o..X..o....X....o..X.xx', h: 'x.X.x.X.x.X.x.X.x.X.x.X.x.X.x.X.', t: '..............xx............x.x.', w: 'x.xx.x..x.xx.x..x.xx.x..x.x.xx.x' } },
  // Under water: a wave, a fast length, a beach, a crew, a band that has not been told, something that pings, a line with a hole in it, people who whisper,
  // the pull of the whole sea, somebody's ribs, a jig on a slope, and every gun on one side.
  lapping: { cut: 1, A: { k: 'X.....x...x.....X.....x...xx....', s: '....X..o..o.x..o....X..o..o.x.oo', h: 'xoox.oxooxo.xoxoxoox.oxooxo.xoxo', p: 'o.ox.oo.oxo.oo.xo.ox.oo.oxo.oo.x', o: '..............x...............x.' },
    B: { k: 'X..x..x...x...x.X.....x..xx...x.', s: '....X.oo..o.x..o..o.X..o..o.x.xx', h: 'xoxo.oxoxoo.xoxoxoxo.oxoxoo.xo..', n: '......x..x..x.........x..x..x.x.', r: '..x............x..x............x' } },
  swim: { cut: 1, A: { k: 'X..o..x.X..x..x.X..o..x.X.xx..x.', s: '....X..o....X..o....X..o.o..X.o.', h: 'XoxoxoxoXoxoxoxoXoxoxoxoXoxoxoxo', T: 'x.........x.....x.........x...xx', v: '....x.......x.......x.......x...', o: '......x...............x.........' },
    B: { k: 'X..x..x.X.....x.X..x..x.X..xx...', s: '..o.X..o..o.X.oo..o.X..o....X.xx', h: 'XoxoXoxoXoxoXoxoXoxoXoxoXoxoX...', t: 'x..x......x.x...x..x......x.xx..', v: '....x.......x..x....x.......x..x', y: '..x...x...x...x...x...x...x...x.' } },
  calypso: { A: { k: 'X..x..x.X..x..x.X..x..x.X..x..x.', s: '...o..x....o..x....o..x....o.xxo', p: 'XoxoXoxoXoxoXoxoXoxoXoxoXoxoXoxo', n: 'x.ox.ox.x.oxo.x.x.ox.ox.x.oxoxx.', b: 'x.x.xx.xx.x.xx..x.x.xx.xx.x.x.x.', r: '..x...x...x..x....x...x...x..x.x' },
    B: { k: 'X..x..x.X..x..x.X..x..x.X..xx...', s: '..o...x.o.o...x...o...x.o.o.xxxx', p: 'XoxxXoxoXoxxXoxoXoxxXoxoXoxxXoxo', m: '..x..x....x..x....x..x....x..xx.', b: 'x..x.x.xx..x.x..x..x.x.xx..xx.x.', T: '......x.......x.......x...x...xx', y: '....x.......x.......x.......x...' } },
  shanty: { A: { k: 'X..o..x.X.....x.X..o..x.X..x..x.', j: 'X.......x.......X.......x.......', v: '....X.......X.......X.......X..x', s: '....x..o.o..x..o....x..o.o..x.oo', y: '..x...x...x...x...x...x...x...x.', w: 'x.oxo.x.x.oxo.x.x.oxo.x.x.oxoxx.' },
    B: { k: 'X..x..x.X..x..x.X..x..x.X.x...x.', j: 'X.......x.....x.X.......x...x.x.', v: '....X.......X.......X...x...X.x.', s: '..o.x..o..o.x.oo..o.x..o..o.x.xx', y: 'x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.', T: '..............x.............x..x' } },
  secondline: { A: { k: 'X..x..X...x.X...X..x..X...x.X.x.', s: 'X.oXooXoo.XoX.oxX.oXooXoo.XoXoxx', h: '....x.......x.......x.......x...', b: 'x.xx.xx.x.xx.xx.x.xx.xx.x.xx.xx.', c: 'x...............................', y: '..x...x...x...x...x...x...x...x.' },
    B: { k: 'X..x..X...X...x.X..x..X...X.X...', s: 'XooXo.XooXooX.xoXooXo.XooXooXXXX', T: '......x...x...........x...x.x.xx', b: 'x.xx.xx.xx.xx.x.x.xx.xx.xx.x....', v: '....x..x....x.......x..x....x...', c: '............................x...' } },
  sonar: { cut: 1, A: { k: 'X.....x.X..x....X.....x.X..x..x.', b: 'X...............X...............', s: '....X..o....X.o.....X..o..o.X..o', h: 'x.oxx.o.x.oxx.o.x.oxx.o.x.oxx.xo', r: '..x..x....x..x.x..x..x....x..xx.', o: '..............x.................' },
    B: { k: 'X..x..x.X.....x.X..x..x.X.xx....', b: 'X.......o.......X.......o...o...', s: '....X..o.o..X..o....X.oo....X.xx', h: 'xoxoxoxoxoxoxoxoxoxoxoxoxoxoxxxx', T: 'x.....x...x.....x.....x...x...x.', v: '............x...............x..x' } },
  broken: { cut: 1, A: { k: 'X..x......x..x..X.....x...x..x..', s: '....X..o.x....o...o.X..o.x...ox.', h: 'x.xxx.xox.xxx.xox.xxx.xox.xxx.xo', r: '..x...x....x..x...x...x....x.xx.', n: '.....x..x.......x....x..x.....x.', o: '......x.......x.......x.......x.' },
    B: { k: 'X.x...x..x....x.X..x..x..x..x...', s: '....X..o..ox.oo.....X.oo..ox..xx', h: 'xxox.xxoxxox.xxoxxox.xxoxxox.x..', p: 'oioxoioxoioxoioxoioxoioxoioxoiox', v: '....x......x........x......x....', m: '..x..x....x..x....x..x....x..xx.' } },
  whisper: { A: { k: 'x.....o.....x...x.....o...o.x...', r: '....x..o....x..o....x..o.o..x...', s: 'i.i.i.i.i.i.i.iii.i.i.i.i.i.iioo', h: 'o.i.x.i.o.i.x.ioo.i.x.i.o.iix.i.', w: '......o.......o.......o......o.o', d: 'x...............x...............' },
    B: { k: 'x..o....x.....o.x..o....x...o...', r: '....x...o...x.......x..o....x.oo', h: 'o.i.x.iio.i.x.i.o.i.x.i.o.i.x.oi', u: '..o..o....o..o....o..o....o..oo.', p: 'i.o.i.o.i.o.i.o.i.o.i.o.i.o.i.oo' } },
  undertow: { cut: 1, A: { k: 'X......x..x.....X......x..xx....', s: '........X......o........X....o.o', T: 'X.......x..x....X.......x..x..xx', h: 'x.oxx.ox.xoxx.oxx.oxx.ox.xoxx.ox', j: 'X...............X...............', o: '..............x...............x.' },
    B: { k: 'X..x...x..x...x.X......x..x..x..', s: '........X..o...o.......oX....xxx', T: 'X..x....x.......X..x....x.....xx', t: '......x.......xx......x...x.x...', d: 'x...x...x...x...x...x...x...x...', r: '..x..x....x..x....x..x....x..x..' } },
  bones: { A: { k: 'X..x..x...x.X...X..x..x...x.X...', w: 'X.xoX.oxXo.xX.xoX.xoX.oxXo.xXoxx', r: '..x..x.x..x..x.x..x..x.x..x.x.xx', s: '....x..o....x..o....x..o.o..x.o.', T: '......x...........x...x.........', p: 'xoxoxoxoxoxoxoxoxoxoxoxoxoxoxoxo' },
    B: { k: 'X..x..x.X...x...X..x..x.X..xx...', w: 'XoxXoxXoxXoxXoxoXoxXoxXoxXoxXxXx', n: '..x..x....x..x....x..x....x..xx.', s: '..o.x..o..o.x.oo..o.x..o..o.x.xx', t: '......x.......x.......x...x.x...', y: '....x.......x.......x.......x...' } },
  hornpipe: { A: { k: 'X...x...X...x...X...x...X...x.x.', s: 'x.oxx.ooxooxx.oox.oxx.ooxooxx.xx', j: 'X.......X.......X.......X.......', y: '..x...x...x...x...x...x...x...x.', v: '....x.......x.......x.......x...', w: 'xoxxxoxoxoxxxoxoxoxxxoxoxoxxxxxx' },
    B: { k: 'X...x..xX...x...X...x..xX.x.x...', s: 'xoxoxxooxoxoxxooxoxoxxooxoxxXxXx', T: 'x...x...x...x...x...x...x.x.x.xx', y: 'x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.', v: '....X.......X.......X.......X.x.' } },
  cannons: { cut: 1, A: { k: 'X..xX.x.X..x..x.X..xX.x.X.xx..x.', s: '....X..o.o..X..o....X..o.oo.X.oo', j: 'X.......X.......X.......X.....X.', T: 'x..x..x.....x.x.x..x..x.....x.xx', h: 'XoxoXoxoXoxoXoxoXoxoXoxoXoxoXoxo', c: 'x...............................' },
    B: { k: 'X.x.X..xX.x...x.X.x.X..xX.xxx...', s: '..o.X..o..o.X.oo..o.X..o..o.XXXX', j: 'X.....X.X.......X.....X.X.......', t: '..x..x....x..x....x..x....x..x..', d: 'x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.x.', T: '......x.......xx......x...x.x.xx' } },
  motorik: { cut: 1, A: { k: 'X.x.x.x.X.x.x.x.X.x.x.x.X.x.x.xx', s: '....X.......X.......X.......X..o', h: 'XoxoXoxoXoxoXoxoXoxoXoxoXoxoXoxo', p: 'o.x.o.x.o.x.o.x.o.x.o.x.o.x.o.x.', o: '..............................x.' },
    B: { k: 'X.x..xx.X.x..xx.X.x..xx.X.x.xxx.', s: '....X..o....X..o....X..o..o.X.xo', h: 'XoxxXoxxXoxxXoxxXoxxXoxxXoxxXoxx', b: 'x..x..x...x..x..x..x..x...x.x.x.', v: '....x.......x.......x.......x...' } },
  mambo: { A: { k: '..x...x...x...x...x...x...x...x.', b: 'x.xxx.xox.xxx.x.x.xxx.xox.xxxox.', n: 'xoo.xoXXxoo.xoXXxoo.xoXXxoo.xoXX', m: 'o..o...xo..o..xxo..o...xo..o..xx', w: '..x.x...x..x..x...x.x...x..x..x.', s: '....o.......o..x....o.......x.xx' },
    B: { k: 'x..x..x.x..x..x.x..x..x.x..x..x.', b: 'X.x.X.xxX.x.X.xxX.x.X.xxX.x.X.xx', n: 'xoXoxoXXoXxoxoXXxoXoxoXXoXxoxXXX', t: '...x..x..x.........x..x..x.xx.x.', w: 'x..x..x...x.x...x..x..x...x.x...', p: 'XoxoXoxoXoxoXoxoXoxoXoxoXoxoXoxo' } },
  volt: { cut: 1, A: { k: 'X..x..X...X..x..X..x..X...X.X...', s: '....X.....o.X..x....X..oo.o.X.xx', h: 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', o: '......x.......x.......x.......x.', r: 'x..x.x..x.x..x.xx..x.x..x.x..xxx', v: '....X.......X.......X.......X...' },
    B: { k: 'X.X..x..X..x.X..X.X..x..X.xx.x..', s: '....X.oo.o..X..o....X.oo.o.xXxxx', h: 'xoxxxoxxxoxxxoxxxoxxxoxxxoxxxoxx', T: '..........x..x............x.x.x.', d: 'X...X...X...X...X...X...X...X...' } },
  afro: { cut: 1, A: { k: 'X..x..o...x..x..o.xx..x...x...x.', s: '..o.x..o.x..o.xo..o.x..o.xo.x.oo', h: 'x.xox.x.xox.x.xox.xox.x.xox.x.x.', o: '......x...............x.....x...', p: 'XooXoxooXooXoxooXooXoxooXooXoxoo', w: 'x..x..x...x.x...x..x..x...x.x...' },
    B: { k: 'X.x..x..x..x..x.X.x..x....xx..x.', s: '...ox.o.ox..x..o...ox.o.ox.xx.xo', h: 'xx.xx.x.xx.xx.x.xx.xx.x.xx.xx.xx', n: 'x.xx.o.x.xo.x.x.x.xx.o.x.xo.xxx.', b: 'x.x.xx.x.xx.x.x.x.x.xx.x.xx.x.x.' } },
  bop: { A: { k: 'i...i..xi...i...i..ox...i...i.x.', s: '..o....x..o..x.......x....o....x', d: 'X...x..xX...x..xX...x..xX..xx..x', h: '....x.......x.......x.......x...' },
    B: { k: 'i..xi...i..xi...i...x..xi.......', s: '.......x.o.....x..x..x....xx.oxx', d: 'X...x..xX..xx..xX...x..xX...x..x', h: '....x.......x.......x.......x...' } },
  gallop: { cut: 1, A: { k: 'X.xxX.xxX.xxX.xxX.xxX.xxX.xxX.xx', s: '....X.......X..o....X..o....X.oo', h: 'X...x...X...x...X...x...X...x...', o: '..x...x...x...x...x...x...x...x.' },
    B: { k: 'X.xxX.xxX.xxX...X.xxX.xxX.x.X...', s: '....X..o....X.xx....X..o.o..X.xx', d: 'X.x.X.x.X.x.X.x.X.x.X.x.X.x.X.x.', T: '............x.x.............x.xx' } },
};
// How the slices go back together. The first two of each are the break as it was played.
const PLAIN = ['A01234567', 'A89abcdef', 'A01234567', 'B89abcdef', 'B01234567', 'A89abcdef', 'A0123cdef', 'B89ab4567', 'B0123cdef', 'A89ab4567'];
const CUT = ['A01234567', 'A89abcdef', 'A01234563', 'B89abcdef', 'B01234567', 'A89a3cdef', 'A0-1-2-3-4-5-6-66', 'B89ab4567', 'A0121456f', 'B0123c-e-', 'A89a2c6ef', 'B0-1-2-3-c-5-e-ee'];
const FILLS = ['A0123.... s:........oxxoXoxX t:............x... T:..............x.', 'B0123.... s:........x..x..xx t:.........x..x... T:..........x..x.. k:........x.....x.', 'A012..... s:......o.x.xxx... t:............xx.. T:..............xx k:......x...x...x.',
  'B01234... s:..........oox4xx T:............x.x. k:..........x.....', 'A0123.... t:........xx.x.... T:............xx.x s:........o.x.x.x.'];
const SNIPS = ['A0-1-2-3-4-5-6666 ~up', 'B012345.. s:............2244 ~up', 'A0123 ~stut2 s:............o.xx', 'A0-1-2-3-c-c-6-.. s:.............xxx', 'B0123.... s:........x..x2244 k:........x..x....'];
const HALF = ['A0123456. ', 'A01234567 s:...............o', 'B012345.. t:............x.x. T:.............x.x', 'A0-2-.... s:........oxx4X4X4'];
const made = new Map();
/** One bar of a groove. part: 'play', 'fill' for the end of a section, 'turn' for a smaller one. pick: which of them. */
export function grooveBar(groove, part, pick) {
  const G = GROOVES[groove], list = part === 'play' ? (G.cut ? CUT : PLAIN) : part === 'turn' ? HALF : G.cut && pick % 2 ? SNIPS : FILLS, text = list[(part === 'fill' && G.cut ? pick >> 1 : pick) % list.length], key = groove + text;
  if (!made.has(key)) made.set(key, read(text, 1, G));
  return made.get(key).hits;
}
export const isCut = (groove) => !!GROOVES[groove].cut;
/** What a drummer plays to bring everybody into a fight, in sixteenths from its beginning. */
export const PICKUPS = { fight: 's:o.xxXx t:....x. T:.....x k:x.....'.split(' '), boss: 's:o.oxx4X4 t:....x.x. T:.x...x.x k:x..x..x.'.split(' ') };
export const pickup = (kind) => PICKUPS[kind].flatMap((r) => [...r.slice(2)].flatMap((c, i) => (c === '4' ? [0, 0.25, 0.5, 0.75].map((x) => ({ at: i + x, d: r[0], v: 0.6 + x * 0.4, up: 1 })) : LOUD[c] ? [{ at: i, d: r[0], v: LOUD[c] * (0.6 + 0.4 * i / r.length), up: 1 }] : [])));
export const GROOVE_NAMES = Object.keys(GROOVES);
for (const [n, G] of Object.entries(GROOVES)) for (const L of [G.A, G.B]) for (const [d, row] of Object.entries(L)) if (row.length !== 32) throw new Error(`${n} ${d} ${row.length}`);
