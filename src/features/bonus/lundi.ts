import type { LigneBonusLundi } from "./api";

/** 0564 : les frais Upwork ajoutés aux bonus (10 %). */
export const FRAIS_UPWORK = 0.1;
/** Le délai des Comment Masters s'affiche à partir de la période qui suit le 9/11. */
export const DEBUT_DELAIS = "2026-11-09";

const arrondi = (n: number) => Math.round(n * 100) / 100;

/** 03/12 : par où part un bonus : Mellow (posteur hors US), Ruul (posteur US) ou Upwork. */
export function canalBonus(l: Pick<LigneBonusLundi, "canal_paie" | "canal_posteur">): "upwork" | "ruul" | "mellow" {
  if (l.canal_paie === "mellow" || (l.canal_paie === "ruul" && l.canal_posteur === "mellow")) return "mellow";
  return l.canal_paie === "ruul" ? "ruul" : "upwork";
}

/** Les lignes qui partiront au clic, leur total et le total frais compris. */
export function totaux(lignes: LigneBonusLundi[]) {
  // 0585 : les lignes « à payer via Ruul » ne partent pas sur Upwork (Max les ajoute au paiement Ruul).
  // 03/12 : ni les lignes Mellow (hors US) : elles partent dans le lot Mellow du lundi (page Mellow).
  const aEnvoyer = lignes.filter((l) => l.statut === "a_valider" && !l.envoi_at && Number(l.montant) > 0 && canalBonus(l) === "upwork");
  const enCours = (l: LigneBonusLundi) => l.statut === "a_valider" || l.statut === "a_payer";
  const ruul = lignes.filter((l) => canalBonus(l) === "ruul" && enCours(l));
  const mellow = lignes.filter((l) => canalBonus(l) === "mellow" && enCours(l));
  const total = arrondi(aEnvoyer.reduce((s, l) => s + Number(l.montant), 0));
  return {
    n: aEnvoyer.length, total, frais: arrondi(total * FRAIS_UPWORK), totalFrais: arrondi(total * (1 + FRAIS_UPWORK)),
    nRuul: ruul.length, totalRuul: arrondi(ruul.reduce((s, l) => s + Number(l.montant), 0)),
    nMellow: mellow.length, totalMellow: arrondi(mellow.reduce((s, l) => s + Number(l.montant), 0)),
  };
}

/** « 9/11 » */
export function jourMois(iso: string): string {
  const [, m, j] = iso.split("-").map(Number);
  return `${j}/${m}`;
}

/** « médiane 4 h 09 · 36 % en moins de 2 h », seulement après le 9/11. */
export function delaiCm(l: Pick<LigneBonusLundi, "type" | "periode_debut" | "delai_median_min" | "part_moins_2h">): string | null {
  if (l.type !== "comment_master" || l.periode_debut < DEBUT_DELAIS || l.delai_median_min === null) return null;
  const h = Math.floor(l.delai_median_min / 60);
  const min = l.delai_median_min % 60;
  const median = h > 0 ? `${h} h ${String(min).padStart(2, "0")}` : `${min} min`;
  return `médiane ${median} · ${Math.round(Number(l.part_moins_2h ?? 0) * 100)} % en moins de 2 h`;
}

export const LIBELLE_TYPE: Record<LigneBonusLundi["type"], string> = {
  comment_master: "Comment Master",
  parrainage: "Parrainage",
  manuel: "Bonus",
  // 20/11 (Max) : le bonus du questionnaire « top posters » (5 $).
  questionnaire: "Bonus questionnaire",
};
