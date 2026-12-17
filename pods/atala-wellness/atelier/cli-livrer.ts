// Usage : npm run livrer -- <id> [--langues en] [--complement] [--essai <dossier>]
//
// Rend l'original posts/<id>.json dans les langues du podz (`LANGUES` : l'anglais)
// et le DÉPOSE dans la file de validation de l'OS (fonction Edge `pods`,
// action `deposer`). Un deck incomplet arrête la livraison : chaque compte du
// label poste dans une seule langue, un post sans la sienne le laisserait à sec.
// Rien n'est diffusé avant validation (à la main, ou toute seule 5 h après).
//
// Le label du pod (wellness_run) sert Calyra depuis le 01/12 (Atala avant, en
// pause) : un deck par langue, LA slide Calyra (sa slide pub remplacée : un
// repas sain, la carte calories et macros de Calyra et sa carte d'appli)
// marquée `position_app` : une seule, ni la couverture ni la dernière.
//
// Environnement : POD_JETON. --essai écrit le corps de la requête sur disque
// au lieu de l'envoyer.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { appelPod, LANGUE_SOURCE, LANGUES, languesDuLabel, POD } from "./api.ts";
import { metadonneesRestantes } from "./metadonnees.ts";
import { estSlideApp, languesCompletes, lirePost, photosSlide, RACINE, rendreSlide, textesSlide } from "./slides.ts";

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
// La slide Calyra : une seule, ni la couverture ni la dernière (chez elle, la pub est au milieu).
if (post.slides.some((s) => s.type === "atala")) throw new Error(`${id} : une slide Atala (en pause depuis le 29/11) : refais-la en slide calyra`);
const atala = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (atala.length !== 1) throw new Error(`${id} : une seule slide Calyra (trouvé : ${atala.map((i) => i + 1).join(", ") || "aucune"})`);
if (post.slides[0]?.type !== "couverture") throw new Error(`${id} : la couverture d'abord`);
if (atala[0] === post.slides.length - 1) throw new Error(`${id} : la slide Calyra n'est jamais la dernière`);
if (post.slides.length < 5 || post.slides.length > 9) throw new Error(`${id} : 5 à 9 slides (trouvé ${post.slides.length})`);
// Chaque photo vient de la banque de l'OS (`banque` : chemin → id), jamais deux fois dans le post.
const photos = post.slides.flatMap(photosSlide);
const sansId = photos.filter((p) => !post.banque?.[p]);
if (sansId.length) throw new Error(`${id} : photos sans id de la banque (\`banque\` du post) : ${sansId.join(", ")}`);
if (new Set(photos).size !== photos.length) throw new Error(`${id} : une photo sert deux fois`);
// Calyra n'est écrite que sur sa slide ; nulle part ailleurs, ni une concurrente (dont CleanMenu, son appli),
// ni Atala, Sophia ou Artura (pods/CALYRA.md).
const CONCURRENTES = /cleanmenu|clean\s*menu|\bmicron\b|cal\s?ai\b|myfitnesspal|my\s+fitness\s+pal|yazio|lose\s?it\b|lifesum|foodvisor|cronometer|fatsecret|macrofactor|\bnoom\b|\bfitia\b|snapcalorie|sophia|atala|artura|micabo|unswipe/i;
const conc = post.slides.flatMap((s, i) => (langues.some((l) => CONCURRENTES.test(textesSlide(s, l))) || langues.some((l) => CONCURRENTES.test(post.legendes[l] ?? "")) ? [i + 1] : []));
if (conc.length) throw new Error(`${id} : une autre appli que Calyra est citée (slides ${conc.join(", ")})`);
const ailleurs = post.slides.flatMap((s, i) => (i !== atala[0] && langues.some((l) => /calyra/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Calyra citée hors de sa slide (${ailleurs.join(", ")})`);
const enLegende = langues.filter((l) => /calyra/i.test(post.legendes[l] ?? "") || /calyra/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas de Calyra dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
// pods/CALYRA.md (01/12) : Calyra avec le mot « appli » de la langue, sur sa slide.
const MOT_APPLI: Record<string, RegExp> = {
  en: /calyra app/i, fr: /appli calyra/i, de: /calyra-app/i, it: /app calyra/i,
  hu: /calyra alkalmaz[áa]s/i, ro: /aplica[țt]i[ae] calyra/i, el: /εφαρμογή calyra/i,
  // palier 2 (17/12) : tr, pt-BR, sr (latin), pl, sk, es-419, cs.
  tr: /calyra uygulama/i, "pt-BR": /app calyra/i, sr: /aplikacij\w* calyra/i, pl: /aplikacj\w* calyra/i,
  sk: /aplikáci\w* calyra/i, "es-419": /app calyra/i, cs: /aplikac\w* calyra/i,
};
const sansMot = langues.filter((l) => !(MOT_APPLI[l] ?? /app/i).test(textesSlide(post.slides[atala[0]], l)));
if (sansMot.length) throw new Error(`${id} : sur sa slide, Calyra va avec le mot « appli » de la langue (${sansMot.join(", ")})`);
// Ce qui reste interdit (pods/CALYRA.md, 01/12) : une promesse garantie, l'extrême, le médical, une formule de pub.
const tout = (l: string) => [post.titre[l] ?? "", post.legendes[l] ?? "", ...post.slides.map((s) => textesSlide(s, l))].join(" — ");
const GARDE_FOUS: [string, RegExp][] = [
  ["une promesse garantie", /\bventre plat|flat (belly|stomach|tummy)|flacher? bauch|pancia piatta|burt[ăa] plat[ăa]|lapos has|avant\s*\/\s*apr[èe]s|before\s*\/\s*after|vorher\s*\/\s*nachher|-\s?\d+\s?(kg|kilos?|lbs?)\b/i],
  ["l'extrême", /se faire vomir|sauter (un|le|des) repas|skip(ping)? (a |your )?meals?|m[ée]riter (ton|tes) repas|earn your (meal|food)|burn (it )?off|mahlzeit(en)? (auslassen|überspringen)|saltare i pasti|s[ăa]ri (peste )?mese|kihagy(ni|od) (az )?[ée]tkez/i],
  ["le médical", /diab[èe]t|diabetes|anorex|boulim|bulimi|m[ée]dicament|medication|\bsoigne[rz]?\b|\bcure[sd]?\b|heilen|guarire|vindec|gy[óo]gy[íi]t/i],
  ["une estimation donnée pour exacte", /\bexact\b|au gramme pr[èe]s|100\s?% pr[ée]cis|100\s?% accurate/i],
];
for (const [quoi, re] of GARDE_FOUS) {
  const ou = langues.filter((l) => re.test(tout(l)));
  if (ou.length) throw new Error(`${id} : ${quoi} (pods/CALYRA.md) : ${ou.join(", ")} (« ${tout(ou[0]).match(re)?.[0]} »)`);
}
const PUB = /t[ée]l[ée]charge|lien en bio|gratuit|la meilleure appli|abonnement|\bdownload|link in (my |der )?bio|\bfree\b|the best app|subscription|herunterladen|kostenlos|scarica|gratis|la migliore app|descarc[ăa]|cea mai bun[ăa] aplica|let[öo]lt|ingyenes|κατέβασε|δωρεάν|\b@/i;
const pub = langues.filter((l) => PUB.test(textesSlide(post.slides[atala[0]], l)) || PUB.test(post.legendes[l] ?? ""));
if (pub.length) throw new Error(`${id} : formule de pub (pods/CALYRA.md) : ${pub.join(", ")}`);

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

// Deux originaux inspirés du même post d'un compte modèle : l'OS refuse deux
// contenus de même source_url, on les distingue par « ?variante=<id> ».
const anterieurs = readdirSync(join(RACINE, "posts"))
  .filter((f) => /^aw-\d+\.json$/.test(f) && f < `${id}.json`)
  .map((f) => JSON.parse(readFileSync(join(RACINE, "posts", f), "utf8")) as { source?: { url?: string } });
const sourceUrl = anterieurs.some((p) => p.source?.url === post.source?.url && post.source?.url) ? `${post.source?.url}?variante=${id}` : post.source?.url;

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
  // Remake d'un post prouvé du compte modèle (règle du 6/12, pods/ROUTINE.md §4.4).
  ...(post.remake_de ? { remake_de: post.remake_de } : {}),
};

if (essai) {
  mkdirSync(essai, { recursive: true });
  writeFileSync(join(essai, `${id}.depot.json`), JSON.stringify(corps));
  console.log(`${id} : écrit dans ${essai} (${Object.keys(decks).join(", ")}, slide Calyra #${atala[0] + 1})`);
} else {
  const r = await appelPod<{ id?: string; langues?: string[]; applications?: Record<string, string[]> }>(corps);
  if (!r.ok) throw new Error(`${id} : dépôt refusé : ${r.error}`);
  console.log(`${id} : déposé (livraison ${r.id}) · langues ${r.langues?.join(", ")}${r.applications ? ` · applications ${JSON.stringify(r.applications)}` : ""}`);
}
