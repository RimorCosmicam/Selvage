// Which way of fighting a doll has. Sewing lives in doll.js; everything else is here.
import * as fold from './fold.js';
import * as beam from './beam.js';
import * as guard from './guard.js';
import * as tilt from './tilt.js';
import * as swing from './swing.js';
import * as roll from './roll.js';
import * as fetch from './fetch.js';
import * as hunt from './hunt.js';
import * as burrow from './burrow.js';
import * as squawk from './squawk.js';
import * as tail from './tail.js';
import * as spear from './spear.js';
import * as palms from './palms.js';
import * as phone from './phone.js';
import * as giant from './giant.js';
import * as star from './star.js';
import * as lines from './lines.js';
import * as dough from './dough.js';
import * as mop from './mop.js';
import * as cab from './cab.js';
import * as cables from './cables.js';
import * as bubble from './bubble.js';
import * as cast from './cast.js';
import * as ring from './ring.js';
import * as shells from './shells.js';
import * as streams from './streams.js';
import { updateAgain } from './common.js';

const KIT = { fold, beam, guard, tilt, swing, roll, fetch, hunt, burrow, squawk, tail, spear, palms, phone, giant, star, lines, dough, mop, cab, cables, bubble, cast, ring, shells, streams };
export const PROP = { sew: 'button', fold: 'weight', beam: 'prism', guard: 'drum', tilt: 'drift', swing: 'bag', roll: 'blocks', fetch: 'squeaky', hunt: 'pot', burrow: 'molehill', squawk: 'chime', tail: 'stone', spear: 'puffball', palms: 'bowl', phone: 'sign', giant: 'menhir', star: 'moonrock', lines: 'paintdrum', dough: 'floursack', mop: 'bucket', cab: 'meter', cables: 'phonebox', bubble: 'airtank', cast: 'lobsterpot', ring: 'beachball', shells: 'sandcastle', streams: 'barrel' };
export const createKit = (s) => KIT[s.kitId]?.create(s) ?? null;
export function resetKit(s) { s._again = []; if (s.kit) KIT[s.kitId].reset(s); }
export function updateKit(s, input, dt) { KIT[s.kitId].update(s, input, dt); updateAgain(s, dt); }
// Whatever one on the operator's line feels, the others hear.
export const overheard = (s, e, amount) => { if (e.wired) cables.felt(s, e, amount); };
// The bear's passengers take hits for him, and the soldier's shield stops what comes from the front.
export const absorbed = (s, x, z) => (s.kitId === 'roll' ? roll.shield(s) : s.kitId === 'cab' ? cab.shield(s) : s.kitId === 'shells' ? shells.shield(s) : s.kitId === 'guard' && guard.block(s, x, z));
