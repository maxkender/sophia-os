/**
 * Nettoyage stickers d'un label : quels slideshows déjà importés retirer.
 *
 * Un slideshow est retiré quand une de ses slides porte un sticker PUB (app,
 * marque, site d'un concurrent). Les stickers de contenu (livre, vidéo,
 * article) restent : ils portent la recommandation. Sauf, toujours :
 *   - un contenu de pod (`contenus.pod`, passe-droit) ;
 *   - un contenu au tier A ou mieux, pour Sophia (`contenus.tier`) ou pour une
 *     autre application (`contenu_application_tier_etat`, lignes éligibles) ;
 *   - nos applis (celles du catalogue : Sophia, micabo, UnSwipe, Atala) :
 *     l'OCR ne les compte pas comme sticker du tout (consigne de
 *     `ocrSlideImport`, qui les énumère depuis `catalogue_applications.ts`).
 * Retirer = `statut = rejete` : le slideshow sort de toutes les réserves.
 *
 * Le nettoyage est mené par le serveur (migration 0317, fonction
 * `nettoyer-stickers`) ; ce module en garde les décisions pures.
 */

/** Tiers gardés quoi qu'il arrive : A et au-dessus. */
export const TIERS_PROTEGES: ReadonlySet<string> = new Set(["A", "S", "S+"]);

/** Un des tiers (Sophia ou une autre application) vaut A ou mieux. */
export function tierProtege(tiers: ReadonlyArray<string | null | undefined>): boolean {
  return tiers.some((t) => typeof t === "string" && TIERS_PROTEGES.has(t.trim().toUpperCase()));
}

/** Motif écrit sur le contenu retiré (`import_erreur`). */
export function motifRetrait(libelleLabel: string | null): string {
  return `Sticker pub (nettoyage stickers${libelleLabel ? ` du label ${libelleLabel}` : ""}) — retiré`;
}

interface SlideBrute {
  position: number;
  raw_url?: string | null;
  reference_url?: string | null;
}

/** Slides que lit l'OCR d'import : image brute (ou de référence), dans l'ordre. */
export function slidesAvecImage(structure: unknown): Array<{ position: number; url: string }> {
  const slides = (Array.isArray(structure) ? structure : []) as SlideBrute[];
  return slides
    .map((s) => ({ position: Number(s.position), url: s.raw_url ?? s.reference_url ?? "" }))
    .filter((s) => s.url)
    .sort((a, b) => a.position - b.position);
}

export interface SlideAnalysee {
  position: number;
  url: string;
  /** Famille lue par `ocrSlideImport`. */
  sticker: "pub" | "contenu" | null;
  erreur?: string;
}

/** La forme d'une pub lue à l'import (`FormePub` de gemini.ts). */
export type FormePubImport = "slide" | "sticker" | "ecran";

/**
 * Sticker lu à l'import sur une slide. Du 21/10 au 11/12, un sticker pub rejetait le
 * TikTok, sauf pour 6 sources listées (`reglages.stickers.remplacer_slide_sources`).
 * Depuis le 11/12 (Max : « c'est exactement la règle qu'il faut »), pour TOUTES les
 * sources : la slide promo est gardée avec son texte, et c'est elle que le placement de
 * minuit réécrit pour notre appli (`positionSlidePromo`, position imposée du placement).
 *
 * 11/12 au soir (Max : « quand c'est vraiment juste une slide rajoutée, juste les enlever au
 * lieu de remplacer ; et pas possible de juste enlever le sticker + texte, et si le sticker
 * est trop gros piocher un autre truc ? ») :
 *   - `retirer` : la slide n'est que de la pub (`slide`), ajoutée au post : elle part, même
 *     s'il y en a plusieurs. « Remplacer la slide pub » la garde : la slide de la banque y va ;
 *   - `effacer` : un sticker collé sur une slide du post : il est effacé, la photo reste ;
 *   - `remplacer` : l'écran de l'appli prend presque toute l'image : une autre photo la remplace.
 * Rejet : une pub sur la couverture (elle porte l'accroche), ou une deuxième slide promo
 * gardée (son texte cite l'appli : le placement n'en réécrit qu'une). Sauf, depuis le 17/12, le même
 * petit logo au même endroit que sur une slide d'avant (`estLogoRepete`) : il est effacé partout.
 */
export function decisionStickerImport(args: {
  sticker: "pub" | "contenu" | null;
  /** La forme de la pub (absente : lecture d'avant le 11/12, comptée comme un sticker collé). */
  forme?: FormePubImport;
  /** Slide de couverture (le hook). */
  couverture: boolean;
  /** Le TikTok a déjà une slide promo gardée : une deuxième le rejette. */
  dejaUne: boolean;
  /** « Remplacer la slide pub » : la slide de pub entière est gardée, la slide de la banque prend sa place. */
  slidePubBanque?: boolean;
}): "garder" | "retirer" | "effacer" | "remplacer" | "rejeter" {
  if (args.sticker !== "pub") return "garder";
  if (args.couverture) return "rejeter";
  const forme = args.forme ?? "sticker";
  if (forme === "slide" && !args.slidePubBanque) return "retirer";
  if (args.dejaUne) return "rejeter";
  return forme === "sticker" ? "effacer" : "remplacer";
}

/** Une boîte sur l'image, en fractions 0..1 (origine en haut à gauche). */
export interface BoiteLogo {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/**
 * Le même logo au même endroit (17/12, Max : « change la règle mais spécifiquement quand même logo au même
 * endroit ») : des sources comme @proustapp ou @vocabmistress collent le logo de leur appli sous CHAQUE carte du
 * post. Ce n'est pas une deuxième slide promo dont le texte cite l'appli : c'est une marque répétée, à effacer
 * partout. Seuils :
 *   - `ecartCentreMax` : les centres des deux logos à moins de 6 % de l'image l'un de l'autre, en largeur comme
 *     en hauteur ;
 *   - `rapportTailleMin` : chaque côté d'un logo vaut au moins 60 % du même côté de l'autre ;
 *   - `aireMax` : chaque logo couvre au plus 15 % de l'image (un petit logo, pas un écran d'appli).
 */
export const LOGO_REPETE = { ecartCentreMax: 0.06, rapportTailleMin: 0.6, aireMax: 0.15 } as const;

const aireBoite = (b: BoiteLogo) => Math.max(0, b.x1 - b.x0) * Math.max(0, b.y1 - b.y0);

/** Deux boîtes de même taille, au même endroit (`LOGO_REPETE`). */
export function memeEndroit(a: BoiteLogo, b: BoiteLogo): boolean {
  const la = a.x1 - a.x0, ha = a.y1 - a.y0, lb = b.x1 - b.x0, hb = b.y1 - b.y0;
  if (la <= 0 || ha <= 0 || lb <= 0 || hb <= 0) return false;
  const proches = Math.abs((a.x0 + a.x1) / 2 - (b.x0 + b.x1) / 2) <= LOGO_REPETE.ecartCentreMax &&
    Math.abs((a.y0 + a.y1) / 2 - (b.y0 + b.y1) / 2) <= LOGO_REPETE.ecartCentreMax;
  const memeTaille = Math.min(la, lb) / Math.max(la, lb) >= LOGO_REPETE.rapportTailleMin &&
    Math.min(ha, hb) / Math.max(ha, hb) >= LOGO_REPETE.rapportTailleMin;
  return proches && memeTaille;
}

/**
 * Deux slides portent le même petit logo d'appli au même endroit : la deuxième n'est pas une deuxième slide promo,
 * le logo est effacé sur les deux (`logo_repete` sur la slide).
 */
export function estLogoRepete(c: { memeLogo: boolean; boite1: BoiteLogo; boite2: BoiteLogo }): boolean {
  return c.memeLogo &&
    aireBoite(c.boite1) <= LOGO_REPETE.aireMax &&
    aireBoite(c.boite2) <= LOGO_REPETE.aireMax &&
    memeEndroit(c.boite1, c.boite2);
}

/**
 * Un sticker pub qui ferait une deuxième slide promo (17/12) :
 *   - `logo_repete` : le même petit logo, au même endroit, qu'une slide d'avant : effacé partout ;
 *   - `promo` : les seules pubs d'avant sont des logos répétés (aucune n'est la slide promo) et celle-ci n'en est
 *     pas un : c'est ELLE la slide promo. Son sticker est effacé, son texte reste, le placement y met l'appli
 *     (17/12 au soir, Max : « retire juste les stickers de la page de fin », la carte MyVocab de @vocabmistress) ;
 *   - `rejeter` : la règle d'avant (couverture, vraie deuxième slide promo, ou comparaison sans réponse).
 */
export function issueStickerEnTrop(args: {
  couverture: boolean;
  /** La slide d'avant à laquelle on a comparé le logo : un logo répété, la slide promo, ou aucune. */
  reference: "logo_repete" | "promo" | null;
  /** Verdict de la comparaison (`estLogoRepete`) ; null : pas de comparaison ou pas de réponse lisible. */
  logoRepete: boolean | null;
  /** Une vraie slide promo est déjà prise : une slide `sticker_pub`, ou la dernière retirée au cochage. */
  promoPrise: boolean;
}): "logo_repete" | "promo" | "rejeter" {
  if (args.couverture) return "rejeter";
  if (args.logoRepete === true) return "logo_repete";
  if (args.promoPrise) return "rejeter";
  return args.reference === null || args.logoRepete === false ? "promo" : "rejeter";
}

const normaliserLigne = (l: string) =>
  l.normalize("NFKC").toLowerCase().replace(/[\s\u00a0]+/g, " ").replace(/^[\s"'«»“”]+|[\s"'«»“”:.!…→-]+$/g, "").trim();

/**
 * Le texte d'une slide sans les lignes de la pub (« find more words here: », le nom de l'appli sous son icône) : le
 * logo est effacé, ces lignes ne renverraient plus à rien. Une ligne part si elle est égale à une ligne de la pub,
 * à la casse, aux espaces et à la ponctuation de bout près.
 */
export function sansLignesPub(texte: string, lignesPub: readonly string[]): string {
  const pub = new Set(
    lignesPub.flatMap((l) => l.split("\n")).map(normaliserLigne).filter((l) => l.length > 0),
  );
  if (pub.size === 0) return texte;
  return texte
    .split("\n")
    .filter((l) => !pub.has(normaliserLigne(l)))
    .join("\n")
    .trim();
}

/** Motif écrit sur le TikTok rejeté pour sticker (`import_erreur`). */
export function motifRejetSticker(
  position: number,
  cas: "couverture" | "deux" | "sans_photo" | "image_sujet",
): string {
  if (cas === "couverture") return `Sticker pub (app, marque) sur la couverture (slide ${position}) — TikTok non importé`;
  if (cas === "deux") return `Deuxième slide promo (sticker pub sur la slide ${position}) — TikTok non importé`;
  if (cas === "image_sujet") {
    return `Slide promo ${position} dans un label où l'image est le sujet : rien pour la remplacer — TikTok non importé`;
  }
  return `Slide promo ${position} : aucune photo du label pour remplacer son image — TikTok non importé`;
}

/**
 * Les slides d'un post sans celles qu'on retire, renumérotées de 1 à n dans l'ordre (les
 * slides pub ajoutées au post, 11/12). Les images ne bougent pas : `raw_url` garde son adresse.
 */
export function sansSlidesRetirees<T extends { position: number }>(
  slides: readonly T[],
  retirees: ReadonlySet<number>,
): T[] {
  return [...slides]
    .filter((s) => !retirees.has(s.position))
    .sort((a, b) => a.position - b.position)
    .map((s, i) => ({ ...s, position: i + 1 }));
}

/**
 * Verdict de l'import sur les stickers lus de TOUTES les slides (page Tests, à blanc) : rejeté si une pub est sur
 * la couverture ou s'il reste deux slides promo gardées ; les slides de pub entières sont retirées (`retirees`), la
 * slide promo gardée (`promo`) a son sticker effacé ou son image remplacée.
 */
export function verdictStickersImport(
  slides: ReadonlyArray<{ position: number; sticker: "pub" | "contenu" | null; forme?: FormePubImport }>,
): { rejete: boolean; promo: number | null; retirees: number[] } {
  const pubs = slides.filter((s) => s.sticker === "pub").sort((a, b) => a.position - b.position);
  if (pubs.length === 0) return { rejete: false, promo: null, retirees: [] };
  const premiere = Math.min(...slides.map((s) => s.position));
  if (pubs.some((s) => s.position === premiere)) return { rejete: true, promo: null, retirees: [] };
  const retirees = pubs.filter((s) => s.forme === "slide").map((s) => s.position);
  const gardees = pubs.filter((s) => s.forme !== "slide").map((s) => s.position);
  if (gardees.length > 1) return { rejete: true, promo: null, retirees: [] };
  return { rejete: false, promo: gardees[0] ?? null, retirees };
}

/**
 * La slide promo d'un contenu (`structure_slides[].sticker_pub`, posé à l'import) : la
 * première hors couverture, ou `undefined`. C'est la position imposée du placement quand
 * aucun texte ne cite de concurrent : on garde son texte à l'import, le placement de
 * minuit y met l'appli.
 */
export function positionSlidePromo(structure: unknown): number | undefined {
  const slides = (Array.isArray(structure) ? structure : []) as Array<{ position?: unknown; sticker_pub?: unknown }>;
  const positions = slides.map((s) => Number(s?.position)).filter(Number.isFinite);
  if (positions.length === 0) return undefined;
  const premiere = Math.min(...positions);
  return slides
    .filter((s) => s?.sticker_pub === true)
    .map((s) => Number(s.position))
    .filter((p) => Number.isFinite(p) && p >= 2 && p !== premiere)
    .sort((a, b) => a - b)[0];
}

/** Passages du drain sur un slideshow dont une slide n'a pas pu être lue. */
export const TENTATIVES_SCAN = 3;

/**
 * Statut d'un slideshow après un passage de l'OCR. Une pub suffit, même si une
 * autre slide n'a pas pu être lue. Sinon, une slide illisible (image pas
 * téléchargée, Gemini indisponible) ne vaut PAS « propre » : le slideshow
 * repasse plus tard, puis finit en erreur, compté à part. C'est ce qui manquait
 * au scan piloté par le navigateur : une slide en erreur y passait pour ✓.
 */
export function statutApresAnalyse(
  slides: ReadonlyArray<SlideAnalysee>,
  tentatives: number,
): { statut: "pub" | "propre" | "a_analyser" | "erreur"; erreur: string | null } {
  if (slides.some((s) => s.sticker === "pub")) return { statut: "pub", erreur: null };
  const enErreur = slides.find((s) => s.erreur);
  if (enErreur) {
    const erreur = `slide ${enErreur.position} : ${enErreur.erreur}`;
    return { statut: tentatives < TENTATIVES_SCAN ? "a_analyser" : "erreur", erreur };
  }
  return { statut: "propre", erreur: null };
}

/** Titre court d'un slideshow pour le journal. */
export function titreCourt(titre: string | null, id: string): string {
  const t = (titre ?? "").replace(/\s+/g, " ").trim();
  return t ? (t.length > 60 ? `${t.slice(0, 57)}…` : t) : id.slice(0, 8);
}

/** Ligne du journal pour un slideshow analysé. */
export function ligneScan(
  titre: string,
  statut: "pub" | "propre" | "a_analyser" | "erreur",
  slides: ReadonlyArray<SlideAnalysee>,
  erreur: string | null,
): string {
  if (statut === "pub") {
    const pubs = slides.filter((x) => x.sticker === "pub").map((x) => x.position);
    return `✗ PUB slide${pubs.length > 1 ? "s" : ""} ${pubs.join(", ")} — ${titre}`;
  }
  if (statut === "a_analyser") return `↺ ${titre} — ${erreur}, nouvel essai plus tard`;
  if (statut === "erreur") return `⚠ ${titre} — erreur : ${erreur}`;
  return `✓ ${titre}`;
}

/** « tier A ou mieux ×5, pod ×1 » : raisons des slideshows que le serveur a laissés. */
export function resumeIgnores(ignores: ReadonlyArray<{ raison: string }>): string {
  const compte = new Map<string, number>();
  for (const i of ignores) compte.set(i.raison, (compte.get(i.raison) ?? 0) + 1);
  return [...compte].map(([raison, n]) => `${raison} ×${n}`).join(", ");
}

/** Durée en m:ss (ou h:mm:ss au-delà d'une heure). */
export function formatDuree(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

/**
 * Échec de téléchargement de l'image (et non de Gemini, qui réessaie déjà de
 * lui-même) : le Storage refuse au-delà de quelques dizaines de connexions
 * simultanées (« too_many_connections », 429), le cas du scan d'un label.
 */
export function estErreurTelechargement(message: string): boolean {
  return /Téléchargement média|error sending request|connection|network|timed out/i.test(message);
}

/** Rejoue `fn` quand elle échoue sur un téléchargement, avec une attente croissante. */
export async function avecReprise<T>(
  fn: () => Promise<T>,
  essais = 3,
  attendre: (essai: number) => Promise<void> = (k) =>
    new Promise((r) => setTimeout(r, 1500 * k + Math.floor(Math.random() * 1000))),
): Promise<T> {
  for (let essai = 1; ; essai += 1) {
    try {
      return await fn();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (essai >= essais || !estErreurTelechargement(message)) throw error;
      await attendre(essai);
    }
  }
}

/** Traite `items` avec au plus `concurrence` appels en cours ; résultats dans l'ordre. */
export async function enParallele<T, R>(
  items: readonly T[],
  concurrence: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const resultats = new Array<R>(items.length);
  let suivant = 0;
  const ouvrier = async () => {
    while (suivant < items.length) {
      const i = suivant;
      suivant += 1;
      resultats[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(concurrence, items.length)) }, ouvrier));
  return resultats;
}
