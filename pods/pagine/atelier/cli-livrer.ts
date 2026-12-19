// Usage : npm run livrer -- <id> [--langues en] [--complement] [--essai <dossier>]
//
// Rend le remake posts/<id>.json dans les langues du podz (`LANGUES` : les 7 du
// palier 1) et le DÉPOSE dans la file de validation de l'OS (fonction Edge
// `pods`, action `deposer`). Un deck incomplet arrête la livraison : chaque
// compte du label poste dans une seule langue. Rien n'est diffusé avant
// validation (à la main, ou toute seule 1 h après le dépôt, 0881).
//
// Le label du pod (pagine_sophia) sert Sophia seule : un deck par langue, LA
// slide Sophia (une mission au milieu de sa liste, avec le LOGO de Sophia et
// son nom à la place de l'icône de son appli, jamais une capture de l'appli)
// marquée `position_sophia` : une seule, ni la couverture ni la dernière.
// Chaque slide est SA slide, avec sa provenance ; son texte est effacé (son
// papier refait de ses zones sans texte, jamais d'IA) puis réécrit.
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
// La slide Sophia : une seule, ni la couverture ni la dernière (une mission au milieu de sa liste).
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide Sophia (\`sophia\` de la slide ; trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
if (post.format !== "remake") throw new Error(`${id} : format « remake »`);
if (app[0] === 0) throw new Error(`${id} : Sophia n'est jamais sur la couverture`);
if (app[0] === post.slides.length - 1) throw new Error(`${id} : Sophia n'est jamais sur la dernière slide (une mission au milieu de sa liste)`);
if (post.slides.length < 3 || post.slides.length > 18) throw new Error(`${id} : 3 à 18 slides, comme les siennes (trouvé ${post.slides.length})`);
// Ni logo ni capture de l'appli sur la slide Sophia (Adrien, 02/12) : la phrase vraie seule.
// Chaque slide : SA slide (images/source/<son post>/<n>.jpg), jamais deux fois, avec sa provenance,
// son texte effacé (une zone `efface` qui couvre son `bloc`) et réécrit.
// Un de SES comptes modèles : tous ceux de « Posts prouvés à refaire » (`npm run boite`), pas seulement le premier (8/12).
const SON_POST = /^https:\/\/www\.tiktok\.com\/@[\w.]+\/photo\/\d+$/;
const images = post.slides.map((s) => s.image);
for (const [i, s] of post.slides.entries()) {
  if (!/^images\/source\/\d+\/\d+\.jpg$/.test(s.image) || !existsSync(join(RACINE, s.image))) throw new Error(`${id} slide ${i + 1} : l'image est une de ses slides (images/source/<son post>/<n>.jpg, npm run source)`);
  const o = post.images?.[s.image];
  if (!o?.source || !o.url || !SON_POST.test(o.url)) throw new Error(`${id} slide ${i + 1} : provenance manquante (\`images\` du post : source, url de son post, slide) pour ${s.image}`);
  if (!s.efface?.length) throw new Error(`${id} slide ${i + 1} : son texte n'est pas effacé (zones \`efface\`, npm run zones)`);
  const couvre = s.efface.some(([ex, ey, el, eh]) => ex <= s.bloc.x && ey <= s.bloc.y && ex + el >= s.bloc.x + 40 && ey + eh >= (s.bloc.bas ?? s.bloc.y));
  if (!couvre) throw new Error(`${id} slide ${i + 1} : la zone \`efface\` ne couvre pas son texte (de ${s.bloc.y} à ${s.bloc.bas ?? "?"})`);
}
if (new Set(images).size !== images.length) throw new Error(`${id} : une de ses slides sert deux fois`);
const tout = (l: string) => [post.titre[l] ?? "", post.legendes[l] ?? "", ...post.slides.map((s) => textesSlide(s, l))].join(" \n ");
// Sophia n'est écrite que sur sa slide ; nulle part une autre appli : ni la sienne (BedOut, son
// réveil), ni une messagerie ou un réseau qu'elle nomme (WhatsApp, Instagram…), ni une concurrente
// (apprentissage, culture générale, résumés, temps d'écran) ; leurs noms, avec leur majuscule.
const CONCURRENTES = /\b(BedOut|Bed Out|WhatsApp|Whatsapp|Instagram|Telegram|Snapchat|TikTok|Spotify|Wondering|Mochivia|Duolingo|Kaja|Fathom(ly)?|Brilliant|Elevate|Lumosity|Imprint|Headway|Blinkist|Uptime|Nibble|Quizlet|Anki|Khan Academy|Coursera|Udemy|Skillshare|MasterClass|Babbel|Busuu|Memrise|Opal|One Sec|ScreenZen|Clearspace|AppBlock|Jomo|Refocus|Headspace|Finch|Deepstash|Shortform|Speechify|ChatGPT)\b/;
const conc = langues.filter((l) => CONCURRENTES.test(tout(l)));
if (conc.length) throw new Error(`${id} : une autre appli ou marque est citée (${conc.join(", ")} : « ${tout(conc[0]).match(CONCURRENTES)?.[0]} ») : seulement Sophia, sur sa slide`);
const ailleurs = post.slides.flatMap((s, i) => (i !== app[0] && langues.some((l) => /sophia/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Sophia citée hors de sa slide (${ailleurs.join(", ")})`);
const absente = langues.filter((l) => !/\bSophia\b/.test(textesSlide(post.slides[app[0]], l)));
if (absente.length) throw new Error(`${id} : sa slide nomme Sophia (« i use Sophia … ») : ${absente.join(", ")}`);
// La phrase vraie, dans chaque langue : dix minutes par jour, de courtes leçons écrites par des
// professeurs, un quiz après chacune. Rien d'autre sur l'appli (ni IA, ni chiffre, ni promesse).
const VRAIE: Record<string, RegExp[]> = {
  it: [/dieci minuti al giorno/i, /lezioni scritte da professori/i, /quiz/i],
  en: [/ten minutes a day/i, /lessons written by teachers/i, /quiz/i],
  hu: [/napi tíz perc/i, /tanárok által írt rövid leckék/i, /kvíz/i],
  sr: [/deset minuta dnevno/i, /lekcije koje pišu profesori/i, /kviz/i],
  "pt-BR": [/dez minutos por dia/i, /aulas curtas escritas por professores/i, /quiz/i],
  ro: [/zece minute pe zi/i, /lecții scurte scrise de profesori/i, /quiz/i],
  tr: [/günde on dakika/i, /öğretmenlerin yazdığı kısa dersler/i, /test/i],
  // Palier 2 (12/12) : sept langues de plus.
  pl: [/dziesięć minut dziennie/i, /krótkie lekcje pisane przez nauczycieli/i, /quiz/i],
  el: [/δέκα λεπτά την ημέρα/i, /μαθήματα γραμμένα από καθηγητές/i, /κουίζ/i],
  fr: [/dix minutes par jour/i, /leçons écrites par des profs/i, /quiz/i],
  sk: [/desať minút denne/i, /krátke lekcie písané učiteľmi/i, /kvíz/i],
  de: [/zehn Minuten am Tag/i, /kurze Lektionen von Lehrkräften/i, /Quiz/i],
  cs: [/deset minut denně/i, /krátké lekce psané učiteli/i, /kvíz/i],
  lt: [/dešimt minučių per dieną/i, /mokytojų parašytos trumpos pamokos/i, /viktorin/i],
  // Sept langues ouvertes le 19/12.
  "es-419": [/diez minutos al día/i, /lecciones cortas escritas por profesores/i, /quiz/i],
  es: [/diez minutos al día/i, /lecciones cortas escritas por profesores/i, /quiz/i],
  hr: [/deset minuta dnevno/i, /kratke lekcije koje pišu profesori/i, /kviz/i],
  fi: [/kymmenen minuuttia päivässä/i, /opettajien kirjoittamia lyhyitä oppitunteja/i, /visa/i],
  nl: [/tien minuten per dag/i, /korte lessen geschreven door docenten/i, /quiz/i],
  lv: [/desmit minūtes dienā/i, /skolotāju rakstītas īsas nodarbības/i, /viktorīn/i],
  sv: [/tio minuter om dagen/i, /korta lektioner skrivna av lärare/i, /quiz/i],
};
const fausse = langues.filter((l) => !VRAIE[l] || VRAIE[l].some((r) => !r.test(textesSlide(post.slides[app[0]], l).replace(/\s+/g, " "))));
if (fausse.length) throw new Error(`${id} : sa slide dit la phrase vraie (dix minutes par jour, de courtes leçons écrites par des professeurs, un quiz après chacune) : ${fausse.join(", ")}`);
if (langues.some((l) => /\b(IA|AI|KI|MI|YZ|VI)\b/.test(textesSlide(post.slides[app[0]], l)) || /intelligen|intelig|zek[aâ]|tekoäly|mākslīg|umjetn|\bUI\b/i.test(textesSlide(post.slides[app[0]], l)))) throw new Error(`${id} : jamais d'IA dans la phrase de Sophia`);
const enLegende =langues.filter((l) => /sophia/i.test(post.legendes[l] ?? "") || /sophia/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas de Sophia dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
// Jamais son @ ni son nom, ni son appli (#bedout).
const lui = langues.filter((l) => /@|pagine\.?disciplina|bedout/i.test(tout(l)));
if (lui.length) throw new Error(`${id} : ni son @, ni son nom, ni son appli (${lui.join(", ")})`);
// Jamais une formule de pub.
const PUB = /\bdownload|link in (my )?bio|\bfree\b|free trial|the best app|app store|let[öo]lt|ingyenes|link a bio|preuzmi|besplatn|najbolja aplikacija|scarica|gratis|gratuit|la migliore app|descarc[ăa]|cea mai bun[ăa] aplica|baixe|baixar|grátis|link na bio|melhor app|ücretsiz|\bindir\b|en iyi uygulama|t[ée]l[ée]charge|lien en bio|la meilleure appli|herunterladen|kostenlos|gratis|Link in (der )?Bio|die beste App|pobierz|za darmo|darmow|link w bio|najlepsza aplikacja|st[áa]hni|stiahni|zdarma|zadarmo|najlepšia aplikácia|nejlepší aplikace|κατέβασε|δωρεάν|atsisi[ųu]sk|nemokam|geriausia programėlė|descarg[ao]|link en (la )?bio|la mejor app|\blataa\b|\bilmai(nen|seksi)\b|paras sovellus|linkki biossa|de beste app|lejupielād|bezmaks|labākā lietotne|ladda ner|länk i bio|bästa appen/i;
const pub = langues.filter((l) => PUB.test(tout(l)));
if (pub.length) throw new Error(`${id} : formule de pub (download, link in bio, free, the best app, app store…) : ${pub.join(", ")} (« ${tout(pub[0]).match(PUB)?.[0]} »)`);

// Un montant ne se coupe jamais en fin de ligne (« 200 / zł », « 1 / 200 ») ; en français, « : ? ! ; » se collent au mot par une espace insécable (13/12).
const COUPE = /\d (\d{3}(?!\d)|€|%|zł|Kč|lei|de lei|lira|liralık|dinara|forint|Ft|km|kr)(?=[\s.,;:!?)»”“]|$)|R\$ \d/;
const coupes = langues.filter((l) => post.slides.some((s) => COUPE.test(textesSlide(s, l))) || (l === "fr" && post.slides.some((s) => / [:?!;»]|« /.test(textesSlide(s, l)))));
if (coupes.length) throw new Error(`${id} : espace normale dans un montant ou avant « : ? ! ; » en français (${coupes.join(", ")}) : mets une espace insécable`);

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
// partent du même post de @pagine.disciplina : chacun TOUJOURS avec « ?variante=<id> ».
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
