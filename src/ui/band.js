// The New soundtrack: the tunes in scores.js played by recordings of real instruments (public/music, made by tools/music).
// audio.js keeps the time and decides when a step falls; this file decides who plays it, and how.
import SAMPLES from './samples.js';
import { isCut } from './played.js';
import { LULLABY } from './scores.js';

const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fold = (m, low, high) => { while (m > high) m -= 12; while (m < low) m += 12; return m; };
const CLICK = 0.1; // every file opens with a click at this moment, so that a decoder's own delay can be measured
const VOICES = 112;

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
const KITS = { warm: { g: 0.46, hall: 0.08, drive: 1.5 }, rag: { g: 0.36, hall: 0.05, drive: 2.6 }, stomp: { g: 0.2, hall: 0.03, drive: 12, cut: 4200 }, kit: { g: 0.62, hall: 0.09 }, brushes: { g: 0.5, hall: 0.12 }, hands: { g: 0.58, hall: 0.2 }, big: { g: 0.5, hall: 0.4 } };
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
  bus: { rhodes: 'vibes' }, 'bus.walk': { far: 'mute' }, diner: { rhodes: 'organ' }, laundrette: { rhodes: 'vibes' }, 'laundrette.boss': { clav: 'harpsi' }, arcade: { clav: 'harpsi', synth: 'organ' }, 'arcade.boss': { synth: 'sax' }, bowling: { whistle: 'flute' }, staffroom: { rhodes: 'piano' },
  carpark: { organ: 'organ' }, underpass: { rhodes: 'vibes' }, towerblock: { reed: 'bassoon', pizz: 'pizz' }, 'towerblock.fight': { pizz: 'marimba' }, lateshow: { rhodes: 'harp' }, 'lateshow.boss': { organ: 'organ' }, hospital: { rhodes: 'nylon' }, 'hospital.fight': { rhodes: 'organ' }, 'hospital.boss': { far: 'oboe' },
  canal: { melodica: 'accordion' }, 'canal.boss': { accordion: 'accordion' }, mast: { box: 'chimes' }, 'mast.boss': { box: 'glock' }, bakery: { whistle: 'recorder' }, powerstation: { buzz: 'zither' }, 'powerstation.fight': { synth: 'organ', clav: 'chop' }, controlroom: { rhodes: 'guitar' }, firstlight: { rhodes: 'harp' },
  beachhut: { rhodes: 'nylon' }, highstreet: { rhodes: 'vibes' }, 'highstreet.boss': { far: 'brass' }, school: { flute: 'recorder', rhodes: 'piano' }, 'school.boss': { reed: 'bassoon' }, pool: { rhodes: 'vibes' }, kelppark: { rhodes: 'harp' },
  pier: { clav: 'harpsi' }, ferry: { melodica: 'harmonica' }, bandstand: { rhodes: 'banjo' }, aquarium: { rhodes: 'harp' }, 'aquarium.fight': { rhodes: 'vibes' }, submarine: { box: 'chimes', rhodes: 'vibes' }, 'submarine.boss': { box: 'glock' }, coralstation: { rhodes: 'guitar' }, library: { rhodes: 'harp' }, 'library.boss': { reed: 'bassoon' },
  bigwhale: { rhodes: 'harp' }, bonereef: { rhodes: 'marimba' }, wreck: { rhodes: 'guitar' }, lanternfield: { rhodes: 'harp' }, 'lanternfield.boss': { box: 'chimes' }, trench: { rhodes: 'harp' }, 'trench.boss': { reed: 'bassoon' }, vents: { rhodes: 'nylon' }, plug: { rhodes: 'harp' }, 'plug.fight': { rhodes: 'guitar' },
  ember: { flute: 'recorder' }, yard: { whistle: 'recorder' }, 'matrix.boss': { flute: 'flute' }, street: { whistle: 'ocarina' },
};
// The second voice, when the tune comes back with company.
const SECOND = { glock: 'harp', piano: 'clarinet', glass: 'violas', nylon: 'flute', chimes: 'violas', sunk: 'cellos', mute: 'clarinet', clarinet: 'violin', violin: 'clarinet', pizz: 'bassoon', oboe: 'clarinet', bassoon: 'clarinet',
  guitar: 'vibes', organ: 'violas', brass: 'trombone', marimba: 'flute', vibes: 'clarinet', harmonica: 'violin', sax: 'mute', ocarina: 'accordion', recorder: 'clarinet', banjo: 'violin', accordion: 'clarinet', kalimba: 'flute', bells: 'violas', flute: 'clarinet', zither: 'violas', voice: 'violas' };
const PLUGGED = new Set(['lofi', 'dub', 'house', 'funk', 'disco', 'steppers', 'trip', 'drive', 'heavy', 'acid', 'jungle', 'break', 'stomp', 'gallop', 'amen', 'strut', 'tumble', 'electro', 'surf', 'garage', 'boom', 'gogo', 'ska', 'motorik', 'volt', 'afro', 'monitor', 'lapping', 'swim', 'sonar', 'broken', 'undertow', 'cannons']); // electric bass; the rest have an upright
const HANDS = new Set(['heart', 'circle']), BRUSHED = new Set(['brush']);
const DRONE = new Set(['roots', 'glowing', 'ember', 'matrix', 'melt', 'eyes', 'bigwhale', 'trench']);

/** Who is needed for one piece. */
export function planFor(id, T) {
  const dream = id.split('.')[0], cast = { ...CAST[dream], ...CAST[id] };
  if (!T.drums) return { lead: id === 'won' || id === 'menu' ? 'glock' : 'piano', players: ['piano', 'glock', 'harp', 'cellos', 'violas', ...(id === 'won' ? ['violins', 'violin'] : [])], kits: [] };
  const lead = cast[T.lead] ?? LEADS[T.lead] ?? 'piano', chord = cast[T.chordy] ?? CHORDS[T.chordy] ?? 'piano';
  const bass = PLUGGED.has(T.drums) ? 'ebass' : 'upright', second = SECOND[lead] ?? 'violas', boss = T.kind === 'boss';
  const players = [lead, chord, bass, second, 'cellos', 'violas', 'violins'];
  if (chord === 'brass' || boss) players.push('trombone');
  if (T.kind !== 'walk') players.push('celli');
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
  const lift = gain(1); bus.connect(glue).connect(lift).connect(out);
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
  function start(file, zone, { t, g, rate: speed = 1, a = 0.002, d, r = 0.1, dest, back = false, skip = 0, slide, swell, dull }) {
    const b = buffers[file];
    if (!b || voices >= VOICES || g < 0.0005) return null;
    const src = ctx.createBufferSource(), env = gain(0), long = zone[1] / speed, hold = Math.min(d ?? long, long), end = Math.min(long, hold + r * 4);
    const turned = back && d && backwards(file, zone, b, d * speed); src.buffer = turned || b.buffer; src.playbackRate.value = speed;
    skip = Math.min(skip, zone[1] * 0.2);
    t = Math.max(t, ctx.currentTime);
    env.gain.setValueAtTime(0, t);
    // A long note is not a block: it opens, and it is let down again.
    if (swell && hold > 0.45) { env.gain.linearRampToValueAtTime(g * 0.82, t + a); env.gain.linearRampToValueAtTime(g * 1.1, t + hold * 0.5); env.gain.linearRampToValueAtTime(g * 0.8, t + hold); } else env.gain.linearRampToValueAtTime(g, t + a);
    if (slide) { src.playbackRate.setValueAtTime(speed * 2 ** (slide / 12), t); src.playbackRate.exponentialRampToValueAtTime(speed, t + 0.07); }
    if (hold < long) env.gain.setTargetAtTime(0, t + Math.max(a, hold), r);
    let soft = null; if (dull) { soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = dull; soft.Q.value = 0.2; src.connect(soft).connect(env); } else src.connect(env);
    env.connect(dest);
    if (turned) src.start(t); else src.start(t, Math.max(0, zone[0] + b.lag) + skip, end * speed);
    voices++;
    src.onended = () => { voices--; src.disconnect(); soft?.disconnect(); env.disconnect(); };
    return env;
  }
  /** vel 0..1. d: how long the key is held. */
  function note(who, m, t, vel, d, { spread = 0, dark, a, skip, slide, swell } = {}) {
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
    return start(file, z, { t: t + spread, g: vel ** 1.25 * rand(0.94, 1.05), rate: 2 ** ((m - z[2]) / 12 + rand(-4, 4) / 1200), a: a ?? p.a ?? 0.002, d, r: p.r, dest: s.in, skip, slide, swell,
      dull: layers.length === 1 && vel < 0.72 ? 1100 + 11000 * (vel / 0.72) ** 2 : undefined }); // played softly, a note is darker and not only quieter
  }
  function hit(kit, name, t, vel, speed = 1, d, through = kit, back = false, level = 1) {
    const all = SAMPLES[kit].filter((z) => z[2] === name);
    if (!all.length) return null;
    const layers = Math.max(...all.map((z) => z[3])), layer = clamp(Math.ceil(vel * layers), 1, layers), here = all.filter((z) => z[3] === layer);
    const z = here[(turn[name + layer] = (turn[name + layer] ?? -1) + 1) % here.length];
    return start(kit, z, { t: t + rand(-0.002, 0.004), g: clamp(vel ** 1.2 / z[4], 0, 2.2) * rand(0.93, 1.05) * level, rate: speed, d, r: d ? 0.018 : 0.1, dest: strip(through).in, back });
  }

  // ------------------------------------------------------------------ drums
  // letter: kit, name, level, and how many sixteenths it sounds when it is cut out of a break.
  const KIT = { k: ['kit', 'kick', 0.92, 2.4], s: ['kit', 'snare', 0.84, 2], h: ['kit', 'hatclosed', 0.5, 1.4], o: ['kit', 'hatopen', 0.44, 2], d: ['kit', 'ride', 0.42, 0], b: ['kit', 'bell', 0.44, 0], r: ['kit', 'rim', 0.5, 1.5], c: ['kit', 'crash', 0.7, 0], t: ['kit', 'htom', 0.74, 3], T: ['kit', 'ltom', 0.78, 3],
    p: ['hands', 'shake', 0.36, 0], y: ['hands', 'tamb', 0.42, 0], v: ['hands', 'clap', 0.44, 0], w: ['hands', 'wood', 0.32, 0], n: ['hands', 'conga', 0.52, 0], m: ['hands', 'tumba', 0.52, 0], u: ['hands', 'darb3', 0.42, 0], j: ['hands', 'hdruml', 0.86, 0],
    g: ['kit', 'kick', 0.96, 2.6], z: ['hands', 'darb3', 0.68, 2], q: ['kit', 'rim', 0.48, 1] };
  let openHat = null;
  function strike(T, q, t, tick, walk) {
    const { d, v, up, rev } = q, space = !!T.chop, cut = space || isCut(T.drums), brushed = BRUSHED.has(T.drums), boss = T.kind === 'boss', e = space ? (walk ? 0.62 : 0.98) : walk ? 0.8 : 0.98, ghost = v < 0.4, level = space ? (walk ? 0.8 : 0.72) : brushed && walk ? 1.7 : walk ? 1 : boss ? 0.45 : 0.6, odd = Math.round(q.at) % 2, k = KIT[d];
    let [kit, name, g, n] = k; const vel = clamp(v * g * e, 0, 1);
    if (d === 's') { if (brushed && walk) { hit('brushes', 'brush', t, vel * 0.8, 1, undefined, 'brushes', false, level); if (q.at === 0) hit('brushes', 'stir', t, 0.5, 1, undefined, 'brushes', false, level); return; } name = !ghost && (space || boss || (cut && !walk)) ? 'crack' : 'snare'; }
    else if (d === 'p') name = T.drums === 'bossa' || T.drums === 'samba' ? 'cabasa' : odd ? 'shakeup' : 'shake'; else if (d === 'n') name = odd ? 'quinto' : 'conga'; else if (d === 'u') name = `darb${2 + (Math.round(q.at * 3) % 4)}`; else if (d === 'v' && walk && HANDS.has(T.drums)) name = 'hdrumsmute';
    if (brushed && walk && d === 'k') { hit('kit', 'kick', t, vel * 0.7, 1, undefined, 'kit', false, level); return; }
    if ('ho'.includes(d) && openHat) { openHat.gain.cancelScheduledValues(t); openHat.gain.setTargetAtTime(0, t, 0.016); openHat = null; }
    const through = d === 'g' ? 'stomp' : kit !== 'kit' || 'cdb'.includes(d) ? kit : space ? 'rag' : cut ? 'warm' : 'kit', pitch = up * (space ? (d === 's' ? 1.12 : 1) : cut ? 1.03 : 1), long = cut && n ? Math.max(tick, space ? 0.075 : 0.11) * n : undefined;
    const x = hit(kit, name, t, vel, pitch, long, through, rev, level);
    if (d === 'o') openHat = x;
    if (d === 'k') { hit('kit', 'kickclose', t, clamp(v * e * 0.95, 0, 1), up, long, through, rev, level); if (boss && q.at === 0) hit('hands', 'hdruml', t, 0.6, 1, undefined, 'hands', false, level); }
    if (d === 'j') hit('hands', 'bass', t, vel * 0.6, 1, undefined, 'hands', false, level);
    if (d === 'z') for (let j = 1; j < 4; j++) hit('hands', `darb${2 + j % 3}`, t + j * tick / 3, 0.6 - j * 0.1, 1.7 - j * 0.3, Math.max(tick, 0.075), 'hands', false, level);
  }

  // ------------------------------------------------------------------- tune
  const TIMP = [[1, 41.5], [2, 47], [3, 49.5], [4, 52.5]];
  const timpani = (m, t, vel) => {
    m = fold(m, 41, 52); const [n, own] = TIMP.reduce((a, b) => (Math.abs(b[1] - m) < Math.abs(a[1] - m) ? b : a));
    const zs = SAMPLES.big.filter((z) => z[2] === `timp${n}`); start('big', zs[(Math.random() * zs.length) | 0], { t, g: vel, rate: 2 ** ((m - own) / 12), dest: strip('big').in });
  };
  /** Moves the whole tune by octaves, never a note alone, to where its player is at home. */
  function place(who, T) {
    const p = PLAYERS[who], ms = T.hook.map((n) => degree(n[1], T.octave)).concat(degree(Math.max(...T.hook.map((n) => n[1])) + 1, T.octave)), lo = Math.min(...ms), hi = Math.max(...ms), mid = (p.low + p.high) / 2;
    let best = 0, cost = Infinity;
    for (const k of [0, 12, -12, 24, -24]) { const c = Math.max(0, p.low - lo - k) * 4 + Math.max(0, hi + k - p.high) * 4 + Math.abs((lo + hi) / 2 + k - mid) * 0.35 + Math.abs(k) * 0.12; if (c < cost) { cost = c; best = k; } }
    return best;
  }
  function begin(id, T) {
    planId = id; plan = planFor(id, T); last = {};
    lift.gain.setTargetAtTime(!T.kind || T.kind === 'walk' ? 1 : 1.32, ctx.currentTime, 0.08); // in a fight the drums stand back a little, and everybody comes up together
    if (T.drums) shift = place(plan.lead, T);
    for (const who of ['cellos', 'violas', 'violins']) strip(who).cut.frequency.value = clamp((T.dark ?? 600) * 4.5, 1300, 4200);
  }

  // One note of a tune, by somebody with lungs, a bow or fingers.
  const ROLLS = new Set(['marimba']), FINGERS = new Set(['guitar', 'nylon', 'banjo', 'zither', 'chop', 'harp', 'kalimba']);
  function sing(part, who, e, t, tick, level = 1) {
    const p = PLAYERS[who], blown = p.a !== undefined, m = fold(e.m + shift, p.low, p.high), when = t + e.ms / 1000 - (blown ? 0.012 : 0), d = Math.min(e.len * tick * (blown ? 1 : 1.5), 3.2), v = clamp(e.v * level, 0.08, 1), was = last[part];
    const joined = e.slur && was && when - was.at < 0.9 && Math.abs(was.m - m) <= 5;
    if (was && blown) was.env.gain.setTargetAtTime(0, when + (joined ? 0.03 : 0), joined ? 0.045 : 0.02);
    if (e.grace !== undefined && tick * e.len > 0.22) { const g = fold(e.grace + shift, p.low, p.high); if (Math.abs(g - m) < 5) note(who, g, when - 0.058, v * 0.5, 0.075, { a: blown ? 0.008 : undefined }); }
    const from = e.slide !== undefined ? fold(e.slide + shift, p.low, p.high) - m : joined && FINGERS.has(who) && Math.abs(was.m - m) <= 2 ? 0 : undefined;
    const env = note(who, m, when, joined && !blown ? v * 0.8 : v, d, { a: blown ? (joined ? 0.03 : p.a * (1.7 - v)) : undefined, skip: joined && blown ? 0.07 : 0, slide: from && Math.abs(from) <= 3 ? from : undefined, swell: blown });
    if (ROLLS.has(who) && e.long && e.len * tick > 0.6) { const beat = Math.max(0.07, tick / (tick > 0.13 ? 2 : 1)), n = Math.floor(Math.min(e.len * tick, 1.8) / beat); for (let j = 1; j < n; j++) note(who, j % 2 ? m - 12 >= p.low ? m - 12 : m : m, when + j * beat, v * (0.34 + 0.34 * Math.sin(Math.PI * j / n)), 0.3); }
    if (env) last[part] = { env, m, at: when };
    return m;
  }
  /** One sixteenth of a page from played.js. s: { t, i, bar, tick, walk, hard } */
  function step(id, T, { t, i, bar: b, tick, walk, hard }) {
    if (id !== planId) begin(id, T);
    const boss = plan.boss, here = (list) => list.filter((e) => Math.floor(e.at + 0.001) === i), on = (e) => t + (e.at - i) * tick + (e.ms ?? 0) / 1000, tune = b.S.tune;
    for (const q of here(b.hits)) strike(T, q, on(q), tick, walk);
    if (hard && i % 4 === 2) hit('hands', 'tamb', t, 0.42);
    if (i === 0 && ((!walk && b.left === 0) || b.swell)) { const room = (b.steps ?? 16) * tick, [n, at] = room > 2 ? ['swell2', 2] : ['swell1.5', 1.5]; hit('big', n, t + Math.max(0, room - at), boss ? 0.5 : 0.36, room < at ? at / room : 1); }
    if (boss && i === 0 && !b.bare && (b.k === 0 || b.k === 4)) timpani(degree(b.chord, -2), t, 0.7);
    if (boss && b.left === 0 && i >= 12) timpani(degree(b.turn ?? b.chord, -2), t, 0.3 + (i - 12) * 0.12);
    if (b.bare) { if (last.lead) { last.lead.env.gain.setTargetAtTime(0, t, 0.03); last.lead = null; } return null; }

    for (const e of here(b.bass)) note(plan.bass, e.m, on(e), clamp(e.v, 0, 1), e.dead ? 0.045 : Math.max(0.08, e.len * tick * 0.97), { slide: e.slide !== undefined && e.slide !== null ? clamp(e.slide - e.m, -3, 3) : undefined });
    for (const e of here(b.chords)) {
      const who = plan.chord, low = who === 'voice' ? 43 : who === 'harp' ? 57 : 50, d = e.ring ? Math.min(e.len * tick * (PLAYERS[who].a === undefined ? 1.3 : 0.98), 3) : e.brushed ? 0.05 : Math.min(0.26, tick * 1.5 * e.len), when = on(e);
      const strum = who === 'harp' ? 0.045 : FINGERS.has(who) ? (e.ring ? 0.02 : 0.008) : PLAYERS[who].a === undefined ? 0.004 : 0.002, vel = e.v * (T.chop ? 0.72 : 1) * (e.brushed && !FINGERS.has(who) ? 0.75 : 1);
      if (e.brushed && PLAYERS[who].a !== undefined) continue; // nobody brushes past an organ
      e.notes.forEach((m, k) => note(who, fold(m, low, Math.max(low + 24, 74)), when, clamp(vel * (0.9 + 0.07 * k) * rand(0.93, 1.05), 0.05, 1), d, { spread: (e.up ? e.notes.length - 1 - k : k) * strum + rand(0, 0.003), swell: e.ring }));
      if (who === 'brass' && !e.brushed) note('trombone', fold(e.notes[0], 40, 58), when, vel, d);
    }
    for (const e of here(b.strings)) {
      const parts = [['cellos', 0.58], ['violas', 0.48], ...(e.high ? [['violins', 0.46]] : [])], long = e.len * tick, k = (0.4 + T.pad * 0.55) * (T.chop ? 0.8 : 1), halves = long > 4 ? 2 : 1;
      parts.forEach(([who, g], x) => { for (let h = 0; h < halves; h++) note(who, e.notes[x], t + h * long / 2, clamp(e.v * g * k, 0, 1), long / halves * 1.03, { swell: !e.rise, a: walk ? 0.32 : 0.16 }); });
    }
    if (plan.drone && i === 0 && !b.steps && b.n % 2 === 0) note('didge', degree(0, -2), t, walk ? 0.34 : 0.28, Math.min(4.2, 32 * tick * 0.95));
    for (const e of here(b.run)) { note('celli', e.m, on(e), clamp(e.v * 0.8, 0, 1), 0.3); if (boss && (e.v > 0.55 || i % 2 === 0)) note('violin', fold(e.m + 12, 55, 74), on(e) + 0.004, clamp(e.v * 0.5, 0, 1), 0.12); }

    let sung = null;
    for (const e of here(b.lead)) {
      sung = sing('lead', plan.lead, e, t + (e.at - i) * tick, tick, walk ? 1 : 1.14);
      if (plan.lead === 'glock') note(plan.second, sung - 12, t + 0.006, e.v * 0.55, e.len * tick + 0.5);
      if (boss && (tune === 'riff' || tune === 'home')) { note('trombone', e.m - 12, t, e.v * 0.6, Math.min(e.len * tick * 0.9, 0.5)); if (plan.lead !== 'violin' && tune === 'riff') note('violin', fold(e.m + 12, 55, 80), t, e.v * 0.5, 0.18); }
    }
    for (const e of here(b.second)) { const p = PLAYERS[plan.second], lift = fold(e.m + shift - 12, Math.max(p.low, 48), p.high) - e.m - shift; sing('second', plan.second, { ...e, m: e.m + lift, grace: undefined, slide: undefined }, t + (e.at - i) * tick, tick, walk ? 1 : 1.1); }
    return sung;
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
