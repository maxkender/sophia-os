// Usage : npm run rendu -- <id> [--langues en]   (ou npm run apercu)
//
// Rend chaque slide de l'original posts/<id>.json dans chaque langue écrite :
// sortie/<id>/<langue>/<n>.jpg (à sa taille, JPEG sans métadonnées ; la slide
// d'appli aussi en <n>-artura.jpg), puis la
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
const langues = opt("--langues")?.split(",") ?? languesCompletes(post);
if (!langues.length) throw new Error(`${id} : aucune langue complète (titre, légende et chaque slide)`);

for (const langue of langues) {
  const dossier = join(RACINE, "sortie", id, langue);
  mkdirSync(dossier, { recursive: true });
  // Chaque slide, et la slide d'appli dans ses deux variantes (Sophia, puis Artura juste après).
  const fichiers: { f: string; nom: string }[] = [];
  for (const [i, s] of post.slides.entries()) {
    const f = join(dossier, `${i + 1}.jpg`);
    writeFileSync(f, await rendreSlide(post, s, langue, "sophia"));
    fichiers.push({ f, nom: `#${i + 1}${estSlideApp(s) ? " · Sophia" : ""}` });
    if (estSlideApp(s)) {
      const fa = join(dossier, `${i + 1}-artura.jpg`);
      writeFileSync(fa, await rendreSlide(post, s, langue, "artura"));
      fichiers.push({ f: fa, nom: `#${i + 1} · Artura` });
    }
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
  for (const [i, { f, nom }] of fichiers.entries()) {
    const x = 8 + (i % col) * (lv + 8);
    const y = 8 + Math.floor(i / col) * (hv + 40);
    const im = await loadImage(f);
    // Ses slides n'ont pas toutes la même hauteur : chacune à sa proportion, en haut de sa case.
    ctx.drawImage(im, x, y, lv, Math.min(hv, Math.round((lv * im.height) / im.width)));
    ctx.fillStyle = "#ffd76a";
    ctx.font = "22px sans-serif";
    ctx.fillText(nom, x + 4, y + hv + 28);
  }
  mkdirSync(join(RACINE, "sortie", "apercus"), { recursive: true });
  const fp = join(RACINE, "sortie", "apercus", `${id}.${langue}.jpg`);
  writeFileSync(fp, planche.toBuffer("image/jpeg", 88));
  console.log(`${id} ${langue} : ${fichiers.length} slides → sortie/${id}/${langue}/ · planche ${fp.replace(`${RACINE}/`, "")}`);
}
