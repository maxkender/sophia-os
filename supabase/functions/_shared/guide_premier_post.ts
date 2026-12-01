/**
 * 1/12 (Max) : le « mode guidé premier post » (EN TEST : rien n'est branché sur la vraie page des posteurs).
 * La partie sans réseau, la même règle que l'écran (src/features/guidePremierPost/logique.ts) : les deux doivent
 * rester d'accord (tests des deux côtés).
 */

/** Les raisons de refus d'un lien collé à l'étape 7. */
export type RefusLien = "vide" | "pas_un_lien" | "pas_tiktok" | "video" | "profil" | "autre_handle" | "format" | "court";

/** Un lien court de l'appli (« Copier le lien » : vm.tiktok.com/…, tiktok.com/t/…) : le serveur le suit, puis le valide. */
export function estLienCourt(saisi: string | null | undefined): boolean {
  const brut = String(saisi ?? "").trim();
  return /^https?:\/\/(?:vm|vt)\.tiktok\.com\/\w+/i.test(brut) || /^https?:\/\/(?:www\.)?tiktok\.com\/t\/\w+/i.test(brut);
}

/** Le @ tel qu'on le compare : sans @, en minuscules, sans espaces. */
export function handleNormalise(h: string | null | undefined): string {
  return String(h ?? "").trim().replace(/^@+/, "").toLowerCase();
}

/**
 * Le lien du post publié : exactement https://www.tiktok.com/@<handle du compte>/photo/<id>. Les paramètres
 * (?is_from_webapp…) et un « / » final sont retirés ; tiktok.com sans « www » est accepté et réécrit.
 */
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
  const chemin = u.pathname.replace(/\/+$/, "");
  const m = chemin.match(/^\/@([^/]+)(?:\/(photo|video)\/(\d{10,25}))?$/i);
  if (!m) return { ok: false, raison: "format" };
  const [, handle, type, id] = m;
  if (!type) return { ok: false, raison: "profil" };
  if (handleNormalise(handle) !== handleNormalise(handleCompte)) return { ok: false, raison: "autre_handle" };
  if (type.toLowerCase() === "video") return { ok: false, raison: "video" };
  return { ok: true, url: `https://www.tiktok.com/@${handleNormalise(handle)}/photo/${id}` };
}

/** Les textes du guide en anglais (source) ; {handle} est gardé tel quel à la traduction. */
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
export type CleTexteGuide = keyof typeof TEXTES_GUIDE;
