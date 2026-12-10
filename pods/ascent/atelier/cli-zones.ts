// Usage : npm run zones -- images/source/<post>/<n>.jpg
//
// Repère SON texte : chaque ligne de texte (les pixels bien plus sombres que
// son papier crème, ou bien plus clairs que son fond noir), regroupées en paragraphes (un
// écart plus grand que l'interligne). Imprime, pour la slide :
//   - les lignes (haut, bas, gauche, droite) ;
//   - le bloc proposé pour le post : `x`, `y` (haut de la première ligne),
//     `largeur` (la plus longue ligne + une marge), `pas` mesuré ;
//   - la zone `efface` : le cadre de tout son texte, élargi de 18 px.
// Écrit un aperçu (sortie/zones/<post>-<n>.jpg) : ses lignes en rouge, la zone
// `efface` en bleu. À REGARDER : sur une photo (sa couverture), c'est `npm run
// fond` qui efface.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { RACINE } from "./slides.ts";

type Ligne = { haut: number; bas: number; gauche: number; droite: number; n: number };

export async function lignesDe(chemin: string, seuil = 70): Promise<{ l: number; h: number; lignes: Ligne[] }> {
  const img = await loadImage(chemin);
  const c = createCanvas(img.width, img.height);
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  const d = ctx.getImageData(0, 0, img.width, img.height).data;
  const W = img.width;
  const H = img.height;
  // Son fond noir (médiane < 100) : son texte est clair, on le cherche plus clair que le fond.
  const echant: number[] = [];
  for (let i = 0; i < W * H; i += 37) echant.push(0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]);
  echant.sort((a, b) => a - b);
  const med = echant[echant.length >> 1];
  const estTexte = med < 100 ? (v: number) => v > med + 60 : (v: number) => v < seuil;
  const lignes: Ligne[] = [];
  let cur: Ligne | null = null;
  for (let y = 0; y < H; y++) {
    let n = 0;
    let g = W;
    let dr = 0;
    // Les 3 % du bord droit et gauche sont exclus : son papier y fonce (vignette).
    for (let x = Math.round(W * 0.03); x < Math.round(W * 0.97); x++) {
      const i = (y * W + x) * 4;
      const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      if (estTexte(lum)) {
        n++;
        if (x < g) g = x;
        if (x > dr) dr = x;
      }
    }
    if (n > 2) {
      if (cur && y - cur.bas <= 3) {
        cur.bas = y;
        cur.gauche = Math.min(cur.gauche, g);
        cur.droite = Math.max(cur.droite, dr);
        cur.n += n;
      } else {
        if (cur) lignes.push(cur);
        cur = { haut: y, bas: y, gauche: g, droite: dr, n };
      }
    }
  }
  if (cur) lignes.push(cur);
  // Les bouts de descendantes (g, p, virgule) collés sous une ligne : rattachés à elle.
  const fusion: Ligne[] = [];
  for (const l of lignes) {
    const p = fusion[fusion.length - 1];
    if (p && l.bas - l.haut < 14 && l.haut - p.bas < 14) {
      p.bas = l.bas;
      p.gauche = Math.min(p.gauche, l.gauche);
      p.droite = Math.max(p.droite, l.droite);
      p.n += l.n;
    } else if (l.n > 30) fusion.push({ ...l });
  }
  return { l: W, h: H, lignes: fusion };
}

const a = process.argv[2];
if (!a || !a.endsWith(".jpg")) throw new Error("usage : npm run zones -- images/source/<post>/<n>.jpg");
const chemin = join(RACINE, a);
const { l, h, lignes } = await lignesDe(chemin);
console.log(`${a} : ${l} × ${h}, ${lignes.length} lignes`);
let prec: Ligne | null = null;
for (const li of lignes) {
  const ecart = prec ? li.haut - prec.haut : 0;
  console.log(`  haut ${li.haut} bas ${li.bas} (h ${li.bas - li.haut + 1})  x ${li.gauche}-${li.droite}${prec ? `  écart ${ecart}` : ""}`);
  prec = li;
}
if (lignes.length) {
  const x = Math.min(...lignes.map((li) => li.gauche));
  const y = lignes[0].haut;
  const droite = Math.max(...lignes.map((li) => li.droite));
  const bas = Math.max(...lignes.map((li) => li.bas));
  const e: [number, number, number, number] = [Math.max(0, x - 18), Math.max(0, y - 18), Math.min(l, droite + 18) - Math.max(0, x - 18), Math.min(h, bas + 24) - Math.max(0, y - 18)];
  console.log(`\n  bloc : { "x": ${x}, "y": ${y}, "largeur": ${droite - x + 30}, "bas": ${bas} }`);
  console.log(`  efface : [${e.join(", ")}]`);
  const img = await loadImage(chemin);
  const c = createCanvas(l, h);
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(220,30,30,0.9)";
  for (const li of lignes) ctx.strokeRect(li.gauche, li.haut, li.droite - li.gauche, li.bas - li.haut);
  ctx.strokeStyle = "rgba(30,80,230,0.9)";
  ctx.strokeRect(...e);
  const out = join(RACINE, "sortie", "zones", `${basename(dirname(chemin))}-${basename(chemin)}`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, c.toBuffer("image/jpeg", 85));
  console.log(`  aperçu : ${out.replace(RACINE + "/", "")}`);
}
