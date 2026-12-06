/**
 * Prompt de placement « modèle » : le prompt maître porte lui-même ses repères
 * ({deck}, {autorisees}, {angle}, {langue}…) et son format de sortie.
 *
 * Pourquoi : le prompt à exemples humains (vraies slides d'appli de créatrices,
 * testé à l'aveugle en décembre 2026) bat le prompt à règles. Mais collé tel
 * quel dans `placement_sophia`, `integrateSophia` l'entourait de son texte fixe
 * (3 variantes, « une appli de micro-apprentissage comme Sophia », ±20 %…), qui
 * le contredit et n'était pas dans le test. Quand le prompt maître contient
 * `{deck}`, le code n'ajoute plus rien : il remplit les repères et lit
 * `{"position", "slide"}`. Le calcul des positions permises, l'angle du label et
 * les garde-fous restent ceux d'`integrateSophia`.
 *
 * Sans `{deck}` dans le prompt maître : rien ne change (instantanés de
 * gemini_placement_golden_test.ts).
 *
 * Module pur : testé sans réseau ni base.
 */
import { normaliserAngle } from "./angle_placement.ts";

/** Le repère qui fait passer un prompt maître en mode « modèle ». */
export const REPERE_DECK = "{deck}";

/** Texte mis à la place de `{angle}` quand le label n'a pas d'angle actif. */
export const SANS_ANGLE = "Pas de consigne particulière pour ce slideshow.";

/** Le prompt maître est-il un modèle à repères (et non un prompt à règles) ? */
export function estModelePlacement(masterPrompt: string): boolean {
  return masterPrompt.includes(REPERE_DECK);
}

export interface DonneesModelePlacement {
  /** Nom de la langue de sortie, en français (« anglais », « turc »…). */
  langue: string;
  angle?: string | null;
  /** Slides du deck, déjà au format `Slide N : "texte"`, une par ligne. */
  deck: string;
  /** Positions permises, déjà jointes (« 5, 6, 7 »). */
  autorisees: string;
  legende: string;
  /** Corrections passées déjà mises en forme (vide s'il n'y en a pas). */
  corrections: string;
}

/**
 * Remplit les repères du modèle, en un seul passage : un texte de slide qui
 * contiendrait lui-même « {angle} » n'est pas remplacé à son tour.
 *
 * Repères : {langue}, {angle}, {deck}, {autorisees} ; facultatifs : {legende},
 * {corrections}. Tout autre texte entre accolades (le JSON de sortie, par
 * exemple) reste tel quel.
 */
export function construirePromptModelePlacement(modele: string, d: DonneesModelePlacement): string {
  const valeurs: Record<string, string> = {
    langue: d.langue,
    angle: normaliserAngle(d.angle) || SANS_ANGLE,
    deck: d.deck,
    autorisees: d.autorisees,
    legende: d.legende || "(aucune)",
    corrections: d.corrections || "(aucune)",
  };
  return modele.replace(/\{(langue|angle|deck|autorisees|legende|corrections)\}/g, (_, cle: string) => valeurs[cle]);
}

/**
 * Lit la réponse du modèle : `{"position": n, "slide": "..."}`. `null` si elle
 * est illisible ou sans texte (l'appelant retente).
 */
export function lireReponseModelePlacement(raw: string): { position: number; slide: string } | null {
  try {
    const parsed = JSON.parse(raw.replace(/^```(?:json)?|```$/g, "").trim());
    const slide = String(parsed?.slide ?? "").trim();
    if (!slide) return null;
    return { position: Number(parsed.position), slide };
  } catch {
    return null;
  }
}
