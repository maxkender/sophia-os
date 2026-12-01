// Usage : POD_JETON=… npm run deposer -- <id> [--essai]
//
// MODE TEXTE (depuis le 01/12) : dépose l'ORIGINAL posts/<id>.json dans la
// file de validation de l'OS (`action: "deposer", type: "original"`) : les
// images propres de la banque du label (`npm run banque`), le texte ANGLAIS de
// chaque slide, sa slide d'origine (`npm run references`), sa légende et sa
// musique. L'OS traduit pour chaque compte et place lui-même la slide Calyra.
//
// Contrôles locaux (l'OS recontrôle tout) : 4 à 10 slides ; une image de la
// banque différente par slide ; la couverture en 120 caractères au plus, les
// autres slides en 320 ; sa slide d'origine envoyée ; UNE slide de l'appli
// (`slide_app`), jamais la couverture, avec le téléphone de Calyra sur son image ;
// AUCUNE appli dans le texte (ni Calyra, ni une autre, ni le mot « app » :
// l'OS écrit la pub sur la slide de l'appli), aucun @, aucune pub, aucun
// médicament, aucune marque, ni dans le texte des slides ni dans la légende ;
// la déclaration BLEO (« full_test », ou « declinaison » avec son parent).
// Un original en attente est remplacé ; un original déjà validé ou rejeté est
// refusé (créer un nouvel id).
// --essai : contrôles locaux seulement, rien n'est envoyé (marche sans jeton).

import { appelPod, declarationBleo, LANGUE_SOURCE } from "./api.ts";
import { lireOriginal } from "./slides.ts";

// L'OS place Calyra : le texte n'en cite aucune (ni les nôtres, ni celles de la niche).
const APPLI = /\b(calyra|sophia|artura|atala|micabo|unswipe|umax|looksmax(?:ing)? app|app|apps|application|appli|download|link in bio|lien en bio)\b/i;
const PUB = /\b(ad|sponsored|sponsoris[ée]e?|code promo|promo code|discount|free community|join (?:our|my))\b/i;
// Jamais un médicament (ses listes de produits en citent : pas pour nous).
const MEDICAL = /\b(tretinoin|minoxidil|finasteride|dutasteride|accutane|isotretinoin|spironolactone|adapalene|differin|mg)\b/i;
// Ses marques (ses posts en montrent partout) : jamais nommées.
const MARQUE = /\b(vaseline|cerave|cetaphil|la roche|beauty of joseon|earth'?s finest|betterbody|nivea|neutrogena|ordinary|paula'?s choice|olaplex|aesop)\b/i;
const LUI = /saxum|@/i;
const REFERENCE = /^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/medias\/(brut\/|pods\/[a-z0-9_-]{3,60}\/references\/[a-z0-9_-]{3,60}\/\d{1,2}\.jpg$)/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const id = process.argv[2];
if (!id) throw new Error("usage : POD_JETON=… npm run deposer -- <id> [--essai]");
const essai = process.argv.includes("--essai");
const o = lireOriginal(id);
const erreurs: string[] = [];
const bleo = declarationBleo(o);
if ("erreur" in bleo) erreurs.push(bleo.erreur);
const n = o.slides.length;
if (n < 4 || n > 10) erreurs.push(`${n} slides (4 à 10)`);
const verifier = (ou: string, t: string) => {
  if (APPLI.test(t)) erreurs.push(`${ou} : une appli dans le texte (l'OS place Calyra lui-même) : « ${t.slice(0, 60)} »`);
  if (PUB.test(t)) erreurs.push(`${ou} : une formule de pub : « ${t.slice(0, 60)} »`);
  if (MEDICAL.test(t)) erreurs.push(`${ou} : un médicament : « ${t.slice(0, 60)} »`);
  if (MARQUE.test(t)) erreurs.push(`${ou} : une marque : « ${t.slice(0, 60)} »`);
  if (LUI.test(t)) erreurs.push(`${ou} : son compte ou un @ : « ${t.slice(0, 60)} »`);
};
if (!o.titre?.trim()) erreurs.push("titre (sa légende) vide");
else verifier("titre", o.titre);
const slides = o.slides.map((s, i) => {
  const position = i + 1;
  const t = (s.texte ?? "").trim();
  const max = position === 1 ? 120 : 320;
  if (!t) erreurs.push(`#${position} : texte vide`);
  else if (t.length > max) erreurs.push(`#${position} : ${t.length} caractères (${max} au plus)`);
  verifier(`#${position}`, t);
  if (!UUID.test(s.banque?.media_id ?? "")) erreurs.push(`#${position} : image pas encore dans la banque (npm run banque -- ${o.id})`);
  if (!REFERENCE.test(s.reference_url ?? "")) erreurs.push(`#${position} : slide d'origine pas encore envoyée (npm run references -- ${o.id})`);
  if (s.app && !s.calyra) erreurs.push(`#${position} : la slide de l'appli sans le téléphone de Calyra`);
  if (!s.app && s.calyra) erreurs.push(`#${position} : le téléphone de Calyra hors de la slide de l'appli`);
  return { position, media_id: s.banque?.media_id ?? "", texte_overlay: t, reference_url: s.reference_url ?? "", ...(s.app ? { slide_app: true } : {}) };
});
if (new Set(slides.map((s) => s.media_id)).size !== slides.length) erreurs.push("la même image deux fois");
// La slide de l'appli (Adrien, 01/12 : « juste ajouter une slide avec division en 4 avec de la bouffe et ajout
// de calyra », « pas forcément la dernière slide ») : une seule, jamais la couverture.
const apps = slides.filter((s) => s.slide_app);
if (apps.length !== 1) erreurs.push(`${apps.length} slide(s) de l'appli (une seule)`);
else if (apps[0].position === 1) erreurs.push("la slide de l'appli ne peut pas être la couverture");
if (erreurs.length) {
  console.log(`${o.id} : REFUSÉ\n  - ${erreurs.join("\n  - ")}`);
  process.exit(1);
}
if (essai || "erreur" in bleo) {
  console.log(`${o.id} : ${slides.length} slides, ${"erreur" in bleo ? "" : bleo.resume}, prêt (essai : rien n'est envoyé)`);
  process.exit(0);
}
const d = await appelPod<{ id: string }>({
  action: "deposer",
  type: "original",
  source_id: o.id,
  titre: o.titre,
  langue_source: LANGUE_SOURCE,
  musique_titre: o.musique?.titre ?? null,
  musique_url: o.musique?.url ?? null,
  inspirations: [o.source.url],
  ...bleo.champs,
  slides,
});
console.log(`${o.id} : ${d.ok ? `déposé (${d.id})` : `REFUSÉ ${d.error}`}`);
if (!d.ok) process.exit(1);
