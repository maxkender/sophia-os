// Les remakes d'abord (0986), dits en clair : l'état d'un podz, ses posts prouvés à refaire, son besoin du jour.
import { useQuery } from "@tanstack/react-query";

import { lireRemakesLabels } from "@/features/moteur/labels/pageLabel";

import { listerRemakes, type EtatRemakes, type RemakesPod } from "./api";

/** Le ton d'une étiquette de remakes : la couleur accompagne toujours le texte, jamais seule. */
export type TonRemakes = "alerte" | "info" | "calme" | "muet";

export const ETIQUETTE_REMAKES: Record<EtatRemakes, { libelle: string; ton: TonRemakes }> = {
  alerte: { libelle: "Bientôt plus de remakes", ton: "alerte" },
  full_test: { libelle: "Full tests", ton: "info" },
  remakes: { libelle: "Remakes d'abord", ton: "calme" },
  sans_modele: { libelle: "Sans compte modèle", ton: "muet" },
};

const nombre = (n: number) => n.toLocaleString("fr-FR");
const pluriel = (n: number, mot: string) => `${mot}${n > 1 ? "s" : ""}`;

/**
 * Ses posts prouvés : « Posts prouvés à refaire : 12 », « dont 4 récents » et « dont 2 à 50 k+ » s'il y en a,
 * « refaits : 30 / 42 », puis ce qui n'est pas à refaire sans avoir été refait (« 3 déjà dans le label »,
 * « 1 écarté ») s'il y en a. Rien quand aucun post de ses comptes modèles n'a fait 10 k vues.
 */
export function chiffresRemakes(
  r: Pick<RemakesPod, "prouves" | "refaits" | "importes" | "ecartes" | "restants" | "restants_recents" | "restants_50k">,
): string[] | null {
  if (r.prouves <= 0) return null;
  return [
    `Posts prouvés à refaire : ${nombre(r.restants)}`,
    ...(r.restants_recents > 0 ? [`dont ${nombre(r.restants_recents)} ${pluriel(r.restants_recents, "récent")}`] : []),
    ...(r.restants_50k > 0 ? [`dont ${nombre(r.restants_50k)} à 50 k+`] : []),
    `refaits : ${nombre(r.refaits)} / ${nombre(r.prouves)}`,
    ...(r.importes > 0 ? [`${nombre(r.importes)} déjà dans le label`] : []),
    ...(r.ecartes > 0 ? [`${nombre(r.ecartes)} ${pluriel(r.ecartes, "écarté")}`] : []),
  ];
}

/**
 * Le besoin du jour d'un podz d'originaux, qui ne livre plus que sur un besoin : « Besoin du jour : 3 livraisons »,
 * ou « sans plafond » quand la base n'en donne pas, avec sa raison. Rien pour un podz de remakes, ni sans raison.
 */
export function besoinDuJour(
  r: Pick<RemakesPod, "voie" | "besoin_par_jour" | "besoin_raison">,
): { libelle: string; raison: string } | null {
  if (r.voie !== 1 || !r.besoin_raison) return null;
  const n = r.besoin_par_jour;
  return {
    libelle: `Besoin du jour : ${n === null ? "sans plafond" : `${nombre(n)} ${pluriel(n, "livraison")}`}`,
    raison: r.besoin_raison,
  };
}

/**
 * Les remakes de tous les podz actifs, lus une fois pour la liste et les fiches. Avant la fonction (0986), ou pour
 * un non-admin, la lecture échoue ou ne rend rien : la page ne montre alors rien de plus.
 */
export function useRemakes() {
  return useQuery({ queryKey: ["pods", "remakes"], queryFn: () => listerRemakes(), staleTime: 60_000, retry: false });
}

/**
 * 1017 (Adrien, 08/12) : les podz « à agir », qui n'ont plus assez de remakes à faire ni de gagnants à décliner
 * (`labels_remakes`, la même lecture que la page des labels). Par podz : sa raison, la phrase de l'OS. Sans la
 * fonction, ou pour un non-admin, rien.
 */
export function useAAgir() {
  const q = useQuery({ queryKey: ["labels-remakes"], queryFn: lireRemakesLabels, staleTime: 5 * 60_000, retry: false });
  return new Map((q.data ?? []).filter((r) => r.aAgir).map((r) => [r.pod, r.aAgirRaison ?? ""]));
}
