// All sound is made here: soft material effects plus a small band. The Classic soundtrack is made of tones and noise;
// the New one hands the same tunes to band.js, which plays them on recorded instruments.
import { createBand } from './band.js';
import { STORIES } from '../story.js';
import { barsIn, bookOf, bridge as between } from './played.js';
import { LULLABY, MOTIF, SCORES, TRACKS } from './scores.js';

const FX_VOICES = 36;
const MUSIC_VOICES = 120;
const LOOKAHEAD = 0.22;
const mtof = (m) => 440 * 2 ** ((m - 69) / 12);
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[(Math.random() * list.length) | 0];
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
const MATERIAL = {
  button: 'felt', bolster: 'felt', hare: 'felt', moth: 'paper', lamp: 'paper', heron: 'paper', quill: 'paper',
  snipper: 'brass', thimble: 'brass', unpicker: 'brass', dancer: 'brass', nester: 'wood', nestling: 'wood',
  understudy: 'paper', mantis: 'paper', stag: 'glass', hands: 'felt', master: 'brass',
  cup: 'paper', bag: 'paper', tyre: 'brass', crow: 'paper', sheaf: 'paper', umbrella: 'brass', snail: 'wood', crayfish: 'wood', dragonfly: 'paper', pinecone: 'wood', owl: 'paper', stump: 'wood',
  fishkite: 'paper', steamer: 'wood', waver: 'glass', pigeon: 'paper', bat: 'paper', slate: 'wood', chimney: 'wood', news: 'paper', poster: 'paper', dustbin: 'brass',
  hoover: 'brass', lorry: 'brass', weathercock: 'brass', dragon: 'paper', toller: 'brass', frontdoor: 'wood',
  fear: 'felt', spark: 'brass', sporeling: 'felt', glowmoth: 'paper', puffer: 'felt', bud: 'paper', petalwing: 'paper', seedpod: 'wood', snapper: 'paper', blinker: 'glass', tear: 'glass', lash: 'paper', stare: 'glass',
  shard: 'glass', glint: 'glass', handglass: 'glass', twirl: 'brass', abc: 'wood', kite: 'paper', jackbox: 'brass', dresser: 'wood', dribble: 'felt', neon: 'glass', taxi: 'brass', lamppost: 'brass', wingkey: 'brass', doorling: 'wood', minute: 'brass',
  bit: 'glass', glyphling: 'glass', cube: 'glass', capking: 'felt', lotus: 'paper', watcher: 'glass', facade: 'glass', underbed: 'felt', runclock: 'brass', counter: 'wood', self: 'glass',
};
// Shortest gap between two of the same effect, in seconds.
const GAPS = { hit: 0.05, kill: 0.05, spawn: 0.12, shoot: 0.09, stitch: 0.03, glance: 0.07, strike: 0.08, bead: 0.05, slam: 0.06, burst: 0.1,
  fold: 0.05, land: 0.05, beam: 0.35, scorch: 0.08, block: 0.05, thrust: 0.05, drum: 0.09, stamp: 0.12, tumble: 0.07, ballBurst: 0.08, ballBounce: 0.15, rock: 0.2, landing: 0.2, drift: 0.1, dry: 0.7, prism: 0.4,
  hook: 0.08, whip: 0.07, letgo: 0.08, crash: 0.07, takeover: 0.12, bow: 0.15, curl: 0.12, stick: 0.05, bump: 0.12, flop: 0.1, hugStart: 0.2, hug: 0.12, shed: 0.08, blocks: 0.08,
  bonk: 0.04, claw: 0.04, squawk: 0.08, crack: 0.08, tailBurst: 0.08, goOff: 0.08, thrown: 0.2, footstep: 0.12, popOut: 0.06, said: 0.08, smash: 0.06, eyes: 0.04, offbeat: 0.3,
  palm: 0.045, bloom: 0.07, brushed: 0.06, letGo: 0.035, bounce: 0.1, bowled: 0.12, stoned: 0.1, reflect: 0.08, fistLand: 0.05, starDrop: 0.1, aftershock: 0.1, meet: 0.6, inFocus: 0.15 };

const LIVE = 0.31; // brings the recorded band to the level of the made one
const fetchMusic = async (file) => {
  const answer = await fetch(new URL(`music/${file}.mp3`, document.baseURI));
  if (!answer.ok) throw new Error(`${file}: ${answer.status}`);
  return answer.arrayBuffer();
};

export function createAudio({ context, load = fetchMusic } = {}) {
  let ctx = null, volume = 0.8, music = 0.7, effects = 1, paused = false;
  let master, duck, muffle, fx, fxRoom, song, songRoom, drums, live, noiseBuffer;
  let soundtrack = 'new', band = null;
  let wow, wowDepth, echo; // the band drifts out of tune, and starts to repeat itself, the further in you are
  let fxVoices = 0, songVoices = 0, pan = 0;
  const lastPlayed = {};

  // ------------------------------------------------------------------ graph
  function build() {
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -10; limiter.knee.value = 6; limiter.ratio.value = 20;
    limiter.attack.value = 0.002; limiter.release.value = 0.18;
    const drive = gain(2.4); // voices are written quiet; bring the mix up to the limiter
    const trim = gain(0.6); // takes back the compressor's built-in make-up gain
    master = gain(volume ** 1.6);
    duck = gain(1);
    muffle = ctx.createBiquadFilter();
    muffle.type = 'lowpass'; muffle.frequency.value = 18000; muffle.Q.value = 0.4;
    fx = gain(0.9 * effects ** 1.6); song = gain(music ** 1.6);
    duck.connect(muffle).connect(master).connect(drive).connect(limiter).connect(trim).connect(ctx.destination);
    fx.connect(duck);
    wow = ctx.createDelay(0.05); wow.delayTime.value = 0.014; wowDepth = gain(0); for (const [f, v] of [[0.31, 1], [0.83, 0.3]]) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(gain(v)).connect(wowDepth); o.start(); }
    wowDepth.connect(wow.delayTime); song.connect(wow).connect(duck);
    const back = gain(0.42), late = ctx.createDelay(1); late.delayTime.value = 0.41; echo = gain(0); wow.connect(echo).connect(late).connect(duck); late.connect(back).connect(late);

    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // A small wooden room, dark in the tail.
    const len = (ctx.sampleRate * 2.4) | 0;
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c);
      let low = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        low += (Math.random() * 2 - 1 - low) * (0.5 - 0.42 * t);
        d[i] = low * (1 - t) ** 3.2;
      }
    }
    const room = ctx.createConvolver();
    room.buffer = ir;
    room.connect(gain(0.5)).connect(duck);
    fxRoom = gain(0.16); songRoom = gain(0.5);
    fx.connect(fxRoom).connect(room); song.connect(songRoom).connect(room);
    drums = gain(1); drums.connect(song);
    live = gain(LIVE * music ** 1.6); live.connect(wow);
    band = createBand({ ctx, out: live, load, degree });
  }
  function gain(v) { const g = ctx.createGain(); g.gain.value = v; return g; }

  // ----------------------------------------------------------------- voices
  // One enveloped source. Returns false when the voice budget is spent.
  function voice(source, { t, a = 0.004, d, g, dest, filter, place = 0 }) {
    const isSong = dest !== undefined;
    if (isSong ? songVoices >= MUSIC_VOICES : fxVoices >= FX_VOICES) return false;
    if (isSong) songVoices++; else fxVoices++;
    const env = gain(0.0001);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(isSong ? g : g * softly, t + a);
    env.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    const chain = [source];
    if (filter) {
      const f = ctx.createBiquadFilter();
      f.type = filter.type || 'lowpass'; f.Q.value = filter.q ?? 0.7;
      f.frequency.setValueAtTime(filter.f, t);
      if (filter.f2) f.frequency.exponentialRampToValueAtTime(filter.f2, t + a + d);
      chain.push(f);
    }
    chain.push(env);
    if (place) { const p = ctx.createStereoPanner(); p.pan.value = place; chain.push(p); }
    chain.reduce((x, y) => x.connect(y)).connect(dest || fx);
    source.start(t);
    source.stop(t + a + d + 0.03);
    source.onended = () => {
      if (isSong) songVoices--; else fxVoices--;
      for (const n of chain) n.disconnect();
    };
    return true;
  }
  let stretch = 1; // how long the made players hold a note, against how long they would by themselves
  function tone(f, o) {
    if (o.t < ctx.currentTime) o = { ...o, t: ctx.currentTime };
    if (stretch !== 1 && o.dest === song) o = { ...o, d: o.d * stretch };
    const osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, o.t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, o.t + (o.glide ?? o.d));
    if (o.cents) osc.detune.value = o.cents;
    return voice(osc, o);
  }
  function noise(o) {
    if (o.t < ctx.currentTime) o = { ...o, t: ctx.currentTime };
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer; src.loop = true;
    src.loopStart = rand(0, 1.2);
    // Narrow bands throw most of the noise away, so give some back.
    return voice(src, o.filter?.type === 'bandpass' && !o.dest ? { ...o, g: o.g * 1.9 } : o);
  }

  // ---------------------------------------------------------------- effects
  const at = (delay = 0) => ctx.currentTime + 0.003 + delay;
  const puff = (g, f = 500, d = 0.09, delay = 0) => noise({ t: at(delay), d, g, filter: { f, f2: f * 0.4 }, place: pan });
  const thud = (g, f = 120, d = 0.2, delay = 0) => tone(f, { t: at(delay), f2: f * 0.42, d, g, a: 0.003, place: pan });
  const knock = (g, f = 420, delay = 0) => { tone(f, { t: at(delay), f2: f * 0.86, d: 0.07, g, type: 'triangle', a: 0.001, place: pan }); noise({ t: at(delay), d: 0.02, g: g * 0.5, filter: { type: 'bandpass', f: 1500, q: 1 }, place: pan }); };
  const rustle = (g, delay = 0, n = 4) => { for (let i = 0; i < n; i++) noise({ t: at(delay + i * rand(0.025, 0.045)), d: rand(0.03, 0.07), g: g * rand(0.5, 1), filter: { type: 'bandpass', f: rand(1800, 4200), q: 0.9 }, place: pan }); };
  const chink = (g, f = 1900, delay = 0, d = 0.3) => { tone(f, { t: at(delay), d, g, a: 0.001, place: pan }); tone(f * 1.51, { t: at(delay), d: d * 0.6, g: g * 0.5, a: 0.001, place: pan }); tone(f * 2.76, { t: at(delay), d: d * 0.25, g: g * 0.25, a: 0.001, place: pan }); };
  const bell = (m, g, delay = 0, d = 1.1) => { const f = mtof(m); tone(f, { t: at(delay), d, g, a: 0.002 }); tone(f * 2.01, { t: at(delay), d: d * 0.4, g: g * 0.3, a: 0.002 }); tone(f * 5.4, { t: at(delay), d: 0.08, g: g * 0.08, a: 0.001 }); };
  const key = () => score.root + 24; // effects with a pitch stay in the key of the dream
  const run = (notes, g, gap, d) => notes.forEach((n, i) => bell(key() + n, g, i * gap, d));
  const matter = (type, g) => {
    if (type === 'paper') rustle(g, 0, 4);
    else if (type === 'brass') chink(g * 0.5, rand(1500, 2100));
    else if (type === 'glass') for (let i = 0; i < 5; i++) chink(g * 0.3, rand(2400, 4800), i * 0.03, 0.3);
    else if (type === 'wood') { knock(g, rand(340, 480)); knock(g * 0.6, rand(260, 330), 0.06); } else puff(g * 1.3, 700, 0.13);
  };

  const FX = {
    // A flick of the wrist, then the thread running out behind it.
    throw() {
      const v = rand(0.93, 1.07);
      noise({ t: at(), a: 0.002, d: 0.035, g: 0.1, filter: { type: 'bandpass', f: 2600 * v, q: 1.2 }, place: pan });
      noise({ t: at(0.008), a: 0.006, d: 0.1, g: 0.08, filter: { type: 'bandpass', f: 5200 * v, f2: 1500 * v, q: 1.5 }, place: pan });
      tone(980 * v, { t: at(), f2: 1900 * v, d: 0.045, g: 0.035, a: 0.001, type: 'triangle', place: pan });
    },
    // The needle back in the hand: a small dry click.
    catch(e) {
      if (e?.streak) { const n = Math.min(5, e.streak); puff(0.12, 700, 0.06); bell(key() + PENTA[n], 0.06, 0.01, 0.6); bell(key() + 12 + PENTA[n], 0.03, 0.05, 0.6); return; }
      const v = rand(0.94, 1.06);
      tone(1250 * v, { t: at(), f2: 840 * v, d: 0.035, g: 0.035, a: 0.001, type: 'triangle' });
      puff(0.045, 1300 * v, 0.03);
    },
    stitch(e) {
      const n = PENTA[Math.min((e.count || 1) - 1, PENTA.length - 1)];
      tone(mtof(key() + n), { t: at(), d: 0.2, g: 0.14, type: 'triangle', a: 0.001, cents: rand(-12, 12), filter: { f: 4200, f2: 900 }, place: pan });
      noise({ t: at(), a: 0.001, d: 0.022, g: 0.12, filter: { type: 'bandpass', f: rand(2700, 3300), q: 1.5 }, place: pan });
      thud(0.09, 210 * rand(0.95, 1.05), 0.05);
      // Thread full: the tune asks to be finished.
      if (e.full) { bell(key() + 12, 0.04, 0.05, 0.6); bell(key() + 19, 0.035, 0.11, 0.7); }
    },
    glance() { chink(0.05, 2300); },
    hit(e) { const v = rand(0.92, 1.08); puff(0.16, 620 * v, 0.06); thud(0.12, 170 * v, 0.08); if (e.needle) noise({ t: at(), a: 0.001, d: 0.018, g: 0.07, filter: { type: 'bandpass', f: 3400 * v, q: 1.6 }, place: pan }); },
    pull(e) {
      // Creak of thread drawn tight: ticks that crowd together under a rising tone.
      let d = 0;
      for (let i = 0; i < 6; i++) { noise({ t: at(d), d: 0.018, g: 0.05 + i * 0.012, filter: { type: 'bandpass', f: 700 + i * 190, q: 5 } }); d += 0.034 - i * 0.004; }
      tone(150, { t: at(), f2: 340 + 30 * (e.count || 1), d: 0.17, a: 0.05, g: 0.07, type: 'triangle', filter: { f: 1100 } });
    },
    slam(e) {
      // Loops and thrusts come often: a short pat instead of the full weight.
      if (e.soft) { const n = Math.min(e.count || 1, 6), v = rand(0.94, 1.06); thud(0.09 + n * 0.012, (190 - n * 8) * v, 0.1); puff(0.07 + n * 0.01, 520 * v, 0.07); return; }
      const n = Math.min(e.count || 1, 8), v = rand(0.95, 1.05);
      noise({ t: at(), a: 0.001, d: 0.02, g: 0.1 + n * 0.015, filter: { type: 'bandpass', f: 1500 * v, q: 0.9 }, place: pan }); // the clap comes before the weight
      thud(0.24 + n * 0.045, (165 - n * 7) * v, 0.17 + n * 0.035);
      puff(0.2 + n * 0.03, 420 + n * 60, 0.12 + n * 0.02);
      if (n >= 3) knock(0.1, 300, 0.012);
      if (n >= 4) bell(key() - 12 + PENTA[Math.min(n - 4, 4)], 0.07, 0.03, 0.9);
    },
    // ---- folding: a sheet lifted, then laid down
    fold(e) { const wide = Math.min(1, (e.w || 5) / 9); noise({ t: at(), a: 0.08, d: 0.16 + wide * 0.12, g: 0.09, filter: { type: 'bandpass', f: 900, f2: 2600, q: 0.8 }, place: pan }); rustle(0.05, 0.02, 3); },
    land(e) { const v = rand(0.94, 1.06); puff(0.17, 900 * v, 0.1); noise({ t: at(), a: 0.001, d: 0.03, g: 0.1, filter: { type: 'bandpass', f: 1900 * v, q: 0.8 }, place: pan }); if (e.count) thud(0.12, 150 * v, 0.12); },
    flung() { noise({ t: at(), a: 0.05, d: 0.22, g: 0.08, filter: { type: 'bandpass', f: 700, f2: 2200, q: 1.1 } }); bell(key() + 7, 0.03, 0.05, 0.5); },
    weight() { thud(0.34, 78, 0.34); chink(0.05, 1300, 0.01, 0.7); chink(0.03, 2050, 0.05, 0.5); },
    flat() { puff(0.2, 420, 0.16); rustle(0.08, 0.02, 5); tone(300, { t: at(), f2: 150, d: 0.18, g: 0.06, type: 'triangle' }); },
    // ---- the lamp: a catch of flame, a shutter, a soft white bang
    beam() { noise({ t: at(), a: 0.05, d: 0.3, g: 0.06, filter: { type: 'bandpass', f: 420, f2: 1500, q: 0.9 }, place: pan }); tone(330, { t: at(), f2: 495, d: 0.3, a: 0.06, g: 0.03, type: 'triangle', place: pan }); },
    scorch() { const v = rand(0.94, 1.06); noise({ t: at(), a: 0.01, d: 0.3, g: 0.13, filter: { type: 'bandpass', f: 900 * v, f2: 260, q: 0.7 }, place: pan }); thud(0.17, 115 * v, 0.2); for (let i = 0; i < 4; i++) chink(0.014, rand(2200, 3800), 0.05 + i * 0.035, 0.08); },
    shut() { chink(0.03, 900, 0, 0.12); knock(0.07, 340, 0.02); },
    flash(e) { const c = e.charge || 0; thud(0.12 + c * 0.2, 90, 0.2 + c * 0.2); noise({ t: at(), a: 0.004, d: 0.18 + c * 0.35, g: 0.08 + c * 0.1, filter: { type: 'bandpass', f: 2600, f2: 500, q: 0.6 }, place: pan }); if (c > 0.95) run([12, 16, 19], 0.04, 0.06, 1.1); },
    prism() { for (const [i, n] of [12, 16, 19].entries()) bell(key() + n, 0.03, i * 0.05, 0.6); },
    // ---- the guard: tin on tin, and one long thrust
    guard() { chink(0.02, 1250, 0, 0.12); knock(0.05, 420, 0.01); },
    block(e) { const v = rand(0.95, 1.05), c = e.charge || 0; chink(0.05, (900 + c * 700) * v, 0, 0.3); knock(0.14, 300 * v); if (e.perfect) bell(key() + 12, 0.07, 0.01, 0.8); if (c >= 0.99) run([7, 12], 0.05, 0.06, 0.5); },
    thrust(e) { const c = e.charge || 0, v = rand(0.95, 1.05); noise({ t: at(), a: 0.006, d: 0.07 + c * 0.16, g: 0.07 + c * 0.08, filter: { type: 'bandpass', f: 900 * v, f2: 3200 * v, q: 1.1 }, place: pan }); if (e.count) { thud(0.08 + c * 0.24, 130 - c * 40, 0.1 + c * 0.2, 0.02); chink(0.03 + c * 0.02, 1600 * v, 0.02, 0.2); } },
    dare() { for (const [i, g] of [0.11, 0.11, 0.16].entries()) { knock(g, 380, i * 0.11); chink(0.028, 1050 + i * 90, i * 0.11, 0.2); } },
    drum() { const v = rand(0.95, 1.05); tone(190 * v, { t: at(), f2: 92 * v, d: 0.28, g: 0.26, a: 0.002, place: pan }); noise({ t: at(), a: 0.001, d: 0.09, g: 0.09, filter: { type: 'bandpass', f: 1900, q: 0.7 }, place: pan }); },
    stamp() { thud(0.18, 105, 0.16); knock(0.07, 260); },
    // ---- the snow globe: things sliding, bumping and coming down, muffled by snow; glass for whatever the swing builds up
    tumble(e) { const k = Math.max(0.3, Math.min(1.2, (e.speed || 6) / 12)), v = rand(0.92, 1.08); thud(0.1 + k * 0.14, (170 - k * 60) * v, 0.1 + k * 0.1); if (e.kind === 'ball') puff(0.12 + k * 0.06, 700 * v, 0.12); else knock(0.05 + k * 0.05, (420 - k * 90) * v, 0.005); },
    ballBurst(e) { const n = Math.min(1.3, e.size || 0.5); thud(0.14 + n * 0.12, 105, 0.24); puff(0.18 + n * 0.08, 820, 0.2); noise({ t: at(0.03), a: 0.02, d: 0.3, g: 0.06 + n * 0.03, filter: { type: 'bandpass', f: 2400, f2: 700, q: 0.7 }, place: pan }); },
    ballBounce() { puff(0.08, 520, 0.09); },
    rock(e) { noise({ t: at(), a: 0.08, d: 0.26, g: 0.08, filter: { type: 'bandpass', f: 420, f2: 1300, q: 0.9 }, place: pan }); const n = Math.round((e.swing || 0) * 3); bell(key() + 12 + [0, 4, 7, 12][n], 0.05, 0.04, 0.7); },
    overturn() { noise({ t: at(), a: 0.25, d: 0.35, g: 0.1, filter: { type: 'bandpass', f: 380, f2: 2200, q: 0.8 } }); run([0, 7, 12, 16, 19, 24], 0.035, 0.07, 1); },
    landing(e) { const n = Math.min(8, e.count || 1); thud(0.24 + n * 0.02, 82, 0.4); puff(0.24, 480, 0.24, 0.01); chink(0.03, 2600, 0.04, 0.6); if (n > 2) bell(key(), 0.06, 0.03, 1.1); },
    drift() { thud(0.2, 95, 0.26); puff(0.24, 640, 0.26); noise({ t: at(0.03), a: 0.03, d: 0.4, g: 0.08, filter: { type: 'bandpass', f: 2600, f2: 600, q: 0.6 }, place: pan }); },
    dry() { noise({ t: at(), a: 0.01, d: 0.13, g: 0.06, filter: { type: 'bandpass', f: 2600, f2: 1500, q: 3 } }); },
    // ---- strings: creaks and swishes
    hook(e) { tone(520, { t: at(), f2: 780, d: 0.07, g: 0.05, type: 'triangle', place: pan }); if (e.kind === 'bag') puff(0.12, 380, 0.09, 0.02); else knock(0.06, e.kind === 'bar' ? 620 : 420, 0.02); },
    whip(e) { const v = rand(0.92, 1.08); noise({ t: at(), a: 0.015, d: 0.08, g: 0.06, filter: { type: 'bandpass', f: 800 * v, f2: 1700 * v, q: 1.3 }, place: pan }); if (e.count) thud(0.09 + Math.min(e.count, 5) * 0.01, 170 * v, 0.1); },
    letgo() { noise({ t: at(), a: 0.02, d: 0.16, g: 0.08, filter: { type: 'bandpass', f: 1900, f2: 700, q: 1.2 }, place: pan }); },
    crash(e) { const bag = e.kind === 'bag', n = Math.min(e.count || 0, 6); thud((bag ? 0.26 : 0.17) + n * 0.01, bag ? 88 : 125, bag ? 0.28 : 0.18); if (bag) puff(0.16, 460, 0.2, 0.01); else knock(0.09, e.kind === 'bar' ? 480 : 300); },
    takeover() { for (const [i, n] of [0, 3, 7].entries()) tone(mtof(key() + 12 + n), { t: at(i * 0.05), d: 0.16, g: 0.035, a: 0.004, type: 'triangle', place: pan }); knock(0.05, 560, 0.15); },
    bow() { tone(560, { t: at(), f2: 280, d: 0.2, g: 0.035, type: 'triangle', place: pan }); knock(0.05, 340, 0.16); },
    // ---- the bear: fur, stuffing and wooden blocks
    curl() { puff(0.13, 480, 0.14); tone(150, { t: at(), f2: 230, d: 0.12, g: 0.06, place: pan }); },
    stick(e) { const n = Math.min(e.count || 1, 8); tone(240 + n * 35, { t: at(), f2: 330 + n * 45, d: 0.06, g: 0.07, place: pan }); puff(0.06, 900, 0.05); },
    bump() { thud(0.13, 140, 0.12); puff(0.07, 420, 0.08); },
    flop(e) { thud(0.24 + Math.min(e.count || 0, 6) * 0.012, 82, 0.28); puff(0.2, 360, 0.24, 0.01); },
    hugStart() { noise({ t: at(), a: 0.16, d: 0.14, g: 0.06, filter: { type: 'bandpass', f: 350, f2: 800, q: 0.8 }, place: pan }); },
    hug(e) { thud(0.18 + Math.min(e.count || 0, 6) * 0.012, 100, 0.2); puff(0.16, 560, 0.18); },
    shed() { puff(0.12, 950, 0.09); tone(330, { t: at(), f2: 190, d: 0.09, g: 0.06, place: pan }); },
    blocks(e) { const n = e.burst ? 5 : 3; for (let i = 0; i < n; i++) knock((e.burst ? 0.1 : 0.065) * rand(0.7, 1), rand(420, 800), i * 0.035); },
    // ---- the dog: a rubber ball, and a voice
    toss(e) { const v = rand(0.95, 1.05); noise({ t: at(), a: 0.01, d: 0.12, g: 0.09, filter: { type: 'bandpass', f: 700 * v, f2: 1900 * v, q: 1.1 }, place: pan }); tone(260 * v, { t: at(), f2: 420 + (e.streak || 0) * 50, d: 0.08, g: 0.06, place: pan }); },
    bonk(e) { const p = Math.min(6, e.power || 1), v = rand(0.96, 1.04); tone((330 - p * 22) * v, { t: at(), f2: (520 - p * 30) * v, d: 0.09, g: 0.15 + p * 0.01, a: 0.001, place: pan }); thud(0.12 + p * 0.025, (170 - p * 10) * v, 0.12 + p * 0.02); puff(0.08, 800, 0.05); },
    gooddog() { run([0, 4, 7, 12, 16], 0.07, 0.06, 0.9); woof(0.2, 1.1); woof(0.2, 1.25, 0.16); },
    missed() { tone(300, { t: at(), f2: 180, d: 0.1, g: 0.05, place: pan }); tone(260, { t: at(0.14), f2: 170, d: 0.08, g: 0.03, place: pan }); },
    pickBall() { tone(420, { t: at(), f2: 560, d: 0.07, g: 0.05, place: pan }); },
    bark(e) { woof(0.26, rand(0.94, 1.04)); if (e.count) thud(0.12, 130, 0.14, 0.02); },
    again() { tone(330, { t: at(), f2: 620, d: 0.1, g: 0.1, place: pan }); },
    // ---- the cat: hardly anything, and then a lot
    crouch() { noise({ t: at(), a: 0.12, d: 0.3, g: 0.045, filter: { f: 700, f2: 220 } }); tone(110, { t: at(), f2: 82, d: 0.5, a: 0.08, g: 0.06 }); },
    eyes(e) { bell(key() + PENTA[Math.min((e.n || 1) - 1, 7)], 0.05, 0, 0.5); if (e.full) bell(key() + 24, 0.03, 0.06, 0.7); },
    pounce() { noise({ t: at(), a: 0.02, d: 0.16, g: 0.12, filter: { type: 'bandpass', f: 600, f2: 2400, q: 1 } }); },
    claw(e) { const n = Math.min(e.n || 0, 8), v = 1 + n * 0.05; for (let i = 0; i < 3; i++) noise({ t: at(i * 0.014), a: 0.002, d: 0.06, g: 0.11, filter: { type: 'bandpass', f: (2900 - i * 500) * v, f2: 1100, q: 1.6 }, place: pan }); thud(0.12 + n * 0.02, 170 - n * 6, 0.12); if (e.last) { thud(0.24, 95, 0.26, 0.01); bell(key() + 12, 0.05, 0.02, 0.8); } },
    swipe() { noise({ t: at(), a: 0.004, d: 0.06, g: 0.06, filter: { type: 'bandpass', f: 3000, f2: 1300, q: 1.5 }, place: pan }); },
    zoomies() { for (let i = 0; i < 6; i++) knock(0.045, 380 + (i % 2) * 90, i * 0.045); },
    bat(e) { noise({ t: at(), a: 0.004, d: 0.06, g: 0.08, filter: { type: 'bandpass', f: 1500, q: 1 }, place: pan }); if (e.uid) thud(0.18, 190, 0.1); },
    smash(e) { thud(0.2 + Math.min(e.count || 0, 6) * 0.015, 110, 0.2); for (let i = 0; i < 5; i++) chink(0.018, rand(1900, 3600), i * 0.025, 0.14); },
    // ---- the rabbit: earth
    dive() { puff(0.2, 420, 0.16); rustle(0.07, 0.03, 5); tone(190, { t: at(), f2: 90, d: 0.16, g: 0.1 }); },
    ringed() { run([7, 12], 0.05, 0.07, 0.7); thud(0.12, 90, 0.2); },
    popOut(e) { thud(0.2 + Math.min(e.count || 0, 6) * 0.015, 120, 0.18); puff(0.22, 700, 0.16); tone(170, { t: at(), f2: 380, d: 0.1, g: 0.08, place: pan }); rustle(0.07, 0.05, 5); },
    collapse(e) { const n = Math.min(8, e.count || 0); thud(0.32, 62, 0.6); thud(0.22, 84, 0.4, 0.09); noise({ t: at(), a: 0.03, d: 0.5, g: 0.2, filter: { f: 700, f2: 150 } }); rustle(0.1, 0.1, 9); if (n > 2) bell(key() - 12, 0.08, 0.05, 1.2); },
    // ---- the parrot: on the beat it is a note of the tune, off it is only a noise
    squawk(e) {
      const n = Math.min(4, e.streak || 0), v = rand(0.97, 1.03);
      for (const c of [-14, 12]) tone((620 + n * 40) * v, { t: at(), f2: 380 * v, d: 0.11 + n * 0.015, g: (e.on ? 0.07 : 0.05) + n * 0.006, a: 0.004, type: 'sawtooth', cents: c, filter: { type: 'bandpass', f: 1500 + n * 160, f2: 900, q: 2 }, place: pan });
      if (e.on) { bell(key() + [0, 4, 7, 12, 16][n], 0.05 + n * 0.006, 0, 0.4); if (n >= 4) { thud(0.2, 100, 0.2); bell(key() + 24, 0.04, 0.03, 0.8); } }
      if (e.lost) tone(240, { t: at(0.08), f2: 170, d: 0.12, g: 0.05, type: 'triangle' });
    },
    learned() { bell(key() + 14, 0.035, 0, 0.5); bell(key() + 19, 0.035, 0.07, 0.6); },
    say() { for (const [i, f] of [540, 700, 460].entries()) tone(f, { t: at(i * 0.05), f2: f * 0.8, d: 0.05, g: 0.06, type: 'sawtooth', filter: { type: 'bandpass', f: 1400, q: 2.4 } }); },
    said(e) { thud(0.24 + Math.min(e.count || 0, 6) * 0.015, 92, 0.26); puff(0.18, 520, 0.18); },
    offbeat() { tone(210, { t: at(), f2: 165, d: 0.09, g: 0.035, type: 'triangle' }); },
    // ---- the iguana: a whip, and something that will not lie still
    swish() { noise({ t: at(), a: 0.02, d: 0.09, g: 0.045, filter: { type: 'bandpass', f: 600, f2: 1600, q: 1.2 } }); },
    crack(e) { const r = Math.min(5, e.run || 0), v = rand(0.96, 1.04); noise({ t: at(), a: 0.03, d: 0.05, g: 0.07, filter: { type: 'bandpass', f: 700, f2: 2600, q: 1.1 }, place: pan }); if (e.tips) { noise({ t: at(0.035), a: 0.001, d: 0.05, g: 0.26 + r * 0.012, filter: { type: 'highpass', f: 1700 * v }, place: pan }); thud(0.14 + r * 0.015, 190, 0.09, 0.035); bell(key() + PENTA[r], 0.045, 0.04, 0.4); } else if (e.count) thud(0.1, 160, 0.09, 0.03); },
    thunder() { thud(0.3, 70, 0.5); noise({ t: at(), a: 0.002, d: 0.3, g: 0.14, filter: { f: 1800, f2: 200 }, place: pan }); },
    dropTail() { tone(430, { t: at(), f2: 170, d: 0.1, g: 0.1, place: pan }); for (let i = 0; i < 4; i++) puff(0.05, 500, 0.04, 0.12 + i * 0.07); },
    tailBurst(e) { thud(0.28 + Math.min(e.count || 0, 6) * 0.015, 84, 0.34); puff(0.24, 760, 0.22); for (let i = 0; i < 4; i++) knock(0.05, rand(500, 900), 0.02 + i * 0.03); },
    grown() { run([0, 7, 12], 0.035, 0.05, 0.5); },
    // What stands about on the way.
    goOff(e) {
      if (e.kind === 'squeaky') { tone(900, { t: at(), f2: 1500, d: 0.09, g: 0.09, type: 'triangle', place: pan }); tone(1500, { t: at(0.11), f2: 820, d: 0.12, g: 0.08, type: 'triangle', place: pan }); }
      else if (e.kind === 'pot') { for (let i = 0; i < 6; i++) chink(0.03, rand(1300, 2600), i * 0.022, 0.12); thud(0.16, 130, 0.14); }
      else if (e.kind === 'chime') { for (let i = 0; i < 6; i++) bell(key() + 12 + PENTA[(i * 3) % 6], 0.035, i * 0.05, 1.3); }
      else if (e.kind === 'stone') { noise({ t: at(), a: 0.01, d: 0.4, g: 0.13, filter: { type: 'bandpass', f: 1100, f2: 300, q: 0.7 }, place: pan }); thud(0.18, 95, 0.24); }
      else { thud(0.2, 100, 0.2); puff(0.2, 600, 0.18); rustle(0.06, 0.03, 5); }
    },
    // ---- the way in. The warrior: wood in the air, and a cat that is hardly there
    hurl() { noise({ t: at(), a: 0.02, d: 0.16, g: 0.11, filter: { type: 'bandpass', f: 1900, f2: 600, q: 1.3 } }); tone(150, { t: at(), f2: 96, d: 0.1, g: 0.09 }); },
    planted() { thud(0.22, 130, 0.14); knock(0.13, 250); tone(118, { t: at(0.02), f2: 112, d: 0.3, g: 0.05, type: 'triangle', place: pan }); },
    spearBack() { noise({ t: at(), a: 0.05, d: 0.1, g: 0.05, filter: { type: 'bandpass', f: 700, f2: 1900, q: 1.3 }, place: pan }); knock(0.06, 330, 0.1); },
    jaguar(e) { if (e.ghost) return; const n = Math.min(e.chain || 0, 6); growl(0.17 + n * 0.012, 1 + n * 0.05); noise({ t: at(), a: 0.03, d: 0.2, g: 0.12, filter: { type: 'bandpass', f: 500, f2: 2100, q: 0.9 } }); },
    jaguarLand(e) { const n = Math.min(e.count || 0, 6), c = Math.min(e.chain || 0, 5); thud(0.26 + n * 0.015, 92, 0.28); for (let i = 0; i < 3; i++) noise({ t: at(i * 0.018), a: 0.002, d: 0.07, g: 0.1, filter: { type: 'bandpass', f: 2700 - i * 500, f2: 900, q: 1.5 }, place: pan }); if (n) bell(key() + PENTA[c + 1], 0.045, 0.03, 0.6); },
    catSwipe(e) { for (let i = 0; i < 3; i++) noise({ t: at(i * 0.014), a: 0.003, d: 0.06, g: 0.09, filter: { type: 'bandpass', f: 2600 - i * 450, f2: 1000, q: 1.5 } }); if (e.count) thud(0.13, 150, 0.13); },
    thornring() { for (let i = 0; i < 5; i++) knock(0.07, 230 + i * 24, i * 0.035); },
    // ---- the monk: nothing much, nothing much, and then all of it
    palm(e) { puff(0.045 + (e.count ? 0.03 : 0), 900, 0.035); if (e.count) tone(mtof(key() - 12 + PENTA[palmRun = (palmRun + 1) % 6]), { t: at(), d: 0.1, g: 0.028, a: 0.002, place: pan }); if (e.all) bell(key() + 7, 0.03, 0, 0.4); },
    brushed() { chink(0.02, 2600, 0, 0.1); puff(0.05, 1500, 0.05); },
    bloom() { bell(key() + 7, 0.045, 0, 0.8); bell(key() + 14, 0.025, 0.05, 0.8); },
    handsHigh() { noise({ t: at(), a: 0.14, d: 0.1, g: 0.05, filter: { type: 'bandpass', f: 400, f2: 1300, q: 1 } }); },
    handsJoin(e) { const n = Math.min(e.full || 0, 5); knock(0.16, 700); thud(0.2 + n * 0.02, 78, 0.5); bowl(key() - 12, 0.09 + n * 0.012, 0, 2.2); if (n) run([0, 7, 12, 16, 19].slice(0, n), 0.045, 0.05, 1.2); },
    letGo(e) { thud(e.full ? 0.2 : 0.09, e.full ? 110 : 160, e.full ? 0.2 : 0.1); if (e.full) puff(0.16, 800, 0.16); },
    rippling() { for (let i = 0; i < 3; i++) tone(520 - i * 60, { t: at(i * 0.06), f2: 720 - i * 60, d: 0.07, g: 0.025, place: pan }); },
    // ---- the modern person
    phoneUp() { tone(1250, { t: at(), d: 0.03, g: 0.02 }); tone(1660, { t: at(0.045), d: 0.03, g: 0.02 }); },
    inFocus() { tone(1980, { t: at(), d: 0.035, g: 0.035 }); tone(1980, { t: at(0.07), d: 0.05, g: 0.035 }); },
    photo() { noise({ t: at(), a: 0.03, d: 0.16, g: 0.07, filter: { type: 'bandpass', f: 1500, f2: 3200, q: 1.2 } }); },
    photoFall(e) { const n = Math.min(e.count || 0, 6); thud(0.28 + n * 0.015, 84, 0.32); chink(0.05, 1500, 0.01, 0.16); rustle(0.08, 0.03, 5); if (n > 1) bell(key() + PENTA[n], 0.04, 0.05, 0.7); },
    bulb() { noise({ t: at(), a: 0.001, d: 0.12, g: 0.12, filter: { type: 'highpass', f: 2600 } }); tone(3200, { t: at(), f2: 5200, d: 0.3, g: 0.012 }); },
    // ---- the giant: very large, and very gentle about it
    fist(e) { if (!e.small) noise({ t: at(), a: 0.12, d: 0.1, g: e.big ? 0.12 : 0.07, filter: { f: 260, f2: 700 }, place: pan }); },
    fistLand(e) { if (e.small) { thud(0.13, 105, 0.16); return; } thud(e.big ? 0.4 : 0.27, e.big ? 54 : 74, e.big ? 0.6 : 0.34); puff(e.big ? 0.26 : 0.15, 380, 0.2); if (e.big) { bowl(key() - 24, 0.1, 0.01, 1.6); bell(key() + 7, 0.05, 0.03, 0.9); } },
    giantSweep(e) { noise({ t: at(), a: 0.08, d: 0.3, g: 0.2, filter: { type: 'bandpass', f: 260, f2: 900, q: 0.8 } }); if (e.count) thud(0.28, 68, 0.4, 0.05); },
    aftershock() { noise({ t: at(), a: 0.04, d: 0.45, g: 0.13, filter: { f: 320, f2: 80 }, place: pan }); },
    // ---- the tiny star
    starDrop() { tone(1500, { t: at(), f2: 420, d: 0.22, g: 0.045, place: pan }); bell(key() + 19, 0.03, 0.05, 0.9); },
    starCollapse(e) { const n = Math.min(e.n || 0, 8); tone(120, { t: at(), f2: 520 + n * 60, d: 0.09, g: 0.06, a: 0.02, place: pan }); thud(0.3 + n * 0.016, 66, 0.55, 0.07); noise({ t: at(0.07), a: 0.004, d: 0.32, g: 0.14 + n * 0.012, filter: { f: 2600, f2: 180 }, place: pan }); if (n > 1) bell(key() + PENTA[n], 0.05, 0.1, 1.2); },
    blackhole() { tone(300, { t: at(), f2: 38, d: 0.7, g: 0.14, place: pan }); },
    thruster() { noise({ t: at(), a: 0.02, d: 0.24, g: 0.1, filter: { f: 1100, f2: 300 } }); },
    // ---- what the places do
    bounce() { tone(150, { t: at(), f2: 640, d: 0.2, g: 0.15, place: pan }); puff(0.08, 700, 0.08); },
    bounceLand() { thud(0.32, 74, 0.4); puff(0.2, 420, 0.2); },
    breathe(e) { noise({ t: at(), a: 0.7, d: 0.9, g: 0.09, filter: { type: 'bandpass', f: e.way > 0 ? 260 : 760, f2: e.way > 0 ? 820 : 220, q: 0.8 } }); },
    stoned() { for (let i = 0; i < 4; i++) noise({ t: at(i * 0.03), d: 0.05, g: 0.08, filter: { type: 'bandpass', f: 800 - i * 120, q: 1.6 }, place: pan }); thud(0.12, 120, 0.12, 0.06); },
    reflect() { chink(0.03, 2900, 0, 0.3); },
    kick() { thud(0.3, 88, 0.26); }, bowled() { thud(0.22, 110, 0.2); knock(0.08, 300); },
    splat() { puff(0.16, 460, 0.12); tone(300, { t: at(0.03), f2: 130, d: 0.12, g: 0.07, place: pan }); },
    count(e) { knock(0.16, 330 - (e.n || 0) * 30); bell(key() - 12 + (e.n || 0) * -2, 0.06, 0, 0.8); },
    drumbeat() { thud(0.15, 92, 0.24); }, gongRing() { bowl(key() - 24, 0.05, 0, 2); },
    // Standing still, it comes nearer; then there is only the one of you.
    meet() { bowl(key() - 12, 0.08, 0, 2.6); bell(key() + 7, 0.04, 0.2, 1.8); },
    letIn() { for (const [i, n] of [-24, -12, -5, 0, 4, 7, 11, 14].entries()) bowl(key() + n, 0.075 - i * 0.004, i * 0.16, 4); },
    ninelives() { run([0, 4, 7, 12, 16, 19], 0.07, 0.07, 1.4); },
    // ---- the way itself
    footstep() { thud(0.36, 58, 0.4); knock(0.1, 210, 0.02); puff(0.2, 360, 0.22, 0.02); },
    through() { noise({ t: at(), a: 0.03, d: 0.2, g: 0.08, filter: { type: 'bandpass', f: 500, f2: 1800, q: 1 } }); },
    thrown(e) { noise({ t: at(), a: 0.05, d: 0.24, g: e.uid ? 0.05 : 0.14, filter: { type: 'bandpass', f: 500, f2: 1700, q: 0.9 }, place: pan }); if (!e.uid) thud(0.18, 120, 0.2); },
    // The dream lends a hand.
    reaction() { run([4, 7, 11, 16], 0.05, 0.07, 1.2); },
    snap(e) { // a picture, or a thread
      if (e.sharp !== undefined) { knock(0.09, 1500); knock(0.07, 1050, 0.05); noise({ t: at(), d: 0.03, g: e.sharp ? 0.13 : 0.07, filter: { type: 'highpass', f: 3000 } }); if (e.sharp && e.count) bell(key() + PENTA[Math.min(e.count, 8)], 0.04, 0.07, 0.6); return; }
      noise({ t: at(), d: 0.04, g: 0.1, filter: { type: 'highpass', f: 2200 } }); tone(720, { t: at(), f2: 190, d: 0.16, g: 0.09, type: 'triangle' }); },
    zip() { noise({ t: at(), a: 0.05, d: 0.2, g: 0.1, filter: { type: 'bandpass', f: 600, f2: 3400, q: 1.6 } }); tone(260, { t: at(), f2: 620, d: 0.2, g: 0.06, a: 0.03, type: 'triangle' }); },
    burst() { thud(0.2, 170, 0.16); for (let i = 0; i < 6; i++) chink(0.022, rand(2600, 4600), i * 0.022, 0.12); },
    kill(e) { matter(MATERIAL[e.enemy], 0.13); thud(0.1, 130, 0.14); },
    spawn() { puff(0.05, 900, 0.08); },
    shoot() { tone(430, { t: at(), f2: 270, d: 0.09, g: 0.05, type: 'triangle', place: pan }); puff(0.04, 1500, 0.05); },
    strike(e) { thud(0.24, e.kind === 'line' ? 105 : 90, 0.24); if (e.kind === 'line') rustle(0.08, 0, 3); else puff(0.17, 380, 0.16); },
    dash() { noise({ t: at(), a: 0.03, d: 0.17, g: 0.13, filter: { type: 'bandpass', f: 900, f2: 380, q: 0.8 } }); },
    playerHit() { thud(0.34, 125, 0.26); puff(0.22, 520, 0.12); bell(key() + 1, 0.05, 0.03, 0.5); bell(key(), 0.05, 0.03, 0.5); },
    wink() { run([12, 7, 3, 0], 0.09, 0.24, 1.3); thud(0.2, 80, 0.5); },
    pickup() { run([7, 12], 0.07, 0.08, 0.5); },
    bead() { chink(0.03, 2100 + PENTA[beadRun = lastPlayed.bead > ctx.currentTime - 0.6 ? (beadRun + 1) % 8 : 0] * 95, 0, 0.16); },
    arenaStart() { thud(0.22, 85, 0.45); thud(0.14, 85, 0.4, 0.26); },
    arenaClear() { run([0, 7, 12], 0.08, 0.13, 1.2); },
    bridge() { rustle(0.09, 0, 9); tone(190, { t: at(), f2: 330, d: 0.4, a: 0.1, g: 0.035, type: 'triangle' }); },
    eliteStart() { thud(0.28, 72, 0.7); thud(0.2, 72, 0.6, 0.34); bell(key() - 12 + 1, 0.06, 0.1, 1.6); },
    eliteClear() { run([0, 4, 7, 12, 16], 0.08, 0.1, 1.3); },
    charmOffer() { rustle(0.1, 0, 5); rustle(0.08, 0.16, 4); },
    charm() { run([0, 4, 9], 0.07, 0.07, 0.9); puff(0.1, 800, 0.08); },
    fusion() { FX.pull({ count: 4 }); bell(key(), 0.09, 0.26, 1.8); bell(key() + 7, 0.08, 0.26, 1.8); bell(key() + 16, 0.07, 0.4, 1.8); thud(0.2, 95, 0.4, 0.26); },
    setBonus(e) { run(e.tier >= 4 ? [0, 4, 7, 11, 14] : [0, 7, 14], 0.07, 0.09, 1.2); },
    routeOffer() { knock(0.16, 240); knock(0.13, 210, 0.2); },
    route() { for (let i = 0; i < 7; i++) noise({ t: at(i * 0.06), d: 0.05, g: 0.05, filter: { type: 'bandpass', f: 380 + i * 40, q: 7 } }); knock(0.2, 170, 0.5); },
    shopOffer() { chink(0.05, 1250, 0, 0.9); chink(0.04, 1660, 0.16, 0.9); rustle(0.05, 0.1, 4); },
    buy() { chink(0.045, 2300, 0, 0.14); chink(0.045, 2700, 0.07, 0.14); chink(0.04, 2050, 0.13, 0.2); puff(0.12, 700, 0.09, 0.16); },
    encounter() { bell(key() - 5, 0.07, 0, 2); bell(key() + 2, 0.05, 0.4, 2); },
    encounterChosen() { rustle(0.08, 0, 4); bell(key(), 0.05, 0.12, 1.4); },
    chapter() { bell(key() - 12, 0.11, 0, 2.6); bell(key() - 5, 0.07, 0.3, 2.4); },
    rule(e) {
      if (e.id === 'tide') noise({ t: at(), a: 0.7, d: 1.4, g: 0.14, filter: { type: 'bandpass', f: 380, f2: 900, q: 0.6 } });
      else if (e.id === 'beat') { knock(0.12, 900); knock(0.09, 860, 0.1); knock(0.06, 820, 0.2); }
      else if (e.id === 'dark') { noise({ t: at(), a: 0.1, d: 0.6, g: 0.09, filter: { f: 900, f2: 160 } }); tone(170, { t: at(), f2: 82, d: 1.1, a: 0.1, g: 0.1 }); }
      else if (e.id === 'ink') { tone(520, { t: at(), f2: 210, d: 0.12, g: 0.1 }); tone(340, { t: at(0.13), f2: 130, d: 0.2, g: 0.1 }); }
      else if (e.id === 'page') { thud(0.32, 88, 0.36); puff(0.34, 900, 0.22); rustle(0.16, 0.02, 9); }
      else if (e.id === 'ice') {
        noise({ t: at(), a: 0.4, d: 1.2, g: 0.07, filter: { type: 'bandpass', f: 1300, f2: 2600, q: 0.8 } });
        for (let i = 0; i < 9; i++) bell(key() + 12 + pick(PENTA), 0.028, i * 0.13 + rand(0, 0.05), 0.9);
      } else if (e.id === 'keys') {
        // Two or three hammers under water, then the splash.
        for (const [i, n] of [0, 3, 8].entries()) tone(mtof(key() - 24 + n), { t: at(i * 0.02), a: 0.004, d: 1.1, g: 0.13, type: 'triangle', filter: { f: 900, f2: 200 } });
        noise({ t: at(0.03), a: 0.02, d: 0.4, g: 0.11, filter: { type: 'bandpass', f: 1500, f2: 420, q: 0.7 } });
      } else if (e.id === 'train') {
        noise({ t: at(), a: 0.25, d: 1.1, g: 0.3, filter: { f: 260, f2: 120 } });
        for (let i = 0; i < 5; i++) for (const gap of [0, 0.075]) { knock(0.15 - i * 0.015, 210, i * 0.23 + gap); chink(0.025, 1300, i * 0.23 + gap, 0.08); }
      } else if (e.id === 'cars') {
        for (const c of [-12, 10]) tone(118, { t: at(), f2: 74, d: 1, a: 0.12, g: 0.1, type: 'sawtooth', cents: c, filter: { f: 700, f2: 240 }, place: pan });
        noise({ t: at(), a: 0.18, d: 0.7, g: 0.16, filter: { type: 'bandpass', f: 1000, f2: 320, q: 0.7 }, place: pan });
      } else if (e.id === 'bolt') {
        noise({ t: at(), a: 0.001, d: 0.12, g: 0.26, filter: { type: 'highpass', f: 1500 } }); thud(0.36, 68, 0.9, 0.02);
        noise({ t: at(0.05), a: 0.05, d: 1.4, g: 0.2, filter: { f: 420, f2: 90 } });
      } else if (e.id === 'toll') {
        for (const [k, g, d] of [[0.5, 0.12, 3], [1, 0.12, 2.4], [1.19, 0.06, 1.8], [2.02, 0.05, 1.1], [2.97, 0.03, 0.6]]) tone(mtof(key() - 24) * k, { t: at(), d, g, a: 0.003 });
        thud(0.22, 90, 0.3);
      } else if (e.id === 'spray') { noise({ t: at(), a: 0.05, d: 1, g: 0.09, filter: { type: 'highpass', f: 2600 } }); for (let i = 0; i < 8; i++) puff(0.05, 2400, 0.04, i * 0.11); }
      else if (e.id === 'magnet') { for (const c of [0, 4]) tone(98, { t: at(), a: 0.05, d: 1.5, g: 0.09, type: 'sawtooth', cents: c * 3, filter: { f: 300, f2: 620, q: 3 } }); chink(0.07, 900, 0, 0.3); }
      else if (e.id === 'ebb') noise({ t: at(), a: 0.8, d: 1.8, g: 0.17, filter: { type: 'bandpass', f: 320, f2: 1100, q: 0.5 } });
      else if (e.id === 'sprout') { thud(0.24, 72, 0.5); for (let i = 0; i < 8; i++) knock(0.09, rand(180, 420), i * 0.045); }
      else if (e.id === 'glow') bowl(key() + 5, 0.07, 0, 2.2);
      else if (e.id === 'tear') { rustle(0.2, 0, 14); noise({ t: at(), a: 0.02, d: 0.7, g: 0.2, filter: { type: 'bandpass', f: 900, f2: 3400, q: 0.8 } }); }
      else if (e.id === 'masks') run([0, 3, 6, 9], 0.05, 0.07, 0.6);
      else if (e.id === 'facets') for (let i = 0; i < 6; i++) chink(0.02, 1500 + i * 260, i * 0.07, 0.2);
      else if (e.id === 'bloom') { for (const [i, n] of [0, 7, 11, 16, 21].entries()) bell(key() + n, 0.035, i * 0.05, 1.6); noise({ t: at(), a: 0.3, d: 0.8, g: 0.09, filter: { type: 'bandpass', f: 500, f2: 3200, q: 1.2 } }); }
      else if (e.id === 'skip') { noise({ t: at(), a: 0.001, d: 0.3, g: 0.13, filter: { type: 'highpass', f: 1800 } }); for (let i = 0; i < 4; i++) tone(1040, { t: at(i * 0.09), d: 0.04, g: 0.03, type: 'square', filter: { f: 2000 } }); }
      else if (e.id === 'flow') { noise({ t: at(), a: 0.5, d: 1.6, g: 0.16, filter: { type: 'bandpass', f: 460, f2: 1100, q: 0.6 } }); for (let i = 0; i < 5; i++) tone(rand(300, 520), { t: at(0.2 + i * 0.16), f2: rand(620, 900), d: 0.07, g: 0.025 }); }
      else if (e.id === 'whirl') noise({ t: at(), a: 0.5, d: 1.1, g: 0.1, filter: { type: 'bandpass', f: 520, f2: 1500, q: 1.4 } });
      else if (e.id === 'feet') thud(0.14, 60, 0.3);
      else tone(78, { t: at(), f2: 104, d: 1.5, a: 0.6, g: 0.14 });
    },
    soaked() { puff(0.07, 1900, 0.09); }, magnet() { chink(0.1, 640, 0, 0.5); thud(0.22, 110, 0.3); }, clang() { for (const f of [410, 677, 1130, 1712]) chink(0.05, f, rand(0, 0.03), 0.9); thud(0.34, 70, 0.6); },
    ebbing() { noise({ t: at(), a: 0.5, d: 1.5, g: 0.09, filter: { type: 'bandpass', f: 1200, f2: 380, q: 0.6 } }); }, burstRoots() { thud(0.3, 66, 0.5); for (let i = 0; i < 6; i++) knock(0.1, rand(150, 340), i * 0.03); },
    lampLit(e) { bell(key() + [0, 4, 7, 11, 14][Math.min(4, (e.n || 1) - 1)], 0.09, 0, 1.8); bell(key() + 12, 0.03, 0.06, 1.4); }, tearing() { noise({ t: at(), a: 0.01, d: 0.4, g: 0.16, filter: { type: 'bandpass', f: 1400, f2: 4200, q: 0.9 } }); },
    fellThrough() { tone(620, { t: at(), f2: 120, d: 0.7, g: 0.07, type: 'triangle', place: pan }); }, skipped() { noise({ t: at(), a: 0.001, d: 0.09, g: 0.1, filter: { type: 'highpass', f: 2400 } }); knock(0.1, 700, 0.03); },
    // Somebody gets up, a long way inside, and comes a little nearer.
    stir() { for (let i = 0; i < 5; i++) thud(0.07 + i * 0.022, 92 + (i & 1) * 9, 0.16, at(0.15 + i * 0.36)); bell(key(), 0.035, 0.1, 1.6); bell(key() + 7, 0.03, 0.5, 1.6); },
    doorbell() { bell(key() + 16, 0.09, 0, 1.5); bell(key() + 12, 0.09, 0.32, 1.9); },
    bossSpawn() { thud(0.32, 66, 1.1); bell(key() - 24, 0.12, 0, 3); bell(key() - 17, 0.07, 0.35, 2.6); },
    bossPhase() { thud(0.3, 74, 0.8); rustle(0.1, 0.05, 6); bell(key() - 11, 0.07, 0.1, 2); },
    spotlit() { noise({ t: at(), a: 0.02, d: 0.7, g: 0.05, filter: { type: 'highpass', f: 4200 } }); run([12, 16, 19, 24], 0.055, 0.045, 1.1); },
    // The lullaby's first notes, once the guardian has finished falling.
    keepsake(e) { run(e.level > 1 ? [4, 7, 12] : [0, 4, 7, 12], 0.06, 0.12, 1.3); rustle(0.06, 0, 3); },
    ring() { helper('bell', 1.1, () => { const m = key() - 5 + pick([0, 0, 5, 7]); bell(m, 0.034, 0, 1.3); bell(m + 12, 0.009, 0.01, 0.7); }); },
    helperHit(e) { const s = HELPERS[e.kind]; if (s) helper(e.kind, s.gap, s.play); },
    pinBurst() { helper('burst', 0.5, () => { puff(0.05, 900, 0.09); for (let i = 0; i < 4; i++) chink(0.007, rand(2300, 3400), i * 0.03 + rand(0, 0.015), 0.07); }); },
    memory() { for (const [i, n] of [7, 4, 7, 9, 7].entries()) bell(key() + n, 0.07, 1.7 + [0, 0.5, 1, 1.5, 2.5][i], 2.2); },
    whistle() { whistle(0.11, 0.9); },
    fullSwing() { bell(key() + 7, 0.05, 0, 0.5); },
    trick(e) { bell(key() + [0, 4, 7, 12][e.n || 0] + 12, 0.09, 0, 1.1); },
    stagger() { chink(0.07, 1200, 0, 0.8); thud(0.32, 84, 0.5); run([0, 7, 12, 16], 0.07, 0.07, 1.2); },
    bossKill() { thud(0.34, 90, 0.9); rustle(0.14, 0.1, 10); run([0, 4, 7, 12, 16, 19], 0.08, 0.16, 2); },
    win() { bell(key() + 12, 0.08, 0, 3); },
    lose() { run([7, 3, 0, -5], 0.09, 0.34, 2); },
  };
  // Keepsakes never stop, so each has its own shortest gap, and grows quieter while it is busy.
  const HELPERS = {
    scissors: { gap: 0.28, play: () => { const f = rand(1500, 1900); chink(0.011, f, 0, 0.05); chink(0.009, f * 1.18, 0.055, 0.05); } },
    bird: { gap: 0.3, play: () => { knock(0.035, rand(700, 860)); tone(rand(1500, 1750), { t: at(0.03), f2: 2050, d: 0.06, g: 0.01, place: pan }); } },
    boat: { gap: 0.35, play: () => { puff(0.05, 1100, 0.07); rustle(0.022, 0.01, 2); } },
    flame: { gap: 0.6, play: () => noise({ t: at(), a: 0.05, d: 0.2, g: 0.022, filter: { type: 'bandpass', f: 900, f2: 420, q: 0.6 }, place: pan }) },
    pins: { gap: 0.35, play: () => chink(0.009, rand(2200, 2900), 0, 0.06) },
    spool: { gap: 0.3, play: () => { knock(0.03, rand(300, 380)); knock(0.02, rand(260, 320), 0.05); } },
    pinwheel: { gap: 0.4, play: () => noise({ t: at(), a: 0.02, d: 0.09, g: 0.03, filter: { type: 'bandpass', f: rand(1700, 2400), q: 1.8 }, place: pan }) },
    web: { gap: 0.5, play: () => tone(rand(820, 980), { t: at(), f2: 620, d: 0.09, g: 0.014, type: 'triangle', place: pan }) },
    honey: { gap: 0.6, play: () => tone(rand(170, 210), { t: at(), f2: 120, d: 0.13, g: 0.045, place: pan }) },
    mouse: { gap: 0.3, play: () => { tone(rand(1900, 2300), { t: at(), f2: 2700, d: 0.04, g: 0.01, place: pan }); puff(0.05, 800, 0.08); } },
    dart: { gap: 0.25, play: () => rustle(0.03, 0, 2) },
    star: { gap: 0.35, play: () => bell(key() + 12 + pick(PENTA), 0.012, 0, 0.5) },
    moth: { gap: 0.4, play: () => noise({ t: at(), a: 0.01, d: 0.05, g: 0.025, filter: { type: 'bandpass', f: rand(2600, 3400), q: 1.4 }, place: pan }) },
    wax: { gap: 0.4, play: () => noise({ t: at(), a: 0.005, d: 0.16, g: 0.03, filter: { type: 'bandpass', f: 1500, f2: 500, q: 0.8 }, place: pan }) },
    ball: { gap: 0.3, play: () => { thud(0.07, rand(140, 170), 0.09); knock(0.03, 420); } },
    cannon: { gap: 0.3, play: () => { thud(0.07, rand(140, 170), 0.09); knock(0.03, 420); } },
    machine: { gap: 0.3, play: () => { for (let i = 0; i < 4; i++) knock(0.016, rand(900, 1100), i * 0.045); } },
    seam: { gap: 0.4, play: () => { rustle(0.04, 0, 3); thud(0.05, 150, 0.08); } },
    gale: { gap: 0.4, play: () => noise({ t: at(), a: 0.06, d: 0.25, g: 0.04, filter: { type: 'bandpass', f: 700, f2: 1600, q: 0.7 }, place: pan }) },
    flag: { gap: 0.7, play: () => { puff(0.035, 700, 0.09); puff(0.025, 900, 0.07); } },
    domino: { gap: 0.12, play: () => knock(0.035, rand(620, 780)) },
    top: { gap: 0.3, play: () => { knock(0.03, 520); tone(rand(300, 340), { t: at(0.02), f2: 300, d: 0.16, g: 0.014, place: pan }); } },
    mirror: { gap: 0.5, play: () => bell(key() + 19, 0.008, 0, 0.35) },
    ember: { gap: 0.6, play: () => noise({ t: at(), a: 0.02, d: 0.16, g: 0.024, filter: { type: 'bandpass', f: 1300, f2: 600, q: 0.7 }, place: pan }) },
    icicle: { gap: 0.14, play: () => { chink(0.014, rand(2300, 3200), 0, 0.18); knock(0.03, 640); } },
    skate: { gap: 0.24, play: () => noise({ t: at(), a: 0.02, d: 0.1, g: 0.03, filter: { type: 'bandpass', f: rand(2600, 3300), f2: 1900, q: 2 }, place: pan }) },
    sled: { gap: 0.3, play: () => { knock(0.05, rand(280, 340)); puff(0.06, 520, 0.1); } },
    mitten: { gap: 0.3, play: () => { puff(0.13, 560, 0.07); thud(0.07, 170, 0.08); } },
    frost: { gap: 0.4, play: () => { for (let i = 0; i < 3; i++) chink(0.007, rand(3000, 4400), i * 0.05, 0.12); } },
    counter: { gap: 0.4, play: () => { thud(0.13, 88, 0.2); chink(0.012, 640, 0.03, 0.12); } },
    ribbon: { gap: 0.3, play: () => noise({ t: at(), a: 0.01, d: 0.09, g: 0.035, filter: { type: 'highpass', f: 2200 }, place: pan }) },
    trapdoor: { gap: 0.4, play: () => { knock(0.05, 210); knock(0.035, 180, 0.07); } },
    cub: { gap: 0.3, play: () => { puff(0.05, 330, 0.08); } },
    marble: { gap: 0.16, play: () => chink(0.01, rand(1700, 2300), 0, 0.04) },
    pillow: { gap: 0.3, play: () => { puff(0.09, 380, 0.12); rustle(0.02, 0.03, 2); } },
    snore: { gap: 0.8, play: () => noise({ t: at(), a: 0.12, d: 0.3, g: 0.035, filter: { type: 'bandpass', f: 170, f2: 260, q: 3 }, place: pan }) },
  };
  const soil = () => { puff(0.05, 480, 0.08); rustle(0.018, 0.01, 2); }, tick = () => tone(rand(2500, 2900), { t: at(), d: 0.03, g: 0.008, type: 'triangle', place: pan });
  Object.assign(HELPERS, {
    bone: { gap: 0.3, play: () => { knock(0.04, rand(640, 760)); soil(); } }, lead: { gap: 0.3, play: () => noise({ t: at(), a: 0.002, d: 0.05, g: 0.045, filter: { type: 'highpass', f: 1800 }, place: pan }) },
    slipper: { gap: 0.25, play: () => { puff(0.08, 620, 0.05); knock(0.02, 300, 0.01); } }, sprinkler: { gap: 0.35, play: () => { for (let i = 0; i < 4; i++) noise({ t: at(i * 0.05), d: 0.03, g: 0.022, filter: { type: 'bandpass', f: 3000, q: 1.2 }, place: pan }); } },
    paper: { gap: 0.3, play: () => { puff(0.07, 760, 0.07); rustle(0.03, 0, 2); } }, wool: { gap: 0.35, play: () => puff(0.06, 520, 0.09) }, strand: { gap: 0.6, play: () => tone(rand(420, 500), { t: at(), f2: 340, d: 0.06, g: 0.012, type: 'triangle', place: pan }) },
    feather: { gap: 0.5, play: () => { bell(key() + 19, 0.008, 0, 0.3); puff(0.03, 1200, 0.06); } }, saucer: { gap: 0.25, play: () => chink(0.014, rand(1700, 2100), 0, 0.16) }, fish: { gap: 0.3, play: () => { tick(); knock(0.03, 820); } },
    sun: { gap: 0.8, play: () => bell(key() + 7, 0.007, 0, 0.6) }, carrot: { gap: 0.14, play: () => { knock(0.035, rand(480, 600)); soil(); } }, seed: { gap: 0.25, play: () => noise({ t: at(), a: 0.02, d: 0.06, g: 0.018, filter: { type: 'bandpass', f: 3200, q: 1.4 }, place: pan }) },
    clover: { gap: 0.3, play: () => { puff(0.06, 700, 0.08); bell(key() + 12, 0.009, 0, 0.4); } }, kitten: { gap: 0.25, play: () => { puff(0.05, 640, 0.05); tone(rand(700, 800), { t: at(), f2: 980, d: 0.04, g: 0.01, place: pan }); } }, bramble: { gap: 0.5, play: () => rustle(0.026, 0, 3) },
    husk: { gap: 0.2, play: () => knock(0.028, rand(900, 1200)) }, perch: { gap: 0.3, play: () => { knock(0.05, 360); chink(0.007, 1500, 0.01, 0.1); } }, quill: { gap: 0.25, play: () => noise({ t: at(), a: 0.004, d: 0.05, g: 0.03, filter: { type: 'bandpass', f: 2400, q: 1.2 }, place: pan }) },
    cuckoo: { gap: 0.5, play: () => { for (const [i, n] of [7, 3].entries()) tone(mtof(key() + n), { t: at(i * 0.13), d: 0.1, g: 0.03, a: 0.01, place: pan }); } }, note: { gap: 0.4, play: () => { for (const n of [0, 6]) tone(mtof(key() - 12 + n), { t: at(), d: 0.2, g: 0.022, a: 0.01, type: 'sawtooth', filter: { type: 'bandpass', f: 1200, q: 3 }, place: pan }); } },
    cricket: { gap: 0.3, play: () => { for (let i = 0; i < 3; i++) tone(3300, { t: at(i * 0.03), d: 0.018, g: 0.008, place: pan }); } }, lampspot: { gap: 0.7, play: () => noise({ t: at(), a: 0.02, d: 0.16, g: 0.022, filter: { type: 'bandpass', f: 1400, f2: 700, q: 0.8 }, place: pan }) }, cactus: { gap: 0.4, play: () => puff(0.05, 900, 0.05) }, spine: { gap: 0.18, play: tick },
    tongue: { gap: 0.3, play: () => { tone(260, { t: at(), f2: 620, d: 0.06, g: 0.05, place: pan }); puff(0.05, 900, 0.03, 0.03); } }, sand: { gap: 0.5, play: () => noise({ t: at(), a: 0.05, d: 0.2, g: 0.03, filter: { type: 'bandpass', f: 2000, f2: 1300, q: 0.8 }, place: pan }) },
  });
  Object.assign(HELPERS, {
    fireember: { gap: 0.3, play: () => { noise({ t: at(), a: 0.004, d: 0.07, g: 0.035, filter: { type: 'bandpass', f: 1500, f2: 600, q: 0.9 }, place: pan }); tick(); } }, totemspark: { gap: 0.3, play: () => { knock(0.03, 460); puff(0.04, 1300, 0.05); } },
    smoke: { gap: 0.4, play: () => puff(0.06, 520, 0.12) }, drumbeat: { gap: 0.4, play: () => thud(0.08, 120, 0.12) }, bead: { gap: 0.2, play: () => knock(0.03, rand(900, 1200)) }, incense: { gap: 0.6, play: () => puff(0.03, 1100, 0.12) },
    koi: { gap: 0.35, play: () => tone(rand(380, 460), { t: at(), f2: 700, d: 0.05, g: 0.025, place: pan }) }, soundwave: { gap: 0.4, play: () => { for (const n of [0, 7]) tone(mtof(key() - 24 + n), { t: at(), d: 0.12, g: 0.03, type: 'square', filter: { f: 700 }, place: pan }); } },
    message: { gap: 0.3, play: () => { tone(1040, { t: at(), d: 0.03, g: 0.018, place: pan }); tone(1380, { t: at(0.05), d: 0.04, g: 0.018, place: pan }); } }, coffee: { gap: 0.5, play: () => noise({ t: at(), a: 0.02, d: 0.16, g: 0.03, filter: { type: 'highpass', f: 2600 }, place: pan }) },
    scooter: { gap: 0.4, play: () => { thud(0.09, 150, 0.1); chink(0.01, 2400, 0.02, 0.1); } }, moonbeam: { gap: 0.8, play: () => bell(key() + 14, 0.008, 0, 0.8) }, blanketwave: { gap: 0.4, play: () => puff(0.08, 420, 0.14) },
    whisper: { gap: 0.5, play: () => noise({ t: at(), a: 0.04, d: 0.12, g: 0.03, filter: { type: 'bandpass', f: 2300, f2: 1500, q: 2.4 }, place: pan }) }, satellite: { gap: 0.5, play: () => tone(1700, { t: at(), d: 0.04, g: 0.014, place: pan }) },
    blankflag: { gap: 0.7, play: () => puff(0.04, 700, 0.1) }, rover: { gap: 0.4, play: () => { knock(0.04, 520); tone(820, { t: at(0.04), f2: 1100, d: 0.05, g: 0.014, place: pan }); } }, comet: { gap: 0.4, play: () => { thud(0.1, 110, 0.14); chink(0.01, 3000, 0, 0.2); } }, cometfire: { gap: 0.6, play: () => puff(0.04, 900, 0.1) },
  });
  let palmRun = 0;
  // A metal bowl, stroked: two notes so close together that they beat.
  function bowl(m, g, delay = 0, d = 2) { const f = mtof(m); for (const c of [-5, 6]) tone(f, { t: at(delay), a: 0.03, d, g: g * 0.55, cents: c }); tone(f * 2.76, { t: at(delay), a: 0.01, d: d * 0.5, g: g * 0.16 }); tone(f * 5.2, { t: at(delay), a: 0.004, d: d * 0.2, g: g * 0.05 }); }
  function growl(g, v = 1) { for (const c of [-16, 14]) tone(128 * v, { t: at(), f2: 74 * v, d: 0.24, a: 0.02, g: g * 0.6, type: 'sawtooth', cents: c, filter: { type: 'bandpass', f: 620 * v, f2: 300, q: 1.4 }, place: pan }); noise({ t: at(), a: 0.02, d: 0.18, g: g * 0.4, filter: { type: 'bandpass', f: 480, q: 1.6 }, place: pan }); }
  const busy = {};
  let softly = 1; // scales every effect voice while a helper is playing
  function helper(kind, gap, sound) {
    const now = ctx.currentTime, b = (busy[kind] ??= { last: -9, wait: 0, tired: 0 }), since = now - b.last;
    if (since < b.wait || fxVoices > FX_VOICES * 0.6) return; // the needle and the warnings come first
    b.tired = Math.max(0, b.tired - since / 5) + 0.16;
    b.last = now; b.wait = gap * rand(0.8, 1.5);
    softly = 1 - 0.6 * Math.min(1, b.tired);
    sound();
    softly = 1;
  }
  // Tin whistle: two reeds a rough third apart, swelling and falling off at the end.
  function whistle(g, d = 0.7) {
    for (const f of [622, 746]) tone(f * 0.97, { t: at(), f2: f, glide: 0.12, a: 0.09, d, g, type: 'triangle', cents: rand(-6, 6), filter: { type: 'bandpass', f: 900, q: 0.9 } });
    noise({ t: at(), a: 0.05, d: d * 0.8, g: g * 0.35, filter: { type: 'bandpass', f: 1900, q: 1.2 } });
  }
  // One bark: a bend down through a throat, and a breath after it.
  function woof(g, v = 1, delay = 0) {
    for (const c of [-10, 9]) tone(360 * v, { t: at(delay), f2: 165 * v, glide: 0.09, d: 0.13, a: 0.006, g: g * 0.55, type: 'sawtooth', cents: c, filter: { type: 'bandpass', f: 950 * v, f2: 520 * v, q: 1.1 }, place: pan });
    noise({ t: at(delay), a: 0.004, d: 0.07, g: g * 0.4, filter: { type: 'bandpass', f: 1200, q: 0.8 }, place: pan }); thud(g * 0.6, 150 * v, 0.1, delay);
  }
  // What is heard when a dream's rule is about to act.
  const WARNINGS = {
    magnet() { for (let i = 0; i < 4; i++) tone(520, { t: at(i * 0.22), d: 0.09, g: 0.035, type: 'square', filter: { type: 'bandpass', f: 1100, q: 2 } }); }, ebb() { noise({ t: at(), a: 0.7, d: 0.9, g: 0.08, filter: { type: 'bandpass', f: 260, f2: 520, q: 0.7 } }); },
    spray() { for (let i = 0; i < 5; i++) knock(0.03, 1500, i * 0.09); }, sprout() { for (let i = 0; i < 6; i++) knock(0.05 + i * 0.008, rand(120, 200), i * 0.13); }, tear() { for (let i = 0; i < 3; i++) rustle(0.06, i * 0.26, 4); },
    bloom() { tone(mtof(key()), { t: at(), f2: mtof(key() + 12), a: 0.3, d: 0.8, g: 0.045 }); for (const n of [0, 5, 12]) bell(key() + n, 0.03, n * 0.03, 0.9); }, facets() { for (let i = 0; i < 4; i++) chink(0.014, 2400 - i * 200, i * 0.1, 0.12); },
    masks() { for (let i = 0; i < 5; i++) knock(0.05, 340 + (i % 2) * 90, i * 0.09); }, skip() { for (let i = 0; i < 3; i++) noise({ t: at(i * 0.16), a: 0.001, d: 0.05, g: 0.07, filter: { type: 'highpass', f: 2600 } }); },
    gaze() { for (const n of [0, 1]) tone(mtof(key() - 12 + n), { t: at(), a: 0.4, d: 0.8, g: 0.05 }); noise({ t: at(), a: 0.3, d: 0.3, g: 0.05, filter: { type: 'bandpass', f: 700, q: 3 } }); },
    ball() { thud(0.16, 80, 0.3); thud(0.1, 80, 0.3, 0.28); }, turn() { for (let i = 0; i < 6; i++) noise({ t: at(i * 0.08), d: 0.05, g: 0.06, filter: { type: 'bandpass', f: 300 + i * 30, q: 6 } }); },
    drip() { for (let i = 0; i < 3; i++) tone(700 - i * 120, { t: at(i * 0.13), f2: 380 - i * 60, d: 0.08, g: 0.05 }); },
    cars() { for (const d of [0, 0.2]) for (const f of [392, 494]) tone(f, { t: at(d), a: 0.01, d: 0.12, g: 0.05, type: 'square', filter: { type: 'bandpass', f: 900, q: 0.9 } }); },
    bolt() { noise({ t: at(), a: 0.3, d: 0.9, g: 0.12, filter: { f: 260, f2: 90 } }); for (let i = 0; i < 5; i++) chink(0.008, rand(3000, 4600), i * 0.11, 0.05); },
    toll() { for (let i = 0; i < 3; i++) tone(300, { t: at(i * 0.22), f2: 240, d: 0.12, g: 0.03, type: 'triangle', filter: { type: 'bandpass', f: 600, q: 5 } }); },
    feet() { thud(0.16, 62, 0.24); thud(0.2, 62, 0.24, 0.42); },
    flow() { noise({ t: at(), a: 0.5, d: 0.7, g: 0.08, filter: { type: 'bandpass', f: 400, f2: 800, q: 0.7 } }); },
    page() { rustle(0.1, 0, 12); noise({ t: at(), a: 0.6, d: 0.7, g: 0.08, filter: { type: 'bandpass', f: 500, f2: 1500, q: 0.6 } }); },
    ice() { for (const [i, n] of [12, 19, 16].entries()) bell(key() + n, 0.03, i * 0.14, 0.8); },
    keys() { for (const [i, n] of [0, 3, 8].entries()) bell(key() - 12 + n, 0.05, i * 0.13, 0.9); },
    train() {
      if (!(lastPlayed.whistle > ctx.currentTime - 1)) whistle(0.07); // the Stationmaster may have just blown his own
      for (let i = 0; i < 6; i++) chink(0.035, i % 2 ? 1050 : 1250, i * 0.24, 0.2);
    },
  };
  let beadRun = 0;

  const byHelper = (events, i) => { for (let k = i + 1; k < i + 4 && k < events.length; k++) if (events[k].type === 'helperHit' && events[k].x === events[i].x && events[k].z === events[i].z) return true; return false; };
  function play(e, state) {
    const fn = FX[e.type];
    if (!fn) return;
    const now = ctx.currentTime;
    if (now - (lastPlayed[e.type] ?? -9) < (GAPS[e.type] ?? 0.02)) return;
    const x = Number.isFinite(e.x) && state?.player ? (e.x - state.player.x) / 26 : 0;
    pan = Math.max(-0.6, Math.min(0.6, x));
    fn(e);
    lastPlayed[e.type] = now;
    pan = 0;
  }

  // The menu: wood, cloth and paper, and one lamp.
  const MENU = {
    move() { knock(0.035, rand(560, 640)); },
    pick() { puff(0.1, 800, 0.08); knock(0.06, 430, 0.03); },
    page() { rustle(0.08, 0, 4); },
    hop() { puff(0.08, 620, 0.07); thud(0.09, 150, 0.12, 0.3); },
    no() { thud(0.08, 170, 0.09); thud(0.07, 130, 0.12, 0.09); },
    lamp() { chink(0.05, 1500, 0, 0.12); knock(0.12, 320, 0.02); bell(key() + 12, 0.05, 0.12, 2.2); bell(key() + 19, 0.04, 0.34, 2.2); },
    leave() { knock(0.07, 420); knock(0.07, 470, 0.14); noise({ t: at(0.32), a: 0.05, d: 0.3, g: 0.11, filter: { type: 'bandpass', f: 1100, f2: 320, q: 0.8 } }); chink(0.05, 1400, 0.52, 0.1); knock(0.1, 300, 0.54); },
  };

  // ------------------------------------------------------------------ music
  let score = SCORES.menu, scoreId = 'menu';
  let depth = 0, step = 0, nextTime = 0, phrases = null, want = null, way = null, hard = false, struck = false, caught = false, stutter = 0, nextStutter = 0, lastNote = null, pad = null;

  const degree = (deg, octave = 0) => {
    const n = score.scale.length;
    return score.root + 12 * (octave + Math.floor(deg / n)) + score.scale[((deg % n) + n) % n];
  };
  const INSTRUMENTS = {
    // A comb tooth, never quite in tune.
    box(m, t, g) {
      const f = mtof(m), cents = rand(-9, 9);
      tone(f, { t, d: 1.5, g: g * 0.9, a: 0.002, cents, dest: song });
      tone(f * 2, { t, d: 0.6, g: g * 0.22, a: 0.002, cents: cents + 5, dest: song });
      tone(f * 5.42, { t, d: 0.09, g: g * 0.1, a: 0.001, dest: song });
    },
    piano(m, t, g) {
      const f = mtof(m);
      tone(f, { t, d: 1.7, g, a: 0.012, type: 'triangle', cents: rand(-3, 3), filter: { f: Math.min(2400, f * 4), f2: f * 1.2 }, dest: song });
      tone(f * 2.003, { t, d: 0.7, g: g * 0.16, a: 0.01, dest: song });
      noise({ t, d: 0.03, g: g * 0.14, filter: { f: 700 }, dest: song });
    },
    glass(m, t, g) {
      const f = mtof(m);
      tone(f, { t, d: 2.4, g: g * 0.8, a: 0.09, cents: -4, dest: song });
      tone(f * 1.003, { t, d: 2.4, g: g * 0.5, a: 0.12, cents: 6, dest: song });
    },
    // A dry stem pressed flat: almost no ring, and a tick of paper.
    pluck(m, t, g) {
      const f = mtof(m);
      tone(f, { t, d: 0.34, g: g * 1.25, a: 0.002, type: 'triangle', cents: rand(-6, 6), filter: { f: f * 5, f2: f * 1.1 }, dest: song });
      tone(f * 3.01, { t, d: 0.07, g: g * 0.25, a: 0.001, dest: song });
      noise({ t, d: 0.025, g: g * 0.5, filter: { type: 'bandpass', f: 2600, q: 0.8 }, dest: song });
    },
    ice(m, t, g) {
      const f = mtof(m);
      tone(f, { t, d: 2.6, g: g * 0.7, a: 0.004, cents: rand(-5, 5), dest: song });
      tone(f * 2.76, { t, d: 1.1, g: g * 0.2, a: 0.003, dest: song });
      tone(f * 4.07, { t, d: 0.45, g: g * 0.1, a: 0.002, dest: song });
    },
    // Hammers under water: the pitch settles late and the top never arrives.
    sunk(m, t, g) {
      const f = mtof(m);
      tone(f * 1.012, { t, f2: f, glide: 0.5, d: 2.6, g: g * 1.3, a: 0.02, type: 'triangle', filter: { f: 620, f2: 240 }, dest: song });
      tone(f * 0.994, { t, d: 2.8, g: g * 0.5, a: 0.14, dest: song });
    },
    // A tune from the far end of the platform.
    far(m, t, g) {
      const f = mtof(m);
      for (const c of [-9, 8]) tone(f, { t, d: 0.95, g: g * 0.75, a: 0.09, type: 'sawtooth', cents: c, filter: { type: 'bandpass', f: 950, q: 1.1 }, dest: song });
    },
    clarinet(m, t, g) {
      const f = mtof(m);
      tone(f * 0.985, { t, f2: f, glide: 0.06, d: 1.05, g: g * 0.6, a: 0.06, type: 'square', cents: rand(-5, 5), filter: { f: Math.min(1900, f * 2.6), f2: f * 1.5 }, dest: song });
      tone(f, { t, d: 1.1, g: g * 0.5, a: 0.05, dest: song });
    },
    // Two old violins that never quite agree.
    violin(m, t, g) {
      for (const c of [-11, 9]) tone(mtof(m), { t, d: 1.1, g: g * 0.42, a: 0.14, type: 'sawtooth', cents: c, filter: { f: 1700, f2: 1000 }, dest: song });
    },
    pizz(m, t, g) {
      const f = mtof(m);
      tone(f, { t, d: 0.4, g: g * 1.4, a: 0.004, type: 'triangle', filter: { f: f * 5, f2: f * 1.3 }, dest: song });
    },
    reed(m, t, g) {
      tone(mtof(m), { t, d: 1.2, g: g * 0.5, a: 0.07, type: 'sawtooth', filter: { f: 1100, f2: 600 }, dest: song });
      tone(mtof(m), { t, d: 1.2, g: g * 0.5, a: 0.07, cents: 8, dest: song });
    },
  };

  // What only the band plays: shorter, brighter, and made to sit on a beat.
  Object.assign(INSTRUMENTS, {
    rhodes(m, t, g, long) {
      const f = mtof(m), d = long ? 1.3 : 0.42, place = (m % 5 - 2) * 0.12;
      tone(f, { t, d, g: g * 1.05, a: 0.004, cents: rand(-4, 4), dest: song, place });
      tone(f * 2, { t, d: d * 0.6, g: g * 0.22, a: 0.004, type: 'triangle', dest: song, place });
      tone(f * 7.02, { t, d: 0.06, g: g * 0.1, a: 0.001, dest: song });
    },
    clav(m, t, g) {
      const f = mtof(m);
      tone(f, { t, d: 0.13, g: g * 1.1, a: 0.002, type: 'sawtooth', filter: { type: 'bandpass', f: 700, f2: 2100, q: 2.2 }, dest: song, place: 0.22 });
      tone(f, { t, d: 0.1, g: g * 0.45, a: 0.002, type: 'square', filter: { f: 1600, f2: 500 }, dest: song, place: 0.22 });
    },
    organ(m, t, g, long) {
      const f = mtof(m), d = long ? 0.7 : 0.16;
      for (const [k, v] of [[1, 0.7], [2, 0.36], [3, 0.2]]) tone(f * k, { t, d, g: g * v, a: 0.008, cents: k * 3 - 6, dest: song, place: -0.18 });
      noise({ t, d: 0.015, g: g * 0.2, filter: { type: 'bandpass', f: 2200, q: 1 }, dest: song });
    },
    brass(m, t, g, long) {
      const f = mtof(m), d = long ? 0.6 : 0.2;
      for (const c of [-8, 7]) tone(f * 0.985, { t, f2: f, glide: 0.04, d, g: g * 0.62, a: 0.018, type: 'sawtooth', cents: c, filter: { f: 700, f2: 1900, q: 1 }, dest: song, place: c / 40 });
    },
    marimba(m, t, g) {
      const f = mtof(m);
      tone(f, { t, d: 0.32, g: g * 1.35, a: 0.002, dest: song });
      tone(f * 3.98, { t, d: 0.07, g: g * 0.3, a: 0.001, dest: song });
    },
    vibes(m, t, g) {
      const f = mtof(m);
      tone(f, { t, d: 1.1, g: g * 1.05, a: 0.003, dest: song, place: -0.1 });
      tone(f * 4, { t, d: 0.3, g: g * 0.16, a: 0.002, dest: song, place: 0.1 });
    },
    melodica(m, t, g) {
      const f = mtof(m);
      tone(f * 0.99, { t, f2: f, glide: 0.05, d: 0.55, g: g * 0.55, a: 0.03, type: 'square', filter: { f: 1500, f2: 1100 }, dest: song });
      tone(f, { t, d: 0.5, g: g * 0.35, a: 0.03, type: 'sawtooth', cents: 8, filter: { type: 'bandpass', f: 1300, q: 0.8 }, dest: song });
    },
    synth(m, t, g) {
      const f = mtof(m);
      for (const c of [-7, 6]) tone(f, { t, d: 0.34, g: g * 0.5, a: 0.006, type: 'square', cents: c, filter: { f: 2600, f2: 600, q: 3 }, dest: song });
    },
  });

  // The band on the way home.
  Object.assign(INSTRUMENTS, {
    whistle(m, t, g) {
      const f = mtof(m + 12);
      tone(f * 0.965, { t, f2: f, glide: 0.07, d: 0.62, g: g * 0.62, a: 0.035, cents: rand(-6, 6), dest: song });
      noise({ t, a: 0.02, d: 0.16, g: g * 0.12, filter: { type: 'bandpass', f, q: 5 }, dest: song });
    },
    banjo(m, t, g) {
      const f = mtof(m);
      tone(f, { t, d: 0.24, g: g * 0.95, a: 0.001, type: 'sawtooth', cents: rand(-5, 5), filter: { f: Math.min(5200, f * 9), f2: f * 1.4, q: 1.4 }, dest: song, place: 0.16 });
      noise({ t, d: 0.018, g: g * 0.42, filter: { type: 'bandpass', f: 1500, q: 1.4 }, dest: song });
    },
    fiddle(m, t, g) {
      const f = mtof(m);
      for (const c of [-7, 6]) tone(f * 0.99, { t, f2: f, glide: 0.05, d: 0.5, g: g * 0.42, a: 0.035, type: 'sawtooth', cents: c, filter: { type: 'bandpass', f: 1500, q: 0.7 }, dest: song, place: c / 50 });
    },
    accordion(m, t, g, long) {
      const f = mtof(m), d = long ? 0.75 : 0.18;
      for (const [k, c] of [[1, -9], [1, 9], [2, 0]]) tone(f * k, { t, d, g: g * (k > 1 ? 0.2 : 0.42), a: 0.02, type: 'square', cents: c, filter: { f: 1500, f2: 1000 }, dest: song, place: -0.14 });
    },
    kalimba(m, t, g) {
      const f = mtof(m);
      tone(f, { t, d: 0.6, g: g * 1.2, a: 0.002, cents: rand(-5, 5), dest: song, place: 0.12 });
      tone(f * 5.8, { t, d: 0.05, g: g * 0.2, a: 0.001, dest: song });
    },
    bells(m, t, g) {
      const f = mtof(m);
      for (const [k, v, d] of [[0.5, 0.4, 2.6], [1, 0.8, 2.2], [1.19, 0.3, 1.5], [2.01, 0.24, 0.9], [2.98, 0.12, 0.4]]) tone(f * k, { t, d, g: g * v, a: 0.003, dest: song });
    },
  });

  // The band on the way in.
  Object.assign(INSTRUMENTS, {
    flute(m, t, g) { // a piece of cane, more breath than note
      const f = mtof(m + 12);
      tone(f * 0.94, { t, f2: f, glide: 0.09, d: 0.8, g: g * 0.6, a: 0.06, type: 'triangle', cents: rand(-9, 9), filter: { f: f * 2.2 }, dest: song, place: -0.1 });
      noise({ t, a: 0.03, d: 0.5, g: g * 0.3, filter: { type: 'bandpass', f, q: 7 }, dest: song, place: -0.1 });
    },
    buzz(m, t, g) { // a long string over a flat bridge
      const f = mtof(m);
      tone(f * 1.03, { t, f2: f, glide: 0.06, d: 0.8, g: g * 0.6, a: 0.002, type: 'sawtooth', filter: { type: 'bandpass', f: Math.min(4200, f * 9), f2: f * 2.5, q: 2.6 }, dest: song, place: 0.14 });
      tone(f, { t, d: 0.5, g: g * 0.5, a: 0.002, type: 'triangle', dest: song });
    },
    bowl(m, t, g) {
      const f = mtof(m);
      for (const c of [-6, 6]) tone(f, { t, a: 0.04, d: 2.4, g: g * 0.6, cents: c, dest: song }); tone(f * 2.76, { t, a: 0.01, d: 1.1, g: g * 0.16, dest: song });
    },
    acid(m, t, g) {
      const f = mtof(m), open = 700 + Math.random() * 2200;
      tone(f, { t, d: 0.26, g: g * 0.72, a: 0.003, type: 'sawtooth', filter: { f: open, f2: 260, q: 11 }, dest: song, place: rand(-0.3, 0.3) });
    },
    choir(m, t, g, long) { // no words
      const f = mtof(m), d = long ? 1.5 : 0.34;
      for (const [c, q] of [[-13, 560], [12, 980]]) tone(f, { t, a: long ? 0.16 : 0.03, d, g: g * 0.8, type: 'sawtooth', cents: c, filter: { type: 'bandpass', f: q, q: 1.8 }, dest: song, place: c / 40 });
    },
  });

  const entered = {}, dreamOf = (id) => id.split('.')[0];
  // Where a piece is taken up. A second fight in the same place does not start with the same bar as the first, and a walk goes on.
  const entry = (id) => { const doors = bookOf(id, TRACKS[id]).entries, k = entered[id] ?? 0; entered[id] = k + 1; return doors[k % doors.length] * 16; };
  /** live: the game is running, so walking, fighting and the guardian lead into each other on the beat instead of cutting. */
  function setScore(id, live) {
    if (id === scoreId && phrases) { if (want && want.id !== id) want = null; if (way && way.id !== id) { way.id = id; way.step = entry(id); } return; }
    if (live && phrases && score.drums && TRACKS[id] && step > 0 && !caught && dreamOf(id) === dreamOf(scoreId)) { if (way) { if (way.id !== id) { way.id = id; way.step = entry(id); } } else if (want?.id !== id) want = { id, step: entry(id) }; return; }
    want = way = null;
    scoreId = id;
    score = TRACKS[id] ?? SCORES[id] ?? TRACKS['quilt.walk'];
    step = 0;
    // A fight comes in on the spot; anything else takes a breath first.
    const now = ctx.currentTime;
    nextTime = score.kind && score.kind !== 'walk' ? now + 0.05 : Math.max(nextTime, now) + 0.45;
    phrases = score.drums ? [] : compose();
    if (live && score.drums) entered[id] = Math.max(1, entered[id] ?? 0);
    prepareBand();
  }
  // A dream needs its three pieces at hand, so that a fight never waits for its players.
  function prepareBand() {
    if (soundtrack !== 'new') return;
    const dream = scoreId.split('.')[0], three = ['walk', 'fight', 'boss'].map((k) => `${dream}.${k}`).filter((k) => TRACKS[k]);
    band.prepare(score.kind && three.length ? three.map((k) => [k, TRACKS[k]]) : [[scoreId, score]]);
  }
  let listening = null, held = false, ear = null, bins = null; // a piece chosen in the music player, whether it is paused, and what the player's buttons hop to
  let recorded = false; // whether the recorded band plays the step now being scheduled

  // ---- the band
  const fold = (m, low, high) => { while (m > high) m -= 12; while (m < low) m += 12; return m; };
  // On the way from one piece to the next the time moves too: up into a fight, and slowly down out of one.
  const stepTime = () => { if (!way) return 15 / tempo(); const u = (way.i + 1) / way.bar.steps, to = 15 / TRACKS[way.id].bpm; return way.bar.slow ? to * (0.78 + 0.34 * u) : 15 / tempo() + (to - 15 / tempo()) * Math.min(1, u * 1.4); };
  function hitMade({ d, v, up, rev }, t, space) {
    v *= rand(0.94, 1.05);
    const N = (o) => noise({ t, a: rev ? 0.11 : 0.001, dest: drums, ...o }), Q = (f, o) => tone(f * up, { t, a: rev ? 0.1 : 0.001, dest: drums, ...o });
    if (d === 'k') { Q(space ? 155 : 138, { f2: 45 * up, glide: 0.075, d: 0.18, g: 0.34 * v }); if (v > 0.5) Q(155, { f2: 52, glide: 0.05, d: 0.09, g: (space ? 0.09 : 0.05) * v, type: 'square', filter: { f: 1000 } }); N({ d: 0.01, g: 0.08 * v, filter: { f: 3000 } }); }
    else if (d === 's') { N({ d: (v < 0.4 ? 0.05 : 0.11) / up, g: 0.22 * v, filter: { type: 'bandpass', f: 2150 * up, f2: 1500 * up, q: 0.6 } }); if (v > 0.25) Q(212, { f2: 158 * up, d: 0.07 / up, g: 0.15 * v, type: 'triangle' }); if (v > 0.6) Q(331, { f2: 280 * up, d: 0.04, g: 0.05 * v, type: 'square', filter: { f: 2600 } }); }
    else if (d === 'g') { Q(290, { f2: 48, glide: 0.045, d: 0.2, g: 0.2 * v, type: 'square', filter: { f: 2400, f2: 260, q: 2 } }); Q(250, { f2: 46, glide: 0.05, d: 0.22, g: 0.34 * v }); N({ d: 0.02, g: 0.12 * v, filter: { f: 4200 } }); }
    else if (d === 'z') Q(2600, { f2: 110, glide: 0.09, d: 0.15, g: 0.075 * v, type: 'sawtooth', filter: { type: 'bandpass', f: 2200, f2: 400, q: 1.5 } });
    else if (d === 'q') { Q(pick([1720, 2580, 3440]), { d: 0.022, g: 0.05 * v, type: 'square', filter: { f: 6000 } }); N({ d: 0.015, g: 0.05 * v, filter: { type: 'highpass', f: 5000 } }); }
    else if (d === 'c') { N({ a: 0.002, d: 1.1, g: 0.085 * v, filter: { type: 'highpass', f: 3600, f2: 6400 } }); tone(82, { t, f2: 36, d: 0.6, g: 0.18 * v, a: 0.002, dest: drums }); }
    else if (d === 'd' || d === 'b') { N({ d: 0.2, g: 0.04 * v, filter: { type: 'highpass', f: 6600 }, place: 0.24 }); for (const f of d === 'b' ? [845, 1260] : [3130, 4470]) Q(f, { d: d === 'b' ? 0.16 : 0.09, g: 0.016 * v, type: 'square', filter: { type: 'highpass', f: 2400 }, place: 0.24 }); }
    else if (d === 'r') { Q(820, { f2: 700 * up, d: 0.035, g: 0.11 * v, type: 'triangle', place: -0.2 }); Q(1710, { d: 0.02, g: 0.03 * v, place: -0.2 }); }
    else if (d === 'w') { Q(1180, { d: 0.05, g: 0.06 * v, type: 'triangle', place: -0.28 }); }
    else if (d === 'p') N({ a: 0.012, d: 0.04, g: 0.055 * v, filter: { type: 'bandpass', f: 5200, q: 0.8 }, place: -0.3 });
    else if (d === 'y') { N({ d: 0.07, g: 0.04 * v, filter: { type: 'highpass', f: 8200 }, place: -0.25 }); N({ t: t + 0.022, d: 0.05, g: 0.025 * v, filter: { type: 'highpass', f: 9000 }, place: -0.25 }); }
    else if (d === 'v') for (const [x, g] of [[0, 0.5], [0.011, 0.6], [0.023, 1]]) N({ t: t + x, d: x > 0.02 ? 0.1 : 0.014, g: 0.1 * v * g, filter: { type: 'bandpass', f: 1500, q: 0.9 }, place: 0.12 });
    else if (d === 't' || d === 'T') { Q(d === 't' ? 176 : 118, { f2: (d === 't' ? 104 : 66) * up, d: 0.24, g: 0.24 * v, place: d === 't' ? 0.12 : -0.18 }); N({ d: 0.02, g: 0.06 * v, filter: { f: 2400 } }); }
    else if (d === 'n' || d === 'm') { const f = d === 'n' ? 305 : 214; Q(f * 1.06, { f2: f * up, glide: 0.02, d: 0.13, g: 0.15 * v, type: 'triangle', place: d === 'n' ? -0.24 : -0.12 }); N({ d: 0.012, g: 0.05 * v, filter: { type: 'bandpass', f: 1800, q: 0.8 }, place: -0.2 }); }
    else if (d === 'u') { Q(480, { f2: 400 * up, d: 0.05, g: 0.08 * v, type: 'triangle', place: 0.28 }); N({ d: 0.03, g: 0.06 * v, filter: { type: 'bandpass', f: 3100, q: 1.4 }, place: 0.28 }); }
    else if (d === 'j') { tone(104, { t, f2: 52, glide: 0.09, d: 0.42, g: 0.26 * v, a: 0.002, dest: drums }); N({ d: 0.05, g: 0.08 * v, filter: { f: 900 } }); }
    else N({ d: d === 'o' ? 0.17 : v < 0.35 ? 0.022 : 0.035, g: 0.085 * v, filter: { type: 'highpass', f: 6900 * Math.min(1.3, up) }, place: 0.2 });
  }
  // How long each made player holds a note when nobody tells them otherwise. The rest are struck, and ring as they ring.
  // And what it takes for them to be heard over the others.
  const REACH = { fiddle: 2.6, violin: 2, flute: 2.4, choir: 2.6, clav: 2, clarinet: 1.4, reed: 1.4, far: 1.7, melodica: 1.3, accordion: 1.3, whistle: 1.2, organ: 1.2 };
  const HELD = { far: 0.95, clarinet: 1.05, violin: 1.1, reed: 1.2, melodica: 0.55, synth: 0.34, whistle: 0.62, fiddle: 0.5, accordion: 0.18, flute: 0.8, organ: 0.16, brass: 0.2, choir: 0.34, acid: 0.26 };
  function made(T, b, i, t, tick, walk) {
    const here = (list) => list.filter((e) => Math.floor(e.at + 0.001) === i), on = (e) => t + (e.at - i) * tick + (e.ms ?? 0) / 1000, loud = T.chop ? (walk ? 0.62 : 0.78) : walk ? 0.9 : T.kind === 'boss' ? 0.56 : 0.66, up = walk ? 1 : 1.35;
    for (const q of here(b.hits)) hitMade({ ...q, v: q.v * loud }, on(q), T.chop);
    if (b.swell && i === 0) noise({ t, a: b.steps * tick * 0.95, d: 0.08, g: 0.07, filter: { type: 'highpass', f: 3000, f2: 7000 }, dest: drums });
    if (hard && !b.bare) noise({ t, a: 0.001, d: 0.025, g: i % 4 === 2 ? 0.034 : 0.016, filter: { type: 'highpass', f: 8200 }, dest: drums, place: -0.25 });
    if (b.bare) return;
    for (const e of here(b.bass)) {
      const f = mtof(e.m), d = e.dead ? 0.04 : Math.max(0.09, e.len * tick * 0.95), g = 0.155 * e.v, w = on(e), bend = e.slide ? { f0: mtof(e.slide) } : null;
      if (bend) { tone(bend.f0, { t: w, f2: f, glide: 0.07, d, g, a: 0.006, type: 'triangle', dest: song }); } else tone(f, { t: w, d, g, a: 0.006, type: 'triangle', dest: song });
      tone(f, { t: w, d: d * 0.8, g: g * 0.6, a: 0.004, type: 'sawtooth', filter: { f: (walk ? 500 : 800) + 900 * e.v, f2: 220, q: 2.5 }, dest: song });
      if (!e.dead) tone(f * 2, { t: w, d: d * 0.4, g: g * 0.42, a: 0.004, dest: song });
    }
    for (const e of here(b.chords)) { if (e.brushed && HELD[T.chordy]) continue; e.notes.forEach((m, k) => INSTRUMENTS[T.chordy](fold(m, 50, 74), on(e) + (e.up ? e.notes.length - k : k) * (e.ring ? 0.012 : 0.005), 0.068 * up * (REACH[T.chordy] ?? 1) * e.v * rand(0.92, 1.06) * (e.notes.length === 1 ? 1.25 : 1), e.ring && e.len > 3)); }
    for (const e of here(b.strings)) {
      const long = e.len * tick;
      e.notes.slice(0, e.high ? 3 : 2).forEach((m, k) => tone(mtof(m), { t, a: Math.min(long * 0.4, walk ? 0.9 : 0.4), d: long * 0.95, g: T.pad * 0.085 * up * e.v * (k === 2 ? 0.55 : 1), type: k ? 'triangle' : 'sawtooth', filter: { f: T.dark, f2: e.rise ? T.dark * 3 : undefined }, dest: pad }));
    }
    if (i === 0 && !b.steps && T.air && b.n % 2 === 0) noise({ t, a: 16 * tick * 0.8, d: 16 * tick, g: T.air[2], filter: { type: 'bandpass', f: T.air[0], f2: T.air[1], q: 0.5 }, dest: song });
    for (const e of here(b.run)) tone(mtof(e.m), { t: on(e), d: 0.16, g: 0.15 * e.v, a: 0.003, type: 'sawtooth', filter: { f: 700 + 1900 * e.v, f2: 420, q: 1.6 }, dest: song, place: 0.14 });
    const say = (who, e, g) => {
      const hold = HELD[who], w = on(e);
      if (e.grace !== undefined && e.len * tick > 0.22) { stretch = hold ? 0.12 / hold : 0.4; INSTRUMENTS[who](e.grace, w - 0.055, g * 0.5); }
      stretch = hold ? Math.min(3.2, Math.max(0.35, e.len * tick * 1.05 / hold)) : e.crisp ? 0.7 : 1;
      INSTRUMENTS[who](e.m, w, g * (e.slur && !hold ? 0.82 : 1), false); stretch = 1;
    };
    for (const e of here(b.lead)) { lastNote = { m: e.m, lead: T.lead }; say(T.lead, e, 0.096 * up * (REACH[T.lead] ?? 1) * e.v); if (T.kind === 'boss' && (b.S.tune === 'riff' || b.S.tune === 'home')) INSTRUMENTS.synth(e.m - 12, on(e), 0.045 * e.v); }
    for (const e of here(b.second)) say(walk ? 'rhodes' : T.chordy === 'clav' ? 'reed' : T.chordy, e, 0.075 * up * e.v);
  }
  function playBand(t) {
    let T = score, i = step % 16;
    const book = bookOf(scoreId, T), n = Math.floor(step / 16) % book.length;
    // Somebody has called for the next piece. Up: at once. Down: on the next beat.
    if (want && !way && (TRACKS[want.id].kind === 'walk' ? i % 4 === 0 : i % 2 === 0)) { way = { ...want, i: 0, bar: between(T, TRACKS[want.id], book[n].chord) }; want = null; }
    const b = way ? way.bar : book[n], tick = stepTime(), walk = T.kind === 'walk' && !way;
    if (way) i = way.i;
    if (i % 2) t += T.swing * tick;
    if (recorded) { const m = band.step(scoreId, T, { t, i, bar: b, tick, walk, hard: hard && !way }); if (m !== null) lastNote = { m, lead: T.lead }; } else made(T, b, i, t, tick, walk);
    if (!way) { step++; return; }
    if (++way.i >= b.steps) { scoreId = way.id; score = TRACKS[scoreId]; step = way.step; way = null; phrases = []; prepareBand(); }
  }

  // Phrase A is always the lullaby's opening, bent into the mode of this dream; B wanders and is new each round.
  function compose() {
    const bar = score.beats * 2;
    const a = MOTIF[score.beats].map(([s, d]) => ({ s, d }));
    const a2 = a.map((n, i) => (i === a.length - 1 ? { s: n.s, d: n.d + pick([-3, -2, 1]) } : n));
    const b = [];
    let d = pick([1, 2, 5]);
    for (let s = 0; s < bar * 2 - 1; s += pick([2, 2, 3, 4])) { b.push({ s, d }); d = Math.max(-2, Math.min(8, d + pick([-2, -1, -1, 1, 1, 2]))); }
    const end = [{ s: 0, d: 2 }, { s: 3, d: 1 }, { s: bar, d: 0 }];
    return [a, a2, b, end];
  }

  function playStep(t) {
    if (score.drums) { playBand(t); return; }
    const bar = score.beats * 2;
    const inBar = step % bar;
    const barNo = Math.floor(step / bar) % 8;
    const chord = score.chords[barNo % score.chords.length];
    if (scoreId === 'won') { playLullaby(t, inBar, step); return; }
    if (inBar === 0 && !recorded) {
      const long = (60 / tempo()) * score.beats;
      for (const [i, deg] of [chord, chord + 2, chord + 4].entries()) {
        const f = mtof(degree(deg, i === 0 ? -1 : 0));
        for (const c of [-7, 7]) tone(f, { t, a: long * 0.45, d: long * 1.1, g: score.pad * 0.0375, cents: c, type: i ? 'triangle' : 'sawtooth', filter: { f: score.dark }, dest: pad });
      }
    }
    // Only the first and last phrase are played, over almost nothing.
    const phrase = Math.floor(barNo / 2);
    const note = phrase !== 1 && phrase !== 2 && phrases[phrase].find((n) => n.s === step % (bar * 2));
    if (note) {
      const m = degree(note.d, score.octave);
      lastNote = { m, lead: score.lead };
      if (!recorded) INSTRUMENTS[score.lead](m, t + (inBar % 2 ? 0.012 : 0), 0.085 * rand(0.85, 1.05));
    }
    if (recorded) band.quiet(scoreId, score, { t, inBar, barNo, note, beat: 60 / tempo() });
    step++;
    if (step % (bar * 8) === 0) phrases = compose();
  }

  function playLullaby(t, inBar, s) {
    const bars = LULLABY.chords.length;
    const round = Math.floor(s / (6 * bars)), barNo = Math.floor(s / 6) % bars;
    if (recorded) { band.lullaby(score, { t, inBar, barNo, round, note: LULLABY.notes.find((n) => n[0] === s % (6 * bars)), beat: 60 / tempo() }); step++; return; }
    // Two full rounds, then only the pad and a note now and then.
    if (inBar === 0) {
      const chord = LULLABY.chords[barNo], long = 180 / tempo();
      for (const [i, deg] of [chord, chord + 2, chord + 4].entries()) tone(mtof(degree(deg, i ? 0 : -1)), { t, a: long * 0.4, d: long * 1.3, g: 0.04, type: 'triangle', filter: { f: 700 }, dest: pad });
      if (round < 2) INSTRUMENTS.piano(degree(chord, -1), t, 0.06);
    } else if (round < 2 && inBar % 2 === 0) INSTRUMENTS.piano(degree(LULLABY.chords[barNo] + 4, -1 + (inBar === 4 ? 1 : 0)), t, 0.026);
    const note = LULLABY.notes.find((n) => n[0] === s % (6 * bars));
    if (note && (round < 2 || barNo === 0)) INSTRUMENTS.box(degree(note[1], 1), t, round ? 0.07 : 0.09);
    step++;
  }

  const tempo = () => score.bpm * (score.drums && hard ? 1.05 : 1);

  // How long a piece lasts in the player: whole rounds, about two minutes. The game itself plays on for as long as it needs.
  function lengthOf(id) {
    const T = TRACKS[id] ?? SCORES[id], each = T.drums ? 15 / T.bpm : 30 / T.bpm, round = T.drums ? barsIn(T) * 16 : id === 'won' ? 12 * LULLABY.chords.length : T.beats * 16;
    const steps = round * (id === 'won' ? 1 : Math.max(1, Math.round(115 / (round * each))));
    return { steps, of: steps * each };
  }

  function updateMusic(state, dt) {
    const now = ctx.currentTime;
    if (!state && listening && held && scoreId === listening) { nextTime = now + 0.05; return; }
    const phase = state?.phase;
    const fight = phase === 'playing' && state.fighting;
    const deep = state?.story === 'inward' && !state.tutorial && phase !== 'won' ? Math.min(1, (state.chapter || 0) / Math.max(1, (STORIES[state.story]?.acts?.length ?? 5) - 1)) : 0;
    if (deep !== depth) { depth = deep; wowDepth.gain.setTargetAtTime(deep * 0.0062, now, 1.2); echo.gain.setTargetAtTime(deep * 0.3, now, 1.2); }
    // The side arena and a guardian's second half are played harder.
    const harder = !!fight && (state.arena === 4 || (state.boss && state.boss.hp < state.boss.maxHp * 0.5));
    if (harder && !hard && state.boss && scoreId === `${state.dream}.boss` && !way) want = { id: scoreId, step: bookOf(scoreId, score).home * 16 }; // it is hurt: straight to the top of the piece
    hard = harder;
    setScore(!state ? listening ?? 'menu' : ['won', 'lost', 'shop', 'encounter'].includes(phase) ? phase : `${state.dream}.${!fight ? 'walk' : state.boss ? 'boss' : 'fight'}`, !!state);
    // When the music box catches, one tooth repeats and time holds its breath.
    const hold = phase === 'playing' && (state.rule?.id === 'beat' || state.rule?.id === 'skip') && state.rule.active;
    if (hold !== caught) {
      caught = hold;
      pad.gain.setTargetAtTime(hold ? 0.2 : 1, now, 0.06); band.dim(hold);
      if (hold) stutter = 0;
      else nextTime = now + 0.05;
    }
    if (caught) {
      if (stutter < 5 && lastNote && now >= (nextStutter)) {
        if (recorded) band.tooth(lastNote.m, now + 0.01, 0.62 * 0.8 ** stutter); else INSTRUMENTS.box(lastNote.m, now + 0.01, 0.07 * 0.72 ** stutter);
        stutter++;
        nextStutter = now + 0.13 + stutter * 0.02;
      }
      return;
    }
    // The recorded band starts once everyone it needs has arrived. If the recordings cannot be read, the made one plays.
    const players = soundtrack === 'new' ? band.state(scoreId, score) : 'off';
    if (players === 'wait') { nextTime = Math.max(nextTime, now + 0.05); return; }
    recorded = players === 'ready';
    if (nextTime < now) nextTime = now + 0.05; // after a stall, carry on rather than catch up
    while (nextTime < now + LOOKAHEAD) {
      if (score.drums) { const now = stepTime(); playStep(nextTime); nextTime += now; continue; }
      playStep(nextTime);
      // The last steps of every fourth bar drag a little.
      const four = score.beats * 8;
      nextTime += (30 / tempo()) * (score.tired && step % four > four - 3 ? 1 + score.tired : 1);
    }
  }

  // -------------------------------------------------------------------- api
  let warned = false, needleOut = false;
  return {
    unlock() {
      if (!ctx) {
        const Ctx = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!context && !Ctx) return;
        try { ctx = context || new Ctx({ latencyHint: 'interactive' }); } catch { return; }
        build();
        pad = gain(1); pad.connect(song);
        this.setPaused(paused);
      }
      if (!context && ctx.state !== 'running') ctx.resume().catch(() => {});
    },
    update(state, events, dt) {
      if (!ctx || (!context && ctx.state !== 'running')) return;
      updateMusic(state, dt);
      // A keepsake's blow has its own small sound, so the ordinary thump under it is left out.
      for (const [i, e] of events.entries()) if (e.type !== 'hit' || !byHelper(events, i)) play(e, state);
      const warn = !!state?.rule?.warn && state.phase === 'playing';
      if (warn && !warned) (WARNINGS[state.rule.id] ?? (() => { knock(0.05, 620); knock(0.04, 620, 0.16); }))();
      warned = warn;
      const out = !!state?.needle?.active;
      if (needleOut && !out && state?.phase === 'playing') play({ type: 'catch' }, state);
      needleOut = out;
    },
    /** A sound of the menu: move, pick, page, hop, no, lamp, leave. */
    menu(name) { if (ctx && (context || ctx.state !== 'closed')) MENU[name]?.(); },
    setVolume(v) { volume = v; if (ctx) master.gain.setTargetAtTime(v ** 1.6, ctx.currentTime, 0.03); },
    setMusic(v) { music = v; if (ctx) { song.gain.setTargetAtTime(v ** 1.6, ctx.currentTime, 0.03); live.gain.setTargetAtTime(LIVE * v ** 1.6, ctx.currentTime, 0.03); } },
    /** Plays one piece while the menu is open: a track, a quiet score, or null for the menu's own. */
    listen(id) { listening = id; held = false; if (id && ctx && id === scoreId) { step = 0; nextTime = ctx.currentTime + 0.2; } },
    /** Pauses the chosen piece: the last notes ring out, and it goes on from there. */
    hold(on) { held = on; },
    seek(share) { if (!ctx || !listening || scoreId !== listening) return; const { steps } = lengthOf(listening), bar = TRACKS[listening] ? 16 : score.beats * 2; step = Math.min(steps - bar, Math.round(share * steps / bar) * bar); },
    /** Where the chosen piece is, in seconds. */
    track() { if (!ctx || !listening || scoreId !== listening) return null; const { steps, of } = lengthOf(listening); return { id: listening, at: step / steps * of, of, waiting: soundtrack === 'new' && band.state(scoreId, score) === 'wait' }; },
    length: (id) => lengthOf(id).of,
    recorded: () => soundtrack === 'new' && !(scoreId && ctx && band.state(scoreId, score) === 'failed'),
    /** Fills `out` with how loud each band of the music is, low to high, 0 to 1. */
    levels(out) {
      if (!ctx) return;
      if (!ear) { ear = ctx.createAnalyser(); ear.fftSize = 2048; ear.smoothingTimeConstant = 0.6; wow.connect(ear); bins = new Uint8Array(ear.frequencyBinCount); }
      ear.getByteFrequencyData(bins);
      const hz = ctx.sampleRate / ear.fftSize;
      for (let i = 0; i < out.length; i++) { const a = Math.max(1, Math.floor(55 * 2 ** (i * 7 / out.length) / hz)), b = Math.max(a + 1, Math.ceil(55 * 2 ** ((i + 1) * 7 / out.length) / hz)); let m = 0; for (let k = a; k < b; k++) m = Math.max(m, bins[k]); out[i] = Math.max(0, Math.min(1, (m / 255 - 0.3) * 1.5 + i * 0.012 * (m > 60))); }
    },
    /** 'new', the recorded band, or 'classic', the made one. The tune goes on from where it was. */
    setSoundtrack(v) { if (v === soundtrack) return; soundtrack = v; if (ctx) prepareBand(); },
    setEffects(v) { effects = v; if (ctx) fx.gain.setTargetAtTime(0.9 * v ** 1.6, ctx.currentTime, 0.03); },
    setPaused(on) {
      paused = on;
      if (!ctx) return;
      duck.gain.setTargetAtTime(on ? 0.4 : 1, ctx.currentTime, 0.12);
      muffle.frequency.setTargetAtTime(on ? 480 : 18000, ctx.currentTime, 0.12);
    },
  };
}
