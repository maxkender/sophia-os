// Usage : npm run rendu -- <id> [--langues en,hu]   (ou npm run apercu)
//
// Rend chaque slide du remake posts/<id>.json dans chaque langue écrite :
// sortie/<id>/<langue>/<n>.jpg (1080 × 1350, JPEG sans métadonnées), puis la
// planche de relecture sortie/apercus/<id>.<langue>.jpg, la slide Bovary
// marquée. Regarde toujours la planche ET les slides une à une avec l'outil
// Read avant de livrer, à côté de SES slides (la planche de `npm run veille`).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { estSlideApp, H, L, languesCompletes, lirePost, RACINE, rendreSlide } from "./slides.ts";

const args = process.argv.slice(2);
const id = args[0];
if (!id) throw new Error("usage : npm run rendu -- <id> [--langues en,hu]");
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);

const post = lirePost(id);
const langues = opt("--langues")?.split(",") ?? languesCompletes(post);
if (!langues.length) throw new Error(`${id} : aucune langue complète (titre, légende et chaque texte de chaque slide)`);

for (const langue of langues) {
  const dossier = join(RACINE, "sortie", id, langue);
  mkdirSync(dossier, { recursive: true });
  const tuiles: { f: string; legende: string }[] = [];
  for (const [i, s] of post.slides.entries()) {
    const f = join(dossier, `${i + 1}.jpg`);
    writeFileSync(f, await rendreSlide(post, s, langue));
    tuiles.push({ f, legende: `#${i + 1}${estSlideApp(s) ? " · Bovary" : ""}` });
  }
  // La planche : 4 par rangée, numérotées.
  const col = 4;
  const lv = 360;
  const hv = Math.round((lv * H) / L);
  const rangees = Math.ceil(tuiles.length / col);
  const planche = createCanvas(col * (lv + 8) + 8, rangees * (hv + 40) + 8);
  const ctx = planche.getContext("2d");
  ctx.fillStyle = "#151515";
  ctx.fillRect(0, 0, planche.width, planche.height);
  for (const [i, t] of tuiles.entries()) {
    const x = 8 + (i % col) * (lv + 8);
    const y = 8 + Math.floor(i / col) * (hv + 40);
    ctx.drawImage(await loadImage(t.f), x, y, lv, hv);
    ctx.fillStyle = "#ffd76a";
    ctx.font = "22px sans-serif";
    ctx.fillText(t.legende, x + 4, y + hv + 28);
  }
  mkdirSync(join(RACINE, "sortie", "apercus"), { recursive: true });
  const fp = join(RACINE, "sortie", "apercus", `${id}.${langue}.jpg`);
  writeFileSync(fp, planche.toBuffer("image/jpeg", 88));
  console.log(`${id} ${langue} : ${post.slides.length} slides → sortie/${id}/${langue}/ · planche ${fp.replace(`${RACINE}/`, "")}`);
}
