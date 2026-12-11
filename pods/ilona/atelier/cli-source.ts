// Usage : npm run source -- <id de son post>
//
// Reprend SES slides d'un post (sans IA, comme le podz 40 : « l'idée est de
// scrape », Adrien, 30/11) : copie donnees/cache/tt_<post>_<n>.jpg (écrites par
// `npm run veille`, en taille réelle) dans images/source/<post>/<n>.jpg, en
// 1080 × 1920 (ses slides font 1080 × 1920, 1326 × 2360, 924 × 1640…, toutes
// en 9:16 : une simple mise à l'échelle), réencodées sans métadonnées.
// Seuls ses textes seront effacés et réécrits au rendu (zones du post, `npm run
// zones`) ; la page Calyra s'ajoute à la fin. Le post doit être parmi les
// diaporamas relevés par la veille (sinon : `npm run veille -- --top 40`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, L, RACINE } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@ilona.pdt/photo/<id>)");
const cache = join(RACINE, "donnees", "cache");
const fichiers = existsSync(cache) ? readdirSync(cache).filter((f) => f.startsWith(`tt_${id}_`)) : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide en cache ; lance \`npm run veille -- --top 40\` (le post doit être parmi ses diaporamas relevés)`);
const dossier = join(RACINE, "images", "source", id);
mkdirSync(dossier, { recursive: true });
const num = (f: string) => Number(f.match(/_(\d+)(\.\w+)?$/)?.[1]);
for (const f of fichiers.sort((a, b) => num(a) - num(b))) {
  const n = num(f);
  const img = await loadImage(readFileSync(join(cache, f)));
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  const pleine = Math.abs(img.width / img.height - L / H) <= 0.01;
  if (pleine) ctx.drawImage(img, 0, 0, L, H);
  else {
    // Une slide hors 9:16 (1206 × 1990…) : TikTok l'affiche à pleine largeur, centrée sur du noir (10/12).
    const e = Math.min(L / img.width, H / img.height);
    const l = Math.round(img.width * e), h = Math.round(img.height * e);
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, L, H);
    ctx.drawImage(img, Math.round((L - l) / 2), Math.round((H - h) / 2), l, h);
    console.log(`slide ${n} : ${img.width} × ${img.height}, hors 9:16 : posée à pleine largeur sur du noir, comme TikTok`);
  }
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/source/${id}/${n}.jpg${img.width !== L ? ` (${img.width} × ${img.height} ramenée à ${L} × ${H})` : ""}`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/source/${id}/<n>.jpg (et regarde l'aperçu).`);
