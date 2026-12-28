// The New soundtrack: the tunes in scores.js played by recordings of real instruments (public/music, made by tools/music).
// audio.js keeps the time and decides when a step falls; this file decides who plays it, and how.
import SAMPLES from './samples.js';
import { breakBar } from './breaks.js';
import { BASS, COMP, DRUMS, LULLABY } from './scores.js';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fold = (m, low, high) => { while (m > high) m -= 12; while (m < low) m += 12; return m; };
const CLICK = 0.1; // every file opens with a click at this moment, so that a decoder's own delay can be measured
const VOICES = 96;

// low, high: where it plays comfortably. g: level. pan. hall: how far back it sits. a, r: attack and release in seconds.
export const PLAYERS = {
  piano: { low: 28, high: 98, g: 0.8, pan: -0.12, hall: 0.24, r: 0.3 },
  sunk: { of: 'piano', low: 33, high: 67, g: 1.15, pan: 0, hall: 0.6, r: 0.9, soft: true, cut: 900 },
  nylon: { low: 40, high: 83, g: 0.85, pan: 0.18, hall: 0.24, r: 0.25 },
  guitar: { low: 40, high: 84, g: 0.72, pan: 0.24, hall: 0.2, r: 0.22, cut: 4200 },
  chop: { low: 48, high: 80, g: 0.75, pan: 0.34, hall: 0.1, r: 0.05 },
  banjo: { low: 50, high: 74, g: 0.62, pan: 0.26, hall: 0.14, r: 0.12 },
  harp: { low: 36, high: 92, g: 0.85, pan: -0.25, hall: 0.4, r: 0.8 },
  zither: { low: 47, high: 85, g: 0.75, pan: 0.16, hall: 0.34, r: 0.5 },
  harpsi: { low: 40, high: 86, g: 0.5, pan: 0.28, hall: 0.24, r: 0.12 },
  organ: { low: 38, high: 86, g: 0.42, pan: -0.2, hall: 0.36, a: 0.012, r: 0.12 },
  accordion: { low: 48, high: 80, g: 0.5, pan: -0.16, hall: 0.22, a: 0.02, r: 0.1 },
  harmonica: { low: 55, high: 88, g: 0.62, pan: 0.05, hall: 0.3, a: 0.02, r: 0.14 },
  sax: { low: 46, high: 82, g: 0.68, pan: 0.08, hall: 0.26, a: 0.012, r: 0.12, short: 0.26 },
  clarinet: { low: 52, high: 86, g: 0.68, pan: 0.08, hall: 0.32, a: 0.025, r: 0.14 },
  flute: { low: 62, high: 93, g: 0.68, pan: -0.08, hall: 0.4, a: 0.03, r: 0.18 },
  oboe: { low: 60, high: 86, g: 0.55, pan: 0.1, hall: 0.36, a: 0.02, r: 0.14 },
  bassoon: { low: 43, high: 71, g: 0.72, pan: 0.12, hall: 0.3, a: 0.02, r: 0.14 },
  recorder: { low: 60, high: 90, g: 0.68, pan: -0.06, hall: 0.4, a: 0.025, r: 0.14 },
  ocarina: { low: 66, high: 87, g: 0.6, pan: 0, hall: 0.42, a: 0.03, r: 0.16 },
  mute: { low: 57, high: 83, g: 0.55, pan: 0.05, hall: 0.55, a: 0.02, r: 0.18 },
  brass: { low: 58, high: 84, g: 0.58, pan: 0.2, hall: 0.3, a: 0.01, r: 0.1, sec: 'hi', short: 0.4 },
  trombone: { of: 'brass', low: 38, high: 64, g: 0.62, pan: -0.24, hall: 0.3, a: 0.01, r: 0.12, sec: 'lo', short: 0.4 },
  violin: { low: 55, high: 95, g: 0.62, pan: -0.14, hall: 0.36, a: 0.03, r: 0.2, short: 0.2 },
  pizz: { low: 55, high: 90, g: 0.85, pan: -0.2, hall: 0.32, r: 0.2, sec: 'hi' },
  celli: { of: 'pizz', low: 36, high: 65, g: 0.85, pan: 0.2, hall: 0.3, r: 0.2, sec: 'lo' },
  glass: { low: 57, high: 90, g: 0.78, pan: 0.05, hall: 0.6, a: 0.05, r: 0.9 },
  chimes: { low: 60, high: 96, g: 0.76, pan: -0.1, hall: 0.55, r: 1.2 },
  bells: { low: 57, high: 79, g: 0.6, pan: 0.1, hall: 0.6, r: 1.6 },
  glock: { low: 77, high: 105, g: 0.66, pan: 0.12, hall: 0.4, r: 1 },
  vibes: { low: 53, high: 88, g: 0.72, pan: -0.18, hall: 0.34, r: 0.6 },
  marimba: { low: 41, high: 96, g: 0.85, pan: -0.2, hall: 0.24, r: 0.25 },
  kalimba: { low: 50, high: 92, g: 0.85, pan: 0.14, hall: 0.3, r: 0.5 },
  voice: { low: 41, high: 60, g: 0.52, pan: 0, hall: 0.6, a: 0.09, r: 0.5 },
  upright: { low: 28, high: 50, g: 1.15, pan: 0, hall: 0.06, r: 0.09 },
  ebass: { low: 28, high: 50, g: 0.95, pan: 0, hall: 0.03, r: 0.06, short: 0.16 },
  cellos: { of: 'strings', low: 36, high: 60, g: 0.8, pan: 0.28, hall: 0.5, a: 0.3, r: 0.8, sec: 'lo' },
  violas: { of: 'strings', low: 48, high: 72, g: 0.62, pan: 0.05, hall: 0.5, a: 0.3, r: 0.8, sec: 'mid' },
  violins: { of: 'strings', low: 55, high: 84, g: 0.55, pan: -0.28, hall: 0.5, a: 0.3, r: 0.8, sec: 'hi' },
  didge: { low: 32, high: 43, g: 0.5, pan: 0, hall: 0.3, a: 0.4, r: 1 },
};
// rag and stomp are the same kit, through one amplifier that is unhappy and one that is broken.
const KITS = { rag: { g: 0.36, hall: 0.05, drive: 2.6 }, stomp: { g: 0.2, hall: 0.03, drive: 12, cut: 4200 }, kit: { g: 0.62, hall: 0.09 }, brushes: { g: 0.5, hall: 0.12 }, hands: { g: 0.58, hall: 0.2 }, big: { g: 0.5, hall: 0.4 } };
const fileOf = (who) => PLAYERS[who]?.of ?? who;

// Who takes the part of each made-up instrument in scores.js.
const LEADS = { box: 'glock', piano: 'piano', glass: 'glass', pluck: 'nylon', ice: 'chimes', sunk: 'sunk', far: 'mute', clarinet: 'clarinet', violin: 'violin', pizz: 'pizz', reed: 'oboe',
  rhodes: 'guitar', organ: 'organ', brass: 'brass', marimba: 'marimba', vibes: 'vibes', melodica: 'harmonica', synth: 'sax', whistle: 'ocarina', banjo: 'banjo', fiddle: 'violin',
  accordion: 'accordion', kalimba: 'kalimba', bells: 'bells', flute: 'flute', buzz: 'zither', bowl: 'chimes', acid: 'sax', choir: 'voice' };
const CHORDS = { ...LEADS, rhodes: 'guitar', clav: 'chop', organ: 'organ', synth: 'organ', choir: 'voice', pizz: 'celli' };
// Some places have a player of their own. 'dream' for all three pieces, 'dream.kind' for one.
const CAST = {
  musicbox: { rhodes: 'vibes', clav: 'harpsi' }, globe: { rhodes: 'vibes' }, snowwood: { rhodes: 'harp' }, eyelid: { rhodes: 'harp', clav: 'harpsi' }, wardrobe: { rhodes: 'guitar' },
  attic: { reed: 'bassoon', clav: 'harpsi' }, mirrors: { clav: 'harpsi', choir: 'harpsi' }, mushroom: { rhodes: 'guitar' }, eyes: { rhodes: 'harp' }, 'eyes.boss': { acid: 'zither' },
  melt: { rhodes: 'guitar' }, small: { box: 'glock' }, 'river.boss': { reed: 'bassoon' }, 'station.boss': { far: 'brass' }, 'layby.boss': { far: 'brass' }, shop: { rhodes: 'nylon', box: 'vibes' },
  allotment: { banjo: 'banjo' }, 'allotment.boss': { reed: 'bassoon' }, 'scrapyard.walk': { far: 'mute' }, harbour: { whistle: 'harmonica' }, 'harbour.boss': { far: 'brass' },
  roots: { flute: 'recorder' }, 'roots.boss': { organ: 'organ' }, glowing: { rhodes: 'harp' }, papersky: { pluck: 'nylon', whistle: 'ocarina' }, masks: { accordion: 'accordion' }, 'masks.boss': { accordion: 'harpsi' },
  kaleido: { clav: 'harpsi' }, 'kaleido.boss': { organ: 'harpsi' }, beyond: { rhodes: 'harp' }, statics: { synth: 'sax' }, 'statics.fight': { synth: 'organ' },
  ember: { flute: 'recorder' }, yard: { whistle: 'recorder' }, 'matrix.boss': { flute: 'flute' }, street: { whistle: 'ocarina' },
};
// The second voice, when the tune comes back with company.
const SECOND = { glock: 'harp', piano: 'clarinet', glass: 'violas', nylon: 'flute', chimes: 'violas', sunk: 'cellos', mute: 'clarinet', clarinet: 'violin', violin: 'clarinet', pizz: 'bassoon', oboe: 'clarinet', bassoon: 'clarinet',
  guitar: 'vibes', organ: 'violas', brass: 'trombone', marimba: 'flute', vibes: 'clarinet', harmonica: 'violin', sax: 'mute', ocarina: 'accordion', recorder: 'clarinet', banjo: 'violin', accordion: 'clarinet', kalimba: 'flute', bells: 'violas', flute: 'clarinet', zither: 'violas', voice: 'violas' };
const PLUGGED = new Set(['lofi', 'dub', 'house', 'funk', 'disco', 'steppers', 'trip', 'drive', 'heavy', 'acid', 'jungle', 'break', 'stomp', 'gallop', 'amen']); // electric bass; the rest have an upright
const HANDS = new Set(['heart', 'circle']), BRUSHED = new Set(['brush']);
const DRONE = new Set(['roots', 'glowing', 'ember', 'matrix', 'melt', 'eyes']);

/** Who is needed for one piece. */
export function planFor(id, T) {
  const dream = id.split('.')[0], cast = { ...CAST[dream], ...CAST[id] };
  if (!T.drums) return { lead: id === 'won' || id === 'menu' ? 'glock' : 'piano', players: ['piano', 'glock', 'harp', 'cellos', 'violas', ...(id === 'won' ? ['violins', 'violin'] : [])], kits: [] };
  const lead = cast[T.lead] ?? LEADS[T.lead] ?? 'piano', chord = cast[T.chordy] ?? CHORDS[T.chordy] ?? 'piano';
  const bass = PLUGGED.has(T.drums) ? 'ebass' : 'upright', second = SECOND[lead] ?? 'violas', boss = T.kind === 'boss';
  const players = [lead, chord, bass, second, 'cellos', 'violas', 'violins'];
  if (chord === 'brass' || boss) players.push('trombone');
  if (boss) players.push('violin');
  if (DRONE.has(dream)) players.push('didge');
  return { dream, lead, chord, bass, second, boss, drone: DRONE.has(dream), players, kits: [...(HANDS.has(T.drums) ? [] : ['kit']), ...(BRUSHED.has(T.drums) ? ['brushes'] : []), 'hands', ...(T.kind === 'walk' ? [] : ['big'])] };
}

export function createBand({ ctx, out, load, degree }) {
  const buffers = {}, loading = {}, strips = {}, failed = new Set(), turn = {}, used = {};
  let voices = 0, plan = null, planId = null, shift = 0, last = {}, clock = 0;

  // ------------------------------------------------------------------- room
  // Everyone plays into one light compressor; the hall is a few early walls and a dark tail.
  const gain = (v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -20; glue.knee.value = 12; glue.ratio.value = 2.2; glue.attack.value = 0.012; glue.release.value = 0.16;
  const bus = gain(1), hall = ctx.createConvolver(), rate = ctx.sampleRate, len = (rate * 2.1) | 0, ir = ctx.createBuffer(2, len, rate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c), start = (rate * 0.016) | 0;
    let low = 0;
    for (let i = start; i < len; i++) { const t = (i - start) / rate; low += (Math.random() * 2 - 1 - low) * (0.62 * Math.exp(-t * 1.5) + 0.07); d[i] = low * Math.exp(-t * 3.3) * Math.min(1, t / 0.012); }
    for (const [ms, v] of [[11, 0.5], [19, 0.42], [27, 0.33], [41, 0.24]]) d[((ms + c * 3.7) * rate / 1000) | 0] += v * (c ? -1 : 1);
  }
  hall.buffer = ir;
  hall.connect(gain(0.8)).connect(bus);
  bus.connect(glue).connect(out);
  function strip(who) {
    if (strips[who]) return strips[who];
    const p = PLAYERS[who] ?? KITS[who], g = gain(p.g), pan = ctx.createStereoPanner(), cut = ctx.createBiquadFilter();
    cut.type = 'lowpass'; cut.frequency.value = p.cut ?? 16000; cut.Q.value = 0.3; pan.pan.value = p.pan ?? 0;
    if (p.drive) { const w = ctx.createWaveShaper(), top = Math.tanh(p.drive); w.curve = Float32Array.from({ length: 1025 }, (_, i) => Math.tanh((i / 512 - 1) * p.drive) / top); w.oversample = '2x'; g.connect(w).connect(cut); } else g.connect(cut);
    cut.connect(pan).connect(bus); pan.connect(gain(p.hall)).connect(hall);
    return (strips[who] = { in: g, cut });
  }

  // ---------------------------------------------------------------- loading
  function fetchOne(file) {
    if (buffers[file] || loading[file] || failed.has(file)) return;
    loading[file] = load(file).then((data) => ctx.decodeAudioData(data)).then((buffer) => {
      const d = buffer.getChannelData(0), end = Math.min(d.length, buffer.sampleRate * 0.28);
      let i = 0; while (i < end && Math.abs(d[i]) < 0.35) i++;
      buffers[file] = { buffer, lag: i < end ? i / buffer.sampleRate - CLICK : 0 };
    }).catch(() => { failed.add(file); }).finally(() => { delete loading[file]; });
  }
  const filesFor = (p) => [...new Set([...p.players.map(fileOf), ...p.kits])];
  /** Fetches the players for these pieces and lets the ones nobody has needed for longest go. */
  function prepare(pieces) {
    const want = new Set(pieces.flatMap(([id, T]) => filesFor(planFor(id, T))));
    clock++;
    for (const f of want) { used[f] = clock; fetchOne(f); }
    const idle = Object.keys(buffers).filter((f) => !want.has(f)).sort((a, b) => used[a] - used[b]);
    for (const f of idle.slice(0, Math.max(0, Object.keys(buffers).length - 24))) delete buffers[f];
  }
  /** 'ready', 'wait', or 'failed'. */
  function state(id, T) {
    const files = filesFor(planFor(id, T));
    return files.some((f) => failed.has(f)) ? 'failed' : files.every((f) => buffers[f]) ? 'ready' : 'wait';
  }

  // ------------------------------------------------------------------ notes
  /** The beginning of a sound, the other way round, so that it ends where it was struck. Each is made once. */
  const reversed = new Map();
  function backwards(file, zone, b, d) {
    const key = `${file}${zone[0]}|${d.toFixed(2)}`; if (reversed.has(key)) return reversed.get(key);
    const from = Math.max(0, Math.round((zone[0] + b.lag) * b.buffer.sampleRate)), n = Math.max(64, Math.min(Math.round(Math.min(d, zone[1]) * b.buffer.sampleRate), b.buffer.length - from)), out = ctx.createBuffer(b.buffer.numberOfChannels, n, b.buffer.sampleRate);
    for (let c = 0; c < out.numberOfChannels; c++) out.getChannelData(c).set(b.buffer.getChannelData(c).slice(from, from + n).reverse());
    if (reversed.size > 60) reversed.clear(); reversed.set(key, out); return out;
  }
  function start(file, zone, { t, g, rate: speed = 1, a = 0.002, d, r = 0.1, dest, back = false }) {
    const b = buffers[file];
    if (!b || voices >= VOICES || g < 0.0005) return null;
    const src = ctx.createBufferSource(), env = gain(0), long = zone[1] / speed, hold = Math.min(d ?? long, long), end = Math.min(long, hold + r * 4);
    const turned = back && d && backwards(file, zone, b, d * speed); src.buffer = turned || b.buffer; src.playbackRate.value = speed;
    t = Math.max(t, ctx.currentTime);
    env.gain.setValueAtTime(0, t); env.gain.linearRampToValueAtTime(g, t + a);
    if (hold < long) env.gain.setTargetAtTime(0, t + Math.max(a, hold), r);
    src.connect(env).connect(dest);
    if (turned) src.start(t); else src.start(t, Math.max(0, zone[0] + b.lag), end * speed);
    voices++;
    src.onended = () => { voices--; src.disconnect(); env.disconnect(); };
    return env;
  }
  /** vel 0..1. d: how long the key is held. */
  function note(who, m, t, vel, d, { spread = 0, dark } = {}) {
    const p = PLAYERS[who], file = fileOf(who), short = !!p.short && d < p.short, want = (p.sec ?? '') + (p.short ? (short ? 'short' : 'long') : '');
    m = fold(m, p.low, p.high);
    let zones = SAMPLES[file];
    if (who === 'didge') { const z = zones[(Math.random() * zones.length) | 0]; return start(file, z, { t, g: vel, rate: 2 ** ((m - z[2]) / 12), a: p.a, d, r: p.r, dest: strip(who).in }); }
    if (want) { const own = zones.filter((z) => z[4] === want); if (own.length) zones = own; }
    // The nearest recorded note, then the layer for how hard it is played, then another take than last time.
    let near = Infinity; for (const z of zones) near = Math.min(near, Math.abs(z[2] - m));
    let here = zones.filter((z) => Math.abs(z[2] - m) < near + 0.6);
    const layers = [...new Set(here.map((z) => z[3]))].sort((x, y) => x - y), layer = p.soft ? layers[0] : layers[Math.min(layers.length - 1, (vel * layers.length) | 0)];
    here = here.filter((z) => z[3] === layer);
    const key = `${who}${Math.round(here[0][2])}`, z = here[(turn[key] = (turn[key] ?? -1) + 1) % here.length];
    const s = strip(who); if (dark) s.cut.frequency.setTargetAtTime(dark, t, 0.3);
    return start(file, z, { t: t + spread, g: vel ** 1.25 * rand(0.94, 1.05), rate: 2 ** ((m - z[2]) / 12 + rand(-3, 3) / 1200), a: p.a ?? 0.002, d, r: p.r, dest: s.in });
  }
  function hit(kit, name, t, vel, speed = 1, d, through = kit, back = false) {
    const all = SAMPLES[kit].filter((z) => z[2] === name);
    if (!all.length) return null;
    const layers = Math.max(...all.map((z) => z[3])), layer = clamp(Math.ceil(vel * layers), 1, layers), here = all.filter((z) => z[3] === layer);
    const z = here[(turn[name + layer] = (turn[name + layer] ?? -1) + 1) % here.length];
    return start(kit, z, { t: t + rand(-0.002, 0.004), g: clamp(vel ** 1.2 / z[4], 0, 2.2) * rand(0.93, 1.05), rate: speed, d, r: d ? 0.018 : 0.1, dest: strip(through).in, back });
  }

  // ------------------------------------------------------------------ drums
  // The same kit, cut to ribbons: every piece is choked by the next one, spun at its own speed, and some of them run backwards.
  const RAGS = { k: ['kit', 'kick', 0.95, 2], s: ['kit', 'crack', 0.88, 1.5], h: ['kit', 'hatclosed', 0.5, 1.2], o: ['kit', 'ride', 0.5, 3], c: ['kit', 'crash', 0.74, 0], g: ['kit', 'kick', 1, 2.6], z: ['hands', 'darb3', 0.7, 2], q: ['kit', 'rim', 0.5, 1] };
  function ribbons(T, i, t, B, tick, walk) {
    const long = Math.max(tick, 0.075);
    for (const { at, d, v, up, rev } of B.hits) {
      if (Math.floor(at + 0.001) !== i) continue;
      const [kit, name, g, n] = RAGS[d], when = t + (at - i) * tick, e = walk ? 0.6 : 0.96, ghost = d === 's' && v < 0.5, through = d === 'g' ? 'stomp' : kit === 'kit' && d !== 'c' ? 'rag' : kit;
      hit(kit, ghost ? 'snare' : name, when, Math.min(1, v * g * e), up * (d === 's' ? 1.12 : 1), n ? long * n : undefined, through, rev);
      if (d === 'k') { hit('kit', 'kickclose', when, v * e, up, long * 2, 'rag', rev); if (T.kind === 'boss' && at === 0) hit('hands', 'hdruml', when, 0.7); }
      if (d === 'z') for (let j = 1; j < 4; j++) hit('hands', `darb${2 + j % 3}`, when + j * tick / 3, 0.6 - j * 0.1, 1.7 - j * 0.3, long);
      if (d === 'g' && B.bare) hit('hands', 'bass', when, 0.7);
    }
  }
  const FILL = [0, 0, 0, 0, 0, 0, 0, 0, ['snare', 0.5], 0, ['snare', 0.42], ['snare', 0.62], ['htom', 0.8], ['htom', 0.6], ['ltom', 0.85], ['ltom', 0.95]];
  const loud = (c) => (c === 'x' ? 1 : c === 'o' ? 0.4 : 0);
  let openHat = null;
  function drum(T, i, t, { walk, fill, ride, crash, hard }) {
    const D = DRUMS[T.drums], e = walk ? 0.62 : 0.86, now = (k) => loud(D[k]?.[i]) * e, brushed = BRUSHED.has(T.drums), hands = HANDS.has(T.drums), latin = T.drums === 'bossa' || T.drums === 'samba';
    let v;
    if (hands) {
      if ((v = now('k'))) { hit('hands', 'hdruml', t, v); hit('hands', 'bass', t, v * 0.55); }
      if ((v = now('t'))) hit('hands', i % 4 ? 'tumba' : 'conga', t, v * 0.8);
      if ((v = now('c'))) hit('hands', i % 2 ? 'shakeup' : 'shake', t, v * 0.42);
      if ((v = now('r'))) hit('hands', walk ? 'hdrumsmute' : 'clap', t, v * 0.6);
      if (!walk && i % 2 && Math.random() < 0.4) hit('hands', `darb${2 + ((Math.random() * 3) | 0)}`, t, rand(0.18, 0.4));
      if (fill && i >= 8) hit('hands', ['conga', 'quinto', 'tumba'][i % 3], t, 0.45 + i * 0.03);
      if (crash) hit('big', 'gong', t, 0.32);
      return;
    }
    if (crash) hit('kit', 'crash', t, walk ? 0.3 : 0.72);
    if ((v = now('k'))) { hit('kit', 'kick', t, v * (brushed ? 0.5 : 0.95)); if (!brushed) hit('kit', 'kickclose', t, v * 0.9); }
    const roll = fill && FILL[i];
    if (roll) hit('kit', roll[0], t, roll[1]);
    else if (!(fill && i >= 8) && (v = now('s'))) { if (brushed) hit('brushes', 'brush', t, v * 0.7); else hit('kit', v > 0.5 && !walk && T.kind === 'boss' ? 'crack' : 'snare', t, v > 0.5 ? v * 0.86 : v * 0.55); }
    if (brushed && i % 8 === 0) hit('brushes', 'stir', t, 0.42);
    if ((v = now('h')) && !(fill && i >= 12)) {
      if (openHat) { openHat.gain.cancelScheduledValues(t); openHat.gain.setTargetAtTime(0, t, 0.018); openHat = null; }
      const accent = v * (i % 4 === 0 ? 0.72 : i % 2 ? 0.44 : 0.58);
      if (ride || T.drums === 'swing') hit('kit', ride && i % 8 === 4 && !walk ? 'bell' : 'ride', t, accent * 0.85); else hit('kit', 'hatclosed', t, accent);
    }
    if ((v = now('o'))) { if (T.drums === 'swing') hit('kit', 'hatpedal', t, v * 0.7); else openHat = hit('kit', 'hatopen', t, v * 0.5); }
    if ((v = now('r'))) hit('kit', 'rim', t, v * (latin ? 0.62 : 0.55));
    if ((v = now('c'))) hit('hands', latin ? 'cabasa' : i % 2 ? 'shakeup' : 'shake', t, v * 0.36);
    if ((v = now('t'))) hit('kit', i % 4 ? 'ltom' : 'htom', t, v * 0.75);
    if (T.drums === 'samba' && [0, 3, 6, 10, 12].includes(i)) hit('hands', i % 4 ? 'quinto' : 'conga', t, 0.42);
    if (T.drums === 'bossa' && [3, 6, 7, 14, 15].includes(i)) hit('hands', i % 2 ? 'conga' : 'tumba', t, 0.3);
    if (T.drums === 'stroll' && i % 8 === 4) hit('hands', 'wood', t, 0.26);
    if (hard && i % 4 === 2) hit('hands', 'tamb', t, 0.42);
  }

  // ------------------------------------------------------------------- tune
  const TIMP = [[1, 41.5], [2, 47], [3, 49.5], [4, 52.5]];
  const timpani = (m, t, vel) => {
    m = fold(m, 41, 52); const [n, own] = TIMP.reduce((a, b) => (Math.abs(b[1] - m) < Math.abs(a[1] - m) ? b : a));
    const zs = SAMPLES.big.filter((z) => z[2] === `timp${n}`); start('big', zs[(Math.random() * zs.length) | 0], { t, g: vel, rate: 2 ** ((m - own) / 12), dest: strip('big').in });
  };
  /** Moves the whole tune by octaves, never a note alone, to where its player is at home. */
  function place(who, T) {
    const p = PLAYERS[who], ms = T.hook.map((n) => degree(n[1], T.octave)), lo = Math.min(...ms), hi = Math.max(...ms), mid = (p.low + p.high) / 2;
    let best = 0, cost = Infinity;
    for (const k of [0, 12, -12, 24, -24]) { const c = Math.max(0, p.low - lo - k) * 4 + Math.max(0, hi + k - p.high) * 4 + Math.abs((lo + hi) / 2 + k - mid) * 0.35 + Math.abs(k) * 0.12; if (c < cost) { cost = c; best = k; } }
    return best;
  }
  function begin(id, T) {
    planId = id; plan = planFor(id, T); last = {};
    if (T.drums) shift = place(plan.lead, T);
    for (const who of ['cellos', 'violas', 'violins']) strip(who).cut.frequency.value = clamp((T.dark ?? 600) * 4.5, 1300, 4200);
  }

  /** One sixteenth of a dream's band. s: what audio.js knows about this moment. */
  function step(id, T, s) {
    if (id !== planId) begin(id, T);
    const { t, i, barNo, part, last: lastBar, walk, breath, tick, chord, next, solo, hard } = s, boss = plan.boss, long = 16 * tick, top = part === 3;
    const opening = i === 0 && barNo % 4 === 0;
    if (T.chop) { const B = breakBar(T.chop, barNo); ribbons(T, i, t, B, tick, walk); if (B.bare) { if (last.lead) { last.lead.gain.setTargetAtTime(0, t, 0.03); last.lead = null; } return null; } } else if (!breath) drum(T, i, t, { walk, hard, ride: top, crash: opening && (walk ? top : part % 2 === 0), fill: lastBar && (walk ? part === 3 && i >= 12 : part % 2 === 1) });
    if (!walk && i === 0 && lastBar && part !== 3) { const [n, at] = long > 2 ? ['swell2', 2] : ['swell1.5', 1.5]; hit('big', n, t + Math.max(0, long - at), boss ? 0.5 : 0.32); }
    if (boss && !breath && opening) timpani(degree(chord, -2), t, 0.7);
    if (boss && lastBar && i >= 12) timpani(degree(next, -2), t, 0.3 + (i - 12) * 0.12);

    // Bass
    const line = BASS[T.bass], c = line[i];
    if (c !== '.' && c !== ',' && !(breath && i > 12)) {
      let n = 1; while (i + n < 16 && line[i + n] === '.') n++;
      const root = fold(degree(chord, -2), 28, 39), m = c === 'a' ? fold(degree(next, -2), 28, 39) - 1 : c === 'R' ? root : c === 'O' ? root + 12 : fold(degree(chord + { 3: 2, 5: 4, 7: 6 }[c], -2), root, root + 11);
      note(plan.bass, m, t + rand(0, 0.006), (walk ? 0.62 : 0.72) * (T.bass === 'gallop' && i % 4 ? 0.8 : 1) * (i % 4 ? 0.9 : 1), Math.max(0.1, n * tick * 0.96));
    }

    // Chords: a hand on the strings or the keys, not a block.
    const cp = COMP[T.comp][i];
    if (cp !== '.' && !breath) {
      let n = 1; while (i + n < 16 && COMP[T.comp][i + n] === '.') n++;
      const who = plan.chord, held = cp === 'L', d = held ? Math.min(n * tick * 0.95, 2.4) : Math.min(0.24, tick * 1.5), vel = (walk ? 0.44 : 0.54) * (T.chop ? 0.72 : 1) * rand(0.9, 1.08) * (i % 4 ? 0.9 : 1);
      const low = who === 'voice' ? 43 : who === 'harp' ? 57 : 53, notes = [2, 4, 6].map((up) => fold(degree(chord + up, 0), low, low + 14)).sort((a, b) => a - b);
      const strum = who === 'harp' ? 0.045 : ['guitar', 'nylon', 'banjo', 'zither'].includes(who) ? (held ? 0.018 : 0.007) : who === 'chop' ? 0.004 : 0.003;
      const down = i % 4 === 0 || held;
      notes.forEach((m, k) => note(who, m, t, vel * (0.92 + 0.05 * k), d, { spread: (down ? k : 2 - k) * strum + rand(0, 0.004) }));
      if (who === 'brass') note('trombone', degree(chord, -1), t, vel, d);
    }

    // Strings hold the harmony. They wait outside while a walk begins, and grow as the form goes on.
    if (i === 0) {
      const swell = [0.5, 0.72, 0.62, 0.95][part] * (walk ? 0.75 : 0.6) * (0.55 + T.pad * 0.6) * (T.chop ? 0.7 : 1), d = long * 1.02;
      note('cellos', fold(degree(chord, 0), 38, 50), t, swell * 0.5, d);
      note('violas', fold(degree(chord + 4, 0), 53, 65), t, swell * 0.42, d);
      if (part % 2 || !walk) note('violins', fold(degree(chord + 2, 0), 62, 74), t, swell * 0.4, d);
      if (plan.drone && barNo % 2 === 0) note('didge', degree(0, -2), t, walk ? 0.34 : 0.28, Math.min(4.2, long * 1.9));
    }

    // The tune: twice, an answer, a stretch without it (or a solo), and once more with company.
    const at = s.step % 32, rest = walk && part === 2, notes = rest ? [] : part === 2 ? solo : T.hook, k = notes.findIndex((q) => q[0] === at);
    if (k < 0 || breath) return null;
    const n = notes[k], after = notes[k + 1]?.[0] ?? 32 + notes[0][0], gap = (after - at) * tick, p = PLAYERS[plan.lead], blown = p.a !== undefined;
    const turned = part === 1 && barNo % 4 > 1 && at >= 16 ? -1 : 0, m = degree(n[1] + turned, T.octave) + shift, d = Math.min(gap * (gap < 0.2 ? 0.75 : blown ? 0.97 : 1.6), 2.6);
    const vel = (walk ? 0.7 : 0.8) * (at % 8 === 0 ? 1.08 : at % 4 === 0 ? 1 : 0.88) * (top ? 1.06 : 1) * rand(0.93, 1.05), late = blown ? -0.012 : 0.004; // breath and bow speak late, so they start early
    if (last.lead && blown) last.lead.gain.setTargetAtTime(0, t + late + 0.02, 0.035); // one breath at a time
    last.lead = note(plan.lead, m, t + late + rand(0, 0.007), clamp(vel, 0, 1), d);
    if (plan.lead === 'glock') note(plan.second, m - 12, t + 0.006, vel * 0.6, d + 0.5);
    else if (top) {
      const second = degree(n[1] + turned - 2, T.octave), q = PLAYERS[plan.second];
      if (last.second && q.a !== undefined) last.second.gain.setTargetAtTime(0, t + 0.02, 0.05);
      last.second = note(plan.second, fold(second, Math.max(q.low, Math.min(q.high - 12, m - 12)), q.high), t + rand(0.004, 0.012), vel * 0.6, Math.min(gap * 0.97, 2.6));
    }
    if (boss && part !== 2) { note('trombone', degree(n[1] + turned, T.octave - 1), t, vel * 0.55, Math.min(gap, 0.5)); if (plan.lead !== 'violin') note('violin', m, t, vel * 0.5, Math.min(gap, 0.18)); }
    return m;
  }

  // ----------------------------------------------------------------- quiet
  /** The menu and the still rooms: a piano, a music box, a few strings. */
  function quiet(id, T, { t, inBar, barNo, note: n, beat }) {
    if (id !== planId) begin(id, T);
    const chord = T.chords[barNo % T.chords.length], long = beat * T.beats;
    if (inBar === 0) {
      note('cellos', fold(degree(chord, -1), 38, 50), t, 0.34 * T.pad, long * 1.05);
      note('violas', fold(degree(chord + 4, 0), 53, 65), t, 0.27 * T.pad, long * 1.05);
      note('piano', fold(degree(chord, -1), 36, 50), t, 0.34, long * 1.4);
    } else if (inBar % 2 === 0) for (const up of T.beats === 3 ? [2, 4] : inBar === 4 ? [4] : []) note('piano', fold(degree(chord + up, 0), 53, 66), t + rand(0, 0.012), 0.2, beat * 1.5);
    if (!n) return null;
    const m = degree(n.d, T.octave);
    if (plan.lead === 'glock') { note('glock', m + 12, t, 0.5, 2); note('harp', m, t + 0.008, 0.4, 2); } else note('piano', m, t, 0.52, 2.6);
    return m;
  }
  /** The ending, and the only place the lullaby is played whole. */
  function lullaby(T, { t, inBar, barNo, round, note: n, beat }) {
    if (planId !== 'won') begin('won', T);
    const chord = LULLABY.chords[barNo], long = beat * 3;
    if (inBar === 0) {
      const g = round ? 0.5 : 0.36;
      note('cellos', fold(degree(chord, -1), 38, 50), t, g, long * 1.1); note('violas', fold(degree(chord + 4, 0), 55, 67), t, g * 0.85, long * 1.1);
      if (round) note('violins', fold(degree(chord + 2, 0), 64, 76), t, g * 0.75, long * 1.1);
      if (round < 2) note('piano', fold(degree(chord, -1), 36, 50), t, 0.4, long * 1.4);
    } else if (round < 2 && inBar % 2 === 0) for (const up of [2, 4]) note('piano', fold(degree(chord + up, 0), 54, 67), t + rand(0, 0.012), 0.24, beat * 1.6);
    if (n && (round < 2 || barNo === 0)) { const m = degree(n[1], 1), d = Math.min(2.6, (n[2] ?? 2) * beat * 0.5); note('glock', m + 12, t, 0.46, 2); note('harp', m, t + 0.006, 0.44, 2); if (round === 1) note('violin', m, t - 0.01, 0.5, Math.max(0.5, d)); }
  }

  return { prepare, state, step, quiet, lullaby, note, hit, fetchFor: async (file) => { fetchOne(file); await loading[file]; }, /** The caught tooth of the music box. */ tooth: (m, t, vel) => { if (buffers.glock) note('glock', m, t, vel, 0.6); },
    dim(on) { for (const who of ['cellos', 'violas', 'violins']) strips[who]?.in.gain.setTargetAtTime(PLAYERS[who].g * (on ? 0.2 : 1), ctx.currentTime, 0.06); } };
}
