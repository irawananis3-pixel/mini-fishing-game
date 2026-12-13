// Lantern Lake — boot, main loop, and the headless self-test.
// ?shot=cover|bite|shop|summary stages a deterministic screenshot state.
// ?test=1 plays the whole loop with a scripted angler and reports in DOM.

import { SoundBank } from "./audio.js";
import {
  createGame, pressDown, pressUp, startDay, update,
} from "./fishing.js";
import { attachInput } from "./input.js";
import { draw } from "./render.js";
import { stageShot } from "./shots.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || (Date.now() % 1000000000));
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const sound = new SoundBank();
const game = createGame(seed);

if (params.get("shot")) {
  stageShot(game, params.get("shot"));
  // Advance a few frames so ripples, fireflies and fish settle naturally.
  for (let i = 0; i < 20; i++) update(game, 1 / 30, null);
  if (params.get("shot") === "cover") { game.tension = 64; game.surging = true; }
  if (params.get("shot") === "bite") { game.phase = "bite"; game.biteT = 0.22; }
  draw(ctx, game);
  document.body.dataset.shotReady = params.get("shot");
} else if (params.get("test")) {
  runSelfTest();
} else {
  attachInput(canvas, game, sound);
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(game, dt, sound);
    draw(ctx, game);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Scripted angler: charge, cast, wait, strike on the bite, then reel
// with discipline (release on surges) until the fish lands. Then shop,
// then run the clock out to the summary. Any failure is reported.
function runSelfTest() {
  const results = [];
  try {
    startDay(game);
    game.spot = 1;
    game.bait = 0;
    pressDown(game, null); // start charging
    for (let i = 0; i < 46; i++) update(game, 1 / 60, null);
    pressUp(game, null); // cast
    results.push({ step: "cast", phase: game.phase });
    let guard = 0;
    while (game.phase !== "bite" && guard++ < 60 * 20) update(game, 1 / 60, null);
    results.push({ step: "bite", phase: game.phase, waited: guard / 60 });
    pressDown(game, null); // strike
    results.push({ step: "hook", phase: game.phase, perfect: game.perfect });
    guard = 0;
    while (game.phase === "fight" && guard++ < 60 * 90) {
      game.holding = !game.surging && game.tension < 72;
      update(game, 1 / 60, null);
    }
    results.push({ step: "fight-end", phase: game.phase, caught: game.caughtCount,
      coins: game.coins, log: game.log.length, dayWorth: game.dayWorth });
    // Shop: open, buy what we can afford, close.
    game.shopOpen = true;
    draw(ctx, game);
    game.shopOpen = false;
    // Second fish at the bridge with shrimp, to exercise another spot.
    for (let i = 0; i < 60 * 3; i++) update(game, 1 / 60, null);
    game.spot = 2;
    game.bait = 2;
    game.baitStock.shrimp = 3;
    if (game.phase === "aim") {
      pressDown(game, null);
      for (let i = 0; i < 52; i++) update(game, 1 / 60, null);
      pressUp(game, null);
      guard = 0;
      while (game.phase !== "bite" && guard++ < 60 * 20) update(game, 1 / 60, null);
      if (game.phase === "bite") {
        pressDown(game, null);
        guard = 0;
        while (game.phase === "fight" && guard++ < 60 * 90) {
          game.holding = !game.surging && game.tension < 70;
          update(game, 1 / 60, null);
        }
      }
    }
    results.push({ step: "second-fish", phase: game.phase, caught: game.caughtCount });
    game.dayLeft = 0.05;
    update(game, 0.1, null);
    results.push({ step: "summary", screen: game.screen, caught: game.caughtCount,
      dayWorth: game.dayWorth, species: game.speciesSeen.size });
    draw(ctx, game);
  } catch (err) {
    results.push({ step: "error", message: String(err && err.stack || err) });
  }
  document.body.dataset.testResult = JSON.stringify(results);
  const pre = document.createElement("pre");
  pre.id = "test-result";
  pre.textContent = JSON.stringify(results, null, 2);
  document.body.appendChild(pre);
}
