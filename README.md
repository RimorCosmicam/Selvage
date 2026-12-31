<p align="center">
  <img src="docs/header.jpg" alt="Selvage, stitched across a painted night sky over an old house with one window lit">
</p>

<p align="center">
  A 3D roguelite about small things crossing big dreams.<br>
  Five stories, twenty-seven heroes, and a run that takes about a quarter of an hour.
</p>

<p align="center">
  <a href="https://github.com/RimorCosmicam/Selvage/releases/latest"><b>Download for Mac and Windows</b></a>
</p>

---

Selvage is an action roguelite that plays like a piece of theatre. Every place is a little stage hung in the air, with its own scenery, hazards, enemies and music. You fight across it, face the guardian at the end, and the curtain closes. Then you choose where it opens next.

<p align="center">
  <img src="docs/the-last-night.jpg" width="32%" alt="The Cloth Doll sews bees and a ladybird together on the page of a pressed-flower book">
  <img src="docs/the-way-in.jpg" width="32%" alt="The Warrior fights paper-winged flies on a stained-glass floor inside a kaleidoscope">
  <img src="docs/the-tide.jpg" width="32%" alt="The Lifeguard throws a ring at runaway suitcases while coral grows across an underground station">
</p>

No two heroes fight alike. One sews enemies together and pulls. One is a cat that crouches, marks and pounces. One mops the floor with soap, and one rolls a bubble that swallows whatever it meets. Along the way you pick charms, fuse the ones that belong together, and find a second weapon or two, so no two runs are alike either. You have one life, unless you earn a way back.

There are five stories to play, each with its own heroes, places and ending:

- **The Last Night.** Toys walk through the memories of an old house, on its last night.
- **The Long Way Home.** A small animal, a long way from home, finds the way back by itself.
- **The Way In.** Somebody drinks from a cup by a fire, and walks into their own mind.
- **The Night Shift.** The city's lights are going out, and only the people still at work have noticed.
- **The Tide.** The sea came in over a small town and never went out again. Somewhere at the bottom, there is a plug.

The Way In bends, melts and splits the picture on purpose. If that is too much, turn it down in Settings, Play, Trip effects.

## Install

Get the zip for your computer from the [latest release](https://github.com/RimorCosmicam/Selvage/releases/latest) and unpack it. There is nothing else to install, and it plays offline.

| | Needs | Open |
|---|---|---|
| **Mac** | macOS 12 or newer, Apple silicon or Intel | `Selvage.app` |
| **Windows** | Windows 10 or 11, 64-bit | `Selvage.exe`, inside the `Selvage` folder |

The apps are not signed with a paid certificate, so the first time you open one your computer will warn you:

- **Mac:** try to open it once, then go to System Settings, Privacy & Security, and choose Open Anyway.
- **Windows:** choose More info, then Run anyway.

## Controls

| | Keyboard and mouse | Gamepad |
|---|---|---|
| Walk | WASD or arrow keys | Left stick |
| Aim | Mouse | Right stick |
| Main attack | Left button or F | Right trigger |
| Second attack | Right button or E | Left trigger or X |
| Dash | Space or Shift | A or right bumper |
| Pause | Esc or P | Start |

Keys can be changed in Settings, where you will also find auto attack, aim help, window size and full screen. On Windows, F11 toggles full screen.

## Music

There are two soundtracks with the same tunes, and you can switch between them at any time in Settings, Sound. **New** is played live by recordings of real instruments. **Classic** is the original, made entirely by code. The music player in the menu has every piece in the game: each story is a playlist, and each place is a record with its own sleeve.

The recordings are all in the public domain (CC0), from [VCSL](https://github.com/sgossner/VCSL), [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE), [FreePats](https://github.com/freepats) and [the sfzinstruments collections](https://github.com/sfzinstruments). Thank you to everyone who played and recorded them.

## Build it yourself

You need [Node](https://nodejs.org).

```bash
npm install
npm run dev
```

That opens the game in a browser. To make the apps:

- **Mac:** `npm run mac`, on a Mac with Apple's command line tools.
- **Windows:** run the Windows workflow under Actions, which also tests the result, or do it by hand with Node 22.12 or newer: `npm ci`, then `npm ci` inside `windows`, then `node windows/build.mjs`.

Everything you see is made by code: the models, the textures and the paintings. So are the sound effects and the Classic soundtrack. The rules live in `src/sim`, the picture in `src/render`, and the menus and sound in `src/ui`. [DESIGN.md](DESIGN.md) explains how it all fits together.

Made with [three.js](https://threejs.org), [Vite](https://vite.dev) and [Electron](https://www.electronjs.org).
