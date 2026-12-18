// Usage : npm run zones -- <slide> [<slide> ...]
//
// Mesure SES textes sur une de ses slides (sans IA) : son fond (la couleur de
// ses coins), puis chaque bande de lignes qui n'est pas son fond : son haut, son
// bas, ses bords gauche et droit, la couleur dominante de son encre. Ses
// personnages sont des bandes hautes (plus de 200 px) : marquées « dessin ».
// Pour un bloc du post : `zone` = la bande élargie de 6 px (sans toucher un
// dessin), `base` = le bas d'une ligne sans jambage bas (sinon bas − 0,21 ×
// taille), `cx` = le milieu de ses bords, `couleur` = son encre.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { join } from "node:path";
import { RACINE } from "./slides.ts";

const fichiers = process.argv.slice(2);
if (!fichiers.length) throw new Error("usage : npm run zones -- images/source/<post>/<n>.jpg [...]");
const hex = (v: number[]) => `#${v.map((n) => Math.round(n).toString(16).padStart(2, "0")).join("")}`;
for (const f of fichiers) {
  const img = await loadImage(join(RACINE, f));
  const c = createCanvas(img.width, img.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, img.width, img.height).data;
  const px = (x: number, y: number) => {
    const p = (y * img.width + x) * 4;
    return [d[p], d[p + 1], d[p + 2]];
  };
  const fond = px(5, 5);
  const loin = (x: number, y: number) => {
    const v = px(x, y);
    return Math.abs(v[0] - fond[0]) + Math.abs(v[1] - fond[1]) + Math.abs(v[2] - fond[2]) > 60;
  };
  console.log(`\n${f} · ${img.width} × ${img.height} · fond ${hex(fond)}`);
  let debut = -1;
  const bandes: [number, number][] = [];
  for (let y = 0; y <= img.height; y++) {
    let n = 0;
    if (y < img.height) for (let x = 0; x < img.width; x += 2) if (loin(x, y)) n++;
    if (n > 2 && debut < 0) debut = y;
    if (n <= 2 && debut >= 0) {
      bandes.push([debut, y]);
      debut = -1;
    }
  }
  for (const [y0, y1] of bandes) {
    let gauche = img.width, droite = 0;
    const encre: number[][] = [];
    for (let y = y0; y < y1; y++)
      for (let x = 0; x < img.width; x++)
        if (loin(x, y)) {
          gauche = Math.min(gauche, x);
          droite = Math.max(droite, x);
          if (encre.length < 40000) encre.push(px(x, y));
        }
    const med = [0, 1, 2].map((k) => encre.map((e) => e[k]).sort((a, b) => a - b)[encre.length >> 1]);
    const h = y1 - y0;
    console.log(`  y ${y0}–${y1} (h ${h}) · x ${gauche}–${droite} (milieu ${Math.round((gauche + droite) / 2)}) · encre ${hex(med)}${h > 200 ? " · dessin" : ""}`);
  }
}
