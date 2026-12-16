// Usage : npm run livrer -- <id> [--langues fr,en] [--complement] [--qualite 92] [--essai <dossier>]
//
// Rend le remake posts/<id>.json dans les langues du podz (`LANGUES` : les 7 du
// palier 1) et le DÉPOSE dans la file de validation de l'OS (fonction Edge
// `pods`, action `deposer`). Un deck incomplet arrête la livraison : chaque
// compte du label poste dans une seule langue. Rien n'est diffusé avant
// validation (à la main, ou toute seule 1 h après le dépôt, 0881).
//
// Le label du podz (maelys_art) sert Artura seule. La slide d'appli est SA
// slide Delesta devenue la slide Artura (Adrien, 07/12), marquée
// `position_app: "artura"` dans le deck. Contrôles, dans chaque langue :
// - une seule slide Artura, jamais la couverture ni la dernière ; elle nomme
//   Artura avec le mot « appli » de la langue et porte son LOGO (un seul, et
//   nulle part ailleurs) ; aucune de ses photos dessus (son icône Delesta ne
//   doit jamais être recopiée) ;
// - Artura nulle part ailleurs, ni dans le titre ni dans la légende TikTok ;
// - jamais Delesta (son nom), ni une autre appli ; ni @ ni son nom ;
// - sur la slide Artura, un témoignage seulement : aucun mot de guérison, de
//   soin, de garantie ni de pourcentage (cure, guaranteed, therapy, treatment…
//   et leurs équivalents dans les 7 langues) ;
// - jamais une formule de pub ;
// - chaque slide est SA slide (ses photos en sont recopiées), avec sa provenance.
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
if (!id) throw new Error("usage : npm run livrer -- <id> [--langues fr,en] [--complement] [--qualite 92] [--essai <dossier>]");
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

// La slide Artura : une seule, jamais la couverture ni la dernière.
if (post.format !== "remake") throw new Error(`${id} : format « remake »`);
if (post.slides.length < 3 || post.slides.length > 12) throw new Error(`${id} : 3 à 12 slides, comme les siennes (trouvé ${post.slides.length})`);
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide Artura (trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
const pApp = app[0];
if (pApp === 0) throw new Error(`${id} : la slide Artura n'est jamais la couverture`);
if (pApp === post.slides.length - 1) throw new Error(`${id} : la slide Artura n'est jamais la dernière`);
const sApp = post.slides[pApp];
const logos = (i: number) => post.slides[i].elements.filter((e) => e.type === "logo").length;
if (logos(pApp) !== 1) throw new Error(`${id} : la slide Artura porte le logo d'Artura, une fois (trouvé ${logos(pApp)})`);
const logosAilleurs = post.slides.flatMap((_, i) => (i !== pApp && logos(i) ? [i + 1] : []));
if (logosAilleurs.length) throw new Error(`${id} : le logo d'Artura hors de sa slide (${logosAilleurs.join(", ")})`);
if (sApp.elements.some((e) => e.type === "photo" || e.type === "rangee")) throw new Error(`${id} : aucune de ses photos sur la slide Artura (son icône Delesta ne se recopie jamais)`);

// Chaque image : SA slide (images/source/<son post>/<n>.jpg), jamais deux fois, avec sa provenance.
// Un de SES comptes modèles : tous ceux de « Posts prouvés à refaire » (`npm run boite`), pas seulement le premier (8/12).
const SON_POST = /^https:\/\/www\.tiktok\.com\/@[\w.]+\/photo\/\d+$/;
const SA_SLIDE = /^images\/source\/\d+\/\d+\.jpg$/;
const vues = new Set<string>();
for (const [i, s] of post.slides.entries()) {
  if (!SA_SLIDE.test(s.image)) throw new Error(`${id} slide ${i + 1} : l'image est une de ses slides (images/source/<son post>/<n>.jpg, npm run source)`);
  if (vues.has(s.image)) throw new Error(`${id} : sa slide ${s.image} sert deux fois`);
  vues.add(s.image);
  const o = post.images?.[s.image];
  if (!o?.source || !o.url || !SON_POST.test(o.url) || !o.slide) throw new Error(`${id} slide ${i + 1} : provenance manquante (\`images\` du post : source, url de son post, slide) pour ${s.image}`);
}

// Les textes.
const tout = (l: string) => [post.titre[l] ?? "", post.legendes[l] ?? "", ...post.slides.map((s) => textesSlide(s, l))].join(" \n ");
// Artura : nommée sur sa slide, avec le mot « appli » de la langue ; nulle part ailleurs.
const APPLI: Record<string, RegExp> = {
  fr: /\bapp\b|\bappli\b|\bapplication\b/i,
  en: /\bapp\b/i,
  hu: /\bapp(ot|ja|ot|nak|pal)?\b|\balkalmazás/i,
  sr: /\baplikacij/i,
  it: /\bapp\b|\bapplicazion/i,
  "pt-BR": /\bapp\b|\baplicativo/i,
  ro: /\baplicați|\baplicati|\bapp\b/i,
  tr: /\buygulama/i,
  pl: /\baplikacj/i,
  el: /εφαρμογ/i,
  sk: /\baplikáci|\baplikacia/i,
  de: /\bapp\b/i,
  cs: /\baplikac/i,
  "es-419": /\bapp\b|\baplicación/i,
};
for (const l of langues) {
  const t = textesSlide(sApp, l);
  if (!/\bArtura\b/.test(t)) throw new Error(`${id} ${l} : la slide Artura nomme Artura`);
  if (!(APPLI[l] ?? /\bapp\b/i).test(t)) throw new Error(`${id} ${l} : la slide Artura dit « appli » dans la langue (« l'app Artura »)`);
}
const ailleurs = post.slides.flatMap((s, i) => (i !== pApp && langues.some((l) => /artura/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Artura citée hors de sa slide (${ailleurs.join(", ")})`);
const enLegende = langues.filter((l) => /artura/i.test(post.legendes[l] ?? "") || /artura/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas d'Artura dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
// Jamais Delesta (Adrien, 07/12 : aucune trace), ni une autre appli (bien-être, méditation, art, apprentissage).
const DELESTA = /d[ée]l[ée]sta|d[ée]leste-toi/i;
const delesta = langues.filter((l) => DELESTA.test(tout(l)));
if (delesta.length) throw new Error(`${id} : Delesta citée (${delesta.join(", ")}) : sa slide Delesta devient la slide Artura, sans aucune trace de Delesta`);
const AUTRES = /\b(Calm|Headspace|Petit BamBou|BetterHelp|Talkspace|Insight Timer|Balance|Finch|Daylio|Reflectly|Rosebud|Stoic|How We Feel|Bearable|Moodfit|Wysa|Woebot|Smartify|DailyArt|Daily Art|Artsy|WikiArt|Google Arts|Arts & Culture|Sophia|Calyra|Atala|micabo|Duolingo|Notion|Pinterest|ChatGPT)\b/;
const conc = langues.filter((l) => AUTRES.test(tout(l)));
if (conc.length) throw new Error(`${id} : une autre appli est citée (${conc.join(", ")} : « ${tout(conc[0]).match(AUTRES)?.[0]} ») : seulement Artura, sur sa slide`);
// Sur la slide Artura : un témoignage, jamais une promesse de guérison, de soin ni de garantie.
const PROMESSE = /\bcure[sd]?\b|\bheal(s|ed|ing)?\b|guarant|therap|treatment|\bforever\b|\d+ ?%|guéri|garanti|thérap|traitement|\bsoign|pour toujours|gyógy|garant|terápi|kezelés|örökre|\bleči|izleč|lečenj|terapij|zauvek|guari|terapi|trattament|per sempre|\bcura[rd]?\b|curou|tratament|para sempre|vindec|pentru totdeauna|tedavi|iyileştir|sonsuza|wylecz|leczeni|na zawsze|θεραπ|εγγυ|για πάντα|vylieč|liečb|navždy|vylé[čc]|léčb|\bheil|behandl|für immer|\bcura\b|curó|tratamiento|para siempre/i;
const promesse = langues.filter((l) => PROMESSE.test(textesSlide(sApp, l)));
if (promesse.length) throw new Error(`${id} : la slide Artura promet (${promesse.join(", ")} : « ${textesSlide(sApp, promesse[0]).match(PROMESSE)?.[0]} ») : un témoignage seulement (« et ça a marché pour moi »)`);
// Jamais un @ ni son nom.
const arobase = langues.filter((l) => /@|maelys|maëlys/i.test(tout(l)));
if (arobase.length) throw new Error(`${id} : aucun @ ni son nom (${arobase.join(", ")})`);
// Jamais une formule de pub.
const PUB = /\bdownload|link in (my )?bio|\bfor free\b|\bfree (app|trial|download)|\bit.?s free\b|the best app|télécharg|lien en bio|gratuit|la meilleure app|let[öo]lt|ingyenes|preuzmi|besplatn|najbolja aplikacija|scarica|gratis|la migliore app|descarc[ăa]|cea mai bun[ăa] aplica|baixe|baixar|grátis|link na bio|melhor app|\bindir|ücretsiz|en iyi uygulama|pobierz|za darmo|darmow|κατέβασ|δωρεάν|stiahni|zadarmo|bezplatn|stáhni|zdarma|herunterlad|runterlad|kostenlos|beste app|descarga|link en (la )?bio|la mejor app/i;
const pub = langues.filter((l) => PUB.test(tout(l)));
if (pub.length) throw new Error(`${id} : formule de pub (${pub.join(", ")} : « ${tout(pub[0]).match(PUB)?.[0]} »)`);

const decks: Record<string, { hashtags: string; slides: { position: number; jpeg_base64: string; position_app?: "artura" }[] }> = {};
let octets = 0;
for (const langue of langues) {
  const slides = [];
  for (const [i, s] of post.slides.entries()) {
    const jpeg = await rendreSlide(post, s, langue, qualite);
    const restes = metadonneesRestantes(jpeg);
    if (restes.length) throw new Error(`${langue} #${i + 1} : métadonnées ${restes.join(", ")}`);
    octets += jpeg.length;
    slides.push({ position: i + 1, jpeg_base64: jpeg.toString("base64"), ...(i === pApp ? { position_app: "artura" as const } : {}) });
  }
  decks[langue] = { hashtags: post.legendes[langue], slides };
}

// Les textes lus par la note de pertinence : chaque slide, dans l'ordre.
const textes = post.slides.map((s) => textesSlide(s, LANGUE_SOURCE)).filter(Boolean);

// L'OS refuse deux contenus de même source_url, et plusieurs remakes peuvent
// partir du même post de @maelys.nrr : chacun TOUJOURS avec « ?variante=<id> ».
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
};

const mo = (octets / 1e6).toFixed(1);
if (essai) {
  mkdirSync(essai, { recursive: true });
  writeFileSync(join(essai, `${id}.depot.json`), JSON.stringify(corps));
  console.log(`${id} : écrit dans ${essai} (${Object.keys(decks).join(", ")} ; slide Artura #${pApp + 1} ; ${mo} Mo de JPEG, qualité ${qualite})`);
} else {
  const r = await appelPod<{ id?: string; langues?: string[] }>(corps);
  if (!r.ok) throw new Error(`${id} : dépôt refusé : ${r.error}${/546/.test(r.error ?? "") ? ` (corps trop lourd : ${mo} Mo ; relance avec --qualite ${qualite - 8}, ou livre en deux fois avec --langues puis --complement)` : ""}`);
  console.log(`${id} : déposé (livraison ${r.id}) · langues ${r.langues?.join(", ")} · ${mo} Mo, qualité ${qualite}`);
}
