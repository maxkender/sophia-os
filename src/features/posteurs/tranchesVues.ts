/** Les tranches de vues de la page Posteurs (vue tableau et vue Analyse) : les mêmes bornes et couleurs partout. */

/** Les tranches de vues moyennes par post, de la plus faible à la plus forte (un éventail de couleurs). */
export const TRANCHES: readonly { min: number; libelle: string; classe: string }[] = [
  { min: 0, libelle: "< 300", classe: "bg-red-600 text-white" },
  { min: 300, libelle: "300 – 1k", classe: "bg-orange-500 text-white" },
  { min: 1_000, libelle: "1k – 2k", classe: "bg-amber-400 text-black" },
  { min: 2_000, libelle: "2k – 5k", classe: "bg-yellow-300 text-black" },
  { min: 5_000, libelle: "5k – 10k", classe: "bg-lime-400 text-black" },
  { min: 10_000, libelle: "10k – 20k", classe: "bg-emerald-500 text-white" },
  { min: 20_000, libelle: "20k – 50k", classe: "bg-sky-500 text-white" },
  { min: 50_000, libelle: "50k – 100k", classe: "bg-indigo-600 text-white" },
  { min: 100_000, libelle: "100k +", classe: "bg-fuchsia-600 text-white" },
];

export function tranche(vues: number | null | undefined): number {
  if (vues == null) return -1;
  let i = 0;
  for (let k = 0; k < TRANCHES.length; k++) if (vues >= TRANCHES[k]!.min) i = k;
  return i;
}
