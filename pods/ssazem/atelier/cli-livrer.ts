// Usage : npm run livrer -- <id> [--langues en] [--complement] [--essai <dossier>]
//
// Rend le remake posts/<id>.json dans les langues du podz (`LANGUES` : l'anglais)
// et le DÉPOSE dans la file de validation de l'OS (fonction Edge `pods`,
// action `deposer`). Un deck incomplet arrête la livraison : chaque compte du
// label poste dans une seule langue, un post sans la sienne le laisserait à sec.
// Rien n'est diffusé avant validation (à la main, ou toute seule 5 h après).
//
// Le label du pod (ssazem) sert Sophia seule : un deck par langue, LA slide
// Sophia (une phrase qui cite Sophia, son LOGO dessous, jamais une capture de
// l'appli) marquée `position_sophia` : une seule, ni la première ni la dernière.
//
// Environnement : POD_JETON. --essai écrit le corps de la requête sur disque
// au lieu de l'envoyer.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { appelPod, LANGUE_SOURCE, LANGUES, languesDuLabel, POD } from "./api.ts";
import { metadonneesRestantes } from "./metadonnees.ts";
import { estSlideSophia, languesCompletes, lirePost, photosSlide, RACINE, rendreSlide, textesSlide } from "./slides.ts";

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
// La slide Sophia : une seule, ni la première ni la dernière ; 5 ou 6 slides comme chez lui (5 presque toujours).
const sophia = post.slides.flatMap((s, i) => (estSlideSophia(s) ? [i] : []));
if (sophia.length !== 1) throw new Error(`${id} : une seule slide Sophia (trouvé : ${sophia.map((i) => i + 1).join(", ") || "aucune"})`);
if (sophia[0] === 0 || sophia[0] === post.slides.length - 1) throw new Error(`${id} : la slide Sophia n'est ni la première ni la dernière`);
if (post.slides.length < 5 || post.slides.length > 6) throw new Error(`${id} : 5 ou 6 slides (trouvé ${post.slides.length})`);
if (post.slides.some((s) => s.type !== "citation" && s.type !== "sophia")) throw new Error(`${id} : des slides « citation » et une « sophia », rien d'autre`);
// Tout en minuscules, comme chez lui (« i » compris) ; seul Sophia garde sa capitale.
for (const l of langues) {
  for (const [i, s] of post.slides.entries()) {
    const t = textesSlide(post, s, l).replace(/\bSophia\b/g, "");
    const maj = t.match(/[A-Z]/);
    if (maj) throw new Error(`${id} (${l}) slide ${i + 1} : tout en minuscules comme chez lui (« ${maj[0]} » dans « ${t.slice(0, 40)}… »)`);
  }
}
// Chaque photo est une des siennes reprise (`compte` : chemin → son post et sa slide, texte effacé par
// `npm run compte`), une photo de la banque de l'OS (`banque` : chemin → id) ou de Pinterest (`pinterest` : chemin → épingle), jamais deux fois dans le post.
// Aucune image générée (demande d'Adrien du 27/11 : pas d'IA sur ce podz).
const photos = post.slides.flatMap(photosSlide);
const indexCompte = JSON.parse(readFileSync(join(RACINE, "images", "compte", "index.json"), "utf8")) as Record<string, { post: string; slide: number }>;
const fichierPinterest = join(RACINE, "images", "pinterest", "index.json");
const indexPinterest = (existsSync(fichierPinterest) ? JSON.parse(readFileSync(fichierPinterest, "utf8")) : {}) as Record<string, { pin: string }>;
for (const p of photos) {
  if (p.startsWith("images/compte/")) {
    const c = post.compte?.[p];
    if (!c || !indexCompte[p] || indexCompte[p].post !== c.post || indexCompte[p].slide !== c.slide) throw new Error(`${id} : ${p} : sa provenance (\`compte\` du post) doit être celle de images/compte/index.json`);
  } else if (p.startsWith("images/banque/")) {
    if (!post.banque?.[p]) throw new Error(`${id} : ${p} : sans id de la banque (\`banque\` du post)`);
  } else if (p.startsWith("images/pinterest/")) {
    if (!post.pinterest?.[p] || indexPinterest[p]?.pin !== post.pinterest[p]) throw new Error(`${id} : ${p} : sa provenance (\`pinterest\` du post) doit être l'épingle de images/pinterest/index.json`);
  } else throw new Error(`${id} : ${p} : seulement ses photos reprises (images/compte/), la banque de l'OS (images/banque/) ou Pinterest (images/pinterest/), aucune image générée`);
}
if (new Set(photos).size !== photos.length) throw new Error(`${id} : une photo sert deux fois`);
// Jamais une capture de l'appli (demande d'Adrien du 20/11) : seul le logo, posé au rendu.
const captures = photos.filter((p) => /sophia|capture|screen|ecran/i.test(p));
if (captures.length) throw new Error(`${id} : pas de capture de Sophia, seulement son logo (posé au rendu) : ${captures.join(", ")}`);
// Sophia n'est écrite que sur sa slide ; nulle part une concurrente (apprentissage, culture générale, résumés, temps d'écran, bien-être).
const CONCURRENTES = /mochivia|duolingo|kaja|fathom|brilliant|elevate|lumosity|peak\s+brain|imprint|headway|blinkist|wondering|uptime|nibble|quizlet|anki|khan|coursera|udemy|skillshare|masterclass|babbel|busuu|memrise|opal|one ?sec|screenzen|clearspace|freedom|appblock|brick|forest|jomo|refocus|calm\b|headspace|finch|stoic\b|motivation app|i am app/i;
const conc = post.slides.flatMap((s, i) => (langues.some((l) => CONCURRENTES.test(textesSlide(post, s, l))) || langues.some((l) => CONCURRENTES.test(post.legendes[l] ?? "")) ? [i + 1] : []));
if (conc.length) throw new Error(`${id} : une appli concurrente de Sophia est citée (slides ${conc.join(", ")})`);
const ailleurs = post.slides.flatMap((s, i) => (i !== sophia[0] && langues.some((l) => /sophia/i.test(textesSlide(post, s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Sophia citée hors de sa slide (${ailleurs.join(", ")})`);
const absente = langues.filter((l) => !/\bSophia\b/.test(textesSlide(post, post.slides[sophia[0]], l)));
if (absente.length) throw new Error(`${id} : la phrase de la slide Sophia la nomme (« … on Sophia … ») : ${absente.join(", ")}`);
const enLegende = langues.filter((l) => /sophia/i.test(post.legendes[l] ?? "") || /sophia/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas de Sophia dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
// Jamais son @ ni son nom ; jamais une formule de pub (prompt placement_sophia).
const LUI = /ssazem|@/i;
const lui = langues.filter((l) => post.slides.some((s) => LUI.test(textesSlide(post, s, l))) || LUI.test(post.legendes[l] ?? "") || LUI.test(post.titre[l] ?? ""));
if (lui.length) throw new Error(`${id} : ni son @ ni son nom, ni aucun @ (${lui.join(", ")})`);
const PUB = /\bdownload|link in (my )?bio|\bfree\b|the best app|\bapp store\b/i;
const pub = langues.filter((l) => PUB.test(textesSlide(post, post.slides[sophia[0]], l)) || /link in (my )?bio|\bdownload/i.test(post.legendes[l] ?? ""));
if (pub.length) throw new Error(`${id} : formule de pub (download, link in bio, free, the best app, app store) : ${pub.join(", ")}`);

const decks: Record<string, { hashtags: string; slides: { position: number; jpeg_base64: string; position_sophia?: true }[] }> = {};
for (const langue of langues) {
  const slides = [];
  for (const [i, s] of post.slides.entries()) {
    const jpeg = await rendreSlide(post, s, langue);
    const restes = metadonneesRestantes(jpeg);
    if (restes.length) throw new Error(`${langue} #${i + 1} : métadonnées ${restes.join(", ")}`);
    slides.push({ position: i + 1, jpeg_base64: jpeg.toString("base64"), ...(estSlideSophia(s) ? { position_sophia: true as const } : {}) });
  }
  decks[langue] = { hashtags: post.legendes[langue], slides };
}

// Les textes lus par la note de pertinence : chaque slide, dans l'ordre.
const textes = post.slides.map((s) => textesSlide(post, s, LANGUE_SOURCE)).filter(Boolean);

// Deux originaux inspirés du même post d'un compte modèle : l'OS refuse deux
// contenus de même source_url, on les distingue par « ?variante=<id> ».
const anterieurs = readdirSync(join(RACINE, "posts"))
  .filter((f) => /^sz-\d+\.json$/.test(f) && f < `${id}.json`)
  .map((f) => JSON.parse(readFileSync(join(RACINE, "posts", f), "utf8")) as { source?: { url?: string } });
const sourceUrl = anterieurs.some((p) => p.source?.url === post.source?.url && post.source?.url) ? `${post.source?.url}?variante=${id}` : post.source?.url;

const corps = {
  action: "deposer",
  pod: POD,
  // Un full test (accroche neuve) part sans le post modèle : en images finies, rang fixe.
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
  console.log(`${id} : écrit dans ${essai} (${Object.keys(decks).join(", ")}, slide Sophia #${sophia[0] + 1})`);
} else {
  const r = await appelPod<{ id?: string; langues?: string[]; applications?: Record<string, string[]> }>(corps);
  if (!r.ok) throw new Error(`${id} : dépôt refusé : ${r.error}`);
  console.log(`${id} : déposé (livraison ${r.id}) · langues ${r.langues?.join(", ")}${r.applications ? ` · applications ${JSON.stringify(r.applications)}` : ""}`);
}
