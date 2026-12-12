// Usage : npm run livrer -- <id> [--langues en] [--complement] [--essai <dossier>]
//
// Rend le remake posts/<id>.json dans les langues du podz (`LANGUES` : les 7 du
// palier 1) et le DÉPOSE dans la file de validation de l'OS (fonction Edge
// `pods`, action `deposer`). Un deck incomplet arrête la livraison : chaque
// compte du label poste dans une seule langue. Rien n'est diffusé avant
// validation (à la main, ou toute seule 1 h après le dépôt).
//
// Le label du podz (uzglow_calyra) sert Calyra seule : un deck par langue, LA
// slide Calyra (une slide ajoutée au milieu de son collage, sur son blanc : une
// vraie photo de la banque de l'OS, la vraie carte de l'appli, une phrase vraie qui
// nomme « Calyra uygulaması » / « the Calyra app »…)
// marquée `position_app: "calyra"` : une seule, ni la couverture ni la dernière.
// Chaque autre slide est SA slide, avec sa provenance ; jamais une image générée.
// Règles de Calyra : pods/CALYRA.md.
//
// Environnement : POD_JETON. --essai écrit le corps de la requête sur disque
// au lieu de l'envoyer.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { appelPod, LANGUE_SOURCE, LANGUES, languesDuLabel, POD } from "./api.ts";
import { metadonneesRestantes } from "./metadonnees.ts";
import { estSlideApp, languesCompletes, lirePost, rendreSlide, textesSlide } from "./slides.ts";

const args = process.argv.slice(2);
const id = args[0];
if (!id) throw new Error("usage : npm run livrer -- <id> [--langues en] [--complement] [--essai <dossier>]");
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const essai = opt("--essai");

const post = lirePost(id);
const completes = languesCompletes(post);
const complement = args.includes("--complement");
const os = await languesDuLabel();
// Adrien 27/11 : on livre dans TOUTES les langues ouvertes du podz (sa liste LANGUES),
// même là où le label n'a pas encore de compte : le deck attend le compte dans la file.
const utiles = os?.a_livrer ? new Set<string>([...LANGUES]) : null;
const demandees = opt("--langues")?.split(",").map((l) => l.trim()).filter(Boolean) ?? [...LANGUES];
const sansCompte = utiles ? demandees.filter((l) => l !== LANGUE_SOURCE && !utiles.has(l)) : [];
if (sansCompte.length) console.log(`${id} : ${sansCompte.join(", ")} hors des langues du podz : non livré`);
const langues = demandees.filter((l) => !sansCompte.includes(l) && !(complement && l === LANGUE_SOURCE));
const incompletes = langues.filter((l) => !completes.includes(l));
if (incompletes.length) throw new Error(`${id} : deck ${incompletes.join(", ")} incomplet (titre, légende et chaque texte)`);
if (!completes.includes(LANGUE_SOURCE)) throw new Error(`${id} : le deck ${LANGUE_SOURCE} n'est pas complet`);
if (!complement && !langues.includes(LANGUE_SOURCE)) throw new Error(`${id} : le deck ${LANGUE_SOURCE} part toujours avec un post neuf, ajoute-le à --langues`);
if (!langues.length) throw new Error(`${id} : aucune langue à livrer`);
if (post.format !== "remake") throw new Error(`${id} : format « remake »`);
if (post.slides.length < 4 || post.slides.length > 12) throw new Error(`${id} : 4 à 12 slides, comme les siennes (trouvé ${post.slides.length})`);

// La slide Calyra : une seule, au milieu, la carte de l'appli, une phrase qui nomme l'appli avec le mot « appli » de la langue.
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide Calyra (trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
if (app[0] === 0 || app[0] === post.slides.length - 1) throw new Error(`${id} : la slide Calyra n'est ni la couverture ni la dernière slide`);
const sa = post.slides[app[0]];
if (!sa.blocs?.length) throw new Error(`${id} : la slide Calyra a son titre et sa phrase (blocs)`);
// pods/CALYRA.md : « l'appli Calyra », « the Calyra app », « aplikacija Calyra », « a Calyra alkalmazás », « l'app Calyra », « o app Calyra », « aplicația Calyra », « την εφαρμογή Calyra ».
const NOMME: Record<string, RegExp> = {
  fr: /\bl[’']appli Calyra\b/i,
  tr: /\bCalyra uygulamas\w*/i,
  pl: /\baplikacj\w* Calyra\b/i,
  en: /\bthe Calyra app\b/i,
  sr: /\baplikacij\w* Calyra\b/i,
  hu: /\bCalyra alkalmazás\w*/i,
  it: /\bl[’']app Calyra\b/i,
  "pt-BR": /\bo app Calyra\b/i,
  ro: /\baplicați\w* Calyra\b/i,
  el: /εφαρμογή Calyra/i,
};
const absente = langues.filter((l) => !(NOMME[l] ?? /Calyra/).test(textesSlide(sa, l)));
if (absente.length) throw new Error(`${id} : la phrase de la slide Calyra nomme « l'appli Calyra » dans la langue (pods/CALYRA.md) : ${absente.join(", ")}`);
const sansCarte = langues.filter((l) => !sa.calyra?.carte[l]);
if (sansCarte.length) throw new Error(`${id} : libellés de la carte Calyra manquants : ${sansCarte.join(", ")}`);

// Chaque slide : SA slide (images/source/<son post>/<n>.jpg), avec sa provenance ; la slide Calyra
// est son blanc uni, avec une vraie photo de la banque de l'OS (son id dans `images`).
const SON_POST = /^https:\/\/www\.tiktok\.com\/@[\w.]+\/(?:photo|video)\/\d+$/;
for (const [i, s] of post.slides.entries()) {
  for (const p of s.photos ?? []) {
    const b = post.images?.[p.src];
    if (!/^images\/banque\/[\w-]+\.jpg$/.test(p.src) || !b?.banque) throw new Error(`${id} slide ${i + 1} : la photo ${p.src} vient de la banque de l'OS (images/banque/, son id dans \`images\`)`);
  }
  if (i === app[0] && s.image === "blanc") continue;
  if (!/^images\/source\/\d+\/\d+\.jpg$/.test(s.image)) throw new Error(`${id} slide ${i + 1} : l'image est une de ses slides (images/source/<son post>/<n>.jpg, npm run source)`);
  const o = post.images?.[s.image];
  if (!o?.source || !o.url || !SON_POST.test(o.url)) throw new Error(`${id} slide ${i + 1} : provenance manquante (\`images\` du post : source, url de son post, slide) pour ${s.image}`);
  if (s.effacer && !s.fond) throw new Error(`${id} slide ${i + 1} : son texte n'est pas encore retiré (npm run fond -- ${id})`);
}
const autres = post.slides.filter((_, i) => i !== app[0]).map((s) => s.image);
if (new Set(autres).size !== autres.length) throw new Error(`${id} : une de ses slides sert deux fois`);

const tout = (l: string) => [post.titre[l] ?? "", post.legendes[l] ?? "", ...post.slides.map((s) => textesSlide(s, l))].join(" \n ");
// Calyra n'est écrite que sur sa slide ; nulle part une concurrente ni une autre appli de l'OS (pods/CALYRA.md).
const CONCURRENTES = /cal\s?ai\b|myfitnesspal|yazio|lifesum|foodvisor|micron|cronometer|lose\s?it|macrofactor|fatsecret|noom|sophia|atala|artura|micabo|unswipe/i;
const conc = langues.filter((l) => CONCURRENTES.test(tout(l)));
if (conc.length) throw new Error(`${id} : une autre appli est citée (${conc.join(", ")} : « ${tout(conc[0]).match(CONCURRENTES)?.[0]} »)`);
const ailleurs = post.slides.flatMap((s, i) => (i !== app[0] && langues.some((l) => /calyra/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Calyra citée hors de sa slide (${ailleurs.join(", ")})`);
const enLegende = langues.filter((l) => /calyra/i.test(post.legendes[l] ?? "") || /calyra/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas de Calyra dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
const arobase = langues.filter((l) => /@|uz\.?\s?gl+owup/i.test(tout(l)));
if (arobase.length) throw new Error(`${id} : aucun @ ni son nom (${arobase.join(", ")})`);
// pods/CALYRA.md : ni promesse, ni « exact », ni conseil médical, ni formule de pub.
const INTERDIT = /\bexact|\bprecis|\bprécis|pontos|precizi|ακριβ|\bguarante|garant|\bcure\b|\bheal(?:s|ing|ed)?\b|\blose \d+|perd(?:re|i) \d+|\bdiagnos|\bdoctor\b|\bdownload|link in (my )?bio|\bfor free\b|\bfree (app|trial|download)|\bit.?s free\b|the best app|\btry it\b|subscription|let[öo]lt|ingyenes|preuzmi|besplatn|scarica|gratis|gratuit|la migliore app|descarc[ăa]|baixe|baixar|grátis|link na bio|melhor app|κατέβασ|δωρεάν|\bindir\b|ücretsiz|en iyi uygulama|pobierz|za darmo|dokładn|najlepsza aplikacja/i;
const pub = langues.filter((l) => INTERDIT.test(tout(l)));
if (pub.length) throw new Error(`${id} : formule interdite (pods/CALYRA.md) : ${pub.join(", ")} (« ${tout(pub[0]).match(INTERDIT)?.[0]} »)`);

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

// Les textes lus par la note de pertinence : l'accroche (le titre), puis chaque texte.
const textes = [post.titre[LANGUE_SOURCE], ...post.slides.map((s) => textesSlide(s, LANGUE_SOURCE)).filter(Boolean)];
// L'OS refuse deux contenus de même source_url : chaque remake avec « ?variante=<id> ».
const sourceUrl = post.source?.url ? `${post.source.url.split("?")[0]}?variante=${id}` : null;

const corps = {
  action: "deposer",
  pod: POD,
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
  // Un remake d'un post prouvé (pods/ROUTINE.md §4.4) : « remake_de » avec son lien, pour que l'OS le sorte de la liste.
  ...(post.remake_de ? { remake_de: post.remake_de } : {}),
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
