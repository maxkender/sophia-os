// Usage : npm run banque -- <id> [--envoyer]
//
// Mode texte (depuis le 01/12) : rend les images d'un original
// (originaux/<id>.json), SANS IA, à partir de SES slides :
//   - l'image PROPRE de chaque slide (ses textes effacés, rien de réécrit, ses
//     marques effacées) : sortie/<id>/propre/<n>.jpg, 1080 × 1920, sans
//     métadonnées. C'est elle qui part dans la banque du label ;
//   - sa slide d'ORIGINE, son texte dessus (seules ses marques et ses photos
//     remplacées traitées) : sortie/<id>/reference/<n>.jpg. C'est le modèle
//     montré au créateur pour poser le texte. La slide Calyra (`slide_app`, la
//     dernière : une photo de plat et la vraie capture de l'appli, sans
//     texte) n'a pas de slide d'origine : sa référence est sa propre image ;
//   - la planche de contrôle sortie/apercus/<id>.texte.jpg : chaque image
//     propre, le texte anglais de la slide dessous, puis sa référence. À
//     REGARDER (et chaque image propre en taille réelle) avant d'envoyer.
// --envoyer (POD_JETON) : chaque image propre sans `media_id` va dans la
// banque du label (`ajouter_image`, 40 par 24 h, sa `legende_banque`), chaque
// référence sans `reference_url` dans medias/pods/<pod>/references/<id>/<n>.jpg
// (`upload_url`). Les ids et URL sont écrits dans originaux/<id>.json au fur
// et à mesure : une commande interrompue se relance sans rien doubler.

import { createCanvas, loadImage } from "@napi-rs/canvas";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ajouterALaBanque, ecrireOriginal, envoyerReference, lireOriginal } from "./api.ts";
import { metadonneesRestantes } from "./metadonnees.ts";
import { H, L, RACINE, rendreSlide, type Slide } from "./slides.ts";

const args = process.argv.slice(2);
const id = args[0];
if (!id || id.startsWith("--")) throw new Error("usage : npm run banque -- <id> [--envoyer]");
const envoyer = args.includes("--envoyer");

const o = lireOriginal(id);
const post = { id: o.source_id, slides: o.slides as unknown as Slide[] };
const dossier = (d: string) => {
  const f = join(RACINE, "sortie", id, d);
  mkdirSync(f, { recursive: true });
  return f;
};
const propres: string[] = [];
const references: string[] = [];
for (const [i, s] of post.slides.entries()) {
  const n = i + 1;
  const p = join(dossier("propre"), `${n}.jpg`);
  const r = join(dossier("reference"), `${n}.jpg`);
  const jp = await rendreSlide(post, s, "en", "propre");
  if (jp.length > 4_000_000) throw new Error(`${id} #${n} : image propre de ${(jp.length / 1e6).toFixed(1)} Mo (4 Mo au plus dans la banque)`);
  // Aucune métadonnée ne part (Adrien, 08/12 : « strip les métadonnées ») : contrôlé avant d'écrire.
  for (const b of [jp]) {
    const reste = metadonneesRestantes(b);
    if (reste.length) throw new Error(`${id} #${n} : métadonnées restantes (${reste.join(", ")})`);
  }
  writeFileSync(p, jp);
  // La slide Calyra n'a pas de slide d'origine : sa référence est sa propre image.
  const jr = o.slides[i].slide_app ? jp : await rendreSlide(post, s, "en", "reference");
  if (metadonneesRestantes(jr).length) throw new Error(`${id} #${n} : métadonnées restantes sur la référence`);
  writeFileSync(r, jr);
  propres.push(p);
  references.push(r);
}

// La planche : image propre, texte anglais dessous, puis la référence, slide par slide.
const lv = 300;
const hv = Math.round((lv * H) / L);
const ht = 150;
const c = createCanvas(o.slides.length * (lv + 10) + 10, 2 * hv + ht + 70);
const ctx = c.getContext("2d");
ctx.fillStyle = "#151515";
ctx.fillRect(0, 0, c.width, c.height);
for (const [i, s] of o.slides.entries()) {
  const x = 10 + i * (lv + 10);
  ctx.drawImage(await loadImage(propres[i]), x, 10, lv, hv);
  ctx.fillStyle = "#ffd76a";
  ctx.font = "20px sans-serif";
  ctx.fillText(`#${i + 1}${s.media_id ? ` · ${s.media_id.slice(0, 8)}` : ""}`, x + 2, hv + 34);
  ctx.fillStyle = "#ffffff";
  ctx.font = "19px sans-serif";
  let y = hv + 60;
  for (const ligne of s.texte_overlay.split("\n")) {
    // Retour à la ligne simple, à la largeur de la vignette.
    let courante = "";
    for (const mot of ligne.split(" ")) {
      const essai = courante ? `${courante} ${mot}` : mot;
      if (ctx.measureText(essai).width > lv - 4 && courante) {
        ctx.fillText(courante, x + 2, y);
        y += 23;
        courante = mot;
      } else courante = essai;
    }
    ctx.fillText(courante, x + 2, y);
    y += 23;
  }
  ctx.drawImage(await loadImage(references[i]), x, hv + ht + 60, lv, hv);
}
mkdirSync(join(RACINE, "sortie", "apercus"), { recursive: true });
const planche = join(RACINE, "sortie", "apercus", `${id}.texte.jpg`);
writeFileSync(planche, c.toBuffer("image/jpeg", 88));
console.log(`${id} : ${o.slides.length} images propres (sortie/${id}/propre/) et références (sortie/${id}/reference/) · planche ${planche.replace(`${RACINE}/`, "")}`);

if (envoyer) {
  // Les références d'abord (une URL d'envoi refusée arrête tout avant de remplir la banque), puis les images propres.
  for (const [i, s] of o.slides.entries()) {
    const n = i + 1;
    if (s.reference_url) continue;
    s.reference_url = await envoyerReference(id, n, readFileSync(references[i]));
    ecrireOriginal(o);
    console.log(`#${n} : référence envoyée`);
  }
  for (const [i, s] of o.slides.entries()) {
    const n = i + 1;
    if (s.media_id) continue;
    const b = await ajouterALaBanque(readFileSync(propres[i]), s.legende_banque);
    s.media_id = b.id;
    ecrireOriginal(o);
    console.log(`#${n} : image propre dans la banque (${b.id.slice(0, 8)})`);
  }
  console.log(`${id} : prêt à déposer (npm run deposer -- ${id} --essai, puis sans --essai).`);
} else console.log("Regarde la planche et chaque image propre en taille réelle, puis : npm run banque -- " + id + " --envoyer");
