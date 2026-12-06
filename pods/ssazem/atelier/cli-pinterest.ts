// Usage :
//   npm run pinterest -- "lone hiker foggy mountain" [--max 40]
//   npm run pinterest -- --garder <id ou 8 premiers caractères> <nom>
//
// Les photos de Pinterest (accord d'Adrien du 30/11 : « la banque de l'OS,
// voire même surtout Pinterest »), toujours SANS IA : de vraies photos, prises
// telles quelles, jamais générées ni nettoyées par un modèle.
// - La recherche relève les épingles par Apify (epctex~pinterest-scraper,
//   ~0,002 $ la recherche, compté dans le budget Apify de 1 $ par semaine
//   glissante, donnees/depenses_apify.json) et en fait une planche
//   sortie/pinterest/<mots>.jpg à REGARDER : chaque case porte son id et la
//   taille de l'original.
// - `--garder` télécharge l'original choisi dans images/pinterest/<nom>.jpg
//   (sans métadonnées) et note sa provenance (l'épingle) dans
//   images/pinterest/index.json : recopie-la dans `pinterest` du post.
// Comme pour ses photos : jamais une célébrité, un personnage, une marque
// lisible, un visage mis en avant, ni une image qui porte déjà du texte ou un
// filigrane. 600 px de large au moins (la carte fait 1043 px).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { planche } from "./planche.ts";
import { RACINE } from "./slides.ts";

const API = "https://api.apify.com/v2";
const ACTEUR = "epctex~pinterest-scraper";
const BUDGET_SEMAINE = 1.0;
const JOURNAL = join(RACINE, "donnees", "depenses_apify.json");
const LARGEUR_MIN = 600;

type Epingle = { id: string; pin: string; image: string; largeur: number; hauteur: number; vignette: string; description: string; recherche: string };

const args = process.argv.slice(2);
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const dossier = join(RACINE, "donnees", "pinterest");
mkdirSync(dossier, { recursive: true });

if (args[0] === "--garder") {
  const [, cle, nom] = args;
  if (!cle || !nom || !/^[a-z0-9-]{2,50}$/.test(nom)) throw new Error("usage : pinterest --garder <id> <nom-en-minuscules>");
  const epingles = readdirSync(dossier)
    .filter((f) => f.endsWith(".json"))
    .flatMap((f) => JSON.parse(readFileSync(join(dossier, f), "utf8")) as Epingle[]);
  const e = epingles.find((x) => x.id === cle || x.id.startsWith(cle));
  if (!e) throw new Error(`${cle} : dans aucune recherche (donnees/pinterest/*.json)`);
  if (!/\.(jpe?g|png|webp)$/i.test(e.image)) throw new Error(`${e.id} : original en ${e.image.split(".").pop()} (illisible ici) : prends-en une autre`);
  if (e.largeur < LARGEUR_MIN) throw new Error(`${e.id} : ${e.largeur} px de large, ${LARGEUR_MIN} au moins`);
  const r = await fetch(e.image, { signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`${e.id} : HTTP ${r.status}`);
  const img = await loadImage(Buffer.from(await r.arrayBuffer()));
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = createCanvas(Math.round(img.width * k), Math.round(img.height * k));
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  mkdirSync(join(RACINE, "images", "pinterest"), { recursive: true });
  const f = join("images", "pinterest", `${nom}.jpg`);
  writeFileSync(join(RACINE, f), retirerMetadonnees(c.toBuffer("image/jpeg", 92)));
  const fichier = join(RACINE, "images", "pinterest", "index.json");
  const index = existsSync(fichier) ? (JSON.parse(readFileSync(fichier, "utf8")) as Record<string, { pin: string; image: string }>) : {};
  index[f] = { pin: e.pin, image: e.image };
  writeFileSync(fichier, JSON.stringify(index, null, 1) + "\n");
  console.log(`${f} ← ${e.pin} (${c.width} × ${c.height}) : ${e.description.slice(0, 80)}`);
  process.exit(0);
}

const cherche = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1].startsWith("--"))).join(" ").trim();
if (!cherche) throw new Error('usage : npm run pinterest -- "lone hiker foggy mountain" [--max 40] | --garder <id> <nom>');
const max = Number(opt("--max") ?? 40);

type Depense = { le: string; mode: string; usd: number; items: number };
const journal: Depense[] = existsSync(JOURNAL) ? JSON.parse(readFileSync(JOURNAL, "utf8")) : [];
const semaine = journal.filter((d) => Date.now() - Date.parse(d.le) < 7 * 86_400_000).reduce((s, d) => s + d.usd, 0);
if (semaine >= BUDGET_SEMAINE && !args.includes("--hors-budget")) {
  throw new Error(`budget Apify de la semaine atteint (${semaine.toFixed(2)} $ sur ${BUDGET_SEMAINE} $) : demande l'accord de l'humain, puis relance avec --hors-budget`);
}

async function appel<T>(url: string, corps?: unknown): Promise<T> {
  const r = await fetch(url, {
    method: corps === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json" },
    body: corps === undefined ? undefined : JSON.stringify(corps),
  });
  if (!r.ok) throw new Error(`Apify HTTP ${r.status} : ${(await r.text()).slice(0, 200)}`);
  return (await r.json()) as T;
}

type Run = { id: string; status: string; defaultDatasetId: string; usageTotalUsd?: number };
let run = (
  await appel<{ data: Run }>(`${API}/acts/${ACTEUR}/runs`, {
    startUrls: [`https://www.pinterest.com/search/pins/?q=${encodeURIComponent(cherche)}`],
    maxItems: max,
    endPage: 2,
    getDetails: false,
  })
).data;
const debut = Date.now();
while (["READY", "RUNNING"].includes(run.status)) {
  if (Date.now() - debut > 300_000) throw new Error(`run Apify ${run.id} toujours ${run.status} après 5 min`);
  await new Promise((r) => setTimeout(r, 5000));
  run = (await appel<{ data: Run }>(`${API}/actor-runs/${run.id}`)).data;
}
if (run.status !== "SUCCEEDED") throw new Error(`run Apify ${run.id} : ${run.status}`);

type Image = { width: number; height: number; url: string };
type Item = { type?: string; id?: string; url?: string; description?: string; grid_title?: string; images?: Record<string, Image> };
const items = await appel<Item[]>(`${API}/datasets/${run.defaultDatasetId}/items?clean=true`);
const usd = Number(run.usageTotalUsd ?? 0);
journal.push({ le: new Date().toISOString(), mode: "pinterest", usd, items: items.length });
writeFileSync(JOURNAL, JSON.stringify(journal, null, 1));

const epingles: Epingle[] = items
  .filter((i) => i.type === "pin" && i.id && i.images?.orig?.url)
  .map((i) => ({
    id: createHash("sha1").update(String(i.url ?? i.id)).digest("hex").slice(0, 10),
    pin: i.url ?? `https://www.pinterest.com/pin/${i.id}/`,
    image: i.images!.orig.url,
    largeur: i.images!.orig.width,
    hauteur: i.images!.orig.height,
    vignette: (i.images!["474x"] ?? i.images!["236x"] ?? i.images!.orig).url,
    description: `${i.grid_title ?? ""} ${i.description ?? ""}`.trim(),
    recherche: cherche,
  }));
const slug = cherche.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
writeFileSync(join(dossier, `${slug}.json`), JSON.stringify(epingles, null, 1));
mkdirSync(join(RACINE, "sortie", "pinterest"), { recursive: true });
const sortie = join("sortie", "pinterest", `${slug}.jpg`);
await planche(
  epingles.map((e) => ({ id: `pin_${e.id.slice(0, 24)}`, url: e.vignette, legende: `${e.id.slice(0, 8)} · ${e.largeur}×${e.hauteur}${e.largeur < LARGEUR_MIN ? " ✕" : ""}` })),
  join(RACINE, sortie),
  6,
  270,
  "contain",
);
console.log(`${epingles.length} épingles pour « ${cherche} » → ${sortie} (${usd.toFixed(3)} $ · semaine ${(semaine + usd).toFixed(2)} $ / ${BUDGET_SEMAINE} $)`);
for (const e of epingles) console.log(`  ${e.id.slice(0, 8)} ${e.largeur}×${e.hauteur}${e.largeur < LARGEUR_MIN ? " (trop petite)" : ""} ${e.description.slice(0, 70)}`);
