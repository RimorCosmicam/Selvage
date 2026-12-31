# SELVAGE: design and module contract

3D action game (browser, Three.js, ES modules, Vite). A small cloth doll crosses five dreams (from a pool of seven, by a branching route) made of felt, paper,
wood and brass. Its only weapon is a needle and thread: STITCH things together, then PULL so they slam into each
other. A full run is about 15 minutes and is a journey with an ending, not a wave-survival game: there are no XP
gems, no auto-fire and no endless hordes.
Look: a handmade miniature lit like a tabletop diorama: felt with visible stitches, folded paper, turned wood,
brass, buttons, soft warm key light, shallow-focus feel, gentle fog into a dream-coloured backdrop. No external
assets; geometry, textures and audio are procedural. Mood: melancholy and beautiful:
wistful, quiet between fights, muted colours with one warm accent, unhurried. Text is short, plain and a little sad.
Never jokey, never horror. Primary controls: keyboard and mouse (WASD, mouse aim, LMB throw, RMB or E pull, Space dash).
Default difficulty is a fair challenge: most people finish within a few tries.

## Ownership (edit only your own files)
- `src/sim/**`, `tools/bot.js`: simulation agent. Pure JS, NO three.js/DOM; must run in Node.
- `src/render/**`: rendering agent. Reads state, never mutates it.
- `src/ui/**`: UI and audio agent. Reads state, never mutates it.
- `index.html`, `src/main.js`, `src/input.js`, config: lead.

## Coordinates
Ground plane x/z, y up, units ~ metres. Doll radius 0.45, height ~1.7. The path runs mostly toward -z.
Camera looks toward -z from above (+y,+z): screen-up = -z, screen-right = +x.
`facing` = `Math.atan2(dx, dz)` radians, usable directly as rotation.y for a +z-facing model.

## Core combat
- THROW: the needle flies ~26 m/s along the aim, range ~13, piercing. Each enemy/anchor/prop it passes through takes
  small damage and is stitched onto the current thread, up to `thread.max` (starts 3). Needle returns
  automatically; throw again after ~0.35 s to add more stitches. Needle passes over nothing: walls don't exist.
- PULL: everything on the thread is yanked to the group's centre and collides. Damage grows more than linearly with
  the number stitched. With an anchor (a brass button fixed to the floor) or a heavy enemy on the thread, the rest
  slam into that, for a bonus. Only an anchor stitched: the doll zips to it (mobility). A single light enemy: yanked
  to the doll's front, stunned. A `pincushion` prop flies in and bursts into pins (area damage).
- The thread expires after ~6 s, or snaps if stretched beyond ~18 m. Stitched enemies are slowed 25%.
- DASH: ~1.2 s cooldown, brief invulnerability.
- Hostile attacks always have a visible wind-up (0.45 s or more).

## Journey
A run is five chapters. Chapter 0 is always `quilt`, chapter 4 always `eyelid`. After the guardians of chapters 0, 1
and 2 the player picks the next dream from 2 offered doors, drawn from the five middle dreams not yet visited.
Difficulty scales with chapter depth, not with which dream it is, so every middle dream must work at depth 1, 2 or 3.
Each chapter is 4 round arenas (radius 13-16) joined by ribbon bridges (width 4, ~10 long), loaded one chapter at a
time. Arenas 0-2 are fights with small readable groups (3-8 enemies, 2-3 groups each, next enters when the current is
nearly dead), arena 3 is the guardian. While fighting, the doll cannot leave the arena. Clear it -> choose 1 of 3
charms -> next bridge unrolls -> walk on. After a guardian -> charm -> small heal -> route choice -> next chapter.
Dreams, rules and guardians:
- `quilt` "The Quilt": felt hills, no rule. `hare` "The Hare With No Stuffing" (leaps, landing rings).
- `papersea` "The Paper Sea": `tide`: every ~8 s a folded wave pushes everything one way for 2 s.
  `heron` "The Folded Heron" (long line stabs, wing gusts).
- `musicbox` "The Music Box": `beat`: hostiles and their shots freeze 1 s every 4 s, when the tune catches.
  `dancer` "The Dancer Who Can't Stop" (spinning dashes, spirals of notes).
- `wardrobe` "The Wardrobe Moon": `pull`: gravity gently drags everything toward a wandering moon-shadow.
  `moonface` "The Moon On Strings" (gravity pulses, falling coats).
- `attic` "The Candle Attic": `dark`: every ~10 s the light sinks for 3 s; only eyes, telegraphs and the doll's small
  glow stay visible, and enemies hesitate (wind-ups 30% longer). `candle` "The Candle That Waited" (wax rings, flame lines).
- `letter` "The Letter Never Sent": `ink`: a blot spreads round a point for some seconds, then dries; inside it
  everything moves at 60%. `quill` "The Quill" (writes long strokes across the floor, ink spatter).
- `eyelid` "The Eyelid": rules of the dreams visited this run return, one per arena. Final guardian `unpicker`
  "The Unpicker", a giant seam ripper with hands: cuts telegraphed lines, cuts your thread, three phases.
Killing it: the doll sews the eyelid shut and the dreamer sleeps. Phase 'won'.
The doll has hearts and `winks` (lives, 3). At 0 hp: lose a wink, restart the current arena at full hp. No winks: 'lost'.

## Sim API (`src/sim/index.js`)
- `createGame({ seed, difficulty='normal' }) -> state`   ('gentle' | 'normal' | 'restless')
- `step(state, input, dt)`: fixed dt 1/60. `input = { mx, mz, ax, az, throw, pull, dash }`: mx/mz move axes in
  [-1,1] (sim normalises), ax/az a world-space aim direction (0,0 = auto-aim nearest), throw may be held (auto
  repeats on cooldown), pull and dash are press edges. No-op unless phase is 'playing'.
- `chooseCharm(state, index)` in phase 'charm'; `rerollCharms(state)` spends a `state.rerolls` (starts 2).
- `chooseRoute(state, index)` in phase 'route'.
- `CHARMS, ENEMIES, DREAMS` id-keyed definitions: charms `{id,name,desc,icon (one emoji),max}`; enemies
  `{id,name,radius,heavy,boss}`; DREAMS id-keyed `{id,name,line /*one short intro sentence*/,rule,ruleText,icon}`.
- `formatTime(seconds) -> 'mm:ss'`. All randomness from a seeded PRNG in state; no Math.random or Date.

## State
```
state = {
  seed, difficulty, time, phase: 'playing' | 'charm' | 'route' | 'won' | 'lost',
  chapter /*depth 0..4*/, dream /*id of current dream*/, route: [dreamId] /*visited, in order, incl. current*/,
  routeChoices: [{ id, name, line, ruleText, icon }], arena /*0..3*/, fighting /*bool*/,
  layout: { arenas: [{ x, z, radius, cleared }], bridges: [{ x1, z1, x2, z2, width, open /*0..1 unrolled*/ }],
            decor: [{ kind /*renderer's choice of 0..5*/, x, z, scale, rot }] /*outside walkable space*/ },
  layoutId,            // changes when a new chapter's layout loads; renderer rebuilds on change
  rule: { id: null|'tide'|'beat'|'pull'|'dark'|'ink', t /*0..1 through cycle*/, active, warn /*bool, ~0.8 s before*/,
          dx, dz /*tide direction*/, x, z, radius /*moon-shadow or ink blot*/ },
  player: { x, z, vx, vz, facing, moving, hp, maxHp, winks, dashCd, dashCdMax, dashing, invuln, zipping,
            throwCd, aimX, aimZ },
  needle: { active, x, y, z, dx, dz, returning },
  thread: { ids: [uid...] /*in stitch order*/, max, t /*s left*/, duration, pulling /*bool*/ },
  enemies: [{ uid, type, x, y, z, vx, vz, facing, hp, maxHp, radius, elite, hitFlash /*0..1*/, attackT /*0..1 wind-up or 0*/,
              stitched, stun /*s*/, spawnT /*1..0 entering*/, phase /*bosses*/, anim /*string hint or ''*/ }],  // alive only, cap 40
  props:   [{ uid, kind:'button'|'pincushion', x, y, z, radius, stitched }],
  shots:   [{ uid, kind:'spit'|'note'|'coat'|'pin', hostile, x, y, z, vx, vz, radius, life }],   // cap 200
  hazards: [{ uid, kind:'ring'|'line'|'cone', x, z, radius, x2, z2, width, facing, arc, t, duration }], // hostile
              // telegraphs, strike when t >= duration. ring: x,z,radius. line: x,z -> x2,z2, width. cone: x,z,facing,arc,radius
  pickups: [{ uid, kind:'heart'|'spool', x, z }],
  boss: null | { uid, type, name, hp, maxHp, stagger /*0..1*/ },
  charms: [{ id, level }], choices: [{ id, name, desc, icon, level, isNew }], rerolls,
  stats: { kills, damage, damageTaken, bestPull /*most things in one pull*/, pulls, winksLost },
  events: []   // appended in step; main drains after renderer, UI and audio have seen them each frame
}
```
## Ids (renderer needs a look for each, plus a safe fallback)
Enemies: `button` (felt chaser), `moth` (paper, swoops, flies), `snipper` (scissor crab, lunges, and cuts the
thread if it reaches it between two stitches), `lamp` (paper lantern, ranged spit, keeps away), `thimble` (brass
helmet: frontal needle hits glance off, no damage, no stitch), `nester` (wooden nesting doll, splits into 2
`nestling`), `nestling`, `bolster` (heavy cushion, slow slam; others get pulled to it). Bosses: `hare`, `heron`,
`dancer`, `moonface`, `candle`, `quill`, `unpicker` (all heavy: slam stitched things INTO them for big damage and stagger).
Charms: ~16, changing how you play: longer thread, +1 stitch, twin needle, burning thread, pull shockwave,
pins on dash, longer range, heal on 4+ pull, faster needle, dash resets on pull, extra heart, slower time on low hp,
buttons that pop, stronger glance-proof needle, etc.

## Events `{ type, x, z, ... }`
`throw`, `stitch {uid,count}`, `glance`, `hit {amount}`, `pull {count,anchored}`, `slam {x,z,count,power}`, `snap`
(thread lost), `zip`, `burst {radius}`, `kill {enemy}`, `spawn {enemy}`, `shoot`, `strike {kind}` (hazard lands),
`dash`, `playerHit {amount}`, `wink` (lost a life), `pickup {kind}`, `arenaStart {arena}`, `arenaClear`,
`bridge`, `charmOffer`, `charm {id}`, `routeOffer`, `route {id}`, `chapter {index,id,name,line}`, `rule {id}` (activation), `bossSpawn {enemy,name}`,
`bossPhase {phase}`, `stagger`, `bossKill {enemy}`, `win`, `lose`.

## Pacing
Chapter ~3 min: fights 25-40 s, guardians 45-80 s, final guardian 80-130 s, walking a few seconds each.
Total play about 13-14 min plus charm choices, ~15 min real time for a finished run.
First arena teaches: a few `button`s in a cluster and one brass button. New enemy types appear one at a time.

## Renderer API (`src/render/index.js`)
`createRenderer(canvas) -> { reset(state), update(state, events, dt, alpha), resize(), setQuality('low'|'high'),
setShake(bool), setMenu(bool) /*slow cinematic camera*/, aimFromScreen(px, py, state) -> {x,z} direction from the doll
to the ground point under those client pixels, dispose() }`. `update` draws and also runs while paused/menu.

## UI API (`src/ui/index.js`, `src/ui/style.css`, `src/ui/audio.js`)
`createUI(root, handlers) -> { showMenu(best), showGame(), update(state, events, dt), showPause(bool), showEnd(state, best) }`
handlers: `{ onStart(difficulty), onChoose(i), onReroll(), onRoute(i), onResume(), onRestart(), onQuit(), onSetting(key, value) }`
settings: `volume` 0..1, `music` 0..1, `quality` 'low'|'high', `shake` boolean (UI persists them itself and calls
onSetting for each once at creation, deferred to a microtask). `best = {chapter, time /*best winning time or null*/, wins, bestPull} | null`.
Charm and route overlays appear/disappear by themselves from state.phase in update().
`createAudio() -> { unlock(), update(state|null, events, dt), setVolume(v), setMusic(v), setPaused(bool) }`

# ROGUELITE LAYER (added later; overrides anything above that conflicts)

## Lives
One life. `player.winks` starts at 1 and counts lives left including the current one; max 3. Extra winks are earned:
shops, some encounters, danger doors, a rare charm. A route should normally give a fair chance at one by the end of
chapter 1. At 0 hp: winks -= 1; if any remain, `wink` event and restart the current arena at full hp; else 'lost'.

## Difficulty
`'gentle' | 'normal'` only ('restless' is gone). Normal also has `knots` 0..8, each adding one lasting twist on top of
the previous (new behaviour or scarcity, not just more health). Winning normal at knot n unlocks n+1.

## Charms: families, fusions, bargains
- Every charm has `family`: 'felt' (body, healing, softness), 'paper' (needle, speed, range), 'wood' (slam, impact),
  'brass' (thread, anchors, pins). ~28 charms, ~8 locked at first.
- Set bonuses at 2 and 4 charms of one family: `SETS[family] = { id, name, two, four /*short texts*/ }`.
- `FUSIONS` id-keyed `{ id, name, desc, icon, family, from:[a,b] }`, ~8. Owning both parts makes the fusion eligible and
  guaranteed in the next offer; taking it replaces both and counts as 2 of its family.
- Bargains: ~6 charms with a real downside in `cost` (short text, else null).
- `rare` boolean. Choice objects gain: `family, cost, rare, fusion /*bool*/, from, fusesWith /*[ids owned it could fuse with]*/`.
- `state.sets = { felt, paper, wood, brass }` counts.

## Route
Doors (`routeChoices`) gain `danger /*bool*/, reward /*short text or null*/, stop /*'shop'|'encounter'*/`. Usually one of the
two doors is dangerous: tougher groups in that chapter and a guaranteed rare charm (or a wink) at its guardian. The stop
happens right after choosing, before the chapter loads. Each run should show at least one shop and one encounter.
- Currency: beads. `state.beads`; pickup kind `bead` (drawn to the doll when near).
- Phase 'shop': `state.shop = { items: [{ kind:'charm'|'heal'|'wink'|'reroll', id, name, desc, icon, family, cost, rare,
  price, sold }] }`. `buyItem(state, i)` returns boolean; `leaveStop(state)` continues.
- Phase 'encounter': `state.encounter = { id, title, text, options: [{ label, hint, enabled }], result /*null or text after choosing*/ }`.
  `chooseEncounter(state, i)` then `leaveStop(state)`. ~8 encounters: quiet, sad little scenes (2-3 sentences), real choices, some chance.
- Elite side arena: chapters 0-3 have one optional arena, `layout.arenas[4]` with `side:true`, reached by a bridge
  (`side:true`) from arena 1 or 2 which opens once that arena is clear. `state.arena` is 4 while in it. A tougher elite
  fight; reward: beads plus a charm choice that includes a rare. Entering it is the commitment; ignoring it is fine.
  Its arena must not overlap the main path or decor.
New phases: 'shop', 'encounter'. New events: `bead`, `shopOffer`, `buy {id}`, `encounter {id}`, `encounterChosen`,
`fusion {id}`, `setBonus {family, tier}`, `eliteStart`, `eliteClear`.

## Between runs (sim owns the rules, main stores the JSON)
- `newMeta() -> meta` (plain JSON, versioned: `{ v:1, runs, wins, knots /*highest unlocked*/, unlocked:[ids], seen:[dream ids],
  bestPull, times, farthest }`), `normaliseMeta(any) -> meta` tolerates junk and null.
- `applyRun(meta, state) -> { meta /*new object*/, unlocked: [{ kind:'charm'|'needle'|'knot', id, name, desc, icon }] }`; pure.
- `UNLOCKS`: ordered `[{ kind, id, name, hint /*how to earn it*/, icon }]`. Unlocks add variety, never raw power. The first runs,
  even lost ones, should usually unlock something.
- `NEEDLES` id-keyed `{ id, name, desc, icon }`, ~4 starting needles that play differently (e.g. default `darner`, a slow heavy one
  that stitches wide, a bent one that curves back, a short twin). `KNOTS` = array `[{ level, name, desc }]` for 1..8.
- `createGame({ seed, difficulty, meta, needle='darner', knots=0 })`; state gains `needleId, knots`.

## Pacing (replaces the earlier target)
Finished runs ~14.5-16.5 min of play (plus 1.5-2.5 min of choices). Average-skill runs, wins and losses together, should average
about 15 minutes of real time (play + ~5 s per charm/route choice, ~12 s per stop), so early deaths must be uncommon: under 10% before the chapter
0 guardian falls. Average skill, with a mid-progress meta, finishes ~40-55%.

## UI changes
`onStart({ difficulty, needle, knots })`, `onBuy(i)`, `onLeaveStop()`, `onEncounter(i)`. `showMenu(meta)`, `showEnd(state, { meta, prev, unlocked })`
(prev = meta before this run). Menu has needle and knot pickers plus a small collection view of UNLOCKS (locked ones show hints).
Charm cards show family, set progress, cost and fusion partner. Shop, encounter and doors are overlays; HUD shows beads and sets.

# EXPANSION: DOLLS AND DREAMS (added last; overrides anything above that conflicts)

## Dolls (playable characters)
Six, chosen in the menu. Each must play differently and be balanced: finish rates within about 12 points of the cloth doll.
`DOLLS` exported from the sim, id-keyed `{ id, name, desc /*how it plays, short*/, line /*one wistful sentence*/, icon }`.
`createGame({ ..., doll='cloth' })`; state gains `dollId`. A locked or unknown doll falls back to `cloth`. Needles still combine with every doll.
- `cloth` "The Cloth Doll": as today. Unlocked from the start.
- `soldier` "The Tin Soldier": +2 hearts, walks slower; the dash is a shield shove that knocks back and stuns light enemies.
- `crane` "The Paper Crane": 2 fewer hearts, faster; two dash charges, glides over hazards while dashing.
- `puppet` "The Cut Marionette": every pull also carries it, unhurt, into the middle of the slam, which hits harder; its thread wears out sooner.
- `bear` "The Moth-Eaten Bear": big and slow; acts as an anchor, so with no button or heavy thing stitched a pull drags everything into it for the
  anchor bonus, unhurt. Shorter needle range.
- `lantern` "The Night Light", a small glass jar with a flame inside: whatever is on its thread burns; one stitch fewer; lights the dark in `attic`.
`player` gains `dashCharges, dashChargesMax` (1 for most).

## New middle dreams (locked at first; once unlocked they join the door pool, and a newly unlocked one is offered as a door in the next run)
- `garden` "The Pressed Garden": flowers and insects flattened in an old book. Rule `page`: every ~12 s the shadow of a turning page covers half the
  arena for ~1.8 s (warn), then it lands: everything under it is flattened (enemies stunned and hurt, the doll loses a heart).
  Guardian `mantis` "The Pressed Mantis" (cutting arcs, folds flat and slides along the floor).
- `globe` "The Snow Globe": a glass-domed winter with nobody in it. Rule `ice`: always on; everything slides with momentum, and every ~10 s the globe is
  shaken and all things drift for 1.5 s. Slams send things sliding. Guardian `stag` "The Glass Stag" (long charges that skid, falling icicles).
- `piano` "The Drowned Piano": giant keys under shallow water. Rule `keys`: every ~7 s two or three key lanes glow (warn), then strike upward, launching
  and hurting anything on them, enemies too. Guardian `hands` "The Hands Without A Player" (two gloves on one health bar: chords, slaps, runs of notes).
- `station` "The Last Station": a tin platform where no one gets off. Rule `train`: a track crosses the arena; every ~10 s lamps flash (warn), then a tin
  train runs through and badly hurts everything in its way. Dragging enemies onto the track is the point. Guardian `master` "The Stationmaster"
  (whistle calls, thrown lanterns, signals that send the train down new tracks).
`state.rule` shapes: `page`: `x,z` arena centre, `dx,dz` unit normal pointing into the covered half, `radius` arena radius, active for ~0.4 s as it lands.
`ice`: active always, `dx,dz` drift direction and `warn` around a shake, `shaking` bool. `keys`: `lanes: [{ x, z, x2, z2, width }]`, warn then active.
`train`: `x,z -> x2,z2` track ends, `width`, `u` 0..1 train front along the track while active. The track is always present in that arena (set even when idle).
All four must also work as returning rules in `eyelid`, at every depth, and as arenas 0-3 of their own chapter. DREAMS now has 11 entries.
Hazards from rules harm enemies as well as the doll and always warn for at least 0.8 s.

## Unlocks
Kinds are now 'charm' | 'needle' | 'doll' | 'dream' | 'knot'. Saves stay at `v:1` and old ones must load without loss; meta may gain fields with defaults
(`winsWith: [dollIds]`, `slain: [boss ids]`). New dolls and dreams are the headline rewards: roughly one new doll or dream every run or two for the first
ten runs, earned by playing, not only by winning (`beat a guardian`, `see 4 dreams`, `reach the Eyelid`), with one or two for wins. Hints say exactly how.
Conditions already met by an old save are granted at the end of its next run.

## UI
Menu gets a doll picker (name, desc, line) as the most prominent choice; the menu's 3D doll changes with it. New handler `onPreview({ doll, needle })`, called when the
picker's selection changes; main rebuilds the menu state so the renderer shows it. `onStart` gains `doll`. Collection is grouped: dolls, dreams, needles, charms.
The end screen celebrates a new doll or dream more than a charm. Rule indicators, music scores and lessons cover the new rules, dreams and guardians.

## Renderer
`state.dollId` selects one of six bespoke, charming player models of matching quality, all with the full pose set (run, throw, pull, dash, hurt, zip).
Four new dream looks (palette, floor, trim, 6 decor kinds, motes), four new guardians, and the four rules made visible (falling page and its shadow, ice sheen and
swirling snow, rising keys and splashes, rails, signal lamps and tin train). Unlocked-later content gets the same care as the first dreams.

# NEW OPENING (added last; overrides everything above that conflicts)

The user does not like the Quilt as the first map; it works only as a short, quick tutorial.
## Lesson
- `createGame({ ..., tutorial: true })` gives a lesson: dream `quilt`, `state.tutorial = true`, 60-100 s for a new player. Two small arenas and one bridge:
  arena 0 teaches walk, throw through two things, pull, then the brass button; arena 1 teaches the dash with one slow marked strike, then a very tired
  `hare` (about 15-20 s). `layout.arenas` has just 2 entries, no side arena. No charms, beads, shops, route or winks lost: at 0 hp the doll is simply mended in place.
  Always cloth doll and darner. Ends in phase 'won' with `state.tutorial`; `applyRun` never sees it, and no reward or record comes from it.
- `state.lesson = { step /*'walk'|'throw'|'pull'|'button'|'dash'|'hare'|'done'*/ }`, advanced by the sim from what the player does. UI shows its prompts from this.
- The quilt and hare leave the normal journey, door pool and `eyelid` returns entirely. `DREAMS.quilt` stays, flagged `lesson: true`; counts such as "see all dreams" ignore it.
- meta gains `taught` (bool, default false). Old saves with runs > 0 load as taught.
## New first map: `theatre` "The Paper Theatre"
Chapter 0 of every run. A toy theatre built for a child and still performing to empty seats: it must be the most striking, inviting map in the game, since it is
everyone's first impression. Layered paper scenery in deep perspective (painted waves, clouds and hills on sticks that slide and sway), red cloth curtains, brass footlights
round the rim, floorboards with painted scene marks, a chandelier on thread, rows of empty velvet seats sinking into the dark. Each of its four arenas is
a different scene of the play (a harbour, a wood, a ballroom, then the bare stage), told by props and floor paint. Strong depth, warm light against
dark blue; nothing like a flat patchwork disc.
- Line: "The play goes on every night. Nobody remembers who it was for."
- Rule `spot`: a kind rule for a first map. One pool of limelight glides about the stage; slams that land inside it hit much harder (and shine). Rule text says so
  plainly. `state.rule`: `x, z, radius`, always active while fighting. Event `spotlit {x,z}` on a boosted slam. It may return in `eyelid`.
- Guardian `understudy` "The Understudy": a paper actor on a stick who never got the part, swapping three masks as it weakens, each mask one clear pattern
  (the Wave: sweeping cones; the Wolf: a marked pounce; the Moon: rings falling from above). Fair for a first guardian.
- Chapter 0 keeps its length and early gentleness: new enemy types still appear one at a time. Unlock hints that named the Hare now name the Understudy;
  ids of unlocks already earned stay valid.
## Glue
Main starts a lesson automatically when `!meta.taught`; `onStart({ tutorial: true })` replays it from a small "Lesson" link in the menu. Pause during it has
"Skip the lesson" -> handler `onSkipLesson()`. When it ends, main goes straight into the real run (after an automatic one) or back to the menu (after a replay); no end screen.
The menu scene uses the theatre, not the quilt.

# STORY (added last; overrides everything above that conflicts)

`src/story.js` (owned by the lead; pure data) holds all story text: `STORY`, `MEMORIES`, `DOLL_STORIES`. Do not copy its text elsewhere.
A run is one night in five acts, always in this order; each dream belongs to one act, so maps form a sequence and doors choose between memories of the same act:
| chapter | act | dreams (* = locked at first) |
|---|---|---|
| lesson | Before | quilt |
| 0 | curtain | theatre |
| 1 | house | musicbox, attic, piano* |
| 2 | leaving | papersea, globe, station* |
| 3 | quiet | letter, wardrobe, garden* |
| 4 | tonight | eyelid |
`globe` is therefore open from the start; `piano`, `station`, `garden` are the dream unlocks. Doors offer 2 dreams of the next act (all unlocked ones are eligible).
Dreams now have a fixed depth, so tune each for its own chapter only; the dreams within an act should be about equally hard.
- Sim: `DREAMS[id].act`, derived from MEMORIES; the pool for a chapter is every unlocked dream of `STORY.acts[chapter]`. Meta gains `memories: [dreamIds]`. When a guardian falls,
  `state.memory = { id, isNew }` until the next chapter loads, and event `memory {id}`. applyRun merges memories found, win or lose. State gains `ending`: 'first'|'later'|'whole'
  on a win ('whole' = every id in MEMORIES found, counting this run).
- UI: title cards show act name and `when` above the dream name. The charm choice after a guardian opens with the memory (title and text; new ones marked), unhurried and skippable.
  Doors name the next act. The menu premise is `STORY.premise`. A "Memories" page is a quilt of squares in story order, act by act: found ones show title and text, others
  are blank; each act also ends with one empty square (`STORY.blank`), the visible promise of more. End screen uses the ending lines ('lost' picks one by seed). Doll picker shows DOLL_STORIES.
- Renderer: the ending can show small differences by `state.ending` if cheap (a stamped letter by the pillow for 'whole').
- Open for more: adding a dream must need only a DREAMS entry with its rule and guardian, a MEMORIES entry with an act, a palette/world look and a score; adding a doll only a DOLLS entry, a DOLL_STORIES
  line and a model. No code may hard-code how many dreams, dolls or squares exist. Acts with 1, 2 or many dreams must all work, as must story ids that lack a look (fallback).
  `tools/bot.js --check` verifies every dream has an act, a memory and a guardian, every doll has a story, and every act has at least one open dream.

# KEEPSAKES AND AN EASIER GAME (added last; overrides everything above that conflicts)

The user finds the game too hard and too dependent on landing the needle. Two changes: sub-weapons that deal damage by themselves, and a gentler Normal.
## Keepsakes
Small belongings that follow the doll and fight on their own: no button, no aiming. Two per run at most, each level 1-5.
`KEEPSAKES` id-keyed `{ id, name, icon, desc /*what it does*/, line /*one wistful sentence*/, levels: [5 short texts: what this level adds, in plain numbers] }`:
- `scissors` "The Little Scissors": circle the doll and snip whatever they touch.
- `bird` "The Tin Bird": flies out and pecks the nearest enemy, then the next.
- `tin` "The Pin Tin": every few seconds lobs a handful of pins that burst on a group.
- `bell` "The Dinner Bell": rings on a steady beat; a wave hurts and pushes back everything close.
- `stub` "The Candle Stub": leaves small flames where the doll walks, which burn enemies that cross them.
- `boats` "The Paper Boats": little boats sail out and home in on enemies further away.
Each suits a different way of playing. Levels must change something you can see (another blade, a second bird, a wider ring), not only numbers.
At level 5 each has a small special touch that links to stitching (e.g. the bird stitches what it pecks; boats always go for stitched things), so the thread stays the heart of the game.
- State: `state.keepsakes: [{ id, level }]` (max 2) and `state.helpers: [{ uid, kind, x, y, z, facing, radius, t /*0..1 attack or life progress*/, state /*short string*/ }]` for everything
  drawn: `scissors`, `bird`, `boat`, `flame`, `pins` (in flight, y is height), cap 60. Bell rings are events. Private timers stay private.
- Events: `keepsake {id, level}` (gained or raised), `ring {x,z,radius}` (bell), `helperHit {kind,x,z}`, `pinBurst {x,z,radius}`.
- Getting them: after the first arena of a run the reward is a choice of 3 keepsakes (not charms). The second is offered the same way after the second arena of chapter 1.
  Raising them: once owned, usually one of the 3 charm choices raises a keepsake (never more than one per offer), and shops always sell one raise. A typical finished run ends with both at level 4-5.
  Choices use the same `choices` array with `keepsake: true`, `id, name, desc /*text of the resulting level*/, icon, level, isNew`; `family: null`. `chooseCharm` handles them. Shop item kind `'keepsake'`.
- Damage: together about 25-35% of a finished run's total damage at average skill, more for poor skill. They must clear stragglers and chip guardians, and never trivialise either.
  `stats.byKeepsake: { [id]: damage }`. They scale with chapter depth like the needle does. No unlocks: all six from the start.
- The lesson has no keepsakes. Dolls and needles combine freely with all of them.
## Easier Normal
Targets on Normal with no knots, bot estimates: average skill, mid unlocks finishes 72-82%; fresh save 68-80%; poor skill 25-45%; good 95%+. Fewer deaths in chapters 2-3 above all; the garden and globe come down
to their acts' level. Prefer fewer two-heart hits, clearer pauses and more hearts over weaker-feeling enemies. Gentle becomes a story mode: poor skill 90%+.
Mean real time over average runs may be 15-17 min; keep finished runs under about 18 min real. Knots must each be noticeably harder than the last, since they now carry the challenge: knot 1 clearly above none, knot 4 near the old Normal.
## Looks and UI
Renderer: a lovely small model for each helper kind, visible growth by level, effects for the events; flames and rings must be clearly friendly (warm gold, never the reserved warning red).
UI: choice screen titled for keepsakes the first two times, a clear card style of their own, two keepsake slots with level pips in the HUD, both shown in pause and on the end screen with damage dealt,
shop raise item, soft sounds for each. One plain tip the first time: they fight by themselves.

# AIM, SHOOTING FEEL AND SETTINGS (added last; overrides everything above that conflicts)
## Lead owns
`src/cursor.js` (themed mouse cursor, drawn by the system so it never lags), `src/display.js` (window and full screen, Mac app, Windows app and browser), key bindings in `src/input.js`, hit-stop in `src/main.js`
(a few frozen frames on slams and first stitches; the renderer still gets update calls with `dt` 0 during it, so shake and flashes must not depend on dt being above 0).
## Sim: a throw that feels good
- Throws and pulls pressed up to 0.15 s early are remembered. Holding throw never drops a throw. The needle leaves on the same step as the press.
- `state.assist` (0..1, from `createGame({ assist = 1 })` and changeable live): a throw within about 7 degrees of something stitchable bends gently toward it, preferring lines through two things. Never fights a clear aim. 0 is off.
- Needle hits push light enemies back a little and interrupt nothing important. Less walking slowdown while throwing. Event `stitch` gains `first` (bool) and `full` (bool, thread now full); `hit` gains `needle` (bool).
## Renderer: weight
Throw: a quick wind-and-snap of the arm and body, small recoil, a bright streak with a thread ripple behind the needle, a tiny camera kick along the aim. Stitch: a crisp cross-stitch pop, squash on the target, a tug
along the whole thread. Pull: the doll braces, the thread snaps taut and hums, then the slam with a punch in proportion to the count. The needle returning is caught with a small flick. The aim guide lights up where a throw would stitch and fades while the needle is out.
`setShake(level)` now takes 0, 0.5 or 1 (true/false still work). `setSharpness('auto'|0.75|1)` sets the resolution scale; 'auto' is today's behaviour.
## UI: settings
One settings panel for menu and pause, in short groups; every change applies at once and is saved in `selvage.settings`. `onSetting(key, value)` keys and defaults:
- Screen: `screen` 'window'|'full' ('window'); `size` '1280x800'|'1440x900'|'1600x1000'|'1920x1200' (only when `display.native`, only sizes in `display.sizes()`, hidden in full screen); `quality` 'low'|'high'; `sharpness` 'auto'|0.75|1; `fps` bool (small counter, off; UI draws it).
- Sound: `volume`, `music`, `effects` 0..1 (createAudio gains `setEffects(v)`); `mute` when the window is not in front, bool (on).
- Play: `assist` 'off'|'on' ('on'); `shake` 0|0.5|1 (1); `cursor` 'small'|'medium'|'large' ('medium'); `autopause` bool, pause when the window loses focus (on).
- Keys: `keys` object `{ up, down, left, right, throw, pull, dash, pause }` of `KeyboardEvent.code`; click a row then press a key; duplicates swap; "Reset keys". Mouse buttons and arrow keys always work too. Defaults: KeyW, KeyS, KeyA, KeyD, KeyF, KeyE, Space, KeyP
  (Escape always pauses and cancels a capture). Prompts and the menu's controls line show the player's own keys.
`createUI(root, handlers, { display })`: `display = { native, sizes(), isFull(), onChange(fn) }`. When full screen changes from outside (menu bar, green button), `onChange` fires and the panel follows; it must not call onSetting back.
While capturing a key, UI sets `document.body.dataset.capture = '1'` so the lead's input ignores it. Sounds for throw, stitch, catch and slam get snappier, with a little random pitch, still soft over 15 minutes.

# AFTER THE USER'S FIRST REAL RUNS (25 December; overrides everything above that conflicts)
- Real evidence: 4 runs on Normal, none finished, at best the fourth dream. Bot skill `clumsy` stands in for that player (2% on that build). Balance Normal for `clumsy`, never for `average`.
  Now: clumsy finishes 95%+ in about 16 min; average with knots 0/4/6/8 about 100/98/68/26%. Each knot moves enemies an eighth of the way to `HARSH`.
- Keepsakes: the first is chosen before the first fight, the second right after it. They do about 60% of a clumsy player's damage. Hits must read at a glance.
- Cursor (`src/cursor.js`): black band, white stitches, cold cyan, drawn by the page. It must stand out on every dream; never pale or gold.

# HERO KITS (26 December; overrides everything above that conflicts)
Not every doll sews. `DOLLS[id].kit` is `sew | fold | shadow | march | ink`. Cloth, puppet and bear sew; crane folds, lantern cuts shadows, soldier marches, the new `inkling` draws.
Every doll has its own 5 sub-weapons (`DOLLS[id].subs`, keepsake ids) and 15 perks (`DOLLS[id].perks`, charm ids); nothing else is ever offered to it. Charms are no longer unlocked: all 15 are open.
`NEEDLES` now holds every kit's tools (`.kit`, 3 or 4 each); `KITS[kit]` has the words for buttons, props and records; `setsFor(kit)` the set texts. All exported from `src/sim/index.js`.
Brass buttons and pincushions exist only for sewing dolls. Other kits get their own props in the same places.
## Controls (same two buttons for everyone)
Left hold = `input.throw`, right or E = `input.pull`, Space = dash. New `input.ad`: distance from the doll to the cursor on the floor, 0 when unknown (touch, pad, keyboard).
- fold: hold left to widen a crease at the cursor, release (or fill it) and the far half folds over toward you. Right folds the near half away from you, and flings you across if you stand on it.
- shadow: hold left to cut, right sends the lamp to the cursor. Enemies throw shadows away from the lamp; the cut hurts whoever's shadow it touches.
- march: hold left to stab, right winds the key: your next seconds are recorded, then a copy repeats them until it winds down. Right again ends the recording early.
- ink: hold left to draw at the cursor (the rest of the world runs at 35%). A line that crosses itself is a loop and cuts at once; an open line becomes a wall on release. Right bursts every wall.
## State (`state.kit`, null for sewing dolls). `state.kitId` always holds the kit's name
- fold `{ charge 0..1, charging, cd, page /*s the page boost lasts*/, glide /*s*/, plan: Fold|null, folds: Fold[] }`. `Fold = { uid, x, z, nx, nz, w, d, dir, t 0..1, again }`: the crease passes through x,z, `n` points away from the doll,
  `w` is the crease's full length, `d` the depth of each half. `dir` 1: the half on the +n side lifts and lands on the -n side; -1: the other way round. The leaf's angle is `t*PI`. `plan` is what a release would do now (always shown while a fold is possible). Enemies and props on the
  lifted half ride it: the sim moves their x, z and y along the arc. After landing `t` stays 1 for 0.25 s, then the entry goes.
- shadow `{ lamp: { x, z, y, state 'fly'|'set', tx, tz, burn /*radius that hurts, 0 without the charm*/ }, old: { x, z, left }|null, lit /*doll in the light*/, light /*radius*/, cd, shadows: [{ uid, x, z, x2, z2, w /*half width at the far end*/, from /*'lamp'|'old'*/ }] }`. Props of kind `screen` have `caught` (count, 0..6).
- march `{ rec: 0..1|null, winding /*bool*/, copies: [{ uid, x, z, y, facing, left 0..1, dashing, stab /*s since its last stab, large when none*/, vx, vz }], max, cd }`. Props of kind `drum` have `beat` (1 when struck, falls to 0).
- ink `{ ink, max, drawing, pen: { x, z }, stroke: [{x,z}], width, walls: [{ uid, pts: [{x,z}], t 0..1, width }], holes: [{ uid, pts: [{x,z}], t 0..1 }] }`.
- Props: `{ uid, kind: 'weight'|'screen'|'drum'|'well', x, y, z, radius, _arena, ... }`. A used `well` has `empty` seconds left (0 = full).
## Events
All kits still emit `slam { x, z, count, power, anchored, soft }` for a blow on 2 or more things; `soft` ones come often (cuts, volleys, loops) and must stay small on screen: no star, little shake, no hit-stop.
fold: `fold { x, z, nx, nz, w, d, dir }` (lift), `land { same, count }`, `flung { x, z }`, `weight { x, z, radius }`, `flat { x, z }` (the doll caught under its own fold).
shadow: `cut { x, z, dx, dz, range, arc?, width?, count, dark }`, `lamp { x, z, tx, tz }` (sent), `lampSet { x, z, radius }`, `screen { x, z, count }`.
march: `stab { x, z, dx, dz, range, arc?, width?, copy /*uid or 0*/, hit /*bool*/ }`, `wind { x, z }` (recording starts), `march { x, z, uid }` (a copy starts), `copyEnd { x, z }`, `volley { x, z, count }`, `drum { x, z, radius }`, `stamp { x, z, radius }`.
ink: `loop { x, z, count, radius }`, `wall { x, z, length }`, `inkBurst { x, z, radius }`, `well { x, z }`, `dry { x, z }` (out of ink).
Map reactions: `reaction { id: 'page'|'dark'|'ink'|'beat' }` the first time in a dream that it helps the hero (crane in the garden: the next fold after a page lands is huge and doubled; lantern in the dark: shadows reach 80% further; inkling in ink: refills; soldier when the tune
catches: copies march at double time).
## New keepsake helpers (`state.helpers`, same shape as before)
`spool` (rolls, `facing` is its heading, radius), `pinwheel` (planted, `t` life, radius is its pull, state 'spin'), `web` (flat, t, radius), `honey` (flat puddle, t, radius), `mouse` (runs), `dart` (flies), `star` (falls: y goes to 0, t 0..1, radius is the splash), `moth` (circles),
`wax` (falls then sets: state 'fall'|'set', t, radius), `cannon` (companion, t 1 just after firing), `ball` (flies), `stamp` (y falls to 0, t 0..1, radius), `fish` (y below 0 while under the floor, facing, t 1 after a bite). Enemies marked by the stamp have `marked` seconds. `helperHit.kind` is the helper's kind.
`pinBurst { x, z, radius }` is reused for bangs and splashes.
## Lesson
`createGame({ tutorial: true, doll })` teaches the doll's own kit (a locked doll falls back to cloth). `lesson.step`: `walk`, then for sewing `throw`, `pull`, `button`; for the other kits `one`, `two`, `prop`; then `dash`, `hare`, `done`. `meta.learned: kit ids`; the lead plays a kit's lesson once, before the first run with it.
fold: one = fold two things together, two = fold away while standing on it, prop = fold a paperweight. shadow: one = set the lamp behind them, two = cut two shadows at once, prop = cut a paper screen that has caught a shadow. march: one = stab, two = wind the key and let a copy march, prop = strike a drum.
ink: one = draw a loop round something, two = leave a wall and burst it, prop = draw through an inkwell.
## Unlocks
Crane open from the start; soldier: beat the Understudy; lantern: reach the third dream; inkling: find 4 memories; bear and puppet as before. A kit's 2nd tool: finish a run with its doll; 3rd: 3 runs with it. Saves that already meet a doll's condition get it at once.

### Only the Cloth Doll sews (same day, from the user; overrides the lines above that say otherwise)
`puppet` and `bear` have kits of their own: `swing` and `roll`. Sewing perks no doll has any more are gone. All seven should be easy to pick up.
- swing: hold left to hook the thing nearest the cursor (a small enemy or a sandbag; with nothing near, her wooden control bar) and whirl it round her; the cursor's distance sets how wide. Release to let it fly at the cursor and crash. Right takes over an enemy: it fights for her for a while, then drops.
  State `{ held: { kind 'bar'|'foe'|'bag', uid, x, z, y, r, a }|null, fly: { kind, uid, x, z, y, vx, vz, facing }|null, puppets: [{ uid, left 0..1 }], max, cd /*of taking over, s*/, cdMax, hook 0..1 /*just caught*/ }`. A held or thrown foe is still in `state.enemies` and moved by the sim; it has `held: true`; a puppet has `puppet` seconds left (>0).
  Events `hook { x, z, kind, uid }`, `whip { x, z, count, soft-like }` (a hit while whirling), `letgo { x, z, dx, dz, kind }`, `crash { x, z, radius, kind, count }`, `takeover { x, z, uid }`, `bow { x, z, uid }` (a puppet is done). Prop `bag`, radius .75; picked-up bags leave `props` and new ones arrive.
- roll: hold left to curl up and roll toward the cursor; small things rolled over stick; release, or run out of breath, and he belly-flops on them. Right is a hug that crushes everything close. A thing stuck to him takes a hit for him.
  State `{ rolling, breath 0..1, size /*ball radius*/, spin /*radians rolled*/, stuck: [uids], blocks /*carried*/, hold /*most that can stick*/, vx, vz, cd, hug 0..1|null /*progress*/, hugR }`. Stuck foes stay in `state.enemies` with `stuck: true`, moved round the ball by the sim.
  Events `curl { x, z }`, `stick { x, z, uid, count }`, `bump { x, z }` (off the edge or something heavy), `flop { x, z, radius, count }`, `hugStart { x, z, radius }`, `hug { x, z, radius, count }`, `shed { x, z, uid }` (a stuck thing took a hit), `blocks { x, z, burst /*bool*/, radius }`. Prop `blocks`, radius .85; after use it has `empty` seconds left and builds itself again.
- Lesson steps one/two/prop. swing: whirl something into another thing; take one over; crash a sandbag. roll: roll over two and flop; hug; roll through a tower of blocks.
- Unlocks: crane open; soldier beat the Understudy; lantern reach the third dream; puppet finish 2 runs; bear finish 3 runs; inkling find 4 memories.

### As built (sim)
- `src/sim/kits/`: `common.js` (`blow()` is every hit of every kit; `ALONE` = how well a kit does against guardians), one file per kit, `index.js` (`PROP`, `createKit`, `resetKit`, `updateKit`, `hostileTime`, `absorbed`). Sewing stays in `doll.js`.
- To add a hero: a DOLLS entry with `kit`, `subs` (5), `perks` (15); if the kit is new also KITS, 3 NEEDLES, a kit file, PROP + RADIUS, lesson steps in `lesson.js`, `fightKit` in the bot, `render/kits.js`, `ui/kits.js`.
- `input.ad` = distance from doll to cursor; 0 = no cursor (touch), kits then aim by themselves.
- Something held by a kit has `e._pull` set, so its own mind is off; the kit must always clear it.
- Save: `learned` (kit ids whose lesson is done), `with` (runs per kit), `bests` (best blow per kit).
- `node tools/bot.js --check still|lesson|main|events|keeps [--of 0/3]`: parts can run side by side.

### Icons and auto attack (26 December)
- No emoji anywhere (from the user). `icon` in the sim is a glyph name; `src/ui/glyphs.js` draws it. A new thing needs a glyph of its own; an unknown name shows a plain button.
- Auto attack (Settings, Play; off at first): `sim/auto.js` changes the input before `step`. Walking, dashing and the second button stay with the player; holding the main button takes over; lessons ignore it. Bot: `--auto`.
- Difficulty (from the user: small targets and shooters are what made it hard): small enemies are about a third bigger than first drawn (their lunges reach as before), only one Paper Lantern winds up at a time, it shows a harmless line (`hazard._show`) where its slow shot will go, and guardians' shots are fewer and slower.

## Guardians have a trick each (overrides every earlier note on staggering guardians)
- `src/sim/tricks.js`: each guardian has one weakness that depends on where the doll stands, when she dashes or how hard she hits, never on one hero's weapon. `s.boss.trick = { hint, k, marks, line, count }`; the hint is on the boss bar, `src/render/tricks.js` draws marks and lines in gold.
- Setting it off takes 17% of its health and leaves it open for 4 s (hits count 2.2 times; 0.7 otherwise). The Wooden Wedge makes that longer. Only the Hare in the lesson can still be staggered by blows.
- Understudy: lure into the limelight. Heron: stay close, sidestep the last jab. Dancer: run rings round her. Moon: light three night-lights. Candle: hit it while the flame swells. Quill: reach the inkwell first. Mantis: dash through the slide. Stag: let it charge into the glass. Hands: step on notes 1, 2, 3. Stationmaster: stand so that his train runs through him. Unpicker: catch its loose thread and run.
- Goal: 15 to 35 s a guardian. Measure with `tools/bot.js --dreams`; `--notricks` plays without trying the tricks. A new guardian needs a new trick.

# EVERY SUB-WEAPON BELONGS TO ONE HERO, AND HOLDING BACK PAYS (added last; overrides everything above that conflicts)

- 35 sub-weapons, 5 for each doll, none shared (`DOLLS[id].subs`). The 17 newer ones live in `src/sim/belongings.js` (rules) and `src/render/belongings.js` (models, `place`).
- `MIGHT` in keepsakes.js is 1.15: helpers do about 40% of a clumsy player's damage. The hero's own weapon decides fights.
- Playing a weapon well must beat pressing it as fast as possible, by 20% or more in damage. `tools/bot.js --spam 1` plays the fast way.
  - Fold: damage, stun and weights grow with the charge, and there is a real rest between folds (`cdMax`).
  - Ink: loops and lines soak (`e.soaked` 0..3); the right button bursts all ink at once, far harder the more soaked they are.
  - Swing: `h.power` fills in 1.1 s; the crash grows with its square. The strings slip after 4 s. What her puppet hits takes 50% more damage.
  - Roll: breath is not refilled by starting again, needs 0.35 to start and comes back slowly.


## THE SOLDIER STANDS GUARD, THE NIGHT LIGHT BURNS (replaces the kits `march` and `shadow` everywhere above)

Neither needs anything on the map; both attack directly, and both pay for patience.

- `guard` (src/sim/kits/guard.js): hold = shield up. Blows, shots and strikes from the front (`FRONT`, half angle) are blocked and
  charge the thrust; it also fills to about half by itself. Let go = thrust, damage and reach grow with the charge. A block in the
  first quarter second is perfect: bigger charge, everyone close is dazed. His arms tire after `HOLD` seconds and he thrusts anyway.
  Second button = dare: everything near attacks at once and takes more damage. Drums are optional.
  State: `{ up, charge, left, blocks, front, cd, rest, restMax, dared, slow, reach, wide, arc, round }`.
  Events: `guard`, `block { perfect, charge }`, `thrust { dx, dz, range, arc?, width?, charge, count, blocks }`, `dare { radius }`, `drum`.
- `beam` (src/sim/kits/beam.js): hold = a piercing beam. `enemy.heat` 0..1 rises while it is lit and multiplies the damage; at 1 it
  catches light (`scorch`) and burns its neighbours. Oil runs out; without it the beam is dim and heats nothing. Second button held
  (`input.hold`) = lamp shut: oil runs back, small enemies crawl; let go = `flash`, bigger the longer it was shut. Prisms are optional.
  State: `{ on, oil, dim, shut 0..1|null, flashR, rays: [{ x, z, x2, z2, w, w2, share }], hot, free, cd, slow }`.
  Events: `beam`, `scorch { radius, uid }`, `shut`, `flash { radius, charge, count }`, `prism`, `dry`.
- `absorbed(s, x, z)` gets the place a blow came from. `K.slow` is a kit's own walking factor.
- Old saves: `meta.js` renames march/shadow/snuffer/razor to guard/beam/storm/lighthouse.

## WALKING

Outside fights everyone walks 60% faster (`s._stride`), reached within half a second and gone the moment a fight starts.

## THE BAND

`TRACKS['<dream>.walk' | '.fight' | '.boss']` and `TRACKS.shop` in src/ui/scores.js: tempo, swing, scale, chords, a drum pattern, a bass
line, a comping pattern, two instruments and a two-bar hook; `playBand` in audio.js plays them in sixteenths over a 16-bar form (hook,
answer, breakdown or solo, hook with company). Walking hooks are the lullaby. The side arena and a guardian under half health are
played harder (`hard`). `SCORES` are only the quiet rooms: menu, encounters, the end.

## Casts and closings (overrides earlier enemy lists and the ending)

- Every dream has its own enemies: `DREAMS[id].foes`. No kind appears in two dreams. A guardian calls helpers from `adds`.
- An enemy is a look (`src/render/foes.js` or `models.js`, by `type`) on a behaviour (`src/sim/foes.js`, by `_as`). Rules must ask for `_as`, never `type`.
- Behaviours: the older ones (button, moth, thimble, snipper, lamp, nester, bolster) plus `charge` (marked lane, then a dash), `hop` (marked landing), `burst` (ring around itself), `sweep` (cone in front) and `spin` (chases, then is dizzy). Only the attic has a shooter.
- Kinds arrive one at a time during a dream. The Eyelid brings back the casts of the dreams crossed tonight, next to its own.
- A new dream needs 3 or 4 `foes` and a model for each.
- The great eye is closed in the doll's own way: `src/render/closings.js`, by kit. Only `sew` uses stitches (in `world.js`). `STORY.closings[kit]` is the first line of the end page.

## From launch to the first dream (overrides every earlier note on the main menu)
The menu is a place: the shelf under the window in the old house. `src/render/room.js` is its own scene, lights and camera; the renderer draws it instead of the dream while `setMenu(true)`, and keeps preparing the first dream behind it.
- **Title**: the room by moonlight, everyone asleep. Any key or a click lights the lamp.
- **Menu**: the toys sit together, the last one played stands in front. Play, Memories, Toy box, Settings, and Quit in the Mac and Windows apps. Pointing at a toy names it; clicking it goes to the shelf with it.
- **Shelf (`pick`)**: the camera walks along the row, the chosen toy steps into the light and shows how it fights every few seconds (`perform`). Left and right change the toy, up and down its tool, a digit jumps, Enter begins, Escape goes back. Toys not earned yet are dark shapes that can be looked at, with what wakes them.
- **Leave**: the toy jumps off the shelf, the lamp goes out, and the dream begins. Every other change of place goes through `through()` in `main.js`, behind the dark cloth (`ui.veil`).
- The quilt runner on the shelf dyes one square for each memory found, and a night train passes outside now and then.
- `renderer.setRoom({ screen, doll, needle, open, memories, total })`, `renderer.toyAt(x, y)`, `ui.showMenu(meta, 'title' | 'menu' | 'pick')`, `audio.menu(name)`. A new doll needs nothing here: the row is made from `DOLLS`. A new kit needs a line in `LENGTH` and `perform`.
- `src/backdrop.jpg` is a picture of the title without words. Take it again when the room changes.

## The Snow Globe, the anonymous story, the menu's demos (2026-12-26; overrides the lines above that say otherwise)
The Inkling, its kit `ink`, its tools and its sub-weapons are gone. (The dream rule `ink` in `letter` and the Quill's inkwell stay.) Old saves: inkling -> snowglobe, ink -> tilt, brush -> shovel, quillpen -> tray.
- `snowglobe`, kit `tilt` (`src/sim/kits/tilt.js`). Left held: the floor tips toward the cursor; enemies and a growing snowball slide and crash (`tumble`, kinds pair / edge / ball). After a crash, swinging straight back adds to `kit.swing` (up to 1.5); holding on too long or waving about loses it. Right: turn over (`overturn`, then `landing`); everything floats, then drops with all the swing built up. Prop: `drift`.
- Tools `level`, `shovel`, `tray`. Sub-weapons `icicles`, `skates`, `sled`, `mittens`, `frost`. The dream `globe` is now "The Town Under Glass", the fusion `boulder` "Glass Mountain".
- `kits/beam.js` exports `split(s, ray)`: the Night Light and the Hand Mirror both use it, so both split in prisms (`helper.splits`).
- STORY IS ABOUT ANYBODY: no person's name, age, year or family tie in any game text. "Somebody", "one of them", "it was".
- Menu demos: `DEMO` and `REST` in `render/dolls.js`, one whole pose track per kit, driven by `state.demo.k` seconds from `room.js`; nothing there leans on a fight. `state.room` holds the tool arm out so that no tool cuts through a body.

# THE SECOND STORY: THE LONG WAY HOME (2026-12-26; overrides everything above that conflicts)
A pet finds its way home. `STORIES` in `src/story.js` holds both stories; `state.story`, `DREAMS[id].story` and `DOLLS[id].story` say what belongs where. Words that differ between stories live in `words`; never write "doll", "quilt" or "sleeper" in shared UI.
- FLOW: painted title, menu, story picker, character picker, game. The painted art is drawn in `src/ui/art.js`.
- PROGRESS is shared: a run in one story can unlock something in the other, and the end card then says which story it is in.
- PETS (`src/sim/kits/pets.js` and one file per kit; looks in `render/pets.js`, effects in `render/petkits.js`):
  - Dog `fetch`: the ball bounces between enemies; each catch in a row makes the next throw bigger. Right: bark.
  - Cat `hunt`: hold to crouch and mark, let go to pounce through all, each hit harder than the last. Right: bat. An enemy counts under the cursor over its whole height, not only at its feet.
  - Rabbit `burrow`: hold to dig, safe, and burst out. Right: collapse the tunnels.
  - Parrot `squawk`: louder on the beat. Right: say back the last enemy attack.
  - Iguana `tail`: the tip hits hardest. Right: drop the tail.
- Sub-weapons: rules `sim/petthings.js`, models `render/petbelongings.js`. Props that go off: `HOME` in `render/things.js`.
- STAGES: lesson `yard`; `layby` cars, `corn` whirl, `storm` bolt, `river` flow, `snowwood` deep, `market` feet, `roofs` toll, `street` (the places passed come back). Rules `sim/rules.js`, looks `render/home*.js`.
- GUARDIANS: hoover (lesson), lorry, scarecrow, weathercock, toad, boar, dragon, toller, frontdoor. The toller opens after ONE dash (or dive) through its sound; the front door when you stand still on its step while it listens.
- ENDING: `render/doorstep.js`. The lawn rises level with the stage; the light goes on, the door opens, and the pet goes in. (There was a creature here once; the user wanted the door.)

# THE THIRD STORY: THE WAY IN (2026-12-26; overrides everything above that conflicts)

- A bad trip that ends in light. Somebody drinks from a cup by a fire and goes down into their own mind: kind at first, then not, then through. No substance, people or faith is ever named; the Warrior's patterns are invented.
- Story id `inward` (`INWARD` in `story.js`), painting `inward` in `ui/art.js`. Purples and greens everywhere. Harm stays red.
- TRAVELLERS and kits: warrior `spear` (throw, then leap to it as a jaguar), monk `palms` (petals that go off when the hands join), modern `phone` (freeze a picture, throw it), sleeper `giant` (fists, the third in time), astronaut `star` (orbit, then collapse). Rules `sim/kits/*`, sub-weapons `sim/mindthings.js`, looks `render/minds.js`, `mindkits.js`, `mindbelongings.js`.
- STAGES: lesson `ember`; `mushroom` caps, `breath` breath, `eyes` gaze, `mirrors` glass, `small` ball, `melt` drip, `stairs` turn, `matrix` (the places passed come back). Looks `render/mindfloors.js`, `minddecor.js`, `mindrules.js`, `mindfoes.js`, `mindguardians.js`. `small` is always laid upright.
- GUARDIANS: fear (lesson), capking, lotus, watcher, facade, underbed, runclock, counter, self. `self` wears the model of whoever is playing (`self_<hero>`) and is only over when it is let in: stand still.
- THE TRIP: `render/trip.js` works out how deep it is, `post.js` bends the picture (lens, colour fringes, melting, echo), `shared.js` `U.uTrip` for materials. Setting `trip`: Calmer or Full. It goes to nothing when the run is won.
- ENDING: `render/daybreak.js`, same interface as `doorstep.js`; `begin(p, arena)`.
- SOUND: tracks in `scores.js`; in `audio.js` the band drifts out of tune and echoes with depth (`wow`, `echo`), and is steady again at the end.

## THE APPS
The game is one HTML file. Each app is a thin window around it, and the page talks to either one through `src/display.js`: `{ quit }`, `{ full }`, `{ width, height }`; the app answers by calling `window.__selvageDisplay({ full })`. Both serve it from `selvage://game/`, so saves persist. Whatever one app learns to do, the other should too.
- **Mac**: `macos/`, Swift and WebKit. `npm run mac` makes `build/mac`.
- **Windows**: `windows/`, Electron, 64-bit Windows 10 and 11, nothing to install. `windows/build.mjs` makes `build/windows/Selvage-Windows.zip`; the GitHub workflow `.github/workflows/windows.yml` runs it on Windows, then `test/shipped.mjs` (the finished zip, used as a player would) and `test/tour.mjs` (every hero, place, guardian and ending, through DirectX). F11 toggles full screen; Escape stays with the game. `windows/icon.sh` redraws `icon.ico` from the Mac icon.
- Shaders must compile in DirectX as well as Metal: the tour fails on any shader error.

## THE TWO SOUNDTRACKS
- `soundtrack: 'new' | 'classic'` (Settings, Sound, and on the Music page). One set of tunes, `scores.js`, and one clock, `updateMusic` in `audio.js`. Classic is the band made of tones in `audio.js` and stays as it was. New is `band.js`: recordings of real instruments.
- Recordings: `public/music/<instrument>.mp3`, one file each, every note in a row. `samples.js` says where each note starts, its true pitch, and how hard it was played. Both are made by `tools/music` (`fetch.mjs`, `prep.mjs`, `pack.mjs`); all sources are CC0. Each file opens with a click at 0.1 s, so that the delay a decoder adds can be measured.
- `PLAYERS` in `band.js`: range, level, place and hall for each player. `LEADS`, `CHORDS` and `CAST` say who takes the part of each made-up instrument, and `SECOND` who joins when the tune comes back. A new track needs nothing here unless it names a new instrument.
- A dream loads its three pieces at once. Until its players have arrived the music waits; if a recording cannot be read, Classic plays.
- The music player (`player.js`, menu page `music`): stories are playlists, places are records with three pieces, `covers.js` draws a sleeve for each in a style of its own. A new place needs a sleeve in `ART`, or it gets the cassette. Through `music` in the handlers it uses `audio.listen(id | null)`, `hold`, `seek`, `track`, `length` and `levels`. A piece in the player lasts whole rounds, about two minutes, then the next one starts. It plays on in the rest of the menu; starting a game ends it.
- The apps serve `music/*.mp3` beside the page. The game opened as a plain file has no recordings, so it plays Classic.


## Staging (after 1.1)
- Every level is a stage: a fence, footlights along the front, land far below (`render/setting.js`). No curtains stand on the stage.
- **The curtain** (`ui/curtain.js`) hangs between two maps only. It closes on the map that is over in that map's own cloth, the next is chosen in front of it, every fold turns over into the next map's cloth, and it opens. `main.js`: `drawCurtain`, `choose`, `onward`. A new map needs an entry in `CLOTH`.
- **What is built into a floor stays put**: `arena.lay = { id, ang, off }` for `train`, `cars`, `flow` and `glass`, laid for all arenas when a map loads and drawn in all of them. Only the Stationmaster moves his: the track is on a turntable and swings round.
- **Mirror floor** (`render/mirror.js`): in `mirrors` the scene is drawn once more from under the floor. High detail only; low falls back to plain shine.

# LONGER STORIES AND TEN MORE MAPS (2026-12-28; overrides everything above that conflicts)
- Runs are 5 maps (The Last Night), 6 (The Long Way Home) and 8 (The Way In). `state._acts` is the length and `state._depth` runs 0 to 4 over it; always read curves with `depth(s, key)`, never by chapter number.
- `LONG` in `defs.js` is how much extra health enemies and guardians have by the last place of a longer story. `might(s)` is the player's own growth and must not follow `LONG`, or the extra cancels itself out.
- New maps: allotment (`spray`), scrapyard (`magnet`), harbour (`ebb`), roots (`sprout`), glowing (`glow`), papersky (`tear`), masks (`masks`), kaleido (`facets`), beyond (`bloom`), statics (`skip`). Rules live in `sim/newrules.js`; looks in `render/newfoes.js`, `newguardians.js`, `newhazards.js`, `newfloors.js`, `newdecor.js`.
- The Breakthrough's floor sends out the event `inbloom`; `bloom` belongs to the monk's flowers.
- The Kaleidoscope's false copies never have a shadow and never turn red.
- Every map has three pieces in `ui/scores.js` that must work in both soundtracks. The drums of The Breakthrough are written bar by bar in `ui/breaks.js`, a small pattern language (sliced breaks, `~rev`, `~stut4`, ratchets); `T.chop` names the form. `band.js` plays them on the recorded kit, `audio.js` on made drums.
- The Breakthrough is space and magic: star charts, moons, planets, rune stones, a guardian with an eclipse for a head. No clowns, no faces watching.

## THE MUSIC, PLAYED AND NOT PROGRAMMED (1.2)
- `ui/scores.js` says what a piece is (tempo, scale, chords, tune, and the names of a groove, a bass and a hand). `ui/played.js` arranges it: `compose(id, T)` writes every bar for every player (`hits, bass, chords, strings, lead, second, run`), always the same for the same name. `ui/band.js` (recorded) and `made()` in `ui/audio.js` (Classic) both perform those pages.
- A piece has a form (`FORMS`): the tune told, told again with ornaments and an answer, taken away over other chords, a rest or a solo, a build, and home. Chords and strings move by the smallest step; the bass leans where the kick is; every note carries its own loudness, length, slur, grace note and place in time.
- Drums: `ui/breaks.js`. `GROOVES` has two breaks of two bars for each groove, cut into slices and put back differently every bar, with turns, fills and pickups. Grooves marked `cut` are choked and dusty like a sampled break; the others ring.
- Walking, fighting and the guardian of one place are one piece of music. `setScore(id, live)` asks for the next one, `bridge()` in `played.js` writes the bar between (a pickup and a climbing bass into a fight, one last blow and slowing down out of it), and the change lands on the beat. A guardian at half health sends the piece to its last section. `entries` keeps a second fight from starting with the same bar. The music player never bridges.
- Speeds: `PACE` in `scores.js` keeps every fight at 118 or more and every guardian at 128 or more.
- `ui/dancers.js`: what bounces in the music player, a set for every place. A new place needs a line in `SETS`.

# THE NIGHT SHIFT (2026-12-30; all ten steps built, not released)
- Fourth story, id `shift`. A city's lights go out street by street; the people who work at night go after them; it ends at sunrise. Ten maps a run from a pool of 18: the first and last are fixed, each of the eight steps between is a pick of two. Always ask `builtOf(story)` for how many steps can be played. Lesson: The Staff Room.
- Maps, with the hazard (`rule.id`) and guardian: Last Bus (`sway`, The Ticket Machine) / Diner (`plates`, The Coffee Urn), Laundrette (`soap`, The Spin Cycle) / Arcade (`tiles`, The High Score), Bowling Alley (`lanes`, The Perfect Strike) / Car Park (`barriers`), Underpass (`paint`) / Tower Block (`outage`), Late Show (`film`) / Hospital Corridor (`beds`: dash onto one to ride it), Sorting Office (`belts`) / Roadworks (`drills`), Canal (`locks`) / Radio Mast (`waves`), Bakery (`ovens`) / Power Station (`coils`: dash into one to use it), Control Room (`halves`: a floor switch turns the danger over) / First Light (its first three arenas play hazards met on the way; its guardian's, `relight`, is slices of dark you light again; The Blackout).
- Hazards stand in fixed places given by `arena.lay`; only which of them acts next changes. Red still marks only what hurts.
- Halfway, at Lights Out, `cityOut` is emitted and the whole skyline goes dark (`cityLit` in `render/world.js`). It stays dark until the ending in `render/skyline.js`: windows come back street by street and the sun is hauled up on two ropes.
- Heroes, one mechanic each: Road Painter `lines` (paint lines and close shapes, which go off), Baker `dough` (sticks, rises, strike it when it is golden), Cleaner `mop` (soap the floor, shock whatever is joined up), Taxi Driver `cab` (scoop, drive, brake), Switchboard Operator `cables` (one hit reaches everybody on the line). A Courier on a bicycle came first and was thrown out: the button moved the hero, so with auto attack on they rode into things by themselves. No main button moves a hero again.
- Code: `sim/{shiftdefs,shiftrules,shiftthings,laterules}.js`, `kits/{lines,dough,mop,cab,cables}.js`; `render/shift*.js` for the first five maps, `render/late{decor,floors,hazards,foes,guardians}.js` for the thirteen after; `ui/shiftglyphs.js`.
- Look: black, amber, electric blue, neon, wet streets. Music: funk and jazz. Grooves of its own: `strut boogaloo tumble electro surf bop garage boom pipes toms monitor parade gogo ska motorik mambo volt afro`.
- Best times are kept per map and per hero: `meta.times = { dream: { doll: seconds } }`. There is no best time for a whole run.

# THE TIDE (2026-12-30; built, not released)
- Fifth story, id `tide`. A sea covers a town; walk down through it and pull the plug; it ends drained, in sunlight. Ten maps a run from a pool of 18, first and last fixed. Lesson: The Beach Hut, with The Deckchair.
- Maps, with the hazard and guardian: High Street (`swell`, postbox), Drowned School (`desks`, register) / Swimming Pool (`laps`, deepend), Kelp Park (`kelp`: hide in it, swanboat) / Pier (`planks`, pennymachine), Ferry (`deckroll`, anchor) / Bandstand (`bubbles`: they lift whatever they catch, tuba), Aquarium (`panes`, bigtank) / Submarine (`bulkheads`: the wheel empties a room, periscope), Coral Station (`coral`, latetrain) / Library (`pageturn`, overdue), Whale (`gulp`, heartbeat) / Bone Reef (`ribs`, oldjaw), Wreck (`cannons`, figurehead) / Lantern Field (`jellies`, anglerlight), Trench (`pressure`, theweight) / Vents (`geysers`, smoker), The Plug (hazards met on the way, then `drain`; The Undertow).
- Halfway, `daylightGone`: no more sun until the ending in `render/ebb.js`, where the plug goes up on its chain and the sea runs out of the town.
- Heroes: Diving Bell `bubble` (blow one bubble, roll it with your breath, it swallows the small ones, pop it), Angler `cast` (hook one, land it on the others), Lifeguard `ring` (rings out, whistle them home), Hermit Crab `shells` (each shell is another weapon and cracks), Bottled Message `streams` (lay currents, surge along them).
- Code: `sim/tide{defs,rules,things}.js`, `kits/{hose,cast,ring,shells,streams}.js`; `render/tide*.js`, `render/deepfoes.js`, `render/ebb.js`; `ui/tideglyphs.js`.
- Music: a ukulele at the top, crews and bands on the way, something very low at the bottom. Grooves of its own: `lapping swim calypso shanty secondline sonar broken whisper undertow bones hornpipe cannons`; basses `swell heave`; hand `lap`. The Plug walks to the Beach Hut's tune.
- Sounds: `blub`, `wash`, `splash`, `creak`, `deepen` in `ui/audio.js`. Places ring their own warnings, so their `WARNINGS` entries are empty.

# MORE PERKS (30 December; overrides everything above that conflicts)
- `src/sim/moreperks.js`: 17 charms everybody shares (`SHARED`), 8 shared fusions, and for each kit 2 more charms and 2 more fusions (`own(kit, …)`). `poolOf(kit, had)` makes `DOLLS[id].perks`: about 35 each, with about 13 fusions possible. Ids must differ from sub-weapon ids: both are told apart by id alone in the choices.
- A kit's own newer charms answer events of that kit (`answersOf[kit]`: `on`, `if`, `every`) with effects from `src/sim/extras.js`: wave, seek, patch, mines, chain, rain, orbit, suck, freeze, mark, haste, shield. State: `state.extras [{ uid, kind: wave|seek|patch|mine|drop|orb|suck, x, y, z, r, t, look, col }]`, at most about 70. Drawn by `src/render/extras.js`. Never red: they are the hero's own. Events: `xWave xHit xZap xPatch xSuck xFreeze xMark xShield lucky dashEnd`.
- Levels: `levelsOf` sets every charm's `max`: damage 5, most 4, counts and waits 3, rare 1 or 2. Nothing is ever offered past its `max` (tools/bot.js checks). A fusion has 3 levels; each one raises both of its parts, up to their own `max`. A part inside one fusion still counts for another.
- `dealCharms` favours what is already owned and the missing half of a fusion.
