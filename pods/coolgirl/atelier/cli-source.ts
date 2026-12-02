// Usage : npm run source -- <id de son post>
//
// Reprend SES slides d'un post (sans IA, comme le podz 40 : « l'idée est de
// scrape », Adrien, 30/11) : copie donnees/cache/tt_<post>_<n>.jpg (écrites par
// `npm run veille`, en taille réelle) dans images/source/<post>/<n>.jpg, en
// 1080 × 1350 (ses slides, en 4:5), réencodées sans métadonnées.
// Seuls ses textes seront effacés et réécrits au rendu (zones du post, `npm run
// zones`), et un de ses points devient le conseil Artura. Le post doit être parmi les diaporamas relevés par la veille (sinon :
// `npm run veille -- --top 40`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, L, RACINE } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@coolgirllegacy/photo/<id>)");
const cache = join(RACINE, "donnees", "cache");
const fichiers = existsSync(cache) ? readdirSync(cache).filter((f) => f.startsWith(`tt_${id}_`)) : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide en cache ; lance \`npm run veille -- --top 40\` (le post doit être parmi ses diaporamas relevés)`);
const dossier = join(RACINE, "images", "source", id);
mkdirSync(dossier, { recursive: true });
const num = (f: string) => Number(f.match(/_(\d+)(\.\w+)?$/)?.[1]);
for (const f of fichiers.sort((a, b) => num(a) - num(b))) {
  const n = num(f);
  const img = await loadImage(readFileSync(join(cache, f)));
  if (Math.abs(img.width / img.height - L / H) > 0.03) {
    console.warn(`slide ${n} : ${img.width} × ${img.height}, pas en 4:5 : ignorée`);
    continue;
  }
  // Quelques-unes font 1080 × 1330 : remplies sans déformer (rognées de quelques pixels sur les bords).
  const k = Math.max(L / img.width, H / img.height);
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, (L - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/source/${id}/${n}.jpg${img.width !== L ? ` (${img.width} × ${img.height} ramenée à ${L} × ${H})` : ""}`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/source/${id}/<n>.jpg (et regarde l'aperçu).`);
