// Usage : npm run source -- <id de son post>
//
// Reprend SES slides d'un post (sans IA) : copie donnees/cache/tt_<post>_<n>.jpg
// (écrites par `npm run veille`, en taille réelle) dans
// images/source/<post>/<n>.jpg, à SON format (ses posts sont en 4:5, 1080 × 1350,
// ou en 9:16, 1080 × 1920 ; une autre largeur y est ramenée par une simple mise
// à l'échelle), réencodées sans métadonnées. Seuls ses textes seront effacés et
// réécrits au rendu (les `blocs` du post, mesurés avec `npm run zones`). Le post
// doit être parmi les diaporamas relevés par la veille (sinon : `npm run veille
// -- --top 40`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { L, RACINE } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@typisktadhd/photo/<id>)");
const cache = join(RACINE, "donnees", "cache");
const fichiers = existsSync(cache) ? readdirSync(cache).filter((f) => f.startsWith(`tt_${id}_`)) : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide en cache ; lance \`npm run veille -- --top 40\` (le post doit être parmi ses diaporamas relevés)`);
const dossier = join(RACINE, "images", "source", id);
mkdirSync(dossier, { recursive: true });
const num = (f: string) => Number(f.match(/_(\d+)(\.\w+)?$/)?.[1]);
for (const f of fichiers.sort((a, b) => num(a) - num(b))) {
  const n = num(f);
  const img = await loadImage(readFileSync(join(cache, f)));
  const r = img.height / img.width;
  const hauteur = Math.abs(r - 1.25) < 0.02 ? 1350 : Math.abs(r - 16 / 9) < 0.02 ? 1920 : 0;
  if (!hauteur) {
    console.warn(`slide ${n} : ${img.width} × ${img.height}, ni 4:5 ni 9:16 : ignorée`);
    continue;
  }
  const c = createCanvas(L, hauteur);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, L, hauteur);
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/source/${id}/${n}.jpg (${L} × ${hauteur}${img.width !== L ? `, ramenée de ${img.width} × ${img.height}` : ""})`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/source/${id}/<n>.jpg (ses lignes de texte, leurs zones et leur couleur).`);
