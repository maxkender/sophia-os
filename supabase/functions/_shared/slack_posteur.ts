/**
 * Message Slack direct au posteur quand son compte est recréé (0368).
 *
 * Le posteur est retrouvé par son email perso, puis par son email de connexion
 * (`users.lookupByEmail`). Le bot qui écrit est « Sophia OS »
 * (SLACK_HM_BOT_TOKEN, `chat:write`). Si ce bot n'a pas le droit de lire les
 * emails (`missing_scope`), la recherche passe par un second jeton qui l'a
 * (SLACK_BOT_TOKEN2, celui du salon de la cohorte Ruul) : l'ID d'un membre est
 * le même pour tous les bots du workspace.
 */

import { type MalgreStop, NE_PLUS_CONTACTER, nePlusContacter, permisApresArret, RELANCE_BLOQUEE, relancesBloquees, STOP_POSTEUR, stopDemande } from "./stop.ts";
import { bloquer, PAUSE } from "./pause.ts";

type Fetch = typeof fetch;

export type IssueMessagePosteur =
  | { statut: "envoye"; userId: string }
  | { statut: "introuvable" }
  | { statut: "erreur"; erreur: string };

async function appel(
  token: string,
  methode: string,
  corps: Record<string, string>,
  fetchFn: Fetch,
): Promise<{ ok: boolean; error?: string; user?: { id?: string } }> {
  const reponse = await fetchFn(`https://slack.com/api/${methode}`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(corps),
  });
  if (!reponse.ok) return { ok: false, error: `http_${reponse.status}` };
  return await reponse.json();
}

/** L'ID Slack du posteur, `null` s'il n'est dans le workspace sous aucune de ses adresses. */
export async function trouverPosteur(
  jetons: { ecriture: string; lecture?: string | null },
  emails: (string | null | undefined)[],
  fetchFn: Fetch = fetch,
): Promise<{ userId: string } | { userId: null; erreur?: string }> {
  const adresses = [...new Set(emails.map((e) => e?.trim().toLowerCase()).filter((e): e is string => Boolean(e)))];
  for (const email of adresses) {
    let r = await appel(jetons.ecriture, "users.lookupByEmail", { email }, fetchFn);
    if (!r.ok && r.error === "missing_scope" && jetons.lecture) {
      r = await appel(jetons.lecture, "users.lookupByEmail", { email }, fetchFn);
    }
    if (r.ok && r.user?.id) return { userId: r.user.id };
    if (r.error && r.error !== "users_not_found") return { userId: null, erreur: `lookup: ${r.error}` };
  }
  return { userId: null };
}

function corpsMessage(channel: string, text: string, blocs?: unknown[]): Record<string, string> {
  return blocs?.length ? { channel, text, blocks: JSON.stringify(blocs) } : { channel, text };
}

/** Le texte (en anglais) : même information que le bandeau de son espace. */
export function texteRecreation(o: { ancien: string; nouveau: string; le: string; lundi: string }): string {
  return (
    `Your TikTok account @${o.ancien} has been replaced by @${o.nouveau} on ${o.le}. ` +
    `Please create @${o.nouveau} on TikTok and press "Start warmup" in the OS before Sunday midnight. ` +
    `Your posts resume on Monday ${o.lundi}.`
  );
}

/** Retrouve le posteur et lui écrit. Ne lève jamais : l'issue est rendue. */
export async function prevenirPosteur(
  jetons: { ecriture: string; lecture?: string | null },
  emails: (string | null | undefined)[],
  texte: string,
  fetchFn: Fetch = fetch,
  blocs?: unknown[],
): Promise<IssueMessagePosteur> {
  try {
    const trouve = await trouverPosteur(jetons, emails, fetchFn);
    if (!trouve.userId) return "erreur" in trouve && trouve.erreur ? { statut: "erreur", erreur: trouve.erreur } : { statut: "introuvable" };
    const envoi = await appel(jetons.ecriture, "chat.postMessage", corpsMessage(trouve.userId, texte, blocs), fetchFn);
    if (!envoi.ok) return { statut: "erreur", erreur: `postMessage: ${envoi.error}` };
    return { statut: "envoye", userId: trouve.userId };
  } catch (e) {
    return { statut: "erreur", erreur: e instanceof Error ? e.message : String(e) };
  }
}

/** L'erreur rendue quand les DM Slack aux posteurs sont en pause (réglage `slack_dm_posteurs`). */
export const DM_SLACK_PAUSE = "DM Slack en pause (slack_dm_posteurs)";

/**
 * 0692 : interrupteur des DM Slack aux posteurs (`slack_dm_posteurs` = "off" | "on").
 * Lecture impossible : prudence, rien ne part. Sur "off" : rien ne part.
 */
// deno-lint-ignore no-explicit-any
export async function dmSlackEnPause(db: any, destinataire?: string): Promise<boolean> {
  try {
    const { data, error } = await db.from("reglages").select("valeur").eq("cle", "slack_dm_posteurs").maybeSingle();
    if (error) return true;
    if (data?.valeur !== "off") return false;
    // La pause vise les posteurs : l'équipe (Max, les HM…) reçoit toujours ses messages (point du soir…).
    if (destinataire) {
      const { data: roles } = await db.from("user_roles").select("role").eq("user_id", destinataire);
      if (Array.isArray(roles) && roles.some((r: { role?: string }) => r?.role && r.role !== "poster")) return false;
    }
    return true;
  } catch {
    return true;
  }
}

/**
 * Écrire au posteur par son ID Slack connu (`profiles.slack_user_id`, 0381),
 * sinon en le retrouvant par ses emails. Bot « Sophia OS » (SLACK_HM_BOT_TOKEN).
 * Ne lève jamais : l'issue est rendue.
 */
export async function ecrireAuPosteur(
  // deno-lint-ignore no-explicit-any
  supabase: any,
  posterId: string,
  texte: string,
  fetchFn: Fetch = fetch,
  /** Des blocs Slack (boutons « Done »…, partie E) ; le texte reste la notification. */
  blocs?: unknown[],
  /** 0684 : ce message part-il malgré un STOP (confirmation d'arrêt, paie, réponse, message à la main) ? */
  opts: { malgreStop?: MalgreStop } = {},
): Promise<IssueMessagePosteur> {
  // Prompt 22 : le grand interrupteur passe avant tout (aucun message Slack au posteur).
  if (await bloquer(supabase, { fonction: "slack", action: "message_posteur", poster_id: posterId })) {
    return { statut: "erreur", erreur: PAUSE };
  }
  // 0692 : DM Slack aux posteurs en pause (liaisons Slack à vérifier) : rien ne part, aucune exception.
  if (await dmSlackEnPause(supabase, posterId)) return { statut: "erreur", erreur: DM_SLACK_PAUSE };
  // 0684 : un posteur qui a dit STOP ne reçoit plus rien, sauf les exceptions nommées.
  if (!opts.malgreStop && await stopDemande(supabase, posterId)) return { statut: "erreur", erreur: STOP_POSTEUR };
  // 0797 : un posteur arrêté (liste « ne plus contacter ») : plus rien, sauf le message de fin.
  if (!permisApresArret(opts.malgreStop) && await nePlusContacter(supabase, posterId)) return { statut: "erreur", erreur: NE_PLUS_CONTACTER };
  // 0913 (2/12) : un envoi automatique ne part pas à un posteur désactivé, au contrat terminé, avec un STOP ouvert
  // ou sans accès au dashboard (une réponse, la paie, un message à la main passent, comme pour le STOP).
  if (!opts.malgreStop) {
    const bloque = await relancesBloquees(supabase, posterId);
    if (bloque) return { statut: "erreur", erreur: `${RELANCE_BLOQUEE} : ${bloque}` };
  }
  const ecriture = Deno.env.get("SLACK_HM_BOT_TOKEN");
  if (!ecriture) return { statut: "erreur", erreur: "SLACK_HM_BOT_TOKEN manquant" };
  try {
    const { data: profil, error } = await supabase
      .from("profiles")
      .select("slack_user_id, email, email_perso")
      .eq("id", posterId)
      .single();
    if (error) return { statut: "erreur", erreur: error.message };
    if (profil?.slack_user_id) {
      const envoi = await appel(ecriture, "chat.postMessage", corpsMessage(profil.slack_user_id, texte, blocs), fetchFn);
      if (envoi.ok) return { statut: "envoye", userId: profil.slack_user_id };
      return { statut: "erreur", erreur: `postMessage: ${envoi.error}` };
    }
    // 0574 : les posteurs du site (Ruul) ont leur email Slack dans hub_posteurs.
    const hub = await supabase.from("hub_posteurs").select("email_perso").eq("profile_id", posterId).maybeSingle()
      .then((r: { data: { email_perso: string | null } | null }) => r.data, () => null);
    return await prevenirPosteur(
      { ecriture, lecture: Deno.env.get("SLACK_BOT_TOKEN2") },
      [profil?.email_perso, hub?.email_perso, profil?.email],
      texte,
      fetchFn,
      blocs,
    );
  } catch (e) {
    return { statut: "erreur", erreur: e instanceof Error ? e.message : String(e) };
  }
}
