# Starfall Survey

A complete 2D space exploration game that runs as static files in a desktop browser. Pilot a survey ship across the Ember System, scan all five planets, mind your fuel, dodge the asteroid belt and the star's radiation — then dock at Haven Station to bring the survey home.

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/fulede9394/makefun-space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/fulede9394/makefun-space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Bounty: https://make.fun/bounty/best-space-exploration-game-20261204-1200

## How to play

Serve `game/` with any static HTTP server (for example `python3 -m http.server` inside `game/`) and open `index.html` in a desktop browser. No network requests, no build step.

- **W / ↑** — thrust (burns fuel)
- **A / D or ← / →** — steer
- **S / ↓** — brake
- **E** — scan a nearby planet (hold position in scan range)
- **Click a planet** — autopilot flies you there; click empty space to set a waypoint
- **Click SCAN** — same as E, with the mouse
- **M** — mute / unmute
- **Enter** — launch; **R** — fly again after the mission ends

## The mission

Survey all five planets — Verdant, Cinder, Tidefall, Frostmere and Kestrel — each with its own colour, terrain and ore haul, then dock at Haven Station. Fuel is the route decision: thrusting burns it, and only Haven Station refuels you. The asteroid belt bruises your hull, and the ember star's radiation halo eats it slowly. Lose all fuel or all hull and the mission is over. Your ship's log records every discovery.

## Screenshots

`?scene=title|orbit|planet|victory` puts the game into a deterministic state for screenshots — every shot is a real render of the game's own code.

## Files

- `game/index.html` — the page
- `game/main.js` — game controller, input, mission loop, screenshot scenes
- `game/world.js` — the seeded star system: planets, station, asteroids
- `game/ship.js` — ship physics, fuel, hull, docking
- `game/render.js` — all drawing: starfield, planets, ship, HUD, log
- `game/audio.js` — synthesized WebAudio beeps, no audio files
- `game/rng.js` — seeded random numbers
- `main.ts` — the make.fun hand-in program
