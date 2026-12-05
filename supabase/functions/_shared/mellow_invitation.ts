/**
 * 04/12 (Max) : l'invitation Mellow d'une nouvelle recrue dès la création de sa fiche dans l'OS, au lieu d'attendre le
 * passage quotidien (cron mellow-inviter-nouveaux, gardé en filet de sécurité).
 *
 * hub-posteurs (`creer_posteur`, le seul chemin qui crée une recrue : Join, ancien site, rejeu) appelle, sans attendre,
 * l'action « inviter_recrue » de la fonction mellow pour ce seul posteur, avec le secret des crons. La fonction mellow
 * décide (decisionInvitationRecrue) : rien tant que reglages.mellow.invitations_actives est faux, rien pendant la pause
 * des actions automatiques, et seulement un candidat de mellow_candidats (actif, hors US, avec un email, sans STOP ni
 * « ne plus contacter », pas encore invité). Une erreur est notée dans les journaux, jamais remontée à l'inscription.
 */

export interface CandidatMellow { poster_id: string; email: string; prenom: string | null; nom: string | null; pays: string | null }

export type DecisionInvitationRecrue =
  | { inviter: true; candidat: CandidatMellow }
  | { inviter: false; raison: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Un identifiant de posteur valable (uuid), sinon null. */
export function posterIdValide(x: unknown): string | null {
  const s = typeof x === "string" ? x.trim().toLowerCase() : "";
  return UUID.test(s) ? s : null;
}

/** La recrue se fait-elle inviter maintenant ? `candidats` : la liste de mellow_candidats (éligibles, pas encore invités). */
export function decisionInvitationRecrue(
  posterId: string, o: { invitations_actives: boolean; pause: boolean; candidats: CandidatMellow[] },
): DecisionInvitationRecrue {
  if (!o.invitations_actives) return { inviter: false, raison: "invitations éteintes (reglages.mellow.invitations_actives)" };
  if (o.pause) return { inviter: false, raison: "paused" };
  const c = o.candidats.find((x) => x.poster_id === posterId);
  if (!c) return { inviter: false, raison: "pas candidat (US, inactif, sans email, STOP, ne plus contacter ou déjà invité)" };
  return { inviter: true, candidat: c };
}

/** Le canal de paie d'une recrue fait-il partir l'invitation Mellow ? (Mellow partout sauf aux États-Unis : Ruul.) */
export function inviterSurMellow(canal: string | null | undefined): boolean {
  return canal === "mellow";
}

/**
 * Lance l'invitation Mellow d'une recrue (fonction mellow, action « inviter_recrue »). Ne lève jamais : renvoie le
 * résultat et note un échec dans les journaux. `fetchFn` : pour les tests.
 */
export async function lancerInvitationMellow(
  posterId: string, o: { url: string | undefined; secret: string | null | undefined; fetchFn?: typeof fetch; timeoutMs?: number },
): Promise<{ ok: boolean; erreur?: string; reponse?: unknown }> {
  const id = posterIdValide(posterId);
  if (!id) return noter({ ok: false, erreur: "poster_id invalide" });
  if (!o.url || !o.secret) return noter({ ok: false, erreur: "SUPABASE_URL ou secret des crons manquant" });
  try {
    const r = await (o.fetchFn ?? fetch)(`${o.url}/functions/v1/mellow`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-cron-secret": o.secret },
      body: JSON.stringify({ action: "inviter_recrue", poster_id: id }),
      signal: AbortSignal.timeout(o.timeoutMs ?? 120_000),
    });
    const x = await r.json().catch(() => null) as { ok?: boolean; error?: string } | null;
    if (!r.ok || !x || x.ok === false) return noter({ ok: false, erreur: String(x?.error ?? `HTTP ${r.status}`).slice(0, 300), reponse: x });
    return { ok: true, reponse: x };
  } catch (e) {
    return noter({ ok: false, erreur: e instanceof Error ? e.message : String(e) });
  }

  function noter(r: { ok: false; erreur: string; reponse?: unknown }) {
    console.error(`[mellow inviter_recrue] ${id ?? String(posterId)} : ${r.erreur}`);
    return r;
  }
}
