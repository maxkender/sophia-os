// Usage : npm run livrer -- <id> [--langues en,hu] [--complement] [--qualite 92] [--essai <dossier>]
//
// Rend le remake posts/<id>.json dans les langues du podz (`LANGUES` : les 7 du
// palier 1) et le DÉPOSE dans la file de validation de l'OS (fonction Edge
// `pods`, action `deposer`). Un deck incomplet arrête la livraison : chaque
// compte du label poste dans une seule langue. Rien n'est diffusé avant
// validation (à la main, ou toute seule 1 h après le dépôt).
//
// Le label du podz (biendicho_bovary) sert Bovary seule. LA slide Bovary :
// - dans ses cartes vertes, SA slide de marque (son logo « b », « Sígueme para
//   hablar cada día mejor · @biendicho.app »), à la même place (sa DERNIÈRE) :
//   son texte, son « Sígueme… » devenu « Descarga Bovary… », le logo de
//   Bovary, le badge App Store dans la langue (`type: "app"`) ;
// - dans ses portraits « caballero », qui n'ont pas de slide de marque, UNE
//   slide AJOUTÉE à la fin dans le même gabarit (`type: "retrato_app"`) : la
//   phrase nomme Bovary, le badge App Store dessous ;
// marquée `position_app: "bovary"` dans le deck. Sa marque en haut des cartes
// (« bien dicho ») est le nom de Bovary : c'est une image, pas un texte ; les
// textes ne nomment Bovary que sur la slide Bovary.
// Contrôles, dans chaque langue :
// - la slide 1 est sa couverture (`portada`) ou son premier portrait
//   (`retrato`) ; une seule slide Bovary, la DERNIÈRE ; elle nomme Bovary ;
// - Bovary nulle part ailleurs dans les textes, ni dans le titre ni dans la
//   légende TikTok ;
// - rien de sa marque : ni Bien Dicho, ni @biendicho.app, ni « sígueme » ;
//   jamais une autre appli ; aucun @ ; ni Google Play (Bovary n'y est pas) ;
// - ses portraits : un portrait du domaine public du Met
//   (images/fonds/met-<objet>.jpg, `npm run fond`), avec sa provenance ; LE
//   MÊME sur chaque slide du post, comme chez elle.
//
// Environnement : POD_JETON. --essai écrit le corps de la requête sur disque
// au lieu de l'envoyer. --qualite : la qualité JPEG (92 ; baisse-la si l'OS
// répond HTTP 546, corps trop lourd).

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { appelPod, LANGUE_SOURCE, LANGUES, languesDuLabel, POD } from "./api.ts";
import { metadonneesRestantes } from "./metadonnees.ts";
import { BADGE, estSlideApp, languesCompletes, lirePost, RACINE, rendreSlide, textesSlide } from "./slides.ts";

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

// Le gabarit : ses cartes vertes, ou ses portraits.
const types = new Set(post.slides.map((s) => s.type));
const caballero = post.gabarit === "caballero";
if (caballero ? [...types].some((t) => t !== "retrato" && t !== "retrato_app") : [...types].some((t) => t === "retrato" || t === "retrato_app")) throw new Error(`${id} : un seul gabarit par post (« ${post.gabarit} » : ${caballero ? "retrato, retrato_app" : "portada, palabra, app"})`);
if (post.slides[0].type !== (caballero ? "retrato" : "portada")) throw new Error(`${id} : la slide 1 est ${caballero ? "son premier portrait (`retrato`)" : "sa couverture (`portada`)"}`);
// La slide Bovary : une seule, la dernière.
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide Bovary (trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
const pApp = app[0];
if (pApp !== post.slides.length - 1) throw new Error(`${id} : la slide Bovary est la dernière (sa slide de marque, ou ajoutée à la fin de ses portraits)`);
const sApp = post.slides[pApp];
const sansNom = langues.filter((l) => !/Bovary/.test(textesSlide(sApp, l)));
if (sansNom.length) throw new Error(`${id} : la slide Bovary nomme Bovary (${sansNom.join(", ")})`);
const sansBadge = langues.filter((l) => !BADGE[l]);
if (sansBadge.length) throw new Error(`${id} : pas de badge App Store en ${sansBadge.join(", ")} (BADGE de slides.ts)`);

// Ses portraits : un portrait du domaine public du Met, le même sur chaque slide, avec sa provenance.
const UN_FOND = /^images\/fonds\/met-(\d+)\.jpg$/;
const fonds = new Set<string>();
for (const [i, s] of post.slides.entries()) {
  if (s.type !== "retrato" && s.type !== "retrato_app") continue;
  const m = s.fond?.match(UN_FOND);
  if (!s.fond || !m) throw new Error(`${id} slide ${i + 1} : le fond est un portrait du Met (images/fonds/met-<objet>.jpg, npm run fond)`);
  if (!existsSync(join(RACINE, s.fond))) throw new Error(`${id} slide ${i + 1} : ${s.fond} manquant`);
  fonds.add(s.fond);
  const o = post.images?.[s.fond];
  if (!o || o.source !== "met" || o.objet !== Number(m[1]) || !/^https:\/\/www\.metmuseum\.org\//.test(o.url ?? "") || !o.titre || !o.artiste) throw new Error(`${id} slide ${i + 1} : provenance manquante (\`images\` du post : source met, objet, titre, artiste, date, url ; npm run fond l'affiche) pour ${s.fond}`);
}
if (fonds.size > 1) throw new Error(`${id} : un seul portrait par post, comme chez elle (trouvé ${[...fonds].join(", ")})`);

// Les textes.
const tout = (l: string) => [post.titre[l] ?? "", post.legendes[l] ?? "", ...post.slides.map((s) => textesSlide(s, l))].join(" \n ");
const ailleurs = post.slides.flatMap((s, i) => (i !== pApp && langues.some((l) => /bovary/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Bovary citée hors de sa slide (${ailleurs.join(", ")})`);
const enLegende = langues.filter((l) => /bovary/i.test(post.legendes[l] ?? "") || /bovary/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas de Bovary dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
// Rien de sa marque : son appli (Bien Dicho), son compte, son « sígueme » ; son « lien en bio » ; Google Play (Bovary n'y est pas).
const SA_PUB = /bien ?dicho|s[ií]gueme|link in bio|link en (la )?bio|link na bio|linkte|biyografi|google play/iu;
const saPub = langues.filter((l) => SA_PUB.test(tout(l)));
if (saPub.length) throw new Error(`${id} : sa pub reste (${saPub.join(", ")} : « ${tout(saPub[0]).match(SA_PUB)?.[0]} ») : son appli et sa bio disparaissent`);
const AUTRES = /\b(Bien Dicho|Swann|MyVocab|Fluency|Vocabulary Builder|Word of the Day app|Rhetoric app|Elevate app|Wordup|Vocabulary\.com|Magoosh|Duolingo|Babbel|Memrise|Busuu|ChatGPT|Sophia|Artura|Atala|Calyra|micabo|Notion)\b/;
const conc = langues.filter((l) => AUTRES.test(tout(l)));
if (conc.length) throw new Error(`${id} : une autre appli est citée (${conc.join(", ")} : « ${tout(conc[0]).match(AUTRES)?.[0]} ») : seulement Bovary, sur sa slide`);
// Jamais un @ ni son nom.
const arobase = langues.filter((l) => /@|biendicho/i.test(tout(l)));
if (arobase.length) throw new Error(`${id} : aucun @ ni son nom (${arobase.join(", ")})`);
// Ni prix, ni lien, ni formule de pub.
const INTERDIT = /link in (my )?bio|\bfor free\b|\bfree (app|trial|download)|\bit.?s free\b|the best app|subscription|\$\s?\d|\d\s?(€|\$)|ingyenes|besplatn|gratis|gratuit|la migliore app|grátis|link na bio|melhor app|la mejor app|la mejor aplicación|najbolja aplikacija|legjobb app|ücretsiz|en iyi uygulama|za darmo|najlepsza aplikacja/i;
const pub = langues.filter((l) => INTERDIT.test(tout(l)));
if (pub.length) throw new Error(`${id} : formule interdite : ${pub.join(", ")} (« ${tout(pub[0]).match(INTERDIT)?.[0]} »)`);

const decks: Record<string, { hashtags: string; slides: { position: number; jpeg_base64: string; position_app?: "bovary" }[] }> = {};
let octets = 0;
for (const langue of langues) {
  const slides = [];
  for (const [i, s] of post.slides.entries()) {
    const jpeg = await rendreSlide(post, s, langue, qualite);
    const restes = metadonneesRestantes(jpeg);
    if (restes.length) throw new Error(`${langue} #${i + 1} : métadonnées ${restes.join(", ")}`);
    octets += jpeg.length;
    slides.push({ position: i + 1, jpeg_base64: jpeg.toString("base64"), ...(i === pApp ? { position_app: "bovary" as const } : {}) });
  }
  decks[langue] = { hashtags: post.legendes[langue], slides };
}

// Les textes lus par la note de pertinence : chaque slide, dans l'ordre.
const textes = [post.titre[LANGUE_SOURCE], ...post.slides.map((s) => textesSlide(s, LANGUE_SOURCE)).filter(Boolean)];

// L'OS refuse deux contenus de même source_url, et plusieurs remakes peuvent
// partir du même post de @biendicho.app : chacun TOUJOURS avec « ?variante=<id> ».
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
  console.log(`${id} : écrit dans ${essai} (${Object.keys(decks).join(", ")} ; slide Bovary #${pApp + 1} ; ${mo} Mo de JPEG, qualité ${qualite})`);
} else {
  const r = await appelPod<{ id?: string; langues?: string[] }>(corps);
  if (!r.ok) throw new Error(`${id} : dépôt refusé : ${r.error}${/546/.test(r.error ?? "") ? ` (corps trop lourd : ${mo} Mo ; relance avec --qualite ${qualite - 8}, ou livre en deux fois avec --langues puis --complement)` : ""}`);
  console.log(`${id} : déposé (livraison ${r.id}) · langues ${r.langues?.join(", ")} · ${mo} Mo, qualité ${qualite}`);
}
