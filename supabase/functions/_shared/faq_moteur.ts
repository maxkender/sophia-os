/**
 * Le cerveau de la FAQ — partie qui parle au monde : la base (Supabase),
 * Gemini, Slack. La logique de décision est dans `faq.ts`, testée à part.
 */

import {
  ADMINS_SLACK,
  assemblerBase,
  type BaseFaq,
  construirePromptFaq,
  lireReglagesFaq,
  lireReponseFaq,
  type MessageFil,
  type NoteBase,
  type PageGuide,
  type ReglagesFaq,
  REGLAGES_FAQ_DEFAUT,
  type ReponseFaq,
  type ReponseOfficielle,
} from "./faq.ts";
import { canalActif, type Controle, lireControle, modeAgent } from "./controle.ts";
import { generateTextFast } from "./gemini.ts";
import { liensPublics } from "./guide_public.ts";
import { messageErreur, type serviceClient } from "./supabase.ts";

type Db = ReturnType<typeof serviceClient>;

export async function chargerReglagesFaq(db: Db): Promise<ReglagesFaq> {
  const [{ data, error }, c] = await Promise.all([
    db.from("reglages").select("valeur").eq("cle", "faq_automatique").maybeSingle(),
    lireControle(db),
  ]);
  if (error) {
    console.warn(`[faq] réglages illisibles, mode test : ${messageErreur(error)}`);
    return REGLAGES_FAQ_DEFAUT;
  }
  return brideParControle(lireReglagesFaq(data?.valeur), c);
}

/**
 * 13/11 (page Contrôle) : le STOP général, le cerveau du support hors « agir » ou un canal coupé
 * font taire l'ancien bot FAQ (Slack : rien ne part ; bulle Help : mode test).
 */
export function brideParControle(r: ReglagesFaq, c: Controle): ReglagesFaq {
  const agent = modeAgent(c, "cerveau_support");
  const slackOk = agent === "agir" && canalActif(c, "slack");
  const helpOk = agent === "agir" && canalActif(c, "help");
  return {
    ...r,
    mode_slack: agent === "eteint" ? "eteint" : slackOk ? r.mode_slack : r.mode_slack === "eteint" ? "eteint" : "test",
    mode_os: helpOk ? r.mode_os : "test",
  };
}

export interface BaseChargee {
  base: BaseFaq;
  /** Pages du guide recopiées : 0 = la copie Notion n'a jamais tourné. */
  pages: number;
}

/**
 * Le guide recopié et les réponses validées, pour le rôle de la personne. Deux
 * petites tables (une ligne par page Notion, une par réponse validée) : un
 * plafond de 500 lignes est très au-dessus de ce qu'elles contiendront.
 */
export async function chargerBase(db: Db, role: string, plateforme: "ruul" | "upwork" | "mellow" | null = null): Promise<BaseChargee> {
  // 0671 : une plateforme connue ne lit que les réponses officielles de sa portée (et celles pour tous).
  let requeteOfficielles = db.from("reponses_officielles").select("question, reponse").eq("actif", true).not("valide_at", "is", null);
  if (plateforme) requeteOfficielles = requeteOfficielles.in("portee", ["tous", plateforme]);
  // 0680 : les interrupteurs de Support (on/off, plateforme) valent pour tous les bots, et les
  // documents et consignes de Support entrent dans la base.
  let requeteNotes = db.from("chatbot_contexte").select("titre, contenu, audience, updated_at").eq("actif", true);
  if (plateforme) requeteNotes = requeteNotes.in("portee", ["tous", plateforme]);
  const [pages, notes, officielles, docs, consMax, consRegles] = await Promise.all([
    db.from("guides_notion").select("guide, chemin, texte, ordre").eq("bot_actif", true).order("ordre", { ascending: true }).limit(500),
    requeteNotes.order("updated_at", { ascending: false }).limit(500),
    // 6/11 : les réponses officielles validées par Max (page « Réponses officielles »).
    requeteOfficielles.order("ordre", { ascending: true }).limit(200),
    db.from("support_documents").select("titre, contenu, audience, maj_at").eq("actif", true).order("ordre").limit(200),
    db.from("support_consignes").select("texte").eq("actif", true).order("cree_at").limit(200),
    db.from("regles_bots").select("regle").eq("active", true).order("created_at").limit(200),
  ]);
  if (pages.error) throw new Error(`guides_notion : ${messageErreur(pages.error)}`);
  if (notes.error) throw new Error(`chatbot_contexte : ${messageErreur(notes.error)}`);
  // Les liens du Poster Guide recopiés pointent vers app.notion.com : le bot donne le site public.
  const lignes = ((pages.data ?? []) as PageGuide[]).map((p) => (p.guide === "poster" && p.texte ? { ...p, texte: liensPublics(p.texte) } : p));
  return {
    // Une table illisible (migration pas encore passée) ne fait pas tomber la FAQ.
    base: assemblerBase(lignes, [...notesSupport(docs.data, consMax.data, consRegles.data), ...((notes.data ?? []) as NoteBase[])], role, {},
      officielles.error ? [] : (officielles.data ?? []) as ReponseOfficielle[]),
    pages: lignes.length,
  };
}

/** 0680 : les documents et consignes de Support, au format des notes de la base. Une table illisible donne []. */
export function notesSupport(
  docs: { titre: string; contenu: string; audience: string; maj_at?: string }[] | null,
  consMax: { texte: string }[] | null,
  consRegles: { regle: string }[] | null,
): NoteBase[] {
  const audience = (a: string) => (a === "hm" ? "hiring_manager" : a === "tous" ? "all" : "poster");
  const consignes = [...(consMax ?? []).map((c) => c.texte), ...(consRegles ?? []).map((c) => c.regle)];
  return [
    ...(consignes.length ? [{ titre: "Consignes de Max (à respecter avant tout)", contenu: consignes.map((c) => `- ${c}`).join("\n"), audience: "all" }] : []),
    ...(docs ?? []).map((d) => ({ titre: d.titre, contenu: d.contenu, audience: audience(d.audience) })),
  ] as NoteBase[];
}

/**
 * Une question, une décision. Un JSON illisible vaut un second essai ; s'il
 * l'est encore, on lève : l'appelant range la question « À traiter », un humain
 * la verra.
 */
export async function demanderAuCerveau(
  input: Parameters<typeof construirePromptFaq>[0],
  generer: (prompt: string) => Promise<string> = generateTextFast,
): Promise<ReponseFaq> {
  const prompt = construirePromptFaq(input);
  for (let essai = 0; essai < 2; essai++) {
    const lue = lireReponseFaq(await generer(prompt));
    if (lue) return lue;
  }
  throw new Error("réponse du modèle illisible (JSON attendu)");
}

/* -------------------------------------------------------------------------
 * Slack
 * ---------------------------------------------------------------------- */

type Fetch = typeof fetch;

/**
 * Le bot qui répond est l'appli Slack « Sophia OS » (celle de Check, Kill or
 * Double : `SLACK_HM_*`), pas « Sophia Comments » (`SLACK_BOT_TOKEN`, comment
 * masters) : une réponse signée « Sophia Comments » dans #questions ne
 * voudrait rien dire. `SLACK_FAQ_*` permet une appli à part sans redéploiement.
 */
export function jetonSlackFaq(): string | null {
  return Deno.env.get("SLACK_FAQ_BOT_TOKEN") ?? Deno.env.get("SLACK_HM_BOT_TOKEN") ?? null;
}

export function secretSignatureFaq(): string | null {
  return Deno.env.get("SLACK_FAQ_SIGNING_SECRET") ?? Deno.env.get("SLACK_HM_SIGNING_SECRET") ?? null;
}

interface ReponseSlack {
  ok: boolean;
  error?: string;
  ts?: string;
  user?: { real_name?: string; profile?: { display_name?: string; real_name?: string } };
}

/** Méthode d'écriture Slack, corps JSON. */
async function appelSlack(
  token: string,
  methode: string,
  corps: Record<string, unknown>,
  fetchFn: Fetch,
): Promise<ReponseSlack> {
  try {
    const reponse = await fetchFn(`https://slack.com/api/${methode}`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify(corps),
    });
    if (!reponse.ok) return { ok: false, error: `http_${reponse.status}` };
    return (await reponse.json()) as ReponseSlack;
  } catch (erreur) {
    return { ok: false, error: messageErreur(erreur).slice(0, 200) };
  }
}

/**
 * Poste un message. `canal` peut être l'ID d'une personne : Slack l'envoie
 * alors en message privé, de la part du bot.
 */
export async function posterSlack(
  token: string,
  canal: string,
  texte: string,
  threadTs?: string | null,
  fetchFn: Fetch = fetch,
): Promise<{ ok: boolean; ts?: string; error?: string }> {
  const r = await appelSlack(token, "chat.postMessage", {
    channel: canal,
    text: texte,
    ...(threadTs ? { thread_ts: threadTs } : {}),
    unfurl_links: false,
    unfurl_media: false,
  }, fetchFn);
  return r.ok ? { ok: true, ts: r.ts } : { ok: false, error: r.error ?? "inconnue" };
}

/**
 * Le nom affiché d'une personne (scope `users:read`), null si Slack refuse.
 * Méthode de lecture : Slack n'y accepte pas de corps JSON, d'où le GET.
 */
export async function nomSlack(token: string, userId: string, fetchFn: Fetch = fetch): Promise<string | null> {
  let r: ReponseSlack;
  try {
    const reponse = await fetchFn(`https://slack.com/api/users.info?user=${encodeURIComponent(userId)}`, {
      headers: { authorization: `Bearer ${token}` },
    });
    if (!reponse.ok) return null;
    r = (await reponse.json()) as ReponseSlack;
  } catch {
    return null;
  }
  if (!r.ok || !r.user) return null;
  return r.user.profile?.display_name?.trim() || r.user.profile?.real_name?.trim() || r.user.real_name?.trim() || null;
}

/**
 * Les messages d'un fil (scope `channels:history`). `null` si Slack refuse :
 * l'appelant décide alors s'il poste quand même.
 */
export async function lireFil(
  token: string,
  canal: string,
  ts: string,
  fetchFn: Fetch = fetch,
): Promise<MessageFil[] | null> {
  try {
    const url = `https://slack.com/api/conversations.replies?channel=${encodeURIComponent(canal)}&ts=${encodeURIComponent(ts)}&limit=100`;
    const reponse = await fetchFn(url, { headers: { authorization: `Bearer ${token}` } });
    if (!reponse.ok) return null;
    const r = (await reponse.json()) as { ok: boolean; messages?: MessageFil[] };
    return r.ok ? (r.messages ?? []) : null;
  } catch {
    return null;
  }
}

/** L'équipe sur Slack : les admins (constantes) et les managers connus de l'OS. */
export async function chargerEquipeSlack(db: Db): Promise<Set<string>> {
  const managers = await chargerManagersSlack(db);
  return new Set([...Object.keys(ADMINS_SLACK), ...managers.keys()]);
}

/**
 * Qui compte comme « l'équipe » sur Slack : les admins (constantes) et les
 * managers dont l'OS connaît l'ID Slack. `managers` : ID Slack → profil OS.
 */
export async function chargerManagersSlack(db: Db): Promise<Map<string, string>> {
  const [hm, recrues] = await Promise.all([
    db.from("hm_slack").select("profile_id, slack_user_id").not("slack_user_id", "is", null).limit(900),
    db.from("recrutement_hms").select("profile_id, slack_user_id").not("slack_user_id", "is", null).limit(900),
  ]);
  const managers = new Map<string, string>();
  for (const ligne of [...(recrues.data ?? []), ...(hm.data ?? [])]) {
    const slack = String(ligne.slack_user_id ?? "").trim();
    if (slack && ligne.profile_id) managers.set(slack, String(ligne.profile_id));
  }
  if (hm.error) console.warn(`[faq] hm_slack : ${messageErreur(hm.error)}`);
  if (recrues.error) console.warn(`[faq] recrutement_hms : ${messageErreur(recrues.error)}`);
  return managers;
}
