// main.ts — Lantern Deep hand-in program (Node 22, standard library).
// Copies game/ and screenshots/ from this repository to the output
// directory, then writes dossier.json with the kit's buildDossier
// under the scorer's caps, so the dossier the gate rebuilds matches
// byte for byte. MAKEFUN_OUTPUT_DIR stands in for /output locally.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// The gate's caps: text_max_bytes shapes the dossier bytes; the rest
// refuse locally what the scorer would refuse at grading.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, "game"), join(outputDir, "game"), { recursive: true });
if (existsSync(join(repoRoot, "screenshots"))) {
  cpSync(join(repoRoot, "screenshots"), join(outputDir, "screenshots"), { recursive: true });
}
writeFileSync(join(outputDir, "dossier.json"), buildDossier(outputDir, caps));
console.log("Lantern Deep: game/, screenshots/ and dossier.json written to " + outputDir);
