// Usage : npm run source -- <id de son post>
//
// Reprend SES slides d'un post (sans IA) : copie donnees/cache/tt_<post>_<n>.jpg
// (écrites par `npm run veille`, en taille réelle) dans
// images/source/<post>/<n>.jpg, au format de ses slides : 3:4, ramenées à
// 1080 × 1440 (ses posts font 1001 × 1334, 900 × 1200, 1080 × 1440 ou
// 1440 × 1920 : une simple mise à l'échelle), réencodées sans métadonnées.
// Seuls ses textes seront effacés et réécrits au rendu (zones du post, `npm run
// zones`). Le post doit être parmi les diaporamas relevés par la veille (sinon :
// `npm run veille -- --posts 120 --top 40`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, L, RACINE } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@petalsofemily/photo/<id>)");
const cache = join(RACINE, "donnees", "cache");
const fichiers = existsSync(cache) ? readdirSync(cache).filter((f) => f.startsWith(`tt_${id}_`)) : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide en cache ; lance \`npm run veille -- --posts 120 --top 40\` (le post doit être parmi ses diaporamas relevés)`);
const dossier = join(RACINE, "images", "source", id);
mkdirSync(dossier, { recursive: true });
const num = (f: string) => Number(f.match(/_(\d+)(\.\w+)?$/)?.[1]);
for (const f of fichiers.sort((a, b) => num(a) - num(b))) {
  const n = num(f);
  const img = await loadImage(readFileSync(join(cache, f)));
  if (Math.abs(img.width / img.height - L / H) > 0.01) {
    console.warn(`slide ${n} : ${img.width} × ${img.height}, pas son format 3:4 : ignorée`);
    continue;
  }
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, L, H);
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/source/${id}/${n}.jpg${img.width !== L ? ` (${img.width} × ${img.height} ramenée à ${L} × ${H})` : ""}`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/source/${id}/<n>.jpg (et regarde l'aperçu).`);
