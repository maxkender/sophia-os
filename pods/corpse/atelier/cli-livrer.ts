// Usage : npm run livrer -- <id> [--langues en] [--complement] [--qualite 92] [--essai <dossier>]
//
// Rend le remake posts/<id>.json dans les langues du podz (`LANGUES` : les 7 du
// palier 1) et le DÉPOSE dans la file de validation de l'OS (fonction Edge
// `pods`, action `deposer`). Un deck incomplet arrête la livraison : chaque
// compte du label poste dans une seule langue. Rien n'est diffusé avant
// validation (à la main, ou toute seule 1 h après le dépôt, 0881).
//
// Le label du podz (corpse_sophia_art) sert DEUX applis, Sophia ET Artura (une
// slide par appli, Adrien 02/12). L'OS le prend sous cette forme (voir l'en-tête
// de supabase/functions/pods/index.ts, 0276) :
// - `decks` : le deck SOPHIA de chaque langue, la slide Sophia (son LOGO,
//   jamais une capture de l'appli) marquée `position_sophia` ;
// - `decks_applications.artura` : la variante ARTURA de chaque langue, aux
//   mêmes positions : la slide Artura (son LOGO) à la position de la slide
//   Sophia, marquée `position_app` avec son image, toutes les autres
//   `reprendre` (l'image du deck Sophia).
// Chaque compte du label reçoit la variante de l'appli qu'il promeut. Une
// seule slide d'appli, jamais la couverture ni la dernière ; chaque slide est
// SA slide (ou, pour la slide d'appli, son fond et une de SES images d'un autre
// post), avec sa provenance ; aucune image générée.
//
// Environnement : POD_JETON. --essai écrit le corps de la requête sur disque
// au lieu de l'envoyer. --qualite : la qualité JPEG (92 ; baisse-la si l'OS
// répond HTTP 546, corps trop lourd).

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { APPS, appelPod, LANGUE_SOURCE, LANGUES, languesDuLabel, POD, type App } from "./api.ts";
import { metadonneesRestantes } from "./metadonnees.ts";
import { estSlideApp, languesCompletes, lirePost, rendreSlide, textes, textesSlide } from "./slides.ts";

const args = process.argv.slice(2);
const id = args[0];
if (!id) throw new Error("usage : npm run livrer -- <id> [--langues en] [--complement] [--qualite 92] [--essai <dossier>]");
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const essai = opt("--essai");
const qualite = Number(opt("--qualite") ?? 92);
if (!(qualite >= 60 && qualite <= 95)) throw new Error("--qualite entre 60 et 95");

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
const langues = demandees.filter((l) => !sansCompte.includes(l) && !(complement && l === LANGUE_SOURCE));
const incompletes = langues.filter((l) => !completes.includes(l));
if (incompletes.length) {
  throw new Error(`${id} : deck ${incompletes.join(", ")} incomplet (titre, légende, chaque slide, les deux applis pour la sienne) ; chaque livraison part dans les langues du label (${langues.join(", ")})`);
}
if (!completes.includes(LANGUE_SOURCE)) throw new Error(`${id} : le deck ${LANGUE_SOURCE} n'est pas complet`);
if (!complement && !langues.includes(LANGUE_SOURCE)) throw new Error(`${id} : le deck ${LANGUE_SOURCE} part toujours avec un post neuf, ajoute-le à --langues`);
if (!langues.length) throw new Error(`${id} : aucune langue à livrer`);

// La slide d'appli : une seule, jamais la couverture ni la dernière.
if (post.format !== "remake") throw new Error(`${id} : format « remake »`);
if (post.slides.length < 3 || post.slides.length > 12) throw new Error(`${id} : 3 à 12 slides, comme les siennes (trouvé ${post.slides.length})`);
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide d'appli (trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
const pApp = app[0];
if (pApp === 0) throw new Error(`${id} : la slide d'appli n'est jamais la couverture`);
if (pApp === post.slides.length - 1) throw new Error(`${id} : la slide d'appli n'est jamais la dernière`);

// Chaque image : SA slide (images/source/<son post>/<n>.jpg), jamais deux fois, avec sa provenance.
// Un de SES comptes modèles : tous ceux de « Posts prouvés à refaire » (`npm run boite`), pas seulement le premier (8/12).
const SON_POST = /^https:\/\/www\.tiktok\.com\/@[\w.]+\/photo\/\d+$/;
const SA_SLIDE = /^images\/source\/\d+\/\d+\.jpg$/;
const vues = new Set<string>();
for (const [i, s] of post.slides.entries()) {
  if (s.image === "fond") {
    if (i !== pApp) throw new Error(`${id} slide ${i + 1} : « fond » est réservé à la slide d'appli`);
  } else {
    if (!SA_SLIDE.test(s.image)) throw new Error(`${id} slide ${i + 1} : l'image est une de ses slides (images/source/<son post>/<n>.jpg, npm run source)`);
    if (vues.has(s.image)) throw new Error(`${id} : sa slide ${s.image} sert deux fois`);
    vues.add(s.image);
  }
  for (const de of [...(s.image === "fond" ? [] : [s.image]), ...(s.colle ?? []).map((c) => c.de)]) {
    if (!SA_SLIDE.test(de)) throw new Error(`${id} slide ${i + 1} : ${de} : seulement ses slides, aucune image générée`);
    const o = post.images?.[de];
    if (!o?.source || !o.url || !SON_POST.test(o.url) || !o.slide) throw new Error(`${id} slide ${i + 1} : provenance manquante (\`images\` du post : source, url de son post, slide) pour ${de}`);
  }
  // L'image d'une variante (Artura : un tableau) : seulement sur la slide d'appli, un VRAI tableau du Met (domaine public), avec sa fiche.
  for (const [a, o] of Object.entries(s.oeuvre ?? {})) {
    if (i !== pApp) throw new Error(`${id} slide ${i + 1} : \`oeuvre\` est réservé à la slide d'appli`);
    if (!o || !/^images\/oeuvres\/[a-z0-9-]+\.jpg$/.test(o.de)) throw new Error(`${id} ${a} : le tableau est dans images/oeuvres/<nom>.jpg (npm run oeuvre)`);
    const f = post.oeuvres?.[o.de];
    if (!f || f.musee !== "The Met" || !/^https:\/\/www\.metmuseum\.org\//.test(f.url) || !f.titre || !f.artiste) throw new Error(`${id} ${a} : fiche du tableau manquante (\`oeuvres\` du post, copiée de npm run oeuvre) pour ${o.de}`);
  }
}

// Les textes : chaque appli n'est nommée que sur SA slide, dans SA variante.
const NOMS: Record<App, RegExp> = { sophia: /\bsophia\b/i, artura: /\bartura\b/i };
const deck = (l: string, a: App) => [post.titre[l] ?? "", post.legendes[l] ?? "", ...post.slides.map((s) => textesSlide(s, l, a))].join(" \n ");
for (const l of langues) {
  for (const a of APPS) {
    const sienne = textesSlide(post.slides[pApp], l, a);
    if (!new RegExp(`\\b${a === "sophia" ? "Sophia" : "Artura"}\\b`).test(sienne)) throw new Error(`${id} ${l} : la slide ${a} nomme ${a === "sophia" ? "Sophia" : "Artura"} (« i use the … app »)`);
    for (const autre of APPS.filter((x) => x !== a)) if (NOMS[autre].test(sienne)) throw new Error(`${id} ${l} : la slide ${a} cite aussi ${autre}`);
    const t = textes(post.slides[pApp], l, a);
    if (!t?.titre) throw new Error(`${id} ${l} : la slide ${a} sans titre`);
  }
  const ailleurs = post.slides.flatMap((s, i) => (i !== pApp && APPS.some((a) => NOMS[a].test(textesSlide(s, l))) ? [i + 1] : []));
  if (ailleurs.length) throw new Error(`${id} ${l} : une appli citée hors de sa slide (${ailleurs.join(", ")})`);
  if (APPS.some((a) => NOMS[a].test(post.titre[l] ?? "") || NOMS[a].test(post.legendes[l] ?? ""))) throw new Error(`${id} ${l} : aucune appli dans le titre ni la légende TikTok`);
}
// Nulle part une autre appli (apprentissage, culture, art, journal intime), avec sa majuscule.
const AUTRES = /\b(Wondering|Duolingo|Kaja|Fathom(ly)?|Brilliant|Elevate|Lumosity|Imprint|Headway|Blinkist|Uptime|Nibble|Quizlet|Anki|Khan Academy|Coursera|Udemy|Skillshare|MasterClass|Babbel|Busuu|Memrise|Smartify|DailyArt|Daily Art|Artsy|WikiArt|Google Arts|Arts & Culture|Artland|Day One|Journey|Reflectly|Rosebud|Stoic|Daylio|Notion|Pinterest|Substack|ChatGPT)\b/;
const autres = langues.flatMap((l) => APPS.map((a) => [l, a, deck(l, a)] as const)).filter(([, , t]) => AUTRES.test(t));
if (autres.length) throw new Error(`${id} : une autre appli ou marque est citée (${autres[0][0]} ${autres[0][1]} : « ${autres[0][2].match(AUTRES)?.[0]} »)`);
// Jamais son @ ni son nom ; jamais son filigrane « made by ».
const elle = langues.filter((l) => APPS.some((a) => /@|corpse|made by/i.test(deck(l, a))));
if (elle.length) throw new Error(`${id} : ni son @, ni son nom, ni « made by » (${elle.join(", ")})`);
// Jamais une formule de pub.
const PUB = /\bdownload|link in (my )?bio|\bfree\b|free trial|the best app|app store|let[öo]lt|ingyenes|link a bio|preuzmi|besplatn|najbolja aplikacija|scarica|gratis|gratuit|la migliore app|descarc[ăa]|cea mai bun[ăa] aplica|baixe|baixar|grátis|link na bio|melhor app|ücretsiz|\bindir\b|en iyi uygulama/i;
const pub = langues.flatMap((l) => APPS.map((a) => [l, deck(l, a)] as const)).filter(([, t]) => PUB.test(t));
if (pub.length) throw new Error(`${id} : formule de pub (${pub[0][0]} : « ${pub[0][1].match(PUB)?.[0]} »)`);

type SlideSophia = { position: number; jpeg_base64: string; position_sophia?: true };
type SlideApp = { position: number; reprendre?: true; position_app?: true; jpeg_base64?: string };
const decks: Record<string, { hashtags: string; slides: SlideSophia[] }> = {};
const variantes: Partial<Record<App, Record<string, { hashtags: string; slides: SlideApp[] }>>> = {};
let octets = 0;
const jpeg = async (s: (typeof post.slides)[number], l: string, a: App, ou: string) => {
  const j = await rendreSlide(post, s, l, a, qualite);
  const restes = metadonneesRestantes(j);
  if (restes.length) throw new Error(`${ou} : métadonnées ${restes.join(", ")}`);
  octets += j.length;
  return j.toString("base64");
};
for (const l of langues) {
  const slides: SlideSophia[] = [];
  for (const [i, s] of post.slides.entries()) {
    slides.push({ position: i + 1, jpeg_base64: await jpeg(s, l, "sophia", `${l} #${i + 1}`), ...(i === pApp ? { position_sophia: true as const } : {}) });
  }
  decks[l] = { hashtags: post.legendes[l], slides };
  for (const a of APPS.filter((x) => x !== "sophia")) {
    const v: SlideApp[] = [];
    for (const [i, s] of post.slides.entries()) {
      v.push(i === pApp ? { position: i + 1, position_app: true, jpeg_base64: await jpeg(s, l, a, `${l} ${a} #${i + 1}`) } : { position: i + 1, reprendre: true });
    }
    (variantes[a] ??= {})[l] = { hashtags: post.legendes[l], slides: v };
  }
}

// Les textes lus par la note de pertinence : chaque slide du deck Sophia, dans l'ordre.
const textesSource = post.slides.map((s) => textesSlide(s, LANGUE_SOURCE, "sophia")).filter(Boolean);

// L'OS refuse deux contenus de même source_url, et plusieurs remakes peuvent
// partir du même post de @corpseprize : chacun TOUJOURS avec « ?variante=<id> ».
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
  textes: textesSource,
  decks,
  decks_applications: variantes,
  // BLEO (pods/ROUTINE.md §5) : jugé au guichet sur la boîte du label ; refusé avec un code sinon.
  ...(post.type_bleo ? { type_bleo: post.type_bleo, ...(post.parent_contenu_id ? { parent_contenu_id: post.parent_contenu_id } : {}) } : {}),
};

const mo = (octets / 1e6).toFixed(1);
if (essai) {
  mkdirSync(essai, { recursive: true });
  writeFileSync(join(essai, `${id}.depot.json`), JSON.stringify(corps));
  console.log(`${id} : écrit dans ${essai} (${Object.keys(decks).join(", ")} ; slide d'appli #${pApp + 1} : Sophia dans decks, ${Object.keys(variantes).join(", ")} dans decks_applications ; ${mo} Mo de JPEG, qualité ${qualite})`);
} else {
  const r = await appelPod<{ id?: string; langues?: string[]; applications?: Record<string, string[]> }>(corps);
  if (!r.ok) throw new Error(`${id} : dépôt refusé : ${r.error}${/546/.test(r.error ?? "") ? ` (corps trop lourd : ${mo} Mo ; relance avec --qualite ${qualite - 8})` : ""}`);
  console.log(`${id} : déposé (livraison ${r.id}) · langues ${r.langues?.join(", ")}${r.applications ? ` · applications ${JSON.stringify(r.applications)}` : ""} · ${mo} Mo, qualité ${qualite}`);
}
