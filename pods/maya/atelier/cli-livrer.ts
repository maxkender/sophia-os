// Usage : npm run livrer -- <id> [--langues en] [--complement] [--essai <dossier>]
//
// Rend l'original posts/<id>.json dans les langues du podz (`LANGUES` : les 7 du palier 1)
// et le DÉPOSE dans la file de validation de l'OS (fonction Edge `pods`,
// action `deposer`). Un deck incomplet arrête la livraison : chaque compte du
// label poste dans une seule langue, un post sans la sienne le laisserait à sec.
// Rien n'est diffusé avant validation (à la main, ou toute seule 1 h après).
//
// Le label du pod (maya_calyra) sert Calyra seule : un deck par langue, LA
// slide Calyra (« calories & protéines », sa slide d'appli : la carte calories
// et macros de l'appli, libellés traduits, avec son logo) marquée
// `position_app: "calyra"` : une seule. Chaque image a son origine
// (`images` du post : générée, avec son modèle et son prompt).
//
// Environnement : POD_JETON. --essai écrit le corps de la requête sur disque
// au lieu de l'envoyer.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { appelPod, LANGUE_SOURCE, LANGUES, languesDuLabel, POD } from "./api.ts";
import { metadonneesRestantes } from "./metadonnees.ts";
import { estSlideApp, languesCompletes, lirePost, photosSlide, rendreSlide, textesSlide } from "./slides.ts";

const args = process.argv.slice(2);
const id = args[0];
if (!id) throw new Error("usage : npm run livrer -- <id> [--langues en] [--complement] [--essai <dossier>]");
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const essai = opt("--essai");

const post = lirePost(id);
const completes = languesCompletes(post);
// 0654 : seulement les langues où le label a un compte (l'OS les donne), la
// langue source toujours pour un post neuf. --complement : un rattrapage (post
// déjà validé), seulement les langues demandées, sans la langue source.
const complement = args.includes("--complement");
const os = await languesDuLabel();
// Adrien 27/11 : on livre dans TOUTES les langues ouvertes du podz (sa liste LANGUES),
// même là où le label n'a pas encore de compte : le deck attend le compte dans la file.
const utiles = os?.a_livrer ? new Set<string>([...LANGUES]) : null;
const demandees = opt("--langues")?.split(",").map((l) => l.trim()).filter(Boolean) ?? [...LANGUES];
const sansCompte = utiles ? demandees.filter((l) => l !== LANGUE_SOURCE && !utiles.has(l)) : [];
if (sansCompte.length) console.log(`${id} : pas de compte du label en ${sansCompte.join(", ")} : non livré`);
const voulues = demandees.filter((l) => !sansCompte.includes(l) && !(complement && l === LANGUE_SOURCE));
const langues = voulues;
const incompletes = langues.filter((l) => !completes.includes(l));
if (incompletes.length) {
  throw new Error(`${id} : deck ${incompletes.join(", ")} incomplet (titre, légende et chaque slide) ; chaque livraison part dans les langues du label (${langues.join(", ")})`);
}
if (!completes.includes(LANGUE_SOURCE)) throw new Error(`${id} : le deck ${LANGUE_SOURCE} n'est pas complet (titre, légende et chaque slide)`);
if (!complement && !langues.includes(LANGUE_SOURCE)) throw new Error(`${id} : le deck ${LANGUE_SOURCE} part toujours avec un post neuf, ajoute-le à --langues`);
if (!langues.length) throw new Error(`${id} : aucune langue à livrer`);
// La slide Calyra : une seule, au milieu (ni la couverture, ni la slide d'après, ni la dernière).
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide Calyra (trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
if (post.slides[0]?.type !== "couverture") throw new Error(`${id} : la couverture d'abord`);
if (post.slides.slice(1).some((s) => s.type === "couverture")) throw new Error(`${id} : une seule couverture`);
if (app[0] < 2 || app[0] === post.slides.length - 1) throw new Error(`${id} : la slide Calyra est au milieu (ni la 2e, ni la dernière)`);
// Ses deux formats, comme elle : le programme (« pour des fessiers qui prennent du volume » :
// les muscles, puis une grille de 4 exercices par muscle) et la liste (« taille fine » : #1, #2, #3).
if (post.format === "programme") {
  if (post.slides[1]?.type !== "muscles") throw new Error(`${id} : programme : la 2e slide présente les muscles`);
  if (post.slides.slice(2).some((s) => s.type !== "grille" && s.type !== "calyra")) throw new Error(`${id} : programme : après les muscles, des grilles et la slide Calyra`);
  if (post.slides.length < 5 || post.slides.length > 8) throw new Error(`${id} : programme : 5 à 8 slides, comme elle (trouvé ${post.slides.length})`);
  for (const [i, s] of post.slides.entries()) if (s.type === "grille" && s.cartes?.length !== 4) throw new Error(`${id} slide ${i + 1} : une grille a 4 exercices`);
} else if (post.format === "liste") {
  if (post.slides.slice(1).some((s) => s.type !== "liste" && s.type !== "calyra")) throw new Error(`${id} : liste : après la couverture, des listes et la slide Calyra`);
  if (post.slides.length < 4 || post.slides.length > 6) throw new Error(`${id} : liste : 4 à 6 slides, comme elle (trouvé ${post.slides.length})`);
  for (const [i, s] of post.slides.entries()) if (s.type === "liste" && ((s.items?.length ?? 0) < 3 || (s.items?.length ?? 0) > 4)) throw new Error(`${id} slide ${i + 1} : une liste a 3 ou 4 items`);
} else if (post.format === "collage") {
  // Ses collages « Eux cet hiver… / OU / Nous cet hiver… » : 4 photos par slide, une slide noire, la carte Calyra sur une tuile.
  if (!post.slides[0].photos) throw new Error(`${id} : collage : la couverture est un collage de 4 photos`);
  if (post.slides.slice(1).some((s) => s.type !== "collage" && s.type !== "noir" && s.type !== "calyra")) throw new Error(`${id} : collage : des collages, une slide noire et la slide Calyra`);
  if (post.slides.length < 3 || post.slides.length > 6) throw new Error(`${id} : collage : 3 à 6 slides (trouvé ${post.slides.length})`);
  for (const [i, s] of post.slides.entries()) if ((s.type === "collage" || s.photos) && s.photos?.length !== 4) throw new Error(`${id} slide ${i + 1} : un collage a 4 photos`);
} else if (post.format === "jour") {
  // Les « Leg day / Back day » de @kenziefit7 : la couverture en puces, un exercice par slide sur une salle sombre, la slide Calyra au milieu.
  if (!post.slides[0].jour) throw new Error(`${id} : jour : la couverture est en puces (jour: true)`);
  if (post.slides.slice(1).some((s) => s.type !== "exercice" && s.type !== "calyra")) throw new Error(`${id} : jour : après la couverture, des exercices et la slide Calyra`);
  if (post.slides.length < 6 || post.slides.length > 10) throw new Error(`${id} : jour : 6 à 10 slides (trouvé ${post.slides.length})`);
  for (const [i, s] of post.slides.entries()) if (s.type === "calyra" && !s.fond) throw new Error(`${id} slide ${i + 1} : jour : la slide Calyra sur la salle sombre (fond)`);
} else if (post.format === "plan") {
  // Les plans de séances de @kenziefit7 : la couverture photo, des cartes de séance (6 exercices, un bonus), la slide Calyra au milieu.
  if (post.slides.slice(1).some((s) => s.type !== "plan" && s.type !== "calyra")) throw new Error(`${id} : plan : après la couverture, des cartes de séance et la slide Calyra`);
  if (post.slides.length < 5 || post.slides.length > 8) throw new Error(`${id} : plan : 5 à 8 slides (trouvé ${post.slides.length})`);
} else if (post.format === "cartes") {
  // Les infographies de @kenziefit7 (« screenshots every gym girl needs ») : la couverture photo, des cartes (lignes, tuiles ou colonnes), la slide Calyra au milieu.
  if (post.slides.slice(1).some((s) => s.type !== "carte" && s.type !== "calyra")) throw new Error(`${id} : cartes : après la couverture, des cartes et la slide Calyra`);
  if (post.slides.length < 5 || post.slides.length > 10) throw new Error(`${id} : cartes : 5 à 10 slides (trouvé ${post.slides.length})`);
} else if (post.format === "photos") {
  // Un journal en photos : la couverture, des photos plein cadre avec leur texte, la slide Calyra (sur une photo de repas) au milieu.
  if (post.slides.slice(1).some((s) => s.type !== "photo" && s.type !== "calyra")) throw new Error(`${id} : photos : après la couverture, des photos et la slide Calyra`);
  if (post.slides.length < 5 || post.slides.length > 12) throw new Error(`${id} : photos : 5 à 12 slides (trouvé ${post.slides.length})`);
  for (const [i, s] of post.slides.entries()) if (s.type === "calyra" && !s.fond) throw new Error(`${id} slide ${i + 1} : photos : la slide Calyra sur une photo de repas (fond)`);
} else throw new Error(`${id} : le format (programme, liste, collage, jour, plan, cartes ou photos)`);
// Chaque image : dans images/, jamais deux fois, avec son origine (`images` du post : générée, modèle et prompt).
const images = post.slides.flatMap(photosSlide);
for (const [i, s] of post.slides.entries()) {
  for (const p of photosSlide(s)) {
    if (!/^images\/(exercices|photos)\//.test(p)) throw new Error(`${id} slide ${i + 1} : l'image vient de images/exercices/ ou images/photos/ (${p})`);
    const o = post.images?.[p];
    if (!o?.source || (/génér/.test(o.source) && (!o.modele || !o.prompt))) throw new Error(`${id} slide ${i + 1} : origine manquante (\`images\` du post : source, et pour une image générée son modèle et son prompt) pour ${p}`);
  }
}
if (new Set(images).size !== images.length) throw new Error(`${id} : une image sert deux fois`);
// Calyra n'est écrite que sur sa slide, toujours avec le mot « appli » de la langue ;
// nulle part un autre compteur de calories (Micron, la sienne, compris) ni une autre appli de l'OS.
const CONCURRENTES = /\bmicron\b|cal\s?ai\b|myfitnesspal|my\s+fitness\s+pal|yazio|lose\s?it\b|lifesum|foodvisor|cronometer|fatsecret|macrofactor|\bnoom\b|\bfitia\b|\bsnapcalorie|sophia|atala|artura|micabo|unswipe/i;
const conc = post.slides.flatMap((s, i) => (langues.some((l) => CONCURRENTES.test(textesSlide(s, l))) ? [i + 1] : []));
if (conc.length) throw new Error(`${id} : une autre appli est citée (slides ${conc.join(", ")}) : seulement Calyra, sur sa slide`);
const concLeg = langues.filter((l) => CONCURRENTES.test(post.legendes[l] ?? "") || CONCURRENTES.test(post.titre[l] ?? ""));
if (concLeg.length) throw new Error(`${id} : une autre appli dans le titre ou la légende (${concLeg.join(", ")})`);
const ailleurs = post.slides.flatMap((s, i) => (i !== app[0] && langues.some((l) => /calyra/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Calyra citée hors de sa slide (${ailleurs.join(", ")})`);
const MOT_APPLI: Record<string, RegExp> = { fr: /appli\s+Calyra/i, en: /Calyra\s+app|app\s+like\s+Calyra/i, de: /Calyra-App/i, it: /app\s+Calyra/i, ro: /aplicați(a|ei)\s+Calyra/i, hu: /Calyra\s+(app|alkalmazás)/i, sr: /aplikacij\w*\s+Calyra/i };
const sansMot = langues.filter((l) => !(MOT_APPLI[l] ?? /app/i).test(textesSlide(post.slides[app[0]], l)));
if (sansMot.length) throw new Error(`${id} : sur sa slide, Calyra va avec le mot « appli » de la langue (${sansMot.join(", ")})`);
const enLegende = langues.filter((l) => /calyra/i.test(post.legendes[l] ?? "") || /calyra/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas de Calyra dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
// Jamais un @ ni son nom.
const arobase = post.slides.flatMap((s, i) => (langues.some((l) => /@|maya\.?muscu/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (arobase.length) throw new Error(`${id} : pas de @ ni de nom de compte sur les slides (${arobase.join(", ")})`);
// Les garde-fous de Calyra (pods/CALYRA.md, assouplis le 01/12), dans toutes les langues,
// slides, titre et légende. Permis : la perte de poids, le déficit, les chiffres de calories
// et de macros d'un repas, un objectif personnel en témoignage, « tracker ». Interdits : une
// promesse chiffrée garantie, l'extrême, le médical, « exact » / « au gramme près ».
const tout = (l: string) => [post.titre[l] ?? "", post.legendes[l] ?? "", ...post.slides.map((s) => textesSlide(s, l))].join(" — ");
const DUREE = "(jours?|semaines?|mois|days?|weeks?|months?|tage?n?|wochen?|monate?n?|giorni|settimane|mesi|zile|s[ăa]pt[ăa]m[âa]ni|luni|nap(ig|alatt)?|h[ée]t(ig|alatt)?|h[óo]nap(ig|alatt)?|dana|nedelj[ae]|meseci)";
const GARDE_FOUS: [string, RegExp][] = [
  ["une promesse chiffrée garantie", new RegExp(`-\\s?\\d+\\s?(kg|kilos?|lbs?)\\b|\\d+\\s?(kg|kilos?|lbs?)\\b[^.—]{0,25}?\\b(en|in|în|în|za|alatt|u)\\s?\\d+\\s?${DUREE}|\\bventre plat|flat (belly|stomach|tummy)|flacher? bauch|pancia piatta|burt[ăa] plat[ăa]|lapos has|ravan stomak|sans effort|effortless|ohne anstrengung|senza sforzo|f[ăa]r[ăa] efort|er[őo]fesz[íi]t[ée]s n[ée]lk[üu]l|bez napora|avant\\s*\\/\\s*apr[èe]s|before\\s*\\/\\s*after|vorher\\s*\\/\\s*nachher`, "i")],
  ["l'extrême", /br[ûu]ler ce que|te rattraper|m[ée]riter (ton|tes) repas|sauter (un|le|des) repas|skip(ping)? (a |your )?meals?|burn (it )?off|earn your (meal|food)|mahlzeit(en)? (auslassen|überspringen)|saltare i pasti|s[ăa]ri (peste )?mese|kihagy(ni|od) (az )?[ée]tkez|preskakanje obroka|preskoči(ti)? obrok|je[ûu]ne|fasting|fasten|digiuno|post negru|b[őo]jt|gladovanj|vomi|throw(ing)? up|erbrechen|vomitare|v[ăa]rs|h[áa]ny|povra[ćc]/i],
  ["le médical", /gu[ée]ri[rs]?|\bsoigne[rz]?\b|diagnosti|\bheal(s|ing)?\b|\bcure[sd]?\b|heilen|guarire|vindec|gy[óo]gy[íi]t|izle[čc]i|m[ée]decin|doctor|arzt|medico|medic\b|orvos|lekar|diab[eè]t|cukorbeteg|m[ée]dicament|medication|medikament|farmac|gy[óo]gyszer|\blekov|troubles? alimentaires?|eating disorder|essst[öo]rung|disturbi alimentari|tulbur[ăa]ri alimentare|evész?zavar|poreme[ćc]aj ishrane/i],
  ["« exact », « au gramme près »", /\bexacte?s?\b|au gramme pr[èe]s|100\s?%\s?pr[ée]cis|\bexact(ly)?\b|to the gram|100\s?% accurate|grammgenau|\bgenau(e|en)?\b|esatt[oaie]|al grammo|exact[ăe]?\b|la gram|pontos(an)?\b|grammra pontos|ta[čc]n[oa]\b|do grama/i],
];
for (const [quoi, re] of GARDE_FOUS) {
  const ou = langues.filter((l) => re.test(tout(l)));
  if (ou.length) throw new Error(`${id} : ${quoi} (pods/CALYRA.md) : ${ou.join(", ")} (« ${tout(ou[0]).match(re)?.[0]} »)`);
}
// Jamais une formule de pub.
const PUB = /t[ée]l[ée]charge|lien en bio|gratuit|essai gratuit|la meilleure appli|r[ée]volutionnaire|\bdownload|link in (my |der )?bio|\bfree\b|free trial|the best app|herunterladen|kostenlos|scarica|gratis|la migliore app|descarc[ăa]|gratuit[ăa]?|cea mai bun[ăa] aplica|let[öo]lt|ingyenes|preuzmi|besplatn|najbolja aplikacija|abonnement|subscription|\babo\b|abbonamento|abonament|el[őo]fizet[ée]s|pretplat|essaie (l[’']appli|calyra)|try (the )?calyra|probier (die )?calyra|prova (l[’']app|calyra)|[îi]ncearc[ăa] (aplica|calyra)|pr[óo]bald ki|isprobaj|\b@/i;
const pub = langues.filter((l) => PUB.test(textesSlide(post.slides[app[0]], l)) || PUB.test(post.legendes[l] ?? ""));
if (pub.length) throw new Error(`${id} : formule de pub (télécharger, essayer, lien en bio, gratuit, abonnement, la meilleure appli, @) : ${pub.join(", ")}`);

const decks: Record<string, { hashtags: string; slides: { position: number; jpeg_base64: string; position_app?: "calyra" }[] }> = {};
for (const langue of langues) {
  const slides = [];
  for (const [i, s] of post.slides.entries()) {
    const jpeg = await rendreSlide(post, s, langue);
    const restes = metadonneesRestantes(jpeg);
    if (restes.length) throw new Error(`${langue} #${i + 1} : métadonnées ${restes.join(", ")}`);
    slides.push({ position: i + 1, jpeg_base64: jpeg.toString("base64"), ...(estSlideApp(s) ? { position_app: "calyra" as const } : {}) });
  }
  decks[langue] = { hashtags: post.legendes[langue], slides };
}

// Les textes lus par la note de pertinence : chaque slide, dans l'ordre.
const textes = post.slides.map((s) => textesSlide(s, LANGUE_SOURCE)).filter(Boolean);

// L'OS refuse deux contenus de même source_url, et plusieurs originaux
// partent du même post de @maya.muscu : chacun TOUJOURS avec « ?variante=<id> ».
const sourceUrl = post.source?.url ? `${post.source.url.split("?")[0]}?variante=${id}` : post.source?.url;

const corps = {
  action: "deposer",
  pod: POD,
  // Un full test (accroche neuve) part sans le post modèle : un original en images finies, rang fixe.
  source_url: post.type_bleo === "full_test" ? null : sourceUrl,
  source_id: post.id,
  source_vues: post.type_bleo === "full_test" ? undefined : post.source?.vues,
  titre: post.titre[LANGUE_SOURCE].slice(0, 160),
  langue_source: LANGUE_SOURCE,
  musique_url: post.musique.url,
  musique_titre: post.musique.titre,
  textes,
  decks,
  // BLEO (pods/ROUTINE.md §5) : jugé au guichet sur la boîte du label ; refusé avec un code sinon.
  ...(post.type_bleo ? { type_bleo: post.type_bleo, ...(post.parent_contenu_id ? { parent_contenu_id: post.parent_contenu_id } : {}) } : {}),
};

if (essai) {
  mkdirSync(essai, { recursive: true });
  writeFileSync(join(essai, `${id}.depot.json`), JSON.stringify(corps));
  console.log(`${id} : écrit dans ${essai} (${Object.keys(decks).join(", ")}, slide Calyra #${app[0] + 1})`);
} else {
  const r = await appelPod<{ id?: string; langues?: string[]; applications?: Record<string, string[]> }>(corps);
  if (!r.ok) throw new Error(`${id} : dépôt refusé : ${r.error}`);
  console.log(`${id} : déposé (livraison ${r.id}) · langues ${r.langues?.join(", ")}${r.applications ? ` · applications ${JSON.stringify(r.applications)}` : ""}`);
}
