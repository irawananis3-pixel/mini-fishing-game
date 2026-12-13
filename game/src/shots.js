// Deterministic screenshot staging (?shot=cover|bite|shop|summary).
// Each shot puts the real game into a real state — a hooked koi mid-fight
// with a filled catch log, the strike moment, the shop, the day summary —
// so screenshots are honest renders of actual gameplay systems.

import { SPECIES } from "./config.js";
import { SURFACE_Y, makeFish, startDay } from "./fishing.js";

function seedLog(game) {
  game.log = [
    { name: "Mirror Carp", kg: 2.84, value: 61, rarity: "uncommon", color: "#d8a24a", perfect: true },
    { name: "Catfish", kg: 3.42, value: 74, rarity: "uncommon", color: "#5d6b7a", perfect: false },
    { name: "Gourami", kg: 1.21, value: 19, rarity: "common", color: "#c9a86a", perfect: false },
    { name: "Tilapia", kg: 0.94, value: 11, rarity: "common", color: "#8fb8a8", perfect: false },
    { name: "Snakehead", kg: 2.67, value: 83, rarity: "rare", color: "#6d7a4a", perfect: true },
  ];
  game.caughtCount = 5;
  game.dayWorth = 248;
  game.coins = 288;
  game.score = 3120;
  game.bestKg = 3.42;
  game.bestName = "Catfish";
  game.speciesSeen = new Set(["carp", "catfish", "gourami", "tilapia", "snakehead"]);
  game.gear = { rod: 1, reel: 1, line: 1, lantern: 1 };
  game.baitStock = { worm: Infinity, corn: 4, shrimp: 2, glow: 2 };
}

export function stageShot(game, shot) {
  startDay(game);
  seedLog(game);
  game.message = "";
  game.messageT = 0;
  if (shot === "cover") {
    // Mid-fight with a Lantern Koi, line taut, tension readable.
    game.spot = 1;
    game.bait = 3;
    game.dayLeft = 96;
    game.phase = "fight";
    game.fish = makeFish(game, SPECIES.find((s) => s.id === "koi"));
    game.fish.kg = 4.62;
    game.fish.big = 0.82;
    game.fish.value = 238;
    game.fish.x = 742;
    game.fish.y = SURFACE_Y + 58;
    game.distance = 62;
    game.tension = 64;
    game.stamina = 0.46;
    game.surging = true;
    game.holding = false;
    game.bobber.x = 742;
    for (let i = 0; i < 18; i++) {
      game.splashes.push({ x: 700 + game.rng() * 90, y: SURFACE_Y - game.rng() * 46,
        vx: 0, vy: 40, t: 0.2 });
    }
    game.ripples.push({ x: 742, y: SURFACE_Y, r: 58, maxR: 80, t: 0.4 });
    game.ripples.push({ x: 742, y: SURFACE_Y, r: 30, maxR: 52, t: 0.15 });
  } else if (shot === "bite") {
    game.spot = 2;
    game.bait = 2;
    game.dayLeft = 141;
    game.phase = "bite";
    game.biteT = 0.22;
    game.biteWindow = 0.96;
    game.bobber.x = 748;
    game.bobber.dip = 24;
    game.fish = makeFish(game, SPECIES.find((s) => s.id === "snakehead"));
    game.fish.kg = 3.18;
    game.fish.big = 0.7;
    game.fish.x = 748;
    game.fish.y = SURFACE_Y + 52;
    game.ripples.push({ x: 748, y: SURFACE_Y, r: 66, maxR: 86, t: 0.3 });
    for (let i = 0; i < 14; i++) {
      game.splashes.push({ x: 770 + game.rng() * 72, y: SURFACE_Y - game.rng() * 38,
        vx: 0, vy: 40, t: 0.2 });
    }
  } else if (shot === "shop") {
    game.spot = 1;
    game.bait = 1;
    game.dayLeft = 118;
    game.phase = "aim";
    game.shopOpen = true;
    game.shopMsg = "Bought Smooth Reel! Tension builds slower now.";
    game.gear.reel = 2;
  } else if (shot === "summary") {
    game.dayLeft = 0;
    game.screen = "summary";
    game.phase = "aim";
    game.log.unshift(
      { name: "Lantern Koi", kg: 4.62, value: 357, rarity: "rare", color: "#f2f0e6", perfect: true },
      { name: "Golden Arowana", kg: 5.91, value: 612, rarity: "legendary", color: "#f4c542", perfect: false },
    );
    game.caughtCount = 7;
    game.dayWorth = 1217;
    game.coins = 1257;
    game.score = 14850;
    game.bestKg = 5.91;
    game.bestName = "Golden Arowana";
    game.speciesSeen.add("koi");
    game.speciesSeen.add("arowana");
  }
  return game;
}
