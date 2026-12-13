// Lantern Lake — hand-in program for the make.fun best-fishing-game bounty.
// The game is "Lantern Lake — Dusk Fishing": cast, strike, reel, log, shop.
//
// Copies game/ and screenshots/ from this repository into the output
// directory (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes
// dossier.json with the kit's vendored buildDossier, under the caps the
// competition sets: 160 KiB of source text, up to 4 screenshots of at
// most 256 KiB, game/ within 993 entries and 48 MiB.
// Node standard library only; copy order is sorted for determinism.

import { copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR || "/output");

function copyTreeSorted(sourceDir, targetDir) {
  mkdirSync(targetDir, { recursive: true });
  const entries = readdirSync(sourceDir, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const source = join(sourceDir, entry.name);
    const target = join(targetDir, entry.name);
    if (entry.isDirectory()) copyTreeSorted(source, target);
    else if (entry.isFile()) copyFileSync(source, target);
  }
}

function countFiles(dir) {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) total += countFiles(join(dir, entry.name));
    else if (entry.isFile()) total += 1;
  }
  return total;
}

function main() {
  const gameDir = join(repoDir, "game");
  const screenshotsDir = join(repoDir, "screenshots");
  if (!existsSync(join(gameDir, "index.html"))) {
    throw new Error("game/index.html is missing — nothing to hand in");
  }
  if (!existsSync(screenshotsDir) || countFiles(screenshotsDir) === 0) {
    throw new Error("screenshots/ is empty — nothing to hand in");
  }
  mkdirSync(outputDir, { recursive: true });
  for (const name of ["game", "screenshots", "dossier.json"]) {
    rmSync(join(outputDir, name), { recursive: true, force: true });
  }
  copyTreeSorted(gameDir, join(outputDir, "game"));
  copyTreeSorted(screenshotsDir, join(outputDir, "screenshots"));
  const dossier = buildDossier(repoDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 256 * 1024 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  });
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log(
    `handed in ${countFiles(join(outputDir, "game"))} game files, ` +
    `${countFiles(join(outputDir, "screenshots"))} screenshots, ` +
    `dossier.json ${statSync(join(outputDir, "dossier.json")).size} bytes -> ${outputDir}`
  );
}

main();
