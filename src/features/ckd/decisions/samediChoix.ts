import type { ChoixSamedi, RaisonSansPaie } from "./semaineComptes";
import type { EvaluationCompte, Onglet } from "./statutCompte";

export const CHOIX: readonly ChoixSamedi[] = ["kill", "kill_np", "double", "keep", "repondre"];
// Lundi 2/11 : le samedi ne reporte plus personne (les reports se décident le dimanche soir).
export const AUTRES: readonly ChoixSamedi[] = ["recreate", "pause"];
// 1131 : les fantômes (comptes mis de côté le mercredi, 1129) dans leur onglet.
export const ONGLETS: readonly Onglet[] = ["tous", "recrues", "premiere", "anciens", "fantomes"];
/** 0492 : filtrer la liste par décision (celle qui est cochée), ou les décisions préparées. */
export const FILTRES_DECISION: readonly ChoixSamedi[] = ["kill", "kill_np", "double", "keep", "repondre", "recreate", "pause"];
export type FiltreDecision = "" | "preparee" | "jamais" | ChoixSamedi;

export type RaisonSaisie = { code: RaisonSansPaie | ""; detail: string };
/** La raison d'un Kill & don't pay, en clair (Disputes la montre si le freelance conteste). */
export const texteRaison = (r: RaisonSaisie | undefined, libelle: (c: RaisonSansPaie) => string) =>
  r?.code ? [libelle(r.code), r.detail.trim()].filter(Boolean).join(" : ") : "";
export const raisonComplete = (r: RaisonSaisie | undefined) => Boolean(r?.code && (r.code !== "autre" || r.detail.trim()));

/** La proposition de l'OS en choix pré-coché (Je réponds : Keep, la ligne reste à traiter). */
export function choixPropose(e: EvaluationCompte): ChoixSamedi {
  switch (e.proposition) {
    case "kill":
    case "double":
    case "recreate":
      return e.proposition;
    default:
      return "keep";
  }
}
