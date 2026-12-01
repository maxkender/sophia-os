/**
 * 30/11 (Max) : la relance groupée ponctuelle d'une cohorte (action « relance_cohorte » de la fonction ruul).
 * Un seul message par personne (email, plus WhatsApp si elle a donné son accord), avec seulement ce qui lui manque :
 *   a) jamais connecté : « Log in to your dashboard » + son login et son lien personnel « Set my password » ;
 *   b) pas de warm-up lancé : « Start your warm-up today » + les étapes du warm-up ;
 *   c) posteur Ruul pas READY : « Finish your Ruul setup to get paid » + son lien Ruul + l'étape qui bloque.
 * Ici, rien ne touche la base ni le réseau (testé dans relance_cohorte_test.ts). Les textes reprennent ceux des
 * emails du parcours (parcours_ruul.ts) : mêmes étapes, mêmes mots. Jamais « bot », « IA » ni « automatique ».
 */
import { LIEN_RUUL, objetRelanceRuul, resteRuul } from "./parcours_ruul.ts";
import { salutation } from "./ruul_rappel_reportes.ts";
import type { TypeRelance } from "./whatsapp_relances.ts";

export type SectionRelance = "connexion" | "warmup" | "ruul";
export const ORDRE_SECTIONS: readonly SectionRelance[] = ["connexion", "warmup", "ruul"];

/** Ce que l'OS sait d'une recrue de la cohorte, au moment de la relance. */
export interface RecrueCohorte {
  poster_id: string;
  /** Connecté au moins une fois (premiere_connexion_at, sinon auth.users.last_sign_in_at). */
  connecte: boolean;
  /** Un compte perso a son warm-up lancé (comptes.warmup_started_at). */
  warmup_lance: boolean;
  canal_paie: string | null;
  ruul_onboarding: string | null;
  /** Écarté de Ruul (ruul_ne_pas_inviter, ruul_retire_at) : pas de partie Ruul. */
  ruul_ecarte?: boolean;
  relances_stop_at: string | null;
  ne_plus_contacter: boolean;
  /** Arrêt en cours (arrets non annulé). */
  arrete?: boolean;
  /** En pause, ou demande d'arrêt en attente de décision. */
  en_pause?: boolean;
  /** Cette relance lui est déjà partie aujourd'hui (journal ruul_parcours_envois). */
  deja_aujourdhui: boolean;
  /** Une adresse email joignable (jamais le login @sophia.com). */
  email: boolean;
  /** Un numéro WhatsApp avec accord (opt-in, pas d'opt-out). */
  whatsapp: boolean;
  /** Posteur de Join dont Join fait les rappels (join_voix_posteurs). */
  voix_join?: boolean;
}

/** Ce qui manque, dans l'ordre : connexion, warm-up, Ruul. Jamais connecté : le warm-up manque aussi (il se lance une fois connecté). */
export function sectionsRelance(r: Pick<RecrueCohorte, "connecte" | "warmup_lance" | "canal_paie" | "ruul_onboarding" | "ruul_ecarte">): SectionRelance[] {
  const s: SectionRelance[] = [];
  if (!r.connecte) s.push("connexion");
  if (!r.warmup_lance) s.push("warmup");
  if (r.canal_paie === "ruul" && !r.ruul_ecarte && String(r.ruul_onboarding ?? "").toUpperCase() !== "READY") s.push("ruul");
  return s;
}

/**
 * Le cas, avec les lettres de la demande de Max : a = jamais connecté, b = connecté sans warm-up, c = Ruul pas READY
 * (ou en cours de vérification). « a+c », « b+c »… ; null : rien ne manque.
 */
export function casRelance(sections: readonly SectionRelance[]): string | null {
  const l: string[] = [];
  if (sections.includes("connexion")) l.push("a");
  else if (sections.includes("warmup")) l.push("b");
  if (sections.includes("ruul")) l.push("c");
  return l.length ? l.join("+") : null;
}

/** Pourquoi cette personne ne reçoit rien (null : elle reçoit la relance). */
export function exclusionRelance(r: RecrueCohorte, sections: readonly SectionRelance[], o: { exclureVoixJoin?: boolean } = {}): string | null {
  if (r.relances_stop_at) return "STOP demandé";
  if (r.ne_plus_contacter) return "ne plus contacter";
  if (r.arrete) return "arrêt en cours";
  if (r.en_pause) return "en pause ou demande d'arrêt en attente";
  if (!sections.length) return "rien ne manque";
  if (o.exclureVoixJoin && r.voix_join) return "Join fait ses rappels";
  if (r.deja_aujourdhui) return "déjà relancé aujourd'hui";
  if (!r.email && !r.whatsapp) return "ni email joignable ni WhatsApp avec accord";
  return null;
}

/** Les données d'un message (anglais ; traduit ensuite dans la langue du posteur). */
export interface DonneesRelanceCohorte {
  prenom: string | null;
  dashboard: string;
  /** Le login (@sophia.com). */
  login: string | null;
  /** Le lien personnel « Set my password » (ou {lien_mot_de_passe}, remplacé à l'envoi). */
  lienMotDePasse: string;
  handle: string | null;
  ruul_onboarding: string | null;
  ruul_email: string | null;
  /** Le lien Ruul personnel (onboarding) ; absent : l'inscription sur app.ruul.io. */
  ruul_lien: string | null;
}

export const TITRES_SECTIONS: Record<SectionRelance, string> = {
  connexion: "Log in to your dashboard",
  warmup: "Start your warm-up today",
  ruul: "Finish your Ruul setup to get paid",
};

function sectionConnexion(d: DonneesRelanceCohorte): string {
  return [
    TITRES_SECTIONS.connexion,
    "You haven't logged in yet. Here are your login details again:",
    `- Dashboard: ${d.dashboard}`,
    ...(d.login ? [`- Login: ${d.login}`] : []),
    `- Password: set it with your personal link ${d.lienMotDePasse}`,
  ].join("\n");
}

function sectionWarmup(d: DonneesRelanceCohorte, avecConnexion: boolean): string {
  const handle = (d.handle ?? "").replace(/^@/, "").trim();
  return [
    TITRES_SECTIONS.warmup,
    avecConnexion ? "1. Log in to your dashboard (details above)." : `1. Open your dashboard: ${d.dashboard}`,
    handle
      ? `2. If it's not done yet, create your TikTok account with this exact name: @${handle}. The name, bio and photo are on your dashboard.`
      : "2. If it's not done yet, create your TikTok account with the exact name shown on your dashboard.",
    "3. Click « Start warmup » on your dashboard.",
    "4. Follow at least 5 accounts and use TikTok normally for a few minutes a day.",
  ].join("\n");
}

/** Le lien Ruul du message : le lien personnel, sinon l'inscription (app.ruul.io/register). */
export function lienRuulMessage(d: Pick<DonneesRelanceCohorte, "ruul_lien">): string {
  return (d.ruul_lien ?? "").trim() || LIEN_RUUL;
}

function sectionRuul(d: DonneesRelanceCohorte): string {
  const pasInscrit = !["PENDING_KYC", "PENDING_COLLECTION_ACCOUNT", "PENDING_AGREEMENTS"].includes(String(d.ruul_onboarding ?? "").toUpperCase());
  return [
    TITRES_SECTIONS.ruul,
    // L'étape qui bloque, selon le statut lu chez Ruul (le même texte que les relances Ruul du parcours).
    resteRuul(d.ruul_onboarding),
    ...(pasInscrit && d.ruul_email ? [`Use exactly this email: ${d.ruul_email}`] : []),
    `Your personal Ruul link: ${lienRuulMessage(d)}`,
    "You don't need Ruul to start posting — it's only to get paid.",
  ].join("\n");
}

/** L'objet : celui des relances Ruul quand seul Ruul manque, sinon les étapes qui manquent. */
export function objetRelanceCohorte(sections: readonly SectionRelance[], onboarding: string | null): string {
  if (sections.length === 1 && sections[0] === "ruul") return objetRelanceRuul(onboarding);
  const parts = sections.map((s) => s === "connexion" ? "log in to your dashboard" : s === "warmup" ? "start your warm-up today" : "finish your Ruul setup");
  const liste = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}` : parts[0] ?? "";
  return `Your next steps: ${liste}`;
}

/**
 * Le message anglais : salutation, une phrase, puis une partie par chose qui manque (un paragraphe chacune). Le pied
 * (phrase Help, « The Vik Studios team », « I do not wish to continue ») est ajouté au rendu de l'email.
 */
export function texteRelanceCohorte(
  sections: readonly SectionRelance[],
  d: DonneesRelanceCohorte,
): { objet: string; corps: string; bouton: { texte: string; lien: string } } {
  const s = ORDRE_SECTIONS.filter((x) => sections.includes(x));
  const intro = s.length > 1 ? "A few things are still missing on your side. Here's what to do:" : "One thing is still missing on your side:";
  const parties = s.map((x) => x === "connexion" ? sectionConnexion(d) : x === "warmup" ? sectionWarmup(d, s.includes("connexion")) : sectionRuul(d));
  const bouton = s.length === 1 && s[0] === "ruul"
    ? { texte: "Open my Ruul setup", lien: lienRuulMessage(d) }
    : { texte: "Open my dashboard", lien: d.dashboard };
  return { objet: objetRelanceCohorte(s, d.ruul_onboarding), corps: [salutation(d.prenom), intro, ...parties].join("\n\n"), bouton };
}

/**
 * Le modèle WhatsApp (un seul message, hors fenêtre de 24 h) : celui de la première chose qui manque.
 * Le warm-up prend l'ancien modèle « warmup_reminder » (le v2 « warmup_start » parle d'une échéance déjà passée).
 */
export function typeWhatsAppRelance(sections: readonly SectionRelance[]): TypeRelance | null {
  if (sections.includes("connexion")) return "account_ready";
  if (sections.includes("warmup")) return "warmup_start";
  if (sections.includes("ruul")) return "ruul_payment_setup";
  return null;
}

/** Les modèles écartés pour cette relance (forcer le repli) : le v2 du warm-up, dont l'échéance est passée. */
export const MODELES_ECARTES_RELANCE: readonly string[] = ["warmup_start"];

/** Le texte libre WhatsApp (fenêtre de 24 h ouverte) : le même message, signé. */
export function texteWhatsAppRelance(corps: string, signature = "Vik Studios team"): string {
  const t = corps.trimEnd();
  return t.endsWith(signature) ? t : `${t}\n\n${signature}`;
}

/** Le bilan par cas (a, b, c, a+c…) et par exclusion. */
export function compter<T>(liste: readonly T[], cle: (x: T) => string | null): Record<string, number> {
  const r: Record<string, number> = {};
  for (const x of liste) {
    const k = cle(x);
    if (k) r[k] = (r[k] ?? 0) + 1;
  }
  return r;
}
