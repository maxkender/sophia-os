/**
 * 04/12 (Max) : « fais des relances cohérentes, sois smart ». Les relances v2, la partie sans réseau ni base (testée
 * dans relances_v2_test.ts). Tout est derrière le réglage `relances_v2` ({ "mode": "off" } par défaut) : sur off, rien
 * de ce module n'est utilisé et les relances d'avant partent exactement comme avant.
 *
 * Le calendrier (heure du pays où vit le posteur) :
 *   - dimanche soir (19 h) : « you start tomorrow » à la cohorte qui démarre le lendemain, avec ce qui manque encore ;
 *   - lundi matin (10 h) : « you start today », avec le lien de son premier post du jour ;
 *   - lundi soir (21 h) : le premier jour, aucun post publié : « you haven't posted today's post yet » ;
 *   - chaque jour (18 h) : les posts du jour pas faits (posteur déjà démarré) : un seul rappel ;
 *   - plus de nudge « performance » du jeudi.
 * Chaque relance part sur WhatsApp ET par email (même contenu, langue du posteur), en plus du canal qui existait déjà
 * (Slack, ou Upwork pour un posteur payé sur Upwork), jamais deux fois sur le même canal.
 * Règle commune à toutes les familles (garde_relances.ts, refusGlobal) : une relance par jour au plus, dans les heures
 * locales, plus rien après 3 messages sans réaction, jamais à un posteur STOP / « ne plus contacter » / désactivé /
 * contrat terminé (relances_bloquees). Les textes ne parlent jamais de bot, d'IA ni d'automatisation.
 */
import { type CategorieGlobale, localDe } from "./garde_relances.ts";
import { fuseauDuPays } from "./whatsapp.ts";

/**
 * Les fuseaux des pays où vivent nos posteurs et que fuseauDuPays (whatsapp.ts, surtout l'Europe) ne connaît pas :
 * l'heure locale doit être celle du posteur (un posteur au Kenya n'est pas à l'heure de Paris).
 */
const FUSEAUX_EN_PLUS: Record<string, string> = {
  KE: "Africa/Nairobi", NG: "Africa/Lagos", GH: "Africa/Accra", ZA: "Africa/Johannesburg", UG: "Africa/Kampala",
  TZ: "Africa/Dar_es_Salaam", RW: "Africa/Kigali", ET: "Africa/Addis_Ababa", CM: "Africa/Douala", CI: "Africa/Abidjan",
  SN: "Africa/Dakar", EG: "Africa/Cairo", DZ: "Africa/Algiers", ZW: "Africa/Harare", ZM: "Africa/Lusaka",
  PH: "Asia/Manila", IN: "Asia/Kolkata", PK: "Asia/Karachi", BD: "Asia/Dhaka", ID: "Asia/Jakarta", VN: "Asia/Ho_Chi_Minh",
  TH: "Asia/Bangkok", MY: "Asia/Kuala_Lumpur", LK: "Asia/Colombo", NP: "Asia/Kathmandu", AE: "Asia/Dubai", SA: "Asia/Riyadh",
  LB: "Asia/Beirut", JO: "Asia/Amman", GE: "Asia/Tbilisi", AM: "Asia/Yerevan", AZ: "Asia/Baku", KZ: "Asia/Almaty",
  KR: "Asia/Seoul", CN: "Asia/Shanghai", AU: "Australia/Sydney", NZ: "Pacific/Auckland", CA: "America/Toronto",
  CL: "America/Santiago", PE: "America/Lima", VE: "America/Caracas", EC: "America/Guayaquil", UY: "America/Montevideo",
  PY: "America/Asuncion", BO: "America/La_Paz", CR: "America/Costa_Rica", DO: "America/Santo_Domingo", GT: "America/Guatemala",
  JM: "America/Jamaica", BY: "Europe/Minsk", RU: "Europe/Moscow", IS: "Atlantic/Reykjavik", MT: "Europe/Malta",
};

/** Le fuseau du pays où vit le posteur (code ISO à 2 lettres) ; Europe/Paris par défaut. */
export function fuseauV2(pays: string | null | undefined): string {
  const p = String(pays ?? "").trim().toUpperCase();
  return FUSEAUX_EN_PLUS[p] ?? fuseauDuPays(p);
}

// ------------------------------------------------------------------------------------------------------------------
// Le réglage
// ------------------------------------------------------------------------------------------------------------------

export type ModeV2 = "off" | "test" | "on";

export interface ReglageV2 {
  mode: ModeV2;
  /** Les heures locales de chaque moment du calendrier. */
  heures: { veille: number; jour_j: number; soir_lundi: number; quotidien: number };
  /** La fenêtre locale permise pour toute relance [debut, fin). */
  fenetre: { debut: number; fin: number };
  /** Messages sans réaction avant l'arrêt des relances. */
  max_sans_reaction: number;
  /** Les canaux ajoutés à chaque relance. */
  canaux: { whatsapp: boolean; email: boolean };
}

export const REGLAGE_V2_DEFAUT: ReglageV2 = {
  mode: "off",
  heures: { veille: 19, jour_j: 10, soir_lundi: 21, quotidien: 18 },
  fenetre: { debut: 9, fin: 22 },
  max_sans_reaction: 3,
  canaux: { whatsapp: true, email: true },
};

const heure = (x: unknown, d: number) => {
  const n = Number(x);
  return x !== null && x !== undefined && x !== "" && Number.isInteger(n) && n >= 0 && n <= 23 ? n : d;
};

/** Le réglage relances_v2 lu depuis sa valeur jsonb ; tout ce qui n'est pas compris vaut « off ». */
export function lireReglageV2(v: unknown): ReglageV2 {
  const o = v && typeof v === "object" ? (v as Record<string, unknown>) : {};
  const brut = typeof v === "string" ? v : o.mode;
  const mode: ModeV2 = brut === "on" || brut === "test" ? brut : "off";
  const h = (o.heures && typeof o.heures === "object" ? o.heures : {}) as Record<string, unknown>;
  const f = (o.fenetre && typeof o.fenetre === "object" ? o.fenetre : {}) as Record<string, unknown>;
  const c = (o.canaux && typeof o.canaux === "object" ? o.canaux : {}) as Record<string, unknown>;
  const d = REGLAGE_V2_DEFAUT;
  const debut = heure(f.debut, d.fenetre.debut);
  const fin = Math.max(debut + 1, Number.isInteger(Number(f.fin)) && Number(f.fin) <= 24 && f.fin !== null ? Number(f.fin) : d.fenetre.fin);
  const max = Number(o.max_sans_reaction);
  return {
    mode,
    heures: {
      veille: heure(h.veille, d.heures.veille),
      jour_j: heure(h.jour_j, d.heures.jour_j),
      soir_lundi: heure(h.soir_lundi, d.heures.soir_lundi),
      quotidien: heure(h.quotidien, d.heures.quotidien),
    },
    fenetre: { debut, fin },
    max_sans_reaction: Number.isInteger(max) && max >= 1 ? max : d.max_sans_reaction,
    canaux: { whatsapp: c.whatsapp !== false, email: c.email !== false },
  };
}

/** Vrai : les relances v2 décident (mode on). Le mode test ne fait que noter ce qui partirait. */
export const v2Actif = (r: Pick<ReglageV2, "mode">) => r.mode === "on";

// ------------------------------------------------------------------------------------------------------------------
// Le calendrier
// ------------------------------------------------------------------------------------------------------------------

export type TypeV2 = "veille" | "jour_j" | "soir_lundi" | "quotidien";

/** L'ordre de priorité de toutes les familles (la plus importante d'abord). */
export const PRIORITES = ["jour_j", "soir_lundi", "veille", "quotidien", "setup", "paiement", "autre"] as const;
export type FamilleV2 = (typeof PRIORITES)[number];

export const CATEGORIE_V2: Record<TypeV2, CategorieGlobale> = {
  veille: "annonce",
  jour_j: "annonce",
  soir_lundi: "relance",
  quotidien: "relance",
};

/** Un post prévu d'un compte actif du posteur (passages). */
export interface PostV2 {
  compte_id: string;
  /** date_publication_prevue (AAAA-MM-JJ). */
  date: string;
  publie: boolean;
  /** posts.id : le lien du dashboard (/posts/<id>). */
  post_id: string | null;
  /** Le premier jour de posts du compte (le plus petit date_publication_prevue). */
  premier_jour: string | null;
}

export interface FaitsV2 {
  poster_id: string;
  prenom: string | null;
  fuseau: string;
  cohorte_lundi: string | null;
  /** debut_choix du lundi de la cohorte : « reporter » ou « mardi » : il ne démarre pas ce lundi. */
  choix_debut: string | null;
  /** Rouge dimanche minuit (recrues_rouges de la cohorte) : il ne démarre pas ce lundi. */
  rouge: boolean;
  posts: readonly PostV2[];
}

export interface CandidatV2 {
  type: TypeV2;
  /** La date locale du posteur (la période de la relance : une par type et par jour). */
  periode: string;
  /** Le post à ouvrir (premier post du jour pas publié), s'il y en a un. */
  post_id: string | null;
  /** Posts du jour encore à publier (quotidien). */
  restants: number;
}

function ajouterJour(jour: string, n: number): string {
  return new Date(Date.parse(`${jour}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
}

/** Démarre-t-il vraiment ce lundi (cohorte, pas reporté, pas « Start Tuesday », pas rouge) ? */
export function demarreLe(f: Pick<FaitsV2, "cohorte_lundi" | "choix_debut" | "rouge">, lundi: string): boolean {
  return f.cohorte_lundi === lundi && f.choix_debut !== "reporter" && f.choix_debut !== "mardi" && !f.rouge;
}

/** Le premier jour de posts d'un compte tombe aujourd'hui (nouvelle cohorte, ou 2e compte d'un Double). */
function premierJour(f: FaitsV2, jour: string): boolean {
  return f.posts.some((p) => p.date === jour && p.premier_jour === jour);
}

/**
 * Le rendez-vous du calendrier dû maintenant pour ce posteur (null : aucun), avant les garde-fous. Chaque moment
 * s'ouvre à son heure locale et reste ouvert jusqu'à la fin de la fenêtre (le cron passe toutes les 15 min ; la clé
 * du jour empêche tout second envoi).
 */
export function calendrierDu(f: FaitsV2, maintenant: Date, r: Pick<ReglageV2, "heures" | "fenetre">): CandidatV2 | null {
  const ici = localDe(maintenant, f.fuseau);
  const fin = r.fenetre.fin;
  const ouvert = (h: number, jusqua = fin) => ici.heure >= h && ici.heure < jusqua;
  const duJour = f.posts.filter((p) => p.date === ici.date);
  const aFaire = duJour.filter((p) => !p.publie);
  const premierAFaire = aFaire.find((p) => p.post_id)?.post_id ?? duJour.find((p) => p.post_id)?.post_id ?? null;
  const base = { periode: ici.date, post_id: premierAFaire, restants: aFaire.length };

  // Dimanche soir : la cohorte de demain.
  if (ici.isoJour === 7 && ouvert(r.heures.veille) && demarreLe(f, ajouterJour(ici.date, 1))) {
    return { ...base, type: "veille", post_id: null, restants: 0 };
  }
  // Le premier jour de posts : le lundi de la cohorte, ou le premier jour de posts d'un compte (2e compte d'un Double,
  // warm-up fini un mardi : 0950), quel que soit le jour de la semaine.
  const demarreAujourdhui = (ici.isoJour === 1 && demarreLe(f, ici.date)) || premierJour(f, ici.date);
  if (demarreAujourdhui) {
    // Lundi matin : « you start today » (jusqu'à 3 h après l'heure prévue : un « today » l'après-midi n'a plus de sens).
    if (ouvert(r.heures.jour_j, Math.min(fin, r.heures.jour_j + 3)) && duJour.length > 0 && aFaire.length === duJour.length) {
      return { ...base, type: "jour_j" };
    }
    // Lundi soir (21 h) : rien de publié le premier jour.
    if (ouvert(r.heures.soir_lundi) && duJour.length > 0 && aFaire.length === duJour.length) return { ...base, type: "soir_lundi" };
    // Le premier jour, pas de rappel de 18 h : celui de 21 h le remplace.
    return null;
  }
  // Chaque jour (18 h) : déjà démarré, des posts du jour pas faits.
  if (ouvert(r.heures.quotidien) && aFaire.length > 0 && f.posts.some((p) => p.premier_jour !== null && p.premier_jour < ici.date)) {
    return { ...base, type: "quotidien" };
  }
  return null;
}

/**
 * Les relances WhatsApp de la fonction whatsapp (whatsapp_relances.ts) qui ne partent plus d'elle quand les relances
 * v2 sont sur on, parce que le calendrier ou la doublure WhatsApp des relances d'installation les remplace :
 *   start_posting_today → « you start today » (lundi matin) ; no_posts_week → plus de nudge du jeudi ;
 *   account_ready, warmup_start → la relance d'installation du jour, doublée sur WhatsApp et par email.
 * Les autres (contract_to_sign, ruul_payment_setup) suivent la règle commune ; welcome_start est une bienvenue.
 */
export const WHATSAPP_REMPLACEES_V2: ReadonlySet<string> = new Set(["start_posting_today", "no_posts_week", "account_ready", "warmup_start"]);

/** Le refus v2 d'une relance de la fonction whatsapp avant la règle commune (null : elle suit la règle commune). */
export function refusWhatsAppV2(type: string): string | null {
  if (type === "no_posts_week") return "relances v2 : plus de nudge du jeudi";
  if (WHATSAPP_REMPLACEES_V2.has(type)) return "relances v2 : remplacée (calendrier ou relance du jour doublée)";
  return null;
}

/**
 * Les emails du parcours Ruul / Mellow (parcours_ruul.ts) : « demain » (dimanche 20 h) est remplacé par l'annonce v2
 * du dimanche soir ; les relances suivent la règle commune et sont doublées sur WhatsApp ; le reste (bienvenue,
 * report, désactivation, cartes, arrêt…) ne change pas.
 */
export function roleParcoursV2(type: string): "remplace" | "relance" | "hors" {
  if (type === "demain") return "remplace";
  if (["jamais_connecte", "tiktok", "warmup", "slack", "ruul", "mellow", "samedi_ruul", "samedi_mellow", "relance_cohorte", "join_rappel"].includes(type)) {
    return "relance";
  }
  return "hors";
}

/** Le plus prioritaire de plusieurs candidats (null : aucun). */
export function plusPrioritaire<T extends { famille: FamilleV2 }>(candidats: readonly T[]): T | null {
  return [...candidats].sort((a, b) => PRIORITES.indexOf(a.famille) - PRIORITES.indexOf(b.famille))[0] ?? null;
}

/**
 * Une relance d'installation (setup) ne part pas le jour où le calendrier parle déjà au posteur : le dimanche avant
 * son démarrage (l'annonce du soir dit ce qui manque) et le lundi du démarrage (annonce du matin, rappel du soir).
 * Rend la raison, ou null.
 */
export function refusPrioriteSetup(
  f: Pick<FaitsV2, "cohorte_lundi" | "choix_debut" | "rouge" | "fuseau">, maintenant: Date,
): string | null {
  const ici = localDe(maintenant, f.fuseau);
  if (ici.isoJour === 7 && demarreLe(f, ajouterJour(ici.date, 1))) return "dimanche avant le démarrage : l'annonce du soir dit ce qui manque";
  if (ici.isoJour === 1 && demarreLe(f, ici.date)) return "lundi du démarrage : le calendrier parle au posteur";
  return null;
}

// ------------------------------------------------------------------------------------------------------------------
// Les textes (anglais ; traduits dans la langue du posteur à l'envoi, comme les autres emails)
// ------------------------------------------------------------------------------------------------------------------

export const DASHBOARD_V2_RELANCES = "https://sophia-marketing-orga.vercel.app";

export const lienPost = (postId: string | null) => postId ? `${DASHBOARD_V2_RELANCES}/posts/${postId}` : DASHBOARD_V2_RELANCES;

const prenomDe = (p: string | null | undefined) => (p ?? "").trim().split(/\s+/)[0] || "there";

export interface TexteV2 {
  objet: string;
  corps: string;
  /** Une ligne, pour la variable du modèle WhatsApp (pas de retour à la ligne : refusé par Meta). */
  ligne: string;
  lien: string;
}

/** Le texte de chaque rendez-vous du calendrier. `manque` : ce qui manque encore (veille), en anglais. */
export function texteV2(type: TypeV2, o: { prenom: string | null; post_id?: string | null; manque?: string | null; restants?: number }): TexteV2 {
  const p = prenomDe(o.prenom);
  const lien = lienPost(o.post_id ?? null);
  switch (type) {
    case "veille": {
      const manque = (o.manque ?? "").trim();
      return {
        objet: "You start posting tomorrow",
        corps: `Hi ${p}, you start posting tomorrow (Monday)! 🎉\n\n` +
          (manque ? `Before then, one thing is still missing: ${manque}.\n\n` : "Everything is ready on your side.\n\n") +
          `Tomorrow morning, your first posts will be waiting for you on your dashboard: ${DASHBOARD_V2_RELANCES}`,
        ligne: manque ? `you start posting tomorrow. Still missing: ${manque}` : "you start posting tomorrow, everything is ready",
        lien: DASHBOARD_V2_RELANCES,
      };
    }
    case "jour_j":
      return {
        objet: "You start posting today",
        corps: `Hi ${p}, today is your first posting day! 🚀\n\n` +
          `Your first post is ready: ${lien}\n\n` +
          "Download the slides, post them on TikTok with the caption shown, then paste the link of your post on your dashboard.",
        ligne: `today is your first posting day, your first post is ready: ${lien}`,
        lien,
      };
    case "soir_lundi":
      return {
        objet: "You haven't posted today's post yet",
        corps: `Hi ${p}, you haven't posted today's post yet.\n\n` +
          `It's still time: ${lien}\n\n` +
          "Post it on TikTok, then paste the link on your dashboard. If something is blocking you, click Help on your dashboard.",
        ligne: `you haven't posted today's post yet, it's still time: ${lien}`,
        lien,
      };
    case "quotidien": {
      const n = Math.max(1, o.restants ?? 1);
      const quoi = n > 1 ? `${n} posts for today are` : "your post for today is";
      return {
        objet: "Today's post is waiting for you",
        corps: `Hi ${p}, ${quoi} still waiting for you: ${lien}\n\n` +
          "Post on TikTok, then paste the link on your dashboard. You're paid for the posts you publish.",
        ligne: `${quoi} still waiting for you: ${lien}`,
        lien,
      };
    }
  }
}

/**
 * La ligne d'une relance d'installation pour le modèle WhatsApp `next_step_reminder` (le texte complet part par
 * email). Les éléments de relance_jour.ts ; inconnu : le dashboard.
 */
export function ligneEtape(element: string | null | undefined): string {
  switch (element) {
    case "connexion":
      return "log in to your dashboard and set your password";
    case "tiktok":
      return "create your TikTok account (the name is on your dashboard)";
    case "warmup":
      return "click \"Start warmup\" on your dashboard";
    case "follows":
      return "follow 5 accounts once with your TikTok account, then use TikTok for a few minutes a day (watch, like)";
    case "slack":
      return "join our Slack with your personal email";
    default:
      return "open your dashboard to see your next step";
  }
}

/** La ligne WhatsApp (modèle next_step_reminder) d'une relance du parcours Ruul / Mellow / Join. */
export function ligneParcours(type: string): string {
  switch (type) {
    case "jamais_connecte":
      return ligneEtape("connexion");
    case "tiktok":
    case "warmup":
    case "slack":
      return ligneEtape(type);
    case "ruul":
    case "samedi_ruul":
      return "finish your Ruul setup so we can pay you (check your email for the steps)";
    case "mellow":
    case "samedi_mellow":
      return "finish your Mellow setup so we can pay you (check your email for the steps)";
    default:
      return ligneEtape(null);
  }
}

/** Une variable de modèle WhatsApp propre (règle Meta) : une ligne, sans tabulation ni espaces répétés, 900 caractères au plus. */
export function variableWhatsApp(x: string): string {
  return x.replace(/\s+/g, " ").trim().slice(0, 900);
}

// ------------------------------------------------------------------------------------------------------------------
// Les modèles WhatsApp (à soumettre à Meta : PAS dans MODELES_V2, rien ne part chez Meta sans l'OK de Max)
// ------------------------------------------------------------------------------------------------------------------

/** Le modèle WhatsApp de chaque relance v2 (le nom chez Meta). */
export const MODELE_V2: Record<TypeV2 | "setup", string> = {
  veille: "start_tomorrow",
  jour_j: "start_today_first_post",
  soir_lundi: "post_not_done_today",
  quotidien: "post_not_done_today",
  setup: "next_step_reminder",
};

/** Les variables du modèle : le prénom, puis la ligne. */
export function variablesV2(prenom: string | null, ligne: string): string[] {
  return [prenomDe(prenom), variableWhatsApp(ligne)];
}
