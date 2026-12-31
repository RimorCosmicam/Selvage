// The lesson's prompts, then one short line the first time each new doll, rule or guardian is met.
const RULES = {
  spot: 'Slam things together inside the limelight. It hits them much harder.',
  page: 'Step out from under the shadow before the page lands. It flattens enemies too.',
  ice: 'Everything slides here. Let go of a direction early.',
  keys: 'Stay off the glowing keys. They throw enemies as well.',
  sway: 'Hold on to a pole when the arrows light up. Everything else goes into the side of the bus.',
  plates: 'The plates are hot. Dash into one to send it flying through them.',
  soap: 'Enemies slip on the soap. When a washer shakes, get out of its way.',
  tiles: 'When the tiles light up, stand on a dark one.',
  lanes: 'When a lane lights up, a ball is coming down it. Leave them in its way.',
  barriers: 'When a line turns red, a barrier is about to drop on it. While it is down, nothing gets through.',
  paint: 'The pictures wake up, one at a time. Keep off the one that glows, and let them have it.',
  outage: 'The lights go, and then the windows blow in. Stand in the dark, away from the glass.',
  film: 'Walk into the picture and you are in the film. When it burns, step out.',
  beds: 'The beds roll along their lines. Dash into one to ride it.',
  belts: 'The belts carry everything to the stamps. Send enemies along, and step off in time.',
  drills: 'A crack shows where the ground will open. Hop over with a dash.',
  locks: 'One side fills with water. When the gates open, it all comes across.',
  waves: 'The speakers push everything in rings, and then they howl. Keep away from them.',
  ovens: 'When an oven clicks, its door is about to open. Do not be in front of it.',
  coils: 'The current jumps from coil to coil. Stay between the lines.',
  halves: 'Half the floor is live. Tread on a yellow switch, and it is the other half.',
  relight: 'The stage goes dark, a slice at a time. Touch the lamp in a dark slice, and it all comes back.',
  swell: 'A wave is coming up the street. Stand where the yellow arrows are, and it goes past you.',
  desks: 'Dash into a desk, and its whole row goes off along the line.',
  laps: 'The lanes carry you. At the whistle they turn. Be away from the red ends.',
  kelp: 'Nothing sees you in the tall kelp, and your hits hurt more from there. When a patch turns red, get out.',
  planks: 'The boards creak, and then they break. Knock enemies into the hole.',
  deckroll: 'The deck tips, and barrels roll down it. Keep off the red lines.',
  bubbles: 'Bubbles come up through the red gratings. The yellow one keeps you safe.',
  panes: 'When a pane cracks, the whole tank is about to come across. Get off its line.',
  bulkheads: 'One room is going to flood. Turn the wheel in the middle, and it is the one across from it.',
  coral: 'Coral stops everything. Dash through it, and the pieces hit what is behind.',
  pageturn: 'The books draw you in, and then they shut. Do not be in the middle.',
  gulp: 'It breathes in, and then it breathes out along the middle. Walk against it, and keep to the side.',
  ribs: 'Two pairs of ribs are about to close. Stand between the red ones.',
  cannons: 'The fuses are lit. Tread on a yellow one to put it out, or keep out of the line.',
  jellies: 'When they glow red they are about to sting. Dash through a yellow one, and it stings the enemies.',
  pressure: 'The dark comes in from the edge. Get inside the dashed ring.',
  geysers: 'They blow one after another. Keep off the red ones.',
  drain: 'The water runs to the middle. Stand on a yellow ring by the chain, and it holds you.',
  train: 'Pull enemies onto the track, and keep off it when the lamps flash.',
};
const GUARDIANS = {
  understudy: 'Watch the mask. Each one knows a single trick.',
  mantis: 'When flowers fall in a ring, the middle is safe.',
  stag: 'Step aside when it lowers its head. It needs a moment after it hits the glass.',
  hands: 'They slap left, then right. Keep moving.',
  master: 'When he whistles, a train is coming down the track under you.',
};
// The same rules, for dolls with nothing to pull.
const PLAIN_RULES = {
  spot: 'Hit things inside the limelight. It hurts them much more.',
  train: 'Keep off the track when the lamps flash. The train hurts enemies too.',
};
// The first time a dream turns out to help the doll.
const REACTIONS = {
  page: 'The page did half the work. Your next fold is huge, and does double damage.',
  dark: 'It is dark, so your beam reaches much further, and burns hotter.',
  ice: 'It is icy here. On ice nothing can hold on, so everything slides faster and crashes harder.',
  beat: 'The tune has caught. Blows you block now charge twice as much.',
};
const TIP_SECONDS = 6;

export function createTeacher({ touch, store, key }) {
  // Keyed by state.lesson.step; the sim decides when each one is learned. Made afresh, as keys may change on the way.
  const steps = () => ({
    walk: touch ? 'Drag on the left to walk.' : `${['up', 'left', 'down', 'right'].map(key).join(' ')} to walk.`,
    throw: touch ? 'Hold Stitch to throw the needle through two things.'
      : 'Aim with the mouse. Hold the left button to throw the needle through two things.',
    pull: touch ? 'Now Pull. They will meet in the middle.'
      : `Now the right button, or ${key('pull')}, to pull. They will meet in the middle.`,
    button: 'Stitch the brass button too, then pull. They hit it harder.',
    dash: touch ? 'When the floor is marked, Dash out of the way.' : `When the floor is marked, press ${key('dash')} to dash out of the way.`,
    hare: 'He is very tired. Stitch him to something, and pull.',
    fear: 'It is only a small one, and it is yours. Look at it, and do what you just learned.',
    chair: 'It only wants to be folded up. Do what you just learned.',
    clock: 'It only wants you to be on time. Do what you just learned.',
    hoover: 'It only knows one thing. Do what you just learned.',
  });
  const kits = () => {
    const main = touch ? 'the first button' : 'the left button', other = touch ? 'the second button' : `the right button, or ${key('pull')},`;
    return {
      fold: {
        one: `Hold ${main} to widen a fold, and let go when it is full. A full fold crushes everything on both halves. A quick one hardly hurts.`,
        two: `Now stand near them and press ${touch ? other : `the right button, or ${key('pull')}`}. The floor folds away from you, and takes you along.`,
        prop: 'That glass paperweight is heavy. Fold the floor it stands on, and it lands like a boulder.',
      },
      beam: {
        one: `Hold ${main}, and keep your light on one of them. It gets hotter and hotter, until it catches light.`,
        two: `Hold ${other} to shut your lamp. Let go when it is full: everything near you gets the flash.`,
        prop: 'Shine through the glass prism. It splits your beam in three.',
      },
      guard: {
        one: `Face them and hold ${main}. Every blow you block charges your thrust. Then let go.`,
        two: `Press ${other} to dare them. They all come for you at once, and take more damage. Get your guard up!`,
        prop: 'Thrust at the toy drum. The boom hurts everything around it.',
      },
      tilt: {
        one: `Hold ${main} to tip the floor that way. They slide, and crash. Then swing it back the other way: every swing after a crash hits harder.`,
        two: `Press ${other} to turn the world over. Everything floats up, then drops at once.`,
        prop: 'Tip the floor so that your snowball rolls through the snow drift. The drift bursts, and the ball is huge.',
      },
      swing: {
        one: `Hold ${main} near an enemy to hook it and whirl it round. Wait until it is at full swing, then let go to throw it into another.`,
        two: touch ? 'Press the second button. The nearest enemy will fight for you for a while.' : `Point at an enemy and press ${other} to take it over. It will fight for you for a while.`,
        prop: `Hook the sandbag with ${main}, whirl it, and let it go at them. It lands very hard.`,
      },
      roll: {
        one: `Hold ${main} to roll. Roll over two enemies and they stick. Let go before you are out of breath, to flop on them.`,
        two: `Stand close to them and press ${other} to hug. It crushes everything near you.`,
        prop: 'Roll through the tower of blocks. The blocks stick, and burst out when you flop.',
      },
      fetch: {
        one: `Press ${main} to throw the ball. It bounces between them, then goes up. Stand on the shadow where it comes down, and catch it. Every catch makes the next throw bigger.`,
        two: `Go close and press ${other} to bark. They all fly back. If the ball is in the air, it sets off again.`,
        prop: 'Bark next to the squeaky toy, or hit it with the ball. The squeak hurts everything around it.',
      },
      hunt: {
        one: `Hold ${main} to crouch. The world slows down. Point at one enemy, then the other, and let go. You pounce through both, and the last is hit hardest.`,
        two: `Go close, and press ${other} to bat one away, into the other.`,
        prop: 'Bat the flower pot, or pounce through it. It breaks over everything near it.',
      },
      burrow: {
        one: `Hold ${main} to dig. Nothing can touch you down there. Steer under them, and let go to burst out.`,
        two: `The way you dug is still open. Dig a long tunnel under them, then press ${other} to let it all fall in.`,
        prop: 'Dig through the molehill. It bursts, and hurts everything around it.',
      },
      squawk: {
        one: `Press ${main} to squawk. A ring closes in around you. Squawk again just as it closes, and keep to the beat. Every one is louder.`,
        two: `Wait for one of them to attack. Then press ${other} to say it back at them, much louder.`,
        prop: 'Squawk at the wind chimes. They ring, and hurt everything around them.',
      },
      spear: {
        one: `Press ${main} to throw your spear. It stays where it lands.`,
        two: `Now press ${other} to leap to it as a jaguar. You claw everything on the way. Throw again as you land, and each leap in a row hits harder.`,
        prop: 'Throw your spear at the puffball, or leap through it. It bursts, and hurts everything around it.',
      },
      palms: {
        one: `Hold ${main} to touch them, very quickly. It seems to do nothing. Every touch leaves a petal. Keep on until a flower is full.`,
        two: `Now press ${other} to join your hands. Every petal goes off at once, and a full flower hits much harder.`,
        prop: 'Touch the singing bowl. It rings, and hurts everything around it.',
      },
      phone: {
        one: `Hold ${main} until the frame turns sharp, then let go. Everything in the picture freezes.`,
        two: `Now press ${other} to throw the picture. Everybody in it comes crashing down.`,
        prop: 'Take a picture of the neon sign. It bursts, and hurts everything around it.',
      },
      giant: {
        one: `Press ${main}. The giant behind you brings down its left fist, then its right. Press a third time just as the ring closes, and both come down.`,
        two: `Go close and press ${other} to open your eyes. The giant sweeps the floor in front of you.`,
        prop: 'Bring a fist down on the standing stone. It cracks, and hurts everything around it.',
      },
      star: {
        one: `Press ${main} to drop a tiny star near them. Keep holding to steer it. Whatever it passes goes into orbit.`,
        two: `When it has caught a few, press ${other}. The star collapses. The more it holds, the bigger the bang.`,
        prop: 'Let a star collapse next to the moon rock. It bursts, and hurts everything around it.',
      },
      lines: {
        one: `Hold ${main} and draw a line all the way round them. When it meets itself, it fills in, and they are caught in it.`,
        two: `Now press ${other} to set off all the paint. The more there are in a shape, the harder it goes up.`,
        prop: 'Spray the paint drum. It bursts, and leaves a big round shape, ready to be set off.',
      },
      dough: {
        one: `Hold ${main} to throw dough at them. It sticks, and slowly rises. The ring around it shows how far it is.`,
        two: `Wait until it turns golden. Then press ${other}, and every lump goes off at once.`,
        prop: 'Throw dough at the sack of flour, then use the pin. It bursts, and hurts everything around it.',
      },
      mop: {
        one: `Hold ${main} and mop the floor in front of you. They slip on it.`,
        two: `Now press ${other}. The shock runs through every puddle that touches another, so make one big one.`,
        prop: 'Shock the bucket, or mop next to it. It tips over, and hurts everything around it.',
      },
      cab: {
        one: `Hold ${main} to drive. Drive into them, and they get in.`,
        two: `The meter over the roof is running. Press ${other} to brake, and they all fly out. The longer the ride, the harder they land.`,
        prop: 'Drive into the parking meter, or brake so that they land on it. It hurts everything around it.',
      },
      bubble: {
        one: `Hold ${main} to blow a bubble. It rolls to wherever you point, and swallows whoever is in the way. The more there are in it, the bigger it gets.`,
        two: `Now press ${other} to pop it. Everybody in it comes flying out, and everything near it is hurt.`,
        prop: 'Roll a bubble up to the air tank and pop it there. The tank bursts too, and hurts everything around it.',
      },
      cast: {
        one: `Point at one of them and press ${main}. The hook sticks. Hook the other one too.`,
        two: `The line goes slack and tight. Press ${other} while it is tight, and they fly over your shoulder, onto the rest.`,
        prop: 'Throw your hook at the lobster pot, or drop a catch on it. It bursts, and hurts everything around it.',
      },
      ring: {
        one: `Press ${main} to throw a ring. It floats back to you by itself, so stand where they are in its way.`,
        two: `When a ring or two are out there, press ${other} to whistle. They all come in at once, and bring everybody along.`,
        prop: 'Throw a ring at the beach ball. It bursts, and hurts everything around it.',
      },
      shells: {
        one: `Hold ${main} to use the shell you live in. Every sort does something else, and it cracks as you go.`,
        two: `Press ${other} to throw it, and move into the next. The more it is cracked, the harder it bursts. Do not wait until it breaks.`,
        prop: 'Hit the sandcastle, or throw a shell at it. It bursts, and hurts everything around it.',
      },
      streams: {
        one: `Hold ${main} to pour a current. It carries them off. Pour another across it, and the water turns where they meet.`,
        two: `Now press ${other}. Every current surges at once, and where they cross it is worst.`,
        prop: 'Pour a current over the barrel. It bursts, and hurts everything around it.',
      },
      cables: {
        one: `Point at one of them and hold ${main} to plug it in. Then plug in another. Now whatever hits one hits both.`,
        two: `Press ${other} to ring them. The more of them are on the line, the harder it hits.`,
        prop: 'Plug in the phone box as well, then ring. It hurts everything around it.',
      },
      tail: {
        one: `Press ${main} to crack your tail. Stand so that they are in the bright band: the very tip hits four times as hard.`,
        two: `Press ${other} to drop your tail. They all go after it, and then it bursts. A longer one grows back.`,
        prop: 'Crack the warm stone with your tail. It splits, and hurts everything around it.',
      },
    };
  };
  const met = new Set(store.get('met', []));
  let tip = null;

  function lesson(state) {
    const step = state.lesson?.step;
    // Between the two arenas there is nothing to practise but walking.
    if (state.arena === 0 && state.layout.arenas[0]?.cleared) return 'Walk on, over the ribbon.';
    if (step === 'pull' && !state.thread.ids.length) return 'The thread came loose. Stitch two again, then pull.';
    if (state.kitId !== 'sew' && step === 'hare' && state.kit) return state.story === 'home' ? steps().hoover : state.story === 'inward' ? steps().fear : state.story === 'shift' ? steps().clock : state.story === 'tide' ? steps().chair : 'He is very tired. Do what you just learned.';
    return kits()[state.kitId]?.[step] ?? steps()[step] ?? null;
  }

  // Shows a line once per save.
  function meet(key, line) {
    if (!line || met.has(key)) return;
    met.add(key);
    store.set('met', [...met]);
    tip = { line, left: TIP_SECONDS };
  }

  return {
    reset() { tip = null; },
    react(id) { meet(`reaction.${id}`, REACTIONS[id]); },
    // Returns the line to show now, or null. dollLine says how the current doll plays.
    update(state, dt, dollLine) {
      if (state.tutorial) return lesson(state);
      if (state.story === 'inward' && state.chapter > 0) meet('trip', 'Too much to look at? Turn the visuals down in the settings: Play, Trip effects.');
      if (state.keepsakes?.length) meet('keepsake', 'Your keepsake fights by itself. There is nothing to press.');
      if (state.dollId !== 'cloth') meet(`doll.${state.dollId}`, dollLine);
      if (state.boss && !tip) meet(`boss.${state.boss.type}`, GUARDIANS[state.boss.type]);
      const rule = state.rule?.id;
      if (state.fighting && !tip) meet(`rule.${rule}`, (state.kit ? PLAIN_RULES[rule] : null) ?? RULES[rule]);
      if (tip && (tip.left -= dt) <= 0) tip = null;
      return tip?.line ?? null;
    },
  };
}
