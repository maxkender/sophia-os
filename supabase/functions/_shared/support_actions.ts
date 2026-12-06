/**
 * support_actions (05/12, Max : « le bot doit FAIRE au lieu de promettre ») — les actions du support, une par besoin
 * fréquent des posteurs, appelées par l'admin, Max ou le bot (cerveau du support, derrière son propre réglage).
 *
 * INTERFACE (pour le cerveau et pour la fonction support, action « action_executer ») :
 *
 *   executerActionSupport(port, {
 *     action,          // un nom de ACTIONS_SUPPORT (ci-dessous)
 *     poster_id,       // uuid du posteur concerné
 *     demande_id?,     // uuid de sa demande support (journal)
 *     parametres?,     // seulement les clés permises pour cette action (PARAMETRES_PERMIS)
 *     simulation?,     // vrai par défaut : rien n'est écrit ni envoyé (lecture seule)
 *     par,             // "bot" | "max" | "admin:<uuid>"
 *   }) → ResultatActionSupport {
 *     ok, action, simulation,
 *     statut,          // fait | simule | rien_a_faire | a_demander | a_preciser | refuse | erreur
 *     texte_posteur,   // texte COURT en anglais pour le posteur (null : rien à lui dire, un humain reprend)
 *     escalade,        // vrai : un humain doit reprendre (interdit, décision, erreur)
 *     raison,          // en français, pour l'équipe
 *     detail,          // ce qui a été lu / fait
 *     journal_id,      // la ligne de support_actions_journal (une par appel, refus et simulations compris)
 *   }
 *
 *   La fonction ne lève jamais : une erreur devient { ok: false, statut: "erreur", escalade: true }. Le texte_posteur
 *   n'est JAMAIS envoyé ici : l'appelant l'envoie (support, action « repondre ») s'il le veut.
 *
 * LES ACTIONS (parametres) :
 *   mellow_renvoyer_invitation {}           jamais invité : l'invitation part (mellow « inviter », ce posteur seul) ;
 *                                           invité, pas inscrit : synchro, puis le lien de l'invitation redonné
 *                                           (Mellow refuse une 2e invitation à la même adresse) ; inscrit : rien à faire.
 *   mellow_changer_email { email }          nouvelle invitation à une autre adresse (mellow « reinviter ») ; refusée
 *                                           pour Outlook / Hotmail / Live / MSN ou « + » / « - » (on redemande une adresse),
 *                                           pour une adresse déjà liée à un autre profil, ou un posteur déjà inscrit.
 *   mellow_synchroniser {}                  relit chez Mellow ce posteur seul (mellow « poster_sync ») : inscrit, profil,
 *                                           moyen de paiement, prêt ; le texte dit l'étape suivante.
 *   post_remplacer { post_id, motif? }      un post au son indisponible / au lien cassé, à lui, pas publié, pas un test
 *                                           ni une vidéo, prévu aujourd'hui ou plus tard (Paris) : remplacé
 *                                           (revoquer-post, sans_rejet : le slideshow reste pour les autres).
 *   warmup_recompter { compte_id? }         relit sur TikTok (ckd « releve_compte ») ses comptes en warm-up, puis
 *                                           compte_pret (5 abonnements au moins).
 *   post_corriger_lien { url, post_id? }    rattache un lien TikTok valide (@ du compte, id jamais vu ailleurs) au bon
 *                                           post (post_id, ou le seul post sans lien des 7 derniers jours) ; jamais
 *                                           sur une semaine payée, ni si cela changerait une paie déjà calculée.
 *   paie_statut { semaine? }                lecture : semaine (en cours par défaut), posts faits / manqués, montant
 *                                           calculé, date de paiement, statut Mellow / Ruul / Upwork.
 *
 * GARDE-FOUS (dans le code, avant tout appel) :
 *   - INTERDIT, toujours refusé et escaladé : tout ce qui touche à un montant, un paiement, un jalon (milestone),
 *     un bonus ou la suppression / désactivation d'un compte (nom d'action ou clé de paramètre).
 *   - Seules les actions et les clés de paramètres listées ici ; « par » ∈ bot | max | admin:<uuid>.
 *   - Exécution (simulation: false) : seulement si reglages.support_actions = { mode: "on" } ; pour « bot », aussi
 *     hors pause des actions automatiques (automation_pause). Les lectures (paie_statut) ne demandent rien.
 *   - Textes au posteur en anglais, sans les mots bot / AI / automatic.
 */
import { emailRefuseParMellow, etapeMellow, type SuiviMellow, TEXTES_MELLOW, texteEtapeMellow } from "./mellow_bot.ts";

export const ACTIONS_SUPPORT = [
  "mellow_renvoyer_invitation",
  "mellow_changer_email",
  "mellow_synchroniser",
  "post_remplacer",
  "warmup_recompter",
  "post_corriger_lien",
  "paie_statut",
] as const;
export type ActionSupport = typeof ACTIONS_SUPPORT[number];

/** Les clés permises par action (toute autre clé est refusée). */
export const PARAMETRES_PERMIS: Record<ActionSupport, readonly string[]> = {
  mellow_renvoyer_invitation: [],
  mellow_changer_email: ["email"],
  mellow_synchroniser: [],
  post_remplacer: ["post_id", "motif"],
  warmup_recompter: ["compte_id"],
  post_corriger_lien: ["url", "post_id"],
  paie_statut: ["semaine"],
};

/** Les actions en lecture seule : jamais d'écriture, pas besoin du réglage. */
export const ACTIONS_LECTURE: readonly ActionSupport[] = ["paie_statut"];

/** Pour le cerveau : une ligne par action (français). */
export const CATALOGUE_ACTIONS: Record<ActionSupport, string> = {
  mellow_renvoyer_invitation: "Renvoyer l'invitation Mellow à la même adresse (ou le lien d'inscription si déjà invité).",
  mellow_changer_email: "Inviter sur Mellow à une nouvelle adresse donnée par le posteur ({ email }).",
  mellow_synchroniser: "Relire chez Mellow l'état du posteur (inscrit, profil, moyen de paiement, prêt).",
  post_remplacer: "Remplacer un post pas encore publié au son indisponible ou au lien cassé ({ post_id, motif? }).",
  warmup_recompter: "Recompter sur TikTok les abonnements des comptes en warm-up ({ compte_id? }).",
  post_corriger_lien: "Rattacher le lien TikTok donné par le posteur au bon post ({ url, post_id? }).",
  paie_statut: "Lire le statut de paie : semaine, posts faits / manqués, montant calculé, date, Mellow / Ruul / Upwork ({ semaine? }).",
};

export type StatutAction = "fait" | "simule" | "rien_a_faire" | "a_demander" | "a_preciser" | "refuse" | "erreur";

export interface DemandeActionSupport {
  action: string;
  poster_id: string;
  demande_id?: string | null;
  parametres?: Record<string, unknown> | null;
  /** Vrai par défaut. */
  simulation?: boolean;
  /** "bot" | "max" | "admin:<uuid>" */
  par: string;
}

export interface ResultatActionSupport {
  ok: boolean;
  action: string;
  simulation: boolean;
  statut: StatutAction;
  texte_posteur: string | null;
  escalade: boolean;
  raison: string;
  detail: Record<string, unknown>;
  journal_id: string | null;
}

// ---------------------------------------------------------------------------------------------------------------
// Ce que les actions lisent et font : injecté (tests sans réseau), portSupabase en production.
// ---------------------------------------------------------------------------------------------------------------

export interface LigneMellow extends SuiviMellow {
  poster_id: string;
  freelancer_uuid?: string | null;
  moyen_paiement?: boolean | null;
  pays?: string | null;
}

export interface PostLu {
  id: string;
  poster_id: string | null;
  compte_id: string;
  handle: string | null;
  date: string; // date_publication_prevue (AAAA-MM-JJ)
  type: string;
  est_test: boolean;
  publie_at: string | null;
  publie_url: string | null;
  /** Compté fait sans lien (passages.credite_raison). */
  credite?: boolean;
}

export interface CompteWarmup {
  id: string;
  handle: string | null;
  warmup_started_at: string | null;
  pret: boolean;
  dernier_releve: { abonnements: number | null; existe: boolean | null; releve_at: string } | null;
}

export interface LigneJournal {
  demande_id: string | null;
  poster_id: string | null;
  action: string;
  parametres: Record<string, unknown>;
  simulation: boolean;
  resultat: Record<string, unknown>;
  ok: boolean;
  erreur: string | null;
  par: string;
}

export interface DonneesPaieStatut {
  canal_paie: string | null;
  /** paie_calculer_v3 pour la semaine demandée (null : aucune ligne). */
  calcul: { prevus: number; faits: number; manques: number; montant: number; statut: string | null; raison: string | null; action: string | null } | null;
  /** paie_semaines de cette semaine (calculée le lundi suivant). */
  semaine: { montant: number | null; montant_corrige: number | null; paye_at: string | null; statut: string | null; faits: number | null; prevus: number | null } | null;
  /** La semaine précédente (paie_semaines). */
  precedente: { semaine: string; montant: number | null; montant_corrige: number | null; paye_at: string | null } | null;
  mellow: LigneMellow | null;
  mellow_tache: { semaine: string | null; statut: string | null; montant: number | null; payee_at: string | null } | null;
  ruul: { semaine: string; statut: string | null; ruul_statut: string | null; paye_at: string | null } | null;
  upwork: { semaine: string; statut: string | null } | null;
}

export interface PortActions {
  /** reglages.support_actions = { mode: "on" } */
  reglageActions(): Promise<boolean>;
  /** automation_pause (le grand interrupteur). */
  enPause(): Promise<boolean>;
  journaliser(l: LigneJournal): Promise<string | null>;
  /** La fonction mellow (secret des crons) : « inviter » (poster_ids), « reinviter », « poster_sync ». */
  mellow(action: "inviter" | "reinviter" | "poster_sync", corps: Record<string, unknown>): Promise<Record<string, unknown>>;
  lireMellow(posterId: string): Promise<LigneMellow | null>;
  lirePost(postId: string): Promise<PostLu | null>;
  /** Les posts du posteur sans lien, prévus entre `depuis` et `jusqua` (inclus), hors tests. */
  postsSansLien(posterId: string, depuis: string, jusqua: string): Promise<PostLu[]>;
  /** revoquer-post { postId, sans_rejet: true } */
  remplacerPost(postId: string): Promise<Record<string, unknown>>;
  comptesWarmup(posterId: string, compteId: string | null): Promise<CompteWarmup[]>;
  /** ckd { action: "releve_compte", compte_id } */
  releverCompte(compteId: string): Promise<Record<string, unknown>>;
  comptePret(compteId: string): Promise<boolean>;
  /** Un autre post qui porte déjà cet id de vidéo TikTok (son id), sinon null. */
  lienDejaUtilise(videoId: string, saufPostId: string): Promise<string | null>;
  /** paie_semaines de ce posteur pour ce lundi. */
  semainePaie(posterId: string, lundi: string): Promise<{ calculee: boolean; payee: boolean }>;
  /** posts.publie_url et passages.publie_url (comme le dashboard) ; jamais publie_at ni la paie. */
  ecrireLien(postId: string, url: string): Promise<void>;
  /** Un lien court (vm. / vt. / tiktok.com/t/) suivi jusqu'au lien complet ; null si illisible. */
  resoudreLienCourt(url: string): Promise<string | null>;
  lirePaie(posterId: string, lundi: string): Promise<DonneesPaieStatut>;
  maintenant(): Date;
}

// ---------------------------------------------------------------------------------------------------------------
// Validation et garde-fous (purs, testés)
// ---------------------------------------------------------------------------------------------------------------

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Les racines interdites (montant, paiement, jalon, bonus, suppression / désactivation de compte), sans accents. */
const RACINES_INTERDITES = [
  "montant", "amount", "tarif", "paiement", "payment", "payout", "payer", "paye", "bonus", "jalon", "milestone",
  "supprim", "suppr", "delete", "desactiv", "deactiv", "kill", "rembours", "refund", "virement", "transfer", "solde",
  "balance", "retenue", "fund", "financ", "liberer", "release", "close", "ferm", "archiv",
];
/** Les mots interdits seuls (trop courts pour une racine). */
const MOTS_INTERDITS = new Set(["pay", "rate", "rm", "del", "ban", "fin"]);

function sansAccents(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/** Le mot interdit trouvé dans un identifiant (nom d'action, clé), sinon null. « paie_statut » est permis (lecture). */
export function motInterdit(identifiant: string): string | null {
  const mots = sansAccents(String(identifiant ?? ""))
    .replace(/([a-z])([A-Z])/g, "$1_$2")
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  for (const m of mots) {
    if (MOTS_INTERDITS.has(m)) return m;
    const r = RACINES_INTERDITES.find((x) => m.startsWith(x));
    if (r) return r;
  }
  return null;
}

export function parValide(par: unknown): par is string {
  if (par === "bot" || par === "max") return true;
  return typeof par === "string" && par.startsWith("admin:") && UUID.test(par.slice(6));
}

export function emailValide(email: unknown): string | null {
  const e = String(email ?? "").trim().toLowerCase();
  return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(e) && e.length <= 120 ? e : null;
}

export interface LienTiktok {
  /** Forme canonique : https://www.tiktok.com/@handle/(video|photo)/id (le lien court tel quel). */
  url: string;
  handle: string | null;
  id: string | null;
  court: boolean;
}

const HOTES_TIKTOK = new Set(["tiktok.com", "www.tiktok.com", "m.tiktok.com", "vm.tiktok.com", "vt.tiktok.com"]);

/** Le lien TikTok d'un post (complet ou court) lu dans un texte ; null si ce n'est pas un lien de post TikTok. */
export function lireLienTiktok(brut: unknown): LienTiktok | null {
  const texte = String(brut ?? "").trim();
  const m = texte.match(/(?:https?:\/\/)?(?:[a-z]+\.)?tiktok\.com\/[^\s<>"']+/i);
  if (!m) return null;
  const nettoye = m[0].replace(/[)\].,;!?]+$/, "");
  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(nettoye) ? nettoye : `https://${nettoye}`);
  } catch {
    return null;
  }
  const hote = u.hostname.toLowerCase();
  if (!HOTES_TIKTOK.has(hote)) return null;
  if (hote === "vm.tiktok.com" || hote === "vt.tiktok.com" || /^\/t\/[A-Za-z0-9]+/.test(u.pathname)) {
    const chemin = u.pathname.match(/^\/(?:t\/)?[A-Za-z0-9]+\/?/)?.[0];
    if (!chemin || chemin === "/" || chemin === "/t/") return null;
    return { url: `https://${hote === "tiktok.com" || hote === "m.tiktok.com" ? "www.tiktok.com" : hote}${chemin}`, handle: null, id: null, court: true };
  }
  const p = u.pathname.match(/^\/@([A-Za-z0-9._]{2,24})\/(video|photo)\/(\d{8,25})\/?$/);
  if (!p) return null;
  const handle = p[1]!.toLowerCase();
  return { url: `https://www.tiktok.com/@${handle}/${p[2]}/${p[3]}`, handle, id: p[3]!, court: false };
}

/** Même @, ou le même aux chiffres de la fin près (au moins 4 caractères de base). */
export function memeHandle(a: string | null | undefined, b: string | null | undefined): boolean {
  const x = String(a ?? "").toLowerCase().replace(/^@+/, "").trim();
  const y = String(b ?? "").toLowerCase().replace(/^@+/, "").trim();
  if (!x || !y) return false;
  if (x === y) return true;
  const bx = x.replace(/[0-9]+$/, "");
  return bx.length >= 4 && bx === y.replace(/[0-9]+$/, "");
}

/** Un texte au posteur ne dit jamais bot / AI / IA / automatic / automated / automatique. */
export function texteAutorise(t: string | null): boolean {
  return t === null || !/\b(bots?|ai|ia|automatic|automatically|automated|automatique|automatiquement)\b/i.test(t);
}

/** Le jour à Paris (AAAA-MM-JJ). */
export function jourParis(d: Date): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(d).map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day}`;
}

export function ajouterJours(jour: string, n: number): string {
  const d = new Date(`${jour}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Le lundi de la semaine de ce jour. */
export function lundiDe(jour: string): string {
  const d = new Date(`${jour}T12:00:00Z`);
  return ajouterJours(jour, -((d.getUTCDay() + 6) % 7));
}

/** « Dec 4 » */
export function jourEnClair(jour: string | null | undefined): string {
  if (!jour) return "?";
  const d = new Date(`${String(jour).slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? "?" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function usd(n: number | null | undefined): string {
  const x = Number(n ?? 0);
  return `$${Number.isInteger(x) ? x : x.toFixed(2)}`;
}

type Validee = { action: ActionSupport; poster_id: string; demande_id: string | null; parametres: Record<string, unknown>; simulation: boolean; par: string };

type Controle = { ok: true; d: Validee } | { ok: false; statut: StatutAction; raison: string; escalade: boolean; texte?: string | null };

/** Le contrôle d'une demande, avant tout appel (pur). Les paramètres propres à chaque action sont lus par l'action. */
export function controlerDemande(d: DemandeActionSupport): Controle {
  const nom = String(d?.action ?? "");
  const interdit = motInterdit(nom);
  if (interdit) return { ok: false, statut: "refuse", escalade: true, raison: `interdit (« ${interdit} ») : montant, paiement, jalon, bonus ou suppression de compte → un humain` };
  if (!(ACTIONS_SUPPORT as readonly string[]).includes(nom)) return { ok: false, statut: "refuse", escalade: true, raison: `action inconnue : ${nom.slice(0, 60)}` };
  const action = nom as ActionSupport;
  const brut = d.parametres ?? {};
  if (typeof brut !== "object" || Array.isArray(brut)) return { ok: false, statut: "refuse", escalade: true, raison: "parametres : objet attendu" };
  for (const [cle, valeur] of Object.entries(brut)) {
    const mot = motInterdit(cle);
    if (mot) return { ok: false, statut: "refuse", escalade: true, raison: `paramètre interdit « ${cle} » : montant, paiement, jalon, bonus ou suppression de compte → un humain` };
    if (!PARAMETRES_PERMIS[action].includes(cle)) return { ok: false, statut: "refuse", escalade: true, raison: `paramètre non permis pour ${action} : ${cle.slice(0, 40)}` };
    if (valeur !== null && typeof valeur !== "string" && typeof valeur !== "number" && typeof valeur !== "boolean") {
      return { ok: false, statut: "refuse", escalade: true, raison: `paramètre ${cle} : valeur simple attendue` };
    }
    if (typeof valeur === "string" && valeur.length > 500) return { ok: false, statut: "refuse", escalade: true, raison: `paramètre ${cle} trop long` };
  }
  const poster = String(d.poster_id ?? "").trim().toLowerCase();
  if (!UUID.test(poster)) return { ok: false, statut: "refuse", escalade: true, raison: "poster_id invalide" };
  const demande = d.demande_id == null || d.demande_id === "" ? null : String(d.demande_id).trim().toLowerCase();
  if (demande !== null && !UUID.test(demande)) return { ok: false, statut: "refuse", escalade: true, raison: "demande_id invalide" };
  if (!parValide(d.par)) return { ok: false, statut: "refuse", escalade: true, raison: "par invalide (bot, max ou admin:<uuid>)" };
  return { ok: true, d: { action, poster_id: poster, demande_id: demande, parametres: { ...brut }, simulation: d.simulation !== false, par: d.par } };
}

// ---------------------------------------------------------------------------------------------------------------
// Les actions
// ---------------------------------------------------------------------------------------------------------------

interface Partiel {
  statut: StatutAction;
  texte_posteur: string | null;
  escalade: boolean;
  raison: string;
  detail?: Record<string, unknown>;
}

const TEXTE_AUTRE_ADRESSE =
  "Mellow doesn't accept Outlook, Hotmail or Live addresses, or a \"+\" or \"-\" before the @. Could you send us another email address (Gmail for example)? We'll send your Mellow invitation there right away.";

function texteLien(lien: unknown): string {
  return typeof lien === "string" && lien.startsWith("https://my.mellow.io/") ? ` You can also open your invitation directly with this link: ${lien}` : "";
}

async function renvoyerInvitation(port: PortActions, d: Validee): Promise<Partiel> {
  const m = await port.lireMellow(d.poster_id);
  if (m?.email && emailRefuseParMellow(m.email) && !m.inscrit) {
    return { statut: "a_demander", texte_posteur: TEXTE_AUTRE_ADRESSE, escalade: false, raison: `adresse refusée par Mellow (${m.email}) : il faut une autre adresse`, detail: { email: m.email } };
  }
  if (m?.inscrit) {
    return {
      statut: "rien_a_faire", escalade: false, raison: "déjà inscrit chez Mellow",
      texte_posteur: m.pret ? TEXTES_MELLOW.pret : `Your Mellow account is already created${m.email ? ` (${m.email})` : ""}: log in on my.mellow.io. Next step: ${texteEtapeMellow(m, m.pays ?? null)}`,
      detail: { email: m.email ?? null, etape: etapeMellow(m, m.pays ?? null) },
    };
  }
  if (!m?.invite_at) {
    // Jamais invité : l'invitation de ce posteur seul (mellow_candidats : actif, hors US, avec une adresse, sans STOP).
    const r = await port.mellow("inviter", { poster_ids: [d.poster_id], executer: !d.simulation });
    if (r.ok === false) return { statut: "erreur", texte_posteur: null, escalade: true, raison: `mellow inviter : ${String(r.error ?? "?")}`, detail: r };
    if (d.simulation) {
      if (Number(r.a_inviter ?? 0) < 1) return { statut: "refuse", texte_posteur: null, escalade: true, raison: "pas candidat Mellow (US, inactif, sans adresse, STOP ou ne plus contacter) : un humain", detail: r };
      return { statut: "simule", texte_posteur: TEXTES_MELLOW.invitation_en_route, escalade: false, raison: "serait invité (aperçu)", detail: r };
    }
    const erreurs = Array.isArray(r.erreurs) ? r.erreurs as { erreur?: string }[] : [];
    if (Number(r.invites ?? 0) + Number(r.rattaches ?? 0) >= 1) {
      return { statut: "fait", texte_posteur: "We've just sent your Mellow invitation by email (sender: Mellow, about joining Vik Studios). Check your spam folder too, then create your account with the email already filled in.", escalade: false, raison: Number(r.rattaches ?? 0) ? "rattaché (adresse déjà connue de Mellow)" : "invité", detail: r };
    }
    if (erreurs.length) return { statut: "erreur", texte_posteur: null, escalade: true, raison: `invitation refusée : ${String(erreurs[0]?.erreur ?? "?").slice(0, 200)}`, detail: r };
    return { statut: "refuse", texte_posteur: null, escalade: true, raison: "pas candidat Mellow (US, inactif, sans adresse, STOP ou ne plus contacter) : un humain", detail: r };
  }
  // Invité, pas inscrit : Mellow refuse une 2e invitation à la même adresse. On relit (peut-être inscrit entre-temps)
  // et on redonne le lien de l'invitation.
  const s = await port.mellow("poster_sync", { poster_id: d.poster_id, executer: !d.simulation });
  const apres = (s.apres ?? {}) as Record<string, unknown>;
  if (s.trouve === true && apres.inscrit === true) {
    const etat = { ...m, ...apres } as LigneMellow;
    return {
      statut: d.simulation ? "simule" : "fait", escalade: false, raison: "inscrit chez Mellow (relu)",
      texte_posteur: etat.pret ? TEXTES_MELLOW.pret : `Your Mellow account is created. Next step: ${texteEtapeMellow(etat, m.pays ?? null)}`, detail: s,
    };
  }
  if (s.ok === false && s.deja_lie_a) return { statut: "refuse", texte_posteur: null, escalade: true, raison: String(s.error ?? "freelance lié à un autre profil"), detail: s };
  return {
    statut: d.simulation ? "simule" : "fait", escalade: false,
    raison: `invité le ${String(m.invite_at).slice(0, 10)}, pas inscrit : lien de l'invitation redonné${s.lien_inscription ? "" : " (lien indisponible)"}`,
    texte_posteur: `Your Mellow invitation was sent to ${m.email} on ${jourEnClair(m.invite_at)} (sender: Mellow, about joining Vik Studios): check your spam folder too, and create your account with this exact address.${texteLien(s.lien_inscription)}`,
    detail: s,
  };
}

async function changerEmail(port: PortActions, d: Validee): Promise<Partiel> {
  const email = emailValide(d.parametres.email);
  if (!email) return { statut: "a_preciser", texte_posteur: "Could you send us the email address you want to use for Mellow?", escalade: false, raison: "adresse absente ou illisible" };
  if (emailRefuseParMellow(email)) return { statut: "a_demander", texte_posteur: TEXTE_AUTRE_ADRESSE, escalade: false, raison: `adresse refusée par Mellow (${email})`, detail: { email } };
  const m = await port.lireMellow(d.poster_id);
  if (m?.inscrit) return { statut: "refuse", texte_posteur: null, escalade: true, raison: `déjà inscrit chez Mellow avec ${m.email} : changement d'adresse côté Mellow, un humain`, detail: { email, actuelle: m.email } };
  if (m?.email === email) return await renvoyerInvitation(port, d);
  const apercu = await port.mellow("reinviter", { poster_id: d.poster_id, email });
  if (apercu.ok === false) return { statut: "erreur", texte_posteur: null, escalade: true, raison: `mellow reinviter (aperçu) : ${String(apercu.error ?? "?")}`, detail: apercu };
  if (apercu.deja_lie_a) {
    return { statut: "refuse", texte_posteur: null, escalade: true, raison: `adresse déjà liée chez Mellow au profil ${apercu.deja_lie_a} : décision humaine`, detail: apercu };
  }
  const texte = `Done: we've sent a new Mellow invitation to ${email} (sender: Mellow, about joining Vik Studios). Check your spam folder too, and create your account with this exact address.`;
  if (d.simulation) return { statut: "simule", texte_posteur: texte, escalade: false, raison: `serait réinvité de ${apercu.ancienne ?? "(aucune)"} vers ${email}${apercu.existe_chez_mellow ? " (adresse déjà dans l'équipe : rattachement)" : ""}`, detail: apercu };
  const r = await port.mellow("reinviter", { poster_id: d.poster_id, email, executer: true });
  if (r.ok === false) return { statut: "erreur", texte_posteur: null, escalade: true, raison: `mellow reinviter : ${String(r.error ?? "?")}`, detail: { apercu, resultat: r } };
  if (r.rattache && r.inscrit) {
    return { statut: "fait", texte_posteur: `Your Mellow account ${email} is now linked to Vik Studios: log in on my.mellow.io with this address.`, escalade: false, raison: "rattaché (déjà inscrit chez Mellow)", detail: { apercu, resultat: r } };
  }
  return { statut: "fait", texte_posteur: `${texte}${texteLien(r.lien_inscription)}`, escalade: false, raison: r.rattache ? "rattaché (adresse déjà dans l'équipe Mellow)" : "réinvité", detail: { apercu, resultat: r } };
}

async function synchroniser(port: PortActions, d: Validee): Promise<Partiel> {
  const m = await port.lireMellow(d.poster_id);
  const s = await port.mellow("poster_sync", { poster_id: d.poster_id, executer: !d.simulation });
  if (s.ok === false) return { statut: "erreur", texte_posteur: null, escalade: true, raison: `mellow poster_sync : ${String(s.error ?? "?")}`, detail: s };
  if (s.trouve !== true) return { statut: "rien_a_faire", texte_posteur: null, escalade: false, raison: `rien à relire : ${String(s.raison ?? "?")}`, detail: s };
  const etat = { ...(m ?? {}), ...((s.apres ?? {}) as Record<string, unknown>) } as LigneMellow;
  const texte = etat.pret ? TEXTES_MELLOW.pret : `We've just checked your Mellow account. Next step: ${texteEtapeMellow(etat, m?.pays ?? null)}${etat.inscrit ? "" : texteLien(s.lien_inscription)}`;
  return { statut: d.simulation ? "simule" : "fait", texte_posteur: texte, escalade: false, raison: `étape Mellow : ${etapeMellow(etat, m?.pays ?? null)}`, detail: s };
}

async function remplacerPost(port: PortActions, d: Validee): Promise<Partiel> {
  const postId = String(d.parametres.post_id ?? "").trim().toLowerCase();
  if (!UUID.test(postId)) return { statut: "a_preciser", texte_posteur: "Which post is it? Tell us the day it's planned for and we'll replace it.", escalade: false, raison: "post_id absent ou invalide" };
  const p = await port.lirePost(postId);
  if (!p) return { statut: "a_preciser", texte_posteur: "We couldn't find this post. Which day is it planned for?", escalade: false, raison: "post introuvable" };
  const detail = { post_id: p.id, date: p.date, handle: p.handle, motif: d.parametres.motif ?? null };
  if (p.poster_id !== d.poster_id) return { statut: "refuse", texte_posteur: null, escalade: true, raison: "ce post n'est pas à ce posteur", detail };
  if (p.publie_at || p.publie_url) return { statut: "refuse", texte_posteur: null, escalade: true, raison: "post déjà publié (lien ou date de publication) : pas de remplacement", detail };
  if (p.est_test) return { statut: "refuse", texte_posteur: null, escalade: true, raison: "post de test", detail };
  if (p.type === "video") return { statut: "refuse", texte_posteur: null, escalade: true, raison: "post vidéo : pas de remplacement par cette action", detail };
  const aujourdhui = jourParis(port.maintenant());
  if (p.date < aujourdhui) return { statut: "refuse", texte_posteur: null, escalade: true, raison: `post prévu le ${p.date}, déjà passé (Paris : ${aujourdhui})`, detail };
  const texte = `We've replaced your post of ${jourEnClair(p.date)} with a new one: refresh your dashboard to see it.`;
  if (d.simulation) return { statut: "simule", texte_posteur: texte, escalade: false, raison: "serait remplacé (sans rejeter le slideshow)", detail };
  const r = await port.remplacerPost(p.id);
  if (r.ok === true && r.newPostId) return { statut: "fait", texte_posteur: texte, escalade: false, raison: "remplacé", detail: { ...detail, nouveau_post: r.newPostId } };
  return { statut: "erreur", texte_posteur: null, escalade: true, raison: `revoquer-post : ${String(r.error ?? "aucun remplaçant")}`, detail: { ...detail, resultat: r } };
}

async function recompterWarmup(port: PortActions, d: Validee): Promise<Partiel> {
  const compteId = d.parametres.compte_id == null || d.parametres.compte_id === "" ? null : String(d.parametres.compte_id).trim().toLowerCase();
  if (compteId !== null && !UUID.test(compteId)) return { statut: "refuse", texte_posteur: null, escalade: true, raison: "compte_id invalide" };
  const comptes = (await port.comptesWarmup(d.poster_id, compteId)).slice(0, 3);
  if (!comptes.length) return { statut: "rien_a_faire", texte_posteur: null, escalade: true, raison: "aucun compte actif en warm-up (ou compte d'un autre posteur)" };
  const lignes: Record<string, unknown>[] = [];
  const phrases: string[] = [];
  for (const c of comptes) {
    const h = c.handle ? `@${c.handle}` : "your account";
    if (d.simulation) {
      lignes.push({ compte_id: c.id, handle: c.handle, pret: c.pret, dernier_releve: c.dernier_releve });
      continue;
    }
    const r = await port.releverCompte(c.id);
    const pret = await port.comptePret(c.id);
    lignes.push({ compte_id: c.id, handle: c.handle, releve: r, pret });
    const n = typeof r.abonnements === "number" ? r.abonnements : null;
    if (pret) phrases.push(`${h}: your warm-up is validated${n !== null ? ` (${n} accounts followed)` : ""}.`);
    else if (r.ok === false || r.existe === null || r.existe === undefined) phrases.push(`TikTok didn't let us read ${h} right now: we'll check it again shortly.`);
    else if (r.existe === false) phrases.push(`We couldn't find ${h} on TikTok: check that the username is exactly right and that the account is public.`);
    else phrases.push(`TikTok shows ${n ?? 0} accounts followed on ${h} (5 needed): follow a few more accounts in your niche, then tell us and we'll check again.`);
  }
  if (d.simulation) return { statut: "simule", texte_posteur: null, escalade: false, raison: `serait relu sur TikTok : ${comptes.length} compte(s)`, detail: { comptes: lignes } };
  return { statut: "fait", texte_posteur: `We've just checked on TikTok. ${phrases.join(" ")}`, escalade: false, raison: `relu : ${lignes.map((l) => `${l.handle ?? l.compte_id} ${l.pret ? "prêt" : "pas prêt"}`).join(", ")}`, detail: { comptes: lignes } };
}

const TEXTE_LIEN_COMPLET = "Could you send the full link of your TikTok post? Open the post, tap Share, then Copy link (it looks like https://www.tiktok.com/@yourname/photo/123...).";

async function corrigerLien(port: PortActions, d: Validee): Promise<Partiel> {
  let lien = lireLienTiktok(d.parametres.url);
  if (!lien) return { statut: "a_preciser", texte_posteur: TEXTE_LIEN_COMPLET, escalade: false, raison: "lien TikTok absent ou illisible" };
  if (lien.court) {
    const complet = await port.resoudreLienCourt(lien.url);
    const relu = complet ? lireLienTiktok(complet) : null;
    if (!relu || relu.court) return { statut: "a_preciser", texte_posteur: TEXTE_LIEN_COMPLET, escalade: false, raison: "lien court illisible", detail: { url: lien.url } };
    lien = relu;
  }
  const aujourdhui = jourParis(port.maintenant());
  let post: PostLu | null = null;
  if (d.parametres.post_id != null && d.parametres.post_id !== "") {
    const id = String(d.parametres.post_id).trim().toLowerCase();
    if (!UUID.test(id)) return { statut: "refuse", texte_posteur: null, escalade: true, raison: "post_id invalide" };
    post = await port.lirePost(id);
    if (!post) return { statut: "a_preciser", texte_posteur: "We couldn't find this post. Which day was it planned for?", escalade: false, raison: "post introuvable" };
    if (post.poster_id !== d.poster_id) return { statut: "refuse", texte_posteur: null, escalade: true, raison: "ce post n'est pas à ce posteur" };
  } else {
    const candidats = (await port.postsSansLien(d.poster_id, ajouterJours(aujourdhui, -6), aujourdhui))
      .filter((p) => !p.handle || memeHandle(p.handle, lien!.handle));
    if (candidats.length === 0) return { statut: "rien_a_faire", texte_posteur: null, escalade: true, raison: `aucun post sans lien sur les 7 derniers jours pour @${lien.handle}`, detail: { url: lien.url } };
    if (candidats.length > 1) {
      const jours = [...new Set(candidats.map((p) => jourEnClair(p.date)))].join(", ");
      return { statut: "a_preciser", texte_posteur: `Which day was this post for? Several of your posts have no link yet (${jours}).`, escalade: false, raison: `${candidats.length} posts sans lien : lequel ?`, detail: { url: lien.url, candidats: candidats.map((p) => ({ id: p.id, date: p.date })) } };
    }
    post = candidats[0]!;
  }
  const detail: Record<string, unknown> = { post_id: post.id, date: post.date, handle_compte: post.handle, url: lien.url, ancien_lien: post.publie_url };
  if (post.est_test) return { statut: "refuse", texte_posteur: null, escalade: true, raison: "post de test", detail };
  if (post.date > aujourdhui) return { statut: "a_preciser", texte_posteur: `This post is planned for ${jourEnClair(post.date)}: send us the link of the post you published today instead.`, escalade: false, raison: "post prévu plus tard", detail };
  if (post.handle && !memeHandle(post.handle, lien.handle)) {
    return { statut: "a_preciser", texte_posteur: `This link is from @${lien.handle}, but this post is for @${post.handle}. Please send the link of the post published on @${post.handle}.`, escalade: false, raison: `@ du lien (${lien.handle}) ≠ @ du compte (${post.handle})`, detail };
  }
  if (post.publie_url && lireLienTiktok(post.publie_url)?.id === lien.id) return { statut: "rien_a_faire", texte_posteur: `This link is already on your post of ${jourEnClair(post.date)}.`, escalade: false, raison: "même lien déjà en place", detail };
  const autre = await port.lienDejaUtilise(lien.id!, post.id);
  if (autre) return { statut: "refuse", texte_posteur: null, escalade: true, raison: `ce lien est déjà celui d'un autre post (${autre})`, detail: { ...detail, autre_post: autre } };
  // La paie : jamais sur une semaine payée ; une semaine déjà calculée seulement si le post avait déjà un lien (le
  // nombre de posts faits, donc le montant, ne bouge pas).
  const semaine = await port.semainePaie(d.poster_id, lundiDe(post.date));
  if (semaine.payee) return { statut: "refuse", texte_posteur: null, escalade: true, raison: "semaine déjà payée : un humain", detail };
  if (semaine.calculee && !post.publie_url && !post.credite) return { statut: "refuse", texte_posteur: null, escalade: true, raison: "semaine déjà calculée et post compté manqué : ajouter le lien changerait la paie, un humain", detail };
  const texte = `Thanks: this link is now on your post of ${jourEnClair(post.date)} (@${lien.handle}).`;
  if (d.simulation) return { statut: "simule", texte_posteur: texte, escalade: false, raison: "lien qui serait rattaché", detail };
  await port.ecrireLien(post.id, lien.url);
  return { statut: "fait", texte_posteur: texte, escalade: false, raison: post.publie_url ? "lien remplacé" : "lien ajouté", detail };
}

async function statutPaie(port: PortActions, d: Validee): Promise<Partiel> {
  const aujourdhui = jourParis(port.maintenant());
  let lundi = lundiDe(aujourdhui);
  if (d.parametres.semaine != null && d.parametres.semaine !== "") {
    const s = String(d.parametres.semaine).trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(new Date(`${s}T12:00:00Z`).getTime())) return { statut: "refuse", texte_posteur: null, escalade: true, raison: "semaine : date AAAA-MM-JJ attendue" };
    lundi = lundiDe(s);
    if (lundi > lundiDe(aujourdhui)) return { statut: "refuse", texte_posteur: null, escalade: true, raison: "semaine à venir" };
  }
  const p = await port.lirePaie(d.poster_id, lundi);
  const paiement = ajouterJours(lundi, 7);
  const canal = p.canal_paie === "mellow" ? "Mellow" : p.canal_paie === "ruul" ? "Ruul" : p.canal_paie === "upwork" ? "Upwork" : null;
  const phrases: string[] = [];
  const enCours = lundi === lundiDe(aujourdhui);
  const paye = p.semaine?.paye_at ?? null;
  const montant = p.semaine ? (p.semaine.montant_corrige ?? p.semaine.montant) : p.calcul?.montant ?? null;
  const faits = p.semaine?.faits ?? p.calcul?.faits ?? null;
  const prevus = p.semaine?.prevus ?? p.calcul?.prevus ?? null;
  if (faits !== null && prevus !== null) {
    phrases.push(`Week of ${jourEnClair(lundi)}: ${faits} of ${prevus} posts done${enCours ? " so far" : ""}${prevus > faits ? ` (${prevus - faits} missed)` : ""}, ${usd(montant)}${enCours ? " counted so far" : ""}.`);
  } else {
    phrases.push(`Week of ${jourEnClair(lundi)}: no posts counted for this week.`);
  }
  if (paye) phrases.push(`It was paid on ${jourEnClair(paye)}${canal ? ` via ${canal}` : ""}.`);
  else if (montant && Number(montant) > 0) phrases.push(`It's paid on Monday ${jourEnClair(paiement)}${canal ? ` via ${canal}` : ""}.`);
  if (p.canal_paie === "mellow") {
    if (p.mellow?.pret) phrases.push("Your Mellow account is ready.");
    else phrases.push(`Your Mellow account isn't ready yet. Next step: ${texteEtapeMellow(p.mellow, p.mellow?.pays ?? null)}`);
  }
  if (enCours && p.precedente) {
    const m = p.precedente.montant_corrige ?? p.precedente.montant;
    phrases.push(`Last week (${jourEnClair(p.precedente.semaine)}): ${usd(m)}, ${p.precedente.paye_at ? `paid on ${jourEnClair(p.precedente.paye_at)}` : "not paid yet"}.`);
  }
  // Ce qui demande un humain : une semaine passée calculée, non payée, avec un montant ; un paiement en erreur.
  const enErreur = [p.mellow_tache?.statut, p.ruul?.ruul_statut, p.ruul?.statut, p.upwork?.statut].some((s) => /erreur|error|fail|echec|a_verifier/i.test(String(s ?? "")));
  const enRetard = !enCours && !paye && Number(montant ?? 0) > 0 && aujourdhui > ajouterJours(paiement, 1);
  return {
    statut: "fait", texte_posteur: phrases.join(" "), escalade: enErreur || enRetard,
    raison: enErreur ? "un paiement est en erreur : un humain" : enRetard ? "semaine due et pas payée : un humain" : "lecture",
    detail: { lundi, paiement_prevu: paiement, ...p },
  };
}

const ACTIONS: Record<ActionSupport, (port: PortActions, d: Validee) => Promise<Partiel>> = {
  mellow_renvoyer_invitation: renvoyerInvitation,
  mellow_changer_email: changerEmail,
  mellow_synchroniser: synchroniser,
  post_remplacer: remplacerPost,
  warmup_recompter: recompterWarmup,
  post_corriger_lien: corrigerLien,
  paie_statut: statutPaie,
};

function messageDe(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/** L'action, contrôlée, exécutée ou simulée, puis journalisée (une ligne par appel). Ne lève jamais. */
export async function executerActionSupport(port: PortActions, demande: DemandeActionSupport): Promise<ResultatActionSupport> {
  const c = controlerDemande(demande);
  const simulation = demande?.simulation !== false;
  let res: Omit<ResultatActionSupport, "journal_id">;
  if (!c.ok) {
    res = { ok: false, action: String(demande?.action ?? ""), simulation, statut: c.statut, texte_posteur: c.texte ?? null, escalade: c.escalade, raison: c.raison, detail: {} };
  } else {
    const d = c.d;
    let partiel: Partiel;
    try {
      partiel = await garde(port, d) ?? await ACTIONS[d.action](port, d);
    } catch (e) {
      partiel = { statut: "erreur", texte_posteur: null, escalade: true, raison: `erreur : ${messageDe(e).slice(0, 300)}` };
    }
    // Filet : un texte au posteur qui dirait bot / AI / automatic n'est jamais rendu.
    if (!texteAutorise(partiel.texte_posteur)) partiel = { ...partiel, texte_posteur: null, escalade: true, raison: `${partiel.raison} (texte retiré : mot interdit)` };
    res = {
      ok: !["refuse", "erreur"].includes(partiel.statut), action: d.action, simulation: d.simulation,
      statut: partiel.statut, texte_posteur: partiel.texte_posteur, escalade: partiel.escalade, raison: partiel.raison, detail: partiel.detail ?? {},
    };
  }
  let journal_id: string | null = null;
  try {
    journal_id = await port.journaliser({
      demande_id: c.ok ? c.d.demande_id : null,
      poster_id: c.ok ? c.d.poster_id : (UUID.test(String(demande?.poster_id ?? "")) ? String(demande.poster_id).toLowerCase() : null),
      action: res.action.slice(0, 80) || "(vide)",
      parametres: c.ok ? c.d.parametres : {},
      simulation: res.simulation,
      resultat: { statut: res.statut, texte_posteur: res.texte_posteur, escalade: res.escalade, raison: res.raison, detail: res.detail },
      ok: res.ok,
      erreur: res.ok ? null : res.raison.slice(0, 500),
      par: c.ok ? c.d.par : (parValide(demande?.par) ? demande.par : "inconnu"),
    });
  } catch (e) {
    console.warn(`[support_actions] journal : ${messageDe(e)}`);
  }
  return { ...res, journal_id };
}

/** Le réglage et la pause, avant une exécution (null : on continue). */
async function garde(port: PortActions, d: Validee): Promise<Partiel | null> {
  if (d.simulation || ACTIONS_LECTURE.includes(d.action)) return null;
  if (!(await port.reglageActions())) return { statut: "refuse", texte_posteur: null, escalade: true, raison: "réglage support_actions éteint : exécution refusée (simulation possible)" };
  if (d.par === "bot" && await port.enPause()) return { statut: "refuse", texte_posteur: null, escalade: true, raison: "paused (automation_pause) : le bot n'exécute rien" };
  return null;
}
