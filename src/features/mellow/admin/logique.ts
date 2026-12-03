/**
 * 03/12 (Max) : la page admin « Mellow », la logique d'affichage (testée à part).
 * Les règles « payable » reprennent exactement celles de l'action mellow « payer » (supabase/functions/mellow) :
 * statut a_creer ou creee, et une ligne « à vérifier » seulement une fois validée.
 */

export type StatutTache = "a_creer" | "creee" | "payee" | "erreur" | "annulee";

export interface SuiviMellow {
  poster_id: string;
  email: string | null;
  freelancer_id: number | null;
  inscrit: boolean | null;
  profil_complet: boolean | null;
  verifie: boolean | null;
  pret: boolean | null;
  blocages: unknown;
  erreur: string | null;
}

export interface LigneMellow {
  id: string;
  poster_id: string;
  cle: string;
  montant: number;
  devise: string | null;
  statut: StatutTache;
  erreur: string | null;
  semaine: string | null;
  source: string | null;
  detail: Record<string, unknown> | null;
  a_verifier: string[] | null;
  valide_at: string | null;
  payee_at: string | null;
  cree_at: string | null;
  nom: string;
  suivi: SuiviMellow | null;
}

export const ORDRE_STATUTS: readonly StatutTache[] = ["a_creer", "creee", "erreur", "payee", "annulee"];

export const LIBELLE_STATUT: Record<StatutTache, string> = {
  a_creer: "À payer",
  creee: "Créées chez Mellow (en attente)",
  erreur: "En erreur",
  payee: "Payées",
  annulee: "Annulées",
};

export const LIBELLE_SOURCE: Record<string, string> = {
  semaine: "Semaine",
  reste_ruul: "Reste Ruul",
  bonus: "Bonus",
};

/** Une ligne attend la validation de Max (elle ne part pas avant). */
export const aVerifier = (l: Pick<LigneMellow, "a_verifier" | "valide_at">): boolean =>
  (l.a_verifier?.length ?? 0) > 0 && !l.valide_at;

/** Ce que l'action « payer » prendra : a_creer / creee, et validée si elle était à vérifier. */
export const payable = (l: Pick<LigneMellow, "statut" | "a_verifier" | "valide_at">): boolean =>
  (l.statut === "a_creer" || l.statut === "creee") && !aVerifier(l);

export const somme = (lignes: Pick<LigneMellow, "montant">[]): number =>
  Math.round(lignes.reduce((s, l) => s + Number(l.montant || 0), 0) * 100) / 100;

export function grouperParStatut(lignes: LigneMellow[]): { statut: StatutTache; lignes: LigneMellow[]; total: number }[] {
  return ORDRE_STATUTS.map((statut) => {
    const du = lignes.filter((l) => l.statut === statut);
    return { statut, lignes: du, total: somme(du) };
  }).filter((g) => g.lignes.length > 0);
}

export function resumeLot(lignes: LigneMellow[]) {
  const aPayer = lignes.filter(payable);
  return {
    aPayer,
    nb: aPayer.length,
    total: somme(aPayer),
    posteurs: new Set(aPayer.map((l) => l.poster_id)).size,
    aValider: lignes.filter((l) => (l.statut === "a_creer" || l.statut === "creee") && aVerifier(l)).length,
  };
}

/** Les blocages de Mellow (check-task-requirements) en phrases courtes. */
export function texteBlocages(b: unknown): string[] {
  if (b == null) return [];
  const liste = Array.isArray(b) ? b : [b];
  return liste.map((x) => {
    if (typeof x === "string") return x;
    if (x && typeof x === "object") {
      const o = x as Record<string, unknown>;
      const t = o.message ?? o.title ?? o.name ?? o.type ?? o.code;
      if (typeof t === "string" && t) return t;
    }
    return JSON.stringify(x);
  });
}

/** L'état Mellow d'un posteur : prêt, ou ce qui manque. */
export function preparation(s: SuiviMellow | null): { pret: boolean; texte: string } {
  if (!s || !s.freelancer_id) return { pret: false, texte: "Pas sur Mellow" };
  if (s.pret) return { pret: true, texte: "Prêt chez Mellow" };
  const manque: string[] = [];
  if (!s.inscrit) manque.push("pas inscrit");
  if (s.inscrit && !s.profil_complet) manque.push("profil incomplet");
  if (s.inscrit && !s.verifie) manque.push("pas vérifié");
  manque.push(...texteBlocages(s.blocages));
  return { pret: false, texte: manque.length ? manque.join(" · ") : "Pas encore prêt" };
}

/** Le lundi (AAAA-MM-JJ) de la semaine d'une date, en UTC. */
export function lundiDe(d: Date): string {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x.toISOString().slice(0, 10);
}

export function decalerSemaine(lundi: string, n: number): string {
  const x = new Date(`${lundi}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + 7 * n);
  return x.toISOString().slice(0, 10);
}

/** Par défaut, la semaine qui vient de finir (le lot du lundi la paie). */
export const semaineParDefaut = (maintenant = new Date()): string => decalerSemaine(lundiDe(maintenant), -1);

export const libelleSemaine = (lundi: string): string =>
  `sem. du ${new Date(`${lundi}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "short", timeZone: "UTC" })}`;

const SYMBOLES: Record<string, string> = { USD: "$", EUR: "€" };

/** Un montant : $ par défaut (les lignes sont en USD), € pour le solde Mellow (EUR), sinon le code. */
export const montant = (n: number, devise?: string | null): string => {
  const d = (devise || "USD").toUpperCase();
  return `${Number(n).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} ${SYMBOLES[d] ?? d}`;
};
