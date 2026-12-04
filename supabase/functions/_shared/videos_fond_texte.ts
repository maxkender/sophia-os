/**
 * Vidéos « fond + texte » (0951) : import d'une vidéo TikTok (on n'en garde que
 * le texte), fond monté depuis la banque d'ambiance (Fal) ou fourni, puis
 * validation en contenu d'une slide, sur un label vidéo. Ensuite, c'est le
 * BLEO des slideshows. Les règles pures sont dans `videos_logique.ts`.
 */

import { downloadMedia, scrapeVideoPost } from "./apify.ts";
import { ELO_MANUEL_DEFAUT, type Supabase } from "./creation_manuelle.ts";
import { falDownloadBytes, falQueueEtat, falQueueSubmit } from "./fal_queue.ts";
import { callWithFallback, TEXT_MODELS, textOf } from "./gemini.ts";
import { LANGUES_CIBLES } from "./langues_cibles.ts";
import { nettoyerMp4 } from "./mp4_nettoyage.ts";
import { couperTexte, texteBienFormeOuNull } from "./texte_sur.ts";
import {
  cheminFond,
  cheminFourniValide,
  cheminSource,
  classerParDescription,
  CONSIGNE_EXTRACTION_VIDEO,
  corpsCompose,
  dureePlanMs,
  dureeTotaleMs,
  type ExtractionVideo,
  langueVideo,
  lireExtractionVideo,
  MODELE_COMPOSE,
  nbPlansConseille,
  planMontage,
  requeteDepuisExtraction,
  TAILLE_MAX_LECTURE,
  termesRecherche,
  texteDepuisExtraction,
  videoUrlFal,
} from "./videos_logique.ts";

const BUCKET = "medias";

/** Ce qui est gardé de la vidéo source dans `contenus.video_source`. */
export interface VideoSource {
  url: string | null;
  post_id: string;
  duree_ms: number | null;
  largeur: number | null;
  hauteur: number | null;
  vues: number;
  extraction: ExtractionVideo | null;
  erreur_lecture: string | null;
  /** Proposés à la page pour le montage. */
  requete: string;
  nb_plans: number;
  duree_plan_ms: number;
}

function base64(octets: Uint8Array): string {
  let bin = "";
  const morceau = 0x8000;
  for (let i = 0; i < octets.length; i += morceau) {
    bin += String.fromCharCode(...octets.subarray(i, i + morceau));
  }
  return btoa(bin);
}

function urlPublique(supabase: Supabase, chemin: string): string {
  return supabase.storage.from(BUCKET).getPublicUrl(chemin).data.publicUrl as string;
}

async function deposer(supabase: Supabase, chemin: string, octets: Uint8Array): Promise<string> {
  const { error } = await supabase.storage.from(BUCKET).upload(chemin, octets, {
    contentType: "video/mp4",
    upsert: true,
  });
  if (error) throw new Error(`Stockage ${chemin} : ${error.message}`);
  return urlPublique(supabase, chemin);
}

async function labelVideo(supabase: Supabase, labelId: string): Promise<{ id: string; nom: string }> {
  const { data, error } = await supabase.from("labels").select("id, nom, format").eq("id", labelId).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Label introuvable");
  if (data.format !== "video") throw new Error(`Le label « ${data.nom} » n'est pas un label vidéo`);
  return { id: data.id as string, nom: data.nom as string };
}

// ---------------------------------------------------------------------------
// 1. Lecture et import d'une vidéo TikTok
// ---------------------------------------------------------------------------

/** Gemini lit la vidéo : textes posés dessus, rythme, ambiance, mots-clés. */
export async function lireVideo(octets: Uint8Array): Promise<ExtractionVideo> {
  if (octets.length > TAILLE_MAX_LECTURE) {
    throw new Error(`Vidéo trop lourde pour être lue (${Math.round(octets.length / 1e6)} Mo) : tape le texte à la main`);
  }
  const parts = await callWithFallback(TEXT_MODELS, [
    { text: CONSIGNE_EXTRACTION_VIDEO },
    { inline_data: { mime_type: "video/mp4", data: base64(octets) } },
  ]);
  return lireExtractionVideo(textOf(parts));
}

/**
 * Import ciblé d'une vidéo (page Sources) : la vidéo est gardée pour la page
 * (jamais postée), son texte devient le deck de la langue d'origine. Le
 * contenu reste en brouillon tant qu'il n'a pas de fond. Si Gemini ne lit pas
 * la vidéo, le contenu est créé quand même, sans texte, avec l'erreur.
 */
export async function importerVideo(
  supabase: Supabase,
  opts: { url: string; labelId: string; langue: string },
): Promise<{ contenuId: string; reused: boolean }> {
  const url = opts.url.trim();
  if (!/^https?:\/\/([a-z0-9-]+\.)*tiktok\.com\//i.test(url)) throw new Error("Lien TikTok attendu");
  const langue = langueVideo(opts.langue);
  if (!langue) throw new Error("Langue d'origine de la vidéo requise");
  const label = await labelVideo(supabase, opts.labelId);

  const existant = await supabase
    .from("contenus")
    .select("id")
    .eq("format", "video")
    .eq("source_url", url)
    .limit(1)
    .maybeSingle();
  if (existant.data?.id) return { contenuId: existant.data.id as string, reused: true };

  const video = await scrapeVideoPost(url);
  const dejaLa = await supabase
    .from("contenus")
    .select("id")
    .eq("format", "video")
    .eq("source_url", video.webVideoUrl)
    .limit(1)
    .maybeSingle();
  if (dejaLa.data?.id) return { contenuId: dejaLa.data.id as string, reused: true };

  const octets = await downloadMedia(video.videoUrl);
  const urlSource = await deposer(supabase, cheminSource(video.postId), octets);

  let extraction: ExtractionVideo | null = null;
  let erreurLecture: string | null = null;
  try {
    extraction = await lireVideo(octets);
  } catch (e) {
    erreurLecture = e instanceof Error ? e.message : String(e);
  }

  const texte = extraction ? texteDepuisExtraction(extraction) : "";
  const source: VideoSource = {
    url: urlSource,
    post_id: video.postId,
    duree_ms: video.dureeMs,
    largeur: video.largeur,
    hauteur: video.hauteur,
    vues: video.stats.vues,
    extraction,
    erreur_lecture: erreurLecture,
    requete: extraction ? requeteDepuisExtraction(extraction) : "",
    nb_plans: nbPlansConseille(extraction, video.dureeMs),
    duree_plan_ms: dureePlanMs(extraction),
  };

  const { data: contenu, error } = await supabase
    .from("contenus")
    .insert({
      titre: couperTexte(texte || video.text, 160) || "Sans titre",
      // Une slide : son fond est `fond_video_id`, jamais une image de la banque.
      structure_slides: [{ position: 1, media_id: null, pinned: true, raw_url: null, reference_url: null }],
      source_url: video.webVideoUrl,
      langue_source: langue,
      musique_url: video.musicUrl,
      musique_titre: texteBienFormeOuNull(video.musicTitle),
      vues_source: video.stats.vues,
      statut: "brouillon",
      import_statut: "done",
      import_etape: "done",
      profondeur: 0,
      creation_mode: "video",
      format: "video",
      video_source: source,
    })
    .select("id")
    .single();
  if (error || !contenu) throw error ?? new Error("Création du contenu vidéo échouée");
  const contenuId = contenu.id as string;

  const { error: errLab } = await supabase
    .from("contenu_labels")
    .upsert({ contenu_id: contenuId, label_id: label.id }, { onConflict: "contenu_id,label_id" });
  if (errLab) throw errLab;

  await ecrireTexte(supabase, contenuId, langue, texte);
  return { contenuId, reused: false };
}

// ---------------------------------------------------------------------------
// 2. Le texte
// ---------------------------------------------------------------------------

async function ecrireTexte(supabase: Supabase, contenuId: string, langue: string, texte: string): Promise<void> {
  const { error } = await supabase.from("contenu_langues").upsert(
    {
      contenu_id: contenuId,
      langue,
      slides: [{ position: 1, texte_overlay: texte, position_sophia: false }],
      score: ELO_MANUEL_DEFAUT,
      nb_passages: 0,
      score_maj_at: new Date().toISOString(),
    },
    { onConflict: "contenu_id,langue" },
  );
  if (error) throw error;
}

async function contenuVideo(supabase: Supabase, contenuId: string) {
  const { data, error } = await supabase
    .from("contenus")
    .select("id, statut, format, langue_source, fond_video_id")
    .eq("id", contenuId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Contenu introuvable");
  if (data.format !== "video") throw new Error("Ce contenu n'est pas une vidéo");
  return data as { id: string; statut: string; format: string; langue_source: string; fond_video_id: string | null };
}

/** Le texte de la langue d'origine, retouché par l'admin (brouillon seulement : après, c'est la famille). */
export async function enregistrerTexte(supabase: Supabase, contenuId: string, texte: string): Promise<void> {
  const c = await contenuVideo(supabase, contenuId);
  if (c.statut !== "brouillon") throw new Error("Le texte ne change plus après la validation");
  const propre = texte.replace(/\r\n/g, "\n").trim();
  await ecrireTexte(supabase, contenuId, c.langue_source, propre);
  const { error } = await supabase
    .from("contenus")
    .update({ titre: couperTexte(propre, 160) || "Sans titre" })
    .eq("id", contenuId);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// 3. Le fond : recherche dans la banque, montage Fal, MP4 fourni
// ---------------------------------------------------------------------------

export interface ImageBanque {
  media_id: string;
  url: string;
  caption: string | null;
  score: number;
}

/**
 * Les images de la banque d'un label dont la description contient les termes
 * cherchés, les plus proches d'abord. Seulement des images décrites et sans
 * texte restant.
 */
export async function chercherImagesBanque(
  supabase: Supabase,
  opts: { labelId: string; requete: string; limite?: number },
): Promise<ImageBanque[]> {
  const termes = termesRecherche(opts.requete);
  if (termes.length === 0) throw new Error("Recherche vide : donne au moins un mot de 3 lettres");
  const { data, error } = await supabase
    .from("media_labels")
    .select("media_id, media_library!inner(id, url, caption, texte_restant)")
    .eq("label_id", opts.labelId)
    .not("media_library.caption", "is", null)
    .not("media_library.texte_restant", "is", true)
    .or(termes.slice(0, 12).map((t) => `caption.ilike.*${t}*`).join(","), { referencedTable: "media_library" })
    .limit(800);
  if (error) throw error;
  const images = (data ?? []).map((l) => {
    const m = (Array.isArray(l.media_library) ? l.media_library[0] : l.media_library) as
      | { id: string; url: string; caption: string | null }
      | undefined;
    return { media_id: String(m?.id ?? l.media_id), url: String(m?.url ?? ""), caption: m?.caption ?? null };
  }).filter((i) => i.url);
  return classerParDescription(images, termes).slice(0, Math.min(Math.max(opts.limite ?? 60, 1), 200));
}

/** Les URLs des images choisies, dans l'ordre donné. */
async function imagesDansLOrdre(supabase: Supabase, mediaIds: string[]): Promise<Array<{ media_id: string; url: string }>> {
  const ids = [...new Set(mediaIds)];
  if (ids.length > 200) throw new Error("Montage : 200 images au plus");
  const { data, error } = await supabase.from("media_library").select("id, url").in("id", ids).limit(200);
  if (error) throw error;
  const parId = new Map((data ?? []).map((m) => [m.id as string, m.url as string]));
  return mediaIds.map((id) => {
    const url = parId.get(id);
    if (!url) throw new Error(`Image ${id} introuvable dans la banque`);
    return { media_id: id, url };
  });
}

/**
 * Lance le montage chez Fal et rend tout de suite : la page suit le fond avec
 * `suivreFond` jusqu'à ce qu'il soit prêt (pas de fonction tenue ouverte).
 */
export async function lancerMontage(
  supabase: Supabase,
  opts: { labelId: string; contenuId?: string | null; mediaIds: string[]; dureePlanMs?: number | null; requete?: string | null },
): Promise<{ fondId: string }> {
  await labelVideo(supabase, opts.labelId);
  if (opts.contenuId) await contenuVideo(supabase, opts.contenuId);
  const images = await imagesDansLOrdre(supabase, opts.mediaIds);
  const plan = planMontage(images, opts.dureePlanMs ?? 1000);
  const corps = corpsCompose(plan);

  const { data: fond, error } = await supabase
    .from("fonds_video")
    .insert({
      origine: "montage",
      statut: "en_cours",
      images: plan,
      requete: opts.requete?.trim() || null,
      duree_ms: dureeTotaleMs(plan),
      label_id: opts.labelId,
      contenu_id: opts.contenuId ?? null,
    })
    .select("id")
    .single();
  if (error || !fond) throw error ?? new Error("Création du fond échouée");
  const fondId = fond.id as string;

  try {
    const queued = await falQueueSubmit(MODELE_COMPOSE, corps);
    await majFond(supabase, fondId, {
      fal: {
        request_id: queued.request_id ?? null,
        status_url: queued.status_url ?? null,
        response_url: queued.response_url ?? null,
      },
    });
  } catch (e) {
    await majFond(supabase, fondId, { statut: "echec", erreur: e instanceof Error ? e.message : String(e) });
    throw e;
  }
  return { fondId };
}

async function majFond(supabase: Supabase, fondId: string, champs: Record<string, unknown>): Promise<void> {
  const { error } = await supabase
    .from("fonds_video")
    .update({ ...champs, updated_at: new Date().toISOString() })
    .eq("id", fondId);
  if (error) throw error;
}

export interface FondVideo {
  id: string;
  origine: "montage" | "fourni";
  statut: "en_cours" | "pret" | "echec";
  url: string | null;
  storage_path: string | null;
  duree_ms: number | null;
  images: unknown;
  requete: string | null;
  fal: Record<string, unknown> | null;
  erreur: string | null;
  label_id: string | null;
  contenu_id: string | null;
  created_at: string;
}

const COLONNES_FOND =
  "id, origine, statut, url, storage_path, duree_ms, images, requete, fal, erreur, label_id, contenu_id, created_at";

async function lireFond(supabase: Supabase, fondId: string): Promise<FondVideo> {
  const { data, error } = await supabase.from("fonds_video").select(COLONNES_FOND).eq("id", fondId).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Fond introuvable");
  return data as FondVideo;
}

/**
 * Nettoie le MP4 (encodeur, C2PA, XMP : `nettoyerMp4`), le range dans
 * `medias/fonds-video/<id>.mp4` et marque le fond prêt. Un contenu sans fond
 * prend celui-ci.
 */
async function finaliserFond(supabase: Supabase, fond: FondVideo, octets: Uint8Array): Promise<void> {
  const { bytes, rapport } = nettoyerMp4(octets);
  if (!rapport.verifie) throw new Error("Le MP4 garde des traces après nettoyage");
  const chemin = cheminFond(fond.id);
  const url = await deposer(supabase, chemin, bytes);
  await majFond(supabase, fond.id, { statut: "pret", url, storage_path: chemin, nettoyage: rapport, erreur: null });
  if (fond.contenu_id) {
    const { error } = await supabase
      .from("contenus")
      .update({ fond_video_id: fond.id })
      .eq("id", fond.contenu_id)
      .is("fond_video_id", null);
    if (error) throw error;
  }
}

/** Un coup d'œil au montage : fini → téléchargé, nettoyé, rangé ; sinon rien. */
export async function suivreFond(supabase: Supabase, fondId: string): Promise<FondVideo> {
  const fond = await lireFond(supabase, fondId);
  if (fond.statut !== "en_cours" || fond.origine !== "montage") return fond;
  if (!fond.fal) return fond;
  try {
    const etat = await falQueueEtat(MODELE_COMPOSE, fond.fal);
    if (etat.erreur) {
      await majFond(supabase, fondId, { statut: "echec", erreur: `Fal : ${etat.erreur}` });
    } else if (etat.resultat) {
      const url = videoUrlFal(etat.resultat);
      if (!url) throw new Error(`Fal : pas de vidéo dans la réponse ${JSON.stringify(etat.resultat).slice(0, 200)}`);
      const dl = await falDownloadBytes(url);
      await finaliserFond(supabase, fond, dl.bytes);
    }
  } catch (e) {
    await majFond(supabase, fondId, { statut: "echec", erreur: e instanceof Error ? e.message : String(e) });
  }
  return await lireFond(supabase, fondId);
}

/**
 * Un MP4 fourni : la page l'a déposé dans `medias/fonds-video/bruts/` ; on le
 * nettoie, on le range comme un fond monté, et on efface le brut.
 */
export async function enregistrerFondFourni(
  supabase: Supabase,
  opts: { chemin: string; labelId: string; contenuId?: string | null },
): Promise<FondVideo> {
  if (!cheminFourniValide(opts.chemin)) throw new Error("Chemin de dépôt invalide");
  await labelVideo(supabase, opts.labelId);
  if (opts.contenuId) await contenuVideo(supabase, opts.contenuId);
  const { data: blob, error: errDl } = await supabase.storage.from(BUCKET).download(opts.chemin);
  if (errDl || !blob) throw new Error(`MP4 introuvable : ${errDl?.message ?? opts.chemin}`);
  const octets = new Uint8Array(await blob.arrayBuffer());

  const { data, error } = await supabase
    .from("fonds_video")
    .insert({ origine: "fourni", statut: "en_cours", label_id: opts.labelId, contenu_id: opts.contenuId ?? null })
    .select(COLONNES_FOND)
    .single();
  if (error || !data) throw error ?? new Error("Création du fond échouée");
  const fond = data as FondVideo;
  try {
    await finaliserFond(supabase, fond, octets);
  } catch (e) {
    await majFond(supabase, fond.id, { statut: "echec", erreur: e instanceof Error ? e.message : String(e) });
    throw e;
  }
  await supabase.storage.from(BUCKET).remove([opts.chemin]);
  return await lireFond(supabase, fond.id);
}

/** Retenir un fond prêt pour un contenu (brouillon). */
export async function choisirFond(supabase: Supabase, contenuId: string, fondId: string): Promise<void> {
  const c = await contenuVideo(supabase, contenuId);
  if (c.statut !== "brouillon") throw new Error("Le fond ne change plus après la validation");
  const fond = await lireFond(supabase, fondId);
  if (fond.statut !== "pret") throw new Error("Ce fond n'est pas prêt");
  const { error } = await supabase.from("contenus").update({ fond_video_id: fondId }).eq("id", contenuId);
  if (error) throw error;
  if (fond.contenu_id !== contenuId) await majFond(supabase, fondId, { contenu_id: contenuId });
}

// ---------------------------------------------------------------------------
// 4. Validation : le contenu entre dans BLEO
// ---------------------------------------------------------------------------

/**
 * Comme un slideshow manuel validé : statut `valide`, une ligne
 * `contenu_langues` par langue de l'OS (vide hors langue d'origine, la
 * traduction se fait à la demande). BLEO le rattache à sa famille la nuit.
 */
export async function validerVideo(supabase: Supabase, contenuId: string): Promise<void> {
  const c = await contenuVideo(supabase, contenuId);
  if (c.statut !== "brouillon") throw new Error(`Contenu déjà ${c.statut}`);
  if (!c.fond_video_id) throw new Error("Choisis d'abord un fond");
  const fond = await lireFond(supabase, c.fond_video_id);
  if (fond.statut !== "pret") throw new Error("Le fond n'est pas prêt");

  const { data: decks, error: errD } = await supabase
    .from("contenu_langues")
    .select("langue, slides")
    .eq("contenu_id", contenuId)
    .limit(100);
  if (errD) throw errD;
  const source = (decks ?? []).find((d) => d.langue === c.langue_source);
  const texte = String(((source?.slides ?? []) as Array<{ texte_overlay?: string }>)[0]?.texte_overlay ?? "").trim();
  if (!texte) throw new Error("Le texte est vide");

  const { data: liens, error: errL } = await supabase
    .from("contenu_labels")
    .select("label_id, labels!inner(format)")
    .eq("contenu_id", contenuId)
    .limit(20);
  if (errL) throw errL;
  if (!(liens ?? []).length) throw new Error("Le contenu n'a pas de label");

  const presentes = new Set((decks ?? []).map((d) => d.langue as string));
  const manquantes = LANGUES_CIBLES.filter((l) => !presentes.has(l)).map((langue) => ({
    contenu_id: contenuId,
    langue,
    slides: [],
    score: ELO_MANUEL_DEFAUT,
    nb_passages: 0,
    score_maj_at: new Date().toISOString(),
  }));
  if (manquantes.length) {
    const { error } = await supabase.from("contenu_langues").insert(manquantes);
    if (error) throw error;
  }

  const { error } = await supabase
    .from("contenus")
    .update({ statut: "valide", pertinence_score: ELO_MANUEL_DEFAUT })
    .eq("id", contenuId)
    .eq("statut", "brouillon");
  if (error) throw error;
}

export async function rejeterVideo(supabase: Supabase, contenuId: string): Promise<void> {
  const c = await contenuVideo(supabase, contenuId);
  if (c.statut !== "brouillon") throw new Error(`Contenu déjà ${c.statut}`);
  const { error } = await supabase.from("contenus").update({ statut: "rejete" }).eq("id", contenuId);
  if (error) throw error;
}

// ---------------------------------------------------------------------------
// 5. Ce que la page affiche
// ---------------------------------------------------------------------------

export interface ContenuVideoPage {
  id: string;
  titre: string;
  statut: string;
  created_at: string;
  source_url: string | null;
  langue_source: string;
  vues_source: number | null;
  video_source: VideoSource | null;
  fond_video_id: string | null;
  texte: string;
  label_ids: string[];
  fonds: FondVideo[];
}

export async function etatPage(supabase: Supabase): Promise<{
  labels: Array<{ id: string; nom: string }>;
  contenus: ContenuVideoPage[];
  fondsLibres: FondVideo[];
}> {
  const { data: labels, error: errLab } = await supabase
    .from("labels")
    .select("id, nom")
    .eq("format", "video")
    .order("nom")
    .limit(200);
  if (errLab) throw errLab;

  const { data: contenus, error } = await supabase
    .from("contenus")
    .select("id, titre, statut, created_at, source_url, langue_source, vues_source, video_source, fond_video_id")
    .eq("format", "video")
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  const ids = (contenus ?? []).map((c) => c.id as string);

  const decks = ids.length
    ? (await supabase.from("contenu_langues").select("contenu_id, langue, slides").in("contenu_id", ids).limit(900)).data ?? []
    : [];
  const liens = ids.length
    ? (await supabase.from("contenu_labels").select("contenu_id, label_id").in("contenu_id", ids).limit(900)).data ?? []
    : [];
  const { data: fonds, error: errF } = await supabase
    .from("fonds_video")
    .select(COLONNES_FOND)
    .order("created_at", { ascending: false })
    .limit(500);
  if (errF) throw errF;

  const sortie: ContenuVideoPage[] = (contenus ?? []).map((c) => {
    const deck = decks.find((d) => d.contenu_id === c.id && d.langue === c.langue_source);
    const slides = (deck?.slides ?? []) as Array<{ texte_overlay?: string }>;
    return {
      id: c.id as string,
      titre: c.titre as string,
      statut: c.statut as string,
      created_at: c.created_at as string,
      source_url: (c.source_url as string | null) ?? null,
      langue_source: c.langue_source as string,
      vues_source: (c.vues_source as number | null) ?? null,
      video_source: (c.video_source as VideoSource | null) ?? null,
      fond_video_id: (c.fond_video_id as string | null) ?? null,
      texte: String(slides[0]?.texte_overlay ?? ""),
      label_ids: liens.filter((l) => l.contenu_id === c.id).map((l) => l.label_id as string),
      fonds: ((fonds ?? []) as FondVideo[]).filter((f) => f.contenu_id === c.id),
    };
  });
  return {
    labels: (labels ?? []) as Array<{ id: string; nom: string }>,
    contenus: sortie,
    fondsLibres: ((fonds ?? []) as FondVideo[]).filter((f) => !f.contenu_id && f.statut === "pret"),
  };
}
