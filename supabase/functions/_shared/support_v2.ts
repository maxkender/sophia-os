/**
 * Bot support v2 (05/12, Max : « le support est trop bête… il comprend tout le contexte, il voit les captures et il agit
 * au lieu de juste parler »). Le chef d'orchestre, derrière le réglage support_bot_v2 :
 *
 *   off        : rien ne change (l'ancien bot répond) ;
 *   simulation : l'ancien bot répond ; le v2 lit la même conversation, décide et ENREGISTRE ce qu'il aurait fait
 *                (support_v2_simulations), sans rien envoyer ni exécuter ;
 *   on         : le v2 répond (WhatsApp, Slack, Help, email), agit (si support_bot_v2_actions est à on) ou passe la main.
 *
 * Une CONVERSATION, pas un message : même fil Slack, WhatsApp dans les 30 min, même posteur sur le même canal tant que la
 * demande est ouverte. Les messages d'une rafale (4 messages WhatsApp en 1 minute) attendent quelques secondes : seul le
 * dernier fait répondre, une fois, à toute la rafale. La fiche du posteur est relue à chaque réponse ; les faits viennent
 * de support_connaissances (statut « valide » ; « a_valider » seulement en évaluation) ; les captures lues sont dans le
 * texte des messages (lignes « [Screenshot: …] ») et dans support_captures.
 */
import { generateTextFast } from "./gemini.ts";
import { type ExempleMax, exemplesProches } from "./support_sources.ts";
import { TEXTES_MELLOW } from "./mellow_bot.ts";
import { signer } from "./bot_support.ts";
import { envoyerWhatsApp } from "./whatsapp_envoi.ts";
import { jetonSlackFaq, posterSlack } from "./faq_moteur.ts";
import {
  appareil,
  type CanalV2,
  controlerReponse,
  DEMANDE_OUVERTE_H,
  detecterLangue,
  langueDemandee,
  FENETRE_WHATSAPP_MIN,
  interlocuteurProbable,
  masquerSensible,
  rattacherConversation,
  sansSignature,
  similarite,
  typeMessage,
} from "./support_v2_regles.ts";
import {
  type ActionDispo,
  actionARedire,
  actionReussie,
  assemblerConversation,
  avantModele,
  type AvantModele,
  type DecisionModeleV2,
  type ElementConv,
  type EntreeV2,
  type FaitV2,
  finaliserV2,
  type IssueAction,
  lireDecisionV2,
  messageIncomplet,
  messagesEnAttente,
  PROCEDURES_V2,
  promptApresAction,
  promptReparation,
  promptV2,
  reponseReparable,
  type ResultatV2,
  separerCaptures,
  textePassation,
  texteFait,
} from "./support_v2_cerveau.ts";
import { candidatTexte, emailsDans, type FicheV2, ficheCandidat, fichePosteurSupport, ficheV2Texte, langueFiche, reponsesDejaDonnees } from "./support_v2_fiche.ts";

// deno-lint-ignore no-explicit-any
type Db = any;

export type ModeV2 = "off" | "simulation" | "on";

/** Une rafale : on attend ce délai avant de répondre ; un message plus récent du même posteur prend la main. */
export const ATTENTE_RAFALE_MS: Record<CanalV2, number> = { whatsapp: 20_000, slack: 8_000, help: 0, email: 0 };
/**
 * Un message « incomplet » (une capture seule, une phrase sans question) : on attend encore la suite avant de répondre
 * (WhatsApp : 90 s en tout ; Slack : 38 s). Reste sous la limite d'une fonction (150 s) avec la réponse.
 */
export const ATTENTE_SUITE_MS: Record<CanalV2, number> = { whatsapp: 70_000, slack: 30_000, help: 0, email: 0 };

// ---------------------------------------------------------------------------------------------------------------
// Réglages
// ---------------------------------------------------------------------------------------------------------------

export function lireMode(v: unknown): ModeV2 {
  const m = typeof v === "string" ? v : v && typeof v === "object" ? (v as { mode?: unknown }).mode : null;
  return m === "on" || m === "simulation" ? m : "off";
}

async function valeurReglage(db: Db, cle: string): Promise<unknown> {
  try {
    const { data, error } = await db.from("reglages").select("valeur").eq("cle", cle).maybeSingle();
    return error ? null : data?.valeur ?? null;
  } catch {
    return null;
  }
}

/** Le mode du v2 (off par défaut, et en cas d'erreur de lecture). */
export async function lireModeV2(db: Db): Promise<ModeV2> {
  return lireMode(await valeurReglage(db, "support_bot_v2"));
}

/** Les actions du v2 (support_bot_v2_actions = on) : sinon une action utile devient une passation à l'équipe. */
export async function actionsV2Permises(db: Db): Promise<boolean> {
  return lireMode(await valeurReglage(db, "support_bot_v2_actions")) === "on";
}

// ---------------------------------------------------------------------------------------------------------------
// Sources : faits validés, consignes, exemples de Max
// ---------------------------------------------------------------------------------------------------------------

const texteDe = (...v: unknown[]) => v.find((x) => typeof x === "string" && x.trim()) as string | undefined;

/** Une ligne de support_connaissances lue en fait (colonnes tolérées : texte / fait / contenu, sujet / categorie…). */
export function lireFait(r: Record<string, unknown>, plateforme: string | null = null): FaitV2 | null {
  const texte = texteDe(r.fait_en, r.texte, r.fait, r.contenu, r.enonce, r.reponse);
  if (!texte) return null;
  if (r.actif === false || r.archive === true || r.archive_at) return null;
  const s = String(r.statut ?? "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  const statut = s === "valide" ? "valide" : s === "a_valider" || s === "a valider" ? "a_valider" : null;
  if (!statut) return null;
  const portee = texteDe(r.portee, r.plateforme)?.toLowerCase();
  if (plateforme && portee && !["tous", "all", "toutes"].includes(portee) && portee !== plateforme) return null;
  const id = String(texteDe(r.cle, r.code) ?? String(r.id ?? "").slice(0, 8));
  const detail = texteDe(r.fait_fr, r.detail)?.replace(/\s*\[à confirmer\]\s*/giu, " ").trim() || null;
  return { id, texte: texte.trim(), statut, sujet: texteDe(r.sujet, r.theme, r.categorie, r.titre) ?? null, detail: detail && detail !== texte.trim() ? detail : null, ouvert: pointsOuverts(detail) };
}

/** Les phrases d'un détail qui laissent un point ouvert (« à décider par Max », « à confirmer par Max », « se contredisent »). */
export function pointsOuverts(detail: string | null | undefined): string | null {
  const phrases = String(detail ?? "").split(/(?<=[.;!?])\s+/u).filter((p) => /à décider|à confirmer par|à trancher|se contredisent|\?\s*\(|ou non \?/iu.test(p));
  return phrases.length ? phrases.join(" ").slice(0, 300) : null;
}

/** Les faits (validés ; « à valider » en plus seulement pour l'évaluation). Ne lève pas : [] si la table manque. */
export async function chargerFaits(db: Db, o: { aValider?: boolean; plateforme?: string | null } = {}): Promise<FaitV2[]> {
  try {
    const { data, error } = await db.from("support_connaissances").select("*").limit(800);
    if (error) throw new Error(error.message);
    return ((data ?? []) as Record<string, unknown>[])
      .map((r) => lireFait(r, o.plateforme ?? null))
      .filter((f): f is FaitV2 => !!f && (f.statut === "valide" || !!o.aValider));
  } catch (e) {
    console.warn(`[support v2] faits illisibles : ${e instanceof Error ? e.message : e}`);
    return [];
  }
}

export async function chargerConsignes(db: Db): Promise<string[]> {
  const { data, error } = await db.from("support_consignes").select("texte").eq("actif", true).order("cree_at").limit(200);
  if (error) console.warn(`[support v2] consignes : ${error.message}`);
  return ((data ?? []) as { texte: string | null }[]).map((c) => c.texte ?? "").filter((t) => t.trim());
}

export async function chargerExemples(db: Db): Promise<ExempleMax[]> {
  const { data, error } = await db.from("support_exemples_max").select("question, reponse, categorie, plateforme, statut")
    .neq("statut", "refuse").order("cree_at", { ascending: false }).limit(300);
  if (error) console.warn(`[support v2] exemples : ${error.message}`);
  return (data ?? []) as ExempleMax[];
}

/** Les textes types de l'annonce Mellow : jamais collés en réponse à une question précise. */
export const ANNONCES_MELLOW: string[] = Object.entries(TEXTES_MELLOW as unknown as Record<string, unknown>)
  .filter(([k, v]) => typeof v === "string" && /excuses|pourquoi|annonce/.test(k))
  .map(([, v]) => v as string);

// ---------------------------------------------------------------------------------------------------------------
// La conversation, par canal
// ---------------------------------------------------------------------------------------------------------------

/** Un message de la base en élément de conversation (captures séparées du texte). */
export function element(de: ElementConv["de"], at: string, texteBrut: string | null | undefined, ref: string, demande?: string | null, captures: string[] = []): ElementConv {
  const s = separerCaptures(texteBrut);
  return { de, at, texte: s.texte, captures: [...s.captures, ...captures], ref, demande_id: demande ?? null };
}

/** L'auteur d'un envoi WhatsApp : l'équipe (réponse depuis la Boîte) ou nous (bot, relances). */
export function auteurEnvoi(motif: string | null | undefined): ElementConv["de"] {
  return /^(reponse_support|support_reponse|manuel|max)/.test(String(motif ?? "")) ? "equipe" : "bot";
}

async function capturesTable(db: Db, filtre: { refs?: string[]; demandes?: string[] }): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  try {
    let q = db.from("support_captures").select("ref, demande_id, statut, lecture, raison, cree_at").order("cree_at").limit(80);
    if (filtre.refs?.length) q = q.in("ref", filtre.refs);
    else if (filtre.demandes?.length) q = q.in("demande_id", filtre.demandes);
    else return out;
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    for (const c of (data ?? []) as { ref: string | null; demande_id: string | null; statut: string; lecture: Record<string, unknown> | null; raison: string | null }[]) {
      const l = c.lecture ?? {};
      const lu = c.statut === "lu"
        ? [l.appli, l.ecran, l.erreur ? `error shown: "${l.erreur}"` : null, l.resume, l.texte_visible ? `visible text: "${String(l.texte_visible).slice(0, 500)}"` : null].filter(Boolean).join(" ; ")
        : `(screenshot not readable${c.raison ? ` : ${c.raison}` : ""})`;
      const cle = filtre.refs?.length ? c.ref ?? "" : c.demande_id ?? "";
      out.set(cle, [...(out.get(cle) ?? []), lu]);
    }
  } catch (e) {
    console.warn(`[support v2] captures : ${e instanceof Error ? e.message : e}`);
  }
  return out;
}

export interface ConversationLue {
  conversation: ElementConv[];
  /** La demande à laquelle rattacher le message (conversation en cours), sinon null. */
  demande: string | null;
  pourquoi: string | null;
}

/** WhatsApp : ses messages reçus et nos envois (relances comprises), la dernière fenêtre de 30 min ou la demande ouverte. */
export async function conversationWhatsApp(db: Db, o: { e164: string; poster: string | null; courant?: string | null; jusqua?: string | null }): Promise<ConversationLue> {
  let qr = db.from("whatsapp_recus").select("wamid, type, texte, transcription, recu_at, demande_id").eq("de", o.e164).order("recu_at", { ascending: false }).limit(60);
  let qe = db.from("whatsapp_envois").select("cle, texte, motif, modele, cree_at, envoye_at, demande_id, statut").eq("e164", o.e164)
    .in("statut", ["envoye", "livre", "lu"]).order("cree_at", { ascending: false }).limit(60);
  if (o.jusqua) {
    const borne = new Date(Date.parse(o.jusqua) + 2 * 3_600_000).toISOString();
    qr = qr.lte("recu_at", borne);
    qe = qe.lte("cree_at", borne);
  }
  const [{ data: recus }, { data: envois }] = await Promise.all([qr, qe]);
  const r = (recus ?? []) as { wamid: string; type: string | null; texte: string | null; transcription: string | null; recu_at: string; demande_id: string | null }[];
  const caps = await capturesTable(db, { refs: r.map((x) => x.wamid) });
  const elements: ElementConv[] = [
    ...r.map((x) => {
      const texte = x.texte || (x.transcription ? `[voice] ${x.transcription}` : `[${x.type ?? "media"}]`);
      const e = element("posteur", x.recu_at, texte, x.wamid, x.demande_id, caps.get(x.wamid) ?? []);
      if (!e.texte && e.captures?.length) e.texte = "[image]";
      return e;
    }),
    ...((envois ?? []) as { cle: string | null; texte: string | null; motif: string | null; modele: { nom?: string } | null; cree_at: string; envoye_at: string | null; demande_id: string | null }[])
      .map((x) => {
        const relance = !/^(reponse_bot|reponse_support|support_reponse|manuel)/.test(String(x.motif ?? ""));
        const texte = relance ? `[relance ${x.motif ?? x.modele?.nom ?? ""}] ${x.texte ?? ""}`.trim() : x.texte ?? "";
        return element(auteurEnvoi(x.motif), x.envoye_at ?? x.cree_at, texte, x.cle ?? x.cree_at, x.demande_id);
      }),
  ];
  const ouverte = await demandeOuverte(db, { poster: o.poster, sources: ["whatsapp"], avant: o.jusqua ?? null });
  const conversation = assemblerConversation(elements, { courant: o.courant ?? null, fenetreMin: FENETRE_WHATSAPP_MIN, depuis: ouverte?.cree_at ?? null });
  // Rattacher : la demande d'un message de la fenêtre, sinon la demande encore ouverte.
  const courant = o.courant ? r.find((x) => x.wamid === o.courant) : null;
  const at = courant?.recu_at ?? o.jusqua ?? new Date().toISOString();
  const dernieres = conversation.filter((e) => e.demande_id && e.ref !== o.courant)
    .map((e) => ({ demande_id: e.demande_id!, statut: "ouvert", at: e.at, canal: "whatsapp" as const }));
  if (ouverte) dernieres.push({ demande_id: ouverte.id, statut: ouverte.statut, at: ouverte.maj_at ?? ouverte.cree_at, canal: "whatsapp" });
  const rat = rattacherConversation({ canal: "whatsapp", at }, dernieres);
  return { conversation, demande: rat?.demande_id ?? null, pourquoi: rat?.pourquoi ?? null };
}

interface DemandeLue {
  id: string;
  statut: string;
  cree_at: string;
  maj_at: string | null;
  source: string | null;
  texte: string | null;
  bot_reponse: string | null;
  slack_canal: string | null;
  slack_ts: string | null;
}

const COLONNES_DEMANDE = "id, statut, cree_at, maj_at, source, texte, bot_reponse, slack_canal, slack_ts";

async function demandeOuverte(db: Db, o: { poster: string | null; sources: string[]; canalSlack?: string | null; avant?: string | null }): Promise<DemandeLue | null> {
  if (!o.poster) return null;
  const ref = o.avant ? Date.parse(o.avant) : Date.now();
  let q = db.from("support_demandes").select(COLONNES_DEMANDE).eq("poster_id", o.poster).in("source", o.sources)
    .in("statut", ["ouvert", "bot", "attente_posteur"]).gte("maj_at", new Date(ref - DEMANDE_OUVERTE_H * 3_600_000).toISOString())
    .order("cree_at", { ascending: false }).limit(1);
  if (o.avant) q = q.lte("cree_at", o.avant);
  if (o.canalSlack) q = q.eq("slack_canal", o.canalSlack);
  const { data } = await q;
  return ((data ?? []) as DemandeLue[])[0] ?? null;
}

/** Les éléments d'une liste de demandes : leur texte (le posteur), nos réponses et la suite (support_messages). */
async function elementsDemandes(db: Db, demandes: DemandeLue[]): Promise<ElementConv[]> {
  if (!demandes.length) return [];
  const ids = demandes.map((d) => d.id);
  const [{ data: msgs }, caps] = await Promise.all([
    db.from("support_messages").select("id, demande_id, auteur, texte, cree_at").in("demande_id", ids).order("cree_at").limit(300),
    capturesTable(db, { demandes: ids }),
  ]);
  const parDemande = new Map<string, { id: string; demande_id: string; auteur: string; texte: string | null; cree_at: string }[]>();
  for (const m of (msgs ?? []) as { id: string; demande_id: string; auteur: string; texte: string | null; cree_at: string }[]) {
    parDemande.set(m.demande_id, [...(parDemande.get(m.demande_id) ?? []), m]);
  }
  const out: ElementConv[] = [];
  for (const d of demandes) {
    const ms = parDemande.get(d.id) ?? [];
    const premier = element("posteur", d.cree_at, d.texte, d.id, d.id);
    // Des captures de la table que le texte ne porte pas (lues après coup) : jointes au premier message de la demande.
    const enPlus = (caps.get(d.id) ?? []).slice(premier.captures?.length ?? 0);
    premier.captures = [...(premier.captures ?? []), ...enPlus];
    out.push(premier);
    let botVu = false;
    for (const m of ms) {
      const de: ElementConv["de"] = m.auteur === "posteur" ? "posteur" : m.auteur === "bot" ? "bot" : "equipe";
      if (de === "bot") botVu = true;
      out.push(element(de, m.cree_at, m.texte, m.id, d.id));
    }
    if (!botVu && d.bot_reponse) out.push(element("bot", new Date(Date.parse(d.cree_at) + 1).toISOString(), d.bot_reponse, `bot:${d.id}`, d.id));
  }
  return out;
}

/**
 * Slack, Help, email : la conversation = la demande du fil (Slack) ou la demande ouverte du même posteur sur le même
 * canal, plus ses autres demandes du même canal des dernières 48 h (Help : chaque message y était une demande).
 */
export async function conversationDemandes(db: Db, o: {
  canal: CanalV2;
  poster: string | null;
  slack?: { canal: string; ts: string; fil?: string | null } | null;
  courant?: string | null;
  courantTexte?: string | null;
  jusqua?: string | null;
}): Promise<ConversationLue> {
  const sources = o.canal === "slack" ? ["slack_salon", "slack"] : o.canal === "email" ? ["email"] : ["help"];
  const demandes: DemandeLue[] = [];
  let rat: { demande_id: string; pourquoi: string } | null = null;
  if (o.slack?.fil) {
    const { data } = await db.from("support_demandes").select(COLONNES_DEMANDE).eq("slack_canal", o.slack.canal).eq("slack_ts", o.slack.fil).limit(1);
    const d = ((data ?? []) as DemandeLue[])[0];
    if (d) {
      demandes.push(d);
      rat = { demande_id: d.id, pourquoi: "fil_slack" };
    }
  }
  if (o.poster) {
    const ref = o.jusqua ? Date.parse(o.jusqua) : Date.now();
    let q = db.from("support_demandes").select(COLONNES_DEMANDE).eq("poster_id", o.poster).in("source", sources)
      .gte("cree_at", new Date(ref - DEMANDE_OUVERTE_H * 3_600_000).toISOString()).order("cree_at", { ascending: false }).limit(12);
    if (o.jusqua) q = q.lte("cree_at", new Date(ref + 60_000).toISOString());
    if (o.slack?.canal) q = q.eq("slack_canal", o.slack.canal);
    const { data } = await q;
    for (const d of (data ?? []) as DemandeLue[]) if (!demandes.some((x) => x.id === d.id)) demandes.push(d);
    if (!rat) {
      // Même posteur, même canal (même salon Slack), demande encore ouverte : le message la rejoint.
      const ouverte = await demandeOuverte(db, { poster: o.poster, sources, canalSlack: o.slack?.canal ?? null, avant: o.jusqua ?? null });
      if (ouverte && ouverte.id !== o.courant && (!o.slack || ouverte.slack_ts !== o.slack.ts)) rat = { demande_id: ouverte.id, pourquoi: "demande_ouverte" };
    }
  }
  const elements = await elementsDemandes(db, demandes);
  const conversation = assemblerConversation(elements, { courant: o.courant ?? null, courantTexte: o.courantTexte ?? null, max: 30 });
  return { conversation, demande: rat?.demande_id ?? null, pourquoi: rat?.pourquoi ?? null };
}

// ---------------------------------------------------------------------------------------------------------------
// Penser : de la conversation à la décision (rien n'est envoyé ici)
// ---------------------------------------------------------------------------------------------------------------

export interface OptionsPenser {
  canal: CanalV2;
  public?: boolean;
  poster: string | null;
  conversation: ElementConv[];
  actions?: ActionDispo[];
  actionsPermises: boolean;
  /** Évaluation : les faits « à valider » sont lus (et marqués). */
  faitsAValider?: boolean;
  /** Évaluation et simulation : la fiche ne montre que les demandes antérieures à ce moment. */
  jusqua?: string | null;
  /** Évaluation : les exemples de Max trop proches de ces textes sont écartés (pas de réponse soufflée). */
  exclureExemples?: string[];
  generer?: (prompt: string) => Promise<string>;
  /** Déjà chargés (évaluation : une seule lecture pour 40 cas). */
  sources?: { faits?: FaitV2[]; consignes?: string[]; exemples?: ExempleMax[] };
  fiche?: FicheV2 | null;
  maintenant?: Date;
  /** Une capture seule à qui personne n'a ajouté de question (l'attente est passée) : on y répond. */
  repondreCaptureSeule?: boolean;
  /** WhatsApp : le numéro (pour retrouver la candidature d'une personne sans compte). */
  e164?: string | null;
}

export interface PenseeV2 {
  entree: EntreeV2;
  avant: AvantModele;
  decision: DecisionModeleV2 | null;
  resultat: ResultatV2;
  brut: string | null;
  erreur: string | null;
  duree_ms: number;
}

/** La langue de la réponse : celle de ses messages, sinon celle de sa fiche, sinon l'anglais. */
export function langueConversation(conversation: readonly ElementConv[], fiche: FicheV2 | null): string {
  const lui = conversation.filter((m) => m.de === "posteur").map((m) => m.texte).filter((t) => !/^\[[a-z_]+\]$/i.test(t.trim()));
  const recents = lui.slice(-4).join("\n");
  const prefere = langueFiche(fiche);
  // Il a demandé une langue (« Deutschsprachig auch anwesend? ») : celle-là.
  const demandee = lui.map(langueDemandee).filter(Boolean).at(-1);
  if (demandee) return demandee;
  const detectee = detecterLangue(recents, { prefere }) ?? detecterLangue(lui.join("\n"), { prefere }) ?? prefere ?? "en";
  // Il écrit en anglais mais a écrit au moins un message dans la langue de sa fiche (« Deutschsprachig auch anwesend? ») :
  // sa langue.
  if (detectee === "en" && prefere && prefere !== "en" && lui.some((t) => detecterLangue(t, { prefere }) === prefere)) return prefere;
  return detectee;
}

export async function penserV2(db: Db, o: OptionsPenser): Promise<PenseeV2> {
  const t0 = Date.now();
  const generer = o.generer ?? generateTextFast;
  const fiche0 = o.fiche !== undefined ? o.fiche : await fichePosteurSupport(db, o.poster);
  // Simulation / évaluation : la fiche ne doit pas montrer la réponse (future) de l'ancien bot à cette conversation.
  const fiche = fiche0 && o.jusqua
    ? { ...fiche0, demandes_support: (fiche0.demandes_support ?? []).filter((d) => !d.at || Date.parse(d.at) < Date.parse(o.jusqua!) - 1000) }
    : fiche0;
  const [faits, consignes, exemples] = await Promise.all([
    o.sources?.faits ?? chargerFaits(db, { aValider: o.faitsAValider, plateforme: fiche?.profil?.canal_paie ?? null }),
    o.sources?.consignes ?? chargerConsignes(db),
    o.sources?.exemples ?? chargerExemples(db),
  ]);
  // Les données sensibles ne partent jamais au modèle.
  const conversation = o.conversation.map((m) => ({ ...m, texte: masquerSensible(m.texte), captures: (m.captures ?? []).map(masquerSensible) }));
  const lui = conversation.filter((m) => m.de === "posteur").map((m) => [m.texte, ...(m.captures ?? [])].join("\n")).join("\n");
  const attente = messagesEnAttente(conversation).map((m) => m.texte).join("\n");
  const exclus = o.exclureExemples ?? [];
  const proches = exemplesProches(attente || lui, exemples.filter((x) => !exclus.some((t) => similarite(x.question, t) >= 0.5)), { plateforme: fiche?.profil?.canal_paie ?? null, n: 4 });
  const precedentes = [...new Set([...reponsesDejaDonnees(fiche), ...conversation.filter((m) => m.de !== "posteur").map((m) => m.texte)])].filter(Boolean);
  // Pas de compte : peut-être un candidat (Join) ; sa candidature est lue, rien n'est écrit.
  const candidat = fiche ? null : await ficheCandidat(db, { e164: o.e164 ?? null, emails: emailsDans(o.conversation.filter((m) => m.de === "posteur").map((m) => m.texte)) });
  const interlocuteur = candidat && !/abonnement|subscription|refund|rembours|iade|abonelik|prelev|charged/i.test(lui) ? "candidat_join" : interlocuteurProbable(lui, { connu: !!fiche });
  const entree: EntreeV2 = {
    canal: o.canal,
    public: !!o.public,
    langue: langueConversation(conversation, fiche),
    connu: !!fiche,
    interlocuteur,
    fiche: fiche ? ficheV2Texte(fiche, { maintenant: o.maintenant })
      : candidat ? candidatTexte(candidat)
      : "FICHE DU POSTEUR : introuvable dans l'OS (pas de compte relié à ce canal).",
    conversation,
    faits,
    faitsAValiderPermis: !!o.faitsAValider,
    procedures: PROCEDURES_V2,
    consignes,
    exemples: proches.map((x) => ({ question: x.question, reponse: x.reponse })),
    actions: o.actions ?? [],
    precedentes,
    appareil: appareil(lui),
    maintenant: (o.maintenant ?? new Date()).toISOString(),
  };
  const avant0 = avantModele(conversation);
  const avant: AvantModele = avant0.suite === "attendre" && o.repondreCaptureSeule ? { ...avant0, suite: "modele" } : avant0;
  let decision: DecisionModeleV2 | null = null;
  let brut: string | null = null;
  let erreur: string | null = null;
  if (avant.suite === "modele") {
    const prompt = promptV2(entree);
    for (let essai = 0; essai < 2 && !decision; essai++) {
      try {
        brut = await generer(essai ? `${prompt}\n\nRAPPEL : un seul objet JSON valide, rien d'autre.` : prompt);
        decision = lireDecisionV2(brut, entree.actions);
      } catch (e) {
        erreur = e instanceof Error ? e.message : String(e);
      }
    }
    if (!decision && !erreur) erreur = "réponse du modèle illisible";
  }
  let resultat = finaliserV2(entree, avant, decision, { actionsPermises: o.actionsPermises, annonces: ANNONCES_MELLOW });
  // Bloquée pour une raison de forme (mot interdit, trop longue, chiffre non validé…) : une réécriture, contrôlée à nouveau.
  if (decision && reponseReparable(resultat, decision)) {
    try {
      const texte = (await generer(promptReparation({ langue: resultat.langue, reponse: decision.reponse, bloquants: resultat.controle?.bloquants ?? [], canal: o.canal }))).trim().replace(/^[«"]\s*|\s*[»"]$/g, "");
      const corrigee = { ...decision, reponse: texte };
      const r2 = finaliserV2(entree, avant, corrigee, { actionsPermises: o.actionsPermises, annonces: ANNONCES_MELLOW });
      if (!r2.escalade) {
        resultat = { ...r2, raisons: [`réécrite : ${(resultat.controle?.bloquants ?? []).join(" ; ")}`] };
        decision = corrigee;
      }
    } catch (e) {
      console.warn(`[support v2] réécriture : ${e instanceof Error ? e.message : e}`);
    }
  }
  return { entree, avant, decision, resultat, brut, erreur, duree_ms: Date.now() - t0 };
}

// ---------------------------------------------------------------------------------------------------------------
// Agir : l'action choisie, puis la réponse qui dit ce qui a été FAIT
// ---------------------------------------------------------------------------------------------------------------

export type ExecuteurV2 = (a: { type: string; params: Record<string, unknown> }, ctx: { poster: string; demande: string | null; simulation: boolean }) => Promise<IssueAction>;

export interface Agi {
  resultat: ResultatV2;
  issue: IssueAction | null;
}

/**
 * Exécute l'action (ou la simule) et ajuste la réponse : faite → la réponse du modèle (au passé) part ; rien à faire / à
 * préciser → la réponse est réécrite avec ce que l'action a trouvé (contrôlée) ; refus, erreur, interdit → passation (Max).
 */
export async function agirV2(p: PenseeV2, o: { poster: string | null; demande: string | null; executer?: ExecuteurV2; simulation: boolean; generer?: (prompt: string) => Promise<string> }): Promise<Agi> {
  const r = p.resultat;
  if (!r.action) return { resultat: r, issue: null };
  const passation = (raison: string): Agi => ({
    resultat: { ...r, action: null, envoyer: true, reponse: r.repli_si_action_echoue ?? textePassation(r.langue), niveau: "max", escalade: true, raisons: [...r.raisons, raison] },
    issue: null,
  });
  if (!o.poster || !o.executer) return passation(`action ${r.action.type} impossible (pas de posteur ou pas d'exécuteur) : à l'équipe`);
  let issue: IssueAction;
  try {
    issue = await o.executer(r.action, { poster: o.poster, demande: o.demande, simulation: o.simulation });
  } catch (e) {
    issue = { statut: "erreur", texte_posteur: null, escalade: true, raison: e instanceof Error ? e.message : String(e) };
  }
  // Faite : la réponse dit le VRAI résultat (relevé TikTok, étape Mellow…) quand l'action en donne un, pas celui que le
  // modèle avait deviné avant de la lancer. Sans texte de résultat : la réponse écrite avant l'action.
  const faite = actionReussie(issue);
  if (faite && !issue.texte_posteur) return { resultat: r, issue };
  if (faite || actionARedire(issue)) {
    try {
      const question = messagesEnAttente(p.entree.conversation).map((m) => m.texte).join("\n");
      const texte = (await (o.generer ?? generateTextFast)(promptApresAction({ langue: r.langue, question, action: r.action.type, issue, precedentes: p.entree.precedentes }))).trim();
      const c = controlerReponse(texte, {
        canal: p.entree.canal,
        langue: r.langue,
        sources: [p.entree.fiche, issue.texte_posteur ?? "", ...p.entree.faits.filter((f) => f.statut === "valide" || p.entree.faitsAValiderPermis).map(texteFait)],
        precedentes: p.entree.precedentes,
        message: question,
        annonces: ANNONCES_MELLOW,
      });
      if (c.ok) return { resultat: { ...r, reponse: texte, controle: c }, issue };
      if (faite && r.langue === "en") return { resultat: { ...r, reponse: issue.texte_posteur }, issue };
      return { ...passation(`réponse après action bloquée : ${c.bloquants.join(" ; ")}`), issue };
    } catch (e) {
      if (faite && r.langue === "en") return { resultat: { ...r, reponse: issue.texte_posteur }, issue };
      return { ...passation(`réponse après action : ${e instanceof Error ? e.message : e}`), issue };
    }
  }
  return { ...passation(`action ${r.action.type} : ${issue.statut} (${issue.raison})`), issue };
}

// ---------------------------------------------------------------------------------------------------------------
// Rafales et journal
// ---------------------------------------------------------------------------------------------------------------

const dormir = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Un message plus récent du même posteur sur le même canal est-il arrivé ? (il répondra pour toute la rafale) */
export async function messagePlusRecent(db: Db, o: { canal: CanalV2; at: string; e164?: string | null; poster?: string | null; slackCanal?: string | null; demande?: string | null }): Promise<boolean> {
  if (o.canal === "whatsapp" && o.e164) {
    const { data } = await db.from("whatsapp_recus").select("wamid").eq("de", o.e164).gt("recu_at", o.at).limit(1);
    return (data ?? []).length > 0;
  }
  if (o.canal === "slack" && o.poster) {
    const [{ data: d }, { data: m }] = await Promise.all([
      db.from("support_demandes").select("id").eq("poster_id", o.poster).in("source", ["slack_salon", "slack"]).gt("cree_at", o.at).limit(1),
      o.demande ? db.from("support_messages").select("id").eq("demande_id", o.demande).eq("auteur", "posteur").gt("cree_at", o.at).limit(1) : Promise.resolve({ data: [] }),
    ]);
    return (d ?? []).length + (m ?? []).length > 0;
  }
  return false;
}

/** La ligne de support_v2_simulations (simulation, évaluation, ou trace d'une vraie réponse). Ne lève pas. */
export async function journaliserV2(db: Db, o: {
  mode: "simulation" | "eval" | "on";
  canal: CanalV2;
  poster: string | null;
  demande: string | null;
  ref: string | null;
  evalCas?: string | null;
  pensee: PenseeV2 | null;
  resultat: ResultatV2 | null;
  issue?: IssueAction | null;
  ancienne?: string | null;
  erreur?: string | null;
}): Promise<void> {
  const p = o.pensee;
  const r = o.resultat;
  try {
    const { error } = await db.from("support_v2_simulations").upsert({
      mode: o.mode, canal: o.canal, poster_id: o.poster, demande_id: o.demande, message_ref: o.ref, eval_cas: o.evalCas ?? null,
      conversation: (p?.entree.conversation ?? []).map((m) => ({ de: m.de, at: m.at, texte: m.texte.slice(0, 1500), captures: (m.captures ?? []).map((c) => c.slice(0, 600)) })),
      decision: { ...(p?.decision ?? {}), avant: p?.avant ?? null, langue: p?.entree.langue ?? null, interlocuteur: r?.interlocuteur ?? null, raisons: r?.raisons ?? [], attendre: r?.attendre ?? false, faits: p?.entree.faits.length ?? 0 },
      reponse: r?.envoyer ? r.reponse : null,
      niveau: r?.niveau ?? null,
      prive: r?.prive ?? null,
      action: r?.action ? { ...r.action, issue: o.issue ?? null } : o.issue ? { issue: o.issue } : null,
      controle: r?.controle ?? null,
      ancienne_reponse: o.ancienne ?? null,
      duree_ms: p?.duree_ms ?? null,
      erreur: o.erreur ?? p?.erreur ?? null,
    }, { onConflict: "mode,message_ref", ignoreDuplicates: true });
    if (error) throw new Error(error.message);
  } catch (e) {
    console.warn(`[support v2] journal : ${e instanceof Error ? e.message : e}`);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Simulation : à côté de l'ancien bot, rien n'est envoyé ni exécuté
// ---------------------------------------------------------------------------------------------------------------

export interface MessageV2 {
  canal: CanalV2;
  poster: string | null;
  texte: string;
  /** L'heure du message (ISO). */
  at: string;
  /** WhatsApp */
  e164?: string | null;
  wamid?: string | null;
  /** Slack : salon, ts du message, ts du fil (parent) s'il est dans un fil, public ou non. */
  slack?: { canal: string; ts: string; fil?: string | null; public?: boolean } | null;
  /** Help / email / suite de fil Slack : la demande de ce message (déjà créée par l'ancien flux). */
  demande?: string | null;
}

export interface DepsV2 {
  actions?: ActionDispo[];
  executer?: ExecuteurV2;
  generer?: (prompt: string) => Promise<string>;
}

export function refMessage(m: MessageV2): string {
  return m.canal === "whatsapp" ? `whatsapp:${m.wamid}` : m.canal === "slack" ? `slack:${m.slack?.canal}:${m.slack?.ts}` : `${m.canal}:${m.demande ?? m.at}`;
}

/** Ce que l'ancien bot a répondu à ce message (pour comparer). */
async function ancienneReponse(db: Db, m: MessageV2): Promise<string | null> {
  if (m.canal === "whatsapp" && m.wamid) {
    const { data } = await db.from("whatsapp_envois").select("texte").eq("cle", `bot:${m.wamid}`).limit(1);
    return ((data ?? []) as { texte: string | null }[])[0]?.texte ?? null;
  }
  if (m.demande) {
    const { data } = await db.from("support_messages").select("texte, cree_at").eq("demande_id", m.demande).eq("auteur", "bot").gte("cree_at", m.at).order("cree_at").limit(1);
    const t = ((data ?? []) as { texte: string | null }[])[0]?.texte;
    if (t) return t;
  }
  if (m.slack) {
    const { data } = await db.from("support_demandes").select("bot_reponse").eq("slack_canal", m.slack.canal).eq("slack_ts", m.slack.ts).limit(1);
    return ((data ?? []) as { bot_reponse: string | null }[])[0]?.bot_reponse ?? null;
  }
  return null;
}

export async function lireConversation(db: Db, m: MessageV2, o: { jusqua?: string | null } = {}): Promise<ConversationLue> {
  if (m.canal === "whatsapp") return await conversationWhatsApp(db, { e164: m.e164 ?? "", poster: m.poster, courant: m.wamid ?? null, jusqua: o.jusqua ?? null });
  return await conversationDemandes(db, {
    canal: m.canal, poster: m.poster, slack: m.slack ?? null, courant: m.demande && !m.slack?.fil ? m.demande : null, courantTexte: m.texte, jusqua: o.jusqua ?? null,
  });
}

/**
 * Une rafale : on attend quelques secondes ; si un message plus récent du même posteur arrive, c'est lui qui répondra à
 * toute la conversation (rend vrai). Une capture seule attend encore un peu la question qui suit.
 */
export async function attendreRafale(db: Db, m: MessageV2, o: { attente?: number; attenteSuite?: number } = {}): Promise<boolean> {
  const base = o.attente ?? ATTENTE_RAFALE_MS[m.canal];
  if (!base) return false;
  const plusRecent = () => messagePlusRecent(db, { canal: m.canal, at: m.at, e164: m.e164, poster: m.poster, slackCanal: m.slack?.canal, demande: m.demande });
  await dormir(base);
  if (await plusRecent()) return true;
  const suite = o.attenteSuite ?? ATTENTE_SUITE_MS[m.canal];
  if (suite && messageIncomplet(m.texte)) {
    await dormir(suite);
    return await plusRecent();
  }
  return false;
}

/** Mode simulation : appelée après l'ancien flux (EdgeRuntime.waitUntil). Ne lève pas. */
export async function simulerV2(db: Db, m: MessageV2, deps: DepsV2 = {}): Promise<{ ok: boolean; ignore?: string }> {
  try {
    if (await attendreRafale(db, m)) return { ok: true, ignore: "rafale : un message plus récent répondra" };
    const conv = await lireConversation(db, m);
    // La conversation finit sur le message courant (la réponse de l'ancien bot n'en fait pas partie).
    const pensee = await penserV2(db, {
      canal: m.canal, public: m.slack?.public ?? false, poster: m.poster, conversation: conv.conversation, e164: m.e164 ?? null,
      actions: deps.actions, actionsPermises: true, jusqua: m.at, generer: deps.generer, repondreCaptureSeule: true,
    });
    const { resultat, issue } = await agirV2(pensee, { poster: m.poster, demande: conv.demande ?? m.demande ?? null, executer: deps.executer, simulation: true, generer: deps.generer });
    await journaliserV2(db, {
      mode: "simulation", canal: m.canal, poster: m.poster, demande: conv.demande ?? m.demande ?? null, ref: refMessage(m), pensee, resultat, issue,
      ancienne: await ancienneReponse(db, m),
    });
    return { ok: true };
  } catch (e) {
    console.warn(`[support v2] simulation : ${e instanceof Error ? e.message : e}`);
    await journaliserV2(db, { mode: "simulation", canal: m.canal, poster: m.poster, demande: m.demande ?? null, ref: refMessage(m), pensee: null, resultat: null, erreur: e instanceof Error ? e.message : String(e) });
    return { ok: false };
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Mode on : le v2 répond, agit ou passe la main
// ---------------------------------------------------------------------------------------------------------------

export interface DepsOn extends DepsV2 {
  /** Slack : la réponse personnelle part en privé (DM si les DM ne sont pas en pause, sinon email). */
  envoyerPrive?: (poster: string, texte: string) => Promise<{ ok: boolean; canal: string; erreur?: string }>;
  /** L'alerte Slack à Max (en plus de WhatsApp, via la demande niveau « max »). */
  alerter?: (demande: string, o: { texte: string; categorie: string; raison: string }) => Promise<unknown>;
  plateforme?: string | null;
  nom?: string | null;
}

export interface SortieV2 {
  ok: boolean;
  id: string | null;
  niveau: string;
  envoi: string;
  /** Help / email : le texte à montrer ou à envoyer par l'appelant (déjà signé). */
  reponse: string | null;
  /** Rattaché à une rafale : le message plus récent répond pour toute la conversation. */
  groupe?: boolean;
  error?: string;
}

export const SOURCE_DEMANDE: Record<CanalV2, string> = { whatsapp: "whatsapp", slack: "slack_salon", help: "help", email: "email" };

/** Le message entre dans la demande de sa conversation, ou en ouvre une. Rend l'id de la demande. */
async function enregistrerMessage(db: Db, m: MessageV2, rattache: string | null, deps: DepsOn): Promise<string | null> {
  const maintenant = new Date().toISOString();
  if (rattache) {
    await db.from("support_messages").insert({ demande_id: rattache, auteur: "posteur", auteur_id: m.poster, texte: m.texte.slice(0, 4000) });
    await db.from("support_demandes").update({ posteur_at: maintenant, maj_at: maintenant }).eq("id", rattache);
    return rattache;
  }
  const { data, error } = await db.rpc("support_ajouter", {
    p: {
      poster_id: m.poster, type: "question", texte: m.texte, source: SOURCE_DEMANDE[m.canal], escalader: false, plateforme: deps.plateforme ?? null,
      bot_decision: "bot", slack_canal: m.slack?.canal ?? null, slack_ts: m.slack?.ts ?? null, slack_user: deps.nom ?? null,
    },
  });
  if (error) throw new Error(`support_ajouter : ${error.message}`);
  const id = (data as { id?: string } | null)?.id ?? null;
  if (id) await db.from("support_demandes").update({ bot_responsable: "v2" }).eq("id", id);
  return id;
}

/** Le texte part sur le canal du message (WhatsApp, fil Slack ou privé) ; Help et email : l'appelant l'affiche / l'envoie. */
async function envoyer(db: Db, m: MessageV2, r: ResultatV2, texte: string, demande: string | null, deps: DepsOn): Promise<string> {
  if (m.canal === "whatsapp") {
    const w = await envoyerWhatsApp(db, { e164: m.e164 ?? "", posterId: m.poster, motif: "reponse_bot", cle: `v2:${m.wamid}`, demandeId: demande, texte });
    return w.ok ? "whatsapp" : `whatsapp : ${w.erreur ?? w.statut}`;
  }
  if (m.canal === "slack" && m.slack) {
    // Personnel dans un salon public : en privé, sans rien écrire dans le salon (pas de « je t'ai écrit en privé »).
    if (r.prive && m.poster && deps.envoyerPrive) {
      const p = await deps.envoyerPrive(m.poster, texte);
      return p.ok ? `privé (${p.canal})` : `privé : ${p.erreur ?? "échec"}`;
    }
    const jeton = jetonSlackFaq();
    if (!jeton) return "slack : pas de jeton";
    const t = await posterSlack(jeton, m.slack.canal, texte, m.slack.fil ?? m.slack.ts);
    return t.ok ? "fil" : `fil : ${t.error}`;
  }
  return m.canal;
}

/**
 * Mode on : un message (WhatsApp, Slack, Help, email). Enregistré tout de suite dans la demande de sa conversation ; après
 * l'attente de rafale, le v2 lit toute la conversation, la fiche, les faits, agit si une action règle le problème, répond
 * dans la langue du posteur, ou passe la main (Max, ou Adrien pour un candidat).
 */
export async function repondreV2(db: Db, m: MessageV2, deps: DepsOn = {}): Promise<SortieV2> {
  let demande: string | null = null;
  try {
    const avantConv = await lireConversation(db, m);
    // Un accusé (« ok », « merci », « bye », un emoji) : jamais de demande à part ni de réponse ; il entre dans la
    // conversation en cours, ou il est noté « vu ».
    const seul = separerCaptures(m.texte);
    const type = typeMessage(seul.texte, { media: seul.captures.length > 0 });
    if (type === "accuse" || type === "vide" || type === "salutation") {
      if (avantConv.demande) await enregistrerMessage(db, m, avantConv.demande, deps);
      else if (m.poster) {
        await db.from("support_vus").upsert({ poster_id: m.poster, canal: m.canal, texte: m.texte.slice(0, 2000), ref: refMessage(m) }, { onConflict: "ref", ignoreDuplicates: true });
      }
      return { ok: true, id: avantConv.demande, niveau: "vu", envoi: "rien (accusé)", reponse: null };
    }
    demande = await enregistrerMessage(db, m, avantConv.demande, deps);
    if (await attendreRafale(db, { ...m, demande })) return { ok: true, id: demande, niveau: "rafale", envoi: "rien (un message plus récent répond)", reponse: null, groupe: true };
    const conv = await lireConversation(db, { ...m, demande });
    const permises = await actionsV2Permises(db);
    const pensee = await penserV2(db, {
      canal: m.canal, public: m.slack?.public ?? false, poster: m.poster, conversation: conv.conversation, e164: m.e164 ?? null,
      actions: deps.actions, actionsPermises: permises, generer: deps.generer, repondreCaptureSeule: m.canal === "whatsapp" || m.canal === "slack",
    });
    const { resultat: r0, issue } = await agirV2(pensee, { poster: m.poster, demande, executer: deps.executer, simulation: false, generer: deps.generer });
    // 17/12 (audit) : une réponse vide (rien que la signature) ne part jamais : passation à Max.
    const r: ResultatV2 = r0.envoyer && !sansSignature(r0.reponse ?? "")
      ? { ...r0, action: null, reponse: textePassation(r0.langue), niveau: "max" as const, escalade: true, raisons: [...r0.raisons, "réponse vide"] }
      : r0;
    const texte = r.envoyer && r.reponse ? signer(r.reponse, r.langue) : null;
    const envoi = texte ? await envoyer(db, m, r, texte, demande, deps) : r.attendre ? "rien (on attend la question)" : "rien";
    const maintenant = new Date().toISOString();
    if (demande) {
      if (texte && (m.canal !== "whatsapp" || envoi === "whatsapp")) {
        await db.from("support_messages").insert({ demande_id: demande, auteur: "bot", texte: texte.slice(0, 4000), envois: { [m.canal]: envoi } });
      }
      await db.from("support_demandes").update({
        ...(r.escalade
          ? { statut: "ouvert", niveau: r.niveau, escalade_at: maintenant, bot_decision: r.niveau }
          : texte ? { statut: "bot", niveau: "bot", bot_reponse: texte, bot_decision: "bot" } : {}),
        categorie: r.categorie, langue: r.langue, resume: r.resume, maj_at: maintenant,
        raison: `v2 : ${r.escalade ? r.raisons.join(" ; ") : "réglé"} (${m.canal} ; réponse : ${envoi})`.slice(0, 1000),
        ...(issue ? { action_faite: `${r.action?.type ?? pensee.decision?.action?.type ?? "action"} : ${issue.statut}` } : {}),
      }).eq("id", demande);
      if (m.canal === "whatsapp" && envoi === "whatsapp") await db.from("whatsapp_envois").update({ demande_id: demande }).eq("cle", `v2:${m.wamid}`);
      if (r.escalade && r.niveau === "max" && deps.alerter) {
        await deps.alerter(demande, { texte: messagesEnAttente(pensee.entree.conversation).map((x) => x.texte).join("\n"), categorie: r.categorie, raison: r.raisons.join(" ; ") }).catch(() => null);
      }
    }
    await journaliserV2(db, { mode: "on", canal: m.canal, poster: m.poster, demande, ref: refMessage({ ...m, demande }), pensee, resultat: r, issue });
    return { ok: true, id: demande, niveau: r.escalade ? r.niveau : texte ? "bot" : "vu", envoi, reponse: m.canal === "help" || m.canal === "email" ? texte : null };
  } catch (e) {
    const err = e instanceof Error ? e.message : String(e);
    console.error(`[support v2] ${m.canal} : ${err}`);
    // En cas d'erreur, la demande va à Max (jamais de silence).
    if (demande) await db.from("support_demandes").update({ statut: "ouvert", niveau: "max", escalade_at: new Date().toISOString(), raison: `v2 en erreur : ${err}`.slice(0, 500) }).eq("id", demande);
    return { ok: false, id: demande, niveau: "max", envoi: "rien (erreur)", reponse: null, error: err };
  }
}
