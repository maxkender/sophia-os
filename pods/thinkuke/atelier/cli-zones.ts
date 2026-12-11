// Usage : npm run zones -- images/source/<son post>/<n>.jpg [...]
//
// Mesure SES slides blanches (fond 255, 255, 255) : les bandes de son encre
// (lignes de texte) et ses photos, au pixel près, pour écrire les éléments du
// post (`titre`, `texte`, `photo`, `rangee`, `logo`) et le `centre` de la slide.
// - une bande de ~76 px de haut (avec jambages) ou ~60 (sans) : une ligne de
//   TITRE (82 px) ; ~45 ou ~36 px : une ligne de TEXTE (48,6 px) ; ~3 px : un
//   souligné seul ;
// - une boîte de plus de 120 px de haut et colorée : une PHOTO (à recopier
//   avec `photo` ou `rangee`) ou son icône d'appli (150 × 150 : la place du
//   logo d'Artura) ;
// - le centre : (haut de la première bande + bas de la dernière) / 2, en
//   prenant la ligne de base du dernier texte + 0,21 em s'il n'a pas de jambage.
// Affiche aussi, pour chaque ligne, sa ligne de base estimée (haut + 0,716 em).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { join } from "node:path";
import { RACINE } from "./slides.ts";

const fichiers = process.argv.slice(2);
if (!fichiers.length) throw new Error("usage : npm run zones -- images/source/<son post>/<n>.jpg [...]");

for (const f of fichiers) {
  const im = await loadImage(join(RACINE, f));
  const c = createCanvas(im.width, im.height);
  const g = c.getContext("2d");
  g.drawImage(im, 0, 0);
  const d = g.getImageData(0, 0, im.width, im.height).data;
  const W = im.width;
  type Bande = { y0: number; y1: number; x0: number; x1: number; couleur: number };
  const bandes: Bande[] = [];
  let cur: Bande | null = null;
  for (let y = 0; y < im.height; y++) {
    let x0 = W, x1 = -1, couleur = 0;
    for (let x = 0; x < W; x++) {
      const p = (y * W + x) * 4;
      if (d[p] < 200 || d[p + 1] < 200 || d[p + 2] < 200) {
        if (x < x0) x0 = x;
        x1 = x;
        couleur = Math.max(couleur, Math.max(d[p], d[p + 1], d[p + 2]) - Math.min(d[p], d[p + 1], d[p + 2]));
      }
    }
    if (x1 >= 0) {
      if (!cur) cur = { y0: y, y1: y, x0, x1, couleur };
      else Object.assign(cur, { y1: y, x0: Math.min(cur.x0, x0), x1: Math.max(cur.x1, x1), couleur: Math.max(cur.couleur, couleur) });
    } else if (cur) {
      bandes.push(cur);
      cur = null;
    }
  }
  if (cur) bandes.push(cur);
  console.log(`\n${f} (${im.width} × ${im.height}, coin ${d[0]},${d[1]},${d[2]})`);
  for (const b of bandes) {
    const h = b.y1 - b.y0 + 1;
    const genre = h > 120 ? (b.couleur > 40 ? "PHOTO ou icône" : "image") : h >= 55 ? "titre (82 px)" : h >= 30 ? "texte (48,6 px)" : h <= 4 ? "souligné" : "?";
    const base = genre.startsWith("titre") ? b.y0 + 0.716 * 82 : genre.startsWith("texte") ? b.y0 + 0.716 * 48.6 : null;
    console.log(`  y ${b.y0}-${b.y1} (h ${h}) · x ${b.x0}-${b.x1} (l ${b.x1 - b.x0 + 1}) · ${genre}${base ? ` · base ≈ ${base.toFixed(1)}` : ""}`);
  }
  if (bandes.length) console.log(`  centre (encre) ≈ ${((bandes[0].y0 + bandes[bandes.length - 1].y1) / 2).toFixed(1)}`);
}
