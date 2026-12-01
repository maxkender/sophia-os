/**
 * 1/12 (Max) : le « mode guidé premier post », EN TEST (réglage guide_premier_post.actif éteint : rien n'apparaît
 * aux posteurs). La partie sans réseau. La validation du lien est la MÊME règle que le serveur
 * (supabase/functions/_shared/guide_premier_post.ts) : les tests des deux côtés vérifient les mêmes cas.
 */

export const ETAPES_GUIDE = [1, 2, 3, 4, 5, 6, 7] as const;
export type EtapeGuide = (typeof ETAPES_GUIDE)[number];

/** Le guide reste complet jusqu'à 3 posts publiés, puis se replie en checklist compacte (rouvrable). */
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
  titre: "Your first post, step by step",
  intro: "Follow the 7 steps below. Tick each one when it's done.",
  video_complete: "Watch the full tutorial (1 min)",
  etape1_titre: "Download the images",
  etape1_texte: "Download all the images of this post, in order: 1, 2, 3…",
  etape1_bouton: "Download the images",
  etape2_titre: "TikTok › + › Photos",
  etape2_texte: "Open TikTok, tap + and choose the Photos tab. Never the Video tab.",
  etape3_titre: "Select the images in order",
  etape3_texte: "Tap the images in the same order as here: image 1 first, then 2, then 3…",
  etape4_titre: "Add the text on each slide",
  etape4_texte:
    "Write the text of each slide, centered. Keep it away from the bottom and the right side, which the buttons cover. Same font and same size on every slide.",
  etape5_titre: "Add the sound",
  etape5_texte: "Open the sound link below and use this exact sound for your post.",
  etape5_bouton: "Open the sound",
  etape6_titre: "Paste the caption and hashtags",
  etape6_texte: "Copy the caption and hashtags below and paste them in the description.",
  etape6_bouton: "Copy",
  etape6_copie: "Copied",
  etape7_titre: "Publish and paste the link here",
  etape7_texte: "Publish the post, open it, tap Share › Copy link, and paste the link here.",
  etape7_placeholder: "https://www.tiktok.com/@{handle}/photo/…",
  etape7_bouton: "Check my link",
  etape7_ok: "Link accepted. Well done!",
  fait: "Done",
  replier: "Hide the guide",
  rouvrir: "Show the step-by-step guide",
  compact: "First posts checklist",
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
