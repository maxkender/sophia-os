/**
 * 24/11 (demandes : « passe par Fal si ça marche pas sur Replicate, change de modèle ; ça sert à rien de retenter 5 fois
 * par le même chemin » ; puis, après le test sur 20 slides, « l'effaceur est nul, laisse-le en dernier recours »).
 * Les chemins du retrait de texte, et l'ordre dans lequel un essai les prend.
 *
 * Sur 24 h, les slides qui ratent butent surtout sur un FILTRE de sécurité (tableaux, nus, torse nu en salle) :
 * Replicate « flagged as sensitive » (E005), Fal 422 « content checker » ou image noire. Les essais alternent donc le
 * moteur qui passe en premier, et l'effaceur ne sert qu'au DERNIER essai :
 *   essai 1 : principal → second      (réglage `nettoyage.provider_principal`, comme avant)
 *   essai 2 : second → principal
 *   essai 3 : principal → second
 *   essai 4 : effaceur                (dernier recours : Gemini Flash repère les rectangles de texte, LaMa les efface ;
 *                                      ~0,0004 $, sans modération, mais il laisse une tache floue dès que le texte
 *                                      passe sur quelqu'un ou sur un objet ; test du 24/11 : 4 slides sur 20 aussi
 *                                      bonnes que Replicate)
 * Sans numéro d'essai (renettoyage manuel, préparation), rien ne change : principal → second.
 *
 * 14/12 (demande : « passe kontext rapide en prod avec le seuil 25 ») : à l'import, le premier essai commence par
 * Kontext rapide (prunaai/flux-kontext-fast, ≈ 0,01 $ l'image contre 0,04 $), puis le principal et le second comme
 * avant. Kontext ne sert qu'au premier essai : s'il change trop l'image (écart > 25 sur 255 avec l'original,
 * ecart_images.ts), la même consigne et la même graine le referaient. Interrupteur : `reglages.nettoyage.kontext_rapide`
 * (absent = actif).
 *   essai 1 : Kontext rapide → principal → second
 *   essai 2 : second → principal
 *   essai 3 : principal → second
 *   essai 4 : effaceur
 * Le second reste au premier essai parce que Kontext et text-removal passent par le même compte Replicate : sous 5 $
 * de crédit, Replicate bride les créations à 6 par minute (vague d'import du 14/12 à 5 h : 250 refus 429). Fal reprend
 * alors la slide dans le même essai, comme avant Kontext.
 */
import { MAX_TENTATIVES_NETTOYAGE } from "./nettoyage_file.ts";

export type CheminNettoyage = "kontext" | "fal" | "replicate" | "effaceur";

/**
 * Combien de moteurs text-removal un essai enchaîne (le mur Edge ~150 s n'en laisse pas passer plus de deux).
 * Kontext rapide (≈ 6 s) passe en plus devant, au premier essai d'import.
 */
export const CHEMINS_PAR_ESSAI = 2;

export function cheminsPourEssai(
  principal: "fal" | "replicate",
  essai?: number | null,
  dernier = MAX_TENTATIVES_NETTOYAGE,
  avecKontext = false,
): CheminNettoyage[] {
  const second: CheminNettoyage = principal === "fal" ? "replicate" : "fal";
  if (!essai || essai < 1) return [principal, second];
  if (Math.floor(essai) >= dernier) return ["effaceur"];
  if (avecKontext && Math.floor(essai) === 1) return ["kontext", principal, second];
  return Math.floor(essai) % 2 === 1 ? [principal, second] : [second, principal];
}
