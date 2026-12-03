/**
 * mellow — la paie par Mellow (03/12, Max), à la place de Ruul. Étape 1 : lecture seule.
 *
 *   POST { action: "etat" }   admin / cron : se connecte à Mellow et lit, sans rien créer ni payer :
 *       le solde de l'entreprise, les listes de services et d'attributs de tâche (pour choisir ceux de
 *       « TikTok content posting »), les devises permises et le nombre de freelances déjà rattachés.
 *
 *   POST { action: "code", code }   admin : connexion avec le code SMS de la double authentification ; le jeton de
 *       renouvellement (40 jours) est gardé chiffré dans Vault, puis « etat » est lu. Plus de SMS tant qu'il vit.
 *
 * Les identifiants (MELLOW_USERNAME, MELLOW_PASSWORD) et le jeton ne sortent jamais d'ici.
 */
import { ErreurMellow } from "../_shared/mellow_api.ts";
import { appelMellow as appelBrut, type CoffreMellow, connecterMellow } from "../_shared/mellow_api.ts";
import { assertAuthorised, json, messageErreur, serviceClient } from "../_shared/supabase.ts";

const supabase = serviceClient();
const coffre: CoffreMellow = {
  async lire() {
    const { data } = await supabase.rpc("mellow_refresh_lire");
    return typeof data === "string" && data ? data : null;
  },
  async ecrire(token: string) {
    const { error } = await supabase.rpc("mellow_refresh_ecrire", { p_token: token });
    if (error) throw new Error(`coffre : ${error.message}`);
  },
};

async function lire<T>(chemin: string): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    return { ok: true, data: await appelBrut<T>("GET", chemin, undefined, coffre) };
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
      case "docs_fiscaux": {
        // Lecture seule : les numéros fiscaux que Mellow demande, par pays de résidence fiscale.
        const pays = Array.isArray(corps.pays) ? corps.pays.map((x) => String(x).toUpperCase()).filter((x) => /^[A-Z]{2}$/.test(x)) : [];
        const res: Record<string, unknown> = {};
        for (const c of pays) {
          const a = await lire(`/customer/freelancers/tax-document-types?taxResidenceCountry=${c}`);
          res[c] = a.ok ? a.data : (await lire(`/customer/freelancers/get-tax-document-types?taxResidenceCountry=${c}`));
        }
        return json({ ok: true, pays: res });
      }
      case "code": {
        const code = String(corps.code ?? "").trim();
        if (!/^\d{4,8}$/.test(code)) return json({ ok: false, error: "code SMS invalide" }, 400);
        await connecterMellow(coffre, code);
        return json(await etat());
      }
      default:
        return json({ ok: false, error: "action inconnue" }, 400);
    }
  } catch (e) {
    console.error("[mellow]", e instanceof ErreurMellow ? e.message : messageErreur(e));
    return json({ ok: false, error: messageErreur(e) }, 500);
  }
});
