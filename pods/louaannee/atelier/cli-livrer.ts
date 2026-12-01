// Usage : npm run livrer -- <id> [--langues en] [--complement] [--essai <dossier>]
//
// Rend le remake posts/<id>.json dans les langues du podz (`LANGUES` : les 7 du
// palier 1) et le DÉPOSE dans la file de validation de l'OS (fonction Edge
// `pods`, action `deposer`). Un deck incomplet arrête la livraison : chaque
// compte du label poste dans une seule langue. Rien n'est diffusé avant
// validation (à la main, ou toute seule 1 h après le dépôt, 0881).
//
// Le label du pod (louaannee_calyra) sert Calyra seule : un deck par langue,
// LA slide Calyra (sa slide d'appli, Ora, refaite avec la vraie capture de
// Calyra et ses libellés traduits ; ou, chez @thatgirlvaultco qui n'en a pas,
// une page AJOUTÉE sur une photo de la banque de l'OS) marquée
// `position_app: "calyra"` : une seule, jamais la couverture ; ici la DERNIÈRE
// (demandes d'Adrien du 01/12 : « seul changement c'est la dernière slide »,
// puis « le podz qui met des photos de bouffe avant une dernière page sur
// Calyra »). Chaque autre slide est SA slide, avec sa provenance ; une photo
// remplacée (célébrité, marque) vient de la banque de l'OS, jamais d'IA.
// Règles de Calyra : pods/CALYRA.md (01/12).
//
// Environnement : POD_JETON. --essai écrit le corps de la requête sur disque
// au lieu de l'envoyer.

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { appelPod, COMPTES_SOURCE, LANGUE_SOURCE as LANGUE_PODZ, LANGUES, languesDuLabel, POD } from "./api.ts";
import { metadonneesRestantes } from "./metadonnees.ts";
import { estSlideApp, languesCompletes, lirePost, RACINE, rendreSlide, textesSlide } from "./slides.ts";

const args = process.argv.slice(2);
const id = args[0];
if (!id) throw new Error("usage : npm run livrer -- <id> [--langues en] [--complement] [--essai <dossier>]");
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const essai = opt("--essai");

const post = lirePost(id);
// La langue de son compte (lo-002, @thatgirlvaultco : l'anglais) ; le français pour @louaannee_healthy.
const LANGUE_SOURCE = post.langue_source ?? LANGUE_PODZ;
if (!(LANGUES as readonly string[]).includes(LANGUE_SOURCE)) throw new Error(`${id} : langue_source ${LANGUE_SOURCE} hors des langues du podz`);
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
// La slide Calyra : une seule, jamais la couverture.
const app = post.slides.flatMap((s, i) => (estSlideApp(s) ? [i] : []));
if (app.length !== 1) throw new Error(`${id} : une seule slide avec la capture de Calyra (zone « calyra » ; trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
if (post.format !== "remake") throw new Error(`${id} : format « remake »`);
if (app[0] === 0) throw new Error(`${id} : Calyra n'est jamais sur la couverture`);
if (app[0] !== post.slides.length - 1) throw new Error(`${id} : la slide Calyra est la dernière (demande d'Adrien du 01/12), trouvée en ${app[0] + 1}`);
if (post.slides.length < 3 || post.slides.length > 15) throw new Error(`${id} : 3 à 15 slides, comme les siennes (trouvé ${post.slides.length})`);
for (const s of post.slides) if (s.zones.filter((z) => z.type === "calyra").length > 1) throw new Error(`${id} : une seule capture de Calyra par slide`);
// Chaque slide : SA slide (images/source/<son post>/<n>.jpg), jamais deux fois, avec sa provenance ;
// seule la page Calyra ajoutée (la dernière) peut être une photo de la banque de l'OS.
const SON_POST = new RegExp(`^https://www\\.tiktok\\.com/@(${COMPTES_SOURCE.join("|").replace(/\./g, "\\.")})/photo/\\d+$`);
const images = post.slides.map((s) => s.image);
for (const [i, s] of post.slides.entries()) {
  const o = post.images?.[s.image];
  if (i === app[0] && s.image.startsWith("images/banque/")) {
    if (!o?.banque || !existsSync(join(RACINE, s.image))) throw new Error(`${id} slide ${i + 1} : la page Calyra ajoutée est une photo de la banque de l'OS (images/banque/, id dans \`images\` du post)`);
    continue;
  }
  if (!/^images\/source\/\d+\/\d+\.jpg$/.test(s.image)) throw new Error(`${id} slide ${i + 1} : l'image est une de ses slides (images/source/<son post>/<n>.jpg, npm run source)`);
  if (!o?.source || !o.url || !SON_POST.test(o.url)) throw new Error(`${id} slide ${i + 1} : provenance manquante (\`images\` du post : source, url de son post, slide) pour ${s.image}`);
}
if (new Set(images).size !== images.length) throw new Error(`${id} : une de ses slides sert deux fois`);
// Une photo remplacée (zone « image ») : une photo de la banque de l'OS (images/banque/, son id) ; jamais générée, jamais deux fois.
const poses = post.slides.flatMap((s) => s.zones.flatMap((z) => (z.type === "image" ? [z.src ?? ""] : [])));
for (const p of poses) {
  if (!existsSync(join(RACINE, p))) throw new Error(`${id} : ${p} introuvable`);
  if (!p.startsWith("images/banque/") || !post.images?.[p]?.banque) throw new Error(`${id} : ${p} : seulement une photo de la banque de l'OS (images/banque/, id dans \`images\` du post), aucune image générée`);
}
if (new Set(poses).size !== poses.length) throw new Error(`${id} : une photo remplacée sert deux fois`);
const tout = (l: string) => [post.titre[l] ?? "", post.legendes[l] ?? "", ...post.slides.map((s) => textesSlide(s, l))].join(" \n ");
// Calyra n'est écrite que sur sa slide, toujours avec le mot « appli » de la langue ;
// nulle part un autre compteur de calories (Ora, la sienne, compris) ni une autre appli de l'OS.
const CONCURRENTES = /\b(Ora|Cal ?AI|MyFitnessPal|Yazio|Lifesum|Foodvisor|Micron|Fastic|Lose It|Noom|Cronometer|FatSecret|Sophia|Atala|Artura)\b/;
const conc = langues.filter((l) => CONCURRENTES.test(tout(l)));
if (conc.length) throw new Error(`${id} : une autre appli est citée (${conc.join(", ")} : « ${tout(conc[0]).match(CONCURRENTES)?.[0]} ») : seulement Calyra, sur sa slide`);
const ailleurs = post.slides.flatMap((s, i) => (i !== app[0] && langues.some((l) => /calyra/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Calyra citée hors de sa slide (${ailleurs.join(", ")})`);
const MOT_APPLI: Record<string, RegExp> = { fr: /appli\s+Calyra/i, en: /Calyra\s+app/i, hu: /Calyra\s+alkalmaz[aá]s/i, sr: /aplikacij\w*\s+Calyra/i, it: /app\s+Calyra/i, ro: /aplica[țt]i\w*\s+Calyra/i, "pt-BR": /app\s+Calyra/i, de: /Calyra-App/i, tr: /Calyra\s+uygulama/i };
const sansMot = langues.filter((l) => !(MOT_APPLI[l] ?? /Calyra/).test(textesSlide(post.slides[app[0]], l)));
if (sansMot.length) throw new Error(`${id} : sur sa slide, Calyra va avec le mot « appli » de la langue (${sansMot.join(", ")})`);
const appliAilleurs = langues.filter((l) => l !== "fr" && /\bl.appli\b/i.test(tout(l)));
if (appliAilleurs.length) throw new Error(`${id} : « l'appli » dans une langue qui n'est pas le français (${appliAilleurs.join(", ")})`);
const enLegende = langues.filter((l) => /calyra/i.test(post.legendes[l] ?? "") || /calyra/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas de Calyra dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
// Jamais un @ (leur @, ou le « by @… » des photos qu'elles reprennent), ni leur nom.
const arobase = langues.filter((l) => /@|louaannee|thatgirlvault|nadinecooks/i.test(tout(l)));
if (arobase.length) throw new Error(`${id} : aucun @ ni son nom (${arobase.join(", ")})`);
// Ce qui reste interdit (pods/CALYRA.md) : une promesse garantie, l'extrême, le médical, « exact ».
const INTERDIT: [string, RegExp][] = [
  ["une promesse chiffrée garantie", /-\s?\d+\s?kg\s+(en|in|în|em|za|alatt)\s|ventre plat en|flat (belly|stomach) in|lapos has/i],
  ["l'extrême", /je[uû]ne de|jours? sans manger|days? without eating|sauter (un|des) repas|skip(ping)? meals|vomi|m[ée]riter (ton|son) repas|earn your (meal|food)/i],
  ["le médical", /diab[eè]t|anorex|boulimi|trouble(s)? (du comportement )?alimentaire|eating disorder|m[ée]dicament|medication|gu[ée]rit|soigne/i],
  ["« exact »", /\bexact(e|ly|o|a|ă|an)?\b|au gramme pr[eè]s|100\s?%\s?pr[ée]cis|100\s?% (accurate|precise|preciso|precis)/i],
];
for (const [quoi, re] of INTERDIT) {
  const ou = langues.filter((l) => re.test(tout(l)));
  if (ou.length) throw new Error(`${id} : ${quoi} (pods/CALYRA.md) : ${ou.join(", ")} (« ${tout(ou[0]).match(re)?.[0]} »)`);
}
// Jamais une formule de pub.
const PUB = /t[ée]l[ée]charge|essaie(-la)?\b|lien en bio|gratuit|la meilleure appli|abonnement|\bdownload|\btry it\b|link in (my )?bio|\bfree\b|the best app|subscription|let[öo]lt|ingyenes|preuzmi|besplatn|scarica|gratis|la migliore app|descarc[ăa]|gratuit[ăa]?|baixe|baixar|grátis|link na bio|melhor app|assinatura/i;
const pub = langues.filter((l) => PUB.test(tout(l)));
if (pub.length) throw new Error(`${id} : formule de pub (télécharge, essaie, lien en bio, gratuit, la meilleure appli, abonnement…) : ${pub.join(", ")} (« ${tout(pub[0]).match(PUB)?.[0]} »)`);

const decks: Record<string, { hashtags: string; slides: { position: number; jpeg_base64: string; position_app?: "calyra" }[] }> = {};
for (const langue of langues) {
  const slides = [];
  for (const [i, s] of post.slides.entries()) {
    const jpeg = await rendreSlide(post, s, langue);
    const restes = metadonneesRestantes(jpeg);
    if (restes.length) throw new Error(`${langue} #${i + 1} : métadonnées ${restes.join(", ")}`);
    slides.push({ position: i + 1, jpeg_base64: jpeg.toString("base64"), ...(estSlideApp(s) ? { position_app: "calyra" as const } : {}) });
  }
  decks[langue] = { hashtags: post.legendes[langue], slides };
}

// Les textes lus par la note de pertinence : chaque slide, dans l'ordre.
const textes = post.slides.map((s) => textesSlide(s, LANGUE_SOURCE)).filter(Boolean);

// L'OS refuse deux contenus de même source_url, et plusieurs remakes
// peuvent partir du même post : chacun TOUJOURS avec « ?variante=<id> ».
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
  console.log(`${id} : écrit dans ${essai} (${Object.keys(decks).join(", ")}, slide Calyra #${app[0] + 1})`);
} else {
  const r = await appelPod<{ id?: string; langues?: string[]; applications?: Record<string, string[]> }>(corps);
  if (!r.ok) throw new Error(`${id} : dépôt refusé : ${r.error}`);
  console.log(`${id} : déposé (livraison ${r.id}) · langues ${r.langues?.join(", ")}${r.applications ? ` · applications ${JSON.stringify(r.applications)}` : ""}`);
}
