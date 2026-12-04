/**
 * Qualité des posts, v2 (Max, 04/12) : ce que la relecture de la nuit ne voyait pas, et les pop-ups qui vont avec.
 *
 *   1. Texte absent : une photo publiée SANS son texte alors qu'un texte était attendu, vérifié sur TOUTES les slides
 *      qui doivent porter un texte (pas seulement les 3 slides mesurées par `relecture.ts`). Jamais pour un texte
 *      incrusté dans l'image : contenu livré par un podz (`contenus.livre`, slides finies, texte en dur), slide qui
 *      porte sa propre image livrée (`passages.slides[].media_id`) ou slide sans `texte_overlay` (rien à retaper).
 *   2. Post incohérent : le texte publié ne dit pas la même chose que le texte attendu (autre slide, autre post,
 *      texte inventé). Gemini compare le SENS, pas le style.
 *   3. Son : le son utilisé contre le son fourni. Un son qui n'est pas disponible dans le pays du compte ne compte
 *      pas ; une disponibilité inconnue non plus. 3 ratés de suite → un rappel ; 5 → signalé pour la liste du
 *      vendredi (table `qualite_musique_series`).
 *   4. Anti-relance : un pop-up seulement après 2 cas confirmés du même défaut, au plus un par semaine et par type
 *      de défaut, jamais pour un post qui marche (≥ 5000 vues), jamais dans les 48 h d'un autre pop-up de contrôle,
 *      et au plus un pop-up qualité par posteur et par passage.
 *
 * Ce module est PUR (aucun appel réseau) : sélection des slides, prompt et lecture de la réponse de Gemini,
 * jugement d'un post, statut du son, série de ratés, décision des pop-ups. Tout passe par le réglage `qualite_v2`
 * (mode « off » par défaut : rien ne change).
 */

import { postQuiMarche } from "./relecture.ts";

// ---------------------------------------------------------------------------
// Réglage
// ---------------------------------------------------------------------------

/** off : rien. observer : vérifie, compte, journalise ce qui partirait, n'envoie rien. on : envoie les pop-ups. */
export type ModeQualite = "off" | "observer" | "on";
export type TypeDefaut = "texte_absent" | "incoherent" | "musique";
export const TYPES: TypeDefaut[] = ["texte_absent", "incoherent", "musique"];

export interface ReglageQualite {
  mode: ModeQualite;
  /** Chaque type peut être coupé seul (tous ouverts par défaut quand le mode l'est). */
  types: Record<TypeDefaut, boolean>;
}

export function lireReglageQualite(valeur: unknown): ReglageQualite {
  const v = (valeur && typeof valeur === "object" ? valeur : {}) as Record<string, unknown>;
  const mode: ModeQualite = v.mode === "on" || v.mode === "observer" ? v.mode : "off";
  const types = Object.fromEntries(TYPES.map((t) => [t, v[t] !== false])) as Record<TypeDefaut, boolean>;
  return { mode, types };
}

// ---------------------------------------------------------------------------
// 1. Quelles slides doivent porter un texte à retaper
// ---------------------------------------------------------------------------

export interface SlideAttendue {
  position: number;
  texte_overlay?: string | null;
  position_sophia?: boolean | null;
  /** Image livrée finie (texte en dur) : rien à retaper sur cette slide. */
  media_id?: string | null;
}

/** Au plus autant de slides vérifiées par post (un appel Gemini). */
export const MAX_SLIDES_VERIFIEES = 10;

/**
 * Les slides où le posteur doit ajouter un texte. Aucune pour un contenu livré (texte incrusté dans les images
 * finies) ; jamais une slide à image livrée ni une slide sans texte.
 */
export function slidesATexte(slides: SlideAttendue[], contenuLivre: boolean): SlideAttendue[] {
  if (contenuLivre) return [];
  return slides
    .filter((s) => !s.media_id && (s.texte_overlay ?? "").trim().length > 0)
    .sort((p, q) => p.position - q.position)
    .slice(0, MAX_SLIDES_VERIFIEES);
}

// ---------------------------------------------------------------------------
// Vérification par Gemini : présence du texte et sens
// ---------------------------------------------------------------------------

export function promptVerification(slides: SlideAttendue[]): string {
  const attendus = slides
    .map((s) => `- slide ${s.position} : « ${(s.texte_overlay ?? "").trim().replace(/\s+/g, " ").slice(0, 600)} »`)
    .join("\n");
  return `Tu vérifies un diaporama TikTok publié. Chaque image ci-dessus est une slide PUBLIÉE, annoncée par son numéro.
Le créateur devait ajouter sur chaque slide le texte attendu ci-dessous (déjà dans sa langue).

Textes attendus :
${attendus}

Pour CHAQUE slide listée :
- texte_present : true si un texte incrusté lisible (au moins quelques mots) est sur l'image, false s'il n'y a aucun texte. Ignore les watermarks, les @pseudos, les logos et l'interface TikTok.
- sens : compare le SENS du texte visible au texte attendu.
  "ok" : il dit essentiellement la même chose (formulation, coupures de ligne, fautes de frappe, majuscules, texte un peu raccourci : c'est "ok") ;
  "different" : il dit nettement autre chose (texte d'une autre slide, d'un autre post, texte inventé, ou la plus grande partie du texte manque) ;
  "incertain" : illisible, ou tu n'es pas sûr. En cas de doute, réponds "incertain", jamais "different".
  Sans texte visible : "incertain".

Réponds UNIQUEMENT par un objet JSON, sans texte autour :
{"slides":[{"position":1,"texte_present":true,"sens":"ok"}]}`;
}

export type Sens = "ok" | "different" | "incertain";

export interface VerifSlide {
  position: number;
  /** null : le modèle ne s'est pas prononcé. */
  textePresent: boolean | null;
  sens: Sens;
}

/** `{"slides":[…]}` même noyé dans du texte ; seules les positions demandées sont gardées. */
export function parserVerification(reponse: string, positions: number[]): VerifSlide[] | null {
  const debut = reponse.indexOf("{");
  const fin = reponse.lastIndexOf("}");
  if (debut < 0 || fin <= debut) return null;
  let data: unknown;
  try {
    data = JSON.parse(reponse.slice(debut, fin + 1));
  } catch {
    return null;
  }
  const liste = (data as { slides?: unknown })?.slides;
  if (!Array.isArray(liste)) return null;
  const voulues = new Set(positions);
  const out = new Map<number, VerifSlide>();
  for (const item of liste) {
    if (!item || typeof item !== "object") continue;
    const i = item as Record<string, unknown>;
    const position = Number(i.position);
    if (!voulues.has(position) || out.has(position)) continue;
    const tp = i.texte_present;
    const textePresent = tp === true || tp === "true" ? true : tp === false || tp === "false" ? false : null;
    const s = String(i.sens ?? "").toLowerCase();
    const sens: Sens = s === "ok" ? "ok" : s.startsWith("diff") ? "different" : "incertain";
    out.set(position, { position, textePresent, sens });
  }
  return [...out.values()].sort((p, q) => p.position - q.position);
}

// ---------------------------------------------------------------------------
// Jugement d'un post
// ---------------------------------------------------------------------------

export interface JugementQualite {
  /** Types de défaut confirmés sur ce post (un « cas » chacun). */
  cas: Array<"texte_absent" | "incoherent">;
  sans_texte: number[];
  incoherentes: number[];
  verifiees: number[];
  /** Pourquoi rien n'a été jugé (texte incrusté, slides décalées…). */
  saute?: string;
}

export const SAUTE_INCRUSTE = "texte incrusté dans les images (contenu livré) : rien à retaper";
export const SAUTE_NB_SLIDES = "nombre de slides publié différent : les positions ne se correspondent pas";

/**
 * Un cas par type, seulement s'il est net :
 *   - texte absent : au moins une slide à texte publiée sans aucun texte ;
 *   - incohérent : au moins la moitié des slides lues disent autre chose, et 2 slides dès qu'il y en a 2 de lues
 *     (une slide mal lue ne fait pas un cas). Les slides sans texte ne comptent pas ici (déjà « texte absent »).
 * Le nombre de slides doit correspondre, sinon on ne sait pas quelle image porte quel texte.
 */
export function jugerQualite(verifs: VerifSlide[], nbAttendues: number, nbPubliees: number): JugementQualite {
  const verifiees = verifs.map((v) => v.position);
  if (nbPubliees !== nbAttendues) return { cas: [], sans_texte: [], incoherentes: [], verifiees, saute: SAUTE_NB_SLIDES };
  const sansTexte = verifs.filter((v) => v.textePresent === false).map((v) => v.position);
  const lues = verifs.filter((v) => v.textePresent === true && v.sens !== "incertain");
  const incoherentes = lues.filter((v) => v.sens === "different").map((v) => v.position);
  const cas: JugementQualite["cas"] = [];
  if (sansTexte.length > 0) cas.push("texte_absent");
  if (incoherentes.length > 0 && incoherentes.length >= Math.min(2, lues.length) && incoherentes.length / lues.length >= 0.5) {
    cas.push("incoherent");
  }
  return { cas, sans_texte: sansTexte, incoherentes, verifiees };
}

// ---------------------------------------------------------------------------
// 3. Le son
// ---------------------------------------------------------------------------

export type StatutSon = "ok" | "rate" | "inconnu";

/**
 * Son publié contre son fourni. `dispo` : le son fourni est-il disponible dans le pays du compte ?
 * true (vu utilisé par un compte du même pays, ou noté disponible), false (noté indisponible), null (on ne sait pas).
 * Un raté ne compte que si le son est connu disponible ; sinon « inconnu », qui ne compte pas.
 * Un post qui marche ne compte pas non plus : le son choisi n'y a rien coûté.
 */
export function statutMusique(
  attendu: string | null | undefined,
  publie: string | null | undefined,
  dispo: boolean | null | undefined,
  vues?: number | null,
): StatutSon {
  if (!attendu || !publie) return "inconnu";
  if (attendu === publie) return "ok";
  if (dispo !== true) return "inconnu";
  if (postQuiMarche(vues)) return "inconnu";
  return "rate";
}

export const RAPPEL_MUSIQUE_SERIE = 3;
export const VENDREDI_MUSIQUE_SERIE = 5;

/**
 * Ratés de suite, du plus récent au plus ancien : un « ok » arrête la série, un « inconnu » est sauté (il ne
 * compte pas et ne la casse pas). Rend la série et la date de son premier raté (le plus ancien).
 */
export function serieMusique(posts: Array<{ statut: StatutSon; publie_at: string }>): { serie: number; debut: string | null } {
  const tries = [...posts].sort((p, q) => Date.parse(q.publie_at) - Date.parse(p.publie_at));
  let serie = 0;
  let debut: string | null = null;
  for (const p of tries) {
    if (p.statut === "ok") break;
    if (p.statut === "rate") {
      serie += 1;
      debut = p.publie_at;
    }
  }
  return { serie, debut };
}

// ---------------------------------------------------------------------------
// 4. Décision des pop-ups (anti-relance)
// ---------------------------------------------------------------------------

/** 2 cas confirmés du même défaut avant tout pop-up. */
export const CAS_MIN = 2;
/** Au plus un pop-up par type de défaut et par posteur sur 7 jours. */
export const DELAI_MEME_TYPE_JOURS = 7;
/** Les cas plus vieux ne comptent plus. */
export const FENETRE_CAS_JOURS = 14;
/** Le dernier cas doit être frais : on ne relance pas pour une faute déjà ancienne. */
export const FRAICHEUR_JOURS = 3;
/** Pas de pop-up qualité dans les 48 h d'un autre pop-up de contrôle (vidéo, images une par une…). */
export const PAUSE_AUTRE_POPUP_H = 48;

export interface CasPost {
  type: "texte_absent" | "incoherent";
  passage_id: string;
  publie_at: string;
  vues: number | null;
}

export interface AnnonceRecente {
  cle: string;
  cree_at: string;
}

export interface EtatPosteur {
  poster_id: string;
  cas: CasPost[];
  musique: { serie: number; debut: string | null; dernier_passage: string | null };
  annonces: AnnonceRecente[];
}

export interface DecisionPopup {
  poster_id: string;
  type: TypeDefaut;
  /** Clé de l'annonce : `qualite_<type>:<passage du dernier cas>`. */
  cle: string;
  passages: string[];
}

export interface Saut {
  poster_id: string;
  type: TypeDefaut;
  raison: string;
}

export const RAISON_UN_SEUL_CAS = "un seul cas confirmé (il en faut 2)";
export const RAISON_SEMAINE = "pop-up du même type il y a moins de 7 jours";
export const RAISON_AUTRE_POPUP = "autre pop-up de contrôle il y a moins de 48 h";
export const RAISON_PAS_FRAIS = "dernier cas trop ancien";
export const RAISON_DEJA_SERIE = "rappel du son déjà envoyé pour cette série";
export const RAISON_UN_PAR_PASSAGE = "un pop-up qualité par posteur et par passage";

const ORDRE: TypeDefaut[] = ["texte_absent", "incoherent", "musique"];
const JOUR_MS = 86_400_000;

/** Préfixes des autres pop-ups de contrôle (0902) et de la consigne photos (30/11). */
function estAutrePopupControle(cle: string): boolean {
  return cle.startsWith("alerte_") || cle.startsWith("consigne_photos:");
}

export function decider(
  etats: EtatPosteur[],
  maintenant: Date,
  types: Record<TypeDefaut, boolean> = { texte_absent: true, incoherent: true, musique: true },
): { envoyer: DecisionPopup[]; sauter: Saut[] } {
  const t = maintenant.getTime();
  const envoyer: DecisionPopup[] = [];
  const sauter: Saut[] = [];
  for (const e of etats) {
    const annonces = e.annonces.map((a) => ({ cle: a.cle, at: Date.parse(a.cree_at) })).filter((a) => Number.isFinite(a.at));
    const dernierPopup = (type: TypeDefaut) =>
      Math.max(-Infinity, ...annonces.filter((a) => a.cle.startsWith(`qualite_${type}:`)).map((a) => a.at));
    const autrePopupRecent = annonces.some((a) => estAutrePopupControle(a.cle) && t - a.at < PAUSE_AUTRE_POPUP_H * 3_600_000);

    const candidats: DecisionPopup[] = [];
    for (const type of ORDRE) {
      if (!types[type]) continue;
      if (type === "musique") {
        const m = e.musique;
        if (m.serie < RAPPEL_MUSIQUE_SERIE || !m.dernier_passage) continue;
        if (m.debut && dernierPopup(type) >= Date.parse(m.debut)) {
          sauter.push({ poster_id: e.poster_id, type, raison: RAISON_DEJA_SERIE });
          continue;
        }
        if (t - dernierPopup(type) < DELAI_MEME_TYPE_JOURS * JOUR_MS) {
          sauter.push({ poster_id: e.poster_id, type, raison: RAISON_SEMAINE });
          continue;
        }
        candidats.push({ poster_id: e.poster_id, type, cle: `qualite_musique:${m.dernier_passage}`, passages: [m.dernier_passage] });
        continue;
      }
      // Cas valables : de ce type, récents, sur un post qui ne marche pas, postérieurs au dernier pop-up du type.
      const depuis = Math.max(t - FENETRE_CAS_JOURS * JOUR_MS, dernierPopup(type));
      const parPassage = new Map<string, CasPost>();
      for (const c of e.cas) {
        if (c.type !== type || postQuiMarche(c.vues)) continue;
        const at = Date.parse(c.publie_at);
        if (!Number.isFinite(at) || at <= depuis) continue;
        parPassage.set(c.passage_id, c);
      }
      const cas = [...parPassage.values()].sort((p, q) => Date.parse(q.publie_at) - Date.parse(p.publie_at));
      if (cas.length === 0) continue;
      if (cas.length < CAS_MIN) {
        sauter.push({ poster_id: e.poster_id, type, raison: RAISON_UN_SEUL_CAS });
        continue;
      }
      if (t - Date.parse(cas[0].publie_at) > FRAICHEUR_JOURS * JOUR_MS) {
        sauter.push({ poster_id: e.poster_id, type, raison: RAISON_PAS_FRAIS });
        continue;
      }
      if (t - dernierPopup(type) < DELAI_MEME_TYPE_JOURS * JOUR_MS) {
        sauter.push({ poster_id: e.poster_id, type, raison: RAISON_SEMAINE });
        continue;
      }
      candidats.push({ poster_id: e.poster_id, type, cle: `qualite_${type}:${cas[0].passage_id}`, passages: cas.map((c) => c.passage_id) });
    }
    if (candidats.length === 0) continue;
    if (autrePopupRecent) {
      for (const c of candidats) sauter.push({ poster_id: c.poster_id, type: c.type, raison: RAISON_AUTRE_POPUP });
      continue;
    }
    const [retenu, ...autres] = candidats;
    envoyer.push(retenu);
    for (const c of autres) sauter.push({ poster_id: c.poster_id, type: c.type, raison: RAISON_UN_PAR_PASSAGE });
  }
  return { envoyer, sauter };
}

// ---------------------------------------------------------------------------
// Textes des pop-ups (anglais ; traduits dans la langue du posteur à l'envoi)
// ---------------------------------------------------------------------------

export const TEXTES_POPUP: Record<TypeDefaut, string> = {
  texte_absent: [
    "**Some of your slides were published without their text.**",
    "Every slide that has a text in your dashboard must show this text on the picture. Before you publish, check each slide: copy the text given for it and add it with the text tool in TikTok.",
    "Thank you!",
  ].join("\n\n"),
  incoherent: [
    "**The text on some of your slides doesn't match the text given for this post.**",
    "Please copy the exact text provided for each slide, on the right slide and in the same order. It is already in your language: don't rewrite it and don't use the text of another post.",
    "Thank you!",
  ].join("\n\n"),
  musique: [
    "**Your last posts didn't use the sound provided.**",
    "Each slideshow comes with its own sound. Open the sound link in your dashboard, tap \"Use this sound\", then add your photos. If the sound isn't available in your country, just tell us in the support chat.",
    "Thank you!",
  ].join("\n\n"),
};

export function textePopup(type: TypeDefaut, prenom: string | null | undefined): string {
  const nom = String(prenom ?? "").trim().split(/\s+/)[0] || "there";
  return `Hi ${nom},\n\n${TEXTES_POPUP[type]}`;
}

// ---------------------------------------------------------------------------
// Assemblage des données du passage (RPC qualite_v2_donnees, 0957)
// ---------------------------------------------------------------------------

export interface DonneesQualite {
  cas?: Array<{ poster_id: string; passage_id: string; publie_at: string; vues: number | null; type: string }>;
  musique?: Array<{
    poster_id: string;
    passage_id: string;
    publie_at: string;
    attendu: string | null;
    publie: string | null;
    vues: number | null;
    dispo: boolean | null;
  }>;
  annonces?: Array<{ poster_id: string; cle: string; cree_at: string }>;
}

export interface SerieMusique {
  poster_id: string;
  serie: number;
  a_signaler: boolean;
  debut: string | null;
  dernier_passage: string | null;
  passages: string[];
}

/** Un état par posteur (cas, série du son, annonces récentes) et la série du son de chaque posteur relu. */
export function construireEtats(d: DonneesQualite): { etats: EtatPosteur[]; series: SerieMusique[] } {
  const etats = new Map<string, EtatPosteur>();
  const etat = (id: string) => {
    let e = etats.get(id);
    if (!e) {
      e = { poster_id: id, cas: [], musique: { serie: 0, debut: null, dernier_passage: null }, annonces: [] };
      etats.set(id, e);
    }
    return e;
  };
  for (const c of d.cas ?? []) {
    if (c.type !== "texte_absent" && c.type !== "incoherent") continue;
    etat(c.poster_id).cas.push({ type: c.type, passage_id: c.passage_id, publie_at: c.publie_at, vues: c.vues });
  }
  const parPosteur = new Map<string, NonNullable<DonneesQualite["musique"]>>();
  for (const m of d.musique ?? []) parPosteur.set(m.poster_id, [...(parPosteur.get(m.poster_id) ?? []), m]);
  const series: SerieMusique[] = [];
  for (const [posterId, posts] of parPosteur) {
    const statuts = posts.map((p) => ({
      passage_id: p.passage_id,
      publie_at: p.publie_at,
      statut: statutMusique(p.attendu, p.publie, p.dispo, p.vues),
    }));
    const { serie, debut } = serieMusique(statuts);
    const rates = statuts
      .filter((s) => s.statut === "rate" && debut !== null && Date.parse(s.publie_at) >= Date.parse(debut))
      .sort((p, q) => Date.parse(q.publie_at) - Date.parse(p.publie_at));
    const s: SerieMusique = {
      poster_id: posterId,
      serie,
      a_signaler: serie >= VENDREDI_MUSIQUE_SERIE,
      debut,
      dernier_passage: rates[0]?.passage_id ?? null,
      passages: rates.map((r) => r.passage_id),
    };
    series.push(s);
    if (serie > 0) etat(posterId).musique = { serie, debut, dernier_passage: s.dernier_passage };
  }
  for (const a of d.annonces ?? []) etats.get(a.poster_id)?.annonces.push({ cle: a.cle, cree_at: a.cree_at });
  return { etats: [...etats.values()], series };
}
