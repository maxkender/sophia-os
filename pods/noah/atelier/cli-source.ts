// Usage : npm run source -- <id de son post>
//
// Reprend SES slides d'un post (sans IA, comme le podz 40 : « l'idée est de
// scrape », Adrien, 30/11) : copie donnees/cache/tt_<post>_<n>.jpg (écrites par
// `npm run veille`, en taille réelle) dans images/source/<post>/<n>.jpg, au
// format de ses slides (1080 × 1350 ; ses posts en 1116 × 1396, même 4:5, y
// sont ramenés par une simple mise à l’échelle ; ses posts en 3:4 sont ramenés
// à 1350 px de haut et centrés sur son fond blanc), réencodées sans métadonnées.
// Seuls ses textes seront effacés et réécrits au rendu (zones du post, `npm run
// zones`). Le post doit être parmi les diaporamas relevés par la veille (sinon :
// `npm run veille -- --top 40`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, L, RACINE } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@noah.growth/photo/<id>)");
const cache = join(RACINE, "donnees", "cache");
const fichiers = existsSync(cache) ? readdirSync(cache).filter((f) => f.startsWith(`tt_${id}_`)) : [];
if (!fichiers.length) throw new Error(`${id} : aucune slide en cache ; lance \`npm run veille -- --top 40\` (le post doit être parmi ses diaporamas relevés)`);
const dossier = join(RACINE, "images", "source", id);
mkdirSync(dossier, { recursive: true });
const num = (f: string) => Number(f.match(/_(\d+)(\.\w+)?$/)?.[1]);
for (const f of fichiers.sort((a, b) => num(a) - num(b))) {
  const n = num(f);
  const img = await loadImage(readFileSync(join(cache, f)));
  const r = img.width / img.height;
  // 4:5 : mise à l'échelle simple. 3:4 (ses posts en 1200 × 1600, 15/12) : ramené à
  // 1350 px de haut et posé au centre de son fond blanc (deux bandes blanches de
  // 34 px, sans rien couper ni redessiner).
  const quatreCinq = Math.abs(r - L / H) <= 0.01;
  const troisQuatre = Math.abs(r - 3 / 4) <= 0.01;
  if (!quatreCinq && !troisQuatre) {
    console.warn(`slide ${n} : ${img.width} × ${img.height}, ni 4:5 ni 3:4 : ignorée`);
    continue;
  }
  const c = createCanvas(L, H);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  if (quatreCinq) ctx.drawImage(img, 0, 0, L, H);
  else {
    const l = Math.round(H * r);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, L, H);
    ctx.drawImage(img, Math.round((L - l) / 2), 0, l, H);
  }
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/source/${id}/${n}.jpg${img.width !== L ? ` (${img.width} × ${img.height} ramenée à ${L} × ${H})` : ""}`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/source/${id}/<n>.jpg (et regarde l'aperçu).`);
