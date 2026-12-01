// Usage : npm run livrer -- <id> [--langues en] [--complement] [--essai <dossier>]
//
// Rend l'original posts/<id>.json dans les langues du podz (`LANGUES` : les 7 du palier 1)
// et le DÉPOSE dans la file de validation de l'OS (fonction Edge `pods`,
// action `deposer`). Un deck incomplet arrête la livraison : chaque compte du
// label poste dans une seule langue, un post sans la sienne le laisserait à sec.
// Rien n'est diffusé avant validation (à la main, ou toute seule 1 h après).
//
// Le label du pod (ivy_art) sert Artura seule : un deck par langue, LA slide
// Artura (un point du milieu qui cite Artura, avec son LOGO posé au rendu,
// jamais une capture de l'appli) marquée `position_app: "artura"` : une
// seule. Chaque image est un vrai objet ou une vraie œuvre (Met), avec sa fiche.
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
// La slide Artura : une seule, un point du milieu (ni la couverture, ni le premier point, ni la fin).
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide Artura (trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
if (post.slides[0]?.type !== "couverture") throw new Error(`${id} : la couverture d'abord`);
if (post.slides.slice(1).some((s) => s.type === "couverture")) throw new Error(`${id} : une seule couverture`);
if (post.slides.at(-1)?.type !== "fin") throw new Error(`${id} : la dernière slide est sa phrase de fin (« No dejes que el doomscrolling… »)`);
if (post.slides.some((s) => !["couverture", "idee", "artura", "fin"].includes(s.type))) throw new Error(`${id} : une couverture, des idées, la slide Artura et la fin, rien d'autre`);
const points = post.slides.flatMap((s, i) => (s.type === "idee" || s.type === "artura" ? [i] : []));
if (points.length < 3) throw new Error(`${id} : 3 points au moins, comme lui`);
if (app[0] === points[0] || app[0] === points.at(-1)) throw new Error(`${id} : la slide Artura est un point du milieu (ni le premier, ni le dernier)`);
if (post.slides.length < 5 || post.slides.length > 9) throw new Error(`${id} : 5 à 9 slides, comme lui (trouvé ${post.slides.length})`);
if (!["amarillo", "elegante", "cuaderno"].includes(post.theme)) throw new Error(`${id} : le thème (amarillo, elegante ou cuaderno)`);
// Chaque image : un vrai objet ou une vraie œuvre du domaine public, avec sa fiche (`oeuvres` du post : musée, id), jamais deux fois.
const images = post.slides.flatMap(photosSlide);
for (const [i, s] of post.slides.entries()) {
  for (const p of s.images ?? []) {
    if (p.logo) continue;
    if (!/^images\/(objets|oeuvres)\//.test(p.image)) throw new Error(`${id} slide ${i + 1} : l'image vient de images/objets/ (npm run objet) ou images/oeuvres/ (npm run oeuvre), jamais générée`);
    const f = post.oeuvres?.[p.image];
    if (!f?.musee || !f?.id) throw new Error(`${id} slide ${i + 1} : fiche manquante (\`oeuvres\` du post : musée, id) pour ${p.image}`);
  }
  if (s.type !== "artura" && (s.images ?? []).some((p) => p.logo)) throw new Error(`${id} slide ${i + 1} : le logo d'Artura ne va que sur sa slide`);
}
if (new Set(images).size !== images.length) throw new Error(`${id} : une image sert deux fois`);
// Jamais une capture de l'appli : seul le logo, posé au rendu.
const captures = images.filter((p) => /artura|capture|screenshot/i.test(p));
if (captures.length) throw new Error(`${id} : pas de capture d'Artura, seulement son logo : ${captures.join(", ")}`);
// Artura n'est écrite que sur sa slide ; nulle part une concurrente (applis d'art) ni une autre appli de l'OS.
const CONCURRENTES = /\bspiel\b|smartify|dailyart|daily\s+art|pocket\s+museum|artsy|google\s+arts|arts\s*&\s*culture|art\s*basel|artstory|the\s+art\s+story|magnus|wikiart|sophia|atala|micabo|unswipe|duolingo|headway|imprint|blinkist/i;
const conc = post.slides.flatMap((s, i) => (langues.some((l) => CONCURRENTES.test(textesSlide(s, l))) || langues.some((l) => CONCURRENTES.test(post.legendes[l] ?? "")) ? [i + 1] : []));
if (conc.length) throw new Error(`${id} : une autre appli est citée (slides ${conc.join(", ")}) : seulement Artura, sur sa slide`);
const ailleurs = post.slides.flatMap((s, i) => (i !== app[0] && langues.some((l) => /artura/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Artura citée hors de sa slide (${ailleurs.join(", ")})`);
// Jamais un @ ni son nom.
const arobase = post.slides.flatMap((s, i) => (langues.some((l) => /@|ivy\.\.\.quel/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (arobase.length) throw new Error(`${id} : pas de @ ni de nom de compte sur les slides (${arobase.join(", ")})`);
const enLegende = langues.filter((l) => /artura/i.test(post.legendes[l] ?? "") || /artura/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas d'Artura dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
// Jamais une promesse de soin : l'art aide à regarder, il ne soigne pas (ni trauma guéri, ni thérapie remplacée).
const SOIN = /\b(cure[sd]?|heals? (your )?trauma|replace[sd]? therapy|instead of therapy|treat(s|ment)? (your )?(depression|anxiety|ptsd)|diagnos|cura(r|s)?\b|terapia|ansiedad|depresi[oó]n)/i;
const soin = post.slides.flatMap((s, i) => (langues.some((l) => SOIN.test(textesSlide(s, l))) ? [i + 1] : []));
if (soin.length) throw new Error(`${id} : une promesse de soin (guérir, remplacer une thérapie, traiter) : slides ${soin.join(", ")}`);
// Jamais une formule de pub.
const PUB = /\bdownload|link in (my )?bio|\bfree\b|free trial|the best app|\b@|descarga|gratis|link en (mi )?bio|la mejor app/i;
const pub = langues.filter((l) => PUB.test(textesSlide(post.slides[app[0]], l)) || /link in (my )?bio|\bdownload|link en (mi )?bio|descarga/i.test(post.legendes[l] ?? ""));
if (pub.length) throw new Error(`${id} : formule de pub (download, link in bio, free, the best app, @) : ${pub.join(", ")}`);

const decks: Record<string, { hashtags: string; slides: { position: number; jpeg_base64: string; position_app?: "artura" }[] }> = {};
for (const langue of langues) {
  const slides = [];
  for (const [i, s] of post.slides.entries()) {
    const jpeg = await rendreSlide(post, s, langue);
    const restes = metadonneesRestantes(jpeg);
    if (restes.length) throw new Error(`${langue} #${i + 1} : métadonnées ${restes.join(", ")}`);
    slides.push({ position: i + 1, jpeg_base64: jpeg.toString("base64"), ...(estSlideApp(s) ? { position_app: "artura" as const } : {}) });
  }
  decks[langue] = { hashtags: post.legendes[langue], slides };
}

// Les textes lus par la note de pertinence : chaque slide, dans l'ordre.
const textes = post.slides.map((s) => textesSlide(s, LANGUE_SOURCE)).filter(Boolean);

// L'OS refuse deux contenus de même source_url, et plusieurs originaux
// partent du même post de @ivy...quel : chacun TOUJOURS avec « ?variante=<id> ».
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
  console.log(`${id} : écrit dans ${essai} (${Object.keys(decks).join(", ")}, slide Artura #${app[0] + 1})`);
} else {
  const r = await appelPod<{ id?: string; langues?: string[]; applications?: Record<string, string[]> }>(corps);
  if (!r.ok) throw new Error(`${id} : dépôt refusé : ${r.error}`);
  console.log(`${id} : déposé (livraison ${r.id}) · langues ${r.langues?.join(", ")}${r.applications ? ` · applications ${JSON.stringify(r.applications)}` : ""}`);
}
