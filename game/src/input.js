// Keyboard + mouse input for Lantern Lake.
// Space and mouse button are the one big verb (charge / cast / strike /
// reel); everything else is a shortcut the HUD also shows.

import { BAITS, SPOTS, VIEW } from "./config.js";
import { buyBait, buyGear, pressDown, pressUp } from "./fishing.js";
import { clamp } from "./rng.js";

export function attachInput(canvas, game, sound) {
  function toGame(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) / rect.width * VIEW.width,
      y: (ev.clientY - rect.top) / rect.height * VIEW.height,
    };
  }

  canvas.addEventListener("pointermove", (ev) => {
    const p = toGame(ev);
    if (p.x < VIEW.panelX) game.aimX = clamp(p.x, 380, 975);
  });

  canvas.addEventListener("pointerdown", (ev) => {
    sound.ensure();
    const p = toGame(ev);
    if (handleClick(game, p, sound)) return;
    pressDown(game, sound);
  });
  window.addEventListener("pointerup", () => pressUp(game, sound));

  window.addEventListener("keydown", (ev) => {
    if (ev.repeat) return;
    const key = ev.key.toLowerCase();
    sound.ensure();
    if (key === " " || key === "enter") {
      ev.preventDefault();
      if (game.shopOpen) { game.shopOpen = false; return; }
      pressDown(game, sound);
    } else if (key === "b") {
      if (game.screen === "play") { game.shopOpen = !game.shopOpen; game.shopMsg = ""; }
    } else if (key === "escape") {
      game.shopOpen = false;
      game.help = false;
    } else if (key === "p") {
      game.paused = !game.paused;
    } else if (key === "m") {
      game.muted = !game.muted;
      sound.muted = game.muted;
    } else if (key === "h") {
      game.help = !game.help;
    } else if (key === "q" || key === "e") {
      const step = key === "q" ? -1 : 1;
      game.bait = (game.bait + step + BAITS.length) % BAITS.length;
    } else if (["1", "2", "3", "4", "5", "6", "7", "8"].includes(key)) {
      const n = Number(key);
      if (game.shopOpen) {
        if (n <= 4) buyGear(game, n - 1, sound);
        else buyBait(game, n - 4, sound);
      } else if (n <= 3 && game.phase === "aim") {
        game.spot = n - 1;
      }
    }
  });

  window.addEventListener("keyup", (ev) => {
    if (ev.key === " ") pressUp(game, sound);
  });
}

// Clickable HUD: spot tabs, bait chips, shop button and shop rows.
// Returns true when the click was consumed by the UI.
export function handleClick(game, p, sound) {
  if (game.shopOpen) {
    const x = 196, y = 92, w = 620;
    let rowY = y + 104;
    for (let i = 0; i < 7; i++) {
      if (p.x >= x + 24 && p.x <= x + w - 24 && p.y >= rowY - 30 && p.y <= rowY + 36) {
        if (i < 4) buyGear(game, i, sound);
        else buyBait(game, i - 3, sound);
        return true;
      }
      rowY += 70;
    }
    return true; // clicks inside the shop never cast
  }
  if (game.screen !== "play") return false;
  // shop button in the side panel
  if (p.x >= VIEW.panelX + 16 && p.y >= 752 && p.y <= 790) {
    game.shopOpen = true;
    game.shopMsg = "";
    return true;
  }
  // spot tabs
  for (let i = 0; i < SPOTS.length; i++) {
    const x = 22 + i * 196;
    if (p.x >= x && p.x <= x + 186 && p.y >= 82 && p.y <= 126) {
      if (game.phase === "aim") game.spot = i;
      return true;
    }
  }
  // bait chips
  for (let i = 0; i < BAITS.length; i++) {
    const x = 626 + i * 92;
    if (p.x >= x && p.x <= x + 86 && p.y >= 82 && p.y <= 126) {
      game.bait = i;
      return true;
    }
  }
  return false;
}
