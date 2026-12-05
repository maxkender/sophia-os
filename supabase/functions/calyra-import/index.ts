// calyra-import (05/12) : crée, INACTIFS, les créateurs Calyra (équipe Maximilien Kender) chargés dans calyra_import.
// Rien n'est envoyé : pas d'email (email_confirm), profil et comptes inactifs, paie bloquée (paie_hors), aucun lien.
// Actions (admin ou secret cron) :
//   simuler  : le plan et les écarts, sans écrire.
//   executer : { confirmer: true } crée ce qui manque (reprend où il s'est arrêté).
//   liens    : { confirmer: true, poster_ids? } fabrique un lien « Set my password » par créateur migré et le RENVOIE
//              (jamais envoyé ; à lancer seulement quand Max valide l'invitation : un lien vit 14 jours).
import { assertRole, corsHeaders, json, messageErreur, serviceClient } from "../_shared/supabase.ts";
import { type CreateurCalyra, type LigneCalyra, prenomMessage, regrouper, TAG_KENDER } from "../_shared/calyra_import.ts";

// deno-lint-ignore no-explicit-any
type Supabase = any;

const COHORTE_PASSEE = "2026-11-30";

async function lignesAImporter(supabase: Supabase): Promise<{ lignes: LigneCalyra[]; deja: Map<string, string> }> {
  const { data, error } = await supabase.from("calyra_import").select("calyra_compte_id, ligne, createur, poster_id, statut");
  if (error) throw new Error(`calyra_import : ${error.message}`);
  const deja = new Map<string, string>();
  for (const r of data ?? []) if (r.poster_id) deja.set(String(r.createur), String(r.poster_id));
  return { lignes: (data ?? []).map((r: { ligne: LigneCalyra }) => r.ligne), deja };
}

async function labelsParNom(supabase: Supabase): Promise<Map<string, { id: string; app: string }>> {
  const { data, error } = await supabase.from("labels").select("id, nom, application_id");
  if (error) throw new Error(`labels : ${error.message}`);
  return new Map((data ?? []).map((l: { id: string; nom: string; application_id: string }) => [l.nom, { id: l.id, app: l.application_id }]));
}

function motDePasseAleatoire(): string {
  const b = new Uint8Array(24);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}

async function importerCreateur(
  supabase: Supabase,
  c: CreateurCalyra,
  labels: Map<string, { id: string; app: string }>,
  posterExistant: string | null,
): Promise<{ poster_id: string; comptes: number; notes: string[] }> {
  const notes: string[] = [];
  let posterId = posterExistant;
  if (!posterId) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: c.email,
      password: motDePasseAleatoire(),
      email_confirm: true,
      user_metadata: { prenom: c.nom, source: "calyra" },
    });
    if (error || !data?.user?.id) throw new Error(`login ${c.email} : ${error?.message ?? "pas d'id"}`);
    posterId = String(data.user.id);
  }

  const { error: eProfil } = await supabase.from("profiles").update({
    prenom: c.nom,
    nom: null,
    must_change_password: true,
    canal_paie: "upwork",
    upwork_contract_id: c.contratId,
    tarif_hebdo: c.tarifHebdoCompte,
    tags: [TAG_KENDER],
    migration_statut: "migre",
    cohorte_lundi: COHORTE_PASSEE,
    relances_stop_at: new Date().toISOString(),
  }).eq("id", posterId);
  if (eProfil) throw new Error(`profil ${c.nom} : ${eProfil.message}`);

  const { data: hors } = await supabase.from("paie_hors").select("poster_id").eq("poster_id", posterId).is("annule_at", null).limit(1);
  if (!hors?.length) {
    const { error } = await supabase.from("paie_hors").insert({
      poster_id: posterId,
      depuis: new Date().toISOString().slice(0, 10),
      raison: "migration Calyra : weekly Upwork pas encore validé par Max",
    });
    if (error) notes.push(`paie_hors : ${error.message}`);
  }

  // Application des comptes : celle de leur label (le trigger compte_labels_meme_application l'exige).
  const appDefaut = c.comptes.map((k) => (k.label ? labels.get(k.label)?.app : undefined)).find(Boolean) ?? null;
  let faits = 0;
  for (const k of c.comptes) {
    const { data: ligne } = await supabase.from("calyra_import").select("compte_id").eq("calyra_compte_id", k.calyraId).maybeSingle();
    if (ligne?.compte_id) { faits++; continue; }
    const label = k.label ? labels.get(k.label) : undefined;
    if (k.label && !label) notes.push(`@${k.handle} : label ${k.label} introuvable`);
    const app = label?.app ?? appDefaut;
    const insert: Record<string, unknown> = {
      poster_id: posterId,
      langue: k.langue,
      pays: k.pays || null,
      is_active: false,
      type_compte: "perso",
      persona_nom: k.personaNom,
      persona_bio: k.bio,
      avatar_url: k.avatarUrl,
      avatar_source: k.avatarUrl ? "calyra" : null,
      style_profile: k.modele,
      posts_par_jour: k.postsParJour,
      demarre_le: k.creeLe ?? new Date().toISOString().slice(0, 10),
      premiers_posts_le: k.premierPost,
      handle_tiktok: k.plateforme === "tiktok" ? k.handle : null,
      handle_instagram: k.plateforme === "instagram" ? k.handle : null,
    };
    if (app) insert.application_id = app;
    const { data: compte, error } = await supabase.from("comptes").insert(insert).select("id").single();
    if (error || !compte?.id) {
      await supabase.from("calyra_import").update({ statut: "erreur", erreur: error?.message ?? "insert compte" }).eq("calyra_compte_id", k.calyraId);
      notes.push(`@${k.handle} : ${error?.message}`);
      continue;
    }
    if (label) {
      const { error: eL } = await supabase.from("compte_labels").insert({ compte_id: compte.id, label_id: label.id });
      if (eL) notes.push(`@${k.handle} label : ${eL.message}`);
    }
    const releve = k.statsDu ? `${k.statsDu}T12:00:00Z` : new Date().toISOString();
    if (k.abonnes !== null) await supabase.from("compte_profils").insert({ compte_id: compte.id, abonnes: k.abonnes, releve_at: releve });
    if (k.vues !== null || k.likes !== null) {
      await supabase.from("compte_metrics").insert({ compte_id: compte.id, vues: k.vues, likes: k.likes, nb_posts: k.videos, collecte_at: releve });
    }
    await supabase.from("calyra_import").update({
      poster_id: posterId, compte_id: compte.id, statut: "importe", erreur: null, importe_at: new Date().toISOString(),
    }).eq("calyra_compte_id", k.calyraId);
    faits++;
  }
  // Le créateur est noté sur toutes ses lignes, même si un compte a échoué (reprise sans recréer le login).
  await supabase.from("calyra_import").update({ poster_id: posterId }).eq("createur", c.nom).is("poster_id", null);
  return { poster_id: posterId, comptes: faits, notes };
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  try {
    // deno-lint-ignore no-explicit-any
    const body: any = await request.clone().json().catch(() => ({}));
    const acces = await assertRole(request, ["admin"]);
    if (acces instanceof Response) return acces;
    const supabase = serviceClient();
    const { lignes, deja } = await lignesAImporter(supabase);
    const createurs = regrouper(lignes);

    switch (body.action) {
      case "simuler": {
        const labels = await labelsParNom(supabase);
        return json({
          ok: true,
          createurs: createurs.length,
          comptes: createurs.reduce((s, c) => s + c.comptes.length, 0),
          deja_crees: deja.size,
          labels_introuvables: [...new Set(createurs.flatMap((c) => c.comptes.map((k) => k.label).filter((l) => l && !labels.has(l))))],
          ecarts: createurs.filter((c) => c.ecarts.length).map((c) => ({ createur: c.nom, ecarts: c.ecarts })),
        });
      }
      case "executer": {
        if (body.confirmer !== true) return json({ ok: false, error: "confirmer: true obligatoire" }, 400);
        const labels = await labelsParNom(supabase);
        const limite = Math.max(1, Math.min(Number(body.limite ?? 100), 100));
        const resultats = [];
        for (const c of createurs.slice(0, limite)) {
          try {
            const r = await importerCreateur(supabase, c, labels, deja.get(c.nom) ?? null);
            resultats.push({ createur: c.nom, ok: true, ...r });
          } catch (e) {
            resultats.push({ createur: c.nom, ok: false, erreur: messageErreur(e) });
          }
        }
        return json({ ok: true, faits: resultats.filter((r) => r.ok).length, erreurs: resultats.filter((r) => !r.ok), resultats });
      }
      case "liens": {
        if (body.confirmer !== true) return json({ ok: false, error: "confirmer: true obligatoire" }, 400);
        const base = String(body.base_url ?? "").replace(/\/$/, "");
        if (!/^https:\/\//.test(base)) return json({ ok: false, error: "base_url (https://…) obligatoire" }, 400);
        const voulus = Array.isArray(body.poster_ids) ? new Set(body.poster_ids.map(String)) : null;
        const liens = [];
        for (const c of createurs) {
          const id = deja.get(c.nom);
          if (!id || (voulus && !voulus.has(id))) continue;
          const { data: jeton, error } = await supabase.rpc("calyra_lien_creer", { p_poster: id });
          if (error) { liens.push({ createur: c.nom, poster_id: id, erreur: error.message }); continue; }
          liens.push({ createur: c.nom, poster_id: id, prenom: prenomMessage(c), email: c.email, langue: c.langue, lien: `${base}/set-password?t=${jeton}` });
        }
        return json({ ok: true, liens });
      }
      default:
        return json({ ok: false, error: `action inconnue : ${body.action}` }, 400);
    }
  } catch (e) {
    return json({ ok: false, error: messageErreur(e) }, 500);
  }
});
