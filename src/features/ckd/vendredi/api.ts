import { supabase } from "@/lib/supabase/client";
import { invoke } from "@/features/moteur/api";

/**
 * 04/12 (Max, 0947) : la liste du vendredi, ce qui part samedi. Les lignes viennent du moteur unique
 * (fonction `vendredi`, classement dans _shared/vendredi.ts) ; Max change une décision ici (vendredi_decider).
 */
export type DecisionVendredi = "kill_pay" | "kill_np" | "recreate" | "keep";

export interface PreuveApify {
  statut: "poste" | "rien" | "echec";
  verifie_at: string;
  definitive: boolean;
  posts_semaine: number;
  posts_lus: number;
  dernier_post: string | null;
  erreur?: string | null;
}

export interface OrigineVendredi {
  poster_id: string;
  type: "stop" | "fiche" | "kill_sans_paie";
  motif: string | null;
  quand: string | null;
  par: string | null;
}

/** 11/12 (1089) : ce que le posteur a dit ou demandé et qui attend (ticket, absence, pause, WhatsApp, contestation). */
export interface SignalVendredi {
  poster_id: string;
  type: "ticket" | "absence" | "pause" | "whatsapp" | "contestation";
  source: string | null;
  quand: string | null;
  texte: string | null;
}

export interface LigneVendredi {
  id: string;
  lundi: string;
  compte_id: string | null;
  poster_id: string;
  handle: string | null;
  posteur_nom: string | null;
  pays: string | null;
  canal_paie: string | null;
  hm_nom: string | null;
  categorie: string;
  decision_proposee: DecisionVendredi;
  decision_max: DecisionVendredi | null;
  decision_finale: DecisionVendredi;
  raison: string | null;
  drapeaux: string[] | null;
  executable: boolean;
  note: string | null;
  preuve: PreuveApify | null;
  historique: {
    j0?: string | null;
    semaines_postees?: number;
    semaines_payees?: number;
    recreations?: number;
    contestations?: number;
    contestations_ouvertes?: number;
    support_ouvert?: boolean;
    jours_excuses?: number;
    pause_en_cours?: boolean;
    jours_credites?: number;
    autres_comptes?: number;
  };
  donnees: {
    prevus?: number;
    echus?: number;
    faits?: number;
    derniers?: { jour: string; vues: number }[];
    med28?: number | null;
    med_ref?: number | null;
    max28?: number | null;
  };
  reponse: { texte: string; classe: string | null; cree_at: string } | null;
  /** 11/12 (1088) : d'où vient l'arrêt, s'il ne vient pas du moteur : STOP du posteur, fiche, kill sans paie. */
  origines?: OrigineVendredi[];
  signaux?: SignalVendredi[];
  calcule_at: string;
  execution_statut: string | null;
  execution_detail: string | null;
  execute_at: string | null;
}

export async function lireVendredi(lundi: string): Promise<LigneVendredi[]> {
  // 04/12 : l'API rend au plus 1000 lignes par appel : on lit par pages (l'ordre de vendredi_liste est fixe).
  const lignes: LigneVendredi[] = [];
  for (let de = 0; ; de += 500) {
    const { data, error } = await supabase.rpc("vendredi_liste", { p_lundi: lundi }).range(de, de + 499);
    if (error) throw error;
    lignes.push(...((data ?? []) as LigneVendredi[]));
    if ((data ?? []).length < 500) break;
  }
  // 11/12 (Max) : les inactifs (arrêtés à part par les inactifs automatiques) ne sont pas montrés ici.
  // 12/12 (Max) : « ne me montre pas les gens qui ont 0 posts » : 0 post fait et proposés « Garder » (ils restent
  // gardés). Un Kill proposé ou une décision déjà prise reste montré.
  const montrees = lignes.filter((l) => l.categorie !== "inactif"
    && !((l.donnees?.faits ?? 0) === 0 && l.decision_proposee === "keep" && !l.decision_max));
  const { data: orig, error: eOrig } = await supabase.rpc("vendredi_origines", { p_lundi: lundi });
  if (eOrig) throw eOrig;
  const parPosteur = new Map<string, OrigineVendredi[]>();
  for (const o of (orig ?? []) as OrigineVendredi[]) parPosteur.set(o.poster_id, [...(parPosteur.get(o.poster_id) ?? []), o]);
  const { data: sig, error: eSig } = await supabase.rpc("vendredi_signaux", { p_lundi: lundi });
  if (eSig) throw eSig;
  const signaux = new Map<string, SignalVendredi[]>();
  for (const x of (sig ?? []) as SignalVendredi[]) signaux.set(x.poster_id, [...(signaux.get(x.poster_id) ?? []), x]);
  // 11/12 (Max) : « quand je change le bouton, ça ne doit pas bouger mon écran » : l'ordre suit la proposition du moteur,
  // jamais le choix de Max, pour qu'une carte reste à sa place quand il décide.
  const rang: Record<DecisionVendredi, number> = { kill_np: 1, kill_pay: 2, recreate: 3, keep: 4 };
  return montrees
    .map((l) => ({ ...l, origines: parPosteur.get(l.poster_id) ?? [], signaux: signaux.get(l.poster_id) ?? [] }))
    .sort((a, b) => (rang[a.decision_proposee] ?? 9) - (rang[b.decision_proposee] ?? 9)
      || (a.handle ?? "").localeCompare(b.handle ?? "") || a.id.localeCompare(b.id));
}

/** null : revenir à la proposition du moteur. */
export async function deciderVendredi(id: string, decision: DecisionVendredi | null, note: string | null = null): Promise<void> {
  const { error } = await supabase.rpc("vendredi_decider", { p_id: id, p_decision: decision, p_note: note });
  if (error) throw error;
}

export interface LabelSimple { id: string; nom: string }

/** 11/12 (Max) : « garder mais changer le label » : les labels actuels du compte et ceux qui servent son application. */
export async function labelsPossibles(compteId: string): Promise<{ actuels: LabelSimple[]; possibles: LabelSimple[] }> {
  const { data, error } = await supabase.rpc("vendredi_labels_possibles", { p_compte: compteId });
  if (error) throw error;
  return data as { actuels: LabelSimple[]; possibles: LabelSimple[] };
}

/** Change le label du compte tout de suite (compte_deplacer : tracé, annulable) et note « Garder » sur la ligne. */
export async function garderEtChangerLabel(l: LigneVendredi, de: LabelSimple | null, vers: LabelSimple): Promise<void> {
  if (!l.compte_id) throw new Error("pas de compte");
  const { error } = await supabase.rpc("compte_deplacer", {
    p_compte: l.compte_id, p_de: de?.id ?? null, p_vers: vers.id, p_raison: "Décisions du vendredi : garder et changer le label",
  });
  if (error) throw error;
  const note = `Label changé : ${de?.nom ?? "aucun"} → ${vers.nom}`;
  await deciderVendredi(l.id, l.decision_proposee === "keep" ? null : "keep", note);
}

export function calculerVendredi(lundi: string) {
  return invoke<{ ok: boolean; comptes: number; apify: number; apify_restants: number; erreurs: string[]; error?: string }>(
    "vendredi", { action: "calculer", lundi, popups: false },
  );
}

export function simulerSamedi(lundi: string) {
  return invoke<{ ok: boolean; a_faire: { id: string; handle: string | null; categorie: string; decision: DecisionVendredi }[] }>(
    "vendredi", { action: "executer", lundi, simuler: true },
  );
}

export function resumeVendredi(lundi: string) {
  return invoke<{ ok: boolean; texte: string; lien: string }>("vendredi", { action: "resume", lundi });
}
