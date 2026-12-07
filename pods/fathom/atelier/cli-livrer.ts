// Usage : npm run livrer -- <id> [--langues en] [--complement] [--essai <dossier>]
//
// Rend le remake posts/<id>.json dans chaque langue écrite et le DÉPOSE dans
// la file de validation de l'OS (fonction Edge `pods`, action `deposer`).
// Rien n'est diffusé avant validation (à la main, ou toute seule 12 h après).
//
// Le label du pod (Fathomly) sert Sophia : un deck par langue, LA slide Sophia
// marquée `position_sophia` (une seule, jamais la couverture). La carte
// UnSwipe d'une étape est une image du deck comme une autre : l'OS ne la voit
// pas, le champ `notes` du post la dit.
//
// Environnement : POD_JETON. --essai écrit le corps de la requête sur disque
// au lieu de l'envoyer.

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { appelPod, LANGUE_SOURCE, LANGUES, languesDuLabel, POD } from "./api.ts";
import { metadonneesRestantes } from "./metadonnees.ts";
import { type ContenuApp, type ContenuCouverture, type ContenuEtape, contenu, estSlideSophia, languesCompletes, lirePost, RACINE, rendreSlide } from "./slides.ts";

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
const langues = voulues.filter((l) => completes.includes(l));
if (!completes.includes(LANGUE_SOURCE)) throw new Error(`${id} : le deck ${LANGUE_SOURCE} n'est pas complet (titre, légende et chaque slide)`);
if (!complement && !langues.includes(LANGUE_SOURCE)) throw new Error(`${id} : le deck ${LANGUE_SOURCE} part toujours avec un post neuf`);
if (!langues.length) throw new Error(`${id} : aucune langue complète à livrer`);
const sophia = post.slides.flatMap((s, i) => (estSlideSophia(s) ? [i] : []));
if (sophia.length !== 1 || sophia[0] === 0) {
  throw new Error(`${id} : une seule slide Sophia, jamais la couverture (trouvé : ${sophia.map((i) => i + 1).join(", ") || "aucune"})`);
}
const sansVideo = post.slides.flatMap((s, i) => {
  if (s.type !== "etape") return [];
  return langues.filter((l) => {
    const c = contenu<ContenuEtape>(s, l);
    return !c.video && !(c.carte && s.app) && !(c.sansVideo && c.texte?.length && c.sous?.length);
  }).map((l) => `${i + 1} (${l})`);
});
if (sansVideo.length) throw new Error(`${id} : étape sans vraie vidéo, sans carte d'appli et sans texte (étape sans vidéo : \`sansVideo\`, \`texte\` et \`sous\`) : ${sansVideo.join(", ")}`);
// Au plus 2 étapes sans vidéo par post et par langue (02/12, décision d'Adrien).
for (const l of langues) {
  const n = post.slides.filter((s) => s.type === "etape" && contenu<ContenuEtape>(s, l).sansVideo).length;
  if (n > 2) throw new Error(`${id} : ${n} étapes sans vidéo en ${l} (au plus 2 par post)`);
}

const decks: Record<string, { hashtags: string; slides: { position: number; jpeg_base64: string; position_sophia?: true }[] }> = {};
for (const langue of langues) {
  const slides = [];
  for (const [i, s] of post.slides.entries()) {
    const jpeg = await rendreSlide(post, s, langue);
    const restes = metadonneesRestantes(jpeg);
    if (restes.length) throw new Error(`${langue} #${i + 1} : métadonnées ${restes.join(", ")}`);
    slides.push({ position: i + 1, jpeg_base64: jpeg.toString("base64"), ...(estSlideSophia(s) ? { position_sophia: true as const } : {}) });
  }
  decks[langue] = { hashtags: post.legendes[langue], slides };
}

// Les textes lus par la note de pertinence : l'accroche d'abord, puis chaque slide.
const morceaux = (ligne: unknown) => (typeof ligne === "string" ? ligne : (ligne as { t: string }[]).map((m) => (typeof m === "string" ? m : m.t)).join(""));
const textes = post.slides
  .map((s) => {
    if (s.type === "couverture") return contenu<ContenuCouverture>(s, LANGUE_SOURCE).lignes.map(morceaux).join(" ");
    if (s.type === "app") {
      const c = contenu<ContenuApp>(s, LANGUE_SOURCE);
      return [`${c.nom} ${c.sous}`, ...c.texte].join(" ");
    }
    const c = contenu<ContenuEtape>(s, LANGUE_SOURCE);
    const titre = c.titre.map(morceaux).join(" ");
    return c.video ? `${titre} — ${c.video.titre} (${c.video.chaine})` : c.sansVideo ? `${titre} — sans vidéo : ${(c.texte ?? []).join(" ")}` : `${titre} — ${c.carte?.nom ?? ""} : ${c.carte?.texte.join(" ") ?? ""}`;
  })
  .filter(Boolean);

// Une variante refait un post déjà remaké : l'OS refuse deux contenus de même
// source_url, on la distingue par « ?variante=<id> » (comme le podz 10).
const anterieurs = readdirSync(join(RACINE, "posts"))
  // Un post plus ancien, ou le deck qu'un `<id>-v2` remplace (fa-001 pour fa-001-v2).
  .filter((f) => /^fa-\d+(-v\d+)?\.json$/.test(f) && f !== `${id}.json` && (f < `${id}.json` || id.startsWith(`${f.slice(0, -5)}-`)))
  .map((f) => JSON.parse(readFileSync(join(RACINE, "posts", f), "utf8")) as { source?: { url?: string } });
const sourceUrl = anterieurs.some((p) => post.source && p.source?.url === post.source.url) ? `${post.source.url}?variante=${id}` : post.source?.url;

const corps = {
  action: "deposer",
  pod: POD,
  // Un full test (accroche neuve) part sans le post modèle : un original en images finies, rang fixe.
  source_url: post.type_bleo === "full_test" ? null : (sourceUrl ?? null),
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
  // Remake d'un post prouvé du compte modèle (règle du 6/12, pods/ROUTINE.md §4.4).
  ...(post.remake_de ? { remake_de: post.remake_de } : {}),
};

if (essai) {
  mkdirSync(essai, { recursive: true });
  writeFileSync(join(essai, `${id}.depot.json`), JSON.stringify(corps));
  console.log(`${id} : écrit dans ${essai} (${Object.keys(decks).join(", ")}, slide Sophia #${sophia[0] + 1})`);
} else {
  const r = await appelPod<{ id?: string; langues?: string[] }>(corps);
  if (!r.ok) throw new Error(`${id} : dépôt refusé : ${r.error}`);
  console.log(`${id} : déposé (livraison ${r.id}) · langues ${r.langues?.join(", ")}`);
}
