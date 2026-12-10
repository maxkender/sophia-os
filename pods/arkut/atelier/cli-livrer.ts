// Usage : npm run livrer -- <id> [--langues en] [--complement] [--essai <dossier>]
//
// Rend le remake posts/<id>.json dans les langues du podz (`LANGUES` : les 7 du
// palier 1) et le DÉPOSE dans la file de validation de l'OS (fonction Edge
// `pods`, action `deposer`). Un deck incomplet arrête la livraison : chaque
// compte du label poste dans une seule langue. Rien n'est diffusé avant
// validation (à la main, ou toute seule 1 h après le dépôt).
//
// Le label du pod (arkut_artura) sert Artura seule : un deck par langue, LA
// slide Artura (un tableau du Met à la place d'une de ses photos, avec une
// phrase naturelle qui nomme Artura) marquée `position_app: "artura"` : une
// seule, au milieu (ni la couverture, ni la dernière). Chaque autre slide est
// SA slide, avec sa provenance ; jamais une image générée.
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

// La slide Artura : une seule, au milieu, un tableau du Met avec sa provenance, une phrase qui nomme Artura.
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide Artura (trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
if (app[0] === 0 || app[0] === post.slides.length - 1) throw new Error(`${id} : la slide Artura n'est ni la couverture ni la dernière slide`);
const sa = post.slides[app[0]];
if (!sa.tableau || !/^images\/tableaux\/[a-z0-9-]+\.jpg$/.test(sa.tableau.src) || !/^https:\/\/www\.metmuseum\.org\/art\/collection\/search\/\d+$/.test(post.images?.[sa.tableau.src]?.met ?? "")) {
  throw new Error(`${id} : la slide Artura porte un tableau du Met (images/tableaux/<nom>.jpg, npm run tableau) avec son lien dans \`images\` (met)`);
}
if (!sa.texte) throw new Error(`${id} : la slide Artura a sa phrase (texte)`);
const absente = langues.filter((l) => !/\bArtur[aeiuoăá]\w*/.test(textesSlide(sa, l)));
if (absente.length) throw new Error(`${id} : la phrase de la slide Artura nomme Artura : ${absente.join(", ")}`);
if (post.slides.some((s, i) => i !== app[0] && s.tableau)) throw new Error(`${id} : un seul tableau, sur la slide Artura`);

// Chaque slide : SA slide (images/source/<son post>/<n>.jpg), jamais deux fois, avec sa provenance.
const SON_POST = /^https:\/\/www\.tiktok\.com\/@[\w.]+\/photo\/\d+$/;
const images = post.slides.map((s) => s.image);
for (const [i, s] of post.slides.entries()) {
  if (!/^images\/source\/\d+\/\d+\.jpg$/.test(s.image)) throw new Error(`${id} slide ${i + 1} : l'image est une de ses slides (images/source/<son post>/<n>.jpg, npm run source)`);
  const o = post.images?.[s.image];
  if (!o?.source || !o.url || !SON_POST.test(o.url)) throw new Error(`${id} slide ${i + 1} : provenance manquante (\`images\` du post : source, url de son post, slide) pour ${s.image}`);
  if (s.effacer && !s.fond) throw new Error(`${id} slide ${i + 1} : son texte n'est pas encore retiré (npm run fond -- ${id})`);
}
if (new Set(images).size !== images.length) throw new Error(`${id} : une de ses slides sert deux fois`);

const tout = (l: string) => [post.titre[l] ?? "", post.legendes[l] ?? "", ...post.slides.map((s) => textesSlide(s, l))].join(" \n ");
// Artura n'est écrite que sur sa slide ; nulle part une concurrente (applis d'art) ni une autre appli de l'OS.
const CONCURRENTES = /\bspiel\b|smartify|dailyart|daily\s+art|pocket\s+museum|artsy|google\s+arts|arts\s*&\s*culture|artstory|the\s+art\s+story|magnus|wikiart|sophia|atala|calyra|micabo|unswipe|duolingo|headway|imprint|blinkist|chatgpt/i;
const conc = langues.filter((l) => CONCURRENTES.test(tout(l)));
if (conc.length) throw new Error(`${id} : une autre appli est citée (${conc.join(", ")} : « ${tout(conc[0]).match(CONCURRENTES)?.[0]} »)`);
const ailleurs = post.slides.flatMap((s, i) => (i !== app[0] && langues.some((l) => /artur/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Artura citée hors de sa slide (${ailleurs.join(", ")})`);
const enLegende = langues.filter((l) => /artur/i.test(post.legendes[l] ?? "") || /artur/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas d'Artura dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
const arobase = langues.filter((l) => /@|arkut/i.test(tout(l)));
if (arobase.length) throw new Error(`${id} : aucun @ ni son nom (${arobase.join(", ")})`);
const PUB = /\bdownload|link in (my )?bio|\bfor free\b|\bfree (app|trial|download)|\bit.?s free\b|the best app|let[öo]lt|ingyenes|preuzmi|besplatn|scarica|gratis|gratuit|la migliore app|descarc[ăa]|baixe|baixar|grátis|link na bio|melhor app|κατέβασ|δωρεάν/i;
const pub = langues.filter((l) => PUB.test(tout(l)));
if (pub.length) throw new Error(`${id} : formule de pub : ${pub.join(", ")} (« ${tout(pub[0]).match(PUB)?.[0]} »)`);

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
  console.log(`${id} : écrit dans ${essai} (${Object.keys(decks).join(", ")}, slide Artura #${app[0] + 1})`);
} else {
  const r = await appelPod<{ id?: string; langues?: string[]; applications?: Record<string, string[]> }>(corps);
  if (!r.ok) throw new Error(`${id} : dépôt refusé : ${r.error}`);
  console.log(`${id} : déposé (livraison ${r.id}) · langues ${r.langues?.join(", ")}${r.applications ? ` · applications ${JSON.stringify(r.applications)}` : ""}`);
}
