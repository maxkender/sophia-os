// Usage : npm run livrer -- <id> [--langues en] [--complement] [--essai <dossier>]
//
// Rend l'original posts/<id>.json dans les langues du podz (`LANGUES` : l'anglais)
// et le DÉPOSE dans la file de validation de l'OS (fonction Edge `pods`,
// action `deposer`). Un deck incomplet arrête la livraison : chaque compte du
// label poste dans une seule langue, un post sans la sienne le laisserait à sec.
// Rien n'est diffusé avant validation (à la main, ou toute seule 5 h après).
//
// Le label du pod (built_run) sert Calyra depuis le 01/12 (0899 ; Atala
// avant) : un deck par langue, LA slide Calyra (un conseil nutrition : un
// objet détouré et le logo de Calyra) marquée `position_app` : une seule, ni
// la couverture ni la fin. Règles communes : pods/CALYRA.md. Les posts refaits
// avec Calyra partent sous l'id `bn-001-c` (`idDepot`).
//
// Environnement : POD_JETON. --essai écrit le corps de la requête sur disque
// au lieu de l'envoyer.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { appelPod, idDepot, LANGUE_SOURCE, LANGUES, languesDuLabel, POD } from "./api.ts";
import { metadonneesRestantes } from "./metadonnees.ts";
import { estSlideApp, languesCompletes, lirePost, rendreSlide, textesSlide } from "./slides.ts";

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
// La slide Calyra : une seule, un conseil, ni la couverture ni la fin.
if (post.slides.some((s) => (s as { atala?: boolean }).atala)) throw new Error(`${id} : encore une slide Atala (Atala est en pause depuis le 29/11 : refais-la avec Calyra)`);
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide Calyra (trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
if (post.slides[0]?.type !== "couverture") throw new Error(`${id} : la couverture d'abord`);
if (post.slides[post.slides.length - 1]?.type !== "fin") throw new Error(`${id} : « Follow for more » à la fin`);
if (post.slides.slice(1, -1).some((s) => s.type !== "conseil")) throw new Error(`${id} : entre la couverture et la fin, seulement des conseils`);
if (post.slides[app[0]].type !== "conseil") throw new Error(`${id} : la slide Calyra est un conseil`);
if (post.slides.length < 5 || post.slides.length > 12) throw new Error(`${id} : 5 à 12 slides (trouvé ${post.slides.length}) ; 12 pour un post à 10 points (16/12)`);
const images = post.slides.map((s) => s.image);
if (new Set(images).size !== images.length) throw new Error(`${id} : une image sert deux fois`);
// pods/CALYRA.md : Calyra seulement sur sa slide, avec le mot « app » de la langue ; ni Atala, ni une
// autre appli, ni formule de pub, ni « exact » ; ni dans le titre ni dans la légende TikTok.
const AUTRES = /\batala\b|\bsophia\b|\bartura\b|cal\s*ai\b|myfitnesspal|my\s*fitness\s*pal|yazio|lifesum|foodvisor|\bmicron\b|lose\s*it|cronometer|fatsecret|noom/i;
const PUB = /download|t[ée]l[ée]charg|herunterlad|scarica|descarg|pobierz|indir|letölt|κατέβασ|descarc|preuzmi|link in bio|\bfree\b|gratuit|kostenlos|gratis|ücretsiz|ingyen|δωρεάν|besplatn|darmo|subscription|abonn|best app/i;
const EXACT = /\bexact|\bprecise|100\s*%|to the gram|au gramme|esatt|exakt|dokładn|pontos|ακριβ|exact|tačn|tam olarak/i;
const autres = post.slides.flatMap((s, i) => (langues.some((l) => AUTRES.test(textesSlide(s, l)) || AUTRES.test(post.legendes[l] ?? "")) ? [i + 1] : []));
if (autres.length) throw new Error(`${id} : une autre appli est citée (slides ${autres.join(", ")})`);
const sApp = post.slides[app[0]];
const pub = langues.filter((l) => PUB.test(textesSlide(sApp, l)) || EXACT.test(textesSlide(sApp, l)));
if (pub.length) throw new Error(`${id} : slide Calyra : pas de formule de pub ni de « exact » (${pub.join(", ")})`);
const sansNom = langues.filter((l) => !/calyra/i.test(textesSlide(sApp, l)));
if (sansNom.length) throw new Error(`${id} : la slide Calyra la nomme (« the Calyra app ») (${sansNom.join(", ")})`);
const ailleurs = post.slides.flatMap((s, i) => (i !== app[0] && langues.some((l) => /calyra/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Calyra citée hors de sa slide (${ailleurs.join(", ")})`);
const enLegende = langues.filter((l) => /calyra/i.test(post.legendes[l] ?? "") || /calyra/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas de Calyra dans le titre ni la légende TikTok (${enLegende.join(", ")})`);

const decks: Record<string, { hashtags: string; slides: { position: number; jpeg_base64: string; position_app?: true }[] }> = {};
for (const langue of langues) {
  const slides = [];
  for (const [i, s] of post.slides.entries()) {
    const jpeg = await rendreSlide(post, s, langue);
    const restes = metadonneesRestantes(jpeg);
    if (restes.length) throw new Error(`${langue} #${i + 1} : métadonnées ${restes.join(", ")}`);
    slides.push({ position: i + 1, jpeg_base64: jpeg.toString("base64"), ...(estSlideApp(s) ? { position_app: true as const } : {}) });
  }
  decks[langue] = { hashtags: post.legendes[langue], slides };
}

// Les textes lus par la note de pertinence : chaque slide, dans l'ordre.
const textes = post.slides.map((s) => textesSlide(s, LANGUE_SOURCE)).filter(Boolean);

// L'OS refuse deux contenus de même source_url : on les distingue par « ?variante=<id> ».
// Les posts refaits avec Calyra (01/12) reprennent la source de leur version Atala : toujours une variante.
const sourceUrl = post.source?.url ? `${post.source.url}?variante=${idDepot(id)}` : undefined;

const corps = {
  action: "deposer",
  pod: POD,
  // Un full test (accroche neuve) part sans le post modèle : un original en images finies, rang fixe.
  source_url: post.type_bleo === "full_test" ? null : sourceUrl,
  source_id: idDepot(post.id),
  source_vues: post.type_bleo === "full_test" ? undefined : post.source?.vues,
  titre: post.titre[LANGUE_SOURCE].slice(0, 160),
  langue_source: LANGUE_SOURCE,
  musique_url: post.musique.url,
  musique_titre: post.musique.titre,
  textes,
  decks,
  // Remake d'un post prouvé du compte modèle (0986, la règle du 6/12) : son lien, pris dans « Posts prouvés à refaire » de npm run boite.
  ...((post as { remake_de?: string }).remake_de ? { remake_de: (post as { remake_de?: string }).remake_de } : {}),
  // BLEO (pods/ROUTINE.md §5) : jugé au guichet sur la boîte du label ; refusé avec un code sinon.
  ...(post.type_bleo ? { type_bleo: post.type_bleo, ...(post.parent_contenu_id ? { parent_contenu_id: post.parent_contenu_id } : {}) } : {}),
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
