// BLEO — tenue des labels (0981) : la logique de la carte, sans React.
// Le calcul (R, T, F, état) est fait en base par `bleo_tenue_calculer` après le tirage ; ici, seulement
// ce que la page en dit : le prochain mur, les boutons à proposer, les secours possibles, le résultat d'un plan B.

import type { AutreLabelTenue, EtatTenue, LabelTenue, ResultatPlanB, TenueBleo } from "./api";

export const ORDRE_ETAT: Record<EtatTenue, number> = { rouge: 0, orange: 1, vert: 2 };

/** Les points de la frise : part des créneaux qu'un 10 k neuf peut encore remplir à J+d. */
export const HORIZONS = [3, 7, 14, 21] as const;
export type Horizon = (typeof HORIZONS)[number];

export function partA(l: LabelTenue, d: Horizon): number | null {
  return d === 3 ? l.r3 : d === 7 ? l.r7 : d === 14 ? l.r14 : l.r21;
}

/** « 2026-12-07 » + n jours, sans fuseau (les jours de plan sont des dates). */
export function ajouterJours(jour: string, n: number): string {
  const [y, m, d] = jour.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

/** Jours entre deux dates AAAA-MM-JJ (b − a). */
export function ecartJours(a: string, b: string): number {
  const [ya, ma, da] = a.split("-").map(Number);
  const [yb, mb, db] = b.split("-").map(Number);
  return Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 86_400_000);
}

/** Le label tient sur ses imports : assez par semaine, et au moins un en 7 jours. */
export function vitSurSonFlux(l: LabelTenue, seuilF = 0.5): boolean {
  return (l.f ?? 0) >= seuilF && l.imp7 > 0;
}

export type CleMur = "perdants" | "quePerdants" | "recolte" | "tests";

export interface Mur {
  cle: CleMur;
  /** Jours après le jour du plan (0 : le plan lui-même). */
  d: number;
  jour: string;
  /** Pour la récolte : la part des créneaux encore remplie ce jour-là. */
  part?: number;
}

const ORDRE_MUR: Record<CleMur, number> = { perdants: 0, quePerdants: 1, recolte: 2, tests: 3 };

/**
 * Les murs du label, le plus proche d'abord (rapport 2026-12-06-v2-labels-anciens §8) :
 * - perdants : plus de la moitié du plan va déjà à des perdants ;
 * - que des perdants : le plan n'a plus de gagnant posable, donc quand les tests s'épuisent (jour + T arrondi au-dessus) ;
 * - récolte : le premier horizon où moins de la moitié des créneaux trouve un 10 k neuf (pas pour un label qui vit de ses imports) ;
 * - tests : plus rien à tester (jour + T arrondi au-dessous), quand aucun import n'arrive.
 * Au-delà de 21 jours, rien.
 */
export function murs(l: LabelTenue, jour: string, seuilF = 0.5): Mur[] {
  const out: Mur[] = [];
  const t = l.t_jours;
  const majorite = l.creneaux > 0 && l.perdants * 2 > l.creneaux;
  if (majorite) out.push({ cle: "perdants", d: 0, jour });
  if (l.creneaux > 0 && l.g10k + l.gsans === 0) {
    const d = Math.ceil(t ?? 0);
    if (d <= 21 && !(d === 0 && majorite)) out.push({ cle: "quePerdants", d, jour: ajouterJours(jour, d) });
  }
  if (!vitSurSonFlux(l, seuilF)) {
    for (const h of HORIZONS) {
      const p = partA(l, h);
      if (p != null && p < 0.5) {
        out.push({ cle: "recolte", d: h, jour: ajouterJours(jour, h), part: p });
        break;
      }
    }
  }
  if (l.imp7 === 0 && t != null) {
    const d = Math.floor(t);
    if (d <= 21) out.push({ cle: "tests", d, jour: ajouterJours(jour, d) });
  }
  return out.sort((a, b) => a.d - b.d || ORDRE_MUR[a.cle] - ORDRE_MUR[b.cle]);
}

/** Bouton « ouvrir les vieux imports » : orange ou rouge, R7 sous 50 %, et des imports de 30 à 60 jours qui attendent. */
export function proposerVieuxImports(l: LabelTenue): boolean {
  return !l.vieux_imports_ouverts && l.etat !== "vert" && (l.r7 ?? 0) < 0.5 && l.imports_vieux > 0;
}

export function planBEnCours(l: LabelTenue): boolean {
  return l.plan_b?.statut === "en_cours";
}

/** Jours rouges qu'il manque avant le bouton « plan B » (0 : il est ouvert ; null : le label n'est pas rouge). */
export function joursAvantPlanB(l: LabelTenue, min: number): number | null {
  if (l.etat !== "rouge") return null;
  return Math.max(0, min - l.jours_etat);
}

export interface OptionSecours extends AutreLabelTenue {
  /** Même appli, même genre, R14 ≥ 50 % : ce que la règle demande d'un secours. */
  dansRegle: boolean;
}

/** Les secours possibles : les labels qui servent une appli du label. Ceux de la règle d'abord, puis les autres. */
export function optionsSecours(l: LabelTenue, autres: AutreLabelTenue[], seuilR14 = 0.5): OptionSecours[] {
  return autres
    .filter((a) => a.label_id !== l.label_id && a.applications.some((x) => l.applications.includes(x)))
    .map((a) => ({ ...a, dansRegle: a.genre === l.genre && (a.r14 ?? 0) >= seuilR14 }))
    .sort(
      (a, b) =>
        Number(b.dansRegle) - Number(a.dansRegle) || (b.r14 ?? -1) - (a.r14 ?? -1) || a.label.localeCompare(b.label),
    );
}

/** Le secours présélectionné : la proposition des réglages si elle est possible ; sinon aucun (l'admin choisit). */
export function secoursParDefaut(l: LabelTenue, options: OptionSecours[]): string {
  const id = l.secours_propose?.label_id;
  return id && options.some((o) => o.label_id === id) ? id : "";
}

/** Le premier jour de plan où un plan B lancé maintenant compte : demain avant 14 h (heure de Paris), après-demain ensuite. */
export function debutPlanB(maintenant: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
  }).formatToParts(maintenant);
  const v = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const jour = `${v("year")}-${v("month")}-${v("day")}`;
  return ajouterJours(jour, Number(v("hour")) < 14 ? 1 : 2);
}

export interface LectureResultat {
  partAvec: number | null;
  partTemoins: number | null;
  /** Au moins `minPosts` posts mûrs de chaque côté : on peut lire. */
  lisible: boolean;
  /** Repère du rapport : étendre si les comptes avec le secours font au moins 1,5 fois plus. */
  ratio: number | null;
  repereEtendre: boolean;
}

export function lireResultat(r: ResultatPlanB | null, minPosts = 20, repere = 1.5): LectureResultat {
  if (!r) return { partAvec: null, partTemoins: null, lisible: false, ratio: null, repereEtendre: false };
  const partAvec = r.avec_posts > 0 ? r.avec_10k / r.avec_posts : null;
  const partTemoins = r.temoins_posts > 0 ? r.temoins_10k / r.temoins_posts : null;
  const lisible = r.avec_posts >= minPosts && r.temoins_posts >= minPosts;
  const ratio = partAvec != null && partTemoins ? partAvec / partTemoins : null;
  const repereEtendre = lisible && partAvec != null && partTemoins != null && (partTemoins === 0 ? partAvec > 0 : partAvec >= repere * partTemoins);
  return { partAvec, partTemoins, lisible, ratio, repereEtendre };
}

/** Les labels de la carte : à regarder (rouge, orange) et ceux qui tiennent (vert). */
export function separer(d: TenueBleo): { aRegarder: LabelTenue[]; tiennent: LabelTenue[] } {
  const tri = [...d.labels].sort(
    (a, b) => ORDRE_ETAT[a.etat] - ORDRE_ETAT[b.etat] || (a.r7 ?? 0) - (b.r7 ?? 0) || b.creneaux - a.creneaux,
  );
  return {
    aRegarder: tri.filter((l) => l.etat !== "vert" || planBEnCours(l) || l.vieux_imports_ouverts),
    tiennent: tri.filter((l) => l.etat === "vert" && !planBEnCours(l) && !l.vieux_imports_ouverts),
  };
}
