// The drums of The Breakthrough. Two breaks are played once, cut into sixteen slices each, and put back together by hand, bar by bar.
// The way of writing them down comes from Musique, and Strudel before it.
//
//   A0-2-05a7      break A or B; 0-9 a-f is a slice, - lets it run on, . cuts it. However many there are, they share the bar evenly.
//   ~rev ~stut4 ~fast2 ~rot3 ~up ~down ~low      backwards; the first quarter four times; twice as fast; three sixteenths late; winding up, down; an octave of dust
//   s:x..o..24     a drum by itself: x hard, o soft, 2-8 that many in one step. k s h o c, g a kick through a broken amplifier, z and q small things that fly past
//   bare           everybody else stops and looks at the drummer
const LOOPS = {
  A: { k: 'x.x.......xx....x.x.......x..x..', s: '....x..o.o..x..o....x..o.o.ox.o.', h: 'x.xxx.x.x.x.x.x.x.x.x.xxx.x.....', o: '..............................x.' },
  B: { k: 'x.....x...x..x..x..x..x...x.....', s: '..o.x..o..o.x.oo.o..x.o.o..ox.xx', h: 'x.xox.x.xxx.x...x.x.xox.x.x.x...', o: '..............x...............x.' },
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
const LOUD = { x: 1, o: 0.42 };

/** One bar of a slice row: which piece of the break sounds when, for how long. */
function sliced(row, scale) {
  const L = LOOPS[row[0]], s = row.slice(1), D = 16 / s.length, out = [];
  for (let i = 0; i < s.length; i++) {
    const n = '0123456789abcdef'.indexOf(s[i]); if (n < 0) continue;
    let run = 1; while (s[i + run] === '-') run++;
    for (let q = 0; q * scale < run * D - 0.001 && q < 32; q++) for (const d of ['k', 's', 'h', 'o']) { const v = LOUD[L[d][(n * 2 + q) % 32]]; if (v) out.push({ at: i * D + q * scale, d, v, up: 1.06 }); }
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
function read(bar, scale) {
  let all = [], bare = false, now = [];
  for (const w of bar.trim().split(/\s+/)) {
    if (w === 'bare') { bare = true; continue; }
    if (w[0] === '~') { const [, name, n] = /^~([a-z]+)(\d*)$/.exec(w); now = TRICKS[name](now, +n || 2); continue; }
    all.push(...now); now = w[1] === ':' ? steps(w[0], w.slice(2)) : sliced(w, scale);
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
