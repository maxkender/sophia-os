// Usage : npm run livrer -- <id> [--langues en] [--complement] [--essai <dossier>]
//
// Rend l'original posts/<id>.json dans les langues du podz (`LANGUES` : les 7 du palier 1)
// et le DÉPOSE dans la file de validation de l'OS (fonction Edge `pods`,
// action `deposer`). Un deck incomplet arrête la livraison : chaque compte du
// label poste dans une seule langue, un post sans la sienne le laisserait à sec.
// Rien n'est diffusé avant validation (à la main, ou toute seule 1 h après).
//
// Le label du pod (kai_calyra) sert Calyra seule : un deck par langue, LA
// slide Calyra (celle où sa case d'appli, LooksLab ou une autre, devient la
// case Calyra : la carte de l'appli, libellés traduits, et son logo) marquée
// `position_app: "calyra"` : une seule. Chaque image est SA slide, avec sa
// provenance (`images` du post : son post, le numéro de la slide).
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
if (app.length !== 1) throw new Error(`${id} : une seule slide avec la case Calyra (trouvé : ${app.map((i) => i + 1).join(", ") || "aucune"})`);
if (post.format !== "remake") throw new Error(`${id} : format « remake »`);
// Ses posts de coupes de cheveux n'ont pas de couverture : leur 1re slide porte le nom de la coupe (`titre`).
if (!post.slides[0]?.zones.some((z) => z.type === "couverture" || z.type === "titre" || z.type === "texte")) throw new Error(`${id} : la couverture d'abord (zone « couverture », ou son titre en slide 1 : « titre », ou « texte » pour les couvertures de @toji.gym1)`);
if (post.slides.slice(1).some((s) => s.zones.some((z) => z.type === "couverture"))) throw new Error(`${id} : une seule couverture`);
if (app[0] === 0) throw new Error(`${id} : la case Calyra n'est jamais sur la couverture`);
if (post.slides.length < 3 || post.slides.length > 12) throw new Error(`${id} : 3 à 12 slides, comme les siennes (trouvé ${post.slides.length})`);
for (const s of post.slides) if (s.zones.filter((z) => z.type === "calyra").length > 1) throw new Error(`${id} : une seule case Calyra par slide`);
// Chaque slide : SA slide (images/source/<son post>/<n>.jpg), jamais deux fois, avec sa provenance.
const images = post.slides.map((s) => s.image);
for (const [i, s] of post.slides.entries()) {
  // La slide d'appli ajoutée à un post qui n'en a pas (pods/ROUTINE.md, 14/12) peut poser sur son fond uni
  // (images/source/<son post>/fond-<nom>.jpg : sa couleur de fond, sans rien d'autre), jamais une autre slide.
  const fondApp = /^images\/source\/\d+\/fond-[a-z0-9-]+\.jpg$/.test(s.image) && estSlideApp(s);
  if (!fondApp && !/^images\/source\/\d+\/\d+\.jpg$/.test(s.image)) throw new Error(`${id} slide ${i + 1} : l'image est une de ses slides (images/source/<son post>/<n>.jpg, npm run source)`);
  const o = post.images?.[s.image];
  // Un de SES comptes modèles : tous ceux de « Posts prouvés à refaire » (`npm run boite`), pas seulement le premier (8/12).
  if (!o?.source || !o.url || !/^https:\/\/www\.tiktok\.com\/@[\w.]+\/photo\/\d+$/.test(o.url)) throw new Error(`${id} slide ${i + 1} : provenance manquante (\`images\` du post : source, url de son post, slide) pour ${s.image}`);
}
if (new Set(images).size !== images.length) throw new Error(`${id} : une de ses slides sert deux fois`);
// Calyra n'est écrite que sur sa slide, toujours avec le mot « appli » de la langue ;
// nulle part un autre compteur de calories (Micron, la sienne, compris) ni une autre appli de l'OS.
const CONCURRENTES = /\blooks\s?lab\b|skin\s?maxx|\bumax\b|\bqoves\b|rizz\s?gpt|\bmicron\b|cal\s?ai\b|myfitnesspal|my\s+fitness\s+pal|yazio|lose\s?it\b|lifesum|foodvisor|cronometer|fatsecret|macrofactor|\bnoom\b|\bfitia\b|\bsnapcalorie|sophia|atala|artura|micabo|unswipe/i;
const conc = post.slides.flatMap((s, i) => (langues.some((l) => CONCURRENTES.test(textesSlide(s, l))) ? [i + 1] : []));
if (conc.length) throw new Error(`${id} : une autre appli est citée (slides ${conc.join(", ")}) : seulement Calyra, sur sa slide`);
const concLeg = langues.filter((l) => CONCURRENTES.test(post.legendes[l] ?? "") || CONCURRENTES.test(post.titre[l] ?? ""));
if (concLeg.length) throw new Error(`${id} : une autre appli dans le titre ou la légende (${concLeg.join(", ")})`);
const ailleurs = post.slides.flatMap((s, i) => (i !== app[0] && langues.some((l) => /calyra/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (ailleurs.length) throw new Error(`${id} : Calyra citée hors de sa slide (${ailleurs.join(", ")})`);
const MOT_APPLI: Record<string, RegExp> = { fr: /appli\s+Calyra/i, en: /Calyra\s+app|app\s+like\s+Calyra/i, de: /Calyra-App/i, it: /app\s+Calyra/i, ro: /aplicați(a|ei)\s+Calyra/i, hu: /Calyra\s+(app|alkalmazás)/i, sr: /aplikacij\w*\s+Calyra/i, tr: /Calyra\s+uygulama/i };
const sansMot = langues.filter((l) => !(MOT_APPLI[l] ?? /app/i).test(textesSlide(post.slides[app[0]], l)));
if (sansMot.length) throw new Error(`${id} : sur sa slide, Calyra va avec le mot « appli » de la langue (${sansMot.join(", ")})`);
const enLegende = langues.filter((l) => /calyra/i.test(post.legendes[l] ?? "") || /calyra/i.test(post.titre[l] ?? ""));
if (enLegende.length) throw new Error(`${id} : pas de Calyra dans le titre ni la légende TikTok (${enLegende.join(", ")})`);
// Jamais un @ ni son nom.
const arobase = post.slides.flatMap((s, i) => (langues.some((l) => /@|kai\.?maxed/i.test(textesSlide(s, l))) ? [i + 1] : []));
if (arobase.length) throw new Error(`${id} : pas de @ ni de nom de compte sur les slides (${arobase.join(", ")})`);
// Les règles de Calyra (pods/CALYRA.md, assouplies le 01/12), dans toutes les langues,
// slides, titre et légende. Permis : la perte de poids, la sèche, les calories et les
// macros d'un repas, un objectif personnel en témoignage, « tracker ». Interdits : une
// promesse chiffrée garantie, l'extrême, le médical, « exact / au gramme près ».
const tout = (l: string) => [post.titre[l] ?? "", post.legendes[l] ?? "", ...post.slides.map((s) => textesSlide(s, l))].join(" — ");
const GARDE_FOUS: [string, RegExp][] = [
  ["une promesse chiffrée garantie", /-?\d+\s?(kg|kilos?|lbs?|pounds?|livres)\s+(en|in|în|za|alatt|içinde|binnen|entro)\s+\d+|\bventre plat|flat (belly|stomach|tummy)|flacher? bauch|pancia piatta|burt[ăa] plat[ăa]|lapos has|ravan stomak|düz karın|tu vas maigrir|you will lose|sans effort|effortless|ohne anstrengung|senza sforzo|f[ăa]r[ăa] efort|er[őo]fesz[íi]t[ée]s n[ée]lk[üu]l|bez napora|avant\s*\/\s*apr[èe]s|before\s*\/\s*after|vorher\s*\/\s*nachher|garanti|guarantee/i],
  ["l'extrême", /\b([1-9]\d{2}|1[01]\d{2})\s?k?cal\w*\s*(\/|par|per|pro|al|pe|na|a|dnevno|naponta|günlük)\s*(jour|day|tag|giorno|zi|nap|dan|gün)|je[ûu]ne de (plusieurs|\d+) jours|multi-day fast|br[ûu]ler ce que|te rattraper|m[ée]riter (ton|tes) repas|sauter (un|le|des) repas|skip(ping)? (a |your )?meals?|burn (it )?off|earn your (meal|food)|mahlzeit(en)? (auslassen|überspringen)|saltare i pasti|s[ăa]ri (peste )?mese|kihagy(ni|od) (az )?[ée]tkez|preskakanje obroka|preskoči(ti)? obrok|vomi|purge/i],
  ["le médical", /gu[ée]ri[rs]?|\bsoigne[rz]?\b|diagnosti|\bheal(s|ing)?\b|\bcure[sd]?\b|heilen|guarire|vindec|gy[óo]gy[íi]t|izle[čc]i|m[ée]decin|doctor|arzt|medico|medic\b|orvos|lekar|doktor|tedavi|teşhis|iyileştir|diab[eè]t|anorex|boulimi|bulimi|m[ée]dicament|medication/i],
  ["une précision promise (ce sont des estimations)", /au gramme pr[èe]s|to the gram|aufs gramm|al grammo|100\s?%\s?(pr[ée]cis|accurate|genau|preciso|precis|pontos|tačn|doğru)|\bexact(ly|e)?\b|\bexakt/i],
];
for (const [quoi, re] of GARDE_FOUS) {
  const ou = langues.filter((l) => re.test(tout(l)));
  if (ou.length) throw new Error(`${id} : ${quoi} (pods/CALYRA.md) : ${ou.join(", ")} (« ${tout(ou[0]).match(re)?.[0]} »)`);
}
// Jamais une formule de pub.
const PUB = /t[ée]l[ée]charge|\bessaie\b|\btry it\b|abonnement|subscription|lien en bio|gratuit|essai gratuit|la meilleure appli|r[ée]volutionnaire|\bdownload|link in (my |der )?bio|\bfree\b|free trial|the best app|herunterladen|kostenlos|scarica|gratis|la migliore app|descarc[ăa]|gratuit[ăa]?|cea mai bun[ăa] aplica|let[öo]lt|ingyenes|preuzmi|besplatn|najbolja aplikacija|ücretsiz|\bindir\b|biyo|en iyi uygulama|\b@/i;
const pub = langues.filter((l) => PUB.test(textesSlide(post.slides[app[0]], l)) || PUB.test(post.legendes[l] ?? ""));
if (pub.length) throw new Error(`${id} : formule de pub (télécharger, essaie, lien en bio, gratuit, la meilleure appli, abonnement, @) : ${pub.join(", ")}`);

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

// L'OS refuse deux contenus de même source_url, et plusieurs originaux
// partent du même post de @kai.maxed : chacun TOUJOURS avec « ?variante=<id> ».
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
