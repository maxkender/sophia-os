/**
 * 04/12 (Max) : la conversation WhatsApp directe entre le numéro de Max et le numéro de l'OS (pas un groupe).
 * La partie sans réseau ni base (testée dans whatsapp_max_test.ts) : réglage, numéro de Max, codes des problèmes,
 * lecture d'une réponse de Max (citation ou code), règle, demande d'analyse, textes, garde-fous.
 *
 * Tout est derrière le réglage support_whatsapp_max (éteint par défaut) ; le résumé du vendredi a son propre réglage
 * (support_whatsapp_max_vendredi, éteint par défaut). Aucun secret ne passe par ici.
 */
import { e164 } from "./whatsapp.ts";
import { type ModeleV2, motsInterdits } from "./whatsapp_modeles_v2.ts";

export type SourceProbleme = "audit" | "support" | "vendredi" | "recap" | "metriques";

export interface ReglageMax {
  actif: boolean;
  /** Les numéros de Max (E.164) ; vide : ceux de whatsapp_mode.numeros_autorises. */
  numeros: string[];
  /** Les sources de problèmes envoyées à Max. */
  sources: SourceProbleme[];
  /** Au plus N nouveaux problèmes par passage (anti-rafale). */
  maxParPassage: number;
  /** Rien de plus ancien que cette date (ISO) n'est envoyé ; absent : 48 h. */
  depuis: string | null;
  /** Le modèle Meta APPROVED à utiliser hors de la fenêtre de 24 h ; null : le problème attend (file). */
  modeleHorsFenetre: string | null;
  /** Une première lecture rapide (modèle de langue) quand Max demande « grok ? » / « creuse ». */
  analyseRapide: boolean;
}

const SOURCES: readonly SourceProbleme[] = ["audit", "support"];

/** Le réglage support_whatsapp_max lu prudemment : tout ce qui n'est pas { mode: "on" } est éteint. */
export function lireReglageMax(v: unknown): ReglageMax {
  const r = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const numeros = (Array.isArray(r.numeros) ? r.numeros : []).map((x) => e164(String(x ?? ""))).filter((x): x is string => !!x);
  const sources = (Array.isArray(r.sources) ? r.sources : SOURCES).map(String)
    .filter((s): s is SourceProbleme => s === "audit" || s === "support");
  const n = Number(r.max_par_passage);
  const depuis = typeof r.depuis === "string" && !Number.isNaN(Date.parse(r.depuis)) ? r.depuis : null;
  const modele = typeof r.modele_hors_fenetre === "string" && /^[a-z0-9_]{1,512}$/.test(r.modele_hors_fenetre) ? r.modele_hors_fenetre : null;
  return {
    actif: r.mode === "on",
    numeros,
    sources,
    maxParPassage: Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), 20) : 5,
    depuis,
    modeleHorsFenetre: modele,
    analyseRapide: r.analyse_rapide !== false,
  };
}

/** Un réglage { mode: "on" } (ou true) : allumé ; tout le reste : éteint. */
export const reglageAllume = (v: unknown) => v === true || (!!v && typeof v === "object" && (v as { mode?: unknown }).mode === "on");

/** Les numéros de Max : ceux du réglage, sinon whatsapp_mode.numeros_autorises (le numéro de Max). */
export function numerosMax(reglage: ReglageMax, whatsappMode: unknown): string[] {
  if (reglage.numeros.length) return reglage.numeros;
  const m = (whatsappMode ?? {}) as { numeros_autorises?: unknown };
  return (Array.isArray(m.numeros_autorises) ? m.numeros_autorises : []).map((x) => e164(String(x ?? ""))).filter((x): x is string => !!x);
}

/** Seul Max peut commander : le numéro exact (E.164), jamais un autre expéditeur. */
export function estMax(numero: string | null | undefined, numeros: readonly string[]): boolean {
  const n = e164(numero);
  return !!n && numeros.includes(n);
}

/** La date en dessous de laquelle rien n'est envoyé : max(depuis, maintenant − 48 h). */
export function seuilDepuis(reglage: ReglageMax, maintenant = new Date()): string {
  const h48 = maintenant.getTime() - 48 * 3600_000;
  const d = reglage.depuis ? Math.max(Date.parse(reglage.depuis), h48) : h48;
  return new Date(d).toISOString();
}

// ---------------------------------------------------------------------------------------------------------------
// Codes et signatures (anti-doublon : un message par problème, jamais deux)
// ---------------------------------------------------------------------------------------------------------------

/** Un code court : « P12 » (P + nombre, donné par la base). */
export const RE_CODE = /^P\d{1,6}$/;

/** La signature stable d'un problème : la même chose n'est jamais envoyée deux fois à Max. */
export function signatureProbleme(source: SourceProbleme, id: string): string {
  return `${source}:${id}`;
}

/** Les éléments pas encore envoyés (signature inconnue), sans doublon dans la liste elle-même, au plus `max`. */
export function nouveauxProblemes<T extends { signature: string }>(candidats: readonly T[], dejaVues: ReadonlySet<string>, max: number): T[] {
  const vus = new Set(dejaVues);
  const sortie: T[] = [];
  for (const c of candidats) {
    if (sortie.length >= max) break;
    if (vus.has(c.signature)) continue;
    vus.add(c.signature);
    sortie.push(c);
  }
  return sortie;
}

// ---------------------------------------------------------------------------------------------------------------
// Lecture d'une réponse de Max
// ---------------------------------------------------------------------------------------------------------------

/** Le code en tête du message (« P12 … », « #p12: … », « P12 - … ») et le reste ; null sinon. */
export function lireCode(texte: string | null | undefined): { code: string; reste: string } | null {
  const m = String(texte ?? "").trim().match(/^#?\s*(p\d{1,6})(?![\p{L}\p{N}])\s*[:.,\-–—)]?\s*([\s\S]*)$/iu);
  if (!m) return null;
  return { code: m[1].toUpperCase(), reste: m[2].trim() };
}

export interface ProblemeConnu {
  id: string;
  code: string;
  wamid: string | null;
}

/**
 * Le problème auquel Max répond : d'abord le message cité (contexte WhatsApp), sinon le code en tête du message.
 * Le texte rendu est sans le code. null : ce n'est pas une réponse à un problème (le message suit son chemin habituel).
 */
export function associerReponse<P extends ProblemeConnu>(
  m: { contexte: string | null; texte: string | null },
  parWamid: (wamid: string) => P | null,
  parCode: (code: string) => P | null,
): { probleme: P; texte: string } | null {
  const code = lireCode(m.texte);
  if (m.contexte) {
    const p = parWamid(m.contexte);
    if (p) return { probleme: p, texte: code && code.code === p.code ? code.reste : String(m.texte ?? "").trim() };
  }
  if (code) {
    const p = parCode(code.code);
    if (p) return { probleme: p, texte: code.reste };
  }
  return null;
}

export type GenreReponse = "regle" | "analyse" | "decision" | "reponse" | "vide";

/** Une décision courte (« ok », « non », « go »…) : jamais transmise telle quelle à un posteur. */
const DECISION_COURTE = /^(ok(ay)?|oui|non|no|yes|go|valide|validé|refuse|refusé|d'?accord|vas-?y|👍|👎|✅|❌)[\s.!]*$/iu;

/**
 * Ce que veut Max : « règle: … » (ou « regle: », « rule: ») crée une règle du support ; « grok ? » ou « creuse »
 * demande une analyse ; « ok » / « non » est une décision ; le reste est une réponse au posteur.
 */
export function lireIntention(texte: string | null | undefined): { genre: GenreReponse; texte: string } {
  const t = String(texte ?? "").trim();
  if (!t) return { genre: "vide", texte: "" };
  const regle = t.match(/^(?:r[èeé]gle|rule)\s*:\s*([\s\S]*)$/iu);
  if (regle) return { genre: "regle", texte: regle[1].trim() };
  if (/(?<![\p{L}\p{N}])grok\s*\?/iu.test(t) || /(?<![\p{L}\p{N}])creuse(?![\p{L}\p{N}])/iu.test(t)) return { genre: "analyse", texte: t };
  if (DECISION_COURTE.test(t)) return { genre: "decision", texte: t };
  return { genre: "reponse", texte: t };
}

/** Le sens d'une décision courte : valide, refuse, ou null (autre). */
export function sensDecision(texte: string): "valide" | "refuse" | null {
  const t = texte.trim().toLowerCase().replace(/[\s.!]+$/u, "");
  if (/^(ok(ay)?|oui|yes|go|valide|validé|d'?accord|vas-?y|👍|✅)$/u.test(t)) return "valide";
  if (/^(non|no|refuse|refusé|👎|❌)$/u.test(t)) return "refuse";
  return null;
}

/** La règle telle qu'elle entre dans regles_bots (1 à 500 caractères), ou null si vide. */
export function texteRegle(texte: string): string | null {
  const t = texte.replace(/\s+/g, " ").trim();
  if (!t) return null;
  return t.length <= 500 ? t : `${t.slice(0, 499).trimEnd()}…`;
}

/** Un texte pour un posteur ne parle jamais de bot / IA / automatique : la liste des mots fautifs (vide : ok). */
export function refusTextePosteur(texte: string): string[] {
  return motsInterdits(texte);
}

// ---------------------------------------------------------------------------------------------------------------
// Textes envoyés à Max (français)
// ---------------------------------------------------------------------------------------------------------------

const EMOJI_TYPE: Record<string, string> = { argent: "💸", attente: "⏳", stop: "🛑", bug: "🐞", bot: "🤖", autre: "📌" };

export function emojiProbleme(source: SourceProbleme, type?: string | null): string {
  if (source === "vendredi") return "📅";
  if (source === "support") return "🆘";
  if (source === "recap") return "🧾";
  if (source === "metriques") return "📊";
  return EMOJI_TYPE[String(type ?? "autre")] ?? "📌";
}

const court = (s: string | null | undefined, n: number) => {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  return t.length <= n ? t : `${t.slice(0, n - 1).trimEnd()}…`;
};

/** Le message d'un problème : code, résumé, action proposée, lien, et comment répondre. */
export function texteProbleme(p: { code: string; source: SourceProbleme; type?: string | null; resume: string; action?: string | null; lien?: string | null }): string {
  const lignes = [`${emojiProbleme(p.source, p.type)} ${p.code} · ${court(p.resume, 700)}`];
  if (p.action) lignes.push(`→ ${court(p.action, 400)}`);
  if (p.lien) lignes.push(p.lien);
  lignes.push("");
  lignes.push(`Réponds en citant ce message (ou « ${p.code} … »). « règle: … » = règle du support ; « grok ? » ou « creuse » = analyse.`);
  return lignes.join("\n");
}

/** Le résumé du vendredi : le texte de la fonction vendredi (action resume) et son lien. */
export function texteVendredi(code: string, r: { texte: string; lien: string | null }): string {
  return [`📅 ${code} · Kill du vendredi`, court(r.texte, 3300), r.lien ?? "", "", `Réponds en citant ce message (« grok ? » ou « creuse » pour une analyse).`]
    .filter((x, i, t) => x !== "" || (i > 0 && t[i - 1] !== "")).join("\n").trim();
}

/** Vendredi, 10 h à Paris (le cron passe sur les deux heures UTC possibles). */
export const estVendrediDix = (p: { isoJour: number; heure: number }) => p.isoJour === 5 && p.heure === 10;

/** Les variables du modèle « nouveau problème » hors fenêtre : le code et le résumé court. */
export const variablesModeleMax = (code: string, resume: string) => [code, court(resume, 200)];

/**
 * Le modèle Meta proposé pour un nouveau problème hors de la fenêtre de 24 h (à soumettre par l'action
 * soumettre_modele_max, puis à mettre dans support_whatsapp_max.modele_hors_fenetre une fois APPROVED).
 */
export const MODELE_MAX_PROBLEME: ModeleV2 = {
  nom: "os_new_issue",
  variables: ["code", "résumé"],
  corps: "New issue {{1}} needs your decision: {{2}}\n\nReply to this message to answer.",
  exemples: ["P12", "A poster has been waiting 30 hours for an answer about her payment."],
  boutons: [],
};

// ---------------------------------------------------------------------------------------------------------------
// 05/12 (Max) : le récap support (9 h et 18 h, Paris), derrière le réglage support_recap_max (éteint par défaut)
// ---------------------------------------------------------------------------------------------------------------

export interface ReglageRecap {
  actif: boolean;
  /** Les heures de Paris du récap (défaut : 9 h et 18 h). */
  heures: number[];
  /** Au plus N lignes dans un récap (le reste : « + N autres »). */
  maxLignes: number;
}

/** Le réglage support_recap_max lu prudemment : tout ce qui n'est pas { mode: "on" } est éteint. */
export function lireReglageRecap(v: unknown): ReglageRecap {
  const r = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const heures = (Array.isArray(r.heures) ? r.heures : [9, 18]).map(Number).filter((h) => Number.isInteger(h) && h >= 0 && h <= 23);
  const n = Number(r.max_lignes);
  return {
    actif: r.mode === "on",
    heures: heures.length ? [...new Set(heures)] : [9, 18],
    maxLignes: Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), 30) : 20,
  };
}

export type GenreLigneRecap = "pas_regle" | "incertain";

/** La signature d'une ligne du récap : une demande n'y revient que pour un nouvel événement (rouverte ou pas sûr à nouveau). */
export function signatureLigneRecap(demande: string, genre: GenreLigneRecap, quand: string): string {
  return `recap:${genre}:${demande}:${quand}`;
}

/** La signature du message de récap : un par jour et par créneau. */
export function signatureRecap(jour: string, heure: number): string {
  return `recap:${jour}:${heure}`;
}

/** Le texte du récap (français, pour Max) : une ligne par demande avec son code, groupées par genre. */
export function texteRecap(
  code: string,
  o: { heure: number; lignes: { code: string; genre: GenreLigneRecap; resume: string }[]; autres: number; lien: string | null },
): string {
  const bloc = (genre: GenreLigneRecap, titre: string) => {
    const l = o.lignes.filter((x) => x.genre === genre);
    return l.length ? [titre, ...l.map((x) => `• ${x.code} · ${court(x.resume, 220)}`), ""] : [];
  };
  return [
    `🧾 ${code} · Récap support de ${o.heure} h : ${o.lignes.length + o.autres} demande(s)`,
    "",
    ...bloc("pas_regle", "Pas réglé selon le posteur :"),
    ...bloc("incertain", "Le bot n'était pas sûr :"),
    ...(o.autres > 0 ? [`+ ${o.autres} autre(s) : ${o.lien ?? "page Support"}`, ""] : o.lien ? [o.lien, ""] : []),
    "Réponds « P41 … » avec le code de la ligne : ta réponse part au posteur (dans sa langue). « règle: … » = règle du support ; « grok ? » = analyse.",
  ].join("\n").slice(0, 3900);
}
