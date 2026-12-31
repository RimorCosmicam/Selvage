// The fourth story's own definitions: The Night Shift. defs.js spreads these into its lists.
export const TOOLS = [
  // lines. spray: what the nozzle does, a sixth of a second at a time; bang: what a shape does; wide, far: of the line, and how far away it can be drawn; wet: seconds it lasts; quick: how closely it follows the hand.
  { id: 'spraygun', kit: 'lines', name: 'The Spray Gun', desc: 'An even line, as fast as your hand.', icon: 'spraygun', damage: 14, spray: 0.27, bang: 2.5, wide: 0.5, far: 10, wet: 3, quick: 15 },
  { id: 'bigroller', kit: 'lines', name: 'The Big Roller', desc: 'A wide, heavy line. It comes round a little after you do.', icon: 'bigroller', damage: 18, spray: 0.27, bang: 2.2, wide: 0.85, far: 8, wet: 2.6, quick: 8 },
  { id: 'chalkcart', kit: 'lines', name: 'The Chalk Cart', desc: 'A thin line that lasts. The shapes it makes go up like fireworks.', icon: 'chalkcart', damage: 11.5, spray: 0.24, bang: 3.8, wide: 0.36, far: 12, wet: 4.8, quick: 18 },
  // dough. rise: seconds until it is golden; gold: how long it stays so; room: lumps out at once.
  { id: 'sourdough', kit: 'dough', name: 'The Sourdough', desc: 'Rises in its own time, and is worth it.', icon: 'sourdough', damage: 12, rise: 1.5, gold: 0.95, cd: 0.42, room: 6, r: 2.1 },
  { id: 'brioche', kit: 'dough', name: 'The Brioche', desc: 'Slow, rich and enormous.', icon: 'brioche', damage: 18.5, rise: 2.2, gold: 1.15, cd: 0.6, room: 5, r: 2.7 },
  { id: 'choux', kit: 'dough', name: 'The Choux Bun', desc: 'Small, and golden almost at once. So is burnt.', icon: 'choux', damage: 7.8, rise: 0.95, gold: 0.75, cd: 0.27, room: 9, r: 1.7 },
  // mop. reach and wide: how far it goes out and to the sides; r: how much floor one stroke wets.
  { id: 'stringmop', kit: 'mop', name: 'The String Mop', desc: 'Covers the floor evenly.', icon: 'stringmop', damage: 15, scrub: 3, reach: 4.2, wide: 1.5, r: 1.25, room: 24 },
  { id: 'squeegee', kit: 'mop', name: 'The Squeegee', desc: 'One long, thin, perfect line.', icon: 'squeegee', damage: 19, scrub: 4, reach: 6.4, wide: 0.35, r: 1, room: 20 },
  { id: 'polisher', kit: 'mop', name: 'The Floor Polisher', desc: 'Wide and close, and rather strong.', icon: 'polisher', damage: 12.5, scrub: 5, reach: 3, wide: 2.1, r: 1.5, room: 26 },
  // cab. seats, speed, turn; time: seconds of petrol; long: metres until the meter is full.
  { id: 'blackcab', kit: 'cab', name: 'The Black Cab', desc: 'Four seats, and turns on the spot.', icon: 'blackcab', damage: 15, seats: 4, speed: 10.5, turn: 4.4, time: 3.4, long: 17 },
  { id: 'minicab', kit: 'cab', name: 'The Minicab', desc: 'Two seats and no manners. The meter runs fast.', icon: 'minicab', damage: 17, seats: 2, speed: 13, turn: 5, time: 2.6, long: 12 },
  { id: 'limousine', kit: 'cab', name: 'The Limousine', desc: 'Seven seats. It needs room to turn.', icon: 'limousine', damage: 12.5, seats: 7, speed: 9.4, turn: 3, time: 4.4, long: 22 },
  // cables. plugs: how many are in at once; share: what the others on the line feel.
  { id: 'cordboard', kit: 'cables', name: 'The Cord Board', desc: 'Four lines, all of them good.', icon: 'cordboard', damage: 13, zap: 4.4, plugs: 4, share: 0.35, cd: 0.34, range: 11 },
  { id: 'partyline', kit: 'cables', name: 'The Party Line', desc: 'Seven lines at once. Everybody hears everything.', icon: 'partyline', damage: 9, zap: 3.4, plugs: 7, share: 0.28, cd: 0.24, range: 10 },
  { id: 'hotline', kit: 'cables', name: 'The Hot Line', desc: 'Two lines, and both of them ring very loudly.', icon: 'hotline', damage: 25, zap: 7, plugs: 2, share: 0.6, cd: 0.48, range: 13 },
];

export const WAYS = {
  lines: { id: 'lines', name: 'Drawing round things', tool: 'Nozzle', main: 'Spray a line at the cursor, hold', other: 'Set off all the paint', prop: 'paint drums', best: 'Most caught in one shape' },
  dough: { id: 'dough', name: 'Letting it rise', tool: 'Dough', main: 'Throw dough, hold', other: 'Bring down the rolling pin', prop: 'flour sacks', best: 'Biggest batch' },
  mop: { id: 'mop', name: 'Wet floor', tool: 'Mop', main: 'Mop the floor, hold', other: 'Send a shock through the wet', prop: 'buckets', best: 'Most shocked at once' },
  cab: { id: 'cab', name: 'The meter is running', tool: 'Cab', main: 'Drive and pick up, hold', other: 'Brake hard', prop: 'parking meters', best: 'Most thrown out at once' },
  cables: { id: 'cables', name: 'On the same line', tool: 'Board', main: 'Plug somebody in, hold', other: 'Put the call through', prop: 'phone boxes', best: 'Most on one line' },
};

const ALL = ['heart', 'feet', 'second', 'lining', 'mend', 'brittle', 'wedge'];
export const WORKERS = [
  { id: 'painter', story: 'shift', name: 'The Road Painter', icon: 'painter', kit: 'lines', desc: 'Sprays a burning line of paint wherever you point. Draw all the way round something, and the line becomes a shape that holds whatever is inside. Then set it off: the more there are in the shape, the harder it goes up.', line: 'Somebody has to put the lines back. In the morning everybody follows them.',
    hearts: 0, speed: 1.05, reach: 0, charges: 1, subs: ['steamroller', 'arrows', 'paintpots', 'stoppole', 'ambers'], perks: [...ALL, 'brightpaint', 'widenozzle', 'slowpaint', 'longpole', 'secondcoat', 'doublelines', 'hotpaint', 'paintdrums'] },
  { id: 'baker', story: 'shift', name: 'The Baker', icon: 'baker', kit: 'dough', desc: 'Throws dough that sticks and slowly rises. When it turns golden, bring down the rolling pin, and all of it bursts. Too early is a small pop. Too late, and it burns. 1 more heart.', line: 'You were up anyway. You are always up anyway.',
    hearts: 1, speed: 0.98, reach: 0, charges: 1, subs: ['whisk', 'pretzels', 'oventimer', 'jam', 'gingerbread'], perks: [...ALL, 'yeast', 'proving', 'bigloaf', 'quickoven', 'stickyhands', 'doublebatch', 'crumbs', 'floursacks'] },
  { id: 'cleaner', story: 'shift', name: 'The Cleaner', icon: 'cleaner', kit: 'mop', desc: 'Mops soap across the floor, and enemies on it slip about. Then sends a shock through the wet: the more of it is joined up, the harder it hits.', line: 'You have the keys to every door in the building. Nobody has ever asked for them back.',
    hearts: 0, speed: 1.02, reach: 0, charges: 1, subs: ['duster', 'spraybottle', 'robovac', 'rubberglove', 'wetsign'], perks: [...ALL, 'voltage', 'bleach', 'widemop', 'slowdry', 'mindstep', 'softsoles', 'doubleshock', 'buckets'] },
  { id: 'driver', story: 'shift', name: 'The Taxi Driver', icon: 'driver', kit: 'cab', desc: 'Scoops enemies up into the cab and drives off with them. The meter runs as you go: the further the ride, the harder they land when you brake. 1 more heart.', line: 'You know every street here by its potholes. Two of them were not there yesterday.',
    hearts: 1, speed: 0.96, reach: 0, charges: 1, subs: ['furrydice', 'airtree', 'mixtape', 'headlights', 'wheeltrims'], perks: [...ALL, 'meterrun', 'seats', 'turbo', 'horn', 'seatbelt', 'nightrate', 'doubleparked', 'parkingmeters'] },
  { id: 'operator', story: 'shift', name: 'The Switchboard Operator', icon: 'operator', kit: 'cables', desc: 'Plugs enemies into the same line. Whatever hurts one of them hurts them all. Then put the call through: the more there are on the line, the louder it rings. 1 heart fewer, but 2 dashes.', line: 'Every light on the board went out but one. It has been ringing for an hour.',
    hearts: -1, speed: 1.06, reach: 0, charges: 2, subs: ['rotary', 'dialtone', 'telegrams', 'switchlamps', 'answerphone'], perks: [...ALL, 'crosstalk', 'extraline', 'longcord', 'clearline', 'onhold', 'redial', 'wrongnumber', 'phoneboxes'] },
];

const guardian = (id, name, radius) => ({ id, name, radius, heavy: true, boss: true });
export const crowdOf = (foe) => [
  foe('deadbulb', 'Dead Bulb', 'button', 0.72, 21, 4, 1), // the lesson
  // The Last Bus
  foe('ticket', 'Crumpled Ticket', 'button', 0.76, 21, 4, 1),
  foe('strap', 'Loose Strap', 'moth', 0.78, 16, 4.1, 1.2, { fly: 1.4 }),
  foe('satchel', 'Somebody\'s Bag', 'charge', 0.88, 30, 3.2, 1.8),
  // The All-Night Diner
  foe('friedegg', 'Fried Egg', 'button', 0.78, 21, 4, 1),
  foe('napkin', 'Paper Napkin', 'moth', 0.78, 16, 4.2, 1.2, { fly: 1.3 }),
  foe('barstool', 'Spinning Stool', 'spin', 0.84, 28, 3.2, 1.8),
  foe('ketchup', 'Red Sauce', 'lamp', 0.78, 18, 2.4, 2),
  // The Laundrette
  foe('suds', 'Suds', 'button', 0.78, 21, 4, 1),
  foe('flyingshirt', 'Somebody\'s Shirt', 'moth', 0.84, 16, 4.1, 1.2, { fly: 1.3 }),
  foe('washbasket', 'Laundry Basket', 'thimble', 0.88, 31, 2.8, 1.8),
  foe('powderbox', 'Box Of Powder', 'burst', 0.82, 28, 3.4, 1.7),
  // The Arcade
  foe('pixel', 'Stray Pixel', 'button', 0.76, 22, 4.1, 1),
  foe('oldghost', 'Old Ghost', 'moth', 0.8, 16, 4.3, 1.2, { fly: 1.1 }),
  foe('joystick', 'Loose Joystick', 'sweep', 0.86, 32, 2.8, 1.9),
  foe('grabber', 'The Grabber', 'hop', 0.86, 28, 3, 1.7),
  // The Bowling Alley
  foe('skittle', 'Cross Pin', 'button', 0.76, 22, 4.1, 1),
  foe('scorecard', 'Score Card', 'moth', 0.8, 16, 4.3, 1.2, { fly: 1.3 }),
  foe('rentedshoe', 'Rented Shoe', 'hop', 0.84, 28, 3, 1.7),
  foe('ballreturn', 'The Ball Return', 'bolster', 1.16, 85, 2.3, 3, { heavy: true }),
  // The Car Park
  foe('loosecap', 'Rolling Hubcap', 'button', 0.76, 22, 4.2, 1),
  foe('exhaust', 'Puff Of Exhaust', 'moth', 0.8, 16, 4.2, 1.2, { fly: 1.2 }),
  foe('straytrolley', 'Stray Trolley', 'charge', 0.9, 30, 3.2, 1.8),
  foe('bollard', 'Bollard', 'thimble', 0.86, 32, 2.7, 1.8),
  // The Underpass
  foe('squiggle', 'Squiggle', 'button', 0.76, 22, 4.2, 1),
  foe('paintbat', 'Painted Bat', 'moth', 0.8, 16, 4.3, 1.2, { fly: 1.4 }),
  foe('spraycan', 'Spray Can', 'burst', 0.8, 28, 3.4, 1.7),
  foe('stencilrat', 'Stencil Rat', 'hop', 0.84, 28, 3.1, 1.7),
  // The Tower Block
  foe('doormat', 'Unwelcome Mat', 'button', 0.8, 22, 4.1, 1),
  foe('junkmail', 'Junk Mail', 'moth', 0.78, 16, 4.3, 1.2, { fly: 1.3 }),
  foe('fusebox', 'Fuse Box', 'sweep', 0.88, 32, 2.8, 1.9),
  foe('pushchair', 'Runaway Pushchair', 'charge', 0.88, 30, 3.2, 1.8),
  // The Late Show
  foe('popcorn', 'Popcorn', 'button', 0.76, 22, 4.2, 1),
  foe('beammoth', 'Moth In The Beam', 'moth', 0.78, 16, 4.3, 1.2, { fly: 1.5 }),
  foe('filmreel', 'Runaway Reel', 'spin', 0.86, 30, 3.2, 1.8),
  foe('redseat', 'Folding Seat', 'hop', 0.88, 30, 3, 1.7),
  // The Hospital Corridor
  foe('oldslipper', 'Lost Slipper', 'button', 0.76, 22, 4.1, 1),
  foe('gown', 'Somebody\'s Gown', 'moth', 0.84, 16, 4.2, 1.2, { fly: 1.3 }),
  foe('dripstand', 'Drip Stand', 'sweep', 0.84, 32, 2.8, 1.9),
  foe('wheelchair', 'Empty Wheelchair', 'charge', 0.9, 31, 3.2, 1.8),
  // The Sorting Office
  foe('smallparcel', 'Small Parcel', 'button', 0.78, 23, 4.1, 1),
  foe('postcard', 'Lost Postcard', 'moth', 0.78, 16, 4.3, 1.2, { fly: 1.3 }),
  foe('rubberstamp', 'Rubber Stamp', 'hop', 0.84, 29, 3, 1.7),
  foe('mailsack', 'The Mail Sack', 'bolster', 1.16, 85, 2.3, 3, { heavy: true }),
  // Roadworks
  foe('rubble', 'Bit Of Road', 'button', 0.78, 23, 4.1, 1),
  foe('hivis', 'Empty Jacket', 'moth', 0.84, 17, 4.3, 1.2, { fly: 1.3 }),
  foe('jackhammer', 'Loose Drill', 'hop', 0.84, 30, 3, 1.7),
  foe('barrow', 'Wheelbarrow', 'charge', 0.9, 32, 3.2, 1.8),
  // The Canal
  foe('oldboot', 'Old Boot', 'button', 0.78, 23, 4.2, 1),
  foe('carrierbag', 'Carrier Bag', 'moth', 0.82, 17, 4.3, 1.2, { fly: 1.4 }),
  foe('eel', 'Something Long', 'sweep', 0.86, 33, 2.9, 1.9),
  foe('oildrum', 'Oil Drum', 'spin', 0.88, 32, 3.2, 1.8),
  // The Radio Mast
  foe('crackle', 'Bit Of Noise', 'button', 0.76, 23, 4.3, 1),
  foe('nightpigeon', 'Night Pigeon', 'moth', 0.8, 17, 4.4, 1.2, { fly: 1.4 }),
  foe('loudhailer', 'Loudhailer', 'sweep', 0.86, 33, 2.9, 1.9),
  foe('earphones', 'Loose Headphones', 'hop', 0.86, 30, 3.1, 1.7),
  // The Bakery
  foe('breadroll', 'Stale Roll', 'button', 0.78, 23, 4.2, 1),
  foe('flourpuff', 'Puff Of Flour', 'moth', 0.8, 17, 4.3, 1.2, { fly: 1.3 }),
  foe('burntloaf', 'Burnt Loaf', 'thimble', 0.88, 34, 2.8, 1.8),
  foe('madwhisk', 'Mad Whisk', 'spin', 0.86, 32, 3.3, 1.8),
  // The Power Station
  foe('strayspark', 'Stray Spark', 'button', 0.76, 23, 4.4, 1),
  foe('looseflash', 'Loose Flash', 'moth', 0.78, 17, 4.5, 1.2, { fly: 1.4 }),
  foe('livecable', 'Live Cable', 'sweep', 0.86, 34, 2.9, 1.9),
  foe('bigbattery', 'Big Battery', 'burst', 0.86, 31, 3.4, 1.7),
  // The Control Room
  foe('looseknob', 'Loose Knob', 'button', 0.76, 23, 4.4, 1),
  foe('warninglight', 'Warning Light', 'moth', 0.8, 17, 4.5, 1.2, { fly: 1.3 }),
  foe('needlegauge', 'Pressure Gauge', 'hop', 0.86, 31, 3.1, 1.7),
  foe('deskchair', 'Office Chair', 'spin', 0.88, 33, 3.3, 1.8),
  // First Light
  foe('shade', 'Piece Of The Dark', 'button', 0.8, 24, 4.4, 1),
  foe('gloom', 'Gloom', 'moth', 0.84, 17, 4.5, 1.2, { fly: 1.3 }),
  foe('snuffed', 'Lamp That Went Out', 'burst', 0.86, 32, 3.4, 1.7),
  foe('longshadow', 'Long Shadow', 'charge', 0.9, 34, 3.3, 1.8),
  guardian('timeclock', 'The Time Clock', 1.3),
  guardian('ticketer', 'The Ticket Machine', 1.4),
  guardian('urn', 'The Coffee Urn', 1.5),
  guardian('spincycle', 'The Spin Cycle', 1.5),
  guardian('highscore', 'The High Score', 1.5),
  guardian('perfectstrike', 'The Perfect Strike', 1.6),
  guardian('wheelclamp', 'The Clamp', 1.5),
  guardian('mural', 'The Mural', 1.5),
  guardian('elevator', 'The Lift', 1.5),
  guardian('projector', 'The Projector', 1.5),
  guardian('longwait', 'The Long Wait', 1.5),
  guardian('lostparcel', 'The Lost Parcel', 1.5),
  guardian('digger', 'The Digger', 1.7),
  guardian('lockgate', 'The Lock Gate', 1.6),
  guardian('deadair', 'The Dead Air', 1.5),
  guardian('bigoven', 'The Oven', 1.6),
  guardian('dynamo', 'The Dynamo', 1.6),
  guardian('mainswitch', 'The Main Switch', 1.5),
  guardian('blackout', 'The Blackout', 1.9),
];

export const PLACES = [
  { id: 'staffroom', name: 'The Staff Room', line: 'A kettle, six hooks, and a clock that is always right.', rule: null, ruleText: '', icon: 'staffroom',
    boss: 'timeclock', foes: ['deadbulb'], adds: ['deadbulb'], tough: 0.3, calm: 1, lesson: true, story: 'shift' }, // only in the lesson
  { id: 'bus', name: 'The Last Bus', line: 'It stops wherever anybody is still waiting.', rule: 'sway',
    ruleText: 'The bus swings round a corner, twice one way and then twice the other, and everybody slides. Stand by a pole to hold on. Enemies hit the side.', icon: 'bus', boss: 'ticketer', foes: ['ticket', 'strap', 'satchel'], adds: ['ticket'], tough: 1, calm: 1 },
  { id: 'diner', name: 'The All-Night Diner', line: 'Breakfast, at any hour, for anyone.', rule: 'plates',
    ruleText: 'Hot plates come sliding round the counter. Dash into one and it flies off the way you were going.', icon: 'diner', boss: 'urn', foes: ['friedegg', 'napkin', 'barstool', 'ketchup'], adds: ['friedegg', 'napkin'], tough: 1, calm: 0.95 },
  { id: 'laundrette', name: 'The Laundrette', line: 'It is warm in here, and everything goes round.', rule: 'soap',
    ruleText: 'Enemies slip and fall over on the soap. Now and then a washer bursts open, and hot water shoots across the floor.', icon: 'laundrette', boss: 'spincycle', foes: ['suds', 'flyingshirt', 'washbasket', 'powderbox'], adds: ['suds', 'flyingshirt'], tough: 1, calm: 0.95 },
  { id: 'arcade', name: 'The Arcade', line: 'It has been playing by itself since closing time.', rule: 'tiles',
    ruleText: 'Tiles light up in the floor, and a moment later they shock whatever is standing on them.', icon: 'arcade', boss: 'highscore', foes: ['pixel', 'oldghost', 'joystick', 'grabber'], adds: ['pixel', 'oldghost'], tough: 1, calm: 0.9 },
  { id: 'bowling', name: 'The Bowling Alley', line: 'Somebody has left the lanes on, and the shoes out.', rule: 'lanes',
    ruleText: 'Bowling balls thunder down the lanes, and send the pins at the end flying. The lanes never move.', icon: 'bowling', boss: 'perfectstrike', foes: ['skittle', 'scorecard', 'rentedshoe', 'ballreturn'], adds: ['skittle', 'scorecard'], tough: 1, calm: 0.9 },
  { id: 'carpark', name: 'The Car Park', line: 'Level minus three. Somebody has left a radio on in one of them.', rule: 'barriers',
    ruleText: 'A barrier comes down across the floor, on whatever is under it. While it is down nothing can walk through. You can dash through.', icon: 'carpark', boss: 'wheelclamp', foes: ['loosecap', 'exhaust', 'straytrolley', 'bollard'], adds: ['loosecap', 'exhaust'], tough: 1, calm: 0.88 },
  { id: 'underpass', name: 'The Underpass', line: 'Everybody who was ever bored here has signed it.', rule: 'paint',
    ruleText: 'Three pictures on the floor wake up in turn. The hand grabs, the mouth bites, and the wave throws.', icon: 'underpass', boss: 'mural', foes: ['squiggle', 'paintbat', 'spraycan', 'stencilrat'], adds: ['squiggle', 'paintbat'], tough: 1, calm: 0.88 },
  { id: 'towerblock', name: 'The Tower Block', line: 'Forty floors, and nobody has ever met anybody.', rule: 'outage',
    ruleText: 'All the lights go out but four windows. In the dark enemies cannot find you and crowd into the light. Then the windows blow. Keep out of them.', icon: 'towerblock', boss: 'elevator', foes: ['doormat', 'junkmail', 'fusebox', 'pushchair'], adds: ['doormat', 'junkmail'], tough: 1, calm: 0.86 },
  { id: 'lateshow', name: 'The Late Show', line: 'Row F. The film is older than the seats.', rule: 'film',
    ruleText: 'The film jams and burns in the middle of the floor. Then it runs backwards, and enemies with it. If you were hurt just before, you get that heart back.', icon: 'lateshow', boss: 'projector', foes: ['popcorn', 'beammoth', 'filmreel', 'redseat'], adds: ['popcorn', 'beammoth'], tough: 1, calm: 0.86 },
  { id: 'hospital', name: 'The Hospital Corridor', line: 'The lights are always on here. Nobody can say who for.', rule: 'beds',
    ruleText: 'Beds roll through along three lines. Dash into one to ride it, and knock down everything in the way. Dash again to get off.', icon: 'hospital', boss: 'longwait', foes: ['oldslipper', 'gown', 'dripstand', 'wheelchair'], adds: ['oldslipper', 'gown'], tough: 1, calm: 0.85 },
  { id: 'sorting', name: 'The Sorting Office', line: 'Everything gets there in the end. It only takes a while.', rule: 'belts',
    ruleText: 'The belts carry everybody along to the stamps at the end. After every stamp they run the other way.', icon: 'sorting', boss: 'lostparcel', foes: ['smallparcel', 'postcard', 'rubberstamp', 'mailsack'], adds: ['smallparcel', 'postcard'], tough: 1, calm: 0.85 },
  { id: 'roadworks', name: 'The Roadworks', line: 'They have been at it since before the road.', rule: 'drills',
    ruleText: 'The drills run a crack across the floor, and it breaks open for a while. The three cracks never move.', icon: 'roadworks', boss: 'digger', foes: ['rubble', 'hivis', 'jackhammer', 'barrow'], adds: ['rubble', 'hivis'], tough: 1, calm: 0.85 },
  { id: 'canal', name: 'The Canal', line: 'The water is level with the street, if you wait.', rule: 'locks',
    ruleText: 'One side of the lock fills up, and enemies float. Then the gate opens, and all of it rushes out across the other side.', icon: 'canal', boss: 'lockgate', foes: ['oldboot', 'carrierbag', 'eel', 'oildrum'], adds: ['oldboot', 'carrierbag'], tough: 1, calm: 0.85 },
  { id: 'mast', name: 'The Radio Mast', line: 'It has a red light on the top, so that nobody flies into it. Nobody ever has.', rule: 'waves',
    ruleText: 'The mast sends, and the sound pushes everybody outwards. The four loudspeakers at the edge howl. Stay between them.', icon: 'mast', boss: 'deadair', foes: ['crackle', 'nightpigeon', 'loudhailer', 'earphones'], adds: ['crackle', 'nightpigeon'], tough: 1, calm: 0.84 },
  { id: 'bakery', name: 'The Bakery', line: 'Tomorrow is made here, at about this time.', rule: 'ovens',
    ruleText: 'An oven door opens, and the heat reaches far across the floor. Enemies that bake in it go off, and hurt the ones next to them.', icon: 'bakery', boss: 'bigoven', foes: ['breadroll', 'flourpuff', 'burntloaf', 'madwhisk'], adds: ['breadroll', 'flourpuff'], tough: 1, calm: 0.84 },
  { id: 'powerstation', name: 'The Power Station', line: 'You can feel it in your teeth.', rule: 'coils',
    ruleText: 'The current jumps between five coils, round the ring, then across. Dash into a coil and it shocks the nearest enemies.', icon: 'powerstation', boss: 'dynamo', foes: ['strayspark', 'looseflash', 'livecable', 'bigbattery'], adds: ['strayspark', 'looseflash'], tough: 1, calm: 0.82 },
  { id: 'controlroom', name: 'The Control Room', line: 'One of these does everything. None of them has a label.', rule: 'halves',
    ruleText: 'Half of the floor lights up, and soon it will be live. Tread on a switch, and it will be the other half.', icon: 'controlroom', boss: 'mainswitch', foes: ['looseknob', 'warninglight', 'needlegauge', 'deskchair'], adds: ['looseknob', 'warninglight'], tough: 1, calm: 0.82 },
  { id: 'firstlight', name: 'First Light', line: 'It is somewhere behind all this, and it is on its way.', rule: 'relight',
    ruleText: 'The places you passed come back. At the end, the stage goes dark slice by slice. Reach the lamp in a dark slice to light it again.', icon: 'firstlight', boss: 'blackout', foes: ['shade', 'gloom', 'snuffed', 'longshadow'], adds: ['shade', 'gloom'], tough: 1.2, calm: 0.66, last: true },
];

export const perksOf = (c) => [
  // lines
  c('paper', 'brightpaint', 'Bright Paint', 'brightpaint', 3, 'Paint does 35% more damage.'),
  c('wood', 'widenozzle', 'Wide Nozzle', 'widenozzle', 2, 'Your line is 28% wider.'),
  c('brass', 'slowpaint', 'Slow To Set', 'slowpaint', 2, 'Lines and shapes last 40% longer.'),
  c('brass', 'longpole', 'Long Pole', 'longpole', 2, 'You can paint 20% further away.'),
  c('wood', 'secondcoat', 'Second Coat', 'secondcoat', 2, 'Shapes that have had a moment to soak in go up 40% harder.'),
  c('felt', 'doublelines', 'Wet Boots', 'doublelines', 1, 'On your own paint you walk 25% faster, and your dash is ready much sooner.', { rare: true }),
  c('paper', 'hotpaint', 'Hot Paint', 'hotpaint', 1, 'Whatever is inside a shape burns until you set it off.', { rare: true }),
  c('brass', 'paintdrums', 'More Paint Drums', 'paintdrums', 2, 'There is 1 more paint drum in each arena, and they burst harder.'),
  // dough
  c('paper', 'yeast', 'Strong Yeast', 'yeast', 3, 'Dough does 35% more damage.'),
  c('brass', 'proving', 'Patience', 'proving', 2, 'Dough stays golden 40% longer before it burns.'),
  c('wood', 'bigloaf', 'Big Loaf', 'bigloaf', 2, 'Dough bursts 20% wider.'),
  c('brass', 'quickoven', 'Hot Oven', 'quickoven', 2, 'Dough turns golden 18% sooner.'),
  c('wood', 'stickyhands', 'Sticky', 'stickyhands', 2, 'Dough slows enemies more, and dazes them when it bursts.'),
  c('brass', 'doublebatch', 'Double Batch', 'doublebatch', 1, 'You throw 2 lumps at a time, and can have 3 more out.', { rare: true }),
  c('paper', 'crumbs', 'Crumbs', 'crumbs', 1, 'A golden burst throws small lumps of dough at the enemies near it.', { rare: true }),
  c('brass', 'floursacks', 'More Flour Sacks', 'floursacks', 2, 'There is 1 more flour sack in each arena, and they burst harder.'),
  // mop
  c('paper', 'voltage', 'High Voltage', 'voltage', 3, 'Shocks do 35% more damage.'),
  c('paper', 'bleach', 'Bleach', 'bleach', 2, 'Wet floor burns whatever stands in it.'),
  c('wood', 'widemop', 'Wide Mop', 'widemop', 2, 'Every stroke wets 18% more floor.'),
  c('brass', 'slowdry', 'Slow To Dry', 'slowdry', 2, 'The floor stays wet 40% longer, and there can be more of it.'),
  c('wood', 'mindstep', 'Mind Your Step', 'mindstep', 2, 'Enemies that slide into each other are hurt and dazed.'),
  c('felt', 'softsoles', 'Good Shoes', 'softsoles', 1, 'On wet floor you walk 25% faster, and your dash is ready much sooner.', { rare: true }),
  c('paper', 'doubleshock', 'Loose Wiring', 'doubleshock', 1, 'Every shock comes back a second time, with 50% of its damage.', { rare: true }),
  c('brass', 'buckets', 'More Buckets', 'buckets', 2, 'There is 1 more bucket in each arena, and they spill harder.'),
  // cab
  c('paper', 'meterrun', 'Expensive Ride', 'meterrun', 3, 'Whoever is thrown out does 35% more damage, and takes it.'),
  c('brass', 'seats', 'Folding Seats', 'seats', 2, 'There is room for 1 more in the cab.'),
  c('wood', 'turbo', 'Heavy Foot', 'turbo', 2, 'The cab is 12% faster, and hits harder.'),
  c('wood', 'horn', 'Loud Horn', 'horn', 2, 'Passengers land 20% wider, and the horn pushes everything back.'),
  c('felt', 'seatbelt', 'Seat Belt', 'seatbelt', 1, 'The first hit on each drive does not hurt.', { rare: true }),
  c('brass', 'nightrate', 'Night Rate', 'nightrate', 2, 'The meter runs 30% faster, and can go higher.'),
  c('wood', 'doubleparked', 'No Handbrake', 'doubleparked', 1, 'When you brake, the cab goes on without you, and crashes.', { rare: true }),
  c('brass', 'parkingmeters', 'More Parking Meters', 'parkingmeters', 2, 'There is 1 more parking meter in each arena, and they burst harder.'),
  // cables
  c('paper', 'crosstalk', 'Crossed Lines', 'crosstalk', 3, 'Plugs and calls do 35% more damage.'),
  c('brass', 'extraline', 'Extra Line', 'extraline', 2, 'You can have 1 more plugged in.'),
  c('brass', 'longcord', 'Long Cords', 'longcord', 2, 'You plug in from 20% further away, and lines hold longer.'),
  c('paper', 'clearline', 'Clear Line', 'clearline', 2, 'Everybody on the line feels 12% more of what the others feel.'),
  c('wood', 'onhold', 'Please Hold', 'onhold', 2, 'Whoever you plug in stands still for a moment, and a call dazes for longer.'),
  c('wood', 'redial', 'Redial', 'redial', 1, 'Every call rings a second time, with 50% of its damage.', { rare: true }),
  c('brass', 'wrongnumber', 'Wrong Number', 'wrongnumber', 1, 'When somebody on the line falls, the plug goes to the next one by itself.', { rare: true }),
  c('brass', 'phoneboxes', 'More Phone Boxes', 'phoneboxes', 2, 'There is 1 more phone box in each arena, and they ring harder.'),
];

export const BLENDS = [
  { id: 'zebra', name: 'Zebra Crossing', desc: 'Every shape goes off twice.', icon: 'zebra', family: 'paper', from: ['brightpaint', 'secondcoat'], keeps: [2, 2] },
  { id: 'ringroad', name: 'Ring Road', desc: 'When a shape goes off, its outline stays on the floor, still burning.', icon: 'ringroad', family: 'wood', from: ['widenozzle', 'slowpaint'], keeps: [2, 2] },
  { id: 'chainoven', name: 'The Whole Tray', desc: 'A golden burst turns all the other dough near it golden too.', icon: 'chainoven', family: 'paper', from: ['yeast', 'bigloaf'], keeps: [2, 2] },
  { id: 'freshbatch', name: 'Fresh Batch', desc: 'Dough never burns. Golden bursts make your dash ready again.', icon: 'freshbatch', family: 'brass', from: ['proving', 'quickoven'], keeps: [2, 2] },
  { id: 'livewire', name: 'Live Wire', desc: 'Wet floor is always live: whatever stands in it is shocked again and again.', icon: 'livewire', family: 'paper', from: ['voltage', 'bleach'], keeps: [2, 2] },
  { id: 'flood', name: 'Burst Pipe', desc: 'Every shock sends a wave of water out from you, and leaves the floor wet.', icon: 'flood', family: 'wood', from: ['widemop', 'slowdry'], keeps: [2, 2] },
  { id: 'rushhour', name: 'Rush Hour', desc: 'While you drive, everything near the cab is swept in front of it.', icon: 'rushhour', family: 'wood', from: ['seats', 'turbo'], keeps: [2, 2] },
  { id: 'fullfare', name: 'Full Fare', desc: 'With the meter full, everybody you throw out bursts twice.', icon: 'fullfare', family: 'paper', from: ['meterrun', 'nightrate'], keeps: [2, 2] },
  { id: 'longdistance', name: 'Long Distance', desc: 'Every plug you put in brings the nearest enemy onto the line as well.', icon: 'longdistance', family: 'brass', from: ['longcord', 'extraline'], keeps: [2, 2] },
  { id: 'engaged', name: 'One Voice', desc: 'Everybody on the line feels all of what the others feel.', icon: 'engaged', family: 'paper', from: ['crosstalk', 'clearline'], keeps: [2, 2] },
];

const k = (id, name, desc, line, levels) => ({ id, name, icon: id, desc, line, levels });
export const THINGS = [
  // the Road Painter
  k('steamroller', 'The Little Steamroller', 'It is in no hurry, and it does not stop.', 'It has flattened eleven hats, and one of them was wanted.', ['A small steamroller goes about flattening whatever it meets.', 'It is 25% faster.', 'It hits 35% harder.', 'Whatever it flattens stays down for a moment.', '2 steamrollers.']),
  k('arrows', 'The Painted Arrows', 'They tell everything where to go.', 'One of them has been pointing at the river since the spring.', ['Every 2.2 seconds, an arrow shoots along the floor and cuts a whole row.', 'It is 30% wider.', 'It hits 35% harder.', 'Every 1.5 seconds.', '3 arrows at once.']),
  k('paintpots', 'The Paint Pots', 'The lids were never on.', 'Lemon yellow. The label says white.', ['Every 2.6 seconds, a pot is thrown at a crowd and leaves a burning puddle.', 'The puddle is 30% wider.', 'It burns 35% harder.', '2 pots.', '3 pots.']),
  k('stoppole', 'The Stop Sign', 'One side says stop. So does the other.', 'Held up for forty years, and never once argued with.', ['Every 3.4 seconds, a sign goes up, and stops and hurts everything near you.', 'It reaches 25% further.', 'It hits 35% harder.', 'Every 2.5 seconds.', 'It holds them twice as long, and hits half as hard again.']),
  k('ambers', 'The Amber Lamps', 'Round and round, all night.', 'They are left out so that nobody falls in.', ['A lamp stands by you, and its beam goes round and burns.', 'The beam is 30% longer.', 'It burns 35% harder.', 'It goes round 40% faster.', '2 beams.']),
  // the Baker
  k('whisk', 'The Whisk', 'It goes round on its own, and beats things.', 'It was a wedding present. There were three.', ['A whisk spins from enemy to enemy.', 'It is 30% bigger.', 'It moves 35% faster.', 'It hits 35% harder.', '2 whisks.']),
  k('pretzels', 'The Pretzels', 'Thrown out, and they come back.', 'Nobody has ever got the knot right first time.', ['Every 2.4 seconds, 2 pretzels fly out and come back.', 'They are 30% bigger.', '3 pretzels.', 'Every 1.7 seconds.', '5 pretzels.']),
  k('oventimer', 'The Oven Timer', 'It ticks. Then it does not.', 'It goes off in dreams as well.', ['Every 3 seconds, a timer is set down in a crowd and goes off.', 'It goes off 25% wider.', 'It hits 35% harder.', '2 timers.', 'They ring twice.']),
  k('jam', 'The Jam', 'It is spilled, and everything sticks to it.', 'Apricot. It is always apricot.', ['Every 3 seconds, jam is spilled under a crowd. It holds enemies and hurts them.', 'It spreads 25% wider.', '2 puddles.', 'It lies there 40% longer.', '3 puddles.']),
  k('gingerbread', 'The Gingerbread', 'Two of them got off the tray.', 'One has lost a button, and will not talk about it.', ['2 gingerbread people run about and kick enemies.', 'They kick 30% harder.', '3 of them.', 'They run 35% faster.', '5 of them.']),
  // the Cleaner
  k('duster', 'The Feather Duster', 'It goes round you, and nothing is left on the shelf.', 'It has never once been thanked.', ['2 feather dusters circle you.', 'They hit 30% harder.', '3 dusters.', 'They reach out and back.', '5 dusters.']),
  k('spraybottle', 'The Spray Bottle', 'It sprays whoever is nearest.', 'Lemon, it says. No lemon has ever smelled like that.', ['Every 1.6 seconds, it sprays the enemies in front of it.', 'It sprays 30% further.', 'Every 1.1 seconds.', 'It hits 35% harder.', 'It sprays behind you too.']),
  k('robovac', 'The Robot Vacuum', 'It bumps into things. That is all it knows.', 'It is afraid of the stairs, and of one chair.', ['A small robot drives about and runs into enemies.', 'It is 25% bigger.', 'It drives 30% faster.', 'It hits 35% harder.', '2 robots.']),
  k('rubberglove', 'The Rubber Gloves', 'They slap.', 'Pink. There was a yellow pair. It left.', ['Every 2.2 seconds, a huge rubber glove slaps the biggest enemy.', 'It slaps 30% wider.', 'It dazes what it hits.', 'Every 1.6 seconds.', '2 gloves.']),
  k('wetsign', 'The Yellow Sign', 'It says to be careful. Nobody is.', 'The little person on it has been falling for years.', ['Every 5 seconds, a sign is put up in a crowd. Enemies near it fall over.', 'It reaches 25% further.', 'It hurts 40% more.', 'It stands 40% longer.', '2 signs.']),
  // the Taxi Driver
  k('furrydice', 'The Furry Dice', 'They are thrown. Sixes are best.', 'They were there when the cab was bought. So was the smell.', ['Every 2 seconds, 2 dice are thrown. What they roll is how hard they hit.', 'They burst 30% wider.', '3 dice.', 'They never roll less than 3.', '5 dice.']),
  k('airtree', 'The Little Tree', 'It swings from the mirror, and it is strong.', 'New car, it says. It has not been new since the war.', ['A cloud of pine hangs round you and stings what comes close.', 'It reaches 20% further.', 'It stings 35% harder.', 'It slows enemies.', 'It stings half as hard again.']),
  k('mixtape', 'The Mix Tape', 'Side A goes out, side B comes back.', 'For the road, it says, and a heart, and no name.', ['Every 3 seconds, a wave of music rolls out from you.', 'It rolls 30% further.', 'Every 2.2 seconds.', 'It pushes enemies back and dazes them.', 'It rolls twice.']),
  k('headlights', 'The Headlights', 'Full beam.', 'Things on the road look up, and hold still.', ['Two beams shine ahead of you and burn what they fall on.', 'They reach 25% further.', 'They burn 35% harder.', 'They are 40% wider.', 'They shine behind you as well.']),
  k('wheeltrims', 'The Wheel Trims', 'They come off, and keep going.', 'There is one in every ditch in the country.', ['Every 2 seconds, a wheel trim bounces between 4 enemies.', '6 enemies.', 'It hits 35% harder.', '2 wheel trims.', '3 wheel trims.']),
  // the Switchboard Operator
  k('rotary', 'The Dial', 'It turns, and the numbers come off.', 'You could tell who it was by how long it took to come round.', ['Every 2.6 seconds, 6 numbers fly out in all directions.', 'They fly 30% further.', '9 numbers.', 'Every 1.8 seconds.', '14 numbers.']),
  k('dialtone', 'The Dial Tone', 'One long note, in a straight line.', 'It is the note of A, nearly.', ['Every 2.2 seconds, a tone cuts through a whole row of enemies.', 'It is 35% wider.', 'It hits 35% harder.', 'Every 1.5 seconds.', 'It goes both ways.']),
  k('telegrams', 'The Telegrams', 'Short, urgent, and they always arrive.', 'Stop, they say, after everything. Stop.', ['Every 2 seconds, 3 telegrams find their way to enemies.', '4 telegrams.', 'They fly faster and hit 25% harder.', '6 telegrams.', 'They burst.']),
  k('switchlamps', 'The Little Lamps', 'One lights up for everybody who is waiting.', 'Red is a caller. Green is an answer. There is no colour for both.', ['4 small lamps circle you and burn what they touch.', 'They burn 35% harder.', '6 lamps.', 'They circle faster and wider.', '9 lamps.']),
  k('answerphone', 'The Answering Machine', 'It says back what was said, only louder.', 'It is full. Nobody has the heart to clear it.', ['Every 4 seconds, it plays back part of the damage you did as a burst on a crowd.', 'It plays back a third more.', 'The burst is 30% wider.', 'Every 3 seconds.', 'It plays in 2 places.']),
];
