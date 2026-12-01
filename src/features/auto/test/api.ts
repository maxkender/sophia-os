import { invoke } from "@/features/moteur/api";

/**
 * Prompt 25 v4 (0440) : les boutons « Run now » du posteur « TEST {prénom} ».
 * Admin seulement. (La carte « Contrats de test » de Vue d'ensemble est retirée
 * depuis le 30/11 ; les contrats de test eux-mêmes restent en base.)
 */

/** Ce que « Run now » envoie au posteur de test (ou « reset »). */
export const LANCEMENTS_TEST = ["accueil", "etape0", "etape1", "etape2", "etape3", "etape4", "lundi_soir", "secours", "reset"] as const;
export type LancementTest = (typeof LANCEMENTS_TEST)[number];

export interface BilanLancement {
  ok: boolean;
  error?: string;
  partis?: string[];
  erreurs?: string[];
  texte?: string;
}

export async function lancerTest(posterId: string, quoi: LancementTest): Promise<BilanLancement> {
  return await invoke<BilanLancement>("recrues-check", { action: "test_lancer", poster_id: posterId, quoi });
}
