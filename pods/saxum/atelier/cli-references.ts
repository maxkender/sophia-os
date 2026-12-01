// Usage : POD_JETON=… npm run references -- <id>
//
// MODE TEXTE : envoie ses slides d'origine (avec son texte) au stockage de
// l'OS, pour que le créateur voie où poser le texte (« Original photo »), et
// note leur URL publique dans `reference_url` de chaque slide du post.
// Depuis le 01/12 (PR maxkender/sophia-os#2269), `upload_url` accepte
// `references/<post>/<n>.jpg` : rangé dans medias/pods/remakes_saxum/references/…,
// une `reference_url` valide pour un original.
//   - chaque slide d'origine est cadrée comme l'image propre (sa grille 3:4 au
//     centre d'un 9:16 noir) : le texte se pose au même endroit ;
//   - JPEG réencodé, sans métadonnées ;
//   - une slide qui a déjà sa `reference_url` n'est pas renvoyée (--force : tout).

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { appelPod } from "./api.ts";
import { retirerMetadonnees } from "./metadonnees.ts";
import { H, H_BANQUE, L, lireOriginal, RACINE, rendrePropre } from "./slides.ts";

const id = process.argv[2];
if (!id) throw new Error("usage : POD_JETON=… npm run references -- <id> [--force]");
const force = process.argv.includes("--force");
const fichier = join(RACINE, "posts", `${id}.json`);
const o = lireOriginal(id);
for (const [i, s] of o.slides.entries()) {
  if (s.reference_url && !force) {
    console.log(`#${i + 1} : déjà envoyée ${s.reference_url}`);
    continue;
  }
  let octets: Buffer;
  if (s.reference === "propre") {
    // La slide de l'appli n'existe pas chez lui : sa référence est l'image propre elle-même.
    octets = await rendrePropre(o, s);
  } else {
    const im = await loadImage(join(RACINE, s.reference));
    if (im.width !== L || im.height !== H) throw new Error(`#${i + 1} : ${s.reference} fait ${im.width} × ${im.height}, attendu ${L} × ${H}`);
    const c = createCanvas(L, H_BANQUE);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, L, H_BANQUE);
    ctx.drawImage(im, 0, Math.round((H_BANQUE - H) / 2));
    octets = retirerMetadonnees(c.toBuffer("image/jpeg", 85));
  }
  const chemin = `references/${o.id}/${i + 1}.jpg`;
  const u = await appelPod<{ chemin: string; upload_url: string; url: string }>({ action: "upload_url", chemin });
  if (!u.ok) throw new Error(`#${i + 1} : upload_url ${chemin} REFUSÉ ${u.error}`);
  const r = await fetch(u.upload_url, { method: "PUT", headers: { "content-type": "image/jpeg", "x-upsert": "true" }, body: new Uint8Array(octets) });
  if (!r.ok) throw new Error(`#${i + 1} : envoi ${chemin} HTTP ${r.status} ${await r.text()}`);
  const brut = JSON.parse(readFileSync(fichier, "utf8"));
  brut.slides[i].reference_url = u.url;
  writeFileSync(fichier, `${JSON.stringify(brut, null, 2)}\n`);
  console.log(`#${i + 1} : envoyée ${u.url}`);
}
