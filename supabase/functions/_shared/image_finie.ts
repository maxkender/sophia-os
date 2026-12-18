/**
 * Image FINIE : son texte est voulu, elle part telle quelle chez le poster.
 *
 *  - `pods/…` : image livrée par un pod (texte en dur) ;
 *  - `fins_app/…` : slide de fin d'une appli (banque des fins, `pods/fin_app.ts`),
 *    un téléphone ou une carte qui montre l'appli avec son texte.
 *
 * Ni nettoyée, ni upscalée, ni remplacée par une photo de banque : le geste
 * « il reste du texte » ou la garantie « visuels propres » effaceraient la
 * slide elle-même.
 */
export const PREFIXES_IMAGE_FINIE = ["pods/", "fins_app/"] as const;

export function estImageFinie(storagePath: string | null | undefined): boolean {
  const chemin = String(storagePath ?? "");
  return PREFIXES_IMAGE_FINIE.some((p) => chemin.startsWith(p));
}
