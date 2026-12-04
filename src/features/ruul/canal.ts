import { useQuery } from "@tanstack/react-query";
import * as React from "react";

import { supabase } from "@/lib/supabase/client";

/**
 * Parcours Ruul, point 8 : Décisions séparées Upwork | Ruul. Les IDs des posteurs
 * payés par Ruul (profiles.canal_paie = 'ruul'), pour séparer les listes.
 *
 * 03/12 (Max) : Mellow remplace Ruul hors des États-Unis (canal_paie = 'mellow'). Un posteur Mellow est, comme un
 * posteur Ruul, un posteur du Hub : pas de contrat Upwork, relance par email + bandeau, jamais la paie Upwork. Ruul ne
 * concerne plus que les posteurs US.
 */
async function lireIds(canal: "ruul" | "mellow"): Promise<Set<string>> {
  const ids = new Set<string>();
  // Par pages : plus de 1 000 posteurs Mellow possibles.
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase.from("profiles").select("id").eq("canal_paie", canal).order("id").range(de, de + 999);
    if (error) throw new Error(error.message);
    for (const p of (data ?? []) as { id: string }[]) ids.add(p.id);
    if ((data ?? []).length < 1000) return ids;
  }
}

export const lireIdsRuul = () => lireIds("ruul");
export const lireIdsMellow = () => lireIds("mellow");

export function useIdsRuul(): Set<string> {
  const q = useQuery({ queryKey: ["ids-ruul"], queryFn: lireIdsRuul, staleTime: 60_000 });
  return q.data ?? VIDE;
}

/** 03/12 : les posteurs payés par Mellow (tous sauf les US). */
export function useIdsMellow(): Set<string> {
  const q = useQuery({ queryKey: ["ids-mellow"], queryFn: lireIdsMellow, staleTime: 60_000 });
  return q.data ?? VIDE;
}
const VIDE = new Set<string>();

export type Plateforme = "upwork" | "ruul" | "mellow";
export const plateformeDe = (ids: Set<string>, posterId: string | null | undefined, idsMellow: Set<string> = VIDE): Plateforme =>
  !posterId ? "upwork" : ids.has(posterId) ? "ruul" : idsMellow.has(posterId) ? "mellow" : "upwork";

/** Un posteur du Hub (Ruul ou Mellow) : pas de contrat Upwork, relance par email + bandeau, jamais de DM Slack. */
export const duHub = (p: Plateforme) => p === "ruul" || p === "mellow";

/** Le canal de paie d'une fiche (profiles.canal_paie), en clair : null / inconnu = Upwork. */
export const plateformeDuCanal = (canal: string | null | undefined): Plateforme =>
  canal === "ruul" ? "ruul" : canal === "mellow" ? "mellow" : "upwork";

export const NOM_PLATEFORME: Record<Plateforme, string> = { upwork: "Upwork", ruul: "Ruul", mellow: "Mellow" };

/** La plateforme choisie en haut de Décisions (null : toutes, hors de la page Décisions). */
export const PlateformeDecisions = React.createContext<Plateforme | null>(null);
export const usePlateformeDecisions = () => React.useContext(PlateformeDecisions);
