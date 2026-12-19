// La boîte de l'agent des tribus (1139) : les commandes à faire avant leur
// échéance, par livré A, avec le dossier de l'atelier de son podz et la
// commande de livraison toute prête.
//
//   POD_JETON=… NODE_USE_ENV_PROXY=1 node pods/tribus/boite.mjs
//
// Le jeton (celui de l'agent, jamais celui d'un podz) vient de
// l'environnement : il ne s'écrit jamais dans un fichier (pods/TRANSFERT.md).
import { existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ICI = dirname(fileURLToPath(import.meta.url));
const RACINE = join(ICI, "..");
const URL_DEFAUT = "https://mbikecieskoobeizixig.supabase.co";

/** Le slug du podz d'un dossier, lu dans son atelier/api.ts (comme pods/manifestes.mjs). */
function slugDuPodz(dossier) {
  const api = join(RACINE, dossier, "atelier", "api.ts");
  if (!existsSync(api)) return null;
  const t = readFileSync(api, "utf8");
  return (t.match(/POD\s*=\s*["']([^"']+)/) ?? t.match(/pod:\s*["']([^"']+)/) ?? [])[1] ?? null;
}

function dossiersParSlug() {
  const m = new Map();
  for (const dossier of readdirSync(RACINE).sort()) {
    const slug = slugDuPodz(dossier);
    if (slug && !m.has(slug)) m.set(slug, dossier);
  }
  return m;
}

const jeton = process.env.POD_JETON;
if (!jeton) {
  console.error("POD_JETON manquant (le jeton de l'agent des tribus, passé dans la commande).");
  process.exit(1);
}
const r = await fetch(`${process.env.SUPABASE_URL ?? URL_DEFAUT}/functions/v1/pods`, {
  method: "POST",
  headers: { "content-type": "application/json", "x-pod-jeton": jeton },
  body: JSON.stringify({ action: "boite_tribus" }),
});
const rep = await r.json().catch(() => ({ ok: false, error: `HTTP ${r.status}` }));
if (!rep.ok) {
  console.error(`Boîte illisible : ${rep.error ?? `HTTP ${r.status}`}`);
  process.exit(1);
}

const dossiers = dossiersParSlug();
const commandes = (rep.commandes ?? []).map((c) => ({ ...c, dossier: dossiers.get(c.pod) ?? null }));
mkdirSync(join(ICI, "donnees"), { recursive: true });
writeFileSync(join(ICI, "donnees", "boite.json"), JSON.stringify(commandes, null, 2));

if (!commandes.length) {
  console.log("Boîte vide : aucune commande à faire avant son échéance.");
  process.exit(0);
}
console.log(`${commandes.length} livré(s) à compléter :\n`);
for (const c of commandes) {
  const echeance = new Date(c.echeance).toLocaleString("fr-FR", { timeZone: "Europe/Paris" });
  console.log(`• ${c.label} · ${c.titre ?? c.contenu_id} · ${c.vues ?? "?"} vues · pour le ${c.jour}, avant ${echeance}`);
  console.log(`  podz ${c.pod} → pods/${c.dossier ?? "?"} · post ${c.source_id ?? "?"} · langues ${c.langues.join(", ")} (${c.comptes} compte(s))`);
  if (c.en_attente) {
    console.log("  déjà déposé, attend la validation : ne pas refaire");
  } else if (!c.dossier || !c.source_id) {
    console.log("  BLOQUÉ : dossier de l'atelier ou id du post introuvable");
  } else {
    console.log(`  cd pods/${c.dossier} && POD_JETON=… npm run livrer -- ${c.source_id} --langues ${c.langues.join(",")} --complement`);
  }
  console.log("");
}
