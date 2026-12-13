# Lantern Lake — Dusk Fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/irawananis3-pixel/mini-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/irawananis3-pixel/mini-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

One evening at a kampung lake. The lanterns are lit, the sun is sinking,
and you have three minutes of dusk, one rod, and eight species between
you and a legendary Golden Arowana. Every catch is weighed, sold, and
written into the catch log — so at nightfall you know exactly what the
day was worth.

## How to play

1. **Aim** with the mouse, **hold Space / mouse** to charge the cast,
   release to throw. Landing in the green power zone casts farthest.
2. **Wait.** The bobber nibbles first — those are lies. Strike only on
   the **big dip** (the red-and-white bobber plunges, STRIKE! flashes).
   Striking early scares the fish; striking fast earns a *perfect*
   bonus of +50% value.
3. **Fight.** Hold to reel, but when the fish **surges** (red ring,
   "IT RUNS — RELEASE!") let go or the tension bar fills and the line
   **snaps**. Too much slack and it shakes the hook free instead.
   Bigger fish pull harder, surge longer, and jump.
4. **Sell and upgrade.** Every fish is sold on landing. Spend coins in
   the Lantern Stall shop (**B**) on rod, reel, line and lantern, and
   on better bait. The day timer pauses while you shop.
5. **Chase rarity.** Three spots (Shallow Reeds, Lantern Buoy, Old
   Bridge), four baits, a brighter lantern and late dusk all bend the
   odds toward Snakehead, River Eel, Lantern Koi — and the Golden
   Arowana that only lives under the bridge.

When the light dies, the day summary grades you (S–D) on what the day
was worth. Coins, gear and your species checklist carry into the next
day, which is richer and darker.

## Controls

- **Mouse** — aim · **Hold/release Space or mouse** — charge, cast,
  strike, reel (one verb for the whole game)
- **1 / 2 / 3** — fishing spot (or click the tabs)
- **Q / E** — change bait (or click the bait chips)
- **B** — shop (keys 1–8 or click a row) · **P** pause · **M** mute ·
  **H** help

Sound is fully synthesised with WebAudio — casts, plops, bite alarms,
reel clicks that rise with tension, splashes and catch jingles. There
are no audio files and the game makes no network requests at all.

## Run it

Static files, no build step. Open `game/index.html` in a desktop
browser, or serve it locally:

```sh
node serve.ts        # http://localhost:8080
```

`node main.ts` is the make.fun hand-in program: it copies `game/` and
`screenshots/` to `MAKEFUN_OUTPUT_DIR` (or `/output`) and writes
`dossier.json` using the vendored `vendor/makefun-game.ts`.

Screenshot mode is built in: `?shot=cover|bite|shop|summary&seed=N`
stages real game states (a koi mid-fight, the strike moment, the shop,
the day summary) so screenshots are honest renders. `?test=1` plays the
whole loop with a scripted angler and reports the result in the DOM.

## Files

- `game/index.html`, `game/style.css` — page shell (one canvas)
- `game/src/config.js` — species, spots, baits, gear, balance tables
- `game/src/rng.js` — seeded RNG and small math helpers
- `game/src/fishing.js` — simulation: cast, bite timing, reel/tension
  fight, catch log, shop economy, day cycle
- `game/src/render.js` — dusk lake, village, lanterns, cutaway water,
  angler, fish, HUD, catch-log panel, shop and summary screens
- `game/src/input.js` — keyboard + mouse, clickable HUD
- `game/src/audio.js` — synthesised WebAudio sound bank
- `game/src/shots.js` — deterministic screenshot staging
- `game/src/main.js` — boot, main loop, headless self-test
- `main.ts` — hand-in program (copies game + screenshots, writes dossier)
- `serve.ts` — tiny static server for local play
- `shots.json` — screenshot list and the queries that produce them
- `screenshots/` — real renders of the game
- `vendor/makefun-game.ts` — make.fun kit library (unchanged)

## License

MIT — see [LICENSE](LICENSE).
