// Usage : npm run source -- <id de son post>
//
// Reprend SES slides d'un post, sans IA : copie donnees/cache/tt_<post>_<n>.jpg
// (écrites par `npm run veille`, en taille réelle) dans images/source/<post>/<n>.jpg,
// ramenées à 1080 de large DANS LEUR FORMAT (ses posts sont en carré 1:1 ou en 9:16 :
// 1080 × 1080 ou 1080 × 1920), réencodées sans métadonnées. Toutes les slides d'un post
// ont le même format. Le post doit être parmi les diaporamas relevés par la veille
// (sinon : `npm run veille -- --urls <lien du post>`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { L, RACINE } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@muscusansmatos/photo/<id>)");
const cache = join(RACINE, "donnees", "cache");
const fichiers = existsSync(cache) ? readdirSync(cache).filter((f) => f.startsWith(`tt_${id}_`)) : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide en cache ; lance \`npm run veille -- --urls https://www.tiktok.com/@muscusansmatos/photo/${id}\``);
const dossier = join(RACINE, "images", "source", id);
mkdirSync(dossier, { recursive: true });
const num = (f: string) => Number(f.match(/_(\d+)(\.\w+)?$/)?.[1]);
let format = "";
for (const f of fichiers.sort((a, b) => num(a) - num(b))) {
  const n = num(f);
  const img = await loadImage(readFileSync(join(cache, f)));
  const h = Math.round((L * img.height) / img.width);
  if (format && format !== `${L} × ${h}`) console.warn(`slide ${n} : ${L} × ${h}, pas au format des autres (${format}) : à regarder`);
  format ||= `${L} × ${h}`;
  const c = createCanvas(L, h);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, L, h);
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/source/${id}/${n}.jpg (${L} × ${h})`);
}
console.log(`\nPuis écris posts/ms-NNN.json (sur le modèle de ms-001) et npm run fond / npm run rendu.`);
