/**
 * La vue « par langue » de la page Allocation : combien de comptes chaque
 * label a dans chaque langue, et ce qu'il lui reste à y poster.
 *
 * C'est la langue que le moteur équilibre (0877, `scoreEquilibre`) : même
 * label + même langue = les mêmes posts. La carte « Marché par marché » montre
 * langue × pays ; celle-ci replie les pays d'une langue sur une ligne, pour
 * que l'on voie d'un coup d'œil un label qui s'empile.
 *
 * Module pur. Les chiffres sont ceux du moteur (`simulation_repartition`) :
 * `comptes_langue` (liens actifs compte ↔ label, recrues de moins de 14 jours
 * comprises) et `stock_langue` (contenus valides jamais postés dans la langue).
 */
import {
  classerLabels,
  estFerme,
  estPodSeul,
  type ReglagesChoixLabel,
  type StatLabel,
} from "./scoreLabel";

export interface LabelDansLangue {
  label_id: string;
  label_nom: string;
  pod: boolean;
  /** Comptes du label dans la langue. */
  comptes: number;
  /** Part des comptes de la langue (0 à 1). */
  part: number;
  /** Contenus jamais postés dans la langue ; `null` si le moteur n'a pas le chiffre. */
  stock: number | null;
  /** Stock ÷ comptes ; `null` sans stock connu ou pour un label 100 % podz. */
  contenusParCompte: number | null;
  /**
   * Moins de `contenusParCompteLangue` contenus par compte : le label ne
   * reçoit plus de recrue dans cette langue. Jamais pour un label 100 % podz
   * (son stock suit ses comptes).
   */
  sature: boolean;
}

export interface LigneLangue {
  langue: string;
  /** Pays où l'on a des comptes dans cette langue, le plus peuplé d'abord. */
  pays: string[];
  /** Comptes de la langue sur les labels de l'application. */
  comptes: number;
  /** Les labels qui y ont au moins un compte, le plus chargé d'abord. */
  labels: LabelDansLangue[];
  /** Le label que recevrait la prochaine recrue du pays principal ; `null` si aucun n'est ouvert. */
  prochain: { label_id: string; label_nom: string; pays: string | null } | null;
}

interface Marche {
  langue: string;
  pays: string | null;
  stats: StatLabel[];
}

const comptesPays = (m: Marche) => m.stats.reduce((a, s) => a + s.comptes_pays, 0);

/** Une ligne par langue, la plus peuplée d'abord. */
export function repartitionParLangue(
  marches: readonly Marche[],
  reglages: ReglagesChoixLabel,
  applicationId: string,
): LigneLangue[] {
  const parLangue = new Map<string, Marche[]>();
  for (const m of marches) {
    const k = m.langue.toLowerCase();
    parLangue.set(k, [...(parLangue.get(k) ?? []), m]);
  }

  const lignes: LigneLangue[] = [];
  for (const [langue, liste] of parLangue) {
    // Le marché principal : `comptes_langue` est le même dans tous les pays
    // d'une langue, mais le prochain label se décide pour UN pays.
    const tries = [...liste].sort((a, b) => comptesPays(b) - comptesPays(a) || (a.pays ?? "").localeCompare(b.pays ?? ""));
    const principal = tries[0];

    const stats = new Map<string, StatLabel>();
    for (const m of tries) for (const s of m.stats) if (!stats.has(s.label_id)) stats.set(s.label_id, s);
    const total = [...stats.values()].reduce((a, s) => a + s.comptes_langue, 0);

    const labels = [...stats.values()]
      .filter((s) => s.comptes_langue > 0)
      .map((s): LabelDansLangue => {
        const pod = estPodSeul(s);
        const stock = s.stock_langue ?? null;
        const connu = stock !== null && Number.isFinite(stock) && !pod;
        return {
          label_id: s.label_id,
          label_nom: s.label_nom,
          pod,
          comptes: s.comptes_langue,
          part: total > 0 ? s.comptes_langue / total : 0,
          stock,
          contenusParCompte: connu ? (stock as number) / s.comptes_langue : null,
          sature: connu && s.comptes_langue * reglages.contenusParCompteLangue > (stock as number),
        };
      })
      .sort((a, b) => b.comptes - a.comptes || a.label_nom.localeCompare(b.label_nom));

    const ouverts = principal.stats.filter((s) => !estFerme(s.label_id, applicationId, reglages, s));
    const premier = ouverts.length > 0 ? classerLabels(ouverts, reglages, { applicationId })[0] : undefined;

    lignes.push({
      langue,
      pays: tries.filter((m) => m.pays && comptesPays(m) > 0).map((m) => m.pays as string),
      comptes: total,
      labels,
      prochain: premier ? { label_id: premier.label_id, label_nom: premier.label_nom, pays: principal.pays } : null,
    });
  }

  return lignes
    .filter((l) => l.comptes > 0)
    .sort((a, b) => b.comptes - a.comptes || a.langue.localeCompare(b.langue));
}
