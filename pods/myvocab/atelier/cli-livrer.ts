// Usage : npm run livrer -- <id> [--langues en,hu] [--complement] [--qualite 92] [--essai <dossier>]
//
// Rend le remake posts/<id>.json dans les langues du podz (`LANGUES` : les 7 du
// palier 1) et le DÉPOSE dans la file de validation de l'OS (fonction Edge
// `pods`, action `deposer`). Un deck incomplet arrête la livraison : chaque
// compte du label poste dans une seule langue. Rien n'est diffusé avant
// validation (à la main, ou toute seule 1 h après le dépôt ; Bovary encore inactive : rien n'est publié tant qu'elle ne l'est pas).
//
// Le label du podz (myvocab_bovary) sert Bovary seule. LA slide Bovary est SA
// slide de pub d'appli (MyVocab – Learn new words), à la même place (sa
// DERNIÈRE slide) : son texte EXACT, « MyVocab » devenu « Bovary » (Adrien,
// 16/12 : « en gardant exactement le même wording »), une vraie capture de
// Bovary dans la langue dans son téléphone, sa carte blanche de l'App Store
// refaite (logo, nom et sous-titre de la fiche de Bovary dans la langue),
// marquée `position_app: "bovary"` dans le deck.
// Contrôles, dans chaque langue :
// - une seule slide Bovary, jamais la couverture (chez elle : la dernière) ;
//   elle nomme Bovary et porte la carte App Store de Bovary (`magasin`) ;
// - Bovary nulle part ailleurs, ni dans le titre ni dans la légende TikTok ;
// - rien de sa pub : ni son appli (MyVocab, « Improve vocabulary daily »), ni
//   « link in bio » ; jamais une autre appli ; ni @ ni son nom ;
// - chaque slide est SA slide, avec sa provenance ; la capture de Bovary vient
//   de sa fiche App Store, dans la langue.
//
// Environnement : POD_JETON. --essai écrit le corps de la requête sur disque
// au lieu de l'envoyer. --qualite : la qualité JPEG (92 ; baisse-la si l'OS
// répond HTTP 546, corps trop lourd).

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { appelPod, LANGUE_SOURCE, LANGUES, languesDuLabel, POD } from "./api.ts";
import { metadonneesRestantes } from "./metadonnees.ts";
import { capturesSlide, estSlideApp, FICHE, fichierCapture, languesCompletes, lirePost, RACINE, rendreSlide, textesSlide } from "./slides.ts";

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

// La slide Bovary : une seule, jamais la couverture (chez elle : la dernière), la carte App Store de Bovary.
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide Bovary (trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
const pApp = app[0];
if (pApp === 0) throw new Error(`${id} : la slide Bovary n'est jamais la couverture`);
const sApp = post.slides[pApp];
if (!sApp.magasin) throw new Error(`${id} : la slide Bovary porte la carte App Store de Bovary (\`magasin\`)`);
const sansNom = langues.filter((l) => !/Bovary/.test(textesSlide(sApp, l)));
if (sansNom.length) throw new Error(`${id} : la slide Bovary nomme Bovary, comme sa pub nomme son appli (${sansNom.join(", ")})`);
const sansFiche = langues.filter((l) => !FICHE[l]);
if (sansFiche.length) throw new Error(`${id} : pas de fiche App Store de Bovary en ${sansFiche.join(", ")} (FICHE de slides.ts)`);
for (const k of capturesSlide(sApp)) {
  const manque = langues.filter((l) => !existsSync(join(RACINE, fichierCapture(l, k.ecran))));
  if (manque.length) throw new Error(`${id} : capture de Bovary manquante en ${manque.join(", ")} (assets/bovary/captures/)`);
}

// Chaque slide : SA slide (images/source/<son post>/<n>.jpg), jamais deux fois, avec sa provenance.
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
const ailleurs = post.slides.flatMap((s, i) => (i !== pApp && langues.some((l) => /bovary/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Bovary citée hors de sa slide (${ailleurs.join(", ")})`);
const enLegende = langues.filter((l) => /bovary/i.test(post.legendes[l] ?? "") || /bovary/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas de Bovary dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
// Rien de sa pub : son appli (MyVocab, son sous-titre), son « link in bio » (« bio » seul : le serbe « bio je », « était »).
const SA_PUB = /my\s?vocab|improve vocabulary daily|link in bio|link na bio|linkte|biyografi/iu;
const saPub = langues.filter((l) => SA_PUB.test(tout(l)));
if (saPub.length) throw new Error(`${id} : sa pub reste (${saPub.join(", ")} : « ${tout(saPub[0]).match(SA_PUB)?.[0]} ») : son appli et sa bio disparaissent`);
const AUTRES = /\b(MyVocab|Vocabulary Builder|Word of the Day app|Rhetoric app|Elevate app|Wordup|Vocabulary\.com|Magoosh|Duolingo|Babbel|Memrise|Busuu|ChatGPT|Sophia|Artura|Atala|Calyra|micabo|Notion)\b/;
const conc = langues.filter((l) => AUTRES.test(tout(l)));
if (conc.length) throw new Error(`${id} : une autre appli est citée (${conc.join(", ")} : « ${tout(conc[0]).match(AUTRES)?.[0]} ») : seulement Bovary, sur sa slide`);
// Jamais un @ ni son nom.
const arobase = langues.filter((l) => /@|myvocab/i.test(tout(l)));
if (arobase.length) throw new Error(`${id} : aucun @ ni son nom (${arobase.join(", ")})`);
// Ni prix, ni lien, ni formule de pub.
const INTERDIT = /link in (my )?bio|\bfor free\b|\bfree (app|trial|download)|\bit.?s free\b|the best app|subscription|\$\s?\d|\d\s?(€|\$)|ingyenes|besplatn|gratis|gratuit|la migliore app|grátis|link na bio|melhor app|ücretsiz|en iyi uygulama|za darmo|najlepsza aplikacja/i;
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
// partir du même post de @myvocab : chacun TOUJOURS avec « ?variante=<id> ».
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
