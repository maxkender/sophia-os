import type { DecisionVendredi, LigneVendredi } from "./api";

/** Les libellés de la page du vendredi (admin, en français). */
export const LIBELLE_DECISION: Record<DecisionVendredi, string> = {
  kill_pay: "Kill & pay",
  kill_np: "Kill & don't pay",
  recreate: "Recréer",
  keep: "Garder",
};

export const LIBELLE_CATEGORIE: Record<string, string> = {
  shadowban: "Shadowban",
  zero_post: "Zéro post",
  poste_sans_lien: "Posté sans lien",
  pas_sur: "Pas sûr",
  regle_ckd: "Règle du samedi",
  absence: "Absence excusée",
  inactif: "Inactif",
  rentabilite: "Pas rentable",
  ok: "Rien à signaler",
};

export const LIBELLE_CLASSE: Record<string, string> = {
  absent: "Absent",
  erreur: "Erreur / problème",
  poste_sans_lien: "Dit avoir posté sans lien",
  autre: "Autre",
};

export const LIBELLE_DRAPEAU: Record<string, string> = {
  preuve_provisoire: "preuve du vendredi, revérifiée samedi",
  support_ouvert: "demande support ouverte",
  contestation: "contestation ouverte",
  deja_recree: "déjà recréé",
  apify_echec: "profil non vérifié",
  sans_contrat: "contrat non relié",
  ventre_mou: "ventre mou",
  poste_sans_lien: "posté sans lien",
  liens_non_colles: "liens non collés",
  us: "🇺🇸 américain : ta décision",
  rentabilite: "💸 pas rentable : ta décision",
};

/** Le choix de la page samedi qui correspond à la décision du moteur (les deux pages montrent la même chose). */
export function choixSamediDuMoteur(d: DecisionVendredi): "kill" | "kill_np" | "recreate" | "keep" {
  return d === "kill_pay" ? "kill" : d;
}

export type FiltreVendredi = "a_voir" | "kills" | "pas_sur" | "us" | "rentabilite" | "tout";

const estUs = (l: LigneVendredi) => (l.drapeaux ?? []).includes("us");
const estCher = (l: LigneVendredi) => (l.drapeaux ?? []).includes("rentabilite");

/** « À voir » : tout sauf « rien à signaler » (une ligne décidée par Max ou exécutée reste visible). */
export function filtrerVendredi(lignes: readonly LigneVendredi[], f: FiltreVendredi): LigneVendredi[] {
  switch (f) {
    case "kills":
      return lignes.filter((l) => l.decision_finale === "kill_pay" || l.decision_finale === "kill_np");
    case "pas_sur":
      return lignes.filter((l) => l.categorie === "pas_sur");
    case "us":
      return lignes.filter(estUs);
    case "rentabilite":
      return lignes.filter(estCher);
    case "tout":
      return [...lignes];
    default:
      return lignes.filter((l) => l.categorie !== "ok" || estUs(l) || l.decision_max !== null || l.execution_statut !== null);
  }
}

export function compterVendredi(lignes: readonly LigneVendredi[]) {
  const ex = lignes.filter((l) => l.executable);
  const n = (d: DecisionVendredi) => ex.filter((l) => l.decision_finale === d).length;
  return {
    total: lignes.length,
    kill_pay: n("kill_pay"),
    kill_np: n("kill_np"),
    recreate: n("recreate"),
    pas_sur: ex.filter((l) => l.categorie === "pas_sur").length,
    inactifs: lignes.filter((l) => l.categorie === "inactif").length,
    executes: lignes.filter((l) => l.execution_statut === "fait").length,
    us: ex.filter(estUs).length,
    us_sans_decision: ex.filter((l) => estUs(l) && l.decision_max === null).length,
    rentabilite: ex.filter(estCher).length,
    rentabilite_sans_decision: ex.filter((l) => estCher(l) && l.decision_max === null).length,
  };
}

/** L'historique en une ligne : ancienneté, semaines payées, recréations, contestations, support, absences. */
export function resumeHistorique(h: LigneVendredi["historique"]): string {
  const p: string[] = [];
  if (h.j0) p.push(`1er post ${h.j0}`);
  p.push(`${h.semaines_postees ?? 0} sem. postées`, `${h.semaines_payees ?? 0} payées`);
  if (h.recreations) p.push(`${h.recreations} recréation(s)`);
  if (h.contestations) p.push(`${h.contestations} contestation(s)${h.contestations_ouvertes ? ` dont ${h.contestations_ouvertes} ouverte(s)` : ""}`);
  if (h.support_ouvert) p.push("support ouvert");
  if (h.pause_en_cours) p.push("en pause");
  if (h.jours_excuses) p.push(`${h.jours_excuses} j excusé(s)`);
  if (h.jours_credites) p.push(`${h.jours_credites} j crédité(s)`);
  if (h.autres_comptes) p.push(`${h.autres_comptes} autre(s) compte(s)`);
  return p.join(" · ");
}

export function resumePreuve(p: LigneVendredi["preuve"]): string | null {
  if (!p) return null;
  const quand = new Date(p.verifie_at).toLocaleString("fr-FR", { weekday: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });
  if (p.statut === "echec") return `TikTok non vérifié (${p.erreur ?? "échec"}) · ${quand}`;
  const base = p.statut === "poste"
    ? `${p.posts_semaine} post(s) sur TikTok cette semaine`
    : `aucun post sur TikTok cette semaine (dernier : ${p.dernier_post?.slice(0, 10) ?? "?"})`;
  return `${base} · ${p.posts_lus} lus · ${quand}${p.definitive ? "" : " (provisoire)"}`;
}
