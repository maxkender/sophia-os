// Usage : POD_JETON=… npm run deposer -- <id> [--essai]
//
// Mode texte (depuis le 01/12) : dépose l'original originaux/<id>.json dans
// la file de validation de l'OS (`type: "original"`). Ses images propres sont
// déjà dans la banque du label et ses références envoyées (`npm run banque --
// <id> --envoyer`). L'OS traduit le texte anglais pour chaque compte, le
// créateur le pose sur l'image comme sur la référence, et l'OS place Calyra
// lui-même (Adrien, 01/12) : AUCUNE appli dans le texte, aucune slide d'appli.
// Contrôles locaux : 4 à 10 slides, positions 1, 2, 3…, une image différente
// de la banque du label par slide, l'accroche en 120 caractères au plus et
// les autres slides en 320, une référence par slide, aucune appli (ni
// Calyra, ni Ora, ni une autre), ni le compte modèle, ni un @, ni une pub,
// ni un médicament. L'OS recontrôle tout. Un original en attente est
// remplacé ; un original déjà validé ou rejeté est refusé (nouvel id).
// --essai : contrôles locaux seulement, rien n'est envoyé.

import { appelPod, declarationBleo, LANGUE_SOURCE, lireOriginal, POD } from "./api.ts";

// Les applis : la nôtre (l'OS place Calyra), celles de la niche (Ora, la sienne chez louaannee) et les mots d'appli.
const APPLI = /\b(calyra|ora|sophia|artura|atala|yazio|myfitnesspal|lifesum|cal\s?ai|fastic|foodvisor|app|apps|application|appli|download|t[ée]l[ée]charge|link in bio|lien en bio)\b/i;
const LUI = /louaannee|thatgirlvault|@/i;
const PUB = /\b(ad|ads|sponsored|sponsoris[ée]e?|code promo|promo code|discount|r[ée]duction|partenariat|collab)\b/i;
const MEDICAL = /\b(m[ée]dicament|medication|meds|pill|pilule|ozempic|wegovy|semaglutide|mg)\b/i;
const REFERENCE = new RegExp(
  String.raw`^https:\/\/[a-z0-9]+\.supabase\.co\/storage\/v1\/object\/public\/medias\/(brut\/|pods\/${POD}\/references\/[a-z0-9_-]{3,60}\/\d{1,2}\.jpg$)`,
);

const args = process.argv.slice(2);
const id = args[0];
if (!id || id.startsWith("--")) throw new Error("usage : npm run deposer -- <id> [--essai]");
const essai = args.includes("--essai");
const o = lireOriginal(id);
const bleo = declarationBleo(o);
if ("erreur" in bleo) throw new Error(`${id} : ${bleo.erreur}`);

const erreurs: string[] = [];
const deck = [...o.slides].sort((a, b) => a.position - b.position);
if (deck.length < 4 || deck.length > 10) erreurs.push(`${deck.length} slides (4 à 10)`);
if (deck.some((s, i) => s.position !== i + 1)) erreurs.push("positions 1, 2, 3… sans trou ni doublon");
for (const t of [o.titre, ...deck.map((s) => s.texte_overlay)]) {
  if (APPLI.test(t ?? "") || LUI.test(t ?? "") || PUB.test(t ?? "")) erreurs.push(`appli, compte modèle, @ ou pub : « ${(t ?? "").replace(/\n/g, " / ").slice(0, 60)} »`);
}
if (!o.titre?.trim() || o.titre.length > 2200) erreurs.push("titre (la légende du post) vide ou trop long");
// Le compte : avec un jeton, les images de la banque du label ; sans, seulement les contrôles du texte.
let banque: { id: string }[] | null = null;
if (process.env.POD_JETON) {
  const r = await appelPod<{ images: { id: string }[] }>({ action: "images" });
  if (!r.ok) throw new Error(`images : ${r.error}`);
  banque = r.images;
} else console.log("(sans POD_JETON : la banque du label n'est pas vérifiée)");
const slides = deck.map((s) => {
  const t = (s.texte_overlay ?? "").trim();
  const max = s.position === 1 ? 120 : 320;
  if (!t) erreurs.push(`#${s.position} : texte vide`);
  else if (t.length > max) erreurs.push(`#${s.position} : ${t.length} caractères (${max} au plus)`);
  if (MEDICAL.test(t)) erreurs.push(`#${s.position} : médicament : jamais de conseil médical`);
  if (!s.media_id) erreurs.push(`#${s.position} : image propre pas encore dans la banque (npm run banque -- ${id} --envoyer)`);
  else if (banque && !banque.some((i) => i.id === s.media_id)) erreurs.push(`#${s.position} : image ${s.media_id.slice(0, 8)} hors banque du label`);
  if (!REFERENCE.test(s.reference_url ?? "")) erreurs.push(`#${s.position} : référence manquante (npm run banque -- ${id} --envoyer)`);
  return { position: s.position, media_id: s.media_id ?? "", texte_overlay: t, reference_url: s.reference_url ?? "" };
});
if (new Set(slides.map((s) => s.media_id)).size !== slides.length) erreurs.push("même image deux fois");
if (erreurs.length) {
  console.log(`${id} : REFUSÉ ${erreurs.join(" · ")}`);
  process.exit(1);
}
if (essai) {
  console.log(`${id} : ${slides.length} slides, ${bleo.resume}, prêt`);
  for (const s of slides) console.log(`  #${s.position} ${s.media_id.slice(0, 8)} « ${s.texte_overlay.replace(/\n/g, " / ")} »`);
  process.exit(0);
}
const d = await appelPod<{ id: string }>({
  action: "deposer",
  type: "original",
  source_id: o.source_id,
  titre: o.titre,
  langue_source: o.langue_source ?? LANGUE_SOURCE,
  musique_titre: o.musique_titre ?? null,
  musique_url: o.musique_url ?? null,
  inspirations: o.inspirations ?? [],
  ...bleo.champs,
  slides,
});
console.log(`${id} : ${d.ok ? `déposé (${d.id})` : `REFUSÉ ${d.error}`}`);
if (!d.ok) process.exit(1);
