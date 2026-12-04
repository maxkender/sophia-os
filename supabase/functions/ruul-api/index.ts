/**
 * ruul-api — l'API publique de Ruul (17/11, Max). Réglage `ruul_api` : env (prod | sandbox), company_id,
 * devise_facture (EUR), connect_actif.
 *
 *   POST { action: "sync" }   cron toutes les heures (minute 12) ; admin.
 *       GET /companies (une fois, note company_id) puis GET /workmates (UN appel) → ruul_api_appliquer :
 *       statut, KYC, banque, statut d'onboarding de chaque posteur Ruul. Lecture seule chez Ruul.
 *
 *   POST { action: "connect", poster_id?, forcer? }   cron toutes les heures (minute 14) ; admin.
 *       Phase 2 : POST /connect (5 par seconde au plus) pour les posteurs Ruul actifs pas READY sans lien frais
 *       (< 48 h) ; le lien d'onboarding est gardé (ruul_liens). Éteint (ruul_api.connect_actif) : rien, sauf
 *       { poster_id, forcer: true } par l'admin (un essai sur une personne).
 *   POST { action: "mon_lien" }   le posteur connecté (bouton « Open my Ruul setup » du dashboard) : son lien frais.
 *   POST { action: "setup_textes" }   le posteur connecté : les textes du bloc « Get paid », dans sa langue.
 *   POST { action: "setup_textes", plateforme: "mellow" }   03/12 : pareil pour le bloc « Get paid » Mellow (posteurs
 *       hors US), avec la ligne du numéro fiscal de son pays (« fiscal »). Rien n'est écrit, sauf le cache des traductions.
 *   POST { action: "pays" }   cron quotidien : les pays acceptés par Ruul (inscription, banque) → ruul_pays.
 *   POST { action: "devis", semaine }   admin : POST /payouts/calculate sur les lignes prêtes du lot (READY, validées).
 *       Ne crée rien chez Ruul ; le total à virer (frais compris, en EUR) est gardé sur le lot.
 *   POST { action: "payer", semaine }   MAX SEUL (réglage ruul_api.payeurs) : POST /payouts avec Idempotency-Key.
 *       Ruul crée les factures et renvoie le virement à faire (montant, comptes, référence) : Max vire depuis Qonto.
 *       Un envoi sans réponse claire est renvoyé à l'identique (même clé) : jamais deux paiements.
 *   POST { action: "relire", semaine }   admin / cron : GET /payouts/{batchId} → statuts des lignes et virement.
 *   30/11 : un lot part en PAQUETS (ruul_lot_envois) : corps JSON ≤ paquet_octets (8 000) et ≤ paquet_lignes (50) par
 *       paiement Ruul (le pare-feu de Ruul refusait 85 lignes d'un coup, HTTP 403). devis additionne les paquets ;
 *       payer crée un paiement (et un virement) par paquet ; relire relit chaque paquet.
 *   POST { action: "transactions" }   admin : GET /transactions (toutes les pages, 50 par page) → ruul_transactions,
 *       l'historique de ce que Ruul a déjà payé (lecture seule chez Ruul).
 *   POST { action: "relire_tous" }   cron horaire (filet des webhooks) : relit les paiements Ruul pas encore soldés.
 *
 * La clé (RUUL_API_KEY / RUUL_SANDBOX_API_KEY) reste dans les secrets ; elle n'apparaît jamais dans une réponse.
 */
import { connecter, lienRuul } from "../_shared/ruul_connect.ts";
import { TEXTES_SETUP_EN } from "../_shared/ruul_setup.ts";
import { champsMellowSetup, NOMS_NUMEROS_FISCAUX, SECRETS_MELLOW, TEXTES_MELLOW_SETUP_EN } from "../_shared/mellow_setup.ts";
import { normaliserLangue, traduireChamps } from "../_shared/traduction_email.ts";
import {
  appelRuul, BASES, decouperPaquets, descriptionLigne, descriptionLot, type EnvRuul, pageSuivanteWorkmates, PAGE_WORKMATES, PAQUET_LIGNES,
  PAQUET_OCTETS,
} from "../_shared/ruul_api.ts";
import { assertAuthorised, assertRole, json, messageErreur, serviceClient } from "../_shared/supabase.ts";
import { alerterSlack } from "../_shared/slack.ts";

type Supabase = ReturnType<typeof serviceClient>;

/**
 * 21/11 (Max) : la liste des pays de Ruul (GET /api/countries, publique, sans clé) : un pays où un talent ne peut pas
 * s'inscrire (talentRegisterEnabled) ou ajouter sa banque (addBankAccountEnabled) n'est pas accepté → passage sur Upwork.
 */
async function paysRuul(supabase: Supabase) {
  const r = await fetch(`${BASES.prod}/api/countries`, { headers: { accept: "application/json" } }).catch(() => null);
  if (!r?.ok) return { ok: false, error: `pays Ruul illisibles (HTTP ${r?.status ?? "réseau"})` };
  const liste = (await r.json().catch(() => [])) as { code?: string; name?: string; talentRegisterEnabled?: boolean; addBankAccountEnabled?: boolean }[];
  const lignes = liste.filter((c) => typeof c.code === "string" && c.code.length <= 4).map((c) => ({
    code: String(c.code).toUpperCase(), nom: c.name ?? null,
    inscription: c.talentRegisterEnabled === true, banque: c.addBankAccountEnabled === true, maj_at: new Date().toISOString(),
  }));
  if (lignes.length < 100) return { ok: false, error: `liste de pays incomplète (${lignes.length})` };
  const { error } = await supabase.from("ruul_pays").upsert(lignes, { onConflict: "code" });
  if (error) return { ok: false, error: error.message };
  return { ok: true, pays: lignes.length, refuses: lignes.filter((l) => !l.inscription || !l.banque).map((l) => l.code) };
}

export interface ReglageRuulApi {
  env: EnvRuul;
  company_id: number | null;
  devise_facture: string;
  connect_actif: boolean;
  /** 30/11 : la taille d'un paiement Ruul (corps JSON en octets, lignes) ; au-delà, le lot part en plusieurs paiements. */
  paquet_octets: number;
  paquet_lignes: number;
}

export async function lireReglage(supabase: Supabase): Promise<ReglageRuulApi> {
  const { data } = await supabase.from("reglages").select("valeur").eq("cle", "ruul_api").maybeSingle();
  const v = (data?.valeur ?? {}) as Partial<ReglageRuulApi>;
  return {
    env: v.env === "sandbox" ? "sandbox" : "prod",
    company_id: typeof v.company_id === "number" ? v.company_id : null,
    devise_facture: typeof v.devise_facture === "string" && v.devise_facture ? v.devise_facture : "EUR",
    connect_actif: v.connect_actif === true,
    paquet_octets: typeof v.paquet_octets === "number" && v.paquet_octets >= 2000 ? v.paquet_octets : PAQUET_OCTETS,
    paquet_lignes: typeof v.paquet_lignes === "number" && v.paquet_lignes >= 1 ? Math.min(v.paquet_lignes, 200) : PAQUET_LIGNES,
  };
}

export async function noterAppel(
  supabase: Supabase,
  env: EnvRuul,
  action: string,
  r: { http: number; code: string | null; erreur: string | null; duree_ms: number },
  detail: Record<string, unknown> | null = null,
) {
  await supabase.from("ruul_api_appels").insert({ env, action, http: r.http, code: r.code, erreur: r.erreur, duree_ms: r.duree_ms, detail });
}

/** La société qui paie : celle du réglage, sinon la première de GET /companies (alors notée dans le réglage). */
async function societe(supabase: Supabase, reglage: ReglageRuulApi): Promise<{ id: number | null; erreur: string | null }> {
  if (reglage.company_id) return { id: reglage.company_id, erreur: null };
  // La réponse est { data: [...] } (RuulApiListCompaniesResponseDto).
  const r = await appelRuul<{ data: Array<{ id: number; name: string; status: string }> }>(reglage.env, "GET", "/companies");
  const liste = Array.isArray(r.data?.data) ? r.data!.data : [];
  await noterAppel(supabase, reglage.env, "companies", r, { societes: liste.map((c) => ({ id: c.id, name: c.name, status: c.status })) });
  if (!r.ok) return { id: null, erreur: r.erreur };
  if (liste.length !== 1) return { id: null, erreur: `${liste.length} sociétés chez Ruul : choisir company_id dans le réglage ruul_api` };
  const { data } = await supabase.from("reglages").select("valeur").eq("cle", "ruul_api").maybeSingle();
  await supabase.from("reglages").update({ valeur: { ...(data?.valeur as object ?? {}), company_id: liste[0]!.id } }).eq("cle", "ruul_api");
  return { id: liste[0]!.id, erreur: null };
}

/**
 * Tous les workmates de la société, par pages (27/11 : Ruul pagine `/workmates` avec page et limit et rend
 * total, page, limit). Sans `total` dans la réponse (pagination absente), la première réponse est la liste
 * complète, comme avant. Au premier échec, on s'arrête : `r` est l'appel raté, `liste` ce qui a été lu.
 */
async function workmatesTous(env: EnvRuul, companyId: number) {
  const liste: unknown[] = [];
  let r = await appelRuul<{ data: unknown[]; total?: number }>(env, "GET", "/workmates", { query: { companyId, page: 1, limit: PAGE_WORKMATES } });
  for (let page = 1; ; page++) {
    if (!r.ok) return { r, liste };
    const lot = Array.isArray(r.data?.data) ? r.data!.data : [];
    liste.push(...lot);
    const total = typeof r.data?.total === "number" ? r.data.total : null;
    if (!pageSuivanteWorkmates(total, lot.length, liste.length, page)) break;
    r = await appelRuul<{ data: unknown[]; total?: number }>(env, "GET", "/workmates", { query: { companyId, page: page + 1, limit: PAGE_WORKMATES } });
  }
  return { r, liste };
}

async function sync(supabase: Supabase) {
  const reglage = await lireReglage(supabase);
  const soc = await societe(supabase, reglage);
  if (!soc.id) return { ok: false, env: reglage.env, error: soc.erreur };
  const { r, liste } = await workmatesTous(reglage.env, soc.id);
  if (!r.ok) {
    await noterAppel(supabase, reglage.env, "workmates", r);
    return { ok: false, env: reglage.env, error: r.erreur };
  }
  const { data: bilan, error } = await supabase.rpc("ruul_api_appliquer", { p_env: reglage.env, p_company_id: soc.id, p_workmates: liste });
  await noterAppel(supabase, reglage.env, "workmates", r, { lus: liste.length, bilan: bilan ?? null, erreur_base: error?.message ?? null });
  if (error) throw new Error(error.message);
  return { ok: true, env: reglage.env, company_id: soc.id, lus: liste.length, bilan };
}

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function connect(supabase: Supabase, corps: Record<string, unknown>) {
  const reglage = await lireReglage(supabase);
  const un = typeof corps.poster_id === "string" ? corps.poster_id : null;
  if (!reglage.connect_actif && !(un && corps.forcer === true)) return { ok: true, env: reglage.env, ignore: "invitation automatique éteinte (ruul_api.connect_actif)" };
  let liste: { poster_id: string; email: string; prenom: string; nom: string }[];
  if (un) {
    const { data: p } = await supabase.from("profiles").select("id, ruul_email, prenom, nom, canal_paie").eq("id", un).maybeSingle();
    if (!p || p.canal_paie !== "ruul" || !p.ruul_email) return { ok: false, error: "pas un posteur Ruul avec un email Ruul" };
    const email = String(p.ruul_email).trim().toLowerCase();
    liste = [{ poster_id: un, email, prenom: (p.prenom as string | null)?.trim() || email.split("@")[0]!, nom: (p.nom as string | null)?.trim() || "-" }];
  } else {
    const { data, error } = await supabase.rpc("ruul_connect_a_faire", { p_limite: 40 });
    if (error) throw new Error(error.message);
    liste = (data ?? []) as typeof liste;
  }
  const bilan = { ok: 0, erreurs: [] as string[], par_statut: {} as Record<string, number>, emails_refuses: [] as string[] };
  for (const p of liste) {
    const r = await connecter(supabase, reglage.env, p);
    if (r.emailRefuse) bilan.emails_refuses.push(`${p.prenom} ${p.nom === "-" ? "" : p.nom}`.trim());
    if (r.url) {
      bilan.ok++;
      bilan.par_statut[r.statut ?? "?"] = (bilan.par_statut[r.statut ?? "?"] ?? 0) + 1;
    }
    if (r.erreur) bilan.erreurs.push(`${p.email} : ${r.erreur}`);
    // Ruul limite aussi à la minute : au premier refus, on s'arrête (le passage suivant reprend).
    if (r.erreur && /throttl|too many|rate.?limit|429/i.test(r.erreur)) break;
    await pause(220); // Ruul : 5 connect par seconde au plus.
  }
  // 27/11 : un email lié à un compte business Ruul ne peut pas être payé. Le posteur est noté (plus d'essai) ;
  // l'admin doit lui demander un autre email : une alerte, sans l'adresse (prénoms seulement).
  if (bilan.emails_refuses.length > 0 && reglage.env === "prod") {
    await alerterSlack(
      `⚠️ Ruul refuse l'email de ${bilan.emails_refuses.length} posteur(s) (déjà lié à un compte business Ruul) : ` +
        `${bilan.emails_refuses.join(", ")}. Leur demander un autre email Ruul ; l'OS les réinvitera dès qu'il sera saisi.`,
    );
  }
  // Le journal : des compteurs, jamais les liens.
  await noterAppel(supabase, reglage.env, "connect", { http: 200, code: null, erreur: bilan.erreurs[0] ?? null, duree_ms: 0 },
    { a_faire: liste.length, ok: bilan.ok, erreurs: bilan.erreurs.length, par_statut: bilan.par_statut, emails_refuses: bilan.emails_refuses.length });
  return { ok: bilan.erreurs.length === 0, env: reglage.env, a_faire: liste.length, liens: bilan.ok, par_statut: bilan.par_statut, erreurs: bilan.erreurs.slice(0, 10) };
}

export interface LigneEnvoi {
  poster_id: string;
  email: string;
  prenom: string;
  nom: string;
  montant: number;
  posts: number;
  bonus: number;
  semaines: string[];
}

/** Le corps de POST /payouts (et /payouts/calculate) : montants nets en USD, facture en EUR (réglage). */
export function corpsPayout(devise: string, companyId: number, semaine: string, lignes: LigneEnvoi[]) {
  return {
    companyId,
    currencyCode: devise,
    description: descriptionLot(semaine),
    serviceFeePayer: "business",
    items: lignes.map((l) => ({
      email: l.email,
      amount: Math.round(Number(l.montant) * 100) / 100,
      payoutCurrency: "USD",
      firstName: l.prenom,
      lastName: l.nom,
      description: descriptionLigne(semaine, Number(l.posts), Number(l.bonus)),
    })),
  };
}

export async function lignesAEnvoyer(supabase: Supabase, semaine: string): Promise<LigneEnvoi[]> {
  const { data, error } = await supabase.rpc("ruul_lot_a_envoyer", { p_semaine: semaine });
  if (error) throw new Error(error.message);
  return (data ?? []) as LigneEnvoi[];
}

/** 30/11 : les lignes prêtes du lot, découpées en paquets (un paiement Ruul et un virement par paquet). */
function paquetsDuLot(reglage: ReglageRuulApi, companyId: number, semaine: string, lignes: LigneEnvoi[]) {
  return decouperPaquets(lignes, (p) => corpsPayout(reglage.devise_facture, companyId, semaine, p), reglage.paquet_octets, reglage.paquet_lignes)
    .map((p) => ({
      corps: corpsPayout(reglage.devise_facture, companyId, semaine, p),
      emails: p.map((l) => l.email),
      lignes: p.length,
      net_usd: Math.round(p.reduce((t, l) => t + Number(l.montant), 0) * 100) / 100,
    }));
}

const nombre = (v: unknown) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

async function devis(supabase: Supabase, corps: Record<string, unknown>) {
  const semaine = typeof corps.semaine === "string" ? corps.semaine : null;
  if (!semaine || !/^\d{4}-\d{2}-\d{2}$/.test(semaine)) return { ok: false, error: "semaine manquante" };
  const reglage = await lireReglage(supabase);
  const soc = await societe(supabase, reglage);
  if (!soc.id) return { ok: false, error: soc.erreur };
  const lignes = await lignesAEnvoyer(supabase, semaine);
  if (lignes.length === 0) return { ok: false, error: "aucune ligne prête (READY et validée)" };
  const paquets = paquetsDuLot(reglage, soc.id, semaine, lignes);
  // Un calcul par paquet (rien n'est créé chez Ruul) ; le total à virer est la somme des paquets.
  const champs = ["total", "subtotal", "ruulCommissionFee", "gatewayFee", "vatTotal"] as const;
  const somme: Record<string, number | null> = Object.fromEntries(champs.map((c) => [c, 0]));
  const details: { numero: number; lignes: number; net_usd: number; total: number | null }[] = [];
  let devise = "";
  for (const [i, p] of paquets.entries()) {
    if (i > 0) await pause(400);
    const r = await appelRuul<{ currency: string; payment: Record<string, number | string | null>; rows: unknown[] }>(
      reglage.env, "POST", "/payouts/calculate", { corps: p.corps });
    await noterAppel(supabase, reglage.env, "calculate", r, { semaine, lignes: p.lignes, paquet: i + 1, paquets: paquets.length });
    if (!r.ok || !r.data) {
      return { ok: false, env: reglage.env, error: `paiement ${i + 1}/${paquets.length} (${p.lignes} lignes) : ${r.erreur ?? "réponse vide"}` };
    }
    devise = r.data.currency ?? devise;
    for (const c of champs) {
      const v = nombre(r.data.payment?.[c]);
      somme[c] = somme[c] === null || v === null ? null : Math.round((somme[c]! + v) * 100) / 100;
    }
    details.push({ numero: i + 1, lignes: p.lignes, net_usd: p.net_usd, total: nombre(r.data.payment?.total) });
  }
  const d = {
    env: reglage.env,
    currency: devise,
    payment: somme,
    lignes: lignes.length,
    net_usd: Math.round(lignes.reduce((t, l) => t + Number(l.montant), 0) * 100) / 100,
    paquets: details,
  };
  await supabase.rpc("ruul_lot_noter_devis", { p_semaine: semaine, p_devis: d });
  return { ok: true, devis: d };
}

type EnvoiAFaire = { id: string; numero: number; cle: string; corps: unknown; env: EnvRuul; lignes: number; renvoi: boolean };

/**
 * Créer les paiements Ruul du lot (Max seul). Rien ne part sans ce clic ; l'argent part quand Max vire.
 * 30/11 : un paiement par paquet (taille sûre). Chaque paquet garde sa clé d'idempotence : un paquet sans réponse
 * claire repart à l'identique au clic suivant (jamais deux paiements), un paquet créé ne repart jamais.
 */
async function payer(supabase: Supabase, userId: string, corps: Record<string, unknown>) {
  const semaine = typeof corps.semaine === "string" ? corps.semaine : null;
  if (!semaine || !/^\d{4}-\d{2}-\d{2}$/.test(semaine)) return { ok: false, error: "semaine manquante" };
  const { data: rg } = await supabase.from("reglages").select("valeur").eq("cle", "ruul_api").maybeSingle();
  const payeurs = ((rg?.valeur as { payeurs?: string[] } | null)?.payeurs ?? []);
  if (!payeurs.includes(userId)) return { ok: false, error: "réservé à Max" };
  const reglage = await lireReglage(supabase);
  const soc = await societe(supabase, reglage);
  if (!soc.id) return { ok: false, error: soc.erreur };
  const lignes = await lignesAEnvoyer(supabase, semaine);
  const paquets = lignes.length ? paquetsDuLot(reglage, soc.id, semaine, lignes) : [];
  const { data: prep, error: e1 } = await supabase.rpc("ruul_lot_envois_preparer", {
    p_semaine: semaine, p_user: userId, p_env: reglage.env, p_paquets: paquets,
  });
  if (e1) throw new Error(e1.message);
  const e = prep as { ok: boolean; erreur?: string; a_envoyer?: EnvoiAFaire[]; deja?: number[]; total?: number };
  if (!e.ok) return { ok: false, error: e.erreur };
  const aEnvoyer = e.a_envoyer ?? [];
  if (aEnvoyer.length === 0) return { ok: true, deja: true, batches: e.deja ?? [] };
  const bilan: { numero: number; lignes: number; batch: number | null; erreur: string | null }[] = [];
  for (const [i, p] of aEnvoyer.entries()) {
    if (i > 0) await pause(1500);
    const envEnvoi: EnvRuul = p.env === "sandbox" ? "sandbox" : "prod";
    const r = await appelRuul<Record<string, unknown>>(envEnvoi, "POST", "/payouts", { corps: p.corps, idempotence: p.cle });
    await noterAppel(supabase, envEnvoi, "payouts", r,
      { semaine, paquet: p.numero, lignes: p.lignes, renvoi: p.renvoi, batch: r.data?.batchId ?? null });
    if (r.ok && r.data?.batchId) {
      const { data: n, error: e2 } = await supabase.rpc("ruul_lot_envoi_noter", { p_envoi: p.id, p_batch: r.data, p_user: userId });
      if (e2) throw new Error(e2.message);
      const noter = n as { ok?: boolean; erreur?: string } | null;
      bilan.push({ numero: p.numero, lignes: p.lignes, batch: Number(r.data.batchId), erreur: noter?.ok === false ? noter.erreur ?? "non noté" : null });
      continue;
    }
    // Refus net (validation, clé, droits, devise, débit) : le prochain clic repartira d'une clé neuve.
    // Pas de réponse (réseau, 5xx) ou requête encore en cours : on garde la même clé pour le prochain clic.
    const net = r.http >= 400 && r.http < 500 && r.code !== "request_in_flight";
    await supabase.rpc("ruul_lot_envoi_echec", { p_envoi: p.id, p_http: r.http, p_erreur: `${r.code ?? ""} ${r.erreur ?? ""}`.trim(), p_net: net });
    bilan.push({
      numero: p.numero, lignes: p.lignes, batch: null,
      erreur: net
        ? `Ruul a refusé (HTTP ${r.http}${r.code ? `, ${r.code}` : ""}) : ${r.erreur}`
        : `pas de réponse claire de Ruul (${r.erreur ?? `HTTP ${r.http}`}) : reclique plus tard, le même envoi repartira sans doublon`,
    });
  }
  const echecs = bilan.filter((b) => b.erreur);
  return {
    ok: echecs.length === 0,
    env: reglage.env,
    paquets: e.total ?? bilan.length,
    crees: bilan.filter((b) => b.batch !== null).map((b) => b.batch),
    bilan,
    error: echecs.length ? echecs.map((b) => `paiement ${b.numero} : ${b.erreur}`).join(" ; ") : undefined,
  };
}

/** L'historique Ruul : toutes les transactions de la société, page par page (lecture seule). */
async function transactions(supabase: Supabase) {
  const reglage = await lireReglage(supabase);
  const soc = await societe(supabase, reglage);
  if (!soc.id) return { ok: false, error: soc.erreur };
  let page = 1;
  let lues = 0;
  let lignes = 0;
  let total = 0;
  for (; page <= 20; page++) {
    const r = await appelRuul<{ data: unknown[]; total: number }>(reglage.env, "GET", "/transactions", { query: { page, limit: 50, companyId: soc.id } });
    if (!r.ok || !r.data) {
      await noterAppel(supabase, reglage.env, "transactions", r, { page });
      return { ok: false, error: r.erreur, lues, lignes };
    }
    const data = Array.isArray(r.data.data) ? r.data.data : [];
    total = Number(r.data.total ?? 0);
    const { data: n, error } = await supabase.rpc("ruul_transactions_importer", { p_data: data });
    if (error) throw new Error(error.message);
    lues += data.length;
    lignes += Number(n ?? 0);
    if (data.length < 50 || lues >= total) break;
    await pause(1500); // lectures : 50 par minute au plus.
  }
  await noterAppel(supabase, reglage.env, "transactions", { http: 200, code: null, erreur: null, duree_ms: 0 }, { lues, lignes, total, pages: page });
  return { ok: true, env: reglage.env, lues, lignes, total };
}

/** Relire les paiements Ruul d'un lot : statuts des lignes, virements encore dus (30/11 : tous ses paquets). */
async function relire(supabase: Supabase, corps: Record<string, unknown>) {
  const semaine = typeof corps.semaine === "string" ? corps.semaine : null;
  if (!semaine) return { ok: false, error: "semaine manquante" };
  const { data: lot } = await supabase.from("ruul_lots").select("id, ruul_batch_id, ruul_env").eq("semaine", semaine).maybeSingle();
  if (!lot) return { ok: false, error: "lot introuvable" };
  const { data: envois } = await supabase.from("ruul_lot_envois").select("id, numero, env, batch_id")
    .eq("lot_id", lot.id).eq("resultat", "cree").not("batch_id", "is", null).order("numero");
  if ((envois ?? []).length > 0) {
    const res: { numero: number; batch: number; statut: unknown; erreur: string | null }[] = [];
    for (const [i, e] of (envois ?? []).entries()) {
      if (i > 0) await pause(400);
      const env: EnvRuul = e.env === "sandbox" ? "sandbox" : "prod";
      const r = await appelRuul<Record<string, unknown>>(env, "GET", `/payouts/${e.batch_id}`);
      await noterAppel(supabase, env, "payout_lire", r, { semaine, batch: e.batch_id, paquet: e.numero });
      if (!r.ok || !r.data) {
        res.push({ numero: e.numero, batch: e.batch_id, statut: null, erreur: r.erreur });
        continue;
      }
      const { error } = await supabase.rpc("ruul_lot_envoi_noter", { p_envoi: e.id, p_batch: r.data });
      if (error) throw new Error(error.message);
      res.push({ numero: e.numero, batch: e.batch_id, statut: r.data.status ?? null, erreur: null });
    }
    const erreurs = res.filter((x) => x.erreur);
    return { ok: erreurs.length === 0, paiements: res, error: erreurs.length ? erreurs.map((x) => `paiement ${x.numero} : ${x.erreur}`).join(" ; ") : undefined };
  }
  if (!lot.ruul_batch_id) return { ok: false, error: "pas de paiement Ruul sur ce lot" };
  const env: EnvRuul = lot.ruul_env === "sandbox" ? "sandbox" : "prod";
  const r = await appelRuul<Record<string, unknown>>(env, "GET", `/payouts/${lot.ruul_batch_id}`);
  await noterAppel(supabase, env, "payout_lire", r, { semaine, batch: lot.ruul_batch_id });
  if (!r.ok || !r.data) return { ok: false, error: r.erreur };
  const { data: n, error } = await supabase.rpc("ruul_lot_batch_noter", { p_semaine: semaine, p_batch: r.data });
  if (error) throw new Error(error.message);
  return { ok: true, statut: r.data.status ?? null, noter: n };
}

Deno.serve(async (request) => {
  let corps: Record<string, unknown> = {};
  const brut = request.method === "POST" ? await request.text() : "";
  try {
    corps = brut ? JSON.parse(brut) : {};
  } catch {
    /* corps vide */
  }
  // Le posteur connecté : son propre lien (rien d'autre).
  if (corps.action === "mon_lien") {
    const acces = await assertRole(request, ["poster", "admin"]);
    if (acces instanceof Response) return acces;
    try {
      const supabase = serviceClient();
      const { data: p } = await supabase.from("profiles").select("canal_paie, ruul_onboarding").eq("id", acces.userId).maybeSingle();
      if (!p || p.canal_paie !== "ruul") return json({ ok: false, error: "not a Ruul account" }, 400);
      if (p.ruul_onboarding === "READY") return json({ ok: true, ready: true, url: null });
      return json({ ok: true, ready: false, url: await lienRuul(supabase, acces.userId) });
    } catch (e) {
      console.error("[ruul-api] mon_lien", messageErreur(e));
      return json({ ok: false, error: "Something went wrong, please try again." }, 500);
    }
  }
  // 21/11 (Max) : les textes du bloc « Get paid » du dashboard, dans la langue du posteur connecté (cache).
  if (corps.action === "setup_textes") {
    // Le posteur connecté (sa langue) ; ou le serveur (secret du cron) pour un aperçu dans une langue donnée.
    const serveur = request.headers.get("x-cron-secret") ? (await assertAuthorised(request)) === null : false;
    const acces = serveur ? null : await assertRole(request, ["poster", "admin"]);
    if (acces instanceof Response) return acces;
    const mellow = corps.plateforme === "mellow";
    try {
      const supabase = serviceClient();
      let langue: string;
      const cible = serveur ? null : acces && acces.role === "admin" && typeof corps.poster_id === "string" ? corps.poster_id : acces?.userId ?? null;
      if (serveur && typeof corps.langue === "string") langue = normaliserLangue(corps.langue);
      else {
        const { data: lg } = cible ? await supabase.rpc("email_langue_poster", { p_poster: cible }) : { data: null };
        langue = normaliserLangue((lg as string | null) ?? "en");
      }
      if (mellow) {
        // 03/12 (Max) : le bloc « Get paid » Mellow, traduit comme celui de Ruul ; + la ligne du numéro fiscal de son pays.
        let pays: string | null = typeof corps.pays === "string" && serveur ? corps.pays : null;
        if (cible) {
          const { data: c } = await supabase.from("comptes").select("pays").eq("poster_id", cible).eq("type_compte", "perso")
            .not("pays", "is", null).order("created_at").limit(1).maybeSingle();
          pays = (c as { pays?: string | null } | null)?.pays ?? null;
        }
        const { champs, traduit } = await traduireChamps(supabase, langue, champsMellowSetup(pays), [...SECRETS_MELLOW, ...NOMS_NUMEROS_FISCAUX]);
        return json({ ok: true, langue, traduit, textes: champs });
      }
      const { champs, traduit } = await traduireChamps(supabase, langue, { ...TEXTES_SETUP_EN });
      return json({ ok: true, langue, traduit, textes: champs });
    } catch (e) {
      console.error("[ruul-api] setup_textes", messageErreur(e));
      return json({ ok: true, langue: "en", traduit: false, textes: mellow ? TEXTES_MELLOW_SETUP_EN : TEXTES_SETUP_EN });
    }
  }
  // Créer le paiement Ruul : un admin connecté, et seulement ceux du réglage ruul_api.payeurs (Max).
  if (corps.action === "payer") {
    const acces = await assertRole(request, ["admin"]);
    if (acces instanceof Response) return acces;
    try {
      return json(await payer(serviceClient(), acces.userId, corps));
    } catch (e) {
      console.error("[ruul-api] payer", messageErreur(e));
      return json({ ok: false, error: messageErreur(e) }, 500);
    }
  }
  const refus = await assertAuthorised(request);
  if (refus) return refus;
  try {
    const supabase = serviceClient();
    switch (corps.action) {
      case "sync":
        return json(await sync(supabase));
      case "pays":
        // 21/11 (Max) : les pays où Ruul accepte un posteur (inscription et banque), relus chaque jour.
        return json(await paysRuul(supabase));
      case "connect":
        return json(await connect(supabase, corps));
      case "devis":
        return json(await devis(supabase, corps));
      case "relire":
        return json(await relire(supabase, corps));
      case "transactions":
        return json(await transactions(supabase));
      case "relire_tous": {
        // 30/11 : les lots « saisi » de l'ancien circuit (un paiement) et ceux en paquets (ruul_lot_envois).
        const { data: lots } = await supabase.from("ruul_lots").select("id, semaine, ruul_batch_id").eq("statut", "saisi")
          .order("semaine", { ascending: false }).limit(10);
        const res = [];
        for (const l of lots ?? []) {
          if (!l.ruul_batch_id) {
            const { count } = await supabase.from("ruul_lot_envois").select("id", { count: "exact", head: true })
              .eq("lot_id", l.id).eq("resultat", "cree");
            if (!count) continue;
          }
          res.push({ semaine: l.semaine, ...(await relire(supabase, { semaine: l.semaine })) });
        }
        return json({ ok: true, lots: res });
      }
      default:
        return json({ ok: false, error: "action inconnue" }, 400);
    }
  } catch (e) {
    console.error("[ruul-api]", messageErreur(e));
    return json({ ok: false, error: messageErreur(e) }, 500);
  }
});
