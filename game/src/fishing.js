// Lantern Lake — the fishing simulation.
// State machine: title -> aim -> charge -> cast -> wait -> bite -> fight
// -> caught / lost -> aim ... with shop and day-end overlays on top.
// The cast, the bite timing and the reel-versus-tension fight are the
// heart of the game; everything else (spots, bait, gear, log) feeds them.

import { BAITS, DAY_SECONDS, GEAR, SPOTS, SPECIES } from "./config.js";
import { clamp, lerp, makeRng, pickWeighted, range } from "./rng.js";

export const SURFACE_Y = 432;
export const ROD_TIP = { x: 318, y: 318 };
export const ANGLER = { x: 228, y: 432 };

export function createGame(seed) {
  const rng = makeRng(seed);
  const game = {
    rng, seed, time: 0, screen: "title", // title | play | summary
    phase: "aim", // aim charge cast wait bite fight caught lost
    paused: false, muted: false, help: false, shopOpen: false,
    day: 1, dayLeft: DAY_SECONDS, coins: 40, score: 0,
    spot: 1, bait: 0, baitStock: { worm: Infinity, corn: 3, shrimp: 1, glow: 0 },
    gear: { rod: 0, reel: 0, line: 0, lantern: 0 },
    aimX: 700, power: 0, powerDir: 1, holding: false,
    bobber: { x: 700, y: SURFACE_Y, vx: 0, vy: 0, dip: 0 },
    castT: 0, waitT: 0, biteAt: 0, nibbles: 0, biteT: 0, biteWindow: 0.95,
    fish: null, // the hooked / interested fish
    shadows: [], ripples: [], splashes: [], floaters: [], fireflies: [],
    log: [], caughtCount: 0, dayWorth: 0, bestKg: 0, bestName: "",
    combo: 0, message: "", messageT: 0, lastCatch: null,
    speciesSeen: new Set(), totalCaught: 0,
    tension: 0, distance: 0, stamina: 1, surging: false, surgeT: 0, slackT: 0,
    perfect: false, shake: 0, shopMsg: "",
  };
  for (let i = 0; i < 7; i++) game.shadows.push(spawnShadow(game, true));
  for (let i = 0; i < 26; i++) {
    game.fireflies.push({ x: range(rng, 30, 990), y: range(rng, 180, 420),
      p: range(rng, 0, 6.28), s: range(rng, 0.4, 1.1) });
  }
  return game;
}

function spawnShadow(game, anywhere = false) {
  const rng = game.rng;
  const species = SPECIES[Math.floor(rng() * 6)];
  return {
    species, x: anywhere ? range(rng, 360, 980) : (rng() < 0.5 ? 330 : 1000),
    y: range(rng, 510, 700), dir: rng() < 0.5 ? 1 : -1,
    speed: range(rng, 14, 34), size: range(rng, 0.7, 1.25), p: range(rng, 0, 6.28),
  };
}

export function say(game, text, seconds = 2.6) {
  game.message = text;
  game.messageT = seconds;
}

export function startDay(game) {
  game.screen = "play";
  game.phase = "aim";
  game.dayLeft = DAY_SECONDS;
  game.log = [];
  game.caughtCount = 0;
  game.dayWorth = 0;
  game.bestKg = 0;
  game.bestName = "";
  game.shopOpen = false;
  say(game, `Day ${game.day} — the lanterns are lit. Cast when ready!`, 3.2);
}

// Pick which species takes the bait: spot, bait, lantern and dusk all
// bend the odds toward rarer fish.
export function rollSpecies(game) {
  const spot = SPOTS[game.spot];
  const bait = BAITS[game.bait];
  const dusk = 1 - game.dayLeft / DAY_SECONDS;
  const rareBoost = spot.rareBonus + bait.rare + game.gear.lantern * 0.05 + dusk * 0.08;
  const pool = SPECIES.filter((s) => s.spots.includes(game.spot));
  return pickWeighted(game.rng, pool, (s) => {
    let w = s.rarity === "common" ? 34 : s.rarity === "uncommon" ? 20 : s.rarity === "rare" ? 8 : 2.2;
    if (s.baits.includes(bait.id)) w *= 2.1; else w *= 0.45;
    if (s.rarity === "rare" || s.rarity === "legendary") w *= 1 + rareBoost * 4;
    return w;
  });
}

export function makeFish(game, species) {
  const kg = range(game.rng, species.minKg, species.maxKg);
  const big = (kg - species.minKg) / Math.max(0.01, species.maxKg - species.minKg);
  return {
    species, kg, big,
    value: Math.round(kg * species.value * (1 + big * 0.6)),
    x: game.bobber.x, y: SURFACE_Y + 46 + game.spot * 26,
    dir: game.rng() < 0.5 ? 1 : -1, p: range(game.rng, 0, 6.28),
    jumpT: 0,
  };
}

// ---- player actions -------------------------------------------------

export function pressDown(game, sound) {
  if (game.screen === "title") { startDay(game); return; }
  if (game.screen === "summary") { game.day++; startDay(game); return; }
  if (game.paused || game.shopOpen) return;
  game.holding = true;
  if (game.phase === "aim") {
    game.phase = "charge";
    game.power = 0;
    game.powerDir = 1;
  } else if (game.phase === "wait") {
    // Striking at a nibble scares the fish off.
    if (game.nibbles > 0) {
      say(game, "Too soon! That was only a nibble…", 2);
      scareFish(game, sound);
    }
  } else if (game.phase === "bite") {
    hookFish(game, sound);
  }
}

export function pressUp(game, sound) {
  game.holding = false;
  if (game.screen !== "play" || game.paused || game.shopOpen) return;
  if (game.phase === "charge") castLine(game, sound);
}

export function castLine(game, sound) {
  const bait = BAITS[game.bait];
  if (game.baitStock[bait.id] <= 0) {
    say(game, `No ${bait.name} left — buy more in the shop (B).`, 2.6);
    game.phase = "aim";
    sound?.denied();
    return;
  }
  if (bait.id !== "worm") game.baitStock[bait.id]--;
  const reach = 0.55 + game.gear.rod * 0.09;
  const targetX = clamp(360 + game.power * 610 * reach + (game.aimX - 700) * 0.18, 370, 975);
  game.bobber = { x: ROD_TIP.x, y: ROD_TIP.y, vx: 0, vy: 0, dip: 0, tx: targetX };
  game.castT = 0;
  game.phase = "cast";
  sound?.cast();
}

function landBobber(game, sound) {
  game.bobber.x = game.bobber.tx;
  game.bobber.y = SURFACE_Y;
  game.phase = "wait";
  game.waitT = 0;
  game.nibbles = 0;
  const spot = SPOTS[game.spot];
  const bait = BAITS[game.bait];
  const base = range(game.rng, 2.2, 5.2) / (spot.biteRate * bait.bite);
  game.biteAt = clamp(base - game.gear.lantern * 0.25, 1.1, 7);
  game.fish = makeFish(game, rollSpecies(game));
  addRipple(game, game.bobber.x, SURFACE_Y, 46);
  addSplash(game, game.bobber.x, SURFACE_Y, 10);
  sound?.plop();
  say(game, "Bobber down. Watch it… strike only on the big dip!", 2.4);
}

function scareFish(game, sound) {
  game.fish = null;
  game.phase = "aim";
  game.combo = 0;
  addRipple(game, game.bobber.x, SURFACE_Y, 60);
  sound?.splash();
}

export function hookFish(game, sound) {
  const windowLeft = game.biteWindow - game.biteT;
  game.perfect = windowLeft > game.biteWindow * 0.62;
  game.phase = "fight";
  game.distance = clamp((game.bobber.x - 330) / 6.2, 18, 96);
  game.stamina = 1;
  game.tension = 32;
  game.surging = false;
  game.surgeT = range(game.rng, 1.2, 2.4);
  game.slackT = 0;
  game.shake = 0.35;
  addSplash(game, game.fish.x, SURFACE_Y, 26);
  sound?.hook();
  say(game, game.perfect ? "PERFECT STRIKE! Now reel — but ease off when it runs!" :
    "Hooked! Hold to reel, release when it surges!", 2.8);
}

function loseFish(game, sound, why) {
  say(game, why, 3);
  game.fish = null;
  game.phase = "lost";
  game.castT = 0;
  game.combo = 0;
  sound?.snap();
}

export function landCatch(game, sound) {
  const fish = game.fish;
  const bonus = game.perfect ? Math.round(fish.value * 0.5) : 0;
  const total = fish.value + bonus;
  game.coins += total;
  game.score += total * 10 + Math.round(fish.kg * 25);
  game.caughtCount++;
  game.totalCaught++;
  game.dayWorth += total;
  game.combo = game.perfect ? game.combo + 1 : 0;
  if (fish.kg > game.bestKg) { game.bestKg = fish.kg; game.bestName = fish.species.name; }
  game.speciesSeen.add(fish.species.id);
  game.lastCatch = { ...fish, total, bonus };
  game.log.unshift({
    name: fish.species.name, kg: fish.kg, value: total,
    rarity: fish.species.rarity, color: fish.species.color, perfect: game.perfect,
  });
  game.phase = "caught";
  game.castT = 0;
  addSplash(game, 360, SURFACE_Y, 34);
  game.floaters.push({ x: 400, y: 330, text: `+${total} coins`, t: 0, color: "#ffd75e" });
  sound?.catchJingle(fish.species.rarity === "rare" || fish.species.rarity === "legendary");
  sound?.coin();
}

// ---- shop -----------------------------------------------------------

export function buyGear(game, index, sound) {
  const gear = GEAR[index];
  const level = game.gear[gear.id];
  if (level >= 3) { game.shopMsg = `${gear.name} is already the best.`; sound?.denied(); return false; }
  const price = gear.prices[level];
  if (game.coins < price) { game.shopMsg = `Need ${price} coins for ${gear.levels[level + 1]}.`; sound?.denied(); return false; }
  game.coins -= price;
  game.gear[gear.id]++;
  game.shopMsg = `Bought ${gear.levels[level + 1]}!`;
  sound?.buy();
  return true;
}

export function buyBait(game, index, sound) {
  const bait = BAITS[index];
  if (bait.price === 0) { game.shopMsg = "Earthworms are free — dig all you like."; return false; }
  if (game.coins < bait.price * 3) { game.shopMsg = `Need ${bait.price * 3} coins for 3× ${bait.name}.`; sound?.denied(); return false; }
  game.coins -= bait.price * 3;
  game.baitStock[bait.id] += 3;
  game.shopMsg = `Bought 3× ${bait.name}.`;
  sound?.buy();
  return true;
}

// ---- simulation -----------------------------------------------------

function addRipple(game, x, y, maxR) {
  game.ripples.push({ x, y, r: 4, maxR, t: 0 });
}
function addSplash(game, x, y, n) {
  for (let i = 0; i < n; i++) {
    game.splashes.push({
      x: x + range(game.rng, -14, 14), y,
      vx: range(game.rng, -70, 70), vy: range(game.rng, -190, -60), t: 0,
    });
  }
}

export function update(game, dt, sound) {
  game.time += dt;
  if (game.messageT > 0) game.messageT -= dt;
  game.shake = Math.max(0, game.shake - dt);
  for (const r of game.ripples) { r.t += dt; r.r = lerp(4, r.maxR, Math.min(1, r.t / 1.1)); }
  game.ripples = game.ripples.filter((r) => r.t < 1.15);
  for (const s of game.splashes) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 620 * dt; }
  game.splashes = game.splashes.filter((s) => s.t < 0.8 && s.y < SURFACE_Y + 26);
  for (const f of game.floaters) { f.t += dt; f.y -= 34 * dt; }
  game.floaters = game.floaters.filter((f) => f.t < 1.8);
  for (const sh of game.shadows) {
    sh.x += sh.dir * sh.speed * dt;
    sh.p += dt * 3;
    if (sh.x < 320) sh.dir = 1;
    if (sh.x > 1000) sh.dir = -1;
    // Curious shadows drift toward a waiting bobber.
    if (game.phase === "wait" && Math.abs(sh.x - game.bobber.x) < 190) {
      sh.dir = sh.x < game.bobber.x ? 1 : -1;
    }
  }
  if (game.screen !== "play" || game.paused) return;

  if (!game.shopOpen) {
    game.dayLeft -= dt;
    if (game.dayLeft <= 0) {
      game.dayLeft = 0;
      game.screen = "summary";
      game.shopOpen = false;
      sound?.dayEnd();
      return;
    }
  }

  const bob = game.bobber;
  if (game.phase === "charge") {
    game.power += game.powerDir * dt * 1.15;
    if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
    if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
  } else if (game.phase === "cast") {
    game.castT += dt * 1.7;
    const t = Math.min(1, game.castT);
    bob.x = lerp(ROD_TIP.x, bob.tx, t);
    bob.y = lerp(ROD_TIP.y, SURFACE_Y, t) - Math.sin(t * Math.PI) * 130;
    if (t >= 1) landBobber(game, sound);
  } else if (game.phase === "wait") {
    game.waitT += dt;
    bob.dip = Math.sin(game.time * 2.2) * 2;
    const nibbleEvery = game.biteAt / 3;
    const shouldNibble = Math.floor(game.waitT / nibbleEvery);
    if (shouldNibble > game.nibbles && game.waitT < game.biteAt - 0.25) {
      game.nibbles = shouldNibble;
      bob.dip = 9;
      addRipple(game, bob.x, SURFACE_Y, 30);
      sound?.nibble();
      say(game, "…nibble… wait for the big dip!", 1.1);
    }
    if (game.fish) {
      game.fish.x = lerp(game.fish.x, bob.x + Math.sin(game.time * 1.4) * 42, dt * 1.6);
      game.fish.y = SURFACE_Y + 52 + game.spot * 24 + Math.sin(game.time * 2 + game.fish.p) * 8;
    }
    if (game.waitT >= game.biteAt) {
      game.phase = "bite";
      game.biteT = 0;
      game.biteWindow = 0.82 + game.gear.rod * 0.14;
      bob.dip = 22;
      addRipple(game, bob.x, SURFACE_Y, 74);
      addSplash(game, bob.x, SURFACE_Y, 16);
      sound?.bite();
      say(game, "STRIKE! Press SPACE / click NOW!", 1.2);
    }
  } else if (game.phase === "bite") {
    game.biteT += dt;
    bob.dip = 22 + Math.sin(game.time * 26) * 5;
    if (game.fish) game.fish.y = SURFACE_Y + 30;
    if (game.biteT > game.biteWindow) {
      say(game, "It spat the hook… strike faster on the dip.", 2.6);
      scareFish(game, sound);
    }
  } else if (game.phase === "fight") {
    updateFight(game, dt, sound);
  } else if (game.phase === "caught" || game.phase === "lost") {
    game.castT += dt;
    if (game.castT > 2.4) {
      game.phase = "aim";
      game.fish = null;
      game.lastCatch = null;
    }
  }
}

function updateFight(game, dt, sound) {
  const fish = game.fish;
  const sp = fish.species;
  game.surgeT -= dt;
  if (game.surgeT <= 0) {
    game.surging = !game.surging;
    game.surgeT = game.surging
      ? range(game.rng, 0.7, 1.4) * (0.7 + sp.surge * 0.6)
      : range(game.rng, 1.1, 2.2) / (0.6 + sp.surge * 0.5);
    if (game.surging) {
      addSplash(game, fish.x, SURFACE_Y, 14);
      sound?.splash();
      say(game, `${sp.name} runs! Ease off the reel!`, 1.4);
    }
  }
  const strength = sp.fight * (0.55 + fish.big * 0.8) * game.stamina;
  const snapLimit = 100 + game.gear.line * 16;
  if (game.holding) {
    const reelSpeed = (13 + game.gear.reel * 3.2) * (game.surging ? 0.32 : 1);
    game.distance -= reelSpeed * dt * (1.25 - strength * 0.28);
    const build = (game.surging ? 46 : 15) * strength / (1 + game.gear.reel * 0.22);
    game.tension += build * dt;
    game.stamina -= dt * (0.055 + game.gear.line * 0.012);
    game.slackT = 0;
    sound?.reelTick(dt, game.tension);
  } else {
    game.tension -= 42 * dt;
    if (game.surging) game.distance += 11 * strength * dt;
    else game.distance += 2.2 * dt;
    game.stamina -= dt * 0.016;
    game.slackT += dt;
  }
  game.tension = clamp(game.tension, 4, snapLimit + 30);
  game.distance = clamp(game.distance, 0, 130);
  game.stamina = clamp(game.stamina, 0.12, 1);

  // Fish position follows distance: far right = far away, near dock = landed.
  const targetX = 345 + game.distance * 6.4;
  fish.x = lerp(fish.x, targetX, dt * 3.2);
  fish.jumpT -= dt;
  if (game.surging && fish.jumpT <= 0 && game.rng() < dt * 1.4) {
    fish.jumpT = 0.85;
    addSplash(game, fish.x, SURFACE_Y, 18);
    sound?.splash();
  }
  const jump = fish.jumpT > 0 ? Math.sin((0.85 - fish.jumpT) / 0.85 * Math.PI) * 74 : 0;
  fish.y = SURFACE_Y + 44 + game.spot * 16 - jump + Math.sin(game.time * 5 + fish.p) * 6;
  game.bobber.x = fish.x;
  game.bobber.y = SURFACE_Y + 6;
  if (game.rng() < dt * 6) addRipple(game, fish.x, SURFACE_Y, 42);

  if (game.tension >= snapLimit) {
    loseFish(game, sound, "SNAP! The line broke — release while it surges.");
  } else if (game.slackT > 3.4) {
    loseFish(game, sound, "Too much slack… it shook the hook free.");
  } else if (game.distance <= 1.5) {
    landCatch(game, sound);
  }
}

export function gradeFor(game) {
  const w = game.dayWorth;
  if (w >= 650) return "S — Legend of Lantern Lake";
  if (w >= 420) return "A — Master Angler";
  if (w >= 260) return "B — Fine Fisher";
  if (w >= 130) return "C — Decent Day";
  return "D — The fish won today";
}
