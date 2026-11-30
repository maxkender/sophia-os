#!/usr/bin/env node
// L'angle de placement de ton label, tel qu'Adrien et Max l'ont écrit dans
// l'OS (page du label, « Angles de placement »). À lancer depuis le dossier de
// ton podz, avant d'écrire : `node ../angle.mjs`. Le jeton vient de POD_JETON,
// le slug de ton podz de `atelier/api.ts` (ou en argument).
import { readFileSync } from "node:fs";

const URL_DEFAUT = "https://mbikecieskoobeizixig.supabase.co";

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

const jeton = process.env.POD_JETON;
if (!jeton) {
  console.error("POD_JETON manquant");
  process.exit(2);
}
const pod = slugDuPodz();
const r = await fetch(`${process.env.SUPABASE_URL ?? URL_DEFAUT}/functions/v1/pods`, {
  method: "POST",
  headers: { "content-type": "application/json", "x-pod-jeton": jeton },
  body: JSON.stringify({ pod, action: "angle" }),
});
const corps = await r.json().catch(() => ({ ok: false, error: `HTTP ${r.status}` }));
if (!corps.ok) {
  console.error(`angle indisponible (${corps.error ?? `HTTP ${r.status}`}) : fais comme s'il n'y avait pas d'angle, et dis-le dans ton compte rendu.`);
  process.exit(0);
}
if (!corps.angles?.length) {
  console.log(`${pod} : pas d'angle de placement pour ton label. Fais comme d'habitude.`);
  process.exit(0);
}
for (const a of corps.angles) {
  console.log(`— Angle de placement ${a.nom ?? a.application ?? ""} (mis à jour le ${String(a.maj ?? "").slice(0, 10)}) :`);
  console.log(a.texte.trim());
  console.log("");
}
