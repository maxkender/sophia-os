/**
 * calyra-fiches — crée dans l'OS les fiches des créateurs Calyra gardés, ÉTEINTES.
 *
 *   { action: "simuler" }                      admin / cron : le plan, rien n'est écrit
 *   { action: "creer", noms?: string[] }       admin / cron : crée (ou complète) les fiches
 *
 * Source : tables de préparation calyra_mig_createurs et calyra_mig_comptes.
 * Journal : calyra_mig_fiches (une ligne par créateur, rejouable sans doublon).
 *
 * Ce que fait « creer », pour chaque créateur :
 *   - nouveau : login créé (email_confirm, mot de passe aléatoire jamais communiqué) ; le trigger
 *     handle_new_user crée le profil INACTIF (must_change_password) ; on complète nom, langue,
 *     équipe « maximilien kender », canal de paie upwork, tarif hebdo. is_active reste false.
 *   - doublon VIK : le profil existant n'est PAS modifié (son contrat VIK reste le sien).
 *   - ses comptes Calyra, avec leur identité telle quelle (handle, nom affiché, avatar, bio),
 *     application Calyra, INACTIFS, sans warm-up, + leur label OS (compte_labels).
 *
 * Volontairement absents tant que la vague n'est pas lancée (voir docs Calyra) : upwork_contract_id,
 * manager_id, email_perso, slack, hub_posteurs, arrets, posteur_contacts, warmup_*. Avec la fiche
 * et ses comptes inactifs, aucune tâche automatique ne les prend (vérifié job par job le 07/12).
 * Aucun message n'est envoyé, aucun lien n'est généré (un lien se génère à l'envoi).
 */
import { assertRole, corsHeaders, json, messageErreur, serviceClient } from "../_shared/supabase.ts";

type Supabase = ReturnType<typeof serviceClient>;

const APP_CALYRA = "00000000-0000-4000-8000-000000000006";
const EQUIPE = "équipe maximilien kender";
/** Retirés des gardés : Viktoriia V (contrat 44166665 fermé par elle le 04/12, compte supprimé). */
const EXCLUS_CALYRA = new Set(["b8f3c5f4-64c9-4656-b832-c8805c7615d5"]);
const TARIF_ZONE_B = 10; // Portugal → zone B (OK Max 07/12), $ par compte et par semaine

interface Createur {
  nom_calyra: string;
  calyra_user_id: string;
  login_os_propose: string | null;
  prenom: string | null;
  nom: string | null;
  profil_os_existant: string | null;
  upwork_contract_id: string | null;
  code_pays: string | null;
  langue: string | null;
  hm_actuel: string | null;
  tarif_hebdo_os_usd: number | null;
  nb_comptes_tiktok_payes: number | null;
  date_bascule: string | null;
}

interface CompteCalyra {
  calyra_compte_id: string;
  calyra_user_id: string;
  plateforme: string;
  handle: string;
  nom_affiche: string | null;
  bio: string | null;
  avatar_url: string | null;
  label_os_effectif: string | null;
  langue_os: string | null;
  posts_jour_objectif: number | null;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  try {
    const acces = await assertRole(request, ["admin"]);
    if (acces instanceof Response) return acces;
    const body = (await request.json().catch(() => ({}))) as { action?: string; noms?: string[] };
    const supabase = serviceClient();
    const plan = await construirePlan(supabase, body.noms);
    if (body.action === "simuler") return json({ ok: true, simulation: true, ...resumer(plan) });
    if (body.action === "creer") return json({ ok: true, ...(await creer(supabase, plan)) });
    return json({ ok: false, error: "action inconnue (simuler | creer)" }, 400);
  } catch (e) {
    console.error("[calyra-fiches]", messageErreur(e));
    return json({ ok: false, error: messageErreur(e) }, 500);
  }
});

interface Ligne {
  c: Createur;
  comptes: CompteCalyra[];
  profilExistant: string | null;
  tarif: number | null;
}

function pays(code: string | null): string | null {
  const p = (code ?? "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(p) ? p : null;
}

function tarifHebdo(c: Createur): number | null {
  if (pays(c.code_pays) === "PT") return (c.nb_comptes_tiktok_payes ?? 0) * TARIF_ZONE_B || null;
  return c.tarif_hebdo_os_usd ?? null;
}

async function construirePlan(supabase: Supabase, noms?: string[]): Promise<Ligne[]> {
  const { data: createurs, error } = await supabase.from("calyra_mig_createurs").select("*");
  if (error) throw error;
  const { data: comptes, error: e2 } = await supabase.from("calyra_mig_comptes").select("*");
  if (e2) throw e2;
  // Contrat manquant dans la liste Calyra (ex. wiktorias) : celui du rapprochement Upwork.
  const { data: rap, error: e3 } = await supabase.from("calyra_mig_rapprochement").select("createur, contrat_id")
    .eq("statut", "gardé");
  if (e3) throw e3;
  const contratRap = new Map((rap ?? []).map((r) => [String(r.createur), r.contrat_id ? String(r.contrat_id) : null]));
  const voulus = noms?.length ? new Set(noms.map((n) => n.toLowerCase())) : null;
  const lignes: Ligne[] = [];
  for (const c of (createurs ?? []) as Createur[]) {
    if (EXCLUS_CALYRA.has(c.calyra_user_id)) continue;
    if (!c.upwork_contract_id) c.upwork_contract_id = contratRap.get(c.nom_calyra) ?? null;
    if (voulus && !voulus.has(c.nom_calyra.toLowerCase())) continue;
    let profilExistant: string | null = null;
    if (c.profil_os_existant) {
      const { data: p } = await supabase.from("profiles").select("id").ilike("email", c.profil_os_existant).maybeSingle();
      if (!p) throw new Error(`profil existant introuvable pour ${c.nom_calyra} (${c.profil_os_existant})`);
      profilExistant = String(p.id);
    }
    lignes.push({
      c,
      comptes: ((comptes ?? []) as CompteCalyra[]).filter((k) => k.calyra_user_id === c.calyra_user_id),
      profilExistant,
      tarif: tarifHebdo(c),
    });
  }
  return lignes;
}

function resumer(plan: Ligne[]) {
  return {
    createurs: plan.length,
    nouveaux: plan.filter((l) => !l.profilExistant).length,
    doublons_vik: plan.filter((l) => l.profilExistant).length,
    comptes: plan.reduce((s, l) => s + l.comptes.length, 0),
    detail: plan.map((l) => ({
      nom: l.c.nom_calyra,
      doublon: Boolean(l.profilExistant),
      email: l.profilExistant ? l.c.profil_os_existant : l.c.login_os_propose,
      tarif: l.tarif,
      comptes: l.comptes.map((k) => `${k.plateforme}:${k.handle}:${k.label_os_effectif ?? "-"}`),
    })),
  };
}

function motDePasse(): string {
  const o = new Uint8Array(24);
  crypto.getRandomValues(o);
  return btoa(String.fromCharCode(...o)).replace(/[^A-Za-z0-9]/g, "").slice(0, 24) + "a1";
}

async function journal(supabase: Supabase, l: Ligne, patch: Record<string, unknown>) {
  await supabase.from("calyra_mig_fiches").upsert({
    calyra_user_id: l.c.calyra_user_id,
    nom_calyra: l.c.nom_calyra,
    doublon_vik: Boolean(l.profilExistant),
    email_login: l.profilExistant ? l.c.profil_os_existant : l.c.login_os_propose,
    upwork_contract_id: l.c.upwork_contract_id,
    tarif_hebdo_usd: l.tarif,
    fin_mensuel: l.c.date_bascule,
    hm_calyra: l.c.hm_actuel,
    maj_at: new Date().toISOString(),
    ...patch,
  }, { onConflict: "calyra_user_id" });
}

async function creer(supabase: Supabase, plan: Ligne[]) {
  const { data: labels, error } = await supabase.from("labels").select("id, nom").eq("application_id", APP_CALYRA);
  if (error) throw error;
  const labelParNom = new Map((labels ?? []).map((x) => [String(x.nom), String(x.id)]));
  const resultats: Array<Record<string, unknown>> = [];
  // Un seul insert de labels à la fin : le trigger d'instruction bleo_valeurs_apres_label ne tourne qu'une fois
  // (et ne retient de toute façon que les comptes actifs).
  const nouveauxLabels: Array<{ compte_id: string; label_id: string }> = [];

  for (const l of plan) {
    try {
      const { data: deja } = await supabase.from("calyra_mig_fiches").select("statut, profile_id")
        .eq("calyra_user_id", l.c.calyra_user_id).maybeSingle();
      let profileId: string | null = l.profilExistant ?? (deja?.profile_id ? String(deja.profile_id) : null);

      if (!profileId) {
        const email = String(l.c.login_os_propose ?? "").trim().toLowerCase();
        if (!email) throw new Error("login_os_propose vide");
        const { data: u, error: eu } = await supabase.auth.admin.createUser({
          email,
          password: motDePasse(),
          email_confirm: true,
          user_metadata: { prenom: l.c.prenom ?? l.c.nom_calyra },
        });
        if (eu || !u.user) throw new Error(`login : ${eu?.message ?? "refusé"}`);
        profileId = u.user.id;
        await journal(supabase, l, { profile_id: profileId, statut: "a_faire" });
        const langue = (l.c.langue ?? "").trim().toLowerCase() || null;
        const { error: ep } = await supabase.from("profiles").update({
          prenom: l.c.prenom ?? l.c.nom_calyra,
          nom: l.c.nom ?? null,
          langues: langue ? [langue] : [],
          nationalite: langue,
          equipe_upwork: EQUIPE,
          canal_paie: "upwork",
          tarif_hebdo: l.tarif,
        }).eq("id", profileId).eq("is_active", false);
        if (ep) throw new Error(`profil : ${ep.message}`);
      }

      // Comptes : identité Calyra telle quelle, éteints, sans warm-up. Rejouable : un handle déjà
      // présent dans l'OS n'est pas recréé.
      const idsComptes: string[] = [];
      for (const k of l.comptes) {
        const colonne = k.plateforme === "instagram" ? "handle_instagram" : "handle_tiktok";
        const { data: existe } = await supabase.from("comptes").select("id").ilike(colonne, k.handle).limit(1);
        if (existe?.[0]) {
          idsComptes.push(String(existe[0].id));
          continue;
        }
        const ppj = Math.min(3, Math.max(1, Number(k.posts_jour_objectif ?? 1) || 1));
        const { data: compte, error: ec } = await supabase.from("comptes").insert({
          poster_id: profileId,
          type_compte: "perso",
          application_id: APP_CALYRA,
          langue: (k.langue_os ?? l.c.langue ?? "").toLowerCase() || "en",
          pays: pays(l.c.code_pays),
          handle_tiktok: k.plateforme === "instagram" ? null : k.handle,
          handle_instagram: k.plateforme === "instagram" ? k.handle : null,
          persona_nom: k.nom_affiche,
          persona_bio: k.bio,
          avatar_url: k.avatar_url,
          is_active: false,
          posts_par_jour: ppj,
          warmup_started_at: null,
          warmup_ends_at: null,
        }).select("id").single();
        if (ec) throw new Error(`compte ${k.handle} : ${ec.message}`);
        idsComptes.push(String(compte.id));
        const labelId = k.label_os_effectif ? labelParNom.get(k.label_os_effectif) : undefined;
        if (k.plateforme !== "instagram" && labelId) nouveauxLabels.push({ compte_id: String(compte.id), label_id: labelId });
      }
      await journal(supabase, l, {
        profile_id: profileId,
        comptes_crees: idsComptes.length,
        comptes_ids: idsComptes,
        statut: "cree",
        erreur: null,
        cree_at: new Date().toISOString(),
      });
      resultats.push({ nom: l.c.nom_calyra, ok: true, profile_id: profileId, comptes: idsComptes.length });
    } catch (e) {
      const msg = messageErreur(e);
      await journal(supabase, l, { statut: "erreur", erreur: msg });
      resultats.push({ nom: l.c.nom_calyra, ok: false, erreur: msg });
    }
  }
  let labelsPoses = 0;
  let erreurLabels: string | null = null;
  if (nouveauxLabels.length) {
    const { error: el } = await supabase.from("compte_labels").insert(nouveauxLabels);
    if (el) erreurLabels = el.message;
    else labelsPoses = nouveauxLabels.length;
  }
  return {
    labels_poses: labelsPoses,
    erreur_labels: erreurLabels,
    crees: resultats.filter((r) => r.ok).length,
    erreurs: resultats.filter((r) => !r.ok).length,
    resultats,
  };
}
