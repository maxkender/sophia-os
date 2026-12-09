/**
 * Start warmup (manage-users, action start_warmup) : la lecture du @ tapé par la recrue, avant le départ du warm-up.
 *
 * Prompt 25 MAJ, point 7b : l'OS lit le @ tout de suite sur TikTok (2 lectures si la page est illisible) et note le
 * relevé dans ckd_warmup_releves. Trouvé : le @ de l'OS est mis à jour s'il diffère, le warm-up démarre. Illisible
 * deux fois : le warm-up démarre, le @ reste à vérifier par les relevés suivants. Introuvable : le warm-up ne démarre
 * pas (« check the spelling »).
 *
 * 08/12 (Max) : un compte TikTok tout neuf met souvent du temps à être visible (10 jours : 642 @ « introuvables »,
 * 72 retrouvés ensuite, 43 h plus tard en moyenne). Pour un posteur payé par MELLOW seulement (profiles.canal_paie =
 * 'mellow'), après « Is this exactly your TikTok name? » → « Yes » (corps `confirmer: true`), un @ introuvable démarre
 * quand même le warm-up, comme le cas illisible : le @ est enregistré, le relevé du jour est noté (existe = false,
 * avec la mention de la confirmation), et les relevés suivants le revérifient. Ils le traitent comme après un départ
 * illisible : handles_introuvables ne lit que les relevés faits 12 h ou plus après le clic, donc ce relevé du clic ne
 * déclenche aucune relance ; un « trouvé » plus tard fait avancer la recrue, deux « introuvables » de suite plus tard
 * envoient le message « we can't find your TikTok account » habituel. Sans `confirmer`, ou pour tout autre canal de
 * paie (Ruul, Upwork, aucun), rien ne change : introuvable = refus.
 */
import { normaliserHandle } from "./handle_tiktok.ts";
import type { ProfilTiktok } from "./profil_tiktok.ts";

export type StatutVerificationStart = "trouve" | "illisible" | "confirme";

/** Ce que le relevé du clic devient : démarrer (et comment), ou refuser. */
export function decisionStart(
  existe: boolean | null,
  confirmer: boolean,
  canalPaie: string | null,
): StatutVerificationStart | "refuse" {
  if (existe === true) return "trouve";
  if (existe === null) return "illisible";
  return confirmer && canalPaie === "mellow" ? "confirme" : "refuse";
}

/** La mention notée dans le relevé (colonne `erreur`, texte libre) quand le posteur a confirmé son @. */
export const MENTION_CONFIRME = "introuvable au Start warmup, @ confirmé par le posteur (Mellow)";

export interface DependancesStart {
  /** La lecture fiable du profil (2 lectures si illisible). */
  lire: (handle: string) => Promise<ProfilTiktok>;
  /** Le canal de paie du posteur du compte (lu seulement si besoin). */
  canalPaie: () => Promise<string | null>;
  /** Insère le relevé dans ckd_warmup_releves. */
  noterReleve: (ligne: Record<string, unknown>) => Promise<void>;
  /** Met à jour comptes.handle_tiktok ; rend le message d'erreur, ou null. */
  majHandle: (handle: string) => Promise<string | null>;
}

export type IssueVerificationStart =
  | { ok: true; verification: { statut: StatutVerificationStart; handle: string } }
  | { ok: false; error: "handle_invalide" | "compte_introuvable"; handle?: string }
  | { ok: false; erreurBase: string };

/** La vérification du @ avant le départ du warm-up (voir l'en-tête). */
export async function verifierHandleStart(
  deps: DependancesStart,
  compte: { id: string; handle_tiktok: string | null },
  corps: { handle?: unknown; confirmer?: unknown },
): Promise<IssueVerificationStart> {
  const handle = normaliserHandle(String(corps.handle ?? ""));
  if (!handle) return { ok: false, error: "handle_invalide" };
  const profil = await deps.lire(handle);
  const confirmer = corps.confirmer === true;
  // Le canal n'est lu que pour un introuvable confirmé : les autres cas restent exactement ceux d'avant.
  const canal = profil.existe === false && confirmer ? await deps.canalPaie() : null;
  const decision = decisionStart(profil.existe, confirmer, canal);
  await deps.noterReleve({
    compte_id: compte.id, handle, existe: profil.existe, cree_tiktok_at: profil.creeLe,
    abonnements: profil.abonnements, likes: profil.likes, abonnes: profil.abonnes, videos: profil.videos,
    erreur: decision === "confirme" ? (profil.erreur ? `${MENTION_CONFIRME} · ${profil.erreur}` : MENTION_CONFIRME) : profil.erreur,
  });
  if (decision === "refuse") return { ok: false, error: "compte_introuvable", handle };
  if (handle !== String(compte.handle_tiktok ?? "").toLowerCase()) {
    const err = await deps.majHandle(handle);
    if (err) return { ok: false, erreurBase: err };
  }
  return { ok: true, verification: { statut: decision, handle } };
}
