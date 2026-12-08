import { demarrerWarmup } from "@/features/moteur/api";

/** Prompt 25 MAJ, point 7b : Start warmup après lecture du @ sur TikTok. 08/12 : « confirme » (Mellow, @ confirmé). */
export type IssueStart = "trouve" | "illisible" | "confirme" | "introuvable" | "invalide";

export async function demarrerAvecHandle(
  compteId: string,
  handle: string,
  options: { confirmer?: boolean } = {},
): Promise<{ issue: IssueStart; handle: string }> {
  const r = options.confirmer ? await demarrerWarmup(compteId, handle, { confirmer: true }) : await demarrerWarmup(compteId, handle);
  if (!r.ok) {
    if (r.error === "compte_introuvable") return { issue: "introuvable", handle: r.handle ?? handle };
    if (r.error === "handle_invalide") return { issue: "invalide", handle };
    throw new Error(r.error ?? "start_warmup");
  }
  return { issue: r.verification?.statut ?? "trouve", handle: r.verification?.handle ?? handle };
}

/** Le warm-up a démarré (le @ trouvé, illisible, ou confirmé par un posteur Mellow). */
export const estDemarre = (issue: IssueStart | undefined) => issue === "trouve" || issue === "illisible" || issue === "confirme";
