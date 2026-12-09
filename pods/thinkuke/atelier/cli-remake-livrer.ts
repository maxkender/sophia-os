// Usage : npm run remake-livrer -- <id> [--langues en,sr,…] [--qualite 92] [--essai <dossier>]
//
// Rend le remake posts/<id>.json (`atelier/remake.ts`) dans les langues du podz
// (`LANGUES`) et le DÉPOSE dans la file de validation de l'OS (fonction Edge
// `pods`, action `deposer`), comme `livrer` pour les originaux. À 19 langues un
// dépôt entier est trop lourd (HTTP 546) : livre par lots de 9 langues au plus,
// chacun avec `en` (`--langues en,sr,hu,…`), ils s'ajoutent à la même livraison.
//
// Le remake reprend SES slides (Adrien, 8/12 : mot pour mot, photos et
// célébrités comprises) ; seule sa slide d'appli devient la slide Artura, marquée
// `position_app: "artura"`. Contrôles, dans chaque langue :
// - une seule slide Artura, jamais la couverture ; elle nomme Artura ; Artura
//   nulle part ailleurs, ni dans le titre ni dans la légende TikTok ;
// - jamais une autre appli (la sienne comprise), ni @ ni son nom ;
// - aucune promesse de soin, aucune formule de pub ;
// - chaque slide est SA slide (images/source/…), avec sa provenance ; les œuvres
//   de la slide Artura sont des tableaux du Met avec leur fiche.
// Environnement : POD_JETON. --essai écrit le corps de la requête sur disque.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { appelPod, LANGUE_SOURCE, LANGUES, POD } from "./api.ts";
import { metadonneesRestantes } from "./metadonnees.ts";
import { estSlideApp, languesCompletes, lirePost, rendreSlide, textesSlide } from "./remake.ts";

const args = process.argv.slice(2);
const id = args[0];
if (!id) throw new Error("usage : npm run remake-livrer -- <id> [--langues en,sr,…] [--qualite 92] [--essai <dossier>]");
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const essai = opt("--essai");
const qualite = Number(opt("--qualite") ?? 92);
if (!(qualite >= 60 && qualite <= 95)) throw new Error("--qualite entre 60 et 95");

const post = lirePost(id);
const completes = languesCompletes(post);
const demandees = opt("--langues")?.split(",").map((l) => l.trim()).filter(Boolean) ?? [...LANGUES];
const inconnues = demandees.filter((l) => !(LANGUES as readonly string[]).includes(l));
if (inconnues.length) throw new Error(`${id} : ${inconnues.join(", ")} hors des langues du podz`);
const langues = demandees;
const incompletes = langues.filter((l) => !completes.includes(l));
if (incompletes.length) throw new Error(`${id} : deck ${incompletes.join(", ")} incomplet (titre, légende, chaque texte de chaque slide)`);
if (!completes.includes(LANGUE_SOURCE)) throw new Error(`${id} : le deck ${LANGUE_SOURCE} n'est pas complet`);
if (!langues.includes(LANGUE_SOURCE)) throw new Error(`${id} : le deck ${LANGUE_SOURCE} part toujours avec un post neuf, ajoute-le à --langues`);

if (post.format !== "remake") throw new Error(`${id} : format « remake »`);
if (post.slides.length < 3 || post.slides.length > 12) throw new Error(`${id} : 3 à 12 slides, comme les siennes (trouvé ${post.slides.length})`);
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide Artura, SA slide d'appli (trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
const pApp = app[0];
if (pApp === 0) throw new Error(`${id} : la slide Artura n'est jamais la couverture`);

// Chaque slide : SA slide (images/source/<son post>/<n>.jpg), jamais deux fois, avec sa provenance.
const SON_POST = /^https:\/\/www\.tiktok\.com\/@[\w.]+\/(video|photo)\/\d+$/;
const SA_SLIDE = /^images\/source\/\d+\/\d+\.jpg$/;
const vues = new Set<string>();
for (const [i, s] of post.slides.entries()) {
  if (!SA_SLIDE.test(s.image)) throw new Error(`${id} slide ${i + 1} : l'image est une de ses slides (images/source/<son post>/<n>.jpg, npm run source)`);
  if (vues.has(s.image)) throw new Error(`${id} : sa slide ${s.image} sert deux fois`);
  vues.add(s.image);
  const o = post.images?.[s.image];
  if (!o?.source || !o.url || !SON_POST.test(o.url) || !o.slide) throw new Error(`${id} slide ${i + 1} : provenance manquante (\`images\` du post : source, url de son post, slide) pour ${s.image}`);
}
// Les œuvres de la slide Artura : des tableaux du Met, avec leur fiche.
for (const b of post.slides[pApp].blocs) {
  if (b.type !== "artura") continue;
  for (const o of b.oeuvres) {
    if (!/^images\/oeuvres\/[\w-]+\.jpg$/.test(o) || !post.oeuvres?.[o]) throw new Error(`${id} : l'œuvre ${o} de la slide Artura est un tableau du Met (npm run oeuvre) avec sa fiche dans \`oeuvres\``);
    if (/artura|capture|screenshot/i.test(o)) throw new Error(`${id} : jamais une capture de l'appli (${o})`);
  }
}

const tout = (l: string) => [post.titre[l] ?? "", post.legendes[l] ?? "", ...post.slides.map((s) => textesSlide(s, l))].join(" \n ");
for (const l of langues) {
  if (!/artura/i.test(textesSlide(post.slides[pApp], l))) throw new Error(`${id} ${l} : la slide Artura nomme Artura`);
}
const ailleurs = post.slides.flatMap((s, i) => (i !== pApp && langues.some((l) => /artura/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Artura citée hors de sa slide (${ailleurs.join(", ")})`);
const enLegende = langues.filter((l) => /artura/i.test(post.legendes[l] ?? "") || /artura/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas d'Artura dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
// Jamais une autre appli : la sienne (« shadow: compete with yourself »), les concurrentes, les autres podz.
const CONCURRENTES = /\bspiel\b|shadow\s*:|compete with yourself|smartify|dailyart|daily\s+art|pocket\s+museum|artsy|google\s+arts|arts\s*&\s*culture|art\s*basel|artstory|the\s+art\s+story|magnus|wikiart|sophia|atala|micabo|unswipe|duolingo|headway|imprint|blinkist|calyra|finch|notion|chatgpt/i;
const conc = langues.filter((l) => CONCURRENTES.test(tout(l)));
if (conc.length) throw new Error(`${id} : une autre appli est citée (${conc.join(", ")} : « ${tout(conc[0]).match(CONCURRENTES)?.[0]} ») : seulement Artura, sur sa slide`);
const SOIN = /\b(cure[sd]?|heals? (your )?trauma|replace[sd]? therapy|instead of therapy|treat(s|ment)? (your )?(depression|anxiety|ptsd)|diagnos)/i;
const soin = langues.filter((l) => SOIN.test(tout(l)));
if (soin.length) throw new Error(`${id} : une promesse de soin (${soin.join(", ")})`);
const arobase = langues.filter((l) => /@|leah/i.test(tout(l)));
if (arobase.length) throw new Error(`${id} : aucun @ ni son nom (${arobase.join(", ")})`);
const PUB = /\bdownload|link in (my )?bio|\bfor free\b|\bfree (app|trial|download)|\bit.?s free\b|the best app|télécharg|lien en bio|gratuit|la meilleure app|let[öo]lt|ingyenes|preuzmi|besplatn|najbolja aplikacija|scarica|gratis|la migliore app|descarc[ăa]|cea mai bun[ăa] aplica|baixe|baixar|grátis|link na bio|melhor app/i;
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

const textes = post.slides.map((s) => textesSlide(s, LANGUE_SOURCE)).filter(Boolean);
// L'OS refuse deux contenus de même source_url : toujours « ?variante=<id> ».
const sourceUrl = `${post.source.url.split("?")[0]}?variante=${id}`;
const corps = {
  action: "deposer",
  pod: POD,
  source_url: sourceUrl,
  source_id: post.id,
  source_vues: post.source.vues,
  titre: post.titre[LANGUE_SOURCE].slice(0, 160),
  langue_source: LANGUE_SOURCE,
  musique_url: post.musique.url,
  musique_titre: post.musique.titre,
  textes,
  decks,
};

const mo = (octets / 1e6).toFixed(1);
if (essai) {
  mkdirSync(essai, { recursive: true });
  writeFileSync(join(essai, `${id}.depot.json`), JSON.stringify(corps));
  console.log(`${id} : écrit dans ${essai} (${Object.keys(decks).join(", ")} ; slide Artura #${pApp + 1} ; ${mo} Mo de JPEG, qualité ${qualite})`);
} else {
  const r = await appelPod<{ id?: string; langues?: string[] }>(corps);
  if (!r.ok) throw new Error(`${id} : dépôt refusé : ${r.error}${/546/.test(r.error ?? "") ? ` (corps trop lourd : ${mo} Mo ; livre par lots de 9 langues, ou --qualite ${qualite - 8})` : ""}`);
  console.log(`${id} : déposé (livraison ${r.id}) · langues ${r.langues?.join(", ")} · ${mo} Mo, qualité ${qualite}`);
}
