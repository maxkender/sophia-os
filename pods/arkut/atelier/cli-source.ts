// Usage : npm run source -- <id de son post>
//
// Reprend SES slides d'un post, sans IA : copie donnees/cache/tt_<post>_<n>.jpg
// (écrites par `npm run veille`, en taille réelle : 2160 × 3840) dans
// images/source/<post>/<n>.jpg, en 1080 × 1920, réencodées sans métadonnées.
// Le post doit être parmi les diaporamas relevés par la veille (sinon :
// `npm run veille -- --urls <lien du post>`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, L, PAYSAGE, RACINE } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@arkutstudios/photo/<id>)");
const cache = join(RACINE, "donnees", "cache");
const fichiers = existsSync(cache) ? readdirSync(cache).filter((f) => f.startsWith(`tt_${id}_`)) : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide en cache ; lance \`npm run veille -- --urls https://www.tiktok.com/@arkutstudios/photo/${id}\``);
const dossier = join(RACINE, "images", "source", id);
mkdirSync(dossier, { recursive: true });
const num = (f: string) => Number(f.match(/_(\d+)(\.\w+)?$/)?.[1]);
for (const f of fichiers.sort((a, b) => num(a) - num(b))) {
  const n = num(f);
  const img = await loadImage(readFileSync(join(cache, f)));
  // 9:16 (1080 × 1920) ou paysage 16:9 (1920 × 1080, @futureunreleased).
  const paysage = Math.abs(img.width / img.height - PAYSAGE.L / PAYSAGE.H) <= 0.03;
  if (!paysage && Math.abs(img.width / img.height - L / H) > 0.03) {
    console.warn(`slide ${n} : ${img.width} × ${img.height}, ni 9:16 ni 16:9 : ignorée`);
    continue;
  }
  const [w, h] = paysage ? [PAYSAGE.L, PAYSAGE.H] : [L, H];
  const c = createCanvas(w, h);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, w, h);
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/source/${id}/${n}.jpg`);
}
console.log(`\nPuis écris posts/ak-NNN.json (sur le modèle d'ak-001) et npm run fond / npm run rendu.`);
