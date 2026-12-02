// Usage : npm run rendu -- <id> [--langues en,hu] [--superposer]   (ou npm run apercu)
//
// Rend chaque slide du remake posts/<id>.json dans chaque langue écrite :
// sortie/<id>/<langue>/<n>.jpg (le deck Sophia, 1080 × 1350, JPEG sans
// métadonnées) et sortie/<id>/<langue>/<n>.artura.jpg (la slide Artura, à la
// même position que la slide Sophia), puis la planche de relecture
// sortie/apercus/<id>.<langue>.jpg : les slides du deck Sophia, puis la slide
// Artura en dernier, marquée. Regarde toujours la planche ET les slides une à
// une avec l'outil Read avant de livrer.
// --superposer : sortie/<id>/superpose/<n>.jpg, SA slide (rouge) sous la
// nôtre en anglais (cyan) : là où les deux textes tombent ensemble, gris.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { APPS } from "./api.ts";
import { estSlideApp, H, L, languesCompletes, lirePost, RACINE, rendreSlide } from "./slides.ts";

const args = process.argv.slice(2);
const id = args[0];
if (!id) throw new Error("usage : npm run rendu -- <id> [--langues en] [--superposer]");
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);

const post = lirePost(id);
const langues = opt("--langues")?.split(",") ?? languesCompletes(post);
if (!langues.length) throw new Error(`${id} : aucune langue complète (titre, légende et chaque slide, les deux applis pour la sienne)`);

for (const langue of langues) {
  const dossier = join(RACINE, "sortie", id, langue);
  mkdirSync(dossier, { recursive: true });
  const tuiles: { f: string; legende: string }[] = [];
  for (const [i, s] of post.slides.entries()) {
    const f = join(dossier, `${i + 1}.jpg`);
    writeFileSync(f, await rendreSlide(post, s, langue, "sophia"));
    tuiles.push({ f, legende: `#${i + 1}${estSlideApp(s) ? " · Sophia" : ""}` });
  }
  for (const app of APPS.filter((a) => a !== "sophia")) {
    for (const [i, s] of post.slides.entries()) {
      if (!estSlideApp(s)) continue;
      const f = join(dossier, `${i + 1}.${app}.jpg`);
      writeFileSync(f, await rendreSlide(post, s, langue, app));
      tuiles.push({ f, legende: `#${i + 1} · ${app} (variante)` });
    }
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
  console.log(`${id} ${langue} : ${post.slides.length} slides + ${tuiles.length - post.slides.length} variante(s) → sortie/${id}/${langue}/ · planche ${fp.replace(`${RACINE}/`, "")}`);
}

if (args.includes("--superposer")) {
  const dossier = join(RACINE, "sortie", id, "superpose");
  mkdirSync(dossier, { recursive: true });
  for (const [i, s] of post.slides.entries()) {
    if (s.image === "fond") continue;
    const sienne = await loadImage(join(RACINE, s.image));
    const notre = await loadImage(await rendreSlide(post, s, "en", "sophia"));
    const c = createCanvas(L, H);
    const x = c.getContext("2d");
    x.drawImage(sienne, 0, 0);
    const a = x.getImageData(0, 0, L, H);
    x.drawImage(notre, 0, 0);
    const b = x.getImageData(0, 0, L, H);
    // Rouge : son encre seule ; cyan : la nôtre seule ; noir : les deux.
    for (let p = 0; p < a.data.length; p += 4) {
      const la = (a.data[p] + a.data[p + 1] + a.data[p + 2]) / 3;
      const lb = (b.data[p] + b.data[p + 1] + b.data[p + 2]) / 3;
      b.data[p] = lb;
      b.data[p + 1] = la;
      b.data[p + 2] = la;
    }
    x.putImageData(b, 0, 0);
    writeFileSync(join(dossier, `${i + 1}.jpg`), c.toBuffer("image/jpeg", 85));
  }
  console.log(`${id} : superpositions → sortie/${id}/superpose/`);
}
