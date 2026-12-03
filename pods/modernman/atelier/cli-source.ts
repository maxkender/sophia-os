// Usage : npm run source -- <id de leur post>
//
// Reprend SES slides d'un post (sans IA, comme les podz 40 à 56) : copie
// donnees/cache/tt_<post>_<n>.jpg (écrites par `npm run veille`, en taille
// réelle) dans images/source/<post>/<n>.jpg, ramenées à 1080 px de large en
// gardant leur format (leurs posts mêlent 3:4, 2:3 et 9:16 : une simple mise à
// l'échelle), réencodées sans métadonnées. Seuls leurs textes seront effacés et
// réécrits au rendu (zones du post, `npm run zones`), sur son papier recomposé
// (`npm run papier`), et un point Calyra ajouté au milieu. Le post doit être parmi les diaporamas relevés par la
// veille (sinon : `npm run veille -- --top 40`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { L, RACINE } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@<compte>/photo/<id>)");
const cache = join(RACINE, "donnees", "cache");
const fichiers = existsSync(cache) ? readdirSync(cache).filter((f) => f.startsWith(`tt_${id}_`)) : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide en cache ; lance \`npm run veille -- --top 40\` (le post doit être parmi ses diaporamas relevés)`);
const dossier = join(RACINE, "images", "source", id);
mkdirSync(dossier, { recursive: true });
const num = (f: string) => Number(f.match(/_(\d+)(\.\w+)?$/)?.[1]);
for (const f of fichiers.sort((a, b) => num(a) - num(b))) {
  const n = num(f);
  const img = await loadImage(readFileSync(join(cache, f)));
  const Hs = Math.round((img.height * L) / img.width);
  const c = createCanvas(L, Hs);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, L, Hs);
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/source/${id}/${n}.jpg${img.width !== L ? ` (${img.width} × ${img.height} ramenée à ${L} × ${Hs})` : ""}`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/source/${id}/<n>.jpg (et regarde l'aperçu).`);
