// Usage : npm run source -- <id de son post>
//
// Reprend SES slides d'un post (sans IA, comme les podz 40 à 42 : « l'idée est
// de scrape ») : copie donnees/cache/tt_<post>_<n>.jpg (écrites par `npm run
// veille`, en taille réelle) dans images/source/<post>/<n>.jpg, en 1080 × 1920 :
// - une slide en 9:16 (sa couverture, 1080 × 1900) est mise à l'échelle et
//   recadrée au centre ;
// - une illustration d'exercice (720 × 682, 1080 × 1018…, sur fond blanc) est
//   posée au centre d'une page blanche, à 1080 de large ;
// réencodées sans métadonnées. Seuls ses textes seront effacés et réécrits au
// rendu (zones du post, `npm run zones`). Le post doit être parmi les
// diaporamas relevés par la veille (sinon : `npm run veille -- --top 40`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, L, RACINE } from "./slides.ts";

const id = process.argv[2];
if (!id || !/^\d{15,22}$/.test(id)) throw new Error("usage : npm run source -- <id de son post> (les chiffres de https://www.tiktok.com/@patricia_iz1/photo/<id>)");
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
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, L, H);
  let note: string;
  if (Math.abs(img.width / img.height - L / H) < 0.03) {
    // 9:16 : à l'échelle de la hauteur, recadrée au centre.
    const k = Math.max(L / img.width, H / img.height);
    const w = img.width * k, h = img.height * k;
    ctx.drawImage(img, (L - w) / 2, (H - h) / 2, w, h);
    note = "en 9:16";
  } else {
    // Une illustration : à 1080 de large (ou à la hauteur si elle est plus haute), au centre d'une page
    // de la couleur de son fond. Ses bords sont rognés tant qu'ils s'écartent de ce fond (ses captures
    // ont souvent un filet ou un dégradé gris en haut et en bas), 3 px au moins, 40 au plus.
    const t = createCanvas(img.width, img.height);
    const tc = t.getContext("2d");
    tc.drawImage(img, 0, 0);
    const d = tc.getImageData(0, 0, img.width, img.height).data;
    const px = (x: number, y: number) => (d[(y * img.width + x) * 4] + d[(y * img.width + x) * 4 + 1] + d[(y * img.width + x) * 4 + 2]) / 3;
    const fondV = [px(30, 30), px(img.width - 31, 30), px(30, img.height - 31), px(img.width - 31, img.height - 31)].sort((a, b) => a - b)[2];
    // La médiane d'une rangée (ou d'une colonne) : un pied ou une main qui touche le bord ne compte pas.
    const med = (v: number[]) => v.sort((a, b) => a - b)[Math.floor(v.length / 2)];
    const rangee = (y: number) => med(Array.from({ length: img.width }, (_, x) => px(x, y)));
    const colonne = (x: number) => med(Array.from({ length: img.height }, (_, y) => px(x, y)));
    let haut = 3, bas = 3, gauche = 3, droite = 3;
    while (haut < 40 && Math.abs(rangee(haut) - fondV) > 2.5) haut++;
    while (bas < 40 && Math.abs(rangee(img.height - 1 - bas) - fondV) > 2.5) bas++;
    while (gauche < 40 && Math.abs(colonne(gauche) - fondV) > 2.5) gauche++;
    while (droite < 40 && Math.abs(colonne(img.width - 1 - droite) - fondV) > 2.5) droite++;
    const f = Math.round(fondV);
    ctx.fillStyle = `rgb(${f},${f},${f})`;
    ctx.fillRect(0, 0, L, H);
    const iw = img.width - gauche - droite, ih = img.height - haut - bas;
    const k = Math.min(L / iw, (H * 0.8) / ih);
    const w = iw * k, h = ih * k;
    ctx.drawImage(img, gauche, haut, iw, ih, (L - w) / 2, (H - h) / 2, w, h);
    note = `illustration ${img.width} × ${img.height}, posée en ${Math.round(w)} × ${Math.round(h)} au centre`;
  }
  writeFileSync(join(dossier, `${n}.jpg`), retirerMetadonnees(c.toBuffer("image/jpeg", 95)));
  console.log(`images/source/${id}/${n}.jpg (${note})`);
}
console.log(`\nPuis, pour chaque slide : npm run zones -- images/source/${id}/<n>.jpg (et regarde l'aperçu).`);
