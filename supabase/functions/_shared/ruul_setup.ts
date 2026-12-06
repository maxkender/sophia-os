/**
 * 21/11 (Max) : le bloc « Get paid » en haut du dashboard d'un posteur RUUL, tant qu'il n'est pas prêt, dans sa langue.
 * Les textes anglais (la source), traduits pour le posteur (traduction_email.ts, gardée en cache).
 */
export const TEXTES_SETUP_EN = {
  titre: "To get paid, finish your Ruul setup:",
  /** 26/11 (Max) : tant que la première semaine n'est pas payable (lundi de départ + 7 jours pas encore passé). */
  titre_plus_tard: "Ruul is how you get paid. You can set it up later: it's not required to start, just before your first pay.",
  inscrit: "Sign up on app.ruul.io with {email}",
  identite: "Verify your identity",
  banque: "Add your bank account",
  limite: "Until your Ruul account is ready, your payments wait: nothing is lost.",
  probleme: "I have a problem with Ruul",
  pret: "✅ You're all set. You're paid via Ruul as soon as your validated weeks add up to the 50 € minimum per payment: your dashboard shows the date.",
  ouvrir: "Open Ruul",
  fait: "Done",
} as const;

export type CleSetup = keyof typeof TEXTES_SETUP_EN;
export type EtapeSetup = "inscrit" | "identite" | "banque";
export const ETAPES_SETUP: EtapeSetup[] = ["inscrit", "identite", "banque"];

export interface EtatSetup {
  inscrit: boolean;
  identite: boolean;
  banque: boolean;
  pret: boolean;
}

/** La première étape qui manque (null : prêt). */
export function etapeManquante(e: EtatSetup): EtapeSetup | null {
  if (e.pret) return null;
  return ETAPES_SETUP.find((s) => !e[s]) ?? "banque";
}
