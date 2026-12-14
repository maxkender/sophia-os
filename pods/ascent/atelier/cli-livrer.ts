// Usage : npm run livrer -- <id> [--langues en] [--complement] [--qualite 82] [--essai <dossier>]
//
// Rend le remake posts/<id>.json dans les langues du podz (`LANGUES` : les 7 du
// palier 1) et le DÉPOSE dans la file de validation de l'OS (fonction Edge
// `pods`, action `deposer`). Un deck incomplet arrête la livraison : chaque
// compte du label poste dans une seule langue. Rien n'est diffusé avant
// validation (à la main, ou toute seule 1 h après le dépôt, 0881).
//
// Le label du pod (ascent_sophia_art) sert Sophia ET Artura (comme le podz 55) :
// UNE slide d'appli par post, au milieu de sa liste (ni la couverture ni la
// dernière), en deux variantes à la même position :
// - `decks` : le deck Sophia de chaque langue, sa slide d'appli marquée
//   `position_sophia` ;
// - `decks_applications.artura` : la variante Artura de chaque langue, sa slide
//   d'appli marquée `position_app` avec son image, toutes les autres
//   `reprendre` (l'image du deck Sophia).
// SANS LOGO ni capture (Adrien, 10/12) : chaque appli n'est nommée que par sa
// phrase vraie, sur SA slide, dans SA variante ; jamais dans le titre ni la
// légende. Chaque slide est SA slide, avec sa provenance ; son texte est effacé
// (son fond refait de ses zones sans texte, ou `npm run fond` sur sa photo,
// jamais d'IA) puis réécrit.
//
// Environnement : POD_JETON. --essai écrit le corps de la requête sur disque
// au lieu de l'envoyer.

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { appelPod, LANGUE_SOURCE, LANGUES, languesDuLabel, POD } from "./api.ts";
import { metadonneesRestantes } from "./metadonnees.ts";
import { APPS_SLIDE as APPS, type AppSlide as App, estSlideApp, languesCompletes, lirePost, RACINE, rendreSlide, textesSlide } from "./slides.ts";

const args = process.argv.slice(2);
const id = args[0];
if (!id) throw new Error("usage : npm run livrer -- <id> [--langues en] [--complement] [--qualite 82] [--essai <dossier>]");
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const essai = opt("--essai");
// La qualité JPEG (82 par défaut) : la fonction `pods` répond HTTP 546 au-delà de ~25 Mo de corps.
const qualite = Number(opt("--qualite") ?? process.env.QUALITE ?? 82);
process.env.QUALITE = String(qualite);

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
// La slide d'appli : une seule, ni la couverture ni la dernière (un point au milieu de sa liste).
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide d'appli (\`app\` de la slide ; trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
const pApp = app[0];
if (post.format !== "remake") throw new Error(`${id} : format « remake »`);
if (pApp === 0) throw new Error(`${id} : jamais d'appli sur la couverture`);
if (pApp === post.slides.length - 1) throw new Error(`${id} : jamais d'appli sur la dernière slide (un point au milieu de sa liste)`);
if (post.slides.length < 3 || post.slides.length > 18) throw new Error(`${id} : 3 à 18 slides, comme les siennes (trouvé ${post.slides.length})`);
// Chaque slide : SA slide (images/source/<son post>/<n>.jpg), jamais deux fois, avec sa provenance,
// son texte effacé (une zone `efface` qui couvre son `bloc`, ou `fond` écrit par npm run fond) et réécrit.
const SON_POST = /^https:\/\/www\.tiktok\.com\/@[\w.]+\/photo\/\d+$/;
const images = post.slides.map((s) => s.image);
for (const [i, s] of post.slides.entries()) {
  if (!/^images\/source\/\d+\/\d+\.jpg$/.test(s.image) || !existsSync(join(RACINE, s.image))) throw new Error(`${id} slide ${i + 1} : l'image est une de ses slides (images/source/<son post>/<n>.jpg, npm run source)`);
  const o = post.images?.[s.image];
  if (!o?.source || !o.url || !SON_POST.test(o.url)) throw new Error(`${id} slide ${i + 1} : provenance manquante (\`images\` du post : source, url de son post, slide) pour ${s.image}`);
  if (s.fond) {
    if (s.fond !== s.image.replace("images/source/", "images/fond/") || !existsSync(join(RACINE, s.fond))) throw new Error(`${id} slide ${i + 1} : \`fond\` est sa slide sans son texte (images/fond/<son post>/<n>.jpg, npm run fond)`);
  } else {
    if (!s.efface?.length) throw new Error(`${id} slide ${i + 1} : son texte n'est pas effacé (zones \`efface\`, npm run zones)`);
    const couvre = s.efface.some(([ex, ey, el, eh]) => ex <= s.bloc.x && ey <= s.bloc.y && ex + el >= s.bloc.x + 40 && ey + eh >= (s.bloc.bas ?? s.bloc.y));
    if (!couvre) throw new Error(`${id} slide ${i + 1} : la zone \`efface\` ne couvre pas son texte (de ${s.bloc.y} à ${s.bloc.bas ?? "?"})`);
  }
}
if (new Set(images).size !== images.length) throw new Error(`${id} : une de ses slides sert deux fois`);

// Les textes : chaque appli n'est nommée que sur SA slide, dans SA variante.
const NOMS: Record<App, RegExp> = { sophia: /\bsophia\b/i, artura: /\bartura\b/i };
const deck = (l: string, a: App) => [post.titre[l] ?? "", post.legendes[l] ?? "", ...post.slides.map((s) => textesSlide(s, l, a))].join(" \n ");
for (const l of langues) {
  for (const a of APPS) {
    const sienne = textesSlide(post.slides[pApp], l, a);
    if (!new RegExp(`\\b${a === "sophia" ? "Sophia" : "Artura"}\\b`).test(sienne)) throw new Error(`${id} ${l} : la slide ${a} nomme ${a === "sophia" ? "Sophia" : "Artura"} (« i use the … app »)`);
    for (const autre of APPS.filter((x) => x !== a)) if (NOMS[autre].test(sienne)) throw new Error(`${id} ${l} : la slide ${a} cite aussi ${autre}`);
  }
  const ailleurs = post.slides.flatMap((s, i) => (i !== pApp && APPS.some((a) => NOMS[a].test(textesSlide(s, l))) ? [i + 1] : []));
  if (ailleurs.length) throw new Error(`${id} ${l} : une appli citée hors de sa slide (${ailleurs.join(", ")})`);
  if (APPS.some((a) => NOMS[a].test(post.titre[l] ?? "") || NOMS[a].test(post.legendes[l] ?? ""))) throw new Error(`${id} ${l} : aucune appli dans le titre ni la légende TikTok`);
}
// Les phrases vraies, dans chaque langue. Sophia : dix minutes par jour, de courtes leçons écrites par
// des professeurs, un quiz après chacune. Artura : un chef-d'œuvre par jour et l'histoire qu'il y a
// derrière. Rien d'autre sur les applis (ni IA, ni chiffre, ni promesse).
const VRAIE: Record<App, Record<string, RegExp[]>> = {
  sophia: {
    en: [/ten minutes a day/i, /lessons written by teachers/i, /quiz/i],
    hu: [/napi tíz perc/i, /tanárok által írt rövid leckék/i, /kvíz/i],
    sr: [/deset minuta dnevno/i, /lekcije koje pišu profesori/i, /kviz/i],
    it: [/dieci minuti al giorno/i, /lezioni scritte da professori/i, /quiz/i],
    "pt-BR": [/dez minutos por dia/i, /aulas curtas escritas por professores/i, /quiz/i],
    el: [/δέκα λεπτά την ημέρα/i, /μαθήματα γραμμένα από καθηγητές/i, /κουίζ/i],
    ro: [/zece minute pe zi/i, /lecții scurte scrise de profesori/i, /quiz/i],
  },
  artura: {
    en: [/one masterpiece a day/i, /the story behind it/i],
    hu: [/napi egy remekmű/i, /a mögötte álló történet/i],
    sr: [/jedno remek-delo dnevno/i, /priču iza njega/i],
    it: [/un capolavoro al giorno/i, /la storia che c['’]è dietro/i],
    "pt-BR": [/uma obra-prima por dia/i, /a história por trás dela/i],
    el: [/ένα αριστούργημα την ημέρα/i, /την ιστορία πίσω του/i],
    ro: [/o capodoperă pe zi/i, /povestea din spatele ei/i],
  },
};
for (const a of APPS) {
  const fausse = langues.filter((l) => !VRAIE[a][l] || VRAIE[a][l].some((r) => !r.test(textesSlide(post.slides[pApp], l, a).replace(/\s+/g, " "))));
  if (fausse.length) throw new Error(`${id} : la slide ${a} dit sa phrase vraie : ${fausse.join(", ")}`);
  if (langues.some((l) => /\b(IA|AI|KI|MI|VI)\b/.test(textesSlide(post.slides[pApp], l, a)) || /intelligen|intelig|νοημοσύν/i.test(textesSlide(post.slides[pApp], l, a)))) throw new Error(`${id} : jamais d'IA dans la phrase de ${a}`);
}
// Nulle part une autre appli (apprentissage, culture, art, lecture), avec sa majuscule.
const AUTRES = /\b(Wondering|Duolingo|Kaja|Fathom(ly)?|Brilliant|Elevate|Lumosity|Imprint|Headway|Blinkist|Uptime|Nibble|Quizlet|Anki|Khan Academy|Coursera|Udemy|Skillshare|MasterClass|Babbel|Busuu|Memrise|Smartify|DailyArt|Daily Art|Artsy|WikiArt|Google Arts|Arts & Culture|Goodreads|Kindle|Audible|Libby|StoryGraph|Notion|Pinterest|Substack|YouTube|ChatGPT|Instagram|TikTok)\b/;
const autres = langues.flatMap((l) => APPS.map((a) => [l, a, deck(l, a)] as const)).filter(([, , t]) => AUTRES.test(t));
if (autres.length) throw new Error(`${id} : une autre appli ou marque est citée (${autres[0][0]} ${autres[0][1]} : « ${autres[0][2].match(AUTRES)?.[0]} »)`);
// Jamais son @ ni son nom.
const lui = langues.filter((l) => APPS.some((a) => /@|ascentialism/i.test(deck(l, a))));
if (lui.length) throw new Error(`${id} : ni son @, ni son nom (${lui.join(", ")})`);
// Jamais une formule de pub.
const PUB = /\bdownload|link in (my )?bio|\bfree\b|free trial|the best app|app store|let[öo]lt|ingyenes|link a bio|preuzmi|besplatn|najbolja aplikacija|scarica|gratis|gratuit|la migliore app|descarc[ăa]|cea mai bun[ăa] aplica|baixe|baixar|grátis|link na bio|melhor app|δωρεάν|κατέβασε|η καλύτερη εφαρμογή/i;
const pub = langues.flatMap((l) => APPS.map((a) => [l, deck(l, a)] as const)).filter(([, t]) => PUB.test(t));
if (pub.length) throw new Error(`${id} : formule de pub (${pub[0][0]} : « ${pub[0][1].match(PUB)?.[0]} »)`);

type SlideSophia = { position: number; jpeg_base64: string; position_sophia?: true };
type SlideApp = { position: number; reprendre?: true; position_app?: true; jpeg_base64?: string };
const decks: Record<string, { hashtags: string; slides: SlideSophia[] }> = {};
const variantes: Partial<Record<App, Record<string, { hashtags: string; slides: SlideApp[] }>>> = {};
let octets = 0;
const jpeg = async (s: (typeof post.slides)[number], l: string, a: App, ou: string) => {
  const j = await rendreSlide(post, s, l, a);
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
const textes = post.slides.map((s) => textesSlide(s, LANGUE_SOURCE, "sophia")).filter(Boolean);

// L'OS refuse deux contenus de même source_url, et plusieurs originaux
// partent du même post de @ascentialism : chacun TOUJOURS avec « ?variante=<id> ».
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
  if (!r.ok) throw new Error(`${id} : dépôt refusé : ${r.error}${/546/.test(r.error ?? "") ? ` (corps trop lourd : ${mo} Mo ; relance en deux fois, --langues … puis --complement)` : ""}`);
  console.log(`${id} : déposé (livraison ${r.id}) · langues ${r.langues?.join(", ")}${r.applications ? ` · applications ${JSON.stringify(r.applications)}` : ""} · ${mo} Mo, qualité ${qualite}`);
}
