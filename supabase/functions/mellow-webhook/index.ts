/**
 * mellow-webhook — Mellow nous appelle à chaque événement de nos freelances (03/12). PAS ENCORE BRANCHÉ : l'URL
 * n'est pas déclarée chez Mellow (POST /customer/web-hook, à faire par Max le jour venu) :
 *   https://mbikecieskoobeizixig.supabase.co/functions/v1/mellow-webhook
 * (avec ?token=… si le secret MELLOW_WEBHOOK_TOKEN est posé : contrôle de plus, facultatif).
 *
 * Signature `X-Sign` = sha256(corps . secret) vérifiée avec MELLOW_WEBHOOK_SECRET ; à défaut, le secret est lu
 * (GET /customer/web-hook, lecture seule) puis gardé en mémoire de l'instance. Chaque événement est noté une fois
 * dans mellow_evenements (empreinte du corps), puis appliqué à mellow_posteurs (inscrit, vérifié, carte, prêt).
 * Rien n'est envoyé à personne. Réponse en moins de 3 s ; une erreur de notre côté répond 500 pour que Mellow réessaie.
 */
import { appelMellow, type CoffreMellow } from "../_shared/mellow_api.ts";
import { json, messageErreur, serviceClient } from "../_shared/supabase.ts";
import { changement, type Evenement, type LigneSuivie, traiter } from "./traiter.ts";

const supabase = serviceClient();
const coffre: CoffreMellow = {
  async lire() {
    const { data } = await supabase.rpc("mellow_refresh_lire");
    return typeof data === "string" && data ? data : null;
  },
  async ecrire(token: string) {
    await supabase.rpc("mellow_refresh_ecrire", { p_token: token });
  },
};

let secretLu: string | null = null;

async function secretSignature(): Promise<string | null> {
  const env = Deno.env.get("MELLOW_WEBHOOK_SECRET");
  if (env) return env;
  if (secretLu) return secretLu;
  try {
    const r = await Promise.race([
      appelMellow<{ secret?: string | null }>("GET", "/customer/web-hook", undefined, coffre),
      new Promise<null>((ok) => setTimeout(() => ok(null), 2000)),
    ]);
    secretLu = typeof r?.secret === "string" && r.secret ? r.secret : null;
  } catch {
    secretLu = null;
  }
  return secretLu;
}

const COLONNES = "poster_id, inscrit, verifie, profil_complet, carte, moyen_paiement, blocages, pret, pret_at";

async function appliquer(id: string, e: Evenement) {
  let ligne: (LigneSuivie & { poster_id: string }) | null = null;
  if (e.freelancer_uuid) {
    const { data, error } = await supabase.from("mellow_posteurs").select(COLONNES).eq("freelancer_uuid", e.freelancer_uuid).limit(1).maybeSingle();
    if (error) throw new Error(error.message);
    ligne = data;
  } else if (e.freelancer_id) {
    const { data, error } = await supabase.from("mellow_posteurs").select(COLONNES).eq("freelancer_id", e.freelancer_id).limit(1).maybeSingle();
    if (error) throw new Error(error.message);
    ligne = data;
  }
  let resultat = "ignore";
  let tache: string | null = null;
  if (ligne) {
    const patch = changement(e, ligne);
    if (patch) {
      const { error } = await supabase.from("mellow_posteurs").update(patch).eq("poster_id", ligne.poster_id);
      if (error) throw new Error(error.message);
      resultat = "maj";
    } else resultat = "note";
  } else if (e.tache_uuid) {
    // Aucun événement de tâche n'est documenté chez Mellow : on rattache la ligne de paie, sans changer son statut.
    const { data } = await supabase.from("mellow_taches").select("cle").eq("tache_uuid", e.tache_uuid).limit(1).maybeSingle();
    tache = data?.cle ?? null;
    resultat = tache ? "tache_notee" : "inconnu";
  } else if (e.freelancer_uuid || e.freelancer_id) resultat = "freelance_inconnu";
  const { error } = await supabase.from("mellow_evenements").update({
    poster_id: ligne?.poster_id ?? null, tache_cle: tache, resultat, traite_at: new Date().toISOString(), erreur: null,
  }).eq("id", id);
  if (error) throw new Error(error.message);
  return resultat;
}

async function enregistrer(empreinte: string, corps: Record<string, unknown>, e: Evenement) {
  const lireExistant = async () => {
    const { data, error } = await supabase.from("mellow_evenements").select("id, traite_at").eq("empreinte", empreinte).limit(1).maybeSingle();
    if (error) throw new Error(error.message);
    return data as { id: string; traite_at: string | null } | null;
  };
  const deja = await lireExistant();
  if (deja) return { id: deja.id, deja_traite: deja.traite_at !== null };
  const { data, error } = await supabase.from("mellow_evenements").insert({
    empreinte, nom: e.nom, action: e.action, horodatage: e.horodatage, freelancer_uuid: e.freelancer_uuid,
    freelancer_id: e.freelancer_id, tache_uuid: e.tache_uuid, corps,
  }).select("id").single();
  if (error) {
    const course = await lireExistant(); // deux livraisons simultanées : la seconde reprend la ligne de la première
    if (course) return { id: course.id, deja_traite: course.traite_at !== null };
    throw new Error(error.message);
  }
  return { id: (data as { id: string }).id, deja_traite: false };
}

Deno.serve(async (request) => {
  if (request.method !== "POST") return json({ ok: true });
  try {
    const brut = await request.text();
    const r = await traiter(brut, request.headers, new URL(request.url),
      { signature: await secretSignature(), jeton: Deno.env.get("MELLOW_WEBHOOK_TOKEN") ?? null },
      { enregistrer, appliquer });
    if (r.status !== 200) console.warn("[mellow-webhook]", r.status, r.corps.error);
    return json(r.corps, r.status);
  } catch (e) {
    console.error("[mellow-webhook]", messageErreur(e));
    return json({ ok: false, error: "internal error" }, 500);
  }
});
