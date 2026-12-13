// main.ts — hands SOLARIUM in: copies game/ and screenshots/ from
// this repository to the output directory and writes dossier.json
// with the kit's buildDossier. Deterministic: two runs, same bytes.

import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(outputDir, { recursive: true });
for (const part of ["game", "screenshots"]) {
  const target = join(outputDir, part);
  rmSync(target, { recursive: true, force: true });
  cpSync(join(repoDir, part), target, { recursive: true });
}

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outputDir, "dossier.json"), dossier);
console.log("SOLARIUM dossier written to " + join(outputDir, "dossier.json") +
  " (" + dossier.length + " bytes)");
