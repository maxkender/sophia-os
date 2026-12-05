/**
 * 05/12 (Max) : l'évaluation du bot support v2 avant la production. Rejoue les cas du jeu de test (vraies demandes,
 * envoyées dans le corps de la requête : rien n'est commité) avec le v2, SANS RIEN ENVOYER ni exécuter (les actions sont
 * supposées réussies), puis note chaque cas avec la grille (modèle + contrôles automatiques). Les réponses actuelles
 * (« avant ») peuvent être notées par le même correcteur. Les faits « à valider » sont lus (option d'évaluation, signalée).
 * Chaque tour rejoué est gardé dans support_v2_simulations (mode « eval »). Admin (assertRole) ou x-cron-secret.
 *
 * POST { action: "televersement" }  un lien signé (2 h) pour déposer eval_v2/cas.json ({ cas, criteres }) dans le bucket.
 * POST { action: "charger", gz }   le jeu de test (JSON { cas, criteres } compressé zlib, en base64) gardé dans le bucket
 *                                  privé « support » (eval_v2/cas.json) : il n'est envoyé qu'une fois.
 * POST { action: "cas", ns?: number[], cas?: CasEval[], criteres?: CritereGrille[], run: "r1", noter?: true, avant?: false,
 *        fond?: false }            rejoue et note (au plus 6 cas) ; fond : en arrière-plan, résultats gardés dans le bucket.
 * POST { action: "resultats", run, lien? }  les résultats gardés d'un passage (lien : un fichier et un lien signé d'1 h).
 */
import { generateTextFast } from "../_shared/gemini.ts";
import { assertRole, corsHeaders, json, messageErreur, serviceClient } from "../_shared/supabase.ts";
import { agirV2, chargerConsignes, chargerExemples, chargerFaits, journaliserV2, penserV2 } from "../_shared/support_v2.ts";
import { fichePosteurSupport, ficheV2Texte } from "../_shared/support_v2_fiche.ts";
import { ACTIONS_V2, executeurEvaluation } from "../_shared/support_v2_actions.ts";
import { type ElementConv, type FaitV2, texteFait } from "../_shared/support_v2_cerveau.ts";
import {
  appliquerControles,
  type CasEval,
  controlesAuto,
  type CritereGrille,
  lireNotes,
  messagesCas,
  promptNotation,
  scoreCas,
  toursCas,
  versElement,
} from "../_shared/support_v2_eval.ts";

// deno-lint-ignore no-explicit-any
type Db = any;

/** Le posteur d'un préfixe d'id (« 1a2b3c4d », ou « 1a2b3c4d / 5e6f7a8b » : le premier trouvé). */
async function posteurDuPrefixe(db: Db, prefixe: string | null | undefined): Promise<string | null> {
  for (const p of String(prefixe ?? "").split(/[\/,\s]+/).map((x) => x.trim().toLowerCase()).filter((x) => /^[0-9a-f]{8}$/.test(x))) {
    const { data } = await db.from("profiles").select("id").gte("id", `${p}-0000-0000-0000-000000000000`).lte("id", `${p}-ffff-ffff-ffff-ffffffffffff`).limit(2);
    const ids = ((data ?? []) as { id: string }[]).map((x) => x.id);
    if (ids.length === 1) return ids[0]!;
  }
  return null;
}

const PRIVE = "[envoyé en privé à la personne, rien dans le salon public]";

async function noter(criteres: CritereGrille[], cas: CasEval, fil: { de: string; at: string; texte: string }[], reponses: string[]) {
  for (let essai = 0; essai < 2; essai++) {
    try {
      const n = lireNotes(await generateTextFast(promptNotation({ criteres, cas, fil, reponses })), criteres);
      if (n) return n;
    } catch (e) {
      console.warn(`[support-v2-eval] notation : ${messageErreur(e)}`);
    }
  }
  return null;
}

async function evaluerCas(db: Db, c: CasEval, o: { criteres: CritereGrille[]; run: string; noter: boolean; avant: boolean; faits: FaitV2[]; consignes: string[]; exemples: Awaited<ReturnType<typeof chargerExemples>> }) {
  const msgs = messagesCas(c);
  const tours = toursCas(msgs);
  const poster = await posteurDuPrefixe(db, c.poster_id_prefixe);
  const fiche = poster ? await fichePosteurSupport(db, poster) : null;
  const jusqua = msgs[0]?.at ?? null;
  const historique: ElementConv[] = [];
  const fil: { de: string; at: string; texte: string }[] = [];
  const reponses: string[] = [];
  const reponsesNotees: string[] = [];
  const detail: Record<string, unknown>[] = [];
  let suivant = 0;
  for (const [k, t] of tours.entries()) {
    for (let i = suivant; i <= t.fin; i++) {
      const m = msgs[i]!;
      if (m.de === "bot") continue;
      historique.push(versElement(m, `cas${c.n}:${i}`));
      fil.push({ de: m.de, at: m.at, texte: [m.texte, ...m.captures.map((x) => `[capture : ${x}]`)].join(" ") });
    }
    suivant = t.fin + 1;
    const canal = msgs[t.fin]!.canal ?? "help";
    const pensee = await penserV2(db, {
      canal, public: canal === "slack", poster, conversation: [...historique], actions: ACTIONS_V2, actionsPermises: true, faitsAValider: true,
      jusqua, exclureExemples: historique.filter((m) => m.de === "posteur").map((m) => m.texte), sources: { faits: o.faits, consignes: o.consignes, exemples: o.exemples },
      fiche, generer: generateTextFast, maintenant: new Date(msgs[t.fin]!.at), repondreCaptureSeule: true,
    });
    const { resultat: r, issue } = await agirV2(pensee, { poster, demande: null, executer: executeurEvaluation, simulation: true, generer: generateTextFast });
    const at = new Date(Date.parse(msgs[t.fin]!.at) + 30_000).toISOString();
    if (r.envoyer && r.reponse) {
      reponses.push(r.reponse);
      // Où la réponse part : en privé (DM / email) pour une question personnelle d'un salon public ; Help et WhatsApp sont privés.
      const ou = r.prive ? PRIVE : canal === "help" ? "[réponse dans l'espace Help privé de son dashboard]" : canal === "whatsapp" ? "[réponse WhatsApp privée]" : "";
      reponsesNotees.push(ou ? `${ou} ${r.reponse}` : r.reponse);
      historique.push({ de: "bot", at, texte: r.reponse, ref: `v2:${c.n}:${k}` });
      fil.push({ de: "bot", at, texte: ou ? `${ou} ${r.reponse}` : r.reponse });
    }
    // Ce que le support a fait sans l'écrire (le correcteur juge aussi l'escalade et l'action).
    const interne = [
      r.escalade ? `transmis à ${r.niveau === "adrien" ? "la personne qui s'occupe des candidatures" : "Max (responsable)"}${pensee.decision?.resume ? ` : ${pensee.decision.resume}` : ""}` : "",
      pensee.decision?.action && issue ? `action « ${pensee.decision.action.type} » : ${issue.statut === "simule" ? "faite (en évaluation, supposée réussie)" : issue.statut}` : "",
    ].filter(Boolean).join(" ; ");
    if (interne) fil.push({ de: "interne", at, texte: interne });
    detail.push({
      tour: k, messages: msgs.slice(t.debut, t.fin + 1).filter((m) => m.de === "posteur").map((m) => m.texte.slice(0, 200)), canal,
      reponse: r.envoyer ? r.reponse : null, niveau: r.niveau, escalade: r.escalade, attendre: r.attendre, prive: r.prive, raisons: r.raisons,
      action: pensee.decision?.action ?? null, issue, langue: r.langue, interlocuteur: r.interlocuteur, categorie: r.categorie,
      faits_utilises: r.faits_utilises, controle: r.controle ? { ok: r.controle.ok, bloquants: r.controle.bloquants, remarques: r.controle.remarques } : null,
      comprend: pensee.decision?.comprend ?? null, confiance: pensee.decision?.confiance ?? null, erreur: pensee.erreur, duree_ms: pensee.duree_ms,
    });
    await journaliserV2(db, { mode: "eval", canal, poster, demande: null, ref: `eval:${o.run}:${c.n}:${k}`, evalCas: String(c.n), pensee, resultat: r, issue });
  }
  // L'équipe a pu écrire après le dernier tour : gardée dans le fil (contexte du correcteur).
  for (let i = suivant; i < msgs.length; i++) if (msgs[i]!.de === "equipe") fil.push({ de: "equipe", at: msgs[i]!.at, texte: msgs[i]!.texte });
  const ficheTexte = fiche ? ficheV2Texte(fiche) : "";
  const controles = controlesAuto(reponses, {
    langue: c.langue,
    sourcesValides: [ficheTexte, ...o.faits.filter((f) => f.statut === "valide").map(texteFait)],
    sourcesAValider: o.faits.filter((f) => f.statut === "a_valider").map(texteFait),
  });
  const sortie: Record<string, unknown> = { n: c.n, titre: c.titre, poster_trouve: !!poster, tours: detail, reponses, controles };
  if (o.noter) {
    const n = await noter(o.criteres, c, fil, reponsesNotees);
    if (n) {
      const notes = appliquerControles(n.notes, controles, reponses.length > 0);
      sortie.notes_modele = n.notes;
      sortie.notes = notes;
      sortie.score = scoreCas(notes);
      sortie.remarque = n.remarque;
    }
  }
  if (o.avant) {
    const avant = msgs.map((m) => ({ de: m.de, at: m.at, texte: [m.texte, ...m.captures.map((x) => `[capture : ${x}]`)].join(" ") }));
    const anciennes = msgs.filter((m) => m.de === "bot").map((m) => m.texte);
    const n = await noter(o.criteres, c, avant, anciennes);
    if (n) {
      const ca = controlesAuto(anciennes, { langue: c.langue, sourcesValides: [ficheTexte], sourcesAValider: [] });
      const notes = appliquerControles(n.notes, ca, anciennes.length > 0);
      sortie.avant = { notes, score: scoreCas(notes), remarque: n.remarque };
    }
  }
  return sortie;
}

const BUCKET = "support";
const CHEMIN_CAS = "eval_v2/cas.json";

async function decompresser(b64: string): Promise<string> {
  const octets = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  return await new Response(new Blob([octets]).stream().pipeThrough(new DecompressionStream("deflate"))).text();
}

async function ecrireJson(db: Db, chemin: string, valeur: unknown) {
  const { error } = await db.storage.from(BUCKET).upload(chemin, new Blob([JSON.stringify(valeur)], { type: "application/json" }), { upsert: true, contentType: "application/json" });
  if (error) throw new Error(`stockage ${chemin} : ${error.message}`);
}

async function lireJson<T>(db: Db, chemin: string): Promise<T | null> {
  const { data, error } = await db.storage.from(BUCKET).download(chemin);
  if (error || !data) return null;
  return JSON.parse(await data.text()) as T;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  try {
    const acces = await assertRole(request, ["admin"]);
    if (acces instanceof Response) return acces;
    // deno-lint-ignore no-explicit-any
    const body: any = await request.json().catch(() => ({}));
    const db = serviceClient();
    const run = String(body.run ?? "r").replace(/[^\w-]/g, "").slice(0, 20) || "r";
    if (body.action === "charger") {
      const jeu = JSON.parse(await decompresser(String(body.gz ?? ""))) as { cas: CasEval[]; criteres: CritereGrille[] };
      await ecrireJson(db, CHEMIN_CAS, jeu);
      return json({ ok: true, cas: jeu.cas.length, criteres: jeu.criteres.length });
    }
    if (body.action === "televersement") {
      // Un lien d'envoi signé (2 h, ce seul fichier) pour déposer le jeu de test sans le faire passer par une requête SQL.
      const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(CHEMIN_CAS, { upsert: true });
      if (error || !data) return json({ ok: false, error: error?.message ?? "lien non créé" }, 500);
      return json({ ok: true, url: data.signedUrl });
    }
    if (body.action === "resultats") {
      const { data, error } = await db.storage.from(BUCKET).list(`eval_v2/resultats/${run}`, { limit: 200 });
      if (error) return json({ ok: false, error: error.message }, 500);
      const resultats = await Promise.all(((data ?? []) as { name: string }[]).map((f) => lireJson(db, `eval_v2/resultats/${run}/${f.name}`)));
      if (body.lien === true) {
        // Un seul fichier et un lien de lecture signé (1 h) : les résultats se relisent hors SQL.
        const chemin = `eval_v2/resultats_${run}.json`;
        await ecrireJson(db, chemin, resultats);
        const { data: l, error: e2 } = await db.storage.from(BUCKET).createSignedUrl(chemin, 3600);
        if (e2 || !l) return json({ ok: false, error: e2?.message ?? "lien non créé" }, 500);
        return json({ ok: true, n: resultats.length, url: l.signedUrl });
      }
      return json({ ok: true, resultats });
    }
    if (body.action !== "cas") return json({ ok: false, error: "action : charger | cas | resultats" }, 400);
    let cas = (Array.isArray(body.cas) ? body.cas : []) as CasEval[];
    let criteres = (Array.isArray(body.criteres) ? body.criteres : []) as CritereGrille[];
    if (!cas.length) {
      const jeu = await lireJson<{ cas: CasEval[]; criteres: CritereGrille[] }>(db, CHEMIN_CAS);
      if (!jeu) return json({ ok: false, error: "jeu de test absent : action « charger » d'abord" }, 400);
      const ns = new Set((Array.isArray(body.ns) ? body.ns : []).map(Number));
      cas = jeu.cas.filter((c) => !ns.size || ns.has(c.n));
      if (!criteres.length) criteres = jeu.criteres;
    }
    cas = cas.slice(0, 6);
    const [faits, consignes, exemples] = await Promise.all([chargerFaits(db, { aValider: true }), chargerConsignes(db), chargerExemples(db)]);
    const travail = Promise.all(cas.map(async (c) => {
      const r = await evaluerCas(db, c, { criteres, run, noter: body.noter !== false && criteres.length > 0, avant: body.avant === true, faits, consignes, exemples })
        .catch((e) => ({ n: c.n, titre: c.titre, erreur: messageErreur(e) }));
      await ecrireJson(db, `eval_v2/resultats/${run}/${String(c.n).padStart(2, "0")}.json`, r).catch((e) => console.warn(`[support-v2-eval] ${messageErreur(e)}`));
      return r;
    }));
    const faitsCompte = { valides: faits.filter((f) => f.statut === "valide").length, a_valider: faits.filter((f) => f.statut === "a_valider").length };
    if (body.fond === true) {
      const edge = (globalThis as { EdgeRuntime?: { waitUntil: (p: Promise<unknown>) => void } }).EdgeRuntime;
      if (edge) {
        edge.waitUntil(travail);
        return json({ ok: true, lance: cas.map((c) => c.n), faits: faitsCompte });
      }
    }
    return json({ ok: true, faits: faitsCompte, resultats: await travail });
  } catch (e) {
    return json({ ok: false, error: messageErreur(e) }, 500);
  }
});
