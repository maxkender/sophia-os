// Usage : npm run rendu -- <id> [--langues en] [--efface]   (ou npm run apercu)
// `--efface` : ses slides effacées seules, sans nos textes (sortie/<id>/efface/), pour y chercher un reste de ses lettres.
//
// Rend chaque slide de l'original posts/<id>.json dans chaque langue écrite :
// sortie/<id>/<langue>/<n>.jpg (1080 × 1920, en 9:16 comme les siennes, JPEG sans métadonnées), puis la
// planche de relecture sortie/apercus/<id>.<langue>.jpg. Regarde toujours la
// planche ET les slides une à une avec l'outil Read avant de livrer.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { estSlideApp, H, L, languesCompletes, lirePost, RACINE, rendreSlide } from "./slides.ts";

const args = process.argv.slice(2);
const id = args[0];
if (!id) throw new Error("usage : npm run rendu -- <id> [--langues en]");
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);

const post = lirePost(id);
const effaceSeul = args.includes("--efface");
const langues = effaceSeul ? ["efface"] : opt("--langues")?.split(",") ?? languesCompletes(post);
if (!langues.length) throw new Error(`${id} : aucune langue complète (titre, légende et chaque slide)`);

for (const langue of langues) {
  const dossier = join(RACINE, "sortie", id, langue);
  mkdirSync(dossier, { recursive: true });
  const fichiers: string[] = [];
  for (const [i, s] of post.slides.entries()) {
    const f = join(dossier, `${i + 1}.jpg`);
    writeFileSync(f, await rendreSlide(post, s, effaceSeul ? "en" : langue, effaceSeul));
    fichiers.push(f);
  }
  // La planche : toutes les slides, 5 par rangée, numérotées.
  const col = 5;
  const lv = 360;
  const hv = Math.round((lv * H) / L);
  const rangees = Math.ceil(fichiers.length / col);
  const planche = createCanvas(col * (lv + 8) + 8, rangees * (hv + 40) + 8);
  const ctx = planche.getContext("2d");
  ctx.fillStyle = "#151515";
  ctx.fillRect(0, 0, planche.width, planche.height);
  for (const [i, f] of fichiers.entries()) {
    const x = 8 + (i % col) * (lv + 8);
    const y = 8 + Math.floor(i / col) * (hv + 40);
    ctx.drawImage(await loadImage(f), x, y, lv, hv);
    const s = post.slides[i];
    ctx.fillStyle = "#ffd76a";
    ctx.font = "22px sans-serif";
    ctx.fillText(`#${i + 1}${estSlideApp(s) ? " · Calyra" : ""}`, x + 4, y + hv + 28);
  }
  mkdirSync(join(RACINE, "sortie", "apercus"), { recursive: true });
  const fp = join(RACINE, "sortie", "apercus", `${id}.${langue}.jpg`);
  writeFileSync(fp, planche.toBuffer("image/jpeg", 88));
  console.log(`${id} ${langue} : ${fichiers.length} slides → sortie/${id}/${langue}/ · planche ${fp.replace(`${RACINE}/`, "")}`);
}
