// Usage : npm run source -- <id de son post>
//
// Reprend SES slides d'un post, sans IA : copie donnees/cache/tt_<post>_<n>.jpg
// (écrites par `npm run veille`, en taille réelle : 960 × 1280) dans
// images/source/<post>/<n>.jpg, en 1080 × 1440, réencodées sans métadonnées.
// Le post doit être parmi les diaporamas relevés par la veille (sinon :
// `npm run veille -- --urls <lien du post>`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { L, RACINE } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@<son compte>/photo/<id>)");
const cache = join(RACINE, "donnees", "cache");
const fichiers = existsSync(cache) ? readdirSync(cache).filter((f) => f.startsWith(`tt_${id}_`)) : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide en cache ; lance \`npm run veille -- --urls https://www.tiktok.com/@dailyfitfoodies/photo/${id}\``);
const dossier = join(RACINE, "images", "source", id);
mkdirSync(dossier, { recursive: true });
const num = (f: string) => Number(f.match(/_(\d+)(\.\w+)?$/)?.[1]);
for (const f of fichiers.sort((a, b) => num(a) - num(b))) {
  const n = num(f);
  const img = await loadImage(readFileSync(join(cache, f)));
  // Son format gardé (3:4 chez @dailyfitfoodies, carré ou 4:5 chez @fit.zone86), 1080 px de large.
  const h = Math.round((L * img.height) / img.width);
  const c = createCanvas(L, h);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, L, h);
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/source/${id}/${n}.jpg`);
}
console.log(`\nPuis écris posts/df-NNN.json (sur le modèle de df-001) et npm run fond / npm run rendu.`);
