/**
 * 2/12 (Max) : les garde-fous communs des relances aux posteurs, après les messages mal partis vus dans les
 * conversations Upwork. Rien ici ne touche la base ni le réseau (testé dans garde_relances_test.ts) ; la base dit
 * seulement si le posteur peut encore être relancé (`relances_bloquees`, 0913).
 *
 *   - au plus UNE relance d'une même famille par posteur toutes les 48 h (« setup isn't finished » trois fois en
 *     36 h, deux messages à 8 h d'écart) ;
 *   - rien dans les 48 h qui suivent la bienvenue (une relance 26 h après la bienvenue) ;
 *   - 3 relances d'une famille restées sans réaction : plus aucune (la même relance hebdomadaire partie trois
 *     semaines de suite à des posteurs qui ne répondent jamais) ; la personne remonte dans Problèmes ;
 *   - WhatsApp : un numéro refusé par Meta pour de bon (131026 injoignable, 130497 pays restreint) n'est plus essayé ;
 *   - parrainage : « Your friend X is now active » seulement si l'ami est encore actif, avec un prénom propre.
 */

const H = 3_600_000;

export const FENETRE_FAMILLE_H = 48;
export const APRES_BIENVENUE_H = 48;
export const MAX_SANS_REACTION = 3;

/**
 * La famille « setup » : tout ce qui relance une recrue sur une étape de son installation (connexion, TikTok,
 * warm-up, abonnements, @ introuvable, « Start Tuesday : your setup isn't finished »), quel que soit le canal.
 */
const SETUP = new Set([
  "relance", "relance_upwork", "acces", "connexion", "tiktok", "warmup", "warmup_lance", "warmup_bien_fait",
  "handle", "handle_upwork", "debut_mardi", "debut_mardi_upwork",
]);

/** La famille d'un type de message (nudges.type) pour les garde-fous ; null : hors garde-fous. */
export function familleGarde(type: string | null | undefined): string | null {
  const t = String(type ?? "").trim();
  if (!t) return null;
  if (SETUP.has(t)) return "setup";
  return null;
}

/** Un message déjà parti au posteur (nudges : type et heure d'envoi). */
export interface EnvoiGarde {
  type: string;
  at: string;
}

export interface FaitsGarde {
  /** Les messages partis à ce posteur (au moins les 30 derniers jours). */
  envois: readonly EnvoiGarde[];
  /** La famille du message qui veut partir (familleGarde). */
  famille: string;
  maintenant: Date;
  /** La bienvenue (accueil), si on la connaît. */
  bienvenueAt?: string | null;
  /** Les signes de vie du posteur : réponse, réaction, étape faite (la plus récente compte). */
  reactions?: readonly (string | null | undefined)[];
}

export interface RefusGarde {
  raison: string;
  /** Vrai : 3 relances sans réaction, le posteur va dans Problèmes. */
  plafond: boolean;
}

function temps(x: string | null | undefined): number | null {
  if (!x) return null;
  const t = Date.parse(x);
  return Number.isFinite(t) ? t : null;
}

/** La plus récente des dates données (null : aucune). */
export function plusRecente(dates: readonly (string | null | undefined)[]): number | null {
  let m: number | null = null;
  for (const d of dates) {
    const t = temps(d);
    if (t !== null && (m === null || t > m)) m = t;
  }
  return m;
}

/** Les relances de la famille parties depuis la dernière réaction du posteur. */
export function relancesSansReaction(envois: readonly EnvoiGarde[], famille: string, reactions: readonly (string | null | undefined)[]): number {
  const depuis = plusRecente(reactions) ?? -Infinity;
  return envois.filter((e) => familleGarde(e.type) === famille && (temps(e.at) ?? -Infinity) > depuis).length;
}

/**
 * Pourquoi cette relance ne part pas (null : elle peut partir) : la bienvenue a moins de 48 h, une relance de la
 * même famille est partie il y a moins de 48 h, ou 3 relances de la famille sont restées sans réaction.
 */
export function refusGarde(f: FaitsGarde): RefusGarde | null {
  const t = f.maintenant.getTime();
  const accueils = [f.bienvenueAt, ...f.envois.filter((e) => e.type === "accueil").map((e) => e.at)];
  const bienvenue = plusRecente(accueils);
  if (bienvenue !== null && t - bienvenue < APRES_BIENVENUE_H * H) {
    return { raison: `moins de ${APRES_BIENVENUE_H} h après la bienvenue`, plafond: false };
  }
  const memes = f.envois.filter((e) => familleGarde(e.type) === f.famille);
  const derniere = plusRecente(memes.map((e) => e.at));
  if (derniere !== null && t - derniere < FENETRE_FAMILLE_H * H) {
    return { raison: `déjà une relance « ${f.famille} » il y a moins de ${FENETRE_FAMILLE_H} h`, plafond: false };
  }
  const sans = relancesSansReaction(f.envois, f.famille, f.reactions ?? []);
  if (sans >= MAX_SANS_REACTION) {
    return { raison: `${sans} relances « ${f.famille} » sans réaction : plus de relance (Problèmes)`, plafond: true };
  }
  return null;
}

// ------------------------------------------------------------------------------------------------------------------
// WhatsApp
// ------------------------------------------------------------------------------------------------------------------

/** Les erreurs Meta définitives pour un numéro : 131026 (injoignable), 130497 (pays restreint). */
export const ERREURS_WHATSAPP_DEFINITIVES = ["131026", "130497"] as const;

/** L'erreur notée sur un envoi (« 131026 Message undeliverable », « 130497/… … ») est-elle définitive ? */
export function erreurWhatsAppDefinitive(erreur: string | null | undefined): boolean {
  const e = String(erreur ?? "").trim();
  return ERREURS_WHATSAPP_DEFINITIVES.some((c) => new RegExp(`^${c}(\\D|$)`).test(e));
}

// ------------------------------------------------------------------------------------------------------------------
// Parrainage
// ------------------------------------------------------------------------------------------------------------------

/**
 * Le prénom de l'ami tel qu'il s'écrit dans une phrase : le premier mot, sans possessif (« Antonio's » → « Antonio »)
 * ni ponctuation autour ; null s'il n'en reste rien.
 */
export function prenomAmi(prenom: string | null | undefined): string | null {
  const mot = String(prenom ?? "").trim().split(/\s+/)[0] ?? "";
  const propre = mot
    .replace(/['’`´]s$/i, "")
    .replace(/s['’`´]$/i, "s")
    .replace(/^[^\p{L}]+|[^\p{L}]+$/gu, "");
  return propre || null;
}

/**
 * « Your friend Antonio is now active: +$10 bonus with your next payment 🎉 » (sans prénom : « Your friend is now active… »).
 * 02/12 (Max) : plus « this Monday » : un posteur Ruul n'est plus payé chaque lundi ; le bonus part avec le prochain paiement.
 */
export function texteAmiActif(prenom: string | null | undefined, montant: number): string {
  const p = prenomAmi(prenom);
  const m = Number.isFinite(montant) && montant > 0 ? montant : 10;
  return `Your friend ${p ? `${p} ` : ""}is now active: +$${m} bonus with your next payment 🎉`;
}

/** Le prénom pour la note du bonus Upwork (« thank you for bringing Antonio to the team! »). */
export function prenomPourNote(prenom: string | null | undefined): string {
  return prenomAmi(prenom) ?? "your friend";
}

// ------------------------------------------------------------------------------------------------------------------
// 04/12 (Max, « fais des relances cohérentes ») : la règle GLOBALE, toutes familles et tous canaux confondus.
// Derrière le réglage relances_v2 (éteint par défaut) : sans lui, rien de ce qui suit n'est lu par les envois.
// ------------------------------------------------------------------------------------------------------------------

/**
 * Ce que compte la règle globale :
 *   - « annonce » : un rendez-vous du calendrier (« you start tomorrow » le dimanche soir, « you start today » le lundi
 *     matin) : au plus UNE par jour ;
 *   - « relance » : un rappel de quelque chose de pas fait (étape d'installation, post du jour, Ruul / Mellow…) : au plus
 *     UNE par jour, quelle que soit la famille ou le canal.
 * Le lundi du démarrage, l'annonce du matin et le rappel du soir (21 h) peuvent donc partir tous les deux : c'est le
 * calendrier voulu par Max. Tout le reste (bienvenue, réponses, paie, parrainage, message de fin) est hors règle.
 */
export type CategorieGlobale = "annonce" | "relance";

/** Une ligne du journal commun (relances_v2_journal, 0953) : d'où vient le message, son type, quand il est parti. */
export interface EnvoiJournal {
  /** « nudges », « whatsapp » ou « parcours » (ruul_parcours_envois). */
  source: string;
  type: string;
  at: string;
}

const ANNONCES: Record<string, ReadonlySet<string>> = {
  nudges: new Set(["v2_veille", "v2_jour_j", "lundi"]),
  whatsapp: new Set(["relance:start_posting_today"]),
  parcours: new Set(["demain"]),
};

const RELANCES: Record<string, ReadonlySet<string>> = {
  nudges: new Set([
    "relance", "relance_upwork", "acces", "connexion", "tiktok", "warmup", "warmup_lance", "warmup_bien_fait", "handle",
    "handle_upwork", "debut_mardi", "debut_mardi_upwork", "lundi_soir", "jeudi", "lien_introuvable", "v2_soir_lundi",
    "v2_quotidien",
  ]),
  whatsapp: new Set([
    "relance:contract_to_sign", "relance:account_ready", "relance:warmup_start", "relance:warmup_reminder",
    "relance:ruul_payment_setup", "relance:ruul_setup", "relance:no_posts_week", "relance:no_posts_this_week",
    "relance_cohorte", "join_signature_j1", "join_signature_j3", "join_signature_vendredi",
  ]),
  parcours: new Set([
    "jamais_connecte", "tiktok", "warmup", "slack", "ruul", "mellow", "samedi_ruul", "samedi_mellow", "relance_cohorte",
    "join_rappel", "identite_refusee",
  ]),
};

/**
 * La catégorie d'un message du journal pour la règle globale (null : hors règle). Les doublures d'une relance sur
 * WhatsApp ou par email (motif « compagnon:… ») ne comptent pas : la relance est déjà comptée une fois, par sa ligne
 * principale.
 */
export function categorieJournal(source: string, type: string | null | undefined): CategorieGlobale | null {
  const t = String(type ?? "").trim();
  if (!t || t.startsWith("compagnon:")) return null;
  if (ANNONCES[source]?.has(t)) return "annonce";
  if (RELANCES[source]?.has(t)) return "relance";
  return null;
}

export const HEURES_GLOBALES_DEFAUT = { debut: 9, fin: 22 } as const;

export interface FaitsGlobal {
  /** Le journal du posteur (au moins les 14 derniers jours). */
  journal: readonly EnvoiJournal[];
  /** Ce qui veut partir. */
  categorie: CategorieGlobale;
  maintenant: Date;
  /** Le fuseau du posteur (pays où il vit). */
  fuseau: string;
  /** Les heures locales permises [debut, fin). */
  heures?: { debut: number; fin: number };
  /** Les signes de vie du posteur (réponse, post publié, connexion…). */
  reactions?: readonly (string | null | undefined)[];
  maxSansReaction?: number;
}

/** La date (AAAA-MM-JJ), l'heure et le jour de la semaine (1 = lundi … 7 = dimanche) locaux d'un instant. */
export function localDe(instant: Date, fuseau: string): { date: string; heure: number; isoJour: number } {
  let p: Record<string, string>;
  try {
    p = Object.fromEntries(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: fuseau, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", hourCycle: "h23", weekday: "short",
      }).formatToParts(instant).map((x) => [x.type, x.value]),
    );
  } catch {
    // Fuseau inconnu : Paris, comme partout dans l'OS.
    return localDe(instant, "Europe/Paris");
  }
  const jours: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
  return { date: `${p.year}-${p.month}-${p.day}`, heure: Number(p.hour), isoJour: jours[p.weekday] ?? 1 };
}

/** Les messages du journal qui comptent (catégorie non nulle), avec leur catégorie. */
export function journalCompte(journal: readonly EnvoiJournal[]): { categorie: CategorieGlobale; at: string }[] {
  return journal.flatMap((e) => {
    const c = categorieJournal(e.source, e.type);
    return c && temps(e.at) !== null ? [{ categorie: c, at: e.at }] : [];
  });
}

/**
 * La règle globale. Pourquoi ce message ne part pas (null : il peut partir) :
 *   - hors des heures locales du posteur ;
 *   - un message de la même catégorie est déjà parti aujourd'hui (jour du posteur), sur n'importe quel canal ;
 *   - 3 messages (annonces et relances) partis depuis sa dernière réaction : plus rien (`plafond`).
 */
export function refusGlobal(f: FaitsGlobal): RefusGarde | null {
  const h = f.heures ?? HEURES_GLOBALES_DEFAUT;
  const ici = localDe(f.maintenant, f.fuseau);
  if (ici.heure < h.debut || ici.heure >= h.fin) {
    return { raison: `hors des heures du posteur (${ici.heure} h, permis ${h.debut} h–${h.fin} h)`, plafond: false };
  }
  const comptes = journalCompte(f.journal);
  if (comptes.some((e) => e.categorie === f.categorie && localDe(new Date(e.at), f.fuseau).date === ici.date)) {
    return {
      raison: f.categorie === "annonce" ? "déjà une annonce aujourd'hui" : "déjà une relance aujourd'hui (une par jour, tous canaux)",
      plafond: false,
    };
  }
  const depuis = plusRecente(f.reactions ?? []) ?? -Infinity;
  const sans = comptes.filter((e) => (temps(e.at) ?? -Infinity) > depuis).length;
  const max = f.maxSansReaction ?? MAX_SANS_REACTION;
  if (sans >= max) return { raison: `${sans} messages sans réaction : plus de relance`, plafond: true };
  return null;
}
