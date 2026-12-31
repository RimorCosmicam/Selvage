// What the animals and the travellers share: the things that stand about on the way, and go off when their own way of fighting meets them.
import { charm, dist, emit } from '../util.js';
import { NEEDLES } from '../defs.js';
import { around, blow, might, propMight } from './common.js';

const AGAIN = 6; // seconds until it can go off again
// charm: what makes these harder; sharper: what makes the animal's own blows harder.
const KIND = { squeaky: { more: 'squeaks', sharper: 'teeth', r: 3 }, pot: { more: 'pots', sharper: 'claws', r: 3 }, molehill: { more: 'molehills', sharper: 'paws', r: 3 }, chime: { more: 'chimes', sharper: 'lungs', r: 3.6 }, stone: { more: 'stones', sharper: 'snap', r: 3.2 },
  puffball: { more: 'puffballs', sharper: 'edge', r: 3.2 }, bowl: { more: 'bowls', sharper: 'pressure', r: 3.4 }, sign: { more: 'signs', sharper: 'megapixels', r: 3.2 }, menhir: { more: 'standingstones', sharper: 'heavyhands', r: 3.3 }, moonrock: { more: 'moonrocks', sharper: 'corona', r: 3.2 },
  paintdrum: { more: 'paintdrums', sharper: 'brightpaint', r: 3.3 }, floursack: { more: 'floursacks', sharper: 'yeast', r: 3.4 }, bucket: { more: 'buckets', sharper: 'voltage', r: 3.3 }, meter: { more: 'parkingmeters', sharper: 'meterrun', r: 3.2 }, phonebox: { more: 'phoneboxes', sharper: 'crosstalk', r: 3.4 },
  airtank: { more: 'airtanks', sharper: 'thickair', r: 3.4 }, lobsterpot: { more: 'lobsterpots', sharper: 'sharphooks', r: 3.3 }, beachball: { more: 'beachballs', sharper: 'hardfoam', r: 3.4 }, sandcastle: { more: 'sandcastles', sharper: 'sharpclaws', r: 3.3 }, barrel: { more: 'morebarrels', sharper: 'saltwater', r: 3.4 } };

export const standing = (s) => s.props.filter((q) => KIND[q.kind] && q._arena === s.arena && !(q.empty > 0));
export function goOff(s, q, share = 1) {
  const K = KIND[q.kind], L = charm(s, K.more), r = K.r * (1 + 0.15 * L);
  q.empty = AGAIN;
  emit(s, 'goOff', { kind: q.kind, x: q.x, z: q.z, radius: r });
  blow(s, around(s, q.x, q.z, r).map((e) => [e, 1]), { x: q.x, z: q.z, damage: NEEDLES[s.needleId].damage * might(s, K.sharper) * 1.3 * share * (1 + 0.3 * L) * propMight(s), stun: 0.7, push: 5, anchored: true, soft: true });
}
export function tickProps(s, dt) { for (const q of s.props) if (q.empty > 0) q.empty = Math.max(0, q.empty - dt); }
export function fullProps(s) { for (const q of s.props) if (KIND[q.kind]) q.empty = 0; }
export const touching = (s, x, z, r) => standing(s).filter((q) => dist(q, { x, z }) < q.radius + r);
