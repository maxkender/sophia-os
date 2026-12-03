/**
 * mellow — la paie par Mellow (03/12, Max), à la place de Ruul. Étape 1 : lecture seule.
 *
 *   POST { action: "etat" }   admin / cron : se connecte à Mellow et lit, sans rien créer ni payer :
 *       le solde de l'entreprise, les listes de services et d'attributs de tâche (pour choisir ceux de
 *       « TikTok content posting »), les devises permises et le nombre de freelances déjà rattachés.
 *
 * Les identifiants (MELLOW_USERNAME, MELLOW_PASSWORD) et le jeton ne sortent jamais d'ici.
 */
import { appelMellow, ErreurMellow } from "../_shared/mellow_api.ts";
import { assertAuthorised, json, messageErreur } from "../_shared/supabase.ts";

async function lire<T>(chemin: string): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    return { ok: true, data: await appelMellow<T>("GET", chemin) };
  } catch (e) {
    return { ok: false, error: messageErreur(e) };
  }
}

async function etat() {
  const solde = await lire("/customer/balance");
  if (!solde.ok && /connexion|secrets|double authentification|réseau/.test(solde.error)) {
    return { ok: false, etape: "connexion", error: solde.error };
  }
  const [services, attributs, devises, freelances] = await Promise.all([
    lire("/v2/customer/lookups/services"),
    lire("/customer/lookups/service-attributes?size=500"),
    lire("/customer/tasks/allowed-currencies"),
    lire<{ total?: number; totalElements?: number; items?: unknown[] }>("/customer/freelancers?size=1"),
  ]);
  return {
    ok: true,
    connexion: "ok",
    solde,
    services,
    attributs,
    devises,
    freelances: freelances.ok
      ? { ok: true, total: freelances.data?.total ?? freelances.data?.totalElements ?? null }
      : freelances,
  };
}

Deno.serve(async (request) => {
  const refus = await assertAuthorised(request);
  if (refus) return refus;
  let corps: Record<string, unknown> = {};
  try {
    corps = request.method === "POST" ? await request.json() : {};
  } catch {
    /* corps vide */
  }
  try {
    switch (corps.action) {
      case "etat":
        return json(await etat());
      default:
        return json({ ok: false, error: "action inconnue" }, 400);
    }
  } catch (e) {
    console.error("[mellow]", e instanceof ErreurMellow ? e.message : messageErreur(e));
    return json({ ok: false, error: messageErreur(e) }, 500);
  }
});
