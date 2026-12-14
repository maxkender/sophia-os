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
 *   POST { action: "inviter_recrue", poster_id }   hub-posteurs (secret des crons), sans attendre, dès qu'une recrue Mellow
 *       est créée (04/12, Max) : invite ce seul posteur s'il est candidat (mellow_candidats) ; rien tant que
 *       reglages.mellow.invitations_actives est faux, ni pendant la pause (_shared/mellow_invitation.ts).
 *   POST { action: "inviter_nouveaux", jours?, executer? }   cron (plus tard) : invite les candidats créés depuis
 *       `jours` jours (7). Tant que reglages.mellow.invitations_actives est faux : aperçu seulement, personne n'est invité.
 *   POST { action: "sync" }   cron : relit la liste des freelances Mellow (500 par page) → mellow_posteurs
 *       (inscrit, vérifié, email / téléphone confirmés), et pour les inscrits, ce qui manque encore : infos fiscales
 *       (profil_complet) et moyens de paiement (carte, moyen_paiement), 150 appels de détail au plus par passage.
 *       Calcule pret (inscrit + profil complet + moyen de paiement + pas de blocage) et pret_at (première fois).
 *
 *   POST { action: "payer", cles?, executer? }   admin, après l'OK de Max : règle les lignes mellow_taches « a_creer » ou
 *       « creee » (ou seulement celles de cles). Sans executer : aperçu (qui, combien) sans rien créer chez Mellow.
 *       04/12 : seules les lignes des posteurs prêts chez Mellow partent (inscrit, profil complet, moyen de paiement ;
 *       blocages relus juste avant) ; les autres restent telles quelles (statut inchangé) pour un passage suivant.
 *       Le solde est contrôlé avant, sur ces lignes-là et dans la même devise (controleSolde) : sinon rien n'est lancé.
 *   POST { action: "relances", executer?, poster_ids? }   cron (une fois par jour, pas encore planifié) : un email aux
 *       posteurs Mellow (canal_paie = 'mellow') invités et pas encore prêts, avec l'étape qui leur manque
 *       (parcours_mellow.ts) : une par jour au plus, 7 au plus, jamais à qui est en STOP / ne plus contacter. Sans
 *       executer : aperçu seulement (rien n'est envoyé ni écrit, pas de traduction). Les posteurs Ruul (US) gardent
 *       leurs relances Ruul (fonction ruul), qui ne visent que canal_paie = 'ruul'.
 *       03/12 : quand le parcours Mellow est allumé (reglages.mellow_parcours = "on" ; fonction ruul, action « parcours »,
 *       0930), cette action ne fait plus rien : le parcours relance l'étape Mellow (une seule voix par posteur).
 *
 *   POST { action: "reinviter", poster_id, email, executer? }   admin / support : une nouvelle invitation à une autre adresse
 *       (Outlook / Hotmail refusées par Mellow). 05/12 : l'aperçu dit si l'adresse est déjà connue de Mellow dans notre
 *       équipe (GET freelancer-by-email, lecture seule) et à quel profil elle est déjà liée ; une adresse que Mellow connaît
 *       déjà dans l'équipe et que personne n'a est rattachée (pas de 2e invitation : Mellow répond 422).
 *   POST { action: "poster_sync", poster_id, executer? }   admin / support (05/12) : la synchro d'UN posteur (inscrit, profil,
 *       moyen de paiement, prêt), lue chez Mellow par son adresse invitée. Sans executer : ce qui serait écrit, rien n'est écrit.
 *       Pas encore inscrit : lien_inscription, le lien de l'invitation (doc Mellow) à redonner au posteur.
 *
 *   POST { action: "annonce", cle, objet, corps, poster_ids?, limite?, executer? }   admin : un email d'annonce, une fois,
 *       à chaque invité Mellow (hors US, actif, sans STOP), traduit dans sa langue. Sans executer : aperçu.
 *
 *   POST { action: "renvoyer_mon_invitation" }   10/12 (Max, cohorte du 14/12) : le POSTEUR connecté (bouton « Resend my
 *       Mellow invitation » du dashboard), une fois par heure au plus. Pas encore invité : son invitation (comme
 *       inviter_recrue, seulement si reglages.mellow.invitations_actives). Invité, pas inscrit : son état relu chez Mellow
 *       (poster_sync), puis le lien personnel de l'invitation renvoyé par email à l'adresse invitée (Mellow refuse une
 *       2e invitation à la même adresse). Déjà inscrit : rien. Chaque essai est noté (mellow_evenements,
 *       « renvoi_invitation_posteur »).
 *
 * Les identifiants (MELLOW_USERNAME, MELLOW_PASSWORD) et le jeton ne sortent jamais d'ici.
 */
import { ErreurMellow, peutEtreAdresseConnue } from "../_shared/mellow_api.ts";
import { emailRefuseParMellow, texteEtapeMellow } from "../_shared/mellow_bot.ts";
import { emailMellowNouveau, emailRenvoiInvitation } from "../_shared/mellow_nouveaux.ts";
import {
  bonusPayableAuto, controleSolde, deviseSolde, deviseSoldeLue, filtrerAuto, type LigneTache, lirePosteurs, payerLignes, rapprocher, type TacheMellow,
  trierLignes,
} from "../_shared/mellow_paie.ts";
import { appelMellow as appelBrut, type CoffreMellow, connecterMellow, testerRenouvellement } from "../_shared/mellow_api.ts";
import {
  aChercherParEmail, aDesBlocages, champsListe, champsPret, compterPlusAnciens, detailsAFaire, type FreelanceMellow,
  indexerFreelances, lireMoyens, type MoyensPaiement, normaliserFreelance, prioriserDetails, profilComplet, trouverFreelance,
} from "../_shared/mellow_suivi.ts";
import { assertAuthorised, assertRole, json, messageErreur, serviceClient } from "../_shared/supabase.ts";
import { dansFenetreMellow, decisionRelanceMellow, emailRelanceMellow, type EtatRelanceMellow } from "../_shared/parcours_mellow.ts";
import { aideDejaDite, PIED_EN, rendreEmailRuul } from "../_shared/ruul.ts";
import { envoyerSuivi } from "../_shared/emails.ts";
import { adresseDeConnexion } from "../_shared/ruul_adresses.ts";
import { langueTraduite, normaliserLangue, traduireChamps } from "../_shared/traduction_email.ts";
import { automationEnPause, bloquer, PAUSE } from "../_shared/pause.ts";
import { lireTout } from "../_shared/lots.ts";
import { alerterSlack } from "../_shared/slack.ts";
import { decisionInvitationRecrue, posterIdValide } from "../_shared/mellow_invitation.ts";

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
    // 04/12 : la devise telle que Mellow la renvoie (null : non renvoyée ; « devise » ci-dessus met alors EUR).
    devise_lue: deviseSoldeLue(solde.ok ? solde.data : null, liste[0]),
    services,
    attributs,
    devises,
    freelances: freelances.ok
      ? { ok: true, total: freelances.data?.total ?? freelances.data?.totalElements ?? null }
      : freelances,
  };
}

/**
 * 08/12 : toutes les tâches de l'entreprise chez Mellow (GET /customer/tasks, page par page), puis rapprochées de nos
 * lignes. Lecture seule. Lecture incomplète (une page en erreur) : levée, rien n'est conclu.
 */
async function etatTaches() {
  const taches: TacheMellow[] = [];
  let pages = 1;
  for (let page = 1; page <= pages && page <= 200; page++) {
    const r = await appelBrut<{ items?: TacheMellow[]; pagination?: { pages?: number } }>(
      "GET", `/customer/tasks?page=${page}`, undefined, coffre);
    taches.push(...(r?.items ?? []));
    pages = Number(r?.pagination?.pages ?? 1);
  }
  const nos: { id: string; cle: string; statut: string; tache_uuid: string | null; montant: number }[] = [];
  for (let de = 0; ; de += 1000) {
    const { data, error } = await supabase.from("mellow_taches").select("id, cle, statut, tache_uuid, montant")
      .not("tache_uuid", "is", null).order("id").range(de, de + 999);
    if (error) throw new Error(error.message);
    nos.push(...(data ?? []));
    if ((data ?? []).length < 1000) break;
  }
  return { ok: true, ...rapprocher(taches, nos) };
}

type LigneLot = LigneTache & { a_verifier?: string[] | null; valide_at?: string | null };

/** 08/12 : les lignes que le passage automatique peut payer seul (lancées par Max, bonus validés). */
async function lignesAuto(lignes: LigneLot[]): Promise<LigneLot[]> {
  if (!lignes.length) return [];
  const lancees = new Set<string>();
  const cles = lignes.map((l) => l.cle);
  for (let i = 0; i < cles.length; i += 200) {
    const { data, error } = await supabase.from("mellow_paie_lancees").select("cle").in("cle", cles.slice(i, i + 200));
    if (error) throw new Error(error.message);
    for (const r of data ?? []) lancees.add(r.cle);
  }
  const ids = [...new Set(lignes.flatMap((l) => l.bonus_ids ?? []).filter(Boolean))];
  const bonusValides = new Set<string>();
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await supabase.from("bonus").select("id, statut, paye_at").in("id", ids.slice(i, i + 200));
    if (error) throw new Error(error.message);
    for (const b of data ?? []) if (bonusPayableAuto(b)) bonusValides.add(b.id);
  }
  return filtrerAuto(lignes, lancees, bonusValides);
}

/**
 * Le paiement d'un lot : clic « Payer » de l'admin (cles), ou passage automatique (auto : lignes lancées par Max).
 * 08/12 : un seul paiement à la fois (verrou) ; le clic de l'admin note les lignes lancées (mellow_paie_lancees).
 */
async function payerLot(o: { cles?: string[] | null; exclure?: Set<string>; executer: boolean; auto?: boolean }): Promise<Record<string, unknown>> {
  let q = supabase.from("mellow_taches").select("id, poster_id, cle, montant, devise, tache_uuid, statut, a_verifier, valide_at, semaine, source, bonus_ids, ruul_paiement_id, quick_pay_at")
    .in("statut", ["a_creer", "creee"]);
  // 08/12 : par paquets. `exclure` = les clés déjà vues par les paquets précédents du même clic.
  if (o.cles) q = q.in("cle", o.cles);
  const { data: brutes, error } = await q.limit(1000);
  if (error) throw new Error(error.message);
  // Une ligne « à vérifier » (plafond, calcul, bonus à valider) ne part qu'une fois validée par Max.
  let lignes = ((brutes ?? []) as LigneLot[]).filter((l) => !o.exclure?.has(l.cle) && (!(l.a_verifier?.length) || l.valide_at));
  if (o.auto) lignes = await lignesAuto(lignes);
  const executer = o.executer;
  // 08/12 : un seul paiement à la fois (deux clics, deux onglets ou le passage automatique ne paient jamais deux fois).
  let verrou: string | null = null;
  if (executer) {
    verrou = new Date().toISOString();
    const libre = new Date(Date.now() - 4 * 60_000).toISOString();
    const { data: pris, error: ev } = await supabase.from("mellow_paie_verrou").update({ pris_at: verrou })
      .eq("id", 1).or(`pris_at.is.null,pris_at.lt.${libre}`).select("id");
    if (ev) throw new Error(ev.message);
    if (!pris?.length) return { ok: false, error: "un paiement Mellow est déjà en cours : réessaie dans quelques minutes" };
  }
  try {
    // 08/12 : le clic de l'admin lance ces lignes ; le passage automatique paiera ensuite celles des posteurs devenus prêts.
    if (executer && !o.auto && lignes.length) {
      const { error: el } = await supabase.from("mellow_paie_lancees")
        .upsert(lignes.map((l) => ({ cle: l.cle })), { onConflict: "cle", ignoreDuplicates: true });
      if (el) throw new Error(el.message);
    }
    const { data: r } = await supabase.from("reglages").select("valeur").eq("cle", "mellow").maybeSingle();
    const reglageMellow = (r?.valeur ?? null) as Record<string, unknown> | null;
    const serviceId = Number(reglageMellow?.service_id ?? 3086);
    // 04/12 : seules les lignes des posteurs prêts partent ; le solde est contrôlé sur elles seules, même devise.
    const aPayer = lignes as LigneTache[];
    const posteurs = await lirePosteurs(supabase, aPayer.map((l) => l.poster_id));
    const { pretes } = trierLignes(aPayer, posteurs);
    let budget: number | null = null;
    let controle: Record<string, unknown> | null = null;
    if (executer && pretes.length) {
      const solde = await lire<{ balanceAmount?: number }>("/customer/balance");
      if (!solde.ok) return { ok: false, error: `solde illisible : ${solde.error}` };
      const societes = await lire<unknown>("/customer/companies");
      const societe = societes.ok
        ? (Array.isArray(societes.data) ? societes.data : ((societes.data as { items?: unknown[] })?.items ?? []))[0]
        : null;
      // Le contrôle d'avance porte sur les posteurs prêts sans blocage connu ; ceux à blocage relu ne partent
      // ensuite que s'il reste du solde (budget, ligne par ligne).
      const c = controleSolde({ solde: solde.data, societe, reglage: reglageMellow, lignes: pretes.filter((p) => !p.bloque).map((p) => p.ligne) });
      if (!c.ok) return { ok: false, error: c.error };
      budget = c.budget;
      controle = c;
    }
    return {
      ok: true, executer, controle_solde: controle,
      ...(await payerLignes(supabase, coffre, aPayer, { serviceId, executer, posteurs, budget, limiteMs: executer ? 90_000 : undefined })),
    };
  } finally {
    if (verrou) await supabase.from("mellow_paie_verrou").update({ pris_at: null }).eq("id", 1).eq("pris_at", verrou);
  }
}

const montantTexte = (x: unknown) => `${Math.round(Number(x ?? 0) * 100) / 100} $`;

/**
 * 08/12 : passage automatique (accord de Max le 08/12, après vérification qu'on ne paie jamais deux fois).
 * 1. Interrupteur reglages.mellow.paie_auto et grand interrupteur (automation_pause).
 * 2. Rapprochement Mellow / base : une tâche inconnue chez nous ou payée chez nous seulement → rien ne part, alerte.
 * 3. Les lignes lancées par Max (bonus validés), comme un clic « Payer » : verrou, solde, statut relu, quick-pay unique.
 * Journal à chaque passage ; alerte Slack au blocage (une fois) et récap du jour au dernier passage s'il y a du neuf.
 */
async function payerAuto(apercu: boolean) {
  if (!apercu) {
    const { data: r } = await supabase.from("reglages").select("valeur").eq("cle", "mellow").maybeSingle();
    if ((r?.valeur as Record<string, unknown> | null)?.paie_auto !== true) return { ok: true, eteinte: true };
    if (await automationEnPause(supabase)) return { ok: true, en_pause: true };
  }
  let res: Record<string, unknown>;
  try {
    const rap = await etatTaches();
    const rapprochement = {
      mellow: rap.mellow, nous: rap.nous, bloquants: rap.bloquants,
      inconnues_chez_nous: rap.inconnues_chez_nous.slice(0, 20),
      payees_chez_nous_pas_chez_mellow: rap.payees_chez_nous_pas_chez_mellow.slice(0, 20),
      payees_chez_mellow_pas_chez_nous: rap.payees_chez_mellow_pas_chez_nous.length,
      absentes_chez_mellow: rap.absentes_chez_mellow.length,
    };
    res = rap.bloquants > 0
      ? { ok: false, bloque: "rapprochement", error: `${rap.bloquants} écart(s) entre Mellow et la base : rien n'est parti`, rapprochement }
      : { ...(await payerLot({ executer: !apercu, auto: true })), rapprochement };
  } catch (e) {
    // Mellow ou la base illisible : rien n'est parti (le statut de chaque tâche est relu avant tout quick-pay).
    res = { ok: false, error: `passage interrompu : ${messageErreur(e).slice(0, 300)}` };
  }
  if (apercu) return { apercu: true, ...res };
  const details = (Array.isArray(res.details) ? res.details : []) as { etat?: string }[];
  const journal = {
    ...res,
    details: details.filter((d) => d.etat !== "pas_pret" && d.etat !== "pas_sur_mellow" && d.etat !== "apercu").slice(0, 100),
  };
  const { data: avant } = await supabase.from("mellow_paie_auto_journal").select("resultat").order("at", { ascending: false }).limit(1);
  await supabase.from("mellow_paie_auto_journal").insert({ resultat: journal });
  const etait = (avant?.[0]?.resultat ?? null) as Record<string, unknown> | null;
  // Blocage (rapprochement, solde, verrou…) : une alerte quand il commence, pas à chaque passage.
  if (res.ok === false && (etait == null || etait.ok !== false || etait.error !== res.error)) {
    await alerterSlack(`⚠️ Paie Mellow automatique : rien n'est parti. ${res.error ?? ""}`.trim());
  }
  // Récap du jour au dernier passage (17 h 41 UTC), seulement s'il y a eu du neuf.
  if (new Date().getUTCHours() >= 17) {
    const minuit = new Date();
    minuit.setUTCHours(0, 0, 0, 0);
    const { data: jour } = await supabase.from("mellow_paie_auto_journal").select("resultat").gte("at", minuit.toISOString());
    const t = { payees: 0, total: 0, deja: 0, erreurs: 0 };
    for (const j of jour ?? []) {
      const x = j.resultat as Record<string, unknown>;
      t.payees += Number(x.payees ?? 0);
      t.total = Math.round((t.total + Number(x.total ?? 0)) * 100) / 100;
      t.deja += Number(x.deja_payees ?? 0);
      t.erreurs += Number(x.erreurs ?? 0);
    }
    const aVerifier = details.filter((d) => d.etat === "a_verifier_chez_mellow").length;
    if (t.payees || t.erreurs || aVerifier) {
      await alerterSlack(
        `💸 Paie Mellow automatique, aujourd'hui : ${t.payees} payée(s), ${montantTexte(t.total)}` +
          (t.deja ? ` · ${t.deja} déjà payée(s) chez Mellow` : "") + (t.erreurs ? ` · ${t.erreurs} erreur(s)` : "") +
          (aVerifier ? ` · ${aVerifier} à vérifier chez Mellow` : "") +
          ` · encore ${Number(res.pas_prets ?? 0)} posteur(s) pas prêts (${montantTexte(res.montant_pas_prets)}).`,
      );
    }
  }
  return res;
}

async function reglage(): Promise<{ invitations_actives: boolean }> {
  const { data } = await supabase.from("reglages").select("valeur").eq("cle", "mellow").maybeSingle();
  const v = (data?.valeur ?? {}) as Record<string, unknown>;
  return { invitations_actives: v.invitations_actives === true };
}

interface Candidat { poster_id: string; email: string; prenom: string | null; nom: string | null; pays: string | null }

async function inviter(corps: Record<string, unknown>) {
  const { data, error } = await supabase.rpc("mellow_candidats");
  if (error) throw new Error(error.message);
  let candidats = (data ?? []) as Candidat[];
  const ids = Array.isArray(corps.poster_ids) ? new Set(corps.poster_ids.map(String)) : null;
  if (ids) candidats = candidats.filter((c) => ids.has(c.poster_id));
  if (corps.executer !== true) {
    return { ok: true, apercu: true, a_inviter: candidats.length, exemples: candidats.slice(0, 5).map((c) => ({ poster_id: c.poster_id, pays: c.pays })) };
  }
  if (!ids && !(await reglage()).invitations_actives) {
    return { ok: false, error: "invitations en masse éteintes (reglages.mellow.invitations_actives) : OK de Max requis" };
  }
  return { ok: true, ...(await inviterListe(candidats)) };
}

/**
 * 04/12 (Max) : l'invitation d'UNE recrue, dès la création de sa fiche (hub-posteurs, sans attendre). Le cron
 * quotidien inviter_nouveaux reste le filet de sécurité (même liste mellow_candidats : jamais deux invitations).
 */
async function inviterRecrue(corps: Record<string, unknown>) {
  const posterId = posterIdValide(corps.poster_id);
  if (!posterId) return { ok: false, error: "poster_id invalide" };
  const { invitations_actives } = await reglage();
  if (!invitations_actives) {
    const d = decisionInvitationRecrue(posterId, { invitations_actives, pause: false, candidats: [] });
    return { ok: true, invite: false, raison: d.inviter ? null : d.raison };
  }
  const pause = await automationEnPause(supabase);
  let candidats: Candidat[] = [];
  if (!pause) {
    const { data, error } = await supabase.rpc("mellow_candidats");
    if (error) throw new Error(error.message);
    candidats = (data ?? []) as Candidat[];
  }
  const d = decisionInvitationRecrue(posterId, { invitations_actives, pause, candidats });
  if (!d.inviter) {
    if (pause) await bloquer(supabase, { fonction: "mellow", action: "inviter_recrue", poster_id: posterId });
    return { ok: true, invite: false, raison: d.raison };
  }
  const r = await inviterListe([d.candidat]);
  return { ok: r.erreurs.length === 0, invite: r.invites + r.rattaches > 0, ...r, ...(r.erreurs.length ? { error: r.erreurs[0].erreur } : {}) };
}

/**
 * Invitation automatique des nouvelles recrues (profils créés depuis `jours` jours, 7 par défaut, au plus 50 par
 * passage). Tant que reglages.mellow.invitations_actives est faux : aperçu seulement, personne n'est invité, quel que
 * soit le corps de l'appel. Pas de cron pour l'instant (à ajouter le jour où Max allume les invitations).
 */
async function inviterNouveaux(corps: Record<string, unknown>) {
  const jours = Math.min(Math.max(Number(corps.jours ?? 7) || 7, 1), 60);
  const { data, error } = await supabase.rpc("mellow_candidats_recents", { p_jours: jours });
  if (error) throw new Error(error.message);
  const recents = (data ?? []) as Candidat[];
  const candidats = recents.slice(0, 50);
  // 04/12 : lecture seule, pour voir ceux que la fenêtre de `jours` jours laisse de côté (le périmètre ne change pas :
  // les inviter est une décision de Max, par l'action « inviter »).
  const plusAnciens = await candidatsPlusAnciens(recents);
  const actives = (await reglage()).invitations_actives;
  if (!actives || corps.executer === false) {
    return {
      ok: true, apercu: true, invitations_actives: actives, jours, a_inviter: candidats.length, ...plusAnciens,
      exemples: candidats.slice(0, 10).map((c) => ({ poster_id: c.poster_id, pays: c.pays })),
    };
  }
  return { ok: true, jours, ...plusAnciens, ...(await inviterListe(candidats)) };
}

/** Les candidats éligibles (mellow_candidats) créés avant la fenêtre : un compte seulement, personne n'est invité. */
async function candidatsPlusAnciens(recents: Candidat[]): Promise<{ eligibles_plus_anciens: number | null; erreur_plus_anciens?: string }> {
  const { data, error } = await supabase.rpc("mellow_candidats");
  if (error) return { eligibles_plus_anciens: null, erreur_plus_anciens: error.message };
  return { eligibles_plus_anciens: compterPlusAnciens((data ?? []) as Candidat[], recents) };
}

async function inviterListe(candidats: Candidat[]) {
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
      // 05/12 : aussi un 422 muet (le 03/12 : l'adresse du 2e profil du même posteur, invitée quelques secondes avant).
      if (peutEtreAdresseConnue(m)) {
        const trouve = await chercherParEmail(c.email);
        // L'index unique sur freelancer_uuid : une adresse déjà liée à un autre profil n'est pas rattachée une 2e fois.
        const lie = trouve.f ? await lieAutrePosteur(trouve.f.uuid, c.poster_id) : null;
        if (trouve.f && !lie) {
          f = trouve.f;
          rattache = true;
        } else {
          res.erreurs.push({ poster_id: c.poster_id, erreur: lie ? `${m} : adresse déjà liée au profil ${lie}` : m });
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
  return res;
}

/**
 * Appels de détail (infos fiscales, moyens de paiement, blocages, recherche par email) par passage de sync. Mellow
 * accepte ~250 appels par minute (250 ms de pause entre deux) ; la fonction a ~150 s : la garde de temps arrête les
 * appels de détail à SYNC_BUDGET_MS (le reste est reporté au passage suivant, les plus anciens passent d'abord).
 */
const DETAILS_MAX = 400;
const SYNC_BUDGET_MS = 105_000;

interface Suivi {
  poster_id: string;
  email: string | null;
  freelancer_id: number | null;
  freelancer_uuid: string | null;
  inscrit: boolean | null;
  profil_complet: boolean | null;
  moyen_paiement: boolean | null;
  carte: boolean | null;
  blocages: unknown;
  pret: boolean | null;
  pret_at: string | null;
  lu_at: string | null;
  moyens_lu_at: string | null;
}

async function sync() {
  const debut = Date.now();
  const tous: FreelanceMellow[] = [];
  for (let page = 1; page <= 20; page++) {
    const r = await appelBrut<{ items?: FreelanceMellow[]; pagination?: { pages?: number } }>(
      "GET", `/customer/freelancers?size=500&page=${page}`, undefined, coffre);
    tous.push(...(r.items ?? []));
    if (!r.pagination?.pages || page >= r.pagination.pages) break;
  }
  const liste = indexerFreelances(tous);
  // 14/12 : plus de 1 000 suivis → lecture paginée (un .limit(2000) est plafonné à 1 000 et la garde lève).
  const suivis = await lirePosteursMellow<Suivi>(
    "poster_id, email, freelancer_id, freelancer_uuid, inscrit, profil_complet, moyen_paiement, carte, blocages, pret, pret_at, lu_at, moyens_lu_at");
  // Les tâches créées et pas encore réglées : de quoi relire chez Mellow des blocages notés au moment de payer.
  const { data: taches, error: e2 } = await supabase.from("mellow_taches").select("poster_id, tache_uuid")
    .eq("statut", "creee").not("tache_uuid", "is", null).limit(2000);
  if (e2) throw new Error(e2.message);
  const tacheDe = new Map(((taches ?? []) as { poster_id: string; tache_uuid: string }[]).map((t) => [t.poster_id, t.tache_uuid]));

  let maj = 0, complets = 0, cartes = 0, prets = 0, details = 0, reportes = 0, trouves = 0, introuvables = 0, leves = 0;
  const pause = () => new Promise((r) => setTimeout(r, 250));
  const plans = ((suivis ?? []) as Suivi[]).map((m) => {
    const f = trouverFreelance(m, liste);
    const chercher = !f && aChercherParEmail(m);
    return { m, f, chercher };
  });
  const aDetails = (p: { m: Suivi; f: FreelanceMellow | null; chercher: boolean }) => {
    if (p.chercher) return true;
    if (!p.f) return false;
    const inscrit = champsListe(p.f).inscrit === true;
    const a = detailsAFaire(inscrit, p.m);
    return a.fiscal || a.moyens || (inscrit && aDesBlocages(p.m.blocages) && tacheDe.has(p.m.poster_id));
  };
  // Ceux qui demandent des appels d'abord, jamais relus puis les plus anciens ; les autres ensuite (sans appel).
  const avec = prioriserDetails(plans.filter(aDetails).map((p) => ({ ...p, moyens_lu_at: p.m.moyens_lu_at })));
  const sans = plans.filter((p) => p.f && !aDetails(p));

  const ecrire = async (m: Suivi, ligne: Record<string, unknown>, etat: Suivi) => {
    const p = champsPret(etat);
    Object.assign(ligne, p);
    if (p.pret && !m.pret) prets++;
    await supabase.from("mellow_posteurs").update(ligne).eq("poster_id", m.poster_id);
    maj++;
  };

  for (const { m, chercher, f: trouve } of avec) {
    let f = trouve;
    const horsBudget = details >= DETAILS_MAX || Date.now() - debut > SYNC_BUDGET_MS;
    if (horsBudget) {
      reportes++;
      // Reporté : les champs de la liste sont quand même écrits (sans appel), avec les autres à la fin.
      if (f) sans.push({ m, f, chercher: false });
      continue;
    }
    if (chercher) {
      details++;
      try {
        f = normaliserFreelance(await appelBrut<unknown>("GET", `/customer/freelancer-by-email/${encodeURIComponent(String(m.email))}`, undefined, coffre));
      } catch { /* introuvable ou erreur : relu au prochain passage */ }
      await pause();
      if (!f) {
        introuvables++;
        continue;
      }
      trouves++;
    }
    if (!f) continue;
    const maintenant = new Date().toISOString();
    const ligne: Record<string, unknown> = { ...champsListe(f), lu_at: maintenant };
    const etat: Suivi = { ...m, inscrit: ligne.inscrit === true };
    const aFaire = detailsAFaire(etat.inscrit === true, m);
    let passe = false;
    if (aFaire.fiscal) {
      details++;
      passe = true;
      try {
        const t = await appelBrut<{ taxResidenceCountry?: string | null }>("GET", `/customer/freelancers/tax-info/${f.id}`, undefined, coffre);
        if (profilComplet(t)) {
          ligne.profil_complet = etat.profil_complet = true;
          complets++;
        }
      } catch { /* relu au prochain passage */ }
      await pause();
    }
    if (aFaire.moyens) {
      details++;
      passe = true;
      try {
        const p = await appelBrut<MoyensPaiement>("GET", `/customer/freelancers/payout-endpoints?freelancerId=${f.id}`, undefined, coffre);
        const mo = lireMoyens(p);
        Object.assign(ligne, mo);
        etat.carte = mo.carte;
        etat.moyen_paiement = mo.moyen_paiement;
        if (mo.carte) cartes++;
      } catch { /* relu au prochain passage */ }
      await pause();
    }
    // 04/12 : des blocages notés au moment de payer sont relus (lecture seule) ; levés chez Mellow → effacés, quel que
    // soit pret_at (avant, un posteur une fois prêt puis bloqué le restait pour toujours).
    const tache = tacheDe.get(m.poster_id);
    if (etat.inscrit && aDesBlocages(m.blocages) && tache) {
      details++;
      passe = true;
      try {
        const b = await appelBrut<unknown[] | null>(
          "GET", `/customer/freelancers/check-task-requirements?taskUuid=${tache}&freelancerUuid=${f.uuid}`, undefined, coffre);
        if (b == null || (Array.isArray(b) && b.length === 0)) {
          ligne.blocages = etat.blocages = null;
          leves++;
        } else if (Array.isArray(b)) ligne.blocages = etat.blocages = b;
      } catch { /* relu au prochain passage */ }
      await pause();
    }
    // Repère de l'ordre des détails (tour à tour) : posé à chaque passage de détail sur la ligne.
    if (passe) ligne.moyens_lu_at = maintenant;
    await ecrire(m, ligne, etat);
  }
  // Sans appel de détail (ou reportés) : les champs de la liste, par petits lots en parallèle.
  for (let i = 0; i < sans.length; i += 10) {
    await Promise.all(sans.slice(i, i + 10).map(({ m, f }) => {
      const ligne: Record<string, unknown> = { ...champsListe(f!), lu_at: new Date().toISOString() };
      return ecrire(m, ligne, { ...m, inscrit: ligne.inscrit === true });
    }));
  }
  return {
    ok: true, freelances_mellow: tous.length, suivis: suivis?.length ?? 0, maj, nouveaux_complets: complets,
    nouvelles_cartes: cartes, nouveaux_prets: prets, appels_detail: details, reportes,
    trouves_par_email: trouves, introuvables, blocages_leves: leves, duree_ms: Date.now() - debut,
  };
}

const OS_URL = "https://sophia-marketing-orga.vercel.app";
const URL_RUUL = "https://mbikecieskoobeizixig.supabase.co/functions/v1/ruul";

/**
 * 14/12 : toute la table mellow_posteurs (1 288 lignes), page par page sur poster_id.
 * Le plafond PostgREST est de 1 000 lignes : la sync levait « Lecture tronquée » depuis le 11/12.
 */
// deno-lint-ignore no-explicit-any
async function lirePosteursMellow<T extends { poster_id: string }>(colonnes: string, filtrer: (q: any) => any = (q) => q): Promise<T[]> {
  return await lireTout<T>("mellow_posteurs", (curseur, taille) => {
    let q = filtrer(supabase.from("mellow_posteurs").select(colonnes)).order("poster_id").limit(taille);
    if (curseur) q = q.gt("poster_id", curseur.poster_id);
    return q;
  }, { ancre: (l) => l.poster_id });
}

/** Par lots de 200 (la liste d'ids d'un .in() reste courte). */
async function parLots<T>(ids: string[], lire: (lot: string[]) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const tout: T[] = [];
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await lire(ids.slice(i, i + 200));
    if (error) throw new Error(error.message);
    tout.push(...(data ?? []));
  }
  return tout;
}

/** 10/12 : parmi ces posteurs, les nouveaux (1066 : candidature Join, jamais payés ailleurs). Erreur : aucun (textes d'avant). */
async function posteursNouveaux(ids: string[]): Promise<Set<string>> {
  const res = new Set<string>();
  for (let i = 0; i < ids.length; i += 150) {
    const { data, error } = await supabase.rpc("mellow_posteurs_nouveaux", { p_ids: ids.slice(i, i + 150) });
    if (error) {
      console.error("[mellow] mellow_posteurs_nouveaux", error.message);
      return new Set();
    }
    for (const x of (data ?? []) as (string | { mellow_posteurs_nouveaux?: string })[]) {
      const id = typeof x === "string" ? x : x?.mellow_posteurs_nouveaux;
      if (id) res.add(id);
    }
  }
  return res;
}

/** 10/12 : le délai entre deux renvois demandés par un posteur. */
const RENVOI_DELAI_MS = 60 * 60_000;

/**
 * 10/12 (Max, cohorte du 14/12) : le bouton « Resend my Mellow invitation » du dashboard (le posteur connecté), une
 * fois par heure. Réponse : { ok, etat, email? } ; etat = invite | renvoye | deja_inscrit | attendre | equipe | pas_mellow.
 */
async function renvoyerMonInvitation(posterId: string): Promise<Record<string, unknown>> {
  const maintenant = new Date();
  const { data: recent } = await supabase.from("mellow_evenements").select("recu_at").eq("poster_id", posterId)
    .eq("nom", "renvoi_invitation_posteur").gte("recu_at", new Date(maintenant.getTime() - RENVOI_DELAI_MS).toISOString()).limit(1);
  if ((recent ?? []).length) return { ok: true, etat: "attendre" };
  // L'essai est noté d'abord (une empreinte par heure : deux clics en même temps ne partent pas deux fois).
  const empreinte = `renvoi_invitation_posteur:${posterId}:${maintenant.toISOString().slice(0, 13)}`;
  const { error: dejaPris } = await supabase.from("mellow_evenements").insert({
    empreinte, nom: "renvoi_invitation_posteur", poster_id: posterId, corps: {}, resultat: "en_cours",
  });
  if (dejaPris) return /duplicate key/i.test(dejaPris.message) ? { ok: true, etat: "attendre" } : { ok: false, etat: "equipe", error: dejaPris.message };
  const finir = async (r: Record<string, unknown>) => {
    await supabase.from("mellow_evenements").update({
      resultat: String(r.etat ?? "?"), traite_at: new Date().toISOString(), corps: r, erreur: typeof r.error === "string" ? r.error : null,
    }).eq("empreinte", empreinte);
    return r;
  };
  try {
    const [{ data: p }, { data: hub }, { data: m }] = await Promise.all([
      supabase.from("profiles").select("prenom, canal_paie, ruul_jeton").eq("id", posterId).maybeSingle(),
      supabase.from("hub_posteurs").select("pays_code").eq("profile_id", posterId).limit(1).maybeSingle(),
      supabase.from("mellow_posteurs").select("email, invite_at, inscrit, freelancer_uuid, erreur").eq("poster_id", posterId).maybeSingle(),
    ]);
    if (!p || p.canal_paie !== "mellow") return await finir({ ok: false, etat: "pas_mellow" });
    // Pas encore invité : l'invitation (comme à la création de sa fiche).
    if (!m?.invite_at) {
      const r = await inviterRecrue({ poster_id: posterId });
      if (r.ok && (r as { invite?: boolean }).invite) {
        const { data: apres } = await supabase.from("mellow_posteurs").select("email").eq("poster_id", posterId).maybeSingle();
        return await finir({ ok: true, etat: "invite", email: apres?.email ?? null });
      }
      return await finir({ ok: true, etat: "equipe", raison: (r as { raison?: string; error?: string }).raison ?? (r as { error?: string }).error ?? "pas invité" });
    }
    if (m.inscrit) return await finir({ ok: true, etat: "deja_inscrit", email: m.email });
    // Invité : l'état relu chez Mellow (il a pu s'inscrire entre-temps), puis le lien personnel par email.
    const sync = await posterSync({ poster_id: posterId, executer: true }) as Record<string, unknown>;
    if ((sync.apres as { inscrit?: boolean } | undefined)?.inscrit === true) return await finir({ ok: true, etat: "deja_inscrit", email: m.email });
    const lien = (typeof sync.lien_inscription === "string" ? sync.lien_inscription : null) ?? await lienInscription(m.freelancer_uuid);
    if (!lien || !m.email) return await finir({ ok: true, etat: "equipe", raison: "lien d'invitation indisponible" });
    const pays = hub?.pays_code ? String(hub.pays_code).toUpperCase() : null;
    const mail = emailRenvoiInvitation({ prenom: p.prenom ?? null, pays, email: m.email, lien });
    const lienStop = p.ruul_jeton ? `${URL_RUUL}?stop=${p.ruul_jeton}` : OS_URL;
    const rendu = await emailTraduit(posterId, { objet: mail.objet, corps: mail.corps, lienStop }, [p.prenom, m.email, lien]);
    const e = await envoyerSuivi({ to: m.email, objet: rendu.objet, html: rendu.html, texte: rendu.texte, stop: lienStop, tags: ["mellow", "mellow_renvoi_invitation"] });
    if (!e.ok) return await finir({ ok: false, etat: "equipe", error: String(e.erreur ?? "échec de l'envoi") });
    return await finir({ ok: true, etat: "renvoye", email: m.email });
  } catch (x) {
    return await finir({ ok: false, etat: "equipe", error: messageErreur(x) });
  }
}

/**
 * 03/12 (Max) : les relances Mellow, une fois par jour. Seulement canal_paie = 'mellow' (les posteurs Ruul, aux États-Unis,
 * gardent les relances Ruul). Sans executer : l'aperçu (qui, quelle étape, le texte anglais), rien n'est envoyé ni écrit.
 */
async function relances(corps: Record<string, unknown>) {
  const executer = corps.executer === true;
  const maintenant = new Date();
  // 07/12 : chaque email est traduit (quelques secondes) : on s'arrête proprement après 100 s ; le passage suivant
  // (cron toutes les 20 min en journée, 0994) reprend, sans doublon (une relance par jour et par posteur au plus).
  const debut = Date.now();
  // 03/12 (une seule voix) : parcours Mellow allumé (reglages.mellow_parcours, fonction ruul, action « parcours ») : c'est
  // lui qui relance l'étape Mellow (il compte aussi les relances déjà parties d'ici). Rien ne part d'ici.
  const { data: rp } = await supabase.from("reglages").select("valeur").eq("cle", "mellow_parcours").maybeSingle();
  if (rp?.valeur === "on") return { ok: true, ignore: "parcours Mellow allumé (reglages.mellow_parcours) : les relances Mellow partent du parcours" };
  if (executer) {
    if (await bloquer(supabase, { fonction: "mellow", action: "relances" })) return { ok: false, error: PAUSE };
    if (!dansFenetreMellow(maintenant)) return { ok: false, error: "hors de la fenêtre 9 h–20 h (Paris) : rien n'est parti" };
  }
  // 1. Les suivis Mellow invités et pas encore prêts.
  const filtre = Array.isArray(corps.poster_ids) ? corps.poster_ids.map(String) : null;
  const suivis = await lirePosteursMellow<{ poster_id: string }>(
    "poster_id, email, invite_at, inscrit, profil_complet, verifie, contrat_signe, pret, erreur, blocages",
    (q) => { let r = q.not("invite_at", "is", null).eq("pret", false); if (filtre) r = r.in("poster_id", filtre); return r; });
  type Suivi = { poster_id: string; email: string; invite_at: string; inscrit: boolean; profil_complet: boolean; verifie: boolean; contrat_signe: boolean; pret: boolean; erreur: string | null; blocages: unknown };
  const liste = (suivis ?? []) as Suivi[];
  const ids = liste.map((s) => s.poster_id);

  // 2. Le profil (canal de paie, actif, STOP), le pays et les relances déjà faites.
  const [profils, hubs, faites] = await Promise.all([
    parLots<{ id: string; prenom: string | null; canal_paie: string | null; is_active: boolean; relances_stop_at: string | null; ruul_jeton: string | null }>(ids, (lot) =>
      supabase.from("profiles").select("id, prenom, canal_paie, is_active, relances_stop_at, ruul_jeton").in("id", lot)),
    parLots<{ profile_id: string; pays_code: string | null }>(ids, (lot) => supabase.from("hub_posteurs").select("profile_id, pays_code").in("profile_id", lot)),
    parLots<{ poster_id: string; envoye_at: string; canaux: string[] | null }>(ids, (lot) =>
      supabase.from("mellow_relances").select("poster_id, envoye_at, canaux").in("poster_id", lot)),
  ]);
  const profil = new Map(profils.map((p) => [p.id, p]));
  const pays = new Map(hubs.map((h) => [h.profile_id, h.pays_code ? String(h.pays_code).toUpperCase() : null]));
  // 10/12 (Max, cohorte du 14/12) : les nouveaux (cohorte Join, jamais payés ailleurs) ont leur propre texte.
  const nouveaux = await posteursNouveaux(ids);
  const historique = new Map<string, { n: number; derniere: string | null }>();
  for (const f of faites) {
    const h = historique.get(f.poster_id) ?? { n: 0, derniere: null };
    // Une relance compte quand elle est partie (canal email) ; la dernière tentative compte pour « une par jour ».
    if ((f.canaux ?? []).includes("email")) h.n++;
    if (!h.derniere || f.envoye_at > h.derniere) h.derniere = f.envoye_at;
    historique.set(f.poster_id, h);
  }

  const bilan = { suivis: liste.length, a_relancer: 0, envoyees: 0, ignores: {} as Record<string, number>, erreurs: [] as { poster_id: string; erreur: string }[],
    apercu: [] as { poster_id: string; etape: string; numero: number; objet: string; corps: string }[] };
  for (const s of liste) {
    const p = profil.get(s.poster_id);
    const h = historique.get(s.poster_id) ?? { n: 0, derniere: null };
    const e: EtatRelanceMellow = {
      ...s, poster_id: s.poster_id, prenom: p?.prenom ?? null, canal_paie: p?.canal_paie ?? null, actif: p?.is_active === true,
      bloque: !!p?.relances_stop_at, pays: pays.get(s.poster_id) ?? null, relances: h.n, derniere_at: h.derniere,
    };
    let d = decisionRelanceMellow(e, maintenant);
    // « Ne plus contacter » (arrêt, STOP par un autre canal) : lu seulement pour ceux qu'on relancerait.
    if (d.envoyer) {
      const { data: stop } = await supabase.rpc("ne_plus_contacter_bloque", { p_poster: s.poster_id });
      if (stop === true) d = { envoyer: false, raison: "STOP / ne plus contacter", etape: d.etape };
    }
    if (d.envoyer && adresseDeConnexion(s.email)) d = { envoyer: false, raison: "adresse de connexion @sophia.com", etape: d.etape };
    if (!d.envoyer) {
      bilan.ignores[d.raison] = (bilan.ignores[d.raison] ?? 0) + 1;
      continue;
    }
    bilan.a_relancer++;
    if (executer && Date.now() - debut > 100_000) {
      bilan.ignores["temps écoulé : au prochain passage"] = (bilan.ignores["temps écoulé : au prochain passage"] ?? 0) + 1;
      continue;
    }
    // 07/12 (Max : « pas de relances inutiles ») : la synchro générale ne passe qu'une fois par heure ; juste avant
    // l'email, l'état est relu chez Mellow pour ce posteur (comme poster_sync). Déjà prêt ou plus loin : rien ne part.
    // Relecture impossible : rien ne part non plus (relancé au passage suivant), jamais sur un état peut-être périmé.
    if (executer) {
      const frais = await etatFraisRelance(s.poster_id);
      if (!frais) {
        bilan.ignores["statut Mellow pas relu : au prochain passage"] = (bilan.ignores["statut Mellow pas relu : au prochain passage"] ?? 0) + 1;
        continue;
      }
      Object.assign(e, frais);
      const d2 = decisionRelanceMellow(e, maintenant);
      if (!d2.envoyer || d2.etape !== d.etape) {
        const raison = d2.envoyer ? "étape avancée depuis la synchro : pas de relance aujourd'hui" : `relu chez Mellow : ${d2.raison}`;
        bilan.ignores[raison] = (bilan.ignores[raison] ?? 0) + 1;
        continue;
      }
    }
    const mail = nouveaux.has(s.poster_id)
      ? emailMellowNouveau({ prenom: e.prenom, pays: e.pays, email: s.email, etape: d.etape, prochaine: texteEtapeMellow(e, e.pays) })
      : emailRelanceMellow(e, d.numero);
    if (!executer) {
      if (bilan.apercu.length < 10) bilan.apercu.push({ poster_id: s.poster_id, etape: d.etape, numero: d.numero, ...mail });
      continue;
    }
    const lienStop = p?.ruul_jeton ? `${URL_RUUL}?stop=${p.ruul_jeton}` : OS_URL;
    let erreur: string | null = null;
    try {
      const rendu = await emailTraduit(s.poster_id, { objet: mail.objet, corps: mail.corps, lienStop }, [e.prenom, s.email]);
      const r = await envoyerSuivi({ to: s.email, objet: rendu.objet, html: rendu.html, texte: rendu.texte, stop: lienStop, tags: ["mellow", "mellow_relance"] });
      if (!r.ok) erreur = String(r.erreur ?? "échec");
    } catch (x) {
      erreur = messageErreur(x);
    }
    await supabase.from("mellow_relances").insert({ poster_id: s.poster_id, numero: d.numero, etape: d.etape, canaux: erreur ? [] : ["email"], erreur });
    if (erreur) bilan.erreurs.push({ poster_id: s.poster_id, erreur });
    else bilan.envoyees++;
  }
  return { ok: true, simulation: !executer, ...bilan };
}

/**
 * 03/12 (Max) : un email d'annonce, une fois, à chaque posteur invité sur Mellow (hors US, actif, sans STOP), dans sa
 * langue. { cle, objet, corps ({prenom}), poster_ids?, limite? (120), executer? }. Sans executer : l'aperçu (combien,
 * le texte anglais). Chaque envoi est noté dans mellow_evenements (empreinte « annonce:cle:poster ») : jamais deux fois.
 */
/**
 * 04/12 : nouvelle invitation Mellow à une autre adresse (Mellow refuse les adresses Outlook / Hotmail à l'inscription).
 * Corps : { poster_id, email, executer? }. Sans executer : aperçu seulement. L'ancienne adresse est gardée dans
 * mellow_evenements (nom « reinvitation »).
 * 05/12 : l'adresse est refusée d'avance si Mellow la refuse à l'inscription (« + » / « - » avant le @, Outlook / Hotmail /
 * Live / MSN). L'aperçu cherche l'adresse chez Mellow (lecture seule) : existe_chez_mellow, deja_lie_a (autre profil).
 * Une adresse déjà dans l'équipe Mellow et liée à personne est rattachée (nom « rattachement ») au lieu d'une invitation
 * que Mellow refuserait (422) ; liée à un autre profil : refusée (index unique, décision humaine).
 */
async function reinviter(corps: Record<string, unknown>) {
  const posterId = String(corps.poster_id ?? "").trim();
  const email = String(corps.email ?? "").trim().toLowerCase();
  if (!/^[0-9a-f-]{36}$/.test(posterId)) return { ok: false, error: "poster_id invalide" };
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) return { ok: false, error: "email invalide" };
  if (emailRefuseParMellow(email)) return { ok: false, error: "adresse refusée par Mellow à l'inscription (« + » ou « - » avant le @, Outlook / Hotmail / Live / MSN)" };
  const { data: avant, error } = await supabase.from("mellow_posteurs").select("email, freelancer_uuid, inscrit").eq("poster_id", posterId).maybeSingle();
  if (error) throw new Error(error.message);
  if (avant?.inscrit) return { ok: false, error: "déjà inscrit chez Mellow : rien à réinviter" };
  if (avant?.email === email) return { ok: false, error: "même adresse que l'invitation actuelle" };
  const trouve = await chercherParEmail(email);
  const lie = trouve.f ? await lieAutrePosteur(trouve.f.uuid, posterId) : null;
  const existe = trouve.f ? { freelancer_id: trouve.f.id, freelancer_uuid: trouve.f.uuid, ...champsListe(trouve.f) } : null;
  if (corps.executer !== true) {
    return { ok: true, apercu: true, ancienne: avant?.email ?? null, nouvelle: email, existe_chez_mellow: existe, deja_lie_a: lie, lecture: trouve.erreur ?? null };
  }
  if (lie) return { ok: false, error: `adresse déjà liée chez Mellow au profil ${lie} : décision humaine`, deja_lie_a: lie };
  let f: { uuid?: string; freelancerId?: number; id?: number };
  let rattache = false;
  if (trouve.f) {
    f = trouve.f;
    rattache = true;
  } else {
    try {
      f = await appelBrut("POST", "/customer/freelancers", { email, sendEmail: true, inEnglish: true }, coffre);
    } catch (e) {
      return { ok: false, error: messageErreur(e) };
    }
  }
  await supabase.from("mellow_evenements").insert({
    empreinte: `${rattache ? "rattachement" : "reinvitation"}:${posterId}:${email}`, nom: rattache ? "rattachement" : "reinvitation", poster_id: posterId,
    corps: { ancienne: avant?.email ?? null, ancien_uuid: avant?.freelancer_uuid ?? null, nouvelle: email }, resultat: rattache ? "rattache" : "envoye",
  });
  const { error: e2 } = await supabase.from("mellow_posteurs").upsert({
    poster_id: posterId, email, invite_at: new Date().toISOString(), freelancer_uuid: f.uuid ?? null,
    freelancer_id: f.freelancerId ?? f.id ?? null, erreur: null, ...(rattache && trouve.f ? champsListe(trouve.f) : {}),
  }, { onConflict: "poster_id" });
  if (e2) throw new Error(e2.message);
  const inscrit = rattache && trouve.f ? champsListe(trouve.f).inscrit === true : false;
  return {
    ok: true, nouvelle: email, freelancer_uuid: f.uuid ?? null, rattache, invitation_envoyee: !rattache, inscrit,
    lien_inscription: inscrit ? null : await lienInscription(f.uuid),
  };
}

/**
 * 05/12 : le lien d'inscription de l'invitation (doc Mellow, « Building the registration link manually ») : le même que
 * celui de l'email d'invitation, à redonner au posteur qui ne trouve pas l'email (Mellow refuse une 2e invitation à la
 * même adresse). null sans l'identifiant de la société (reglages.mellow.company_id) ou sans uuid.
 */
async function lienInscription(uuid: string | null | undefined): Promise<string | null> {
  if (!uuid) return null;
  const { data: r } = await supabase.from("reglages").select("valeur").eq("cle", "mellow").maybeSingle();
  const company = (r?.valeur as Record<string, unknown> | null)?.company_id;
  if (typeof company !== "number" && typeof company !== "string") return null;
  return `https://my.mellow.io/registration/invite?utm_source=company_invite&utm_medium=invite&invite_from=${encodeURIComponent(String(company))}&hashtoken=${encodeURIComponent(uuid)}&type=freelancer-registration`;
}

/** 05/12 : un freelance de notre équipe Mellow par son adresse (lecture seule) ; null s'il n'y est pas (ou erreur, rendue). */
async function chercherParEmail(email: string): Promise<{ f: FreelanceMellow | null; erreur?: string }> {
  try {
    return { f: normaliserFreelance(await appelBrut<unknown>("GET", `/customer/freelancer-by-email/${encodeURIComponent(email)}`, undefined, coffre)) };
  } catch (e) {
    const m = messageErreur(e);
    // Pas dans l'équipe : Mellow répond 404 ou 422 (« not found »). Le reste est rendu tel quel.
    return { f: null, ...(/HTTP 40[04]|HTTP 422|not found/i.test(m) ? {} : { erreur: m }) };
  }
}

/** 05/12 : le profil (autre que posterId) déjà lié à ce freelance Mellow (index unique sur freelancer_uuid). */
async function lieAutrePosteur(uuid: string, posterId: string): Promise<string | null> {
  const { data } = await supabase.from("mellow_posteurs").select("poster_id").eq("freelancer_uuid", uuid).neq("poster_id", posterId).limit(1).maybeSingle();
  return (data?.poster_id as string | undefined) ?? null;
}

/**
 * 05/12 (support, actions) : la synchro d'UN posteur, comme « sync » le fait pour tous : le freelance lu chez Mellow par
 * l'adresse invitée, puis (inscrit) ses infos fiscales et ses moyens de paiement, et « prêt ». Sans executer : ce qui
 * serait écrit, rien n'est écrit. Un freelance déjà lié à un autre profil n'est jamais écrit sur celui-ci.
 */
async function posterSync(corps: Record<string, unknown>) {
  const posterId = posterIdValide(corps.poster_id);
  if (!posterId) return { ok: false, error: "poster_id invalide" };
  const { data: m, error } = await supabase.from("mellow_posteurs")
    .select("poster_id, email, freelancer_id, freelancer_uuid, inscrit, profil_complet, moyen_paiement, carte, blocages, pret, pret_at, lu_at, moyens_lu_at")
    .eq("poster_id", posterId).maybeSingle();
  if (error) throw new Error(error.message);
  if (!m) return { ok: true, trouve: false, raison: "aucune ligne mellow_posteurs (jamais invité)" };
  const suivi = m as Suivi;
  if (!suivi.email) return { ok: true, trouve: false, raison: "aucune adresse invitée" };
  const { f, erreur } = await chercherParEmail(suivi.email);
  if (!f) return { ok: !erreur, trouve: false, email: suivi.email, ...(erreur ? { error: erreur } : { raison: "adresse absente de l'équipe Mellow" }) };
  const lie = await lieAutrePosteur(f.uuid, posterId);
  if (lie) return { ok: false, trouve: true, error: `freelance déjà lié au profil ${lie} : rien n'est écrit`, deja_lie_a: lie };
  const maintenant = new Date().toISOString();
  const ligne: Record<string, unknown> = { ...champsListe(f), lu_at: maintenant };
  const etat: Suivi = { ...suivi, inscrit: ligne.inscrit === true };
  if (etat.inscrit) {
    try {
      const t = await appelBrut<{ taxResidenceCountry?: string | null }>("GET", `/customer/freelancers/tax-info/${f.id}`, undefined, coffre);
      ligne.profil_complet = etat.profil_complet = profilComplet(t);
    } catch { /* relu au prochain passage */ }
    try {
      const mo = lireMoyens(await appelBrut<MoyensPaiement>("GET", `/customer/freelancers/payout-endpoints?freelancerId=${f.id}`, undefined, coffre));
      Object.assign(ligne, mo);
      etat.carte = mo.carte;
      etat.moyen_paiement = mo.moyen_paiement;
    } catch { /* relu au prochain passage */ }
    ligne.moyens_lu_at = maintenant;
  }
  Object.assign(ligne, champsPret(etat));
  const avant = { inscrit: suivi.inscrit, profil_complet: suivi.profil_complet, moyen_paiement: suivi.moyen_paiement, pret: suivi.pret };
  // Pas encore inscrit : le lien de l'invitation, à redonner au posteur (lecture seule).
  const lien_inscription = etat.inscrit ? null : await lienInscription(f.uuid);
  if (corps.executer !== true) return { ok: true, trouve: true, simulation: true, email: suivi.email, avant, apres: ligne, lien_inscription };
  const { error: e2 } = await supabase.from("mellow_posteurs").update(ligne).eq("poster_id", posterId);
  if (e2) throw new Error(e2.message);
  return { ok: true, trouve: true, simulation: false, email: suivi.email, avant, apres: ligne, lien_inscription };
}

/**
 * 07/12 : l'état Mellow d'un posteur relu à l'instant (poster_sync, écrit dans mellow_posteurs), pour la relance.
 * null si la relecture échoue ou si le freelance est lié à un autre profil : la relance attend. Absent de l'équipe
 * Mellow (pas encore inscrit, réponse claire de Mellow) : rien de plus frais à lire, l'état noté reste valable ({}).
 */
async function etatFraisRelance(posterId: string): Promise<Partial<EtatRelanceMellow> | null> {
  try {
    const r = await posterSync({ poster_id: posterId, executer: true }) as { ok?: boolean; trouve?: boolean; apres?: Record<string, unknown> };
    if (r.ok && r.trouve === false) return {};
    if (!r.ok || !r.trouve || !r.apres) return null;
    const a = r.apres;
    return {
      inscrit: a.inscrit === true, profil_complet: a.profil_complet === true, pret: a.pret === true,
      ...(typeof a.verifie === "boolean" ? { verifie: a.verifie } : {}),
      ...(typeof a.contrat_signe === "boolean" ? { contrat_signe: a.contrat_signe } : {}),
      ...(typeof a.carte === "boolean" ? { carte: a.carte } : {}),
      ...(typeof a.moyen_paiement === "boolean" ? { moyen_paiement: a.moyen_paiement } : {}),
    };
  } catch {
    return null;
  }
}

async function annonce(corps: Record<string, unknown>) {
  const cle = String(corps.cle ?? "").trim();
  const objet = String(corps.objet ?? "").trim();
  const texte = String(corps.corps ?? "").trim();
  if (!/^[a-z0-9_:-]{3,60}$/i.test(cle) || !objet || !texte) return { ok: false, error: "cle, objet et corps requis" };
  const executer = corps.executer === true;
  const limite = Math.min(Math.max(Number(corps.limite ?? 120) || 120, 1), 200);
  const filtreIds = Array.isArray(corps.poster_ids) ? corps.poster_ids.map(String) : null;
  const suivis = await lirePosteursMellow<{ poster_id: string; email: string }>("poster_id, email",
    (q) => { let r = q.not("invite_at", "is", null); if (filtreIds) r = r.in("poster_id", filtreIds); return r; });
  const liste = (suivis ?? []) as { poster_id: string; email: string }[];
  const ids = liste.map((s) => s.poster_id);
  const [profils, hubs, faits] = await Promise.all([
    parLots<{ id: string; prenom: string | null; canal_paie: string | null; is_active: boolean; relances_stop_at: string | null; ruul_jeton: string | null }>(ids, (lot) =>
      supabase.from("profiles").select("id, prenom, canal_paie, is_active, relances_stop_at, ruul_jeton").in("id", lot)),
    parLots<{ profile_id: string; pays_code: string | null }>(ids, (lot) => supabase.from("hub_posteurs").select("profile_id, pays_code").in("profile_id", lot)),
    parLots<{ empreinte: string }>(ids.map((id) => `annonce:${cle}:${id}`), (lot) =>
      supabase.from("mellow_evenements").select("empreinte").in("empreinte", lot)),
  ]);
  const profil = new Map(profils.map((p) => [p.id, p]));
  const pays = new Map(hubs.map((h) => [h.profile_id, String(h.pays_code ?? "").toUpperCase()]));
  const deja = new Set(faits.map((f) => f.empreinte));
  const bilan = { invites: liste.length, a_envoyer: 0, envoyes: 0, ignores: {} as Record<string, number>, erreurs: [] as { poster_id: string; erreur: string }[] };
  const ignorer = (r: string) => (bilan.ignores[r] = (bilan.ignores[r] ?? 0) + 1);
  const retenus: { poster_id: string; email: string; prenom: string | null; jeton: string | null }[] = [];
  for (const s of liste) {
    const p = profil.get(s.poster_id);
    if (deja.has(`annonce:${cle}:${s.poster_id}`)) { ignorer("déjà envoyé"); continue; }
    if (!p?.is_active) { ignorer("inactif"); continue; }
    // 04/12 : un posteur qui a demandé l'arrêt (relances_stop_at) ne reçoit plus d'annonce.
    if (p.relances_stop_at) { ignorer("arrêt demandé"); continue; }
    if (!["ruul", "mellow"].includes(String(p.canal_paie))) { ignorer("autre canal de paie"); continue; }
    if (pays.get(s.poster_id) === "US") { ignorer("US (reste sur Ruul)"); continue; }
    if (!s.email || adresseDeConnexion(s.email)) { ignorer("pas d'adresse perso"); continue; }
    retenus.push({ poster_id: s.poster_id, email: s.email, prenom: p.prenom, jeton: p.ruul_jeton });
  }
  bilan.a_envoyer = retenus.length;
  if (!executer) return { ok: true, simulation: true, ...bilan, objet, corps: texte };
  if (await bloquer(supabase, { fonction: "mellow", action: "annonce" })) return { ok: false, error: PAUSE };
  for (const r of retenus.slice(0, limite)) {
    const { data: stop } = await supabase.rpc("ne_plus_contacter_bloque", { p_poster: r.poster_id });
    if (stop === true) { ignorer("STOP / ne plus contacter"); continue; }
    const prenom = (r.prenom ?? "").trim() || "there";
    const lienStop = r.jeton ? `${URL_RUUL}?stop=${r.jeton}` : OS_URL;
    let erreur: string | null = null;
    try {
      const rendu = await emailTraduit(r.poster_id, { objet, corps: texte.replace(/\{prenom\}/g, prenom), lienStop }, [r.prenom, r.email]);
      const e = await envoyerSuivi({ to: r.email, objet: rendu.objet, html: rendu.html, texte: rendu.texte, stop: lienStop, tags: ["mellow", "mellow_annonce"] });
      if (!e.ok) erreur = String(e.erreur ?? "échec");
    } catch (x) {
      erreur = messageErreur(x);
    }
    if (erreur) {
      bilan.erreurs.push({ poster_id: r.poster_id, erreur });
      continue;
    }
    await supabase.from("mellow_evenements").insert({
      empreinte: `annonce:${cle}:${r.poster_id}`, nom: "annonce_email", action: cle, poster_id: r.poster_id,
      resultat: "envoye", recu_at: new Date().toISOString(), traite_at: new Date().toISOString(), corps: { objet },
    });
    bilan.envoyes++;
  }
  return { ok: true, simulation: false, ...bilan, restant: Math.max(retenus.length - limite, 0) };
}

/** L'email dans la langue du posteur (pays de son compte, sinon de sa candidature), comme les emails Ruul. */
async function emailTraduit(posterId: string, e: { objet: string; corps: string; lienStop: string }, secrets: (string | null | undefined)[]) {
  const { data } = await supabase.rpc("email_langue_poster", { p_poster: posterId });
  const langue = normaliserLangue(typeof data === "string" ? data : "en");
  if (!langueTraduite(langue)) return { objet: e.objet, ...rendreEmailRuul({ ...e, titre: "Vik Studios" }) };
  const s = secrets.filter((x): x is string => typeof x === "string" && !!x);
  const [{ champs: t }, { champs: pied }] = await Promise.all([
    traduireChamps(supabase, langue, { objet: e.objet, corps: e.corps }, s),
    traduireChamps(supabase, langue, { ...PIED_EN }),
  ]);
  const r = rendreEmailRuul({ ...e, titre: "Vik Studios", objet: t.objet, corps: t.corps, langue, pied, aideDansTexte: aideDejaDite(e.corps) });
  return { objet: t.objet, ...r };
}

Deno.serve(async (request) => {
  // 10/12 : le posteur connecté (bouton « Resend my Mellow invitation ») : son invitation seulement, rien d'autre.
  if (request.method === "POST") {
    let action: unknown = null;
    try {
      action = (JSON.parse(await request.clone().text()) as { action?: unknown })?.action;
    } catch { /* lu plus bas */ }
    if (action === "renvoyer_mon_invitation") {
      const acces = await assertRole(request, ["poster", "admin"]);
      if (acces instanceof Response) return acces;
      if (acces.userId === "cron" || !/^[0-9a-f-]{36}$/i.test(acces.userId)) return json({ ok: false, error: "posteur connecté seulement" }, 400);
      try {
        return json(await renvoyerMonInvitation(acces.userId));
      } catch (e) {
        console.error("[mellow] renvoyer_mon_invitation", messageErreur(e));
        return json({ ok: false, etat: "equipe" }, 500);
      }
    }
  }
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
      // 08/12 : lecture seule d'une tâche déjà créée (son statut chez Mellow), pour ne jamais payer deux fois.
      // Plusieurs chemins essayés (non documentés) : rien n'est écrit, ni chez Mellow ni en base.
      case "lire_tache": {
        const uuid = String(corps.uuid ?? "").trim();
        if (!/^[0-9a-f-]{36}$/i.test(uuid)) return json({ ok: false, error: "uuid invalide" }, 400);
        const essais: Record<string, unknown> = {};
        for (const chemin of [`/customer/tasks/${uuid}`, `/customer/tasks?uuid=${uuid}`, `/customer/tasks/view?uuid=${uuid}`]) {
          const r = await lire<unknown>(chemin);
          essais[chemin.replace(uuid, "{uuid}")] = r.ok ? r.data : { erreur: r.error };
        }
        return json({ ok: true, essais });
      }
      // 08/12 : rapprochement des tâches Mellow et de nos lignes (lecture seule) : payées des deux côtés, inconnues.
      case "etat_taches":
        return json(await etatTaches());
      case "reinviter":
        return json(await reinviter(corps));
      case "poster_sync":
        return json(await posterSync(corps));
      case "annonce":
        return json(await annonce(corps));
      case "inviter":
        return json(await inviter(corps));
      case "inviter_nouveaux":
        return json(await inviterNouveaux(corps));
      case "inviter_recrue":
        return json(await inviterRecrue(corps));
      case "sync":
        return json(await sync());
      case "relances":
        return json(await relances(corps));
      case "payer": {
        const exclure = new Set(Array.isArray(corps.exclure) ? corps.exclure.map(String) : []);
        return json(await payerLot({
          cles: Array.isArray(corps.cles) ? corps.cles.map(String) : null, exclure, executer: corps.executer === true,
        }));
      }
      // 08/12 : passage automatique (cron mellow-paie-auto), éteint tant que reglages.mellow.paie_auto n'est pas true.
      // `apercu: true` : ce qu'il paierait, sans rien écrire ni payer (interrupteur ignoré).
      case "payer_auto":
        return json(await payerAuto(corps.apercu === true));
      // 03/12 : vérifie que la session tient sans code SMS (jamais de /login ici).
      case "tester_renouvellement": return json(await testerRenouvellement(coffre));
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
