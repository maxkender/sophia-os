// Usage : npm run source -- <id de son post>
//
// Reprend SES slides d'un post (« l'idée est de scrape », Adrien, 30/11) :
// copie donnees/cache/tt_<post>_<n>.jpg (écrites par `npm run veille`, en
// taille réelle) dans images/source/<post>/<n>.jpg, et vérifie leur format
// (1440 × 1800, le sien). Sans IA : ses images restent au pixel près ; seuls
// ses textes seront effacés et réécrits au rendu (zones du post, `npm run zones`).
// Le post doit être parmi les diaporamas relevés par la veille (sinon : `npm run
// veille -- --top 40`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { RACINE, SH, SW } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@kai.maxed/photo/<id>)");
const cache = join(RACINE, "donnees", "cache");
const fichiers = existsSync(cache) ? readdirSync(cache).filter((f) => f.startsWith(`tt_${id}_`)) : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide en cache ; lance \`npm run veille -- --top 40\` (le post doit être parmi ses diaporamas relevés)`);
const dossier = join(RACINE, "images", "source", id);
mkdirSync(dossier, { recursive: true });
for (const f of fichiers.sort((a, b) => Number(a.match(/_(\d+)(\.\w+)?$/)?.[1]) - Number(b.match(/_(\d+)(\.\w+)?$/)?.[1]))) {
  const n = Number(f.match(/_(\d+)(\.\w+)?$/)?.[1]);
  const src = join(cache, f);
  const img = await loadImage(readFileSync(src));
  if (img.width === SW * 1.5 && img.height === SH * 1.5) {
    // Certains de ses posts sont exportés en 2160 × 2700 (« GOOD LOOKING ») : la même
    // slide, réduite exactement aux 2/3 (même cadrage, aucune retouche).
    const c = createCanvas(SW, SH);
    const ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, SW, SH);
    writeFileSync(join(dossier, `${n}.jpg`), c.toBuffer("image/jpeg", 95));
    console.log(`images/source/${id}/${n}.jpg (réduite de ${img.width} × ${img.height})`);
    continue;
  }
  if (img.width * 4 === img.height * 3) {
    // @toji.gym1 (compte modèle ajouté le 9/12) publie en 3:4 (960 × 1280) : la même slide,
    // mise à l'échelle sur 1440 de large (1440 × 1920), le repère de nos zones (aucune retouche).
    const h3 = (SW * 4) / 3;
    const c = createCanvas(SW, h3);
    const ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, SW, h3);
    writeFileSync(join(dossier, `${n}.jpg`), c.toBuffer("image/jpeg", 95));
    console.log(`images/source/${id}/${n}.jpg (3:4, mise à l'échelle de ${img.width} × ${img.height})`);
    continue;
  }
  if (img.width !== SW || img.height !== SH) {
    console.warn(`slide ${n} : ${img.width} × ${img.height}, pas son format ${SW} × ${SH} : ignorée`);
    continue;
  }
  copyFileSync(src, join(dossier, `${n}.jpg`));
  console.log(`images/source/${id}/${n}.jpg`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/source/${id}/<n>.jpg (et regarde l'aperçu).`);
