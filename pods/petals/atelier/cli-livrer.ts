// Usage : npm run livrer -- <id> [--langues en] [--complement] [--qualite 92] [--essai <dossier>]
//
// Rend le remake posts/<id>.json dans les langues du podz (`LANGUES` : les 7 du
// palier 1) et le DÉPOSE dans la file de validation de l'OS (fonction Edge
// `pods`, action `deposer`). Un deck incomplet arrête la livraison : chaque
// compte du label poste dans une seule langue. Rien n'est diffusé avant
// validation (à la main, ou toute seule 1 h après le dépôt, 0881).
//
// Le label du podz (petals_art) sert Artura seule, SANS LOGO (demande
// d'Adrien du 08/12) : un deck par langue, LA slide Artura (un de ses points
// devenu « devenir experte en quelque chose à moi », qui nomme « l'appli
// Artura » dans sa voix, avec un vrai tableau du Met à la place de sa photo)
// marquée `position_app: "artura"` : une seule, au milieu (ni la couverture,
// ni la dernière). Jamais de logo, jamais une capture de l'appli. Chaque slide
// est SA slide, avec sa provenance ; aucune image générée.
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
const voulues = demandees.filter((l) => !sansCompte.includes(l) && !(complement && l === LANGUE_SOURCE));
const langues = voulues;
const incompletes = langues.filter((l) => !completes.includes(l));
if (incompletes.length) {
  throw new Error(`${id} : deck ${incompletes.join(", ")} incomplet (titre, légende et chaque slide) ; chaque livraison part dans les langues du label (${langues.join(", ")})`);
}
if (!completes.includes(LANGUE_SOURCE)) throw new Error(`${id} : le deck ${LANGUE_SOURCE} n'est pas complet (titre, légende et chaque slide)`);
if (!complement && !langues.includes(LANGUE_SOURCE)) throw new Error(`${id} : le deck ${LANGUE_SOURCE} part toujours avec un post neuf, ajoute-le à --langues`);
if (!langues.length) throw new Error(`${id} : aucune langue à livrer`);
// La slide du conseil Artura : une seule, au milieu (ni la couverture, ni la dernière).
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide Artura (« app: true ») (trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
if (post.format !== "remake") throw new Error(`${id} : format « remake »`);
if (app[0] === 0 || app[0] === post.slides.length - 1) throw new Error(`${id} : le conseil Artura n'est ni la couverture ni la dernière slide`);
if (post.slides.length < 3 || post.slides.length > 12) throw new Error(`${id} : 3 à 12 slides, comme les siennes (trouvé ${post.slides.length})`);

// Chaque slide : SA slide (images/source/<son post>/<n>.jpg), jamais deux fois, avec sa provenance.
// Un de SES comptes modèles : tous ceux de « Posts prouvés à refaire » (`npm run boite`), pas seulement le premier (8/12).
const SON_POST = /^https:\/\/www\.tiktok\.com\/@[\w.]+\/photo\/\d+$/;
const SA_SLIDE = /^images\/source\/\d+\/\d+\.jpg$/;
const vues = new Set<string>();
for (const [i, s] of post.slides.entries()) {
  if (!SA_SLIDE.test(s.image)) throw new Error(`${id} slide ${i + 1} : l'image est une de ses slides (images/source/<son post>/<n>.jpg, npm run source)`);
  if (vues.has(s.image)) throw new Error(`${id} : sa slide ${s.image} sert deux fois`);
  vues.add(s.image);
  for (const de of [s.image, ...(s.colle ?? []).map((c) => c.de)]) {
    if (!SA_SLIDE.test(de)) throw new Error(`${id} slide ${i + 1} : ${de} : seulement ses slides, aucune image générée`);
    const o = post.images?.[de];
    if (!o?.source || !o.url || !SON_POST.test(o.url) || !o.slide) throw new Error(`${id} slide ${i + 1} : provenance manquante (\`images\` du post : source, url de son post, slide) pour ${de}`);
  }
  // Le tableau : seulement sur la slide Artura, un VRAI tableau du Met (domaine public), avec sa fiche.
  if (s.oeuvre) {
    if (i !== app[0]) throw new Error(`${id} slide ${i + 1} : \`oeuvre\` est réservé à la slide Artura`);
    if (!/^images\/oeuvres\/[a-z0-9-]+\.jpg$/.test(s.oeuvre.de)) throw new Error(`${id} : le tableau est dans images/oeuvres/<nom>.jpg`);
    const f = post.oeuvres?.[s.oeuvre.de];
    if (!f || f.musee !== "The Met" || !/^https:\/\/www\.metmuseum\.org\//.test(f.url) || !f.titre || !f.artiste) throw new Error(`${id} : fiche du tableau manquante (\`oeuvres\` du post) pour ${s.oeuvre.de}`);
  }
}

const tout = (l: string) => [post.titre[l] ?? "", post.legendes[l] ?? "", ...post.slides.map((s) => textesSlide(s, l))].join(" \n ");
// Artura : nommée sur SA slide seulement, avec le mot « appli » de la langue (« the Artura app »), jamais ailleurs.
const APPLI: Record<string, RegExp> = { en: /\bapp\b/i, hu: /\bapp/i, sr: /aplikacij/i, it: /\bapp\b/i, "pt-BR": /\bapp\b|aplicativo/i, ro: /aplica[țt]i/i, el: /εφαρμογ/i };
for (const l of langues) {
  const sienne = textesSlide(post.slides[app[0]], l);
  if (!/\bArtura\b/.test(sienne)) throw new Error(`${id} ${l} : la slide Artura nomme Artura, avec sa majuscule`);
  if (!(APPLI[l] ?? /\bapp/i).test(sienne)) throw new Error(`${id} ${l} : la slide Artura dit que c'est une appli (« the Artura app »)`);
}
const ailleurs = post.slides.flatMap((s, i) => (i !== app[0] && langues.some((l) => /artura/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Artura citée hors de sa slide (${ailleurs.join(", ")})`);
const enLegende = langues.filter((l) => /artura/i.test(post.legendes[l] ?? "") || /artura/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas d'Artura dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
// Nulle part une autre appli (ses applis à elle : Purpose Journal…, les concurrentes d'Artura, les autres applis de l'OS).
const CONCURRENTES = /purpose\s*journal|\bpurpose\b.{0,12}app|smartify|dailyart|daily\s+art|pocket\s+museum|artsy|google\s+arts|arts\s*&\s*culture|wikiart|magnus|duolingo|babbel|headway|imprint|blinkist|finch|stoic|daylio|reflectly|rosebud|day\s+one|notion|pinterest|chatgpt|sophia|calyra|atala|micabo|unswipe/i;
const conc = langues.filter((l) => CONCURRENTES.test(tout(l)));
if (conc.length) throw new Error(`${id} : une autre appli est citée (${conc[0]} : « ${tout(conc[0]).match(CONCURRENTES)?.[0]} ») : seulement Artura, sur sa slide`);
// Jamais son @ ni son nom ; jamais une formule de pub.
const elle = langues.filter((l) => /@|petals|emily/i.test(tout(l)));
if (elle.length) throw new Error(`${id} : ni son @ ni son nom (${elle.join(", ")})`);
const PUB = /\bdownload|link in (my )?bio|\bfor free\b|\bfree (app|trial|download)|\bit.?s free\b|the best app|let[öo]lt|ingyenes|preuzmi|besplatn|scarica|gratis|gratuit|la migliore app|descarc[ăa]|baixe|baixar|grátis|link na bio|melhor app|κατέβασ|δωρεάν|καλύτερη εφαρμογή/i;
const pub = langues.filter((l) => PUB.test(tout(l)));
if (pub.length) throw new Error(`${id} : formule de pub (download, link in bio, free, the best app…) : ${pub.join(", ")} (« ${tout(pub[0]).match(PUB)?.[0]} »)`);

const decks: Record<string, { hashtags: string; slides: { position: number; jpeg_base64: string; position_app?: "artura" }[] }> = {};
let octets = 0;
for (const langue of langues) {
  const slides = [];
  for (const [i, s] of post.slides.entries()) {
    const jpeg = await rendreSlide(post, s, langue, qualite);
    const restes = metadonneesRestantes(jpeg);
    if (restes.length) throw new Error(`${langue} #${i + 1} : métadonnées ${restes.join(", ")}`);
    octets += jpeg.length;
    slides.push({ position: i + 1, jpeg_base64: jpeg.toString("base64"), ...(estSlideApp(s) ? { position_app: "artura" as const } : {}) });
  }
  decks[langue] = { hashtags: post.legendes[langue], slides };
}

// Les textes lus par la note de pertinence : chaque slide, dans l'ordre.
const textes = post.slides.map((s) => textesSlide(s, LANGUE_SOURCE)).filter(Boolean);

// L'OS refuse deux contenus de même source_url, et plusieurs remakes peuvent
// partir du même post de @petalsofemily : chacun TOUJOURS avec « ?variante=<id> ».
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
  console.log(`${id} : écrit dans ${essai} (${Object.keys(decks).join(", ")}, slide Artura #${app[0] + 1} ; ${mo} Mo de JPEG, qualité ${qualite})`);
} else {
  const r = await appelPod<{ id?: string; langues?: string[]; applications?: Record<string, string[]> }>(corps);
  if (!r.ok) throw new Error(`${id} : dépôt refusé : ${r.error}${/546/.test(r.error ?? "") ? ` (corps trop lourd : ${mo} Mo ; relance avec --qualite ${qualite - 8})` : ""}`);
  console.log(`${id} : déposé (livraison ${r.id}) · langues ${r.langues?.join(", ")}${r.applications ? ` · applications ${JSON.stringify(r.applications)}` : ""} · ${mo} Mo, qualité ${qualite}`);
}
