/**
 * 08/12 (Max) : « Importer un post » depuis la Bible. Un post TikTok seul, avec sa langue, son app, son label et une
 * note. Il entre dans la banque `exemples_natifs` avec `origine = 'import'` : la tâche « exemples-natifs » le lit dans
 * la minute (les slides et leur texte), comme un exemple natif. La traduction, elle, ne prend que les vrais natifs
 * (`origine = 'natif'`) : un post importé n'y sert jamais d'ancre.
 */
import { supabase } from "@/lib/supabase/client";

import { resoudreLiens } from "./api";

const POST = /^https?:\/\/(?:www\.|m\.)?tiktok\.com\/@([A-Za-z0-9._]{1,40})\/(video|photo)\/(\d{8,25})/i;
const COURT = /^https?:\/\/(?:vm|vt)\.tiktok\.com\/[A-Za-z0-9]+\/?$|^https?:\/\/(?:www\.)?tiktok\.com\/t\/[A-Za-z0-9]+\/?$/i;

/** Un lien court TikTok (vm.tiktok.com, vt.tiktok.com, tiktok.com/t/…), à suivre pour connaître le post. */
export function estLienCourt(texte: string): boolean {
  return COURT.test(texte.trim());
}

/** Le lien d'un post, propre (sans paramètres, `www.`, pseudo en minuscules), ou null si ce n'en est pas un. */
export function lienPostPropre(texte: string): string | null {
  const m = texte.trim().match(POST);
  if (!m) return null;
  return `https://www.tiktok.com/@${m[1]!.toLowerCase()}/${m[2]!.toLowerCase()}/${m[3]}`;
}

/** Le pseudo et l'identifiant d'un lien de post propre. */
export function partiesDuLien(lien: string): { handle: string; id: string } | null {
  const m = lien.match(POST);
  return m ? { handle: m[1]!.toLowerCase(), id: m[3]! } : null;
}

export interface PostImporte {
  id: string;
  langue: string;
  source_url: string;
  handle: string | null;
  label_id: string | null;
  application_id: string | null;
  note: string | null;
  statut: "en_attente" | "pret" | "erreur";
  erreur: string | null;
  vues: number | null;
  slides: unknown;
  created_at: string;
}

export type ResultatImport =
  | { ok: true; lien: string }
  | { ok: false; raison: string };

/** Le nombre de slides lues d'un post de la banque. */
export function nombreSlides(slides: unknown): number {
  return Array.isArray(slides) ? slides.length : 0;
}

/** Le statut d'un post importé, en clair. */
export function libelleStatut(p: Pick<PostImporte, "statut" | "erreur" | "slides">): string {
  if (p.statut === "en_attente") return "Lecture en cours";
  if (p.statut === "erreur") return p.erreur ? `Pas lu : ${p.erreur}` : "Pas lu";
  const n = nombreSlides(p.slides);
  return `Lu · ${n} slide${n > 1 ? "s" : ""}`;
}

/**
 * Ajoute un post à la banque, en attente de lecture. Un lien court est d'abord suivi jusqu'au post. Un post déjà
 * dans la banque pour cette langue n'est pas recréé (et sa ligne n'est pas modifiée) : on le dit.
 */
export async function importerPost(p: {
  lien: string; langue: string; applicationId: string | null; labelId: string | null; note: string;
}): Promise<ResultatImport> {
  if (!p.langue) return { ok: false, raison: "Choisis la langue du post." };
  let brut = p.lien.trim();
  if (!brut) return { ok: false, raison: "Colle le lien du post." };
  if (estLienCourt(brut)) {
    const resolus = await resoudreLiens([brut]);
    const suivi = resolus[brut];
    if (!suivi) return { ok: false, raison: "Ce lien court ne mène à aucun post (supprimé ou privé ?)." };
    brut = suivi;
  }
  const lien = lienPostPropre(brut);
  const parties = lien ? partiesDuLien(lien) : null;
  if (!lien || !parties) return { ok: false, raison: "Ce n'est pas le lien d'un post TikTok (il faut …/video/… ou …/photo/…)." };

  const { data: deja, error: e1 } = await supabase
    .from("exemples_natifs")
    .select("id, origine")
    .eq("langue", p.langue)
    .like("source_url", `%/${parties.id}%`)
    .limit(1);
  if (e1) throw new Error(e1.message);
  if ((deja ?? []).length) {
    const origine = (deja as { origine: string }[])[0]!.origine;
    return { ok: false, raison: origine === "import" ? "Ce post est déjà importé dans cette langue." : "Ce post est déjà dans la banque des exemples natifs pour cette langue." };
  }

  const { error } = await supabase.from("exemples_natifs").insert({
    langue: p.langue,
    source_url: lien,
    handle: parties.handle,
    label_id: p.labelId,
    application_id: p.applicationId,
    note: p.note.trim() || null,
    origine: "import",
    statut: "en_attente",
  });
  if (error) {
    if (error.code === "23505") return { ok: false, raison: "Ce post est déjà dans la banque pour cette langue." };
    throw new Error(error.message);
  }
  return { ok: true, lien };
}

/** Les derniers posts importés depuis la Bible, du plus récent au plus ancien. */
export async function lirePostsImportes(): Promise<PostImporte[]> {
  const { data, error } = await supabase
    .from("exemples_natifs")
    .select("id, langue, source_url, handle, label_id, application_id, note, statut, erreur, vues, slides, created_at")
    .eq("origine", "import")
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(error.message);
  return (data ?? []) as PostImporte[];
}

export const CLE_POSTS_IMPORTES = ["bible", "posts-importes"] as const;
