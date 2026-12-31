// The Road Painter: sprays a line of paint along the floor, wherever the cursor goes. It burns whatever stands in it.
// A line that meets itself is a shape, and a shape is a field of paint, waiting. The second button sets off everything on the floor:
// shapes go up with all that is in them, and so does whatever line is still wet.
import { NEEDLES } from '../defs.js';
import { charm, clamp, dist, emit, segDist, segsCross } from '../util.js';
import { clampArena } from '../layout.js';
import { around, awake, blow, might } from './common.js';
import { fullProps, goOff, touching, tickProps } from './pets.js';

const GAP = 0.42, CD = 0.8, TICK = 0.16, LEAST = 3.2; // metres between two spots of paint, and the smallest shape there is
export const create = (s) => ({ paint: [], shapes: [], tip: { x: 0, z: 0, on: false }, cd: 0, cdMax: CD, slow: 1, inside: 0, wide: 0.5, _tick: 0, _g: 0, _ids: 0, _late: [] });
export function reset(s) { Object.assign(s.kit, { paint: [], shapes: [], cd: 0, inside: 0, _late: [] }); s.kit.tip.on = false; fullProps(s); }

const strength = (s) => NEEDLES[s.needleId].damage * might(s, 'brightpaint');
export const farOf = (s) => NEEDLES[s.needleId].far * (1 + 0.2 * charm(s, 'longpole'));
export const wideOf = (s) => NEEDLES[s.needleId].wide * (1 + 0.28 * charm(s, 'widenozzle'));
const wetOf = (s) => NEEDLES[s.needleId].wet * (1 + 0.4 * charm(s, 'slowpaint'));

const areaOf = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; a += p.x * q.z - q.x * p.z; } return Math.abs(a) / 2; };
export const insideShape = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].z > z) !== (P[j].z > z) && x < ((P[j].x - P[i].x) * (z - P[i].z)) / (P[j].z - P[i].z) + P[i].x) c = !c; return c; };
/** Is any part of it over the paint? */
const over = (P, e) => insideShape(P, e.x, e.z) || P.some((p, i) => { const q = P[(i + 1) % P.length]; return segDist(e.x, e.z, p.x, p.z, q.x, q.z) < e.radius * 0.8; });

/** A shape is closed: everything in it is caught in the wet paint. */
export function close(s, P, how = '') {
  const K = s.kit, area = areaOf(P); if (area < LEAST) return false;
  const x = P.reduce((n, p) => n + p.x, 0) / P.length, z = P.reduce((n, p) => n + p.z, 0) / P.length, pts = P.length > 40 ? P.filter((_, i) => i % 2 === 0) : [...P];
  const q = { id: ++K._ids, pts: pts.map((p) => ({ x: p.x, z: p.z })), x, z, area, r: Math.sqrt(area / Math.PI), t: 0, life: 6 * (1 + 0.4 * charm(s, 'slowpaint')) };
  if (K.shapes.length >= 5) set(s, [K.shapes[0]], []);
  if (!s.fighting) return true;
  K.shapes.push(q); const in_ = awake(s).filter((e) => over(q.pts, e));
  emit(s, 'shapeClosed', { x, z, radius: q.r, count: in_.length, how });
  blow(s, in_.map((e) => [e, 1]), { x, z, damage: strength(s) * 0.5, stun: 0.45, soft: true, gentle: true, stagger: 0.06 });
  return true;
}

// Follow the line back from its end: has it come round to itself?
function meets(s) {
  const K = s.kit, L = K.paint, g = K._g, n = L.length; if (n < 7) return;
  const a = L[n - 1], b = L[n - 2]; let long = 0;
  for (let i = n - 2; i > 0; i--) {
    if (L[i].g !== g || L[i - 1].g !== g) return;
    long += dist(L[i], L[i + 1]); if (long < 4.2) continue;
    // Nearly is close enough.
    if (!segsCross(a, b, L[i], L[i - 1]) && dist(a, L[i]) > 0.95) continue;
    if (close(s, L.slice(i))) { K.paint = K.paint.filter((q) => !L.slice(i).includes(q)); K._g++; K.paint.push({ x: a.x, z: a.z, t: wetOf(s), g: K._g }); }
    return;
  }
}

/** Set it off. Every shape goes up, and whatever line is still wet with it. */
function set(s, shapes, line) {
  const K = s.kit; let most = 0, all = 0, cx = 0, cz = 0;
  K.shapes = K.shapes.filter((q) => !shapes.includes(q));
  for (const q of shapes) {
    const coats = 1 + 0.4 * charm(s, 'secondcoat') * (q.t > 1.4), full = over.bind(null, q.pts), hit = awake(s).filter(full), size = clamp(0.8 + q.r * 0.14, 0.9, 1.6);
    most = Math.max(most, hit.length); all += hit.length; cx = q.x; cz = q.z;
    emit(s, 'shapeBang', { x: q.x, z: q.z, radius: q.r, pts: q.pts, count: hit.length, best: hit.length > 3 });
    // The more there are in it, the harder it goes up.
    const go = { x: q.x, z: q.z, damage: strength(s) * NEEDLES[s.needleId].bang * size * coats * (1 + 0.12 * Math.min(6, Math.max(0, hit.length - 1))), stun: 0.7, push: 6, stagger: 0.16 };
    if (charm(s, 'ringroad')) for (let i = 0; i < q.pts.length; i++) K.paint.push({ x: q.pts[i].x, z: q.pts[i].z, t: wetOf(s) * 0.8, g: -q.id });
    if (charm(s, 'zebra')) K._late.push({ t: 0.45, q, go });
    for (const o of touching(s, q.x, q.z, q.r)) { goOff(s, o); if (!s.fighting) return; }
    blow(s, hit.map((e) => [e, 1]), go); if (!s.fighting) return;
  }
  if (line.length > 1) {
    const w = wideOf(s) + 0.75, hit = awake(s).filter((e) => line.some((q) => dist(q, e) < w + e.radius)); K.paint = K.paint.filter((q) => !line.includes(q)); const m = line[Math.floor(line.length / 2)]; if (!shapes.length) { cx = m.x; cz = m.z; } all += hit.length;
    emit(s, 'lineBang', { x: m.x, z: m.z, pts: line.map((q) => ({ x: q.x, z: q.z })), count: hit.length });
    blow(s, hit.map((e) => [e, 1]), { x: m.x, z: m.z, damage: strength(s) * 0.7 * clamp(line.length / 14, 0.5, 1.3), stun: 0.3, push: 4, stagger: 0.07 }); if (!s.fighting) return;
  }
  emit(s, 'setOff', { x: cx, z: cz, count: all, most, shapes: shapes.length });
}

export function update(s, input, dt) {
  const K = s.kit, p = s.player, T = NEEDLES[s.needleId], tip = K.tip, wet = wetOf(s), w = wideOf(s); K.wide = w;
  tickProps(s, dt); K.cd = Math.max(0, K.cd - dt); K.cdMax = CD;
  if (!s.fighting) { K.paint = []; K.shapes = []; K._late = []; K.inside = 0; tip.on = false; return; }
  for (const q of K.paint) q.t -= dt; K.paint = K.paint.filter((q) => q.t > 0);
  for (const q of K._late) q.t -= dt;
  for (const q of K._late.filter((o) => o.t <= 0)) { K._late.splice(K._late.indexOf(q), 1); emit(s, 'shapeBang', { x: q.q.x, z: q.q.z, radius: q.q.r, pts: q.q.pts, count: 0, again: true }); blow(s, awake(s).filter((e) => over(q.q.pts, e)).map((e) => [e, 0.6]), q.go); if (!s.fighting) return; }
  // Shapes dry out in the end, and go up by themselves, a little.
  for (const q of [...K.shapes]) { q.t += dt; if (q.t > q.life) { set(s, [q], []); if (!s.fighting) return; } }

  const was = tip.on; tip.on = !!input.throw && !p.dashing;
  if (tip.on) {
    const d = clamp(input.ad || 6, 1.2, farOf(s)), to = { x: p.x + p.aimX * d, z: p.z + p.aimZ * d }; clampArena(s, to, 0.3);
    if (!was || dist(tip, p) > farOf(s) * 2) { tip.x = to.x; tip.z = to.z; K._g++; K.paint.push({ x: tip.x, z: tip.z, t: wet, g: K._g }); emit(s, 'sprayStart', { x: tip.x, z: tip.z }); }
    p.facing = Math.atan2(p.aimX, p.aimZ); s._throwFace = 0.12;
    // The nozzle is quick, but not as quick as the cursor: fast circles come out round.
    const k = 1 - Math.exp(-T.quick * dt); tip.x += (to.x - tip.x) * k; tip.z += (to.z - tip.z) * k;
    for (let n = 0; n < 8; n++) { const l = K.paint.at(-1), far = l && l.g === K._g ? dist(tip, l) : 9; if (far < GAP) { if (l) l.t = wet; break; } const u = l && l.g === K._g ? GAP / far : 1, a = l && l.g === K._g ? l : tip; K.paint.push({ x: a.x + (tip.x - a.x) * u, z: a.z + (tip.z - a.z) * u, t: wet, g: K._g }); meets(s); if (!s.fighting) return; }
    if (K.paint.length > 110) K.paint.splice(0, K.paint.length - 110);
    for (const o of touching(s, tip.x, tip.z, w)) { goOff(s, o); if (!s.fighting) return; const r = 3.1; close(s, Array.from({ length: 16 }, (_, i) => ({ x: o.x + Math.sin(i / 16 * Math.PI * 2) * r, z: o.z + Math.cos(i / 16 * Math.PI * 2) * r })), 'drum'); if (!s.fighting) return; }
  }
  // In good boots, one's own paint is a road.
  const boots = charm(s, 'doublelines') && (K.paint.some((q) => dist(q, p) < w + 0.4) || K.shapes.some((q) => insideShape(q.pts, p.x, p.z)));
  K.slow = (tip.on ? 1.14 : 1) * (boots ? 1.25 : 1); if (boots && p.dashCharges < p.dashChargesMax) p.dashCd -= dt * 0.8;
  K._tick -= dt;
  if (K._tick <= 0) {
    K._tick += TICK; const hits = new Map(), base = strength(s);
    if (tip.on) for (const e of around(s, tip.x, tip.z, w + 0.35)) hits.set(e, T.spray);
    for (const e of awake(s)) if (!hits.has(e) && K.paint.some((q) => dist(q, e) < w + e.radius * 0.8)) hits.set(e, 0.15);
    for (const q of K.shapes) for (const e of awake(s)) if (over(q.pts, e)) { if (!e._def.boss) e._stuck = Math.max(e._stuck || 0, 0.3); if (charm(s, 'hotpaint')) hits.set(e, (hits.get(e) ?? 0) + 0.14); }
    if (hits.size) blow(s, [...hits], { x: tip.x, z: tip.z, damage: base, soft: true, gentle: true, stagger: 0.012 }); if (!s.fighting) return;
    for (const [e, v] of hits) if (v >= T.spray) emit(s, 'sprayHit', { x: e.x, z: e.z, uid: e.uid });
  }
  const all = awake(s); K.inside = all.filter((e) => K.shapes.some((q) => over(q.pts, e))).length;
  if (input.pull) s._pullBuf = 0.25;
  if (s._pullBuf > 0) {
    s._pullBuf -= dt;
    if (K.cd <= 0 && (K.shapes.length || K.paint.length > 2)) {
      s._pullBuf = 0; K.cd = CD;
      // A line that is nearly a shape is finished with one straight stroke.
      const own = K.paint.filter((q) => q.g === K._g); if (own.length > 8 && close(s, own, 'stroke')) K.paint = K.paint.filter((q) => q.g !== K._g); if (!s.fighting) return;
      K._g++; tip.on = false; set(s, [...K.shapes], [...K.paint]);
    }
  }
}
