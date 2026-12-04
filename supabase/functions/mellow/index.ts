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
 *   POST { action: "inviter_nouveaux", jours?, executer? }   cron (plus tard) : invite les candidats créés depuis
 *       `jours` jours (7). Tant que reglages.mellow.invitations_actives est faux : aperçu seulement, personne n'est invité.
 *   POST { action: "sync" }   cron : relit la liste des freelances Mellow (500 par page) → mellow_posteurs
 *       (inscrit, vérifié, email / téléphone confirmés), et pour les inscrits, ce qui manque encore : infos fiscales
 *       (profil_complet) et moyens de paiement (carte, moyen_paiement), 150 appels de détail au plus par passage.
 *       Calcule pret (inscrit + profil complet + moyen de paiement + pas de blocage) et pret_at (première fois).
 *
 *   POST { action: "payer", cles?, executer? }   admin, après l'OK de Max : règle les lignes mellow_taches « a_creer » ou
 *       « creee » (ou seulement celles de cles). Sans executer : aperçu (qui, combien) sans rien créer chez Mellow.
 *       Le solde est contrôlé avant : un lot plus gros que le solde n'est pas lancé.
 *   POST { action: "relances", executer?, poster_ids? }   cron (une fois par jour, pas encore planifié) : un email aux
 *       posteurs Mellow (canal_paie = 'mellow') invités et pas encore prêts, avec l'étape qui leur manque
 *       (parcours_mellow.ts) : une par jour au plus, 7 au plus, jamais à qui est en STOP / ne plus contacter. Sans
 *       executer : aperçu seulement (rien n'est envoyé ni écrit, pas de traduction). Les posteurs Ruul (US) gardent
 *       leurs relances Ruul (fonction ruul), qui ne visent que canal_paie = 'ruul'.
 *       03/12 : quand le parcours Mellow est allumé (reglages.mellow_parcours = "on" ; fonction ruul, action « parcours »,
 *       0930), cette action ne fait plus rien : le parcours relance l'étape Mellow (une seule voix par posteur).
 *
 *   POST { action: "annonce", cle, objet, corps, poster_ids?, limite?, executer? }   admin : un email d'annonce, une fois,
 *       à chaque invité Mellow (hors US, actif, sans STOP), traduit dans sa langue. Sans executer : aperçu.
 *
 * Les identifiants (MELLOW_USERNAME, MELLOW_PASSWORD) et le jeton ne sortent jamais d'ici.
 */
import { ErreurMellow } from "../_shared/mellow_api.ts";
import { deviseSolde, type LigneTache, payerLignes } from "../_shared/mellow_paie.ts";
import { appelMellow as appelBrut, type CoffreMellow, connecterMellow, testerRenouvellement } from "../_shared/mellow_api.ts";
import {
  champsListe, champsPret, detailsAFaire, type FreelanceMellow, lireMoyens, type MoyensPaiement, profilComplet,
} from "../_shared/mellow_suivi.ts";
import { assertAuthorised, json, messageErreur, serviceClient } from "../_shared/supabase.ts";
import { dansFenetreMellow, decisionRelanceMellow, emailRelanceMellow, type EtatRelanceMellow } from "../_shared/parcours_mellow.ts";
import { aideDejaDite, PIED_EN, rendreEmailRuul } from "../_shared/ruul.ts";
import { envoyerSuivi } from "../_shared/emails.ts";
import { adresseDeConnexion } from "../_shared/ruul_adresses.ts";
import { langueTraduite, normaliserLangue, traduireChamps } from "../_shared/traduction_email.ts";
import { bloquer, PAUSE } from "../_shared/pause.ts";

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
 * Invitation automatique des nouvelles recrues (profils créés depuis `jours` jours, 7 par défaut, au plus 50 par
 * passage). Tant que reglages.mellow.invitations_actives est faux : aperçu seulement, personne n'est invité, quel que
 * soit le corps de l'appel. Pas de cron pour l'instant (à ajouter le jour où Max allume les invitations).
 */
async function inviterNouveaux(corps: Record<string, unknown>) {
  const jours = Math.min(Math.max(Number(corps.jours ?? 7) || 7, 1), 60);
  const { data, error } = await supabase.rpc("mellow_candidats_recents", { p_jours: jours });
  if (error) throw new Error(error.message);
  const candidats = ((data ?? []) as Candidat[]).slice(0, 50);
  const actives = (await reglage()).invitations_actives;
  if (!actives || corps.executer === false) {
    return {
      ok: true, apercu: true, invitations_actives: actives, jours, a_inviter: candidats.length,
      exemples: candidats.slice(0, 10).map((c) => ({ poster_id: c.poster_id, pays: c.pays })),
    };
  }
  return { ok: true, jours, ...(await inviterListe(candidats)) };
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
  return res;
}

/** Appels de détail (infos fiscales, moyens de paiement) par passage de sync : ~250 par minute chez Mellow. */
const DETAILS_MAX = 150;

async function sync() {
  const tous: FreelanceMellow[] = [];
  for (let page = 1; page <= 20; page++) {
    const r = await appelBrut<{ items?: FreelanceMellow[]; pagination?: { pages?: number } }>(
      "GET", `/customer/freelancers?size=500&page=${page}`, undefined, coffre);
    tous.push(...(r.items ?? []));
    if (!r.pagination?.pages || page >= r.pagination.pages) break;
  }
  const parEmail = new Map(tous.map((f) => [String(f.email).toLowerCase(), f]));
  const { data: suivis, error } = await supabase.from("mellow_posteurs")
    .select("poster_id, email, profil_complet, moyen_paiement, carte, blocages, pret, pret_at").limit(999);
  if (error) throw new Error(error.message);
  let maj = 0, complets = 0, cartes = 0, prets = 0, details = 0, reportes = 0;
  for (const m of suivis ?? []) {
    const f = parEmail.get(String(m.email).toLowerCase());
    if (!f) continue;
    const ligne: Record<string, unknown> = { ...champsListe(f), lu_at: new Date().toISOString() };
    const etat = { ...m, inscrit: ligne.inscrit === true };
    const aFaire = detailsAFaire(etat.inscrit, m);
    if ((aFaire.fiscal || aFaire.moyens) && details >= DETAILS_MAX) reportes++;
    else {
      if (aFaire.fiscal) {
        details++;
        try {
          const t = await appelBrut<{ taxResidenceCountry?: string | null }>("GET", `/customer/freelancers/tax-info/${f.id}`, undefined, coffre);
          if (profilComplet(t)) {
            ligne.profil_complet = etat.profil_complet = true;
            complets++;
          }
        } catch { /* relu au prochain passage */ }
        await new Promise((r) => setTimeout(r, 250));
      }
      if (aFaire.moyens) {
        details++;
        try {
          const p = await appelBrut<MoyensPaiement>("GET", `/customer/freelancers/payout-endpoints?freelancerId=${f.id}`, undefined, coffre);
          const mo = lireMoyens(p);
          Object.assign(ligne, mo, { moyens_lu_at: new Date().toISOString() });
          etat.carte = mo.carte;
          etat.moyen_paiement = mo.moyen_paiement;
          if (mo.carte) cartes++;
        } catch { /* relu au prochain passage */ }
        await new Promise((r) => setTimeout(r, 250));
      }
    }
    const p = champsPret(etat);
    Object.assign(ligne, p);
    if (p.pret && !m.pret) prets++;
    await supabase.from("mellow_posteurs").update(ligne).eq("poster_id", m.poster_id);
    maj++;
  }
  return {
    ok: true, freelances_mellow: tous.length, suivis: suivis?.length ?? 0, maj, nouveaux_complets: complets,
    nouvelles_cartes: cartes, nouveaux_prets: prets, appels_detail: details, reportes,
  };
}

const OS_URL = "https://sophia-marketing-orga.vercel.app";
const URL_RUUL = "https://mbikecieskoobeizixig.supabase.co/functions/v1/ruul";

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

/**
 * 03/12 (Max) : les relances Mellow, une fois par jour. Seulement canal_paie = 'mellow' (les posteurs Ruul, aux États-Unis,
 * gardent les relances Ruul). Sans executer : l'aperçu (qui, quelle étape, le texte anglais), rien n'est envoyé ni écrit.
 */
async function relances(corps: Record<string, unknown>) {
  const executer = corps.executer === true;
  const maintenant = new Date();
  // 03/12 (une seule voix) : parcours Mellow allumé (reglages.mellow_parcours, fonction ruul, action « parcours ») : c'est
  // lui qui relance l'étape Mellow (il compte aussi les relances déjà parties d'ici). Rien ne part d'ici.
  const { data: rp } = await supabase.from("reglages").select("valeur").eq("cle", "mellow_parcours").maybeSingle();
  if (rp?.valeur === "on") return { ok: true, ignore: "parcours Mellow allumé (reglages.mellow_parcours) : les relances Mellow partent du parcours" };
  if (executer) {
    if (await bloquer(supabase, { fonction: "mellow", action: "relances" })) return { ok: false, error: PAUSE };
    if (!dansFenetreMellow(maintenant)) return { ok: false, error: "hors de la fenêtre 9 h–20 h (Paris) : rien n'est parti" };
  }
  // 1. Les suivis Mellow invités et pas encore prêts.
  let q = supabase.from("mellow_posteurs")
    .select("poster_id, email, invite_at, inscrit, profil_complet, verifie, contrat_signe, pret, erreur")
    .not("invite_at", "is", null).eq("pret", false);
  const filtre = Array.isArray(corps.poster_ids) ? corps.poster_ids.map(String) : null;
  if (filtre) q = q.in("poster_id", filtre);
  const { data: suivis, error } = await q;
  if (error) throw new Error(error.message);
  type Suivi = { poster_id: string; email: string; invite_at: string; inscrit: boolean; profil_complet: boolean; verifie: boolean; contrat_signe: boolean; pret: boolean; erreur: string | null };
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
    const mail = emailRelanceMellow(e, d.numero);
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
 */
async function reinviter(corps: Record<string, unknown>) {
  const posterId = String(corps.poster_id ?? "").trim();
  const email = String(corps.email ?? "").trim().toLowerCase();
  if (!/^[0-9a-f-]{36}$/.test(posterId)) return { ok: false, error: "poster_id invalide" };
  if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)) return { ok: false, error: "email invalide" };
  const { data: avant, error } = await supabase.from("mellow_posteurs").select("email, freelancer_uuid, inscrit").eq("poster_id", posterId).maybeSingle();
  if (error) throw new Error(error.message);
  if (avant?.inscrit) return { ok: false, error: "déjà inscrit chez Mellow : rien à réinviter" };
  if (avant?.email === email) return { ok: false, error: "même adresse que l'invitation actuelle" };
  if (corps.executer !== true) return { ok: true, apercu: true, ancienne: avant?.email ?? null, nouvelle: email };
  let f: { uuid?: string; freelancerId?: number; id?: number };
  try {
    f = await appelBrut("POST", "/customer/freelancers", { email, sendEmail: true, inEnglish: true }, coffre);
  } catch (e) {
    return { ok: false, error: messageErreur(e) };
  }
  await supabase.from("mellow_evenements").insert({
    empreinte: `reinvitation:${posterId}:${email}`, nom: "reinvitation", poster_id: posterId,
    corps: { ancienne: avant?.email ?? null, ancien_uuid: avant?.freelancer_uuid ?? null, nouvelle: email }, resultat: "envoye",
  });
  const { error: e2 } = await supabase.from("mellow_posteurs").upsert({
    poster_id: posterId, email, invite_at: new Date().toISOString(), freelancer_uuid: f.uuid ?? null,
    freelancer_id: f.freelancerId ?? f.id ?? null, erreur: null,
  }, { onConflict: "poster_id" });
  if (e2) throw new Error(e2.message);
  return { ok: true, nouvelle: email, freelancer_uuid: f.uuid ?? null };
}

async function annonce(corps: Record<string, unknown>) {
  const cle = String(corps.cle ?? "").trim();
  const objet = String(corps.objet ?? "").trim();
  const texte = String(corps.corps ?? "").trim();
  if (!/^[a-z0-9_:-]{3,60}$/i.test(cle) || !objet || !texte) return { ok: false, error: "cle, objet et corps requis" };
  const executer = corps.executer === true;
  const limite = Math.min(Math.max(Number(corps.limite ?? 120) || 120, 1), 200);
  let q = supabase.from("mellow_posteurs").select("poster_id, email").not("invite_at", "is", null);
  if (Array.isArray(corps.poster_ids)) q = q.in("poster_id", corps.poster_ids.map(String));
  const { data: suivis, error } = await q;
  if (error) throw new Error(error.message);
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
      case "reinviter":
        return json(await reinviter(corps));
      case "annonce":
        return json(await annonce(corps));
      case "inviter":
        return json(await inviter(corps));
      case "inviter_nouveaux":
        return json(await inviterNouveaux(corps));
      case "sync":
        return json(await sync());
      case "relances":
        return json(await relances(corps));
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
