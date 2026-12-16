// Usage : node atelier/cli-masque.ts <ma-NNN>  (lancé par `npm run effacer`)
//
// Le masque de SES mots sur chaque slide « photo » : ses textes (`sien` de la
// slide, sinon le français, qui garde ses mots) rendus en blanc sur noir à ses
// mesures (taille, compression, milieu), dans images/propre/<son post>/<n>.masque.png.
// `effacer.py` ne retire que ses lettres blanches près de ces mots : ses objets
// blancs plus loin (une soucoupe, un lavabo) restent intacts.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { POLICE } from "./polices.ts";
import { lirePost, placerIncrustes, RACINE } from "./slides.ts";

const post = lirePost(process.argv[2]);
for (const [i, s] of post.slides.entries()) {
  if (s.gabarit !== "photo" || !s.fond) continue;
  const img = await loadImage(join(RACINE, s.image));
  const c = createCanvas(img.width, img.height);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, img.width, img.height);
  const elements = s.elements.map((e) => (e.type === "incruste" && e.cy_sien != null ? { ...e, cy: e.cy_sien } : e));
  const sien = { ...s, elements, fr: (s.sien as Record<string, string> | undefined) ?? s.fr };
  for (const { e, lignes, base0, xs } of placerIncrustes(ctx, sien, "fr"))
    lignes.forEach((l, k) => {
      ctx.save();
      ctx.translate(xs[k], base0 + k * e.pas);
      ctx.scale(e.etroit ?? 1, 1);
      ctx.font = `${e.taille}px "${POLICE[e.police]}"`;
      ctx.fillStyle = "#fff";
      ctx.fillText(l, 0, 0);
      ctx.restore();
    });
  const dest = join(RACINE, s.fond.replace(/\.jpg$/, ".masque.png"));
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, c.toBuffer("image/png"));
  console.log(`${post.id} slide ${i + 1} : masque de ses mots`);
}
