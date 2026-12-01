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
  etape4_texte: "Write the text of each slide, centered. Keep it away from the bottom and the right side, which the buttons cover. Same font and same size on every slide.",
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
export type CleTexteGuide = keyof typeof TEXTES_GUIDE;
