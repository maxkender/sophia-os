/**
 * 03/12 (Max) : la page admin « Mellow ». Lectures (mellow_taches, mellow_posteurs : RLS admin en lecture),
 * le lot (mellow_lot_preparer), la validation (mellow_tache_valider, 0932) et l'action mellow « payer ».
 * « payer » sans executer = aperçu (rien ne part) ; avec executer:true = paiement réel, seulement après
 * la confirmation de Max dans la page.
 */
import { invoke } from "@/features/moteur/api";
import { supabase } from "@/lib/supabase/client";

import type { LigneMellow, SuiviMellow } from "./logique";

const COLONNES =
  "id, poster_id, cle, montant, devise, statut, erreur, semaine, source, detail, a_verifier, valide_at, payee_at, cree_at, profiles(prenom, nom, email)";

type Brute = Omit<LigneMellow, "nom" | "suivi"> & {
  profiles: { prenom: string | null; nom: string | null; email: string | null } | null;
};

/** Le lot d'une semaine : ses lignes, plus tout ce qui reste à payer (même d'une autre semaine : reste Ruul). */
export async function lireLotMellow(semaine: string): Promise<LigneMellow[]> {
  const { data, error } = await supabase
    .from("mellow_taches")
    .select(COLONNES)
    .or(`semaine.eq.${semaine},statut.in.(a_creer,creee,erreur)`)
    .order("cree_at", { ascending: true })
    .limit(2000);
  if (error) throw new Error(error.message);
  const brutes = (data ?? []) as unknown as Brute[];
  const ids = [...new Set(brutes.map((l) => l.poster_id))];
  const suivis = new Map<string, SuiviMellow>();
  if (ids.length) {
    const { data: s, error: e2 } = await supabase
      .from("mellow_posteurs")
      .select("poster_id, email, freelancer_id, inscrit, profil_complet, verifie, pret, blocages, erreur")
      .in("poster_id", ids);
    if (e2) throw new Error(e2.message);
    for (const x of (s ?? []) as SuiviMellow[]) suivis.set(x.poster_id, x);
  }
  return brutes.map(({ profiles: p, ...l }) => ({
    ...l,
    montant: Number(l.montant),
    nom: [p?.prenom, p?.nom].filter(Boolean).join(" ").trim() || p?.email || l.poster_id.slice(0, 8),
    suivi: suivis.get(l.poster_id) ?? null,
  }));
}

export interface ResultatPreparer {
  ok: boolean;
  semaine: string;
  annulees?: number;
  lignes: number;
  posteurs: number;
  total: number;
  a_verifier: number;
}

export async function preparerLotMellow(semaine: string): Promise<ResultatPreparer> {
  const { data, error } = await supabase.rpc("mellow_lot_preparer", { p_semaine: semaine });
  if (error) throw new Error(error.message);
  return data as ResultatPreparer;
}

export async function validerLigneMellow(id: string): Promise<void> {
  const { data, error } = await supabase.rpc("mellow_tache_valider", { p_id: id });
  if (error) throw new Error(error.message);
  const r = data as { ok?: boolean; error?: string } | null;
  if (r && r.ok === false) throw new Error(r.error ?? "validation refusée");
}

type Lecture<T> = { ok: true; data: T } | { ok: false; error: string };

export interface EtatMellow {
  ok: boolean;
  etape?: string;
  error?: string;
  solde?: Lecture<{ balanceAmount?: number }>;
  /** La devise du solde, lue par l'action « etat » (EUR par défaut). */
  devise?: string;
  freelances?: { ok: boolean; total?: number | null };
}

export const lireEtatMellow = (): Promise<EtatMellow> => invoke<EtatMellow>("mellow", { action: "etat" });

export interface ResultatPayer {
  ok: boolean;
  error?: string;
  executer?: boolean;
  payees: number;
  en_attente: number;
  erreurs: number;
  total: number;
  /** 04/12 : lignes de posteurs pas encore prêts chez Mellow, laissées telles quelles pour un passage suivant. */
  pas_prets?: number;
  montant_pas_prets?: number;
  details: { cle: string; poster_id: string; etat: string; montant?: number; erreur?: string; raison?: string; blocages?: unknown; manque?: string[] }[];
}

/** Aperçu : l'action « payer » SANS executer (rien n'est créé ni payé chez Mellow). */
export const apercuPaiementMellow = (cles: string[]): Promise<ResultatPayer> =>
  invoke<ResultatPayer>("mellow", { action: "payer", cles });

/** Paiement réel : appelé seulement après la confirmation de Max (dialogue « Payer »). */
export const payerMellow = (cles: string[]): Promise<ResultatPayer> =>
  invoke<ResultatPayer>("mellow", { action: "payer", cles, executer: true });
