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
 *   POST { action: "inviter", poster_ids?, executer? }   admin : invite sur Mellow les posteurs Ruul actifs hors US
 *       (mellow_candidats). Sans executer : aperçu seulement (personne n'est invité). executer ET poster_ids : ces
 *       posteurs-là. executer sans poster_ids : tout le monde, seulement si reglages.mellow.invitations_actives (Max).
 *       Mellow envoie lui-même l'email d'invitation (en anglais) ; un email déjà connu chez Mellow est rattaché.
 *   POST { action: "sync" }   cron : relit la liste des freelances Mellow (500 par page) → mellow_posteurs
 *       (inscrit, vérifié), et pour les inscrits pas encore complets, leurs infos fiscales (profil_complet).
 *
 *   POST { action: "payer", cles?, executer? }   admin, après l'OK de Max : règle les lignes mellow_taches « a_creer » ou
 *       « creee » (ou seulement celles de cles). Sans executer : aperçu (qui, combien) sans rien créer chez Mellow.
 *       Le solde est contrôlé avant : un lot plus gros que le solde n'est pas lancé.
 *
 * Les identifiants (MELLOW_USERNAME, MELLOW_PASSWORD) et le jeton ne sortent jamais d'ici.
 */
import { ErreurMellow } from "../_shared/mellow_api.ts";
import { deviseSolde, type LigneTache, payerLignes } from "../_shared/mellow_paie.ts";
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
  const societes = await lire<unknown>("/customer/companies");
  const liste = societes.ok ? (Array.isArray(societes.data) ? societes.data : ((societes.data as { items?: unknown[] })?.items ?? [])) : [];
  const companyId = (liste[0] as { id?: number } | undefined)?.id ?? null;
  const [services, attributs, devises, freelances] = await Promise.all([
    lire("/v2/customer/lookups/services"),
    lire("/customer/lookups/service-attributes?size=500"),
    lire(`/customer/tasks/allowed-currencies${companyId ? `?companyId=${companyId}` : ""}`),
    lire<{ total?: number; totalElements?: number; items?: unknown[] }>("/customer/freelancers?size=1"),
  ]);
  return {
    ok: true,
    connexion: "ok",
    societes,
    solde,
    // Le solde de l'entreprise est en EUR : la devise lue dans la réponse (solde, puis société), EUR par défaut.
    devise: deviseSolde(solde.ok ? solde.data : null, liste[0]),
    services,
    attributs,
    devises,
    freelances: freelances.ok
      ? { ok: true, total: freelances.data?.total ?? freelances.data?.totalElements ?? null }
      : freelances,
  };
}

interface Freelance {
  id: number;
  uuid: string;
  email: string;
  isVerified?: boolean;
  isRegistered?: boolean;
}

async function reglage(): Promise<{ invitations_actives: boolean }> {
  const { data } = await supabase.from("reglages").select("valeur").eq("cle", "mellow").maybeSingle();
  const v = (data?.valeur ?? {}) as Record<string, unknown>;
  return { invitations_actives: v.invitations_actives === true };
}

async function inviter(corps: Record<string, unknown>) {
  const { data, error } = await supabase.rpc("mellow_candidats");
  if (error) throw new Error(error.message);
  let candidats = (data ?? []) as { poster_id: string; email: string; prenom: string | null; nom: string | null; pays: string | null }[];
  const ids = Array.isArray(corps.poster_ids) ? new Set(corps.poster_ids.map(String)) : null;
  if (ids) candidats = candidats.filter((c) => ids.has(c.poster_id));
  if (corps.executer !== true) {
    return { ok: true, apercu: true, a_inviter: candidats.length, exemples: candidats.slice(0, 5).map((c) => ({ poster_id: c.poster_id, pays: c.pays })) };
  }
  if (!ids && !(await reglage()).invitations_actives) {
    return { ok: false, error: "invitations en masse éteintes (reglages.mellow.invitations_actives) : OK de Max requis" };
  }
  const res = { invites: 0, rattaches: 0, erreurs: [] as { poster_id: string; erreur: string }[] };
  for (const c of candidats) {
    let f: { uuid?: string; freelancerId?: number; id?: number } | null = null;
    let rattache = false;
    try {
      f = await appelBrut("POST", "/customer/freelancers", {
        email: c.email, firstName: c.prenom ?? undefined, lastName: c.nom ?? undefined, sendEmail: true, inEnglish: true,
      }, coffre);
    } catch (e) {
      const m = messageErreur(e);
      if (/already|exist/i.test(m)) {
        try {
          f = await appelBrut("GET", `/customer/freelancer-by-email/${encodeURIComponent(c.email)}`, undefined, coffre);
          rattache = true;
        } catch (e2) {
          res.erreurs.push({ poster_id: c.poster_id, erreur: messageErreur(e2) });
        }
      } else res.erreurs.push({ poster_id: c.poster_id, erreur: m });
    }
    const ligne = {
      poster_id: c.poster_id, email: c.email, invite_at: f ? new Date().toISOString() : null,
      freelancer_uuid: f?.uuid ?? null, freelancer_id: f?.freelancerId ?? f?.id ?? null,
      erreur: f ? null : res.erreurs.at(-1)?.erreur ?? null,
    };
    await supabase.from("mellow_posteurs").upsert(ligne, { onConflict: "poster_id" });
    if (f) rattache ? res.rattaches++ : res.invites++;
    await new Promise((r) => setTimeout(r, 300)); // 250 appels par minute au plus chez Mellow
  }
  return { ok: true, ...res };
}

async function sync() {
  const tous: Freelance[] = [];
  for (let page = 1; page <= 20; page++) {
    const r = await appelBrut<{ items?: Freelance[]; pagination?: { pages?: number } }>(
      "GET", `/customer/freelancers?size=500&page=${page}`, undefined, coffre);
    tous.push(...(r.items ?? []));
    if (!r.pagination?.pages || page >= r.pagination.pages) break;
  }
  const parEmail = new Map(tous.map((f) => [String(f.email).toLowerCase(), f]));
  const { data: suivis } = await supabase.from("mellow_posteurs").select("poster_id, email, profil_complet, freelancer_id");
  let maj = 0, complets = 0;
  for (const m of suivis ?? []) {
    const f = parEmail.get(String(m.email).toLowerCase());
    if (!f) continue;
    const ligne: Record<string, unknown> = {
      freelancer_id: f.id, freelancer_uuid: f.uuid, inscrit: f.isRegistered === true, verifie: f.isVerified === true,
      lu_at: new Date().toISOString(),
    };
    if (f.isRegistered && !m.profil_complet) {
      try {
        const t = await appelBrut<{ taxNumber?: string | null; taxResidenceCountry?: string | null }>(
          "GET", `/customer/freelancers/tax-info/${f.id}`, undefined, coffre);
        if (t?.taxResidenceCountry) {
          ligne.profil_complet = true;
          complets++;
        }
      } catch { /* relu au prochain passage */ }
    }
    await supabase.from("mellow_posteurs").update(ligne).eq("poster_id", m.poster_id);
    maj++;
  }
  return { ok: true, freelances_mellow: tous.length, suivis: suivis?.length ?? 0, maj, nouveaux_complets: complets };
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
      case "inviter_test": {
        // Une invitation de test à une adresse donnée par l'admin (pas un posteur : rien n'est écrit en base).
        const email = String(corps.email ?? "").trim().toLowerCase();
        if (!/^[a-z0-9._]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) return json({ ok: false, error: "email invalide" }, 400);
        let f: { uuid?: string; freelancerId?: number; id?: number };
        try {
          f = await appelBrut("POST", "/customer/freelancers", {
            email, firstName: corps.prenom ?? undefined, lastName: corps.nom ?? undefined, sendEmail: true, inEnglish: true,
          }, coffre);
        } catch (e) {
          if (!/already|exist/i.test(messageErreur(e))) throw e;
          f = await appelBrut("GET", `/customer/freelancer-by-email/${encodeURIComponent(email)}`, undefined, coffre);
        }
        const { data: r } = await supabase.from("reglages").select("valeur").eq("cle", "mellow").maybeSingle();
        const company = (r?.valeur as Record<string, unknown> | null)?.company_id;
        const lien = f.uuid && company
          ? `https://my.mellow.io/registration/invite?utm_source=company_invite&utm_medium=invite&invite_from=${company}&hashtoken=${f.uuid}&type=freelancer-registration`
          : null;
        return json({ ok: true, freelancer_id: f.freelancerId ?? f.id ?? null, freelancer_uuid: f.uuid ?? null, lien });
      }
      case "inviter":
        return json(await inviter(corps));
      case "sync":
        return json(await sync());
      case "payer": {
        let q = supabase.from("mellow_taches").select("id, poster_id, cle, montant, devise, tache_uuid, statut, a_verifier, valide_at, semaine, source, bonus_ids, ruul_paiement_id")
          .in("statut", ["a_creer", "creee"]);
        if (Array.isArray(corps.cles)) q = q.in("cle", corps.cles.map(String));
        const { data: brutes, error } = await q.limit(1000);
        if (error) throw new Error(error.message);
        // Une ligne « à vérifier » (plafond, calcul, bonus à valider) ne part qu'une fois validée par Max.
        const lignes = (brutes ?? []).filter((l: { a_verifier?: string[] | null; valide_at?: string | null }) =>
          !(l.a_verifier?.length) || l.valide_at);
        const executer = corps.executer === true;
        if (executer) {
          const solde = await lire<{ balanceAmount?: number }>("/customer/balance");
          const total = (lignes ?? []).reduce((s, l) => s + Number(l.montant), 0);
          if (!solde.ok) return json({ ok: false, error: `solde illisible : ${solde.error}` });
          if ((solde.data.balanceAmount ?? 0) < total) {
            return json({ ok: false, error: `solde insuffisant : ${solde.data.balanceAmount} < ${total}` });
          }
        }
        const { data: r } = await supabase.from("reglages").select("valeur").eq("cle", "mellow").maybeSingle();
        const serviceId = Number((r?.valeur as Record<string, unknown> | null)?.service_id ?? 3086);
        return json({ ok: true, executer, ...(await payerLignes(supabase, coffre, (lignes ?? []) as LigneTache[], { serviceId, executer })) });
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
