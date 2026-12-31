// The story, as data. Pure text: no game rules, no DOM. See "STORY" in DESIGN.md for how to add to it.
//
// It is about anybody. No names, ages, years or family ties in the text: only somebody who cannot sleep on the last night in
// an old house, and somebody else who sewed them a doll, left by train one winter and never came back. The doll walks through
// the night from the oldest memory to the newest. The Unpicker is the part of the sleeper that would rather forget.

export const STORY = {
  words: { won: 'The dreamer is asleep', lost: 'You came undone', who: 'Doll', woken: 'A new doll has woken', play: 'Play this doll', other: 'Choose another doll', square: 'A new square for the quilt', on: 'on the quilt', kept: 'Sewn into the quilt tonight', see: 'See the quilt', night: 'first night finished' },
  id: 'night', name: 'The Last Night', cast: 'Toys', who: 'Who walks tonight?', begin: 'Begin the night',
  blurb: 'An old house, on its last night. The toys walk through what somebody remembers, room by room, until they can sleep.',
  premise: 'It is the last night in an old house, and somebody cannot sleep. You are a doll they were given long ago.',
  lesson: { title: 'Before', line: 'Somebody sewed you from what was left of a quilt. These were your first steps.' },
  acts: [
    { id: 'curtain', name: 'The Curtain', when: 'Long ago', line: 'Two children built a theatre out of paper.' },
    { id: 'house', name: 'The House', when: 'A little later', line: 'Every room had a sound, and they knew them all.' },
    { id: 'leaving', name: 'The Leaving', when: 'One winter', line: 'One suitcase in the hall. One of them was staying.' },
    { id: 'quiet', name: 'The Quiet', when: 'The years after', line: 'There was time to write. There was always going to be time.' },
    { id: 'tonight', name: 'Tonight', when: 'Now', line: 'The boxes are packed. The bed is the last thing left.' },
  ],
  endings: {
    // Shown after the final guardian. `whole` once every memory in the game at that moment has been found.
    first: ['Sleep comes. Some of it has been remembered.', 'There are rooms in this house you have not walked through yet.'],
    later: ['Sleep comes again. A little more of it came back tonight.', 'There are still blank squares in the quilt.'],
    whole: ['All of it is remembered now, even the train.', 'In the morning, somebody will buy a stamp.', 'And there is cloth left over. There is always some left over.'],
    lost: ['Somebody turns over. It is still dark.', 'The thread slipped. It was almost there.', 'Not that one. Not tonight.'],
  },
  // How the eye was closed, by the way the doll fights. Told before the ending.
  closings: {
    sew: 'The eye is sewn shut, with small stitches, so it will open again.',
    fold: 'The night is folded down over the eye, one pleat at a time. A fold can always be opened.',
    guard: 'The eye winds down, click by click, and closes. The guard is posted until morning.',
    beam: 'The light is turned down, little by little, until the eye closes by itself.',
    tilt: 'It begins to snow, very quietly, until the eye is covered and nothing in the house makes a sound.',
    swing: 'The eyelid is let down on its strings, as gently as a curtain, and tied off with bows.',
    roll: 'The blanket is pulled right up, and the eye closes by itself.',
  },
  blank: 'A square not sewn yet.',
};

// The second story. It is about anybody's pet: no names, and nobody says whose it is.
export const HOME = {
  words: { won: 'Home', lost: 'You lost the way', who: 'Animal', woken: 'Another animal is lost', play: 'Walk with this one', other: 'Choose another animal', square: 'A new square for the blanket', on: 'on the blanket', kept: 'Remembered on the way', see: 'See the blanket', night: 'first way home finished' },
  id: 'home', name: 'The Long Way Home', cast: 'Pets', who: 'Who is going home?', begin: 'Set off',
  blurb: 'A door was open for one moment, a long way from home. A small animal has to find the way back by itself.',
  premise: 'A door was left open, a long way from home. Nobody saw you get out. You know the way by heart, or nearly.',
  lesson: { title: 'Before', line: 'A garden, a gate, and somebody calling. You learned all of it here.' },
  acts: [
    { id: 'lost', name: 'The Open Door', when: 'The first day', line: 'The car stopped for a minute. Then it was gone.' },
    { id: 'fields', name: 'The Open Country', when: 'The third day', line: 'Everything out here is taller than you, and moves.' },
    { id: 'wilds', name: 'The Wild', when: 'The second week', line: 'Nothing here has ever been called in for supper.' },
    { id: 'edges', name: 'The Edge Of Town', when: 'The last warm day', line: 'Everything here has been put down by somebody, and not picked up again.' },
    { id: 'lights', name: 'The Lights', when: 'The first frost', line: 'So many doors, and all of them somebody else\'s.' },
    { id: 'street', name: 'The Street', when: 'Tonight', line: 'You know this lamp post. You know this wall.' },
  ],
  endings: {
    first: ['The light goes on over the door.', 'Somebody has been leaving it open a little, every night.'],
    later: ['The light goes on over the door again.', 'There were other ways to come. You have not smelled all of them yet.'],
    whole: ['You know every step of the way now.', 'The bowl is where it always was. It is full.', 'Nobody shuts the door until you are asleep.'],
    lost: ['You curl up small, and wait for it to be light.', 'Not today. But it is that way. You are sure of it.', 'Somewhere, somebody is still calling.'],
  },
  // How the door was opened, by the animal that did it.
  closings: {
    fetch: 'You put the ball down on the step, very gently, and bark once. Feet on the stairs.',
    hunt: 'You sit down on the step and look the other way, as if you had only just thought of coming in. The handle turns.',
    burrow: 'You scratch at the bottom of the door, where the old marks are. Somebody inside knows those marks.',
    squawk: 'You say the word that was always called from this door. Inside, somebody drops a cup.',
    tail: 'You lie down on the step, where the warm air comes out from under the door. The warm air gets wider.',
  },
  blank: 'A place not passed yet.',
};

// The third story. A cup beside a fire, and a way down into one's own mind. No substance, people or faith is ever named: it may be a
// ceremony, a meditation or a dream, whichever the player knows. The last one waiting at the bottom is oneself.
export const INWARD = {
  words: { won: 'Light', lost: 'You came back up too soon', who: 'Traveller', woken: 'Somebody else sits down by the fire', play: 'Go down with this one', other: 'Choose another traveller', square: 'A new thread in the pattern', on: 'in the pattern', kept: 'Understood on the way down', see: 'See the pattern', night: 'first way in finished' },
  id: 'inward', name: 'The Way In', cast: 'Travellers', who: 'Who drinks from the cup?', begin: 'Drink',
  blurb: 'A fire, a cup, and a long way down. It starts out kind. It does not stay kind, and there is no way out but through.',
  premise: 'You sat down by the fire with a question. Somebody handed you a cup. The question went down first.',
  lesson: { title: 'The Fire', line: 'Sit. Breathe. The first thing you meet is always a small one.' },
  acts: [
    { id: 'threshold', name: 'The Threshold', when: 'The first breath', line: 'The trees were ordinary trees. Then they were listening.' },
    { id: 'opening', name: 'The Opening', when: 'The tenth breath', line: 'Everything here breathes. After a while you notice it is not in time with you.' },
    { id: 'sinking', name: 'The Sinking', when: 'Between two breaths', line: 'There is no floor to it. After a while, that stops being frightening.' },
    { id: 'faces', name: 'The Faces', when: 'You stopped counting', line: 'You have been a great many people. They are all in, and they are all looking.' },
    { id: 'turning', name: 'The Turning', when: 'Round and round', line: 'You have been here before. You were a different size, and there were more of you.' },
    { id: 'undoing', name: 'The Undoing', when: 'No time at all', line: 'What you were sure of runs down the walls. You would like to go back now.' },
    { id: 'beyond', name: 'The Other Side', when: 'Before there was a when', line: 'Everything you know goes by, very fast, and then the stars do. Something out there has kept your place.' },
    { id: 'centre', name: 'The Centre', when: 'Always', line: 'There is nothing left to hold on to. Under the pattern, somebody is waiting.' },
  ],
  endings: {
    first: ['There was never anybody to beat.', 'You open your eyes. The fire is still warm. It has been one night.'],
    later: ['You knew the way this time, and it was still long.', 'There are other ways down. They all come out here.'],
    whole: ['You have met everyone who lives in you, and they have all sat down.', 'It is morning. You are the same, and lighter.', 'Somebody hands the cup to the next one.'],
    lost: ['You hold on too tight, and it lets you go.', 'The fire cracks. You are sitting beside it, breathing fast.', 'Not that door. Not yet.'],
  },
  // How the last one was met, by whoever met it.
  closings: {
    spear: 'You put the spear down between you. The jaguar lies down on it, and purrs.',
    palms: 'You join your hands. So does it. For once there is nothing left to let go of.',
    phone: 'You take one more picture. You are both in it. You put the phone away.',
    giant: 'You open your eyes. The giant kneels, very slowly, so that you can see its face. It is yours.',
    star: 'You let go of the last star. It goes up by itself, and the whole sky turns out to be the same size as you.',
  },
  blank: 'A thread not followed yet.',
};
// The fourth: the lights of a city go out one by one, and the people who work while it sleeps go after them.
export const SHIFT = {
  words: { won: 'Clocked off', lost: 'Sent home early', who: 'Worker', woken: 'Somebody else turns up for work', play: 'Send this one out', other: 'Choose another worker', square: 'A new light on the board', on: 'on the board', kept: 'Lit again tonight', see: 'See the board', night: 'first shift finished' },
  id: 'shift', name: 'The Night Shift', cast: 'Night Workers', who: 'Who is on tonight?', begin: 'Clock on',
  blurb: 'The lights of the city are going out, one after another. Only the people who are still at work have noticed.',
  premise: 'At eleven o\'clock a street went dark, then the next one. Everybody was asleep. Almost everybody.',
  lesson: { title: 'The Staff Room', line: 'Coat on the hook. Card in the slot. The clock never liked anybody.' },
  acts: [
    { id: 'clockon', name: 'Clocking On', when: 'Eleven o\'clock', line: 'One street is out already. The last bus is going that way.' },
    { id: 'openlate', name: 'Open Late', when: 'Midnight', line: 'Two windows are still lit on the whole street. Somebody has left a light on for you.' },
    { id: 'lastgame', name: 'The Last Game', when: 'One o\'clock', line: 'Nobody is playing. All of it is switched on, and all of it wants to win.' },
    { id: 'underneath', name: 'Underneath', when: 'Two o\'clock', line: 'The road goes on without you. Down here you can hear it think.' },
    { id: 'lightsout', name: 'Lights Out', when: 'Three o\'clock', line: 'The whole city goes, all at once. It is only you now, and whatever you are holding.' },
    { id: 'waiting', name: 'The Waiting', when: 'Half past three', line: 'Some places never shut. They only go very quiet.' },
    { id: 'mending', name: 'Works Ahead', when: 'Four o\'clock', line: 'Somebody digs it up, and somebody fills it in, and in the morning nobody knows.' },
    { id: 'onair', name: 'On The Air', when: 'Half past four', line: 'One voice is still talking. It has been reading out the names of the streets.' },
    { id: 'current', name: 'The Current', when: 'Five o\'clock', line: 'This is where all of it comes from. Something in here has been keeping it.' },
    { id: 'firstlight', name: 'First Light', when: 'Sunrise', line: 'It is darkest here. Then you see the edge of a roof.' },
  ],
  endings: {
    first: ['One by one, they come back on: the bus stop, the counter, the kitchen on the fourth floor.', 'The sun comes up as if it had nothing to do with you.', 'You go home, and sleep right through it.'],
    later: ['Nobody will ever know that it went dark.', 'Somebody yawns, and puts the kettle on, and it works.'],
    whole: ['Every light in the city is lit, and somebody is under each of them.', 'A window opens. Somebody waves at you, without knowing why.', 'You wave back. Good morning. Good night.'],
    lost: ['One more street goes dark behind you.', 'You sit down on the kerb for a minute.', 'There is always tomorrow night.'],
  },
  closings: {
    lines: 'You sit down on an empty paint drum. Everything that is awake now is driving between your lines.',
    dough: 'You take the first loaf out. The whole street smells of it.',
    mop: 'You wring out the mop. The floor is so clean that the sky is in it.',
    cab: 'You turn off the little lamp on the roof. The last fare was you.',
    cables: 'You pull out the last plug. Everybody has got through.',
  },
  blank: 'A light still out.',
};
// The fifth: the sea came in one night over a whole town and did not go out again. Somebody has to walk down and pull out the plug.
export const TIDE = {
  words: { won: 'Out with the tide', lost: 'Washed up', who: 'Swimmer', woken: 'Somebody else wades in', play: 'Send this one down', other: 'Choose another swimmer', square: 'A new find on the shelf', on: 'on the shelf', kept: 'Found again', see: 'See the shelf', night: 'first time to the bottom' },
  id: 'tide', name: 'The Tide', cast: 'Swimmers', who: 'Who is going down?', begin: 'Wade in',
  blurb: 'The sea came in over a small town one night, and it never went out again. Somewhere at the bottom, there is a plug.',
  premise: 'It came up the high street a little after supper. It was very polite about it. By midnight it was over the roofs.',
  lesson: { title: 'The Beach Hut', line: 'Mind the step. Mind the deckchair. It has had people\'s fingers before now.' },
  acts: [
    { id: 'kneedeep', name: 'Knee Deep', when: 'At the top of the street', line: 'The shop signs are still lit, under the water. You take off your shoes, and then you put them on again.' },
    { id: 'indoors', name: 'Indoors', when: 'One floor down', line: 'You go in at an upstairs window. Everything in here has been put away, and has come out again.' },
    { id: 'outings', name: 'Sunday Places', when: 'Where everybody used to go', line: 'There was an ice cream van just here. You can still see where the queue stood.' },
    { id: 'lastboat', name: 'The Last Boat', when: 'Out of your depth', line: 'Somebody is still playing, and somebody is still selling tickets.' },
    { id: 'underglass', name: 'Under Glass', when: 'Where the daylight stops', line: 'You look up, and there is no longer any up. From here on, whatever shines is alive.' },
    { id: 'growing', name: 'What Grew There', when: 'A long way under', line: 'It has been down here so long that it has started to be something else.' },
    { id: 'swallowed', name: 'Swallowed', when: 'Inside', line: 'It is dark, and it is warm, and it moves.' },
    { id: 'notstars', name: 'Not Stars', when: 'Below the maps', line: 'A few lights, a long way off. You wave. One of them waves back.' },
    { id: 'thebottom', name: 'The Bottom', when: 'Nearly the bottom', line: 'There is nothing below this. Then you see that there is a little more.' },
    { id: 'theplug', name: 'The Plug', when: 'The bottom', line: 'It is on a chain, like any other. You take hold of it with both hands.' },
  ],
  endings: {
    first: ['It goes down with the noise that every bath has ever made.', 'Roofs come up first, and then the bandstand, and then the whole wet street, with the sun in it.', 'Somebody opens a door, and sweeps the sea out over the step.'],
    later: ['The town stands and drips. It will be weeks before the clocks are right.', 'There is a fish in the postbox. Somebody carries it down to the harbour in a hat.'],
    whole: ['Everything that was lost is lying in the street, drying in the sun.', 'They come out one by one and find what is theirs, and hold it up, and laugh.', 'You find yours too. You had forgotten that it was so small.'],
    lost: ['You come up again, a long way out.', 'The water is quite flat, as if it had never seen you before.', 'You float for a while, and then you take a breath.'],
  },
  closings: {
    bubble: 'You undo the hatch, and the last of the sea runs out over your boots. The air smells of toast.',
    cast: 'You fold up the chair. There is nothing on the hook, and there never was, and it was a lovely day.',
    ring: 'You count them twice. Everybody who went in has come out.',
    shells: 'There is a jam jar in the wet grass. You look at it for a while. You move in.',
    streams: 'Somebody picks you up and pulls out the cork. They read it standing in the road, and then they read it again.',
  },
  blank: 'Still out at sea.',
};
export const STORIES = { night: STORY, home: HOME, inward: INWARD, shift: SHIFT, tide: TIDE };
/** How many places of a story there are to play so far. */
export const builtOf = (story) => (STORIES[story] ?? STORY).built ?? (STORIES[story] ?? STORY).acts.length;
/** The story an act belongs to. */
export const storyOfAct = (act) => Object.values(STORIES).find((s) => s.acts.some((a) => a.id === act)) ?? STORY;

// One memory per dream, found the first time its guardian falls. `act` puts the dream in its place in the night.
export const MEMORIES = {
  theatre: { act: 'curtain', title: 'The first performance', text: 'One of them did all the voices. The other worked the curtain, and was told it was the most important part, and believed it for years.' },
  musicbox: { act: 'house', title: 'The tune', text: 'It always stopped four notes early. Somebody used to sing the rest from the next room, without looking up.' },
  attic: { act: 'house', title: 'The candle', text: 'They told each other ghost stories until neither dared go down. Then one went first, and held the light out behind for the other.' },
  piano: { act: 'house', title: 'Four hands', text: 'One played the low notes, the other the high ones. After the flood nobody had it tuned. The lid is still shut.' },
  papersea: { act: 'leaving', title: 'The boats', text: 'They folded one boat for each day that was left. The last one was hidden, as if that would help.' },
  station: { act: 'leaving', title: 'Platform two', text: 'Something was said through the glass, and answered with a nod. It had not been heard. Nobody ever asked.' },
  globe: { act: 'leaving', title: 'The parcel', text: 'It came the first winter: a small town, under glass, with snow. The card said, "It looks like this here. Come and see."' },
  letter: { act: 'quiet', title: 'The letter', text: 'It was written eleven times. Each one began the same way. Each one stopped in the same place.' },
  garden: { act: 'quiet', title: 'The book', text: 'A flower came every spring, pressed flat. One year the envelope was in somebody else\'s handwriting.' },
  wardrobe: { act: 'quiet', title: 'The coat', text: 'Everything came home in one box. The coat still had a train ticket in the pocket. It was for coming back.' },
  layby: { act: 'lost', title: 'The open door', text: 'There was a smell in the grass, a very good one. When you looked up, the car was a sound, and then it was not even that.' },
  allotment: { act: 'lost', title: 'The hosepipe', text: 'It used to be pointed at you on purpose, on hot days. You would run away, and then come straight back and stand in the same place.' },
  scrapyard: { act: 'edges', title: 'The back seat', text: 'There is a car here with the same seats. You climbed in, and lay down on the left, where you always lie. Nobody got in at the front.' },
  harbour: { act: 'edges', title: 'The holiday', text: 'You shouted at the sea until it went away. Everybody laughed, and somebody said you had done that. You have been rather proud of it since.' },
  corn: { act: 'fields', title: 'The whistle', text: 'Two notes, one up, one down. The wind does it sometimes, by accident. You sit up every time.' },
  storm: { act: 'fields', title: 'Under the table', text: 'When it thundered there was a place under the table, and a blanket, and somebody would come and sit on the floor too.' },
  river: { act: 'wilds', title: 'The bath', text: 'You hated it. There was a towel after, a warm one, and a great deal of laughing. You think about the towel.' },
  snowwood: { act: 'wilds', title: 'The foot of the bed', text: 'You were not allowed on the bed. You were on it every night. Somebody always lifted the blanket a little.' },
  market: { act: 'lights', title: 'The wrong name', text: 'Somebody crouched down and called you something else. They had a kind voice, and food. You ate it, and you went on.' },
  roofs: { act: 'lights', title: 'The posters', text: 'There is one on every lamp post down there, with your picture on it. The rain has been at them. Each time, they have been put up again.' },
  street: { act: 'street', title: 'The step', text: 'The step is worn in the middle, where you used to wait. Now somebody else has been sitting there, waiting, every night.' },
  mushroom: { act: 'threshold', title: 'The small sound', text: 'Under the leaves something had been talking the whole time, very quietly. It was only the ground, growing. You had always walked too fast to hear.' },
  roots: { act: 'threshold', title: 'The roots', text: 'They all held on to each other, down there in the dark. Not one of the trees was standing by itself. None of them had ever thought to mention it.' },
  glowing: { act: 'sinking', title: 'The bottom', text: 'You had been afraid of touching it for years. When you did, it lit up. It had only been waiting for something warm.' },
  papersky: { act: 'sinking', title: 'The tear', text: 'It came apart exactly where it had been folded, over and over, so as to fit. Behind it there was a great deal more sky.' },
  masks: { act: 'faces', title: 'The party', text: 'You had been the funny one, and the strong one, and the one who did not mind. They hung quite neatly side by side. The hook at the end was empty.' },
  kaleido: { act: 'turning', title: 'The bits of glass', text: 'It was only ever five bits of broken glass. It was the turning that made them beautiful, and nobody could have told you that beforehand.' },
  beyond: { act: 'beyond', title: 'The welcome', text: 'Every light there is had been looking for one thing, and it was you. You had forgotten something enormous. For as long as a breath, you knew it again.' },
  statics: { act: 'beyond', title: 'The gap', text: 'Between one picture and the next there was a gap, and it was quiet in there. All your life it had been there, between every two things.' },
  breath: { act: 'opening', title: 'The breath', text: 'It went in before you ever thought about it, and it will go out after. You were not doing it. It was doing you.' },
  eyes: { act: 'opening', title: 'The watcher', text: 'All your life you felt that somebody was watching. Here it was. It had been looking out through you, and it thought you were wonderful.' },
  mirrors: { act: 'faces', title: 'The face you show', text: 'There was one for work, and one for home, and one for when nobody was looking. You had not known that the last was also a face.' },
  small: { act: 'turning', title: 'The room', text: 'The chair was enormous. Somebody small sat under it, waiting to be found. You got down on the floor. It took a while.' },
  melt: { act: 'undoing', title: 'The clock', text: 'Every hour you were ever late ran down the wall, and made a small bright pool. You stood in it. It was warm.' },
  stairs: { act: 'undoing', title: 'The count', text: 'You had kept a list of everything you did wrong. It was very long and very neat. The last line said: and still here.' },
  matrix: { act: 'centre', title: 'The question', text: 'You had carried the question all the way down. When you looked, it was not a question. It was somebody, asking to be let in.' },
  bus: { act: 'clockon', title: 'The window seat', text: 'The same somebody always sat there, with their forehead on the glass, and always woke up one stop too late. The driver had begun to call out a stop early.' },
  diner: { act: 'openlate', title: 'The usual', text: 'Two cups, every night, at the end of the counter. Then one night, one of them came alone. Two cups were put down all the same.' },
  laundrette: { act: 'openlate', title: 'The odd sock', text: 'There is a line of them along the window, pegged up in case. One was collected, after eleven years. Nobody asked, and there was a hug.' },
  arcade: { act: 'lastgame', title: 'Three letters', text: 'The top name has been the same three letters since the machine was new. Every week somebody plays it, very well, and stops just short.' },
  bowling: { act: 'lastgame', title: 'Lane six', text: 'They came every week for thirty years, and never once got better. It was the only place where they all laughed at the same time.' },
  carpark: { act: 'underneath', title: 'The ticket', text: 'You paid for one hour, and stayed for three, because nobody wanted to be the first to say good night.' },
  underpass: { act: 'underneath', title: 'The names', text: 'Two names in a heart, and a date. One of them came back years later and painted over the other. You can still read it.' },
  towerblock: { act: 'lightsout', title: 'The torch', text: 'When the power went, everybody came out onto the stairs. It was the only time you ever heard the whole building laugh.' },
  lateshow: { act: 'lightsout', title: 'Row F', text: 'You had both seen it before. Neither of you said so. It was the best film you never watched.' },
  hospital: { act: 'waiting', title: 'The chair', text: 'Somebody sat up in that chair for four nights. In the morning they said they had only just got there.' },
  sorting: { act: 'waiting', title: 'The wrong address', text: 'It went to three towns and came back with a different note on it in each. Somebody had drawn a small ship.' },
  roadworks: { act: 'mending', title: 'The hole', text: 'They found a shoe down there, and a spoon, and a whole other street. They took a photograph, and filled it in.' },
  canal: { act: 'mending', title: 'The boat', text: 'It only went as fast as you could walk. So you walked beside it, all afternoon, and talked.' },
  mast: { act: 'onair', title: 'The request', text: '"This one is for whoever is still up," said the voice. You were quite sure that it meant you.' },
  bakery: { act: 'onair', title: 'The back door', text: 'At five in the morning they used to hand one out through the back door, too hot to hold. It was never on the bill.' },
  powerstation: { act: 'current', title: 'The hum', text: 'You never noticed it until it stopped. Then you understood that it had been there for your whole life, like somebody breathing.' },
  controlroom: { act: 'current', title: 'The note', text: 'Taped to the desk, in very old handwriting: "If you are the only one here, thank you."' },
  firstlight: { act: 'firstlight', title: 'The morning', text: 'You were not alone. You could see them now, all over the city: a van, a window, a painted line, a light above a door. Somebody waved.' },
  highstreet: { act: 'kneedeep', title: 'The umbrella', text: 'Somebody put it up in the middle of the street, in all that water, and laughed so much that they had to hold on to you.' },
  school: { act: 'indoors', title: 'The last row', text: 'There is a name cut into the desk, and under it, much smaller, another. They sat there for a year and never once spoke.' },
  pool: { act: 'indoors', title: 'The hand', text: '"I have got you," said the voice, and it had. Later you looked round, and it had let go long ago, and you were swimming.' },
  kelppark: { act: 'outings', title: 'The bench', text: 'They sat on that bench every Sunday and quarrelled about the ducks. It has a small brass plate now. It mentions the ducks.' },
  pier: { act: 'outings', title: 'The photograph', text: 'You put your faces through the holes. One of you was a mermaid, and one of you was a very small strong man. It is the only picture there is.' },
  ferry: { act: 'lastboat', title: 'The other side', text: 'Somebody waved from the deck until you could not see the hand any more. You kept on waving, in case they still could.' },
  bandstand: { act: 'lastboat', title: 'The waltz', text: 'Nobody else was dancing. It had started to rain. The band looked at each other, and played it again from the beginning.' },
  aquarium: { act: 'underglass', title: 'The glass', text: 'You both put a hand on it, one on each side of the same fish. For a moment it looked as if it could not decide.' },
  submarine: { act: 'underglass', title: 'The letter home', text: '"We have seen nothing at all," it says, "and I wish that you could see it."' },
  coralstation: { act: 'growing', title: 'The bouquet', text: 'It was left on the bench, on platform one, in its paper. Nobody came. It has taken root, and it is the most beautiful thing down here.' },
  library: { act: 'growing', title: 'Page ninety', text: 'In the margin somebody had written: "Are you crying too?" And under it, in a different pen: "Yes."' },
  bigwhale: { act: 'swallowed', title: 'The song', text: 'It has been singing the same thing for ninety years, on a note that no other whale can hear. You could hear it. You hummed.' },
  bonereef: { act: 'swallowed', title: 'The small ones', text: 'It has been dead for longer than there have been towns. There is somebody living in every part of it.' },
  wreck: { act: 'notstars', title: 'The table', text: 'It was laid for nine. The candles had gone out first, somebody wrote, so they told each other what everything tasted of.' },
  lanternfield: { act: 'notstars', title: 'The night swim', text: 'Wherever you moved your hands the water lit up. You wrote your names in it. They lasted about as long as it takes to read them.' },
  trench: { act: 'thebottom', title: 'The stone', text: 'You had carried it in your pocket since that day, so that you would not forget. You put it down here. There were a great many others.' },
  vents: { act: 'thebottom', title: 'The warm place', text: 'No light has ever been here, and nobody told them that it could not be done. They were quite happy. They made room.' },
  plug: { act: 'theplug', title: 'The bath', text: '"Where does it all go?" you asked, and somebody thought about it properly, and said: "Down. And then round. And then it is rain."' },
  eyelid: { act: 'tonight', title: 'The doll', text: 'At the bottom of the last box, under everything, was a doll. It was taken to bed. Somebody is holding it now.' },
};

// Whose hands each doll came from. Shown under its name.
export const DOLL_STORIES = {
  cloth: 'The left arm is sewn on twice. The first time, somebody cried and had to stop.',
  soldier: 'He stood guard on the windowsill the night of the train. Nobody told him he could stop.',
  crane: 'The hundredth of a hundred, folded for luck. The other ninety-nine went to sea.',
  puppet: 'It played every villain in the paper theatre. Its strings were cut so that it could rest.',
  bear: 'He used to be somebody else\'s. One morning he was on the pillow, and nobody ever mentioned it.',
  snowglobe: 'It came in the parcel, that first winter. It was shaken every night, so that it would be snowing in both places.',
  lantern: 'It burned in the hall for as long as anyone was still expected home.',
  dog: 'It heard its own street in the dark once, very faint, and has walked towards it ever since.',
  cat: 'It only went out for a moment. The window was left open for it, every night after.',
  rabbit: 'The hutch was moved while it was asleep. It has dug towards the smell of that garden all autumn.',
  parrot: 'It still says good morning in a voice that is not its own. It would like to hear the voice again.',
  iguana: 'There was a warm stone, and a lamp, and somebody who hummed. It has never been warm in quite that way since.',
  warrior: 'They never lost a fight, and could not say what any of them had been for.',
  monk: 'After a thousand quiet mornings, one was not quiet. It seemed polite to go and see who it was.',
  modern: 'There were nine alarms that morning. They turned all of them off, and then themselves.',
  sleeper: 'Every night the bed was empty by three, and every morning the feet were muddy. Tonight they went on purpose.',
  astronaut: 'They had been further away than anyone, and looked back, and it was small and blue. They have been trying to get back to that since.',
  painter: 'They have painted every line in the city, and nobody has ever seen them do it.',
  baker: 'Everybody in the street has eaten what they make. Hardly anybody has seen their face.',
  cleaner: 'There is a desk on the ninth floor with a drawing on it. It says thank you, and it does not say to whom.',
  driver: 'They have been told more secrets than anyone in the city, always by somebody looking out of the window.',
  operator: 'They have put through every kind of call there is, and always stayed on the line one breath too long, to hear somebody say hello.',
  divingbell: 'It was let down on a rope to look for something small. When the rope came down after it, it grew legs, and went on looking.',
  fisher: 'They have not caught anything in thirty years. They have never missed a day.',
  lifeguard: 'They learned to swim at forty, because somebody had once been in trouble, and they had only been able to shout.',
  hermitcrab: 'It moves whenever it gets too big for where it is. It is always frightened, for about as long as it takes.',
  bottle: 'It was thrown from a rock by somebody who did not say who it was for. It reads itself, on calm days, and still does not know.',
};

/** The memories a story keeps, in order. */
export const memoriesOf = (story) => Object.keys(MEMORIES).filter((id) => storyOfAct(MEMORIES[id].act).id === story);
