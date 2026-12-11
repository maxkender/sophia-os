// Usage : npm run livrer -- <id> [--langues en] [--complement] [--essai <dossier>]
//
// Rend le remake posts/<id>.json dans les langues du podz (`LANGUES` : les 7 du
// palier 1) et le DÉPOSE dans la file de validation de l'OS (fonction Edge
// `pods`, action `deposer`). Un deck incomplet arrête la livraison : chaque
// compte du label poste dans une seule langue. Rien n'est diffusé avant
// validation (à la main, ou toute seule 1 h après le dépôt, 0881).
//
// Le label du pod (bitter_sophia) sert Sophia seule : un deck par langue, LA
// slide Sophia (sa slide d'appli quand elle en a une, sinon un point AJOUTÉ au
// milieu de sa liste ; le LOGO de Sophia, jamais une capture de l'appli, et la
// phrase vraie : de courtes leçons écrites par des profs, un quiz après
// chacune, dix minutes par jour) marquée `position_sophia` : une seule, ni la
// couverture ni la dernière. Chaque slide est SA slide, avec sa provenance ;
// une image remplacée vient de ses posts, de la banque de l'OS ou d'un objet
// du Met détouré (domaine public), jamais d'IA.
//
// Environnement : POD_JETON. --essai écrit le corps de la requête sur disque
// au lieu de l'envoyer.

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { appelPod, LANGUE_SOURCE, LANGUES, languesDuLabel, POD } from "./api.ts";
import { metadonneesRestantes } from "./metadonnees.ts";
import { estSlideApp, languesCompletes, lirePost, RACINE, rendreSlide, textesSlide } from "./slides.ts";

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
// La slide Sophia : une seule, jamais la couverture.
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide avec le logo de Sophia (zone « sophia » ; trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
if (post.format !== "remake") throw new Error(`${id} : format « remake »`);
if (app[0] === 0) throw new Error(`${id} : Sophia n'est jamais sur la couverture`);
if (app[0] === post.slides.length - 1) throw new Error(`${id} : Sophia n'est jamais la dernière slide (un point au milieu de sa liste)`);
if (post.slides.length < 3 || post.slides.length > 12) throw new Error(`${id} : 3 à 12 slides, comme les siennes (trouvé ${post.slides.length})`);
for (const s of post.slides) if (s.zones.filter((z) => z.type === "sophia").length > 1) throw new Error(`${id} : un seul logo de Sophia par slide`);
// Chaque slide : SA slide (images/siennes/<son post>/<n>.jpg), jamais deux fois, avec sa provenance.
// Un de SES comptes modèles : tous ceux de « Posts prouvés à refaire » (`npm run boite`), pas seulement le premier (8/12).
const SON_POST = /^https:\/\/www\.tiktok\.com\/@[\w.]+\/photo\/\d+$/;
const images = post.slides.map((s) => s.image);
for (const [i, s] of post.slides.entries()) {
  if (!/^images\/siennes\/\d+\/\d+\.jpg$/.test(s.image)) throw new Error(`${id} slide ${i + 1} : l'image est une de ses slides (images/siennes/<son post>/<n>.jpg, npm run reprendre)`);
  const o = post.images?.[s.image];
  if (!o?.source || !o.url || !SON_POST.test(o.url)) throw new Error(`${id} slide ${i + 1} : provenance manquante (\`images\` du post : source, url de son post, slide) pour ${s.image}`);
}
if (new Set(images).size !== images.length) throw new Error(`${id} : une de ses slides sert deux fois`);
// Une image remplacée (zone « image ») : une de ses images reprise (images/compte/, son post), une
// photo de la banque de l'OS (images/banque/, son id) ou un objet du Met détouré sans IA
// (images/objets/, son id du Met : `npm run objet`) ; jamais une image générée, jamais une
// capture de l'appli, jamais deux fois.
const poses = post.slides.flatMap((s) => s.zones.flatMap((z) => (z.type === "image" ? [z.src ?? ""] : [])));
for (const p of poses) {
  const o = post.images?.[p];
  if (!existsSync(join(RACINE, p))) throw new Error(`${id} : ${p} introuvable`);
  if (p.startsWith("images/compte/")) {
    if (!o?.url || !SON_POST.test(o.url) || !o.slide) throw new Error(`${id} : ${p} : sa provenance (\`images\` du post : url de son post et slide)`);
  } else if (p.startsWith("images/banque/")) {
    if (!o?.banque) throw new Error(`${id} : ${p} : sans id de la banque (\`images\` du post : banque)`);
  } else if (p.startsWith("images/objets/")) {
    if (!o?.met || !o.titre) throw new Error(`${id} : ${p} : sans son id du Met ni son titre (\`images\` du post : met, titre)`);
  } else throw new Error(`${id} : ${p} : seulement ses images (images/compte/), la banque de l'OS (images/banque/) ou un objet du Met (images/objets/), aucune image générée`);
}
if (new Set(poses).size !== poses.length) throw new Error(`${id} : une image remplacée sert deux fois`);
const tout = (l: string) => [post.titre[l] ?? "", post.legendes[l] ?? "", ...post.slides.map((s) => textesSlide(s, l))].join(" \n ");
// Sophia n'est écrite que sur sa slide ; nulle part une concurrente (apprentissage, culture
// générale, révisions, résumés, temps d'écran), à commencer par celle de ses posts (Knowt) ;
// leurs noms, avec leur majuscule (« brilliant », « wondering » restent des mots ordinaires).
const CONCURRENTES = /\b(Knowt|Quizizz|Kahoot|Notion|Wondering|Mochivia|Duolingo|Kaja|Fathom(ly)?|Brilliant|Elevate|Lumosity|Imprint|Headway|Blinkist|Uptime|Nibble|Quizlet|Anki|Khan Academy|Coursera|Udemy|Skillshare|MasterClass|Babbel|Busuu|Memrise|Opal|One Sec|ScreenZen|Clearspace|AppBlock|Jomo|Refocus|Headspace|Finch|Deepstash|Shortform|Speechify|ChatGPT)\b/;
const conc = langues.filter((l) => CONCURRENTES.test(tout(l)));
if (conc.length) throw new Error(`${id} : une autre appli ou marque est citée (${conc.join(", ")} : « ${tout(conc[0]).match(CONCURRENTES)?.[0]} ») : seulement Sophia, sur sa slide`);
const ailleurs = post.slides.flatMap((s, i) => (i !== app[0] && langues.some((l) => /sophia/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Sophia citée hors de sa slide (${ailleurs.join(", ")})`);
const absente = langues.filter((l) => !/\bSophia\b/.test(textesSlide(post.slides[app[0]], l)));
if (absente.length) throw new Error(`${id} : sa slide nomme Sophia (« i use Sophia … ») : ${absente.join(", ")}`);
// La phrase vraie, dans chaque langue : des leçons écrites par des profs, un quiz après chacune,
// dix minutes par jour. Rien d'autre sur l'appli (ni note, ni prix, ni promesse).
const VRAIE: Record<string, RegExp[]> = {
  en: [/teacher/i, /quiz/i, /ten minutes|10 minutes/i],
  hu: [/tanár/i, /kvíz/i, /tíz perc|10 perc/i],
  sr: [/profesor|nastavni/i, /kviz/i, /deset minuta|10 minuta/i],
  it: [/professor|insegnant/i, /quiz/i, /dieci minuti|10 minuti/i],
  "pt-BR": [/professor/i, /quiz/i, /dez minutos|10 minutos/i],
  ro: [/profesor/i, /quiz|test/i, /zece minute|10 minute/i],
  tr: [/öğretmen/i, /quiz|test/i, /on dakika|10 dakika/i],
};
const fausse = langues.filter((l) => !VRAIE[l] || !VRAIE[l].every((r) => r.test(textesSlide(post.slides[app[0]], l))));
if (fausse.length) throw new Error(`${id} : la slide Sophia dit la phrase vraie (leçons écrites par des profs, un quiz après chacune, dix minutes par jour) : ${fausse.join(", ")}`);
// Le LOGO seul : la zone « sophia » le dessine ; aucune capture de l'appli posée ailleurs.
if (poses.some((p) => /sophia|capture|ecran/i.test(p))) throw new Error(`${id} : jamais une capture de l'appli, le logo seulement (zone « sophia »)`);
const enLegende = langues.filter((l) => /sophia/i.test(post.legendes[l] ?? "") || /sophia/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas de Sophia dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
// Jamais son @ ni son nom ; jamais « comment X and i'll send it » (ses appels à commenter).
const lui = langues.filter((l) => /@|bittersheep|\bcomment\s+["“«]?[A-Z]{3,}/i.test(tout(l)));
if (lui.length) throw new Error(`${id} : ni son @, ni son nom, ni ses « comment … and i'll send it » (${lui.join(", ")})`);
// Jamais une formule de pub.
const PUB = /\bdownload|link in (my )?bio|\bfree\b|free trial|the best app|app store|let[öo]lt|ingyenes|link a bio|preuzmi|besplatn|najbolja aplikacija|scarica|gratis|gratuit|la migliore app|descarc[ăa]|cea mai bun[ăa] aplica|baixe|baixar|grátis|link na bio|melhor app|ücretsiz|\bindir\b|en iyi uygulama/i;
const pub = langues.filter((l) => PUB.test(tout(l)));
if (pub.length) throw new Error(`${id} : formule de pub (download, link in bio, free, the best app, app store…) : ${pub.join(", ")} (« ${tout(pub[0]).match(PUB)?.[0]} »)`);

const decks: Record<string, { hashtags: string; slides: { position: number; jpeg_base64: string; position_sophia?: true }[] }> = {};
for (const langue of langues) {
  const slides = [];
  for (const [i, s] of post.slides.entries()) {
    const jpeg = await rendreSlide(post, s, langue);
    const restes = metadonneesRestantes(jpeg);
    if (restes.length) throw new Error(`${langue} #${i + 1} : métadonnées ${restes.join(", ")}`);
    slides.push({ position: i + 1, jpeg_base64: jpeg.toString("base64"), ...(estSlideApp(s) ? { position_sophia: true as const } : {}) });
  }
  decks[langue] = { hashtags: post.legendes[langue], slides };
}

// Les textes lus par la note de pertinence : chaque slide, dans l'ordre.
const textes = post.slides.map((s) => textesSlide(s, LANGUE_SOURCE)).filter(Boolean);

// L'OS refuse deux contenus de même source_url, et plusieurs originaux
// partent du même post de @bittersheeps : chacun TOUJOURS avec « ?variante=<id> ».
const sourceUrl = post.source?.url ? `${post.source.url.split("?")[0]}?variante=${id}` : post.source?.url;

const corps = {
  action: "deposer",
  pod: POD,
  // Un full test (accroche neuve) part sans le post modèle : un original en images finies, rang fixe.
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

if (essai) {
  mkdirSync(essai, { recursive: true });
  writeFileSync(join(essai, `${id}.depot.json`), JSON.stringify(corps));
  console.log(`${id} : écrit dans ${essai} (${Object.keys(decks).join(", ")}, slide Sophia #${app[0] + 1})`);
} else {
  const r = await appelPod<{ id?: string; langues?: string[]; applications?: Record<string, string[]> }>(corps);
  if (!r.ok) throw new Error(`${id} : dépôt refusé : ${r.error}`);
  console.log(`${id} : déposé (livraison ${r.id}) · langues ${r.langues?.join(", ")}${r.applications ? ` · applications ${JSON.stringify(r.applications)}` : ""}`);
}
