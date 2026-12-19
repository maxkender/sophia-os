// Usage : npm run livrer -- <id> [--langues en,hu] [--complement] [--qualite 92] [--essai <dossier>]
//
// Rend le remake posts/<id>.json dans les langues du podz (`LANGUES` : les 7 du
// palier 1) et le DÉPOSE dans la file de validation de l'OS (fonction Edge
// `pods`, action `deposer`). Un deck incomplet arrête la livraison : chaque
// compte du label poste dans une seule langue. Rien n'est diffusé avant
// validation (à la main, ou toute seule 1 h après le dépôt).
//
// Le label du podz (awooga_calyra) sert Calyra seule. LA slide Calyra est SA
// slide de pub d'appli (Depuff AI, LooksLab, Looksmax AI…), à la même place :
// sa case de pub devient la case Calyra dans son style (« CALYRA APP », une
// carte noire comme ses cartes de filtres, son « = » et son visage gardés ;
// Adrien, 16/12 : « tu remplaceras dépuff par calyra »), marquée
// `position_app: "calyra"` dans le deck. Règles : pods/CALYRA.md.
// Contrôles, dans chaque langue :
// - une seule slide Calyra, ni la couverture ni la dernière ; elle nomme
//   « l'appli Calyra » dans la langue et porte la carte Calyra ;
// - Calyra nulle part ailleurs, ni dans le titre ni dans la légende TikTok ;
// - rien de sa pub : ni son appli (Depuff, LooksLab, Looksmax…), ni « link in
//   bio » ; jamais une autre appli ; ni @ ni son nom ;
// - jamais « exact », une promesse, un conseil médical ni une formule de pub ;
// - chaque slide est SA slide, avec sa provenance (une slide Calyra entière :
//   son crème, une photo de la banque de l'OS).
//
// Environnement : POD_JETON. --essai écrit le corps de la requête sur disque
// au lieu de l'envoyer. --qualite : la qualité JPEG (92 ; baisse-la si l'OS
// répond HTTP 546, corps trop lourd).

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { appelPod, LANGUE_SOURCE, LANGUES, languesDuLabel, POD } from "./api.ts";
import { metadonneesRestantes } from "./metadonnees.ts";
import { estSlideApp, languesCompletes, lirePost, rendreSlide, textesSlide } from "./slides.ts";

const args = process.argv.slice(2);
const id = args[0];
if (!id) throw new Error("usage : npm run livrer -- <id> [--langues en,hu] [--complement] [--qualite 92] [--essai <dossier>]");
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const essai = opt("--essai");
const qualite = Number(opt("--qualite") ?? 92);
if (!(qualite >= 60 && qualite <= 95)) throw new Error("--qualite entre 60 et 95");

const post = lirePost(id);
const completes = languesCompletes(post);
// 0654 : la langue source toujours pour un post neuf. --complement : un
// rattrapage (post déjà validé), seulement les langues demandées, sans la
// langue source. Adrien 27/11 : on livre dans TOUTES les langues ouvertes du
// podz (LANGUES), même là où le label n'a pas encore de compte.
const complement = args.includes("--complement");
await languesDuLabel();
const demandees = opt("--langues")?.split(",").map((l) => l.trim()).filter(Boolean) ?? [...LANGUES];
const inconnues = demandees.filter((l) => !(LANGUES as readonly string[]).includes(l));
if (inconnues.length) throw new Error(`${id} : ${inconnues.join(", ")} hors des langues du podz (${LANGUES.join(", ")})`);
const langues = demandees.filter((l) => !(complement && l === LANGUE_SOURCE));
const incompletes = langues.filter((l) => !completes.includes(l));
if (incompletes.length) throw new Error(`${id} : deck ${incompletes.join(", ")} incomplet (titre, légende, chaque texte de chaque slide)`);
if (!completes.includes(LANGUE_SOURCE)) throw new Error(`${id} : le deck ${LANGUE_SOURCE} n'est pas complet`);
if (!complement && !langues.includes(LANGUE_SOURCE)) throw new Error(`${id} : le deck ${LANGUE_SOURCE} part toujours avec un post neuf, ajoute-le à --langues`);
if (!langues.length) throw new Error(`${id} : aucune langue à livrer`);

if (post.format !== "remake") throw new Error(`${id} : format « remake »`);
if (post.slides.length < 4 || post.slides.length > 12) throw new Error(`${id} : 4 à 12 slides, comme les siennes (trouvé ${post.slides.length})`);

// La slide Calyra : une seule, au milieu, la carte de l'appli, une phrase qui nomme l'appli avec le mot « appli » de la langue.
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide Calyra (trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
const pApp = app[0];
if (pApp === 0 || pApp === post.slides.length - 1) throw new Error(`${id} : la slide Calyra n'est ni la couverture ni la dernière slide`);
const sApp = post.slides[pApp];
if (!sApp.carteNoire && !sApp.calyra) throw new Error(`${id} : la slide Calyra porte la carte Calyra (\`carteNoire\` ou \`calyra\`)`);
if (sApp.image === "blanc" && !sApp.photos?.length) throw new Error(`${id} : une slide Calyra entière porte une vraie photo de repas de la banque de l'OS (\`photos\`)`);
// pods/CALYRA.md : « the Calyra app », « a Calyra alkalmazás », « Calyra uygulaması », « aplikacija Calyra », « l'app Calyra », « o app Calyra », « aplikacja Calyra ».
const NOMME: Record<string, RegExp> = {
  en: /\bthe\s+Calyra\s+app\b/i,
  hu: /\bCalyra\s+alkalmazás\w*/i,
  tr: /\bCalyra\s+uygulamas\w*/i,
  sr: /\baplikacij\w*\s+Calyra\b/i,
  it: /\bl[’']app\s+Calyra\b/i,
  "pt-BR": /\bo\s+app\s+Calyra\b/i,
  pl: /\baplikacj\w*\s+Calyra\b/i,
};
const absente = langues.filter((l) => !(NOMME[l] ?? /Calyra/).test(textesSlide(sApp, l)));
if (absente.length) throw new Error(`${id} : la phrase de la slide Calyra nomme « l'appli Calyra » dans la langue (pods/CALYRA.md) : ${absente.join(", ")}`);
const sansCarte = langues.filter((l) => !(sApp.calyra?.carte[l] || sApp.carteNoire?.ligne[l]));
if (sansCarte.length) throw new Error(`${id} : libellés de la carte Calyra manquants : ${sansCarte.join(", ")}`);

// Chaque slide : SA slide (images/source/<son post>/<n>.jpg), jamais deux fois, avec sa provenance.
const SON_POST = /^https:\/\/www\.tiktok\.com\/@[\w.]+\/photo\/\d+$/;
// Sa slide, ou sa slide nettoyée de ses légendes (atelier/nettoyer.py : <n>-net.jpg).
const SA_SLIDE = /^images\/source\/\d+\/\d+(-net)?\.jpg$/;
const vues = new Set<string>();
for (const [i, s] of post.slides.entries()) {
  for (const p of s.photos ?? []) {
    const b = post.images?.[p.src];
    if (!/^images\/banque\/[\w-]+\.jpg$/.test(p.src) || !b?.banque) throw new Error(`${id} slide ${i + 1} : la photo ${p.src} vient de la banque de l'OS (images/banque/, son id dans \`images\`)`);
  }
  if (i === pApp && s.image === "blanc") continue;
  if (!SA_SLIDE.test(s.image)) throw new Error(`${id} slide ${i + 1} : l'image est une de ses slides (images/source/<son post>/<n>.jpg, npm run source)`);
  if (vues.has(s.image)) throw new Error(`${id} : sa slide ${s.image} sert deux fois`);
  vues.add(s.image);
  const o = post.images?.[s.image];
  if (!o?.source || !o.url || !SON_POST.test(o.url) || !o.slide) throw new Error(`${id} slide ${i + 1} : provenance manquante (\`images\` du post : source, url de son post, slide) pour ${s.image}`);
}

// Les textes.
const tout = (l: string) => [post.titre[l] ?? "", post.legendes[l] ?? "", ...post.slides.map((s) => textesSlide(s, l))].join(" \n ");
const ailleurs = post.slides.flatMap((s, i) => (i !== pApp && langues.some((l) => /calyra/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Calyra citée hors de sa slide (${ailleurs.join(", ")})`);
const enLegende = langues.filter((l) => /calyra/i.test(post.legendes[l] ?? "") || /calyra/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas de Calyra dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
// Rien de sa pub : son appli, sa bio.
// (« bio » seul : pas au milieu d'un mot, « LÁBIO » compris.)
const SA_PUB = /de-?puff|debloat|looks ?lab|looksmax|prookie|umax|link in bio|(?<!\p{L})bio(?!\p{L})|link na bio|linkte|bağlantı|biyografi/iu;
const saPub = langues.filter((l) => SA_PUB.test(tout(l)));
if (saPub.length) throw new Error(`${id} : sa pub reste (${saPub.join(", ")} : « ${tout(saPub[0]).match(SA_PUB)?.[0]} ») : son appli et sa bio disparaissent`);
const AUTRES = /\b(MyFitnessPal|Yazio|Lose It|Cronometer|Lifesum|Fastic|Noom|Cal AI|SnapCalorie|Foodvisor|MacroFactor|Carbon|FatSecret|Sophia|Artura|Atala|micabo|ChatGPT|Duolingo|Notion|Pinterest|Flo)\b/;
const conc = langues.filter((l) => AUTRES.test(tout(l)));
if (conc.length) throw new Error(`${id} : une autre appli est citée (${conc.join(", ")} : « ${tout(conc[0]).match(AUTRES)?.[0]} ») : seulement Calyra, sur sa slide`);
// Jamais un @ ni son nom.
const arobase = langues.filter((l) => /@|awooga/i.test(tout(l)));
if (arobase.length) throw new Error(`${id} : aucun @ ni son nom (${arobase.join(", ")})`);
// pods/CALYRA.md : ni promesse, ni « exact », ni conseil médical, ni formule de pub.
const INTERDIT = /\bexact|\bprecis|\bprécis|pontos|precizi|\bguarante|garant|\bcure\b|\bheal(?:s|ing|ed)?\b|\blose \d+|\bgain \d+|\d+ ?kg in|\bdiagnos|\bdoctor\b|\bdownload|link in (my )?bio|\bfor free\b|\bfree (app|trial|download)|\bit.?s free\b|the best app|\btry it\b|subscription|let[öo]lt|ingyenes|preuzmi|besplatn|scarica|gratis|gratuit|la migliore app|baixe|baixar|grátis|link na bio|melhor app|\bindir\b|ücretsiz|en iyi uygulama|pobierz|za darmo|dokładn|najlepsza aplikacja/i;
const pub = langues.filter((l) => INTERDIT.test(tout(l)));
if (pub.length) throw new Error(`${id} : formule interdite (pods/CALYRA.md) : ${pub.join(", ")} (« ${tout(pub[0]).match(INTERDIT)?.[0]} »)`);

const decks: Record<string, { hashtags: string; slides: { position: number; jpeg_base64: string; position_app?: "calyra" }[] }> = {};
let octets = 0;
for (const langue of langues) {
  const slides = [];
  for (const [i, s] of post.slides.entries()) {
    const jpeg = await rendreSlide(post, s, langue, qualite);
    const restes = metadonneesRestantes(jpeg);
    if (restes.length) throw new Error(`${langue} #${i + 1} : métadonnées ${restes.join(", ")}`);
    octets += jpeg.length;
    slides.push({ position: i + 1, jpeg_base64: jpeg.toString("base64"), ...(i === pApp ? { position_app: "calyra" as const } : {}) });
  }
  decks[langue] = { hashtags: post.legendes[langue], slides };
}

// Les textes lus par la note de pertinence : chaque slide, dans l'ordre.
const textes = [post.titre[LANGUE_SOURCE], ...post.slides.map((s) => textesSlide(s, LANGUE_SOURCE)).filter(Boolean)];

// L'OS refuse deux contenus de même source_url, et plusieurs remakes peuvent
// partir du même post de @awoogaworld : chacun TOUJOURS avec « ?variante=<id> ».
const sourceUrl = post.source?.url ? `${post.source.url.split("?")[0]}?variante=${id}` : post.source?.url;

const corps = {
  action: "deposer",
  pod: POD,
  // Un full test (accroche neuve) part sans le post modèle : rang fixe.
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

const mo = (octets / 1e6).toFixed(1);
if (essai) {
  mkdirSync(essai, { recursive: true });
  writeFileSync(join(essai, `${id}.depot.json`), JSON.stringify(corps));
  console.log(`${id} : écrit dans ${essai} (${Object.keys(decks).join(", ")} ; slide Calyra #${pApp + 1} ; ${mo} Mo de JPEG, qualité ${qualite})`);
} else {
  const r = await appelPod<{ id?: string; langues?: string[] }>(corps);
  if (!r.ok) throw new Error(`${id} : dépôt refusé : ${r.error}${/546/.test(r.error ?? "") ? ` (corps trop lourd : ${mo} Mo ; relance avec --qualite ${qualite - 8}, ou livre en deux fois avec --langues puis --complement)` : ""}`);
  console.log(`${id} : déposé (livraison ${r.id}) · langues ${r.langues?.join(", ")} · ${mo} Mo, qualité ${qualite}`);
}
