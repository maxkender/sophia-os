// Usage : POD_JETON=… npm run banque -- <id>
//
// MODE TEXTE : ajoute les images PROPRES de l'original posts/<id>.json à la
// banque du label saxum_calyra (action `ajouter_image` de l'OS), une par
// slide, avec la légende anglaise de `banque.legende` (elle sert à
// `images --cherche`), et note l'id rendu dans `banque.media_id` du post.
//   - l'image est rendue ici même (`rendrePropre` : sans texte, 9:16, JPEG
//     sans métadonnées), la même que `npm run propre` : regarde-la AVANT ;
//   - une slide qui a déjà son `media_id` n'est pas renvoyée ;
//   - au plus 40 images par 24 h pour le label (l'OS refuse au-delà).

import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { appelPod } from "./api.ts";
import { lireOriginal, RACINE, rendrePropre } from "./slides.ts";

const id = process.argv[2];
if (!id) throw new Error("usage : POD_JETON=… npm run banque -- <id>");
const fichier = join(RACINE, "posts", `${id}.json`);
const o = lireOriginal(id);
for (const [i, s] of o.slides.entries()) {
  if (s.banque.media_id) {
    console.log(`#${i + 1} : déjà dans la banque (${s.banque.media_id.slice(0, 8)})`);
    continue;
  }
  const octets = await rendrePropre(o, s);
  const r = await appelPod<{ id: string; url: string }>({ action: "ajouter_image", jpeg_base64: octets.toString("base64"), legende: s.banque.legende });
  if (!r.ok) throw new Error(`#${i + 1} : REFUSÉ ${r.error}`);
  s.banque.media_id = r.id;
  // Le post est réécrit après chaque image : un envoi coupé reprend là où il s'est arrêté.
  const brut = JSON.parse(readFileSync(fichier, "utf8"));
  brut.slides[i].banque = s.banque;
  writeFileSync(fichier, `${JSON.stringify(brut, null, 2)}\n`);
  console.log(`#${i + 1} : dans la banque (${r.id.slice(0, 8)}) ${r.url}`);
}
