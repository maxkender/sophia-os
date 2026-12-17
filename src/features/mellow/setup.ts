/**
 * 03/12 (Max) : Mellow remplace Ruul pour la paie des posteurs (sauf les US, qui restent sur Ruul). Les données du
 * posteur connecté pour ses écrans Mellow : son canal de paie (profiles.canal_paie), son suivi Mellow (mellow_posteurs,
 * sa ligne seulement), le lien d'inscription Mellow et le numéro fiscal de son pays.
 */
import { useQuery } from "@tanstack/react-query";

import { invoke } from "@/features/moteur/api";
import type { MonOnboardingRuul } from "@/features/ruul/api";
import { supabase } from "@/lib/supabase/client";
import { localeDate } from "@/locales/localeDate";

export type CanalPaie = "upwork" | "ruul" | "mellow";

/** Sa ligne de mellow_posteurs (invité → compte créé → profil complet → prêt). */
export interface SuiviMellow {
  email: string | null;
  freelancer_uuid: string | null;
  invite_at: string | null;
  inscrit: boolean;
  profil_complet: boolean;
  pret: boolean;
  pret_at: string | null;
}

export interface MonMellow {
  canal: CanalPaie | null;
  /** Déjà payé par Ruul avant (ruul_statut renseigné) : la ligne d'excuse, une fois. */
  ancienRuul: boolean;
  /** L'email où on le paie (celui de l'invitation Mellow). */
  email: string | null;
  suivi: SuiviMellow | null;
  /** reglages.mellow.company_id (le lien d'inscription), null tant qu'il n'est pas réglé. */
  companyId: string | null;
  /** Le pays de son compte perso (ISO 2 lettres, majuscules), pour la ligne du numéro fiscal. */
  pays: string | null;
}

export const LIEN_MELLOW = "https://my.mellow.io";

/**
 * 04/12 : toujours la page de Mellow (connexion ou inscription). Le lien d'invitation construit avec freelancer_uuid
 * renvoyait « User … was not found » chez Mellow : l'invitation se fait par l'email de Mellow.
 */
export function lienInscriptionMellow(_companyId?: string | null, _freelancerUuid?: string | null): string {
  return LIEN_MELLOW;
}

export type EtapeMellow = "invitation" | "profil" | "carte";
export const ETAPES_MELLOW: EtapeMellow[] = ["invitation", "profil", "carte"];

/** Faite ou pas : une étape plus loin coche les précédentes (Mellow ne revient jamais en arrière). */
export function etapesMellowFaites(s: SuiviMellow | null | undefined): Record<EtapeMellow, boolean> {
  const carte = Boolean(s?.pret);
  const profil = carte || Boolean(s?.profil_complet);
  const invitation = profil || Boolean(s?.inscrit);
  return { invitation, profil, carte };
}

/** La première étape pas faite (pour le Help prérempli). */
export function etapeMellowBloquee(s: SuiviMellow | null | undefined): EtapeMellow | null {
  const f = etapesMellowFaites(s);
  return ETAPES_MELLOW.find((e) => !f[e]) ?? null;
}

/** Le « ✅ You're all set » reste 3 jours après que Mellow l'a dit prêt (comme Ruul). */
export const JOURS_PRET_MELLOW = 3;

/** Que montrer : rien (pas Mellow, ou prêt depuis plus de 3 jours), les étapes, ou « tout est prêt ». */
export function etatBlocMellow(m: MonMellow | null | undefined, maintenant = Date.now()): "rien" | "etapes" | "pret" {
  if (m?.canal !== "mellow") return "rien";
  if (!m.suivi?.pret) return "etapes";
  if (m.suivi.pret_at && maintenant - Date.parse(m.suivi.pret_at) < JOURS_PRET_MELLOW * 86_400_000) return "pret";
  return "rien";
}

/** Où trouver son numéro fiscal, par pays (aide Mellow, 03/12). Ailleurs : la phrase générale. */
export const NUMEROS_FISCAUX: Record<string, string> = {
  HU: "Hungary: your adóazonosító jel (10 digits, on your tax card « adókártya »)",
  BR: "Brazil: your CPF",
  RS: "Serbia: optional (PIB), you can leave it empty",
  TR: "Turkey: your T.C. Kimlik No (11 digits, on your ID card) and your Vergi Kimlik Numarası (VKN, 10 digits, on ivd.gib.gov.tr). Add a card, not a bank account: Turkey is not in Mellow's bank account list, that's normal",
  PL: "Poland: your PESEL (11 digits)",
  RO: "Romania: your CNP (13 digits, on your ID card)",
  LV: "Latvia: your personas kods (11 digits)",
  LT: "Lithuania: your asmens kodas (11 digits, on your ID)",
  IT: "Italy: your codice fiscale (on your health card « tessera sanitaria »)",
  CZ: "Czech Republic: your rodné číslo (on your ID card)",
  SK: "Slovakia: your rodné číslo (on your ID card)",
  GR: "Greece: your AFM (9 digits)",
  FR: "France: your numéro fiscal (13 digits, on your tax notice or impots.gouv.fr)",
  FI: "Finland: your henkilötunnus",
  ME: "Montenegro: your JMBG (13 digits, on your ID card)",
  BA: "Bosnia and Herzegovina: your JMBG/JIB (13 digits, on your ID card)",
  DE: "Germany: your Steuerliche Identifikationsnummer (Steuer-ID, 11 digits)",
  HR: "Croatia: your OIB (11 digits, on your ID card)",
  ES: "Spain: your DNI or NIE",
  BG: "Bulgaria: your EGN (10 digits, on your ID card)",
  SE: "Sweden: your personnummer",
  AR: "Argentina: your CUIL (on your DNI)",
  GB: "United Kingdom: your National Insurance number",
  UK: "United Kingdom: your National Insurance number",
};

export function numeroFiscal(pays: string | null | undefined): string | null {
  return pays ? (NUMEROS_FISCAUX[pays.toUpperCase()] ?? null) : null;
}

/** Une adresse avec « + » ou « - » avant le @, ou Outlook / Hotmail / Live / MSN (toute extension) : Mellow la refuse. */
export function emailRefuseParMellow(email: string | null | undefined): boolean {
  const e = (email ?? "").trim().toLowerCase();
  const at = e.lastIndexOf("@");
  if (/[+-]/.test(at >= 0 ? e.slice(0, at) : e)) return true;
  const domaine = at >= 0 ? e.slice(at + 1) : "";
  return domaine.includes(".") && ["outlook", "hotmail", "live", "msn"].includes(domaine.split(".")[0]);
}

async function monId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

/**
 * Son suivi Mellow. 05/12 : par mellow_mon_suivi (0977), qui rend le compte Mellow qui le paie : le sien, ou, pour le
 * 2e profil d'une même personne, celui de son profil principal (on ne lui demande pas un 2e compte Mellow). Si la
 * fonction ne répond pas, sa propre ligne de mellow_posteurs, comme avant.
 */
async function lireSuiviMellow(id: string): Promise<SuiviMellow | null> {
  const colonnes = "email, freelancer_uuid, invite_at, inscrit, profil_complet, pret, pret_at";
  try {
    const { data, error } = await supabase.rpc("mellow_mon_suivi");
    if (!error) {
      const ligne = (Array.isArray(data) ? data[0] : data) as SuiviMellow | undefined;
      return ligne ?? null;
    }
  } catch {
    // ligne directe ci-dessous
  }
  const { data } = await supabase.from("mellow_posteurs").select(colonnes).eq("poster_id", id).maybeSingle();
  return (data ?? null) as SuiviMellow | null;
}

/** Le canal de paie du posteur connecté, et, pour un posteur Mellow, son suivi, le lien et son pays. */
export async function lireMonMellow(): Promise<MonMellow | null> {
  const id = await monId();
  if (!id) return null;
  const { data: p, error } = await supabase.from("profiles").select("canal_paie, ruul_statut, ruul_email").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  const profil = (p ?? null) as { canal_paie: string | null; ruul_statut: string | null; ruul_email: string | null } | null;
  const canal = (["upwork", "ruul", "mellow"] as const).find((c) => c === profil?.canal_paie) ?? null;
  const base: MonMellow = {
    canal,
    ancienRuul: Boolean(profil?.ruul_statut),
    email: profil?.ruul_email ?? null,
    suivi: null,
    companyId: null,
    pays: null,
  };
  if (canal !== "mellow") return base;
  // Chaque lecture est facultative : une erreur ne cache jamais le bloc (le lien retombe sur my.mellow.io).
  const [suivi, reglage, compte] = await Promise.all([
    lireSuiviMellow(id),
    supabase.from("reglages").select("valeur").eq("cle", "mellow").maybeSingle(),
    supabase.from("comptes").select("pays").eq("poster_id", id).eq("type_compte", "perso").not("pays", "is", null)
      .order("created_at").limit(1).maybeSingle(),
  ]);
  const s = suivi;
  const companyId = (reglage.data as { valeur?: { company_id?: string | number | null } } | null)?.valeur?.company_id;
  const pays = (compte.data as { pays?: string | null } | null)?.pays;
  return {
    ...base,
    email: s?.email ?? base.email,
    suivi: s,
    companyId: companyId ? String(companyId) : null,
    pays: pays ? pays.toUpperCase() : null,
  };
}

// --- Le bloc « Get paid » dans la langue du posteur (03/12, comme le bloc Ruul) ---

/**
 * Les textes du bloc « Get paid » Mellow, traduits par le serveur dans la langue du posteur (ruul-api, action
 * setup_textes, plateforme "mellow" ; source : supabase/functions/_shared/mellow_setup.ts). Variables : {email}, {ligne}.
 * « fiscal » : la ligne du numéro fiscal de son pays, traduite (absente hors liste).
 */
export interface TextesMellowSetup {
  excuse: string;
  titre: string;
  invitation: string;
  invitationSansEmail: string;
  pasDEmail: string;
  profil: string;
  fiscalPays: string;
  carte: string;
  paie: string;
  limite: string;
  probleme: string;
  ouvrir: string;
  pret: string;
  fiscal?: string;
}

/**
 * 10/12 (Max, cohorte du 14/12) : le bouton « Resend my Mellow invitation » (fonction mellow, action
 * « renvoyer_mon_invitation », une fois par heure). Jamais d'erreur levée : « equipe » (Help) à la place.
 */
export type EtatRenvoiMellow = "invite" | "renvoye" | "deja_inscrit" | "attendre" | "equipe";
export async function renvoyerMonInvitationMellow(): Promise<{ etat: EtatRenvoiMellow; email: string | null }> {
  try {
    const r = await invoke<{ ok: boolean; etat?: string; email?: string | null }>("mellow", { action: "renvoyer_mon_invitation" });
    const etats: EtatRenvoiMellow[] = ["invite", "renvoye", "deja_inscrit", "attendre", "equipe"];
    const etat = etats.includes(r.etat as EtatRenvoiMellow) ? (r.etat as EtatRenvoiMellow) : "equipe";
    return { etat, email: r.email ?? null };
  } catch {
    return { etat: "equipe", email: null };
  }
}

/** null : pas traduit (anglais, langue inconnue, erreur) : le bloc garde les textes du dashboard (EN / FR). */
export async function lireTextesMellow(): Promise<TextesMellowSetup | null> {
  try {
    const r = await invoke<{ ok: boolean; traduit?: boolean; textes?: Partial<TextesMellowSetup> }>("ruul-api", { action: "setup_textes", plateforme: "mellow" });
    if (!r.ok || !r.traduit || !r.textes) return null;
    const t = r.textes;
    const cles: (keyof TextesMellowSetup)[] = ["excuse", "titre", "invitation", "invitationSansEmail", "pasDEmail", "profil", "fiscalPays", "carte", "paie", "limite", "probleme", "ouvrir", "pret"];
    return cles.every((c) => typeof t[c] === "string" && t[c]!.trim()) ? (t as TextesMellowSetup) : null;
  } catch {
    return null;
  }
}

// --- La checklist « Before you start » d'un posteur Mellow (données de ruul_mon_onboarding, quel que soit le canal) ---

export type EtapeChecklistMellow = "identite" | "tiktok" | "warmup" | "slack" | "mellow";
export const ETAPES_CHECKLIST_MELLOW: EtapeChecklistMellow[] = ["identite", "tiktok", "warmup", "slack", "mellow"];

export function etapesChecklistMellow(o: MonOnboardingRuul, m: MonMellow | null | undefined): Record<EtapeChecklistMellow, boolean> {
  return {
    identite: Boolean(o.prenom_legal?.trim() && o.nom_legal?.trim()),
    tiktok: o.tiktok,
    warmup: o.pret_warmup || (o.warmup_lance && o.abonnements >= 5),
    slack: o.slack,
    mellow: etapesMellowFaites(m?.suivi).carte,
  };
}

/** Tout ce qui est obligatoire est fait (Slack mis à part) : la checklist disparaît. */
export function checklistMellowFinie(o: MonOnboardingRuul, m: MonMellow | null | undefined): boolean {
  const f = etapesChecklistMellow(o, m);
  return ETAPES_CHECKLIST_MELLOW.filter((e) => e !== "slack").every((e) => f[e]);
}

/** L'état de l'étape de paie : pas encore invité, invité (compte à finir), prêt. */
export function etatMellow(m: MonMellow | null | undefined): "attente" | "invite" | "pret" {
  if (m?.suivi?.pret) return "pret";
  if (m?.suivi?.invite_at || m?.suivi?.inscrit) return "invite";
  return "attente";
}

/** « 7 December » dans la langue du posteur (la date de départ de la checklist). */
export function jourMoisMellow(jour: string, langue: string): string {
  return new Intl.DateTimeFormat(langue.startsWith("fr") ? "fr-FR" : localeDate(langue), { day: "numeric", month: "long", timeZone: "UTC" })
    .format(new Date(`${jour}T12:00:00Z`));
}

// --- La pop-up des messages : une relance Mellow (my.mellow.io) ---

/** 03/12 : une info qui parle de l'installation Mellow (my.mellow.io). */
export function estInfoMellow(texte: string | null | undefined): boolean {
  return /my\.mellow\.io/i.test(texte ?? "");
}

/** Le lien Mellow du message (le lien d'invitation quand il y est), sinon la page Mellow. */
export function lienMellowDuTexte(texte: string | null | undefined): string {
  return (texte ?? "").match(/https:\/\/my\.mellow\.io[^\s)»"]*/i)?.[0] ?? "https://my.mellow.io";
}

/** Le canal et le suivi Mellow du posteur connecté (une seule lecture partagée par les écrans). */
export function useMonMellow(actif = true) {
  return useQuery({ queryKey: ["mon-mellow"], queryFn: lireMonMellow, enabled: actif, staleTime: 5 * 60_000, refetchInterval: 10 * 60_000 });
}

/** 17/12 (1128) : le posteur connecté est sur la liste d'attente (sans date) : on ne montre pas de date de départ. */
export async function lireMonAttente(): Promise<boolean> {
  try {
    const { data, error } = await supabase.rpc("mon_attente");
    return !error && data === true;
  } catch {
    return false;
  }
}

export function useMonAttente() {
  return useQuery({ queryKey: ["mon-attente"], queryFn: lireMonAttente, staleTime: 5 * 60_000 });
}
