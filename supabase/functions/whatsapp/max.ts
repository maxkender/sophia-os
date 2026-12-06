/**
 * 04/12 (Max) : la conversation WhatsApp directe entre le numéro de Max et le numéro de l'OS — la partie réseau et
 * base (la logique pure et ses tests : _shared/whatsapp_max.ts). Derrière le réglage support_whatsapp_max (éteint
 * par défaut) ; le résumé du vendredi derrière support_whatsapp_max_vendredi (éteint par défaut).
 *
 *   maxProblemes   (cron toutes les 15 min) les nouveaux vrais problèmes (audit_problemes « propose », demandes du support de
 *                  niveau max encore ouvertes), un message par problème avec un code court, puis la file.
 *   maxVendredi    (cron vendredi, 10 h Paris) le résumé du kill (fonction vendredi, action resume), une fois.
 *   reponseMax     (webhook) une réponse de Max qui cite un problème ou commence par son code ; sinon rien (le
 *                  message suit son chemin habituel). Un autre expéditeur n'est jamais lu comme une commande.
 *   analyseRepondre la réponse d'une analyse (« grok ? » / « creuse ») renvoyée dans le même fil.
 *   maxRecap       (cron 9 h et 18 h Paris, 0967) le récap support : demandes « pas réglé » et réponses où le bot n'était
 *                  pas sûr, une ligne par demande avec son code ; derrière support_recap_max (éteint par défaut).
 *   maxMetriques   (cron 9 h Paris, 0975) les chiffres du support de la veille (support_metriques_jour : résolution sans
 *                  humain, escalades, rouvertes, réponses répétées, captures illisibles) comparés à l'avant-veille, un
 *                  message par jour ; derrière support_metriques_max (éteint par défaut).
 *
 * Rien ne touche au système de tickets d'Adrien (niveau « adrien » jamais lu). Aucun secret n'est journalisé.
 */
import { messageErreur, secretCron, type serviceClient } from "../_shared/supabase.ts";
import { generateTextFast } from "../_shared/gemini.ts";
import { maintenantParis } from "../_shared/ckd.ts";
import { fenetreOuverte, type MessageRecu } from "../_shared/whatsapp.ts";
import { envoyerWhatsApp, lireModeWhatsApp } from "../_shared/whatsapp_envoi.ts";
import { estJour, lireMetriques, lireReglageMetriques, signatureMetriques, texteMetriques, veille } from "../_shared/support_metriques.ts";
import {
  associerReponse, estMax, estVendrediDix, type GenreLigneRecap, lireCode, lireIntention, lireReglageMax, lireReglageRecap, nouveauxProblemes,
  numerosMax, type ReglageMax, reglageAllume, refusTextePosteur, seuilDepuis, sensDecision, signatureLigneRecap, signatureProbleme,
  signatureRecap, type SourceProbleme, texteProbleme, texteRecap, texteRegle, texteVendredi, variablesModeleMax,
} from "../_shared/whatsapp_max.ts";

type Db = ReturnType<typeof serviceClient>;

const OS = "https://sophia-marketing-orga.vercel.app";
const LIEN_SUPPORT = `${OS}/admin/auto/support`;
const MOTIF = "support_max";

interface Probleme {
  id: string;
  code: string;
  wamid: string | null;
  source: SourceProbleme;
  audit_id: string | null;
  demande_id: string | null;
  poster_id: string | null;
  type: string | null;
  resume: string;
  texte: string | null;
  statut: string;
}
const COLONNES = "id, code, wamid, source, audit_id, demande_id, poster_id, type, resume, texte, statut";

const court = (s: string | null | undefined, n: number) => {
  const t = String(s ?? "").replace(/\s+/g, " ").trim();
  return t.length <= n ? t : `${t.slice(0, n - 1).trimEnd()}…`;
};

async function lireReglages(db: Db): Promise<{ r: ReglageMax; numeros: string[] }> {
  const { data } = await db.from("reglages").select("valeur").eq("cle", "support_whatsapp_max").maybeSingle();
  const r = lireReglageMax(data?.valeur);
  return { r, numeros: numerosMax(r, await lireModeWhatsApp(db)) };
}

/** Une autre fonction de l'OS, avec le secret des crons (jamais journalisé). */
async function appeler(nom: string, corps: Record<string, unknown>): Promise<{ ok: boolean; data: Record<string, unknown> | null; erreur: string | null }> {
  try {
    const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/${nom}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-cron-secret": (await secretCron()) ?? "" },
      body: JSON.stringify(corps),
      signal: AbortSignal.timeout(110_000),
    });
    const data = await r.json().catch(() => null) as Record<string, unknown> | null;
    const ok = r.ok && data?.ok !== false;
    return { ok, data, erreur: ok ? null : String(data?.error ?? `HTTP ${r.status}`) };
  } catch (e) {
    return { ok: false, data: null, erreur: messageErreur(e) };
  }
}

/** Un texte libre à Max (dans le fil du message cité si donné). */
async function ecrireAMax(db: Db, numero: string, texte: string, repondreA: string | null) {
  return await envoyerWhatsApp(db, { e164: numero, motif: MOTIF, texte, repondreA });
}

// ------------------------------------------------------------------------------------------------------------------
// L'envoi des problèmes
// ------------------------------------------------------------------------------------------------------------------

interface Candidat {
  signature: string;
  source: SourceProbleme;
  source_id: string;
  audit_id: string | null;
  demande_id: string | null;
  poster_id: string | null;
  type: string | null;
  resume: string;
  action: string | null;
  lien: string | null;
}

async function candidats(db: Db, r: ReglageMax, numeros: string[]): Promise<Candidat[]> {
  const seuil = seuilDepuis(r);
  const sortie: Candidat[] = [];
  if (r.sources.includes("audit")) {
    // Les points de l'audit qui attendent la décision de Max ; jamais les demandes d'analyse venues d'ici.
    const { data, error } = await db.from("audit_problemes").select("id, type, poster_id, resume, preuve, action_proposee, cree_at")
      .eq("statut", "propose").gte("cree_at", seuil).not("signature", "like", "whatsapp_max:%").order("cree_at").limit(50);
    if (error) throw new Error(`audit_problemes : ${error.message}`);
    for (const a of data ?? []) {
      sortie.push({
        signature: signatureProbleme("audit", a.id as string), source: "audit", source_id: a.id as string, audit_id: a.id as string,
        demande_id: null, poster_id: (a.poster_id as string | null) ?? null, type: (a.type as string | null) ?? null,
        resume: [a.resume, a.preuve ? `(${court(a.preuve as string, 200)})` : null].filter(Boolean).join(" "),
        action: (a.action_proposee as string | null) ?? null, lien: null,
      });
    }
  }
  if (r.sources.includes("support")) {
    // Les demandes de Max lui-même (son numéro écrit à l'OS) ne lui reviennent jamais.
    const { data: siennes } = await db.from("whatsapp_recus").select("demande_id").in("de", numeros).not("demande_id", "is", null)
      .gte("recu_at", seuil).limit(300);
    const exclues = new Set((siennes ?? []).map((x: { demande_id: string }) => x.demande_id));
    // Niveau « max » seulement (escaladé à Max) : le niveau « adrien » (ses tickets) n'est jamais lu.
    const { data, error } = await db.from("support_demandes").select("id, poster_id, categorie, plateforme, source, texte, resume, action_proposee")
      .eq("niveau", "max").eq("statut", "ouvert").is("doublon_de", null).gte("cree_at", seuil).order("cree_at").limit(50);
    if (error) throw new Error(`support_demandes : ${error.message}`);
    for (const d of data ?? []) {
      if (exclues.has(d.id as string)) continue;
      sortie.push({
        signature: signatureProbleme("support", d.id as string), source: "support", source_id: d.id as string, audit_id: null,
        demande_id: d.id as string, poster_id: (d.poster_id as string | null) ?? null, type: (d.categorie as string | null) ?? null,
        resume: `${d.categorie ?? "?"} · ${d.plateforme ?? "?"} · ${d.source ?? "?"} : ${court((d.resume as string | null) ?? (d.texte as string | null), 500)}`,
        action: (d.action_proposee as string | null) ?? null, lien: LIEN_SUPPORT,
      });
    }
  }
  return sortie;
}

/** Les nouveaux problèmes (dédoublonnés), puis l'envoi de la file. */
export async function maxProblemes(db: Db, simuler: boolean) {
  const { r, numeros } = await lireReglages(db);
  if (!r.actif && !simuler) return { ok: true, ignore: "réglage support_whatsapp_max éteint" };
  if (!numeros.length) return { ok: false, error: "aucun numéro pour Max (support_whatsapp_max.numeros ou whatsapp_mode.numeros_autorises)" };
  const liste = await candidats(db, r, numeros);
  const { data: vues, error } = liste.length
    ? await db.from("whatsapp_max_problemes").select("signature").in("signature", liste.map((c) => c.signature)).limit(200)
    : { data: [], error: null };
  if (error) throw new Error(`whatsapp_max_problemes : ${error.message}`);
  const nouveaux = nouveauxProblemes(liste, new Set((vues ?? []).map((v: { signature: string }) => v.signature)), r.maxParPassage);
  if (simuler) return { ok: true, simulation: true, actif: r.actif, candidats: liste.length, nouveaux: nouveaux.map((n) => ({ source: n.source, resume: n.resume, action: n.action })) };

  let crees = 0;
  for (const c of nouveaux) {
    const { data: ligne, error: e1 } = await db.from("whatsapp_max_problemes").upsert({
      signature: c.signature, source: c.source, source_id: c.source_id, audit_id: c.audit_id, demande_id: c.demande_id,
      poster_id: c.poster_id, type: c.type, resume: court(c.resume, 1500), e164: numeros[0],
    }, { onConflict: "signature", ignoreDuplicates: true }).select("id, code");
    if (e1) throw new Error(`whatsapp_max_problemes : ${e1.message}`);
    const l = ligne?.[0] as { id: string; code: string } | undefined;
    if (!l) continue; // déjà là (un autre passage) : jamais deux fois
    const texte = texteProbleme({ code: l.code, source: c.source, type: c.type, resume: c.resume, action: c.action, lien: c.lien });
    await db.from("whatsapp_max_problemes").update({ texte }).eq("id", l.id);
    crees++;
  }
  const file = await envoyerFile(db, r, numeros);
  return { ok: true, candidats: liste.length, crees, ...file };
}

/** La file : les problèmes pas encore partis (nouveaux, ou en attente de la fenêtre de 24 h). */
async function envoyerFile(db: Db, r: ReglageMax, numeros: string[]) {
  const { data } = await db.from("whatsapp_max_problemes").select(COLONNES).in("statut", ["a_envoyer", "en_file"])
    .order("cree_at").limit(10);
  const bilan = { envoyes: 0, en_file: 0, erreurs: 0 };
  for (const p of (data ?? []) as Probleme[]) {
    const s = await envoyerUn(db, r, numeros[0], p);
    if (s === "envoye") bilan.envoyes++;
    else if (s === "en_file") bilan.en_file++;
    else if (s === "erreur") bilan.erreurs++;
  }
  return bilan;
}

/**
 * Un problème vers Max : texte libre dans la fenêtre de 24 h ; hors fenêtre, le modèle approuvé s'il est réglé ;
 * sinon il attend (en_file). Pris d'abord (statut « envoi ») : deux passages ne l'envoient jamais deux fois.
 */
async function envoyerUn(db: Db, r: ReglageMax, numero: string, p: Probleme): Promise<"envoye" | "en_file" | "erreur" | "pris"> {
  const { data: pris } = await db.from("whatsapp_max_problemes").update({ statut: "envoi" }).eq("id", p.id)
    .in("statut", ["a_envoyer", "en_file"]).select("id");
  if (!pris?.length) return "pris";
  const { data: dernier } = await db.from("whatsapp_recus").select("recu_at").eq("de", numero).order("recu_at", { ascending: false }).limit(1).maybeSingle();
  const texte = p.texte ?? texteProbleme({ code: p.code, source: p.source, type: p.type, resume: p.resume });
  let res: Awaited<ReturnType<typeof envoyerWhatsApp>> | null = null;
  let parModele = false;
  if (fenetreOuverte(dernier?.recu_at as string | undefined)) {
    res = await envoyerWhatsApp(db, { e164: numero, motif: MOTIF, texte });
  } else if (r.modeleHorsFenetre) {
    const { data: m } = await db.from("whatsapp_modeles").select("statut").eq("nom", r.modeleHorsFenetre).eq("langue", "en").maybeSingle();
    if (m?.statut === "APPROVED") {
      parModele = true;
      res = await envoyerWhatsApp(db, { e164: numero, motif: MOTIF, modele: { nom: r.modeleHorsFenetre, langue: "en", variables: variablesModeleMax(p.code, p.resume) } });
    }
  }
  if (!res || (!res.ok && res.erreur === "fenêtre de 24 h fermée")) {
    await db.from("whatsapp_max_problemes").update({ statut: "en_file", erreur: "fenêtre de 24 h fermée, pas de modèle approuvé : attend un message de Max" }).eq("id", p.id);
    return "en_file";
  }
  if (!res.ok || !res.wamid) {
    await db.from("whatsapp_max_problemes").update({ statut: "erreur", envoi_id: res.id ?? null, erreur: res.erreur ?? res.statut }).eq("id", p.id);
    return "erreur";
  }
  await db.from("whatsapp_max_problemes").update({
    statut: "envoye", wamid: res.wamid, envoi_id: res.id ?? null, par_modele: parModele, e164: numero, envoye_at: new Date().toISOString(), erreur: null,
  }).eq("id", p.id);
  return "envoye";
}

// ------------------------------------------------------------------------------------------------------------------
// Le résumé du vendredi
// ------------------------------------------------------------------------------------------------------------------

export async function maxVendredi(db: Db, o: { simuler: boolean; forcer: boolean }) {
  const { data: rv } = await db.from("reglages").select("valeur").eq("cle", "support_whatsapp_max_vendredi").maybeSingle();
  if (!reglageAllume(rv?.valeur) && !o.simuler) return { ok: true, ignore: "réglage support_whatsapp_max_vendredi éteint" };
  if (!o.forcer && !estVendrediDix(maintenantParis())) return { ok: true, ignore: "pas vendredi 10 h (Paris)" };
  const { r, numeros } = await lireReglages(db);
  if (!numeros.length) return { ok: false, error: "aucun numéro pour Max" };
  const res = await appeler("vendredi", { action: "resume" });
  if (!res.ok || typeof res.data?.texte !== "string") return { ok: false, error: `vendredi resume : ${res.erreur ?? "pas de texte"}` };
  const lundi = String(res.data.lundi ?? maintenantParis().jour);
  const signature = signatureProbleme("vendredi", lundi);
  if (o.simuler) return { ok: true, simulation: true, texte: texteVendredi("P?", { texte: res.data.texte, lien: (res.data.lien as string | null) ?? null }) };
  const { data: ligne, error } = await db.from("whatsapp_max_problemes").upsert({
    signature, source: "vendredi", source_id: lundi, resume: `Kill du vendredi (semaine du ${lundi})`, e164: numeros[0],
  }, { onConflict: "signature", ignoreDuplicates: true }).select(COLONNES);
  if (error) throw new Error(`whatsapp_max_problemes : ${error.message}`);
  const p = ligne?.[0] as Probleme | undefined;
  if (!p) return { ok: true, deja: true, lundi };
  p.texte = texteVendredi(p.code, { texte: res.data.texte, lien: (res.data.lien as string | null) ?? null });
  await db.from("whatsapp_max_problemes").update({ texte: p.texte }).eq("id", p.id);
  return { ok: true, lundi, code: p.code, statut: await envoyerUn(db, r, numeros[0], p) };
}

// ------------------------------------------------------------------------------------------------------------------
// Les réponses de Max
// ------------------------------------------------------------------------------------------------------------------

/**
 * Un message reçu : est-ce une réponse de Max à un problème ? Oui : traité ici, et `true` (le message ne va pas au
 * support comme un message de posteur). Non (réglage éteint, autre expéditeur, aucun problème cité ni code) : `false`.
 */
export async function reponseMax(db: Db, m: MessageRecu, texte: string): Promise<{ traite: boolean; resultat?: string }> {
  const { r, numeros } = await lireReglages(db);
  // 05/12 (0967) : les réponses au récap support sont lues aussi quand seul support_recap_max est allumé.
  const ecoute = r.actif || await recapAllume(db);
  if (!ecoute || !estMax(m.de, numeros)) return { traite: false };

  const code = lireCode(texte);
  const [parWamid, parCode] = await Promise.all([
    m.contexte ? db.from("whatsapp_max_problemes").select(COLONNES).eq("wamid", m.contexte).limit(1).maybeSingle() : Promise.resolve({ data: null }),
    code ? db.from("whatsapp_max_problemes").select(COLONNES).eq("code", code.code).limit(1).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  const trouve = associerReponse<Probleme>(
    { contexte: m.contexte, texte },
    (w) => (parWamid.data && (parWamid.data as Probleme).wamid === w ? parWamid.data as Probleme : null),
    (c) => (parCode.data && (parCode.data as Probleme).code === c ? parCode.data as Probleme : null),
  );
  if (!trouve) {
    // Max a écrit : la fenêtre de 24 h est ouverte, la file part.
    await envoyerFile(db, r, numeros).catch((e) => console.warn(`[whatsapp max] file : ${messageErreur(e)}`));
    return { traite: false };
  }
  const p = trouve.probleme;
  const intention = lireIntention(trouve.texte);
  const { data: rep, error } = await db.from("whatsapp_max_reponses").upsert(
    { probleme_id: p.id, wamid: m.wamid, texte: trouve.texte, genre: intention.genre },
    { onConflict: "wamid", ignoreDuplicates: true },
  ).select("id");
  if (error) throw new Error(`whatsapp_max_reponses : ${error.message}`);
  if (!rep?.length) return { traite: true, resultat: "réponse de Max déjà traitée" };
  const repId = (rep[0] as { id: string }).id;

  let h: { resultat: string; pourMax: string; maj?: Record<string, unknown> };
  try {
    h = await traiterIntention(db, r, p, intention, m.wamid);
  } catch (e) {
    h = { resultat: `erreur : ${messageErreur(e)}`, pourMax: `⚠️ ${p.code} : erreur, rien n'a été fait (${court(messageErreur(e), 200)}).` };
  }
  await db.from("whatsapp_max_reponses").update({ resultat: h.resultat.slice(0, 900), ...(h.maj ?? {}) }).eq("id", repId);
  await db.from("whatsapp_max_problemes").update({ statut: "repondu", repondu_at: new Date().toISOString() }).eq("id", p.id);
  await ecrireAMax(db, m.de, h.pourMax, m.wamid);
  await envoyerFile(db, r, numeros).catch((e) => console.warn(`[whatsapp max] file : ${messageErreur(e)}`));
  return { traite: true, resultat: `Max ${p.code} (${intention.genre}) : ${h.resultat}`.slice(0, 900) };
}

async function traiterIntention(
  db: Db, r: ReglageMax, p: Probleme, i: ReturnType<typeof lireIntention>, wamid: string,
): Promise<{ resultat: string; pourMax: string; maj?: Record<string, unknown> }> {
  switch (i.genre) {
    case "vide":
      return { resultat: "message vide", pourMax: `${p.code} : message vide, rien fait.` };
    case "regle":
      return await creerRegle(db, p, i.texte);
    case "analyse":
      return await demanderAnalyse(db, r, p, i.texte, wamid);
    case "decision":
      return await noterDecision(db, p, i.texte);
    case "reponse": {
      // Audit : une consigne pour l'audit (« plutôt … ») ; « posteur: … » seulement part au posteur.
      if (p.source === "audit") {
        const versPosteur = i.texte.match(/^(?:posteur|poster|msg)\s*:\s*([\s\S]+)$/iu);
        if (versPosteur && p.poster_id) return await repondrePosteur(db, p, versPosteur[1].trim());
        return await noterDecision(db, p, i.texte);
      }
      if ((p.source === "support" || p.source === "recap") && p.demande_id) return await repondrePosteur(db, p, i.texte);
      if (p.source === "recap") {
        return { resultat: "récap : pas de ligne citée", pourMax: `📝 ${p.code} : rien envoyé. Commence ta réponse par le code de la ligne (« P41 … ») pour qu'elle parte à ce posteur.` };
      }
      return { resultat: "noté (pas de posteur)", pourMax: `📝 ${p.code} : noté. Pas de posteur à qui répondre (« grok ? » ou « règle: … » possibles).` };
    }
  }
}

async function creerRegle(db: Db, p: Probleme, texte: string) {
  const regle = texteRegle(texte);
  if (!regle) return { resultat: "règle vide", pourMax: `${p.code} : règle vide, rien ajouté (écris « règle: … »).` };
  const { data, error } = await db.from("regles_bots").insert({
    bot: "tous", regle, exemple: `Décision de Max sur WhatsApp (${p.code}) : ${court(p.resume, 300)}`,
  }).select("id").single();
  if (error) return { resultat: `regles_bots : ${error.message}`, pourMax: `⚠️ ${p.code} : la règle n'a pas pu être ajoutée (${court(error.message, 150)}).` };
  if (p.audit_id) await db.from("audit_problemes").update({ regle_ajoutee: regle }).eq("id", p.audit_id);
  return {
    resultat: "règle ajoutée", maj: { regle_id: (data as { id: string }).id },
    pourMax: `✅ ${p.code} : règle ajoutée au support${regle.length < texte.trim().length ? " (coupée à 500 caractères)" : ""}. Rien n'a été envoyé au posteur.`,
  };
}

async function noterDecision(db: Db, p: Probleme, texte: string) {
  if (p.audit_id) {
    const sens = sensDecision(texte);
    const maj: Record<string, unknown> = { decision: `WhatsApp : ${court(texte, 900)}`, decide_at: new Date().toISOString() };
    // Le statut ne change que pour un « ok » / « non » clair, et seulement s'il attendait encore la décision.
    if (sens) await db.from("audit_problemes").update({ ...maj, statut: sens }).eq("id", p.audit_id).eq("statut", "propose");
    await db.from("audit_problemes").update(maj).eq("id", p.audit_id);
    return {
      resultat: `décision audit${sens ? ` (${sens})` : ""}`,
      pourMax: `✅ ${p.code} : décision notée${sens === "valide" ? " (validé : l'audit l'exécute à son prochain passage)" : sens === "refuse" ? " (refusé)" : ""}. Pour écrire au posteur : « posteur: … ».`,
    };
  }
  if (p.source === "support" || p.source === "recap") return { resultat: "réponse trop courte, rien envoyé", pourMax: `📝 ${p.code} : noté. Rien n'est parti au posteur : écris la réponse elle-même pour qu'elle parte.` };
  return { resultat: "noté", pourMax: `📝 ${p.code} : noté.` };
}

/** Max écrit en français ou en anglais : l'anglais d'abord, puis la langue du posteur. Jamais bot / IA. */
async function repondrePosteur(db: Db, p: Probleme, texteMax: string) {
  const anglais = await enAnglais(texteMax);
  let langue: string | null = null;
  if (p.poster_id) {
    const { data } = await db.rpc("email_langue_poster", { p_poster: p.poster_id });
    langue = typeof data === "string" && data.trim() ? data.trim() : null;
  }
  const final = await versLangue(anglais, langue);
  const interdits = [...new Set([...refusTextePosteur(anglais), ...refusTextePosteur(final)])];
  if (interdits.length) {
    return { resultat: `pas envoyé : mot interdit (${interdits.join(", ")})`, pourMax: `⚠️ ${p.code} : pas envoyé, le texte dit « ${interdits.join(", ")} » (jamais bot / IA / automatique au posteur). Reformule.` };
  }
  let envoi: Awaited<ReturnType<typeof appeler>>;
  if ((p.source === "support" || p.source === "recap") && p.demande_id) {
    envoi = await appeler("support", { action: "repondre", id: p.demande_id, texte: final });
  } else {
    const { data: a } = p.audit_id ? await db.from("audit_problemes").select("contrat_id").eq("id", p.audit_id).maybeSingle() : { data: null };
    envoi = await appeler("support", { action: "repondre_canal", poster_id: p.poster_id, canal: a?.contrat_id ? "upwork" : "email", texte: final });
  }
  if (!envoi.ok) return { resultat: `erreur d'envoi : ${envoi.erreur}`, maj: { texte_envoye: final, erreur: envoi.erreur }, pourMax: `⚠️ ${p.code} : pas envoyé (${court(envoi.erreur, 200)}).` };
  const canaux = envoi.data?.envois ? Object.entries(envoi.data.envois as Record<string, string>).map(([k, v]) => `${k} ${v}`).join(", ") : String(envoi.data?.envoi ?? "ok");
  // 05/12 (Max, 0969) : la question et la réponse partie, gardées comme exemple (« à relire ») pour les questions proches.
  if (p.demande_id) await garderExemple(db, p, anglais, final).catch((e) => console.warn(`[whatsapp max] exemple : ${messageErreur(e)}`));
  return {
    resultat: `envoyé au posteur (${canaux})`, maj: { texte_envoye: final },
    pourMax: `✅ ${p.code} : envoyé au posteur (${court(canaux, 200)})${langue && !langue.startsWith("en") ? ` en ${langue}` : ""} :\n« ${court(final, 1200)} »`,
  };
}

/**
 * 05/12 (Max, 0969) : une réponse de Max partie au posteur devient un exemple réutilisable (support_exemples_max, statut
 * « a_relire ») : la question du posteur (son dernier message sur la demande, sinon la demande) et la réponse en anglais.
 * Le bot du support la lit pour les questions proches. Une fois par demande et par réponse.
 */
async function garderExemple(db: Db, p: Probleme, anglais: string, envoyee: string) {
  const [{ data: d }, { data: dernier }] = await Promise.all([
    db.from("support_demandes").select("texte, resume, categorie, plateforme").eq("id", p.demande_id!).maybeSingle(),
    db.from("support_messages").select("texte").eq("demande_id", p.demande_id!).eq("auteur", "posteur")
      .order("cree_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const question = court((dernier?.texte as string | undefined) ?? (d?.texte as string | undefined) ?? p.resume, 1500);
  if (!question || !anglais.trim()) return;
  const reponse = court(anglais, 2000);
  const empreinte = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(reponse))))
    .map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
  const { error } = await db.from("support_exemples_max").upsert({
    cle: `${p.demande_id}:${empreinte}`, probleme_id: p.id, demande_id: p.demande_id, poster_id: p.poster_id, code: p.code,
    categorie: (d?.categorie as string | null) ?? p.type, plateforme: (d?.plateforme as string | null) ?? null,
    question, resume: (d?.resume as string | null) ?? null, reponse, reponse_envoyee: court(envoyee, 2000),
  }, { onConflict: "cle", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
}

/** « grok ? » / « creuse » : une entrée d'audit pour l'analyse approfondie, et une première lecture rapide. */
async function demanderAnalyse(db: Db, r: ReglageMax, p: Probleme, question: string, wamid: string) {
  const { data: a, error } = await db.from("audit_problemes").insert({
    signature: `whatsapp_max:${p.code}:${wamid}`, type: "autre", poster_id: p.poster_id,
    resume: `Max demande d'approfondir ${p.code} : ${court(question, 400)}`,
    preuve: court(p.resume, 900),
    action_proposee: `Analyser (cause, solution), puis répondre dans le fil WhatsApp : fonction whatsapp, action max_analyse_repondre { code: "${p.code}", texte }.`,
  }).select("id").single();
  const auditId = (a as { id: string } | null)?.id ?? null;
  let lecture: string | null = null;
  if (r.analyseRapide) {
    try {
      lecture = court(await generateTextFast(
        "Tu aides Max, qui dirige une équipe de posteurs (freelances qui publient des slideshows TikTok). Voici un problème remonté et sa " +
          "question. Réponds en français, 6 lignes au plus : les causes probables et ce qu'il faut vérifier, sans rien inventer. " +
          `Pas de formule d'introduction.\n\nPROBLÈME : ${p.texte ?? p.resume}\n\nQUESTION DE MAX : ${question}`,
      ), 1500) || null;
    } catch (e) {
      console.warn(`[whatsapp max] analyse rapide : ${messageErreur(e)}`);
    }
  }
  const suite = auditId ? "Analyse complète demandée (audit) : la réponse arrivera dans ce fil." : `⚠️ entrée d'audit impossible (${court(error?.message, 120)}).`;
  return {
    resultat: auditId ? "analyse demandée (audit)" : `analyse : ${error?.message ?? "?"}`, maj: { audit_id: auditId },
    pourMax: lecture ? `🔎 ${p.code} · première lecture (non vérifiée) :\n${lecture}\n\n${suite}` : `🔎 ${p.code} : noté, je creuse. ${suite}`,
  };
}

/** La réponse d'une analyse (audit, Claude…) renvoyée à Max dans le fil de sa question. */
export async function analyseRepondre(db: Db, code: string, texte: string) {
  const t = texte.trim();
  if (!t) return { ok: false, error: "texte vide" };
  const { data: p } = await db.from("whatsapp_max_problemes").select(COLONNES).eq("code", code.toUpperCase()).maybeSingle();
  if (!p) return { ok: false, error: "code inconnu" };
  const { numeros } = await lireReglages(db);
  if (!numeros.length) return { ok: false, error: "aucun numéro pour Max" };
  const { data: q } = await db.from("whatsapp_max_reponses").select("wamid").eq("probleme_id", (p as Probleme).id).eq("genre", "analyse")
    .order("cree_at", { ascending: false }).limit(1).maybeSingle();
  const repondreA = (q?.wamid as string | undefined) ?? (p as Probleme).wamid;
  const r = await ecrireAMax(db, numeros[0], `🔎 ${(p as Probleme).code} · analyse :\n${t}`, repondreA ?? null);
  if (!r.ok) return { ok: false, error: r.erreur ?? r.statut };
  await db.from("whatsapp_max_reponses").insert({
    probleme_id: (p as Probleme).id, wamid: r.wamid ?? `os:${r.id}`, texte: court(t, 4000), genre: "reponse_analyse", resultat: "envoyé à Max",
  });
  return { ok: true, wamid: r.wamid };
}

// ------------------------------------------------------------------------------------------------------------------
// 05/12 (Max, 0967) : le récap support (9 h et 18 h, Paris)
// ------------------------------------------------------------------------------------------------------------------

async function recapAllume(db: Db): Promise<boolean> {
  const { data } = await db.from("reglages").select("valeur").eq("cle", "support_recap_max").maybeSingle();
  return lireReglageRecap(data?.valeur).actif;
}

interface LigneRecap {
  signature: string;
  genre: GenreLigneRecap;
  demande_id: string;
  poster_id: string | null;
  type: string | null;
  resume: string;
}

/** Les demandes du récap : rouvertes (« pas réglé ») et « bot pas sûr », encore ouvertes, depuis 48 h, jamais deux fois. */
async function lignesRecap(db: Db, numeros: string[], seuil: string): Promise<LigneRecap[]> {
  const colonnes = "id, poster_id, categorie, plateforme, source, texte, resume, rouverte_at, remonte_pourquoi, incertain_at, incertain_pourquoi";
  const [rouvertes, incertaines, siennes] = await Promise.all([
    db.from("support_demandes").select(colonnes).eq("statut", "ouvert").is("doublon_de", null).gte("rouverte_at", seuil)
      .order("rouverte_at").limit(60),
    db.from("support_demandes").select(colonnes).eq("statut", "ouvert").is("doublon_de", null).gte("incertain_at", seuil)
      .order("incertain_at").limit(60),
    db.from("whatsapp_recus").select("demande_id").in("de", numeros).not("demande_id", "is", null).gte("recu_at", seuil).limit(300),
  ]);
  if (rouvertes.error) throw new Error(`support_demandes (rouvertes) : ${rouvertes.error.message}`);
  if (incertaines.error) throw new Error(`support_demandes (pas sûr) : ${incertaines.error.message}`);
  const exclues = new Set((siennes.data ?? []).map((x: { demande_id: string }) => x.demande_id));
  type D = Record<string, string | null>;
  const resume = (d: D, pourquoi: string | null) =>
    `${d.categorie ?? "?"} · ${d.plateforme ?? "?"} · ${d.source ?? "?"} : ${court(d.resume ?? d.texte, 160)}${pourquoi ? ` — ${court(pourquoi, 120)}` : ""}`;
  const sortie: LigneRecap[] = [];
  const vues = new Set<string>();
  for (const d of (rouvertes.data ?? []) as D[]) {
    if (!d.id || exclues.has(d.id) || vues.has(d.id)) continue;
    vues.add(d.id);
    sortie.push({ signature: signatureLigneRecap(d.id, "pas_regle", String(d.rouverte_at)), genre: "pas_regle", demande_id: d.id,
      poster_id: d.poster_id, type: d.categorie, resume: resume(d, d.remonte_pourquoi) });
  }
  // « Pas sûr » : sans celles déjà envoyées une par une à Max (niveau max, source support).
  const ids = ((incertaines.data ?? []) as D[]).map((d) => d.id).filter((x): x is string => !!x);
  const { data: deja } = ids.length
    ? await db.from("whatsapp_max_problemes").select("demande_id").eq("source", "support").in("demande_id", ids).limit(200)
    : { data: [] };
  const envoyees = new Set((deja ?? []).map((x: { demande_id: string }) => x.demande_id));
  for (const d of (incertaines.data ?? []) as D[]) {
    if (!d.id || exclues.has(d.id) || vues.has(d.id) || envoyees.has(d.id)) continue;
    vues.add(d.id);
    sortie.push({ signature: signatureLigneRecap(d.id, "incertain", String(d.incertain_at)), genre: "incertain", demande_id: d.id,
      poster_id: d.poster_id, type: d.categorie, resume: resume(d, d.incertain_pourquoi) });
  }
  return sortie;
}

/**
 * Le récap support sur la conversation de Max (9 h et 18 h, Paris) : un message, une ligne par demande avec son propre
 * code (« P41 ») ; Max répond « P41 … » et sa réponse part au posteur (repondre du support). Une fois par créneau.
 */
export async function maxRecap(db: Db, o: { simuler: boolean; forcer: boolean }) {
  const { data: rv } = await db.from("reglages").select("valeur").eq("cle", "support_recap_max").maybeSingle();
  const rr = lireReglageRecap(rv?.valeur);
  if (!rr.actif && !o.simuler) return { ok: true, ignore: "réglage support_recap_max éteint" };
  const p = maintenantParis();
  if (!o.forcer && !rr.heures.includes(p.heure)) return { ok: true, ignore: `pas l'heure du récap (${rr.heures.join(" h, ")} h Paris)` };
  const { r, numeros } = await lireReglages(db);
  if (!numeros.length) return { ok: false, error: "aucun numéro pour Max (support_whatsapp_max.numeros ou whatsapp_mode.numeros_autorises)" };
  const toutes = await lignesRecap(db, numeros, new Date(Date.now() - 48 * 3600_000).toISOString());
  const { data: vues, error: ev } = toutes.length
    ? await db.from("whatsapp_max_problemes").select("signature").in("signature", toutes.map((c) => c.signature)).limit(300)
    : { data: [], error: null };
  if (ev) throw new Error(`whatsapp_max_problemes : ${ev.message}`);
  const nouvelles = nouveauxProblemes(toutes, new Set((vues ?? []).map((v: { signature: string }) => v.signature)), 500);
  const gardees = nouvelles.slice(0, rr.maxLignes);
  const autres = nouvelles.length - gardees.length;
  if (o.simuler) {
    return { ok: true, simulation: true, actif: rr.actif, lignes: gardees.map((l) => ({ genre: l.genre, resume: l.resume })), autres };
  }
  if (!gardees.length) return { ok: true, rien: true };

  // Le message du récap d'abord, pris (statut « envoi ») le temps d'écrire son texte : jamais envoyé deux fois.
  const { data: tete, error: e1 } = await db.from("whatsapp_max_problemes").upsert({
    signature: signatureRecap(p.jour, p.heure), source: "recap", source_id: `${p.jour} ${p.heure} h`, statut: "envoi",
    resume: `Récap support du ${p.jour} (${p.heure} h)`, e164: numeros[0],
  }, { onConflict: "signature", ignoreDuplicates: true }).select(COLONNES);
  if (e1) throw new Error(`whatsapp_max_problemes : ${e1.message}`);
  const t = tete?.[0] as Probleme | undefined;
  if (!t) return { ok: true, deja: true };
  const lignes: { id: string; code: string; genre: GenreLigneRecap; resume: string }[] = [];
  for (const l of gardees) {
    const { data, error } = await db.from("whatsapp_max_problemes").upsert({
      signature: l.signature, source: "recap", source_id: t.code, demande_id: l.demande_id, poster_id: l.poster_id, type: l.type,
      resume: court(l.resume, 1500), e164: numeros[0], statut: "envoi",
    }, { onConflict: "signature", ignoreDuplicates: true }).select("id, code");
    if (error) throw new Error(`whatsapp_max_problemes : ${error.message}`);
    const x = data?.[0] as { id: string; code: string } | undefined;
    if (x) lignes.push({ ...x, genre: l.genre, resume: l.resume });
  }
  t.texte = texteRecap(t.code, { heure: p.heure, lignes, autres, lien: LIEN_SUPPORT });
  await db.from("whatsapp_max_problemes").update({ texte: t.texte, statut: "a_envoyer" }).eq("id", t.id);
  const statut = await envoyerUn(db, r, numeros[0], t);
  // Les lignes ne partent jamais seules : elles sont les codes auxquels Max répond (« envoye » : hors de la file).
  if (lignes.length) {
    await db.from("whatsapp_max_problemes").update(statut === "erreur"
      ? { statut: "erreur", erreur: `récap ${t.code} pas envoyé` }
      : { statut: "envoye", envoye_at: new Date().toISOString() }).in("id", lignes.map((l) => l.id));
  }
  return { ok: true, code: t.code, lignes: lignes.length, autres, statut };
}

// ------------------------------------------------------------------------------------------------------------------
// Les métriques du support (05/12, 0975)
// ------------------------------------------------------------------------------------------------------------------

/**
 * Les chiffres du support de la veille (jour de Paris) sur la conversation de Max, à l'heure du réglage (9 h par défaut),
 * une fois par jour (signature metriques:<jour>). « simuler » renvoie le texte sans rien écrire ni envoyer ; « jour »
 * (AAAA-MM-JJ) mesure un autre jour que la veille.
 */
export async function maxMetriques(db: Db, o: { simuler: boolean; forcer: boolean; jour?: unknown }) {
  const { data: rv } = await db.from("reglages").select("valeur").eq("cle", "support_metriques_max").maybeSingle();
  const rm = lireReglageMetriques(rv?.valeur);
  if (!rm.actif && !o.simuler) return { ok: true, ignore: "réglage support_metriques_max éteint" };
  const p = maintenantParis();
  if (!o.forcer && p.heure !== rm.heure) return { ok: true, ignore: `pas l'heure des métriques (${rm.heure} h Paris)` };
  const jour = estJour(o.jour) ? o.jour : veille(p.jour);
  const [a, b] = await Promise.all([
    db.rpc("support_metriques_jour", { jour }),
    db.rpc("support_metriques_jour", { jour: veille(jour) }),
  ]);
  if (a.error) return { ok: false, error: `support_metriques_jour : ${a.error.message}` };
  const m = lireMetriques(a.data);
  if (!m) return { ok: false, error: "support_metriques_jour : réponse illisible" };
  const avant = b.error ? null : lireMetriques(b.data);
  if (o.simuler) return { ok: true, simulation: true, actif: rm.actif, jour, metriques: m, texte: texteMetriques("P?", m, avant, LIEN_SUPPORT) };

  const { r, numeros } = await lireReglages(db);
  if (!numeros.length) return { ok: false, error: "aucun numéro pour Max (support_whatsapp_max.numeros ou whatsapp_mode.numeros_autorises)" };
  // Pris d'abord (statut « envoi ») le temps d'écrire son texte : jamais envoyé deux fois pour le même jour.
  const { data: ligne, error } = await db.from("whatsapp_max_problemes").upsert({
    signature: signatureMetriques(jour), source: "metriques", source_id: jour, statut: "envoi",
    resume: `Métriques du support du ${jour}`, e164: numeros[0],
  }, { onConflict: "signature", ignoreDuplicates: true }).select(COLONNES);
  if (error) throw new Error(`whatsapp_max_problemes : ${error.message}`);
  const t = ligne?.[0] as Probleme | undefined;
  if (!t) return { ok: true, deja: true, jour };
  t.texte = texteMetriques(t.code, m, avant, LIEN_SUPPORT);
  await db.from("whatsapp_max_problemes").update({ texte: t.texte, statut: "a_envoyer" }).eq("id", t.id);
  return { ok: true, jour, code: t.code, statut: await envoyerUn(db, r, numeros[0], t) };
}

// ------------------------------------------------------------------------------------------------------------------
// Traductions (comme le support : l'anglais d'abord, puis la langue du posteur)
// ------------------------------------------------------------------------------------------------------------------

async function enAnglais(texte: string): Promise<string> {
  try {
    const r = (await generateTextFast(
      "Translate this message into natural, friendly English, as written by a support team to a freelancer. Keep links, @ handles, " +
        "numbers, dates, \"$\", \"Ruul\", \"Mellow\", \"Upwork\", \"TikTok\" and \"Slack\" unchanged. If it is already in English, return it as is. " +
        `Reply with the message only.\n\n${texte}`,
    )).trim().replace(/^["«“]+|["»”]+$/g, "");
    return r && r.length < texte.length * 3 ? r : texte;
  } catch {
    return texte;
  }
}

async function versLangue(texte: string, langue: string | null): Promise<string> {
  const l = (langue ?? "en").toLowerCase();
  if (!l || l.startsWith("en")) return texte;
  try {
    const r = (await generateTextFast(
      `Translate this message into the language whose ISO code is "${l}". Keep links, numbers, "$", "Upwork", "Ruul" and "Mellow" (a company name) unchanged. ` +
        `Same meaning, natural and short, nothing added. Reply with the translation only.\n\n${texte}`,
    )).trim().replace(/^["«“]+|["»”]+$/g, "");
    return r && r.length < texte.length * 3 ? r : texte;
  } catch {
    return texte;
  }
}
