// Usage : npm run source -- <id de son post>
//
// Reprend SES slides d'un post de @filbateman (sans IA) : copie
// donnees/cache/tt_<post>_<n>.jpg (écrites par `npm run veille`, en taille
// réelle) dans images/source/<post>/<n>.jpg, en 1080 × 1920 (9:16, le seul
// format de la banque de l'OS). Ses slides sont presque toutes en 3:4
// (2160 × 2880, 1320 × 1760) : recadrées au centre en 9:16 (un huitième coupé
// de chaque côté) ; ses textes larges y sont coupés sur la référence, le
// créateur a le texte entier à part. Réencodées sans métadonnées. Le post doit être parmi les
// diaporamas relevés par la veille (sinon : `npm run veille -- --top 40`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, L, RACINE } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@filbateman/photo/<id>)");
const cache = join(RACINE, "donnees", "cache");
const fichiers = existsSync(cache) ? readdirSync(cache).filter((f) => f.startsWith(`tt_${id}_`)) : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide en cache ; lance \`npm run veille -- --top 40\` (le post doit être parmi ses diaporamas relevés)`);
const dossier = join(RACINE, "images", "source", id);
mkdirSync(dossier, { recursive: true });
const num = (f: string) => Number(f.match(/_(\d+)(\.\w+)?$/)?.[1]);
for (const f of fichiers.sort((a, b) => num(a) - num(b))) {
  const n = num(f);
  const img = await loadImage(readFileSync(join(cache, f)));
  // Recadrage au centre en 9:16 (cover) : les côtés de ses slides 3:4 sont coupés.
  const k = Math.max(L / img.width, H / img.height);
  const sw = L / k, sh = H / k;
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, L, H);
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  const ratio = Math.abs(img.width / img.height - L / H) > 0.01 ? ` (${img.width} × ${img.height}, recadrée en 9:16)` : "";
  console.log(`images/source/${id}/${n}.jpg${ratio}`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/source/${id}/<n>.jpg (et regarde l'aperçu).`);
