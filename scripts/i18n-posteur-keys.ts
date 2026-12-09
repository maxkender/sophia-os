/**
 * 08/12 (Max) : les clés i18n que voit un posteur dans ses premières semaines (layout, accueil, page d'un post,
 * paiements Mellow, Help, FAQ, pop-ups du PosterLayout). Elles sont traduites dans la langue des posteurs payés par
 * Mellow (src/locales/posteur/<langue>.ts) ; le reste de l'OS reste en anglais pour eux.
 *
 * Lancer : `node scripts/i18n-posteur-keys.ts` (Node 22, types effacés). Écrit src/locales/posteur/cles.json.
 *   --manquantes        liste, par langue, les clés du périmètre pas encore traduites ;
 *   --en <langue>       écrit les textes anglais des clés manquantes de cette langue (JSON clé → texte), à traduire.
 *
 * Méthode : on part des fichiers d'entrée (ENTREES), on suit leurs imports (@/… et relatifs) sauf les fichiers
 * EXCLUS (outils admin), et dans chaque fichier on prend :
 *   1. les appels statiques t("a.b") / i18n.t("a.b") ;
 *   2. toute chaîne "a.b" qui est une clé de en.ts (clés rangées dans une constante puis passées à t) ;
 *   3. les clés dynamiques (t(`a.${x}`)) : listées à la main dans DYNAMIQUES (préfixe → tout le sous-arbre).
 * Les clés à pluriel (x_one / x_other) suivent leur base. Les préfixes ADMIN sont retirés.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { en } from "../src/locales/en.ts";
import { LANGUES_POSTEUR } from "../src/locales/posteur/langues.ts";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Les écrans d'un posteur dans ses premières semaines. */
export const ENTREES = [
  "src/components/layout/PosterLayout.tsx",
  "src/pages/poster/PosterCalendrierPage.tsx",
  "src/pages/poster/PosterPostPage.tsx",
  // La page Payments d'un posteur Mellow (PosterPaiementsPage ne montre que ces deux-là pour lui).
  "src/features/mellow/PaiementsMellow.tsx",
  "src/features/mellow/MesPaiementsMellow.tsx",
  "src/features/support/PageHelp.tsx",
  "src/features/officielles/PageFaqPosteur.tsx",
];

/**
 * Fichiers qu'on ne suit pas : hors de src/, outils de l'admin montés dans des pages partagées, et les écrans des
 * posteurs payés par Ruul (jamais vus par un posteur Mellow : ils restent en anglais).
 */
const EXCLUS = [
  /^(?!src\/)/,
  /\/admin\//,
  /\/Admin[A-Z][^/]*\.tsx?$/,
  /\.test\.tsx?$/,
  /^src\/locales\//,
  /^src\/components\/moteur\/UpscaleMediaControl\.tsx$/,
  /^src\/components\/moteur\/NettoyageEtapes\.tsx$/,
  /^src\/features\/moteur\/contenusABlanc\.ts$/,
  /^src\/features\/ruul\/(ChecklistRuul|BlocGetPaid|BandeauEmailRuul)\.tsx$/,
  /^src\/features\/ruulRythme\//,
  // Les 5 étapes des posteurs Upwork (debutUpwork : jamais pour un posteur Mellow).
  /^src\/features\/onboarding\/CinqEtapes\.tsx$/,
];

/** Préfixes de clés jamais vus par un posteur (vues admin des composants partagés). */
const ADMIN = ["headOfOps.", "admin.", "adminPost.", "contenusABlanc.", "warmup.skip", "posts.monterSlide", "posts.descendreSlide"];

/** Clés des fichiers suivis qu'un posteur Mellow ne voit jamais (variantes Ruul / Upwork du même écran). */
const PAS_MELLOW = [
  "calendrier.ruul.premierPaiementCase",
  "calendrier.ruul.frise.paiement",
  "support.help.categories.compte_ruul",
  "support.help.categories.compte_upwork",
];

/** Clés construites à l'exécution (t(`prefixe.${x}`)) : préfixe ou clé exacte, listés à la main. */
const DYNAMIQUES = [
  "support.help.", // PageHelp : t(`${H}.…`)
  "mellow.paiements.problemes.", // PaiementsMellow
  "onboarding.ugc.", // OnboardingPopup
  "posts.lienRefus.", // PosterPostPage
  "type.", // PosterCalendrierPage, PosterPostPage : t(`type.${post.type}`)
  "statut.", // PosterPostPage
  "common.loading", // PosterPaiementsPage (pas suivie)
  "mellow.etapes.", // ProchaineEtapeMellow : t(`mellow.etapes.${e}.court`)
  // FormIdentite (dans ChecklistRuul, pas suivi) : montré par ChecklistMellow.
  "ruulOnboarding.prenom",
  "ruulOnboarding.nom",
  "ruulOnboarding.enregistrer",
  "ruulOnboarding.erreur",
];

type Arbre = { [k: string]: string | Arbre };

function aplatir(o: Arbre, prefixe = "", out: Record<string, string> = {}): Record<string, string> {
  for (const [k, v] of Object.entries(o)) {
    const cle = prefixe ? `${prefixe}.${k}` : k;
    if (typeof v === "string") out[cle] = v;
    else aplatir(v, cle, out);
  }
  return out;
}

export const EN_PLAT = aplatir((en as { translation: Arbre }).translation);
const SUFFIXES = ["_zero", "_one", "_two", "_few", "_many", "_other"];

function resoudre(depuis: string, spec: string): string | null {
  let base: string;
  if (spec.startsWith("@/")) base = path.join(RACINE, "src", spec.slice(2));
  else if (spec.startsWith(".")) base = path.resolve(path.dirname(depuis), spec);
  else return null;
  for (const c of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]) {
    if (fs.existsSync(c) && fs.statSync(c).isFile() && /\.tsx?$/.test(c)) return c;
  }
  return null;
}

/** Les fichiers atteints depuis les entrées. */
export function fichiersPosteur(): string[] {
  const vus = new Set<string>();
  const file = ENTREES.map((e) => path.join(RACINE, e));
  while (file.length) {
    const f = file.shift()!;
    const rel = path.relative(RACINE, f);
    if (vus.has(f) || EXCLUS.some((x) => x.test(rel))) continue;
    vus.add(f);
    const src = fs.readFileSync(f, "utf8");
    for (const m of src.matchAll(/(?:import|export)\s+(type\s+)?[^"';]*?from\s+["']([^"']+)["']/g)) {
      if (m[1]) continue;
      const r = resoudre(f, m[2]);
      if (r) file.push(r);
    }
  }
  return [...vus].map((f) => path.relative(RACINE, f)).sort();
}

/** Les clés de en.ts que voit un posteur (triées). */
export function clesPosteur(): string[] {
  const cles = new Set<string>();
  const ajouter = (k: string) => {
    if (EN_PLAT[k] !== undefined) cles.add(k);
    for (const s of SUFFIXES) if (EN_PLAT[k + s] !== undefined) cles.add(k + s);
    // t("a.b", { returnObjects }) ou une clé qui est un sous-arbre : tout le sous-arbre.
    for (const c of Object.keys(EN_PLAT)) if (c.startsWith(`${k}.`)) cles.add(c);
  };
  for (const f of fichiersPosteur()) {
    const src = fs.readFileSync(path.join(RACINE, f), "utf8");
    for (const m of src.matchAll(/["'`]([A-Za-z][\w]*(?:\.[\w]+)+)["'`]/g)) ajouter(m[1]);
  }
  for (const d of DYNAMIQUES) {
    if (d.endsWith(".")) for (const c of Object.keys(EN_PLAT)) { if (c.startsWith(d)) cles.add(c); }
    else ajouter(d);
  }
  return [...cles].filter((k) => !ADMIN.some((a) => k.startsWith(a)) && !PAS_MELLOW.some((a) => k.startsWith(a))).sort();
}

async function principal() {
  const args = process.argv.slice(2);
  const cles = clesPosteur();
  const sortie = path.join(RACINE, "src/locales/posteur/cles.json");
  fs.writeFileSync(sortie, `${JSON.stringify(cles, null, 2)}\n`);
  console.log(`${cles.length} clés (${fichiersPosteur().length} fichiers) → ${path.relative(RACINE, sortie)}`);
  if (args.includes("--manquantes") || args.includes("--en")) {
    const ciblee = args.includes("--en") ? args[args.indexOf("--en") + 1] : null;
    for (const l of LANGUES_POSTEUR) {
      if (ciblee && l !== ciblee) continue;
      const fichier = path.join(RACINE, `src/locales/posteur/${l}.ts`);
      const traduit: Record<string, string> = fs.existsSync(fichier)
        ? ((await import(fichier)) as { default: Record<string, string> }).default
        : {};
      const manquantes = cles.filter((k) => traduit[k] === undefined);
      if (ciblee) {
        console.log(JSON.stringify(Object.fromEntries(manquantes.map((k) => [k, EN_PLAT[k]])), null, 2));
      } else {
        console.log(`${l}: ${cles.length - manquantes.length}/${cles.length} traduites`);
      }
    }
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) void principal();
