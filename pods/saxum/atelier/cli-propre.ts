// Usage : npm run propre -- <id>
//
// MODE TEXTE (depuis le 01/12) : rend les images PROPRES de l'original
// posts/<id>.json, sans aucun texte : sortie/<id>/propre/<n>.jpg (1080 × 1920,
// sa grille 3:4 au centre, JPEG sans métadonnées), ce qui part à la banque du
// label (`npm run banque`). Puis la planche de contrôle
// sortie/apercus/<id>.propre.jpg : pour chaque slide, l'image propre, sa slide
// d'origine en petit (le modèle du créateur) et le texte ANGLAIS dessous.
// Regarde toujours la planche ET chaque image propre en taille réelle avec
// l'outil Read : aucune trace de son texte, aucune marque lisible, aucune
// étiquette vide.

import { createCanvas, GlobalFonts, loadImage, type SKRSContext2D } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { H_BANQUE, L, lireOriginal, RACINE, rendrePropre } from "./slides.ts";

GlobalFonts.registerFromPath(join(RACINE, "..", "page-blanche", "polices", "Inter-Medium.ttf"), "Inter Medium");

const id = process.argv[2];
if (!id) throw new Error("usage : npm run propre -- <id>");
const o = lireOriginal(id);

const dossier = join(RACINE, "sortie", id, "propre");
mkdirSync(dossier, { recursive: true });
const fichiers: string[] = [];
for (const [i, s] of o.slides.entries()) {
  const f = join(dossier, `${i + 1}.jpg`);
  writeFileSync(f, await rendrePropre(o, s));
  fichiers.push(f);
}

function lignes(ctx: SKRSContext2D, texte: string, largeur: number): string[] {
  const sortie: string[] = [];
  for (const para of texte.split("\n")) {
    let ligne = "";
    for (const mot of para.split(/\s+/)) {
      const essai = ligne ? `${ligne} ${mot}` : mot;
      if (ctx.measureText(essai).width > largeur && ligne) {
        sortie.push(ligne);
        ligne = mot;
      } else ligne = essai;
    }
    sortie.push(ligne);
  }
  return sortie;
}

// La planche : 4 par rangée ; l'image propre (ce qui part à la banque), le texte anglais dessous,
// et sa slide d'origine en petit à droite du texte (le modèle de mise en page du créateur).
const col = 4;
const lv = 360;
const hv = Math.round((lv * H_BANQUE) / L);
const rl = 150;
const ht = Math.round((rl * 1440) / L) + 16;
const rangees = Math.ceil(fichiers.length / col);
const planche = createCanvas(col * (lv + 16) + 16, rangees * (hv + ht + 24) + 16);
const ctx = planche.getContext("2d");
ctx.fillStyle = "#151515";
ctx.fillRect(0, 0, planche.width, planche.height);
for (const [i, f] of fichiers.entries()) {
  const s = o.slides[i];
  const x = 16 + (i % col) * (lv + 16);
  const y = 16 + Math.floor(i / col) * (hv + ht + 24);
  ctx.drawImage(await loadImage(f), x, y, lv, hv);
  ctx.fillStyle = "#ffd76a";
  ctx.font = "20px 'Inter Medium'";
  ctx.fillText(`#${i + 1}${s.app ? " · slide de l'appli (l'OS écrit la pub)" : ""}`, x + 6, y + 26);
  // La slide de l'appli n'existe pas chez lui : sa référence est l'image propre elle-même.
  const ref = await loadImage(s.reference === "propre" ? f : join(RACINE, s.reference));
  const k = Math.min(rl / ref.width, (ht - 16) / ref.height);
  const rw = Math.round(ref.width * k), rh = Math.round(ref.height * k);
  ctx.drawImage(ref, x + lv - rw, y + hv + 10, rw, rh);
  ctx.strokeStyle = "#ffd76a";
  ctx.lineWidth = 2;
  ctx.strokeRect(x + lv - rw, y + hv + 10, rw, rh);
  ctx.fillStyle = "#ffffff";
  ctx.font = "18px 'Inter Medium'";
  lignes(ctx, s.texte, lv - rl - 14).slice(0, 8).forEach((ln, k) => ctx.fillText(ln, x + 2, y + hv + 32 + k * 22));
}
mkdirSync(join(RACINE, "sortie", "apercus"), { recursive: true });
const fp = join(RACINE, "sortie", "apercus", `${id}.propre.jpg`);
writeFileSync(fp, planche.toBuffer("image/jpeg", 88));
console.log(`${id} : ${fichiers.length} images propres → sortie/${id}/propre/ · planche ${fp.replace(`${RACINE}/`, "")}`);
