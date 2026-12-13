// Lantern Lake — all drawing. A dusk kampung lake in side view with a
// cutaway under the surface, so the line and the fish on it are always
// readable: that readability is the game.

import { BAITS, GEAR, SPOTS, SPECIES, VIEW } from "./config.js";
import { ANGLER, ROD_TIP, SURFACE_Y, gradeFor } from "./fishing.js";
import { clamp, lerp } from "./rng.js";

const W = VIEW.width, H = VIEW.height, PX = VIEW.panelX;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = "left", weight = 700) {
  ctx.font = `${weight} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawFish(ctx, x, y, size, species, dir = 1, wiggle = 0, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(dir * size, size);
  ctx.rotate(Math.sin(wiggle) * 0.08);
  const len = species.long ? 74 : 56;
  const hgt = species.long ? 17 : 27;
  // tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  const wag = Math.sin(wiggle * 2.2) * 7;
  ctx.moveTo(-len / 2 + 4, 0);
  ctx.lineTo(-len / 2 - 20, -hgt * 0.75 + wag);
  ctx.lineTo(-len / 2 - 15, wag * 0.4);
  ctx.lineTo(-len / 2 - 20, hgt * 0.75 + wag);
  ctx.closePath();
  ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, species.color);
  grad.addColorStop(0.62, species.color);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, hgt / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // koi patches / scale arcs
  if (species.patch) {
    ctx.fillStyle = species.patch;
    ctx.beginPath(); ctx.ellipse(-8, -5, 13, 8, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(13, 4, 9, 6, -0.3, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 1.6;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * 11, 0, 9, -1.1, 1.1);
      ctx.stroke();
    }
  }
  // dorsal + pectoral fins
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-12, -hgt / 2 + 2); ctx.lineTo(2, -hgt / 2 - 11); ctx.lineTo(14, -hgt / 2 + 3);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.ellipse(8, hgt / 4, 10, 5, 0.7 + Math.sin(wiggle * 2.2) * 0.25, 0, Math.PI * 2);
  ctx.fill();
  // gill + eye + mouth
  ctx.strokeStyle = "rgba(0,0,0,0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(len / 2 - 15, 0, 10, -1.2, 1.2); ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(len / 2 - 10, -4, 4.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#14202b";
  ctx.beginPath(); ctx.arc(len / 2 - 9, -4, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(20,32,43,0.75)";
  ctx.beginPath(); ctx.arc(len / 2 - 2, 3, 4.5, 0.3, 2.2); ctx.stroke();
  if (species.id === "catfish") { // whiskers
    ctx.strokeStyle = species.belly;
    ctx.lineWidth = 2;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len / 2 - 3, 3 + s * 2);
      ctx.quadraticCurveTo(len / 2 + 14, 3 + s * 9, len / 2 + 22, s * 13);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawSky(ctx, game) {
  const dusk = game.screen === "title" ? 0.35 : clamp(1 - game.dayLeft / 180, 0, 1);
  const sky = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  sky.addColorStop(0, dusk > 0.6 ? "#1b2447" : "#3a4a7d");
  sky.addColorStop(0.45, dusk > 0.6 ? "#5a3a63" : "#b35c6e");
  sky.addColorStop(0.8, "#e8875a");
  sky.addColorStop(1, "#f7b267");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, PX, SURFACE_Y);
  // sun sinking + moon rising
  const sunY = lerp(300, 452, dusk);
  const glow = ctx.createRadialGradient(760, sunY, 8, 760, sunY, 190);
  glow.addColorStop(0, "rgba(255,214,140,0.95)");
  glow.addColorStop(0.25, "rgba(255,160,90,0.45)");
  glow.addColorStop(1, "rgba(255,140,80,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(540, sunY - 200, 440, 400);
  ctx.fillStyle = "#ffd98c";
  ctx.beginPath(); ctx.arc(760, sunY, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(240,244,255,0.92)";
  ctx.beginPath(); ctx.arc(120, 74, 24, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = dusk > 0.6 ? "#1b2447" : "#3a4a7d";
  ctx.beginPath(); ctx.arc(132, 66, 21, 0, Math.PI * 2); ctx.fill();
  // stars fade in
  ctx.fillStyle = `rgba(255,255,255,${0.25 + dusk * 0.65})`;
  for (let i = 0; i < 60; i++) {
    const x = (i * 173) % PX, y = (i * 97) % 230;
    ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
  }
  // far hills
  ctx.fillStyle = "#2e3a5c";
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y);
  for (let x = 0; x <= PX; x += 40) ctx.lineTo(x, 356 - Math.sin(x * 0.008 + 1.2) * 44 - Math.sin(x * 0.021) * 16);
  ctx.lineTo(PX, SURFACE_Y);
  ctx.closePath(); ctx.fill();
  drawVillage(ctx, game, dusk);
}

function drawVillage(ctx, game, dusk) {
  // kampung houses on the far shore, windows lit as dusk falls
  const houses = [
    [352, 372, 64, 46], [438, 382, 52, 38], [548, 368, 74, 50],
    [648, 384, 50, 36], [842, 374, 66, 44], [930, 386, 48, 34],
  ];
  for (const [x, y, w, h] of houses) {
    ctx.fillStyle = "#24304d";
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "#17213a";
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 2); ctx.lineTo(x + w / 2, y - 26); ctx.lineTo(x + w + 8, y + 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = `rgba(255,196,92,${0.55 + dusk * 0.45})`;
    ctx.fillRect(x + 9, y + 13, 11, 13);
    ctx.fillRect(x + w - 20, y + 13, 11, 13);
  }
  // palm silhouettes
  ctx.strokeStyle = "#1a2742";
  ctx.lineWidth = 5;
  for (const [x, h] of [[318, 92], [512, 78], [806, 96], [988, 72]]) {
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y);
    ctx.quadraticCurveTo(x + 8, SURFACE_Y - h * 0.6, x + 20, SURFACE_Y - h);
    ctx.stroke();
    ctx.lineWidth = 3.4;
    for (let i = 0; i < 6; i++) {
      const a = -0.25 - i * 0.42;
      ctx.beginPath();
      ctx.moveTo(x + 20, SURFACE_Y - h);
      ctx.quadraticCurveTo(
        x + 20 + Math.cos(a) * 30, SURFACE_Y - h + Math.sin(a) * 22 - 8,
        x + 20 + Math.cos(a) * 52, SURFACE_Y - h + Math.sin(a) * 30 + 14);
      ctx.stroke();
    }
    ctx.lineWidth = 5;
  }
  // string lanterns across the lake
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const x = lerp(300, 1000, t);
    const y = 196 + Math.sin(t * Math.PI) * 46;
    const flicker = 0.85 + Math.sin(game.time * 3 + i * 1.7) * 0.15;
    const g = ctx.createRadialGradient(x, y, 2, x, y, 30);
    g.addColorStop(0, `rgba(255,190,90,${0.75 * flicker})`);
    g.addColorStop(1, "rgba(255,160,60,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i % 3 === 0 ? "#e4572e" : i % 3 === 1 ? "#f2b138" : "#d64550";
    ctx.beginPath(); ctx.ellipse(x, y, 8, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffe3a3";
    ctx.beginPath(); ctx.ellipse(x, y, 4, 6, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = "rgba(20,26,44,0.65)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 28; i++) {
    const t = i / 28;
    const x = lerp(300, 1000, t), y = 186 + Math.sin(t * Math.PI) * 46;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // fireflies
  for (const f of game.fireflies) {
    const x = f.x + Math.sin(game.time * f.s + f.p) * 16;
    const y = f.y + Math.cos(game.time * f.s * 0.8 + f.p) * 10;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(game.time * 1.6 + f.p * 3));
    ctx.fillStyle = `rgba(255,240,150,${a})`;
    ctx.beginPath(); ctx.arc(x, y, 2.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawWater(ctx, game) {
  const spot = SPOTS[game.spot];
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, spot.water);
  grad.addColorStop(0.35, spot.deep);
  grad.addColorStop(1, "#051c2c");
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, PX, H - SURFACE_Y);
  // sun path sparkle
  for (let i = 0; i < 46; i++) {
    const y = SURFACE_Y + 12 + (i * 37) % 300;
    const wob = Math.sin(game.time * 2 + i * 2.3) * 22;
    const x = 760 + wob + ((i * 53) % 90) - 45;
    ctx.fillStyle = `rgba(255,190,110,${0.28 - (y - SURFACE_Y) / 1400})`;
    ctx.fillRect(x, y, 26 + (i % 4) * 9, 2.6);
  }
  // god rays
  ctx.fillStyle = "rgba(255,220,160,0.05)";
  for (let i = 0; i < 5; i++) {
    const x = 420 + i * 130 + Math.sin(game.time * 0.4 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y); ctx.lineTo(x + 44, SURFACE_Y);
    ctx.lineTo(x + 110, H); ctx.lineTo(x + 20, H);
    ctx.closePath(); ctx.fill();
  }
  // lake bed, plants, rocks
  ctx.fillStyle = "#0a2e33";
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= PX; x += 36) ctx.lineTo(x, 742 - Math.sin(x * 0.011) * 20 - (x % 108 === 0 ? 12 : 0));
  ctx.lineTo(PX, H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(64,160,120,0.8)";
  ctx.lineWidth = 4;
  for (let i = 0; i < 22; i++) {
    const x = 340 + i * 31 + (i % 3) * 7;
    const sway = Math.sin(game.time * 1.3 + i * 1.9) * 9;
    ctx.beginPath();
    ctx.moveTo(x, 756);
    ctx.quadraticCurveTo(x + sway * 0.4, 706, x + sway, 664 - (i % 4) * 16);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(90,110,120,0.85)";
  for (const [x, y, r] of [[420, 752, 26], [640, 762, 34], [880, 750, 28], [540, 768, 20]]) {
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  }
  // surface line + wavelets
  ctx.strokeStyle = "rgba(255,225,170,0.75)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= PX; x += 14) {
    const y = SURFACE_Y + Math.sin(x * 0.045 + game.time * 2.4) * 2.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // spot marker buoy / reeds / bridge post
  drawSpotMarker(ctx, game);
  // ripples + splashes
  for (const r of game.ripples) {
    ctx.strokeStyle = `rgba(255,240,200,${0.65 * (1 - r.t / 1.15)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y + 3, r.r, r.r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = "rgba(230,248,255,0.92)";
  for (const s of game.splashes) {
    ctx.beginPath(); ctx.arc(s.x, s.y, 2.8, 0, Math.PI * 2); ctx.fill();
  }
}

function drawSpotMarker(ctx, game) {
  if (game.spot === 0) {
    ctx.strokeStyle = "#2e7d4f";
    ctx.lineWidth = 5;
    for (let i = 0; i < 9; i++) {
      const x = 872 + i * 15;
      const sway = Math.sin(game.time * 1.5 + i) * 6;
      ctx.beginPath();
      ctx.moveTo(x, SURFACE_Y + 34);
      ctx.quadraticCurveTo(x + sway * 0.5, SURFACE_Y - 40, x + sway, SURFACE_Y - 88 - (i % 3) * 18);
      ctx.stroke();
    }
    text(ctx, "REEDS", 932, SURFACE_Y - 122, 15, "#cdeed6", "center");
  } else if (game.spot === 1) {
    const bobY = SURFACE_Y + Math.sin(game.time * 2) * 3;
    ctx.fillStyle = "#8a5a2b";
    ctx.fillRect(884, bobY - 4, 74, 12);
    ctx.fillStyle = "#6e451f";
    ctx.fillRect(916, bobY - 44, 8, 42);
    const g = ctx.createRadialGradient(920, bobY - 56, 3, 920, bobY - 56, 52);
    g.addColorStop(0, "rgba(255,200,100,0.9)");
    g.addColorStop(1, "rgba(255,170,60,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(920, bobY - 56, 52, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e4572e";
    ctx.beginPath(); ctx.ellipse(920, bobY - 56, 13, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffe3a3";
    ctx.beginPath(); ctx.ellipse(920, bobY - 56, 7, 10, 0, 0, Math.PI * 2); ctx.fill();
    text(ctx, "LANTERN BUOY", 920, bobY - 92, 15, "#ffe3a3", "center");
  } else {
    ctx.fillStyle = "#3a2c20";
    ctx.fillRect(852, SURFACE_Y - 118, 20, 210);
    ctx.fillRect(958, SURFACE_Y - 118, 20, 210);
    ctx.fillRect(830, SURFACE_Y - 132, 172, 18);
    ctx.strokeStyle = "#57422e";
    ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(842 + i * 28, SURFACE_Y - 132);
      ctx.lineTo(842 + i * 28, SURFACE_Y - 164);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(830, SURFACE_Y - 164); ctx.lineTo(1002, SURFACE_Y - 164);
    ctx.stroke();
    text(ctx, "OLD BRIDGE", 916, SURFACE_Y - 188, 15, "#e8d9bd", "center");
  }
}

function drawDockAndAngler(ctx, game) {
  // wooden dock
  ctx.fillStyle = "#6e4a26";
  ctx.fillRect(0, SURFACE_Y - 8, 330, 16);
  ctx.fillStyle = "#84592e";
  for (let x = 4; x < 326; x += 42) ctx.fillRect(x, SURFACE_Y - 8, 38, 6);
  ctx.fillStyle = "#54371b";
  for (const x of [26, 140, 258, 312]) ctx.fillRect(x, SURFACE_Y + 6, 16, 120);
  // bucket, tackle box, spare lantern
  ctx.fillStyle = "#b03a2e";
  ctx.beginPath();
  ctx.moveTo(96, SURFACE_Y - 8); ctx.lineTo(104, SURFACE_Y - 42); ctx.lineTo(140, SURFACE_Y - 42); ctx.lineTo(148, SURFACE_Y - 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#7d2a20";
  ctx.fillRect(102, SURFACE_Y - 46, 40, 7);
  if (game.caughtCount > 0) drawFish(ctx, 122, SURFACE_Y - 50, 0.55, SPECIES[0], 1, game.time * 4);
  ctx.fillStyle = "#2e6f6a";
  roundRect(ctx, 158, SURFACE_Y - 34, 52, 26, 5); ctx.fill();
  ctx.fillStyle = "#f2b138";
  ctx.fillRect(178, SURFACE_Y - 40, 12, 8);
  const lg = ctx.createRadialGradient(52, SURFACE_Y - 52, 3, 52, SURFACE_Y - 52, 62 + game.gear.lantern * 16);
  lg.addColorStop(0, "rgba(255,205,110,0.85)");
  lg.addColorStop(1, "rgba(255,170,60,0)");
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(52, SURFACE_Y - 52, 62 + game.gear.lantern * 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#d64550";
  ctx.beginPath(); ctx.ellipse(52, SURFACE_Y - 52, 15, 19, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffe9b0";
  ctx.beginPath(); ctx.ellipse(52, SURFACE_Y - 52, 8, 12, 0, 0, Math.PI * 2); ctx.fill();

  // angler: seated keeper with a conical hat, rod bends with tension
  const ax = ANGLER.x, ay = ANGLER.y;
  const bend = game.phase === "fight" ? clamp(game.tension / 100, 0, 1.2) : game.phase === "charge" ? -game.power * 0.5 : 0.12;
  const tipX = ROD_TIP.x + bend * 26;
  const tipY = ROD_TIP.y + bend * 34;
  ctx.strokeStyle = "#2b2b3a";
  ctx.lineWidth = 11;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(ax - 6, ay - 8); ctx.lineTo(ax + 34, ay - 10); ctx.stroke(); // legs
  ctx.beginPath(); ctx.moveTo(ax + 30, ay - 10); ctx.lineTo(ax + 38, ay + 26); ctx.stroke();
  ctx.strokeStyle = "#1f6f6b";
  ctx.lineWidth = 17;
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 12); ctx.lineTo(ax + 4, ay - 66); ctx.stroke(); // torso
  ctx.fillStyle = "#dcaa7c";
  ctx.beginPath(); ctx.arc(ax + 8, ay - 84, 16, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = "#e8c877";
  ctx.beginPath();
  ctx.moveTo(ax - 24, ay - 92); ctx.lineTo(ax + 10, ay - 116); ctx.lineTo(ax + 44, ay - 92);
  ctx.closePath(); ctx.fill(); // conical hat
  ctx.strokeStyle = "#dcaa7c";
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(ax + 6, ay - 58); ctx.lineTo(ax + 44, ay - 44); ctx.stroke(); // arm
  // rod
  ctx.strokeStyle = "#4a2f18";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(ax + 30, ay - 40);
  ctx.quadraticCurveTo(lerp(ax + 30, tipX, 0.55), lerp(ay - 40, tipY, 0.55) - 16, tipX, tipY);
  ctx.stroke();
  ctx.fillStyle = "#c9a227";
  ctx.beginPath(); ctx.arc(ax + 52, ay - 48, 9, 0, Math.PI * 2); ctx.fill(); // reel
  return { tipX, tipY };
}

function drawLineAndBobber(ctx, game, tip) {
  const bob = game.bobber;
  if (game.phase === "aim" || game.phase === "charge") {
    // dangling lure + aim marker + power arc
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tip.tipX, tip.tipY); ctx.lineTo(tip.tipX + 6, tip.tipY + 44); ctx.stroke();
    ctx.fillStyle = "#e4572e";
    ctx.beginPath(); ctx.arc(tip.tipX + 6, tip.tipY + 50, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,215,94,0.9)";
    ctx.setLineDash([6, 7]);
    ctx.beginPath(); ctx.ellipse(game.aimX, SURFACE_Y + 4, 34, 9, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, "AIM", game.aimX, SURFACE_Y - 26, 14, "#ffd75e", "center");
    if (game.phase === "charge") {
      const px = 372, py = 356;
      ctx.fillStyle = "rgba(10,18,32,0.72)";
      roundRect(ctx, px - 8, py - 34, 316, 52, 10); ctx.fill();
      text(ctx, "CAST POWER — release!", px + 150, py - 18, 16, "#fff", "center");
      ctx.fillStyle = "#22314d";
      roundRect(ctx, px, py, 300, 14, 7); ctx.fill();
      const sweet = game.power > 0.68 && game.power < 0.92;
      ctx.fillStyle = sweet ? "#7ee787" : game.power >= 0.92 ? "#ff6b5e" : "#ffd75e";
      roundRect(ctx, px, py, 300 * game.power, 14, 7); ctx.fill();
      ctx.strokeStyle = "rgba(126,231,135,0.8)";
      ctx.strokeRect(px + 204, py - 2, 72, 18);
    }
    return;
  }
  if (game.phase === "caught" || game.phase === "lost") return;
  // line from rod tip to bobber / fish, sagging when slack, taut in a fight
  const target = game.phase === "fight" && game.fish
    ? { x: game.fish.x - 24, y: game.fish.y }
    : { x: bob.x, y: SURFACE_Y + bob.dip };
  const sag = game.phase === "fight" ? clamp(60 - game.tension * 0.55, 2, 60) : 46;
  ctx.strokeStyle = game.phase === "fight" && game.tension > 78 ? "#ffb3a3" : "rgba(255,255,255,0.92)";
  ctx.lineWidth = game.phase === "fight" ? 2.2 : 1.6;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo((tip.tipX + target.x) / 2, Math.max(tip.tipY, target.y) + sag * 0.4, target.x, target.y);
  ctx.stroke();
  if (game.phase !== "fight") {
    // bobber
    const by = SURFACE_Y + bob.dip;
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(bob.x, by, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e4572e";
    ctx.beginPath(); ctx.arc(bob.x, by, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(bob.x - 1.6, by - 20, 3.2, 12);
    if (game.phase === "bite") {
      const pulse = 1 + Math.sin(game.time * 18) * 0.14;
      ctx.save();
      ctx.translate(bob.x, by - 74);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = "#ffcf3f";
      roundRect(ctx, -86, -30, 172, 56, 14); ctx.fill();
      ctx.strokeStyle = "#8a4b00"; ctx.lineWidth = 3; ctx.stroke();
      text(ctx, "STRIKE!", 0, -6, 34, "#5c2e00", "center", 900);
      text(ctx, "SPACE / CLICK", 0, 17, 14, "#8a4b00", "center", 800);
      ctx.restore();
      // shrinking strike ring
      const left = 1 - game.biteT / game.biteWindow;
      ctx.strokeStyle = left > 0.4 ? "#7ee787" : "#ff6b5e";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(bob.x, by, 26, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawFightHud(ctx, game) {
  if (game.phase !== "fight" || !game.fish) return;
  const x = 372, y = 188, w = 560;
  ctx.fillStyle = "rgba(8,16,30,0.78)";
  roundRect(ctx, x - 16, y - 44, w + 32, 118, 14); ctx.fill();
  ctx.strokeStyle = game.surging ? "#ff6b5e" : "rgba(255,215,94,0.6)";
  ctx.lineWidth = 2.4; ctx.stroke();
  const sp = game.fish.species;
  text(ctx, `${sp.name}  ${game.fish.kg.toFixed(1)} kg`, x, y - 24, 22, "#fff");
  text(ctx, game.surging ? "IT RUNS — RELEASE!" : game.holding ? "REELING…" : "HOLD SPACE TO REEL",
    x + w, y - 24, 19, game.surging ? "#ff8a7a" : "#ffd75e", "right", 900);
  // tension bar with snap zone
  const snap = 100 + game.gear.line * 16;
  text(ctx, "TENSION", x, y + 8, 14, "#bcd3e8");
  ctx.fillStyle = "#22314d";
  roundRect(ctx, x + 92, y, w - 92, 17, 8); ctx.fill();
  const frac = clamp(game.tension / snap, 0, 1);
  ctx.fillStyle = frac > 0.82 ? "#ff4d3d" : frac > 0.58 ? "#ffb03a" : "#7ee787";
  roundRect(ctx, x + 92, y, (w - 92) * frac, 17, 8); ctx.fill();
  ctx.fillStyle = "rgba(255,77,61,0.55)";
  ctx.fillRect(x + 92 + (w - 92) * 0.85, y, (w - 92) * 0.15, 17);
  text(ctx, "SNAP", x + w - 4, y + 9, 12, "#fff", "right", 900);
  // distance + stamina
  text(ctx, "DISTANCE", x, y + 38, 14, "#bcd3e8");
  ctx.fillStyle = "#22314d";
  roundRect(ctx, x + 92, y + 30, w - 92, 14, 7); ctx.fill();
  ctx.fillStyle = "#57b8e8";
  roundRect(ctx, x + 92, y + 30, (w - 92) * clamp(1 - game.distance / 110, 0, 1), 14, 7); ctx.fill();
  text(ctx, `${Math.max(0, game.distance).toFixed(0)} m`, x + w - 4, y + 38, 13, "#dff2ff", "right", 800);
  text(ctx, "FISH TIRED", x, y + 62, 14, "#bcd3e8");
  ctx.fillStyle = "#22314d";
  roundRect(ctx, x + 92, y + 54, w - 92, 12, 6); ctx.fill();
  ctx.fillStyle = "#c792ea";
  roundRect(ctx, x + 92, y + 54, (w - 92) * (1 - game.stamina), 12, 6); ctx.fill();
}

function drawTopBar(ctx, game) {
  ctx.fillStyle = "rgba(8,16,30,0.72)";
  roundRect(ctx, 14, 12, PX - 28, 58, 14); ctx.fill();
  text(ctx, "🏮 LANTERN LAKE", 30, 41, 25, "#ffd75e", "left", 900);
  const mins = Math.floor(game.dayLeft / 60);
  const secs = Math.floor(game.dayLeft % 60);
  const clock = game.screen === "title" ? "3:00" : `${mins}:${String(secs).padStart(2, "0")}`;
  text(ctx, `⏳ Day ${game.day}  ${clock}`, 330, 41, 22, game.dayLeft < 30 && game.screen === "play" ? "#ff8a7a" : "#fff");
  text(ctx, `🐟 Caught ${game.caughtCount}`, 540, 41, 22, "#bfe8ff");
  text(ctx, `🪙 ${game.coins}`, 726, 41, 22, "#ffd75e");
  text(ctx, `⭐ ${game.score}`, 846, 41, 22, "#fff");
  // spot tabs
  SPOTS.forEach((spot, i) => {
    const x = 22 + i * 196, y = 82;
    ctx.fillStyle = game.spot === i ? "rgba(255,183,71,0.92)" : "rgba(10,22,40,0.66)";
    roundRect(ctx, x, y, 186, 44, 11); ctx.fill();
    text(ctx, `${spot.key}  ${spot.name}`, x + 93, y + 15, 16, game.spot === i ? "#4a2a00" : "#eaf4ff", "center", 900);
    text(ctx, `depth ${spot.depth}`, x + 93, y + 33, 12.5, game.spot === i ? "#7a4a08" : "#9fb8d0", "center", 700);
  });
  // bait selector
  BAITS.forEach((bait, i) => {
    const x = 626 + i * 92, y = 82;
    const stock = bait.id === "worm" ? "∞" : game.baitStock[bait.id];
    ctx.fillStyle = game.bait === i ? "rgba(126,231,135,0.92)" : "rgba(10,22,40,0.66)";
    roundRect(ctx, x, y, 86, 44, 11); ctx.fill();
    const shortBait = { worm: "Worm", corn: "Corn", shrimp: "Shrimp", glow: "Lure" }[bait.id];
    text(ctx, shortBait, x + 43, y + 15, 15, game.bait === i ? "#123d16" : "#eaf4ff", "center", 900);
    text(ctx, `× ${stock}`, x + 43, y + 33, 12.5, game.bait === i ? "#2a6b32" : "#9fb8d0", "center", 700);
  });
}

function drawPanel(ctx, game) {
  ctx.fillStyle = "#0d1b2e";
  ctx.fillRect(PX, 0, W - PX, H);
  ctx.fillStyle = "#12263f";
  ctx.fillRect(PX, 0, 3, H);
  text(ctx, "📒 CATCH LOG", PX + 20, 34, 21, "#ffd75e", "left", 900);
  text(ctx, `Day ${game.day} worth: ${game.dayWorth} coins`, PX + 20, 64, 16, "#bfe8ff");
  text(ctx, game.bestKg > 0
    ? `Best: ${game.bestName} ${game.bestKg.toFixed(1)} kg`
    : "Best: — nothing yet —", PX + 20, 88, 15, "#9fb8d0");
  let y = 122;
  if (game.log.length === 0) {
    text(ctx, "No fish yet today.", PX + 20, y, 15, "#7d95ad");
    text(ctx, "Cast, wait for the dip,", PX + 20, y + 24, 15, "#7d95ad");
    text(ctx, "strike, then reel smart.", PX + 20, y + 48, 15, "#7d95ad");
    y += 86;
  }
  for (const entry of game.log.slice(0, 8)) {
    ctx.fillStyle = "rgba(255,255,255,0.055)";
    roundRect(ctx, PX + 14, y - 17, W - PX - 28, 38, 9); ctx.fill();
    drawFish(ctx, PX + 44, y + 2, 0.52, SPECIES.find((s) => s.name === entry.name) || SPECIES[0], 1, 1.2);
    text(ctx, entry.name.length > 13 ? entry.name.replace("Golden ", "") : entry.name, PX + 78, y - 6, 15.5, entry.rarity === "legendary" ? "#ffd75e" : entry.rarity === "rare" ? "#c792ea" : "#eaf4ff", "left", 800);
    text(ctx, `${entry.kg.toFixed(1)} kg${entry.perfect ? "  ★perfect" : ""}`, PX + 78, y + 12, 12.5, "#9fb8d0");
    text(ctx, `+${entry.value}`, W - 24, y + 2, 16, "#ffd75e", "right", 900);
    y += 46;
  }
  // species checklist
  const listY = 548;
  text(ctx, `SPECIES  ${game.speciesSeen.size}/${SPECIES.length}`, PX + 20, listY, 15, "#ffd75e", "left", 900);
  SPECIES.forEach((sp, i) => {
    const cx = PX + 20 + (i % 4) * 62, cy = listY + 34 + Math.floor(i / 4) * 52;
    const seen = game.speciesSeen.has(sp.id);
    ctx.fillStyle = seen ? "rgba(255,215,94,0.16)" : "rgba(255,255,255,0.045)";
    roundRect(ctx, cx - 8, cy - 20, 58, 46, 9); ctx.fill();
    drawFish(ctx, cx + 21, cy - 2, 0.44, sp, 1, 0.8, seen ? 1 : 0.28);
    text(ctx, seen ? sp.name.split(" ").pop() : "???", cx + 21, cy + 17, 10.5, seen ? "#eaf4ff" : "#5f7488", "center", 700);
  });
  // gear strip + shop button
  text(ctx, "GEAR", PX + 20, 692, 15, "#ffd75e", "left", 900);
  GEAR.forEach((gear, i) => {
    const x = PX + 20 + i * 62;
    text(ctx, gear.icon, x + 18, 716, 19, "#fff", "center");
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < game.gear[gear.id] ? "#ffd75e" : "#2a3f5c";
      ctx.beginPath(); ctx.arc(x + 8 + p * 13, 738, 4.4, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.fillStyle = "#f2b138";
  roundRect(ctx, PX + 16, 752, W - PX - 32, 38, 11); ctx.fill();
  text(ctx, "🛒  SHOP  (B)", PX + (W - PX) / 2, 771, 17, "#4a2a00", "center", 900);
}

function drawShop(ctx, game) {
  ctx.fillStyle = "rgba(4,10,20,0.62)";
  ctx.fillRect(0, 0, PX, H);
  const x = 196, y = 92, w = 620, h = 616;
  ctx.fillStyle = "#10233c";
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = "#f2b138"; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, "🛒  LANTERN STALL — SHOP", x + 28, y + 38, 27, "#ffd75e", "left", 900);
  text(ctx, `🪙 ${game.coins} coins`, x + w - 28, y + 38, 21, "#ffd75e", "right", 900);
  text(ctx, "The day timer pauses while you shop. Click a row, or press 1–8. B / Esc closes.", x + 28, y + 70, 14.5, "#9fb8d0");
  let rowY = y + 104;
  GEAR.forEach((gear, i) => {
    const level = game.gear[gear.id];
    const maxed = level >= 3;
    const price = maxed ? null : gear.prices[level];
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    roundRect(ctx, x + 24, rowY - 30, w - 48, 66, 12); ctx.fill();
    text(ctx, `${i + 1}`, x + 48, rowY + 2, 19, "#ffd75e", "center", 900);
    text(ctx, gear.icon, x + 88, rowY + 2, 27, "#fff", "center");
    text(ctx, maxed ? gear.levels[3] : `${gear.levels[level]}  →  ${gear.levels[level + 1]}`, x + 122, rowY - 10, 19, "#fff", "left", 850);
    text(ctx, gear.note, x + 122, rowY + 15, 14, "#9fb8d0");
    text(ctx, maxed ? "MAX" : `🪙 ${price}`, x + w - 48, rowY + 2, 19, maxed ? "#7ee787" : game.coins >= price ? "#ffd75e" : "#ff8a7a", "right", 900);
    rowY += 70;
  });
  BAITS.slice(1).forEach((bait, i) => {
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    roundRect(ctx, x + 24, rowY - 30, w - 48, 66, 12); ctx.fill();
    text(ctx, `${i + 5}`, x + 48, rowY + 2, 19, "#ffd75e", "center", 900);
    text(ctx, "🪱", x + 88, rowY + 2, 25, "#fff", "center");
    text(ctx, `3× ${bait.name}  (have ${game.baitStock[bait.id]})`, x + 122, rowY - 10, 19, "#fff", "left", 850);
    text(ctx, bait.note, x + 122, rowY + 15, 14, "#9fb8d0");
    text(ctx, `🪙 ${bait.price * 3}`, x + w - 48, rowY + 2, 19, game.coins >= bait.price * 3 ? "#ffd75e" : "#ff8a7a", "right", 900);
    rowY += 70;
  });
  if (game.shopMsg) text(ctx, game.shopMsg, x + w / 2, y + h - 26, 16.5, "#7ee787", "center", 800);
}

function drawCaughtCard(ctx, game) {
  if (game.phase !== "caught" || !game.lastCatch) return;
  const c = game.lastCatch;
  const x = 332, y = 150, w = 430, h = 210;
  ctx.fillStyle = "rgba(8,20,36,0.88)";
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = c.species.rarity === "legendary" ? "#ffd75e" : "#7ee787";
  ctx.lineWidth = 3.4; ctx.stroke();
  text(ctx, c.species.rarity === "legendary" ? "★ LEGENDARY CATCH! ★" : "CAUGHT!", x + w / 2, y + 34, 27, "#ffd75e", "center", 900);
  drawFish(ctx, x + w / 2, y + 96, 1.65 + c.big * 0.7, c.species, 1, game.time * 5);
  text(ctx, `${c.species.name} — ${c.kg.toFixed(2)} kg`, x + w / 2, y + 152, 23, "#fff", "center", 900);
  text(ctx, c.bonus > 0 ? `Sold for ${c.total} coins (perfect strike +${c.bonus})` : `Sold for ${c.total} coins`,
    x + w / 2, y + 182, 16.5, "#bfe8ff", "center", 700);
}

function drawTitle(ctx, game) {
  ctx.fillStyle = "rgba(6,12,26,0.45)";
  ctx.fillRect(0, 0, PX, H);
  const x = 176, y = 128, w = 660, h = 470;
  ctx.fillStyle = "rgba(10,24,44,0.92)";
  roundRect(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = "#f2b138"; ctx.lineWidth = 3.4; ctx.stroke();
  text(ctx, "🏮 LANTERN LAKE 🏮", x + w / 2, y + 58, 46, "#ffd75e", "center", 900);
  text(ctx, "Dusk fishing at the kampung lake — one evening, one rod, eight species.", x + w / 2, y + 102, 17.5, "#cfe4f7", "center", 700);
  drawFish(ctx, x + 170, y + 168, 1.5, SPECIES[6], 1, game.time * 3);
  drawFish(ctx, x + 490, y + 168, 1.35, SPECIES[7], -1, game.time * 3 + 2);
  const lines = [
    "🎯  Move the mouse to aim. HOLD Space / mouse to charge the cast, release to throw.",
    "👀  Nibbles are lies. Strike ONLY on the big dip — fast strikes earn a perfect bonus.",
    "🌀  Hold to reel. When the fish RUNS, release or the line snaps. Slack loses it too.",
    "📍  1/2/3 change spot · Q/E change bait · B opens the shop · P pause · M mute.",
    "🪙  Sell every catch, upgrade rod / reel / line / lantern, chase the Golden Arowana.",
  ];
  lines.forEach((line, i) => text(ctx, line, x + 44, y + 238 + i * 36, 16.5, "#eaf4ff", "left", 650));
  const pulse = 1 + Math.sin(game.time * 4) * 0.03;
  ctx.save();
  ctx.translate(x + w / 2, y + h - 46);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = "#f2b138";
  roundRect(ctx, -190, -26, 380, 52, 14); ctx.fill();
  text(ctx, "▶  CLICK OR PRESS SPACE TO FISH", 0, 1, 19, "#4a2a00", "center", 900);
  ctx.restore();
}

function drawSummary(ctx, game) {
  ctx.fillStyle = "rgba(4,10,20,0.66)";
  ctx.fillRect(0, 0, PX, H);
  const x = 216, y = 96, w = 580, h = 590;
  ctx.fillStyle = "#10233c";
  roundRect(ctx, x, y, w, h, 20); ctx.fill();
  ctx.strokeStyle = "#f2b138"; ctx.lineWidth = 3.2; ctx.stroke();
  text(ctx, `🌙 DAY ${game.day} — WHAT IT WAS WORTH`, x + w / 2, y + 44, 28, "#ffd75e", "center", 900);
  text(ctx, gradeFor(game), x + w / 2, y + 84, 21, "#7ee787", "center", 900);
  const rows = [
    ["Fish caught", `${game.caughtCount}`],
    ["Day's worth (sold)", `${game.dayWorth} coins`],
    ["Best catch", game.bestKg ? `${game.bestName} · ${game.bestKg.toFixed(2)} kg` : "—"],
    ["Species found", `${game.speciesSeen.size} / ${SPECIES.length}`],
    ["Coins in pocket", `${game.coins}`],
    ["Score", `${game.score}`],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 138 + i * 42;
    ctx.fillStyle = "rgba(255,255,255,0.055)";
    roundRect(ctx, x + 34, ry - 18, w - 68, 36, 9); ctx.fill();
    text(ctx, label, x + 52, ry, 17, "#cfe4f7");
    text(ctx, value, x + w - 52, ry, 17, "#fff", "right", 900);
  });
  let ly = y + 408;
  text(ctx, "Today's log:", x + 40, ly, 16, "#ffd75e", "left", 900);
  ly += 28;
  for (const entry of game.log.slice(0, 4)) {
    text(ctx, `🐟 ${entry.name}  ${entry.kg.toFixed(1)} kg`, x + 52, ly, 15.5, "#eaf4ff");
    text(ctx, `+${entry.value}`, x + w - 52, ly, 15.5, "#ffd75e", "right", 900);
    ly += 26;
  }
  if (game.log.length === 0) text(ctx, "Empty creel. The lanterns forgive you.", x + 52, ly, 15.5, "#9fb8d0");
  ctx.fillStyle = "#f2b138";
  roundRect(ctx, x + w / 2 - 200, y + h - 64, 400, 48, 13); ctx.fill();
  text(ctx, `▶  START DAY ${game.day + 1} (gear & coins carry over)`, x + w / 2, y + h - 39, 16.5, "#4a2a00", "center", 900);
}

export function draw(ctx, game) {
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake * 14, (Math.random() - 0.5) * game.shake * 10);
  }
  drawSky(ctx, game);
  drawWater(ctx, game);
  // ambient fish shadows under the surface
  for (const sh of game.shadows) {
    drawFish(ctx, sh.x, sh.y + Math.sin(sh.p) * 6, sh.size, sh.species, sh.dir, sh.p, 0.5);
  }
  // the interested / hooked fish, big and clear
  if (game.fish && ["wait", "bite", "fight"].includes(game.phase)) {
    const f = game.fish;
    const dir = game.phase === "fight" ? (game.surging ? 1 : -1) : (f.x < game.bobber.x ? 1 : -1);
    const size = 1.05 + f.big * 0.85;
    if (game.phase === "fight" && game.surging) {
      ctx.strokeStyle = "rgba(255,107,94,0.75)";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(f.x, f.y, 74 * size, 40 * size, 0, 0, Math.PI * 2); ctx.stroke();
    }
    drawFish(ctx, f.x, f.y, size, f.species, dir, game.time * (game.phase === "fight" ? 9 : 4) + f.p);
    if (game.phase === "fight") {
      const label = `${f.species.name} ${f.kg.toFixed(1)}kg`;
      ctx.fillStyle = "rgba(8,16,30,0.78)";
      roundRect(ctx, f.x - 92, f.y - 52 * size - 15, 184, 30, 10); ctx.fill();
      text(ctx, label, f.x, f.y - 52 * size, 16, "#fff", "center", 900);
    }
  }
  const tip = drawDockAndAngler(ctx, game);
  drawLineAndBobber(ctx, game, tip);
  ctx.restore();

  drawTopBar(ctx, game);
  drawFightHud(ctx, game);
  drawPanel(ctx, game);
  // hint / message bar
  if (game.screen === "play" && !game.shopOpen) {
    const hint = game.phase === "aim" ? "Aim with mouse · HOLD Space/click to charge cast"
      : game.phase === "charge" ? "Release in the green zone for a long cast!"
      : game.phase === "wait" ? "Wait… nibbles are lies. Strike on the BIG dip."
      : game.phase === "bite" ? "STRIKE NOW!"
      : game.phase === "fight" ? (game.surging ? "It runs — RELEASE!" : "Hold to reel · watch the tension!")
      : "";
    if (hint) {
      ctx.fillStyle = "rgba(8,16,30,0.78)";
      roundRect(ctx, 252, H - 54, 520, 40, 12); ctx.fill();
      text(ctx, hint, 512, H - 33, 17.5, game.phase === "bite" ? "#ffcf3f" : "#eaf4ff", "center", 850);
    }
  }
  if (game.messageT > 0 && game.message && game.screen === "play" && game.phase !== "fight") {
    ctx.fillStyle = "rgba(8,16,30,0.82)";
    const w = Math.min(760, 40 + game.message.length * 9.4);
    roundRect(ctx, PX / 2 - w / 2, 140, w, 42, 12); ctx.fill();
    text(ctx, game.message, PX / 2, 161, 17.5, "#ffe9b0", "center", 800);
  }
  for (const f of game.floaters) {
    text(ctx, f.text, f.x, f.y, 24, f.color, "center", 900);
  }
  if (game.shopOpen) drawShop(ctx, game);
  drawCaughtCard(ctx, game);
  if (game.screen === "title") drawTitle(ctx, game);
  if (game.screen === "summary") drawSummary(ctx, game);
  if (game.paused) {
    ctx.fillStyle = "rgba(4,10,20,0.6)";
    ctx.fillRect(0, 0, PX, H);
    text(ctx, "⏸ PAUSED — P to resume", PX / 2, H / 2, 36, "#fff", "center", 900);
  }
  if (game.help) {
    ctx.fillStyle = "rgba(8,18,34,0.94)";
    roundRect(ctx, 226, 170, 560, 420, 18); ctx.fill();
    ctx.strokeStyle = "#57b8e8"; ctx.lineWidth = 2.6; ctx.stroke();
    text(ctx, "HOW TO FISH", 506, 212, 28, "#ffd75e", "center", 900);
    const lines = [
      "Mouse aims · hold Space/click charges · release casts.",
      "Green power zone = longest cast, deeper fish.",
      "Nibbles dip a little. The real bite dips BIG + STRIKE!",
      "Strike fast for a perfect bonus (+50% value).",
      "Fight: hold to reel, release while it surges (red).",
      "Tension in the red zone snaps the line.",
      "Too much slack (3.4 s) and it shakes free.",
      "1/2/3 spot · Q/E bait · B shop · P pause · M mute · H help.",
      "Rare fish: deep spots, glow lure, bright lantern, late dusk.",
    ];
    lines.forEach((l, i) => text(ctx, l, 506, 258 + i * 36, 17, "#eaf4ff", "center", 650));
  }
}
