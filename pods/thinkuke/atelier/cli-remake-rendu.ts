// Usage : npm run remake-rendu -- <id> [--langues en,fr] [--superposer]
//
// Rend le remake posts/<id>.json : sortie/<id>/<langue>/<n>.jpg (1080 × 1350)
// et la planche de relecture sortie/apercus/<id>.<langue>.jpg. --superposer :
// notre anglais sur SA slide (sortie/<id>/superpose/<n>.jpg) : ce qui est à nous
// seul en rouge, ce qui est à elle seule en cyan, ce qui tombe ensemble en noir.
// Sur la slide d'appli, tout est neuf : ce n'est pas un défaut.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { estSlideApp, H, L, languesCompletes, lirePost, RACINE, rendreSlide } from "./remake.ts";

const args = process.argv.slice(2);
const id = args[0];
if (!id) throw new Error("usage : npm run remake-rendu -- <id> [--langues en,fr] [--superposer]");
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const post = lirePost(id);
const langues = opt("--langues")?.split(",") ?? languesCompletes(post);
if (!langues.length) throw new Error(`${id} : aucune langue complète`);

for (const langue of langues) {
  const dossier = join(RACINE, "sortie", id, langue);
  mkdirSync(dossier, { recursive: true });
  const fichiers: string[] = [];
  for (const [i, s] of post.slides.entries()) {
    const f = join(dossier, `${i + 1}.jpg`);
    writeFileSync(f, await rendreSlide(post, s, langue));
    fichiers.push(f);
    if (args.includes("--superposer") && langue === "en") {
      const nous = createCanvas(L, H).getContext("2d");
      nous.drawImage(await loadImage(f), 0, 0);
      const sa = createCanvas(L, H).getContext("2d");
      sa.drawImage(await loadImage(join(RACINE, s.image)), 0, 0);
      const a = nous.getImageData(0, 0, L, H);
      const b = sa.getImageData(0, 0, L, H);
      const sortie = createCanvas(L, H);
      const g = sortie.getContext("2d");
      const o = g.createImageData(L, H);
      for (let p = 0; p < a.data.length; p += 4) {
        const ours = (a.data[p] + a.data[p + 1] + a.data[p + 2]) / 3;
        const hers = (b.data[p] + b.data[p + 1] + b.data[p + 2]) / 3;
        o.data[p] = hers; // rouge éteint là où c'est à elle : reste cyan si seule
        o.data[p + 1] = ours;
        o.data[p + 2] = ours;
        o.data[p + 3] = 255;
      }
      g.putImageData(o, 0, 0);
      mkdirSync(join(RACINE, "sortie", id, "superpose"), { recursive: true });
      writeFileSync(join(RACINE, "sortie", id, "superpose", `${i + 1}.jpg`), sortie.toBuffer("image/jpeg", 90));
    }
  }
  const col = 5;
  const lv = 360;
  const hv = Math.round((lv * H) / L);
  const planche = createCanvas(col * (lv + 8) + 8, Math.ceil(fichiers.length / col) * (hv + 40) + 8);
  const pc = planche.getContext("2d");
  pc.fillStyle = "#151515";
  pc.fillRect(0, 0, planche.width, planche.height);
  for (const [i, f] of fichiers.entries()) {
    const x = 8 + (i % col) * (lv + 8);
    const y = 8 + Math.floor(i / col) * (hv + 40);
    pc.drawImage(await loadImage(f), x, y, lv, hv);
    pc.fillStyle = "#ffd76a";
    pc.font = "22px sans-serif";
    pc.fillText(`#${i + 1}${estSlideApp(post.slides[i]) ? " · Artura" : ""}`, x + 4, y + hv + 28);
  }
  mkdirSync(join(RACINE, "sortie", "apercus"), { recursive: true });
  const fp = join(RACINE, "sortie", "apercus", `${id}.${langue}.jpg`);
  writeFileSync(fp, planche.toBuffer("image/jpeg", 88));
  console.log(`${id} ${langue} : ${fichiers.length} slides → sortie/${id}/${langue}/ · planche ${fp.replace(`${RACINE}/`, "")}`);
}
