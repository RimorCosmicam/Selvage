// The fifth story's own definitions: The Tide. defs.js spreads these into its lists.
export const TOOLS = [
  // bubble. many: at once; r: how big it starts; room: who fits in; v: how fast it rolls; far: how far from you; rub: what touching it does; pop: what the bang does; next: seconds until another.
  { id: 'brasshorn', kit: 'bubble', name: 'The Brass Horn', desc: 'One fine big bubble at a time.', icon: 'brasshorn', damage: 15, many: 1, r: 1, room: 6, v: 9, far: 13, rub: 0.36, pop: 2.3, next: 0.45 },
  { id: 'organpipes', kit: 'bubble', name: 'The Organ Pipes', desc: 'Three smaller bubbles, one after another.', icon: 'organpipes', damage: 11, many: 3, r: 0.78, room: 3, v: 10.5, far: 13, rub: 0.3, pop: 1.55, next: 0.55 },
  { id: 'shipshorn', kit: 'bubble', name: 'The Ship\'s Horn', desc: 'One enormous bubble. It takes its time, and it takes everybody.', icon: 'shipshorn', damage: 19, many: 1, r: 1.3, room: 9, v: 6.4, far: 11, rub: 0.34, pop: 2.6, next: 0.8 },
  // cast. hooks: how many can be on at once; reel: what landing one does; far: how far it can be cast; beat: seconds from slack to taut and back.
  { id: 'splitcane', kit: 'cast', name: 'The Split Cane', desc: 'Two hooks, and a feeling for when they bite.', icon: 'splitcane', damage: 14, reel: 2.1, hooks: 2, far: 12, cd: 0.42, beat: 1.25 },
  { id: 'longline', kit: 'cast', name: 'The Long Line', desc: 'Five hooks, one after another. Small fish, but a lot of them.', icon: 'longline', damage: 10, reel: 1.55, hooks: 5, far: 11, cd: 0.27, beat: 1.4 },
  { id: 'searod', kit: 'cast', name: 'The Sea Rod', desc: 'One hook. It is for the one that got away.', icon: 'searod', damage: 22, reel: 3.1, hooks: 1, far: 15, cd: 0.55, beat: 1.1 },
  // ring. rings: how many; v: thrown; drift: how fast they float home; rush: what the whistle makes of them.
  { id: 'lifering', kit: 'ring', name: 'The Life Ring', desc: 'Three of them. They always come back.', icon: 'lifering', damage: 14, rings: 3, r: 1, v: 17, drift: 3.2, rush: 1.9, far: 10 },
  { id: 'rescuecan', kit: 'ring', name: 'The Rescue Can', desc: 'Two, and they mean it.', icon: 'rescuecan', damage: 21, rings: 2, r: 0.9, v: 22, drift: 3.9, rush: 2.1, far: 12 },
  { id: 'armbands', kit: 'ring', name: 'The Armbands', desc: 'Six small ones, all over the water.', icon: 'armbands', damage: 8.6, rings: 6, r: 0.72, v: 16, drift: 2.8, rush: 1.75, far: 9 },
  // shells. wear: how long each lasts, against the ordinary; crack: what a cracked one does when it is thrown.
  { id: 'seashells', kit: 'shells', name: 'The Beach', desc: 'Whatever was lying about.', icon: 'seashells', damage: 15, wear: 1, crack: 2.4 },
  { id: 'tincans', kit: 'shells', name: 'The Tin Cans', desc: 'Not made for living in. They dent, and they go off beautifully.', icon: 'tincans', damage: 13.5, wear: 0.65, crack: 3.4 },
  { id: 'goodchina', kit: 'shells', name: 'The Good China', desc: 'It lasts, if you are careful. You hit harder in it.', icon: 'goodchina', damage: 18, wear: 1.35, crack: 1.9 },
  // streams. len and wide: of one; life: seconds it runs; most: at once; swell: what the surge does.
  { id: 'inkpen', kit: 'streams', name: 'The Blue Ink', desc: 'A clear hand. It runs a little.', icon: 'inkpen', damage: 10.8, len: 9.5, wide: 1.15, life: 5, most: 5, cd: 0.52, swell: 1.7 },
  { id: 'seachart', kit: 'streams', name: 'The Sea Chart', desc: 'Long, thin currents that lie there for a good while.', icon: 'seachart', damage: 8.8, len: 14, wide: 0.9, life: 7, most: 6, cd: 0.46, swell: 1.6 },
  { id: 'stormnote', kit: 'streams', name: 'The Storm Warning', desc: 'Short, broad and very sudden.', icon: 'stormnote', damage: 14.2, len: 7, wide: 1.55, life: 3.6, most: 4, cd: 0.66, swell: 2 },
];

export const WAYS = {
  bubble: { id: 'bubble', name: 'One big breath', tool: 'Horn', main: 'Blow a bubble and roll it, hold', other: 'Pop it', prop: 'air tanks', best: 'Most in one bubble' },
  cast: { id: 'cast', name: 'Something is biting', tool: 'Rod', main: 'Cast at the cursor, hold', other: 'Reel them in', prop: 'lobster pots', best: 'Biggest catch' },
  ring: { id: 'ring', name: 'It floats back', tool: 'Float', main: 'Throw a ring, hold', other: 'Blow the whistle', prop: 'beach balls', best: 'Most swept in at once' },
  shells: { id: 'shells', name: 'Moving house', tool: 'Shells', main: 'Use the shell you are in, hold', other: 'Throw it, and move into the next', prop: 'sandcastles', best: 'Most hit with one shell' },
  streams: { id: 'streams', name: 'Where the water goes', tool: 'Letter', main: 'Pour out a current, hold', other: 'Let it surge', prop: 'barrels', best: 'Most swept away at once' },
};

const ALL = ['heart', 'feet', 'second', 'lining', 'mend', 'brittle', 'wedge'];
export const SWIMMERS = [
  { id: 'divingbell', story: 'tide', name: 'The Diving Bell', icon: 'divingbell', kit: 'bubble', desc: 'Blows a big bubble and rolls it wherever you point. It swallows small enemies and the things they throw, and grows with each one. Then pop it, and everything near it is hurt. 1 more heart.', line: 'They lowered you down, and then the rope came down after you. You took it as permission.',
    hearts: 1, speed: 1, reach: 0, charges: 1, subs: ['propeller', 'swordfish', 'treasurechest', 'blowfish', 'octopus'], perks: [...ALL, 'thickair', 'deepbreath', 'roomy', 'loudpop', 'quickbreath', 'sherbet', 'buoyancy', 'airtanks'] },
  { id: 'fisher', story: 'tide', name: 'The Angler', icon: 'fisher', kit: 'cast', desc: 'Casts a long way and hooks whatever is there. The line goes slack and taut. Reel in when it is taut, and they fly over your shoulder and land on the others.', line: 'You were sitting on the end of the pier when it came up past your boots. You moved the chair back.',
    hearts: 0, speed: 1, reach: 0, charges: 1, subs: ['worms', 'spinners', 'landingnet', 'gulls', 'looseflies'], perks: [...ALL, 'sharphooks', 'extrahooks', 'longrod', 'goodear', 'heavyline', 'livebait', 'goodcatch', 'lobsterpots'] },
  { id: 'lifeguard', story: 'tide', name: 'The Lifeguard', icon: 'lifeguard', kit: 'ring', desc: 'Throws rings that land on enemies and then float slowly back to you. Blow the whistle, and all of them come at once, with everything in their way.', line: 'Nobody has ever been lost on your beach. There is only a good deal more beach than there was.',
    hearts: 0, speed: 1.08, reach: 0, charges: 1, subs: ['starfish', 'surfboard', 'redflags', 'megaphone', 'icelollies'], perks: [...ALL, 'hardfoam', 'sparering', 'widering', 'strongcurrent', 'loudwhistle', 'goodswimmer', 'skipping', 'beachballs'] },
  { id: 'hermitcrab', story: 'tide', name: 'The Hermit Crab', icon: 'hermitcrab', kit: 'shells', desc: 'Lives in one shell after another, and each is a different weapon. Shells crack as they are used, and a cracked one bursts hardest when it is thrown. Wait too long, and it breaks. 2 more hearts, but slow.', line: 'It has lived in eleven houses. It liked the jam jar best.',
    hearts: 2, speed: 0.93, reach: 0, charges: 1, subs: ['urchins', 'shrimps', 'pearls', 'bucketspade', 'razorclams'], perks: [...ALL, 'sharpclaws', 'hardshell', 'nextdoor', 'brokenpieces', 'squatter', 'housewarming', 'seaecho', 'sandcastles'] },
  { id: 'bottle', story: 'tide', name: 'The Bottled Message', icon: 'bottle', kit: 'streams', desc: 'Pours currents across the floor, and enemies are carried off in them. Where two currents cross there is a whirlpool. Then let all of it surge. 1 heart fewer, but 2 dashes.', line: 'Somebody threw it in, a long time ago. It has been trying to be delivered ever since.',
    hearts: -1, speed: 1.05, reach: 0, charges: 2, subs: ['paperfleet', 'corks', 'squidink', 'foghorn', 'inkdrops'], perks: [...ALL, 'saltwater', 'widestream', 'longcurrent', 'deepwhirl', 'highwater', 'wellcorked', 'twocurrents', 'morebarrels'] },
];

const guardian = (id, name, radius) => ({ id, name, radius, heavy: true, boss: true });
export const crowdOf = (foe) => [
  foe('flipflop', 'Lost Flip-Flop', 'button', 0.74, 21, 4, 1), // the lesson
  // The High Street
  foe('puddle', 'Puddle', 'button', 0.78, 21, 4, 1),
  foe('wetnews', 'Wet Newspaper', 'moth', 0.8, 16, 4.1, 1.2, { fly: 1.3 }),
  foe('shopcart', 'Shopping Trolley', 'charge', 0.9, 30, 3.2, 1.8),
  // The Drowned School
  foe('inkblot', 'Ink Blot', 'button', 0.76, 21, 4, 1),
  foe('classdart', 'Paper Dart', 'moth', 0.78, 16, 4.2, 1.2, { fly: 1.3 }),
  foe('satchelcrab', 'Satchel Crab', 'thimble', 0.88, 31, 2.8, 1.8),
  foe('schoolbell', 'The Bell For Lunch', 'burst', 0.82, 28, 3.4, 1.7),
  // The Swimming Pool
  foe('rubberduck', 'Rubber Duck', 'button', 0.78, 21, 4, 1),
  foe('goggles', 'Lost Goggles', 'moth', 0.78, 16, 4.2, 1.2, { fly: 1.2 }),
  foe('floatie', 'Swim Float', 'spin', 0.86, 28, 3.2, 1.8),
  foe('lockerkey', 'Locker 40', 'hop', 0.86, 29, 3, 1.7),
  // Kelp Park
  foe('conker', 'Sea Conker', 'button', 0.76, 22, 4.1, 1),
  foe('jellykite', 'Kite Jelly', 'moth', 0.84, 16, 4.2, 1.2, { fly: 1.5 }),
  foe('parkbench', 'Park Bench', 'bolster', 1.16, 85, 2.3, 3, { heavy: true }),
  foe('squirrelfish', 'Squirrel Fish', 'hop', 0.84, 28, 3.1, 1.7),
  // The Pier
  foe('pennycoin', 'Bent Penny', 'button', 0.76, 22, 4.2, 1),
  foe('thiefgull', 'Chip Thief', 'moth', 0.82, 16, 4.4, 1.2, { fly: 1.5 }),
  foe('candyfloss', 'Candyfloss', 'lamp', 0.84, 20, 2.5, 2),
  foe('dodgem', 'Loose Dodgem', 'charge', 0.94, 31, 3.3, 1.8),
  // The Ferry
  foe('ropecoil', 'Coil Of Rope', 'button', 0.8, 22, 4.1, 1),
  foe('sailcap', 'Somebody\'s Cap', 'moth', 0.8, 16, 4.3, 1.2, { fly: 1.3 }),
  foe('deckquoit', 'Deck Quoit', 'spin', 0.84, 30, 3.3, 1.8),
  foe('suitcase', 'Unclaimed Case', 'thimble', 0.9, 32, 2.8, 1.8),
  // The Bandstand
  foe('crotchet', 'Wrong Note', 'button', 0.76, 22, 4.2, 1),
  foe('sheetray', 'Sheet Music Ray', 'moth', 0.86, 16, 4.3, 1.2, { fly: 1.3 }),
  foe('musicstand', 'Music Stand', 'sweep', 0.84, 32, 2.8, 1.9),
  foe('drumcrab', 'Snare Crab', 'hop', 0.88, 30, 3, 1.7),
  // The Aquarium
  foe('gravel', 'Coloured Gravel', 'button', 0.76, 22, 4.2, 1),
  foe('clownfish', 'Somebody\'s Clownfish', 'moth', 0.8, 16, 4.4, 1.2, { fly: 1.3 }),
  foe('plasticchest', 'Plastic Chest', 'burst', 0.86, 30, 3.3, 1.7),
  foe('pufferfish', 'Pufferfish', 'spin', 0.88, 31, 3.2, 1.8),
  // The Submarine
  foe('rivet', 'Loose Rivet', 'button', 0.74, 23, 4.3, 1),
  foe('dialfish', 'Dial Fish', 'moth', 0.8, 17, 4.4, 1.2, { fly: 1.3 }),
  foe('valvewheel', 'Valve Wheel', 'spin', 0.86, 31, 3.3, 1.8),
  foe('torpedo', 'Small Torpedo', 'charge', 0.88, 31, 3.5, 1.8),
  // Coral Station
  foe('polyp', 'Polyp', 'button', 0.78, 23, 4.1, 1),
  foe('ticketskate', 'Ticket Skate', 'moth', 0.84, 17, 4.3, 1.2, { fly: 1.2 }),
  foe('luggagecrab', 'Luggage Crab', 'thimble', 0.9, 33, 2.8, 1.8),
  foe('stationlamp', 'Platform Lamp', 'sweep', 0.86, 33, 2.8, 1.9),
  // The Sunken Library
  foe('bookmark', 'Bookmark', 'button', 0.76, 23, 4.2, 1),
  foe('openbook', 'Swimming Book', 'moth', 0.84, 17, 4.4, 1.2, { fly: 1.4 }),
  foe('dictionary', 'The Dictionary', 'bolster', 1.12, 85, 2.3, 3, { heavy: true }),
  foe('datestamp', 'Date Stamp', 'hop', 0.84, 30, 3.1, 1.7),
  // The Whale
  foe('krill', 'Krill', 'button', 0.74, 23, 4.4, 1),
  foe('oldlantern', 'Swallowed Lantern', 'lamp', 0.84, 21, 2.6, 2),
  foe('barnacle', 'Barnacle', 'burst', 0.86, 31, 3.2, 1.7),
  foe('rowboat', 'Half A Rowing Boat', 'charge', 0.94, 32, 3.3, 1.8),
  // The Bone Reef
  foe('knuckle', 'Knuckle', 'button', 0.78, 23, 4.3, 1),
  foe('bonefish', 'Bonefish', 'moth', 0.84, 17, 4.5, 1.2, { fly: 1.3 }),
  foe('vertebra', 'Vertebra', 'spin', 0.88, 32, 3.3, 1.8),
  foe('clawbone', 'The Claw', 'sweep', 0.88, 33, 2.9, 1.9),
  // The Wreck
  foe('doubloon', 'Doubloon', 'button', 0.76, 23, 4.3, 1),
  foe('ragflag', 'Torn Flag', 'moth', 0.86, 17, 4.4, 1.2, { fly: 1.5 }),
  foe('powderkeg', 'Powder Keg', 'burst', 0.88, 31, 3.4, 1.7),
  foe('seachest', 'Sea Chest', 'hop', 0.9, 32, 3, 1.7),
  // The Lantern Field
  foe('glowworm', 'Sea Spark', 'button', 0.76, 23, 4.4, 1),
  foe('moonjelly', 'Moon Jelly', 'moth', 0.86, 17, 4.3, 1.2, { fly: 1.6 }),
  foe('seapen', 'Sea Pen', 'sweep', 0.84, 34, 2.9, 1.9),
  foe('lanternfish', 'Lantern Fish', 'charge', 0.9, 32, 3.4, 1.8),
  // The Trench
  foe('pebbleface', 'Something Round', 'button', 0.8, 24, 4.3, 1),
  foe('gulper', 'Gulper', 'charge', 0.94, 33, 3.4, 1.8),
  foe('ghostshrimp', 'Ghost Shrimp', 'moth', 0.8, 17, 4.5, 1.2, { fly: 1.3 }),
  foe('oldmine', 'Old Mine', 'burst', 0.9, 33, 3.3, 1.7),
  // The Vents
  foe('cinder', 'Wet Cinder', 'button', 0.78, 24, 4.4, 1),
  foe('ashray', 'Ash Ray', 'moth', 0.86, 17, 4.5, 1.2, { fly: 1.3 }),
  foe('tubeworm', 'Tube Worms', 'thimble', 0.9, 35, 2.7, 1.8),
  foe('hotcrab', 'Boiled Crab', 'hop', 0.88, 32, 3.1, 1.7),
  // The Plug
  foe('hairclip', 'Everything Lost', 'button', 0.78, 24, 4.5, 1),
  foe('soapfish', 'Last Bit Of Soap', 'moth', 0.82, 17, 4.6, 1.2, { fly: 1.3 }),
  foe('oldtoy', 'Bath Toy', 'burst', 0.88, 33, 3.4, 1.7),
  foe('plughole', 'Small Whirl', 'spin', 0.9, 34, 3.4, 1.8),
  guardian('deckchair', 'The Deckchair', 1.3),
  guardian('postbox', 'The Postbox', 1.4),
  guardian('register', 'The Register', 1.5),
  guardian('deepend', 'The Deep End', 1.5),
  guardian('swanboat', 'The Swan Boat', 1.6),
  guardian('pennymachine', 'The Penny Machine', 1.5),
  guardian('anchor', 'The Anchor', 1.6),
  guardian('tuba', 'The Tuba', 1.5),
  guardian('bigtank', 'The Biggest Tank', 1.6),
  guardian('periscope', 'The Periscope', 1.5),
  guardian('latetrain', 'The Late Train', 1.7),
  guardian('overdue', 'The Overdue Book', 1.6),
  guardian('heartbeat', 'The Heartbeat', 1.6),
  guardian('oldjaw', 'The Old Jaw', 1.7),
  guardian('figurehead', 'The Figurehead', 1.5),
  guardian('anglerlight', 'The Angler Light', 1.6),
  guardian('theweight', 'The Weight', 1.7),
  guardian('smoker', 'The Chimney', 1.5),
  guardian('undertow', 'The Undertow', 1.9),
];

export const PLACES = [
  { id: 'beachhut', name: 'The Beach Hut', line: 'A towel, a kettle, and sand in everything.', rule: null, ruleText: '', icon: 'beachhut',
    boss: 'deckchair', foes: ['flipflop'], adds: ['flipflop'], tough: 0.3, calm: 1, lesson: true, story: 'tide' }, // only in the lesson
  { id: 'highstreet', name: 'The High Street', line: 'The shops are open. Nobody has told the sea to wait outside.', rule: 'swell',
    ruleText: 'Waves roll up the street, always from the same end, and carry everybody along. Every wave has a gap in it.', icon: 'highstreet', boss: 'postbox', foes: ['puddle', 'wetnews', 'shopcart'], adds: ['puddle'], tough: 0.85, calm: 1 },
  { id: 'school', name: 'The Drowned School', line: 'The clock says ten to three. It is always ten to three.', rule: 'desks',
    ruleText: 'Three rows of desks drift to and fro. Dash into one, and the whole row shoots off and knocks over what it meets.', icon: 'school', boss: 'register', foes: ['inkblot', 'classdart', 'satchelcrab', 'schoolbell'], adds: ['inkblot', 'classdart'], tough: 1, calm: 0.95 },
  { id: 'pool', name: 'The Swimming Pool', line: 'No running, no diving, no lifeguard on duty.', rule: 'laps',
    ruleText: 'The lanes run opposite ways, and carry you along. At the whistle they turn, and whoever is close to the end hits the wall.', icon: 'pool', boss: 'deepend', foes: ['rubberduck', 'goggles', 'floatie', 'lockerkey'], adds: ['rubberduck', 'goggles'], tough: 1, calm: 0.95 },
  { id: 'kelppark', name: 'The Kelp Park', line: 'Please keep off the grass. The grass has not read it.', rule: 'kelp',
    ruleText: 'In the tall kelp nothing can see you, and what you hit from there is hurt more. Now and then a patch closes on whatever is inside.', icon: 'kelppark', boss: 'swanboat', foes: ['conker', 'jellykite', 'parkbench', 'squirrelfish'], adds: ['conker', 'jellykite'], tough: 1, calm: 0.9 },
  { id: 'pier', name: 'The Pier', line: 'The end of it is still up. The lights on it are still on.', rule: 'planks',
    ruleText: 'Boards creak, and then they break, and there is only sea there for a while. Enemies that fall in climb out much the worse for it.', icon: 'pier', boss: 'pennymachine', foes: ['pennycoin', 'thiefgull', 'candyfloss', 'dodgem'], adds: ['pennycoin', 'thiefgull'], tough: 1, calm: 0.9 },
  { id: 'ferry', name: 'The Ferry', line: 'It still goes over twice a day. There is no longer an other side.', rule: 'deckroll',
    ruleText: 'The deck tips, and barrels come rolling down it in three lines. Then it tips back, and they come the other way.', icon: 'ferry', boss: 'anchor', foes: ['ropecoil', 'sailcap', 'deckquoit', 'suitcase'], adds: ['ropecoil', 'sailcap'], tough: 1, calm: 0.88 },
  { id: 'bandstand', name: 'The Bandstand', line: 'They went on playing. You can hear it, from underneath.', rule: 'bubbles',
    ruleText: 'Great bubbles come up through the four gratings. They lift enemies into the air, and burst. One of them keeps you safe while you are in it.', icon: 'bandstand', boss: 'tuba', foes: ['crotchet', 'sheetray', 'musicstand', 'drumcrab'], adds: ['crotchet', 'sheetray'], tough: 1, calm: 0.88 },
  { id: 'aquarium', name: 'The Aquarium', line: 'It was the only dry room in town. Somebody has tapped on the glass.', rule: 'panes',
    ruleText: 'Cracks run across one of the great panes. Then it gives, and the water crosses the floor in one straight rush.', icon: 'aquarium', boss: 'bigtank', foes: ['gravel', 'clownfish', 'plasticchest', 'pufferfish'], adds: ['gravel', 'clownfish'], tough: 1.35, calm: 0.86 },
  { id: 'submarine', name: 'The Submarine', line: 'It came to look for the town. It is still looking.', rule: 'bulkheads',
    ruleText: 'One of the four rooms fills with water. Turn the wheel in the middle, and it is the room across from it that floods.', icon: 'submarine', boss: 'periscope', foes: ['rivet', 'dialfish', 'valvewheel', 'torpedo'], adds: ['rivet', 'dialfish'], tough: 1.35, calm: 0.86 },
  { id: 'coralstation', name: 'The Coral Station', line: 'All trains are delayed, says the board. It has grown a little pink.', rule: 'coral',
    ruleText: 'Coral grows up along two lines and stops everything. Dash through it, and it breaks, and the pieces hit whatever is behind.', icon: 'coralstation', boss: 'latetrain', foes: ['polyp', 'ticketskate', 'luggagecrab', 'stationlamp'], adds: ['polyp', 'ticketskate'], tough: 1.35, calm: 0.85 },
  { id: 'library', name: 'The Sunken Library', line: 'Silence, please. It has never been so well kept.', rule: 'pageturn',
    ruleText: 'All the books begin to turn, and draw everybody round and in. When they stop, whatever is in the middle is hit by every one of them.', icon: 'library', boss: 'overdue', foes: ['bookmark', 'openbook', 'dictionary', 'datestamp'], adds: ['bookmark', 'openbook'], tough: 1.35, calm: 0.85 },
  { id: 'bigwhale', name: 'The Whale', line: 'It did not mean to. It says so, very slowly.', rule: 'gulp',
    ruleText: 'It breathes in, and draws everybody to the back. Then it breathes out, and the spray comes up along the middle.', icon: 'bigwhale', boss: 'heartbeat', foes: ['krill', 'oldlantern', 'barnacle', 'rowboat'], adds: ['krill', 'oldlantern'], tough: 1.35, calm: 0.85 },
  { id: 'bonereef', name: 'The Bone Reef', line: 'Something lay down here, once, and was comfortable.', rule: 'ribs',
    ruleText: 'Two of the four pairs of ribs close over the floor. Stand between the shadows.', icon: 'bonereef', boss: 'oldjaw', foes: ['knuckle', 'bonefish', 'vertebra', 'clawbone'], adds: ['knuckle', 'bonefish'], tough: 1.35, calm: 0.85 },
  { id: 'wreck', name: 'The Wreck', line: 'It went down with a full cargo and a very good dinner.', rule: 'cannons',
    ruleText: 'Six old cannons stand round the deck. Their fuses burn, and they fire straight across. Tread on a fuse to put it out.', icon: 'wreck', boss: 'figurehead', foes: ['doubloon', 'ragflag', 'powderkeg', 'seachest'], adds: ['doubloon', 'ragflag'], tough: 1.35, calm: 0.84 },
  { id: 'lanternfield', name: 'The Lantern Field', line: 'They were stars, the first time you looked.', rule: 'jellies',
    ruleText: 'Five great jellyfish hang over the floor. When they glow they are about to sting. Dash through one, and it stings the enemies near it instead.', icon: 'lanternfield', boss: 'anglerlight', foes: ['glowworm', 'moonjelly', 'seapen', 'lanternfish'], adds: ['glowworm', 'moonjelly'], tough: 1.35, calm: 0.84 },
  { id: 'trench', name: 'The Trench', line: 'It is very quiet, and it leans on you.', rule: 'pressure',
    ruleText: 'The dark closes in from the edge, and it crushes whatever it reaches. Stay near the middle until it lets go.', icon: 'trench', boss: 'theweight', foes: ['pebbleface', 'gulper', 'ghostshrimp', 'oldmine'], adds: ['pebbleface', 'ghostshrimp'], tough: 1.35, calm: 0.82 },
  { id: 'vents', name: 'The Vents', line: 'The only warm place left, and somebody already lives there.', rule: 'geysers',
    ruleText: 'Seven vents smoke, and then they blow, one after another round the ring. Whatever is on one goes up with it.', icon: 'vents', boss: 'smoker', foes: ['cinder', 'ashray', 'tubeworm', 'hotcrab'], adds: ['cinder', 'ashray'], tough: 1.35, calm: 0.82 },
  { id: 'plug', name: 'The Plug', line: 'It is on a chain, like any other.', rule: 'drain',
    ruleText: 'The places you passed come back. At the end, the water runs to the middle, and takes you with it. Hold on to a link of the chain.', icon: 'plug', boss: 'undertow', foes: ['hairclip', 'soapfish', 'oldtoy', 'plughole'], adds: ['hairclip', 'soapfish'], tough: 1.9, calm: 0.66, last: true },
];

export const perksOf = (c) => [
  // bubble
  c('paper', 'thickair', 'Thick Air', 'thickair', 3, 'Bubbles do 35% more damage.'),
  c('brass', 'deepbreath', 'Deep Breath', 'deepbreath', 2, 'Bubbles are 20% bigger.'),
  c('wood', 'roomy', 'Room For More', 'roomy', 2, 'Each bubble holds 2 more enemies.'),
  c('wood', 'loudpop', 'A Loud Pop', 'loudpop', 2, 'A bubble you pop reaches 25% further.'),
  c('brass', 'quickbreath', 'Quick Breath', 'quickbreath', 2, 'You can blow and pop the next bubble 25% sooner.'),
  c('paper', 'sherbet', 'Sherbet', 'sherbet', 1, 'A bubble that pops leaves 5 small ones, which look for enemies by themselves.', { rare: true }),
  c('felt', 'buoyancy', 'Buoyancy', 'buoyancy', 1, 'Popping a bubble with 3 or more in it makes your dash ready again.', { rare: true }),
  c('brass', 'airtanks', 'More Air Tanks', 'airtanks', 2, 'There is 1 more air tank in each arena, and they burst harder.'),
  // cast
  c('paper', 'sharphooks', 'Sharp Hooks', 'sharphooks', 3, 'Hooks and catches do 35% more damage.'),
  c('brass', 'extrahooks', 'Extra Hooks', 'extrahooks', 2, 'You can have 1 more on the line.'),
  c('brass', 'longrod', 'Long Rod', 'longrod', 2, 'You cast 20% further, and lines hold longer.'),
  c('wood', 'goodear', 'A Good Ear', 'goodear', 2, 'The line stays taut 30% longer.'),
  c('wood', 'heavyline', 'Heavy Fish', 'heavyline', 2, 'What you land hits 22% wider.'),
  c('paper', 'livebait', 'Barbs', 'livebait', 1, 'Whatever is on the hook is hurt the whole time.', { rare: true }),
  c('felt', 'goodcatch', 'Lucky Hat', 'goodcatch', 1, 'Reeling in a taut line makes your dash ready again.', { rare: true }),
  c('brass', 'lobsterpots', 'More Lobster Pots', 'lobsterpots', 2, 'There is 1 more lobster pot in each arena, and they burst harder.'),
  // ring
  c('paper', 'hardfoam', 'Hard Foam', 'hardfoam', 3, 'Rings do 35% more damage.'),
  c('brass', 'sparering', 'Spare Ring', 'sparering', 2, 'You have 1 more ring.'),
  c('wood', 'widering', 'Wide Rings', 'widering', 2, 'Rings are 20% wider.'),
  c('brass', 'strongcurrent', 'Strong Current', 'strongcurrent', 2, 'Rings float back 25% faster, and hit more often on the way.'),
  c('wood', 'loudwhistle', 'Loud Whistle', 'loudwhistle', 2, 'Rings you call back hit 30% harder and daze for longer.'),
  c('felt', 'goodswimmer', 'Good Swimmer', 'goodswimmer', 1, 'Every ring you catch makes you 25% faster for a moment, and your dash is ready sooner.', { rare: true }),
  c('paper', 'skipping', 'Skipping Stone', 'skipping', 1, 'A ring you throw bounces on to a second enemy.', { rare: true }),
  c('brass', 'beachballs', 'More Beach Balls', 'beachballs', 2, 'There is 1 more beach ball in each arena, and they burst harder.'),
  // shells
  c('paper', 'sharpclaws', 'Sharp Claws', 'sharpclaws', 3, 'Shells and claws do 35% more damage.'),
  c('brass', 'hardshell', 'Hard Shell', 'hardshell', 2, 'Shells last 30% longer.'),
  c('brass', 'nextdoor', 'Moving Day', 'nextdoor', 2, 'You find the next shell 30% sooner.'),
  c('wood', 'brokenpieces', 'Broken Pieces', 'brokenpieces', 2, 'Shells burst 20% wider.'),
  c('wood', 'squatter', 'A Second Home', 'squatter', 2, 'You keep 1 more shell in reserve.'),
  c('felt', 'housewarming', 'Housewarming', 'housewarming', 1, 'The first hit in each new shell does not hurt.', { rare: true }),
  c('paper', 'seaecho', 'You Can Hear The Sea', 'seaecho', 1, 'Everything your shell does happens a second time, with 40% of its damage.', { rare: true }),
  c('brass', 'sandcastles', 'More Sandcastles', 'sandcastles', 2, 'There is 1 more sandcastle in each arena, and they burst harder.'),
  // streams
  c('paper', 'saltwater', 'Salt Water', 'saltwater', 3, 'Currents do 35% more damage.'),
  c('wood', 'widestream', 'Broad Stream', 'widestream', 2, 'Currents are 22% wider.'),
  c('brass', 'longcurrent', 'Long Current', 'longcurrent', 2, 'Currents run 30% longer, and you can have 1 more.'),
  c('wood', 'deepwhirl', 'Deep Water', 'deepwhirl', 2, 'Whirlpools are 25% wider and pull harder.'),
  c('wood', 'highwater', 'High Water', 'highwater', 2, 'The surge hits 30% harder and carries further.'),
  c('felt', 'wellcorked', 'Well Corked', 'wellcorked', 1, 'In your own currents you go 30% faster, and your dash is ready much sooner.', { rare: true }),
  c('paper', 'twocurrents', 'Two Currents', 'twocurrents', 1, 'You pour out 2 currents at a time, side by side.', { rare: true }),
  c('brass', 'morebarrels', 'More Barrels', 'morebarrels', 2, 'There is 1 more barrel in each arena, and they burst harder.'),
];

export const BLENDS = [
  { id: 'doublepop', name: 'And Again', desc: 'Every bubble pops twice.', icon: 'doublepop', family: 'paper', from: ['thickair', 'quickbreath'], keeps: [2, 2] },
  { id: 'whalesbreath', name: 'A Whale\'s Breath', desc: 'Bubbles draw enemies in from around them, and even the big ones fit.', icon: 'whalesbreath', family: 'brass', from: ['deepbreath', 'roomy'], keeps: [2, 2] },
  { id: 'thebigone', name: 'The Big One', desc: 'Whatever you reel in on a taut line lands twice.', icon: 'thebigone', family: 'paper', from: ['sharphooks', 'goodear'], keeps: [2, 2] },
  { id: 'trawler', name: 'Trawler', desc: 'Your hook takes everything it lands on, as many as there are.', icon: 'trawler', family: 'wood', from: ['extrahooks', 'heavyline'], keeps: [2, 2] },
  { id: 'lifeline', name: 'Lifeline', desc: 'Rings you call back go straight out again by themselves.', icon: 'lifeline', family: 'paper', from: ['hardfoam', 'loudwhistle'], keeps: [2, 2] },
  { id: 'riptide', name: 'Rip Tide', desc: 'Rings that are floating home draw the enemies near them along.', icon: 'riptide', family: 'brass', from: ['sparering', 'strongcurrent'], keeps: [2, 2] },
  { id: 'collector', name: 'The Collector', desc: 'Every shell you throw bursts as if it were cracked right through.', icon: 'collector', family: 'paper', from: ['sharpclaws', 'squatter'], keeps: [2, 2] },
  { id: 'shrapnel', name: 'Message In A Shell', desc: 'Shells that burst throw spines out in every direction.', icon: 'shrapnel', family: 'wood', from: ['hardshell', 'brokenpieces'], keeps: [2, 2] },
  { id: 'maelstrom', name: 'Maelstrom', desc: 'Whirlpools stay behind after the surge, and burst a second time.', icon: 'maelstrom', family: 'wood', from: ['saltwater', 'deepwhirl'], keeps: [2, 2] },
  { id: 'waterfall', name: 'Waterfall', desc: 'Every current ends in a fall, which hits whatever is carried over it.', icon: 'waterfall', family: 'brass', from: ['widestream', 'longcurrent'], keeps: [2, 2] },
];

const k = (id, name, desc, line, levels) => ({ id, name, icon: id, desc, line, levels });
export const THINGS = [
  // the Diving Bell
  k('propeller', 'The Propellers', 'They go round you, looking for a boat.', 'There was a boat on the other end of them, and it still has not noticed.', ['2 propellers circle you.', 'They hit 35% harder.', '3 propellers.', 'They circle faster and wider.', '5 propellers.']),
  k('swordfish', 'The Swordfish', 'It goes in a straight line. It knows no others.', 'It has challenged everybody down here, and nobody has understood.', ['Every 2.4 seconds, a swordfish shoots through a row of enemies.', 'It is 35% wider.', 'It hits 35% harder.', 'Every 1.6 seconds.', '3 swordfish.']),
  k('treasurechest', 'The Treasure Chest', 'It opens, and throws its money at people.', 'A map leads to it. The map is inside.', ['Every 3.4 seconds, a chest opens and throws 5 gold coins at enemies.', '8 coins.', 'They hit 35% harder.', 'Every 2.5 seconds.', '2 chests.']),
  k('blowfish', 'The Blowfish', 'It swims up to somebody, and is offended.', 'It is only shy. It has tried to explain this, but it swells up.', ['A blowfish follows enemies, puffs itself up, and stings everything near it.', 'It is 30% wider.', 'It hits 35% harder.', '2 blowfish.', 'They puff up nearly twice as often.']),
  k('octopus', 'The Octopus', 'It slaps. It has the arms for it.', 'It once held eight hands at the same time, and was happy.', ['Every 1.2 seconds, an octopus at your side slaps the 2 nearest enemies.', 'It reaches 30% further.', 'It slaps 3.', 'It slaps 35% harder, and dazes.', 'It slaps 6.']),
  // the Angler
  k('worms', 'The Worms', 'They wriggle off and find somebody.', 'They come in a tobacco tin, with a little earth, to be polite.', ['Every 2 seconds, 3 worms wriggle towards enemies.', '4 worms.', 'They are faster and hit 25% harder.', '6 worms.', 'They burst.']),
  k('spinners', 'The Spinners', 'They go round you, and shine.', 'Nobody knows what fish think they are.', ['4 bright spinners circle you.', 'They hit 35% harder.', '6 spinners.', 'They circle faster and wider.', '9 spinners.']),
  k('landingnet', 'The Landing Net', 'It comes down over a whole crowd.', 'There is a hole in it. Everybody has always known about the hole.', ['Every 3.4 seconds, a net drops on a crowd and holds it.', 'It is 25% wider.', 'It hits 40% harder.', 'Every 2.5 seconds.', 'It holds them twice as long, and hits half as hard again.']),
  k('gulls', 'The Gulls', 'They have been watching your sandwiches.', 'One of them has a name. It does not deserve it.', ['A gull dives at one enemy after another.', 'It hits 30% harder.', 'It is 35% faster.', '2 gulls.', '3 gulls.']),
  k('looseflies', 'The Loose Flies', 'Little feathered hooks, in every direction.', 'Tied in winter, by a window, by somebody humming.', ['Every 2.6 seconds, 6 flies shoot out in all directions.', 'They fly 30% further.', '9 flies.', 'Every 1.8 seconds.', '14 flies.']),
  // the Lifeguard
  k('starfish', 'The Starfish', 'Thrown flat, and they come back.', 'If one loses an arm it simply makes a new one. You have thought about that a good deal.', ['Every 2.4 seconds, 2 starfish fly out and come back.', 'They are 30% bigger.', '3 starfish.', 'Every 1.7 seconds.', '5 starfish.']),
  k('surfboard', 'The Surfboard', 'It goes straight, whoever is in the way.', 'It has been waxed every morning, for a wave that came once.', ['Every 2.2 seconds, a board shoots out and cuts a whole row.', 'It is 30% wider.', 'It hits 35% harder.', 'Every 1.5 seconds.', '3 boards at once.']),
  k('redflags', 'The Red Flags', 'They mean it.', 'Between the two of them it is safe. Everybody wants to swim just outside.', ['Every 5 seconds, a flag is planted in a crowd and hurts what stays near it.', 'It reaches 25% further.', 'It hurts 40% more.', 'It stands 40% longer.', '2 flags.']),
  k('megaphone', 'The Megaphone', 'Come in, number nine.', 'Your time is up, it says, and it says it to everybody.', ['Every 1.6 seconds, it shouts at the enemies in front of it.', 'It carries 30% further.', 'Every 1.1 seconds.', 'It hits 35% harder.', 'It shouts behind you too.']),
  k('icelollies', 'The Ice Lollies', 'They melt, and it is cold there.', 'There is a joke on every stick. It is always the same joke.', ['Every 3 seconds, a lolly lands in a crowd and melts. It is slow going there, and it hurts.', 'It spreads 25% wider.', '2 lollies.', 'It lies there 40% longer.', '3 lollies.']),
  // the Hermit Crab
  k('urchins', 'The Urchins', 'They go round, and nobody touches them twice.', 'They wear small stones as hats. Nobody has found out why.', ['2 urchins circle you.', 'They hit 30% harder.', '3 urchins.', 'They reach out and back.', '5 urchins.']),
  k('shrimps', 'The Cleaner Shrimps', 'They are only trying to help.', 'There is a queue. Even the sharks wait.', ['2 shrimps run about and pinch enemies.', 'They pinch 30% harder.', '3 shrimps.', 'They run 35% faster.', '5 shrimps.']),
  k('pearls', 'The Pearls', 'They bounce.', 'It begins with a bit of sand that will not leave you alone.', ['Every 2 seconds, a pearl bounces between 4 enemies.', '6 enemies.', 'It hits 35% harder.', '2 pearls.', '3 pearls.']),
  k('bucketspade', 'The Bucket', 'It is turned over, very quickly.', 'Somebody has written a name on the bottom, and it is not yours.', ['Every 2.2 seconds, a huge bucket is slammed down on the biggest enemy.', 'It hits 30% wider.', 'It dazes what it hits.', 'Every 1.6 seconds.', '2 buckets.']),
  k('razorclams', 'The Razor Clams', 'They come up where somebody is standing.', 'You put salt in the hole, and wait. Now somebody has.', ['Every 2.4 seconds, razor clams shoot up under a crowd.', 'They come up 30% wider.', 'They hit 35% harder.', 'In 2 places.', 'In 3 places, and they throw enemies into the air.']),
  // the Bottled Message
  k('paperfleet', 'The Paper Fleet', 'It sets sail against anybody.', 'Folded out of the drafts.', ['2 paper boats sail about and ram enemies.', 'They ram 30% harder.', '3 boats.', 'They are 35% faster.', '5 boats.']),
  k('corks', 'The Corks', 'They come out with a bang.', 'Every one was kept because of a day. Nobody wrote down which.', ['Every 1.8 seconds, a cork is fired straight at the nearest enemy and bursts.', 'It bursts 30% wider.', 'Every 1.3 seconds.', '2 corks.', '3 corks.']),
  k('squidink', 'The Squid Ink', 'A cloud hangs round you, and stings.', 'It is what one says when one does not want to say anything.', ['A cloud of ink hangs round you and stings what comes close.', 'It reaches 20% further.', 'It stings 35% harder.', 'It slows enemies.', 'It stings half as hard again.']),
  k('foghorn', 'The Foghorn', 'One very low note.', 'You can hear it in your own chest. It says that you are not where you think you are.', ['Every 3 seconds, a deep note rolls out from you.', 'It rolls 30% further.', 'Every 2.2 seconds.', 'It pushes enemies back and dazes them.', 'It sounds twice.']),
  k('inkdrops', 'The Postmarks', 'They fall on whoever is next.', 'Eleven countries, and not one of them was right.', ['Every 2.6 seconds, a heavy postmark comes down on a crowd.', 'It is 30% wider.', 'It hits 35% harder.', '2 postmarks.', '3 postmarks.']),
];
