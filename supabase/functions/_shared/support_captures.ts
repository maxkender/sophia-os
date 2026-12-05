/**
 * 05/12 (Max) : la vision des captures du support (Slack, Help, WhatsApp, email).
 *
 * Chaque capture jointe par un posteur est téléchargée côté serveur avec le bon jeton (Slack : un jeton de bot qui a
 * `files:read` ; Help et WhatsApp : la copie du seau privé « support » ; email : l'API Brevo), vérifiée par ses premiers
 * octets (le type annoncé ment parfois), convertie ou réduite par la transformation d'images du Storage si le format
 * n'est pas lu par le modèle (GIF, BMP, TIFF, AVIF) ou si elle est trop lourde, puis envoyée EN IMAGE au modèle
 * multimodal (Gemini, repli fal sur crédits épuisés) qui rend une lecture structurée. Une copie de l'original reste dans
 * le seau « support » (captures/<source>/<jour>/…) : on peut la relire ou la redonner au modèle plus tard.
 *
 * Chaque capture devient une ligne de `support_captures` (statut lu / illisible, raison précise d'un échec, lecture,
 * modèle) et une ligne « [Screenshot: <lecture>] 📎 <lien> » ajoutée au message passé au bot existant (même forme
 * qu'avant : la Boîte, faq.ts et contientCapture la reconnaissent). Une capture illisible garde exactement
 * « [Screenshot: (screenshot not readable)] », et sa raison est loggée et stockée. La table relie seule la capture à sa
 * demande et à son message (déclencheurs de la migration 0972, par la `marque` de la ligne dans le texte).
 *
 * ---------------------------------------------------------------------------------------------------------------
 * CONTRAT pour le cerveau du bot (et toute autre lecture) — ne lève jamais :
 *
 *   lireCapturesDemande(demandeId: string, db?: Db): Promise<CaptureDemande[]>
 *     Les captures d'une demande, tous canaux, dans l'ordre d'arrivée ([] si aucune ou en cas d'erreur). Une même
 *     capture relue (origine « relecture ») n'apparaît qu'une fois : la lecture réussie la plus récente l'emporte.
 *     CaptureDemande = {
 *       id, source: "slack" | "help" | "whatsapp" | "email", statut: "lu" | "illisible",
 *       raison: string | null            // pourquoi illisible (http_403 / missing_scope files:read, format, taille…)
 *       lecture: { appli, ecran, texte_visible, erreur, resume, lisible } | null   // ce que le modèle a lu
 *       texte: string                    // une ligne prête pour un prompt : « Screenshot 1 (Slack, 03/12 08:58): … »
 *       permalien: string | null         // lien Slack (📎) quand il existe
 *       chemin: string | null            // la copie de l'image dans le seau privé « support »
 *       mime, taille, modele, message_id, cree_at
 *     }
 *
 *   texteCapturesDemande(demandeId: string, db?: Db): Promise<string>
 *     Le bloc prêt à coller dans un prompt (« Screenshots the poster sent: … »), "" s'il n'y en a pas.
 *
 *   imageCapture(capture: { chemin: string | null; mime?: string | null }, db?: Db): Promise<{ mime; base64 } | null>
 *     L'image elle-même (depuis la copie du seau), pour la redonner EN IMAGE à un appel multimodal (inline_data).
 * ---------------------------------------------------------------------------------------------------------------
 *
 * Crochets (le reste du code n'appelle que ceux-ci) :
 *   texteSlackLu(ev, ctx)               slack-faq : le texte d'un message Slack avec ses captures lues
 *   texteHelpAvecCapture(db, o)         support (Help, « Signaler un problème ») : la capture jointe lue
 *   ligneCaptureWhatsApp(db, o)         whatsapp : l'image reçue lue
 *   lireCaptureEmail(db, o)             support (emails Brevo) : la pièce jointe lue
 */
import { callWithFallback, type Part, TEXT_MODELS, textOf } from "./gemini.ts";
import { CAPTURE_ILLISIBLE, CAPTURES_MAX, type ImageSlack, imagesDuMessage, type MessageAvecFichiers } from "./slack_captures.ts";
import { messageErreur, serviceClient } from "./supabase.ts";

type Fetch = typeof fetch;
// deno-lint-ignore no-explicit-any
type Db = any;

export type SourceCapture = "slack" | "help" | "whatsapp" | "email";
export const SEAU = "support";
/** Au-delà, l'image est réduite (transformation du Storage) avant d'aller au modèle. */
export const OCTETS_MAX_MODELE = 6 * 1024 * 1024;
/** Au-delà, on ne télécharge même pas (le Storage ne transforme pas plus de 25 Mo). */
export const OCTETS_MAX_SOURCE = 25 * 1024 * 1024;
/** Les formats que le modèle lit tels quels (Gemini : PNG, JPEG, WEBP, HEIC, HEIF). */
export const MIMES_MODELE = ["image/png", "image/jpeg", "image/webp", "image/heic", "image/heif"] as const;
const LIGNE_MAX = 700;

export interface LectureCapture {
  lisible: boolean;
  appli: string | null;
  ecran: string | null;
  texte_visible: string | null;
  erreur: string | null;
  resume: string;
}

export interface CaptureLue {
  source: SourceCapture;
  ref: string | null;
  statut: "lu" | "illisible";
  raison: string | null;
  lecture: LectureCapture | null;
  modele: string | null;
  mime: string | null;
  taille: number | null;
  chemin: string | null;
  url: string | null;
  permalien: string | null;
  /** La ligne ajoutée au message du bot. */
  ligne: string;
  /** Ce qui permet de retrouver la ligne dans le texte enregistré (permalien, sinon le début de la ligne). */
  marque: string;
  /** Les étapes (jeton essayé, conversion…) : pour le diagnostic. */
  etapes: string[];
}

export class ErreurCapture extends Error {}

// ---------------------------------------------------------------------------------------------------------------
// Format et préparation de l'image
// ---------------------------------------------------------------------------------------------------------------

const ascii = (o: Uint8Array, debut: number, fin: number) => String.fromCharCode(...o.subarray(debut, fin));

/** Le vrai format d'après les premiers octets (le type annoncé par Slack, WhatsApp ou le navigateur ment parfois). */
export function formatImage(o: Uint8Array): { mime: string; ext: string } | null {
  if (o.length < 12) return null;
  if (o[0] === 0x89 && o[1] === 0x50 && o[2] === 0x4e && o[3] === 0x47) return { mime: "image/png", ext: "png" };
  if (o[0] === 0xff && o[1] === 0xd8 && o[2] === 0xff) return { mime: "image/jpeg", ext: "jpg" };
  if (ascii(o, 0, 4) === "GIF8") return { mime: "image/gif", ext: "gif" };
  if (ascii(o, 0, 4) === "RIFF" && ascii(o, 8, 12) === "WEBP") return { mime: "image/webp", ext: "webp" };
  if (o[0] === 0x42 && o[1] === 0x4d) return { mime: "image/bmp", ext: "bmp" };
  if ((o[0] === 0x49 && o[1] === 0x49 && o[2] === 0x2a && o[3] === 0) || (o[0] === 0x4d && o[1] === 0x4d && o[2] === 0 && o[3] === 0x2a)) {
    return { mime: "image/tiff", ext: "tif" };
  }
  if (ascii(o, 4, 8) === "ftyp") {
    const marque = ascii(o, 8, 12).toLowerCase();
    if (["heic", "heix", "hevc", "hevx", "heim", "heis"].includes(marque)) return { mime: "image/heic", ext: "heic" };
    if (["mif1", "msf1", "heif"].includes(marque)) return { mime: "image/heif", ext: "heif" };
    if (["avif", "avis"].includes(marque)) return { mime: "image/avif", ext: "avif" };
  }
  if (ascii(o, 0, 4) === "%PDF") return { mime: "application/pdf", ext: "pdf" };
  const debut = ascii(o, 0, Math.min(o.length, 64)).trimStart().toLowerCase();
  if (debut.startsWith("<!doctype html") || debut.startsWith("<html") || debut.startsWith("<")) return { mime: "text/html", ext: "html" };
  if (debut.startsWith("{")) return { mime: "application/json", ext: "json" };
  return null;
}

/**
 * L'image prête pour le modèle : telle quelle si son format est lu et qu'elle n'est pas trop lourde, sinon passée par
 * `convertir` (transformation du Storage : WEBP réduit à 2000 px). Lève ErreurCapture avec la raison précise.
 */
export async function preparerImage(
  octets: Uint8Array,
  convertir: ((raison: string) => Promise<Uint8Array>) | null,
): Promise<{ octets: Uint8Array; mime: string; conversion: string | null }> {
  if (!octets.length) throw new ErreurCapture("fichier vide");
  const f = formatImage(octets);
  if (!f) throw new ErreurCapture(`format inconnu (octets ${Array.from(octets.subarray(0, 8)).map((x) => x.toString(16).padStart(2, "0")).join(" ")})`);
  if (f.mime === "text/html") throw new ErreurCapture("page HTML au lieu de l'image (page de connexion : jeton sans accès au fichier)");
  if (f.mime === "application/json") throw new ErreurCapture(`réponse JSON au lieu de l'image : ${new TextDecoder().decode(octets.subarray(0, 200))}`);
  if (!f.mime.startsWith("image/")) throw new ErreurCapture(`pas une image (${f.mime})`);
  const lu = (MIMES_MODELE as readonly string[]).includes(f.mime);
  if (lu && octets.length <= OCTETS_MAX_MODELE) return { octets, mime: f.mime, conversion: null };
  const pourquoi = lu ? `trop lourde (${octets.length} octets)` : `format ${f.mime} non lu par le modèle`;
  if (!convertir) throw new ErreurCapture(`${pourquoi}, conversion impossible (pas de copie dans le Storage)`);
  let sortie: Uint8Array;
  try {
    sortie = await convertir(pourquoi);
  } catch (e) {
    throw new ErreurCapture(`${pourquoi}, conversion en échec : ${messageErreur(e)}`);
  }
  const g = formatImage(sortie);
  if (!g || !(MIMES_MODELE as readonly string[]).includes(g.mime)) throw new ErreurCapture(`${pourquoi}, conversion illisible (${g?.mime ?? "?"})`);
  if (sortie.length > OCTETS_MAX_MODELE) throw new ErreurCapture(`${pourquoi}, encore ${sortie.length} octets après conversion`);
  return { octets: sortie, mime: g.mime, conversion: `${f.mime} ${octets.length} o → ${g.mime} ${sortie.length} o` };
}

export function base64(octets: Uint8Array): string {
  let binaire = "";
  for (let i = 0; i < octets.length; i += 0x8000) binaire += String.fromCharCode(...octets.subarray(i, i + 0x8000));
  return btoa(binaire);
}

// ---------------------------------------------------------------------------------------------------------------
// Lecture par le modèle
// ---------------------------------------------------------------------------------------------------------------

export const CONSIGNE_LECTURE = `You are looking at an image (usually a phone or computer screenshot) that a content poster sent to our support team.
Read the IMAGE itself carefully: app or website, screen, every important word, number, amount, date, status, button and error.
Reply with ONLY one JSON object, no markdown:
{"lisible": true or false,
 "appli": "the app or website shown (TikTok, CapCut, Mellow, Ruul, Upwork, Slack, Gmail, the Sophia OS dashboard, a bank app…), or null",
 "ecran": "which screen, page or step, in a few words, or null",
 "texte_visible": "the important visible text, word for word, in its original language (titles, labels, buttons, numbers, amounts, dates, statuses), at most 400 characters",
 "erreur": "the exact error, warning or refusal message shown, word for word, or null if there is none",
 "resume": "1 or 2 short sentences in English: what the image shows and what the poster is probably stuck on"}
Rules: never invent text that is not visible. Mask personal identifiers: keep only the domain of an email address (j***@gmail.com), and hide phone numbers, IBANs, card and ID-document numbers (keep the last 2 characters). Keep TikTok handles, first names, amounts and technical IDs inside error messages as they are. If the image is blank, black, cropped to nothing or too blurry to read, set "lisible" to false and say why in "resume".`;

function nettoyer(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.replace(/\s+/g, " ").replace(/[[\]]/g, "").trim();
  if (!t || /^(null|none|n\/a|-)$/i.test(t)) return null;
  return t.slice(0, max);
}

/** La réponse du modèle (JSON, parfois entouré de ```json) : la lecture, ou null si rien d'exploitable. */
export function lireReponseLecture(brut: string): LectureCapture | null {
  const texte = (brut ?? "").trim();
  if (!texte) return null;
  const json = texte.match(/\{[\s\S]*\}/)?.[0];
  if (json) {
    try {
      const o = JSON.parse(json) as Record<string, unknown>;
      const resume = nettoyer(o.resume, 400) ?? nettoyer(o.summary, 400);
      const l: LectureCapture = {
        lisible: o.lisible !== false && o.readable !== false,
        appli: nettoyer(o.appli ?? o.app, 80),
        ecran: nettoyer(o.ecran ?? o.screen, 120),
        texte_visible: nettoyer(o.texte_visible ?? o.visible_text, 400),
        erreur: nettoyer(o.erreur ?? o.error, 300),
        resume: resume ?? "",
      };
      if (!l.resume && !l.texte_visible && !l.erreur && !l.appli) return null;
      if (!l.resume) l.resume = [l.appli, l.ecran].filter(Boolean).join(", ") || "Screenshot read.";
      return l;
    } catch { /* texte libre : plus bas */ }
  }
  const libre = nettoyer(texte.replace(/```(json)?/g, ""), 500);
  return libre ? { lisible: true, appli: null, ecran: null, texte_visible: null, erreur: null, resume: libre } : null;
}

/**
 * La lecture en une phrase pour le bot (anglais, sans crochets : la ligne « [Screenshot: …] » doit rester entière).
 * L'appli, l'erreur et le résumé d'abord ; le texte visible, le plus long, est raccourci s'il faut.
 */
export function texteLecture(l: LectureCapture): string {
  const propre = (t: string) => t.replace(/\s+/g, " ").replace(/[[\]]/g, "").trim();
  const tete = [l.appli, l.ecran].filter(Boolean).join(", ");
  const avant = propre([
    tete ? `${tete}.` : "",
    l.erreur ? `Error shown: "${l.erreur}".` : "",
    l.resume ? `Summary: ${l.resume}` : "",
  ].filter(Boolean).join(" ")).slice(0, LIGNE_MAX);
  if (!l.texte_visible) return avant;
  const place = LIGNE_MAX - avant.length - 20;
  if (place < 40) return avant;
  const visible = propre(l.texte_visible);
  return `${avant} Visible text: "${visible.length > place ? `${visible.slice(0, place - 1)}…` : visible}".`.trim();
}

export function ligneCapture(c: { statut: "lu" | "illisible"; lecture: LectureCapture | null; permalien: string | null }): string {
  const corps = c.statut === "lu" && c.lecture ? texteLecture(c.lecture) : CAPTURE_ILLISIBLE;
  return `[Screenshot: ${corps}]${c.permalien ? ` 📎 ${c.permalien}` : ""}`;
}

export function marqueDe(ligne: string, permalien: string | null): string {
  return permalien ?? ligne.slice(0, 120);
}

export type AppelModele = (modele: string, parts: Part[]) => Promise<string>;

const appelGemini: AppelModele = async (modele, parts) => textOf(await callWithFallback([modele], parts));

/** L'image envoyée au modèle multimodal (modèles de TEXT_MODELS l'un après l'autre). Lève ErreurCapture. */
export async function lireAvecModele(
  b64: string,
  mime: string,
  contexte: string | null,
  appel: AppelModele = appelGemini,
  modeles: readonly string[] = TEXT_MODELS,
): Promise<{ lecture: LectureCapture; modele: string }> {
  const consigne = contexte?.trim()
    ? `${CONSIGNE_LECTURE}\n\nFor context only (read the image, not this): the poster wrote "${contexte.trim().slice(0, 400)}".`
    : CONSIGNE_LECTURE;
  const echecs: string[] = [];
  for (const modele of modeles) {
    try {
      const brut = await appel(modele, [{ text: consigne }, { inline_data: { mime_type: mime, data: b64 } }]);
      const lecture = lireReponseLecture(brut);
      if (lecture) return { lecture, modele };
      echecs.push(`${modele}: réponse vide`);
    } catch (e) {
      echecs.push(`${modele}: ${messageErreur(e).slice(0, 200)}`);
    }
  }
  throw new ErreurCapture(`modèle en échec (${echecs.join(" | ")})`);
}

// ---------------------------------------------------------------------------------------------------------------
// Storage (copie privée, conversion)
// ---------------------------------------------------------------------------------------------------------------

export interface Stockage {
  /** Garde l'original ; renvoie le chemin, ou null (la lecture continue sans copie). */
  garder(chemin: string, octets: Uint8Array, mime: string): Promise<string | null>;
  lire(chemin: string): Promise<Uint8Array>;
  /** WEBP réduit (2000 px au plus) par la transformation d'images du Storage. */
  convertir(chemin: string): Promise<Uint8Array>;
}

export function stockageSupabase(db: Db, fetchFn: Fetch = fetch): Stockage {
  return {
    async garder(chemin, octets, mime) {
      const { error } = await db.storage.from(SEAU).upload(chemin, octets, { contentType: mime, upsert: true });
      if (error) {
        console.warn(`[support_captures] copie ${chemin} : ${error.message}`);
        return null;
      }
      return chemin;
    },
    async lire(chemin) {
      const { data, error } = await db.storage.from(SEAU).download(chemin);
      if (error || !data) throw new ErreurCapture(`Storage ${SEAU}/${chemin} : ${error?.message ?? "introuvable"}`);
      return new Uint8Array(await (data as Blob).arrayBuffer());
    },
    async convertir(chemin) {
      const url = Deno.env.get("SUPABASE_URL");
      const cle = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
      if (!url || !cle) throw new Error("SUPABASE_URL ou clé de service manquante");
      const chem = chemin.split("/").map(encodeURIComponent).join("/");
      const r = await fetchFn(`${url}/storage/v1/render/image/authenticated/${SEAU}/${chem}?width=2000&height=2000&resize=contain&quality=80`, {
        headers: { authorization: `Bearer ${cle}`, apikey: cle, accept: "image/webp,image/jpeg;q=0.8" },
      });
      if (!r.ok) throw new Error(`transformation HTTP ${r.status} ${(await r.text().catch(() => "")).slice(0, 160)}`);
      return new Uint8Array(await r.arrayBuffer());
    },
  };
}

export function cheminCopie(source: SourceCapture, ref: string, ext: string, quand = new Date()): string {
  const sur = ref.replace(/[^A-Za-z0-9_.-]/g, "_").slice(-120) || crypto.randomUUID();
  return `captures/${source}/${quand.toISOString().slice(0, 10)}/${sur}.${ext}`;
}

// ---------------------------------------------------------------------------------------------------------------
// La lecture d'une capture (commune aux quatre canaux)
// ---------------------------------------------------------------------------------------------------------------

export interface Deps {
  stockage: Stockage;
  appel?: AppelModele;
  modeles?: readonly string[];
}

/**
 * Lit des octets déjà téléchargés : copie (si `copie` vaut un chemin à créer), préparation, modèle. Ne lève pas : un
 * échec rend une CaptureLue « illisible » avec sa raison.
 */
export async function lireOctets(
  base: Omit<CaptureLue, "statut" | "raison" | "lecture" | "modele" | "ligne" | "marque" | "mime" | "taille"> & { mime?: string | null },
  octets: Uint8Array | null,
  o: { deps: Deps; dejaStocke?: boolean; contexte?: string | null; erreurTelechargement?: string | null },
): Promise<CaptureLue> {
  const etapes = [...base.etapes];
  let chemin = base.chemin;
  const fin = (statut: "lu" | "illisible", raison: string | null, lecture: LectureCapture | null, modele: string | null, mime: string | null): CaptureLue => {
    const ligne = ligneCapture({ statut, lecture, permalien: base.permalien });
    if (statut === "illisible") console.warn(`[support_captures] ${base.source} ${base.ref ?? "?"} illisible : ${raison}`);
    return {
      ...base, chemin, etapes, statut, raison, lecture, modele, mime: mime ?? base.mime ?? null, taille: octets?.length ?? null,
      ligne, marque: marqueDe(ligne, base.permalien),
    };
  };
  if (!octets) return fin("illisible", o.erreurTelechargement ?? "téléchargement en échec", null, null, base.mime ?? null);
  if (octets.length > OCTETS_MAX_SOURCE) return fin("illisible", `trop_lourde (${octets.length} octets > 25 Mo)`, null, null, base.mime ?? null);
  const f = formatImage(octets);
  // La copie (l'original) : pour la relire plus tard, et pour la conversion par le Storage.
  if (!o.dejaStocke && f && f.mime.startsWith("image/")) {
    chemin = await o.deps.stockage.garder(cheminCopie(base.source, base.ref ?? crypto.randomUUID(), f.ext), octets, f.mime).catch(() => null);
    etapes.push(chemin ? `copie ${chemin}` : "copie en échec");
  }
  try {
    const p = await preparerImage(octets, chemin ? () => o.deps.stockage.convertir(chemin!) : null);
    if (p.conversion) etapes.push(`conversion ${p.conversion}`);
    const { lecture, modele } = await lireAvecModele(base64(p.octets), p.mime, o.contexte ?? null, o.deps.appel, o.deps.modeles);
    if (!lecture.lisible) return fin("illisible", `image illisible selon le modèle : ${lecture.resume}`.slice(0, 300), lecture, modele, f?.mime ?? p.mime);
    return fin("lu", null, lecture, modele, f?.mime ?? p.mime);
  } catch (e) {
    return fin("illisible", messageErreur(e).slice(0, 500), null, null, f?.mime ?? base.mime ?? null);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Slack
// ---------------------------------------------------------------------------------------------------------------

/** Les jetons de bot Slack, dans l'ordre d'essai (jamais leur valeur dans un log : seulement leur nom). */
export const NOMS_JETONS_SLACK = ["SLACK_FAQ_BOT_TOKEN", "SLACK_HM_BOT_TOKEN", "SLACK_BOT_TOKEN2", "SLACK_BOT_TOKEN"] as const;

export function jetonsSlack(lire: (nom: string) => string | undefined = (n) => Deno.env.get(n)): { nom: string; jeton: string }[] {
  const vus = new Set<string>();
  const sortie: { nom: string; jeton: string }[] = [];
  for (const nom of NOMS_JETONS_SLACK) {
    const jeton = lire(nom);
    if (!jeton || vus.has(jeton)) continue;
    vus.add(jeton);
    sortie.push({ nom, jeton });
  }
  return sortie;
}

/** Le dernier jeton qui a pu lire un fichier : essayé en premier ensuite. */
let jetonSlackQuiLit: string | null = null;

/** Pourquoi Slack refuse : files.info dit la cause exacte (missing_scope + needed, file_not_found, not_in_channel…). */
export async function diagnosticFichierSlack(jeton: string, fichier: string, fetchFn: Fetch = fetch): Promise<string> {
  try {
    const r = await fetchFn(`https://slack.com/api/files.info?file=${encodeURIComponent(fichier)}`, { headers: { authorization: `Bearer ${jeton}` } });
    // deno-lint-ignore no-explicit-any
    const j = await r.json().catch(() => null) as any;
    if (j?.ok) return "files.info ok";
    const scopes = r.headers.get("x-oauth-scopes");
    return `files.info : ${j?.error ?? `HTTP ${r.status}`}${j?.needed ? ` (needed: ${j.needed})` : ""}${scopes != null ? ` [scopes: ${scopes || "aucun"}]` : ""}`;
  } catch (e) {
    return `files.info : ${messageErreur(e)}`;
  }
}

/** Télécharge un fichier Slack avec le premier jeton qui y a accès. Ne lève pas. */
export async function telechargerSlack(
  im: Pick<ImageSlack, "id" | "url" | "taille">,
  jetons: { nom: string; jeton: string }[],
  fetchFn: Fetch = fetch,
): Promise<{ octets: Uint8Array | null; erreur: string | null; etapes: string[] }> {
  const etapes: string[] = [];
  if (!jetons.length) return { octets: null, erreur: "aucun jeton Slack (SLACK_FAQ_BOT_TOKEN / SLACK_HM_BOT_TOKEN…)", etapes };
  if (!im.url) return { octets: null, erreur: "pas d'url_private (fichier caché, supprimé ou externe)", etapes };
  if (im.taille !== null && im.taille > OCTETS_MAX_SOURCE) return { octets: null, erreur: `trop_lourde (${im.taille} octets > 25 Mo)`, etapes };
  const ordre = [...jetons].sort((a, b) => Number(b.jeton === jetonSlackQuiLit) - Number(a.jeton === jetonSlackQuiLit));
  const refus: string[] = [];
  for (const { nom, jeton } of ordre) {
    try {
      let r = await fetchFn(im.url, { headers: { authorization: `Bearer ${jeton}` } });
      if (r.status === 429) {
        // Limite de débit Slack : on attend ce qu'il demande (3 s au plus) et on réessaie une fois.
        await r.body?.cancel().catch(() => {});
        const attente = Number(r.headers.get("retry-after") ?? "1");
        await new Promise((ok) => setTimeout(ok, Math.min(Number.isFinite(attente) && attente >= 0 ? attente : 1, 3) * 1000));
        r = await fetchFn(im.url, { headers: { authorization: `Bearer ${jeton}` } });
      }
      const type = (r.headers.get("content-type") ?? "").toLowerCase();
      if (!r.ok) {
        await r.body?.cancel().catch(() => {});
        refus.push(`${nom}: http_${r.status}`);
        continue;
      }
      const octets = new Uint8Array(await r.arrayBuffer());
      const f = formatImage(octets);
      if (!f?.mime.startsWith("image/")) {
        refus.push(`${nom}: ${f?.mime === "text/html" || type.includes("html") ? "page de connexion HTML" : `pas une image (${f?.mime ?? type ?? "?"})`}`);
        continue;
      }
      jetonSlackQuiLit = jeton;
      etapes.push(`téléchargée avec ${nom}`);
      return { octets, erreur: null, etapes };
    } catch (e) {
      refus.push(`${nom}: ${messageErreur(e).slice(0, 120)}`);
    }
  }
  const diag = im.id ? await diagnosticFichierSlack(jetons[0]!.jeton, im.id, fetchFn) : "";
  return { octets: null, erreur: `slack ${refus.join(" ; ")}${diag ? ` — ${jetons[0]!.nom} ${diag}` : ""}`, etapes };
}

export interface ContexteSlack {
  canal?: string | null;
  ts?: string | null;
  fil_ts?: string | null;
  poster_id?: string | null;
}

/** Une image Slack lue (téléchargée, copiée, envoyée au modèle). Ne lève pas. */
export async function lireCaptureSlack(
  im: ImageSlack,
  o: { deps: Deps; jetons?: { nom: string; jeton: string }[]; fetchFn?: Fetch; contexte?: string | null },
): Promise<CaptureLue> {
  const t = await telechargerSlack(im, o.jetons ?? jetonsSlack(), o.fetchFn ?? fetch);
  return lireOctets(
    { source: "slack", ref: im.id, chemin: null, url: im.url, permalien: im.permalien, etapes: t.etapes, mime: im.mimetype },
    t.octets,
    { deps: o.deps, contexte: o.contexte, erreurTelechargement: t.erreur },
  );
}

// ---------------------------------------------------------------------------------------------------------------
// Enregistrement et lecture de la table support_captures
// ---------------------------------------------------------------------------------------------------------------

export interface LiensCapture {
  demande_id?: string | null;
  message_id?: string | null;
  poster_id?: string | null;
  slack_canal?: string | null;
  slack_ts?: string | null;
  fil_ts?: string | null;
  origine?: "direct" | "relecture";
}

export function ligneTable(c: CaptureLue, l: LiensCapture = {}) {
  return {
    demande_id: l.demande_id ?? null, message_id: l.message_id ?? null, poster_id: l.poster_id ?? null,
    source: c.source, ref: c.ref, url: c.url, permalien: c.permalien, chemin: c.chemin, mime: c.mime, taille: c.taille,
    statut: c.statut, raison: c.raison, lecture: c.lecture, modele: c.modele, ligne: c.ligne, marque: c.marque,
    etapes: c.etapes, slack_canal: l.slack_canal ?? null, slack_ts: l.slack_ts ?? null, fil_ts: l.fil_ts ?? null,
    origine: l.origine ?? "direct",
  };
}

/** Écrit la capture dans support_captures. Ne lève pas (renvoie l'id ou null). */
export async function enregistrerCapture(db: Db, c: CaptureLue, l: LiensCapture = {}): Promise<string | null> {
  try {
    const { data, error } = await db.from("support_captures").insert(ligneTable(c, l)).select("id").maybeSingle();
    if (error) throw new Error(error.message);
    return (data as { id?: string } | null)?.id ?? null;
  } catch (e) {
    console.warn(`[support_captures] enregistrement ${c.source} ${c.ref ?? "?"} : ${messageErreur(e)}`);
    return null;
  }
}

export interface CaptureDemande {
  id: string;
  source: SourceCapture;
  statut: "lu" | "illisible";
  raison: string | null;
  lecture: LectureCapture | null;
  texte: string;
  permalien: string | null;
  chemin: string | null;
  mime: string | null;
  taille: number | null;
  modele: string | null;
  message_id: string | null;
  cree_at: string;
}

const NOMS_SOURCES: Record<SourceCapture, string> = { slack: "Slack", help: "Help", whatsapp: "WhatsApp", email: "email" };

function quand(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} UTC`;
}

/** Garde une ligne par capture (même source + ref) : la lecture réussie la plus récente, sinon la plus récente. */
export function dedoublonner<T extends { source: string; ref?: string | null; statut: string; cree_at: string; id: string }>(lignes: T[]): T[] {
  const parCle = new Map<string, T>();
  for (const l of lignes) {
    const cle = `${l.source}:${l.ref ?? l.id}`;
    const deja = parCle.get(cle);
    const mieux = !deja || (l.statut === "lu" && deja.statut !== "lu") || (l.statut === deja.statut && l.cree_at > deja.cree_at);
    if (mieux) parCle.set(cle, l);
  }
  return [...parCle.values()].sort((a, b) => a.cree_at.localeCompare(b.cree_at));
}

export function versCaptureDemande(l: Record<string, unknown>, n: number): CaptureDemande {
  const lecture = (l.lecture ?? null) as LectureCapture | null;
  const source = l.source as SourceCapture;
  const corps = l.statut === "lu" && lecture ? texteLecture(lecture) : `not readable (${String(l.raison ?? "unknown reason").slice(0, 160)})`;
  return {
    id: String(l.id), source, statut: l.statut as "lu" | "illisible", raison: (l.raison as string | null) ?? null, lecture,
    texte: `Screenshot ${n} (${NOMS_SOURCES[source] ?? source}, ${quand(String(l.cree_at))}): ${corps}`,
    permalien: (l.permalien as string | null) ?? null, chemin: (l.chemin as string | null) ?? null, mime: (l.mime as string | null) ?? null,
    taille: (l.taille as number | null) ?? null, modele: (l.modele as string | null) ?? null, message_id: (l.message_id as string | null) ?? null,
    cree_at: String(l.cree_at),
  };
}

/** Voir le CONTRAT en tête de fichier. */
export async function lireCapturesDemande(demandeId: string, db: Db = null): Promise<CaptureDemande[]> {
  try {
    if (!demandeId) return [];
    const client = db ?? serviceClient();
    const { data, error } = await client.from("support_captures")
      .select("id, source, ref, statut, raison, lecture, permalien, chemin, mime, taille, modele, message_id, cree_at")
      .eq("demande_id", demandeId).order("cree_at", { ascending: true }).limit(50);
    if (error) throw new Error(error.message);
    return dedoublonner((data ?? []) as { id: string; source: string; ref: string | null; statut: string; cree_at: string }[])
      .map((l, i) => versCaptureDemande(l as unknown as Record<string, unknown>, i + 1));
  } catch (e) {
    console.warn(`[support_captures] lireCapturesDemande ${demandeId} : ${messageErreur(e)}`);
    return [];
  }
}

/** Voir le CONTRAT en tête de fichier. */
export async function texteCapturesDemande(demandeId: string, db: Db = null): Promise<string> {
  const caps = await lireCapturesDemande(demandeId, db);
  return caps.length ? ["Screenshots the poster sent (read from the images):", ...caps.map((c) => `- ${c.texte}`)].join("\n") : "";
}

/** Voir le CONTRAT en tête de fichier. */
export async function imageCapture(c: { chemin: string | null; mime?: string | null }, db: Db = null): Promise<{ mime: string; base64: string } | null> {
  try {
    if (!c.chemin) return null;
    const s = stockageSupabase(db ?? serviceClient());
    const octets = await s.lire(c.chemin);
    const p = await preparerImage(octets, () => s.convertir(c.chemin!));
    return { mime: p.mime, base64: base64(p.octets) };
  } catch (e) {
    console.warn(`[support_captures] imageCapture ${c.chemin} : ${messageErreur(e)}`);
    return null;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Crochets des canaux
// ---------------------------------------------------------------------------------------------------------------

/** Le texte du message suivi d'une ligne par capture. */
export function texteAvecLignes(texte: string, captures: readonly Pick<CaptureLue, "ligne">[]): string {
  if (!captures.length) return texte;
  return [texte.trim(), captures.map((c) => c.ligne).join("\n")].filter(Boolean).join("\n\n");
}

/**
 * slack-faq : le texte d'un message Slack avec ses captures lues (au plus 3, en parallèle) et enregistrées. Inchangé
 * sans image. Ne lève pas.
 */
export async function texteSlackLu(
  ev: MessageAvecFichiers & { channel?: string; ts?: string; thread_ts?: string },
  o: { db?: Db; deps?: Deps; jetons?: { nom: string; jeton: string }[]; fetchFn?: Fetch } = {},
): Promise<string> {
  const texte = String(ev?.text ?? "");
  const images = imagesDuMessage(ev).slice(0, CAPTURES_MAX);
  if (!images.length) return texte;
  try {
    const db = o.db ?? serviceClient();
    const deps = o.deps ?? { stockage: stockageSupabase(db) };
    const captures = await Promise.all(images.map((im) => lireCaptureSlack(im, { deps, jetons: o.jetons, fetchFn: o.fetchFn, contexte: texte })));
    await Promise.all(captures.map((c) =>
      enregistrerCapture(db, c, { slack_canal: ev.channel ?? null, slack_ts: ev.ts ?? null, fil_ts: ev.thread_ts && ev.thread_ts !== ev.ts ? ev.thread_ts : null })
    ));
    return texteAvecLignes(texte, captures);
  } catch (e) {
    console.warn(`[support_captures] texteSlackLu : ${messageErreur(e)}`);
    return texteAvecLignes(texte, images.map((im) => ({ ligne: ligneCapture({ statut: "illisible", lecture: null, permalien: im.permalien }) })));
  }
}

/** Une image déjà dans le seau « support » (Help, WhatsApp) : lue et enregistrée. Ne lève pas. */
export async function lireCaptureStockee(
  db: Db,
  o: { source: "help" | "whatsapp"; chemin: string; ref?: string | null; mime?: string | null; octets?: Uint8Array | null; contexte?: string | null; deps?: Deps; liens?: LiensCapture },
): Promise<CaptureLue> {
  const deps = o.deps ?? { stockage: stockageSupabase(db) };
  let octets = o.octets ?? null;
  let erreur: string | null = null;
  if (!octets) {
    try {
      octets = await deps.stockage.lire(o.chemin);
    } catch (e) {
      erreur = messageErreur(e);
    }
  }
  const c = await lireOctets(
    { source: o.source, ref: o.ref ?? o.chemin, chemin: o.chemin, url: null, permalien: null, etapes: [], mime: o.mime ?? null },
    octets,
    { deps, dejaStocke: true, contexte: o.contexte, erreurTelechargement: erreur },
  );
  if (o.liens !== undefined) await enregistrerCapture(db, c, o.liens);
  return c;
}

/**
 * Help (« Signaler un problème ») : la capture jointe (chemin dans le seau « support ») est lue et sa ligne ajoutée au
 * texte de la demande, comme sur les autres canaux. Sans capture : le texte inchangé. Ne lève pas.
 */
export async function texteHelpAvecCapture(db: Db, o: { poster: string | null; chemin: string | null; texte: string }): Promise<string> {
  if (!o.chemin) return o.texte;
  try {
    const c = await lireCaptureStockee(db, { source: "help", chemin: o.chemin, contexte: o.texte, liens: { poster_id: o.poster } });
    return texteAvecLignes(o.texte, [c]);
  } catch (e) {
    console.warn(`[support_captures] Help : ${messageErreur(e)}`);
    return o.texte;
  }
}

/**
 * WhatsApp : une image reçue (déjà copiée dans le seau par la fonction whatsapp) est lue ; renvoie la ligne à ajouter
 * au texte, ou null si le média n'est pas une image. Ne lève pas.
 */
export async function ligneCaptureWhatsApp(
  db: Db,
  o: { wamid: string; type: string; mime: string | null; chemin: string | null; base64?: string | null; erreur?: string | null; poster: string | null; texte?: string | null },
): Promise<string | null> {
  const image = o.type === "image" || o.type === "sticker" || (o.type === "document" && (o.mime ?? "").startsWith("image/"));
  if (!image) return null;
  try {
    let octets: Uint8Array | null = null;
    if (o.base64) {
      const bin = atob(o.base64);
      octets = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) octets[i] = bin.charCodeAt(i);
    }
    if (!o.chemin && !octets) {
      const c = await lireOctets(
        { source: "whatsapp", ref: o.wamid, chemin: null, url: null, permalien: null, etapes: [], mime: o.mime },
        null,
        { deps: { stockage: stockageSupabase(db) }, erreurTelechargement: `média WhatsApp non téléchargé : ${o.erreur ?? "raison inconnue"}` },
      );
      await enregistrerCapture(db, c, { poster_id: o.poster });
      return c.ligne;
    }
    const c = o.chemin
      ? await lireCaptureStockee(db, { source: "whatsapp", chemin: o.chemin, ref: o.wamid, mime: o.mime, octets, contexte: o.texte ?? null, liens: { poster_id: o.poster } })
      : await (async () => {
        const x = await lireOctets(
          { source: "whatsapp", ref: o.wamid, chemin: null, url: null, permalien: null, etapes: [], mime: o.mime },
          octets,
          { deps: { stockage: stockageSupabase(db) }, contexte: o.texte ?? null },
        );
        await enregistrerCapture(db, x, { poster_id: o.poster });
        return x;
      })();
    return c.ligne;
  } catch (e) {
    console.warn(`[support_captures] WhatsApp ${o.wamid} : ${messageErreur(e)}`);
    return ligneCapture({ statut: "illisible", lecture: null, permalien: null });
  }
}

/**
 * Email (Brevo) : une pièce jointe image téléchargée par l'API Brevo, copiée, lue et enregistrée. Renvoie la ligne
 * entière « [Screenshot: …] ». Ne lève pas.
 */
export async function lireCaptureEmail(
  db: Db,
  im: { nom: string; type: string; jeton: string },
  o: { ref?: string | null; poster?: string | null; texte?: string | null; fetchFn?: Fetch; deps?: Deps } = {},
): Promise<CaptureLue> {
  const deps = o.deps ?? { stockage: stockageSupabase(db) };
  const cle = Deno.env.get("BREVO_API_KEY");
  let octets: Uint8Array | null = null;
  let erreur: string | null = null;
  if (!cle) erreur = "BREVO_API_KEY manquant";
  else {
    try {
      const r = await (o.fetchFn ?? fetch)(`https://api.brevo.com/v3/inbound/attachments/${encodeURIComponent(im.jeton)}`, { headers: { "api-key": cle } });
      if (!r.ok) erreur = `brevo HTTP ${r.status} ${(await r.text().catch(() => "")).slice(0, 120)}`;
      else octets = new Uint8Array(await r.arrayBuffer());
    } catch (e) {
      erreur = `brevo : ${messageErreur(e)}`;
    }
  }
  const ref = `${o.ref ?? "email"}:${im.nom}`;
  const c = await lireOctets(
    { source: "email", ref, chemin: null, url: null, permalien: null, etapes: [], mime: im.type === "image/jpg" ? "image/jpeg" : im.type },
    octets,
    { deps, contexte: o.texte ?? null, erreurTelechargement: erreur },
  );
  await enregistrerCapture(db, c, { poster_id: o.poster ?? null });
  return c;
}
