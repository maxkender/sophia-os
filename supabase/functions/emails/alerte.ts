/**
 * 09/12 (Max) : l'alerte Brevo. Le 09/12, les crédits sont tombés à 0 vers 10 h : plus de 500 emails sont restés
 * en file pendant 7 h (codes Join expirés, relances Mellow, réponses du support) sans que personne le voie.
 * Désormais, à chaque passage de la fonction `emails`, Max reçoit un message Slack privé quand :
 *   - Brevo est sans crédit, ou il en reste moins de SEUIL_CREDITS (environ une journée d'envois) ;
 *   - la file dépasse SEUIL_FILE emails prêts à partir (bloqués, quelle que soit la cause).
 * Une alerte par motif toutes les 6 h au plus (réglage `emails_alerte`), et une ligne quand tout repart.
 */

export const SEUIL_CREDITS = 1500;
export const SEUIL_FILE = 150;
export const INTERVALLE_ALERTE_MS = 6 * 3600_000;

export type MotifAlerte = "sans_credit" | "credits_bas" | "file";

export interface EtatAlerte {
  /** Dernière alerte envoyée par motif (ISO). */
  envoyees?: Partial<Record<MotifAlerte, string>>;
  /** Un problème était signalé au passage précédent (pour annoncer le retour à la normale une fois). */
  en_cours?: boolean;
}

export interface Mesure {
  credits: number | null;
  sansCredit: boolean;
  /** Emails en file dont l'heure d'envoi est passée. */
  enFileDus: number;
}

/** Les motifs d'alerte du moment. */
export function motifs(m: Mesure): MotifAlerte[] {
  const r: MotifAlerte[] = [];
  if (m.sansCredit) r.push("sans_credit");
  else if (m.credits !== null && m.credits < SEUIL_CREDITS) r.push("credits_bas");
  if (m.enFileDus > SEUIL_FILE) r.push("file");
  return r;
}

/**
 * Ce qu'il faut envoyer à Max (null : rien) et le nouvel état à garder. Un motif déjà signalé il y a moins de 6 h
 * ne repart pas ; le retour à la normale est annoncé une seule fois.
 */
export function decider(m: Mesure, etat: EtatAlerte | null, maintenant = new Date()): { texte: string | null; etat: EtatAlerte } {
  const actuels = motifs(m);
  const envoyees = { ...(etat?.envoyees ?? {}) };
  if (actuels.length === 0) {
    if (etat?.en_cours) {
      return { texte: `✅ Emails : c'est reparti (Brevo ${m.credits ?? "?"} crédits, ${m.enFileDus} en file).`, etat: { envoyees, en_cours: false } };
    }
    return { texte: null, etat: { envoyees, en_cours: false } };
  }
  const dus = actuels.filter((k) => {
    const at = envoyees[k] ? Date.parse(envoyees[k]!) : NaN;
    return !Number.isFinite(at) || maintenant.getTime() - at >= INTERVALLE_ALERTE_MS;
  });
  if (dus.length === 0) return { texte: null, etat: { envoyees, en_cours: true } };
  for (const k of dus) envoyees[k] = maintenant.toISOString();
  const lignes: string[] = [];
  if (actuels.includes("sans_credit")) {
    lignes.push("🚨 Brevo n'a plus de crédit : aucun email ne part (codes Join, relances, réponses du support). Recharger : https://app.brevo.com/billing/addon/customize/emails");
  } else if (actuels.includes("credits_bas")) {
    lignes.push(`⚠️ Brevo : plus que ${m.credits} crédits (moins d'une journée d'envois). Recharger : https://app.brevo.com/billing/addon/customize/emails`);
  }
  if (actuels.includes("file")) lignes.push(`📬 ${m.enFileDus} emails bloqués en file (prêts à partir, pas encore partis).`);
  return { texte: lignes.join("\n"), etat: { envoyees, en_cours: true } };
}
