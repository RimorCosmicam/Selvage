// The trip. In The Way In the lens itself goes wrong: it swells, bends, splits its colours, drips and leaves trails, more at every place
// and more in every arena, until at the end all of it lets go at once. post.js draws it and world.js shows its sky.
// Two promises: it is always calmest round the traveller, and the red that hurts is never tinted.
import * as THREE from 'three';
import { U, clamp, damp, lerp } from './shared.js';

const S = Math.sin, C = Math.cos;
// lens: swelling · bend: slow waves · split: colours coming apart · drip: melting downwards · turn: the whole thing swirling
// trail: ghosts of a moment ago · tint: everything between purple and green · sky: how alive the air is · fold: mirrored sky, in so many pieces
export const TRIPS = {
  ember: { lens: 0, bend: .04, split: .05, drip: 0, turn: 0, trail: 0, tint: .04, sky: .2, fold: 0 },
  mushroom: { lens: .1, bend: .22, split: .2, drip: 0, turn: .05, trail: .1, tint: .12, sky: .45, fold: 0 },
  breath: { lens: .5, bend: .3, split: .3, drip: 0, turn: .1, trail: .22, tint: .2, sky: .6, fold: 8 },
  eyes: { lens: .4, bend: .42, split: .6, drip: .12, turn: .2, trail: .38, tint: .34, sky: .75, fold: 5 },
  mirrors: { lens: .25, bend: .2, split: 1, drip: 0, turn: .25, trail: .4, tint: .36, sky: .85, fold: 6 },
  small: { lens: .85, bend: .5, split: .6, drip: .2, turn: .55, trail: .45, tint: .42, sky: .85, fold: 3 },
  melt: { lens: .4, bend: .95, split: .7, drip: 1, turn: .3, trail: .6, tint: .5, sky: .95, fold: 0 },
  stairs: { lens: .6, bend: .5, split: .85, drip: .35, turn: 1, trail: .65, tint: .56, sky: 1, fold: 4 },
  roots: { lens: .16, bend: .3, split: .22, drip: .05, turn: .06, trail: .12, tint: .12, sky: .5, fold: 0 },
  glowing: { lens: .55, bend: .7, split: .35, drip: 0, turn: .1, trail: .3, tint: .1, sky: .55, fold: 0 },
  papersky: { lens: .3, bend: .25, split: .4, drip: 0, turn: .35, trail: .2, tint: .06, sky: .35, fold: 4 },
  masks: { lens: .35, bend: .45, split: .6, drip: .15, turn: .3, trail: .5, tint: .16, sky: .8, fold: 5 },
  // the last two before the bottom have skies of their own: see tripSky
  kaleido: { lens: .3, bend: .2, split: .8, drip: 0, turn: .7, trail: .5, tint: 0, sky: 1.18, fold: 6, own: 1 },
  beyond: { lens: 1.05, bend: 1, split: 1.15, drip: .3, turn: 1.15, trail: .74, tint: 0, sky: 1.2, fold: 8, own: 2 },
  statics: { lens: .2, bend: .15, split: 1.2, drip: 0, turn: .05, trail: .75, tint: .1, sky: .5, fold: 0 },
  matrix: { lens: .75, bend: .8, split: 1, drip: .55, turn: .8, trail: .8, tint: .62, sky: 1, fold: 12 },
};
const KEYS = Object.keys(TRIPS.ember).filter((k) => k !== 'fold' && k !== 'own');

/** Where the lens looks for what it shows at uv. The same sums are done below in script, so that the aim goes where the cursor seems to be. */
export const WARP_GLSL = /* glsl */`
uniform float tLens,tBend,tSplit,tDrip,tTurn,tTrail,tTint,tT,tHurt; uniform vec2 tEye;
float tFar(vec2 uv){ vec2 p=(uv-tEye)*vec2(asp,1.); return smoothstep(.10,.62,length(p)); }
vec2 tWarp(vec2 uv){
  vec2 p=(uv-tEye)*vec2(asp,1.); float r=length(p), f=smoothstep(.10,.62,r);
  float an=tTurn*f*(.10*sin(tT*.43)+.05*sin(tT*.91+r*5.)); p=mat2(cos(an),sin(an),-sin(an),cos(an))*p;
  p*=1.-f*(tLens*(.10+.055*sin(tT*.8))+tHurt*.05);
  p+=f*tBend*vec2(.013*sin(p.y*9.+tT*1.1)+.007*sin(p.y*19.-tT*1.7),.012*sin(p.x*8.-tT*.9)+.006*sin(p.x*17.+tT*1.3));
  vec2 q=p/vec2(asp,1.)+tEye;
  float col=.5+.25*sin(q.x*23.+1.)+.25*sin(q.x*41.+sin(q.x*9.)*2.); q.y+=tDrip*f*.075*col*col*(.7+.3*sin(tT*.6+q.x*13.))*smoothstep(.40,1.,uv.y);
  return q;
}`;

export function createTrip(post) {
  const u = post.comp.uniforms, now = Object.fromEntries(KEYS.map((k) => [k, 0])), eye = new THREE.Vector3(); let calm = 1, hurt = 0, t = 0, any = 0, asp = 1;
  const smooth = (a, b, v) => { const q = clamp((v - a) / (b - a), 0, 1); return q * q * (3 - 2 * q); };
  return {
    /** 1 is all of it; less is calmer. */
    set calm(k) { calm = clamp(k, 0, 1); }, get on() { return any > .002; }, now,
    clear() { for (const k of KEYS) now[k] = 0; any = hurt = 0; U.uTrip.value.set(0, 0, 0, 0); for (const k in u) if (/^t[A-Z]/.test(k) && typeof u[k].value === 'number') u[k].value = 0; },
    event(e) { if (e.type === 'hurt') hurt = 1; else if (e.type === 'bossPhase') hurt = Math.max(hurt, .8); else if (e.type === 'stagger') hurt = Math.max(hurt, .4); },
    update(state, dt, camera, pos, a) {
      const T = TRIPS[state.dream]; if (!T && !any) return; asp = a; t += dt; hurt = damp(hurt, 0, 2.6, dt);
      // deeper in every arena, deepest with its guardian; and when it is over, it is simply over
      const p = state.player, deep = state.tutorial ? .7 : [.55, .7, .85, 1, .85][state.arena] ?? 1, weak = p.hp <= 2 ? .12 : 0, open = state.boss && state.enemies.some((e) => e.uid === state.boss.uid && e._meet) ? .25 : 1, over = state.phase === 'won' ? 0 : 1;
      any = 0; for (const k of KEYS) { const go = T ? T[k] * (deep + weak) * over * (k === 'sky' ? 1 : open) * (k === 'sky' ? lerp(.5, 1, calm) : calm) : 0; now[k] = damp(now[k], go, over && open === 1 ? 1.1 : .9, dt); any = Math.max(any, now[k]); }
      eye.copy(pos).setY(.8).project(camera); const ex = clamp(eye.x * .5 + .5, .1, .9), ey = clamp(eye.y * .5 + .5, .1, .9); u.tEye.value.set(ex, ey);
      const bump = hurt * calm * (T ? 1 : 0); u.tLens.value = now.lens; u.tBend.value = now.bend * (1 + bump * .8); u.tSplit.value = now.split + bump * .7; u.tDrip.value = now.drip; u.tTurn.value = now.turn; u.tTrail.value = now.trail; u.tTint.value = now.tint; u.tT.value = t; u.tHurt.value = bump;
      U.uTrip.value.set(now.sky, T?.fold ?? 0, t, T?.own ?? 0);
    },
    /** What is really under a point of the screen (0..1, y up). */
    warp(x, y, out) {
      if (any < .002) return out.set(x, y); const ex = u.tEye.value.x, ey = u.tEye.value.y; let px = (x - ex) * asp, py = y - ey; const r = Math.hypot(px, py), f = smooth(.10, .62, r), an = u.tTurn.value * f * (.10 * S(t * .43) + .05 * S(t * .91 + r * 5)), c = C(an), s = S(an);
      [px, py] = [c * px - s * py, s * px + c * py]; const k = 1 - f * (u.tLens.value * (.10 + .055 * S(t * .8)) + u.tHurt.value * .05); px *= k; py *= k; const b = f * u.tBend.value; [px, py] = [px + b * (.013 * S(py * 9 + t * 1.1) + .007 * S(py * 19 - t * 1.7)), py + b * (.012 * S(px * 8 - t * .9) + .006 * S(px * 17 + t * 1.3))];
      const qx = px / asp + ex; let qy = py + ey; const col = .5 + .25 * S(qx * 23 + 1) + .25 * S(qx * 41 + S(qx * 9) * 2); qy += u.tDrip.value * f * .075 * col * col * (.7 + .3 * S(t * .6 + qx * 13)) * smooth(.40, 1, y); return out.set(qx, qy);
    },
  };
}
