// More charms: 17 that suit everybody, 2 more for each hero, and the fusions that go with them.
// A hero's own ones listen for what that hero's way of fighting announces, and answer it with one of the effects in extras.js.
const c = (family, id, name, max, desc, more) => ({ id, name, desc, icon: id, max, family, rare: false, cost: null, ...more });
const f = (family, id, name, desc, a, b, ka = 2, kb = 2) => ({ id, name, desc, icon: id, family, from: [a, b], keeps: [ka, kb] });

export const SHARED = [
  c('felt', 'thickskin', 'Thick Skin', 3, 'After a hit, nothing can hurt you for 0.6 seconds longer.'),
  c('felt', 'leftovers', 'Leftovers', 3, 'Enemies leave hearts behind 50% more often.'),
  c('felt', 'grudge', 'A Grudge', 4, 'For 4 seconds after a hit, you do 30% more damage.'),
  c('felt', 'bounceback', 'Bounce Back', 4, 'When something hits you, everything close is hurt and thrown back.'),
  c('felt', 'syrup', 'Slow Syrup', 4, 'Whatever enemies throw or shoot flies 15% slower.'),
  c('paper', 'headstart', 'First Impression', 4, 'Enemies nobody has touched yet take 40% more damage.'),
  c('paper', 'lastword', 'The Last Word', 4, 'Enemies with less than a third of their health take 30% more damage.'),
  c('paper', 'luckycut', 'A Lucky Hit', 5, 'One hit in 20 does 3 times the damage. Each level adds another one in 20.'),
  c('paper', 'untouched', 'Good As New', 4, 'While you have all your hearts, you do 20% more damage.'),
  c('wood', 'giantkiller', 'The Bigger They Are', 5, 'Guardians and elites take 20% more damage.'),
  c('wood', 'lastfall', 'Falling Over', 4, 'Enemies that fall hurt the ones near them.'),
  c('wood', 'hardlanding', 'Hard Landing', 4, 'Your dash ends with a stamp that hurts everything close.'),
  c('wood', 'crowded', 'The More The Merrier', 4, 'You do 3% more damage for each enemy in the arena.'),
  c('brass', 'secondwind', 'Second Wind', 2, 'You have 1 more dash.', { rare: true }),
  c('brass', 'purse', 'A Bigger Purse', 3, 'Enemies drop beads 60% more often, and every arena leaves you 2 more.'),
  c('brass', 'spareparts', 'Spare Parts', 5, 'Your keepsakes do 25% more damage.'),
  c('brass', 'wellwound', 'Well Wound', 4, 'Your keepsakes work 10% faster.'),
];
export const SHARED_FUSIONS = [
  f('felt', 'unbreakable', 'Not Yet', 'Once in each arena, a hit that would finish you leaves you with 1 heart, and throws everything back.', 'thickskin', 'heart', 2, 1),
  f('felt', 'comeback', 'The Comeback', 'Beat 4 enemies within 6 seconds of a hit, and you get the heart back.', 'grudge', 'bounceback'),
  f('paper', 'chainreaction', 'And So On', 'Small enemies with less than a sixth of their health fall over by themselves.', 'lastfall', 'lastword'),
  f('wood', 'stampede', 'Stampede', 'Your dash hurts everything you run through.', 'feet', 'hardlanding'),
  f('wood', 'duel', 'The Duel', 'While a guardian is down, everything hurts it 50% more.', 'giantkiller', 'wedge'),
  f('brass', 'clockwork', 'Clockwork', 'Every hit from a keepsake jumps on to a second enemy, half as hard.', 'spareparts', 'wellwound'),
  f('brass', 'fullpockets', 'Full Pockets', 'Every heart or bead you pick up sends 3 sparks after enemies.', 'leftovers', 'purse'),
  f('paper', 'perfectday', 'A Perfect Start', 'For the first 6 seconds in each arena, you do twice the damage.', 'untouched', 'headstart'),
];

// [on, answer, options]. answer(X, e, L): X has the effects, e is what was announced, L the level.
const OWN = {}, RULES = [];
const own = (kit, perks, fusions) => { OWN[kit] = { perks: [], fusions: [] }; for (const [def, on, go, opt] of perks) { OWN[kit].perks.push(def); RULES.push({ id: def.id, kit, on, go, every: 0.5, ...opt }); } for (const [def, on, go, opt] of fusions) { OWN[kit].fusions.push(def); RULES.push({ id: def.id, kit, on, go, every: 0.5, ...opt }); } };
const many = (n) => (e) => (e.count || 0) >= n && !e.again;
const once = (e) => !e.again && !e.small && !e.ghost;

// ---- The Last Night
own('sew', [
  [c('brass', 'thimble', 'Thimbles', 4, 'A slam with 3 or more leaves thimbles on the floor, 1 for each level. They go off under the next enemy.'), 'slam', (X, e, L) => X.mines(e, L, 0.9, 'thimble', 0xffd070), { if: many(3) }],
  [c('paper', 'loosethread', 'Loose Ends', 4, 'Everything you stitch sends a loose thread after another enemy. It hits harder with each level.'), 'stitch', (X, e, L) => X.seek(e, 1, 0.25 + 0.15 * L, 'splinter', 0xffd070), { every: 0.12 }],
], [
  [f('paper', 'needlework', 'Needlework', 'Every slam with 2 or more sends out 6 loose threads, which find enemies by themselves.', 'loosethread', 'sharp'), 'slam', (X, e) => X.seek(e, 6, 0.4, 'splinter', 0xffd070), { if: many(2) }],
  [f('wood', 'doublehem', 'Double Hem', 'Every slam is followed by a second ring, wider than the first.', 'thimble', 'hem'), 'slam', (X, e) => X.wave(e, 4.6, 0.7, 0xffe0a0, { delay: 0.25, stun: 0.4 }), { if: once }],
]);
own('fold', [
  [c('paper', 'papercuts', 'Paper Cuts', 4, 'Everything near a fold takes 10% more damage for 3 seconds.'), 'land', (X, e, L) => X.mark(e, 3.4, 3, 0.1 * L, 0xffffff), { if: once }],
  [c('wood', 'paperfrogs', 'Paper Frogs', 4, 'A fold that hits something leaves a paper frog, which jumps up under the next enemy. It hits harder with each level.'), 'land', (X, e, L) => X.mines(e, 1, 0.6 + 0.35 * L, 'frog', 0x9ce07c), { if: many(1) }],
], [
  [f('paper', 'papermill', 'Scrap Paper', 'Where a fold lands, the scraps go on cutting for 3 seconds.', 'papercuts', 'press'), 'land', (X, e) => X.patch(e, 2.6, 3, 0.2, 'glow', 0xfff4dc), { if: once }],
  [f('wood', 'frogchorus', 'The Frog Pond', 'Every fold leaves 3 paper frogs at a time.', 'paperfrogs', 'nimble'), 'land', (X, e) => X.mines(e, 3, 1.1, 'frog', 0x9ce07c), { if: once }],
]);
own('beam', [
  [c('paper', 'sparks', 'Flying Sparks', 4, 'When something catches light, sparks jump to other enemies near it, 1 for each level.'), 'scorch', (X, e, L) => X.chain(e, L, 0.45, 0xffc060), { every: 0.2 }],
  [c('brass', 'nightlight', 'Night Light', 4, 'Your flash leaves a pool of light on the floor. It burns longer and harder with each level.'), 'flash', (X, e, L) => X.patch(e, 2.6 + 0.2 * L, 2 + 0.6 * L, 0.12 + 0.05 * L, 'glow', 0xffdc80)],
], [
  [f('paper', 'wildfire', 'Wildfire', 'Whatever catches light sets the floor under it on fire.', 'sparks', 'tall'), 'scorch', (X, e) => X.patch(e, 2, 3, 0.24, 'fire', 0xffa040), { every: 0.3 }],
  [f('wood', 'sunrise', 'Sunrise', 'A full flash comes back twice, wider each time.', 'nightlight', 'tinder'), 'flash', (X, e) => { X.wave(e, 5, 0.7, 0xffe090, { delay: 0.25 }); X.wave(e, 7, 0.7, 0xffc870, { delay: 0.5 }); }, { if: (e) => e.charge > 0.85 }],
]);
own('guard', [
  [c('paper', 'riposte', 'An Answer', 4, 'A blow you block, and a well charged thrust, are followed by tin bullets, 1 for each level and 1 more.'), 'block thrust', (X, e, L) => X.seek(e, L + 1, 0.4, 'spark', 0xffd890), { every: 0.15, if: (e) => e.type === 'block' || e.charge > 0.6 }],
  [c('felt', 'salute', 'Quick March', 3, 'After a thrust that hits something, you are 15% faster for 2 seconds, and your dash is ready sooner.'), 'thrust', (X, e, L) => { X.haste(0.15 * L, 2); X.dash(0.4 * L); }, { if: many(1) }],
], [
  [f('wood', 'cannonade', 'Cannonade', 'A thrust that is at least half charged calls down 5 cannonballs on enemies.', 'riposte', 'bayonets'), 'thrust', (X) => X.rain(5, 0.8, 0x8c94b8), { if: (e) => e.charge > 0.5 }],
  [f('brass', 'honourguard', 'Guard Of Honour', 'When you block a blow, or a well charged thrust hits, 4 lights circle you for 4 seconds.', 'salute', 'pike'), 'block thrust', (X) => X.orbit(4, 4, 0.35, 0xe4ecff), { every: 1, if: (e) => e.type === 'block' || (e.charge > 0.6 && e.count > 0) }],
]);
own('tilt', [
  [c('paper', 'icesplinters', 'Ice Splinters', 4, 'A snowball or a snow drift that bursts throws splinters at enemies, 1 for each level and 1 more.'), 'ballBurst drift', (X, e, L) => X.seek(e, L + 1, 0.4, 'flake', 0xd8f4ff)],
  [c('wood', 'blackice', 'Black Ice', 4, 'Where things crash together, the floor freezes. It slows and hurts what stands on it, for longer with each level.'), 'tumble', (X, e, L) => X.patch(e, 2.1, 1.6 + 0.6 * L, 0.1 + 0.04 * L, 'ice', 0xb8e8ff, true), { if: many(2) }],
], [
  [f('paper', 'snowday', 'Snow Day', 'When everything comes down again, 7 snowballs fall with it.', 'icesplinters', 'packed'), 'landing', (X) => X.rain(7, 0.8, 0xf4fcff)],
  [f('brass', 'deepfreeze', 'Deep Freeze', 'Crashes freeze everything near them for 1 second.', 'blackice', 'pileup'), 'tumble', (X, e) => X.freeze(e, 3.2, 1, 0xc8f0ff), { if: many(2), every: 1 }],
]);
own('swing', [
  [c('wood', 'applause', 'Applause', 4, 'What you let go is followed by a second clap, half as hard. It is wider and harder with each level.'), 'crash', (X, e, L) => X.wave(e, 2.4 + 0.35 * L, 0.3 + 0.15 * L, 0xffe0a0, { delay: 0.3 }), { if: once }],
  [c('paper', 'splinters', 'Splinters', 4, 'What you let go breaks into splinters that find enemies, 1 for each level and 1 more.'), 'crash', (X, e, L) => X.seek(e, L + 1, 0.35, 'splinter', 0xf0c080), { if: once }],
], [
  [f('wood', 'ovation', 'Standing Ovation', 'What you let go sends out 3 rings, one after another.', 'applause', 'wrists'), 'crash', (X, e) => { for (let i = 0; i < 3; i++) X.wave(e, 3 + i * 1.3, 0.55, 0xffe8b0, { delay: 0.2 + i * 0.2 }); }, { if: once }],
  [f('paper', 'stagefire', 'Stage Fire', 'Where you let something go, the stage burns for 4 seconds.', 'splinters', 'longstrings'), 'crash', (X, e) => X.patch(e, 2.6, 4, 0.24, 'fire', 0xffa040), { if: once }],
]);
own('roll', [
  [c('brass', 'porridge', 'Spilt Porridge', 4, 'Where you land, porridge stays on the floor. Enemies stick in it and are hurt, for longer with each level.'), 'flop', (X, e, L) => X.patch(e, 2.6, 1.8 + 0.7 * L, 0.12 + 0.04 * L, 'liquid', 0xffb838, true)],
  [c('wood', 'growl', 'Growl', 4, 'After a hug or a landing, everything near you takes 10% more damage for 4 seconds.'), 'hug flop', (X, e, L) => X.mark(e, 5, 4, 0.1 * L, 0xffe0b0)],
], [
  [f('brass', 'breakfast', 'Second Breakfast', 'Landing draws in everything around, and it all goes off once more.', 'porridge', 'flop'), 'flop', (X, e) => { X.suck(e, 5.5, 0.4, 0xffc860); X.wave(e, 3.4, 0.9, 0xffc860, { delay: 0.45 }); }],
  [f('wood', 'biggrowl', 'A Very Big Growl', 'A hug, or landing on 3 or more, sends out 3 rings, each wider than the last.', 'growl', 'bulk'), 'hug flop', (X, e) => { for (let i = 0; i < 3; i++) X.wave(e, 3.4 + i * 1.6, 0.6, 0xffdca0, { delay: 0.1 + i * 0.22, stun: 0.3 }); }, { every: 2, if: (e) => e.type === 'hug' || e.count >= 3 }],
]);
// ---- The Long Way Home
own('fetch', [
  [c('wood', 'muddyball', 'Muddy Ball', 4, 'Where the ball hits, it leaves mud. It slows and hurts, for longer with each level.'), 'bonk', (X, e, L) => X.patch(e, 1.7, 1.4 + 0.5 * L, 0.1 + 0.04 * L, 'liquid', 0x9c6c44, true)],
  [c('felt', 'treats', 'A Treat', 2, 'Every fifth catch in a row heals 1 heart. At level 2, every third. Works every 12 seconds.', { rare: true }), 'catch', (X, e, L) => X.heal(1), { if: (e, L) => e.streak > 0 && e.streak % (L > 1 ? 3 : 5) === 0, every: 12 }],
], [
  [f('paper', 'pack', 'The Whole Pack', 'Every ball you catch sends 3 more after enemies.', 'muddyball', 'teeth'), 'catch', (X, e) => X.seek(e, 3, 0.45, 'ball', 0xf0903c)],
  [f('felt', 'bestfriend', 'Best Friend', 'After a bark, nothing can hurt you for 1 second, and you run faster for 3.', 'treats', 'bigbark', 1, 2), 'bark', (X) => { X.shield(1); X.haste(0.35, 3); }],
]);
own('hunt', [
  [c('wood', 'hairball', 'Hairballs', 4, 'A pounce leaves hairballs behind, 1 for each level. They go off under the next enemy.'), 'claw', (X, e, L) => X.mines(e, L, 0.8, 'hairball', 0xd8b890), { if: (e) => e.last }],
  [c('felt', 'purring', 'Purring', 3, 'After a pounce through 3 or more, nothing can hurt you for 0.6 seconds.'), 'pounce', (X, e, L) => X.shield(0.5 + 0.6 * L), { if: many(3) }],
], [
  [f('paper', 'scratchingpost', 'The Scratching Post', 'Every claw jumps on to 2 more enemies.', 'hairball', 'claws'), 'claw', (X, e) => X.chain(e, 2, 0.3, 0xffe8c0), { every: 0.1 }],
  [f('felt', 'catnap', 'Cat Nap', 'The last hit of a pounce sends everything near it to sleep for 1 second.', 'purring', 'patience'), 'claw', (X, e) => X.freeze(e, 3.6, 1, 0xc8c0ff), { if: (e) => e.last }],
]);
own('burrow', [
  [c('brass', 'radishes', 'Radishes', 4, 'Where you come out, you leave radishes, 1 for each level. They go off under the next enemy.'), 'popOut', (X, e, L) => X.mines(e, L, 0.85, 'radish', 0xff90b8)],
  [c('felt', 'dustcloud', 'Dust Cloud', 4, 'When you dig in, everything close is dazed for half a second, and longer with each level.'), 'dive', (X, e, L) => X.freeze(e, 3, 0.3 + 0.25 * L, 0xd8b890)],
], [
  [f('brass', 'kitchengarden', 'The Kitchen Garden', 'Every tunnel that falls in brings up 5 radishes.', 'radishes', 'paws'), 'collapse', (X, e) => X.mines(e, 5, 1, 'radish', 0xff90b8)],
  [f('wood', 'sandstorm', 'Sandstorm', 'You come out in a storm of sand, which stays for 4 seconds and slows what it hurts.', 'dustcloud', 'cavein'), 'popOut', (X, e) => X.patch(e, 3.6, 4, 0.2, 'smoke', 0xe8c890, true)],
]);
own('squawk', [
  [c('paper', 'loosefeathers', 'Loose Feathers', 4, 'A squawk on the beat sends feathers after enemies, 1 for each level.'), 'squawk', (X, e, L) => X.seek(e, L, 0.4, 'feather', 0x7ce08c), { if: (e) => e.on }],
  [c('wood', 'earworm', 'An Earworm', 4, 'A squawk on the beat stays in their heads: everything near you takes 8% more damage for 3 seconds.'), 'squawk', (X, e, L) => X.mark(e, 5, 3, 0.08 * L, 0xfff0a0), { if: (e) => e.on }],
], [
  [f('paper', 'wholeflock', 'The Whole Flock', 'When you say something back, and with a squawk at your loudest, 6 birds come down on enemies.', 'loosefeathers', 'lungs'), 'said squawk', (X) => X.rain(6, 0.7, 0x7ce08c), { every: 2.5, if: (e) => e.type === 'said' || (e.on && e.arc > 6) }],
  [f('wood', 'catchytune', 'A Catchy Tune', 'A squawk on the beat is passed on from one enemy to the next, 5 times.', 'earworm', 'goodear'), 'squawk', (X, e) => X.chain(e, 5, 0.45, 0xfff0a0), { if: (e) => e.on }],
]);
own('tail', [
  [c('paper', 'spines', 'Spines', 4, 'A tail that hits 2 or more loses spines, 1 for each level. They find enemies.'), 'crack', (X, e, L) => X.seek({ x: e.tx ?? e.x, z: e.tz ?? e.z }, L, 0.4, 'splinter', 0xd0e080), { if: many(2) }],
  [c('felt', 'sunbathing', 'Sunbathing', 3, 'When your tail has grown back, nothing can hurt you for 0.6 seconds, and you run faster. Both are longer with each level.'), 'grown', (X, e, L) => { X.shield(0.3 + 0.4 * L); X.haste(0.3, 1.5 + L); }],
], [
  [f('wood', 'pricklypear', 'Prickly Pears', 'The tip of your tail leaves a prickly pear where it lands, which goes off under the next enemy.', 'spines', 'splittip'), 'crack', (X, e) => X.mines({ x: e.tx ?? e.x, z: e.tz ?? e.z }, 1, 1.2, 'cactus', 0x8cd070), { if: many(1), every: 0.8 }],
  [f('paper', 'heatwave', 'Heat Wave', 'When you drop your tail, and when it is back, 2 hot rings go out from you.', 'sunbathing', 'snap'), 'dropTail grown', (X, e) => { X.wave(e, 4.2, 0.9, 0xffc060, { delay: 0.05 }); X.wave(e, 6.2, 0.7, 0xffd890, { delay: 0.3 }); }],
]);
// ---- The Way In
own('spear', [
  [c('wood', 'vines', 'Vines', 4, 'Where the spear stands, vines hold everything close for half a second, and longer with each level.'), 'planted', (X, e, L) => X.freeze(e, 2.6 + 0.2 * L, 0.3 + 0.25 * L, 0x9ce07c)],
  [c('paper', 'fireflies', 'Fireflies', 4, 'Every landing wakes fireflies, 1 for each level. They find enemies.'), 'jaguarLand', (X, e, L) => X.seek(e, L, 0.35, 'spark', 0xe8ff90)],
], [
  [f('wood', 'junglefloor', 'The Jungle Floor', 'Where the spear stands, thorns come up and stay for 4 seconds.', 'vines', 'longarm'), 'planted', (X, e) => X.patch(e, 2.8, 4, 0.22, 'thorns', 0x7cc858, true), { every: 0.8 }],
  [f('paper', 'firedance', 'The Fire Dance', 'Every landing sends 2 rings of fire across the floor.', 'fireflies', 'edge'), 'jaguarLand', (X, e) => { X.wave(e, 3.6, 0.5, 0xffb050, { delay: 0.12 }); X.wave(e, 5.4, 0.45, 0xffd080, { delay: 0.32 }); }, { every: 0.8 }],
]);
own('palms', [
  [c('paper', 'pollen', 'Pollen', 4, 'A full flower that goes off reaches other enemies near it, 1 for each level.'), 'letGo', (X, e, L) => X.chain(e, L, 0.45, 0xffd0f0), { if: (e) => e.full, every: 0.2 }],
  [c('felt', 'stillness', 'Stillness', 3, 'When you join your hands and 2 or more let go, nothing can hurt you for 0.6 seconds, and longer with each level.'), 'handsJoin', (X, e, L) => X.shield(0.2 + 0.4 * L), { if: many(2) }],
], [
  [f('paper', 'lotuspond', 'The Lotus Pond', 'Full flowers leave a pond behind, which hurts and slows for 4 seconds.', 'pollen', 'fullbloom'), 'letGo', (X, e) => X.patch(e, 2.4, 4, 0.2, 'liquid', 0xf0b0e8, true), { if: (e) => e.full }],
  [f('wood', 'onehand', 'One Hand Clapping', 'When you join your hands, 3 quiet rings go out from you.', 'stillness', 'pressure'), 'handsJoin', (X, e) => { for (let i = 0; i < 3; i++) X.wave(e, 3 + i * 1.7, 0.5, 0xffe8ff, { delay: 0.1 + i * 0.25 }); }, { if: many(1) }],
]);
own('phone', [
  [c('paper', 'likes', 'Likes', 4, 'A picture that lands sends little hearts after enemies, 1 for each level and 1 more.'), 'photoFall', (X, e, L) => X.seek(e, L + 1, 0.4, 'heart', 0xff9cd0)],
  [c('wood', 'filters', 'Filters', 4, 'Everything near a picture that lands takes 10% more damage for 4 seconds.'), 'photoFall', (X, e, L) => X.mark(e, 3.6, 4, 0.1 * L, 0xffd0a0)],
], [
  [f('paper', 'trending', 'Trending', 'A picture that lands brings 6 more down on other enemies.', 'likes', 'megapixels'), 'photoFall', (X) => X.rain(6, 0.7, 0xff9cd0), { every: 1 }],
  [f('wood', 'blackandwhite', 'Black And White', 'Where a picture lands, everything near it stands still for 1.4 seconds.', 'filters', 'autofocus'), 'photoFall', (X, e) => X.freeze(e, 3.8, 1.4, 0xf0f0ff), { every: 1 }],
]);
own('giant', [
  [c('wood', 'rubble', 'Rubble', 4, 'The third blow throws up stones, which fall on enemies. 1 for each level and 1 more.'), 'fistLand', (X, e, L) => X.rain(L + 1, 0.6, 0xc8b8d8), { if: (e) => e.big && !e.small }],
  [c('felt', 'dreamsand', 'Dream Sand', 4, 'The third blow makes everything near it drowsy for half a second, and longer with each level.'), 'fistLand', (X, e, L) => X.freeze(e, 3.4, 0.3 + 0.25 * L, 0xffe8a0), { if: (e) => e.big && !e.small }],
], [
  [f('wood', 'landslide', 'Landslide', 'Every blow leaves loose ground, which hurts and slows for 2 seconds.', 'rubble', 'widepalms'), 'fistLand', (X, e) => X.patch(e, 2.2, 2, 0.2, 'smoke', 0xd0b8e0, true), { if: once, every: 0.4 }],
  [f('felt', 'lullaby', 'Lullaby', 'Every sweep of the arm sends out 3 slow rings.', 'dreamsand', 'deepsleep'), 'giantSweep', (X, e) => { for (let i = 0; i < 3; i++) X.wave(e, 3.4 + i * 1.6, 0.6, 0xd8c8ff, { delay: 0.1 + i * 0.28, stun: 0.4 }); }],
]);
own('star', [
  [c('paper', 'stardust', 'Star Dust', 4, 'A star that collapses leaves glowing dust. It burns longer and harder with each level.'), 'starCollapse', (X, e, L) => X.patch(e, 2.6, 1.8 + 0.6 * L, 0.12 + 0.05 * L, 'glow', 0xd8b8ff), { if: (e) => !e.weak }],
  [c('brass', 'satellites', 'Satellites', 4, 'After a star collapses, satellites circle you for 5 seconds, 1 for each level.'), 'starCollapse', (X, e, L) => X.orbit(L, 5, 0.35, 0xc8d8ff), { if: (e) => !e.weak }],
], [
  [f('wood', 'nebula', 'Nebula', 'A star that collapses leaves a cloud that draws enemies in, then goes off once more.', 'stardust', 'collapse'), 'starCollapse', (X, e) => { X.patch(e, 4, 1.4, 0.15, 'smoke', 0xb890ff, true); X.suck(e, 6, 1.1, 0xc8a0ff); X.wave(e, 3.8, 1.1, 0xe0c8ff, { delay: 1.2 }); }, { if: (e) => !e.weak }],
  [f('paper', 'meteorshower', 'Meteor Shower', 'A star that collapses brings down 7 smaller ones.', 'satellites', 'corona'), 'starCollapse', (X) => X.rain(7, 0.75, 0xffd8a0), { if: (e) => !e.weak }],
]);
// ---- The Night Shift
own('lines', [
  [c('paper', 'drips', 'Flying Drips', 4, 'A shape that goes off sends drips of paint after enemies, 1 for each level and 1 more.'), 'shapeBang', (X, e, L) => X.seek(e, L + 1, 0.4, 'drip', 0x7cd8ff), { if: once }],
  [c('wood', 'wetpaint', 'Wet Paint', 4, 'When you close a shape, everything near it sticks for half a second, and longer with each level.'), 'shapeClosed', (X, e, L) => X.freeze(e, (e.radius || 2) + 0.6, 0.3 + 0.25 * L, 0xffffff)],
], [
  [f('wood', 'roundabout', 'Roundabout', 'A shape that goes off draws everything around into its middle, and goes off once more.', 'drips', 'widenozzle'), 'shapeBang', (X, e) => { X.suck(e, 5.5, 0.4, 0xffffff); X.wave(e, 3.2, 0.9, 0xffe890, { delay: 0.45 }); }, { if: once, every: 0.8 }],
  [f('paper', 'graffiti', 'Graffiti', 'When you set your paint off, 6 pots of paint fall on enemies.', 'wetpaint', 'brightpaint'), 'setOff', (X) => X.rain(6, 0.75, 0x7cd8ff), { every: 0.8 }],
]);
own('dough', [
  [c('brass', 'custard', 'Custard Filling', 4, 'A golden burst leaves custard on the floor. It slows and hurts, for longer with each level.'), 'doughBurst', (X, e, L) => X.patch(e, 2.1, 1.6 + 0.6 * L, 0.12 + 0.04 * L, 'liquid', 0xffdc70, true), { if: (e) => e.gold, every: 0.1 }],
  [c('wood', 'flourdust', 'Flour Dust', 4, 'Everything near your rolling pin takes 10% more damage for 3 seconds.'), 'pin', (X, e, L) => X.mark(e, 4.4, 3, 0.1 * L, 0xffffff)],
], [
  [f('paper', 'doughnut', 'The Doughnut', 'A golden burst is followed by a ring all the way round it.', 'custard', 'yeast'), 'doughBurst', (X, e) => X.wave(e, 4, 0.6, 0xffc8e8, { delay: 0.22 }), { if: (e) => e.gold, every: 0.1 }],
  [f('wood', 'bakersdozen', 'A Baker\'s Dozen', 'When the rolling pin sets off 2 lumps or more, 5 hot buns roll out. They go off under the next enemy.', 'flourdust', 'bigloaf'), 'pin', (X, e) => X.mines(e, 5, 0.9, 'bun', 0xf0b060), { if: (e) => e.of >= 2 }],
]);
own('mop', [
  [c('paper', 'soapbubbles', 'Soap Bubbles', 4, 'Every shock lets bubbles rise, 1 for each level and 1 more. They find enemies.'), 'shock', (X, e, L) => X.seek(e, L + 1, 0.4, 'bubble', 0xc8f4ff)],
  [c('wood', 'bananapeel', 'Banana Peel', 4, 'An enemy that slips hurts everything it slips into, harder with each level.'), 'slip', (X, e, L) => X.wave(e, 1.9, 0.2 + 0.12 * L, 0xfff0a0, { stun: 0.3 }), { every: 0.25 }],
], [
  [f('paper', 'thunderstorm', 'Thunderstorm', 'Every shock brings 5 bolts down on enemies.', 'soapbubbles', 'voltage'), 'shock', (X) => X.rain(5, 0.8, 0xfff080), { every: 0.8 }],
  [f('wood', 'spincycle', 'Spin Cycle', 'A shock draws everything around you together first, and then goes round once more.', 'bananapeel', 'widemop'), 'shock', (X, e) => { X.suck(e, 6, 0.45, 0xa8e8ff); X.wave(e, 3.6, 0.9, 0xc8f4ff, { delay: 0.5 }); }, { every: 0.8 }],
]);
own('cab', [
  [c('brass', 'tips', 'Tips', 4, 'Passengers who land leave coins, 1 for each level and 1 more. They find enemies.'), 'faresLand', (X, e, L) => X.seek(e, L + 1, 0.4, 'coin', 0xffd060), { if: (e) => e.fares > 0 }],
  [c('paper', 'skidmarks', 'Skid Marks', 4, 'Where you brake, the road burns. It burns longer and harder with each level.'), 'brake', (X, e, L) => X.patch(e, 2.4, 1.8 + 0.5 * L, 0.12 + 0.05 * L, 'fire', 0xffa040)],
], [
  [f('brass', 'jackpot', 'Jackpot', 'Braking with somebody in the cab and the meter at least a third full brings down 8 coins.', 'tips', 'meterrun'), 'brake', (X) => X.rain(8, 0.75, 0xffd060), { if: (e) => e.meter >= 0.33 && e.count > 0 }],
  [f('paper', 'burnout', 'Burn-Out', 'Braking sends out 2 rings of smoke, and you are 30% faster for 3 seconds.', 'skidmarks', 'turbo'), 'brake', (X, e) => { X.wave(e, 3.6, 0.8, 0xe8e0f0, { delay: 0.08, stun: 0.4 }); X.wave(e, 5.6, 0.6, 0xe8e0f0, { delay: 0.3, stun: 0.4 }); X.haste(0.3, 3); }],
]);
own('cables', [
  [c('paper', 'static', 'Static', 4, 'Every plug gives a shock to everything near it, harder with each level.'), 'plug', (X, e, L) => X.wave(e, 2.1, 0.2 + 0.1 * L, 0xa8e8ff), { every: 0.2 }],
  [c('felt', 'smalltalk', 'Small Talk', 3, 'After a call with 2 or more, you are 15% faster for 3 seconds, and your dash is ready sooner.'), 'call', (X, e, L) => { X.haste(0.15 * L, 3); X.dash(0.5 * L); }, { if: many(2) }],
], [
  [f('paper', 'overload', 'Overload', 'Every call blows 5 fuses, over the heads of enemies.', 'static', 'crosstalk'), 'call', (X) => X.rain(5, 0.8, 0xa8e8ff), { if: once, every: 0.8 }],
  [f('brass', 'conference', 'Conference Call', 'A call goes on to 5 enemies who are not on the line.', 'smalltalk', 'longcord'), 'call', (X, e) => X.chain(e, 5, 0.7, 0xffd890, e.uids), { if: once }],
]);
// ---- The Tide
own('bubble', [
  [c('brass', 'foam', 'Foam', 4, 'A bubble you pop leaves foam. It slows and hurts, for longer with each level.'), 'bigPop', (X, e, L) => X.patch(e, 2.6, 1.6 + 0.6 * L, 0.12 + 0.04 * L, 'foam', 0xe8fbff, true), { if: once }],
  [c('wood', 'seamines', 'Sea Mines', 4, 'A bubble that pops with somebody in it leaves mines, 1 for each level.'), 'bigPop', (X, e, L) => X.mines(e, L, 1, 'seamine', 0x7ce0e8), { if: many(1) }],
], [
  [f('wood', 'downthedrain', 'Down The Drain', 'Where a bubble pops, everything around is drawn in, and goes under once more.', 'foam', 'loudpop'), 'bigPop', (X, e) => { X.suck(e, 6, 0.5, 0xa8f0ff); X.wave(e, 3.4, 1, 0xc8f8ff, { delay: 0.55 }); }, { if: once }],
  [f('paper', 'depthcharges', 'Depth Charges', 'Popping a bubble with 2 or more in it brings down 6 depth charges.', 'seamines', 'thickair'), 'bigPop', (X) => X.rain(6, 0.9, 0x5c74b0), { if: many(2) }],
]);
own('cast', [
  [c('paper', 'shoal', 'A Shoal', 4, 'What you land brings little fish with it, 1 for each level and 1 more. They find enemies.'), 'fishLand', (X, e, L) => X.seek(e, L + 1, 0.4, 'fish', 0xffb860), { if: once }],
  [c('wood', 'splashing', 'A Big Splash', 4, 'What you land leaves a puddle. It slows and hurts, for longer with each level.'), 'fishLand', (X, e, L) => X.patch(e, 2.3, 1.6 + 0.6 * L, 0.12 + 0.04 * L, 'liquid', 0x7cd4f0, true), { if: once }],
], [
  [f('paper', 'feedingfrenzy', 'Feeding Frenzy', 'When a hook sets, 3 more enemies are bitten.', 'shoal', 'sharphooks'), 'hookSet', (X, e) => X.chain(e, 3, 0.6, 0xffd0a0), { every: 0.2 }],
  [f('wood', 'highsea', 'High Sea', 'What you land sends out 2 waves, one after the other.', 'splashing', 'longrod'), 'fishLand', (X, e) => { X.wave(e, 3.8, 0.7, 0x9ce4ff, { delay: 0.2 }); X.wave(e, 5.8, 0.6, 0xc8f4ff, { delay: 0.45 }); }, { if: once }],
]);
own('ring', [
  [c('brass', 'buoys', 'Buoys', 4, 'Every ring you catch leaves a buoy circling you for 3 seconds. It hits harder with each level.'), 'ringHome', (X, e, L) => X.orbit(1, 3, 0.2 + 0.1 * L, 0xffa860), { every: 0.2 }],
  [c('felt', 'suncream', 'Sun Cream', 3, 'After you blow the whistle, nothing can hurt you for half a second, and longer with each level.'), 'whistle', (X, e, L) => X.shield(0.1 + 0.4 * L), { every: 3 }],
], [
  [f('brass', 'beachpatrol', 'Beach Patrol', 'When you blow the whistle, 6 buoys circle you for 5 seconds.', 'buoys', 'sparering'), 'whistle', (X) => X.orbit(6, 5, 0.4, 0xffa860), { every: 4 }],
  [f('felt', 'everybodyout', 'Everybody Out', 'When you blow the whistle, everything within a long way stands still for 1 second.', 'suncream', 'loudwhistle'), 'whistle', (X, e) => X.freeze(e, 7, 1, 0xfff0c0), { every: 2.5 }],
]);
own('shells', [
  [c('wood', 'barnacles', 'Barnacles', 4, 'A shell that bursts leaves barnacles, 1 for each level. They go off under the next enemy.'), 'shellBurst', (X, e, L) => X.mines(e, L, 0.9, 'barnacle', 0xffd8b0)],
  [c('felt', 'freshpaint', 'Fresh Paint', 3, 'When you move into a shell, nothing can hurt you for half a second, and you run faster. Both are longer with each level.'), 'moveIn', (X, e, L) => { X.shield(0.2 + 0.35 * L); X.haste(0.25, 1 + L); }],
], [
  [f('wood', 'reef', 'The Reef', 'Where a shell bursts, coral grows. It hurts and slows for 4 seconds.', 'barnacles', 'sharpclaws'), 'shellBurst', (X, e) => X.patch(e, 2.8, 4, 0.22, 'thorns', 0xff9c80, true)],
  [f('felt', 'grandtour', 'The Grand Tour', 'Moving into a shell sends out 2 rings of sand.', 'freshpaint', 'nextdoor'), 'moveIn', (X, e) => { X.wave(e, 3.8, 0.9, 0xffe0a0, { delay: 0.05, stun: 0.4 }); X.wave(e, 5.8, 0.7, 0xffe8c0, { delay: 0.3, stun: 0.4 }); }],
]);
own('streams', [
  [c('paper', 'driftwood', 'Driftwood', 4, 'Every surge carries driftwood at enemies, 1 piece for each level and 1 more.'), 'surge', (X, e, L) => X.seek(e, L + 1, 0.45, 'splinter', 0xd8a878)],
  [c('wood', 'seamist', 'Sea Mist', 4, 'Everything near a whirlpool that bursts takes 10% more damage for 4 seconds.'), 'whirlBurst', (X, e, L) => X.mark(e, 4, 4, 0.1 * L, 0xe0f4ff), { if: once }],
], [
  [f('paper', 'flashflood', 'Flash Flood', 'Every surge brings 6 big drops down on enemies.', 'driftwood', 'saltwater'), 'surge', (X) => X.rain(6, 0.75, 0x7cd4ff), { every: 0.8 }],
  [f('wood', 'fogbank', 'Fog Bank', 'A whirlpool that bursts leaves fog, which hurts and slows for 4 seconds.', 'seamist', 'widestream'), 'whirlBurst', (X, e) => X.patch(e, 3.4, 4, 0.2, 'smoke', 0xd8ecf8, true), { if: once }],
]);

export const NEWPERKS = [...SHARED, ...Object.values(OWN).flatMap((o) => o.perks)];
export const NEWFUSIONS = [...SHARED_FUSIONS, ...Object.values(OWN).flatMap((o) => o.fusions)];
export const answersOf = Object.fromEntries(Object.keys(OWN).map((k) => [k, RULES.filter((r) => r.kit === k).map((r) => ({ ...r, on: new Set(r.on.split(' ')) }))]));
/** A hero's whole pool: what it had, what everybody shares, and its own two. */
export const poolOf = (kit, had) => [...new Set([...had, 'heart', 'feet', 'second', 'lining', 'mend', 'hush', 'wedge', ...(kit === 'sew' ? [] : ['brittle']), ...SHARED.map((q) => q.id), ...(OWN[kit]?.perks ?? []).map((q) => q.id)])];

// How many levels each older charm really has. Whatever is not here keeps what its own line says.
const FIVE = ['heart', 'sharp', 'hem', 'stitch', 'crisp', 'wick', 'bayonets', 'steep', 'flail', 'bulk', 'teeth', 'claws', 'paws', 'lungs', 'snap', 'edge', 'pressure', 'megapixels', 'heavyhands', 'corona', 'brightpaint', 'yeast', 'voltage', 'meterrun', 'crosstalk', 'thickair', 'sharphooks', 'hardfoam', 'sharpclaws', 'saltwater'];
// These change how many of something there are, or how long one waits: three is as far as that goes.
const THREE = ['mend', 'patience', 'shaken', 'quickhands', 'quickoven', 'dusk', 'wedge', 'mainspring', 'clearline', 'cushion', 'bouncy', 'wideeyes', 'seats', 'roomy', 'sticky', 'extraline', 'extrahooks', 'sparering', 'squatter', 'longcurrent',
  'prisms', 'drifts', 'bags', 'corners', 'squeaks', 'pots', 'molehills', 'chimes', 'stones', 'puffballs', 'bowls', 'signs', 'standingstones', 'moonrocks', 'paintdrums', 'floursacks', 'buckets', 'parkingmeters', 'phoneboxes', 'airtanks', 'lobsterpots', 'beachballs', 'sandcastles', 'morebarrels'], TWO = ['lining'];
export const levelsOf = (q) => (FIVE.includes(q.id) ? 5 : THREE.includes(q.id) ? 3 : TWO.includes(q.id) ? 2 : q.max === 2 && !q.rare ? 4 : q.max);
export const FUSION_LEVELS = 3;
