// The arranger. scores.js says what a piece is: a tune, some chords, a groove. This writes out what everybody plays, from the first bar
// to the last, the way people do: nobody repeats a bar for ever, the tune is told differently each time, chords move by the
// smallest step, the bass listens to the drums, and somebody always breathes. Both soundtracks play from these pages.
// Everything is worked out from the name of the piece, so it is the same every time and any bar can be looked up.
import { breakBar, grooveBar, isCut, pickup } from './breaks.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fold = (m, low, high) => { while (m > high) m -= 12; while (m < low) m += 12; return m; };
function dice(text) {
  let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const next = () => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { next, chance: (p) => next() < p, pick: (a) => a[Math.floor(next() * a.length)], between: (a, b) => a + next() * (b - a) };
}

// tune: what is told. e: how hard everybody plays, from the first bar of the section to the last.
const FORMS = {
  walk: [{ tune: 'tell', bars: 8, e: [0.45, 0.55] }, { tune: 'again', bars: 8, e: [0.52, 0.64], second: 'answer' }, { tune: 'away', bars: 8, e: [0.55, 0.62] }, { tune: 'rest', bars: 4, e: [0.36, 0.42] }, { tune: 'home', bars: 8, e: [0.62, 0.74], second: 'beside' }],
  fight: [{ tune: 'tell', bars: 8, e: [0.82, 0.88] }, { tune: 'again', bars: 8, e: [0.84, 0.92], second: 'answer' }, { tune: 'away', bars: 8, e: [0.86, 0.94], second: 'answer' }, { tune: 'solo', bars: 8, e: [0.8, 0.94] }, { tune: 'build', bars: 4, e: [0.6, 0.98] }, { tune: 'home', bars: 8, e: [0.96, 1], second: 'beside' }],
  boss: [{ tune: 'riff', bars: 4, e: [0.9, 0.96] }, { tune: 'tell', bars: 8, e: [0.92, 0.96], second: 'answer' }, { tune: 'away', bars: 8, e: [0.92, 1], second: 'answer' }, { tune: 'riff', bars: 4, e: [0.9, 0.98] }, { tune: 'solo', bars: 8, e: [0.9, 1] }, { tune: 'build', bars: 4, e: [0.64, 1] }, { tune: 'home', bars: 8, e: [1, 1], second: 'beside' }],
};
// Where the harmony goes when the tune goes away, by the brightness of the scale.
const AWAY = { bright: [[3, 4, 2, 5, 1, 4, 0, 4], [5, 3, 0, 4, 5, 3, 1, 4], [1, 4, 2, 5, 3, 3, 1, 4]], dark: [[5, 6, 0, 0, 5, 6, 2, 4], [3, 3, 0, 0, 5, 5, 6, 4], [2, 6, 3, 5, 2, 6, 4, 4]], odd: [[1, 1, 0, 0, 1, 1, 6, 1], [3, 1, 0, 0, 3, 1, 6, 6], [1, 0, 6, 1, 3, 1, 1, 6]] };

// One bar each, three or four ways to play it. R root, O the root above, 5 fifth, 7 seventh, 3 third, d the fifth below, a and b a half step under or over
// where the next bar begins. r is a ghost of the root, x a string slapped and choked. A dot lets it ring, a comma stops it.
const BASS = {
  walkin: ['R,..r.R,5,..O,..', 'R,....5,R,.7O,5,', 'R,..O,..5,..3.a,', 'R,.xR,3,5,..7,a,'], lazy: ['R...,.r5..,.7.,.', 'R..,.R3...5,..a,', 'R...,.O.7,..5,b,', 'R.....,.5..7O,a,'],
  bossa: ['R..5,.r5R..5,.a.', 'R..5,.5.O..5,.R,', 'R..3,.5.R..5,.b.', 'R..5,.O,7..5,.a.'], dub: ['R..R,.....O,7,5,', 'R,..,.R.3.5.,...', '..R,R...,.5,7,O,', 'R..R,...,.d,.r5,'],
  soul: ['R,.xR,O,.x5,7,a,', 'R..r.,O7..5,.xa,', 'R,xO,.7,..5,3.a,', 'R,.xR,.5R,.O7,b,'], amble: ['R...3...5...a...', 'R...5...O.7.5.a.', 'R..r5...3...b...', 'O...7...5.3.a...'],
  deep: ['R.......,.5.O...', 'R.....,.d...5...', 'R.........,.7.a.', 'R...5...O.....a,'], offbeat: ['..R,..R,..O,.x5,', '..R,.xR,..5,..O,', '..R,..O,.x7,..5,', '..R,..R,..3,5,a,'],
  funk: ['R,xO,.R,.r7,xO5,', 'R,.xR,O,x.R,7,a,', 'R,R,x.O,..5x7,O,', 'R,xR,xO7,x5,3,a,'], slap: ['R,R,x.O,x.7,O,a,', 'R,xO,xR,.xO,7,5,', 'R,R,.xO,R,xO,.b,', 'R,.xO,O,R,7,5xa,'],
  disco: ['R,O,R,O,R,O,R,O,', 'R,O,R,O,5,O,7,a,', 'R,OrR,O,R,OrR,O,', 'R,O,3,O,5,O,7,O,'], octaves: ['R,rOR,rOR,rO5,rO', 'R,rOR,rO7,rO5,a,', 'R,rOR,rO3,rO5,7O', 'R,RO.,RO5,7OO,a,'],
  samba: ['R..5,.5,R..O,.5,', 'R..5,.O,R..5,.a,', 'R..5,x5,O..5,x7,', 'R..3,.5,R..O7.a,'], steps: ['R,R,x.R,R,O,x.7,', 'R,R,5,R,O,7,5,a,', 'R,xR,xR,O,.x7,5,', 'R,R,3,R,5,R,7,a,'],
  swing: ['R...3...5...a...', 'R...5..rO...b...', 'O...7...5..3a...', 'R...3...5.7.a...'], chug: ['R,R,R,O,R,R,7,5,', 'R,rrR,O,R,rr7,a,', 'R,R,O,R,R,O,b,a,', 'RrR,R,7,RrR,5,O,'],
  growl: ['R..R,.r.,xO,7,a,', 'R...,xR,3,R,.x5,', 'R..R,.O.,.7,5,b,', 'R,R,.xR,...5,7a.'], march: ['R,..5,..R,..5,a,', 'R,..5,..O,x.7,5,', 'R,..d,..R,.x3,a,', 'R,r.5,r.R,5,7,a,'],
  strut: ['R..R,.O,x.7O,.5,', 'R,.xR,.r5,x7,O,a', 'R,xO,.R,..7,5x3,', 'R..R,.O,7,xO7,5a'], tumble: ['R,.R,.5,.O,.R,7,', 'R,.O,.7,.5,.R,a,', 'R,.R,.3,.5,.O,x,', 'O,.7,.5,.3,.R,b,'],
  robot: ['R,RrR,O,.xR,7,O,', 'R,RrR,O,.x7,5,a,', 'R,O,R,rR,O,rR7,O', 'R,RO,R7,O5,7,Oa,'], twang: ['R,rR,r5,rO,r5,r7', 'R,rR,r5,rO,r7,ra', 'R,rR,r3,r5,rO,r7', 'R,5,O,5,R,5,7,a,'],
  twostep: ['R..,.xO,..7,.x5,', 'R,...xR,.O..,7,x', 'R..,.x5,..O,x.7,', 'R,.O,.xR,.7,5.a,'], skip: ['R,3,5,7,O,7,5,3,', 'R,5,O,5,R,3,5,a,', 'O,7,5,3,R,3,5,7,', 'R,3,5,O,7,5,3,a,'], tumbao: ['...5..O.,...R...', '...5..R.,...O...', '...3..5.,...O...', '...5..O...7.a...'],
  afro: ['R,.R,x5,.O,.7,x.', 'R,.R,x5,..O7,5,.', 'R,x5,.O,.7,5,.R,', 'R,.R,x5,.7,O,xa,'], motor: ['R,R,R,R,R,R,O,R,', 'R,R,R,R,5,R,O,7,', 'R,R,O,R,R,R,5,R,', 'R,R,R,O,R,R,7,a,'], hop: ['R..r,..RO,.x7,..', 'R..,.rR,..7,5,xa', 'R..r,..RO,..,5,7', 'R..,.O7,5,.xR,b,'],
  swell: ['R.....3...5.....', 'R.......O...7.5.', 'R.....5...O...a.', 'R...d...R...3.a.'], heave: ['R,..R,..5,..5,a,', 'R,.r5,..O,..7,5,', 'R,..3,..5,.xO,a,', 'O,..7,..5,..R,b,'],
  gallop: ['R,rrR,rrO,rr7,55', 'R,rrR,rr5,rrO,7a', 'R,RRR,rrO,OO7,75', 'R,rrO,rrR,rr3,5a'], stalk: ['R...a,R.....7,5,', 'R..,b,R...,.5,7,', 'R...a,R.O..,7.b,', 'R...,.3.b,R.5,a,'],
};
// When the chords fall. L let it ring, x short, o brushed on the way past, u a short one on the way up.
const COMP = {
  sit: ['L.........x.....', 'L.......u.L.....', 'L...........o.x.', 'L......u..x...o.'], push: ['...x..L....x....', 'x.....L.......u.', '...x..L....o.u..', 'o..x..L...x..u.o'],
  off: ['..x...x...x...x.', '..x..ou...x..ox.', '..x...x..ox...xu', 'o.x...x.o.x..ux.'], skank: ['....x.......x...', '....xu......x...', '....x..o....x.u.', '....x.......xu.o'],
  chop: ['o.x.ox.oo.xo.x.o', 'x.oxo.uoo.xo.xuo', 'o.x.ou.xo.xoou.x', 'x.o.xo.xo.ox.oxu'], bossa: ['x..u...x..x..u..', 'x..x...u..x.o.x.', '..x..x..x..u..x.', 'x..x..x...u..x.o'],
  charleston: ['x.....u.........', 'x.....x....u....', '...x......x..u..', 'x..o..L.......u.'], stab: ['x..x..x.........', 'x..x..x...x..x..', 'x..x....x..x..xx', 'x.....x..x..x...'],
  wah: ['o.xuo.xo.uxoo.xu', 'ooxo.uxoo.xuo.uo', 'xo.uo.xoxo.uo.xo', 'o.xoou.x.oxuoxxu'], held: ['L...............', 'L.......L.......', 'L...............', 'L...........u...'],
  tumble: ['x..x..x..x..x...', 'x..x..x..x..x.u.', 'L.....x..x..x...', 'x..x..x..x..xoxo'], tremolo: ['x.oxx.oxx.oxx.ox', 'xooxxooxxooxxooo', 'x.x.xoxxx.x.xoxx', 'xoxxxoxxxoxxxxxx'],
  montuno: ['x.xx.xx.x.xx.xx.', 'xx.x.xx.xx.x.xx.', 'x.xx.xx.xx.x.x.x', 'x.xx.xx.x.x.x.xx'], tick: ['oxo.oxooox.ooxo.', 'ox.xoox.oxo.ox.x', 'oxo.ox.xoxo.oxo.', 'oxoxox.xooxxo.xx'], bubble: ['.oxo.oxo.oxo.oxo', '.oxo.ox..oxo.oxu', '.ox..oxo.oxo.ox.', '.oxo.oxo.ox.xoxo'],
  lap: ['L.....x...u.....', 'x..x..L.....u...', 'L.....x..x..o.u.', '..x...L.....x..u'],
  counter: ['x..x....x.x...u.', '..x...x...x..x..', 'x..x....x.....x.', '..x..x....x.x.xx'],
  pump: ['..x...x...x...xx', '..x...x.o.x...x.', '..xo..xo..x...xu', '..x...x..ux.x.xx'], hit: ['x.....x.....x...', 'x.....x.....x.xx', 'x..x..x.........', 'x.....x...x...x.'],
};
// In a fight the low strings keep running. h a high one, l the root, m the fifth.
const RUNS = { fight: ['l.l.m.l.h.l.m.l.', 'l.l.l.m.l.l.h.m.', 'l..l..m.l..l..h.'], boss: ['l.llm.llh.llm.hm', 'lll.mll.hll.mlhm', 'l.lhl.lml.lhl.mm', 'l..ll..mm..hh.m.'] };

/** The bars of a piece from beginning to end. */
export function compose(id, T) {
  const D = dice(id), kind = T.kind, act = kind !== 'walk', boss = kind === 'boss', N = T.scale.length;
  const pitch = (deg, octave = 0) => T.root + 12 * (octave + Math.floor(deg / N)) + T.scale[((deg % N) + N) % N];
  const odd = T.scale[1] === 1 || N < 7, bright = !odd && T.scale[2] === 4, away = D.pick(AWAY[odd ? 'odd' : bright ? 'bright' : 'dark']).map((c) => (N < 7 ? Math.min(5, c) : c));
  const inChord = (deg, c, seventh) => { const x = (((deg - c) % N) + N) % N; return x === 0 || x === 2 || x === 4 || (seventh && x === 6); };
  const settle = (deg, c) => (inChord(deg, c) ? deg : inChord(deg - 1, c) ? deg - 1 : inChord(deg + 1, c) ? deg + 1 : deg);

  // ---- the plan
  const bars = [], starts = [];
  FORMS[kind].forEach((S, si) => { starts.push(bars.length); for (let k = 0; k < S.bars; k++) bars.push({ S, si, k, left: S.bars - 1 - k, e: S.e[0] + (S.e[1] - S.e[0]) * (k / Math.max(1, S.bars - 1)), hits: [], bass: [], chords: [], strings: [], lead: [], second: [], run: [] }); });
  bars.forEach((b, n) => {
    const { S, k } = b, t = S.tune;
    b.chord = t === 'away' ? away[k % 8] : t === 'riff' || t === 'build' ? (k === 3 ? (odd ? 1 : 4) : k === 2 && !odd ? 5 : 0) : T.chords[k % T.chords.length];
    b.turn = b.left === 0 && t !== 'riff' && b.chord !== (odd ? 1 : 4) && !T.chop ? (odd ? 1 : 4) : null; // the last half bar leans on what comes next
    b.n = n;
  });
  const chordAt = (n, at = 0) => { const b = bars[((n % bars.length) + bars.length) % bars.length]; return at >= 8 && b.turn !== null ? b.turn : b.chord; };

  // ---- the tune
  const hook = T.hook, half = hook.filter((n) => n[0] < 16), top = Math.max(...hook.map((n) => n[1])), low = Math.min(...hook.map((n) => n[1])), cell = half.length > 1 ? half : hook.slice(0, 3);
  const decorate = (p, much) => { // the same tune by somebody who knows it
    const out = [];
    p.forEach(([s, d], i) => {
      const gap = (p[i + 1]?.[0] ?? 32) - s, next = p[i + 1]?.[1];
      if (s % 8 === 0 && s > 0 && D.chance(0.2 * much) && out.length && s - out.at(-1)[0] > 2) out.push([s - 1, d]); // early
      else out.push([s, d]);
      if (next !== undefined && gap >= 3 && gap <= 6 && Math.abs(next - d) === 2 && D.chance(0.55 * much)) out.push([s + gap - (gap > 3 ? 2 : 1), (d + next) / 2]);
      else if (next !== undefined && gap >= 4 && next === d && D.chance(0.5 * much)) out.push([s + gap - 2, d + D.pick([1, -1])]);
      else if (gap >= 6 && D.chance(0.35 * much)) out.push([s + 3, d + 1], [s + 4, d]);
    });
    return out;
  };
  const ending = (p, deg, at = 24) => { const out = p.filter((n) => n[0] < at - 1), from = out.at(-1)?.[1] ?? deg; if (Math.abs(from - deg) > 2) out.push([at - 2, from + Math.sign(deg - from) * Math.floor(Math.abs(from - deg) / 2)]); return [...out, [at, deg]]; };
  const near = (deg, want) => { let best = want; for (let q = want - N * 2; q <= want + N * 3; q += N) if (Math.abs(q - deg) < Math.abs(best - deg)) best = q; return best; };
  const shift = (p, by, from = 0) => p.map(([s, d]) => [s + from, d + by]);
  const mid = Math.round((top + low) / 2);
  // Four phrases of two bars for a section of eight. Each is [step, degree], and lives in 32 steps.
  function phrases(tune, at) {
    const c = (bar, step = 0) => chordAt(at + bar, step), home = near(mid - 1, 0), open = settle(near(mid, c(3) + 4), c(3));
    const climb = D.pick([1, 1, 2, -1]), seq = [...cell.map(([s, d]) => [s, settle(d + climb, c(4))]), ...cell.map(([s, d]) => [s + 16, settle(d + climb * 2, c(5))])].filter((n, i, a) => !i || n[0] !== a[i - 1][0]);
    if (tune === 'tell') return [hook, ending(hook, open, 26), seq, ending(hook, home)];
    if (tune === 'again') return [decorate(hook, 0.8), ending(decorate(hook, 1), open, 24), decorate(seq, 0.7), ending(decorate(hook, 0.8), home, 24)];
    if (tune === 'home') return [decorate(hook, 0.6), ending(hook, near(top, open), 24), decorate(seq.map(([s, d]) => [s, d + (climb > 0 ? 1 : 2)]), 0.8), ending(decorate(hook, 1), top - home > 3 ? near(top, 0) : home, 22)];
    if (tune === 'away') { // the tune's own rhythm, stretched, over other chords
      const long = [0, 6, 12, 16, 22, 28], line = (bar, from) => { let d = settle(from, c(bar)); return long.filter((_, i) => i < 5).map((s, i) => { if (i) d += D.pick([-1, 1, -2, 1, 2, -1]); d = clamp(d, low, top + 2); return [s, s % 16 === 0 ? (d = settle(d, c(bar + (s >> 4)))) : d]; }); };
      const a = line(0, mid + 1), b = line(4, mid + 2);
      return [a, [...shift(cell, 1).map(([s, d]) => [s, settle(d, c(2))]), [16, settle(mid, c(3))], [22, settle(mid + 1, c(3))]], b, [[0, settle(top, c(6))], [3, top - 1], [6, top - 2], [8, settle(top - 1, c(6))], [16, settle(top, c(7))], [20, settle(top - 2, c(7))], [22, settle(top - 1, c(7))]]];
    }
    if (tune === 'solo') { // a question, the same question somewhere else, and then it lets go
      const talk = D.pick([[0, 3, 4, 6, 10, 12, 14], [2, 3, 4, 6, 8, 11, 14], [0, 2, 3, 6, 8, 10, 11], [3, 4, 6, 7, 10, 14, 16]]), run = [0, 2, 3, 4, 6, 7, 8, 10, 12, 14, 15, 16];
      const say = (bar, rhythm, from, lean) => { let d = settle(from, c(bar)), way = lean; return rhythm.map((s, i) => { if (i) { if (D.chance(0.3) || d > top + 3 || d < low) way = d > top + 3 ? -1 : d < low ? 1 : -way; d += way * (D.chance(0.24) ? 2 : 1); } if (s % 4 === 0) d = settle(d, c(bar + (s >> 4), s % 16)); return [s, d]; }); };
      const q = say(0, talk, mid + 1, 1);
      return [q, [...shift(q, D.pick([1, 2])).map(([s, d]) => [s, s % 8 ? d : settle(d, c(2))]), [20, settle(mid, c(3))], [22, mid + 1], [24, settle(mid + 2, c(3))]], say(4, [...talk, ...talk.map((s) => s + 16)].filter((s, i, a) => s < 30 && a.indexOf(s) === i), mid + 2, 1), [...say(6, run, top + 1, -1), [20, settle(mid + 1, c(7))], [22, mid + 2], [24, settle(top, c(7))]]];
    }
    if (tune === 'riff') { const r = [[0, 0], [3, 0], [6, D.pick([2, 1])], [8, 0], [11, D.pick([-1, 4])], [14, 0]], b = near(low, 0); return [[...shift(r, b), ...shift(r, b, 16)], [...shift(r, b), [16, b + 4], [19, b + 3], [22, b + 2], [24, b + 1], [28, b + 4]]]; }
    if (tune === 'build') return [cell.map(([s, d]) => [s * 2, d]).filter((n) => n[0] < 30), [[0, settle(mid, c(2))], [4, mid], [8, mid + 1], [12, mid + 1], [16, mid + 2], [18, mid + 2], [20, mid + 3], [22, mid + 3], [24, top], [25, top], [26, top + 1], [27, top + 1]]];
    return [[], [...cell.slice(-3).map(([s, d]) => [16 + (s % 8), d])]]; // rest: nearly nothing
  }
  const blown = !['piano', 'box', 'glass', 'pluck', 'ice', 'sunk', 'pizz', 'marimba', 'vibes', 'banjo', 'kalimba', 'bells', 'buzz', 'bowl', 'rhodes'].includes(T.lead);
  function tell(part, lines, first, how) {
    lines.forEach((line, p) => {
      const notes = line.filter((n) => n[0] >= 0 && n[0] < 32).sort((a, b) => a[0] - b[0]).filter((n, i, a) => !i || n[0] !== a[i - 1][0]);
      if (!notes.length) return;
      const hi = Math.max(...notes.map((n) => n[1])), lo = Math.min(...notes.map((n) => n[1])), nextFirst = lines[p + 1]?.[0]?.[0];
      let before = null;
      notes.forEach(([s, d], i) => {
        const b = bars[first + p * 2 + (s >> 4)]; if (!b) return;
        const after = notes[i + 1]?.[0] ?? 32 + (nextFirst ?? 4), gap = after - s, last = i === notes.length - 1, u = i / Math.max(1, notes.length - 1);
        // Loud towards the top of the line, softer as it comes down. What falls between the beats and then waits is leant on.
        const shape = 0.6 + 0.2 * Math.sin(Math.PI * clamp(u * 1.15, 0, 1)) + 0.14 * (hi > lo ? (d - lo) / (hi - lo) : 0.5), lean = s % 4 && gap >= 3 ? 0.1 : s % 8 === 0 ? 0.05 : s % 2 ? -0.1 : 0;
        const crisp = act && !last && gap >= 2 && gap <= 4 && (s % 4 === 0 ? D.chance(0.4) : D.chance(0.25)), slur = before && s - before.s <= 4 && Math.abs(d - before.d) <= 3 && d !== before.d && !before.crisp && (s % 4 !== 0 || D.chance(0.45));
        const len = last ? Math.min(gap - 1, blown ? 7 : 10) : crisp ? 1.1 : blown && gap > 8 ? gap - 2 : gap;
        const e = { at: s % 16, len: Math.max(0.8, len), m: pitch(d, T.octave + how.octave), v: clamp((shape + lean) * how.v * (0.72 + 0.32 * b.e), 0.12, 1), slur: !!slur, crisp, ms: (act ? -2 : 9) + (blown ? 0 : 3) + (s % 4 ? D.between(-4, 5) : D.between(-2, 7)) + (last ? 6 : 0) };
        if (!slur && gap >= 3 && s % 4 === 0 && D.chance(how.grace ?? (act ? 0.22 : 0.3))) e.grace = pitch(d + D.pick([1, -1, -1]), T.octave + how.octave);
        else if (before && !slur && blown && Math.abs(d - before.d) === 1 && gap >= 4 && D.chance(0.4)) e.slide = pitch(before.d, T.octave + how.octave);
        if (len >= 7) e.long = true;
        b[part].push(e); before = { s, d, crisp };
      });
    });
  }
  FORMS[kind].forEach((S, si) => {
    const at = starts[si], lines = phrases(S.tune, at);
    tell('lead', lines, at, { octave: 0, v: S.tune === 'rest' ? 0.72 : S.tune === 'build' ? 0.9 : 1 });
    if (S.second === 'beside') tell('second', lines.map((l) => l.map(([s, d]) => { const c = chordAt(at + (s >> 4), s % 16); return [s, s % 4 ? d - 2 : settle(d - 2, c)]; })), at, { octave: 0, v: 0.66, grace: 0.08 });
    // Somebody else has a word wherever the tune takes a breath, and holds a line of their own under the rest.
    else if (S.second === 'answer') lines.forEach((l, p) => {
      const end = (l.at(-1)?.[0] ?? 0) + 4, mine = []; let d = settle(low + D.pick([0, 1]), chordAt(at + p * 2));
      if (p % 2 === 0) mine.push([0, d], [16, settle(d + D.pick([-1, 1]), chordAt(at + p * 2 + 1))]);
      else if (end <= 28) { let s = Math.max(16, Math.ceil(end / 2) * 2); d = settle(mid, chordAt(at + p * 2 + 1, s % 16)); const way = D.pick([1, -1]); for (; s < 31; s += D.pick([2, 2, 1, 3])) { mine.push([s, d]); d += way; } }
      if (mine.length) tell('second', [...Array(p).fill([]), mine], at, { octave: 0, v: p % 2 ? 0.7 : 0.5, grace: 0.1 });
    });
  });

  // ---- everybody else
  let hands = null, strings = null, wander = { hat: 0, snare: 0 };
  const laid = ['lofi', 'trip', 'dub', 'stroll', 'brush', 'shuffle', 'break', 'heavy', 'funk', 'strut', 'boogaloo', 'boom', 'gogo', 'garage', 'pipes', 'afro', 'lapping', 'shanty', 'secondline', 'undertow', 'broken', 'whisper'].includes(T.drums), busy = D.pick([0, 1, 2, 3]), seat = Math.floor(D.between(0, 9)), broken = kind === 'walk' && ['held', 'push', 'sit', 'charleston'].includes(T.comp) && ['rhodes', 'kalimba', 'pluck', 'banjo', 'pizz', 'vibes', 'piano', 'sunk', 'marimba'].includes(T.chordy);
  const lead = (into, want) => { // the nearest way for three hands to get to the next chord
    if (!into) return null; let best = null, cost = Infinity;
    for (const a of want[0]) for (const b of want[1]) for (const c of want[2]) { const v = [a, b, c].sort((x, y) => x - y); if (v[1] - v[0] < 2 || v[2] - v[1] < 2 || v[2] - v[0] > 16) continue; const q = v.reduce((s, m, i) => s + Math.abs(m - into[i]) + Math.abs(m - (into.home?.[i] ?? m)) * 0.35, 0); if (q < cost) { cost = q; best = v; } }
    return best;
  };
  const spots = (deg, a, b) => { const m = pitch(deg), out = []; for (let q = fold(m, a, a + 11); q <= b; q += 12) out.push(q); return out; };
  bars.forEach((b, n) => {
    const { S, k, left, e } = b, tune = S.tune, quiet = tune === 'rest', build = tune === 'build', tick = b.n;

    // Drums
    if (T.chop) { const B = breakBar(T.chop, n); b.hits = B.hits; b.bare = B.bare; }
    else {
      const last = left === 0, small = k % 4 === 3, which = tick * 5 + seat + (k % 2 ? 1 : 0);
      let hits = grooveBar(T.drums, last ? 'fill' : small ? 'turn' : 'play', last || small ? tick + seat : k % 2 ? (which | 1) : which & ~1);
      if (quiet) hits = hits.filter((q) => (last ? q.at >= 8 : false) || 'hrpdmjnw'.includes(q.d) && (k > 0 || q.at < 1)).map((q) => ({ ...q, v: q.v * 0.7 }));
      if (build) { // first only the feet, then faster and faster
        hits = hits.filter((q) => 'kjhp'.includes(q.d) && !(k === 3 && q.at >= 14)); const every = [4, 4, 2, 1][k];
        for (let s = 0; s < (k === 3 ? 14 : 16); s += every) hits.push({ at: s, d: k > 1 && s % 4 === 0 ? 'T' : 's', v: 0.32 + 0.6 * ((k * 16 + s) / 64), up: 0.9 + 0.35 * ((k * 16 + s) / 64) }); hits.sort((x, y) => x.at - y.at);
      }
      // The right hand moves to the big cymbal when the tune comes home, and a tambourine comes along.
      if ((tune === 'home' || tune === 'solo') && act) hits = hits.map((q) => (q.d === 'h' ? { ...q, d: q.at % 8 === 4 && tune === 'home' ? 'b' : 'd' } : q)); else if (tune === 'home') hits = [...hits, ...[4, 12].map((at) => ({ at, d: 'y', v: 0.34, up: 1 }))];
      if (boss && !quiet && !build && (tune === 'riff' || tune === 'home')) hits = [...hits, ...(k % 2 ? [0, 3, 6, 10, 12, 14] : [0, 3, 6, 8, 11]).map((at) => ({ at, d: 'j', v: at ? 0.6 : 1, up: 1 }))];
      if (k === 0 && !quiet && (act || n > 0)) hits = [{ at: 0, d: 'c', v: act ? 0.92 : 0.4, up: 1 }, ...hits]; else if (boss && k === 4) hits = [{ at: 0, d: 'c', v: 0.7, up: 1 }, ...hits];
      // Two hands and two feet, each with a clock of its own, that slowly wander and come back.
      wander = { hat: clamp(wander.hat + D.between(-1.6, 1.6), -4, 4), snare: clamp(wander.snare + D.between(-1.6, 1.6), -4, 4) };
      b.hits = hits.map((q) => ({ ...q, v: q.v * (0.5 + 0.5 * e) * (q.v > 0.8 && 'ks'.includes(q.d) ? D.between(0.95, 1.04) : D.between(0.82, 1.1)), ms: ('hodbp'.includes(q.d) ? wander.hat - (act ? 3 : 0) : 'srvw'.includes(q.d) ? wander.snare + (laid ? 11 : 1) : 'nmuy'.includes(q.d) ? 4 : 0) + D.between(-2, 2) }));
    }
    if (b.bare) return;

    // Bass. It leans where the kick is.
    if (!(quiet && k < 2) && !(build && k < 1)) {
      const book = BASS[T.bass], row = left === 0 ? book[3] : book[[0, 1, 0, 2][k % 4]], next = chordAt(n + 1), kicks = new Set(b.hits.filter((q) => q.d === 'k' || q.d === 'j').map((q) => Math.round(q.at)));
      let prev = null;
      for (let i = 0; i < 16; i++) {
        const c = row[i]; if (c === '.' || c === ',') continue;
        let len = 1; while (i + len < 16 && row[i + len] === '.') len++;
        const chord = chordAt(n, i), root = fold(pitch(chord, -2), 28, 39), want = fold(pitch(next, -2), 28, 39), of = { 3: 2, 5: 4, 7: 6 }[c], m = c === 'a' ? want - 1 : c === 'b' ? want + 1 : 'Rrx'.includes(c) ? root : c === 'O' ? root + 12 : c === 'd' ? fold(pitch(chord + 4, -2), root - 11, root) : fold(pitch(chord + of, -2), root, root + 11);
        const dead = c === 'x', ghost = c === 'r', stop = row[i + len] === ',' || dead;
        b.bass.push({ at: i, len: dead ? 0.5 : len * (stop ? 0.82 : 1), m: m < 28 ? m + 12 : m, v: (dead ? 0.3 : ghost ? 0.4 : 0.76) * (kicks.has(i) ? 1.1 : 1) * (0.62 + 0.4 * e) * D.between(0.92, 1.06), dead, slide: prev !== null && !dead && len > 2 && Math.abs(m - prev) <= 3 && m !== prev && D.chance(0.5) ? prev : null, ms: (laid ? 7 : 2) + D.between(-3, 3) });
        prev = m;
      }
    }

    // Chords
    const ways = (c, a, z) => [spots(c + 2, a, z), spots(c + 6, a, z).concat(N > 6 && D.chance(0.3) ? spots(c + 8, a, z) : []), spots(c + (T.comp === 'held' ? 0 : 4), a, z)], voiced = (c) => { const v = lead(hands ?? Object.assign([55, 59, 64], { home: [55, 59, 64] }), ways(c, 50, 72)) ?? [2, 4, 6].map((u) => fold(pitch(c + u), 53, 67)).sort((x, y) => x - y); hands = Object.assign([...v], { home: [55, 59, 64] }); return v; };
    const one = voiced(b.chord), two = b.turn === null ? one : voiced(b.turn);
    if (!(build && k > 1) && !(quiet && k === 3)) {
      if (broken && !quiet && (S.tune === 'tell' ? k % 4 !== 3 : S.tune === 'away')) { // fingers instead of a hand
        const order = [[0, 1, 2, 3, 2, 1], [0, 2, 1, 3, 1, 2], [0, 1, 3, 2, 1, 2]][busy % 3], every = T.bpm < 80 || busy === 3 ? 2 : 3;
        for (let i = 0, j = 0; i < 16; i += every, j++) { const v = i < 8 ? one : two, m = [...v, v[0] + 12][order[j % order.length]]; b.chords.push({ at: i, len: every * 3, notes: [m], v: (i % 8 === 0 ? 0.62 : 0.44 + 0.08 * Math.sin(j)) * (0.7 + 0.4 * e), ms: D.between(-4, 8), ring: true }); }
      } else {
        const row = tune === 'riff' ? 'x..x..x.x..x..x.' : quiet ? 'L...............' : COMP[T.comp][left === 0 ? 3 : [0, 1, 0, 2][(k + busy) % 4]];
        for (let i = 0; i < 16; i++) {
          const c = row[i]; if (c === '.') continue; let len = 1; while (i + len < 16 && row[i + len] === '.') len++;
          const ring = c === 'L', v = i < 8 ? one : two;
          b.chords.push({ at: i, len: ring ? len : c === 'o' ? 0.5 : Math.min(len, 1.4), notes: c === 'o' ? v.slice(1) : v, v: (ring ? 0.54 : c === 'o' ? 0.2 : c === 'u' ? 0.44 : 0.58) * (i % 8 === 4 ? 1.08 : 1) * (0.68 + 0.4 * e) * D.between(0.9, 1.08), up: c === 'u' || (c === 'o' && i % 2 === 1), ring, brushed: c === 'o', ms: (laid ? 6 : 0) + D.between(-4, 5) });
        }
      }
    }

    // Strings. A note that both chords share is held, and nobody starts it again.
    const held = (at, c, len) => {
      const v = lead(strings ?? Object.assign([45, 57, 66], { home: [45, 58, 66] }), [spots(c, 38, 52), spots(c + 4, 50, 66).concat(spots(c + 2, 50, 66)), spots(c + 2, 60, 77).concat(spots(c + 4, 60, 77), N > 6 ? spots(c + 6, 60, 77) : [])]) ?? [fold(pitch(c), 38, 49), fold(pitch(c + 4), 53, 64), fold(pitch(c + 2), 62, 73)];
      strings = Object.assign([...v], { home: [45, 58, 66] }); b.strings.push({ at, len, notes: v, v: (0.42 + 0.42 * e) * (quiet ? 1.05 : build ? 0.7 + 0.12 * k : 1), high: act || tune === 'again' || tune === 'home' || tune === 'away' });
    };
    const twin = n && bars[n - 1].S === S && bars[n - 1].chord === b.chord && bars[n - 1].turn === null && k % 2 === 1;
    if (twin && bars[n - 1].strings.length) bars[n - 1].strings.at(-1).len += b.turn === null ? 16 : 8; else held(0, b.chord, b.turn === null ? 16 : 8);
    if (b.turn !== null) held(8, b.turn, 8);

    // What makes a fight run.
    if (act && !quiet && tune !== 'solo' && !(tune === 'tell' && k < 4 && !boss)) {
      const row = RUNS[kind][(busy + (k >> 1)) % RUNS[kind].length], c = (i) => fold(pitch(chordAt(n, i)), 43, 54);
      for (let i = 0; i < 16; i++) if (row[i] !== '.' && !(build && k < 2 && i % 4)) { const root = c(i), m = row[i] === 'l' ? root : row[i] === 'm' ? fold(pitch(chordAt(n, i) + 4), root, root + 11) : root + 12; b.run.push({ at: i, len: 0.9, m, v: (i % 8 === 0 ? 0.78 : i % 4 === 0 ? 0.62 : 0.44) * (0.55 + 0.5 * e) * D.between(0.9, 1.08), ms: D.between(-3, 4) }); }
    }
  });
  bars.starts = starts; bars.home = starts.at(-1);
  bars.entries = kind === 'walk' ? starts.filter((_, i) => i !== 3) : boss ? [0] : starts.slice(0, 4);
  return bars;
}

/** What is played between two pieces of one place, so that nobody notices there were two. Up: a pickup that runs into the first beat.
    Down: one last blow, left to ring while everybody slows to a walk. */
export function bridge(from, to, chord = 0) {
  const pitch = (T, deg, octave) => { const N = T.scale.length; return T.root + 12 * (octave + Math.floor(deg / N)) + T.scale[((deg % N) + N) % N]; };
  const up = to.kind !== 'walk', root = fold(pitch(to, 0, -2), 28, 39), b = { S: { tune: 'bridge' }, k: 0, left: 1, e: up ? 0.95 : 0.6, chord, turn: null, hits: [], bass: [], chords: [], strings: [], lead: [], second: [], run: [] };
  const triad = [2, 4, 6].map((u) => fold(pitch(to, u, 0), 53, 67)).sort((x, y) => x - y);
  if (up) {
    const kind = to.kind, n = kind === 'boss' ? 8 : 6, climb = n === 8 ? [-7, -5, -5, -4, -3, -2, -2, -1] : [-5, -5, -3, -2, -2, -1];
    b.steps = n; b.swell = true;
    b.hits = pickup(kind).map((q) => ({ ...q, ms: 0 }));
    climb.forEach((c, i) => { const m = root + c, v = 0.5 + 0.45 * i / n; b.bass.push({ at: i, len: 0.85, m: m < 28 ? m + 12 : m, v, ms: 0 }); b.run.push({ at: i, len: 0.8, m: fold(root + c, 43, 54) + (i % 2 ? 12 : 0), v: v * 0.9, ms: 0 }); });
    b.strings.push({ at: 0, len: n, notes: [fold(pitch(to, 4, -1), 38, 50), fold(pitch(to, 1, 0), 53, 64), fold(pitch(to, 4, 0), 62, 74)], v: 0.8, high: true, rise: true });
  } else {
    b.steps = 8; b.slow = true;
    b.hits = [{ at: 0, d: 'c', v: 0.8, up: 1 }, { at: 0, d: 'k', v: 0.95, up: 1 }, { at: 0, d: 's', v: 0.6, up: 1 }, { at: 5, d: 'T', v: 0.3, up: 1 }, { at: 6, d: 'h', v: 0.3, up: 1 }, { at: 7, d: 'r', v: 0.25, up: 1 }];
    b.bass.push({ at: 0, len: 6, m: root, v: 0.8, ms: 0 }, { at: 6, len: 2, m: root + 7 > 45 ? root - 5 : root + 7, v: 0.45, ms: 8 });
    b.chords.push({ at: 0, len: 8, notes: triad, v: 0.6, ring: true, ms: 0 }); b.strings.push({ at: 0, len: 8, notes: [fold(pitch(to, 0, -1), 38, 49), fold(pitch(to, 4, 0), 53, 64), fold(pitch(to, 2, 0), 62, 73)], v: 0.6, high: true });
  }
  return b;
}

const books = new Map();
/** The same, kept for as long as it is likely to be needed. */
export function bookOf(id, T) {
  if (!books.has(id)) { if (books.size > 12) books.delete(books.keys().next().value); books.set(id, compose(id, T)); }
  return books.get(id);
}
export const barsIn = (T) => FORMS[T.kind].reduce((n, S) => n + S.bars, 0);
export { isCut };
export const BASS_NAMES = Object.keys(BASS), COMP_NAMES = Object.keys(COMP);
for (const [n, rows] of [...Object.entries(BASS), ...Object.entries(COMP), ...Object.entries(RUNS)]) for (const r of rows) if (r.length !== 16) throw new Error(`${n}: ${r} is ${r.length} long`);
