#!/usr/bin/env node
// L'angle de placement de ton label, tel qu'Adrien et Max l'ont écrit dans
// l'OS (page du label, « Angles de placement »). À lancer depuis le dossier de
// ton podz, avant d'écrire : `node ../angle.mjs`. Il lit `pods/angles.json`,
// que le chef des podz recopie de l'OS chaque matin (repars de main à jour).
// Le slug de ton podz vient de `atelier/api.ts` (ou en argument).
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function slugDuPodz() {
  if (process.argv[2]) return process.argv[2];
  try {
    const api = readFileSync("atelier/api.ts", "utf8");
    const m = api.match(/export const POD\s*=\s*["']([^"']+)["']/);
    if (m) return m[1];
  } catch {
    // pas d'atelier ici
  }
  console.error("Lance-moi depuis le dossier de ton podz (pods/<podz>), ou donne le slug : node ../angle.mjs <slug>");
  process.exit(2);
}

const pod = slugDuPodz();
let fichier;
try {
  fichier = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "angles.json"), "utf8"));
} catch (e) {
  console.error(`angles.json illisible (${e instanceof Error ? e.message : String(e)}) : fais comme s'il n'y avait pas d'angle, et dis-le dans ton compte rendu.`);
  process.exit(0);
}
const angles = fichier.podz?.[pod] ?? [];
if (!angles.length) {
  console.log(`${pod} : pas d'angle de placement pour ton label (relevé du ${fichier.maj}). Fais comme d'habitude.`);
  process.exit(0);
}
for (const a of angles) {
  console.log(`— Angle de placement ${a.application} du label ${a.label} (écrit le ${a.maj}, relevé du ${fichier.maj}) :`);
  console.log(a.texte.trim());
  console.log("");
}
