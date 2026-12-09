// Usage : npm run livrer -- <id> [--langues en] [--complement] [--essai <dossier>]
//
// Rend le remake posts/<id>.json dans les langues du podz (`LANGUES` : les 7 du
// palier 1) et le DÉPOSE dans la file de validation de l'OS (fonction Edge
// `pods`, action `deposer`). Rien n'est diffusé avant validation (à la main, ou
// toute seule 1 h après le dépôt, 0881).
//
// Le label du pod (modernman_calyra) sert Calyra seule : un deck par langue, LA
// slide Calyra marquée `position_app: "calyra"` : une seule, à la place de sa
// slide d'appli s'il en a une, sinon un point AJOUTÉ au milieu de son post (sur
// son papier recomposé), ni la couverture ni la dernière. Chaque autre slide est
// une de SES slides (@the.modern.man), avec sa provenance ; jamais d'IA.
// Règles de Calyra : pods/CALYRA.md (01/12). Et AUCUN logo ni icône de Calyra
// (Adrien, 02/12 : « pas de logo calyra ») : la vraie capture de l'appli, sans
// le logo ni le nom en tête de l'écran ; pas de fichier logo dans assets/calyra/.
//
// Environnement : POD_JETON. --essai écrit le corps de la requête sur disque
// au lieu de l'envoyer.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { appelPod, LANGUE_SOURCE, LANGUES, languesDuLabel, POD } from "./api.ts";
import { metadonneesRestantes } from "./metadonnees.ts";
import { estSlideApp, languesCompletes, lirePost, logoAbsent, RACINE, rendreSlide, textes as textesDe, textesSlide } from "./slides.ts";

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
// La slide Calyra : une seule, à la place de sa slide d'appli ou ajoutée au milieu, jamais la couverture ni la dernière (pods/CALYRA.md).
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide avec la capture de Calyra (zone « calyra » ; trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
if (post.format !== "remake") throw new Error(`${id} : format « remake »`);
if (app[0] === 0 || app[0] === post.slides.length - 1) throw new Error(`${id} : la slide Calyra n'est ni la couverture ni la dernière (pods/CALYRA.md) : place-la au milieu si sa slide d'appli était la dernière`);
if (post.slides.length < 2 || post.slides.length > 16) throw new Error(`${id} : 2 à 16 slides (trouvé ${post.slides.length})`);
for (const s of post.slides) if (s.zones.filter((z) => z.type === "calyra").length > 1) throw new Error(`${id} : une seule capture de Calyra par slide`);
// Chaque slide : une de SES slides (images/source/<post>/<n>.jpg), jamais deux fois, avec sa provenance ;
// seule la slide Calyra peut être ajoutée, sur son papier recomposé (images/source/<post>/papier.jpg, npm run papier).
// Un de SES comptes modèles : tous ceux de « Posts prouvés à refaire » (`npm run boite`), pas seulement le premier (8/12).
const SES_POSTS = /^https:\/\/www\.tiktok\.com\/@[\w.]+\/photo\/\d+$/;
const provenance = (f: string, ou: string) => {
  const o = post.images?.[f];
  if (!o?.source || !o.url || !SES_POSTS.test(o.url)) throw new Error(`${id} ${ou} : provenance manquante (\`images\` du post : source, url de son post, slide) pour ${f}`);
  if (!existsSync(join(RACINE, f))) throw new Error(`${id} ${ou} : ${f} introuvable`);
};
const images = post.slides.flatMap((s) => (s.image ? [s.image] : []));
for (const [i, s] of post.slides.entries()) {
  if (s.ajoutee) {
    if (!estSlideApp(s)) throw new Error(`${id} slide ${i + 1} : seule la slide Calyra peut être ajoutée`);
    if (s.image || !s.fond || !/^images\/source\/\d+\/papier\.jpg$/.test(s.fond) || s.fond !== post.papier) throw new Error(`${id} slide ${i + 1} : la slide ajoutée part de son papier recomposé (\`fond\` = \`papier\` du post)`);
    provenance(s.fond, `slide ${i + 1}`);
    continue;
  }
  if (!s.image || !/^images\/source\/\d+\/\d+\.jpg$/.test(s.image)) throw new Error(`${id} slide ${i + 1} : l'image est une de ses slides (images/source/<son post>/<n>.jpg, npm run source)`);
  provenance(s.image, `slide ${i + 1}`);
}
if (new Set(images).size !== images.length) throw new Error(`${id} : une de ses slides sert deux fois`);
if (post.slides.filter((s) => s.ajoutee).length > 1) throw new Error(`${id} : une seule slide ajoutée (le point Calyra)`);
if (post.papier) provenance(post.papier, "papier");
// Une pièce (sa flèche) : prise dans une de SES slides du post.
for (const z of post.slides.flatMap((s) => s.zones.filter((z) => z.type === "piece"))) {
  if (!z.de || !/^images\/source\/\d+\/\d+\.jpg$/.test(z.de)) throw new Error(`${id} : la pièce ${z.id} vient d'une de ses slides`);
  provenance(z.de, `pièce ${z.id}`);
}
// AUCUN logo ni icône de Calyra (Adrien, 02/12) : ni fichier logo dans assets/calyra/, ni zone « logo »,
// ni chemin d'image qui en parle, et la tête de la capture (logo et nom) effacée dans chaque langue.
const dossierCalyra = join(RACINE, "assets", "calyra");
const fichiersLogo = existsSync(dossierCalyra) ? readdirSync(dossierCalyra).filter((f) => /logo|icon|icone/i.test(f)) : [];
if (fichiersLogo.length) throw new Error(`${id} : pas de logo de Calyra dans ce podz (assets/calyra/${fichiersLogo[0]}) : « pas de logo calyra » (Adrien, 02/12)`);
const brut = readFileSync(join(RACINE, "posts", `${id}.json`), "utf8");
if (/"type"\s*:\s*"(logo|icone|icon)"/.test(brut) || /logo|icone|icon/i.test(post.slides.flatMap((s) => [s.image ?? "", s.fond ?? "", ...s.zones.map((z) => z.de ?? "")]).join(" "))) {
  throw new Error(`${id} : un logo ou une icône dans le post : « pas de logo calyra » (Adrien, 02/12)`);
}
for (const l of langues) {
  const carte = textesDe(post.slides[app[0]], l)?.carte;
  if (!carte || !(await logoAbsent(carte))) throw new Error(`${id} ${l} : le logo ou le nom de Calyra reste visible en tête de la capture`);
}
const tout = (l: string) => [post.titre[l] ?? "", post.legendes[l] ?? "", ...post.slides.map((s) => textesSlide(s, l))].join(" \n ");
// Calyra n'est écrite que sur sa slide, toujours avec le mot « appli » de la langue ;
// nulle part un autre compteur de calories, une autre appli de l'OS ni leur offre (« reto 21 días »).
const CONCURRENTES = /\b(Maxed ?AI|Abmaxx|Looksmax|Umax|LooksLab|Cal ?AI|MyFitnessPal|Yazio|Lifesum|Foodvisor|Micron|Fastic|Lose It|Noom|Cronometer|FatSecret|Strava|Nike Run Club|Sophia|Atala|Artura)\b/;
const conc = langues.filter((l) => CONCURRENTES.test(tout(l)));
if (conc.length) throw new Error(`${id} : une autre appli est citée (${conc.join(", ")} : « ${tout(conc[0]).match(CONCURRENTES)?.[0]} ») : seulement Calyra, sur sa slide`);
const ailleurs = post.slides.flatMap((s, i) => (i !== app[0] && langues.some((l) => /calyra/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Calyra citée hors de sa slide (${ailleurs.join(", ")})`);
const MOT_APPLI: Record<string, RegExp> = { es: /app\s+Calyra/i, fr: /appli\s+Calyra/i, en: /Calyra\s+app/i, hu: /Calyra\s+alkalmaz[aá]s/i, sr: /aplikacij\w*\s+Calyra/i, it: /app\s+Calyra/i, ro: /aplica[țt]i\w*\s+Calyra/i, "pt-BR": /app\s+Calyra/i, de: /Calyra-App/i, tr: /Calyra\s+uygulama/i };
const sansMot = langues.filter((l) => !(MOT_APPLI[l] ?? /Calyra/).test(textesSlide(post.slides[app[0]], l)));
if (sansMot.length) throw new Error(`${id} : sur sa slide, Calyra va avec le mot « appli » de la langue (${sansMot.join(", ")})`);
const appliAilleurs = langues.filter((l) => l !== "fr" && /\bl.appli\b/i.test(tout(l)));
if (appliAilleurs.length) throw new Error(`${id} : « l'appli » dans une langue qui n'est pas le français (${appliAilleurs.join(", ")})`);
const enLegende = langues.filter((l) => /calyra/i.test(post.legendes[l] ?? "") || /calyra/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas de Calyra dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
// Jamais un @ (son @ ni son nom), ni une marque de ses photos (Nike, Technogym).
const arobase = langues.filter((l) => /@|modern\s*man|the\.modern|nike|technogym/i.test(tout(l)));
if (arobase.length) throw new Error(`${id} : aucun @, ni son nom, ni une marque (${arobase.join(", ")})`);
// Ce qui reste interdit (pods/CALYRA.md) : une promesse garantie, l'extrême, le médical, « exact ».
const INTERDIT: [string, RegExp][] = [
  ["une promesse chiffrée garantie", /-\s?\d+\s?kg\s+(en|in|în|em|za|alatt)\s|ventre plat en|flat (belly|stomach) in|lapos has/i],
  ["l'extrême", /je[uû]ne de|jours? sans manger|days? without eating|sauter (un|des) repas|skip(ping)? meals|vomi|m[ée]riter (ton|son) repas|earn your (meal|food)/i],
  ["le médical", /diab[eè]t|anorex|boulimi|trouble(s)? (du comportement )?alimentaire|eating disorder|m[ée]dicament|medication|gu[ée]rit|soigne/i],
  ["« exact »", /\bexact(e|ly|o|a|ă|an)?\b|au gramme pr[eè]s|100\s?%\s?pr[ée]cis|100\s?% (accurate|precise|preciso|precis)/i],
];
for (const [quoi, re] of INTERDIT) {
  const ou = langues.filter((l) => re.test(tout(l)));
  if (ou.length) throw new Error(`${id} : ${quoi} (pods/CALYRA.md) : ${ou.join(", ")} (« ${tout(ou[0]).match(re)?.[0]} »)`);
}
// Jamais une formule de pub.
const PUB = /t[ée]l[ée]charge|essaie(-la)?\b|lien en bio|gratuit|la meilleure appli|abonnement|\bdownload|\btry it\b|link in (my )?bio|\bfree\b|the best app|subscription|let[öo]lt|ingyenes|preuzmi|besplatn|scarica|gratis|la migliore app|descarc[ăa]|gratuit[ăa]?|baixe|baixar|grátis|link na bio|melhor app|assinatura/i;
const pub = langues.filter((l) => PUB.test(tout(l)));
if (pub.length) throw new Error(`${id} : formule de pub (télécharge, essaie, lien en bio, gratuit, la meilleure appli, abonnement…) : ${pub.join(", ")} (« ${tout(pub[0]).match(PUB)?.[0]} »)`);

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
// partent du même post d'un des deux comptes : chacun TOUJOURS avec « ?variante=<id> ».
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
