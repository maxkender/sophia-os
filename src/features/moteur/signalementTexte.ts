/**
 * Photo « propre » encore écrite, côté front. La fonction `signaler-texte`
 * l'exclut des pools et la remplace ; ici, ce qui en décide l'affichage.
 */
import type { PostSlide } from "./types";

/**
 * Publiable : nettoyée (`propre/`) ET pas signalée encore écrite. Un `brut/`
 * porte le texte d'origine, une photo signalée aussi : les deux sont montrés
 * avec un avertissement, jamais proposés à l'enregistrement.
 */
export function slideEstPropre(slide: Pick<PostSlide, "media_library">): boolean {
  const media = slide.media_library;
  if (slideEstLivree(slide)) return true;
  return Boolean(media?.storage_path?.startsWith("propre/") && !media.texte_restant);
}

/**
 * Image FINIE, au texte voulu : livrée par un pod (`pods/…`) ou slide de fin
 * d'une appli (`fins_app/…`, le téléphone ou la carte qui montre l'appli).
 * Publiable telle quelle, et jamais remplacée par « signaler » (elle perdrait
 * son texte). Même règle côté serveur : `_shared/image_finie.ts`.
 */
const PREFIXES_IMAGE_FINIE = ["pods/", "fins_app/"];

export function slideEstLivree(slide: Pick<PostSlide, "media_library">): boolean {
  const chemin = slide.media_library?.storage_path ?? "";
  return PREFIXES_IMAGE_FINIE.some((p) => chemin.startsWith(p));
}

/** Clé i18n du message à montrer quand un signalement est refusé. */
export function cleErreurSignalement(message: string): string {
  if (message.includes("POST_PUBLIE")) return "posts.signalerPublie";
  if (message.includes("SANS_PHOTO")) return "posts.signalerSansPhoto";
  if (message.includes("IMAGE_LIVREE")) return "posts.signalerLivree";
  if (message.includes("INTERDIT") || message.includes("forbidden")) {
    return "posts.signalerInterdit";
  }
  return "posts.signalerErreur";
}
