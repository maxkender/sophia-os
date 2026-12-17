// Usage : npm run source -- <id de son post>
//
// Reprend SES slides d'un post (sans IA) : copie donnees/cache/tt_<post>_<n>.jpg
// (écrites par `npm run veille`, en taille réelle) dans
// images/source/<post>/<n>.jpg, à SON format (ses posts sont en 9:16, 1170 × 2080,
// ramenés à 1080 × 1920 ; une autre largeur y est ramenée par une simple mise
// à l'échelle), réencodées sans métadonnées. Seuls ses textes seront effacés et
// réécrits au rendu (les `blocs` du post, mesurés avec `npm run zones`). Le post
// doit être parmi les diaporamas relevés par la veille (sinon : `npm run veille
// -- --top 40`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, L, RACINE } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@ririlvrx/photo/<id>)");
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
  const hauteur = H;
  const c = createCanvas(L, hauteur);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingQuality = "high";
  if (Math.abs(r - 16 / 9) < 0.02) ctx.drawImage(img, 0, 0, L, hauteur);
  else {
    // Pas en 9:16 (ses captures de checklist iOS, ses photos) : posée au centre, comme TikTok
    // l'affiche, sur la couleur de son pourtour s'il est uni, sinon sur le noir de TikTok.
    const k = Math.min(L / img.width, H / img.height);
    const w = Math.round(img.width * k), h = Math.round(img.height * k);
    const t = createCanvas(img.width, img.height);
    const tc = t.getContext("2d");
    tc.drawImage(img, 0, 0);
    const d = tc.getImageData(0, 0, img.width, img.height).data;
    const pts: number[][] = [];
    for (let x = 0; x < img.width; x += 4) for (const y of [1, img.height - 2]) { const p = (y * img.width + x) * 4; pts.push([d[p], d[p + 1], d[p + 2]]); }
    for (let y = 0; y < img.height; y += 4) for (const x of [1, img.width - 2]) { const p = (y * img.width + x) * 4; pts.push([d[p], d[p + 1], d[p + 2]]); }
    const med = [0, 1, 2].map((i) => pts.map((v) => v[i]).sort((a, b) => a - b)[pts.length >> 1]);
    const uni = pts.filter((v) => Math.abs(v[0] - med[0]) + Math.abs(v[1] - med[1]) + Math.abs(v[2] - med[2]) < 30).length > pts.length * 0.95;
    ctx.fillStyle = uni ? `rgb(${med.join(",")})` : "#000000";
    ctx.fillRect(0, 0, L, H);
    ctx.drawImage(img, (L - w) / 2, (H - h) / 2, w, h);
    console.warn(`slide ${n} : ${img.width} × ${img.height}, pas en 9:16 : posée au centre sur ${uni ? `son pourtour rgb(${med.join(",")})` : "le noir de TikTok"}`);
  }
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/source/${id}/${n}.jpg (${L} × ${hauteur}${img.width !== L ? `, ramenée de ${img.width} × ${img.height}` : ""})`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/source/${id}/<n>.jpg (ses lignes de texte, leurs zones et leur couleur).`);
