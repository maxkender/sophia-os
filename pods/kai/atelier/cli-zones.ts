// Usage : npm run zones -- <images/source/<post>/<n>.jpg> [--sans-entete]
//
// Propose les zones de texte d'une de ses slides (repère 1440 × 1800), à
// recopier dans `zones` du post, puis à corriger à la main :
// - l'en-tête (« JAWLINE UPGRADE HABITS ») : le texte sombre ou rouge du haut ;
// - chaque pastille rouge (#A52934) : sa boîte, élargie de quelques pixels ;
// - sous chaque pastille, sa légende : la dernière bande de petit texte sombre
//   avant la pastille suivante (ou le trait, ou le bas de la slide).
// Écrit l'aperçu sortie/zones/<post>_<n>.jpg (les zones en couleur) : À
// REGARDER avec Read. La couverture, une case d'appli, un « LINK IN MY BIO »
// ou une marque sur un produit se mesurent sur l'aperçu, à la main.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { RACINE, SH, SW, type Zone } from "./slides.ts";

const args = process.argv.slice(2);
const f = args[0];
if (!f) throw new Error("usage : npm run zones -- images/source/<post>/<n>.jpg");
const img = await loadImage(join(RACINE, f));
if (img.width !== SW || img.height !== SH) throw new Error(`${f} : ${img.width} × ${img.height}, ses slides font ${SW} × ${SH}`);
const c = createCanvas(SW, SH);
const ctx = c.getContext("2d");
ctx.drawImage(img, 0, 0);
const d = ctx.getImageData(0, 0, SW, SH).data;
const rgb = (x: number, y: number) => {
  const i = (y * SW + x) * 4;
  return [d[i], d[i + 1], d[i + 2]];
};
const rouge = (x: number, y: number) => {
  const [r, g, b] = rgb(x, y);
  return r > 130 && r < 200 && g < 75 && b < 85;
};
const sombre = (x: number, y: number) => {
  const [r, g, b] = rgb(x, y);
  return r + g + b < 240;
};

// Les pastilles : composantes rouges (pas de 3 px), larges et basses.
const P = 3;
const vu = new Uint8Array((SW / P) * (SH / P));
const pastilles: Zone["box"][] = [];
for (let y = 0; y < SH; y += P)
  for (let x = 0; x < SW; x += P) {
    const k = (y / P) * (SW / P) + x / P;
    if (vu[k] || !rouge(x, y)) continue;
    let x0 = x, x1 = x, y0 = y, y1 = y, n = 0;
    const pile = [[x, y]];
    vu[k] = 1;
    while (pile.length) {
      const [px, py] = pile.pop()!;
      n++;
      x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      for (const [dx, dy] of [[P, 0], [-P, 0], [0, P], [0, -P]]) {
        const nx = px + dx, ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= SW || ny >= SH) continue;
        const kk = (ny / P) * (SW / P) + nx / P;
        if (vu[kk] || !rouge(nx, ny)) continue;
        vu[kk] = 1;
        pile.push([nx, ny]);
      }
    }
    const l = x1 - x0, h = y1 - y0;
    if (n > 800 && l > 2.5 * h && h > 35 && h < 140) pastilles.push([x0 - 12, y0 - 10, l + 24, h + 20]);
  }
pastilles.sort((a, b) => a[1] - b[1] || a[0] - b[0]);

// L'en-tête : les lignes avec du texte sombre ou rouge, au-dessus de la première pastille.
const zones: Zone[] = [];
const haut = pastilles.length ? pastilles[0][1] - 20 : 330;
if (!args.includes("--sans-entete")) {
  let y0 = -1, y1 = -1, x0 = SW, x1 = 0;
  for (let y = 60; y < haut; y++) {
    let n = 0;
    for (let x = 40; x < SW - 40; x += 2) if (sombre(x, y) || rouge(x, y)) { n++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
    if (n > 8) { if (y0 < 0) y0 = y; y1 = y; }
  }
  if (y0 >= 0) zones.push({ id: "t", type: "entete", box: [Math.max(0, x0 - 60), y0 - 20, Math.min(SW, x1 + 60) - Math.max(0, x0 - 60), y1 - y0 + 44] });
}
// Chaque pastille et sa légende.
pastilles.forEach((p, i) => {
  zones.push({ id: `p${i + 1}`, type: "pastille", box: p });
  const col0 = Math.max(0, p[0] - 90), col1 = Math.min(SW, p[0] + p[2] + 90);
  const suivante = pastilles.find((q) => q[1] > p[1] + p[3] + 40 && q[0] < col1 && q[0] + q[2] > col0);
  const fin = suivante ? suivante[1] - 15 : SH - 10;
  const bandes: [number, number][] = [];
  let debut = -1;
  for (let y = p[1] + p[3] + 20; y < fin; y++) {
    let n = 0;
    for (let x = col0; x < col1; x += 2) if (sombre(x, y)) n++;
    const plein = n > 3 && n < (col1 - col0) / 2 * 0.9;
    if (plein && debut < 0) debut = y;
    if (!plein && debut >= 0) { bandes.push([debut, y]); debut = -1; }
  }
  if (debut >= 0) bandes.push([debut, fin]);
  // Du bas vers le haut : les petites bandes (lignes de texte) rapprochées.
  const texte: [number, number][] = [];
  for (const b of [...bandes].reverse()) {
    if (b[1] - b[0] > 70) break;
    if (texte.length && texte[0][0] - b[1] > 30) break;
    texte.unshift(b);
  }
  if (texte.length) zones.push({ id: `l${i + 1}`, type: "legende", box: [col0, texte[0][0] - 14, col1 - col0, texte.at(-1)![1] - texte[0][0] + 28] });
});

console.log(JSON.stringify(zones));
// L'aperçu : les zones en couleur.
const couleurs: Record<string, string> = { entete: "#00A0FF", pastille: "#00C060", legende: "#FF8C00" };
ctx.lineWidth = 5;
for (const z of zones) {
  ctx.strokeStyle = couleurs[z.type] ?? "#FF00FF";
  ctx.strokeRect(...z.box);
  ctx.fillStyle = ctx.strokeStyle;
  ctx.font = "bold 34px sans-serif";
  ctx.fillText(z.id, z.box[0] + 6, z.box[1] + 34);
}
const dossier = join(RACINE, "sortie", "zones");
mkdirSync(dossier, { recursive: true });
const sortie = join(dossier, `${basename(dirname(f))}_${basename(f)}`);
writeFileSync(sortie, c.toBuffer("image/jpeg", 80));
console.log(`aperçu : ${sortie.replace(RACINE + "/", "")}`);
