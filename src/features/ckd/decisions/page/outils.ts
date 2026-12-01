import type { PersonneCkd } from "@/features/ckd/api";

import type { Onglet } from "./constantes";

/**
 * L'onglet ouvert par défaut : Thursday le jeudi et le vendredi (Paris), Sunday le dimanche (0474), sinon Saturday.
 * 5/11 : le jeudi déjà fait → Saturday (le rituel suivant).
 */
export function ongletDuJour(maintenant = new Date(), jeudiFait = false): Onglet {
  const jour = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "Europe/Paris" }).format(maintenant);
  return (jour === "Thu" || jour === "Fri") && !jeudiFait ? "jeudi" : jour === "Sun" ? "dimanche" : "samedi";
}

export function messageErreur(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === "object" && "message" in err) return String((err as { message: unknown }).message);
  return String(err);
}

export function nomPersonne(p: PersonneCkd | undefined): string {
  if (!p) return "";
  return [p.prenom, p.nom].filter(Boolean).join(" ").trim();
}

/** Les comptes d'une cohorte et le jour de son contrôle : la vue cohorte ne montre qu'eux (0356). */
export interface FiltreCohorte {
  jour: string;
  comptes: ReadonlySet<string>;
}
