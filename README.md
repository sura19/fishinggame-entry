# Dawn Cast — The Quiet Lake

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/sura19/fishinggame-entry/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/sura19/fishinggame-entry/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete fishing game on a wooden dock at dawn. One dock, three spots, six species, and a
day that changes what bites — from the first orange light to dusk.

## How to play

The whole control scheme is hold and release (mouse, touch, or Space):

1. **Cast** — hold to charge the cast power, release to throw. Farther casts reach deeper
   water with bigger, rarer fish.
2. **Read the bite** — nibbles dip the bobber and telegraph the real bite. When the bobber
   dives and a big "!" flashes, press to hook.
3. **Reel by reading, not mashing** — the fish alternates calm and running, in a rhythm set
   by its species, with a shake that telegraphs each run. Hold to reel while it is calm;
   let go while it runs, or the line-tension meter climbs into the red and the line snaps.
   Strong fish leap clear of the water as they fight.

Every catch is counted, weighed, priced and entered in the day's log panel, which always
shows what the day was worth. Coins buy gear in the tackle shop, and gear changes the cast
for real: a longer rod casts farther, stronger line survives a running fish, a faster reel
closes more distance while the fish is calm.

## Depth

- **Three spots** opened by catching fish: Dock Shallows, Lily Bay (koi among the pads), and
  the Deep Middle (catfish, eels — and one golden glint).
- **Time of day matters**: the clock walks from dawn to dusk, the sky and water change with
  it, the golden carp favours dawn, catfish and eels wake at dusk, midday slows down.
- **Three baits**: worm (honest), bread (bluegill and koi cannot resist), and a shiny lure
  bought once in the shop that flashes in deep water.
- **Six species**, each drawn as itself: bluegill, tilapia, whiskered catfish, orange-patched
  koi, a ribbon river eel, and the legendary golden carp. A collection panel tracks them.
- **A day arc**: at dusk the day ends with a summary of fish, weight, coins, species and
  best fish, then a new dawn begins (gear and coins carry over).
- Sound is synthesised with WebAudio — cast whoosh, bobber plop, bite ding, reel clicks,
  catch lift, line snap. `M` mutes. Keys: `1–3` spot, `B` bait, `S` shop.

## Structure

Static files, no build step, no library, no network. Canvas 2D only.

- `game/index.html` — the page and canvas.
- `game/src/main.js` — the day's state machine, hold/release input, line/bobber/leaping-fish drawing.
- `game/src/lake.js` — sky, sun, mountains, water, dock and angler, recoloured dawn to dusk.
- `game/src/fish.js` — the six species, their habits, and how each one is drawn.
- `game/src/cast.js` — cast distance, depth, and what bites where, when, on which bait.
- `game/src/reel.js` — the fight: calm/run rhythm, tension, leaps, snap or land.
- `game/src/shop.js` — spots, baits and gear, and what each upgrade changes.
- `game/src/log.js` — the day's counted catch: fish, weight, coins, collection.
- `game/src/hud.js` — log panel, meters, title, tackle shop, catch card, day summary.
- `game/src/audio.js` — every sound, synthesised.
- `game/src/rng.js` — seeded randomness (`?seed=` replays the same lake).
- `main.ts` — Node 22 program that copies `game/` + `screenshots/` to the output and writes
  `dossier.json` via `vendor/makefun-game.ts` (the kit's library, unchanged).

Serve `game/` with any static server and open `index.html`. `?shot=cover|title|shop|rare`
poses a reachable state for screenshots.
