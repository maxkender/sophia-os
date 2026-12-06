/**
 * support-captures — la vision des captures du support, côté outils (05/12, Max). La lecture elle-même se fait à
 * l'arrivée de chaque message (crochets de _shared/support_captures.ts dans slack-faq, support et whatsapp) ; cette
 * fonction ne sert qu'à voir et vérifier. Admin (assertRole) ou x-cron-secret.
 *
 *   { action: "diagnostic", fichier?: "F…", chemin?: "<seau support>" }
 *       Les jetons Slack présents (leur NOM, jamais leur valeur), leurs droits (en-tête x-oauth-scopes d'auth.test),
 *       s'ils ont `files:read` ; avec `fichier`, ce que chaque jeton obtient en le téléchargeant ; avec `chemin`, un
 *       essai de conversion par le Storage.
 *   { action: "relire", depuis?, jusqu_a?, sources?, offset?, limite?, ecrire?, refaire? }
 *       Relit les captures d'une période avec la chaîne actuelle (téléchargement, conversion, modèle). LECTURE SEULE
 *       pour les posteurs : rien n'est envoyé, aucune demande ni aucun message n'est modifié ; chaque lecture est
 *       écrite dans support_captures (origine « relecture ») si `ecrire` (par défaut).
 *   { action: "lire_demande", demande_id }
 *       Ce que lireCapturesDemande() rend pour une demande (le contrat du cerveau du bot).
 */
import {
  type CaptureLue,
  diagnosticFichierSlack,
  enregistrerCapture,
  jetonsSlack,
  lireCaptureSlack,
  lireCapturesDemande,
  lireCaptureStockee,
  NOMS_JETONS_SLACK,
  stockageSupabase,
  texteCapturesDemande,
} from "../_shared/support_captures.ts";
import { assertRole, corsHeaders, json, messageErreur, serviceClient } from "../_shared/supabase.ts";

// deno-lint-ignore no-explicit-any
type Db = any;

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  try {
    const acces = await assertRole(request, ["admin"]);
    if (acces instanceof Response) return acces;
    // deno-lint-ignore no-explicit-any
    const body: any = await request.json().catch(() => ({}));
    const db = serviceClient();
    switch (body.action) {
      case "diagnostic":
        return json({ ok: true, ...(await diagnostic(db, body)) });
      case "relire":
        return json({ ok: true, ...(await relire(db, body)) });
      case "lire_demande": {
        const id = String(body.demande_id ?? "");
        return json({ ok: true, captures: await lireCapturesDemande(id, db), texte: await texteCapturesDemande(id, db) });
      }
      default:
        return json({ ok: false, error: "action inconnue" }, 400);
    }
  } catch (e) {
    console.error("[support-captures]", messageErreur(e));
    return json({ ok: false, error: messageErreur(e) }, 500);
  }
});

async function authTest(jeton: string) {
  const r = await fetch("https://slack.com/api/auth.test", { method: "POST", headers: { authorization: `Bearer ${jeton}` } });
  // deno-lint-ignore no-explicit-any
  const j = await r.json().catch(() => ({})) as any;
  const scopes = (r.headers.get("x-oauth-scopes") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  return { ok: Boolean(j?.ok), erreur: j?.error ?? null, team: j?.team_id ?? null, equipe: j?.team ?? null, bot: j?.user ?? null, scopes };
}

async function diagnostic(db: Db, body: { fichier?: string; chemin?: string; url?: string }) {
  const jetons = jetonsSlack();
  const presents = NOMS_JETONS_SLACK.map((nom) => ({ nom, present: Boolean(Deno.env.get(nom)) }));
  const details = [];
  for (const { nom, jeton } of jetons) {
    const a = await authTest(jeton);
    const d: Record<string, unknown> = { nom, ...a, files_read: a.scopes.includes("files:read") };
    if (body.fichier) {
      d.files_info = await diagnosticFichierSlack(jeton, body.fichier);
      const url = body.url ?? null;
      if (url) {
        const r = await fetch(url, { headers: { authorization: `Bearer ${jeton}` } });
        d.telechargement = { statut: r.status, type: r.headers.get("content-type") };
        await r.body?.cancel().catch(() => {});
      }
    }
    details.push(d);
  }
  let conversion: unknown = null;
  if (body.chemin) {
    try {
      const o = await stockageSupabase(db).convertir(String(body.chemin));
      conversion = { ok: true, octets: o.length, debut: Array.from(o.subarray(0, 12)).map((x) => x.toString(16).padStart(2, "0")).join(" ") };
    } catch (e) {
      conversion = { ok: false, erreur: messageErreur(e) };
    }
  }
  return { presents, jetons: details, conversion };
}

// ---------------------------------------------------------------------------------------------------------------
// Relecture (lecture seule pour les posteurs)
// ---------------------------------------------------------------------------------------------------------------

interface Candidat {
  source: "slack" | "help" | "whatsapp";
  ref: string;
  date: string;
  demande_id: string | null;
  message_id: string | null;
  poster_id: string | null;
  contexte: string;
  // Slack
  permalien?: string;
  fichier?: string;
  nom?: string;
  // Help / WhatsApp
  chemin?: string;
  mime?: string | null;
}

const RE_PERMALIEN = /https:\/\/[a-z0-9-]+\.slack\.com\/files\/U[A-Z0-9]+\/(F[A-Z0-9]+)\/([^\s<>"\]]+)/g;
const RE_FUSION_HELP = /Screenshot: ([0-9a-f-]{36}\/[0-9]+\.[a-z0-9]+)/g;

/** Le texte du posteur sans les lignes de capture (le contexte donné au modèle). */
function sansCaptures(t: string): string {
  return t.replace(/\[Screenshot:[^\]]*\]( 📎 \S+)?/g, "").replace(/\s+/g, " ").trim().slice(0, 400);
}

async function candidats(db: Db, depuis: string, jusqua: string, sources: Set<string>): Promise<Candidat[]> {
  const sortie: Candidat[] = [];
  const vus = new Set<string>();
  const ajouter = (c: Candidat) => {
    const cle = `${c.source}:${c.ref}`;
    if (vus.has(cle)) return;
    vus.add(cle);
    sortie.push(c);
  };
  const { data: demandes } = await db.from("support_demandes").select("id, cree_at, poster_id, texte, capture, source")
    .gte("cree_at", depuis).lt("cree_at", jusqua).order("cree_at", { ascending: true }).limit(2000);
  const { data: messages } = await db.from("support_messages").select("id, demande_id, cree_at, auteur_id, texte")
    .eq("auteur", "posteur").gte("cree_at", depuis).lt("cree_at", jusqua).order("cree_at", { ascending: true }).limit(2000);
  const textes = [
    ...((demandes ?? []) as Record<string, string | null>[]).map((d) => ({ demande_id: d.id, message_id: null, date: d.cree_at!, poster_id: d.poster_id, texte: d.texte ?? "" })),
    ...((messages ?? []) as Record<string, string | null>[]).map((m) => ({ demande_id: m.demande_id, message_id: m.id, date: m.cree_at!, poster_id: m.auteur_id, texte: m.texte ?? "" })),
  ].sort((a, b) => a.date.localeCompare(b.date));
  if (sources.has("slack")) {
    for (const t of textes) {
      for (const m of t.texte.matchAll(RE_PERMALIEN)) {
        ajouter({
          source: "slack", ref: m[1]!, date: t.date, demande_id: t.demande_id, message_id: t.message_id, poster_id: t.poster_id,
          contexte: sansCaptures(t.texte), permalien: m[0], fichier: m[1]!, nom: m[2]!,
        });
      }
    }
  }
  if (sources.has("help")) {
    for (const d of (demandes ?? []) as Record<string, string | null>[]) {
      if (!d.capture || /^https?:/.test(d.capture)) continue;
      ajouter({ source: "help", ref: d.capture, date: d.cree_at!, demande_id: d.id, message_id: null, poster_id: d.poster_id, contexte: sansCaptures(d.texte ?? ""), chemin: d.capture });
    }
    for (const t of textes) {
      if (!t.message_id) continue;
      for (const m of t.texte.matchAll(RE_FUSION_HELP)) {
        ajouter({ source: "help", ref: m[1]!, date: t.date, demande_id: t.demande_id, message_id: t.message_id, poster_id: t.poster_id, contexte: sansCaptures(t.texte), chemin: m[1]! });
      }
    }
  }
  if (sources.has("whatsapp")) {
    const { data: recus } = await db.from("whatsapp_recus").select("wamid, recu_at, poster_id, demande_id, texte, media")
      .gte("recu_at", depuis).lt("recu_at", jusqua).not("media", "is", null).order("recu_at", { ascending: true }).limit(500);
    for (const w of (recus ?? []) as { wamid: string; recu_at: string; poster_id: string | null; demande_id: string | null; texte: string | null; media: Record<string, string | null> }[]) {
      const type = String(w.media?.type ?? "");
      const mime = w.media?.mime ?? null;
      const image = type === "image" || type === "sticker" || (type === "document" && String(mime ?? "").startsWith("image/"));
      if (!image || !w.media?.chemin) continue;
      ajouter({ source: "whatsapp", ref: w.wamid, date: w.recu_at, demande_id: w.demande_id, message_id: null, poster_id: w.poster_id, contexte: (w.texte ?? "").slice(0, 400), chemin: w.media.chemin, mime });
    }
  }
  return sortie.sort((a, b) => a.date.localeCompare(b.date));
}

/** L'url de téléchargement d'un fichier Slack : files.info si un jeton le peut, sinon reconstruite (équipe + id + nom). */
async function urlSlack(c: Candidat, jetons: { nom: string; jeton: string }[], equipe: { team: string | null }): Promise<string | null> {
  for (const { jeton } of jetons) {
    try {
      const r = await fetch(`https://slack.com/api/files.info?file=${encodeURIComponent(c.fichier!)}`, { headers: { authorization: `Bearer ${jeton}` } });
      // deno-lint-ignore no-explicit-any
      const j = await r.json().catch(() => null) as any;
      const u = j?.file?.url_private_download ?? j?.file?.url_private;
      if (j?.ok && typeof u === "string") return u;
    } catch { /* jeton suivant */ }
  }
  return equipe.team ? `https://files.slack.com/files-pri/${equipe.team}-${c.fichier}/download/${c.nom}` : null;
}

async function relire(db: Db, body: Record<string, unknown>) {
  const jusqua = typeof body.jusqu_a === "string" ? body.jusqu_a : new Date().toISOString();
  const depuis = typeof body.depuis === "string" ? body.depuis : new Date(Date.now() - 3 * 86_400_000).toISOString();
  const sources = new Set(Array.isArray(body.sources) ? body.sources.map(String) : ["slack", "help", "whatsapp"]);
  const offset = Math.max(0, Number(body.offset ?? 0) || 0);
  const limite = Math.min(30, Math.max(1, Number(body.limite ?? 10) || 10));
  const ecrire = body.ecrire !== false;
  const refaire = body.refaire === true;

  const tous = await candidats(db, depuis, jusqua, sources);
  const page = tous.slice(offset, offset + limite);
  // Déjà relue avec succès : sautée (sauf « refaire »).
  const dejaLues = new Set<string>();
  if (!refaire && page.length) {
    const { data } = await db.from("support_captures").select("source, ref").eq("origine", "relecture").eq("statut", "lu")
      .in("ref", page.map((c) => c.ref));
    for (const l of (data ?? []) as { source: string; ref: string }[]) dejaLues.add(`${l.source}:${l.ref}`);
  }
  const jetons = jetonsSlack();
  const equipe = jetons.length ? await authTest(jetons[0]!.jeton).catch(() => ({ team: null })) : { team: null };
  const deps = { stockage: stockageSupabase(db) };

  const resultats: Record<string, unknown>[] = [];
  const traiter = async (c: Candidat) => {
    if (dejaLues.has(`${c.source}:${c.ref}`)) {
      resultats.push({ ...resume(c), saute: "déjà relue" });
      return;
    }
    let lue: CaptureLue;
    if (c.source === "slack") {
      const url = await urlSlack(c, jetons, equipe);
      lue = await lireCaptureSlack(
        { id: c.fichier!, nom: c.nom!, mimetype: "", url, permalien: c.permalien!, taille: null },
        { deps, jetons, contexte: c.contexte },
      );
    } else {
      lue = await lireCaptureStockee(db, { source: c.source, chemin: c.chemin!, ref: c.ref, mime: c.mime ?? null, contexte: c.contexte, deps });
    }
    const id = ecrire
      ? await enregistrerCapture(db, lue, { demande_id: c.demande_id, message_id: c.message_id, poster_id: c.poster_id, origine: "relecture" })
      : null;
    resultats.push({
      ...resume(c), id, statut: lue.statut, raison: lue.raison, lecture: lue.lecture, modele: lue.modele, mime: lue.mime,
      taille: lue.taille, chemin: lue.chemin, ligne: lue.ligne, etapes: lue.etapes,
    });
  };
  // Quatre à la fois : le modèle répond en quelques secondes, la fonction a un temps limité.
  for (let i = 0; i < page.length; i += 4) await Promise.all(page.slice(i, i + 4).map(traiter));
  return { total: tous.length, offset, limite, suivant: offset + limite < tous.length ? offset + limite : null, resultats };
}

function resume(c: Candidat) {
  return { source: c.source, ref: c.ref, date: c.date, demande_id: c.demande_id, message_id: c.message_id, poster_id: c.poster_id };
}
