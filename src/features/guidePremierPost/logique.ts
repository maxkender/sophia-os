/**
 * 1/12 (Max) : le « mode guidé premier post », EN TEST (réglage guide_premier_post.actif éteint : rien n'apparaît
 * aux posteurs). La partie sans réseau. La validation du lien est la MÊME règle que le serveur
 * (supabase/functions/_shared/guide_premier_post.ts) : les tests des deux côtés vérifient les mêmes cas.
 */

/** Le guide reste ouvert jusqu'à 3 posts publiés, puis se replie (rouvrable). */
export const POSTS_AVANT_REPLI = 3;

export type ModeGuide = "aucun" | "complet" | "compact";

/**
 * Qui voit le guide (pour le jour où il sera branché) : un posteur qui n'avait rien publié quand il l'a vu la
 * première fois. Un posteur qui a déjà publié sans jamais l'avoir vu n'est jamais concerné.
 */
export function modeGuide(o: { actif: boolean; dejaVu: boolean; nbPublies: number }): ModeGuide {
  if (!o.actif) return "aucun";
  if (!o.dejaVu && o.nbPublies > 0) return "aucun";
  return o.nbPublies >= POSTS_AVANT_REPLI ? "compact" : "complet";
}

export type RefusLien = "vide" | "pas_un_lien" | "pas_tiktok" | "video" | "profil" | "autre_handle" | "format" | "court";

export function handleNormalise(h: string | null | undefined): string {
  return String(h ?? "").trim().replace(/^@+/, "").toLowerCase();
}

export function estLienCourt(saisi: string | null | undefined): boolean {
  const brut = String(saisi ?? "").trim();
  return /^https?:\/\/(?:vm|vt)\.tiktok\.com\/\w+/i.test(brut) || /^https?:\/\/(?:www\.)?tiktok\.com\/t\/\w+/i.test(brut);
}

/** Exactement https://www.tiktok.com/@<handle du compte>/photo/<id> (un lien court part au serveur : « court »). */
export function validerLienTiktok(
  saisi: string | null | undefined,
  handleCompte: string | null | undefined,
): { ok: true; url: string } | { ok: false; raison: RefusLien } {
  const brut = String(saisi ?? "").trim();
  if (!brut) return { ok: false, raison: "vide" };
  if (/\s/.test(brut) || !/^https?:\/\//i.test(brut)) return { ok: false, raison: "pas_un_lien" };
  if (estLienCourt(brut)) return { ok: false, raison: "court" };
  let u: URL;
  try {
    u = new URL(brut);
  } catch {
    return { ok: false, raison: "pas_un_lien" };
  }
  const hote = u.hostname.toLowerCase();
  if (hote !== "www.tiktok.com" && hote !== "tiktok.com" && hote !== "m.tiktok.com") return { ok: false, raison: "pas_tiktok" };
  const m = u.pathname.replace(/\/+$/, "").match(/^\/@([^/]+)(?:\/(photo|video)\/(\d{10,25}))?$/i);
  if (!m) return { ok: false, raison: "format" };
  const [, handle, type, id] = m;
  if (!type) return { ok: false, raison: "profil" };
  if (handleNormalise(handle) !== handleNormalise(handleCompte)) return { ok: false, raison: "autre_handle" };
  if (type.toLowerCase() === "video") return { ok: false, raison: "video" };
  return { ok: true, url: `https://www.tiktok.com/@${handleNormalise(handle)}/photo/${id}` };
}

export interface MediaGuide {
  langue: string;
  etape: number;
  video_url: string | null;
  sous_titres_url: string | null;
}

/** La vidéo d'une étape (0 = la vidéo complète) dans la langue du posteur, sinon l'anglais. */
export function mediaPour(medias: readonly MediaGuide[], langue: string, etape: number): MediaGuide | null {
  const avecVideo = (l: string) => medias.find((m) => m.langue === l && m.etape === etape && m.video_url) ?? null;
  const base = langue.split("-")[0];
  return avecVideo(langue) ?? (base !== langue ? avecVideo(base) : null) ?? avecVideo("en");
}

/** Les langues proposées dans le test (celles des emails aux posteurs). */
export const LANGUES_GUIDE = [
  "en", "fr", "es", "es-419", "pt", "pt-BR", "it", "de", "nl", "pl", "cs", "sk", "hu", "ro", "bg", "el", "tr", "hr", "sr", "bs",
  "sl", "lt", "lv", "et", "fi", "sv", "no", "da", "he", "ar", "ru", "uk",
] as const;

/** Les textes anglais (source, et repli si la traduction ne répond pas). Les mêmes que le serveur. */
export const TEXTES_GUIDE = {
  titre: "Before you post, watch this video",
  intro: "It shows exactly how to post your slideshow: Photos mode, the images in order, the text in the right place.",
  video_complete: "How to post your slideshow",
  rappel_lien: "When your post is published: open it on TikTok, tap Share › Copy link, and paste the link right here. Without the link, your post isn't counted.",
  lien_titre: "Paste the link of your post",
  lien_placeholder: "https://www.tiktok.com/@{handle}/photo/…",
  lien_bouton: "Check my link",
  lien_ok: "Link accepted. Well done!",
  replier: "Hide",
  rouvrir: "Watch the video again",
  compact: "How to post (video)",
  refus_vide: "Paste the link of your post first.",
  refus_pas_un_lien: "This is not a link. In TikTok, open your post, tap Share › Copy link, then paste it here.",
  refus_pas_tiktok: "This is not a TikTok link. Paste the link of the post you just published.",
  refus_video: "This post was published as a video. Delete it and publish it again with the Photos tab, then paste the new link.",
  refus_profil: "This is the link of your profile, not of the post. Open the post itself, tap Share › Copy link.",
  refus_autre_handle: "This post is not on your account @{handle}. Publish it from @{handle} and paste that link.",
  refus_format: "The link must look like https://www.tiktok.com/@{handle}/photo/… Open your post, tap Share › Copy link.",
} as const;
export type TextesGuide = Record<keyof typeof TEXTES_GUIDE, string>;

/** Un texte avec le @ du compte à la place de {handle}. */
export function avecHandle(texte: string, handle: string | null | undefined): string {
  return texte.split("{handle}").join(handleNormalise(handle) || "your_account");
}
